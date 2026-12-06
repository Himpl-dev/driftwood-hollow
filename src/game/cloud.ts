// Optional cloud sync, two ways, neither needing an account with us:
// 1. "Linked file": pick a save file inside a folder your cloud drive syncs (OneDrive, Dropbox, Google Drive, iCloud...).
//    The game writes to it every time it saves. Uses the File System Access API (Chrome, Edge, Opera on desktop).
// 2. "Sync URL": your own tiny server (tools/sync-server.mjs) or any endpoint that accepts PUT and GET of JSON.
import type { Game } from './game';
import { SAVE_HOOKS, codeToSave, SaveState } from './state';

const DB = 'driftwood_cloud', STORE = 'kv';
function idb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
async function kvGet(k: string): Promise<any> { try { const db = await idb(); return await new Promise((res) => { const q = db.transaction(STORE).objectStore(STORE).get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); } catch { return null; } }
async function kvSet(k: string, v: any) { try { const db = await idb(); await new Promise((res) => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(v, k); tx.oncomplete = () => res(null); tx.onerror = () => res(null); }); } catch {} }

export const fileSupported = () => typeof (window as any).showSaveFilePicker === 'function';
export const cloud = { linked: false, name: '', needsPermission: false, lastSync: '', url: '', backupDir: '' };

export async function initCloud(g: Game) {
  cloud.url = g.settings.syncUrl || '';
  const h = await kvGet('handle');
  if (h) { cloud.linked = true; cloud.name = h.name; }
  SAVE_HOOKS.push((s) => { void push(s); });
}
async function writable(h: any, ask: boolean) {
  const opts = { mode: 'readwrite' };
  if ((await h.queryPermission?.(opts)) === 'granted') return true;
  if (ask && (await h.requestPermission?.(opts)) === 'granted') return true;
  return false;
}
/** Choose (or create) a save file in a cloud-synced folder. Needs a click (browser rule). */
export async function linkFile(g: Game) {
  if (!fileSupported()) { g.ui.toast("This browser can't link files. Use Chrome or Edge on a computer, or the save code / export instead."); return; }
  try {
    const h = await (window as any).showSaveFilePicker({ suggestedName: `driftwood-hollow-${g.s.name.replace(/\W+/g, '_')}.json`, types: [{ description: 'Driftwood Hollow save', accept: { 'application/json': ['.json'] } }] });
    await kvSet('handle', h); cloud.linked = true; cloud.name = h.name; cloud.needsPermission = false;
    await writeFile(h, g.s); g.ui.toast(`☁️ Linked ${h.name}. Your farm is saved there every night.`);
  } catch (e) { if ((e as Error).name !== 'AbortError') g.ui.toast("Couldn't link that file."); }
}
async function writeFile(h: any, s: SaveState) {
  const w = await h.createWritable(); await w.write(JSON.stringify(s)); await w.close();
  cloud.lastSync = new Date().toLocaleTimeString();
}
export async function unlink() { await kvSet('handle', null); cloud.linked = false; cloud.name = ''; }
/** Write the save to the linked file and/or the sync URL (called whenever the game saves). */
export async function push(s: SaveState, ask = false) {
  const h = await kvGet('handle');
  if (h) { if (await writable(h, ask)) { try { await writeFile(h, s); cloud.needsPermission = false; } catch {} } else cloud.needsPermission = true; }
  if (cloud.url) { try { await fetch(cloud.url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(s) }); cloud.lastSync = new Date().toLocaleTimeString(); } catch {} }
}
/** Read the linked file (or the sync URL) back into a save. */
export async function pull(): Promise<SaveState | null> {
  const h = await kvGet('handle');
  if (h) {
    try { if ((await h.queryPermission?.({ mode: 'read' })) !== 'granted') await h.requestPermission?.({ mode: 'read' }); const f = await h.getFile(); const s = codeToSave(await f.text()); if (s) return s; } catch {}
  }
  if (cloud.url) { try { const r = await fetch(cloud.url); if (r.ok) return codeToSave(await r.text()); } catch {} }
  return null;
}
export async function hasCloud() { return !!(await kvGet('handle')) || !!cloud.url; }

// ======================= DAILY BACKUPS =======================
// Every time the game saves, a copy is kept for that in-game day (newest 7 days per save slot), in this browser's
// IndexedDB and, if you link one, in a backup folder your cloud drive syncs. "Restore yesterday" brings one back.
export const KEEP_DAYS = 7;
export interface Backup { key: string; slot: number; name: string; farm: string; abs: number; label: string; when: string; save: SaveState; }
const absOf = (s: SaveState) => (s.year - 1) * 112 + s.season * 28 + s.day;
const labelOf = (s: SaveState) => `${['Spring', 'Summer', 'Autumn', 'Winter'][s.season]} ${s.day}, Year ${s.year}`;
export const dirSupported = () => typeof (window as any).showDirectoryPicker === 'function';
export async function listBackups(slot?: number): Promise<Backup[]> {
  const all: Backup[] = (await kvGet('backups')) || [];
  return all.filter((b) => slot === undefined || b.slot === slot).sort((a, b) => b.abs - a.abs);
}
export async function backup(s: SaveState) {
  if (!s || s.saveSlot === 0) return;
  const slot = s.saveSlot || 1, abs = absOf(s);
  const key = `${slot}:${s.name}:${abs}`;
  let all: Backup[] = (await kvGet('backups')) || [];
  all = all.filter((b) => b.key !== key);
  all.push({ key, slot, name: s.name, farm: s.farm, abs, label: labelOf(s), when: new Date().toISOString(), save: JSON.parse(JSON.stringify(s)) });
  const mine = all.filter((b) => b.slot === slot && b.name === s.name).sort((a, b) => b.abs - a.abs);
  const drop = new Set(mine.slice(KEEP_DAYS).map((b) => b.key));
  all = all.filter((b) => !drop.has(b.key));
  await kvSet('backups', all);
  await backupToFolder(s, drop);
}
async function backupToFolder(s: SaveState, dropKeys: Set<string>) {
  const dir = await kvGet('backupDir'); if (!dir) return;
  try {
    if ((await dir.queryPermission?.({ mode: 'readwrite' })) !== 'granted') { cloud.needsPermission = true; return; }
    const base = `driftwood-${s.name.replace(/\W+/g, '_')}-slot${s.saveSlot || 1}`;
    const f = await dir.getFileHandle(`${base}-day${String(absOf(s)).padStart(4, '0')}.json`, { create: true });
    const w = await f.createWritable(); await w.write(JSON.stringify(s)); await w.close();
    // prune: keep the newest 7 for this farm
    const names: string[] = [];
    for await (const [name] of dir.entries()) if (name.startsWith(base + '-day')) names.push(name);
    names.sort().reverse();
    for (const n of names.slice(KEEP_DAYS)) await dir.removeEntry(n);
    void dropKeys;
    cloud.lastSync = new Date().toLocaleTimeString();
  } catch {}
}
export async function linkBackupFolder(g: Game) {
  if (!dirSupported()) { g.ui.toast("This browser can't link folders. Backups are still kept in the browser."); return; }
  try {
    const dir = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
    await kvSet('backupDir', dir); cloud.backupDir = dir.name;
    await backupToFolder(g.s, new Set()); g.ui.toast(`☁️ Daily backups will be kept in "${dir.name}" (the last ${KEEP_DAYS} days).`);
  } catch (e) { if ((e as Error).name !== 'AbortError') g.ui.toast("Couldn't link that folder."); }
}
export async function unlinkBackupFolder() { await kvSet('backupDir', null); cloud.backupDir = ''; }
/** The newest backup from an earlier in-game day than the current save. */
export async function yesterday(s: SaveState): Promise<Backup | null> {
  const list = (await listBackups(s.saveSlot || 1)).filter((b) => b.name === s.name && b.abs < absOf(s));
  return list[0] || null;
}
void (async () => { try { const d = await kvGet('backupDir'); if (d) cloud.backupDir = d.name; } catch {} })();
SAVE_HOOKS.push((s) => { void backup(s); });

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
export const cloud = { linked: false, name: '', needsPermission: false, lastSync: '', url: '' };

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

// Tech, part 4: joining co-op by a short room name (through the optional sync server), the mod gallery with
// ratings and previews drawn by the game itself, recorded co-op sessions you can replay as a timelapse, and
// a frame-time overlay.
import type { Game } from './game';
import * as CO from './coop';
import { ITEMS } from '../data/items';
import { drawPortrait, itemIconURL, mk } from '../render/art';
import { el, esc } from './ui';

// ======================= ROOM NAMES =======================
const WORDS = ['apple', 'badger', 'cabbage', 'daisy', 'ember', 'fern', 'goose', 'harbour', 'island', 'jam', 'kettle', 'lantern', 'meadow', 'nettle', 'otter', 'pebble', 'quill', 'radish', 'scone', 'turnip', 'umbrella', 'violet', 'willow', 'yarrow', 'acorn', 'barley', 'clover', 'drizzle', 'falcon', 'gull', 'hazel', 'ivy', 'kelp', 'lark', 'moss', 'oat', 'puffin', 'reed', 'sorrel', 'thistle'];
export function roomName() { const r = () => WORDS[Math.floor(Math.random() * WORDS.length)]; return `${r()}-${r()}-${r()}-${r()}`; }
/** The sync server doubles as a matchmaker: the host posts the invite under a room name and waits for a reply. */
export function roomBase(g: Game) { const u = (g.settings.roomServer || g.settings.syncUrl || '').trim(); if (!u) return ''; try { const x = new URL(u); return `${x.origin}`; } catch { return ''; } }
let roomPoll = 0;
export async function hostRoom(g: Game, onStatus: (s: string) => void): Promise<string | null> {
  const base = roomBase(g); if (!base) { onStatus('Set a room server first (the sync server address).'); return null; }
  const name = roomName(), code = await CO.host(g);
  const r = await fetch(`${base}/room/${name}/offer`, { method: 'PUT', body: code }).catch(() => null);
  if (!r?.ok) { onStatus("Couldn't reach the room server."); return null; }
  onStatus(`Room "${name}" is open. Tell your friend the four words.`);
  clearInterval(roomPoll); const t0 = Date.now();
  roomPoll = window.setInterval(async () => {
    if (Date.now() - t0 > 10 * 60000) { clearInterval(roomPoll); onStatus('The room closed (10 minutes). Make a new one.'); return; }
    const a = await fetch(`${base}/room/${name}/answer`).catch(() => null);
    if (a?.ok) { const txt = await a.text(); if (txt.length > 20) { clearInterval(roomPoll); await CO.acceptReply(g, txt); onStatus('Your friend is joining...'); } }
  }, 1500);
  return name;
}
export async function joinRoom(g: Game, base: string, name: string, spectate: boolean): Promise<boolean> {
  const n = name.trim().toLowerCase().replace(/\s+/g, '-');
  const r = await fetch(`${base.replace(/\/$/, '')}/room/${n}/offer`).catch(() => null);
  if (!r?.ok) return false;
  const reply = await CO.join(g, await r.text(), spectate);
  const p = await fetch(`${base.replace(/\/$/, '')}/room/${n}/answer`, { method: 'PUT', body: reply }).catch(() => null);
  return !!p?.ok;
}

// ======================= MOD GALLERY =======================
const RATE_KEY = 'driftwood_mod_ratings';
export function ratings(): Record<string, number> { try { return JSON.parse(localStorage.getItem(RATE_KEY) || '{}'); } catch { return {}; } }
export function rate(name: string, stars: number) { const r = ratings(); r[name] = stars; try { localStorage.setItem(RATE_KEY, JSON.stringify(r)); } catch {} }
/** A preview card image drawn by the game: the mod's villagers' portraits and its crops' and items' icons. */
export function modPreview(mod: any): HTMLCanvasElement {
  const cv = mk(192, 64), c = cv.getContext('2d')!; c.imageSmoothingEnabled = false;
  c.fillStyle = '#e9cf9c'; c.fillRect(0, 0, 192, 64);
  let x = 4;
  for (const v of (mod.villagers || []).slice(0, 2)) { const p = mk(32, 32); drawPortrait(p.getContext('2d')!, v.look); c.drawImage(p, x, 4, 56, 56); x += 60; }
  const things = [...(mod.crops || []), ...(mod.items || []), ...(mod.fish || [])].slice(0, 6);
  for (const t of things) {
    const id = '__preview_' + t.id;
    if (!ITEMS[id]) ITEMS[id] = { id, name: t.name, cat: 'special', buy: 0, sell: 0, icon: t.icon || (mod.fish?.includes(t) ? 'fish' : 'round'), c: t.c || '#aaa', c2: t.c2 || '#777' };
    const img = new Image(); img.src = itemIconURL(id);
    const at = x; img.onload = () => c.drawImage(img, at, 16, 32, 32); x += 34; if (x > 160) break;
  }
  cv.style.cssText = 'width:192px;height:64px;image-rendering:pixelated;border-radius:6px;flex:none'; cv.setAttribute('aria-label', `Preview of ${mod.name}`);
  return cv;
}
/** Decorate the title screen's mod catalogue rows with previews and star ratings, best-rated first. */
export function enhanceGallery(box: HTMLElement | null, mods: { file: string; mod: any }[]) {
  if (!box) return;
  const rows = Array.from(box.querySelectorAll('.slotrow')) as HTMLElement[];
  const r = ratings();
  rows.forEach((row, i) => {
    const m = mods[i]?.mod; if (!m) return;
    row.prepend(modPreview(m));
    const stars = el('div'); stars.setAttribute('role', 'group'); stars.setAttribute('aria-label', `Rate ${m.name}`);
    for (let k = 1; k <= 5; k++) { const b = el('button', 'btn', (r[m.name] || 0) >= k ? '★' : '☆') as HTMLButtonElement; b.style.padding = '0 4px'; b.setAttribute('aria-label', `${k} star${k > 1 ? 's' : ''}`); b.onclick = () => { rate(m.name, k); stars.querySelectorAll('button').forEach((x, j) => (x.textContent = j < k ? '★' : '☆')); }; stars.appendChild(b); }
    row.querySelector('.nm')?.appendChild(stars);
    row.dataset.rating = String(r[m.name] || 0);
  });
  rows.sort((a, b) => +(b.dataset.rating || 0) - +(a.dataset.rating || 0)).forEach((row) => box.appendChild(row));
}

// ======================= CO-OP REPLAYS =======================
interface Frame { t: number; map: string; x: number; y: number; peers: { n: string; map: string; x: number; y: number }[] }
interface Session { id: string; farm: string; started: number; day: string; frames: Frame[]; notes: string[] }
let rec: Session | null = null, recT = 0;
const DB = 'driftwood_replays';
function idb(): Promise<IDBDatabase> { return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('s', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
export async function listReplays(): Promise<Session[]> { try { const db = await idb(); return await new Promise((res) => { const q = db.transaction('s').objectStore('s').getAll(); q.onsuccess = () => res((q.result as Session[]).sort((a, b) => b.started - a.started)); q.onerror = () => res([]); }); } catch { return []; } }
async function putReplay(s: Session) { try { const db = await idb(); const all = await listReplays(); await new Promise((res) => { const tx = db.transaction('s', 'readwrite'); const st = tx.objectStore('s'); st.put(s); for (const old of all.slice(9)) st.delete(old.id); tx.oncomplete = () => res(null); tx.onerror = () => res(null); }); } catch {} }
/** Called every frame: while a co-op session is open, sample everyone's position twice a second. */
export function record(g: Game, dt: number) {
  const c = g.coop;
  if (!c?.open) { if (rec) void saveReplay(); return; }
  if (!rec) { const s = g.s; rec = { id: String(Date.now()), farm: s.farm, started: Date.now(), day: `${['Spring', 'Summer', 'Autumn', 'Winter'][s.season]} ${s.day}, Year ${s.year}`, frames: [], notes: [`Session with ${c.peers.map((p) => p.name).join(', ')}`] }; }
  recT -= dt; if (recT > 0) return; recT = 0.5;
  if (rec.frames.length < 20000) rec.frames.push({ t: g.s.time, map: g.map.id, x: Math.round(g.player.x), y: Math.round(g.player.y), peers: c.peers.filter((p) => !p.spectator).map((p) => ({ n: p.name, map: p.map, x: p.x, y: p.y })) });
}
export async function saveReplay() { const r = rec; rec = null; if (r && r.frames.length > 4) await putReplay(r); }
export const recording = () => !!rec;
export async function openReplays(g: Game) {
  const list = await listReplays();
  const body = g.ui.openPanel('replays', '🎞️ Co-op Replays');
  body.appendChild(el('div', 'note', 'Every co-op session is recorded (the last ten are kept in this browser). Play one back as a timelapse of everyone moving around the farm.'));
  for (const r of list) { const row = el('div', 'shoprow'); row.innerHTML = `<div class="nm"><b>${esc(r.farm)}</b> · ${esc(r.day)}<small>${esc(r.notes[0] || '')} · ${Math.round(r.frames.length / 2)}s recorded</small></div>`; const b = el('button', 'btn', '▶ Watch') as HTMLButtonElement; b.onclick = () => playReplay(g, r); row.appendChild(b); body.appendChild(row); }
  if (!list.length) body.appendChild(el('div', 'note', 'No sessions yet. Play co-op and they appear here.'));
}
export function playReplay(g: Game, r: Session) {
  const body = g.ui.openPanel('replay', `🎞️ ${r.farm}, ${r.day}`);
  const m = g.world.get('farm'), k = Math.max(3, Math.floor(480 / m.w));
  const cv = document.createElement('canvas'); cv.width = m.w * k; cv.height = m.h * k; cv.style.cssText = 'width:100%;max-width:600px;image-rendering:pixelated;border-radius:6px;display:block;margin:auto'; cv.setAttribute('aria-label', 'Replay of the farm');
  const info = el('div', 'note', ''); body.append(cv, info);
  const c = cv.getContext('2d')!;
  const COL: Record<number, string> = { 1: '#7cc45e', 2: '#74bc56', 11: '#86ca66', 21: '#5aa048', 3: '#d8b47e', 4: '#f0dca0', 5: '#4a8ad8', 6: '#6ab8e0', 9: '#8a5a30', 10: '#7a6a5a', 27: '#4a8ac8' };
  const ground = mk(cv.width, cv.height), gc = ground.getContext('2d')!;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { gc.fillStyle = COL[m.tiles[y * m.w + x]] || '#5a6a5a'; gc.fillRect(x * k, y * k, k, k); }
  for (const o of m.objs) if (o.kind === 'building') { gc.fillStyle = '#c8584a'; gc.fillRect(o.x * k, o.y * k, o.w * k, o.h * k); } else if (o.kind === 'crop') { gc.fillStyle = '#3a8a2a'; gc.fillRect(o.x * k + 1, o.y * k + 1, k - 2, k - 2); }
  let i = 0; const trail: { x: number; y: number; col: string }[] = [];
  const timer = window.setInterval(() => {
    if (g.ui.panelKind !== 'replay' || i >= r.frames.length) { clearInterval(timer); if (g.ui.panelKind === 'replay') info.innerHTML += ' <b>The end.</b>'; return; }
    const f = r.frames[i]; i += 4;
    c.drawImage(ground, 0, 0);
    const dots = [{ n: 'Host', map: f.map, x: f.x, y: f.y, col: '#ffd23a' }, ...f.peers.map((p, j) => ({ ...p, col: ['#ff6a8a', '#5ad0ff', '#9aff6a'][j % 3] }))];
    for (const d of dots) if (d.map === 'farm') trail.push({ x: (d.x / 16) * k, y: (d.y / 16) * k, col: d.col });
    if (trail.length > 400) trail.splice(0, trail.length - 400);
    for (const t of trail) { c.fillStyle = t.col; c.globalAlpha = 0.25; c.fillRect(t.x - 1, t.y - 1, 2, 2); }
    c.globalAlpha = 1;
    for (const d of dots) if (d.map === 'farm') { c.fillStyle = d.col; c.beginPath(); c.arc((d.x / 16) * k, (d.y / 16) * k - 2, 4, 0, Math.PI * 2); c.fill(); }
    const h = Math.floor(f.t / 60) % 24, mm = String(Math.floor(f.t % 60 / 10) * 10).padStart(2, '0');
    info.innerHTML = `🕒 ${h}:${mm} · ${dots.map((d) => `<span style="color:${d.col}">●</span> ${esc(d.n)}${d.map !== 'farm' ? ` (in ${esc(d.map)})` : ''}`).join(' · ')}`;
  }, 50);
}

// ======================= FRAME-TIME OVERLAY =======================
const samples: number[] = []; let overlay: HTMLElement | null = null, ovT = 0;
/** Called by the main loop with the time the frame took to draw. */
export function frameTime(g: Game, drawMs: number, dt: number) {
  samples.push(drawMs); if (samples.length > 120) samples.shift();
  if (!g.settings.perfOverlay) { overlay?.remove(); overlay = null; return; }
  if (!overlay) { overlay = el('div', 'box'); overlay.id = 'perfoverlay'; overlay.style.cssText = 'position:fixed;left:12px;bottom:90px;z-index:80;padding:6px 8px;font:12px monospace;pointer-events:none'; document.body.appendChild(overlay); }
  ovT -= dt; if (ovT > 0) return; ovT = 0.25;
  const avg = samples.reduce((a, b) => a + b, 0) / samples.length, max = Math.max(...samples);
  const bars = samples.slice(-60).map((v) => '▁▂▃▄▅▆▇█'[Math.min(7, Math.floor(v / 2))]).join('');
  overlay.innerHTML = `${Math.round(1 / Math.max(0.001, dt))} fps · draw ${avg.toFixed(1)}ms (max ${max.toFixed(1)})<br>${bars}<br><small>${esc(g.map?.id || '')} · ${g.map?.objs.length || 0} objects · budget 8ms</small>`;
  overlay.style.color = avg > 8 ? '#a03020' : '#3a5a2a';
}
export const drawStats = () => ({ avg: samples.reduce((a, b) => a + b, 0) / Math.max(1, samples.length), n: samples.length });

// Tech, part 3: QR codes for co-op invites (a small QR encoder, no libraries), compact compressed codes,
// joining from a link, scanning a reply with the camera, villager and map editors for mods, the in-game
// translation editor, and the save inspector that compares two backups.
import type { Game } from './game';
import { ITEMS, itemName, SEASONS } from '../data/items';
import { NPC_BY_ID, NPCS } from '../data/npcs';
import { el, esc } from './ui';
import { getLang, addStrings, missingStrings } from './i18n';
import * as AC from './access';
export { buildModMap, addModDoors, MOD_MAPS } from '../world/build5';
import { mountCreator, randomLook } from './creator';
import { hearts } from './state';
import type { SaveState } from './state';
import { T } from '../world/tiles';

// ======================= COMPACT CODES =======================
const b64u = (u8: Uint8Array) => { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s: string) => { const t = atob(s.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(t, (c) => c.charCodeAt(0)); };
async function pipe(data: Uint8Array, stream: any): Promise<Uint8Array> { const out = new Response(new Blob([data as any]).stream().pipeThrough(stream)); return new Uint8Array(await out.arrayBuffer()); }
/** Deflate + base64url, so co-op codes fit in a QR code. Falls back to plain base64 if compression isn't available. */
export async function packCode(json: string): Promise<string> {
  if (typeof (globalThis as any).CompressionStream !== 'function') return btoa(json);
  return 'z1.' + b64u(await pipe(new TextEncoder().encode(json), new (globalThis as any).CompressionStream('deflate-raw')));
}
export async function unpackCode(code: string): Promise<string> {
  const c = code.trim().replace(/^.*#join=/, '');
  if (c.startsWith('z1.')) return new TextDecoder().decode(await pipe(unb64u(decodeURIComponent(c.slice(3))), new (globalThis as any).DecompressionStream('deflate-raw')));
  return atob(c);
}

import { qrEncode } from './qr';
export { qrEncode };
export function qrCanvas(text: string, px = 4): HTMLCanvasElement {
  const q = qrEncode(text), n = q.length, cv = document.createElement('canvas');
  cv.width = cv.height = (n + 8) * px; const c = cv.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q[y][x]) c.fillRect((x + 4) * px, (y + 4) * px, px, px);
  cv.style.cssText = 'image-rendering:pixelated;max-width:260px;width:100%;display:block;margin:6px auto;border-radius:6px'; cv.setAttribute('aria-label', 'QR code');
  return cv;
}
export const joinLink = (code: string) => `${location.origin}${location.pathname}#join=${encodeURIComponent(code)}`;
/** Opened from a scanned QR link: jump straight to the join screen with the code filled in. */
export function autoJoin() {
  if (!/^#join=/.test(location.hash)) return;
  const code = decodeURIComponent(location.hash.slice(6));
  setTimeout(() => { document.getElementById('join')?.click(); setTimeout(() => { const t = document.getElementById('jinvite') as HTMLTextAreaElement | null; if (t) t.value = code; }, 300); }, 700);
}
/** Scan a QR code with the camera (where the browser supports BarcodeDetector). */
export async function scanQR(onCode: (s: string) => void, host: HTMLElement) {
  const BD = (window as any).BarcodeDetector;
  if (!BD || !navigator.mediaDevices?.getUserMedia) { onCode(''); return false; }
  const det = new BD({ formats: ['qr_code'] });
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
  const v = document.createElement('video'); v.srcObject = stream; v.setAttribute('playsinline', ''); v.style.cssText = 'width:100%;max-width:320px;border-radius:8px'; host.appendChild(v); await v.play();
  const stop = () => { stream.getTracks().forEach((t) => t.stop()); v.remove(); };
  const tick = async () => { if (!v.isConnected) return stop(); try { const r = await det.detect(v); if (r[0]?.rawValue) { stop(); onCode(r[0].rawValue); return; } } catch {} requestAnimationFrame(tick); };
  tick();
  return true;
}
export const canScan = () => typeof (window as any).BarcodeDetector === 'function';

// ======================= VILLAGER EDITOR (for mods) =======================
const SPOTS = ['town:square_w', 'town:square_e', 'town:square_n', 'town:square_s', 'beach:entry', 'forest:entry', 'mountain:entry', 'station:entry'];
export function villagerForm(root: HTMLElement, onAdd: (v: any) => void) {
  const box = el('details'); box.innerHTML = '<summary><b>🧑 Villager</b> (design their look with the character creator)</summary>';
  const f = el('div'); box.appendChild(f);
  f.innerHTML = `<input id="v-name" class="promptin" placeholder="Name" aria-label="Villager name"> <input id="v-title" class="promptin" placeholder="Title, e.g. Beekeeper" aria-label="Title">
    <div id="v-creator"></div>
    Morning <select id="v-am" class="btn" aria-label="Morning spot">${SPOTS.map((s) => `<option>${s}</option>`).join('')}</select> Afternoon <select id="v-pm" class="btn" aria-label="Afternoon spot">${SPOTS.map((s, i) => `<option${i === 1 ? ' selected' : ''}>${s}</option>`).join('')}</select><br>
    <input id="v-loves" class="promptin" placeholder="Loves (item ids, comma separated)" aria-label="Loves"> <input id="v-hates" class="promptin" placeholder="Hates (item ids)" aria-label="Hates"><br>
    <input id="v-intro" class="promptin" style="width:100%" placeholder="How they introduce themselves" aria-label="Introduction">
    <textarea id="v-lines" class="codebox" style="height:50px" placeholder="Everyday lines, one per row" aria-label="Lines"></textarea>
    <label><input type="checkbox" id="v-rom"> Romanceable</label> <button class="btn" id="v-add">Add villager</button>`;
  root.appendChild(box);
  const cr = mountCreator(f.querySelector('#v-creator') as HTMLElement, randomLook());
  f.querySelectorAll('input,textarea,select').forEach((e) => e.addEventListener('keydown', (ev) => ev.stopPropagation()));
  const v = (id: string) => (f.querySelector('#' + id) as HTMLInputElement).value.trim();
  (f.querySelector('#v-add') as HTMLElement).onclick = () => {
    const name = v('v-name'); if (!name) return;
    const csv = (t: string) => t.split(',').map((x) => x.trim()).filter((x) => ITEMS[x]);
    const lines = v('v-lines').split('\n').map((x) => x.trim()).filter(Boolean);
    onAdd({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, '_'), name, title: v('v-title') || 'Villager', romance: (f.querySelector('#v-rom') as HTMLInputElement).checked, look: cr.get(),
      schedule: [{ t: 360, at: v('v-am') }, { t: 780, at: v('v-pm') }], loves: csv(v('v-loves')), likes: [], hates: csv(v('v-hates')),
      intro: v('v-intro') || `Hello! I'm ${name}.`, lines: [lines.length ? lines : ['Lovely day, isn\'t it?'], [], [], []],
      react: { love: 'Oh, I love this! Thank you!', like: 'How kind, thank you.', meh: 'Oh. Thanks.', hate: 'Hm. No thank you.' } });
  };
}

// ======================= MAP EDITOR (for mods) =======================
const PALETTE: [string, string, number][] = [['g', 'Grass', T.Grass], ['f', 'Flowers', T.Flower], ['p', 'Path', T.Path], ['s', 'Sand', T.Sand], ['w', 'Water', T.Water], ['d', 'Wood floor', T.Wood], ['x', 'Wall', T.Wall]];
const OBJS = ['tree', 'rock', 'bench', 'sign', 'lamp'];
const TILE_COL: Record<string, string> = { g: '#5aa040', f: '#7ac060', p: '#c8a870', s: '#e8d8a0', w: '#4a8ac8', d: '#a0703a', x: '#5a5a60' };
export function mapForm(root: HTMLElement, onAdd: (m: any) => void) {
  const W = 20, H = 14; const tiles = Array.from({ length: H }, () => new Array(W).fill('g')); const objs: any[] = []; let brush = 'g';
  const box = el('details'); box.innerHTML = '<summary><b>🗺️ Map</b> (paint a small place and attach a door to the world)</summary>';
  const f = el('div'); box.appendChild(f); root.appendChild(box);
  const pal = el('div'); pal.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap';
  for (const [k, nm] of PALETTE) { const b = el('button', 'btn', nm) as HTMLButtonElement; b.style.borderLeft = `10px solid ${TILE_COL[k]}`; b.onclick = () => (brush = k); pal.appendChild(b); }
  for (const o of OBJS) { const b = el('button', 'btn', o) as HTMLButtonElement; b.onclick = () => (brush = 'o:' + o); pal.appendChild(b); }
  const cv = document.createElement('canvas'); cv.width = W * 16; cv.height = H * 16; cv.style.cssText = 'width:100%;max-width:480px;cursor:crosshair;image-rendering:pixelated;border-radius:6px;margin:6px 0'; cv.setAttribute('aria-label', 'Map canvas');
  const draw = () => { const c = cv.getContext('2d')!; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { c.fillStyle = TILE_COL[tiles[y][x]]; c.fillRect(x * 16, y * 16, 16, 16); } for (const o of objs) { c.fillStyle = o.kind === 'tree' ? '#2e6a2e' : o.kind === 'rock' ? '#8a8a8a' : '#e8c060'; c.fillRect(o.x * 16 + 3, o.y * 16 + 3, 10, 10); } c.fillStyle = '#e04a3a'; c.fillRect(Math.floor(W / 2) * 16, (H - 1) * 16, 16, 16); };
  let painting = false;
  const at = (e: MouseEvent) => { const r = cv.getBoundingClientRect(); const x = Math.floor(((e.clientX - r.left) / r.width) * W), y = Math.floor(((e.clientY - r.top) / r.height) * H); if (x < 0 || y < 0 || x >= W || y >= H) return; if (brush.startsWith('o:')) { const k = objs.findIndex((o) => o.x === x && o.y === y); if (k >= 0) objs.splice(k, 1); else objs.push({ kind: brush.slice(2), x, y, text: brush === 'o:sign' ? 'A mod-made place.' : undefined }); } else tiles[y][x] = brush; draw(); };
  cv.onmousedown = (e) => { painting = !brush.startsWith('o:'); at(e); }; cv.onmousemove = (e) => { if (painting) at(e); }; window.addEventListener('mouseup', () => (painting = false));
  f.append(pal, cv);
  const opts = el('div'); opts.innerHTML = `<input id="m-name" class="promptin" placeholder="Place name, e.g. Nell's Garden" aria-label="Map name"> Door on <select id="m-from" class="btn" aria-label="Door map">${['town', 'beach', 'forest', 'mountain', 'station'].map((m) => `<option>${m}</option>`).join('')}</select> at x <input id="m-x" type="number" value="40" style="width:50px" aria-label="Door x"> y <input id="m-y" type="number" value="40" style="width:50px" aria-label="Door y"> <button class="btn" id="m-add">Add map</button><br><small>The red square at the bottom is the way back out. Pick a walkable spot for the door (open the town map with M and hover to read coordinates).</small>`;
  f.appendChild(opts); opts.querySelectorAll('input,select').forEach((e) => e.addEventListener('keydown', (ev) => ev.stopPropagation()));
  (opts.querySelector('#m-add') as HTMLElement).onclick = () => { const v = (id: string) => (opts.querySelector('#' + id) as HTMLInputElement).value.trim(); const name = v('m-name') || 'A New Place'; onAdd({ id: 'mod_' + name.toLowerCase().replace(/[^a-z0-9]+/g, '_'), name, w: W, h: H, tiles: tiles.map((r) => r.join('')), objs: objs.map((o) => ({ ...o })), from: { map: v('m-from'), x: +v('m-x'), y: +v('m-y') } }); };
  draw();
}
// ======================= TRANSLATION EDITOR =======================
const TR_KEY = 'driftwood_translation_draft';
export function openTranslator(g: Game) {
  const draft: Record<string, Record<string, string>> = (() => { try { return JSON.parse(localStorage.getItem(TR_KEY) || '{}'); } catch { return {}; } })();
  const lang = (g.s?.flags?.trLang as string) || (getLang() === 'en' ? 'de' : getLang());
  const body = g.ui.openPanel('translate', '🌍 Translation Editor');
  body.appendChild(el('div', 'note', 'Translate the lines you meet while playing. Untranslated text you see in the current language is collected here. Save as you go, apply it straight away, then install it as a language mod or export it to share.'));
  const lr = el('div', 'shoprow'); lr.innerHTML = '<div class="nm">Language code <small>es, fr, de, ja, or a new one (nl, pt, ...)</small></div>';
  const li = document.createElement('input'); li.className = 'promptin'; li.value = lang; li.style.maxWidth = '90px'; li.setAttribute('aria-label', 'Language code'); li.onkeydown = (e) => e.stopPropagation();
  li.onchange = () => { if (g.s) g.s.flags.trLang = li.value.trim().toLowerCase(); openTranslator(g); }; lr.appendChild(li); body.appendChild(lr);
  const table = (draft[lang] = draft[lang] || {});
  const keys = [...new Set([...missingStrings(), ...Object.keys(table)])].slice(0, 80);
  if (!keys.length) body.appendChild(el('div', 'note', 'Nothing untranslated collected yet. Switch the game to the target language in Settings and play a little: menus, items and dialogue you see get collected.'));
  for (const k of keys) {
    const row = el('div', 'note'); row.innerHTML = `<small>${esc(k)}</small>`;
    const inp = document.createElement('input'); inp.className = 'promptin'; inp.style.width = '100%'; inp.value = table[k] || ''; inp.placeholder = 'Translation'; inp.setAttribute('aria-label', `Translation of: ${k.slice(0, 60)}`); inp.onkeydown = (e) => e.stopPropagation();
    inp.onchange = () => { if (inp.value.trim()) table[k] = inp.value.trim(); else delete table[k]; localStorage.setItem(TR_KEY, JSON.stringify(draft)); };
    row.appendChild(inp); body.appendChild(row);
  }
  const act = el('div'); act.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';
  const ap = el('button', 'btn', '✅ Apply now') as HTMLButtonElement; ap.onclick = () => { addStrings(lang, table); g.ui.toast(`Applied ${Object.keys(table).length} lines to "${lang}".`); };
  const ins = el('button', 'btn', '🧩 Install as a language mod') as HTMLButtonElement; ins.onclick = () => { AC.installMod({ name: `Translation (${lang})`, description: `Community translation into ${lang}.`, lang: { [lang]: table } }); g.ui.toast('Installed. It loads every time the game starts.'); };
  const ex = el('button', 'btn', '⬇ Export JSON') as HTMLButtonElement; ex.onclick = () => { const json = JSON.stringify({ name: `Translation (${lang})`, lang: { [lang]: table } }, null, 2); navigator.clipboard?.writeText(json).catch(() => {}); try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = `translation-${lang}.json`; a.click(); } catch {} g.ui.toast('Copied to the clipboard.'); };
  act.append(ap, ins, ex); body.appendChild(act);
}

// ======================= SAVE INSPECTOR =======================
export interface DiffRow { label: string; a: string; b: string; change: string; }
const count = (s: SaveState) => { const m: Record<string, number> = {}; for (const st of s.inv) if (st) m[st.id] = (m[st.id] || 0) + st.n; return m; };
/** Compare two saves (older first) and describe what changed between them. Pure, for tests. */
export function diffSaves(a: SaveState, b: SaveState): DiffRow[] {
  const rows: DiffRow[] = [];
  const num = (label: string, x: number, y: number, fmt = (v: number) => v.toLocaleString()) => { if (x !== y) rows.push({ label, a: fmt(x), b: fmt(y), change: `${y > x ? '+' : ''}${(y - x).toLocaleString()}` }); };
  rows.push({ label: 'Date', a: `${SEASONS[a.season]} ${a.day}, Y${a.year}`, b: `${SEASONS[b.season]} ${b.day}, Y${b.year}`, change: '' });
  num('Gold', a.gold, b.gold); num('Total earned', a.stats.earned, b.stats.earned); num('Items shipped', a.stats.shipped, b.stats.shipped); num('Fish caught', a.stats.fish, b.stats.fish);
  num('Animals', a.animals.length, b.animals.length); num('Achievements', Object.keys(a.achievements || {}).length, Object.keys(b.achievements || {}).length);
  const crops = (s: SaveState) => (s.farmMap?.objs || []).filter((o: any) => o.kind === 'crop').length; num('Crops growing', crops(a), crops(b));
  for (const k of ['houseLvl', 'coopLvl', 'barnLvl', 'greenhouseLvl', 'cellarLvl', 'mushcaveLvl'] as const) num(k.replace('Lvl', '').replace(/^\w/, (c) => c.toUpperCase()), (a as any)[k] || 0, (b as any)[k] || 0);
  for (const id of Object.keys(b.rel)) { const x = hearts(a.rel[id]?.pts || 0), y = hearts(b.rel[id].pts); if (x !== y) rows.push({ label: `♥ ${NPC_BY_ID[id]?.name || id}`, a: `${x}`, b: `${y}`, change: `${y > x ? '+' : ''}${y - x}` }); }
  const ia = count(a), ib = count(b);
  for (const id of [...new Set([...Object.keys(ia), ...Object.keys(ib)])]) { const x = ia[id] || 0, y = ib[id] || 0; if (x !== y) rows.push({ label: `🎒 ${itemName(id)}`, a: `${x}`, b: `${y}`, change: `${y > x ? '+' : ''}${y - x}` }); }
  return rows;
}
export function openInspector(g: Game, a: SaveState, b: SaveState, labels: [string, string]) {
  const body = g.ui.openPanel('inspect', '🔍 Save Inspector');
  const rows = diffSaves(a, b);
  body.appendChild(el('div', 'note', `What changed between <b>${esc(labels[0])}</b> and <b>${esc(labels[1])}</b>: ${rows.length - 1} difference${rows.length === 2 ? '' : 's'}.`));
  const t = el('table'); t.style.cssText = 'width:100%;border-collapse:collapse;font-size:13px';
  t.innerHTML = `<tr><th style="text-align:left">What</th><th>${esc(labels[0])}</th><th>${esc(labels[1])}</th><th>Change</th></tr>` + rows.map((r) => `<tr style="border-bottom:1px dotted #d4b07a"><td>${esc(r.label)}</td><td style="text-align:center">${esc(r.a)}</td><td style="text-align:center">${esc(r.b)}</td><td style="text-align:center;color:${r.change.startsWith('-') ? '#a03020' : '#3a7a2a'}">${esc(r.change)}</td></tr>`).join('');
  body.appendChild(t);
}
void NPCS;

// Presentation, part 3: animated portraits in every conversation, the photo scrapbook, the music box
// (a jukebox that plays every tune you've heard), shape-coded quality marks and the morning weather radio.
import type { Game } from './game';
import { NPC_BY_ID, NPCS } from '../data/npcs';
import { drawPortrait, mk } from '../render/art';
import type { Look, Expr } from '../render/art';
import { FESTIVALS, BIRTHDAYS } from '../data/calendar';
import { SEASONS } from '../data/items';
import { el, esc } from './ui';
import { forecastText, hasStation } from './farm5';
import { LAWS } from './town4';
import { QUALITY_SHAPE } from '../render/art5';
import { openPostcard } from './present4';

// ======================= ANIMATED PORTRAITS =======================
/** Draw a 32x32 portrait that blinks and talks. */
export function paintAnimated(sc: CanvasRenderingContext2D, look: Look, expr: Expr, t: number, talking: boolean, seed = 0) {
  sc.clearRect(0, 0, 32, 32); drawPortrait(sc, look, expr);
  const ky = look.kid ? 2 : 0;
  const blink = (t + seed) % 3.4 > 3.25 && expr !== 'happy' && expr !== 'blush';
  if (blink) { sc.fillStyle = look.skin; sc.fillRect(10, 13 + ky, 4, 4); sc.fillRect(18, 13 + ky, 4, 4); sc.fillStyle = 'rgba(0,0,0,0.35)'; sc.fillRect(10, 15 + ky, 4, 1); sc.fillRect(18, 15 + ky, 4, 1); }
  if (talking && Math.floor(t * 9) % 2 === 0) { sc.fillStyle = '#5a1a1a'; sc.fillRect(14, 20 + ky, 4, 2); sc.fillStyle = '#c86a6a'; sc.fillRect(15, 21 + ky, 2, 1); }
}
let pcv: HTMLCanvasElement | null = null, loopOn = false;
/** Swap the dialogue box's still portrait for a live, animated one. Called after each dialogue redraw. */
export function mountPortrait(g: Game) {
  const ui = g.ui; if (g.settings.animPortraits === false || !ui.face) return;
  const img = ui.dialogEl.querySelector('.portrait img') as HTMLImageElement | null; if (!img) return;
  if (!pcv) { pcv = mk(96, 96); pcv.setAttribute('aria-hidden', 'true'); }
  img.replaceWith(pcv);
  if (loopOn) return; loopOn = true;
  const small = mk(32, 32), sc = small.getContext('2d')!, c = pcv.getContext('2d')!; c.imageSmoothingEnabled = false;
  const t0 = performance.now();
  const loop = (now: number) => {
    if (!ui.dialogOpen() || !ui.face || !pcv!.isConnected) { loopOn = false; return; }
    const txt = ui.pages[ui.page] || '';
    paintAnimated(sc, ui.face.look, (ui.pageExpr[ui.page] || 'neutral') as Expr, (now - t0) / 1000, ui.shown < txt.length, ui.face.key.length);
    c.clearRect(0, 0, 96, 96); c.drawImage(small, 0, 0, 96, 96);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// ======================= SCRAPBOOK =======================
const DB = 'driftwood_scrapbook';
function idb(): Promise<IDBDatabase> { return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
export interface Photo { id: string; farm: string; name: string; label: string; year: number; season: number; caption: string; data: string; when: number; }
export async function listPhotos(name?: string): Promise<Photo[]> {
  try { const db = await idb(); return await new Promise((res) => { const q = db.transaction('photos').objectStore('photos').getAll(); q.onsuccess = () => res((q.result as Photo[]).filter((p) => !name || p.name === name).sort((a, b) => a.when - b.when)); q.onerror = () => res([]); }); } catch { return []; }
}
async function putPhoto(p: Photo) { try { const db = await idb(); await new Promise((res) => { const tx = db.transaction('photos', 'readwrite'); tx.objectStore('photos').put(p); tx.oncomplete = () => res(null); tx.onerror = () => res(null); }); } catch {} }
export async function deletePhoto(id: string) { try { const db = await idb(); await new Promise((res) => { const tx = db.transaction('photos', 'readwrite'); tx.objectStore('photos').delete(id); tx.oncomplete = () => res(null); }); } catch {} }
/** A villager captions each photo, depending on where it was taken. */
export function caption(g: Game): string {
  const m = g.map, s = g.s;
  const met = NPCS.filter((n) => s.rel[n.id]?.met && !n.id.startsWith('child_'));
  const who = met.length ? met[(s.day * 7 + m.id.length + s.year) % met.length] : NPC_BY_ID.bramble;
  const place: Record<string, string> = { farm: 'Look at that farm! I remember when it was all weeds.', town: "Is that me in the background? I'm doing my best side.", beach: 'The sea looks so calm here. Lies, all lies.', forest: 'Whisperwood always looks like a painting. Ellis says so too, constantly.', mountain: 'All the way up there! My knees hurt just looking.', house: 'Cosy! Is that a new rug?' };
  const line = place[m.id] || (m.kind === 'dive' || m.id === 'kingdom' ? 'Under the SEA? You absolute adventurer.' : m.id.startsWith('sky:') ? 'Above the clouds?! Nobody will believe this.' : 'What a day that was.');
  return `${who.name}: "${line}"`;
}
export async function addToScrapbook(g: Game, src: HTMLCanvasElement) {
  const s = g.s, w = 320, h = Math.round((src.height / src.width) * w);
  const t = mk(w, h); t.getContext('2d')!.drawImage(src, 0, 0, w, h);
  const p: Photo = { id: `${Date.now()}_${Math.floor(Math.random() * 1e6)}`, farm: s.farm, name: s.name, label: `${SEASONS[s.season]} ${s.day}, Year ${s.year}`, year: s.year, season: s.season, caption: caption(g), data: t.toDataURL('image/jpeg', 0.82), when: Date.now() };
  await putPhoto(p); s.tally.scrapbook = (s.tally.scrapbook || 0) + 1;
  return p;
}
export async function openScrapbook(g: Game, year?: number) {
  const s = g.s, all = await listPhotos(s.name);
  const body = g.ui.openPanel('scrap', '📔 Scrapbook');
  const years = [...new Set(all.map((p) => p.year))]; const y = year ?? (years[years.length - 1] || s.year);
  body.appendChild(el('div', 'note', `Every photo you take in photo mode (P) is pasted in here, with a caption from a friend. ${all.length} photo${all.length === 1 ? '' : 's'} so far.`));
  const tabs = el('div'); tabs.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap';
  for (const yy of years) { const b = el('button', 'btn' + (yy === y ? ' active' : ''), `Year ${yy}`) as HTMLButtonElement; b.onclick = () => openScrapbook(g, yy); tabs.appendChild(b); }
  body.appendChild(tabs);
  const grid = el('div'); grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin-top:8px';
  for (const p of all.filter((p) => p.year === y)) {
    const card = el('div', 'note'); card.style.cssText = 'transform:rotate(' + ((p.when % 7) - 3) * 0.5 + 'deg)';
    card.innerHTML = `<img src="${p.data}" alt="Photo from ${esc(p.label)}" style="width:100%;border-radius:4px;border:3px solid #fff;box-shadow:0 2px 4px #0003"><div><b>${esc(p.label)}</b></div><small>${esc(p.caption)}</small>`;
    const del = el('button', 'btn', 'Remove') as HTMLButtonElement; del.onclick = () => { void deletePhoto(p.id).then(() => openScrapbook(g, y)); };
    const pc = el('button', 'btn', '📮 Send as a postcard') as HTMLButtonElement; pc.onclick = () => void openPostcard(g, p.id);
    card.append(pc, del); grid.appendChild(card);
  }
  if (!all.length) grid.appendChild(el('div', 'note', 'No photos yet. Press P for photo mode, then 📸.'));
  body.appendChild(grid);
}

// ======================= MUSIC BOX =======================
const AREA_NAMES: Record<string, string> = { title: 'Title theme', station: 'Driftwood Halt', farm: 'The Farm', town: 'The Town Square', beach: 'Driftwood Beach', forest: 'Whisperwood', mountain: 'Mount Hollow', mine: 'The Mines', ocean: 'The Open Sea', island: 'Island Breeze', underwater: 'Under the Waves', interior: 'Indoors', shop: 'Shopkeeping', home: 'Home Sweet Home', festival: 'Festival Day', christmas: 'Christmas', halloween: 'Halloween' };
export function heard(g: Game, key: string, season = -1) {
  const s = g.s; if (!s) return; const k = season >= 0 && !key.startsWith('npc:') ? `${key}|${season}` : key;
  const t: string[] = (s.flags.tunes = s.flags.tunes || []); if (!t.includes(k)) t.push(k);
}
export function tuneName(k: string) {
  if (k.startsWith('npc:')) return `${NPC_BY_ID[k.slice(4)]?.name || k.slice(4)}'s theme`;
  const [a, sea] = k.split('|'); return `${AREA_NAMES[a] || a}${sea !== undefined ? ` (${SEASONS[+sea]})` : ''}`;
}
export function playTune(g: Game, k: string) {
  const a = g.audio as any;
  if (k.startsWith('npc:')) { g.audio.villagerTheme(k.slice(4)); return; }
  const [area, sea] = k.split('|');
  a.override = area; a.themeKey = ''; g.audio.setArea(area, false, false, sea !== undefined ? +sea : -1);
}
export function stopTune(g: Game) { g.audio.clearOverride(); g.updateMusic(true); }
export function openJukebox(g: Game) {
  const tunes: string[] = g.s.flags.tunes || [];
  const body = g.ui.openPanel('jukebox', '🎶 Music Box');
  body.appendChild(el('div', 'note', `Every tune you've heard around Driftwood Hollow: ${tunes.length} so far. Villager themes join the list after their heart events.`));
  const stop = el('button', 'btn', '⏹ Stop (back to normal music)') as HTMLButtonElement; stop.onclick = () => stopTune(g); body.appendChild(stop);
  for (const k of [...tunes].sort()) { const row = el('div', 'shoprow'); row.innerHTML = `<div class="nm">${esc(tuneName(k))}</div>`; const b = el('button', 'btn', '▶ Play') as HTMLButtonElement; b.onclick = () => playTune(g, k); row.appendChild(b); body.appendChild(row); }
}

// ======================= SHAPE-CODED QUALITY =======================
export const qualityMark = (q: number) => QUALITY_SHAPE[q] || '★';

// ======================= WEATHER RADIO =======================
export function hasRadio(g: Game) { return g.s.furniture.some((f) => f.id === 'radio'); }
export function broadcast(g: Game): string[] {
  const s = g.s, out: string[] = ['📻 Good morning, Driftwood Hollow! This is Radio Hollow, with Tomas.'];
  out.push(`Today it's ${s.weather === 'sun' ? 'sunny' : s.weather}${s.event === 'heatwave' ? ', with a HEATWAVE, so water late' : s.event === 'aurora' ? ', and keep an eye on the sky tonight: aurora!' : ''}. Tomorrow: ${s.tomorrow === 'sun' ? 'sunshine' : s.tomorrow}.`);
  if (hasStation(g)) out.push(`The farm's weather station says: ${forecastText(g).join('; ')}.`);
  if (s.flags.frostTonight) out.push('Frost warning tonight! Cover your crops.');
  const fest = FESTIVALS.find((f) => f.season === s.season && f.day >= s.day && f.day - s.day <= 7);
  if (fest) out.push(fest.day === s.day ? `It's ${fest.name} today! ${fest.desc}` : `${fest.name} is coming up on ${SEASONS[s.season]} ${fest.day}.`);
  const bday = Object.entries(BIRTHDAYS).find(([, b]) => b[0] === s.season && b[1] === s.day);
  if (bday && NPC_BY_ID[bday[0]]) out.push(`Happy birthday to ${NPC_BY_ID[bday[0]].name}! Gifts count triple today.`);
  if (s.life?.proposal) out.push(`The council votes on the ${LAWS[s.life.proposal].name} on day 21.`);
  const news = s.flags.news?.[s.flags.news.length - 1] || s.herald?.[s.herald.length - 1]?.title;
  if (news) out.push(`In the news: ${news}`);
  out.push(['And remember: never make eye contact with a goose. This has been Radio Hollow.', 'That\'s all from me. Mind the geese!', 'Back to the music now. Have a lovely day, everyone.'][s.day % 3]);
  return out;
}
export function radioMorning(g: Game, lines: string[]) { if (hasRadio(g)) lines.push(`📻 ${broadcast(g).slice(1, 3).join(' ')} (Interact with your radio for the full broadcast.)`); }
export function openRadio(g: Game) { g.ui.dialog('Radio Hollow', broadcast(g), { sub: 'Morning broadcast' }); }

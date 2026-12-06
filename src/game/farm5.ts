// Farm systems, part 5: bee pollination, the weather station's 3-day forecast, the heirloom seed exchange,
// hydroponic grow tanks in the Mushroom Cave, worm bins, and farm tours for guest-house visitors.
import type { Game } from './game';
import type { GameMap, Obj } from '../world/map';
import { ITEMS, CROPS, itemName, SEASONS } from '../data/items';
import { absDay } from './state';
import { el, esc } from './ui';
import { itemIconURL } from '../render/art';

type W = 'sun' | 'rain' | 'storm' | 'snow';

// ======================= BEE POLLINATION =======================
/** Overnight: crops within 4 tiles of a bee house are pollinated (better quality); nearby fruit trees sometimes fruit extra. */
export function pollinate(g: Game, maps: GameMap[], lines: string[]) {
  const s = g.s; if (s.season === 3) return;
  let crops = 0, trees = 0;
  for (const m of maps) {
    const hives = m.objs.filter((o) => o.kind === 'beehive'); if (!hives.length) continue;
    for (const o of m.objs) {
      const near = hives.some((h) => Math.hypot(h.x - o.x, h.y - o.y) <= 4);
      if (o.kind === 'crop' && !o.data.dead) { const was = !!o.data.pollinated; o.data.pollinated = near; if (near && !was) crops++; }
      if (o.kind === 'fruittree' && near && (o.data.fruit || 0) > 0 && (o.data.fruit || 0) < 3 && Math.random() < 0.3) { o.data.fruit++; trees++; }
    }
  }
  if (crops || trees) lines.push(`🐝 Your bees pollinated ${crops} crop${crops === 1 ? '' : 's'}${trees ? ` and coaxed ${trees} extra fruit from the orchard` : ''}.`);
}
export const pollinationBonus = (o: Obj) => (o.data?.pollinated ? 0.1 : 0);

// ======================= WEATHER STATION & FORECAST =======================
// The next few days are rolled ahead of time and kept in a queue, so a forecast can tell the truth.
interface Day { w: W; frost: boolean; heat: boolean; }
function rollDay(season: number, day: number): Day {
  const r = Math.random();
  const w: W = season === 3 ? (r < 0.35 ? 'snow' : 'sun') : r < 0.05 && season === 1 ? 'storm' : r < 0.25 ? 'rain' : 'sun';
  const frost = ((season === 0 && day <= 10) || (season === 2 && day >= 18)) && Math.random() < 0.15;
  const heat = season === 1 && w === 'sun' && Math.random() < 0.1;
  return { w, frost, heat };
}
const after = (season: number, day: number, k: number) => { let d = day + k, s = season; while (d > 28) { d -= 28; s = (s + 1) % 4; } return { season: s, day: d }; };
/** Keep the forecast queue topped up: entry 0 is tomorrow. */
export function forecastQueue(g: Game): Day[] {
  const s = g.s; const q: Day[] = (s.flags.fc = s.flags.fc || []);
  while (q.length < 3) { const t = after(s.season, s.day, q.length + 1); q.push(rollDay(t.season, t.day)); }
  return q;
}
/** Called in the morning after the date advances: today's weather was decided yesterday; pop the queue. */
export function advanceForecast(g: Game) {
  const s = g.s; const q = forecastQueue(g);
  const today = q.shift()!;
  forecastQueue(g);
  return today;
}
export function hasStation(g: Game) { return g.world.get('farm').objs.some((o) => o.kind === 'wstation'); }
export function forecastText(g: Game) {
  const s = g.s, q = forecastQueue(g);
  const icon: Record<W, string> = { sun: '☀️', rain: '🌧️', storm: '⛈️', snow: '❄️' };
  return q.map((d, i) => { const t = after(s.season, s.day, i + 1); return `${icon[d.w]} ${SEASONS[t.season]} ${t.day}: ${d.w}${d.frost ? ', ❄️ frost overnight' : ''}${d.heat ? ', 🔥 heatwave' : ''}`; });
}
export function stationMorning(g: Game, lines: string[]) {
  if (!hasStation(g)) return;
  const q = forecastQueue(g);
  lines.push(`📡 Weather station: ${forecastText(g).join(' · ')}`);
  const warn = q.findIndex((d) => d.frost); if (warn >= 1) lines.push(`📡 Frost expected in ${warn + 1} days. Get your cold frames ready.`);
}
export function openStation(g: Game) {
  const body = g.ui.openPanel('station', '📡 Weather Station');
  body.appendChild(el('div', 'note', 'The station reads the sky three days ahead. Frost comes overnight in early spring and late autumn; heatwaves in summer.'));
  for (const line of forecastText(g)) body.appendChild(el('div', 'note', esc(line)));
}

// ======================= HEIRLOOM EXCHANGE =======================
// Each heirloom line has a name and a family history; a single seed can be shared as a short code.
export interface Line { name: string; history: string[]; }
export function lineFor(g: Game, crop: string): Line {
  const s = g.s; const H = (s.flags.heir = s.flags.heir || {});
  if (!H[crop]) H[crop] = { name: `${s.name}'s ${CROPS[crop].name}`, history: [`First saved on ${s.farm}, ${SEASONS[s.season]} ${s.day}, Year ${s.year}`] };
  return H[crop];
}
const sum = (t: string) => { let h = 7; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return (h % 1296).toString(36).padStart(2, '0'); };
export function makeCode(g: Game, crop: string): string | null {
  const st = g.s.inv.find((x) => x && x.id === CROPS[crop]?.seed && (x.q || 0) > 0); if (!st) return null;
  const line = lineFor(g, crop);
  const payload = JSON.stringify({ c: crop, n: line.name, h: [...line.history.slice(-4), `Given away by ${g.s.name} of ${g.s.farm}`] });
  const b = btoa(unescape(encodeURIComponent(payload)));
  st.n--; if (st.n <= 0) g.s.inv[g.s.inv.indexOf(st)] = null; g.ui.renderHotbar();
  g.s.tally.heirGiven = (g.s.tally.heirGiven || 0) + 1;
  return `HEIR-${sum(b)}-${b}`;
}
export function redeemCode(g: Game, code: string): string | null {
  const m = /^HEIR-([0-9a-z]{2})-(.+)$/.exec(code.trim()); if (!m || sum(m[2]) !== m[1]) return null;
  let d: any; try { d = JSON.parse(decodeURIComponent(escape(atob(m[2])))); } catch { return null; }
  if (!CROPS[d.c]) return null;
  const used = (g.s.flags.heirUsed = g.s.flags.heirUsed || []); if (used.includes(m[1] + m[2].slice(-12))) return 'used';
  used.push(m[1] + m[2].slice(-12));
  const H = (g.s.flags.heir = g.s.flags.heir || {});
  H[d.c] = { name: d.n, history: [...(d.h || []), `Received by ${g.s.name}, ${SEASONS[g.s.season]} ${g.s.day}, Year ${g.s.year}`] };
  g.addItem(CROPS[d.c].seed, 1, true, 1);
  return d.n;
}
export function openExchange(g: Game) {
  const s = g.s;
  const body = g.ui.openPanel('heir', '🌱 Heirloom Seed Exchange');
  body.appendChild(el('div', 'note', 'Share an heirloom seed with a friend as a short code. Each heirloom line keeps its name and history, so a seed can travel from farm to farm. Codes work once.'));
  const mine = s.inv.filter((x) => x && ITEMS[x.id]?.cat === 'seed' && (x.q || 0) > 0);
  for (const st of mine) {
    const crop = ITEMS[st!.id].crop!; const line = lineFor(g, crop);
    const row = el('div', 'shoprow'); row.innerHTML = `<img class="icon" src="${itemIconURL(st!.id)}" alt=""><div class="nm"><b>${esc(line.name)}</b> ×${st!.n}<small>${line.history.map(esc).join(' → ')}</small></div>`;
    const b = el('button', 'btn', 'Make a code') as HTMLButtonElement;
    b.onclick = () => { const code = makeCode(g, crop); if (code) { out.value = code; out.select(); navigator.clipboard?.writeText(code).catch(() => {}); g.ui.toast('Code copied. The seed is in the post!'); } };
    row.appendChild(b); body.appendChild(row);
  }
  if (!mine.length) body.appendChild(el('div', 'note', 'You have no heirloom seeds right now. Let a ripe crop go to seed to find some.'));
  const out = document.createElement('textarea'); out.className = 'codebox'; out.readOnly = true; out.placeholder = 'Your code appears here'; out.setAttribute('aria-label', 'Your heirloom code');
  const inp = document.createElement('textarea'); inp.className = 'codebox'; inp.placeholder = "Paste a friend's heirloom code"; inp.setAttribute('aria-label', 'Friend code'); inp.onkeydown = (e) => e.stopPropagation();
  const r = el('button', 'btn', 'Plant the friendship (redeem)') as HTMLButtonElement;
  r.onclick = () => { const n = redeemCode(g, inp.value); g.ui.toast(n === 'used' ? 'That code has already been used.' : n ? `You received an heirloom seed: ${n}!` : "That code doesn't look right."); if (n && n !== 'used') openExchange(g); };
  body.append(out, inp, r);
}

// ======================= GROW TANKS (HYDROPONICS) =======================
const LEAFY = new Set(['cabbage', 'snowpea', 'rice', 'wheat']);
export const tankOk = (crop: string) => LEAFY.has(crop) || ITEMS[crop]?.icon === 'leafy';
export function tankInteract(g: Game, o: Obj): boolean {
  if (o.kind !== 'growtank') return false;
  const d = o.data, h = g.held();
  if (d.ready) { g.addItem(d.crop, 2, false, 1); d.crop = null; d.ready = false; d.grown = 0; g.audio.sfx('harvest'); return true; }
  if (h?.id === 'can') { d.water = 3; g.audio.sfx('water'); g.ui.toast('Topped up. The tank has water for 3 nights.'); return true; }
  if (!d.crop && h && ITEMS[h.id]?.cat === 'seed') {
    const crop = ITEMS[h.id].crop!;
    if (!tankOk(crop)) { g.ui.toast('Grow tanks suit leafy crops and grains: cabbage, snow peas, wheat, rice.'); return true; }
    d.crop = crop; d.grown = 0; d.days = CROPS[crop].days; g.removeItem(h.id, 1); g.audio.sfx('hoe'); g.ui.toast(`${CROPS[crop].name} is growing in the tank. Any season, no soil needed.`); return true;
  }
  g.ui.toast(d.crop ? `${CROPS[d.crop].name}: ${Math.max(0, d.days - d.grown)} night(s) to go. ${d.fed ? 'Fed by your ditches.' : d.water ? `Water for ${d.water} night(s).` : 'Needs water! (watering can, or irrigation ditches on the farm)'}` : 'An empty grow tank. Hold leafy seeds and interact to plant.');
  return true;
}
export function tanksOvernight(g: Game, irrigated: boolean, lines: string[]) {
  if (!g.s.mushcaveLvl) return;
  const cave = g.world.get('mushcave'); let k = 0;
  for (const o of cave.objs) if (o.kind === 'growtank' && o.data.crop && !o.data.ready) {
    o.data.fed = irrigated;
    if (irrigated || (o.data.water || 0) > 0) { if (!irrigated) o.data.water--; o.data.grown++; if (o.data.grown >= o.data.days) { o.data.ready = true; k++; } }
  }
  if (k) lines.push(`💧 ${k} grow tank${k > 1 ? 's are' : ' is'} ready to harvest in the Mushroom Cave.`);
}

// ======================= WORM BIN =======================
const FOOD = new Set(['fiber', 'sap', 'seaweed', 'driftwood', 'sock', 'feather', 'mushroom', 'dandelion', 'wild_garlic']);
export const wormFood = (id: string) => FOOD.has(id) || ITEMS[id]?.cat === 'crop';
export function wormInteract(g: Game, o: Obj): boolean {
  if (o.kind !== 'wormbin') return false;
  const d = o.data, h = g.held();
  if (d.ready) { g.addItem('compost', d.ready.compost, true); g.addItem('bait', d.ready.bait, true); g.ui.toast(`+${d.ready.compost} Compost, +${d.ready.bait} Bait from the worm bin.`); d.ready = null; g.audio.sfx('pickup'); return true; }
  if (h && wormFood(h.id)) { d.food = (d.food || 0) + h.n; g.removeItem(h.id, h.n); g.audio.sfx('hoe'); g.ui.toast(`The worms wriggle happily. (${d.food} scraps in the bin)`); return true; }
  g.ui.toast(`A worm bin with ${d.food || 0} scraps. Feed it fiber, weeds, seaweed, crops or junk. Every 5 scraps become 1 compost and 2 bait overnight.`);
  return true;
}
export function wormsOvernight(farm: GameMap, lines: string[]) {
  let made = 0;
  for (const o of farm.objs) if (o.kind === 'wormbin' && (o.data.food || 0) >= 5) {
    const k = Math.floor(o.data.food / 5); o.data.food -= k * 5;
    o.data.ready = { compost: (o.data.ready?.compost || 0) + k, bait: (o.data.ready?.bait || 0) + k * 2 }; made += k;
  }
  if (made) lines.push(`🪱 The worms made ${made} compost and ${made * 2} bait.`);
}

// ======================= FARM TOURS =======================
export function placeSign(g: Game, o: Obj) { const farm = g.world.get('farm'); o.data.n = farm.objs.filter((x) => x.kind === 'toursign').length; }
/** What guests saw on the tour route (within 3 tiles of each signpost). */
export function tourHighlights(g: Game): { stops: number; seen: string[] } {
  const farm = g.world.get('farm');
  const signs = farm.objs.filter((o) => o.kind === 'toursign').sort((a, b) => (a.data.n || 0) - (b.data.n || 0));
  const seen = new Set<string>();
  for (const sg of signs) for (const o of farm.objs) {
    if (Math.hypot(o.x - sg.x, o.y - sg.y) > 3) continue;
    if (o.kind === 'crop' && !o.data.dead) seen.add(`the ${CROPS[o.data.crop].name.toLowerCase()}${o.data.heirloom ? ' (an heirloom!)' : ''}`);
    else if (o.kind === 'fruittree') seen.add('the orchard');
    else if (o.kind === 'beehive') seen.add('the bees');
    else if (o.kind === 'farmdecor') seen.add(`the ${itemName(o.data.d).toLowerCase()}`);
    else if (o.kind === 'machine') seen.add('the artisan machines');
    else if (o.kind === 'wormbin') seen.add('the worm bin (surprisingly charming)');
  }
  return { stops: signs.length, seen: [...seen] };
}
/** Tour reviews pay a little more and say what guests saw. */
export function tourReview(g: Game): { mult: number; text: string | null } {
  const t = tourHighlights(g);
  if (t.stops < 3 || !t.seen.length) return { mult: 1, text: null };
  const pick = t.seen.slice(0, 3);
  return { mult: 1.2, text: `The farm tour was the highlight: ${pick.join(', ')}. ${t.stops} signposts, no getting lost!` };
}
void absDay;

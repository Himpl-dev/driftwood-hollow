// Farm systems, part 6: crop diseases and herbal remedies, greenhouse climate beds for exotic crops, grooming
// and training animals for the show circuit, buying land beyond the fences, horses (and the Midsummer Gallop),
// and festival days hosted on your own farm (apple pressing, sheep shearing, pumpkin carving).
import type { Game } from './game';
import type { GameMap, Obj } from '../world/map';
import { CROPS, EXOTIC, FRUITS } from '../data/items';
import { ANIMALS } from '../data/shops';
import { NPCS, NPC_BY_ID } from '../data/npcs';
import { absDay, AnimalState } from './state';
import { growCrops } from './farmplus';
import { animalMenu, fairScore, traitsOf } from './farm4';
import { todayFest } from './seasonal';
import { T } from '../world/tiles';
import { LANDS, landId, ensureLandGates } from '../world/build6';
import { el } from './ui';

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// ======================= CROP DISEASES =======================
export const DISEASES: Record<string, string> = { rust: 'rust (orange spots)', mildew: 'mildew (white dust)', blight: 'blight (dark patches)' };
/** Overnight: diseases appear in wet weather, spread to neighbours and kill a crop after 4 nights. */
export function overnightDisease(g: Game, maps: GameMap[], wet: boolean, lines: string[]) {
  const s = g.s; let fresh = 0, spread = 0, died = 0;
  for (const m of maps) {
    const crops = m.objs.filter((o) => o.kind === 'crop' && !o.data.dead);
    for (const o of crops) {
      const d = o.data;
      if (d.immune !== undefined && d.immune !== s.season) delete d.immune;
      if (d.disease) {
        d.sick = (d.sick || 0) + 1;
        if (d.sick >= 4) { d.dead = true; d.disease = null; died++; continue; }
        if (Math.random() < 0.3) for (const [dx, dy] of N4) { const n = m.objAt(o.x + dx, o.y + dy); if (n?.kind === 'crop' && !n.data.dead && !n.data.disease && n.data.immune === undefined && !(n.data.heirloom && Math.random() < 0.5)) { n.data.disease = d.disease; n.data.sick = 0; spread++; break; } }
        continue;
      }
      if (!wet || m.meta.greenhouse || d.immune !== undefined || s.season === 3) continue;
      if (Math.random() < (d.heirloom ? 0.007 : 0.015)) { d.disease = ['rust', 'mildew', 'blight'][Math.floor(Math.random() * 3)]; d.sick = 0; fresh++; }
    }
  }
  if (fresh || spread) lines.push(`🍂 Disease on your crops: ${fresh + spread} infected${spread ? ` (${spread} caught it from a neighbour)` : ''}. Diseased crops stop growing and die after 4 nights. Craft a Herbal Spray (K) to cure them.`);
  if (died) lines.push(`🥀 ${died} diseased crop${died > 1 ? 's' : ''} died.`);
}
export function applySpray(g: Game) {
  const o = g.map.objAt(g.target!.x, g.target!.y);
  if (o?.kind !== 'crop' || o.data.dead) { g.ui.toast('Use the herbal spray on a crop.'); return; }
  const was = o.data.disease; o.data.disease = null; o.data.sick = 0; o.data.immune = g.s.season;
  g.removeItem('herbal_spray', 1); g.audio.sfx('water'); g.spawnParticles(o.x * 16 + 8, o.y * 16, '#9ae07a', 10, 30);
  g.ui.toast(was ? `Cured the ${CROPS[o.data.crop].name.toLowerCase()} of ${was}! It resists disease for the rest of the season.` : `The ${CROPS[o.data.crop].name.toLowerCase()} is protected from disease for the rest of the season.`);
}
/** Diseased crops can't be harvested until they're cured. Returns true if it blocked the harvest. */
export function harvestBlock(g: Game, o: Obj): boolean {
  if (!o.data?.disease) return false;
  g.ui.toast(`This ${CROPS[o.data.crop].name.toLowerCase()} has ${DISEASES[o.data.disease]}. Cure it with a Herbal Spray before it spreads. (${4 - (o.data.sick || 0)} night(s) left)`);
  return true;
}

// ======================= GREENHOUSE CLIMATE BEDS =======================
export type Zone = 'tropical' | 'temperate' | 'alpine';
const ZONE_NAME: Record<Zone, string> = { tropical: '🌴 Tropical', temperate: '🌿 Temperate', alpine: '🏔️ Alpine' };
export function zones(s: any): { upper: Zone; lower: Zone } { return (s.flags.zones = s.flags.zones || { upper: 'temperate', lower: 'temperate' }); }
export const bedOf = (o: { y: number }) => (o.y < 6 ? 'upper' : 'lower');
/** Exotic crops only grow in a greenhouse bed set to their climate (and never outdoors). */
export function zoneBlocked(g: Game, m: GameMap, o: Obj): boolean {
  const want = EXOTIC[o.data?.crop]; if (!want) return false;
  if (!m.meta.greenhouse) return true;
  return zones(g.s)[bedOf(o)] !== want;
}
export function ensurePanel(m: GameMap) {
  if (!m.meta.greenhouse || m.objs.some((o) => o.kind === 'zonepanel')) return;
  for (const [x, y] of [[14, 6], [1, 6], [13, 10], [2, 10]]) if (m.free(x, y)) { m.add('zonepanel', x, y, { data: {} }); return; }
}
export function openZones(g: Game) {
  const z = zones(g.s);
  const body = g.ui.openPanel('zones', '🌡️ Greenhouse Climate');
  body.appendChild(el('div', 'note', 'Set each bed\'s climate. Ordinary crops grow in any setting. Exotic crops (pineapple and vanilla love the tropics; edelweiss and cloudberries need the alpine cold) grow only in a bed set to their climate. Pippa sells exotic seeds once the greenhouse is restored.'));
  for (const bed of ['upper', 'lower'] as const) {
    const row = el('div', 'shoprow'); row.innerHTML = `<div class="nm"><b>${bed === 'upper' ? 'Upper bed' : 'Lower bed'}</b><small>Now: ${ZONE_NAME[z[bed]]}</small></div>`;
    for (const k of ['tropical', 'temperate', 'alpine'] as Zone[]) { const b = el('button', 'btn' + (z[bed] === k ? ' active' : ''), ZONE_NAME[k]) as HTMLButtonElement; b.onclick = () => { z[bed] = k; g.audio.sfx('menu'); openZones(g); }; row.appendChild(b); }
    body.appendChild(row);
  }
}

// ======================= GROOMING, TRAINING & THE SHOW CIRCUIT =======================
/** Second interaction with an animal on the same day: groom, train, or (if they adore you) breed. */
export function animalOptions(g: Game, a: AnimalState): boolean {
  const s = g.s, A = a as any, def = ANIMALS[a.type], today = absDay(s);
  g.ui.dialog('', `${a.name} the ${def.name.toLowerCase()} · ♥ ${Math.round(a.heart / 100)}/10 · show training ${A.training || 0}/10${A.groomed === today ? ' · groomed today ✨' : ''}`, { choices: [
    { label: A.groomed === today ? 'Groomed already today' : '🪮 Groom', disabled: A.groomed === today, fn: () => { A.groomed = today; a.heart = Math.min(1000, a.heart + 10); g.audio.sfx('pickup'); g.ui.toast(`${a.name} looks glossy and pleased with themselves.`); } },
    { label: A.trained === today ? 'Trained already today' : '🎓 Train for shows', disabled: A.trained === today || (A.training || 0) >= 10, fn: () => { A.trained = today; A.training = Math.min(10, (A.training || 0) + 1); g.energy(4); g.ui.toast(`${a.name} practises standing nicely. (Training ${A.training}/10)`); } },
    { label: '💞 Breeding...', fn: () => { if (!animalMenu(g, a)) g.ui.toast(`${a.name} needs to adore you (7+ hearts), with another of their kind who does too.`); } },
    { label: 'Leave them be' },
  ] });
  return true;
}
export const SHOWS: Record<string, { town: string; trait: string; season: number; day: number }> = {
  show_fernmouth: { town: 'Fernmouth', trait: 'glossy', season: 0, day: 18 },
  show_ashby: { town: 'Ashby-on-Sea', trait: 'gentle', season: 1, day: 16 },
  show_crumbling: { town: 'Little Crumbling', trait: 'prolific', season: 2, day: 18 },
};
export function showToday(s: any) { const k = Object.keys(SHOWS).find((id) => SHOWS[id].season === s.season && SHOWS[id].day === s.day); return k ? { id: k, ...SHOWS[k] } : null; }
export function showBoard(g: Game) {
  const s = g.s, sh = showToday(s);
  if (!sh || s.time < 540 || s.time >= 900) return g.ui.dialog('', `THE SHOW CIRCUIT (trains from this platform)\n${Object.values(SHOWS).map((x) => `• ${x.town}: ${['Spring', 'Summer', 'Autumn'][x.season]} ${x.day}, judges prize ${x.trait[0].toUpperCase() + x.trait.slice(1)} animals`).join('\n')}\nGroom and train your animals (talk to them twice) to do well.`);
  const key = `${sh.id}_${s.year}`; if (s.flags[key]) return g.ui.toast('You have already shown an animal at this show. Next season!');
  if (!s.animals.length) return g.ui.toast('You need an animal to enter.');
  const best = [...s.animals].sort((a, b) => scoreAt(b, sh.trait, s) - scoreAt(a, sh.trait, s)).slice(0, 4);
  g.ui.dialog('', `All aboard for the ${sh.town} Animal Show! The judges there prize ${sh.trait} animals. Who will you take?`, { choices: [...best.map((a) => ({ label: `${a.name} the ${ANIMALS[a.type].name.toLowerCase()} (training ${(a as any).training || 0})`, fn: () => judgeShow(g, sh, a) })), { label: 'Not today' }] });
}
const scoreAt = (a: AnimalState, trait: string, s: any) => fairScore(a) + ((a as any).training || 0) * 4 + ((a as any).groomed === absDay(s) ? 15 : 0) + (traitsOf(a).includes(trait) ? 25 : 0);
export function judgeShow(g: Game, sh: { id: string; town: string; trait: string }, a: AnimalState, roll = Math.random) {
  const s = g.s; s.flags[`${sh.id}_${s.year}`] = true; s.time = Math.min(1500, s.time + 300);
  const mine = scoreAt(a, sh.trait, s) + Math.round(roll() * 10);
  const field = [[`${sh.town}'s champion`, 85 + Math.round(roll() * 20) + s.year * 3], ['A very proud duke', 70 + Math.round(roll() * 25)], ['Twin sisters with matching goats', 60 + Math.round(roll() * 25)]] as [string, number][];
  field.push([`${a.name} (yours)`, mine]); field.sort((x, y) => y[1] - x[1]);
  const place = field.findIndex((f) => f[0].endsWith('(yours)')) + 1;
  if (place === 1) { s.gold += 800; s.stats.earned += 800; if (!s.flags.showCup) { s.flags.showCup = true; g.addItem('show_cup', 1, true); } s.tally.showWins = (s.tally.showWins || 0) + 1; }
  else if (place === 2) { s.gold += 300; }
  g.audio.sfx(place === 1 ? 'solve' : 'coin');
  g.ui.dialog(`${sh.town} Animal Show`, ['You spend the day at the show: rosettes, cake, and a judge who sniffs every animal\'s ears.', field.map((f, i) => `${['🥇', '🥈', '🥉', '4th'][i]} ${f[0]}: ${f[1]}`).join('\n'), place === 1 ? `${a.name} wins! +800g${s.flags.showCup && s.tally.showWins === 1 ? ' and the Show Circuit Cup' : ''}.` : place === 2 ? 'Second place! +300g.' : 'No rosette this time. More training and grooming will help.']);
  return place;
}

// ======================= LAND BEYOND THE FENCES =======================
export function owns(s: any, k: string) { return (s.flags.lands || []).includes(k); }
export function buyLand(g: Game, k: string) {
  const s = g.s; s.flags.lands = s.flags.lands || []; if (owns(s, k)) return false;
  s.flags.lands.push(k); const farm = g.world.get('farm'); ensureLandGates(farm, s); farm.ver++;
  g.ui.toast(`🏞️ ${LANDS[k].name} is yours! A new gate on the east side of your farm leads there.`);
  return true;
}
export function landGate(g: Game, o: Obj) { const k = o.data.to; g.warpTo(landId(k), -1, -1, 3, 'door'); }
export function landMaps(g: Game) { return (g.s.flags.lands || []).map((k: string) => g.world.get(landId(k))); }
/** Overnight growth on your extra land, plus each piece's speciality. */
export function overnightLand(g: Game, rain: boolean, seasonChange: boolean, nextSeason: number) {
  for (const m of landMaps(g)) {
    growCrops(g, m, rain, seasonChange, nextSeason);
    if (m.meta.land === 'marsh') for (const o of m.objs) if (o.kind === 'crop' && !o.data.dead && ['cranberry', 'rice', 'frostberry'].includes(o.data.crop) && Math.random() < 0.5 && o.data.grown < CROPS[o.data.crop].days) o.data.grown++;
    for (let i = 0; i < m.tiles.length; i++) if (m.tiles[i] === T.Tilled && !m.grid[i] && !m.watered.has(i) && Math.random() < 0.12) m.tiles[i] = T.Grass;
    m.watered.clear(); m.ver++;
  }
}
export function morningLand(g: Game) { const s = g.s; if (s.weather !== 'rain' && s.weather !== 'storm') return; for (const m of landMaps(g)) for (let i = 0; i < m.tiles.length; i++) if (m.tiles[i] === T.Tilled) m.watered.add(i); }
export const vineyardBonus = (m: GameMap, crop: string) => (m.meta.land === 'vineyard' && FRUITS.has(crop) ? (crop === 'grape' ? 0.25 : 0.15) : 0);

// ======================= HORSES =======================
export function hasHorse(s: any) { return !!s.flags.horse; }
export function buyHorse(g: Game) {
  const s = g.s; if (hasHorse(s)) return false;
  if (!owns(s, 'meadow')) { g.ui.toast('Farley: "A horse needs room to run. Buy the meadow from Bertram first."'); return false; }
  s.flags.horse = { name: 'Clover', bond: 100, groomed: -1, coat: ['#8a5a30', '#3a2a20', '#d8c8a8', '#a06a3a'][s.seed % 4] };
  g.addItem('horse_whistle', 1, true);
  g.ui.prompt('Name your horse', 'Clover', (v) => { s.flags.horse.name = (v || 'Clover').slice(0, 14); g.ui.toast(`🐎 ${s.flags.horse.name} is waiting in the meadow stable. Use the whistle outdoors to ride.`); });
  return true;
}
export function toggleRide(g: Game) {
  const s = g.s, h = s.flags.horse; if (!h) return;
  if (s.flags.riding) { s.flags.riding = false; g.audio.sfx('pickup'); g.ui.toast(`You hop down. ${h.name} trots off home.`); return; }
  if (!g.map.outdoor || g.map.kind !== 'normal') { g.ui.toast('Horses stay outdoors (and on dry land).'); return; }
  s.flags.riding = true; g.audio.sfx('whistle'); h.bond = Math.min(1000, h.bond + 2);
  g.ui.toast(`${h.name} canters over and you swing into the saddle. (Use the whistle again to get off.)`);
}
export const rideSpeed = (g: Game) => (g.s.flags.riding ? 1.8 : 1);
export function onEnter(g: Game) {
  const s = g.s, m = g.map;
  if (s.flags.riding && (!m.outdoor || m.kind !== 'normal')) s.flags.riding = false;
  if (m.id === landId('meadow') && hasHorse(s) && !s.flags.riding && !m.objs.some((o) => o.kind === 'horse')) { const sp = m.spots.horse; m.add('horse', sp.x, sp.y, { data: { coat: s.flags.horse.coat, dir: 2, groomed: s.flags.horse.groomed === absDay(s) } }); }
  if (m.meta.greenhouse) ensurePanel(m);
}
export function horseInteract(g: Game, o: Obj) {
  const s = g.s, h = s.flags.horse; if (!h) return;
  if (h.groomed === absDay(s)) return g.ui.toast(`${h.name} nuzzles your pocket for a carrot. Bond: ${Math.round(h.bond / 100)}/10.`);
  h.groomed = absDay(s); h.bond = Math.min(1000, h.bond + 30); o.data.groomed = true; g.audio.sfx('pickup');
  g.ui.toast(`You brush ${h.name} until they shine. Bond: ${Math.round(h.bond / 100)}/10. (Groomed horses race better.)`);
}
/** The Midsummer Gallop: talk to Farley on the beach on Summer 8. */
export function gallopTalk(g: Game, npcId: string): boolean {
  const s = g.s; if (npcId !== 'farley' || todayFest(g)?.id !== 'gallop' || g.map.id !== 'beach' || s.time < 540 || s.time >= 720) return false;
  if (s.flags['gallop_' + s.year]) { g.ui.dialog('Farley', "What a race! Same time next summer.", { portrait: '_' }); return true; }
  if (!hasHorse(s)) { g.ui.dialog('Farley', "The Midsummer Gallop! You'll need a horse, mind. I sell 'em, once you've got a meadow.", { portrait: '_' }); return true; }
  g.ui.dialog('Farley', `Ready to race ${s.flags.horse.name} down the beach? Three riders, one finish line, a lot of sand.`, { portrait: '_', choices: [{ label: 'Race!', fn: () => runGallop(g) }, { label: 'Not yet' }] });
  return true;
}
export function runGallop(g: Game, roll = Math.random) {
  const s = g.s, h = s.flags.horse; s.flags['gallop_' + s.year] = true;
  const me = h.bond / 12 + (h.groomed === absDay(s) ? 15 : 0) + roll() * 40;
  const field: [string, number][] = [[`${h.name} (you)`, Math.round(me)], ["Farley's mare Thunderbiscuit", Math.round(55 + roll() * 35)], ["Briar's pony Nettle", Math.round(45 + roll() * 40 + Math.min(20, s.rival.wins * 4))]];
  field.sort((a, b) => b[1] - a[1]); const place = field.findIndex((f) => f[0].endsWith('(you)')) + 1;
  if (place === 1) { s.gold += 1000; s.stats.earned += 1000; if (!s.flags.gallopTrophy) { s.flags.gallopTrophy = true; g.addItem('gallop_trophy', 1, true); } }
  h.bond = Math.min(1000, h.bond + 50); g.fireworksT = place === 1 ? 2 : 0; g.audio.sfx(place === 1 ? 'solve' : 'coin');
  g.ui.dialog('Midsummer Gallop', ['Hooves thunder down the sand as the whole town cheers from the dunes!', field.map((f, i) => `${['🥇', '🥈', '🥉'][i]} ${f[0]}`).join('\n'), place === 1 ? `You win! +1,000g${s.flags.gallopTrophy ? ' and the Gallop Trophy' : ''}.` : 'A grand ride! Groom your horse on race morning and ride often to build your bond.']);
  return place;
}

// ======================= FARM FESTIVAL DAYS =======================
const EVENT: Record<string, { from: number; to: number; title: string }> = { pressing: { from: 600, to: 960, title: 'Apple-Pressing Day' }, shearing: { from: 600, to: 960, title: 'Sheep-Shearing Day' }, carving: { from: 1080, to: 1320, title: 'Pumpkin Carving Night' } };
export function eventToday(g: Game) { const f = todayFest(g); return f && EVENT[f.id] ? f.id : null; }
export function eventGuests(s: any): string[] { return NPCS.filter((n) => !n.id.startsWith('child_') && s.rel[n.id]?.met && !n.days && !((n as any).newcomer && !s.life?.movedIn)).sort((a, b) => (s.rel[b.id].pts || 0) - (s.rel[a.id].pts || 0)).slice(0, 4).map((n) => n.id); }
/** Morning of a farm festival: set out the table and gathering spots by the house. */
export function eventMorning(g: Game, lines: string[]) {
  const k = eventToday(g); const farm = g.world.get('farm');
  for (const o of [...farm.objs]) if (o.kind === 'eventtable') farm.remove(o);
  if (!k) return;
  const c = farm.spots.visit || { x: 30, y: 14 };
  let spot: { x: number; y: number } | null = null;
  for (let r = 1; r < 8 && !spot; r++) for (let dy = -r; dy <= r && !spot; dy++) for (let dx = -r; dx <= r && !spot; dx++) if (farm.free(c.x + dx, c.y + dy, 2, 1) && !farm.warpAt(c.x + dx, c.y + dy)) spot = { x: c.x + dx, y: c.y + dy };
  if (!spot) return;
  farm.add('eventtable', spot.x, spot.y, { w: 2, h: 1, data: { kind: k, done: false } });
  let n = 0; for (let r = 1; r < 6 && n < 4; r++) for (const [dx, dy] of [[-r, 1], [r + 1, 1], [-r, -1], [r + 1, -1]]) if (n < 4 && farm.free(spot.x + dx, spot.y + dy)) farm.spot('fe' + n++, spot.x + dx, spot.y + dy);
  lines.push(`🎉 It's ${EVENT[k].title}! Friends will gather at the table by your house (${Math.floor(EVENT[k].from / 60)}:00–${Math.floor(EVENT[k].to / 60)}:00).`);
}
export function eventSchedule(g: Game, id: string): string | null {
  const k = eventToday(g); if (!k) return null; const e = EVENT[k], t = g.s.time;
  if (t < e.from || t >= e.to) return null;
  const i = eventGuests(g.s).indexOf(id); return i >= 0 && g.world.get('farm').spots['fe' + i] ? `farm:fe${i}` : null;
}
export function eventTable(g: Game, o: Obj) {
  const s = g.s, k = o.data.kind, guests = eventGuests(s);
  if (o.data.done) return g.ui.toast('What a lovely day it was. The table is covered in crumbs.');
  if (s.time < EVENT[k].from || s.time >= EVENT[k].to) return g.ui.toast(`${EVENT[k].title} runs ${Math.floor(EVENT[k].from / 60)}:00–${Math.floor(EVENT[k].to / 60)}:00.`);
  let msg = '';
  if (k === 'pressing') {
    let n = 0; for (const st of [...s.inv]) if (st && FRUITS.has(st.id) && n < 12) { const t = Math.min(st.n, 12 - n); g.removeItem(st.id, t); n += t; }
    if (!n) return g.ui.toast('Bring fruit to press! Apples, berries, grapes... any fruit at all.');
    g.addItem('juice', n, true, 1); msg = `Everyone takes a turn on the press. ${n} fruit become ${n} bottles of silver-quality juice.`;
  } else if (k === 'shearing') {
    const sheep = s.animals.filter((a) => a.type === 'sheep'); if (!sheep.length) { s.gold += 100; msg = "No sheep of your own, so Farley lends you one. You don't win, but everyone laughs a lot. (+100g for entertainment)"; }
    else { for (const a of sheep) { g.addItem('wool', 1, true); a.produce = null; } s.gold += 300; s.stats.earned += 300; msg = `You shear ${sheep.length} sheep in record time and win the Fastest Shears rosette! +${sheep.length} wool, +300g.`; }
  } else {
    const n = Math.min(3, g.count('pumpkin')); if (!n) return g.ui.toast('Bring pumpkins to carve! (One lantern per pumpkin, up to three.)');
    g.removeItem('pumpkin', n); g.addItem('jack_o_lantern', n, true); g.addItem('candy', 4, true); msg = `You carve ${n} jack-o'-lantern${n > 1 ? 's' : ''} by candlelight while Desmond plays something spooky.`;
  }
  o.data.done = true; for (const id of guests) g.addPts(id, 60); s.tally.farmEvents = (s.tally.farmEvents || 0) + 1; g.audio.sfx('solve');
  g.ui.dialog(EVENT[k].title, [msg, `${guests.map((id) => NPC_BY_ID[id].name).join(', ')} had a wonderful time on ${s.farm}.`]);
}

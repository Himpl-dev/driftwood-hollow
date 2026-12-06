// Farm systems, part 4: cold frames & shade cloth against frost snaps and heatwaves, seed saving and
// heirloom seeds, irrigation ditches, the mushroom cave and tree tappers, farm reputation, and animal
// breeding with traits (shown off at the summer County Fair).
import type { Game } from './game';
import type { GameMap, Obj } from '../world/map';
import { ITEMS, CROPS, itemName, SEASONS } from '../data/items';
import { ANIMALS } from '../data/shops';
import { T } from '../world/tiles';
import { TS } from '../render/renderer';
import { absDay, hearts, AnimalState } from './state';
import { isFreshWater } from './farmplus';
import { el, esc } from './ui';

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

// ======================= COLD FRAMES & SHADE CLOTH =======================
export function applyCover(g: Game, id: 'cold_frame' | 'shade_cloth') {
  const o = g.map.objAt(g.target!.x, g.target!.y);
  if (o?.kind !== 'crop' || o.data.dead) { g.ui.toast(`Use the ${itemName(id).toLowerCase()} on a planted crop.`); return; }
  const kind = id === 'cold_frame' ? 'frame' : 'cloth';
  if (o.data.cover === kind) { g.ui.toast('This crop is already covered.'); return; }
  if (o.data.cover) g.addItem(o.data.cover === 'frame' ? 'cold_frame' : 'shade_cloth', 1, true);
  o.data.cover = kind; g.removeItem(id, 1); g.audio.sfx('hoe');
  g.ui.toast(kind === 'frame' ? `${CROPS[o.data.crop].name} is snug under glass. Frost can't touch it.` : `${CROPS[o.data.crop].name} is in the shade. Heatwaves won't wilt it, and it may ripen to a better quality.`);
}
/** Morning forecast: frost snaps come in early spring and late autumn. */
export function rollFrost(g: Game, lines: string[]) {
  const s = g.s;
  // frost comes from the forecast queue (see farm5), so the weather station can warn about it in advance
  s.flags.frostTonight = !!s.flags.todayFrost;
  if (s.flags.frostTonight) lines.push('❄️ FROST WARNING tonight! Uncovered crops may be set back or killed. Cold frames (K to craft) protect them.');
}
/** Called every in-game minute: shade cloth keeps soil damp through the heatwave's peak. */
export function onMinute(g: Game) {
  const s = g.s;
  if (s.event === 'heatwave' && s.time === 841) {
    const farm = g.world.maps.get('farm'); if (!farm) return;
    let k = 0; for (const o of farm.objs) if (o.kind === 'crop' && o.data.cover === 'cloth') { farm.watered.add(farm.i(o.x, o.y)); k++; }
    if (k) g.ui.toast(`Your shade cloth kept ${k} crop${k > 1 ? 's' : ''} cool and damp.`);
  }
}

// ======================= OVERNIGHT: FROST, HEAT, SEEDS, TAPS, MUSHROOMS =======================
export function overnight(g: Game, farm: GameMap, lines: string[]) {
  const s = g.s;
  let nipped = 0, killed = 0, wilted = 0, seeded = 0;
  for (const o of [...farm.objs]) {
    if (o.kind !== 'crop' || o.data.dead) continue;
    const cd = CROPS[o.data.crop];
    if (s.flags.frostTonight && o.data.cover !== 'frame' && !s.creatures.emberbeetle) {
      if (Math.random() < 0.15) { o.data.dead = true; killed++; continue; }
      if (Math.random() < 0.5 && o.data.grown > 0) { o.data.grown--; nipped++; }
    }
    if (s.event === 'heatwave' && o.data.cover !== 'cloth' && !farm.watered.has(farm.i(o.x, o.y)) && Math.random() < 0.2) { o.data.dead = true; wilted++; continue; }
    // ripe, non-regrowing crops left alone for 3 nights go to seed
    if (o.data.grown >= cd.days && !cd.regrow) {
      o.data.ripe = (o.data.ripe || 0) + 1;
      if (o.data.ripe >= 3 && !o.data.seeded) { o.data.seeded = true; seeded++; }
    }
  }
  if (killed || nipped) lines.push(`❄️ The frost killed ${killed} crop${killed === 1 ? '' : 's'} and set back ${nipped}. Cold frames would have saved them.`);
  if (wilted) lines.push(`🔥 ${wilted} thirsty crop${wilted > 1 ? 's' : ''} wilted in the heat. Shade cloth helps.`);
  if (seeded) lines.push(`🌾 ${seeded} ripe crop${seeded > 1 ? 's have' : ' has'} gone to seed. Harvest them for free seeds (and maybe an heirloom).`);
  s.flags.frostTonight = false;
  // tree tappers
  let syrup = 0;
  for (const o of farm.objs) if (o.kind === 'tree' && o.data.tap && !o.data.tap.ready) {
    if (s.season === 3) continue;
    const every = s.season === 0 && s.day <= 14 ? 2 : 5;
    o.data.tap.days = (o.data.tap.days || 0) + 1;
    if (o.data.tap.days >= every) { o.data.tap.ready = true; o.data.tap.days = 0; syrup++; }
  }
  if (syrup) lines.push(`🍁 ${syrup} tapper${syrup > 1 ? 's are' : ' is'} full of syrup.`);
  // mushroom logs in the cave
  if (s.mushcaveLvl) {
    const cave = g.world.get('mushcave'); let grew = 0;
    for (const o of cave.objs) if (o.kind === 'mushlog' && !o.data.ready) {
      o.data.days = (o.data.days || 0) + 1;
      if (o.data.days >= 2) { const r = Math.random(); o.data.ready = r < 0.06 ? 'truffle' : r < 0.3 ? 'chanterelle' : 'mushroom'; o.data.days = 0; grew++; }
    }
    if (grew) lines.push(`🍄 Mushrooms sprouted on ${grew} log${grew > 1 ? 's' : ''} in your Mushroom Cave.`);
  }
}

// ======================= SEED SAVING =======================
/** Harvesting a crop that went to seed gives seeds instead of produce. Returns true if handled. */
export function harvestSeeded(g: Game, o: Obj): boolean {
  if (!o.data.seeded) return false;
  const cd = CROPS[o.data.crop];
  const n = 2 + Math.floor(Math.random() * 3);
  const heir = Math.random() < (o.data.heirloom ? 0.5 : 0.1);
  g.addItem(cd.seed, heir ? n - 1 : n, true);
  if (heir) g.addItem(cd.seed, 1, true, 1);
  g.map.remove(o); g.audio.sfx('harvest');
  g.spawnParticles(o.x * TS + 8, o.y * TS, '#f4f0e0', 10, 30);
  g.floater(o.x * TS + 8, o.y * TS - 6, `+${n} ${cd.name} seeds${heir ? ' (1 Heirloom!)' : ''}`, heir ? '#ffd23a' : '#ffffff');
  if (heir) { g.s.tally.heirlooms = (g.s.tally.heirlooms || 0) + 1; if (!g.s.flags.toldHeir) { g.s.flags.toldHeir = true; g.ui.toast('An HEIRLOOM seed! Heirloom crops grow bigger, give an extra harvest and come out better quality.'); } }
  return true;
}
export const isHeirloomSeed = (st: { id: string; q?: number } | null) => !!st && ITEMS[st.id]?.cat === 'seed' && (st.q || 0) > 0;

// ======================= IRRIGATION =======================
export function useSpade(g: Game) {
  const m = g.map, t = g.target!, s = g.s;
  g.startTool('hoe'); g.audio.sfx('hoe');
  if (m.id !== 'farm') { g.ui.toast('Dig irrigation ditches on your own farm.'); return; }
  if (m.get(t.x, t.y) === T.Ditch) { m.set(t.x, t.y, T.Grass); g.ui.toast('You fill the ditch back in.'); return; }
  if (m.objAt(t.x, t.y) || ![T.Grass, T.Grass2, T.DarkGrass, T.Flower, T.Tilled, T.Path].includes(m.get(t.x, t.y) as any)) { g.ui.toast("You can't dig a ditch there."); return; }
  const joins = N4.some(([dx, dy]) => m.get(t.x + dx, t.y + dy) === T.Ditch || isFreshWater(m, t.x + dx, t.y + dy));
  if (!joins) { g.ui.toast('Start a ditch beside the pond or river, then dig outwards from it.'); return; }
  m.watered.delete(m.i(t.x, t.y)); m.set(t.x, t.y, T.Ditch);
  g.spawnParticles(t.x * TS + 8, t.y * TS + 8, '#4a8ac8', 6);
  s.tally.ditches = (s.tally.ditches || 0) + 1;
  if (!s.flags.toldDitch) { s.flags.toldDitch = true; g.ui.toast('Water flows into the ditch! Each morning it waters every tilled tile around it.'); }
}
/** Ditches connected to fresh water water every tilled tile around them. Returns the count. */
export function irrigate(farm: GameMap): number {
  const seen = new Set<number>(); const q: [number, number][] = [];
  for (let y = 0; y < farm.h; y++) for (let x = 0; x < farm.w; x++) if (farm.get(x, y) === T.Ditch && N4.some(([dx, dy]) => isFreshWater(farm, x + dx, y + dy))) { seen.add(farm.i(x, y)); q.push([x, y]); }
  while (q.length) { const [x, y] = q.pop()!; for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy; if (farm.get(nx, ny) === T.Ditch && !seen.has(farm.i(nx, ny))) { seen.add(farm.i(nx, ny)); q.push([nx, ny]); } } }
  let n = 0;
  for (const i of seen) { const x = i % farm.w, y = Math.floor(i / farm.w); for (const [dx, dy] of N8) if (farm.get(x + dx, y + dy) === T.Tilled && !farm.watered.has(farm.i(x + dx, y + dy))) { farm.watered.add(farm.i(x + dx, y + dy)); n++; } }
  return n;
}

// ======================= TAPPERS, MUSHROOM LOGS =======================
export function applyTapper(g: Game) {
  const o = g.map.objAt(g.target!.x, g.target!.y);
  if (g.map.id !== 'farm' || o?.kind !== 'tree') { g.ui.toast('Use a tapper on a tree on your farm.'); return; }
  if (o.data.t === 'palm') { g.ui.toast("Palms don't give syrup. Try an oak, maple or pine."); return; }
  if (o.data.tap) { g.ui.toast('This tree is already tapped.'); return; }
  o.data.tap = { days: 0, ready: false }; g.removeItem('tapper', 1); g.audio.sfx('hoe');
  g.ui.toast('Tapped! Syrup flows fastest in early spring (every 2 days), slower in summer and autumn.');
}
export function place(g: Game, id: string): boolean {
  if (ITEMS[id]?.place !== 'mushlog') return false;
  const m = g.map, t = g.target!;
  if (m.id !== 'mushcave') { g.ui.toast(g.s.mushcaveLvl ? 'Mushroom logs need the dark of your Mushroom Cave (through the cellar).' : 'Mushroom logs need a dark cave. Bertram can dig a Mushroom Cave off your cellar.'); return true; }
  if (!m.free(t.x, t.y) || m.warpAt(t.x, t.y)) { g.ui.toast("Can't place that there."); return true; }
  m.add('mushlog', t.x, t.y, { data: { item: id, days: 0, ready: null } }); g.removeItem(id, 1); g.audio.sfx('hoe');
  return true;
}
export const PICKUP_KINDS = ['mushlog'];
export function interact(g: Game, o: Obj): boolean {
  const d = o.data || {};
  if (o.kind === 'mushlog') {
    if (!d.ready) { g.ui.toast(`A mushroom log. ${2 - (d.days || 0)} more night${2 - (d.days || 0) === 1 ? '' : 's'} until the next flush. (Pickaxe to move it.)`); return true; }
    g.addItem(d.ready, 1 + (d.ready === 'mushroom' ? 1 : 0)); d.ready = null; g.audio.sfx('pickup'); return true;
  }
  if (o.kind === 'tree' && d.tap) {
    if (!d.tap.ready) { g.ui.toast(g.s.season === 3 ? 'The tree is resting for winter. The tapper waits for spring.' : 'The tapper is slowly filling with syrup.'); return true; }
    d.tap.ready = false; g.addItem('maple_syrup', 1); g.audio.sfx('pickup'); g.s.tally.syrup = (g.s.tally.syrup || 0) + 1; return true;
  }
  return false;
}

// ======================= FARM REPUTATION =======================
const TIER_NAMES = ['Unknown', 'Known locally', 'Talk of the county', 'Famous farm'];
export function computeRep(g: Game) {
  const s = g.s, farm = g.world.get('farm');
  const objs = farm.objs;
  const crops = new Set(objs.filter((o) => o.kind === 'crop' && !o.data.dead).map((o) => o.data.crop));
  const animals = new Set(s.animals.map((a) => a.type));
  const machines = new Set(objs.filter((o) => o.kind === 'machine').map((o) => o.data.m));
  const decor = objs.filter((o) => ['farmdecor', 'gardenlamp', 'fruittree', 'beehive'].includes(o.kind)).length;
  const flowers = objs.filter((o) => o.kind === 'crop' && ['sunbell', 'moonpetal', 'twilight_bloom'].includes(o.data.crop)).length;
  const weeds = objs.filter((o) => o.kind === 'weed').length;
  const quality = Math.min(100, Math.round((s.tally.iridium || 0) * 3 + Math.sqrt(s.stats.earned || 0) / 3 + (s.tally.heirlooms || 0) * 5));
  const beauty = Math.max(0, Math.min(100, decor * 8 + flowers * 3 + Object.values(s.creatures).filter(Boolean).length * 6 - Math.min(30, Math.max(0, weeds - 40) / 5)));
  const variety = Math.min(100, crops.size * 7 + animals.size * 8 + machines.size * 6);
  const score = Math.round(quality * 0.4 + beauty * 0.3 + variety * 0.3);
  const tier = score >= 80 ? 3 : score >= 55 ? 2 : score >= 30 ? 1 : 0;
  const before = s.rep.tier;
  s.rep = { score, tier, parts: { quality, beauty, variety } };
  return tier > before ? tier : 0;
}
export const repName = (tier: number) => TIER_NAMES[tier] || TIER_NAMES[0];
/** Famous farms get better prices for what they grow and make. */
export function repMult(s: any, id: string) { const c = ITEMS[id]?.cat; if (c !== 'crop' && c !== 'animal') return 1; return [1, 1, 1.05, 1.1][s.rep?.tier || 0]; }
export function weeklyRep(g: Game, lines: string[]) {
  const up = computeRep(g);
  if (up) {
    lines.push(`⭐ ${g.s.farm} is now "${repName(up)}"! ${['', '', 'Visitors from out of town will start turning up, and your crops sell for 5% more.', 'Your crops and goods sell for 10% more.'][up]}`);
    g.addGossip('rep' + up);
  }
}
export function openRep(g: Game) {
  computeRep(g);
  const s = g.s, r = s.rep;
  const body = g.ui.openPanel('rep', '⭐ Farm Reputation');
  const bar = (v: number) => `<span class="pbar" role="progressbar" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100"><span style="width:${v}%"></span></span>`;
  body.appendChild(el('div', 'note', `<b>${esc(s.farm)}: ${repName(r.tier)}</b> (${r.score}/100)<br><small>Reputation grows with the quality of what you sell, how lovely the farm looks and how varied it is. It's checked every Monday.</small>`));
  body.appendChild(el('div', 'note', `🏅 Quality ${r.parts.quality} ${bar(r.parts.quality)}<br><small>Iridium harvests, heirlooms and total earnings.</small>`));
  body.appendChild(el('div', 'note', `🌸 Beauty ${r.parts.beauty} ${bar(r.parts.beauty)}<br><small>Decorations, lamps, fruit trees, bee houses, flowers and secret creatures. Weeds count against you.</small>`));
  body.appendChild(el('div', 'note', `🌈 Variety ${r.parts.variety} ${bar(r.parts.variety)}<br><small>Different crops growing, kinds of animals and kinds of machines.</small>`));
  body.appendChild(el('div', 'note', `<b>Rewards</b><br>${['30', '55', '80'].map((n, i) => `${r.score >= +n ? '✅' : '⬜'} ${n}: ${['Known locally: Tomas mentions you in the paper', 'Talk of the county: tourists visit, +5% prices', 'Famous farm: +10% prices'][i]}`).join('<br>')}`));
}

// ======================= ANIMAL BREEDING =======================
export const TRAITS: Record<string, string> = { glossy: 'Glossy: produce comes out better quality', hardy: "Hardy: barely minds a missed meal", prolific: 'Prolific: sometimes produces a day early', gentle: 'Gentle: grows fond of you faster' };
const TRAIT_IDS = Object.keys(TRAITS);
export function traitsOf(a: AnimalState): string[] { return (a as any).traits || ((a as any).traits = []); }
/** Second interaction with an animal on the same day: the breeding menu. */
export function animalMenu(g: Game, a: AnimalState): boolean {
  const s = g.s, def = ANIMALS[a.type];
  const cap = 4 * Math.max(1, a.home === 'coop' ? s.coopLvl : s.barnLvl);
  const housed = s.animals.filter((x) => x.home === a.home).length + s.animals.filter((x) => x.home === a.home && (x as any).expecting).length;
  const mates = s.animals.filter((x) => x !== a && x.type === a.type && x.heart >= 700 && !(x as any).expecting);
  const tr = traitsOf(a);
  const info = `${a.name} the ${def.name.toLowerCase()} · ♥ ${Math.round(a.heart / 100)}/10${tr.length ? ` · Traits: ${tr.map((t) => TRAITS[t].split(':')[0]).join(', ')}` : ''}`;
  const ex = (a as any).expecting;
  if (ex) { g.ui.dialog('', `${info}\n\n${a.name} is expecting! The little one arrives in ${Math.max(1, ex.day - absDay(s))} day(s).`); return true; }
  if (a.heart < 700 || !mates.length) return false;
  if (housed >= cap) { g.ui.dialog('', `${info}\n\nYour ${a.home} is full, so there's no room for babies right now.`); return true; }
  g.ui.dialog('', `${info}\n\n${a.name} adores you, and so does another ${def.name.toLowerCase()}. Pair them up? A baby arrives in 5 days and inherits traits from both parents.`, {
    choices: [...mates.slice(0, 3).map((m) => ({ label: `Pair with ${m.name}${traitsOf(m).length ? ` (${traitsOf(m).map((t) => TRAITS[t].split(':')[0]).join(', ')})` : ''}`, fn: () => {
      (a as any).expecting = { day: absDay(s) + 5, partner: m.id }; g.audio.sfx('heart');
      g.spawnParticles(g.player.x, g.player.y - 20, '#ff8ab0', 14, 40);
      g.ui.toast(`💞 ${a.name} and ${m.name} are expecting! A baby arrives in 5 days.`);
    } })), { label: 'Not now' }],
  });
  return true;
}
const BABY_NAMES = ['Sprout', 'Pip', 'Button', 'Nibs', 'Tadpole', 'Morsel', 'Bean', 'Crumpet', 'Pebble', 'Dot', 'Wobble', 'Fig'];
export function breedOvernight(g: Game, lines: string[]) {
  const s = g.s;
  for (const a of [...s.animals]) {
    const tr = traitsOf(a);
    if (tr.includes('gentle')) a.heart = Math.min(1000, a.heart + 5);
    if (tr.includes('prolific') && !a.produce && a.fed && Math.random() < 0.25) a.produce = ANIMALS[a.type].produce;
    const ex = (a as any).expecting; if (!ex || absDay(s) + 1 < ex.day) continue;
    delete (a as any).expecting;
    const mate = s.animals.find((x) => x.id === ex.partner);
    const pool = [...new Set([...tr, ...(mate ? traitsOf(mate) : [])])];
    const kid: string[] = pool.filter(() => Math.random() < 0.6).slice(0, 2);
    if (Math.random() < 0.35 && kid.length < 2) { const fresh = TRAIT_IDS.filter((t) => !kid.includes(t)); kid.push(fresh[Math.floor(Math.random() * fresh.length)]); }
    const name = BABY_NAMES[(s.nextAnimalId * 5 + s.day) % BABY_NAMES.length];
    s.animals.push({ id: s.nextAnimalId++, type: a.type, name, home: a.home, heart: 400, fed: false, pet: false, produce: null, days: 0, traits: kid } as any);
    g.world.invalidate(a.home); s.tally.babies = (s.tally.babies || 0) + 1;
    lines.push(`🍼 ${a.name} had a baby ${ANIMALS[a.type].name.toLowerCase()}: ${name}!${kid.length ? ` Traits: ${kid.map((t) => TRAITS[t].split(':')[0]).join(', ')}.` : ''}`);
  }
}
/** Hardy animals only lose a third of the usual friendship when unfed. Call before the normal update; returns hearts to give back. */
export function hardyRefund(a: AnimalState) { return !a.fed && traitsOf(a).includes('hardy') ? 20 : 0; }
export function glossyBoost(a: AnimalState | undefined, q: number) { return a && traitsOf(a).includes('glossy') ? Math.min(3, q + 1) : q; }

// ======================= COUNTY FAIR =======================
export function fairTalk(g: Game, npcId: string): boolean {
  const s = g.s;
  if (npcId !== 'farley' || s.season !== 1 || s.day !== 20 || s.time < 540 || s.time >= 960) return false;
  if (s.flags.fairYear === s.year) { g.ui.dialog('Farley', "Judging's done for this year. Grand day, wasn't it? Same time next summer!", { portrait: '_' }); return true; }
  if (!s.animals.length) { g.ui.dialog('Farley', "County Fair today! You'll need an animal of your own to enter the show. Next year, eh?", { portrait: '_' }); return true; }
  const best = [...s.animals].sort((a, b) => b.heart - a.heart).slice(0, 4);
  g.ui.dialog('Farley', "It's the County Fair! Judges come from three counties over. Which of your animals will you show?", {
    portrait: '_', choices: [...best.map((a) => ({ label: `${a.name} the ${ANIMALS[a.type].name.toLowerCase()} (♥${Math.round(a.heart / 100)}${traitsOf(a).length ? `, ${traitsOf(a).length} trait${traitsOf(a).length > 1 ? 's' : ''}` : ''})`, fn: () => judgeFair(g, a) })), { label: 'Not now' }],
  });
  return true;
}
export function fairScore(a: AnimalState) { return Math.round(a.heart / 12 + traitsOf(a).length * 12 + (a.fed ? 5 : 0) + (a.pet ? 5 : 0)); }
export function judgeFair(g: Game, a: AnimalState, roll = Math.random) {
  const s = g.s; s.flags.fairYear = s.year;
  const mine = fairScore(a) + Math.round(roll() * 10) + ((s.life?.briarCoop ?? -1) >= 3 ? 15 : 0);
  const rivalBoost = Math.min(15, s.rival.wins * 3);
  const field: [string, number][] = [[`Farley's cow Moolinda II`, 70 + Math.round(roll() * 18)], [`Briar's goat Thistle`, 62 + rivalBoost + Math.round(roll() * 20)], [`Old Hob's hen Gravel`, 40 + Math.round(roll() * 25)], [`${a.name} (yours)`, mine]];
  field.sort((x, y) => y[1] - x[1]);
  const place = field.findIndex((f) => f[1] === mine && f[0].endsWith('(yours)')) + 1;
  const lines = ['The judges poke, prod and peer at every animal. One of them is taking it VERY seriously.', 'RESULTS:\n' + field.map((f, i) => `${['🥇', '🥈', '🥉', '4th'][i]} ${f[0]}: ${f[1]} pts`).join('\n')];
  const fest = s.life?.laws?.includes('festival') ? 1.5 : 1;
  if (place === 1) { g.addItem('county_rosette', 1, true); s.gold += 1000 * fest; s.stats.earned += 1000 * fest; a.heart = Math.min(1000, a.heart + 100); lines.push(`${a.name} WINS Best in Show! +1,000g, and a County Fair Rosette for your wall.`); g.addGossip('fairwin'); s.tally.fairWins = (s.tally.fairWins || 0) + 1; g.fireworksT = 2; }
  else if (place === 2) { s.gold += 400 * fest; lines.push(`Second place! +400g. ${a.name} looks smug anyway.`); }
  else lines.push(`${a.name} didn't place this time, but got a pat from every judge. Happier animals and more traits score higher.`);
  if (field[0][0].startsWith('Briar')) { s.rival.losses++; lines.push("Briar grins at you across the ring. \"Next year, neighbour.\""); } else if (place < field.findIndex((f) => f[0].startsWith('Briar')) + 1) { s.rival.wins++; s.rival.pts += 30; }
  g.audio.sfx(place === 1 ? 'solve' : 'coin');
  g.ui.dialog('County Fair', lines);
  return place;
}
export const seasonName = (n: number) => SEASONS[n];
void hearts;

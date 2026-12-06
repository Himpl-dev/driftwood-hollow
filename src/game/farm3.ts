// Farm systems, part 3: soil types, hybrid crops, pests and their predators, trellises, grafting,
// cellar casks, hoppers, the hired farmhand, seasonal decorations and villagers visiting your farm.
import type { Game } from './game';
import type { GameMap, Obj } from '../world/map';
import { ITEMS, CROPS, HYBRIDS, FRUIT_TREES, SEASONS, QUALITY_NAME, itemName } from '../data/items';
import { NPCS, NPC_BY_ID } from '../data/npcs';
import { T } from '../world/tiles';
import { hash2 } from '../core/rng';
import { TS } from '../render/renderer';
import { hearts, absDay } from './state';
import { MACHINE_RULES } from './farmplus';

// ======================= SOIL =======================
export type Soil = 'sandy' | 'clay' | 'loam';
export const SOIL_NAME: Record<Soil, string> = { sandy: 'Sandy soil', clay: 'Clay soil', loam: 'Rich loam' };
const SANDY = new Set(['turnip', 'potato', 'carrot', 'frostroot', 'pumpkato', 'melon', 'sunmelon', 'glowmelon']);
const CLAY = new Set(['cabbage', 'wheat', 'corn', 'pumpkin', 'eggplant', 'snowpea', 'pepper']);
/** The soil a crop likes best. Loam suits everything a little. */
export function cropSoil(id: string): Soil { return SANDY.has(id) ? 'sandy' : CLAY.has(id) ? 'clay' : 'loam'; }

/** Natural soil on the farm comes in broad patches. Lime turns soil into loam for good. */
export function soilAt(g: Game, m: GameMap, x: number, y: number): Soil {
  if (m.id !== 'farm') return 'loam';
  if (g.s.flags.limed?.[m.i(x, y)]) return 'loam';
  const n = Math.sin(x * 0.16 + 1.3) + Math.sin(y * 0.13 + x * 0.05 + 0.7) + (hash2(Math.floor(x / 3), Math.floor(y / 3), 9) - 0.5) * 0.6;
  return n > 0.35 ? 'sandy' : n < -0.35 ? 'clay' : 'loam';
}
/** 1 = the crop's favourite soil, 0.5 = loam for a picky crop, 0 = wrong soil. */
export function soilMatch(g: Game, m: GameMap, o: Obj) {
  const want = cropSoil(o.data.crop), have = soilAt(g, m, o.x, o.y);
  return have === want ? 1 : have === 'loam' ? 0.5 : 0;
}
export function applyLime(g: Game) {
  const m = g.map, t = g.target!;
  if (m.id !== 'farm' || m.get(t.x, t.y) !== T.Tilled) { g.ui.toast('Spread lime on tilled soil on your farm.'); return; }
  g.s.flags.limed = g.s.flags.limed || {};
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (m.inb(t.x + dx, t.y + dy)) g.s.flags.limed[m.i(t.x + dx, t.y + dy)] = 1;
  g.removeItem('lime', 1); g.audio.sfx('hoe'); m.ver++;
  g.spawnParticles(t.x * TS + 8, t.y * TS + 8, '#f4f4ec', 14, 50);
  g.ui.toast('The soil turns dark and crumbly: rich loam, good for anything.');
}
/** First time you till each kind of soil, explain it. */
export function soilTip(g: Game, x: number, y: number) {
  const soil = soilAt(g, g.map, x, y), k = 'soilTip_' + soil;
  if (g.map.id !== 'farm' || g.s.flags[k]) return;
  g.s.flags[k] = true;
  const tip: Record<Soil, string> = {
    sandy: 'Sandy soil! Root crops love it: turnips, potatoes, carrots and melons grow faster here.',
    clay: 'Heavy clay soil. Cabbages, wheat, corn, pumpkins and peppers do well in it.',
    loam: 'Rich loam. Berries, flowers and tomatoes love it, and everything grows a little better.',
  };
  g.ui.toast(tip[soil]);
}

// ======================= HYBRIDS & PESTS (overnight) =======================
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export function overnightCrops(g: Game, farm: GameMap, greenhouse: GameMap | null, lines: string[]) {
  const s = g.s;
  // cross-pollination: two fully grown parent crops side by side
  let hybrid = false;
  for (const m of greenhouse ? [farm, greenhouse] : [farm]) {
    if (hybrid) break;
    for (const o of m.objs) {
      if (hybrid) break;
      if (o.kind !== 'crop' || o.data.dead || o.data.grown < CROPS[o.data.crop].days) continue;
      for (const [dx, dy] of N4) {
        const n = m.objAt(o.x + dx, o.y + dy);
        if (!n || n.kind !== 'crop' || n.data.dead || n.data.grown < CROPS[n.data.crop].days) continue;
        const h = HYBRIDS.find((p) => (p.a === o.data.crop && p.b === n.data.crop) || (p.b === o.data.crop && p.a === n.data.crop));
        if (!h || Math.random() > 0.18) continue;
        const spot = [[0, 1], [1, 1], [-1, 1], [0, -1], [1, -1], [-1, -1], [2, 0], [-2, 0]].map(([a, b]) => ({ x: o.x + a, y: o.y + b })).find((p) => m.free(p.x, p.y));
        if (!spot) continue;
        m.add('forage', spot.x, spot.y, { solid: false, data: { item: h.out + '_seed' } });
        const first = !s.flags['hybrid_' + h.out]; s.flags['hybrid_' + h.out] = true;
        lines.push(`🌼 Your ${CROPS[h.a].name.toLowerCase()} and ${CROPS[h.b].name.toLowerCase()} cross-pollinated! A ${CROPS[h.out].name} seed is waiting beside them.${first ? ' (A brand new hybrid!)' : ''}`);
        s.tally.hybrids = (s.tally.hybrids || 0) + 1;
        hybrid = true; break;
      }
    }
  }
  // pests: aphids in dry weather, slugs after rain. Ladybird hotels and toad ponds keep them away.
  const guards = farm.objs.filter((o) => o.kind === 'guard');
  const guarded = (o: Obj, kind: string) => guards.some((gd) => gd.data.g === kind && Math.hypot(gd.x - o.x, gd.y - o.y) <= 7);
  const rained = s.weather === 'rain' || s.weather === 'storm';
  let bitten = 0, eaten = 0, spread = 0;
  const crops = farm.objs.filter((o) => o.kind === 'crop' && !o.data.dead);
  for (const o of crops) {
    if (o.data.pest) {
      // predators clear pests they can reach; otherwise they spread
      if (guarded(o, o.data.pest === 'aphid' ? 'ladybird' : 'toad')) { o.data.pest = null; eaten++; continue; }
      bitten++;
      if (Math.random() < 0.3) for (const [dx, dy] of N4) { const n = farm.objAt(o.x + dx, o.y + dy); if (n?.kind === 'crop' && !n.data.dead && !n.data.pest) { n.data.pest = o.data.pest; spread++; break; } }
      continue;
    }
    if (s.season === 3 || crops.length < 6) continue;
    const kind = rained ? 'slug' : 'aphid';
    if (Math.random() < (s.season === 1 ? 0.035 : 0.02) && !guarded(o, kind === 'aphid' ? 'ladybird' : 'toad')) { o.data.pest = kind; bitten++; }
  }
  if (bitten) lines.push(`🐛 Pests are on ${bitten} of your crops${spread ? ' and spreading' : ''}! Pests stop crops growing. Interact with a crop to pick them off, or build a Ladybird Hotel (aphids) or Toad Pond (slugs).`);
  if (eaten) lines.push(`🐞 Your garden helpers ate the pests on ${eaten} crop${eaten > 1 ? 's' : ''}.`);
}
/** Interacting with a pest-ridden crop picks the pests off. Returns true if it did. */
export function clearPest(g: Game, o: Obj) {
  if (!o.data?.pest) return false;
  const what = o.data.pest === 'aphid' ? 'aphids' : 'slugs';
  g.spawnParticles(o.x * TS + 8, o.y * TS + 6, o.data.pest === 'slug' ? '#a08a5a' : '#6ac04a', 6);
  o.data.pest = null; g.audio.sfx('cut');
  g.ui.toast(`You pick the ${what} off. The crop perks up.`);
  return true;
}

// ======================= TRELLIS & GRAFTING =======================
export function applyTrellis(g: Game) {
  const o = g.map.objAt(g.target!.x, g.target!.y);
  if (o?.kind !== 'crop' || o.data.dead) { g.ui.toast('Use a trellis on a planted crop.'); return; }
  if (!CROPS[o.data.crop].regrow) { g.ui.toast("Trellises help crops that regrow (tomatoes, berries, corn...). This one doesn't."); return; }
  if (o.data.trellis) { g.ui.toast('This crop already has a trellis.'); return; }
  o.data.trellis = true; g.removeItem('trellis', 1); g.audio.sfx('hoe');
  g.ui.toast(`${CROPS[o.data.crop].name} on a trellis: regrows a day sooner, sometimes with an extra harvest.`);
}

// ======================= PLACING NEW FARM THINGS =======================
/** Guards, hoppers, casks, decorations, and grafting a sapling onto a grown fruit tree. */
export function place(g: Game, id: string): boolean {
  const it = ITEMS[id]; const m = g.map, t = g.target!;
  if (!it?.place) return false;
  if (it.place === 'fruittree') {
    const tree = m.objAt(t.x, t.y);
    if (tree?.kind !== 'fruittree') return false;
    const type = id.replace('_sapling', '');
    if ((tree.data.age || 0) < 28) { g.ui.toast('Let the tree mature before grafting onto it.'); return true; }
    if (tree.data.type === type || tree.data.graft) { g.ui.toast(tree.data.graft ? 'This tree already carries a graft.' : "It's already that kind of tree."); return true; }
    tree.data.graft = type; g.removeItem(id, 1); g.audio.sfx('solve');
    g.ui.toast(`You graft a ${FRUIT_TREES[type].name.toLowerCase()} branch onto the ${FRUIT_TREES[tree.data.type].name.toLowerCase()} tree. It will now fruit in ${SEASONS[FRUIT_TREES[tree.data.type].best]} AND ${SEASONS[FRUIT_TREES[type].best]}!`);
    return true;
  }
  const kind = it.place.split(':')[0];
  if (!['guard', 'hopper', 'cask', 'farmdecor'].includes(kind)) return false;
  if (kind === 'cask' && m.id !== 'cellar') { g.ui.toast(g.s.cellarLvl ? 'Casks belong in your cellar (the stairs in your house).' : 'Casks need a cool cellar. Bertram can dig one under your house.'); return true; }
  if (kind !== 'cask' && kind !== 'hopper' && m.id !== 'farm') { g.ui.toast(`Place the ${it.name.toLowerCase()} outside on your farm.`); return true; }
  if (kind === 'hopper' && m.id !== 'farm' && m.id !== 'greenhouse') { g.ui.toast('Place hoppers on your farm or in the greenhouse.'); return true; }
  if (!m.free(t.x, t.y) || m.warpAt(t.x, t.y)) { g.ui.toast("Can't place that there."); return true; }
  const data: any = { item: id };
  if (kind === 'guard') data.g = it.place.split(':')[1];
  if (kind === 'farmdecor') data.d = id;
  if (kind === 'cask') { data.age = 0; data.q = 0; data.id = null; }
  m.add(kind, t.x, t.y, { data });
  g.removeItem(id, 1); g.audio.sfx('hoe');
  if (kind === 'hopper' && !g.s.flags.toldHopper) { g.s.flags.toldHopper = true; g.ui.toast('Put the hopper right next to a storage chest and the machines it should feed (left, right, above or below).'); }
  return true;
}
export const PICKUP_KINDS = ['guard', 'hopper', 'cask', 'farmdecor'];

const AGEABLE = new Set(['wine', 'beer', 'cheese', 'goat_cheese', 'jam', 'juice']);
export function interact(g: Game, o: Obj): boolean {
  const d = o.data || {};
  switch (o.kind) {
    case 'guard':
      g.ui.toast(d.g === 'ladybird' ? 'The Ladybird Hotel is fully booked. Its guests eat aphids within 7 tiles.' : 'A fat, happy toad blinks at you from the pond. It eats slugs within 7 tiles.'); return true;
    case 'hopper': g.ui.toast('A hopper. Each night it moves ingredients from a chest next to it into machines next to it, and collects their goods.'); return true;
    case 'farmdecor': g.ui.toast(`Your ${itemName(d.item).toLowerCase()}. Visitors will love it. (Pickaxe to move it.)`); return true;
    case 'cask': {
      if (d.id) {
        const take = () => { g.addItem(d.id, 1, false, d.q); d.id = null; d.age = 0; d.q = 0; g.audio.sfx('pickup'); };
        if (d.q >= 3) { take(); return true; }
        g.ui.dialog('', `${itemName(d.id)} (${QUALITY_NAME[d.q] || 'Normal'} quality), ageing for ${d.age} day${d.age === 1 ? '' : 's'}. The next star comes in ${7 - (d.age % 7)} day(s).`, { choices: [{ label: 'Take it out now', fn: take }, { label: 'Leave it to age' }] });
        return true;
      }
      const h = g.held();
      if (!h || !AGEABLE.has(h.id)) { g.ui.toast('An empty cask. Hold wine, ale, juice, jam or cheese and interact to age it. Every 7 days it gains a star of quality.'); return true; }
      if ((h.q || 0) >= 3) { g.ui.toast("That's already iridium quality. It can't get any better!"); return true; }
      d.id = h.id; d.q = h.q || 0; d.age = 0; g.removeItem(h.id, 1); g.audio.sfx('craft');
      g.ui.toast(`You roll the ${itemName(h.id).toLowerCase()} into the cask. Patience...`);
      return true;
    }
  }
  return false;
}

// ======================= OVERNIGHT: CASKS, HOPPERS, FARMHAND =======================
export function overnightObjects(g: Game, maps: GameMap[], lines: string[]) {
  const s = g.s;
  // casks
  for (const m of maps) for (const o of m.objs) if (o.kind === 'cask' && o.data.id) {
    o.data.age++;
    if (o.data.age % 7 === 0 && o.data.q < 3) { o.data.q++; lines.push(`🍷 A cask of ${itemName(o.data.id).toLowerCase()} has aged to ${QUALITY_NAME[o.data.q]} quality.`); }
  }
  // hoppers: feed machines from neighbouring chests and collect finished goods
  let moved = 0;
  for (const m of maps) for (const hp of m.objs.filter((o) => o.kind === 'hopper')) {
    const near = N4.map(([dx, dy]) => m.objAt(hp.x + dx, hp.y + dy)).filter(Boolean) as Obj[];
    const chests = near.filter((o) => o.kind === 'storage');
    if (!chests.length) continue;
    const stash = (id: string, q: number) => {
      for (const c of chests) { const items: any[] = c.data.items; const same = items.find((x) => x && x.id === id && (x.q || 0) === q); if (same) { same.n++; return true; } const free = items.findIndex((x) => !x); if (free >= 0) { items[free] = q ? { id, n: 1, q } : { id, n: 1 }; return true; } }
      return false;
    };
    for (const mc of near) {
      if (mc.kind === 'beehive' && mc.data.ready) { if (stash(mc.data.ready, 0)) { mc.data.ready = null; moved++; } continue; }
      if (mc.kind !== 'machine') continue;
      if (mc.data.done && stash(mc.data.out, mc.data.q || 0)) { mc.data.input = null; mc.data.out = null; mc.data.done = false; moved++; }
      if (mc.data.input) continue;
      for (const c of chests) {
        const items: any[] = c.data.items;
        const k = items.findIndex((x) => x && MACHINE_RULES[mc.data.m](x.id));
        if (k < 0) continue;
        const st = items[k], rule = MACHINE_RULES[mc.data.m](st.id)!;
        Object.assign(mc.data, { input: st.id, q: st.q || 0, out: rule.out, days: rule.days, done: false });
        st.n--; if (st.n <= 0) items[k] = null; moved++;
        break;
      }
    }
  }
  if (moved) lines.push(`⚙️ Your hoppers moved ${moved} item${moved > 1 ? 's' : ''} between chests and machines.`);
  s.tally.hopper = (s.tally.hopper || 0) + moved;
}
/** Runs each morning after the new day starts (after the world has reset watering). */
export function morning(g: Game, farm: GameMap, greenhouse: GameMap | null, lines: string[]) {
  const s = g.s;
  if (s.flags.farmhand) {
    if ((s.day - 1) % 7 === 0) {
      if (s.gold >= 300) { s.gold -= 300; lines.push('🧑‍🌾 You paid Gus his weekly 300g.'); }
      else { s.flags.farmhand = false; lines.push("🧑‍🌾 You couldn't pay Gus this week, so he's gone back to Oakhart Builds. Hire him again any time."); s.mail.push({ from: 'Gus', text: "Boss,\nNo hard feelings. Money's tight, I get it. I'll be at Oakhart Builds when you need me.\n— Gus" }); return; }
    }
    let k = 0;
    for (const m of greenhouse ? [farm, greenhouse] : [farm]) for (const o of m.objs) if (o.kind === 'crop' && !o.data.dead) { m.watered.add(m.i(o.x, o.y)); k++; }
    // he also clears a few weeds
    let w = 0; for (const o of [...farm.objs]) if (o.kind === 'weed' && w < 6) { farm.remove(o); w++; }
    if (k && s.weather !== 'rain' && s.weather !== 'storm') lines.push(`🧑‍🌾 Gus watered ${k} crops${w ? ` and pulled ${w} weeds` : ''}.`);
  }
  // snowmen melt when spring comes
  if (s.season === 0 && s.day === 1) for (const o of [...farm.objs]) if (o.kind === 'farmdecor' && o.data.d === 'snowman') { farm.remove(o); g.addItem('snowman', 1, true); lines.push('⛄ Your snowman melted. You saved his hat and carrot for next winter.'); }
}

// ======================= VILLAGERS VISIT YOUR FARM =======================
const DECOR_SEASON: Record<string, number> = { flower_arch: 0, paper_lantern: 1, pumpkin_lantern: 2, snowman: 3 };
/** One friend drops by on Saturdays and Sundays between 10am and 3pm. */
export function visitorToday(g: Game): string | null {
  const s = g.s, dow = (s.day - 1) % 7;
  if (dow < 5 || g.s.flags.intro) return null;
  const pool = NPCS.filter((n) => !n.id.startsWith('child_') && n.id !== 'gus' && !n.days && !((n as any).newcomer && !s.life?.movedIn) && s.rel[n.id]?.met && hearts(s.rel[n.id].pts) >= 3 && !s.rel[n.id].married);
  if (!pool.length) return null;
  return pool[(absDay(s) * 7 + s.seed) % pool.length].id;
}
export function visitTarget(g: Game, id: string): string | null {
  const t = g.s.time;
  return t >= 600 && t < 900 && visitorToday(g) === id ? 'farm:visit' : null;
}
/** What the visitor says about your farm. */
export function visitTalk(g: Game, npcId: string): boolean {
  const s = g.s, key = 'visited_' + absDay(s);
  if (s.flags[key] || g.map.id !== 'farm') return false;
  s.flags[key] = true;
  const farm = g.map, def = NPC_BY_ID[npcId];
  const crops = farm.objs.filter((o) => o.kind === 'crop' && !o.data.dead);
  const pests = crops.filter((o) => o.data.pest).length;
  const weeds = farm.objs.filter((o) => o.kind === 'weed').length;
  const decor = farm.objs.filter((o) => o.kind === 'farmdecor');
  const inSeason = decor.filter((o) => DECOR_SEASON[o.data.d] === s.season);
  const machines = farm.objs.filter((o) => o.kind === 'machine' || o.kind === 'beehive').length;
  const trees = farm.objs.filter((o) => o.kind === 'fruittree').length;
  const creatures = Object.values(s.creatures).filter(Boolean).length;
  const lines: string[] = [`[happy] ${['Surprise!', 'Hello hello!', 'I was passing, so I thought I\'d pop in!', 'Hope you don\'t mind me dropping by!'][absDay(s) % 4]} So THIS is ${s.farm}!`];
  if (crops.length >= 40) lines.push('Look at all these crops! You\'ve built a proper working farm.');
  else if (crops.length >= 10) lines.push('Your fields are coming along nicely.');
  else lines.push("Lots of room for more crops. Dunmore's soil is famous, you know.");
  if (inSeason.length) lines.push(`[blush] Oh, I LOVE your ${itemName(inSeason[0].data.d).toLowerCase()}${inSeason.length > 1 ? ` (and the other ${inSeason.length - 1}!)` : ''}! So festive.`);
  else if (decor.length) lines.push(`Your ${itemName(decor[0].data.d).toLowerCase()} is lovely, if a touch out of season.`);
  if (pests) lines.push('[surprised] Are those bugs on your crops? A Ladybird Hotel or a Toad Pond would sort that out.');
  if (weeds > 80) lines.push("You've, um, got quite a lot of weeds. Character, I'd call it.");
  if (machines >= 3) lines.push('Kegs, jars, bees... you\'re a proper artisan!');
  if (trees) lines.push(`${trees > 1 ? 'Fruit trees' : 'A fruit tree'}! Dunmore always wanted an orchard.`);
  if (s.animals.length >= 4) lines.push('Your animals look so happy.');
  if (creatures) lines.push("[surprised] Was that... a secret creature in your field? Wren was RIGHT?!");
  lines.push(['Right, I\'ll leave you to it. Thanks for the tour!', 'Lovely place. I might come again!', 'Must dash. Keep it up!'][s.day % 3]);
  g.addPts(npcId, 40 + Math.min(5, inSeason.length) * 15);
  if (Math.random() < 0.4) s.mail.push({ from: def.name, text: `Dear {player},\nThank you for showing me round ${s.farm}! I've enclosed a little something for the farm.\n— ${def.name}`, gift: [def.likes[0] || 'bread', 1] });
  s.tally.visits = (s.tally.visits || 0) + 1;
  g.ui.dialog(def.name, lines, { portrait: '_', sub: 'Visiting your farm' });
  return true;
}

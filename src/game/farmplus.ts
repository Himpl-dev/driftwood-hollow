import type { Game } from './game';
import type { GameMap, Obj } from '../world/map';
import { ITEMS, CROPS, FRUIT_TREES, FRUITS, QUALITY_NAME, SEASONS, itemName } from '../data/items';
import { T, FISHABLE } from '../world/tiles';
import { RNG } from '../core/rng';
import { TS } from '../render/renderer';
import { soilMatch } from './farm3';
import { zoneBlocked } from './farm6';

// ======================= QUALITY =======================
/** Roll a harvest quality from compost, watering streak and whether the crop is in its thriving season. */
export function rollQuality(o: Obj, thriving: boolean, bonus = 0): number {
  const d = o.data;
  const score = 0.08 + (d.fert ? 0.25 : 0) + (thriving ? 0.2 : 0) + Math.min(0.3, (d.streak || 0) * 0.03) + bonus;
  const r = Math.random();
  if (r < score * 0.18) return 3;
  if (r < score * 0.55) return 2;
  if (r < score) return 1;
  return 0;
}
export const qualityLabel = (q?: number) => (q ? `${QUALITY_NAME[q]} ` : '');

// ======================= WATERING CAN =======================
export const canCapacity = (lvl: number) => 20 + lvl * 10;
/** Salt water can't fill a watering can: only fresh ponds, rivers and lakes. */
export function isFreshWater(m: GameMap, x: number, y: number) {
  if (!FISHABLE.has(m.get(x, y))) return false;
  return !['beach', 'ocean'].includes(m.id) && m.kind !== 'island' && m.kind !== 'ocean' && m.meta.fishWhere !== 'lava';
}

// ======================= OVERNIGHT GROWTH =======================
/** Grows the crops on one map overnight. Returns counts for the morning summary. */
export function growCrops(g: Game, m: GameMap, rainToday: boolean, seasonChange: boolean, nextSeason: number) {
  const s = g.s; const gh = !!m.meta.greenhouse;
  let withered = 0;
  for (const o of [...m.objs]) {
    if (o.kind !== 'crop' || o.data.dead) continue;
    const cd = CROPS[o.data.crop];
    const wet = m.watered.has(m.i(o.x, o.y)) || (rainToday && !gh);
    o.data.streak = wet ? (o.data.streak || 0) + 1 : 0;
    if (o.data.pest || o.data.disease || zoneBlocked(g, m, o)) continue; // pests and disease stop a crop growing; exotic crops need the right climate
    if (wet && o.data.grown < cd.days) {
      const thriving = !gh && cd.best === s.season;
      const struggling = !gh && !thriving && cd.seasons.includes(s.season) && Math.random() < 0.25;
      if (!struggling) o.data.grown++;
      const soil = m.id === 'farm' ? soilMatch(g, m, o) * 0.2 : 0.1;
      for (const p of [thriving ? 0.3 : 0, o.data.fert ? 0.25 : 0, s.creatures.mossling ? (s.flags.evo_mossling ? 0.35 : 0.2) : 0, soil, s.event === 'aurora' ? 1 : 0]) if (p && Math.random() < p && o.data.grown < cd.days) o.data.grown++;
    }
    if (!gh && seasonChange && !cd.seasons.includes(nextSeason) && !s.creatures.emberbeetle) { o.data.dead = true; withered++; }
  }
  return { withered };
}

// ======================= FRUIT TREES, BEES, MACHINES =======================
export function overnightFarmObjects(g: Game, maps: GameMap[], lines: string[]) {
  const s = g.s;
  let fruit = 0, honey = 0, goods = 0;
  for (const m of maps) for (const o of m.objs) {
    const d = o.data;
    if (o.kind === 'fruittree') {
      d.age = (d.age || 0) + 1;
      if (d.age >= 28 && (FRUIT_TREES[d.type].best === s.season || (d.graft && FRUIT_TREES[d.graft].best === s.season)) && (d.fruit || 0) < 3) { d.fruit = (d.fruit || 0) + 1; fruit++; }
    } else if (o.kind === 'beehive') {
      if (s.season === 3 || d.ready) continue;
      d.days = (d.days || 0) + 1;
      if (d.days >= 3) {
        d.days = 0; honey++;
        let flavour = 'wild_honey', bd = 6;
        for (const f of m.objs) if (f.kind === 'crop' && (f.data.crop === 'sunbell' || f.data.crop === 'moonpetal') && f.data.grown >= CROPS[f.data.crop].days * 0.5) {
          const dd = Math.hypot(f.x - o.x, f.y - o.y); if (dd < bd) { bd = dd; flavour = `${f.data.crop}_honey`; }
        }
        d.ready = flavour;
      }
    } else if (o.kind === 'machine' && d.input) {
      d.days -= s.creatures.cinderling && Math.random() < (s.flags.evo_cinderling ? 0.5 : 0.25) ? 2 : 1; // the Cinderling keeps machines toasty
      if (d.days <= 0 && !d.done) { d.done = true; goods++; }
    }
  }
  if (fruit) lines.push(`🍎 Your fruit trees grew ${fruit} fruit.`);
  if (honey) lines.push(`🍯 Your bee houses have honey ready.`);
  if (goods) lines.push(`🏺 ${goods} artisan good${goods > 1 ? 's are' : ' is'} ready to collect.`);
}

export const MACHINE_RULES: Record<string, (id: string) => { out: string; days: number } | null> = {
  jar: (id) => (ITEMS[id]?.cat === 'crop' || id === 'sweetberry' || id === 'blackberry' || id === 'mango') ? { out: FRUITS.has(id) ? 'jam' : 'pickles', days: 2 } : null,
  keg: (id) => id === 'wheat' ? { out: 'beer', days: 1 } : FRUITS.has(id) ? { out: 'wine', days: 3 } : ITEMS[id]?.cat === 'crop' ? { out: 'juice', days: 2 } : null,
  cheese: (id) => id === 'milk' ? { out: 'cheese', days: 1 } : id === 'goat_milk' ? { out: 'goat_cheese', days: 1 } : null,
  loom: (id) => id === 'wool' || id === 'fluff' ? { out: 'cloth', days: 1 } : null,
  mayo: (id) => id === 'egg' ? { out: 'mayo', days: 1 } : id === 'duck_egg' ? { out: 'duck_mayo', days: 1 } : null,
};
const MACHINE_NAMES: Record<string, string> = { jar: 'Preserves Jar', keg: 'Keg', cheese: 'Cheese Press', loom: 'Loom', mayo: 'Mayonnaise Machine' };

export function interactFarmObject(g: Game, o: Obj): boolean {
  const s = g.s, d = o.data, m = g.map;
  switch (o.kind) {
    case 'fruittree': {
      const tdef = FRUIT_TREES[d.type];
      if ((d.fruit || 0) > 0) {
        const q = d.age >= 224 ? 2 : d.age >= 112 ? 1 : 0;
        const fruitId = d.graft && FRUIT_TREES[d.graft].best === s.season ? FRUIT_TREES[d.graft].fruit : tdef.fruit;
        g.addItem(fruitId, d.fruit, false, q); d.fruit = 0; g.audio.sfx('harvest');
        g.spawnParticles(o.x * TS + 8, o.y * TS - 10, ITEMS[tdef.fruit].c, 8);
        return true;
      }
      const left = Math.max(0, 28 - (d.age || 0));
      g.ui.toast(left ? `${tdef.name} tree: matures in ${left} day${left > 1 ? 's' : ''}.` : `${tdef.name} tree${d.graft ? ` grafted with ${FRUIT_TREES[d.graft].name.toLowerCase()}` : ''}. Fruits in ${SEASONS[tdef.best]}${d.graft ? ` and ${SEASONS[FRUIT_TREES[d.graft].best]}` : ''}. (Use a different sapling on it to graft.)`);
      return true;
    }
    case 'beehive':
      if (d.ready) { g.addItem(d.ready, 1); d.ready = null; g.audio.sfx('pickup'); }
      else g.ui.toast(s.season === 3 ? 'The bees are sleeping until spring.' : `The bees are busy. Honey in ${3 - (d.days || 0)} day(s). Plant Sunbells or Moonpetals nearby for special honey.`);
      return true;
    case 'machine': {
      if (d.done) { g.addItem(d.out, 1, false, d.q || 0); s.tally.artisan = (s.tally.artisan || 0) + 1; d.input = null; d.out = null; d.done = false; g.audio.sfx('pickup'); return true; }
      if (d.input) { g.ui.toast(`${MACHINE_NAMES[d.m]}: making ${itemName(d.out)}. Ready in ${d.days} day${d.days > 1 ? 's' : ''}.`); return true; }
      const h = g.held();
      const rule = h ? MACHINE_RULES[d.m](h.id) : null;
      if (!h || !rule) { g.ui.toast(`${MACHINE_NAMES[d.m]}: ${ITEMS[d.m === 'jar' ? 'preserves_jar' : d.m === 'cheese' ? 'cheese_press' : d.m === 'mayo' ? 'mayo_machine' : d.m]?.desc || ''} Hold an ingredient and press E.`); return true; }
      d.input = h.id; d.q = h.q || 0; d.out = rule.out; d.days = rule.days; d.done = false;
      g.removeItem(h.id, 1); g.audio.sfx('craft');
      g.ui.toast(`Added ${itemName(h.id)}. ${itemName(rule.out)} ready in ${rule.days} day${rule.days > 1 ? 's' : ''}.`);
      return true;
    }
    case 'storage': g.ui.openStorage(o); return true;
    case 'giantcrop': g.ui.toast(`A GIANT ${CROPS[d.crop]?.name.toUpperCase() || 'CROP'}! Chop it with your axe.`); return true;
    case 'meteorite': g.ui.toast('A smouldering meteorite! You need an Iron pickaxe or better to break it.'); return true;
    case 'minecart': g.rideCart(o); return true;
  }
  return false;
}

/** Placing crafted things: sprinklers, machines, bee houses, chests and fruit trees. */
export function placeFarmThing(g: Game, id: string): boolean {
  const it = ITEMS[id]; const m = g.map, t = g.target!;
  if (!it.place) return false;
  const persistent = m.id === 'farm' || m.id === 'greenhouse';
  if (!persistent) { g.ui.toast(`Place the ${it.name.toLowerCase()} on your farm or in the greenhouse.`); return true; }
  if (!m.free(t.x, t.y) || m.warpAt(t.x, t.y)) { g.ui.toast("Can't place that there."); return true; }
  if (it.place === 'fruittree') {
    if (m.id !== 'farm') { g.ui.toast('Fruit trees need open sky. Plant them outside.'); return true; }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const o = m.objAt(t.x + dx, t.y + dy); if ((dx || dy) && o && o.solid) { g.ui.toast('Fruit trees need a little space around them.'); return true; } }
    if (m.get(t.x, t.y) === T.Tilled) { g.ui.toast('Plant fruit trees on grass, not tilled soil.'); return true; }
    m.add('fruittree', t.x, t.y, { data: { type: id.replace('_sapling', ''), age: 0, fruit: 0 } });
  } else if (it.place.startsWith('machine:')) {
    m.add('machine', t.x, t.y, { data: { m: it.place.split(':')[1], item: id } });
  } else if (it.place === 'storage') {
    m.add('storage', t.x, t.y, { data: { items: new Array(24).fill(null), color: 0, item: id } });
  } else if (it.place === 'beehive') {
    if (m.id !== 'farm') { g.ui.toast('Bees need flowers and fresh air. Place it outside.'); return true; }
    m.add('beehive', t.x, t.y, { data: { days: 0, item: id } });
  } else return false;
  g.removeItem(id, 1); g.audio.sfx('hoe');
  return true;
}

// ======================= OVERNIGHT FARM EVENTS =======================
export function farmEvent(g: Game, farm: GameMap, lines: string[]) {
  const r = Math.random();
  const crops = farm.objs.filter((o) => o.kind === 'crop' && !o.data.dead);
  if (r < 0.05 && crops.length >= 6) {
    const c0 = crops[Math.floor(Math.random() * crops.length)];
    let n = 0;
    for (const o of crops) if (Math.hypot(o.x - c0.x, o.y - c0.y) <= 2.5) { o.data.grown = CROPS[o.data.crop].days; n++; }
    lines.push(`🧚 A fairy visited your farm in the night! ${n} crops ripened all at once.`);
  } else if (r < 0.09) {
    for (let t = 0; t < 80; t++) {
      const x = 4 + Math.floor(Math.random() * 58), y = 14 + Math.floor(Math.random() * 34);
      if (farm.free(x, y, 2, 2)) { farm.add('meteorite', x, y, { w: 2, h: 2, hp: 18, data: {} }); lines.push('☄️ A meteorite crashed onto your farm overnight!'); break; }
    }
  } else if (r < 0.14) {
    const big = crops.filter((o) => ['melon', 'pumpkin', 'cabbage', 'glowmelon'].includes(o.data.crop) && o.data.grown >= CROPS[o.data.crop].days);
    for (const o of big) {
      const cells = [[o.x + 1, o.y], [o.x, o.y + 1], [o.x + 1, o.y + 1]];
      const ok = cells.every(([x, y]) => { const ob = farm.objAt(x, y); return farm.get(x, y) === T.Tilled && (!ob || (ob.kind === 'crop' && ob.data.crop === o.data.crop)); });
      if (!ok) continue;
      for (const [x, y] of cells) { const ob = farm.objAt(x, y); if (ob) farm.remove(ob); }
      farm.remove(o);
      farm.add('giantcrop', o.x, o.y, { w: 2, h: 2, hp: 10, data: { crop: o.data.crop } });
      lines.push(`🎃 One of your ${CROPS[o.data.crop].name.toLowerCase()}s grew into a GIANT crop!`);
      break;
    }
  }
}

/** Axe / pickaxe on the big farm-event objects. */
export function hitBigThing(g: Game, o: Obj, tool: string, lvl: number): boolean {
  const m = g.map;
  if (o.kind === 'giantcrop' && tool === 'axe') {
    o.hp! -= 1 + lvl; g.audio.sfx('chop'); g.spawnParticles(o.x * TS + 16, o.y * TS + 16, CROPS[o.data.crop].color, 6);
    if (o.hp! <= 0) { m.remove(o); g.addItem(o.data.crop, 15, false, 1); g.audio.sfx('break'); g.shake = 0.3; }
    return true;
  }
  if (o.kind === 'meteorite' && tool === 'pick') {
    if (lvl < 2) { g.audio.sfx('pick'); g.ui.toast('Too hard! You need an Iron pickaxe or better.'); return true; }
    o.hp! -= 1 + lvl; g.audio.sfx('pick'); g.spawnParticles(o.x * TS + 16, o.y * TS + 16, '#ff8a3a', 6);
    if (o.hp! <= 0) { m.remove(o); for (const [id, n] of [['iron', 6], ['gold', 4], ['stardust', 1], ['stone', 10]] as [string, number][]) g.addItem(id, n, true); g.ui.toast('The meteorite cracks open: iron, gold, stone and stardust!'); g.audio.sfx('break'); g.shake = 0.4; }
    return true;
  }
  return false;
}

export const rngFor = (s: any, k: number) => new RNG((s.year * 112 + s.season * 28 + s.day) * 131 + k);

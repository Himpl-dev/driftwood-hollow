// Maps, part 5: the deep trench below the underwater kingdom (by submarine) and Cinder Isle, the volcano.
import { GameMap } from './map';
import { T } from './tiles';
import { RNG } from '../core/rng';

export const VOLCANO_SEED = 9100;

/** A tall, dark trench. The deeper you go, the rarer the fish, and the faster the pressure drains your hull. */
export function buildTrench(seed: number): GameMap {
  const W = 36, H = 72;
  const m = new GameMap(`trench:${seed}`, 'The Deep Trench', W, H, T.Seabed);
  m.kind = 'dive'; m.outdoor = false; m.area = 'underwater';
  m.meta.deep = true; m.meta.fishWhere = 'trench';
  const r = new RNG(seed);
  for (let y = 0; y < H; y++) {
    const half = 15 - Math.floor((y / H) * 7) + Math.round(Math.sin(y * 0.3 + seed) * 2);
    for (let x = 0; x < W; x++) if (Math.abs(x - W / 2) > half) m.set(x, y, T.Reef);
  }
  for (let k = 0; k < 18; k++) { const cx = r.int(8, W - 9), cy = r.int(10, H - 4); m.ellipse(cx, cy, r.range(1, 2), r.range(0.8, 1.6), T.Reef, () => r.next()); }
  m.fill(15, 1, 6, 6, T.Seabed);
  m.add('rope', 18, 2, { solid: false });
  m.spot('entry', 18, 4);
  const ok = (x: number, y: number) => m.free(x, y) && m.get(x, y) === T.Seabed && y > 8;
  const scat = (n: number, y0: number, fn: (x: number, y: number) => void) => { let t = n * 40; while (n > 0 && t-- > 0) { const x = r.int(1, W - 2), y = r.int(y0, H - 2); if (ok(x, y)) { fn(x, y); n--; } } };
  scat(8, 10, (x, y) => m.add('vent', x, y, { solid: true, data: {} }));
  scat(6, 10, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'lanternfish' } }));
  scat(3, 35, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'anglerfish' } }));
  scat(1, 58, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'ghost_squid' } }));
  scat(5, 20, (x, y) => m.add('decor', x, y, { solid: false, data: { d: 'kelplight' } }));
  scat(2, 40, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'sea_glass' } }));
  if (r.next() < 0.5) scat(1, 50, (x, y) => m.add('chest', x, y, { data: { id: `trench${seed}`, loot: [['kingdom_pearl', 1], ['gold', 5]] } }));
  m.meta.fishies = Array.from({ length: 8 }, (_, i) => ({ x: 60 + i * 50, y: 200 + (i * 131) % (H * 16 - 300), vx: (i % 2 ? 1 : -1) * 10, c: ['#9affe8', '#ffe060', '#c8d8ff'][i % 3] }));
  return m;
}

/** Cinder Isle: a ring of black sand around a lava lake, with the crater shrine on an islet in the middle. */
export function buildVolcano(s: any): GameMap {
  const W = 44, H = 38;
  const m = new GameMap(`island:${VOLCANO_SEED}`, 'Cinder Isle', W, H, T.DeepSea);
  m.kind = 'island'; m.area = 'island';
  m.meta.theme = 'lava'; m.meta.surf = true; m.meta.fishWhere = 'lava';
  const r = new RNG(VOLCANO_SEED + (s?.year || 1));
  const cx = 22, cy = 17;
  m.ellipse(cx, cy, 19, 15, T.Shallow);
  m.ellipse(cx, cy, 17, 13.5, T.Sand, () => r.next());
  m.ellipse(cx, cy, 14, 11, T.MineFloor);
  // the lava lake (Water tiles drawn as lava on this map), with the shrine islet in the middle
  m.ellipse(cx, cy, 8, 6, T.Water, () => r.next());
  m.ellipse(cx, cy, 2.2, 1.6, T.MineFloor);
  m.add('crater', cx - 1, cy, { w: 2, h: 1, data: { fed: s?.flags?.cinderFed || 0 } });
  // dock on the south shore
  let sy = H - 1; while (sy > 0 && m.get(cx, sy) !== T.Sand) sy--;
  for (let y = sy + 1; y <= sy + 3; y++) { m.set(cx, y, T.Dock); m.set(cx + 1, y, T.Dock); }
  m.add('boat', cx + 2, sy + 2, { w: 2, h: 2, data: { island: true } });
  m.spot('entry', cx, sy); m.meta.dock = { x: cx, y: sy };
  const land = (x: number, y: number) => m.free(x, y) && m.get(x, y) === T.MineFloor && Math.hypot(x - cx, y - cy) > 9;
  let n = 14, t = 400;
  while (n > 0 && t-- > 0) { const x = r.int(3, W - 4), y = r.int(3, H - 4); if (land(x, y)) { const ore = r.pick(['obsidian', 'obsidian', 'fire', 'coal', null]); m.add('rock', x, y, { hp: 4, data: { ore: ore === 'fire' ? 'gem' : ore === 'coal' ? 'coal' : null, obsidian: ore === 'obsidian' } }); n--; } }
  n = 4; t = 200; while (n > 0 && t-- > 0) { const x = r.int(3, W - 4), y = r.int(3, H - 4); if (land(x, y)) { m.add('forage', x, y, { solid: false, data: { item: r.pick(['fire_quartz', 'obsidian', 'coal']) } }); n--; } }
  m.add('sign', cx - 3, sy - 1, { data: { text: 'CINDER ISLE\nThe lava lake is too hot to swim and too wide to jump.\nLocal surfers recommend a board made of something that does not melt.' } });
  return m;
}

// ======================= MOD MAPS =======================
/** Small maps painted in the mod editor. Mods register them here when they load. */
export const MOD_MAPS: any[] = [];
const MOD_TILES: Record<string, number> = { g: T.Grass, f: T.Flower, p: T.Path, s: T.Sand, w: T.Water, d: T.Wood, x: T.Wall };
export function buildModMap(def: any): GameMap {
  const m = new GameMap(def.id, def.name, def.w, def.h, T.Grass);
  m.area = 'forest'; m.outdoor = !def.tiles.join('').includes('d');
  def.tiles.forEach((row: string, y: number) => [...row].forEach((ch, x) => m.set(x, y, MOD_TILES[ch] ?? T.Grass)));
  for (const o of def.objs || []) {
    if (o.kind === 'tree') m.add('tree', o.x, o.y, { hp: 8, data: { t: 'oak' } });
    else if (o.kind === 'rock') m.add('rock', o.x, o.y, { hp: 2, data: {} });
    else if (o.kind === 'sign') m.add('sign', o.x, o.y, { data: { text: o.text || def.name } });
    else if (o.kind === 'lamp') m.add('lamp', o.x, o.y);
    else m.add('decor', o.x, o.y, { data: { d: o.kind } });
  }
  const ex = Math.floor(def.w / 2); m.set(ex, def.h - 1, T.Path); m.warp(ex, def.h - 1, def.from.map, def.from.x, def.from.y + 1, 0); m.spot('entry', ex, def.h - 2);
  return m;
}
/** Doors into mod maps, added to the outdoor maps they hang off. */
export function addModDoors(m: GameMap) {
  for (const def of MOD_MAPS) if (def.from?.map === m.id && m.inb(def.from.x, def.from.y)) {
    const o = m.objAt(def.from.x, def.from.y); if (o && o.kind !== 'building') m.remove(o);
    m.set(def.from.x, def.from.y, T.Path);
    m.warp(def.from.x, def.from.y, def.id, -1, -1, 3);
    if (m.free(def.from.x + 1, def.from.y)) m.add('sign', def.from.x + 1, def.from.y, { data: { text: `${def.name}\n(A place added by a mod.)` } });
  }
}

// ======================= MONSTER SANCTUARY (on the mountain) =======================
export function addSanctuary(m: GameMap, s: any) {
  if (m.id !== 'mountain' || !s.flags?.sanctuary) return;
  let at: { x: number; y: number } | null = null;
  for (let y = 6; y < m.h - 8 && !at; y++) for (let x = m.w - 20; x > 4 && !at; x--) if (m.free(x, y, 7, 4)) at = { x, y };
  if (!at) return;
  for (let x = at.x; x < at.x + 7; x++) { m.add('fence', x, at.y, { data: {} }); m.add('fence', x, at.y + 3, { data: {} }); }
  m.add('sign', at.x + 7, at.y + 1, { data: { text: 'MONSTER SANCTUARY\nA safe home for calmed creatures.\nPlease do not feed the puffs after midnight.' } });
  const sc = s.flags.sanct || {}; let k = 0;
  for (const [type, n] of Object.entries(sc)) for (let i = 0; i < (n as number); i++) { const x = at.x + 1 + (k % 5), y = at.y + 1 + Math.floor(k / 5); if (m.free(x, y)) m.add('sanct', x, y, { solid: true, data: { type } }); k++; }
  m.spot('sanctuary', at.x + 3, at.y + 4);
}

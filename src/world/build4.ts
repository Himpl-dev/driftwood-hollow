// Hand-built and procedural maps, part 4: the underwater kingdom (reached on your sea serpent's back)
// and the floating sky islands (reached by hot-air balloon).
import { GameMap } from './map';
import { T } from './tiles';
import { RNG } from '../core/rng';

/** The merfolk kingdom: a clam-light puzzle opens the coral gate, then the currents guard the throne. */
export function buildKingdom(): GameMap {
  const W = 32, H = 26;
  const m = new GameMap('kingdom', 'The Underwater Kingdom', W, H, T.Seabed);
  m.kind = 'dive'; m.outdoor = false; m.area = 'underwater';
  m.meta.noAir = true;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.min(x, y, W - 1 - x, H - 1 - y) < 1) m.set(x, y, T.Reef);
  // the coral wall between the courtyard (south) and the palace (north), with a gate in the middle
  for (let x = 1; x < W - 1; x++) m.set(x, 11, T.Reef);
  m.set(15, 11, T.Seabed); m.set(16, 11, T.Seabed);
  m.add('reefgate', 15, 11, { w: 2, h: 1, data: {} });
  // the courtyard: five clam lights and the merfolk
  const clams = [[6, 16], [10, 19], [16, 21], [22, 19], [26, 16]];
  clams.forEach(([x, y], i) => m.add('clamlight', x, y, { data: { i, lit: false } }));
  m.add('merfolk', 9, 14, { data: { who: 'Coralie', hair: '#c04a8a' } });
  m.add('merfolk', 23, 14, { data: { who: 'Brine', hair: '#3a6a3a' } });
  m.add('rope', 16, 23, { solid: false });
  m.spot('entry', 16, 22);
  // the palace: a field of currents. Each pushes you one way; find the route to the throne
  const cur: [number, number, number][] = [];
  for (let x = 3; x < W - 3; x++) { if (x !== 7) cur.push([x, 9, 0]); if (x !== 24) cur.push([x, 6, 0]); }
  for (const [x, y, d] of cur) m.add('current', x, y, { solid: false, data: { dir: d } });
  m.add('throne', 14, 2, { w: 2, h: 1, data: {} });
  for (const [x, y] of [[4, 3], [27, 3], [4, 8], [27, 8], [10, 14], [21, 14]]) m.add('decor', x, y, { solid: true, data: { d: 'coralbig' } });
  for (let k = 0; k < 20; k++) { const x = 2 + ((k * 7) % (W - 4)), y = 12 + ((k * 5) % 10); if (m.free(x, y)) m.add('decor', x, y, { solid: false, data: { d: 'kelplight' } }); }
  m.meta.fishies = Array.from({ length: 14 }, (_, i) => ({ x: 40 + i * 30, y: 60 + (i * 47) % 300, vx: (i % 2 ? 1 : -1) * (8 + i), c: ['#ffb03a', '#ff6a8a', '#5ad0ff', '#ffe060', '#9affe8'][i % 5] }));
  return m;
}

/** A cluster of floating islands joined by rope bridges above the clouds. Different every day. */
export function buildSky(seed: number, s: any): GameMap {
  const W = 44, H = 32;
  const m = new GameMap(`sky:${seed}`, 'The Sky Islands', W, H, T.Cloud);
  m.area = 'forest'; m.outdoor = true;
  const r = new RNG(seed);
  const isl: { x: number; y: number; r: number }[] = [{ x: 22, y: 24, r: 4.5 }];
  for (let k = 0; k < 5; k++) isl.push({ x: r.int(7, W - 8), y: r.int(6, H - 10), r: r.range(2.6, 4.2) });
  for (const i of isl) m.ellipse(i.x, i.y, i.r, i.r * 0.75, T.Grass, () => r.next());
  // bridges from the landing island to each of the others, in an L shape
  for (const i of isl.slice(1)) {
    const a = isl[0];
    for (let x = Math.min(a.x, i.x); x <= Math.max(a.x, i.x); x++) if (m.get(x, a.y) === T.Cloud) m.set(x, a.y, T.Bridge);
    for (let y = Math.min(a.y, i.y); y <= Math.max(a.y, i.y); y++) if (m.get(i.x, y) === T.Cloud) m.set(i.x, y, T.Bridge);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m.get(x, y) === T.Grass && r.next() < 0.18) m.set(x, y, r.next() < 0.5 ? T.Flower : T.Grass2);
  m.add('balloon', 21, 25, { w: 2, h: 1, data: { sky: true } });
  m.spot('entry', 22, 23);
  const grass = (x: number, y: number) => [T.Grass, T.Grass2, T.Flower].includes(m.get(x, y) as any) && m.free(x, y) && Math.hypot(x - 22, y - 25) > 2.5;
  const scat = (n: number, fn: (x: number, y: number) => void) => { let tries = n * 40; while (n > 0 && tries-- > 0) { const x = r.int(1, W - 2), y = r.int(1, H - 2); if (grass(x, y)) { fn(x, y); n--; } } };
  scat(8, (x, y) => m.add('forage', x, y, { solid: false, data: { item: r.next() < 0.6 ? 'cloud_cotton' : 'sky_plum' } }));
  scat(3, (x, y) => m.add('tree', x, y, { hp: 8, data: { t: 'maple' } }));
  scat(1, (x, y) => m.add('skychest', x, y, { data: { id: `sky${seed}` } }));
  if (r.next() < 0.5) scat(1, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'starfruit_vine_seed' } }));
  if (r.next() < 0.35) scat(1, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'stardust' } }));
  void s;
  return m;
}

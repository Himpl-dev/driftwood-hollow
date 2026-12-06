// Maps, part 6: land you can buy beyond the farm (a hillside vineyard, a marsh and a horse meadow), the lava
// caves under Cinder Isle, and the abyssal city at the bottom of the trench.
import { GameMap } from './map';
import { T } from './tiles';
import { RNG } from '../core/rng';

export const LANDS: Record<string, { name: string; desc: string }> = {
  vineyard: { name: 'The Hillside Vineyard', desc: 'Sunny terraces: fruit (especially grapes) comes out better quality here.' },
  marsh: { name: 'The Marsh', desc: 'Wet, rich ground: cranberries, rice and other thirsty crops grow faster, and the pools have fish.' },
  meadow: { name: 'The Meadow', desc: 'Open grassland with a stable. Your horse lives here.' },
};
export const landId = (k: string) => `land_${k}`;
/** Today's page of Grandpa Dunmore's diary, if it fell in this map (see town5). */
export function placeDiaryPage(m: GameMap, s: any) {
  const sp = s.flags?.diarySpot; if (!sp || sp.map !== m.id || m.objs.some((o) => o.data?.diary !== undefined)) return;
  for (let t = 0; t < 400; t++) { const x = 3 + ((t * 37 + sp.n * 11) % (m.w - 6)), y = 3 + ((t * 53 + sp.n * 7) % (m.h - 6)); if (m.free(x, y) && !m.warpAt(x, y) && [1, 2, 3, 4, 11, 21].includes(m.get(x, y))) { m.add('forage', x, y, { solid: false, data: { item: 'diary_page', diary: sp.n } }); return; } }
}

export function buildLand(kind: string, s: any): GameMap {
  const W = 40, H = 28;
  const m = new GameMap(landId(kind), LANDS[kind].name, W, H, T.Grass);
  m.area = 'farm'; m.farmable = kind !== 'meadow'; m.meta.land = kind;
  const r = new RNG(kind.length * 977 + (s?.seed || 1));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.min(x, y, W - 1 - x, H - 1 - y) === 0) m.set(x, y, T.Cliff);
  if (kind === 'vineyard') {
    for (let y = 3; y < H - 3; y += 4) for (let x = 3; x < W - 3; x++) m.set(x, y, T.Path);
    for (let k = 0; k < 18; k++) { const x = r.int(2, W - 3), y = r.int(2, H - 3); if (m.get(x, y) === T.Grass && m.free(x, y)) m.add('weed', x, y, { hp: 1, data: { v: 0 } }); }
  } else if (kind === 'marsh') {
    for (let k = 0; k < 6; k++) m.ellipse(r.int(6, W - 7), r.int(5, H - 6), r.range(2, 4), r.range(1.5, 3), T.Water, () => r.next());
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (m.get(x, y) === T.Grass && r.next() < 0.25) m.set(x, y, T.DarkGrass);
    m.meta.fishWhere = 'pond';
  } else {
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (r.next() < 0.12) m.set(x, y, T.Flower);
    m.add('stable', 6, 4, { w: 4, h: 2, data: {} });
    for (let x = 4; x < 20; x++) { if (m.free(x, 12)) m.add('fence', x, 12, { data: {} }); }
    m.spot('horse', 14, 8);
  }
  // the way back to the farm
  const ex = Math.floor(W / 2); m.set(ex, H - 1, T.Path); m.set(ex, H - 2, T.Path);
  const gp = s?.flags?.gatePos?.[kind]; m.warp(ex, H - 1, 'farm', gp ? gp.x : -1, gp ? gp.y + 1 : -1, 0);
  m.spot('entry', ex, H - 3);
  m.add('sign', ex + 1, H - 3, { data: { text: `${LANDS[kind].name.toUpperCase()}\n${LANDS[kind].desc}` } });
  return m;
}
/** Gates on the farm leading to each piece of land you own. Positions are remembered in the save. */
export function ensureLandGates(farm: GameMap, s: any) {
  const owned: string[] = s.flags?.lands || []; if (!owned.length) return;
  const pos = (s.flags.gatePos = s.flags.gatePos || {});
  for (const k of owned) {
    let p = pos[k];
    if (!p) {
      outer: for (let y = 14; y < farm.h - 4; y++) for (let x = farm.w - 4; x > farm.w - 14; x--) if (farm.free(x, y, 2, 2) && !farm.warpAt(x, y) && !Object.values(pos).some((q: any) => Math.abs(q.y - y) < 4)) { p = { x, y }; break outer; }
      if (!p) continue; pos[k] = p;
    }
    if (!farm.objs.some((o) => o.kind === 'landgate' && o.data.to === k)) { const o = farm.objAt(p.x, p.y); if (o && o.kind !== 'building') farm.remove(o); const o2 = farm.objAt(p.x + 1, p.y); if (o2 && o2.kind !== 'building') farm.remove(o2); farm.add('landgate', p.x, p.y, { w: 2, h: 1, data: { to: k } }); }
  }
}

/** Lava caves under Cinder Isle: lava pools you can fish in (with a lava board you're brave enough), and an obsidian forge. */
export function buildLavaCave(): GameMap {
  const W = 30, H = 22;
  const m = new GameMap('lavacave', 'The Lava Caves', W, H, T.MineFloor);
  m.kind = 'mine'; m.area = 'mine'; m.floor = 30; m.outdoor = false;
  m.meta.theme = 'lava'; m.meta.firefish = true; m.meta.fishWhere = 'lava';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.min(x, y, W - 1 - x, H - 1 - y) === 0) m.set(x, y, T.MineWall);
  m.ellipse(9, 9, 4, 3, T.Water); m.ellipse(21, 12, 5, 3, T.Water);
  m.add('oforge', 22, 4, { data: {} });
  m.add('ladder_up', 15, 19, { solid: false, data: { to: 'island:9100' } });
  m.spot('entry', 15, 18);
  const r = new RNG(30303);
  let n = 10; while (n > 0) { const x = r.int(2, W - 3), y = r.int(2, H - 3); if (m.free(x, y) && m.get(x, y) === T.MineFloor && Math.hypot(x - 15, y - 18) > 3) { m.add('rock', x, y, { hp: 4, data: { ore: r.next() < 0.4 ? 'gem' : null, obsidian: true } }); n--; } }
  m.add('sign', 13, 18, { data: { text: 'THE LAVA CAVES\nFish in the lava pools (a rod and nerves of steel).\nThe old forge still burns: it works obsidian into the finest tools.' } });
  return m;
}

/** The abyssal city at the very bottom of the trench, with its guardian. */
export function buildAbyss(s?: any): GameMap {
  const W = 34, H = 26;
  const m = new GameMap('abyss', 'The Abyssal City', W, H, T.Seabed);
  m.kind = 'dive'; m.outdoor = false; m.area = 'underwater'; m.meta.deep = true; m.meta.combat = true;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.min(x, y, W - 1 - x, H - 1 - y) < 1) m.set(x, y, T.Reef);
  for (const [x, y] of [[6, 6], [27, 6], [6, 18], [27, 18], [12, 4], [21, 4]]) m.add('decor', x, y, { solid: true, data: { d: 'pillar' } });
  for (let k = 0; k < 8; k++) m.add('decor', 4 + k * 3, 21, { solid: false, data: { d: 'kelplight' } });
  m.add('rope', 17, 23, { solid: false }); m.spot('entry', 17, 22);
  if (!s?.flags?.guardianDown) m.meta.enemies = [{ type: 'guardian', x: 17, y: 8 }];
  m.add('chest', 17, 3, { data: { id: 'abyss', loot: [['abyss_pearl', 1], ['abyssal_crown', 1], ['gold', 10]] } });
  m.meta.fishies = Array.from({ length: 6 }, (_, i) => ({ x: 80 + i * 70, y: 120 + (i * 61) % 240, vx: (i % 2 ? 1 : -1) * 6, c: '#9affe8' }));
  return m;
}

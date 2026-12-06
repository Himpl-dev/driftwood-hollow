import { GameMap } from './map';
import { T } from './tiles';
import { RNG } from '../core/rng';

function largestRegion(m: GameMap, floorT: number): Set<number> {
  const seen = new Set<number>();
  let best = new Set<number>();
  for (let i = 0; i < m.w * m.h; i++) {
    if (seen.has(i) || m.tiles[i] !== floorT) continue;
    const region = new Set<number>([i]);
    const q = [i]; seen.add(i);
    while (q.length) {
      const c = q.pop()!; const x = c % m.w, y = Math.floor(c / m.w);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (!m.inb(nx, ny)) continue;
        const n = m.i(nx, ny);
        if (!seen.has(n) && m.tiles[n] === floorT) { seen.add(n); region.add(n); q.push(n); }
      }
    }
    if (region.size > best.size) best = region;
  }
  return best;
}

/** Mine bands: each has its own look, enemies and treasure. */
export function mineTheme(floor: number) { return floor < 15 ? 'earth' : floor < 30 ? 'frozen' : floor < 45 ? 'lava' : floor <= 50 ? 'crystal' : 'sunken'; }
export const VAULT_FLOOR = 60;
export const BOSS_FLOOR = 50;

function oreFor(floor: number, r: RNG): string | null {
  const v = r.next();
  if (floor < 10) return v < 0.1 ? 'copper' : v < 0.13 ? 'coal' : null;
  if (floor < 20) return v < 0.06 ? 'copper' : v < 0.15 ? 'iron' : v < 0.19 ? 'coal' : v < 0.22 ? 'gem' : null;
  if (floor < 30) return v < 0.06 ? 'iron' : v < 0.13 ? 'gold' : v < 0.17 ? 'coal' : v < 0.22 ? 'gem' : null;
  return v < 0.05 ? 'iron' : v < 0.16 ? 'gold' : v < 0.2 ? 'coal' : v < 0.27 ? 'gem' : null;
}

function buildBossFloor(s: any): GameMap {
  const W = 34, H = 26;
  const m = new GameMap(`mine:${BOSS_FLOOR}`, `The Mines: Floor ${BOSS_FLOOR} (The Stone King's Hall)`, W, H, T.MineWall);
  m.kind = 'mine'; m.outdoor = false; m.area = 'mine'; m.floor = BOSS_FLOOR;
  m.meta.theme = 'crystal';
  m.ellipse(17, 13, 14, 10, T.MineFloor);
  m.add('ladder_up', 17, 21); m.spot('entry', 17, 20);
  for (const [x, y] of [[6, 8], [28, 8], [6, 18], [28, 18], [17, 4]]) m.add('decor', x, y, { data: { d: 'crystal', light: true } });
  m.meta.rocks = 0; m.meta.ladder = false;
  m.meta.enemies = s.flags.bossDefeated ? [] : [{ type: 'golem', x: 17, y: 9 }];
  if (s.flags.bossDefeated) { m.add('ladder', 17, 9, { solid: false }); m.meta.ladder = true; }
  return m;
}

export function buildMine(floor: number, seed: number, s: any): GameMap {
  if (floor === BOSS_FLOOR) return buildBossFloor(s);
  if (floor > BOSS_FLOOR) return buildSunken(Math.min(floor, VAULT_FLOOR), seed, s);
  const W = 40, H = 30;
  const theme = mineTheme(floor);
  const BAND: Record<string, string> = { earth: 'The Mines', frozen: 'Frozen Caves', lava: 'Lava Caverns', crystal: 'Crystal Grottoes' };
  const m = new GameMap(`mine:${floor}`, `${BAND[theme]}: Floor ${floor}`, W, H, T.MineWall);
  m.kind = 'mine'; m.outdoor = false; m.area = 'mine'; m.floor = floor;
  m.meta.theme = theme;
  const r = new RNG(seed * 977 + floor * 131);
  let g = new Array(W * H).fill(0).map((_, i) => {
    const x = i % W, y = Math.floor(i / W);
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1) return 1;
    return r.next() < 0.43 ? 1 : 0;
  });
  for (let it = 0; it < 5; it++) {
    const n = g.slice();
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      let c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) c += g[(y + dy) * W + x + dx];
      n[y * W + x] = c >= 5 ? 1 : 0;
    }
    g = n;
  }
  for (let i = 0; i < W * H; i++) m.tiles[i] = g[i] ? T.MineWall : T.MineFloor;
  if (floor % 7 === 3) m.ellipse(r.int(10, 30), r.int(8, 22), 3, 2, T.MineFloor);
  const region = largestRegion(m, T.MineFloor);
  for (let i = 0; i < W * H; i++) if (m.tiles[i] === T.MineFloor && !region.has(i)) m.tiles[i] = T.MineWall;
  // underground pool (lava in the Lava Caverns)
  if (floor % 7 === 3 || theme === 'lava') {
    const cells = [...region]; const c = cells[Math.floor(r.next() * cells.length)];
    const px = c % W, py = Math.floor(c / W);
    for (let y = py - 1; y <= py + 1; y++) for (let x = px - 2; x <= px + 2; x++) if (m.get(x, y) === T.MineFloor && region.has(m.i(x, y))) m.set(x, y, T.Water);
    m.meta.fishWhere = theme === 'lava' ? 'lava' : 'mine';
  }
  // spawn point
  const cells = [...region].filter((i) => {
    const x = i % W, y = Math.floor(i / W);
    return m.get(x, y + 1) === T.MineFloor && m.get(x + 1, y) === T.MineFloor && m.get(x - 1, y) === T.MineFloor && m.get(x, y + 2) === T.MineFloor;
  });
  const sc = cells.length ? cells[Math.floor(r.next() * cells.length)] : [...region][0];
  const sx = sc % W, sy = Math.floor(sc / W);
  m.add('ladder_up', sx, sy);
  m.spot('entry', sx, sy + 1);
  // rocks & ore
  let rocks = 0;
  for (const i of region) {
    const x = i % W, y = Math.floor(i / W);
    if (Math.abs(x - sx) + Math.abs(y - sy) < 3 || m.get(x, y) !== T.MineFloor || m.objAt(x, y)) continue;
    if (r.next() < 0.17) {
      let ore = oreFor(floor, r);
      if (theme === 'crystal' && !ore && r.next() < 0.25) ore = 'gem';
      const hp = ore === 'gold' ? 5 : ore === 'iron' ? 4 : ore === 'gem' ? 5 : ore ? 3 : 2;
      m.add('rock', x, y, { hp, data: { ore, mine: true } });
      rocks++;
    } else if (r.next() < (theme === 'crystal' ? 0.05 : theme === 'frozen' ? 0.02 : 0.012)) {
      m.add('decor', x, y, { data: { d: 'crystal', light: true } });
    }
  }
  m.meta.rocks = rocks;
  m.meta.ladder = false;
  // enemies
  const count = Math.min(11, 2 + Math.floor(floor / 3));
  const types = theme === 'earth' ? (floor < 8 ? ['puff'] : ['puff', 'snapper']) : theme === 'frozen' ? ['frostsnap', 'frostsnap', 'puff'] : theme === 'lava' ? ['imp', 'magma', 'magma'] : ['shard', 'shard', 'imp'];
  m.meta.enemies = [];
  const far = [...region].filter((i) => Math.abs((i % W) - sx) + Math.abs(Math.floor(i / W) - sy) > 8);
  for (let k = 0; k < count && far.length; k++) {
    const i = far[Math.floor(r.next() * far.length)];
    if (m.objAt(i % W, Math.floor(i / W))) continue;
    m.meta.enemies.push({ type: r.pick(types), x: i % W, y: Math.floor(i / W) });
  }
  // specials
  const placeNear = (kind: string, data: any, minD = 4) => {
    const opts = [...region].filter((i) => {
      const x = i % W, y = Math.floor(i / W);
      const d = Math.abs(x - sx) + Math.abs(y - sy);
      return d >= minD && d <= minD + 8 && !m.objAt(x, y) && m.get(x, y) === T.MineFloor && m.get(x, y + 1) === T.MineFloor;
    });
    if (!opts.length) return;
    const i = opts[Math.floor(r.next() * opts.length)];
    m.add(kind, i % W, Math.floor(i / W), { data });
  };
  if (floor === 5 && !s.flags.underpantsFound) placeNear('chest', { id: 'underpants', loot: [['underpants', 1]] });
  else if (floor % 10 === 0 && !s.flags['chest' + floor]) placeNear('chest', { id: 'chest' + floor, loot: floor >= 30 ? [['gold', 10], ['emerald', 1]] : floor >= 20 ? [['gold', 5], ['amethyst', 2]] : [['iron', 8], ['old_coin', 1]] });
  if (floor === 20 && !s.creatures.emberbeetle) placeNear('brazier', { lit: false, id: 'emberbeetle' }, 10);
  return m;
}

// ======================= THE SUNKEN CITY =======================
const SYMS = ['wave', 'sun', 'shell', 'moon'];
const PHRASE: Record<string, string> = { wave: 'the tide', sun: 'the sun', shell: 'the shell', moon: 'the moon' };
const LORE = [
  "Here stood the market of Old Greeb, before the sea came. The founder's grandfather sold fish and, it says here, \"absolutely no geese\".",
  'The founders built upward when the water rose, street upon street, until only the mountain was left. Then they built a town on top and called it Driftwood Hollow.',
  'In the great flood the people climbed the stairs, plate by plate, in the order of the tides. The stairs remember the way.',
  'A carving of a goose, bigger than a house. Someone has scratched underneath: "WE WARNED YOU."',
  'The Founder sealed his treasure in the lowest vault, "for whoever is patient enough to find it, and kind enough to share it."',
  'Here lies the city of Hollow-Under-Sea. May whoever reads this build something better above.',
];
function buildSunken(floor: number, seed: number, s: any): GameMap {
  const W = 36, H = 28;
  const vault = floor === VAULT_FLOOR;
  const m = new GameMap(`mine:${floor}`, vault ? "The Founder's Vault (Floor 60)" : `The Sunken City: Floor ${floor}`, W, H, T.MineWall);
  m.kind = 'mine'; m.outdoor = false; m.area = 'underwater'; m.floor = floor; m.meta.theme = 'sunken';
  const r = new RNG(seed * 31 + floor * 977);
  // drowned streets: a stone plaza with water channels and bridges
  m.fill(3, 3, W - 6, H - 6, T.Cobble);
  for (let x = 3; x < W - 3; x++) { m.set(x, 13, T.Water); m.set(x, 14, T.Water); }
  for (const bx of [9, 26]) { m.set(bx, 13, T.Bridge); m.set(bx, 14, T.Bridge); m.set(bx + 1, 13, T.Bridge); m.set(bx + 1, 14, T.Bridge); }
  for (let y = 3; y < H - 3; y++) if (y < 13 || y > 14) { m.set(17, y, r.next() < 0.5 ? T.Cobble : T.Path); }
  for (const [x, y] of [[5, 5], [30, 5], [5, 21], [30, 21], [12, 8], [23, 8], [12, 19], [23, 19]]) m.add('decor', x, y, { data: { d: 'pillar', broken: (x + y) % 3 === 0 } });
  for (const [x, y] of [[4, 10], [31, 10], [4, 17], [31, 17], [17, 4]]) m.add('decor', x, y, { data: { d: 'kelplight', light: true } });
  m.add('ladder_up', 17, H - 4); m.spot('entry', 17, H - 5);
  m.add('tablet', 14, H - 6, { data: { text: LORE[(floor - 51) % LORE.length] } });
  m.meta.rocks = 0; m.meta.ladder = false;
  if (vault) {
    m.meta.solved = true;
    if (!s.flags.opened_founder) m.add('chest', 17, 6, { data: { id: 'founder', loot: [['founders_compass', 1], ['prismatic_shard', 2], ['gold', 25], ['old_coin', 10]] } });
    m.add('tablet', 20, 7, { data: { text: "THE FOUNDER'S VAULT\n\"To whoever is patient enough to find this, and kind enough to share it: the town above is yours to look after now. Feed the geese. Mostly.\"\n— Ezekiel Greeb" } });
    m.meta.enemies = [];
    return m;
  }
  // the puzzle: four plates pressed in the order the tablet describes
  const order = r.shuffle([...SYMS]);
  m.meta.order = order;
  const plates = [[7, 9], [28, 9], [7, 18], [28, 18]];
  const symAt = [...SYMS].sort(() => r.next() - 0.5);
  plates.forEach(([x, y], i) => m.add('plate', x, y, { solid: false, data: { sym: symAt[i], k: i } }));
  const riddles = [
    (o: string[]) => `First comes ${PHRASE[o[0]]}, then ${PHRASE[o[1]]}. ${PHRASE[o[2]].replace(/^t/, 'T')} follows, and last of all, ${PHRASE[o[3]]}.`,
    (o: string[]) => `Before ${PHRASE[o[1]]} came ${PHRASE[o[0]]}. After ${PHRASE[o[1]]}, ${PHRASE[o[2]]}. ${PHRASE[o[3]].replace(/^t/, 'T')} closes the door.`,
    (o: string[]) => `${PHRASE[o[3]].replace(/^t/, 'T')} is last, as always. ${PHRASE[o[0]].replace(/^t/, 'T')} is first. ${PHRASE[o[2]].replace(/^t/, 'T')} comes just before the end.`,
  ];
  m.add('tablet', 20, H - 6, { data: { text: `The stair-tablet reads:
"${riddles[floor % riddles.length](order)}"
(Step on the four symbol plates in that order.)` } });
  m.add('sealed', 17, 4, { data: {} });
  m.meta.enemies = [];
  const n = 2 + Math.floor((floor - 50) / 2);
  for (let k = 0; k < n; k++) { const x = r.int(5, W - 6), y = r.pick([r.int(5, 11), r.int(16, 22)]); if (m.free(x, y)) m.meta.enemies.push({ type: 'wisp', x, y }); }
  return m;
}

const ISLE_A = ['Isle of', 'Island of', 'Atoll of', 'Cay of', 'Islet of'];
const ISLE_B = ['Mild Inconvenience', 'Slightly Damp Socks', 'Many Crabs', 'Questionable Coconuts', 'the Sleepy Turtle', 'Whispering Palms', 'Lost Flip-Flops', 'Gentle Breezes', 'Suspicious Seagulls', 'Forgotten Picnics', 'Unexpected Llamas (No Llamas)', 'Sunburn', 'the Grumpy Parrot', 'Polite Waves'];

/**
 * The island chain: fixed islands that are always out at sea and remember what you did there.
 * Four of them hide pieces of a pirate map; together they reveal Skull Rock.
 * Moonlit Isle only rises on the night of the Midsummer Bonfire.
 */
export const CHAIN: { seed: number; name: string; x: number; y: number }[] = [
  { seed: 9001, name: "Gull's Rest", x: 14, y: 14 },
  { seed: 9002, name: 'Crabclaw Key', x: 76, y: 18 },
  { seed: 9003, name: 'Driftbone Isle', x: 12, y: 58 },
  { seed: 9004, name: 'Barnacle Bluff', x: 78, y: 60 },
  { seed: 9005, name: 'Skull Rock', x: 45, y: 62 },
  { seed: 9006, name: 'Moonlit Isle', x: 45, y: 36 },
];
export const CHAIN_SEEDS = CHAIN.map((c) => c.seed);

export function islandName(seed: number) {
  const ch = CHAIN.find((c) => c.seed === seed); if (ch) return ch.name;
  const r = new RNG(seed * 7 + 3);
  return `${r.pick(ISLE_A)} ${r.pick(ISLE_B)}`;
}

export function buildIsland(key: string, seed: number, s: any): GameMap {
  const W = 48, H = 40;
  const r = new RNG(seed);
  const m = new GameMap(`island:${key}`, islandName(seed), W, H, T.Water);
  m.kind = 'island'; m.area = 'island';
  const cx = W / 2, cy = H / 2 - 2;
  const p = [r.range(0, 6), r.range(0, 6), r.range(0, 6)];
  const fa = r.range(0.2, 0.35), fb = r.range(0.2, 0.35);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = Math.sin(x * fa + p[0]) * 0.12 + Math.sin(y * fb + p[1]) * 0.12 + Math.sin((x + y) * 0.17 + p[2]) * 0.08;
    const d = Math.sqrt(((x - cx) / (W * 0.38)) ** 2 + ((y - cy) / (H * 0.34)) ** 2) + n;
    m.set(x, y, d < 0.62 ? (r.next() < 0.3 ? T.DarkGrass : T.Grass) : d < 0.9 ? T.Sand : d < 1.04 ? T.Shallow : d < 1.4 ? T.Water : T.DeepSea);
  }
  // dock on the south shore
  const dx = Math.floor(cx);
  let sy = H - 1;
  while (sy > 0 && m.get(dx, sy) !== T.Sand) sy--;
  for (let y = sy + 1; y <= sy + 3; y++) { m.set(dx, y, T.Dock); m.set(dx + 1, y, T.Dock); }
  m.add('boat', dx + 2, sy + 2, { w: 2, h: 2, data: { island: true } });
  m.spot('entry', dx, sy);
  m.meta.dock = { x: dx, y: sy };
  const freeLand = (x: number, y: number, t?: number) => m.free(x, y) && (t === undefined ? (m.get(x, y) === T.Grass || m.get(x, y) === T.DarkGrass || m.get(x, y) === T.Sand) : m.get(x, y) === t) && Math.abs(x - dx) + Math.abs(y - sy) > 3;
  const scat = (n: number, fn: (x: number, y: number) => void, ok: (x: number, y: number) => boolean) => {
    let tries = n * 20;
    while (n > 0 && tries-- > 0) { const x = r.int(1, W - 2), y = r.int(1, H - 2); if (ok(x, y)) { fn(x, y); n--; } }
  };
  // Isle Sprite puzzle
  const wantsSprite = !s.creatures.sprite && (s.stats.islands >= 4 || (s.stats.islands >= 1 && r.next() < 0.45));
  if (wantsSprite) {
    let placed = false;
    for (let t = 0; t < 200 && !placed; t++) {
      const px = r.int(4, W - 9), py = r.int(4, H - 9);
      let ok = true;
      for (let y = py - 1; y <= py + 5 && ok; y++) for (let x = px - 1; x <= px + 5 && ok; x++) if (m.get(x, y) !== T.Grass && m.get(x, y) !== T.DarkGrass) ok = false;
      if (!ok) continue;
      const lit = [1, 1, 1, 1, 1, 1, 1, 1, 1];
      const presses = r.int(2, 4);
      for (let k = 0; k < presses; k++) {
        const c = r.int(0, 8), cxp = c % 3, cyp = Math.floor(c / 3);
        for (const [ddx, ddy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cxp + ddx, ny = cyp + ddy; if (nx < 0 || ny < 0 || nx > 2 || ny > 2) continue;
          lit[ny * 3 + nx] ^= 1;
        }
      }
      if (lit.every((v) => v)) lit[4] = 0;
      for (let k = 0; k < 9; k++) m.add('lightstone', px + (k % 3) * 2, py + Math.floor(k / 3) * 2, { data: { k, lit: !!lit[k] } });
      m.meta.puzzle = { x: px, y: py };
      m.add('sign', px + 2, py + 6, { data: { text: "A mossy tablet: 'Wake every stone, and the sleeper wakes too.\nTouch one, and its neighbours stir.'" } });
      placed = true;
    }
  }
  scat(30, (x, y) => m.add('tree', x, y, { hp: 8, data: { t: 'palm' } }), (x, y) => freeLand(x, y));
  scat(25, (x, y) => m.add('tree', x, y, { hp: 8, data: { t: r.chance(0.5) ? 'palm' : 'jungle' } }), (x, y) => freeLand(x, y, T.Grass) || freeLand(x, y, T.DarkGrass));
  scat(22, (x, y) => {
    const v = r.next(); const ore = v < 0.25 ? 'gold' : v < 0.45 ? 'iron' : v < 0.6 ? 'gem' : v < 0.7 ? 'copper' : null;
    m.add('rock', x, y, { hp: ore ? 4 : 2, data: { ore, island: true } });
  }, (x, y) => freeLand(x, y));
  const forage = ['coconut', 'coconut', 'mango', 'mango', 'clam', 'coral', 'cockle', 'sea_urchin'];
  scat(12, (x, y) => m.add('forage', x, y, { solid: false, data: { item: r.pick(forage) } }), (x, y) => freeLand(x, y));
  if (r.next() < 0.35) scat(1, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'rainbow_shell' } }), (x, y) => freeLand(x, y, T.Sand));
  scat(3, (x, y) => m.add('digspot', x, y, { solid: false }), (x, y) => freeLand(x, y));
  // island chain specials
  const chainIdx = CHAIN_SEEDS.indexOf(seed);
  if (chainIdx >= 0 && chainIdx < 4) scat(1, (x, y) => m.add('chest', x, y, { data: { id: `frag${chainIdx}`, loot: [['map_fragment', 1]] } }), (x, y) => freeLand(x, y) && Math.abs(x - dx) + Math.abs(y - sy) < 12);
  if (seed === 9005) {
    scat(1, (x, y) => { m.add('decor', x - 1, y - 2, { w: 3, h: 2, data: { d: 'skullrock' } }); m.add('chest', x, y + 1, { data: { id: 'skull_treasure', loot: [['pirate_hat', 1], ['pearl', 2], ['golden_mask', 1], ['old_coin', 5], ['gold', 10]] } }); },
      (x, y) => freeLand(x, y) && freeLand(x - 1, y - 2) && freeLand(x + 1, y - 2) && freeLand(x, y + 1) && freeLand(x - 1, y - 1) && freeLand(x + 1, y - 1));
    m.meta.forceEnemies = [{ type: 'crab', x: dx - 4, y: sy - 4 }, { type: 'crab', x: dx + 4, y: sy - 5 }];
  }
  if (seed === 9006) {
    m.meta.moonlit = true;
    scat(10, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'moonpetal' } }), (x, y) => freeLand(x, y));
    scat(1, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'moon_pearl' } }), (x, y) => freeLand(x, y, T.Sand));
    scat(14, (x, y) => m.add('decor', x, y, { solid: false, data: { d: 'glowflower', light: true } }), (x, y) => freeLand(x, y));
    m.meta.forceEnemies = [];
  }
  if (r.next() < 0.3) scat(1, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'mystery_relic' } }), (x, y) => freeLand(x, y));
  scat(14, (x, y) => m.add('decor', x, y, { data: { d: 'bush' } }), (x, y) => freeLand(x, y, T.Grass) || freeLand(x, y, T.DarkGrass));
  if (r.next() < 0.55) scat(1, (x, y) => {
    m.add('ruin', x - 1, y - 1, { solid: true });
    const loot: [string, number][][] = [[['gold', 6], ['old_coin', 2]], [['pearl', 1]], [['glowmelon_seed', 3], ['old_coin', 1]], [['emerald', 1], ['amethyst', 2]], [['telescope', 1]], [['aquarium', 1]]];
    m.add('chest', x + 1, y + 1, { data: { id: `isle${seed}`, loot: r.pick(loot) } });
  }, (x, y) => freeLand(x, y) && freeLand(x - 1, y - 1) && freeLand(x + 1, y + 1) && freeLand(x, y + 1) && freeLand(x + 1, y));
  // dive spot in shallows
  scat(1, (x, y) => m.add('divespot', x, y, { solid: false, data: { island: true } }), (x, y) => m.get(x, y) === T.Shallow && !m.objAt(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => m.get(x + a, y + b) === T.Sand));
  m.meta.enemies = [];
  for (let k = 0; k < r.int(2, 4); k++) {
    for (let t = 0; t < 50; t++) {
      const x = r.int(1, W - 2), y = r.int(1, H - 2);
      if (freeLand(x, y) && Math.abs(x - dx) + Math.abs(y - sy) > 8) { m.meta.enemies.push({ type: 'crab', x, y }); break; }
    }
  }
  if (m.meta.forceEnemies) m.meta.enemies = m.meta.forceEnemies;
  if (seed === 9006) m.area = 'festival';
  m.meta.fishWhere = 'island';
  return m;
}

export function buildOcean(daySeed: number, s?: any): GameMap {
  const W = 90, H = 70;
  const m = new GameMap('ocean', 'The Open Sea', W, H, T.DeepSea);
  m.kind = 'ocean'; m.area = 'ocean';
  const r = new RNG(daySeed * 13 + 7);
  m.fill(0, 0, W, 2, T.Sand);
  m.fill(0, 2, W, 2, T.Water);
  for (let x = 0; x < W; x++) if (r.next() < 0.3) m.set(x, 2, T.Shallow);
  const islands: any[] = [];
  // the island chain is always in the same place
  const frags = s ? [0, 1, 2, 3].filter((i) => s.flags['opened_frag' + i]).length : 0;
  const midsummerNight = s && s.season === 1 && s.day === 12 && s.time >= 1080;
  for (const c of CHAIN) {
    if (c.seed === 9005 && frags < 4) continue;
    if (c.seed === 9006 && !midsummerNight) continue;
    const rad = c.seed === 9005 ? 3 : 4;
    m.ellipse(c.x, c.y, rad + 1.6, rad + 1.2, T.Shallow);
    m.ellipse(c.x, c.y, rad, rad - 0.5, T.Sand);
    m.ellipse(c.x, c.y, rad - 1.5, rad - 2, c.seed === 9005 ? T.Sand : T.Grass);
    islands.push({ idx: -1, cx: c.x, cy: c.y, r: rad + 1, seed: c.seed, name: c.name, chain: true });
  }
  // Cinder Isle appears on the charts once you've seen the underwater kingdom
  if (s?.flags?.kingdomSeen) { const vx = 70, vy = 40; m.ellipse(vx, vy, 5.6, 5.2, T.Shallow); m.ellipse(vx, vy, 4, 3.5, T.Sand); islands.push({ idx: -1, cx: vx, cy: vy, r: 5, seed: 9100, name: 'Cinder Isle', chain: true }); }
  const n = r.int(2, 4);
  for (let k = 0; k < n; k++) {
    for (let t = 0; t < 100; t++) {
      const cx = r.int(8, W - 9), cy = r.int(16, H - 8), rad = r.int(3, 4);
      if (islands.some((i) => Math.hypot(i.cx - cx, i.cy - cy) < 16)) continue;
      m.ellipse(cx, cy, rad + 1.6, rad + 1.2, T.Shallow);
      m.ellipse(cx, cy, rad, rad - 0.5, T.Sand, () => r.next());
      m.ellipse(cx, cy, rad - 1.5, rad - 2, T.Grass);
      islands.push({ idx: k, cx, cy, r: rad + 1, seed: daySeed * 100 + k });
      break;
    }
  }
  for (let k = 0; k < 40; k++) {
    const x = r.int(2, W - 3), y = r.int(8, H - 3);
    if (m.get(x, y) === T.DeepSea && !islands.some((i) => Math.hypot(i.cx - x, i.cy - y) < i.r + 3)) m.set(x, y, T.Reef);
  }
  m.meta.islands = islands;
  m.spot('entry', 45, 6);
  m.meta.fishWhere = 'ocean';
  return m;
}

export function buildDive(key: string, seed: number, island: boolean): GameMap {
  const W = 40, H = 30;
  const m = new GameMap(`dive:${key}`, island ? 'Coral Shallows' : 'Under the Waves', W, H, T.Seabed);
  m.kind = 'dive'; m.outdoor = false; m.area = 'underwater';
  const r = new RNG(seed);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const e = Math.min(x, y, W - 1 - x, H - 1 - y);
    if (e < 1 || (e < 3 && r.next() < 0.5 - e * 0.15)) m.set(x, y, T.Reef);
  }
  for (let k = 0; k < 14; k++) {
    const cx = r.int(4, W - 5), cy = r.int(6, H - 4);
    if (Math.abs(cx - 20) < 4 && cy < 8) continue;
    m.ellipse(cx, cy, r.range(1, 2.5), r.range(0.8, 2), T.Reef, () => r.next());
  }
  m.add('rope', 20, 2, { solid: false });
  m.fill(18, 1, 5, 5, T.Seabed);
  m.spot('entry', 20, 4);
  const ok = (x: number, y: number) => m.free(x, y) && m.get(x, y) === T.Seabed && Math.abs(x - 20) + Math.abs(y - 3) > 3;
  const scat = (n: number, fn: (x: number, y: number) => void) => {
    let tries = n * 30;
    while (n > 0 && tries-- > 0) { const x = r.int(1, W - 2), y = r.int(1, H - 2); if (ok(x, y)) { fn(x, y); n--; } }
  };
  scat(40, (x, y) => m.add('decor', x, y, { solid: false, data: { d: 'kelp', v: r.int(0, 2) } }));
  scat(10, (x, y) => m.add('decor', x, y, { solid: true, data: { d: 'coralbig', v: r.int(0, 2) } }));
  scat(6, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'coral' } }));
  scat(3, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'sea_urchin' } }));
  scat(4, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'clam' } }));
  scat(3, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'seaweed' } }));
  if (r.next() < (island ? 0.4 : 0.22)) scat(1, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'pearl' } }));
  if (r.next() < (island ? 0.45 : 0.18)) scat(1, (x, y) => m.add('forage', x, y, { solid: false, data: { item: 'rainbow_shell' } }));
  if (r.next() < 0.4) scat(1, (x, y) => m.add('chest', x, y, { data: { id: `dive${seed}`, loot: r.pick([[['gold', 3], ['old_coin', 1]], [['amethyst', 2]], [['pearl', 1]], [['coral', 5], ['sea_urchin', 2]]]) } }));
  if (r.next() < 0.3) scat(1, (x, y) => m.add('decor', x, y, { solid: true, w: 3, h: 2, data: { d: 'wreck' } }));
  m.meta.fishies = Array.from({ length: 10 }, () => ({ x: r.range(40, W * 16 - 40), y: r.range(60, H * 16 - 40), vx: r.range(-20, 20), c: r.pick(['#ffb03a', '#ff6a8a', '#5ad0ff', '#ffe060', '#a0ff8a']) }));
  return m;
}

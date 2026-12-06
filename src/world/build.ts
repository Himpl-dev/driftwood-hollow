import { GameMap } from './map';
import { T } from './tiles';
import { RNG } from '../core/rng';
import { ITEMS } from '../data/items';

/** Where each interior's exit door leads (the tile just outside the building). */
export const DOORS: Record<string, { map: string; x: number; y: number }> = {};

const GRASSY = new Set<number>([T.Grass, T.Grass2, T.DarkGrass, T.Flower]);

function variegate(m: GameMap, r: RNG, dark = 0) {
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    if (m.get(x, y) !== T.Grass) continue;
    const v = r.next();
    if (v < dark) m.set(x, y, T.DarkGrass);
    else if (v < dark + 0.22) m.set(x, y, T.Grass2);
    else if (v < dark + 0.25) m.set(x, y, T.Flower);
  }
}

export function building(m: GameMap, x: number, y: number, w: number, h: number, style: string, to?: string, extra: any = {}) {
  const door = { x: x + Math.floor(w / 2), y: y + h - 1 };
  m.add('building', x, y, { w, h, data: { style, door: to ? door : null, to, ...extra } });
  if (to) {
    m.warp(door.x, door.y, to, -1, -1, 3);
    DOORS[to] = { map: m.id, x: door.x, y: door.y + 1 };
    if (GRASSY.has(m.get(door.x, door.y + 1)) || m.get(door.x, door.y + 1) === T.Sand) m.set(door.x, door.y + 1, T.Path);
  }
  return door;
}

function tree(m: GameMap, x: number, y: number, t: string) {
  if (!m.free(x, y)) return null;
  return m.add('tree', x, y, { hp: 8, data: { t } });
}

function scatter(m: GameMap, r: RNG, n: number, x0: number, y0: number, x1: number, y1: number, fn: (x: number, y: number) => void, ok?: (x: number, y: number) => boolean) {
  let tries = n * 12;
  while (n > 0 && tries-- > 0) {
    const x = r.int(x0, x1), y = r.int(y0, y1);
    if (ok ? ok(x, y) : m.free(x, y) && GRASSY.has(m.get(x, y))) { fn(x, y); n--; }
  }
}

function border(m: GameMap, r: RNG, thick: number, types: string[]) {
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const edge = Math.min(x, y, m.w - 1 - x, m.h - 1 - y);
    if (edge < thick && GRASSY.has(m.get(x, y)) && m.free(x, y) && r.chance(0.85)) tree(m, x, y, r.pick(types));
  }
}

function rock(m: GameMap, x: number, y: number, ore: string | null = null) {
  const hp = ore === 'gold' ? 5 : ore === 'iron' ? 4 : ore === 'gem' ? 5 : ore ? 3 : 2;
  return m.add('rock', x, y, { hp, data: { ore } });
}

function lamp(m: GameMap, x: number, y: number) { if (m.free(x, y)) m.add('lamp', x, y); }
export function decor(m: GameMap, d: string, x: number, y: number, w = 1, h = 1, solid = true, extra: any = {}) {
  return m.add('decor', x, y, { w, h, solid, data: { d, ...extra } });
}
export function sign(m: GameMap, x: number, y: number, text: string) { m.add('sign', x, y, { data: { text } }); }

// ======================= OUTDOOR MAPS =======================

export function buildStation(): GameMap {
  const m = new GameMap('station', 'Driftwood Halt', 36, 22);
  m.area = 'station';
  const r = new RNG(11);
  variegate(m, r);
  m.fill(0, 0, 36, 2, T.Cliff);
  m.fill(0, 2, 36, 2, T.Rail);
  m.fill(2, 4, 32, 4, T.Platform);
  m.fill(16, 8, 3, 14, T.Path);
  building(m, 25, 4, 6, 3, 'station');
  for (const bx of [6, 10, 20]) decor(m, 'bench', bx, 5, 2, 1);
  for (const lx of [4, 14, 23, 32]) lamp(m, lx, 7);
  sign(m, 15, 9, 'DRIFTWOOD HALT\nNext train: whenever it feels like it.\nPlease do not feed the conductor.');
  decor(m, 'flowerbed', 3, 4, 2, 1); decor(m, 'flowerbed', 32, 4, 2, 1);
  border(m, r, 2, ['oak', 'oak', 'pine']);
  scatter(m, r, 30, 1, 9, 34, 20, (x, y) => tree(m, x, y, r.pick(['oak', 'maple', 'pine'])), (x, y) => m.free(x, y) && GRASSY.has(m.get(x, y)) && Math.abs(x - 17) > 3);
  m.edge(16, 21, 18, 21, 'town', 39, 1, 0);
  m.spot('arrive', 17, 5); m.spot('cart', 9, 7);
  m.spot('post', 12, 6); // Tomas meets the morning train here, clear of where passengers step off
  m.meta.forage = { area: [1, 9, 34, 20], n: 3, items: [['dandelion', 'wild_garlic'], ['sweetberry'], ['blackberry', 'hazelnut'], ['holly']] };
  return m;
}

export function buildTown(): GameMap {
  const m = new GameMap('town', 'Driftwood Hollow', 80, 60);
  m.area = 'town';
  const r = new RNG(1001);
  variegate(m, r);
  m.fill(72, 0, 2, 60, T.Water);
  m.fill(39, 0, 3, 60, T.Path);
  m.fill(0, 29, 80, 3, T.Path);
  m.fill(6, 18, 66, 2, T.Path);
  m.fill(6, 46, 66, 2, T.Path);
  m.fill(72, 29, 2, 3, T.Bridge);
  m.fill(30, 21, 21, 17, T.Cobble);
  // pond in the south-west
  m.ellipse(20, 53, 5, 3, T.Water);

  building(m, 26, 13, 8, 5, 'store', 'store');
  building(m, 46, 13, 8, 5, 'cafe', 'cafe');
  building(m, 60, 10, 10, 6, 'manor', 'manor');
  m.fill(65, 16, 1, 2, T.Path);
  building(m, 8, 12, 6, 4, 'cottage', 'home_ellis');
  m.fill(11, 16, 1, 2, T.Path);
  building(m, 20, 41, 7, 5, 'clinic', 'clinic');
  building(m, 54, 41, 7, 5, 'forge', 'forge');
  building(m, 10, 42, 6, 4, 'cottage2', 'home_wren');
  building(m, 63, 42, 6, 4, 'cottage3', 'home_rowan');
  // private houses (locked)
  building(m, 16, 22, 7, 5, 'school', 'school');
  m.fill(19, 27, 1, 2, T.Path);
  building(m, 8, 22, 5, 4, 'cottage3', undefined, { locked: true });
  building(m, 55, 21, 7, 5, 'museum', 'museum');
  m.fill(58, 27, 1, 2, T.Path);
  building(m, 64, 22, 6, 4, 'cottage2', undefined, { locked: true });
  building(m, 47, 50, 6, 4, 'cottage3', undefined, { locked: true });
  building(m, 57, 51, 6, 4, 'cottage', undefined, { locked: true });
  m.add('minecart', 52, 27, { w: 2, h: 1, data: { stop: 'town' } });

  m.add('fountain', 39, 33, { w: 3, h: 2 });
  m.add('statue', 33, 23, { w: 2, h: 2 });
  m.add('board', 45, 23, { w: 2, h: 1 });
  for (const [x, y] of [[31, 22], [49, 22], [31, 36], [49, 36], [14, 17], [22, 17], [58, 17], [68, 17], [14, 45], [30, 45], [48, 45], [70, 45], [10, 28], [62, 28], [44, 52]]) lamp(m, x, y);
  for (const [x, y] of [[36, 26], [43, 26], [35, 36], [44, 36]]) decor(m, 'bench', x, y, 2, 1);
  for (const [x, y] of [[31, 26], [48, 26], [31, 32], [48, 32]]) decor(m, 'flowerbed', x, y, 2, 1);
  // community garden plots south of the square
  for (let i = 0; i < 4; i++) decor(m, 'flowerbed', 27 + i * 3, 40, 2, 1);
  decor(m, 'well', 16, 33, 2, 2);
  sign(m, 38, 2, 'NORTH: Driftwood Halt (train station)\nSOUTH: The Beach\nWEST: Your farm\nEAST: Whisperwood Forest & Mount Hollow');
  sign(m, 2, 28, 'WEST: Farm. Mind the goose.');
  sign(m, 75, 28, 'EAST: Whisperwood Forest. Mount Hollow beyond.');
  sign(m, 38, 57, 'SOUTH: The Beach');
  sign(m, 14, 50, 'Town Pond. Fishing permitted. Swimming discouraged. Geese forbidden.');
  border(m, r, 2, ['oak', 'maple', 'oak', 'pine']);
  scatter(m, r, 60, 2, 2, 70, 57, (x, y) => tree(m, x, y, r.pick(['oak', 'maple', 'oak'])), (x, y) => {
    if (!m.free(x, y) || !GRASSY.has(m.get(x, y))) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!GRASSY.has(m.get(x + dx, y + dy)) || m.objAt(x + dx, y + dy)) return false;
    return true;
  });
  scatter(m, r, 30, 2, 2, 70, 57, (x, y) => decor(m, 'bush', x, y), (x, y) => m.free(x, y) && GRASSY.has(m.get(x, y)) && GRASSY.has(m.get(x, y + 1)));

  m.edge(39, 0, 41, 0, 'station', 16, 20, 3);
  m.edge(0, 29, 0, 31, 'farm', 68, 26, 1);
  m.edge(39, 59, 41, 59, 'beach', 34, 1, 0);
  m.edge(79, 29, 79, 31, 'forest', 1, 24, 2);
  m.spot('square_n', 40, 23); m.spot('square_s', 40, 36); m.spot('square_w', 33, 30); m.spot('square_e', 47, 30);
  m.spot('board', 45, 24); m.spot('forge_out', 57, 47);
  m.spot('garden', 28, 42); m.spot('playground', 36, 42); m.spot('fiddle', 44, 28);
  m.meta.forage = { area: [2, 2, 70, 57], n: 6, items: [['dandelion', 'wild_garlic'], ['sweetberry'], ['blackberry', 'hazelnut'], ['holly', 'winter_root']] };
  return m;
}

export const FARM_TYPES: Record<string, { name: string; desc: string }> = {
  standard: { name: 'Meadow Farm', desc: 'Plenty of open land for crops. A good all-rounder.' },
  riverside: { name: 'Riverside Farm', desc: 'A river runs through the fields. Great fishing, a little less farmland.' },
  hilltop: { name: 'Hilltop Farm', desc: 'A rocky quarry in the corner refills with ore every day.' },
  forest: { name: 'Woodland Farm', desc: 'Old forest round the edges: wild forage and big stumps regrow daily.' },
};

export function buildFarm(type = 'standard'): GameMap {
  const m = new GameMap('farm', 'Your Farm', 70, 54);
  m.area = 'farm'; m.farmable = true;
  const r = new RNG(2002);
  variegate(m, r);
  m.fill(0, 0, 70, 2, T.Cliff);
  m.fill(33, 10, 2, 18, T.Path);
  m.fill(33, 26, 37, 3, T.Path);
  m.ellipse(56, 43, 4.5, 3.2, T.Water);
  if (type === 'riverside') {
    for (let x = 0; x < 70; x++) { const yc = 40 + Math.round(Math.sin(x * 0.12) * 3); m.fill(x, yc, 1, 3, T.Water); }
    m.fill(33, 37, 2, 10, T.Bridge);
    m.meta.fishWhere = 'river';
  }
  if (type === 'hilltop') {
    m.fill(3, 36, 22, 15, T.Stone);
    for (let x = 3; x < 25; x++) m.set(x, 35, T.Cliff);
    for (let y = 35; y < 51; y++) m.set(25, y, T.Cliff);
    m.set(25, 43, T.Stone); m.set(25, 44, T.Stone);
    m.meta.quarry = [4, 37, 24, 50];
  }
  if (type === 'forest') m.meta.woods = true;
  m.meta.type = type;
  // Dunmore's old greenhouse (ruined until Bertram restores it) and the mine cart stop
  building(m, 50, 10, 7, 5, 'greenhouse', 'greenhouse', { farmB: 'greenhouse' });
  m.add('minecart', 62, 24, { w: 2, h: 1, data: { stop: 'farm' } });
  building(m, 30, 5, 7, 5, 'farmhouse', 'house', { farmB: 'house' });
  m.add('bin', 37, 9);
  m.add('mailbox', 29, 9);
  building(m, 10, 7, 6, 4, 'coop', 'coop', { farmB: 'coop' });
  building(m, 10, 14, 8, 5, 'barn', 'barn', { farmB: 'barn' });
  m.add('building', 44, 5, { w: 5, h: 4, data: { style: 'fishpond', farmB: 'pond' } });
  m.fill(13, 12, 20, 1, T.Path); m.fill(13, 11, 1, 1, T.Path);
  m.fill(14, 20, 19, 1, T.Path); m.fill(14, 19, 1, 1, T.Path);
  sign(m, 38, 12, "YOUR FARM\nThe last farmer left in a hurry. Something about a goose.\nThe soil is good, though. Grandpa Dunmore always said so.");

  const nearHome = (x: number, y: number) => (x >= 22 && x <= 46 && y >= 4 && y <= 21) || (x >= 49 && x <= 57 && y >= 9 && y <= 16) || (x >= 61 && x <= 64 && y >= 23 && y <= 25);
  const ok = (x: number, y: number) => m.free(x, y) && GRASSY.has(m.get(x, y)) && !nearHome(x, y) && !(x >= 31 && x <= 36);
  scatter(m, r, 70, 3, 13, 66, 51, (x, y) => tree(m, x, y, r.pick(['oak', 'maple', 'pine'])), ok);
  scatter(m, r, 16, 3, 13, 66, 51, (x, y) => m.add('stump', x, y, { hp: 10, data: { big: true } }), ok);
  scatter(m, r, 8, 3, 13, 64, 49, (x, y) => m.add('boulder', x, y, { w: 2, h: 2, hp: 12 }), (x, y) => ok(x, y) && ok(x + 1, y) && ok(x, y + 1) && ok(x + 1, y + 1));
  scatter(m, r, 120, 3, 13, 66, 51, (x, y) => rock(m, x, y), ok);
  scatter(m, r, 280, 3, 3, 66, 51, (x, y) => m.add('weed', x, y, { hp: 1, data: { v: r.int(0, 2) } }), (x, y) => m.free(x, y) && GRASSY.has(m.get(x, y)) && !(x >= 29 && x <= 37 && y <= 12));
  if (type === 'hilltop') scatter(m, r, 40, 4, 37, 24, 50, (x, y) => rock(m, x, y, r.pick(['copper', 'copper', 'iron', 'coal', null])), (x, y) => m.free(x, y) && m.get(x, y) === T.Stone);
  border(m, r, type === 'forest' ? 5 : 2, ['oak', 'pine', 'maple']);
  if (type === 'forest') scatter(m, r, 14, 3, 13, 66, 51, (x, y) => m.add('stump', x, y, { hp: 10, data: { big: true } }), ok);
  m.edge(69, 26, 69, 28, 'town', 1, 29, 2);
  m.spot('house_front', 33, 11); m.spot('field', 40, 30); m.spot('porch', 35, 11); m.spot('visit', 35, 13);
  return m;
}

export function buildBeach(): GameMap {
  const m = new GameMap('beach', 'Driftwood Beach', 70, 40, T.Sand);
  m.area = 'beach';
  const r = new RNG(3003);
  for (let x = 0; x < 70; x++) {
    const shore = 26 + Math.round(Math.sin(x * 0.23) * 1.2);
    for (let y = shore; y < 40; y++) m.set(x, y, y < shore + 2 ? T.Shallow : T.Water);
  }
  m.fill(0, 0, 70, 3, T.Grass);
  variegate(m, r);
  m.fill(34, 0, 3, 5, T.Path);
  m.fill(40, 20, 2, 15, T.Dock);
  building(m, 48, 5, 7, 5, 'boatshop', 'boatshop');
  building(m, 12, 5, 6, 4, 'hut', 'home_goldie');
  building(m, 62, 10, 4, 5, 'lighthouse', 'lighthouse');
  m.add('minecart', 28, 4, { w: 2, h: 1, data: { stop: 'beach' } });
  m.add('boat', 42, 32, { w: 2, h: 2, data: { dock: true } });
  m.add('divespot', 39, 31, { solid: false });
  m.add('divespot', 42, 29, { solid: false });
  m.add('divespot', 22, 27, { solid: false });
  // tide pools
  const keep = new Set(['8,21', '10,23', '9,21', '7,21', '8,22', '9,22', '10,22']);
  for (let y = 15; y <= 24; y++) for (let x = 1; x <= 13; x++) {
    if (keep.has(`${x},${y}`) || m.get(x, y) !== T.Sand) continue;
    const v = r.next();
    if (v < 0.16) m.set(x, y, T.Cliff);
    else if (v < 0.24) m.set(x, y, T.Shallow);
  }
  m.set(8, 20, T.Sand);
  m.add('shrine', 8, 20, { data: { id: 'tidepup' } });
  sign(m, 10, 21, 'A tiny weathered sign: "Tide pools. Home of small and secret things."');
  for (const [x, y] of [[33, 4], [37, 4], [39, 19], [42, 19], [47, 11], [55, 11]]) lamp(m, x, y);
  decor(m, 'umbrella', 26, 14); decor(m, 'umbrella', 58, 16); decor(m, 'towel', 27, 15, 1, 1, false); decor(m, 'towel', 59, 17, 1, 1, false);
  decor(m, 'crate', 43, 21); decor(m, 'crate', 43, 22); decor(m, 'barrel', 38, 21);
  sign(m, 38, 5, "BEACH RULES\n1. No feeding the seagulls.\n2. The seagulls know rule 1 and resent it.\n3. Diving only with proper gear.");
  scatter(m, r, 26, 2, 3, 67, 22, (x, y) => tree(m, x, y, 'palm'), (x, y) => m.free(x, y) && m.get(x, y) === T.Sand && Math.abs(x - 35) > 2 && Math.abs(x - 41) > 2);
  scatter(m, r, 12, 2, 3, 67, 24, (x, y) => rock(m, x, y), (x, y) => m.free(x, y) && m.get(x, y) === T.Sand && Math.abs(x - 35) > 2 && Math.abs(x - 41) > 2);
  m.edge(34, 0, 36, 0, 'town', 39, 58, 3);
  m.spot('dock_end', 41, 33); m.spot('dock', 40, 22); m.spot('shore', 24, 23); m.spot('tidepools', 9, 22); m.spot('shore2', 30, 22);
  m.spot('lighthouse_out', 64, 17); m.spot('band', 33, 20); m.spot('band2', 35, 20);
  m.meta.forage = { area: [2, 10, 67, 26], n: 10, sand: true, items: [['clam', 'cockle', 'mussel', 'driftwood'], ['clam', 'cockle', 'coral', 'driftwood'], ['clam', 'mussel', 'coral', 'driftwood'], ['mussel', 'cockle', 'driftwood']] };
  m.meta.fishWhere = 'ocean';
  return m;
}

export function buildForest(): GameMap {
  const m = new GameMap('forest', 'Whisperwood Forest', 64, 50);
  m.area = 'forest';
  const r = new RNG(4004);
  variegate(m, r, 0.35);
  m.fill(22, 0, 19, 4, T.Cliff);
  m.fill(30, 0, 3, 4, T.Waterfall);
  m.set(35, 3, T.HiddenCliff);
  m.fill(30, 4, 3, 46, T.Water);
  m.ellipse(31, 5, 3, 2, T.Water);
  m.fill(30, 24, 3, 3, T.Bridge);
  m.fill(0, 24, 30, 3, T.Path);
  m.fill(33, 24, 14, 3, T.Path);
  m.fill(44, 0, 3, 27, T.Path);
  building(m, 6, 30, 8, 5, 'ranch', 'ranch');
  building(m, 54, 38, 4, 5, 'tower', 'wizard');
  m.fill(56, 27, 1, 16, T.Path);
  m.fill(10, 35, 6, 1, T.Path); m.fill(15, 27, 1, 9, T.Path);
  // pasture
  for (let x = 17; x <= 28; x++) { if (x !== 22) m.add('fence', x, 30); m.add('fence', x, 40); }
  for (let y = 31; y <= 39; y++) { m.add('fence', 17, y); m.add('fence', 28, y); }
  m.fill(22, 27, 1, 3, T.Path);
  decor(m, 'cow', 20, 35, 1, 1); decor(m, 'cow', 25, 33, 1, 1); decor(m, 'hay', 26, 38, 1, 1);
  // mushroom ring puzzle
  const cx = 50, cy = 12;
  for (let y = cy - 6; y <= cy + 7; y++) for (let x = cx - 7; x <= cx + 7; x++) if (m.get(x, y) === T.DarkGrass) m.set(x, y, T.Grass);
  const runes: [string, number, number][] = [['sun', 50, 9], ['star', 53, 11], ['moon', 52, 15], ['leaf', 48, 15], ['rain', 47, 11]];
  for (const [sym, x, y] of runes) m.add('rune', x, y, { data: { sym, lit: false } });
  for (const [x, y] of [[49, 10], [51, 10], [52, 13], [48, 13], [50, 16]]) m.add('forage', x, y, { solid: false, data: { item: 'mushroom', decor: true } });
  sign(m, 50, 18, "Carved into the post:\n'First the SUN wakes the seed,\nthen the RAIN gives it drink.\nThe LEAF unfurls, the MOON keeps watch,\nand a STAR makes a wish.'");
  sign(m, 3, 23, 'WHISPERWOOD FOREST\nRanch to the south. Mountain to the north.\nDo not lick the mushrooms.');
  sign(m, 36, 5, 'The waterfall roars. The rock beside it looks... oddly smooth.');
  border(m, r, 3, ['oak', 'pine', 'pine', 'maple']);
  const clear = (x: number, y: number) => Math.abs(x - cx) < 7 && Math.abs(y - cy) < 7;
  scatter(m, r, 320, 1, 1, 62, 48, (x, y) => tree(m, x, y, r.pick(['oak', 'pine', 'pine', 'maple'])), (x, y) => m.free(x, y) && GRASSY.has(m.get(x, y)) && !clear(x, y) && !(x >= 16 && x <= 29 && y >= 29 && y <= 41) && !(x >= 5 && x <= 15 && y >= 28 && y <= 36) && !(x >= 33 && x <= 37 && y <= 6));
  scatter(m, r, 40, 1, 1, 62, 48, (x, y) => decor(m, 'bush', x, y), (x, y) => m.free(x, y) && GRASSY.has(m.get(x, y)) && !clear(x, y));
  scatter(m, r, 18, 1, 1, 62, 48, (x, y) => rock(m, x, y), (x, y) => m.free(x, y) && GRASSY.has(m.get(x, y)) && !clear(x, y));
  m.warp(35, 3, 'grotto', -1, -1, 3);
  DOORS.grotto = { map: 'forest', x: 35, y: 4 };
  m.edge(0, 24, 0, 26, 'town', 78, 29, 1);
  m.edge(44, 0, 46, 0, 'mountain', 29, 38, 3);
  m.spot('river', 29, 20); m.spot('mushrooms', 40, 36); m.spot('ring', 51, 17); m.spot('pasture', 22, 33); m.spot('center', cx, cy);
  m.spot('tower_out', 57, 44); m.spot('owl', 47, 8);
  m.meta.forage = { area: [1, 1, 62, 48], n: 14, items: [['wild_garlic', 'mushroom', 'dandelion'], ['sweetberry', 'mushroom', 'chanterelle'], ['blackberry', 'hazelnut', 'chanterelle', 'mushroom'], ['holly', 'winter_root']] };
  m.meta.fishWhere = 'river';
  return m;
}

export function buildMountain(): GameMap {
  const m = new GameMap('mountain', 'Mount Hollow', 60, 40);
  m.area = 'mountain';
  const r = new RNG(5005);
  variegate(m, r, 0.1);
  m.fill(0, 0, 60, 5, T.Cliff);
  m.fill(47, 1, 10, 4, T.Grass);
  m.ellipse(16, 21, 6, 4, T.Water);
  m.add('mine_entrance', 38, 3, { w: 3, h: 2 });
  building(m, 20, 6, 8, 5, 'carpenter', 'carpenter');
  building(m, 46, 20, 6, 4, 'cabin', 'home_hob');
  m.add('nest', 52, 2, { data: { id: 'starfinch' } });
  m.fill(29, 11, 3, 29, T.Path);
  m.fill(20, 11, 33, 2, T.Path);
  m.fill(39, 5, 1, 6, T.Path);
  m.fill(49, 13, 1, 11, T.Path);
  m.fill(52, 5, 1, 6, T.Path);
  m.add('standing_stone', 24, 21);
  m.add('minecart', 33, 7, { w: 2, h: 1, data: { stop: 'mountain' } });
  m.meta.lantern = { x: 25, y: 21 };
  sign(m, 36, 7, 'THE MINES\nEst. ages ago. Rocks: yes. Critters: also yes.\nA lift stops every 5 floors.');
  sign(m, 50, 6, 'Summit trail. Lovely views. Mild existential dread at night.');
  lamp(m, 37, 6); lamp(m, 41, 6); lamp(m, 48, 24);
  border(m, r, 2, ['pine']);
  scatter(m, r, 70, 1, 5, 58, 38, (x, y) => tree(m, x, y, r.pick(['pine', 'pine', 'oak'])), (x, y) => m.free(x, y) && GRASSY.has(m.get(x, y)) && !(x >= 23 && x <= 26 && y >= 19 && y <= 23) && !(x >= 36 && x <= 42 && y <= 8));
  scatter(m, r, 45, 1, 5, 58, 38, (x, y) => rock(m, x, y, r.chance(0.2) ? 'copper' : null), (x, y) => m.free(x, y) && GRASSY.has(m.get(x, y)) && !(x >= 23 && x <= 26 && y >= 19 && y <= 23));
  m.edge(29, 39, 31, 39, 'forest', 44, 1, 0);
  m.spot('mine_mouth', 41, 7); m.spot('lake', 23, 24); m.spot('peak', 52, 4);
  m.meta.forage = { area: [1, 5, 58, 38], n: 6, items: [['wild_garlic', 'dandelion'], ['sweetberry', 'mushroom'], ['hazelnut', 'blackberry', 'chanterelle'], ['winter_root', 'holly']] };
  m.meta.fishWhere = 'lake';
  return m;
}

// ======================= INTERIORS =======================

export function room(id: string, name: string, w: number, h: number, floor: number = T.Wood, wall: number = T.Wall): GameMap {
  const m = new GameMap(id, name, w, h, floor);
  m.outdoor = false; m.area = 'interior';
  m.fill(0, 0, w, 2, wall); m.fill(0, 0, 1, h, wall); m.fill(w - 1, 0, 1, h, wall); m.fill(0, h - 1, w, 1, wall);
  const dx = Math.floor(w / 2);
  m.set(dx, h - 1, floor);
  const d = DOORS[id];
  if (d) m.warp(dx, h - 1, d.map, d.x, d.y, 0);
  m.spot('entry', dx, h - 2);
  decor(m, 'mat', dx, h - 2, 1, 1, false);
  return m;
}

function shop(id: string, name: string, w: number, h: number, shopId: string, cw: number) {
  const m = room(id, name, w, h);
  m.area = 'shop';
  m.add('counter', 2, 4, { w: cw, h: 1, data: { shop: shopId } });
  m.spot('counter', 3, 3);
  m.spot('back', w - 3, 3); m.spot('home', w - 3, 3); m.spot('in', w - 3, 3);
  return m;
}

export function buildInterior(id: string, s: any): GameMap | null {
  let m: GameMap;
  switch (id) {
    case 'store':
      m = shop(id, 'Larkspur Provisions', 14, 10, 'store', 6);
      decor(m, 'shelf', 9, 2, 2, 1); decor(m, 'shelf', 11, 2, 2, 1); decor(m, 'shelf', 2, 2, 2, 1); decor(m, 'shelf', 4, 2, 2, 1);
      decor(m, 'crate', 11, 6); decor(m, 'crate', 12, 6); decor(m, 'barrel', 2, 7); decor(m, 'plant', 12, 8);
      m.spot('home2', 9, 6); m.spot('home3', 9, 8); m.spot('helper', 6, 3);
      return m;
    case 'cafe':
      m = shop(id, 'The Kettle & Crumb', 16, 10, 'cafe', 5);
      for (const [x, y] of [[10, 5], [13, 5], [10, 7], [13, 7]]) decor(m, 'cafetable', x, y);
      m.spot('seat1', 9, 5); m.spot('seat1b', 11, 5); m.spot('seat2', 12, 5); m.spot('seat3', 9, 7); m.spot('seat4', 11, 7); m.spot('seat5', 14, 7);
      m.spot('seat6', 14, 5); m.spot('seat7', 12, 7); m.spot('seat8', 9, 8); m.spot('back2', 12, 3); m.spot('back3', 11, 3);
      decor(m, 'shelf', 2, 2, 2, 1); decor(m, 'oven', 5, 2, 2, 1, true, { light: true }); decor(m, 'plant', 14, 2); decor(m, 'plant', 1, 8);
      return m;
    case 'forge':
      m = shop(id, 'Ember Forge', 12, 9, 'forge', 4);
      decor(m, 'anvil', 8, 4); decor(m, 'furnace', 8, 2, 2, 1, true, { light: true }); decor(m, 'barrel', 10, 6);
      return m;
    case 'clinic':
      m = shop(id, 'Vale Clinic & Herbs', 12, 9, 'clinic', 4);
      decor(m, 'cot', 8, 5, 1, 2); decor(m, 'cot', 10, 5, 1, 2); decor(m, 'plant', 1, 2); decor(m, 'shelf', 6, 2, 2, 1);
      return m;
    case 'carpenter':
      m = shop(id, 'Oakhart Builds', 14, 10, 'carpenter', 5);
      decor(m, 'crate', 9, 6); decor(m, 'logs', 10, 2, 2, 1); decor(m, 'shelf', 2, 2, 2, 1);
      m.add('furn', 9, 4, { data: { item: 'table', display: true } , w: 2 }); m.add('furn', 12, 7, { data: { item: 'plant', display: true } });
      return m;
    case 'boatshop':
      m = shop(id, 'Barnacle Bait & Boats', 12, 9, 'boatshop', 4);
      decor(m, 'anchor', 9, 2); decor(m, 'barrel', 10, 6); decor(m, 'crate', 9, 6); decor(m, 'wheel', 6, 2);
      return m;
    case 'ranch':
      m = shop(id, 'Meadowlark Ranch', 12, 9, 'ranch', 4);
      decor(m, 'hay', 9, 5); decor(m, 'hay', 10, 5); decor(m, 'hay', 10, 6); decor(m, 'shelf', 6, 2, 2, 1);
      return m;
    case 'manor':
      m = room(id, "Mayor's Manor", 16, 11);
      m.fill(4, 3, 8, 5, T.Carpet);
      decor(m, 'desk', 7, 3, 2, 1); decor(m, 'bookcase', 2, 2, 2, 1); decor(m, 'bookcase', 12, 2, 2, 1);
      m.add('furn', 13, 7, { data: { item: 'piano', display: true }, w: 2 }); decor(m, 'portrait', 7, 1, 2, 1, false);
      decor(m, 'plant', 1, 8); decor(m, 'plant', 14, 8);
      m.spot('in', 8, 5); m.spot('in2', 10, 5);
      return m;
    case 'home_ellis': case 'home_wren': case 'home_rowan': case 'home_goldie': case 'home_hob': {
      const names: Record<string, string> = { home_ellis: "Ellis's Cottage", home_wren: "Wren's Family Home", home_rowan: "Rowan's House", home_goldie: "Goldie's Hut", home_hob: "Hob's Cabin" };
      m = room(id, names[id], 10, 8);
      decor(m, 'bed2', 1, 2, 1, 2); decor(m, 'cafetable', 6, 3); decor(m, 'shelf', 7, 2, 2, 1);
      if (id === 'home_ellis') decor(m, 'easel', 3, 2);
      if (id === 'home_wren') decor(m, 'toys', 3, 3, 1, 1, false);
      if (id === 'home_hob') decor(m, 'furnace', 3, 2, 1, 1, true, { light: true });
      if (id === 'home_goldie') decor(m, 'anchor', 3, 2);
      m.spot('in', 5, 4); m.spot('in2', 4, 5); m.spot('in3', 7, 5);
      return m;
    }
    case 'school': {
      m = room(id, 'Driftwood Schoolhouse', 14, 10);
      decor(m, 'chalkboard', 4, 1, 6, 1, false);
      decor(m, 'desk', 6, 4, 2, 1);
      for (const x of [3, 6, 9]) decor(m, 'schooldesk', x, 7);
      decor(m, 'bookcase', 11, 2, 2, 1); decor(m, 'plant', 1, 2); decor(m, 'globe', 2, 4);
      m.spot('teacher', 7, 3); m.spot('desk1', 3, 6); m.spot('desk2', 6, 6); m.spot('desk3', 9, 6); m.spot('desk4', 11, 5); m.spot('desk5', 12, 7);
      m.add('sign', 12, 6, { data: { text: "TODAY'S LESSON (in chalk):\n\"Crops THRIVE in their favourite season.\nTurnips: Spring. Pumpkins: Autumn. Cabbages: Winter.\nHomework: be kind to a beetle.\"" } });
      return m;
    }
    case 'grotto':
      m = room(id, 'Hidden Grotto', 14, 10, T.MineFloor, T.MineWall);
      m.area = 'mine';
      m.fill(1, 2, 3, 3, T.Water);
      m.add('chest', 7, 3, { data: { id: 'grotto', loot: [['glowmelon_seed', 5], ['gold', 5], ['old_coin', 1]] } });
      decor(m, 'crystal', 11, 3, 1, 1, true, { light: true }); decor(m, 'crystal', 2, 7, 1, 1, true, { light: true });
      sign(m, 9, 6, 'Scratched into the wall: "Dunmore was here. The glowing seeds grow in ANY season. Tell nobody. Except you. You can know."');
      return m;
    case 'museum': {
      m = room(id, 'Driftwood Hollow Museum', 18, 11);
      m.fill(1, 2, 16, 8, T.Stone);
      m.fill(5, 7, 8, 2, T.Carpet);
      m.area = 'interior';
      for (let i = 0; i < 16; i++) m.add('pedestal', 2 + (i % 8) * 2, i < 8 ? 3 : 5, { data: { i } });
      m.add('lectern', 12, 8, { data: {} });
      decor(m, 'plant', 1, 8); decor(m, 'plant', 16, 8);
      m.add('sign', 6, 8, { data: { text: 'DRIFTWOOD HOLLOW MUSEUM\nFounded by Mayor Bramble (with Founder Greeb in spirit).\nDonate artifacts and minerals at the lectern.\nPlease do not lick the exhibits. Yes, Wren, that means you.' } });
      return m;
    }
    case 'lighthouse': {
      m = room(id, 'The Lighthouse', 10, 9, T.Stone);
      decor(m, 'stairs', 7, 2, 2, 2); decor(m, 'bed2', 1, 2, 1, 2); decor(m, 'cafetable', 4, 3); decor(m, 'anchor', 3, 2);
      m.add('lightlamp', 5, 2, { data: {} });
      m.spot('in', 4, 5); m.spot('lamp', 6, 3);
      return m;
    }
    case 'wizard': {
      m = room(id, "Mortimer's Tower", 10, 9, T.Carpet);
      decor(m, 'bookcase', 1, 2, 2, 1); decor(m, 'bookcase', 7, 2, 2, 1); decor(m, 'cauldron', 4, 3, 1, 1, true, { light: true }); decor(m, 'crystalball', 6, 4, 1, 1, true, { light: true });
      decor(m, 'stairs', 3, 2, 1, 1);
      m.spot('in', 5, 5);
      return m;
    }
    case 'greenhouse': {
      m = room(id, 'Greenhouse', 16, 12, T.Stone);
      m.area = 'home'; m.farmable = true; m.meta.greenhouse = true;
      m.fill(2, 3, 12, 7, T.Tilled);
      for (let x = 2; x < 14; x++) m.set(x, 6, T.Stone);
      decor(m, 'plant', 1, 2); decor(m, 'plant', 14, 2); decor(m, 'barrel', 1, 10);
      m.add('sign', 14, 10, { data: { text: "DUNMORE'S GREENHOUSE\nAnything grows in here, any time of year. Nothing withers.\nNo thriving bonus, though. Plants still like a proper season." } });
      return m;
    }
    case 'library': {
      m = room(id, 'Driftwood Library', 14, 10);
      m.fill(1, 2, 12, 7, T.Carpet);
      for (let i = 0; i < 6; i++) decor(m, 'libshelf', 1 + i * 2, 2, 2, 1, true, { book: i });
      decor(m, 'cafetable', 5, 5); decor(m, 'cafetable', 8, 5); decor(m, 'plant', 12, 7); decor(m, 'plant', 1, 7);
      m.add('sign', 11, 6, { data: { text: 'DRIFTWOOD LIBRARY\nBuilt by the whole town. Read anything you like.\nStory hour with Hazel: Saturdays, 10am.\nPlease do not read aloud to the goose.' } });
      m.spot('reader', 6, 4); m.spot('kid1', 5, 6); m.spot('kid2', 8, 6);
      return m;
    }
    case 'cellar': {
      m = room(id, 'Cellar', 14, 9, T.Stone);
      m.area = 'home';
      decor(m, 'barrel', 1, 2); decor(m, 'barrel', 12, 2); decor(m, 'crate', 12, 6);
      if (s.mushcaveLvl) { m.set(12, 4, T.Path); m.warp(12, 4, 'mushcave', -1, -1, 3); DOORS.mushcave = { map: 'cellar', x: 11, y: 4 }; m.add('stairs', 12, 3, { data: {} }); }
      m.add('sign', 2, 6, { data: { text: 'THE CELLAR\nCool, dark and perfect for ageing.\nPlace casks here, then fill them with wine, ale, juice, jam or cheese.\nEvery 7 days they gain a quality star.' } });
      return m;
    }
    case 'mushcave': {
      DOORS.mushcave = { map: 'cellar', x: 11, y: 4 };
      m = room(id, 'Mushroom Cave', 12, 9, T.MineFloor, T.MineWall);
      m.area = 'mine'; m.kind = 'normal';
      m.add('sign', 2, 6, { data: { text: 'THE MUSHROOM CAVE\nDark, damp and smelling wonderfully of earth.\nPlace mushroom logs here (craft them with K). They sprout every 2 days.' } });
      return m;
    }
    case 'house': return buildHouse(s);
    case 'coop': return buildAnimalHouse('coop', s);
    case 'barn': return buildAnimalHouse('barn', s);
  }
  return null;
}

export function buildHouse(s: any): GameMap {
  const lvl = s.houseLvl;
  const [w, h] = lvl === 0 ? [11, 9] : lvl === 1 ? [15, 11] : [21, 13];
  const m = room('house', lvl === 0 ? 'Your Cabin' : 'Your Farmhouse', w, h);
  m.area = 'home';
  m.add('bed', 2, 2, { w: lvl >= 1 ? 2 : 1, h: 2 });
  decor(m, 'window', 5, 1, 2, 1, false);
  decor(m, 'calendar', 4, 1, 1, 1, false);
  decor(m, 'mirror', lvl === 0 ? 7 : 9, 1, 1, 1, false);
  if (!s.flags.gotTools) m.add('chest', w - 3, 5, { data: { id: 'toolbox', loot: [] } });
  // nursery: a crib for babies, spots for older children
  m.spot('child0', Math.floor(w / 2) + 1, h - 4); m.spot('child1', Math.floor(w / 2) + 3, h - 4);
  const babies = (s.children || []).filter((c: any) => c.stage === 'baby');
  babies.forEach((_: any, i: number) => decor(m, 'crib', w - 4 - i * 2, h - 3));
  if (lvl === 0) decor(m, 'stove', w - 3, 2);
  if (lvl >= 1) { decor(m, 'stove', w - 5, 2); decor(m, 'counter', w - 4, 2, 2, 1); decor(m, 'window', w - 8, 1, 2, 1, false); }
  if (lvl >= 2) { m.fill(2, h - 6, 6, 4, T.Carpet); decor(m, 'window', 10, 1, 2, 1, false); }
  m.spot('spouse', Math.floor(w / 2) - 2, 4);
  if (s.cellarLvl) {
    const cx = w - 2, cy = h - 3;
    decor(m, 'stairs', cx, cy, 1, 1, false);
    m.warp(cx, cy, 'cellar', -1, -1, 0);
    DOORS.cellar = { map: 'house', x: cx - 1, y: cy };
  }
  m.spot('bed', lvl >= 1 ? 4 : 3, 3);
  for (const f of s.furniture as { id: string; x: number; y: number }[]) {
    const d = ITEMS[f.id]?.furn; if (!d) continue;
    if (m.free(f.x, f.y, d.w, d.h) || !d.solid) m.add('furn', f.x, f.y, { w: d.w, h: d.h, solid: d.solid, data: { item: f.id } });
  }
  return m;
}

// ======================= FESTIVALS & SEASONAL DECOR =======================

export function nearFree(m: GameMap, x: number, y: number, maxR = 4) {
  for (let r = 0; r <= maxR; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const nx = x + dx, ny = y + dy;
    if (m.free(nx, ny) && !m.warpAt(nx, ny)) return { x: nx, y: ny };
  }
  return null;
}
function put(m: GameMap, d: string, x: number, y: number, solid = true, light = false) {
  const p = nearFree(m, x, y, 2); if (p) decor(m, d, p.x, p.y, 1, 1, solid, light ? { light: true } : {});
}

/** Decorations that appear in town in the run-up to big holidays. */
export function seasonalDecor(m: GameMap, s: any) {
  if (m.id !== 'town') return;
  if (s.season === 3 && s.day >= 15) {
    put(m, 'xmastree', 40, 25, true, true);
    put(m, 'gifts', 39, 26, true); put(m, 'gifts', 41, 26, true);
    for (const [x, y] of [[32, 21], [48, 21], [32, 37], [48, 37]]) put(m, 'lanternpost', x, y, true, true);
  }
  if (s.season === 2 && s.day >= 21) {
    for (const [x, y] of [[33, 22], [47, 22], [33, 37], [47, 37], [29, 18], [52, 18], [38, 20], [42, 20]]) put(m, 'pumpkin', x, y, true, true);
  }
  if (s.season === 0 && s.day >= 10 && s.day <= 14) {
    for (const [x, y] of [[33, 22], [47, 22], [33, 37], [47, 37]]) put(m, 'bigegg', x, y, true);
  }
}

export function decorateFestival(m: GameMap, f: any) {
  const c = f.center;
  const bunt = (y: number) => { for (let x = c.x - 9; x <= c.x + 9; x += 2) if (m.free(x, y)) decor(m, 'bunting', x, y, 1, 1, false, { fest: f.id }); };
  const ring = (d: string, r: number, n: number, light = false) => { for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; put(m, d, Math.round(c.x + Math.cos(a) * r), Math.round(c.y + Math.sin(a) * r * 0.8), true, light); } };
  if (String(f.id).startsWith('nightmarket')) {
    ['nm_creature', 'nm_merfolk', 'nm_mystery'].forEach((shop, i) => { const p = nearFree(m, c.x - 6 + i * 6, c.y - 3, 3); if (p && m.free(p.x, p.y, 2, 1)) m.add('nmstall', p.x, p.y, { w: 2, h: 1, data: { shop, v: i } }); });
    ring('lanternpost', 8, 8, true);
  }
  switch (f.id) {
    case 'easter': bunt(c.y - 7); ring('bigegg', 7, 6); break;
    case 'midsummer': put(m, 'bonfire', c.x, c.y, true, true); ring('lanternpost', 6, 8, true); break;
    case 'derby': bunt(c.y - 4); put(m, 'banner', c.x, c.y - 3); put(m, 'crate', c.x - 2, c.y - 3); put(m, 'barrel', c.x + 2, c.y - 3); break;
    case 'harvest': bunt(c.y - 7); m.add('decor', c.x - 1, c.y - 3, { w: 3, h: 1, data: { d: 'judgetable' } }); ring('pumpkin', 7, 6); put(m, 'hay', c.x - 5, c.y - 3); put(m, 'hay', c.x + 5, c.y - 3); break;
    case 'halloween': ring('pumpkin', 6, 10, true); put(m, 'scarecrowdecor', c.x - 7, c.y - 4); put(m, 'scarecrowdecor', c.x + 7, c.y - 4); break;
    case 'christmas': bunt(c.y - 7); ring('lanternpost', 7, 6, true); ring('gifts', 2, 4); break;
    case 'nye': bunt(c.y - 7); ring('lanternpost', 6, 8, true); break;
  }
  // gathering spots for villagers, around the centre
  const host = nearFree(m, c.x, c.y + 2, 3) || c;
  m.spot('fest_host', host.x, host.y);
  const taken = new Set([`${host.x},${host.y}`]);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2, r = 3 + (i % 3);
    const p = nearFree(m, Math.round(c.x + Math.cos(a) * r), Math.round(c.y + Math.sin(a) * r * 0.8), 3);
    if (p && !taken.has(`${p.x},${p.y}`)) { taken.add(`${p.x},${p.y}`); m.spot('fest_' + i, p.x, p.y); }
    else m.spot('fest_' + i, host.x, host.y);
  }
}

/** Town projects, the market stall, the election ballot box and other things that change the outdoor maps. */
export function townExtras(m: GameMap, s: any) {
  const done = (id: string) => s.town?.done?.[id] !== undefined && ((s.year - 1) * 112 + s.season * 28 + s.day) >= s.town.done[id];
  const dow = (s.day - 1) % 7;
  if (m.id === 'town') {
    m.add('projectboard', 36, 22, { w: 2, h: 1, data: {} });
    m.spot('soapbox', 43, 24);
    if (done('bandstand')) {
      for (let yy = 32; yy <= 34; yy++) for (let xx = 44; xx <= 47; xx++) { const o = m.objAt(xx, yy); if (o && o.kind !== 'building') m.remove(o); }
      m.add('decor', 44, 32, { w: 4, h: 2, data: { d: 'bandstand', light: true } });
      m.spot('bandstand', 45, 34); m.spot('bandstand2', 46, 34); m.spot('band_crowd1', 44, 36); m.spot('band_crowd2', 47, 36);
    }
    if (done('library')) {
      const old = m.objs.find((o) => o.kind === 'building' && o.x === 47 && o.y === 50);
      if (old) m.remove(old);
      building(m, 47, 50, 6, 4, 'library', 'library');
    }
    if (dow === 5) { const p = nearFree(m, 34, 34, 3); if (p && m.free(p.x, p.y, 2, 1)) m.add('stall', p.x, p.y, { w: 2, h: 1, data: {} }); }
    if (s.season === 2 && s.day >= 8 && s.day <= 20) { const p = nearFree(m, 42, 24, 3); if (p) m.add('ballot', p.x, p.y, { data: {} }); }
    // Briar's farm across the river (east of the bridge)
    for (let yy = 20; yy <= 28; yy++) for (let xx = 74; xx <= 79; xx++) { const o = m.objAt(xx, yy); if (o && o.kind !== 'building') m.remove(o); if (m.get(xx, yy) === T.Water) m.set(xx, yy, T.Grass); }
    m.add('briarplot', 75, 21, { w: 4, h: 3, solid: false, data: {} });
    sign(m, 74, 25, "BRIAR'S FARM\nKeep off the turnips. Especially you, geese.");
    m.spot('briar', 76, 25); m.spot('briar2', 46, 27);
    m.spot('fennick', 36, 27); m.spot('hobgarden', 44, 22);
    const free = (w: number, h: number, x0: number, y0: number) => { for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = x0 + dx, y = y0 + dy; if (m.free(x, y, w, h + 1) && !m.warpAt(x, y)) return { x, y }; } return null; };
    if (s.life?.movedIn) { const hp = free(5, 3, 56, 40); if (hp) { building(m, hp.x, hp.y, 5, 3, 'cottage3', undefined, { locked: true }); m.spot('marlowe1', hp.x + 1, hp.y + 4); m.spot('marlowe2', hp.x + 3, hp.y + 4); m.spot('marlowe3', hp.x + 5, hp.y + 4); } }
    const fete = s.life?.fete; if (fete && !fete.done && fete.year === s.year && fete.season === s.season && fete.day === s.day) {
      decorateFestival(m, { id: 'fete', center: { x: 40, y: 29 } });
      fete.games.forEach((k: string, i: number) => { const p = free(2, 1, 32 + i * 7, 33); if (p) m.add('fetegame', p.x, p.y, { w: 2, h: 1, data: { game: k, v: i } }); });
    }
    const cou = free(1, 1, 44, 21); if (cou) m.add('council', cou.x, cou.y, { data: {} });
    if (s.life?.trade >= 2 && dow === 5) { const ms = free(2, 1, 30, 30); if (ms) m.add('nmstall', ms.x, ms.y, { w: 2, h: 1, data: { shop: 'merfolk', v: 1 } }); }
    const cin = free(2, 1, 52, 25); if (cin) m.add('cinema', cin.x, cin.y, { w: 2, h: 1, data: {} });
    const ns = free(1, 1, 37, 25); if (ns) m.add('newsstand', ns.x, ns.y, { data: {} });
    if (done('guesthouse')) { const gh = free(5, 3, 28, 44); if (gh) building(m, gh.x, gh.y, 5, 3, 'cottage2', undefined, { guesthouse: true }); }
  }
  if (m.id === 'station') { const p = nearFree(m, 22, 6, 4); if (p) m.add('showboard', p.x, p.y, { data: {} }); }
  if (m.id === 'mountain') {
    let spot: { x: number; y: number } | null = null;
    for (let y = 10; y < m.h - 6 && !spot; y++) for (let x = 6; x < m.w - 8 && !spot; x++) if (m.free(x, y, 5, 3) && [0, 1, 2].every((dy) => [0, 1, 2, 3, 4].every((dx) => GRASSY.has(m.get(x + dx, y + dy))))) spot = { x, y };
    if (spot) {
      for (let k = 0; k < 6; k++) m.add('fossildig', spot.x + (k % 3) * 2, spot.y + Math.floor(k / 3) * 2, { solid: false, data: { dug: false } });
      if (m.free(spot.x + 5, spot.y)) sign(m, spot.x + 5, spot.y, 'FOSSIL SITE\nDig carefully with your hoe. One dig per spot per day.\nBring bones to Old Mortimer in the forest tower. — The Museum');
      m.spot('fossils', spot.x + 1, spot.y + 1);
    }
  }
  if (m.id === 'beach') {
    if (done('pier')) {
      for (let y = 21; y <= 37; y++) for (const x of [17, 18]) { const o = m.objAt(x, y); if (o) m.remove(o); m.set(x, y, T.Dock); }
      m.spot('pier_end', 18, 35); m.meta.pier = { x0: 17, x1: 18, y0: 27 };
    } else {
      for (const [x, y] of [[17, 27], [18, 29], [17, 31], [18, 33]]) if (m.get(x, y) !== T.Sand) m.add('decor', x, y, { solid: false, data: { d: 'pierpost' } });
      if (m.free(17, 24)) sign(m, 17, 24, "The Old Pier. Washed away in the great storm of '62.\nA notice from the Mayor: \"Rebuild it! Donate at the Town Projects board in the square.\"");
    }
  }
}

/** Fixed spot for the merchant's cart (Fridays only). */
export function addMerchantCart(m: GameMap) { if (m.free(7, 6, 2, 1)) decor(m, 'merchantcart', 7, 6, 2, 1); }

export function buildAnimalHouse(kind: 'coop' | 'barn', s: any): GameMap {
  const lvl = kind === 'coop' ? s.coopLvl : s.barnLvl;
  const w = kind === 'coop' ? 16 : 18, h = kind === 'coop' ? 9 : 11;
  const m = room(kind, kind === 'coop' ? 'Chicken Coop' : 'Barn', w, h);
  m.area = 'home';
  const animals = s.animals.filter((a: any) => a.home === kind);
  const fed = animals.filter((a: any) => a.fed).length;
  const cap = 4 * Math.max(1, lvl);
  for (let i = 0; i < cap; i++) m.add('trough', 2 + i, 2, { data: { i, hay: i < fed } });
  decor(m, 'hay', w - 2, 2); decor(m, 'hay', w - 2, 3);
  if (kind === 'coop') decor(m, 'nestbox', 1, 4, 1, 2);
  const r = new RNG(s.day * 31 + s.season * 7 + (kind === 'coop' ? 1 : 2));
  for (const a of animals) {
    if (a.produce && (a.type === 'chicken' || a.type === 'duck' || a.type === 'rabbit')) {
      for (let t = 0; t < 40; t++) {
        const x = r.int(2, w - 3), y = r.int(4, h - 3);
        if (m.free(x, y)) { m.add('forage', x, y, { solid: false, data: { item: a.produce, animal: a.id } }); break; }
      }
    }
  }
  return m;
}

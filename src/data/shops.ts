import { CROPS, ITEMS } from './items';

export type Entry =
  | { kind: 'item'; id: string; price: number }
  | { kind: 'upgrade'; tool: string }
  | { kind: 'build'; what: 'coop' | 'barn' | 'pond' | 'house' | 'greenhouse' | 'minecart' | 'cellar' | 'mushcave' }
  | { kind: 'animal'; type: string }
  | { kind: 'pet'; type: 'cat' | 'dog' }
  | { kind: 'unique'; id: 'boat' | 'divegear' | 'backpack' | 'beekit' | 'farmhand' | 'sub' | 'sanctuary' | 'horse' | 'hull' | 'land_vineyard' | 'land_marsh' | 'land_meadow'; price: number }
  /** Bertram builds an item for you from your materials plus a fee. */
  | { kind: 'make'; id: string; gold: number; mats: [string, number][]; needFlag?: string };

export interface ShopDef { name: string; keeper: string; open: number; close: number; stock: (s: any) => Entry[]; greet: string; }

const item = (id: string, price = ITEMS[id].buy): Entry => ({ kind: 'item', id, price });

export const ANIMALS: Record<string, { name: string; price: number; home: 'coop' | 'barn'; lvl: number; produce: string; tool?: string; every: number }> = {
  chicken: { name: 'Chicken', price: 800, home: 'coop', lvl: 1, produce: 'egg', every: 1 },
  duck: { name: 'Duck', price: 1200, home: 'coop', lvl: 2, produce: 'duck_egg', every: 2 },
  rabbit: { name: 'Rabbit', price: 4000, home: 'coop', lvl: 3, produce: 'fluff', every: 3 },
  cow: { name: 'Cow', price: 1500, home: 'barn', lvl: 1, produce: 'milk', tool: 'pail', every: 1 },
  goat: { name: 'Goat', price: 2500, home: 'barn', lvl: 2, produce: 'goat_milk', tool: 'pail', every: 2 },
  sheep: { name: 'Sheep', price: 4000, home: 'barn', lvl: 3, produce: 'wool', tool: 'shears', every: 3 },
};

export const BUILDS: Record<string, { name: string; levels: { gold: number; mats: [string, number][]; desc: string }[] }> = {
  coop: { name: 'Chicken Coop', levels: [
    { gold: 1000, mats: [['wood', 50], ['stone', 20]], desc: 'Repair the old coop. Houses 4 birds. Chickens.' },
    { gold: 4000, mats: [['wood', 150], ['stone', 80]], desc: 'Big Coop: 8 animals. Unlocks ducks.' },
    { gold: 9000, mats: [['hardwood', 40], ['wood', 200]], desc: 'Deluxe Coop: 12 animals. Unlocks rabbits.' },
  ] },
  barn: { name: 'Barn', levels: [
    { gold: 1500, mats: [['wood', 80], ['stone', 40]], desc: 'Repair the old barn. Houses 4 animals. Cows.' },
    { gold: 6000, mats: [['wood', 200], ['stone', 120]], desc: 'Big Barn: 8 animals. Unlocks goats.' },
    { gold: 12000, mats: [['hardwood', 60], ['wood', 250]], desc: 'Deluxe Barn: 12 animals. Unlocks sheep.' },
  ] },
  pond: { name: 'Fish Pond', levels: [
    { gold: 800, mats: [['stone', 60]], desc: 'Restore the fish pond. Holds 5 fish that produce roe.' },
    { gold: 3000, mats: [['stone', 150], ['wood', 50]], desc: 'Expanded pond: holds 10 fish.' },
  ] },
  greenhouse: { name: 'Greenhouse', levels: [
    { gold: 12000, mats: [['wood', 250], ['iron', 10], ['quartz', 5]], desc: "Restore Dunmore's greenhouse: grow any crop in any season (no thriving bonus, but nothing ever withers)." },
  ] },
  minecart: { name: 'Mine Cart Line', levels: [
    { gold: 4000, mats: [['hardwood', 30], ['iron', 10]], desc: 'Repair the old mine carts. Ride between your farm, the town, the beach and the mines in a flash.' },
  ] },
  cellar: { name: 'Cellar', levels: [
    { gold: 10000, mats: [['hardwood', 60], ['stone', 120]], desc: 'Dig a cellar under the farmhouse. Casks down there age wine, ale and cheese into better quality.' },
  ] },
  mushcave: { name: 'Mushroom Cave', levels: [
    { gold: 6000, mats: [['hardwood', 40], ['stone', 100]], desc: 'Dig a dark, damp cave off your cellar. Mushroom logs placed there sprout mushrooms every 2 days. (Needs a cellar.)' },
  ] },
  house: { name: 'Farmhouse', levels: [
    { gold: 0, mats: [], desc: '' },
    { gold: 5000, mats: [['wood', 300]], desc: 'Add a kitchen and more room. Needed before marriage.' },
    { gold: 15000, mats: [['hardwood', 100], ['wood', 200]], desc: 'A grand farmhouse with plenty of space.' },
  ] },
};

export const TOOL_UPGRADES = [
  { name: 'Copper', ore: 'copper', gold: 500 },
  { name: 'Iron', ore: 'iron', gold: 2000 },
  { name: 'Gold', ore: 'gold', gold: 5000 },
];

export const SHOPS: Record<string, ShopDef> = {
  store: {
    name: 'Larkspur Provisions', keeper: 'pippa', open: 510, close: 1050, greet: "Welcome in! What'll it be?",
    stock: (s) => {
      const sub = s.life?.laws?.includes('seeds') ? 0.9 : 1; // the council's seed subsidy
      const seeds = Object.values(CROPS).filter((c) => c.seasons.includes(s.season) && ITEMS[c.seed].buy > 0).map((c) => item(c.seed, Math.round(ITEMS[c.seed].buy * sub)));
      const e: Entry[] = [...seeds, item('bread'), item('hay', 60), item('bouquet'), item('net')];
      for (const t of ['cherry', 'peach', 'apple', 'orange']) e.push(item(`${t}_sapling`));
      if (s.season === 0 && s.day >= 7 && s.day <= 14) e.push(item('chocolates'));
      if (s.greenhouseLvl) for (const x of ['pineapple', 'vanilla', 'edelweiss', 'cloudberry']) e.push(item(x + '_seed'));
      e.push(item('radio'), item('lime'), item(['flower_arch', 'paper_lantern', 'pumpkin_lantern', 'snowman'][s.season]), item('library_lamp'));
      if (s.invSize < 36) e.push({ kind: 'unique', id: 'backpack', price: 2000 });
      return e;
    },
  },
  cafe: {
    name: 'The Kettle & Crumb', keeper: 'clem', open: 450, close: 1260, greet: "What can I get you, love?",
    stock: () => [item('coffee'), item('bread'), item('pancakes'), item('berry_tart'), item('fish_stew'), item('pumpkin_soup'), item('mystery_pie')],
  },
  forge: {
    name: 'Ember Forge', keeper: 'rowan', open: 540, close: 960, greet: 'Need something forged?',
    stock: () => [{ kind: 'upgrade', tool: 'pick' }, { kind: 'upgrade', tool: 'axe' }, { kind: 'upgrade', tool: 'hoe' }, { kind: 'upgrade', tool: 'can' }, { kind: 'upgrade', tool: 'rod' }, { kind: 'upgrade', tool: 'sword' }, item('spade'), item('copper'), item('iron'), item('gold'), { kind: 'item', id: 'coal', price: 150 }],
  },
  carpenter: {
    name: 'Oakhart Builds', keeper: 'bertram', open: 540, close: 1050, greet: 'Building something?',
    stock: () => [{ kind: 'build', what: 'coop' }, { kind: 'build', what: 'barn' }, { kind: 'build', what: 'pond' }, { kind: 'build', what: 'house' }, { kind: 'build', what: 'greenhouse' }, { kind: 'build', what: 'minecart' }, { kind: 'build', what: 'cellar' }, { kind: 'build', what: 'mushcave' }, { kind: 'unique', id: 'farmhand', price: 300 },
      { kind: 'make', id: 'balloon', gold: 10000, mats: [['cloth', 5], ['gold', 10], ['wood', 100]] },
      { kind: 'make', id: 'weather_station', gold: 3000, mats: [['iron', 5], ['quartz', 3], ['wood', 50]] },
      { kind: 'unique', id: 'sanctuary', price: 8000 }, item('jukebox'),
      { kind: 'unique', id: 'land_vineyard', price: 15000 }, { kind: 'unique', id: 'land_marsh', price: 12000 }, { kind: 'unique', id: 'land_meadow', price: 10000 },
      { kind: 'make', id: 'beehive', gold: 1500, mats: [['wood', 60], ['hardwood', 10], ['sap', 20]], needFlag: 'beekeeping' }, item('wood'), item('stone'),
      ...['chair', 'table', 'rug', 'lamp', 'plant', 'bookshelf', 'painting', 'sofa', 'fireplace', 'aquarium', 'piano', 'telescope'].map((f) => item(f))],
  },
  ranch: {
    name: 'Meadowlark Ranch', keeper: 'farley', open: 540, close: 960, greet: 'Lookin\' for animals?',
    stock: () => [item('hay'), ...Object.keys(ANIMALS).map((t) => ({ kind: 'animal', type: t }) as Entry), { kind: 'pet', type: 'cat' }, { kind: 'pet', type: 'dog' }, item('pail'), item('shears'), { kind: 'unique', id: 'beekit', price: 3000 }, { kind: 'unique', id: 'horse', price: 5000 }],
  },
  boatshop: {
    name: 'Barnacle Bait & Boats', keeper: 'silas', open: 540, close: 1020, greet: 'Arr! Ready for the sea?',
    stock: () => [{ kind: 'unique', id: 'boat', price: 5000 }, { kind: 'unique', id: 'divegear', price: 2500 }, item('bait'), item('spinner'), item('trap_bobber'), item('locket'), { kind: 'unique', id: 'sub', price: 25000 }, { kind: 'unique', id: 'hull', price: 15000 }],
  },
  merchant: {
    name: "Fennick's Travelling Cart", keeper: 'fennick', open: 540, close: 1020, greet: 'Rare goods from far-off places! Only on Fridays!',
    stock: (s) => {
      // a different selection each week
      const wk = Math.floor(((s.year - 1) * 112 + s.season * 28 + s.day) / 7) + s.seed;
      const pool = ['glowmelon_seed', 'cherry_sapling', 'peach_sapling', 'apple_sapling', 'orange_sapling', 'telescope', 'aquarium', 'piano', 'mystery_relic', 'stardust', 'rainbow_shell', 'fire_quartz', 'emerald', 'spinner', 'pumpkin_seed', 'melon_seed', 'cabbage_seed', 'strawberry_seed', 'cranberry_seed', 'truffle_oil'];
      const picks: Entry[] = [];
      for (let i = 0; picks.length < 7 && i < 40; i++) {
        const id = pool[(wk * 31 + i * 17) % pool.length];
        if (!ITEMS[id] || picks.some((p) => p.kind === 'item' && p.id === id)) continue;
        const base = ITEMS[id].buy || ITEMS[id].sell * 3 || 500;
        picks.push({ kind: 'item', id, price: Math.round(base * (1.2 + ((wk + i) % 5) * 0.1)) });
      }
      return picks;
    },
  },
  gallery: {
    name: "Ellis's Gallery", keeper: 'ellis', open: 600, close: 1080, greet: 'Welcome to the gallery! Everything is for sale except my dignity.',
    stock: () => [item('painting', 350), { kind: 'item', id: 'child_painting', price: 900 }, item('lighthouse_model', 2400), item('museum_bust', 3000)],
  },
  fennick: {
    name: "Fennick's Corner Shop", keeper: 'fennick', open: 540, close: 1020, greet: 'Settled down at last! Same rare goods, every day.',
    stock: (s) => SHOPS.merchant.stock(s),
  },
  merfolk: {
    name: 'Merfolk Trading Post', keeper: 'silas', open: 540, close: 1020, greet: 'Glub! Fine goods from the deep.',
    stock: () => [{ kind: 'item', id: 'sea_glass', price: 300 }, { kind: 'item', id: 'kelp_noodles', price: 350 }, { kind: 'item', id: 'coral', price: 200 }, { kind: 'item', id: 'pearl', price: 4000 }, { kind: 'item', id: 'rainbow_shell', price: 900 }],
  },
  nm_creature: {
    name: 'The Creature Stall', keeper: 'isolde', open: 0, close: 2400, greet: '*A Mossling in a tiny apron squeaks a welcome.*',
    stock: (s) => [{ kind: 'item', id: 'stardust', price: 1200 }, { kind: 'item', id: 'glowmelon_seed', price: 1500 }, { kind: 'item', id: 'starfruit_vine_seed', price: 900 }, { kind: 'item', id: 'moonlit_lantern', price: 1800 }, ...(s.flags?.nmq?.nm_creature ? [{ kind: 'item', id: 'lumi_lamp', price: 3000 } as Entry] : [])],
  },
  nm_merfolk: {
    name: 'The Moonlit Merfolk', keeper: 'isolde', open: 0, close: 2400, greet: '*A merfolk trader waves from a tide pool.*',
    stock: (s) => [...(s.flags?.nmq?.nm_merfolk ? [{ kind: 'item', id: 'abyss_pearl', price: 9000 } as Entry] : []), { kind: 'item', id: 'sea_glass', price: 280 }, { kind: 'item', id: 'kelp_noodles', price: 320 }, { kind: 'item', id: 'moon_pearl', price: 6000 }, { kind: 'item', id: 'kingdom_pearl', price: 7000 }],
  },
  nm_mystery: {
    name: 'The Mystery Stall', keeper: 'isolde', open: 0, close: 2400, greet: '*A hooded figure. It might be Mortimer. It is definitely Mortimer.*',
    stock: (s) => { const pool = ['mystery_relic', 'fire_quartz', 'emerald', 'prismatic_shard', 'treasure_map', 'rainbow_shell', 'saffron_seed', 'rice_seed', 'obsidian']; const k = s.season * 7 + s.year; return [...(s.flags?.nmq?.nm_mystery ? [{ kind: 'item', id: 'prismatic_shard', price: 6000 } as Entry] : []), ...[0, 1, 2, 3].map((i) => ({ kind: 'item', id: pool[(k + i * 3) % pool.length], price: [800, 600, 900, 6000, 1500, 900, 400, 300, 200][(k + i * 3) % pool.length] }) as Entry)]; },
  },
  clinic: {
    name: 'Vale Clinic & Herbs', keeper: 'juniper', open: 540, close: 900, greet: 'Feeling alright?',
    stock: () => [item('tonic'), item('health_tonic')],
  },
};

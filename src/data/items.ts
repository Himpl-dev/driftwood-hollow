export type Cat = 'tool' | 'seed' | 'crop' | 'resource' | 'fish' | 'forage' | 'animal' | 'food' | 'furniture' | 'special' | 'junk' | 'craft' | 'artifact';

export interface ItemDef {
  id: string; name: string; cat: Cat; buy: number; sell: number;
  icon: string; c: string; c2?: string;
  energy?: number; hp?: number; crop?: string; tool?: string; place?: string;
  furn?: { w: number; h: number; solid: boolean; light?: boolean };
  desc?: string;
}

export const ITEMS: Record<string, ItemDef> = {};
function it(id: string, name: string, cat: Cat, buy: number, sell: number, icon: string, c: string, c2?: string, extra: Partial<ItemDef> = {}) {
  ITEMS[id] = { id, name, cat, buy, sell, icon, c, c2, ...extra };
}

// ---------- Tools ----------
it('hoe', 'Hoe', 'tool', 0, 0, 'hoe', '#8a8a8a', '#7a5230', { tool: 'hoe', desc: 'Tills soil for planting. Also digs up buried curiosities.' });
it('can', 'Watering Can', 'tool', 0, 0, 'can', '#5a8ac0', '#3a5a8a', { tool: 'can', desc: 'Waters crops. Refill at any water.' });
it('axe', 'Axe', 'tool', 0, 0, 'axe', '#8a8a8a', '#7a5230', { tool: 'axe', desc: 'Chops trees and stumps.' });
it('pick', 'Pickaxe', 'tool', 0, 0, 'pick', '#8a8a8a', '#7a5230', { tool: 'pick', desc: 'Breaks rocks and ore. Can un-till soil.' });
it('scythe', 'Scythe', 'tool', 0, 0, 'scythe', '#c0c0c8', '#7a5230', { tool: 'scythe', desc: 'Cuts weeds and harvests crops.' });
it('rod', 'Fishing Rod', 'tool', 0, 0, 'rod', '#a07040', '#e0e0e0', { tool: 'rod', desc: 'Cast into water. Hold to reel when a fish bites.' });
it('sword', 'Rusty Sword', 'tool', 0, 0, 'sword', '#b0b0b8', '#6a4a2a', { tool: 'sword', desc: "Old Hob's sword. Bonk things that bonk you." });
it('pail', 'Milk Pail', 'tool', 500, 0, 'pail', '#c0c0c8', '#8a8a90', { tool: 'pail', desc: 'For milking cows and goats.' });
it('shears', 'Shears', 'tool', 800, 0, 'shears', '#c0c0c8', '#c04040', { tool: 'shears', desc: 'For shearing sheep.' });

// ---------- Seeds & crops ----------
/**
 * Each crop grows in one or more seasons and THRIVES in its `best` season:
 * thriving crops grow faster and give bigger harvests. In its other seasons a crop
 * still grows but sometimes struggles (occasionally skips a day). Outside its seasons it withers.
 */
export interface CropDef { id: string; seed: string; name: string; seasons: number[]; best: number; days: number; regrow?: number; color: string; color2?: string; tall?: boolean; }
export const CROPS: Record<string, CropDef> = {};
function crop(id: string, name: string, seasons: number[], best: number, days: number, seedPrice: number, sell: number, icon: string, c: string, c2: string, regrow?: number, tall?: boolean) {
  CROPS[id] = { id, seed: id + '_seed', name, seasons, best, days, regrow, color: c, color2: c2, tall };
  const others = seasons.filter((s) => s !== best);
  it(id + '_seed', name + ' Seeds', 'seed', seedPrice, Math.floor(seedPrice / 2), 'seed', c, c2, {
    crop: id,
    desc: `Thrives in ${SEASONS[best]} ✨${others.length ? ` · also grows in ${others.map((s) => SEASONS[s]).join('/')}` : ''}. ${days} days.${regrow ? ` Regrows every ${regrow} days.` : ''}`,
  });
  it(id, name, 'crop', 0, sell, icon, c, c2, { energy: Math.round(sell / 4) });
}
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

//    id            name          seasons     best days seed sell icon      colours                  regrow tall
crop('turnip', 'Turnip', [0, 3], 0, 4, 20, 35, 'round', '#f0ecdc', '#b65bc2');
crop('potato', 'Potato', [0, 2], 0, 6, 50, 80, 'round', '#c8a060', '#8a6a3a');
crop('strawberry', 'Strawberry', [0], 0, 8, 100, 120, 'berry', '#e83a4a', '#3a9a3a', 4);
crop('carrot', 'Carrot', [0, 2], 2, 5, 35, 60, 'long', '#f08a2a', '#4aa040');
crop('sunbell', 'Sunbell', [0, 1], 1, 6, 30, 50, 'flower', '#ffd23a', '#e89a20');
crop('tomato', 'Tomato', [1], 1, 9, 50, 60, 'round', '#e8402a', '#3a8a2a', 3, true);
crop('corn', 'Corn', [1, 2], 1, 12, 150, 50, 'long', '#f2d04a', '#6aaa3a', 4, true);
crop('wheat', 'Wheat', [1, 2], 2, 4, 10, 25, 'wheat', '#e8c860', '#c0a040');
crop('pepper', 'Hot Pepper', [1], 1, 5, 40, 40, 'long', '#e83a2a', '#3a8a2a', 3);
crop('melon', 'Melon', [1], 1, 11, 80, 250, 'round', '#6ac04a', '#3a7a2a');
crop('blueberry', 'Blueberry', [1], 1, 10, 80, 50, 'berry', '#4a5ad0', '#2a3a8a', 4);
crop('pumpkin', 'Pumpkin', [2], 2, 12, 100, 320, 'round', '#f08a2a', '#7a5a2a');
crop('cranberry', 'Cranberry', [2, 3], 2, 7, 240, 75, 'berry', '#c0203a', '#6a1a2a', 5);
crop('eggplant', 'Eggplant', [1, 2], 2, 5, 20, 60, 'long', '#6a3a8a', '#3a7a3a', 5, true);
crop('moonpetal', 'Moonpetal', [2], 2, 8, 60, 140, 'flower', '#c8c8ff', '#8a8ae0');
crop('cabbage', 'Cabbage', [3, 0], 3, 9, 60, 170, 'leafy', '#9ad06a', '#5a9a3a');
crop('snowpea', 'Snow Pea', [3], 3, 6, 40, 70, 'long', '#9ae08a', '#e8f8f0', 3);
crop('frostroot', 'Frostroot', [3], 3, 8, 70, 150, 'long', '#bfe8ff', '#5a8ac0');
crop('glowmelon', 'Glowmelon', [0, 1, 2, 3], 3, 10, 0, 650, 'round', '#9affd8', '#3ac0a0');
ITEMS.glowmelon_seed.desc = 'Ancient seeds that hum faintly. Grows in any season, and glows brightest in Winter ✨.';
ITEMS.glowmelon_seed.buy = 0;

/** Crops that thrive in a given season (for the calendar's almanac). */
export function thrivingIn(season: number) { return Object.values(CROPS).filter((c) => c.best === season && c.id !== 'glowmelon'); }

// ---------- Resources ----------
it('wood', 'Wood', 'resource', 10, 2, 'log', '#a0703a', '#7a5028');
it('hardwood', 'Hardwood', 'resource', 0, 15, 'log', '#6a4020', '#4a2a10');
it('stone', 'Stone', 'resource', 10, 2, 'stone', '#9a9a9a', '#7a7a7a');
it('fiber', 'Fiber', 'resource', 0, 1, 'fiber', '#6aa040', '#4a7a2a');
it('sap', 'Sap', 'resource', 0, 2, 'drop', '#c08a3a', '#8a5a20');
it('coal', 'Coal', 'resource', 0, 15, 'ore', '#2a2a2a', '#4a4a4a');
it('copper', 'Copper Ore', 'resource', 75, 5, 'ore', '#d8783a', '#8a8a8a');
it('iron', 'Iron Ore', 'resource', 150, 10, 'ore', '#e8e8f0', '#8a8a8a');
it('gold', 'Gold Ore', 'resource', 400, 25, 'ore', '#ffd23a', '#8a8a8a');
it('quartz', 'Quartz', 'resource', 0, 25, 'gem', '#f0f0ff', '#c0c0e0');
it('amethyst', 'Amethyst', 'resource', 0, 100, 'gem', '#a04ae0', '#6a2aa0');
it('emerald', 'Emerald', 'resource', 0, 250, 'gem', '#2ad07a', '#1a8a4a');
it('fire_quartz', 'Fire Quartz', 'resource', 0, 100, 'gem', '#ff6a3a', '#ffd04a', { desc: 'Warm to the touch. Something deep below would love this.' });
it('clay', 'Clay', 'resource', 0, 20, 'stone', '#c08060', '#9a5a40');
it('hay', 'Hay', 'resource', 50, 0, 'hay', '#e8c860', '#c0a040', { desc: 'Animal feed. Use on a feeding trough.' });

// ---------- Fish ----------
export interface FishDef { id: string; where: string[]; seasons: number[]; from: number; to: number; diff: number; rain?: boolean; minRod?: number; weight: number; }
export const FISH: FishDef[] = [];
function fish(id: string, name: string, sell: number, c: string, c2: string, where: string[], seasons: number[], from: number, to: number, diff: number, weight = 10, rain?: boolean, minRod?: number) {
  it(id, name, 'fish', 0, sell, 'fish', c, c2, { energy: Math.round(sell / 3) });
  FISH.push({ id, where, seasons, from, to, diff, rain, minRod, weight });
}
const ALL = [0, 1, 2, 3];
fish('sardine', 'Sardine', 40, '#9ab0c8', '#5a7090', ['ocean'], ALL, 360, 1140, 25, 14);
fish('herring', 'Herring', 45, '#b8c8d8', '#6a8098', ['ocean'], [0, 3], 360, 1560, 25, 10);
fish('tuna', 'Tuna', 110, '#3a5a8a', '#c0c8d8', ['ocean'], [1, 3], 360, 1140, 55, 6);
fish('pufferfish', 'Pufferfish', 200, '#e8d070', '#a08a30', ['ocean'], [1], 720, 960, 70, 3);
fish('eel', 'Eel', 85, '#4a5a3a', '#2a3a2a', ['ocean'], [0, 2], 960, 1560, 60, 5, true);
fish('moon_jelly', 'Moon Jelly', 160, '#e0d0ff', '#a090e0', ['ocean'], ALL, 1200, 1560, 65, 3);
fish('snapper', 'Coral Snapper', 140, '#ff6a5a', '#ffd0a0', ['island'], ALL, 360, 1560, 50, 10);
fish('sunfish', 'Sunfish', 30, '#f0c040', '#5a9ad0', ['river', 'lake'], [0, 1], 360, 1140, 15, 14);
fish('carp', 'Carp', 30, '#a0904a', '#6a5a2a', ['lake', 'pond'], ALL, 360, 1560, 15, 14);
fish('bass', 'Largemouth Bass', 70, '#5a8a3a', '#d0e0a0', ['lake', 'river'], ALL, 360, 1140, 40, 8);
fish('trout', 'Rainbow Trout', 65, '#d07a8a', '#8ab0d0', ['river'], [1], 360, 1140, 40, 8);
fish('salmon', 'Salmon', 75, '#e88a6a', '#8a5a4a', ['river'], [2], 360, 1140, 45, 8);
fish('catfish', 'Catfish', 200, '#6a6a5a', '#3a3a30', ['river', 'pond'], [0, 2], 360, 1440, 70, 4, true);
fish('perch', 'Perch', 55, '#c0b040', '#5a6a3a', ['lake', 'river'], [3], 360, 1560, 35, 10);
fish('ghostfish', 'Ghostfish', 45, '#e8f0f8', '#a0b0c8', ['mine'], ALL, 360, 1560, 45, 10);
fish('glimmer_koi', 'Glimmer Koi', 600, '#ffb03a', '#fff0d0', ['lake'], ALL, 1080, 1560, 90, 1, false, 2);

// ---------- Forage ----------
it('wild_garlic', 'Wild Garlic', 'forage', 0, 40, 'leafy', '#e8f0d0', '#6aa040', { energy: 10 });
it('dandelion', 'Dandelion', 'forage', 0, 30, 'flower', '#ffe040', '#6aa040', { energy: 10 });
it('sweetberry', 'Sweetberry', 'forage', 0, 30, 'berry', '#e04a8a', '#3a8a3a', { energy: 20 });
it('blackberry', 'Blackberry', 'forage', 0, 25, 'berry', '#3a2a5a', '#3a8a3a', { energy: 15 });
it('hazelnut', 'Hazelnut', 'forage', 0, 90, 'nut', '#a06a3a', '#6a4020', { energy: 20 });
it('mushroom', 'Common Mushroom', 'forage', 0, 40, 'mushroom', '#d8c0a0', '#8a6a4a', { energy: 15 });
it('chanterelle', 'Chanterelle', 'forage', 0, 160, 'mushroom', '#f0a030', '#c07020', { energy: 30 });
it('holly', 'Holly', 'forage', 0, 80, 'berry', '#d02030', '#2a6a2a');
it('winter_root', 'Snowbulb', 'forage', 0, 70, 'round', '#f0f0ff', '#8a9ac0', { energy: 20 });
it('clam', 'Clam', 'forage', 0, 50, 'shell', '#e8d8c0', '#b09a80');
it('cockle', 'Cockle', 'forage', 0, 40, 'shell', '#f0c8a0', '#c08a60');
it('mussel', 'Mussel', 'forage', 0, 30, 'shell', '#3a3a5a', '#6a6a9a');
it('coral', 'Coral', 'forage', 0, 80, 'coral', '#ff7a7a', '#e04a5a');
it('sea_urchin', 'Sea Urchin', 'forage', 0, 160, 'urchin', '#5a3a6a', '#8a5a9a');
it('rainbow_shell', 'Rainbow Shell', 'forage', 0, 300, 'shell', '#ff9ad0', '#9ad0ff', { desc: 'Shimmers every colour at once.' });
it('pearl', 'Pearl', 'forage', 0, 1500, 'pearl', '#f8f4ff', '#c8c0e0');
it('coconut', 'Coconut', 'forage', 0, 100, 'round', '#8a5a30', '#5a3a1a', { energy: 30 });
it('mango', 'Island Mango', 'forage', 0, 150, 'round', '#ffb03a', '#e05a2a', { energy: 50 });
it('seaweed', 'Seaweed', 'forage', 0, 20, 'fiber', '#2a8a5a', '#1a5a3a', { energy: 5 });

// ---------- Animal products ----------
it('egg', 'Egg', 'animal', 0, 50, 'egg', '#f8f0e0', '#e0d0b0', { energy: 25 });
it('duck_egg', 'Duck Egg', 'animal', 0, 95, 'egg', '#c8e0d0', '#a0c0b0', { energy: 30 });
it('fluff', 'Rabbit Fluff', 'animal', 0, 300, 'wool', '#f8e8f0', '#d8c0d0');
it('milk', 'Milk', 'animal', 0, 125, 'bottle', '#ffffff', '#c0d8ff', { energy: 40 });
it('goat_milk', 'Goat Milk', 'animal', 0, 225, 'bottle', '#fffaf0', '#e0c890', { energy: 50 });
it('wool', 'Wool', 'animal', 0, 340, 'wool', '#f4f0e8', '#d0c8b8');
it('roe', 'Fish Roe', 'animal', 0, 40, 'roe', '#ff9a5a', '#e06a2a', { energy: 20 });

// ---------- Food ----------
it('bread', 'Bread', 'food', 120, 60, 'bread', '#d8a050', '#a06a2a', { energy: 50 });
it('coffee', 'Coffee', 'food', 150, 75, 'cup', '#6a4020', '#f0e8e0', { energy: 30, desc: 'Gives a burst of speed for a couple of hours.' });
it('pancakes', 'Pancakes', 'food', 200, 100, 'pancake', '#e8b060', '#a05a20', { energy: 80 });
it('fish_stew', 'Fish Stew', 'food', 300, 150, 'bowl', '#e88a4a', '#c05a2a', { energy: 120, hp: 40 });
it('berry_tart', 'Berry Tart', 'food', 250, 125, 'pie', '#c03a6a', '#e8b060', { energy: 90, hp: 30 });
it('mystery_pie', 'Mystery Pie', 'food', 100, 50, 'pie', '#6a8a3a', '#e8b060', { energy: 1, desc: 'Clem refuses to say what is in it. Effects vary.' });
it('tonic', 'Energy Tonic', 'food', 200, 100, 'bottle', '#5ad07a', '#2a8a4a', { energy: 100 });
it('health_tonic', 'Healing Tonic', 'food', 150, 75, 'bottle', '#e05a6a', '#a02a3a', { hp: 60, energy: 10 });
it('pumpkin_soup', 'Pumpkin Soup', 'food', 350, 170, 'bowl', '#f08a2a', '#c05a1a', { energy: 140, hp: 50 });

// ---------- Special ----------
it('stardust', 'Stardust', 'special', 0, 500, 'star', '#fff4a0', '#ffd040', { desc: 'Collected from a fallen shooting star. Warm, and slightly giggly.' });
it('bouquet', 'Moonpetal Bouquet', 'special', 200, 0, 'bouquet', '#c8c8ff', '#ff9ab0', { desc: 'Give to someone you have 8+ hearts with to start dating.' });
it('locket', 'Tidebound Locket', 'special', 5000, 0, 'locket', '#ffd23a', '#5ab0e0', { desc: 'A promise forever. Give to your partner at 10 hearts to propose.' });
it('underpants', "Mayor's Lucky Underpants", 'special', 0, 0, 'underpants', '#e04a6a', '#ffd040', { desc: 'Polka-dotted. Ceremonial. Do not ask.' });
it('lantern', "Hob's Old Lantern", 'special', 0, 0, 'lantern', '#c0a040', '#ffe080', { desc: 'Dented, rusty, and much loved.' });
it('sock', 'Mysterious Sock', 'junk', 0, 1, 'sock', '#8ac0e0', '#e04a6a', { desc: 'Where is the other one? Nobody knows.' });
it('driftwood', 'Driftwood', 'junk', 0, 5, 'log', '#c8b090', '#9a8060');
it('old_coin', 'Old Coin', 'artifact', 0, 250, 'coin', '#d8a040', '#a07020', { desc: 'Stamped with a tiny, very tall hat. Donate it to the museum.' });
it('greeb_hat', "Founder Greeb's Hat", 'furniture', 0, 0, 'hat', '#3a2a4a', '#d0a040', { furn: { w: 1, h: 1, solid: true }, desc: 'Ridiculously tall. Display it proudly.' });

// ---------- Furniture ----------
function furn(id: string, name: string, buy: number, icon: string, c: string, c2: string, w: number, h: number, solid = true, light = false) {
  it(id, name, 'furniture', buy, Math.floor(buy / 4), icon, c, c2, { furn: { w, h, solid, light }, desc: `Furniture (${w}x${h}). Use inside your house to place. Interact to pick up.` });
}
furn('chair', 'Oak Chair', 150, 'chair', '#a0703a', '#7a5028', 1, 1);
furn('table', 'Farmhouse Table', 300, 'table', '#a0703a', '#7a5028', 2, 1);
furn('rug', 'Cosy Rug', 250, 'rug', '#c04a3a', '#e8c070', 3, 2, false);
furn('lamp', 'Floor Lamp', 250, 'lamp', '#e8d090', '#6a4a2a', 1, 1, true, true);
furn('plant', 'Potted Fern', 120, 'plant', '#3a9a4a', '#a0603a', 1, 1);
furn('bookshelf', 'Bookshelf', 500, 'bookshelf', '#7a5028', '#c04a3a', 2, 1);
furn('painting', 'Seaside Painting', 400, 'painting', '#5ab0e0', '#c09040', 1, 1);
furn('sofa', 'Plump Sofa', 800, 'sofa', '#5a7ac0', '#3a5a9a', 3, 1);
furn('fireplace', 'Stone Fireplace', 1500, 'fireplace', '#9a9a9a', '#ff8a3a', 2, 1, true, true);
furn('aquarium', 'Aquarium', 2000, 'aquarium', '#5ab0e0', '#ffb03a', 2, 1, true, true);
furn('piano', 'Old Piano', 3000, 'piano', '#3a2a2a', '#f0f0f0', 2, 1);
furn('telescope', 'Brass Telescope', 2500, 'telescope', '#d0a040', '#6a4a2a', 1, 1);

// ---------- Artifacts (museum) ----------
const art = (id: string, name: string, icon: string, c: string, c2: string, desc: string, sell = 150) => it(id, name, 'artifact', 0, sell, icon, c, c2, { desc: desc + ' Donate it to the museum.' });
art('arrowhead', 'Ancient Arrowhead', 'gem', '#8a8a90', '#5a5a60', 'Chipped from flint by someone long ago.');
art('fossil_shell', 'Fossil Shell', 'shell', '#c8b89a', '#8a7a5a', 'A seashell turned to stone, found far from the sea.');
art('ancient_doll', 'Ancient Doll', 'doll', '#c09060', '#6a4a2a', 'A tiny carved figure. Its eyes follow you. Lovingly.');
art('bone_flute', 'Bone Flute', 'long', '#f0e8d0', '#a09070', 'Plays one note. It is a sad note.');
art('amphora', 'Chipped Amphora', 'amphora', '#c8703a', '#7a3a1a', 'Once held olive oil. Now holds dust and mystery.');
art('rusty_key', 'Rusty Key', 'key', '#a0603a', '#6a3a1a', 'Opens a door that no longer exists.');
art('dino_egg', 'Dinosaur Egg', 'egg', '#c8d8a0', '#7a8a5a', 'Definitely not hatching. Probably.', 400);
art('golden_mask', 'Golden Mask', 'mask', '#ffd23a', '#a07010', 'Treasure of a forgotten island king.', 500);
art('ancient_seed', 'Ancient Seed', 'nut', '#6a5a3a', '#3a2a1a', 'A seed from a plant nobody has seen in a thousand years.', 200);
export const ARTIFACT_IDS = ['arrowhead', 'fossil_shell', 'ancient_doll', 'bone_flute', 'amphora', 'rusty_key', 'dino_egg', 'golden_mask', 'ancient_seed', 'old_coin'];
export const MUSEUM_IDS = [...ARTIFACT_IDS, 'quartz', 'amethyst', 'emerald', 'fire_quartz', 'pearl', 'rainbow_shell'];

// ---------- Cooked dishes & holiday treats ----------
it('fried_egg', 'Fried Egg', 'food', 0, 70, 'friedegg', '#ffffff', '#ffd23a', { energy: 50 });
it('baked_potato', 'Baked Potato', 'food', 0, 120, 'round', '#c8a060', '#f0e8c0', { energy: 70 });
it('salad', 'Garden Salad', 'food', 0, 110, 'bowl', '#6ac04a', '#e83a2a', { energy: 80 });
it('sushi', 'Sushi Roll', 'food', 0, 180, 'sushi', '#1a2a1a', '#ff8a6a', { energy: 90, hp: 20 });
it('veggie_stew', 'Veggie Stew', 'food', 0, 220, 'bowl', '#e88a3a', '#6ac04a', { energy: 130, hp: 30 });
it('pumpkin_pie', 'Pumpkin Pie', 'food', 0, 380, 'pie', '#f08a2a', '#e8b060', { energy: 150, hp: 40 });
it('christmas_pudding', 'Christmas Pudding', 'food', 0, 300, 'pudding', '#5a2a1a', '#3a9a3a', { energy: 160, hp: 50, desc: 'Rich, dark, and slightly on fire.' });
it('glow_sorbet', 'Glow Sorbet', 'food', 0, 900, 'bowl', '#9affd8', '#ffffff', { energy: 250, hp: 100, desc: 'Makes your ears glow faintly. Restores almost everything.' });
it('candy', 'Halloween Candy', 'food', 0, 20, 'candy', '#ff8a2a', '#8a3ac0', { energy: 15 });
it('chocolates', 'Box of Chocolates', 'special', 300, 60, 'box', '#c0203a', '#ffd23a', { energy: 40, desc: 'A Valentine classic. Romantic villagers adore these.' });
it('painted_egg', 'Painted Egg', 'special', 0, 20, 'egg', '#ff9ad0', '#9ad0ff', { desc: 'A prize from the Easter Egg Hunt.' });
it('present', 'Wrapped Present', 'special', 0, 0, 'box', '#3a9a4a', '#e83a3a', { desc: 'A Secret Santa gift! Use it to open.' });

// ---------- Craftables ----------
it('sprinkler', 'Sprinkler', 'craft', 0, 50, 'sprinkler', '#c8783a', '#5ab0e0', { place: 'sprinkler', desc: 'Place on the farm. Waters the 4 tiles next to it every morning.' });
it('quality_sprinkler', 'Quality Sprinkler', 'craft', 0, 150, 'sprinkler', '#e8e8f0', '#5ab0e0', { place: 'qsprinkler', desc: 'Place on the farm. Waters all 8 surrounding tiles every morning.' });
it('scarecrow', 'Scarecrow', 'craft', 0, 50, 'scarecrow', '#e8c860', '#c04a3a', { place: 'scarecrow', desc: 'Place on the farm. Keeps crows off crops within 8 tiles.' });
it('garden_lamp', 'Garden Lamp', 'craft', 0, 40, 'gardenlamp', '#e8d090', '#4a4a50', { place: 'gardenlamp', desc: 'A little lamp that glows at night. Place it anywhere on the farm.' });
it('compost', 'Compost', 'craft', 0, 10, 'compost', '#6a4a2a', '#8ac04a', { desc: 'Use on a planted crop: it grows faster and yields more.' });

// ---------- Festival & museum furniture ----------
furn('easter_basket', 'Easter Basket', 0, 'basket', '#c09050', '#ff9ad0', 1, 1);
furn('firefly_jar', 'Firefly Jar', 0, 'jar', '#c8e8f0', '#e8ff7a', 1, 1, true, true);
furn('trophy', 'Derby Trophy', 0, 'trophy', '#ffd23a', '#a07010', 1, 1);
furn('blue_ribbon', 'Blue Ribbon', 0, 'ribbon', '#3a6ae0', '#ffd23a', 1, 1, false);
furn('jack_o_lantern', "Jack-o'-Lantern", 0, 'pumpkinlamp', '#f08a2a', '#ffe060', 1, 1, true, true);
furn('christmas_tree', 'Christmas Tree', 0, 'xmastree', '#2a7a3a', '#ffd23a', 1, 1, true, true);
furn('museum_bust', 'Marble Bust', 0, 'bust', '#e8e8e8', '#b0b0b0', 1, 1);
furn('golden_statue', 'Golden Greeb Statue', 0, 'goldstatue', '#ffd23a', '#a07010', 1, 1, true, true);
for (const id of ['easter_basket', 'firefly_jar', 'trophy', 'blue_ribbon', 'jack_o_lantern', 'christmas_tree', 'museum_bust', 'golden_statue']) ITEMS[id].sell = 0;

// ---------- Fruit trees ----------
export const FRUIT_TREES: Record<string, { fruit: string; best: number; name: string; leaf: string }> = {
  cherry: { fruit: 'cherry', best: 0, name: 'Cherry', leaf: '#4a9a4a' },
  peach: { fruit: 'peach', best: 1, name: 'Peach', leaf: '#3e9640' },
  apple: { fruit: 'apple', best: 2, name: 'Apple', leaf: '#3a8a3a' },
  orange: { fruit: 'orange', best: 3, name: 'Orange', leaf: '#2a7a3a' },
};
it('cherry', 'Cherry', 'crop', 0, 80, 'berry', '#d0203a', '#3a8a3a', { energy: 20 });
it('peach', 'Peach', 'crop', 0, 140, 'round', '#ffb08a', '#e86a4a', { energy: 35 });
it('apple', 'Apple', 'crop', 0, 100, 'round', '#d8302a', '#5a9a3a', { energy: 30 });
it('orange', 'Orange', 'crop', 0, 100, 'round', '#f8902a', '#4a8a3a', { energy: 30 });
for (const [t, d] of Object.entries(FRUIT_TREES)) it(`${t}_sapling`, `${d.name} Sapling`, 'craft', [2000, 3000, 2500, 2800][d.best], 500, 'sapling', d.leaf, '#7a5230',
  { place: 'fruittree', desc: `Plant on your farm with space around it. Matures in 28 days, then fruits every day in ${SEASONS[d.best]}. Fruit quality improves as the tree ages.` });

// ---------- Honey & artisan goods ----------
it('wild_honey', 'Wild Honey', 'animal', 0, 100, 'jar', '#e8b030', '#c08010');
it('sunbell_honey', 'Sunbell Honey', 'animal', 0, 180, 'jar', '#ffd23a', '#e89a20');
it('moonpetal_honey', 'Moonpetal Honey', 'animal', 0, 240, 'jar', '#c8c8ff', '#8a8ae0');
const art2 = (id: string, name: string, sell: number, icon: string, c: string, c2: string, energy = 0) => it(id, name, 'animal', 0, sell, icon, c, c2, energy ? { energy, desc: 'Artisan goods. Sell for a good price or give as a gift.' } : { desc: 'Artisan goods. Sell for a good price or give as a gift.' });
art2('jam', 'Fruit Jam', 240, 'jar', '#c02a4a', '#f0d8d8', 40);
art2('pickles', 'Pickles', 170, 'jar', '#6aa040', '#e0f0c8', 30);
art2('wine', 'Wine', 420, 'bottle', '#8a1a3a', '#5a0a2a');
art2('beer', 'Pale Ale', 200, 'bottle', '#e0a030', '#ffffff', 20);
art2('juice', 'Garden Juice', 160, 'bottle', '#7ac04a', '#c8f0a0', 40);
art2('cheese', 'Cheese', 230, 'cheese', '#ffd860', '#e0b030', 50);
art2('goat_cheese', 'Goat Cheese', 400, 'cheese', '#f8f0e0', '#d8c8a8', 50);
art2('cloth', 'Cloth', 470, 'cloth', '#e8e0f0', '#a090c0');
art2('mayo', 'Mayonnaise', 190, 'jar', '#fff8e0', '#e8d890', 30);
art2('duck_mayo', 'Duck Mayonnaise', 375, 'jar', '#e0f0d8', '#a0c090', 40);

// ---------- Farm machines & storage (craftable, placed on the farm or in the greenhouse) ----------
const mach = (id: string, name: string, place: string, icon: string, c: string, c2: string, desc: string) => it(id, name, 'craft', 0, 50, icon, c, c2, { place, desc });
mach('beehive', 'Bee House', 'beehive', 'beehive', '#d8b060', '#6a4a2a', 'Built by Bertram once you own a Beekeeping Kit. Place on the farm. Makes honey every 3 days (not in Winter). Flowers growing nearby flavour the honey.');
mach('preserves_jar', 'Preserves Jar', 'machine:jar', 'machine', '#c8a070', '#c02a4a', 'Turns fruit into jam and vegetables into pickles (2 days).');
mach('cheese_press', 'Cheese Press', 'machine:cheese', 'machine', '#a0703a', '#ffd860', 'Presses milk into cheese overnight.');
mach('loom', 'Loom', 'machine:loom', 'machine', '#8a5a30', '#e8e0f0', 'Weaves wool or rabbit fluff into cloth overnight.');
mach('keg', 'Keg', 'machine:keg', 'machine', '#7a4a2a', '#8a1a3a', 'Fruit becomes wine (3 days), wheat becomes ale (1 day), vegetables become juice (2 days).');
mach('mayo_machine', 'Mayonnaise Machine', 'machine:mayo', 'machine', '#e8e8f0', '#fff8e0', 'Turns eggs into mayonnaise overnight.');
mach('storage_chest', 'Storage Chest', 'storage', 'chestitem', '#a0703a', '#d0a040', 'Place on the farm or in the greenhouse to store 24 stacks of items.');

// ---------- Critters, fishing gear, legendary fish ----------
it('net', 'Bug Net', 'tool', 400, 0, 'net', '#e8e8e0', '#7a5230', { tool: 'net', desc: 'Catch butterflies by day and fireflies at night. Swing at a critter.' });
it('butterfly', 'Butterfly', 'forage', 0, 45, 'butterfly', '#ffb03a', '#5ab0e0', { desc: 'Released at the end of the day, after you have admired it. (Sells to collectors.)' });
it('firefly', 'Firefly', 'forage', 0, 70, 'firefly', '#e8ff7a', '#4a5a3a', { desc: 'A tiny lantern with wings.' });
it('bait', 'Bait', 'special', 5, 1, 'bait', '#a06a3a', '#e88a8a', { desc: 'Fish bite twice as fast while you carry bait. One is used per cast.' });
it('spinner', 'Spinner', 'special', 600, 100, 'spinner', '#c0c0c8', '#e04a4a', { desc: 'Tackle. Carry it to make your catch bar larger.' });
it('trap_bobber', 'Trap Bobber', 'special', 600, 100, 'spinner', '#e04a4a', '#ffffff', { desc: 'Tackle. Carry it and escaping fish lose ground more slowly.' });
fish('heartfin', "Valentine's Heartfin", 1500, '#ff6a8a', '#ffd0e0', ['ocean'], [0], 360, 1560, 92, 40);
fish('sunscale', 'Midsummer Sunscale', 1800, '#ffd23a', '#ff8a2a', ['ocean'], [1], 1080, 1560, 94, 40);
fish('goldgill', 'Harvest Goldgill', 1600, '#e0a030', '#8a5a1a', ['river'], [2], 360, 1560, 93, 40);
fish('frostfin', 'Yuletide Frostfin', 2000, '#bfe8ff', '#5a8ac0', ['lake'], [3], 360, 1560, 95, 40);
export const LEGENDARY: Record<string, string> = { heartfin: 'valentine', sunscale: 'midsummer', goldgill: 'harvest', frostfin: 'christmas' };

// ---------- Story, island & mine treasures ----------
it('map_fragment', 'Map Fragment', 'special', 0, 0, 'map', '#e8d8a8', '#8a5a30', { desc: 'A torn piece of an old pirate chart. Find all four on the island chain.' });
it('moon_pearl', 'Moon Pearl', 'forage', 0, 2500, 'pearl', '#d8e8ff', '#8aa0e0', { desc: 'It glows faintly, even in daylight.' });
it('prismatic_shard', 'Prismatic Shard', 'resource', 0, 2000, 'gem', '#ff8ad0', '#8ad0ff', { desc: 'Every colour, all at once. Found only in the deepest crystal grottoes.' });
it('mystery_relic', 'Unidentified Relic', 'special', 0, 30, 'relic', '#8a7a6a', '#c0a060', { desc: 'Crusted in grime. Old Mortimer in the forest tower can identify it.' });
it('letter', 'Letter', 'special', 0, 0, 'letterico', '#f8f0e0', '#c04a3a', { desc: 'A letter that needs delivering.' });
it('flower_entry', 'Prize Bouquet', 'special', 0, 0, 'bouquet', '#ffd23a', '#ff8ab0', { desc: 'Your entry for the flower contest.' });
furn('pirate_hat', "Pirate Captain's Hat", 0, 'hat', '#2a2a2a', '#ffd23a', 1, 1);
furn('stone_crown', "Stone King's Crown", 0, 'crown', '#a0a0a8', '#ff6a8a', 1, 1, true, true);
furn('comic_book', "Poppy's First Comic", 0, 'book', '#c04a5a', '#ffd23a', 1, 1, false);
furn('beetle_hotel', 'Beetle Hotel', 0, 'beetlehotel', '#a0703a', '#4aa040', 1, 1);
furn('golden_trowel', 'Golden Trowel', 0, 'trowel', '#ffd23a', '#a07010', 1, 1, false);
furn('old_record', 'The Barnacle Brothers LP', 0, 'record', '#1a1a1a', '#e04a4a', 1, 1, false);
furn('lighthouse_model', 'Lighthouse Model', 0, 'lighthousemodel', '#f4f4f0', '#c04a3a', 1, 1, true, true);
for (const id of ['pirate_hat', 'stone_crown', 'comic_book', 'beetle_hotel', 'golden_trowel', 'old_record', 'lighthouse_model']) ITEMS[id].sell = 0;

/** Fruits (for jam and wine) as opposed to vegetables (for pickles and juice). */
export const FRUITS = new Set(['strawberry', 'blueberry', 'cranberry', 'melon', 'glowmelon', 'cherry', 'peach', 'apple', 'orange', 'sweetberry', 'blackberry', 'mango', 'coconut']);
/** Quality: 0 normal, 1 silver, 2 gold, 3 iridium. */
export const QUALITY_MULT = [1, 1.25, 1.5, 2];
export const QUALITY_NAME = ['', 'Silver', 'Gold', 'Iridium'];
export const QUALITY_COL = ['', '#c8d0d8', '#ffd23a', '#c06aff'];

export const GIFT_UNIVERSAL_LOVE = ['stardust', 'pearl', 'rainbow_shell', 'glowmelon', 'glow_sorbet', 'golden_mask', 'moon_pearl', 'prismatic_shard'];
export const GIFT_UNIVERSAL_HATE = ['sock', 'driftwood', 'clay', 'coal', 'seaweed'];

/** Item names go through the active language (set by i18n). Seeds are "<crop> Seeds" and translate as a pattern. */
let nameHook: (s: string) => string = (s) => s;
export function setNameHook(f: (s: string) => string) { nameHook = f; }
export function itemName(id: string) {
  const n = ITEMS[id]?.name; if (!n) return id;
  if (n.endsWith(' Seeds') && ITEMS[id].crop) { const base = nameHook(n.slice(0, -6)), pat = nameHook('{x} Seeds'); return pat.replace('{x}', base); }
  return nameHook(n);
}

// ======================= Hybrids, soil, pests, orchards, automation, decorations, adventure =======================
// Hybrid crops: never sold, only found when two parent crops grow side by side.
crop('twilight_bloom', 'Twilight Bloom', [0, 1, 2], 1, 7, 0, 280, 'flower', '#b08aff', '#ff9ad0');
crop('pumpkato', 'Pumpkato', [2], 2, 9, 0, 300, 'round', '#e8963a', '#8a6a3a');
crop('frostberry', 'Frostberry', [2, 3], 3, 8, 0, 120, 'berry', '#8ab8ff', '#3a5a9a', 4);
crop('sunmelon', 'Sunmelon', [1], 1, 10, 0, 400, 'round', '#ffd23a', '#6ac04a');
/** Parent pairs. Fully grown parents next to each other can cross-pollinate overnight. */
export const HYBRIDS: { a: string; b: string; out: string }[] = [
  { a: 'sunbell', b: 'moonpetal', out: 'twilight_bloom' },
  { a: 'potato', b: 'pumpkin', out: 'pumpkato' },
  { a: 'blueberry', b: 'cranberry', out: 'frostberry' },
  { a: 'melon', b: 'sunbell', out: 'sunmelon' },
];
for (const h of HYBRIDS) ITEMS[h.out + '_seed'].desc = `A hybrid of ${ITEMS[h.a].name} and ${ITEMS[h.b].name}. ` + ITEMS[h.out + '_seed'].desc;
FRUITS.add('frostberry'); FRUITS.add('sunmelon');

it('lime', 'Garden Lime', 'special', 60, 10, 'sack', '#f4f4ec', '#c8c8b8', { desc: 'Use on tilled soil to turn a 3x3 patch into rich loam, which suits every crop.' });
it('trellis', 'Trellis', 'craft', 0, 10, 'trellis', '#b08a5a', '#5aa040', { desc: 'Use on a regrowing crop (tomato, beans, berries...). It regrows a day sooner and sometimes gives an extra harvest.' });
mach('ladybird_hotel', 'Ladybird Hotel', 'guard:ladybird', 'ladybird', '#a0703a', '#e0302a', 'Ladybirds eat aphids on every crop within 7 tiles.');
mach('toad_pond', 'Toad Pond', 'guard:toad', 'toad', '#5a8ac0', '#5a9a3a', 'A toad moves in and eats slugs on every crop within 7 tiles.');
mach('hopper', 'Hopper', 'hopper', 'hopper', '#8a8a90', '#c09050', 'Place between a chest and machines. Each night it feeds ingredients from the chest into the machines and collects what they made.');
mach('cask', 'Cask', 'cask', 'cask', '#8a5a30', '#5a3a1a', 'Place in your cellar. Wine, ale and cheese gain a quality star every 7 days, up to iridium.');
const deco = (id: string, name: string, price: number, icon: string, c: string, c2: string, desc: string) => it(id, name, 'craft', price, Math.floor(price / 4), icon, c, c2, { place: 'farmdecor:' + id, desc });
deco('flower_arch', 'Flower Arch', 800, 'arch', '#ff9ad0', '#5aa040', 'A spring decoration for your farm. Visitors love it.');
deco('paper_lantern', 'Paper Lantern', 600, 'plantern', '#ff6a4a', '#ffd23a', 'A summer decoration. Glows at night.');
deco('pumpkin_lantern', 'Pumpkin Lantern', 700, 'jackolantern', '#f08a2a', '#ffd23a', 'An autumn decoration. Grins at night.');
deco('snowman', 'Snowman', 500, 'snowman', '#f8f8ff', '#e04a3a', 'A winter decoration. Melts in spring (it goes back in your bag).');
it('treasure_map', 'Treasure Map', 'special', 0, 0, 'treasuremap', '#e8d8a8', '#c0302a', { desc: 'Use it to read the clue, then dig at the X with your hoe.' });
it('feather', 'Feather', 'junk', 0, 5, 'feather', '#f0f0f8', '#8a8aa0', { desc: 'A present from your cat. You are expected to be grateful.' });
furn('trophy_shelf', 'Trophy Shelf', 0, 'trophy', '#a0703a', '#ffd23a', 2, 1);
furn('founders_compass', "Founder's Compass", 0, 'compass', '#c0a060', '#5ad0ff', 1, 1, true, true);
furn('child_painting', "Your Child's Painting", 0, 'painting', '#f8f0e0', '#5ab0e0', 1, 1, false);
furn('library_lamp', 'Reading Lamp', 1200, 'readlamp', '#e0c060', '#4a6a3a', 1, 1, true, true);
for (const id of ['trophy_shelf', 'founders_compass', 'child_painting']) ITEMS[id].sell = 0;

// ======================= Batch 4: weatherproofing, seed saving, irrigation, mushrooms & syrup, sky, sea, fossils =======================
mach('cold_frame', 'Cold Frame', '', 'coldframe', '#c8e8f0', '#8a6a3a', 'Use on a planted crop. Shields it from frost snaps, and it keeps growing a little in the cold.');
mach('shade_cloth', 'Shade Cloth', '', 'shadecloth', '#3a5a3a', '#c8b080', 'Use on a planted crop. Shields it from heatwaves, and shaded crops often come out better quality.');
for (const id of ['cold_frame', 'shade_cloth']) delete ITEMS[id].place;
it('spade', 'Channel Spade', 'tool', 1500, 0, 'spade', '#9aa0a8', '#7a5230', { tool: 'spade', desc: 'Digs irrigation ditches on your farm. Start beside the pond or river and dig outwards: every tilled tile next to a ditch connected to water is watered each morning. Use on a ditch to fill it in.' });
mach('mushroom_log', 'Mushroom Log', 'mushlog', 'mushlog', '#7a5230', '#d8c0a0', 'Place in your Mushroom Cave (under the cellar). Grows mushrooms every 2 days, sometimes chanterelles or a truffle.');
it('tapper', 'Tapper', 'craft', 0, 40, 'tapper', '#9aa0a8', '#c08a3a', { desc: 'Use on a tree on your farm. Collects syrup: every 2 days in early spring (days 1–14), every 5 days in summer and autumn. Trees rest in winter.' });
it('maple_syrup', 'Tree Syrup', 'animal', 0, 200, 'bottle', '#b8701a', '#e8b060', { energy: 40, desc: 'Sweet, dark syrup from your own trees.' });
it('truffle', 'Truffle', 'forage', 0, 625, 'mushroom', '#5a3a2a', '#3a2418', { desc: 'A knobbly, wonderful-smelling fungus. Worth a fortune.' });
it('truffle_oil', 'Truffle Oil', 'animal', 0, 1065, 'bottle', '#e8d070', '#5a3a2a', { desc: 'Rare and extravagant.' });
it('cloud_cotton', 'Cloud Cotton', 'forage', 0, 220, 'wool', '#ffffff', '#c8d8f0', { desc: 'Fluffy stuff that grows on the sky islands. Weaves into very light cloth.' });
it('sky_plum', 'Sky Plum', 'forage', 0, 300, 'round', '#a07ae0', '#5ac0a0', { energy: 60, desc: 'Fruit from the floating islands. It tastes like a sunny morning.' });
crop('starfruit_vine', 'Skyvine', [0, 1, 2], 1, 10, 0, 520, 'berry', '#ffe070', '#7ab0ff', 4);
it('balloon', 'Hot-Air Balloon', 'special', 0, 0, 'balloonico', '#e04a3a', '#ffd23a', { desc: 'Your own balloon! It waits beside your house. On clear days it can reach the sky islands.' });
it('kingdom_pearl', 'Kingdom Pearl', 'forage', 0, 3000, 'pearl', '#9affe8', '#3ac0b0', { desc: 'A gift from the merfolk of the underwater kingdom. It hums a lullaby.' });
furn('tide_crown', 'Tide Crown', 0, 'crown', '#3ac0b0', '#ffd23a', 1, 1, true, true);
furn('fossil_skeleton', 'Model Skeleton', 0, 'bones', '#f0e8d0', '#a09070', 2, 1);
furn('lumi_lamp', 'Lumiwing Lamp', 0, 'jar', '#c8d8ff', '#9affe8', 1, 1, true, true);
furn('county_rosette', 'County Fair Rosette', 0, 'ribbon', '#e04a3a', '#ffd23a', 1, 1, false);
furn('logbook', "Lighthouse Logbook", 0, 'book', '#3a5a8a', '#f0e8d0', 1, 1, false);
for (const id of ['tide_crown', 'fossil_skeleton', 'lumi_lamp', 'county_rosette', 'logbook']) ITEMS[id].sell = 0;
export const FOSSIL_PARTS = ['fossil_skull', 'fossil_jaw', 'fossil_spine', 'fossil_ribs', 'fossil_leg', 'fossil_tail'];
const fossilNames = ['Fossil Skull', 'Fossil Jaw', 'Fossil Spine', 'Fossil Ribs', 'Fossil Leg', 'Fossil Tail'];
FOSSIL_PARTS.forEach((id, i) => it(id, fossilNames[i], 'artifact', 0, 300, 'bone', '#e8dcc0', '#a09070', { desc: 'Part of a long-extinct creature, dug up at the mountain fossil site. Bring all six to Mortimer.' }));
FRUITS.add('sky_plum'); FRUITS.add('starfruit_vine');

// ======================= Batch 5: bees & weather, hydroponics, worms, tours, pen pals, the deep, the volcano, sky fishing =======================
mach('weather_station', 'Weather Station', 'wstation', 'wstation', '#c8d0d8', '#5ab0e0', 'Place on your farm. Shows a 3-day forecast (weather, frost and heatwaves) so you can cover crops in time.');
mach('grow_tank', 'Grow Tank', 'growtank', 'growtank', '#5ab0e0', '#6ac04a', 'Place in your Mushroom Cave. Plant leafy seeds in it to grow them in any season. Fed by your irrigation ditches, or water it with the can.');
mach('worm_bin', 'Worm Bin', 'wormbin', 'wormbin', '#7a5230', '#e08aa0', 'Place on your farm. Feed it fiber, weeds and scraps; the worms turn them into compost and bait.');
mach('tour_sign', 'Tour Signpost', 'toursign', 'toursign', '#a0703a', '#f0e8d0', 'Place along a route on your farm. Guests on farm tours stop at each signpost and review what they see nearby.');
it('lava_board', 'Lava Board', 'special', 0, 0, 'lavaboard', '#2a2a30', '#ff6a2a', { desc: 'A slab of obsidian with a fire quartz keel. Carry it to surf across lava on Cinder Isle.' });
it('obsidian', 'Obsidian', 'resource', 0, 60, 'gem', '#2a2030', '#6a5a8a', { desc: 'Glassy volcanic rock from Cinder Isle.' });
it('sea_glass', 'Sea Glass', 'forage', 0, 120, 'gem', '#9affe8', '#5ab0a0', { desc: 'Frosted glass, polished by the merfolk. They trade it for land goods.' });
it('kelp_noodles', 'Kelp Noodles', 'food', 0, 160, 'bowl', '#3a8a5a', '#e8f0d0', { energy: 90, desc: 'A merfolk delicacy. Slurpy.' });
crop('saffron', 'Saffron', [2], 2, 7, 0, 300, 'flower', '#a05ae0', '#ff6a2a');
crop('rice', 'Rice', [1], 1, 8, 0, 90, 'wheat', '#f0ecd8', '#8ac06a');
it('saffron_rice', 'Saffron Rice', 'food', 0, 420, 'bowl', '#ffc03a', '#f8f0d8', { energy: 150, hp: 40, desc: 'A pen-pal recipe from far away.' });
fish('anglerfish', 'Anglerfish', 900, '#3a3a5a', '#ffe060', ['trench'], ALL, 360, 1560, 80, 4);
fish('lanternfish', 'Lanternfish', 300, '#2a3a6a', '#9affe8', ['trench'], ALL, 360, 1560, 55, 10);
fish('ghost_squid', 'Ghost Squid', 1200, '#e8e8ff', '#a0a0e0', ['trench'], ALL, 360, 1560, 88, 2);
fish('cloud_carp', 'Cloud Carp', 260, '#f4f8ff', '#9cc8f0', ['sky'], ALL, 360, 1560, 45, 10);
fish('sky_eel', 'Sky Eel', 520, '#ffe070', '#7ab0ff', ['sky'], ALL, 360, 1560, 70, 4);
furn('jukebox', 'Jukebox', 2500, 'jukebox', '#c04a3a', '#ffd23a', 1, 1, true, true);
furn('radio', 'Wireless Radio', 600, 'radio', '#8a5a30', '#f0e8d0', 1, 1);
furn('star_globe', 'Star Globe', 0, 'globe', '#3a3a7a', '#fff4a0', 1, 1, true, true);
furn('moonlit_lantern', 'Moonlit Lantern', 1800, 'jar', '#c8d8ff', '#ffe9a0', 1, 1, true, true);
furn('golden_kite', 'Golden Kite', 0, 'kite', '#ffd23a', '#e04a3a', 1, 1, false);
furn('coop_plaque', 'Cooperative Plaque', 0, 'painting', '#a0703a', '#ffd23a', 1, 1, false);
for (const id of ['star_globe', 'golden_kite', 'coop_plaque']) ITEMS[id].sell = 0;
FRUITS.add('saffron');

// ======================= Batch 6: diseases, greenhouse zones, land, horses, the abyss, lava caves, diaries =======================
it('herbal_spray', 'Herbal Spray', 'craft', 0, 30, 'bottle', '#7ac06a', '#e8f0d0', { desc: 'Use on a diseased crop to cure rust, mildew or blight. Cured crops resist disease for the rest of the season.' });
/** Exotic crops grow only in a greenhouse bed set to the right climate zone. */
export const EXOTIC: Record<string, 'tropical' | 'temperate' | 'alpine'> = { pineapple: 'tropical', vanilla: 'tropical', edelweiss: 'alpine', cloudberry: 'alpine' };
crop('pineapple', 'Pineapple', [], 1, 12, 400, 600, 'round', '#f0c030', '#4a9a3a', 7);
crop('vanilla', 'Vanilla', [], 1, 10, 350, 420, 'long', '#3a2a1a', '#f0e8c0');
crop('edelweiss', 'Edelweiss', [], 3, 7, 250, 280, 'flower', '#f8f8f0', '#8aa08a');
crop('cloudberry', 'Cloudberry', [], 3, 9, 300, 140, 'berry', '#f0a040', '#8aa060', 3);
for (const [id, zone] of Object.entries(EXOTIC)) ITEMS[id + '_seed'].desc = `Exotic: grows only in a greenhouse bed set to ${zone === 'tropical' ? 'Tropical' : 'Alpine'} (use the climate panel in the greenhouse). ${CROPS[id].days} days.${CROPS[id].regrow ? ` Regrows every ${CROPS[id].regrow} days.` : ''}`;
crop('grape', 'Grapes', [1, 2], 2, 10, 120, 80, 'berry', '#7a3a8a', '#4a8a3a', 3);
FRUITS.add('pineapple'); FRUITS.add('cloudberry'); FRUITS.add('grape');
fish('magma_eel', 'Magma Eel', 1100, '#ff6a2a', '#3a1a1a', ['lava'], ALL, 360, 1560, 85, 4);
fish('ember_koi', 'Ember Koi', 700, '#ffb03a', '#e04a2a', ['lava'], ALL, 360, 1560, 65, 8);
it('horse_whistle', 'Horse Whistle', 'special', 0, 0, 'whistle', '#c0c0c8', '#8a5a30', { desc: 'Use it outdoors to call your horse and ride (much faster). Use it again to get off.' });
it('diary_page', "Dunmore's Diary Page", 'special', 0, 0, 'letterico', '#e8d8a8', '#5a3a20', { desc: 'A page from Grandpa Dunmore\'s old diary. Read it from the Journal.' });
it('parcel', 'Sky Parcel', 'special', 0, 0, 'box', '#c8a070', '#5ab0e0', { desc: 'A parcel for a sky-island mailbox.' });
it('abyss_pearl', 'Abyssal Pearl', 'forage', 0, 5000, 'pearl', '#3a3a7a', '#9affe8', { desc: 'Black as the deep and warm to the touch.' });
furn('dunmore_watch', "Dunmore's Pocket Watch", 0, 'clock', '#d0a040', '#f0e8d0', 1, 1, false);
furn('mayor_sash', "Mayor's Sash", 0, 'ribbon', '#c04a3a', '#ffd23a', 1, 1, false);
furn('post_cap', "Sky Postmaster's Cap", 0, 'hat', '#3a6aaa', '#ffd23a', 1, 1, false);
furn('abyssal_crown', 'Abyssal Crown', 0, 'crown', '#2a2a5a', '#9affe8', 1, 1, true, true);
furn('show_cup', 'Show Circuit Cup', 0, 'trophy', '#c8d0d8', '#3a6aaa', 1, 1);
furn('gallop_trophy', 'Midsummer Gallop Trophy', 0, 'trophy', '#ffd23a', '#7a5230', 1, 1);
for (const id of ['dunmore_watch', 'mayor_sash', 'post_cap', 'abyssal_crown', 'show_cup', 'gallop_trophy']) ITEMS[id].sell = 0;

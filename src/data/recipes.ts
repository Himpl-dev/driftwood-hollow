import { FISH } from './items';

export interface Recipe { id: string; out: string; n?: number; ing: [string, number][]; learn?: string; }

/** Ingredient groups: a recipe ingredient written "g:fish" accepts any item in the group. */
export const GROUPS: Record<string, { name: string; ids: string[] }> = {
  fish: { name: 'Any Fish', ids: FISH.map((f) => f.id) },
  berry: { name: 'Any Berry', ids: ['strawberry', 'blueberry', 'cranberry', 'sweetberry', 'blackberry'] },
  greens: { name: 'Any Greens', ids: ['wild_garlic', 'dandelion', 'cabbage', 'snowpea', 'seaweed'] },
  milk: { name: 'Any Milk', ids: ['milk', 'goat_milk'] },
  egg: { name: 'Any Egg', ids: ['egg', 'duck_egg'] },
};

export const COOKING: Recipe[] = [
  { id: 'fried_egg', out: 'fried_egg', ing: [['g:egg', 1]], learn: 'Known from the start' },
  { id: 'baked_potato', out: 'baked_potato', ing: [['potato', 1]], learn: 'Known from the start' },
  { id: 'salad', out: 'salad', ing: [['g:greens', 2]], learn: 'Known from the start' },
  { id: 'bread', out: 'bread', ing: [['wheat', 2]], learn: 'Pippa (2 hearts)' },
  { id: 'pancakes', out: 'pancakes', ing: [['wheat', 1], ['g:egg', 1], ['g:milk', 1]], learn: 'Clem (2 hearts)' },
  { id: 'sushi', out: 'sushi', ing: [['g:fish', 1], ['seaweed', 1]], learn: 'Goldie (2 hearts)' },
  { id: 'veggie_stew', out: 'veggie_stew', ing: [['carrot', 1], ['potato', 1], ['g:greens', 1]], learn: 'Dr. Juniper (2 hearts)' },
  { id: 'berry_tart', out: 'berry_tart', ing: [['g:berry', 3], ['wheat', 1], ['g:egg', 1]], learn: 'Clem (5 hearts)' },
  { id: 'fish_stew', out: 'fish_stew', ing: [['g:fish', 2], ['potato', 1]], learn: 'Old Hob (5 hearts)' },
  { id: 'pumpkin_soup', out: 'pumpkin_soup', ing: [['pumpkin', 1], ['g:milk', 1]], learn: 'Farley (5 hearts)' },
  { id: 'pumpkin_pie', out: 'pumpkin_pie', ing: [['pumpkin', 1], ['wheat', 1], ['g:egg', 1]], learn: 'Clem (8 hearts)' },
  { id: 'christmas_pudding', out: 'christmas_pudding', ing: [['wheat', 1], ['g:egg', 1], ['cranberry', 2]], learn: 'Christmas festival' },
  { id: 'glow_sorbet', out: 'glow_sorbet', ing: [['glowmelon', 1], ['g:milk', 1]], learn: 'The Isle Sprite' },
  { id: 'saffron_rice', out: 'saffron_rice', ing: [['rice', 1], ['saffron', 1]], learn: 'Your pen pal' },
];
export const STARTER_RECIPES = ['fried_egg', 'baked_potato', 'salad'];

export const CRAFTING: Recipe[] = [
  { id: 'scarecrow', out: 'scarecrow', ing: [['wood', 20], ['fiber', 15], ['coal', 1]] },
  { id: 'compost', out: 'compost', n: 3, ing: [['fiber', 10], ['sap', 3]] },
  { id: 'garden_lamp', out: 'garden_lamp', ing: [['wood', 5], ['coal', 1], ['stone', 5]] },
  { id: 'sprinkler', out: 'sprinkler', ing: [['copper', 2], ['stone', 10]] },
  { id: 'quality_sprinkler', out: 'quality_sprinkler', ing: [['iron', 2], ['gold', 1], ['stone', 10]] },
  { id: 'storage_chest', out: 'storage_chest', ing: [['wood', 50]] },
  { id: 'preserves_jar', out: 'preserves_jar', ing: [['wood', 50], ['stone', 40], ['coal', 4]] },
  { id: 'cheese_press', out: 'cheese_press', ing: [['wood', 45], ['stone', 45], ['hardwood', 10], ['copper', 1]] },
  { id: 'loom', out: 'loom', ing: [['wood', 60], ['fiber', 30], ['sap', 10]] },
  { id: 'keg', out: 'keg', ing: [['wood', 30], ['copper', 1], ['iron', 1], ['sap', 10]] },
  { id: 'mayo_machine', out: 'mayo_machine', ing: [['wood', 15], ['stone', 15], ['quartz', 1], ['copper', 1]] },
  { id: 'trellis', out: 'trellis', n: 5, ing: [['wood', 10], ['fiber', 5]] },
  { id: 'ladybird_hotel', out: 'ladybird_hotel', ing: [['wood', 20], ['fiber', 20], ['sap', 5]] },
  { id: 'toad_pond', out: 'toad_pond', ing: [['stone', 40], ['clay', 3], ['fiber', 10]] },
  { id: 'hopper', out: 'hopper', ing: [['iron', 2], ['copper', 2], ['wood', 20]] },
  { id: 'cask', out: 'cask', ing: [['hardwood', 8], ['wood', 20], ['iron', 1]] },
  { id: 'cold_frame', out: 'cold_frame', n: 2, ing: [['wood', 10], ['quartz', 1]] },
  { id: 'shade_cloth', out: 'shade_cloth', n: 2, ing: [['fiber', 30], ['wood', 4]] },
  { id: 'mushroom_log', out: 'mushroom_log', ing: [['hardwood', 3], ['fiber', 10], ['mushroom', 1]] },
  { id: 'tapper', out: 'tapper', ing: [['wood', 25], ['copper', 2]] },
  { id: 'grow_tank', out: 'grow_tank', ing: [['copper', 4], ['quartz', 2], ['stone', 20]] },
  { id: 'worm_bin', out: 'worm_bin', ing: [['wood', 30], ['fiber', 20]] },
  { id: 'tour_sign', out: 'tour_sign', n: 3, ing: [['wood', 6]] },
  { id: 'herbal_spray', out: 'herbal_spray', n: 3, ing: [['wild_garlic', 1], ['dandelion', 1]] },
  { id: 'lava_board', out: 'lava_board', ing: [['stone', 50], ['fire_quartz', 1], ['hardwood', 5]] },
];

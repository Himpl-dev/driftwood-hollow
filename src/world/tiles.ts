export const T = {
  Void: 0, Grass: 1, Grass2: 2, Path: 3, Sand: 4, Water: 5, Shallow: 6, Wood: 7, Stone: 8, Tilled: 9,
  Cliff: 10, Flower: 11, Bridge: 12, Rail: 13, Platform: 14, MineFloor: 15, MineWall: 16, Carpet: 17,
  Wall: 18, DeepSea: 19, Cobble: 20, DarkGrass: 21, Dock: 22, Seabed: 23, Reef: 24, Waterfall: 25,
  HiddenCliff: 26, Ditch: 27, Cloud: 28,
} as const;

export const SOLID = new Set<number>([T.Void, T.Cloud, T.Water, T.Shallow, T.Cliff, T.MineWall, T.Wall, T.DeepSea, T.Reef, T.Waterfall]);
export const FISHABLE = new Set<number>([T.Water, T.Shallow, T.DeepSea]);
export const TILLABLE = new Set<number>([T.Grass, T.Grass2, T.DarkGrass, T.Flower, T.Path]);
export const LAND = new Set<number>([T.Grass, T.Grass2, T.Sand, T.DarkGrass, T.Flower, T.Path]);

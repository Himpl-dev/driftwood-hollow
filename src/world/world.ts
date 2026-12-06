import { GameMap } from './map';
import { T } from './tiles';
import { RNG } from '../core/rng';
import { buildStation, buildTown, buildFarm, buildBeach, buildForest, buildMountain, buildInterior, seasonalDecor, decorateFestival, addMerchantCart, townExtras, DOORS } from './build';
import { buildMine, buildIsland, buildOcean, buildDive, CHAIN_SEEDS } from './procgen';
import { festivalOn } from '../data/calendar';
import { buildKingdom, buildSky } from './build4';
import { buildTrench, buildVolcano, VOLCANO_SEED, MOD_MAPS, buildModMap, addModDoors, addSanctuary } from './build5';
import { buildLand, ensureLandGates, buildLavaCave, buildAbyss, placeDiaryPage } from './build6';

const GRASSY = new Set<number>([T.Grass, T.Grass2, T.DarkGrass, T.Flower]);
const OUTDOOR = ['station', 'town', 'beach', 'forest', 'mountain'];

/** Maps whose changes are kept between days (and in the save file). */
export function isPersistent(id: string) {
  if (id === 'greenhouse' || id === 'cellar' || id === 'mushcave' || id === 'kingdom' || id.startsWith('land_')) return true;
  const m = /^island:(\d+)$/.exec(id);
  return !!m && CHAIN_SEEDS.includes(+m[1]);
}

export class World {
  maps = new Map<string, GameMap>();
  constructor(public s: any) {}

  init() {
    this.maps.clear();
    const farm = buildFarm(this.s.farmType || 'standard');
    if (this.s.farmMap) {
      farm.restore(this.s.farmMap);
      this.ensureFarmStructures(farm);
    }
    ensureLandGates(farm, this.s);
    this.maps.set('farm', farm);
    this.buildOutdoors();
  }

  /** Older saves predate the greenhouse and mine carts: add them to the restored farm. */
  ensureFarmStructures(farm: GameMap) {
    const clear = (x: number, y: number, w: number, h: number) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) { const o = farm.objAt(xx, yy); if (o && o.kind !== 'building') farm.remove(o); } };
    if (!farm.objs.some((o) => o.kind === 'building' && o.data?.farmB === 'greenhouse')) {
      clear(50, 10, 7, 6);
      farm.add('building', 50, 10, { w: 7, h: 5, data: { style: 'greenhouse', farmB: 'greenhouse', door: { x: 53, y: 14 }, to: 'greenhouse' } });
      farm.set(53, 15, T.Path);
    }
    if (!farm.objs.some((o) => o.kind === 'minecart')) { clear(62, 24, 2, 1); farm.add('minecart', 62, 24, { w: 2, h: 1, data: { stop: 'farm' } }); }
    DOORS.greenhouse = { map: 'farm', x: 53, y: 15 };
  }

  buildOutdoors() {
    const builders: Record<string, () => GameMap> = { station: buildStation, town: buildTown, beach: buildBeach, forest: buildForest, mountain: buildMountain };
    const fest = festivalOn(this.s.season, this.s.day);
    const dow = (this.s.day - 1) % 7;
    for (const id of OUTDOOR) {
      const m = builders[id]();
      seasonalDecor(m, this.s);
      if (fest && fest.map === id) decorateFestival(m, fest);
      if (id === 'station' && dow === 4) addMerchantCart(m);
      townExtras(m, this.s);
      addModDoors(m); addSanctuary(m, this.s); placeDiaryPage(m, this.s);
      // make sure every villager standing spot is walkable (no tree or bush on it)
      for (const sp of Object.values(m.spots)) { const o = m.objAt(sp.x, sp.y); if (o && o.kind !== 'building' && o.kind !== 'sign') m.remove(o); }
      this.maps.set(id, m);
      this.spawnForage(m);
    }
  }

  /** Called each morning: resources and forage regrow everywhere except persistent maps. */
  newDay() {
    this.saveAll();
    for (const id of [...this.maps.keys()]) if (id !== 'farm' && !isPersistent(id)) this.maps.delete(id);
    this.buildOutdoors();
    const farm = this.maps.get('farm')!;
    const r = new RNG(this.daySeed() * 3 + 1);
    for (let k = 0; k < 12; k++) {
      const x = r.int(3, farm.w - 4), y = r.int(13, farm.h - 4);
      if (farm.free(x, y) && GRASSY.has(farm.get(x, y))) farm.add('weed', x, y, { hp: 1, data: { v: r.int(0, 2) } });
    }
    for (const o of farm.objs.filter((o) => o.kind === 'digspot')) farm.remove(o);
    const vs = farm.spots.visit; if (vs) { const o = farm.objAt(vs.x, vs.y); if (o && (o.kind === 'weed' || o.kind === 'rock' || o.kind === 'forage')) farm.remove(o); }
    for (let k = 0; k < 2; k++) {
      const x = r.int(3, farm.w - 4), y = r.int(13, farm.h - 4);
      if (farm.free(x, y) && GRASSY.has(farm.get(x, y))) farm.add('digspot', x, y, { solid: false });
    }
    // farm layout bonuses
    const type = this.s.farmType || 'standard';
    if (type === 'hilltop') {
      for (let k = 0; k < 6; k++) {
        const x = r.int(4, 24), y = r.int(37, 50);
        if (farm.free(x, y) && farm.get(x, y) === T.Stone) { const ore = r.pick(['copper', 'copper', 'iron', 'iron', 'coal', 'gold', null]); farm.add('rock', x, y, { hp: ore === 'gold' ? 5 : ore === 'iron' ? 4 : 3, data: { ore } }); }
      }
    }
    if (type === 'forest') {
      const items = [['wild_garlic', 'mushroom'], ['sweetberry', 'mushroom'], ['hazelnut', 'chanterelle', 'blackberry'], ['holly', 'winter_root']][this.s.season];
      for (let k = 0; k < 6; k++) { const x = r.int(3, 66), y = r.int(3, 51); if (farm.free(x, y) && GRASSY.has(farm.get(x, y))) farm.add('forage', x, y, { solid: false, data: { item: r.pick(items) } }); }
      for (let k = 0; k < 2; k++) { const x = r.int(3, 66), y = r.int(3, 8); if (farm.free(x, y) && GRASSY.has(farm.get(x, y))) farm.add('stump', x, y, { hp: 10, data: { big: true } }); }
    }
  }

  daySeed() { return (this.s.year * 112 + this.s.season * 28 + this.s.day) * 7919 + this.s.seed; }

  spawnForage(m: GameMap) {
    const f = m.meta.forage; if (!f) return;
    const r = new RNG(this.daySeed() + m.id.length * 101 + m.w);
    const items: string[] = f.items[this.s.season];
    const [x0, y0, x1, y1] = f.area;
    let n = f.n, tries = n * 30;
    while (n > 0 && tries-- > 0) {
      const x = r.int(x0, x1), y = r.int(y0, y1);
      const t = m.get(x, y);
      if (!m.free(x, y) || (f.sand ? t !== T.Sand : !GRASSY.has(t))) continue;
      m.add('forage', x, y, { solid: false, data: { item: r.pick(items) } });
      n--;
    }
    for (let k = 0, placed = 0; k < 60 && placed < 2; k++) {
      const x = r.int(x0, x1), y = r.int(y0, y1);
      if (m.free(x, y) && (GRASSY.has(m.get(x, y)) || m.get(x, y) === T.Sand)) { m.add('digspot', x, y, { solid: false }); placed++; }
    }
  }

  get(id: string): GameMap {
    let m = this.maps.get(id);
    if (m) return m;
    const [kind, a, b] = id.split(':');
    if (kind === 'mine') m = buildMine(+a, this.daySeed(), this.s);
    else if (kind === 'island') m = +a === VOLCANO_SEED ? buildVolcano(this.s) : buildIsland(a, +a, this.s);
    else if (kind === 'trench') m = buildTrench(+a);
    else if (id.startsWith('land_')) m = buildLand(id.slice(5), this.s);
    else if (id === 'lavacave') m = buildLavaCave();
    else if (id === 'abyss') m = buildAbyss(this.s);
    else if (MOD_MAPS.some((x) => x.id === id)) m = buildModMap(MOD_MAPS.find((x) => x.id === id));
    else if (kind === 'ocean') m = buildOcean(this.daySeed(), this.s);
    else if (kind === 'dive') m = buildDive(a, +b, a.startsWith('i'));
    else if (kind === 'kingdom') m = buildKingdom();
    else if (kind === 'sky') m = buildSky(+a, this.s);
    else m = buildInterior(id, this.s)!;
    if (!m) throw new Error('Unknown map ' + id);
    if (isPersistent(id) && this.s.persist?.[id]) m.restore(this.s.persist[id]);
    this.maps.set(id, m);
    return m;
  }

  /** Write the farm and every loaded persistent map into the save state. */
  saveAll() {
    const farm = this.maps.get('farm');
    if (farm) this.s.farmMap = farm.serialize();
    this.s.persist = this.s.persist || {};
    for (const [id, m] of this.maps) if (isPersistent(id)) this.s.persist[id] = m.serialize();
  }

  /** Force an interior (house, coop, barn) to be rebuilt next time it's visited. */
  invalidate(id: string) { this.maps.delete(id); }
  dropDynamic() {
    for (const id of [...this.maps.keys()]) if (/^(mine|dive|sky|trench):/.test(id)) this.maps.delete(id);
  }

  spot(ref: string): { map: string; x: number; y: number } | null {
    const [mapId, name] = ref.split(':');
    if (!name) return null; // e.g. 'away' (a villager who is out of town today)
    let m: GameMap;
    try { m = this.get(mapId); } catch { return null; }
    const sp = m.spots[name];
    return sp ? { map: mapId, x: sp.x, y: sp.y } : null;
  }
}

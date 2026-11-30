import { GameMap } from './map';
import { T } from './tiles';
import { RNG } from '../core/rng';
import { buildStation, buildTown, buildFarm, buildBeach, buildForest, buildMountain, buildInterior, seasonalDecor, decorateFestival } from './build';
import { festivalOn } from '../data/calendar';
import { buildMine, buildIsland, buildOcean, buildDive } from './procgen';

const GRASSY = new Set<number>([T.Grass, T.Grass2, T.DarkGrass, T.Flower]);
const OUTDOOR = ['station', 'town', 'beach', 'forest', 'mountain'];

export class World {
  maps = new Map<string, GameMap>();
  constructor(public s: any) {}

  init() {
    this.maps.clear();
    const farm = buildFarm();
    if (this.s.farmMap) farm.restore(this.s.farmMap);
    this.maps.set('farm', farm);
    this.buildOutdoors();
  }

  buildOutdoors() {
    const builders: Record<string, () => GameMap> = { station: buildStation, town: buildTown, beach: buildBeach, forest: buildForest, mountain: buildMountain };
    const fest = festivalOn(this.s.season, this.s.day);
    for (const id of OUTDOOR) {
      const m = builders[id]();
      seasonalDecor(m, this.s);
      if (fest && fest.map === id) decorateFestival(m, fest);
      // make sure every villager standing spot is walkable (no tree or bush on it)
      for (const sp of Object.values(m.spots)) { const o = m.objAt(sp.x, sp.y); if (o && o.kind !== 'building' && o.kind !== 'sign') m.remove(o); }
      this.maps.set(id, m);
      this.spawnForage(m);
    }
  }

  /** Called each morning: resources and forage regrow everywhere except the farm. */
  newDay() {
    for (const id of [...this.maps.keys()]) if (id !== 'farm') this.maps.delete(id);
    this.buildOutdoors();
    const farm = this.maps.get('farm')!;
    const r = new RNG(this.daySeed() * 3 + 1);
    // a few weeds creep back and dig spots appear on the farm
    for (let k = 0; k < 12; k++) {
      const x = r.int(3, farm.w - 4), y = r.int(13, farm.h - 4);
      if (farm.free(x, y) && GRASSY.has(farm.get(x, y))) farm.add('weed', x, y, { hp: 1, data: { v: r.int(0, 2) } });
    }
    for (const o of farm.objs.filter((o) => o.kind === 'digspot')) farm.remove(o);
    for (let k = 0; k < 2; k++) {
      const x = r.int(3, farm.w - 4), y = r.int(13, farm.h - 4);
      if (farm.free(x, y) && GRASSY.has(farm.get(x, y))) farm.add('digspot', x, y, { solid: false });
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
    else if (kind === 'island') m = buildIsland(a, +a, this.s);
    else if (kind === 'ocean') m = buildOcean(this.daySeed());
    else if (kind === 'dive') m = buildDive(a, +b, a.startsWith('i'));
    else m = buildInterior(id, this.s)!;
    if (!m) throw new Error('Unknown map ' + id);
    this.maps.set(id, m);
    return m;
  }

  /** Force an interior (house, coop, barn) to be rebuilt next time it's visited. */
  invalidate(id: string) { this.maps.delete(id); }
  dropDynamic() {
    for (const id of [...this.maps.keys()]) if (/^(mine|dive):/.test(id)) this.maps.delete(id);
  }

  spot(ref: string): { map: string; x: number; y: number } | null {
    const [mapId, name] = ref.split(':');
    const m = this.get(mapId);
    const sp = m.spots[name];
    return sp ? { map: mapId, x: sp.x, y: sp.y } : null;
  }
}

import { T, SOLID } from './tiles';

export type Dir = 0 | 1 | 2 | 3; // down, left, right, up
export const DV: [number, number][] = [[0, 1], [-1, 0], [1, 0], [0, -1]];

export interface Obj {
  uid: number; kind: string; x: number; y: number; w: number; h: number; solid: boolean;
  hp?: number; data?: any;
}
export interface Warp { x: number; y: number; to: string; tx: number; ty: number; dir?: Dir; }
export interface Spot { x: number; y: number; }

let UID = 1;

export class GameMap {
  tiles: Uint8Array;
  grid: (Obj | null)[];
  objs: Obj[] = [];
  warps: Warp[] = [];
  spots: Record<string, Spot> = {};
  watered = new Set<number>();
  outdoor = true;
  farmable = false;
  area = 'town';
  kind: 'normal' | 'mine' | 'ocean' | 'dive' | 'island' = 'normal';
  floor = 0;
  meta: any = {};
  /** Bumped whenever tiles change, so the renderer knows to redraw its cached ground. */
  ver = 0;

  constructor(public id: string, public name: string, public w: number, public h: number, fill: number = T.Grass) {
    this.tiles = new Uint8Array(w * h).fill(fill);
    this.grid = new Array(w * h).fill(null);
  }
  i(x: number, y: number) { return y * this.w + x; }
  inb(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  get(x: number, y: number): number { return this.inb(x, y) ? this.tiles[this.i(x, y)] : T.Void; }
  set(x: number, y: number, t: number) { if (this.inb(x, y) && this.tiles[this.i(x, y)] !== t) { this.tiles[this.i(x, y)] = t; this.ver++; } }
  fill(x: number, y: number, w: number, h: number, t: number) {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, t);
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, t: number, jitter?: () => number) {
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++)
      for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d <= 1 + (jitter ? (jitter() - 0.5) * 0.4 : 0)) this.set(x, y, t);
      }
  }
  objAt(x: number, y: number): Obj | null { return this.inb(x, y) ? this.grid[this.i(x, y)] : null; }
  free(x: number, y: number, w = 1, h = 1) {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      if (!this.inb(xx, yy) || SOLID.has(this.get(xx, yy)) || this.grid[this.i(xx, yy)]) return false;
    }
    return true;
  }
  add(kind: string, x: number, y: number, opt: Partial<Obj> = {}): Obj {
    const o: Obj = { uid: UID++, kind, x, y, w: 1, h: 1, solid: true, ...opt };
    o.uid = UID++;
    this.objs.push(o);
    this.claim(o);
    return o;
  }
  claim(o: Obj) {
    for (let yy = o.y; yy < o.y + o.h; yy++) for (let xx = o.x; xx < o.x + o.w; xx++) {
      if (!this.inb(xx, yy)) continue;
      if (o.data?.door && o.data.door.x === xx && o.data.door.y === yy) continue;
      this.grid[this.i(xx, yy)] = o;
    }
  }
  remove(o: Obj) {
    const k = this.objs.indexOf(o);
    if (k >= 0) this.objs.splice(k, 1);
    for (let yy = o.y; yy < o.y + o.h; yy++) for (let xx = o.x; xx < o.x + o.w; xx++)
      if (this.inb(xx, yy) && this.grid[this.i(xx, yy)] === o) this.grid[this.i(xx, yy)] = null;
  }
  solidAt(x: number, y: number) {
    if (!this.inb(x, y)) return true;
    if (SOLID.has(this.tiles[this.i(x, y)])) return true;
    const o = this.grid[this.i(x, y)];
    return !!(o && o.solid);
  }
  warpAt(x: number, y: number) { return this.warps.find((w) => w.x === x && w.y === y); }
  warp(x: number, y: number, to: string, tx: number, ty: number, dir: Dir = 0) { this.warps.push({ x, y, to, tx, ty, dir }); }
  /** Warp every tile on a straight edge segment, offsetting target coords along the segment. */
  edge(x0: number, y0: number, x1: number, y1: number, to: string, tx: number, ty: number, dir: Dir) {
    const horiz = y0 === y1;
    const n = horiz ? x1 - x0 : y1 - y0;
    for (let k = 0; k <= n; k++) {
      if (horiz) this.warp(x0 + k, y0, to, tx + k, ty, dir);
      else this.warp(x0, y0 + k, to, tx, ty + k, dir);
    }
  }
  spot(name: string, x: number, y: number) { this.spots[name] = { x, y }; }

  serialize() {
    return {
      tiles: Array.from(this.tiles),
      objs: this.objs.map(({ uid, ...o }) => o),
      watered: Array.from(this.watered),
    };
  }
  restore(d: any) {
    this.tiles = Uint8Array.from(d.tiles); this.ver++;
    this.objs = []; this.grid.fill(null);
    for (const o of d.objs) this.add(o.kind, o.x, o.y, o);
    this.watered = new Set(d.watered || []);
  }
}

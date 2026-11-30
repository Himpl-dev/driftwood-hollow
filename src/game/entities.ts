import type { NpcDef } from '../data/npcs';
import type { GameMap } from '../world/map';
import type { AnimalState } from './state';

export class Npc {
  map = ''; x = 0; y = 0; dir = 0; frame = 0; anim = 0; moving = false;
  path: { x: number; y: number }[] = [];
  targetKey = ''; freeze = 0; wanderT = 3;
  emote: { type: string; t: number } | null = null;
  constructor(public def: NpcDef) {}
  get tx() { return Math.floor(this.x / 16); }
  get ty() { return Math.floor((this.y - 1) / 16); }
  place(map: string, tx: number, ty: number) { this.map = map; this.x = tx * 16 + 8; this.y = ty * 16 + 14; this.path = []; }
}

export interface AnimalEnt { a: AnimalState; x: number; y: number; dir: number; frame: number; anim: number; tx: number; ty: number; wait: number; }
export interface PetEnt { x: number; y: number; dir: number; frame: number; anim: number; wait: number; tx: number; ty: number; }
export interface CreatureEnt { id: string; x: number; y: number; tx: number; ty: number; wait: number; }
export interface Enemy { type: string; x: number; y: number; hp: number; maxHp: number; speed: number; dmg: number; hurt: number; kx: number; ky: number; wander: number; wx: number; wy: number; }
export interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; col: string; size: number; grav: number; }
export interface Floater { x: number; y: number; text: string; life: number; col: string; }
export interface Streak { sx: number; sy: number; tx: number; ty: number; t: number; dur: number; tile: { x: number; y: number }; }

export const ENEMY_STATS: Record<string, { hp: number; speed: number; dmg: number }> = {
  puff: { hp: 4, speed: 28, dmg: 8 },
  snapper: { hp: 9, speed: 34, dmg: 12 },
  imp: { hp: 16, speed: 44, dmg: 18 },
  crab: { hp: 7, speed: 30, dmg: 10 },
  frostsnap: { hp: 12, speed: 36, dmg: 14 },
  magma: { hp: 14, speed: 40, dmg: 16 },
  shard: { hp: 20, speed: 46, dmg: 20 },
  golem: { hp: 160, speed: 22, dmg: 22 },
  wisp: { hp: 24, speed: 40, dmg: 18 },
};

/** Breadth-first path on the tile grid. Returns tile steps (excluding start) or null. */
export function findPath(m: GameMap, sx: number, sy: number, tx: number, ty: number, maxNodes = 6000): { x: number; y: number }[] | null {
  if (sx === tx && sy === ty) return [];
  const W = m.w;
  const prev = new Int32Array(m.w * m.h).fill(-1);
  const start = sy * W + sx, goal = ty * W + tx;
  prev[start] = start;
  const q = [start]; let head = 0;
  while (head < q.length && head < maxNodes) {
    const c = q[head++];
    if (c === goal) break;
    const x = c % W, y = (c / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!m.inb(nx, ny)) continue;
      const n = ny * W + nx;
      if (prev[n] !== -1) continue;
      if (n !== goal && (m.solidAt(nx, ny) || m.warpAt(nx, ny))) continue;
      prev[n] = c; q.push(n);
    }
  }
  if (prev[goal] === -1) return null;
  const out: { x: number; y: number }[] = [];
  for (let c = goal; c !== start; c = prev[c]) out.push({ x: c % W, y: (c / W) | 0 });
  return out.reverse();
}

// Procedural sprites, part 6: crop diseases, the greenhouse climate panel, gates to new land, horses, farm-event
// tables, the show board, fête stalls, the sky post, the abyss gate and its guardian, the lava cave and forge.
import { R, disc, oval, shade } from './art';
import type { C, Env } from './art';
import type { Obj } from '../world/map';

const DISEASE_COL: Record<string, string> = { rust: '#c0602a', mildew: '#e8ecf0', blight: '#3a2a20' };
export function drawDisease(c: C, kind: string, x: number, y: number) {
  const col = DISEASE_COL[kind] || '#888';
  for (const [dx, dy] of [[4, -3], [9, -6], [11, 0], [6, 2], [2, -7]]) R(c, x + dx, y + dy, 2, 2, col);
}
/** A horse, drawn standing (dir 0 down, 1 left, 2 right, 3 up). */
export function drawHorse(c: C, x: number, y: number, dir: number, frame: number, coat = '#8a5a30') {
  x = Math.round(x); y = Math.round(y);
  const mane = shade(coat, -0.35), leg = Math.floor(frame) % 2;
  oval(c, x, y - 1, 9, 2, 'rgba(0,0,0,0.2)');
  if (dir === 1 || dir === 2) {
    const f = dir === 1 ? -1 : 1;
    R(c, x - 8, y - 12, 16, 7, coat); R(c, x - 7, y - 5, 2, 5 - leg, shade(coat, -0.2)); R(c, x - 3, y - 5, 2, 4 + leg, shade(coat, -0.2)); R(c, x + 2, y - 5, 2, 5 - leg, shade(coat, -0.2)); R(c, x + 6, y - 5, 2, 4 + leg, shade(coat, -0.2));
    R(c, x + f * 8 - (f < 0 ? 4 : 0), y - 19, 4, 9, coat); R(c, x + f * 10 - (f < 0 ? 4 : 0), y - 20, 5, 4, coat); R(c, x + f * 8 - (f < 0 ? 4 : 0), y - 19, 2, 8, mane);
    R(c, x - f * 9 - (f > 0 ? 1 : 0), y - 12, 2, 7, mane); R(c, x + f * 12 - (f < 0 ? 2 : 0), y - 19, 1, 1, '#1a1a1a');
  } else {
    R(c, x - 4, y - 14, 8, 10, coat); R(c, x - 4, y - 4, 2, 4 - leg, shade(coat, -0.2)); R(c, x + 2, y - 4, 2, 4 + leg, shade(coat, -0.2));
    R(c, x - 3, y - (dir === 3 ? 18 : 21), 6, 7, coat); R(c, x - 1, y - (dir === 3 ? 19 : 22), 2, 8, mane);
    if (dir === 0) { R(c, x - 2, y - 18, 1, 1, '#1a1a1a'); R(c, x + 1, y - 18, 1, 1, '#1a1a1a'); }
  }
}

export function drawObj6(c: C, o: Obj, x: number, y: number, env: Env): boolean {
  const d = o.data || {};
  switch (o.kind) {
    case 'zonepanel': R(c, x + 2, y + 1, 12, 13, '#5a5a60'); R(c, x + 3, y + 2, 10, 5, '#1a2a2a'); for (let i = 0; i < 3; i++) disc(c, x + 4 + i * 4, y + 10, 1, ['#ff8a3a', '#6ac04a', '#9ad0ff'][i]); R(c, x + 4, y + 3, 8, 1, '#9affe8'); return true;
    case 'landgate': { const W = o.w * 16; R(c, x, y + 2, 2, 14, '#7a5230'); R(c, x + W - 2, y + 2, 2, 14, '#7a5230'); for (let i = 0; i < 3; i++) R(c, x + 2, y + 4 + i * 4, W - 4, 2, '#a07040'); R(c, x + W / 2 - 6, y - 6, 12, 6, '#f0e8d0'); R(c, x + W / 2 - 6, y - 6, 12, 1, '#7a5230'); return true; }
    case 'horse': drawHorse(c, x + 8, y + 14, d.dir ?? 2, Math.floor(env.t * 2) % 2 === 0 ? 0 : 0, d.coat); if (d.groomed) { R(c, x + 2, y - 10, 1, 1, '#ffffff'); R(c, x + 14, y - 6, 1, 1, '#ffffff'); } return true;
    case 'stable': R(c, x, y - 10, o.w * 16, 26, '#9a5a3a'); for (let i = 0; i < o.w * 16; i += 3) R(c, x + i, y - 10, 1, 26, '#7a4a2a'); for (let i = 0; i < 6; i++) R(c, x - 2 + i, y - 16 + i, o.w * 16 + 4 - i * 2, 1, '#5a3a2a'); R(c, x + o.w * 8 - 5, y + 2, 10, 14, '#3a2418'); return true;
    case 'eventtable': {
      const W = o.w * 16; R(c, x + 1, y + 4, W - 2, 4, '#a0703a'); R(c, x + 2, y + 8, 2, 8, '#6a4a2a'); R(c, x + W - 4, y + 8, 2, 8, '#6a4a2a');
      if (d.kind === 'pressing') { R(c, x + 4, y - 6, 8, 10, '#7a5230'); R(c, x + 6, y - 9, 4, 3, '#9aa0a8'); disc(c, x + 18, y + 2, 2, '#d8302a'); disc(c, x + 22, y + 3, 2, '#5aa040'); }
      else if (d.kind === 'carving') { for (let i = 0; i < 3; i++) { oval(c, x + 6 + i * 9, y + 2, 4, 3, '#f08a2a'); if (i < 2) R(c, x + 4 + i * 9, y + 1, 4, 1, env.night ? '#ffe06a' : '#5a2a0a'); } }
      else { R(c, x + 4, y - 2, 10, 5, '#f4f0e8'); R(c, x + 18, y - 3, 3, 6, '#c0c0c8'); }
      return true;
    }
    case 'showboard': R(c, x + 2, y - 8, 12, 14, '#3a5a8a'); R(c, x + 3, y - 7, 10, 6, '#f0e8d0'); for (let i = 0; i < 3; i++) R(c, x + 4, y - 6 + i * 2, 8, 1, '#7a7a7a'); disc(c, x + 8, y + 2, 2, '#ffd23a'); R(c, x + 7, y + 6, 2, 10, '#5a3a20'); return true;
    case 'fetegame': {
      const W = o.w * 16, col = ['#e04a3a', '#3a6aaa', '#5aa040', '#e0b040', '#8a4aa0'][d.v || 0];
      R(c, x + 1, y + 2, W - 2, 12, '#a0703a'); for (let i = 0; i < W; i += 4) R(c, x + i, y - 8, 4, 5, (i / 4) % 2 ? col : '#ffffff');
      R(c, x + 4, y - 2, W - 8, 3, '#f0e8d0'); return true;
    }
    case 'skypost': R(c, x + 3, y - 6, 10, 20, '#3a6aaa'); R(c, x + 3, y - 6, 10, 3, '#5a8ac8'); R(c, x + 5, y - 1, 6, 4, '#f0e8d0'); R(c, x + 6, y + 8, 4, 6, '#1a2a4a'); return true;
    case 'skymailbox': R(c, x + 7, y + 2, 2, 12, '#5a3a20'); R(c, x + 3, y - 4, 10, 7, d.done ? '#7a7a8a' : '#e04a3a'); R(c, x + 3, y - 4, 10, 2, shade(d.done ? '#7a7a8a' : '#e04a3a', 0.2)); if (!d.done && Math.floor(env.t * 2) % 2 === 0) R(c, x + 12, y - 8, 2, 4, '#ffd23a'); return true;
    case 'abyssgate': { const W = o.w * 16; R(c, x, y - 8, W, 22, '#1a1a3a'); oval(c, x + W / 2, y + 4, W / 2 - 3, 8, '#000008'); for (let i = 0; i < 4; i++) disc(c, x + 4 + i * (W - 8) / 3, y - 8, 2, '#9affe8'); return true; }
    case 'cavemouth': R(c, x, y - 6, 32, 22, '#3a2a2a'); oval(c, x + 16, y + 8, 11, 9, '#140808'); c.globalAlpha = 0.5 + Math.sin(env.t * 2) * 0.2; oval(c, x + 16, y + 12, 8, 3, '#ff6a2a'); c.globalAlpha = 1; return true;
    case 'oforge': R(c, x + 1, y - 4, 14, 18, '#2a2030'); R(c, x + 3, y + 2, 10, 6, '#ff6a2a'); R(c, x + 5, y + 3, 6, 3, '#ffe060'); R(c, x + 5, y - 10, 6, 6, '#3a3040'); return true;
    case 'trophycase': R(c, x + 1, y - 6, 14, 20, '#7a5230'); c.globalAlpha = 0.4; R(c, x + 2, y - 5, 12, 14, '#d8f0ff'); c.globalAlpha = 1; R(c, x + 6, y, 4, 4, '#ffd23a'); return true;
  }
  return false;
}
export function drawEnemy6(c: C, type: string, x: number, y: number, t: number, hurt: boolean): boolean {
  if (type !== 'guardian') return false;
  const b = Math.round(Math.sin(t * 1.5) * 3), col = hurt ? '#ffffff' : '#2a3a6a';
  for (let i = 0; i < 5; i++) oval(c, x - 14 + i * 7, y - 6 + Math.round(Math.sin(t * 2 + i) * 2), 5, 4, hurt ? '#ffffff' : '#1a2a4a');
  oval(c, x, y - 16 + b, 12, 10, col); oval(c, x, y - 18 + b, 9, 6, hurt ? '#ffffff' : '#3a5a9a');
  disc(c, x - 4, y - 19 + b, 2, '#9affe8'); disc(c, x + 4, y - 19 + b, 2, '#9affe8');
  for (let i = -1; i <= 1; i++) R(c, x + i * 6, y - 30 + b, 2, 6, '#9affe8');
  return true;
}
export function icon6(c: C, icon: string, a: string, b: string): boolean {
  if (icon !== 'whistle') return false;
  R(c, 3, 7, 9, 4, a); disc(c, 12, 9, 2, a); R(c, 5, 8, 2, 1, '#3a3a3a'); R(c, 1, 8, 2, 2, b); return true;
}

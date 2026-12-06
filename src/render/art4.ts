// Procedural sprites, part 4: cold frames & shade cloth, irrigation ditches, mushroom logs, tree tappers,
// the hot-air balloon, sky-island clouds, fossil digs, the cinema, the newsstand, the underwater kingdom,
// the Lumiwing, tourists' luggage and the icons for all of it.
import { R, disc, oval, shade } from './art';
import type { C, Env } from './art';
import type { Obj } from '../world/map';
import { T } from '../world/tiles';

// ---------- tiles ----------
export function tile4(c: C, t: number, v: number, season: number): boolean {
  if (t === T.Ditch) {
    const bank = season === 3 ? '#8a7a6a' : '#6a4a2a';
    R(c, 0, 0, 16, 16, bank);
    R(c, 2, 0, 12, 16, shade(bank, -0.2));
    R(c, 4, 0, 8, 16, season === 3 ? '#b8d8f0' : '#4a8ac8');
    R(c, 5, (v * 4) % 16, 2, 1, '#9ad0ff'); R(c, 9, (v * 4 + 8) % 16, 2, 1, '#9ad0ff');
    for (let y = 1; y < 16; y += 5) R(c, 1, y + (v % 2), 1, 2, '#4a8a3a');
    return true;
  }
  if (t === T.Cloud) {
    R(c, 0, 0, 16, 16, '#9cc8f0');
    disc(c, 4 + v, 6, 4, '#e8f4ff'); disc(c, 11 - v, 10, 5, '#f4faff'); disc(c, 8, 4 + v, 3, '#ffffff');
    return true;
  }
  return false;
}

// ---------- overlays on existing objects ----------
/** Cold frame (glass box) or shade cloth (green net on poles) over a crop. */
export function drawCover(c: C, kind: string, x: number, y: number) {
  if (kind === 'frame') {
    c.globalAlpha = 0.45; R(c, x + 1, y - 2, 14, 15, '#d8f0ff'); c.globalAlpha = 1;
    R(c, x + 1, y - 2, 14, 1, '#8a6a3a'); R(c, x + 1, y + 12, 14, 2, '#8a6a3a'); R(c, x + 1, y - 2, 1, 15, '#8a6a3a'); R(c, x + 14, y - 2, 1, 15, '#8a6a3a');
    R(c, x + 3, y, 3, 1, '#ffffff');
  } else {
    R(c, x + 1, y - 6, 1, 20, '#8a6a3a'); R(c, x + 14, y - 6, 1, 20, '#8a6a3a');
    c.globalAlpha = 0.6; R(c, x, y - 7, 16, 4, '#2a5a3a'); c.globalAlpha = 1;
    for (let i = 0; i < 16; i += 3) R(c, x + i, y - 7, 1, 4, '#1a3a2a');
  }
}
/** A crop that has gone to seed: fluffy white seed heads. */
export function drawSeeded(c: C, x: number, y: number, t: number) {
  for (const [dx, dy] of [[4, -6], [9, -8], [12, -4]]) { disc(c, x + dx, y + dy + Math.round(Math.sin(t * 2 + dx) * 0.6), 2, '#f4f0e0'); R(c, x + dx, y + dy + 2, 1, 4, '#9a8a5a'); }
}
export function drawHeirloomMark(c: C, x: number, y: number) { R(c, x + 13, y + 11, 2, 2, '#ffd23a'); R(c, x + 12, y + 12, 4, 1, '#ffd23a'); }
/** A tapper and bucket on a tree trunk. */
export function drawTap(c: C, x: number, y: number, full: boolean) {
  R(c, x + 6, y + 2, 4, 1, '#9aa0a8'); R(c, x + 5, y + 4, 6, 6, '#7a8088'); R(c, x + 5, y + 4, 6, 1, '#b0b8c0');
  if (full) R(c, x + 6, y + 5, 4, 2, '#b8701a');
}

// ---------- objects ----------
export function drawObj4(c: C, o: Obj, x: number, y: number, env: Env): boolean {
  const d = o.data || {};
  switch (o.kind) {
    case 'mushlog': {
      R(c, x + 1, y + 7, 14, 7, '#6a4a2a'); R(c, x + 1, y + 7, 14, 2, '#8a6238'); oval(c, x + 2, y + 10, 2, 3, '#c09060'); oval(c, x + 14, y + 10, 2, 3, '#c09060');
      const n = d.ready ? 3 : Math.min(2, d.days || 0);
      for (let i = 0; i < n; i++) { const mx = x + 4 + i * 4; R(c, mx + 1, y + 4, 1, 3, '#e8e0d0'); oval(c, mx + 1, y + 4, 2, 1, d.ready === 'truffle' ? '#5a3a2a' : d.ready === 'chanterelle' ? '#f0a030' : '#d8c0a0'); }
      return true;
    }
    case 'balloon': {
      const bob = Math.round(Math.sin(env.t * 1.3) * 2);
      R(c, x + 10, y + 14, 12, 10, '#8a5a30'); R(c, x + 10, y + 14, 12, 2, '#a07040');
      for (const lx of [11, 20]) R(c, x + lx, y - 2 + bob, 1, 16 - bob, '#5a4a3a');
      oval(c, x + 16, y - 14 + bob, 13, 15, '#e04a3a');
      for (let i = -2; i <= 2; i++) R(c, x + 16 + i * 5, y - 27 + bob, 2, 26, i % 2 ? '#ffd23a' : '#e04a3a');
      oval(c, x + 12, y - 20 + bob, 3, 5, 'rgba(255,255,255,0.35)');
      return true;
    }
    case 'fossildig': {
      R(c, x + 1, y + 4, 14, 11, d.dug ? '#8a6a4a' : '#a08060'); R(c, x + 1, y + 4, 14, 1, '#6a4a2a');
      R(c, x, y + 2, 1, 14, '#c0a070'); R(c, x + 15, y + 2, 1, 14, '#c0a070'); R(c, x, y + 2, 16, 1, '#e8e0a0');
      if (!d.dug) { R(c, x + 5, y + 9, 5, 1, '#f0e8d0'); R(c, x + 9, y + 8, 1, 3, '#f0e8d0'); }
      return true;
    }
    case 'cinema': {
      const W = o.w * 16;
      R(c, x, y - 16, W, 30, '#5a2a4a'); R(c, x + 2, y - 14, W - 4, 8, '#ffe9a0');
      for (let i = 0; i < W - 4; i += 4) disc(c, x + 3 + i, y - 15, 1, Math.floor(env.t * 4 + i) % 3 ? '#ffd23a' : '#fff8e0');
      for (let i = 0; i < 6; i++) R(c, x + 5 + i * 4, y - 12, 2, 4, '#5a2a4a');
      R(c, x + W / 2 - 5, y + 2, 10, 12, '#2a1020'); R(c, x + 4, y - 4, 8, 10, '#e8c8a0'); R(c, x + W - 12, y - 4, 8, 10, '#e8c8a0');
      return true;
    }
    case 'newsstand': R(c, x + 2, y + 2, 12, 12, '#3a6a4a'); R(c, x + 2, y + 2, 12, 2, '#5a8a6a'); R(c, x + 4, y + 5, 8, 6, '#f0ece0'); for (let i = 0; i < 3; i++) R(c, x + 5, y + 6 + i * 2, 6, 1, '#7a7a7a'); return true;
    case 'clamlight': {
      oval(c, x + 8, y + 11, 6, 3, '#c8a8d0'); oval(c, x + 8, y + 8 - (d.lit ? 3 : 0), 6, 3, '#e0c8e8');
      if (d.lit) { disc(c, x + 8, y + 9, 2, '#ffffff'); c.globalAlpha = 0.3; disc(c, x + 8, y + 8, 7, '#9affe8'); c.globalAlpha = 1; }
      if (d.hint && Math.floor(env.t * 2) % 2 === 0) disc(c, x + 8, y + 9, 2, '#9affe8');
      return true;
    }
    case 'throne': R(c, x + 2, y - 10, 28, 26, '#3a9a9a'); R(c, x + 4, y - 8, 24, 10, '#5ac0c0'); R(c, x + 8, y + 2, 16, 8, '#2a7a7a'); disc(c, x + 16, y - 12, 3, '#ffd23a'); for (const px of [3, 27]) R(c, x + px, y - 16, 3, 8, '#9affe8'); return true;
    case 'merfolk': {
      const b = Math.round(Math.sin(env.t * 2 + o.x) * 1.5);
      oval(c, x + 8, y + 10 + b, 4, 5, '#3ac0b0'); R(c, x + 5, y + 14 + b, 6, 2, '#2a9a8a');
      disc(c, x + 8, y + 3 + b, 3, '#f0c8a0'); R(c, x + 5, y + b, 6, 2, d.hair || '#5a3a8a'); R(c, x + 7, y + 3 + b, 1, 1, '#1a1a2a'); R(c, x + 9, y + 3 + b, 1, 1, '#1a1a2a');
      return true;
    }
    case 'current': { for (let i = 0; i < 3; i++) { const k = (env.t * 1.5 + i / 3) % 1; const [dx, dy] = [[0, 1], [-1, 0], [1, 0], [0, -1]][d.dir || 0]; R(c, x + 7 + dx * (k * 12 - 6), y + 7 + dy * (k * 12 - 6), 2, 2, 'rgba(220,245,255,0.7)'); } return true; }
    case 'skychest': R(c, x + 2, y + 5, 12, 9, d.open ? '#8a8aa0' : '#c8c8e0'); R(c, x + 2, y + 5, 12, 3, '#e8e8ff'); R(c, x + 7, y + 7, 2, 3, '#ffd23a'); return true;
    case 'reefgate': { const W = o.w * 16; for (let i = 0; i < W; i += 4) R(c, x + i, y - 6, 3, 22, i % 8 ? '#e8708a' : '#ff9ab0'); disc(c, x + W / 2, y + 4, 3, '#9affe8'); return true; }
    case 'telescope_post': R(c, x + 7, y + 4, 2, 12, '#5a4a3a'); R(c, x + 3, y, 10, 4, '#d0a040'); R(c, x + 11, y - 1, 3, 3, '#a07010'); return true;
    case 'briarplot': {
      const W = o.w * 16, H = o.h * 16;
      R(c, x, y, W, H, '#7a4f2c'); for (let i = 0; i < W; i += 8) for (let j = 0; j < H; j += 8) { R(c, x + i + 2, y + j + 2, 4, 4, '#6a4224'); R(c, x + i + 3, y + j - 2, 2, 5, env.season === 3 ? '#c8d0d8' : '#5aaa40'); }
      return true;
    }
  }
  return false;
}

// ---------- creature ----------
export function drawCreature4(c: C, id: string, x: number, y: number, t: number): boolean {
  if (id !== 'lumiwing') return false;
  const fy = y - 12 + Math.round(Math.sin(t * 2) * 3);
  const wf = Math.sin(t * 14) * 3;
  c.globalAlpha = 0.6; oval(c, x - 5, fy - 1, 4, 3 + Math.round(Math.abs(wf)), '#c8d8ff'); oval(c, x + 5, fy - 1, 4, 3 + Math.round(Math.abs(wf)), '#c8d8ff'); c.globalAlpha = 1;
  oval(c, x, fy, 3, 4, '#3a3a7a'); disc(c, x, fy - 3, 2, '#5a5aa0'); R(c, x - 1, fy - 4, 1, 1, '#ffffff'); R(c, x + 1, fy - 4, 1, 1, '#ffffff');
  for (let i = 0; i < 3; i++) R(c, x - 2 + i * 2, fy + 1 + (i % 2), 1, 1, '#fff4a0');
  c.globalAlpha = 0.25; disc(c, x, fy, 7, '#9affe8'); c.globalAlpha = 1;
  return true;
}

// ---------- icons ----------
export function icon4(c: C, icon: string, a: string, b: string): boolean {
  switch (icon) {
    case 'coldframe': c.globalAlpha = 0.6; R(c, 2, 4, 12, 10, a); c.globalAlpha = 1; R(c, 2, 4, 12, 1, b); R(c, 2, 13, 12, 2, b); R(c, 2, 4, 1, 10, b); R(c, 13, 4, 1, 10, b); R(c, 6, 10, 1, 3, '#5aa040'); R(c, 9, 9, 1, 4, '#5aa040'); return true;
    case 'shadecloth': R(c, 2, 3, 1, 12, b); R(c, 13, 3, 1, 12, b); R(c, 1, 2, 14, 5, a); for (let i = 1; i < 15; i += 3) R(c, i, 2, 1, 5, shade(a, -0.3)); R(c, 7, 11, 2, 3, '#5aa040'); return true;
    case 'spade': R(c, 7, 1, 2, 9, b); R(c, 5, 1, 6, 2, b); R(c, 4, 9, 8, 5, a); R(c, 5, 14, 6, 1, a); R(c, 4, 9, 8, 1, shade(a, 0.2)); return true;
    case 'mushlog': R(c, 1, 8, 14, 6, a); oval(c, 2, 11, 1, 3, '#c09060'); R(c, 5, 5, 1, 3, '#e8e0d0'); oval(c, 5, 5, 2, 1, b); R(c, 10, 6, 1, 2, '#e8e0d0'); oval(c, 10, 6, 2, 1, b); return true;
    case 'tapper': R(c, 3, 2, 3, 12, '#7a5230'); R(c, 6, 5, 4, 1, a); R(c, 8, 7, 6, 6, a); R(c, 8, 7, 6, 1, shade(a, 0.2)); R(c, 9, 8, 4, 2, b); return true;
    case 'balloonico': oval(c, 8, 6, 6, 6, a); R(c, 6, 1, 1, 10, b); R(c, 10, 1, 1, 10, b); R(c, 6, 12, 1, 2, '#5a4a3a'); R(c, 10, 12, 1, 2, '#5a4a3a'); R(c, 5, 13, 7, 3, '#8a5a30'); return true;
    case 'bone': R(c, 4, 7, 8, 2, a); disc(c, 3, 6, 2, a); disc(c, 3, 10, 2, a); disc(c, 13, 6, 2, a); disc(c, 13, 10, 2, a); R(c, 4, 9, 8, 1, b); return true;
    case 'bones': R(c, 2, 8, 12, 2, a); for (let i = 0; i < 4; i++) R(c, 4 + i * 2, 5, 1, 6, a); disc(c, 13, 6, 2, a); R(c, 3, 10, 1, 4, b); R(c, 11, 10, 1, 4, b); return true;
  }
  return false;
}

// ---------- tourists (drawn by the effects layer) ----------
export function drawSuitcase(c: C, x: number, y: number, col: string) { R(c, x, y, 6, 5, col); R(c, x + 2, y - 1, 2, 1, '#3a2a1a'); R(c, x, y + 2, 6, 1, shade(col, -0.25)); }

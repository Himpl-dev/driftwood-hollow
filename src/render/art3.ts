// Procedural sprites, part 3: soil guards, hoppers, casks, farm decorations, sunken-city puzzles,
// the market stall, ballot box, bandstand, library, the sea serpent and more icons.
import { R, disc, oval, shade, cached } from './art';
import type { C, Env } from './art';
import type { Obj } from '../world/map';

export const ACH = { count: 0 };

// ---------- buildings ----------
export function special3(style: string, W: number, H: number, _level: number, night: boolean): HTMLCanvasElement | null {
  if (style !== 'library') return null;
  return cached(`lib_${W}_${H}_${night}`, W, H + 24, (c) => {
    const total = H + 24;
    R(c, 3, 22, W - 6, total - 22, '#d8c8a8');
    for (let y = 24; y < total; y += 4) R(c, 3, y, W - 6, 1, '#c8b898');
    // columns
    for (const x of [6, W - 12, Math.floor(W / 2) - 14, Math.floor(W / 2) + 10]) { R(c, x, 24, 5, total - 26, '#f0e8d8'); R(c, x - 1, 22, 7, 3, '#e0d8c8'); }
    // pediment roof
    for (let i = 0; i < 18; i++) R(c, 2 + i, 22 - i, W - 4 - i * 2, 1, i % 4 === 0 ? '#5a4a6a' : '#6a5a7a');
    R(c, 0, 21, W, 3, '#4a3a5a');
    // windows & door
    for (const x of [14, W - 22]) { R(c, x, 30, 8, 10, night ? '#ffe090' : '#a8c8e0'); R(c, x + 3, 30, 1, 10, '#e8e0d0'); }
    const dx = Math.floor(W / 2) - 5; R(c, dx, total - 16, 10, 16, '#6a3a2a'); R(c, dx + 7, total - 8, 1, 1, '#ffd23a');
    // sign
    R(c, Math.floor(W / 2) - 12, 24, 24, 5, '#3a5a8a'); for (let i = 0; i < 7; i++) R(c, Math.floor(W / 2) - 10 + i * 3, 26, 2, 1, '#ffffff');
  });
}

// ---------- objects ----------
export function drawObj3(c: C, o: Obj, x: number, y: number, env: Env): boolean {
  const d = o.data || {};
  switch (o.kind) {
    case 'guard':
      if (d.g === 'ladybird') { R(c, x + 3, y - 4, 10, 18, '#a0703a'); R(c, x + 2, y - 6, 12, 3, '#7a5028'); for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) R(c, x + 5 + k * 4, y - 1 + r * 4, 2, 2, '#3a2a1a'); oval(c, x + 8, y + 1, 2, 2, '#e0302a'); R(c, x + 8, y + 1, 1, 1, '#1a1a1a'); }
      else { oval(c, x + 8, y + 10, 7, 4, '#3a6aa0'); oval(c, x + 8, y + 9, 6, 3, '#5a8ac0'); oval(c, x + 6, y + 7, 3, 2, '#5a9a3a'); R(c, x + 4, y + 5, 1, 1, '#ffd23a'); R(c, x + 7, y + 5, 1, 1, '#ffd23a'); R(c, x + 12, y + 7, 3, 1, '#4a8a3a'); }
      return true;
    case 'hopper': R(c, x + 2, y + 1, 12, 4, '#9a9aa0'); for (let i = 0; i < 5; i++) R(c, x + 3 + i, y + 5 + i, 10 - i * 2, 1, '#7a7a80'); R(c, x + 6, y + 10, 4, 5, '#5a5a60'); R(c, x + 3, y + 2, 10, 1, '#c09050'); return true;
    case 'cask': oval(c, x + 8, y + 9, 7, 6, '#8a5a30'); R(c, x + 2, y + 6, 12, 1, '#4a3a2a'); R(c, x + 2, y + 12, 12, 1, '#4a3a2a'); disc(c, x + 8, y + 9, 2, '#5a3a1a'); if (d.id) { const q = ['#c0c0c0', '#dfe6ee', '#ffd23a', '#c06aff'][d.q || 0]; R(c, x + 12, y + 3, 3, 3, q); } return true;
    case 'farmdecor': return drawDecoration(c, d.d, x, y, env);
    case 'plate': {
      oval(c, x + 8, y + 9, 7, 5, d.down ? '#3a6a6a' : '#7a8a8a'); oval(c, x + 8, y + 8, 6, 4, d.down ? '#4a9a9a' : '#a0b0b0');
      const col = d.down ? '#9affe8' : '#3a4a4a';
      if (d.sym === 'wave') { for (let i = 0; i < 6; i++) R(c, x + 5 + i, y + 8 + (i % 2), 1, 1, col); }
      else if (d.sym === 'sun') { disc(c, x + 8, y + 8, 2, col); R(c, x + 8, y + 5, 1, 1, col); R(c, x + 8, y + 11, 1, 1, col); R(c, x + 5, y + 8, 1, 1, col); R(c, x + 11, y + 8, 1, 1, col); }
      else if (d.sym === 'shell') { for (let i = 0; i < 4; i++) R(c, x + 6 + i, y + 6 + i % 2, 1, 4 - (i % 2), col); R(c, x + 7, y + 10, 3, 1, col); }
      else { disc(c, x + 8, y + 8, 3, col); disc(c, x + 9, y + 7, 2, d.down ? '#4a9a9a' : '#a0b0b0'); }
      return true;
    }
    case 'tablet': R(c, x + 3, y - 6, 10, 18, '#7a8a8a'); R(c, x + 4, y - 5, 8, 16, '#94a4a4'); for (let i = 0; i < 5; i++) R(c, x + 5, y - 3 + i * 3, 6, 1, '#5a6a6a'); R(c, x + 2, y + 11, 12, 3, '#5a6a6a'); return true;
    case 'sealed': R(c, x, y - 10, 16, 26, '#5a6a6a'); R(c, x + 2, y - 8, 12, 22, '#4a5a5a'); for (const [sx, sy, col] of [[5, -4, '#5ab0e0'], [10, -4, '#ffd23a'], [5, 4, '#e8c8a0'], [10, 4, '#c8c8ff']] as [number, number, string][]) R(c, x + sx, y + sy, 2, 2, col); return true;
    case 'stall': {
      const W = o.w * 16;
      R(c, x + 1, y + 2, W - 2, 12, '#a0703a'); R(c, x + 1, y + 2, W - 2, 2, '#c09050');
      for (let i = 0; i < W; i += 4) R(c, x + i, y - 10, 4, 6, (i / 4) % 2 ? '#ffffff' : '#e04a4a');
      R(c, x + 1, y - 4, 1, 6, '#6a4a2a'); R(c, x + W - 2, y - 4, 1, 6, '#6a4a2a');
      for (const [px, col] of [[5, '#e8402a'], [11, '#f2d04a'], [18, '#6ac04a'], [24, '#8a1a3a']] as [number, string][]) if (px < W - 3) disc(c, x + px, y + 1, 2, col);
      return true;
    }
    case 'ballot': R(c, x + 3, y + 2, 10, 12, '#3a5a8a'); R(c, x + 5, y + 2, 6, 1, '#1a2a4a'); R(c, x + 4, y + 6, 8, 3, '#ffffff'); R(c, x + 6, y + 7, 4, 1, '#c04a3a'); R(c, x + 7, y - 2, 3, 4, '#f8f0e0'); return true;
    case 'projectboard': {
      const W = o.w * 16;
      R(c, x + 3, y - 2, 2, 16, '#6a4a2a'); R(c, x + W - 5, y - 2, 2, 16, '#6a4a2a');
      R(c, x + 1, y - 10, W - 2, 14, '#3a5a8a'); R(c, x + 2, y - 9, W - 4, 12, '#4a6aa0');
      for (let i = 0; i < 4; i++) R(c, x + 4 + i * 6, y - 7, 4, 4, '#cfe0f0');
      R(c, x + 4, y - 1, W - 8, 1, '#cfe0f0'); R(c, x + W - 8, y - 9, 4, 3, '#ffd23a');
      return true;
    }
  }
  return false;
}
function drawDecoration(c: C, d: string, x: number, y: number, env: Env) {
  const night = env.s.time >= 1140 || env.s.time < 390;
  switch (d) {
    case 'flower_arch': R(c, x + 1, y - 10, 2, 24, '#6a8a3a'); R(c, x + 13, y - 10, 2, 24, '#6a8a3a'); for (let i = 0; i < 12; i++) R(c, x + 2 + i, y - 12 - Math.round(Math.sin((i / 11) * Math.PI) * 4), 2, 2, '#5aa040'); for (const [fx, fy, col] of [[2, -8, '#ff9ad0'], [6, -15, '#ffd23a'], [10, -15, '#ff9ad0'], [13, -8, '#ffffff'], [2, 0, '#ffd23a'], [13, 2, '#ff9ad0']] as [number, number, string][]) disc(c, x + fx, y + fy, 1, col); return true;
    case 'paper_lantern': R(c, x + 7, y - 8, 2, 22, '#4a3a2a'); oval(c, x + 8, y - 6, 4, 5, night ? '#ffb070' : '#ff6a4a'); R(c, x + 5, y - 11, 6, 1, '#2a2a2a'); R(c, x + 5, y - 1, 6, 1, '#2a2a2a'); if (night) { c.fillStyle = 'rgba(255,190,90,0.25)'; c.fillRect(x, y - 14, 16, 16); } return true;
    case 'pumpkin_lantern': oval(c, x + 8, y + 9, 7, 5, '#f08a2a'); R(c, x + 7, y + 2, 2, 3, '#5a7a2a'); const glow = night ? '#ffe06a' : '#5a2a0a'; R(c, x + 4, y + 7, 2, 2, glow); R(c, x + 10, y + 7, 2, 2, glow); R(c, x + 5, y + 11, 6, 1, glow); return true;
    case 'snowman': disc(c, x + 8, y + 10, 5, '#f8f8ff'); disc(c, x + 8, y + 2, 4, '#ffffff'); R(c, x + 6, y + 1, 1, 1, '#1a1a1a'); R(c, x + 9, y + 1, 1, 1, '#1a1a1a'); R(c, x + 8, y + 3, 3, 1, '#f08a2a'); R(c, x + 5, y - 4, 7, 2, '#2a2a2a'); R(c, x + 6, y - 8, 5, 4, '#2a2a2a'); R(c, x + 5, y + 5, 7, 1, '#e04a3a'); return true;
  }
  return false;
}

// ---------- decor ----------
export function decor3(c: C, d: string, x: number, y: number, W: number, H: number, env: Env): boolean {
  switch (d) {
    case 'libshelf': R(c, x, y - 6, W, H + 6, '#6a4028'); for (let r = 0; r < 3; r++) { R(c, x + 1, y - 5 + r * 7, W - 2, 6, '#3a2418'); for (let k = 0; k < W - 3; k += 2) R(c, x + 2 + k, y - 4 + r * 7, 2, 5, ['#c04a3a', '#3a6aaa', '#e0b040', '#4a8a4a', '#8a4aa0'][(k + r * 3) % 5]); } return true;
    case 'bandstand': {
      R(c, x, y + H - 6, W, 6, '#c8b090'); R(c, x, y + H - 7, W, 1, '#a08a6a');
      for (const px of [1, W - 3, Math.floor(W / 2) - 1]) R(c, px + x, y - 6, 2, H, '#f0e8d8');
      for (let i = 0; i < 8; i++) R(c, x - 2 + i, y - 14 + i, W + 4 - i * 2, 1, i % 2 ? '#c04a3a' : '#f8f0e0');
      R(c, x + Math.floor(W / 2) - 1, y - 18, 2, 4, '#ffd23a');
      if (env.s.time >= 1020 && (env.s.day - 1) % 7 === 6) for (let i = 0; i < 3; i++) { const t = (env.t * 0.8 + i * 0.33) % 1; c.globalAlpha = 1 - t; R(c, x + 8 + i * 12, y - 8 - t * 16, 2, 3, '#3a2a5a'); R(c, x + 10 + i * 12, y - 9 - t * 16, 1, 1, '#3a2a5a'); c.globalAlpha = 1; }
      return true;
    }
    case 'pillar': { const top = (x * 7 + y * 3) % 3 === 0 ? 4 : 18; R(c, x + 2, y + 12, 12, 4, '#7a8a88'); R(c, x + 4, y + 12 - top - 8, 8, top + 8, '#a8b8b4'); R(c, x + 4, y + 12 - top - 8, 2, top + 8, '#c8d8d4'); R(c, x + 10, y + 12 - top - 8, 2, top + 8, '#889894'); R(c, x + 3, y + 12 - top - 10, 10, 2, '#b8c8c4'); R(c, x + 6, y + 8, 3, 2, '#3a8a6a'); R(c, x + 5, y + 2, 1, 4, '#3a8a6a'); return true; }
    case 'pierpost': R(c, x + 6, y + 2, 4, 12, '#6a4a2a'); R(c, x + 6, y + 2, 4, 2, '#8a6a4a'); return true;
    case 'kelplight': { const g = 0.6 + Math.sin(env.t * 1.5 + x) * 0.3; for (let i = 0; i < 4; i++) R(c, x + 6 + Math.round(Math.sin(env.t * 2 + i) * 1.5), y + 12 - i * 4, 2, 4, '#3a8a6a'); c.globalAlpha = g; disc(c, x + 8, y - 2, 3, '#9affe0'); c.globalAlpha = 1; return true; }
  }
  return false;
}

// ---------- furniture ----------
export function furn3(c: C, id: string, W: number, H: number, ox: number, oy: number): boolean {
  const b = oy + H;
  switch (id) {
    case 'trophy_shelf': {
      R(c, ox + 1, b - 14, W - 2, 3, '#7a5028'); R(c, ox + 1, b - 4, W - 2, 3, '#7a5028'); R(c, ox + 1, b - 14, 2, 13, '#7a5028'); R(c, ox + W - 3, b - 14, 2, 13, '#7a5028');
      const n = Math.min(8, ACH.count);
      for (let i = 0; i < n; i++) { const tx = ox + 4 + (i % 4) * 6, ty = i < 4 ? b - 8 : b - 18; const col = i < 2 ? '#c87a3a' : i < 5 ? '#c8d0d8' : '#ffd23a'; R(c, tx, ty, 4, 3, col); R(c, tx + 1, ty + 3, 2, 1, col); R(c, tx, ty + 4, 4, 1, shade(col, -0.2)); }
      if (!n) R(c, ox + 6, b - 9, W - 12, 1, '#a07a50');
      return true;
    }
    case 'founders_compass': R(c, ox + 3, b - 4, 10, 3, '#6a4a2a'); disc(c, ox + 8, b - 9, 5, '#c0a060'); disc(c, ox + 8, b - 9, 4, '#f0e8d0'); R(c, ox + 8, b - 12, 1, 3, '#c04a3a'); R(c, ox + 8, b - 9, 1, 3, '#3a4a8a'); return true;
    case 'child_painting': R(c, ox + 2, oy + 3, 12, 10, '#8a5a30'); R(c, ox + 3, oy + 4, 10, 8, '#f8f0e0'); disc(c, ox + 6, oy + 7, 2, '#5ab0e0'); R(c, ox + 4, oy + 10, 8, 1, '#5aa040'); R(c, ox + 9, oy + 6, 1, 4, '#c04a3a'); R(c, ox + 10, oy + 5, 2, 2, '#ffd23a'); return true;
    case 'library_lamp': R(c, ox + 7, b - 14, 2, 12, '#4a3a2a'); R(c, ox + 4, b - 3, 8, 2, '#4a3a2a'); R(c, ox + 3, b - 18, 10, 5, '#4a6a3a'); R(c, ox + 4, b - 13, 8, 1, '#ffe090'); return true;
  }
  return false;
}

// ---------- enemies ----------
export function drawEnemy3(c: C, type: string, x: number, y: number, t: number, hurt: boolean): boolean {
  if (type !== 'wisp') return false;
  const b = Math.sin(t * 3) * 3;
  c.globalAlpha = 0.85;
  oval(c, x, y - 10 + b, 6, 7, hurt ? '#ffffff' : '#7affe0');
  for (let i = 0; i < 3; i++) R(c, x - 5 + i * 4, y - 4 + b + Math.round(Math.sin(t * 6 + i) * 1.5), 3, 4, hurt ? '#ffffff' : '#4ad0c0');
  R(c, x - 3, y - 12 + b, 2, 2, '#0a3a3a'); R(c, x + 1, y - 12 + b, 2, 2, '#0a3a3a');
  c.globalAlpha = 1;
  return true;
}

// ---------- icons ----------
export function icon3(c: C, icon: string, a: string, b: string): boolean {
  switch (icon) {
    case 'sack': R(c, 4, 5, 8, 10, a); R(c, 5, 3, 6, 3, b); R(c, 6, 2, 4, 1, '#8a6a3a'); R(c, 5, 8, 6, 1, b); return true;
    case 'trellis': for (let i = 0; i < 3; i++) { R(c, 3 + i * 5, 2, 1, 13, a); R(c, 2, 4 + i * 4, 13, 1, a); } disc(c, 6, 6, 1, b); disc(c, 11, 10, 1, b); return true;
    case 'ladybird': oval(c, 8, 9, 5, 4, b); R(c, 8, 5, 1, 8, '#1a1a1a'); disc(c, 6, 8, 1, '#1a1a1a'); disc(c, 10, 10, 1, '#1a1a1a'); disc(c, 8, 4, 2, '#1a1a1a'); return true;
    case 'toad': oval(c, 8, 10, 6, 4, b); disc(c, 5, 6, 2, b); disc(c, 11, 6, 2, b); R(c, 5, 6, 1, 1, '#ffd23a'); R(c, 11, 6, 1, 1, '#ffd23a'); R(c, 5, 11, 6, 1, shade(b, -0.3)); return true;
    case 'hopper': R(c, 2, 2, 12, 3, a); for (let i = 0; i < 5; i++) R(c, 3 + i, 5 + i, 10 - i * 2, 1, shade(a, -0.15)); R(c, 6, 10, 4, 4, b); return true;
    case 'cask': oval(c, 8, 9, 6, 5, a); R(c, 2, 6, 12, 1, b); R(c, 2, 12, 12, 1, b); disc(c, 8, 9, 2, b); return true;
    case 'arch': R(c, 3, 4, 1, 11, '#6a8a3a'); R(c, 12, 4, 1, 11, '#6a8a3a'); for (let i = 0; i < 10; i++) R(c, 3 + i, 4 - Math.round(Math.sin((i / 9) * Math.PI) * 3), 1, 2, b); disc(c, 5, 3, 1, a); disc(c, 10, 2, 1, a); return true;
    case 'plantern': R(c, 7, 1, 2, 3, '#4a3a2a'); oval(c, 8, 9, 5, 5, a); R(c, 4, 4, 8, 1, '#2a2a2a'); R(c, 4, 14, 8, 1, '#2a2a2a'); R(c, 7, 7, 2, 4, b); return true;
    case 'jackolantern': oval(c, 8, 10, 6, 5, a); R(c, 7, 3, 2, 3, '#5a7a2a'); R(c, 5, 8, 2, 2, b); R(c, 9, 8, 2, 2, b); R(c, 5, 12, 6, 1, b); return true;
    case 'snowman': disc(c, 8, 11, 4, a); disc(c, 8, 5, 3, a); R(c, 7, 4, 1, 1, '#1a1a1a'); R(c, 9, 4, 1, 1, '#1a1a1a'); R(c, 8, 6, 2, 1, '#f08a2a'); R(c, 5, 8, 6, 1, b); return true;
    case 'treasuremap': R(c, 2, 3, 12, 10, a); R(c, 2, 3, 2, 10, shade(a, -0.15)); R(c, 12, 3, 2, 10, shade(a, -0.15)); for (let i = 0; i < 4; i++) R(c, 4 + i * 2, 10 - i, 1, 1, '#8a6a4a'); R(c, 10, 5, 1, 1, b); R(c, 11, 6, 1, 1, b); R(c, 11, 5, 1, 1, b); R(c, 10, 6, 1, 1, b); return true;
    case 'feather': for (let i = 0; i < 10; i++) R(c, 4 + i, 13 - i, 2, 1, i < 2 ? b : a); for (let i = 2; i < 9; i++) R(c, 5 + i, 13 - i - 2, 1, 2, shade(a, -0.1)); return true;
    case 'trophy': R(c, 5, 3, 6, 5, b); R(c, 3, 4, 2, 2, b); R(c, 11, 4, 2, 2, b); R(c, 7, 8, 2, 3, b); R(c, 5, 11, 6, 2, a); R(c, 6, 4, 1, 3, '#fff0a0'); return true;
    case 'compass': disc(c, 8, 8, 6, a); disc(c, 8, 8, 5, '#f0e8d0'); R(c, 8, 4, 1, 4, '#c04a3a'); R(c, 8, 8, 1, 4, b); return true;
    case 'readlamp': R(c, 7, 6, 2, 8, '#4a3a2a'); R(c, 4, 14, 8, 1, '#4a3a2a'); R(c, 3, 2, 10, 5, b); R(c, 4, 7, 8, 1, a); return true;
    case 'painting': R(c, 2, 3, 12, 10, '#8a5a30'); R(c, 3, 4, 10, 8, a); disc(c, 6, 7, 2, b); R(c, 4, 10, 8, 1, '#5aa040'); return true;
  }
  return false;
}

// ---------- creatures & extras drawn by the effects layer ----------
export function drawSerpent(c: C, x: number, y: number, t: number, friend: boolean) {
  x = Math.round(x); y = Math.round(y);
  const col = friend ? '#4ab88a' : '#3a8a6a', belly = '#c8e8a0';
  for (let i = 3; i >= 1; i--) {
    const hx = x - i * 11, hy = y + Math.round(Math.sin(t * 2 + i) * 2);
    oval(c, hx, hy + 2, 6, 2, 'rgba(255,255,255,0.35)');
    oval(c, hx, hy - 2, 5, 4, col); R(c, hx - 3, hy - 1, 6, 1, belly);
  }
  const by = y + Math.round(Math.sin(t * 2) * 2);
  R(c, x - 2, by - 14, 5, 14, col); R(c, x - 1, by - 14, 1, 12, belly);
  oval(c, x + 2, by - 15, 5, 3, col); R(c, x + 3, by - 17, 2, 2, '#ffffff'); R(c, x + 4, by - 16, 1, 1, '#1a1a1a');
  R(c, x - 3, by - 18, 2, 3, '#e8c040'); R(c, x + 6, by - 14, 2, 1, '#2a5a3a');
  oval(c, x, by + 1, 7, 2, 'rgba(255,255,255,0.4)');
}
export function drawPests(c: C, kind: string, x: number, y: number, t: number) {
  const col = kind === 'aphid' ? '#7ad04a' : '#a08a5a';
  for (let i = 0; i < 3; i++) { const px = x + 4 + ((i * 5 + Math.floor(t * 3)) % 9), py = y + 4 + ((i * 7) % 6); R(c, px, py, kind === 'slug' ? 3 : 1, 1, col); if (kind === 'slug') R(c, px + 2, py - 1, 1, 1, col); }
}
export function drawCrown(c: C, x: number, y: number) {
  R(c, x - 3, y, 7, 2, '#ffd23a'); R(c, x - 3, y - 2, 1, 2, '#ffd23a'); R(c, x, y - 3, 1, 3, '#ffd23a'); R(c, x + 3, y - 2, 1, 2, '#ffd23a'); R(c, x, y, 1, 1, '#ff6a8a');
}
export function drawMailFlag(c: C, x: number, y: number, t: number) {
  const b = Math.round(Math.sin(t * 4));
  R(c, x + 11, y - 6 + b, 1, 7, '#4a3a2a'); R(c, x + 12, y - 6 + b, 4, 3, '#e04a3a');
  R(c, x + 4, y - 14 + b, 8, 6, '#f8f0e0'); for (let i = 0; i < 4; i++) R(c, x + 4 + i, y - 14 + b + i, 1, 1, '#c8b8a0'); for (let i = 0; i < 4; i++) R(c, x + 11 - i, y - 14 + b + i, 1, 1, '#c8b8a0');
}
export function drawX(c: C, x: number, y: number, a: number) {
  c.globalAlpha = a; for (let i = 0; i < 8; i++) { R(c, x + 4 + i, y + 4 + i, 2, 1, '#c0302a'); R(c, x + 11 - i, y + 4 + i, 2, 1, '#c0302a'); } c.globalAlpha = 1;
}
export { disc };

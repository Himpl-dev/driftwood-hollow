import { T } from '../world/tiles';
import { mulberry32 } from '../core/rng';
import { ITEMS, CROPS, MUSEUM_IDS as MUSEUM_ORDER } from '../data/items';
import type { Obj } from '../world/map';
import { specialBuilding, drawObjExtra, decorExtra, furnExtra, iconExtra, drawEnemyExtra, shadowOffset } from './art2';
import { special3, drawObj3, decor3, furn3, drawEnemy3, icon3 } from './art3';
import { tile4, drawObj4, icon4, drawCreature4, drawCover, drawSeeded, drawHeirloomMark, drawTap } from './art4';
import { drawObj5, furn5, icon5, drawCreature5 } from './art5';
import { drawObj6, drawEnemy6, icon6, drawDisease } from './art6';

export type C = CanvasRenderingContext2D;
export interface Look { skin: string; hair: string; style: string; shirt: string; pants: string; hat?: string; beard?: string; glasses?: boolean; dress?: boolean; eyes?: string; kid?: boolean; }
export interface Env { season: number; t: number; s: any; night: boolean; frame: number; }
/** Dynamic seasons: over the last 5 days of a season, more and more trees turn to the next season's colours. */
export function seasonBlend(s: any): number { return s && s.day >= 24 ? (s.day - 23) / 6 : 0; }
export function treeSeason(env: Env, o: { x: number; y: number }) {
  const k = seasonBlend(env.s); if (!k || env.season !== env.s?.season) return env.season;
  const h = ((o.x * 73856093) ^ (o.y * 19349663)) >>> 0;
  return (h % 1000) / 1000 < k ? (env.season + 1) % 4 : env.season;
}

const cache = new Map<string, HTMLCanvasElement>();
export function mk(w: number, h: number) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }
export function cached(key: string, w: number, h: number, fn: (c: C) => void): HTMLCanvasElement {
  let cv = cache.get(key);
  if (!cv) { cv = mk(w, h); const c = cv.getContext('2d')!; c.imageSmoothingEnabled = false; fn(c); cache.set(key, cv); }
  return cv;
}
export function R(c: C, x: number, y: number, w: number, h: number, col: string) { c.fillStyle = col; c.fillRect(x, y, w, h); }
export function disc(c: C, cx: number, cy: number, r: number, col: string) {
  c.fillStyle = col;
  for (let dy = -r; dy <= r; dy++) { const dx = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.8)); c.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1); }
}
export function oval(c: C, cx: number, cy: number, rx: number, ry: number, col: string) {
  c.fillStyle = col;
  for (let dy = -ry; dy <= ry; dy++) { const dx = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2))); c.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1); }
}
export function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  return '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1);
}
function speck(c: C, r: () => number, n: number, col: string, w = 1, h = 1) {
  for (let i = 0; i < n; i++) R(c, Math.floor(r() * 16), Math.floor(r() * 16), w, h, col);
}

// ======================= TILES =======================
const GR = [
  ['#6cbf4e', '#5daa42', '#82d061', '#4e9638'],
  ['#58ad3f', '#4b9636', '#6cc152', '#3f8030'],
  ['#c2a64a', '#ad903b', '#d4b85c', '#97782f'],
  ['#e9eff3', '#d6e0e8', '#f7fbfd', '#c4d0da'],
];
const FLOWERS = ['#ff8ab0', '#ffe060', '#ffffff', '#b08aff', '#ff6a5a'];

function grass(c: C, r: () => number, season: number, dark: boolean, v: number) {
  const g = GR[season].map((col) => (dark ? shade(col, -0.15) : col));
  R(c, 0, 0, 16, 16, g[0]);
  speck(c, r, 16 + v * 4, g[1]);
  speck(c, r, 8, g[2]);
  for (let i = 0; i < 5; i++) R(c, Math.floor(r() * 15), Math.floor(r() * 14), 1, 2, g[3]);
}

function paintTile(c: C, t: number, v: number, season: number, frame: number) {
  const r = mulberry32(t * 1000 + v * 31 + 7);
  switch (t) {
    case T.Grass: grass(c, r, season, false, 0); break;
    case T.Grass2: grass(c, r, season, false, 2); break;
    case T.DarkGrass: grass(c, r, season, true, 1); break;
    case T.Flower:
      grass(c, r, season, false, 0);
      if (season !== 3) for (let i = 0; i < 3; i++) {
        const x = 2 + Math.floor(r() * 11), y = 2 + Math.floor(r() * 11), col = FLOWERS[Math.floor(r() * FLOWERS.length)];
        R(c, x - 1, y, 3, 1, col); R(c, x, y - 1, 1, 3, col); R(c, x, y, 1, 1, '#ffd23a');
      }
      break;
    case T.Path:
      R(c, 0, 0, 16, 16, season === 3 ? '#d8d0c8' : '#c9a26b');
      speck(c, r, 14, season === 3 ? '#c8c0b8' : '#b48d58'); speck(c, r, 8, season === 3 ? '#eeeae6' : '#d8b47e');
      for (let i = 0; i < 2; i++) R(c, Math.floor(r() * 14), Math.floor(r() * 14), 2, 1, '#a08060');
      break;
    case T.Sand:
      R(c, 0, 0, 16, 16, '#f0dca0'); speck(c, r, 14, '#e2c988'); speck(c, r, 8, '#fbeab8');
      if (r() < 0.3) R(c, Math.floor(r() * 13), Math.floor(r() * 13), 3, 1, '#d8bf80');
      break;
    case T.Water: case T.DeepSea: case T.Shallow: {
      const base = t === T.Water ? '#3d7fd6' : t === T.DeepSea ? '#2459a8' : '#5fb2dc';
      const hi = t === T.Water ? '#6aa6ee' : t === T.DeepSea ? '#3a72c0' : '#8fd2f0';
      R(c, 0, 0, 16, 16, base);
      if (t === T.Shallow) speck(c, r, 6, '#a8d8e8');
      for (let i = 0; i < 3; i++) {
        const y = (i * 5 + frame * 2 + v) % 16, x = (Math.floor(r() * 12) + frame) % 14;
        R(c, x, y, 4, 1, hi);
      }
      if ((frame + v) % 4 === 0) R(c, Math.floor(r() * 15), Math.floor(r() * 15), 1, 1, '#ffffff');
      break;
    }
    case T.Waterfall:
      R(c, 0, 0, 16, 16, '#7cc0f0');
      for (let i = 0; i < 5; i++) { const x = i * 3 + (v % 2); R(c, x, (frame * 4 + i * 5) % 16, 1, 6, '#e0f4ff'); }
      break;
    case T.Dock: case T.Bridge:
      R(c, 0, 0, 16, 16, '#3d7fd6');
      for (let i = 0; i < 4; i++) { R(c, t === T.Dock ? 0 : i * 4, t === T.Dock ? i * 4 : 0, t === T.Dock ? 16 : 4, t === T.Dock ? 3 : 16, i % 2 ? '#a8794a' : '#b8895a'); }
      if (t === T.Dock) { R(c, 2, 1, 1, 1, '#5a4030'); R(c, 13, 5, 1, 1, '#5a4030'); } else { R(c, 0, 0, 16, 1, '#7c5530'); R(c, 0, 15, 16, 1, '#7c5530'); }
      break;
    case T.Wood:
      for (let i = 0; i < 4; i++) { R(c, 0, i * 4, 16, 4, i % 2 ? '#b07a45' : '#a46e3c'); R(c, 0, i * 4 + 3, 16, 1, '#83552c'); R(c, ((i * 7 + v * 3) % 12) + 2, i * 4, 1, 3, '#83552c'); }
      break;
    case T.Stone: case T.Cobble:
      R(c, 0, 0, 16, 16, '#8a8580');
      for (const [x, y, w, h] of [[0, 0, 7, 7], [8, 0, 8, 5], [8, 6, 8, 5], [0, 8, 5, 8], [6, 8, 6, 8], [13, 12, 3, 4]]) {
        R(c, x + 0.5, y + 0.5, w - 1, h - 1, r() < 0.5 ? '#b0aaa2' : '#a29c94'); R(c, x + 1, y + 1, w - 3, 1, '#c4beb6');
      }
      break;
    case T.Tilled:
      R(c, 0, 0, 16, 16, '#7a4f2c');
      for (let y = 1; y < 16; y += 4) R(c, 1, y, 14, 1, '#5e3c20');
      speck(c, r, 6, '#8c5e38');
      break;
    case T.Cliff: case T.HiddenCliff:
      R(c, 0, 0, 16, 16, '#8a7a6a');
      R(c, 0, 0, 16, 3, '#a8987f'); R(c, 0, 13, 16, 3, '#6a5c4e');
      for (let i = 0; i < 3; i++) R(c, Math.floor(r() * 12), 4 + Math.floor(r() * 8), 4, 1, '#6e604f');
      if (season === 3) R(c, 0, 0, 16, 2, '#f0f4f8');
      break;
    case T.Rail:
      R(c, 0, 0, 16, 16, '#9a9088'); speck(c, r, 18, '#857c74'); speck(c, r, 10, '#b0a89f');
      for (let x = 1; x < 16; x += 5) R(c, x, 1, 3, 14, '#6a4a2a');
      R(c, 0, 3, 16, 2, '#c0c4c8'); R(c, 0, 11, 16, 2, '#c0c4c8');
      break;
    case T.Platform:
      R(c, 0, 0, 16, 16, '#c8c4bc'); R(c, 0, 0, 16, 1, '#b0aca4'); R(c, 0, 0, 1, 16, '#b0aca4'); speck(c, r, 4, '#bab6ae');
      break;
    case T.MineFloor:
      R(c, 0, 0, 16, 16, '#5a4a3e'); speck(c, r, 16, '#4c3e33'); speck(c, r, 8, '#6a5a4c');
      break;
    case T.MineWall:
      R(c, 0, 0, 16, 16, '#2e241e'); R(c, 0, 0, 16, 4, '#4a3c32'); speck(c, r, 8, '#3a2e26', 2, 1); R(c, 0, 4, 16, 1, '#5a4a3e');
      break;
    case T.Carpet:
      R(c, 0, 0, 16, 16, '#a33b3b'); R(c, 0, 0, 16, 1, '#c25050'); R(c, 7, 7, 2, 2, '#e8c070'); R(c, 3, 3, 1, 1, '#d06060'); R(c, 12, 12, 1, 1, '#d06060');
      break;
    case T.Wall:
      R(c, 0, 0, 16, 16, '#e8d7b5'); for (let x = 0; x < 16; x += 4) R(c, x, 0, 1, 16, '#dcc8a2');
      R(c, 0, 12, 16, 4, '#9a6a3a'); R(c, 0, 12, 16, 1, '#b8844e');
      break;
    case T.Seabed:
      R(c, 0, 0, 16, 16, '#c8bc88'); speck(c, r, 14, '#b4a874'); speck(c, r, 6, '#dcd0a0');
      break;
    case T.Reef:
      R(c, 0, 0, 16, 16, '#5a6a7a'); disc(c, 5, 6, 4, '#6a7a8a'); disc(c, 11, 10, 4, '#4a5a6a'); R(c, 3, 3, 2, 1, '#8a9aaa');
      break;
    default:
      if (!tile4(c, t, v, season)) R(c, 0, 0, 16, 16, '#000');
  }
}

/**
 * Edge pieces drawn on top of a tile where it meets a different material, so ground blends
 * instead of meeting in hard squares. dir: 0 = top edge, 1 = right, 2 = bottom, 3 = left.
 *  - 'grass': ragged grass overhanging a path/sand/soil tile
 *  - 'foam':  surf where water meets land
 *  - 'shadow': soft shade under a cliff
 *  - 'wet':   darker damp sand next to water
 */
export function fringe(kind: string, dir: number, season: number, v: number, frame = 0) {
  return cached(`fr_${kind}_${dir}_${season}_${v}_${kind === 'foam' ? frame : 0}`, 16, 16, (c) => {
    const r = mulberry32(dir * 97 + v * 13 + kind.length * 7 + (kind === 'foam' ? frame * 3 : 0));
    const put = (along: number, depth: number, w: number, col: string) => {
      // along: position along the edge, depth: distance in from the edge
      if (dir === 0) R(c, along, depth, w, 1, col);
      else if (dir === 2) R(c, along, 15 - depth, w, 1, col);
      else if (dir === 3) R(c, depth, along, 1, w, col);
      else R(c, 15 - depth, along, 1, w, col);
    };
    if (kind === 'grass') {
      const g = GR[season];
      for (let a = 0; a < 16; a++) {
        const d = 1 + Math.floor(r() * 2.6) + (r() < 0.12 ? 2 : 0);
        for (let k = 0; k < d; k++) put(a, k, 1, k === d - 1 ? g[3] : k === 0 ? g[0] : r() < 0.5 ? g[1] : g[0]);
      }
      if (season !== 3 && r() < 0.35) { const a = 2 + Math.floor(r() * 11); put(a, 3, 1, g[2]); put(a, 4, 1, g[3]); }
    } else if (kind === 'foam') {
      for (let a = 0; a < 16; a++) {
        const d = 1 + Math.round(Math.sin(a * 0.7 + frame * 0.8 + v) * 0.8 + 0.6);
        for (let k = 0; k < d; k++) put(a, k, 1, k === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(210,240,255,0.55)');
      }
    } else if (kind === 'shadow') {
      for (let k = 0; k < 5; k++) for (let a = 0; a < 16; a++) put(a, k, 1, `rgba(20,10,30,${0.22 - k * 0.045})`);
    } else if (kind === 'wet') {
      for (let a = 0; a < 16; a++) { const d = 2 + Math.floor(r() * 2); for (let k = 0; k < d; k++) put(a, k, 1, `rgba(150,110,60,${0.28 - k * 0.07})`); }
    }
  });
}

export function tileCanvas(t: number, v: number, season: number, frame: number) {
  const anim = t === T.Water || t === T.DeepSea || t === T.Shallow || t === T.Waterfall;
  const key = `t${t}_${v}_${season}_${anim ? frame : 0}`;
  return cached(key, 16, 16, (c) => paintTile(c, t, v, season, anim ? frame : 0));
}

// ======================= TREES / NATURE =======================
const CANOPY: Record<string, (string[] | null)[]> = {
  oak: [['#3a8a3a', '#4fa84a', '#7ccc5e'], ['#2e7a32', '#3e9640', '#62b052'], ['#a8401e', '#d0652a', '#f0a040'], null],
  maple: [['#c86a8a', '#e890aa', '#ffc0d0'], ['#3a8a4a', '#4aa058', '#7ac070'], ['#b02a1a', '#e04a2a', '#ff8a3a'], null],
  jungle: [['#1e7a3a', '#2a9a48', '#5ac060'], ['#1e7a3a', '#2a9a48', '#5ac060'], ['#1e7a3a', '#2a9a48', '#5ac060'], ['#1e7a3a', '#2a9a48', '#5ac060']],
};

function treeSprite(t: string, season: number, v = 0) {
  return cached(`tree_${t}_${season}_${v}`, 32, 48, (c) => {
    const tweak = [0, 0.09, -0.08][v] || 0;
    const sh = (col: string) => shade(col, tweak);
    if (t === 'palm') {
      for (let i = 0; i < 26; i++) { const xx = 14 + Math.round(Math.sin(i * 0.11) * 3); R(c, xx, 45 - i, 4, 1, i % 3 === 0 ? '#8a6a3a' : '#a8804e'); }
      const tx = 19, ty = 19;
      for (const [ax, ay] of [[-1, -0.2], [1, -0.2], [-0.8, 0.5], [0.8, 0.5], [0, -1], [-0.5, -0.8], [0.5, -0.8]]) {
        for (let k = 0; k < 11; k++) {
          const x = tx + ax * k, y = ty + ay * k + (k * k) / 22;
          R(c, Math.round(x), Math.round(y), 2, 2, sh(k < 6 ? '#3a9a3a' : '#5ac050'));
        }
      }
      disc(c, 18, 21, 2, '#6a4a2a'); disc(c, 21, 22, 2, '#7a5a30');
      return;
    }
    if (t === 'pine') {
      R(c, 14, 38, 4, 8, '#6a4a2a');
      const col = ['#1e5a3a', '#2a7048', '#3e8a5a'].map(sh);
      for (let layer = 0; layer < 4; layer++) {
        const top = 6 + layer * 8, hgt = 12;
        for (let y = 0; y < hgt; y++) {
          const w = Math.floor((y + 2) * (0.8 + layer * 0.15));
          R(c, 16 - w, top + y, w * 2, 1, y < 3 ? col[2] : y % 4 === 0 ? col[0] : col[1]);
          if (season === 3 && y < 2) R(c, 16 - w, top + y, w * 2, 1, '#f4f8fc');
        }
      }
      return;
    }
    // broadleaf
    R(c, 13, 28, 6, 18, '#7a5230'); R(c, 13, 28, 2, 18, '#5e3e22'); R(c, 11, 44, 10, 2, '#5e3e22');
    R(c, 15, 34, 1, 6, '#8a6238'); R(c, 16, 30, 1, 3, '#5e3e22'); // bark texture
    const cols0 = CANOPY[t]?.[season];
    const cols = cols0 ? cols0.map(sh) : null;
    if (!cols) {
      for (const [x, y, w, h] of [[10, 18, 2, 12], [20, 16, 2, 14], [8, 16, 3, 2], [21, 14, 3, 2], [15, 10, 2, 18]]) R(c, x, y, w, h, '#6a4a2a');
      R(c, 8, 15, 4, 1, '#f4f8fc'); R(c, 20, 13, 5, 1, '#f4f8fc'); R(c, 14, 9, 4, 1, '#f4f8fc');
      return;
    }
    disc(c, 16, 18, 13, cols[0]); disc(c, 9, 22, 7, cols[0]); disc(c, 23, 22, 7, cols[0]);
    disc(c, 15, 16, 11, cols[1]); disc(c, 9, 20, 5, cols[1]); disc(c, 22, 20, 6, cols[1]);
    disc(c, 11, 11, 4, cols[2]); disc(c, 19, 9, 3, cols[2]); disc(c, 7, 18, 2, cols[2]);
    const lr = mulberry32(v * 31 + season * 7 + t.length);
    for (let i = 0; i < 70; i++) {
      const a = lr() * Math.PI * 2, d = Math.sqrt(lr()) * 12;
      const px = Math.round(16 + Math.cos(a) * d), py = Math.round(18 + Math.sin(a) * d * 0.95);
      const k = py < 14 ? 2 : py > 24 ? 0 : 1;
      R(c, px, py, lr() < 0.5 ? 2 : 1, 1, shade(cols[k], lr() < 0.5 ? -0.12 : 0.1));
    }
    if (t === 'maple' && season === 0) for (let i = 0; i < 8; i++) R(c, 6 + ((i * 7) % 20), 8 + ((i * 11) % 18), 2, 2, '#fff0f4');
  });
}

function rockSprite(ore: string | null, big = false, v = 0) {
  const s = big ? 32 : 16;
  return cached(`rock_${ore}_${big}_${v}`, s, s, (c) => {
    const k = big ? 2 : 1;
    const base = ore === 'coal' ? '#5a5a5a' : ['#9a9a9a', '#a09888', '#8e9298'][v];
    oval(c, 8 * k, 10 * k, 6 * k, 5 * k, shade(base, -0.3));
    oval(c, 8 * k, 9 * k, 6 * k, 5 * k, base);
    oval(c, 7 * k, 8 * k, 4 * k, 3 * k, shade(base, 0.15));
    R(c, 5 * k, 6 * k, 2 * k, 1 * k, shade(base, 0.4));
    const fl: Record<string, string> = { copper: '#e8803a', iron: '#f0f0ff', gold: '#ffd23a', gem: '#c06aff', coal: '#1a1a1a' };
    if (ore && fl[ore]) for (const [x, y] of [[5, 9], [9, 7], [10, 11], [6, 12], [8, 10]]) R(c, x * k, y * k, 2 * k, 1 * k + (ore === 'gem' ? 1 : 0), fl[ore]);
  });
}

function cropSprite(id: string, stage: number, ripe: boolean, dead = false) {
  return cached(`crop_${id}_${stage}_${ripe}_${dead}`, 16, 24, (c) => {
    const cd = CROPS[id]; const lc = dead ? '#8a6a3a' : '#4aa040', ld = dead ? '#6a4a2a' : '#2e7a2e';
    const by = 22;
    if (stage === 0) { R(c, 6, by - 1, 4, 2, '#5e3c20'); R(c, 7, by - 2, 1, 1, lc); R(c, 9, by - 2, 1, 1, lc); return; }
    if (stage === 1) { R(c, 7, by - 5, 2, 5, lc); R(c, 5, by - 6, 3, 2, lc); R(c, 9, by - 6, 3, 2, ld); return; }
    const tall = cd?.tall;
    const hgt = stage === 2 ? 8 : tall ? 16 : 11;
    if (tall) R(c, 12, by - hgt - 2, 1, hgt + 2, '#a07a4a');
    R(c, 7, by - hgt, 2, hgt, ld);
    for (let i = 0; i < hgt; i += 3) { R(c, 3, by - i - 3, 4, 2, lc); R(c, 9, by - i - 4, 4, 2, i % 2 ? lc : ld); }
    if (ripe && cd) {
      const f = cd.color, f2 = cd.color2 || shade(f, -0.3);
      if (['round'].includes(ITEMS[id]?.icon)) {
        if (tall) { disc(c, 5, by - 8, 2, f); disc(c, 11, by - 12, 2, f); disc(c, 6, by - 14, 2, f); }
        else { disc(c, 8, by - 3, cd.id === 'pumpkin' || cd.id === 'melon' || cd.id === 'glowmelon' ? 5 : 3, f); R(c, 6, by - 5, 2, 1, shade(f, 0.4)); }
      } else if (ITEMS[id]?.icon === 'berry') {
        for (const [x, y] of [[4, 6], [11, 8], [6, 10], [10, 4], [3, 3]]) R(c, x, by - y, 2, 2, f);
      } else if (ITEMS[id]?.icon === 'flower') {
        disc(c, 8, by - hgt - 2, 3, f); R(c, 7, by - hgt - 3, 2, 2, f2);
      } else {
        R(c, 4, by - 10, 3, 7, f); R(c, 10, by - 13, 3, 7, f); R(c, 4, by - 11, 3, 1, f2);
      }
    }
  });
}

// ======================= BUILDINGS =======================
const STYLES: Record<string, { wall: string; roof: string; trim: string; emblem?: string; chimney?: boolean; plank?: boolean }> = {
  farmhouse: { wall: '#e8d2a8', roof: '#b0473a', trim: '#7a4a2a', chimney: true },
  cabin: { wall: '#9a7048', roof: '#5a4030', trim: '#4a3020', plank: true, chimney: true },
  store: { wall: '#f0e0b0', roof: '#3f7fbf', trim: '#6a4a2a', emblem: 'seed' },
  cafe: { wall: '#f5d5c5', roof: '#c95a7a', trim: '#7a3a4a', emblem: 'cup' },
  forge: { wall: '#8a8a90', roof: '#4a4a58', trim: '#3a3a40', emblem: 'anvil', chimney: true },
  clinic: { wall: '#f4f4f0', roof: '#5aa070', trim: '#3a6a4a', emblem: 'cross' },
  manor: { wall: '#ece4d4', roof: '#6a3a7a', trim: '#4a2a5a', emblem: 'star', chimney: true },
  cottage: { wall: '#d9c49a', roof: '#8a5a3a', trim: '#5a3a20' },
  cottage2: { wall: '#c9d8e8', roof: '#4a6a9a', trim: '#2a4a6a' },
  cottage3: { wall: '#e8c9c9', roof: '#9a4a4a', trim: '#6a2a2a', chimney: true },
  carpenter: { wall: '#c09060', roof: '#6a8a3a', trim: '#5a3a20', emblem: 'saw', plank: true },
  boatshop: { wall: '#e0e8f0', roof: '#2a5a8a', trim: '#1a3a5a', emblem: 'anchor', plank: true },
  ranch: { wall: '#b85a3a', roof: '#5a3a2a', trim: '#f0e8d8', emblem: 'cow', plank: true },
  hut: { wall: '#c8a878', roof: '#d8c070', trim: '#8a6a3a', plank: true },
  coop: { wall: '#d8a65a', roof: '#8a4a2a', trim: '#f0e8d8', plank: true },
  barn: { wall: '#b03a2e', roof: '#5a2a22', trim: '#f0e8d8', plank: true },
  station: { wall: '#d8c8a8', roof: '#3a6a5a', trim: '#2a4a3a', emblem: 'clock' },
  museum: { wall: '#ece8e0', roof: '#4a5a7a', trim: '#2a3a5a', emblem: 'column' },
  school: { wall: '#e8c8a0', roof: '#b04a3a', trim: '#5a3a20', emblem: 'book', plank: true },
};

function emblem(c: C, e: string, x: number, y: number) {
  R(c, x - 7, y - 5, 14, 10, '#f8f0d8'); R(c, x - 7, y - 5, 14, 1, '#8a5a32'); R(c, x - 7, y + 4, 14, 1, '#8a5a32');
  switch (e) {
    case 'seed': disc(c, x, y + 1, 2, '#e8402a'); R(c, x, y - 3, 1, 2, '#3a9a3a'); R(c, x + 1, y - 3, 2, 1, '#3a9a3a'); break;
    case 'cup': R(c, x - 3, y - 2, 5, 5, '#ffffff'); R(c, x + 2, y - 1, 2, 2, '#ffffff'); R(c, x - 2, y - 2, 3, 1, '#6a4020'); break;
    case 'anvil': R(c, x - 4, y - 2, 8, 2, '#3a3a40'); R(c, x - 1, y, 2, 2, '#3a3a40'); R(c, x - 3, y + 2, 6, 1, '#3a3a40'); break;
    case 'cross': R(c, x - 1, y - 3, 3, 7, '#e04a4a'); R(c, x - 3, y - 1, 7, 3, '#e04a4a'); break;
    case 'star': R(c, x, y - 3, 1, 7, '#d0a040'); R(c, x - 3, y, 7, 1, '#d0a040'); R(c, x - 1, y - 1, 3, 3, '#d0a040'); break;
    case 'saw': R(c, x - 4, y - 1, 7, 3, '#c0c0c8'); R(c, x + 3, y - 2, 2, 4, '#8a5a30'); for (let i = 0; i < 4; i++) R(c, x - 4 + i * 2, y + 2, 1, 1, '#8a8a90'); break;
    case 'anchor': R(c, x, y - 3, 1, 6, '#2a3a5a'); R(c, x - 3, y + 2, 7, 1, '#2a3a5a'); R(c, x - 2, y - 3, 5, 1, '#2a3a5a'); break;
    case 'cow': R(c, x - 3, y - 2, 6, 4, '#ffffff'); R(c, x - 2, y - 1, 2, 2, '#2a2a2a'); R(c, x + 3, y - 3, 2, 3, '#d8a080'); break;
    case 'clock': disc(c, x, y, 3, '#ffffff'); R(c, x, y - 2, 1, 3, '#2a2a2a'); R(c, x, y, 2, 1, '#2a2a2a'); break;
    case 'book': R(c, x - 4, y - 3, 4, 6, '#3a6aaa'); R(c, x, y - 3, 4, 6, '#c04a3a'); R(c, x - 1, y - 3, 2, 6, '#f0e8d0'); break;
    case 'column': R(c, x - 4, y - 3, 9, 1, '#8a8a90'); R(c, x - 3, y - 2, 2, 5, '#a0a0a8'); R(c, x + 2, y - 2, 2, 5, '#a0a0a8'); R(c, x - 4, y + 3, 9, 1, '#8a8a90'); break;
  }
}

function buildingSprite(style: string, W: number, H: number, level: number, night: boolean) {
  const special = specialBuilding(style, W, H, level, night) || special3(style, W, H, level, night);
  if (special) return special;
  const ruined = (style === 'coop' || style === 'barn') && level === 0;
  const st0 = style === 'farmhouse' && level === 0 ? STYLES.cabin : STYLES[style] || STYLES.cottage;
  return cached(`bld_${style}_${W}_${H}_${level}_${night}`, W, H + 24, (c) => {
    const st = ruined ? { ...st0, wall: shade(st0.wall, -0.35), roof: shade(st0.roof, -0.3) } : st0;
    const total = H + 24;
    const roofH = Math.floor(total * 0.48);
    const wallTop = roofH - 4;
    // walls
    R(c, 3, wallTop, W - 6, total - wallTop, st.wall);
    if (st.plank) for (let y = wallTop + 3; y < total; y += 4) R(c, 3, y, W - 6, 1, shade(st.wall, -0.15));
    R(c, 3, total - 3, W - 6, 3, shade(st.wall, -0.3));
    R(c, 3, wallTop, 2, total - wallTop, shade(st.wall, -0.12)); R(c, W - 5, wallTop, 2, total - wallTop, shade(st.wall, -0.2));
    // chimney
    if (st.chimney && !ruined) { R(c, W - 22, 2, 8, roofH - 6, '#8a6a5a'); R(c, W - 23, 1, 10, 3, '#6a5a4a'); }
    // roof
    for (let i = 0; i < roofH; i++) {
      const inset = Math.floor((roofH - i) * 0.32);
      const col = i % 4 === 3 ? shade(st.roof, -0.2) : i < 2 ? shade(st.roof, 0.15) : st.roof;
      R(c, inset, i + 2, W - inset * 2, 1, col);
    }
    R(c, 0, roofH + 1, W, 2, shade(st.roof, -0.35));
    // texture: staggered shingle marks on the roof, weathering speckles on the walls
    const tr = mulberry32(W * 7 + H * 3 + style.length);
    for (let i = 4; i < roofH; i += 4) { const inset = Math.floor((roofH - i) * 0.32); for (let xx = inset + ((i / 4) % 2) * 3; xx < W - inset - 1; xx += 6) R(c, xx, i + 2, 1, 3, shade(st.roof, -0.15)); }
    for (let i = 0; i < W * 0.8; i++) { const xx = 4 + Math.floor(tr() * (W - 8)), yy = wallTop + 2 + Math.floor(tr() * (total - wallTop - 5)); R(c, xx, yy, 1 + (tr() < 0.3 ? 1 : 0), 1, shade(st.wall, tr() < 0.5 ? -0.07 : 0.06)); }
    if (style === 'barn') { R(c, W / 2 - 1, 2, 2, roofH, shade(st.roof, -0.25)); }
    // door
    const dw = style === 'barn' ? 20 : 10, dh = style === 'barn' ? 18 : 14;
    const dx = Math.floor(W / 2 - dw / 2) + (style === 'barn' ? 0 : 0);
    if (style !== 'station') {
      R(c, dx - 1, total - dh - 1, dw + 2, dh + 1, st.trim);
      R(c, dx, total - dh, dw, dh, ruined ? '#3a2a1a' : shade(st.trim === '#f0e8d8' ? '#8a4a2a' : st.trim, 0.2));
      if (style === 'barn' && !ruined) { c.strokeStyle = '#f0e8d8'; c.lineWidth = 1; c.beginPath(); c.moveTo(dx, total - dh); c.lineTo(dx + dw, total); c.moveTo(dx + dw, total - dh); c.lineTo(dx, total); c.stroke(); }
      if (!ruined) R(c, dx + dw - 3, total - dh / 2, 1, 2, '#ffd23a');
      if (ruined) { R(c, dx - 2, total - dh + 3, dw + 4, 2, '#8a6a4a'); R(c, dx - 2, total - dh + 9, dw + 4, 2, '#8a6a4a'); }
    }
    // windows
    const wy = wallTop + Math.floor((total - wallTop) * 0.3);
    const wins = W >= 96 ? [Math.floor(W * 0.17), Math.floor(W * 0.83) - 10] : [Math.floor(W * 0.15), Math.floor(W * 0.85) - 9];
    for (const wx of wins) {
      if (style === 'barn' || (style === 'coop' && wx > W / 2)) continue;
      R(c, wx - 1, wy - 1, 11, 9, st.trim);
      R(c, wx, wy, 9, 7, ruined ? '#2a2020' : night ? '#ffd870' : '#9ad0f0');
      if (!ruined) { R(c, wx + 4, wy, 1, 7, st.trim); R(c, wx, wy + 3, 9, 1, st.trim); if (!night) R(c, wx + 1, wy + 1, 2, 1, '#e0f4ff'); }
      if (!ruined) R(c, wx - 2, wy + 8, 13, 2, shade(st.trim, 0.1));
    }
    if (style === 'coop') { R(c, W - 26, total - 10, 8, 10, '#5a3a20'); R(c, W - 30, total - 2, 16, 2, '#8a6a4a'); }
    if (st.emblem) emblem(c, st.emblem, Math.floor(W / 2), wallTop + 2);
    if (style === 'station') { R(c, 10, total - 14, W - 20, 10, '#9ad0f0'); R(c, 10, total - 14, W - 20, 1, st.trim); }
    if (ruined) {
      for (const [x, y, w, h] of [[W * 0.2, 6, 10, 5], [W * 0.62, 10, 8, 4], [W * 0.4, wallTop + 6, 6, 8]]) R(c, Math.floor(x), Math.floor(y), w, h, '#1e1612');
      R(c, W * 0.3, wallTop + 2, 12, 2, '#8a6a4a'); R(c, 6, total - 8, 6, 2, '#5aa040'); R(c, W - 12, total - 6, 5, 3, '#5aa040');
    }
    if (style === 'farmhouse' && level >= 2) { R(c, Math.floor(W / 2) - 5, 10, 10, 7, st.trim); R(c, Math.floor(W / 2) - 4, 11, 8, 5, night ? '#ffd870' : '#9ad0f0'); }
  });
}

function pondSprite(level: number, frame: number) {
  return cached(`pond_${level}_${frame}`, 80, 64, (c) => {
    oval(c, 40, 34, 38, 28, '#8a8580'); oval(c, 40, 33, 36, 26, '#b0aaa2');
    for (let a = 0; a < 24; a++) { const x = 40 + Math.cos(a / 24 * Math.PI * 2) * 36, y = 33 + Math.sin(a / 24 * Math.PI * 2) * 26; R(c, Math.round(x) - 2, Math.round(y) - 2, 4, 3, a % 2 ? '#9a948c' : '#c4beb6'); }
    if (level === 0) {
      oval(c, 40, 34, 30, 21, '#7a5a3a');
      for (let i = 0; i < 6; i++) R(c, 20 + i * 7, 28 + (i % 3) * 5, 5, 1, '#5a3e24');
      R(c, 30, 40, 3, 4, '#5aa040'); R(c, 52, 26, 3, 3, '#5aa040');
    } else {
      oval(c, 40, 34, 30, 21, '#3d7fd6'); oval(c, 40, 36, 26, 16, '#2e6ac0');
      for (let i = 0; i < 4; i++) R(c, 22 + ((i * 13 + frame * 3) % 34), 26 + i * 4, 6, 1, '#6aa6ee');
      R(c, 26, 22, 6, 4, '#4aa040'); R(c, 27, 23, 4, 2, '#6ac060'); R(c, 54, 40, 5, 3, '#4aa040');
    }
  });
}

// ======================= FURNITURE / DECOR =======================
export function paintFurn(c: C, id: string, W: number, H: number, ox = 0, oy = 0) {
  const b = oy + H; // baseline
  switch (id) {
    case 'chair': R(c, ox + 4, b - 18, 8, 9, '#8a5a30'); R(c, ox + 3, b - 9, 10, 3, '#a0703a'); R(c, ox + 4, b - 6, 2, 6, '#7a5028'); R(c, ox + 10, b - 6, 2, 6, '#7a5028'); break;
    case 'table': case 'cafetable': {
      const w = id === 'cafetable' ? 14 : W - 2;
      R(c, ox + (W - w) / 2, b - 12, w, 5, '#b07a45'); R(c, ox + (W - w) / 2, b - 12, w, 1, '#c89060');
      R(c, ox + (W - w) / 2 + 1, b - 7, 2, 7, '#7a5028'); R(c, ox + (W + w) / 2 - 3, b - 7, 2, 7, '#7a5028');
      if (id === 'cafetable') { R(c, ox + 6, b - 15, 3, 3, '#ffffff'); R(c, ox + 7, b - 15, 1, 1, '#6a4020'); }
      break;
    }
    case 'rug': R(c, ox + 1, oy + 2, W - 2, H - 4, '#c04a3a'); R(c, ox + 3, oy + 4, W - 6, H - 8, '#e8c070'); R(c, ox + 5, oy + 6, W - 10, H - 12, '#c04a3a'); break;
    case 'lamp': R(c, ox + 7, b - 16, 2, 15, '#6a4a2a'); R(c, ox + 5, b - 2, 6, 2, '#4a3020'); R(c, ox + 3, b - 24, 10, 8, '#f0e0a0'); R(c, ox + 4, b - 24, 8, 1, '#fff8d0'); break;
    case 'plant': R(c, ox + 4, b - 7, 8, 7, '#a0603a'); R(c, ox + 4, b - 7, 8, 1, '#c08050'); disc(c, ox + 8, b - 12, 5, '#3a9a4a'); disc(c, ox + 6, b - 14, 3, '#5ac060'); break;
    case 'bookshelf': case 'bookcase': case 'shelf': {
      R(c, ox + 1, b - 26, W - 2, 26, '#7a5028'); R(c, ox + 2, b - 25, W - 4, 24, '#5a3a1a');
      const cols = id === 'shelf' ? ['#e8402a', '#f2d04a', '#6ac04a', '#e8b060', '#ffffff'] : ['#c04a3a', '#3a6aaa', '#4a9a4a', '#d0a040', '#7a4a9a'];
      for (let row = 0; row < 3; row++) {
        R(c, ox + 2, b - 25 + row * 8 + 7, W - 4, 1, '#8a6038');
        for (let x = ox + 3; x < ox + W - 4; x += 3) R(c, x, b - 25 + row * 8 + (id === 'shelf' ? 3 : 1), 2, id === 'shelf' ? 4 : 6, cols[(x + row) % cols.length]);
      }
      break;
    }
    case 'painting': R(c, ox + 2, b - 22, 12, 10, '#c09040'); R(c, ox + 3, b - 21, 10, 8, '#5ab0e0'); R(c, ox + 3, b - 16, 10, 3, '#f0dca0'); disc(c, ox + 10, b - 19, 1, '#fff070'); break;
    case 'sofa': R(c, ox + 1, b - 16, W - 2, 8, '#3a5a9a'); R(c, ox + 1, b - 10, W - 2, 8, '#5a7ac0'); R(c, ox, b - 13, 4, 11, '#3a5a9a'); R(c, ox + W - 4, b - 13, 4, 11, '#3a5a9a'); R(c, ox + 3, b - 2, 2, 2, '#4a3020'); R(c, ox + W - 5, b - 2, 2, 2, '#4a3020'); break;
    case 'fireplace': R(c, ox + 1, b - 22, W - 2, 22, '#9a9a9a'); R(c, ox, b - 24, W, 3, '#7a7a7a'); R(c, ox + 6, b - 14, W - 12, 14, '#2a1a1a'); disc(c, ox + W / 2, b - 4, 4, '#ff8a3a'); disc(c, ox + W / 2, b - 5, 2, '#ffe060'); break;
    case 'aquarium': R(c, ox + 1, b - 20, W - 2, 14, '#5ab0e0'); R(c, ox + 1, b - 20, W - 2, 2, '#9ad8f8'); R(c, ox + 1, b - 6, W - 2, 6, '#4a3a2a'); R(c, ox + 8, b - 14, 4, 2, '#ffb03a'); R(c, ox + 18, b - 11, 3, 2, '#ff6a8a'); R(c, ox + 4, b - 9, 2, 3, '#3a9a4a'); break;
    case 'piano': R(c, ox + 1, b - 22, W - 2, 16, '#3a2a2a'); R(c, ox + 2, b - 10, W - 4, 3, '#f0f0f0'); for (let x = ox + 3; x < ox + W - 3; x += 3) R(c, x, b - 10, 1, 2, '#1a1a1a'); R(c, ox + 2, b - 6, 2, 6, '#2a1a1a'); R(c, ox + W - 4, b - 6, 2, 6, '#2a1a1a'); break;
    case 'telescope': R(c, ox + 7, b - 8, 2, 8, '#6a4a2a'); R(c, ox + 4, b - 1, 8, 1, '#6a4a2a'); c.save(); c.translate(ox + 8, b - 10); c.rotate(-0.6); R(c, -2, -3, 12, 4, '#d0a040'); R(c, 9, -3, 2, 4, '#9ad0f0'); c.restore(); break;
    case 'hat': R(c, ox + 3, b - 3, 10, 2, '#3a2a4a'); R(c, ox + 5, b - 22, 6, 19, '#3a2a4a'); R(c, ox + 5, b - 8, 6, 2, '#d0a040'); break;
    case 'stove': R(c, ox + 1, b - 16, 14, 16, '#4a4a50'); R(c, ox + 2, b - 15, 12, 2, '#6a6a70'); R(c, ox + 3, b - 10, 10, 7, '#2a2a30'); R(c, ox + 3, b - 18, 3, 2, '#2a2a30'); break;
    case 'counter': R(c, ox, b - 14, W, 14, '#a0703a'); R(c, ox, b - 15, W, 3, '#e8e0d0'); break;
    case 'oven': R(c, ox + 1, b - 20, W - 2, 20, '#b05a3a'); R(c, ox + 4, b - 12, W - 8, 8, '#2a1a1a'); disc(c, ox + W / 2, b - 7, 2, '#ff8a3a'); break;
    case 'anvil': R(c, ox + 2, b - 10, 12, 3, '#3a3a40'); R(c, ox + 6, b - 7, 4, 4, '#3a3a40'); R(c, ox + 3, b - 3, 10, 3, '#4a4a50'); R(c, ox + 2, b - 10, 12, 1, '#6a6a70'); break;
    case 'furnace': R(c, ox + 1, b - 22, W - 2, 22, '#6a5a5a'); R(c, ox + 4, b - 12, W - 8, 8, '#2a1a1a'); disc(c, ox + W / 2, b - 7, 3, '#ff6a2a'); disc(c, ox + W / 2, b - 8, 1, '#ffe060'); break;
    case 'cot': case 'bed2': R(c, ox + 1, oy + 2, W - 2, H - 2, '#8a5a30'); R(c, ox + 2, oy + 3, W - 4, 6, '#ffffff'); R(c, ox + 2, oy + 9, W - 4, H - 10, id === 'cot' ? '#9ad0f0' : '#c06a8a'); break;
    case 'desk': R(c, ox, b - 14, W, 10, '#6a3a2a'); R(c, ox, b - 14, W, 2, '#8a5a3a'); R(c, ox + 2, b - 4, 3, 4, '#4a2a1a'); R(c, ox + W - 5, b - 4, 3, 4, '#4a2a1a'); R(c, ox + 6, b - 17, 6, 3, '#f0f0e0'); break;
    case 'portrait': R(c, ox + 4, oy + 2, W - 8, 12, '#d0a040'); R(c, ox + 6, oy + 4, W - 12, 8, '#6a3a7a'); disc(c, ox + W / 2, oy + 7, 2, '#f0c8a0'); break;
    case 'window': R(c, ox + 3, oy + 3, W - 6, 10, '#6a4a2a'); R(c, ox + 4, oy + 4, W - 8, 8, '#9ad0f0'); R(c, ox + W / 2, oy + 4, 1, 8, '#6a4a2a'); break;
    case 'easel': R(c, ox + 4, b - 20, 8, 10, '#ffffff'); R(c, ox + 5, b - 19, 3, 3, '#e04a5a'); R(c, ox + 8, b - 16, 3, 4, '#5ab0e0'); R(c, ox + 3, b - 10, 2, 10, '#8a5a30'); R(c, ox + 11, b - 10, 2, 10, '#8a5a30'); break;
    case 'toys': R(c, ox + 3, b - 5, 4, 4, '#e04a5a'); disc(c, ox + 11, b - 4, 3, '#5ab0e0'); break;
    case 'logs': for (let i = 0; i < 3; i++) { disc(c, ox + 6 + i * 9, b - 5, 4, '#8a5a30'); disc(c, ox + 6 + i * 9, b - 5, 2, '#c09060'); } break;
    case 'anchor': R(c, ox + 7, b - 18, 2, 16, '#4a4a58'); R(c, ox + 3, b - 4, 10, 2, '#4a4a58'); R(c, ox + 2, b - 7, 2, 4, '#4a4a58'); R(c, ox + 12, b - 7, 2, 4, '#4a4a58'); disc(c, ox + 8, b - 19, 2, '#4a4a58'); break;
    case 'wheel': disc(c, ox + 8, b - 12, 6, '#8a5a30'); disc(c, ox + 8, b - 12, 4, '#e8d7b5'); disc(c, ox + 8, b - 12, 1, '#8a5a30'); break;
    case 'mat': R(c, ox + 2, oy + 4, 12, 8, '#8a6a4a'); R(c, ox + 3, oy + 5, 10, 6, '#a88a5a'); break;
    case 'nestbox': R(c, ox + 1, oy + 2, W - 2, H - 2, '#8a5a30'); R(c, ox + 3, oy + 6, W - 6, 6, '#e8c860'); R(c, ox + 3, oy + 20, W - 6, 6, '#e8c860'); break;
    case 'chalkboard': R(c, ox + 2, oy + 2, W - 4, 12, '#6a4a2a'); R(c, ox + 3, oy + 3, W - 6, 10, '#2a4a3a'); R(c, ox + 6, oy + 5, 20, 1, '#e8e8e0'); R(c, ox + 6, oy + 8, 28, 1, '#e8e8e0'); R(c, ox + 40, oy + 5, 10, 5, 'rgba(232,232,224,0.7)'); R(c, ox + W - 14, oy + 11, 6, 1, '#ffffff'); break;
    case 'schooldesk': R(c, ox + 2, b - 12, 12, 4, '#b07a45'); R(c, ox + 2, b - 12, 12, 1, '#c89060'); R(c, ox + 3, b - 8, 2, 8, '#7a5028'); R(c, ox + 11, b - 8, 2, 8, '#7a5028'); R(c, ox + 5, b - 14, 4, 2, '#ffffff'); break;
    case 'globe': R(c, ox + 7, b - 4, 2, 4, '#6a4a2a'); R(c, ox + 4, b - 1, 8, 1, '#6a4a2a'); disc(c, ox + 8, b - 10, 5, '#3a7ac0'); R(c, ox + 5, b - 13, 3, 3, '#5aa040'); R(c, ox + 9, b - 9, 3, 2, '#5aa040'); break;
    case 'easter_basket': oval(c, ox + 8, b - 5, 6, 4, '#c09050'); R(c, ox + 2, b - 9, 12, 2, '#a07030'); c.strokeStyle = '#a07030'; c.beginPath(); c.arc(ox + 8, b - 9, 5, Math.PI, 0); c.stroke(); for (const [x, col] of [[5, '#ff9ad0'], [8, '#9ad0ff'], [11, '#ffe060']] as [number, string][]) oval(c, ox + x, b - 10, 2, 2, col); break;
    case 'firefly_jar': R(c, ox + 4, b - 14, 8, 13, 'rgba(200,232,240,0.7)'); R(c, ox + 4, b - 16, 8, 2, '#8a5a30'); for (const [x, y] of [[6, 10], [9, 6], [7, 4], [10, 11]]) R(c, ox + x, b - y, 1, 1, '#e8ff7a'); break;
    case 'trophy': R(c, ox + 4, b - 18, 8, 7, '#ffd23a'); R(c, ox + 2, b - 17, 2, 4, '#ffd23a'); R(c, ox + 12, b - 17, 2, 4, '#ffd23a'); R(c, ox + 7, b - 11, 2, 5, '#d0a020'); R(c, ox + 4, b - 6, 8, 3, '#6a4a2a'); R(c, ox + 5, b - 17, 2, 3, '#fff0a0'); break;
    case 'blue_ribbon': disc(c, ox + 8, oy + 6, 4, '#3a6ae0'); disc(c, ox + 8, oy + 6, 2, '#ffd23a'); R(c, ox + 5, oy + 9, 2, 6, '#3a6ae0'); R(c, ox + 9, oy + 9, 2, 6, '#3a6ae0'); break;
    case 'jack_o_lantern': oval(c, ox + 8, b - 6, 6, 5, '#f08a2a'); R(c, ox + 7, b - 12, 2, 2, '#4a7a2a'); R(c, ox + 5, b - 8, 2, 2, '#ffe060'); R(c, ox + 9, b - 8, 2, 2, '#ffe060'); R(c, ox + 5, b - 5, 6, 1, '#ffe060'); break;
    case 'christmas_tree': case 'xmastree': {
      R(c, ox + 7, b - 4, 2, 4, '#6a4a2a');
      for (let i = 0; i < 3; i++) for (let y = 0; y < 8; y++) { const w = y + 1 + i; R(c, ox + 8 - w, b - 28 + i * 7 + y, w * 2, 1, y % 3 === 0 ? '#3a8a4a' : '#2a7a3a'); }
      R(c, ox + 7, b - 31, 2, 3, '#ffd23a');
      for (const [x, y, col] of [[5, 22, '#e83a3a'], [10, 18, '#ffd23a'], [4, 12, '#5ab0e0'], [11, 10, '#e83a3a'], [8, 15, '#ffffff'], [6, 7, '#ffd23a']] as [number, number, string][]) R(c, ox + x, b - y, 1, 1, col);
      break;
    }
    case 'museum_bust': R(c, ox + 3, b - 5, 10, 5, '#b0b0b0'); R(c, ox + 5, b - 12, 6, 7, '#e8e8e8'); disc(c, ox + 8, b - 15, 3, '#f0f0f0'); break;
    case 'golden_statue': R(c, ox + 3, b - 4, 10, 4, '#a07010'); R(c, ox + 5, b - 14, 6, 10, '#ffd23a'); disc(c, ox + 8, b - 16, 2, '#ffe060'); R(c, ox + 6, b - 28, 4, 12, '#ffd23a'); R(c, ox + 4, b - 17, 8, 1, '#ffd23a'); break;
    default: if (!furnExtra(c, id, W, H, ox, oy) && !furn3(c, id, W, H, ox, oy) && !furn5(c, id, W, H, ox, oy)) R(c, ox + 2, b - 12, W - 4, 12, '#a0703a');
  }
}

function decorDraw(c: C, o: Obj, x: number, y: number, env: Env) {
  const d = o.data?.d; const W = o.w * 16, H = o.h * 16;
  switch (d) {
    case 'bench': R(c, x + 1, y + 4, W - 2, 3, '#a0703a'); R(c, x + 1, y + 8, W - 2, 3, '#b8854a'); R(c, x + 2, y + 11, 2, 5, '#5a3a20'); R(c, x + W - 4, y + 11, 2, 5, '#5a3a20'); break;
    case 'flowerbed': {
      R(c, x, y + 6, W, 10, '#8a5a30'); R(c, x + 1, y + 7, W - 2, 8, '#6a4020');
      if (env.season !== 3) for (let i = 0; i < W / 4; i++) { const col = FLOWERS[(i + o.x) % FLOWERS.length]; R(c, x + 2 + i * 4, y + 4 + (i % 2) * 2, 3, 3, col); R(c, x + 3 + i * 4, y + 7, 1, 3, '#3a8a3a'); }
      break;
    }
    case 'bush': {
      const g = env.season === 2 ? ['#9a6a2a', '#c08a3a'] : env.season === 3 ? ['#c8d4dc', '#eef4f8'] : ['#2e7a32', '#4fa84a'];
      disc(c, x + 8, y + 9, 7, g[0]); disc(c, x + 7, y + 7, 5, g[1]);
      if (env.season === 1) { R(c, x + 4, y + 8, 2, 2, '#e04a8a'); R(c, x + 10, y + 5, 2, 2, '#e04a8a'); }
      break;
    }
    case 'well': R(c, x + 2, y + 12, W - 4, H - 12, '#8a8580'); R(c, x + 4, y + 14, W - 8, 4, '#2a4a7a'); R(c, x + 3, y, 2, 14, '#6a4a2a'); R(c, x + W - 5, y, 2, 14, '#6a4a2a'); R(c, x, y - 2, W, 4, '#9a3a2a'); break;
    case 'umbrella': R(c, x + 7, y - 6, 2, 22, '#e8e0d0'); for (let i = 0; i < 6; i++) R(c, x - 6 + i * 4, y - 10 + Math.abs(i - 2.5), 4, 4, i % 2 ? '#e04a4a' : '#ffffff'); break;
    case 'towel': R(c, x + 1, y + 2, 14, 12, '#5ab0e0'); R(c, x + 1, y + 5, 14, 2, '#ffffff'); R(c, x + 1, y + 10, 14, 2, '#ffffff'); break;
    case 'crate': R(c, x + 1, y + 2, 14, 14, '#a0703a'); R(c, x + 1, y + 2, 14, 2, '#c09060'); R(c, x + 2, y + 8, 12, 1, '#7a5028'); R(c, x + 7, y + 3, 1, 12, '#7a5028'); break;
    case 'barrel': oval(c, x + 8, y + 9, 6, 7, '#8a5a30'); R(c, x + 2, y + 5, 12, 1, '#4a4a50'); R(c, x + 2, y + 12, 12, 1, '#4a4a50'); oval(c, x + 8, y + 3, 5, 2, '#a0703a'); break;
    case 'hay': R(c, x + 1, y + 4, 14, 12, '#e8c860'); R(c, x + 1, y + 4, 14, 2, '#f8e080'); R(c, x + 1, y + 9, 14, 1, '#c0a040'); R(c, x + 1, y + 13, 14, 1, '#c0a040'); break;
    case 'cow': drawAnimal(c, 'cow', x + 8, y + 15, 2, Math.floor(env.t * 2) % 2, false); break;
    case 'crystal': { const g = 0.6 + Math.sin(env.t * 2 + o.x) * 0.2; c.globalAlpha = g; R(c, x + 6, y + 2, 4, 12, '#a0e0ff'); R(c, x + 3, y + 7, 3, 8, '#c0a0ff'); R(c, x + 10, y + 6, 3, 9, '#80c0ff'); c.globalAlpha = 1; R(c, x + 7, y + 3, 1, 6, '#ffffff'); break; }
    case 'kelp': { const sw = Math.sin(env.t * 1.5 + o.x) * 2; for (let i = 0; i < 14; i++) R(c, x + 7 + Math.round(sw * i / 14), y + 15 - i * 1.4, 2, 2, (o.data.v ?? 0) === 1 ? '#2a8a5a' : '#3aa06a'); break; }
    case 'coralbig': { const col = ['#ff7a7a', '#ffb03a', '#c06aff'][o.data.v ?? 0]; R(c, x + 7, y + 4, 2, 12, col); R(c, x + 3, y + 6, 2, 8, col); R(c, x + 11, y + 2, 2, 10, col); R(c, x + 3, y + 10, 10, 2, col); break; }
    case 'mirror': oval(c, x + 8, y + 8, 5, 7, '#c09040'); oval(c, x + 8, y + 8, 4, 6, '#bfe4f4'); R(c, x + 6, y + 4, 1, 4, '#ffffff'); R(c, x + 8, y + 3, 1, 2, '#ffffff'); break;
    case 'calendar': R(c, x + 3, y + 2, 10, 11, '#ffffff'); R(c, x + 3, y + 2, 10, 3, '#c04a3a'); for (let i = 0; i < 6; i++) R(c, x + 4 + (i % 3) * 3, y + 6 + Math.floor(i / 3) * 3, 2, 2, '#c8b8a0'); break;
    case 'gifts': R(c, x + 2, y + 8, 7, 7, '#e83a3a'); R(c, x + 5, y + 8, 1, 7, '#ffd23a'); R(c, x + 8, y + 10, 6, 5, '#3a8ae0'); R(c, x + 10, y + 10, 1, 5, '#ffffff'); R(c, x + 3, y + 6, 4, 2, '#ffd23a'); break;
    case 'lanternpost': R(c, x + 7, y - 8, 2, 24, '#4a3a2a'); R(c, x + 4, y - 14, 8, 7, '#c04a3a'); R(c, x + 5, y - 13, 6, 5, '#ffd870'); R(c, x + 5, y - 15, 6, 1, '#4a3a2a'); break;
    case 'pumpkin': oval(c, x + 8, y + 10, 6, 5, '#f08a2a'); R(c, x + 5, y + 6, 1, 8, '#d06a1a'); R(c, x + 10, y + 6, 1, 8, '#d06a1a'); R(c, x + 7, y + 3, 2, 3, '#4a7a2a');
      if (o.data?.light) { const f = Math.sin(env.t * 9 + o.x) > 0 ? '#ffe060' : '#ffc030'; R(c, x + 5, y + 8, 2, 2, f); R(c, x + 9, y + 8, 2, 2, f); R(c, x + 5, y + 12, 6, 1, f); } break;
    case 'bigegg': oval(c, x + 8, y + 8, 5, 7, ['#ff9ad0', '#9ad0ff', '#ffe060', '#a0f0a0'][o.x % 4]); R(c, x + 4, y + 7, 9, 2, '#ffffff'); R(c, x + 5, y + 11, 7, 1, '#e86a8a'); break;
    case 'bunting': { const cols = o.data?.fest === 'halloween' ? ['#f08a2a', '#3a2a4a'] : o.data?.fest === 'christmas' ? ['#e83a3a', '#3a9a4a'] : ['#ff6a8a', '#ffe060', '#5ab0e0', '#6ad06a'];
      R(c, x, y - 18, 16, 1, '#6a4a2a'); for (let i = 0; i < 2; i++) { const col = cols[(o.x + i) % cols.length]; for (let k = 0; k < 5; k++) R(c, x + 2 + i * 8 + Math.floor(k / 2), y - 17 + k, 5 - k, 1, col); } break; }
    case 'bonfire': {
      for (let i = 0; i < 4; i++) R(c, x + 1 + i * 3, y + 10, 3, 5, '#6a4020');
      const f = env.t * 8;
      disc(c, x + 8, y + 7, 5, '#e84a1a'); disc(c, x + 8 + Math.round(Math.sin(f)), y + 4, 3, '#ff8a2a'); disc(c, x + 8, y + 2 - Math.round(Math.abs(Math.sin(f * 1.3))), 2, '#ffe060');
      break;
    }
    case 'banner': R(c, x + 1, y - 10, 2, 26, '#6a4a2a'); R(c, x + 13, y - 10, 2, 26, '#6a4a2a'); R(c, x - 6, y - 12, 28, 10, '#3a6ae0'); R(c, x - 4, y - 9, 24, 1, '#ffffff'); R(c, x - 2, y - 6, 20, 1, '#ffffff'); break;
    case 'judgetable': R(c, x, y + 4, W, 10, '#e8e0d0'); R(c, x, y + 4, W, 2, '#ffffff'); R(c, x + 2, y + 14, 2, 2, '#6a4a2a'); R(c, x + W - 4, y + 14, 2, 2, '#6a4a2a'); disc(c, x + 8, y + 2, 3, '#f08a2a'); oval(c, x + 24, y + 2, 4, 2, '#c03a6a'); R(c, x + 34, y - 2, 3, 6, '#f2d04a'); break;
    case 'scarecrowdecor': drawScarecrow(c, x, y, true); break;
    case 'wreck': R(c, x, y + 10, W, H - 10, '#5a3e24'); R(c, x + 4, y + 6, W - 8, 6, '#6a4a2a'); R(c, x + 20, y - 14, 3, 24, '#4a3020'); R(c, x + 8, y + 16, 6, 6, '#2a1a10'); break;
    default:
      if (!decorExtra(c, d, x, y, W, H, env) && !decor3(c, d, x, y, W, H, env)) paintFurn(c, d, W, H, x, y);
  }
}

// ======================= OBJECT DRAW =======================
export function objSortY(o: Obj) {
  if (o.kind === 'rug' || (o.kind === 'furn' && !o.solid) || o.kind === 'digspot' || o.kind === 'divespot' || (o.kind === 'decor' && (o.data?.d === 'mat' || o.data?.d === 'towel' || o.data?.d === 'window' || o.data?.d === 'portrait'))) return -9999 + o.y;
  return (o.y + o.h) * 16 - 1;
}

export function drawObj(c: C, o: Obj, x: number, y: number, env: Env) {
  const d = o.data || {};
  const shake = d.shake ? Math.sin(env.t * 60) * d.shake : 0;
  switch (o.kind) {
    case 'tree': {
      const sh = shadowOffset(env);
      if (sh) oval(c, x + 8 + sh.dx, y + 13, Math.round(9 * sh.len), 3, `rgba(10,30,10,${0.22 * sh.a})`);
      c.drawImage(treeSprite(d.t || 'oak', treeSeason(env, o), (o.x * 7 + o.y * 13) % 3), Math.round(x - 8 + shake), y - 32);
      if (d.tap) drawTap(c, x, y, !!d.tap.ready);
      break;
    }
    case 'stump': oval(c, x + 8, y + 11, 6, 4, '#5e3e22'); R(c, x + 2, y + 6, 12, 6, '#7a5230'); oval(c, x + 8, y + 6, 6, 3, '#c09060'); oval(c, x + 8, y + 6, 3, 1, '#a07040'); break;
    case 'rock': oval(c, x + 8, y + 14, 6, 2, 'rgba(0,0,0,0.18)'); c.drawImage(rockSprite(d.ore, false, (o.x + o.y * 3) % 3), Math.round(x + shake), y); break;
    case 'boulder': c.drawImage(rockSprite(null, true), Math.round(x + shake), y); break;
    case 'standing_stone': R(c, x + 4, y - 14, 8, 28, '#8a8a90'); R(c, x + 4, y - 14, 3, 28, '#a0a0a8'); R(c, x + 3, y + 12, 10, 3, '#6a6a70'); break;
    case 'weed': {
      const g = env.season === 2 ? '#9a8a3a' : env.season === 3 ? '#a0a8b0' : '#3e8a2e';
      const g2 = env.season === 2 ? '#b8a048' : env.season === 3 ? '#c0c8d0' : '#5aaa40';
      R(c, x + 4, y + 8, 2, 7, g); R(c, x + 7, y + 5, 2, 10, g2); R(c, x + 10, y + 7, 2, 8, g); R(c, x + 2, y + 10, 3, 2, g2); R(c, x + 11, y + 9, 3, 2, g2);
      if (d.v === 1) R(c, x + 7, y + 4, 2, 2, '#ffe060');
      break;
    }
    case 'crop': {
      const cd = CROPS[d.crop]; if (!cd) break;
      const ripe = d.grown >= cd.days;
      const stage = ripe ? 3 : Math.min(3, Math.floor((d.grown / cd.days) * 4));
      if (d.heirloom && !d.dead) c.drawImage(cropSprite(d.crop, stage, ripe, d.dead), x - 1, y - 10, 18, 18);
      else c.drawImage(cropSprite(d.crop, stage, ripe, d.dead), x, y - 8);
      if (d.seeded) drawSeeded(c, x, y, env.t);
      if (d.heirloom) drawHeirloomMark(c, x, y);
      if (d.cover) drawCover(c, d.cover, x, y);
      if (d.disease && !d.dead) drawDisease(c, d.disease, x, y);
      if (ripe && Math.floor(env.t * 2 + o.x) % 6 === 0) R(c, x + 12, y - 6, 2, 2, '#ffffff');
      if (d.fert) { R(c, x + 2, y + 13, 3, 2, '#5a3a1a'); R(c, x + 11, y + 13, 3, 2, '#5a3a1a'); }
      if (!d.dead && cd.best === env.s.season && Math.floor(env.t * 1.5 + o.x * 3 + o.y) % 7 === 0) { R(c, x + 3, y - 2, 1, 3, '#b8ff8a'); R(c, x + 2, y - 1, 3, 1, '#b8ff8a'); }
      break;
    }
    case 'forage': {
      const bob = d.decor ? 0 : Math.sin(env.t * 3 + o.x + o.y) * 1;
      if (d.decor) { R(c, x + 6, y + 9, 2, 5, '#e8e0d0'); oval(c, x + 7, y + 8, 4, 2, '#c04a3a'); R(c, x + 5, y + 7, 1, 1, '#ffffff'); break; }
      oval(c, x + 8, y + 14, 4, 1, 'rgba(0,0,0,0.2)');
      c.drawImage(itemIcon(d.item), x + 2, Math.round(y + 1 + bob), 12, 12);
      break;
    }
    case 'digspot': { const w = Math.floor(env.t * 4 + o.x) % 2; R(c, x + 5 + w, y + 8, 1, 4, '#5a3a20'); R(c, x + 8 - w, y + 7, 1, 5, '#5a3a20'); R(c, x + 11, y + 9 + w, 1, 3, '#5a3a20'); R(c, x + 4, y + 12, 9, 1, '#6a4a2a'); break; }
    case 'building': {
      if (d.style === 'fishpond') { c.drawImage(pondSprite(env.s.pondLvl, env.s.pondLvl ? env.frame : 0), x, y); break; }
      let lvl = 1;
      if (d.farmB === 'house') lvl = env.s.houseLvl; else if (d.farmB === 'coop') lvl = env.s.coopLvl; else if (d.farmB === 'barn') lvl = env.s.barnLvl; else if (d.farmB === 'greenhouse') lvl = env.s.greenhouseLvl || 0;
      const sh = shadowOffset(env);
      if (sh) { c.fillStyle = `rgba(10,20,10,${0.2 * sh.a})`; c.fillRect(x + 4 + sh.dx, y + o.h * 16 - 2, o.w * 16, 4); if (sh.dx > 0) c.fillRect(x + o.w * 16, y + 6, sh.dx, o.h * 16 - 4); else if (sh.dx < 0) c.fillRect(x + sh.dx, y + 6, -sh.dx, o.h * 16 - 4); }
      const spr = buildingSprite(d.style, o.w * 16, o.h * 16, lvl, env.night);
      c.drawImage(spr, x, y - (spr.height - o.h * 16));
      break;
    }
    case 'fence': R(c, x + 6, y + 2, 4, 13, '#a07a4a'); R(c, x + 6, y + 2, 4, 1, '#c09a6a'); R(c, x, y + 5, 16, 2, '#b08a5a'); R(c, x, y + 10, 16, 2, '#b08a5a'); break;
    case 'bin': R(c, x + 1, y + 3, 14, 13, '#8a5a30'); R(c, x, y + 1, 16, 4, '#a0703a'); R(c, x + 1, y + 8, 14, 1, '#6a4020'); R(c, x + 6, y + 2, 4, 1, '#ffd23a'); break;
    case 'mailbox': R(c, x + 7, y + 6, 2, 10, '#6a4a2a'); R(c, x + 3, y, 10, 7, '#3a6aaa'); R(c, x + 3, y, 10, 2, '#5a8acc'); R(c, x + 12, y + 1, 2, 4, '#e04a4a'); break;
    case 'bed': {
      const W = o.w * 16, H = o.h * 16;
      R(c, x + 1, y + 1, W - 2, H - 1, '#8a5a30'); R(c, x + 2, y + 3, W - 4, 7, '#ffffff'); R(c, x + 2, y + 10, W - 4, H - 12, '#5a7ac0'); R(c, x + 2, y + 10, W - 4, 2, '#7a9ae0');
      break;
    }
    case 'sign': R(c, x + 7, y + 8, 2, 8, '#6a4a2a'); R(c, x + 2, y + 1, 12, 8, '#b08a5a'); R(c, x + 2, y + 1, 12, 1, '#c8a070'); R(c, x + 4, y + 4, 8, 1, '#6a4a2a'); R(c, x + 4, y + 6, 6, 1, '#6a4a2a'); break;
    case 'lamp': R(c, x + 7, y - 10, 2, 26, '#3a3a40'); R(c, x + 5, y + 14, 6, 2, '#3a3a40'); R(c, x + 4, y - 16, 8, 7, '#3a3a40'); R(c, x + 5, y - 15, 6, 5, env.night ? '#ffe890' : '#c8d8e0'); break;
    case 'fountain': {
      const W = o.w * 16;
      oval(c, x + W / 2, y + 20, W / 2, 10, '#8a8580'); oval(c, x + W / 2, y + 19, W / 2 - 3, 7, '#3d7fd6');
      R(c, x + W / 2 - 2, y - 2, 4, 20, '#a8a29a'); oval(c, x + W / 2, y, 6, 3, '#a8a29a');
      const tuesday = (env.s.day % 7) === 2;
      if (!tuesday) for (let i = 0; i < 6; i++) { const p = (env.t * 1.5 + i / 6) % 1; R(c, x + W / 2 + Math.sin(i * 1.7) * p * 10, y - 6 - Math.sin(p * Math.PI) * 10, 1, 2, '#bfe4ff'); }
      break;
    }
    case 'statue': R(c, x + 2, y + 20, 28, 12, '#8a8580'); R(c, x + 2, y + 20, 28, 2, '#a8a29a'); R(c, x + 10, y + 4, 12, 16, '#a8a29a'); disc(c, x + 16, y + 2, 4, '#b0aaa2'); R(c, x + 12, y - 22, 8, 22, '#8a8580'); R(c, x + 9, y - 2, 14, 2, '#8a8580'); break;
    case 'board': R(c, x + 2, y - 10, 2, 26, '#6a4a2a'); R(c, x + 28, y - 10, 2, 26, '#6a4a2a'); R(c, x + 1, y - 12, 30, 18, '#a0703a'); R(c, x + 3, y - 10, 26, 14, '#c8a070'); R(c, x + 5, y - 8, 7, 8, '#ffffff'); R(c, x + 14, y - 9, 6, 6, '#ffe8a0'); R(c, x + 22, y - 8, 6, 9, '#ffd0d0'); break;
    case 'counter': R(c, x, y + 2, o.w * 16, 14, '#a0703a'); R(c, x, y, o.w * 16, 4, '#c89060'); for (let i = 1; i < o.w; i++) R(c, x + i * 16, y + 4, 1, 12, '#7a5028'); R(c, x + 4, y - 3, 6, 4, '#e8e0d0'); break;
    case 'trough': R(c, x + 1, y + 6, 14, 9, '#8a5a30'); R(c, x + 2, y + 7, 12, 5, '#5a3a20'); if (d.hay) { R(c, x + 2, y + 5, 12, 5, '#e8c860'); R(c, x + 4, y + 4, 3, 1, '#f8e080'); } break;
    case 'chest': {
      const open = env.s.flags['opened_' + d.id];
      R(c, x + 2, y + 6, 12, 9, '#8a5a30'); R(c, x + 2, y + (open ? 1 : 3), 12, 4, open ? '#6a4020' : '#a0703a'); R(c, x + 2, y + 9, 12, 1, '#d0a040'); R(c, x + 7, y + 7, 2, 3, '#ffd23a');
      if (!open && Math.floor(env.t * 2) % 4 === 0) R(c, x + 13, y + 2, 1, 1, '#ffffff');
      break;
    }
    case 'boat': {
      R(c, x + 2, y + 16, 28, 10, '#8a5a30'); R(c, x, y + 14, 32, 3, '#a0703a'); R(c, x + 4, y + 25, 24, 2, '#6a4020');
      R(c, x + 15, y - 14, 2, 30, '#6a4a2a');
      for (let i = 0; i < 22; i++) R(c, x + 17, y - 13 + i, Math.floor(i * 0.55), 1, '#f8f4ec');
      if (!env.s.boat && d.dock) { R(c, x + 4, y + 4, 10, 8, '#f0e0b0'); R(c, x + 5, y + 6, 8, 1, '#c04a3a'); }
      break;
    }
    case 'divespot': { const p = env.t * 2 + o.x; for (let i = 0; i < 4; i++) { const k = (p + i * 0.25) % 1; disc(c, x + 4 + i * 3, y + 12 - k * 10, 1 + (i % 2), 'rgba(220,245,255,0.85)'); } break; }
    case 'rope': R(c, x + 7, y - 40, 2, 52, '#c8a870'); R(c, x + 4, y + 10, 8, 3, '#c8a870'); c.fillStyle = 'rgba(255,255,220,0.15)'; c.fillRect(x - 8, y - 60, 32, 70); break;
    case 'ladder': R(c, x + 2, y + 2, 12, 12, '#1a120e'); R(c, x + 4, y, 2, 14, '#a07a4a'); R(c, x + 10, y, 2, 14, '#a07a4a'); for (let i = 0; i < 3; i++) R(c, x + 4, y + 2 + i * 4, 8, 1, '#a07a4a'); break;
    case 'ladder_up': R(c, x + 4, y - 16, 2, 30, '#a07a4a'); R(c, x + 10, y - 16, 2, 30, '#a07a4a'); for (let i = 0; i < 7; i++) R(c, x + 4, y - 14 + i * 4, 8, 1, '#a07a4a'); c.fillStyle = 'rgba(255,240,200,0.18)'; c.fillRect(x, y - 40, 16, 40); break;
    case 'mine_entrance': R(c, x, y - 8, 48, 40, '#6a5a4a'); oval(c, x + 24, y + 18, 16, 16, '#120c0a'); R(c, x + 8, y + 18, 32, 14, '#120c0a'); R(c, x + 6, y + 2, 4, 30, '#8a6a3a'); R(c, x + 38, y + 2, 4, 30, '#8a6a3a'); R(c, x + 4, y, 40, 4, '#8a6a3a'); break;
    case 'star': {
      const tw = Math.sin(env.t * 8) * 0.5 + 0.5;
      disc(c, x + 8, y + 9, 3 + Math.round(tw), '#fff4a0'); R(c, x + 7, y + 1, 2, 16, '#fffbe0'); R(c, x, y + 8, 16, 2, '#fffbe0'); disc(c, x + 8, y + 9, 2, '#ffffff');
      break;
    }
    case 'shrine': R(c, x + 3, y - 6, 10, 20, '#9aa8b0'); R(c, x + 2, y + 12, 12, 4, '#7a8890'); oval(c, x + 8, y - 6, 6, 4, '#b8c8d0'); disc(c, x + 8, y + 2, 2, env.s.creatures[d.id] ? '#5ad0ff' : '#5a6870'); break;
    case 'nest': oval(c, x + 8, y + 10, 8, 5, '#b8c0c8'); oval(c, x + 8, y + 9, 6, 3, '#6a7078'); for (let i = 0; i < 5; i++) R(c, x + 1 + i * 3, y + 7 + (i % 2), 4, 1, '#e0e8f0'); break;
    case 'rune': {
      R(c, x + 2, y + 2, 12, 13, d.lit ? '#a0c8a0' : '#8a8a90'); R(c, x + 2, y + 2, 12, 2, d.lit ? '#c0e8c0' : '#a0a0a8'); R(c, x + 1, y + 13, 14, 3, '#6a6a70');
      const g = d.lit ? '#fff070' : '#4a4a50';
      runeSymbol(c, d.sym, x + 8, y + 8, g);
      break;
    }
    case 'lightstone': oval(c, x + 8, y + 10, 6, 5, '#6a7a7a'); oval(c, x + 8, y + 9, 5, 4, d.lit ? '#9affe0' : '#8a9a9a'); if (d.lit) disc(c, x + 8, y + 9, 2, '#ffffff'); break;
    case 'brazier': R(c, x + 4, y + 8, 8, 8, '#4a4a50'); oval(c, x + 8, y + 7, 7, 3, '#6a6a70'); if (d.lit) { const f = Math.sin(env.t * 10) * 1; disc(c, x + 8, y + 3, 4, '#ff6a2a'); disc(c, x + 8 + f, y + 1, 2, '#ffe060'); } else R(c, x + 4, y + 5, 8, 2, '#a0c0e0'); break;
    case 'ruin': R(c, x, y + 4, 48, 44, '#8a8a7a'); R(c, x + 4, y, 8, 30, '#9a9a8a'); R(c, x + 36, y + 6, 8, 24, '#9a9a8a'); R(c, x + 4, y + 8, 40, 4, '#7a7a6a'); R(c, x + 2, y + 40, 44, 8, '#6a7a5a'); break;
    case 'furn': { const id = d.item; const W = o.w * 16, H = o.h * 16; paintFurn(c, id === 'greeb_hat' ? 'hat' : id, W, H, x, y); break; }
    case 'decor': decorDraw(c, o, x, y, env); break;
    case 'sprinkler': case 'qsprinkler': sprinkler(c, x, y, o.kind === 'qsprinkler', env.t); break;
    case 'scarecrow': drawScarecrow(c, x, y); break;
    case 'gardenlamp': R(c, x + 7, y + 2, 2, 13, '#4a4a50'); R(c, x + 5, y + 14, 6, 2, '#4a4a50'); R(c, x + 4, y - 4, 8, 7, '#4a4a50'); R(c, x + 5, y - 3, 6, 5, env.night ? '#ffe890' : '#e8d090'); break;
    case 'pedestal': {
      R(c, x + 3, y + 6, 10, 10, '#c8c4bc'); R(c, x + 2, y + 5, 12, 2, '#e0dcd4'); R(c, x + 2, y + 14, 12, 2, '#a8a49c');
      const id = (env.s.museum || [])[d.i] ? MUSEUM_ORDER[d.i] : null;
      if (id) c.drawImage(itemIcon(id), x + 2, y - 7, 12, 12);
      else { R(c, x + 6, y + 1, 4, 4, 'rgba(0,0,0,0.12)'); }
      break;
    }
    case 'lectern': R(c, x + 6, y + 6, 4, 10, '#6a4020'); R(c, x + 2, y + 2, 12, 6, '#8a5a30'); R(c, x + 3, y + 3, 10, 3, '#f0e8d0'); R(c, x + 4, y + 14, 8, 2, '#4a2a10'); break;
    default: if (!drawObjExtra(c, o, x, y, env) && !drawObj3(c, o, x, y, env) && !drawObj4(c, o, x, y, env) && !drawObj5(c, o, x, y, env) && !drawObj6(c, o, x, y, env)) R(c, x + 2, y + 2, 12, 12, '#ff00ff');
  }
}

function drawScarecrow(c: C, x: number, y: number, spooky = false) {
  R(c, x + 7, y - 6, 2, 22, '#7a5230'); R(c, x + 1, y - 2, 14, 2, '#7a5230');
  R(c, x + 4, y - 4, 8, 9, spooky ? '#3a2a4a' : '#c04a3a'); R(c, x + 4, y + 1, 8, 1, '#e8c860');
  disc(c, x + 8, y - 9, 3, '#e8d090'); R(c, x + 6, y - 10, 1, 1, '#2a2a2a'); R(c, x + 9, y - 10, 1, 1, '#2a2a2a');
  R(c, x + 3, y - 13, 10, 2, '#a07a30'); R(c, x + 5, y - 16, 6, 3, '#a07a30');
  for (const sx of [1, 13]) R(c, x + sx, y - 3, 2, 3, '#e8c860');
}

function sprinkler(c: C, x: number, y: number, q: boolean, t: number) {
  const metal = q ? '#d8d8e0' : '#c8783a';
  R(c, x + 4, y + 9, 8, 5, shade(metal, -0.25)); R(c, x + 5, y + 6, 6, 4, metal); R(c, x + 7, y + 3, 2, 4, metal); R(c, x + 6, y + 2, 4, 1, '#5ab0e0');
  if (q) { R(c, x + 3, y + 10, 1, 2, '#5ab0e0'); R(c, x + 12, y + 10, 1, 2, '#5ab0e0'); }
}

function runeSymbol(c: C, sym: string, x: number, y: number, col: string) {
  switch (sym) {
    case 'sun': disc(c, x, y, 2, col); R(c, x, y - 4, 1, 2, col); R(c, x, y + 3, 1, 2, col); R(c, x - 4, y, 2, 1, col); R(c, x + 3, y, 2, 1, col); break;
    case 'rain': for (const [a, b] of [[-3, -2], [0, -3], [3, -1], [-2, 2], [2, 2]]) R(c, x + a, y + b, 1, 2, col); break;
    case 'leaf': oval(c, x, y, 2, 4, col); R(c, x, y + 3, 1, 2, col); break;
    case 'moon': disc(c, x, y, 3, col); disc(c, x + 2, y - 1, 2, '#8a8a90'); break;
    case 'star': R(c, x, y - 3, 1, 7, col); R(c, x - 3, y, 7, 1, col); R(c, x - 1, y - 1, 3, 3, col); break;
  }
}

// ======================= CHARACTERS =======================
/** Used for blinking: characters blink every few seconds, staggered by their colours. */
const blinkSeed = (L: Look) => (L.shirt.charCodeAt(2) * 7 + L.hair.charCodeAt(3) * 3) % 50;

export function drawChar(c: C, L: Look, fx: number, fy: number, dir: number, frame: number, swing = 0) {
  const x = Math.round(fx) - 8, y = Math.round(fy) - 24;
  const kid = !!L.kid;
  const K = kid ? 5 : 0; // children are shorter: everything above the legs shifts down
  oval(c, x + 8, y + 23, kid ? 4 : 5, 1, 'rgba(0,0,0,0.25)');
  const step = frame % 4;
  const lA = step === 1 ? -1 : 0, lB = step === 3 ? -1 : 0;
  const bob = step % 2 === 1 ? -1 : 0;
  const side = dir === 1 || dir === 2;
  const skin = L.skin, hair = L.hair, skinD = shade(skin, -0.14), skinL = shade(skin, 0.12);
  const shirt = L.shirt, shirtD = shade(shirt, -0.22), shirtL = shade(shirt, 0.18);
  const pants = L.pants, pantsD = shade(pants, -0.25);
  const shoe = '#3a2a20', eye = L.eyes || '#2a1e18';
  const legTop = kid ? 20 : 18, legLen = kid ? 3 : 5;
  // ---- legs & shoes ----
  if (side) {
    R(c, x + 6, y + legTop + lA, 2, legLen - lA, pants); R(c, x + 8, y + legTop + lB, 2, legLen - lB, pantsD);
    const toe = dir === 1 ? -1 : 1;
    R(c, x + 6 + (toe < 0 ? -1 : 0), y + 22, 3, 1, shoe); R(c, x + 8 + (toe < 0 ? -1 : 0), y + 22, 3, 1, shade(shoe, 0.15));
  } else {
    R(c, x + 5, y + legTop + lA, 2, legLen - lA, pants); R(c, x + 9, y + legTop + lB, 2, legLen - lB, pants);
    R(c, x + 6, y + legTop + lA, 1, legLen - lA, pantsD); R(c, x + 10, y + legTop + lB, 1, legLen - lB, pantsD);
    R(c, x + 5, y + 22, 2, 1, shoe); R(c, x + 9, y + 22, 2, 1, shoe);
  }
  // ---- torso ----
  const ty = y + 11 + bob + K, th = kid ? 6 : 8;
  if (L.dress) {
    R(c, x + 4, ty, 8, th - 3, shirt);
    R(c, x + 3, ty + th - 3, 10, kid ? 3 : 4, shirt);
    R(c, x + 3, ty + th + (kid ? 0 : 1), 10, 1, shirtD);
    R(c, x + 11, ty, 1, th, shirtD); R(c, x + 4, ty, 1, th - 2, shirtL);
    R(c, x + 4, ty + th - 4, 8, 1, shirtD); // waist seam
  } else {
    R(c, x + 4, ty, 8, th, shirt);
    R(c, x + 4, ty, 1, th, shirtL); R(c, x + 11, ty, 1, th, shirtD);
    R(c, x + 4, ty + th - 1, 8, 1, shirtD);
    // belt with buckle
    R(c, x + 4, ty + th - 1, 8, 1, '#4a3020'); if (dir === 0) R(c, x + 7, ty + th - 1, 2, 1, '#d0a040');
  }
  if (dir === 0) { R(c, x + 6, ty, 4, 1, shirtL); R(c, x + 7, ty, 2, 1, skin); } // collar & neckline
  if (dir === 3) R(c, x + 5, ty, 6, 1, shirtD);
  // ---- arms ----
  const sw = swing ? Math.round(Math.sin(swing * Math.PI) * 3) : 0;
  const armSwing = side ? 0 : step === 1 ? 1 : step === 3 ? -1 : 0;
  const al = kid ? 4 : 5;
  if (side) {
    const ax = dir === 1 ? x + 5 - sw : x + 9 + sw;
    R(c, ax, ty + 1, 2, al, shade(shirt, -0.1)); R(c, ax, ty + 1, 2, 1, shirtL); R(c, ax, ty + 1 + al, 2, 1, skin);
  } else {
    R(c, x + 2, ty + 1 + armSwing, 2, al, shirt); R(c, x + 2, ty + 1 + armSwing, 1, al, shirtL);
    R(c, x + 12, ty + 1 - armSwing, 2, al, shirtD);
    R(c, x + 2, ty + 1 + al + armSwing, 2, 1, skin); R(c, x + 12, ty + 1 + al - armSwing, 2, 1, skinD);
  }
  // ---- head ----
  const hy = y + 3 + bob + K;
  R(c, x + 5, hy, 6, 8, skin); R(c, x + 4, hy + 1, 8, 6, skin);           // rounded head
  R(c, x + 11, hy + 1, 1, 6, skinD); R(c, x + 5, hy + 7, 6, 1, skinD);    // shading on the right & chin
  R(c, x + 5, hy + 1, 1, 2, skinL);                                       // cheek highlight
  const blink = Math.floor(performance.now() / 100 + blinkSeed(L)) % 50 === 0;
  const browC = shade(hair, -0.25);
  if (dir === 0) {
    R(c, x + 3, hy + 3, 1, 2, skinD); R(c, x + 12, hy + 3, 1, 2, skinD); // ears
    if (blink) { R(c, x + 5, hy + 4, 2, 1, skinD); R(c, x + 9, hy + 4, 2, 1, skinD); }
    else {
      R(c, x + 5, hy + 3, 2, 2, '#ffffff'); R(c, x + 9, hy + 3, 2, 2, '#ffffff');
      R(c, x + 6, hy + 3, 1, 2, eye); R(c, x + 9, hy + 3, 1, 2, eye);
    }
    R(c, x + 5, hy + 2, 2, 1, browC); R(c, x + 9, hy + 2, 2, 1, browC);   // eyebrows
    R(c, x + 7, hy + 5, 2, 1, skinD);                                      // nose
    R(c, x + 7, hy + 6, 2, 1, '#b8605a');                                  // mouth
    c.fillStyle = 'rgba(240,120,120,0.35)'; c.fillRect(x + 4, hy + 5, 1, 1); c.fillRect(x + 11, hy + 5, 1, 1);
  } else if (side) {
    const f = dir === 1; // facing left
    const ex = f ? x + 4 : x + 10;
    R(c, f ? x + 9 : x + 6, hy + 3, 1, 2, skinD);                          // ear
    if (blink) R(c, ex, hy + 4, 2, 1, skinD);
    else { R(c, ex, hy + 3, 2, 2, '#ffffff'); R(c, f ? ex : ex + 1, hy + 3, 1, 2, eye); }
    R(c, ex, hy + 2, 2, 1, browC);
    R(c, f ? x + 3 : x + 12, hy + 4, 1, 2, skin);                          // nose tip
    R(c, f ? x + 4 : x + 10, hy + 6, 2, 1, '#b8605a');
  }
  // glasses: two framed lenses with a bridge (never a single bar)
  if (L.glasses && dir !== 3) {
    const fr = '#2a2a3a', lens = 'rgba(200,230,255,0.45)';
    const box = (bx: number) => { R(c, bx, hy + 2, 4, 1, fr); R(c, bx, hy + 5, 4, 1, fr); R(c, bx, hy + 2, 1, 4, fr); R(c, bx + 3, hy + 2, 1, 4, fr); c.fillStyle = lens; c.fillRect(bx + 1, hy + 3, 2, 2); };
    if (dir === 0) { box(x + 4); box(x + 8); R(c, x + 3, hy + 3, 1, 1, fr); R(c, x + 12, hy + 3, 1, 1, fr); }
    else { const bx = dir === 1 ? x + 3 : x + 9; box(bx); R(c, dir === 1 ? x + 7 : x + 7, hy + 3, 2, 1, fr); }
  }
  if (L.beard && dir !== 3) {
    const b = L.beard, bd = shade(b, -0.2);
    if (dir === 0) { R(c, x + 4, hy + 5, 1, 3, b); R(c, x + 11, hy + 5, 1, 3, b); R(c, x + 5, hy + 6, 6, 3, b); R(c, x + 6, hy + 5, 4, 1, b); R(c, x + 7, hy + 6, 2, 1, '#8a4a40'); R(c, x + 5, hy + 8, 6, 1, bd); }
    else { const bx = dir === 1 ? x + 4 : x + 7; R(c, bx, hy + 5, 5, 3, b); R(c, bx, hy + 8, 5, 1, bd); }
  }
  // ---- hair ----
  const hs = L.style, hairL = shade(hair, 0.22), hairD = shade(hair, -0.2);
  if (hs !== 'bald') {
    R(c, x + 4, hy - 1, 8, 3, hair); R(c, x + 5, hy - 2, 6, 1, hair);
    R(c, x + 5, hy - 1, 3, 1, hairL);                                       // shine
    if (dir === 3) { R(c, x + 4, hy, 8, 7, hair); R(c, x + 5, hy + 1, 1, 5, hairL); R(c, x + 10, hy + 1, 1, 6, hairD); }
    if (side) { R(c, dir === 1 ? x + 8 : x + 4, hy, 4, 5, hair); R(c, dir === 1 ? x + 11 : x + 4, hy + 1, 1, 4, hairD); }
    else if (dir === 0) { R(c, x + 4, hy + 1, 1, 3, hair); R(c, x + 11, hy + 1, 1, 3, hairD); R(c, x + 6, hy + 1, 2, 1, hair); }
    if (hs === 'long') { R(c, x + 3, hy + 1, 2, 9, hair); R(c, x + 11, hy + 1, 2, 9, hairD); if (dir === 3) R(c, x + 4, hy + 6, 8, 4, hair); }
    if (hs === 'bun') { disc(c, x + 8, hy - 3, 2, hair); R(c, x + 7, hy - 4, 1, 1, hairL); }
    if (hs === 'pony') { if (dir !== 0) R(c, dir === 1 ? x + 11 : dir === 2 ? x + 3 : x + 7, hy + 1, 2, 7, hair); else R(c, x + 11, hy + 2, 2, 4, hairD); }
    if (hs === 'spiky') { for (let i = 0; i < 4; i++) R(c, x + 4 + i * 2, hy - 3, 1, 2, i % 2 ? hairL : hair); }
    if (hs === 'curly') { for (const [dx, dy] of [[3, 0], [12, 0], [3, 3], [12, 3], [5, -3], [8, -3], [10, -2]]) disc(c, x + dx, hy + dy, 1, hair); R(c, x + 6, hy - 2, 2, 1, hairL); }
    if (hs === 'braids') { R(c, x + 3, hy + 2, 2, 8, hair); R(c, x + 11, hy + 2, 2, 8, hairD); for (let i = 0; i < 4; i++) { R(c, x + 3, hy + 3 + i * 2, 2, 1, hairD); R(c, x + 11, hy + 3 + i * 2, 2, 1, shade(hair, -0.35)); } }
    if (hs === 'mohawk') { R(c, x + 4, hy - 1, 8, 2, skin); R(c, x + 7, hy - 4, 2, 4, hair); R(c, x + 7, hy - 4, 1, 3, hairL); }
  } else if (dir !== 3) R(c, x + 6, hy, 2, 1, skinL); // bald shine
  // hats
  switch (L.hat) {
    case 'top': R(c, x + 3, hy - 1, 10, 1, '#2a2a2a'); R(c, x + 5, hy - 7, 6, 6, '#2a2a2a'); R(c, x + 5, hy - 3, 6, 1, '#8a3a6a'); break;
    case 'straw': R(c, x + 2, hy, 12, 1, '#e8c860'); R(c, x + 4, hy - 3, 8, 3, '#e8c860'); R(c, x + 4, hy - 1, 8, 1, '#c04a3a'); break;
    case 'captain': R(c, x + 3, hy - 1, 10, 2, '#2a3a5a'); R(c, x + 4, hy - 3, 8, 2, '#f0f0f0'); R(c, x + 7, hy - 2, 2, 1, '#ffd23a'); break;
    case 'miner': R(c, x + 3, hy - 2, 10, 3, '#e8c040'); R(c, x + 7, hy - 3, 2, 2, '#fff8c0'); break;
    case 'bandana': R(c, x + 4, hy - 1, 8, 2, '#e04a4a'); if (dir === 1 || dir === 3) R(c, x + 11, hy, 2, 3, '#e04a4a'); break;
    case 'cap': R(c, x + 4, hy - 2, 8, 3, '#3a7a5a'); if (dir === 0) R(c, x + 4, hy + 1, 8, 1, '#2a5a4a'); break;
    case 'beanie': R(c, x + 4, hy - 3, 8, 4, '#c04a5a'); R(c, x + 4, hy, 8, 1, '#e8e0d0'); R(c, x + 7, hy - 4, 2, 1, '#e8e0d0'); break;
    case 'flower': if (dir !== 3) { const fx = dir === 1 ? x + 9 : x + 4; R(c, fx, hy - 1, 3, 3, '#ff8ab0'); R(c, fx + 1, hy, 1, 1, '#ffe060'); } break;
  }
}

export function drawHeldTool(c: C, tool: string, fx: number, fy: number, dir: number, p: number, lvl: number) {
  // p: 0..1 swing progress
  const col = ['#8a8a8a', '#d8783a', '#e8e8f0', '#ffd23a', '#3a2a4a'][lvl] || '#8a8a8a';
  const x = Math.round(fx), y = Math.round(fy) - 12;
  c.save();
  c.translate(x + (dir === 1 ? -5 : dir === 2 ? 5 : 0), y + (dir === 3 ? -4 : 0));
  const base = dir === 1 ? Math.PI : dir === 2 ? 0 : dir === 0 ? Math.PI / 2 : -Math.PI / 2;
  const ang = base - (dir === 1 ? -1 : 1) * (1.2 - p * 2.0);
  c.rotate(ang);
  if (tool === 'can') { R(c, 2, -3, 7, 6, '#5a8ac0'); R(c, 9, -2, 4, 2, '#5a8ac0'); }
  else if (tool === 'net') { R(c, 0, -1, 12, 1, '#7a5230'); c.strokeStyle = 'rgba(232,232,224,0.9)'; c.beginPath(); c.arc(15, -1, 4, 0, Math.PI * 2); c.stroke(); }
  else if (tool === 'rod') { R(c, 0, -1, 18, 1, '#a07040'); }
  else if (tool === 'sword') { R(c, 0, -1, 4, 3, '#6a4a2a'); R(c, 3, -2, 2, 5, '#d0a040'); R(c, 5, -1, 11, 2, col === '#8a8a8a' ? '#c0c0c8' : col); }
  else {
    R(c, 0, -1, 12, 2, '#7a5230');
    if (tool === 'hoe') R(c, 11, -1, 3, 5, col);
    if (tool === 'axe') R(c, 9, -1, 4, 6, col);
    if (tool === 'pick') { R(c, 10, -5, 2, 10, col); }
    if (tool === 'scythe') { R(c, 11, -1, 2, 2, col); R(c, 10, 1, 1, 6, col); }
    if (tool === 'pail' || tool === 'shears') R(c, 10, -3, 5, 5, '#c0c0c8');
  }
  c.restore();
}

export function drawAnimal(c: C, type: string, fx: number, fy: number, dir: number, frame: number, produce: boolean) {
  const x = Math.round(fx), y = Math.round(fy);
  const flip = dir === 1 ? -1 : 1;
  const bob = frame % 2;
  oval(c, x, y - 1, type === 'cow' || type === 'goat' || type === 'sheep' ? 7 : 4, 1, 'rgba(0,0,0,0.25)');
  switch (type) {
    case 'chicken': case 'duck': {
      const body = type === 'chicken' ? '#f8f4ec' : '#f0f0e0';
      oval(c, x, y - 5 - bob, 4, 3, body); R(c, x - 4 * flip - (flip < 0 ? 1 : 0), y - 8 - bob, 2, 3, shade(body, -0.1));
      disc(c, x + 3 * flip, y - 9 - bob, 2, type === 'duck' ? '#3a8a5a' : body);
      R(c, x + 5 * flip - (flip < 0 ? 1 : 0), y - 9 - bob, 2, 1, '#f0a020');
      if (type === 'chicken') R(c, x + 3 * flip, y - 12 - bob, 1, 2, '#e03a2a');
      R(c, x - 1, y - 2, 1, 2, '#f0a020'); R(c, x + 1, y - 2, 1, 2, '#f0a020');
      R(c, x + 3 * flip + (flip > 0 ? 0 : -1), y - 10 - bob, 1, 1, '#1a1a1a');
      break;
    }
    case 'rabbit': oval(c, x, y - 4 - bob, 4, 3, '#e8e0e8'); disc(c, x + 3 * flip, y - 7 - bob, 2, '#e8e0e8'); R(c, x + 2 * flip, y - 13 - bob, 1, 5, '#e8e0e8'); R(c, x + 4 * flip, y - 12 - bob, 1, 4, '#f0c0c8'); R(c, x + 4 * flip, y - 8 - bob, 1, 1, '#1a1a1a'); break;
    case 'cow': case 'goat': {
      const body = type === 'cow' ? '#f8f4ec' : '#d8d0c0';
      R(c, x - 7, y - 12 - bob, 13, 8, body);
      if (type === 'cow') { R(c, x - 5, y - 11 - bob, 4, 3, '#2a2a2a'); R(c, x + 1, y - 8 - bob, 3, 3, '#2a2a2a'); }
      for (const lx of [-6, -3, 2, 4]) R(c, x + lx, y - 4, 2, 4, shade(body, -0.25));
      const hx = x + (flip > 0 ? 5 : -10);
      R(c, hx, y - 15 - bob, 6, 6, type === 'cow' ? '#f0e8dc' : body); R(c, hx + (flip > 0 ? 3 : 0), y - 11 - bob, 3, 2, '#e8b0a0');
      R(c, hx + (flip > 0 ? 3 : 1), y - 14 - bob, 1, 1, '#1a1a1a');
      if (type === 'goat') { R(c, hx + 1, y - 18 - bob, 1, 3, '#8a7a6a'); R(c, hx + 4, y - 18 - bob, 1, 3, '#8a7a6a'); R(c, hx + 2, y - 9 - bob, 2, 2, '#e8e0d0'); }
      else { R(c, hx, y - 16 - bob, 1, 2, '#e8d8a0'); R(c, hx + 5, y - 16 - bob, 1, 2, '#e8d8a0'); }
      R(c, x - 8 * flip, y - 11 - bob, 1, 5, shade(body, -0.2));
      break;
    }
    case 'sheep': {
      const big = produce;
      const r = big ? 7 : 5;
      for (const [ox, oy] of [[-4, 0], [0, -2], [4, 0], [-2, 2], [2, 2]]) disc(c, x + ox, y - 9 + oy - bob, r - 2, '#f4f0e8');
      for (const lx of [-4, -1, 2, 4]) R(c, x + lx, y - 4, 1, 4, '#3a3a3a');
      disc(c, x + 6 * flip, y - 11 - bob, 3, '#3a3a3a'); R(c, x + 7 * flip, y - 12 - bob, 1, 1, '#ffffff');
      break;
    }
    case 'cat': case 'dog': {
      const fur = type === 'cat' ? '#e8904a' : '#a0703a';
      R(c, x - 5, y - 8 - bob, 10, 5, fur); for (const lx of [-4, -2, 2, 3]) R(c, x + lx, y - 3, 1, 3, shade(fur, -0.2));
      const hx = x + (flip > 0 ? 3 : -8);
      R(c, hx, y - 12 - bob, 6, 6, fur);
      if (type === 'cat') { R(c, hx, y - 14 - bob, 2, 2, fur); R(c, hx + 4, y - 14 - bob, 2, 2, fur); R(c, x - 6 * flip, y - 12 - bob + (frame % 2), 1, 5, fur); }
      else { R(c, hx + (flip > 0 ? 0 : 4), y - 12 - bob, 2, 5, shade(fur, -0.3)); R(c, x - 6 * flip, y - 10 - (frame % 2) * 2, 1, 3, fur); R(c, hx + (flip > 0 ? 5 : 0), y - 9 - bob, 1, 1, '#1a1a1a'); }
      R(c, hx + (flip > 0 ? 3 : 2), y - 10 - bob, 1, 1, '#1a1a1a');
      break;
    }
  }
}

export function drawCreature(c: C, id: string, fx: number, fy: number, t: number) {
  const x = Math.round(fx), y = Math.round(fy);
  const bob = Math.round(Math.sin(t * 3) * 1.5);
  c.fillStyle = 'rgba(0,0,0,0.2)'; oval(c, x, y - 1, 5, 1, 'rgba(0,0,0,0.2)');
  const eyes = (ex: number, ey: number, sp = 3) => { R(c, ex - sp, ey, 2, 3, '#ffffff'); R(c, ex + sp - 1, ey, 2, 3, '#ffffff'); R(c, ex - sp + 1, ey + 1, 1, 2, '#1a1a2a'); R(c, ex + sp, ey + 1, 1, 2, '#1a1a2a'); };
  switch (id) {
    case 'mossling':
      disc(c, x, y - 7 + bob, 6, '#3a8a3a'); disc(c, x - 1, y - 8 + bob, 5, '#5aaa4a'); R(c, x - 3, y - 10 + bob, 2, 1, '#8ad070'); R(c, x + 2, y - 5 + bob, 2, 2, '#2e7a2e');
      R(c, x, y - 15 + bob, 1, 3, '#3a7a2a'); oval(c, x + 2, y - 15 + bob, 2, 1, '#7ad05a'); eyes(x, y - 9 + bob); R(c, x - 4, y - 5 + bob, 1, 1, '#ff9ab0'); R(c, x + 4, y - 5 + bob, 1, 1, '#ff9ab0');
      break;
    case 'tidepup':
      oval(c, x, y - 5 + bob, 7, 4, '#8aa8c0'); oval(c, x - 1, y - 6 + bob, 5, 3, '#a8c4d8'); R(c, x - 7, y - 3, 3, 2, '#7a98b0'); R(c, x + 5, y - 3, 3, 2, '#7a98b0');
      eyes(x + 1, y - 8 + bob, 2); R(c, x + 1, y - 5 + bob, 1, 1, '#2a2a3a'); R(c, x - 3, y - 5 + bob, 2, 1, '#e0e8f0'); R(c, x + 3, y - 5 + bob, 2, 1, '#e0e8f0');
      break;
    case 'emberbeetle':
      oval(c, x, y - 5 + bob, 6, 4, '#c03a1a'); oval(c, x, y - 6 + bob, 5, 3, '#ff6a2a'); R(c, x, y - 9 + bob, 1, 7, '#8a2a10'); R(c, x - 3, y - 8 + bob, 2, 1, '#ffd070');
      for (const lx of [-5, -2, 2, 5]) R(c, x + lx, y - 2, 1, 2, '#2a1a10'); R(c, x - 2, y - 12 + bob, 1, 3, '#2a1a10'); R(c, x + 2, y - 12 + bob, 1, 3, '#2a1a10');
      if (Math.floor(t * 6) % 3 === 0) R(c, x + 3, y - 13 + bob, 1, 1, '#ffe060');
      break;
    case 'starfinch': {
      const fy2 = y - 10 + Math.round(Math.sin(t * 5) * 3);
      oval(c, x, fy2, 4, 3, '#fffaf0'); disc(c, x + 3, fy2 - 3, 2, '#fffaf0'); R(c, x + 5, fy2 - 3, 2, 1, '#ffb030'); R(c, x + 3, fy2 - 4, 1, 1, '#1a1a2a');
      const wf = Math.floor(t * 10) % 2; R(c, x - 3, fy2 - 2 - wf * 2, 4, 2, '#ffe890'); R(c, x - 5, fy2, 3, 1, '#ffe890');
      for (let i = 0; i < 3; i++) R(c, x - 6 - i * 3, fy2 + Math.sin(t * 4 + i) * 2, 1, 1, '#fff4a0');
      break;
    }
    case 'sprite': {
      const fy2 = y - 12 + Math.round(Math.sin(t * 2.5) * 3);
      c.globalAlpha = 0.5; const wf = Math.sin(t * 20) * 3; oval(c, x - 4, fy2 - 1, 3, 4 + Math.round(wf / 2), '#c0fff0'); oval(c, x + 4, fy2 - 1, 3, 4 + Math.round(wf / 2), '#c0fff0'); c.globalAlpha = 1;
      disc(c, x, fy2, 3, '#5ae0c0'); disc(c, x, fy2 - 1, 2, '#c0fff0'); R(c, x - 1, fy2 - 1, 1, 1, '#1a3a3a'); R(c, x + 1, fy2 - 1, 1, 1, '#1a3a3a');
      break;
    }
    default: if (!drawCreature4(c, id, x, y, t)) drawCreature5(c, id, x, y, t);
  }
}

export function drawEnemy(c: C, type: string, fx: number, fy: number, t: number, hurt: boolean) {
  const x = Math.round(fx), y = Math.round(fy);
  oval(c, x, y - 1, 5, 1, 'rgba(0,0,0,0.3)');
  const b = Math.round(Math.abs(Math.sin(t * 6)) * 2);
  const tint = (col: string) => (hurt ? '#ffffff' : col);
  if (drawEnemyExtra(c, type, x, y, t, hurt) || drawEnemy3(c, type, x, y, t, hurt) || drawEnemy6(c, type, x, y, t, hurt)) return;
  switch (type) {
    case 'puff':
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + t; disc(c, x + Math.round(Math.cos(a) * 4), y - 7 - b + Math.round(Math.sin(a) * 4), 2, tint('#8a8090')); }
      disc(c, x, y - 7 - b, 4, tint('#a098a8')); R(c, x - 3, y - 9 - b, 2, 2, '#ff4a4a'); R(c, x + 1, y - 9 - b, 2, 2, '#ff4a4a'); R(c, x - 3, y - 10 - b, 2, 1, '#2a2a2a'); R(c, x + 1, y - 10 - b, 2, 1, '#2a2a2a');
      break;
    case 'snapper': case 'crab': {
      const col = type === 'crab' ? '#ff8a3a' : '#c03a3a';
      oval(c, x, y - 5, 6, 3, tint(col)); R(c, x - 9, y - 9 - b, 4, 3, tint(col)); R(c, x + 6, y - 9 - b, 4, 3, tint(col)); R(c, x - 7, y - 7, 2, 3, tint(col)); R(c, x + 6, y - 7, 2, 3, tint(col));
      for (const lx of [-5, -3, 3, 5]) R(c, x + lx, y - 3, 1, 3, tint(shade(col, -0.3)));
      R(c, x - 2, y - 10, 1, 3, '#2a2a2a'); R(c, x + 2, y - 10, 1, 3, '#2a2a2a'); R(c, x - 2, y - 11, 1, 1, '#ffffff'); R(c, x + 2, y - 11, 1, 1, '#ffffff');
      break;
    }
    case 'imp':
      R(c, x - 4, y - 13 - b, 8, 10, tint('#c02a2a')); R(c, x - 3, y - 3, 2, 3, '#6a1a1a'); R(c, x + 1, y - 3, 2, 3, '#6a1a1a'); R(c, x - 4, y - 16 - b, 2, 3, '#2a1a1a'); R(c, x + 2, y - 16 - b, 2, 3, '#2a1a1a');
      R(c, x - 2, y - 11 - b, 1, 2, '#ffe060'); R(c, x + 1, y - 11 - b, 1, 2, '#ffe060'); disc(c, x + 6, y - 10 - b, 2, '#ff8a2a');
      break;
  }
}

export function drawBoat(c: C, fx: number, fy: number, ang: number, L: Look) {
  c.save();
  c.translate(Math.round(fx), Math.round(fy));
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-14, 6, 28, 2);
  c.rotate(ang);
  R(c, -14, -6, 28, 12, '#8a5a30'); R(c, -14, -6, 28, 2, '#a0703a'); R(c, 12, -4, 4, 8, '#8a5a30'); R(c, -15, -5, 2, 10, '#6a4020');
  R(c, -1, -2, 3, 3, '#6a4a2a');
  c.restore();
  // sail always upright for readability
  R(c, Math.round(fx), Math.round(fy) - 26, 1, 26, '#6a4a2a');
  for (let i = 0; i < 18; i++) R(c, Math.round(fx) + 1, Math.round(fy) - 25 + i, Math.floor(i * 0.6), 1, '#f8f4ec');
  drawChar(c, L, fx - 4, fy + 2, 0, 0);
}

// ======================= ITEM ICONS =======================
function paintIcon(c: C, id: string, lvl: number) {
  const d = ITEMS[id]; if (!d) { R(c, 4, 4, 8, 8, '#f0f'); return; }
  const a = d.c, b = d.c2 || shade(a, -0.3);
  const metal = ['#9a9aa0', '#d8783a', '#dcdce8', '#ffd23a'][lvl] || '#9a9aa0';
  const handle = '#8a5a30';
  switch (d.icon) {
    case 'hoe': R(c, 3, 12, 2, 2, handle); for (let i = 0; i < 9; i++) R(c, 3 + i, 12 - i, 2, 2, handle); R(c, 10, 2, 5, 3, metal); R(c, 13, 2, 2, 6, metal); break;
    case 'can': R(c, 3, 6, 9, 8, metal === '#9a9aa0' ? '#5a8ac0' : metal); R(c, 3, 6, 9, 2, shade(metal === '#9a9aa0' ? '#5a8ac0' : metal, 0.3)); R(c, 12, 7, 3, 2, '#3a5a8a'); R(c, 14, 5, 2, 2, '#3a5a8a'); R(c, 5, 3, 5, 2, '#3a5a8a'); break;
    case 'axe': for (let i = 0; i < 10; i++) R(c, 4 + i, 14 - i, 2, 2, handle); R(c, 9, 2, 6, 6, metal); R(c, 9, 2, 2, 6, shade(metal, 0.3)); break;
    case 'pick': for (let i = 0; i < 10; i++) R(c, 4 + i, 14 - i, 2, 2, handle); for (let i = 0; i < 8; i++) R(c, 5 + i, 2 + Math.abs(i - 4) * 0.6, 2, 2, metal); break;
    case 'scythe': for (let i = 0; i < 12; i++) R(c, 3 + i * 0.6, 14 - i, 2, 2, handle); for (let i = 0; i < 9; i++) R(c, 5 + i, 2 + Math.abs(i - 5) * 0.5, 2, 1, '#d8d8e0'); break;
    case 'rod': for (let i = 0; i < 13; i++) R(c, 2 + i, 14 - i, 1, 1, '#a07040'); R(c, 2, 13, 3, 3, '#5a3a20'); R(c, 14, 2, 1, 10, '#e0e0e0'); R(c, 13, 11, 3, 3, '#e04a4a'); break;
    case 'sword': for (let i = 0; i < 9; i++) R(c, 6 + i, 9 - i, 2, 2, lvl ? metal : '#b8b8c0'); R(c, 3, 9, 6, 2, '#d0a040'); R(c, 5, 7, 2, 6, '#d0a040'); R(c, 2, 12, 3, 3, '#6a4a2a'); break;
    case 'pail': R(c, 4, 6, 9, 8, '#c0c0c8'); R(c, 4, 6, 9, 2, '#e0e0e8'); c.strokeStyle = '#8a8a90'; c.beginPath(); c.arc(8.5, 6, 4, Math.PI, 0); c.stroke(); break;
    case 'shears': R(c, 7, 2, 2, 8, '#c0c0c8'); R(c, 9, 2, 2, 8, '#d8d8e0'); disc(c, 6, 12, 2, '#c04040'); disc(c, 11, 12, 2, '#c04040'); break;
    case 'seed': R(c, 3, 2, 10, 13, '#e8dcc0'); R(c, 3, 2, 10, 1, '#b8a888'); R(c, 3, 6, 10, 5, a); R(c, 6, 7, 4, 3, b); R(c, 5, 12, 1, 1, '#8a6a3a'); R(c, 8, 13, 1, 1, '#8a6a3a'); R(c, 10, 12, 1, 1, '#8a6a3a'); break;
    case 'round': disc(c, 8, 9, 5, a); disc(c, 7, 8, 4, shade(a, 0.12)); R(c, 5, 6, 2, 2, shade(a, 0.5)); R(c, 8, 2, 1, 3, '#5a8a3a'); R(c, 9, 2, 3, 2, b); break;
    case 'long': oval(c, 8, 9, 3, 6, a); R(c, 6, 5, 2, 6, shade(a, 0.3)); R(c, 7, 1, 3, 3, b); break;
    case 'leafy': for (const [x, y, r2] of [[6, 9, 3], [10, 8, 3], [8, 6, 3]]) disc(c, x, y, r2, b); disc(c, 8, 11, 3, a); R(c, 8, 12, 1, 3, '#e8f0d0'); break;
    case 'berry': for (const [x, y] of [[5, 9], [9, 10], [7, 6], [11, 7], [7, 12]]) { disc(c, x, y, 2, a); R(c, x - 1, y - 1, 1, 1, shade(a, 0.5)); } R(c, 8, 2, 3, 2, b); break;
    case 'flower': R(c, 8, 9, 1, 6, '#3a8a3a'); for (const [x, y] of [[8, 3], [5, 6], [11, 6], [6, 9], [10, 9]]) disc(c, x, y, 2, a); disc(c, 8, 6, 1, b); break;
    case 'fish': oval(c, 8, 8, 5, 3, a); R(c, 2, 6, 3, 5, b); R(c, 5, 7, 6, 1, shade(a, 0.3)); R(c, 11, 7, 1, 1, '#1a1a1a'); R(c, 7, 10, 3, 1, b); break;
    case 'gem': for (let i = 0; i < 6; i++) R(c, 8 - i, 3 + i, i * 2 + 1, 1, i < 2 ? shade(a, 0.4) : a); for (let i = 0; i < 6; i++) R(c, 3 + i, 9 + i, 11 - i * 2, 1, b); R(c, 6, 5, 2, 2, '#ffffff'); break;
    case 'ore': oval(c, 8, 9, 6, 5, '#7a7a80'); oval(c, 7, 8, 5, 4, '#9a9aa0'); for (const [x, y] of [[5, 8], [9, 6], [10, 10], [6, 11]]) R(c, x, y, 2, 2, a); break;
    case 'log': R(c, 2, 5, 12, 7, a); R(c, 2, 5, 12, 2, shade(a, 0.2)); oval(c, 13, 8, 2, 3, shade(a, 0.4)); R(c, 13, 8, 1, 1, b); R(c, 5, 9, 5, 1, b); break;
    case 'stone': oval(c, 8, 9, 6, 4, b); oval(c, 7, 8, 5, 3, a); R(c, 5, 7, 2, 1, shade(a, 0.4)); break;
    case 'fiber': for (let i = 0; i < 5; i++) R(c, 4 + i * 2, 3 + (i % 2) * 2, 1, 11, i % 2 ? a : b); R(c, 3, 9, 10, 2, '#c8a870'); break;
    case 'drop': oval(c, 8, 10, 4, 4, a); R(c, 7, 4, 2, 3, a); R(c, 6, 9, 1, 2, shade(a, 0.4)); break;
    case 'hay': R(c, 3, 5, 10, 9, a); for (let i = 0; i < 5; i++) R(c, 3 + i * 2, 3, 1, 11, i % 2 ? b : shade(a, 0.2)); R(c, 3, 9, 10, 1, '#a07a30'); break;
    case 'egg': oval(c, 8, 9, 4, 5, a); R(c, 6, 6, 2, 2, '#ffffff'); oval(c, 8, 12, 3, 1, b); break;
    case 'bottle': R(c, 5, 6, 6, 9, '#d8e8f0'); R(c, 6, 8, 4, 6, a); R(c, 6, 3, 4, 3, '#d8e8f0'); R(c, 6, 2, 4, 1, '#8a5a30'); R(c, 6, 7, 1, 5, '#ffffff'); break;
    case 'wool': for (const [x, y] of [[6, 8], [10, 8], [8, 6], [8, 10]]) disc(c, x, y, 3, a); disc(c, 7, 7, 1, '#ffffff'); break;
    case 'roe': for (const [x, y] of [[6, 7], [9, 7], [7, 10], [10, 10], [8, 5], [5, 10]]) disc(c, x, y, 1, a); break;
    case 'bread': oval(c, 8, 9, 6, 4, a); oval(c, 8, 8, 5, 3, shade(a, 0.15)); for (let i = 0; i < 3; i++) R(c, 5 + i * 3, 7, 1, 2, b); break;
    case 'cup': R(c, 4, 6, 8, 8, b); R(c, 12, 8, 2, 3, b); R(c, 5, 6, 6, 2, a); for (let i = 0; i < 3; i++) R(c, 6 + i * 2, 2 + (i % 2), 1, 3, '#d8d8d8'); break;
    case 'pancake': for (let i = 0; i < 3; i++) oval(c, 8, 12 - i * 3, 6, 2, i % 2 ? b : a); R(c, 6, 4, 4, 2, '#ffe060'); break;
    case 'bowl': oval(c, 8, 10, 6, 4, '#e8e0d0'); oval(c, 8, 8, 5, 2, a); R(c, 6, 7, 2, 1, shade(a, 0.4)); break;
    case 'pie': oval(c, 8, 10, 6, 4, b); oval(c, 8, 9, 5, 3, a); for (let i = 0; i < 3; i++) R(c, 4 + i * 3, 8, 2, 1, b); break;
    case 'shell': for (let i = 0; i < 5; i++) R(c, 8 - i, 4 + i * 2, i * 2 + 1, 2, i % 2 ? a : b); R(c, 7, 13, 3, 2, b); break;
    case 'coral': R(c, 7, 6, 2, 9, a); R(c, 4, 4, 2, 7, a); R(c, 10, 3, 2, 8, b); R(c, 4, 10, 8, 2, a); break;
    case 'urchin': disc(c, 8, 9, 4, a); for (let i = 0; i < 8; i++) { const an = (i / 8) * Math.PI * 2; R(c, 8 + Math.round(Math.cos(an) * 6), 9 + Math.round(Math.sin(an) * 6), 1, 1, b); } break;
    case 'pearl': disc(c, 8, 9, 4, a); disc(c, 7, 8, 2, '#ffffff'); disc(c, 9, 10, 1, b); break;
    case 'star': R(c, 7, 1, 2, 14, a); R(c, 1, 7, 14, 2, a); disc(c, 8, 8, 3, b); R(c, 7, 7, 2, 2, '#ffffff'); R(c, 4, 4, 1, 1, a); R(c, 11, 11, 1, 1, a); R(c, 11, 4, 1, 1, a); R(c, 4, 11, 1, 1, a); break;
    case 'mushroom': R(c, 7, 9, 3, 6, '#f0e8d8'); oval(c, 8, 7, 6, 3, a); R(c, 5, 6, 2, 1, shade(a, 0.4)); R(c, 3, 9, 11, 1, b); break;
    case 'nut': oval(c, 8, 10, 4, 4, a); R(c, 5, 5, 7, 3, b); R(c, 8, 3, 1, 2, b); break;
    case 'bouquet': R(c, 7, 9, 3, 6, '#3a8a3a'); for (const [x, y, k] of [[5, 5, 0], [9, 4, 1], [11, 7, 0], [6, 8, 1], [8, 6, 0]]) disc(c, x, y, 2, k ? b : a); R(c, 5, 11, 7, 2, '#ff9ab0'); break;
    case 'locket': c.strokeStyle = '#d0a040'; c.beginPath(); c.arc(8, 5, 4, Math.PI, 0); c.stroke(); disc(c, 8, 10, 4, a); disc(c, 8, 10, 2, b); break;
    case 'underpants': R(c, 3, 4, 10, 5, a); R(c, 3, 9, 4, 4, a); R(c, 9, 9, 4, 4, a); R(c, 3, 4, 10, 1, '#ffffff'); for (const [x, y] of [[5, 6], [9, 7], [4, 11], [11, 10]]) R(c, x, y, 1, 1, b); break;
    case 'lantern': R(c, 5, 5, 6, 9, '#6a5a3a'); R(c, 6, 6, 4, 7, b); R(c, 6, 3, 4, 2, '#6a5a3a'); R(c, 7, 1, 2, 2, '#6a5a3a'); break;
    case 'sock': R(c, 6, 2, 4, 9, a); R(c, 6, 9, 7, 4, a); R(c, 6, 2, 4, 2, b); R(c, 11, 11, 2, 2, b); break;
    case 'coin': disc(c, 8, 8, 5, a); disc(c, 8, 8, 3, b); R(c, 7, 6, 2, 4, a); break;
    case 'hat': R(c, 3, 13, 10, 2, a); R(c, 5, 2, 6, 11, a); R(c, 5, 10, 6, 2, b); break;
    case 'wheat': for (let i = 0; i < 3; i++) { R(c, 5 + i * 3, 6, 1, 9, b); for (let k = 0; k < 4; k++) { R(c, 4 + i * 3, 2 + k * 2, 1, 2, a); R(c, 6 + i * 3, 2 + k * 2, 1, 2, a); } } break;
    case 'doll': disc(c, 8, 4, 3, a); R(c, 5, 7, 6, 6, b); R(c, 4, 8, 1, 4, a); R(c, 11, 8, 1, 4, a); R(c, 6, 13, 2, 2, a); R(c, 9, 13, 2, 2, a); R(c, 7, 3, 1, 1, '#1a1a1a'); R(c, 9, 3, 1, 1, '#1a1a1a'); break;
    case 'amphora': R(c, 6, 1, 4, 2, b); R(c, 7, 3, 2, 2, a); oval(c, 8, 9, 5, 5, a); R(c, 3, 5, 2, 4, b); R(c, 11, 5, 2, 4, b); R(c, 5, 8, 6, 1, b); R(c, 10, 6, 2, 2, '#3a2a1a'); break;
    case 'key': disc(c, 5, 5, 3, a); disc(c, 5, 5, 1, '#3a2a1a'); R(c, 7, 6, 7, 2, a); R(c, 11, 8, 1, 3, a); R(c, 13, 8, 1, 2, a); break;
    case 'mask': oval(c, 8, 8, 6, 6, a); R(c, 4, 6, 3, 2, '#1a1a1a'); R(c, 9, 6, 3, 2, '#1a1a1a'); R(c, 6, 11, 4, 1, b); R(c, 3, 3, 10, 1, shade(a, 0.4)); break;
    case 'friedegg': oval(c, 8, 9, 6, 5, a); disc(c, 8, 9, 2, b); R(c, 7, 8, 1, 1, '#ffffff'); break;
    case 'sushi': for (const x of [4, 11]) { disc(c, x, 9, 3, a); disc(c, x, 9, 2, '#ffffff'); disc(c, x, 9, 1, b); } break;
    case 'pudding': oval(c, 8, 10, 6, 5, a); oval(c, 8, 6, 4, 2, '#f8f0e0'); R(c, 7, 2, 1, 3, b); R(c, 8, 3, 2, 1, b); R(c, 8, 2, 1, 1, '#e83a3a'); break;
    case 'candy': R(c, 5, 6, 6, 5, a); R(c, 2, 7, 3, 3, b); R(c, 11, 7, 3, 3, b); R(c, 6, 7, 2, 1, '#ffffff'); break;
    case 'box': R(c, 3, 5, 10, 9, a); R(c, 7, 5, 2, 9, b); R(c, 3, 8, 10, 2, b); R(c, 5, 2, 3, 3, b); R(c, 8, 2, 3, 3, b); break;
    case 'sprinkler': sprinkler(c, 0, 0, d.id === 'quality_sprinkler', 0); break;
    case 'scarecrow': { c.save(); c.scale(0.6, 0.6); drawScarecrow(c, 5, 18); c.restore(); break; }
    case 'gardenlamp': R(c, 7, 6, 2, 9, '#4a4a50'); R(c, 4, 1, 8, 6, '#4a4a50'); R(c, 5, 2, 6, 4, a); R(c, 5, 14, 6, 1, '#4a4a50'); break;
    case 'compost': R(c, 3, 4, 10, 11, '#c8a870'); R(c, 3, 4, 10, 2, '#a08050'); R(c, 4, 7, 8, 7, a); R(c, 6, 9, 2, 2, b); R(c, 9, 11, 2, 1, b); break;
    default: {
      if (iconExtra(c, d.icon, a, b, id) || icon3(c, d.icon, a, b) || icon4(c, d.icon, a, b) || icon5(c, d.icon, a, b) || icon6(c, d.icon, a, b)) break;
      const f = d.furn;
      if (f) {
        const W = f.w * 16, H = f.h * 16;
        const tmp = mk(W, H + 12); const tc = tmp.getContext('2d')!;
        paintFurn(tc, id, W, H, 0, 12);
        const sc = Math.min(16 / W, 16 / (H + 12));
        c.drawImage(tmp, (16 - W * sc) / 2, (16 - (H + 12) * sc) / 2, W * sc, (H + 12) * sc);
      } else R(c, 4, 4, 8, 8, a);
    }
  }
}

export function itemIcon(id: string, lvl = 0): HTMLCanvasElement {
  return cached(`icon_${id}_${lvl}`, 16, 16, (c) => paintIcon(c, id, lvl));
}
const urlCache = new Map<string, string>();
export function itemIconURL(id: string, lvl = 0) {
  const k = id + lvl;
  let u = urlCache.get(k);
  if (!u) {
    const big = mk(32, 32); const c = big.getContext('2d')!; c.imageSmoothingEnabled = false;
    c.drawImage(itemIcon(id, lvl), 0, 0, 32, 32);
    u = big.toDataURL(); urlCache.set(k, u);
  }
  return u;
}

/** A detailed 32x32 head-and-shoulders portrait for dialogue boxes and the relationships list. */
export type Expr = 'neutral' | 'happy' | 'sad' | 'surprised' | 'blush' | 'angry';
/** Pick a facial expression from the words in a line (explicit [happy] style tags win). */
export function exprFor(text: string): Expr {
  const tag = /^\[(happy|sad|surprised|blush|angry|neutral)\]/.exec(text);
  if (tag) return tag[1] as Expr;
  if (/\b(love|adore|blush|sweetheart|darling|kiss|marry|romantic|♥)\b/i.test(text)) return 'blush';
  if (/\b(whoa|wow|gasps?|what\?!|really\?!|seriously\?|no way)\b|\?!|!\?/i.test(text)) return 'surprised';
  if (/\b(sorry|sad|miss(ed)?|lonely|alone|cry|tears|lost|terrible|ugh|no\. no)\b|\.\.\.$/i.test(text)) return 'sad';
  if (/\b(no\.|absolutely not|how dare|yuck|ew)\b/i.test(text)) return 'angry';
  if (/!|\bha\b|haha|great|wonderful|perfect|best|splendid|lovely|thank/i.test(text)) return 'happy';
  return 'neutral';
}

export function drawPortrait(c: C, L: Look, expr: Expr = 'neutral') {
  const skin = L.skin, skinD = shade(skin, -0.15), skinL = shade(skin, 0.12);
  const hair = L.hair, hairD = shade(hair, -0.22), hairL = shade(hair, 0.22);
  const eye = L.eyes || '#3a2a1a';
  const kid = !!L.kid; const ky = kid ? 2 : 0;
  // back hair (behind head)
  if (L.style === 'long') { R(c, 6, 8 + ky, 20, 20, hair); R(c, 6, 8 + ky, 2, 20, hairD); R(c, 24, 8 + ky, 2, 20, hairD); }
  if (L.style === 'braids') { R(c, 5, 14 + ky, 4, 14, hair); R(c, 23, 14 + ky, 4, 14, hair); for (let i = 0; i < 5; i++) { R(c, 5, 15 + ky + i * 3, 4, 1, hairD); R(c, 23, 15 + ky + i * 3, 4, 1, hairD); } }
  if (L.style === 'pony') { R(c, 24, 9 + ky, 4, 14, hair); R(c, 26, 10 + ky, 2, 12, hairD); }
  if (L.style === 'bun') { disc(c, 16, 3 + ky, 4, hair); R(c, 14, 1 + ky, 3, 1, hairL); }
  // shoulders & clothing
  const sh = L.shirt;
  oval(c, 16, 31, 13, 6, sh); R(c, 3, 28, 26, 4, sh);
  R(c, 3, 28, 3, 4, shade(sh, 0.15)); R(c, 26, 28, 3, 4, shade(sh, -0.2));
  R(c, 13, 24 + ky, 6, 5, skinD);                       // neck
  if (L.dress) { R(c, 11, 26, 10, 2, skin); R(c, 10, 27, 12, 1, shade(sh, 0.25)); }
  else { R(c, 12, 26, 3, 3, shade(sh, 0.25)); R(c, 17, 26, 3, 3, shade(sh, 0.25)); R(c, 15, 26, 2, 4, skinD); } // collar
  // head
  oval(c, 16, 15 + ky, 8, 10, skin);
  oval(c, 19, 16 + ky, 5, 8, skin);
  for (let y = 7; y < 24; y++) R(c, 22 + Math.round(Math.abs(y - 15) * 0.18), y + ky, 2, 1, skinD); // right-side shading
  R(c, 10, 11 + ky, 2, 3, skinL);                         // cheek light
  R(c, 6, 14 + ky, 2, 4, skinD); R(c, 24, 14 + ky, 2, 4, skinD); // ears
  R(c, 6, 15 + ky, 1, 2, shade(skin, -0.3));
  // eyes (whites, iris, pupil, sparkle)
  const ew = 4, eh = expr === 'surprised' ? 4 : kid ? 4 : 3;
  const ey = 14 + ky - (expr === 'surprised' ? 1 : 0);
  for (const ex of [10, 18]) {
    if (expr === 'happy' || expr === 'blush') {
      // smiling eyes: closed upward arcs
      R(c, ex, ey + 1, ew, 1, shade(eye, -0.3)); R(c, ex, ey + 2, 1, 1, shade(eye, -0.3)); R(c, ex + ew - 1, ey + 2, 1, 1, shade(eye, -0.3));
      continue;
    }
    R(c, ex, ey, ew, eh, '#ffffff');
    R(c, ex + 1, ey, 2, eh, eye); R(c, ex + 1, ey + 1, 2, 1, shade(eye, -0.4));
    R(c, ex + 1, ey, 1, 1, '#ffffff');
    R(c, ex, ey - 1, ew, 1, shade(skin, -0.3));             // upper lid line
    if (expr === 'sad') R(c, ex, ey, ew, 1, shade(skin, -0.1));
  }
  // eyebrows (angle depends on expression)
  const brow = L.style === 'bald' ? shade(skin, -0.35) : hairD;
  const by = 11 + ky - (expr === 'surprised' ? 2 : 0);
  if (expr === 'sad') { R(c, 9, by + 1, 2, 1, brow); R(c, 11, by, 3, 1, brow); R(c, 18, by, 3, 1, brow); R(c, 21, by + 1, 2, 1, brow); }
  else if (expr === 'angry') { R(c, 9, by, 2, 1, brow); R(c, 11, by + 1, 3, 1, brow); R(c, 18, by + 1, 3, 1, brow); R(c, 21, by, 2, 1, brow); }
  else { R(c, 9, by, 5, 1, brow); R(c, 18, by, 5, 1, brow); R(c, 9, by + 1, 1, 1, brow); R(c, 22, by + 1, 1, 1, brow); }
  // nose, mouth, blush
  R(c, 15, 16 + ky, 2, 3, skinD); R(c, 15, 16 + ky, 1, 2, skinL); R(c, 14, 19 + ky, 4, 1, shade(skin, -0.22));
  const lip = '#a8504a';
  switch (expr) {
    case 'happy': case 'blush': R(c, 12, 20 + ky, 8, 1, lip); R(c, 13, 21 + ky, 6, 1, '#7a2a2a'); R(c, 14, 22 + ky, 4, 1, lip); R(c, 11, 19 + ky, 1, 1, lip); R(c, 20, 19 + ky, 1, 1, lip); break;
    case 'sad': R(c, 13, 21 + ky, 6, 1, lip); R(c, 12, 22 + ky, 1, 1, lip); R(c, 19, 22 + ky, 1, 1, lip); break;
    case 'surprised': R(c, 14, 20 + ky, 4, 1, lip); R(c, 14, 21 + ky, 1, 2, lip); R(c, 17, 21 + ky, 1, 2, lip); R(c, 15, 21 + ky, 2, 2, '#5a1a1a'); R(c, 14, 23 + ky, 4, 1, lip); break;
    case 'angry': R(c, 13, 21 + ky, 6, 1, lip); break;
    default: R(c, 13, 21 + ky, 6, 1, lip); R(c, 12, 20 + ky, 1, 1, lip); R(c, 19, 20 + ky, 1, 1, lip); R(c, 14, 22 + ky, 4, 1, shade(skin, -0.08));
  }
  c.fillStyle = expr === 'blush' ? 'rgba(240,90,110,0.7)' : 'rgba(240,110,110,0.35)'; c.fillRect(8, 18 + ky, 3, 2); c.fillRect(21, 18 + ky, 3, 2);
  if (expr === 'sad') { c.fillStyle = 'rgba(120,190,255,0.8)'; c.fillRect(11, 18 + ky, 1, 2); }
  if (expr === 'angry') { R(c, 23, 6 + ky, 3, 1, '#e04a3a'); R(c, 24, 5 + ky, 1, 3, '#e04a3a'); }
  // beard
  if (L.beard) {
    const b = L.beard, bd = shade(b, -0.22);
    R(c, 8, 17 + ky, 2, 6, b); R(c, 22, 17 + ky, 2, 6, b); R(c, 9, 21 + ky, 14, 4, b); R(c, 11, 24 + ky, 10, 2, b); R(c, 13, 26 + ky, 6, 1, bd);
    R(c, 12, 19 + ky, 8, 2, b); R(c, 12, 20 + ky, 8, 1, bd); R(c, 13, 22 + ky, 6, 1, '#7a3a34');
  }
  // glasses: two round-cornered frames, bridge, arms
  if (L.glasses) {
    const fr = '#2a2a3a';
    for (const gx of [8, 17]) {
      c.fillStyle = 'rgba(200,230,255,0.35)'; c.fillRect(gx + 1, 13 + ky, 6, 4);
      R(c, gx + 1, 12 + ky, 6, 1, fr); R(c, gx + 1, 17 + ky, 6, 1, fr); R(c, gx, 13 + ky, 1, 4, fr); R(c, gx + 7, 13 + ky, 1, 4, fr);
      R(c, gx + 5, 13 + ky, 1, 1, 'rgba(255,255,255,0.8)');
    }
    R(c, 15, 14 + ky, 2, 1, fr); R(c, 6, 14 + ky, 2, 1, fr); R(c, 24, 14 + ky, 2, 1, fr);
  }
  // front hair
  if (L.style !== 'bald') {
    const top = (L.style === 'mohawk') ? null : true;
    if (top) {
      oval(c, 16, 8 + ky, 9, 5, hair); R(c, 7, 8 + ky, 18, 3, hair);
      R(c, 10, 4 + ky, 6, 1, hairL); R(c, 9, 5 + ky, 3, 2, hairL);
      R(c, 7, 9 + ky, 2, 6, hair); R(c, 23, 9 + ky, 2, 6, hairD);
    }
    switch (L.style) {
      case 'short': R(c, 11, 10 + ky, 6, 2, hair); R(c, 18, 10 + ky, 3, 1, hair); break;
      case 'long': R(c, 7, 9 + ky, 3, 14, hair); R(c, 22, 9 + ky, 3, 14, hairD); R(c, 10, 10 + ky, 5, 2, hair); break;
      case 'bun': case 'pony': R(c, 9, 10 + ky, 14, 1, hair); R(c, 12, 11 + ky, 4, 1, hair); break;
      case 'spiky': for (let i = 0; i < 6; i++) { R(c, 7 + i * 3, 1 + ky + (i % 2) * 2, 2, 5, i % 2 ? hairL : hair); } R(c, 9, 10 + ky, 3, 2, hair); R(c, 15, 10 + ky, 3, 2, hair); R(c, 20, 10 + ky, 3, 2, hair); break;
      case 'curly': for (const [px, py] of [[7, 6], [10, 3], [14, 2], [18, 2], [22, 4], [24, 8], [7, 10], [24, 12], [11, 9], [16, 9], [20, 9]]) { disc(c, px, py + ky, 2, hair); R(c, px - 1, py - 1 + ky, 1, 1, hairL); } break;
      case 'braids': R(c, 8, 10 + ky, 16, 1, hair); R(c, 15, 4 + ky, 1, 7, hairD); break;
      case 'mohawk': R(c, 13, 0 + ky, 6, 11, hair); R(c, 14, 0 + ky, 2, 10, hairL); R(c, 7, 9 + ky, 2, 4, hairD); R(c, 23, 9 + ky, 2, 4, hairD); break;
    }
  } else { R(c, 12, 6 + ky, 4, 2, skinL); }
  // hats
  switch (L.hat) {
    case 'top': R(c, 5, 6 + ky, 22, 2, '#2a2a2a'); R(c, 9, -2 + ky, 14, 8, '#2a2a2a'); R(c, 9, 4 + ky, 14, 2, '#8a3a6a'); R(c, 10, -1 + ky, 2, 5, '#4a4a4a'); break;
    case 'straw': R(c, 2, 7 + ky, 28, 2, '#e8c860'); R(c, 8, 1 + ky, 16, 6, '#e8c860'); R(c, 8, 5 + ky, 16, 2, '#c04a3a'); for (let i = 0; i < 5; i++) R(c, 9 + i * 3, 2 + ky, 1, 3, '#d0a840'); break;
    case 'captain': R(c, 6, 6 + ky, 20, 3, '#2a3a5a'); R(c, 7, 1 + ky, 18, 5, '#f0f0f0'); R(c, 14, 3 + ky, 4, 2, '#ffd23a'); R(c, 6, 9 + ky, 20, 1, '#1a2a4a'); break;
    case 'miner': R(c, 6, 3 + ky, 20, 6, '#e8c040'); R(c, 4, 8 + ky, 24, 2, '#d0a830'); disc(c, 16, 5 + ky, 2, '#fff8c0'); break;
    case 'bandana': R(c, 7, 6 + ky, 18, 4, '#e04a4a'); for (let i = 0; i < 4; i++) R(c, 9 + i * 4, 7 + ky, 1, 1, '#ffffff'); R(c, 24, 9 + ky, 3, 4, '#e04a4a'); break;
    case 'cap': R(c, 7, 3 + ky, 18, 6, '#3a7a5a'); R(c, 5, 8 + ky, 16, 2, '#2a5a4a'); R(c, 15, 3 + ky, 2, 1, '#5a9a7a'); break;
    case 'beanie': R(c, 7, 2 + ky, 18, 8, '#c04a5a'); R(c, 6, 8 + ky, 20, 2, '#e8e0d0'); disc(c, 16, 1 + ky, 2, '#e8e0d0'); for (let i = 0; i < 5; i++) R(c, 9 + i * 3, 3 + ky, 1, 5, '#a03a4a'); break;
    case 'flower': disc(c, 9, 7 + ky, 3, '#ff8ab0'); disc(c, 9, 7 + ky, 1, '#ffe060'); R(c, 11, 9 + ky, 2, 1, '#3a9a4a'); break;
  }
}

export function portraitURL(L: Look, key: string, expr: Expr = 'neutral') {
  const k = 'portrait_' + key + expr + JSON.stringify(L);
  let u = urlCache.get(k);
  if (!u) {
    const small = mk(32, 32); const sc = small.getContext('2d')!;
    drawPortrait(sc, L, expr);
    const big = mk(96, 96); const c = big.getContext('2d')!; c.imageSmoothingEnabled = false;
    const g = c.createLinearGradient(0, 0, 0, 96); g.addColorStop(0, '#f4dfae'); g.addColorStop(1, '#e2c48a');
    c.fillStyle = g; c.fillRect(0, 0, 96, 96);
    c.drawImage(small, 0, 0, 96, 96);
    u = big.toDataURL(); urlCache.set(k, u);
  }
  return u;
}
export function creaturePortraitURL(id: string) {
  const k = 'cp_' + id;
  let u = urlCache.get(k);
  if (!u) {
    const small = mk(24, 24); const sc = small.getContext('2d')!;
    drawCreature(sc, id, 12, 22, 0);
    const big = mk(96, 96); const c = big.getContext('2d')!; c.imageSmoothingEnabled = false;
    c.fillStyle = '#d8f0e0'; c.fillRect(0, 0, 96, 96);
    c.drawImage(small, 0, 0, 96, 96);
    u = big.toDataURL(); urlCache.set(k, u);
  }
  return u;
}

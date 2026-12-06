// Procedural sprites, part 5: the weather station, grow tanks, worm bins, tour signposts, the council podium,
// night-market stalls, the monster sanctuary, the trench and volcano, kite fliers, jukeboxes and radios,
// the Cinderling, and shape-coded quality marks.
import { R, disc, oval, shade, drawEnemy, drawChar } from './art';
import type { C, Env } from './art';
import type { Obj } from '../world/map';

export function drawObj5(c: C, o: Obj, x: number, y: number, env: Env): boolean {
  const d = o.data || {};
  switch (o.kind) {
    case 'wstation': {
      R(c, x + 7, y - 10, 2, 24, '#8a8a90'); R(c, x + 4, y + 12, 8, 3, '#6a6a70');
      const a = env.t * 4; for (let i = 0; i < 3; i++) { const ang = a + (i * Math.PI * 2) / 3; disc(c, x + 8 + Math.round(Math.cos(ang) * 5), y - 12 + Math.round(Math.sin(ang) * 2), 2, '#c8d0d8'); }
      R(c, x + 3, y - 2, 10, 7, '#f0f0f0'); R(c, x + 4, y - 1, 8, 5, '#5ab0e0'); R(c, x + 6, y + 1, 1, 2, '#e04a3a');
      return true;
    }
    case 'growtank': {
      R(c, x + 1, y + 2, 14, 13, '#c8e0e8'); c.globalAlpha = 0.5; R(c, x + 2, y + 6, 12, 8, '#5ab0e0'); c.globalAlpha = 1; R(c, x + 1, y + 2, 14, 1, '#8a9aa0');
      if (d.crop) { const n = Math.min(4, 1 + Math.floor(((d.grown || 0) / Math.max(1, d.days || 1)) * 4)); for (let i = 0; i < n; i++) R(c, x + 3 + i * 3, y + 9 - i, 2, 6 + i, d.ready ? '#7ad05a' : '#5aa040'); }
      R(c, x + 12, y + 3, 2, 2, (d.water || 0) > 0 || d.fed ? '#5ad0ff' : '#e05a5a');
      return true;
    }
    case 'wormbin': R(c, x + 1, y + 5, 14, 10, '#7a5230'); R(c, x + 1, y + 5, 14, 2, '#9a6a3a'); R(c, x + 2, y + 8, 12, 5, '#4a3020'); for (let i = 0; i < 3; i++) R(c, x + 3 + i * 4 + Math.round(Math.sin(env.t * 3 + i)), y + 9 + (i % 2), 3, 1, '#e08aa0'); if (d.ready) R(c, x + 12, y + 2, 3, 3, '#8ac04a'); return true;
    case 'toursign': R(c, x + 7, y - 4, 2, 18, '#7a5230'); R(c, x + 2, y - 6, 12, 7, '#f0e8d0'); R(c, x + 2, y - 6, 12, 1, '#a0703a'); c.fillStyle = '#5a3a20'; c.font = 'bold 6px sans-serif'; c.fillText(String(d.n || '?'), x + 6, y - 1); return true;
    case 'council': R(c, x + 3, y + 2, 10, 12, '#6a4a7a'); R(c, x + 1, y, 14, 3, '#8a6a9a'); R(c, x + 5, y + 5, 6, 4, '#ffd23a'); R(c, x + 7, y - 6, 2, 6, '#c0c0c8'); disc(c, x + 8, y - 7, 2, '#3a3a40'); return true;
    case 'nmstall': {
      const W = o.w * 16; const col = ['#5a3a8a', '#2a6a8a', '#3a2a4a'][d.v || 0];
      R(c, x + 1, y + 2, W - 2, 12, '#4a3020'); for (let i = 0; i < W; i += 4) R(c, x + i, y - 10, 4, 6, (i / 4) % 2 ? col : '#1a1a2a');
      R(c, x + 1, y - 4, 1, 6, '#3a2a1a'); R(c, x + W - 2, y - 4, 1, 6, '#3a2a1a');
      const glow = 0.6 + Math.sin(env.t * 3 + x) * 0.3; c.globalAlpha = glow; disc(c, x + W / 2, y - 6, 3, '#ffe9a0'); c.globalAlpha = 1;
      for (const [px, pc] of [[5, '#9affe8'], [12, '#fff4a0'], [19, '#ff9ad0']] as [number, string][]) if (px < W - 3) disc(c, x + px, y + 1, 2, pc);
      return true;
    }
    case 'sanct': drawEnemy(c, d.type, x + 8, y + 14 + Math.round(Math.sin(env.t * 2 + o.x) * 1), env.t + o.x, false); if (Math.floor(env.t * 1.5 + o.x) % 5 === 0) { R(c, x + 11, y - 6, 2, 2, '#ff8ab0'); R(c, x + 10, y - 5, 4, 1, '#ff8ab0'); } return true;
    case 'trenchgate': R(c, x, y + 2, 32, 12, '#1a2a3a'); oval(c, x + 16, y + 8, 12, 6, '#050a14'); R(c, x + 2, y, 28, 3, '#3a6a6a'); disc(c, x + 16, y - 2, 2, '#9affe8'); return true;
    case 'vent': { for (let i = 0; i < 4; i++) { const k = (env.t * 0.8 + i * 0.25) % 1; c.globalAlpha = 1 - k; disc(c, x + 8 + Math.round(Math.sin(i * 2 + env.t) * 2), y + 10 - k * 18, 2 + i % 2, '#c8e0ff'); c.globalAlpha = 1; } R(c, x + 4, y + 10, 8, 5, '#3a3a40'); R(c, x + 6, y + 9, 4, 2, '#ff6a2a'); return true; }
    case 'fishschool': for (let i = 0; i < 5; i++) { const fx = x + 8 + Math.round(Math.sin(env.t * 2 + i) * 6), fy = y + 4 + i * 2; R(c, fx, fy, 3, 1, d.glow ? '#9affe8' : '#c8d8ff'); R(c, fx - 1, fy, 1, 1, '#ffe060'); } return true;
    case 'crater': { R(c, x + 2, y - 8, 28, 22, '#5a3a30'); oval(c, x + 16, y + 2, 10, 6, '#ff6a2a'); oval(c, x + 16, y + 2, 6, 3, '#ffe060'); for (let i = 0; i < 3; i++) { const k = (env.t * 0.5 + i / 3) % 1; c.globalAlpha = 0.5 * (1 - k); disc(c, x + 12 + i * 4, y - 10 - k * 16, 3, '#8a8a8a'); c.globalAlpha = 1; } for (let i = 0; i < 3; i++) disc(c, x + 6 + i * 10, y + 12, 2, i < (d.fed || 0) ? '#ff6a3a' : '#3a2a2a'); return true; }
    case 'kiteflier': drawChar(c, { skin: '#f0c8a0', hair: '#5a3a20', style: 'short', shirt: '#e04a3a', pants: '#3a4a6a', hat: 'cap' }, x + 8, y + 14, 0, 0); { const kx = x + 18 + Math.round(Math.sin(env.t) * 6), ky = y - 26 + Math.round(Math.cos(env.t * 1.3) * 4); R(c, x + 10, y - 6, 1, 1, '#ffffff'); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.moveTo(x + 10, y - 6); c.lineTo(kx, ky + 4); c.stroke(); R(c, kx - 3, ky, 6, 6, '#ffd23a'); R(c, kx, ky - 2, 1, 10, '#e04a3a'); } return true;
    case 'party': for (let i = 0; i < 16; i += 3) R(c, x + i, y + (i % 2), 2, 3, ['#ff6a8a', '#ffd23a', '#5ab0e0', '#6ac04a'][(i / 3) % 4]); return true;
  }
  return false;
}

export function furn5(c: C, id: string, W: number, H: number, ox: number, oy: number): boolean {
  const b = oy + H;
  switch (id) {
    case 'jukebox': R(c, ox + 2, b - 16, 12, 16, '#c04a3a'); oval(c, ox + 8, b - 14, 6, 3, '#ffd23a'); R(c, ox + 4, b - 10, 8, 4, '#3a2a1a'); for (let i = 0; i < 3; i++) R(c, ox + 4 + i * 3, b - 5, 2, 2, ['#5ab0e0', '#6ac04a', '#ff9ad0'][i]); return true;
    case 'radio': R(c, ox + 2, b - 9, 12, 8, '#8a5a30'); R(c, ox + 3, b - 8, 6, 6, '#f0e8d0'); for (let i = 0; i < 3; i++) R(c, ox + 4, b - 7 + i * 2, 4, 1, '#7a6a5a'); disc(c, ox + 11, b - 5, 1, '#3a2a1a'); R(c, ox + 10, b - 14, 1, 5, '#8a8a90'); return true;
    case 'star_globe': R(c, ox + 6, b - 4, 4, 4, '#a07010'); disc(c, ox + 8, b - 10, 5, '#3a3a7a'); for (const [sx, sy] of [[6, -12], [10, -9], [8, -7], [9, -13]]) R(c, ox + sx, b + sy, 1, 1, '#fff4a0'); return true;
    case 'golden_kite': R(c, ox + 4, oy + 3, 8, 8, '#ffd23a'); R(c, ox + 8, oy + 2, 1, 12, '#e04a3a'); R(c, ox + 3, oy + 7, 10, 1, '#e04a3a'); return true;
    case 'coop_plaque': R(c, ox + 3, oy + 4, 10, 8, '#a0703a'); R(c, ox + 4, oy + 5, 8, 6, '#ffd23a'); R(c, ox + 6, oy + 7, 4, 1, '#7a5230'); R(c, ox + 6, oy + 9, 4, 1, '#7a5230'); return true;
  }
  return false;
}

export function icon5(c: C, icon: string, a: string, b: string): boolean {
  switch (icon) {
    case 'wstation': R(c, 7, 4, 2, 11, '#8a8a90'); disc(c, 4, 4, 2, a); disc(c, 12, 4, 2, a); R(c, 4, 8, 8, 5, '#f0f0f0'); R(c, 5, 9, 6, 3, b); return true;
    case 'growtank': R(c, 2, 3, 12, 12, a); c.globalAlpha = 0.6; R(c, 3, 7, 10, 7, '#c8f0ff'); c.globalAlpha = 1; R(c, 5, 8, 2, 6, b); R(c, 9, 6, 2, 8, b); return true;
    case 'wormbin': R(c, 2, 5, 12, 10, a); R(c, 2, 5, 12, 2, shade(a, 0.2)); R(c, 4, 9, 4, 1, b); R(c, 8, 11, 4, 1, b); return true;
    case 'toursign': R(c, 7, 6, 2, 9, a); R(c, 2, 2, 12, 6, b); R(c, 2, 2, 12, 1, a); R(c, 6, 4, 4, 2, a); return true;
    case 'lavaboard': R(c, 2, 6, 12, 4, a); R(c, 3, 5, 10, 1, shade(a, 0.3)); R(c, 6, 10, 4, 3, b); return true;
    case 'jukebox': R(c, 3, 2, 10, 13, a); oval(c, 8, 4, 5, 2, b); R(c, 5, 7, 6, 3, '#3a2a1a'); return true;
    case 'radio': R(c, 2, 6, 12, 8, a); R(c, 3, 7, 6, 6, b); disc(c, 11, 10, 1, '#3a2a1a'); R(c, 10, 2, 1, 4, '#8a8a90'); return true;
    case 'globe': R(c, 6, 13, 4, 2, '#a07010'); disc(c, 8, 8, 5, a); R(c, 6, 6, 1, 1, b); R(c, 10, 9, 1, 1, b); return true;
    case 'kite': R(c, 4, 3, 8, 8, a); R(c, 8, 2, 1, 13, b); R(c, 3, 7, 10, 1, b); return true;
  }
  return false;
}

export function drawCreature5(c: C, id: string, x: number, y: number, t: number): boolean {
  if (id !== 'cinderling') return false;
  const b = Math.round(Math.abs(Math.sin(t * 4)) * 2);
  oval(c, x, y - 5 - b, 5, 5, '#3a2a2a'); oval(c, x, y - 6 - b, 4, 4, '#ff6a2a');
  for (let i = 0; i < 3; i++) R(c, x - 3 + i * 3, y - 12 - b - ((t * 6 + i) % 3), 2, 3, i === 1 ? '#ffe060' : '#ff9a3a');
  R(c, x - 2, y - 7 - b, 1, 2, '#1a1a1a'); R(c, x + 2, y - 7 - b, 1, 2, '#1a1a1a');
  return true;
}

/** Shape-coded quality marks: silver ◆, gold ★, iridium ✿ (shapes as well as colours). */
export const QUALITY_SHAPE = ['', '◆', '★', '✿'];

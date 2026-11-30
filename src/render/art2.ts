// Additional procedural sprites: farm machines, fruit trees, new buildings, critters, emotes, bosses.
import { R, disc, oval, shade, cached, itemIcon } from './art';
import type { C, Env } from './art';
import type { Obj } from '../world/map';
import { FRUIT_TREES, CROPS, ITEMS } from '../data/items';

// ---------- buildings ----------
export function specialBuilding(style: string, W: number, H: number, level: number, night: boolean): HTMLCanvasElement | null {
  if (style === 'greenhouse') return cached(`gh_${W}_${H}_${level}_${night}`, W, H + 24, (c) => {
    const total = H + 24, ruined = level === 0;
    R(c, 2, 18, W - 4, total - 18, '#6a8a6a');
    // glass panes
    for (let y = 22; y < total - 4; y += 9) for (let x = 5; x < W - 6; x += 10) {
      const broken = ruined && ((x * 7 + y * 3) % 5 === 0);
      R(c, x, y, 8, 7, broken ? '#2a3a2a' : night ? '#ffe9a0' : '#bfe8f0');
      if (!broken && !night) R(c, x + 1, y + 1, 2, 3, '#ffffff');
      if (broken) { R(c, x + 2, y + 1, 1, 4, '#bfe8f0'); R(c, x + 5, y + 3, 2, 1, '#bfe8f0'); }
    }
    // roof (glass ridge)
    for (let i = 0; i < 18; i++) { const inset = Math.floor((18 - i) * 0.9); R(c, inset, i + 2, W - inset * 2, 1, i % 3 === 0 ? '#4a6a4a' : ruined ? '#5a6a5a' : '#a8d8e0'); }
    R(c, 0, 19, W, 2, '#3a5a3a');
    R(c, Math.floor(W / 2) - 5, total - 14, 10, 14, ruined ? '#3a2a1a' : '#4a7a4a');
    if (ruined) { R(c, Math.floor(W / 2) - 6, total - 10, 12, 2, '#8a6a4a'); R(c, 6, total - 6, 8, 3, '#5aa040'); R(c, W - 14, total - 8, 6, 5, '#5aa040'); }
    else { R(c, 8, total - 6, 4, 4, '#e8402a'); R(c, W - 12, total - 7, 4, 5, '#ffd23a'); }
  });
  if (style === 'lighthouse') return cached(`lh_${W}_${H}_${night}`, W, H + 56, (c) => {
    const total = H + 56;
    for (let y = 18; y < total; y++) { const t = (y - 18) / (total - 18); const inset = Math.floor((1 - t) * 8) + 4; R(c, inset, y, W - inset * 2, 1, Math.floor((y - 18) / 10) % 2 ? '#c04a3a' : '#f4f4f0'); }
    R(c, 6, 4, W - 12, 14, '#3a3a40'); R(c, 8, 6, W - 16, 10, night ? '#fff0a0' : '#bfe4f4'); R(c, 4, 2, W - 8, 3, '#2a2a30'); R(c, 6, 17, W - 12, 2, '#2a2a30');
    R(c, Math.floor(W / 2) - 4, total - 12, 8, 12, '#4a3020'); R(c, Math.floor(W / 2) - 2, total - 34, 4, 5, night ? '#ffd870' : '#9ad0f0');
  });
  if (style === 'tower') return cached(`tw_${W}_${H}_${night}`, W, H + 44, (c) => {
    const total = H + 44;
    R(c, 6, 22, W - 12, total - 22, '#8a8a9a');
    for (let y = 24; y < total; y += 5) for (let x = 6 + ((y / 5) % 2) * 3; x < W - 8; x += 6) R(c, x, y, 5, 4, '#9a9aaa');
    for (let i = 0; i < 24; i++) { const w = Math.floor(i * 1.3); R(c, Math.floor(W / 2) - w, i, w * 2, 1, i % 4 === 3 ? '#3a2a6a' : '#4a3a8a'); }
    disc(c, Math.floor(W / 2), 3, 2, '#ffd23a');
    R(c, Math.floor(W / 2) - 4, total - 13, 8, 13, '#4a3020'); disc(c, Math.floor(W / 2), total - 13, 4, '#4a3020');
    R(c, Math.floor(W / 2) - 3, 32, 6, 7, night ? '#ffd870' : '#9ad0f0');
  });
  return null;
}

// ---------- fruit trees ----------
function fruitTree(type: string, stage: number, season: number, fruit: number): HTMLCanvasElement {
  return cached(`ft_${type}_${stage}_${season}_${fruit}`, 32, 48, (c) => {
    const d = FRUIT_TREES[type];
    if (stage === 0) { R(c, 15, 38, 2, 8, '#7a5230'); R(c, 12, 36, 4, 3, d.leaf); R(c, 16, 34, 4, 3, d.leaf); return; }
    if (stage === 1) { R(c, 15, 30, 2, 16, '#7a5230'); disc(c, 16, 28, 6, d.leaf); disc(c, 14, 26, 3, shade(d.leaf, 0.15)); return; }
    R(c, 13, 28, 6, 18, '#7a5230'); R(c, 13, 28, 2, 18, '#5e3e22');
    const leaf = season === 3 && type !== 'orange' ? null : season === 2 && type !== 'apple' ? '#c8742a' : d.leaf;
    if (!leaf) { R(c, 10, 18, 2, 12, '#6a4a2a'); R(c, 20, 16, 2, 14, '#6a4a2a'); R(c, 15, 10, 2, 18, '#6a4a2a'); R(c, 9, 17, 4, 1, '#f4f8fc'); return; }
    disc(c, 16, 18, 12, shade(leaf, -0.15)); disc(c, 15, 16, 10, leaf); disc(c, 11, 12, 4, shade(leaf, 0.15));
    if (type === 'cherry' && season === 0 && fruit === 0) for (let i = 0; i < 12; i++) R(c, 6 + ((i * 7) % 20), 8 + ((i * 11) % 16), 2, 2, '#ffd0e0');
    const fc = ITEMS[d.fruit].c;
    const spots = [[10, 18], [20, 14], [15, 22], [22, 21], [8, 12]];
    for (let i = 0; i < Math.min(fruit * 2, spots.length); i++) { disc(c, spots[i][0], spots[i][1], 2, fc); R(c, spots[i][0] - 1, spots[i][1] - 1, 1, 1, '#ffffff'); }
  });
}

// ---------- objects ----------
export function drawObjExtra(c: C, o: Obj, x: number, y: number, env: Env): boolean {
  const d = o.data || {};
  switch (o.kind) {
    case 'minecart': {
      R(c, x - 2, y + 12, o.w * 16 + 4, 2, '#6a6a70'); for (let i = 0; i < 4; i++) R(c, x + i * 9, y + 13, 3, 3, '#6a4a2a');
      const fixed = env.s.minecartLvl > 0;
      R(c, x + 2, y + 1, 28, 10, fixed ? '#8a5a30' : '#5a4a3a'); R(c, x + 2, y + 1, 28, 2, fixed ? '#a0703a' : '#6a5a4a'); R(c, x + 4, y + 3, 24, 6, '#3a2a1a');
      if (fixed) { R(c, x + 6, y + 2, 6, 3, '#9a9a9a'); R(c, x + 14, y + 1, 5, 4, '#d8783a'); }
      disc(c, x + 8, y + 12, 2, '#2a2a2a'); disc(c, x + 24, y + 12, 2, '#2a2a2a');
      if (!fixed) R(c, x + 10, y + 4, 12, 2, '#8a6a4a');
      return true;
    }
    case 'fruittree': {
      const sh = shadowOffset(env);
      if (sh) oval(c, x + 8 + sh.dx, y + 13, Math.round(9 * sh.len), 3, `rgba(10,30,10,${0.2 * sh.a})`);
      const stage = d.age < 7 ? 0 : d.age < 21 ? 1 : 2;
      c.drawImage(fruitTree(d.type, stage, env.s.season, stage === 2 ? d.fruit || 0 : 0), x - 8, y - 32);
      return true;
    }
    case 'beehive': {
      R(c, x + 3, y + 3, 10, 12, '#d8b060'); R(c, x + 2, y + 1, 12, 3, '#8a5a30'); R(c, x + 3, y + 7, 10, 1, '#b08a40'); R(c, x + 3, y + 11, 10, 1, '#b08a40'); R(c, x + 6, y + 12, 4, 2, '#3a2a1a');
      if (d.ready) { disc(c, x + 12, y - 2, 3, '#ffffff'); R(c, x + 11, y - 3, 3, 3, '#e8b030'); }
      else if (env.s.season !== 3 && Math.floor(env.t * 4 + o.x) % 3 === 0) { R(c, x + 2 + Math.round(Math.sin(env.t * 5) * 4), y - 2, 2, 1, '#2a2a2a'); R(c, x + 13, y + 2 + Math.round(Math.cos(env.t * 4) * 2), 1, 1, '#ffd23a'); }
      return true;
    }
    case 'machine': {
      const k = d.m;
      if (k === 'jar') { R(c, x + 4, y + 2, 8, 12, '#d8e8f0'); R(c, x + 3, y + 1, 10, 2, '#8a5a30'); R(c, x + 5, y + 6, 6, 7, d.input ? '#c02a4a' : '#c8d8e0'); }
      else if (k === 'keg') { oval(c, x + 8, y + 8, 6, 7, '#7a4a2a'); R(c, x + 2, y + 4, 12, 1, '#4a4a50'); R(c, x + 2, y + 11, 12, 1, '#4a4a50'); R(c, x + 7, y + 9, 2, 2, '#c0c0c8'); }
      else if (k === 'cheese') { R(c, x + 3, y + 6, 10, 9, '#a0703a'); R(c, x + 7, y, 2, 7, '#6a6a70'); R(c, x + 4, y, 8, 2, '#4a4a50'); R(c, x + 4, y + 8, 8, 2, '#ffd860'); }
      else if (k === 'loom') { R(c, x + 2, y + 2, 2, 13, '#8a5a30'); R(c, x + 12, y + 2, 2, 13, '#8a5a30'); R(c, x + 2, y + 2, 12, 2, '#8a5a30'); for (let i = 0; i < 4; i++) R(c, x + 5 + i * 2, y + 4, 1, 8, '#e8e0f0'); R(c, x + 3, y + 12, 10, 2, '#a090c0'); }
      else if (k === 'mayo') { R(c, x + 3, y + 4, 10, 11, '#e8e8f0'); R(c, x + 3, y + 4, 10, 2, '#c0c0c8'); R(c, x + 6, y + 7, 4, 4, '#fff8e0'); R(c, x + 5, y + 1, 6, 3, '#a0a0a8'); }
      if (d.out && d.days <= 0) { disc(c, x + 8, y - 6, 6, '#ffffff'); c.drawImage(itemIcon(d.out), x + 3, y - 11, 10, 10); }
      else if (d.input) { R(c, x + 12, y, 3, 3, Math.floor(env.t * 2) % 2 ? '#ffd23a' : '#e8902a'); }
      return true;
    }
    case 'storage': {
      const col = ['#a0703a', '#c04a3a', '#3a7ac0', '#4aa040', '#e0c040', '#8a5ac0'][d.color || 0];
      R(c, x + 1, y + 5, 14, 10, shade(col, -0.15)); R(c, x + 1, y + 3, 14, 5, col); R(c, x + 1, y + 8, 14, 1, '#4a3020'); R(c, x + 7, y + 7, 2, 3, '#ffd23a');
      return true;
    }
    case 'giantcrop': {
      const cd = CROPS[d.crop]; const col = cd?.color || '#f08a2a';
      oval(c, x + 16, y + 26, 15, 5, 'rgba(0,0,0,0.25)'); disc(c, x + 16, y + 16, 14, shade(col, -0.2)); disc(c, x + 15, y + 15, 12, col); disc(c, x + 10, y + 9, 4, shade(col, 0.35));
      R(c, x + 14, y - 1, 4, 5, '#4a7a2a'); R(c, x + 18, y, 6, 3, '#5aa040');
      return true;
    }
    case 'meteorite': {
      oval(c, x + 16, y + 26, 15, 5, 'rgba(0,0,0,0.3)'); disc(c, x + 16, y + 16, 13, '#3a3040'); disc(c, x + 14, y + 14, 10, '#5a4a60');
      for (const [a, b] of [[10, 10], [20, 14], [14, 20], [22, 22]]) R(c, x + a, y + b, 3, 2, Math.floor(env.t * 3 + a) % 3 ? '#ff8a3a' : '#ffd23a');
      return true;
    }
    case 'lightlamp': {
      R(c, x + 2, y + 6, 12, 10, '#4a4a50'); disc(c, x + 8, y + 5, 5, env.s.flags.lampLit ? '#fff0a0' : '#8a8a90'); R(c, x + 6, y + 2, 4, 2, '#ffffff');
      return true;
    }
  }
  return false;
}

/** Shadow direction from the time of day: long to the west in the morning, short at noon, long to the east at dusk. */
export function shadowOffset(env: Env): { dx: number; len: number; a: number } | null {
  const t = env.s.time;
  if (t < 390 || t > 1170) return null;
  const k = (t - 780) / 390; // -1 morning .. 1 evening
  return { dx: Math.round(-k * 6), len: 1 + Math.abs(k) * 0.5, a: 1 - Math.abs(k) * 0.3 };
}

// ---------- decor ----------
export function decorExtra(c: C, d: string, x: number, y: number, W: number, H: number, env: Env): boolean {
  switch (d) {
    case 'stairs': for (let i = 0; i < 4; i++) R(c, x + 2 + i * 2, y + H - 4 - i * 4, W - 4 - i * 2, 3, i % 2 ? '#8a7a6a' : '#a0907a'); return true;
    case 'cauldron': { oval(c, x + 8, y + 10, 7, 5, '#2a2a30'); oval(c, x + 8, y + 7, 6, 2, '#5ad08a'); const b = Math.floor(env.t * 3) % 3; R(c, x + 5 + b * 2, y + 3 - b, 2, 2, '#9affc0'); R(c, x + 3, y + 14, 2, 2, '#2a2a30'); R(c, x + 11, y + 14, 2, 2, '#2a2a30'); return true; }
    case 'crystalball': R(c, x + 4, y + 11, 8, 4, '#6a4a2a'); disc(c, x + 8, y + 7, 5, '#a8c8ff'); disc(c, x + 7, y + 6, 2, '#ffffff'); c.fillStyle = `rgba(200,140,255,${0.3 + Math.sin(env.t * 2) * 0.2})`; c.fillRect(x + 5, y + 5, 6, 5); return true;
    case 'crib': R(c, x + 1, y + 4, 14, 10, '#c09060'); R(c, x + 2, y + 6, 12, 6, '#e8f0ff'); for (let i = 0; i < 5; i++) R(c, x + 2 + i * 3, y + 2, 1, 4, '#a07a4a'); R(c, x + 5, y + 7, 5, 3, '#ffd0d8'); disc(c, x + 5, y + 7, 2, '#f0c8a0'); return true;
    case 'merchantcart': R(c, x + 2, y + 2, W - 4, 10, '#8a3a5a'); R(c, x, y - 6, W, 8, '#e8c040'); for (let i = 0; i < W; i += 6) R(c, x + i, y - 6, 3, 8, '#c04a3a'); disc(c, x + 6, y + 13, 3, '#4a3020'); disc(c, x + W - 6, y + 13, 3, '#4a3020'); R(c, x + 6, y + 4, 5, 4, '#5ab0e0'); R(c, x + 14, y + 4, 4, 4, '#ffd23a'); R(c, x + 20, y + 5, 5, 3, '#6ac04a'); return true;
    case 'skullrock': R(c, x + 4, y + 4, W - 8, H - 4, '#c8c0b0'); disc(c, x + 24, y + 12, 14, '#d8d0c0'); R(c, x + 14, y + 8, 6, 6, '#2a2a2a'); R(c, x + 28, y + 8, 6, 6, '#2a2a2a'); R(c, x + 22, y + 16, 4, 4, '#2a2a2a'); for (let i = 0; i < 4; i++) R(c, x + 16 + i * 4, y + 22, 2, 3, '#2a2a2a'); return true;
    case 'glowflower': { const g = 0.6 + Math.sin(env.t * 2 + x) * 0.3; R(c, x + 7, y + 8, 1, 7, '#3a7a5a'); c.globalAlpha = g; disc(c, x + 7, y + 7, 2, '#c8e8ff'); c.globalAlpha = 1; R(c, x + 7, y + 7, 1, 1, '#ffffff'); return true; }
  }
  return false;
}

// ---------- furniture & icons ----------
export function furnExtra(c: C, id: string, W: number, H: number, ox: number, oy: number): boolean {
  const b = oy + H;
  switch (id) {
    case 'pirate_hat': R(c, ox + 1, b - 6, 14, 3, '#2a2a2a'); R(c, ox + 3, b - 11, 10, 6, '#2a2a2a'); disc(c, ox + 8, b - 8, 2, '#ffffff'); R(c, ox + 7, b - 9, 2, 1, '#2a2a2a'); R(c, ox + 1, b - 6, 14, 1, '#ffd23a'); return true;
    case 'stone_crown': R(c, ox + 2, b - 8, 12, 6, '#a0a0a8'); for (let i = 0; i < 4; i++) R(c, ox + 2 + i * 4, b - 12, 2, 4, '#a0a0a8'); R(c, ox + 7, b - 7, 2, 2, '#ff6a8a'); R(c, ox + 3, b - 6, 2, 2, '#5ad0ff'); R(c, ox + 11, b - 6, 2, 2, '#9aff6a'); return true;
    case 'comic_book': R(c, ox + 3, oy + 4, 10, 10, '#c04a5a'); R(c, ox + 5, oy + 6, 6, 4, '#ffd23a'); R(c, ox + 4, oy + 12, 8, 1, '#ffffff'); return true;
    case 'beetle_hotel': R(c, ox + 2, b - 16, 12, 16, '#a0703a'); R(c, ox + 1, b - 18, 14, 3, '#7a5028'); for (let r2 = 0; r2 < 3; r2++) for (let k = 0; k < 3; k++) R(c, ox + 3 + k * 4, b - 14 + r2 * 4, 2, 2, '#3a2a1a'); R(c, ox + 8, b - 10, 2, 1, '#4aa040'); return true;
    case 'golden_trowel': R(c, ox + 7, oy + 2, 2, 6, '#6a4a2a'); R(c, ox + 5, oy + 8, 6, 6, '#ffd23a'); R(c, ox + 6, oy + 9, 2, 3, '#fff0a0'); return true;
    case 'old_record': disc(c, ox + 8, oy + 8, 6, '#1a1a1a'); disc(c, ox + 8, oy + 8, 2, '#e04a4a'); R(c, ox + 4, oy + 5, 1, 1, '#4a4a4a'); return true;
    case 'lighthouse_model': for (let i = 0; i < 16; i++) R(c, ox + 6 - Math.floor((16 - i) / 8), b - 4 - i, 4 + Math.floor((16 - i) / 8) * 2, 1, Math.floor(i / 4) % 2 ? '#c04a3a' : '#f4f4f0'); R(c, ox + 5, b - 22, 6, 4, '#fff0a0'); R(c, ox + 3, b - 3, 10, 3, '#6a6a70'); return true;
  }
  return false;
}

export function iconExtra(c: C, icon: string, a: string, b: string, id: string): boolean {
  switch (icon) {
    case 'sapling': R(c, 7, 8, 2, 7, '#7a5230'); disc(c, 6, 6, 3, a); disc(c, 10, 5, 3, shade(a, 0.15)); R(c, 4, 14, 8, 2, '#6a4a2a'); return true;
    case 'jar': R(c, 4, 4, 8, 11, '#d8e8f0'); R(c, 5, 6, 6, 8, a); R(c, 3, 2, 10, 3, '#8a5a30'); R(c, 5, 7, 1, 5, '#ffffff'); return true;
    case 'cheese': for (let i = 0; i < 7; i++) R(c, 3 + i, 12 - i, 10 - i, 1, a); R(c, 3, 12, 11, 3, shade(a, -0.15)); R(c, 6, 13, 2, 1, b); R(c, 10, 10, 1, 1, b); return true;
    case 'cloth': R(c, 2, 5, 12, 8, a); for (let i = 0; i < 4; i++) R(c, 2, 6 + i * 2, 12, 1, b); R(c, 12, 5, 2, 8, shade(a, -0.15)); return true;
    case 'beehive': R(c, 4, 4, 8, 10, a); R(c, 3, 2, 10, 3, b); R(c, 6, 11, 4, 2, '#2a2a2a'); R(c, 4, 7, 8, 1, shade(a, -0.2)); return true;
    case 'machine': R(c, 3, 3, 10, 11, a); R(c, 5, 6, 6, 5, b); R(c, 3, 3, 10, 2, shade(a, 0.2)); return true;
    case 'chestitem': R(c, 2, 6, 12, 8, a); R(c, 2, 4, 12, 4, shade(a, 0.15)); R(c, 7, 7, 2, 3, b); return true;
    case 'net': for (let i = 0; i < 9; i++) R(c, 3 + i, 14 - i, 1, 1, b); oval(c, 11, 5, 4, 3, 'rgba(232,232,224,0.8)'); R(c, 8, 4, 7, 1, '#c0c0c0'); return true;
    case 'butterfly': R(c, 7, 5, 2, 7, '#2a2a2a'); oval(c, 4, 6, 3, 2, a); oval(c, 12, 6, 3, 2, a); oval(c, 5, 10, 2, 2, b); oval(c, 11, 10, 2, 2, b); return true;
    case 'firefly': R(c, 6, 6, 4, 6, b); disc(c, 8, 12, 3, a); R(c, 4, 4, 3, 2, 'rgba(255,255,255,0.7)'); R(c, 9, 4, 3, 2, 'rgba(255,255,255,0.7)'); return true;
    case 'bait': for (const [x, y] of [[5, 6], [8, 9], [10, 6], [6, 11]]) R(c, x, y, 3, 2, a); R(c, 9, 10, 2, 1, b); return true;
    case 'spinner': R(c, 7, 2, 2, 12, '#8a8a8a'); oval(c, 8, 8, 3, 4, a); R(c, 7, 7, 2, 2, b); return true;
    case 'relic': oval(c, 8, 9, 6, 5, a); R(c, 5, 6, 3, 2, b); R(c, 9, 10, 2, 2, b); R(c, 6, 11, 1, 1, '#ffd23a'); return true;
    case 'letterico': R(c, 2, 4, 12, 9, a); for (let i = 0; i < 6; i++) R(c, 2 + i, 4 + i, 1, 1, '#c8b8a0'); for (let i = 0; i < 6; i++) R(c, 13 - i, 4 + i, 1, 1, '#c8b8a0'); disc(c, 8, 10, 1, b); return true;
  }
  return false;
}

// ---------- critters, enemies, emotes ----------
export function drawCritter(c: C, kind: string, x: number, y: number, t: number) {
  x = Math.round(x); y = Math.round(y);
  if (kind === 'butterfly') { const f = Math.floor(t * 10) % 2; R(c, x, y - 1, 1, 3, '#2a2a2a'); const col = ['#ffb03a', '#5ab0e0', '#ff8ab0', '#ffffff'][Math.abs(Math.round(x)) % 4]; R(c, x - 3 + f, y - 2, 3 - f, 2, col); R(c, x + 1, y - 2, 3 - f, 2, col); }
  else if (kind === 'firefly') { const on = Math.sin(t * 4 + x) > -0.3; c.fillStyle = on ? 'rgba(232,255,122,0.95)' : 'rgba(120,140,60,0.6)'; c.fillRect(x, y, 2, 2); if (on) { c.fillStyle = 'rgba(232,255,122,0.25)'; c.fillRect(x - 2, y - 2, 6, 6); } }
  else if (kind === 'owl') { oval(c, x, y - 7, 5, 6, '#8a6a4a'); oval(c, x, y - 6, 3, 4, '#c8a878'); disc(c, x - 2, y - 9, 2, '#ffd23a'); disc(c, x + 2, y - 9, 2, '#ffd23a'); R(c, x - 2, y - 9, 1, 1, '#1a1a1a'); R(c, x + 2, y - 9, 1, 1, '#1a1a1a'); R(c, x, y - 7, 1, 1, '#e0903a'); R(c, x - 4, y - 14, 2, 2, '#8a6a4a'); R(c, x + 3, y - 14, 2, 2, '#8a6a4a'); }
}

export function drawEnemyExtra(c: C, type: string, x: number, y: number, t: number, hurt: boolean): boolean {
  const tint = (col: string) => (hurt ? '#ffffff' : col);
  const b = Math.round(Math.abs(Math.sin(t * 6)) * 2);
  switch (type) {
    case 'frostsnap':
      oval(c, x, y - 5, 6, 3, tint('#7ac8e8')); R(c, x - 9, y - 9 - b, 4, 3, tint('#a8e0f8')); R(c, x + 6, y - 9 - b, 4, 3, tint('#a8e0f8'));
      for (const lx of [-5, -3, 3, 5]) R(c, x + lx, y - 3, 1, 3, tint('#4a8ab0')); R(c, x - 2, y - 10, 1, 3, '#1a2a3a'); R(c, x + 2, y - 10, 1, 3, '#1a2a3a'); R(c, x - 3, y - 7, 6, 1, '#ffffff');
      return true;
    case 'magma':
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + t * 2; disc(c, x + Math.round(Math.cos(a) * 4), y - 7 - b + Math.round(Math.sin(a) * 4), 2, tint(i % 2 ? '#ff6a2a' : '#c03a1a')); }
      disc(c, x, y - 7 - b, 4, tint('#ffb03a')); R(c, x - 3, y - 9 - b, 2, 2, '#2a1a10'); R(c, x + 1, y - 9 - b, 2, 2, '#2a1a10');
      return true;
    case 'shard':
      for (let i = 0; i < 7; i++) R(c, x - i / 2 - 1, y - 16 + i * 2 - b, i + 2, 2, tint(i % 2 ? '#c08aff' : '#e0c0ff'));
      R(c, x - 2, y - 10 - b, 1, 2, '#2a1a3a'); R(c, x + 1, y - 10 - b, 1, 2, '#2a1a3a');
      return true;
    case 'golem': {
      oval(c, x, y - 1, 14, 3, 'rgba(0,0,0,0.35)');
      R(c, x - 12, y - 30 - b, 24, 24, tint('#7a7a88')); R(c, x - 12, y - 30 - b, 24, 4, tint('#9a9aa8'));
      R(c, x - 18, y - 26 - b, 6, 14, tint('#6a6a78')); R(c, x + 12, y - 26 - b, 6, 14, tint('#6a6a78'));
      R(c, x - 10, y - 6, 7, 6, tint('#5a5a68')); R(c, x + 3, y - 6, 7, 6, tint('#5a5a68'));
      R(c, x - 7, y - 23 - b, 4, 3, '#ff4a4a'); R(c, x + 3, y - 23 - b, 4, 3, '#ff4a4a');
      for (let i = 0; i < 3; i++) R(c, x - 8 + i * 6, y - 38 - b, 4, 8, tint('#c08aff'));
      R(c, x - 6, y - 15 - b, 12, 2, '#3a3a48');
      return true;
    }
  }
  return false;
}

export function drawEmote(c: C, type: string, x: number, y: number, t: number) {
  x = Math.round(x); y = Math.round(y + Math.sin(t * 6) * 1);
  R(c, x - 6, y - 7, 12, 10, '#ffffff'); R(c, x - 7, y - 6, 14, 8, '#ffffff'); R(c, x - 1, y + 3, 2, 2, '#ffffff');
  R(c, x - 7, y - 7, 1, 1, 'rgba(0,0,0,0)');
  switch (type) {
    case 'heart': R(c, x - 3, y - 4, 2, 2, '#e8405a'); R(c, x + 1, y - 4, 2, 2, '#e8405a'); R(c, x - 3, y - 3, 6, 2, '#e8405a'); R(c, x - 2, y - 1, 4, 1, '#e8405a'); R(c, x - 1, y, 2, 1, '#e8405a'); break;
    case 'exclaim': R(c, x - 1, y - 5, 2, 5, '#e8902a'); R(c, x - 1, y + 1, 2, 1, '#e8902a'); break;
    case 'question': R(c, x - 2, y - 5, 4, 1, '#3a7ac0'); R(c, x + 1, y - 4, 1, 2, '#3a7ac0'); R(c, x - 1, y - 2, 2, 1, '#3a7ac0'); R(c, x - 1, y + 1, 2, 1, '#3a7ac0'); break;
    case 'note': R(c, x, y - 5, 1, 5, '#5a3a8a'); R(c, x - 2, y - 1, 3, 2, '#5a3a8a'); R(c, x, y - 5, 3, 1, '#5a3a8a'); break;
    case 'sweat': R(c, x + 1, y - 5, 2, 2, '#5ab0e0'); R(c, x, y - 3, 4, 3, '#5ab0e0'); break;
    case 'anger': R(c, x - 3, y - 4, 2, 1, '#e04a3a'); R(c, x + 1, y - 4, 2, 1, '#e04a3a'); R(c, x - 1, y - 3, 2, 3, '#e04a3a'); R(c, x - 3, y, 2, 1, '#e04a3a'); R(c, x + 1, y, 2, 1, '#e04a3a'); break;
    case 'zzz': R(c, x - 3, y - 4, 3, 1, '#5a6a8a'); R(c, x - 2, y - 3, 1, 1, '#5a6a8a'); R(c, x - 3, y - 2, 3, 1, '#5a6a8a'); R(c, x + 1, y - 1, 2, 1, '#5a6a8a'); R(c, x + 1, y, 2, 1, '#5a6a8a'); break;
    case 'happy': R(c, x - 3, y - 3, 1, 1, '#2a2a2a'); R(c, x + 2, y - 3, 1, 1, '#2a2a2a'); R(c, x - 3, y, 6, 1, '#2a2a2a'); R(c, x - 4, y - 1, 1, 1, '#2a2a2a'); R(c, x + 3, y - 1, 1, 1, '#2a2a2a'); break;
  }
}

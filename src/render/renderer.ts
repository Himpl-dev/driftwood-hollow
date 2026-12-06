import type { Game } from '../game/game';
import { drawEmote, drawCritter } from './art2';
import { storyTargets } from '../game/stories';
import { isFoggy } from '../game/adventure';
import { islandName } from '../world/procgen';
import { tileCanvas, fringe, drawObj, objSortY, drawChar, drawHeldTool, drawAnimal, drawCreature, drawEnemy, drawBoat, Env, R, oval, disc } from './art';
import { hash2 } from '../core/rng';
import { T } from '../world/tiles';
import { ITEMS } from '../data/items';
import * as FX from './fx';
import { drawHorse } from './art6';

export const TS = 16;
const EDGE_DX = [0, 1, 0, -1], EDGE_DY = [-1, 0, 1, 0];
const ANIMATED = new Set<number>([T.Water, T.DeepSea, T.Shallow, T.Waterfall]);
/** Broad material class of a tile, used to decide how neighbouring tiles blend. */
function groundClass(t: number): string {
  switch (t) {
    case T.Grass: case T.Grass2: case T.Flower: case T.DarkGrass: return 'G';
    case T.Path: case T.Cobble: case T.Platform: return 'P';
    case T.Sand: return 'S';
    case T.Tilled: return 'T';
    case T.Water: case T.Shallow: case T.DeepSea: return 'W';
    case T.Cliff: case T.HiddenCliff: return 'C';
    default: return 'X';
  }
}

export class Renderer {
  ctx: CanvasRenderingContext2D;
  light: HTMLCanvasElement; lctx: CanvasRenderingContext2D;
  /** Render resolution (performance mode draws at half size and lets the browser scale it up). */
  res = 1;
  scale = 3; vw = 0; vh = 0; camX = 0; camY = 0; camT: { x: number; y: number } | null = null;
  rain: { x: number; y: number; s: number }[] = [];

  constructor(public cv: HTMLCanvasElement) {
    this.ctx = cv.getContext('2d')!;
    this.light = document.createElement('canvas');
    this.lctx = this.light.getContext('2d')!;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    for (let i = 0; i < 160; i++) this.rain.push({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.6 });
  }
  resize() {
    const dpr = this.res;
    this.cv.width = Math.floor(window.innerWidth * dpr); this.cv.height = Math.floor(window.innerHeight * dpr);
    this.scale = Math.max(1, Math.round((window.innerWidth * dpr) / (TS * 26)));
    this.vw = Math.ceil(this.cv.width / this.scale); this.vh = Math.ceil(this.cv.height / this.scale);
    this.light.width = this.vw; this.light.height = this.vh;
  }

  private stCache = { t: -1, set: new Set<string>() };
  storyTargetsCache(g: Game) {
    if (g.time - this.stCache.t > 1) { this.stCache = { t: g.time, set: storyTargets(g) }; }
    return this.stCache.set;
  }

  /** Cached 16x16-tile chunk of static ground: tiles, colour variation and edge blending. */
  private chunks = new Map<string, { cv: HTMLCanvasElement; key: string }>();
  chunk(m: any, cx: number, cy: number, season: number): HTMLCanvasElement {
    const CH = 16, id = `${m.id}|${cx}|${cy}`, key = `${m.ver}|${season}|${m.w}|${m.h}`;
    const hit = this.chunks.get(id);
    if (hit && hit.key === key) return hit.cv;
    if (this.chunks.size > 400) this.chunks.clear();
    const cv = hit?.cv || Object.assign(document.createElement('canvas'), { width: CH * TS, height: CH * TS });
    const c = cv.getContext('2d')!; c.imageSmoothingEnabled = false; c.clearRect(0, 0, cv.width, cv.height);
    for (let y = cy * CH; y < Math.min(m.h, cy * CH + CH); y++) for (let x = cx * CH; x < Math.min(m.w, cx * CH + CH); x++) {
      const t = m.tiles[y * m.w + x];
      const px = (x - cx * CH) * TS, py = (y - cy * CH) * TS;
      if (ANIMATED.has(t)) continue;
      c.drawImage(tileCanvas(t, Math.floor(hash2(x, y) * 4), season, 0), px, py);
      const cl = groundClass(t);
      if (cl === 'G' || cl === 'P' || cl === 'S') {
        const n = Math.sin(x * 0.31 + Math.sin(y * 0.17) * 2) + Math.sin(y * 0.27 + x * 0.09) + (hash2(x, y, 5) - 0.5) * 0.8;
        if (n > 0.7) { c.fillStyle = `rgba(255,250,210,${Math.min(0.09, (n - 0.7) * 0.07)})`; c.fillRect(px, py, TS, TS); }
        else if (n < -0.7) { c.fillStyle = `rgba(20,40,10,${Math.min(0.1, (-n - 0.7) * 0.08)})`; c.fillRect(px, py, TS, TS); }
      }
      for (let d = 0; d < 4; d++) {
        const nx = x + EDGE_DX[d], ny = y + EDGE_DY[d];
        if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
        const nc = groundClass(m.tiles[ny * m.w + nx]);
        if (nc === cl) continue;
        const ev = Math.floor(hash2(x * 3 + d, y * 5 + d) * 4);
        if (nc === 'G' && (cl === 'P' || cl === 'S' || cl === 'T')) c.drawImage(fringe('grass', d, season, ev), px, py);
        else if (cl === 'S' && nc === 'W') c.drawImage(fringe('wet', d, season, ev), px, py);
        if (d === 0 && nc === 'C' && cl !== 'C') c.drawImage(fringe('shadow', 0, season, 0), px, py);
      }
    }
    this.chunks.set(id, { cv, key });
    return cv;
  }

  screenToTile(sx: number, sy: number) {
    return { x: Math.floor((sx * this.res / this.scale + this.camX) / TS), y: Math.floor((sy * this.res / this.scale + this.camY) / TS) };
  }

  darkness(g: Game): { a: number; col: string } {
    const m = g.map, s = g.s;
    if (m.kind === 'mine' || m.id === 'grotto') return { a: Math.min(0.82, 0.55 + m.floor * 0.006), col: '#05030a' };
    if (m.kind === 'dive') return { a: 0.32, col: '#022a5a' };
    // rooms get properly dark at night, so the lamps you place matter
    if (!m.outdoor) { const t = s.time; return { a: t >= 1200 || t < 360 ? 0.5 : t >= 1110 ? ((t - 1110) / 90) * 0.5 : 0, col: '#100a30' }; }
    const t = s.time;
    let a = 0;
    if (t < 420) a = 0.35 * (1 - (t - 360) / 60);
    else if (t >= 1080 && t < 1200) a = ((t - 1080) / 120) * 0.45;
    else if (t >= 1200) a = 0.45 + Math.min(0.2, ((t - 1200) / 240) * 0.2);
    if (s.weather === 'rain' || s.weather === 'storm') a = Math.min(0.75, a + 0.15);
    return { a: Math.max(0, a), col: '#0b1440' };
  }

  draw(g: Game, dt: number) {
    const c = this.ctx, m = g.map, s = g.s, p = g.player;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.fillStyle = m.kind === 'mine' ? '#120c0a' : m.kind === 'ocean' || m.kind === 'island' ? '#2459a8' : m.id.startsWith('sky:') ? '#9cc8f0' : '#1a1420';
    c.fillRect(0, 0, this.cv.width, this.cv.height);
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);

    // camera
    const mw = m.w * TS, mh = m.h * TS;
    // cutscenes and photo mode can point the camera somewhere else; it glides there
    const fx0 = g.camFocus ? g.camFocus.x : p.x, fy0 = g.camFocus ? g.camFocus.y : p.y - 8;
    if (!this.camT) this.camT = { x: fx0, y: fy0 };
    const k = g.camFocus ? Math.min(1, dt * 3) : 1;
    this.camT.x += (fx0 - this.camT.x) * k; this.camT.y += (fy0 - this.camT.y) * k;
    let cx = this.camT.x - this.vw / 2, cy = this.camT.y - this.vh / 2;
    cx = mw <= this.vw ? (mw - this.vw) / 2 : Math.max(0, Math.min(mw - this.vw, cx));
    cy = mh <= this.vh ? (mh - this.vh) / 2 : Math.max(0, Math.min(mh - this.vh, cy));
    if (g.shake > 0) { cx += (Math.random() - 0.5) * g.shake * 4; cy += (Math.random() - 0.5) * g.shake * 4; }
    this.camX = Math.round(cx); this.camY = Math.round(cy);
    const ox = -this.camX, oy = -this.camY;

    const frame = Math.floor(g.time * 3) % 8;
    const season = m.kind === 'island' || m.kind === 'dive' || m.kind === 'ocean' ? 1 : s.season;
    const env: Env = { season, t: g.time, s, night: s.time >= 1140 || s.time < 390, frame };

    const x0 = Math.max(0, Math.floor(this.camX / TS) - 1), y0 = Math.max(0, Math.floor(this.camY / TS) - 1);
    const x1 = Math.min(m.w - 1, Math.ceil((this.camX + this.vw) / TS) + 1), y1 = Math.min(m.h - 1, Math.ceil((this.camY + this.vh) / TS) + 1);
    // static ground comes from cached chunks; only animated water and wet soil are drawn per frame
    const CH = 16;
    for (let cy2 = Math.floor(y0 / CH); cy2 <= Math.floor(y1 / CH); cy2++) for (let cx2 = Math.floor(x0 / CH); cx2 <= Math.floor(x1 / CH); cx2++) {
      c.drawImage(this.chunk(m, cx2, cy2, season), cx2 * CH * TS + ox, cy2 * CH * TS + oy);
    }
    const lava = m.meta.theme === 'lava';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = m.tiles[y * m.w + x];
      const px = x * TS + ox, py = y * TS + oy;
      if (t === T.Tilled && m.watered.has(y * m.w + x)) { c.fillStyle = 'rgba(40,20,10,0.35)'; c.fillRect(px, py, TS, TS); continue; }
      if (!ANIMATED.has(t)) continue;
      const v = Math.floor(hash2(x, y) * 4);
      c.drawImage(tileCanvas(t, v, season, frame), px, py);
      if (lava && t === T.Water) { c.fillStyle = 'rgba(255,90,20,0.75)'; c.fillRect(px, py, TS, TS); c.fillStyle = 'rgba(255,220,80,0.5)'; c.fillRect(px + ((frame * 3 + x * 5) % 12), py + ((frame + y * 7) % 14), 3, 1); continue; }
      const cl = groundClass(t);
      for (let d = 0; d < 4; d++) {
        const nx = x + EDGE_DX[d], ny = y + EDGE_DY[d];
        if (!m.inb(nx, ny)) continue;
        const nc = groundClass(m.tiles[ny * m.w + nx]);
        if (cl === 'W' && (nc === 'S' || nc === 'G' || nc === 'P' || nc === 'C')) c.drawImage(fringe('foam', d, season, Math.floor(hash2(x * 3 + d, y * 5 + d) * 4), frame), px, py);
      }
    }
    // mine band colour wash
    const tintCol: Record<string, string> = { frozen: 'rgba(150,200,255,0.16)', lava: 'rgba(255,90,30,0.12)', crystal: 'rgba(200,120,255,0.14)', sunken: 'rgba(40,200,190,0.16)' };
    if (m.kind === 'mine' && tintCol[m.meta.theme]) { c.fillStyle = tintCol[m.meta.theme]; c.fillRect(0, 0, this.vw, this.vh); }
    FX.ground(g, c, ox, oy, x0, y0, x1, y1);
    // drawables
    type D = { y: number; f: () => void };
    const list: D[] = [];
    const pad = 4;
    for (const o of m.objs) {
      if (o.x + o.w < x0 - pad || o.x > x1 + pad || o.y + o.h < y0 - 1 || o.y > y1 + pad) continue;
      list.push({ y: objSortY(o), f: () => drawObj(c, o, o.x * TS + ox, o.y * TS + oy, env) });
    }
    const targets = this.storyTargetsCache(g);
    for (const n of g.npcs) if (n.map === m.id) list.push({ y: n.y, f: () => {
      drawChar(c, n.def.look, n.x + ox, n.y + oy, n.dir, n.frame);
      const top = n.y + oy - (n.def.look.kid ? 24 : 30);
      if (n.emote) drawEmote(c, n.emote.type, n.x + ox, top, g.time);
      else if (targets.has(n.def.id)) drawEmote(c, 'exclaim', n.x + ox, top, g.time);
    } });
    for (const cr of g.critters) list.push({ y: cr.y + 20, f: () => drawCritter(c, cr.kind, cr.x + ox, cr.y + oy, g.time + cr.t) });
    if (m.id === 'forest' && s.time >= 1320 && s.season !== 3 && m.spots.owl) { const ow = m.spots.owl; list.push({ y: ow.y * TS + 14, f: () => drawCritter(c, 'owl', ow.x * TS + 8 + ox, ow.y * TS + 12 + oy, g.time) }); }
    for (const a of g.animals) list.push({ y: a.y, f: () => drawAnimal(c, a.a.type, a.x + ox, a.y + oy, a.dir, a.frame, a.a.type === 'sheep' && !!a.a.produce) });
    if (g.pet && (m.id === 'farm' || m.id === 'house')) { const pt = g.pet; list.push({ y: pt.y, f: () => drawAnimal(c, s.pet!.type, pt.x + ox, pt.y + oy, pt.dir, pt.frame, false) }); }
    for (const cr of g.creatures) list.push({ y: cr.y, f: () => drawCreature(c, cr.id, cr.x + ox, cr.y + oy, g.time + cr.tx) });
    FX.extras(g, c, list, ox, oy, x0, y0, x1, y1);
    for (const e of g.enemies) list.push({ y: e.y, f: () => drawEnemy(c, e.type, e.x + ox, e.y + oy, g.time, e.hurt > 0) });
    // player
    const blink = p.invuln > 0 && Math.floor(g.time * 12) % 2 === 0;
    if (!blink && !g.hidePlayer) {
      list.push({
        y: p.y, f: () => {
          if (m.kind === 'ocean') { drawBoat(c, p.x + ox, p.y + oy, p.boatAng, s.look); return; }
          if (m.kind === 'dive') {
            const bob = Math.sin(g.time * 3) * 1.5;
            drawChar(c, s.look, p.x + ox, p.y + oy + bob, p.dir, p.frame);
            R(c, Math.round(p.x + ox) - 5, Math.round(p.y + oy + bob) - 22, 10, 7, 'rgba(180,230,255,0.55)');
            R(c, Math.round(p.x + ox) - 6, Math.round(p.y + oy + bob) - 23, 12, 1, '#c0c8d0');
            if (Math.floor(g.time * 2) % 3 === 0) disc(c, Math.round(p.x + ox) + 4, Math.round(p.y + oy + bob) - 28 - (g.time * 20) % 10, 1, 'rgba(220,245,255,0.8)');
            return;
          }
          if (s.flags.riding && m.kind === 'normal') { drawHorse(c, p.x + ox, p.y + oy + 2, p.dir, p.frame, s.flags.horse?.coat); c.save(); c.translate(0, -8); }
          const sw = p.toolT > 0 ? 1 - p.toolT / p.toolDur : 0;
          if (p.toolT > 0 && p.dir === 3) drawHeldTool(c, p.toolKind, p.x + ox, p.y + oy, p.dir, sw, s.tools[p.toolKind] || 0);
          drawChar(c, s.look, p.x + ox, p.y + oy, p.dir, p.frame, sw);
          if (p.toolT > 0 && p.dir !== 3) drawHeldTool(c, p.toolKind, p.x + ox, p.y + oy, p.dir, sw, s.tools[p.toolKind] || 0);
          const held = s.inv[s.slot];
          if (s.flags.riding && m.kind === 'normal') c.restore();
          if (held && g.canHoldUp(held.id) && p.toolT <= 0) { const it = ITEMS[held.id]; if (it) { c.drawImage(g.iconCanvas(held.id), Math.round(p.x + ox) - 6, Math.round(p.y + oy) - 38, 12, 12); } }
        },
      });
    }
    // fishing line
    if (g.fishing) {
      const f = g.fishing;
      list.push({ y: 99999, f: () => {
        c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 0.5; c.beginPath();
        c.moveTo(p.x + ox + (p.dir === 1 ? -10 : p.dir === 2 ? 10 : 0), p.y + oy - 20); c.lineTo(f.bx + ox, f.by + oy); c.stroke();
        const bob = f.phase === 'bite' ? Math.sin(g.time * 30) * 2 : Math.sin(g.time * 3);
        disc(c, Math.round(f.bx + ox), Math.round(f.by + oy + bob), 1, '#e04a4a'); R(c, Math.round(f.bx + ox), Math.round(f.by + oy + bob) - 2, 1, 1, '#ffffff');
        if (f.phase === 'bite') { c.fillStyle = '#ffe040'; c.font = 'bold 12px sans-serif'; c.fillText('!', p.x + ox - 2, p.y + oy - 30); }
      } });
    }
    list.sort((a, b) => a.y - b.y);
    for (const d of list) d.f();

    // target highlight
    const tg = g.target;
    if (tg && g.showTarget) {
      c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1;
      c.strokeRect(tg.x * TS + ox + 0.5, tg.y * TS + oy + 0.5, TS - 1, TS - 1);
    }
    // guide marker (tour / tutorial): a bouncing arrow over a tile
    if (g.marker && g.marker.map === m.id) {
      const bx = g.marker.x * TS + 8 + ox, by = g.marker.y * TS - 14 + oy + Math.sin(g.time * 5) * 3;
      c.fillStyle = '#ffd23a'; c.strokeStyle = '#7a4a10'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(bx - 5, by - 6); c.lineTo(bx + 5, by - 6); c.lineTo(bx, by + 1); c.closePath(); c.fill(); c.stroke();
      c.fillRect(bx - 2, by - 12, 4, 6); c.strokeRect(bx - 2 + 0.5, by - 12 + 0.5, 3, 5);
    }
    // underwater fishies
    if (m.kind === 'dive' && m.meta.fishies) {
      for (const f of m.meta.fishies) {
        f.x += f.vx * dt; if (f.x < 20 || f.x > m.w * TS - 20) f.vx *= -1;
        const fx = Math.round(f.x + ox), fy = Math.round(f.y + oy + Math.sin(g.time * 2 + f.x * 0.05) * 3);
        oval(c, fx, fy, 3, 2, f.c); R(c, f.vx > 0 ? fx - 5 : fx + 3, fy - 1, 2, 3, f.c);
      }
    }
    // particles & floaters
    for (const pt of g.particles) { c.globalAlpha = Math.min(1, pt.life / pt.max * 2); R(c, Math.round(pt.x + ox), Math.round(pt.y + oy), pt.size, pt.size, pt.col); }
    c.globalAlpha = 1;
    // shooting star streaks
    for (const st of g.streaks) {
      const k = Math.min(1, st.t / st.dur);
      const hx = st.sx + (st.tx - st.sx) * k, hy = st.sy + (st.ty - st.sy) * k;
      const grd = c.createLinearGradient(hx + ox, hy + oy, hx + ox - (st.tx - st.sx) * 0.25, hy + oy - (st.ty - st.sy) * 0.25);
      grd.addColorStop(0, 'rgba(255,250,200,1)'); grd.addColorStop(1, 'rgba(255,250,200,0)');
      c.strokeStyle = grd; c.lineWidth = 2; c.beginPath(); c.moveTo(hx + ox, hy + oy); c.lineTo(hx + ox - (st.tx - st.sx) * 0.25, hy + oy - (st.ty - st.sy) * 0.25); c.stroke();
      disc(c, Math.round(hx + ox), Math.round(hy + oy), 2, '#ffffff');
    }

    // lighting
    const dk = this.darkness(g);
    if (dk.a > 0.01) {
      const L = this.lctx;
      L.globalCompositeOperation = 'source-over';
      L.clearRect(0, 0, this.vw, this.vh);
      L.fillStyle = dk.col; L.globalAlpha = dk.a; L.fillRect(0, 0, this.vw, this.vh); L.globalAlpha = 1;
      L.globalCompositeOperation = 'destination-out';
      const lightAt = (x: number, y: number, r: number, strength = 1) => {
        const gr = L.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, `rgba(0,0,0,${strength})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
        L.fillStyle = gr; L.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      };
      const night = dk.a > 0.2;
      for (const o of m.objs) {
        if (o.x < x0 - 6 || o.x > x1 + 6 || o.y < y0 - 6 || o.y > y1 + 6) continue;
        if (o.kind === 'lamp' && night) lightAt(o.x * TS + 8, o.y * TS - 8, 46, 0.95);
        else if (o.kind === 'star') lightAt(o.x * TS + 8, o.y * TS + 8, 30, 1);
        else if (o.kind === 'brazier' && o.data.lit) lightAt(o.x * TS + 8, o.y * TS + 4, 60, 1);
        else if (o.kind === 'ladder_up' || o.kind === 'rope') lightAt(o.x * TS + 8, o.y * TS, 36, 0.8);
        else if ((o.kind === 'decor' && o.data?.light) || (o.kind === 'furn' && ITEMS[o.data?.item]?.furn?.light)) lightAt(o.x * TS + o.w * 8, o.y * TS + 4, m.outdoor ? 40 : 64, 0.95);
        else if (o.kind === 'farmdecor' && night && (o.data.d === 'paper_lantern' || o.data.d === 'pumpkin_lantern')) lightAt(o.x * TS + 8, o.y * TS + 2, 34, 0.85);
        else if (o.kind === 'bed' && !m.outdoor) lightAt(o.x * TS + 8, o.y * TS + 8, 18, 0.3);
        else if (o.kind === 'building' && night && o.data?.style !== 'fishpond') { lightAt(o.x * TS + o.w * 4, o.y * TS + 6, 22, 0.7); lightAt(o.x * TS + o.w * 12, o.y * TS + 6, 22, 0.7); }
        else if (o.kind === 'lightstone' && o.data.lit) lightAt(o.x * TS + 8, o.y * TS + 8, 20, 0.7);
      }
      for (const cr of g.creatures) lightAt(cr.x, cr.y - 6, 24, 0.6);
      if (m.kind === 'mine' || m.id === 'grotto') lightAt(p.x, p.y - 8, 80, 1);
      else if (!m.outdoor) lightAt(p.x, p.y - 8, 50, 0.4);
      else if (night) lightAt(p.x, p.y - 8, 36, 0.35);
      L.globalCompositeOperation = 'source-over';
      c.drawImage(this.light, 0, 0);
      // warm window glow spilling onto the ground at night
      if (night && m.outdoor) {
        c.globalCompositeOperation = 'lighter';
        for (const o of m.objs) {
          if (o.kind !== 'building' || o.data?.style === 'fishpond' || o.x < x0 - 6 || o.x > x1 + 6 || o.y < y0 - 6 || o.y > y1 + 6) continue;
          for (const fx of [0.2, 0.8]) {
            const gx = o.x * TS + o.w * TS * fx + ox, gy = (o.y + o.h) * TS + 6 + oy;
            const gr = c.createRadialGradient(gx, gy, 0, gx, gy, 22); gr.addColorStop(0, `rgba(255,190,90,${0.16 * dk.a})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = gr; c.fillRect(gx - 22, gy - 22, 44, 44);
          }
        }
        for (const o of m.objs) if (o.kind === 'lamp' || o.kind === 'gardenlamp') { const gx = o.x * TS + 8 + ox, gy = o.y * TS + 14 + oy; const gr = c.createRadialGradient(gx, gy, 0, gx, gy, 26); gr.addColorStop(0, `rgba(255,210,120,${0.14 * dk.a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(gx - 26, gy - 26, 52, 52); }
        c.globalCompositeOperation = 'source-over';
      }
      // warm glow tint on interiors at night
    }
    // weather
    if (m.outdoor && m.kind !== 'dive') {
      if (s.weather === 'rain' || s.weather === 'storm') {
        c.strokeStyle = 'rgba(180,200,255,0.55)'; c.lineWidth = 1; c.beginPath();
        for (const d of this.rain) {
          d.y += dt * 1.6 * d.s; d.x -= dt * 0.3 * d.s; if (d.y > 1) { d.y -= 1; d.x = Math.random(); } if (d.x < 0) d.x += 1;
          const x = d.x * this.vw, y = d.y * this.vh; c.moveTo(x, y); c.lineTo(x - 2, y + 6);
        }
        c.stroke();
        if (s.weather === 'storm' && g.flash > 0) { c.fillStyle = `rgba(255,255,255,${g.flash})`; c.fillRect(0, 0, this.vw, this.vh); }
      } else if (s.weather === 'snow') {
        c.fillStyle = 'rgba(255,255,255,0.9)';
        for (const d of this.rain) {
          d.y += dt * 0.15 * d.s; d.x += Math.sin(g.time + d.s * 10) * dt * 0.02; if (d.y > 1) { d.y -= 1; d.x = Math.random(); }
          c.fillRect(((d.x % 1) + 1) % 1 * this.vw, d.y * this.vh, 1 + (d.s > 1 ? 1 : 0), 1 + (d.s > 1 ? 1 : 0));
        }
      } else if (s.time >= 1200 || s.time < 360) {
        // twinkling sky stars overlay (subtle)
        for (let i = 0; i < 30; i++) {
          if (Math.sin(g.time * 2 + i * 7) > 0.7) { c.fillStyle = 'rgba(255,255,240,0.5)'; c.fillRect((hash2(i, 1) * this.vw) | 0, (hash2(i, 2) * this.vh * 0.4) | 0, 1, 1); }
        }
      }
    }
    if (!g.settings.perf) FX.sky(g, c, ox, oy, this.vw, this.vh, dt);
    else if (g.particles.length > 60) g.particles.splice(0, g.particles.length - 60);
    if (m.kind === 'dive') {
      c.fillStyle = 'rgba(160,220,255,0.06)';
      for (let i = 0; i < 6; i++) { const x = ((i * 97 + g.time * 8) % (this.vw + 60)) - 30; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 20, 0); c.lineTo(x - 30, this.vh); c.lineTo(x - 50, this.vh); c.fill(); }
    }
    // at sea: island names, fog, and the lighthouse beam pointing home
    if (m.kind === 'ocean') {
      c.textAlign = 'center'; c.font = 'bold 7px "Trebuchet MS", sans-serif';
      for (const isl of m.meta.islands || []) {
        const lx = isl.cx * TS + 8 + ox, ly = (isl.cy - isl.r - 1) * TS + oy;
        const nm = isl.name || islandName(isl.seed);
        c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillText(nm, lx + 0.5, ly + 0.5); c.fillStyle = isl.chain ? '#ffe9a0' : '#ffffff'; c.fillText(nm, lx, ly);
      }
      c.textAlign = 'left';
      if (isFoggy(g)) {
        const fx = p.x + ox, fy = p.y + oy - 8;
        const gr = c.createRadialGradient(fx, fy, 30, fx, fy, 140); gr.addColorStop(0, 'rgba(220,226,232,0)'); gr.addColorStop(1, 'rgba(220,226,232,0.92)');
        c.fillStyle = gr; c.fillRect(0, 0, this.vw, this.vh);
        // the beam sweeps from home (the shore at the top)
        const hx = 45 * TS + ox, hy = 0 + oy, a = Math.PI / 2 + Math.sin(g.time * 0.8) * 0.5, len = 700;
        c.fillStyle = s.flags.lampLit ? 'rgba(255,240,170,0.35)' : 'rgba(255,240,170,0.18)';
        c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + Math.cos(a - 0.08) * len, hy + Math.sin(a - 0.08) * len); c.lineTo(hx + Math.cos(a + 0.08) * len, hy + Math.sin(a + 0.08) * len); c.fill();
        if (!s.flags.toldFog) { s.flags.toldFog = true; g.ui.toast('Thick fog! Follow the lighthouse beam north to get home.'); }
      }
    }
    // boss health bar
    const boss = g.enemies.find((e) => e.type === 'golem');
    if (boss) {
      const bw = Math.min(200, this.vw - 40), bx = (this.vw - bw) / 2;
      c.fillStyle = 'rgba(20,10,20,0.8)'; c.fillRect(bx - 2, 18, bw + 4, 10);
      c.fillStyle = '#c04aff'; c.fillRect(bx, 20, bw * Math.max(0, boss.hp / boss.maxHp), 6);
      c.fillStyle = '#ffffff'; c.font = 'bold 7px "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.fillText('THE STONE KING', this.vw / 2, 16); c.textAlign = 'left';
    }
    // floating texts (on top of lighting)
    c.textAlign = 'center';
    c.font = 'bold 8px "Trebuchet MS", sans-serif';
    for (const f of g.floaters) {
      c.globalAlpha = Math.min(1, f.life * 2);
      c.fillStyle = '#000'; c.fillText(f.text, Math.round(f.x + ox) + 0.5, Math.round(f.y + oy) + 0.5);
      c.fillStyle = f.col; c.fillText(f.text, Math.round(f.x + ox), Math.round(f.y + oy));
    }
    c.globalAlpha = 1; c.textAlign = 'left';
    // train during intro
    if (g.train) {
      const tx = g.train.x + ox, ty = 2 * TS + oy;
      for (let k = 0; k < 4; k++) {
        const bx = tx + k * 72;
        R(c, bx, ty - 14, 68, 30, k === 0 ? '#c04a3a' : '#3a6a5a'); R(c, bx, ty - 14, 68, 3, '#ffffff'); R(c, bx + 2, ty + 12, 64, 4, '#2a2a2a');
        for (let w = 0; w < 4; w++) R(c, bx + 6 + w * 15, ty - 8, 10, 8, s.time > 1100 ? '#ffd870' : '#9ad0f0');
        disc(c, bx + 12, ty + 16, 4, '#1a1a1a'); disc(c, bx + 56, ty + 16, 4, '#1a1a1a');
      }
      R(c, tx - 10, ty - 6, 12, 22, '#c04a3a'); R(c, tx - 4, ty - 26, 6, 12, '#2a2a2a');
      for (let i = 0; i < 4; i++) { c.globalAlpha = 0.5 - i * 0.1; disc(c, tx + 2 + i * 10, ty - 32 - i * 6, 4 + i * 2, '#e8e8e8'); }
      c.globalAlpha = 1;
    }
  }
}

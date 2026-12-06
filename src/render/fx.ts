// Visual effects layered over the world: puddles after rain, footprints in snow, blowing leaves,
// aurora nights, heat shimmer, morning sunbeams through windows, soil tints, pests, the sea serpent,
// co-op partners, treasure X marks and the mailbox flag.
import type { Game } from '../game/game';
import { hash2 } from '../core/rng';
import { T } from '../world/tiles';
import { drawChar, R, oval, seasonBlend } from './art';
import { drawSuitcase } from './art4';
import { drawSerpent, drawPests, drawCrown, drawMailFlag, drawX } from './art3';
import { soilAt } from '../game/farm3';

const TS = 16;
type C = CanvasRenderingContext2D;
type D = { y: number; f: () => void };

// ---------- footprints in snow ----------
const prints: { map: string; x: number; y: number; dir: number; t: number; side: number }[] = [];
let lastPrint = { x: 0, y: 0 }, side = 0;
function trackPrints(g: Game) {
  const p = g.player, m = g.map;
  if (!m.outdoor || g.s.season !== 3 || m.kind !== 'normal') return;
  if (Math.hypot(p.x - lastPrint.x, p.y - lastPrint.y) < 7) return;
  lastPrint = { x: p.x, y: p.y }; side ^= 1;
  const t = m.get(Math.floor(p.x / TS), Math.floor((p.y - 2) / TS));
  if (t === T.Water || t === T.Shallow || t === T.Dock || t === T.Bridge) return;
  prints.push({ map: m.id, x: p.x + (p.dir === 0 || p.dir === 3 ? (side ? 2 : -2) : 0), y: p.y - 1 + (p.dir === 1 || p.dir === 2 ? (side ? 1 : -1) : 0), dir: p.dir, t: g.time, side });
  if (prints.length > 240) prints.shift();
}

// ---------- blowing leaves ----------
const leaves = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random(), r: Math.random() * 6, c: ['#c8742a', '#e0a040', '#a84a2a', '#d8b040'][Math.floor(Math.random() * 4)] }));

/** Ground-level effects, drawn after the tiles and before objects. */
export function ground(g: Game, c: C, ox: number, oy: number, x0: number, y0: number, x1: number, y1: number) {
  const m = g.map, s = g.s;
  trackPrints(g);
  // soil tint on tilled farm soil
  if (m.id === 'farm') for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (m.tiles[y * m.w + x] !== T.Tilled) continue;
    const soil = soilAt(g, m, x, y);
    if (soil === 'sandy') { c.fillStyle = 'rgba(240,210,150,0.16)'; c.fillRect(x * TS + ox, y * TS + oy, TS, TS); }
    else if (soil === 'clay') { c.fillStyle = 'rgba(150,60,40,0.14)'; c.fillRect(x * TS + ox, y * TS + oy, TS, TS); }
    else { c.fillStyle = 'rgba(20,10,0,0.12)'; c.fillRect(x * TS + ox, y * TS + oy, TS, TS); }
  }
  // puddles while it rains and the morning after
  const raining = s.weather === 'rain' || s.weather === 'storm';
  if (m.outdoor && m.kind === 'normal' && s.season !== 3 && (raining || (s.flags.wetGround && s.time < 660))) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = m.tiles[y * m.w + x];
      if (!(t === T.Path || t === T.Cobble || t === T.Grass || t === T.Grass2 || t === T.Sand) || hash2(x, y, 77) > 0.035 || m.grid[y * m.w + x]) continue;
      const px = x * TS + ox + 3 + Math.floor(hash2(x, y, 3) * 6), py = y * TS + oy + 6 + Math.floor(hash2(x, y, 4) * 5);
      const shrink = raining ? 1 : Math.max(0.3, 1 - (s.time - 360) / 300);
      oval(c, px + 4, py + 2, Math.round(5 * shrink), Math.max(1, Math.round(2 * shrink)), 'rgba(60,110,190,0.55)');
      R(c, px + 2, py + 1, Math.round(3 * shrink), 1, 'rgba(230,242,255,0.7)');
      if (raining) { const k = (g.time * 1.5 + hash2(x, y, 5)) % 1; c.strokeStyle = `rgba(220,235,255,${0.5 * (1 - k)})`; c.lineWidth = 0.5; c.beginPath(); c.ellipse(px + 4, py + 2, 1 + k * 4, 0.5 + k * 1.5, 0, 0, Math.PI * 2); c.stroke(); }
    }
  }
  // footprints
  for (const f of prints) {
    if (f.map !== m.id) continue;
    const age = g.time - f.t; if (age > 90) continue;
    c.fillStyle = `rgba(120,140,170,${0.45 * (1 - age / 90)})`;
    if (f.dir === 0 || f.dir === 3) c.fillRect(Math.round(f.x + ox) - 1, Math.round(f.y + oy) - 1, 2, 3);
    else c.fillRect(Math.round(f.x + ox) - 1, Math.round(f.y + oy), 3, 2);
  }
  // treasure X: shows up faintly once you're close
  const tr = s.treasure;
  if (tr && tr.map === m.id) { const d = Math.hypot(tr.x * TS - g.player.x, tr.y * TS - g.player.y) / TS; if (d < 6) drawX(c, tr.x * TS + ox, tr.y * TS + oy, Math.min(0.7, (6 - d) / 5)); }
}

/** Extra depth-sorted things: pests, the serpent, co-op partners, crowns on evolved creatures, the mailbox flag. */
export function extras(g: Game, c: C, list: D[], ox: number, oy: number, x0: number, y0: number, x1: number, y1: number) {
  const m = g.map, s = g.s;
  for (const o of m.objs) {
    if (o.x < x0 - 1 || o.x > x1 + 1 || o.y < y0 - 1 || o.y > y1 + 1) continue;
    if (o.kind === 'crop' && o.data?.pest) list.push({ y: o.y * TS + 15.5, f: () => drawPests(c, o.data.pest, o.x * TS + ox, o.y * TS + oy, g.time) });
    if (o.kind === 'mailbox' && s.mail?.length) list.push({ y: o.y * TS + 16, f: () => drawMailFlag(c, o.x * TS + ox, o.y * TS + oy, g.time) });
  }
  for (const cr of g.creatures) if (s.flags['evo_' + cr.id]) list.push({ y: cr.y + 0.5, f: () => drawCrown(c, Math.round(cr.x + ox), Math.round(cr.y + oy) - 20) });
  if (g.serpent && m.kind === 'ocean') { const sp = g.serpent; list.push({ y: sp.y, f: () => drawSerpent(c, sp.x + ox, sp.y + oy, g.time, !!s.flags.serpentFriend) }); }
  for (const t of g.tourists) list.push({ y: t.y, f: () => { drawChar(c, t.look, t.x + ox, t.y + oy, t.dir, t.frame); drawSuitcase(c, Math.round(t.x + ox) + 4, Math.round(t.y + oy) - 8, t.case); } });
  // dynamic seasons: frost on late-autumn mornings, blossom drifting in late winter, falling leaves in late summer
  const k = seasonBlend(s);
  if (k && m.outdoor && m.kind === 'normal' && !g.settings.perf) {
    const n = Math.floor(k * 14), col = ['#ffd0e0', '#e8a040', '#f4f8ff', '#ffc0d8'][s.season];
    for (let i = 0; i < n; i++) { const px = (i * 97 + g.time * (12 + i % 5)) % 400 - 40 + (x0 * 16), py = ((i * 53 + g.time * 18) % 260) + y0 * 16; list.push({ y: 1e9, f: () => R(c, Math.round(px + ox), Math.round(py + oy), 2, 1, col) }); }
  }
  for (const r of g.coop?.peers || []) {
    if (r.map !== m.id || !r.look) continue;
    list.push({ y: r.y, f: () => {
      drawChar(c, r.look, r.x + ox, r.y + oy, r.dir, r.frame);
      c.font = 'bold 6px "Trebuchet MS", sans-serif'; c.textAlign = 'center';
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillText(r.name, Math.round(r.x + ox) + 0.5, Math.round(r.y + oy) - 31.5);
      c.fillStyle = '#ffe9a0'; c.fillText(r.name, Math.round(r.x + ox), Math.round(r.y + oy) - 32); c.textAlign = 'left';
    } });
  }
}

/** Sky and atmosphere: leaves, aurora, heat shimmer, sunbeams, glowing crops. */
export function sky(g: Game, c: C, ox: number, oy: number, vw: number, vh: number, dt: number) {
  const m = g.map, s = g.s;
  const outdoor = m.outdoor && m.kind === 'normal';
  // autumn leaves (and on stormy days, whatever the season)
  if (outdoor && (s.season === 2 || s.weather === 'storm')) {
    const wind = s.weather === 'storm' ? 2.2 : 1;
    for (const l of leaves) {
      l.x += dt * 0.08 * l.s * wind; l.y += dt * (0.03 + Math.sin(g.time * 2 + l.r) * 0.03) * l.s;
      if (l.x > 1.05) { l.x = -0.05; l.y = Math.random(); } if (l.y > 1.05) l.y = -0.05;
      const x = l.x * vw, y = l.y * vh, f = Math.sin(g.time * 5 + l.r) > 0;
      c.fillStyle = s.season === 2 ? l.c : '#5a9a3a'; c.fillRect(Math.round(x), Math.round(y), f ? 3 : 2, f ? 2 : 1);
    }
  }
  // aurora ribbons
  if (outdoor && s.event === 'aurora' && (s.time >= 1170 || s.time < 300)) {
    const k = Math.min(1, (s.time >= 1170 ? s.time - 1170 : 120) / 60);
    for (let band = 0; band < 3; band++) {
      const col = ['rgba(90,255,170,', 'rgba(150,110,255,', 'rgba(90,200,255,'][band];
      for (let x = 0; x < vw; x += 3) {
        const yy = 18 + band * 14 + Math.sin(x * 0.02 + g.time * 0.6 + band) * 10 + Math.sin(x * 0.05 - g.time * 0.4) * 4;
        const h = 22 + Math.sin(x * 0.03 + g.time + band * 2) * 8;
        const gr = c.createLinearGradient(0, yy, 0, yy + h); gr.addColorStop(0, col + '0)'); gr.addColorStop(0.5, col + (0.22 * k).toFixed(3) + ')'); gr.addColorStop(1, col + '0)');
        c.fillStyle = gr; c.fillRect(x, yy, 3, h);
      }
    }
    // crops glow softly under the aurora
    if (m.id === 'farm') for (const o of m.objs) if (o.kind === 'crop' && !o.data.dead && Math.sin(g.time * 2 + o.x * 1.7 + o.y) > 0.6) { c.fillStyle = `rgba(160,255,200,${0.35 * k})`; c.fillRect(o.x * TS + ox + 7, o.y * TS + oy + 2 - ((g.time * 6 + o.x) % 8), 1, 1); }
  }
  // heatwave shimmer around midday
  if (outdoor && s.event === 'heatwave' && s.time >= 660 && s.time < 1020) {
    c.fillStyle = 'rgba(255,200,120,0.07)'; c.fillRect(0, 0, vw, vh);
    for (let i = 0; i < 10; i++) { const y = ((i * 37 + g.time * 12) % (vh + 20)) - 10; c.fillStyle = 'rgba(255,255,255,0.035)'; c.fillRect(0, y + Math.sin(g.time * 3 + i) * 2, vw, 2); }
  }
  // morning sunlight pouring through windows
  if (!m.outdoor && m.kind === 'normal' && s.time >= 360 && s.time < 690 && s.weather !== 'rain' && s.weather !== 'storm') {
    const k = s.time < 420 ? (s.time - 360) / 60 : s.time > 630 ? (690 - s.time) / 60 : 1;
    for (const o of m.objs) {
      if (o.kind !== 'decor' || o.data?.d !== 'window') continue;
      const wx = o.x * TS + ox, wy = (o.y + 1) * TS + oy, w = o.w * TS, len = 46, skew = 18;
      const gr = c.createLinearGradient(0, wy, 0, wy + len); gr.addColorStop(0, `rgba(255,240,190,${0.22 * k})`); gr.addColorStop(1, 'rgba(255,240,190,0)');
      c.fillStyle = gr; c.beginPath(); c.moveTo(wx + 2, wy); c.lineTo(wx + w - 2, wy); c.lineTo(wx + w - 2 + skew, wy + len); c.lineTo(wx + 2 + skew, wy + len); c.closePath(); c.fill();
      // dust motes
      for (let i = 0; i < 4; i++) { const t = (g.time * 0.1 + i * 0.25) % 1; c.fillStyle = `rgba(255,250,220,${0.5 * k * (1 - t)})`; c.fillRect(wx + 4 + ((i * 7) % (w - 6)) + t * skew, wy + t * len, 1, 1); }
    }
  }
}

import { RNG } from '../core/rng';
import { drawChar, drawAnimal, Look } from './art';

/**
 * Animated pixel-art backdrop for the main menu: a view over Driftwood Hollow that cycles
 * through day and night, and through the four seasons (one season per day cycle).
 * Everything is drawn at low resolution, then scaled up for crisp pixels.
 */
const PX = 4;              // screen pixels per scene pixel
const DAY = 70;            // seconds per full day cycle

type RGB = [number, number, number];
const hex = (h: string): RGB => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

const SKY = {
  dayTop: hex('#6ab8ee'), dayBot: hex('#cdeefa'),
  setTop: hex('#5a4a9a'), setBot: hex('#ffa070'),
  nightTop: hex('#070b26'), nightBot: hex('#26265a'),
};
const NIGHT_TINT = hex('#141a40');

const GRASS = ['#6cbf4e', '#58ad3f', '#c2a64a', '#e9eff3'].map(hex);
const GRASS_DARK = ['#4e9638', '#3f8030', '#97782f', '#c4d0da'].map(hex);
const LEAF = ['#e890aa', '#3e9640', '#d8702c', '#d6e0e8'].map(hex);
const CROP = ['#5aaa40', '#4a9a3a', '#e0a040', '#a0b0b8'].map(hex);
const CROP_FRUIT = ['#ff8ab0', '#e8402a', '#f08a2a', '#ffffff'].map(hex);

interface P { x: number; y: number; vx: number; vy: number; life: number; max: number; kind: string; c?: string; }

export class TitleScene {
  private buf = document.createElement('canvas');
  private c = this.buf.getContext('2d')!;
  private W = 0; private H = 0;
  t = Math.random() * DAY * 0.2; // start in the afternoon
  private r = new RNG(7);
  private hills: number[][] = [];
  private houses: { x: number; w: number; h: number; roof: string; wall: string; chimney: boolean }[] = [];
  private trees: { x: number; y: number; s: number; pine: boolean }[] = [];
  private stars: { x: number; y: number; p: number }[] = [];
  private clouds: { x: number; y: number; w: number; sp: number }[] = [];
  private parts: P[] = [];
  private birds: { x: number; y: number; sp: number; ph: number }[] = [];
  private train = { x: -999, next: 4 };
  private walker = { x: -20 };
  private streak: { x: number; y: number; t: number } | null = null;
  onTrain: (() => void) | null = null;
  private sprite = Object.assign(document.createElement('canvas'), { width: 48, height: 28 });
  private farmer: Look = { skin: '#f0c8a0', hair: '#c04a2a', style: 'pony', shirt: '#3a7ab8', pants: '#4a3a2a', hat: 'straw' };
  /** Seasonal title screens: with a save, the scene shows your own farmer in your farm's current season, with its decorations. */
  personal: { look: Look; season: number; farm: string } | null = null;
  personalise(p: { look: Look; season: number; farm: string } | null) { this.personal = p; if (p) this.farmer = p.look; }

  private layout(W: number, H: number) {
    this.W = W; this.H = H; this.buf.width = W; this.buf.height = H;
    const r = new RNG(1234);
    const wave = (base: number, amps: [number, number][], ph: number[]) => Array.from({ length: W }, (_, x) => base + amps.reduce((a, [amp, f], i) => a + Math.sin(x * f + ph[i]) * amp, 0));
    this.hills = [
      wave(H * 0.42, [[H * 0.06, 0.018], [H * 0.03, 0.05], [H * 0.012, 0.13]], [1, 2, 3]),
      wave(H * 0.53, [[H * 0.035, 0.024], [H * 0.015, 0.07]], [4, 0.5]),
    ];
    this.houses = [];
    const roofs = ['#b0473a', '#3f7fbf', '#c95a7a', '#6a3a7a', '#4a6a9a', '#5aa070', '#8a5a3a'];
    const walls = ['#e8d2a8', '#f0e0b0', '#f5d5c5', '#ece4d4', '#c9d8e8', '#f4f4f0', '#d9c49a'];
    for (let x = Math.floor(W * 0.12); x < W * 0.56;) {
      const w = r.int(10, 18), h = r.int(8, 13);
      this.houses.push({ x, w, h, roof: r.pick(roofs), wall: r.pick(walls), chimney: r.chance(0.5) });
      x += w + r.int(2, 7);
    }
    this.trees = [];
    for (let i = 0; i < W / 9; i++) { const x = r.int(0, W); this.trees.push({ x, y: this.hills[1][Math.min(W - 1, x)] + 1, s: r.int(4, 8), pine: r.chance(0.6) }); }
    this.trees.sort((a, b) => a.y - b.y);
    this.stars = Array.from({ length: Math.floor(W * H / 500) }, () => ({ x: r.int(0, W), y: r.int(0, Math.floor(H * 0.5)), p: r.range(0, 6) }));
    this.clouds = Array.from({ length: 6 }, (_, i) => ({ x: r.int(0, W), y: r.int(Math.floor(H * 0.06), Math.floor(H * 0.3)), w: r.int(18, 40), sp: r.range(1.5, 4) * (i % 2 ? 1 : 0.7) }));
  }

  draw(ctx: CanvasRenderingContext2D, sw: number, sh: number, dt: number) {
    const W = Math.ceil(sw / PX), H = Math.ceil(sh / PX);
    if (W !== this.W || H !== this.H) this.layout(W, H);
    this.t += dt;
    const c = this.c, t = this.t;
    const phase = (t / DAY) % 1;                       // 0 = noon, 0.5 = midnight
    const season = this.personal ? this.personal.season : Math.floor(t / DAY + 0.5) % 4;      // changes at midnight (or fixed to your farm's season)
    const dark = (1 - Math.cos(phase * Math.PI * 2)) / 2;
    const night = Math.max(0, (dark - 0.55) / 0.45);
    const sunset = Math.max(0, 1 - Math.abs(phase - 0.25) / 0.1) + Math.max(0, 1 - Math.abs(phase - 0.75) / 0.1);
    const tint = (col: RGB) => mix(mix(col, hex('#ff9a6a'), sunset * 0.18), NIGHT_TINT, dark * 0.78);
    const R = (x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(Math.floor(x), Math.floor(y), w, h); };

    // ---------- Sky ----------
    let top = mix(SKY.dayTop, SKY.setTop, Math.min(1, sunset)), bot = mix(SKY.dayBot, SKY.setBot, Math.min(1, sunset));
    top = mix(top, SKY.nightTop, night); bot = mix(bot, SKY.nightBot, night);
    if (sunset < 0.2) { top = mix(top, SKY.nightTop, dark * 0.6); bot = mix(bot, SKY.nightBot, dark * 0.5); }
    const g = c.createLinearGradient(0, 0, 0, H * 0.7); g.addColorStop(0, css(top)); g.addColorStop(1, css(bot));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // stars
    if (night > 0) for (const s of this.stars) { const tw = 0.5 + Math.sin(t * 2 + s.p * 3) * 0.5; R(s.x, s.y, 1, 1, `rgba(255,255,235,${night * (0.4 + tw * 0.6)})`); }
    if (night > 0.6 && !this.streak && Math.random() < dt * 0.15) this.streak = { x: Math.random() * W * 0.8 + W * 0.1, y: Math.random() * H * 0.2, t: 0 };
    if (this.streak) {
      const s = this.streak; s.t += dt;
      for (let i = 0; i < 10; i++) R(s.x + s.t * 90 - i * 2, s.y + s.t * 45 - i, 1, 1, `rgba(255,250,200,${(1 - i / 10) * (1 - s.t)})`);
      if (s.t > 1) this.streak = null;
    }
    // sun & moon
    const horizon = H * 0.62;
    const body = (p: number, rad: number, col: string, glow: string) => {
      const pp = ((p + 0.5) % 1) - 0.5; // -0.5..0.5, 0 = highest
      if (Math.abs(pp) > 0.3) return;
      const x = W * (0.5 + pp * 1.9), y = horizon - Math.cos(pp * Math.PI * 1.7) * H * 0.5;
      const gr = c.createRadialGradient(x, y, 0, x, y, rad * 4); gr.addColorStop(0, glow); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr; c.fillRect(x - rad * 4, y - rad * 4, rad * 8, rad * 8);
      c.fillStyle = col; c.beginPath(); c.arc(Math.floor(x), Math.floor(y), rad, 0, Math.PI * 2); c.fill();
      return { x, y };
    };
    const sun = body(phase, 6, sunset > 0.3 ? '#ffb060' : '#fff4c0', 'rgba(255,220,140,0.45)');
    const moon = body(phase + 0.5, 4, '#f4f0dc', 'rgba(220,230,255,0.25)');
    if (moon) { c.fillStyle = css(top); c.beginPath(); c.arc(Math.floor(moon.x) + 2, Math.floor(moon.y) - 1, 3, 0, Math.PI * 2); c.fill(); }
    // clouds
    const cloudCol = mix(mix(hex('#ffffff'), hex('#ffb0a0'), sunset * 0.8), hex('#2a3060'), night * 0.85);
    for (const cl of this.clouds) {
      cl.x += cl.sp * dt; if (cl.x > W + 40) cl.x = -cl.w - 10;
      for (let i = 0; i < 4; i++) { const cx = cl.x + i * cl.w / 4, rr = (i === 1 || i === 2 ? 5 : 3.5) * cl.w / 30; c.fillStyle = css(cloudCol, 0.92); c.beginPath(); c.arc(Math.floor(cx), Math.floor(cl.y - (i === 1 || i === 2 ? 2 : 0)), rr, 0, Math.PI * 2); c.fill(); }
      R(cl.x - 2, cl.y, cl.w + 2, 3, css(cloudCol, 0.92));
    }
    // birds (daytime)
    if (dark < 0.4) {
      if (this.birds.length < 5 && Math.random() < dt * 0.3) this.birds.push({ x: -5, y: H * (0.1 + Math.random() * 0.25), sp: 10 + Math.random() * 8, ph: Math.random() * 6 });
      for (const b of this.birds) { b.x += b.sp * dt; const f = Math.floor(t * 6 + b.ph) % 2; R(b.x, b.y, 1, 1, '#2a2a3a'); R(b.x - 1, b.y - f, 1, 1, '#2a2a3a'); R(b.x + 1, b.y - f, 1, 1, '#2a2a3a'); }
      this.birds = this.birds.filter((b) => b.x < W + 5);
    }

    // ---------- Far mountains & hills ----------
    const mtn = tint(season === 3 ? hex('#8a98b0') : hex('#7a8aa8'));
    for (let x = 0; x < W; x++) { const y = this.hills[0][x]; R(x, y, 1, H - y, css(mtn)); if (season === 3 || y < H * 0.39) R(x, y, 1, 2, css(tint(hex('#f0f4f8')))); }
    // mine lantern glow on the mountain at night
    if (dark > 0.5) { const mx = Math.floor(W * 0.78), my = this.hills[0][mx] + 3; R(mx, my, 2, 2, `rgba(255,200,120,${dark})`); }
    const hill = tint(mix(GRASS_DARK[season], hex('#2a5a3a'), 0.35));
    for (let x = 0; x < W; x++) { const y = this.hills[1][x]; R(x, y, 1, H - y, css(hill)); }
    for (const tr of this.trees) {
      const col = tint(tr.pine ? (season === 3 ? hex('#3a5a4a') : hex('#1e5a3a')) : mix(LEAF[season], hex('#203020'), 0.25));
      if (tr.pine) for (let i = 0; i < tr.s; i++) R(tr.x - i / 2, tr.y - tr.s + i, Math.max(1, i), 1, css(col));
      else { c.fillStyle = css(col); c.beginPath(); c.arc(tr.x, tr.y - tr.s / 2, tr.s / 2, 0, Math.PI * 2); c.fill(); }
    }

    // ---------- Town ----------
    const ground = Math.floor(H * 0.64);
    for (const hs of this.houses) {
      const wall = css(tint(hex(hs.wall))), roof = css(tint(hex(hs.roof)));
      R(hs.x, ground - hs.h, hs.w, hs.h, wall);
      for (let i = 0; i < 5; i++) R(hs.x - 1 + i, ground - hs.h - 5 + i, hs.w + 2 - i * 2, 1, roof);
      R(hs.x - 1, ground - hs.h - 1, hs.w + 2, 1, roof);
      if (hs.chimney) {
        R(hs.x + hs.w - 4, ground - hs.h - 6, 2, 4, css(tint(hex('#8a6a5a'))));
        if (Math.random() < dt * 1.5) this.parts.push({ x: hs.x + hs.w - 3, y: ground - hs.h - 7, vx: 1.5, vy: -3, life: 4, max: 4, kind: 'smoke' });
      }
      const lit = dark > 0.45;
      for (let wx = hs.x + 2; wx < hs.x + hs.w - 2; wx += 4) R(wx, ground - hs.h + 3, 2, 2, lit ? `rgba(255,216,112,${0.6 + dark * 0.4})` : css(tint(hex('#9ad0f0'))));
      R(hs.x + Math.floor(hs.w / 2) - 1, ground - 4, 2, 4, css(tint(hex('#6a4a2a'))));
    }
    // ---------- Railway & train ----------
    const rail = ground + 2;
    R(0, ground, W, 4, css(tint(hex('#8a8078'))));
    for (let x = 0; x < W; x += 3) R(x, rail, 2, 1, css(tint(hex('#6a4a2a'))));
    R(0, rail - 1, W, 1, css(tint(hex('#b0b4b8'))));
    this.train.next -= dt;
    if (this.train.next <= 0 && this.train.x < -900) { this.train.x = -70; this.onTrain?.(); }
    if (this.train.x > -900) {
      this.train.x += 26 * dt;
      const tx = this.train.x;
      for (let k = 0; k < 4; k++) {
        const bx = tx - k * 17;
        R(bx, rail - 9, 15, 8, css(tint(hex(k === 0 ? '#c04a3a' : '#3a6a5a'))));
        R(bx, rail - 9, 15, 1, css(tint(hex('#f0f0f0'))));
        for (let w = 0; w < 3; w++) R(bx + 2 + w * 4, rail - 7, 2, 2, dark > 0.45 ? '#ffd870' : css(tint(hex('#9ad0f0'))));
        R(bx + 2, rail - 1, 2, 1, '#1a1a1a'); R(bx + 11, rail - 1, 2, 1, '#1a1a1a');
      }
      R(tx + 15, rail - 7, 3, 6, css(tint(hex('#c04a3a')))); R(tx + 14, rail - 12, 2, 4, '#2a2a2a');
      if (Math.random() < dt * 8) this.parts.push({ x: tx + 15, y: rail - 13, vx: -6, vy: -6, life: 2, max: 2, kind: 'steam' });
      if (tx > W + 80) { this.train.x = -999; this.train.next = 18 + Math.random() * 10; }
    }

    // ---------- Meadow, farm and sea ----------
    const grassTop = ground + 4;
    const gg = c.createLinearGradient(0, grassTop, 0, H);
    gg.addColorStop(0, css(tint(GRASS[season]))); gg.addColorStop(1, css(tint(GRASS_DARK[season])));
    c.fillStyle = gg; c.fillRect(0, grassTop, W, H - grassTop);
    const seaX = Math.floor(W * 0.64);
    // beach + sea with a gentle diagonal shoreline
    for (let y = grassTop; y < H; y++) {
      const sx = seaX + Math.floor((y - grassTop) * -0.35) + Math.round(Math.sin(y * 0.4 + t) * 0.5);
      R(sx - 4, y, 5, 1, css(tint(hex('#f0dca0'))));
      R(sx + 1, y, W - sx, 1, css(tint(hex(y - grassTop < 3 ? '#5fb2dc' : '#3d7fd6'))));
    }
    for (let i = 0; i < 26; i++) {
      const y = grassTop + 3 + ((i * 7) % (H - grassTop - 3)), x = seaX + 4 + ((i * 37 + Math.floor(t * 6)) % Math.max(1, W - seaX - 8));
      if (x > seaX + Math.floor((y - grassTop) * -0.35) + 3) R(x, y, 3, 1, css(tint(hex('#8ac6f4')), 0.8));
    }
    // sun / moon reflection
    const ref = sun || moon;
    if (ref && ref.x > seaX) for (let y = grassTop + 2; y < H; y += 2) { const w = 1 + ((y + Math.floor(t * 8)) % 3); R(ref.x - w / 2 + Math.sin(y + t * 3) * 1.5, y, w, 1, sun ? 'rgba(255,230,160,0.55)' : 'rgba(230,240,255,0.4)'); }
    // lighthouse on the far headland
    const lx = W - 10, ly = grassTop + 2;
    R(lx - 4, ly + 4, 9, 3, css(tint(hex('#6a6a70'))));
    for (let i = 0; i < 12; i++) R(lx - 2 + Math.floor(i / 8), ly + 4 - i, 4 - Math.floor(i / 6), 1, css(tint(hex(i % 4 < 2 ? '#f4f4f0' : '#c04a3a'))));
    R(lx - 2, ly - 10, 4, 3, dark > 0.4 ? '#fff0a0' : css(tint(hex('#9ad0f0'))));
    if (dark > 0.45) {
      const a = t * 1.3; const len = W * 0.5;
      c.fillStyle = `rgba(255,240,170,${0.16 * dark})`; c.beginPath(); c.moveTo(lx, ly - 9);
      c.lineTo(lx + Math.cos(a) * len, ly - 9 + Math.sin(a) * 8 - 6); c.lineTo(lx + Math.cos(a + 0.12) * len, ly - 9 + Math.sin(a + 0.12) * 8 + 6); c.fill();
    }
    // dock & bobbing sailboat
    const dockY = grassTop + Math.floor((H - grassTop) * 0.45);
    const dockX = seaX + Math.floor((dockY - grassTop) * -0.35);
    R(dockX, dockY, 22, 2, css(tint(hex('#a8794a'))));
    for (let i = 0; i < 4; i++) R(dockX + 2 + i * 6, dockY + 2, 1, 3, css(tint(hex('#6a4a2a'))));
    const bob = Math.sin(t * 1.6) * 1.2;
    const bx = dockX + 30, by = dockY + 4 + bob;
    R(bx, by, 14, 3, css(tint(hex('#8a5a30')))); R(bx + 1, by + 3, 12, 1, css(tint(hex('#6a4020'))));
    R(bx + 6, by - 14, 1, 14, css(tint(hex('#6a4a2a'))));
    for (let i = 0; i < 12; i++) R(bx + 7, by - 13 + i, Math.floor(i * 0.55), 1, css(tint(hex('#f8f4ec'))));
    // farm fields
    const fx0 = 4, fy0 = grassTop + 6, rows = Math.max(3, Math.floor((H - fy0 - 6) / 5));
    for (let rI = 0; rI < rows; rI++) {
      const y = fy0 + rI * 5, len = Math.floor(W * 0.3) - rI * 3;
      R(fx0 + rI * 2, y, len, 3, css(tint(hex('#7a4f2c'))));
      if (season === 3) { R(fx0 + rI * 2, y, len, 1, css(tint(hex('#eef4f8')))); continue; }
      for (let x = fx0 + rI * 2 + 2; x < fx0 + rI * 2 + len - 1; x += 4) {
        const sway = Math.round(Math.sin(t * 2 + x * 0.3 + rI) * 0.6);
        R(x + sway, y - 2, 1, 3, css(tint(CROP[season])));
        R(x - 1 + sway, y - 1, 3, 1, css(tint(CROP[season])));
        if ((x + rI) % 3 === 0) R(x + sway, y - 3, 1, 1, css(tint(CROP_FRUIT[season])));
      }
    }
    // path, fence and walker
    const pathY = H - 9;
    R(0, pathY, seaX - 10, 4, css(tint(hex(season === 3 ? '#d8d0c8' : '#c9a26b'))));
    for (let x = 2; x < seaX - 14; x += 6) { R(x, pathY - 5, 1, 5, css(tint(hex('#a07a4a')))); }
    R(0, pathY - 4, seaX - 14, 1, css(tint(hex('#b08a5a')))); R(0, pathY - 2, seaX - 14, 1, css(tint(hex('#b08a5a'))));
    this.walker.x += 7 * dt;
    if (this.walker.x > seaX + 4) this.walker.x = -30;
    // the farmer and dog are drawn with the game's own sprites at scene scale
    const wx = this.walker.x, wy = pathY + 3;
    const sp = this.sprite.getContext('2d')!;
    sp.clearRect(0, 0, 48, 28);
    drawAnimal(sp, 'dog', 12, 27, 2, Math.floor(t * 8) % 2, false);
    drawChar(sp, this.farmer, 34, 27, 2, Math.floor(t * 6) % 4);
    if (dark > 0.05) { sp.globalCompositeOperation = 'source-atop'; sp.fillStyle = css(NIGHT_TINT, dark * 0.7); sp.fillRect(0, 0, 48, 28); sp.globalCompositeOperation = 'source-over'; }
    c.imageSmoothingEnabled = false;
    c.drawImage(this.sprite, Math.floor(wx) - 17, wy - 14, 24, 14);
    // your farm's seasonal decorations along the path (personalised title screen)
    if (this.personal) for (let i = 0; i < 4; i++) {
      const dx = 8 + i * Math.floor((seaX - 30) / 4), dy = pathY - 6;
      if (season === 0) { R(dx, dy - 4, 1, 5, '#6a8a3a'); R(dx + 4, dy - 4, 1, 5, '#6a8a3a'); R(dx, dy - 5, 5, 1, '#ff9ad0'); R(dx + 2, dy - 6, 1, 1, '#ffd23a'); }
      else if (season === 1) { R(dx + 2, dy - 6, 1, 7, '#4a3a2a'); R(dx + 1, dy - 6, 3, 3, dark > 0.4 ? '#ffd080' : '#ff6a4a'); }
      else if (season === 2) { R(dx, dy - 2, 4, 3, '#f08a2a'); R(dx + 1, dy - 3, 1, 1, '#5a7a2a'); if (dark > 0.4) R(dx + 1, dy - 1, 2, 1, '#ffe06a'); }
      else { R(dx, dy - 3, 4, 4, '#f8f8ff'); R(dx + 1, dy - 5, 2, 2, '#ffffff'); R(dx + 1, dy - 4, 1, 1, '#1a1a1a'); }
    }
    // flowers along the bottom
    if (season < 2) for (let x = 3; x < seaX - 10; x += 7) R(x + ((x * 13) % 3), H - 3, 1, 1, ['#ff8ab0', '#ffe060', '#ffffff'][x % 3]);

    // ---------- Particles: smoke, steam, and seasonal ----------
    const spawn = (kind: string, n: number) => { if (Math.random() < dt * n) this.parts.push({ x: Math.random() * W * 1.2 - W * 0.1, y: -2, vx: 0, vy: 0, life: 20, max: 20, kind }); };
    if (season === 0) spawn('petal', 6);
    if (season === 2) spawn('leaf', 6);
    if (season === 3) spawn('snow', 24);
    if (season === 1 && dark > 0.4 && Math.random() < dt * 4) this.parts.push({ x: Math.random() * W * 0.62, y: grassTop + Math.random() * (H - grassTop), vx: 0, vy: 0, life: 4, max: 4, kind: 'firefly' });
    for (const p of this.parts) {
      p.life -= dt;
      const a = Math.min(1, p.life / p.max * 2);
      switch (p.kind) {
        case 'smoke': case 'steam': p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.99; { const sz = p.kind === 'steam' ? 3 - p.life : 2; R(p.x, p.y, Math.max(1, sz), Math.max(1, sz), `rgba(${dark > 0.5 ? '120,120,150' : '235,235,240'},${a * 0.6})`); } break;
        case 'petal': p.x += (6 + Math.sin(t + p.y * 0.1) * 6) * dt; p.y += 7 * dt; R(p.x, p.y, 1, 1, `rgba(255,170,200,${a})`); break;
        case 'leaf': p.x += (8 + Math.sin(t * 2 + p.y * 0.2) * 10) * dt; p.y += 9 * dt; R(p.x, p.y, 2, 1, ['#e0702a', '#c8401e', '#f0b040'][Math.floor(p.max * 10) % 3]); break;
        case 'snow': p.x += Math.sin(t + p.y * 0.05) * 3 * dt; p.y += 10 * dt; R(p.x, p.y, 1, 1, `rgba(255,255,255,${a})`); break;
        case 'firefly': p.x += Math.sin(t * 3 + p.y) * 4 * dt; p.y += Math.cos(t * 2 + p.x) * 3 * dt; R(p.x, p.y, 1, 1, `rgba(220,255,120,${Math.sin(p.life * 3) * 0.5 + 0.5})`); break;
      }
      if (p.y > H + 4) p.life = 0;
    }
    this.parts = this.parts.filter((p) => p.life > 0);

    // ---------- Present ----------
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.buf, 0, 0, W * PX, H * PX);
  }

  get season() { return this.personal ? this.personal.season : Math.floor(this.t / DAY + 0.5) % 4; }
}

// Presentation: scripted cutscenes (camera pans, characters walking in groups, a skip button for every scene)
// and photo mode.
import type { Game } from './game';
import { addToScrapbook } from './present3';
import { findPath } from './entities';
import { TS } from '../render/renderer';
import { NPC_BY_ID } from '../data/npcs';
import * as ST from './stories';
import * as AC from './access';

type P = { x: number; y: number };
export type Step =
  | { cam: P | null }                                   // pan the camera to a tile (null: back to the player)
  | { walk: string; to: P; wait?: boolean }             // 'player' or a villager id walks along a path
  | { group: { id: string; to: P }[] }                  // several walk at once; the scene waits for all
  | { place: string; at: P; dir?: number }              // put someone somewhere instantly
  | { say: [string, string][]; choices?: { label: string; reply: [string, string]; pts: Record<string, number> }[] }
  | { wait: number }
  | { emote: string; type: string }
  | { face: string; dir: number }
  | { fn: (g: Game) => void };

interface Walker { id: string; path: P[]; }
export interface Scene { steps: Step[]; i: number; t: number; walkers: Walker[]; busy: boolean; onDone?: () => void; }

export function startScene(g: Game, steps: Step[], onDone?: () => void) {
  g.scene = { steps, i: 0, t: 0, walkers: [], busy: false, onDone };
  showSkip(g, true);
}

function ent(g: Game, id: string) { return id === 'player' ? null : g.npcs.find((n) => n.def.id === id) || null; }
function tileOf(g: Game, id: string): P {
  if (id === 'player') return g.ptile();
  const n = ent(g, id)!; return { x: Math.floor(n.x / TS), y: Math.floor((n.y - 2) / TS) };
}
function setPos(g: Game, id: string, at: P) {
  if (id === 'player') { g.player.x = at.x * TS + 8; g.player.y = at.y * TS + 14; return; }
  const n = ent(g, id); if (n) { n.place(g.map.id, at.x, at.y); n.freeze = 999; }
}
function beginWalk(g: Game, id: string, to: P) {
  const from = tileOf(g, id);
  const path = findPath(g.map, from.x, from.y, to.x, to.y, 6000);
  if (!path) { setPos(g, id, to); return; }
  const n = ent(g, id); if (n) { n.freeze = 999; n.path = []; }
  g.scene!.walkers.push({ id, path });
}

/** Advance the scene. Returns true while a scene is running (the rest of the game waits). */
export function updateScene(g: Game, dt: number): boolean {
  const sc = g.scene; if (!sc) return false;
  // move walkers
  for (const w of sc.walkers) {
    if (!w.path.length) continue;
    const nx = w.path[0].x * TS + 8, ny = w.path[0].y * TS + 14;
    const o = w.id === 'player' ? g.player : ent(g, w.id);
    if (!o) { w.path = []; continue; }
    const dx = nx - o.x, dy = ny - o.y, d = Math.hypot(dx, dy), sp = 52 * dt;
    if (d <= sp) { o.x = nx; o.y = ny; w.path.shift(); }
    else { o.x += (dx / d) * sp; o.y += (dy / d) * sp; o.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; }
    o.anim += dt * 7; o.frame = Math.floor(o.anim) % 4;
    if (!w.path.length) o.frame = 0;
  }
  sc.walkers = sc.walkers.filter((w) => w.path.length);
  if (sc.busy) return true;
  if (sc.i >= sc.steps.length) { if (!sc.walkers.length) endScene(g); return true; }
  const st = sc.steps[sc.i] as any;
  if ('wait' in st && typeof st.wait === 'number' && !('walk' in st)) { sc.t += dt; if (sc.t < st.wait) return true; sc.t = 0; sc.i++; return true; }
  if ('cam' in st) { g.camFocus = st.cam ? { x: st.cam.x * TS + 8, y: st.cam.y * TS + 8 } : null; sc.i++; return true; }
  if ('walk' in st) { if (sc.t === 0) beginWalk(g, st.walk, st.to); sc.t = 1; if (st.wait !== false && sc.walkers.some((w) => w.id === st.walk)) return true; sc.t = 0; sc.i++; return true; }
  if ('group' in st) { if (sc.t === 0) for (const m of st.group) beginWalk(g, m.id, m.to); sc.t = 1; if (sc.walkers.length) return true; sc.t = 0; sc.i++; return true; }
  if ('place' in st) { setPos(g, st.place, st.at); const n = ent(g, st.place); if (n && st.dir !== undefined) n.dir = st.dir; sc.i++; return true; }
  if ('emote' in st) { const n = ent(g, st.emote); if (n) n.emote = { type: st.type, t: 3 }; sc.i++; return true; }
  if ('face' in st) { if (st.face === 'player') g.player.dir = st.dir; else { const n = ent(g, st.face); if (n) n.dir = st.dir; } sc.i++; return true; }
  if ('fn' in st) { st.fn(g); sc.i++; return true; }
  if ('say' in st) { sc.busy = true; ST.runScene(g, st.say, st.choices, () => { if (g.scene === sc) { sc.busy = false; sc.i++; } }, true); return true; }
  sc.i++;
  return true;
}

function endScene(g: Game) {
  const sc = g.scene; if (!sc) return;
  g.scene = null; g.camFocus = null; showSkip(g, false);
  for (const n of g.npcs) if (n.freeze > 100) { n.freeze = 0; n.targetKey = ''; }
  sc.onDone?.();
}

/** Skip whatever scene is playing: everyone jumps to where they were going, and any effects still happen. */
export function skipScene(g: Game) {
  if (g.sceneSkip) { const f = g.sceneSkip; g.sceneSkip = null; f(); }
  const sc = g.scene;
  if (sc) {
    for (const w of sc.walkers) if (w.path.length) setPos(g, w.id, w.path[w.path.length - 1]);
    sc.walkers = [];
    for (let i = sc.i; i < sc.steps.length; i++) {
      const st = sc.steps[i] as any;
      if ('walk' in st) setPos(g, st.walk, st.to);
      else if ('group' in st) for (const m of st.group) setPos(g, m.id, m.to);
      else if ('place' in st) setPos(g, st.place, st.at);
      else if ('fn' in st) st.fn(g);
    }
    sc.i = sc.steps.length; sc.busy = false;
    endScene(g);
  }
  if (g.cutscene) { g.train = null; g.cutscene.stage = 3; g.hidePlayer = false; g.introDialog(); }
  showSkip(g, !!g.cutscene);
}

let skipEl: HTMLButtonElement | null = null;
export function showSkip(g: Game, on: boolean) {
  if (!skipEl) {
    skipEl = document.createElement('button'); skipEl.id = 'skipbtn'; skipEl.className = 'btn'; skipEl.textContent = 'Skip scene ⏭';
    skipEl.onclick = (e) => { e.stopPropagation(); skipScene(g); };
    document.getElementById('ui')!.appendChild(skipEl);
  }
  skipEl.classList.toggle('hidden', !on);
}
export function refreshSkip(g: Game) { showSkip(g, !!(g.scene || g.sceneSkip || (g.cutscene && g.cutscene.stage < 3))); }

// ======================= READY-MADE SCENES =======================
/** The wedding: guests stroll into the square, the camera pans to the couple, the Mayor speaks. */
export function weddingScene(g: Game) {
  const s = g.s, spouse = s.spouse!, def = NPC_BY_ID[spouse];
  g.transitioning = true; g.ui.fade(true);
  setTimeout(() => {
    g.enterMap('town', 40, 37, 3);
    g.ui.fade(false); g.transitioning = false;
    const guests = g.npcs.filter((n) => !n.def.id.startsWith('child_') && n.def.id !== spouse && n.def.id !== 'bramble' && n.map !== 'away').slice(0, 14);
    const steps: Step[] = [{ place: 'bramble', at: { x: 40, y: 27 }, dir: 0 }, { place: spouse, at: { x: 38, y: 24 }, dir: 0 }];
    guests.forEach((n, i) => steps.push({ place: n.def.id, at: { x: 31 + (i % 7) * 3, y: i < 7 ? 22 : 36 } }));
    steps.push({ cam: { x: 40, y: 28 } }, { wait: 0.6 });
    steps.push({ group: guests.map((n, i) => { const a = (i / guests.length) * Math.PI * 2; return { id: n.def.id, to: { x: Math.round(40 + Math.cos(a) * 5), y: Math.round(29 + Math.sin(a) * 3) } }; }) });
    steps.push({ group: [{ id: spouse, to: { x: 41, y: 29 } }, { id: 'player', to: { x: 39, y: 29 } }] });
    steps.push({ face: spouse, dir: 1 }, { face: 'player', dir: 2 }, { fn: (gg) => { gg.fireworksT = 3; for (const n of guests) n.emote = { type: Math.random() < 0.5 ? 'heart' : 'note', t: 5 }; } });
    steps.push({ say: [
      ['bramble', 'Friends, neighbours, geese who may be listening! We gather in this square to celebrate the marriage of {player} and ' + def.name + '.'],
      ['bramble', "I have prepared a short speech. *forty minutes later* ...and THAT is why the fountain doesn't work on Tuesdays. Anyway!"],
      [spouse, "[blush] {player}... I never thought I'd find someone who makes this town feel even more like home. I'm yours. Always."],
      ['bramble', '[happy] By the power vested in me by the Driftwood Hollow Council, of which I am also the only member... you may now kiss!'],
    ] });
    steps.push({ fn: (gg) => { gg.fireworksT = 12; gg.ui.toast(`💍 Married to ${def.name}! They've moved into the farmhouse.`); } }, { cam: null });
    startScene(g, steps);
  }, 400);
}
const RIBBON: Record<string, { map: string; at: P; who: P; lines: [string, string][] }> = {
  bandstand: { map: 'town', at: { x: 45, y: 35 }, who: { x: 44, y: 36 }, lines: [['bramble', '[happy] Ladies and gentlemen, the Driftwood Hollow Bandstand! Built by all of us, mostly {player}.'], ['desmond', "[happy] And I'll be playing here every Sunday evening! Bring your dancing shoes. Or any shoes."]] },
  library: { map: 'town', at: { x: 50, y: 55 }, who: { x: 49, y: 56 }, lines: [['bramble', '[happy] I declare the Driftwood Library OPEN! Please return your books. Looking at you, Ellis.'], ['hazel', '[happy] Story hour every Saturday at ten! The children have already voted on the first book. It is about a goose.']] },
  pier: { map: 'beach', at: { x: 18, y: 24 }, who: { x: 19, y: 23 }, lines: [['bramble', '[happy] The Old Pier lives again! Fish from the end and you might catch something rare.'], ['goldie', "[happy] Finally! I'm fishing here every weekend. That's not a promise, it's a threat."]] },
};
/** A ribbon-cutting when you next visit a finished town project. */
export function maybeRibbon(g: Game) {
  const id = g.s.flags.ribbon; const r = id && RIBBON[id];
  if (!r || g.map.id !== r.map || g.scene) return;
  g.s.flags.ribbon = null;
  const extra = r.lines[1][0];
  startScene(g, [
    { place: 'bramble', at: { x: r.who.x, y: r.who.y + 3 } }, { place: extra, at: { x: r.who.x + 2, y: r.who.y + 3 } },
    { cam: r.at }, { group: [{ id: 'bramble', to: r.who }, { id: extra, to: { x: r.who.x + 2, y: r.who.y } }] },
    { emote: 'bramble', type: 'exclaim' }, { say: r.lines },
    { fn: (gg) => { gg.fireworksT = 5; gg.audio.sfx('solve'); gg.addPts('bramble', 100); } }, { wait: 1.2 }, { cam: null },
  ]);
}
/** The new (or old) mayor's victory speech the first time you enter town after the count. */
export function maybeVictory(g: Game) {
  const who = g.s.flags.victory;
  if (!who || g.map.id !== 'town' || g.scene) return;
  g.s.flags.victory = null;
  const other = who === 'bramble' ? 'marjorie' : 'bramble';
  startScene(g, [
    { place: who, at: { x: 40, y: 27 } }, { place: other, at: { x: 42, y: 27 } }, { cam: { x: 41, y: 27 } },
    { walk: who, to: { x: 43, y: 24 } },
    { say: who === 'bramble'
      ? [['bramble', '[happy] Re-elected! The people have spoken! The people said "fine, alright then"!'], ['marjorie', '[happy] Congratulations, dear. Next year, I\'m coming for that sash.']]
      : [['marjorie', '[happy] Thank you, Driftwood Hollow! My first act as Mayor: speeches are now limited to five minutes.'], ['bramble', "[sad] Five minutes?! I can't even clear my throat in five minutes!"]] },
    { fn: (gg) => { gg.fireworksT = 6; } }, { cam: null },
  ]);
}

// ======================= PHOTO MODE =======================
export const PHOTO_FILTERS: [string, string][] = [
  ['None', ''], ['Sepia', 'sepia(0.8) contrast(1.05)'], ['Vintage', 'sepia(0.35) saturate(0.8) contrast(0.92) brightness(1.06)'], ['Noir', 'grayscale(1) contrast(1.25)'],
  ['Warm', 'saturate(1.2) hue-rotate(-12deg) brightness(1.05)'], ['Cool', 'saturate(1.05) hue-rotate(14deg)'], ['Dreamy', 'saturate(1.35) brightness(1.1) blur(0.6px)'],
];
let photoBar: HTMLElement | null = null;
export function togglePhoto(g: Game) {
  if (g.photo) return exitPhoto(g);
  if (g.ui.isBlocking() || g.scene) return;
  g.photo = { f: 0, x: g.player.x, y: g.player.y - 8 };
  document.getElementById('ui')!.classList.add('photo');
  photoBar = document.createElement('div'); photoBar.id = 'photobar'; photoBar.className = 'box';
  document.body.appendChild(photoBar);
  renderBar(g);
}
function renderBar(g: Game) {
  if (!photoBar || !g.photo) return;
  photoBar.innerHTML = `<b>📷 Photo mode</b> <small>WASD to look around · 1-7 filters · Enter to save · P or Esc to exit</small><div class="pf">${PHOTO_FILTERS.map(([n], i) => `<button class="btn${i === g.photo!.f ? ' active' : ''}" data-f="${i}">${i + 1} ${n}</button>`).join('')}<button class="btn" id="psave">📸 Save photo</button><button class="btn" id="pexit">Exit</button></div>`;
  photoBar.querySelectorAll<HTMLButtonElement>('[data-f]').forEach((b) => (b.onclick = () => { g.photo!.f = +b.dataset.f!; applyPhotoFilter(g); renderBar(g); }));
  (photoBar.querySelector('#psave') as HTMLElement).onclick = () => savePhoto(g);
  (photoBar.querySelector('#pexit') as HTMLElement).onclick = () => exitPhoto(g);
}
function applyPhotoFilter(g: Game) {
  AC.applyVision(g);
  const cv = document.getElementById('game') as HTMLCanvasElement;
  const f = PHOTO_FILTERS[g.photo?.f || 0][1];
  if (f) cv.style.filter = `${cv.style.filter || ''} ${f}`.trim();
}
export function exitPhoto(g: Game) {
  g.photo = null; g.camFocus = null;
  document.getElementById('ui')!.classList.remove('photo');
  photoBar?.remove(); photoBar = null;
  AC.applyVision(g);
}
export function savePhoto(g: Game) {
  const src = document.getElementById('game') as HTMLCanvasElement;
  const out = document.createElement('canvas'); out.width = src.width; out.height = src.height;
  const c = out.getContext('2d')!;
  c.filter = PHOTO_FILTERS[g.photo?.f || 0][1] || 'none';
  c.drawImage(src, 0, 0);
  c.filter = 'none'; c.font = 'bold 16px "Trebuchet MS", sans-serif'; c.fillStyle = 'rgba(255,255,255,0.85)'; c.textAlign = 'right';
  c.fillText(`${g.s.farm} · Driftwood Hollow · ${['Spring', 'Summer', 'Autumn', 'Winter'][g.s.season]} ${g.s.day}, Year ${g.s.year}`, out.width - 14, out.height - 14);
  g.s.tally.photos = (g.s.tally.photos || 0) + 1;
  void addToScrapbook(g, out).then(() => g.ui.toast('📔 Added to your scrapbook (Menu → Scrapbook).'));
  g.audio.sfx('pickup');
  try {
    const a = document.createElement('a'); a.href = out.toDataURL('image/png'); a.download = `driftwood-hollow-${g.s.season}-${g.s.day}-${Date.now() % 100000}.png`; a.click();
    g.ui.toast('📸 Photo saved to your downloads!');
  } catch { g.ui.toast("Couldn't save the photo here."); }
}
/** Per-frame photo mode input: look around and pick filters. */
export function updatePhoto(g: Game, dt: number) {
  const p = g.photo!, im = g.input;
  let mx = 0, my = 0;
  if (im.isDown('a', 'arrowleft')) mx -= 1; if (im.isDown('d', 'arrowright')) mx += 1;
  if (im.isDown('w', 'arrowup')) my -= 1; if (im.isDown('s', 'arrowdown')) my += 1;
  p.x = Math.max(0, Math.min(g.map.w * TS, p.x + mx * 140 * dt)); p.y = Math.max(0, Math.min(g.map.h * TS, p.y + my * 140 * dt));
  g.camFocus = { x: p.x, y: p.y };
  for (let i = 0; i < PHOTO_FILTERS.length; i++) if (im.wasPressed(String(i + 1))) { p.f = i; applyPhotoFilter(g); renderBar(g); }
  if (im.wasPressed('enter', ' ')) savePhoto(g);
  if (im.wasPressed('escape', 'p')) exitPhoto(g);
}

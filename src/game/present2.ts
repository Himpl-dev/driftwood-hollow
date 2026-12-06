// Presentation, part 2: animated close-up portraits for heart events (blinking, talking), optional spoken
// first lines (speech synthesis, or recorded clips from voice-pack mods), a readable font, screen-reader labels,
// one-handed controls, the cinema's replay theatre, and performance mode for old phones.
import type { Game } from './game';
import { NPC_BY_ID, NPCS } from '../data/npcs';
import { drawPortrait, mk, portraitURL } from '../render/art';
import type { Look, Expr } from '../render/art';
import { hearts } from './state';
import { getLang } from './i18n';
import { el, esc } from './ui';
import { findPath } from './entities';
import { installedMods } from './access';

// ======================= CLOSE-UPS =======================
let closeEl: HTMLElement | null = null;
/** A big animated portrait shown above the dialogue box. It blinks, and its mouth moves while text appears. */
export function showCloseup(g: Game, look: Look, key: string) {
  hideCloseup();
  const wrap = el('div', 'closeup');
  wrap.setAttribute('role', 'img'); wrap.setAttribute('aria-label', `Close-up of ${NPC_BY_ID[key]?.name || 'a villager'}`);
  const cv = mk(192, 192); wrap.appendChild(cv);
  document.getElementById('ui')!.appendChild(wrap);
  closeEl = wrap;
  const small = mk(32, 32), sc = small.getContext('2d')!, c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  const t0 = performance.now();
  const loop = (now: number) => {
    if (closeEl !== wrap) return;
    if (!g.ui.dialogOpen()) { hideCloseup(); return; }
    const t = (now - t0) / 1000;
    const expr = (g.ui.pageExpr?.[g.ui.page] || 'neutral') as Expr;
    sc.clearRect(0, 0, 32, 32); drawPortrait(sc, look, expr);
    const ky = look.kid ? 2 : 0;
    const blink = t % 3.4 > 3.25 && expr !== 'happy' && expr !== 'blush';
    if (blink) { sc.fillStyle = look.skin; sc.fillRect(10, 13 + ky, 4, 4); sc.fillRect(18, 13 + ky, 4, 4); sc.fillStyle = 'rgba(0,0,0,0.35)'; sc.fillRect(10, 15 + ky, 4, 1); sc.fillRect(18, 15 + ky, 4, 1); }
    const txt = g.ui.pages[g.ui.page] || '';
    const talking = g.ui.shown < txt.length;
    if (talking && Math.floor(t * 9) % 2 === 0) { sc.fillStyle = '#5a1a1a'; sc.fillRect(14, 20 + ky, 4, 2); sc.fillStyle = '#c86a6a'; sc.fillRect(15, 21 + ky, 2, 1); }
    c.fillStyle = '#e9cf9c'; c.fillRect(0, 0, 192, 192);
    const bob = Math.round(Math.sin(t * 1.6) * 2);
    c.drawImage(small, 0, 0, 32, 32, 0, 6 + bob, 192, 192);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
export function hideCloseup() { closeEl?.remove(); closeEl = null; }

// ======================= SPEECH =======================
let voices: SpeechSynthesisVoice[] = [];
function loadVoices() { try { voices = speechSynthesis.getVoices(); } catch { voices = []; } }
if (typeof speechSynthesis !== 'undefined') { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
const hash = (s: string) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
/** Mods can ship recorded lines: { "voices": { "pippa": "https://.../pippa.mp3" } }. */
export function modVoice(id: string): string | null { for (const m of installedMods()) if (m.voices?.[id]) return m.voices[id]; return null; }
export function speakFirst(g: Game, npcId: string, text: string) {
  if (!g.settings.speech) return;
  const clip = modVoice(npcId);
  if (clip) { try { const a = new Audio(clip); a.volume = g.settings.sfx; void a.play(); } catch {} return; }
  if (typeof speechSynthesis === 'undefined') return;
  const clean = text.replace(/\*[^*]*\*/g, '').replace(/^\[\w+\]\s*/, '').replace(/[A-Z]{3,}/g, (w) => w.toLowerCase()).slice(0, 220);
  if (!clean.trim()) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    const lang = getLang(), h = hash(npcId), def = NPC_BY_ID[npcId];
    const pool = voices.filter((v) => v.lang.toLowerCase().startsWith(lang));
    if (pool.length) u.voice = pool[h % pool.length];
    u.lang = lang === 'en' ? 'en-GB' : lang;
    u.pitch = def?.look.kid ? 1.5 + (h % 3) * 0.1 : 0.8 + (h % 7) * 0.08;
    u.rate = 0.95 + (h % 5) * 0.04; u.volume = Math.min(1, g.settings.sfx + 0.2);
    speechSynthesis.speak(u);
  } catch {}
}

// ======================= READABLE FONT & SCREEN READERS =======================
export function applyAccess(g: Game) {
  document.body.classList.toggle('readable', !!g.settings.readable);
  if (!document.getElementById('access4-style')) {
    const st = document.createElement('style'); st.id = 'access4-style';
    st.textContent = `body.readable #ui, body.readable #ui * { font-family: Verdana, Tahoma, "Atkinson Hyperlegible", sans-serif !important; letter-spacing: .04em; word-spacing: .14em; line-height: 1.5; }
      .closeup { position: fixed; left: 50%; bottom: 190px; transform: translateX(-50%); z-index: 30; pointer-events: none; }
      .closeup canvas { width: 192px; height: 192px; image-rendering: pixelated; border: 4px solid var(--border, #6a4a2a); border-radius: 12px; box-shadow: 0 6px 18px rgba(0,0,0,.35); }
      .herald h3 { margin: 0; font-family: Georgia, serif; letter-spacing: .1em; } .herald h4 { font-family: Georgia, serif; font-size: 17px; margin: 6px 0; } .herald p { margin: 4px 0; }
      .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
      body.perf canvas#game { image-rendering: pixelated; }`;
    document.head.appendChild(st);
  }
  setupAria();
}
let observed = false;
/** Gives every panel, slot and button a label a screen reader can announce, as the interface changes. */
export function setupAria() {
  if (observed) return; observed = true;
  const ui = document.getElementById('ui'); if (!ui) return;
  const live = el('div', 'sr-only'); live.id = 'sr-live'; live.setAttribute('aria-live', 'polite'); ui.appendChild(live);
  const label = (root: ParentNode) => {
    root.querySelectorAll?.('#panel, #dialog, #summary').forEach((p) => { p.setAttribute('role', 'dialog'); const h = p.querySelector('h2 span, h2'); if (h) p.setAttribute('aria-label', h.textContent || ''); });
    root.querySelectorAll?.('.close').forEach((c) => { c.setAttribute('role', 'button'); c.setAttribute('aria-label', 'Close'); (c as HTMLElement).tabIndex = 0; });
    root.querySelectorAll?.('.slot').forEach((s) => { const e = s as HTMLElement; e.setAttribute('role', 'button'); e.tabIndex = 0; const nm = e.title || e.querySelector('img')?.getAttribute('alt') || 'Empty slot'; const n = e.querySelector('.n')?.textContent; e.setAttribute('aria-label', n ? `${nm}, ${n}` : nm); });
    root.querySelectorAll?.('img:not([alt])').forEach((i) => i.setAttribute('alt', ''));
    root.querySelectorAll?.('canvas:not([aria-label])').forEach((c) => c.setAttribute('aria-hidden', 'true'));
  };
  label(document);
  document.getElementById('toasts')?.setAttribute('aria-live', 'polite');
  document.getElementById('hotbar')?.setAttribute('aria-label', 'Hotbar');
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) label(n.parentNode || (n as Element)); }).observe(ui, { childList: true, subtree: true });
}
export function announce(text: string) { const l = document.getElementById('sr-live'); if (l) l.textContent = text.replace(/<[^>]+>/g, ''); }

// ======================= ONE-HANDED CONTROLS =======================
/** Left hand only: every action within reach of WASD (hotbar on the mouse wheel). */
export const LEFT_HAND: Record<string, string> = { use: 'q', interact: 'e', gift: 'g', eat: 'f', bag: 'x', map: 'z', calendar: 'c', craft: 'v', journal: 't', friends: 'b', help: '`', photo: '5' };
/** Mouse only: clicking a tile out of reach walks you next to it. Returns true if it started a walk. */
export function clickToWalk(g: Game): boolean {
  if (g.settings.oneHand !== 'mouse') return false;
  const mt = g.ren.screenToTile(g.input.mouse.x, g.input.mouse.y), pt = g.ptile();
  if (Math.abs(mt.x - pt.x) <= 1 && Math.abs(mt.y - pt.y) <= 1) return false;
  const m = g.map;
  let goal = { x: mt.x, y: mt.y };
  if (m.solidAt(mt.x, mt.y)) { const n = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([dx, dy]) => ({ x: mt.x + dx, y: mt.y + dy })).filter((p) => !m.solidAt(p.x, p.y)).sort((a, b) => Math.hypot(a.x - pt.x, a.y - pt.y) - Math.hypot(b.x - pt.x, b.y - pt.y))[0]; if (!n) return true; goal = n; }
  const path = findPath(m, pt.x, pt.y, goal.x, goal.y, 4000);
  if (!path) return true;
  g.autoWalk = { path, t: 0, done: () => { const dx = mt.x - goal.x, dy = mt.y - goal.y; if (dx || dy) g.player.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; } };
  return true;
}

// ======================= REPLAY THEATRE =======================
export function openCinema(g: Game) {
  const s = g.s;
  const body = g.ui.openPanel('cinema', '🎬 The Hollow Picture House');
  body.appendChild(el('div', 'note', 'Rewatch any heart event you have seen, with close-ups. Tickets are 10g. Popcorn is imaginary.'));
  let any = false;
  for (const def of NPCS) {
    const r = s.rel[def.id]; if (!r?.events?.length || !def.events) continue;
    for (const k of [...r.events].sort((a, b) => a - b)) {
      const txt = def.events[k]; if (!txt) continue; any = true;
      const row = el('div', 'shoprow');
      row.innerHTML = `<img class="icon" src="${portraitURL(def.look, def.id)}" alt=""><div class="nm">${esc(def.name)}: ${k}-heart event<small>${esc(txt.replace(/\*[^*]*\*/g, '').slice(0, 70))}…</small></div>`;
      const b = el('button', 'btn', 'Watch (10g)') as HTMLButtonElement; b.disabled = s.gold < 10;
      b.onclick = () => replay(g, def.id, k);
      row.appendChild(b); body.appendChild(row);
    }
  }
  if (s.flags.genIntro || s.weddingAbs) body.appendChild(el('div', 'note', `<small>${s.weddingAbs ? '💍 Your wedding is remembered in the town photo album at the Mayor\'s house. ' : ''}${(s.gen || 1) > 1 ? `🌱 You are generation ${s.gen} of your family on this farm.` : ''}</small>`));
  if (!any) body.appendChild(el('div', 'note', 'Nothing to show yet. Heart events play as you become closer to villagers.'));
}
export function replay(g: Game, id: string, k: number) {
  const def = NPC_BY_ID[id], s = g.s; if (!def?.events?.[k]) return false;
  s.gold -= 10; g.ui.closePanel();
  g.audio.villagerTheme(id);
  g.ui.dialog(def.name, def.events[k], { portrait: portraitURL(def.look, id), hearts: hearts(s.rel[id].pts), sub: 'Now showing', closeup: true, onClose: () => { g.audio.clearOverride(); g.updateMusic(true); } });
  return true;
}

// ======================= PERFORMANCE MODE =======================
let fpsT = 0, fpsN = 0, warned = false;
/** Watches the frame rate for a few seconds and suggests performance mode on slow devices. */
export function watchFps(g: Game, dt: number) {
  if (g.settings.perf || warned) return;
  fpsT += dt; fpsN++;
  if (fpsT >= 8) { const fps = fpsN / fpsT; fpsT = 0; fpsN = 0; if (fps < 32) { warned = true; g.ui.toast(`Running at about ${Math.round(fps)} fps. Turn on Performance mode in Settings for smoother play.`); } }
}

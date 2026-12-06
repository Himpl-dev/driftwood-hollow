import { Game } from './game/game';
import { TitleScene } from './render/titleScene';
import { slotSummary } from './game/state';
import * as TECH3 from './game/tech3';

const cv = document.getElementById('game') as HTMLCanvasElement;
const game = new Game(cv);
(window as any).game = game; // handy for debugging in the console
const title = new TitleScene();
title.onTrain = () => game.audio.sfx('whistle');
(window as any).titleScene = title;
// seasonal title screen: show your own farmer, in your farm's season
try { const last = +(localStorage.getItem('driftwood_hollow_last_slot') || 1); const sm = slotSummary(last) || slotSummary(1) || slotSummary(2) || slotSummary(3); if (sm) title.personalise({ look: sm.look, season: sm.season, farm: sm.farm }); } catch {}
game.boot();

// Installable app (PWA): offline play from the home screen. Only for the normal hosted build,
// not the dev server (it would cache stale modules) or the single-file build (no separate files to cache).
if (import.meta.env.PROD && location.protocol.startsWith('http') && document.querySelector('script[src]') && 'serviceWorker' in navigator) {
  const link = document.createElement('link'); link.rel = 'manifest'; link.href = './manifest.webmanifest'; document.head.appendChild(link);
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); (window as any).__installPrompt = e; });

const SEASON_LABEL = ['🌸 Spring', '☀️ Summer', '🍂 Autumn', '❄️ Winter'];
let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    game.update(dt);
    if (game.playing) { const t0 = performance.now(); game.ren.draw(game, dt); TECH3.frameTime(game, performance.now() - t0, dt); }
    else {
      if (cv.width !== window.innerWidth || cv.height !== window.innerHeight) { cv.width = window.innerWidth; cv.height = window.innerHeight; }
      title.draw(cv.getContext('2d')!, cv.width, cv.height, dt);
      const lbl = document.getElementById('season-label');
      if (lbl) lbl.textContent = title.personal ? `${SEASON_LABEL[title.season]} at ${title.personal.farm}` : SEASON_LABEL[title.season];
    }
  } catch (e) {
    console.error(e);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

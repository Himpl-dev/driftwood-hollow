import { Game } from './game/game';
import { TitleScene } from './render/titleScene';

const cv = document.getElementById('game') as HTMLCanvasElement;
const game = new Game(cv);
(window as any).game = game; // handy for debugging in the console
const title = new TitleScene();
title.onTrain = () => game.audio.sfx('whistle');
(window as any).titleScene = title;
game.boot();

const SEASON_LABEL = ['🌸 Spring', '☀️ Summer', '🍂 Autumn', '❄️ Winter'];
let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    game.update(dt);
    if (game.playing) game.ren.draw(game, dt);
    else {
      if (cv.width !== window.innerWidth || cv.height !== window.innerHeight) { cv.width = window.innerWidth; cv.height = window.innerHeight; }
      title.draw(cv.getContext('2d')!, cv.width, cv.height, dt);
      const lbl = document.getElementById('season-label');
      if (lbl) lbl.textContent = SEASON_LABEL[title.season];
    }
  } catch (e) {
    console.error(e);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

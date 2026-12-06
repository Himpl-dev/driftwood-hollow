// Headless smoke test: boots the game in Chrome, visits every area, exercises core systems,
// and saves screenshots to tools/shots. Run with: node tools/smoke.mjs
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHROME = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && fs.existsSync(p));
const out = new URL('./shots/', import.meta.url);
fs.mkdirSync(out, { recursive: true });

const server = await createServer({ server: { port: 5199 }, logLevel: 'error' });
await server.listen();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: [...(process.env.CI ? ['--no-sandbox'] : []), '--autoplay-policy=no-user-gesture-required', '--window-size=1280,800'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (name) => { await page.screenshot({ path: fileURLToPath(new URL(name + '.png', out)) }); };
const run = (fn, ...args) => page.evaluate(fn, ...args);

await page.goto('http://localhost:5199/');
await page.evaluate(() => localStorage.clear());
await page.reload();
await wait(500);
await shot('00-title');
await page.click('#newg'); await wait(250); await page.click('[data-a="new"][data-n="1"]');
await wait(400);
await page.type('#pname', 'Robin');
await page.type('#fav', 'Cheese');
// try a few creator controls
await page.evaluate(() => document.querySelectorAll('.cr-right .swatch')[3].click());
await page.evaluate(() => document.querySelectorAll('.cr-right .swatch')[20].click());
await page.evaluate(() => [...document.querySelectorAll('.cr-right .btn')].find((b) => b.textContent === 'Dress')?.click());
await page.evaluate(() => [...document.querySelectorAll('.cr-right .btn')].find((b) => b.textContent === '▶')?.click());
await wait(700);
await shot('00b-creator');
await page.click('#start');
await wait(1500);
await shot('01-arrival');
await wait(4500);
await shot('02-intro-dialog');
// skip intro dialog
for (let i = 0; i < 200; i++) {
  const st = await run(() => ({ c: !!window.game.cutscene, d: window.game.ui.dialogOpen(), t: window.game.transitioning || !!window.game.s.flags.touring }));
  if (!st.c && !st.d && !st.t) break;
  if (st.d) await page.keyboard.press('Space');
  await wait(200);
}
console.log('intro + tour done:', await run(() => ({ intro: !window.game.s.flags.intro, seeds: window.game.count('turnip_seed'), map: window.game.map.id })));
// fetch Grandpa's tools from the cabin (decline the tutorial here; smoke-arrival.mjs covers it)
console.log('toolbox:', await run(() => {
  const g = window.game; g.enterMap('house', -1, -1, 3);
  const tb = g.map.objs.find((o) => o.kind === 'chest' && o.data?.id === 'toolbox');
  g.interactObj(tb); g.ui.dopts.choices[1].fn(); g.ui.dialogEl.classList.add('hidden');
  return g.s.inv.slice(0, 6).map((x) => x?.id);
}));
await wait(300);

const visit = async (id, x, y, name) => {
  await run((id, x, y) => { window.game.ui.closePanel(); window.game.enterMap(id, x, y, 0); }, id, x, y);
  await wait(400);
  await shot(name);
};
await visit('town', 40, 30, '03-town');
await visit('farm', 33, 12, '04-farm');
await visit('beach', 40, 22, '05-beach');
await visit('forest', 50, 14, '06-forest');
await visit('mountain', 39, 8, '07-mountain');
await visit('station', 17, 10, '08-station');
await visit('store', -1, -1, '09-store');
await visit('house', -1, -1, '10-house');
console.log('look:', await run(() => ({ look: window.game.s.look, fav: window.game.s.flags.fav })));
await run(() => window.game.ui.openWardrobe()); await wait(600); await shot('10b-mirror');
await run(() => window.game.ui.closePanel());

// farming: till, plant, water on the farm
const farmRes = await run(() => {
  const g = window.game; g.enterMap('farm', 33, 14, 0);
  const m = g.map; const log = [];
  // clear a patch
  for (let y = 15; y < 18; y++) for (let x = 30; x < 37; x++) { const o = m.objAt(x, y); if (o && o.kind !== 'building') m.remove(o); }
  g.player.x = 33 * 16 + 8; g.player.y = 14 * 16 + 14; g.player.dir = 0; g.mouseMode = false;
  g.computeTarget(); log.push('target ' + JSON.stringify(g.target));
  g.s.slot = 0; g.player.toolT = 0; g.useHeld(false); log.push('tile after hoe ' + m.get(33, 15));
  g.s.slot = 5; g.player.toolT = 0; g.useHeld(false); log.push('obj after plant ' + (m.objAt(33, 15)?.kind));
  g.s.slot = 1; g.player.toolT = 0; g.useHeld(false); log.push('watered ' + m.watered.has(m.i(33, 15)));
  return log;
});
console.log('farming:', farmRes);
await wait(300); await shot('11-farming');

// day cycle
await run(() => window.game.newDay(false));
await wait(1500);
await shot('12-summary');
console.log('summary state:', await run(() => ({ dlg: window.game.ui.dialogOpen() && window.game.ui.pages.join(' | ').slice(0, 120), panel: !window.game.ui.panelEl.classList.contains('hidden'), fish: !window.game.ui.fishEl.classList.contains('hidden'), playing: window.game.playing, sum: !window.game.ui.summaryEl.classList.contains('hidden'), trans: window.game.transitioning, fade: window.game.ui.fader.style.opacity })));
await page.keyboard.press('Space'); await wait(800);
console.log('after space:', await run(() => ({ sum: !window.game.ui.summaryEl.classList.contains('hidden'), trans: window.game.transitioning, fade: window.game.ui.fader.style.opacity })));
const afterDay = await run(() => { const g = window.game; const c = g.world.get('farm').objAt(33, 15); return { day: g.s.day, map: g.map.id, crop: c?.data, saved: !!localStorage.getItem('driftwood_hollow_save_v1') }; });
console.log('after day:', afterDay);

// mines
await run(() => { window.game.s.tools.pick = 2; window.game.enterMap('mine:1', -1, -1, 0); });
await wait(400); await shot('13-mine1');
await run(() => window.game.enterMap('mine:20', -1, -1, 0));
await wait(400); await shot('14-mine20');
const mineInfo = await run(() => { const m = window.game.map; return { rocks: m.meta.rocks, enemies: window.game.enemies.length, brazier: !!m.objs.find((o) => o.kind === 'brazier') }; });
console.log('mine20:', mineInfo);

// ocean & island & dive
await run(() => { window.game.s.boat = true; window.game.s.diveGear = true; window.game.enterMap('ocean', -1, -1, 0); });
await wait(400); await shot('15-ocean');
const isl = await run(() => { const g = window.game; const i = g.map.meta.islands[0]; g.enterMap('island:' + i.seed, -1, -1, 3); return { name: g.map.name, enemies: g.enemies.length, puzzle: !!g.map.meta.puzzle }; });
console.log('island:', isl);
await wait(400); await shot('16-island');
await run(() => { const g = window.game; g.diveReturn = { map: 'beach', x: 40, y: 30 }; g.oxygen = 60; g.enterMap('dive:b:12345', -1, -1, 0); });
await wait(400); await shot('17-dive');

// night + shooting star
await run(() => { const g = window.game; g.enterMap('farm', 33, 22, 0); g.s.time = 1290; g.spawnStar(); });
await wait(1800); await shot('18-night-star');
const star = await run(() => window.game.map.objs.some((o) => o.kind === 'star'));
console.log('star landed:', star, await run(() => { const g = window.game; return { streaks: g.streaks.length, dlg: g.ui.dialogOpen() && g.ui.pages.join('|').slice(0, 80), panel: g.ui.panelKind, trans: g.transitioning, auto: !!g.autoWalk, sum: !g.ui.summaryEl.classList.contains('hidden') }; }));

// NPC talk & shop UI
await run(() => { const g = window.game; g.s.time = 700; g.enterMap('store', -1, -1, 3); const n = g.npc('pippa'); g.talk(n); });
await wait(1200); await shot('19-talk');
await run(() => { const g = window.game; g.ui.dialogEl.classList.add('hidden'); g.ui.openShop('store'); });
await wait(300); await shot('20-shop');
await run(() => { const g = window.game; g.ui.closePanel(); g.ui.openJournal(); });
await wait(300); await shot('21-journal');
await run(() => { const g = window.game; g.ui.closePanel(); g.ui.openRelationships(); });
await wait(300); await shot('22-relationships');
await run(() => { const g = window.game; g.ui.closePanel(); g.ui.openInventory(); });
await wait(300); await shot('23-inventory');

// animals
await run(() => { const g = window.game; g.ui.closePanel(); g.s.coopLvl = 1; g.s.barnLvl = 1; g.s.animals.push({ id: 1, type: 'chicken', name: 'Nugget', home: 'coop', heart: 200, fed: false, pet: false, produce: 'egg', days: 0 }, { id: 2, type: 'cow', name: 'Moolinda', home: 'barn', heart: 200, fed: false, pet: false, produce: null, days: 0 }); g.world.invalidate('coop'); g.enterMap('coop', -1, -1, 3); });
await wait(400); await shot('24-coop');

// fishing minigame
await run(() => { const g = window.game; g.addItem('rod', 1, true); g.enterMap('beach', 41, 30, 2); g.s.slot = g.s.inv.findIndex((s) => s && s.id === 'rod'); g.startFishing(); g.fishing.phase = 'bite'; g.fishing.fish = 'sardine'; g.fishPress(); });
await wait(1000); await shot('25-fishing');

// walk around with keyboard for a bit to catch movement errors
await run(() => { const g = window.game; g.ui.fishShow(false); g.fishing = null; g.enterMap('town', 40, 30, 0); });
for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) { await page.keyboard.down(k); await wait(500); await page.keyboard.up(k); }
await shot('26-walk');

console.log('\nERRORS:', errors.length ? errors : 'none');
await browser.close();
await server.close();

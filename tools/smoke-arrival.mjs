// Headless test for the arrival: intro, Mayor's farm tour, toolbox, tutorial, town map,
// families, and close-up screenshots of characters and terrain.
// Run with: node tools/smoke-arrival.mjs   (screenshots -> tools/shots/a-*.png)
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHROME = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && fs.existsSync(p));
const out = new URL('./shots/', import.meta.url); fs.mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 5196 }, logLevel: 'error' }); await server.listen();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', ...(process.env.CI ? { args: ['--no-sandbox'] } : {}) });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 800 });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message + '\n' + e.stack));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push('console: ' + m.text()); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (n) => page.screenshot({ path: fileURLToPath(new URL('a-' + n + '.png', out)) });
const run = (fn, ...a) => page.evaluate(fn, ...a);

await page.goto('http://localhost:5196/'); await run(() => localStorage.clear()); await page.reload(); await wait(500);
await page.click('#newg'); await wait(250); await page.click('[data-a="new"][data-n="1"]'); await wait(300);
await run(() => { document.querySelectorAll('.cr-right .btn').forEach((b) => { if (b.textContent === 'Yes' && b.parentElement.previousSibling.textContent === 'Glasses') b.click(); }); });
await wait(300); await shot('creator');
await page.click('#start'); await wait(1200);
// wait for the train, then read the intro until the tour choice
for (let i = 0; i < 80; i++) { const d = await run(() => window.game.ui.dialogOpen() && !!window.game.ui.dopts.choices && window.game.ui.shown >= (window.game.ui.pages[window.game.ui.page] || '').length && window.game.ui.page === window.game.ui.pages.length - 1); if (d) break; if (await run(() => window.game.ui.dialogOpen())) await page.keyboard.press('Space'); await wait(200); }
await shot('intro-choice');
console.log('intro choices:', await run(() => window.game.ui.dopts.choices.map((c) => c.label)));
console.log('starting tools?', await run(() => window.game.has('hoe')));
await page.keyboard.press('Space'); // choose "show me the farm"
let stops = 0;
for (let i = 0; i < 200; i++) {
  const st = await run(() => ({ d: window.game.ui.dialogOpen(), sub: window.game.ui.dopts.sub, t: window.game.transitioning, touring: window.game.s.flags.touring }));
  if (!st.d && !st.t && !st.touring) break;
  if (st.sub && st.sub.startsWith('Farm tour') && !st.t) {
    const n = +st.sub.match(/(\d+)\//)[1];
    if (n > stops) { stops = n; await wait(150); await shot('tour-' + n); }
  }
  if (st.d) await page.keyboard.press('Space');
  await wait(150);
}
console.log('tour stops seen:', stops, '| seeds:', await run(() => window.game.count('turnip_seed')), '| marker:', await run(() => window.game.marker));
await run(() => { const u = window.game.ui; u.dialogEl.classList.add('hidden'); });

// toolbox + tutorial
const tb = await run(() => {
  const g = window.game; g.enterMap('house', -1, -1, 3);
  for (let i = 0; i < 3; i++) g.update(0.3);
  const marker = g.marker;
  const box = g.map.objs.find((o) => o.kind === 'chest' && o.data?.id === 'toolbox');
  g.interactObj(box); const choices = g.ui.dopts.choices.map((c) => c.label);
  g.ui.dopts.choices[0].fn();
  return { marker, choices, hotbar: g.s.inv.slice(0, 6).map((x) => x?.id), tut: g.s.flags.tut };
});
console.log('toolbox:', tb);
await wait(300); await shot('tutorial-start');
const tut = await run(() => {
  const g = window.game; const steps = [];
  for (const ev of ['weed', 'chop', 'rock', 'till', 'plant', 'water', 'ship', 'calendar']) { g.tutEvent(ev); steps.push(g.s.flags.tut); }
  return steps;
});
console.log('tutorial progression:', tut);
await run(() => window.game.ui.closePanel());
const done = await run(() => { const g = window.game; const gold = g.s.gold; g.tutEvent('sleep'); return { tut: g.s.flags.tut, gold: g.s.gold - gold }; });
console.log('tutorial finished:', done);

// town map
await run(() => { const g = window.game; g.enterMap('town', 40, 30, 0); g.ui.openMap(); }); await wait(400); await shot('map-town');
await run(() => { window.game.ui.openMap('farm'); }); await wait(300); await shot('map-farm');
await run(() => window.game.ui.closePanel());

// families
await run(() => { const g = window.game; for (const id in g.s.rel) g.s.rel[id].met = true; g.ui.openRelationships(); }); await wait(300); await shot('relationships');
const fam = await run(() => [...document.querySelectorAll('.relrow')].filter((r) => r.textContent.includes('👪')).length);
console.log('villagers with family shown:', fam, '| total villagers:', await run(() => window.game.npcs.length));
await run(() => window.game.ui.closePanel());

// character line-up close-up (zoomed render)
await run(() => {
  const g = window.game; g.enterMap('town', 40, 32, 0); g.s.time = 700;
  const ids = ['hazel', 'tomas', 'wren', 'milo', 'poppy', 'desmond', 'marjorie', 'bramble', 'ellis', 'juniper'];
  ids.forEach((id, i) => { const n = g.npc(id); n.place('town', 36 + (i % 5) * 2, 30 + Math.floor(i / 5) * 2); n.freeze = 999; n.dir = 0; });
  g.player.x = 40 * 16 + 8; g.player.y = 31 * 16 + 14;
  g.ren.scale = 6; g.ren.vw = Math.ceil(g.ren.cv.width / 6); g.ren.vh = Math.ceil(g.ren.cv.height / 6);
});
await wait(500); await shot('lineup');
// dialogue portrait with glasses
await run(() => { const g = window.game; g.talk(g.npc('hazel')); g.ui.shown = 999; }); await wait(400); await shot('portrait-hazel');
await run(() => { const g = window.game; g.ui.dialogEl.classList.add('hidden'); g.talk(g.npc('desmond')); g.ui.shown = 999; }); await wait(400); await shot('portrait-desmond');
await run(() => { const g = window.game; g.ui.dialogEl.classList.add('hidden'); g.ren.resize(); });
// terrain texture close-ups
await run(() => { const g = window.game; g.enterMap('beach', 30, 22, 0); }); await wait(400); await shot('beach-texture');
await run(() => { const g = window.game; g.enterMap('farm', 33, 14, 0); }); await wait(400); await shot('farm-texture');
await run(() => { const g = window.game; g.enterMap('school', -1, -1, 3); g.s.time = 600; for (const n of g.npcs) { n.targetKey = ''; n.freeze = 0; } for (let i = 0; i < 3; i++) for (const n of g.npcs) g.updateNpc(n, 0.016); }); await wait(400); await shot('school');
console.log('in school:', await run(() => window.game.npcs.filter((n) => n.map === 'school').map((n) => n.def.id)));

console.log('\nERRORS:', errors.length ? errors : 'none');
await browser.close(); await server.close();

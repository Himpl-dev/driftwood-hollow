// Headless test for calendar, festivals, cooking, crafting, museum, birthdays and settings.
// Run with: node tools/smoke-seasons.mjs   (screenshots -> tools/shots/s-*.png)
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHROME = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && fs.existsSync(p));
const out = new URL('./shots/', import.meta.url);
fs.mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 5198 }, logLevel: 'error' });
await server.listen();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: [...(process.env.CI ? ['--no-sandbox'] : []), '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message + '\n' + e.stack));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push('console: ' + m.text()); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (name) => page.screenshot({ path: fileURLToPath(new URL('s-' + name + '.png', out)) });
const run = (fn, ...a) => page.evaluate(fn, ...a);
const closeAll = () => run(() => { const u = window.game.ui; u.closePanel(); u.dialogEl.classList.add('hidden'); u.summaryEl.classList.add('hidden'); window.game.transitioning = false; u.fade(false); });

await page.goto('http://localhost:5198/');
await run(() => localStorage.clear()); await page.reload(); await wait(400);
await page.click('#newg'); await wait(250); await page.click('[data-a="new"][data-n="1"]'); await wait(300); await page.click('#start'); await wait(800);
// skip intro instantly
await run(() => { const g = window.game; g.cutscene = null; g.train = null; g.hidePlayer = false; g.s.flags.intro = false; g.npc('bramble').freeze = 0; for (const id in g.s.rel) g.s.rel[id].met = true; });
await closeAll();

/** Jump to a date: rebuild the world for that day and re-place NPCs. */
const goDate = (season, day, time, map, x, y) => run((season, day, time, map, x, y) => {
  const g = window.game; const s = g.s; s.season = season; s.day = day; s.time = time;
  g.world.newDay();
  for (const n of g.npcs) { n.targetKey = ''; n.path = []; }
  g.enterMap(map, x, y, 0);
  for (let i = 0; i < 5; i++) for (const n of g.npcs) g.updateNpc(n, 0.016);
  return { weather: s.weather, npcsHere: g.npcs.filter((n) => n.map === map).map((n) => n.def.id) };
}, season, day, time, map, x, y);

// Calendar
await run(() => window.game.ui.openCalendar(3)); await wait(300); await shot('calendar-winter');
await closeAll();

// Festivals
for (const [season, day, time, map, x, y, name] of [[0, 13, 600, 'town', 40, 31, 'easter'], [1, 12, 1150, 'beach', 28, 21, 'midsummer'], [2, 15, 600, 'town', 40, 31, 'harvest'], [2, 28, 1150, 'town', 40, 31, 'halloween'], [3, 25, 600, 'town', 40, 31, 'christmas'], [3, 28, 1390, 'town', 40, 31, 'nye']]) {
  const info = await goDate(season, day, time, map, x, y);
  await wait(500);
  console.log(name, 'villagers present:', info.npcsHere.length);
  await shot('fest-' + name);
}

// Host interaction: easter hunt
await goDate(0, 13, 600, 'town', 40, 31);
const hunt = await run(() => {
  const g = window.game; const host = g.npc('bramble');
  g.player.x = host.x; g.player.y = host.y + 16; g.player.dir = 3;
  g.talk(host);
  const choices = g.ui.dopts.choices?.map((c) => c.label);
  g.ui.dopts.choices?.[0].fn(); g.ui.dialogEl.classList.add('hidden');
  const eggs = g.map.objs.filter((o) => o.kind === 'forage' && o.data?.fest);
  for (const e of eggs.slice(0, 11)) g.pickup(e);
  g.mini.t = 0.01;
  return { choices, eggs: eggs.length, mini: g.mini?.count };
});
await wait(300);
console.log('egg hunt:', hunt, await run(() => ({ dlg: window.game.ui.pages, basket: window.game.has('easter_basket') })));
await run(() => { const u = window.game.ui; u.dopts.onClose?.(); });
console.log('basket after dialog close?', await run(() => window.game.has('easter_basket')));
await closeAll();

// Christmas secret santa
await goDate(3, 25, 600, 'town', 40, 31);
const santa = await run(() => {
  const g = window.game;
  g.talk(g.npc('bramble'));
  const hostText = g.ui.pages.join(' / ');
  g.ui.dopts.onClose?.(); g.ui.dialogEl.classList.add('hidden');
  const name = /Secret Santa is (.+?)\. Give/.exec(hostText)?.[1];
  const tgt = g.npcs.find((n) => n.def.name === name);
  if (!tgt) return { hostText, map: g.npc('bramble').map, time: g.s.time, season: g.s.season, day: g.s.day };
  g.addItem('coffee', 1, true);
  const before = g.s.rel[tgt.def.id].pts;
  g.gift(tgt, 'coffee');
  const gained = g.s.rel[tgt.def.id].pts - before;
  g.ui.dopts.onClose?.(); g.ui.dialogEl.classList.add('hidden');
  return { hud: g.ui.todayLine().replace(/<[^>]+>/g, ''), santa: name, gained, present: g.has('present'), tree: g.has('christmas_tree'), pudding: g.s.recipes.includes('christmas_pudding') };
});
console.log('christmas:', santa);

// Cooking + crafting
await goDate(0, 3, 600, 'house', -1, -1);
const cook = await run(() => {
  const g = window.game; g.addItem('egg', 2, true); g.addItem('wood', 30, true); g.addItem('fiber', 20, true); g.addItem('coal', 2, true); g.addItem('copper', 4, true); g.addItem('stone', 30, true); g.addItem('sap', 5, true);
  g.ui.openCooking();
  return { known: g.s.recipes };
});
await wait(300); await shot('cooking');
const made = await run(() => {
  const g = window.game; const btn = [...g.ui.panelEl.querySelectorAll('button.btn')].find((b) => b.textContent === 'Cook' && !b.disabled); btn?.click();
  g.ui.openCrafting();
  for (let i = 0; i < 3; i++) { const b = [...g.ui.panelEl.querySelectorAll('button.btn')].find((b) => b.textContent === 'Craft' && !b.disabled); b?.click(); }
  return { friedEgg: g.count('fried_egg'), scarecrow: g.count('scarecrow'), compost: g.count('compost'), sprinkler: g.count('sprinkler') };
});
console.log('cooked/crafted:', made);
await wait(200); await shot('crafting');
await closeAll();

// Farm: sprinkler + scarecrow + thriving + crows
const farm = await run(() => {
  const g = window.game; const s = g.s; g.enterMap('farm', 33, 14, 0);
  const m = g.map;
  for (let y = 15; y < 25; y++) for (let x = 24; x < 44; x++) { const o = m.objAt(x, y); if (o && o.kind !== 'building') m.remove(o); }
  for (let y = 16; y < 24; y++) for (let x = 25; x < 43; x++) { if (x === 33 || x === 34) continue; m.set(x, y, 9); m.add('crop', x, y, { solid: false, data: { crop: x < 30 ? 'turnip' : 'carrot', grown: 0 } }); }
  m.remove(m.objAt(28, 20)); m.add('sprinkler', 28, 20, { data: { item: 'sprinkler' } });
  m.remove(m.objAt(36, 20)); m.add('scarecrow', 36, 20, { data: { item: 'scarecrow' } });
  for (const o of m.objs) if (o.kind === 'crop') m.watered.add(m.i(o.x, o.y));
  s.weather = 'sun';
  return { crops: m.objs.filter((o) => o.kind === 'crop').length };
});
await run(() => window.game.newDay(false)); await wait(1500);
console.log('summary:', await run(() => window.game.ui.summaryEl.innerText.replace(/\n+/g, ' | ').slice(0, 600)));
await shot('summary');
await closeAll();
const growth = await run(() => {
  const m = window.game.world.get('farm');
  const crops = m.objs.filter((o) => o.kind === 'crop');
  const avg = (id) => { const c = crops.filter((o) => o.data.crop === id); return (c.reduce((a, o) => a + o.data.grown, 0) / (c.length || 1)).toFixed(2) + ` (${c.length})`; };
  return { turnipSpring_thriving: avg('turnip'), carrotSpring_notBest: avg('carrot'), wateredBySprinkler: m.watered.has(m.i(28, 21)) };
});
console.log('growth after 1 watered night (spring: turnip thrives, carrot prefers autumn):', growth);

// Museum
const mus = await run(() => {
  const g = window.game; g.addItem('arrowhead', 1, true); g.addItem('quartz', 1, true); g.addItem('old_coin', 1, true); g.addItem('fossil_shell', 1, true);
  g.enterMap('museum', -1, -1, 3);
  const lect = g.map.objs.find((o) => o.kind === 'lectern');
  g.interactObj(lect);
  g.ui.dopts.choices[0].fn();
  return { donated: g.s.museum.filter(Boolean).length, gold: g.s.gold, text: g.ui.pages };
});
console.log('museum:', mus);
await wait(300); await closeAll(); await wait(200); await shot('museum');

// Birthday gift
await goDate(0, 9, 800, 'cafe', -1, -1);
const bday = await run(() => {
  const g = window.game; const clem = g.npc('clem'); g.s.rel.clem.met = true;
  const before = g.s.rel.clem.pts; g.addItem('strawberry', 1, true); g.s.slot = g.s.inv.findIndex((x) => x && x.id === 'strawberry');
  g.gift(clem, 'strawberry');
  return { gained: g.s.rel.clem.pts - before, line: g.ui.pages[0] };
});
console.log('birthday gift:', bday);
await closeAll();

// Settings & heart event reward
await run(() => window.game.ui.openSettings()); await wait(200); await shot('settings');
await closeAll();
const ev = await run(() => {
  const g = window.game; g.enterMap('cafe', -1, -1, 3); g.s.time = 800; const clem = g.npc('clem'); g.s.rel.clem.pts = 600; g.s.rel.clem.talked = false; g.s.rel.clem.events = [];
  g.talk(clem); const txt = g.ui.pages.join(' / ').slice(0, 120);
  g.ui.dopts.onClose?.(); g.ui.dialogEl.classList.add('hidden');
  return { txt, recipes: g.s.recipes };
});
console.log('heart event:', ev);

// Gamepad poll does not crash with no pad
await run(() => window.game.input.pollGamepad());

console.log('\nERRORS:', errors.length ? errors : 'none');
await browser.close(); await server.close();

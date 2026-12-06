// Save-migration test: old saves must keep loading as the game grows. tools/fixtures/saves/ holds one save
// from each era of the game (made by stripping out what later updates added). Each is loaded into the current
// game, slept through a night and walked around town; any error fails the test.
//   Run: node tools/migrate-test.mjs            (writes the fixtures first if they're missing)
//        node tools/migrate-test.mjs --refresh  (rebuild the fixtures from a fresh game)
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const CHROME = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && fs.existsSync(p));
const DIR = new URL('./fixtures/saves/', import.meta.url); fs.mkdirSync(DIR, { recursive: true });
const PORT = 5189;
const KEY = 'driftwood_hollow_save_v1';

// What each update added to the save. A save from era N has none of the fields of the eras after it.
const ADDED = {
  2: { top: ['greenhouseLvl', 'minecartLvl', 'persist', 'farmType', 'stories', 'gossip', 'children', 'fishCaught', 'pins'], flags: [], rel: [] },
  3: { top: ['cellarLvl', 'town', 'mail', 'treasure', 'event', 'achievements', 'tally', 'weddingDate', 'weddingAbs'], flags: ['water', 'sprinklers'], rel: [] },
  4: { top: ['mushcaveLvl', 'rep', 'life', 'rival', 'herald', 'reviews', 'codex', 'creatures', 'bin'], flags: ['zone', 'irrigation'], rel: ['briar'] },
  5: { top: ['logbook', 'constellations', 'gen'], flags: ['fc', 'heir', 'nmq'], rel: [] },
  6: { top: [], flags: ['lands', 'gatePos', 'horse', 'riding', 'zones', 'diary', 'diarySpot', 'visited', 'trenchDepth', 'postcards', 'hull', 'mayor'], rel: ['juno', 'theo', 'kit'] },
};
function stripTo(save, era) {
  const s = JSON.parse(JSON.stringify(save));
  for (let e = era + 1; e <= 6; e++) {
    for (const k of ADDED[e].top) delete s[k];
    for (const k of ADDED[e].flags) delete s.flags[k];
    for (const k of ADDED[e].rel) delete s.rel[k];
  }
  if (era < 6 && s.life) for (const k of ['weddings', 'fete', 'campaign', 'hobby', 'movedIn', 'flowersGiven']) delete s.life[k];
  if (era < 4) for (const a of s.animals || []) delete a.traits;
  if (era < 3) { for (const r of Object.values(s.rel)) { delete r.events; } }
  s.v = era < 3 ? 1 : 2; s._era = era;
  return s;
}

const server = await createServer({ server: { port: PORT }, logLevel: 'error' }); await server.listen();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: [...(process.env.CI ? ['--no-sandbox'] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const page = await browser.newPage(); await page.setViewport({ width: 1100, height: 760 });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`)); page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(`console: ${m.text()}`); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, info = '') => results.push([ok ? 'PASS' : 'FAIL', name, typeof info === 'string' ? info : JSON.stringify(info)]);

// 1. a base save: a few days into a fresh game, with crops, an animal and some friends
const want = [1, 2, 3, 4, 5].map((e) => new URL(`era${e}.json`, DIR));
if (process.argv.includes('--refresh') || want.some((u) => !fs.existsSync(u))) {
  await page.goto(`http://localhost:${PORT}/`); await page.evaluate(() => localStorage.clear()); await page.reload(); await wait(500);
  await page.click('#newg'); await wait(250); await page.click('[data-a="new"][data-n="1"]'); await wait(300);
  await page.type('#pname', 'Ada'); await page.click('#start'); await wait(1000);
  const base = await page.evaluate(async () => {
    const S = await import('/src/game/state.ts'); const g = window.game, s = g.s;
    g.cutscene = null; g.train = null; g.hidePlayer = false; s.flags.intro = false; s.flags.gotTools = true;
    ['hoe', 'can', 'axe', 'pick', 'scythe', 'rod'].forEach((t, i) => (s.inv[i] = { id: t, n: 1 })); s.inv[8] = { id: 'parsnip_seed', n: 5 };
    s.day = 6; s.gold = 3200; for (const id of ['pippa', 'rowan', 'goldie']) { s.rel[id].met = true; s.rel[id].pts = 320; }
    s.coopLvl = 1; s.animals.push({ id: 1, type: 'chicken', name: 'Hen', heart: 300, age: 4, fed: true, pet: false, produce: null, home: 'coop', traits: [] });
    const m = g.world.get('farm'); let n = 0; for (let y = 30; y < 40 && n < 6; y++) for (let x = 20; x < 40 && n < 6; x++) if (m.free(x, y) && [1, 2, 11, 21].includes(m.get(x, y))) { m.set(x, y, 9); m.add('crop', x, y, { solid: false, data: { crop: 'turnip', grown: 2 } }); n++; }
    g.enterMap('farm', 30, 20, 0); g.world.saveAll(); S.saveGame(s); return JSON.parse(JSON.stringify(s));
  });
  for (let e = 1; e <= 5; e++) fs.writeFileSync(want[e - 1], JSON.stringify(stripTo(base, e)));
  console.log('Wrote fixtures:', want.map((u) => u.pathname.split('/').pop()).join(', '));
}

// 2. load each era's save into the current game
for (let e = 1; e <= 5; e++) {
  const save = fs.readFileSync(want[e - 1], 'utf8');
  errors.length = 0;
  await page.goto(`http://localhost:${PORT}/`);
  await page.evaluate((k, v) => { localStorage.clear(); localStorage.setItem(k, v); localStorage.setItem('driftwood_hollow_last_slot', '1'); }, KEY, save);
  await page.reload(); await wait(700);
  await page.click('#cont').catch(() => {}); await wait(1500);
  const r = await page.evaluate(async () => {
    const g = window.game; if (!g.playing) return { playing: false };
    const day0 = g.s.day;
    g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {}; g.cutscene = null; g.scene = null;
    await new Promise((res) => { g.newDay(false); setTimeout(() => { g.ui.summaryEl.classList.add('hidden'); g.ui.fade(false); g.transitioning = false; res(); }, 1400); });
    for (const id of ['farm', 'town', 'beach', 'forest', 'mountain', 'greenhouse', 'station']) { try { g.enterMap(id, -1, -1, 0); g.ren.draw(g, 0.016); } catch (err) { return { playing: true, failed: id, err: String(err) }; } }
    g.enterMap('farm', 30, 20, 0); g.ui.openMenu?.(); g.ui.closePanel?.();
    const S = await import('/src/game/state.ts'); g.world.saveAll(); const saved = S.saveGame(g.s);
    return { playing: true, day: g.s.day, advanced: g.s.day !== day0 || g.s.season !== 0, crops: g.world.get('farm').objs.filter((o) => o.kind === 'crop').length, life: !!g.s.life, rels: Object.keys(g.s.rel).length, saved };
  });
  check(`era ${e} save loads, sleeps and saves with no errors`, r.playing && !r.failed && r.advanced && r.crops >= 1 && r.life && r.saved && !errors.length, { ...r, errors: errors.slice(0, 4) });
}

console.log(results.map((r) => `${r[0]}  ${r[1]}${r[0] === 'FAIL' ? '  ' + r[2] : ''}`).join('\n'));
console.log(`\n${results.filter((r) => r[0] === 'PASS').length}/${results.length} passed`);
await browser.close(); await server.close();
if (results.some((r) => r[0] === 'FAIL')) process.exitCode = 1;

// Performance budget: draws each map 210 times (7 batches of 30) in headless Chrome and compares the median draw time with
// tools/perf-budget.json. If there is no budget yet, it writes one (twice today's times, so normal noise passes).
//   Run: node tools/perf.mjs            (fails if a map got more than its budget)
//        node tools/perf.mjs --update   (accept today's times as the new baseline)
//        PERF_SCALE=3 node tools/perf.mjs (allow 3x the budget, e.g. on a slow machine; CI uses 4)
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const CHROME = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && fs.existsSync(p));
const BUDGET = new URL('./perf-budget.json', import.meta.url);
const PORT = 5187;
const MAPS = ['farm', 'town', 'beach', 'forest', 'mountain', 'station', 'house', 'greenhouse', 'mine:5', 'mine:35', 'ocean', 'island:9100', 'kingdom', 'trench:1', 'sky:1', 'land_vineyard', 'land_meadow', 'lavacave', 'abyss'];
const server = await createServer({ server: { port: PORT }, logLevel: 'error' }); await server.listen();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: [...(process.env.CI ? ['--no-sandbox'] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 800 });
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await page.goto(`http://localhost:${PORT}/`); await page.evaluate(() => localStorage.clear()); await page.reload(); await wait(500);
await page.click('#newg'); await wait(250); await page.click('[data-a="new"][data-n="1"]'); await wait(300);
await page.type('#pname', 'Robin'); await page.click('#start'); await wait(1000);
await page.evaluate(() => { const g = window.game, s = g.s; g.cutscene = null; g.train = null; g.hidePlayer = false; s.flags.intro = false; s.flags.gotTools = true; s.greenhouseLvl = 1; s.flags.lands = ['vineyard', 'meadow']; s.flags.kingdomSeen = true; g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {}; g.paused = true; });

const times = {};
for (const id of MAPS) {
  times[id] = await page.evaluate(async (id) => {
    const g = window.game; try { g.enterMap(id, -1, -1, 0); } catch (e) { return -1; }
    g.transitioning = false; g.ui.fade(false);
    for (let i = 0; i < 10; i++) g.ren.draw(g, 0.016); // warm up caches
    const cx = document.querySelector('canvas').getContext('2d');
    const t = []; for (let b = 0; b < 7; b++) { const t0 = performance.now(); for (let i = 0; i < 30; i++) g.ren.draw(g, 0.016); cx.getImageData(0, 0, 1, 1); t.push((performance.now() - t0) / 30); }
    t.sort((a, b) => a - b); return +t[3].toFixed(2); // median of 7 batches of 30 frames (the pixel read makes queued drawing finish)
  }, id);
}
const update = process.argv.includes('--update') || !fs.existsSync(BUDGET);
const budget = update ? Object.fromEntries(Object.entries(times).map(([k, v]) => [k, +Math.max(2, v * 2).toFixed(1)])) : JSON.parse(fs.readFileSync(BUDGET, 'utf8'));
if (update) { fs.writeFileSync(BUDGET, JSON.stringify(budget, null, 2) + '\n'); console.log('Wrote', BUDGET.pathname.split('/').pop(), '(twice today\'s median draw times)\n'); }
// CI machines are slower (and draw without a GPU), so budgets stretch there. Override with PERF_SCALE.
const scale = +(process.env.PERF_SCALE || (process.env.CI ? 4 : 1));
let fails = 0;
for (const [id, ms] of Object.entries(times)) {
  const b = budget[id] === undefined ? undefined : +(budget[id] * scale).toFixed(1); const ok = ms >= 0 && (b === undefined || ms <= b); if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${id.padEnd(14)} ${ms < 0 ? 'could not load' : ms.toFixed(2) + 'ms'}  (budget ${b ?? 'none'}ms)`);
}
console.log(`\n${MAPS.length - fails}/${MAPS.length} maps within budget`);
console.log('\nERRORS:', errors.length ? errors.slice(0, 10) : 'none');
await browser.close(); await server.close();
if (fails || errors.length) process.exitCode = 1;

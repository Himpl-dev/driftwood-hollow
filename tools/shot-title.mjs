// Screenshots of the animated main menu at different times of day and seasons.
// Run with: node tools/shot-title.mjs   (-> tools/shots/t-*.png)
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const out = new URL('./shots/', import.meta.url); fs.mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 5197 }, logLevel: 'error' }); await server.listen();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 800 });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text()); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await page.goto('http://localhost:5197/'); await wait(2500);
const DAY = 70;
// [season, phase] where phase 0 = noon, 0.25 = sunset, 0.5 = midnight
for (const [name, season, phase] of [['spring-day', 0, 0.05], ['summer-sunset', 1, 0.24], ['summer-night', 1, 0.45], ['autumn-day', 2, 0.92], ['winter-night', 3, 0.5], ['winter-dawn', 3, 0.74]]) {
  await page.evaluate((s, p, D) => { window.titleScene.t = (s + p - (p >= 0.5 ? 1 : 0) + 4) * D; }, season, phase, DAY);
  await page.evaluate(() => { const ts = window.titleScene; ts['train'].x = 120; });
  await wait(1200);
  const got = await page.evaluate(() => window.titleScene.season);
  console.log(name, 'season shown:', got);
  await page.screenshot({ path: fileURLToPath(new URL(`t-${name}.png`, out)) });
}
console.log('ERRORS:', errors.length ? errors : 'none');
await browser.close(); await server.close();

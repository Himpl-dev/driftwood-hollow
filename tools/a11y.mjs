// Accessibility audit: opens every menu panel (and the shops, settings, co-op and the newer planners) and checks
// that buttons and form fields have accessible names, images have alt text, panels are labelled dialogs, and
// text has enough contrast against its background (WCAG AA: 4.5:1, or 3:1 for large text).
//   Run: node tools/a11y.mjs
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const CHROME = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && fs.existsSync(p));
const PORT = 5188;
const server = await createServer({ server: { port: PORT }, logLevel: 'error' }); await server.listen();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: [...(process.env.CI ? ['--no-sandbox'] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 800 });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

await page.goto(`http://localhost:${PORT}/`); await page.evaluate(() => localStorage.clear()); await page.reload(); await wait(500);
await page.click('#newg'); await wait(250); await page.click('[data-a="new"][data-n="1"]'); await wait(300);
await page.type('#pname', 'Robin'); await page.click('#start'); await wait(1000);
await page.evaluate(() => { const g = window.game, s = g.s; g.cutscene = null; g.train = null; g.hidePlayer = false; s.flags.intro = false; for (const id in s.rel) s.rel[id].met = true; s.flags.gotTools = true; ['hoe', 'can', 'axe', 'pick', 'scythe', 'rod', 'sword'].forEach((t, i) => (s.inv[i] = { id: t, n: 1 })); s.gold = 99999; s.greenhouseLvl = 1; g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {}; });

// The audit itself runs in the page.
const installAudit = () => page.evaluate(() => {
  const lum = (c) => { const m = c.match(/[\d.]+/g); if (!m) return null; const [r, g, b, a = 1] = m.map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return { L: 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b), a, rgb: [r, g, b] }; };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)) return null; const c = lum(cs.backgroundColor); if (c && c.a >= 0.9) return c; } return null; };
  const name = (e) => (e.getAttribute('aria-label') || e.getAttribute('title') || e.getAttribute('aria-labelledby') || e.textContent || e.querySelector('img[alt]')?.getAttribute('alt') || '').trim();
  window.audit = (root) => {
    const issues = [];
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
    for (const b of root.querySelectorAll('button, [role="button"], a[href]')) if (vis(b) && !name(b)) issues.push(['button without a name', b.outerHTML.slice(0, 90)]);
    for (const i of root.querySelectorAll('input:not([type="hidden"]), select, textarea')) {
      if (!vis(i)) continue;
      const labelled = i.getAttribute('aria-label') || i.getAttribute('title') || i.closest('label') || (i.id && root.querySelector(`label[for="${i.id}"]`)) || i.getAttribute('placeholder');
      if (!labelled) issues.push(['form field without a label', i.outerHTML.slice(0, 90)]);
    }
    for (const img of root.querySelectorAll('img')) if (!img.hasAttribute('alt')) issues.push(['image without alt', img.outerHTML.slice(0, 90)]);
    for (const cv of root.querySelectorAll('canvas')) if (vis(cv) && cv.getAttribute('aria-hidden') !== 'true' && !cv.getAttribute('aria-label') && !cv.closest('[aria-label]')) issues.push(['canvas without a label', cv.outerHTML.slice(0, 90)]);
    if (root.id === 'panel' && (root.getAttribute('role') !== 'dialog' || !root.getAttribute('aria-label'))) issues.push(['panel is not a labelled dialog', root.getAttribute('role') + ' / ' + root.getAttribute('aria-label')]);
    const seen = new Set();
    for (const e of root.querySelectorAll('*')) {
      if (!vis(e) || e.closest('.sr') || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const cs = getComputedStyle(e); const fg = lum(cs.color); const sh = /rgba?\([^)]*\)/.exec(cs.textShadow || ''); const bg = (sh && (cs.textShadow.match(/rgb/g) || []).length >= 2 ? lum(sh[0]) : null) || bgOf(e); // a strong outline (two or more shadows) is what the text is read against if (!fg || !bg || fg.a < 0.5) continue;
      const ratio = (Math.max(fg.L, bg.L) + 0.05) / (Math.min(fg.L, bg.L) + 0.05);
      const px = parseFloat(cs.fontSize), large = px >= 24 || (px >= 18.6 && +cs.fontWeight >= 700);
      if (ratio < (large ? 3 : 4.5)) { const key = cs.color + bg.rgb + e.tagName + e.className; if (!seen.has(key)) { seen.add(key); issues.push([`low contrast ${ratio.toFixed(2)}:1`, `${e.tagName.toLowerCase()}.${e.className} "${e.textContent.trim().slice(0, 30)}" ${cs.color} on rgb(${bg.rgb})`]); } }
    }
    return issues;
  };
});
await installAudit();

const report = [];
const audit = async (label, open) => {
  await page.evaluate(() => { const u = window.game.ui; u.closePanel(); u.dialogEl.classList.add('hidden'); u.dopts = {}; });
  await page.evaluate(open); await wait(250);
  const issues = await page.evaluate(() => { const p = document.querySelector('#panel'); const d = document.querySelector('#dialog'); const r = []; if (p && !p.classList.contains('hidden')) r.push(...window.audit(p)); if (d && !d.classList.contains('hidden')) r.push(...window.audit(d)); return r; });
  report.push([label, issues]);
};
// every entry of the pause menu
const n = await page.evaluate(() => { window.game.ui.openMenu(); return window.game.ui.dopts.choices.length; });
await audit('Pause menu', () => window.game.ui.openMenu());
for (let i = 1; i < n; i++) {
  const label = await page.evaluate((i) => { const u = window.game.ui; u.openMenu(); return u.dopts.choices[i].label; }, i);
  if (/Quit|title|Save and/i.test(label)) continue;
  await audit(label, new Function(`const u = window.game.ui; u.openMenu(); const c = u.dopts.choices[${i}]; u.dialogEl.classList.add('hidden'); u.dopts = {}; c.fn && c.fn();`));
}
for (const [label, fn] of [
  ['Shop: Larkspur Provisions', () => { window.game.s.time = 600; window.game.ui.openShop('store'); }],
  ['Shop: carpenter', () => window.game.ui.openShop('carpenter')],
  ['Settings', () => window.game.ui.openSettings?.()],
  ['Co-op', () => window.game.ui.openCoop?.()],
  ['Greenhouse climate', async () => (await import('/src/game/farm6.ts')).openZones(window.game)],
  ['Town fête planner', async () => (await import('/src/game/town5.ts')).openFete(window.game)],
  ['Mayor campaign', async () => (await import('/src/game/town5.ts')).openCampaign(window.game)],
  ['Wedding planner', async () => { const g = window.game; g.s.life.weddings = { isolde: { stage: 'engaged', day: 30 } }; (await import('/src/game/town5.ts')).openPlanner(g, 'isolde'); }],
  ['Weather station', async () => (await import('/src/game/farm5.ts')).openStation(window.game)],
]) await audit(label, fn);
// the title screen
await page.goto(`http://localhost:${PORT}/`); await wait(700);
await installAudit();
const titleIssues = await page.evaluate(() => window.audit(document.querySelector('#title') || document.body));
if (titleIssues) report.push(['Title screen', titleIssues]);

const failing = report.filter(([, i]) => i.length);
for (const [label, issues] of report) console.log(`${issues.length ? 'FAIL' : 'PASS'}  ${label}${issues.length ? '\n' + issues.slice(0, 8).map((x) => `      - ${x[0]}: ${x[1]}`).join('\n') + (issues.length > 8 ? `\n      ...and ${issues.length - 8} more` : '') : ''}`);
console.log(`\n${report.length - failing.length}/${report.length} screens passed`);
console.log('\nERRORS:', errors.length ? errors.slice(0, 10) : 'none');
await browser.close(); await server.close();
if (failing.length || errors.length) process.exitCode = 1;

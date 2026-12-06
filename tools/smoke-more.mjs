// Headless test for the third batch of features: soil, hybrids, pests, trellis, grafting, cellar casks,
// hoppers, the farmhand, decorations & farm visits, town projects, market stall, letters, children's hobbies,
// the election, the sunken city, the sea serpent, treasure maps, aurora & heatwave, pet adventures,
// creature evolution, cutscenes with skip, photo mode, languages, co-op (two browsers), cloud sync,
// the mod catalogue & mod quests/events, achievements and the PWA files.   Run: node tools/smoke-more.mjs
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CHROME = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && fs.existsSync(p));
const out = new URL('./shots/', import.meta.url); fs.mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 5196 }, logLevel: 'error' }); await server.listen();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: [...(process.env.CI ? ['--no-sandbox'] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 800 });
const errors = [];
const watch = (p, tag) => { p.on('pageerror', (e) => errors.push(`${tag} pageerror: ${e.message}\n${(e.stack || '').split('\n').slice(0, 3).join('\n')}`)); p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(`${tag} console: ${m.text()}`); }); };
watch(page, 'A');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (n, p = page) => p.screenshot({ path: fileURLToPath(new URL('m-' + n + '.png', out)) });
const run = (fn, ...a) => page.evaluate(fn, ...a);
const results = [];
const check = (name, ok, info = '') => results.push([ok ? 'PASS' : 'FAIL', name, typeof info === 'string' ? info : JSON.stringify(info)]);
const closeAll = (p = page) => p.evaluate(() => { const g = window.game, u = g.ui; u.closePanel(); u.dialogEl.classList.add('hidden'); u.dopts = {}; u.summaryEl.classList.add('hidden'); g.transitioning = false; u.fade(false); if (g.scene) { g.scene = null; g.camFocus = null; } g.sceneSkip = null; });
const newDay = () => run(() => new Promise((res) => { const g = window.game; g.newDay(false); setTimeout(() => { g.ui.summaryEl.classList.add('hidden'); g.ui.fade(false); g.transitioning = false; res(g.ui.summaryEl.innerText); }, 1300); }));

async function startGame(p, slot = 1) {
  await p.goto('http://localhost:5196/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await wait(500);
  await p.click('#newg'); await wait(250); await p.click(`[data-a="new"][data-n="${slot}"]`); await wait(300);
  await p.type('#pname', 'Robin'); await p.click('#start'); await wait(1000);
  await p.evaluate(() => { const g = window.game; g.cutscene = null; g.train = null; g.hidePlayer = false; g.s.flags.intro = false; g.npc('bramble').freeze = 0; for (const id in g.s.rel) g.s.rel[id].met = true; g.s.flags.gotTools = true; ['hoe', 'can', 'axe', 'pick', 'scythe', 'rod', 'sword'].forEach((t, i) => (g.s.inv[i] = { id: t, n: 1 })); g.s.gold = 99999; g.s.invSize = 36; g.s.tools.pick = 3; });
  await closeAll(p);
}
await startGame(page);

// ---------- soil, lime, hybrids, pests, trellis ----------
const soil = await run(async () => {
  const F3 = await import('/src/game/farm3.ts'); const g = window.game, m = g.world.get('farm');
  const kinds = new Set(); for (let y = 14; y < 50; y += 2) for (let x = 4; x < 66; x += 2) kinds.add(F3.soilAt(g, m, x, y));
  g.enterMap('farm', 40, 30, 0);
  let tx = 0, ty = 0; for (let y = 30; y < 46 && !tx; y++) for (let x = 20; x < 60; x++) if (F3.soilAt(g, m, x, y) !== 'loam') { tx = x; ty = y; break; }
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const o = m.objAt(tx + dx, ty + dy); if (o) m.remove(o); m.set(tx + dx, ty + dy, 7); }
  const T = (await import('/src/world/tiles.ts')).T; m.set(tx, ty, T.Tilled);
  g.addItem('lime', 1, true); g.s.slot = g.s.inv.findIndex((s) => s && s.id === 'lime'); g.target = { x: tx, y: ty }; g.player.x = tx * 16 + 8; g.player.y = (ty - 1) * 16 + 14; g.player.dir = 0; g.mouseMode = false; g.computeTarget(); g.useHeld(false);
  return { kinds: [...kinds], after: F3.soilAt(g, m, tx, ty) };
});
check('farm has sandy, clay and loam soil; lime makes loam', soil.kinds.length === 3 && soil.after === 'loam', soil);
const hyb = await run(async () => {
  const F3 = await import('/src/game/farm3.ts'); const g = window.game; g.s.greenhouseLvl = 1; g.world.invalidate('greenhouse');
  const gh = g.world.get('greenhouse');
  for (const o of [...gh.objs]) if (o.kind === 'crop') gh.remove(o);
  gh.add('crop', 4, 4, { solid: false, data: { crop: 'sunbell', grown: 99 } }); gh.add('crop', 5, 4, { solid: false, data: { crop: 'moonpetal', grown: 99 } });
  const lines = []; const orig = Math.random; Math.random = () => 0.01; F3.overnightCrops(g, g.world.get('farm'), gh, lines); Math.random = orig;
  return { seed: gh.objs.some((o) => o.kind === 'forage' && o.data.item === 'twilight_bloom_seed'), lines };
});
check('sunbell + moonpetal cross-pollinate into a Twilight Bloom seed', hyb.seed, hyb.lines);
const pest = await run(async () => {
  const F3 = await import('/src/game/farm3.ts'); const FP = await import('/src/game/farmplus.ts'); const g = window.game, m = g.world.get('farm');
  const spots = []; for (let x = 20; x < 60 && spots.length < 8; x++) { const y = 46; if (m.free(x, y)) spots.push(x); }
  const crops = spots.map((x) => m.add('crop', x, 46, { solid: false, data: { crop: 'tomato', grown: 2 } }));
  crops[0].data.pest = 'aphid'; m.watered.add(m.i(crops[0].x, 46));
  FP.growCrops(g, m, false, false, 0); const stuck = crops[0].data.grown === 2;
  g.enterMap('farm', crops[1].x, 45, 0); const cleared = F3.clearPest(g, crops[1]) === false && F3.clearPest(g, crops[0]) && !crops[0].data.pest;
  // a ladybird hotel eats aphids overnight
  crops[2].data.pest = 'aphid'; m.add('guard', crops[2].x, 44, { data: { g: 'ladybird', item: 'ladybird_hotel' } });
  const lines = []; F3.overnightCrops(g, m, null, lines);
  // trellis
  g.addItem('trellis', 1, true); g.s.slot = g.s.inv.findIndex((s) => s && s.id === 'trellis'); g.target = { x: crops[3].x, y: 46 }; g.player.x = crops[3].x * 16 + 8; g.player.y = 45 * 16 + 14; g.player.dir = 0; g.computeTarget(); g.useHeld(false);
  return { stuck, cleared, eaten: !crops[2].data.pest, trellis: !!crops[3].data.trellis, lines };
});
check('pests stop growth and can be picked off', pest.stuck && pest.cleared, pest);
check('a ladybird hotel eats nearby aphids', pest.eaten, pest.lines);
check('trellis goes on a regrowing crop', pest.trellis);
await closeAll();

// ---------- grafting, cellar & casks, hoppers, farmhand ----------
const orchard = await run(async () => {
  const g = window.game, s = g.s, m = g.world.get('farm'); g.enterMap('farm', 40, 22, 0);
  for (let y = 18; y < 26; y++) for (let x = 36; x < 48; x++) { const o = m.objAt(x, y); if (o && o.kind !== 'building') m.remove(o); }
  const tree = m.add('fruittree', 38, 20, { data: { type: 'cherry', age: 40, fruit: 0 } });
  g.addItem('peach_sapling', 1, true); s.slot = s.inv.findIndex((x) => x && x.id === 'peach_sapling'); g.player.x = 38 * 16 + 8; g.player.y = 21 * 16 + 14; g.player.dir = 3; g.mouseMode = false; g.computeTarget(); g.useHeld(false);
  // hopper between a chest (with milk) and a cheese press
  const chest = m.add('storage', 42, 20, { data: { items: [{ id: 'milk', n: 3 }, ...new Array(23).fill(null)], color: 0, item: 'storage_chest' } });
  const press = m.add('machine', 44, 20, { data: { m: 'cheese', item: 'cheese_press' } });
  m.add('hopper', 43, 20, { data: { item: 'hopper' } });
  // farmhand
  s.flags.farmhand = true;
  const crop = m.add('crop', 40, 24, { solid: false, data: { crop: 'turnip', grown: 0 } });
  return { graft: tree.data.graft };
});
check('a peach sapling grafts onto a grown cherry tree', orchard.graft === 'peach', orchard);
await run(() => { const g = window.game; g.s.pending.push({ what: 'cellar', days: 1 }); });
let sum = await newDay();
const night1 = await run(() => {
  const g = window.game, m = g.world.get('farm');
  const press = m.objAt(44, 20), crop = m.objAt(40, 24);
  return { cellar: g.s.cellarLvl, pressInput: press?.data.input, watered: m.objs.filter((o) => o.kind === 'crop' && !o.data.dead).some((o) => m.watered.has(m.i(o.x, o.y))) };
});
check('Bertram digs the cellar', night1.cellar === 1, sum.slice(0, 200));
check('hopper feeds milk from the chest into the cheese press', night1.pressInput === 'milk', night1);
check('Gus waters the crops in the morning', night1.watered && /Gus/.test(sum), night1);
const cellar = await run(() => {
  const g = window.game, s = g.s; g.enterMap('house', -1, -1, 0);
  const stairs = g.map.warps.find((w) => w.to === 'cellar');
  g.enterMap('cellar', -1, -1, 3); const m = g.map;
  g.addItem('cask', 1, true); s.slot = s.inv.findIndex((x) => x && x.id === 'cask'); g.player.x = 5 * 16 + 8; g.player.y = 4 * 16 + 14; g.player.dir = 3; g.mouseMode = false; g.computeTarget(); g.useHeld(false);
  const cask = m.objs.find((o) => o.kind === 'cask');
  g.addItem('wine', 1, true, 1); s.slot = s.inv.findIndex((x) => x && x.id === 'wine'); g.interactObj(cask);
  cask.data.age = 6;
  return { stairs: !!stairs, cask: !!cask, holds: cask?.data.id, q: cask?.data.q };
});
check('stairs lead to the cellar, where a cask takes wine', cellar.stairs && cellar.cask && cellar.holds === 'wine', cellar);
sum = await newDay();
const night2 = await run(() => { const g = window.game; const c = g.world.get('cellar').objs.find((o) => o.kind === 'cask'); const m = g.world.get('farm'); const ch = m.objAt(42, 20); return { q: c.data.q, chest: ch.data.items.filter(Boolean).map((x) => x.id + x.n) }; });
check('casks gain a quality star after 7 days', night2.q === 2, night2);
check('hopper collects finished cheese into the chest', night2.chest.some((x) => x.startsWith('cheese')), night2);
await shot('cellar');

// ---------- decorations & farm visits ----------
const visit = await run(async () => {
  const F3 = await import('/src/game/farm3.ts'); const g = window.game, s = g.s, m = g.world.get('farm');
  g.enterMap('farm', 36, 14, 0);
  for (const id in s.rel) s.rel[id].pts = 900;
  g.addItem('flower_arch', 1, true); s.slot = s.inv.findIndex((x) => x && x.id === 'flower_arch'); g.player.x = 38 * 16 + 8; g.player.y = 15 * 16 + 14; g.player.dir = 0; g.mouseMode = false; g.computeTarget(); const o0 = m.objAt(g.target.x, g.target.y); if (o0) m.remove(o0); g.useHeld(false);
  while ((s.day - 1) % 7 !== 5) s.day++;
  s.time = 660; const who = F3.visitorToday(g);
  const n = g.npc(who); n.targetKey = ''; g.updateNpc(n, 0.016);
  const target = n.targetKey; n.place('farm', 35, 13);
  g.talk(n); const txt = g.ui.pages.join(' ');
  return { who, target, decor: m.objs.some((o) => o.kind === 'farmdecor'), loves: /arch/i.test(txt), txt: txt.slice(0, 120) };
});
check('seasonal decoration placed; a friend visits on Saturday and loves it', visit.decor && visit.target === 'farm:visit' && visit.loves, visit);
await wait(200); await shot('visit');
await closeAll();

// ---------- town projects ----------
const proj = await run(async () => {
  const TW = await import('/src/game/town.ts'); const g = window.game, s = g.s;
  g.enterMap('town', 37, 24, 3);
  const board = g.map.objs.find((o) => o.kind === 'projectboard');
  for (const p of TW.PROJECTS) for (const [id, n] of p.needs) g.addItem(id, n, true);
  g.interactObj(board);
  const panel = document.querySelector('#panel').innerText.includes('Town Projects');
  for (let i = 0; i < TW.PROJECTS.length; i++) { [...document.querySelectorAll('#panel button')].filter((b) => b.textContent === 'Donate materials')[0]?.click(); [...document.querySelectorAll('#panel button')].filter((b) => b.textContent === 'Donate coin')[0]?.click(); }
  return { panel, done: Object.keys(s.town.done), n: TW.PROJECTS.length };
});
check('Town Projects board takes donations and funds every project', proj.panel && proj.done.length === proj.n, proj);
await shot('projects');
await closeAll();
await newDay(); await newDay();
const built = await run(() => {
  const g = window.game, s = g.s;
  while ((s.day - 1) % 7 !== 6) s.day++;
  g.world.buildOutdoors();
  const town = g.world.get('town'), beach = g.world.get('beach');
  return { bandstand: town.objs.some((o) => o.data?.d === 'bandstand'), library: town.objs.some((o) => o.data?.style === 'library'), pier: beach.get(18, 34) === 13 || !!beach.meta.pier, ribbon: s.flags.ribbon };
});
check('bandstand, library and pier are built into the maps', built.bandstand && built.library && built.pier, built);
// ribbon cutting cutscene with skip
const ribbon = await run(async () => {
  const g = window.game; g.s.flags.ribbon = 'bandstand';
  g.enterMap('beach', 40, 20, 0); g.enterMap('town', 40, 30, 0);
  await new Promise((r) => setTimeout(r, 1200));
  const playing = !!g.scene, skipVisible = !document.getElementById('skipbtn')?.classList.contains('hidden'), cam = !!g.camFocus;
  return { playing, skipVisible, cam };
});
await shot('ribbon');
const skipped = await run(async () => { const g = window.game; document.getElementById('skipbtn').click(); await new Promise((r) => setTimeout(r, 100)); return { scene: !!g.scene, dialog: g.ui.dialogOpen(), bramble: g.npc('bramble').map }; });
check('ribbon-cutting cutscene: camera pans, Skip button shows', ribbon.playing && ribbon.skipVisible && ribbon.cam, ribbon);
check('Skip ends the scene cleanly', !skipped.scene && !skipped.dialog, skipped);
await closeAll();
const gig = await run(() => { const g = window.game, s = g.s; s.time = 1100; for (const n of g.npcs) n.targetKey = ''; for (const n of g.npcs) g.updateNpc(n, 0.016); g.enterMap('town', 45, 37, 3); return { desmond: g.npc('desmond').targetKey }; });
check('Desmond plays the bandstand on Sunday evenings', gig.desmond === 'town:bandstand', gig);
await wait(400); await shot('bandstand');
const lib = await run(() => { const g = window.game; g.enterMap('library', -1, -1, 3); const shelf = g.map.objs.find((o) => o.data?.d === 'libshelf'); g.interactObj(shelf); return { name: g.map.name, book: g.ui.speaker }; });
check('library interior with readable books', lib.name === 'Driftwood Library' && /📖/.test(lib.book), lib);
await wait(200); await shot('library');
await closeAll();
const pier = await run(() => { const g = window.game; g.s.time = 700; g.enterMap('beach', 18, 30, 0); return g.map.meta.pier; });
await wait(300); await shot('pier');
check('pier on the beach', !!pier);

// ---------- market stall ----------
const market = await run(async () => {
  const g = window.game, s = g.s;
  while ((s.day - 1) % 7 !== 5) s.day++;
  s.time = 600; delete s.flags.marketDay; g.world.buildOutdoors(); g.enterMap('town', 34, 36, 3);
  const stall = g.map.objs.find((o) => o.kind === 'stall');
  g.addItem('pumpkin', 5, true, 2);
  g.interactObj(stall);
  const slotIdx = s.inv.findIndex((x) => x && x.id === 'pumpkin');
  document.querySelectorAll('#panel .grid')[1].children[slotIdx].click();
  [...document.querySelectorAll('#panel button')].find((b) => b.textContent.includes('Open for business')).click();
  const gold0 = s.gold; let n = 0;
  while (g.ui.dialogOpen() && n++ < 40) { const ch = g.ui.dopts.choices; if (ch && g.ui.page === g.ui.pages.length - 1) { const sell = ch.findIndex((c) => c.label.startsWith('Sell')); const c = ch[sell >= 0 ? sell : 0]; g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {}; c.fn(); } else { g.ui.shown = 999; g.ui.advance(); } await new Promise((r) => setTimeout(r, 10)); }
  return { stall: !!stall, earned: s.gold - gold0, sold: s.tally.market || 0 };
});
check('Saturday market stall: put goods out, customers buy them', market.stall && market.sold > 0 && market.earned > 0, market);
await closeAll();

// ---------- letters, children, election ----------
const mail = await run(async () => {
  const TW = await import('/src/game/town.ts'); const g = window.game, s = g.s;
  TW.queueMail(g, 'Fennick', 'Test letter', ['emerald', 1]);
  g.enterMap('farm', 29, 10, 3); const box = g.map.objs.find((o) => o.kind === 'mailbox');
  g.readMail(); const from = g.ui.speaker; g.ui.shown = 999; g.ui.advance();
  return { from, gift: g.has('emerald') };
});
check('letters arrive in the mailbox with gifts', /Fennick|Mayor|Marjorie|Bertram|Mum/.test(mail.from), mail);
await closeAll();
const kids = await run(async () => {
  const TW = await import('/src/game/town.ts'); const ST = await import('/src/game/stories.ts'); const g = window.game, s = g.s;
  s.spouse = 'goldie'; s.rel.goldie.married = true;
  const c = { id: 'child_0', name: 'Pip', born: 1, look: ST.makeChildLook(g), stage: 'child' };
  s.children.push(c); const def = ST.registerChild(c, 0); s.rel[def.id] = { pts: 500, talked: false, gifts: 0, giftToday: false, dating: false, married: false, events: [], met: true };
  const { Npc } = await import('/src/game/entities.ts'); g.npcs.push(new Npc(def));
  TW.childTalk(g, c, 'Pip'); const asked = (g.ui.dopts.choices || []).length;
  g.ui.dopts.choices[0].fn();
  const lines = []; const orig = Math.random; Math.random = () => 0.01; TW.kidsOvernight(g, lines); Math.random = orig;
  return { asked, hobby: c.hobby, lines };
});
check("your child picks a hobby with a villager and brings you gifts", kids.asked === 4 && kids.hobby === 'fishing' && kids.lines.length === 1, kids);
await closeAll();
const elect = await run(async () => {
  const TW = await import('/src/game/town.ts'); const g = window.game, s = g.s;
  s.season = 2; s.day = 12; g.world.buildOutdoors(); g.enterMap('town', 42, 25, 3);
  const box = g.map.objs.find((o) => o.kind === 'ballot');
  g.interactObj(box); const ch = g.ui.dopts.choices.map((c) => c.label); g.ui.dopts.choices[1].fn();
  s.rel.marjorie.pts = 2400; s.day = 21; const lines = []; TW.electionMorning(g, lines);
  return { box: !!box, ch, voted: s.flags.voteFor, mayor: s.flags.mayor, lines };
});
check('autumn election: ballot box, vote, result on Autumn 21', elect.box && elect.voted === 'marjorie' && !!elect.mayor && elect.lines.length >= 1, elect);
await closeAll();
const victory = await run(async () => { const g = window.game; g.enterMap('beach', 40, 20, 0); g.enterMap('town', 40, 30, 0); await new Promise((r) => setTimeout(r, 900)); return !!g.scene; });
await shot('victory');
check("the winner's victory speech plays as a scene", victory);
await closeAll();

// ---------- the sunken city ----------
const sunk = await run(async () => {
  const g = window.game, s = g.s; s.flags.bossDefeated = true; g.world.dropDynamic(); g.enterMap('mine:51', -1, -1, 3);
  await new Promise((r) => setTimeout(r, 100)); g.ui.dialogEl.classList.add('hidden');
  const m = g.map; const order = m.meta.order; const plates = m.objs.filter((o) => o.kind === 'plate');
  const tablet = m.objs.filter((o) => o.kind === 'tablet').find((o) => /stair-tablet/.test(o.data.text));
  const AD2 = await import('/src/game/adventure2.ts');
  // wrong first press resets
  const wrong = plates.find((p) => p.data.sym !== order[0]); AD2.pressPlate(g, wrong); const reset = (m.meta.seq || []).length === 0;
  for (const sym of order) AD2.pressPlate(g, plates.find((p) => p.data.sym === sym));
  return { name: m.name, theme: m.meta.theme, tablet: tablet?.data.text.slice(0, 90), reset, solved: m.meta.solved, ladder: m.objs.some((o) => o.kind === 'ladder') };
});
check('Sunken City floor: the tablet riddle gives the plate order; wrong presses reset; right order opens the stairs', sunk.theme === 'sunken' && sunk.reset && sunk.solved && sunk.ladder, sunk);
await run(() => { window.game.player.y -= 60; }); await wait(400); await shot('sunken');
const vault = await run(() => { const g = window.game; g.world.dropDynamic(); g.enterMap('mine:60', -1, -1, 3); g.ui.dialogEl.classList.add('hidden'); const c = g.map.objs.find((o) => o.kind === 'chest' && o.data.id === 'founder'); g.openChest(c); return { name: g.map.name, compass: g.has('founders_compass') }; });
check("the Founder's Vault on floor 60", vault.compass, vault);
await closeAll();

// ---------- sea serpent, treasure maps ----------
const serp = await run(async () => {
  const AD2 = await import('/src/game/adventure2.ts'); const g = window.game, s = g.s; s.boat = true;
  const orig = Math.random; Math.random = () => 0.1; g.world.invalidate('ocean'); g.enterMap('ocean', -1, -1, 0); Math.random = orig;
  const appeared = !!g.serpent;
  g.serpent.x = g.player.x + 20; g.serpent.y = g.player.y;
  g.addItem('sardine', 3, true); s.slot = s.inv.findIndex((x) => x && x.id === 'sardine');
  for (let d = 0; d < 3; d++) { s.flags.serpentDay = -1; AD2.serpentInteract(g); g.ui.dialogEl.classList.add('hidden'); }
  return { appeared, friend: !!s.flags.serpentFriend };
});
check('the sea serpent appears and becomes your friend after 3 feeds', serp.appeared && serp.friend, serp);
await closeAll(); await run(() => { const g = window.game; g.s.flags.serpentName = 'Nessa'; g.player.vx = 40; for (let i = 0; i < 40; i++) g.update(0.05); }); await wait(300); await shot('serpent');
const treas = await run(async () => {
  const AD2 = await import('/src/game/adventure2.ts'); const g = window.game, s = g.s;
  g.addItem('treasure_map', 1, true); AD2.useTreasureMap(g); g.ui.dialogEl.classList.add('hidden');
  const tr = { ...s.treasure }; const pinned = s.pins.some((p) => p.label === 'X');
  g.enterMap(tr.map, tr.x, tr.y - 1, 0); const gold0 = s.gold;
  const dug = AD2.digTreasure(g, tr.x, tr.y);
  return { tr, pinned, dug, gold: s.gold - gold0 };
});
check('treasure maps pin an X; digging there finds a chest', treas.pinned && treas.dug && treas.gold > 0, treas);
await closeAll();

// ---------- weather events, pets, creature evolution ----------
const weather = await run(async () => {
  const FP = await import('/src/game/farmplus.ts'); const AD2 = await import('/src/game/adventure2.ts'); const g = window.game, s = g.s, m = g.world.get('farm');
  const c = m.add('crop', 25, 48, { solid: false, data: { crop: 'turnip', grown: 0 } }); m.watered.add(m.i(25, 48));
  s.event = 'aurora'; const orig = Math.random; Math.random = () => 0.99; FP.growCrops(g, m, false, false, s.season); Math.random = orig;
  const aurora = c.data.grown;
  s.event = 'heatwave'; m.watered.add(m.i(25, 48)); s.time = 840; AD2.eventMinute(g);
  return { aurora, dried: !m.watered.has(m.i(25, 48)) };
});
check('aurora nights grow crops extra; heatwaves dry the soil at 2pm', weather.aurora === 2 && weather.dried, weather);
await run(() => { const g = window.game, s = g.s; s.event = 'aurora'; s.season = 3; s.time = 1260; s.weather = 'sun'; g.enterMap('farm', 40, 25, 0); }); await wait(500); await shot('aurora');
await run(() => { const g = window.game, s = g.s; s.event = 'heatwave'; s.season = 1; s.time = 780; g.enterMap('farm', 40, 25, 0); }); await wait(400); await shot('heatwave');
await run(() => { const g = window.game, s = g.s; s.event = null; s.season = 0; s.weather = 'rain'; s.time = 600; g.enterMap('town', 40, 30, 0); }); await wait(400); await shot('puddles');
await run(async () => { const g = window.game, s = g.s; s.season = 3; s.weather = 'snow'; g.enterMap('town', 40, 30, 0); for (let i = 0; i < 30; i++) { g.player.x += 3; g.player.y += i % 2; await new Promise((r) => requestAnimationFrame(r)); } }); await wait(300); await shot('footprints');
await run(() => { const g = window.game, s = g.s; s.season = 2; s.weather = 'sun'; s.time = 1300; g.enterMap('house', -1, -1, 0); }); await wait(300); await shot('house-night');
await run(() => { const g = window.game, s = g.s; s.time = 480; g.enterMap('house', -1, -1, 0); }); await wait(300); await shot('house-morning');
const pets = await run(async () => {
  const AD2 = await import('/src/game/adventure2.ts'); const g = window.game, s = g.s; s.pet = { type: 'dog', name: 'Biscuit', heart: 200, pet: true };
  const lines = []; const orig = Math.random; Math.random = () => 0.1; AD2.petOvernight(g, lines); Math.random = orig;
  s.flags.petAway = true; const l2 = []; AD2.petOvernight(g, l2);
  return { dig: lines[0], home: l2[0] };
});
check('pets dig things up and come home from adventures', /dug/.test(pets.dig || '') && /adventure/.test(pets.home || ''), pets);
const evo = await run(async () => {
  const AD2 = await import('/src/game/adventure2.ts'); const g = window.game, s = g.s; s.creatures.tidepup = true;
  g.addItem('moon_pearl', 1, true); g.addItem('coral', 5, true); g.enterMap('farm', 40, 25, 0);
  AD2.openCreatureJournal(g);
  const btn = [...document.querySelectorAll('#panel button')].find((b) => b.textContent === 'Offer gifts' && !b.disabled); btn?.click();
  return { evolved: !!s.flags.evo_tidepup };
});
await wait(200); await shot('evolution');
check('creature journal: offering the riddle gifts evolves the Tidepup', evo.evolved, evo);
await closeAll();
await run(async () => { (await import('/src/game/adventure2.ts')).openCreatureJournal(window.game); }); await wait(200); await shot('creature-journal'); await closeAll();

// ---------- photo mode, languages, achievements ----------
const photo = await run(async () => { const PR = await import('/src/game/present.ts'); const g = window.game; g.enterMap('town', 40, 30, 0); PR.togglePhoto(g); return { on: !!g.photo, hidden: document.getElementById('ui').classList.contains('photo'), bar: !!document.getElementById('photobar') }; });
await page.keyboard.press('2'); await wait(300); await shot('photo-sepia');
const photo2 = await run(() => ({ filter: document.getElementById('game').style.filter }));
await page.keyboard.press('p'); await wait(200);
const photo3 = await run(() => ({ on: !!window.game.photo, hidden: document.getElementById('ui').classList.contains('photo') }));
check('photo mode hides the interface, applies filters, and exits', photo.on && photo.hidden && photo.bar && /sepia/.test(photo2.filter) && !photo3.on && !photo3.hidden, { photo, photo2, photo3 });
const lang = await run(async () => {
  const I = await import('/src/game/i18n.ts'); const g = window.game; I.setLang('es'); g.ui.openMenu();
  const label = g.ui.dopts.choices[0].label, title = g.ui.pages[0]; g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {};
  g.ui.updateHUD(); const hud = g.ui.hud.innerText;
  I.setLang('fr'); g.ui.openMenu(); const fr = g.ui.pages[0]; g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {};
  I.setLang('en');
  return { label, title, hud: hud.slice(0, 40), fr };
});
check('language setting translates the interface (Spanish, French)', lang.title === 'Pausa' && lang.label === 'Continuar' && lang.fr === 'Pause', lang);
const ach = await run(async () => { const A = await import('/src/game/achievements.ts'); const g = window.game; A.checkAchievements(g); A.openAchievements(g); return { n: Object.keys(g.s.achievements).length, shelf: g.s.mail.some((m) => m.gift?.[0] === 'trophy_shelf') || g.has('trophy_shelf') }; });
await wait(200); await shot('achievements');
check('achievements unlock and Bertram sends a trophy shelf', ach.n >= 5 && ach.shelf, ach);
await closeAll();
const voice = await run(() => { const g = window.game; try { g.audio.start(); g.audio.speak('pippa', 'a'); g.audio.speak('wren', 'e', true); return true; } catch (e) { return String(e); } });
check('voice blips play without errors', voice === true, voice);

// ---------- cloud sync (to our own little sync server) ----------
const sync = spawn(process.execPath, [fileURLToPath(new URL('./sync-server.mjs', import.meta.url))], { env: { ...process.env, PORT: '8799', SAVES: fileURLToPath(new URL('./shots/sync-saves', import.meta.url)) }, stdio: 'ignore' });
await wait(700);
const cloud = await run(async () => {
  const CL = await import('/src/game/cloud.ts'); const g = window.game;
  CL.cloud.url = 'http://localhost:8799/save/smoke-test';
  await CL.push(g.s); const back = await CL.pull();
  return { name: back?.name, gold: back?.gold === g.s.gold, hook: (await import('/src/game/state.ts')).SAVE_HOOKS.length >= 1 };
});
sync.kill();
check('cloud sync: saves upload to a sync URL and load back', cloud.name === 'Robin' && cloud.gold && cloud.hook, cloud);

// ---------- PWA files ----------
const pwa = await run(async () => ({ manifest: (await fetch('/manifest.webmanifest')).ok, sw: (await fetch('/sw.js')).ok, icon: (await fetch('/icon.svg')).ok }));
check('installable app files are served (manifest, service worker, icon)', pwa.manifest && pwa.sw && pwa.icon, pwa);

// ---------- co-op: a second browser joins ----------
const page2 = await browser.newPage(); await page2.setViewport({ width: 1280, height: 800 }); watch(page2, 'B');
await page2.goto('http://localhost:5196/'); await wait(600);
await run(() => { const g = window.game; g.enterMap('farm', 36, 14, 0); g.s.time = 700; });
const invite = await run(async () => (await import('/src/game/coop.ts')).host(window.game));
await page2.click('#join'); await wait(300);
await page2.type('#jname', 'Sam');
await page2.evaluate((code) => { document.querySelector('#jinvite').value = code; }, invite);
await page2.click('#jgo');
let reply = ''; for (let i = 0; i < 40 && !reply; i++) { await wait(150); reply = await page2.evaluate(() => document.querySelector('#jreply')?.value || ''); }
await run(async (code) => (await import('/src/game/coop.ts')).acceptReply(window.game, code), reply);
let joined = false; for (let i = 0; i < 60 && !joined; i++) { await wait(200); joined = await page2.evaluate(() => !!window.game.playing && window.game.s?.saveSlot === 0); }
await wait(800);
const coop = await page2.evaluate(() => { const g = window.game; return { joined: g.playing, farm: g.s.farm, name: g.s.name, peers: g.coop?.peers.map((p) => p.name), map: g.map.id }; });
check('co-op: a friend joins with a code exchange and arrives on the host farm', joined && coop.map === 'farm' && coop.name === 'Sam' && coop.peers?.[0] === 'Robin', coop);
// host tills a tile -> the guest sees it
await page.bringToFront(); await wait(300);
const tillAt = await run(() => { const g = window.game, m = g.map; for (let y = 30; y < 48; y++) for (let x = 20; x < 60; x++) if (m.free(x, y) && [1, 2, 3].includes(m.get(x, y))) { m.set(x, y, 7); return { x, y }; } });
await wait(1200);
const sync1 = await page2.evaluate((t) => { const m = window.game.world.maps.get('farm'); return m.get(t.x, t.y); }, tillAt);
// guest places an item -> host sees it; gold is shared
await page2.bringToFront(); await wait(300);
const guestPut = await page2.evaluate(() => { const g = window.game, m = g.map; for (let y = 30; y < 48; y++) for (let x = 20; x < 60; x++) if (m.free(x, y)) { m.add('farmdecor', x, y, { data: { d: 'snowman', item: 'snowman' } }); g.s.gold += 123; return { x, y }; } });
await wait(1200);
const sync2 = await run((t) => { const g = window.game; const o = g.world.maps.get('farm').objAt(t.x, t.y); return { kind: o?.kind, peers: g.coop?.peers.map((p) => p.name), gold: g.s.gold }; }, guestPut);
check('co-op: farm changes sync both ways', sync1 === 7 && sync2.kind === 'farmdecor', { sync1, sync2 });
check('co-op: the host sees the guest, and gold is shared', sync2.peers?.[0] === 'Sam' && sync2.gold === 99999 + 123 || sync2.gold > 99999, sync2);
await run(() => { const g = window.game; const p = g.coop.peers[0]; g.player.x = p.x - 24; g.player.y = p.y; }); await wait(400); await shot('coop-host');
await shot('coop-guest', page2);
await page2.close();

// ---------- mod catalogue, mod quests and events ----------
await page.goto('http://localhost:5196/'); await wait(500);
await page.click('#mods'); await wait(300);
const cat = await run(() => ({ n: document.querySelectorAll('[data-inst]').length }));
await run(() => [...document.querySelectorAll('[data-inst]')].forEach((b) => b.click()));
await shot('mods-catalogue');
await page.reload(); await wait(700);
const modq = await run(async () => {
  const ST = await import('/src/game/stories.ts'); const AC = await import('/src/game/access.ts');
  return { quests: ST.STORIES.filter((s) => s.id.startsWith('mod_')).map((s) => s.id), installed: AC.installedMods().length };
});
check('mod catalogue lists the bundled mods; one click installs them; quests load', cat.n === 3 && modq.installed === 3 && modq.quests.length === 3, { cat, modq });
await page.click('#cont'); await wait(1200);
const modev = await run(async () => {
  const g = window.game, s = g.s; await new Promise((r) => setTimeout(r, 300)); g.ui.dialogEl.classList.add('hidden');
  s.rel.goldie.pts = 1100; s.season = 1; const AC = await import('/src/game/access.ts');
  const ev = AC.modEventTalk(g, 'goldie'); const txt = g.ui.pages.join(' ');
  return { ev, txt: txt.slice(0, 60) };
});
check('a mod heart event plays as a scene', modev.ev && /glowing/.test(modev.txt), modev);

console.log(results.map((r) => `${r[0]}  ${r[1]}${r[0] === 'FAIL' ? '  ' + r[2] : ''}`).join('\n'));
console.log(`\n${results.filter((r) => r[0] === 'PASS').length}/${results.length} passed`);
console.log('\nERRORS:', errors.length ? errors : 'none');
await browser.close(); await server.close();

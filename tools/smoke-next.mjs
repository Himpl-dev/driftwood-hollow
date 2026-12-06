// Headless test for the fourth batch of features: cold frames & shade cloth, seed saving & heirlooms, irrigation,
// the mushroom cave & tappers, farm reputation, animal breeding & the County Fair, villager life changes, Briar the
// rival, the café lunch rush, the Hollow Herald, tourists & the guest house, new generations, the underwater
// kingdom, sky islands, lighthouse rescues, fossils, the monster codex, constellations, translations, speech,
// dynamic seasons, close-ups, accessibility, the replay theatre, 4-player co-op with shared friendships and a
// TURN relay, the mod editor, daily backups, performance mode and the balance tests.   Run: node tools/smoke-next.mjs
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CHROME = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && fs.existsSync(p));
const out = new URL('./shots/', import.meta.url); fs.mkdirSync(out, { recursive: true });
const PORT = 5194;
const server = await createServer({ server: { port: PORT }, logLevel: 'error' }); await server.listen();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: [...(process.env.CI ? ['--no-sandbox'] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 800 });
const errors = [];
const watch = (p, tag) => { p.on('pageerror', (e) => errors.push(`${tag} pageerror: ${e.message}\n${(e.stack || '').split('\n').slice(0, 3).join('\n')}`)); p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(`${tag} console: ${m.text()}`); }); };
watch(page, 'A');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (n, p = page) => p.screenshot({ path: fileURLToPath(new URL('n-' + n + '.png', out)) });
const run = (fn, ...a) => page.evaluate(fn, ...a);
const results = [];
const check = (name, ok, info = '') => results.push([ok ? 'PASS' : 'FAIL', name, typeof info === 'string' ? info : JSON.stringify(info)]);
const closeAll = (p = page) => p.evaluate(() => { const g = window.game, u = g.ui; u.closePanel(); u.dialogEl.classList.add('hidden'); u.dopts = {}; u.summaryEl.classList.add('hidden'); g.transitioning = false; u.fade(false); if (g.scene) { g.scene = null; g.camFocus = null; } g.sceneSkip = null; });
const newDay = () => run(() => new Promise((res) => { const g = window.game; g.newDay(false); setTimeout(() => { g.ui.summaryEl.classList.add('hidden'); g.ui.fade(false); g.transitioning = false; res(g.ui.summaryEl.innerText); }, 1300); }));

async function startGame(p, name = 'Robin') {
  await p.goto(`http://localhost:${PORT}/`); await p.evaluate(() => localStorage.clear()); await p.reload(); await wait(500);
  await p.click('#newg'); await wait(250); await p.click('[data-a="new"][data-n="1"]'); await wait(300);
  await p.type('#pname', name); await p.click('#start'); await wait(1000);
  await p.evaluate(() => { const g = window.game; g.cutscene = null; g.train = null; g.hidePlayer = false; g.s.flags.intro = false; g.npc('bramble').freeze = 0; for (const id in g.s.rel) g.s.rel[id].met = true; g.s.flags.gotTools = true; ['hoe', 'can', 'axe', 'pick', 'scythe', 'rod', 'sword'].forEach((t, i) => (g.s.inv[i] = { id: t, n: 1 })); g.s.gold = 99999; g.s.invSize = 36; g.s.tools.pick = 3; g.s.flags.tut = -1; });
  await closeAll(p);
}
await startGame(page);
// a helper inside the page: clear a strip of grass on the farm and return free tiles
await run(() => { window.freeTiles = (m, n, y0 = 30) => { const out = []; for (let y = y0; y < m.h - 3 && out.length < n; y++) for (let x = 12; x < m.w - 12 && out.length < n; x++) if (m.free(x, y) && [1, 2, 11, 21].includes(m.get(x, y)) && !m.warpAt(x, y)) out.push({ x, y }); return out; }; });

// ======================= FARMING =======================
const frost = await run(async () => {
  const F4 = await import('/src/game/farm4.ts'); const g = window.game, s = g.s, m = g.world.get('farm');
  s.season = 0; s.day = 3; g.enterMap('farm', 30, 20, 0);
  const [a, b] = window.freeTiles(m, 2);
  for (const t of [a, b]) m.set(t.x, t.y, 9);
  const ca = m.add('crop', a.x, a.y, { solid: false, data: { crop: 'potato', grown: 3 } });
  const cb = m.add('crop', b.x, b.y, { solid: false, data: { crop: 'potato', grown: 3 } });
  g.addItem('cold_frame', 1, true); g.s.slot = s.inv.findIndex((x) => x?.id === 'cold_frame'); g.target = a; g.useHeld(false);
  s.flags.frostTonight = true; const orig = Math.random; Math.random = () => 0.3; const lines = []; F4.overnight(g, m, lines); Math.random = orig;
  // shade cloth keeps soil damp at the heatwave's peak
  g.addItem('shade_cloth', 1, true); g.s.slot = s.inv.findIndex((x) => x?.id === 'shade_cloth'); g.target = b; g.useHeld(false);
  s.event = 'heatwave'; s.time = 841; m.watered.clear(); F4.onMinute(g); s.event = null;
  return { covered: ca.data.cover, framed: ca.data.grown, open: cb.data.grown, cloth: cb.data.cover, damp: m.watered.has(m.i(b.x, b.y)), lines };
});
check('cold frames shield crops from a frost snap; uncovered crops are set back', frost.covered === 'frame' && frost.framed === 3 && frost.open === 2, frost);
check('shade cloth keeps a crop damp through the heatwave', frost.cloth === 'cloth' && frost.damp, frost);
const seeds = await run(async () => {
  const F4 = await import('/src/game/farm4.ts'); const g = window.game, s = g.s, m = g.world.get('farm');
  const [t, t2] = window.freeTiles(m, 2, 34); m.set(t.x, t.y, 9); m.set(t2.x, t2.y, 9);
  const c = m.add('crop', t.x, t.y, { solid: false, data: { crop: 'turnip', grown: 99 } });
  for (let i = 0; i < 3; i++) F4.overnight(g, m, []);
  g.enterMap('farm', t.x, t.y - 1, 0);
  const before = g.count('turnip_seed'); const orig = Math.random; Math.random = () => 0.05; g.harvest(c); Math.random = orig;
  const heir = s.inv.find((x) => x?.id === 'turnip_seed' && x.q);
  const got = g.count('turnip_seed') - before;
  s.slot = s.inv.indexOf(heir); g.target = t2; g.plant('turnip_seed');
  const planted = m.objAt(t2.x, t2.y);
  return { seeded: true, got, heir: !!heir, heirCrop: !!planted?.data?.heirloom };
});
check('ripe crops left 3 nights go to seed; harvesting gives seeds and sometimes an heirloom', seeds.got >= 2 && seeds.heir, seeds);
check('planting an heirloom seed grows an heirloom crop', seeds.heirCrop, seeds);
const ditch = await run(async () => {
  const F4 = await import('/src/game/farm4.ts'); const FP = await import('/src/game/farmplus.ts'); const g = window.game, s = g.s, m = g.world.get('farm');
  let start = null;
  for (let y = 1; y < m.h - 1 && !start; y++) for (let x = 1; x < m.w - 1 && !start; x++) if (FP.isFreshWater(m, x, y)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!start && m.free(nx, ny) && [1, 2, 11, 21, 3].includes(m.get(nx, ny)) && !m.warpAt(nx, ny) && m.free(nx + dx, ny + dy) && [1, 2, 11, 21, 3].includes(m.get(nx + dx, ny + dy))) start = { x: nx, y: ny, dx, dy }; }
  if (!start) return { start };
  g.enterMap('farm', start.x - start.dx, start.y - start.dy, 0);
  g.addItem('spade', 1, true); s.slot = s.inv.findIndex((x) => x?.id === 'spade');
  g.target = { x: start.x, y: start.y }; g.useHeld(false); g.player.toolT = 0;
  const far = { x: start.x + start.dx, y: start.y + start.dy };
  // the tile beside the ditch gets tilled and watered next morning
  const side = [[start.dy, start.dx], [-start.dy, -start.dx]].map(([a, b]) => ({ x: start.x + a, y: start.y + b })).find((p) => m.free(p.x, p.y) && [1, 2, 11, 21, 3].includes(m.get(p.x, p.y)));
  if (side) { m.set(side.x, side.y, 9); m.watered.clear(); }
  const n = F4.irrigate(m);
  return { tile: m.get(start.x, start.y), n, watered: side ? m.watered.has(m.i(side.x, side.y)) : null, far: m.get(far.x, far.y) };
});
check('the Channel Spade digs a ditch from fresh water, which waters tilled soil beside it', ditch.tile === 27 && ditch.n >= 1 && ditch.watered, ditch);
const mush = await run(async () => {
  const F4 = await import('/src/game/farm4.ts'); const g = window.game, s = g.s;
  s.cellarLvl = 1; s.mushcaveLvl = 1; g.world.invalidate('cellar'); g.world.invalidate('mushcave');
  const cel = g.world.get('cellar'); const warp = cel.warps.find((w) => w.to === 'mushcave');
  g.enterMap('mushcave', -1, -1, 3); const cave = g.map;
  g.addItem('mushroom_log', 1, true); s.slot = s.inv.findIndex((x) => x?.id === 'mushroom_log'); g.target = { x: 4, y: 4 }; g.useHeld(false);
  const log = cave.objAt(4, 4);
  F4.overnight(g, g.world.get('farm'), []); F4.overnight(g, g.world.get('farm'), []);
  const ready = log?.data.ready; const before = g.count('mushroom') + g.count('chanterelle') + g.count('truffle');
  g.interactObj(log);
  const back = cave.warps.find((w) => w.to === 'cellar');
  return { warp: !!warp, back: !!back, log: log?.kind, ready, got: g.count('mushroom') + g.count('chanterelle') + g.count('truffle') - before };
});
check('the Mushroom Cave opens off the cellar; logs sprout mushrooms every 2 nights', mush.warp && mush.back && mush.log === 'mushlog' && !!mush.ready && mush.got >= 1, mush);
await run(() => window.game.enterMap('farm', 30, 20, 0));
const tap = await run(async () => {
  const F4 = await import('/src/game/farm4.ts'); const g = window.game, s = g.s, m = g.world.get('farm');
  s.season = 0; s.day = 2;
  let tree = m.objs.find((o) => o.kind === 'tree' && o.data.t !== 'palm');
  if (!tree) { const [t] = window.freeTiles(m, 1, 14); tree = m.add('tree', t.x, t.y, { hp: 8, data: { t: 'oak' } }); }
  g.enterMap('farm', tree.x, tree.y + 1, 3);
  g.addItem('tapper', 1, true); s.slot = s.inv.findIndex((x) => x?.id === 'tapper'); g.target = { x: tree.x, y: tree.y }; g.useHeld(false);
  F4.overnight(g, m, []); F4.overnight(g, m, []);
  const ready = tree.data.tap?.ready; g.interactObj(tree);
  return { tapped: !!tree.data.tap, ready, syrup: g.count('maple_syrup') };
});
check('a tapper on a farm tree fills with syrup (every 2 days in early spring)', tap.tapped && tap.ready && tap.syrup === 1, tap);
const rep = await run(async () => {
  const F4 = await import('/src/game/farm4.ts'); const g = window.game, s = g.s;
  const r0 = { ...F4.computeRep(g) && s.rep }; s.tally.iridium = 60; s.stats.earned = 400000;
  const m = g.world.get('farm'); for (const t of window.freeTiles(m, 10, 16)) m.add('farmdecor', t.x, t.y, { data: { d: 'flower_arch', item: 'flower_arch' } });
  const up = F4.computeRep(g); const mult = F4.repMult(s, 'turnip');
  F4.openRep(g); const panel = document.querySelector('#panel').innerText;
  return { score: s.rep.score, tier: s.rep.tier, parts: s.rep.parts, mult, up, panel: /Reputation/.test(panel) };
});
check('farm reputation scores quality, beauty and variety; famous farms get better prices', rep.panel && rep.score > 0 && rep.tier >= 2 && rep.mult > 1, rep);
await shot('reputation'); await closeAll();
const breed = await run(async () => {
  const F4 = await import('/src/game/farm4.ts'); const g = window.game, s = g.s;
  s.barnLvl = 2; s.animals = [];
  s.animals.push({ id: 1, type: 'cow', name: 'Daisy', home: 'barn', heart: 900, fed: true, pet: true, produce: null, days: 0, traits: ['glossy'] });
  s.animals.push({ id: 2, type: 'cow', name: 'Bluebell', home: 'barn', heart: 800, fed: true, pet: false, produce: null, days: 0, traits: ['hardy'] });
  s.nextAnimalId = 3;
  const shown = F4.animalMenu(g, s.animals[0]);
  g.ui.dopts.choices[0].fn();
  const expecting = !!s.animals[0].expecting;
  for (let i = 0; i < 5; i++) { s.day++; F4.breedOvernight(g, []); }
  const baby = s.animals.find((a) => a.id === 3);
  return { shown, expecting, baby: baby && { name: baby.name, traits: baby.traits, type: baby.type } };
});
check('two animals who adore you can be paired; 5 days later a baby arrives with inherited traits', breed.shown && breed.expecting && breed.baby?.type === 'cow' && Array.isArray(breed.baby.traits), breed);
await closeAll();
const fair = await run(async () => {
  const F4 = await import('/src/game/farm4.ts'); const g = window.game, s = g.s;
  s.season = 1; s.day = 20; s.time = 600;
  const talked = F4.fairTalk(g, 'farley'); const chose = g.ui.dopts.choices?.length;
  g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {};
  const place = F4.judgeFair(g, s.animals[0], () => 0.99);
  return { talked, chose, place, rosette: g.has('county_rosette') };
});
check('the County Fair (Summer 20): Farley judges your best animal against Briar and the rest', fair.talked && fair.chose >= 2 && fair.place >= 1, fair);
await closeAll();

// ======================= TOWN =======================
const briar = await run(async () => {
  const g = window.game, s = g.s; s.season = 1; s.day = 3; s.time = 700;
  g.world.buildOutdoors(); const town = g.world.get('town');
  const npc = g.npc('briar'); const key = g.scheduleTarget(npc);
  return { exists: !!npc, key, spot: !!town.spots.briar, plot: town.objs.some((o) => o.kind === 'briarplot'), rel: !!s.rel.briar };
});
check('Briar the rival farmer lives across the river, with a farm plot and a schedule', briar.exists && briar.spot && briar.plot && briar.rel && /briar/.test(briar.key), briar);
const life = await run(async () => {
  const TW3 = await import('/src/game/town3.ts'); const g = window.game, s = g.s;
  s.rel.ellis.pts = 1300; s.rel.ellis.talked = false;
  const played = TW3.lifeTalk(g, g.npc('ellis')); g.ui.dopts.choices[0].fn();
  g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {};
  for (let i = 0; i < 3; i++) TW3.onGift(g, 'hob', 'sunbell');
  s.time = 480; const hobAt = g.scheduleTarget(g.npc('hob'));
  s.time = 700; s.rel.ellis.talked = false; TW3.lifeTalk(g, g.npc('ellis')); g.ui.dopts.choices[0].fn();
  const shop = document.querySelector('#panel')?.innerText || '';
  return { played, ellis: s.life.ellis, hob: s.life.hob, hobAt, shop: /Gallery/.test(shop) };
});
check("villagers' lives change with your choices (Ellis opens a gallery, Hob takes up gardening)", life.played && life.ellis === 'gallery' && life.shop && life.hob === 'garden' && life.hobAt === 'town:hobgarden', life);
await shot('gallery'); await closeAll();
const rush = await run(async () => {
  const TW3 = await import('/src/game/town3.ts'); const g = window.game, s = g.s;
  g.enterMap('cafe', -1, -1, 3); s.time = 700;
  TW3.startRush(g);
  const panel = g.ui.panelKind;
  const o = document.querySelectorAll('#panel .shoprow').length;
  // stock the first two dishes and serve them
  const before = s.gold;
  const orders = [...document.querySelectorAll('#panel .shoprow b')].map((b) => b.textContent);
  return { panel, rows: o, orders, before };
});
const rush2 = await run(async (r) => {
  const TW3 = await import('/src/game/town3.ts'); const ITEMS = (await import('/src/data/items.ts')).ITEMS; const g = window.game, s = g.s;
  const ids = Object.values(ITEMS).filter((i) => r.orders.includes(i.name)).map((i) => i.id);
  for (const id of ids) g.addItem(id, 2, true);
  const ok = [TW3.serve(g, 0), TW3.serve(g, 1)];
  const earned = s.gold - r.before;
  TW3.endRush(g);
  return { ok, earned, said: g.ui.pages[0] || '' };
}, rush);
check("Clem's lunch rush: timed orders you cook and serve for pay and tips", rush.panel === 'rush' && rush.rows >= 4 && rush2.ok.every(Boolean) && rush2.earned > 0, { rush, rush2 });
await closeAll();
const herald = await run(async () => {
  const TW3 = await import('/src/game/town3.ts'); const g = window.game, s = g.s;
  TW3.news(g, 'Test headline: giant turnip found!');
  const lines = []; TW3.weeklyHerald(g, lines); TW3.openHerald(g);
  return { lines, issues: s.herald.length, panel: document.querySelector('#panel').innerText };
});
check('the Hollow Herald prints a weekly paper with your news, gossip and the weather', herald.issues >= 1 && /HOLLOW HERALD/.test(herald.panel) && /giant turnip/.test(herald.panel), herald);
await shot('herald'); await closeAll();
const tour = await run(async () => {
  const TW3 = await import('/src/game/town3.ts'); const g = window.game, s = g.s;
  s.season = 1; s.time = 660; g.enterMap('beach', -1, -1, 0);
  const n = g.tourists.length; const t = g.tourists[0];
  if (t) { g.player.x = t.x + 14; g.player.y = t.y; g.player.dir = 1; g.target = { x: Math.floor(t.x / 16), y: Math.floor((t.y - 2) / 16) }; }
  g.addItem('melon', 1, true); s.slot = s.inv.findIndex((x) => x?.id === 'melon');
  const gold = s.gold; const talked = TW3.touristTalk(g);
  return { n, talked, sold: s.gold > gold };
});
check('summer tourists wander the beach and buy local produce you hand them', tour.n >= 2 && tour.talked && tour.sold, tour);
await run(() => { const g = window.game; g.player.x = g.tourists[0]?.x - 30 || g.player.x; }); await closeAll(); await shot('tourists');
const gh = await run(async () => {
  const TW3 = await import('/src/game/town3.ts'); const TW = await import('/src/game/town.ts'); const g = window.game, s = g.s;
  const abs = (s.year - 1) * 112 + s.season * 28 + s.day; s.town.done.guesthouse = abs;
  const gold = s.gold; const lines = []; const orig = Math.random; Math.random = () => 0.3; TW3.guestHouseNight(g, lines); Math.random = orig;
  g.world.buildOutdoors(); const town = g.world.get('town');
  return { project: TW.PROJECTS.some((p) => p.id === 'guesthouse'), earned: s.gold - gold, reviews: s.reviews.length, building: town.objs.some((o) => o.data?.guesthouse), lines };
});
check('the guest house (a town project) earns from overnight guests, who leave reviews', gh.project && gh.earned > 0 && gh.reviews >= 1 && gh.building, gh);
const gen = await run(async () => {
  const TW3 = await import('/src/game/town3.ts'); const ST = await import('/src/game/stories.ts'); const g = window.game, s = g.s;
  const abs = (s.year - 1) * 112 + s.season * 28 + s.day;
  s.year += 2; const c = { id: 'child_0', name: 'Pip', born: abs - 1, look: ST.makeChildLook(g), stage: 'child' };
  s.children = [c]; s.spouse = 'goldie'; s.rel.goldie.married = true;
  const grown = TW3.isGrown(s, c); const talked = TW3.grownTalk(g, c, 'Pip'); g.ui.dopts.choices[0].fn();
  const role = s.flags.childRole?.child_0;
  const ns = TW3.newGeneration(s, 'child_0');
  s.year -= 2;
  return { grown, talked, role, name: ns.name, gen: ns.gen, kids: ns.children.length, spouse: ns.spouse, gold: ns.gold, mail: ns.mail.at(-1)?.from };
});
check('grown-up children take on farm jobs, and can inherit the farm in a new generation', gen.grown && gen.talked && gen.role === 'fields' && gen.name === 'Pip' && gen.gen === 2 && gen.kids === 0 && !gen.spouse && gen.mail === 'Robin', gen);
await run(() => { const s = window.game.s; s.children = []; s.spouse = null; s.rel.goldie.married = false; s.flags.childRole = {}; });
await closeAll();

// ======================= ADVENTURE =======================
const kingdom = await run(async () => {
  const AD3 = await import('/src/game/adventure3.ts'); const g = window.game, s = g.s;
  s.boat = true; s.flags.serpentFriend = true; s.flags.serpentFed = 6; s.flags.serpentName = 'Nessa';
  g.enterMap('ocean', -1, -1, 0);
  g.serpent = { x: g.player.x + 20, y: g.player.y, vx: 0, vy: 0, t: 0, gift: 99 };
  const offered = AD3.serpentTalk(g); g.ui.dopts.choices[0].fn();
  await new Promise((r) => setTimeout(r, 900)); g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {};
  const m = g.map; g.oxygen = 5; g.update(1); const air = g.oxygen;
  // the clams: watch the hint order by asking the module, then open them in that order
  const order = [];
  for (let t = 0; t < 5; t++) { m.meta.hintT = t * 0.9 + 0.01; AD3.tick(g, 0); order.push(m.objs.find((o) => o.kind === 'clamlight' && o.data.hint)?.data.i); }
  for (const i of order) g.interactObj(m.objs.find((o) => o.kind === 'clamlight' && o.data.i === i));
  g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {};
  const gate = m.objs.some((o) => o.kind === 'reefgate');
  g.interactObj(m.objs.find((o) => o.kind === 'throne'));
  return { offered, map: m.id, air, order, gateOpen: !gate, crown: g.has('tide_crown'), pearl: g.has('kingdom_pearl') };
});
check('a fully trusting serpent carries you to the underwater kingdom (with endless air)', kingdom.offered && kingdom.map === 'kingdom' && kingdom.air === 5, kingdom);
check('the kingdom: sing with the clams to open the gate, then claim the Tide Crown', kingdom.gateOpen && kingdom.crown && kingdom.pearl, kingdom);
await closeAll(); await run(() => { const g = window.game; g.player.x = 16 * 16; g.player.y = 16 * 16; }); await wait(200); await shot('kingdom');
const sky = await run(async () => {
  const g = window.game, s = g.s;
  const AD4 = await import('/src/game/adventure4.ts'); while (AD4.skyStormy(g)) s.day++; // storms keep the balloon grounded
  g.enterMap('farm', 30, 20, 0); s.weather = 'sun'; s.time = 700;
  const m = g.map; const [t] = window.freeTiles(m, 1, 18); m.objAt(t.x + 1, t.y) && m.remove(m.objAt(t.x + 1, t.y));
  g.addItem('balloon', 1, true); s.slot = s.inv.findIndex((x) => x?.id === 'balloon'); g.target = t; g.useHeld(false);
  const b = m.objs.find((o) => o.kind === 'balloon');
  g.interactObj(b); g.ui.dopts.choices[0].fn();
  await new Promise((r) => setTimeout(r, 900));
  const sm = g.map; const chest = sm.objs.find((o) => o.kind === 'skychest');
  const bridges = sm.tiles.filter((x) => x === 12).length;
  if (chest) g.interactObj(chest);
  return { placed: !!b, map: sm.id, bridges, chest: !!chest, items: sm.objs.filter((o) => o.kind === 'forage').length };
});
check('the hot-air balloon flies to floating sky islands on a clear day', sky.placed && /^sky:/.test(sky.map) && sky.bridges > 0 && sky.chest && sky.items > 0, sky);
await closeAll(); await wait(200); await shot('sky-islands');
const rescue = await run(async () => {
  const AD3 = await import('/src/game/adventure3.ts'); const g = window.game, s = g.s;
  s.flags.lampLit = true; s.time = 1250;
  g.enterMap('beach', -1, -1, 0);
  const asked = AD3.lampInteract(g); g.ui.dopts.choices[0].fn();
  const R = AD3.rescue;
  for (const b of R.boats) for (let i = 0; i < 40 && !b.done; i++) { R.beam = b.ang; AD3.stepRescue(0.1); } // keep the beam on each boat, as a player would
  const done = R.boats.filter((b) => b.done === 1).length;
  await new Promise((r) => setTimeout(r, 200));
  return { asked, done, log: s.logbook.length, panel: g.ui.panelKind, mail: s.mail.length, boats: R.boats.map((b) => [+b.ang.toFixed(2), +b.found.toFixed(2), b.done, +b.left.toFixed(1)]) };
});
check('lighthouse rescues: turn the lamp to guide lost boats home, logged in the logbook', rescue.asked && rescue.done >= 3 && rescue.log >= 3, rescue);
await closeAll();
const fossil = await run(async () => {
  const AD3 = await import('/src/game/adventure3.ts'); const { FOSSIL_PARTS } = await import('/src/data/items.ts'); const g = window.game, s = g.s;
  g.world.buildOutdoors(); const mt = g.world.get('mountain'); g.enterMap('mountain', -1, -1, 0);
  const digs = g.map.objs.filter((o) => o.kind === 'fossildig');
  const orig = Math.random; Math.random = () => 0.1; for (const d of digs) AD3.digFossil(g, d); Math.random = orig;
  const found = FOSSIL_PARTS.filter((id) => g.has(id)).length;
  for (const id of FOSSIL_PARTS) if (!g.has(id)) g.addItem(id, 1, true);
  const done = AD3.fossilTalk(g);
  return { digs: digs.length, found, done, skeleton: s.flags.skeleton, model: g.has('fossil_skeleton'), spot: !!mt.spots.fossils };
});
check('the mountain fossil site: dig up bones and Mortimer assembles the skeleton', fossil.digs === 6 && fossil.found >= 1 && fossil.done && fossil.skeleton && fossil.model, fossil);
await closeAll();
const codex = await run(async () => {
  const AD3 = await import('/src/game/adventure3.ts'); const g = window.game, s = g.s;
  g.world.invalidate('mine:3'); g.enterMap('mine:3', -1, -1, 0);
  const seenTypes = Object.keys(s.codex);
  // put a dust puff right next to us and calm it with sap
  g.enemies.push({ type: 'puff', x: g.player.x + 12, y: g.player.y, hp: 4, maxHp: 4, speed: 0, dmg: 0, hurt: 0, kx: 0, ky: 0, wander: 9, wx: 0, wy: 0 });
  g.addItem('sap', 1, true); s.slot = s.inv.findIndex((x) => x?.id === 'sap'); g.target = { x: -5, y: -5 };
  const calmed = AD3.calmEnemy(g);
  AD3.openCodex(g); const panel = document.querySelector('#panel').innerText;
  return { seenTypes, calmed, codex: s.codex.puff, panel: /Dust Puff/.test(panel) };
});
check('the monster codex records what you meet; some monsters can be calmed with a gift', codex.calmed && codex.codex?.calmed === 1 && codex.panel, codex);
await shot('codex'); await closeAll();
const stars = await run(async () => {
  const AD3 = await import('/src/game/adventure3.ts'); const g = window.game, s = g.s;
  g.enterMap('house', -1, -1, 0); s.time = 1300;
  g.addItem('stardust', 6, true);
  // draw the first constellation with real clicks through the star chart
  AD3.openStarChart(g, 'goose');
  const cv = document.querySelector('#panel canvas'); const r = cv.getBoundingClientRect();
  const c = AD3.CONSTELLATIONS.find((x) => x.id === 'goose');
  const click = (i) => cv.dispatchEvent(new MouseEvent('click', { clientX: r.left + c.stars[i][0] * r.width, clientY: r.top + c.stars[i][1] * r.height }));
  for (const [a, b] of c.edges) { click(a); click(b); }
  const first = s.constellations.includes('goose');
  for (const k of AD3.CONSTELLATIONS) AD3.completeConstellation(g, k.id);
  await new Promise((res) => setTimeout(res, 500));
  return { first, n: s.constellations.length, lumi: !!s.creatures.lumiwing, wren: s.life.wren };
});
check('constellations: join the stars with stardust; all six reveal the Lumiwing', stars.first && stars.n === 6 && stars.lumi && stars.wren === 'stars', stars);
await shot('lumiwing'); await closeAll();

// ======================= PRESENTATION =======================
const lang = await run(async () => {
  const I = await import('/src/game/i18n.ts'); const { itemName } = await import('/src/data/items.ts'); const g = window.game;
  I.setLang('es');
  const names = [itemName('turnip'), itemName('turnip_seed'), itemName('cold_frame')];
  g.enterMap('town', 40, 30, 0); g.ui.dialog('Pippa', g.npc('pippa').def.intro, { portrait: '_' }); const said = g.ui.pages[0];
  g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {};
  g.ui.openHelp(); const help = document.querySelector('#panel').innerText.slice(0, 80);
  I.setLang('fr'); const fr = itemName('pumpkin');
  I.setLang('en');
  return { names, said: said.slice(0, 80), help, fr };
});
check('translations cover item names, villager dialogue and the help page (Spanish & French)', lang.names[0] === 'Nabo' && lang.names[1] === 'Semillas de Nabo' && /Ultramarinos/.test(lang.said) && /Controles/.test(lang.help) && lang.fr === 'Citrouille', lang);
await closeAll();
const speech = await run(async () => {
  const g = window.game; const spoken = [];
  window.speechSynthesis.speak = (u) => spoken.push(u.text); window.speechSynthesis.cancel = () => {};
  g.settings.speech = true; g.talk(g.npc('pippa'));
  g.settings.speech = false;
  return { spoken };
});
check('optional spoken first line: villagers say their opening line aloud', speech.spoken.length === 1 && speech.spoken[0].length > 5, speech);
await closeAll();
const season = await run(async () => {
  const A = await import('/src/render/art.ts'); const g = window.game, s = g.s;
  s.season = 2; s.day = 27;
  const k = A.seasonBlend(s); let next = 0;
  for (let i = 0; i < 200; i++) if (A.treeSeason({ season: 2, s, t: 0, night: false, frame: 0 }, { x: i, y: i * 3 }) === 3) next++;
  s.day = 10; const k2 = A.seasonBlend(s);
  return { k, next, k2 };
});
check('dynamic seasons: in the last days of a season, more and more trees turn', season.k > 0.5 && season.next > 80 && season.next < 200 && season.k2 === 0, season);
await run(() => { const g = window.game; g.s.season = 2; g.s.day = 27; g.world.buildOutdoors(); g.enterMap('forest', -1, -1, 0); }); await closeAll(); await wait(300); await shot('dynamic-season');
const close = await run(async () => {
  const g = window.game, s = g.s; s.season = 1; s.day = 5;
  g.enterMap('beach', -1, -1, 0);
  const n = g.npc('goldie'); n.place('beach', g.ptile().x + 1, g.ptile().y); s.rel.goldie.pts = 1100; s.rel.goldie.events = []; s.rel.goldie.talked = false;
  g.talk(n);
  await new Promise((r) => setTimeout(r, 300));
  const el = document.querySelector('.closeup canvas');
  return { closeup: !!el, events: s.rel.goldie.events };
});
check('heart events show an animated full-size close-up portrait', close.closeup && close.events.length >= 1, close);
await shot('closeup'); await closeAll();
const access = await run(async () => {
  const PR2 = await import('/src/game/present2.ts'); const g = window.game, s = g.s;
  g.settings.readable = true; g.applySettings();
  const readable = document.body.classList.contains('readable');
  g.ui.openInventory(); await new Promise((r) => setTimeout(r, 50));
  const panel = document.querySelector('#panel'); const slot = panel.querySelector('.slot');
  const aria = { role: panel.getAttribute('role'), label: panel.getAttribute('aria-label'), slot: slot?.getAttribute('aria-label'), close: panel.querySelector('.close')?.getAttribute('aria-label') };
  g.ui.closePanel();
  g.settings.oneHand = 'mouse'; g.enterMap('farm', 30, 20, 0);
  const sc = g.ren.scale / g.ren.res; g.input.mouse.x = (g.player.x + 16 * 5 - g.ren.camX) * sc; g.input.mouse.y = (g.player.y - 8 - g.ren.camY) * sc;
  const walked = PR2.clickToWalk(g) && !!g.autoWalk;
  g.autoWalk = null; g.settings.oneHand = 'off'; g.settings.readable = false; g.applySettings();
  return { readable, aria, walked, left: PR2.LEFT_HAND.use };
});
check('accessibility: readable font, screen-reader labels, and one-handed controls', access.readable && access.aria.role === 'dialog' && !!access.aria.label && !!access.aria.slot && access.aria.close === 'Close' && access.walked && access.left === 'q', access);
const cinema = await run(async () => {
  const PR2 = await import('/src/game/present2.ts'); const g = window.game, s = g.s;
  g.world.buildOutdoors(); const town = g.world.get('town'); const cin = town.objs.find((o) => o.kind === 'cinema');
  g.enterMap('town', 40, 30, 0); g.interactObj(cin);
  const rows = document.querySelectorAll('#panel .shoprow').length;
  const gold = s.gold; const ok = PR2.replay(g, 'goldie', s.rel.goldie.events[0]);
  return { cinema: !!cin, rows, ok, paid: gold - s.gold, open: g.ui.dialogOpen() };
});
check('the cinema replays any heart event you have seen', cinema.cinema && cinema.rows >= 1 && cinema.ok && cinema.paid === 10 && cinema.open, cinema);
await closeAll();

// ======================= TECH =======================
const perf = await run(async () => {
  const g = window.game; const w0 = g.ren.cv.width;
  g.settings.perf = true; g.applySettings(); const w1 = g.ren.cv.width, res = g.ren.res;
  g.settings.perf = false; g.applySettings();
  return { w0, w1, res, back: g.ren.cv.width === w0 };
});
check('performance mode renders at half resolution', perf.res === 0.5 && Math.abs(perf.w1 - perf.w0 / 2) <= 1 && perf.back, perf);
const backup = await run(async () => {
  const CL = await import('/src/game/cloud.ts'); const g = window.game;
  await newDayIn(); await newDayIn();
  async function newDayIn() { await new Promise((res) => { g.newDay(false); setTimeout(() => { g.ui.summaryEl.classList.add('hidden'); g.ui.fade(false); g.transitioning = false; res(); }, 1400); }); }
  await new Promise((r) => setTimeout(r, 600));
  const list = await CL.listBackups(1); const y = await CL.yesterday(g.s);
  return { n: list.length, keep: CL.KEEP_DAYS, yesterday: y?.label, today: g.s.day };
});
check('daily backups keep the last 7 days, and "restore yesterday" finds the previous day', backup.n >= 2 && backup.keep === 7 && !!backup.yesterday, backup);
const relay = await run(async () => {
  const CO = await import('/src/game/coop.ts'); const g = window.game;
  Object.assign(g.settings, { turnUrl: 'turn:relay.example.com:3478', turnUser: 'u', turnPass: 'p', turnOnly: true });
  const ice = CO.iceServers(g); const cfg = CO.rtcConfig(g);
  Object.assign(g.settings, { turnUrl: '', turnUser: '', turnPass: '', turnOnly: false });
  // the friendship merge used for shared worlds
  const a = { rel: { pippa: { pts: 100, talked: false, gifts: 0, giftToday: false, met: true, events: [] } } };
  const prev = JSON.parse(JSON.stringify(a.rel)); a.rel.pippa.pts = 180; a.rel.pippa.talked = true; a.rel.pippa.events = [2];
  const d = CO.relDelta(a, prev);
  return { ice: ice.map((x) => x.urls), policy: cfg.iceTransportPolicy, max: CO.MAX_GUESTS, d };
});
check('co-op relay: a TURN server from Settings is used for the connection (relay-only optional)', relay.ice.length === 2 && JSON.stringify(relay.ice[1]).includes('relay.example.com') && relay.policy === 'relay', relay);
check('co-op is for up to 4 farmers; friendship changes are sent as deltas', relay.max === 3 && relay.d.pippa?.dpts === 80 && relay.d.pippa.talked && relay.d.pippa.events[0] === 2, relay);

// two friends join (separate browser profiles) -> 3 farmers, shared friendships
await run(() => { const g = window.game; g.enterMap('farm', 36, 14, 0); g.s.time = 700; g.s.rel.pippa.pts = 100; });
async function joinAs(name) {
  const ctx = await browser.createBrowserContext(); const p = await ctx.newPage(); await p.setViewport({ width: 1000, height: 700 }); watch(p, name);
  await p.goto(`http://localhost:${PORT}/`); await wait(600);
  const invite = await run(async () => (await import('/src/game/coop.ts')).host(window.game));
  await p.click('#join'); await wait(300); await p.type('#jname', name);
  await p.evaluate((code) => { document.querySelector('#jinvite').value = code; }, invite);
  await p.click('#jgo');
  let reply = ''; for (let i = 0; i < 40 && !reply; i++) { await wait(150); reply = await p.evaluate(() => document.querySelector('#jreply')?.value || ''); }
  await run(async (code) => (await import('/src/game/coop.ts')).acceptReply(window.game, code), reply);
  let joined = false; for (let i = 0; i < 60 && !joined; i++) { await wait(200); joined = await p.evaluate(() => !!window.game.playing && window.game.s?.saveSlot === 0); }
  await wait(900);
  return { p, ctx, joined };
}
const sam = await joinAs('Sam'); const kit = await joinAs('Kit');
await page.bringToFront(); await wait(2500);
const roster = await run(() => window.game.coop.peers.map((p) => p.name));
await kit.p.bringToFront(); await wait(2500);
const kitPeers = await kit.p.evaluate(() => window.game.coop.peers.map((p) => p.name));
// Sam befriends Pippa; the host and Kit both see it
await sam.p.bringToFront(); await wait(300);
await sam.p.evaluate(() => { const g = window.game; g.s.rel.pippa.pts += 250; g.s.rel.pippa.talked = true; });
await wait(2500);
await page.bringToFront(); await wait(6000);
const hostPippa = await run(() => window.game.s.rel.pippa);
await kit.p.bringToFront(); await wait(2500);
const kitPippa = await kit.p.evaluate(() => window.game.s.rel.pippa);
check('co-op with three farmers: everyone sees everyone', sam.joined && kit.joined && roster.length === 2 && roster.includes('Sam') && roster.includes('Kit') && kitPeers.length === 2, { roster, kitPeers });
check('shared worlds: a friendship earned by one farmer counts for everyone', hostPippa.pts >= 350 && hostPippa.talked && kitPippa.pts >= 350, { hostPippa, kitPippa });
await shot('coop-3', kit.p);
await sam.ctx.close(); await kit.ctx.close();
await page.bringToFront();

// mod editor
await page.goto(`http://localhost:${PORT}/`); await wait(600);
await page.click('#mods'); await wait(300); await page.click('#modedit'); await wait(300);
await page.evaluate(() => { document.querySelector('#c-name').value = 'Kiwi'; document.querySelector('#c-add').click(); });
await wait(100);
await page.evaluate(() => { document.querySelector('#d-line').value = 'Kiwis! Who knew?'; document.querySelector('#d-add').click(); });
await wait(100);
const ed = await run(async () => { const json = document.querySelector('#me-json').value; document.querySelector('#me-inst').click(); const AC = await import('/src/game/access.ts'); return { json: JSON.parse(json), installed: AC.installedMods().map((m) => m.name) }; });
await shot('mod-editor');
check('the mod editor builds a mod through forms and installs it', ed.json.crops?.[0]?.id === 'kiwi' && Object.values(ed.json.dialogue || {}).flat().includes('Kiwis! Who knew?') && ed.installed.includes('My Mod'), ed);

// balance tests
let bal = '';
try { bal = execFileSync(process.execPath, [fileURLToPath(new URL('./balance.mjs', import.meta.url))], { encoding: 'utf8' }); } catch (e) { bal = String(e.stdout || e.message); }
check('automated balance tests pass (crops, artisan goods, animals, difficulty, 100-year sim)', /(\d+)\/\1 passed/.test(bal), bal.split('\n').filter((l) => /FAIL|passed/.test(l)).join(' | '));

console.log(results.map((r) => `${r[0]}  ${r[1]}${r[0] === 'FAIL' ? '  ' + r[2] : ''}`).join('\n'));
console.log(`\n${results.filter((r) => r[0] === 'PASS').length}/${results.length} passed`);
console.log('\nERRORS:', errors.length ? errors : 'none');
await browser.close(); await server.close();

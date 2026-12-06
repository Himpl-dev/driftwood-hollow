// Headless test for the fifth batch: bee pollination, the weather station, heirloom codes, grow tanks, worm bins,
// farm tours, the town council, Briar's cooperative, birthday parties, school days, pen pals, kingdom trade, the
// submarine trench, Cinder Isle, sky weather & kites & cloud fishing, star lore & the Wanderer, the monster sanctuary,
// translations (es/fr dialogue, de/ja), animated portraits, the scrapbook, the music box, quality shapes, the radio,
// QR codes & compact co-op codes, spectator mode, the villager & map editors, the translation editor, the save
// inspector and the CI workflow.   Run: node tools/smoke-five.mjs
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHROME = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && fs.existsSync(p));
const out = new URL('./shots/', import.meta.url); fs.mkdirSync(out, { recursive: true });
const PORT = 5192;
const server = await createServer({ server: { port: PORT }, logLevel: 'error' }); await server.listen();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: [...(process.env.CI ? ['--no-sandbox'] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 800 });
const errors = [];
const watch = (p, tag) => { p.on('pageerror', (e) => errors.push(`${tag} pageerror: ${e.message}\n${(e.stack || '').split('\n').slice(0, 3).join('\n')}`)); p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(`${tag} console: ${m.text()}`); }); };
watch(page, 'A');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (n, p = page) => p.screenshot({ path: fileURLToPath(new URL('f-' + n + '.png', out)) });
const run = (fn, ...a) => page.evaluate(fn, ...a);
const results = [];
const check = (name, ok, info = '') => results.push([ok ? 'PASS' : 'FAIL', name, typeof info === 'string' ? info : JSON.stringify(info)]);
const closeAll = (p = page) => p.evaluate(() => { const g = window.game, u = g.ui; u.closePanel(); u.dialogEl.classList.add('hidden'); u.dopts = {}; u.summaryEl.classList.add('hidden'); g.transitioning = false; u.fade(false); if (g.scene) { g.scene = null; g.camFocus = null; } g.sceneSkip = null; });

async function startGame(p, name = 'Robin') {
  await p.goto(`http://localhost:${PORT}/`); await p.evaluate(() => localStorage.clear()); await p.reload(); await wait(500);
  await p.click('#newg'); await wait(250); await p.click('[data-a="new"][data-n="1"]'); await wait(300);
  await p.type('#pname', name); await p.click('#start'); await wait(1000);
  await p.evaluate(() => { const g = window.game; g.cutscene = null; g.train = null; g.hidePlayer = false; g.s.flags.intro = false; g.npc('bramble').freeze = 0; for (const id in g.s.rel) g.s.rel[id].met = true; g.s.flags.gotTools = true; ['hoe', 'can', 'axe', 'pick', 'scythe', 'rod', 'sword'].forEach((t, i) => (g.s.inv[i] = { id: t, n: 1 })); g.s.gold = 99999; g.s.invSize = 36; g.s.flags.tut = -1; });
  await closeAll(p);
}
await startGame(page);
await run(() => { window.freeTiles = (m, n, y0 = 30) => { const out = []; for (let y = y0; y < m.h - 3 && out.length < n; y++) for (let x = 12; x < m.w - 12 && out.length < n; x++) if (m.free(x, y) && [1, 2, 11, 21].includes(m.get(x, y)) && !m.warpAt(x, y)) out.push({ x, y }); return out; }; window.dlg = () => { const g = window.game; g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {}; }; });

// ======================= FARMING =======================
const bees = await run(async () => {
  const F5 = await import('/src/game/farm5.ts'); const g = window.game, s = g.s, m = g.world.get('farm'); s.season = 0;
  const [h, a, b] = window.freeTiles(m, 3, 30); m.add('beehive', h.x, h.y, { data: { item: 'beehive' } });
  m.set(h.x + 1, h.y + 1, 9); const near = m.add('crop', h.x + 1, h.y + 1, { solid: false, data: { crop: 'potato', grown: 2 } });
  const far = window.freeTiles(m, 1, 48)[0]; m.set(far.x, far.y, 9); const farC = m.add('crop', far.x, far.y, { solid: false, data: { crop: 'potato', grown: 2 } });
  const lines = []; F5.pollinate(g, [m], lines);
  return { near: !!near.data.pollinated, far: !!farC.data.pollinated, bonus: F5.pollinationBonus(near), lines };
});
check('bee houses pollinate crops within 4 tiles (better quality)', bees.near && !bees.far && bees.bonus > 0, bees);
const station = await run(async () => {
  const F5 = await import('/src/game/farm5.ts'); const g = window.game, s = g.s, m = g.world.get('farm');
  const q = F5.forecastQueue(g).map((d) => ({ ...d })); const want = q[0];
  const t = window.freeTiles(m, 1, 20)[0]; m.add('wstation', t.x, t.y, { data: { item: 'weather_station' } });
  const lines = []; F5.stationMorning(g, lines);
  const today = F5.advanceForecast(g);
  F5.openStation(g); const panel = document.querySelector('#panel').innerText;
  return { len: q.length, match: today.w === want.w && today.frost === want.frost, lines, panel: /Weather Station/.test(panel) };
});
check('the weather station shows a true 3-day forecast (weather, frost, heatwaves)', station.len === 3 && station.match && station.lines.length >= 1 && station.panel, station);
await closeAll();
const heir = await run(async () => {
  const F5 = await import('/src/game/farm5.ts'); const g = window.game, s = g.s;
  g.addItem('turnip_seed', 2, true, 1);
  const code = F5.makeCode(g, 'turnip'); const left = g.count('turnip_seed');
  s.flags.heir = {}; const name = F5.redeemCode(g, code); const again = F5.redeemCode(g, code); const bad = F5.redeemCode(g, 'HEIR-zz-nonsense');
  F5.openExchange(g); const panel = document.querySelector('#panel').innerText;
  return { code: code?.slice(0, 12), left, name, again, bad, line: s.flags.heir.turnip?.history.length, panel: /Exchange/.test(panel) };
});
check('heirloom seeds can be shared as codes that keep the line\'s name and history (once each)', !!heir.code && heir.left === 1 && /Turnip/.test(heir.name) && heir.again === 'used' && heir.bad === null && heir.line >= 2, heir);
await closeAll();
const tank = await run(async () => {
  const F5 = await import('/src/game/farm5.ts'); const g = window.game, s = g.s;
  s.cellarLvl = 1; s.mushcaveLvl = 1; g.world.invalidate('cellar'); g.world.invalidate('mushcave'); g.enterMap('mushcave', -1, -1, 3);
  g.addItem('grow_tank', 1, true); s.slot = s.inv.findIndex((x) => x?.id === 'grow_tank'); g.target = { x: 5, y: 4 }; g.useHeld(false);
  const t = g.map.objAt(5, 4);
  g.addItem('cabbage_seed', 1, true); s.slot = s.inv.findIndex((x) => x?.id === 'cabbage_seed'); s.season = 1; g.interactObj(t);
  for (let i = 0; i < 12; i++) F5.tanksOvernight(g, true, []);
  const ready = t.data.ready; const before = g.count('cabbage'); g.interactObj(t);
  return { kind: t?.kind, crop: t?.data.crop, ready, got: g.count('cabbage') - before };
});
check('grow tanks in the Mushroom Cave grow leafy crops in any season, fed by irrigation', tank.kind === 'growtank' && tank.ready && tank.got >= 1, tank);
await run(() => window.game.enterMap('farm', 30, 20, 0)); await closeAll();
const worms = await run(async () => {
  const F5 = await import('/src/game/farm5.ts'); const g = window.game, s = g.s, m = g.world.get('farm');
  const t = window.freeTiles(m, 1, 22)[0]; const b = m.add('wormbin', t.x, t.y, { data: { item: 'worm_bin' } });
  g.addItem('fiber', 10, true); s.slot = s.inv.findIndex((x) => x?.id === 'fiber'); g.interactObj(b);
  F5.wormsOvernight(m, []); const ready = { ...b.data.ready }; const c0 = g.count('compost'), b0 = g.count('bait'); g.interactObj(b);
  return { ready, compost: g.count('compost') - c0, bait: g.count('bait') - b0 };
});
check('worm bins turn scraps into compost and bait', worms.compost === 2 && worms.bait === 4, worms);
await closeAll();
const tours = await run(async () => {
  const F5 = await import('/src/game/farm5.ts'); const g = window.game, m = g.world.get('farm');
  const ts = window.freeTiles(m, 3, 40);
  for (const t of ts) { const o = m.add('toursign', t.x, t.y, { solid: false, data: { item: 'tour_sign' } }); F5.placeSign(g, o); const c = window.freeTiles(m, 1, t.y)[0]; m.set(c.x, c.y, 9); m.add('crop', c.x, c.y, { solid: false, data: { crop: 'melon', grown: 3 } }); }
  const r = F5.tourReview(g);
  return { stops: F5.tourHighlights(g).stops, mult: r.mult, text: r.text };
});
check('farm tours: guests follow the signposts and review what they see', tours.stops >= 3 && tours.mult > 1 && /tour/.test(tours.text || ''), tours);

// ======================= TOWN =======================
const council = await run(async () => {
  const TW4 = await import('/src/game/town4.ts'); const { SHOPS } = await import('/src/data/shops.ts'); const g = window.game, s = g.s;
  s.season = 0; s.day = 20; for (const id of ['farley', 'marjorie', 'pippa', 'bramble', 'clem']) s.rel[id].pts = 1600;
  const before = SHOPS.store.stock(s).find((e) => e.id === 'turnip_seed').price;
  TW4.openCouncil(g); [...document.querySelectorAll('#panel button')].find((b) => b.textContent === 'Propose' && b.closest('.shoprow').innerText.includes('Seed Subsidy')).click();
  const proposed = s.life.proposal; const sp = TW4.support(g, 'seeds');
  s.day = 21; const lines = []; TW4.councilMorning(g, lines);
  const after = SHOPS.store.stock(s).find((e) => e.id === 'turnip_seed').price;
  return { proposed, sp, lines, laws: s.life.laws, before, after };
});
check('the town council: propose a law, villagers lobby, the town votes; laws take effect (seed subsidy)', council.proposed === 'seeds' && council.laws.includes('seeds') && council.after < council.before, council);
await closeAll();
const coop = await run(async () => {
  const TW4 = await import('/src/game/town4.ts'); const g = window.game, s = g.s;
  s.rival.friend = true; s.rel.briar.pts = 1600; s.rel.briar.met = true; const n = g.npc('briar');
  TW4.briarTalk(g, n); window.dlg();
  g.addItem('wood', 30, true); g.addItem('hay', 10, true); TW4.briarTalk(g, n); window.dlg();
  g.addItem('turnip_seed', 10, true); TW4.briarTalk(g, n); window.dlg();
  s.life.briarDay -= 3; g.addItem('pumpkin_pie', 1, true); TW4.briarTalk(g, n);
  const done = TW4.coopFormed(s); window.dlg(); while ((s.day - 1) % 7 !== 5) s.day++; const gold = s.gold; const lines = []; TW4.coopMarket(g, lines);
  return { step: s.life.briarCoop, done, plaque: g.has('coop_plaque'), stall: s.gold - gold };
});
check("Briar's questline ends in the Riverside Cooperative (shared stall and fair entry)", coop.done && coop.plaque && coop.stall > 0, coop);
await closeAll();
const party = await run(async () => {
  const TW4 = await import('/src/game/town4.ts'); const g = window.game, s = g.s;
  s.season = 0; s.day = 9; s.time = 600; s.rel.clem.pts = 900; s.rel.clem.talked = false;
  const offered = TW4.partyOffer(g, g.npc('clem')); g.ui.dopts.choices[0].fn(); window.dlg();
  s.time = 1100; const at = g.scheduleTarget(g.npc('clem'));
  g.enterMap('house', -1, -1, 0); const spots = !!g.map.spots.party0;
  const panel = TW4.partyTalk(g, g.npc('clem'));
  const pts = s.rel.clem.pts; g.addItem('pumpkin_pie', 1, true); g.ui.closePanel(); TW4.throwParty(g, 'clem', { deco: 2, dish: 'pumpkin_pie', music: 0 });
  return { offered, at, spots, panel, done: s.life.party.done, gain: s.rel.clem.pts - pts };
});
check('birthday parties: invite the birthday villager and friends to your house, pick decorations, food and music', party.offered && party.at === 'house:party0' && party.spots && party.panel && party.done && party.gain > 0, party);
await closeAll(); await run(() => window.game.enterMap('farm', 30, 20, 0));
const school = await run(async () => {
  const TW4 = await import('/src/game/town4.ts'); const ST = await import('/src/game/stories.ts'); const g = window.game, s = g.s;
  const abs = (s.year - 1) * 112 + s.season * 28 + s.day;
  const c = { id: 'child_0', name: 'Pip', born: abs - 40, look: ST.makeChildLook(g), stage: 'child' }; s.children = [c]; s.rel.child_0 = { pts: 500, talked: false, gifts: 0, giftToday: false, dating: false, married: false, events: [], met: true };
  s.time = 1100; const hw = TW4.homeworkTalk(g, c, 'Pip'); g.ui.dopts.choices[2].fn(); window.dlg();
  const mail0 = s.mail.length; TW4.reportCards(g); const card = s.mail[s.mail.length - 1]?.text || '';
  s.season = 2; s.day = 6; s.time = 600; const fair = TW4.schoolEventTalk(g, g.npc('hazel')); window.dlg();
  s.children = []; delete s.rel.child_0;
  return { hw, card: card.slice(0, 40), mails: s.mail.length - mail0, helped: /helped/.test(card), fair };
});
check('school days: homework help, report cards by post, and the science fair', school.hw && school.mails === 1 && /REPORT CARD/.test(school.card) && school.helped && school.fair, school);
await closeAll();
const pal = await run(async () => {
  const TW4 = await import('/src/game/town4.ts'); const g = window.game, s = g.s;
  s.rel.tomas.pts = 600; s.rel.tomas.talked = false;
  const offered = TW4.penpalOffer(g, g.npc('tomas')); g.ui.dopts.choices[0].fn();
  const results = [];
  for (let k = 0; k < 3; k++) {
    g.addItem('cheese', 1, true); s.slot = s.inv.findIndex((x) => x?.id === 'cheese'); s.day = 5 + k * 3; TW4.postToPal(g); g.ui.dopts.choices[0].fn(); window.dlg();
    s.day += 2; const lines = []; TW4.penpalMorning(g, lines); results.push(lines.length);
  }
  const last = s.mail[s.mail.length - 1];
  return { offered, results, gift: last?.gift, recipe: s.recipes.includes('saffron_rice') };
});
check('pen pals: post parcels by train and get letters, exotic seeds and a recipe back', pal.offered && pal.results.every((n) => n === 1) && pal.recipe, pal);
const trade = await run(async () => {
  const TW4 = await import('/src/game/town4.ts'); const g = window.game, s = g.s;
  s.flags.kingdomCrown = true; s.life.trade = undefined;
  const a = TW4.tradeTalk(g, 'queen'); window.dlg(); g.addItem('bread', 1, true); g.addItem('wild_honey', 1, true); g.addItem('cloth', 1, true);
  const b = TW4.tradeTalk(g, 'queen'); window.dlg(); const c = TW4.tradeTalk(g, 'bramble'); window.dlg();
  while ((s.day - 1) % 7 !== 5) s.day++; g.world.buildOutdoors(); const stall = g.world.get('town').objs.find((o) => o.kind === 'nmstall' && o.data.shop === 'merfolk');
  return { a, b, c, step: s.life.trade, stall: !!stall };
});
check('kingdom trade: the queen opens trade, and merfolk join the Saturday market', trade.a && trade.b && trade.c && trade.step === 2 && trade.stall, trade);
await closeAll();

// ======================= ADVENTURE =======================
const sub = await run(async () => {
  const AD4 = await import('/src/game/adventure4.ts'); const g = window.game, s = g.s;
  g.buyEntry({ kind: 'unique', id: 'sub', price: 25000 }, 1);
  g.enterMap('kingdom', -1, -1, 0); const gate = g.map.objs.find((o) => o.kind === 'trenchgate');
  AD4.trenchGate(g); g.ui.dopts.choices[0].fn(); await new Promise((r) => setTimeout(r, 900));
  const m = g.map; g.player.y = (m.h - 4) * 16; const deep = AD4.pressure(g); g.player.y = 5 * 16; const shallow = AD4.pressure(g);
  return { owned: !!s.flags.sub, gate: !!gate, map: m.id, deep, shallow, fish: m.objs.filter((o) => o.kind === 'forage' && ['lanternfish', 'anglerfish', 'ghost_squid'].includes(o.data.item)).length };
});
check('the submarine dives into the deep trench: darker, rarer fish, pressure grows with depth', sub.owned && sub.gate && /^trench:/.test(sub.map) && sub.deep > sub.shallow && sub.fish >= 4, sub);
await closeAll(); await shot('trench');
const volcano = await run(async () => {
  const AD4 = await import('/src/game/adventure4.ts'); const g = window.game, s = g.s;
  s.flags.kingdomSeen = true; g.world.invalidate('ocean'); const ocean = g.world.get('ocean');
  const isl = ocean.meta.islands.find((i) => i.seed === 9100);
  g.enterMap('island:9100', -1, -1, 3); const m = g.map; const crater = m.objs.find((o) => o.kind === 'crater');
  let lava = null; for (let y = 0; y < m.h && !lava; y++) for (let x = 0; x < m.w && !lava; x++) if (m.get(x, y) === 5) lava = { x, y };
  const noBoard = AD4.surfable(g, lava.x, lava.y); g.addItem('lava_board', 1, true); const withBoard = AD4.surfable(g, lava.x, lava.y);
  g.addItem('fire_quartz', 3, true); for (let i = 0; i < 3; i++) AD4.crater(g, crater);
  await new Promise((r) => setTimeout(r, 600));
  return { island: !!isl, name: m.name, crater: !!crater, noBoard, withBoard, cinder: !!s.creatures.cinderling };
});
check('Cinder Isle appears on the charts; a lava board lets you surf to the crater; three fire quartz wake the Cinderling', volcano.island && volcano.crater && !volcano.noBoard && volcano.withBoard && volcano.cinder, volcano);
await closeAll(); await shot('cinder-isle');
const sky = await run(async () => {
  const AD4 = await import('/src/game/adventure4.ts'); const g = window.game, s = g.s;
  const kinds = [0, 1, 2, 3, 4, 5].map((k) => AD4.skyWeather(k));
  let seed = 0; while (AD4.skyWeather(seed) !== 'windy') seed++;
  g.enterMap(`sky:${seed}`, -1, -1, 3); const m = g.map; const kf = m.objs.find((o) => o.kind === 'kiteflier');
  AD4.kiteContest(g); g.ui.dopts.choices[0].fn(); const scores = []; for (let i = 0; i < 5; i++) scores.push(AD4.kiteTug(g, 0.7));
  window.dlg();
  // cloud fishing: face a cloud tile from the landing island
  for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) if ([1, 2, 11].includes(m.get(x, y)) && m.free(x, y) && m.get(x, y + 1) === 28) { g.player.x = x * 16 + 8; g.player.y = y * 16 + 14; y = m.h; break; }
  const pt = g.ptile(); let face = null; for (const [d, dx, dy] of [[0, 0, 1], [1, -1, 0], [2, 1, 0], [3, 0, -1]]) for (let k = 1; k <= 3 && !face; k++) if (m.get(pt.x + dx * k, pt.y + dy * k) === 28) face = d;
  let fishing = false;
  if (face !== null) { g.player.dir = face; g.startFishing(); fishing = !!g.fishing; g.fishing = null; }
  return { kinds, weather: m.meta.weather, kite: !!kf, scores, golden: g.has('golden_kite'), fishWhere: m.meta.fishWhere, face, fishing };
});
check('sky weather: rainbows, storms and windy days with a kite contest', sky.kinds.includes('storm') && sky.kinds.includes('rainbow') && sky.weather === 'windy' && sky.kite && sky.golden, sky);
check('fishing off the edge of a cloud on the sky islands', sky.fishWhere === 'sky' && sky.fishing, sky);
await closeAll(); await shot('kite');
const stars = await run(async () => {
  const AD3 = await import('/src/game/adventure3.ts'); const g = window.game, s = g.s;
  g.enterMap('house', -1, -1, 0); g.addItem('stardust', 8, true);
  AD3.completeConstellation(g, 'goose'); const lore = g.ui.pages.join(' ');
  window.dlg(); s.season = 3; s.day = 22; const vis = AD3.wandererVisible(s);
  const ok = AD3.completeConstellation(g, 'wanderer'); window.dlg();
  return { lore: lore.slice(0, 60), vis, ok, globe: g.has('star_globe'), flag: !!s.flags['wanderer_' + s.year] };
});
check('star lore: each constellation tells its story; the Wanderer appears once a year in late winter', /Goose/.test(stars.lore) && stars.vis && stars.ok && stars.globe && stars.flag, stars);
await closeAll();
const sanct = await run(async () => {
  const AD3 = await import('/src/game/adventure3.ts'); const AD4 = await import('/src/game/adventure4.ts'); const g = window.game, s = g.s;
  g.buyEntry({ kind: 'unique', id: 'sanctuary', price: 8000 }, 1);
  g.world.invalidate('mine:2'); g.enterMap('mine:2', -1, -1, 0);
  g.enemies.push({ type: 'puff', x: g.player.x + 12, y: g.player.y, hp: 4, maxHp: 4, speed: 0, dmg: 0, hurt: 0, kx: 0, ky: 0, wander: 9, wx: 0, wy: 0 });
  g.addItem('sap', 1, true); s.slot = s.inv.findIndex((x) => x?.id === 'sap'); g.target = { x: -5, y: -5 }; AD3.calmEnemy(g);
  g.world.buildOutdoors(); const mt = g.world.get('mountain'); const residents = mt.objs.filter((o) => o.kind === 'sanct').length;
  const farm = g.world.get('farm'); const w0 = farm.objs.filter((o) => o.kind === 'weed').length; const lines = []; AD4.sanctuaryMorning(g, lines);
  return { built: !!s.flags.sanctuary, sanct: s.flags.sanct, residents, swept: w0 - farm.objs.filter((o) => o.kind === 'weed').length, lines };
});
check('the monster sanctuary: calmed monsters move in and help out (puffs sweep weeds)', sanct.built && sanct.sanct.puff >= 1 && sanct.residents >= 1 && sanct.swept >= 1, sanct);
await run(() => window.game.enterMap('farm', 30, 20, 0)); await closeAll();

// ======================= PRESENTATION =======================
const lang = await run(async () => {
  const I = await import('/src/game/i18n.ts'); const { itemName } = await import('/src/data/items.ts'); const g = window.game;
  const tr = (lng, s) => { I.setLang(lng); return I.t(s); };
  const es = tr('es', "Turnips are a great starter crop. Fast, cheap, and they never talk back.");
  const fr = tr('fr', "I've started a new poem. It's ninety percent your name.");
  const letter = tr('es', "Oi, new farmer!\nCome find me on the beach. Can't have a neighbour who doesn't fish.\n— Goldie");
  I.setLang('de'); const de = itemName('turnip'); const deSeed = itemName('turnip_seed'); g.ui.openHelp(); const deHelp = document.querySelector('#panel').innerText.slice(0, 60); g.ui.closePanel();
  I.setLang('ja'); const ja = itemName('pumpkin'); g.ui.openHelp(); const jaHelp = document.querySelector('#panel').innerText.slice(0, 40); g.ui.closePanel();
  I.setLang('en');
  return { es: es.slice(0, 30), fr: fr.slice(0, 30), letter: letter.slice(0, 20), de, deSeed, deHelp, ja, jaHelp, langs: I.LANGS.map((l) => l[0]) };
});
check('full dialogue translation: everyday lines, heart events and letters in Spanish and French', /nabos/.test(lang.es) && /poème/.test(lang.fr) && /granjero/.test(lang.letter), lang);
check('German and Japanese: menus, items, villagers and help', lang.langs.includes('de') && lang.langs.includes('ja') && lang.de === 'Rübe' && lang.deSeed === 'Rübe-Samen' && /Steuerung/.test(lang.deHelp) && lang.ja === 'カボチャ' && /操作/.test(lang.jaHelp), lang);
const portrait = await run(async () => {
  const g = window.game; g.enterMap('town', 40, 30, 0); const n = g.npc('pippa'); n.place('town', 41, 30); g.s.rel.pippa.talked = true; g.talk(n);
  await new Promise((r) => setTimeout(r, 300));
  const p = document.querySelector('#dialog .portrait'); return { canvas: !!p?.querySelector('canvas'), img: !!p?.querySelector('img') };
});
check('animated portraits (blinking, talking) in every conversation', portrait.canvas && !portrait.img, portrait);
await shot('animated-portrait'); await closeAll();
const scrap = await run(async () => {
  const PR = await import('/src/game/present.ts'); const PR3 = await import('/src/game/present3.ts'); const g = window.game;
  PR.togglePhoto(g); PR.savePhoto(g); PR.exitPhoto(g);
  await new Promise((r) => setTimeout(r, 800));
  const list = await PR3.listPhotos(g.s.name); await PR3.openScrapbook(g);
  return { n: list.length, caption: list[0]?.caption, img: !!document.querySelector('#panel img') };
});
check('the scrapbook keeps every photo with a caption from a villager', scrap.n === 1 && /:/.test(scrap.caption || '') && scrap.img, scrap);
await shot('scrapbook'); await closeAll();
const music = await run(async () => {
  const PR3 = await import('/src/game/present3.ts'); const g = window.game;
  g.enterMap('beach', -1, -1, 0); g.updateMusic(true); g.enterMap('forest', -1, -1, 0); g.updateMusic(true);
  const tunes = g.s.flags.tunes; PR3.openJukebox(g); const rows = document.querySelectorAll('#panel .shoprow').length;
  PR3.playTune(g, tunes[0]); const ov = g.audio.override; PR3.stopTune(g);
  return { tunes: tunes.length, rows, ov, names: tunes.map(PR3.tuneName).slice(0, 3) };
});
check('the music box collects tunes you hear and plays them on the jukebox', music.tunes >= 2 && music.rows === music.tunes && !!music.ov, music);
await closeAll();
const shapes = await run(async () => {
  const g = window.game; g.addItem('turnip', 1, true, 1); g.addItem('turnip', 1, true, 2); g.addItem('turnip', 1, true, 3);
  g.ui.openInventory(); return [...document.querySelectorAll('#panel .qstar')].map((e) => e.textContent);
});
check('shape-coded quality marks: silver ◆, gold ★, iridium ✿', shapes.includes('◆') && shapes.includes('★') && shapes.includes('✿'), shapes);
await closeAll();
const radio = await run(async () => {
  const PR3 = await import('/src/game/present3.ts'); const g = window.game, s = g.s;
  s.furniture.push({ id: 'radio', x: 2, y: 3 }); const lines = []; PR3.radioMorning(g, lines); const b = PR3.broadcast(g);
  return { lines, first: b[0], n: b.length, tomorrow: b.some((l) => /Tomorrow/.test(l)) };
});
check('the weather radio: a morning broadcast with forecast, festivals, birthdays and news', radio.lines.length === 1 && /Radio Hollow/.test(radio.first) && radio.tomorrow, radio);

// ======================= TECH =======================
const qr = await run(async () => {
  const T2 = await import('/src/game/tech2.ts');
  const sdp = JSON.stringify({ type: 'offer', sdp: 'v=0\r\no=- 4611731400430051336 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\na=group:BUNDLE 0\r\n' + 'a=candidate:1 1 udp 2122260223 192.168.1.20 54321 typ host generation 0 network-id 1\r\n'.repeat(6) + 'a=ice-ufrag:abcd\r\na=ice-pwd:efghijklmnopqrstuvwx\r\na=fingerprint:sha-256 ' + 'AB:'.repeat(31) + 'CD\r\n' });
  const packed = await T2.packCode(sdp); const back = await T2.unpackCode(packed);
  const plainLen = btoa(sdp).length;
  const cv = T2.qrCanvas(T2.joinLink(packed)); const modules = T2.qrEncode(T2.joinLink(packed)).length;
  return { round: back === sdp, packed: packed.length, plain: plainLen, canvas: cv.width > 0, modules, link: T2.joinLink(packed).includes('#join=') };
});
check('co-op codes are compressed (to fit a QR code) and still round-trip; invite links render as QR codes', qr.round && qr.packed < qr.plain && qr.canvas && qr.modules >= 21 && qr.link, qr);
// spectator: a friend watches without farming
await run(() => { const g = window.game; g.enterMap('farm', 36, 14, 0); g.s.time = 700; });
const ctx = await browser.createBrowserContext(); const p2 = await ctx.newPage(); await p2.setViewport({ width: 1000, height: 700 }); watch(p2, 'B');
await p2.goto(`http://localhost:${PORT}/`); await wait(600);
const invite = await run(async () => (await import('/src/game/coop.ts')).host(window.game));
await p2.click('#join'); await wait(300); await p2.type('#jname', 'Viewer'); await p2.click('#jspec');
await p2.evaluate((code) => { document.querySelector('#jinvite').value = code; }, invite); await p2.click('#jgo');
let reply = ''; for (let i = 0; i < 40 && !reply; i++) { await wait(150); reply = await p2.evaluate(() => document.querySelector('#jreply')?.value || ''); }
const replyQR = await p2.evaluate(() => !!document.querySelector('#jqr canvas'));
await run(async (code) => (await import('/src/game/coop.ts')).acceptReply(window.game, code), reply);
let joined = false; for (let i = 0; i < 60 && !joined; i++) { await wait(200); joined = await p2.evaluate(() => !!window.game.playing && window.game.s?.saveSlot === 0); }
await page.bringToFront(); await wait(1500);
const hostView = await run(() => ({ peers: window.game.coop.peers.map((p) => ({ n: p.name, spec: p.spectator, look: !!p.look })) }));
await p2.bringToFront(); await wait(1500);
const specView = await p2.evaluate(() => { const g = window.game; return { spectator: !!g.coop?.spectator, hidden: g.hidePlayer, cam: !!g.camFocus, map: g.map.id }; });
check('spectator mode: a friend can watch your farm live (camera follows you) without playing', joined && replyQR && hostView.peers[0]?.spec && !hostView.peers[0]?.look && specView.spectator && specView.hidden && specView.cam, { hostView, specView, replyQR });
await shot('spectator', p2);
await ctx.close(); await page.bringToFront();
const diff = await run(async () => {
  const T2 = await import('/src/game/tech2.ts'); const g = window.game;
  const a = JSON.parse(JSON.stringify(g.s)); const b = JSON.parse(JSON.stringify(g.s)); b.gold += 500; b.day += 1; b.inv[20] = { id: 'melon', n: 3 }; b.rel.pippa.pts += 600;
  const rows = T2.diffSaves(a, b);
  T2.openInspector(g, a, b, ['Before', 'After']); const panel = document.querySelector('#panel').innerText;
  return { labels: rows.map((r) => r.label), gold: rows.find((r) => r.label === 'Gold')?.change, panel: /Save Inspector/.test(panel) };
});
check('the save inspector compares two backups (gold, items, friendships...)', diff.gold === '+500' && diff.labels.some((l) => /Melon/.test(l)) && diff.labels.some((l) => /Pippa/.test(l)) && diff.panel, diff);
await shot('inspector'); await closeAll();
const tr = await run(async () => {
  const I = await import('/src/game/i18n.ts'); const T2 = await import('/src/game/tech2.ts'); const AC = await import('/src/game/access.ts'); const g = window.game;
  I.setLang('es'); I.t('A brand-new line nobody has translated'); g.s.flags.trLang = 'es';
  T2.openTranslator(g);
  const inp = [...document.querySelectorAll('#panel input.promptin')].find((i) => (i.getAttribute('aria-label') || '').includes('brand-new'));
  if (inp) { inp.value = 'Una línea totalmente nueva'; inp.dispatchEvent(new Event('change')); }
  [...document.querySelectorAll('#panel button')].find((b) => /Apply now/.test(b.textContent)).click();
  const after = I.t('A brand-new line nobody has translated');
  [...document.querySelectorAll('#panel button')].find((b) => /language mod/.test(b.textContent)).click();
  I.setLang('en');
  return { listed: !!inp, after, mod: AC.installedMods().some((m) => m.name === 'Translation (es)') };
});
check('the translation editor collects untranslated lines, applies them live and exports a language mod', tr.listed && tr.after === 'Una línea totalmente nueva' && tr.mod, tr);
await closeAll();
// villager & map editor (on the title screen), then reload and visit the new place
await run(async () => { const S = await import('/src/game/state.ts'); window.game.world.saveAll(); S.saveGame(window.game.s); });
await page.goto(`http://localhost:${PORT}/`); await wait(600);
await page.click('#mods'); await wait(300); await page.click('#modedit'); await wait(400);
await page.evaluate(() => { document.querySelectorAll('#me-extra details').forEach((d) => (d.open = true)); document.querySelector('#v-name').value = 'Nell'; document.querySelector('#v-title').value = 'Beekeeper'; document.querySelector('#v-intro').value = "Hello! I'm Nell. I keep bees."; document.querySelector('#v-add').click(); });
await wait(300);
await page.evaluate(() => { document.querySelectorAll('#me-extra details').forEach((d) => (d.open = true)); const cv = document.querySelector('#me-extra canvas[aria-label="Map canvas"]'); const r = cv.getBoundingClientRect(); for (let i = 0; i < 6; i++) { cv.dispatchEvent(new MouseEvent('mousedown', { clientX: r.left + 20 + i * 18, clientY: r.top + 30 })); } window.dispatchEvent(new MouseEvent('mouseup')); document.querySelector('#m-name').value = "Nell's Garden"; document.querySelector('#m-x').value = '30'; document.querySelector('#m-y').value = '40'; document.querySelector('#m-add').click(); });
await wait(300);
await shot('mod-editor-villager-map');
const ed = await run(() => { const json = JSON.parse(document.querySelector('#me-json').value); document.querySelector('#me-inst').click(); return { villagers: (json.villagers || []).map((v) => v.name), maps: (json.maps || []).map((m) => m.id) }; });
await page.reload(); await wait(700);
await page.click('#cont').catch(() => {}); await wait(1500);
const visit = await run(async () => {
  const { NPC_BY_ID } = await import('/src/data/npcs.ts'); const g = window.game; if (!g.playing) return { playing: false };
  g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {};
  const town = g.world.get('town'); const warp = town.warps.find((w) => w.to === 'mod_nell_s_garden');
  let ok = false; try { g.enterMap('mod_nell_s_garden', -1, -1, 3); ok = g.map.id === 'mod_nell_s_garden'; } catch {}
  return { playing: true, nell: !!NPC_BY_ID.nell, warp: !!warp, ok };
});
check('the mod editor designs villagers (with the character creator) and paints small maps with a door', ed.villagers.includes('Nell') && ed.maps.includes('mod_nell_s_garden') && visit.nell && visit.warp && visit.ok, { ed, visit });
await shot('mod-map');
const ci = fs.readFileSync(new URL('../.github/workflows/tests.yml', import.meta.url), 'utf8');
check('balance and smoke tests run in CI on every change, with the report posted', /balance\.mjs/.test(ci) && /smoke-five/.test(ci) && /GITHUB_STEP_SUMMARY/.test(ci), '');

console.log(results.map((r) => `${r[0]}  ${r[1]}${r[0] === 'FAIL' ? '  ' + r[2] : ''}`).join('\n'));
console.log(`\n${results.filter((r) => r[0] === 'PASS').length}/${results.length} passed`);
console.log('\nERRORS:', errors.length ? errors.slice(0, 15) : 'none');
await browser.close(); await server.close();

// Headless test for the sixth batch: crop diseases & herbal sprays, greenhouse climate beds, grooming/training and
// the show circuit, land beyond the fences, horses & the Midsummer Gallop, farm festival days, villager weddings,
// the Marlowe family, the town fête, shared hobbies, standing for mayor, Dunmore's diary, the abyssal city, the
// lava caves & obsidian forge, sky courier runs, night-market favours, the expedition log, new evolutions,
// soundtrack layers & crowds, voiced festivals, dialogue text size, postcards, the personalised title screen,
// German & Japanese dialogue, room-name co-op, the mod gallery, co-op replays and the frame-time overlay.
//   Run: node tools/smoke-six.mjs
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CHROME = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && fs.existsSync(p));
const out = new URL('./shots/', import.meta.url); fs.mkdirSync(out, { recursive: true });
const PORT = 5190, ROOM_PORT = 8791;
const server = await createServer({ server: { port: PORT }, logLevel: 'error' }); await server.listen();
const syncDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dh-sync-'));
const sync = spawn(process.execPath, [fileURLToPath(new URL('./sync-server.mjs', import.meta.url))], { env: { ...process.env, PORT: String(ROOM_PORT), SAVES: syncDir }, stdio: 'ignore' });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: [...(process.env.CI ? ['--no-sandbox'] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 800 });
const errors = [];
const watch = (p, tag) => { p.on('pageerror', (e) => errors.push(`${tag} pageerror: ${e.message}\n${(e.stack || '').split('\n').slice(0, 3).join('\n')}`)); p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(`${tag} console: ${m.text()}`); }); };
watch(page, 'A');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (n, p = page) => p.screenshot({ path: fileURLToPath(new URL('g-' + n + '.png', out)) });
const run = (fn, ...a) => page.evaluate(fn, ...a);
const results = [];
const check = (name, ok, info = '') => results.push([ok ? 'PASS' : 'FAIL', name, typeof info === 'string' ? info : JSON.stringify(info)]);
const closeAll = (p = page) => p.evaluate(() => { const g = window.game, u = g.ui; u.closePanel(); u.dialogEl.classList.add('hidden'); u.dopts = {}; u.summaryEl.classList.add('hidden'); g.transitioning = false; u.fade(false); if (g.scene) { g.scene = null; g.camFocus = null; } g.sceneSkip = null; });
const newDay = () => run(() => new Promise((res) => { const g = window.game; g.newDay(false); setTimeout(() => { g.ui.summaryEl.classList.add('hidden'); g.ui.fade(false); g.transitioning = false; res(g.ui.summaryEl.innerText); }, 1300); }));

async function startGame(p, name = 'Robin') {
  await p.goto(`http://localhost:${PORT}/`); await p.evaluate(() => localStorage.clear()); await p.reload(); await wait(500);
  await p.click('#newg'); await wait(250); await p.click('[data-a="new"][data-n="1"]'); await wait(300);
  await p.type('#pname', name); await p.click('#start'); await wait(1000);
  await p.evaluate(() => { const g = window.game; g.cutscene = null; g.train = null; g.hidePlayer = false; g.s.flags.intro = false; g.npc('bramble').freeze = 0; for (const id in g.s.rel) g.s.rel[id].met = true; g.s.flags.gotTools = true; ['hoe', 'can', 'axe', 'pick', 'scythe', 'rod', 'sword'].forEach((t, i) => (g.s.inv[i] = { id: t, n: 1 })); g.s.gold = 999999; g.s.invSize = 36; g.s.flags.tut = -1; });
  await closeAll(p);
}
await startGame(page);
await run(() => { window.freeTiles = (m, n, y0 = 30) => { const out = []; for (let y = y0; y < m.h - 3 && out.length < n; y++) for (let x = 12; x < m.w - 12 && out.length < n; x++) if (m.free(x, y) && [1, 2, 11, 21].includes(m.get(x, y)) && !m.warpAt(x, y)) out.push({ x, y }); return out; }; window.dlg = () => { const g = window.game; g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {}; }; window.pick = (re) => { const c = (window.game.ui.dopts.choices || []).find((x) => re.test(x.label)); if (c?.fn) c.fn(); return !!c; }; });

// ======================= FARMING =======================
const disease = await run(async () => {
  const F6 = await import('/src/game/farm6.ts'); const FP = await import('/src/game/farmplus.ts'); const g = window.game, s = g.s, m = g.world.get('farm'); s.season = 0;
  const [a, b, c] = window.freeTiles(m, 3, 32).filter((p, i, arr) => i === 0 || p.x === arr[0].x + i).slice(0, 3);
  const mk = (p) => { m.set(p.x, p.y, 9); return m.add('crop', p.x, p.y, { solid: false, data: { crop: 'potato', grown: 6 } }); };
  const A = mk(a), B = mk(b), C = mk(c);
  A.data.disease = 'blight'; A.data.sick = 0;
  const grownBefore = A.data.grown; FP.growCrops(g, m, true, false, 0); const stalled = A.data.grown === grownBefore;
  const blocked = F6.harvestBlock(g, A);
  const origRand = Math.random; Math.random = () => 0.01; const lines = []; F6.overnightDisease(g, [m], true, lines); Math.random = origRand;
  const spread = !!B.data.disease;
  g.enterMap('farm', B.x, B.y + 1, 0); g.addItem('herbal_spray', 1, true); s.slot = s.inv.findIndex((x) => x?.id === 'herbal_spray'); g.target = { x: B.x, y: B.y }; g.useHeld(false);
  const cured = !B.data.disease && B.data.immune === s.season;
  for (let i = 0; i < 4; i++) F6.overnightDisease(g, [m], false, []);
  const r = { stalled, blocked, spread, cured, aDead: !!A.data.dead, lines: lines.length, recipe: true };
  for (const o of [A, B, C]) m.remove(o);
  return r;
});
check('crop diseases appear in wet weather, stop growth, block harvest, spread, kill after 4 nights; herbal spray cures and protects', disease.stalled && disease.blocked && disease.spread && disease.cured && disease.aDead && disease.lines >= 1, disease);
await closeAll();
const climate = await run(async () => {
  const F6 = await import('/src/game/farm6.ts'); const { SHOPS } = await import('/src/data/shops.ts'); const g = window.game, s = g.s;
  const before = SHOPS.store.stock(s).some((e) => e.id === 'pineapple_seed');
  s.greenhouseLvl = 1; g.world.invalidate('greenhouse');
  const after = SHOPS.store.stock(s).some((e) => e.id === 'pineapple_seed');
  g.enterMap('greenhouse', -1, -1, 0); const gh = g.map; const panel = gh.objs.find((o) => o.kind === 'zonepanel');
  const farm = g.world.get('farm');
  const outdoor = F6.zoneBlocked(g, farm, { x: 1, y: 1, data: { crop: 'pineapple' } });
  const tempBlocked = F6.zoneBlocked(g, gh, { x: 3, y: 3, data: { crop: 'pineapple' } });
  g.interactObj(panel); const html = document.querySelector('#panel').innerText;
  [...document.querySelectorAll('#panel button')].find((b) => /Tropical/.test(b.textContent)).click();
  const tropicalOk = !F6.zoneBlocked(g, gh, { x: 3, y: 3, data: { crop: 'pineapple' } });
  const ordinary = !F6.zoneBlocked(g, gh, { x: 3, y: 3, data: { crop: 'turnip' } });
  return { before, after, panel: !!panel, outdoor, tempBlocked, tropicalOk, ordinary, ui: /Climate/.test(html) };
});
check('greenhouse climate beds: exotic seeds once restored; pineapple grows only in a tropical bed', !climate.before && climate.after && climate.panel && climate.outdoor && climate.tempBlocked && climate.tropicalOk && climate.ordinary && climate.ui, climate);
await shot('climate'); await closeAll();
const show = await run(async () => {
  const F6 = await import('/src/game/farm6.ts'); const g = window.game, s = g.s;
  s.coopLvl = 1; s.animals.push({ type: 'chicken', name: 'Pecky', heart: 900, age: 20, fed: true, pet: true, produce: null, home: 'coop' });
  const a = s.animals[s.animals.length - 1];
  F6.animalOptions(g, a); const labels = g.ui.dopts.choices.map((c) => c.label);
  window.pick(/Groom/); F6.animalOptions(g, a); window.pick(/Train/);
  a.training = 10;
  s.season = 0; s.day = 18; s.time = 600; F6.showBoard(g); const offered = (g.ui.dopts.choices || []).length > 1;
  window.dlg(); s.flags.show_fernmouth_1 = false; delete s.flags['show_fernmouth_' + s.year];
  const seq = [1, 0, 0, 0, 0, 0, 0]; let i = 0;
  const place = F6.judgeShow(g, { id: 'show_fernmouth', ...F6.SHOWS.show_fernmouth }, a, () => seq[i++] ?? 0);
  return { labels, groomed: a.groomed !== undefined, training: a.training, offered, place, cup: g.count('show_cup') };
});
check('grooming and training animals, then the show circuit by train (a win brings the Show Circuit Cup)', show.labels.some((l) => /Groom/.test(l)) && show.labels.some((l) => /Train/.test(l)) && show.groomed && show.offered && show.place === 1 && show.cup === 1, show);
await closeAll();
const land = await run(async () => {
  const F6 = await import('/src/game/farm6.ts'); const { SHOPS } = await import('/src/data/shops.ts'); const g = window.game, s = g.s;
  const listed = SHOPS.carpenter ? SHOPS.carpenter.stock(s).filter((e) => e.id?.startsWith('land_')).length : Object.values(SHOPS).flatMap((sh) => sh.stock(s)).filter((e) => e.id?.startsWith('land_')).length;
  g.enterMap('farm', 30, 20, 0);
  const gold = s.gold; g.buyEntry({ kind: 'unique', id: 'land_vineyard', price: 15000 }, 1);
  const paid = gold - s.gold; const farm = g.world.get('farm'); const gate = farm.objs.find((o) => o.kind === 'landgate' && o.data.to === 'vineyard');
  F6.buyLand(g, 'marsh'); F6.buyLand(g, 'meadow');
  g.interactObj(gate); await new Promise((r) => setTimeout(r, 900));
  const map = g.map.id; const vm = g.map;
  const t = window.freeTiles(vm, 1, 5)[0]; vm.set(t.x, t.y, 9); const crop = vm.add('crop', t.x, t.y, { solid: false, data: { crop: 'grape', grown: 0 } }); vm.watered.add(t.y * vm.w + t.x);
  F6.overnightLand(g, true, false, s.season);
  const bonus = F6.vineyardBonus(vm, 'grape');
  const exit = vm.warps.find((w) => w.to === 'farm');
  g.enterMap('farm', 30, 20, 0); g.world.saveAll(); g.world.invalidate('land_vineyard');
  const still = g.world.get('land_vineyard').objs.some((o) => o.kind === 'crop' && o.x === t.x && o.y === t.y && o.data.crop === 'grape');
  return { listed, paid, gate: !!gate, gates: farm.objs.filter((o) => o.kind === 'landgate').length, map, grew: crop.data.grown >= 1, bonus, exit: !!exit, still };
});
check('buying land beyond the fences: a vineyard, a marsh and a meadow, each through its own farm gate', land.listed === 3 && land.paid === 15000 && land.gate && land.gates === 3 && land.map === 'land_vineyard' && land.grew && land.bonus === 0.25 && land.exit && land.still, land);
await closeAll();
const horse = await run(async () => {
  const F6 = await import('/src/game/farm6.ts'); const g = window.game, s = g.s;
  g.buyEntry({ kind: 'unique', id: 'horse', price: 5000 }, 1); await new Promise((r) => setTimeout(r, 100));
  const prompt = document.querySelector('.promptin, #prompt input'); if (prompt) { prompt.value = 'Biscuit'; } g.ui.closePanel();
  if (!s.flags.horse) F6.buyHorse(g);
  s.flags.horse.name = 'Biscuit';
  g.enterMap('land_meadow', -1, -1, 0); const h = g.map.objs.find((o) => o.kind === 'horse');
  g.interactObj(h); const bond1 = s.flags.horse.bond;
  g.enterMap('farm', 30, 20, 0);
  s.slot = s.inv.findIndex((x) => x?.id === 'horse_whistle'); g.useHeld(false);
  const riding = !!s.flags.riding, speed = F6.rideSpeed(g);
  g.enterMap('house', -1, -1, 0); const offIndoors = !s.flags.riding;
  g.enterMap('farm', 30, 20, 0);
  s.season = 1; s.day = 8; s.time = 600; g.enterMap('beach', -1, -1, 0);
  const talked = F6.gallopTalk(g, 'farley'); window.dlg();
  s.flags.horse.bond = 1000; s.flags.horse.groomed = (await import('/src/game/state.ts')).absDay(s);
  const place = F6.runGallop(g, () => 0.99);
  return { owned: !!s.flags.horse, whistle: g.count('horse_whistle'), horseInMeadow: !!h, bond1, riding, speed, offIndoors, talked, place, trophy: g.count('gallop_trophy') };
});
check('horses: buy one for the meadow, groom it, ride with the whistle (faster), and win the Midsummer Gallop', horse.owned && horse.whistle === 1 && horse.horseInMeadow && horse.bond1 > 100 && horse.riding && horse.speed > 1.5 && horse.offIndoors && horse.talked && horse.place === 1 && horse.trophy === 1, horse);
await closeAll(); await run(() => window.game.enterMap('farm', 30, 20, 0));
const fest = await run(async () => {
  const F6 = await import('/src/game/farm6.ts'); const g = window.game, s = g.s;
  s.season = 2; s.day = 5; s.time = 600; const lines = []; F6.eventMorning(g, lines);
  const farm = g.world.get('farm'); const table = farm.objs.find((o) => o.kind === 'eventtable');
  const guest = F6.eventGuests(s)[0]; const sched = F6.eventSchedule(g, guest);
  g.addItem('apple', 6, true); const pts = s.rel[guest].pts;
  g.interactObj(table);
  return { lines, table: !!table, kind: table?.data.kind, sched, juice: g.count('juice'), done: table?.data.done, liked: s.rel[guest].pts > pts };
});
check('farm festival days: apple pressing on your farm, with friends gathering at the table', fest.lines.length === 1 && fest.table && fest.kind === 'pressing' && /^farm:fe0$/.test(fest.sched || '') && fest.juice >= 6 && fest.done && fest.liked, fest);
await closeAll();

// ======================= TOWN =======================
const wed = await run(async () => {
  const TW5 = await import('/src/game/town5.ts'); const g = window.game, s = g.s;
  const { absDay } = await import('/src/game/state.ts');
  s.life.isolde = 'engaged'; s.life.isoldeDay = absDay(s);
  const isolde = g.npc('isolde') || { def: (await import('/src/data/npcs.ts')).NPC_BY_ID.isolde };
  const asked = TW5.weddingTalk(g, isolde); window.dlg();
  const good = { flowers: 'moonpetal', food: 'berry_tart', seats: { bramble: 'A', marjorie: 'A', pippa: 'A', clem: 'A', desmond: 'A', hob: 'B', rowan: 'B', silas: 'B' } };
  const bad = { flowers: '', food: '', seats: { bramble: 'A', silas: 'A', marjorie: 'B', hob: 'B', rowan: 'A', desmond: 'A', pippa: 'B', clem: 'A' } };
  const sg = TW5.planScore('isolde', good), sb = TW5.planScore('isolde', bad);
  TW5.openPlanner(g, 'isolde'); const planner = /Wedding/.test(document.querySelector('#panel').innerText); g.ui.closePanel();
  s.life.weddings.isolde.plan = good; s.life.weddings.isolde.day = absDay(s);
  const mail = s.mail.length; const lines = []; TW5.weddingMorning(g, lines);
  return { asked, sg, sb, planner, stage: s.life.weddings.isolde.stage, isolde: s.life.isolde, lines, mail: s.mail.length - mail };
});
check('villager weddings: help Isolde and Farley plan flowers, food and seating (old feuds matter)', wed.asked && wed.sg > 70 && wed.sb < 0 && wed.planner && wed.stage === 'married' && wed.isolde === 'married' && /most beautiful/.test(wed.lines[0] || '') && wed.mail === 1, wed);
await closeAll();
const town3auto = fs.readFileSync(new URL('../src/game/town3.ts', import.meta.url), 'utf8');
check('the old automatic Isolde wedding is replaced by the planner', /if \(false && /.test(town3auto), '');
const marlowe = await run(async () => {
  const TW5 = await import('/src/game/town5.ts'); const { NPC_BY_ID } = await import('/src/data/npcs.ts'); const g = window.game, s = g.s;
  const away = TW5.newcomerSchedule(g, 'kit');
  s.year = 2; const lines = []; TW5.moveInMorning(g, lines); s.year = 1;
  g.world.buildOutdoors(); const town = g.world.get('town');
  return { defs: ['juno', 'theo', 'kit'].every((id) => !!NPC_BY_ID[id]), away, moved: TW5.movedIn(s), lines, after: TW5.newcomerSchedule(g, 'kit'), cottage: !!town.spots.marlowe1 };
});
check('a new family (the Marlowes) moves to town once it grows', marlowe.defs && marlowe.away === 'away' && marlowe.moved && marlowe.lines.length === 1 && marlowe.after === null && marlowe.cottage, marlowe);
const fete = await run(async () => {
  const TW5 = await import('/src/game/town5.ts'); const g = window.game, s = g.s;
  s.season = 1; s.day = 2; TW5.openFete(g); const ui = /Fête/.test(document.querySelector('#panel').innerText); g.ui.closePanel();
  const gold = s.gold; const day = TW5.freeDays(1).find((d) => d > 2);
  TW5.planFete(g, { season: 1, day, games: ['sack', 'tug', 'pie'], prize: 1000 });
  s.day = day; s.time = 700; g.world.buildOutdoors(); const town = g.world.get('town');
  const stalls = town.objs.filter((o) => o.kind === 'fetegame').length;
  const sched = TW5.feteSchedule(g, 'pippa');
  TW5.feteGame(g, 'sack'); window.dlg(); TW5.feteGame(g, 'sack');
  const pts = s.rel.pippa.pts; s.day = day + 1; const lines = []; TW5.feteMorning(g, lines);
  return { ui, paid: gold - s.gold, stalls, sched, tried: s.life.fete.won.length, done: s.life.fete.done, lines, liked: s.rel.pippa.pts > pts };
});
check('the town fête you design: day, three games and a prize pot; the whole town comes', fete.ui && fete.paid === 1000 && fete.stalls >= 3 && /^town:fest_\d+$/.test(fete.sched || '') && fete.tried === 1 && fete.done && fete.lines.length === 1 && fete.liked, fete);
await closeAll();
const hobby = await run(async () => {
  const TW5 = await import('/src/game/town5.ts'); const g = window.game, s = g.s;
  s.rel.goldie.pts = 1000; s.rel.goldie.talked = false; s.time = 600;
  const npc = g.npc('goldie') || { def: (await import('/src/data/npcs.ts')).NPC_BY_ID.goldie };
  const before = TW5.hobbyTalk(g, npc); s.rel.goldie.talked = true; const offered = TW5.hobbyTalk(g, npc); window.dlg();
  for (let i = 0; i < 3; i++) { TW5.doHobby(g, 'goldie'); window.dlg(); s.time = 600; }
  return { before, offered, count: s.life.hobby.goldie, gift: g.count('spinner') };
});
check('shared hobbies: go fishing with Goldie (painting with Ellis, mushrooming with Juniper); a gift after three outings', !hobby.before && hobby.offered && hobby.count === 3 && hobby.gift >= 1, hobby);
await closeAll();
const mayor = await run(async () => {
  const TW5 = await import('/src/game/town5.ts'); const g = window.game, s = g.s;
  const opt = TW5.standOption(g);
  TW5.openCampaign(g); const btns = [...document.querySelectorAll('#panel button')];
  btns.find((b) => /Hold a town f/.test(b.textContent)).click(); btns.find((b) => /Plant the square/.test(b.textContent)).click(); btns.find((b) => /Launch/.test(b.textContent)).click();
  s.season = 2; s.day = 10; for (const id of Object.keys(s.rel)) { s.rel[id].pts = 1000; TW5.campaignHeard(g, id); }
  s.rel.bramble.pts = 0; s.day = 21; const lines = []; const handled = TW5.playerElection(g, lines);
  g.addItem('sunbell', 20, true); TW5.giveFlowers(g); const ml = []; TW5.mayorMorning(g, ml);
  return { opt: !!opt, promises: s.life.campaign?.promises, handled, mayor: TW5.isMayor(s), sash: g.count('mayor_sash'), lines, kept: s.life.campaign.kept };
});
check('standing for mayor: two promises, a campaign, a count on Autumn 21, and a council that holds you to it', mayor.opt && mayor.promises?.length === 2 && mayor.handled && mayor.mayor && mayor.sash === 1 && mayor.kept.length === 2, mayor);
await closeAll();
const diary = await run(async () => {
  const TW5 = await import('/src/game/town5.ts'); const g = window.game, s = g.s;
  s.flags.diary = []; s.flags.diarySpot = { map: 'beach', n: 1 }; g.world.buildOutdoors();
  const beach = g.world.get('beach'); const pg = beach.objs.find((o) => o.data?.item === 'diary_page');
  const gold = s.gold;
  for (let i = 0; i < 8; i++) { g.addItem('diary_page', 1, true); TW5.readPage(g, i); window.dlg(); }
  TW5.openDiary(g); const panel = document.querySelector('#panel').innerText;
  return { placed: !!pg, read: s.flags.diary.length, watch: g.count('dunmore_watch'), gold: s.gold - gold, panel: /8\/8/.test(panel) };
});
check("Grandpa Dunmore's diary: pages turn up around the valley; all eight bring his pocket watch", diary.placed && diary.read === 8 && diary.watch === 1 && diary.gold === 2000 && diary.panel, diary);
await closeAll();

// ======================= ADVENTURE =======================
const abyss = await run(async () => {
  const AD5 = await import('/src/game/adventure5.ts'); const g = window.game, s = g.s;
  s.flags.sub = true; s.flags.kingdomSeen = true;
  g.enterMap('trench:1', -1, -1, 0); const noGate = !g.map.objs.some((o) => o.kind === 'abyssgate');
  g.buyEntry({ kind: 'unique', id: 'hull', price: 15000 }, 1); g.world.invalidate('trench:1'); g.enterMap('trench:1', -1, -1, 0);
  const gate = g.map.objs.find((o) => o.kind === 'abyssgate');
  g.interactObj(gate); window.pick(/Descend/); await new Promise((r) => setTimeout(r, 900));
  const map = g.map.id, guardian = g.enemies.find((e) => e.type === 'guardian');
  const chest = g.map.objs.find((o) => o.kind === 'chest');
  g.interactObj(chest); const sealed = g.count('abyssal_crown') === 0;
  s.slot = s.inv.findIndex((x) => x?.id === 'sword'); const swordOk = AD5.swordAllowed(g);
  if (guardian) g.killEnemy(guardian); window.dlg();
  g.interactObj(chest); window.dlg();
  return { noGate, hull: !!s.flags.hull, gate: !!gate, map, guardian: !!guardian, hp: guardian?.maxHp, sealed, swordOk, down: !!s.flags.guardianDown, crown: g.count('abyssal_crown'), pearl: g.count('abyss_pearl') };
});
check('the abyssal city: a reinforced hull, a guardian to defeat and its sealed chest (the Abyssal Crown)', abyss.noGate && abyss.hull && abyss.gate && abyss.map === 'abyss' && abyss.guardian && abyss.hp === 140 && abyss.sealed && abyss.swordOk && abyss.down && abyss.crown === 1, abyss);
await closeAll(); await shot('abyss'); await run(() => window.game.enterMap('farm', 30, 20, 0));
const lava = await run(async () => {
  const AD5 = await import('/src/game/adventure5.ts'); const { FISH } = await import('/src/data/items.ts'); const g = window.game, s = g.s;
  g.enterMap('island:9100', -1, -1, 3); const mouth = g.map.objs.find((o) => o.kind === 'cavemouth');
  g.interactObj(mouth); await new Promise((r) => setTimeout(r, 900));
  const map = g.map.id, firefish = AD5.firefishOk(g);
  const lavaFish = Object.values(FISH || {}).filter((f) => f.where?.includes('lava')).map((f) => f.id);
  for (const t of ['hoe', 'can', 'axe', 'pick', 'rod', 'sword']) s.tools[t] = 3;
  g.addItem('obsidian', 10, true); g.addItem('fire_quartz', 2, true);
  const forge = g.map.objs.find((o) => o.kind === 'oforge'); g.interactObj(forge);
  const choice = g.ui.dopts.choices.find((c) => /obsidian pickaxe|obsidian pick/i.test(c.label)) || g.ui.dopts.choices[0]; const gold = s.gold; choice.fn();
  const up = g.map.objs.find((o) => o.kind === 'ladder_up'); g.interactObj(up); await new Promise((r) => setTimeout(r, 900));
  return { mouth: !!mouth, map, firefish, lavaFish, tool4: Object.values(s.tools).includes(4), paid: gold - s.gold, back: g.map.id, label: choice.label };
});
check('the lava caves under Cinder Isle: fire-fishing and an obsidian forge (tools beyond gold)', lava.mouth && lava.map === 'lavacave' && lava.firefish && lava.tool4 && lava.paid === 5000 && lava.back === 'island:9100', lava);
await closeAll(); await run(() => window.game.enterMap('farm', 30, 20, 0));
const courier = await run(async () => {
  const AD5 = await import('/src/game/adventure5.ts'); const AD4 = await import('/src/game/adventure4.ts'); const g = window.game, s = g.s;
  let seed = 0; while (AD4.skyWeather(seed) === 'stormy') seed++;
  g.enterMap(`sky:${seed}`, -1, -1, 3); const m = g.map;
  const post = m.objs.find((o) => o.kind === 'skypost'), boxes = m.objs.filter((o) => o.kind === 'skymailbox');
  g.interactObj(post); window.pick(/Take the parcels/);
  const parcels = g.count('parcel'); const gold = s.gold;
  AD5.courierTick(g, 10);
  for (const b of boxes) g.interactObj(b);
  window.dlg();
  return { post: !!post, boxes: boxes.length, parcels, active: AD5.courierActive(), pay: s.gold - gold, left: g.count('parcel'), done: s.tally.courier };
});
check('sky courier runs: three parcels, three mailboxes, two minutes (faster pays more)', courier.post && courier.boxes === 3 && courier.parcels === 3 && !courier.active && courier.pay > 300 && courier.left === 0 && courier.done === 1, courier);
await closeAll(); await run(() => window.game.enterMap('farm', 30, 20, 0));
const favour = await run(async () => {
  const AD5 = await import('/src/game/adventure5.ts'); const { SHOPS } = await import('/src/data/shops.ts'); const g = window.game, s = g.s;
  const before = SHOPS.nm_creature.stock(s).some((e) => e.id === 'lumi_lamp');
  g.addItem('mushroom', 5, true);
  const offered = AD5.stallFavour(g, 'nm_creature'); window.pick(/Hand over/); window.dlg();
  const after = SHOPS.nm_creature.stock(s).some((e) => e.id === 'lumi_lamp');
  const again = AD5.stallFavour(g, 'nm_creature');
  return { before, offered, after, again, left: g.count('mushroom') };
});
check('night-market favours: help a trader and new stock appears at their stall', !favour.before && favour.offered && favour.after && !favour.again && favour.left === 0, favour);
await closeAll();
const exped = await run(async () => {
  const AD5 = await import('/src/game/adventure5.ts'); const g = window.game, s = g.s;
  AD5.openExpedition(g); const text = document.querySelector('#panel').innerText; const cv = !!document.querySelector('#panel canvas[aria-label*="fog"]');
  return { visited: Object.keys(s.flags.visited || {}), abyss: /The Abyssal City/.test(text), lava: /The Lava Caves/.test(text), cv };
});
check('the expedition log: a fog-of-war sea chart and every place you have found', exped.abyss && exped.lava && exped.cv && exped.visited.includes('abyss'), exped);
await shot('expedition'); await closeAll();
const evos = await run(async () => { const A2 = await import('/src/game/adventure2.ts'); return { l: A2.EVOS.lumiwing?.name, c: A2.EVOS.cinderling?.name }; });
check('two new creature evolutions: the Starlit Lumiwing and the Magma Cinderling', evos.l === 'Starlit Lumiwing' && evos.c === 'Magma Cinderling', evos);

// ======================= PRESENTATION =======================
const layers = await run(async () => {
  const PR4 = await import('/src/game/present4.ts'); const g = window.game, s = g.s;
  const saved = Object.fromEntries(Object.entries(s.rel).map(([k, v]) => [k, v.pts]));
  for (const id in s.rel) s.rel[id].pts = 0; const lo = PR4.layerCount(g);
  for (const id in s.rel) s.rel[id].pts = 900; s.rep = { ...(s.rep || {}), score: 80 }; const hi = PR4.layerCount(g);
  PR4.updateAudio(g); const audioLayers = g.audio.layers;
  s.season = 0; s.day = 13; s.time = 600; g.enterMap('town', -1, -1, 0); PR4.updateAudio(g); const crowd = g.audio.crowd;
  for (const [k, v] of Object.entries(saved)) s.rel[k].pts = v;
  return { lo, hi, audioLayers, crowd };
});
check('the soundtrack gains layers as the valley comes alive, and festivals have a crowd', layers.hi > layers.lo && layers.audioLayers === layers.hi && layers.crowd, layers);
const voiced = await run(async () => {
  const PR4 = await import('/src/game/present4.ts'); const g = window.game;
  const said = []; const real = window.speechSynthesis;
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { cancel() {}, speak(u) { said.push(u.text); } } });
  PR4.festSpeak(g, 'Mayor Bramble', '*clears throat* Welcome, one and all, to the Egg Hunt!');
  PR4.festSpeak(g, 'Pippa', 'Not the host, so not read aloud.');
  g.settings.festVoice = false; PR4.festSpeak(g, 'Mayor Bramble', 'Muted.'); g.settings.festVoice = true;
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: real });
  return { said };
});
check('voiced festivals: the host is read aloud (the dialogue box is the subtitle), and it can be switched off', voiced.said.length === 1 && /^Welcome, one and all/.test(voiced.said[0]), voiced);
await run(() => window.game.enterMap('farm', 30, 20, 0)); await closeAll();
const text = await run(async () => {
  const g = window.game; g.settings.dialogueScale = 1.5; g.settings.lineSpacing = 'wide'; g.applySettings();
  g.ui.dialog('Pippa', 'Testing the bigger words.'); await new Promise((r) => setTimeout(r, 300));
  const t = document.querySelector('#dialog .text'); const cs = getComputedStyle(t);
  const r = { size: parseFloat(cs.fontSize), lh: parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) };
  g.settings.dialogueScale = 1; g.settings.lineSpacing = 'normal'; g.applySettings(); return r;
});
check('dialogue text size and line spacing settings', text.size >= 27 && text.lh > 1.9, text);
await closeAll();
const post = await run(async () => {
  const PR4 = await import('/src/game/present4.ts'); const g = window.game, s = g.s;
  s.rel.clem.pts = 100; PR4.sendPostcard(g, 'clem', { id: 'p1', label: 'Spring 3, Year 1' });
  const pts = s.rel.clem.pts; PR4.sendPostcard(g, 'clem', { id: 'p2', label: 'again' }); const second = s.rel.clem.pts;
  let line = null; for (let i = 0; i < 20 && !line; i++) line = PR4.postcardLine(g, 'clem');
  return { first: pts - 100, weekly: second === pts, line };
});
check('postcards from scrapbook photos: villagers pin them up (and like you more, once a week)', post.first === 80 && post.weekly && /pinned your postcard/.test(post.line || ''), post);
const tr = await run(async () => {
  const I = await import('/src/game/i18n.ts'); const D = await import('/src/i18n/dialogue.ts'); const D2 = await import('/src/i18n/dialogue2.ts');
  const line = D.DIALOGUE[3][0], fest = 'Clem entered a pie again. She always enters a pie.';
  I.setLang('de'); const de = [I.t(line), I.t(fest), I.t('Expedition log')];
  I.setLang('ja'); const ja = [I.t(line), I.t(fest)];
  I.setLang('es'); const es = I.t(fest); I.setLang('en');
  return { rows: D.DIALOGUE.length, de2: D2.DIALOGUE2_COUNT, de, ja, es };
});
check('villager dialogue in German and Japanese; festival chatter in all four languages', tr.rows === tr.de2 && /Gans/.test(tr.de[0]) && /Kuchen/.test(tr.de[1]) && tr.de[2] === 'Expeditionslogbuch' && /ガチョウ/.test(tr.ja[0]) && /パイ/.test(tr.ja[1]) && /tarta/.test(tr.es), tr);
const overlay = await run(async () => {
  const g = window.game; g.settings.perfOverlay = true; await new Promise((r) => setTimeout(r, 700));
  const el = document.querySelector('#perfoverlay'); const txt = el?.innerText || '';
  g.settings.perfOverlay = false; await new Promise((r) => setTimeout(r, 200));
  const TECH3 = await import('/src/game/tech3.ts');
  return { shown: /draw/.test(txt) && /budget 8ms/.test(txt), gone: !document.querySelector('#perfoverlay'), stats: TECH3.drawStats().n };
});
check('the frame-time overlay shows how long each frame takes to draw', overlay.shown && overlay.gone && overlay.stats > 5, overlay);

// ======================= TECH: co-op by room name + replays =======================
await run(() => { const g = window.game; g.enterMap('farm', 36, 14, 0); g.s.time = 700; g.settings.roomServer = `http://localhost:${8791}`; });
const roomName = await run(async () => { const T3 = await import('/src/game/tech3.ts'); return await T3.hostRoom(window.game, () => {}); });
const ctx = await browser.createBrowserContext(); const p2 = await ctx.newPage(); await p2.setViewport({ width: 1000, height: 700 }); watch(p2, 'B');
await p2.goto(`http://localhost:${PORT}/`); await wait(600);
await p2.click('#join'); await wait(300); await p2.type('#jname', 'Sam');
await p2.evaluate((name, srv) => { document.querySelector('#jroom').closest('details').open = true; document.querySelector('#jroom').value = name; document.querySelector('#jroomsrv').value = srv; }, roomName, `http://localhost:${ROOM_PORT}`);
await p2.click('#jroomgo');
let joined = false; for (let i = 0; i < 80 && !joined; i++) { await wait(200); joined = await p2.evaluate(() => !!window.game.playing && window.game.s?.saveSlot === 0); }
await page.bringToFront(); await wait(2500);
const hostPeers = await run(() => (window.game.coop?.peers || []).map((p) => p.name));
check('co-op by room name: four words through the sync server instead of codes', /^[a-z]+(-[a-z]+){3}$/.test(roomName || '') && joined && hostPeers.includes('Sam'), { roomName, joined, hostPeers });
await shot('room-coop', p2);
await ctx.close(); await page.bringToFront(); await wait(1500);
const replays = await run(async () => {
  const T3 = await import('/src/game/tech3.ts'); const g = window.game;
  for (let i = 0; i < 20 && T3.recording(); i++) await new Promise((r) => setTimeout(r, 200));
  if (T3.recording()) await T3.saveReplay();
  const list = await T3.listReplays();
  await T3.openReplays(g); const panel = document.querySelector('#panel').innerText;
  [...document.querySelectorAll('#panel button')].find((b) => /Watch/.test(b.textContent))?.click(); await new Promise((r) => setTimeout(r, 400));
  return { n: list.length, frames: list[0]?.frames.length, panel: /Co-op Replays/.test(panel), playing: !!document.querySelector('#panel canvas[aria-label="Replay of the farm"]') };
});
check('co-op sessions are recorded and can be replayed as a timelapse', replays.n >= 1 && replays.frames > 4 && replays.panel && replays.playing, replays);
await shot('replay'); await closeAll();
// personalised title + mod gallery (title screen)
await run(async () => { const S = await import('/src/game/state.ts'); const g = window.game; g.s.season = 2; g.world.saveAll(); S.saveGame(g.s); });
await page.goto(`http://localhost:${PORT}/`); await wait(900);
const title = await run(() => ({ label: document.getElementById('season-label')?.textContent || '', personal: !!window.titleScene?.personal, season: window.titleScene?.season }));
check('the title screen shows your own farmer, in your farm\'s season', title.personal && title.season === 2 && /Autumn at/.test(title.label), title);
await page.click('#mods'); await wait(400);
const gallery = await run(async () => {
  const box = document.querySelector('#modcat'); const rows = box ? [...box.querySelectorAll('.slotrow')] : [];
  const prev = rows.filter((r) => r.querySelector('canvas[aria-label^="Preview of"]')).length;
  const star = rows[rows.length - 1]?.querySelector('[aria-label="5 stars"]'); star?.click();
  const T3 = await import('/src/game/tech3.ts');
  return { rows: rows.length, prev, rated: Object.values(T3.ratings()).includes(5) };
});
check('the mod gallery: previews drawn by the game and star ratings (best-rated first)', gallery.rows >= 1 && gallery.prev === gallery.rows && gallery.rated, gallery);
await shot('mod-gallery');
const arrive = await run(async () => { const { NPCS } = await import('/src/data/npcs.ts'); return NPCS.filter((n) => (n.schedule || []).some((e) => e.at === 'station:arrive')).map((n) => n.id); });
check('nobody stands where you step off the train (the station arrival spot is kept clear)', arrive.length === 0, arrive);
const ci = fs.readFileSync(new URL('../.github/workflows/tests.yml', import.meta.url), 'utf8');
check('CI runs the save-migration, accessibility, performance and batch-six tests', /migrate-test/.test(ci) && /a11y/.test(ci) && /perf\.mjs/.test(ci) && /smoke-six/.test(ci), '');

console.log(results.map((r) => `${r[0]}  ${r[1]}${r[0] === 'FAIL' ? '  ' + r[2] : ''}`).join('\n'));
console.log(`\n${results.filter((r) => r[0] === 'PASS').length}/${results.length} passed`);
console.log('\nERRORS:', errors.length ? errors.slice(0, 15) : 'none');
await browser.close(); await server.close(); sync.kill(); fs.rmSync(syncDir, { recursive: true, force: true });

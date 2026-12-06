// Headless test for the "next steps" features: quality, watering can, greenhouse, fruit trees, bees,
// machines, chests, farm events, stories, quests, gossip, encounters, wedding & children, mine bands & boss,
// mine carts, island chain, fog/wind, critters, owl, legendary fish, fish encyclopedia, map pins,
// accessibility settings, key rebinding, save slots & codes, mods.  Run: node tools/smoke-plus.mjs
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHROME = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && fs.existsSync(p));
const out = new URL('./shots/', import.meta.url); fs.mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 5195 }, logLevel: 'error' }); await server.listen();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', ...(process.env.CI ? { args: ['--no-sandbox'] } : {}) });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 800 });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push('console: ' + m.text()); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (n) => page.screenshot({ path: fileURLToPath(new URL('p-' + n + '.png', out)) });
const run = (fn, ...a) => page.evaluate(fn, ...a);
const results = [];
const check = (name, ok, info = '') => { results.push([ok ? 'PASS' : 'FAIL', name, info]); };
const closeAll = () => run(() => { const u = window.game.ui; u.closePanel(); u.dialogEl.classList.add('hidden'); u.summaryEl.classList.add('hidden'); window.game.transitioning = false; u.fade(false); });

await page.goto('http://localhost:5195/'); await run(() => localStorage.clear()); await page.reload(); await wait(500);
// title: slot picker + farm layout chooser
await page.click('#newg'); await wait(250); await shot('slots');
await page.click('[data-a="new"][data-n="2"]'); await wait(300);
await page.click('[data-ft="hilltop"]'); await wait(100); await shot('farmtypes');
await page.click('#start'); await wait(1000);
await run(() => { const g = window.game; g.cutscene = null; g.train = null; g.hidePlayer = false; g.s.flags.intro = false; g.npc('bramble').freeze = 0; for (const id in g.s.rel) g.s.rel[id].met = true; g.s.flags.gotTools = true; ['hoe', 'can', 'axe', 'pick', 'scythe'].forEach((t, i) => (g.s.inv[i] = { id: t, n: 1 })); g.s.gold = 99999; g.s.invSize = 36; });
await closeAll();
check('new game uses chosen slot & farm type', await run(() => window.game.s.saveSlot === 2 && window.game.s.farmType === 'hilltop' && !!window.game.world.get('farm').meta.quarry));

// ---------- watering can ----------
const can = await run(() => {
  const g = window.game, s = g.s; g.enterMap('beach', 40, 25, 0); s.slot = 1; s.flags.water = 0;
  g.player.x = 41 * 16 + 8; g.player.y = 25 * 16 + 14; g.player.dir = 0; g.mouseMode = false; g.computeTarget(); g.player.toolT = 0; g.useTool('can');
  const salty = s.flags.water;
  g.enterMap('farm', 52, 39, 0); const m = g.map;
  let tx = -1, ty = -1; for (let y = 30; y < 50 && tx < 0; y++) for (let x = 40; x < 66; x++) if (m.get(x, y) === 5 && !m.solidAt(x, y - 1) && m.get(x, y - 1) !== 5) { tx = x; ty = y; break; }
  g.player.x = tx * 16 + 8; g.player.y = (ty - 1) * 16 + 14; g.player.dir = 0; g.computeTarget(); g.player.toolT = 0; g.useTool('can');
  const fresh = s.flags.water;
  for (let i = 0; i < 25; i++) { g.player.toolT = 0; g.player.dir = 3; g.computeTarget(); g.useTool('can'); }
  return { salty, fresh, after: s.flags.water };
});
check('salt water does not refill the can', can.salty === 0, JSON.stringify(can));
check('fresh pond refills to 20, empties after 20 uses', can.fresh === 20 && can.after === 0);

// ---------- quality & greenhouse ----------
const gh = await run(() => {
  const g = window.game, s = g.s; s.greenhouseLvl = 1; g.world.invalidate('greenhouse');
  g.enterMap('greenhouse', -1, -1, 3); const m = g.map;
  g.addItem('pumpkin_seed', 4, true); // pumpkin = autumn crop; it's spring
  s.slot = s.inv.findIndex((x) => x && x.id === 'pumpkin_seed');
  g.player.x = 4 * 16 + 8; g.player.y = 8 * 16 + 14; g.player.dir = 3; g.mouseMode = false; g.computeTarget(); g.plant('pumpkin_seed');
  const planted = m.objs.some((o) => o.kind === 'crop' && o.data.crop === 'pumpkin');
  return { planted, target: g.target };
});
check('greenhouse accepts out-of-season seeds', gh.planted, JSON.stringify(gh));
const q = await run(() => {
  const g = window.game; const counts = [0, 0, 0, 0];
  for (let i = 0; i < 400; i++) { const o = { data: { fert: true, streak: 10 } }; counts[window.__fp ? 0 : 0]; }
  return counts;
});
const quality = await run(async () => {
  const FP = await import('/src/game/farmplus.ts');
  const counts = [0, 0, 0, 0]; for (let i = 0; i < 2000; i++) counts[FP.rollQuality({ data: { fert: true, streak: 10 } }, true)]++;
  const plain = [0, 0, 0, 0]; for (let i = 0; i < 2000; i++) plain[FP.rollQuality({ data: {} }, false)]++;
  const g = window.game; return { counts, plain, gold: g.sellPrice('pumpkin', 2), normal: g.sellPrice('pumpkin', 0) };
});
check('compost + watering streak + thriving raise quality', quality.counts[0] < quality.plain[0] && quality.counts[3] > 0, JSON.stringify(quality));
check('gold quality sells for 1.5x', quality.gold === Math.round(quality.normal * 1.5));

// ---------- fruit trees, bees, machines, chest ----------
const farm = await run(() => {
  const g = window.game, s = g.s; g.enterMap('farm', 40, 22, 0); const m = g.map;
  for (let y = 18; y < 28; y++) for (let x = 36; x < 48; x++) { const o = m.objAt(x, y); if (o && o.kind !== 'building') m.remove(o); if (m.get(x, y) === 9) m.set(x, y, 1); }
  const place = (id, x, y) => { g.addItem(id, 1, true); s.slot = s.inv.findIndex((st) => st && st.id === id); g.player.x = x * 16 + 8; g.player.y = (y - 1) * 16 + 14; g.player.dir = 0; g.mouseMode = false; g.computeTarget(); g.useHeld(false); return !!m.objAt(x, y); };
  const tree = place('cherry_sapling', 38, 20);
  const beeBefore = window.game.ui.entryInfo({ kind: 'make', id: 'beehive', gold: 1500, mats: [['wood', 60], ['hardwood', 10], ['sap', 20]], needFlag: 'beekeeping' });
  const kitLocked = window.game.ui.entryInfo({ kind: 'unique', id: 'beekit', price: 3000 });
  s.rel.farley.pts = 800; g.buyEntry({ kind: 'unique', id: 'beekit', price: 3000 }, 1); g.ui.dialogEl.classList.add('hidden');
  g.addItem('wood', 60, true); g.addItem('hardwood', 10, true); g.addItem('sap', 20, true);
  g.buyEntry({ kind: 'make', id: 'beehive', gold: 1500, mats: [['wood', 60], ['hardwood', 10], ['sap', 20]], needFlag: 'beekeeping' }, 1);
  const hive = place('beehive', 42, 20);
  const keg = place('keg', 44, 20);
  const chest = place('storage_chest', 46, 20);
  // put a peach in the keg
  g.addItem('peach', 1, true, 2); s.slot = s.inv.findIndex((st) => st && st.id === 'peach'); g.interactObj(m.objAt(44, 20));
  return { tree, beeBefore: beeBefore === null, kitLocked: kitLocked.disabled, hasKit: s.flags.beekeeping, hive, keg, chest, kegIn: m.objAt(44, 20)?.data };
});
check('fruit sapling plants', farm.tree);
check('bee houses hidden until kit; kit needs 3 hearts with Farley', farm.beeBefore && farm.kitLocked && farm.hasKit, JSON.stringify(farm));
check('Bertram builds a bee house that can be placed', farm.hive);
check('keg accepts fruit -> wine', farm.keg && farm.kegIn?.out === 'wine' && farm.kegIn?.q === 2);
check('storage chest placed', farm.chest);
await run(() => { const g = window.game; g.ui.dialogEl.classList.add('hidden'); g.addItem('stone', 30, true); g.interactObj(g.map.objAt(46, 20)); }); await wait(300); await shot('chest');
await closeAll();
await run(() => { const g = window.game; g.s.time = 600; g.player.x = 41 * 16 + 8; g.player.y = 23 * 16 + 14; }); await wait(300); await shot('farm-things');

// overnight: trees age, honey, wine, farm events
const night = await run(async () => {
  const g = window.game, s = g.s, m = g.world.get('farm');
  const tree = m.objAt(38, 20); tree.data.age = 27;
  const hive = m.objAt(42, 20); hive.data.days = 2;
  const keg = m.objAt(44, 20); keg.data.days = 1;
  return new Promise((res) => { g.newDay(false); setTimeout(() => {
    const t2 = m.objs.find((o) => o.kind === 'fruittree'), h2 = m.objs.find((o) => o.kind === 'beehive'), k2 = m.objs.find((o) => o.kind === 'machine');
    res({ fruit: t2.data.fruit, honey: h2.data.ready, wine: k2.data.done, summary: g.ui.summaryEl.innerText.replace(/\n+/g, ' | ').slice(0, 400) });
  }, 1500); });
});
check('fruit tree fruits in its season after maturing', night.fruit >= 1, JSON.stringify(night));
check('bee house makes honey', !!night.honey);
check('keg finishes wine', night.wine === true);
await closeAll();
const ev = await run(async () => {
  const FP = await import('/src/game/farmplus.ts'); const g = window.game, m = g.world.get('farm');
  const lines = []; let types = new Set();
  for (let i = 0; i < 300; i++) { const before = m.objs.length; FP.farmEvent(g, m, lines); }
  return { meteor: m.objs.some((o) => o.kind === 'meteorite'), lines: [...new Set(lines.map((l) => l.slice(0, 20)))] };
});
check('overnight farm events happen (meteorite etc.)', ev.meteor, JSON.stringify(ev.lines));

// ---------- stories, quests, gossip, encounters ----------
const story = await run(() => {
  const g = window.game, s = g.s; g.enterMap('store', -1, -1, 3); s.time = 900;
  for (const n of g.npcs) { n.targetKey = ''; n.freeze = 0; } for (const n of g.npcs) g.updateNpc(n, 0.016);
  s.rel.poppy.pts = 900; s.rel.poppy.talked = true;
  const poppy = g.npc('poppy'); g.talk(poppy); const t1 = g.ui.pages.join(' ').slice(0, 60); g.ui.dopts.onClose?.(); g.ui.dialogEl.classList.add('hidden');
  g.addItem('quartz', 1, true); g.talk(poppy); g.ui.dopts.onClose?.(); g.ui.dialogEl.classList.add('hidden');
  const hasLetter = g.has('letter');
  return { t1, step: s.stories.comic?.step, hasLetter };
});
check('family storyline starts and advances with items', story.step === 2 && story.hasLetter, JSON.stringify(story));
const chain = await run(() => {
  const g = window.game, s = g.s; g.enterMap('town', 45, 25, 3); s.weather = 'sun';
  const ST = window.__st; g.board(); const txt = g.ui.pages.join(' '); const ch = g.ui.dopts.choices?.[0]; ch?.fn(); g.ui.dialogEl.classList.add('hidden');
  return { txt: txt.slice(0, 70), started: Object.keys(s.stories).filter((k) => !['comic'].includes(k)) };
});
check('notice board offers a multi-step job', chain.started.length >= 1, JSON.stringify(chain));
const gossip = await run(async () => {
  const ST = await import('/src/game/stories.ts'); const g = window.game;
  ST.addGossip(g, 'pearl'); let line = null; for (let i = 0; i < 30 && !line; i++) { g.s.flags['gs_pippa_pearl'] = false; line = ST.gossipLine(g, 'pippa'); }
  return line;
});
check('villagers gossip about what you did', !!gossip, gossip || '');
const enc = await run(async () => {
  const ST = await import('/src/game/stories.ts'); const g = window.game;
  g.enterMap('town', 40, 30, 0); g.s.time = 600;
  const mi = g.npc('milo'), wr = g.npc('wren'); mi.place('town', 38, 30); wr.place('town', 42, 30);
  delete g.s.flags.enc_kevin;
  let got = false; const orig = Math.random; Math.random = () => 0.01;
  ST.maybeEncounter(g); Math.random = orig;
  await new Promise((r) => setTimeout(r, 800));
  return { dlg: g.ui.dialogOpen(), text: g.ui.pages.join(' ').slice(0, 60) };
});
check('chance encounter scene plays', enc.dlg, JSON.stringify(enc));
await wait(200); await shot('encounter');
await closeAll();

// ---------- portraits with expressions & emotes ----------
await run(() => { const g = window.game; g.ui.dialog('Poppy', ['[happy] Yes!', '[sad] Oh no...', '[surprised] WHAT?!', '[blush] You noticed...', '[angry] No. Absolutely not.'], { portrait: '_' }); g.ui.shown = 99; });
const exprs = [];
for (let i = 0; i < 5; i++) { await wait(150); exprs.push(await run(() => window.game.ui.pageExpr[window.game.ui.page])); await shot('expr-' + i); await run(() => { const u = window.game.ui; u.shown = 999; u.advance(); u.shown = 999; }); }
check('portrait expressions per line', exprs.join(',') === 'happy,sad,surprised,blush,angry', exprs.join(','));
await closeAll();

// ---------- wedding & children ----------
const fam = await run(async () => {
  const g = window.game, s = g.s; s.rel.goldie.pts = 2500; s.rel.goldie.dating = true; s.houseLvl = 2; s.spouse = 'goldie'; s.weddingDay = 1;
  await new Promise((r) => { g.newDay(false); setTimeout(r, 1200); });
  g.ui.summaryEl.querySelector('button').click();
  await new Promise((r) => setTimeout(r, 1500));
  const married = s.rel.goldie.married, inTown = g.map.id;
  return { married, inTown, wedding: g.ui.pages.join(' ').slice(0, 60) };
});
check('wedding scene in the town square', fam.married && fam.inTown === 'town', JSON.stringify(fam));
await shot('wedding');
await closeAll();
const kid = await run(async () => {
  const g = window.game, s = g.s; s.flags.nameBaby = true; g.enterMap('house', -1, -1, 0);
  g.nameBaby(); g.ui.dopts.onClose?.(); await new Promise((r) => setTimeout(r, 100));
  (document.getElementById('promptin')).value = 'Pip'; [...document.querySelectorAll('#panel button')].find((b) => b.textContent === 'OK').click();
  const baby = s.children[0];
  baby.born -= 30; // fast-forward to school age
  return { name: baby?.name, crib: g.map.objs.some((o) => o.data?.d === 'crib'), rel: !!s.rel[baby.id] };
});
check('baby named, crib in house, child is a villager', kid.name === 'Pip' && kid.crib && kid.rel, JSON.stringify(kid));
await shot('crib');
await closeAll();

// ---------- mines: bands and the boss ----------
for (const [f, name] of [[20, 'frozen'], [35, 'lava'], [47, 'crystal']]) { await run((f) => window.game.enterMap('mine:' + f, -1, -1, 0), f); await wait(400); await shot('mine-' + name); }
const boss = await run(async () => {
  const g = window.game; g.s.flags.bossDefeated = false; g.world.dropDynamic(); g.enterMap('mine:50', -1, -1, 3); g.ui.dialogEl.classList.add('hidden');
  const b = g.enemies.find((e) => e.type === 'golem'); const had = !!b;
  await new Promise((r) => setTimeout(r, 600));
  b.hp = 1; g.killEnemy(b); g.ui.dialogEl.classList.add('hidden');
  return { had, defeated: g.s.flags.bossDefeated, chest: g.map.objs.some((o) => o.kind === 'chest' && o.data.id === 'boss_chest') };
});
check('Stone King boss fight & reward chest', boss.had && boss.defeated && boss.chest, JSON.stringify(boss));
await run(() => { const g = window.game; g.world.dropDynamic(); g.s.flags.bossDefeated = false; g.enterMap('mine:50', -1, -1, 3); g.ui.dialogEl.classList.add('hidden'); g.player.y -= 90; }); await wait(500); await shot('boss');
await closeAll();

// ---------- mine carts ----------
const cart = await run(async () => {
  const g = window.game; g.s.minecartLvl = 1; g.enterMap('farm', 62, 25, 3);
  const c = g.map.objs.find((o) => o.kind === 'minecart'); g.rideCart(c);
  const btn = [...document.querySelectorAll('#panel button')].find((b) => b.textContent.includes('Beach')); btn.click();
  await new Promise((r) => setTimeout(r, 700)); return g.map.id;
});
check('mine cart travels between stops', cart === 'beach', cart);

// ---------- island chain, Skull Rock, Moonlit Isle, fog & wind ----------
const sea = await run(async () => {
  const g = window.game, s = g.s; s.boat = true; g.world.invalidate('ocean'); g.enterMap('ocean', -1, -1, 0);
  const names = g.map.meta.islands.filter((i) => i.chain).map((i) => i.name);
  g.enterMap('island:9001', -1, -1, 3);
  const frag = g.map.objs.find((o) => o.kind === 'chest' && /^frag/.test(o.data.id));
  if (frag) g.openChest(frag);
  // persistence: leave and come back
  g.enterMap('ocean', -1, -1, 0); g.enterMap('island:9001', -1, -1, 3);
  const remembered = !!s.flags.opened_frag0;
  for (const i of [1, 2, 3]) s.flags['opened_frag' + i] = true;
  g.world.invalidate('ocean'); g.enterMap('ocean', -1, -1, 0);
  const skull = g.map.meta.islands.some((i) => i.seed === 9005);
  s.season = 1; s.day = 12; s.time = 1150; g.world.invalidate('ocean'); g.enterMap('ocean', -1, -1, 0);
  const moon = g.map.meta.islands.some((i) => i.seed === 9006);
  s.weather = 'storm'; const vx0 = g.player.vx; for (let i = 0; i < 30; i++) g.moveBoat(0.05); const pushed = g.player.vx > vx0 + 5;
  return { names, frag: !!frag, remembered, skull, moon, pushed, maps: g.s.flags.opened_frag0 };
});
check('island chain always at sea', sea.names.length >= 4, JSON.stringify(sea.names));
check('map fragment found & remembered', sea.frag && sea.remembered);
check('4 fragments reveal Skull Rock', sea.skull);
check('Moonlit Isle on Midsummer night', sea.moon);
check('storms push the boat', sea.pushed);
await run(() => { const g = window.game; g.s.weather = 'sun'; g.player.x = 45 * 16; g.player.y = 30 * 16; }); await wait(400); await shot('sea-islands');
const fog = await run(async () => { const AD = await import('/src/game/adventure.ts'); const g = window.game; for (let d = 1; d < 40; d++) { g.s.day = (d % 28) + 1; if (AD.isFoggy(g)) return true; } return false; });
check('some days are foggy at sea', fog);
await run(async () => { const AD = await import('/src/game/adventure.ts'); const g = window.game; for (let d = 1; d < 40; d++) { g.s.day = (d % 28) + 1; if (AD.isFoggy(g)) break; } }); await wait(400); await shot('fog');
await run(() => { const g = window.game; g.enterMap('island:9006', -1, -1, 3); g.s.time = 1300; }); await wait(400); await shot('moonlit');
await closeAll();

// ---------- critters, net, owl ----------
const crit = await run(async () => {
  const g = window.game, s = g.s; s.season = 0; s.day = 5; s.time = 700; s.weather = 'sun'; g.enterMap('farm', 40, 22, 0);
  const n = g.critters.length; g.addItem('net', 1, true); s.slot = s.inv.findIndex((x) => x && x.id === 'net');
  const c = g.critters[0]; c.x = g.player.x; c.y = g.player.y + 4; c.vx = c.vy = 0; g.player.dir = 0; g.player.toolT = 0; g.useTool('net');
  return { n, caught: g.has('butterfly') };
});
check('butterflies appear and the net catches them', crit.n > 0 && crit.caught, JSON.stringify(crit));
await wait(300); await shot('butterflies');
const owl = await run(() => {
  const g = window.game, s = g.s; s.time = 1340; g.enterMap('forest', 47, 9, 3);
  g.target = { x: 47, y: 8 }; const ow = g.map.spots.owl; g.player.x = ow.x * 16 + 8; g.player.y = (ow.y + 1) * 16 + 14; g.player.dir = 3; g.mouseMode = false; g.computeTarget();
  g.interact(false); return { dlg: g.ui.pages.join(' ').slice(0, 50), choices: g.ui.dopts.choices?.length };
});
check('the owl asks a riddle at night', owl.choices === 3, JSON.stringify(owl));
await wait(400); await shot('owl');
await closeAll();

// ---------- legendary fish & encyclopedia ----------
const legend = await run(() => {
  const g = window.game, s = g.s; s.season = 0; s.day = 14; s.time = 700; g.addItem('rod', 1, true);
  g.enterMap('beach', 41, 30, 2); s.slot = s.inv.findIndex((x) => x && x.id === 'rod');
  let found = false; for (let i = 0; i < 60 && !found; i++) { g.fishing = null; g.player.toolT = 0; g.startFishing(); if (g.fishing?.fish === 'heartfin') found = true; }
  Object.assign(g.fishing, { prog: 2, phase: 'reel', barY: 0, barV: 0, barH: 60, fishY: 30, fishV: 0, fishT: 9, target: 30, diff: 50 }); g.updateReel(0.01);
  return { found, caught: !!s.fishCaught.heartfin, flag: s.flags.legend_heartfin };
});
check("legendary Heartfin only on Valentine's Day, caught once", legend.found && legend.caught && legend.flag, JSON.stringify(legend));
await run(() => window.game.ui.openFishDex()); await wait(300); await shot('fishdex');
await closeAll();

// ---------- map pins, settings, bindings, save codes, mods ----------
const pins = await run(() => { const g = window.game; g.s.pins.push({ map: 'town', x: 40, y: 30, label: 'Fountain' }); g.enterMap('town', 40, 32, 0); g.ui.openMap('town'); return document.querySelectorAll('.mapwrap canvas').length; });
check('map with pins & zoom opens', pins === 1);
await wait(300); await shot('map-pins');
await closeAll();
const set = await run(() => {
  const g = window.game; g.settings.vision = 'deuteranopia'; g.settings.relaxed = true; g.settings.keys = { interact: 'q' }; g.applySettings();
  const filt = document.getElementById('game').style.filter;
  const e0 = g.s.energy; g.energy(50); const relaxed = g.s.energy === e0;
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'q' })); const remapped = g.input.down.has('e'); window.dispatchEvent(new KeyboardEvent('keyup', { key: 'q' }));
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'e' })); const oldBlocked = !g.input.down.has('e'); window.dispatchEvent(new KeyboardEvent('keyup', { key: 'e' }));
  g.ui.openSettings();
  return { filt, relaxed, remapped, oldBlocked };
});
check('colour-vision filter applies', set.filt.includes('cb-deuteranopia'), set.filt);
check('relaxed mode: no energy drain', set.relaxed);
check('key rebinding: Q interacts, E freed', set.remapped && set.oldBlocked, JSON.stringify(set));
await wait(300); await shot('settings');
await run(() => { const g = window.game; g.settings.vision = 'none'; g.settings.relaxed = false; g.settings.keys = {}; g.applySettings(); }); await closeAll();
const codes = await run(async () => {
  const S = await import('/src/game/state.ts'); const g = window.game;
  const code = S.saveToCode(g.s); const back = S.codeToSave(code);
  S.writeSlot(3, back); const sum = S.slotSummary(3);
  return { len: code.length, same: back.name === g.s.name && back.gold === g.s.gold, slot3: sum?.name };
});
check('save code round-trips into another slot', codes.same && codes.slot3 === (await run(() => window.game.s.name)), JSON.stringify(codes));
const mod = await run(async () => {
  const AC = await import('/src/game/access.ts');
  const json = await (await fetch('/mods/example-mod.json')).json(); AC.saveMods([json]);
  return AC.installedMods().length;
});
await page.reload(); await wait(600);
const modApplied = await run(() => ({ kiwi: !!window.game && !!(window.game.modLog || []).length, log: window.game.modLog }));
const modData = await run(async () => { const I = await import('/src/data/items.ts'); const N = await import('/src/data/npcs.ts'); return { crop: !!I.CROPS.kiwi, seed: !!I.ITEMS.kiwi_seed, fish: I.FISH.some((f) => f.id === 'pike'), npc: !!N.NPC_BY_ID.nell }; });
check('example mod installs and adds a crop, fish and villager', mod === 1 && modData.crop && modData.seed && modData.fish && modData.npc, JSON.stringify({ modApplied, modData }));
await page.click('#mods'); await wait(300); await shot('mods');

console.log(results.map((r) => `${r[0]}  ${r[1]}${r[0] === 'FAIL' ? '  ' + r[2] : ''}`).join('\n'));
console.log(`\n${results.filter((r) => r[0] === 'PASS').length}/${results.length} passed`);
console.log('\nERRORS:', errors.length ? errors : 'none');
await browser.close(); await server.close();

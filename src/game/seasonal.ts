import type { Game } from './game';
import type { Npc } from './entities';
import { festivalOn, birthdayOn, FESTIVALS, FESTIVAL_LINES, BIRTHDAYS, Festival } from '../data/calendar';
import { NPCS, NPC_BY_ID } from '../data/npcs';
import { ITEMS, CROPS, MUSEUM_IDS, ARTIFACT_IDS, SEASONS, itemName } from '../data/items';
import { COOKING, CRAFTING, GROUPS, Recipe } from '../data/recipes';
import { portraitURL } from '../render/art';
import { hearts } from './state';

// ======================= CALENDAR =======================
export const todayFest = (g: Game) => festivalOn(g.s.season, g.s.day);
export function festActive(g: Game): Festival | null {
  const f = todayFest(g);
  return f && f.map && g.s.time >= f.start && g.s.time < f.end ? f : null;
}
export function santaFor(s: any): string {
  const pool = NPCS.filter((n) => n.id !== s.spouse);
  return pool[(s.year * 5 + s.seed) % pool.length].id;
}
export function isBirthday(g: Game, id: string) { const b = BIRTHDAYS[id]; return b && b[0] === g.s.season && b[1] === g.s.day; }

/** Where villagers stand during a festival. Returns null when no festival is on. */
export function festScheduleTarget(g: Game, n: Npc): string | null {
  const f = todayFest(g);
  if (!f || !f.map || g.s.time < f.start - 30 || g.s.time >= f.end) return null;
  if (n.def.id === (f.host || 'bramble')) return `${f.map}:fest_host`;
  const others = NPCS.filter((x) => x.id !== (f.host || 'bramble'));
  return `${f.map}:fest_${others.findIndex((x) => x.id === n.def.id)}`;
}

/** Lines for the morning summary + toasts about today's events. */
export function morningNotes(g: Game): string[] {
  const s = g.s; const out: string[] = [];
  const f = todayFest(g);
  const h = (t: number) => `${Math.floor(t / 60) % 12 || 12}${t >= 720 && t < 1440 ? 'pm' : 'am'}`;
  if (f) out.push(`${f.icon} <b>Today: ${f.name}!</b> ${f.map ? `(${f.map === 'town' ? 'Town square' : 'The beach'}, ${h(f.start)}–${h(f.end)})` : ''}`);
  const b = birthdayOn(s.season, s.day);
  if (b) out.push(`🎂 It's <b>${NPC_BY_ID[b].name}</b>'s birthday today! A gift would mean a lot.`);
  const tomorrow = festivalOn(s.day === 28 ? (s.season + 1) % 4 : s.season, s.day === 28 ? 1 : s.day + 1);
  if (tomorrow) out.push(`📅 Tomorrow: ${tomorrow.icon} ${tomorrow.name}.`);
  if (s.season === 3 && s.day === 18) out.push(`🎁 The Secret Santa names are drawn! You're giving a gift to <b>${NPC_BY_ID[santaFor(s)].name}</b> on Christmas Day.`);
  return out;
}

// ======================= HEART EVENT REWARDS =======================
export function learnRecipe(g: Game, id: string) {
  if (g.s.recipes.includes(id)) return;
  g.s.recipes.push(id);
  g.audio.sfx('solve');
  g.ui.toast(`📖 Learned a recipe: ${itemName(COOKING.find((r) => r.id === id)!.out)}! (Cook at your stove)`);
}
export const EVENT_REWARDS: Record<string, (g: Game) => void> = {
  'pippa:2': (g) => learnRecipe(g, 'bread'),
  'pippa:5': (g) => g.addItem('strawberry_seed', 10),
  'clem:2': (g) => learnRecipe(g, 'pancakes'),
  'clem:5': (g) => learnRecipe(g, 'berry_tart'),
  'clem:8': (g) => learnRecipe(g, 'pumpkin_pie'),
  'goldie:2': (g) => learnRecipe(g, 'sushi'),
  'juniper:2': (g) => learnRecipe(g, 'veggie_stew'),
  'juniper:4': (g) => g.addItem('health_tonic', 3),
  'hob:5': (g) => learnRecipe(g, 'fish_stew'),
  'hob:8': (g) => g.addItem('emerald', 1),
  'farley:2': (g) => g.addItem('hay', 10),
  'farley:5': (g) => learnRecipe(g, 'pumpkin_soup'),
  'farley:8': (g) => g.addItem('milk', 5),
  'wren:5': (g) => g.addItem('ancient_doll', 1),
  'bertram:2': (g) => g.addItem('garden_lamp', 2),
  'bertram:5': (g) => g.addItem('sprinkler', 2),
  'bertram:8': (g) => g.addItem('hardwood', 20),
  'rowan:4': (g) => g.addItem('quality_sprinkler', 1),
  'ellis:2': (g) => g.addItem('painting', 1),
  'silas:5': (g) => g.addItem('rainbow_shell', 1),
  'silas:8': (g) => g.addItem('pearl', 1),
  'bramble:5': (g) => { g.s.gold += 500; g.ui.toast('+500g from the civic sock drawer'); g.audio.sfx('coin'); },
};

// ======================= FESTIVAL TALK =======================
export function festivalTalk(g: Game, n: Npc, f: Festival): boolean {
  const s = g.s, def = n.def, r = s.rel[def.id];
  const pd = { portrait: portraitURL(def.look, def.id), hearts: hearts(r.pts), sub: f.name };
  const yearFlag = (k: string) => `${k}_y${s.year}`;
  const bonus = () => { if (!r.talked) { r.talked = true; g.addPts(def.id, 40); } };
  const isHost = def.id === (f.host || 'bramble');
  if (isHost) {
    switch (f.id) {
      case 'easter':
        if (s.flags[yearFlag('easter')]) { g.ui.dialog(def.name, 'Wasn\'t that a marvellous hunt? I personally hid eleven eggs. I found nine of them afterwards.', pd); bonus(); return true; }
        g.ui.dialog(def.name, ['Happy Easter, {player}! I have hidden painted eggs all over town. Well, I hid some. The rest I... misplaced creatively.', 'Find at least 10 in 60 seconds to win a prize!'], { ...pd, choices: [{ label: 'Start the hunt!', fn: () => startEggHunt(g, f) }, { label: 'Not yet' }] });
        bonus(); return true;
      case 'midsummer':
        if (!s.flags[yearFlag('midsummer')]) {
          s.flags[yearFlag('midsummer')] = true;
          g.ui.dialog(def.name, ['Happy Midsummer! The longest day of the year, and the shortest speech I shall ever give. That was it.', 'Here, a firefly jar for your home. The fireflies volunteered. Probably.'], { ...pd, onClose: () => { g.addItem('firefly_jar'); for (const x of g.npcs) if (x.map === g.map.id) g.addPts(x.def.id, 15); launchFireworks(g, 6); } });
        } else g.ui.dialog(def.name, 'Isn\'t the bonfire lovely? I tried to toast a marshmallow. It is now part of the fire.', pd);
        bonus(); return true;
      case 'derby':
        if (s.flags[yearFlag('derby')]) { g.ui.dialog(def.name, 'Arr, a fine showing! Come back next year and try to beat me. I didn\'t enter. But try.', pd); bonus(); return true; }
        if (!g.has('rod')) { g.ui.dialog(def.name, 'Arr! You can\'t fish without a rod, matey! Goldie might lend you one.', pd); return true; }
        g.ui.dialog(def.name, ['ARR! Welcome to the Driftwood Fishing Derby!', 'You get two minutes. Catch as many fish as you can. Four or more wins the trophy!'], { ...pd, choices: [{ label: 'Start fishing!', fn: () => startMini(g, 'derby', 120) }, { label: 'Not yet' }] });
        return true;
      case 'harvest': {
        if (s.flags[yearFlag('harvest')]) { g.ui.dialog(def.name, `The judging is done! Your entry placed ${s.flags[yearFlag('harvest')]}. I'll remember it for years. Possibly decades.`, pd); bonus(); return true; }
        const h = g.held();
        const ok = h && ['crop', 'animal', 'fish', 'food', 'forage', 'artifact'].includes(ITEMS[h.id].cat);
        if (!ok) { g.ui.dialog(def.name, 'Welcome to the Harvest Fair! Hold your finest produce, fish or dish and speak to me to enter it for judging.', pd); bonus(); return true; }
        g.ui.dialog(def.name, `Enter your ${itemName(h.id)} for judging? (You keep it afterwards.)`, { ...pd, choices: [{ label: 'Enter it!', fn: () => judgeHarvest(g, h.id) }, { label: 'Not that one' }] });
        return true;
      }
      case 'halloween': {
        const got = NPCS.filter((x) => s.flags[`treat_${s.year}_${x.id}`]).length;
        if (got >= 8 && !s.flags[yearFlag('halloween')]) {
          s.flags[yearFlag('halloween')] = true;
          g.ui.dialog(def.name, ['Boo! ...Ahem. You\'ve trick-or-treated half the town! A true connoisseur of candy.', 'Take this jack-o\'-lantern. I carved it myself. It\'s meant to be a cat. It looks like Hob.'], { ...pd, onClose: () => g.addItem('jack_o_lantern') });
          return true;
        }
        trickOrTreat(g, n);
        if (!s.flags[yearFlag('halloween')]) g.ui.toast(`Trick-or-treated ${NPCS.filter((x) => s.flags[`treat_${s.year}_${x.id}`]).length}/8 villagers. The Mayor has a prize for 8!`);
        return true;
      }
      case 'christmas': {
        const santa = NPC_BY_ID[santaFor(s)].name;
        if (!s.flags[yearFlag('xmas_tree')]) {
          s.flags[yearFlag('xmas_tree')] = true;
          g.ui.dialog(def.name, ['Merry Christmas, {player}! Isn\'t the tree magnificent? I counted the baubles. Then I lost count. Then I counted again.', `Don't forget: your Secret Santa is ${santa}. Give them a gift today!`, 'And a little something from the town: a Christmas tree of your own, and Clem\'s famous pudding recipe.'], { ...pd, onClose: () => { g.addItem('christmas_tree'); learnRecipe(g, 'christmas_pudding'); } });
        } else g.ui.dialog(def.name, `Merry Christmas! Remember, your Secret Santa is ${santa}. Wrap it nicely. Or don't. It's the thought that counts.`, pd);
        bonus(); return true;
      }
      case 'nye':
        if (s.time < 1380) { g.ui.dialog(def.name, 'Come back after 11pm for the countdown! I\'ve prepared a short speech. Forty minutes, give or take.', pd); bonus(); return true; }
        if (s.flags[yearFlag('nye')]) { g.ui.dialog(def.name, 'Happy New Year, {player}! May it be your best yet.', pd); return true; }
        s.flags[yearFlag('nye')] = true;
        g.ui.dialog(def.name, ['Everyone! Gather round! TEN! NINE! ...I\'ve forgotten what comes after nine.', 'HAPPY NEW YEAR!'], { ...pd, onClose: () => { launchFireworks(g, 40); for (const x of g.npcs) if (x.map === g.map.id) g.addPts(x.def.id, 50); } });
        return true;
    }
  }
  if (f.id === 'halloween') { trickOrTreat(g, n); return true; }
  const pool = FESTIVAL_LINES[f.id] || ['What a lovely day!'];
  let line = pool[(def.id.length + s.year) % pool.length];
  if (f.id === 'christmas' && santaFor(s) === def.id && !s.flags[`santa_${s.year}`]) line = `Merry Christmas! ...Is that a gift behind your back? No? Never mind. Merry Christmas!`;
  g.ui.dialog(def.name, line, pd);
  bonus();
  return true;
}

function trickOrTreat(g: Game, n: Npc) {
  const s = g.s, def = n.def; const k = `treat_${s.year}_${def.id}`;
  const pd = { portrait: portraitURL(def.look, def.id), hearts: hearts(s.rel[def.id].pts), sub: 'Halloween' };
  if (s.flags[k]) { g.ui.dialog(def.name, 'Happy Halloween! Mind the ghosts. (They\'re mostly Ellis.)', pd); return; }
  s.flags[k] = true;
  const lines = ['Trick or treat? Treat! Here you go!', 'Boo! Ha, gotcha. Here, have some candy.', 'Ooh, scary costume! Wait, is that just your face? Have some candy anyway.', 'Take two. No, take three. I bought too much again.'];
  g.ui.dialog(def.name, lines[def.id.length % lines.length], { ...pd, onClose: () => { g.addItem('candy', 1 + (def.id.length % 3)); g.addPts(def.id, 25); } });
}

export function judgeHarvest(g: Game, id: string) {
  const s = g.s;
  const thriving = ITEMS[id].cat === 'crop' && CROPS[id]?.best === s.season;
  const score = g.sellPrice(id) + (thriving ? 60 : 0) + Math.floor(Math.random() * 60);
  const briar = 150 + Math.min(100, s.year * 20) + Math.floor(Math.random() * 80);
  const rivals = [{ who: "Farley's enormous turnip", score: 170 }, { who: "Pippa's perfect strawberries", score: 230 }, { who: "Briar's giant pumpkin", score: briar }, { who: "Clem's prize-winning pie", score: 300 }];
  const rank = 1 + rivals.filter((r) => r.score > score).length;
  const place = ['1st', '2nd', '3rd', '4th', '5th'][rank - 1];
  // the rival farmer across the river keeps score too
  if (s.rival) { if (score > briar) { s.rival.wins++; s.rival.pts += 40; g.addPts('briar', 40); } else s.rival.losses++; }
  s.flags[`harvest_y${s.year}`] = place;
  const prize = Math.round((rank === 1 ? 2000 : rank === 2 ? 1000 : rank === 3 ? 400 : 100) * (s.life?.laws?.includes('festival') ? 1.5 : 1));
  if (s.rival && score <= briar && rank > 1) g.addGossip('briarwin');
  const m = NPC_BY_ID.bramble;
  g.ui.dialog(m.name, [
    `*adjusts monocle* Hmm. A ${itemName(id)}${thriving ? ', grown in its prime season. Splendid' : ''}. Scoring: ${score} points.`,
    `Against ${rivals.map((r) => `${r.who} (${r.score})`).join(', ')}...`,
    rank === 1 ? `FIRST PLACE goes to {player}! A blue ribbon and ${prize}g!` : `You placed ${place}! Here's ${prize}g for your efforts. Clem's pie remains undefeated. As always.`,
  ], { portrait: portraitURL(m.look, m.id), onClose: () => { s.gold += prize; g.audio.sfx(rank === 1 ? 'solve' : 'coin'); if (rank === 1) g.addItem('blue_ribbon'); } });
}

// ======================= GIFTS =======================
/** Returns a multiplier for friendship from gifts today, and an optional override reaction. */
export function giftContext(g: Game, n: Npc): { mult: number; birthday: boolean; noLimit: boolean } {
  const s = g.s; const f = todayFest(g);
  const birthday = isBirthday(g, n.def.id);
  let mult = birthday ? 3 : 1;
  if (f?.id === 'valentine') mult *= 2;
  return { mult, birthday, noLimit: birthday };
}
export function santaGift(g: Game, n: Npc, id: string): boolean {
  const s = g.s; const f = festActive(g);
  if (!f || f.id !== 'christmas' || santaFor(s) !== n.def.id || s.flags[`santa_${s.year}`]) return false;
  s.flags[`santa_${s.year}`] = true;
  g.removeItem(id, 1);
  g.addPts(n.def.id, 250);
  g.audio.sfx('heart');
  g.spawnParticles(n.x, n.y - 20, '#ffd23a', 20, 60);
  const def = n.def;
  const loved = def.loves.includes(id);
  g.ui.dialog(def.name, [loved ? `For me?! A ${itemName(id)}! You're the best Secret Santa there's ever been!` : `Oh! I was your Secret Santa all along? No wait, YOU were MINE. Thank you, {player}!`, 'And here, I got something for you too. Merry Christmas!'],
    { portrait: portraitURL(def.look, def.id), hearts: hearts(s.rel[def.id].pts), onClose: () => g.addItem('present') });
  return true;
}
export function openPresent(g: Game) {
  g.removeItem('present', 1);
  const opts: [string, number][] = [['christmas_pudding', 2], ['emerald', 1], ['chocolates', 2], ['quality_sprinkler', 1], ['gold', 5], ['pearl', 1], ['fire_quartz', 2]];
  const [id, n] = opts[Math.floor(Math.random() * opts.length)];
  g.audio.sfx('solve');
  g.ui.toast('You unwrap the present...');
  g.addItem(id, n);
}

// ======================= MINIGAMES & FIREWORKS =======================
export function startMini(g: Game, kind: 'egg' | 'derby', secs: number) {
  g.mini = { kind, t: secs, count: 0 };
  g.audio.sfx('puzzle');
}
function startEggHunt(g: Game, f: Festival) {
  const m = g.map; const c = f.center!;
  let placed = 0, tries = 0;
  while (placed < 26 && tries++ < 2000) {
    const x = c.x + Math.floor(Math.random() * 44) - 22, y = c.y + Math.floor(Math.random() * 30) - 15;
    if (!m.free(x, y) || m.warpAt(x, y)) continue;
    m.add('forage', x, y, { solid: false, data: { item: 'painted_egg', fest: true } });
    placed++;
  }
  startMini(g, 'egg', 60);
  g.ui.toast('Go! Find the painted eggs!');
}
export function updateMini(g: Game, dt: number) {
  const mg = g.mini; if (!mg) return;
  mg.t -= dt;
  g.ui.timer(mg.kind === 'egg' ? `🥚 ${mg.count} eggs · ${Math.ceil(mg.t)}s` : `🎣 ${mg.count} fish · ${Math.ceil(mg.t)}s`);
  if (mg.t > 0) return;
  g.mini = null; g.ui.timer(null);
  const s = g.s;
  if (mg.kind === 'egg') {
    for (const o of [...g.map.objs]) if (o.kind === 'forage' && o.data?.fest) g.map.remove(o);
    s.flags[`easter_y${s.year}`] = true;
    if (mg.count >= 10) { g.ui.dialog('Mayor Bramble', `Time's up! ${mg.count} eggs! A new town record! Probably. Here's your prize: 1,000g and an Easter basket!`, { onClose: () => { s.gold += 1000; g.addItem('easter_basket'); g.audio.sfx('solve'); } }); }
    else g.ui.dialog('Mayor Bramble', `Time's up! You found ${mg.count} eggs. Wren found 14. She's very competitive. Better luck next year!`);
  } else {
    s.flags[`derby_y${s.year}`] = true;
    if (mg.count >= 4) g.ui.dialog('Captain Silas', `ARR! ${mg.count} fish! That's a derby champion's haul! Take this trophy and 1,500g!`, { onClose: () => { s.gold += 1500; g.addItem('trophy'); g.audio.sfx('solve'); } });
    else g.ui.dialog('Captain Silas', `Arr, ${mg.count} fish. Not bad for a landlubber! Here's ${mg.count >= 2 ? 500 : 100}g for trying.`, { onClose: () => { s.gold += mg.count >= 2 ? 500 : 100; g.audio.sfx('coin'); } });
  }
}

export function launchFireworks(g: Game, secs: number) { g.fireworksT = Math.max(g.fireworksT, secs); }
const FW_COLS = ['#ff5a6a', '#ffd23a', '#5ad0ff', '#9aff6a', '#ff9ad0', '#ffffff', '#c08aff'];
export function updateFireworks(g: Game, dt: number) {
  const f = festActive(g);
  if (f?.id === 'nye' && g.map.id === 'town' && g.s.time >= 1320 && Math.random() < dt * 0.4) g.fireworksT = Math.max(g.fireworksT, 1);
  if (g.fireworksT <= 0) return;
  g.fireworksT -= dt;
  if (Math.random() < dt * 2.5) {
    const cx = g.ren.camX + Math.random() * g.ren.vw, cy = g.ren.camY + 20 + Math.random() * g.ren.vh * 0.4;
    const col = FW_COLS[Math.floor(Math.random() * FW_COLS.length)];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2, sp = 30 + Math.random() * 30;
      g.particles.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.4, max: 1.4, col, size: 1, grav: 18 });
    }
    g.audio.sfx('firework');
  }
}

// ======================= COOKING & CRAFTING =======================
export function ingCount(g: Game, tok: string) { return tok.startsWith('g:') ? GROUPS[tok.slice(2)].ids.reduce((a, id) => a + g.count(id), 0) : g.count(tok); }
export function ingName(tok: string) { return tok.startsWith('g:') ? GROUPS[tok.slice(2)].name : itemName(tok); }
export function ingIcon(tok: string) { return tok.startsWith('g:') ? GROUPS[tok.slice(2)].ids[0] : tok; }
export function canMake(g: Game, r: Recipe) { return r.ing.every(([t, n]) => ingCount(g, t) >= n); }
function consume(g: Game, tok: string, n: number) {
  if (!tok.startsWith('g:')) { g.removeItem(tok, n); return; }
  let left = n;
  for (const id of GROUPS[tok.slice(2)].ids) { const k = Math.min(left, g.count(id)); if (k) { g.removeItem(id, k); left -= k; } if (!left) break; }
}
export function make(g: Game, r: Recipe, kind: 'cook' | 'craft') {
  if (!canMake(g, r)) return;
  for (const [t, n] of r.ing) consume(g, t, n);
  g.addItem(r.out, r.n || 1);
  g.audio.sfx(kind);
}
export { COOKING, CRAFTING };

// ======================= MUSEUM =======================
export function donate(g: Game) {
  const s = g.s;
  const can = MUSEUM_IDS.map((id, i) => ({ id, i })).filter(({ id, i }) => !s.museum[i] && g.has(id));
  const total = s.museum.filter(Boolean).length;
  if (!can.length) {
    g.ui.dialog('Donation Lectern', `The museum has ${total}/${MUSEUM_IDS.length} exhibits. Bring artifacts you dig up (look for wriggling spots and dig them with the hoe) and minerals from the mines, islands and sea.`);
    return;
  }
  g.ui.dialog('Donation Lectern', `Donate ${can.map((c) => itemName(c.id)).join(', ')} to the museum?`, { choices: [{ label: `Donate ${can.length} item${can.length > 1 ? 's' : ''}`, fn: () => {
    for (const c of can) { g.removeItem(c.id, 1); s.museum[c.i] = true; }
    g.audio.sfx('solve');
    const after = s.museum.filter(Boolean).length;
    const rewards: [number, string, () => void][] = [
      [4, '500g from the Museum Society', () => (s.gold += 500)],
      [8, '5 Glowmelon Seeds', () => g.addItem('glowmelon_seed', 5, true)],
      [12, 'a Marble Bust for your home', () => g.addItem('museum_bust', 1, true)],
      [16, 'the Golden Greeb Statue, 5,000g and +30 max energy!', () => { g.addItem('golden_statue', 1, true); s.gold += 5000; s.maxEnergy += 30; }],
    ];
    const lines = [`Thank you! The museum now has ${after}/${MUSEUM_IDS.length} exhibits.`];
    for (const [n, label, fx] of rewards) if (total < n && after >= n) { fx(); lines.push(`🏆 Milestone: ${n} exhibits! You receive ${label}`); }
    if (after === MUSEUM_IDS.length) lines.push('The collection is complete! Mayor Bramble wept openly. Wren licked an exhibit in celebration.');
    g.ui.dialog('Donation Lectern', lines);
  } }, { label: 'Not now' }] });
}
export function pedestal(g: Game, i: number) {
  const id = MUSEUM_IDS[i];
  if (g.s.museum[i]) g.ui.dialog('', `${itemName(id)}: ${ITEMS[id].desc || ''}\n\nDonated by ${g.s.name}.`);
  else g.ui.toast(ARTIFACT_IDS.includes(id) ? 'An empty display case. (An artifact belongs here.)' : 'An empty display case. (A mineral or treasure belongs here.)');
}

export function rollArtifact(where: 'dig' | 'island' | 'mine', floor = 0): string | null {
  const r = Math.random();
  if (where === 'island') return r < 0.15 ? 'golden_mask' : r < 0.35 ? 'amphora' : r < 0.5 ? 'fossil_shell' : null;
  if (where === 'mine') { if (r > 0.015) return null; return floor >= 25 ? 'dino_egg' : floor >= 10 ? (Math.random() < 0.5 ? 'rusty_key' : 'bone_flute') : 'arrowhead'; }
  return r < 0.12 ? 'arrowhead' : r < 0.22 ? 'fossil_shell' : r < 0.3 ? 'ancient_doll' : r < 0.38 ? 'bone_flute' : r < 0.44 ? 'rusty_key' : r < 0.5 ? 'ancient_seed' : r < 0.55 ? 'amphora' : null;
}

export function festivalListForSeason(season: number) { return FESTIVALS.filter((f) => f.season === season); }

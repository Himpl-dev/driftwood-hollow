// Town life, part 5: villager weddings you organise, a new family moving to town, the town fête you design,
// hobbies you share with villagers, standing for mayor yourself, and Grandpa Dunmore's lost diary pages.
import type { Game } from './game';
import type { Npc } from './entities';
import { ITEMS, itemName, SEASONS } from '../data/items';
import { NPCS, NPC_BY_ID, NpcDef } from '../data/npcs';
import { FESTIVALS } from '../data/calendar';
import { absDay, hearts } from './state';
import { el, esc } from './ui';
import { news } from './town3';
import { lawOn } from './town4';
import { placeDiaryPage } from '../world/build6';

const L = (g: Game) => g.s.life;
const r4 = (love: string, like: string, meh: string, hate: string) => ({ love, like, meh, hate });

// ======================= VILLAGER WEDDINGS =======================
export const COUPLES: Record<string, { a: string; b: string; place: string; loves: string[] }> = {
  isolde: { a: 'isolde', b: 'farley', place: 'the lighthouse', loves: ['moonpetal', 'sunbell'] },
  briar: { a: 'briar', b: 'gus', place: "Briar's farm", loves: ['sunbell', 'edelweiss'] },
};
const GUESTS = ['bramble', 'marjorie', 'hob', 'rowan', 'silas', 'desmond', 'pippa', 'clem'];
const GOOD: [string, string][] = [['bramble', 'marjorie'], ['hob', 'rowan'], ['silas', 'desmond'], ['pippa', 'desmond'], ['clem', 'pippa']];
const BAD: [string, string][] = [['bramble', 'silas'], ['marjorie', 'hob'], ['rowan', 'desmond']];
function weddings(s: any) { return (s.life.weddings = s.life.weddings || {}); }
/** Keep the old engagement flag in step with the wedding planner. */
function sync(s: any) {
  const w = weddings(s);
  if (s.life.isolde === 'engaged' && !w.isolde) w.isolde = { stage: 'engaged', day: (s.life.isoldeDay || absDay(s)) + 14 };
}
export function weddingTalk(g: Game, n: Npc): boolean {
  const s = g.s; sync(s); const w = weddings(s), id = n.def.id;
  // Briar and Gus: once the cooperative is running, Briar has a question
  if (id === 'briar' && !w.briar && (s.life.briarCoop ?? -1) >= 3 && hearts(s.rel.briar?.pts || 0) >= 8 && hearts(s.rel.gus?.pts || 0) >= 4 && !s.rel.briar.talked) {
    s.rel.briar.talked = true;
    g.ui.dialog('Briar', ["Can I ask you something? It's about Gus. The quiet one. The one with the hat.", "...He's nice. He doesn't talk much, which suits me, because I talk enough for two. Would you... find out if he'd go for a walk with me?"], { portrait: '_', choices: [
      { label: "I'll ask him for you.", fn: () => { w.briar = { stage: 'engaged', day: absDay(s) + 14 }; g.addPts('briar', 100); g.addPts('gus', 100); news(g, 'Briar and Gus, the farmhand, were seen walking hand in hand by the river. An engagement followed within the week, which Briar describes as "efficient".'); g.ui.toast('💍 Briar and Gus are engaged! The wedding is in two weeks. Talk to either of them to help plan it.'); } },
      { label: 'Ask him yourself, Briar!', fn: () => g.ui.dialog('Briar', "...You're right. I've wrestled a goat. I can talk to a man in a hat.", { portrait: '_' }) },
    ] });
    return true;
  }
  const key = Object.keys(COUPLES).find((k) => COUPLES[k].a === id || COUPLES[k].b === id);
  if (!key || w[key]?.stage !== 'engaged' || w[key].plan) return false;
  const c = COUPLES[key];
  g.ui.dialog(n.def.name, `[blush] The wedding's on ${dayLabel(w[key].day)}, at ${c.place}. We haven't planned a thing. Would you help? Flowers, food, and who sits where. The seating is the hard part.`, { portrait: '_', choices: [{ label: 'Plan the wedding', fn: () => openPlanner(g, key) }, { label: 'Later' }] });
  return true;
}
const dayLabel = (abs: number) => { const d = ((abs - 1) % 112 + 112) % 112; return `${SEASONS[Math.floor(d / 28)]} ${(d % 28) + 1}`; };
export function openPlanner(g: Game, key: string) {
  const s = g.s, c = COUPLES[key], w = weddings(s)[key];
  const plan = { flowers: '', food: '', seats: Object.fromEntries(GUESTS.map((id, i) => [id, i % 2 ? 'B' : 'A'])) as Record<string, string> };
  const body = g.ui.openPanel('wedding', `💒 ${NPC_BY_ID[c.a].name} & ${NPC_BY_ID[c.b].name}'s Wedding`);
  body.appendChild(el('div', 'note', `Choose flowers and a dish from your bag, then seat the eight guests at two tables. Old friends like sitting together; a few pairs really don't (ask around town if you're not sure). The couple love ${c.loves.map(itemName).join(' and ')}.`));
  const pick = (label: string, test: (id: string) => boolean, k: 'flowers' | 'food') => {
    const row = el('div', 'shoprow'); row.innerHTML = `<div class="nm"><b>${label}</b></div>`;
    const ids = [...new Set(s.inv.filter((x) => x && test(x.id)).map((x) => x!.id))].slice(0, 6);
    if (!ids.length) row.appendChild(el('small', '', 'Nothing suitable in your bag.'));
    for (const id of ids) { const b = el('button', 'btn', itemName(id)) as HTMLButtonElement; b.onclick = () => { plan[k] = id; row.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b)); }; row.appendChild(b); }
    body.appendChild(row);
  };
  pick('Flowers', (id) => ITEMS[id]?.icon === 'flower' || id === 'bouquet', 'flowers');
  pick('Food', (id) => ITEMS[id]?.cat === 'food', 'food');
  const grid = el('div'); grid.style.cssText = 'display:grid;grid-template-columns:1fr auto;gap:4px';
  for (const id of GUESTS) {
    grid.appendChild(el('div', '', esc(NPC_BY_ID[id].name)));
    const sel = document.createElement('select'); sel.className = 'btn'; sel.setAttribute('aria-label', `Table for ${NPC_BY_ID[id].name}`);
    for (const t of ['A', 'B']) { const o = document.createElement('option'); o.value = t; o.textContent = `Table ${t}`; if (plan.seats[id] === t) o.selected = true; sel.appendChild(o); }
    sel.onchange = () => (plan.seats[id] = sel.value); grid.appendChild(sel);
  }
  body.appendChild(grid);
  const go = el('button', 'btn', '✅ That\'s the plan') as HTMLButtonElement;
  go.onclick = () => { if (plan.flowers) g.removeItem(plan.flowers, 1); if (plan.food) g.removeItem(plan.food, 1); w.plan = plan; g.ui.closePanel(); g.ui.toast(`💒 The plan is set for ${dayLabel(w.day)}!`); g.addPts(c.a, 50); g.addPts(c.b, 50); };
  body.appendChild(go);
}
export function planScore(key: string, plan: any): number {
  if (!plan) return 0;
  const c = COUPLES[key]; let sc = 0;
  if (plan.flowers) sc += c.loves.includes(plan.flowers) ? 30 : 12;
  if (plan.food) sc += (ITEMS[plan.food]?.sell || 0) >= 200 ? 25 : 12;
  for (const [a, b] of GOOD) if (plan.seats[a] === plan.seats[b]) sc += 8;
  for (const [a, b] of BAD) if (plan.seats[a] === plan.seats[b]) sc -= 15;
  return sc;
}
export function weddingMorning(g: Game, lines: string[]) {
  const s = g.s; sync(s); const w = weddings(s);
  for (const [key, wd] of Object.entries(w) as [string, any][]) {
    if (wd.stage !== 'engaged' || absDay(s) < wd.day) continue;
    const c = COUPLES[key], sc = planScore(key, wd.plan);
    wd.stage = 'married'; wd.score = sc; if (key === 'isolde') s.life.isolde = 'married';
    for (const id of [c.a, c.b, ...GUESTS]) if (s.rel[id]) g.addPts(id, wd.plan ? 30 + Math.max(0, sc) : 20);
    const verdict = !wd.plan ? 'It was a simple, lovely ceremony.' : sc >= 70 ? 'Everyone says it was the most beautiful wedding the town has ever seen. Even the gulls behaved.' : sc >= 35 ? 'A wonderful day, with only one small argument at Table B.' : 'The food was lovely. The seating was... memorable. Several people are no longer speaking.';
    lines.push(`💒 ${NPC_BY_ID[c.a].name} and ${NPC_BY_ID[c.b].name} were married at ${c.place}. ${verdict}`);
    news(g, `WEDDING: ${NPC_BY_ID[c.a].name} and ${NPC_BY_ID[c.b].name} wed at ${c.place}. ${verdict}`);
    s.mail.push({ from: `${NPC_BY_ID[c.a].name} & ${NPC_BY_ID[c.b].name}`, text: `Dear {player},\nThank you for ${wd.plan ? 'planning our wedding. It was perfect (Table B notwithstanding)' : 'coming'}. Cake enclosed.\n— ${NPC_BY_ID[c.a].name} & ${NPC_BY_ID[c.b].name}`, gift: ['berry_tart', 2] });
  }
}

// ======================= A NEW FAMILY MOVES IN =======================
const look = (skin: string, hair: string, style: any, shirt: string, pants: string, extra: any = {}) => ({ skin, hair, style, shirt, pants, ...extra });
export const NEWCOMERS: NpcDef[] = [
  { id: 'juno', name: 'Juno Marlowe', title: 'Potter (new in town)', romance: false, look: look('#a86a4a', '#2a1a10', 'curly', '#c86a3a', '#4a3a5a', { eyes: '#3a2a1a' }),
    schedule: [{ t: 360, at: 'town:marlowe1' }, { t: 720, at: 'town:square_e' }, { t: 1020, at: 'town:marlowe1' }], loves: ['clay', 'emerald', 'saffron_rice'], likes: ['coffee', 'quartz'], hates: ['sock', 'seaweed'],
    intro: "Oh, hello! Juno Marlowe. We just arrived on the train: me, Theo and our little one, Kit. I make pots. Mostly they come out pot-shaped.", lines: [["I'm setting up a kiln behind the cottage. If you see smoke, it's art. Probably.", 'Driftwood clay is wonderful. Very sticky. Like the gossip.'], ['Kit already has a best friend here. That took me three years in the city.'], ['I made you a mug. It leaks a bit. Think of it as a feature.'], ["Moving here was the best thing we ever did. Thank you for making it feel like home."]], react: r4('Clay! Real clay! You understand me completely.', 'Oh, how kind. Thank you!', 'Thanks!', 'Hmm. I can\'t fire that.') },
  { id: 'theo', name: 'Theo Marlowe', title: 'Beekeeper (new in town)', romance: false, look: look('#f0c8a0', '#d0b060', 'short', '#6a8a3a', '#3a3a4a', { glasses: true }),
    schedule: [{ t: 360, at: 'town:marlowe2' }, { t: 600, at: 'forest:entry' }, { t: 960, at: 'town:marlowe2' }], loves: ['wild_honey', 'sunbell', 'moonpetal_honey'], likes: ['sunbell_honey', 'bread'], hates: ['coal'],
    intro: "Theo. Theo Marlowe. I keep bees. Well, I keep near bees. They do most of the keeping. Nice to meet you!", lines: [['Bees can recognise faces. Mine recognise mine and look disappointed.', 'Are those your bee houses? Lovely flowers nearby. The bees approve.'], ['I hear you have a sea serpent. I have a bee named Gerald. We are not the same.'], ['Juno says I talk about bees too much. I say there are not enough words for bees.'], ["You've made us so welcome. The bees and I are grateful."]], react: r4('HONEY! *hugs the jar*', 'Thank you, that\'s very thoughtful.', 'Oh! Thanks.', 'The bees would not approve.') },
  { id: 'kit', name: 'Kit Marlowe', title: 'New kid in town (age 8)', romance: false, look: look('#d8a078', '#5a3a1a', 'pony', '#e0b040', '#3a4a6a', { kid: true }),
    schedule: [{ t: 360, at: 'town:marlowe3' }, { t: 540, at: 'school:desk1' }, { t: 840, at: 'town:playground' }, { t: 1080, at: 'town:marlowe3' }], loves: ['candy', 'sweetberry', 'butterfly'], likes: ['egg', 'pancakes'], hates: ['eggplant', 'cabbage'],
    intro: "Hi! I'm Kit! We came on the TRAIN. Do you have a farm? Can I see a cow? Can I see TWO cows?", lines: [["Wren says I'm an Assistant Creature Hunter now. I have a badge. It's a frog.", 'Milo showed me Kevin. Kevin is the greenest beetle in the world.'], ['Your kids are my best friends! We play pirates. I am always the parrot.'], ['When I grow up I want to be a farmer like you. Or a parrot.'], ["I'm SO glad we moved here."]], react: r4('WOW! For ME?!', 'Thanks!!', 'Okay! Thank you!', 'Yuck!') },
];
for (const d of NEWCOMERS) { (d as any).newcomer = true; if (!NPC_BY_ID[d.id]) { NPCS.push(d); NPC_BY_ID[d.id] = d; } }
export const movedIn = (s: any) => !!s.life?.movedIn;
export function moveInMorning(g: Game, lines: string[]) {
  const s = g.s; if (movedIn(s)) return;
  const done = Object.keys(s.town.done || {}).length;
  if (!(done >= 2 || (s.rep?.tier || 0) >= 2 || s.year >= 2)) return;
  s.life.movedIn = absDay(s); g.world.buildOutdoors();
  lines.push('🚂 A new family arrived on the morning train: the Marlowes (Juno, Theo and little Kit) have moved into the cottage by the square!');
  news(g, 'NEW NEIGHBOURS! Potter Juno Marlowe, beekeeper Theo and their daughter Kit have moved to Driftwood Hollow, drawn by "the famous farm and the even more famous geese".');
  s.mail.push({ from: 'Mayor Bramble', text: 'Dear {player},\nOur town is growing! The Marlowe family have moved into the empty cottage by the square. Do say hello. I have already given them a welcome speech. They looked tired afterwards.\n— Mayor Bramble' });
}
export function newcomerSchedule(g: Game, id: string): string | null { return NEWCOMERS.some((d) => d.id === id) && !movedIn(g.s) ? 'away' : null; }
export function kitLine(g: Game, childName: string): string | null { return movedIn(g.s) && Math.random() < 0.4 ? `Kit and I built a den in the forest! Kit's the lookout. I'm the boss. Don't tell Kit.` : null; }

// ======================= THE TOWN FÊTE =======================
export const GAMES: Record<string, string> = { sack: 'Sack race', tug: 'Tug of war', pie: 'Pie-eating contest', coconut: 'Coconut shy', welly: 'Welly wanging' };
export function freeDays(season: number) { const busy = new Set(FESTIVALS.filter((f) => f.season === season).map((f) => f.day)); return Array.from({ length: 28 }, (_, i) => i + 1).filter((d) => !busy.has(d)); }
export function openFete(g: Game) {
  const s = g.s, f = s.life.fete;
  const body = g.ui.openPanel('fete', '🎪 The Town Fête');
  if (f && f.year === s.year && !f.done) { body.appendChild(el('div', 'note', `This year's fête is on <b>${SEASONS[f.season]} ${f.day}</b> in the square, 10am–4pm: ${f.games.map((k: string) => GAMES[k]).join(', ')}. Prize pot: ${f.prize}g.`)); return; }
  const plan = { season: s.season === 2 ? 2 : 1, day: 0, games: [] as string[], prize: 500 };
  body.appendChild(el('div', 'note', 'Design this year\'s fête with the council: pick a day in summer or autumn, three games and a prize pot (paid from your purse now). The whole town comes, and everyone who comes likes you a little more.'));
  const sr = el('div', 'shoprow'); sr.innerHTML = '<div class="nm"><b>Season</b></div>';
  for (const se of [1, 2]) { const b = el('button', 'btn' + (plan.season === se ? ' active' : ''), SEASONS[se]) as HTMLButtonElement; b.onclick = () => { plan.season = se; sr.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b)); daySel.innerHTML = freeDays(se).filter((d) => se !== s.season || d > s.day).map((d) => `<option>${d}</option>`).join(''); }; sr.appendChild(b); }
  const daySel = document.createElement('select'); daySel.className = 'btn'; daySel.setAttribute('aria-label', 'Day'); daySel.innerHTML = freeDays(plan.season).filter((d) => plan.season !== s.season || d > s.day).map((d) => `<option>${d}</option>`).join('');
  sr.appendChild(daySel); body.appendChild(sr);
  const gr = el('div', 'shoprow'); gr.innerHTML = '<div class="nm"><b>Games</b><small>Pick three.</small></div>';
  for (const [k, nm] of Object.entries(GAMES)) { const b = el('button', 'btn', nm) as HTMLButtonElement; b.onclick = () => { const i = plan.games.indexOf(k); if (i >= 0) plan.games.splice(i, 1); else if (plan.games.length < 3) plan.games.push(k); b.classList.toggle('active', plan.games.includes(k)); }; gr.appendChild(b); }
  body.appendChild(gr);
  const pr = el('div', 'shoprow'); pr.innerHTML = '<div class="nm"><b>Prize pot</b></div>';
  for (const p of [500, 1000, 2000]) { const b = el('button', 'btn' + (plan.prize === p ? ' active' : ''), `${p}g`) as HTMLButtonElement; b.onclick = () => { plan.prize = p; pr.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b)); }; pr.appendChild(b); }
  body.appendChild(pr);
  const go = el('button', 'btn', '📯 Announce the fête') as HTMLButtonElement;
  go.onclick = () => { plan.day = +daySel.value; if (plan.games.length !== 3 || !plan.day) return g.ui.toast('Pick three games and a day.'); if (s.gold < plan.prize) return g.ui.toast('Not enough gold for that prize pot.'); planFete(g, plan); g.ui.closePanel(); };
  body.appendChild(go);
}
export function planFete(g: Game, plan: { season: number; day: number; games: string[]; prize: number }) {
  const s = g.s; s.gold -= plan.prize; s.life.fete = { ...plan, year: s.year, done: false, won: [] };
  news(g, `FÊTE! The first Driftwood Hollow Fête will be held on ${SEASONS[plan.season]} ${plan.day}: ${plan.games.map((k) => GAMES[k].toLowerCase()).join(', ')}, with ${plan.prize}g in prizes.`);
  g.ui.toast(`🎪 The fête is set for ${SEASONS[plan.season]} ${plan.day}!`);
}
export function feteToday(s: any) { const f = s.life?.fete; return f && !f.done && f.year === s.year && f.season === s.season && f.day === s.day ? f : null; }
export function feteSchedule(g: Game, id: string): string | null {
  const s = g.s, f = feteToday(s); if (!f || s.time < 600 || s.time >= 960 || id.startsWith('child_')) return null;
  const others = NPCS.filter((n) => !n.id.startsWith('child_')); const i = others.findIndex((n) => n.id === id);
  return i >= 0 && i < 20 ? `town:fest_${i}` : null;
}
export function feteGame(g: Game, k: string) {
  const s = g.s, f = feteToday(s); if (!f) return g.ui.toast('The stall is packed away.');
  if (f.won.includes(k)) return g.ui.toast(`You've had your go at the ${GAMES[k].toLowerCase()}.`);
  f.won.push(k);
  const skill = { sack: s.energy / s.maxEnergy, tug: Math.min(1, s.tools.axe / 3 + 0.3), pie: Math.min(1, s.energy / 200), coconut: Math.min(1, (s.tools.rod || 0) / 3 + 0.3), welly: Math.random() }[k] || 0.5;
  const win = Math.random() < 0.25 + skill * 0.5;
  const share = Math.round(f.prize / 3);
  if (win) { g.addItem('blue_ribbon', 1, true); s.tally.feteWins = (s.tally.feteWins || 0) + 1; }
  g.audio.sfx(win ? 'solve' : 'menu');
  g.ui.dialog(GAMES[k], win ? `You WIN the ${GAMES[k].toLowerCase()}! A blue ribbon, and you graciously give the ${share}g prize back to the runner-up. The crowd goes wild.` : `${['Mayor Bramble', 'Briar', 'Wren', 'Hob'][f.won.length % 4]} wins the ${GAMES[k].toLowerCase()} and the ${share}g prize. You get a round of applause and a lolly.`);
}
export function feteMorning(g: Game, lines: string[]) {
  const s = g.s, f = s.life?.fete; if (!f || f.done || f.year !== s.year) return;
  const abs = (s.year - 1) * 112 + f.season * 28 + f.day; if (absDay(s) <= abs) return;
  f.done = true; let n = 0; for (const d of NPCS) if (!d.id.startsWith('child_') && s.rel[d.id]?.met) { g.addPts(d.id, 40); n++; }
  lines.push(`🎪 The fête was a triumph: ${n} villagers came, and the town is still talking about the ${GAMES[f.games[0]].toLowerCase()}.`);
  news(g, `The town fête drew ${n} villagers. ${f.won.length ? `Our farmer tried ${f.won.length} game${f.won.length > 1 ? 's' : ''}.` : 'Our farmer was too busy organising to play.'}`);
}

// ======================= SHARED HOBBIES =======================
export const HOBBIES: Record<string, { act: string; verb: string; gift: [string, number]; give: () => [string, number] }> = {
  goldie: { act: 'Go fishing together', verb: 'fishing off the rocks', gift: ['spinner', 1], give: () => [['sardine', 'herring', 'tuna', 'eel'][Math.floor(Math.random() * 4)], 2] },
  ellis: { act: 'Paint together', verb: 'painting by the fountain', gift: ['painting', 1], give: () => ['cloth', 1] },
  juniper: { act: 'Go mushrooming together', verb: 'mushroom hunting in Whisperwood', gift: ['chanterelle', 3], give: () => [Math.random() < 0.3 ? 'chanterelle' : 'mushroom', 2] },
};
export function hobbyTalk(g: Game, n: Npc): boolean {
  const s = g.s, id = n.def.id, h = HOBBIES[id], r = s.rel[id];
  if (!h || !r?.talked || hearts(r.pts) < 3 || s.flags['hobby_' + id] === absDay(s) || s.time >= 1200) return false;
  g.ui.dialog(n.def.name, `Fancy some ${h.verb}? It takes a couple of hours, but it's the best part of my week.`, { portrait: '_', choices: [{ label: h.act, fn: () => doHobby(g, id) }, { label: 'Not today' }] });
  return true;
}
export function doHobby(g: Game, id: string) {
  const s = g.s, h = HOBBIES[id]; s.flags['hobby_' + id] = absDay(s);
  const hb = (s.life.hobby = s.life.hobby || {}); hb[id] = (hb[id] || 0) + 1;
  s.time = Math.min(1500, s.time + 120); g.energy(15); g.addPts(id, 60);
  const [it, k] = h.give(); g.addItem(it, k, true);
  const lines = [`You spend two happy hours ${h.verb} with ${NPC_BY_ID[id].name}. (+${k} ${itemName(it)})`];
  if (hb[id] === 3) { g.addItem(h.gift[0], h.gift[1], true); lines.push({ goldie: "Goldie: \"You're not half bad at this. Here, my lucky spinner. Don't lose it in a fish.\"", ellis: 'Ellis: "I painted you while you weren\'t looking. Keep it."', juniper: 'Juniper: "Three hunts together. Here are my three best chanterelles. This is basically a sacred bond, mycologically."' }[id]!); }
  g.ui.dialog(NPC_BY_ID[id].name, lines, { portrait: '_' });
}
export function hobbyLine(g: Game, id: string): string | null {
  const k = g.s.life.hobby?.[id] || 0; if (k < 3 || Math.random() > 0.4) return null;
  return { goldie: 'Same rock next week? The fish are expecting us.', ellis: "I keep a canvas ready for our painting days now. It's the only clean one.", juniper: 'I named a mushroom after our hunts. It\'s small, brown and very determined.' }[id] || null;
}

// ======================= STANDING FOR MAYOR =======================
export const PROMISES: Record<string, string> = { project: 'Finish a town project within a year', market: 'Cut the market tax (pass the Market Tax Cut)', flowers: 'Plant the square (give the council 20 flowers)', fete: 'Hold a town fête' };
export function standOption(g: Game) {
  const s = g.s; if (s.life.campaign?.year === s.year) return null;
  return { label: '🎗️ Stand for mayor yourself', fn: () => openCampaign(g) };
}
export function openCampaign(g: Game) {
  const s = g.s; const chosen: string[] = [];
  const body = g.ui.openPanel('campaign', '🎗️ Stand for Mayor');
  body.appendChild(el('div', 'note', 'Choose two promises. Every villager you chat with during the campaign hears your pitch. The count is on Autumn 21. Win, and the council will hold you to your promises for a year.'));
  for (const [k, txt] of Object.entries(PROMISES)) { const b = el('button', 'btn', txt) as HTMLButtonElement; b.onclick = () => { const i = chosen.indexOf(k); if (i >= 0) chosen.splice(i, 1); else if (chosen.length < 2) chosen.push(k); b.classList.toggle('active', chosen.includes(k)); }; body.appendChild(b); }
  const go = el('button', 'btn', '📣 Launch my campaign') as HTMLButtonElement;
  go.onclick = () => { if (chosen.length !== 2) return g.ui.toast('Choose two promises.'); s.life.campaign = { year: s.year, promises: chosen, heard: [] }; g.ui.closePanel(); g.audio.sfx('solve'); news(g, `${s.name} of ${s.farm} is standing for mayor! Promises: ${chosen.map((k) => PROMISES[k].toLowerCase()).join(' and ')}.`); g.ui.toast('📣 You are standing for mayor! Chat with villagers to win their votes.'); };
  body.appendChild(go);
}
/** First chat of the day during the campaign: the villager hears your pitch. */
export function campaignHeard(g: Game, id: string) {
  const c = g.s.life.campaign; if (!c || c.year !== g.s.year || !(g.s.season === 2 && g.s.day >= 8 && g.s.day <= 20)) return;
  if (!c.heard.includes(id) && !id.startsWith('child_')) c.heard.push(id);
}
/** Autumn 21: if you stood, the count includes you. Returns true if it handled the election. */
export function playerElection(g: Game, lines: string[]): boolean {
  const s = g.s, c = s.life.campaign; if (!c || c.year !== s.year || !(s.season === 2 && s.day === 21) || s.flags.electionYear === s.year) return false;
  s.flags.electionYear = s.year;
  const you = c.heard.reduce((a: number, id: string) => a + Math.min(4, hearts(s.rel[id]?.pts || 0)), 0) + (s.rep?.score || 0) / 4 + Math.random() * 10;
  const them = 30 + hearts(s.rel.bramble?.pts || 0) * 2 + Math.random() * 25;
  if (you > them) {
    s.flags.mayor = 'player'; c.won = true; c.deadline = absDay(s) + 112; c.kept = [];
    NPC_BY_ID.bramble.title = 'Former Mayor (still wears the sash at home)';
    g.addItem('mayor_sash', 1, true); g.fireworksT = 3;
    lines.push(`🗳️ ELECTION RESULT: ${s.name} is the new Mayor of Driftwood Hollow! (${Math.round(you)} to ${Math.round(them)}) Bramble hands over the sash with only a small sob.`);
    news(g, `LANDSLIDE! ${s.name} is our new mayor. Former mayor Bramble: "I shall write a speech about it." The council will hold the new mayor to their promises.`);
  } else {
    lines.push(`🗳️ ELECTION RESULT: Mayor Bramble keeps his sash, ${Math.round(them)} to ${Math.round(you)}. "A gracious opponent," he says. "Excellent moustache potential."`);
    s.flags.mayor = 'bramble';
  }
  g.addGossip('election');
  return true;
}
export const isMayor = (s: any) => s.flags?.mayor === 'player';
export function promiseKept(g: Game, k: string): boolean {
  const s = g.s, c = s.life.campaign;
  if (k === 'project') return Object.values(s.town.done || {}).some((d: any) => d >= (c.deadline - 112));
  if (k === 'market') return lawOn(s, 'market');
  if (k === 'flowers') return (s.life.flowersGiven || 0) >= 20;
  if (k === 'fete') return !!s.life.fete;
  return false;
}
export function mayorMorning(g: Game, lines: string[]) {
  const s = g.s, c = s.life.campaign; if (!isMayor(s) || !c?.won || c.reviewed) return;
  for (const k of c.promises) if (!c.kept.includes(k) && promiseKept(g, k)) { c.kept.push(k); lines.push(`✅ Promise kept: ${PROMISES[k]}. The town notices.`); for (const d of NPCS) if (s.rel[d.id]?.met) g.addPts(d.id, 20); }
  if (absDay(s) >= c.deadline) {
    c.reviewed = true; const broken = c.promises.filter((k: string) => !c.kept.includes(k));
    if (broken.length) { for (const d of NPCS) if (s.rel[d.id]?.met) g.addPts(d.id, -30 * broken.length); lines.push(`⚠️ The council reviewed your year as mayor: ${broken.length} promise${broken.length > 1 ? 's' : ''} broken. The town is disappointed.`); news(g, `Council review: the mayor broke ${broken.length} promise${broken.length > 1 ? 's' : ''}. Bramble is "available, should the town need him".`); if (broken.length >= 2) { s.flags.mayor = 'bramble'; NPC_BY_ID.bramble.title = 'Mayor of Driftwood Hollow (again!)'; lines.push('🗳️ After a vote of no confidence, Bramble is mayor again.'); } }
    else { lines.push('🏅 The council reviewed your year as mayor: every promise kept! The town throws you a small parade.'); news(g, 'Council review: the mayor kept every promise. Bramble has requested to "learn from the master".'); }
  }
}
export function giveFlowers(g: Game) {
  const s = g.s; let n = 0;
  for (const st of [...s.inv]) if (st && ITEMS[st.id]?.icon === 'flower' && ITEMS[st.id].cat !== 'seed') { n += st.n; g.removeItem(st.id, st.n); }
  if (!n) return g.ui.toast('Bring flowers (sunbells, moonpetals, dandelions...) to plant the square.');
  s.life.flowersGiven = (s.life.flowersGiven || 0) + n; g.audio.sfx('harvest');
  g.ui.toast(`🌷 You plant ${n} flowers in the square (${s.life.flowersGiven}/20).`);
}

// ======================= DUNMORE'S DIARY =======================
export const DIARY: [string, string][] = [
  ['forest', "Spring, the year I came here. Bought forty acres of weeds and one very rude goat. The goat came free. I think the goat bought ME."],
  ['beach', "Met a fisherwoman called Fenn who laughed at my rod. Then she lent me hers. Then she laughed at me again. Best friend I ever had."],
  ['mountain', "Took a pick to the mountain. Found coal, copper and a man called Hob who said he'd been looking for his lantern for a week. He's still looking."],
  ['station', "Your grandmother arrived on the morning train with one suitcase and a sunbell in a pot. She said she was only staying the summer. That was forty years ago."],
  ['town', "Bramble has been elected mayor. He gave a speech. It is still going. I have brought a sandwich."],
  ['farm', "The farm finally paid for itself this year. I bought your grandmother a telescope. She found a star nobody had named. She named it after the goat."],
  ['forest', "There are creatures in the woods that only the patient see. I saw a mossy one once, by the mushroom ring. I never told anyone but your grandmother. She believed me."],
  ['beach', "If whoever reads this is family: the land is good, the people are better, and the geese are exactly as bad as they say. Look after all three. Love, Dunmore."],
];
export function diaryMorning(g: Game) {
  const s = g.s, read: number[] = (s.flags.diary = s.flags.diary || []);
  if (read.length >= DIARY.length || s.flags.diarySpot || Math.random() > 0.35) return;
  const n = DIARY.findIndex((_, i) => !read.includes(i)); s.flags.diarySpot = { map: DIARY[n][0], n };
  placeDiaryPage(g.world.get(DIARY[n][0]), s);
}
/** Called while building outdoor maps: drop today's diary page somewhere in that map. */
export { placeDiaryPage };
export function readPage(g: Game, n: number) {
  const s = g.s, read: number[] = (s.flags.diary = s.flags.diary || []);
  g.removeItem('diary_page', 1); if (!read.includes(n)) read.push(n); s.flags.diarySpot = null;
  const lines = [`📖 A page from Grandpa Dunmore's diary (${read.length}/${DIARY.length}):`, DIARY[n][1]];
  if (read.length === DIARY.length) { g.addItem('dunmore_watch', 1, true); s.gold += 2000; lines.push("Tucked behind the last page: Dunmore's pocket watch, still ticking, and 2,000g in an envelope marked \"For the farm. Or for cake.\""); news(g, "Our farmer has found every page of old Dunmore's diary. Several villagers cried. Bramble claims it was dust."); }
  g.ui.dialog("Dunmore's Diary", lines);
}
export function openDiary(g: Game) {
  const read: number[] = g.s.flags.diary || [];
  const body = g.ui.openPanel('diary', "📖 Dunmore's Diary");
  body.appendChild(el('div', 'note', `Pages of Grandpa Dunmore's old diary turn up around the valley, one at a time. ${read.length}/${DIARY.length} found.`));
  DIARY.forEach(([where, txt], i) => body.appendChild(el('div', 'note', read.includes(i) ? `<b>Page ${i + 1}</b><br>${esc(txt)}` : `<b>Page ${i + 1}</b> <small>Not found yet${g.s.flags.diarySpot?.n === i ? ` (somewhere ${where === 'farm' ? 'on your farm' : `around the ${where}`} today!)` : ''}</small>`)));
}

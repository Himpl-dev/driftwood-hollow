// Town life, part 4: the town council and its laws, Briar's cooperative questline, birthday parties at your
// house, school days for your children (report cards, the science fair and the school play), pen pals by
// train, and the trade route between the merfolk kingdom and the town.
import type { Game } from './game';
import type { Npc } from './entities';
import { ITEMS, itemName, SEASONS } from '../data/items';
import { NPCS, NPC_BY_ID } from '../data/npcs';
import { BIRTHDAYS } from '../data/calendar';
import { absDay, hearts } from './state';
import { el, esc } from './ui';
import { news } from './town3';
import { learnRecipe } from './seasonal';

const L = (g: Game) => g.s.life;

// ======================= TOWN COUNCIL =======================
export const LAWS: Record<string, { name: string; desc: string; fans: string[]; foes: string[] }> = {
  geese: { name: 'Geese Protection Act', desc: 'Geese get right of way everywhere. (Nobody was going to argue with them anyway.)', fans: ['bramble', 'wren', 'marjorie'], foes: ['tomas', 'farley'] },
  festival: { name: 'Festival Budget', desc: 'Festival prize money is raised by half.', fans: ['clem', 'desmond', 'pippa', 'milo'], foes: ['marjorie'] },
  gokart: { name: 'Go-Kart Speed Limit', desc: "Wren's go-kart must stay under 'quite fast'. Pedestrians cheer. Wren does not.", fans: ['hazel', 'juniper', 'hob'], foes: ['wren', 'poppy', 'milo'] },
  market: { name: 'Market Tax Cut', desc: 'Your Saturday stall customers pay 10% more for your goods (they feel generous).', fans: ['fennick', 'pippa', 'farley'], foes: ['bramble'] },
  seeds: { name: 'Seed Subsidy', desc: 'Seeds at Larkspur Provisions are 10% cheaper.', fans: ['farley', 'marjorie', 'briar'], foes: ['pippa'] },
  lamps: { name: 'Lamplighting Bylaw', desc: 'Every lamp in town glows all night. Isolde approves.', fans: ['isolde', 'ellis', 'mortimer'], foes: ['rowan'] },
};
export const lawOn = (s: any, id: string) => !!s.life?.laws?.includes(id);
const VOTE_DAY = 21;
export function openCouncil(g: Game) {
  const s = g.s, lf = L(g); lf.laws = lf.laws || [];
  const body = g.ui.openPanel('council', '🏛️ Town Council');
  body.appendChild(el('div', 'note', `Propose a law and the town votes on day ${VOTE_DAY} of each season. Villagers who like the law vote for it and its opponents vote against (unless they're close friends of yours: 6+ hearts). Everyone else abstains unless they like you (3+ hearts). In force: <b>${lf.laws.map((id: string) => LAWS[id].name).join(', ') || 'nothing yet'}</b>.`));
  if (lf.proposal) body.appendChild(el('div', 'note', `🗳️ On the ballot: <b>${LAWS[lf.proposal].name}</b>. Vote on ${SEASONS[s.season]} ${VOTE_DAY}. Current support: ${support(g, lf.proposal).yes} for, ${support(g, lf.proposal).no} against.`));
  for (const [id, law] of Object.entries(LAWS)) {
    const row = el('div', 'shoprow'); const on = lf.laws.includes(id);
    row.innerHTML = `<div class="nm"><b>${esc(law.name)}</b>${on ? ' <span class="tag">In force</span>' : ''}<small>${esc(law.desc)} For: ${law.fans.map((f) => NPC_BY_ID[f]?.name).filter(Boolean).join(', ')}. Against: ${law.foes.map((f) => NPC_BY_ID[f]?.name).filter(Boolean).join(', ')}.</small></div>`;
    const b = el('button', 'btn', on ? 'Propose repeal' : 'Propose') as HTMLButtonElement; b.disabled = !!lf.proposal || s.day > VOTE_DAY;
    b.onclick = () => { lf.proposal = id; lf.repeal = on; g.audio.sfx('menu'); g.ui.toast(`📜 ${on ? 'Repeal of the' : 'The'} ${law.name} goes to a vote on day ${VOTE_DAY}.`); openCouncil(g); };
    row.appendChild(b); body.appendChild(row);
  }
}
/** Each villager votes with the lobby they belong to, unless they like you enough to follow your lead. */
export function support(g: Game, id: string) {
  const s = g.s, law = LAWS[id]; let yes = 1, no = 0; // you vote for your own proposal
  for (const n of NPCS) {
    if (n.id.startsWith('child_') || !s.rel[n.id]) continue;
    const h = hearts(s.rel[n.id].pts);
    const lean = law.fans.includes(n.id) ? 1 : law.foes.includes(n.id) ? -1 : 0;
    // fans vote for it; opponents vote against unless they're close friends of yours; everyone else abstains
    // unless they like you enough (3+ hearts) to back your proposal
    if (lean > 0) yes++;
    else if (lean < 0) { if (h >= 6) yes++; else no++; }
    else if (h >= 3) yes++;
  }
  if (s.flags.mayor === 'player') yes += 3; // the mayor's proposals carry weight
  return L(g).repeal ? { yes: no, no: yes } : { yes, no };
}
export function lobbyLine(g: Game, id: string): string | null {
  const p = L(g).proposal; if (!p || Math.random() > 0.5) return null;
  const law = LAWS[p];
  if (law.fans.includes(id)) return `[happy] I hear you've put the ${law.name} to the council. You've got my vote, {player}!`;
  if (law.foes.includes(id)) return `[angry] The ${law.name}? Really, {player}? I'm voting against. Unless you can change my mind... (they like you more, they might).`;
  return null;
}
export function councilMorning(g: Game, lines: string[]) {
  const s = g.s, lf = L(g);
  if (!lf.proposal || s.day !== VOTE_DAY) return;
  const id = lf.proposal, sp = support(g, id), law = LAWS[id];
  lf.laws = lf.laws || [];
  const pass = sp.yes > sp.no;
  if (pass) { if (lf.repeal) lf.laws = lf.laws.filter((x: string) => x !== id); else if (!lf.laws.includes(id)) lf.laws.push(id); }
  lines.push(`🏛️ Council vote on the ${lf.repeal ? 'repeal of the ' : ''}${law.name}: ${sp.yes} for, ${sp.no} against. ${pass ? 'PASSED!' : 'Rejected.'}`);
  news(g, `Council: the ${lf.repeal ? 'repeal of the ' : ''}${law.name} was ${pass ? 'passed' : 'rejected'}, ${sp.yes} votes to ${sp.no}.`);
  lf.proposal = null; lf.repeal = false;
}

// ======================= BRIAR'S COOPERATIVE =======================
const BRIAR_STEPS = [
  { goal: 'Bring Briar 30 wood and 10 hay to mend the fence between your farms', need: [['wood', 30], ['hay', 10]] as [string, number][], say: ["Neighbour. I've been thinking. That fence between our places is more hole than fence.", 'Bring me 30 wood and 10 hay and we fix it together. Then we talk business.'] },
  { goal: 'Bring Briar 10 seeds of any kind to plant a shared field', need: [['g:seed', 10]] as [string, number][], say: ['Fence looks grand. Next: a shared field, right on the boundary. Your seeds, my soil. Bring ten seeds, any kind.'] },
  { goal: 'Wait 3 days, then bring Briar a cooked dish for the harvest supper', need: [['g:dish', 1]] as [string, number][], say: ["The shared field's coming up nicely. When it's ready we'll have a harvest supper. You cook. I'll... supervise."], wait: 3 },
];
export function briarTalk(g: Game, n: Npc): boolean {
  if (n.def.id !== 'briar') return false;
  const s = g.s, lf = L(g), step = lf.briarCoop ?? -1;
  if (step >= 3) return false;
  if (step < 0) {
    if (!s.rival.friend || hearts(s.rel.briar?.pts || 0) < 6) return false;
    lf.briarCoop = 0; lf.briarDay = absDay(s);
    g.ui.dialog('Briar', BRIAR_STEPS[0].say, { portrait: '_', sub: 'A new idea' }); g.ui.toast(`📋 ${BRIAR_STEPS[0].goal}.`);
    return true;
  }
  const st = BRIAR_STEPS[step];
  if (st.wait && absDay(s) - lf.briarDay < st.wait) { g.ui.dialog('Briar', `Patience, neighbour. The field needs ${st.wait - (absDay(s) - lf.briarDay)} more day(s).`, { portrait: '_' }); return true; }
  const have = (tok: string) => tok === 'g:seed' ? s.inv.reduce((a, x) => a + (x && ITEMS[x.id]?.cat === 'seed' ? x.n : 0), 0) : tok === 'g:dish' ? s.inv.reduce((a, x) => a + (x && ITEMS[x.id]?.cat === 'food' && (ITEMS[x.id].sell || 0) >= 100 ? x.n : 0), 0) : g.count(tok);
  if (!st.need.every(([id, k]) => have(id) >= k)) { g.ui.dialog('Briar', `Still need: ${st.need.map(([id, k]) => `${k} ${id === 'g:seed' ? 'seeds' : id === 'g:dish' ? 'cooked dish (100g+)' : itemName(id)}`).join(', ')}.`, { portrait: '_' }); return true; }
  for (const [id, k] of st.need) {
    let left = k;
    const match = (x: any) => id === 'g:seed' ? ITEMS[x.id]?.cat === 'seed' : id === 'g:dish' ? ITEMS[x.id]?.cat === 'food' && (ITEMS[x.id].sell || 0) >= 100 : x.id === id;
    for (const x of s.inv) if (x && left > 0 && match(x)) { const t = Math.min(left, x.n); g.removeItem(x.id, t); left -= t; }
  }
  lf.briarCoop = step + 1; lf.briarDay = absDay(s); g.addPts('briar', 120); g.audio.sfx('solve');
  if (lf.briarCoop < 3) { g.ui.dialog('Briar', BRIAR_STEPS[lf.briarCoop].say, { portrait: '_' }); g.ui.toast(`📋 ${BRIAR_STEPS[lf.briarCoop].goal}.`); }
  else {
    g.addItem('coop_plaque', 1, true); news(g, "It's official: Briar's farm and our farmer's have formed the Riverside Cooperative. Joint stall on Saturdays, joint entry at the fair, and, we're told, joint tea breaks.");
    g.ui.dialog('Briar', ["*Briar eats a second helping, very slowly, then puts the fork down.*", "Right. I'll just say it. Let's make it official. The Riverside Cooperative. Shared stall on Saturdays, one entry at the County Fair. Your name first. ...Fine, mine first. Kidding. Yours.", 'Here, a plaque for your wall. I had it made weeks ago. Don\'t read into that.'], { portrait: '_', sub: 'Partner' });
  }
  return true;
}
export const coopFormed = (s: any) => (s.life?.briarCoop ?? -1) >= 3;
/** On Saturdays the cooperative stall sells Briar's produce too. */
export function coopMarket(g: Game, lines: string[]) {
  const s = g.s; if (!coopFormed(s) || (s.day - 1) % 7 !== 5) return;
  const pay = 250 + Math.floor(Math.random() * 150); s.gold += pay; s.stats.earned += pay;
  lines.push(`🤝 The Riverside Cooperative stall sold Briar's veg and yours: your share is ${pay}g.`);
}

// ======================= BIRTHDAY PARTIES =======================
function birthdayToday(s: any, id: string) { const b = BIRTHDAYS[id]; return b && b[0] === s.season && b[1] === s.day; }
export function partyOffer(g: Game, n: Npc): boolean {
  const s = g.s, id = n.def.id, lf = L(g);
  if (!birthdayToday(s, id) || s.time >= 1020 || lf.party?.day === absDay(s) || s.rel[id]?.talked) return false;
  if (hearts(s.rel[id].pts) < 3) return false;
  g.ui.dialog(n.def.name, "It's my birthday! I wasn't going to make a fuss, but... I might make a small fuss.", { portrait: '_', choices: [
    { label: 'Come to a party at my house tonight! (6pm)', fn: () => { lf.party = { day: absDay(s), who: id, done: false }; g.ui.toast(`🎉 Party for ${n.def.name} at your house from 6pm! They'll bring a few friends.`); g.addPts(id, 30); } },
    { label: 'Happy birthday!' },
  ] });
  s.rel[id].talked = true;
  return true;
}
export function partyGuests(s: any): string[] {
  const p = s.life?.party; if (!p || p.day !== absDay(s)) return [];
  const friends = NPCS.filter((n) => !n.id.startsWith('child_') && n.id !== p.who && s.rel[n.id]?.met).sort((a, b) => (s.rel[b.id].pts || 0) - (s.rel[a.id].pts || 0)).slice(0, 3).map((n) => n.id);
  return [p.who, ...friends];
}
export function partySchedule(g: Game, id: string): string | null {
  const s = g.s, p = L(g).party; if (!p || p.day !== absDay(s) || p.done || s.time < 1080 || s.time >= 1320) return null;
  const k = partyGuests(s).indexOf(id); return k >= 0 ? `house:party${k}` : null;
}
export function ensurePartySpots(g: Game) {
  const m = g.map; if (m.id !== 'house' || m.spots.party0) return;
  const c = m.spots.bed || { x: 4, y: 4 }; let k = 0;
  for (let y = 3; y < m.h - 2 && k < 4; y++) for (let x = 2; x < m.w - 2 && k < 4; x++) if (m.free(x, y) && Math.hypot(x - c.x, y - c.y) > 2 && (x + y) % 2 === 0) m.spot('party' + k++, x, y);
}
const MUSIC = ['A fiddle jig (Desmond)', 'Smooth jazz', 'A gentle lullaby', 'Sea shanties'];
export function partyTalk(g: Game, n: Npc): boolean {
  const s = g.s, p = L(g).party;
  if (!p || p.day !== absDay(s) || p.done || p.who !== n.def.id || g.map.id !== 'house' || s.time < 1080) return false;
  const body = g.ui.openPanel('party', `🎉 ${n.def.name}'s Birthday Party`);
  body.appendChild(el('div', 'note', `${partyGuests(s).map((id) => NPC_BY_ID[id].name).join(', ')} have arrived! Choose the decorations, the food and the music. ${n.def.name} loves: ${n.def.loves.slice(0, 3).map(itemName).join(', ')}.`));
  const pick: { deco: number; dish: string | null; music: number } = { deco: 0, dish: null, music: 0 };
  const row = (label: string, opts: string[], key: 'deco' | 'music') => { const r = el('div', 'shoprow'); r.innerHTML = `<div class="nm"><b>${label}</b></div>`; opts.forEach((o, i) => { const b = el('button', 'btn' + (pick[key] === i ? ' active' : ''), o) as HTMLButtonElement; b.onclick = () => { pick[key] = i; r.querySelectorAll('button').forEach((x, j) => x.classList.toggle('active', j === i)); }; r.appendChild(b); }); body.appendChild(r); };
  row('Decorations', ['None', 'Bunting (200g)', 'Lanterns & bunting (500g)'], 'deco');
  row('Music', MUSIC, 'music');
  const foods = s.inv.filter((x) => x && (ITEMS[x.id].cat === 'food' || ITEMS[x.id].cat === 'crop'));
  const fr = el('div', 'shoprow'); fr.innerHTML = '<div class="nm"><b>Food</b><small>From your bag.</small></div>';
  for (const f of [...new Map(foods.map((x) => [x!.id, x!])).values()].slice(0, 6)) { const b = el('button', 'btn', itemName(f.id)) as HTMLButtonElement; b.onclick = () => { pick.dish = f.id; fr.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b)); }; fr.appendChild(b); }
  body.appendChild(fr);
  const go = el('button', 'btn', '🎂 Start the party!') as HTMLButtonElement;
  go.onclick = () => { g.ui.closePanel(); throwParty(g, n.def.id, pick); };
  body.appendChild(go);
  return true;
}
export function throwParty(g: Game, who: string, pick: { deco: number; dish: string | null; music: number }) {
  const s = g.s, p = L(g).party, def = NPC_BY_ID[who];
  const cost = [0, 200, 500][pick.deco]; s.gold = Math.max(0, s.gold - cost);
  let score = pick.deco * 20;
  if (pick.dish) { score += def.loves.includes(pick.dish) ? 40 : def.likes.includes(pick.dish) ? 25 : def.hates.includes(pick.dish) ? -20 : 10; g.removeItem(pick.dish, 1); }
  let h = 0; for (const ch of who) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  if (pick.music === h % MUSIC.length) score += 30; else score += 10;
  p.done = true; p.score = score;
  for (const id of partyGuests(s)) g.addPts(id, id === who ? 80 + score * 2 : 30 + score);
  s.tally.parties = (s.tally.parties || 0) + 1; g.fireworksT = 2; g.audio.sfx('solve');
  news(g, `${def.name} had a birthday party at the farm. ${score >= 70 ? 'Guests are calling it "the party of the year".' : 'A lovely time was had by all.'}`);
  g.ui.dialog(def.name, score >= 70 ? `[happy] This is the BEST birthday I've ever had. ${MUSIC[pick.music].includes('jig') ? 'And Desmond played!' : 'And the music was perfect!'} Thank you, {player}.` : score >= 40 ? '[happy] What a lovely party. Thank you for doing this, {player}.' : "[blush] You threw me a party! Nobody's done that in years. Thank you.", { portrait: '_', sub: 'Birthday party' });
}

// ======================= SCHOOL DAYS =======================
const SUBJECTS = ['Reading', 'Maths', 'Nature', 'Art'];
const GRADE = ['D', 'C', 'B', 'A', 'A*'];
function school(s: any, id: string) { const sc = (s.flags.school = s.flags.school || {}); return (sc[id] = sc[id] || { grades: [1, 1, 1, 1], help: [0, 0, 0, 0] }); }
export function schoolKids(s: any) { return (s.children || []).filter((c: any) => absDay(s) - c.born >= 28); }
/** After 6pm, help a school-age child with homework. Returns true if offered. */
export function homeworkTalk(g: Game, c: any, name: string): boolean {
  const s = g.s; if (absDay(s) - c.born < 28 || s.time < 1080 || s.flags['hw_' + c.id] === absDay(s)) return false;
  g.ui.dialog(name, "[happy] Can you help with my homework? Miss Hazel says we have to 'show our working'. I showed her my working. She said that's a sandwich.", { portrait: '_', sub: 'Homework', choices: [
    ...SUBJECTS.map((sub, i) => ({ label: `Help with ${sub}`, fn: () => { const sc = school(s, c.id); sc.help[i]++; s.flags['hw_' + c.id] = absDay(s); g.addPts(c.id, 25); g.ui.toast(`📚 You helped ${name} with ${sub}.`); } })),
    { label: 'Not tonight' },
  ] });
  return true;
}
export function reportCards(g: Game) {
  const s = g.s;
  for (const c of schoolKids(s)) {
    const sc = school(s, c.id);
    sc.grades = sc.grades.map((gr: number, i: number) => Math.max(0, Math.min(4, gr + (sc.help[i] > 0 ? 1 : 0) + (Math.random() < 0.3 ? 1 : 0) - (Math.random() < 0.2 ? 1 : 0))));
    const lines = SUBJECTS.map((sub, i) => `${sub}: ${GRADE[sc.grades[i]]}${sc.help[i] ? ' (helped at home!)' : ''}`).join('\n');
    sc.help = [0, 0, 0, 0];
    s.mail.push({ from: 'Hazel Finch', text: `REPORT CARD: ${c.name}\n${lines}\nComments: ${['A joy to teach. Asks excellent questions about worms.', 'Very creative. The volcano project was mostly glitter, but it was confident glitter.', 'Kind to everyone, including the class hamster, who is a menace.'][sc.grades.reduce((a: number, b: number) => a + b, 0) % 3]}\n— Hazel` });
  }
}
export function schoolEventTalk(g: Game, n: Npc): boolean {
  const s = g.s; if (n.def.id !== 'hazel') return false;
  const fair = s.season === 2 && s.day === 6 && s.time >= 540 && s.time < 900, play = s.season === 3 && s.day === 10 && s.time >= 1020 && s.time < 1260;
  if (!fair && !play) return false;
  const key = (fair ? 'sciencefair_' : 'schoolplay_') + s.year; if (s.flags[key]) { g.ui.dialog('Hazel', 'Thank you for coming! The children were so proud.', { portrait: '_' }); return true; }
  s.flags[key] = true;
  const kids = schoolKids(s);
  if (fair) {
    const best = kids.map((c: any) => ({ c, score: school(s, c.id).grades[2] + school(s, c.id).grades[1] + Math.random() * 2 })).sort((a: any, b: any) => b.score - a.score)[0];
    const win = best && best.score >= 4;
    if (win) { g.addItem('blue_ribbon', 1, true); s.gold += 500; }
    g.ui.dialog('Hazel', ['Welcome to the Science Fair! Wren built a "creature detector" (a colander with a bell on it). Milo brought Kevin the beetle. Kevin is the project.', best ? `${best.c.name}'s project: ${['how worms make compost', 'why the fountain fails on Tuesdays', 'a working model of the tides'][absDay(s) % 3]}. ${win ? 'FIRST PRIZE! A blue ribbon and 500g for the family!' : 'A lovely effort, highly commended.'}` : 'Maybe one day your own little one will enter!'], { portrait: '_' });
  } else {
    for (const c of kids) g.addPts(c.id, 100);
    for (const id of ['hazel', 'wren', 'milo', 'poppy']) if (s.rel[id]) g.addPts(id, 40);
    g.ui.dialog('Hazel', ["Tonight's play is 'The Goose Who Became Mayor'. Mayor Bramble has not been told.", kids.length ? `${kids[0].name} plays ${['the Goose', 'Founder Greeb', 'the Fountain (non-speaking)'][absDay(s) % 3]}. They forget one line, improvise brilliantly, and get a standing ovation.` : 'Wren is the Goose. She refuses to break character for the rest of the evening.', 'Bramble watches the whole thing with his mouth open. Then he laughs louder than anyone.'], { portrait: '_' });
  }
  return true;
}

// ======================= PEN PALS =======================
export const PALS = [
  { id: 'opal', name: 'Opal of Fernmouth', town: 'Fernmouth', seed: 'saffron_seed', likes: 'cheese' },
  { id: 'kip', name: 'Kip of Ashby-on-Sea', town: 'Ashby-on-Sea', seed: 'rice_seed', likes: 'maple_syrup' },
  { id: 'wyn', name: 'Wynifred of Little Crumbling', town: 'Little Crumbling', seed: 'rice_seed', likes: 'wine' },
];
export function penpalOffer(g: Game, n: Npc): boolean {
  const s = g.s; if (n.def.id !== 'tomas' || L(g).penpal || hearts(s.rel.tomas?.pts || 0) < 2 || s.rel.tomas.talked) return false;
  s.rel.tomas.talked = true;
  g.ui.dialog('Tomas', ["Fancy a pen pal? The train brings letters from towns all down the line. Folk write, you write back, parcels go both ways. Who'd you like to write to?"], { portrait: '_', choices: [
    ...PALS.map((p) => ({ label: `${p.name}`, fn: () => { L(g).penpal = { id: p.id, last: absDay(s), owed: false, letters: 0 }; s.mail.push({ from: p.name, text: `Dear {player},\nTomas says you farm in Driftwood Hollow! I live in ${p.town}. It's lovely, except for the seagulls, who are organised.\nWrite back? Post me something from your farm (hold it at your mailbox). I'll send something from here.\n— ${p.name.split(' ')[0]}` }); g.ui.toast(`✉️ You signed up to write to ${p.name}.`); } })),
    { label: 'Maybe later' },
  ] });
  return true;
}
/** Holding an item at the mailbox: post it to your pen pal. Returns true if handled. */
export function postToPal(g: Game): boolean {
  const s = g.s, pp = L(g).penpal, h = g.held();
  if (!pp || !h || ITEMS[h.id].cat === 'tool' || !(ITEMS[h.id].sell > 0)) return false;
  if (pp.sent === absDay(s)) { g.ui.toast('You already posted a parcel today.'); return true; }
  const pal = PALS.find((p) => p.id === pp.id)!;
  g.ui.dialog('', `Post one ${itemName(h.id)} to ${pal.name}?`, { choices: [{ label: 'Post it', fn: () => { g.removeItem(h.id, 1); pp.sent = absDay(s); pp.gift = h.id; pp.owed = true; g.audio.sfx('pickup'); g.ui.toast(`📮 Parcel on the train to ${pal.town}!`); } }, { label: 'Not now' }] });
  return true;
}
export function penpalMorning(g: Game, lines: string[]) {
  const s = g.s, pp = L(g).penpal; if (!pp || !pp.owed || absDay(s) - pp.sent < 2) return;
  const pal = PALS.find((p) => p.id === pp.id)!;
  pp.owed = false; pp.letters++;
  const loved = pp.gift === pal.likes;
  const gift: [string, number] = pp.letters === 3 ? ['saffron_rice', 1] : [pal.seed, loved ? 6 : 3];
  s.mail.push({ from: pal.name, text: `Dear {player},\nThank you for the ${itemName(pp.gift).toLowerCase()}! ${loved ? "It's my FAVOURITE. How did you know?" : 'Everyone at the post office wanted a look.'} ${['Here are some seeds we grow here. They should do well for you.', 'The seagulls staged a protest outside the bakery. They won.', "I'm sending my grandmother's recipe. It uses the seeds I sent!"][(pp.letters - 1) % 3]}\nWrite again soon!\n— ${pal.name.split(' ')[0]}`, gift });
  if (pp.letters === 3) learnRecipe(g, 'saffron_rice');
  lines.push(`✉️ A parcel from your pen pal in ${pal.town} came on the morning train.`);
}

// ======================= KINGDOM TRADE =======================
export function tradeTalk(g: Game, who: 'queen' | 'bramble'): boolean {
  const s = g.s, lf = L(g), step = lf.trade ?? -1;
  if (!s.flags.kingdomCrown) return false;
  if (who === 'queen') {
    if (step < 0) { lf.trade = 0; g.ui.dialog('Queen Marisol', ['Friend of the deep, the kingdom is curious about your world. Bread that does not dissolve! Honey! Cloth that is not seaweed!', 'Bring me one of each, Bread, any Honey and Cloth, and I will consider opening trade with your town.']); return true; }
    if (step === 0) {
      const honey = ['wild_honey', 'sunbell_honey', 'moonpetal_honey'].find((h) => g.has(h));
      if (!g.has('bread') || !honey || !g.has('cloth')) { g.ui.dialog('Queen Marisol', 'Bread, honey and cloth. The court is quite excited. Mostly about the honey.'); return true; }
      g.removeItem('bread'); g.removeItem(honey); g.removeItem('cloth'); lf.trade = 1; g.audio.sfx('solve');
      g.ui.dialog('Queen Marisol', ['*The court tastes the honey. Someone faints with joy.* Splendid. Tell your Mayor the kingdom wishes to trade. We will bring sea glass and kelp noodles to your Saturday market in the square.']);
      return true;
    }
    return false;
  }
  if (step === 1) {
    lf.trade = 2; g.addPts('bramble', 150); news(g, 'TRADE DEAL! Merfolk traders will set up at the Saturday market in the square. Mayor Bramble has written a 40-page welcome speech. In waterproof ink.');
    g.ui.dialog('Mayor Bramble', ["Merfolk? Trading? At OUR market? *dabs eyes* This is the proudest moment of my mayoralty. Possibly of my moustache.", 'Consider it done! They\'ll set up on the beach every Saturday. I shall prepare remarks. Waterproof remarks.']);
    return true;
  }
  return false;
}
export const tradeOpen = (s: any) => (s.life?.trade ?? -1) >= 2;

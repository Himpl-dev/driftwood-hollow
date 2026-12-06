// Town life, part 3: Briar the rival farmer, villagers whose lives change with your choices, Clem's café
// lunch rush, the weekly Hollow Herald newspaper, summer tourists and the guest house, and grown-up children
// who take over parts of the farm (or the whole farm, in a new-generation playthrough).
import type { Game } from './game';
import type { Npc } from './entities';
import { ITEMS, FRUIT_TREES, itemName, SEASONS, QUALITY_MULT } from '../data/items';
import { NPCS, NPC_BY_ID, NpcDef } from '../data/npcs';
import { COOKING } from '../data/recipes';
import { absDay, hearts, saveGame, SaveState } from './state';
import { canMake, make } from './seasonal';
import { projectDone } from './town';
import { el, esc } from './ui';
import { itemIconURL } from '../render/art';
import { tourReview } from './farm5';
import type { Look } from '../render/art';

const dow = (s: any) => (s.day - 1) % 7;
export function news(g: Game, text: string) { const f = g.s.flags; f.news = f.news || []; f.news.push(text); }

// ======================= BRIAR, THE RIVAL FARMER =======================
const r4 = (love: string, like: string, meh: string, hate: string) => ({ love, like, meh, hate });
export const BRIAR: NpcDef = {
  id: 'briar', name: 'Briar', title: 'Farmer across the river', romance: false,
  look: { skin: '#c8906a', hair: '#8a3a1a', style: 'braids', shirt: '#6a8a3a', pants: '#3a3a4a', hat: 'straw', eyes: '#3a5a2a' },
  schedule: [{ t: 360, at: 'town:briar' }, { t: 720, at: 'town:briar2' }, { t: 1020, at: 'town:briar' }],
  loves: ['pumpkin', 'goat_cheese', 'maple_syrup', 'county_rosette'], likes: ['wheat', 'corn', 'hay', 'coffee', 'bread'], hates: ['sock', 'mystery_pie', 'cabbage'],
  intro: "So YOU'RE the one who took over Dunmore's place. I'm Briar. I farm the plot across the river. Fair warning: I've won the Harvest Fair two years running, and I like winning.",
  lines: [
    ["My pumpkins are bigger than yours. I haven't seen yours. I just know.", 'Up at five, every day. You? ...Thought so.', "Don't let the Mayor talk you into the egg hunt. It's a trap. The eggs are a trap."],
    ["Your fields don't look half bad, I'll admit. Half.", "Heard you've got a Channel Spade. Ditches are cheating. I'm getting one."],
    ['Want to know a secret? I water my turnips twice. Nobody told me to. They just look thirsty.', "Losing to you isn't so bad. It makes me try harder."],
    ["You're the best neighbour I've had. Don't tell anyone I said that.", "Come round sometime. I'll show you my prize goat. She bites. Lovingly."],
  ],
  events: {
    2: "*Briar is kneeling by a wilted row of beans.* Blight. Third time this year. ...Don't look at me like that. Fine. Any tips? I'm asking ONE time.",
    4: "I used to farm with my gran, you know. She'd have liked you. She'd also have beaten you at the fair. Twice.",
    6: "*Briar hands you a battered seed tin.* Gran's best tomato seeds. I've been saving them for someone who'd grow them properly. Don't make it weird.",
  },
  react: r4("You're not getting rid of me THAT easily. ...Thanks. Really.", 'Hm. Useful. Thanks, neighbour.', 'Uh. Okay. Thanks?', "Is this a prank? It's a prank."),
};
if (!NPC_BY_ID.briar) { NPCS.push(BRIAR); NPC_BY_ID.briar = BRIAR; }
/** Briar enters the produce judging too. Returns Briar's score for the harvest fair. */
export function briarScore(s: any) { return 40 + Math.min(30, s.year * 6) + Math.floor(Math.random() * 25); }
export function rivalResult(g: Game, won: boolean) {
  const r = g.s.rival;
  if (won) { r.wins++; r.pts += 40; g.addPts('briar', 40); } else r.losses++;
  if (!r.friend && hearts(g.s.rel.briar?.pts || 0) >= 4) { r.friend = true; news(g, "Rivals no more? Briar and the new farmer were seen sharing a pot of tea. Briar denies everything."); }
}

// ======================= VILLAGER LIFE CHANGES =======================
export const LIFE: { id: string; name: string; desc: (s: any) => string; done: (s: any) => boolean }[] = [
  { id: 'hob', name: 'Old Hob takes up gardening', desc: () => 'After your flower gifts, Hob tends the square\'s flowerbeds every morning.', done: (s) => s.life.hob === 'garden' },
  { id: 'ellis', name: "Ellis's big decision", desc: (s) => (s.life.ellis === 'gallery' ? 'You told Ellis to open a gallery. It\'s in the Ellis house: talk to Ellis to browse.' : 'You told Ellis to paint just for joy. Ellis seems lighter for it.'), done: (s) => !!s.life.ellis },
  { id: 'fennick', name: 'Fennick settles down', desc: () => 'Fennick gave up the road and keeps a corner shop in the square, open every day.', done: (s) => s.life.fennick === 'settled' },
  { id: 'isolde', name: 'An engagement!', desc: (s) => (s.life.isolde === 'married' ? 'Isolde and Farley are married. You introduced them!' : 'Isolde and Farley are engaged. The wedding is soon.'), done: (s) => !!s.life.isolde && s.life.isolde !== 'hinted' },
  { id: 'wren', name: 'Wren looks up', desc: () => 'After seeing your star charts, Wren has swapped creature hunting for astronomy. (Mostly.)', done: (s) => s.life.wren === 'stars' },
];
export function onGift(g: Game, npc: string, id: string) {
  const s = g.s;
  if (npc === 'hob' && ['sunbell', 'moonpetal', 'twilight_bloom', 'flower_entry'].includes(id) && s.life.hob !== 'garden') {
    s.life.hobFlowers = (s.life.hobFlowers || 0) + 1;
    if (s.life.hobFlowers >= 3) { s.life.hob = 'garden'; news(g, 'Old Hob, retired miner, has taken up gardening! "Rocks never bloomed," he told this paper.'); g.ui.toast('🌻 Hob has taken up gardening, thanks to you!'); }
  }
}
export function onBuy(g: Game, shopId: string) {
  if (shopId === 'merchant') g.s.life.fennickBuys = (g.s.life.fennickBuys || 0) + 1;
}
/** Choice-driven conversations that change villagers' lives. Returns true if one played. */
export function lifeTalk(g: Game, n: Npc): boolean {
  const s = g.s, id = n.def.id, hh = hearts(s.rel[id]?.pts || 0), L = s.life;
  const pd = { portrait: '_', hearts: hh, sub: n.def.title };
  if (id === 'ellis' && !L.ellis && hh >= 5) {
    g.ui.dialog(n.def.name, ['[sad] {player}, can I ask you something? People keep saying I should SELL my paintings. Open a gallery.', 'But painting is the one thing I do just for me. What do you think?'], { ...pd, choices: [
      { label: 'Open the gallery. The town should see your work!', fn: () => { L.ellis = 'gallery'; news(g, "Ellis opens a gallery! Paintings, sculptures and \"a lighthouse I made from matchsticks\". Open 10am to 6pm."); g.addPts('ellis', 100); g.ui.dialog(n.def.name, "[happy] You're right. I'll hang them tomorrow! Come and browse whenever you like. Talk to me to see what's for sale.", pd); } },
      { label: 'Keep painting just for yourself.', fn: () => { L.ellis = 'private'; g.addPts('ellis', 100); g.ui.dialog(n.def.name, "[blush] ...Thank you. That's what I needed someone to say. I'll paint you something. Just for you.", { ...pd, onClose: () => g.addItem('painting', 1) }); } },
    ] });
    return true;
  }
  if (id === 'fennick' && L.fennick !== 'settled' && (L.fennickBuys || 0) >= 10) {
    g.ui.dialog(n.def.name, ["{player}! My best customer. Can I tell you something? My cart's wheels are tired. My feet are tired. Even my moustache is tired.", 'Driftwood Hollow feels like home. Do you think I should... stay?'], { ...pd, choices: [
      { label: 'Stay! Open a shop in the square.', fn: () => { L.fennick = 'settled'; news(g, 'Travelling merchant Fennick has stopped travelling. Find his corner shop in the square every day, 9am to 5pm.'); g.addPts('fennick', 150); g.ui.dialog(n.def.name, "[happy] Then it's settled! A corner shop in the square, open every day. No more Fridays-only!", pd); } },
      { label: 'The road needs you, Fennick.', fn: () => { L.fennick = 'road'; L.fennickBuys = -999; g.ui.dialog(n.def.name, "Ha! You're right. Somewhere, a village is desperate for a slightly cursed teapot. Fridays, as ever!", pd); } },
    ] });
    return true;
  }
  if (id === 'isolde' && !L.isolde && hh >= 4 && hearts(s.rel.farley?.pts || 0) >= 4) {
    g.ui.dialog(n.def.name, ["The lighthouse is lovely, but it's quiet up there. Some nights I talk to the gulls. They don't talk back. Rude."], { ...pd, choices: [
      { label: 'Farley was asking about you, you know.', fn: () => { L.isolde = 'hinted'; L.isoldeDay = absDay(s); g.ui.dialog(n.def.name, '[blush] F-Farley? From the ranch? With the... arms? ...Was he really?', pd); } },
      { label: 'Gulls are good listeners.', fn: () => { L.isolde = 'none'; g.ui.dialog(n.def.name, "They are! Excellent listeners. Terrible at advice.", pd); } },
    ] });
    return true;
  }
  if (id === 'ellis' && L.ellis === 'gallery' && s.time >= 600 && s.time < 1080 && !s.rel.ellis.talked) {
    s.rel.ellis.talked = true; g.addPts('ellis', 20);
    g.ui.dialog(n.def.name, 'Welcome to the gallery! Everything is for sale except my dignity.', { ...pd, choices: [{ label: 'Browse the gallery', fn: () => { g.ui.shopTab = 'buy'; g.ui.openShop('gallery'); } }, { label: 'Just saying hi' }] });
    return true;
  }
  if (id === 'fennick' && L.fennick === 'settled' && !s.rel.fennick.talked) {
    s.rel.fennick.talked = true; g.addPts('fennick', 20);
    g.ui.dialog(n.def.name, 'Welcome to the corner shop! Same rare goods, every day of the week.', { ...pd, choices: [{ label: 'Browse', fn: () => { g.ui.shopTab = 'buy'; g.ui.openShop('fennick'); } }, { label: 'Just saying hi' }] });
    return true;
  }
  return false;
}
/** A villager's extra line about their changed life. */
export function lifeLine(g: Game, id: string): string | null {
  const L = g.s.life; if (Math.random() > 0.5) return null;
  if (id === 'hob' && L.hob === 'garden') return "Look at these marigolds. Forty years underground, and THIS is what I was missing. Flowers, {player}. Flowers.";
  if (id === 'ellis' && L.ellis === 'private') return 'I painted the sunrise this morning. Nobody will ever see it. It was perfect.';
  if ((id === 'isolde' || id === 'farley') && L.isolde === 'engaged') return id === 'isolde' ? "[blush] We're getting married! I've asked the gulls to be bridesmaids." : "[blush] Never thought I'd marry. She laughs at my cow jokes. ALL of them.";
  if ((id === 'isolde' || id === 'farley') && L.isolde === 'married') return id === 'isolde' ? '[happy] Farley brings me fresh milk every morning. Up ALL those stairs.' : "Married life suits me. The cows approve too.";
  if (id === 'wren' && L.wren === 'stars') return "Did you know Lumiwings sleep in the Lantern constellation in the daytime? I made that up. But it's PROBABLY true.";
  return null;
}
/** Lives that move on with time. */
export function lifeMorning(g: Game, lines: string[]) {
  const s = g.s, L = s.life;
  if (L.isolde === 'hinted' && absDay(s) - L.isoldeDay >= 7) { L.isolde = 'engaged'; L.isoldeDay = absDay(s); lines.push('💍 Big news: Isolde and Farley are engaged! The whole town says it was your doing.'); news(g, 'ENGAGED! Lighthouse keeper Isolde and rancher Farley will marry. "A little bird told me," Isolde says, looking at our farmer.'); g.addPts('isolde', 200); g.addPts('farley', 200); }
  if (false && L.isolde === 'engaged') { // weddings are now organised in town5
    L.isolde = 'married'; lines.push('💒 Isolde and Farley were married at the lighthouse at dawn. You got a slice of cake by post.'); s.mail.push({ from: 'Isolde & Farley', text: 'Dear {player},\nWe did it! Thank you for nudging us. Cake enclosed (slightly squashed by the gulls).\n— Isolde & Farley', gift: ['berry_tart', 2] }); }
}
export function lifeSchedule(g: Game, id: string): string | null {
  const s = g.s, L = s.life, t = s.time;
  if (id === 'fennick' && L.fennick === 'settled') return t >= 540 && t < 1020 ? 'town:fennick' : 'away';
  if (id === 'hob' && L.hob === 'garden' && t >= 420 && t < 660) return 'town:hobgarden';
  return null;
}
export function openTownLife(g: Game) {
  const s = g.s;
  const body = g.ui.openPanel('life', '🏘️ Town Life');
  body.appendChild(el('div', 'note', 'Driftwood Hollow changes because of you. Here is what you have set in motion.'));
  for (const l of LIFE) body.appendChild(el('div', 'note', `${l.done(s) ? '✅' : '⬜'} <b>${esc(l.name)}</b><br><small>${l.done(s) ? esc(l.desc(s)) : 'Not yet. Keep getting to know everyone...'}</small>`));
  const r = s.rival;
  body.appendChild(el('div', 'note', `🌾 <b>Briar, your rival</b>: ${r.friend ? 'now a friend!' : 'still a rival'}<br><small>Contests: you won ${r.wins}, Briar won ${r.losses}. ${hearts(s.rel.briar?.pts || 0)} hearts.</small>`));
}

// ======================= CAFÉ LUNCH RUSH =======================
interface Order { who: string; dish: string; patience: number; left: number; done: boolean; }
const CAFE_SIMPLE = ['coffee', 'bread', 'salad', 'fried_egg', 'baked_potato'];
const DINERS = ['A hiker', 'Mayor Bramble', 'A tired fisher', 'Two tourists', 'Wren (with coins)', 'A painter', 'Hob', 'A man in a very big hat'];
let rush: { orders: Order[]; timer: number; earned: number } | null = null;
export function cafeTalk(g: Game, n: Npc): boolean {
  const s = g.s;
  if (n.def.id !== 'clem' || g.map.id !== 'cafe' || s.time < 660 || s.time >= 840 || s.flags.rushDay === absDay(s) || !s.rel.clem.met) return false;
  g.ui.dialog('Clem', "Oh thank goodness, {player}! It's the lunch rush and my sous-chef is a cat. Could you take some orders? Cook them from your recipes and serve them before folk get grumpy.", {
    portrait: '_', choices: [{ label: 'Help with the lunch rush', fn: () => startRush(g) }, { label: 'Just a coffee, thanks', fn: () => { g.ui.shopTab = 'buy'; g.ui.openShop('cafe'); } }, { label: 'Not now' }],
  });
  return true;
}
export function rushOrders(g: Game, k = 4): Order[] {
  const s = g.s;
  const known = COOKING.filter((r) => s.recipes.includes(r.id)).map((r) => r.out);
  const pool = [...new Set([...known, ...CAFE_SIMPLE.filter((d) => ITEMS[d])])];
  return Array.from({ length: k }, (_, i) => { const p = 35 + Math.floor(Math.random() * 30); return { who: DINERS[(absDay(s) + i * 3) % DINERS.length], dish: pool[Math.floor(Math.random() * pool.length)], patience: p, left: p, done: false }; });
}
export function startRush(g: Game) {
  const s = g.s; s.flags.rushDay = absDay(s);
  rush = { orders: rushOrders(g, 4 + Math.min(2, Math.floor((s.tally.rushes || 0) / 3))), timer: 0, earned: 0 };
  renderRush(g);
  rush.timer = window.setInterval(() => {
    if (!rush) return;
    if (g.ui.panelKind !== 'rush') { endRush(g); return; }
    for (const o of rush.orders) if (!o.done && o.left > 0) o.left = Math.max(0, o.left - 0.5);
    if (rush.orders.every((o) => o.done || o.left <= 0)) { endRush(g); return; }
    renderRush(g);
  }, 500);
}
/** Cook (if needed) and serve one order. Exposed for tests. */
export function serve(g: Game, i: number): boolean {
  if (!rush) return false;
  const o = rush.orders[i]; if (!o || o.done || o.left <= 0) return false;
  if (!g.has(o.dish)) {
    const r = COOKING.find((x) => x.out === o.dish && g.s.recipes.includes(x.id));
    if (!r || !canMake(g, r)) return false;
    make(g, r, 'cook');
  }
  g.removeItem(o.dish, 1); o.done = true;
  const base = Math.max(40, Math.round((ITEMS[o.dish].sell || 50) * 1.5)), tip = Math.round(base * (o.left / o.patience) * 0.6);
  g.s.gold += base + tip; g.s.stats.earned += base + tip; rush.earned += base + tip; g.audio.sfx('coin');
  return true;
}
function renderRush(g: Game) {
  if (!rush) return;
  const body = g.ui.panelKind === 'rush' ? (g.ui.panelEl.querySelector('.body') as HTMLElement) : g.ui.openPanel('rush', '☕ Lunch Rush at the Kettle & Crumb');
  body.innerHTML = '';
  body.appendChild(el('div', '', `<small>Serve each order before the bar runs out. If you don't have the dish, you can cook it on the spot from a recipe you know. Faster service = bigger tips. Earned so far: <b>${rush.earned}g</b></small>`));
  rush.orders.forEach((o, i) => {
    const row = el('div', 'shoprow');
    const pct = Math.round((o.left / o.patience) * 100);
    const r = COOKING.find((x) => x.out === o.dish && g.s.recipes.includes(x.id));
    const can = g.has(o.dish) || (!!r && canMake(g, r));
    row.innerHTML = `<img class="icon" src="${itemIconURL(o.dish)}" alt=""><div class="nm">${esc(o.who)} wants <b>${esc(itemName(o.dish))}</b><small>${o.done ? 'Served ✓' : o.left <= 0 ? 'Left in a huff 😤' : g.has(o.dish) ? 'You have one' : r ? 'Cook it from your recipe' : "You don't know this recipe (buy one from Clem's counter?)"}</small></div><span class="pbar" style="width:80px" role="progressbar" aria-label="patience" aria-valuenow="${pct}"><span style="width:${pct}%;background:${pct > 50 ? '#5ac04a' : pct > 20 ? '#e0b040' : '#e05a5a'}"></span></span>`;
    const b = el('button', 'btn', o.done ? '✓' : 'Serve') as HTMLButtonElement; b.disabled = o.done || o.left <= 0 || !can;
    b.onclick = () => { if (serve(g, i)) renderRush(g); };
    row.appendChild(b); body.appendChild(row);
  });
}
export function endRush(g: Game) {
  if (!rush) return;
  clearInterval(rush.timer);
  const served = rush.orders.filter((o) => o.done).length, n = rush.orders.length, earned = rush.earned;
  rush = null;
  if (g.ui.panelKind === 'rush') g.ui.closePanel();
  g.s.tally.rushes = (g.s.tally.rushes || 0) + 1; g.s.tally.served = (g.s.tally.served || 0) + served;
  g.addPts('clem', 30 + served * 15);
  g.ui.dialog('Clem', served === n ? `[happy] Every single order, served! You're a natural. That's ${earned}g in pay and tips, and you've earned a free scone for life. (Not legally binding.)` : `Phew! ${served} of ${n} orders out. ${earned}g for your trouble. Same time tomorrow?`, { portrait: '_' });
}

// ======================= THE HOLLOW HERALD =======================
const GOSSIP_NEWS: Record<string, string> = { married: 'Wedding bells! Our farmer tied the knot this season.', baby: 'A new baby on the farm! Congratulations all round.', islands: 'Our farmer has been sailing to the outer isles. Silas says "ARR".', legend: 'A LEGENDARY fish was landed this week!', serpent: 'Sea serpent sighted! It is apparently "friendly". Silas faints.', museum: 'The museum collection is complete!', fainted: 'Reminder from Dr. Juniper: sleep is free. Fainting is not.', fairwin: 'Best in Show at the County Fair went to a local farmer!', rep2: 'Visitors are coming from all over to see a certain farm.', rep3: 'A certain farm is now FAMOUS. Mayor Bramble wants a statue.', kingdom: 'Merfolk?! Our farmer claims to have visited an underwater kingdom.', sky: 'A balloon was spotted drifting above the clouds this week.', lumiwing: 'Strange lights over the farm at night. Wren: "TOLD YOU."' };
export function weeklyHerald(g: Game, lines: string[]) {
  const s = g.s, f = s.flags;
  const snap = f.heraldSnap || { earned: 0, fish: 0, shipped: 0, stars: 0, dives: 0, served: 0, rescues: 0 };
  const now = { earned: s.stats.earned, fish: s.stats.fish, shipped: s.stats.shipped, stars: s.stats.stars, dives: s.stats.dives, served: s.tally.served || 0, rescues: s.logbook.length };
  f.heraldSnap = now;
  const d = Object.fromEntries(Object.entries(now).map(([k, v]) => [k, v - (snap[k] || 0)])) as Record<string, number>;
  const week = Math.floor((absDay(s) - 1) / 7);
  const gossip = (s.gossip || []).filter((x: any) => absDay(s) - x.day <= 7).map((x: any) => GOSSIP_NEWS[x.key]).filter(Boolean);
  const stories: string[] = [...(f.news || []), ...gossip];
  f.news = [];
  const head = stories[0] || (d.earned > 5000 ? `${s.farm} has a record week: ${d.earned.toLocaleString()}g earned!` : d.fish > 20 ? `Fish beware: ${d.fish} caught this week by one farmer!` : ['Town remains lovely, says town.', 'Goose sighting unconfirmed.', 'Mayor\'s moustache: still magnificent.'][week % 3]);
  const recent = s.reviews.filter((r) => absDay(s) - r.day <= 7).slice(-2);
  const html = `<div class="herald"><h3>📰 THE HOLLOW HERALD</h3><small>${SEASONS[s.season]}, week ${Math.floor((s.day - 1) / 7) + 1}, Year ${s.year} · Editor: Tomas · 1g (honesty box)</small>
<h4>${esc(head)}</h4>
${stories.slice(1).map((t) => `<p>• ${esc(t)}</p>`).join('')}
<p><b>Farm report.</b> ${esc(s.farm)} shipped ${d.shipped} item${d.shipped === 1 ? '' : 's'} and earned ${d.earned.toLocaleString()}g this week. ${d.fish ? `${d.fish} fish caught. ` : ''}${d.stars ? `${d.stars} shooting star${d.stars > 1 ? 's' : ''} collected. ` : ''}${d.served ? `${d.served} lunches served at the Kettle & Crumb. ` : ''}${d.rescues ? `${d.rescues} boat${d.rescues > 1 ? 's' : ''} guided home by the lighthouse! ` : ''}Reputation: ${['unknown', 'known locally', 'talk of the county', 'famous'][s.rep.tier]}.</p>
<p><b>Rivalry corner.</b> Briar vs. our farmer, contests won: ${s.rival.losses}–${s.rival.wins}. ${s.rival.friend ? 'Rumour says they are friends now.' : 'Briar says "No comment. Also I\'m winning."'}</p>
${recent.length ? `<p><b>Guest house reviews.</b> ${recent.map((r) => `${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)} "${esc(r.text)}" (${esc(r.name)})`).join(' ')}</p>` : ''}
<p><b>Weather.</b> Tomorrow: ${s.tomorrow === 'sun' ? 'sunshine' : s.tomorrow}. ${s.season === 3 ? 'Wrap up warm.' : 'Hats recommended. Geese not.'}</p></div>`;
  s.herald.push({ week, title: head, html }); if (s.herald.length > 20) s.herald.shift();
  lines.push(`📰 The Hollow Herald is out: "${head}" (Menu → Newspaper)`);
}
export function openHerald(g: Game, idx = g.s.herald.length - 1) {
  const s = g.s;
  const body = g.ui.openPanel('herald', '📰 The Hollow Herald');
  if (!s.herald.length) { body.appendChild(el('div', 'note', 'No issues yet. Tomas prints a new one every Monday morning.')); return; }
  const it = s.herald[idx];
  body.appendChild(el('div', 'note', it.html));
  const nav = el('div'); nav.style.cssText = 'display:flex;gap:6px';
  const prev = el('button', 'btn', '◀ Older') as HTMLButtonElement; prev.disabled = idx <= 0; prev.onclick = () => openHerald(g, idx - 1);
  const next = el('button', 'btn', 'Newer ▶') as HTMLButtonElement; next.disabled = idx >= s.herald.length - 1; next.onclick = () => openHerald(g, idx + 1);
  nav.append(prev, next); body.appendChild(nav);
}

// ======================= TOURISTS & THE GUEST HOUSE =======================
export interface Tourist { name: string; look: Look; x: number; y: number; tx: number; ty: number; wait: number; dir: number; frame: number; anim: number; bought: boolean; case: string; }
const T_NAMES = ['Gwendolyn', 'Bartholomew', 'Priya', 'Otto', 'Fenella', 'Marcus', 'Ines', 'Rufus', 'Yuki', 'Delphine', 'Arlo', 'Beatrix'];
const T_LINES = ['We came all the way from Grimsby for the fresh air. It is VERY fresh.', 'Is it true there\'s a sea serpent? My husband says no. My husband is wrong about everything.', 'Your town is adorable. I want to put it in my pocket.', 'I\'m on a walking holiday. My feet are on a sitting holiday.', 'Where do you buy the local produce? We heard about a famous farm...', 'I took 400 photos of the fountain. It\'s Tuesday, so it wasn\'t working, but still.'];
export const touristSeason = (s: any) => s.season === 1 || ((s.rep?.tier || 0) >= 2 && s.season !== 3);
export function spawnTourists(g: Game) {
  g.tourists = [];
  const s = g.s, m = g.map;
  if (!touristSeason(s) || !['beach', 'town'].includes(m.id) || s.time < 540 || s.time > 1140) return;
  const n = (m.id === 'beach' ? 3 : 2) + (projectDone(s, 'guesthouse') ? 2 : 0);
  for (let i = 0, tries = 0; i < n && tries < 200; tries++) {
    const x = 10 + Math.floor(Math.random() * (m.w - 20)), y = 8 + Math.floor(Math.random() * (m.h - 16));
    if (!m.free(x, y)) continue;
    const k = (absDay(s) * 7 + i * 13 + m.id.length) % T_NAMES.length;
    const look: Look = { skin: ['#f0c8a0', '#c8906a', '#8a5a3a', '#f8dcc0'][k % 4], hair: ['#2a1a10', '#d0b060', '#8a3a1a', '#c8c8c8'][k % 4], style: ['short', 'long', 'bun', 'curly'][k % 4] as any, shirt: ['#e86a8a', '#5ab0e0', '#f0d040', '#ffffff'][(k + 1) % 4], pants: ['#3a4a6a', '#e8d8b0', '#4a3a2a'][k % 3], hat: k % 3 === 0 ? 'straw' : undefined };
    g.tourists.push({ name: T_NAMES[k], look, x: x * 16 + 8, y: y * 16 + 14, tx: x, ty: y, wait: 1 + Math.random() * 3, dir: 0, frame: 0, anim: 0, bought: false, case: ['#c04a3a', '#3a6aaa', '#5aa040'][i % 3] });
    i++;
  }
}
export function updateTourists(g: Game, dt: number) {
  for (const t of g.tourists) {
    const gx = t.tx * 16 + 8, gy = t.ty * 16 + 14, dx = gx - t.x, dy = gy - t.y, d = Math.hypot(dx, dy);
    if (d > 1) { t.x += (dx / d) * 22 * dt; t.y += (dy / d) * 22 * dt; t.anim += dt * 6; t.frame = Math.floor(t.anim) % 4; t.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; continue; }
    t.frame = 0; t.wait -= dt;
    if (t.wait <= 0) { t.wait = 2 + Math.random() * 5; const [a, b] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Math.random() * 4)]; if (g.map.free(t.tx + a, t.ty + b)) { t.tx += a; t.ty += b; } }
  }
}
/** Talking to a tourist: they buy what you're holding (if it's local produce), or chat. */
export function touristTalk(g: Game): boolean {
  const tt = g.target!; const p = { x: tt.x * 16 + 8, y: tt.y * 16 + 8 };
  const t = g.tourists.find((x) => Math.hypot(x.x - p.x, x.y - 6 - p.y) < 16 || Math.hypot(x.x - g.player.x, x.y - g.player.y) < 18);
  if (!t) return false;
  const h = g.held(), s = g.s;
  if (h && !t.bought && ['crop', 'animal', 'food', 'fish', 'forage'].includes(ITEMS[h.id].cat) && ITEMS[h.id].sell > 0) {
    const price = Math.round(ITEMS[h.id].sell * QUALITY_MULT[h.q || 0] * 1.3);
    t.bought = true; g.removeItem(h.id, 1); s.gold += price; s.stats.earned += price; s.tally.touristSales = (s.tally.touristSales || 0) + 1; g.audio.sfx('coin');
    g.ui.dialog(t.name, `Ooh, is this from the famous farm? I'll take it! Here's ${price}g. ...Can I get a photo with you? No? Fine. I'll photograph the ${itemName(h.id).toLowerCase()}.`, { sub: 'Tourist' });
    return true;
  }
  g.ui.dialog(t.name, T_LINES[(t.name.length + s.day) % T_LINES.length] + (t.bought ? '' : ' (Hold some local produce and talk to me. I might buy it!)'), { sub: 'Tourist' });
  return true;
}
/** Each night the guest house earns from its guests, and some of them leave a review. */
export function guestHouseNight(g: Game, lines: string[]) {
  const s = g.s;
  if (!projectDone(s, 'guesthouse') || s.season === 3) return;
  const guests = touristSeason(s) ? 2 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 2);
  if (!guests) return;
  const tour = tourReview(g);
  const pay = Math.round(guests * (60 + s.rep.tier * 15) * tour.mult);
  s.gold += pay; s.stats.earned += pay;
  lines.push(`🏨 ${guests} guest${guests > 1 ? 's' : ''} stayed at the guest house: +${pay}g.`);
  if (Math.random() < 0.5) {
    const stars = Math.max(1, Math.min(5, Math.round(2 + s.rep.score / 30 + (Math.random() - 0.4))));
    const texts = ['Charming! The fountain was broken but the farmer waved at me.', 'Saw a goose. Was told not to make eye contact. Made eye contact. Would recommend anyway.', 'Best turnips of my LIFE.', 'Quiet, cosy, slightly haunted by a cat. 10/10.', 'The farm visit was the highlight. Those crops!', 'Bed was lumpy. Village was perfect.'];
    const r = { name: T_NAMES[Math.floor(Math.random() * T_NAMES.length)], stars: tour.text ? Math.min(5, stars + 1) : stars, text: tour.text && Math.random() < 0.7 ? tour.text : texts[Math.floor(Math.random() * texts.length)], day: absDay(s) };
    s.reviews.push(r); if (s.reviews.length > 40) s.reviews.shift();
  }
}
export function openReviews(g: Game) {
  const s = g.s;
  const body = g.ui.openPanel('reviews', '🏨 Guest House Reviews');
  if (!projectDone(s, 'guesthouse')) { body.appendChild(el('div', 'note', 'There is no guest house yet. Fund one on the Town Projects board in the square.')); return; }
  const avg = s.reviews.length ? s.reviews.reduce((a, r) => a + r.stars, 0) / s.reviews.length : 0;
  body.appendChild(el('div', 'note', `Average: <b>${avg.toFixed(1)} ★</b> from ${s.reviews.length} review${s.reviews.length === 1 ? '' : 's'}. Better farm reputation means happier guests.`));
  for (const r of [...s.reviews].reverse().slice(0, 15)) body.appendChild(el('div', 'note', `${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)} <b>${esc(r.name)}</b><br><small>"${esc(r.text)}"</small>`));
}

// ======================= GROWN-UP CHILDREN & NEW GENERATIONS =======================
export const GROWN_AGE = 112;
export const isGrown = (s: any, c: any) => absDay(s) - c.born >= GROWN_AGE;
const ROLES: Record<string, string> = { fields: 'Look after the fields (water crops each morning)', animals: 'Look after the animals (feed and pet them)', orchard: 'Run the orchard (pick ripe fruit and ship it)' };
export function grownTalk(g: Game, c: any, name: string): boolean {
  const s = g.s; if (!isGrown(s, c)) return false;
  s.flags.childRole = s.flags.childRole || {};
  const role = s.flags.childRole[c.id];
  g.ui.dialog(name, [role ? `[happy] Morning! The ${role === 'fields' ? 'fields are' : role === 'animals' ? 'animals are' : 'orchard is'} looking great, if I say so myself.` : "[happy] I'm all grown up now, can you believe it? I want to help run the farm properly. What should I take on?"], {
    portrait: '_', sub: 'Your grown-up child', choices: [
      ...Object.entries(ROLES).map(([k, v]) => ({ label: (role === k ? '✓ ' : '') + v, fn: () => { s.flags.childRole[c.id] = k; g.ui.toast(`${name} will ${v.toLowerCase().replace(/\(.*\)/, '').trim()}.`); } })),
      { label: '🌱 Pass the whole farm on to me... I mean, to you (new generation)', fn: () => confirmGeneration(g, c, name) },
      { label: 'Just chatting' },
    ],
  });
  return true;
}
export function childrenWork(g: Game, lines: string[]) {
  const s = g.s, roles = s.flags.childRole || {}; if (!Object.keys(roles).length) return;
  const farm = g.world.get('farm');
  for (const c of s.children) {
    const r = roles[c.id]; if (!r || !isGrown(s, c)) continue;
    if (r === 'fields') { let k = 0; for (const o of farm.objs) if (o.kind === 'crop' && !o.data.dead && k < 30) { farm.watered.add(farm.i(o.x, o.y)); k++; } if (k) lines.push(`🧑‍🌾 ${c.name} watered ${k} crops.`); }
    if (r === 'animals') { let k = 0; const hay = g.count('hay'); for (const a of s.animals) if (!a.fed && k < hay) { a.fed = true; k++; } if (k) g.removeItem('hay', k); for (const a of s.animals) a.pet = true; if (s.animals.length) lines.push(`🧑‍🌾 ${c.name} petted every animal${k ? ` and fed ${k} with your hay` : ''}.`); }
    if (r === 'orchard') { let k = 0; for (const o of farm.objs) if (o.kind === 'fruittree' && (o.data.fruit || 0) > 0) { const id = FRUIT_TREES[o.data.type].fruit; const ex = s.bin.find((b) => b.id === id && !b.q); if (ex) ex.n += o.data.fruit; else s.bin.push({ id, n: o.data.fruit }); k += o.data.fruit; o.data.fruit = 0; } if (k) lines.push(`🧑‍🌾 ${c.name} picked ${k} fruit and put it in the shipping bin.`); }
  }
}
function confirmGeneration(g: Game, c: any, name: string) {
  g.ui.dialog('', `Hand ${g.s.farm} to ${name}? You'll play on as ${name}: the farm, house, animals, tools and half the gold carry over, and you (with your partner, if you have one) retire to a cottage by the sea. The game saves and restarts the day.`, {
    choices: [{ label: `Yes, it's ${name}'s turn`, fn: () => { const ns = newGeneration(g.s, c.id); saveGame(ns); location.reload(); } }, { label: 'Not yet' }],
  });
}
/** Build the next generation's save from the current one. Pure, so it can be tested. */
export function newGeneration(old: SaveState, childId: string): SaveState {
  const s: SaveState = JSON.parse(JSON.stringify(old));
  const c = s.children.find((x: any) => x.id === childId); if (!c) return s;
  const parent = s.name, partner = s.spouse ? NPC_BY_ID[s.spouse]?.name : null;
  s.name = c.name; s.look = { ...c.look, kid: false };
  s.gen = (s.gen || 1) + 1;
  s.children = s.children.filter((x: any) => x.id !== childId);
  for (const id of Object.keys(s.rel)) if (id.startsWith('child_')) delete s.rel[id];
  s.children.forEach((x: any, i: number) => { const old = x.id; x.id = `child_${i}`; if (s.flags.childRole?.[old]) { s.flags.childRole[x.id] = s.flags.childRole[old]; } });
  if (s.flags.childRole) delete s.flags.childRole[childId];
  if (s.spouse && s.rel[s.spouse]) { s.rel[s.spouse].married = false; s.rel[s.spouse].dating = false; }
  s.spouse = null; s.weddingDay = null; s.weddingDate = null; s.weddingAbs = null; s.flags.babyDue = null; s.flags.askChild = false;
  for (const id of Object.keys(s.rel)) { const r = s.rel[id]; r.pts = Math.floor(r.pts * 0.5); r.events = []; r.dating = false; r.married = false; }
  s.gold = Math.floor(s.gold / 2); s.energy = s.maxEnergy; s.hp = s.maxHp; s.time = 360; s.map = 'house'; s.x = -1; s.y = -1;
  s.mail.push({ from: parent, text: `My dear ${c.name},\n${s.farm} is yours now. Grandpa Dunmore gave it to me, and I give it to you. Water the crops, talk to everyone, and never make eye contact with a goose.\n${partner ? `${partner} and I` : 'I'} will be in the cottage by the sea, drinking tea and pretending not to check on you.\nWith all my love,\n${parent}`, gift: ['pancakes', 3] });
  s.flags.genIntro = true;
  return s;
}
void dow;

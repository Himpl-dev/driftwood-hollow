// Town life, part 2: community projects, the Saturday market stall, letters in the mailbox,
// your children's hobbies and adventures, and the autumn mayoral election.
import type { Game } from './game';
import { ITEMS, itemName, QUALITY_NAME, QUALITY_COL, SEASONS } from '../data/items';
import { NPCS, NPC_BY_ID } from '../data/npcs';
import { BIRTHDAYS } from '../data/calendar';
import { hearts, absDay } from './state';
import { itemIconURL } from '../render/art';
import { el, esc } from './ui';
import * as ST from './stories';
import { playerElection, standOption } from './town5';

const dow = (g: Game) => (g.s.day - 1) % 7;

// ======================= TOWN PROJECTS =======================
export interface Project { id: string; name: string; icon: string; gold: number; needs: [string, number][]; desc: string; }
export const PROJECTS: Project[] = [
  { id: 'pier', name: 'Rebuild the Old Pier', icon: '⚓', gold: 5000, needs: [['wood', 300], ['iron', 20], ['coal', 10]], desc: 'A long fishing pier on the west beach. Deeper water means rarer fish (and the odd treasure map). Goldie fishes there at weekends.' },
  { id: 'library', name: 'Open a Library', icon: '📚', gold: 8000, needs: [['hardwood', 80], ['stone', 150], ['cloth', 3]], desc: 'Turn the empty cottage south of the square into a library full of local lore. Hazel runs story hour on Saturdays.' },
  { id: 'guesthouse', name: 'Build a Guest House', icon: '🏨', gold: 6000, needs: [['wood', 200], ['hardwood', 40], ['cloth', 2]], desc: 'A cosy guest house by the square. Tourists stay overnight (paying you a share), visit your farm and leave reviews in the Herald.' },
  { id: 'bandstand', name: 'Restore the Bandstand', icon: '🎺', gold: 4000, needs: [['wood', 150], ['copper', 30], ['gold', 5]], desc: 'A bandstand in the square. Desmond plays every Sunday evening and the town turns out to listen.' },
];
/** A project is finished (and built into the map) once its completion day has arrived. */
export function projectDone(s: any, id: string) { const d = s.town?.done?.[id]; return d !== undefined && absDay(s) >= d; }
function projectFunded(s: any, p: Project) {
  const gv = s.town.given[p.id] || {};
  return (gv.gold || 0) >= p.gold && p.needs.every(([id, n]) => (gv[id] || 0) >= n);
}
function completeProject(g: Game, p: Project, free = false) {
  const s = g.s;
  s.town.done[p.id] = absDay(s) + (free ? 1 : 2);
  g.ui.toast(`${p.icon} ${p.name}: ${free ? 'the new mayor has ordered it built!' : 'fully funded! Bertram starts work. Ready in 2 days.'}`);
  g.audio.sfx('solve'); g.addGossip('project_' + p.id);
}
export function openProjects(g: Game) {
  const s = g.s, ui = g.ui;
  const body = ui.openPanel('projects', '🏗️ Town Projects');
  body.appendChild(el('div', 'note', 'The whole town chips in to build these. Donate materials and coin, and Bertram does the rest. Each one changes Driftwood Hollow for good.'));
  for (const p of PROJECTS) {
    const gv = (s.town.given[p.id] = s.town.given[p.id] || {});
    const done = s.town.done[p.id] !== undefined;
    const row = el('div', 'note');
    const bar = (have: number, need: number) => `<span class="pbar"><span style="width:${Math.min(100, (have / need) * 100)}%"></span></span>`;
    row.innerHTML = `<b>${p.icon} ${esc(p.name)}</b> ${done ? (projectDone(s, p.id) ? '<span class="tag">Built ✓</span>' : '<span class="tag">Under construction</span>') : ''}<br><small>${esc(p.desc)}</small>
      ${done ? '' : `<div class="pneeds">${p.needs.map(([id, n]) => `<div><img src="${itemIconURL(id)}"> ${esc(itemName(id))} ${Math.min(n, gv[id] || 0)}/${n} ${bar(gv[id] || 0, n)} <small>(you have ${g.count(id)})</small></div>`).join('')}<div>💰 Coin ${Math.min(p.gold, gv.gold || 0).toLocaleString()}/${p.gold.toLocaleString()}g ${bar(gv.gold || 0, p.gold)}</div></div>`}`;
    if (!done) {
      const b1 = el('button', 'btn', 'Donate materials') as HTMLButtonElement;
      b1.onclick = () => {
        let any = 0;
        for (const [id, n] of p.needs) { const k = Math.min(g.count(id), n - (gv[id] || 0)); if (k > 0) { g.removeItem(id, k); gv[id] = (gv[id] || 0) + k; any += k; } }
        if (!any) { ui.toast("You don't have anything this project still needs."); return; }
        g.audio.sfx('coin'); s.tally.donated = (s.tally.donated || 0) + any;
        if (projectFunded(s, p)) completeProject(g, p);
        openProjects(g);
      };
      const b2 = el('button', 'btn', 'Donate coin') as HTMLButtonElement;
      b2.onclick = () => {
        const k = Math.min(s.gold, p.gold - (gv.gold || 0)); if (k <= 0) return;
        s.gold -= k; gv.gold = (gv.gold || 0) + k; g.audio.sfx('coin');
        if (projectFunded(s, p)) completeProject(g, p);
        openProjects(g);
      };
      row.append(b1, b2);
    }
    body.appendChild(row);
  }
}
/** Morning: announce projects that finished overnight. Returns ids to celebrate in town. */
export function projectMorning(g: Game, lines: string[]) {
  const s = g.s;
  for (const p of PROJECTS) {
    if (s.town.done[p.id] === absDay(s)) {
      lines.push(`${p.icon} ${p.name} is finished! There's a ribbon-cutting in town.`);
      s.flags.ribbon = p.id;
      s.mail.push({ from: 'Mayor Bramble', text: `Dear {player},\n${p.name.replace(/^\w/, (c) => c.toUpperCase())}: DONE! The whole town thanks you. Come to the square for the ribbon-cutting. I have prepared remarks. Several pages of them.\n— Mayor Bramble` });
    }
  }
}

// ======================= THE SATURDAY MARKET STALL =======================
const PRICE = [{ k: 0.8, name: 'Bargain', p: 1 }, { k: 1, name: 'Fair', p: 0.9 }, { k: 1.3, name: 'Premium', p: 0.6 }];
export function marketOpen(g: Game) { return dow(g) === 5 && g.s.time >= 540 && g.s.time < 1020; }
export function openStall(g: Game) {
  const s = g.s, ui = g.ui;
  if (dow(g) !== 5) return ui.dialog('', 'Your market stall. On Saturdays (9am to 5pm) you can sell your goods here directly to villagers, and haggle with them.');
  if (s.flags.marketDay === absDay(s)) return ui.dialog('', "You've packed up for today. Come back next Saturday!");
  if (!marketOpen(g)) return ui.dialog('', 'The market runs from 9am to 5pm on Saturdays.');
  const stall: any[] = (g as any).stallItems = (g as any).stallItems || [];
  s.flags.stallPrice = s.flags.stallPrice ?? 1;
  const body = ui.openPanel('stall', '🧺 Your Market Stall');
  body.appendChild(el('div', '', '<small>Click items in your bag to put them on the stall (up to 6 stacks). Pick a price level, then open for business. Villagers make offers, and you can haggle.</small>'));
  const grid = (arr: any[], n: number, click: (i: number) => void) => {
    const gd = el('div', 'grid');
    for (let i = 0; i < n; i++) {
      const st = arr[i]; const d = el('div', 'slot');
      if (st) { const img = document.createElement('img'); img.className = 'icon'; img.src = itemIconURL(st.id); d.appendChild(img); if (st.n > 1) d.appendChild(el('span', 'n', String(st.n))); if (st.q) d.appendChild(el('span', 'qstar', ['', '◆', '★', '✿'][st.q])).setAttribute('style', `color:${QUALITY_COL[st.q]}`); d.title = itemName(st.id); }
      d.onclick = () => click(i); gd.appendChild(d);
    }
    return gd;
  };
  body.appendChild(el('div', '', '<b>On the stall</b>'));
  body.appendChild(grid(stall, 6, (i) => { if (!stall[i]) return; g.addItem(stall[i].id, stall[i].n, true, stall[i].q || 0); stall.splice(i, 1); openStall(g); }));
  const pr = el('div'); pr.style.cssText = 'display:flex;gap:6px;align-items:center;margin:6px 0';
  pr.appendChild(el('b', '', 'Prices:'));
  PRICE.forEach((p, i) => { const b = el('button', 'btn' + (s.flags.stallPrice === i ? ' active' : ''), `${p.name} (×${p.k})`) as HTMLButtonElement; b.onclick = () => { s.flags.stallPrice = i; openStall(g); }; pr.appendChild(b); });
  body.appendChild(pr);
  body.appendChild(el('div', '', '<b>Your bag</b>'));
  body.appendChild(grid(s.inv, s.invSize, (i) => {
    const st = s.inv[i]; if (!st || ITEMS[st.id].cat === 'tool' || !ITEMS[st.id].sell) return;
    if (stall.length >= 6) return ui.toast('The stall is full (6 stacks).');
    stall.push({ ...st }); s.inv[i] = null; g.audio.sfx('menu'); openStall(g);
  }));
  const go = el('button', 'btn', '🔔 Open for business!') as HTMLButtonElement; go.disabled = !stall.length;
  go.onclick = () => { ui.closePanel(); runMarket(g); };
  body.appendChild(go);
}
function runMarket(g: Game) {
  const s = g.s, stall: any[] = (g as any).stallItems;
  const lvl = PRICE[s.flags.stallPrice ?? 1];
  const met = NPCS.filter((n) => s.rel[n.id]?.met && !n.id.startsWith('child_'));
  let customers = Math.min(12, 3 + stall.reduce((a, st) => a + Math.min(3, st.n), 0) + (s.season === 1 || (s.rep?.tier || 0) >= 2 ? 3 : 0) + ((s.life?.briarCoop ?? -1) >= 3 ? 2 : 0)); // summer tourists browse too, and the cooperative brings regulars
  let sold = 0, earned = 0;
  const finish = () => {
    for (const st of stall) if (st.n > 0) g.addItem(st.id, st.n, true, st.q || 0);
    (g as any).stallItems = [];
    s.flags.marketDay = absDay(s); s.time = Math.min(1080, s.time + 180);
    s.tally.market = (s.tally.market || 0) + sold;
    g.ui.dialog('', sold ? `You packed up the stall. Sold ${sold} item${sold > 1 ? 's' : ''} for ${earned.toLocaleString()}g! Unsold goods went back in your bag.` : 'A quiet day at the market. Nobody bought anything. Maybe try lower prices next time?');
    g.ui.updateHUD();
  };
  const next = () => {
    const avail = stall.filter((st) => st.n > 0);
    if (customers-- <= 0 || !avail.length) return finish();
    const st = avail[Math.floor(Math.random() * avail.length)];
    const who = met.length && Math.random() < 0.8 ? met[Math.floor(Math.random() * met.length)] : null;
    const name = who ? who.name : 'A tourist';
    const base = g.sellPrice(st.id, st.q || 0);
    const ask = Math.max(1, Math.round(base * lvl.k * (s.life?.laws?.includes('market') ? 1.1 : 1)));
    const haggle = Math.round(ask * 1.25);
    const loves = who && (who.loves.includes(st.id) || who.likes.includes(st.id));
    const lines = loves ? [`[happy] Ooh! ${QUALITY_NAME[st.q || 0] ? QUALITY_NAME[st.q] + ' ' : ''}${itemName(st.id)}! My favourite! How much?`] : [`How much for the ${itemName(st.id).toLowerCase()}?`];
    const sell = (price: number) => {
      st.n--; sold++; earned += price; s.gold += price; s.stats.earned += price; g.audio.sfx('coin');
      if (who) g.addPts(who.id, loves ? 25 : 10);
    };
    g.ui.dialog(name, lines, { portrait: who ? '_' : undefined, choices: [
      { label: `Sell for ${ask}g`, fn: () => {
        if (Math.random() < (loves ? 1 : lvl.p)) { sell(ask); g.ui.dialog(name, '[happy] Lovely, thank you!', { portrait: who ? '_' : undefined, onClose: next }); }
        else g.ui.dialog(name, "Hmm, that's a bit steep for me. Maybe next time.", { portrait: who ? '_' : undefined, onClose: next });
      } },
      { label: `Haggle: ${haggle}g, and it's yours`, fn: () => {
        const chance = 0.4 + (who ? hearts(s.rel[who.id].pts) * 0.04 : 0) + (loves ? 0.25 : 0) - (lvl.k > 1 ? 0.15 : 0);
        if (Math.random() < chance) { sell(haggle); g.ui.dialog(name, ['[surprised] You drive a hard bargain!', '...Fine. Deal!'], { portrait: who ? '_' : undefined, onClose: next }); }
        else g.ui.dialog(name, '[angry] Now you\'re just being greedy. Good day!', { portrait: who ? '_' : undefined, onClose: next });
      } },
      { label: 'Sorry, not for sale', fn: () => g.ui.dialog(name, '[sad] Oh. Alright then.', { portrait: who ? '_' : undefined, onClose: next }) },
    ] });
  };
  g.ui.toast('🔔 The stall is open! Here come the customers...');
  next();
}

// ======================= LETTERS =======================
export function queueMail(g: Game, from: string, text: string, gift?: [string, number]) { g.s.mail.push(gift ? { from, text, gift } : { from, text }); }
const POSTCARDS = [
  ['the Saltmarsh Bazaar', 'I sold a lamp to a man who swore it was haunted. It is not haunted. I checked. It hummed at me though.'],
  ['the Glass Mountains', 'Cold here. Bought a hat made entirely of other, smaller hats.'],
  ['Port Ambergris', 'Saw a fish as big as a cart. The fishermen said it was "a bit small this year."'],
  ['the Lantern Festival in Mistvale', 'A thousand paper lanterns over the river. I thought of Driftwood Hollow. Specifically the goose.'],
  ['the Desert of Wending', 'Sand in places sand should not be. Found something for you, though.'],
];
/** Called each morning after the date has advanced. */
export function dailyMail(g: Game) {
  const s = g.s;
  // birthday reminders the day before
  const tomorrow = s.day === 28 ? { season: (s.season + 1) % 4, day: 1 } : { season: s.season, day: s.day + 1 };
  const bday = Object.keys(BIRTHDAYS).find((id) => BIRTHDAYS[id][0] === tomorrow.season && BIRTHDAYS[id][1] === tomorrow.day);
  if (bday && s.rel[bday]?.met && NPC_BY_ID[bday]) {
    const def = NPC_BY_ID[bday];
    queueMail(g, 'Marjorie', `Dear {player},\nA little reminder from the Driftwood Hollow Calendar Committee (me): it's ${def.name}'s birthday TOMORROW. Birthday gifts count three times over. Between us, they adore ${itemName(def.loves[0])}.\n— Marjorie`);
  }
  // Fennick's postcards from his travels
  if (s.rel.fennick?.met && dow(g) !== 4 && Math.random() < 0.1) {
    const [place, note] = POSTCARDS[(absDay(s) + s.seed) % POSTCARDS.length];
    const gift: [string, number] | undefined = Math.random() < 0.4 ? [['glowmelon_seed', 'rainbow_shell', 'cherry_sapling', 'treasure_map', 'emerald'][Math.floor(Math.random() * 5)], 1] : undefined;
    queueMail(g, 'Fennick', `Greetings from ${place}!\n${note}${gift ? '\nEnclosed: a little something from my travels.' : ''}\nBack on Friday, as ever.\n— Fennick`, gift);
  }
  // letters from home at the start of each season
  if (s.day === 1) queueMail(g, 'Mum & Dad', `Dear ${s.name},\nHappy ${SEASONS[s.season]}! We're so proud of you and ${s.farm}. Grandpa Dunmore would be over the moon. Here's some baking for the season. Eat a vegetable occasionally.\nLove, Mum & Dad\n(Dad says the goose story is "probably exaggerated".)`, [['berry_tart', 'pumpkin_soup', 'pumpkin_pie', 'christmas_pudding'][s.season], 2]);
  // storyline follow-ups
  const done = (id: string) => (s.stories[id]?.step ?? 0) >= 99;
  if (done('comic') && !s.flags.mail_royalty) { s.flags.mail_royalty = true; queueMail(g, 'Brightquill Publishing', "Dear Agent of Ms. Poppy Larkspur,\n'Whiskers: Crime Cat' has sold out its first printing! Ms. Larkspur insisted that her 'cat's accountant' receive a share of the royalties. Enclosed: 800g.\n— Brightquill Publishing", ['gold', 0]); s.gold += 800; }
  if (done('band') && !s.flags.mail_fan) { s.flags.mail_fan = true; queueMail(g, 'A Fan', "Dear Farmer,\nI heard the Barnacle Brothers played again because of YOU. I saw them in 1987. I wept then and I wept again on the beach. Thank you.\n— Anonymous (it's Isolde)"); }
  if (done('beetles') && !s.flags.mail_naturalist) { s.flags.mail_naturalist = true; queueMail(g, 'Junior Naturalist Society', 'Dear Sponsor,\nKevin the beetle has been named our Beetle of the Year. He did not attend the ceremony. He was under a leaf.\n— J.N.S.'); }
}
/** Read the next waiting letter. Returns false if there are none. */
export function readQueued(g: Game) {
  const s = g.s; const m = s.mail.shift(); if (!m) return false;
  g.audio.sfx('pickup');
  g.ui.dialog(`✉️ From ${m.from}`, m.text, { onClose: () => { if (m.gift && m.gift[1] > 0) g.addItem(m.gift[0], m.gift[1]); if (s.mail.length) g.ui.toast(`${s.mail.length} more letter${s.mail.length > 1 ? 's' : ''} in the mailbox.`); } });
  return true;
}

// ======================= YOUR CHILDREN: HOBBIES & ADVENTURES =======================
const HOBBIES: Record<string, { mentor: string; label: string; say: string; gift: () => [string, number] | null }> = {
  fishing: { mentor: 'goldie', label: 'Fishing with Goldie', say: "Goldie says I've got 'the patience of a heron and the aim of a gull'. Is that good?", gift: () => [['sardine', 'carp', 'anchovy'][Math.floor(Math.random() * 3)], 1] },
  baking: { mentor: 'clem', label: 'Baking with Clem', say: "Clem let me crack ALL the eggs! Only some went on the floor.", gift: () => [Math.random() < 0.5 ? 'bread' : 'pancakes', 1] },
  bugs: { mentor: 'milo', label: 'Bug-hunting with Milo', say: "Milo and Kevin are teaching me the Beetle Code. I can't tell you. It's code.", gift: () => ['butterfly', 1] },
  painting: { mentor: 'ellis', label: 'Painting with Ellis', say: "Ellis says I paint like 'a tiny, joyful storm'. I painted the fountain! Everyone paints the fountain.", gift: () => null },
};
/** Talking to a school-age child: they ask to learn a hobby from a villager. */
export function childTalk(g: Game, c: any, name: string): boolean {
  if (c.stage !== 'child') return false;
  if (!c.hobby) {
    g.ui.dialog(name, ['[happy] {player}! Everyone at school has a hobby. Wren hunts creatures, Milo has Kevin...', 'Can I learn something too? Who should teach me?'], { portrait: '_', choices: Object.entries(HOBBIES).map(([k, h]) => ({ label: h.label, fn: () => { c.hobby = k; g.addPts(h.mentor, 100); g.ui.dialog(name, `[happy] Yes! I'll ask ${NPC_BY_ID[h.mentor].name} tomorrow! I'll be the best at it. After them.`, { portrait: '_' }); } })) });
    return true;
  }
  if (Math.random() < 0.5) { g.ui.dialog(name, HOBBIES[c.hobby].say, { portrait: '_', sub: 'Your child' }); return true; }
  return false;
}
export function kidsOvernight(g: Game, lines: string[]) {
  const s = g.s;
  for (const c of s.children) {
    if (c.stage !== 'child' || !c.hobby || Math.random() > 0.3) continue;
    if (c.hobby === 'painting') { if (!s.flags.childPainting) { s.flags.childPainting = true; g.addItem('child_painting', 1, true); lines.push(`🎨 ${c.name} painted you a picture! It's... the fountain. (Furniture: hang it in the house.)`); } continue; }
    const gift = HOBBIES[c.hobby].gift(); if (!gift) continue;
    g.addItem(gift[0], gift[1], true);
    lines.push(`🎁 ${c.name} brought you a ${itemName(gift[0]).toLowerCase()} from ${c.hobby === 'fishing' ? 'fishing with Goldie' : c.hobby === 'baking' ? 'baking with Clem' : 'bug-hunting with Milo'}!`);
  }
}
/** Your child and their friends (and rival) sometimes come running up with an adventure. */
export function kidScene(g: Game) {
  const s = g.s, m = g.map;
  const kid = s.children.find((c: any) => c.stage === 'child');
  if (!kid || !['town', 'farm', 'beach', 'forest'].includes(m.id) || s.flags.kidScene === absDay(s) || Math.random() > 0.3) return;
  if (s.time < 780 || s.time > 1080) return;
  const scenes: { friend: string; lines: [string, string][]; choices?: { label: string; reply: [string, string]; pts: Record<string, number> }[] }[] = [
    { friend: 'wren', lines: [[kid.id, `[happy] {player}! Wren and me are on an EXPEDITION!`], ['wren', `We're tracking a creature. The footprints go in a circle. Which is suspicious.`], [kid.id, '[surprised] ...Wait, those are OUR footprints.']],
      choices: [{ label: '"Keep looking. Creatures are tricky."', reply: ['wren', '[happy] EXACTLY. A true assistant!'], pts: { wren: 30, [kid.id]: 30 } }, { label: '"Maybe try somewhere new?"', reply: [kid.id, "[happy] The forest! Race you, Wren!"], pts: { [kid.id]: 20 } }] },
    { friend: 'milo', lines: [['milo', `${kid.name}! BEETLE RACE. Kevin versus your beetle. Right now.`], [kid.id, "[angry] I don't HAVE a beetle! ...I have this pebble."], ['milo', 'The pebble is disqualified. Kevin wins again!']],
      choices: [{ label: '"The pebble was robbed!"', reply: [kid.id, '[happy] JUSTICE FOR PEBBLE!'], pts: { [kid.id]: 40 } }, { label: '"Well raced, Kevin."', reply: ['milo', '[happy] Kevin accepts your congratulations.'], pts: { milo: 40 } }] },
    { friend: 'poppy', lines: [['poppy', `Your kid wants to be in my next comic.`], [kid.id, "[happy] I'm going to be 'Captain Farm', the hero who defeats the Goose King!"], ['poppy', "...Okay, that's actually good. Fine. You're in."]] },
  ];
  const sc = scenes[(absDay(s) + kid.name.length) % scenes.length];
  const kidNpc = g.npcs.find((n) => n.def.id === kid.id), friend = g.npc(sc.friend);
  if (!kidNpc || !friend || !s.rel[sc.friend]?.met) return;
  s.flags.kidScene = absDay(s);
  const pt = g.ptile();
  const spot = (dx: number) => { for (const d of [dx, dx * 2, -dx]) if (m.free(pt.x + d, pt.y)) return pt.x + d; return pt.x; };
  kidNpc.place(m.id, spot(1), pt.y); friend.place(m.id, spot(-1), pt.y);
  for (const n of [kidNpc, friend]) { n.freeze = 12; n.emote = { type: 'exclaim', t: 2 }; }
  setTimeout(() => ST.runScene(g, sc.lines, sc.choices, () => { for (const n of [kidNpc, friend]) { n.freeze = 0; n.targetKey = ''; } }), 500);
}

// ======================= THE AUTUMN ELECTION =======================
export function campaignOn(s: any) { return s.season === 2 && s.day >= 8 && s.day <= 20; }
const CANDIDATES = ['bramble', 'marjorie'];
function promiseOf(s: any, who: string): { project?: string; text: string } {
  const order = who === 'bramble' ? ['bandstand', 'pier', 'library'] : ['library', 'pier', 'bandstand'];
  const p = order.find((id) => s.town.done[id] === undefined);
  if (p) { const pr = PROJECTS.find((x) => x.id === p)!; return { project: p, text: `${pr.name}, built at no cost to you` }; }
  return { text: who === 'bramble' ? 'a Festival Fund: 3,000g to every farm in town (that is, you)' : 'a Garden Grant: 3,000g for the finest gardener in town (that is, you)' };
}
export function ballot(g: Game) {
  const s = g.s;
  if (!campaignOn(s)) return g.ui.toast('The ballot box is locked until the next election.');
  if (s.flags.voted === s.year) return g.ui.dialog('', `You've cast your vote. The count is on ${SEASONS[2]} 21. The suspense is unbearable. (Mostly for the Mayor.)`);
  const pb = promiseOf(s, 'bramble'), pm = promiseOf(s, 'marjorie');
  g.ui.dialog('Ballot Box', [`🗳️ DRIFTWOOD HOLLOW MAYORAL ELECTION, Year ${s.year}`, `MAYOR BRAMBLE (sitting mayor) promises: ${pb.text}.\nMARJORIE BRAMBLE (his wife) promises: ${pm.text}.`, 'Who gets your vote?'], { choices: [
    { label: 'Vote for Mayor Bramble', fn: () => vote(g, 'bramble') },
    { label: 'Vote for Marjorie', fn: () => vote(g, 'marjorie') },
    ...[standOption(g)].filter(Boolean) as any[],
    { label: 'Not yet' },
  ] });
}
function vote(g: Game, who: string) {
  const s = g.s; s.flags.voted = s.year; s.flags.voteFor = who; s.tally.votes = (s.tally.votes || 0) + 1;
  g.audio.sfx('coin'); g.addPts(who, 80);
  g.ui.toast(`🗳️ You voted for ${NPC_BY_ID[who].name}. Results on Autumn 21!`);
}
/** Campaign chatter from the candidates (first chat of the day during the campaign). */
export function campaignLine(g: Game, id: string): string | null {
  const s = g.s;
  if (!campaignOn(s) || !CANDIDATES.includes(id) || s.flags['camp_' + id] === absDay(s)) return null;
  s.flags['camp_' + id] = absDay(s);
  const p = promiseOf(s, id).text;
  return id === 'bramble' ? `VOTE BRAMBLE! Experience! Dignity! A moustache you can trust! If re-elected, I promise ${p}. The ballot box is in the square.` : `I love my husband dearly, {player}, but this town needs fresh ideas. And fewer forty-minute speeches. I promise ${p}. Vote Marjorie!`;
}
/** Morning of Autumn 21: count the votes. */
export function electionMorning(g: Game, lines: string[]) {
  const s = g.s;
  if (playerElection(g, lines)) return;
  if (!(s.season === 2 && s.day === 21) || s.flags.electionYear === s.year) return;
  s.flags.electionYear = s.year;
  const score = (who: string) => (s.flags.voted === s.year && s.flags.voteFor === who ? 45 : 0) + hearts(s.rel[who]?.pts || 0) * 3 + Math.random() * 25 + (who === 'marjorie' ? 5 : 0);
  const winner = score('bramble') >= score('marjorie') ? 'bramble' : 'marjorie';
  const pr = promiseOf(s, winner);
  s.flags.mayor = winner; applyMayorTitles(s);
  lines.push(`🗳️ ELECTION RESULT: ${NPC_BY_ID[winner].name} is ${winner === 'bramble' ? 're-elected as' : 'the new'} Mayor of Driftwood Hollow!${s.flags.voteFor === winner && s.flags.voted === s.year ? ' Your vote counted!' : ''}`);
  if (pr.project) { const p = PROJECTS.find((x) => x.id === pr.project)!; s.town.done[p.id] = absDay(s) + 1; lines.push(`${p.icon} As promised, work begins on ${p.name.toLowerCase()}. It'll be ready tomorrow.`); }
  else { s.gold += 3000; lines.push('💰 As promised, 3,000g arrives from the town coffers.'); }
  s.flags.victory = winner; g.addGossip('election');
}
export function applyMayorTitles(s: any) {
  if (s.flags?.mayor === 'marjorie') { NPC_BY_ID.marjorie.title = 'Mayor of Driftwood Hollow'; NPC_BY_ID.bramble.title = 'Former Mayor (still wears the sash)'; }
  else if (s.flags?.mayor === 'bramble') { NPC_BY_ID.marjorie.title = "The Mayor's Wife & Flower Champion"; NPC_BY_ID.bramble.title = 'Mayor of Driftwood Hollow (re-elected!)'; }
}

// ======================= SCHEDULE OVERRIDES =======================
/** Bandstand gigs, library story hour and pier fishing change where some villagers go. */
export function townSchedule(g: Game, id: string): string | null {
  const s = g.s, t = s.time, d = dow(g);
  if (projectDone(s, 'bandstand') && d === 6 && t >= 1020 && t < 1260) { if (id === 'desmond') return 'town:bandstand'; if (id === 'poppy') return 'town:band_crowd1'; if (id === 'pippa') return 'town:band_crowd2'; if (id === 'silas' && (s.stories.band?.step ?? 0) >= 99) return 'town:bandstand2'; }
  if (projectDone(s, 'library') && d === 5 && t >= 600 && t < 720) { if (id === 'hazel') return 'library:reader'; if (id === 'wren') return 'library:kid1'; if (id === 'milo') return 'library:kid2'; }
  if (projectDone(s, 'pier') && d >= 5 && t >= 540 && t < 900 && id === 'goldie' && s.weather !== 'storm') return 'beach:pier_end';
  if (campaignOn(s) && t >= 600 && t < 840 && (id === 'bramble' || id === 'marjorie') && d % 2 === (id === 'bramble' ? 0 : 1)) return 'town:soapbox';
  return null;
}
export function bandstandGig(g: Game) { const s = g.s; return g.map?.id === 'town' && projectDone(s, 'bandstand') && dow(g) === 6 && s.time >= 1020 && s.time < 1260; }

// ======================= THE LIBRARY =======================
const BOOKS = [
  ['A Short History of Driftwood Hollow', 'Founded by Ezekiel Greeb, who arrived by raft "with a goose, a hat, and a plan". Historians disagree about the plan. Everyone agrees about the goose.'],
  ['Soils of the Western Fields', 'Old Dunmore\'s notes, donated by the Mayor. "Sandy patches by the north fence: turnips. Clay by the pond: cabbages. Lime fixes everything except the goose."'],
  ['The Drowned Streets', 'Miners speak of a city under the mountain, older than the town, swallowed by the sea long ago. Its doors answer only to those who read the tablets: "Each plate in its order, as the tide, the sun, the shell and the moon."'],
  ['Creatures of Legend (Illustrated by Wren, age 9)', 'Every secret creature can grow stronger, the old stories say, if offered the right gifts. "The moss wants the best of every harvest. The beetle wants fire, and a lot of it."'],
  ['Pirates of the Outer Isles', 'Captain Redsock\'s treasure was split into four maps and hidden on four islands. "Gull, Crab, Bone and Barnacle," the old shanty goes.'],
  ['The Sea Serpent of Driftwood Bay', 'A gentle serpent, they say, follows boats that feed her fish. Feed her three times and she will bring you gifts from the deep.'],
];
export function readBook(g: Game, i: number) {
  const s = g.s, b = BOOKS[i % BOOKS.length];
  s.flags.books = s.flags.books || {};
  const first = !s.flags.books[i]; s.flags.books[i] = true;
  const n = Object.keys(s.flags.books).length;
  g.ui.dialog(`📖 ${b[0]}`, [b[1], ...(first && n === BOOKS.length ? ['You have read every book in the library! Hazel presses a Reading Lamp into your hands. "For a true scholar."'] : [])], { onClose: () => { if (first && n === BOOKS.length) g.addItem('library_lamp'); } });
}

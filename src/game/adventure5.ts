// Adventure, part 5: the abyssal city and its guardian, the lava caves under Cinder Isle (fire-fishing and the
// obsidian forge), sky courier runs, favours for the night-market traders, and the expedition log with its
// fog-of-war charts.
import type { Game } from './game';
import type { Obj } from '../world/map';
import { ITEMS, itemName } from '../data/items';
import { ENEMY_STATS } from './entities';
import { absDay } from './state';
import { el, esc } from './ui';
import { news } from './town3';
import { CHAIN } from '../world/procgen';

ENEMY_STATS.guardian = { hp: 140, speed: 22, dmg: 20 };

// ======================= THE ABYSS =======================
export function onEnter(g: Game) {
  const m = g.map, s = g.s;
  const v = (s.flags.visited = s.flags.visited || {}); v[m.id.replace(/:\d+$/, ':*')] = true; if (/^island:\d+$/.test(m.id)) v[m.id] = true;
  if (m.id.startsWith('trench:') && s.flags.hull && !m.objs.some((o) => o.kind === 'abyssgate')) { for (let y = m.h - 4; y > m.h - 12; y--) for (let x = 12; x < m.w - 12; x++) if (m.free(x, y, 3, 1)) { m.add('abyssgate', x, y, { w: 3, h: 1, data: {} }); y = 0; break; } }
  if (m.id === 'island:9100' && !m.objs.some((o) => o.kind === 'cavemouth')) { for (const [x, y] of [[9, 9], [33, 10], [10, 24], [32, 24]]) if (m.free(x, y, 2, 1)) { m.add('cavemouth', x, y, { w: 2, h: 1, data: {} }); break; } }
  if (m.id.startsWith('sky:')) setupCourier(g);
}
/** Track the deepest point reached in the trench, for the expedition log. */
export function trackDepth(g: Game) {
  const m = g.map; if (!m.id.startsWith('trench:')) return;
  const f = Math.min(1, g.player.y / (m.h * 16)); if (f > (g.s.flags.trenchDepth || 0)) g.s.flags.trenchDepth = f;
}
export function abyssGate(g: Game) {
  const s = g.s;
  if (!s.flags.hull) return g.ui.dialog('', 'Below the last vent the trench drops into blackness. Your hull creaks just looking at it. Captain Silas could fit a reinforced hull.');
  g.ui.dialog('', 'The reinforced hull hums. Far below, pale lights trace the outline of a city. Descend into the abyss?', { choices: [{ label: 'Descend', fn: () => { const pt = g.ptile(); g.diveReturn = { map: g.map.id, x: pt.x, y: pt.y - 1 }; g.oxygen = 120; g.warpTo('abyss', -1, -1, 3, 'splash'); } }, { label: 'Not yet' }] });
}
export function guardianDown(g: Game) {
  const s = g.s; s.flags.guardianDown = true; g.fireworksT = 2; g.audio.sfx('solve'); g.addGossip('abyss');
  news(g, 'Silas reports that our farmer "fought a sea monster the size of the town hall" at the bottom of the trench. Silas has been asked to stop exaggerating. Silas says he isn\'t.');
  g.ui.dialog('', ['The guardian sinks slowly to the seabed, its lights fading to a gentle glow. It wasn\'t angry, you realise. Just lonely, and very old.', 'The great chest at the palace\'s heart creaks open.']);
}
export function abyssChest(g: Game, o: Obj): boolean {
  if (g.map.id !== 'abyss' || o.kind !== 'chest') return false;
  if (!g.s.flags.guardianDown) { g.ui.toast('The chest is sealed by a ring of pale light. The guardian watches.'); return true; }
  return false;
}
export const swordAllowed = (g: Game) => !!g.map.meta.combat;

// ======================= LAVA CAVES & THE OBSIDIAN FORGE =======================
export const firefishOk = (g: Game) => !!g.map.meta.firefish;
export function obsidianForge(g: Game) {
  const s = g.s;
  const tools = ['hoe', 'can', 'axe', 'pick', 'rod', 'sword'].filter((t) => (s.tools[t] || 0) === 3 && g.has(t));
  const can = g.count('obsidian') >= 10 && g.count('fire_quartz') >= 2 && s.gold >= 5000;
  g.ui.dialog('', `An ancient forge, still burning. It can work obsidian into tools beyond gold: 10 obsidian, 2 fire quartz and 5,000g per tool. (You have ${g.count('obsidian')} obsidian, ${g.count('fire_quartz')} fire quartz.) ${tools.length ? '' : 'Only gold-level tools can be improved.'}`, { choices: [
    ...tools.map((t) => ({ label: `Forge an obsidian ${ITEMS[t].name.replace('Rusty ', '').toLowerCase()}`, disabled: !can, fn: () => { g.removeItem('obsidian', 10); g.removeItem('fire_quartz', 2); s.gold -= 5000; s.tools[t] = 4; if (t === 'can') s.flags.water = 60; g.audio.sfx('solve'); g.ui.toast(`🔥 Your ${g.itemLabel(t)} is ready: ${g.toolPerk(t, 4)}`); } })),
    { label: 'Leave' },
  ] });
}

// ======================= SKY COURIER =======================
let courier: { boxes: Obj[]; start: number; timer: number } | null = null;
function setupCourier(g: Game) {
  const m = g.map; if (m.meta.courier) return; m.meta.courier = true;
  const spots: { x: number; y: number }[] = [];
  for (let t = 0; t < 500 && spots.length < 4; t++) { const x = 2 + ((t * 41) % (m.w - 4)), y = 2 + ((t * 29) % (m.h - 4)); if (m.free(x, y) && [1, 2, 11].includes(m.get(x, y)) && Math.hypot(x - 22, y - 24) > (spots.length ? 8 : 2) && spots.every((p) => Math.hypot(p.x - x, p.y - y) > 6)) spots.push({ x, y }); }
  if (spots.length < 4) return;
  m.add('skypost', spots[0].x, spots[0].y, { data: {} });
  spots.slice(1).forEach((p, i) => m.add('skymailbox', p.x, p.y, { data: { i, done: false } }));
}
export function skyPost(g: Game) {
  const s = g.s, key = 'courier_' + absDay(s);
  if (s.flags[key]) return g.ui.dialog('Postmaster Wisp', 'All delivered today. The wind and I thank you.', { sub: 'Sky Post' });
  if (courier) return g.ui.toast(`Deliver the parcels! ${courier.boxes.filter((b) => !b.data.done).length} to go.`);
  g.ui.dialog('Postmaster Wisp', ['Three parcels for three islands, and the wind is in a mood. Deliver them to the red mailboxes before the clock runs out (two minutes). Faster is better!', g.map.meta.weather === 'windy' ? 'Mind the gusts on the bridges today.' : 'Calm-ish today. Lucky you.'], { sub: 'Sky Post', choices: [{ label: 'Take the parcels', fn: () => startCourier(g) }, { label: 'Not now' }] });
}
export function startCourier(g: Game) {
  const m = g.map; const boxes = m.objs.filter((o) => o.kind === 'skymailbox'); for (const b of boxes) b.data.done = false;
  g.addItem('parcel', boxes.length, true); courier = { boxes, start: g.time, timer: 120 };
  g.ui.timer('⏱️ 2:00');
}
export function courierTick(g: Game, dt: number) {
  if (!courier) return;
  if (!g.map.id.startsWith('sky:')) { endCourier(g, false); return; }
  courier.timer -= dt; const t = Math.max(0, courier.timer);
  g.ui.timer(`⏱️ ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')} · ${courier.boxes.filter((b) => !b.data.done).length} parcels left`);
  // gusts push you about on bridges when it's windy
  if (g.map.meta.weather === 'windy') { const pt = g.ptile(); if (g.map.get(pt.x, pt.y) === 12 && !g.collides(g.player.x + Math.sin(g.time * 0.7) * 18 * dt, g.player.y)) g.player.x += Math.sin(g.time * 0.7) * 18 * dt; }
  if (courier.timer <= 0) endCourier(g, false);
}
export function deliver(g: Game, o: Obj) {
  if (!courier || o.data.done) return g.ui.toast(o.data.done ? 'Delivered!' : 'A sky-island mailbox. The Sky Post on the landing island has parcels for it.');
  o.data.done = true; g.removeItem('parcel', 1); g.audio.sfx('coin');
  if (courier.boxes.every((b) => b.data.done)) endCourier(g, true);
}
export function endCourier(g: Game, ok: boolean) {
  if (!courier) return; const left = courier.timer; courier = null; g.ui.timer(null);
  const s = g.s; s.flags['courier_' + absDay(s)] = true; g.removeItem('parcel', g.count('parcel'));
  if (!ok) { g.ui.toast('⏱️ Out of time! The postmaster takes the parcels back with a sigh.'); return; }
  const pay = 300 + Math.round(left * 5); s.gold += pay; s.stats.earned += pay; g.addItem('cloud_cotton', 2, true);
  s.tally.courier = (s.tally.courier || 0) + 1;
  if (s.tally.courier === 5) { g.addItem('post_cap', 1, true); g.ui.toast("🧢 Five deliveries! The postmaster gives you a Sky Postmaster's Cap."); }
  g.ui.dialog('Postmaster Wisp', `All three delivered with ${Math.floor(left)} seconds to spare! ${pay}g and some cloud cotton for your trouble.`, { sub: 'Sky Post' });
}
export const courierActive = () => !!courier;

// ======================= NIGHT MARKET FAVOURS =======================
export const FAVOURS: Record<string, { who: string; ask: string; need: [string, number]; thanks: string; unlock: string }> = {
  nm_creature: { who: 'The Mossling', ask: '*The Mossling mimes eating something and rubs its tummy.* (It would love 5 Common Mushrooms.)', need: ['mushroom', 5], thanks: '*The Mossling munches happily and pulls a glowing lamp from under the counter.* (Lumiwing Lamps are now in stock!)', unlock: 'lumi_lamp' },
  nm_merfolk: { who: 'The merfolk trader', ask: '"We have never touched a cloud. Is it true they are soft? Bring us 2 Cloud Cotton and we will trade our rarest goods."', need: ['cloud_cotton', 2], thanks: '"SO soft! A deal is a deal: Abyssal Pearls, for friends only."', unlock: 'abyss_pearl' },
  nm_mystery: { who: 'The hooded figure', ask: '"Bring me an Unidentified Relic and I shall reveal... my best stock." (It is definitely Mortimer.)', need: ['mystery_relic', 1], thanks: '"Splendid. From now on, a Prismatic Shard is always on my table." *winks, wizardly*', unlock: 'prismatic_shard' },
};
/** Interacting with a night-market stall: offer a favour first, if there's one pending. Returns true if it handled it. */
export function stallFavour(g: Game, shop: string): boolean {
  const f = FAVOURS[shop]; if (!f) return false;
  const s = g.s, done: Record<string, boolean> = (s.flags.nmq = s.flags.nmq || {}); if (done[shop]) return false;
  const [id, n] = f.need;
  g.ui.dialog(f.who, f.ask, { choices: [
    { label: `Hand over ${n} ${itemName(id)} (you have ${g.count(id)})`, disabled: g.count(id) < n, fn: () => { g.removeItem(id, n); done[shop] = true; g.audio.sfx('solve'); g.ui.dialog(f.who, f.thanks); } },
    { label: 'Just browse', fn: () => { g.ui.shopTab = 'buy'; g.ui.openShop(shop); } },
  ] });
  return true;
}

// ======================= EXPEDITION LOG =======================
export function openExpedition(g: Game) {
  const s = g.s, v = s.flags.visited || {};
  const body = g.ui.openPanel('expedition', '🧭 Expedition Log');
  const n = (pre: string) => Object.keys(v).filter((k) => k.startsWith(pre)).length;
  body.appendChild(el('div', 'note', `Everywhere you've explored. Fog hides what you haven't found yet.<br>⛏️ Mines: floor ${s.mineDeepest} of 60 · 🏝️ Islands landed on: ${s.stats.islands} · ☁️ Sky trips: ${s.tally.skyTrips || 0} · 🌊 Trench depth: ${Math.round((s.flags.trenchDepth || 0) * 100)}%`));
  const cv = document.createElement('canvas'); cv.width = 360; cv.height = 280; cv.style.cssText = 'width:100%;max-width:540px;border-radius:8px;display:block;margin:6px auto'; cv.setAttribute('aria-label', 'Sea chart with fog of war');
  const c = cv.getContext('2d')!, k = 4;
  c.fillStyle = '#2459a8'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#e8d8a0'; c.fillRect(0, 0, cv.width, 8);
  const places = [...CHAIN.map((p) => ({ x: p.x, y: p.y, name: p.name, id: `island:${p.seed}` })), { x: 70, y: 40, name: 'Cinder Isle', id: 'island:9100' }];
  for (const p of places) { const seen = !!v[p.id]; c.fillStyle = seen ? '#e8d8a0' : '#3a6aa8'; c.beginPath(); c.arc(p.x * k, p.y * k, 12, 0, Math.PI * 2); c.fill(); if (seen) { c.fillStyle = '#5aa040'; c.beginPath(); c.arc(p.x * k, p.y * k, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff'; c.font = '10px sans-serif'; c.fillText(p.name, p.x * k + 14, p.y * k + 4); } }
  // fog over everything not near a visited place
  const fog = document.createElement('canvas'); fog.width = cv.width; fog.height = cv.height; const f = fog.getContext('2d')!;
  f.fillStyle = 'rgba(200,210,225,0.85)'; f.fillRect(0, 0, fog.width, fog.height); f.globalCompositeOperation = 'destination-out';
  const clear = (x: number, y: number, r: number) => { const gr = f.createRadialGradient(x, y, r * 0.4, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = gr; f.fillRect(x - r, y - r, r * 2, r * 2); };
  clear(45 * k, 4, 70);
  for (const p of places) if (v[p.id]) clear(p.x * k, p.y * k, 60);
  if (s.stats.islands) clear(45 * k, 30 * k, 30 + Math.min(120, s.stats.islands * 12));
  c.drawImage(fog, 0, 0);
  body.appendChild(cv);
  const rows: [string, boolean, string][] = [['The Sunken City', s.mineDeepest >= 51, 'Below the Stone King'], ['The Underwater Kingdom', !!s.flags.kingdomSeen, 'On your sea serpent'], ['The Deep Trench', !!v['trench:*'], 'By submarine'], ['The Abyssal City', !!v.abyss, 'With a reinforced hull'], ['Cinder Isle', !!v['island:9100'], 'Far out at sea'], ['The Lava Caves', !!v.lavacave, 'Under the volcano'], ['The Sky Islands', !!v['sky:*'], 'By balloon']];
  body.appendChild(el('div', 'note', rows.map(([nm, ok, hint]) => `${ok ? '✅' : '🌫️'} ${ok ? `<b>${esc(nm)}</b>` : '???'} <small>${ok ? '' : esc(hint)}</small>`).join('<br>')));
  void n;
}

export function interact(g: Game, o: Obj): boolean {
  switch (o.kind) {
    case 'abyssgate': abyssGate(g); return true;
    case 'cavemouth': g.warpTo('lavacave', -1, -1, 3, 'ladder'); return true;
    case 'oforge': obsidianForge(g); return true;
    case 'ladder_up': if (o.data?.to) { const m = g.world.get(o.data.to); const cm = m.objs.find((x) => x.kind === 'cavemouth'); g.warpTo(o.data.to, cm ? cm.x : -1, cm ? cm.y + 1 : -1, 0, 'ladder'); return true; } return false;
    case 'skypost': skyPost(g); return true;
    case 'skymailbox': deliver(g, o); return true;
    case 'chest': return abyssChest(g, o);
    case 'nmstall': return stallFavour(g, o.data?.shop);
  }
  return false;
}

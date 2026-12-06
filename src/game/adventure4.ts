// Adventure, part 4: the submarine and the deep trench, Cinder Isle (lava surfing and the Cinderling),
// weather on the sky islands (rainbows, storms, kite contests, cloud fishing), and the monster sanctuary.
import type { Game } from './game';
import type { GameMap, Obj } from '../world/map';
export { addSanctuary } from '../world/build5';
import { absDay } from './state';
import { itemName } from '../data/items';
import { T } from '../world/tiles';
import { el, esc } from './ui';
import { news } from './town3';
import { CODEX } from './adventure3';

// ======================= SUBMARINE & TRENCH =======================
export function onEnter(g: Game) {
  const m = g.map, s = g.s;
  if (m.id === 'kingdom' && s.flags.sub && !m.objs.some((o) => o.kind === 'trenchgate')) {
    for (const [x, y] of [[24, 21], [6, 21], [26, 18], [5, 18]]) if (m.free(x, y, 2, 1)) { m.add('trenchgate', x, y, { w: 2, h: 1, data: {} }); break; }
  }
  if (m.id.startsWith('sky:')) decorateSky(g, m);
}
export function trenchGate(g: Game) {
  const s = g.s;
  if (!s.flags.sub) return g.ui.dialog('', 'A dark chasm drops away beneath the kingdom. Without a submarine, it would crush you like a biscuit.');
  if (g.divedToday.has('trench')) return g.ui.toast('Your submarine needs a night to recharge.');
  g.ui.dialog('', 'Your submarine bobs at the trench edge, lamps glowing. Dive into the deep? (The pressure drains your hull faster the deeper you go.)', { choices: [{ label: 'Dive into the trench', fn: () => {
    g.divedToday.add('trench'); const pt = g.ptile(); g.diveReturn = { map: 'kingdom', x: pt.x, y: pt.y - 1 }; g.oxygen = 90; s.tally.trench = (s.tally.trench || 0) + 1;
    g.warpTo(`trench:${absDay(s)}`, -1, -1, 0, 'splash');
  } }, { label: 'Not now' }] });
}
/** Pressure: hull drains faster with depth. Returns the drain multiplier for this frame. */
export function pressure(g: Game) { const m = g.map; return m.meta.deep ? 1 + (g.player.y / (m.h * 16)) * 1.5 : 1; }

// ======================= CINDER ISLE =======================
/** Lava is passable on Cinder Isle when you carry a lava board. */
export function surfable(g: Game, tx: number, ty: number) { const m = g.map; return !!m.meta.surf && m.get(tx, ty) === T.Water && !m.objAt(tx, ty) && g.has('lava_board'); }
export function crater(g: Game, o: Obj) {
  const s = g.s;
  if (s.creatures.cinderling) return g.ui.toast('The crater glows contentedly. The Cinderling waves from your farm, probably.');
  const fed = s.flags.cinderFed || 0;
  if (!g.has('fire_quartz')) return g.ui.dialog('', `A shrine of black glass at the heart of the crater. Three empty sockets glow faintly${fed ? ` (${fed} already burning)` : ''}. Something deep below rumbles, hungry for fire quartz.`);
  g.removeItem('fire_quartz', 1); s.flags.cinderFed = fed + 1; o.data.fed = fed + 1; g.audio.sfx('puzzle');
  g.spawnParticles(o.x * 16 + 16, o.y * 16, '#ff6a2a', 16, 60);
  if (s.flags.cinderFed >= 3) setTimeout(() => g.befriend('cinderling'), 400);
  else g.ui.toast(`The socket blazes! (${s.flags.cinderFed}/3)`);
}
export const CINDER_INTRO = 'The third socket roars into flame. The lava lake bubbles, and out hops a tiny creature made of embers, shaking itself like a wet dog and sending sparks everywhere. It looks at you, sneezes a smoke ring, and decides you are home.';

// ======================= SKY WEATHER =======================
export type SkyWeather = 'clear' | 'rainbow' | 'windy' | 'storm';
export const skyWeather = (seed: number): SkyWeather => (['clear', 'rainbow', 'windy', 'clear', 'storm', 'windy'] as SkyWeather[])[Math.abs(seed) % 6];
export function decorateSky(g: Game, m: GameMap) {
  if (m.meta.decorated) return; m.meta.decorated = true;
  const seed = +m.id.split(':')[1], w = skyWeather(seed); m.meta.weather = w; m.meta.fishWhere = 'sky';
  const spot = () => { for (let t = 0; t < 300; t++) { const x = 2 + Math.floor(Math.random() * (m.w - 4)), y = 2 + Math.floor(Math.random() * (m.h - 4)); if (m.free(x, y) && [T.Grass, T.Grass2, T.Flower].includes(m.get(x, y) as any) && Math.hypot(x - 22, y - 25) > 3) return { x, y }; } return null; };
  if (w === 'rainbow') { for (let k = 0; k < 3; k++) { const p = spot(); if (p) m.add('forage', p.x, p.y, { solid: false, data: { item: 'rainbow_shell' } }); } }
  if (w === 'windy') { const p = spot(); if (p) m.add('kiteflier', p.x, p.y, { data: {} }); }
}
export function skyStormy(g: Game) { return skyWeather(skySeedOf(g)) === 'storm'; }
const skySeedOf = (g: Game) => absDay(g.s) * 31 + (g.s.seed % 997);
export function skyNote(g: Game): string | null {
  const m = g.map; if (!m.id.startsWith('sky:')) return null;
  return { clear: null, rainbow: '🌈 A rainbow arches between the islands today. Rainbow shells have washed up on the clouds!', windy: '🪁 Gusty up here! Someone is flying a kite. Kite contest?', storm: null }[m.meta.weather as SkyWeather];
}
// --- kite contest: press "Tug" while the gust needle is in the green zone. Five gusts. ---
let kite: { round: number; score: number; t: number; timer: number } | null = null;
export function kiteContest(g: Game) {
  const s = g.s, key = 'kite_' + absDay(s);
  if (s.flags[key]) return g.ui.dialog('Skye', 'Great flying today! Come back when it is windy again.', { sub: 'Kite flier' });
  g.ui.dialog('Skye', "Wind's perfect! Kite contest: five big gusts. Tug the line just as each gust peaks (when the needle's in the green). Beat my score of 380 for a prize!", { sub: 'Kite flier', choices: [{ label: 'Fly a kite!', fn: () => startKite(g) }, { label: 'Not now' }] });
}
function startKite(g: Game) {
  g.s.flags['kite_' + absDay(g.s)] = true;
  kite = { round: 0, score: 0, t: 0, timer: 0 };
  const body = g.ui.openPanel('kite', '🪁 Kite Contest');
  const info = el('div', 'note', ''); const bar = el('div', ''); bar.style.cssText = 'position:relative;height:28px;background:#e8d8b8;border-radius:8px;margin:8px 0;overflow:hidden';
  bar.innerHTML = '<div style="position:absolute;left:62%;width:16%;top:0;bottom:0;background:#8ad070"></div><div id="kneedle" style="position:absolute;top:0;bottom:0;width:4px;background:#c04a3a;left:0"></div>';
  const tug = el('button', 'btn', '🪁 Tug!') as HTMLButtonElement; tug.id = 'kitetug';
  body.append(info, bar, tug);
  const pos = () => (Math.sin(kite!.t * (1.6 + kite!.round * 0.35)) + 1) / 2;
  const render = () => { info.innerHTML = `Gust ${Math.min(5, kite!.round + 1)} of 5 · Score: <b>${kite!.score}</b>`; (bar.querySelector('#kneedle') as HTMLElement).style.left = `${pos() * 96}%`; };
  tug.onclick = () => { if (!kite) return; kiteTug(g, pos()); render(); };
  kite.timer = window.setInterval(() => { if (!kite) return; if (g.ui.panelKind !== 'kite') { endKite(g); return; } kite.t += 0.05; render(); }, 50);
  render();
}
/** One tug at needle position p (0..1). Exposed for tests. */
export function kiteTug(g: Game, p: number) {
  if (!kite) return 0;
  const d = Math.abs(p - 0.7); const pts = d < 0.08 ? 100 : d < 0.18 ? 60 : d < 0.3 ? 25 : 0;
  kite.score += pts; kite.round++; g.audio.sfx(pts >= 60 ? 'coin' : 'menu');
  if (kite.round >= 5) endKite(g);
  return pts;
}
export function endKite(g: Game) {
  if (!kite) return; clearInterval(kite.timer);
  const score = kite.score; kite = null;
  if (g.ui.panelKind === 'kite') g.ui.closePanel();
  const s = g.s, win = score > 380;
  if (win) { s.gold += 500; s.stats.earned += 500; if (!s.flags.goldenKite) { s.flags.goldenKite = true; g.addItem('golden_kite', 1, true); } }
  g.ui.dialog('Skye', win ? `${score} points! You beat me! Here's 500g${s.flags.goldenKite ? '' : ''}, and ${s.tally.kiteWins ? 'my respect, again' : 'my Golden Kite. Hang it somewhere windy'}.` : `${score} points. Not bad! The wind likes you. It just likes me more.`, { sub: 'Kite flier' });
  if (win) s.tally.kiteWins = (s.tally.kiteWins || 0) + 1;
}
export const kiteRunning = () => !!kite;

// ======================= MONSTER SANCTUARY =======================
const HELPERS: Record<string, string> = { puff: 'sweeps weeds from your farm', crab: 'digs up little treasures', shard: 'polishes your quartz into amethyst', wisp: 'gathers stardust at night' };
export function adopt(g: Game, type: string) {
  const s = g.s; if (!s.flags.sanctuary || !HELPERS[type]) return;
  const sc = (s.flags.sanct = s.flags.sanct || {}); if ((sc[type] || 0) >= 3) return;
  sc[type] = (sc[type] || 0) + 1;
  g.ui.toast(`🏞️ The calmed ${CODEX[type]?.name || type} follows you home to the sanctuary on the mountain.`);
}
export function sanctuaryMorning(g: Game, lines: string[]) {
  const s = g.s, sc = s.flags.sanct; if (!s.flags.sanctuary || !sc) return;
  const farm = g.world.get('farm'); const did: string[] = [];
  if (sc.puff) { let k = 0; for (const o of [...farm.objs]) if (o.kind === 'weed' && k < sc.puff * 3) { farm.remove(o); k++; } if (k) did.push(`dust puffs swept away ${k} weeds`); }
  if (sc.crab) { for (let i = 0; i < sc.crab; i++) if (Math.random() < 0.3) { const id = ['clay', 'old_coin', 'arrowhead', 'pearl', 'coral'][Math.floor(Math.random() * 5)]; s.mail.push({ from: 'The Sanctuary', text: 'A crab left this on the sanctuary doorstep, very pleased with itself.', gift: [id, 1] }); did.push(`a crab dug up a ${itemName(id).toLowerCase()} (it's in your mailbox)`); } }
  if (sc.shard && g.has('quartz') && Math.random() < 0.5) { g.removeItem('quartz', 1); g.addItem('amethyst', 1, true); did.push('a crystal shard polished a quartz into amethyst'); }
  if (sc.wisp && (s.day - 1) % 7 === 0) { g.addItem('stardust', sc.wisp, true); did.push(`wisps gathered ${sc.wisp} stardust`); }
  if (did.length) lines.push(`🏞️ Sanctuary helpers: ${did.join('; ')}.`);
}
export function openSanctuary(g: Game) {
  const s = g.s, sc = s.flags.sanct || {};
  const body = g.ui.openPanel('sanct', '🏞️ Monster Sanctuary');
  body.appendChild(el('div', 'note', 'Calmed monsters live here now (up to three of each kind) and help out around your farm each morning.'));
  const types = Object.keys(HELPERS);
  for (const t of types) body.appendChild(el('div', 'note', `<b>${esc(CODEX[t]?.name || t)}</b> × ${sc[t] || 0}<br><small>${(sc[t] || 0) ? `Each one ${HELPERS[t]}.` : `Calm one with ${itemName(CODEX[t]?.likes || '')} to invite it.`}</small>`));
}
export function interact(g: Game, o: Obj): boolean {
  switch (o.kind) {
    case 'trenchgate': trenchGate(g); return true;
    case 'crater': crater(g, o); return true;
    case 'kiteflier': kiteContest(g); return true;
    case 'sanct': openSanctuary(g); return true;
    case 'vent': g.ui.toast('A hydrothermal vent. Warm water shimmers up from somewhere very deep.'); return true;
  }
  return false;
}
void news;

import type { Game } from './game';
import type { Obj } from '../world/map';
import type { Enemy } from './entities';
import { ENEMY_STATS } from './entities';
import { ARTIFACT_IDS, MUSEUM_IDS, ITEMS, itemName } from '../data/items';
import { hash2 } from '../core/rng';
import { absDay } from './state';
import { TS } from '../render/renderer';

// ======================= MINE CARTS =======================
const STOPS: Record<string, { map: string; label: string }> = { farm: { map: 'farm', label: 'Your Farm' }, town: { map: 'town', label: 'Town (by the Museum)' }, beach: { map: 'beach', label: 'The Beach' }, mountain: { map: 'mountain', label: 'The Mines (Mount Hollow)' } };
export function rideCart(g: Game, o: Obj) {
  if (!g.s.minecartLvl) { g.ui.dialog('', 'An old mine cart on rusted rails. The line once ran between the farm, town, beach and mines. Bertram at Oakhart Builds could repair it.'); return; }
  const here = o.data.stop;
  const opts = Object.entries(STOPS).filter(([k]) => k !== here).map(([k, v]) => ({ label: `🛒 ${v.label}`, fn: () => {
    const dest = g.world.get(v.map).objs.find((x) => x.kind === 'minecart');
    if (!dest) return;
    g.warpTo(v.map, dest.x, dest.y + 1, 0, 'ladder');
  } }));
  g.ui.choiceList('Mine Cart: where to?', opts);
}

// ======================= CRITTERS & THE BUG NET =======================
export interface Critter { kind: string; x: number; y: number; vx: number; vy: number; t: number; }
export function spawnCritters(g: Game) {
  g.critters = [];
  const m = g.map, s = g.s;
  if (!m.outdoor || m.kind === 'ocean' || s.weather === 'rain' || s.weather === 'storm' || s.season === 3) return;
  const night = s.time >= 1200 || s.time < 360;
  const kind = night ? (s.season === 1 || s.season === 0 ? 'firefly' : null) : s.season < 2 ? 'butterfly' : null;
  if (!kind || !['farm', 'forest', 'town', 'mountain', 'beach'].includes(m.id)) return;
  const n = night ? 14 : 7;
  for (let i = 0; i < n; i++) g.critters.push({ kind, x: Math.random() * m.w * TS, y: Math.random() * m.h * TS, vx: 0, vy: 0, t: Math.random() * 10 });
}
export function updateCritters(g: Game, dt: number) {
  for (const c of g.critters) {
    c.t += dt;
    c.vx += (Math.sin(c.t * 1.3 + c.x * 0.01) * 20 - c.vx) * dt; c.vy += (Math.cos(c.t * 1.1 + c.y * 0.01) * 14 - c.vy) * dt;
    const dx = c.x - g.player.x, dy = c.y - (g.player.y - 12), d = Math.hypot(dx, dy);
    if (d < 30 && c.kind === 'butterfly') { c.vx += (dx / d) * 60 * dt; c.vy += (dy / d) * 60 * dt; }
    c.x += c.vx * dt; c.y += c.vy * dt;
  }
}
export function netSwing(g: Game) {
  const [dx, dy] = [[0, 1], [-1, 0], [1, 0], [0, -1]][g.player.dir];
  const hx = g.player.x + dx * 16, hy = g.player.y - 12 + dy * 16;
  const hit = g.critters.find((c) => Math.hypot(c.x - hx, c.y - hy) < 16);
  if (!hit) return;
  g.critters.splice(g.critters.indexOf(hit), 1);
  g.addItem(hit.kind, 1); g.audio.sfx('pickup');
  g.spawnParticles(hit.x, hit.y, hit.kind === 'firefly' ? '#e8ff7a' : '#ffb03a', 8, 30);
}

// ======================= OWL RIDDLES =======================
const RIDDLES: [string, string[], number][] = [
  ['What has roots nobody sees, is taller than trees, up, up it goes, and yet never grows?', ['A mountain', 'A beanstalk', 'A lighthouse'], 0],
  ['The more you take, the more you leave behind. What am I?', ['Footsteps', 'Turnips', 'Gold'], 0],
  ['I have keys but open no locks. I have space but no room. You can enter but not go inside.', ['A keyboard', 'A barn', 'A library'], 0],
  ['What runs but never walks, has a mouth but never talks?', ['A river', 'A goose', 'The Mayor'], 0],
  ['I am light as a feather, yet the strongest farmer cannot hold me for long.', ['Breath', 'A chicken', 'A sunbell'], 0],
  ['What has a head and a tail but no body?', ['A coin', 'A tadpole', 'A comet'], 0],
  ['I go up when the rain comes down. What am I?', ['An umbrella', 'A frog', 'A kite'], 0],
  ['What can fill a whole room but takes up no space?', ['Light', 'Hay', 'Furniture'], 0],
];
export function owlPresent(g: Game) { return g.map.id === 'forest' && g.s.time >= 1320 && g.s.season !== 3 && g.s.weather !== 'storm'; }
export function owlRiddle(g: Game) {
  const s = g.s;
  if (s.flags.owlNight === absDay(s)) { g.ui.toast('The owl blinks at you slowly. One riddle a night, it seems to say.'); return; }
  s.flags.owlNight = absDay(s);
  const [q, answers, right] = RIDDLES[(absDay(s) + s.seed) % RIDDLES.length];
  const order = [0, 1, 2].sort(() => Math.random() - 0.5);
  g.ui.dialog('The Wise Owl', ['Hoo. Hoooo. A riddle for a wanderer:', q], { choices: order.map((i) => ({ label: answers[i], fn: () => {
    if (i === right) { const prize = ['stardust', 'mystery_relic', 'moonpetal_seed', 'amethyst'][absDay(s) % 4]; g.addItem(prize, 1); g.audio.sfx('solve'); g.ui.dialog('The Wise Owl', 'Hoo! Correct. Take this, from the moon.'); }
    else { g.audio.sfx('wrong'); g.ui.dialog('The Wise Owl', "Hoo-hoo. No. Come back tomorrow night. I'll be here. I'm always here. It's an owl thing."); }
  } })) });
}

// ======================= SEA WEATHER =======================
/** Rain and storms push your boat about; some days are foggy. */
export function seaWind(g: Game, dt: number) {
  const w = g.s.weather;
  if (w !== 'rain' && w !== 'storm') return;
  const strength = w === 'storm' ? 28 : 10;
  const gust = Math.sin(g.time * 0.7) * 0.5 + 0.5;
  g.player.vx += strength * (0.6 + gust) * dt; g.player.vy += Math.sin(g.time * 0.4) * strength * 0.4 * dt;
}
export function isFoggy(g: Game) { return g.map.kind === 'ocean' && g.s.weather !== 'storm' && hash2(absDay(g.s), 77, g.s.seed) < 0.28; }

// ======================= THE STONE KING (floor 50 boss) =======================
export function bossThink(g: Game, e: Enemy, dt: number) {
  e.wander -= dt;
  if (e.wander <= 0) {
    e.wander = 4 + Math.random() * 2;
    // summon dust puffs, then charge
    for (let k = 0; k < 2; k++) {
      const st = ENEMY_STATS.puff;
      g.enemies.push({ type: 'puff', x: e.x + (k ? 30 : -30), y: e.y, hp: st.hp, maxHp: st.hp, speed: st.speed, dmg: st.dmg, hurt: 0, kx: 0, ky: 0, wander: 0, wx: 0, wy: 0 });
    }
    const dx = g.player.x - e.x, dy = g.player.y - e.y, d = Math.hypot(dx, dy) || 1;
    e.kx = (dx / d) * 180; e.ky = (dy / d) * 180; g.shake = 0.4; g.audio.sfx('hit');
  }
}
export function bossDefeated(g: Game, e: Enemy) {
  const s = g.s; s.flags.bossDefeated = true;
  const m = g.map; const tx = Math.floor(e.x / TS), ty = Math.floor(e.y / TS);
  if (m.free(tx, ty)) m.add('chest', tx, ty, { data: { id: 'boss_chest', loot: [['stone_crown', 1], ['prismatic_shard', 1], ['gold', 10], ['emerald', 2]] } });
  if (m.free(tx, ty - 2)) { m.add('ladder', tx, ty - 2, { solid: false }); m.meta.ladder = true; }
  g.shake = 1; g.fireworksT = 2; g.audio.sfx('solve');
  g.addGossip('boss');
  g.ui.dialog('', ['The Stone King crumbles into a pile of glittering gravel. Somewhere far above, Old Hob probably sneezes.', 'A treasure chest rises from the rubble!']);
}

// ======================= MORTIMER IDENTIFIES RELICS =======================
export function identifyRelic(g: Game): boolean {
  if (g.held()?.id !== 'mystery_relic') return false;
  g.removeItem('mystery_relic', 1);
  const undonated = ARTIFACT_IDS.filter((id) => !g.s.museum[MUSEUM_IDS.indexOf(id)]);
  const r = Math.random();
  const id = r < 0.7 && undonated.length ? undonated[Math.floor(Math.random() * undonated.length)] : r < 0.85 ? 'old_coin' : r < 0.95 ? 'amethyst' : 'prismatic_shard';
  g.audio.sfx('solve');
  g.ui.dialog('Old Mortimer', [`*peers through his spectacles* Hmm, hmm. A little magic polish... There! It's ${/^[aeiou]/i.test(itemName(id)) ? 'an' : 'a'} ${itemName(id)}!`, ITEMS[id].desc || 'Fascinating.'], { portrait: '_', onClose: () => g.addItem(id, 1) });
  return true;
}

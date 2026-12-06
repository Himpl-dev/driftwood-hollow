// Adventure, part 3: the underwater kingdom (on your serpent's back), the hot-air balloon to the sky
// islands, night-time lighthouse rescues, the mountain fossil dig, the monster codex (with monsters you can
// calm instead of fight) and the constellation puzzle that reveals the last secret creature.
import type { Game } from './game';
import type { Obj } from '../world/map';
import { ITEMS, FOSSIL_PARTS, itemName } from '../data/items';
import { ENEMY_STATS, Enemy } from './entities';
import { absDay } from './state';
import { TS } from '../render/renderer';
import { el, esc } from './ui';
import { news } from './town3';
import { itemIconURL } from '../render/art';

// ======================= THE UNDERWATER KINGDOM =======================
/** A friendly serpent that has been fed 6 times trusts you completely and offers a ride down. */
export function serpentTalk(g: Game): boolean {
  const sp = g.serpent, s = g.s, p = g.player;
  if (!sp || g.map.kind !== 'ocean' || !s.flags.serpentFriend || Math.hypot(sp.x - p.x, sp.y - p.y) > 60) return false;
  const name = s.flags.serpentName || 'Your serpent';
  const h = g.held();
  if (h && ITEMS[h.id].cat === 'fish' && (s.flags.serpentFed || 0) < 6) {
    if (s.flags.serpentDay === absDay(s)) { g.ui.toast(`${name} has eaten today, but thanks you with a happy rumble.`); return true; }
    g.removeItem(h.id, 1); s.flags.serpentDay = absDay(s); s.flags.serpentFed = (s.flags.serpentFed || 0) + 1; g.audio.sfx('splash');
    g.spawnParticles(sp.x, sp.y - 16, '#e0f4ff', 10, 40);
    if (s.flags.serpentFed >= 6) g.ui.dialog('', [`${name} gulps the fish, then dips its great head under the water and looks back at you. Again. And again.`, `It wants to show you something down below. ${name} trusts you completely now.`]);
    else g.ui.toast(`${name} loves you a little more. (${s.flags.serpentFed}/6 feeds to full trust)`);
    return true;
  }
  if ((s.flags.serpentFed || 0) < 6) return false;
  g.ui.dialog('', `${name} lowers its neck beside the boat like a ramp. Down below, a faint teal glow pulses... the underwater kingdom!`, { choices: [
    { label: `Ride ${name} down to the kingdom`, fn: () => enterKingdom(g) }, { label: 'Not today' },
  ] });
  return true;
}
export function enterKingdom(g: Game) {
  const pt = g.ptile();
  g.diveReturn = { map: 'ocean', x: pt.x, y: pt.y }; g.oxygen = 60;
  g.warpTo('kingdom', -1, -1, 3, 'splash');
  if (!g.s.flags.kingdomSeen) { g.s.flags.kingdomSeen = true; setTimeout(() => g.ui.dialog('', ['You slide off the serpent\'s back into a city of coral and light. The serpent\'s magic lets you breathe here as long as you like.', 'Merfolk peer at you from behind kelp curtains. A coral gate blocks the way to the palace.']), 900); }
}
function clamOrder(s: any) { const o = [0, 1, 2, 3, 4]; let k = s.seed; for (let i = 4; i > 0; i--) { k = (k * 9301 + 49297) % 233280; const j = k % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; }
/** Called every frame: the clams sing their order in turn (it's the puzzle's hint). */
export function tick(g: Game, dt: number) {
  const m = g.map; if (m.id !== 'kingdom' || g.s.flags.kingdomGate) return;
  m.meta.hintT = (m.meta.hintT || 0) + dt;
  const order = clamOrder(g.s), step = Math.floor(m.meta.hintT / 0.9) % 8;
  for (const o of m.objs) if (o.kind === 'clamlight') o.data.hint = step < 5 && order[step] === o.data.i && !o.data.lit;
  if (m.objs.some((o) => o.kind === 'reefgate') && g.s.flags.kingdomGate) for (const o of [...m.objs]) if (o.kind === 'reefgate') m.remove(o);
}
export function onEnter(g: Game) {
  const m = g.map, s = g.s;
  if (m.id === 'kingdom' && s.flags.kingdomGate) for (const o of [...m.objs]) if (o.kind === 'reefgate') m.remove(o);
  if (m.meta.enemies || g.enemies.length) for (const e of g.enemies) seen(s, e.type);
}
/** Swimming over a current sweeps you along. */
export function onStep(g: Game, x: number, y: number) {
  const o = g.map.objAt(x, y);
  if (o?.kind !== 'current') return;
  const [dx, dy] = [[0, 1], [-1, 0], [1, 0], [0, -1]][o.data.dir || 0];
  g.player.vx = dx * 150; g.player.vy = dy * 150;
  if (!g.s.flags.toldCurrent) { g.s.flags.toldCurrent = true; g.ui.toast('A strong current sweeps you back! Look for a gap in the swirling water.'); }
}

// ======================= BALLOON & SKY ISLANDS =======================
export function placeBalloon(g: Game): boolean {
  const m = g.map, t = g.target!;
  if (m.id !== 'farm') { g.ui.toast('Set the balloon down on your farm, somewhere with room (2 tiles wide).'); return true; }
  if (m.objs.some((o) => o.kind === 'balloon')) { g.ui.toast('Your balloon is already on the farm.'); return true; }
  if (!m.free(t.x, t.y, 2, 1)) { g.ui.toast('The balloon needs two clear tiles side by side.'); return true; }
  m.add('balloon', t.x, t.y, { w: 2, h: 1, data: {} }); g.removeItem('balloon', 1); g.audio.sfx('solve');
  g.s.flags.balloonAt = { x: t.x, y: t.y + 1 };
  g.ui.toast('Your hot-air balloon is ready! On a clear day (sunny, 6am–6pm), climb in to visit the sky islands.');
  return true;
}
export const skySeed = (s: any) => absDay(s) * 31 + (s.seed % 997);
export function balloon(g: Game, o: Obj) {
  const s = g.s;
  if (o.data?.sky) {
    const at = s.flags.balloonAt || { x: 30, y: 14 };
    return g.ui.dialog('', 'Drift back down to the farm?', { choices: [{ label: 'Fly home', fn: () => g.warpTo('farm', at.x, at.y, 0, '') }, { label: 'Stay a while' }] });
  }
  if (s.weather === 'sun' && s.time >= 360 && s.time < 1080 && ['clear', 'rainbow', 'windy', 'clear', 'storm', 'windy'][Math.abs(skySeed(s)) % 6] === 'storm') return g.ui.toast('Storm clouds are piled high above the sky islands today. Not even the balloon will go up there.');
  if (s.weather !== 'sun' || s.time < 360 || s.time >= 1080) return g.ui.toast(s.weather !== 'sun' ? 'Too cloudy and blustery to fly today. The balloon needs a clear sky.' : "It's too dark to fly. The balloon goes up between 6am and 6pm.");
  g.ui.dialog('', 'The burner roars and the basket tugs at its ropes. Fly up to the sky islands? (Different islands every day.)', { choices: [{ label: 'Up, up and away!', fn: () => { s.tally.skyTrips = (s.tally.skyTrips || 0) + 1; if (s.tally.skyTrips === 1) g.addGossip('sky'); g.warpTo(`sky:${skySeed(s)}`, -1, -1, 3, 'whistle'); } }, { label: 'Not now' }] });
}
export function skyChest(g: Game, o: Obj) {
  const s = g.s, k = 'skychest_' + o.data.id;
  if (s.flags[k]) return g.ui.toast("It's empty. The sky keeps its secrets for tomorrow.");
  s.flags[k] = true; o.data.open = true; g.audio.sfx('solve');
  const r = Math.random();
  const loot: [string, number][] = r < 0.05 ? [['prismatic_shard', 1]] : r < 0.35 ? [['starfruit_vine_seed', 2], ['cloud_cotton', 2]] : r < 0.65 ? [['gold', 4], ['stardust', 1]] : [['sky_plum', 3], ['cloud_cotton', 3]];
  for (const [id, n] of loot) g.addItem(id, n);
}

// ======================= LIGHTHOUSE RESCUES =======================
const BOATS = ['The Wandering Kipper', 'Saucy Sue', 'The Nine Gulls', 'Barnacle Belle', 'Little Nimbus', 'The Damp Duchess', 'Second Breakfast', 'The Unsinkable II', 'Pickle', 'The Stout Heart'];
interface RBoat { ang: number; dist: number; found: number; left: number; done: 0 | 1 | -1; name: string; }
export let rescue: { beam: number; boats: RBoat[]; raf: number; last: number; keys: Set<string>; off: () => void } | null = null;
export function rescueAvailable(g: Game) { const s = g.s; return !!s.flags.lampLit && s.time >= 1200 && s.time < 1500 && s.flags.rescueNight !== absDay(s); }
export function lampInteract(g: Game): boolean {
  const s = g.s;
  if (!s.flags.lampLit) return false;
  if (!rescueAvailable(g)) {
    g.ui.dialog('', [`The great lamp burns bright, its beam sweeping the dark sea.`, s.logbook.length ? `Your logbook: ${s.logbook.length} boat${s.logbook.length > 1 ? 's' : ''} guided home. Latest: ${s.logbook[s.logbook.length - 1].boat}.` : 'On foggy nights (8pm to 1am), boats sometimes get lost out there. You could guide them home from here.']);
    return true;
  }
  g.ui.dialog('Isolde', "{player}! A foghorn, out past the reef. Boats are lost in the fog! Turn the lamp to find them, then hold the beam on each one until it sees the way home.", { portrait: '_', choices: [{ label: 'Take the lamp', fn: () => startRescue(g) }, { label: 'Not tonight' }] });
  return true;
}
export function startRescue(g: Game) {
  const s = g.s; s.flags.rescueNight = absDay(s);
  const n = 3 + (s.logbook.length > 6 ? 1 : 0);
  const boats: RBoat[] = Array.from({ length: n }, (_, i) => ({ ang: -1.1 + Math.random() * 2.2, dist: 0.55 + Math.random() * 0.35, found: 0, left: 22 + i * 4, done: 0, name: BOATS[(absDay(s) * 3 + i * 7 + s.logbook.length) % BOATS.length] }));
  const body = g.ui.openPanel('lighthouse', '🗼 Guide the boats home');
  body.innerHTML = '<small>Turn the lamp with ◀ ▶ (or A / D, arrow keys). Hold the beam on a boat for 3 seconds to guide it home. Boats in the fog are hard to see until the light finds them.</small>';
  const cv = document.createElement('canvas'); cv.width = 360; cv.height = 220; cv.style.cssText = 'width:100%;max-width:540px;image-rendering:pixelated;display:block;margin:6px auto;border-radius:8px'; cv.setAttribute('aria-label', 'Lighthouse beam game');
  body.appendChild(cv);
  const ctl = el('div'); ctl.style.cssText = 'display:flex;gap:8px;justify-content:center';
  const keys = new Set<string>();
  const hold = (k: string) => { const b = el('button', 'btn', k === 'l' ? '◀ Turn left' : 'Turn right ▶') as HTMLButtonElement; b.onpointerdown = () => keys.add(k); b.onpointerup = b.onpointerleave = () => keys.delete(k); return b; };
  ctl.append(hold('l'), hold('r')); body.appendChild(ctl);
  const kd = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (k === 'a' || k === 'arrowleft') keys.add('l'); if (k === 'd' || k === 'arrowright') keys.add('r'); };
  const ku = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (k === 'a' || k === 'arrowleft') keys.delete('l'); if (k === 'd' || k === 'arrowright') keys.delete('r'); };
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  rescue = { beam: 0, boats, raf: 0, last: performance.now(), keys, off: () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); } };
  const c = cv.getContext('2d')!;
  const frame = (now: number) => {
    if (!rescue) return;
    if (g.ui.panelKind !== 'lighthouse') { finishRescue(g); return; }
    const dt = Math.min(0.05, (now - rescue.last) / 1000); rescue.last = now;
    stepRescue(dt);
    drawRescue(c, cv.width, cv.height, now / 1000);
    if (rescue.boats.every((b) => b.done)) { finishRescue(g); return; }
    rescue.raf = requestAnimationFrame(frame);
  };
  rescue.raf = requestAnimationFrame(frame);
}
/** Advance the rescue simulation (exposed for tests). */
export function stepRescue(dt: number) {
  if (!rescue) return;
  if (rescue.keys.has('l')) rescue.beam = Math.max(-1.3, rescue.beam - dt * 1.2);
  if (rescue.keys.has('r')) rescue.beam = Math.min(1.3, rescue.beam + dt * 1.2);
  for (const b of rescue.boats) {
    if (b.done) continue;
    b.left -= dt; b.ang = Math.max(-1.15, Math.min(1.15, b.ang + Math.sin(performance.now() / 900 + b.dist * 10) * dt * 0.025)); // boats meander, but always within the lamp's reach
    if (Math.abs(b.ang - rescue.beam) < 0.13) b.found += dt; else b.found = Math.max(0, b.found - dt * 0.3);
    if (b.found >= 3) b.done = 1; else if (b.left <= 0) b.done = -1;
  }
}
function drawRescue(c: CanvasRenderingContext2D, W: number, H: number, t: number) {
  const r = rescue!; const ox = W / 2, oy = H - 8, R0 = H - 20;
  c.fillStyle = '#0b1830'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect((i * 97) % W, (i * 53) % (H / 3), 1, 1); }
  c.fillStyle = '#123a5a'; c.fillRect(0, H / 3, W, H);
  // beam
  const g2 = c.createRadialGradient(ox, oy, 4, ox, oy, R0 * 1.1); g2.addColorStop(0, 'rgba(255,240,170,0.75)'); g2.addColorStop(1, 'rgba(255,240,170,0)');
  c.fillStyle = g2; c.beginPath(); c.moveTo(ox, oy); c.arc(ox, oy, R0 * 1.1, -Math.PI / 2 + r.beam - 0.13, -Math.PI / 2 + r.beam + 0.13); c.closePath(); c.fill();
  // fog
  for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(200,215,230,0.12)'; c.beginPath(); c.ellipse(((i * 61 + t * 12) % (W + 80)) - 40, H / 3 + 20 + (i * 23) % (H / 2), 70, 18, 0, 0, Math.PI * 2); c.fill(); }
  for (const b of r.boats) {
    const bx = ox + Math.sin(b.ang) * R0 * b.dist, by = oy - Math.cos(b.ang) * R0 * b.dist;
    const lit = Math.abs(b.ang - r.beam) < 0.25;
    c.globalAlpha = b.done === 1 ? 0.35 : b.done === -1 ? 0.15 : lit ? 1 : 0.22 + 0.1 * Math.sin(t * 3 + b.ang * 5);
    c.fillStyle = '#6a4a2a'; c.fillRect(bx - 7, by, 14, 4); c.fillStyle = '#f0e8d0'; c.fillRect(bx - 1, by - 9, 2, 9); c.fillRect(bx, by - 9, 6, 6);
    c.globalAlpha = 1;
    if (!b.done && b.found > 0) { c.fillStyle = '#ffe9a0'; c.fillRect(bx - 8, by + 7, 16 * (b.found / 3), 2); }
    if (b.done === 1) { c.fillStyle = '#9aff8a'; c.font = '9px sans-serif'; c.fillText('✓', bx - 3, by - 12); }
  }
  c.fillStyle = '#f4f4f0'; c.fillRect(ox - 6, oy - 14, 12, 14); c.fillStyle = '#c04a3a'; c.fillRect(ox - 6, oy - 10, 12, 3); c.fillStyle = '#ffe9a0'; c.fillRect(ox - 3, oy - 18, 6, 4);
}
export function finishRescue(g: Game) {
  if (!rescue) return;
  cancelAnimationFrame(rescue.raf); rescue.off();
  const saved = rescue.boats.filter((b) => b.done === 1), lost = rescue.boats.length - saved.length;
  rescue = null;
  if (g.ui.panelKind === 'lighthouse') g.ui.closePanel();
  const s = g.s;
  for (const b of saved) s.logbook.push({ day: absDay(s), boat: b.name });
  const pay = saved.length * 250; s.gold += pay; s.stats.earned += pay;
  if (saved.length) { g.addPts('isolde', 40 * saved.length); s.mail.push({ from: `Captain of ${saved[0].name}`, text: `Dear Lighthouse Keeper's Friend,\nWe were lost in the fog until your beam found us. Please accept this small thanks from the whole crew.\n— The ${saved[0].name}`, gift: ['tuna', 2] }); }
  if (s.logbook.length >= 10 && !s.flags.logbookGift) { s.flags.logbookGift = true; g.addItem('logbook', 1, true); g.ui.toast('Isolde gives you a copy of the Lighthouse Logbook for your shelf!'); }
  g.audio.sfx(saved.length ? 'solve' : 'fail');
  g.ui.dialog('Isolde', saved.length ? `${saved.map((b) => b.name).join(', ')} ${saved.length > 1 ? 'are' : 'is'} safe in harbour!${lost ? ` ${lost} drifted off, but they'll find their way at dawn.` : ''} The harbourmaster sends ${pay}g. I've written it all in the logbook.` : "They drifted past us in the fog. Don't worry, they'll limp home at sunrise. We'll do better next time.", { portrait: '_' });
}

// ======================= FOSSIL DIG =======================
export function digFossil(g: Game, o: Obj) {
  const s = g.s;
  if (o.data.dug) { g.ui.toast('You already dug here today. The site needs a night to settle.'); return; }
  o.data.dug = true; g.spawnParticles(o.x * TS + 8, o.y * TS + 8, '#a08060', 8);
  const have = (id: string) => g.has(id) || s.flags.skeleton || (s.flags.fossilsGiven || []).includes(id);
  const missing = FOSSIL_PARTS.filter((id) => !have(id));
  const r = Math.random();
  if (r < 0.32 && missing.length) { const id = missing[Math.floor(Math.random() * missing.length)]; g.addItem(id); g.audio.sfx('solve'); g.floater(g.player.x, g.player.y - 30, `${itemName(id)}!`, '#ffe9a0'); s.tally.fossils = (s.tally.fossils || 0) + 1; return; }
  const id = r < 0.45 ? 'arrowhead' : r < 0.6 ? 'fossil_shell' : r < 0.8 ? 'clay' : 'stone';
  g.addItem(id);
}
export function fossilTalk(g: Game): boolean {
  const s = g.s;
  if (s.flags.skeleton) return false;
  const given: string[] = (s.flags.fossilsGiven = s.flags.fossilsGiven || []);
  const now = FOSSIL_PARTS.filter((id) => g.has(id) && !given.includes(id));
  if (!now.length) return false;
  for (const id of now) { g.removeItem(id, 1); given.push(id); }
  if (given.length < FOSSIL_PARTS.length) {
    g.ui.dialog('Old Mortimer', `*peers through three pairs of spectacles* Ooh! ${now.map(itemName).join(', ')}! I'll lay ${now.length > 1 ? 'them' : 'it'} out on the table. That's ${given.length} of ${FOSSIL_PARTS.length} bones. Keep digging at the mountain site!`, { portrait: '_' });
    return true;
  }
  s.flags.skeleton = true; s.gold += 3000; s.stats.earned += 3000; g.addItem('fossil_skeleton', 1, true); g.audio.sfx('solve'); g.addGossip('skeleton');
  news(g, 'A complete skeleton of a long-extinct "Hollowsaurus" is now on display at the museum, dug up by our very own farmer!');
  g.ui.dialog('Old Mortimer', ['ALL SIX! *the bones click together with a puff of purple smoke* Behold: the Hollowsaurus! Extinct for sixty million years. Or possibly just shy.', "The museum will display it in the main hall. Here: 3,000g from the museum fund, and a little model for your own shelf."], { portrait: '_' });
  return true;
}

// ======================= MONSTER CODEX =======================
export const CODEX: Record<string, { name: string; where: string; desc: string; likes?: string; gift?: string }> = {
  puff: { name: 'Dust Puff', where: 'Mines, floors 1–14', desc: 'A grumpy ball of dust. Mostly sneezes. Actually quite lonely.', likes: 'sap', gift: 'coal' },
  snapper: { name: 'Rock Snapper', where: 'Mines, floors 5–14', desc: 'A crab-shaped rock that bites ankles. Considers itself a rock first, crab second.' },
  crab: { name: 'Beach Crab', where: 'Islands and dives', desc: 'Sideways and proud of it. Loves a snack.', likes: 'seaweed', gift: 'pearl' },
  frostsnap: { name: 'Frost Snapper', where: 'Frozen Caves', desc: 'Like a Rock Snapper, but chilly about it.' },
  imp: { name: 'Lava Imp', where: 'Lava Caverns', desc: 'Cackles. Throws tantrums. Throws everything else too.' },
  magma: { name: 'Magma Blob', where: 'Lava Caverns', desc: 'A wobbling glob of molten rock. Do not hug.' },
  shard: { name: 'Crystal Shard', where: 'Crystal Grottoes', desc: 'A living crystal that rings like a bell when happy. Rarely happy.', likes: 'quartz', gift: 'amethyst' },
  golem: { name: 'The Stone King', where: 'Mines, floor 50', desc: 'Ruler of the deep. Wears a crown. Lost it to you, probably.' },
  wisp: { name: 'Sunken Wisp', where: 'The Sunken City', desc: 'A ghostly glow that drifts through drowned streets. It just wants a little light.', likes: 'firefly', gift: 'stardust' },
};
function seen(s: any, type: string) { const c = (s.codex[type] = s.codex[type] || { seen: 0, killed: 0, calmed: 0 }); c.seen++; }
export function onKill(g: Game, e: Enemy) { const c = (g.s.codex[e.type] = g.s.codex[e.type] || { seen: 1, killed: 0, calmed: 0 }); c.killed++; }
/** Interact near a calmable monster while holding what it likes: it calms down, leaves a gift and wanders off happy. */
export function calmEnemy(g: Game): boolean {
  const p = g.player, h = g.held();
  const e = g.enemies.find((x) => Math.hypot(x.x - p.x, x.y - p.y) < 26);
  if (!e) return false;
  const info = CODEX[e.type];
  const tt = g.target; const busy = tt && g.map.objAt(tt.x, tt.y);
  if (h?.id !== info?.likes && busy) return false; // let ladders, chests and rocks work as usual
  if (!info?.likes) { g.ui.toast(`The ${info?.name || 'monster'} doesn't look like it wants to make friends.`); return true; }
  if (h?.id !== info.likes) { const c = g.s.codex[e.type]; g.ui.toast(c && (c.seen >= 3 || c.killed >= 3) ? `The ${info.name} sniffs at you hopefully. It seems to want ${itemName(info.likes)}.` : `The ${info.name} eyes you warily. Maybe it wants something?`); return true; }
  g.removeItem(info.likes, 1);
  g.enemies.splice(g.enemies.indexOf(e), 1);
  g.spawnParticles(e.x, e.y - 8, '#ff8ab0', 14, 40); g.audio.sfx('heart');
  if (info.gift && Math.random() < (info.gift === 'pearl' || info.gift === 'stardust' ? 0.4 : 0.8)) g.addItem(info.gift);
  const c = (g.s.codex[e.type] = g.s.codex[e.type] || { seen: 1, killed: 0, calmed: 0 }); c.calmed++;
  g.s.tally.calmed = (g.s.tally.calmed || 0) + 1;
  calmHooks.forEach((f) => f(g, e.type));
  g.floater(e.x, e.y - 20, 'Calmed ♥', '#ffb0d0');
  return true;
}
export const calmHooks: ((g: Game, type: string) => void)[] = [];
export const throneHooks: ((g: Game) => boolean)[] = [];
export function openCodex(g: Game) {
  const s = g.s;
  const body = g.ui.openPanel('codex', '📖 Monster Codex');
  body.appendChild(el('div', 'note', 'Every creature you meet in the mines, the sea and the sunken city. Some can be <b>calmed</b> instead of fought: hold what they like and interact (E) beside them. They leave a little gift.'));
  for (const [type, info] of Object.entries(CODEX)) {
    const c = s.codex[type];
    if (!c) { body.appendChild(el('div', 'note', `<b>???</b><br><small>Not met yet. Somewhere: ${esc(info.where)}.</small>`)); continue; }
    const st = ENEMY_STATS[type];
    const likes = info.likes ? (c.seen >= 3 || c.killed >= 3 || c.calmed ? `Calm it with: <b>${esc(itemName(info.likes))}</b> <img class="icon" style="width:16px;height:16px" src="${itemIconURL(info.likes)}" alt="">` : 'Can be calmed... but with what? (Meet it a few more times.)') : 'Cannot be calmed.';
    body.appendChild(el('div', 'note', `<b>${esc(info.name)}</b> <small>· ${esc(info.where)} · HP ${st?.hp ?? '?'}</small><br><small>${esc(info.desc)}</small><br><small>Met ${c.seen} · defeated ${c.killed} · calmed ${c.calmed} · ${likes}</small>`));
  }
}

// ======================= CONSTELLATIONS =======================
export const CONSTELLATIONS: { id: string; name: string; stars: [number, number][]; edges: [number, number][] }[] = [
  { id: 'plough', name: 'The Plough', stars: [[0.1, 0.3], [0.2, 0.32], [0.3, 0.3], [0.38, 0.36], [0.4, 0.5], [0.52, 0.52], [0.54, 0.38]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { id: 'goose', name: 'The Goose', stars: [[0.62, 0.18], [0.7, 0.26], [0.78, 0.3], [0.86, 0.26], [0.74, 0.4]], edges: [[0, 1], [1, 2], [2, 3], [2, 4]] },
  { id: 'lantern', name: 'The Lantern', stars: [[0.2, 0.62], [0.28, 0.58], [0.3, 0.72], [0.22, 0.76], [0.25, 0.5]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 1]] },
  { id: 'kettle', name: 'The Kettle', stars: [[0.45, 0.7], [0.55, 0.68], [0.58, 0.8], [0.44, 0.82], [0.62, 0.64]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [1, 4]] },
  { id: 'serpent', name: 'The Serpent', stars: [[0.68, 0.6], [0.74, 0.66], [0.8, 0.62], [0.86, 0.7], [0.92, 0.66]], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { id: 'sprout', name: 'The Sprout', stars: [[0.05, 0.88], [0.1, 0.8], [0.06, 0.72], [0.15, 0.74]], edges: [[0, 1], [1, 2], [1, 3]] },
];
/** Each constellation tells a short story when it is completed. */
export const LORE: Record<string, string> = {
  plough: 'The Plough: the first farmer of the Hollow worked the land so hard that the stars lent her a plough. She ploughed the sky once a year, and that is why the Milky Way is in rows.',
  goose: "The Goose: a goose once chased a mayor all the way into the sky. The mayor came back down. The goose decided it liked the view. Hence the town policy.",
  lantern: "The Lantern: an old keeper hung her lamp in the sky when her lighthouse fell into the sea, so ships would always have a light to steer by. Isolde says she's met her.",
  kettle: 'The Kettle: on the coldest night of the Long Winter, the baker put the kettle on for the whole town. It is still steaming, up there, waiting for everyone to come in.',
  serpent: 'The Serpent: a sea serpent fell in love with the moon and swam up to it, one wave at a time. It is still swimming. Your serpent likes to look at it.',
  sprout: 'The Sprout: the very first seed planted in the Hollow grew so tall it poked a hole in the night. The hole is a star now. The sprout is still growing.',
  wanderer: 'The Wanderer: once a year, in deep winter, a traveller crosses the sky on the way home. Anyone who draws their path is said to always find their way back. Fennick swears by it.',
};
/** A seventh constellation, visible only in late winter (Winter 20-28), once a year. */
export const WANDERER = { id: 'wanderer', name: 'The Wanderer', stars: [[0.15, 0.15], [0.3, 0.22], [0.45, 0.18], [0.6, 0.26], [0.75, 0.2], [0.88, 0.28]] as [number, number][], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] as [number, number][] };
export const wandererVisible = (s: any) => s.season === 3 && s.day >= 20;
const chartList = (s: any) => (wandererVisible(s) ? [...CONSTELLATIONS, WANDERER] : CONSTELLATIONS);
const isDone = (s: any, id: string) => (id === 'wanderer' ? !!s.flags['wanderer_' + s.year] : s.constellations.includes(id));
let chart: { id: string; drawn: Set<string>; pick: number } | null = null;
export function openStarChart(g: Game, id?: string) {
  const s = g.s;
  const todo = CONSTELLATIONS.filter((c) => !s.constellations.includes(c.id));
  const cur = chartList(s).find((c) => c.id === id) || todo[0] || (wandererVisible(s) && !isDone(s, 'wanderer') ? WANDERER : CONSTELLATIONS[0]);
  if (!chart || chart.id !== cur.id) chart = { id: cur.id, drawn: new Set(), pick: -1 };
  const body = g.ui.openPanel('stars', '🔭 Star Chart');
  body.appendChild(el('div', '', `<small>Click two stars to join them. Draw every line of a constellation, then it's lined up with 1 Stardust (you have ${g.count('stardust')}). Completed: ${s.constellations.length}/${CONSTELLATIONS.length}.</small>`));
  const tabs = el('div'); tabs.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap;margin:4px 0';
  for (const c of chartList(s)) { const b = el('button', 'btn' + (c.id === cur.id ? ' active' : ''), `${isDone(s, c.id) ? '✓ ' : ''}${c.id === 'wanderer' ? '🌠 ' : ''}${c.name}`) as HTMLButtonElement; b.onclick = () => openStarChart(g, c.id); tabs.appendChild(b); }
  body.appendChild(tabs);
  const cv = document.createElement('canvas'); cv.width = 480; cv.height = 300; cv.style.cssText = 'width:100%;max-width:600px;border-radius:8px;cursor:crosshair;display:block'; cv.setAttribute('aria-label', `Star chart: ${cur.name}`);
  body.appendChild(cv);
  const c = cv.getContext('2d')!;
  const done = isDone(s, cur.id);
  if (done && LORE[cur.id]) body.appendChild(el('div', 'note', `<small>📜 ${esc(LORE[cur.id])}</small>`));
  const pos = (i: number) => [cur.stars[i][0] * cv.width, cur.stars[i][1] * cv.height];
  const draw = () => {
    c.fillStyle = '#0a0f28'; c.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + ((i * 37) % 10) / 20})`; c.fillRect((i * 151) % cv.width, (i * 89) % cv.height, 1, 1); }
    for (const o of CONSTELLATIONS) if (s.constellations.includes(o.id) && o.id !== cur.id) { c.strokeStyle = 'rgba(154,255,232,0.25)'; for (const [a, b] of o.edges) { c.beginPath(); c.moveTo(o.stars[a][0] * cv.width, o.stars[a][1] * cv.height); c.lineTo(o.stars[b][0] * cv.width, o.stars[b][1] * cv.height); c.stroke(); } }
    c.lineWidth = 2;
    for (const [a, b] of cur.edges) if (done || chart!.drawn.has(`${a}-${b}`)) { const [x1, y1] = pos(a), [x2, y2] = pos(b); c.strokeStyle = '#9affe8'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
    cur.stars.forEach((_, i) => { const [x, y] = pos(i); c.fillStyle = chart!.pick === i ? '#ffe060' : '#fff8e0'; c.beginPath(); c.arc(x, y, chart!.pick === i ? 5 : 3.5, 0, Math.PI * 2); c.fill(); });
    c.fillStyle = '#c8d8ff'; c.font = '14px sans-serif'; c.fillText(cur.name + (done ? ' ✓' : ''), 10, 20);
  };
  draw();
  cv.onclick = (ev) => {
    if (done) return;
    const r = cv.getBoundingClientRect(), mx = ((ev.clientX - r.left) / r.width) * cv.width, my = ((ev.clientY - r.top) / r.height) * cv.height;
    const hit = cur.stars.findIndex((_, i) => { const [x, y] = pos(i); return Math.hypot(x - mx, y - my) < 14; });
    if (hit < 0) return;
    if (chart!.pick < 0 || chart!.pick === hit) { chart!.pick = hit; draw(); return; }
    const a = Math.min(chart!.pick, hit), b = Math.max(chart!.pick, hit);
    if (cur.edges.some(([x, y]) => Math.min(x, y) === a && Math.max(x, y) === b)) { chart!.drawn.add(`${cur.edges.find(([x, y]) => Math.min(x, y) === a && Math.max(x, y) === b)!.join('-')}`); g.audio.sfx('puzzle'); }
    else g.audio.sfx('wrong');
    chart!.pick = hit; draw();
    if (cur.edges.every(([x, y]) => chart!.drawn.has(`${x}-${y}`))) completeConstellation(g, cur.id);
  };
}
export function completeConstellation(g: Game, id: string): boolean {
  const s = g.s;
  if (isDone(s, id)) return false;
  if (id === 'wanderer' && !wandererVisible(s)) return false;
  if (!g.has('stardust')) { g.ui.toast('The lines are drawn, but the stars need a pinch of Stardust to hold them in place.'); return false; }
  g.removeItem('stardust', 1); chart = null; g.audio.sfx('solve');
  if (id === 'wanderer') {
    s.flags['wanderer_' + s.year] = true; g.addItem('stardust', 5, true); if (!g.has('star_globe') && !s.flags.starGlobe) { s.flags.starGlobe = true; g.addItem('star_globe', 1, true); }
    if (g.ui.panelKind === 'stars') g.ui.closePanel();
    g.ui.dialog('', [LORE.wanderer, 'The Wanderer\'s path glows for a moment, then scatters five specks of stardust into your hands.']);
    return true;
  }
  s.constellations.push(id);
  const c = CONSTELLATIONS.find((x) => x.id === id)!;
  g.ui.toast(`✨ ${c.name} shines out across the sky! (${s.constellations.length}/${CONSTELLATIONS.length})`);
  s.flags.loreQueue = LORE[id];
  if (s.constellations.length >= CONSTELLATIONS.length && !s.creatures.lumiwing) {
    if (g.ui.panelKind === 'stars') g.ui.closePanel();
    s.life.wren = 'stars'; news(g, 'Wren has taken up astronomy after seeing the farmer\'s star charts. "The sky is just a big creature map," she explains.');
    g.addGossip('lumiwing');
    setTimeout(() => g.befriend('lumiwing'), 300);
  } else { if (g.ui.panelKind === 'stars') g.ui.closePanel(); g.ui.dialog('', `📜 ${LORE[id]}`, { onClose: () => openStarChart(g) }); }
  return true;
}
export function telescope(g: Game, o: Obj) {
  const night = g.isNight();
  g.ui.dialog('', night ? 'The brass telescope points at a sky full of stars. Something about them looks unfinished...' : 'A brass telescope. The stars only come out at night (after 8pm).', { choices: [
    ...(night ? [{ label: 'Look at the stars', fn: () => openStarChart(g) }] : []),
    { label: 'Pick it up', fn: () => { const m = g.map, s = g.s; m.remove(o); const k = s.furniture.findIndex((f) => f.x === o.x && f.y === o.y && f.id === 'telescope'); if (k >= 0) s.furniture.splice(k, 1); g.addItem('telescope'); } },
    { label: 'Leave it' },
  ] });
}
export const LUMI_INTRO = 'The last line joins, and every constellation blazes at once. A scrap of starlight drifts down through the roof, unfolds a pair of moth-soft wings and settles on your hand. It hums like a tiny bell.';

// ======================= OBJECT INTERACTIONS =======================
export function interact(g: Game, o: Obj): boolean {
  const s = g.s, d = o.data || {};
  switch (o.kind) {
    case 'balloon': balloon(g, o); return true;
    case 'skychest': skyChest(g, o); return true;
    case 'fossildig': g.ui.toast(d.dug ? 'Already dug today.' : 'A marked dig square. Use your hoe here, gently.'); return true;
    case 'reefgate': g.ui.dialog('', 'A gate of living coral, woven shut. The merfolk say it opens for someone who can sing with the clams.'); return true;
    case 'clamlight': {
      if (s.flags.kingdomGate) { g.ui.toast('The clam glows softly, humming its part of the song.'); return true; }
      if (d.lit) return true;
      const m = g.map, order = clamOrder(s); m.meta.seq = m.meta.seq || [];
      if (order[m.meta.seq.length] === d.i) {
        d.lit = true; m.meta.seq.push(d.i); g.audio.sfx('puzzle');
        if (m.meta.seq.length === 5) { s.flags.kingdomGate = true; for (const r of [...m.objs]) if (r.kind === 'reefgate') m.remove(r); g.audio.sfx('solve'); g.ui.dialog('', 'All five clams sing together. The coral gate unweaves itself with a sigh, and the way to the palace is open!'); }
      } else { for (const r of m.objs) if (r.kind === 'clamlight') r.data.lit = false; m.meta.seq = []; g.audio.sfx('wrong'); g.ui.toast('The clams snap shut, offended. Watch which one glows first, then next...'); }
      return true;
    }
    case 'merfolk': g.ui.dialog(d.who, d.who === 'Coralie' ? ['Surface-dweller! With the serpent\'s blessing, too.', 'The clams sing a song, one at a time. Open them in the same order and the gate will listen.'] : ['The Queen waits at the throne. The currents guard it.', 'Currents are like gossip: they push you around until you find the gap.'], { sub: 'Merfolk' }); return true;
    case 'throne': {
      if (s.flags.kingdomCrown && throneHooks.some((f) => f(g))) return true;
      if (s.flags.kingdomCrown) { g.ui.dialog('Queen Marisol', 'Visit us whenever your serpent brings you. The kingdom remembers its friends.'); return true; }
      s.flags.kingdomCrown = true; g.addItem('tide_crown', 1, true); g.addItem('kingdom_pearl', 1, true); g.audio.sfx('solve'); g.addGossip('kingdom'); g.fireworksT = 2;
      news(g, 'Our farmer claims to have met an underwater queen. Silas says he has "always known". Silas is lying.');
      g.ui.dialog('Queen Marisol', ['*A queen with a tail of turquoise scales rises from the throne.* You sang with the clams and swam the currents. No surface-dweller has done that in a thousand tides.', 'Take the Tide Crown, and a Kingdom Pearl. You are a friend of the deep, always.']);
      return true;
    }
    case 'cinema': return false;
  }
  return false;
}

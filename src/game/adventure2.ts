// Adventure, part 2: the sunken city below the mines, the sea serpent, treasure maps,
// aurora nights and heatwaves, pet adventures, and evolving your secret creatures.
import type { Game } from './game';
import type { Obj } from '../world/map';
import { ITEMS, itemName, FISH } from '../data/items';
import { CREATURES } from '../data/npcs';
import { T } from '../world/tiles';
import { TS } from '../render/renderer';
import { absDay } from './state';
import { creaturePortraitURL } from '../render/art';
import { el, esc } from './ui';
import * as SZ from './seasonal';

// ======================= THE SUNKEN CITY (mine floors 51-60) =======================
export const SYMBOL_NAME: Record<string, string> = { wave: 'the tide', sun: 'the sun', shell: 'the shell', moon: 'the moon' };
/** Stepping on (or using) a pressure plate. The plates must be pressed in the order the tablet describes. */
export function pressPlate(g: Game, o: Obj) {
  const m = g.map;
  if (m.meta.solved) return;
  if (o.data.down) return;
  m.meta.seq = m.meta.seq || [];
  const want = m.meta.order[m.meta.seq.length];
  if (o.data.sym === want) {
    o.data.down = true; m.meta.seq.push(o.data.sym); g.audio.sfx('puzzle');
    g.spawnParticles(o.x * TS + 8, o.y * TS + 8, '#7affe0', 8);
    if (m.meta.seq.length === m.meta.order.length) {
      m.meta.solved = true; g.audio.sfx('solve'); g.shake = 0.4;
      const seal = m.objs.find((x) => x.kind === 'sealed');
      if (seal) { m.remove(seal); m.add('ladder', seal.x, seal.y, { solid: false }); m.meta.ladder = true; }
      g.ui.toast('With a deep grinding rumble, the sealed stairway opens!');
      g.s.tally.sunken = (g.s.tally.sunken || 0) + 1;
    }
  } else {
    for (const p of m.objs) if (p.kind === 'plate') p.data.down = false;
    m.meta.seq = []; g.audio.sfx('wrong'); g.shake = 0.3;
    g.ui.toast('The plates sink back with a hiss. Wrong order. Read the tablet again.');
  }
}
export function onStep(g: Game, x: number, y: number) {
  const o = g.map.objAt(x, y);
  if (o?.kind === 'plate') pressPlate(g, o);
}
export function interact(g: Game, o: Obj): boolean {
  switch (o.kind) {
    case 'plate': pressPlate(g, o); return true;
    case 'tablet': g.ui.dialog('Ancient Tablet', o.data.text); return true;
    case 'sealed': g.ui.toast(g.map.meta.solved ? 'The way is open.' : 'A stairway sealed with carved stone. Four symbols glow faintly on it: a wave, a sun, a shell and a moon.'); return true;
    case 'projectboard': return false;
  }
  return false;
}
export function enterSunken(g: Game) {
  const m = g.map, s = g.s;
  if (m.kind !== 'mine' || m.floor <= 50) return;
  if (!s.flags.foundSunken) { s.flags.foundSunken = true; g.addGossip('sunken'); g.ui.dialog('', ['Below the Stone King\'s hall, the tunnel opens onto... streets. Paved, drowned streets, lit by glowing kelp. A whole city, swallowed by the sea long ago.', 'The SUNKEN CITY. Read the tablets: each floor\'s stairway opens only for those who press the plates in the right order.']); }
  if (m.floor === 60 && !s.flags.vaultFound) { s.flags.vaultFound = true; g.addGossip('vault'); }
}

// ======================= THE SEA SERPENT =======================
export interface Serpent { x: number; y: number; vx: number; vy: number; t: number; gift: number; }
export function spawnSerpent(g: Game) {
  g.serpent = null;
  if (g.map.kind !== 'ocean') return;
  const s = g.s, p = g.player;
  if (!s.flags.serpentFriend && Math.random() > 0.35) return;
  const a = Math.random() * Math.PI * 2, r = s.flags.serpentFriend ? 50 : 160;
  g.serpent = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, vx: 0, vy: 0, t: 0, gift: 40 + Math.random() * 40 };
  if (!s.flags.serpentFriend && !s.flags.serpentSeen) { s.flags.serpentSeen = true; g.ui.toast('Something huge and green is swimming near your boat...'); }
}
export function updateSerpent(g: Game, dt: number) {
  const sp = g.serpent; if (!sp) return;
  const s = g.s, p = g.player;
  sp.t += dt;
  const friend = !!s.flags.serpentFriend;
  // friends follow behind the boat; strangers circle at a distance
  const tx = friend ? p.x - Math.cos(p.boatAng) * 46 : p.x + Math.cos(sp.t * 0.3) * 120;
  const ty = friend ? p.y - Math.sin(p.boatAng) * 30 : p.y + Math.sin(sp.t * 0.3) * 90;
  sp.vx += (tx - sp.x) * dt * 0.8; sp.vy += (ty - sp.y) * dt * 0.8;
  sp.vx *= Math.pow(0.3, dt); sp.vy *= Math.pow(0.3, dt);
  sp.x += sp.vx * dt; sp.y += sp.vy * dt;
  if (friend && Math.hypot(p.vx, p.vy) > 15) {
    sp.gift -= dt;
    if (sp.gift <= 0) {
      sp.gift = 45 + Math.random() * 50;
      if (Math.random() < 0.6) {
        const r = Math.random();
        const id = r < 0.04 ? 'moon_pearl' : r < 0.14 ? 'treasure_map' : r < 0.3 ? 'pearl' : r < 0.55 ? 'coral' : r < 0.8 ? 'old_coin' : 'rainbow_shell';
        g.addItem(id, 1); g.audio.sfx('splash');
        g.ui.toast(`${s.flags.serpentName || 'Your serpent'} surfaces beside the boat and drops a ${itemName(id).toLowerCase()} on deck!`, id);
        g.spawnParticles(sp.x, sp.y - 10, '#e0f4ff', 12, 50);
      }
    }
  }
}
export function serpentInteract(g: Game): boolean {
  const sp = g.serpent, s = g.s, p = g.player;
  if (!sp || g.map.kind !== 'ocean' || Math.hypot(sp.x - p.x, sp.y - p.y) > 60) return false;
  if (s.flags.serpentFriend) { g.ui.toast(`${s.flags.serpentName} nuzzles the side of the boat and blows a happy fountain of spray.`); g.spawnParticles(sp.x, sp.y - 16, '#e0f4ff', 14, 60); return true; }
  const h = g.held();
  if (!h || ITEMS[h.id].cat !== 'fish') { g.ui.dialog('', 'An enormous, gentle-eyed sea serpent rises beside your boat and looks at you hopefully. Its tummy rumbles like distant thunder. (Hold a fish and interact.)'); return true; }
  if (s.flags.serpentDay === absDay(s)) { g.ui.toast('The serpent has eaten today. It bobs contentedly.'); return true; }
  g.removeItem(h.id, 1); s.flags.serpentDay = absDay(s); s.flags.serpentFed = (s.flags.serpentFed || 0) + 1; g.audio.sfx('splash');
  g.spawnParticles(sp.x, sp.y - 16, '#e0f4ff', 10, 40);
  if (s.flags.serpentFed >= 3) {
    s.flags.serpentFriend = true; g.addGossip('serpent'); g.audio.sfx('solve');
    g.ui.dialog('', ['The serpent gulps the fish, then rests its huge head on the bow of your boat with a contented rumble.', 'It has decided you are its friend. Forever. It will follow your boat and bring you treasures from the deep.'], { onClose: () => g.ui.prompt('Name your sea serpent', 'Nessa', (v) => { s.flags.serpentName = (v || 'Nessa').slice(0, 14); g.ui.toast(`${s.flags.serpentName} the sea serpent loves you!`); }) });
  } else g.ui.toast(`The serpent snaps up the ${itemName(h.id).toLowerCase()} and chirps! (${s.flags.serpentFed}/3 feeds. Come back tomorrow.)`);
  return true;
}

// ======================= TREASURE MAPS =======================
const MAP_PLACES = ['beach', 'forest', 'mountain', 'town', 'station', 'farm'];
const PLACE_NAMES: Record<string, string> = { beach: 'Driftwood Beach', forest: 'Whisperwood Forest', mountain: 'Mount Hollow', town: 'Driftwood Hollow (the town)', station: 'Driftwood Halt', farm: 'your own farm' };
export function useTreasureMap(g: Game) {
  const s = g.s;
  if (s.treasure) { g.ui.dialog('Treasure Map', `You already have an X to find: ${s.treasure.hint}`); return; }
  const id = MAP_PLACES[Math.floor(Math.random() * MAP_PLACES.length)];
  const m = g.world.get(id);
  for (let t = 0; t < 400; t++) {
    const x = 3 + Math.floor(Math.random() * (m.w - 6)), y = 4 + Math.floor(Math.random() * (m.h - 8));
    const tile = m.get(x, y);
    if (!m.free(x, y) || m.warpAt(x, y) || !([T.Grass, T.Grass2, T.DarkGrass, T.Sand, T.Flower] as number[]).includes(tile)) continue;
    // describe it by the nearest landmark
    let best = '', bd = 1e9;
    for (const [k, sp] of Object.entries(m.spots)) { if (/^(fest_|entry|child|desk)/.test(k)) continue; const d = Math.hypot(sp.x - x, sp.y - y); if (d < bd) { bd = d; best = k; } }
    const ns = y < m.h / 3 ? 'north' : y > (m.h * 2) / 3 ? 'south' : '';
    const ew = x < m.w / 3 ? 'west' : x > (m.w * 2) / 3 ? 'east' : '';
    const dir = ns || ew ? `the ${ns}${ns && ew ? '-' : ''}${ew} side of` : 'the middle of';
    const hint = `X marks the spot on ${dir} ${PLACE_NAMES[id]}${best ? `, about ${Math.round(bd)} paces from the ${best.replace(/_/g, ' ')}` : ''}. Dig there with your hoe.`;
    s.treasure = { map: id, x, y, hint };
    s.pins = s.pins.filter((p) => p.label !== 'X'); s.pins.push({ map: id, x, y, label: 'X' });
    g.removeItem('treasure_map', 1); g.audio.sfx('menu');
    g.ui.dialog('Treasure Map', ['You unfold the crinkly map. A dotted line, a skull doodle, and a big red X.', hint, '(The X is pinned on your town map: press M.)']);
    return;
  }
  g.ui.toast('The map is too smudged to read. Try another day.');
}
export function digTreasure(g: Game, tx: number, ty: number): boolean {
  const s = g.s, tr = s.treasure;
  if (!tr || tr.map !== g.map.id || Math.abs(tr.x - tx) > 1 || Math.abs(tr.y - ty) > 1) return false;
  s.treasure = null; s.pins = s.pins.filter((p) => p.label !== 'X');
  const gold = 400 + Math.floor(Math.random() * 1200);
  const extras: [string, number][] = [[['emerald', 'fire_quartz', 'amethyst', 'pearl'][Math.floor(Math.random() * 4)], 1], [['old_coin', 'gold', 'iron'][Math.floor(Math.random() * 3)], 2 + Math.floor(Math.random() * 3)]];
  if (Math.random() < 0.15) extras.push(['pirate_hat', 1]);
  if (Math.random() < 0.1) extras.push(['prismatic_shard', 1]);
  s.gold += gold; for (const [id, n] of extras) g.addItem(id, n, true);
  s.tally.treasure = (s.tally.treasure || 0) + 1; g.addGossip('treasure');
  g.audio.sfx('solve'); g.shake = 0.3; g.spawnParticles(tx * TS + 8, ty * TS + 8, '#ffd23a', 24, 80);
  g.ui.dialog('', [`CLUNK! Your hoe hits wood. You heave up a little iron-bound chest!`, `Inside: ${gold.toLocaleString()}g, ${extras.map(([id, n]) => `${n} ${itemName(id)}`).join(', ')}.`]);
  return true;
}
/** Fishing sometimes reels in a soggy treasure map instead of junk. */
export function maybeTreasureCatch(g: Game, pier: boolean) { return Math.random() < (pier ? 0.08 : 0.03); }

// ======================= WEATHER EVENTS =======================
export function rollEvent(g: Game, festival: boolean) {
  const s = g.s; s.event = null;
  if (festival) return;
  if (s.season === 1 && s.weather === 'sun' && Math.random() < 0.1) s.event = 'heatwave';
  else if ((s.season === 2 || s.season === 3) && s.weather !== 'rain' && s.weather !== 'storm' && Math.random() < 0.06) s.event = 'aurora';
}
export function eventNote(s: any): string | null {
  if (s.event === 'heatwave') return '🔥 HEATWAVE today! The sun will dry your soil out by 2pm, so water late in the day.';
  if (s.event === 'aurora') return '🌌 The almanac predicts an AURORA tonight! Crops grow extra under its light.';
  return null;
}
/** Called every in-game minute. */
export function eventMinute(g: Game) {
  const s = g.s;
  if (s.event === 'heatwave' && s.time === 840) {
    if (s.flags.evo_emberbeetle) { g.ui.toast('The heatwave peaks, but your Emberwyrm keeps the soil cool and damp.'); return; }
    const farm = g.world.maps.get('farm'); if (farm) farm.watered.clear();
    g.ui.toast('☀️ The heatwave has baked your fields dry! Water your crops again before bed.');
  }
  if (s.event === 'aurora' && s.time === 1200 && g.map.outdoor) g.ui.toast('🌌 Look up! Green and violet light ripples across the sky.');
}

// ======================= PET ADVENTURES =======================
const PET_TALES = [
  ['chased a seagull all the way to the lighthouse', 'driftwood'],
  ['explored the mine entrance and came back covered in dust', 'quartz'],
  ['spent the night with Farley\'s cows (they seemed to approve)', 'milk'],
  ['followed Wren on a creature hunt', 'mushroom'],
  ['went fishing with Goldie. Mostly by stealing her sandwiches', 'sardine'],
];
export function petOvernight(g: Game, lines: string[]) {
  const s = g.s, pet = s.pet; if (!pet) return;
  if (pet.pet) pet.heart += 5; pet.pet = false;
  if (s.flags.petAway) {
    s.flags.petAway = false;
    const [tale, item] = PET_TALES[absDay(s) % PET_TALES.length];
    g.addItem(item, 1, true); if (Math.random() < 0.3) g.addItem('old_coin', 1, true);
    lines.push(`🐾 ${pet.name} came home from their adventure! They ${tale}, and brought back a ${itemName(item).toLowerCase()}.`);
    s.tally.petTales = (s.tally.petTales || 0) + 1;
    return;
  }
  const r = Math.random();
  if (r < 0.05 && pet.heart >= 50) { s.flags.petAway = true; lines.push(`🐾 ${pet.name} has trotted off on an adventure. Back tomorrow, probably.`); return; }
  if (pet.type === 'dog' && r < 0.22) {
    const art = SZ.rollArtifact('dig') || (Math.random() < 0.5 ? 'old_coin' : 'clay');
    g.addItem(art, 1, true); g.artifactNote(art);
    lines.push(`🐕 ${pet.name} dug a big hole in the field and proudly brought you a ${itemName(art).toLowerCase()}!`);
  } else if (pet.type === 'cat' && r < 0.28) {
    const k = Math.random(); const gift = k < 0.55 ? 'sock' : k < 0.8 ? 'feather' : k < 0.95 ? 'sardine' : 'old_coin';
    g.addItem(gift, 1, true);
    lines.push(`🐈 ${pet.name} left you a "gift" on the doorstep: a ${itemName(gift).toLowerCase()}.${gift === 'sock' ? ' Where DO they find these?' : ''}`);
  }
}

// ======================= CREATURE COLLECTION & EVOLUTION =======================
export const EVOS: Record<string, { name: string; riddle: string; needs: [string, number][]; perk: string; check?: (g: Game) => boolean; take?: (g: Game) => void }> = {
  mossling: { name: 'Elder Mossling', riddle: '"Bring me the finest of five different harvests." (Five different crops, each gold quality or better.)', needs: [], perk: 'Crop growth boost rises from 20% to 35%.',
    check: (g) => new Set(g.s.inv.filter((st) => st && ITEMS[st.id].cat === 'crop' && (st.q || 0) >= 2).map((st) => st!.id)).size >= 5,
    take: (g) => { const seen = new Set<string>(); for (let i = 0; i < g.s.inv.length; i++) { const st = g.s.inv[i]; if (st && ITEMS[st.id].cat === 'crop' && (st.q || 0) >= 2 && !seen.has(st.id) && seen.size < 5) { seen.add(st.id); st.n--; if (st.n <= 0) g.s.inv[i] = null; } } g.ui.renderHotbar(); } },
  tidepup: { name: 'Tidecaller', riddle: '"A pearl that holds the moon, and five pieces of the reef."', needs: [['moon_pearl', 1], ['coral', 5]], perk: 'Mists 60% of your crops each morning instead of 30%.' },
  emberbeetle: { name: 'Emberwyrm Beetle', riddle: '"Fire from deep stone, and fuel enough for a long winter."', needs: [['fire_quartz', 5], ['coal', 20]], perk: 'Also keeps your soil damp through heatwaves.' },
  starfinch: { name: 'Starcrown Finch', riddle: '"Light that fell from the sky, and light that flies by night."', needs: [['stardust', 5], ['firefly', 3]], perk: 'Crops sell for 40% more instead of 25%.' },
  sprite: { name: 'Isle Queen Sprite', riddle: '"Something that glows, something that shines like the moon, and something of every colour."', needs: [['glowmelon', 1], ['moon_pearl', 1], ['prismatic_shard', 1]], perk: 'Double harvest chance rises from 20% to 35%.' },
};
// later creatures evolve too (added with the Cinder Isle and star-chart updates)
EVOS.lumiwing = { name: 'Starlit Lumiwing', riddle: '"Draw the Wanderer in three different winters, then bring me three specks of the sky."', needs: [['stardust', 3]], perk: 'The quality boost doubles (10% to 20%).', check: (g) => Object.keys(g.s.flags).filter((k) => /^wanderer_\d+$/.test(k) && g.s.flags[k]).length >= 3 && g.has('stardust', 3), take: (g) => g.removeItem('stardust', 3) };
EVOS.cinderling = { name: 'Magma Cinderling', riddle: '"Ten pieces of the mountain\'s glass, and a fish that swims in fire."', needs: [['obsidian', 10], ['magma_eel', 1]], perk: 'Machines finish early 50% of the time instead of 25%.' };
export function openCreatureJournal(g: Game) {
  const s = g.s;
  const body = g.ui.openPanel('creatures', '✨ Creature Journal');
  const found = Object.keys(CREATURES).filter((c) => s.creatures[c]).length;
  body.appendChild(el('div', 'note', `Secret creatures befriended: <b>${found}/5</b> · Evolved: <b>${Object.keys(EVOS).filter((k) => s.flags['evo_' + k]).length}/5</b><br><small>Each creature can evolve if you solve its second riddle. Offer the gifts while standing on your farm.</small>`));
  for (const [id, c] of Object.entries(CREATURES)) {
    const card = el('div', 'dexcard creature');
    const has = !!s.creatures[id], evo = !!s.flags['evo_' + id], e = EVOS[id];
    card.innerHTML = `<img src="${creaturePortraitURL(id)}" style="${has ? '' : 'filter:brightness(0) opacity(.5)'}"><div style="flex:1"><b>${has ? esc(evo ? e.name : c.name) : '???'}</b>${evo ? ' <span class="tag">Evolved ✨</span>' : ''}<br><small>${has ? esc(c.perk) : 'Not yet found. Wren may have a clue.'}</small>${has && !evo ? `<br><small><b>Evolution riddle:</b> ${esc(e.riddle)}</small>` : ''}${evo ? `<br><small><b>Evolved perk:</b> ${esc(e.perk)}</small>` : ''}</div>`;
    if (has && !evo) {
      const ok = e.check ? e.check(g) : e.needs.every(([iid, n]) => g.count(iid) >= n);
      const b = el('button', 'btn', 'Offer gifts') as HTMLButtonElement; b.disabled = !ok || g.map.id !== 'farm';
      b.title = g.map.id !== 'farm' ? 'Offer on your farm' : ok ? '' : 'You do not have the right gifts yet';
      b.onclick = () => {
        if (e.take) e.take(g); else for (const [iid, n] of e.needs) g.removeItem(iid, n);
        s.flags['evo_' + id] = true; s.tally.evolved = (s.tally.evolved || 0) + 1; g.audio.sfx('solve'); g.fireworksT = 2;
        g.spawnParticles(g.player.x, g.player.y - 20, '#fff4a0', 30, 90);
        g.ui.closePanel();
        g.ui.dialog(`✨ ${e.name}`, [`Your ${c.name} glows brighter and brighter... and transforms into the ${e.name}!`, `New perk: ${e.perk}`], { portrait: creaturePortraitURL(id) });
      };
      card.appendChild(b);
    }
    body.appendChild(card);
  }
}
export { FISH };

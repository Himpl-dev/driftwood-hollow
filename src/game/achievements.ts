// Achievements, with a trophy shelf for your house that fills up as you unlock them.
import type { Game } from './game';
import { CREATURES } from '../data/npcs';
import { MUSEUM_IDS, LEGENDARY } from '../data/items';
import { hearts, absDay } from './state';
import { ACH } from '../render/art3';
import { el, esc } from './ui';
import { t } from './i18n';

interface Ach { id: string; name: string; desc: string; icon: string; test: (g: Game) => boolean; }
const S = (g: Game) => g.s;
const rels = (g: Game) => Object.entries(S(g).rel).filter(([id]) => !id.startsWith('child_'));
export const ACHIEVEMENTS: Ach[] = [
  { id: 'first_harvest', name: 'First Harvest', desc: 'Ship your first item.', icon: '🌱', test: (g) => S(g).stats.shipped >= 1 },
  { id: 'green_thumb', name: 'Green Thumb', desc: 'Ship 300 items.', icon: '🥕', test: (g) => S(g).stats.shipped >= 300 },
  { id: 'moneybags', name: 'Moneybags', desc: 'Earn 10,000g in total.', icon: '💰', test: (g) => S(g).stats.earned >= 10000 },
  { id: 'tycoon', name: 'Farm Tycoon', desc: 'Earn 250,000g in total.', icon: '🏦', test: (g) => S(g).stats.earned >= 250000 },
  { id: 'angler', name: 'Angler', desc: 'Catch 25 fish.', icon: '🎣', test: (g) => S(g).stats.fish >= 25 },
  { id: 'encyclopedia', name: 'Ichthyologist', desc: 'Catch 20 different kinds of fish.', icon: '📘', test: (g) => Object.keys(S(g).fishCaught).length >= 20 },
  { id: 'legend', name: 'Fish of Legend', desc: 'Catch a legendary fish.', icon: '🐟', test: (g) => Object.keys(LEGENDARY).some((f) => S(g).flags['legend_' + f]) },
  { id: 'spelunker', name: 'Spelunker', desc: 'Reach floor 25 of the mines.', icon: '⛏️', test: (g) => S(g).mineDeepest >= 25 },
  { id: 'kingslayer', name: 'Down with the King', desc: 'Defeat the Stone King.', icon: '👑', test: (g) => !!S(g).flags.bossDefeated },
  { id: 'vault', name: "The Founder's Vault", desc: 'Open the vault at the bottom of the Sunken City.', icon: '🧭', test: (g) => !!S(g).flags.opened_founder },
  { id: 'islands', name: 'Island Hopper', desc: 'Land on 10 islands.', icon: '🏝️', test: (g) => S(g).stats.islands >= 10 },
  { id: 'stars', name: 'Star Catcher', desc: 'Catch 10 shooting stars.', icon: '🌠', test: (g) => S(g).stats.stars >= 10 },
  { id: 'bff', name: 'Best Friends', desc: 'Reach 10 hearts with anyone.', icon: '💖', test: (g) => rels(g).some(([, r]) => hearts(r.pts) >= 10) },
  { id: 'popular', name: 'Pillar of the Community', desc: 'Reach 5 hearts with 10 villagers.', icon: '🤝', test: (g) => rels(g).filter(([, r]) => hearts(r.pts) >= 5).length >= 10 },
  { id: 'wedding', name: 'Wedding Bells', desc: 'Get married.', icon: '💍', test: (g) => !!S(g).spouse && !!S(g).rel[S(g).spouse!]?.married },
  { id: 'parent', name: 'Growing Family', desc: 'Welcome a child to the family.', icon: '👶', test: (g) => S(g).children.length >= 1 },
  { id: 'curator', name: 'Curator', desc: 'Fill every case in the museum.', icon: '🏛️', test: (g) => S(g).museum.filter(Boolean).length >= MUSEUM_IDS.length },
  { id: 'creatures', name: 'Keeper of Secrets', desc: 'Befriend all five secret creatures.', icon: '✨', test: (g) => Object.keys(CREATURES).every((c) => S(g).creatures[c]) },
  { id: 'evolved', name: 'Evolution', desc: 'Evolve a secret creature.', icon: '🦋', test: (g) => (S(g).tally.evolved || 0) >= 1 },
  { id: 'builder', name: 'Town Builder', desc: 'Complete a town project.', icon: '🏗️', test: (g) => Object.keys(S(g).town.done).length >= 1 },
  { id: 'civic', name: 'Civic Duty', desc: 'Vote in the mayoral election.', icon: '🗳️', test: (g) => (S(g).tally.votes || 0) >= 1 },
  { id: 'artisan', name: 'Artisan', desc: 'Collect 20 artisan goods from machines.', icon: '🏺', test: (g) => (S(g).tally.artisan || 0) >= 20 },
  { id: 'hybrid', name: 'Cross-Pollinator', desc: 'Discover a hybrid crop.', icon: '🌼', test: (g) => (S(g).tally.hybrids || 0) >= 1 },
  { id: 'treasure', name: 'X Marks the Spot', desc: 'Dig up a treasure map chest.', icon: '🗺️', test: (g) => (S(g).tally.treasure || 0) >= 1 },
  { id: 'market', name: 'Shopkeeper', desc: 'Sell 20 items at your market stall.', icon: '🧺', test: (g) => (S(g).tally.market || 0) >= 20 },
  { id: 'serpent', name: 'Serpent Whisperer', desc: 'Befriend the sea serpent.', icon: '🐉', test: (g) => !!S(g).flags.serpentFriend },
  { id: 'photo', name: 'Say Cheese', desc: 'Take a photo in photo mode.', icon: '📸', test: (g) => (S(g).tally.photos || 0) >= 1 },
  { id: 'bookworm', name: 'Bookworm', desc: 'Read every book in the library.', icon: '📚', test: (g) => Object.keys(S(g).flags.books || {}).length >= 6 },
  { id: 'hospitable', name: 'Open House', desc: 'Host 5 farm visits from friends.', icon: '🏡', test: (g) => (S(g).tally.visits || 0) >= 5 },
];

export function countUnlocked(s: any) { return Object.keys(s.achievements || {}).length; }
/** Check every achievement; unlock any newly earned ones. */
export function checkAchievements(g: Game) {
  const s = g.s; if (!s) return;
  for (const a of ACHIEVEMENTS) {
    if (s.achievements[a.id]) continue;
    let ok = false; try { ok = a.test(g); } catch { ok = false; }
    if (!ok) continue;
    s.achievements[a.id] = absDay(s);
    g.ui.toast(`🏆 ${t('Achievement unlocked')}: ${a.icon} ${a.name}!`); g.audio.sfx('solve');
    if (!s.flags.gotShelf) {
      s.flags.gotShelf = true;
      s.mail.push({ from: 'Bertram Oakhart', text: "Farmer,\nHeard you've been making a name for yourself. Built you a shelf for your trophies. Put it in the house. Don't put socks on it.\n— Bertram", gift: ['trophy_shelf', 1] });
    }
  }
  ACH.count = countUnlocked(s);
}
export function openAchievements(g: Game) {
  const s = g.s;
  const body = g.ui.openPanel('ach', `🏆 ${t('Achievements')} (${countUnlocked(s)}/${ACHIEVEMENTS.length})`);
  const grid = el('div', 'achgrid');
  for (const a of ACHIEVEMENTS) {
    const got = !!s.achievements[a.id];
    grid.appendChild(el('div', 'achcard' + (got ? ' got' : ''), `<span class="ai">${got ? a.icon : '🔒'}</span><div><b>${esc(a.name)}</b><br><small>${esc(a.desc)}</small></div>`));
  }
  body.appendChild(grid);
}

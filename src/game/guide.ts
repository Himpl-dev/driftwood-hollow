import type { Game } from './game';
import { NPC_BY_ID } from '../data/npcs';
import { portraitURL } from '../render/art';
import { findPath } from './entities';

// ======================= MAYOR'S FARM TOUR =======================
interface Stop { at: [number, number]; dir: number; mayor: [number, number]; mark: [number, number]; pages: string[]; }

const STOPS: Stop[] = [
  { at: [33, 11], dir: 3, mayor: [34, 12], mark: [33, 9], pages: [
    "Here we are: old Dunmore's farm. Yours now! That's your cabin.",
    "Your bed is inside. Sleep each night to rest and to save your progress. Stay up past 2am and you'll faint on the spot, and Dr. Juniper will send you a bill. She always sends a bill.",
  ] },
  { at: [36, 11], dir: 2, mayor: [35, 12], mark: [37, 9], pages: [
    'This is the shipping bin. Put anything you want to sell in it: crops, fish, things you forage. It all gets collected overnight and the money arrives by morning.',
    "Hold the item, face the bin and press E. I once sold a cabbage shaped like my own head. Fetched a premium.",
  ] },
  { at: [40, 15], dir: 0, mayor: [41, 15], mark: [42, 19], pages: [
    "These were Dunmore's fields, before the weeds won. You'll need to clear them: the scythe for weeds, the axe for trees and stumps, the pickaxe for rocks.",
    "Big stumps and boulders need stronger tools. Rowan at the Ember Forge, in town, upgrades tools if you bring ore from the mines and a bit of coin.",
    'Then: till the soil with the hoe, plant seeds, and water them every single day. Rain does the watering for you. Splendid stuff, rain.',
    "And remember: every crop has a season it THRIVES in. Faster growth, bigger harvests. The seed packets tell you which. Crops wither when the season changes, so plan ahead!",
  ] },
  { at: [19, 12], dir: 1, mayor: [20, 12], mark: [13, 9], pages: [
    "The old chicken coop, and the barn beside it. Falling apart, I'm afraid. Something lives in there. Possibly a raccoon. Possibly a very confident draught.",
    'Bertram Oakhart, up on the mountain, can repair them. After that, Farley at Meadowlark Ranch will sell you chickens, cows, and more. Feed them hay and they\'ll reward you.',
  ] },
  { at: [46, 10], dir: 3, mayor: [47, 10], mark: [46, 7], pages: [
    "Dunmore's fish pond. Dry as my speeches, these days. Bertram can restore it too. Put fish in it and they'll make roe for you to sell.",
  ] },
  { at: [53, 39], dir: 2, mayor: [52, 39], mark: [56, 41], pages: [
    "A proper pond! Good for fishing, and for refilling your watering can. Goldie down on the beach is the angler to ask about a rod.",
    'Your energy bar is in the corner. Every swing of a tool tires you out a little. Eat something, or get some sleep, to top it up.',
  ] },
  { at: [63, 27], dir: 2, mayor: [63, 28], mark: [68, 27], pages: [
    "And this path leads east, into town. Pippa sells seeds at Larkspur Provisions, Clem runs the café, Dr. Juniper patches up scrapes. Everyone's dying to meet you. Some literally can't stop talking about it. That's me.",
    "Here's a town map. Press M any time to see where everything is, and C for the town calendar. We celebrate everything. Twice, if Marjorie lets me.",
    "Last thing: Dunmore's old tools are in a toolbox inside your cabin. Go and fetch them, and I'll leave you to it. Oh, and the town council would like you to have these. Fifteen turnip seeds! Very forgiving vegetables, turnips.",
  ] },
];

export function startTour(g: Game) {
  const mayor = g.npc('bramble');
  mayor.freeze = 9999;
  g.s.flags.tour = true; g.s.flags.touring = true;
  tourStop(g, 0);
}

function clearTile(g: Game, map: string, x: number, y: number) {
  const m = g.world.get(map); const o = m.objAt(x, y);
  if (o && o.kind !== 'building' && o.kind !== 'bin' && o.kind !== 'mailbox' && o.kind !== 'sign') m.remove(o);
}

function tourStop(g: Game, i: number) {
  const st = STOPS[i];
  if (!st) return endTour(g, false);
  const mayor = g.npc('bramble');
  const def = NPC_BY_ID.bramble;
  const last = i === STOPS.length - 1;
  const talk = () => {
    const dx = g.player.x - mayor.x, dy = g.player.y - mayor.y; mayor.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
    g.player.dir = st.dir;
    g.ui.dialog(def.name, st.pages, {
      portrait: portraitURL(def.look, def.id), sub: `Farm tour · ${i + 1}/${STOPS.length}`,
      choices: last ? [{ label: 'Thanks, Mayor!', fn: () => endTour(g, false) }] : [{ label: 'Next stop ▶', fn: () => tourStop(g, i + 1) }, { label: 'Skip the rest of the tour', fn: () => endTour(g, true) }],
    });
  };
  clearTile(g, 'farm', st.at[0], st.at[1]); clearTile(g, 'farm', st.mayor[0], st.mayor[1]);
  if (i === 0 || g.map.id !== 'farm') {
    // arriving from the station: fade onto the farm
    g.transitioning = true; g.ui.fade(true);
    setTimeout(() => {
      g.enterMap('farm', st.at[0], st.at[1], st.dir);
      mayor.place('farm', st.mayor[0], st.mayor[1]); mayor.freeze = 9999;
      g.marker = { map: 'farm', x: st.mark[0], y: st.mark[1] };
      g.ui.fade(false); g.transitioning = false;
      talk();
    }, 350);
    return;
  }
  // between stops: the Mayor leads the way and you walk with him
  g.marker = { map: 'farm', x: st.mark[0], y: st.mark[1] };
  const path = findPath(g.map, mayor.tx, mayor.ty, st.mayor[0], st.mayor[1], 9000);
  if (path) mayor.path = path; else mayor.place('farm', st.mayor[0], st.mayor[1]);
  mayor.freeze = 9999;
  g.walkTo(st.at[0], st.at[1], () => {
    // wait for the Mayor to catch up if he's still walking (give up waiting after a few seconds)
    let tries = 0;
    const wait = () => { if (!g.s.flags.touring || g.map.id !== 'farm') return; if (mayor.path.length && tries++ < 30) setTimeout(wait, 150); else { mayor.path = []; mayor.place('farm', st.mayor[0], st.mayor[1]); talk(); } };
    wait();
  });
}

function endTour(g: Game, skipped: boolean) {
  const s = g.s;
  s.flags.touring = false;
  giveSeeds(g);
  s.flags.hasMap = true;
  g.marker = { map: 'farm', x: 33, y: 9 };
  g.npc('bramble').freeze = 0; g.npc('bramble').targetKey = '';
  if (skipped) g.ui.dialog('Mayor Bramble', "Right you are, I'll let you explore! Here are 15 turnip seeds from the council, and a town map (press M). Dunmore's tools are in a toolbox inside your cabin. Do pop in to town and say hello!", { portrait: portraitURL(NPC_BY_ID.bramble.look, 'bramble') });
  g.ui.toast('Go inside your cabin and open Grandpa\'s toolbox.');
}

/** Turnip seeds always go into hotbar slot 6 so the tutorial's key hints line up. */
export function giveSeeds(g: Game) {
  if (g.s.flags.gotSeeds) return;
  g.s.flags.gotSeeds = true;
  placeInSlot(g, 5, 'turnip_seed', 15);
  g.ui.toast('+15 Turnip Seeds', 'turnip_seed');
}

function placeInSlot(g: Game, slot: number, id: string, n: number) {
  const inv = g.s.inv;
  const occupant = inv[slot];
  if (occupant && occupant.id !== id) {
    const free = inv.findIndex((x, k) => !x && k !== slot && k < g.s.invSize && k > 5);
    if (free >= 0) inv[free] = occupant; else return void g.addItem(id, n, true);
    inv[slot] = null;
  }
  if (inv[slot]) inv[slot]!.n += n; else inv[slot] = { id, n };
  g.ui.renderHotbar();
}

/** Grandpa's toolbox: hands over the five starting tools in fixed hotbar slots, then offers the tutorial. */
export function openToolbox(g: Game) {
  const s = g.s;
  if (s.flags.gotTools) return;
  s.flags.gotTools = true;
  ['hoe', 'can', 'axe', 'pick', 'scythe'].forEach((id, i) => placeInSlot(g, i, id, 1));
  giveSeeds(g);
  const o = g.map.objs.find((x) => x.kind === 'chest' && x.data?.id === 'toolbox'); if (o) g.map.remove(o);
  g.audio.sfx('solve');
  g.marker = null;
  g.ui.dialog('', [
    "Inside the old toolbox: a hoe, a watering can, an axe, a pickaxe and a scythe. They're well worn but sharp, wrapped in an oilcloth. A note is tucked in with them:",
    '"For my grandchild. Look after the soil and it\'ll look after you. Talk to your neighbours, even the odd ones. Especially the odd ones. Love, Grandpa Dunmore."',
  ], { choices: [{ label: 'Show me how to farm (tutorial)', fn: () => startTutorial(g) }, { label: "I know what I'm doing", fn: () => g.ui.toast('Tools are in hotbar slots 1–5. Press H any time for help.') }] });
}

// ======================= FARM TUTORIAL =======================
export const TUT_STEPS: { id: string; title: string; text: string; mark?: string }[] = [
  { id: 'weed', title: 'Clear a weed', text: 'Head outside. Select the Scythe (press 5, or click its slot). Face a weed and press Space (or left-click it).', mark: 'weed' },
  { id: 'chop', title: 'Chop wood', text: 'Select the Axe (3) and swing at a tree or a small stump. Trees take a few hits and drop wood.', mark: 'tree' },
  { id: 'rock', title: 'Break a rock', text: 'Select the Pickaxe (4) and break a rock. Stone is used for building and crafting.', mark: 'rock' },
  { id: 'till', title: 'Till the soil', text: 'Select the Hoe (1) and till a patch of clear grass. The highlighted square shows where you will hit.' },
  { id: 'plant', title: 'Plant seeds', text: 'Select the Turnip Seeds (6) and plant them in the tilled soil. Turnips thrive in Spring!' },
  { id: 'water', title: 'Water your crops', text: 'Select the Watering Can (2) and water the seeds. When it runs dry, refill it at the pond.' },
  { id: 'ship', title: 'Sell something', text: 'Hold an item (like the fiber from weeds, or some wood), face the shipping bin by your cabin, and press E.', mark: 'bin' },
  { id: 'calendar', title: 'Plan ahead', text: 'Press C to open the calendar: festivals, birthdays and which crops thrive this season. Press M for the town map.' },
  { id: 'sleep', title: 'End the day', text: "When you're ready, go into your cabin and press E on your bed. Your turnips grow overnight. (Explore town first, if you like!)", mark: 'bed' },
];

export function startTutorial(g: Game) {
  g.s.flags.tut = 0;
  g.audio.sfx('puzzle');
  g.ui.tutorial();
  g.ui.toast('Tutorial started. Follow the steps in the top-left.');
}
export function skipTutorial(g: Game) { g.s.flags.tut = -1; g.marker = null; g.ui.tutorial(); g.ui.toast('Tutorial skipped. Press H any time for help.'); }

/** Called by the game whenever the player does something the tutorial cares about. */
export function tutEvent(g: Game, id: string) {
  const s = g.s; const i = s.flags.tut;
  if (i === undefined || i < 0 || i >= TUT_STEPS.length) return;
  if (TUT_STEPS[i].id !== id) return;
  s.flags.tut = i + 1;
  g.audio.sfx('heart');
  g.floater(g.player.x, g.player.y - 34, '✓ ' + TUT_STEPS[i].title, '#b8ff8a');
  if (s.flags.tut >= TUT_STEPS.length) {
    s.flags.tut = -2; // finished
    g.marker = null;
    s.gold += 250;
    g.ui.toast('Tutorial complete! +250g from the Mayor. Welcome to farm life!');
    g.audio.sfx('solve');
  }
  g.ui.tutorial();
}

/** Keeps the guide arrow pointing at the nearest thing the current step needs. */
export function updateTutorialMarker(g: Game) {
  if (g.s.flags.touring) return;
  if (!g.s.flags.gotTools && !g.s.flags.intro) {
    // before the toolbox is found: point at the cabin door, then at the toolbox itself
    const tb = g.map.id === 'house' ? g.map.objs.find((o) => o.kind === 'chest' && o.data?.id === 'toolbox') : null;
    g.marker = tb ? { map: 'house', x: tb.x, y: tb.y } : { map: 'farm', x: 33, y: 9 };
    return;
  }
  const i = g.s.flags.tut;
  if (i === undefined || i < 0 || i >= TUT_STEPS.length) return;
  const want = TUT_STEPS[i].mark;
  if (!want) { g.marker = null; return; }
  const m = g.map, pt = g.ptile();
  let best: { x: number; y: number } | null = null, bd = 1e9;
  for (const o of m.objs) {
    const ok = want === 'tree' ? (o.kind === 'tree' || (o.kind === 'stump' && !o.data?.big)) : o.kind === want;
    if (!ok) continue;
    const d = Math.abs(o.x - pt.x) + Math.abs(o.y - pt.y);
    if (d < bd) { bd = d; best = { x: o.x, y: o.y }; }
  }
  if (!best && want === 'bed' && m.id === 'farm') best = { x: 33, y: 9 };
  if (!best && want === 'bin' && m.id === 'house') best = m.spots.entry;
  g.marker = best && bd < 40 ? { map: m.id, x: best.x, y: best.y } : null;
}

import type { Game } from './game';
import type { Npc } from './entities';
import { NPCS, NPC_BY_ID, NpcDef } from '../data/npcs';
import { itemName, CROPS } from '../data/items';
import { absDay, hearts } from './state';
import type { Look } from '../render/art';

// ======================= STORYLINES & QUEST CHAINS =======================
/**
 * One engine runs both family storylines (start by talking to someone) and the
 * multi-step Help Wanted chains (start from the notice board).
 * Each step is completed by talking to `who`, optionally carrying items, optionally after waiting days.
 */
interface Step {
  who: string; goal: string; say: string[];
  need?: [string, number][]; minQ?: number; wait?: number; minTime?: number; map?: string;
  give?: [string, number][]; after?: (g: Game) => void;
}
export interface Story { id: string; title: string; kind: 'story' | 'quest'; start?: { who: string; cond: (g: Game) => boolean }; steps: Step[]; reward: (g: Game) => void; rewardText: string; }

const hh = (g: Game, id: string) => hearts(g.s.rel[id]?.pts || 0);

export const STORIES: Story[] = [
  {
    id: 'comic', title: "Poppy's Comic", kind: 'story', start: { who: 'poppy', cond: (g) => hh(g, 'poppy') >= 3 },
    steps: [
      { who: 'poppy', goal: 'Talk to Poppy', say: ["Okay. Don't laugh. I finished my comic. 'Whiskers: Crime Cat'. I want to send it to a real publisher in the city.", "But my pens are dead. If I had a quartz crystal I could grind it into the sparkly ink I need for the cover. Could you find one? The mines have loads."] },
      { who: 'poppy', goal: 'Bring Poppy 1 Quartz', need: [['quartz', 1]], say: ['You actually got it! Okay, okay. Ink: done. Cover: glittering. Now it just needs to get to the city...', "Dad says Tomas can post it. Can you take it to him? I'm too nervous. What if he reads it? What if he LIKES it? Worse."], give: [['letter', 1]] },
      { who: 'tomas', goal: "Take Poppy's comic to Tomas the postman", need: [['letter', 1]], say: ["A parcel for the city publisher? From Poppy?! I'll handle it personally. First-class. With a little sticker. She'll hear back in a few days."] },
      { who: 'poppy', goal: 'Wait for news, then visit Poppy', wait: 4, say: ["[surprised] {player}. They're PUBLISHING IT. Whiskers is going to be in actual shops!", "[happy] Mum cried. Dad played a celebratory jig. I didn't even mind. Much. Here, the very first printed copy. It's yours. You're the cat's accountant, remember?"] },
    ],
    reward: (g) => { g.addItem('comic_book'); g.addPts('poppy', 300); g.addPts('pippa', 100); g.addPts('desmond', 100); }, rewardText: "Poppy's First Comic (furniture) and lots of friendship with the Larkspurs",
  },
  {
    id: 'beetles', title: "Milo's Beetle Hotel", kind: 'story', start: { who: 'milo', cond: (g) => hh(g, 'milo') >= 2 },
    steps: [
      { who: 'milo', goal: 'Talk to Milo', say: ["There's a JUNIOR NATURALIST PRIZE in the city! You make a beetle home and they judge it! Kevin wants to enter. Kevin is my beetle.", "Dad says he'll help me build a bigger hotel but he needs special wood. Hardwood! Can you get some? Please? Kevin says please too."] },
      { who: 'bertram', goal: 'Bring Bertram 5 Hardwood for the beetle hotel', need: [['hardwood', 5]], say: ["Hardwood for the boy's beetle palace? Ha! Right. Give me a couple of days. This will be the finest beetle hotel in the kingdom. Possibly the only one."] },
      { who: 'milo', goal: 'Wait for the judging, then visit Milo', wait: 3, say: ["[surprised] WE WON! KEVIN WON! The judge said it was 'architecturally ambitious for a beetle'!", "[happy] We get a NEW beetle hotel for the prize so you can have the old one! Kevin's cousins might move in. Be nice to them."] },
    ],
    reward: (g) => { g.addItem('beetle_hotel'); g.addPts('milo', 300); g.addPts('bertram', 150); g.addPts('clem', 100); }, rewardText: 'A Beetle Hotel (furniture) and friendship with the Oakharts',
  },
  {
    id: 'flowers', title: 'The Flower Show', kind: 'story', start: { who: 'marjorie', cond: (g) => hh(g, 'marjorie') >= 2 },
    steps: [
      { who: 'marjorie', goal: 'Talk to Marjorie', say: ["Eleven years I've won the Driftwood Flower Show. Eleven! It's getting rather dull, winning against nobody.", "I challenge YOU, {player}. Bring me a Sunbell or a Moonpetal of GOLD quality or better and we'll see whose is finer. Compost and daily watering help. Grow it in its best season."] },
      { who: 'marjorie', goal: 'Bring Marjorie a Gold-quality Sunbell or Moonpetal', need: [['g:flower', 1]], minQ: 2, say: ["[surprised] Oh. Oh my. That is... magnificent. Better than mine. I can see it. Everyone can see it.", "[happy] Do you know, I'm delighted? Twelve years without a rival is lonely. The Golden Trowel is yours. Next year, I'm coming for it."] },
    ],
    reward: (g) => { g.addItem('golden_trowel'); g.s.gold += 1000; g.addPts('marjorie', 400); g.addGossip('flower_show'); }, rewardText: 'The Golden Trowel, 1,000g, and a new rival',
  },
  {
    id: 'band', title: 'The Barnacle Brothers', kind: 'story', start: { who: 'desmond', cond: (g) => hh(g, 'desmond') >= 3 },
    steps: [
      { who: 'desmond', goal: 'Talk to Desmond', say: ["Did you know Silas and I had a band? The Barnacle Brothers. Fiddle and drum. We played every harbour on the coast.", "We fell out over who invented a sea shanty. It was me. It might have been him. Would you ask him if he'd play one more show? He won't listen to me."] },
      { who: 'silas', goal: 'Ask Captain Silas about the band', say: ["The Barnacle Brothers? Arr... those were good days. I'd play again. But my old drum got washed out to sea.", 'Bring me a piece of good driftwood and I\'ll make a new one. Then tell Desmond: tomorrow evening, on the beach.'] },
      { who: 'silas', goal: 'Bring Silas 1 Driftwood for a new drum', need: [['driftwood', 1]], say: ["Arr, a fine bit of wood! I'll have a drum by tomorrow. Tell that old fiddler: tomorrow, sunset, on the sand."] },
      { who: 'desmond', goal: 'Meet Desmond and Silas on the beach after 6pm', wait: 1, minTime: 1080, map: 'beach', say: ["[happy] You did it! He came! Ladies and gentlemen... the BARNACLE BROTHERS!", "*The two old sailors play long into the night. Half the town wanders down to the beach to listen. Isolde's lighthouse beam sweeps over them like a spotlight.*", "[happy] Here. Our old record. We pressed five copies in 1987. You deserve one."] },
    ],
    reward: (g) => { g.addItem('old_record'); g.addPts('desmond', 300); g.addPts('silas', 300); g.addPts('isolde', 100); g.fireworksT = 8; }, rewardText: 'The Barnacle Brothers LP and two very happy old sailors',
  },
  // ---------- Help Wanted chains (from the notice board) ----------
  {
    id: 'stormmail', title: 'Mail in the Storm', kind: 'quest',
    steps: [
      { who: 'tomas', goal: 'Talk to Tomas the postman', say: ["Thank goodness! The weather's turned and I've three urgent letters left. Hob's pension, Farley's feed order and the Captain's tide charts.", "Could you deliver them? I'll be here wringing out my hat."], give: [['letter', 3]] },
      { who: 'hob', goal: 'Deliver a letter to Old Hob (Mount Hollow)', need: [['letter', 1]], say: ["My pension! Saved me a trip to town. My knees thank you. All three of them. Long story."] },
      { who: 'farley', goal: 'Deliver a letter to Farley (Meadowlark Ranch)', need: [['letter', 1]], say: ["Feed order confirmed. The cows will be pleased. They read the post too, y'know."] },
      { who: 'silas', goal: 'Deliver a letter to Captain Silas (the beach)', need: [['letter', 1]], say: ["Tide charts! Arr, just in time. A sailor without charts is just a man in a damp hat."] },
      { who: 'tomas', goal: 'Report back to Tomas', say: ['All delivered? In this weather? You\'re a hero. An honorary postie! Here, your wages and my lucky cap. Well, the wages.'] },
    ],
    reward: (g) => { g.s.gold += 900; g.addPts('tomas', 200); g.addPts('hob', 50); g.addPts('farley', 50); g.addPts('silas', 50); }, rewardText: '900g and friendship',
  },
  {
    id: 'catering', title: 'The Café Catering Job', kind: 'quest',
    steps: [
      { who: 'clem', goal: 'Talk to Clem at the café', say: ["Love, I'm in a pickle. The Mayor's booked a 'surprise' party for Marjorie and told the whole town, including Marjorie. I need ingredients, fast."] },
      { who: 'clem', goal: 'Bring Clem 5 Eggs', need: [['g:egg', 5]], say: ['Perfect! Now for the cake I need flour. Well, wheat. Five should do it.'] },
      { who: 'clem', goal: 'Bring Clem 5 Wheat', need: [['wheat', 5]], say: ['Lovely! And the finishing touch: something sweet on top. Three berries of any kind.'] },
      { who: 'clem', goal: 'Bring Clem 3 berries', need: [['g:berry', 3]], say: ["[happy] Done! The cake is magnificent. Marjorie pretended to be surprised. Bramble cried. Here, your share of the fee, and a slice. Of the money. The cake's gone."] },
    ],
    reward: (g) => { g.s.gold += 1200; g.addPts('clem', 250); g.addPts('marjorie', 100); g.addPts('bramble', 100); }, rewardText: '1,200g and friendship',
  },
  {
    id: 'lamp', title: 'Light in the Dark', kind: 'quest',
    steps: [
      { who: 'isolde', goal: 'Visit Isolde at the lighthouse (east beach)', say: ["The lamp's failing, dear. It needs good coal, and a proper fire quartz to focus the flame. My knees won't manage the mines."] },
      { who: 'isolde', goal: 'Bring Isolde 5 Coal and 1 Fire Quartz', need: [['coal', 5], ['fire_quartz', 1]], say: ["[happy] There. Look at it burn! Every boat on this coast will find its way home tonight. Take this little model. I carved it in the long winter."], after: (g) => { g.s.flags.lampLit = true; } },
    ],
    reward: (g) => { g.addItem('lighthouse_model'); g.addPts('isolde', 300); }, rewardText: 'Lighthouse Model, and a brighter beam to guide you home through fog',
  },
  {
    id: 'shells', title: 'The School Shell Project', kind: 'quest',
    steps: [
      { who: 'hazel', goal: 'Talk to Hazel at the school', say: ["The children are doing a project on the seashore. Could you help? We need one each of a clam, a cockle and a mussel. Real ones. Wren tried to draw them. They looked like potatoes."] },
      { who: 'hazel', goal: 'Bring Hazel a Clam, a Cockle and a Mussel', need: [['clam', 1], ['cockle', 1], ['mussel', 1]], say: ["[happy] Wonderful! The children will be thrilled. Milo has already named the mussel. It's called Kevin Two."] },
    ],
    reward: (g) => { g.s.gold += 600; g.addPts('hazel', 200); g.addPts('wren', 80); g.addPts('milo', 80); g.addPts('poppy', 40); }, rewardText: '600g and friendship with the school',
  },
];

const GROUP: Record<string, string[]> = { flower: ['sunbell', 'moonpetal'], egg: ['egg', 'duck_egg'], berry: ['strawberry', 'blueberry', 'cranberry', 'sweetberry', 'blackberry', 'cherry'] };
function needCount(g: Game, id: string, minQ = 0) {
  const ids = id.startsWith('g:') ? GROUP[id.slice(2)] : [id];
  let n = 0; for (const st of g.s.inv) if (st && ids.includes(st.id) && (st.q || 0) >= minQ) n += st.n;
  return n;
}
function takeNeed(g: Game, id: string, n: number, minQ = 0) {
  const ids = id.startsWith('g:') ? GROUP[id.slice(2)] : [id];
  for (let i = 0; i < g.s.inv.length && n > 0; i++) { const st = g.s.inv[i]; if (st && ids.includes(st.id) && (st.q || 0) >= minQ) { const k = Math.min(n, st.n); st.n -= k; n -= k; if (st.n <= 0) g.s.inv[i] = null; } }
  g.ui.renderHotbar();
}
export const needName = (id: string) => (id.startsWith('g:') ? { flower: 'Sunbell/Moonpetal', egg: 'Eggs', berry: 'berries' }[id.slice(2)] : itemName(id));

export function storyState(g: Game, id: string): { step: number; day: number } | undefined { return g.s.stories[id]; }

/** The step a story is waiting on, if it is active. */
export function currentStep(g: Game, st: Story) {
  const ss = g.s.stories[st.id];
  if (!ss || ss.step < 0 || ss.step >= st.steps.length) return null;
  return st.steps[ss.step];
}

/** Called from talk(): returns true if this conversation advanced a story or quest. */
export function storyTalk(g: Game, n: Npc): boolean {
  const s = g.s, id = n.def.id;
  for (const st of STORIES) {
    let ss = s.stories[st.id];
    if (!ss && st.start && st.start.who === id && st.start.cond(g)) { ss = s.stories[st.id] = { step: 0, day: absDay(s) }; g.ui.toast(`📖 New story: ${st.title}`); }
    if (!ss || ss.step < 0 || ss.step >= st.steps.length) continue;
    const step = st.steps[ss.step];
    if (step.who !== id) continue;
    if (step.wait && absDay(s) - ss.day < step.wait) continue;
    if (step.minTime && s.time < step.minTime) continue;
    if (step.map && g.map.id !== step.map) continue;
    if (step.need && !step.need.every(([iid, k]) => needCount(g, iid, step.minQ) >= k)) {
      g.ui.dialog(n.def.name, `${step.goal}. (You have ${step.need.map(([iid, k]) => `${Math.min(k, needCount(g, iid, step.minQ))}/${k} ${needName(iid)}`).join(', ')}${step.minQ ? ', gold quality or better' : ''}.)`, { portrait: '_' });
      return true;
    }
    if (step.need) for (const [iid, k] of step.need) takeNeed(g, iid, k, step.minQ);
    advance(g, st, ss, step, n);
    return true;
  }
  return false;
}

function advance(g: Game, st: Story, ss: { step: number; day: number }, step: Step, n: Npc) {
  const s = g.s;
  ss.step++; ss.day = absDay(s);
  const done = ss.step >= st.steps.length;
  g.audio.villagerTheme(n.def.id);
  g.ui.dialog(n.def.name, step.say, {
    portrait: '_', sub: st.title,
    onClose: () => {
      g.audio.clearOverride(); g.updateMusic(true);
      for (const [iid, k] of step.give || []) g.addItem(iid, k);
      step.after?.(g);
      if (done) { st.reward(g); ss.step = 999; g.audio.sfx('solve'); g.ui.toast(`✅ ${st.title} complete! ${st.rewardText}`); }
      else g.ui.toast(`📖 ${st.title}: ${st.steps[ss.step].goal}`);
    },
  });
}

/** The notice board offers the next Help Wanted chain whose prerequisites are met. */
export function boardChain(g: Game): Story | null {
  const s = g.s;
  if (STORIES.some((st) => st.kind === 'quest' && s.stories[st.id] && s.stories[st.id].step < st.steps.length)) return null;
  const avail = STORIES.filter((st) => st.kind === 'quest' && !s.stories[st.id]).filter((st) => {
    if (st.id === 'stormmail') return s.weather === 'rain' || s.weather === 'storm';
    if (st.id === 'lamp') return s.rel.isolde?.met;
    return true;
  });
  return avail[(absDay(s) + s.seed) % Math.max(1, avail.length)] || null;
}
export function startChain(g: Game, st: Story) { g.s.stories[st.id] = { step: 0, day: absDay(g.s) }; g.ui.toast(`📋 Accepted: ${st.title}. ${st.steps[0].goal}.`); }

/** Villagers with something to say for a story or quest right now (for map markers and "!" emotes). */
export function storyTargets(g: Game): Set<string> {
  const out = new Set<string>();
  for (const st of STORIES) {
    const ss = g.s.stories[st.id];
    if (!ss && st.start && st.start.cond(g)) out.add(st.start.who);
    const step = currentStep(g, st);
    if (step && (!step.wait || absDay(g.s) - ss!.day >= step.wait)) out.add(step.who);
  }
  return out;
}

// ======================= GOSSIP =======================
const GOSSIP: Record<string, string[]> = {
  pearl: ['I heard you found a PEARL! The whole town\'s talking about it.', 'A pearl, they say! Did you keep it? I\'d keep it.'],
  fainted: ['Was that you fainting in the mines? Dr. Juniper said something about "stubborn farmers".', 'Heard you had a little nap down in the mines. Mind yourself down there.'],
  koi: ["They say you caught a Glimmer Koi! Hob's been trying for forty years."],
  harvest_win: ["First place at the Harvest Fair! Clem's still not over it."],
  married: ['Congratulations on the wedding! Lovely ceremony. The Mayor\'s speech was only forty minutes!'],
  museum: ["Is it true you've filled the whole museum? Bramble's commissioning a plaque."],
  islands: ["Silas says you've been sailing to the outer isles. Brave! Or daft. Bit of both."],
  boss: ['You defeated something called the Stone King?! Hob says he\'s "not even surprised". He\'s very surprised.'],
  flower_show: ["You beat Marjorie at flowers! Nobody beats Marjorie at flowers!"],
  baby: ['A little one at the farm! Congratulations! If they need a babysitter, I know a beetle.'],
  legend: ['You caught a legendary fish! Goldie\'s pretending she\'s not jealous.'],
  project_pier: ['The new pier is wonderful! I walked to the end and back twice. My feet are very proud.'],
  project_library: ["A library! I've already borrowed six books. I've read none of them. That's how libraries work, right?"],
  project_bandstand: ['Did you hear Desmond on the new bandstand? He played for three hours. Pippa had to unplug him.'],
  election: ['What an election! The most excitement this town has had since the goose incident.', 'I voted! I won\'t say who for. ...It was the one with the moustache. Or not.'],
  sunken: ['A whole CITY under the mountain?! Hob says he "always knew". He did not always know.'],
  vault: ["You found the Founder's own vault! Bramble wants to put your portrait next to Greeb's. Slightly lower."],
  serpent: ['They say a sea serpent follows your boat now! Silas is calling it "the best thing that ever happened to tourism".'],
  treasure: ['Someone saw you digging up a treasure chest! Is it pirate gold? Tell me it\'s pirate gold.'],
};
export function addGossip(g: Game, key: string) { g.s.gossip = (g.s.gossip || []).filter((x: any) => x.key !== key); g.s.gossip.push({ key, day: absDay(g.s) }); }
/** Maybe returns a gossip line for this villager (first chat of the day, recent news only). */
export function gossipLine(g: Game, npcId: string): string | null {
  const recent = (g.s.gossip || []).filter((x: any) => absDay(g.s) - x.day <= 5 && !g.s.flags[`gs_${npcId}_${x.key}`]);
  if (!recent.length || Math.random() > 0.35) return null;
  const pick = recent[Math.floor(Math.random() * recent.length)];
  g.s.flags[`gs_${npcId}_${pick.key}`] = true;
  const lines = GOSSIP[pick.key]; if (!lines) return null;
  const line = lines[Math.floor(Math.random() * lines.length)];
  g.s.flags._lastGossip = line;
  return line;
}

// ======================= CHANCE ENCOUNTERS =======================
interface Encounter { id: string; map: string; who: string[]; lines: [string, string][]; choices?: { label: string; reply: [string, string]; pts: Record<string, number> }[]; }
const ENCOUNTERS: Encounter[] = [
  { id: 'kevin', map: 'town', who: ['milo', 'wren'], lines: [['milo', "[sad] Kevin escaped! My BEETLE! Have you seen him? He's green. Very green."], ['wren', '[surprised] A creature on the loose! This is my moment!']],
    choices: [{ label: '"I think he went towards the flowerbeds."', reply: ['milo', '[happy] KEVIN! There you are! Thank you!'], pts: { milo: 60, wren: 30 } }, { label: '"Beetles can fly, you know."', reply: ['milo', "[surprised] He can FLY?! That's even better!"], pts: { milo: 40 } }] },
  { id: 'argue', map: 'town', who: ['bramble', 'marjorie'], lines: [['bramble', 'The fountain should face the town hall, Marjorie. Civic dignity!'], ['marjorie', 'It should face the flowers, dear. Floral dignity.']],
    choices: [{ label: '"The flowers, obviously."', reply: ['marjorie', '[happy] A person of taste!'], pts: { marjorie: 60, bramble: -10 } }, { label: '"The town hall, surely."', reply: ['bramble', '[happy] Ha! Democracy has spoken!'], pts: { bramble: 60, marjorie: -10 } }, { label: '"Could it spin?"', reply: ['bramble', '[surprised] ...Write that down, Marjorie.'], pts: { bramble: 30, marjorie: 30 } }] },
  { id: 'directions', map: 'station', who: ['fennick'], lines: [['fennick', "[surprised] Pardon me! I've been coming here eleven years and I still can't find the café. Which way?"]],
    choices: [{ label: '"South into town, then the café is north of the square."', reply: ['fennick', '[happy] Splendid! I\'ll knock a little off your next purchase. A very little.'], pts: { fennick: 80 } }, { label: '"Follow your nose."', reply: ['fennick', 'Ah, I smell... trains. Mostly trains.'], pts: { fennick: 10 } }] },
  { id: 'fish_brag', map: 'beach', who: ['goldie', 'silas'], lines: [['silas', 'I once caught a tuna THIS big!'], ['goldie', "[angry] Dad, that's the same tuna you told me about yesterday. It's grown a foot."]] },
  { id: 'doctor', map: 'forest', who: ['juniper', 'mortimer'], lines: [['juniper', 'Mortimer, that mushroom is poisonous.'], ['mortimer', "[happy] Only to non-wizards, my dear!"], ['juniper', '[angry] You are a RETIRED wizard.']] },
  { id: 'smiths', map: 'town', who: ['rowan', 'hob'], lines: [['hob', "Your grip's wrong, lad. Hold the hammer like it owes you money."], ['rowan', "[sad] Grandad, I've been doing this for ten years."]] },
  { id: 'homework', map: 'town', who: ['poppy', 'wren'], lines: [['wren', "Poppy, is a moth a creature? For my book?"], ['poppy', "[happy] ...Yes. Put it in. Moths are underrated."]] },
  { id: 'postman', map: 'beach', who: ['tomas', 'isolde'], lines: [['tomas', "Letter for the lighthouse! Up a hundred and twelve stairs. Again."], ['isolde', "[happy] You could just shout it, dear."]] },
];
export function maybeEncounter(g: Game) {
  const s = g.s, m = g.map;
  if (!m.outdoor || Math.random() > 0.35) return;
  for (const e of [...ENCOUNTERS].sort(() => Math.random() - 0.5)) {
    if (e.map !== m.id || s.flags['enc_' + e.id] === absDay(s)) continue;
    if (s.flags['enc_' + e.id] && absDay(s) - s.flags['enc_' + e.id] < 7) continue;
    const npcs = e.who.map((id) => g.npc(id));
    if (npcs.some((n) => !n || n.map !== m.id) || npcs.some((n) => !s.rel[n.def.id].met)) continue;
    s.flags['enc_' + e.id] = absDay(s);
    for (const n of npcs) { n.freeze = 6; n.emote = { type: 'exclaim', t: 2 }; }
    setTimeout(() => runScene(g, e.lines, e.choices), 600);
    return;
  }
}
/** Plays a short scene: each line spoken by a villager, with their portrait and expression. */
export function runScene(g: Game, lines: [string, string][], choices?: { label: string; reply: [string, string]; pts: Record<string, number> }[], onDone?: () => void, inScene = false) {
  // every scene can be skipped (the Skip button): it closes the dialog and carries on as if it had finished
  let cancelled = false;
  g.sceneSkip = () => { cancelled = true; g.ui.dialogEl.classList.add('hidden'); g.ui.dopts = {}; if (!inScene) onDone?.(); };
  const step = (i: number) => {
    if (cancelled) return;
    if (i >= lines.length) {
      if (choices?.length) {
        const [lastWho] = lines[lines.length - 1];
        g.ui.dialog(NPC_BY_ID[lastWho]?.name || '', 'What do you say?', { portrait: '_', choices: choices.map((c) => ({ label: c.label, fn: () => { for (const [id, p] of Object.entries(c.pts)) g.addPts(id, p); runScene(g, [c.reply], undefined, onDone, inScene); } })) });
      } else { g.sceneSkip = null; onDone?.(); }
      return;
    }
    const [who, text] = lines[i];
    const def = NPC_BY_ID[who];
    g.ui.dialog(def ? def.name : '', text, { portrait: def ? '_' : undefined, onClose: () => step(i + 1) });
  };
  step(0);
}

// ======================= WEDDINGS & ANNIVERSARIES =======================
export function weddingScene(g: Game) {
  const s = g.s; const spouse = s.spouse!;
  const def = NPC_BY_ID[spouse];
  g.transitioning = true; g.ui.fade(true);
  setTimeout(() => {
    g.enterMap('town', 40, 30, 3);
    const ring = g.npcs.filter((n) => !n.def.id.startsWith('child_') && n.def.id !== spouse);
    ring.forEach((n, i) => { const a = (i / ring.length) * Math.PI * 2; n.place('town', Math.round(40 + Math.cos(a) * 5), Math.round(30 + Math.sin(a) * 3.5)); n.freeze = 60; n.emote = { type: i % 3 ? 'heart' : 'note', t: 6 }; });
    const sp = g.npc(spouse); sp.place('town', 41, 30); sp.freeze = 60; sp.dir = 1; g.player.dir = 2;
    g.ui.fade(false); g.transitioning = false;
    g.fireworksT = 3;
    runScene(g, [
      ['bramble', "Friends, neighbours, geese who may be listening! We gather in this square to celebrate the marriage of {player} and " + def.name + '.'],
      ['bramble', "I have prepared a short speech. *forty minutes later* ...and THAT is why the fountain doesn't work on Tuesdays. Anyway!"],
      [spouse, `[blush] {player}... I never thought I'd find someone who makes this town feel even more like home. I'm yours. Always.`],
      ['bramble', '[happy] By the power vested in me by the Driftwood Hollow Council, of which I am also the only member... you may now kiss!'],
    ], undefined, () => {
      g.fireworksT = 12;
      for (const n of g.npcs) n.freeze = 0;
      g.ui.toast(`💍 Married to ${def.name}! They've moved into the farmhouse.`);
    });
  }, 400);
}
export function anniversaryCheck(g: Game, lines: string[]) {
  const s = g.s;
  if (!s.spouse || !s.weddingDate || !s.rel[s.spouse]?.married) return;
  if (s.season === s.weddingDate[0] && s.day === s.weddingDate[1] && s.year > s.weddingDate[2]) {
    const years = s.year - s.weddingDate[2];
    lines.push(`💕 Today is your ${years === 1 ? 'first' : `${years}-year`} wedding anniversary! ${NPC_BY_ID[s.spouse].name} left you a gift.`);
    g.addItem(['chocolates', 'pearl', 'moon_pearl', 'emerald'][Math.min(3, years - 1)], 1, true);
    g.addPts(s.spouse, 100);
  }
}

// ======================= YOUR CHILDREN =======================
export interface Child { id: string; name: string; born: number; look: Look; stage: 'baby' | 'toddler' | 'child'; }
export function childStage(g: Game, c: Child): Child['stage'] { const age = absDay(g.s) - c.born; return age < 14 ? 'baby' : age < 28 ? 'toddler' : 'child'; }

/** Children become villagers you can talk to and gift, with their own little schedules. */
export function registerChild(c: Child, idx: number): NpcDef {
  const existing = NPCS.find((n) => n.id === c.id); if (existing) return existing;
  const def: NpcDef = {
    id: c.id, name: c.name, title: 'Your child', romance: false, look: { ...c.look, kid: true },
    schedule: [{ t: 360, at: `house:child${idx}` }],
    loves: ['candy', 'sweetberry', 'pancakes', 'butterfly'], likes: ['egg', 'strawberry', 'blackberry', 'firefly'], hates: ['coffee', 'eggplant'],
    intro: `Hi! It's me, ${c.name}!`,
    lines: [[`I love you, {player}!`, 'Can we go to the beach? Please please please?', "Wren says there's a moss creature in the forest! Is it true?", 'Milo showed me his beetle. His name is Kevin.'], [], [], []],
    react: { love: 'WOW! Thank you thank you thank you!', like: 'Yay! Thanks!', meh: 'Okay! Thanks!', hate: 'Eww!' },
  };
  NPCS.push(def); NPC_BY_ID[def.id] = def;
  return def;
}
export function childSchedule(g: Game, c: Child, idx: number): string {
  const st = childStage(g, c), t = g.s.time;
  if (st === 'baby') return 'away';
  if (st === 'toddler') return `house:child${idx}`;
  const dow = (g.s.day - 1) % 7;
  if (dow < 5 && t >= 540 && t < 780) return `school:desk${4 + idx}`;
  if (t >= 780 && t < 1080) return 'farm:field';
  return `house:child${idx}`;
}
export function childOvernight(g: Game, lines: string[]) {
  const s = g.s;
  if (!s.spouse || !s.rel[s.spouse]?.married) return;
  for (const c of s.children) { const prev = c.stage; c.stage = childStage(g, c); if (prev !== c.stage) lines.push(c.stage === 'toddler' ? `👣 ${c.name} took their first steps!` : `🎒 ${c.name} is old enough for Hazel's school now!`); }
  if (s.flags.babyDue && absDay(s) >= s.flags.babyDue) { s.flags.babyDue = null; s.flags.nameBaby = true; }
  const married = s.weddingAbs ? absDay(s) - s.weddingAbs : 0;
  if (!s.flags.babyDue && !s.flags.nameBaby && !s.flags.askChild && s.children.length < 2 && s.houseLvl >= 2 && married >= 7 && Math.random() < 0.12) s.flags.askChild = true;
}
export function makeChildLook(g: Game): Look {
  const p = g.s.look, sp = NPC_BY_ID[g.s.spouse!]?.look || p;
  const pick = <T,>(a: T, b: T) => (Math.random() < 0.5 ? a : b);
  return { skin: pick(p.skin, sp.skin), hair: pick(p.hair, sp.hair), style: pick('short', 'pony'), shirt: pick('#e8a040', '#5ab0e0'), pants: '#4a3a2a', eyes: pick(p.eyes || '#3a2a1a', sp.eyes || '#3a2a1a'), kid: true };
}
export function cropName(id: string) { return CROPS[id]?.name || id; }

import type { Look } from '../render/art';

export interface NpcDef {
  id: string; name: string; title: string; romance: boolean;
  look: Look;
  schedule: { t: number; at: string }[];
  loves: string[]; likes: string[]; hates: string[];
  intro: string;
  lines: string[][]; // by heart tier: 0-2, 3-5, 6-8, 9-10
  rain?: string[];
  events?: Record<number, string>; // one-off lines at heart thresholds
  dating?: string[];
  spouse?: string[];
  react: { love: string; like: string; meh: string; hate: string };
  shop?: string;
  /** Days of the week (0 = Mon ... 6 = Sun) this villager is in town. Absent = every day. */
  days?: number[];
}

const h = (hh: number, mm = 0) => hh * 60 + mm;

export const NPCS: NpcDef[] = [
  {
    id: 'bramble', name: 'Mayor Bramble', title: 'Mayor of Driftwood Hollow', romance: false,
    look: { skin: '#f0c8a0', hair: '#d8d8d8', style: 'bald', shirt: '#6a3a7a', pants: '#3a2a3a', hat: 'top', beard: '#d8d8d8' },
    schedule: [{ t: h(6), at: 'manor:in' }, { t: h(9), at: 'town:square_n' }, { t: h(12), at: 'manor:in' }, { t: h(14), at: 'town:board' }, { t: h(18), at: 'cafe:seat5' }, { t: h(21), at: 'manor:in' }],
    loves: ['pumpkin_soup', 'old_coin', 'underpants'], likes: ['bread', 'coffee', 'pumpkin', 'dandelion', 'sunbell'], hates: ['sock', 'seaweed', 'driftwood'],
    intro: "Ah! The new farmer! Welcome to Driftwood Hollow, three-time runner-up for 'Most Adequate Village'. With your help, this year we shall be adequate-er than ever!",
    lines: [
      ["Do keep the farm tidy. The Tidiest Town judges could arrive at any moment. They never have. But they COULD.", "I've been mayor for 22 years. Nobody else ran. I like to call it a landslide.", "The fountain was installed by my great-grandfather. It has never once worked on a Tuesday.", "If you see a goose, do not make eye contact. Long story. Town-wide policy."],
      ["You're settling in far better than the last farmer. He left after the Goose Incident. We don't talk about the Goose Incident.", "I practise my speeches on the ducks. Tough crowd. One of them heckled.", "The founder of this town, Greeb, was a visionary. Also, I'm told, about four feet tall. Hence the hat."],
      ["Between you and me, {player}, the town feels more alive since you arrived. Even the fountain gurgled hopefully on Tuesday.", "I've started drafting a speech about you. It's mostly adjectives at this stage."],
      ["When I retire, I want my portrait hung next to Greeb's. Slightly higher. Just slightly.", "You're the heart of this town now. Don't tell the fountain, it gets jealous."],
    ],
    rain: ["Rain! Excellent for the crops, terrible for my hat."],
    events: { 3: "Ahem. {player}. A delicate matter. I have... misplaced my lucky ceremonial undergarments. In the mines. Do NOT ask how. If you find them, there is a reward. And eternal discretion." },
    react: { love: "My word! This is magnificent! I shall mention you in my next speech. Twice!", like: "How very thoughtful. The town thanks you. I am the town, in a sense.", meh: "Ah. A gift. How... municipal.", hate: "I shall have this filed. Under 'B'. For 'bin'." },
  },
  {
    id: 'pippa', name: 'Pippa', title: 'Larkspur Provisions', romance: false, shop: 'store',
    look: { skin: '#f8d8b8', hair: '#d06a3a', style: 'bun', shirt: '#5aa070', pants: '#3a4a6a', dress: true },
    schedule: [{ t: h(6), at: 'store:home' }, { t: h(8, 30), at: 'store:counter' }, { t: h(17, 30), at: 'cafe:seat1' }, { t: h(21), at: 'store:home' }],
    loves: ['strawberry', 'chanterelle', 'berry_tart'], likes: ['sunbell', 'egg', 'milk', 'dandelion', 'bread'], hates: ['coal', 'sock'],
    intro: "Ooh, a new face! I'm Pippa, I run Larkspur Provisions. Seeds, snacks, gossip, all very reasonably priced. The gossip is free. Mostly.",
    lines: [
      ["Turnips are a great starter crop. Fast, cheap, and they never talk back.", "Bramble asked me to stock 'ceremonial goose repellent'. I don't know what that is and neither does he.", "Fun fact: I've memorised the price of every item in the shop. Not-fun fact: I dream about it."],
      ["Rowan bought a notebook last week and blushed when I asked what for. Poetry. Definitely poetry.", "If you plant strawberries in spring, they keep coming back. Like Hob's stories!"],
      ["You're my favourite customer, {player}. Don't tell Bramble, he thinks it's him.", "I put aside the best seeds for you. Shh."],
      ["Running a shop gets lonely sometimes. You make the days brighter, you know that?"],
    ],
    react: { love: "Oh my stars, you remembered! You're an absolute treasure!", like: "Aww, thank you! I'm going to put this on the counter so everyone sees.", meh: "Oh! Thanks, {player}.", hate: "Er... I'll just... restock this. Somewhere far away." },
  },
  {
    id: 'rowan', name: 'Rowan', title: 'Ember Forge', romance: true, shop: 'forge',
    look: { skin: '#c88a5a', hair: '#2a2a2a', style: 'spiky', shirt: '#8a3a2a', pants: '#3a3a3a' },
    schedule: [{ t: h(6), at: 'home_rowan:in' }, { t: h(9), at: 'forge:counter' }, { t: h(16), at: 'town:forge_out' }, { t: h(19), at: 'cafe:seat2' }, { t: h(22), at: 'home_rowan:in' }],
    loves: ['fire_quartz', 'gold', 'emerald', 'coffee'], likes: ['iron', 'copper', 'amethyst', 'fish_stew', 'quartz'], hates: ['moonpetal', 'sunbell', 'seaweed'],
    intro: "Oh. Hi. I'm Rowan. I run the forge. If your tools need upgrading, bring ore. If you need conversation... I'm working on that.",
    lines: [
      ["Copper, iron, gold. Bring me five of any and I'll make your tools sing. Metaphorically. They don't actually sing. Yet.", "Hammering is like music. Loud, repetitive music that the neighbours complain about.", "..."],
      ["I wrote a poem about iron ore. It's called 'Iron Ore'. That's the whole poem.", "Old Hob taught me smithing. He also taught me to never trust a cave that hums."],
      ["You're easy to talk to, {player}. That's... rare. For me.", "I made you a horseshoe for luck. Then I remembered you don't have a horse. Keep it anyway."],
      ["When the forge is quiet at night, I think about you. Is that weird? That was weird. Forget I said it. Don't forget it."],
    ],
    events: { 4: "I wrote another poem. It's about... someone who arrived on a train. It's not about you. It's a little bit about you.", 7: "Can I tell you something? Before you came, I mostly talked to the anvil. Now I talk to you. The anvil's jealous." },
    dating: ["I've started a new poem. It's ninety percent your name.", "Meet me at the café later? I'll pay. I'll overpay, probably. I'm nervous."],
    spouse: ["Morning. I sharpened your hoe while you slept. Romantic, right?", "I love our home. It's warm, like a forge, but with fewer sparks. Mostly."],
    react: { love: "This... this is perfect. You actually get me. Thank you.", like: "Oh, nice. Thanks. Really.", meh: "Uh, thanks.", hate: "Flowers? I... sneeze. A lot. Sorry." },
  },
  {
    id: 'goldie', name: 'Goldie', title: 'Sailor & Fisher', romance: true,
    look: { skin: '#e8b890', hair: '#f0c040', style: 'pony', shirt: '#2a6a9a', pants: '#e8e0c8', hat: 'bandana' },
    schedule: [{ t: h(6), at: 'beach:dock_end' }, { t: h(13), at: 'beach:shore' }, { t: h(18), at: 'cafe:seat3' }, { t: h(21), at: 'home_goldie:in' }],
    loves: ['tuna', 'pufferfish', 'coral', 'pearl', 'mango'], likes: ['sardine', 'fish_stew', 'coconut', 'clam'], hates: ['sock', 'turnip'],
    intro: "Ahoy, landlubber! Goldie Fenn, best angler on this coast. Here, take my spare rod. Can't have a neighbour who doesn't fish. That's just sad.",
    lines: [
      ["The sea's in a good mood today. You can tell by how hard it slaps the dock.", "Silas says he once wrestled a squid. Silas says a lot of things.", "Fish bite better at dawn. So do I. Don't talk to me before coffee."],
      ["Ever sailed out past the reef? There are islands out there that weren't there yesterday. I'm not crazy. Mostly.", "If you get a boat from Silas, I'll race you. I'll win, but I'll race you."],
      ["You've got salt in your veins, {player}. I can tell. That's a compliment, not a medical diagnosis.", "I named a fish after you. Then I ate it. It's a tradition. Probably."],
      ["Sunsets used to be just sunsets. Now I keep wanting to show them to you."],
    ],
    events: { 4: "Want to know a secret? Dive spots bubble when there's something good below. I found a pearl once. Kept it in my sock drawer. Then I lost the drawer.", 7: "I've sailed every inch of this coast. Never wanted anyone in the boat with me before. Just so you know." },
    dating: ["Hey, sweetheart. Caught you looking at me. Caught. Fishing joke. I'm hilarious.", "Let's go sailing at sunset sometime. I'll steer. You look pretty."],
    spouse: ["Morning! I already checked the tides. They're tidal. Love you.", "Our home's the best harbour I've ever docked in."],
    react: { love: "No way! You know me so well it's scary. Thank you!", like: "Ha! Nice one, thanks!", meh: "Oh. Cool. Cheers.", hate: "A turnip? What am I, a rabbit?" },
  },
  {
    id: 'ellis', name: 'Ellis', title: 'Painter', romance: true,
    look: { skin: '#f0d0b0', hair: '#6a3a8a', style: 'long', shirt: '#e8e0c8', pants: '#4a5a3a', glasses: true },
    schedule: [{ t: h(6), at: 'home_ellis:in' }, { t: h(9), at: 'town:square_w' }, { t: h(13), at: 'forest:river' }, { t: h(17), at: 'town:square_e' }, { t: h(20), at: 'home_ellis:in' }],
    loves: ['moonpetal', 'amethyst', 'sock', 'coffee'], likes: ['sunbell', 'blackberry', 'quartz', 'coral', 'rainbow_shell'], hates: ['coal', 'stone', 'hay'],
    intro: "Mm? Oh. You're the new one. I'm Ellis. I paint. Mostly the fountain. It's the only thing in town that holds still long enough.",
    lines: [
      ["Art is suffering. Also, this paint is three years old.", "I'm working on a series called 'Grey Things In Driftwood Hollow'. It's a long series.", "Don't look at my canvas. Okay, you can look. Okay, stop looking."],
      ["You've got interesting colours, {player}. Mud brown, mostly. In a good way.", "I collect odd socks. Each one has a story. None of them have a partner. Relatable."],
      ["I painted your farm from the hill. It looked... hopeful. I haven't painted hopeful in a while.", "Wren thinks there's a moss creature in the forest. I've painted it. I've never seen it. I just believe her."],
      ["You're my favourite thing to paint. Don't make it weird. I already did."],
    ],
    events: { 4: "Here's a thing nobody knows: I painted the mushroom ring in the forest and noticed the stones have symbols. Sun, rain, leaf, moon, star. I think they're in the wrong order. Or waiting for someone to find the right one.", 7: "I used to paint alone because it was easier. Now it's just quieter. I don't like quiet as much anymore." },
    dating: ["I've run out of purple paint. I used it all on a painting of you. Worth it.", "Sit for me sometime? I'll paint you as a noble knight. Or a noble turnip. Your call."],
    spouse: ["Good morning, my favourite subject.", "I hung your portrait in the hall. It follows you with its eyes. Intentionally."],
    react: { love: "Oh. Oh! This is... I'm going to paint this. I'm going to paint YOU holding this.", like: "Hm. That's actually nice. Thank you.", meh: "Thanks, I guess.", hate: "Is this... a rock? Is this conceptual?" },
  },
  {
    id: 'juniper', name: 'Dr. Juniper', title: 'Vale Clinic & Herbs', romance: true, shop: 'clinic',
    look: { skin: '#a86a4a', hair: '#1a1a2a', style: 'short', shirt: '#f0f0f0', pants: '#3a6a5a' },
    schedule: [{ t: h(6), at: 'clinic:in' }, { t: h(9), at: 'clinic:counter' }, { t: h(15), at: 'forest:mushrooms' }, { t: h(19), at: 'clinic:in' }],
    loves: ['chanterelle', 'mushroom', 'emerald', 'tonic'], likes: ['wild_garlic', 'hazelnut', 'holly', 'pumpkin_soup', 'milk'], hates: ['mystery_pie', 'sock', 'coffee'],
    intro: "Hello! Dr. Juniper Vale. Doctor, herbalist, and amateur mycologist, that's mushrooms. If you get hurt, come see me. If you find interesting mushrooms, DEFINITELY come see me.",
    lines: [
      ["Remember to eat! Your energy matters. And not Clem's mystery pie. I've seen the reports.", "Did you know some fungi are bioluminescent? I did. I know a lot of things. Mostly about fungi.", "Mining is dangerous. Carry healing tonics. And a friend. Preferably a friend with healing tonics."],
      ["I found a mushroom shaped like Mayor Bramble yesterday. I haven't told him. I've told everyone else.", "The forest at dusk has the best chanterelles. And possibly ghosts. Unconfirmed."],
      ["You're surprisingly good company for someone who keeps getting dirt in my clinic, {player}.", "I've started saving the rare mushrooms for you. That's basically a love letter, scientifically."],
      ["I never thought I'd find someone as interesting as a mushroom. And yet."],
    ],
    events: { 4: "Professional opinion: you work too hard. Prescription: sit with me by the river sometime. It's very medical.", 7: "I've catalogued 214 species of fungi. I've never catalogued a feeling before. I think I'm catalogueing one now." },
    dating: ["Your heart rate seems elevated. Oh wait, that's mine.", "Mushroom foraging date? It's romantic if you squint and also love mushrooms."],
    spouse: ["Morning, love. I made you a herbal tea. It's mostly herbs. Mostly.", "You're my favourite discovery."],
    react: { love: "Oh, this is a magnificent specimen! I'm going to press it. And frame it. And cry a little.", like: "Ooh, how lovely! Thank you!", meh: "Thank you, that's kind.", hate: "Medically speaking, absolutely not." },
  },
  {
    id: 'hob', name: 'Old Hob', title: 'Retired Miner', romance: false,
    look: { skin: '#e0b090', hair: '#e8e8e8', style: 'short', shirt: '#6a5a3a', pants: '#3a3a4a', beard: '#f0f0f0', hat: 'miner' },
    schedule: [{ t: h(6), at: 'home_hob:in' }, { t: h(8), at: 'mountain:mine_mouth' }, { t: h(12), at: 'cafe:seat4' }, { t: h(16), at: 'mountain:lake' }, { t: h(20), at: 'home_hob:in' }],
    loves: ['gold', 'fish_stew', 'lantern', 'emerald'], likes: ['coal', 'iron', 'bread', 'coffee', 'pumpkin_soup'], hates: ['sunbell', 'moonpetal'],
    intro: "Eh? A new miner? Farmer? Same thing, both involve dirt. Name's Hob. Here, take this old sword. The mines have critters, and critters have opinions.",
    lines: [
      ["I once mined a gem so big it had its own weather. True story. Mostly.", "The deeper you go, the better the ore. And the angrier the dust puffs.", "Every five floors there's a lift. Saves the knees. I have no knees left. Just memories of knees."],
      ["Fire quartz comes from deep down, past floor twelve. Something even deeper is always cold and wants it. Don't ask me how I know.", "Lost my old lantern years ago. Buried it, actually. Under the lone stone by the lake, on the sunrise side. Then I forgot which stone. Then I forgot which lake."],
      ["You remind me of me, {player}. Before the back went. And the hair. And the knees.", "Rowan was a scrawny kid when I taught him. Still scrawny. Good smith though."],
      ["When I'm gone, the mountain's yours to look after. Not yet though. I've got at least ten more tall tales in me."],
    ],
    react: { love: "Well I'll be! Haven't had one of these since the Great Cave-In of... well, a while. Thank you, friend.", like: "Ha! Good stuff. Cheers.", meh: "Mm. Ta.", hate: "Flowers? I'm a miner, not a meadow." },
  },
  {
    id: 'clem', name: 'Clem', title: 'The Kettle & Crumb', romance: false, shop: 'cafe',
    look: { skin: '#f8d0b0', hair: '#8a4a2a', style: 'bun', shirt: '#f0e0a0', pants: '#c05a5a', dress: true },
    schedule: [{ t: h(6), at: 'cafe:back' }, { t: h(7, 30), at: 'cafe:counter' }, { t: h(21), at: 'cafe:back' }],
    loves: ['strawberry', 'pumpkin', 'blueberry', 'egg'], likes: ['milk', 'wild_garlic', 'hazelnut', 'cranberry'], hates: ['coal', 'sock', 'fiber'],
    intro: "Welcome to the Kettle & Crumb, love! I'm Clem. Coffee, cakes and the occasional pun. You look like you could do with a scone. Everyone could do with a scone.",
    lines: [
      ["Why did the baker quit? He couldn't make enough dough. ...I'm the baker. I'm fine.", "The mystery pie is a mystery even to me. That's what makes it fun!", "Lettuce turnip the beet, as I always say. Nobody else says it. Just me."],
      ["Pippa comes in every evening and orders 'the usual'. The usual changes every time. I love her.", "Bring me a pumpkin in autumn and I'll love you forever. Or at least until winter."],
      ["You're one of my regulars now, {player}. That means you get a free smile with every purchase.", "I named a pastry after you. It's sweet, a bit flaky, and always turns up."],
      ["This town's like a family. You're part of it now. Pass the jam."],
    ],
    react: { love: "Oh, you've made my week! I'm baking something special with this!", like: "Ooh, lovely! Ta, love!", meh: "Thanks, sweetheart.", hate: "What am I meant to do with this? Bake it? No. No I am not." },
  },
  {
    id: 'farley', name: 'Farley', title: 'Meadowlark Ranch', romance: false, shop: 'ranch',
    look: { skin: '#d8a070', hair: '#a07040', style: 'short', shirt: '#4a7aaa', pants: '#5a4a3a', hat: 'straw' },
    schedule: [{ t: h(6), at: 'ranch:back' }, { t: h(9), at: 'ranch:counter' }, { t: h(16), at: 'forest:pasture' }, { t: h(20), at: 'ranch:back' }],
    loves: ['hay', 'milk', 'wool', 'pumpkin'], likes: ['egg', 'corn', 'turnip', 'potato'], hates: ['fish_stew', 'sardine', 'sock'],
    intro: "Howdy. Farley. I sell animals, hay, the works. Fair warning: I get along with cows better than people. Cows don't ask about the weather.",
    lines: [
      ["Chickens need a coop, cows need a barn. Fix 'em up with Bertram and come see me.", "Animals need feeding every day. Put hay in the trough. Pet 'em too. They like that. I like that.", "My best cow, Moolinda, can count to three. She chooses not to."],
      ["Pets are good company. Cat or dog, I don't judge. Okay I judge a bit. Dogs.", "A happy animal makes better produce. Same with farmers, I reckon."],
      ["You treat your animals right, {player}. That's all I ask of anyone.", "Moolinda asked about you. Well. She mooed. In your direction."],
      ["Reckon you're the best rancher this side of the river. Don't let it go to your head. Let it go to your heart."],
    ],
    react: { love: "Well now. That's real nice. The cows'll be jealous.", like: "Appreciate it.", meh: "Mm. Thanks.", hate: "No offence, but I don't eat my friends' friends." },
  },
  {
    id: 'wren', name: 'Wren', title: 'Creature Hunter (age 9)', romance: false,
    look: { skin: '#f0c8a0', hair: '#e0a030', style: 'pony', shirt: '#e05a5a', pants: '#3a5a8a' },
    schedule: [{ t: h(6), at: 'home_wren:in' }, { t: h(8), at: 'town:square_s' }, { t: h(11), at: 'beach:tidepools' }, { t: h(15), at: 'forest:ring' }, { t: h(18), at: 'home_wren:in' }],
    loves: ['rainbow_shell', 'stardust', 'blackberry', 'sweetberry'], likes: ['coral', 'clam', 'egg', 'quartz', 'dandelion'], hates: ['coffee', 'eggplant', 'tonic'],
    intro: "Are you a GROWN-UP? I'm Wren and I'm a professional creature hunter! There are SECRET CREATURES in Driftwood Hollow and nobody believes me. Do you believe me? Say yes.",
    lines: [
      ["Grown-ups never look properly. Creatures hide where grown-ups don't look. Like under stuff. And behind stuff.", "My mum says I can't go in the mines until I'm 'older'. I'm older than yesterday!", "I'm writing a book called 'Secret Creatures Of Driftwood Hollow' by Wren. Chapter one is just a drawing of a frog."],
      ["You're my official assistant creature hunter now. The pay is zero. But you get a badge. I'll draw you a badge."],
      ["You're the best grown-up, {player}. Don't tell my mum. Actually do tell her."],
      ["When I grow up I'm going to be a creature hunter AND a farmer. Like you but with more creatures."],
    ],
    react: { love: "WHOA! This is the BEST THING EVER! I'm keeping it forever!", like: "Cool! Thanks!", meh: "Okay. Thanks.", hate: "Ew! Grown-up food!" },
  },
  {
    id: 'bertram', name: 'Bertram', title: 'Oakhart Builds', romance: false, shop: 'carpenter',
    look: { skin: '#c89070', hair: '#6a4020', style: 'short', shirt: '#c0a040', pants: '#4a3a2a', beard: '#6a4020' },
    schedule: [{ t: h(6), at: 'carpenter:back' }, { t: h(9), at: 'carpenter:counter' }, { t: h(17, 30), at: 'cafe:seat1b' }, { t: h(21), at: 'carpenter:back' }],
    loves: ['hardwood', 'pancakes', 'gold'], likes: ['wood', 'stone', 'coffee', 'bread', 'iron'], hates: ['sock', 'seaweed', 'fiber'],
    intro: "Bertram Oakhart, carpenter. That old coop and barn of yours? Held together by spite and termites. Bring me wood, stone and coin and I'll make 'em sing.",
    lines: [
      ["Measure twice, cut once. Or in my case, measure four times, cut, swear, measure again.", "Your house could use an upgrade. Bigger kitchen. More room. Fewer drafts. Fewer spiders. Possibly.", "I build furniture too. Stop by. Sit on something."],
      ["Ellis keeps asking me to build a frame for a painting of the fountain. Fourth one this month.", "Wood's good, but hardwood's better. Find big stumps and get a better axe."],
      ["Your farm's coming along nicely, {player}. Proud to have hammered a nail or two into it.", "Built Hob's cabin, y'know. He complained the whole time. Then cried at the end. Good man."],
      ["If you ever need anything built, just ask. Discounted rate. By which I mean full rate, with a smile."],
    ],
    react: { love: "Now THAT'S quality. Thank you kindly.", like: "Useful! Cheers.", meh: "Ah. Thanks.", hate: "Can't build with this. Can't eat it. Can't love it." },
  },
  {
    id: 'silas', name: 'Captain Silas', title: 'Barnacle Bait & Boats', romance: false, shop: 'boatshop',
    look: { skin: '#d8a080', hair: '#5a5a5a', style: 'short', shirt: '#2a3a5a', pants: '#3a3a3a', beard: '#7a7a7a', hat: 'captain' },
    schedule: [{ t: h(6), at: 'boatshop:back' }, { t: h(9), at: 'boatshop:counter' }, { t: h(17), at: 'beach:dock' }, { t: h(22), at: 'boatshop:back' }],
    loves: ['tuna', 'pearl', 'coconut', 'fish_stew'], likes: ['sardine', 'herring', 'coral', 'bread', 'eel'], hates: ['sock', 'turnip', 'sunbell'],
    intro: "Arr! Captain Silas Brine! I sell boats, dive gear, and the finest bait this side of the horizon. The bait's mostly worms. But FINE worms.",
    lines: [
      ["I once wrestled a squid the size of a carriage. It won. We're friends now.", "Get yourself a boat and you can sail to the outer isles. New ones pop up every day. Don't ask me how. The sea's a show-off.", "Dive gear lets you go under at the bubbling spots. Treasure! Pearls! Crabs with attitude!"],
      ["The sea gives and the sea takes. Mostly my hats. I've lost forty hats.", "Goldie's a fine sailor. Better than me. Don't tell her I said that. She already knows."],
      ["You've got the heart of a sailor, {player}. And the knees of a farmer. A rare combo."],
      ["When I hang up my hat for good, you'll inherit my knot collection. Priceless. Also tangled."],
    ],
    react: { love: "Shiver me timbers! A treasure fit for a captain!", like: "Arr, that'll do nicely!", meh: "Arr. Thanks, matey.", hate: "Arr... no." },
  },
];

// ======================= MORE VILLAGERS (families) =======================
const r4 = (love: string, like: string, meh: string, hate: string) => ({ love, like, meh, hate });
NPCS.push(
  {
    id: 'marjorie', name: 'Marjorie', title: "Head Gardener (and the Mayor's wife)", romance: false,
    look: { skin: '#f0c8a0', hair: '#c8c8d0', style: 'bun', shirt: '#8a5aa0', pants: '#4a3a4a', dress: true, glasses: true, hat: 'flower', eyes: '#3a6a5a' },
    schedule: [{ t: h(6), at: 'manor:in2' }, { t: h(8, 30), at: 'town:garden' }, { t: h(13), at: 'manor:in2' }, { t: h(15), at: 'town:garden' }, { t: h(18), at: 'cafe:seat6' }, { t: h(21), at: 'manor:in2' }],
    loves: ['sunbell', 'moonpetal', 'strawberry', 'berry_tart'], likes: ['dandelion', 'cabbage', 'tomato', 'coffee', 'holly'], hates: ['fiber', 'coal', 'sock'],
    intro: "So YOU'RE the new farmer Bramble won't stop talking about. Marjorie Bramble. I run the town gardens, the flower show, and, between us, the town. My husband handles the speeches.",
    lines: [
      ["I've won the Driftwood Flower Show eleven years running. I'm also the only judge. Coincidence.", 'Bramble thinks he chose the town colours. I let him think that.', 'Weeds are just flowers with poor manners. Pull them firmly but politely.'],
      ['Forty years married to Bramble. The secret is two separate armchairs and one shared sense of humour.', 'Sunbells love Summer. Plant them in Spring and they sulk until June. Like my husband.'],
      ["You have a gardener's hands, {player}. Muddy and capable. I approve.", 'Our children live in the city now. Bramble writes them a speech every birthday. They do not read the speeches.'],
      ['You remind me of myself at your age. Less hat, more ambition.'],
    ],
    events: { 3: "I'll tell you something nobody knows: the Tidiest Town judges DID come once. Bramble was asleep. I sent them away so he'd keep trying. Our little secret." },
    react: r4('Oh, these are glorious. You have taste. Rare in this town. Present company and husband excluded.', 'How thoughtful. Lovely.', 'Thank you, dear.', 'I shall compost this. With feeling.'),
  },
  {
    id: 'desmond', name: 'Desmond', title: 'Retired Sailor & Fiddler', romance: false,
    look: { skin: '#7a4a30', hair: '#e8e0d0', style: 'short', shirt: '#3a6aaa', pants: '#3a3a3a', beard: '#e8e0d0', hat: 'beanie', eyes: '#2a1a10' },
    schedule: [{ t: h(6), at: 'store:home2' }, { t: h(10), at: 'town:fiddle' }, { t: h(15), at: 'beach:shore2' }, { t: h(18), at: 'cafe:seat7' }, { t: h(21), at: 'store:home2' }],
    loves: ['tuna', 'fish_stew', 'coffee', 'pearl'], likes: ['sardine', 'bread', 'pancakes', 'coral'], hates: ['sock', 'seaweed'],
    intro: "Desmond Larkspur, at your service! Pippa's husband, Poppy's dad, and the finest fiddler in Driftwood Hollow. Also the only fiddler. Fancy a tune?",
    lines: [
      ['Thirty years at sea and I never once got seasick. Landsick, though? Every Tuesday.', "I play the fiddle in the square. Poppy walks past pretending she doesn't know me. That's love.", 'Silas and I sailed together, years back. He tells it with more squid.'],
      ['Pippa runs the shop, I run my mouth. We make a fine team.', 'Every song I know is about the sea, a lost love, or a sandwich. Mostly the sandwich.'],
      ["You've got rhythm in your step, {player}. Farmers usually do. It's all that hoeing.", 'I wrote a jig about you. It goes diddle-diddle-turnip. Needs work.'],
      ["When Poppy was born I played her a lullaby every night. She still hums it when she thinks I'm not listening."],
    ],
    react: r4('Ha! You beauty! That deserves a song!', 'Cheers, friend!', 'Ah, thanks.', 'Hmm. I\'ll write a sad song about this.'),
  },
  {
    id: 'poppy', name: 'Poppy', title: "Pippa's Daughter (15)", romance: false,
    look: { skin: '#b07850', hair: '#c04a2a', style: 'curly', shirt: '#2a2a3a', pants: '#3a4a6a', eyes: '#3a6a3a' },
    schedule: [{ t: h(6), at: 'store:home3' }, { t: h(9), at: 'school:desk3' }, { t: h(13), at: 'store:helper' }, { t: h(17), at: 'town:square_s' }, { t: h(20), at: 'store:home3' }],
    loves: ['amethyst', 'moon_jelly', 'chocolates', 'coffee'], likes: ['quartz', 'blackberry', 'candy', 'rainbow_shell'], hates: ['turnip', 'hay', 'sunbell'],
    intro: "Oh. Hi. I'm Poppy. Yes, that Poppy. The shop lady's kid. And the fiddle man's kid. Please don't mention the fiddle.",
    lines: [
      ['This town is SO small. Like, I know everyone. Everyone knows me. I can\'t even sneeze privately.', "Mum makes me work the till after school. I've memorised the price of turnips. Against my will.", 'I draw comics. Mostly about a cat who runs a crime empire. Don\'t look.'],
      ['Dad played the fiddle at parents\' evening. On purpose. I will never recover.', 'Wren keeps asking me to hunt creatures. I tell her I\'m too old. Then I go anyway. Don\'t tell anyone.'],
      ["You're actually cool, {player}. For an adult. That's the highest compliment I give.", 'I put you in my comic. You\'re the cat\'s accountant. It\'s a good role.'],
      ['Maybe this town isn\'t so bad. Don\'t tell Mum I said that. She\'ll make it a sign.'],
    ],
    react: r4('Wait, seriously? This is actually amazing. Thanks.', 'Oh, cool. Thanks.', 'Um. Okay. Thanks?', "Ugh. No. What is this. Why."),
  },
  {
    id: 'milo', name: 'Milo', title: 'Beetle Expert (age 7)', romance: false,
    look: { skin: '#e0b090', hair: '#6a4020', style: 'short', shirt: '#5aa070', pants: '#4a3a2a', kid: true, eyes: '#5a3a1a' },
    schedule: [{ t: h(6), at: 'cafe:back3' }, { t: h(9), at: 'school:desk1' }, { t: h(13), at: 'town:playground' }, { t: h(17), at: 'cafe:seat8' }, { t: h(20), at: 'cafe:back3' }],
    loves: ['candy', 'sweetberry', 'blackberry', 'pancakes'], likes: ['egg', 'mushroom', 'clam', 'coral'], hates: ['eggplant', 'coffee', 'cabbage'],
    intro: "Hi! I'm Milo! My mum makes cakes and my dad makes houses and I make BEETLE HOUSES. Do you like beetles? You should. They're the best.",
    lines: [
      ['I found a beetle that was GREEN. Like, really green. I named it Kevin.', "Dad built me a beetle hotel. It has eleven rooms. Kevin has the penthouse.", "Wren is my best friend but she's nine so she's the boss. That's the rule."],
      ["Mum says I can have a cake if I'm good. I'm always good. I'm VERY good.", 'Grown-ups are weird. They don\'t even look under rocks.'],
      ["You're my third best friend, {player}! After Wren and Kevin.", 'When I grow up I want to be a carpenter like Dad. Or a beetle. I haven\'t decided.'],
      ["I'm going to name my next beetle after you! It's going to be the best beetle."],
    ],
    react: r4('WOW! This is the BEST! THANK YOU!', 'Ooh! Thanks!', 'Okay! Thanks!', 'Yuck! That\'s grown-up food!'),
  },
  {
    id: 'hazel', name: 'Hazel', title: "Schoolteacher (Wren's mum)", romance: false,
    look: { skin: '#6a4028', hair: '#1a1210', style: 'braids', shirt: '#e0a040', pants: '#5a3a2a', dress: true, glasses: true, eyes: '#3a2210' },
    schedule: [{ t: h(6), at: 'home_wren:in2' }, { t: h(8, 30), at: 'school:teacher' }, { t: h(15), at: 'beach:shore' }, { t: h(18), at: 'home_wren:in2' }],
    loves: ['pumpkin_pie', 'coffee', 'old_coin', 'fossil_shell'], likes: ['bread', 'apple', 'quartz', 'sunbell', 'blueberry'], hates: ['sock', 'coal'],
    intro: "Hello! I'm Hazel Finch. I teach at the little schoolhouse, and yes, I'm Wren's mother. If she's told you about secret creatures... well, I've stopped arguing.",
    lines: [
      ['Three pupils this year: Wren, Milo, and Poppy. Poppy pretends she\'s too old for school. She does all the homework.', "If you ever want to learn about local history, the museum's worth a visit. I helped label half of it.", 'Teaching is just herding cats. Very curious, very loud cats.'],
      ["Tomas delivers the post. Wren thinks he reads everyone's letters. He doesn't. Mostly.", 'Wren keeps a creature journal. Her spelling is creative. Her drawings are wonderful.'],
      ["You're good for Wren, {player}. She's been so happy since you arrived. You take her seriously.", 'I grew up in the city. I thought this town would be dull. Twelve years later, I\'m still surprised every day.'],
      ['Thank you for being part of this town, {player}. And for not laughing at the creature journal.'],
    ],
    react: r4('How wonderful! Thank you so much!', 'Oh, how kind. Thank you.', 'Thank you, that\'s sweet.', "I'll... file this under 'lessons learned'."),
  },
  {
    id: 'tomas', name: 'Tomas', title: "Postman (Wren's dad)", romance: false,
    look: { skin: '#d49a6a', hair: '#3a2418', style: 'short', shirt: '#3a5a9a', pants: '#2a2a3a', beard: '#3a2418', hat: 'cap', eyes: '#2a3a5a' },
    schedule: [{ t: h(6), at: 'home_wren:in3' }, { t: h(8), at: 'farm:porch' }, { t: h(9, 30), at: 'station:arrive' }, { t: h(11), at: 'town:square_s' }, { t: h(14), at: 'beach:dock' }, { t: h(17), at: 'home_wren:in3' }],
    loves: ['coffee', 'pancakes', 'fish_stew', 'hazelnut'], likes: ['bread', 'egg', 'sardine', 'mushroom'], hates: ['sock', 'eggplant'],
    intro: "Morning! Tomas Finch, your friendly postman. Hazel's husband, Wren's dad, and official deliverer of the Mayor's very long letters. Mind the dog. You don't have a dog. Mind it anyway.",
    lines: [
      ["I walk twelve miles a day delivering post. The town is two miles across. I get lost a lot.", "The Mayor sends himself letters so the mailbag feels full. I've never told him I know.", 'Wren asked me if postmen are a kind of creature. I said yes. She wrote it down.'],
      ["Hazel's the clever one in our family. I'm the one who can carry heavy things.", 'Best part of the job? Seeing faces light up when the post comes. Worst part? Geese.'],
      ["You're on my route every morning now, {player}. Best stop of the day. Don't tell the Mayor.", 'I proposed to Hazel with a letter. Delivered it myself. She said yes before I\'d finished the walk back.'],
      ["Driftwood Hollow's a better place with you in it. That's official. Postmarked and everything."],
    ],
    react: r4('Now that\'s a delivery I\'m happy to sign for!', 'Ta very much!', 'Thanks, friend.', 'Return to sender, I think.'),
  },
);
NPCS.push(
  {
    id: 'fennick', name: 'Fennick', title: 'Travelling Merchant (Fridays)', romance: false, shop: 'merchant', days: [4],
    look: { skin: '#c88a5a', hair: '#8a3a2a', style: 'curly', shirt: '#6a3a8a', pants: '#3a2a2a', hat: 'top', beard: '#8a3a2a', eyes: '#2a6a3a' },
    schedule: [{ t: h(6), at: 'station:cart' }],
    loves: ['emerald', 'old_coin', 'golden_mask', 'wine'], likes: ['coffee', 'amethyst', 'cheese', 'jam'], hates: ['sock', 'hay'],
    intro: "Fennick's the name, rare goods the game! I roll into Driftwood Halt every Friday on the morning train. Seeds from distant lands, curios, the occasional slightly haunted teapot. Browse!",
    lines: [
      ['Every Friday, a different selection. Miss a week, miss a treasure. That\'s my slogan. I paid a poet for it.', 'I once sold a duck to a duke. The duck is now a baron. Long story.', 'Where am I the rest of the week? Here and there. Mostly there.'],
      ["You've got a collector's eye, {player}. I can always tell. It squints at bargains."],
      ['For you, a special price! The same price, but said warmly.'],
      ['When I retire, I\'ll open a shop here. A shop that stays still. Imagine!'],
    ],
    react: r4('A treasure! You have exquisite taste, friend.', 'Ah, very nice. Thank you!', 'A gift! How generous.', "I'll... find a buyer for this. Somewhere far away."),
  },
  {
    id: 'isolde', name: 'Isolde', title: 'Lighthouse Keeper', romance: false,
    look: { skin: '#e0b090', hair: '#e8e0d0', style: 'braids', shirt: '#2a3a5a', pants: '#3a3a3a', eyes: '#3a6a8a', hat: 'beanie' },
    schedule: [{ t: h(6), at: 'lighthouse:in' }, { t: h(10), at: 'beach:lighthouse_out' }, { t: h(14), at: 'lighthouse:in' }, { t: h(19), at: 'lighthouse:lamp' }],
    loves: ['moon_jelly', 'fish_stew', 'coal', 'fire_quartz'], likes: ['coffee', 'sardine', 'coral', 'bread', 'tea'], hates: ['sock', 'seaweed'],
    intro: "Isolde. I keep the light. Forty years now. Ships don't need it much anymore, but fog doesn't care what century it is. Mind the stairs. There are a hundred and twelve.",
    lines: [
      ['If you sail in the fog, look for my beam. It always points home.', "The sea talks if you listen. Mostly it says 'whoosh'. Occasionally 'splash'.", 'Silas and Desmond used to play shanties on the rocks below. Terrible singers. I miss it.'],
      ["The lamp eats coal like a hungry goat. And it hasn't had a proper lens since the storm of '89."],
      ["You've a good heart, {player}. You remind me of the old keeper. She talked to the gulls too."],
      ["When my eyes go, I'd like someone to keep the light burning. I think you'd do."],
    ],
    react: r4('Oh. Oh, that is lovely. Thank you, dear.', 'Very kind.', 'Mm. Thank you.', 'The gulls can have this.'),
  },
  {
    id: 'mortimer', name: 'Old Mortimer', title: 'Retired Wizard', romance: false,
    look: { skin: '#e8c8a8', hair: '#f0f0f8', style: 'long', shirt: '#3a3a8a', pants: '#2a2a5a', beard: '#f0f0f8', glasses: true, hat: 'top', eyes: '#6a4a9a' },
    schedule: [{ t: h(6), at: 'wizard:in' }, { t: h(11), at: 'forest:tower_out' }, { t: h(15), at: 'wizard:in' }],
    loves: ['prismatic_shard', 'amethyst', 'mystery_relic', 'moon_pearl'], likes: ['quartz', 'mushroom', 'chanterelle', 'coffee', 'stardust'], hates: ['sock', 'turnip'],
    intro: "Ah! A visitor! Mortimer. Wizard. Retired. I mostly do crosswords now, and identify old relics for anyone who brings them. Hold one out to me and I'll tell you what it is.",
    lines: [
      ["Magic's mostly paperwork. Nobody tells you that at wizard school.", "I turned a man into a newt once. He got better. He's the Mayor now. Don't tell him.", "Bring me Unidentified Relics. I'll clean them up and tell you what they are. Usually something for that museum."],
      ['The secret creatures? Oh yes. I know them all. The Mossling owes me a fiver.', 'Wren visits me with questions. Excellent questions. Terrible spelling.'],
      ['You have a spark about you, {player}. Not magic. Curiosity. Better, really.'],
      ['When I go, this tower is yours. Mind the cauldron. It bites.'],
    ],
    react: r4('Splendid! A most magical gift!', 'Ooh, how thoughtful.', 'Thank you, young one.', 'Hmm. I could turn this into something else. Something better.'),
  },
  {
    id: 'gus', name: 'Gus', title: 'Farmhand (for hire at Oakhart Builds)', romance: false,
    look: { skin: '#d8a070', hair: '#c8a040', style: 'short', shirt: '#6a8a3a', pants: '#4a5a7a', hat: 'straw', eyes: '#3a5a8a' },
    schedule: [{ t: h(6), at: 'farm:field' }, { t: h(13), at: 'farm:porch' }, { t: h(14), at: 'farm:field' }, { t: h(17), at: 'cafe:seat5' }, { t: h(20), at: 'away' }],
    loves: ['pancakes', 'coffee', 'pumpkin_pie'], likes: ['bread', 'apple', 'beer', 'cheese'], hates: ['sock', 'coal'],
    intro: "Gus. Hired hand. I water, I weed, I don't talk much. ...That was a lot of talking for me.",
    lines: [
      ['Crops are watered, boss.', 'Saw a goose by the fence. We had words.', 'Your soil over by the pond is clay. Good for cabbages. Bad for boots.'],
      ['I like it here. Quiet. Except the chickens. The chickens have opinions.'],
      ['You run a good farm, {player}. Grandpa Dunmore would be chuffed.'],
      ['Been thinking of buying my own bit of land one day. Small. With a bench.'],
    ],
    react: r4("Well. That's... thank you. Really.", 'Ta.', 'Thanks, boss.', "I'll put that... somewhere."),
  },
);
Object.assign(NPCS.find((n) => n.id === 'wren')!.look, { kid: true });
NPCS.find((n) => n.id === 'wren')!.schedule = [{ t: h(6), at: 'home_wren:in' }, { t: h(8), at: 'town:square_s' }, { t: h(9), at: 'school:desk2' }, { t: h(13), at: 'beach:tidepools' }, { t: h(15), at: 'forest:ring' }, { t: h(18), at: 'home_wren:in' }];
NPCS.find((n) => n.id === 'bertram')!.schedule = [{ t: h(6), at: 'cafe:back2' }, { t: h(9), at: 'carpenter:counter' }, { t: h(17, 30), at: 'cafe:seat1b' }, { t: h(21), at: 'cafe:back2' }];

/** Who is married to whom, and who is whose child. Used for dialogue, the relationships list and festivals. */
export const PARTNERS: [string, string][] = [['bramble', 'marjorie'], ['pippa', 'desmond'], ['clem', 'bertram'], ['hazel', 'tomas']];
export const PARENTS: Record<string, string[]> = { poppy: ['pippa', 'desmond'], milo: ['clem', 'bertram'], wren: ['hazel', 'tomas'], goldie: ['silas'] };
export const GRANDPARENTS: Record<string, string[]> = { rowan: ['hob'] };
export function familyOf(id: string): string[] {
  const nm = (x: string) => NPCS.find((n) => n.id === x)?.name.replace(/^(Mayor|Dr\.|Captain|Old) /, '') ?? x;
  const out: string[] = [];
  const p = PARTNERS.find(([a, b]) => a === id || b === id); if (p) out.push(`Married to ${nm(p[0] === id ? p[1] : p[0])}`);
  const kids = Object.keys(PARENTS).filter((k) => PARENTS[k].includes(id)); if (kids.length) out.push(`Parent of ${kids.map(nm).join(', ')}`);
  if (PARENTS[id]) out.push(`Child of ${PARENTS[id].map(nm).join(' & ')}`);
  const gk = Object.keys(GRANDPARENTS).filter((k) => GRANDPARENTS[k].includes(id)); if (gk.length) out.push(`Grandparent of ${gk.map(nm).join(', ')}`);
  if (GRANDPARENTS[id]) out.push(`Grandchild of ${GRANDPARENTS[id].map(nm).join(', ')}`);
  return out;
}
// family chatter woven into the existing villagers' everyday lines
const FAMILY_LINES: [string, string][] = [
  ['bramble', 'Marjorie runs the town gardens. And the town. And, if I\'m honest, me.'],
  ['pippa', 'Desmond plays fiddle in the square every morning. Poppy walks the long way round to avoid it.'],
  ['clem', "Milo's collecting beetles again. Bertram built him a beetle hotel. It's nicer than our house."],
  ['bertram', 'My boy Milo wants to be a carpenter. Or a beetle. He changes his mind hourly.'],
  ['wren', "My mum's the teacher so I can never skip school. My dad's the postman so I can never hide my report card."],
  ['silas', "My Goldie's the best sailor on this coast. Gets it from her mother, rest her soul. Gets the stubbornness from me."],
  ['goldie', 'Yes, Silas is my dad. Yes, the squid man. No, don\'t ask him about the squid.'],
  ['hob', 'My grandson Rowan is the best smith in three towns. Don\'t tell him. His head\'s big enough.'],
  ['rowan', 'Grandad Hob taught me everything I know. Mostly how to complain about my knees.'],
  ['juniper', 'Milo brought me a beetle with a sore leg. I bandaged it. Professionally. It was very small.'],
];
for (const [id, line] of FAMILY_LINES) NPCS.find((n) => n.id === id)!.lines[0].push(line);

/** Extra heart events (many come with a reward, see EVENT_REWARDS in game.ts). 9-heart events need you to be dating. */
const MORE_EVENTS: Record<string, Record<number, string>> = {
  bramble: {
    2: "Between us, {player}: I can't swim. Twenty-two years mayor of a seaside town. I simply stand very confidently near the water.",
    5: "You've done more for this town in a season than the Tidiest Town committee has done in a decade. And I AM the committee. Take this, from the civic fund. Which is my sock drawer.",
    8: "When I was a boy, Founder Greeb's statue terrified me. Now I talk to it every morning. It's a very good listener. You're a close second.",
  },
  pippa: {
    2: "Want to know my secret? I bake my own bread for the shop. Here, I wrote the recipe down for you. Wheat, love, and a pinch of gossip.",
    5: "I set these aside for you: my best strawberry seeds. Plant them in spring and they'll keep fruiting all season. Don't tell the other customers!",
    8: "Before you came, I used to count the days by deliveries. Now I count them by when you'll pop in. Is that silly? Don't answer that.",
  },
  rowan: {
    2: "I forged a tiny horse out of scrap. It's for you. It's not a real horse. It's three nails and optimism.",
    9: "I wrote you a whole poem. It's forty lines. I'll read you one: 'Your laugh is like a well-tempered blade.' ...That's a compliment in blacksmith.",
  },
  goldie: {
    2: "Here's a secret old sailors know: raw fish, seaweed and a bit of rice. Sushi! I wrote it down for you. Don't let Silas tell you he invented it.",
    9: "I've got a new chart. It's every place I want to sail. You're on it. Right in the middle. Labelled 'home port'.",
  },
  ellis: {
    2: "I painted you a little seascape. Hang it somewhere. Or don't. I'll just casually check every time I visit.",
    9: "I finished my 'Grey Things' series. I started a new one. It's called 'Everything Is Colourful Now'. It's mostly you.",
  },
  juniper: {
    2: "Doctor's orders: eat your vegetables. Here's my veggie stew recipe. Carrot, potato, greens. Science has never tasted so good.",
    9: "I found a fungus that only grows where two different roots meet and share nutrients. I think that's us. That's the most romantic thing I've ever said.",
  },
  hob: {
    2: "Fifty years I worked those mines. Know the best part? Coming up and seeing the sky. Don't you ever stop looking at the sky, kid.",
    5: "My old fish stew recipe. Two fish and a potato. Kept me alive through the Long Winter of '72. Mostly. Here you go.",
    8: "Found this in my first week down the mine, before your parents were born. Always meant to give it to someone worth it. That's you.",
  },
  clem: {
    2: "Right, love, it's time you learned pancakes. Flour, egg, milk, and a flip with CONFIDENCE. Here's the recipe card. Tea-stained for authenticity.",
    5: "My berry tart recipe! Grandma Pott's own. If anyone asks, you came up with it yourself. She was very competitive.",
    8: "This is my most secret recipe: pumpkin pie. Only family gets this one. So I suppose that makes you family now. Don't cry, you'll get it on the card.",
  },
  farley: {
    2: "Brought you some hay. Figured your animals might like it. Figured you might like it. Not to eat. You know what I mean.",
    5: "Cows like pumpkin soup. Well, I like pumpkin soup and the cows watch. Here's the recipe.",
    8: "Moolinda had a calf. I named it after you. It's the first thing I've named after a person. It sneezed when I said it. Good sign.",
  },
  wren: {
    2: "Here's your OFFICIAL ASSISTANT CREATURE HUNTER badge! I drew it myself. The creature on it is a frog. It's always a frog.",
    5: "I found this in the dirt behind my house! It's an ANCIENT DOLL. Probably cursed. You have it. For the museum. Definitely not because it's staring at me.",
    8: "When I grow up I'm going to write a book about you. Chapter one: you arrived on a train. Chapter two: CREATURES. It's going to be a bestseller.",
  },
  bertram: {
    2: "Made you a couple of garden lamps from offcuts. Your farm's dark at night. Can't have you tripping over turnips.",
    5: "Had some copper lying about. Knocked together two sprinklers for you. Pop them in a field, they'll water the crops each morning. Saves the back.",
    8: "Proudest thing I ever built? Hob's cabin. Second proudest is watching your farm come together. Here, have some hardwood. Build something beautiful.",
  },
  silas: {
    2: "I'll tell you a true story. No squid. I was shipwrecked once. Three days on a raft. The only thing that kept me going was knowing someone was waiting on the shore. Goldie's mum. Long time ago.",
    5: "Found this on a reef years back. Shimmers every colour. Always felt like it was meant for someone else. Turns out it was for you.",
    8: "Here, take this pearl. Biggest I ever found. Every sailor needs one treasure they never sell. Now you've got yours.",
  },
};
for (const n of NPCS) n.events = { ...(n.events || {}), ...(MORE_EVENTS[n.id] || {}) };

export const BIRTHDAY_LINES: Record<string, string> = {
  love: "For my birthday? This is PERFECT. Best. Birthday. Ever!",
  like: "You remembered my birthday! That's so thoughtful, thank you!",
  meh: "A birthday present! You remembered, that's what counts.",
  hate: "It's... the thought that counts. On my birthday. Mostly.",
};

export const NPC_BY_ID: Record<string, NpcDef> = Object.fromEntries(NPCS.map((n) => [n.id, n]));

export const CREATURE_HINTS: Record<string, string> = {
  mossling: "I saw something mossy hopping near the mushroom ring in the forest! The stones there have pictures. Ellis says they're in some kind of order.",
  tidepup: "There's a little shell shrine in the tide pools on the beach. It says 'a shell of every colour, when the moon is up'. What shell has EVERY colour?",
  emberbeetle: "Old Hob says something cold lives really deep in the mines. Floor twenty! It wants something warm. Fire quartz? He wouldn't tell me the rest.",
  starfinch: "There's an empty silver nest on the mountain peak. It hums at night. I think it wants stardust! Three is a magic number, right?",
  sprite: "Goldie says sometimes on the outer islands there are glowing stones in a square. When they're all lit up, something sparkly comes out!",
  cinderling: "Silas says there's a smoking island far out at sea that only shows on the charts once you've seen the kingdom. Something warm lives in the crater. It likes fire quartz. LOTS of it.",
  lumiwing: "Mortimer says the stars are a join-the-dots book. Look through a telescope at night and draw ALL the pictures with stardust. Something lives up there!",
};

export const CREATURES: Record<string, { name: string; perk: string }> = {
  mossling: { name: 'Mossling', perk: 'Crops have a chance to grow an extra day overnight.' },
  tidepup: { name: 'Tidepup', perk: 'Brings sea mist: some crops are watered for you each morning.' },
  emberbeetle: { name: 'Emberbeetle', perk: 'Warms the soil: crops no longer wither when seasons change.' },
  starfinch: { name: 'Starfinch', perk: 'Its song makes crops gleam: crops sell for 25% more.' },
  sprite: { name: 'Isle Sprite', perk: 'Fertile magic: harvests sometimes yield double.' },
  cinderling: { name: 'Cinderling', perk: 'Keeps your machines toasty: kegs, jars and presses sometimes finish a day early.' },
  lumiwing: { name: 'Lumiwing', perk: 'Starlight on the leaves: harvests are more often silver, gold or iridium quality.' },
};

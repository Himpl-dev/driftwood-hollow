export interface Festival {
  id: string; name: string; season: number; day: number; icon: string; desc: string;
  map: string | null; start: number; end: number; center?: { x: number; y: number }; host?: string; theme?: string;
}

/** Driftwood Hollow's holiday calendar. Each season has 28 days. */
export const FESTIVALS: Festival[] = [
  { id: 'newyear', name: "New Year's Day", season: 0, day: 1, icon: '🎉', map: null, start: 0, end: 0, desc: 'A fresh start! Everyone is in a good mood, so friendship grows faster today.' },
  { id: 'easter', name: 'Easter Egg Hunt', season: 0, day: 13, icon: '🥚', map: 'town', start: 540, end: 840, center: { x: 40, y: 29 }, host: 'bramble', theme: 'festival', desc: 'Painted eggs are hidden all over town. Talk to Mayor Bramble in the square (9am–2pm) to start the hunt.' },
  { id: 'valentine', name: "Valentine's Day", season: 0, day: 14, icon: '💝', map: null, start: 0, end: 0, desc: 'Gifts mean twice as much today. Pippa sells boxes of chocolates.' },
  { id: 'midsummer', name: 'Midsummer Bonfire', season: 1, day: 12, icon: '🔥', map: 'beach', start: 1080, end: 1440, center: { x: 28, y: 17 }, host: 'bramble', theme: 'festival', desc: 'The town lights a great bonfire on the beach (6pm–midnight). Lanterns, music, and long summer evenings.' },
  { id: 'fair', name: 'County Fair', season: 1, day: 20, icon: '🐄', map: null, start: 0, end: 0, desc: 'Bring your best animal! Talk to Farley at Meadowlark Ranch (9am–4pm) to enter the animal show.' },
  { id: 'nightmarket', name: 'New-Moon Night Market', season: 0, day: 21, icon: '🌑', map: 'beach', start: 1200, end: 1500, center: { x: 34, y: 20 }, host: 'isolde', theme: 'festival', desc: 'Once a season, on the new moon, lantern-lit stalls run by creatures and merfolk appear on the beach (8pm–1am).' },
  { id: 'nightmarket2', name: 'New-Moon Night Market', season: 1, day: 21, icon: '🌑', map: 'beach', start: 1200, end: 1500, center: { x: 34, y: 20 }, host: 'isolde', theme: 'festival', desc: 'Once a season, on the new moon, lantern-lit stalls run by creatures and merfolk appear on the beach (8pm–1am).' },
  { id: 'nightmarket3', name: 'New-Moon Night Market', season: 2, day: 21, icon: '🌑', map: 'beach', start: 1200, end: 1500, center: { x: 34, y: 20 }, host: 'isolde', theme: 'festival', desc: 'Once a season, on the new moon, lantern-lit stalls run by creatures and merfolk appear on the beach (8pm–1am).' },
  { id: 'nightmarket4', name: 'New-Moon Night Market', season: 3, day: 21, icon: '🌑', map: 'beach', start: 1200, end: 1500, center: { x: 34, y: 20 }, host: 'isolde', theme: 'festival', desc: 'Once a season, on the new moon, lantern-lit stalls run by creatures and merfolk appear on the beach (8pm–1am).' },
  { id: 'sciencefair', name: 'School Science Fair', season: 2, day: 6, icon: '🔬', map: null, start: 0, end: 0, desc: 'Schoolchildren show their projects. Talk to Hazel at the school (9am–3pm), especially if your child has entered.' },
  { id: 'schoolplay', name: 'School Play', season: 3, day: 10, icon: '🎭', map: null, start: 0, end: 0, desc: 'The schoolchildren put on a play in the evening. Talk to Hazel (5pm–9pm) to watch.' },
  { id: 'shearing', name: 'Sheep-Shearing Day', season: 0, day: 24, icon: '🐑', map: null, start: 0, end: 0, desc: 'Friends come to your farm (10am–4pm) for a shearing contest. You need sheep, or at least shears and enthusiasm.' },
  { id: 'show_fernmouth', name: 'Fernmouth Animal Show', season: 0, day: 18, icon: '🏅', map: null, start: 0, end: 0, desc: 'Take the train to the Fernmouth show (the show board at the station, 9am–3pm). Judges prize Glossy animals.' },
  { id: 'gallop', name: 'Midsummer Gallop', season: 1, day: 8, icon: '🐎', map: null, start: 0, end: 0, desc: 'Horse race along the beach! Talk to Farley on the beach (9am–noon) if you have a horse.' },
  { id: 'show_ashby', name: 'Ashby-on-Sea Animal Show', season: 1, day: 16, icon: '🏅', map: null, start: 0, end: 0, desc: 'The Ashby-on-Sea show (the show board at the station, 9am–3pm). Judges prize Gentle animals.' },
  { id: 'pressing', name: 'Apple-Pressing Day', season: 2, day: 5, icon: '🍎', map: null, start: 0, end: 0, desc: 'Friends come to your farm (10am–4pm) to press fruit into juice at the press by your house.' },
  { id: 'show_crumbling', name: 'Little Crumbling Animal Show', season: 2, day: 18, icon: '🏅', map: null, start: 0, end: 0, desc: 'The Little Crumbling show (the show board at the station, 9am–3pm). Judges prize Prolific animals.' },
  { id: 'carving', name: 'Pumpkin Carving Night', season: 2, day: 26, icon: '🎃', map: null, start: 0, end: 0, desc: 'Friends gather at your farm (6pm–10pm) to carve pumpkins into lanterns.' },
  { id: 'derby', name: 'Fishing Derby', season: 1, day: 24, icon: '🎣', map: 'beach', start: 540, end: 900, center: { x: 34, y: 20 }, host: 'silas', theme: 'festival', desc: 'Talk to Captain Silas on the beach (9am–3pm) to enter. Catch as many fish as you can before time runs out!' },
  { id: 'harvest', name: 'Harvest Fair', season: 2, day: 15, icon: '🌽', map: 'town', start: 540, end: 900, center: { x: 40, y: 29 }, host: 'bramble', theme: 'festival', desc: 'Show off your finest produce! Hold your best item and talk to Mayor Bramble in the square (9am–3pm).' },
  { id: 'halloween', name: 'Halloween', season: 2, day: 28, icon: '🎃', map: 'town', start: 1080, end: 1440, center: { x: 40, y: 29 }, host: 'bramble', theme: 'halloween', desc: 'Trick-or-treat! Visit every villager in the spooky square (6pm–midnight) for candy.' },
  { id: 'christmas', name: 'Christmas', season: 3, day: 25, icon: '🎄', map: 'town', start: 540, end: 1020, center: { x: 40, y: 29 }, host: 'bramble', theme: 'christmas', desc: 'The town gathers round the great tree (9am–5pm) for the Secret Santa gift exchange. Bring a gift for your Secret Santa!' },
  { id: 'nye', name: "New Year's Eve", season: 3, day: 28, icon: '🎆', map: 'town', start: 1200, end: 1530, center: { x: 40, y: 29 }, host: 'bramble', theme: 'festival', desc: 'Fireworks over the square! Gather in town from 8pm and talk to the Mayor after 11pm for the countdown.' },
];

export function festivalOn(season: number, day: number) { return FESTIVALS.find((f) => f.season === season && f.day === day) || null; }

export const BIRTHDAYS: Record<string, [number, number]> = {
  bramble: [0, 5], clem: [0, 9], pippa: [0, 22],
  rowan: [1, 4], farley: [1, 9], goldie: [1, 17],
  ellis: [2, 3], wren: [2, 9], juniper: [2, 21],
  silas: [3, 3], hob: [3, 9], bertram: [3, 17],
  marjorie: [0, 26], poppy: [1, 1], hazel: [1, 21], tomas: [2, 11], milo: [2, 24], desmond: [3, 12],
  fennick: [0, 18], isolde: [1, 14], mortimer: [3, 22], gus: [2, 16],
};
export function birthdayOn(season: number, day: number) { return Object.keys(BIRTHDAYS).find((id) => BIRTHDAYS[id][0] === season && BIRTHDAYS[id][1] === day) || null; }

/** Generic festival chatter. {name} is the speaker. */
export const FESTIVAL_LINES: Record<string, string[]> = {
  easter: ["I found an egg in my hat. I don't remember putting it there.", 'The Mayor hides the eggs himself. He forgets where. Every year.', 'Happy Easter! The eggs are painted, the bunnies are confused.'],
  midsummer: ['Look at the sparks go up! Each one is a wish, they say.', 'Longest day of the year. I intend to waste every minute of it.', "Bonfire, sea breeze, good company. Doesn't get better than this."],
  derby: ['May the best angler win. It will be me.', "I've been practising my casting all week. Mostly on my own trousers.", 'Silas says he once caught a fish this big. He holds his arms out. Then wider.'],
  harvest: ["Look at the size of Farley's turnip! I'm a little scared of it.", 'Clem entered a pie again. She always enters a pie.', 'The judging is very serious. Bramble wears his special monocle.'],
  halloween: ["Boo! ...Did I get you? I didn't get you.", 'I dressed up as a ghost. Well, I put a sheet on. Ghost-adjacent.', 'Trick or treat? I have candy. Mostly. Some of it is raisins. Sorry.'],
  christmas: ['Merry Christmas! The tree looks wonderful this year.', "I knitted everyone scarves. They're all slightly different lengths. Like people.", "Bramble's Christmas jumper lights up. It also plays a tune. Constantly."],
  nye: ['Another year gone! Wasn\'t it a good one?', 'My resolution is to finally learn to whistle. Third year running.', 'I love the fireworks. Hob hates them. He says they scare the rocks.'],
};

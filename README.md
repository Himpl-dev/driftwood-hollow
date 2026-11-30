# Driftwood Hollow

A cosy farming and life sim that runs in the browser. You arrive by train in a small seaside town, take over your grandfather's overgrown farm, and make a life there.

All art, music and sound effects are generated in code. There are no asset files.

## Play it

- **On this machine:** run `npm run dev` and open http://localhost:5173. Edits reload live.
- **On your phone or another device on the same Wi-Fi:** run `npm run dev` and open the "Network" URL it prints, such as `http://192.168.x.x:5173`.
- **As one file you can share:** run `npm run build:single`. It writes `dist/driftwood-hollow.html`, a single self-contained file (about 300 KB) that runs by double-clicking. No server or install is needed.

Saves live in the browser's local storage, so each browser and device has its own save.

## Run it

```bash
npm install
npm run dev        # then open the printed localhost URL
npm run build      # type-check + production build into dist/
node tools/smoke.mjs           # headless test: plays through every core system, screenshots to tools/shots/
node tools/smoke-seasons.mjs   # headless test: festivals, calendar, cooking, crafting, museum, birthdays
node tools/smoke-arrival.mjs   # headless test: intro, farm tour, toolbox, tutorial, map, families, close-ups
```

## Features

- **Animated main menu:** a live pixel-art view of Driftwood Hollow.
  - A full day-night cycle: sun and moon arcs, stars, shooting stars, and the lighthouse beam at night.
  - The season changes every cycle: spring petals, summer fireflies, autumn leaves, winter snow.
  - A steam train crossing with a whistle, chimney smoke, a bobbing sailboat, birds, swaying crops, and a farmer walking their dog.
  - The logo drops in letter by letter and bobs.
- **Character creator:** choose skin tone, hairstyle, hair colour, top, trousers or dress, hat, glasses and beard. Every colour row has a custom colour picker. The animated preview walks and turns, and a Randomise button rolls a new look. You also name your farm and pick a favourite thing (the Mayor remembers it). Change your look any time at the **mirror** in your house.
- **Arrival by train.** Mayor Bramble meets you on the platform and offers a **guided farm tour**, which you can skip. He stops at 7 places, with an arrow over each, and gives tips on sleeping, shipping, clearing land, seasons, buildings, fishing and energy.
- **You start with nothing but a snack.** Grandpa Dunmore's tools wait in a **toolbox in your cabin**. Opening it starts an optional **9-step farm tutorial** (clear, chop, mine, till, plant, water, sell, plan, sleep), with a step tracker and an arrow pointing at what to use next.
- **Town map (M):** a map of every area built from the real world data. It shows labelled shops and homes, paths to other areas, where villagers are right now, and a "you are here" marker.
- **Large connected world:** Driftwood Halt (station), the town with its square, shops and houses, your farm, the beach, Whisperwood Forest, Mount Hollow, and the mines. Plus interiors for every shop and home.
- **Farming:** 15 crops across 4 seasons, some of which regrow. Watering, rain, withering when the season changes, and a shipping bin that sells overnight.
- **The right tool for the job:** hoe, watering can, axe, pickaxe, scythe, rod, sword, milk pail and shears. Rowan upgrades tools to Copper, Iron and Gold. Big stumps, iron, gold and gems each need better tools.
- **Buildings:** repair and upgrade the ruined coop, barn and fish pond, and expand the farmhouse (Bertram, Oakhart Builds). Buy furniture and place it in your house.
- **Animals:** chickens, ducks, rabbits, cows, goats and sheep. Feed them hay, pet them, and collect their produce. Adopt a cat or dog.
- **18 villagers** with schedules, gift preferences, heart levels, heart events and plenty of jokes. **Romance:** Rowan, Goldie, Ellis or Dr. Juniper. Bouquet at 8 hearts, then the locket at 10 hearts, then the wedding.
- **Families:**
  - Mayor Bramble and Marjorie.
  - Pippa and Desmond, with their teenager Poppy.
  - Clem and Bertram, with their son Milo.
  - Hazel (the teacher) and Tomas (the postman), with their daughter Wren.
  - Captain Silas is Goldie's dad, and Old Hob is Rowan's grandad.

  Families share homes, eat together at the café, and talk about each other. The kids go to the new schoolhouse every morning. Relationships (R) shows who is related to whom.
- **Characters with detail:**
  - Sprites have eyes that blink, eyebrows, a nose, a mouth, ears, shading, collars, belts and shoes.
  - Glasses are proper framed lenses.
  - Children are drawn child-sized.
  - Dialogue portraits are drawn at higher resolution, with irises, eyelids and hair shading.
  - Nine hairstyles and eye colours in the creator.
- **Textured world:** soft edges where grass meets path, sand and soil, foam on shorelines, damp sand, cliff shadows, colour variation across the ground, three colour variants for trees and rocks, dappled canopies, ground shadows, and weathered walls and roof shingles.
- **Mining:** procedural floors, ore by depth, enemies, a lift every 5 floors, and treasure chests.
- **Sailing:** buy a boat, sail the open sea, and land on **new random islands every day**. Each has rich ore, tropical forage, ruins, crabs and silly names.
- **Diving:** dive at bubbling spots for pearls, coral, rainbow shells and sunken chests. Watch your air.
- **Fishing** minigame with 16 fish. Catches depend on location, season, time and weather.
- **Shooting stars** at night. Catch them before they fade to get Stardust.
- **Secret creatures** that boost your farm, each behind a puzzle:
  - Mossling (growth)
  - Tidepup (auto-watering)
  - Emberbeetle (no withering)
  - Starfinch (+25% crop value)
  - Isle Sprite (double harvests)
- **Hidden puzzles and quests:** the Founder's riddle, the Mayor's lucky underpants, Hob's buried lantern, the grotto behind the waterfall, daily notice-board requests, and a fountain that never works on Tuesdays.
- **Area music:** a procedural composer with a separate theme for each area (farm, town, beach, forest, mountain, mines, ocean, island, underwater, shops, home). Night, rain and ambience (waves, birds, crickets, drips) change it.
- Day/night lighting, weather (rain, storms, snow), seasonal palettes, and autosave when you sleep.
- **Calendar (C)** with festivals, birthdays and a seasonal crop almanac. **Holidays:**
  - New Year's Day: friendship grows faster.
  - Easter Egg Hunt: a timed hunt around town.
  - Valentine's Day: gifts count double, and Pippa sells chocolates.
  - Midsummer Bonfire on the beach.
  - Fishing Derby: a timed fishing contest.
  - Harvest Fair: your produce is judged against rival entries.
  - Halloween: trick-or-treat around the square.
  - Christmas: a Secret Santa gift exchange round the town tree. The tree and decorations go up from Winter 15.
  - New Year's Eve: fireworks at midnight.

  On festival days the town is decorated, everyone gathers, and holiday music plays.
- **Thriving crops:** every crop has a best season ✨, where it grows faster and gives bigger harvests. In its other seasons it grows more slowly. 19 crops, including carrot, wheat, hot pepper and cabbage.
- **Birthdays** for all 18 villagers. Birthday gifts count triple.
- **Cooking** at your stove: 13 recipes, learned from villagers as your friendships grow.
- **Crafting (K):** sprinklers, quality sprinklers, scarecrows, compost and garden lamps. Crows raid fields that have no scarecrow nearby.
- **More heart events:** every villager has 3–4, and many give rewards (recipes, items, sprinklers).
- **Museum:** donate 10 artifacts (dug up from wriggling spots, found in the mines and on islands) and 6 minerals or treasures. You get rewards at 4, 8, 12 and 16 donations.
- **Gamepad support** and a **settings menu** (music and sound volume, text speed, controls hint).

## Controls

| Key | Action |
|---|---|
| WASD / arrows | Move (Shift = walk) |
| Space / left-click | Use the held tool or item |
| E / right-click | Interact: talk, harvest, open, read |
| G | Give the held item as a gift |
| F | Eat the held food |
| 1–0, -, = / wheel | Select hotbar slot |
| I / C / K | Backpack / Calendar / Crafting |
| J / R / H | Journal / Relationships / Help |
| M | Town map |
| Esc | Menu, settings and mute |
| 🎮 Controller | Stick/D-pad move · A interact · X use · B back · Y bag · LB/RB hotbar |

## Code layout

```
src/
  core/      rng, input
  data/      items, crops & fish · villagers & dialogue · shops, animals, buildings
  world/     tiles, map, hand-built maps (build.ts), procedural mines/islands/sea/dives, world registry
  render/    art.ts (all procedural pixel art), renderer.ts (camera, depth sort, lighting, weather)
  audio/     procedural music + SFX
  game/      game.ts (all gameplay), ui.ts (DOM UI), entities, save state
```

## Ideas for next steps

### Farming and the farm
- **Greenhouse** (a Bertram project): grow any crop in any season, but no thriving bonus.
- **Crop quality stars** (silver, gold, iridium) driven by fertiliser, watering streaks and thriving seasons, with higher sell prices and better gift reactions.
- **Fruit trees** that take a season to mature and fruit in their best season. Also beehives, which make honey flavoured by the nearest flowers.
- **Artisan machines:** a preserves jar, a cheese press, a loom, a keg and a mayonnaise maker, turning raw produce into goods that are worth more.
- **Storage chests** with colour labels, and a "deposit everything that matches" button.
- **Seasonal events on the farm:** occasional giant crops, a fairy visit that ripens a patch overnight, and meteorites that leave rare ore.
- **Farm layouts** to choose at the start: riverside (more fishing), hilltop (more mining), forest (more foraging).

### Town and people
- **Daily life events:** villagers occasionally meet you on the road, have small arguments, or ask for directions. A tiny two-person scene could trigger when you enter a map.
- **Family storylines:**
  - Poppy's comic gets published.
  - Milo's beetle hotel wins a prize.
  - Marjorie finally loses the flower show (to you?).
  - Desmond and Silas reunite their old band.
- **Your own family:** after marriage, have or adopt children who grow from baby to toddler to child, follow you round the farm, and attend Hazel's school.
- **Villager requests board 2.0:** multi-step quests with small story arcs, for example "Help Tomas deliver mail during a storm".
- **More villagers:** a travelling merchant who visits the station on Fridays with rare seeds, a lighthouse keeper on the headland, and a retired wizard in the forest who identifies artifacts.
- **Gossip system:** villagers react to what you've done, such as "I heard you found a pearl!" or "Was that you fainting in the mines?".
- **Weddings and anniversaries** shown as small scenes, with the whole town attending.

### Adventure
- **Deeper mines** with themed bands (frozen caves, lava caverns, crystal grottoes), a boss at floor 50, and a mine cart shortcut.
- **Island chains:** islands that remember what you've done, a pirate shipwreck quest over several islands, and a hidden island that only appears during the Midsummer Bonfire.
- **Weather on the sea:** storms that push your boat, and fog where the lighthouse guides you home.
- **Night creatures:** fireflies to catch with a net in summer, and owls that trade riddles for rewards.
- **Fishing upgrades:** tackle and bait, a fish encyclopedia with silhouettes, and legendary fish each tied to a festival.

### Presentation
- **Walking cutscenes:** NPCs walk to their marks during tours and heart events instead of fading between spots.
- **Emotes:** hearts, sweat drops and question marks above heads during dialogue. Also portrait expressions (happy, sad, surprised, blushing) chosen per line.
- **Seasonal music variations** and a short theme for each villager that plays during their heart events.
- **Better lighting:** soft shadows that move with the time of day, and glowing windows that cast light onto the ground.
- **Map improvements:** zoom and pan, pins you can place, markers for quest givers, and a festival day overlay.
- **Accessibility:** a colour-blind friendly palette, larger text, a "relaxed" mode (no energy, no fainting), and remappable keys and controller buttons.

### Tech
- **Cloud save and multiple save slots** with export and import as a file.
- **Co-op multiplayer** (2–4 farmers on one farm) using WebRTC or a small relay server.
- **Mod support:** load extra villagers, crops and dialogue from JSON files.
- **Mobile controls:** an on-screen joystick and tap-to-interact.
- **Performance:** cache static tile layers per map, and only redraw edge blending when the map changes.

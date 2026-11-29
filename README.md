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
```

## Features

- **Animated main menu:** a live pixel-art view of Driftwood Hollow.
  - A full day-night cycle: sun and moon arcs, stars, shooting stars, and the lighthouse beam at night.
  - The season changes every cycle: spring petals, summer fireflies, autumn leaves, winter snow.
  - A steam train crossing with a whistle, chimney smoke, a bobbing sailboat, birds, swaying crops, and a farmer walking their dog.
  - The logo drops in letter by letter and bobs.
- **Character creator:** choose skin tone, hairstyle, hair colour, top, trousers or dress, hat, glasses and beard. Every colour row has a custom colour picker. The animated preview walks and turns, and a Randomise button rolls a new look. You also name your farm and pick a favourite thing (the Mayor remembers it). Change your look any time at the **mirror** in your house.
- **Arrival by train** with a short intro scene. Mayor Bramble meets you on the platform.
- **Large connected world:** Driftwood Halt (station), the town with its square, shops and houses, your farm, the beach, Whisperwood Forest, Mount Hollow, and the mines. Plus interiors for every shop and home.
- **Farming:** 15 crops across 4 seasons, some of which regrow. Watering, rain, withering when the season changes, and a shipping bin that sells overnight.
- **The right tool for the job:** hoe, watering can, axe, pickaxe, scythe, rod, sword, milk pail and shears. Rowan upgrades tools to Copper, Iron and Gold. Big stumps, iron, gold and gems each need better tools.
- **Buildings:** repair and upgrade the ruined coop, barn and fish pond, and expand the farmhouse (Bertram, Oakhart Builds). Buy furniture and place it in your house.
- **Animals:** chickens, ducks, rabbits, cows, goats and sheep. Feed them hay, pet them, and collect their produce. Adopt a cat or dog.
- **12 villagers** with schedules, gift preferences, heart levels, heart events and plenty of jokes. **Romance:** Rowan, Goldie, Ellis or Dr. Juniper. Bouquet at 8 hearts, then the locket at 10 hearts, then the wedding.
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
- **Birthdays** for all 12 villagers. Birthday gifts count triple.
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
| M | Mute · Esc: menu & settings |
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

A greenhouse for growing out of season, crop quality stars, storage chests, villager-requested festival entries, more festival minigames (a Midsummer dance), and controller rebinding.

# Driftwood Hollow

A cosy farming and life sim that runs in the browser. You arrive by train in a small seaside town, take over your grandfather's overgrown farm, and make a life there.

All art, music and sound effects are generated in code. There are no asset files.

## Play it

- **On this machine:** run `npm run dev` and open http://localhost:5173. Edits reload live.
- **On your phone or another device on the same Wi-Fi:** run `npm run dev` and open the "Network" URL it prints, such as `http://192.168.x.x:5173`. Touch screens get an on-screen joystick and buttons.
- **As one file you can share:** run `npm run build:single`. It writes `dist/driftwood-hollow.html`, a single self-contained file that runs by double-clicking. No server or install is needed.

Saves live in the browser's local storage, so each browser and device has its own saves. To move a save between devices, use a **save code** or **export file** (see [Saves](#saves)).

## Run it

```bash
npm install
npm run dev        # then open the printed localhost URL
npm run build      # type-check + production build into dist/
node tools/smoke.mjs           # headless test: plays through every core system, screenshots to tools/shots/
node tools/smoke-seasons.mjs   # headless test: festivals, calendar, cooking, crafting, museum, birthdays
node tools/smoke-arrival.mjs   # headless test: intro, farm tour, toolbox, tutorial, map, families, close-ups
node tools/smoke-plus.mjs      # headless test: 39 checks over quality, machines, bees, stories, mines, sea, settings, saves, mods
```

## Features

- **Animated main menu:** a live pixel-art view of Driftwood Hollow.
  - A full day-night cycle: sun and moon arcs, stars, shooting stars, and the lighthouse beam at night.
  - The season changes every cycle: spring petals, summer fireflies, autumn leaves, winter snow.
  - A steam train crossing with a whistle, chimney smoke, a bobbing sailboat, birds, swaying crops, and a farmer walking their dog.
  - The logo drops in letter by letter and bobs.
- **Three save slots.** Each slot shows its farmer, farm, date and gold. You can load, delete, copy a save code or export a file from each one.
- **Character creator:** choose skin tone, hairstyle, hair colour, eye colour, top, trousers or dress, hat, glasses and beard. Every colour row has a custom colour picker. The animated preview walks and turns, and a Randomise button rolls a new look. You also name your farm, pick a favourite thing (the Mayor remembers it), and choose a **farm layout**:
  - **Standard:** open land.
  - **Riverside:** a river and bridge cut through the farm, for more fishing.
  - **Hilltop:** a quarry where ore rocks reappear every day.
  - **Forest:** a thick woodland border with daily forage and big stumps.

  Change your look any time at the **mirror** in your house.
- **Arrival by train.** Mayor Bramble meets you on the platform and offers a **guided farm tour**, which you can skip. You and he walk to 7 stops, with an arrow over each, and he gives tips on sleeping, shipping, clearing land, seasons, buildings, fishing and energy.
- **You start with nothing but a snack.** Grandpa Dunmore's tools wait in a **toolbox in your cabin**. Opening it starts an optional **9-step farm tutorial** (clear, chop, mine, till, plant, water, sell, plan, sleep), with a step tracker and an arrow pointing at what to use next.
- **Large connected world:** Driftwood Halt (station), the town with its square, shops and houses, your farm, the beach and its lighthouse, Whisperwood Forest and the wizard's tower, Mount Hollow, and the mines. Plus interiors for every shop and home.

### Farming

- **Crops:** 19 crops across 4 seasons, some of which regrow. Every crop has a best season ✨, where it grows faster and gives bigger harvests. Rain waters crops, and crops wither when the season changes. A shipping bin sells overnight.
- **The watering can runs dry.** It holds 20 uses (30, 40 and 50 when upgraded). Refill it at a pond, river or lake. Sea water won't do. The hotbar shows a water gauge.
- **Crop quality:** harvests come in normal, ⭐ silver, ⭐ gold and ⭐ iridium. Compost, a watering streak and growing a crop in its best season all raise the odds. Silver sells for ×1.25, gold for ×1.5 and iridium for ×2. Villagers like higher-quality gifts more. Animal produce gets better as your animals love you more.
- **Greenhouse:** Bertram restores the ruined greenhouse on your farm (12,000g, 250 wood, 10 iron, 5 quartz). Inside, any crop grows in any season and nothing withers, but there's no thriving bonus.
- **Fruit trees:** cherry, peach, apple and orange saplings from Pippa's store. They take 28 days to mature, then grow a fruit each day of their best season (up to 3 on the tree).
- **Beekeeping comes later.** First buy the **Beekeeping Kit** from Farley at the ranch (3,000g, and only once he trusts you, at 3 hearts). Then bring Bertram 60 wood, 10 hardwood and 20 sap plus 1,500g, and he builds you a **Bee House**. Bee houses make honey every 3 days (but not in winter). Sunbells or moonpetals planted nearby flavour the honey and raise its price.
- **Artisan machines** (crafted with K):
  - Preserves jar: fruit becomes jam, vegetables become pickles.
  - Keg: fruit becomes wine, wheat becomes beer, vegetables become juice.
  - Cheese press: milk becomes cheese.
  - Loom: wool becomes cloth.
  - Mayonnaise machine: eggs become mayo.

  Goods keep the quality of what went in. Pick up a machine or chest with the pickaxe.
- **Storage chests:** pick a colour label, move items in and out, and use **Deposit everything that matches** to put away everything the chest already holds.
- **Overnight farm events:** a fairy might ripen a patch of crops, a meteorite might land and leave rare ore, or a 3×3 patch of crops might grow into a **giant crop** that you chop for a big harvest.
- **The right tool for the job:** hoe, watering can, axe, pickaxe, scythe, rod, sword, net, milk pail and shears. Rowan upgrades tools to Copper, Iron and Gold. Big stumps, iron, gold and gems each need better tools.
- **Buildings:** repair and upgrade the ruined coop, barn and fish pond, expand the farmhouse, restore the greenhouse and build the mine-cart line (Bertram, Oakhart Builds). Buy furniture and place it in your house.
- **Animals:** chickens, ducks, rabbits, cows, goats and sheep. Feed them hay, pet them, and collect their produce. Adopt a cat or dog and name it.
- **Secret creatures** that boost your farm, each behind a puzzle: Mossling (growth), Tidepup (auto-watering), Emberbeetle (no withering), Starfinch (+25% crop value) and Isle Sprite (double harvests).
- **Cooking** at your stove (13 recipes) and **crafting** (sprinklers, scarecrows, compost, lamps, machines, chests). Crows raid fields with no scarecrow nearby.

### Town and people

- **21 villagers** with schedules, gift preferences, heart levels, 3–4 heart events each, birthdays and plenty of jokes. **Romance:** Rowan, Goldie, Ellis or Dr. Juniper. Bouquet at 8 hearts, then the locket at 10 hearts, then the wedding.
- **New villagers:**
  - **Fennick**, a travelling merchant whose cart is at the station on Fridays only, with rare seeds and oddities that change each week.
  - **Isolde**, the lighthouse keeper on the headland.
  - **Mortimer**, a retired wizard in the forest tower who identifies mystery relics.
- **Families:**
  - Mayor Bramble and Marjorie.
  - Pippa and Desmond, with their teenager Poppy.
  - Clem and Bertram, with their son Milo.
  - Hazel (the teacher) and Tomas (the postman), with their daughter Wren.
  - Captain Silas is Goldie's dad, and Old Hob is Rowan's grandad.

  Families share homes, eat together at the café, and talk about each other. The kids go to the schoolhouse every morning. Relationships (R) shows who is related to whom.
- **Family storylines** (unlocked by friendship, tracked in the Journal):
  - Poppy's comic gets published.
  - Milo's beetle hotel enters a contest.
  - Marjorie's flower show, where you can beat her with a gold-quality flower.
  - Desmond and Silas reunite their old band for a gig on the beach.
- **Multi-step jobs on the notice board:**
  - Help Tomas deliver mail during a storm.
  - Cater Clem's big order.
  - Relight the lighthouse lamp with Isolde, which brightens the beam in the fog.
  - Hazel's school shell project.
- **Gossip:** villagers talk about what you've done, such as finding a pearl, fainting in the mines, beating the Stone King, catching a legend or donating to the museum.
- **Chance encounters:** short two-person scenes on the road, such as kids squabbling, a lost tourist, or Hob telling an old tale. Some let you choose how to respond.
- **Weddings and anniversaries:** the whole town gathers in the square for your wedding, and your spouse leaves a gift on each anniversary.
- **Your own family:** after marriage your spouse may ask about a baby. You name the child, a crib appears in your house, and the child grows from baby to toddler to child. At school age they join Hazel's class and can be talked to like any villager.
- **Emotes and expressions:** hearts, sweat drops, notes, question marks and sleepy z's appear over heads. Dialogue portraits change expression (happy, sad, surprised, blushing, angry) line by line.
- **Museum:** donate 10 artifacts and 6 minerals or treasures. You get rewards at 4, 8, 12 and 16 donations.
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

### Adventure

- **Mines with themed bands:** earthy caves (floors 1–14), frozen caves (15–29) with frostsnaps, lava caverns (30–44) with magma blobs and lava pools, and crystal grottoes (45–49) with shard sprites and extra gems. A lift runs every 5 floors.
- **The Stone King** waits on floor 50. He charges and summons dust puffs, and has a health bar. Defeat him for his crown, a treasure chest and a lot of gossip.
- **Mine carts:** Bertram builds a cart line (4,000g, 30 hardwood, 10 iron) linking the farm, town, beach and mountain.
- **Sailing:** buy a boat and sail the open sea. New random islands appear every day, and a permanent **island chain** is always there:
  - Gull's Rest, Crabclaw Key, Driftbone Isle and Barnacle Bluff. These islands remember what you've done.
  - Each one hides a **map fragment** in a chest. With all four, **Skull Rock** appears, with a pirate treasure.
  - **Moonlit Isle** appears only on the Midsummer Bonfire night (Summer 12, after 6pm), with glowing flowers and moon pearls.
- **Weather at sea:** storms push your boat about. On foggy days you can barely see, and the lighthouse beam points the way home. It shines brighter once you've relit the lamp.
- **Diving:** dive at bubbling spots for pearls, coral, rainbow shells and sunken chests. Watch your air.
- **Critters and the net:** butterflies by day in spring and summer, fireflies on summer nights. Catch them with a bug net from Pippa's.
- **The owl:** in Whisperwood after 10pm (not in winter), an owl asks a riddle each night and rewards right answers.
- **Fishing:** 16 fish, plus bait (bites come faster), a spinner (rarer fish), a trap bobber (slower escapes) and fish quality. A **fish encyclopedia** shows silhouettes of fish you haven't caught. Four **legendary fish** bite only on festival days: Heartfin (Valentine's), Sunscale (Midsummer), Goldgill (Harvest Fair) and Frostfin (Christmas).
- **Shooting stars** at night. Catch them before they fade to get Stardust.
- **Hidden puzzles and quests:** the Founder's riddle, the Mayor's lucky underpants, Hob's buried lantern, the grotto behind the waterfall, daily notice-board requests, and a fountain that never works on Tuesdays.

### Look and sound

- **Characters with detail:** blinking eyes, eyebrows, noses, mouths, ears, shading, collars, belts and shoes. Glasses are proper framed lenses, and children are drawn child-sized. Dialogue portraits are drawn at higher resolution.
- **Textured world:** soft edges where ground types meet, foam on shorelines, colour variation across the ground, three colour variants for trees and rocks, and weathered walls and roofs.
- **Lighting:** shadows that shift with the time of day, warm window glow and lamplight at night, and a lighthouse beam.
- **Music:** a procedural composer with a theme for each area. Each season shifts the key and tempo. Night, rain and ambience (waves, birds, crickets, drips) change it, and each villager has a short theme that plays during their heart events.
- **Town map (M):** a map of every area built from the real world data. It shows labelled shops and homes, where villagers are right now, a "you are here" marker, "!" markers for story and quest givers, and today's festival. You can **zoom**, **pan** and drop your own **pins**.

### Settings and accessibility (Esc)

- Music and sound volume, text speed, controls hint.
- **Interface size** (larger text and panels).
- **Colour vision modes:** protanopia, deuteranopia, tritanopia and high contrast.
- **Relaxed mode:** no energy cost, no fainting, and the clock waits at 1:50am instead of sending you to bed.
- **Remappable keys and controller buttons.** Click an action and press the new key or button.
- **Touch controls** on phones and tablets: a joystick plus Use, Talk, Bag, Map and Menu buttons.

### Saves

- Three save slots. The game autosaves when you sleep.
- **Save code:** copy a block of text from Settings or the slot picker and paste it into **Import** on another device.
- **Export file / Import file:** the same, as a `.json` download.
- There's no cloud save, because that needs a server. Save codes and files are the way to move a farm between devices.

### Mods

From the title screen, **Mods** lets you install a mod by pasting JSON or choosing a `.json` file. The game reloads to apply it. A mod can add:

| Key | Contents |
|---|---|
| `name` | The mod's display name |
| `items` | Item definitions (`id`, `name`, `sell`, `icon`, `c`, `cat`, ...) |
| `crops` | Crops: `id`, `name`, `seasons`, `best`, `days`, `seedPrice`, `sell`, `icon`, `c`, `c2`, `regrow?`. Seeds are made automatically and sold at Pippa's. |
| `fish` | Fish: `id`, `name`, `sell`, `where`, `seasons`, `from`, `to` (minutes after midnight), `diff`, `c`, `c2` |
| `villagers` | Full villager definitions: look, schedule (`map:spot`), loves/likes/hates, intro, lines and gift reactions |
| `dialogue` | Extra lines for existing villagers, keyed by villager id |

See [mods/example-mod.json](mods/example-mod.json), which adds a kiwi crop, a river pike and a visiting botanist called Nell.

## Controls

These are the default keys. All of them can be changed in Settings.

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
| M | Town map (drag to pan, wheel to zoom, click to pin, right-click a pin to remove it) |
| Esc | Menu, settings and mute |
| 🎮 Controller | Stick/D-pad move · A interact · X use · B back · Y bag · LB/RB hotbar |
| 📱 Touch | Joystick move · on-screen buttons |

## Code layout

```
src/
  core/      rng, input (with key/button remapping and touch)
  data/      items, crops & fish · villagers & dialogue · shops, animals, buildings · calendar · recipes
  world/     tiles, map, hand-built maps (build.ts), procedural mines/islands/sea/dives, world registry
  render/    art.ts + art2.ts (procedural pixel art), renderer.ts (camera, chunk cache, lighting, weather)
  audio/     procedural music + SFX
  game/      game.ts (core gameplay), ui.ts (DOM UI), farmplus.ts (quality, trees, bees, machines, farm events),
             stories.ts (storylines, quests, gossip, encounters, wedding, children), adventure.ts (carts, critters,
             owl, sea weather, boss), access.ts (bindings, vision modes, mods, touch), guide.ts (tour + tutorial)
mods/        example mod
tools/       headless tests and the single-file build
```

## Not done yet

- **Co-op multiplayer** (2–4 farmers on one farm). It needs WebRTC or a small relay server, plus syncing world state, so it's a project of its own.
- **Cloud save.** It needs a server. Save codes and export files cover moving a farm between devices for now.

## Ideas for next steps

### Farming and the farm
- **Crop hybrids:** plant two crops side by side and occasionally get a new hybrid seed (sunbell × moonpetal = "twilight bloom").
- **Soil types:** sandy, clay and loam patches that favour different crops, improved with compost and lime.
- **Weeds and pests:** aphids and slugs that a ladybird hotel or a toad pond keep down.
- **Orchard and vineyard upgrades:** trellises, grafting two fruits onto one tree, and an ageing cellar for wine and cheese.
- **Farm automation:** conveyor-style hoppers that feed machines, and a farmhand you can hire for watering.
- **Seasonal decorations:** pumpkins, snowmen and lanterns that villagers comment on when they visit.

### Town and people
- **Villagers visit your farm:** friends drop by on their days off and comment on your crops, house and decorations.
- **Town development:** donate goods to rebuild the old pier, open a library, or restore the bandstand, each changing the town map.
- **Shops you run:** a market stall on Saturdays where you set prices and villagers haggle.
- **Letters in the mailbox** that follow storylines, including postcards from Fennick's travels.
- **Rivals and friends for your kids:** Pip and Wren get up to adventures, and your child learns a hobby from a villager.
- **Elections:** a light-hearted mayoral race where your support decides the next town project.

### Adventure
- **Below the mines:** a sunken city past floor 50 with puzzle rooms and lore about the Founder.
- **Sea creatures:** a gentle sea serpent that follows your boat and brings you treasure once befriended.
- **Treasure maps:** dig-up maps found while fishing, leading to X marks across the world.
- **Weather events:** a rare aurora night that makes crops glow, and a heatwave that dries soil faster.
- **Pet adventures:** your dog digs up artifacts, and your cat brings you "gifts" (mostly socks).
- **Creature collection:** a journal of every secret creature, with a second, harder puzzle to evolve each one.

### Presentation
- **Proper cutscene scripting:** camera pans, characters walking in groups, and a skip button for every scene.
- **Weather visuals:** puddles after rain, footprints in snow, and wind blowing leaves across the screen.
- **Interior lighting:** lamps you place light rooms at night, and sunlight pours through windows in the morning.
- **Photo mode:** hide the UI, pick a filter, and save a screenshot of your farm.
- **Voice blips:** a short procedural "voice" per villager while their text types out.
- **Localisation:** move all text into language files so the game can be translated.

### Tech
- **Co-op** via WebRTC with a tiny signalling server (see above).
- **Optional cloud sync** through a small backend or a file in the player's own cloud drive.
- **In-game mod browser** with a shared list of community mods and one-click install.
- **Mod scripting:** let mods add quests and heart events through a safe, data-only event format.
- **Achievements** with a trophy shelf in your house.
- **PWA install:** play offline from the home screen on phones, with saves kept on the device.

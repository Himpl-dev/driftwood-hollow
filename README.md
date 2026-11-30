# Driftwood Hollow

A cosy farming and life sim that runs in the browser. You arrive by train in a small seaside town, take over your grandfather's overgrown farm, and make a life there.

All art, music and sound effects are generated in code. There are no asset files.

## Play it

- **On this machine:** run `npm run dev` and open http://localhost:5173. Edits reload live.
- **On your phone or another device on the same Wi-Fi:** run `npm run dev` and open the "Network" URL it prints, such as `http://192.168.x.x:5173`. Touch screens get an on-screen joystick and buttons.
- **As an installable app:** run `npm run build` and serve the `dist/` folder from any web host (or `npx vite preview --host`). Chrome, Edge and Android offer to install it. In Settings there's also an **Install** button. Once installed it works offline, and saves stay on the device.
- **As one file you can share:** run `npm run build:single`. It writes `dist/driftwood-hollow.html`, a single self-contained file that runs by double-clicking. No server or install is needed.

Saves live in the browser's local storage, so each browser and device has its own saves. To move a farm between devices, use a **save code**, an **export file** or **cloud sync** (see [Saves](#saves)).

## Run it

```bash
npm install
npm run dev        # then open the printed localhost URL
npm run build      # type-check + production build into dist/
node tools/smoke.mjs           # headless test: plays through every core system, screenshots to tools/shots/
node tools/smoke-seasons.mjs   # headless test: festivals, calendar, cooking, crafting, museum, birthdays
node tools/smoke-arrival.mjs   # headless test: intro, farm tour, toolbox, tutorial, map, families, close-ups
node tools/smoke-plus.mjs      # headless test: 39 checks over quality, machines, bees, stories, mines, sea, settings, saves, mods
node tools/smoke-more.mjs      # headless test: 43 checks over soil, pests, cellar, town projects, market, election,
                               #   sunken city, serpent, treasure, cutscenes, photo mode, languages, co-op, cloud, mods
node tools/sync-server.mjs     # optional: a tiny save-sync server you can run yourself (see Saves)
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
- **Large connected world:** Driftwood Halt (station), the town with its square, shops and houses, your farm, the beach and its lighthouse, Whisperwood Forest and the wizard's tower, Mount Hollow, the mines and the Sunken City below them. Plus interiors for every shop and home.

### Farming

- **Crops:** 23 crops across 4 seasons, some of which regrow. Every crop has a best season ✨, where it grows faster and gives bigger harvests. Rain waters crops, and crops wither when the season changes. A shipping bin sells overnight.
- **Soil types:** the farm has patches of sandy soil, clay and rich loam, shown by a tint on tilled ground. Root crops and melons love sand; cabbages, grains, corn, pumpkins and peppers love clay; berries, flowers and tomatoes love loam. A crop in its favourite soil grows faster and comes out better. **Garden Lime** (Pippa's) turns a 3×3 patch into loam for good.
- **Hybrid crops:** grow two parent crops side by side until they're ripe, and they may cross-pollinate overnight into a seed you can't buy anywhere:
  - Sunbell × Moonpetal → **Twilight Bloom**
  - Potato × Pumpkin → **Pumpkato**
  - Blueberry × Cranberry → **Frostberry**
  - Melon × Sunbell → **Sunmelon**

  Some pairs never share a season, so they only meet in the greenhouse.
- **Pests:** aphids in dry weather and slugs after rain. Pests stop a crop growing and spread to neighbours. Pick them off by interacting with the crop, or craft a **Ladybird Hotel** (eats aphids) or a **Toad Pond** (eats slugs) to protect everything within 7 tiles.
- **The watering can runs dry.** It holds 20 uses (30, 40 and 50 when upgraded). Refill it at a pond, river or lake. Sea water won't do. The hotbar shows a water gauge.
- **Crop quality:** harvests come in normal, ⭐ silver, ⭐ gold and ⭐ iridium. Compost, a watering streak, the right soil and growing a crop in its best season all raise the odds. Silver sells for ×1.25, gold for ×1.5 and iridium for ×2. Villagers like higher-quality gifts more. Animal produce gets better as your animals love you more.
- **Greenhouse:** Bertram restores the ruined greenhouse on your farm (12,000g, 250 wood, 10 iron, 5 quartz). Inside, any crop grows in any season and nothing withers, but there's no thriving bonus.
- **Fruit trees and grafting:** cherry, peach, apple and orange saplings from Pippa's store. They take 28 days to mature, then grow a fruit each day of their best season (up to 3 on the tree). Use a different sapling on a grown tree to **graft** it, and it fruits in both seasons.
- **Trellises:** put one on a regrowing crop (tomatoes, corn, berries...). It regrows a day sooner and sometimes gives an extra harvest.
- **Beekeeping comes later.** First buy the **Beekeeping Kit** from Farley at the ranch (3,000g, and only once he trusts you, at 3 hearts). Then bring Bertram 60 wood, 10 hardwood and 20 sap plus 1,500g, and he builds you a **Bee House**. Bee houses make honey every 3 days (but not in winter). Sunbells or moonpetals planted nearby flavour the honey and raise its price.
- **Artisan machines** (crafted with K):
  - Preserves jar: fruit becomes jam, vegetables become pickles.
  - Keg: fruit becomes wine, wheat becomes beer, vegetables become juice.
  - Cheese press: milk becomes cheese.
  - Loom: wool becomes cloth.
  - Mayonnaise machine: eggs become mayo.

  Goods keep the quality of what went in. Pick up a machine or chest with the pickaxe.
- **The cellar:** Bertram digs one under your house (10,000g, 60 hardwood, 120 stone). Stairs appear in the corner. **Casks** down there age wine, ale, juice, jam and cheese, gaining a quality star every 7 days, up to iridium.
- **Hoppers:** place one between a storage chest and some machines. Each night it feeds ingredients from the chest into the machines and collects finished goods (and honey) back into the chest.
- **Gus the farmhand:** hire him at Oakhart Builds for 300g a week. Every morning he waters every crop on the farm and in the greenhouse and pulls a few weeds. If you can't pay on Monday, he goes back to Bertram's.
- **Storage chests:** pick a colour label, move items in and out, and use **Deposit everything that matches** to put away everything the chest already holds.
- **Seasonal decorations:** a Flower Arch, Paper Lantern, Pumpkin Lantern or Snowman from Pippa, one each season. The lanterns glow at night, and visitors notice them. Snowmen melt in spring (you get them back).
- **Overnight farm events:** a fairy might ripen a patch of crops, a meteorite might land and leave rare ore, or a 3×3 patch of crops might grow into a **giant crop** that you chop for a big harvest.
- **The right tool for the job:** hoe, watering can, axe, pickaxe, scythe, rod, sword, net, milk pail and shears. Rowan upgrades tools to Copper, Iron and Gold. Big stumps, iron, gold and gems each need better tools.
- **Buildings:** repair and upgrade the ruined coop, barn and fish pond, expand the farmhouse, restore the greenhouse, dig the cellar and build the mine-cart line (Bertram, Oakhart Builds). Buy furniture and place it in your house.
- **Animals:** chickens, ducks, rabbits, cows, goats and sheep. Feed them hay, pet them, and collect their produce. Adopt a cat or dog and name it.
- **Pet adventures:** your dog digs up artifacts in the field, your cat leaves "gifts" on the doorstep (mostly socks), and now and then your pet wanders off on an adventure and comes home the next day with a story and a souvenir.
- **Cooking** at your stove (13 recipes) and **crafting** (sprinklers, scarecrows, compost, lamps, machines, chests, trellises, pest guards, hoppers, casks). Crows raid fields with no scarecrow nearby.

### Town and people

- **22 villagers** with schedules, gift preferences, heart levels, 3–4 heart events each, birthdays and plenty of jokes. **Romance:** Rowan, Goldie, Ellis or Dr. Juniper. Bouquet at 8 hearts, then the locket at 10 hearts, then the wedding.
- **Newer villagers:**
  - **Fennick**, a travelling merchant whose cart is at the station on Fridays only, with rare seeds and oddities that change each week. He sends postcards from his travels.
  - **Isolde**, the lighthouse keeper on the headland.
  - **Mortimer**, a retired wizard in the forest tower who identifies mystery relics.
  - **Gus**, the farmhand you can hire.
- **Families:**
  - Mayor Bramble and Marjorie.
  - Pippa and Desmond, with their teenager Poppy.
  - Clem and Bertram, with their son Milo.
  - Hazel (the teacher) and Tomas (the postman), with their daughter Wren.
  - Captain Silas is Goldie's dad, and Old Hob is Rowan's grandad.

  Families share homes, eat together at the café, and talk about each other. The kids go to the schoolhouse every morning. Relationships (R) shows who is related to whom.
- **Friends visit your farm:** on Saturdays and Sundays (10am to 3pm) a villager you're friendly with drops by. Talk to them and they comment on your crops, decorations, machines, orchard, animals, weeds and any pests, and sometimes send a thank-you gift by post.
- **Town projects:** a board in the square where the whole town chips in. Donate materials and coin, Bertram builds, and the map changes for good:
  - ⚓ **The Old Pier** on the west beach: deeper water means rarer fish and the odd treasure map. Goldie fishes there at weekends.
  - 📚 **The Library** in the empty cottage south of the square: six books of local lore (some with clues), and Hazel's story hour on Saturdays.
  - 🎺 **The Bandstand** in the square: Desmond plays every Sunday evening, and the festival music comes on.

  Each one opens with a ribbon-cutting scene.
- **Your Saturday market stall:** put up to 6 stacks of goods out, choose Bargain, Fair or Premium prices, then open for business. Villagers come up one by one and make offers. Sell, haggle (friends and people who love the item are easier to talk round) or refuse.
- **Letters:** the mailbox shows a red flag when post arrives. Letters come from storylines, from Mum & Dad each season (with baking), from Fennick's travels (sometimes with a gift), as birthday reminders from Marjorie, from friends who visited, and from the Mayor when projects finish.
- **The mayoral election:** every autumn, Mayor Bramble and Marjorie campaign (Autumn 8–20), each promising a town project. Vote at the ballot box in the square. The result is announced on Autumn 21, the winner's promise comes true, and they give a victory speech.
- **Family storylines** (unlocked by friendship, tracked in the Journal):
  - Poppy's comic gets published (and later pays you royalties).
  - Milo's beetle hotel enters a contest.
  - Marjorie's flower show, where you can beat her with a gold-quality flower.
  - Desmond and Silas reunite their old band for a gig on the beach.
- **Multi-step jobs on the notice board:**
  - Help Tomas deliver mail during a storm.
  - Cater Clem's big order.
  - Relight the lighthouse lamp with Isolde, which brightens the beam in the fog.
  - Hazel's school shell project.
- **Gossip:** villagers talk about what you've done, such as finding a pearl, fainting in the mines, beating the Stone King, catching a legend, finding the Sunken City, befriending the serpent, digging up treasure, building a town project or the election.
- **Chance encounters:** short two-person scenes on the road, such as kids squabbling, a lost tourist, or Hob telling an old tale. Some let you choose how to respond.
- **Weddings and anniversaries:** guests stroll into the square and the camera pans to you and your partner for the ceremony. Your spouse leaves a gift on each anniversary.
- **Your own family:** after marriage your spouse may ask about a baby. You name the child, a crib appears in your house, and the child grows from baby to toddler to child. At school age they join Hazel's class, ask you to pick a **hobby** (fishing with Goldie, baking with Clem, bug-hunting with Milo or painting with Ellis) and bring you gifts from it. They also run up to you with their friends for little adventures, like a beetle race against Milo or a creature hunt with Wren.
- **Emotes and expressions:** hearts, sweat drops, notes, question marks and sleepy z's appear over heads. Dialogue portraits change expression (happy, sad, surprised, blushing, angry) line by line. Villagers "speak" in short procedural voice blips, each with their own pitch.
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
- **The Sunken City** (floors 51–60), below the Stone King's hall: drowned streets lit by glowing kelp, haunted by wisps. On each floor a tablet describes, as a riddle, the order to step on four symbol plates (tide, sun, shell, moon). Get it wrong and the plates reset; get it right and the sealed stairway opens. Lore tablets tell the story of the city and the town's founder, and **the Founder's Vault** on floor 60 holds his compass and treasure.
- **Mine carts:** Bertram builds a cart line (4,000g, 30 hardwood, 10 iron) linking the farm, town, beach and mountain.
- **Sailing:** buy a boat and sail the open sea. New random islands appear every day, and a permanent **island chain** is always there:
  - Gull's Rest, Crabclaw Key, Driftbone Isle and Barnacle Bluff. These islands remember what you've done.
  - Each one hides a **map fragment** in a chest. With all four, **Skull Rock** appears, with a pirate treasure.
  - **Moonlit Isle** appears only on the Midsummer Bonfire night (Summer 12, after 6pm), with glowing flowers and moon pearls.
- **The sea serpent:** a huge, gentle serpent sometimes swims near your boat. Feed it a fish on three different days and it becomes your friend for good: you name it, it follows your boat, and it surfaces now and then with treasure from the deep (pearls, coral, coins, treasure maps, even moon pearls).
- **Treasure maps:** reeled in while fishing (more often off the pier), brought by the serpent, or posted by Fennick. Read one and it describes a spot somewhere in the world and pins an X on your town map. A faint X appears on the ground when you're close. Dig there with the hoe for a chest of gold and gems.
- **Weather at sea:** storms push your boat about. On foggy days you can barely see, and the lighthouse beam points the way home. It shines brighter once you've relit the lamp.
- **Weather events:** in summer, **heatwaves** bake the fields dry at 2pm, so you have to water again. In autumn and winter, a rare **aurora** ripples across the night sky, crops glow under it, and they grow an extra day overnight. The morning summary warns you.
- **Diving:** dive at bubbling spots for pearls, coral, rainbow shells and sunken chests. Watch your air.
- **Critters and the net:** butterflies by day in spring and summer, fireflies on summer nights. Catch them with a bug net from Pippa's.
- **The owl:** in Whisperwood after 10pm (not in winter), an owl asks a riddle each night and rewards right answers.
- **Fishing:** 16 fish, plus bait (bites come faster), a spinner (rarer fish), a trap bobber (slower escapes) and fish quality. A **fish encyclopedia** shows silhouettes of fish you haven't caught. Four **legendary fish** bite only on festival days: Heartfin (Valentine's), Sunscale (Midsummer), Goldgill (Harvest Fair) and Frostfin (Christmas).
- **Secret creatures** that boost your farm, each behind a puzzle: Mossling (growth), Tidepup (auto-watering), Emberbeetle (no withering), Starfinch (+25% crop value) and Isle Sprite (double harvests).
- **Creature evolution:** the **Creature Journal** (Menu or Journal) shows every creature (a silhouette until you find it) and, once found, a second riddle. Offer the right gifts on your farm and it evolves, with a crown and a stronger perk: Elder Mossling, Tidecaller, Emberwyrm Beetle (also beats heatwaves), Starcrown Finch and Isle Queen Sprite.
- **Shooting stars** at night. Catch them before they fade to get Stardust.
- **Hidden puzzles and quests:** the Founder's riddle, the Mayor's lucky underpants, Hob's buried lantern, the grotto behind the waterfall, daily notice-board requests, and a fountain that never works on Tuesdays.
- **Achievements:** 29 of them, from First Harvest to The Founder's Vault. The first one you earn brings a **Trophy Shelf** from Bertram, and its trophies fill up as you unlock more.

### Look and sound

- **Characters with detail:** blinking eyes, eyebrows, noses, mouths, ears, shading, collars, belts and shoes. Glasses are proper framed lenses, and children are drawn child-sized. Dialogue portraits are drawn at higher resolution.
- **Textured world:** soft edges where ground types meet, foam on shorelines, colour variation across the ground, three colour variants for trees and rocks, and weathered walls and roofs.
- **Weather you can see:** puddles with rain ripples while it rains and the morning after, footprints that fade behind you in the snow, and leaves blowing across the screen in autumn and in storms.
- **Lighting:** shadows that shift with the time of day, warm window glow and lamplight outdoors at night, and a lighthouse beam. Rooms get properly dark at night, so the lamps you place matter, and morning sunlight pours through windows with drifting dust motes.
- **Cutscenes:** characters walk to their marks in groups and the camera pans to what matters (weddings, ribbon-cuttings, the election speech). Every scene has a **Skip scene** button.
- **Music:** a procedural composer with a theme for each area. Each season shifts the key and tempo. Night, rain and ambience (waves, birds, crickets, drips) change it, and each villager has a short theme that plays during their heart events.
- **Town map (M):** a map of every area built from the real world data. It shows labelled shops and homes, where villagers are right now, a "you are here" marker, "!" markers for story and quest givers, and today's festival. You can **zoom**, **pan** and drop your own **pins** (treasure maps pin their X here too).
- **Photo mode (P):** hides the interface and freezes time. Look around with WASD, pick one of seven filters (sepia, vintage, noir, warm, cool, dreamy) and save a PNG with your farm's name and the date in the corner.

### Settings and accessibility (Esc)

- Music and sound volume, text speed, voice blips on or off, controls hint.
- **Language:** English, Español or Français for menus, the HUD, settings and the title screen.
- **Interface size** (larger text and panels).
- **Colour vision modes:** protanopia, deuteranopia, tritanopia and high contrast.
- **Relaxed mode:** no energy cost, no fainting, and the clock waits at 1:50am instead of sending you to bed.
- **Remappable keys and controller buttons.** Click an action and press the new key or button.
- **Touch controls** on phones and tablets: a joystick plus Use, Talk, Bag, Map and Menu buttons.

### Co-op

Menu → **Co-op** lets a friend farm with you, browser to browser:

1. You (the host) click **Create invite code** and send it to your friend any way you like.
2. They click **Join a friend's farm** on the title screen, pick a name and look, paste your code, and send back the **reply code**.
3. You paste the reply code and click **Connect**. Your friend arrives on your farm.

The farm, greenhouse, cellar and gold are shared, and changes sync both ways within a fraction of a second. You can see each other walking around with name tags, and send short messages. Each player keeps their own backpack (the guest's is remembered for next time). Things the guest ships go into your bin. You, the host, end the day by going to bed, and the guest wakes up on the new day with you. The guest's game never overwrites their own saves.

### Saves

- Three save slots. The game autosaves when you sleep.
- **Save code:** copy a block of text from Settings or the slot picker and paste it into **Import** on another device.
- **Export file / Import file:** the same, as a `.json` download.
- **Cloud sync, two ways** (Settings → Cloud save):
  - **Linked save file:** pick a file inside a folder your cloud drive syncs (OneDrive, Dropbox, Google Drive, iCloud Drive). The game writes your farm to it every time it saves, and **Load from cloud** on the title screen reads it back on another computer. This needs Chrome or Edge on a computer.
  - **Sync URL:** point the game at your own server. `node tools/sync-server.mjs` is a tiny server (one file, no dependencies) that stores saves by name; run it on a computer you trust and use `http://that-computer:8787/save/<a-name>`. Any endpoint that accepts PUT and GET of JSON works.

### Mods

From the title screen, **Mods** lets you install mods with one click from the **built-in catalogue** (the files in `mods/`, bundled into the game so they work offline), from a file, or from a **community catalogue** URL (any address that returns `{ "mods": [{ "name", "description", "url" }] }`). The game reloads to apply them. A mod is a JSON file that can add:

| Key | Contents |
|---|---|
| `name`, `description` | Shown in the mods list |
| `items` | Item definitions (`id`, `name`, `sell`, `icon`, `c`, `cat`, ...) |
| `crops` | Crops: `id`, `name`, `seasons`, `best`, `days`, `seedPrice`, `sell`, `icon`, `c`, `c2`, `regrow?`. Seeds are made automatically and sold at Pippa's. |
| `fish` | Fish: `id`, `name`, `sell`, `where`, `seasons`, `from`, `to` (minutes after midnight), `diff`, `c`, `c2` |
| `villagers` | Full villager definitions: look, schedule (`map:spot`), loves/likes/hates, intro, lines and gift reactions |
| `dialogue` | Extra lines for existing villagers, keyed by villager id |
| `quests` | Multi-step storylines: `id`, `title`, `giver`, `minHearts`, `requires`, `steps` (each with `who`, `goal`, `say`, and optional `need`, `give`, `wait`, `minTime`, `map`), and a `reward` (`gold`, `items`, `hearts`, `flag`, `text`). They show up in the Journal and with "!" markers like built-in stories. |
| `events` | Heart events: `who`, `hearts`, `requires` (`season`, `weather`, `flag`, `item`, `minYear`), `lines` as `[speaker, text]` pairs, optional `choices` (`label`, `reply`, `hearts`), `give` and `setFlag` |
| `lang` | Translations, keyed by language then by the English text: `{ "es": { "Kiwi": "Kiwi" } }`. A new language code adds it to the language menu. |

Everything is data, with no code, so mods can't break out of the game. Three mods ship in `mods/`:
- [example-mod.json](mods/example-mod.json): kiwis, a river pike, Nell the visiting botanist with a quest and a heart event, and Spanish strings.
- [goldie-fishing-club.json](mods/goldie-fishing-club.json): three new fish, a fishing-club quest and a beach heart event.
- [bakery-days.json](mods/bakery-days.json): rye and sugar beets, a bake-off quest from Clem, and French and Spanish strings.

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
| P | Photo mode |
| Esc | Menu, settings and mute (and skips a cutscene) |
| 🎮 Controller | Stick/D-pad move · A interact · X use · B back · Y bag · LB/RB hotbar |
| 📱 Touch | Joystick move · on-screen buttons |

## Code layout

```
src/
  core/      rng, input (with key/button remapping and touch)
  data/      items, crops & fish · villagers & dialogue · shops, animals, buildings · calendar · recipes
  world/     tiles, map, hand-built maps (build.ts), procedural mines/sunken city/islands/sea/dives, world registry
  render/    art.ts + art2.ts + art3.ts (procedural pixel art), renderer.ts (camera, chunk cache, lighting, weather),
             fx.ts (puddles, footprints, leaves, aurora, heat shimmer, sunbeams, pests, serpent, co-op players)
  audio/     procedural music, SFX and voice blips
  i18n/      language files (es.ts, fr.ts), keyed by the English text
  game/      game.ts (core gameplay), ui.ts (DOM UI), farmplus.ts (quality, trees, bees, machines, farm events),
             farm3.ts (soil, hybrids, pests, trellis, grafting, casks, hoppers, farmhand, visits),
             stories.ts (storylines, quests, gossip, encounters, children), town.ts (projects, market, letters,
             hobbies, election, library), adventure.ts + adventure2.ts (carts, critters, owl, sea, boss, sunken city,
             serpent, treasure, weather events, pets, evolution), present.ts (cutscenes, photo mode),
             achievements.ts, coop.ts (WebRTC co-op), cloud.ts (linked file & sync URL), access.ts (bindings,
             vision modes, mods, touch), i18n.ts, guide.ts (tour + tutorial)
mods/        bundled mods (the built-in catalogue)
public/      app manifest, icon and offline service worker
tools/       headless tests, the single-file build, and the optional save-sync server
```

## Limits worth knowing

- **Co-op is for two players** and needs both browsers to reach each other directly. It uses Google's public STUN server to find a route (only connection addresses are exchanged, never game data). Most home networks work, but some strict corporate or mobile networks block direct connections, and there's no relay server to fall back on. Villagers, animals and friendships run separately on each side; the farm, greenhouse, cellar and gold are what's shared.
- **Cloud sync** needs either Chrome or Edge on a computer (for the linked file) or a server you run yourself (for the sync URL). There's no hosted account service.
- **Languages** cover the interface (menus, HUD, settings, title). Dialogue, item names and the help page are still English only. The translation system is in place for them; they just need translating.
- **The installable app** works from the normal hosted build, not from the single-file version or inside the Claude artifact viewer. Photo downloads and file export also don't work inside the artifact viewer.

## Ideas for next steps

### Farming and the farm
- **Weather-proof crops:** cold frames and shade cloth that protect crops from frost snaps and heatwaves.
- **Seed saving:** let a crop go to seed for free seeds, with a small chance of a "heirloom" variant that grows bigger.
- **Irrigation channels:** dig ditches from the pond that water every tile beside them.
- **Mushroom cave and tapper:** a dark shed for mushrooms, and syrup taps on trees in early spring.
- **Farm reputation:** a score from quality, beauty and variety that unlocks visitors from out of town and better prices.
- **Animal breeding and shows:** pair animals for offspring with traits, and enter the best at a county fair.

### Town and people
- **Villager life changes:** people take up new hobbies, move house, get engaged, open a shop, all driven by your choices.
- **Rival farmer:** a newcomer with a farm across the river who competes at festivals and slowly becomes a friend.
- **Café orders:** take on Clem's daily orders with a timer, cooking dishes for waiting customers.
- **Town newspaper:** a weekly paper written by Tomas reporting your exploits, the gossip, the weather and festival results.
- **Seasonal tourists:** summer visitors who buy from your stall, stay at a guest house you can build, and leave reviews.
- **Grandchildren and generations:** grown-up children take over parts of the farm, with a "new generation" playthrough.

### Adventure
- **Underwater kingdom:** a deeper dive zone reachable once the serpent trusts you completely, with its own puzzles.
- **Sky islands:** a hot-air balloon built from cloth and gold that reaches floating islands on clear days.
- **Lighthouse logbook:** night-time rescues of boats lost in fog, guided by turning the lamp.
- **Fossil digs:** a palaeontology site on the mountain where you piece together a skeleton for the museum.
- **Monster codex:** catalogue every enemy, with friendly ones you can calm instead of fight.
- **Constellation puzzle:** line up stardust to draw constellations on a night map and unlock a final secret creature.

### Presentation
- **Full translation:** dialogue, item names and the help pages in Spanish and French, and more languages from the community.
- **Voice packs:** optional recorded or synthesised speech for a villager's first line of each conversation.
- **Dynamic seasons:** the season changes gradually over the last few days (first frost, early blossom).
- **Character close-ups:** animated full-size portraits for heart events, with blinking and mouth movement.
- **Accessibility audit:** screen-reader labels for every panel, a dyslexia-friendly font option and fully one-handed controls.
- **Replay theatre:** rewatch any cutscene or heart event you've seen, from a cinema in town.

### Tech
- **Co-op relay:** an optional TURN relay for networks that block direct connections, and 3–4 players.
- **Shared worlds:** villagers and friendships synced in co-op, so both players experience the same story.
- **Mod editor:** an in-game editor that builds a mod's quests, events and items through forms and exports the JSON.
- **Cloud backups:** keep the last 7 days of saves in the linked folder, with a "restore yesterday" button.
- **Performance mode:** render at a lower resolution on old phones, and pause offscreen animation.
- **Automated balance tests:** simulate a hundred in-game years to check prices, growth and difficulty curves.

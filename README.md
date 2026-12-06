# Driftwood Hollow

A cosy farming and life sim that runs in the browser. You arrive by train in a small seaside town, take over your grandfather's overgrown farm, and make a life there.

All art, music and sound effects are generated in code. There are no asset files.

## Play it

- **Online:** https://himpl-dev.github.io/driftwood-hollow/ (rebuilt from `master` on every push by `.github/workflows/deploy.yml`).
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
node tools/smoke-next.mjs      # headless test: 38 checks over frost & heat, heirlooms, irrigation, mushrooms, breeding, Briar,
                               #   lunch rush, Herald, tourists, generations, kingdom, sky, lighthouse, fossils, codex, stars,
                               #   translations, speech, close-ups, accessibility, 3-player co-op, mod editor, backups
node tools/smoke-five.mjs      # headless test: 31 checks over bees, forecasts, heirloom codes, grow tanks, worms, tours,
                               #   council, Briar's co-op, parties, school, pen pals, trade, trench, volcano, sky, stars,
                               #   sanctuary, 5 languages, portraits, scrapbook, jukebox, radio, QR, spectators, editors
node tools/smoke-six.mjs       # headless test: 30 checks over diseases, climate beds, shows, land, horses, farm festivals,
                               #   weddings, the Marlowes, the fête, hobbies, the mayor run, the diary, the abyss, lava caves,
                               #   sky courier, favours, the expedition log, soundtrack layers, voiced festivals, text size,
                               #   postcards, de/ja dialogue, room-name co-op (with the sync server), replays, the mod gallery
node tools/migrate-test.mjs    # old saves: loads a save from each earlier era of the game (tools/fixtures/saves/), sleeps
                               #   a night and visits every area; --refresh rebuilds the fixtures
node tools/a11y.mjs            # accessibility audit of every panel: names, labels, alt text, dialog roles, contrast
node tools/perf.mjs            # draw-time budget per map against tools/perf-budget.json (--update for a new baseline;
                               #   PERF_SCALE stretches it on slow machines, CI uses 4)
node tools/balance.mjs         # balance tests: crop profits, artisan mark-ups, animal payback, difficulty and a 100-year
                               #   simulated farm; writes tools/balance-report.md and fails if a check fails
# .github/workflows/tests.yml runs the type-check, the balance tests (posting the report as the job summary),
# the build, every smoke test, the old-save test, the accessibility audit and the draw-time budget on each push,
# and keeps the screenshots. Set CHROME_PATH to use another browser.
node tools/sync-server.mjs     # optional: a tiny save-sync server you can run yourself (see Saves)
```

## Features

- **Animated main menu:** a live pixel-art view of Driftwood Hollow.
  - A full day-night cycle: sun and moon arcs, stars, shooting stars, and the lighthouse beam at night.
  - The season changes every cycle: spring petals, summer fireflies, autumn leaves, winter snow.
  - A steam train crossing with a whistle, chimney smoke, a bobbing sailboat, birds, swaying crops, and a farmer walking their dog.
  - The logo drops in letter by letter and bobs.
  - **Once you have a farm**, the title shows your own farmer walking the path in your farm's current season, with that season's decorations, and the label reads "🍂 Autumn at Sunny Acre".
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
- **The right tool for the job:** hoe, watering can, axe, pickaxe, scythe, rod, sword, net, milk pail and shears. Rowan upgrades tools to Copper, Iron and Gold, and the obsidian forge in the lava caves goes one better (see Adventure). Big stumps, iron, gold and gems each need better tools.
- **Buildings:** repair and upgrade the ruined coop, barn and fish pond, expand the farmhouse, restore the greenhouse, dig the cellar and build the mine-cart line (Bertram, Oakhart Builds). Buy furniture and place it in your house.
- **Animals:** chickens, ducks, rabbits, cows, goats and sheep. Feed them hay, pet them, and collect their produce. Adopt a cat or dog and name it.
- **Pet adventures:** your dog digs up artifacts in the field, your cat leaves "gifts" on the doorstep (mostly socks), and now and then your pet wanders off on an adventure and comes home the next day with a story and a souvenir.
- **Cooking** at your stove (13 recipes) and **crafting** (sprinklers, scarecrows, compost, lamps, machines, chests, trellises, pest guards, hoppers, casks, cold frames, shade cloth, mushroom logs, tappers). Crows raid fields with no scarecrow nearby.
- **Frost snaps and heatwaves:** early spring and late autumn bring overnight frost warnings, and summer brings heatwaves. A **cold frame** over a crop keeps frost off it. **Shade cloth** keeps it damp through the heatwave's peak and makes better quality more likely. Uncovered crops can be set back or killed.
- **Seed saving and heirlooms:** leave a ripe crop alone for three nights and it goes to seed. Harvest it for 2–4 free seeds, with a 1-in-10 chance of an **heirloom** seed. Heirloom crops grow visibly bigger, give an extra harvest, come out better quality and pass on heirlooms half the time.
- **Irrigation ditches:** Rowan sells a **Channel Spade**. Dig a ditch beside your pond or river and keep digging outwards. Every morning, each ditch that connects back to fresh water waters all the tilled soil around it. Use the spade on a ditch to fill it in again.
- **Mushroom Cave and tree tappers:** once you have a cellar, Bertram can dig a **Mushroom Cave** off it. Mushroom logs placed there sprout mushrooms every two nights, with the odd chanterelle or truffle. A **tapper** on any farm tree fills with syrup every two days in early spring and every five days in summer and autumn.
- **Farm reputation** (Menu): a score out of 100 from quality (iridium harvests, heirlooms, earnings), beauty (decorations, lamps, fruit trees, bee houses, flowers, creatures, minus heavy weeds) and variety (crops, animals, machines), rechecked every Monday. At 30 Tomas starts writing about you, at 55 tourists come from out of town and your crops sell for 5% more, and at 80 you're famous and they sell for 10% more.
- **Bee pollination:** bee houses pollinate every crop within 4 tiles overnight (pollinated crops come out better quality more often) and sometimes coax an extra fruit from nearby fruit trees.
- **Weather station:** Bertram builds one from iron, quartz and wood. The weather is now rolled a few days ahead, so the station tells the truth: a 3-day forecast of weather, overnight frost and heatwaves, in the morning summary and on the station itself, with a warning when frost is coming.
- **Heirloom seed exchange** (Menu): every heirloom line has a name ("Robin's Turnip") and a history. Turn a seed into a short code to send a friend; redeeming it gives them the seed and adds a line to its history. Each code works once.
- **Hydroponic grow tanks:** craft them and place them in the Mushroom Cave. They grow leafy crops and grains (cabbage, snow peas, wheat, rice) in any season, harvesting as silver quality. If your irrigation ditches are running they feed the tanks automatically; otherwise top them up with the watering can.
- **Worm bins:** feed one fiber, weeds, seaweed, crops or junk. Every 5 scraps become 1 compost and 2 bait overnight.
- **Farm tours:** place numbered Tour Signposts along a route. With 3 or more, guest-house visitors take the tour: they pay 20% more, give higher stars and write reviews about what they saw near the signposts (an heirloom crop, the orchard, the bees).
- **Crop diseases:** in wet weather crops can catch **rust**, **mildew** or **blight** (not in the greenhouse or in winter). A diseased crop stops growing, can't be harvested, may pass it to a neighbour, and dies after four nights. Craft a **Herbal Spray** from wild garlic and a dandelion: it cures the crop and protects it for the rest of the season. Heirlooms catch it half as often.
- **Greenhouse climate beds:** a panel inside the restored greenhouse sets the upper and lower beds to 🌴 tropical, 🌿 temperate or 🏔️ alpine. Ordinary crops don't mind. Four **exotic crops** from Pippa (once the greenhouse is restored) grow only in a bed set to their climate: pineapple and vanilla (tropical), edelweiss and cloudberries (alpine).
- **Grooming, training and the show circuit:** talk to an animal a second time in a day to **groom** it (a little love and a glossy shine), **train** it for shows (up to 10) or start breeding. Three shows in the pen pals' towns run by train from the station: Fernmouth (Spring 18, glossy animals), Ashby-on-Sea (Summer 16, gentle) and Little Crumbling (Autumn 18, prolific). Read the show board on the platform between 9am and 3pm and choose who to take. Training, grooming that morning and the right trait all count. Win for 800g and, the first time, the **Show Circuit Cup**.
- **Land beyond the fences:** Bertram sells three pieces of land, each through a new gate on the east side of your farm: **the Hillside Vineyard** (15,000g: fruit comes out better quality, grapes best of all; grapes are a new summer–autumn crop), **the Marsh** (12,000g: cranberries, rice and frostberries grow faster, and the pools have fish) and **the Meadow** (10,000g: open grass and a stable). Crops there grow, get rained on and need watering like the farm's.
- **Horses:** once you own the meadow, Farley sells a horse (5,000g). Name it, brush it in the meadow every day to build your bond, and use the **Horse Whistle** outdoors to ride (80% faster). Horses wait outside when you go in. On **Summer 8** Farley runs the **Midsummer Gallop** on the beach (9am–noon): race Thunderbiscuit and Briar's pony Nettle for 1,000g and the Gallop Trophy. Your bond and a groom that morning help.
- **Farm festival days:** three new dates on the calendar are hosted on your own farm. A table appears by your house and your four closest friends gather round it. **Apple-Pressing Day** (Autumn 5, 10am–4pm): press up to 12 fruit into silver juice. **Sheep-Shearing Day** (Spring 24): shear your flock for wool and a 300g rosette. **Pumpkin Carving Night** (Autumn 26, 6pm–10pm): carve up to three jack-o'-lanterns. Everyone at the table likes you more.
- **Animal breeding and the County Fair:** talk to an animal you've already petted today. If it adores you (7+ hearts), another of its kind does too, and there's room, you can pair them. Five days later a baby arrives that inherits the parents' **traits** (Glossy: better produce, Hardy: barely minds a missed meal, Prolific: sometimes produces early, Gentle: grows fond faster), sometimes with a new one. On **Summer 20** Farley runs the County Fair: show your best animal against his cow, Briar's goat and Hob's hen for prize money and a rosette.

### Town and people

- **23 villagers** (26 once the Marlowes move in) with schedules, gift preferences, heart levels, 3–4 heart events each, birthdays and plenty of jokes. **Romance:** Rowan, Goldie, Ellis or Dr. Juniper. Bouquet at 8 hearts, then the locket at 10 hearts, then the wedding.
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

- **Briar, the rival farmer** across the river (east of the town bridge, with a little farm plot). Briar enters the Harvest Fair and the County Fair against you, keeps score, and slowly warms up: heart events at 2, 4 and 6 hearts, and a seed tin from Briar's gran.
- **Villager life changes** (Menu → Town life), driven by your choices: tell Ellis to open a **gallery** (then browse and buy art) or to paint just for joy; give Old Hob flowers until he takes up **gardening** in the square; buy enough from Fennick and he may **settle down** with a daily corner shop; nudge Isolde about Farley and they get **engaged**, then marry; finish the star charts and Wren swaps creatures for astronomy.
- **Café lunch rush:** between 11am and 2pm, Clem asks for help. Diners order dishes with patience bars running down. Serve them from your bag, or cook on the spot from recipes you know. Faster service means bigger tips, and the rush gets busier as you get better.
- **The Hollow Herald:** every Monday Tomas prints a newspaper: the week's headline from what you and the town did, a farm report, the Briar rivalry, guest house reviews and the weather. Read it from the menu or the newsstand in the square, with an archive of back issues.
- **Tourists and the guest house:** in summer (or any season but winter once your farm is famous) tourists wander the beach and town with their suitcases. Hand one some local produce and they'll buy it for 30% over the shipping price, once each. More of them browse your market stall. Fund a **Guest House** on the Town Projects board and guests stay overnight, paying you a share and leaving star reviews.
- **Town council** (the podium in the square, or the Menu): propose one of six laws (the Geese Protection Act, a Festival Budget that raises prizes by half, a Go-Kart Speed Limit, a Market Tax Cut, a Seed Subsidy, a Lamplighting Bylaw) and the town votes on day 21. Villagers lobby you about it when you chat. Fans vote for it, opponents against unless they're close friends of yours (6+ hearts), and everyone else backs you if they like you (3+ hearts). You can propose repeals too.
- **Briar's finale:** once Briar counts you as a friend (6 hearts), a three-step questline (mend the shared fence, plant a boundary field together, cook for the harvest supper) ends in the **Riverside Cooperative**: a plaque for your wall, a share of Briar's sales every Saturday, two extra regulars at your stall and a joint County Fair entry.
- **Birthday parties:** on a friend's birthday (3+ hearts) offer to throw them a party. From 6pm the birthday villager and their three closest friends gather at your house. Talk to the guest of honour to choose decorations, a dish from your bag and the music; the better your choices suit them, the bigger the friendship boost for everyone.
- **School days:** children a month or older go to school. After 6pm they ask for homework help in Reading, Maths, Nature or Art; Hazel posts a report card every Monday (help raises the grade). The **Science Fair** (Autumn 6) and the **School Play** (Winter 10) are on the calendar: talk to Hazel to go.
- **Pen pals:** Tomas offers you a pen pal in another town (Fernmouth, Ashby-on-Sea or Little Crumbling). Hold an item at your mailbox to post it; two days later a letter comes back on the train with exotic seeds (saffron, rice) you can't buy here, and after three letters a family recipe (Saffron Rice). They love one particular gift.
- **Kingdom trade:** once you hold the Tide Crown, Queen Marisol asks for bread, honey and cloth. Deliver them, tell Mayor Bramble, and merfolk traders set up at the Saturday market in the square with sea glass, kelp noodles, coral and pearls.
- **Villager weddings you plan:** Isolde and Farley no longer marry off-screen. Once they're engaged (nudge them in Town life), the wedding is two weeks away and either of them asks for help. Choose flowers and a dish from your bag and seat eight guests at two tables. Old friends like sitting together and a few pairs really don't (Bramble and Silas, for one). The town remembers how it went. Later, Briar has a question about Gus, once the Riverside Cooperative is running.
- **A new family moves in:** once the town grows (two town projects, a well-known farm or your second year), the **Marlowes** arrive on the morning train: Juno the potter, Theo the beekeeper and their daughter Kit, who becomes your children's friend. They live in the cottage by the square.
- **The town fête:** design one each year at the council podium (or Menu → Town council → plan the fête). Pick a free day in summer or autumn, three games (sack race, tug of war, pie-eating, coconut shy, welly wanging) and a prize pot from your purse. On the day the stalls go up in the square and the whole town comes. Have a go at each game (how well you do depends on your energy and tools), and everyone who came likes you more.
- **Hobbies you share:** at 3+ hearts (after you've chatted that day), Goldie asks you fishing, Ellis asks you to paint by the fountain and Juniper takes you mushrooming. Each outing takes two hours and brings a catch, and the third brings a special gift and new lines.
- **Standing for mayor:** the autumn ballot box has a new option. Choose two promises (finish a town project within a year, cut the market tax, plant the square with 20 flowers, hold a fête), then chat with villagers from Autumn 8 to 20 so they hear your pitch. On Autumn 21 the count includes you. Win and you get the sash, Bramble becomes Former Mayor, the council backs your proposals, and a year later it reviews your promises (break two and Bramble is back).
- **Grandpa Dunmore's diary** (Menu): on some mornings a page of his diary turns up somewhere: in the forest, on the beach, up the mountain, at the station, in town or on your farm. Eight pages tell how the farm began. Find all eight for his pocket watch and an envelope "for the farm, or for cake".
- **Grown-up children and new generations:** a year after they're born, your children grow up. Ask one to look after the fields (they water every morning), the animals (they pet them all and feed them from your hay) or the orchard (they pick ripe fruit and ship it). Or **pass the farm on**: you play on as your child, with the farm, house, animals, tools and half the gold, while you and your partner retire to a cottage by the sea (and send letters).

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
- **Secret creatures** that boost your farm, each behind a puzzle: Mossling (growth), Tidepup (auto-watering), Emberbeetle (no withering), Starfinch (+25% crop value), Isle Sprite (double harvests), Lumiwing (better quality, see Constellations) and Cinderling (faster machines, see Cinder Isle).
- **Creature evolution:** the **Creature Journal** (Menu or Journal) shows every creature (a silhouette until you find it) and, once found, a second riddle. Offer the right gifts on your farm and it evolves, with a crown and a stronger perk: Elder Mossling, Tidecaller, Emberwyrm Beetle (also beats heatwaves), Starcrown Finch and Isle Queen Sprite.
- **Shooting stars** at night. Catch them before they fade to get Stardust.
- **The underwater kingdom:** keep feeding your serpent friend (six fish in all) until it trusts you completely, and it offers to carry you down. The serpent's magic means you never run out of air there. Watch the five clams light up in turn and open them in the same order to unweave the coral gate, then find the gaps in the currents that guard the palace to reach Queen Marisol, who gives you the Tide Crown and a Kingdom Pearl.
- **Sky islands:** Bertram builds a **hot-air balloon** from 5 cloth, 10 gold and 100 wood (plus 10,000g). Set it down on your farm, and on any sunny day between 6am and 6pm it lifts you to a cluster of floating islands joined by rope bridges, different every day, with cloud cotton, sky plums, Skyvine seeds and a sky chest.
- **Lighthouse rescues:** once you've relit the lamp, go up after 8pm and Isolde may have boats lost in the fog. Turn the beam with A/D (or the buttons) and hold it on each faint boat until it sees the way home. Every rescue goes in the **logbook** (ten earn you a copy for your shelf), pays a harbour reward, and sometimes brings a thank-you letter.
- **Fossil digs:** a marked dig site on Mount Hollow has six squares you can dig with the hoe once a day each. Bring the six bones of the Hollowsaurus to Old Mortimer to assemble it for the museum (3,000g and a model skeleton).
- **Monster codex** (Menu): every enemy you meet, where it lives and its stats. Some can be **calmed** instead of fought: after you've met them a few times the codex tells you what they like (a dust puff loves sap, a beach crab loves seaweed, a crystal shard loves quartz, a wisp loves a firefly). Hold it and interact beside them and they leave a little gift and drift away happy.
- **The submarine and the deep trench:** after the kingdom, Captain Silas sells a submarine. A gate in the kingdom leads down into a tall, dark trench (different every day): your lamp lights the way, hydrothermal vents steam, lanternfish, anglerfish and the rare ghost squid drift in the dark, and the hull's air drains faster the deeper you go.
- **Cinder Isle:** once you've seen the kingdom, a smoking volcano island appears on the sea chart. Its crater holds a lava lake with a shrine on an islet. Craft a **lava board** (obsidian-hard stone, a fire quartz keel) and carry it to surf across the lava. Feed the shrine three fire quartz to wake the **Cinderling**, a seventh secret creature whose warmth makes kegs, jars and presses sometimes finish a day early. Its rocks give obsidian.
- **Sky weather:** each day the sky islands have weather. **Rainbow** days scatter rainbow shells; **windy** days bring Skye and a **kite contest** (tug the line as each gust peaks, beat 380 points for 500g and a Golden Kite); on **storm** days the balloon won't go up. Cast a line off the edge of any cloud to catch **cloud carp** and **sky eels**.
- **New-moon night markets:** once a season (day 21, 8pm–1am) lantern-lit stalls appear on the beach: a creature stall run by a Mossling in an apron (stardust, glowmelon and Skyvine seeds, Moonlit Lanterns), a merfolk stall (sea glass, kelp noodles, moon and kingdom pearls) and a mystery stall that changes each season.
- **The monster sanctuary:** Bertram can fence off a sanctuary on Mount Hollow. Monsters you calm move in (up to three of each kind) and help every morning: dust puffs sweep weeds off your farm, crabs dig up little treasures and post them to you, crystal shards polish quartz into amethyst, and wisps gather stardust each week.
- **Constellations and the Lumiwing:** look through a Brass Telescope in your house at night to open the star chart. Click the stars to join each of the six constellations, and line each one up with a pinch of Stardust. Completing all six reveals the sixth secret creature, the moth-like **Lumiwing**, whose starlight makes harvests better quality. Each finished constellation tells a short **legend**, and in late winter (Winter 20–28) a seventh, **The Wanderer**, crosses the sky once a year: draw it for five stardust and, the first time, a Star Globe.
- **The abyssal city:** Captain Silas fits a **reinforced hull** to your submarine (15,000g). A dark gate then opens near the bottom of the trench, down to a drowned palace and its ancient **guardian** (140 HP; your sword works down here). Defeat it and the sealed chest at the palace's heart opens: an Abyssal Pearl and the **Abyssal Crown**.
- **The lava caves:** a cave mouth on Cinder Isle leads into the lava caves. You can fish in the lava pools there for **magma eels** and **ember koi**. An ancient **obsidian forge** turns gold tools into **obsidian** ones (10 obsidian, 2 fire quartz and 5,000g each): the strongest tools in the game.
- **Sky courier:** a Sky Post on the landing island. Postmaster Wisp hands you three parcels for three red mailboxes on the other islands, with a two-minute clock (gusts push you about on windy days). The faster you are, the more you're paid, and five deliveries earn a Sky Postmaster's Cap.
- **Night-market favours:** each night-market trader asks a favour once: the Mossling wants mushrooms, the merfolk want to touch a cloud (cloud cotton), and the hooded figure wants a mystery relic. Help them and rare stock joins their stall for good: Lumiwing Lamps, Abyssal Pearls and Prismatic Shards.
- **Expedition log** (Menu): a sea chart with fog over everywhere you haven't been, which clears as you explore, plus how deep you've reached in the mines and the trench, and a list of the hidden places (the Sunken City, the kingdom, the trench, the abyss, Cinder Isle, the lava caves, the sky).
- **Two more evolutions:** the **Starlit Lumiwing** (draw the Wanderer in three different winters) and the **Magma Cinderling** (machines finish early half the time).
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
- **Dynamic seasons:** over the last five days of each season the world turns gradually: more and more trees take on the next season's colours, and frost glints, blossom drifts or leaves fall in the air.
- **Character close-ups:** heart events show a big animated portrait of the villager above the dialogue. It blinks, its expression follows the conversation, and its mouth moves while the words appear.
- **Replay theatre:** the Hollow Picture House in the square (look for the marquee lights) replays any heart event you've seen, with close-ups and the villager's theme. Tickets are 10g.
- **Animated portraits everywhere:** every villager's portrait in the dialogue box blinks, follows the mood of the line and moves its mouth while the words appear (turn it off in Settings for less motion).
- **Scrapbook** (Menu): every photo you take in photo mode is pasted into an in-game album, by year, with a caption from a villager about where you took it. It works even where downloads don't.
- **Music box:** every tune you hear (each area in each season, festivals, villager themes after their heart events) is collected. Play any of them on a **Jukebox** (Bertram) in your house.
- **Shape-coded quality:** quality marks are shapes as well as colours everywhere: silver ◆, gold ★, iridium ✿.
- **Weather radio:** with a **Wireless Radio** (Pippa) in your house, Tomas's morning broadcast on Radio Hollow joins the day summary: today's and tomorrow's weather, the weather station's forecast, frost warnings, festivals in the coming week, birthdays, council votes and the latest news.
- **A soundtrack that grows with you:** up to three extra instrument layers join the area music, one each for close friendships across town, a well-known farm, and a growing town (projects finished or the Marlowes moved in). Festivals and the fête have a murmuring crowd.
- **Voiced festivals:** at a festival the host's lines are read aloud as the dialogue box shows them (the box is the subtitle). Switch it off in Settings.
- **Postcards:** every scrapbook photo has **Send as a postcard**. A villager pins it up and mentions it for a fortnight (and likes you more, once a week each); your pen pal sends seeds back.
- **Photo mode (P):** hides the interface and freezes time. Look around with WASD, pick one of seven filters (sepia, vintage, noir, warm, cool, dreamy) and save a PNG with your farm's name and the date in the corner.

### Settings and accessibility (Esc)

- Music and sound volume, text speed, voice blips on or off, controls hint.
- **Language:** English, Español, Français, Deutsch or 日本語. Spanish and French cover the interface, every item name, villager titles, introductions, gift reactions, every villager's everyday lines and heart events, the mailbox letters and the help page. German and Japanese cover the interface, item names, villager titles, introductions, gift reactions, every villager's everyday lines and heart events, the mailbox letters and the help page. Festival chatter is translated into all four. Mods can add more languages, and the **translation editor** (Settings) helps you make one.
- **Spoken first line:** villagers say the first line of each conversation out loud, using your device's speech voices (each villager gets their own pitch and pace) or recorded clips from a voice-pack mod.
- **Dialogue text size and line spacing:** enlarge just the dialogue box text (up to 180%) and choose Normal, Relaxed or Wide line spacing.
- **Voiced festivals** on or off, and a **frame-time overlay** that shows how long each frame takes to draw, with a bar graph and the 8ms budget.
- **Readable font:** a clearer font with wider letter, word and line spacing, easier for dyslexic readers.
- **Screen-reader labels:** every panel is announced as a dialog with its title, every inventory slot and close button has a label, and dialogue and toasts are read out through a live region.
- **One-handed controls:** *mouse only* (click a far tile to walk there, click near to use, right-click to interact) or *left hand* (every action on keys around WASD: Q use, E interact, X bag, Z map, V craft, T journal, B friends, hotbar on the wheel).
- **Performance mode:** renders at half resolution with fewer effects for older phones and laptops. The game suggests it if the frame rate stays low.
- **Interface size** (larger text and panels).
- **Colour vision modes:** protanopia, deuteranopia, tritanopia and high contrast.
- **Relaxed mode:** no energy cost, no fainting, and the clock waits at 1:50am instead of sending you to bed.
- **Remappable keys and controller buttons.** Click an action and press the new key or button.
- **Touch controls** on phones and tablets: a joystick plus Use, Talk, Bag, Map and Menu buttons.

### Co-op

Menu → **Co-op** lets up to three friends farm with you (four farmers in all), browser to browser:

1. You (the host) click **Create invite code** and send it to your friend any way you like.
2. They click **Join a friend's farm** on the title screen, pick a name and look, paste your code, and send back the **reply code**.
3. You paste the reply code and click **Connect**. Your friend arrives on your farm. Click **Invite another friend** to repeat this for the next one.

The farm, greenhouse, cellar and gold are shared, and changes sync between everyone within a fraction of a second (the host relays guests' changes to each other). **The world is shared too:** villagers' friendship points, talks, gifts and heart events, storylines, town projects, town life, gossip and the Briar rivalry are kept by the host and synced to everyone, so a friendship one farmer earns counts for all of you. You can see each other walking around with name tags, and send short messages. Each player keeps their own backpack (the guest's is remembered for next time). Things the guest ships go into your bin. You, the host, end the day by going to bed, and the guest wakes up on the new day with you. The guest's game never overwrites their own saves.

**QR codes:** invite and reply codes are compressed so they fit in a QR code. The host's panel shows the invite as a QR code of a link: scan it with a phone camera and the game opens straight on the join screen with the code filled in. The guest's reply code is shown as a QR code too, and on browsers that can read QR codes from the camera (Chrome on Android, ChromeOS, macOS) the host can **Scan their reply code** instead of pasting it.

**Spectators:** tick **Just watch** on the join screen to follow the host's farm live without playing: the camera follows them from map to map, and you can chat. Spectators aren't drawn on the farm.

**Join by room name:** if you run the sync server (`node tools/sync-server.mjs`), enter its address under **Host with a room name** and the game gives you four words, such as `goose-turnip-kettle-moss`. Your friend opens **Joining by room name?** on the Join screen and types the words and the same address. The codes are swapped through the server behind the scenes. Rooms last 10 minutes and only the connection codes pass through it, never game data.

**Replays** (Menu → Co-op replays): every co-op session is recorded (everyone's position twice a second) and the last ten are kept in the browser. Watch one back as a timelapse of everyone moving around the farm.

**Relay (TURN) server:** some strict networks (offices, schools, some mobile data) block direct connections. If you have a TURN server (your own [coturn](https://github.com/coturn/coturn), or a hosted one), enter its address, username and password under Menu → Co-op (the host) and in the **Join** screen's relay box (each friend). You can also force every connection through the relay.

### Saves

- Three save slots. The game autosaves when you sleep.
- **Save code:** copy a block of text from Settings or the slot picker and paste it into **Import** on another device.
- **Export file / Import file:** the same, as a `.json` download.
- **Old saves keep working:** the CI loads a save from every earlier version of the game (tools/fixtures/saves/), sleeps a night and visits every area, so an update can't strand an old farm.
- **Cloud sync, two ways** (Settings → Cloud save):
  - **Linked save file:** pick a file inside a folder your cloud drive syncs (OneDrive, Dropbox, Google Drive, iCloud Drive). The game writes your farm to it every time it saves, and **Load from cloud** on the title screen reads it back on another computer. This needs Chrome or Edge on a computer.
  - **Daily backups:** every time the game saves, it keeps a copy for that in-game day (the newest 7 days per farm) in the browser. **Link a backup folder** (Chrome or Edge on a computer) and the same 7 files are kept in a folder your cloud drive syncs. Settings lists them with a **Restore** button each, plus **Restore yesterday**.
  - **Save inspector:** each backup in Settings has **Compare with now**, which lists what changed since that day: gold, earnings, shipping, fish, animals, achievements, buildings, crops growing, heart levels and every item in your bag.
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

| `maps` | Small places: `id`, `name`, `w`, `h`, `tiles` (rows of letters: `g` grass, `f` flowers, `p` path, `s` sand, `w` water, `d` wood floor, `x` wall), `objs` (`tree`, `rock`, `sign`, `lamp`, `bench`...) and `from` (`map`, `x`, `y`: where the door goes in the outdoor world). The way back out is the middle of the bottom edge. |
| `voices` | Voice packs: recorded clips by villager id, `{ "pippa": "https://.../pippa.mp3" }`, played instead of speech synthesis for the spoken first line |

**Mod gallery:** the catalogue shows a preview card for each mod, drawn by the game itself (its villagers' portraits and its crops' and items' icons), and you can rate mods from one to five stars. The best-rated come first. Ratings are kept in the browser.

**Mod editor:** Mods → **Make a mod** builds a mod through forms instead of JSON: crops (seasons, growing time, prices, regrowth, icon and colours), items, fish, extra dialogue lines, item-request quests, heart events with a choice, **villagers** (designed with the full character creator, with a morning and afternoon spot, loves, hates, an introduction and everyday lines) and **maps** (paint a 20×14 place with a tile palette and objects, then attach its door to the town, beach, forest, mountain or station). Everything you add is listed (with remove buttons), checked for problems, and saved as a draft in the browser. Then **Install** it, **Copy JSON** or **Export file** to share.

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
  world/     tiles, map, hand-built maps (build.ts), procedural mines/sunken city/islands/sea/dives,
             the underwater kingdom & sky islands (build4.ts), the trench, Cinder Isle, mod maps and
             the sanctuary (build5.ts), extra land, the lava caves, the abyss and diary pages (build6.ts),
             world registry
  render/    art.ts + art2.ts + ... + art6.ts (procedural pixel art; art6: diseases, horses, gates, the forge...), renderer.ts (camera, chunk cache, lighting, weather),
             fx.ts (puddles, footprints, leaves, aurora, heat shimmer, sunbeams, pests, serpent, co-op players)
  audio/     procedural music, SFX and voice blips
  i18n/      language files (es.ts, fr.ts), translated content (content.ts: es/fr, content2.ts: de/ja) and
             villager dialogue and letters (dialogue.ts: es/fr; dialogue2.ts: de/ja, matched to dialogue.ts row by
             row, plus festival chatter in all four), keyed by the English text
  game/      game.ts (core gameplay), ui.ts (DOM UI), farmplus.ts (quality, trees, bees, machines, farm events),
             farm3.ts (soil, hybrids, pests, trellis, grafting, casks, hoppers, farmhand, visits),
             stories.ts (storylines, quests, gossip, encounters, children), town.ts (projects, market, letters,
             hobbies, election, library), adventure.ts + adventure2.ts (carts, critters, owl, sea, boss, sunken city,
             serpent, treasure, weather events, pets, evolution), present.ts (cutscenes, photo mode),
             achievements.ts, coop.ts (WebRTC co-op for 4, shared world, TURN), cloud.ts (linked file, sync URL,
             daily backups), access.ts (bindings, vision modes, mods, touch), i18n.ts, guide.ts (tour + tutorial),
             farm4.ts (frost & heat, seed saving, irrigation, mushrooms & tappers, reputation, breeding, fair),
             town3.ts (Briar, life changes, lunch rush, Herald, tourists & guest house, generations),
             adventure3.ts (kingdom, balloon & sky, lighthouse rescues, fossils, codex, constellations),
             present2.ts (close-ups, speech, readable font, screen readers, one-handed, cinema),
             tech.ts (mod editor, performance mode), balance.ts (balance checks + 100-year simulation),
             farm5.ts (pollination, forecasts, heirloom codes, grow tanks, worm bins, tours),
             town4.ts (council, Briar's co-op, parties, school, pen pals, kingdom trade),
             adventure4.ts (submarine & trench, Cinder Isle, sky weather & kites, sanctuary),
             present3.ts (animated portraits, scrapbook, music box, quality shapes, radio),
             tech2.ts (compact codes, QR display & scanning, villager & map editors, translation editor,
             save inspector), qr.ts (QR encoder),
             farm6.ts (diseases, climate beds, grooming & shows, land, horses & the Gallop, farm festival days),
             town5.ts (villager weddings, the Marlowes, the fête, shared hobbies, the mayor run, Dunmore's diary),
             adventure5.ts (abyss & guardian, lava caves & obsidian forge, sky courier, favours, expedition log),
             present4.ts (soundtrack layers & crowds, voiced festivals, dialogue text, postcards),
             tech3.ts (room names, mod gallery, co-op replays, frame-time overlay)
mods/        bundled mods (the built-in catalogue)
public/      app manifest, icon and offline service worker
tools/       headless tests, balance tests, old-save fixtures, the accessibility audit, the draw-time budget,
             the single-file build, and the optional save-sync (and co-op room) server
.github/     the CI workflow
```

## Limits worth knowing

- **Co-op is for up to four players** and needs each guest's browser to reach the host's. It uses Google's public STUN server to find a route (only connection addresses are exchanged, never game data). Most home networks work. On networks that block direct connections you need a TURN relay server of your own or a hosted one; the game doesn't provide one. Friendships, stories and town life are shared, but each player's animals, pets and the villagers' exact positions run on their own machine (they follow the same clock, so they mostly agree), and only the host's bed ends the day.
- **Cloud sync** needs either Chrome or Edge on a computer (for the linked file) or a server you run yourself (for the sync URL). There's no hosted account service.
- **Languages:** all four translations cover villagers' everyday lines, heart events, letters and festival chatter, but quest and story dialogue, the Herald, festival hosts' speeches and most of the newer systems' messages (councils, parties, pen pals, weddings, the fête, the mayor run, the diary...) are still in English. The German and Japanese dialogue was written for this game and hasn't been checked by native speakers. Any line translates as soon as it's added to the tables in `src/i18n/` or through a language mod (the translation editor collects the missing ones as you play).
- **QR scanning** needs a browser that can read QR codes from the camera (Chrome on Android, ChromeOS or macOS). Elsewhere, the QR code still shows, but the reply has to be pasted. Very long codes (more than about 2.9 KB, rare) are too big for a QR code and are shown as text only.
- **The CI workflow** (`.github/workflows/tests.yml`) runs on GitHub's Linux machines, so draw times there are only a rough guide.
- **Spoken lines and voiced festivals** depend on the voices your device and browser provide; some have none for Spanish or French.
- **Room names** need the sync server running somewhere both players can reach; there's no hosted one.
- **Replays** record positions, not actions: they show where everyone went, not what they did there.
- **The draw-time budget** measures in headless Chrome, so its numbers are only comparable with themselves on the same machine (CI stretches the budget fourfold).
- **Backup folders** need Chrome or Edge on a computer. Everywhere else the 7-day backups live only in the browser, so clearing site data clears them too.
- **The installable app** works from the normal hosted build, not from the single-file version or inside the Claude artifact viewer. Photo downloads and file export also don't work inside the artifact viewer.

## Ideas for next steps

### Farming and the farm
- **Crop rotation:** each plot remembers its last crop family; rotating roots, leaves and fruit builds the soil, while planting the same thing three times running tires it out.
- **Market prices that move:** ship a mountain of one crop and its price dips for a week; a price board in the square shows what the valley is short of.
- **Vintages:** wine and cider labelled with the year and season they were made, which improve for years, and a travelling sommelier who pays well for old bottles.
- **Rice and duck paddies:** flood a corner of the marsh for rice, and let ducks swim in it to eat the pests and fertilise the crop.
- **Bee breeds:** catch wild swarms in the forest (mellow, busy or hardy bees) and breed queens for bee houses that suit your farm.
- **Sheepdog trials:** train your dog to herd and enter the trials at the County Fair.

### Town and people
- **Feuds you mend:** some villagers don't get on (the wedding seating showed it); a short questline for each pair, ending in a scene where they make up.
- **The Marlowes' stories:** Juno's first kiln firing, Theo's bees rivalling yours at the fair, and Kit's first year at Hazel's school.
- **Your column in the Herald:** write a weekly column from a few choices; what you write sways the council votes and the town's mood.
- **Sunday rounders:** a town sports league in the meadow; pick teams from your friends, and the season ends in a match against Fernmouth.
- **A winter festival on ice:** the lake freezes in late winter for a skating night, with lantern-lit stalls and a race round the island.
- **Hob's last expedition:** Hob asks you to take him down the mines one more time to see the crystal grotto he found as a boy.

### Adventure
- **Befriend the guardian:** an alternative to fighting it: find out why it's lonely and bring the abyssal city back to life.
- **The storm citadel:** on stormy days a dark cloud fortress appears above the sky islands, reached only by kite.
- **The old mine railway:** a flooded tunnel network linking the mines, the lava caves and the coast, with handcar puzzles.
- **Shipwreck salvage:** a diving bell to raise old wrecks piece by piece, with their cargo and logbooks.
- **The summit in winter:** a climb to the top of Mount Hollow with ropes, camps and the weather against you.
- **A second skeleton:** a giant bog elk buried in the marsh, dug up bone by bone for the museum.

### Presentation
- **Finish the translations:** quests, stories, the Herald and every system message in all five languages, and a native-speaker pass on German and Japanese.
- **Weather outfits:** villagers wear raincoats, scarves and sun hats to suit the weather and season.
- **A season reel:** at the end of each season, a short timelapse of your farm built from the day snapshots and replays.
- **Captions for sounds:** on-screen captions for sound effects (a bite on the line, a crow, the door, thunder) for players who can't hear them.
- **Photo mode poses:** your farmer (and your pets) strike poses, with depth-of-field blur.
- **Riders at the Gallop:** villagers ride too, with proper horse animations through the town.

### Tech
- **A relay fallback for co-op:** when a direct connection fails, the sync server relays the game data over a WebSocket.
- **Sync conflict handling:** if a farm was played on two devices, show both versions side by side and let you choose.
- **Screenshot tests:** CI compares the smoke-test screenshots against approved ones and flags what changed.
- **Keyboard and controller focus tests:** extend the accessibility audit to check that every panel can be used without a mouse, in a sensible order.
- **Exact replays for bug reports:** record inputs and the random seed so a session can be played back exactly, and attach it to a bug report.
- **Mod events:** let mods add simple rules ("when it rains on a Sunday, Nell visits the farm") without code.

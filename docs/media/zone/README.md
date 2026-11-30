# The zone, part by part

Every part of the 500 x 500 x 500 m cube, from the road isles at y 250 down to the Underglow over the cloud sea and up through the Gale Heights to the Storm Crown. Portrait, as a phone player sees it. The sky is a golden hour that never ends and there is no weather (ZONE-DESCRIPTION.md, Look), so altitude, not the clock, is what changes the light. Coordinates are game metres: x and z across, y up (src/world/layout.ts).

Re-shoot: `node tools/media/shoot.mjs zone/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [Westgate Rest and the West Road](#westgate-rest-and-the-west-road)
- [From Westgate toward Kitewick](#from-westgate-toward-kitewick)
- [The rope bridge to Orchard Steps](#the-rope-bridge-to-orchard-steps)
- [Orchard Steps](#orchard-steps)
- [Kitewick square](#kitewick-square)
- [Kitewick, the village isle](#kitewick-the-village-isle)
- [Tam the board-wright's workshop](#tam-the-board-wrights-workshop)
- [Ilse the fan-maker's shop](#ilse-the-fan-makers-shop)
- [The bounty hall](#the-bounty-hall)
- [Kitewick Sky Dock and the merchant balloon](#kitewick-sky-dock-and-the-merchant-balloon)
- [Goatfell Meadows](#goatfell-meadows)
- [Millstone Farm](#millstone-farm)
- [Lanternwood](#lanternwood)
- [The glow bridge to Lanternwood](#the-glow-bridge-to-lanternwood)
- [The Windfall and its lake](#the-windfall-and-its-lake)
- [Windfall Lookout](#windfall-lookout)
- [Anchorhold, the ruined heart of the Reach](#anchorhold-the-ruined-heart-of-the-reach)
- [The Rootvault door](#the-rootvault-door)
- [Harrowmere](#harrowmere)
- [Thornlea](#thornlea)
- [Sunnock](#sunnock)
- [Hollin Rise](#hollin-rise)
- [Brackenfold](#brackenfold)
- [Gull's Rest](#gulls-rest)
- [Eastwatch](#eastwatch)
- [Eastgate and the East Road out](#eastgate-and-the-east-road-out)
- [Northgate](#northgate)
- [Southgate](#southgate)
- [The Rootvault: the first gallery](#the-rootvault-the-first-gallery)
- [The Rootvault: Heart of the Keel](#the-rootvault-heart-of-the-keel)
- [Fisher's Cove](#fishers-cove)
- [The Sunken Belfry](#the-sunken-belfry)
- [Smugglers' Hollow](#smugglers-hollow)
- [The Mushroom Terraces](#the-mushroom-terraces)
- [Rootfall](#rootfall)
- [Lowmere](#lowmere)
- [Driftwood Shoal](#driftwood-shoal)
- [The Great Updraft](#the-great-updraft)
- [Heights Dock](#heights-dock)
- [Shrine of Embers](#shrine-of-embers)
- [Shrine of Gales](#shrine-of-gales)
- [Shrine of Echoes](#shrine-of-echoes)
- [Kite Camp](#kite-camp)
- [Crow's Perch](#crows-perch)
- [Galespine](#galespine)
- [Highmeadow](#highmeadow)
- [Skyfold](#skyfold)
- [The Aerie](#the-aerie)
- [The Storm Crown](#the-storm-crown)
- [The whole Reach from the Storm Crown](#the-whole-reach-from-the-storm-crown)
- [The cloud sea under the Underglow](#the-cloud-sea-under-the-underglow)
- [Old Mossback, the wandering isle](#old-mossback-the-wandering-isle)
- [The Cinder Gull, Vane Harrow's flagship](#the-cinder-gull-vane-harrows-flagship)

## Westgate Rest and the West Road

![Westgate Rest and the West Road](westgate-road-out.jpg)

- **What:** The hero on the West Road at Westgate Rest, the stone gate arch with its blue banners ahead, a wind-shrine crystal glowing on the left and the road running on under the arch toward the edge.
- **Where:** Westgate Rest (-227, 250, 0), the west edge island; the hero at (-224, 2) facing west.
- **Why:** One of the four edge islands with a road running off the cube to the rest of the world (ZONE-DESCRIPTION.md, Shape); a new game starts here (Zone.start in src/world/zone.ts, mq01 in src/game/data/quests.ts).

## From Westgate toward Kitewick

![From Westgate toward Kitewick](westgate-to-kitewick.jpg)

- **What:** The first view of a new game at level 1: the road east out of Westgate between lamp posts, Kitewick's roofs on the next islands, and islands hanging over islands into the golden haze; the tracker reads "A Step Into Sky: Speak with Marshal Oda".
- **Where:** Westgate Rest, the hero at (-236, 1) looking east toward Kitewick.
- **Why:** The first frame has to sell the zone: islands of every size filling the whole view, empty sky never the most of it (ZONE-DESCRIPTION.md, Shape and Look; README.md, "a big wow from the very first frame").

## The rope bridge to Orchard Steps

![The rope bridge to Orchard Steps](rope-bridge-orchard.jpg)

- **What:** A rope bridge slung between Westgate and Orchard Steps over the drop, the hero small on it, Kitewick's roofs and the stacked islands beyond.
- **Where:** The first bridge east of Westgate, from (-207, 250, 2) to (-194, 251, 3).
- **Why:** Rope bridges are the first way across and work on foot (way kind 'rope' in src/world/ways.ts; built by Zone.bridge in src/world/zone.ts).

## Orchard Steps

![Orchard Steps](orchard-steps.jpg)

- **What:** Orchard Steps: a small orchard isle with pink blossom trees, the hero on its path, rope-bridge posts and the next island close behind.
- **Where:** Orchard Steps (-188, 251, 3), between Westgate and Kitewick.
- **Why:** Two little stepping-stone isles that break the walk from the gate to the village (HAND islands orchard1 and orchard2 in src/world/layout.ts).

## Kitewick square

![Kitewick square](kitewick-square.jpg)

- **What:** Kitewick square: a market stall under a striped teal awning with fruit on its counter, red and yellow bunting, cottages and the bounty hall behind.
- **Where:** Kitewick square (-110, 253, 20); the hero at (-118, 8).
- **Why:** The village isle of the brief, with its sky dock, fan-maker and board-wright (ZONE-DESCRIPTION.md, In the zone; the square in src/world/zone.ts).

## Kitewick, the village isle

![Kitewick, the village isle](kitewick.jpg)

- **What:** Kitewick from the sky: the biggest road isle, its pastel cottages, paths and the square spread over a green hump, lanes of wind running past, the Road Isles stacked behind.
- **Where:** Kitewick (-110, 252, 20), radius 52 m; the lens out in the sky south-west of it.
- **Why:** "One that carries a town" (ZONE-DESCRIPTION.md, Shape): the hub where the main quest returns between legs (src/world/layout.ts, the kitewick island and its pads).

## Tam the board-wright's workshop

![Tam the board-wright's workshop](board-wright.jpg)

- **What:** Tam the board-wright's open workshop: a timber shelter with lamps and a workbench, Kitewick's west end around it.
- **Where:** The board-wright (-141, 253, 12) at Kitewick's west end; the hero at (-132, 6).
- **Why:** Where the hoverboard comes from: "A Board of Your Own" (mq02 in src/game/data/quests.ts); a board-wright is named in ZONE-DESCRIPTION.md, In the zone.

## Ilse the fan-maker's shop

![Ilse the fan-maker's shop](fan-maker.jpg)

- **What:** Ilse's fan shop: a pink house with a purple roof, Ilse at its door, coloured fan stock on the counter in the foreground.
- **Where:** The fan-maker (-93, 254, 2), north-east of the square; the hero at (-100, 12).
- **Why:** The fan is the hero's melee weapon and the source of the gust skill ("A proper fan" in mq04; fans in src/game/data/items.ts).

## The bounty hall

![The bounty hall](bounty-hall.jpg)

- **What:** The bounty hall: a red timber house with a notice board, a lamp post, a lone tree and pennants.
- **Where:** The bounty hall (-89, 254, 35), south-east of the square; the hero at (-96, 24).
- **Why:** The bounty board posts culls, hunts and elites (BOUNTIES in src/game/data/quests.ts; the board in src/game/rpg/bounties.ts).

## Kitewick Sky Dock and the merchant balloon

![Kitewick Sky Dock and the merchant balloon](sky-dock.jpg)

- **What:** Kitewick Sky Dock: the plank road out to the dock's posts, Corwin the dockmaster on it, and Bartleby's striped hot-air balloon tethered over the dock against the low sun.
- **Where:** Kitewick Sky Dock (-59, 253, 20) at the village's east end; the hero at (-72, 22) looking east.
- **Why:** The sky dock of the brief; the ferry to Eastgate leaves from here and the merchant balloon trades over it (src/world/zoneExtras.ts).

## Goatfell Meadows

![Goatfell Meadows](goatfell.jpg)

- **What:** Goatfell Meadows from the sky: a high, rolling meadow isle with orchard clumps and paths, a wind lane sweeping across it, Kitewick and the road isles beyond.
- **Where:** Goatfell Meadows (-152, 265, -74), north-west of Kitewick, reached by the gust vent.
- **Why:** The first hunting ground: Cragrams and the windglass for the board (mq02 in src/game/data/quests.ts; ambient spawns in src/game/data/spawns.ts).

## Millstone Farm

![Millstone Farm](millstone-farm.jpg)

- **What:** Millstone Farm: a windmill with turning sails, a farmhouse with lit windows and a timber fence, the hero in the yard.
- **Where:** Millstone Shelf (-70, 258, -114), north of Kitewick; the hero at (-58, -102).
- **Why:** Dell's farm and the side quest Bells of Goatfell (sq_goats); windmills turn in the wind (Zone.windmills, src/world/zone.ts).

## Lanternwood

![Lanternwood](lanternwood.jpg)

- **What:** Lanternwood from the sky: a forest isle of dark spruce and orange autumn trees, lamp posts glowing among them, more islands stacked above.
- **Where:** Lanternwood (-76, 245, 128), south of Kitewick across the glow bridge.
- **Why:** A forest of lamps for the side quest Lamps for Lanternwood (sq_lanterns); Whistling Meg haunts it (b_meg in src/game/data/quests.ts).

## The glow bridge to Lanternwood

![The glow bridge to Lanternwood](glow-bridge-lanternwood.jpg)

- **What:** The glow bridge from Kitewick to Lanternwood: a cyan ribbon of light curving over the gap between two glowing posts, the forest isle on the far side.
- **Where:** From Kitewick's south rim (-93, 251, 63) to Lanternwood (-91, 246, 90).
- **Why:** "Glowing bridges carry only the board; on foot you fall straight through them" (ZONE-DESCRIPTION.md, In the zone; way kind 'glow' with needs 'board' in src/world/ways.ts). The cyan is the one cool accent (Look).

## The Windfall and its lake

![The Windfall and its lake](the-windfall.jpg)

- **What:** The Windfall from the sky: a lake isle with a pond, a tall stone arch and the lookout tower on its far mound, wind ribbons over it, the Reach stacked behind.
- **Where:** The Windfall (22, 270, -72), north-east of Kitewick, at the end of the Kite Run wind river.
- **Why:** The first wind road leads here (kite_run in src/world/zoneRoad.ts); the kite raid of "Teeth of the Gale-Thief" lands on it (mq04).

## Windfall Lookout

![Windfall Lookout](windfall-lookout.jpg)

- **What:** Windfall Lookout: a stone tower with a teal pagoda roof on the Windfall's mound, the "Talk: Pim" prompt by the hero, a wind ribbon rising beside it and islands hanging above.
- **Where:** Windfall Lookout (47, 281, -86); Pim stands at its foot.
- **Why:** "Climb to the lookout" (mq03) and the vistas side quest Eyes on the Horizon start here; an updraft rides you up the mound (windfall_updraft in src/world/zoneRoad.ts).

## Anchorhold, the ruined heart of the Reach

![Anchorhold, the ruined heart of the Reach](anchorhold.jpg)

- **What:** Anchorhold from the sky: the ferry's red and white balloon over a wooden landing stage, the ruined isle's stones and trees, the Reach and the clouds beyond.
- **Where:** Anchorhold (30, 250, 46), the middle of the zone; the lens west of it, the hero at (-30, 40).
- **Why:** "Heart of the Reach": a ruin with a hole through its middle and the Rootvault dungeon in its keel (anchorhold in src/world/layout.ts: hole 19, depth 132; src/world/zoneDeep.ts).

## The Rootvault door

![The Rootvault door](rootvault-door.jpg)

- **What:** The Rootvault door: a ruined stone arch over a glowing vent in the ground, the hero standing beside it, Anchorhold's grass around.
- **Where:** The Rootvault entrance (30, 250, 67) on Anchorhold.
- **Why:** "One [mini dungeon] in the keel of an island" (ZONE-DESCRIPTION.md): the vent drops you gallery by gallery down through Anchorhold (vents anchorhold to rootvault_g1..heart in src/world/zoneDeep.ts).

## Harrowmere

![Harrowmere](harrowmere.jpg)

- **What:** Harrowmere from the sky: a broad green meadow isle with scattered trees and shadows, smaller islands drifting behind.
- **Where:** Harrowmere (128, 256, 56), east of Anchorhold across a rope bridge.
- **Why:** Road-level isles are "calm" (ZONE-DESCRIPTION.md, Shape); the layout fills the cube's footprint with named isles so every corner is somewhere (HAND in src/world/layout.ts).

## Thornlea

![Thornlea](thornlea.jpg)

- **What:** Thornlea from the sky: a forest isle of spruce and orange trees on a thick rock keel, islands above and below it.
- **Where:** Thornlea (96, 244, 152), the south-east road isles.
- **Why:** "Filled with islands, each with its own look" (ZONE-DESCRIPTION.md): biome 'forest' (src/world/island.ts).

## Sunnock

![Sunnock](sunnock.jpg)

- **What:** Sunnock from the sky: an orchard isle of pink blossom trees on a round green top, a column of cloud behind.
- **Where:** Sunnock (-152, 246, 152), the south-west corner, across a rope bridge from Lanternwood.
- **Why:** Biome 'orchard' (src/world/island.ts); the far isles keep the whole footprint in use (ZONE-DESCRIPTION.md, "Use the whole cube, every corner of it").

## Hollin Rise

![Hollin Rise](hollin-rise.jpg)

- **What:** Hollin Rise from the sky: a hilly forest isle with orange and green trees, more islands floating above it.
- **Where:** Hollin Rise (-140, 256, -172), the north-west road isles.
- **Why:** Biome 'forest' with hill 5 (src/world/layout.ts); one of the far road isles reached by glide or a filler chain of rocks.

## Brackenfold

![Brackenfold](brackenfold.jpg)

- **What:** Brackenfold from the sky: a green meadow isle with tree clumps on a pale rock keel, a smaller isle under its rim.
- **Where:** Brackenfold (104, 259, -170), the north-east road isles.
- **Why:** Biome 'meadow' (src/world/layout.ts); islands under islands, "the gaps narrow and deep" (ZONE-DESCRIPTION.md, Shape).

## Gull's Rest

![Gull's Rest](gulls-rest.jpg)

- **What:** Gull's Rest from the sky: a grassy ruin isle with standing stones, a smaller isle hanging above it, cloud all around.
- **Where:** Gull's Rest (176, 250, 134), the south-east corner.
- **Why:** Biome 'ruin' (src/world/island.ts); a corner of the cube at road level.

## Eastwatch

![Eastwatch](eastwatch.jpg)

- **What:** Eastwatch from the sky: a terraced crag isle of yellow grass and lone trees, set against a wall of cloud.
- **Where:** Eastwatch (184, 262, -112), the east edge.
- **Why:** Biome 'crag' with terraces (src/world/layout.ts), the rockier look the zone uses more of as it climbs.

## Eastgate and the East Road out

![Eastgate and the East Road out](eastgate.jpg)

- **What:** Eastgate: a ruin isle with a stone arch at its east rim where the East Road leaves, a picnic bench and shrine post on the grass, the cloud sea beyond.
- **Where:** Eastgate (224, 250, 0), the east edge island; the lens north-west of it.
- **Why:** One of the four edge islands with a road off the cube (ZONE-DESCRIPTION.md, Shape); the Kitewick ferry ends here (ferry:kitewick-eastgate in src/world/zoneExtras.ts).

## Northgate

![Northgate](northgate.jpg)

- **What:** Northgate: the stone gate arch with blue banners at the north edge, a spruce and a round tree beside the road.
- **Where:** Northgate (0, 250, -224); the hero at (0, -212) facing north.
- **Why:** The north road out (ZONE-DESCRIPTION.md, Shape: four edge islands, each with a road off the edge).

## Southgate

![Southgate](southgate.jpg)

- **What:** Southgate from the sky: an orchard isle with a signpost and the gate's two banner pillars at its rim, pink and green trees, the road isles stacked behind.
- **Where:** Southgate (0, 250, 224), the south edge.
- **Why:** The south road out (ZONE-DESCRIPTION.md, Shape).

## The Rootvault: the first gallery

![The Rootvault: the first gallery](rootvault-first-gallery.jpg)

- **What:** Inside the Rootvault: the first gallery's pale hexagon-tiled floor ringed with cyan runes, root columns slanting up into the keel, a lantern glowing on the left.
- **Where:** The first gallery (30, 224, 46), 26 m under Anchorhold's surface.
- **Why:** The keel dungeon is a stack of galleries joined by gust vents (rootvault_g1..g3 in src/world/zoneDeep.ts); galleries wake their guards when the quest wants them (GALLERIES in src/game/data/spawns.ts).

## The Rootvault: Heart of the Keel

![The Rootvault: Heart of the Keel](rootvault-heart.jpg)

- **What:** Heart of the Keel: a round rune-ringed floor under the island's root tip, open to the sky on one side with islands hanging in the gap, the boss's dais in the middle.
- **Where:** Heart of the Keel (30, 136, 46), the bottom of the Rootvault.
- **Why:** The Keelwarden's arena and the Chime of Depths (mq05 in src/game/data/quests.ts; boss rootvault_heart in src/game/data/spawns.ts); the Keel Current wind river leaves it for the Underglow.

## Fisher's Cove

![Fisher's Cove](fishers-cove.jpg)

- **What:** Fisher's Cove from the sky: a mushroom-shaded isle with Nan's blue-roofed hut and a shrine, the fisher's lift updraft rising beside it, dark keels of the road isles overhead.
- **Where:** Fisher's Cove (-118, 122, 66), in the Underglow 130 m below Kitewick.
- **Why:** The first Underglow isle: the cloud-fisher Nan's home (mq06), with an updraft straight back up to Kitewick (fisher_lift in src/world/zoneDeep.ts).

## The Sunken Belfry

![The Sunken Belfry](sunken-belfry.jpg)

- **What:** The Sunken Belfry from the sky: ruined belfry pillars on a grassy isle among giant mushrooms, a shrine crystal and a wind lane running past.
- **Where:** The Sunken Belfry (106, 96, 106), the deepest Underglow isle.
- **Why:** Gloomwings roost here and ringing its bell wakes the Great Updraft (mq06 in src/game/data/quests.ts).

## Smugglers' Hollow

![Smugglers' Hollow](smugglers-hollow.jpg)

- **What:** Smugglers' Hollow from the sky: a grassy pirate isle with a crate stack and a shrine, banks of cloud close below.
- **Where:** Smugglers' Hollow (150, 150, -84), in the Underglow east.
- **Why:** Red Jory's hideout for the side quest A Quiet Word in the Hollow (sq_fence); biome 'pirate' (src/world/island.ts).

## The Mushroom Terraces

![The Mushroom Terraces](mushroom-terraces.jpg)

- **What:** The Mushroom Terraces from the sky: stepped terraces crowded with giant red and cream mushrooms, a wind river arcing above.
- **Where:** The Mushroom Terraces (-62, 162, -104), the Underglow north-west.
- **Why:** Terraced biome 'mushroom' (src/world/layout.ts: terrace 0.8); Rootlings burst from its ground (c_rootlings in src/game/data/quests.ts).

## Rootfall

![Rootfall](rootfall.jpg)

- **What:** Rootfall from the sky: a low mushroom isle with orange caps and long shadows, the cloud sea close beneath.
- **Where:** Rootfall (-30, 84, 150), one of the lowest isles.
- **Why:** Low in the cube the light is warmer and the cloud sea fills the frame: "calm around road level, wilder the higher you climb" works downward too (ZONE-DESCRIPTION.md, Shape).

## Lowmere

![Lowmere](lowmere.jpg)

- **What:** Lowmere from the sky: a low Underglow isle with yellow mushroom trees, the keels of the road isles hanging in the haze above.
- **Where:** Lowmere (20, 60, -150), just over the cloud sea.
- **Why:** Islands under islands, from the cloud sea to the top (ZONE-DESCRIPTION.md, Shape).

## Driftwood Shoal

![Driftwood Shoal](driftwood-shoal.jpg)

- **What:** Driftwood Shoal from the sky: a low isle with mushroom trees and long shadows, the cloud sea rolling below.
- **Where:** Driftwood Shoal (-170, 70, -60), the Underglow west.
- **Why:** Biome 'underglow' (src/world/island.ts); the low tier fills y 40..212 (fill('low', ...) in src/world/layout.ts).

## The Great Updraft

![The Great Updraft](great-updraft.jpg)

- **What:** The Great Updraft: a column of pale wind rising past the rock keels of the islands above the Sunken Belfry.
- **Where:** Over the Sunken Belfry at (106, 98..372, 106), once its bell is rung (main quest at "Riding Old Mossback").
- **Why:** "Updrafts throw you high" (ZONE-DESCRIPTION.md): the longest one carries you 270 m from the Underglow to Old Mossback's path (GREAT_UPDRAFT in src/world/layout.ts). Weak: the rocks in front hide much of the column.

## Heights Dock

![Heights Dock](heights-dock.jpg)

- **What:** Heights Dock: a cottage with a purple roof and bunting, a shrine crystal glowing on the left, the hero on the grass.
- **Where:** Heights Dock (185, 356, 110), the first island of the Gale Heights.
- **Why:** Where Old Mossback rests and where Brother Hesk sends you round the wind shrines (mq08; src/world/zoneHigh.ts).

## Shrine of Embers

![Shrine of Embers](shrine-of-embers.jpg)

- **What:** The Shrine of Embers from the sky: a ring of standing stones and pillars on a raised dais, red banners and blossom trees around it.
- **Where:** Shrine of Embers (84, 372, -84), the Gale Heights.
- **Why:** One of three wind shrines lit in "The Gale Heights" (mq08); the Gale Ring wind rivers carry you between them (HEIGHT_LEGS in src/world/layout.ts).

## Shrine of Gales

![Shrine of Gales](shrine-of-gales.jpg)

- **What:** The Shrine of Gales close up: the pillared ring with its lintels on a stepped base, orange trees and a wind ribbon behind.
- **Where:** Shrine of Gales (-82, 396, -76), the Gale Heights; the lens north-east of it.
- **Why:** The second wind shrine, and the start of the Gale Road to the Storm Crown (gale_road in src/world/zoneCrown.ts).

## Shrine of Echoes

![Shrine of Echoes](shrine-of-echoes.jpg)

- **What:** The Shrine of Echoes from the sky: the ring of pillars on its dais, red banners, pink trees, islands floating around.
- **Where:** Shrine of Echoes (-70, 418, 96), the highest of the three.
- **Why:** The third wind shrine (mq08); the Echoing Warden guards it (b_echo in src/game/data/quests.ts).

## Kite Camp

![Kite Camp](kite-camp.jpg)

- **What:** Kite Camp from the sky: a stockade of stakes round tents and red kites on a pirate isle, a wind river streaming overhead.
- **Where:** Kite Camp (60, 344, 92), the Gale Heights, by glow bridge from Heights Dock.
- **Why:** The kite pirates' camp (ZONE-DESCRIPTION.md, pirate sky ship; sq_suli's red silk; Gunnery Sergeant Pell, b_pell).

## Crow's Perch

![Crow's Perch](crows-perch.jpg)

- **What:** Crow's Perch from below the rim: a terraced crag isle, grass at its top edge in the foreground, the Gale Heights beyond. Weak: the perch itself is mostly hidden by the near slope.
- **Where:** Crow's Perch (-206, 432, 196), the far south-west corner of the Heights.
- **Why:** Stormcrows and Skyrender nest here (sq_crows, b_skyrender in src/game/data/quests.ts): "wilder the higher you climb" (ZONE-DESCRIPTION.md).

## Galespine

![Galespine](galespine.jpg)

- **What:** Galespine from the sky: a crag isle bristling with tall dark rock spires, wind ribbons curling round them.
- **Where:** Galespine (206, 420, -200), the far north-east of the Heights.
- **Why:** Biome 'crag' (src/world/layout.ts: hill 8, terrace 0.7); the spine_run wind river comes here from the Shrine of Embers.

## Highmeadow

![Highmeadow](highmeadow.jpg)

- **What:** Highmeadow from the sky: a high meadow isle with a blue-roofed pavilion, tents and orange trees, the Gale Heights around.
- **Where:** Highmeadow (-14, 322, -20), above Anchorhold.
- **Why:** Biome 'heights' (src/world/layout.ts); the meadow_run and meadow_rise wind rivers pass through it.

## Skyfold

![Skyfold](skyfold.jpg)

- **What:** Skyfold from the sky: a heights isle of yellow grass with a small hut and orange trees, smaller isles floating below.
- **Where:** Skyfold (-210, 380, -196), the north-west corner of the Heights.
- **Why:** "Use the whole cube, every corner of it" (ZONE-DESCRIPTION.md); fold_run brings you here from the Shrine of Gales.

## The Aerie

![The Aerie](the-aerie.jpg)

- **What:** The Aerie from the sky: rock pillars capped with glowing nests on a golden heights isle, orange trees between them.
- **Where:** The Aerie (208, 404, 206), the south-east corner of the Heights.
- **Why:** A far isle on the aerie_run wind river (HEIGHT_LEGS in src/world/layout.ts).

## The Storm Crown

![The Storm Crown](storm-crown.jpg)

- **What:** The Storm Crown from the sky: a round stone arena with cyan rune rings on a cliff-walled isle, chime pylons around it, the Windheart's frame in front, light beams rising; the Cinder Gull's red sails at the right edge.
- **Where:** The Storm Crown (0, 462, -10), the top of the cube; main quest at "The Storm Crown".
- **Why:** The final boss's arena, Captain Vane Harrow (mq10; storm_crown_arena in src/world/zoneCrown.ts).

## The whole Reach from the Storm Crown

![The whole Reach from the Storm Crown](reach-from-the-crown.jpg)

- **What:** The Reach from the top of the cube: looking 200 m down past a ruined isle of the Heights to the road isles far below, wind ribbons crossing the gap.
- **Where:** From the Storm Crown's west rim (-14, 476, 20), looking down to the south-west.
- **Why:** The light never changes (golden hour forever), so altitude is how the zone varies: the higher, the more of the cube is below you (ZONE-DESCRIPTION.md, Shape and Look).

## The cloud sea under the Underglow

![The cloud sea under the Underglow](cloud-sea.jpg)

- **What:** Looking up from just above the cloud sea: the rock keels of the Underglow isles and loose drifting rocks overhead against a deep blue sky, wind ribbons between them.
- **Where:** Near the cube's floor under Fisher's Cove, the lens at (-200, 34, -10) looking up.
- **Why:** "A long, long fall under every edge" (ZONE-DESCRIPTION.md): this is what falling toward the clouds looks like before the clouds catch you (cloudY 12 in src/world/layout.ts).

## Old Mossback, the wandering isle

![Old Mossback, the wandering isle](old-mossback.jpg)

- **What:** Old Mossback: the pale, spotted flank of the sky leviathan with a whole meadow isle on his back, trees, tents and bunting on top, an island drifting above him.
- **Where:** His loop round the middle of the cube (leviathanPath in src/world/layout.ts); main quest at "Riding Old Mossback".
- **Why:** "Something huge swims through the sky with an island on its back. Catch it on your board, land on it and ride it across the zone" (ZONE-DESCRIPTION.md; src/world/zoneMovers.ts).

## The Cinder Gull, Vane Harrow's flagship

![The Cinder Gull, Vane Harrow's flagship](cinder-gull.jpg)

- **What:** The Cinder Gull close up: the pirate flagship's dark hull, its gangways and rails, red batwing sails above, wind ribbons around her.
- **Where:** Circling the Storm Crown a little below its rim (gullPath in src/world/layout.ts), once she is revealed in "The Gale Heights".
- **Why:** "One [mini dungeon] that flies, a pirate sky ship you board and fight through, deck by deck, from the rigging down to the hold" (ZONE-DESCRIPTION.md; src/world/zoneCrown.ts).

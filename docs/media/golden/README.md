# Golden frames

Fixed lenses, HUD off, landscape 874x402: the frames every change to the look is measured against. Only the "now" column exists: there are no painted targets and no earlier baseline. There is no clock and no weather to vary (golden hour forever), so the set spans the cube by altitude instead: road isles, the Underglow, the Gale Heights, the Storm Crown and the movers.

Re-shoot: `node tools/media/shoot.mjs golden/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The whole Reach from outside the cube](#the-whole-reach-from-outside-the-cube)
- [The West Road into the Reach](#the-west-road-into-the-reach)
- [Kitewick from the sky](#kitewick-from-the-sky)
- [Kitewick square](#kitewick-square)
- [The glow bridge to Lanternwood](#the-glow-bridge-to-lanternwood)
- [The Windfall and its lookout](#the-windfall-and-its-lookout)
- [Anchorhold and the ferry landing](#anchorhold-and-the-ferry-landing)
- [Heart of the Keel](#heart-of-the-keel)
- [Fisher's Cove in the Underglow](#fishers-cove-in-the-underglow)
- [The Great Updraft](#the-great-updraft)
- [Under the islands, over the cloud sea](#under-the-islands-over-the-cloud-sea)
- [Old Mossback in flight](#old-mossback-in-flight)
- [Heights Dock](#heights-dock)
- [The Shrine of Echoes](#the-shrine-of-echoes)
- [Galespine](#galespine)
- [The Cinder Gull under sail](#the-cinder-gull-under-sail)
- [The Storm Crown](#the-storm-crown)
- [Down from the top of the cube](#down-from-the-top-of-the-cube)

## The whole Reach from outside the cube

![The whole Reach from outside the cube](the-whole-reach.jpg)

(landscape 874x402)

- **What:** The whole zone from outside its south-west corner: hundreds of islands stacked from the cloud sea to the top of the cube, road isles in the middle band, rock keels hanging under them, haze toward the sun.
- **Where:** Lens at (-330, 400, 330) looking at the cube's centre (0, 240, 0).
- **Why:** "Use the whole cube, every corner of it ... islands under islands ... empty sky is never most of the view" (ZONE-DESCRIPTION.md, Shape); the layout packs it in tiers (buildLayout in src/world/layout.ts).

## The West Road into the Reach

![The West Road into the Reach](westgate-road-in.jpg)

(landscape 874x402)

- **What:** Westgate from behind and above: the gate arch, a blue-roofed cottage, the wind-shrine crystal, and the road isles and Kitewick's roofs stretching away east under hanging rocks.
- **Where:** Lens at (-262, 262, -8) over the West Road, looking east; a new game (level 1).
- **Why:** The arrival: the road comes in from the rest of the world at the west edge, and the whole road level opens up ahead (ZONE-DESCRIPTION.md, Shape).

## Kitewick from the sky

![Kitewick from the sky](kitewick-from-the-sky.jpg)

(landscape 874x402)

- **What:** Kitewick from 34 m up: pastel cottages, the square's stalls, the dock and Bartleby's balloon at the back, a wind river streaming past on the left, long golden shadows.
- **Where:** Lens south-west of Kitewick (-110, 252, 20), 1.5 radii out.
- **Why:** The village isle of the brief, warm everywhere with the cyan wind as the one cool accent (ZONE-DESCRIPTION.md, Look).

## Kitewick square

![Kitewick square](kitewick-square.jpg)

(landscape 874x402)

- **What:** Kitewick square at hero height: market stalls under awnings, lamp posts, the fountain, cottages in yellow, pink and blue, the hero by a stall.
- **Where:** Lens at (-98, 258, 4) looking south-west across the square.
- **Why:** The hub's heart, where Reeve Maren and Ora the chime-collector stand (src/game/data/npcs.ts; the square pads in src/world/layout.ts).

## The glow bridge to Lanternwood

![The glow bridge to Lanternwood](glow-bridge.jpg)

(landscape 874x402)

- **What:** The glow bridge as a faint cyan ribbon between glowing posts from Kitewick's rim to Lanternwood's forest, wind columns falling past the forest isle's flank.
- **Where:** Lens at (-114, 262, 50) looking south along the bridge.
- **Why:** Glow bridges carry only the board (ZONE-DESCRIPTION.md); their cyan is the one cool accent in a warm frame (Look).

## The Windfall and its lookout

![The Windfall and its lookout](windfall-lookout.jpg)

(landscape 874x402)

- **What:** The Windfall's green mound with the lookout tower and its teal roof, trees and a bench along the slope, the road isles and hanging keels behind.
- **Where:** Lens at (10, 292, -118) looking at the lookout (47, 281, -86).
- **Why:** A landmark you can see across the road level and climb to (mq03 "Climb to the lookout").

## Anchorhold and the ferry landing

![Anchorhold and the ferry landing](anchorhold-ferry.jpg)

(landscape 874x402)

- **What:** Anchorhold's broad ruin isle from the west: the ferry's red-and-white balloon over the landing stage in front, the ruined arch and gardens beyond, the road isles around.
- **Where:** Lens west of Anchorhold (30, 250, 46).
- **Why:** The middle of the zone and a ferry stop; the Rootvault is in its keel (src/world/zoneDeep.ts, src/world/zoneExtras.ts).

## Heart of the Keel

![Heart of the Keel](rootvault-heart.jpg)

(landscape 874x402)

- **What:** Heart of the Keel: the rune-ringed floor of the bottom gallery, cyan circles inlaid in the stone, pale pillars and the island's great roots slanting overhead, a lantern on the right.
- **Where:** Lens at (12, 142, 30) inside the Rootvault's bottom gallery, y 136.
- **Why:** The dungeon is the keel of Anchorhold itself: roots and stone instead of sky (src/world/zoneDeep.ts).

## Fisher's Cove in the Underglow

![Fisher's Cove in the Underglow](fishers-cove.jpg)

(landscape 874x402)

- **What:** Fisher's Cove under the road isles: Nan's blue-roofed hut and shrine on a mushroom isle, the fisher's lift updraft rising on the right, keels and wind lanes overhead.
- **Where:** Lens south-west of Fisher's Cove (-118, 122, 66).
- **Why:** The Underglow: the shaded world under the road isles, still warm, never black (ZONE-DESCRIPTION.md, Look).

## The Great Updraft

![The Great Updraft](great-updraft.jpg)

(landscape 874x402)

- **What:** The Great Updraft rising between the rock keels of the islands above the Sunken Belfry, a blue sky showing through the gaps. Weak: the near rocks fill half the frame.
- **Where:** Lens at (40, 110, 170) looking up at (106, 220, 106); main quest at "Riding Old Mossback".
- **Why:** The longest updraft, 270 m from the Underglow to Old Mossback's path (GREAT_UPDRAFT in src/world/layout.ts).

## Under the islands, over the cloud sea

![Under the islands, over the cloud sea](cloud-sea.jpg)

(landscape 874x402)

- **What:** Looking up from just over the cloud sea: the rock undersides of the Underglow isles and swarms of loose rocks against a blue sky, wind ribbons threading through.
- **Where:** Lens at (-210, 30, -20) looking up toward Fisher's Cove.
- **Why:** The bottom of the cube, where every fall ends unless the board catches you (ZONE-DESCRIPTION.md, "Falling is the danger").

## Old Mossback in flight

![Old Mossback in flight](old-mossback.jpg)

(landscape 874x402)

- **What:** Old Mossback in flight: a vast pale-green sky whale with a meadow isle and its trees on his back, a small isle slung under his belly, islands drifting round him. A near island's grass is in the bottom-left corner.
- **Where:** On his loop round the middle of the cube (leviathanPath in src/world/layout.ts); the lens rides 80 m off his flank.
- **Why:** "Something huge swims through the sky with an island on its back" (ZONE-DESCRIPTION.md; src/world/zoneMovers.ts).

## Heights Dock

![Heights Dock](heights-dock.jpg)

(landscape 874x402)

- **What:** Heights Dock from the sky: a purple-roofed cottage, bunting, lamp posts and a wooden landing on a meadow isle, wind rivers curling round it and the cloud sea far below.
- **Where:** Lens south-west of Heights Dock (185, 356, 110).
- **Why:** The doorway to the Gale Heights, where Mossback rests (src/world/zoneHigh.ts).

## The Shrine of Echoes

![The Shrine of Echoes](shrine-of-echoes.jpg)

(landscape 874x402)

- **What:** The Shrine of Echoes: a ring of pale pillars on a stepped dais, red banners, pink and orange trees, wind streaming past.
- **Where:** Lens south-west of the shrine (-70, 418, 96).
- **Why:** Wind shrines are respawn points and fast-travel ends (the 'shrine' way kind in src/world/ways.ts; mq08).

## Galespine

![Galespine](galespine.jpg)

(landscape 874x402)

- **What:** Galespine: a crag isle crowned with tall dark spires, wind ribbons wrapping round it, the low sun behind.
- **Where:** Lens west of Galespine (206, 420, -200).
- **Why:** Wilder the higher you climb (ZONE-DESCRIPTION.md): the Heights turn to crag and spire.

## The Cinder Gull under sail

![The Cinder Gull under sail](cinder-gull.jpg)

(landscape 874x402)

- **What:** The Cinder Gull under sail: a long dark pirate hull with gun ports and lanterns, three masts with red batwing sails, gangways on her flanks, the sun behind her.
- **Where:** Circling the Storm Crown (gullPath in src/world/layout.ts); main quest at "The Cinder Gull".
- **Why:** The flying dungeon you board from the rigging down to the hold (ZONE-DESCRIPTION.md; src/world/zoneCrown.ts).

## The Storm Crown

![The Storm Crown](storm-crown.jpg)

(landscape 874x402)

- **What:** The Storm Crown: the round arena with its cyan rune rings, chime pylons with glowing tops, the Windheart's golden frame in front, beams of light rising, the Cinder Gull's red sails behind.
- **Where:** Lens south-west of the Storm Crown (0, 462, -10); main quest at "The Storm Crown".
- **Why:** The epic final boss fight happens here, against Captain Vane Harrow and the chained wind Zephra (mq10; src/game/combat/bosses.ts).

## Down from the top of the cube

![Down from the top of the cube](down-from-the-crown.jpg)

(landscape 874x402)

- **What:** From the top of the cube: a ruined isle of the Heights below, and the road isles far below it in a band, wind ribbons crossing between.
- **Where:** Lens at (-14, 476, 20) on the Storm Crown's rim, looking down to the south-west.
- **Why:** Altitude is the zone's variety: the same golden light, but the whole Reach under you.

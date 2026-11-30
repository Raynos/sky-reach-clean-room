# Features

The ways to get around and the things that happen: the hoverboard, wind rivers, updrafts, gust vents, bridges, the skiff, the ferry, Old Mossback, the Cinder Gull, wind shrines, collectibles and the happenings. Movement is the zone's heart (ZONE-DESCRIPTION.md, Movement).

Re-shoot: `node tools/media/shoot.mjs features/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The hoverboard in a wind river](#the-hoverboard-in-a-wind-river)
- [Boarding a glow bridge](#boarding-a-glow-bridge)
- [Crossing a rope bridge on foot](#crossing-a-rope-bridge-on-foot)
- [A gust vent launches the hero](#a-gust-vent-launches-the-hero)
- [Riding the Windfall updraft](#riding-the-windfall-updraft)
- [Riding the Great Updraft](#riding-the-great-updraft)
- [Diving, then catching the board](#diving-then-catching-the-board)
- [Flying the windskiff](#flying-the-windskiff)
- [Aboard the Kitewick ferry](#aboard-the-kitewick-ferry)
- [Riding Old Mossback](#riding-old-mossback)
- [On the Cinder Gull's deck](#on-the-cinder-gulls-deck)
- [Attuning a wind shrine](#attuning-a-wind-shrine)
- [A wind chime to find](#a-wind-chime-to-find)
- [A treasure cache](#a-treasure-cache)
- [A vista point](#a-vista-point)
- [A level gained](#a-level-gained)
- [The merchant balloon happening](#the-merchant-balloon-happening)
- [The starfall happening](#the-starfall-happening)
- [The kite raid happening](#the-kite-raid-happening)
- [Old Mossback sings](#old-mossback-sings)
- [The Gale Ring wind rivers](#the-gale-ring-wind-rivers)
- [The Gale Road to the Storm Crown](#the-gale-road-to-the-storm-crown)
- [Down the Rootvault's vents](#down-the-rootvaults-vents)

## The hoverboard in a wind river

![The hoverboard in a wind river, portrait 402x874](hoverboard-p.jpg) ![The hoverboard in a wind river, landscape 874x402](hoverboard-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** The hero on her hoverboard carving along the Kite Run, the wind river's pale ribbons and a dotted trail under her, Goatfell and the road isles beyond; the board's dash button shows its charge.
- **Where:** The Kite Run, 30% along it from Kitewick Sky Dock toward the Windfall.
- **Why:** "Rivers of wind ... carry you along when you ride into them on your board" (ZONE-DESCRIPTION.md, Movement; z.river in src/world/zoneRoad.ts).

## Boarding a glow bridge

![Boarding a glow bridge](glow-bridge.jpg)

- **What:** The hero on the board riding onto the glow bridge from Kitewick, its cyan ribbon of light curving off the rim toward Lanternwood's orange trees.
- **Where:** The glow bridge Kitewick to Lanternwood, from (-93, 251, 63).
- **Why:** "Glowing bridges carry only the board; on foot you fall straight through them" (ZONE-DESCRIPTION.md; way 'glow:kitewick-lanternwood' in src/world/ways.ts).

## Crossing a rope bridge on foot

![Crossing a rope bridge on foot](rope-bridge.jpg)

- **What:** A rope bridge slung between Westgate and Orchard Steps, the hero small on its planks mid-crossing, the drop to the islands below.
- **Where:** The rope bridge from Westgate (-207, 250, 2) to Orchard Steps (-194, 251, 3).
- **Why:** Rope bridges work on foot (way 'rope:westgate-orchard1' in src/world/ways.ts).

## A gust vent launches the hero

![A gust vent launches the hero](gust-vent.jpg)

- **What:** The gust vent throwing the hero high over Kitewick's rim toward Goatfell, her arms out, the vent's isle below.
- **Where:** The Kitewick to Goatfell vent (vent:kitewick-goatfell), (-124, 254, -21).
- **Why:** "Gust vents launch you up" (ZONE-DESCRIPTION.md, Movement; z.vent in src/world/zoneRoad.ts).

## Riding the Windfall updraft

![Riding the Windfall updraft](updraft.jpg)

- **What:** The hero carried up the Windfall's updraft beside the lookout, wind streaks rising round her, the road isles falling away below.
- **Where:** The Windfall updraft (37, 271, -77).
- **Why:** "Updrafts throw you high" (ZONE-DESCRIPTION.md; windfall_updraft in src/world/zoneRoad.ts).

## Riding the Great Updraft

![Riding the Great Updraft](great-updraft.jpg)

- **What:** The hero on her board inside the Great Updraft, its pale column streaming up past her toward the islands overhead.
- **Where:** Over the Sunken Belfry (104, 200, 108), main quest at "Riding Old Mossback".
- **Why:** The longest updraft, from the Underglow to Old Mossback's path (great_updraft in src/world/zoneDeep.ts).

## Diving, then catching the board

![Diving, then catching the board](dive-and-catch.jpg)

- **What:** The hero caught by her board after a dive, a trail behind her and the road isles rushing below.
- **Where:** Dropped from (-40, 330, -170) over the road isles, the board called mid-fall.
- **Why:** "Falling is the danger ... catch your board in the air" (ZONE-DESCRIPTION.md, Movement; the catch in Player.update, src/player/player.ts).

## Flying the windskiff

![Flying the windskiff, portrait 402x874](windskiff-p.jpg) ![Flying the windskiff, landscape 874x402](windskiff-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** The hero flying the windskiff, a little sail-winged flyer, low over a meadow isle, the skiff's sink and climb buttons on screen.
- **Where:** Skiff 0, from Kitewick's dock (-38, 252, 12), flown north.
- **Why:** A vehicle that flies anywhere under the Heights (skiff in src/world/zoneExtras.ts).

## Aboard the Kitewick ferry

![Aboard the Kitewick ferry](ferry.jpg)

- **What:** Aboard the Kitewick ferry: the hero on its deck between rails, the balloon's red-and-white envelope overhead, the isles slipping past.
- **Where:** The ferry from Kitewick to Eastgate (ferry:kitewick-eastgate), on its deck.
- **Why:** A ride you can just stand on (the ferry in src/world/zoneExtras.ts).

## Riding Old Mossback

![Riding Old Mossback, portrait 402x874](riding-old-mossback-p.jpg) ![Riding Old Mossback, landscape 874x402](riding-old-mossback-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** On Old Mossback's back: the hero on the meadow isle he carries, standing stones, a glowing ring and bunting round her, the sky sliding past.
- **Where:** On Mossback mid-flight, main quest at "Riding Old Mossback".
- **Why:** "Land on it and ride it across the zone" (ZONE-DESCRIPTION.md; src/world/zoneMovers.ts).

## On the Cinder Gull's deck

![On the Cinder Gull's deck, portrait 402x874](boarding-the-gull-p.jpg) ![On the Cinder Gull's deck, landscape 874x402](boarding-the-gull-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** On the Cinder Gull's main deck: planks and rails, the great mast's timbers, the hero aboard in the low sun.
- **Where:** The Gull's main deck, circling the Storm Crown, main quest at "The Cinder Gull".
- **Why:** The flying dungeon (ZONE-DESCRIPTION.md; GULL_SITES in src/world/zoneCrown.ts).

## Attuning a wind shrine

![Attuning a wind shrine](wind-shrine.jpg)

- **What:** Attuning a wind shrine: the hero in its ring of light, the "Lanternwood" place banner and "Wind shrine attuned. You will return here if you fall."
- **Where:** Lanternwood's wind shrine (-85, 246, 136).
- **Why:** Shrines are where the clouds return you, and the fast-travel ends (Director.use, 'shrine' case, in src/game/director/index.ts).

## A wind chime to find

![A wind chime to find](wind-chime.jpg)

- **What:** A wind chime to find: a hanging chime on its post over a glowing ring, the hero beside it on a high isle.
- **Where:** Wind chime 3 (-43, 373, 48), in the Gale Heights.
- **Why:** Thirty chimes for Ora's side quest The Chime-Collector (chimes in src/world/zoneExtras.ts).

## A treasure cache

![A treasure cache](treasure-cache.jpg)

- **What:** A treasure cache, a small golden box on the grass by a spruce, the hero beside it.
- **Where:** Cache 1 (-137, 267, -56) on Goatfell.
- **Why:** Caches hidden round the cube (caches in src/world/zoneExtras.ts).

## A vista point

![A vista point](vista.jpg)

- **What:** A vista point: a brass spyglass on a stand glowing in its ring at the edge of Goatfell, islands floating beyond, the hero beside it.
- **Where:** Vista 3 (-164, 268, -82) on Goatfell.
- **Why:** Vista points for Pim's side quest Eyes on the Horizon (vistas in src/world/zoneExtras.ts).

## A level gained

![A level gained](level-up.jpg)

- **What:** A level gained: "Level 6" in gold across the top with sparkles, and its line "The wind knows your name a little better" in the feed, the hero in Kitewick square.
- **Where:** Kitewick square; experience given with the game's own rpg.dev.addXp.
- **Why:** Levels and their banner (Hud in src/hud/hud.ts).

## The merchant balloon happening

![The merchant balloon happening, portrait 402x874](merchant-balloon-p.jpg) ![The merchant balloon happening, landscape 874x402](merchant-balloon-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** The Merchant Balloon happening: its card in the middle ("A patched, striped balloon drifts in on the evening wind"), the timer card top right, the balloon over Kitewick's dock.
- **Where:** Kitewick, near the sky dock; started with director.startHappening.
- **Why:** Happenings are the zone's events (HAPPENINGS in src/game/data/quests.ts; Director.startHappening).

## The starfall happening

![The starfall happening, portrait 402x874](starfall-p.jpg) ![The starfall happening, landscape 874x402](starfall-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** The Starfall happening: its card ("Windglass is falling like shooting stars"), the timer with bronze, silver and gold, streaks of falling windglass over Kitewick.
- **Where:** Kitewick square.
- **Why:** A happening (starfall in src/game/data/quests.ts; Starfall in src/game/director).

## The kite raid happening

![The kite raid happening, portrait 402x874](kite-raid-p.jpg) ![The kite raid happening, landscape 874x402](kite-raid-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** The Kite Raid happening: the timer card counting raiders down (0 of 12), the happening card fading over Kitewick; in landscape two Kite Raiders come in over the stalls on the left.
- **Where:** Kitewick square; the raid spawns are the game's own (spawner.startRaid).
- **Why:** A happening (kite_raid in src/game/data/quests.ts).

## Old Mossback sings

![Old Mossback sings, portrait 402x874](mossback-sings-p.jpg) ![Old Mossback sings, landscape 874x402](mossback-sings-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** The Mossback Sings happening: its card ("Old Mossback is singing ... Land on his back before it ends") and timer over Kitewick.
- **Where:** Kitewick, main quest at "Riding Old Mossback".
- **Why:** A happening (mossback_song in src/game/data/quests.ts).

## The Gale Ring wind rivers

![The Gale Ring wind rivers](gale-ring.jpg)

- **What:** Riding the Gale Ring high in the Gale Heights: the hero on the board in a wind river curving between high isles, the cloud sea far below.
- **Where:** Gale Ring leg 1, Heights Dock to the Shrine of Embers.
- **Why:** The wind rivers that join the three shrines (HEIGHT_LEGS in src/world/layout.ts).

## The Gale Road to the Storm Crown

![The Gale Road to the Storm Crown, portrait 402x874](gale-road-p.jpg) ![The Gale Road to the Storm Crown, landscape 874x402](gale-road-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** The Gale Road: the hero on the board in the great wind river climbing through the Stormwall to the Storm Crown, ribbons of wind all round.
- **Where:** The Gale Road, halfway along, main quest at "The Storm Crown".
- **Why:** The last road up, opened by the main quest (gale_road in src/world/zoneCrown.ts).

## Down the Rootvault's vents

![Down the Rootvault's vents](rootvault-vent.jpg)

- **What:** Dropping into the Rootvault: the hero falling onto the first gallery's rune-ringed floor, the roots of Anchorhold's keel round her.
- **Where:** Through the Rootvault door (30, 250, 67) into the first gallery.
- **Why:** The keel dungeon you fall into, gallery by gallery (src/world/zoneDeep.ts).

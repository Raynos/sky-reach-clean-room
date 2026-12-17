# Features

The ways to get around and the things that happen: the board, wind rivers, updrafts, gust vents, bridges, the skiff, the ferry, Old Mossback, the Cinder Gull, Kitewick casting off, wind shrines, collectibles and the happenings. In V2 flying is given away in the opening minute and the same move later flies the whole town (docs/V2-FULL-REMAKE-PLAN.md, The verb that connects the zone).

Re-shoot: `node tools/media/shoot.mjs features/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The board in a wind river](#the-board-in-a-wind-river)
- [Boarding a glow bridge](#boarding-a-glow-bridge)
- [Crossing a rope bridge on foot](#crossing-a-rope-bridge-on-foot)
- [A gust vent launches the hero](#a-gust-vent-launches-the-hero)
- [Riding the Windfall updraft](#riding-the-windfall-updraft)
- [Riding the Great Updraft](#riding-the-great-updraft)
- [Diving, then catching the board](#diving-then-catching-the-board)
- [Flying the windskiff](#flying-the-windskiff)
- [Aboard a ferry](#aboard-a-ferry)
- [Riding Old Mossback](#riding-old-mossback)
- [On the Cinder Gull's deck](#on-the-cinder-gulls-deck)
- [Kitewick casts off](#kitewick-casts-off)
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

## The board in a wind river

<a href="hoverboard-p.jpg"><img src="hoverboard-p.jpg" height="180" alt="The board in a wind river, portrait 402x874"></a> <a href="hoverboard-l.jpg"><img src="hoverboard-l.jpg" height="180" alt="The board in a wind river, landscape 874x402"></a> <a href="hoverboard-d.jpg"><img src="hoverboard-d.jpg" height="180" alt="The board in a wind river, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero on her board carving along the Kite Run, the wind river's pale ribbons and a dotted trail under her, Goatfell and the road isles beyond; the board's dash button shows its charge.
- **Where:** The Kite Run, 30% along it from Kitewick toward the Windfall.
- **Why:** V2 gives away flying in the opening minute: own a board, then learn what a great rider can do (docs/V2-FULL-REMAKE-PLAN.md, The big decisions; kite_run in src/world/zoneRoad.ts).

## Boarding a glow bridge

<a href="glow-bridge-p.jpg"><img src="glow-bridge-p.jpg" height="180" alt="Boarding a glow bridge, portrait 402x874"></a> <a href="glow-bridge-l.jpg"><img src="glow-bridge-l.jpg" height="180" alt="Boarding a glow bridge, landscape 874x402"></a> <a href="glow-bridge-d.jpg"><img src="glow-bridge-d.jpg" height="180" alt="Boarding a glow bridge, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero on the board riding onto the glow bridge from Kitewick, its cyan ribbon of light curving off the rim toward Lanternwood's orange trees.
- **Where:** The glow bridge Kitewick to Lanternwood, from (-93, 251, 63).
- **Why:** "Glowing bridges carry only the board; on foot you fall straight through them" (ZONE-DESCRIPTION.md; way 'glow:kitewick-lanternwood' in src/world/ways.ts).

## Crossing a rope bridge on foot

<a href="rope-bridge-p.jpg"><img src="rope-bridge-p.jpg" height="180" alt="Crossing a rope bridge on foot, portrait 402x874"></a> <a href="rope-bridge-l.jpg"><img src="rope-bridge-l.jpg" height="180" alt="Crossing a rope bridge on foot, landscape 874x402"></a> <a href="rope-bridge-d.jpg"><img src="rope-bridge-d.jpg" height="180" alt="Crossing a rope bridge on foot, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A rope bridge slung between Westgate and the Orchard Steps, the hero small on its planks mid-crossing, the drop to the islands below.
- **Where:** The rope bridge from Westgate (-207, 250, 2) to Orchard Steps (-194, 251, 3).
- **Why:** Rope bridges work on foot: the walking way to Kitewick in mq01 (way kind 'rope' in src/world/ways.ts).

## A gust vent launches the hero

<a href="gust-vent-p.jpg"><img src="gust-vent-p.jpg" height="180" alt="A gust vent launches the hero, portrait 402x874"></a> <a href="gust-vent-l.jpg"><img src="gust-vent-l.jpg" height="180" alt="A gust vent launches the hero, landscape 874x402"></a> <a href="gust-vent-d.jpg"><img src="gust-vent-d.jpg" height="180" alt="A gust vent launches the hero, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The gust vent throwing the hero up off Kitewick's north rim toward Goatfell, arms out over the cherry trees, the town's tower and timber houses below her.
- **Where:** The Kitewick to Goatfell vent (vent:kitewick-goatfell), (-124, 254, -21).
- **Why:** "Gust vents launch you up" (ZONE-DESCRIPTION.md, Movement; z.vent in src/world/zoneRoad.ts).

## Riding the Windfall updraft

<a href="updraft-p.jpg"><img src="updraft-p.jpg" height="180" alt="Riding the Windfall updraft, portrait 402x874"></a> <a href="updraft-l.jpg"><img src="updraft-l.jpg" height="180" alt="Riding the Windfall updraft, landscape 874x402"></a> <a href="updraft-d.jpg"><img src="updraft-d.jpg" height="180" alt="Riding the Windfall updraft, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero carried up the Windfall's updraft, Old Mossback swimming past close behind her with his isle on his back, the Windfall below.
- **Where:** The Windfall updraft (37, 271, -77).
- **Why:** "Updrafts throw you high" (ZONE-DESCRIPTION.md; windfall_updraft in src/world/zoneRoad.ts).

## Riding the Great Updraft

<a href="great-updraft-p.jpg"><img src="great-updraft-p.jpg" height="180" alt="Riding the Great Updraft, portrait 402x874"></a> <a href="great-updraft-l.jpg"><img src="great-updraft-l.jpg" height="180" alt="Riding the Great Updraft, landscape 874x402"></a> <a href="great-updraft-d.jpg"><img src="great-updraft-d.jpg" height="180" alt="Riding the Great Updraft, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero on her board inside the Great Updraft, its pale column streaming up past her toward the islands overhead.
- **Where:** Over the Sunken Belfry (104, 200, 108), main quest at "Riding Old Mossback".
- **Why:** The longest updraft, raised when the last Belfry bell is struck in mq06 (great_updraft in src/world/zoneDeep.ts).

## Diving, then catching the board

<a href="dive-and-catch-p.jpg"><img src="dive-and-catch-p.jpg" height="180" alt="Diving, then catching the board, portrait 402x874"></a> <a href="dive-and-catch-l.jpg"><img src="dive-and-catch-l.jpg" height="180" alt="Diving, then catching the board, landscape 874x402"></a> <a href="dive-and-catch-d.jpg"><img src="dive-and-catch-d.jpg" height="180" alt="Diving, then catching the board, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero caught by her board after a dive, a trail behind her and the road isles rushing below.
- **Where:** Dropped from (-40, 330, -170) over the road isles, the board called mid-fall.
- **Why:** "Falling is the danger ... catch your board in the air" (ZONE-DESCRIPTION.md, Movement; the catch in src/player/player.ts).

## Flying the windskiff

<a href="windskiff-p.jpg"><img src="windskiff-p.jpg" height="180" alt="Flying the windskiff, portrait 402x874"></a> <a href="windskiff-l.jpg"><img src="windskiff-l.jpg" height="180" alt="Flying the windskiff, landscape 874x402"></a> <a href="windskiff-d.jpg"><img src="windskiff-d.jpg" height="180" alt="Flying the windskiff, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The windskiff, first person: the hero at the skiff's helm flying low over a meadow isle, its sink and climb buttons on screen.
- **Where:** Skiff 0, flown north from Kitewick's wharf (-38, 252, 12).
- **Why:** A vehicle that flies anywhere under the Heights; V2 keeps a skiff as a way back to the town wherever it is (docs/V2-FULL-REMAKE-PLAN.md, No forced tour; src/world/zoneExtras.ts).

## Aboard a ferry

<a href="ferry-p.jpg"><img src="ferry-p.jpg" height="180" alt="Aboard a ferry, portrait 402x874"></a> <a href="ferry-l.jpg"><img src="ferry-l.jpg" height="180" alt="Aboard a ferry, landscape 874x402"></a> <a href="ferry-d.jpg"><img src="ferry-d.jpg" height="180" alt="Aboard a ferry, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Aboard a ferry in flight: the hero on its plank deck between rails with diamond-painted boards, the balloon's envelope and its ropes overhead, bunting, and islands slipping past in the haze.
- **Where:** The Anchorhold ferry once it has cast off from the landing (ferry_deck), mid-crossing.
- **Why:** A ride you can just stand on; Corwin's ferry is the way round if you miss the leap to the Gull (docs/V2-FULL-REMAKE-PLAN.md, Broadside; src/world/zoneExtras.ts).

## Riding Old Mossback

<a href="riding-old-mossback-p.jpg"><img src="riding-old-mossback-p.jpg" height="180" alt="Riding Old Mossback, portrait 402x874"></a> <a href="riding-old-mossback-l.jpg"><img src="riding-old-mossback-l.jpg" height="180" alt="Riding Old Mossback, landscape 874x402"></a> <a href="riding-old-mossback-d.jpg"><img src="riding-old-mossback-d.jpg" height="180" alt="Riding Old Mossback, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** On Old Mossback's back: the hero on the meadow isle he carries, the shrine and Suli the kite-mother, bunting round her, the sky sliding past.
- **Where:** On Mossback mid-flight, main quest at "Riding Old Mossback".
- **Why:** "Catch his slipstream, skim the fin and land on the shrine island" (mq07 in docs/V2-FULL-REMAKE-PLAN.md; src/world/zoneMovers.ts).

## On the Cinder Gull's deck

<a href="boarding-the-gull-p.jpg"><img src="boarding-the-gull-p.jpg" height="180" alt="On the Cinder Gull's deck, portrait 402x874"></a> <a href="boarding-the-gull-l.jpg"><img src="boarding-the-gull-l.jpg" height="180" alt="On the Cinder Gull's deck, landscape 874x402"></a> <a href="boarding-the-gull-d.jpg"><img src="boarding-the-gull-d.jpg" height="180" alt="On the Cinder Gull's deck, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** On the Cinder Gull's main deck: planks and rails, the great mast's timbers, the hero aboard in the low sun.
- **Where:** The Gull's main deck, circling the Storm Crown, main quest at "The Cinder Gull".
- **Why:** The flying dungeon, boarded from the rigging down (ZONE-DESCRIPTION.md; GULL_SITES in src/world/zoneCrown.ts).

## Kitewick casts off

<a href="casting-off-p.jpg"><img src="casting-off-p.jpg" height="180" alt="Kitewick casts off, portrait 402x874"></a> <a href="casting-off-l.jpg"><img src="casting-off-l.jpg" height="180" alt="Kitewick casts off, landscape 874x402"></a> <a href="casting-off-d.jpg"><img src="casting-off-d.jpg" height="180" alt="Kitewick casts off, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Kitewick casting off: the town's great red and gold kite open over its roofs as the timber town lifts off its stone island into the wind lanes, the Heights' isles above; the tracker reads "Lead Kitewick from its cradle to the Heights berth" and Tam's line "Follow the gold thread to the pier" is on screen.
- **Where:** Kitewick (-110, 258, 20), main quest at "Cast off" (mq08); the launch is the game's own (zone.kitewick.launch and takeLine), the lens fixed south-east of the town.
- **Why:** "Every roof in the village opens. The long market awnings turn out to be one folded sail" (docs/V2-FULL-REMAKE-PLAN.md, The launch of Kitewick; src/world/kitewickJourney.ts).

## Attuning a wind shrine

<a href="wind-shrine-p.jpg"><img src="wind-shrine-p.jpg" height="180" alt="Attuning a wind shrine, portrait 402x874"></a> <a href="wind-shrine-l.jpg"><img src="wind-shrine-l.jpg" height="180" alt="Attuning a wind shrine, landscape 874x402"></a> <a href="wind-shrine-d.jpg"><img src="wind-shrine-d.jpg" height="180" alt="Attuning a wind shrine, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Attuning a wind shrine: the hero in its ring of light, the "Lanternwood" place banner and "Wind shrine attuned. You will return here if you fall."
- **Where:** Lanternwood's wind shrine (-85, 246, 136).
- **Why:** Shrines are where the clouds return you, and the fast-travel ends (Director.use in src/game/director/index.ts).

## A wind chime to find

<a href="wind-chime-p.jpg"><img src="wind-chime-p.jpg" height="180" alt="A wind chime to find, portrait 402x874"></a> <a href="wind-chime-l.jpg"><img src="wind-chime-l.jpg" height="180" alt="A wind chime to find, landscape 874x402"></a> <a href="wind-chime-d.jpg"><img src="wind-chime-d.jpg" height="180" alt="A wind chime to find, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A wind chime to find: a hanging chime on its post over a glowing ring, the hero beside it on a high isle.
- **Where:** Wind chime 3 (-43, 373, 48), in the Gale Heights.
- **Why:** Thirty chimes for Ora's side quest The Chime-Collector (chimes in src/world/zoneExtras.ts).

## A treasure cache

<a href="treasure-cache-p.jpg"><img src="treasure-cache-p.jpg" height="180" alt="A treasure cache, portrait 402x874"></a> <a href="treasure-cache-l.jpg"><img src="treasure-cache-l.jpg" height="180" alt="A treasure cache, landscape 874x402"></a> <a href="treasure-cache-d.jpg"><img src="treasure-cache-d.jpg" height="180" alt="A treasure cache, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A treasure cache, a small golden box on the grass by a spruce, the hero beside it.
- **Where:** Cache 1 (-137, 267, -56) on Goatfell.
- **Why:** Caches hidden round the cube (caches in src/world/zoneExtras.ts).

## A vista point

<a href="vista-p.jpg"><img src="vista-p.jpg" height="180" alt="A vista point, portrait 402x874"></a> <a href="vista-l.jpg"><img src="vista-l.jpg" height="180" alt="A vista point, landscape 874x402"></a> <a href="vista-d.jpg"><img src="vista-d.jpg" height="180" alt="A vista point, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A vista point: a brass spyglass on a stand glowing in its ring at the edge of Goatfell, islands floating beyond, the hero beside it.
- **Where:** Vista 3 (-164, 268, -82) on Goatfell.
- **Why:** Vista points for Pim's side quest Eyes on the Horizon (vistas in src/world/zoneExtras.ts).

## A level gained

<a href="level-up-p.jpg"><img src="level-up-p.jpg" height="180" alt="A level gained, portrait 402x874"></a> <a href="level-up-l.jpg"><img src="level-up-l.jpg" height="180" alt="A level gained, landscape 874x402"></a> <a href="level-up-d.jpg"><img src="level-up-d.jpg" height="180" alt="A level gained, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A level gained: "Level 6" in gold across the middle of the frame, the hero among townsfolk in Kitewick's market, Tam's sign, the Post and Fennick Fans behind.
- **Where:** Kitewick square (-104, 258, 24); experience given with the game's own rpg.dev.addXp.
- **Why:** Levels and their banner (Hud in src/hud/hud.ts).

## The merchant balloon happening

<a href="merchant-balloon-p.jpg"><img src="merchant-balloon-p.jpg" height="180" alt="The merchant balloon happening, portrait 402x874"></a> <a href="merchant-balloon-l.jpg"><img src="merchant-balloon-l.jpg" height="180" alt="The merchant balloon happening, landscape 874x402"></a> <a href="merchant-balloon-d.jpg"><img src="merchant-balloon-d.jpg" height="180" alt="The merchant balloon happening, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Merchant Balloon happening: Bartleby's striped balloon and its basket coming down over Kitewick's wharf among the hanging rocks; desktop shows the happening's timer under the tracker.
- **Where:** A lens over Kitewick's stone wharf (-62, 262, 18) on the balloon; started with director.startHappening.
- **Why:** Happenings are the zone's events (HAPPENINGS in src/game/data/quests.ts; src/game/director/merchantVoyage.ts).

## The starfall happening

<a href="starfall-p.jpg"><img src="starfall-p.jpg" height="180" alt="The starfall happening, portrait 402x874"></a> <a href="starfall-l.jpg"><img src="starfall-l.jpg" height="180" alt="The starfall happening, landscape 874x402"></a> <a href="starfall-d.jpg"><img src="starfall-d.jpg" height="180" alt="The starfall happening, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Starfall happening: streaks of falling windglass across the sky over Kitewick's east stairs, the hero by the KITEWICK sign; landscape and desktop carry its timer. A wind-shrine note sits at the left.
- **Where:** Kitewick's east stairs (-72, 258, 22).
- **Why:** A happening (starfall in src/game/data/quests.ts): "Windglass is falling like shooting stars".

## The kite raid happening

<a href="kite-raid-p.jpg"><img src="kite-raid-p.jpg" height="180" alt="The kite raid happening, portrait 402x874"></a> <a href="kite-raid-l.jpg"><img src="kite-raid-l.jpg" height="180" alt="The kite raid happening, landscape 874x402"></a> <a href="kite-raid-d.jpg"><img src="kite-raid-d.jpg" height="180" alt="The kite raid happening, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Kite Raid happening: Kite Raiders on their red kites swooping over the Anchorhold ferry at its Kitewick pier, their plates over them, the hero on the ferry's deck under the balloon's ropes and bunting.
- **Where:** The ferry pier east of Kitewick (-30, 253, 20), the hero aboard; the raid and its raiders are the game's own (director.startHappening).
- **Why:** V2's raid comes for the ferry: "Red kites are bearing down on the Anchorhold ferry. Guard the crew and keep the sailcloth aboard" (kite_raid in HAPPENINGS, src/game/data/quests.ts).

## Old Mossback sings

<a href="mossback-sings-p.jpg"><img src="mossback-sings-p.jpg" height="180" alt="Old Mossback sings, portrait 402x874"></a> <a href="mossback-sings-l.jpg"><img src="mossback-sings-l.jpg" height="180" alt="Old Mossback sings, landscape 874x402"></a> <a href="mossback-sings-d.jpg"><img src="mossback-sings-d.jpg" height="180" alt="Old Mossback sings, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Mossback Sings happening: Old Mossback, the spotted sky whale, swimming past beyond Kitewick's east gate with his isle on his back; desktop carries its timer. Weak: the KITEWICK sign and a roof crowd the frame's edges, and a wind-shrine note sits at the left.
- **Where:** Kitewick's east stairs (-72, 258, 22), main quest at "Riding Old Mossback"; the lens over the hero's shoulder held on him.
- **Why:** A happening (mossback_song in src/game/data/quests.ts).

## The Gale Ring wind rivers

<a href="gale-ring-p.jpg"><img src="gale-ring-p.jpg" height="180" alt="The Gale Ring wind rivers, portrait 402x874"></a> <a href="gale-ring-l.jpg"><img src="gale-ring-l.jpg" height="180" alt="The Gale Ring wind rivers, landscape 874x402"></a> <a href="gale-ring-d.jpg"><img src="gale-ring-d.jpg" height="180" alt="The Gale Ring wind rivers, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Riding the Gale Ring high in the Gale Heights: the hero on the board in a wind river curving between high isles, the cloud sea far below.
- **Where:** Gale Ring leg 1, Heights Dock to the Shrine of Embers.
- **Why:** The wind rivers that join the three shrines (HEIGHT_LEGS in src/world/layout.ts).

## The Gale Road to the Storm Crown

<a href="gale-road-p.jpg"><img src="gale-road-p.jpg" height="180" alt="The Gale Road to the Storm Crown, portrait 402x874"></a> <a href="gale-road-l.jpg"><img src="gale-road-l.jpg" height="180" alt="The Gale Road to the Storm Crown, landscape 874x402"></a> <a href="gale-road-d.jpg"><img src="gale-road-d.jpg" height="180" alt="The Gale Road to the Storm Crown, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Gale Road: the hero on the board in the great wind river climbing through the Stormwall to the Storm Crown, the Cinder Gull close by, ribbons of wind all round.
- **Where:** The Gale Road, halfway along, main quest at "The Storm Crown".
- **Why:** The last road up, joined when the Gull's hold exhales (mq09, mq10; gale_road in src/world/zoneCrown.ts).

## Down the Rootvault's vents

<a href="rootvault-vent-p.jpg"><img src="rootvault-vent-p.jpg" height="180" alt="Down the Rootvault's vents, portrait 402x874"></a> <a href="rootvault-vent-l.jpg"><img src="rootvault-vent-l.jpg" height="180" alt="Down the Rootvault's vents, landscape 874x402"></a> <a href="rootvault-vent-d.jpg"><img src="rootvault-vent-d.jpg" height="180" alt="Down the Rootvault's vents, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Dropping into the Rootvault: the hero falling onto the first gallery's rune-ringed floor, the roots of Anchorhold's keel round her.
- **Where:** Through the Rootvault door (30, 250, 67) into the first gallery.
- **Why:** The keel dungeon you fall into, gallery by gallery (src/world/zoneDeep.ts).

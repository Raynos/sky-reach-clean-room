# Combat

Every enemy family where it lives, the elites and the bosses, and each weapon class in use, from the ram on the Westgate shoulder to Captain Vane Harrow on the Storm Crown. Foes are placed with the game's own spawner (combat.spawnOne) at their home ground, or are the game's own quest spawns where the caption says so; the hero cannot die during a shot (god mode in tools/media/adapter.js).

Re-shoot: `node tools/media/shoot.mjs combat/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The ram on the shoulder](#the-ram-on-the-shoulder)
- [Cragrams on Goatfell](#cragrams-on-goatfell)
- [Zephyrlings in the orchards](#zephyrlings-in-the-orchards)
- [Kite raiders over the Windfall](#kite-raiders-over-the-windfall)
- [The Gull's crew on her main deck](#the-gulls-crew-on-her-main-deck)
- [A Gull Brute](#a-gull-brute)
- [Driftrays over Highmeadow](#driftrays-over-highmeadow)
- [Gloomwings at the Sunken Belfry](#gloomwings-at-the-sunken-belfry)
- [Rootlings on the Mushroom Terraces](#rootlings-on-the-mushroom-terraces)
- [A Keel Sentinel in the Rootvault](#a-keel-sentinel-in-the-rootvault)
- [Stormcrows at Crow's Perch](#stormcrows-at-crows-perch)
- [Old Butterhorn](#old-butterhorn)
- [Whistling Meg](#whistling-meg)
- [Red Jory](#red-jory)
- [The Tollkeeper](#the-tollkeeper)
- [Mother Gloom](#mother-gloom)
- [Sunscale](#sunscale)
- [Gunnery Sergeant Pell](#gunnery-sergeant-pell)
- [Skyrender](#skyrender)
- [Emberjaw](#emberjaw)
- [Galecaller](#galecaller)
- [The Echoing Warden](#the-echoing-warden)
- [The Keelwarden](#the-keelwarden)
- [Bosun Grask Ironlung](#bosun-grask-ironlung)
- [Captain Vane Harrow](#captain-vane-harrow)
- [Zephra, the Chained Gale](#zephra-the-chained-gale)
- [The gust: the fan's skill](#the-gust-the-fans-skill)
- [A glaive's whirl](#a-glaives-whirl)
- [A maul's slam](#a-mauls-slam)
- [A crossbow bolt](#a-crossbow-bolt)
- [The hawk launcher](#the-hawk-launcher)
- [A flintlock shot](#a-flintlock-shot)

## The ram on the shoulder

<a href="the-ram-p.jpg"><img src="the-ram-p.jpg" height="180" alt="The ram on the shoulder, portrait 402x874"></a> <a href="the-ram-l.jpg"><img src="the-ram-l.jpg" height="180" alt="The ram on the shoulder, landscape 874x402"></a> <a href="the-ram-d.jpg"><img src="the-ram-d.jpg" height="180" alt="The ram on the shoulder, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The ram on the shoulder: a road ram, a Cragram, charging the hero at the head of the rope bridge to Kitewick, a red and gold kite on its line beside them, Kitewick's sign and stairs behind.
- **Where:** The Westgate shoulder (-153, 252, 9), a new game at "A ram on the shoulder".
- **Why:** V2's first fight: "Turn a road ram with your fan or defeat it" (mq01; westgate_duel in src/game/data/spawns.ts).

## Cragrams on Goatfell

<a href="cragrams-p.jpg"><img src="cragrams-p.jpg" height="180" alt="Cragrams on Goatfell, portrait 402x874"></a> <a href="cragrams-l.jpg"><img src="cragrams-l.jpg" height="180" alt="Cragrams on Goatfell, landscape 874x402"></a> <a href="cragrams-d.jpg"><img src="cragrams-d.jpg" height="180" alt="Cragrams on Goatfell, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero swinging her fan at a herd of Cragrams, the stocky horned sky goats, name plates and levels over them, a swing arc in the air.
- **Where:** Goatfell Meadows (-166, 265, -80).
- **Why:** The first foes of the zone: the goat family (src/game/data/enemies.ts), hunted for the windglass in "A Board of Your Own" (mq02).

## Zephyrlings in the orchards

<a href="zephyrlings-p.jpg"><img src="zephyrlings-p.jpg" height="180" alt="Zephyrlings in the orchards, portrait 402x874"></a> <a href="zephyrlings-l.jpg"><img src="zephyrlings-l.jpg" height="180" alt="Zephyrlings in the orchards, landscape 874x402"></a> <a href="zephyrlings-d.jpg"><img src="zephyrlings-d.jpg" height="180" alt="Zephyrlings in the orchards, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Zephyrlings, little wind wisps, bobbing round the hero under the orchard trees as she swings.
- **Where:** Orchard Steps (-188, 251, 3).
- **Why:** The wisp family (Zephyrling, rare Gleamling) puffing through the orchards (Cull: Zephyrlings, src/game/data/quests.ts).

## Kite raiders over the Windfall

<a href="kite-raiders-p.jpg"><img src="kite-raiders-p.jpg" height="180" alt="Kite raiders over the Windfall, portrait 402x874"></a> <a href="kite-raiders-l.jpg"><img src="kite-raiders-l.jpg" height="180" alt="Kite raiders over the Windfall, landscape 874x402"></a> <a href="kite-raiders-d.jpg"><img src="kite-raiders-d.jpg" height="180" alt="Kite raiders over the Windfall, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Two Kite Raiders, pirates hanging from red kites, swooping at the hero on the Windfall's slope, a damage number over one.
- **Where:** The Windfall (14, 270, -62).
- **Why:** Raiders peel off the passing ship in mq04: defend the landing or turn their own sail against them ("Raid on the Windfall"; kite_raider in src/game/data/enemies.ts).

## The Gull's crew on her main deck

<a href="gull-crew-p.jpg"><img src="gull-crew-p.jpg" height="180" alt="The Gull's crew on her main deck, portrait 402x874"></a> <a href="gull-crew-l.jpg"><img src="gull-crew-l.jpg" height="180" alt="The Gull's crew on her main deck, landscape 874x402"></a> <a href="gull-crew-d.jpg"><img src="gull-crew-d.jpg" height="180" alt="The Gull's crew on her main deck, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Aboard the Cinder Gull: Gull Deckhands, Gunners and a Brute on the main deck with their plates, the hero turning on them by the mast, cannon on the rail.
- **Where:** The Gull's main deck, main quest at "The main deck"; the crew are the game's own deck spawns.
- **Why:** "Break a deck blockade, silence the gun deck and descend to Grask" (mq09; gull_deck in src/game/data/spawns.ts).

## A Gull Brute

<a href="gull-brute-p.jpg"><img src="gull-brute-p.jpg" height="180" alt="A Gull Brute, portrait 402x874"></a> <a href="gull-brute-l.jpg"><img src="gull-brute-l.jpg" height="180" alt="A Gull Brute, landscape 874x402"></a> <a href="gull-brute-d.jpg"><img src="gull-brute-d.jpg" height="180" alt="A Gull Brute, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Gull Brute, a hulking bald pirate, squaring up to the hero among the tents of Kite Camp, its plate and a damage number over it.
- **Where:** Kite Camp (60, 345, 72), the Gale Heights.
- **Why:** The heavy of the crew (brute, Iron Brute when rare, in src/game/data/enemies.ts).

## Driftrays over Highmeadow

<a href="driftrays-p.jpg"><img src="driftrays-p.jpg" height="180" alt="Driftrays over Highmeadow, portrait 402x874"></a> <a href="driftrays-l.jpg"><img src="driftrays-l.jpg" height="180" alt="Driftrays over Highmeadow, landscape 874x402"></a> <a href="driftrays-d.jpg"><img src="driftrays-d.jpg" height="180" alt="Driftrays over Highmeadow, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Two Driftrays, gliding sky mantas, hovering over Highmeadow by its tower and a red tent, their plates over them, the hero below turning to meet them. Weak: the rays are small in the frame.
- **Where:** Highmeadow (-14, 322, -24), the Gale Heights; spawned unengaged so they hold off long enough to frame.
- **Why:** The skyray family that swoops the ferry lanes (Cull: Driftrays; skyray in src/game/data/enemies.ts).

## Gloomwings at the Sunken Belfry

<a href="gloomwings-p.jpg"><img src="gloomwings-p.jpg" height="180" alt="Gloomwings at the Sunken Belfry, portrait 402x874"></a> <a href="gloomwings-l.jpg"><img src="gloomwings-l.jpg" height="180" alt="Gloomwings at the Sunken Belfry, landscape 874x402"></a> <a href="gloomwings-d.jpg"><img src="gloomwings-d.jpg" height="180" alt="Gloomwings at the Sunken Belfry, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Gloomwings, pink moth-winged creatures, swarming the hero among the Sunken Belfry's ruined pillars.
- **Where:** The Sunken Belfry (100, 96, 100), the Underglow.
- **Why:** The Underglow's moths (gloomwing in src/game/data/enemies.ts); in mq06 you draw the flock past the swinging bells.

## Rootlings on the Mushroom Terraces

<a href="rootlings-p.jpg"><img src="rootlings-p.jpg" height="180" alt="Rootlings on the Mushroom Terraces, portrait 402x874"></a> <a href="rootlings-l.jpg"><img src="rootlings-l.jpg" height="180" alt="Rootlings on the Mushroom Terraces, landscape 874x402"></a> <a href="rootlings-d.jpg"><img src="rootlings-d.jpg" height="180" alt="Rootlings on the Mushroom Terraces, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rootlings, small root creatures, bursting up round the hero among the giant mushrooms.
- **Where:** The Mushroom Terraces (-60, 162, -100), the Underglow.
- **Why:** The rootling family of the deep isles (src/game/data/enemies.ts).

## A Keel Sentinel in the Rootvault

<a href="keel-sentinel-p.jpg"><img src="keel-sentinel-p.jpg" height="180" alt="A Keel Sentinel in the Rootvault, portrait 402x874"></a> <a href="keel-sentinel-l.jpg"><img src="keel-sentinel-l.jpg" height="180" alt="A Keel Sentinel in the Rootvault, landscape 874x402"></a> <a href="keel-sentinel-d.jpg"><img src="keel-sentinel-d.jpg" height="180" alt="A Keel Sentinel in the Rootvault, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Keel Sentinel, a stone guardian with glowing runes, taking the hero's swing on the rune floor of the Rootvault, dust thrown up.
- **Where:** The Rootvault's first gallery (26, 224, 42).
- **Why:** The dungeon's guards (sentinel in src/game/data/enemies.ts; GALLERIES in src/game/data/spawns.ts).

## Stormcrows at Crow's Perch

<a href="stormcrows-p.jpg"><img src="stormcrows-p.jpg" height="180" alt="Stormcrows at Crow's Perch, portrait 402x874"></a> <a href="stormcrows-l.jpg"><img src="stormcrows-l.jpg" height="180" alt="Stormcrows at Crow's Perch, landscape 874x402"></a> <a href="stormcrows-d.jpg"><img src="stormcrows-d.jpg" height="180" alt="Stormcrows at Crow's Perch, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Stormcrows wheeling over Highmeadow's pavilion, name plates over them, the hero below ready to strike.
- **Where:** Highmeadow (-14, 322, -24), the Gale Heights; spawned unengaged so they hold off long enough to frame.
- **Why:** The highest flyers of the Reach (stormcrow, levels 8 to 11, in src/game/data/enemies.ts).

## Old Butterhorn

<a href="old-butterhorn-p.jpg"><img src="old-butterhorn-p.jpg" height="180" alt="Old Butterhorn, portrait 402x874"></a> <a href="old-butterhorn-l.jpg"><img src="old-butterhorn-l.jpg" height="180" alt="Old Butterhorn, landscape 874x402"></a> <a href="old-butterhorn-d.jpg"><img src="old-butterhorn-d.jpg" height="180" alt="Old Butterhorn, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Old Butterhorn, the elite Cragram, a big pale ram with a lavender plate, squaring up to the hero past a standing stone as she swings. Weak: he is small behind the stone, and at the right edge in portrait.
- **Where:** Goatfell Meadows (-166, 265, -80).
- **Why:** An elite with its own bounty (elite_butterhorn in src/game/data/enemies.ts; b_butterhorn in src/game/data/quests.ts).

## Whistling Meg

<a href="whistling-meg-p.jpg"><img src="whistling-meg-p.jpg" height="180" alt="Whistling Meg, portrait 402x874"></a> <a href="whistling-meg-l.jpg"><img src="whistling-meg-l.jpg" height="180" alt="Whistling Meg, landscape 874x402"></a> <a href="whistling-meg-d.jpg"><img src="whistling-meg-d.jpg" height="180" alt="Whistling Meg, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Whistling Meg, the elite wisp, a pale glow off the hero's shoulder in Lanternwood, a dust puff where she struck. Weak: Meg is small and pale against the light.
- **Where:** Lanternwood (-80, 245, 124).
- **Why:** The elite who haunts the lamp forest (elite_meg in src/game/data/enemies.ts; b_meg).

## Red Jory

<a href="red-jory-p.jpg"><img src="red-jory-p.jpg" height="180" alt="Red Jory, portrait 402x874"></a> <a href="red-jory-l.jpg"><img src="red-jory-l.jpg" height="180" alt="Red Jory, landscape 874x402"></a> <a href="red-jory-d.jpg"><img src="red-jory-d.jpg" height="180" alt="Red Jory, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Red Jory on his kite, the smugglers' elite, diving at the hero past a signpost in Smugglers' Hollow.
- **Where:** Smugglers' Hollow (146, 150, -84), the Underglow.
- **Why:** Kite raider elite, "wanted for forty-one counts of rudeness and two of piracy" (b_jory in src/game/data/quests.ts).

## The Tollkeeper

<a href="the-tollkeeper-p.jpg"><img src="the-tollkeeper-p.jpg" height="180" alt="The Tollkeeper, portrait 402x874"></a> <a href="the-tollkeeper-l.jpg"><img src="the-tollkeeper-l.jpg" height="180" alt="The Tollkeeper, landscape 874x402"></a> <a href="the-tollkeeper-d.jpg"><img src="the-tollkeeper-d.jpg" height="180" alt="The Tollkeeper, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Tollkeeper, the elite sentinel, a stone guardian with a lantern head, taking a hit in a Rootvault gallery, damage numbers and sparks.
- **Where:** The Rootvault's second gallery (26, 196, 42).
- **Why:** Elite sentinel (elite_tollkeeper in src/game/data/enemies.ts).

## Mother Gloom

<a href="mother-gloom-p.jpg"><img src="mother-gloom-p.jpg" height="180" alt="Mother Gloom, portrait 402x874"></a> <a href="mother-gloom-l.jpg"><img src="mother-gloom-l.jpg" height="180" alt="Mother Gloom, landscape 874x402"></a> <a href="mother-gloom-d.jpg"><img src="mother-gloom-d.jpg" height="180" alt="Mother Gloom, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Mother Gloom, the great elite Gloomwing, her plate at the left edge of the frame as the hero turns at the Sunken Belfry. Weak: she is mostly out of frame.
- **Where:** The Sunken Belfry (100, 96, 100).
- **Why:** Elite gloomwing (elite_mothergloom in src/game/data/enemies.ts).

## Sunscale

<a href="sunscale-p.jpg"><img src="sunscale-p.jpg" height="180" alt="Sunscale, portrait 402x874"></a> <a href="sunscale-l.jpg"><img src="sunscale-l.jpg" height="180" alt="Sunscale, landscape 874x402"></a> <a href="sunscale-d.jpg"><img src="sunscale-d.jpg" height="180" alt="Sunscale, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Sunscale, the elite Driftray, its wing sweeping over Highmeadow's pavilion past the hero. Weak: only part of the ray is in frame.
- **Where:** Highmeadow (-14, 322, -24).
- **Why:** Elite skyray (elite_sunscale in src/game/data/enemies.ts).

## Gunnery Sergeant Pell

<a href="gunnery-sergeant-pell-p.jpg"><img src="gunnery-sergeant-pell-p.jpg" height="180" alt="Gunnery Sergeant Pell, portrait 402x874"></a> <a href="gunnery-sergeant-pell-l.jpg"><img src="gunnery-sergeant-pell-l.jpg" height="180" alt="Gunnery Sergeant Pell, landscape 874x402"></a> <a href="gunnery-sergeant-pell-d.jpg"><img src="gunnery-sergeant-pell-d.jpg" height="180" alt="Gunnery Sergeant Pell, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Gunnery Sergeant Pell, the elite gunner, among the tents and kites of Kite Camp, the hero turning on him.
- **Where:** Kite Camp (60, 345, 72).
- **Why:** Elite gunner with a bounty (elite_pell in src/game/data/enemies.ts; b_pell).

## Skyrender

<a href="skyrender-p.jpg"><img src="skyrender-p.jpg" height="180" alt="Skyrender, portrait 402x874"></a> <a href="skyrender-l.jpg"><img src="skyrender-l.jpg" height="180" alt="Skyrender, landscape 874x402"></a> <a href="skyrender-d.jpg"><img src="skyrender-d.jpg" height="180" alt="Skyrender, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Skyrender, the elite Stormcrow, over Highmeadow's pavilion with its plate, the hero below.
- **Where:** Highmeadow (-14, 322, -24); spawned unengaged so it holds off long enough to frame.
- **Why:** Elite stormcrow (elite_skyrender in src/game/data/enemies.ts; b_skyrender).

## Emberjaw

<a href="emberjaw-p.jpg"><img src="emberjaw-p.jpg" height="180" alt="Emberjaw, portrait 402x874"></a> <a href="emberjaw-l.jpg"><img src="emberjaw-l.jpg" height="180" alt="Emberjaw, landscape 874x402"></a> <a href="emberjaw-d.jpg"><img src="emberjaw-d.jpg" height="180" alt="Emberjaw, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Emberjaw, the elite brute, a burly pirate rearing up behind the hero at the Shrine of Embers.
- **Where:** Shrine of Embers (80, 372, -80).
- **Why:** Elite brute guarding the ember shrine (elite_ember in src/game/data/enemies.ts).

## Galecaller

<a href="galecaller-p.jpg"><img src="galecaller-p.jpg" height="180" alt="Galecaller, portrait 402x874"></a> <a href="galecaller-l.jpg"><img src="galecaller-l.jpg" height="180" alt="Galecaller, landscape 874x402"></a> <a href="galecaller-d.jpg"><img src="galecaller-d.jpg" height="180" alt="Galecaller, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Galecaller, the elite Stormcrow, hovering by the Shrine of Gales' pillars with its plate, the hero on the path below.
- **Where:** Shrine of Gales (-78, 396, -72); spawned unengaged so it holds off long enough to frame.
- **Why:** Elite stormcrow of the gale shrine (elite_gale in src/game/data/enemies.ts).

## The Echoing Warden

<a href="the-echoing-warden-p.jpg"><img src="the-echoing-warden-p.jpg" height="180" alt="The Echoing Warden, portrait 402x874"></a> <a href="the-echoing-warden-l.jpg"><img src="the-echoing-warden-l.jpg" height="180" alt="The Echoing Warden, landscape 874x402"></a> <a href="the-echoing-warden-d.jpg"><img src="the-echoing-warden-d.jpg" height="180" alt="The Echoing Warden, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Echoing Warden, the elite sentinel, half hidden in a burst of dust as the hero swings at the Shrine of Echoes. Weak: the warden is hard to read through the dust.
- **Where:** Shrine of Echoes (-70, 418, 92).
- **Why:** Elite sentinel of the echo shrine (elite_echo in src/game/data/enemies.ts).

## The Keelwarden

<a href="the-keelwarden-p.jpg"><img src="the-keelwarden-p.jpg" height="180" alt="The Keelwarden, portrait 402x874"></a> <a href="the-keelwarden-l.jpg"><img src="the-keelwarden-l.jpg" height="180" alt="The Keelwarden, landscape 874x402"></a> <a href="the-keelwarden-d.jpg"><img src="the-keelwarden-d.jpg" height="180" alt="The Keelwarden, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Keelwarden, a mossy stone golem with crystal spikes and a glowing core, facing the hero as her gust skill bursts round her; its boss bar under the hero's bars.
- **Where:** Heart of the Keel (30, 136, 46).
- **Why:** The first boss (boss_keelwarden, level 6); in V2 he braces into the incoming wind and you turn the vane to expose his side (mq05).

## Bosun Grask Ironlung

<a href="bosun-grask-p.jpg"><img src="bosun-grask-p.jpg" height="180" alt="Bosun Grask Ironlung, portrait 402x874"></a> <a href="bosun-grask-l.jpg"><img src="bosun-grask-l.jpg" height="180" alt="Bosun Grask Ironlung, landscape 874x402"></a> <a href="bosun-grask-d.jpg"><img src="bosun-grask-d.jpg" height="180" alt="Bosun Grask Ironlung, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Gull's lantern-lit hold, crates stacked and the grated floor glowing, the hero's swing flaring gold with a damage number; Bosun Grask Ironlung's boss bar is up and the tracker reads "Defeat Bosun Grask Ironlung".
- **Where:** The Cinder Gull's hold, main quest at "The bosun"; the game spawns him when the hero boards.
- **Why:** The second boss, at the bottom of the flying dungeon: make his anchor catch a ring and haul open the hold's louvers (mq09; boss_grask in src/game/data/enemies.ts).

## Captain Vane Harrow

<a href="captain-vane-harrow-p.jpg"><img src="captain-vane-harrow-p.jpg" height="180" alt="Captain Vane Harrow, portrait 402x874"></a> <a href="captain-vane-harrow-l.jpg"><img src="captain-vane-harrow-l.jpg" height="180" alt="Captain Vane Harrow, landscape 874x402"></a> <a href="captain-vane-harrow-d.jpg"><img src="captain-vane-harrow-d.jpg" height="180" alt="Captain Vane Harrow, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Captain Vane Harrow, the Gale-Thief, in red coat and plumed hat with violet batwing sails, squaring up to the hero across the Storm Crown's rune floor, her boss bar across the top, the chained pylons behind. Weak: in portrait both are small.
- **Where:** The Storm Crown arena (-8, 463, -22).
- **Why:** The final boss: "Harrow owns the rim" (boss_vane, level 12; docs/V2-FULL-REMAKE-PLAN.md, The final exam).

## Zephra, the Chained Gale

<a href="zephra-p.jpg"><img src="zephra-p.jpg" height="180" alt="Zephra, the Chained Gale, portrait 402x874"></a> <a href="zephra-l.jpg"><img src="zephra-l.jpg" height="180" alt="Zephra, the Chained Gale, landscape 874x402"></a> <a href="zephra-d.jpg"><img src="zephra-d.jpg" height="180" alt="Zephra, the Chained Gale, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Zephra, the Chained Gale, a long pale wind creature streaming over the Storm Crown, chains running down to the pylons, the hero below.
- **Where:** The Storm Crown arena (-8, 463, -22).
- **Why:** The stolen wind itself; freeing her is required: shoot the exposed collars one at a time and each release restores a note (mq10; boss_zephra in src/game/data/enemies.ts).

## The gust: the fan's skill

<a href="the-gust-p.jpg"><img src="the-gust-p.jpg" height="180" alt="The gust: the fan's skill, portrait 402x874"></a> <a href="the-gust-l.jpg"><img src="the-gust-l.jpg" height="180" alt="The gust: the fan's skill, landscape 874x402"></a> <a href="the-gust-d.jpg"><img src="the-gust-d.jpg" height="180" alt="The gust: the fan's skill, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The gust: the hero's fan skill throwing a ring of wind into the Cragrams round her.
- **Where:** Goatfell Meadows (-166, 265, -80).
- **Why:** The fan's skill (Player.skillName in src/player/player.ts); Ilse teaches the stronger Gust in mq04.

## A glaive's whirl

<a href="glaive-p.jpg"><img src="glaive-p.jpg" height="180" alt="A glaive's whirl, portrait 402x874"></a> <a href="glaive-l.jpg"><img src="glaive-l.jpg" height="180" alt="A glaive's whirl, landscape 874x402"></a> <a href="glaive-d.jpg"><img src="glaive-d.jpg" height="180" alt="A glaive's whirl, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Keelstone Glaive's whirl: a cyan spinning burst round the hero among the Rootlings on the Mushroom Terraces.
- **Where:** The Mushroom Terraces (-60, 162, -100).
- **Why:** Glaives spin (MELEE.glaive in src/player/player.ts; glaive_keel in src/game/data/items.ts).

## A maul's slam

<a href="maul-p.jpg"><img src="maul-p.jpg" height="180" alt="A maul's slam, portrait 402x874"></a> <a href="maul-l.jpg"><img src="maul-l.jpg" height="180" alt="A maul's slam, landscape 874x402"></a> <a href="maul-d.jpg"><img src="maul-d.jpg" height="180" alt="A maul's slam, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Anchor Maul: the hero swinging the heavy maul among the Cragrams, a goat in front of her.
- **Where:** Goatfell Meadows (-166, 265, -80).
- **Why:** Mauls slam (MELEE.maul in src/player/player.ts; maul_anchor in src/game/data/items.ts).

## A crossbow bolt

<a href="crossbow-p.jpg"><img src="crossbow-p.jpg" height="180" alt="A crossbow bolt, portrait 402x874"></a> <a href="crossbow-l.jpg"><img src="crossbow-l.jpg" height="180" alt="A crossbow bolt, landscape 874x402"></a> <a href="crossbow-d.jpg"><img src="crossbow-d.jpg" height="180" alt="A crossbow bolt, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The crossbow fired, first person: the Bellows Crossbow's brass gauge and sight in the frame, a Kite Raider diving in at the top.
- **Where:** The Windfall (14, 270, -62).
- **Why:** Ranged weapons go first person (makeCrossbow in src/entities/weapons.ts); Corwin's dock practice teaches moving targets (mq04).

## The hawk launcher

<a href="hawk-launcher-p.jpg"><img src="hawk-launcher-p.jpg" height="180" alt="The hawk launcher, portrait 402x874"></a> <a href="hawk-launcher-l.jpg"><img src="hawk-launcher-l.jpg" height="180" alt="The hawk launcher, landscape 874x402"></a> <a href="hawk-launcher-d.jpg"><img src="hawk-launcher-d.jpg" height="180" alt="The hawk launcher, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Silkwing Launcher drawn, first person, its sight on the Cragrams across the meadow. Weak: the hawk it throws is not in this frame.
- **Where:** Goatfell Meadows (-166, 265, -80).
- **Why:** The hawk launcher class (makeHawkLauncher in src/entities/weapons.ts; hawk_silkwing in src/game/data/items.ts).

## A flintlock shot

<a href="flintlock-p.jpg"><img src="flintlock-p.jpg" height="180" alt="A flintlock shot, portrait 402x874"></a> <a href="flintlock-l.jpg"><img src="flintlock-l.jpg" height="180" alt="A flintlock shot, landscape 874x402"></a> <a href="flintlock-d.jpg"><img src="flintlock-d.jpg" height="180" alt="A flintlock shot, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Sergeant's Longpiece flintlock, first person, aimed into Kite Camp past a tent. Weak: the Gull Deckhand it aims at is small behind the sight.
- **Where:** Kite Camp (60, 345, 72).
- **Why:** The flintlock class (makeFlintlock in src/entities/weapons.ts; pistol_sergeant in src/game/data/items.ts).

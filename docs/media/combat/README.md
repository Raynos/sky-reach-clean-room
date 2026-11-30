# Combat

Every enemy family where it lives, the elites and the bosses, and each weapon class in use. Foes are placed with the game's own spawner (combat.spawnOne) at their home ground; the hero cannot die during a shot (god mode in tools/media/adapter.js) and takes no part in the result.

Re-shoot: `node tools/media/shoot.mjs combat/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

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

## Cragrams on Goatfell

![Cragrams on Goatfell](cragrams.jpg)

- **What:** The hero swinging her fan at a herd of Cragrams, the stocky horned sky goats, name plates and levels over them, a swing arc in the air.
- **Where:** Goatfell Meadows (-166, 265, -80).
- **Why:** The first foes of the zone: the goat family (normal('goat', 'Cragram', ...) in src/game/data/enemies.ts), hunted in "A Board of Your Own" (mq02).

## Zephyrlings in the orchards

![Zephyrlings in the orchards](zephyrlings.jpg)

- **What:** Zephyrlings, little wind wisps, bobbing round the hero under the orchard trees as she swings.
- **Where:** Orchard Steps (-188, 251, 3).
- **Why:** The wisp family (Zephyrling, rare Gleamling) puffing through the orchards (the Cull: Zephyrlings bounty, src/game/data/quests.ts).

## Kite raiders over the Windfall

![Kite raiders over the Windfall](kite-raiders.jpg)

- **What:** Two Kite Raiders, pirates hanging from red kites, swooping at the hero on the Windfall's slope, a damage number over one.
- **Where:** The Windfall (14, 270, -62).
- **Why:** The Gale-Thief's kite raiders (kite_raider in src/game/data/enemies.ts); they come in force in "Teeth of the Gale-Thief" (mq04) and the Kite Raid happening.

## The Gull's crew on her main deck

![The Gull's crew on her main deck](gull-crew.jpg)

- **What:** Aboard the Cinder Gull: Gull Deckhands and a Gull Gunner lined up across the main deck with their plates, the hero among them, a mast's timbers in the foreground.
- **Where:** The Gull's main deck, main quest at "The main deck"; the crew are the game's own deck spawns.
- **Why:** "A pirate sky ship you board and fight through, deck by deck" (ZONE-DESCRIPTION.md); the crew families deckhand, gunner, bombardier (src/game/data/enemies.ts).

## A Gull Brute

![A Gull Brute](gull-brute.jpg)

- **What:** A Gull Brute, a hulking bald pirate, squaring up to the hero among the tents of Kite Camp, its plate and a damage number over it.
- **Where:** Kite Camp (60, 345, 72), the Gale Heights.
- **Why:** The heavy of the crew (brute, Iron Brute when rare, in src/game/data/enemies.ts).

## Driftrays over Highmeadow

![Driftrays over Highmeadow](driftrays.jpg)

- **What:** Driftrays, gliding sky mantas, sweeping over Highmeadow by its blue-roofed pavilion while the hero turns to meet them.
- **Where:** Highmeadow (-14, 322, -24), the Gale Heights.
- **Why:** The skyray family of the high isles (src/game/data/enemies.ts).

## Gloomwings at the Sunken Belfry

![Gloomwings at the Sunken Belfry](gloomwings.jpg)

- **What:** Gloomwings, pink moth-winged creatures, swarming the hero among the Sunken Belfry's ruined pillars.
- **Where:** The Sunken Belfry (100, 96, 100), the Underglow.
- **Why:** The Underglow's moths (gloomwing in src/game/data/enemies.ts), cleared in "Into the Underglow" (mq06).

## Rootlings on the Mushroom Terraces

![Rootlings on the Mushroom Terraces](rootlings.jpg)

- **What:** Rootlings, small root creatures, bursting up round the hero among the giant mushrooms.
- **Where:** The Mushroom Terraces (-60, 162, -100), the Underglow.
- **Why:** The rootling family of the deep isles (src/game/data/enemies.ts).

## A Keel Sentinel in the Rootvault

![A Keel Sentinel in the Rootvault](keel-sentinel.jpg)

- **What:** A Keel Sentinel, a stone guardian with glowing runes, taking the hero's swing on the rune floor of the Rootvault, dust thrown up.
- **Where:** The Rootvault's first gallery (26, 224, 42).
- **Why:** The dungeon's guards (sentinel in src/game/data/enemies.ts; GALLERIES in src/game/data/spawns.ts).

## Stormcrows at Crow's Perch

![Stormcrows at Crow's Perch](stormcrows.jpg)

- **What:** Stormcrows wheeling over Highmeadow's pavilion, name plates over them, the hero below ready to strike.
- **Where:** Highmeadow (-14, 322, -24), the Gale Heights; spawned unengaged so they hold off long enough to frame.
- **Why:** The highest flyers of the Reach (stormcrow, levels 8 to 11, in src/game/data/enemies.ts).

## Old Butterhorn

![Old Butterhorn](old-butterhorn.jpg)

- **What:** Old Butterhorn, the elite Cragram, a big golden ram with a lavender plate, charging the hero beside a fence post.
- **Where:** Goatfell Meadows (-166, 265, -80).
- **Why:** An elite with its own bounty (elite('elite_butterhorn', ...) in src/game/data/enemies.ts; b_butterhorn in src/game/data/quests.ts).

## Whistling Meg

![Whistling Meg](whistling-meg.jpg)

- **What:** Whistling Meg, the elite wisp, a pale glow off the hero's shoulder in Lanternwood, a dust puff where she struck. Weak: Meg is small and pale against the light.
- **Where:** Lanternwood (-80, 245, 124).
- **Why:** The elite who haunts the lamp forest (elite_meg in src/game/data/enemies.ts; b_meg).

## Red Jory

![Red Jory](red-jory.jpg)

- **What:** Red Jory on his kite, the smugglers' elite, diving at the hero past a signpost in Smugglers' Hollow.
- **Where:** Smugglers' Hollow (146, 150, -84), the Underglow.
- **Why:** The elite of the side quest A Quiet Word in the Hollow (elite_jory in src/game/data/enemies.ts).

## The Tollkeeper

![The Tollkeeper](the-tollkeeper.jpg)

- **What:** The Tollkeeper, the elite sentinel, a stone guardian with a lantern head, taking a hit in a Rootvault gallery, damage numbers and sparks.
- **Where:** The Rootvault's second gallery (26, 196, 42).
- **Why:** Elite sentinel (elite_tollkeeper in src/game/data/enemies.ts).

## Mother Gloom

![Mother Gloom](mother-gloom.jpg)

- **What:** Mother Gloom, the great elite Gloomwing, her plate at the left edge of the frame as the hero turns at the Sunken Belfry. Weak: she is mostly out of frame.
- **Where:** The Sunken Belfry (100, 96, 100).
- **Why:** Elite gloomwing (elite_mothergloom in src/game/data/enemies.ts).

## Sunscale

![Sunscale](sunscale.jpg)

- **What:** Sunscale, the elite Driftray, its wing sweeping over Highmeadow's pavilion past the hero. Weak: only part of the ray is in frame.
- **Where:** Highmeadow (-14, 322, -24).
- **Why:** Elite skyray (elite_sunscale in src/game/data/enemies.ts).

## Gunnery Sergeant Pell

![Gunnery Sergeant Pell](gunnery-sergeant-pell.jpg)

- **What:** Gunnery Sergeant Pell, the elite gunner, among the tents and kites of Kite Camp, the hero turning on him.
- **Where:** Kite Camp (60, 345, 72).
- **Why:** Elite gunner with a bounty (elite_pell in src/game/data/enemies.ts; b_pell).

## Skyrender

![Skyrender](skyrender.jpg)

- **What:** Skyrender, the elite Stormcrow, over Highmeadow's pavilion with its plate, the hero below.
- **Where:** Highmeadow (-14, 322, -24); spawned unengaged so it holds off long enough to frame.
- **Why:** Elite stormcrow (elite_skyrender in src/game/data/enemies.ts; b_skyrender).

## Emberjaw

![Emberjaw](emberjaw.jpg)

- **What:** Emberjaw, the elite brute, a burly pirate rearing up behind the hero at the Shrine of Embers.
- **Where:** Shrine of Embers (80, 372, -80).
- **Why:** Elite brute guarding the ember shrine (elite_ember in src/game/data/enemies.ts).

## Galecaller

![Galecaller](galecaller.jpg)

- **What:** Galecaller, the elite Stormcrow, hovering by the Shrine of Gales' pillars with its plate, the hero on the path below.
- **Where:** Shrine of Gales (-78, 396, -72); spawned unengaged so it holds off long enough to frame.
- **Why:** Elite stormcrow of the gale shrine (elite_gale in src/game/data/enemies.ts).

## The Echoing Warden

![The Echoing Warden](the-echoing-warden.jpg)

- **What:** The Echoing Warden, the elite sentinel, half hidden in a burst of dust as the hero swings at the Shrine of Echoes. Weak: the warden is hard to read through the dust.
- **Where:** Shrine of Echoes (-70, 418, 92).
- **Why:** Elite sentinel of the echo shrine (elite_echo in src/game/data/enemies.ts).

## The Keelwarden

![The Keelwarden](the-keelwarden.jpg)

- **What:** The Keelwarden, a mossy stone golem with crystal spikes and a glowing core, facing the hero as her gust skill bursts round her; its boss bar under the hero's bars.
- **Where:** Heart of the Keel (30, 136, 46).
- **Why:** The first boss (boss_keelwarden, level 6, in src/game/data/enemies.ts; mq05); the gust is the fan's skill, unlocked in mq04.

## Bosun Grask Ironlung

![Bosun Grask Ironlung](bosun-grask.jpg)

- **What:** The Gull's lantern-lit hold, crates stacked and the grated floor glowing, the hero's swing flaring gold with a damage number; Bosun Grask Ironlung's boss bar is up and the tracker reads "Defeat Bosun Grask Ironlung". Weak: Grask himself is lost behind the swing's flash.
- **Where:** The Cinder Gull's hold, main quest at "The bosun"; the game spawns him when the hero boards.
- **Why:** The second boss, at the bottom of the flying dungeon (boss_grask in src/game/data/enemies.ts; mq09).

## Captain Vane Harrow

![Captain Vane Harrow](captain-vane-harrow.jpg)

- **What:** Captain Vane Harrow, the Gale-Thief, in his purple coat with batwing cape, closing on the hero across the Storm Crown's rune floor, his boss bar across the top.
- **Where:** The Storm Crown arena (-8, 463, -22).
- **Why:** The final boss (boss_vane, level 12, in src/game/data/enemies.ts; mq10).

## Zephra, the Chained Gale

![Zephra, the Chained Gale](zephra.jpg)

- **What:** Zephra, the Chained Gale, a pale ghost of wind streaming over the Storm Crown, chains running down to the pylons, the hero below. Weak: Zephra reads as a wash of light more than a shape.
- **Where:** The Storm Crown arena (-8, 463, -22).
- **Why:** The stolen wind itself, who joins the final fight at Vane's half health (boss_zephra in src/game/data/enemies.ts).

## The gust: the fan's skill

![The gust: the fan's skill](the-gust.jpg)

- **What:** The gust: the hero's fan skill throwing a ring of wind into the Cragrams round her.
- **Where:** Goatfell Meadows (-166, 265, -80).
- **Why:** The fan's skill (Player.skillName 'gust' in src/player/player.ts), unlocked in "Teeth of the Gale-Thief" (mq04).

## A glaive's whirl

![A glaive's whirl](glaive.jpg)

- **What:** The Keelstone Glaive's whirl: a cyan spinning burst round the hero among the Rootlings on the Mushroom Terraces.
- **Where:** The Mushroom Terraces (-60, 162, -100).
- **Why:** Glaives spin (MELEE.glaive skill 'whirl' in src/player/player.ts; glaive_keel in src/game/data/items.ts).

## A maul's slam

![A maul's slam](maul.jpg)

- **What:** The Anchor Maul: the hero swinging the heavy maul among the Cragrams, a goat in front of her.
- **Where:** Goatfell Meadows (-166, 265, -80).
- **Why:** Mauls slam (MELEE.maul skill 'slam' in src/player/player.ts; maul_anchor in src/game/data/items.ts).

## A crossbow bolt

![A crossbow bolt](crossbow.jpg)

- **What:** The crossbow fired, first person: the Bellows Crossbow's sight in the frame, a Kite Raider diving in at the top.
- **Where:** The Windfall (14, 270, -62).
- **Why:** Ranged weapons go first person (makeCrossbow in src/entities/weapons.ts).

## The hawk launcher

![The hawk launcher](hawk-launcher.jpg)

- **What:** The Silkwing Launcher drawn, first person, its sight on the Cragrams across the meadow. Weak: the hawk it throws is not in this frame.
- **Where:** Goatfell Meadows (-166, 265, -80).
- **Why:** The hawk launcher class (makeHawkLauncher in src/entities/weapons.ts; hawk_silkwing in src/game/data/items.ts).

## A flintlock shot

![A flintlock shot](flintlock.jpg)

- **What:** The Sergeant's Longpiece flintlock, first person, aimed into Kite Camp past a tent. Weak: the Gull Deckhand it aims at is small behind the sight.
- **Where:** Kite Camp (60, 345, 72).
- **Why:** The flintlock class (makeFlintlock in src/entities/weapons.ts; pistol_sergeant in src/game/data/items.ts).

# Zone review, round 1: Sky Reach

> Written by: Claude (Opus 5.5 merger lane)

A review of this game as an MMO zone, made 2026-11-30 at commit
`7dfbbcf`. Two reviewers played it separately and scored 56 criteria
out of 10 in six groups (G graphics, W zone and content, M a good and
fun MMO, A animation and detail, U UI and HUD, P polish); a third
merged the two. A `?` means nobody had the evidence to score it. Read
"Top ten gaps" and "Fix-first" for what to do next; `BORROW-R1.md`
beside this file is the build brief that follows from it.

**Evidence paths.** `O/` and `C/` are the Opus reviewer's shots and
logs and the Codex reviewer's captures and logs; they are kept outside
this repo. `CS/` and `Z/` are this repo at the commit above, and `M/`
is its `docs/media/`.

## Launch

The reviewers played a copy of this repo at `7dfbbcf` (`git archive`
into a scratch folder, an install there, then `npx vite` on a free
port), at 402x874 portrait with touch and on desktop.

## Play coverage (both lanes)

- **Fresh run, L1-2, by hand (both):** Oda, the 4 Westgate Cragrams,
  the rope bridges to Orchard Steps and Kitewick, Maren's hand-in (L2),
  Ora's chime quest, Ilse's and Tam's shops (Pruning Glaive bought,
  horn sold), Wick's bounty, the Merchant Balloon, the gust vent to
  Goatfell, a cache (Codex), Zephyrling hunts. Both ended near 15
  minutes at windglass 2/5. Opus: 4 deaths and 6 falls; Codex: falls
  and a death before Kitewick, then more on the windglass hunt.
- **Mid band:** Opus beat Old Butterhorn (elite) at L5 on desktop;
  Codex fought Rootlings and a Keel Sentinel in the Underglow at L6.
- **High band (L10 save):** Mossback ride and blowhole; Galecaller
  (Opus, bot kill) and Emberjaw with his party (Codex); Gull Gunners
  and a Deadeye rare on a ledge.
- **Boss (L12 save):** Opus took Vane to 50 % and into the Zephra
  chain-lock phase, then fell off the Crown twice and the fight reset;
  Codex set the three Chimes and fought phase one (Harrow at 9,066 of
  9,438 HP), died and fell. No live victory; the victory card is from
  `M/hud/victory-p.jpg`.
- **Screens (both):** title and Continue, boot, minimap, Reach map with
  band filters, character, bag, quest journal, NPC chat, shops, the
  balloon shop, bounty board, settings and controls.

## Scores

Merged score first, then each draft's.

### G: Graphics (6.3, 0 `?`)

| Id  | Merged | Opus | Codex | Criterion                     |
|-----|-------:|-----:|------:|-------------------------------|
| G1  |      7 |    7 |     8 | Look and feel, wow            |
| G2  |      6 |    6 |     7 | Detail of the zone            |
| G3  |      7 |    6 |     7 | Light and image               |
| G4  |      6 |    5 |     8 | Composition                   |
| G5  |      6 |    6 |     7 | Biomes distinct               |
| G6  |      6 |    6 |     7 | Effects                       |

- **G1, 7.** *Strength:* A coherent storybook look: a golden hour that
  never ends, warm pink stone, lime grass, and cyan wind roads as the
  one cool accent. Clouds below and islands overhead read as a sky world
  before the first input; the title frame of the whole cube is a real
  wow, the live Westgate view keeps that promise, and Kitewick reads as
  a lived-in toy village. *Weakness:* It is flat-shaded low-poly with
  simple forms, closer to a polished indie toy than Wind Waker detail,
  and faces and shop fronts are much simpler than the skyline when the
  dialog camera closes in. Bloom and haze whiteouts flatten frames, and
  a halftone dither shows on near occluders. *Evidence:*
  `O/p-title.png`, `O/p-start.png`, `C/title-portrait.png`,
  `C/hand-01-spawn.png`, `C/hand-34-maren.png`,
  `M/golden/the-whole-reach.jpg`, `O/p-goatfell1.png`.
- **G2, 6.** *Strength:* Kitewick is dense, with bunting, stalls, lamps,
  window boxes and kites; the Westgate approach has a shrine, a dirt
  path and grass tufts, and the fan-maker, the dock and the Gull each
  use props that say what happens there. Island keels have strata, and
  the Cinder Gull is a rich asset. *Weakness:* Many props are plain
  extruded blocks: glow-bridge pylons, Storm Crown pillars, the merchant
  balloon's flat brown basket and a box-built crossbow. Peach cliff
  faces reuse the same colour bands and fracture across much of the
  cube, and house walls and the wilder isles look bare at arm's length.
  *Evidence:* `O/p-balloon.png`, `O/p-board4.png`, `O/p-crown1.png`,
  `O/d-fp1.png`, `C/hand-23-rope-bridge.png`, `C/hand-68-ilse.png`,
  `M/zone/sky-dock.jpg`, `M/golden/cinder-gull.jpg`.
- **G3, 7.** *Strength:* A low sun picks out the bridge planks and
  backlights the yellow grass, soft shadows ground the village from
  above, and height fog, cloud layers and pink depth set the far shelves
  behind the near isles. Nothing is ever black, as the spec asks.
  *Weakness:* The image often washes out: facing the sun greys distant
  geometry and drops the quest text's contrast, and bloom whites out
  bridges and hits. Close ground shadows have a dithered edge, feet read
  light on the road, and the Storm Crown's storm is the same pink, so
  light barely marks the finale. *Evidence:* `C/hand-01-spawn.png`,
  `C/hand-31-two-bridges.png`, `M/golden/cloud-sea.jpg`,
  `O/p-bridge6.png`, `O/d-elite2.png`, `O/orbit-board.jpg`,
  `M/golden/storm-crown.jpg`.
- **G4, 6.** *Strength:* The composed views are lovely: the title, the
  west road pointing through two bridges at roofs under an overhanging
  isle, Goatfell's view back to Kitewick, Mossback crossing the sky, and
  a fall camera that frames the hero with the island undersides.
  *Weakness:* In play the camera often sits behind or inside near
  occluders (pillars, masts, eaves, house walls, rocks) that fill half
  the frame, and in first person it faced a flat wall at the Gale
  Shrine. The zone's own media captions admit about ten such frames
  ("the near rocks fill half the frame", subjects out of frame).
  *Evidence:* `C/hand-01-spawn.png`, `C/hand-23-rope-bridge.png`,
  `C/hand-25-bridge-kitewick.png`, `O/p-deadeye1.png`, `O/p-gale2.png`,
  `O/d-windfall.png`, `C/hand-68-ilse.png`, `M/combat/gull-crew.jpg`,
  `M/golden/README.md`, `M/combat/README.md`.
- **G5, 6.** *Strength:* Altitude bands give each part a read: the
  lantern Underglow and the Mushroom Terraces' huge fungi, green road
  isles and Orchard Steps' apple canopies, pink-snow pines on the Gale
  Heights, the Storm Crown's ring of pillars seen from afar, the
  Rootvault cave and the Gull's decks. *Weakness:* One warm pink grade
  and the same floating-rock profile run from road to summit, so bands
  differ more by props than by light, palette or silhouette. Many filler
  isles are the same mesa, and several green shelves take their identity
  from a single prop or building. *Evidence:* `M/zone/lanternwood.jpg`,
  `M/golden/galespine.jpg`, `M/golden/rootvault-heart.jpg`,
  `C/underglow-entry.png`, `C/hand-23-rope-bridge.png`,
  `O/p-crown1.png`, `M/golden/storm-crown.jpg`.
- **G6, 6.** *Strength:* Wind ribbons everywhere, a board trail, fan
  swirl rings and white sweeps, vent arcs, speed streaks in a fall,
  damage numbers, dust on kills and updraft columns that read from afar.
  Enemy windups suit the stylised materials and make several attacks
  readable. *Weakness:* Hit flashes and dust white-out the target: Old
  Butterhorn, Bosun Grask and the Echoing Warden vanish into them, and
  Zephra reads as a wash of light. Puffs and streaks stack in melee and
  hide where the next hit comes from, small cues share the cyan route's
  bright palette, and there is little water or fire work. *Evidence:*
  `O/p-zfight1.png`, `O/d-elite2.png`, `C/hand-53-vent-ride.webm`,
  `C/hand-55-goatfell-cragrams.webm`, `C/heights-deckhands.webm`,
  `M/combat/bosun-grask.jpg`, `M/combat/the-echoing-warden.jpg`,
  `M/combat/zephra.jpg`.

### W: Good zone, content, world (6.5, 0 `?`)

| Id  | Merged | Opus | Codex | Criterion                     |
|-----|-------:|-----:|------:|-------------------------------|
| W1  |      5 |    5 |     6 | First five minutes            |
| W2  |      8 |    8 |     8 | Zone depth                    |
| W3  |      7 |    7 |     7 | Zone quests                   |
| W4  |      7 |    7 |     7 | Zone enemies                  |
| W5  |      6 |    6 |     7 | Special bosses                |
| W6  |      6 |    6 |     7 | Combat activities             |
| W7  |      8 |    8 |     8 | Non-combat activities         |
| W8  |      6 |    6 |     7 | Exploring pays                |
| W9  |      5 |    5 |     6 | Density and flow (timed)      |
| W10 |      5 |    5 |     5 | Built well, clean traversal   |
| W11 |      7 |    7 |     7 | Happenings                    |
| W12 |      8 |    8 |     8 | Pillars, signature moment     |

- **W1, 5.** *Strength:* A strong hook: a title over the live world, a
  funny marshal (Oda) 12 m away under a quest diamond, rope bridges over
  a long drop, and Kitewick reached and attuned within five minutes in
  both runs. The way is always marked, down to "Rope bridge to Orchard
  Steps". *Weakness:* It is hostile at once: 4 Cragrams at the gate,
  Zephyrlings that blow you off the first exposed bridge, and an L1
  death at 3:13. Both runs fell and died before Kitewick, and the board
  still sat behind a second quest at the five-minute mark. *Evidence:*
  `O/p-fight1a.png`, `O/p-dive1.png`, `O/p-orchard2.png`,
  `C/hand-01-spawn.png`, `C/hand-16-cloud-death.png`,
  `C/hand-30-kitewick-crossing.png`, `C/hand-32-kitewick-landing.png`,
  `OR/nlog-first15.txt`.
- **W2, 8.** *Strength:* About 50 named places across four altitude
  bands, each band with its own job: the village, the mushroom shelves,
  the Gale shrines, the Crown. Two mini dungeons (the Rootvault keel and
  the flying Cinder Gull), a sky whale you ride, and levels 1-12 with
  content in every band. *Weakness:* Some filler isles are
  interchangeable mesas, and the road shelves reuse the same goats and
  wisps heavily. Much of the breadth sits behind the board, so a slow
  opening player sees only a small part of it. *Evidence:*
  `M/zone/README.md`, `O/p-ride.png`, `C/hand-54-goatfell-meadow.png`,
  `C/underglow-entry.png`, `C/heights-ember-entry.png`,
  `M/golden/the-whole-reach.jpg`, `M/golden/rootvault-heart.jpg`.
- **W3, 7.** *Strength:* A 10-quest main line with 4-5 steps each, a
  story (the stolen wind, Vane Harrow, freeing Zephra) and an epilogue;
  the first quest runs intro, road fight and a two-bridge crossing, then
  pays off at Maren with level 2. Ten side quests have givers, reasons
  and rewards, and the writing (Ora's chime clue) is charming.
  *Weakness:* The windglass step is a drop-rate grind against flyers a
  melee player can barely hit: 2/5 at about 15 minutes in both runs.
  Accepting a side quest replaces the main objective in the tracker, and
  "Free Zephra" is tagged optional but gates Vane's return. *Evidence:*
  `O/p-dialog1.png`, `O/p-menu-Quests.png`, `C/hand-34-maren.png`,
  `C/hand-42-side-accepted.png`, `C/hand-47-journal-side.png`,
  `C/hand-82-orchard-wisps.png`, `M/hud/quests-d.jpg`,
  `R/src/game/data/quests.ts`.
- **W4, 7.** *Strength:* 12 enemy types that play differently by band:
  Cragram rams and Zephyrling volleys on the road, Rootlings and a Keel
  Sentinel in the Underglow, Deckhands, Powder Monkeys, Stormcrows and
  gunners in the Heights. Each type has a named rare (Gleamling,
  Goldhorn, Deadeye) on a gold plate, and 11 named elites stand as soft
  gates. *Weakness:* Old Butterhorn (elite L4) stands at the Goatfell
  vent landing on the L2 main-quest route and killed an L2 player in
  seconds. Rares share their base's silhouette and behaviour, the pirate
  crews are clones of one humanoid, and the first encounters repeat the
  same two attacks. *Evidence:* `O/p-gf-1.png`, `O/p-gale2.png`,
  `C/hand-55-goatfell-cragrams.png`, `C/underglow-entry.json`,
  `C/heights-deckhands.png`, `M/combat/gull-crew.jpg`,
  `R/src/game/data/enemies.ts:660-685`.
- **W5, 6.** *Strength:* Four bosses with phases and arenas (Keelwarden,
  Grask, Vane, Zephra), boss bars, and elite shrine wardens such as
  Emberjaw with his own bombardier party. Harrow is gated on setting
  three Chimes, fights with a dash, a sweep and a hawk, each with a
  tell, then withdraws so you shoot Zephra's chain-locks: a real set
  piece. *Weakness:* Harrow still had 9,066 of 9,438 HP after a full
  first exchange, and a fall off the unrailed Crown resets the whole
  fight; neither reviewer beat him. The Mossback Sings card fired over
  the middle of the screen mid-boss, Grask is lost in his flash and
  Zephra reads as a wash of light. *Evidence:* `O/p-vane0.png`,
  `O/p-vane4.png`, `O/p-zephra1.png`, `O/p-zephra4.png`,
  `C/elite-emberjaw.webm`, `C/crown-windheart-vane.webm`,
  `C/crown-vane-second.json`, `C/crown-postfall.png`,
  `M/combat/zephra.jpg`.
- **W6, 6.** *Strength:* 13 bounties (named rare hunts and culls) with
  quarry, place and pay, the Kite Raid with bronze, silver and gold
  tiers, shrine wardens, three Rootvault galleries and the Cinder Gull
  fought deck by deck. *Weakness:* There are no arenas or wave fights
  beyond these, and most fights are the same open-field brawl. The early
  contract is another kill on the main route, and the dungeon decks and
  the raid were seen in the media package rather than played.
  *Evidence:* `M/hud/bounty-board-p.jpg`, `M/features/kite-raid-p.jpg`,
  `C/hand-65-bounties-open.png`, `C/hand-66-contract-taken.png`,
  `M/combat/gull-crew.jpg`, `M/clips/into-the-rootvault.mp4`,
  `M/clips/bosun-grask.mp4`.
- **W7, 8.** *Strength:* The zone's best part: a hoverboard, wind rivers
  at about 25 m/s, updrafts, gust vents (the Kitewick vent lands on
  Goatfell the same way every time), blowholes, glow bridges, ferries, a
  windskiff, riding Old Mossback, and a dive you catch on the board. Off
  the road there is a spyglass vista quest, 30 wind chimes and Starfall
  catching. *Weakness:* The board unlocks only after the grindy
  windglass step, so a fresh player's early non-combat beats are
  talking, shopping and one vent. On the ground the board snagged on
  stalls. *Evidence:* `O/p-vent7.png`, `O/p-river1.png`,
  `O/p-board4.png`, `O/p-ride.png`, `C/hand-53-vent-ride.webm`,
  `C/landscape-blowhole.webm`, `C/crown-dive-catch.webm`,
  `M/features/README.md`.
- **W8, 6.** *Strength:* 30 hidden wind chimes with Ora's side quest
  hinting at them, treasure caches (one found on a Goatfell detour),
  vistas, discovery banners, and a map that keeps undiscovered isles
  dashed. Elites drop named gear. *Weakness:* Neither reviewer found a
  secret by chance; the one cache took a position readout to home in on.
  Caches give generic materials, and the chime, vista and cache counts
  are tallies more than multi-step secrets. *Evidence:*
  `M/features/treasure-cache.jpg`, `M/features/wind-chime.jpg`,
  `O/p-menu-Map.png`, `C/hand-41-ora-quest-offer.png`,
  `C/hand-76-cache-claimed.png`, `C/hand-90-map-kitewick.png`.
- **W9, 5.** *Strength:* Interactions came every 1-2 minutes in both
  runs (talk, fight, bridge, vent, shop, balloon, bounty, cache),
  discovery banners land on arrival, and the Codex run had a 36 s median
  gap between notices. The busiest stretch stacked a hand-in, a live
  event, shopping and a new traversal verb. *Weakness:* Outside fights
  the notices thinned to one per 60-140 s in the Opus run, with a 334 s
  gap during death loops, and the Codex run averaged 53 s. Set pieces
  were none (Opus, strict) or three small traversal beats (Codex), and
  both runs spent their last minutes on the windglass hunt, so the ebb
  and flow broke. *Evidence:* `OR/nlog-first15.txt`, `C/hand-start.txt`,
  `C/observations.txt`, `C/hand-end.json`, `C/hand-53-vent-ride.webm`.
- **W10, 5.** *Strength:* Roads and bridges lead to named places, and
  the marker names each leg ("Rope bridge to...", "Gust vent to
  Goatfell", "Glide down to Fisher's Cove") and reroutes after a fall. A
  clean pass over both rope bridges works, and the vent lands
  predictably. *Weakness:* There are no rails on rope bridges or arena
  rims, so knockback forced repeated bridge retries, and a fall costs
  minutes of walking back. The hero snagged on the balloon basket, the
  windglass marker sent players back to Goatfell when Orchard was the
  practical option, the bot stuck 90 s at the Belfry glide, and NEXT.md
  lists no way home from the Crown and the Gale Road passing through
  meadow_rise. *Evidence:* `O/p-balloon.png`, `O/p-dive2.png`,
  `C/hand-23-rope-bridge.png`, `C/hand-25-bridge-kitewick.png`,
  `C/hand-82-orchard-wisps.png`, `R/NEXT.md`.
- **W11, 7.** *Strength:* Four happenings (Merchant Balloon, Kite Raid,
  Starfall, Mossback Sings), each with a timer, a fail by timeout and a
  card. The balloon was visible over the hill, its countdown ran while
  in Kitewick, and visiting Bartleby ticked the card to 1/1; the Kite
  Raid has tiers drawn from afar. *Weakness:* The card sits in the
  middle of the frame and fired during the final boss. The balloon's
  "rare goods" is one Major Tonic, its basket blocks the approach, the
  event has no route leg in the tracker, and the Starfall and raid fail
  branches went unplayed. *Evidence:* `O/p-vent4.png`,
  `O/p-zephra1.png`, `O/p-balloon-shop.png`,
  `C/hand-59-balloon-view.png`, `C/hand-60-balloon-npc.png`,
  `M/clips/README.md`, `M/features/starfall-p.jpg`.
- **W12, 8.** *Strength:* Clear pillars carried into play: the wind is a
  road, falling is the danger, a whale with an island on its back, and a
  pirate sky ship, with Castle in the Sky charm. The gust launch,
  Mossback crossing behind Kitewick and a board catch hundreds of metres
  below the Crown are signature frames. *Weakness:* "Falling is the
  danger" reads as punishment more than thrill in the first hour. The
  opening sells flight long before the board is in your hands, and the
  biggest signatures come after a long stretch of grounded fights.
  *Evidence:* `O/p-board3.png`, `C/hand-53-vent-ride.webm`,
  `C/crown-dive-catch.webm`, `M/golden/old-mossback.jpg`,
  `M/golden/cinder-gull.jpg`, `M/clips/old-mossback-passes.mp4`.

### M: Good and fun MMO (5.5, 0 `?`)

| Id  | Merged | Opus | Codex | Criterion                     |
|-----|-------:|-----:|------:|-------------------------------|
| M1  |      4 |    3 |     5 | Feels alive like an MMO       |
| M2  |      5 |    5 |     6 | Levels, bands, con colours    |
| M3  |      8 |    8 |     8 | A hub                         |
| M4  |      6 |    6 |     7 | Quests, chat, shops as systems |
| M5  |      6 |    6 |     7 | Loot and economy              |
| M6  |      5 |    4 |     6 | Core loop, 15 min payoff      |
| M7  |      4 |    4 |     4 | Combat fun and fair           |
| M8  |      7 |    7 |     7 | Movement and mounts           |
| M9  |      5 |    5 |     6 | Camera controls (the camera rule (third person, first person while the bow is drawn))         |
| M10 |      7 |    6 |     8 | Audio (coverage only)         |
| M11 |      4 |    4 |     6 | World systems and return      |
| M12 |      5 |    5 |     6 | Verdict: play another zone?   |

- **M1, 4.** *Strength:* The sky moves: kites, the ferry, Mossback and
  the Cinder Gull pass through far space, and happenings start and end
  without you. NPCs turn to look and wave the first time. *Weakness:*
  The 16 NPCs stand on one spot forever, with no routines, no townsfolk
  crowd, no other adventurers or ghosts, and no player chat. Kitewick
  feels like a set waiting for a click, not a town. *Evidence:*
  `O/p-ilse.png`, `O/p-kitewick1.png`, `C/hand-33-kitewick-village.png`,
  `C/landscape-kitewick.png`, `R/src/world/npcs.ts:1-4,101-111`.
- **M2, 5.** *Strength:* Levels 1-12 from kills and quests: four Cragram
  kills visibly moved XP, every nameplate shows a level, rares and
  elites have their own plate styles, and gear, shop stock (Ilse's "at
  level 3") and quest offers are level-gated, with "!" and "?" pins on
  the map. *Weakness:* There are no con colours: the plate's class is
  only its rank (normal, rare, elite), so the merge checked the code and
  dropped the Codex note of "con tones". There are no grey or yellow "!"
  givers by level, and the L2 ding came from quest XP rather than kills.
  *Evidence:* `O/p-gale2.png`, `O/p-shop.png`,
  `C/hand-14-ram-death.png`, `C/hand-70-ilse-stock.png`,
  `R/src/hud/hud.ts:812-819`, `R/src/hud/menus.ts:2282-2296`.
- **M3, 8.** *Strength:* Kitewick is a proper hub laid out in the
  corners of one walkable village: the Reeve, Maren, Tam the
  board-wright, Ilse the fan-maker, Ora and Dell with side quests,
  Wick's bounty board with quarry, place and pay, Corwin the dockmaster,
  a wind shrine and a visiting merchant balloon. *Weakness:* The NPCs
  are static, the balloon merchant is hard to reach and stocks one item,
  and the merchant and contract markers are easy to miss among the
  houses and altitude layers. Several stalls need a walk round the
  buildings from the wrong side. *Evidence:* `O/p-tam.png`,
  `O/p-shop.png`, `O/p-bartleby.png`, `C/hand-41-ora-quest-offer.png`,
  `C/hand-65-bounties-open.png`, `C/hand-68-ilse.png`,
  `M/hud/bounty-board-p.jpg`.
- **M4, 6.** *Strength:* Accept, track, step and turn-in all worked
  (Oda, Maren, Tam), the main quest could be retracked from the journal,
  and buy, sell and equip worked with stat comparisons, the results
  showing in the tracker, the bag and the marks total. *Weakness:* There
  is no chat system at all, only a "Chat" branch in NPC dialog.
  Accepting a side quest displaces the main route card, selling is one
  item per tap, and the sell list offers quest windglass. *Evidence:*
  `O/p-shop-detail.png`, `O/p-shop-bought.png`, `O/p-shop-sell.png`,
  `C/hand-37-maren-chat.png`, `C/hand-42-side-accepted.png`,
  `C/hand-46-sold-horn.png`, `C/hand-48-main-track.png`.
- **M5, 6.** *Strength:* Kills drop marks and horns that sell (a horn
  for 3 marks), the sinks are shops plus death and cloud fees, and stock
  has level and story gates. A 23-mark Pruning Glaive was a real upgrade
  (+1.6 power), and an elite dropped a named Hornrib Fan. *Weakness:*
  Loot is mostly marks and horns, vacuumed up so fast it is easy to
  miss. The long sink is thin (2,152 marks idle in the L10 save), the
  balloon's "rare goods" is one tonic, and random windglass drops make
  the early reward rate uneven. *Evidence:* `O/p-shop-bought.png`,
  `O/d-elite4.png`, `O/p-gh-start.png`, `C/hand-46-sold-horn.png`,
  `C/hand-72-gear-compare.png`, `C/hand-70-ilse-stock.png`.
- **M6, 5.** *Strength:* The loop exists: kill, level, buy a better
  weapon, unlock the board, which opens the sky. The first hand-in at
  Maren (level 2) and the balloon visit are tangible places to stop.
  *Weakness:* Both 15-minute sessions ended stuck at windglass 2/5 in
  the same area, not on a board or a fresh fight; the Opus run took 4
  deaths and 6 falls to get there. NEXT.md says the bot needed dev
  tonics in the same places. *Evidence:* `OR/nlog-first15.txt`,
  `C/hand-34-maren.png`, `C/hand-82-orchard-wisps.png`,
  `C/hand-93-end.png`, `R/NEXT.md`.
- **M7, 4.** *Strength:* Telegraphs exist (inflate, arc, line and
  circle), a melee token system caps divers, and knock-offs make edges
  matter. Rams, puffs, glaive hits with a brief pause and a sideways
  dodge give you something to learn. *Weakness:* Both reviewers faced
  more than 2 attackers: 4 Cragrams, then 3 ranged Zephyrlings, then 4
  deckhands, as separate melee and ranged pools let threats stack.
  Kiting flyers blast a melee-only L1 off bridges with no ranged kit or
  jump-attack lesson, flashes hide targets, and gunners on a ledge out
  of reach killed an L10. *Evidence:* `O/p-fight1b.png`,
  `O/p-zeph3.png`, `O/p-deadeye1.png`, `C/hand-11-first-pull.png`,
  `C/hand-82-orchard-wisps.webm`, `C/heights-deckhands.webm`,
  `M/combat/gull-crew.jpg`, `R/src/game/data/enemies.ts:279-297`,
  `R/src/game/combat/sim.ts`.
- **M8, 7.** *Strength:* A brisk sprint, jump and dodge, a board that
  rides wind rivers at about 25 m/s, updrafts that throw you, a
  steerable dive you can catch, and riding Mossback. The swing from
  footwork on stone to steering by the wind is the zone's joy.
  *Weakness:* Slopes halve your speed (NEXT.md), the hero snags on props
  on foot and on the board, and short pushes send you past bridge edges
  with no forgiveness. The board's momentum makes small corrections
  imprecise, and the first mount comes late. *Evidence:*
  `O/p-river1.png`, `O/p-vent7.png`, `O/p-dive1.png`, `O/p-ride.png`,
  `C/hand-26-orchard-retry.png`, `C/landscape-blowhole.webm`,
  `C/crown-dive-catch.webm`.
- **M9, 5.** *Strength:* the camera rule (third person, first person while the bow is drawn) holds: third person, first person when a
  ranged weapon is drawn (about 46 degrees aimed), melee always third
  person, an eased return to the shoulder on holster, and a nice dialog
  camera. Pointer lock, look, aim and acceleration settings and gyro aim
  are there. *Weakness:* Right-click aim is a hold, not the toggle Jake
  asked for: releasing it returns to about 74 degrees (inp.held('aim')).
  The camera often sits in walls or behind pillars, faced a flat wall in
  first person at the Gale Shrine, and windups behind the hero are easy
  to miss. *Evidence:* `O/d-fp1.png`, `O/p-gale2.png`,
  `C/desktop-drawn.png`, `C/desktop-aim-held.png`,
  `C/desktop-aim-toggle.json`, `R/src/player/player.ts:1012`.
- **M10, 7.** *Strength:* Wide coverage: 10 music moods (title, explore,
  village, heights, flight, underglow, dungeon, combat, boss, victory),
  92 synthesised SFX recipes bound to about 25 game events, including
  positional windup and impact cues, and wind, board and dive ambience
  beds. *Weakness:* Everything is synthesised in code with no recorded
  samples, there is no per-island ambience beyond wind, and the Crown
  and the Heights share one mood. The sound itself is unheard (`?` until
  Jake listens). *Evidence:* `R/src/core/audio/music/score.ts:260-345`,
  `R/src/core/audio/sfx.ts`, `R/src/core/audio/beds.ts`,
  `R/src/game/audioBindings.ts`, `C/hand-88-settings.png`.
- **M11, 4.** *Strength:* At least three reasons to return: timed
  happenings, refreshing bounties and named rare hunts, 30 wind chimes
  and caches, and shop stock gated by level and quest. *Weakness:* There
  is no day and night and no weather (a golden hour forever, by spec),
  so the world never changes on its own. There is no meta clock or
  reset, and the balloon repeated within the review window with no
  longer cadence. *Evidence:* `M/README.md`,
  `R/src/game/data/quests.ts:941`, `C/hand-60-balloon-npc.png`,
  `C/hand-65-bounties-open.png`.
- **M12, 5.** *Strength:* Yes, if the next zone opens its signature
  movement sooner: the board, the sky roads and the vent that throws you
  off a ledge make you want the next island, and the writing has charm.
  *Weakness:* The opening's deaths, falls and off-axis knock-offs wear
  out the momentum before the payoff. A finale that resets on a fall,
  with a 9,438 HP first phase, makes a retry unenticing. *Evidence:*
  `OR/nlog-first15.txt`, `C/hand-53-vent-ride.webm`,
  `C/crown-vane-second.webm`.

### A: Well animated, well detailed (5.9, 0 `?`)

| Id  | Merged | Opus | Codex | Criterion                     |
|-----|-------:|-----:|------:|-------------------------------|
| A1  |      6 |    6 |     6 | Main character model          |
| A2  |      6 |    5 |     6 | Main character motion         |
| A3  |      6 |    6 |     7 | Combat animations             |
| A4  |      6 |    6 |     7 | Enemy models                  |
| A5  |      6 |    6 |     6 | Enemy animations              |
| A6  |      6 |    6 |     6 | NPC models                    |
| A7  |      4 |    4 |     4 | NPC animations                |
| A8  |      7 |    6 |     7 | Mounts and creatures          |

- **A1, 6.** *Strength:* A readable chibi hero: big eyes, blush, a red
  scarf, goggles, a blue tunic and round boots that read at phone
  distance. Gear shows on the back (fan, glaive, crossbow) with distinct
  silhouettes, all on style. *Weakness:* Blocky, simply segmented limbs,
  and the same outfit from L1 to L12, so progression shows only on the
  held item. The glaive shaft passes through her head, and she clipped
  into Tam. *Evidence:* `O/p-gh-start.png`, `O/p-glaive.png`,
  `O/p-board-hint.png`, `C/hand-01-spawn.png`,
  `C/hand-73-glaive-equipped.png`, `C/desktop-drawn.png`.
- **A2, 6.** *Strength:* Distinct poses for running (a raised knee,
  scarf follow-through), the gust leap, the board stance, a spread-eagle
  dive and a knock-down; the airborne pose tells you the mode changed as
  the camera pulls back. *Weakness:* Slopes halve speed, and the feet
  feel light stepping down or stopping on rock. The run cycle kept going
  against the Crown rim while progress stalled, and the hero clips
  through props and NPCs. *Evidence:* `C/hand-53-vent-ride.webm`,
  `C/hand-78-jump-strikes.webm`, `C/crown-windheart-approach.png`,
  `O/p-bridge4.png`, `O/p-dive1.png`, `R/NEXT.md`.
- **A3, 6.** *Strength:* The fan sweeps a clear arc and the glaive moves
  the body to sell its reach; trails, swirl rings, damage numbers,
  stagger, knockback, a hit-stop in the game loop and the enemy's fall
  make a connected hit clear. *Weakness:* The hit flash is a white bloom
  that hides the target, and big swings read as effects more than body
  weight. Hit poses overlap when goats ram through, and a swing at a
  wisp above the sweep often showed no contact. *Evidence:*
  `O/p-zfight1.png`, `O/d-elite2.png`, `C/hand-12-fan.png`,
  `C/hand-55-goatfell-cragrams.webm`, `C/hand-82-orchard-wisps.webm`,
  `M/combat/the-gust.jpg`.
- **A4, 6.** *Strength:* Distinct silhouettes under one direction:
  fluffy horned Cragrams, cloud-puff Zephyrlings, the stone Keelwarden
  with crystal spikes, tall sentinels, rays, crows, the Gull's armed
  crew and Vane with a giant fan. Emberjaw's size announces him before
  his plate does. *Weakness:* Simple forms up close, the crews are
  clones of one humanoid, and rares lean on colour, accents and the
  plate. Wisps read as light blobs at combat distance, and flyers fill
  the lens or vanish when engaged. *Evidence:* `O/p-zfight1.png`,
  `O/p-vane0.png`, `C/underglow-sentinel.png`, `C/elite-emberjaw.png`,
  `M/combat/the-keelwarden.jpg`, `M/combat/gull-crew.jpg`,
  `M/combat/stormcrows.jpg`.
- **A5, 6.** *Strength:* Idle, wander, chase, strafe, windup with a
  telegraph, attack, recover, stagger, flee and dying were all seen;
  Cragrams hunch before a charge, the Keel Sentinel winds up visibly,
  and Vane has withdraw and return specials. *Weakness:* Motion is hard
  to read through flashes and dust, or when ground and air enemies
  attack together, and enemies close to the camera lose their
  silhouette. Deaths are a fast dust beat, and a Cragram stood on top of
  a pillar mid-fight. *Evidence:* `O/p-vane4.png`, `M/hud/combat-d.jpg`,
  `C/hand-55-goatfell-cragrams.webm`, `C/underglow-sentinel.webm`,
  `C/heights-deckhands.webm`.
- **A6, 6.** *Strength:* 16 named NPCs, each with a hat, hair, apron,
  beard or goggles, so the traders, the fan-maker and the Reeve are
  recognisable and on style; the dialog camera shows them well at phone
  size. *Weakness:* All share one body, head, hands and face, the
  proportions are samey and faces are sparse. An NPC's trade is often
  clearer from the sign than from the figure. *Evidence:*
  `O/p-dialog1.png`, `O/p-ilse.png`, `C/hand-34-maren.png`,
  `C/hand-69-ilse-front.png`, `R/src/world/npcs.ts:12-28`.
- **A7, 4.** *Strength:* Idle motion, a talk animation, turning to face
  you, a legible held pose in dialog, and a first-time wave. *Weakness:*
  No routines and no reactions to fights or happenings: every NPC stands
  on one spot. There is little gesture or delivery difference between
  shop talk, a turn-in and idle. *Evidence:*
  `R/src/world/npcs.ts:77-111`, `O/p-kitewick1.png`,
  `C/hand-36-npc-chat-choice.png`, `C/landscape-kitewick.png`.
- **A8, 7.** *Strength:* A fun hoverboard with a cyan trail, whose angle
  and rider stance change in the wind, and Old Mossback, a lovable whale
  carrying an inhabited island you can ride. The ferry and the Gull
  match the world. *Weakness:* Mossback is a smooth capsule with dots
  and a simple face, and his motion is easy to miss from his back; the
  board is a plank that looks suspended at low speed. His moving shrine
  also loaded the Gale Heights save below the world (see P5).
  *Evidence:* `M/golden/old-mossback.jpg`, `O/p-board3.png`,
  `C/landscape-blowhole.webm`, `C/crown-dive-catch.webm`,
  `M/clips/old-mossback-passes.mp4`.

### U: UI and HUD (5.5, 1 `?`)

| Id  | Merged | Opus | Codex | Criterion                     |
|-----|-------:|-----:|------:|-------------------------------|
| U1  |      8 |    8 |     8 | Title screen                  |
| U2  |      0 |    1 |     0 | Loading screen                |
| U3  |      4 |    5 |     4 | HUD minimal                   |
| U4  |      ? |    ? |     ? | HUD on the phone              |
| U5  |      6 |    6 |     7 | HUD on desktop                |
| U6  |      6 |    6 |     6 | Minimap                       |
| U7  |      7 |    8 |     7 | World and zone map            |
| U8  |      7 |    8 |     7 | Character and inventory       |
| U9  |      7 |    7 |     7 | Quest HUD and log             |
| U10 |      4 |    4 |     6 | Chat and shop UI              |
| U11 |      6 |    7 |     6 | Hints once, no dev chrome     |

- **U1, 8.** *Strength:* A serif "Sky Reach" over a live crane across
  Kitewick and its islands, a one-line premise and one gold button: it
  sets the tone and the scale at once, and a returning save gets
  Continue. *Weakness:* There is no audio or settings entry on the
  title, and the tagline and lowest line sit low-contrast over busy
  islands. The camera handover after Begin takes a moment. *Evidence:*
  `O/p-title.png`, `C/title-portrait.png`, `C/title-continue.png`,
  `M/hud/title-d.jpg`.
- **U2, 0.** *Strength:* The page background is a peach that matches the
  palette, so there is no white flash. *Weakness:* There is no loading
  screen: a 2 MB gzip bundle shows a flat peach fill with no art,
  progress or world detail until the title. Missing, so 0. *Evidence:*
  `R/index.html`, `O/p-loading.png`, `C/boot-peach.png`,
  `C/crown-boot.webm`.
- **U3, 4.** *Strength:* The middle is usually clear while exploring,
  one tracker shows the next leg, prompts appear when needed, the attack
  button changes by context, and the slots show board and ranged only
  once unlocked. *Weakness:* HP and stamina are permanent, as are the
  tracker and the menu row. A happening card stacks under the tracker,
  up to 4 toasts pile up mid-left, level, discovery and happening cards
  take the centre, and the "Talk" prompt stayed mid-screen during a
  fight. *Evidence:* `O/p-board1.png`, `O/p-fight1a.png`,
  `O/p-zfight1.png`, `C/hand-01-spawn.png`, `C/landscape-kitewick.png`,
  `C/crown-windheart-vane.png`.
- **U4, ?.** *Strength:* Seen in Chromium: separate portrait and
  landscape layouts, a stick on the left and a thumb cluster on the
  right; late landscape showed seven action positions of 44-86 CSS px
  and an unobstructed stick. *Weakness:* The cluster grows and changes
  by context (board, swap, boost, aim), so buttons move, and a disabled
  tonic at 0 stays in it. In landscape the marker overlaps the HP bar
  and a crowded fight puts names over the tracker. Touch feel on a real
  iPhone is unmeasured. *Evidence:* `O/p-start.png`, `O/l-windfall.png`,
  `C/hud-portrait.json`, `C/hud-landscape-travel.json`,
  `C/heights-deckhands.png`, `M/hud/combat-l.jpg`.
- **U5, 6.** *Strength:* A desktop layout with a labelled action bar
  (LMB, Q, Shift, Space, R, X, 1), vitals above it, the minimap and
  tracker top right, separate menu buttons and keybind hints, leaving
  the centre free for aiming and the boss. *Weakness:* It is lean, not a
  full GW2 or Black Desert HUD: few slots, and no target frame, buffs,
  chat or party. The map ring and tracker take a tall column.
  *Evidence:* `O/d-windfall.png`, `M/hud/combat-d.jpg`,
  `C/desktop-heights-mossback.png`, `C/desktop-drawn.png`,
  `M/hud/boss-d.jpg`.
- **U6, 6.** *Strength:* A round minimap with islands as blobs,
  undiscovered isles dashed, a facing arrow, the waypoint, shrines,
  quest givers and turn-ins as dots, and engaged enemies in red; it
  opens the big map and sits in a sensible corner in each layout.
  *Weakness:* Blobs with no altitude cue are hard to place in a vertical
  zone, and several symbols look alike against the bright world. Enemies
  show only once engaged, and givers are plain dots, not icons.
  *Evidence:* `O/p-start.png`, `O/p-ride.png`,
  `C/hand-23-rope-bridge.png`, `C/desktop-heights-mossback.png`,
  `R/src/hud/hud.ts:1087-1090`.
- **U7, 7.** *Strength:* A parchment map with fog, "!" and "?" pins,
  shrines, a legend by altitude, Road, Underglow and Heights filters,
  zoom and recenter; desktop adds a shrine list with distances, so you
  can plan a route through the cube. *Weakness:* The All view crowds
  with overlapping outlines and small names, labels clip at the edge
  (Westgate) and under the player arrow, and the bands are hard to tell
  apart. Connections must be inferred from the world, and there is no
  wider world map. *Evidence:* `O/p-menu-Map.png`, `M/hud/map-d.jpg`,
  `C/hand-18-zone-map.png`, `C/hand-19-road-map.png`,
  `C/hand-91-heights-map.png`, `C/hand-92-underglow-map.png`.
- **U8, 7.** *Strength:* Clear equip slots, a filtered pack, stat
  comparisons with up and down arrows, flavour text and one-tap equip;
  the character sheet lists gear, XP, offence, defence, travel and
  journey plainly. *Weakness:* Early on the bag is a 40-slot grid of
  empty boxes, and a full bag leans on very similar icons, with the
  item's name a second tap away. There is no paper-doll view of the
  hero; the character screen is a stats sheet. *Evidence:*
  `O/p-bag.png`, `O/p-bag-item.png`, `O/p-menu-Character.png`,
  `C/hand-20-character.png`, `C/hand-72-gear-compare.png`,
  `M/hud/bag-p.jpg`.
- **U9, 7.** *Strength:* The tracker always gives the next step, its
  count and the way there ("Gust vent to Goatfell", "Glide down to
  Fisher's Cove"), and the log groups active, offered and done quests
  with steps, rewards and Track. *Weakness:* The tracker's count
  disagreed with the log once ("0/5" against "2/4" steps), a side quest
  replaces the main objective, and the leg can jump to a distant target
  during a fall. "Free Zephra" shows as optional though it gates the
  boss, and long tracker lines thin out over bright sky. *Evidence:*
  `O/p-walk2.png`, `O/p-menu-Quests.png`, `O/p-vane0.png`,
  `C/hand-15-fall-result.png`, `C/hand-47-journal-side.png`,
  `C/hand-48-main-track.png`, `M/hud/quests-d.jpg`.
- **U10, 4.** *Strength:* The shop is good: separate Buy and Sell tabs,
  compare, price, quantities, and stock gated "at level 3"; a sale and a
  purchase at one counter are quick. *Weakness:* There is no chat at
  all, no icon and no badge; NPC "Chat" is only a dialog choice. Selling
  is one item per tap with no "sell junk", item stats need another tap,
  and icon tiles have generic labels. *Evidence:* `O/p-shop.png`,
  `O/p-shop-sell.png`, `C/hand-36-npc-chat-choice.png`,
  `C/hand-43-shop-buy.png`, `C/hand-46-sold-horn.png`.
- **U11, 6.** *Strength:* One-line hints at the moment of need ("Cyan
  bridges carry only boards..."), a glowing ring on the new board
  button, a player-facing controls page, and no dev chrome, perf meters
  or debug buttons. *Weakness:* Hints land in the stacked toast pile and
  are easy to miss. Nothing teaches a melee-only player how to hit the
  flyers the windglass step needs, and Oda talks of shoving foes off
  edges while Gust is still locked. *Evidence:* `O/p-board1.png`,
  `O/p-board-hint.png`, `C/hand-06-oda-talk.png`,
  `C/hand-50-windglass-brief.png`, `C/hand-89-controls.png`.

### P: Polished, no slop (5.3, 1 `?`)

| Id  | Merged | Opus | Codex | Criterion                     |
|-----|-------:|-----:|------:|-------------------------------|
| P1  |      6 |    6 |     7 | No placeholder                |
| P2  |      6 |    6 |     6 | No slop                       |
| P3  |      7 |    7 |     6 | Holds up in a 360 orbit       |
| P4  |      4 |    5 |     4 | Physics works                 |
| P5  |      5 |    7 |     5 | Stability                     |
| P6  |      ? |    ? |     ? | Frame rate at phone size      |
| P7  |      4 |    4 |     ? | Sanity check of done          |

- **P1, 6.** *Strength:* No grey boxes, grid floors or stencils: road,
  bridges, ruins, tents and HUD share one coloured, intentional
  vocabulary. *Weakness:* Plain blocks stand in for props: the balloon
  basket, glow-bridge pylons, Storm Crown pillars and a box-built
  crossbow, and close house walls and roofs are very plain. The boot is
  a bare peach fill. *Evidence:* `O/p-balloon.png`, `O/p-board4.png`,
  `O/d-fp1.png`, `C/hand-68-ilse.png`, `C/boot-peach.png`.
- **P2, 6.** *Strength:* One style throughout: palette, type and prop
  materials stay related from the road to the Crown, and the menus and
  the world feel like one game. *Weakness:* Things that don't sit right:
  a Cragram on a pillar top, a glaive through the head, the hero inside
  Tam, halftone dither and stippled ground, whiteout emissives and
  flashes, and a drop from a grand backdrop to simple NPC faces.
  *Evidence:* `M/hud/combat-d.jpg`, `O/p-glaive.png`,
  `O/p-board-hint.png`, `O/p-goatfell1.png`, `C/hand-34-maren.png`,
  `C/underglow-entry.png`.
- **P3, 7.** *Strength:* Free-camera orbits of Kitewick (four sides) and
  the Crown (four headings) hold up with no unfinished backs; keels have
  strata from below, and bridge backs and island undersides are
  authored, even seen in a fall. *Weakness:* Narrow road-level views by
  walls and props have simpler material, far rock shapes repeat, and the
  cloud-sea edges of the cube went unexplored. From inside rock the
  village floats (an out-of-bounds view). *Evidence:*
  `O/orbit-board.jpg`, `C/crown-orbit-1.png`, `C/crown-orbit-2.png`,
  `C/crown-orbit-3.png`, `C/crown-orbit-4.png`,
  `C/hand-25-bridge-kitewick.png`, `M/golden/the-whole-reach.jpg`.
- **P4, 4.** *Strength:* Knock-offs, falls, the dive and catch, riding a
  moving whale and a ship deck all behave; the vent lands the same way
  twice, and walls stop you. *Weakness:* The hero snags on stalls and
  the balloon basket, clips into NPCs, overlaps foes on knockback, and
  is shoved off narrow bridges by flyers far too easily. At the Crown a
  flat-looking floor seam near z = 11 stops a straight walk, feet still
  cycling, until you jump. *Evidence:* `O/p-balloon.png`,
  `O/p-board-hint.png`, `C/hand-12-fan.png`,
  `C/hand-26-orchard-retry.png`, `C/crown-windheart-approach.png`,
  `C/crown-cross-arena.png`.
- **P5, 5.** *Strength:* No page or console errors in either run (about
  90 minutes, and a full 15-minute hand run plus band samples); every
  death and fall respawned cleanly with quest progress kept, the boss
  reset cleanly, and Continue resumed a fresh save. *Weakness:* Loading
  the Gale Heights save on Mossback's moving shrine dropped the hero
  below the world (y -4.6, in a dive) and charged 113 marks before it
  recovered, a fall through the world that a player saved on Mossback
  would likely hit too. The repo's bot stalled 90 s at a glide stage,
  and NEXT.md says the windglass step was not seen to finish.
  *Evidence:* `C/errors-portrait.txt`, `C/errors-fixture.txt`,
  `C/heights-start.json`, `C/desktop-heights.png`,
  `C/desktop-checkpoint-respawn.png`, `C/continued-fresh-save.json`,
  `R/NEXT.md`.
- **P6, ?.** *Strength:* Seen headless: 55-60 fps at 402x874 (Opus);
  60.1 fps with a 16.7 ms p95 in portrait and 60.0 fps, 16.8 ms in
  landscape, no frame over 34 ms (Codex); 0.9-2.2 M triangles, 160-460
  draw calls and 200-211 MB of JS heap, with a resolution governor.
  *Weakness:* These are shared-host Chromium samples, not the phone.
  NEXT.md flags 1.9 M triangles and 420 calls at Goatfell as a budget
  risk, and real iPhone Safari pacing and heat are unmeasured.
  *Evidence:* `C/perf-portrait.json`, `C/perf-landscape.json`,
  `C/observations.txt`, `R/NEXT.md`.
- **P7, 4.** *Strength:* Death and restart work in both runs, falls cost
  a fee and return you to a shrine, and a "The winds return" victory
  screen with stats closes the zone. The repo's bot reached it with real
  inputs. *Weakness:* There is no clean level 1 to boss run: NEXT.md
  says the bot died about ten times, needed 5 dev tonic grants and one
  hand-repaired save. Neither reviewer's fresh run got past windglass
  2/5, and neither beat Harrow from the supplied saves. *Evidence:*
  `M/hud/victory-p.jpg`, `O/p-respawn.png`, `O/p-zephra4.png`,
  `C/hand-end.json`, `C/crown-vane-second.json`, `R/NEXT.md`.

## Category and overall scores

| Category                       |   Score |   `?` |
|--------------------------------|--------:|------:|
| G Graphics                     |     6.3 |     0 |
| W Good zone, content, world    |     6.5 |     0 |
| M Good and fun MMO             |     5.5 |     0 |
| A Well animated, well detailed |     5.9 |     0 |
| U UI and HUD                   |     5.5 |     1 |
| P Polished, no slop            |     5.3 |     1 |
| **Overall**                    | **5.8** | **2** |

Opus's draft came to 5.9 overall (2 `?`), Codex's to 6.35 (3 `?`).

## W9 timings (first ~15 minutes, by hand, portrait)

Game time from "Begin your journey". Sources:
`OR/nlog-first15.txt`, `C/hand-start.txt`, `C/observations.txt`.

| Measure      | Target   | Opus run               | Codex run              |
|--------------|----------|------------------------|------------------------|
| Notice       | 20–40 s  | at 87, 223, 241, 284,  | 17 notices; median 36  |
|              |          | 300, 634, 703 s; median| s, mean 53 s           |
|              |          | ~60 s, worst gap 334 s |                        |
| Interaction  | 1–2 min  | 9 in 13 min (talk,     | 16; median gap 47 s,   |
|              |          | fight, bridge, vent,   | mean 56 s              |
|              |          | shop, balloon)         |                        |
| Set piece    | 5–15 min | none in 14 min         | 3 small: reveal 0:10,  |
|              |          |                        | bridge 2:54, vent 7:31 |
| Payoff       | ≤ 15 min | none; windglass 2/5    | MQ1 at 5:18 (L2); then |
|              |          |                        | windglass 2/5          |
| Deaths/falls | (n/a)    | 4 deaths, 6 falls      | 1+ death, 2+ falls     |
| Ebb and flow | yes      | broken by death loops  | last 4 min one grind   |

The two clocks count differently: Opus counts only new things and no
set piece smaller than an authored event; Codex counts more cues and
calls the bridge and the vent set pieces. Both runs meet the
interaction rate, sit at or past the slow edge of the notice rate, and
end on the same grind, which is why W9 is 5.

## Disagreements

Rows where the drafts differed by 3 or more, or one scored `?`.

| Id | Opus | Codex | Merged | Settled by                             |
|----|-----:|------:|-------:|----------------------------------------|
| G4 |    5 |     8 |      6 | Both lanes' captures and media notes   |
| P7 |    4 |     ? |      4 | NEXT.md's own record and both runs     |

- **G4 (5 vs 8, merged 6).** Codex scored the composed road views,
  and they are as good as it says: `C/hand-01-spawn.png` and
  `C/hand-23-rope-bridge.png` frame the road, the bridges and the
  overhanging isles beautifully. But the criterion also asks that it
  look right in play, and both lanes caught the camera jammed against
  near geometry: a pillar filling half the frame (`O/p-deadeye1.png`,
  `O/d-windfall.png`), a first-person view of a flat wall
  (`O/p-gale2.png`), a house wall in Kitewick (`C/hand-68-ilse.png`,
  which Codex cites itself), and a Gull deck cut by a beam
  (`M/combat/gull-crew.jpg`). The zone's own media captions list about
  ten "Weak:" framing notes (`M/golden/README.md`,
  `M/combat/README.md`). Great from the road, often poor in a fight or
  a town: 6.
- **P7 (4 vs `?`, merged 4).** Codex left it unmeasured because
  neither lane finished a clean run. That absence is itself evidence
  here: the zone's `NEXT.md` ("Where V1 stands") records that the only
  level 1 to victory run was a bot that died about ten times, took 5
  dev tonic grants and one hand-repaired save. Both lanes saw death
  and restart work and the victory card exists, but both fresh runs
  stalled at windglass 2/5 and neither beat Harrow. It works in part,
  unproven clean: 4.

U4 and P6 are `?` in both drafts and stay `?` (the rubric's real-phone
rule). One factual conflict inside an agreeing pair was checked: Codex
saw "con tones" on nameplates (M2), but `R/src/hud/hud.ts:812-819`
sets the plate class by rank only, so the merge kept Opus's "no con
colours". Opus's "no enemies on the minimap" (U6) was also checked:
`R/src/hud/hud.ts:1087-1090` draws engaged enemies and quest markers,
so the U6 note says so.

## Needs a re-check in play

None for scoring. A clean level 1 to victory run would move P7 and is
the zone's own next step (`NEXT.md`, step 2).

## Top five strengths

1. Traversal is the game: hoverboard, wind rivers at about 25 m/s,
   updrafts, gust vents that land the same way every time, blowholes,
   glow bridges, ferries, the windskiff, a dive you catch on the board,
   and riding Old Mossback. (W7, M8, W12)
2. A sky world from the first frame: a storybook golden hour, clouds
   below and islands overhead, Kitewick as a toy village, a whale with
   an island on his back and a pirate sky ship; the title frame sells
   it. (G1, W12)
3. Kitewick is a real hub loop with polished menus: turn in, pick up a
   side quest and a contract, sell loot and equip a purchase in one
   village, through a map, bag, shop, journal and bounty board that read
   well on a phone. (M3, U7, U8, U9)
4. Content breadth across four altitude bands: 10 main and 10 side
   quests, 12 enemy types with named rares, 11 elites, 4 bosses, 2 mini
   dungeons, 4 happenings and 13 bounties over levels 1-12. (W2, W3, W4)
5. Wayfinding and live happenings: the marker names each route leg and
   reroutes after a fall, and the merchant balloon is a timed world
   event you can see from afar and act on. (U9, W10, W11)

## Top ten gaps (ranked by W and M lift)

1. The first 15 minutes punish and stall: 4 Cragrams at the gate,
   Zephyrlings that blow an L1 off bridges, an L4 elite on the L2 route,
   and a windglass step that ended at 2/5 in both runs with no lesson on
   hitting flyers. (W1, W9, W3, M6, M7)
2. Combat fairness and readability: more than 2 attackers is common,
   ranged and melee pools stack, white hit flashes hide targets, and
   ledge gunners shoot from out of reach. (M7, G6, A3, A5)
3. Unforgiving edges: no rails on rope bridges or arena rims, knockback
   shoves you off, and a fall costs minutes walking back. (W10, M8, P4)
4. Final boss friction: a 9,438 HP first phase, a fall that resets the
   fight, a happening card over the screen mid-boss, and "Free Zephra"
   shown as optional though it gates Vane. (W5, M12, P7, U9)
5. No living world: static NPCs with no routines or reactions, no
   townsfolk or other adventurers, and no chat. (M1, A7, U10, M4)
6. The camera fights the world: it sits behind or inside pillars, walls
   and rocks in play, and right-click aim on desktop is a hold, not a
   toggle. (G4, M9)
7. HUD clutter and a tracker that loses the main quest: permanent HP,
   stacked happening card, a 4-deep toast pile, centre cards, a stuck
   "Talk" prompt, and side quests that replace the main objective. (U3,
   U4, U9, M4)
8. No con colours and no grey or yellow "!" givers by level; plates
   differ only by rank. (M2)
9. Plain block props (balloon basket, glow-bridge pylons, Crown pillars,
   box crossbow) and no loading screen at all. (P1, G2, U2)
10. Done and perf unproven: no clean level 1 to victory run, a Mossback
    save that loads below the world, a Crown floor seam, and 1.9-2.2 M
    triangles and up to 460 draw calls unmeasured on a phone. (P7, P5,
    P4, P6)

## Fix first

No P criterion scored 0–2. Broken or near-broken mechanics:

- The windglass gather step (mq02) stalls: 2/5 at about 15 minutes in
  both runs, from flyers a melee-only player barely reaches and that
  often die over the void; NEXT.md saw 0/5 after two minutes. It is the
  first main-quest step and gates the board.
- Loading a save on Mossback's moving shrine drops the hero below the
  world (y -4.6, in a dive) and charges 113 marks before recovering.
  (P5)
- A floor seam on the Storm Crown near z = 11 stops a straight walk to
  the Windheart; feet keep cycling and only a jump crosses it. (P4)
- Happenings start during a boss fight and put a centre card over it
  (Mossback Sings during Vane).
- Old Butterhorn (elite L4) stands at the Goatfell vent landing on the
  L2 main-quest route and kills the player following the marker.
- "Free Zephra: shoot the three chain-locks" is flagged optional, yet
  Vane stays untargetable until it is done.
- Desktop right-click aim is a hold; Jake's ruling is a toggle (M9).
- Accepting a side quest drops the main quest from the tracker until it
  is retracked in the journal.
- The balloon basket blocks the approach, so Bartleby can be reached
  only from the side.
- The shop's sell list offers quest windglass, which would undo quest
  progress.
- No clean level 1 to victory run exists (the bot needed 5 dev tonics
  and a save repair), and the repo's bot stalls at the Sunken Belfry
  glide stage, which blocks that check. (P7)

## Verdict

Sky Reach is a charming, well-written zone with a real art direction, a
deep content list and traversal the Opus lane called the best of any
clean room it has seen: the board, wind rivers, vents, updrafts, a dive
you catch hundreds of metres down and riding Old Mossback make crossing
the sky fun, and the Kitewick hub and its menus are near shipping
quality. It is not yet a fun MMO zone at the bar. Both blind runs hit
the same wall: the opening sends a melee-only player over unrailed
bridges against kiting flyers and more than two attackers at once, and
both fifteen-minute sessions ended at windglass 2/5, short of the board
that is the zone's whole promise. Around the hub the world is static,
with no routines, no other people and no chat; combat is hard to read
through white flashes and near occluders; and the final boss is a 9,438
HP first phase that resets on a fall, which no reviewer beat and no
clean level 1 run has reached. Fix the opening balance and the windglass
step, rail or soften the edges, give Kitewick life, and clear the centre
of the HUD, and this zone moves from about 6 to a solid 7.

```json
{
 "zone": "Sky Reach",
 "side": "cleanroom",
 "sha": "7dfbbcf8ca594e8c840821921ae095557d98b773",
 "author": "merged",
 "scores": {
  "G1": 7,
  "G2": 6,
  "G3": 7,
  "G4": 6,
  "G5": 6,
  "G6": 6,
  "W1": 5,
  "W2": 8,
  "W3": 7,
  "W4": 7,
  "W5": 6,
  "W6": 6,
  "W7": 8,
  "W8": 6,
  "W9": 5,
  "W10": 5,
  "W11": 7,
  "W12": 8,
  "M1": 4,
  "M2": 5,
  "M3": 8,
  "M4": 6,
  "M5": 6,
  "M6": 5,
  "M7": 4,
  "M8": 7,
  "M9": 5,
  "M10": 7,
  "M11": 4,
  "M12": 5,
  "A1": 6,
  "A2": 6,
  "A3": 6,
  "A4": 6,
  "A5": 6,
  "A6": 6,
  "A7": 4,
  "A8": 7,
  "U1": 8,
  "U2": 0,
  "U3": 4,
  "U4": null,
  "U5": 6,
  "U6": 6,
  "U7": 7,
  "U8": 7,
  "U9": 7,
  "U10": 4,
  "U11": 6,
  "P1": 6,
  "P2": 6,
  "P3": 7,
  "P4": 4,
  "P5": 5,
  "P6": null,
  "P7": 4
 },
 "opus": {
  "G1": 7,
  "G2": 6,
  "G3": 6,
  "G4": 5,
  "G5": 6,
  "G6": 6,
  "W1": 5,
  "W2": 8,
  "W3": 7,
  "W4": 7,
  "W5": 6,
  "W6": 6,
  "W7": 8,
  "W8": 6,
  "W9": 5,
  "W10": 5,
  "W11": 7,
  "W12": 8,
  "M1": 3,
  "M2": 5,
  "M3": 8,
  "M4": 6,
  "M5": 6,
  "M6": 4,
  "M7": 4,
  "M8": 7,
  "M9": 5,
  "M10": 6,
  "M11": 4,
  "M12": 5,
  "A1": 6,
  "A2": 5,
  "A3": 6,
  "A4": 6,
  "A5": 6,
  "A6": 6,
  "A7": 4,
  "A8": 6,
  "U1": 8,
  "U2": 1,
  "U3": 5,
  "U4": null,
  "U5": 6,
  "U6": 6,
  "U7": 8,
  "U8": 8,
  "U9": 7,
  "U10": 4,
  "U11": 7,
  "P1": 6,
  "P2": 6,
  "P3": 7,
  "P4": 5,
  "P5": 7,
  "P6": null,
  "P7": 4
 },
 "codex": {
  "G1": 8,
  "G2": 7,
  "G3": 7,
  "G4": 8,
  "G5": 7,
  "G6": 7,
  "W1": 6,
  "W2": 8,
  "W3": 7,
  "W4": 7,
  "W5": 7,
  "W6": 7,
  "W7": 8,
  "W8": 7,
  "W9": 6,
  "W10": 5,
  "W11": 7,
  "W12": 8,
  "M1": 5,
  "M2": 6,
  "M3": 8,
  "M4": 7,
  "M5": 7,
  "M6": 6,
  "M7": 4,
  "M8": 7,
  "M9": 6,
  "M10": 8,
  "M11": 6,
  "M12": 6,
  "A1": 6,
  "A2": 6,
  "A3": 7,
  "A4": 7,
  "A5": 6,
  "A6": 6,
  "A7": 4,
  "A8": 7,
  "U1": 8,
  "U2": 0,
  "U3": 4,
  "U4": null,
  "U5": 7,
  "U6": 6,
  "U7": 7,
  "U8": 7,
  "U9": 7,
  "U10": 6,
  "U11": 6,
  "P1": 7,
  "P2": 6,
  "P3": 6,
  "P4": 4,
  "P5": 5,
  "P6": null,
  "P7": null
 },
 "notes": {
  "G1": {
   "s": "A coherent storybook look: a golden hour that never ends, warm pink stone, lime grass, and cyan wind roads as the one cool accent. Clouds below and islands overhead read as a sky world before the first input; the title frame of the whole cube is a real wow, the live Westgate view keeps that promise, and Kitewick reads as a lived-in toy village.",
   "w": "It is flat-shaded low-poly with simple forms, closer to a polished indie toy than Wind Waker detail, and faces and shop fronts are much simpler than the skyline when the dialog camera closes in. Bloom and haze whiteouts flatten frames, and a halftone dither shows on near occluders.",
   "e": "O/shots/p-title.png, O/shots/p-start.png, C/title-portrait.png, C/hand-01-spawn.png, C/hand-34-maren.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/golden/the-whole-reach.jpg, O/shots/p-goatfell1.png"
  },
  "G2": {
   "s": "Kitewick is dense, with bunting, stalls, lamps, window boxes and kites; the Westgate approach has a shrine, a dirt path and grass tufts, and the fan-maker, the dock and the Gull each use props that say what happens there. Island keels have strata, and the Cinder Gull is a rich asset.",
   "w": "Many props are plain extruded blocks: glow-bridge pylons, Storm Crown pillars, the merchant balloon's flat brown basket and a box-built crossbow. Peach cliff faces reuse the same colour bands and fracture across much of the cube, and house walls and the wilder isles look bare at arm's length.",
   "e": "O/shots/p-balloon.png, O/shots/p-board4.png, O/shots/p-crown1.png, O/shots/d-fp1.png, C/hand-23-rope-bridge.png, C/hand-68-ilse.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/zone/sky-dock.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/golden/cinder-gull.jpg"
  },
  "G3": {
   "s": "A low sun picks out the bridge planks and backlights the yellow grass, soft shadows ground the village from above, and height fog, cloud layers and pink depth set the far shelves behind the near isles. Nothing is ever black, as the spec asks.",
   "w": "The image often washes out: facing the sun greys distant geometry and drops the quest text's contrast, and bloom whites out bridges and hits. Close ground shadows have a dithered edge, feet read light on the road, and the Storm Crown's storm is the same pink, so light barely marks the finale.",
   "e": "C/hand-01-spawn.png, C/hand-31-two-bridges.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/golden/cloud-sea.jpg, O/shots/p-bridge6.png, O/shots/d-elite2.png, O/shots/orbit-board.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/golden/storm-crown.jpg"
  },
  "G4": {
   "s": "The composed views are lovely: the title, the west road pointing through two bridges at roofs under an overhanging isle, Goatfell's view back to Kitewick, Mossback crossing the sky, and a fall camera that frames the hero with the island undersides.",
   "w": "In play the camera often sits behind or inside near occluders (pillars, masts, eaves, house walls, rocks) that fill half the frame, and in first person it faced a flat wall at the Gale Shrine. The zone's own media captions admit about ten such frames (\"the near rocks fill half the frame\", subjects out of frame).",
   "e": "C/hand-01-spawn.png, C/hand-23-rope-bridge.png, C/hand-25-bridge-kitewick.png, O/shots/p-deadeye1.png, O/shots/p-gale2.png, O/shots/d-windfall.png, C/hand-68-ilse.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/combat/gull-crew.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/golden/README.md, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/combat/README.md"
  },
  "G5": {
   "s": "Altitude bands give each part a read: the lantern Underglow and the Mushroom Terraces' huge fungi, green road isles and Orchard Steps' apple canopies, pink-snow pines on the Gale Heights, the Storm Crown's ring of pillars seen from afar, the Rootvault cave and the Gull's decks.",
   "w": "One warm pink grade and the same floating-rock profile run from road to summit, so bands differ more by props than by light, palette or silhouette. Many filler isles are the same mesa, and several green shelves take their identity from a single prop or building.",
   "e": "/Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/zone/lanternwood.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/golden/galespine.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/golden/rootvault-heart.jpg, C/underglow-entry.png, C/hand-23-rope-bridge.png, O/shots/p-crown1.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/golden/storm-crown.jpg"
  },
  "G6": {
   "s": "Wind ribbons everywhere, a board trail, fan swirl rings and white sweeps, vent arcs, speed streaks in a fall, damage numbers, dust on kills and updraft columns that read from afar. Enemy windups suit the stylised materials and make several attacks readable.",
   "w": "Hit flashes and dust white-out the target: Old Butterhorn, Bosun Grask and the Echoing Warden vanish into them, and Zephra reads as a wash of light. Puffs and streaks stack in melee and hide where the next hit comes from, small cues share the cyan route's bright palette, and there is little water or fire work.",
   "e": "O/shots/p-zfight1.png, O/shots/d-elite2.png, C/hand-53-vent-ride.webm, C/hand-55-goatfell-cragrams.webm, C/heights-deckhands.webm, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/combat/bosun-grask.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/combat/the-echoing-warden.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/combat/zephra.jpg"
  },
  "W1": {
   "s": "A strong hook: a title over the live world, a funny marshal (Oda) 12 m away under a quest diamond, rope bridges over a long drop, and Kitewick reached and attuned within five minutes in both runs. The way is always marked, down to \"Rope bridge to Orchard Steps\".",
   "w": "It is hostile at once: 4 Cragrams at the gate, Zephyrlings that blow you off the first exposed bridge, and an L1 death at 3:13. Both runs fell and died before Kitewick, and the board still sat behind a second quest at the five-minute mark.",
   "e": "O/shots/p-fight1a.png, O/shots/p-dive1.png, O/shots/p-orchard2.png, C/hand-01-spawn.png, C/hand-16-cloud-death.png, C/hand-30-kitewick-crossing.png, C/hand-32-kitewick-landing.png, O/nlog-first15.txt"
  },
  "W2": {
   "s": "About 50 named places across four altitude bands, each band with its own job: the village, the mushroom shelves, the Gale shrines, the Crown. Two mini dungeons (the Rootvault keel and the flying Cinder Gull), a sky whale you ride, and levels 1-12 with content in every band.",
   "w": "Some filler isles are interchangeable mesas, and the road shelves reuse the same goats and wisps heavily. Much of the breadth sits behind the board, so a slow opening player sees only a small part of it.",
   "e": "/Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/zone/README.md, O/shots/p-ride.png, C/hand-54-goatfell-meadow.png, C/underglow-entry.png, C/heights-ember-entry.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/golden/the-whole-reach.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/golden/rootvault-heart.jpg"
  },
  "W3": {
   "s": "A 10-quest main line with 4-5 steps each, a story (the stolen wind, Vane Harrow, freeing Zephra) and an epilogue; the first quest runs intro, road fight and a two-bridge crossing, then pays off at Maren with level 2. Ten side quests have givers, reasons and rewards, and the writing (Ora's chime clue) is charming.",
   "w": "The windglass step is a drop-rate grind against flyers a melee player can barely hit: 2/5 at about 15 minutes in both runs. Accepting a side quest replaces the main objective in the tracker, and \"Free Zephra\" is tagged optional but gates Vane's return.",
   "e": "O/shots/p-dialog1.png, O/shots/p-menu-Quests.png, C/hand-34-maren.png, C/hand-42-side-accepted.png, C/hand-47-journal-side.png, C/hand-82-orchard-wisps.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/hud/quests-d.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/src/game/data/quests.ts"
  },
  "W4": {
   "s": "12 enemy types that play differently by band: Cragram rams and Zephyrling volleys on the road, Rootlings and a Keel Sentinel in the Underglow, Deckhands, Powder Monkeys, Stormcrows and gunners in the Heights. Each type has a named rare (Gleamling, Goldhorn, Deadeye) on a gold plate, and 11 named elites stand as soft gates.",
   "w": "Old Butterhorn (elite L4) stands at the Goatfell vent landing on the L2 main-quest route and killed an L2 player in seconds. Rares share their base's silhouette and behaviour, the pirate crews are clones of one humanoid, and the first encounters repeat the same two attacks.",
   "e": "O/shots/p-gf-1.png, O/shots/p-gale2.png, C/hand-55-goatfell-cragrams.png, C/underglow-entry.json, C/heights-deckhands.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/combat/gull-crew.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/src/game/data/enemies.ts:660-685"
  },
  "W5": {
   "s": "Four bosses with phases and arenas (Keelwarden, Grask, Vane, Zephra), boss bars, and elite shrine wardens such as Emberjaw with his own bombardier party. Harrow is gated on setting three Chimes, fights with a dash, a sweep and a hawk, each with a tell, then withdraws so you shoot Zephra's chain-locks: a real set piece.",
   "w": "Harrow still had 9,066 of 9,438 HP after a full first exchange, and a fall off the unrailed Crown resets the whole fight; neither reviewer beat him. The Mossback Sings card fired over the middle of the screen mid-boss, Grask is lost in his flash and Zephra reads as a wash of light.",
   "e": "O/shots/p-vane0.png, O/shots/p-vane4.png, O/shots/p-zephra1.png, O/shots/p-zephra4.png, C/elite-emberjaw.webm, C/crown-windheart-vane.webm, C/crown-vane-second.json, C/crown-postfall.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/combat/zephra.jpg"
  },
  "W6": {
   "s": "13 bounties (named rare hunts and culls) with quarry, place and pay, the Kite Raid with bronze, silver and gold tiers, shrine wardens, three Rootvault galleries and the Cinder Gull fought deck by deck.",
   "w": "There are no arenas or wave fights beyond these, and most fights are the same open-field brawl. The early contract is another kill on the main route, and the dungeon decks and the raid were seen in the media package rather than played.",
   "e": "/Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/hud/bounty-board-p.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/features/kite-raid-p.jpg, C/hand-65-bounties-open.png, C/hand-66-contract-taken.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/combat/gull-crew.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/clips/into-the-rootvault.mp4, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/clips/bosun-grask.mp4"
  },
  "W7": {
   "s": "The zone's best part: a hoverboard, wind rivers at about 25 m/s, updrafts, gust vents (the Kitewick vent lands on Goatfell the same way every time), blowholes, glow bridges, ferries, a windskiff, riding Old Mossback, and a dive you catch on the board. Off the road there is a spyglass vista quest, 30 wind chimes and Starfall catching.",
   "w": "The board unlocks only after the grindy windglass step, so a fresh player's early non-combat beats are talking, shopping and one vent. On the ground the board snagged on stalls.",
   "e": "O/shots/p-vent7.png, O/shots/p-river1.png, O/shots/p-board4.png, O/shots/p-ride.png, C/hand-53-vent-ride.webm, C/landscape-blowhole.webm, C/crown-dive-catch.webm, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/features/README.md"
  },
  "W8": {
   "s": "30 hidden wind chimes with Ora's side quest hinting at them, treasure caches (one found on a Goatfell detour), vistas, discovery banners, and a map that keeps undiscovered isles dashed. Elites drop named gear.",
   "w": "Neither reviewer found a secret by chance; the one cache took a position readout to home in on. Caches give generic materials, and the chime, vista and cache counts are tallies more than multi-step secrets.",
   "e": "/Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/features/treasure-cache.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/features/wind-chime.jpg, O/shots/p-menu-Map.png, C/hand-41-ora-quest-offer.png, C/hand-76-cache-claimed.png, C/hand-90-map-kitewick.png"
  },
  "W9": {
   "s": "Interactions came every 1-2 minutes in both runs (talk, fight, bridge, vent, shop, balloon, bounty, cache), discovery banners land on arrival, and the Codex run had a 36 s median gap between notices. The busiest stretch stacked a hand-in, a live event, shopping and a new traversal verb.",
   "w": "Outside fights the notices thinned to one per 60-140 s in the Opus run, with a 334 s gap during death loops, and the Codex run averaged 53 s. Set pieces were none (Opus, strict) or three small traversal beats (Codex), and both runs spent their last minutes on the windglass hunt, so the ebb and flow broke.",
   "e": "O/nlog-first15.txt, C/hand-start.txt, C/observations.txt, C/hand-end.json, C/hand-53-vent-ride.webm"
  },
  "W10": {
   "s": "Roads and bridges lead to named places, and the marker names each leg (\"Rope bridge to...\", \"Gust vent to Goatfell\", \"Glide down to Fisher's Cove\") and reroutes after a fall. A clean pass over both rope bridges works, and the vent lands predictably.",
   "w": "There are no rails on rope bridges or arena rims, so knockback forced repeated bridge retries, and a fall costs minutes of walking back. The hero snagged on the balloon basket, the windglass marker sent players back to Goatfell when Orchard was the practical option, the bot stuck 90 s at the Belfry glide, and NEXT.md lists no way home from the Crown and the Gale Road passing through meadow_rise.",
   "e": "O/shots/p-balloon.png, O/shots/p-dive2.png, C/hand-23-rope-bridge.png, C/hand-25-bridge-kitewick.png, C/hand-82-orchard-wisps.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/NEXT.md"
  },
  "W11": {
   "s": "Four happenings (Merchant Balloon, Kite Raid, Starfall, Mossback Sings), each with a timer, a fail by timeout and a card. The balloon was visible over the hill, its countdown ran while in Kitewick, and visiting Bartleby ticked the card to 1/1; the Kite Raid has tiers drawn from afar.",
   "w": "The card sits in the middle of the frame and fired during the final boss. The balloon's \"rare goods\" is one Major Tonic, its basket blocks the approach, the event has no route leg in the tracker, and the Starfall and raid fail branches went unplayed.",
   "e": "O/shots/p-vent4.png, O/shots/p-zephra1.png, O/shots/p-balloon-shop.png, C/hand-59-balloon-view.png, C/hand-60-balloon-npc.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/clips/README.md, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/features/starfall-p.jpg"
  },
  "W12": {
   "s": "Clear pillars carried into play: the wind is a road, falling is the danger, a whale with an island on its back, and a pirate sky ship, with Castle in the Sky charm. The gust launch, Mossback crossing behind Kitewick and a board catch hundreds of metres below the Crown are signature frames.",
   "w": "\"Falling is the danger\" reads as punishment more than thrill in the first hour. The opening sells flight long before the board is in your hands, and the biggest signatures come after a long stretch of grounded fights.",
   "e": "O/shots/p-board3.png, C/hand-53-vent-ride.webm, C/crown-dive-catch.webm, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/golden/old-mossback.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/golden/cinder-gull.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/clips/old-mossback-passes.mp4"
  },
  "M1": {
   "s": "The sky moves: kites, the ferry, Mossback and the Cinder Gull pass through far space, and happenings start and end without you. NPCs turn to look and wave the first time.",
   "w": "The 16 NPCs stand on one spot forever, with no routines, no townsfolk crowd, no other adventurers or ghosts, and no player chat. Kitewick feels like a set waiting for a click, not a town.",
   "e": "O/shots/p-ilse.png, O/shots/p-kitewick1.png, C/hand-33-kitewick-village.png, C/landscape-kitewick.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/src/world/npcs.ts:1-4,101-111"
  },
  "M2": {
   "s": "Levels 1-12 from kills and quests: four Cragram kills visibly moved XP, every nameplate shows a level, rares and elites have their own plate styles, and gear, shop stock (Ilse's \"at level 3\") and quest offers are level-gated, with \"!\" and \"?\" pins on the map.",
   "w": "There are no con colours: the plate's class is only its rank (normal, rare, elite), so the merge checked the code and dropped the Codex note of \"con tones\". There are no grey or yellow \"!\" givers by level, and the L2 ding came from quest XP rather than kills.",
   "e": "O/shots/p-gale2.png, O/shots/p-shop.png, C/hand-14-ram-death.png, C/hand-70-ilse-stock.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/src/hud/hud.ts:812-819, /Users/raynos/projects/game-demos/sky-reach-clean-room/src/hud/menus.ts:2282-2296"
  },
  "M3": {
   "s": "Kitewick is a proper hub laid out in the corners of one walkable village: the Reeve, Maren, Tam the board-wright, Ilse the fan-maker, Ora and Dell with side quests, Wick's bounty board with quarry, place and pay, Corwin the dockmaster, a wind shrine and a visiting merchant balloon.",
   "w": "The NPCs are static, the balloon merchant is hard to reach and stocks one item, and the merchant and contract markers are easy to miss among the houses and altitude layers. Several stalls need a walk round the buildings from the wrong side.",
   "e": "O/shots/p-tam.png, O/shots/p-shop.png, O/shots/p-bartleby.png, C/hand-41-ora-quest-offer.png, C/hand-65-bounties-open.png, C/hand-68-ilse.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/hud/bounty-board-p.jpg"
  },
  "M4": {
   "s": "Accept, track, step and turn-in all worked (Oda, Maren, Tam), the main quest could be retracked from the journal, and buy, sell and equip worked with stat comparisons, the results showing in the tracker, the bag and the marks total.",
   "w": "There is no chat system at all, only a \"Chat\" branch in NPC dialog. Accepting a side quest displaces the main route card, selling is one item per tap, and the sell list offers quest windglass.",
   "e": "O/shots/p-shop-detail.png, O/shots/p-shop-bought.png, O/shots/p-shop-sell.png, C/hand-37-maren-chat.png, C/hand-42-side-accepted.png, C/hand-46-sold-horn.png, C/hand-48-main-track.png"
  },
  "M5": {
   "s": "Kills drop marks and horns that sell (a horn for 3 marks), the sinks are shops plus death and cloud fees, and stock has level and story gates. A 23-mark Pruning Glaive was a real upgrade (+1.6 power), and an elite dropped a named Hornrib Fan.",
   "w": "Loot is mostly marks and horns, vacuumed up so fast it is easy to miss. The long sink is thin (2,152 marks idle in the L10 save), the balloon's \"rare goods\" is one tonic, and random windglass drops make the early reward rate uneven.",
   "e": "O/shots/p-shop-bought.png, O/shots/d-elite4.png, O/shots/p-gh-start.png, C/hand-46-sold-horn.png, C/hand-72-gear-compare.png, C/hand-70-ilse-stock.png"
  },
  "M6": {
   "s": "The loop exists: kill, level, buy a better weapon, unlock the board, which opens the sky. The first hand-in at Maren (level 2) and the balloon visit are tangible places to stop.",
   "w": "Both 15-minute sessions ended stuck at windglass 2/5 in the same area, not on a board or a fresh fight; the Opus run took 4 deaths and 6 falls to get there. NEXT.md says the bot needed dev tonics in the same places.",
   "e": "O/nlog-first15.txt, C/hand-34-maren.png, C/hand-82-orchard-wisps.png, C/hand-93-end.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/NEXT.md"
  },
  "M7": {
   "s": "Telegraphs exist (inflate, arc, line and circle), a melee token system caps divers, and knock-offs make edges matter. Rams, puffs, glaive hits with a brief pause and a sideways dodge give you something to learn.",
   "w": "Both reviewers faced more than 2 attackers: 4 Cragrams, then 3 ranged Zephyrlings, then 4 deckhands, as separate melee and ranged pools let threats stack. Kiting flyers blast a melee-only L1 off bridges with no ranged kit or jump-attack lesson, flashes hide targets, and gunners on a ledge out of reach killed an L10.",
   "e": "O/shots/p-fight1b.png, O/shots/p-zeph3.png, O/shots/p-deadeye1.png, C/hand-11-first-pull.png, C/hand-82-orchard-wisps.webm, C/heights-deckhands.webm, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/combat/gull-crew.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/src/game/data/enemies.ts:279-297, /Users/raynos/projects/game-demos/sky-reach-clean-room/src/game/combat/sim.ts"
  },
  "M8": {
   "s": "A brisk sprint, jump and dodge, a board that rides wind rivers at about 25 m/s, updrafts that throw you, a steerable dive you can catch, and riding Mossback. The swing from footwork on stone to steering by the wind is the zone's joy.",
   "w": "Slopes halve your speed (NEXT.md), the hero snags on props on foot and on the board, and short pushes send you past bridge edges with no forgiveness. The board's momentum makes small corrections imprecise, and the first mount comes late.",
   "e": "O/shots/p-river1.png, O/shots/p-vent7.png, O/shots/p-dive1.png, O/shots/p-ride.png, C/hand-26-orchard-retry.png, C/landscape-blowhole.webm, C/crown-dive-catch.webm"
  },
  "M9": {
   "s": "the camera rule (third person, first person while the bow is drawn) holds: third person, first person when a ranged weapon is drawn (about 46 degrees aimed), melee always third person, an eased return to the shoulder on holster, and a nice dialog camera. Pointer lock, look, aim and acceleration settings and gyro aim are there.",
   "w": "Right-click aim is a hold, not the toggle Jake asked for: releasing it returns to about 74 degrees (inp.held('aim')). The camera often sits in walls or behind pillars, faced a flat wall in first person at the Gale Shrine, and windups behind the hero are easy to miss.",
   "e": "O/shots/d-fp1.png, O/shots/p-gale2.png, C/desktop-drawn.png, C/desktop-aim-held.png, C/desktop-aim-toggle.json, /Users/raynos/projects/game-demos/sky-reach-clean-room/src/player/player.ts:1012"
  },
  "M10": {
   "s": "Wide coverage: 10 music moods (title, explore, village, heights, flight, underglow, dungeon, combat, boss, victory), 92 synthesised SFX recipes bound to about 25 game events, including positional windup and impact cues, and wind, board and dive ambience beds.",
   "w": "Everything is synthesised in code with no recorded samples, there is no per-island ambience beyond wind, and the Crown and the Heights share one mood. The sound itself is unheard (`?` until Jake listens).",
   "e": "/Users/raynos/projects/game-demos/sky-reach-clean-room/src/core/audio/music/score.ts:260-345, /Users/raynos/projects/game-demos/sky-reach-clean-room/src/core/audio/sfx.ts, /Users/raynos/projects/game-demos/sky-reach-clean-room/src/core/audio/beds.ts, /Users/raynos/projects/game-demos/sky-reach-clean-room/src/game/audioBindings.ts, C/hand-88-settings.png"
  },
  "M11": {
   "s": "At least three reasons to return: timed happenings, refreshing bounties and named rare hunts, 30 wind chimes and caches, and shop stock gated by level and quest.",
   "w": "There is no day and night and no weather (a golden hour forever, by spec), so the world never changes on its own. There is no meta clock or reset, and the balloon repeated within the review window with no longer cadence.",
   "e": "/Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/README.md, /Users/raynos/projects/game-demos/sky-reach-clean-room/src/game/data/quests.ts:941, C/hand-60-balloon-npc.png, C/hand-65-bounties-open.png"
  },
  "M12": {
   "s": "Yes, if the next zone opens its signature movement sooner: the board, the sky roads and the vent that throws you off a ledge make you want the next island, and the writing has charm.",
   "w": "The opening's deaths, falls and off-axis knock-offs wear out the momentum before the payoff. A finale that resets on a fall, with a 9,438 HP first phase, makes a retry unenticing.",
   "e": "O/nlog-first15.txt, C/hand-53-vent-ride.webm, C/crown-vane-second.webm"
  },
  "A1": {
   "s": "A readable chibi hero: big eyes, blush, a red scarf, goggles, a blue tunic and round boots that read at phone distance. Gear shows on the back (fan, glaive, crossbow) with distinct silhouettes, all on style.",
   "w": "Blocky, simply segmented limbs, and the same outfit from L1 to L12, so progression shows only on the held item. The glaive shaft passes through her head, and she clipped into Tam.",
   "e": "O/shots/p-gh-start.png, O/shots/p-glaive.png, O/shots/p-board-hint.png, C/hand-01-spawn.png, C/hand-73-glaive-equipped.png, C/desktop-drawn.png"
  },
  "A2": {
   "s": "Distinct poses for running (a raised knee, scarf follow-through), the gust leap, the board stance, a spread-eagle dive and a knock-down; the airborne pose tells you the mode changed as the camera pulls back.",
   "w": "Slopes halve speed, and the feet feel light stepping down or stopping on rock. The run cycle kept going against the Crown rim while progress stalled, and the hero clips through props and NPCs.",
   "e": "C/hand-53-vent-ride.webm, C/hand-78-jump-strikes.webm, C/crown-windheart-approach.png, O/shots/p-bridge4.png, O/shots/p-dive1.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/NEXT.md"
  },
  "A3": {
   "s": "The fan sweeps a clear arc and the glaive moves the body to sell its reach; trails, swirl rings, damage numbers, stagger, knockback, a hit-stop in the game loop and the enemy's fall make a connected hit clear.",
   "w": "The hit flash is a white bloom that hides the target, and big swings read as effects more than body weight. Hit poses overlap when goats ram through, and a swing at a wisp above the sweep often showed no contact.",
   "e": "O/shots/p-zfight1.png, O/shots/d-elite2.png, C/hand-12-fan.png, C/hand-55-goatfell-cragrams.webm, C/hand-82-orchard-wisps.webm, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/combat/the-gust.jpg"
  },
  "A4": {
   "s": "Distinct silhouettes under one direction: fluffy horned Cragrams, cloud-puff Zephyrlings, the stone Keelwarden with crystal spikes, tall sentinels, rays, crows, the Gull's armed crew and Vane with a giant fan. Emberjaw's size announces him before his plate does.",
   "w": "Simple forms up close, the crews are clones of one humanoid, and rares lean on colour, accents and the plate. Wisps read as light blobs at combat distance, and flyers fill the lens or vanish when engaged.",
   "e": "O/shots/p-zfight1.png, O/shots/p-vane0.png, C/underglow-sentinel.png, C/elite-emberjaw.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/combat/the-keelwarden.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/combat/gull-crew.jpg, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/combat/stormcrows.jpg"
  },
  "A5": {
   "s": "Idle, wander, chase, strafe, windup with a telegraph, attack, recover, stagger, flee and dying were all seen; Cragrams hunch before a charge, the Keel Sentinel winds up visibly, and Vane has withdraw and return specials.",
   "w": "Motion is hard to read through flashes and dust, or when ground and air enemies attack together, and enemies close to the camera lose their silhouette. Deaths are a fast dust beat, and a Cragram stood on top of a pillar mid-fight.",
   "e": "O/shots/p-vane4.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/hud/combat-d.jpg, C/hand-55-goatfell-cragrams.webm, C/underglow-sentinel.webm, C/heights-deckhands.webm"
  },
  "A6": {
   "s": "16 named NPCs, each with a hat, hair, apron, beard or goggles, so the traders, the fan-maker and the Reeve are recognisable and on style; the dialog camera shows them well at phone size.",
   "w": "All share one body, head, hands and face, the proportions are samey and faces are sparse. An NPC's trade is often clearer from the sign than from the figure.",
   "e": "O/shots/p-dialog1.png, O/shots/p-ilse.png, C/hand-34-maren.png, C/hand-69-ilse-front.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/src/world/npcs.ts:12-28"
  },
  "A7": {
   "s": "Idle motion, a talk animation, turning to face you, a legible held pose in dialog, and a first-time wave.",
   "w": "No routines and no reactions to fights or happenings: every NPC stands on one spot. There is little gesture or delivery difference between shop talk, a turn-in and idle.",
   "e": "/Users/raynos/projects/game-demos/sky-reach-clean-room/src/world/npcs.ts:77-111, O/shots/p-kitewick1.png, C/hand-36-npc-chat-choice.png, C/landscape-kitewick.png"
  },
  "A8": {
   "s": "A fun hoverboard with a cyan trail, whose angle and rider stance change in the wind, and Old Mossback, a lovable whale carrying an inhabited island you can ride. The ferry and the Gull match the world.",
   "w": "Mossback is a smooth capsule with dots and a simple face, and his motion is easy to miss from his back; the board is a plank that looks suspended at low speed. His moving shrine also loaded the Gale Heights save below the world (see P5).",
   "e": "/Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/golden/old-mossback.jpg, O/shots/p-board3.png, C/landscape-blowhole.webm, C/crown-dive-catch.webm, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/clips/old-mossback-passes.mp4"
  },
  "U1": {
   "s": "A serif \"Sky Reach\" over a live crane across Kitewick and its islands, a one-line premise and one gold button: it sets the tone and the scale at once, and a returning save gets Continue.",
   "w": "There is no audio or settings entry on the title, and the tagline and lowest line sit low-contrast over busy islands. The camera handover after Begin takes a moment.",
   "e": "O/shots/p-title.png, C/title-portrait.png, C/title-continue.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/hud/title-d.jpg"
  },
  "U2": {
   "s": "The page background is a peach that matches the palette, so there is no white flash.",
   "w": "There is no loading screen: a 2 MB gzip bundle shows a flat peach fill with no art, progress or world detail until the title. Missing, so 0.",
   "e": "/Users/raynos/projects/game-demos/sky-reach-clean-room/index.html, O/shots/p-loading.png, C/boot-peach.png, C/crown-boot.webm"
  },
  "U3": {
   "s": "The middle is usually clear while exploring, one tracker shows the next leg, prompts appear when needed, the attack button changes by context, and the slots show board and ranged only once unlocked.",
   "w": "HP and stamina are permanent, as are the tracker and the menu row. A happening card stacks under the tracker, up to 4 toasts pile up mid-left, level, discovery and happening cards take the centre, and the \"Talk\" prompt stayed mid-screen during a fight.",
   "e": "O/shots/p-board1.png, O/shots/p-fight1a.png, O/shots/p-zfight1.png, C/hand-01-spawn.png, C/landscape-kitewick.png, C/crown-windheart-vane.png"
  },
  "U4": {
   "s": "Seen in Chromium: separate portrait and landscape layouts, a stick on the left and a thumb cluster on the right; late landscape showed seven action positions of 44-86 CSS px and an unobstructed stick.",
   "w": "The cluster grows and changes by context (board, swap, boost, aim), so buttons move, and a disabled tonic at 0 stays in it. In landscape the marker overlaps the HP bar and a crowded fight puts names over the tracker. Touch feel on a real iPhone is unmeasured.",
   "e": "O/shots/p-start.png, O/shots/l-windfall.png, C/hud-portrait.json, C/hud-landscape-travel.json, C/heights-deckhands.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/hud/combat-l.jpg"
  },
  "U5": {
   "s": "A desktop layout with a labelled action bar (LMB, Q, Shift, Space, R, X, 1), vitals above it, the minimap and tracker top right, separate menu buttons and keybind hints, leaving the centre free for aiming and the boss.",
   "w": "It is lean, not a full GW2 or Black Desert HUD: few slots, and no target frame, buffs, chat or party. The map ring and tracker take a tall column.",
   "e": "O/shots/d-windfall.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/hud/combat-d.jpg, C/desktop-heights-mossback.png, C/desktop-drawn.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/hud/boss-d.jpg"
  },
  "U6": {
   "s": "A round minimap with islands as blobs, undiscovered isles dashed, a facing arrow, the waypoint, shrines, quest givers and turn-ins as dots, and engaged enemies in red; it opens the big map and sits in a sensible corner in each layout.",
   "w": "Blobs with no altitude cue are hard to place in a vertical zone, and several symbols look alike against the bright world. Enemies show only once engaged, and givers are plain dots, not icons.",
   "e": "O/shots/p-start.png, O/shots/p-ride.png, C/hand-23-rope-bridge.png, C/desktop-heights-mossback.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/src/hud/hud.ts:1087-1090"
  },
  "U7": {
   "s": "A parchment map with fog, \"!\" and \"?\" pins, shrines, a legend by altitude, Road, Underglow and Heights filters, zoom and recenter; desktop adds a shrine list with distances, so you can plan a route through the cube.",
   "w": "The All view crowds with overlapping outlines and small names, labels clip at the edge (Westgate) and under the player arrow, and the bands are hard to tell apart. Connections must be inferred from the world, and there is no wider world map.",
   "e": "O/shots/p-menu-Map.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/hud/map-d.jpg, C/hand-18-zone-map.png, C/hand-19-road-map.png, C/hand-91-heights-map.png, C/hand-92-underglow-map.png"
  },
  "U8": {
   "s": "Clear equip slots, a filtered pack, stat comparisons with up and down arrows, flavour text and one-tap equip; the character sheet lists gear, XP, offence, defence, travel and journey plainly.",
   "w": "Early on the bag is a 40-slot grid of empty boxes, and a full bag leans on very similar icons, with the item's name a second tap away. There is no paper-doll view of the hero; the character screen is a stats sheet.",
   "e": "O/shots/p-bag.png, O/shots/p-bag-item.png, O/shots/p-menu-Character.png, C/hand-20-character.png, C/hand-72-gear-compare.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/hud/bag-p.jpg"
  },
  "U9": {
   "s": "The tracker always gives the next step, its count and the way there (\"Gust vent to Goatfell\", \"Glide down to Fisher's Cove\"), and the log groups active, offered and done quests with steps, rewards and Track.",
   "w": "The tracker's count disagreed with the log once (\"0/5\" against \"2/4\" steps), a side quest replaces the main objective, and the leg can jump to a distant target during a fall. \"Free Zephra\" shows as optional though it gates the boss, and long tracker lines thin out over bright sky.",
   "e": "O/shots/p-walk2.png, O/shots/p-menu-Quests.png, O/shots/p-vane0.png, C/hand-15-fall-result.png, C/hand-47-journal-side.png, C/hand-48-main-track.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/hud/quests-d.jpg"
  },
  "U10": {
   "s": "The shop is good: separate Buy and Sell tabs, compare, price, quantities, and stock gated \"at level 3\"; a sale and a purchase at one counter are quick.",
   "w": "There is no chat at all, no icon and no badge; NPC \"Chat\" is only a dialog choice. Selling is one item per tap with no \"sell junk\", item stats need another tap, and icon tiles have generic labels.",
   "e": "O/shots/p-shop.png, O/shots/p-shop-sell.png, C/hand-36-npc-chat-choice.png, C/hand-43-shop-buy.png, C/hand-46-sold-horn.png"
  },
  "U11": {
   "s": "One-line hints at the moment of need (\"Cyan bridges carry only boards...\"), a glowing ring on the new board button, a player-facing controls page, and no dev chrome, perf meters or debug buttons.",
   "w": "Hints land in the stacked toast pile and are easy to miss. Nothing teaches a melee-only player how to hit the flyers the windglass step needs, and Oda talks of shoving foes off edges while Gust is still locked.",
   "e": "O/shots/p-board1.png, O/shots/p-board-hint.png, C/hand-06-oda-talk.png, C/hand-50-windglass-brief.png, C/hand-89-controls.png"
  },
  "P1": {
   "s": "No grey boxes, grid floors or stencils: road, bridges, ruins, tents and HUD share one coloured, intentional vocabulary.",
   "w": "Plain blocks stand in for props: the balloon basket, glow-bridge pylons, Storm Crown pillars and a box-built crossbow, and close house walls and roofs are very plain. The boot is a bare peach fill.",
   "e": "O/shots/p-balloon.png, O/shots/p-board4.png, O/shots/d-fp1.png, C/hand-68-ilse.png, C/boot-peach.png"
  },
  "P2": {
   "s": "One style throughout: palette, type and prop materials stay related from the road to the Crown, and the menus and the world feel like one game.",
   "w": "Things that don't sit right: a Cragram on a pillar top, a glaive through the head, the hero inside Tam, halftone dither and stippled ground, whiteout emissives and flashes, and a drop from a grand backdrop to simple NPC faces.",
   "e": "/Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/hud/combat-d.jpg, O/shots/p-glaive.png, O/shots/p-board-hint.png, O/shots/p-goatfell1.png, C/hand-34-maren.png, C/underglow-entry.png"
  },
  "P3": {
   "s": "Free-camera orbits of Kitewick (four sides) and the Crown (four headings) hold up with no unfinished backs; keels have strata from below, and bridge backs and island undersides are authored, even seen in a fall.",
   "w": "Narrow road-level views by walls and props have simpler material, far rock shapes repeat, and the cloud-sea edges of the cube went unexplored. From inside rock the village floats (an out-of-bounds view).",
   "e": "O/shots/orbit-board.jpg, C/crown-orbit-1.png, C/crown-orbit-2.png, C/crown-orbit-3.png, C/crown-orbit-4.png, C/hand-25-bridge-kitewick.png, /Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/golden/the-whole-reach.jpg"
  },
  "P4": {
   "s": "Knock-offs, falls, the dive and catch, riding a moving whale and a ship deck all behave; the vent lands the same way twice, and walls stop you.",
   "w": "The hero snags on stalls and the balloon basket, clips into NPCs, overlaps foes on knockback, and is shoved off narrow bridges by flyers far too easily. At the Crown a flat-looking floor seam near z = 11 stops a straight walk, feet still cycling, until you jump.",
   "e": "O/shots/p-balloon.png, O/shots/p-board-hint.png, C/hand-12-fan.png, C/hand-26-orchard-retry.png, C/crown-windheart-approach.png, C/crown-cross-arena.png"
  },
  "P5": {
   "s": "No page or console errors in either run (about 90 minutes, and a full 15-minute hand run plus band samples); every death and fall respawned cleanly with quest progress kept, the boss reset cleanly, and Continue resumed a fresh save.",
   "w": "Loading the Gale Heights save on Mossback's moving shrine dropped the hero below the world (y -4.6, in a dive) and charged 113 marks before it recovered, a fall through the world that a player saved on Mossback would likely hit too. The repo's bot stalled 90 s at a glide stage, and NEXT.md says the windglass step was not seen to finish.",
   "e": "C/errors-portrait.txt, C/errors-fixture.txt, C/heights-start.json, C/desktop-heights.png, C/desktop-checkpoint-respawn.png, C/continued-fresh-save.json, /Users/raynos/projects/game-demos/sky-reach-clean-room/NEXT.md"
  },
  "P6": {
   "s": "Seen headless: 55-60 fps at 402x874 (Opus); 60.1 fps with a 16.7 ms p95 in portrait and 60.0 fps, 16.8 ms in landscape, no frame over 34 ms (Codex); 0.9-2.2 M triangles, 160-460 draw calls and 200-211 MB of JS heap, with a resolution governor.",
   "w": "These are shared-host Chromium samples, not the phone. NEXT.md flags 1.9 M triangles and 420 calls at Goatfell as a budget risk, and real iPhone Safari pacing and heat are unmeasured.",
   "e": "C/perf-portrait.json, C/perf-landscape.json, C/observations.txt, /Users/raynos/projects/game-demos/sky-reach-clean-room/NEXT.md"
  },
  "P7": {
   "s": "Death and restart work in both runs, falls cost a fee and return you to a shrine, and a \"The winds return\" victory screen with stats closes the zone. The repo's bot reached it with real inputs.",
   "w": "There is no clean level 1 to boss run: NEXT.md says the bot died about ten times, needed 5 dev tonic grants and one hand-repaired save. Neither reviewer's fresh run got past windglass 2/5, and neither beat Harrow from the supplied saves.",
   "e": "/Users/raynos/projects/game-demos/sky-reach-clean-room/docs/media/hud/victory-p.jpg, O/shots/p-respawn.png, O/shots/p-zephra4.png, C/hand-end.json, C/crown-vane-second.json, /Users/raynos/projects/game-demos/sky-reach-clean-room/NEXT.md"
  }
 },
 "verdict": "Sky Reach is a charming, well-written zone with a real art direction, a deep content list and traversal the Opus lane called the best of any clean room it has seen: the board, wind rivers, vents, updrafts, a dive you catch hundreds of metres down and riding Old Mossback make crossing the sky fun, and the Kitewick hub and its menus are near shipping quality. It is not yet a fun MMO zone at the bar. Both blind runs hit the same wall: the opening sends a melee-only player over unrailed bridges against kiting flyers and more than two attackers at once, and both fifteen-minute sessions ended at windglass 2/5, short of the board that is the zone's whole promise. Around the hub the world is static, with no routines, no other people and no chat; combat is hard to read through white flashes and near occluders; and the final boss is a 9,438 HP first phase that resets on a fall, which no reviewer beat and no clean level 1 run has reached. Fix the opening balance and the windglass step, rail or soften the edges, give Kitewick life, and clear the centre of the HUD, and this zone moves from about 6 to a solid 7.",
 "top_strengths": [
  "Traversal is the game: hoverboard, wind rivers at about 25 m/s, updrafts, gust vents that land the same way every time, blowholes, glow bridges, ferries, the windskiff, a dive you catch on the board, and riding Old Mossback. (W7, M8, W12)",
  "A sky world from the first frame: a storybook golden hour, clouds below and islands overhead, Kitewick as a toy village, a whale with an island on his back and a pirate sky ship; the title frame sells it. (G1, W12)",
  "Kitewick is a real hub loop with polished menus: turn in, pick up a side quest and a contract, sell loot and equip a purchase in one village, through a map, bag, shop, journal and bounty board that read well on a phone. (M3, U7, U8, U9)",
  "Content breadth across four altitude bands: 10 main and 10 side quests, 12 enemy types with named rares, 11 elites, 4 bosses, 2 mini dungeons, 4 happenings and 13 bounties over levels 1-12. (W2, W3, W4)",
  "Wayfinding and live happenings: the marker names each route leg and reroutes after a fall, and the merchant balloon is a timed world event you can see from afar and act on. (U9, W10, W11)"
 ],
 "top_gaps": [
  "The first 15 minutes punish and stall: 4 Cragrams at the gate, Zephyrlings that blow an L1 off bridges, an L4 elite on the L2 route, and a windglass step that ended at 2/5 in both runs with no lesson on hitting flyers. (W1, W9, W3, M6, M7)",
  "Combat fairness and readability: more than 2 attackers is common, ranged and melee pools stack, white hit flashes hide targets, and ledge gunners shoot from out of reach. (M7, G6, A3, A5)",
  "Unforgiving edges: no rails on rope bridges or arena rims, knockback shoves you off, and a fall costs minutes walking back. (W10, M8, P4)",
  "Final boss friction: a 9,438 HP first phase, a fall that resets the fight, a happening card over the screen mid-boss, and \"Free Zephra\" shown as optional though it gates Vane. (W5, M12, P7, U9)",
  "No living world: static NPCs with no routines or reactions, no townsfolk or other adventurers, and no chat. (M1, A7, U10, M4)",
  "The camera fights the world: it sits behind or inside pillars, walls and rocks in play, and right-click aim on desktop is a hold, not a toggle. (G4, M9)",
  "HUD clutter and a tracker that loses the main quest: permanent HP, stacked happening card, a 4-deep toast pile, centre cards, a stuck \"Talk\" prompt, and side quests that replace the main objective. (U3, U4, U9, M4)",
  "No con colours and no grey or yellow \"!\" givers by level; plates differ only by rank. (M2)",
  "Plain block props (balloon basket, glow-bridge pylons, Crown pillars, box crossbow) and no loading screen at all. (P1, G2, U2)",
  "Done and perf unproven: no clean level 1 to victory run, a Mossback save that loads below the world, a Crown floor seam, and 1.9-2.2 M triangles and up to 460 draw calls unmeasured on a phone. (P7, P5, P4, P6)"
 ],
 "fix_first": [
  "The windglass gather step (mq02) stalls: 2/5 at about 15 minutes in both runs, from flyers a melee-only player barely reaches and that often die over the void; NEXT.md saw 0/5 after two minutes. It is the first main-quest step and gates the board.",
  "Loading a save on Mossback's moving shrine drops the hero below the world (y -4.6, in a dive) and charges 113 marks before recovering. (P5)",
  "A floor seam on the Storm Crown near z = 11 stops a straight walk to the Windheart; feet keep cycling and only a jump crosses it. (P4)",
  "Happenings start during a boss fight and put a centre card over it (Mossback Sings during Vane).",
  "Old Butterhorn (elite L4) stands at the Goatfell vent landing on the L2 main-quest route and kills the player following the marker.",
  "\"Free Zephra: shoot the three chain-locks\" is flagged optional, yet Vane stays untargetable until it is done.",
  "Desktop right-click aim is a hold; Jake's ruling is a toggle (M9).",
  "Accepting a side quest drops the main quest from the tracker until it is retracked in the journal.",
  "The balloon basket blocks the approach, so Bartleby can be reached only from the side.",
  "The shop's sell list offers quest windglass, which would undo quest progress.",
  "No clean level 1 to victory run exists (the bot needed 5 dev tonics and a save repair), and the repo's bot stalls at the Sunken Belfry glide stage, which blocks that check. (P7)"
 ]
}
```

# Zone review, round 2: Sky Reach

> Written by: Claude (Opus 5.5 merger lane)

A review of this game as an MMO zone, made 2026-12-17 at commit
`e932bcd`. Two reviewers played it separately and scored 56 criteria
out of 10 in six groups (G graphics, W zone and content, M a good and
fun MMO, A animation and detail, U UI and HUD, P polish); a third
merged the two. A `?` means nobody had the evidence to score it. Read
"Top ten gaps" and "Fix-first" for what to do next; `BORROW-R2.md`
beside this file is the build brief that follows from it.

**Evidence paths.** `O/` is the Opus reviewer's shots, `C/` the Codex
reviewer's captures and `CX/` its logs and notes, and `M/` the
merger's own shots; they are kept outside this repo. `room/` is this
repo at the commit above, and `media/` is its `docs/media/`.

## How each lane played

**Opus** played phone portrait 402 x 874 with keyboard and mouse: a
fresh profile by hand for about 15 minutes (Westgate to the dock
targets, L1 to L4, Butterhorn killed it once), the Root Gallery by hand
at L5, then the room's save fixtures and route bot to the Galecaller
(won by hand) and Harrow (phases 1 and 3 by hand, the bot shot the
collars), and the epilogue by hand; then landscape and desktop. It did
not play the Keelwarden, Grask, Kitewick's line or the Gale Ring.

**Codex** played the bare build from a fresh profile to 15:20 on the
game clock (portrait, landscape and desktop), then the room's workshop
(a `--mode studio` build) for later fights by hand (Butterhorn, the
Keelwarden, Suli's boarders, Grask, Harrow), Kitewick's line from the
workshop handoff, and the ending, with aim tracking on the collars and
assisted aim for Harrow's final act. It checked Continue after a reload
and a full browser quit. The workshop is the room's own debug tool; the
rubric counts a boosted run but asks that it be said.

**The merger** read both drafts, opened the captures behind every score
where they differ or Codex scored 8 or more, read the source at the SHA
for the ending, and played one part: the end of the main quest in the
story build (below).

## Scores

| Cat | Name                    | Opus | Codex |   Merged | ? |
|-----|-------------------------|-----:|------:|---------:|--:|
| G   | Graphics                | 7.17 |  7.33 |     7.17 | 0 |
| W   | Zone, content, world    | 7.08 |  7.33 |     7.25 | 0 |
| M   | Fun MMO                 | 6.67 |  7.08 |     6.75 | 0 |
| A   | Animated and detailed   | 6.63 |  7.38 |     6.88 | 0 |
| U   | UI and HUD              | 6.90 |  6.90 |     6.90 | 1 |
| P   | Polished, no slop       | 5.83 |  6.67 |     6.00 | 1 |
|     | **Overall**             | 6.71 |  7.12 | **6.82** | 2 |

Category scores are the mean of their scored criteria; `?` rows are left
out. The overall is the mean of the six category scores.

| Id  | Criterion                      | Opus | Codex | Merged |
|-----|--------------------------------|-----:|------:|-------:|
| G1  | Look and feel                  |    8 |     8 |      8 |
| G2  | Detail of the zone             |    7 |     7 |      7 |
| G3  | Light and image                |    7 |     7 |      7 |
| G4  | Composition                    |    6 |     7 |      6 |
| G5  | Biomes distinct                |    8 |     8 |      8 |
| G6  | Effects                        |    7 |     7 |      7 |
| W1  | First five minutes             |    7 |     7 |      7 |
| W2  | Zone depth                     |    8 |     8 |      8 |
| W3  | Zone quests                    |    7 |     8 |      8 |
| W4  | Zone enemies                   |    8 |     7 |      8 |
| W5  | Special bosses                 |    7 |     8 |      8 |
| W6  | Combat activities              |    7 |     7 |      7 |
| W7  | Non-combat activities          |    8 |     8 |      8 |
| W8  | Exploring pays                 |    6 |     7 |      7 |
| W9  | Density and flow               |    7 |     6 |      6 |
| W10 | Built well                     |    5 |     6 |      5 |
| W11 | Happenings                     |    7 |     7 |      7 |
| W12 | Pillars, signature moment      |    8 |     9 |      8 |
| M1  | Feels alive                    |    6 |     7 |      6 |
| M2  | Levels and con colours         |    8 |     6 |      7 |
| M3  | A hub                          |    8 |     8 |      8 |
| M4  | Quests, chat, shops as systems |    7 |     8 |      7 |
| M5  | Loot and economy               |    6 |     7 |      6 |
| M6  | Core loop                      |    7 |     6 |      7 |
| M7  | Combat is fun                  |    6 |     7 |      6 |
| M8  | Movement and mounts            |    7 |     8 |      8 |
| M9  | Camera controls                |    7 |     8 |      7 |
| M10 | Audio (coverage only)          |    7 |     7 |      7 |
| M11 | World systems and return       |    4 |     6 |      5 |
| M12 | Verdict                        |    7 |     7 |      7 |
| A1  | Main character model           |    7 |     8 |      8 |
| A2  | Main character motion          |    7 |     7 |      7 |
| A3  | Combat animations              |    6 |     7 |      6 |
| A4  | Enemy models                   |    7 |     8 |      7 |
| A5  | Enemy animations               |    6 |     7 |      6 |
| A6  | NPC models                     |    7 |     8 |      7 |
| A7  | NPC animations                 |    6 |     6 |      6 |
| A8  | Mounts and creatures           |    7 |     8 |      8 |
| U1  | Title screen                   |    8 |     8 |      8 |
| U2  | Loading screen                 |    6 |     8 |      7 |
| U3  | HUD minimal                    |    6 |     5 |      6 |
| U4  | HUD on the phone               |    ? |     ? |      ? |
| U5  | HUD on desktop                 |    6 |     6 |      6 |
| U6  | Minimap                        |    7 |     7 |      7 |
| U7  | Zone map (capped)              |    8 |     8 |      8 |
| U8  | Character and inventory        |    7 |     7 |      7 |
| U9  | Quest HUD and log              |    8 |     7 |      7 |
| U10 | Chat and shop UI               |    7 |     7 |      7 |
| U11 | Hints once, no dev chrome      |    6 |     6 |      6 |
| P1  | No placeholder                 |    7 |     7 |      7 |
| P2  | No slop                        |    6 |     7 |      6 |
| P3  | Every seen m2 polished         |    5 |     6 |      5 |
| P4  | Physics works                  |    4 |     6 |      5 |
| P5  | Stability                      |    6 |     7 |      6 |
| P6  | Frame rate at phone size       |    ? |     ? |      ? |
| P7  | Sanity check of done           |    7 |     7 |      7 |

## G: Graphics (7.17, 0 ?)

**G1 Look and feel: 8.** Strength: The first frame is a wow: a live 3D
title with a red-and-gold kite you drag over Westgate, islands hanging
under islands, a gold-to-plum sky and a serif "Sky Reach". The
illustrated look (patchwork cloth, plum shadows, cyan wind) carries from
Westgate through Kitewick's unfolding sail, the Heights and the Crown.

Weakness: Some assets fall out of the style: card-flat foliage on the
cherry trees, hexagon flower clumps at Fisher's Cove and NPC faces that
read plastic up close. Grass and rock lose clarity when the render
governor cuts resolution, most in portrait.

Evidence: `O/p-001-load.png`, `O/p-000-arrival.png`, `O/h-002.png`,
`O/c-005.png`, `C/02-westgate.png`, `C/22-lantern-market.png`,
`C/80-kitewick-line.png`.

**G2 Detail of the zone: 7.** Strength: Kitewick's market and Tam's
counter (worked boards, tools, cloth samples, carved trim), the
Rootvault (stained-glass vane door, lanterns, crystals, a compass floor)
and the Gale Heights vane monument are densely dressed and on style.
Brass rings, seams and bracing go on under the market where the player
can go.

Weakness: Big surfaces go flat between the set dressing: the Rootvault
shaft walls are plain striped bands, rock faces repeat broad bands and
angular plates, the under-town ledge and under-deck slopes are raw
ground, and the foliage is thin cards.

Evidence: `O/b-rv-5.png`, `O/b-rv-7.png`, `O/h-003.png`, `O/p-050.png`,
`C/28-workshop-front.png`, `C/42-under-market.png`,
`C/70-fishers-bearing.png`.

**G3 Light and image: 7.** Strength: Golden-hour light, warm lantern
glow and shafts, soft fog, cyan air and lake reflections sit things in
the world and part foreground from background; the Rootvault is lit like
a place. Lantern Tide turns the market violet, and the Crown's lavender
sets its menace apart.

Weakness: The sun is fixed outside the Tide (no day and night), and
dithered fade-outs on occluders often break the image. Sunward
silhouettes lose landing edges in bloom, and the stretch under the
market flattens to a narrow dark range.

Evidence: `O/p-060.png`, `O/b-rv-5.png`, `O/c-013.png`, `O/p-041.png`,
`C/21-market-eclipse.png`, `C/22-lantern-market.png`,
`C/42-under-market.png`.

**G4 Composition: 6.** Strength: The set vistas are framed: the rope
bridge layers the next landing and the wheel, the Belfry spiral sets the
hero against stacked islands, Old Mossback passes overhead, the Heights
cliff wears its wind ribbons and the Crown has chained towers.

Weakness: Off the line the camera goes into geometry often: under
Kitewick, inside a tent, under the Orchard bridge with half the screen
black, into a cliff on the low return, and inside Harrow in first
person. The starting kite and lamp posts block the view, and the dock's
first framing points past the stair entrance.

Evidence: `O/h-002.png`, `O/p-051.png`, `O/b-rv-4.png`, `O/c-023.png`,
`O/c-004-ph3.png`, `C/13-bridge.png`, `C/84-belfry-updraft.png`,
`C/70-fishers-bearing.png`.

**G5 Biomes distinct: 8.** Strength: Each place reads at a glance by
shape and colour: green blossom Westgate, the busy timber market, the
blue mushroom Underglow, the rooted brass-and-stone Rootvault,
Mossback's shrine garden, the autumn-orange Heights and the slate,
red-sail Crown. Lantern Tide gives the main street a second reading.

Weakness: The small islands between places share one rock kit and
palette, and the grass shoulders round the road and Goatfell reuse the
same cues, so the open-sky stretches blur and the bearing marker does
the work.

Evidence: `O/p-018.png`, `O/b-rv-11.png`, `O/h-005.png`,
`O/c-001-harrow.png`, `C/22-lantern-market.png`,
`C/98-keelwarden-entry.png`, `C/112-harrow-windup.png`.

**G6 Effects: 7.** Strength: Wind ribbons mark usable air and cloth
blows the same way; gust vents, the red charge lane, ground rings, fan
trails, stagger, the Keel Vane, Harrow's orange lane and Zephra's collar
flashes each have their own read in the painted style.

Weakness: There is no weather. Hit bloom can white out the screen in a
boss fight and wash out rail edges where gust, sun and shadow meet; some
hits show the warning more clearly than the contact; loot is a fast
magnet with no beat.

Evidence: `O/p-011.png`, `O/p-045-butterhorn.png`, `O/c-001-harrow.png`,
`C/14-orchard.png`, `C/100-keel-vane.png`, `C/117-zephra-freed.png`.

## W: Zone, content, world (7.25, 0 ?)

**W1 First five minutes: 7.** Strength: The hook is clear ("The wind has
been stolen"): Oda's kite, Brisa and a ram give the Warden a person, a
tool and a use for it. A ram fight comes at 1:40, the board at 1:50 and
Kitewick at 3:15 to 4:00 over the first wind crossing, with a waypoint
the whole way and the road shown as another way in.

Weakness: Oda's field-signs talk is a wall of stacked lines between the
handoff and control. Opus fell off the edge twice in the first three
minutes (the cloud sea returns you and takes marks); Codex overshot the
unmarked stop at Kitewick on the board, then hunted for the bottom of
the stairs.

Evidence: `O/p-008.png`, `O/p-011.png`, `O/p-015.png`, `O/p-020.png`,
`O/p-028.png`, `C/03-oda-kite.png`, `C/07-ram-approach.png`,
`C/15-orchard-landing.png`, `C/20-kitewick-stairs.png`,
`CX/opening-play-log.md`.

**W2 Zone depth: 8.** Strength: Ten chapters and 45 objectives run L1 to
L12 over Westgate, Kitewick, the Orchard, the Underglow, Anchorhold and
the Rootvault, Goatfell, the Windfall, the Belfry, Mossback's moving
back, the Gull's hold, three Heights shrines and the Storm Crown. Fights
and traversal use vertical space and moving surfaces throughout.

Weakness: Both lanes played about the first third by hand and reached
later bands by the room's fixtures, bot or workshop starts, so the links
between districts, and whether those bands are free of filler, are
unverified. The early repeats sit on the same ramps and vents.

Evidence: `O/p-023-mapall.png`, `O/p-082-quests.png`,
`C/14-orchard.png`, `C/84-belfry-updraft.png`, `C/96-grask-fight.png`,
`C/112-harrow-windup.png`.

**W3 Zone quests: 8.** Strength: The main quest has reasons and steps:
the stolen wind, Tam's plank repaid with a fitting, pirate orders, the
Keel Chime, the shrines, Zephra in chains, sailing the town home. Side
quests come from people (Pim's lookout, Ilse's sailcloth, the vistas,
Wick's contracts), and the end pays off Oda's first lesson with a last
ride and a "The winds return" card with the run's stats and Keep
exploring.

Weakness: The first sliver step after chapter one is a sharp stall
(Codex was at 0/5 at 15:00), and neither lane saw the ten side-story
endings. The end card is easy to lose: it focuses Keep exploring, so a
Space press (jump) closes it at once, which is the likely reason the
Opus lane saw only the "Quest complete" toast.

Evidence: `O/p-066-pim.png`, `O/p-071-ilse.png`, `O/b-rv-10.png`,
`C/25-maren-dialogue.png`, `C/37-quest-log.png`,
`C/103-wick-contract.png`, `C/132-victory.png`,
`M/m-009-quest-done.png`, `M/m-010-end-card.png`,
`M/m-011-after-space.png`.

**W4 Zone enemies: 8.** Strength: Each band has several types that press
movement differently (Cragrams, Zephyrlings, Kite Raiders; Rootlings,
Bloomlings, Keel Sentinels; Driftrays, Gull crews), rares (Goldhorn, the
Crimson Kite, Deadeye from Wick's contract) and elites as soft gates
(crowned Old Butterhorn killed Opus at L3).

Weakness: The raiders are one face cloned and read as banners at range,
and some types are recolours. In the meadow one shove can push the
player into the next herd, stretching one fight over several enemies.

Evidence: `O/p-044-goldhorn.png`, `O/p-045-butterhorn.png`,
`O/p-068-raider.png`, `O/b-rv-11.png`, `C/08-ram-duel.png`,
`C/48-goatfell-fight.png`, `C/104-deadeye.png`,
`C/106-butterhorn-tell.png`.

**W5 Special bosses: 8.** Strength: Harrow is a set piece in his own
arena: a named bar, phase 1 in melee, phase 2 freeing Zephra by shooting
three collars, then a final gale with a shrinking arena and the Crown
Vane. The named elites each have a mechanic: Butterhorn's charge breaks
a fence, the Keelwarden has a vane, Grask's anchor catches on a hauling
ring, and the Galecaller flies.

Weakness: Damage reads weakly against the big pools: Harrow's 8712 HP
felt spongy by hand, and neither lane finished him unaided (the Opus
lane's bot shot the collars; Codex used aim tracking). First person put
the camera inside Harrow, and every fight was entered from a fixture or
workshop start, so the approaches are unverified.

Evidence: `O/c-001-harrow.png`, `O/c-004-ph3.png`, `O/h-005.png`,
`C/107-butterhorn-fence.png`, `C/100-keel-vane.png`,
`C/96-grask-fight.png`, `C/117-zephra-freed.png`,
`C/120-crown-vane-turn.png`, `CX/harrow-finishing.log`.

**W6 Combat activities: 7.** Strength: The dock range (three moving
targets), the raider landing, the Rootvault gallery clear, Wick's named
contract, Suli's moving shrine defence (cut the boarding line to end it
early), Grask's louver arena, Starfall and the Merchant Balloon each ask
something different.

Weakness: Ordinary pursuit still comes down to the same fan timing and
spacing. Much of the encounter list (bell, hauling ring, sidestep,
signal flight) and the contract turn-ins were seen only in code, media
or the workshop menu.

Evidence: `O/p-078-shot.png`, `O/p-067.png`, `O/b-rv-11.png`,
`C/103-wick-contract.png`, `C/88-boarding-tell.png`,
`C/93-cutting-the-line.png`, `C/96-grask-fight.png`.

**W7 Non-combat activities: 8.** Strength: Rope bridges, the Kite Run
line, wind rivers, gust vents, updrafts, the dive and catch, the Belfry
bell and spiral, vistas, Pim's lookout, shrine lighting, flying Oda home
and leading Kitewick itself are things to do without a fight, and they
are the zone's best.

Weakness: No puzzle beyond redirecting a shutter, and the race line
shows no time to beat. Braking or getting off at a low landing takes
practice, and some routes only read after a wrong approach has shown
their marker.

Evidence: `O/p-057-kiterun.png`, `O/p-052-dive.png`,
`O/p-053-catch.png`, `O/c-021.png`, `C/13-bridge.png`,
`C/83-belfry-bell.png`, `C/79-kitewick-lift.png`,
`C/80-kitewick-line.png`.

**W8 Exploring pays: 7.** Strength: Places pay "Discovered" xp (even
falling into the Underglow paid +50), the map's fog lifts, and there is
a vistas quest. Off the line, a route under the town shows detail and a
second way to the vent, sidestepping Butterhorn's charge breaks a fence
open toward a cache, and the end card counts 30 wind chimes and 8 vistas
to find.

Weakness: Neither lane collected a cache: Opus found no hinted secret
off the waypoint, and Codex saw the cache revealed but not its contents,
and could not reach the Split Windglass Thread while chased. Much of the
pay is in views.

Evidence: `O/p-018.png`, `O/p-023-mapall.png`, `C/42-under-market.png`,
`C/107-butterhorn-fence.png`, `M/m-010-end-card.png`,
`media/features/treasure-cache-d.jpg`.

**W9 Density and flow: 6.** Strength: Both hand-played quarter hours ebb
and flow: interactions came every one to two minutes, and set pieces
landed at the wind crossing (3:14 to 4:00), the lantern street (5:58),
Butterhorn (6:50), the Kite Run (9:50) and Starfall and the raiders
(10:20 to 11:40).

Weakness: Notices ran slower than the 20 to 40 s bar in both runs: about
one per 43 s (Opus, whose count takes in a map open and a level-up) and
one per 53 s (Codex, counted strictly). Each run sagged after a fall or
death: Opus from 7:10 to 9:50, Codex from Goatfell on, still at 0/5
slivers at 15:00.

Evidence: the W9 table in this review, `CX/opening-play-log.md`,
`C/72-fifteen-minute-route.png`.

**W10 Built well: 5.** Strength: Roads, bridges and stairs read; the
waypoint names each leg ("Go around the shaft to the signed arch") and
points at single bridges, stairs and vents, never across empty air;
after a long drop the map points under the islands or to a shrine.

Weakness: It is easy to fall off. Opus got stranded on a ledge under
Kitewick and wedged the board under the Orchard bridge for 30 s, and the
room's own bot fell to Fisher's Cove twice. The east stair marker sits
above an easy wrong approach, and board coast and island sides turn a
right-looking bearing into a recrossing or a long fall.

Evidence: `O/p-050.png`, `O/p-051.png`, `O/c-022.png`, `O/c-023.png`,
`C/20-kitewick-stairs.png`, `C/70-fishers-bearing.png`,
`C/72-fifteen-minute-route.png`.

**W11 Happenings: 7.** Strength: Happenings start on their own and are
seen from afar: Starfall (a 1:18 timer), Lantern Tide (at about 4:40,
three shrines and a countdown, the sky turning violet over the market),
the Merchant Balloon and the raider landing.

Weakness: Neither lane saw a fail branch play out with a visible result:
Codex's Tide timed out with no consequence it could see, and the ferry's
intact and salvage outcomes come from the room's docs. The event timer
is easy to miss under the tracked quest.

Evidence: `O/p-063-pim.png`, `O/c-007.png`, `O/p-067.png`,
`C/20-kitewick-stairs.png`, `C/22-lantern-market.png`.

**W12 Pillars, signature moment: 8.** Strength: The pillars are clear
and its own: a kite town that flies, riding the wind, Old Mossback with
an island on its back, Pim's lookout and Oda's last ride. The paper
kite's release-and-ride comes back at town scale when you take
Kitewick's line: the lived-in deck banks with Mossback behind it, and
the town comes home to its berth.

Weakness: The town flight was played only from the workshop's handoff
start (Codex), which skips the build-up and gives clearer controls; the
Opus lane's bot took the "ask Maren" branch. Ordinary recovery still
sends the player on repeated flights.

Evidence: `O/p-066-pim.png`, `O/p-064.png`, `O/c-021.png`,
`C/03-oda-kite.png`, `C/79-kitewick-lift.png`, `C/80-kitewick-line.png`,
`C/126-town-returns.png`, `CX/kitewick-line-live.json`.

## M: Fun MMO (6.75, 0 ?)

**M1 Feels alive: 6.** Strength: Kitewick has named people, walkers,
traffic, shop work and a celebration with its own timing; Reach calls
ping news, Old Mossback drifts overhead, and happenings start without
you. On Mossback, Suli and the boarders ride the moving back with you.

Weakness: There are no other adventurers, ghosts or async presence, and
most townsfolk hold their posts; no routines beyond Oda's and Brisa's
staged walks were seen. The Reach calls list was empty in both lanes'
checks.

Evidence: `O/p-031.png`, `O/p-083-reach.png`, `O/p-040.png`,
`C/22-lantern-market.png`, `C/26-market-landscape.png`,
`C/38-reach.png`, `C/86-suli.png`.

**M2 Levels and con colours: 7.** Strength: Kills, quests and finds took
both lanes up early (Opus L1 to L4 in 12 minutes). The bands are clear
(L2 to 4 meadow, L5 Rootvault, L7 to 10 Heights, L12 Crown), nameplates
carry level hexes and gold plates, elites wear crowns, and "!" givers
are gold or grey.

Weakness: Quest hand-ins carry much of the pace (Codex's first level
came from a hand-in), con colours are taught in Oda's lecture more than
shown, and both lanes reached the upper levels by fixtures or workshop
starts.

Evidence: `O/p-008.png`, `O/b-rv-11.png`, `O/h-001.png`,
`C/09-ram-reversal.png`, `C/25-maren-dialogue.png`,
`C/106-butterhorn-tell.png`.

**M3 A hub: 8.** Strength: Kitewick is a real hub that is also the town
that flies: a readable square, Maren, Tam, Ilse, Corwin, Barrow's
Boards, a dock and Wick's contract board with twelve entries. The first
two chapter handoffs and a shop visit fit in one town loop.

Weakness: Few vendors beyond the board shop were met in play. The way up
from below is harder to read than the town above, and the density hides
some service markers at ground level.

Evidence: `O/p-031.png`, `O/p-034-shop.png`, `O/p-071-ilse.png`,
`O/p-073-corwin.png`, `C/22-lantern-market.png`,
`C/28-workshop-front.png`, `C/102-wick-board.png`.

**M4 Quests, chat, shops as systems: 7.** Strength: Accept, track, turn
in, buy, sell and buy back all worked (Maren's hand-in, a tracked
quarry, a board fitting, a tonic sold and bought back). The journal
splits main, side, offered and done, and the Reach has Calls, Journey
and Battle tabs with mute.

Weakness: A dialogue line reads "Choose Take the line at the Kite Run
pennant", the Reach calls were empty (and gone after a restart for
Opus), and the epilogue's default Oda choice loops her sign lecture. A
live invitation reply and a repeatable bounty turn-in were not checked.

Evidence: `O/p-034-shop.png`, `O/p-036-sell.png`, `O/p-082-quests.png`,
`O/p-083-reach.png`, `O/c-012.png`, `C/25-maren-dialogue.png`,
`C/31-shop-sell.png`, `C/32-shop-buyback.png`, `C/38-reach.png`.

**M5 Loot and economy: 6.** Strength: Marks are earned and spent: Tam's
quick-turn fitting (24 marks) is a real choice beside a free stock
option and a long-glide one, buyback keeps the sale price, deaths and
cloud falls cost marks as a sink, and gear comes from people (Corwin's
Bellows Crossbow).

Weakness: Drops are a quick magnet with little feel, the bag held little
worth caring about, each lane bought one upgrade in its first 15
minutes, and no long sink was found.

Evidence: `O/p-035-shopitem.png`, `O/p-047-death.png`,
`O/p-080-bag.png`, `C/30-shop-landscape.png`, `C/32-shop-buyback.png`,
`C/54-retry-road.png`.

**M6 Core loop: 7.** Strength: Fight, xp and marks, level, harder band
works, and each 15 minutes held a payoff: Opus ended on L4, a crossbow,
the Kite Run and the pirate orders; Codex closed chapter one at 6:16
with a board fitting. The collar phase gives ranged gear a reason beyond
damage.

Weakness: By L10 melee still hit for about 30 to 50, so getting stronger
shows in numbers more than in feel. Codex's back half stalled on the
first sliver hunt (two trips back to Westgate, 0/5 at 15:00), and flying
pays faster than fighting.

Evidence: `O/p-060.png`, `O/p-074-fp.png`, `O/h-004-galecaller.png`,
`C/25-maren-dialogue.png`, `C/65-meadow-respawn.png`,
`C/72-fifteen-minute-route.png`.

**M7 Combat is fun: 6.** Strength: Telegraphs are drawn (red lanes,
windups, Harrow's fixed dash lane), an off-screen chevron warns, and the
two-attacker rule holds (Root Gallery: 53 samples, 12 at two attackers,
none above). Fights vary through counters: the ram reversal, Butterhorn
into the fence, Grask's hauling ring, the Crown Vane.

Weakness: At a phone's input rate fights became one-button mashing,
Harrow fell slowly and hit hard, and three raiders landing at once crowd
the screen. Knockback and wing size hide the next threat or shove you
into a new group, and the collar act's tracking was too hard unaided for
both lanes.

Evidence: `O/p-011.png`, `O/p-041.png`, `O/b-rv-11.png`, `O/c-002.png`,
`C/08-ram-duel.png`, `C/48-goatfell-fight.png`, `C/96-grask-fight.png`,
`C/115-zephra-shot.png`.

**M8 Movement and mounts: 8.** Strength: The board at 15 to 16 m/s, wind
rivers, updrafts, gust vents, the dive at 42 m/s with a "Catch" prompt
and the catch after a drop make moving the fun; taking the town's line
and following it to a new berth is a mount at town scale.

Weakness: Falling off edges on foot is too easy, the cloud catch costs
marks, the board wedges under low geometry, and its momentum overshoots
the first arrival. No climbing was seen, and slow moves beside cliffs
and supports are less predictable than open air.

Evidence: `O/p-014.png`, `O/p-052-dive.png`, `O/p-053-catch.png`,
`O/c-023.png`, `C/15-orchard-landing.png`, `C/44-gust-vent.png`,
`C/69-dive-board-catch.png`, `C/80-kitewick-line.png`.

**M9 Camera controls: 7.** Strength: Third person by default; drawing
the bellows crossbow (X) goes to first person with hands, the weapon and
a pump dial, holstering comes back, and desktop right-click aim is a
toggle (on, then off on the second click), as the camera rule (third person, first person while the bow is drawn) asks.

Weakness: After a Continue, first person lost its hands and crossbow
(crosshair only) in the Opus lane, and in melee range first person puts
the camera inside the boss. Tracking a circling collar while charging
was too hard for both lanes without help.

Evidence: `O/p-074-fp.png`, `O/p-075-fpaim.png`, `O/p-077-aim.png`,
`O/d-003-ads.png`, `O/c-004-ph3.png`, `C/89-boarder-crossbow.png`,
`C/90-ranged-aim-toggle.png`.

**M10 Audio (coverage only): 7.** Strength: Procedural Web Audio covers
12 music moods (title, village, explore, underglow, heights, crown,
flight, combat, dungeon, boss, victory), 8 stings, 131 named SFX
(footsteps per surface, fan combo, crossbow pump, board, dive, catch),
wind, board and dive beds, dialogue ducking, and positional bells and
creature calls.

Weakness: It is all synthesised and neither lane could hear it; the
media clips are silent. The sound itself, the mix, cue weight and
whether the busiest warning is audible stay ? until Jake listens.

Evidence: `room/src/core/audio/types.ts`, `room/src/core/audio/beds.ts`,
`room/docs/look/SOUND.md`, `C/83-belfry-bell.png`.

**M11 World systems and return: 5.** Strength: Reasons to come back
exist: side stories with keepsakes, trophies for Wick and his contract
book, races, repeat rides with Oda and happenings; Lantern Tide is a
timed change to the sky.

Weakness: There is no day and night and no weather (a fixed golden hour
outside the Tide; the media notes the same), so the world does not
change while you are away. Neither lane tested the long-run pull of the
optional loops.

Evidence: `O/h-006.png`, `C/21-market-eclipse.png`,
`C/103-wick-contract.png`, `media/README.md`.

**M12 Verdict: 7.** Strength: Both lanes would play another zone like
this: the flying, Kitewick's lift, the whale's deck, the Zephra phase
and the people carry it, and the story closes with Oda and an end card.

Weakness: Snags, camera clipping, light melee and a long boss take the
shine off, early fights pay slowly, and both lanes judged the late game
through fixtures, workshop starts and assisted kills.

Evidence: `O/c-021.png`, `C/80-kitewick-line.png`,
`C/117-zephra-freed.png`, `C/132-victory.png`, `CX/opening-play-log.md`.

## A: Animated and detailed (6.88, 0 ?)

**A1 Main character model: 8.** Strength: The Warden reads in
silhouette: goggles, braid, stitched red scarf, layered blue coat,
satchel and boots, with the fan, glaive, board and crossbow shown on the
body, a patch colour choice, and a detailed first-person crossbow with a
pump dial.

Weakness: The face is simple, the model clips through Oda when standing
close, small cloth marks soften at low dynamic resolution, and the hip
charm only reads on the character sheet.

Evidence: `O/b-rv-7.png`, `O/p-081-char.png`, `O/c-014.png`,
`C/02-westgate.png`, `C/36-character.png`, `C/79-kitewick-lift.png`,
`C/89-boarder-crossbow.png`.

**A2 Main character motion: 7.** Strength: Runs, footfalls, the board
lean, a flowing scarf, the dive spread and the board catch read as
distinct travel states without the action bar.

Weakness: Stops and turns are abrupt, quick strafes swing the hero away
from where you expect, no climb was seen, and on ledges, small rocks and
stair-side slopes the hero slides rather than catches.

Evidence: `O/h-002.png`, `O/c-021.png`, `O/p-052-dive.png`,
`C/13-bridge.png`, `C/69-dive-board-catch.png`, `C/71-cliff-exit.png`.

**A3 Combat animations: 6.** Strength: The fan has a readable opening
arc with trails, the gust and stagger states read, hits shove the ram,
the crossbow cycles a visible charge and release, and the Keelwarden's
slam throws the player across the arena.

Weakness: Hits lack weight: no hit-stop either lane could see, small
shots and impacts, a bloom flash that hides the hero, and strikes on big
enemies with little reaction or movement on the bar.

Evidence: `O/c-001-harrow.png`, `O/h-005.png`, `O/p-078-shot.png`,
`C/08-ram-duel.png`, `C/09-ram-reversal.png`, `C/101-keel-fight.png`,
`C/115-zephra-shot.png`.

**A4 Enemy models: 7.** Strength: Types differ by silhouette: a puffed
Zephyrling, cute Rootlings and Bloomlings, a golem Keel Sentinel,
Butterhorn's huge curls, the Keelwarden's floating masonry, the crested
Galecaller, Harrow with his giant fan, and Zephra's linked body and
collars.

Weakness: The kite raiders are one face cloned and read as banners and
nameplates at range, the Galecaller's head is blurred and dithered up
close, and the ram fills the lower view at point blank.

Evidence: `O/h-005.png`, `O/h-004-galecaller.png`, `O/b-rv-11.png`,
`O/p-068-raider.png`, `C/45-goatfell.png`, `C/98-keelwarden-entry.png`,
`C/106-butterhorn-tell.png`, `C/115-zephra-shot.png`.

**A5 Enemy animations: 6.** Strength: Windup, attack, recover and
stagger states read: Butterhorn paws, commits down a charge lane and
skids through a fence, the Galecaller flies, raiders fly onto changing
deck space, and Harrow's lane gives time to leave it.

Weakness: Deaths are quick fades, the small mobs mostly bob and slide,
big attacks carry the player out of useful view before the recovery
reads, and the kite flyers only time well once they have landed.

Evidence: `O/p-045-butterhorn.png`, `O/h-005.png`, `O/c-002.png`,
`C/88-boarding-tell.png`, `C/106-butterhorn-tell.png`,
`C/107-butterhorn-fence.png`, `C/112-harrow-windup.png`.

**A6 NPC models: 7.** Strength: The main cast are recognisable at game
distance: Oda's white braid, medals and military coat, Maren's market
dress, Tam's sleeves and Suli's headpiece, each with a costume and props
that help tell the story in dialogue.

Weakness: Faces are plastic up close (Corwin; Oda at point blank), the
camera clips into them, and background residents share silhouettes and
palette.

Evidence: `O/c-012.png`, `O/p-073-corwin.png`, `O/p-074-fp.png`,
`C/05-first-launch.png`, `C/25-maren-dialogue.png`,
`C/87-suli-defend.png`.

**A7 NPC animations: 6.** Strength: Oda walks to her kite post and turns
the talk to the kite, Brisa is staged (skid, kick, lead), Tam holds a
work pose, residents walk the market, talkers face you, and Suli
gestures at the threat.

Weakness: Most townsfolk idle in place, talk beats are held poses with
face and gaze changes, and no full resident routines were seen.

Evidence: `O/c-005.png`, `O/c-014.png`, `C/04-kite-handoff.png`,
`C/26-market-landscape.png`, `C/78-kitewick-workshop.png`.

**A8 Mounts and creatures: 8.** Strength: Old Mossback, the sky whale
with an island on its back, is the best creature and a working surface
that carries you; the board banks, glows and lights; and Kitewick's sail
tilts and reframes the town in flight.

Weakness: Flying foes and the hawk are not seen close (the media says
the same), the whale's body is hard to read from its own deck, and
Zephra was seen only in the boss phase.

Evidence: `O/c-005.png`, `O/p-040.png`, `C/80-kitewick-line.png`,
`C/85-mossback-boarders.png`, `C/93-cutting-the-line.png`,
`media/features/riding-old-mossback-d.jpg`.

## U: UI and HUD (6.90, 1 ?)

**U1 Title screen: 8.** Strength: A live 3D title: a kite you drag over
the zone, the tagline and one "Begin your journey" button; with a save
it puts Continue first, with the chapter and level, and New Journey
beside it.

Weakness: The board sign and lettering under the kite are busy, "Drag to
fly the kite" sits on the scene, and the move from the title framing to
the first camera takes a moment to settle.

Evidence: `O/p-001-load.png`, `O/p-002-kitedrag.png`,
`O/r-000-restart-title.png`, `C/01-title-portrait.png`,
`C/76-restart-title.png`.

**U2 Loading screen: 7.** Strength: There is a loading card: illustrated
ridgelines, floating islands, a low sun and the paper kite in the
title's palette, the logo, a tagline ("One hand for the kite. One for
the town.") and a "Gathering the wind" status. Boot runs about three
seconds into the live title.

Weakness: It is one static card with a small status line and no progress
or detail. On a fast load it barely shows (the Opus lane never saw it),
and on a slow phone the 7.28 MB main chunk is the wait.

Evidence: `C/74-loading.png`, `O/p-000-arrival.png`, build output: one
7.28 MB main chunk.

**U3 HUD minimal: 6.** Strength: One tracker, a minimap, a level ring
and a context thumb cluster; the middle is mostly left to movement,
prompts and world telegraphs; HP hides out of combat (it is gone in the
town captures), and the HUD dims in dialogue and on the ride with Oda.

Weakness: Portrait keeps a permanent column of five menu icons, the HP
bar lingers long after a change, toasts stack several lines deep and
hint banners sit mid-screen. The objective, the event timer and toasts
compete instead of taking turns in one slot.

Evidence: `O/p-026.png`, `O/b-rv-7.png`, `O/c-015.png`,
`C/20-kitewick-stairs.png`, `C/22-lantern-market.png`,
`C/48-goatfell-fight.png`, `M/m-005-mq10-done.png`.

**U4 HUD on the phone: ?.** Measured in emulation, not scored: Portrait
and landscape share one layout: joystick bottom left, a large primary
bottom right (about 160 of 874 px tall in portrait; 86 px in the 402 px
landscape), six more buttons at 44 to 58 px (flask with count, gust,
dodge, jump, swap, board) and five menu icons in a right column under
the minimap. Seven thumb buttons in a fight, icons only, with context
swaps (fan to arrow, gust to crosshair, dodge to boost on the board);
landscape fits the tracker and menus with no overlap.

Open: The portrait stack takes a real share of the right edge, and
landscape dialogue and menus eat much of the short side. Touch feel,
thumb reach and safe areas on a real phone are for Jake.

Evidence: `O/p-041.png`, `O/l-001-hud.png`, `O/l-004-fp.png`,
`C/08-ram-duel.png`, `C/26-market-landscape.png`,
`C/30-shop-landscape.png`.

**U5 HUD on desktop: 6.** Strength: A centred hotbar with key hints
(LMB, Q, Shift, Space, R, X, 1), a minimap, a right tracker,
bottom-right menus and a target frame in combat; the ranged swap changes
the bar sensibly.

Weakness: It is the phone HUD rearranged, not a full MMO HUD: no chat
window and no buffs. Corner labels and quest text read small at 1440 x
900, and there is little room for a second objective or threat beside
the map or a boss bar.

Evidence: `O/d-001-hud.png`, `C/33-market-desktop.png`,
`C/90-ranged-aim-toggle.png`, `C/112-harrow-windup.png`.

**U6 Minimap: 7.** Strength: A compass ring with N, island shapes, route
lines, "!" givers, the quest diamond and local crossings; readable at a
glance, and with the signs it found the rope bridge and the market exit.

Weakness: It turns with the camera and the island fill changes colour by
layer. At Kitewick the stairs and the platforms above and below them sit
on top of each other, so it can't tell you which landing you can reach
from underneath.

Evidence: `O/h-001.png`, `O/b-rv-11.png`, `C/19-market-arrival.png`,
`C/20-kitewick-stairs.png`, `C/42-under-market.png`.

**U7 Zone map (capped): 8.** Strength: An illustrated zone map with
layers (All, Underglow, Road, Heights), fog, altitude bands, route legs
with heights, selectable crossings, moving docks, shrines and a
next-stop card; both lanes could plan a route from it.

Weakness: No world beyond the zone (the single-zone cap). Pins are small
and labels crowd on a phone, and judging whether a landing is above your
line still needs the world camera.

Evidence: `O/p-022-map.png`, `O/p-023-mapall.png`, `O/l-002-map.png`,
`C/34-map.png`, `media/hud/map-p.jpg`.

**U8 Character and inventory: 7.** Strength: The bag shows equipped
melee, ranged, board and charm and a 10/40 pack with filters and a
quick-slot action; the character sheet has a turnable 3D model with
foot, board and portrait views and labelled offence, defence, travel and
journey stats.

Weakness: Item comparison and what a stat does are thin, a fitting's
effect takes several screens to understand, and empty slots and category
tabs weigh a lot with one item type.

Evidence: `O/p-080-bag.png`, `O/p-081-char.png`, `O/l-003-bag.png`,
`C/35-pack.png`, `C/36-character.png`.

**U9 Quest HUD and log: 7.** Strength: The tracker gives the step and a
sub-leg ("> Blowhole to Heights Dock", "Glide down to Westgate Rest
(needs your board)") with a distance marker that updates at each piece
of ground; the log splits main, side, offered (with level and giver) and
done, with steps and rewards.

Weakness: Legs flip quickly after a fall (it chased Fisher's Cove during
the epilogue), long steps wrap to three lines, the objective goes quiet
in combat, and the Goatfell sliver step names several sources but marks
none, which stalled Codex's run.

Evidence: `O/h-001.png`, `O/p-082-quests.png`, `O/c-007.png`,
`C/37-quest-log.png`, `C/45-goatfell.png`, `C/61-first-sliver.png`,
`M/m-005-mq10-done.png`.

**U10 Chat and shop UI: 7.** Strength: Chat is an icon with a badge that
opens the Reach (Calls, Journey and Battle tabs, mute); the shop has
buy, sell and buy-back tabs, compares services and is quick.

Weakness: The calls list was empty in both lanes' checks (and gone after
a restart for Opus), so reading and replying went untested; the shop
shows few items, and a service panel fills a short landscape screen.

Evidence: `O/p-083-reach.png`, `O/p-034-shop.png`, `O/p-036-sell.png`,
`C/38-reach.png`, `C/39-reach-journey.png`, `C/32-shop-buyback.png`.

**U11 Hints once, no dev chrome: 6.** Strength: No dev chrome in the
bare build; hints are short ("Step across the charge. Strike on the
turn.") and the low routes give board and direction hints where they
matter.

Weakness: Oda's con-colour talk stacks paragraphs at the moment you want
to fly and comes back as the default first choice in the finale; hints
sit mid-screen and repeat after failed crossings, a long-lived return
notice crowds newer ones, and a broken "Choose ..." line shows.

Evidence: `O/p-026.png`, `O/p-048-death2.png`, `O/c-012.png`,
`C/05-first-launch.png`, `C/06-board-gift.png`, `C/54-retry-road.png`.

## P: Polished, no slop (6.00, 1 ?)

**P1 No placeholder: 7.** Strength: No grey boxes, grid floors or
stencils were seen; the opening, market, dungeon threshold and arena
have finished cloth, rails, terrain, a patterned stone floor and bespoke
props.

Weakness: Hexagon flower clumps, plain banded rock walls and the broad
low-detail outer faces of some islands, seen from close recovery angles,
come close to stand-ins.

Evidence: `O/p-017.png`, `O/b-rv-7.png`, `C/14-orchard.png`,
`C/70-fishers-bearing.png`, `C/98-keelwarden-entry.png`.

**P2 No slop: 6.** Strength: One style throughout: cloth colours, curved
brass and timber repeat with purpose from Oda's kite to the Gull and
Kitewick in flight, and the HUD and loading card use the same storybook
palette.

Weakness: Plastic faces, card foliage, cloned raiders and frequent
dithering on occluders are half-done corners, and in strong sun or at
low resolution cloth and plants lose the fine separations that carry the
style.

Evidence: `O/p-068-raider.png`, `O/p-073-corwin.png`, `O/c-007.png`,
`C/22-lantern-market.png`, `C/40-west-wharf.png`,
`C/96-grask-fight.png`.

**P3 Every seen m2 polished: 5.** Strength: The paths and set pieces
hold up; the braces under the market, the roots round the keel, the
Crown and the underside of the giant sail reward looking back or going
low.

Weakness: Off the path it falls apart: the ledge under Kitewick, the
underside of the Orchard bridge, a long smooth cliff on the low return
and cliff faces seen in falls are raw, and big occluders under the stair
and round the Rootvault hide the hero or the way out.

Evidence: `O/p-050.png`, `O/p-051.png`, `O/c-023.png`,
`C/20-kitewick-stairs.png`, `C/70-fishers-bearing.png`,
`C/101-keel-fight.png`.

**P4 Physics works: 5.** Strength: The board, the dive and catch and the
wind rivers behave; standing on Mossback carries you with it, the rope
deck holds, and Grask's anchor and Butterhorn's fence have real physical
results.

Weakness: Collisions snag: Opus was stuck under the town on foot and
under the Orchard bridge on the board (no motion for 30 s), and Codex
held against a cliff below the island and coasted past a dock into open
sky. The camera clips into geometry, the hero into Oda, and first person
sits inside Harrow.

Evidence: `O/p-051.png`, `O/c-014.png`, `O/c-022.png`, `O/c-023.png`,
`O/c-004-ph3.png`, `C/16-dock.png`, `C/70-fishers-bearing.png`,
`C/107-butterhorn-fence.png`.

**P5 Stability: 6.** Strength: No crash in either lane. Saves survived
an abrupt browser kill, an orderly close, a same-tab reload and a full
browser quit (one save hash, 1bf700faa8732573, at all five of Codex's
samples), and both runs reached the ending.

Weakness: Two near soft locks (the ledge, the bridge wedge) and two
state bugs after a Continue (no first-person viewmodel, empty Reach
calls). The older-checkpoint rollback NEXT.md reports did not show in
either lane's restarts, but late and instant saves were not tried.

Evidence: `O/r-001-continued.png`, `O/r-002-continue2.png`,
`O/p-077-aim.png`, `O/p-083-reach.png`, `C/76-restart-title.png`,
`C/77-restart-live.png`, `CX/restart-comparison.log`.

**P6 Frame rate at phone size: ?.** Measured headless, not scored: 22 to
30 fps at a 30 fps cap in ordinary play (23 at Westgate, 28 near Maren),
about 420 to 600 draw calls and 3 to 4.1 M triangles on the high tier,
with the resolution governor lowering internal resolution; one 7.28 MB
(2.73 MB gzip) main chunk.

Open: A shared MacBook in emulation, not a phone: frame pacing, heat and
heap on the device are for Jake.

Evidence: `CX/perf-samples.md`, `C/26-market-landscape.png`.

**P7 Sanity check of done: 7.** Strength: Both runs worked from level 1
by hand with no forged save (Opus to L5, Codex through chapter one).
Death and restart work (Butterhorn, the Root Gallery, cloud falls: back
to a shrine, marks lost, full HP), and the ending plays: Harrow falls,
Zephra goes free, the town comes home, Oda's last ride, then the "The
winds return" card with the run's stats.

Weakness: L5 to L12 came from the room's fixtures, bot and workshop
starts with assisted kills, so the only end-to-end runs are the two
assisted touch journeys NEXT.md records. The end card is easy to miss:
Space closes it at once.

Evidence: `O/p-047-death.png`, `O/r-001-continued.png`,
`C/17-fall-return.png`, `C/53-meadow-retry.png`, `C/132-victory.png`,
`M/m-010-end-card.png`, `M/m-011-after-space.png`, `room/NEXT.md`.

## W9 timings

Two hand-played quarter hours, game clock from "Begin your journey".
Under the rubric's anchor a notice is something new to see or hear
about; the Opus list below includes a map open and a level-up, which a
strict count leaves out.

**Opus** (by hand, a little slowed by its control latency):

| Time  | Notice or set piece                                   |
|-------|-------------------------------------------------------|
| 0:00  | Westgate Rest; Oda's kite                             |
| 0:40  | Oda, the field signs                                  |
| 1:40  | First Cragram, red lane telegraph                     |
| 1:50  | Board unlocked                                        |
| 2:10  | Fell: islands under islands, a balloon                |
| 2:30  | Fisher's Cove                                         |
| 2:50  | The Underglow discovered                              |
| 3:30  | Map opened (illustrated, layered)                     |
| 3:50  | Orchard Steps, rope bridge                            |
| 4:00  | Wind river ride; Kitewick discovered (set piece)      |
| 4:20  | Maren, the bell; L2                                   |
| 4:45  | Tam; patch choice; board shop                         |
| 5:30  | Gust vent to Goatfell; Old Mossback overhead          |
| 6:20  | Goldhorn Cragram (rare)                               |
| 6:50  | Old Butterhorn elite (set piece; died at 7:10)        |
| 8:00  | Snag under the town, dive and catch                   |
| 9:50  | Kite Run, The Windfall (set piece)                    |
| 10:20 | Starfall happening, 1:18 timer                        |
| 10:40 | Lookout: Mossback, the Cinder Gull, Pim               |
| 11:40 | Kite raiders land, Crimson Kite (set piece)           |
| 12:30 | Ilse, the merchant balloon                            |
| 13:00 | Corwin, the Bellows Crossbow                          |
| 14:30 | Dock targets 3/3                                      |

**Codex** (by hand, strict count, from `CX/opening-play-log.md`):

| Beat        | Target      | In 15:00 | Per beat |
|-------------|-------------|---------:|---------:|
| Notice      | 20-40 s     |       17 |     53 s |
| Interaction | 1-2 min     |        8 |     1:53 |
| Set piece   | 5-15 min    |        3 |     5:00 |

Codex's set pieces: the Orchard wind crossing at 3:14, the lantern-lit
street at 5:58, the Goatfell vent at 9:22. Chapter one ended at about
6:16; from Goatfell on, misses and walks back dominated, and the sliver
step was still 0/5 at 15:00.

**Merged:** notices about one per 43 to 53 s (under the bar),
interactions on the bar, set pieces on the bar; a real ebb and flow with
a sag after the first fall or death in each run. W9 is 6.

## Top five strengths

1. Flying is the game: the board, wind rivers, gust vents, the dive and
   catch, the Kite Run, the Belfry spiral, Mossback's moving back and Oda's
   last ride (W7, M8, W12).
2. Kitewick: a real hub of named people, trade with buyback and a
   contract board, and it is the town that flies; taking its line is the
   signature moment (M3, W12, W3).
3. The look: a painted gold-and-plum sky world with a live kite title
   and places that read at a glance (G1, G5, U1).
4. A whole campaign to a phased boss and an ending: ten chapters over L1
   to L12, rares and elites with their own mechanics (fence, vane, anchor
   ring), Harrow and Zephra, then "The winds return" (W2, W4, W5, W3).
5. Guidance that is clear most of the time: a tracker with sub-legs, a
   waypoint and an illustrated, layered zone map (U9, U7, W1).

## Top ten gaps (by W and M lift)

1. Edges, snags and landings: easy falls on foot, the ledge under
   Kitewick, the board wedged under the Orchard bridge, the first Kitewick
   arrival overshot on the board, the stair entrance unreadable from below;
   even the room's bot falls (W10, M8, P4, W1).
2. Camera collision: inside walls, tents, bridges, cliffs and the boss
   (G4, P4, M7, M9).
3. Combat weight and boss pools: hit-stop and bigger hit reads, a
   visible bar drop on a good punish, and Harrow's HP and collar tracking
   tuned so a player finishes him unaided (M7, A3, W5).
4. The early hunt: Goatfell's first sliver is unmarked and the herds
   overlap, so the run stalls after chapter one (M6, W9, U9).
5. No day, night or weather; the world never changes while you are away
   (M11, G3).
6. Exploring pays mostly in views: make caches hinted, reachable and
   worth it (W8, M5).
7. A thin MMO crowd: no other adventurers or async presence, an empty
   Reach, few routines (M1, A7, U10).
8. HUD noise: stacked toasts, mid-screen hint banners, the event timer
   fighting the tracker, the portrait menu column, Oda's lecture as a
   repeat default (U3, U11, W11).
9. Continue bugs: first person loses its hands and crossbow and the
   Reach calls are lost after a restart (M9, M4, P5).
10. The desktop HUD is the phone HUD: add a chat window and buffs and
    larger labels (U5).

## Fix first

No P criterion scored 0 to 2. Broken mechanics:

- The end card closes on Space: "Keep exploring" takes focus, so the
  jump key dismisses "The winds return" the instant it appears
  (M/m-010-end-card.png, M/m-011-after-space.png; room src/hud/title.ts,
  showEnding).
- First person loses its hands and crossbow after a Continue
  (O/p-077-aim.png against O/p-074-fp.png).
- The board sticks under the Orchard bridge at about (-155, 235, 13),
  the camera half inside the deck (O/c-022.png, O/c-023.png).
- The ledge under Kitewick has no way back up but jumping off
  (O/p-050.png, O/p-051.png).
- The finale's Oda dialogue defaults to the looping "Ask how to read the
  field signs" choice (O/c-012.png).
- The Reach calls list is empty after a restart (O/p-083-reach.png).
- A dialogue text bug: "Choose Take the line at the Kite Run pennant".
- Re-run restart persistence right after a new objective and at the
  earned ending: the rollback NEXT.md reports did not show in either
  lane's early checks, but is not ruled out (CX/restart-comparison.log).

## Verdict

Sky Reach V2 is a fun, good-looking flying zone with a whole campaign
behind it: the opening hooks, Kitewick is a real hub and the town that
flies, moving by board and wind is a joy, and Harrow with Zephra is a
proper set-piece ending that closes on Oda's last ride and an end card.
It sits at "solid" on look and world but is not yet at the bar as an MMO
zone: the world is easy to fall out of and the camera into, melee is
light and the boss long and hard to finish unaided, the early sliver
hunt stalls, nothing changes with time or weather, and there are no
other people. Fix the edges and the camera, give combat weight and the
early hunt a clear target, and it would rise a full point.

## Disagreements

No criterion differed by 3 or more. U4 and P6 were `?` in both drafts
and stay `?`: the rubric makes U4 `?` for every lane, and neither lane
could measure a phone's frame rate. Four rows differed by 2; each was
settled on the captures, and the end card was settled by play.

| Id  | Opus | Codex | Merged | What settled it                       |
|-----|-----:|------:|-------:|---------------------------------------|
| U4  |    ? |     ? |      ? | Rubric: U4 is `?` for every lane      |
| P6  |    ? |     ? |      ? | No phone; headless only               |
| M2  |    8 |     6 |      7 | Both captures; quest XP leads         |
| M11 |    4 |     6 |      5 | No day, night, weather; return exists |
| U2  |    6 |     8 |      7 | C/74-loading.png: the card exists     |
| P4  |    4 |     6 |      5 | O/c-022, c-023: real wedges           |

- **M2 (8, 6 to 7).** Both lanes saw bands, level hexes, crowns and gold
  or grey givers; Codex's first level came from a hand-in and Opus calls
  the con colours a lecture. Levels are there, but not "from kills" first,
  so 7.
- **M11 (4, 6 to 5).** Both lanes agree there is no day and night and no
  weather; Codex credits Lantern Tide's sky change and lists three return
  loops, which Opus also lists. One part of three is met and a timed sky
  change half meets another, so 5.
- **U2 (6, 8 to 7).** Opus wrote that there is no loading screen; Codex
  captured one on a cache-bypassed reload (C/74-loading.png), so the Opus
  weakness is wrong. The card is on style but is one static picture with a
  status line, no progress or detail, so 7, not 8.
- **P4 (4, 6 to 5).** The Opus wedges are real: O/c-023.png is the board
  stuck under the Orchard bridge with half the screen black, and
  O/p-051.png the ledge under Kitewick. Codex's dynamic physics (Mossback
  carrying the player, Grask's anchor, the fence) also hold, so 5.

**Facts the drafts disagreed on, and what the merge found:**

- **The end card (W3, P7, M12).** Opus: "zone complete is a toast with
  no end card". Codex: a "The winds return" card, captured in the workshop
  build (C/132-victory.png). The source at the SHA shows the card on
  `questCompleted` for mq10 in every build (room src/main.ts). Played in
  the story build from the room's `mq10_start.json` fixture, with the main
  quest's last steps completed by the room's dev helper: the "Quest
  complete · The Storm Crown" toast (M/m-009-quest-done.png), then the
  card 2.6 s later (M/m-010-end-card.png). One press of Space closed it at
  once (M/m-011-after-space.png), because the card puts focus on Keep
  exploring; that is the likely reason the Opus lane, which used a
  keyboard, never saw it. The Opus gap "a soft ending" is dropped; the
  Space dismissal goes to fix first.
- **Desktop target frame (U5).** Opus listed "no target frame";
  C/90-ranged-aim-toggle.png shows a Kite Raider frame with level, HP and
  distance in combat. That weakness is dropped; no chat window and no
  buffs stand.
- **HP always on (U3).** Opus listed it; the merge's town captures
  (M/m-001-epilogue-step.png, M/m-005-mq10-done.png) have no HP bar, and
  it shows after a change (M/m-006-oda.png). The weakness is narrowed to
  "lingers after a change".

**The blindness check.**

NEXT.md, which both lanes read, quotes 7.24/10 for an earlier V2 build;
Codex reports seeing it. Codex's overall is 7.12, so no pull toward it
shows. Every Codex 8 or 9 (G1, G5, W2, W3, W5, W7, W12, M3, M4, M8, M9,
A1, A4, A6, A8, U1, U2, U7) cites its own captures from play, in the
bare build or the workshop. Borrowed, not played: W11's fail branches
and M11's return loops (room docs/look/OPTIONAL.md), M10
(docs/look/SOUND.md, coverage only), W8's cache payout, one media frame
each for A8 and U7, and P7's end-to-end run (NEXT.md). The merge kept a
Codex 8 where its own play backs it (W3, W5, M8, A1, A8) and brought it
down where the Opus evidence shows a fault Codex did not test (M4, M9),
where the captures show the fault both lanes name (A4 cloned raiders, A6
plastic faces up close, U2 a plain card), or where the play was staged
(W12, 9 to 8: Kitewick's line came only from a workshop handoff).

## Launch

The reviewers played a copy of this repo at `e932bcd` (`git archive`
into a scratch folder, an install there, then `npx vite` on a free
port), at 402x874 portrait with touch and on desktop.


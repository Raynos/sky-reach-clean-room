# Sky Reach | Astra play review

Independent internal assessment, 17 December 2026. Frozen local production archive `9c70aa4b13f19aa49687f9bb3c8f3175aef1110d`, served at 127.0.0.1 port 5693. The host reported main 576 commits ahead of origin. I tested an isolated snapshot. I did not establish live checkout idleness or origin parity. No push, studio scenes or panel scores.

## Verdict

**I would play the next zone.** The most memorable stretch is gliding back above the town with a courier’s bag and a ticking deadline, spotting the old dock and racing the last yards on foot. The town gives flight a purpose. The cast, painted distance and boss’s change from a duel to a rescue clear the polished indie bar. The biggest drag on fun is how often route help loses the thread across heights, especially when an automatic launch carries you beyond your goal. I would fix that before adding more islands.

| Category | Mean /10 | Unknown |
|---|---:|---:|
| G Graphics | 8.17 | 0 |
| W World and content | 7.33 | 0 |
| M MMO play | 7.67 | 0 |
| A Animation and detail | 7.88 | 0 |
| U UI and HUD | 7.50 | 1 |
| P Polish | 7.33 | 1 |
| **Overall, equal category weight** | **7.65** | **2** |

## Evidence and limits

All paths are relative to this folder. N003 means `natural/003-screen.jpg`, with `001-title.jpg` and `247-cutoff.jpg` at the ends. The unguided run used the ordinary title, fresh profile, 402 × 874 CSS pixels at DPR 2, touch only. I made decisions from the rendered frames and visible HUD. `natural/touch.ndjson` logs each touch and screenshot. The first 900 seconds from Begin are scored. No reloads, retries, injected state or deliberate tool breaks. The live game kept running between commands, including during observation and decisions. Intermittent sampling can miss short sights and makes steering harder. Times use live capture timestamps. As a cross-check, Starfall fell from 1:29 to 0:37 during 51 s between N197 and N210. Conversation and menus count as play.

Subsequent checks used the same production bundle via `?fresh` and debug setup. A means `assisted/`, C means `controls/`, E means `extra/`, F means `finale/`, O means `oda/`. Append `.jpg` to the cited stem. Each directory has a timed `log.ndjson` of actions and samples. `sample.mjs` placed the player at actual spawns with equal-level kits, injected moves and attacks and lowered HP to 1 for a death test. `layout-fixed.mjs` tested desktop key X, mouse clicks and phone controls. Its landscape goat was spawned. An earlier probe used an invalid enemy ID and was discarded. `extras.mjs` placed me by finds, spawned a rare and advanced Starfall’s timer by 84 seconds. `finale.mjs` and `boss.js` boosted to the open Crown encounter, added tonics, auto-aimed and attacked. `oda.mjs` separately advanced to the epilogue ride. Neither the dungeons nor the journey from level 3 to the Crown nor the intervening homecoming were played through. No conclusion on human boss difficulty. Source references below are in the candidate archive `../src/src/`.

## W9 | First 15 minutes

I grouped related actions into single interactions and counted fresh sights and leads once. No loot, chatter, repeat alerts or menu taps count as notices. Seconds are truncated at the first clear frame I used.

| Sample | Seconds and evidence | Result |
|---|---|---|
| Notices 0–300 | 4 kite N003, 29 Brisa lead N009, 51 ram N015, 81 lower islands N022, 97 Cove N025, 138 Orchard N035, 149 Kitewick N038, 167 bounty board N043, 200 Maren N054, 221 Ora N060, 229 hidden chimes N064, 270 overhead creature N077, 282 Tam N081 | 13 |
| Notices 300–600 | 319 aurora N094, 344 giant ring N100, 367 vent launch N105, 389 Goatfell and broken line N110, 430 herd N119, 486 market from below N135 | 6 |
| Notices 600–900 | 683 pennant N185, 701 lake N191, 727 Starfall N197, 737 lookout N200, 778 Brisa in person N210–212, 881 sky dock N238 | 6 |
| Interactions | 17 Oda, 57 first kill, 146 wind ride, 185 bounty, 210 Reeve, 241–260 Ora quest and trade, 288 patch, 381–419 gather and fight, 437 herd, 591 refit, 696 Kite Run, 828 accept courier job, 888 handoff | 13 |
| Set pieces | 77–114 underside dive to cloud rescue N021–030, 696–708 draw a golden road to the lake N187–193 | 2 |

25 notices, 13 interactions and two set pieces give one per 36 s, 69 s and 7½ min respectively. The distribution matters. The walk back to Tam took over a minute under and around familiar decking. There was a 197 s gap between my last fresh view of the market and the pennant. The destination felt worth it.

## Scores and observations

| ID | /10 | Strength | Weakness or limit | Evidence |
|---|---:|---|---|---|
| G1 | 9 | The red kite carries the opening illustration straight into the street. The descending rock spires give the skyline a distinct silhouette. | The view peaks early. Close timber walls lose the layered depth that sells the first frame. | N001–004,175 |
| G2 | 8 | Stitched awnings, brass rings and painted boards make the market specific. The workshop displays its trade. | Some inland slopes look brushed with broad patches. They lack the fine density of the road. | N052,075,087,206 |
| G3 | 9 | Backlit blossom and golden mist separate islands beautifully. The blue aurora changes the whole read of the wharf. | Direct glare can erase small details. The stair lamp hides the next rail. | N004,094–096,150 |
| G4 | 7 | The road runs the eye through two arches to the wind. A turn at the island edge reveals a second world below. | The low camera can lose the hero against the underside of decks. A mushroom cap cuts across an elite fight. | N033–038,022–024,233, A toll03 |
| G5 | 8 | Rootfall’s giant yellow caps, the timber camp and the chained Crown are easy to separate. Their silhouettes work at phone size. | Smaller grassy islands share round edges and tree clusters. The Orchard changes into the village almost immediately. | A roots01,camp06, F battle54, N035–038 |
| G6 | 8 | The fan leaves a crisp sweeping arc. Rings at the water and cyan sparks on the chime reward small movements. | A bright trail can run over the hero and waypoint together. Lock impacts compete with text above the weapon. | N123,196,188, E chime2, F battle64 |
| W1 | 8 | Oda’s kite tells me whom to approach. Before five minutes I had crossed a bridge, met a town and chosen my board patch. | My first board launch slid out under the route. I learned braking well after my first fall. | N003,020–030,082,162 |
| W2 | 7 | A single flight exposed several playable elevations. Rootfall and the camp put distinct fights at opposite heights. | The surface route reused the same wharf often. The two dungeon paths remain untested. | N022–025,093,138–151, A roots04,camp06 |
| W3 | 8 | Choosing green gets a personal response from Tam. Gathering five slivers leads to a road another rider uses. | Meeting the delivery time still leaves a return trip. I did not see the courier’s final reward. | N081–085,110–118,191–193,238–243 |
| W4 | 8 | The pack charge and flying wisps ask for different responses. The Tollkeeper survived a long exchange. | Fan arcs control whole groups very efficiently. The rare ram looked close to the regular one beyond its horns and badge. | N119–123,130–132, E gold,ram4, A toll00–18 |
| W5 | 8 | Harrow cedes the sky to a chained creature whose collars you shoot. The return to close combat gives the fight shape. | The tracker kept naming Harrow during the rescue. I entered by boost and cannot judge accidental activation. | F battle54,59–79,84,132, A toll02 |
| W6 | 7 | Wick offers a named hunt beside a population cull. My ram fights advanced the cull to four of eight. | A cull mainly repeats ordinary fights. I did not play a complete staged wave event. | N048–049,119–124, A camp06–14 |
| W7 | 8 | A fast post delivery lets the player improve on the courier’s own advice. I used a wind river and a foot sprint to beat the clock. | Passive coasting can outrun a desired stop. I missed the arrival of the rider on my own road. | N191–194,218–220,227–241 |
| W8 | 7 | Ora describes the blue tubes precisely. Approaching one produced a column of notes and a persistent count. | The cache vanished in gold particles with little immediate explanation. I needed placement help to test both finds. | N064–068, E chime1–3,cache1–3,vista1 |
| W9 | 7 | Overall cadence hits all three targets. The opening and courier run both have a useful rhythm. | The return route puts a long quiet stretch in the middle. One striking board sequence carries much of the back half. | Timing table, N135–185 |
| W10 | 6 | The bridge reads from the road. Firm supports and passable space under town make real shortcuts possible. | A stair can swallow the player from the side. During the Kite Run, guidance pointed down to Fisher’s Cove more than 170 m away. | N033–038,140–148,188–190 |
| W11 | 5 | Starfall appeared during a separate errand. The timer kept the cost of stopping visible. | The card tap gave me no clear route. An accelerated zero-catch expiry yielded a small notice with little sense of consequence. | N197–204,244, E event,timer,expire,outcome |
| W12 | 9 | A red kite, a borrowed plank and the wind as a road work together. Riding past the original bridges again with Oda closes the story. | The first encounter with the giant creature was mostly belly overhead. I never gained a perch on it. | N003,077,100,187–193, O ride2–11,win |
| M1 | 8 | A pair of townsfolk traded lines about silk while I walked past. A tray carrier crossed my path when I returned. | Ambient speech is brief. The calls I opened afterwards were already closed. | N059–060,151,244 |
| M2 | 7 | Kills and hand-ins moved visible progression. A yellow exclamation stood out beside the stall and enemy levels read even in a pack. | Quest markers clustered near the market. I did not establish a full con palette or grey level gate. | N043,058,119–126,193, A roots01,camp14 |
| M3 | 9 | Wick stands beside illustrated wanted posters. A short walk links a reeve, supplies, board fittings and the fountain. | The vertical split makes the trip back longer than the icon suggests. A short plank by Tam stopped my approach. | N043,052–060,081,138–156 |
| M4 | 8 | I accepted a side quest and bounty, bought an equipped charm and sold a tonic. The courier handoff changed the objective immediately. | The calls screen offered archives and mute. I found no conversational reply there and left two side jobs open. | N049,067–075,124–127,241–246 |
| M5 | 8 | A 14-mark acorn raised crit chance in a vacant slot. The shop let me sell a spare tonic for three marks. | Early kills supplied marks readily. I felt little tension choosing between healing stock and better gear. | N069–075,124–127,132 |
| M6 | 8 | I went from one ram to facing a herd and crossed two level thresholds. The last minute gave me the dockmaster’s reaction to my delivery. | A final trip remained before the payout. Level gains in the first quarter hour were most visible around quest completions. | N015–016,058,120–124,193,238–244 |
| M7 | 7 | Charges show a lane and attackers beyond the frame get directional cues. A hit can send a creature flying. | Several enemies stayed engaged beside the active pair. Crowded camp fire was harder to attribute than a ram charge. The assisted run does not establish a strict attack cap. | N107,120–123, A roots04,camp09–14 and log |
| M8 | 7 | The board made a meaningful jump from 5 to 20 m/s. Jumping up the lookout slope let me salvage an overshoot. | The board keeps going after releasing the stick. Automatic pick-up by a wind line can turn a short hop into a detour. | N020,038,169–171,199–208 |
| M9 | 8 | X moved the crossbow into first person. One right click held the sights after release, another lowered them, then X restored third person. | Walking diagonally also rotated the view. Several small corrections cost me the target while approaching the first ram. | C fan,ranged,toggle,charged,unzoom,third and log, N014–019 |
| M10 | 8 | Distinct music covers village, depths, heights, flight, combat and boss. Wind, board hum, falls, terrain steps and collar hits have dedicated cues. | Coverage alone is scored. Tone, mix, impact and whether cues cut through on a speaker remain ?. | Archive core/audio/music/score.ts, core/audio/beds.ts, core/audio/types.ts, game/audioBindings.ts |
| M11 | 6 | An aurora appeared above the wharf. The chime count, unfinished bounties and time challenge offer separate goals for another visit. | I saw no clear weather transition or full day cycle. I did not test retention across days. | N094,119,124,218, O win |
| M12 | 8 | Yes, I would return for another zone. The collar rescue and ride past the familiar gate made the final act feel connected to the opening. | I would want to spend less time correcting course. The full campaign’s endurance remains open after the boosted segments. | F battle55–84,132, O ride2–11,win, N140–151 |
| A1 | 8 | The scarf, buckle, goggles and visible fan survive close views. The equipment screen gives the character room. | Most play shows the same back and coat. I could verify weapon changes more easily than the worn charm. | N003,126,166, C fan,ranged |
| A2 | 7 | Lean, foot spread and trailing cloth change with travel. Launch and landing poses read even between separate captures. | A foot hung outside the rail. Steep climbs looked more like upright running than weight shifting up a slope. | N034,098,135–136,204–208 |
| A3 | 8 | The fan opens across a wide arc and a counter visibly lifts the target. The crossbow has a substantial sight and working first-person pose. | Repeated sweeps blur individual contacts in crowds. Stills cannot establish exact hit-stop duration. | N120–123, E ram3–6, C charged, A roots04–07 |
| A4 | 8 | Curling horns, winged wisps and the enormous metal guardian read at different scales. Zephra’s silhouette wraps the whole screen. | Distant raiders share a humanoid outline. The rare ram’s name helped more than its shape. | N108,119, E gold, A toll03,camp06, F battle71 |
| A5 | 7 | The ram winds up, closes the gap and can be knocked off its line. The rescue target turns through a much wider arc. | Small enemies can disappear in particles at death. At close range several attack poses overlap. | N109–110,120–123, E ram3–6, F battle59–79 |
| A6 | 9 | Oda’s medal chains and white hair make rank legible. Wick, Ora, Tam and Corwin each have a strong face and costume. | Similar soft features recur. Mid-distance residents lose most of the distinctions that sell the close-ups. | N006,045,059,064,081,241 |
| A7 | 8 | Oda lowers the line and changes her gaze during speech. Brisa gestures toward the crossing and other residents keep walking. | Long conversations return to a similar standing pose. The camera holds on Tam while the board work is described. | N006–011,151,159–164,212–221 |
| A8 | 8 | The plank banks with the rider and shows a bright underside trail. The huge flying creature changes the scale of the dock. | The overhead pass hides the creature’s face. Landing on its back and riding a ferry remain untested. | N020–024,076–077,100–102,188–192 |
| U1 | 9 | A single warm button sits below a kite strung over the road. The first playable view picks up that exact motif. | The drag invitation has weak contrast against the hill. I did not try the title interaction separately. | N002–003 |
| U2 | 8 | A painted sun, kite and tower frame the title while the world loads. A short line below them sets up the heroine’s task. | The flat foreground has less detail than the live town. The sampled stage text gives little sense of remaining time. | N001–002 |
| U3 | 6 | Health fades while travelling. Combat hides the large quest block and keeps the middle mostly open. | Five menu icons stay visible on the right. A quest, navigation line and event can compete high on the left. | N019,087,120,197,227 |
| U4 | ? | Both orientations kept combat to seven action buttons. The primary measured 82 CSS px in portrait and 86 in landscape, with secondaries at least 44. | Menu icons measured 38 in landscape. Real thumb comfort, cutouts and accidental taps need a device. | C port,land,fight,log.ndjson |
| U5 | 8 | The desktop view has a bottom action bar, key hints and target status. The minimap and menu row stay away from the crosshair. | The list of small square icons is harder to parse at a glance. Chat requires opening the panel. | A desk,toll03, C ranged,charged |
| U6 | 6 | The circular map shows island limits and facing. Near a bridge the connecting strip is useful. | A near-empty circle offered little during a long descent. In town it was hard to distinguish the wharf from the street above. | N021–029,035,139–148 |
| U7 | 8 | A drawn chart groups altitude into three layers and plots bridge types. The elevation profile made the route’s two legs explicit. | Pins crowd together on the whole-zone view. This is one zone, so the rubric caps the score at eight. | N088–091,172–173 |
| U8 | 8 | The character view combines a turnable figure, XP ring and equipment. Inventory separates materials from drinks and the charm purchase appears immediately. | The bag gives many empty slots equal prominence. Several small monochrome icons need inspection to identify. | N070–072,126–127 |
| U9 | 7 | The journal separates open, offered and finished jobs. A full step lists the five pieces and the next conversation clearly. | The compact 4/5 beside Fit the heart can look like a missing sliver. The active route sometimes changed mid-flight. | N124–125,188–191 |
| U10 | 8 | Calls sit behind a small badge and battle history has its own tab. Buying and selling both show the resulting balance. | The purchase sheet stays open with another Buy button. The sell tab needs a second look to tell what was equipped automatically. | N069–075,244–246 |
| U11 | 7 | I saw no developer overlays on ordinary entry. The catch instructions were specific to the upcoming task. | Braking guidance came minutes after my first loss. A hint on the second ride arrived alongside contradictory navigation. | N020–030,162–164,188 |
| P1 | 9 | Even the shop exterior has merchandise and painted signage. The late fight has authored chains, collar details and a custom weapon view. | The exposed lookout steps are relatively bare. I cannot exclude rough spots inside the unvisited dungeons. | N075,087,198, F battle64 |
| P2 | 7 | The red and gold kite ties map, opening and ending together. Worn boards and shop fittings belong to the same town. | The sliver prompt appeared over ground where I could barely find the object. The visible prompt carried most of the interaction. | N002,087,116–118, O win |
| P3 | 7 | Eight headings at Westgate held together. The back of the gate still has lamps, a bridge and distant scenery. | Under the market a few views consist almost entirely of bare decking. The camera sometimes hides too much of the world. | A orbit0–315, N140–144,233 |
| P4 | 5 | Supports stopped me and the board crossed the gap cleanly. A cloud fall returned me to a known safe point. | The stair rail left me suspended beyond its lip. The side approach put me under the ramp, which faded over my body. | N030,098,135–136,138,141–144 |
| P5 | 8 | Natural play continued after the fall. Five later test logs registered no uncaught runtime exceptions or console errors. | The ramp required a second approach. A fifteen-minute sample and separate checkpoints cannot establish stability over a whole campaign. | N030–038,141–149, logs A C E F O |
| P6 | ? | The 29 portrait A samples reported 51–63 fps, median 60. Median draws were 242 with 1,787,803 triangles and about 1.06 GB reported JS heap. | The host browser was reused between A layouts. These samples cannot establish phone frame pacing, memory pressure or heat. | A log.ndjson camp00–14,death0–13 |
| P7 | 8 | A death to gunfire restored the character at Westgate. The boosted boss run reached homecoming and a separate final flight produced a complete summary. | I did not traverse the entire campaign from a fresh character. The ending totals reflect fixture state and the death probe began at one HP. | A death0–9, F battle129–142, O ride2–11,win |

## Keep these five strengths, in order of impact on play

1. Give the player a reason to cross the sky quickly, as in Brisa’s dock delivery (N218–241).
2. Let a quest change how the player moves, as with Tam’s fitting and the new road (N159–193).
3. Keep the cast recognisable between activity and conversation. Oda’s last ride repays attention to the opening (N006, O ride9).
4. Make special enemies change the task. Turning from duelling to shooting collars is the best combat example (F battle54–84).
5. Preserve the hub’s short chain of useful stops from Wick to Tam (N043–081).

## Ten gaps, ranked by likely gain in world and MMO play

1. Keep guidance on the current ride until landing. Suppress the detour to Fisher’s Cove while the scripted golden road is carrying the player elsewhere (N187–191).
2. Make the active floor explicit when entering and leaving town. Point to the accessible end of each ramp before the point above or below it (N138–149,175–180).
3. Teach braking and stepping off at the first board prompt. A short practice landing before a long descent would help (N020–030,162).
4. Warn or offer an exit before a nearby wind line takes over a jump. The hop at Tam’s ran past an entire block (N169–171).
5. Show the next action when Harrow withdraws. Give the exposed collar priority over the distance badge and old objective (F battle59–76).
6. Make the Starfall card open a route or area description. Show what expired and why there was no reward (N197–204, E expire).
7. Give the broken lines a stronger ground silhouette and visible change after collection (N116–118).
8. Help players see the rider using their new road. A brief look back or slower exit at the end pennant would preserve the payoff (N191–194).
9. Distinguish a voluntary cull from ordinary pack clearing through tactics or a changing local consequence (N049,124).
10. Explain the automatic charm equip on purchase and make unnecessary repeat purchases less tempting (N070–072,126).

## Fix first

No P item scored 0–2. Two observed issues merit reproduction before tuning. First, approach the Westgate-side market ramp from under the deck and walk into its side near the foot. The character appeared inside the ramp and kept walking underneath, while the rail also allowed a visibly unsupported stance (N098,140–144). Second, after fitting Tam’s heart, take the Kite Run and leave steering alone. The navigation line suggested a 173–208 m descent to Fisher’s Cove during a successful automatic ride to the Windfall (N188–190). Neither issue blocked continued play.

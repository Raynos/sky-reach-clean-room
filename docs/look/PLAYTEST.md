# Frozen baseline and input evidence

The frozen comparison is `ad83760426dbecd8e15abc7e2ac0d91102e0fb86`. The route and opening comparison uses `2d2ffa6`. Each was extracted with `git archive`, built with the installed lockfile dependencies and served from its own loopback origin. The 18 fixed views in desktop, portrait and landscape are in [the baseline gallery](../media/golden).

## Build, first frame and render passes

The warm shell command `pnpm build`, including typechecking, took 0.68 seconds on the frozen build and 0.74 seconds on the remake snapshot. The corresponding Vite builds took 180 and 202 ms. Both completed successfully.

Separate first-game-frame instrumentation measured the following elapsed times after navigation. The browser ran Chromium through ANGLE Metal on an Apple M5 Pro. Phone layouts were browser emulations at device pixel ratio 2. Desktop used device pixel ratio 1.

| Layout | Frozen cold / warm | Remake cold / warm |
|---|---:|---:|
| 402 × 874 | 1,823 / 1,407 ms | 2,417 / 2,074 ms |
| 874 × 402 | 1,557 / 1,426 ms | 2,427 / 2,123 ms |
| 1440 × 900 | 1,554 / 1,648 ms | 2,324 / 2,408 ms |

Each cell below gives the maximum triangles submitted in a sampled frame, maximum draws, and median CPU submission time for shadow and scene. Times are in milliseconds. The other pass medians rounded to 0.0 ms at the timer’s precision. The raw samples also record GPU queries. Per-draw bloom queries changed the workload, so their GPU times still need a grouped confirmation.

| Layout and site | Frozen triangles / draws / shadow, scene | Remake triangles / draws / shadow, scene |
|---|---:|---:|
| Portrait Westgate | 1,826,034 / 433 / 0.8, 0.9 | 2,443,815 / 498 / 0.8, 1.1 |
| Portrait Goatfell | 1,842,692 / 398 / 0.8, 0.8 | 2,555,291 / 467 / 1.0, 1.2 |
| Portrait Kitewick | 1,714,477 / 370 / 0.8, 0.9 | 2,645,489 / 417 / 1.0, 1.1 |
| Landscape Westgate | 2,173,759 / 560 / 0.6, 0.8 | 2,851,694 / 646 / 0.6, 0.8 |
| Landscape Goatfell | 2,211,928 / 480 / 0.8, 0.9 | 2,893,263 / 555 / 0.7, 0.8 |
| Landscape Kitewick | 1,989,392 / 441 / 0.8, 0.8 | 3,060,893 / 503 / 0.7, 0.7 |
| Desktop Westgate | 2,195,844 / 538 / 0.7, 0.9 | 2,909,219 / 628 / 0.9, 1.2 |
| Desktop Goatfell | 2,169,590 / 471 / 0.8, 0.8 | 2,944,640 / 564 / 1.0, 1.1 |
| Desktop Kitewick | 2,087,962 / 430 / 0.8, 0.8 | 3,179,495 / 500 / 0.9, 0.8 |

Raw performance samples are in `/tmp/skyreach-v2/engine-perf/samples-v1-current.json`. The comparable build logs are `build-v1.log` and `build-v2.log` inside `/tmp/skyreach-v2/playtest-audit`. The frozen first-control trials and grouped GPU timings use a separate run. [Frozen V1 render cost](PERFORMANCE.md#frozen-v1-render-cost)

The arrival card paints before movement setup, island construction and the first rendered view. On an emulated 402 × 874 screen, adding 1.5 seconds to the main script request brought the title up in 4.29 seconds. The next visit displayed it in 2.37 seconds. Both visits painted all three labels, accepted the ordinary Begin or Continue tap and started Web Audio. A forced error on the first script load exposed Try again, which reopened Continue from the same scratch profile. A browser tab left behind another tab finished while hidden. Studio with a pre-frozen frame clock reached its first render at frame zero and wrote no campaign keys. The traces are in `/tmp/skyreach-v2/story-boot-qa` and the adjacent `story-boot-qa-r2.log` and `story-boot-qa-r4.log`.

## New journey through browser inputs

`node tools/playtest/touch.mjs http://127.0.0.1:5394/ /tmp/touch-proof` opens two disposable browser sessions. It presses the title button, swipes the actual camera surface, drags the stick to Oda, taps her prompt, finishes the dialogue and mounts and dismounts using the HUD button. Its page readers inspect the camera, prompt, position, support and objective. It runs on the real game clock and starts from empty browser storage. Pass `--legacy` for the frozen game, where Oda gives the fan and the board comes later.

The frozen and remake recordings in `/tmp/skyreach-v2/playtest-audit/touch-v1` and `touch-v2` each cover portrait and landscape. Both layouts reached Oda, and the remake mounted and dismounted at Westgate in roughly ten seconds after navigation. The JSON includes the title, first interactive sample, camera, arrival, dialogue and step advancement. Both layouts completed without browser exceptions. The ordinary-input smoke ends after the opening conversation and controls. A human five-minute playthrough and handset measurements remain open.

A separate portrait check used only the game screen and visible prompts. The first walk steered behind the guardhouse and lost sight of the rider. With Oda moved to the road shoulder, a straight forward stick press brought up her talk prompt in about two seconds. The portrait approach shows Oda’s glove and the line to the kite. The proof is in `/tmp/skyreach-v2/story-screen-only-revised`, with the earlier passage in `/tmp/skyreach-v2/story-screen-only`. In a separate instrumented run, first steering brought the normal follow camera in immediately after Begin. Idle framing still glided down. Native touch and keyboard traces are in `/tmp/skyreach-v2/story-title-camera`.

The frozen five-minute recording in `/tmp/skyreach-v2/oldwalk` is an assisted run using the original bot, with HUD images and a raw progress trace. It reaches Tam and first enters Goatfell around 51 seconds with `0/5` windglass. It dies around 232 seconds. At the closing sample the quest still asks for all five, at `(-159.2, 267.7, -66.4)` on foot with 1 HP. This establishes the archived bot’s stopping point.

### Five minutes from the visible HUD

`node tools/playtest/hud-review.mjs http://127.0.0.1:5394/ /tmp/hud-review` opens a fresh 402 × 874 portrait session. Enter `begin`, then use the displayed commands to steer or tap from the captured screen. The five-minute clock starts at the beginning tap. The runner writes each touch, visible HUD text and stills, with a final timed capture and its actual timestamp. A third argument sets a shorter duration for calibrating controls.

The frozen build `ad83760` ran from its ordinary title in a new browser profile at 402 × 874, DPR 2. A reviewer familiar with the controls steered from the rendered view and HUD alone. The runner sent normal touch events and recorded the screen and displayed text after each input. The five-minute clock includes the time spent reading and choosing inputs.

The first Oda marker appeared through the guardhouse. Heading toward it reached the wall before the reviewer found the other side and saw Talk at 43 seconds. The fan equipped after the conversation. The four Cragrams crowded the road, but the objective cleared at about 148 seconds. The first Orchard bridge attempt fell after the wisps attacked. While the rider was below the bridge the route proposed “Glide down to Fisher’s Cove”. The Board action was still locked. The five-minute image at 300.23 seconds still reads “Cross the rope bridges to Kitewick” and “Rope bridge to Orchard Steps”. The rider is beside Westgate’s shrine, 25 m from that marker, with 48/120 health and 41 marks. Its 81 frames and input trace are in `/tmp/skyreach-v2/story-hud-v1-play`.

The same HUD-only review on `82c2514` found Talk after a straight walk to Oda at 8.1 seconds. It turned the single road ram with the fan and crossed to the Orchard. The blue bridge marker appeared while the ram was still an open objective. At the wind entrance a wisp shot knocked the rider beside the rail. Mounting there and pressing forward missed the wind. The return attempt chose the two rope bridges on foot and reached Maren at 227.0 seconds even though the tracker briefly pointed back to a gust vent. Talk appeared at Tam’s open counter at 279.5 seconds. His first conversation advanced to the patch objective. Reopening Talk started with unrelated chatter. The last frame was at 296.8 seconds before the capture connection closed at the cutoff. Stills and input trace are in `/tmp/skyreach-v2/story-hud-v2-play`.

The Westgate marker now follows the ram while the rider is on Westgate’s ground. The early Orchard route points to the rope when walking and the wind when mounted. Tam opens the three patches from his first short line and offers them again if the player steps away. Starfall waits until a passenger has used the first road. A separate native input retest on `03f8499` started fresh and selected Orchard green at 49.1 game seconds. It used read-only route sensing to verify the new actions. See `/tmp/skyreach-v2/story-native-open-guides`.

The opening route now keeps its ranged Orchard wisps back until the player chooses a patch. A single grazer remains beyond the second rope. The later Orchard hunt and the five Windglass hand-in still accept the same sliver sources.

A fresh HUD-only run on `9a0de42` turned the road ram at 35.3 seconds. That same ram charged again while the reviewer lined up the rope, took 32 HP before the run onto the bridge and led to a fall. The follow-up build `99eb2c6` gives the player time to leave after a clean reversal. A second fresh HUD-only run followed the rope at full health, read the painted **CALL BOARD** arrow, mounted, pressed forward briefly and landed on the market deck at 128.4 seconds. It coasted to the old wharf, walked back up and spoke with Maren at 216.9 seconds. The last frame at 278.2 seconds shows the Warden by Tam’s counter, still before the patch choice. A spontaneous Merchant Balloon card appeared at roughly 257 seconds in that build. Scheduled events now wait for patch selection. The traces are in `/tmp/skyreach-v2/story-hud-v2-9a0de42` and `/tmp/skyreach-v2/story-hud-v2-99eb2c6`.

The opening trace also shows the gangway marker pointing back to the wharf halfway up the steps. The follow-up `3a9c4c7` started separate staged touch approaches at both physical ramps. Each marker pointed uphill on the slope and changed to Maren on the deck. The stills and read-only trace are in `/tmp/skyreach-v2/story-gangway-3a9c4c7-r2`. [Ways regression](../../tests/world/ways.test.ts)

For assisted diagnosis, run `URL=http://127.0.0.1:5394/ tools/playtest/play.sh opening "" 1000`. Every invocation starts a private browser and writes to its own printed run directory. `PLAYTEST_FIXTURE` accepts an explicit file for assisted Continue. The runner transfers just Sky Reach’s save and journal keys and leaves all other origin storage alone.

### Continuous journey by touch

`node tools/playtest/campaign-touch.mjs http://127.0.0.1:5399/ /tmp/campaign-proof 15` opens a disposable portrait browser at 402 × 874 and device pixel ratio 2. It starts from the ordinary new-journey button. Route decisions use read-only HUD, terrain and encounter data. The driver sends ordinary touch events throughout and runs on the real game clock. Each run records the touch actions, chapter changes, sampled state and screenshots. `CAMPAIGN_TOUCH_KEEP=1` keeps the named `CAMPAIGN_TOUCH_SESSION` open. `CAMPAIGN_TOUCH_RESUME=1` attaches to that live journey. For a retained browser profile, point `CAMPAIGN_TOUCH_PROFILE` at a fresh scratch directory. `CAMPAIGN_TOUCH_STOP_AT=mq03/0` ends the recording after the first road and passenger, and `CAMPAIGN_TOUCH_PLAIN_TAM=1` uses the normal marker on the approach to Tam’s workshop.

On `4241512`, a fresh run passed Westgate’s road ram, reached Maren at 37.5 seconds, reached Tam’s prompt at 42.2 seconds, chose Orchard green, gathered five windglass slivers and fitted the heart at 98.5 seconds. It drew the road and saw the first passenger finish at 126.9 seconds. The approach to Tam used the revised bay and the normal marker. The recording is in `/tmp/skyreach-v2/campaign-touch-r6`.

On `c1765a1`, a fresh portrait run reached Tam’s patch choice at 43.6 game seconds, began weaving the road at 107.0 and watched Brisa arrive by 137.3. Once the road was woven, the tracker led to its far landing. Brisa reached the mouth of the same updraft the rider used at 139.1 and was grounded and ready to talk at the lookout at 140.7. The player opened Pim’s first conversation at 142.4 with full health. The touch trace, actor positions and chapter stills are in `/tmp/skyreach-v2/story-lookout-live-c1765a1`.

A separate staged portrait approach to Pim held the real conversation open through the stillness, then closed it with ordinary touches. The wind faded out and three raiders entered only after the conversation closed. The 8.5-second stereo recording captures the live game mix. The audio, trace and five stills are in `/tmp/skyreach-v2/story-windfall-e400439-audio`.

On `3c5e2fc`, a fresh guided portrait run opened the first talk at 127.6 game seconds. One distant kite had left the Gull by Farewell at 1.45 seconds into the scene, with full stillness and zero active raiders. All three real raiders appeared at 2.58 seconds into the scene, within 1.6 m of their last positions in the formation. The wind then returned while they flew toward the player. The trace and stills are in `/tmp/skyreach-v2/story-lookout-live-3c5e2fc-final`.

The ten-minute opening check on `45e172a` started with empty storage and used read-only navigation with ordinary portrait touches. Tam’s marker led to the counter at 43.6 game seconds. The rider seated the heart at 87.9, carried the first passenger at 118.5, reached Pim at 128.2 and spoke to Corwin at 208.7. The Rootvault galleries began at 268.1. Recovery kept the gallery controls solved and offered the short return from the final vent into the Heart. At the ten-minute wall-clock cutoff, game time was 590.7 seconds and the resumed Keelwarden fight was still underway. The trace and screen sequence are in `/tmp/skyreach-v2/campaign-current-opening`.

The return from turning Windfall’s sail to speaking with Ilse took 58.1 game seconds. The three Rootvault galleries took 77.4 seconds across their separate controls. The longest stretch on one objective was Keelwarden at 245.2 seconds, still open at the cutoff after four entries to the Heart. A later successful browser segment spent 53.5 seconds riding Mossback from Suli’s Chime handoff to Heights Dock. That interval was travel aboard a moving support. It had no repeated arena entry or failed prompt.

An earlier continuous run on `5fb57d5` reached Pim, turned the raiders’ sail, crossed back to Kitewick, spoke with Ilse and Corwin and shot three moving dock targets. The recording is split across `campaign-touch-r5` and its numbered continuations in `/tmp/skyreach-v2`. The later sections include pauses while inspecting live geometry. The rider recovered at Windfall’s shrine after confronting its optional elite and made the return after taking the west shore. The current build limits that elite’s chase and guides low approaches to the lookout through the updraft. This is assisted screen-input evidence. First-time human route finding and handset play remain open.

The clean `bc985f5` journey reached Pim at 170.5 seconds, finished the dock targets and entered the Rootvault at 275.1 seconds. It used all three gallery controls, cleared their defenders and followed the worker to shelter. After a fall in the Heart of the Keel, it woke at Anchorhold and traversed the open galleries again. The second Keelwarden attempt reduced the boss from 4,380 to 1,011 HP with the Galewing Fan before another fall. The browser connection ended during that fall. Logs and screenshots are in `/tmp/skyreach-v2/campaign-touch-r7` and `/tmp/skyreach-v2/campaign-touch-r7c1`.

That journey exposed a waypoint change while still on the glow bridge to Anchorhold. The Director now holds the crossing marker when the same quest advances on the bridge. The route audit covers the handoff, and the real-player suite still reaches Oda and completes the postgame mail voyage through its fixture-assisted campaign. A separate physical flight regression checks three neutral approaches to the revised Echo return current and a standing landing on Kitewick after each.

The next clean portrait journey on `ae735b8` kept the same glow marker throughout the mid-crossing quest update. It defeated Keelwarden at 643.9 seconds by using the vane during his tells and charging the Bellows Crossbow during the opening. The rider took the Depths Chime, spoke to Nan, cleared all eight Belfry Gloomwings and caught Old Mossback at 749.1 seconds. After carrying Tides back to Maren, the rider ran to the pier, mounted in the air, led the high wake and rode the moving deck into the berth at 868.0 seconds. Its trace folders begin with `campaign-touch-r8` in `/tmp/skyreach-v2`.

The rider fell short on the outbound Echo transfer, recovered in the Great Updraft and glided to Hesk. The route code now updates an airborne marker when a lift carries the rider far above the bridge it had been following. The first Heights shrine attempt followed. A diagnostic attachment with different browser settings interrupted the session during the Ember defence. `CAMPAIGN_TOUCH_CONTINUE=1` pressed the real Continue button in the retained scratch profile and produced the separately labelled `campaign-touch-r8-reload` trace. The native save retained the active shrine chapter, level and launched town. It woke at Windfall because the old save placement favored its shorter straight-line distance. Saving near Ember now favors Heights Dock by counting elevation differences twice.

The continued player lit Echo, then Ember. Ordinary Bag touches equipped the earned Heightsteel Glaive and Keelstone Heart before returning to Gale. The old western tent caught the board after the Gale Signal Vane. The tent moved, and three approaches through the revised circuit carry a neutral board past the real checkpoint and finish in the controller regression.

The scratch origin then began serving pinned build `5166838` and the real Continue button reopened the same saved journey, with no edits to storage. It woke at Heights Dock, crossed Ember’s freed terrace, cleared the Gale circuit at 31.1 seconds and lit Gale at 59.8. The return from Echo missed the west entrance. The fall left the rider enough height to reach Highmeadow, then the old wharf, where the real return skiff brought her to Kitewick. She took the bridle, sailed alongside the Gull on its port side and jumped onto the ship’s moving yard. The touch, state and screenshot record is in `/tmp/skyreach-v2/campaign-touch-r8-upgrade-5166838`. The two ordinary Continue actions divide this evidence into three played segments.

The later stretches of the same live profile cleared the rigging and gun deck, defeated Grask at game time 421.3 seconds, used his louvers after victory and took the Chime at 426.4 seconds. The rider climbed both stairs and took the port departure. The Gale Road took the board on a later aligned approach after an earlier near-mouth crossing fell into Meadow Rise. Harrow’s Crown fight and the three Zephra collars used the earned Heightsteel Glaive and Bellows Crossbow. Harrow fell at 793.4 seconds and the return current brought the rider back to the moving town. Maren and the bridle brought the town home at 845.9 seconds.

After a missed departure and a recovery along the Lanternwood bridge and Fisher’s lift, the rider followed Brisa’s homeward current, spoke to Oda, took the kite and completed the last ride at 1,150.7 seconds. The last check showed `kitewick_home`, `brisa_home_road_taken`, `oda_last_ride` and `boss_defeated:vane` all set. No browser exceptions were recorded. Live pauses to adjust the touch driver produced the numbered continuation files without reloading the page. The final trace is `/tmp/skyreach-v2/campaign-touch-r8-upgrade-5166838-c6`. The twenty source stills and the 28.5-second epilogue sequence are in `/tmp/skyreach-v2/story-campaign-evidence`. The sequence uses captured screens with no free camera or re-staged progress.

The later headless controller replay walked up to Maren after returning from the Crown, chose “Take us home, Maren” and rode the town all the way back. The Warden’s borrowed advice played at the Orchard pass, followed by Oda’s reply on arrival. The same replay continued the early save and completed the postgame mail voyage. The voyage and dialogue used normal interactions. Fight shortcuts remain part of this headless fixture. A separate staged portrait check at the port broadside made the same dialogue choice by touch and rode the deck to its home mooring in 31.0 game seconds. The trace and stills are in `/tmp/skyreach-v2/story-maren-home-e400439`. [Campaign travel test](../../tests/game/questTravel.test.ts)

## Belfry and Gale Road

`tools/playtest/approaches.mjs` stages each chapter on a disposable build and records the authored entry and exit, live marker, support, rider height, current, controls and result. The guided leg sends browser touches. The bot leg starts back from the entry and follows the live waypoint through the debug input layer. The staged chapters are excluded from fresh-game evidence.

Elapsed times below start at the first position sample after staging. Each landing is the first grounded sample on the named island.

| Approach | Frozen guided | Original bot | Remake guided | Revised bot |
|---|---:|---:|---:|---:|
| Fisher’s Cove to the Sunken Belfry | 6.2 s | 10.6 s | 6.5 s | 7.2 s |
| Shrine of Gales to the Storm Crown | 8.2 s | Still at the mouth after 19 s | 8.4 s | 14.1 s |

The archived bot reached Gale’s marked entrance at approximately `(-52.3, 395.1, -66.1)` on foot. The entry is `(-53.4, 396.7, -64.5)`. It failed to mount. With the board enabled, holding forward after the current took it carried the revised bot outside the bend. Releasing the stick on entry then completed the same crossing. One guided trial toggled the board off after the current had already mounted the rider. The successful trial checks that existing board state before pressing and lets the wind carry her. Both control cases reproduce on known reachable geometry. The archived Belfry log labelled an ordinary descent as a fall, and its grounded trace shows the actual arrival. The current bot distinguishes descents from deaths.

The raw guided and assisted traces and screenshots are in `routes-v1-final` and `routes-v2-final` inside `/tmp/skyreach-v2/playtest-audit`.

The real Player and Rapier also finish the two approaches in `pnpm test tests/world/v2Flight.test.ts`. The full campaign route check in `tests/game/questTravel.test.ts` goes from Westgate to Oda’s last ride. The latest combined route run passed 39 tests and took the Crown current once. The campaign driver uses shortcuts for some fight and progression objectives.

### Belfry altitude and moving Gull

Four isolated portrait trials used ordinary touch inputs after staging a chapter. The early Low Road and the late catch both landed on the Belfry. The lower trial fell onto the west net without entering the Low Road, then walked into the vent and woke on the upper floor. The waypoint can now point to that net from above it when the main landing is out of range. The traces and stills are in `/tmp/skyreach-v2/story-belfry-proof`.

The bell trial on `61322f2` shows the gathering wind while the tracker still asks the rider to ring. After 1.2 seconds the physical column starts and the next chapter points to Mossback. Saving during the response and continuing grants the original 120 marks once. The clean north-side approach and motion source are in `/tmp/skyreach-v2/story-belfry-motion`. From the east, the old tower leg could cover the follow camera. The bell silhouette also filled much of the portrait frame before the art revision.

On the revised tower, the west approach shows the floor disc, bell and gathering wind while the tracker waits. The moving destination enters the view during the first meters of ascent, before the tracker returns. The player rode to Mossback and stepped off onto his back with a normal Board tap. The new tower also passed all three touch landings. See `/tmp/skyreach-v2/story-belfry-mossback/bell` and `/tmp/skyreach-v2/story-belfry-revised-approaches`.

On the moving Gull, a staged portrait anchor tell crossed the real hold ring. It opened the louvers without hurting the rider and gave a six-second opening. A separate native sidestep let the same attack run past the ring and gave the ordinary 0.9-second opening. The browser records use the shipped fight and keep staging separate from the fresh campaign. Both are in `/tmp/skyreach-v2/story-gull-proof`.

The real controller now reaches both decks at both berths with a light stick of 0.44 and with a full boosted launch. The tested board peaks were about 19–21 m/s at light stick and 22–24 m/s with boost. The failed-hold retry kept the three cleared decks. The built-world tests also exercise both missed-transfer recoveries, both departure gales and the portrait camera beside the spars. The hold vent prevents a second use while the rider is in flight. [Gull routes](../../tests/world/v2Flight.test.ts) · [Camera and hold](../../tests/world/cinderGull.test.ts) · [Vent](../../tests/world/gullMachinery.test.ts)

On `8304eac`, the 402 × 874 touch check used a staged berth and an ordinary launch. A three-finger starboard boost peaked at 21.1 m/s and landed on the Gull. The light port return peaked at 18.4 m/s and landed on Kitewick’s street. Both health readings were unchanged. Inputs and frames are in `/tmp/skyreach-v2/story-gull-touch-motion`.

The integrated homeward wake check caught a collision with Old Mossback after leaving Heights Dock. On the same campaign timing, holding the whale’s call until the board clears the shared sky reduced the landing from 39.8 to 17.6 seconds and kept the rider in the wake to the old wharf. The last Orchard ride also settles on Kitewick’s working deck by the real finish marker after the ordinary dismount. The trace is in `/tmp/skyreach-v2/story-oda-tide-candidate.log`.

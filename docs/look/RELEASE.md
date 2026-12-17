# Sky Reach · Bring the wind home

**17 December 2026** · [Play the story](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/) · [Watch the 30-second reel](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#watchRemake) · [See V1 beside V2](https://wildshard-sky-reach-v2.raynos.chatgpt.site/then-now/) · [Follow two complete journeys](https://wildshard-sky-reach-v2.raynos.chatgpt.site/route/)

Sky Reach is one standalone Wildshard zone. You take a kite off a ram’s horn, learn how to turn in the wind and eventually move a town full of people. The local adventurers, crews, markets and events all run in your browser. Story saves belong to that browser and site. The story uses **Gold against plum, Handoff, Orchard Deep Carve and Keep My Turn**.

**For a first visit**, start with [the spoiler-free handoff](../reviews/BLIND-HANDOFF.md). For a comparison, try [the bridge](https://wildshard-sky-reach-v2.raynos.chatgpt.site/route/?stop=mq01%2F2) and [the courier](https://wildshard-sky-reach-v2.raynos.chatgpt.site/route/?stop=mq02%2F4). Both let you try the chosen design and its alternatives. The journal includes a [flight score you can change as it plays](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#music), [twelve paired enemy designs](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#twelve) and [20 wearable keepsakes](https://wildshard-sky-reach-v2.raynos.chatgpt.site/?charm=watch#keepsakes).

**The last scored build earned [7.24/10](../reviews/V2-CANDIDATE.md)**. That review preceded the fixes to Westgate, ship collisions and recovery, and the new hunt book. The game presented here has no new independent mark. The 9/10 target remains open.

## Stop at the weekly reserve

The private journal is live at site revision `fc04199` with story `d35fa3c`, the 30-second film and the preceding pair of journey photos from `c965fec`. The new pair and all 48 linked starts are in the [local album](release/route/index.html). The workshop fix and the subsequent save patch are local. The private site checkout contains the staged update. No public push.

The latest game revision is `1ff6177`. Quest changes now save at the end of the current director update. Leaving the tab also flushes pending changes. [65 focused checks](release/workshop/guards.log) passed. [Westgate](release/workshop/keeper.json), [portrait victory](release/workshop/pcheck.json) and [landscape victory](release/workshop/lcheck.json) survived same-tab reload and Continue with unchanged rewards. Closing the test browser and reopening a profile sometimes returned an older save. A separate Chrome run did not recognize the copied profiles. Verify a fresh profile in a single Chrome installation across an orderly quit and restart before signing off. The full suite and the follow-up workshop save check were still running at the reserve. Check `/tmp/skyreach-v2/cross/tests.log`, `entrances.log` and `resumed.log` before promoting this revision. The exact full-run evidence below belongs to the earlier frozen story.

## What finished

Both fresh characters completed all ten chapters in one session each. Both wore the board they earned. The [pilot](../../tools/playtest/campaign-touch.mjs) used the real HUD, touches and drags. It read game state for steering. Neither run used teleports, injected equipment, edited saves, Continue, reattachment or quest writes. Game time comes from the simulation. Elapsed time includes loading, screenshots and browser overhead.

| Run on `d35fa3c` | Title | Controls | Game time | Elapsed | Touch records | Deaths | Finish |
|---|---:|---:|---:|---:|---:|---:|---|
| [Portrait story](release/p-journey.json) · 402 × 874 | 3.45 s | 4.41 s | 26:51 | 27:35 | [2,854](release/p-inputs.ndjson.gz) | 2 | Level 12 · 520/520 HP |
| [Landscape story](release/l-journey.json) · 874 × 402 | 3.46 s | 4.43 s | 26:35 | 27:20 | [2,831](release/l-inputs.ndjson.gz) | 1 | Level 12 · 520/520 HP |

Portrait opened the production game. Landscape opened the comparison-enabled build at its ordinary title without a workshop parameter. Both used Chromium touch emulation at device scale 2 on an Apple M5 Pro. The two browsers ran concurrently. Those load times are individual local observations. See [portrait console](release/build/portrait-console.ndjson) and [landscape console](release/build/landscape-console.ndjson).

The [local journey viewer](release/route/index.html) works from disk. It pairs 94 pictures at 45 objectives, the title and homecoming. Open a photograph to inspect it. Select **Show spoilers** for the later chapters. The two input logs are compressed, ordered records with quest changes and checkpoint losses. The [30-second film](release/FILM.md) uses separate workshop footage. There is no claim of an uncut video of either campaign.

<details>
<summary>Chapter times and the three losses</summary>

| First objective | Portrait | Landscape |
|---|---:|---:|
| A Step Into Sky | 0:01 | 0:01 |
| A Board of Your Own | 1:03 | 0:40 |
| The Wind Is a Road | 2:42 | 2:29 |
| Teeth of the Gale-Thief | 2:49 | 2:39 |
| The Keel Chime | 5:32 | 4:08 |
| Under the Islands | 9:39 | 8:35 |
| Riding Old Mossback | 10:19 | 9:13 |
| The Gale Heights | 10:44 | 9:58 |
| The Cinder Gull | 19:34 | 18:22 |
| The Storm Crown | 22:21 | 21:32 |
| Homecoming | 26:51 | 26:35 |

All three losses happened at the wind shrine objective in chapter eight. Portrait returned at game times 14:57 and 16:16, landscape at 14:27. The nearby Ember elite recovered health. Both characters got through the shrines, boarded the moving ship, freed all three collars, led Kitewick back, followed Brisa and flew with Oda. See the five final flags in the summaries and their [definition in the recorder](../../tools/playtest/campaign-touch.mjs).

The shrine chapter took 8:50 and 8:24. This is the longest section in both runs, worth watching with a new player. The pilot’s need to recover the route and its combat choices both affect those times. The records alone cannot say whether another person would find it hard or how long they would take.

</details>

## What the evidence can answer

| Observation | Build and method | Result or limit |
|---|---|---|
| Rules, saves and geometry | `d35fa3c` · [fixture suite](release/build/tests.log) | 1,017 tests in 134 files passed, including the built-world campaign. [Side quests and alternate outcomes](OPTIONAL.md) use their own fixtures. |
| Full campaign with guidance | `d35fa3c` · two empty profiles above | Both ended on the live controls. Neither pilot needed to be restarted. Hidden state guided the choices. |
| Unassisted input on the screen | `9c70aa4` · [two timed openings](../reviews/candidate/EVIDENCE.md) | Two agents chose actions from visible information for 15 game minutes each. Both reached town. There is no complete unaided input run on the new build. |
| Staged encounters | [Combat](COMBAT.md), [Wick’s Twelve](WICKS-TWELVE.md), [both endings to the ride](HOMECOMING.md) | Temporary saves and selected starts isolate mechanics. Twelve hunt claims and Night Watch were earned in one workshop session. |
| Independent internal review | `9c70aa4` · [56 criteria](../reviews/V2-CANDIDATE.md) | Two agent drafts and a separate reconciliation. Later assisted actions are identified separately. 54 rows measured, U4 and P6 unknown. |
| Human play | [Package for a fresh reviewer](../reviews/BLIND-HANDOFF.md) | Jake selected four preferences in the comparison session. No independent human has reported a full run on the frozen release. First-time navigation, enjoyment and listening quality remain open. |
| Physical phone | iPhone 17 Pro Safari, both orientations | No handset reading. Thumb reach, aim, occlusion, heat, hitches and sustained 60 fps remain unknown. |
| Local performance | `c965fec` · [11,370 frames and 667 GPU samples](release/PERFORMANCE.md) | The Mac ran the town, inn and fight with UI and traffic. Nine of twelve GPU p95 samples exceeded 16.7 ms. The highest was 22.08 ms. These are short desktop measurements. |

## What changed on screen and in the mix

- [54 paired viewpoints](COMPARISON.md) cover the same 18 places at desktop, portrait and landscape sizes on `ad83760` and `d35fa3c`. Examine the new supports inside the old sight lines as well as the skyline.
- [The surface record](release/FINISHES.md) traces 38 packed surface combinations through submissions from each layout. [Arrival](#first-contact), [street and inn](MARKET.md), [the moving whale](SULI.md), [interior exits and deck transfers](PLAYTEST.md), [crowded combat](COMBAT.md) and [approaches from both sides](APPROACHES.md) cover different failure cases.
- [Audio](SOUND.md) includes 131 effects and eight stingers exercised in a running scene. All produced finite nonzero output. [Signal readings](release/sound/d35fa3c-onsets.json) and [the three arrangements](release/sound/d35fa3c-score.json) separate playback from the quality of the mix on real speakers.
- [Wick’s notebook](WICKS-TWELVE.md) pairs twelve named rare enemies with their common relatives. Each gained a shape you can identify before the name tag appears. The hunt board can recognize a kill earned before accepting a lead. [The twentieth keepsake](KEEPSAKES.md) is a wearable record of completing the set.

## First contact

One landscape drag began after the world was ready but before its loading card left the screen. Both screens worked independently and the kite still dropped the player’s finger. The fix passes the current pointer and its position forward at removal. The early runs began on the paper. The overlap runs held the paint deadline until pointer-down to exercise the same brief race on all three layouts. Only timing was held.

| Window | First paint | Drag | Title | Road | Event and console records |
|---|---|---|---|---|---|
| Desktop | [Paper](release/arrival/early-d-first.webp) | [Held](release/arrival/early-d-held.webp) | [Silk](release/arrival/early-d-ready.webp) | [Westgate](release/arrival/early-d-road.webp) | [Early](release/arrival/early-d-events.json) · [Overlap](release/arrival/held-d-events.json) |
| Portrait | [Paper](release/arrival/early-p-first.webp) | [Held](release/arrival/early-p-held.webp) | [Silk](release/arrival/early-p-ready.webp) | [Westgate](release/arrival/early-p-road.webp) | [Early](release/arrival/early-p-events.json) · [Overlap](release/arrival/held-p-events.json) |
| Landscape | [Paper](release/arrival/early-l-first.webp) | [Held](release/arrival/early-l-held.webp) | [Silk](release/arrival/early-l-ready.webp) | [Westgate](release/arrival/early-l-road.webp) | [Early](release/arrival/early-l-events.json) · [Overlap](release/arrival/held-l-events.json) |

[Reproduce the drag](../../tools/v2/arrival.mjs) with the last argument set to `early` or `overlap`. The six traces show no reported errors.

## What the next player should settle

The [two first flights](../reviews/V2-CANDIDATE.md#scorecard) on the same production revision scored 7.65 and 7.08. A separate reader settled each criterion from the play evidence. The resulting six means were graphics 7.83, world 6.92, MMO play 7.17, animation 7.50, interface 7.20 and polish 6.83. The [earlier V2 sample](../reviews/V2-BASELINE.md) came to 7.12. See [R1](../REVIEW-R1.md#category-and-overall-scores) for the original zone.

**Keep the first catch, the courier who follows your bend, a town that takes its working streets with it, the whale you can walk on, and the final ride with Oda.** Those are the moments where a new skill changes what happens to someone else. Two of them fit in [the first few minutes](https://wildshard-sky-reach-v2.raynos.chatgpt.site/route/).

| Where a player or pilot got lost | First misleading event | Change and cross-check |
|---|---|---|
| Calling the board on the lawn | A conversation ended off the line the crossing expected. | [Westgate](WESTGATE.md) meets the player where they stand. Both fresh riders made it across. The final ride approaches the road from the other side. |
| Walking into Kitewick and returning to the ship | The pin could be close on the map and still be a floor above. | Low edges of both town ramps are solid. The return takes the stairs. [The prior landscape pilot](release/history/c965fec-l-journey.json) needed two reattachments after trying to shoot through a deck. Its steering now respects the stair marker. Both release runs cleared the same crew. |
| Falling at Lanternwood | The recovery damage closed the map as if an enemy had struck. | [Fall and attack recovery](../reviews/V2-CANDIDATE.md#what-changed-after-the-score) now have separate causes. On the Gull, recovery also accounts for an advancing hull. |
| Starting a second shrine attempt | The flock was already gone and the signal kites could disappear with it. | The second approach recalls the signal without reviving defeated enemies. Compare [the signal flight](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=encounters&variant=terns) with a direct [Galecaller attempt](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=meadow&variant=storm). |
| Opening a named scene | The menu listed Signal Flight but the URL reader silently chose the bell. | The workshop reads the same keys it displays. [The old result](release/workshop/before-signal.json) and [all 48 new destinations](release/workshop/every-start.json) show the selected controls. |

**Still open, in play order.** Can a newcomer leave the lawn without being told how to catch the road? Is the safe path back from the shrines legible after several minutes away? Can a player moving under the gun deck distinguish the stair objective from the nearest hostile above it? Can a real thumb hold a collar shot while the gale is active? Does the last melody have room over the crowd? A first player who misses an entrance tells us more about these questions than another guided finish.

## Five things to carry into Wildshard

1. **Send someone down the turn you just made.** The bend becomes visible when a courier takes it. Put the choice beside the next rider’s response. [Compare both roads](https://wildshard-sky-reach-v2.raynos.chatgpt.site/route/?stop=mq02%2F4).
2. **Give everyone on a moving deck the same floor.** Author feet, boarding points, handholds and collision in ship space. Check the direction of relative motion, particularly during a missed jump. [Deck work](KITEWICK.md).
3. **Recover the next action.** After a fall, the player needs a safe place to stand, a readable cost and a way back. The map, signal, boss reset and retry path must agree. [Campaign recovery](CAMPAIGN-STATUS.md).
4. **Make another person remember the trip.** Tie a shipment to shop stock, a rescued traveler to a later encounter and a rare kill to a claim even if the board was unread. [Campaign hooks](CAMPAIGN-HOOKS.md).
5. **Keep the finger attached to the action.** Carry the drag through loading, leave the urgent target still as status text disappears and aim the next rescue shot at a live collar. Test the transition while the player is already pressing.

## Frozen sources

| Revision | Purpose | Evidence |
|---|---|---|
| `d35fa3c06fca5a33b285f907d39569bdf55f9d80` | Story, both journeys and paired visuals | [Hashes](release/build/SHA256SUMS) · [Types](release/build/typecheck.log) · [Production](release/build/build.log) · [Workshop](release/build/studio.log) · [Suite](release/build/tests.log) |
| `f837d7cfa01a2a8b810e6074b0eb1cc6c0eeee4d` | Workshop URL correction | [Hashes](release/workshop/SHA256SUMS) · [Types](release/workshop/typecheck.log) · [Production](release/workshop/build.log) · [Workshop](release/workshop/studio.log) · [Focused tests](release/workshop/workshop.log) |

The later export has the **same six production files byte for byte**. The workshop uses a separate Vite mode. The published game comes from that mode so a link with `?studio=` can start a temporary scene. The story URL has no such query. The studio entry and its import chain changed with the URL correction. The recorded runs use the exact revisions stated above.

Vite reports a large chunk. The production game module is 7,280 kB minified and 2,730 kB gzip. The 403 kB hunt illustration is a separate asset. Measure a real cold phone load before deciding how much to defer.

## Repeat the build

Export one of the revisions into a clean directory, install the locked dependencies there and run the following commands. The recorded builds used those same sources and local dependencies in an isolated export.

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
pnpm exec vite build --mode studio --outDir studio
```

Use separate terminals for `pnpm exec vite preview --host 127.0.0.1 --port 5793 --strictPort` and `pnpm exec vite preview --host 127.0.0.1 --outDir studio --port 5794 --strictPort`. The driver uses fresh, disposable profiles and requires agent-browser. The album builder uses cwebp.

```sh
node tools/playtest/campaign-touch.mjs http://127.0.0.1:5793/ /tmp/sky-run/p0 95
node tools/playtest/campaign-touch.mjs http://127.0.0.1:5794/ /tmp/sky-run/l0 95 --landscape
```

From the documentation checkout, use [the album builder](../../tools/playtest/journeys.py) with `--game` pointing to the exported sources. Give it `--runs /tmp/sky-run --out /tmp/sky-album --build` followed by the full revision. It rejects incomplete journeys and missing stops. For the private reviewer packet, [first-visit.py](../../tools/playtest/first-visit.py) takes the production dist directory, the Wildshard zone-review folder and a new ZIP path. It checks the frozen source digests and includes only the six production assets, original brief, rubric and references, instructions, blank notes, revision and checksums.

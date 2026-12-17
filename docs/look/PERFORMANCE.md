# Performance in the production build

[December 17 release measurements](release/PERFORMANCE.md) cover the sailing town, market street, inn and Crown in three layouts. The comparisons below trace how the earlier builds changed.

The original `ad83760`, an early V2 build `2d2ffa6`, and the V2 comparison build `2c51538` were sampled in Chromium on an Apple M5 Pro. Portrait used 402×874 at DPR 2, landscape used 874×402 at DPR 2, and desktop used 1440×900 at DPR 1. Each viewport selected its quality tier before construction. The governor was disabled for these fixed comparisons. Each shot advanced 42 frames at a fixed simulation step from the same starting pose. Draw counts and submitted triangles include the shadow and post passes.

| Build | Cold usable frame | Warm usable frame | Local production build |
| --- | ---: | ---: | ---: |
| V1 `ad83760` | 1.55–1.82 s | 1.41–1.65 s | 0.68 s |
| V2 `2d2ffa6` | 2.32–2.43 s | 2.07–2.41 s | 0.74 s |
| V2 `2c51538` | 2.27–2.82 s | 2.01–2.48 s | 0.79 s |

Peak submitted triangles in millions, followed by median shadow and color CPU submission time in milliseconds. GPU execution is measured separately.

| Layout | View | V1 triangles / shadow / color | V2 `2c51538` triangles / shadow / color |
| --- | --- | ---: | ---: |
| Portrait | Westgate | 1.826 / 0.8 / 0.9 | 2.482 / 0.6 / 0.6 |
| Portrait | Goatfell | 1.843 / 0.8 / 0.8 | 2.620 / 0.6 / 0.7 |
| Portrait | Kitewick | 1.714 / 0.8 / 0.9 | 2.676 / 0.7 / 0.6 |
| Portrait | In flight | 1.821 / 0.8 / 0.8 | 2.796 / 0.6 / 0.7 |
| Landscape | Westgate | 2.174 / 0.6 / 0.8 | 2.903 / 1.0 / 1.7 |
| Landscape | Goatfell | 2.212 / 0.8 / 0.9 | 2.961 / 1.0 / 1.3 |
| Landscape | Kitewick | 1.989 / 0.8 / 0.8 | 3.094 / 1.1 / 1.3 |
| Landscape | In flight | 2.126 / 0.7 / 0.7 | 3.236 / 1.0 / 1.4 |
| Desktop | Westgate | 2.196 / 0.7 / 0.9 | 2.962 / 1.0 / 1.4 |
| Desktop | Goatfell | 2.170 / 0.8 / 0.8 | 3.013 / 1.1 / 1.4 |
| Desktop | Kitewick | 2.088 / 0.8 / 0.8 | 3.212 / 1.1 / 1.3 |
| Desktop | In flight | 2.250 / 0.7 / 0.9 | 3.420 / 1.1 / 1.5 |

The CPU submission median for each color post pass was below 0.1 ms. Whole-frame WebGL GPU queries in the V2 desktop preset gave about 9.8 ms at Westgate and 22.7 ms in flight. Per-draw GPU timer instrumentation changed the timing substantially on the Metal backend. The whole-frame numbers describe these staged views on this machine. Test both orientations with the governor on and measure sustained frames on the iPhone 17 Pro before scoring handset performance.

## Frozen V1 render cost

The frozen production build uses `ad83760`. The audit matched all 735 tracked files to their Git blob hashes and recorded SHA-256 hashes for the three built files. The three staged poses used the same settings as the fixed comparisons above.

Two cold and two primed warm visits per layout started from the normal title. The cold script request transferred 5.71 MB, and the warm requests used Chromium’s cache. The table gives elapsed milliseconds after navigation. Begin used a real click or touch. The first motion is the first frame where the Warden moved at least 4.5 cm after a stick or keyboard input.

| Layout | First title and draw, cold / warm | First rendered frame after Begin, cold / warm | First input motion, cold / warm |
| --- | ---: | ---: | ---: |
| Portrait | 1,149–1,299 / 1,118–1,122 | 1,244–1,466 / 1,213–1,229 | 1,978–2,195 / 1,930–1,965 |
| Landscape | 1,157–1,207 / 1,130–1,187 | 1,253–1,313 / 1,218–1,289 | 1,979–2,047 / 1,943–2,022 |
| Desktop | 1,273–1,371 / 1,324–1,346 | 1,322–1,410 / 1,369–1,391 | 1,978–2,080 / 2,029–2,063 |

The next rendered frame followed Begin in 5–11 ms. The title cover released the HUD 624–648 ms after Begin. The first measured motion followed the post-fade input in 65–66 ms on touch and 31–33 ms on desktop. Raw requests and frame timestamps are in `/tmp/skyreach-v2/playtest-audit/frozen-first-control.json`.

Peak scene triangles count the color pass. The other columns give median WebGL time in milliseconds from 20 samples per layout and pose on ANGLE Metal. These queries group target setup, clear and draw into one measurement for each pass, with a single query spanning the entire bloom chain.

| Layout | View | Scene triangles | Shadow | Scene | Bloom | Shafts | Composite | Whole frame |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Portrait | Westgate | 1,245,142 | 0.43 | 2.54 | 1.66 | 1.43 | 1.44 | 6.60 |
| Portrait | Goatfell | 1,237,364 | 0.36 | 1.63 | 1.01 | 0.01 | 0.92 | 2.89 |
| Portrait | Kitewick | 1,057,299 | 0.36 | 1.50 | 0.94 | 0.85 | 0.91 | 2.89 |
| Landscape | Westgate | 1,592,859 | 0.31 | 1.72 | 1.03 | 0.99 | 1.05 | 6.37 |
| Landscape | Goatfell | 1,606,572 | 0.49 | 2.50 | 1.47 | 1.45 | 1.56 | 4.55 |
| Landscape | Kitewick | 1,332,208 | 0.35 | 1.43 | 0.88 | 0.86 | 0.92 | 3.91 |
| Desktop | Westgate | 1,573,398 | 0.52 | 3.10 | 1.80 | 1.74 | 1.84 | 5.17 |
| Desktop | Goatfell | 1,540,238 | 0.42 | 2.07 | 1.21 | 1.18 | 1.26 | 3.44 |
| Desktop | Kitewick | 1,387,664 | 0.58 | 2.54 | 1.48 | 1.45 | 1.55 | 3.89 |

The time across separately queried groups was 0.81–1.98 times the result from a single whole-frame query. The separate groups can change scheduling and show the cost under instrumentation. Use the whole-frame numbers for the frame budget. The 0.01 ms shafts sample includes a clear-only path. Raw samples, including single-group controls and queried and unqueried frames, are in `/tmp/skyreach-v2/playtest-audit/frozen-grouped-passes.json`. The archive and asset comparison is in `frozen-integrity.json` beside them.

## Engine changes

- `5fb1aa2` releases the static kit builders after baking. The paired build lost 97.05 MiB of live JavaScript heap after GC. The fixed 30-frame scene had the same 1,821 geometries, 180.6 MB of geometry attributes and indices, 639 draws and 2,960,634 submitted triangles. A repeated capture of the baseline differed by more pixels than the kit change.
- `7396c3e` reuses the existing terrain calculations and evaluates grass height after placement filters. The fixed scene buffers matched. In six alternating cold pairs on the same build, median time to a usable frame fell from 2,558 to 2,463 ms.
- `c170eb3` reuses world transforms from the shadow pass. The browser comparison matched all 152 recorded pass results, including the turning ferry, independent camera frusta, live skin matrices, the Galewing Fan attached to a moving hand, and the first-person crossbow. In the initial CPU experiment, median frame work fell from 3.1 to 2.9 ms at Westgate and from 3.3 to 3.0 ms in flight. GPU execution was measured separately.
- `71efef8` shares terrain position storage and releases the smaller rocks' source buffers after their geometry and collision are built. The same staged scene retained 7.18 MiB less backing storage and 1.27 MiB less live JavaScript heap. The scene attributes and draw counts matched.
- `a5c29a6` leaves the two fixed scene roots at the origin so they no longer trigger transform recalculation for static descendants. The 152-pass turning-ferry and equipment comparison matched. Alternating timings reduced median desktop CPU frame work by 0.2 ms each at Westgate and Kitewick. The median in flight stayed at 2.1 ms.
- Headless fixtures now release each finished Rapier world and detach its player and zone listeners. On the same `740c8df` flight suite, the original worker exhausted its heap after 27 of 45 tests in 185 seconds at 14.35 GB peak RSS. With teardown, the worker passed all 45 at the default test deadline in 106 seconds at 1.80 GB peak RSS. Shared suite fixtures retain their worlds until the suite finishes.
- Plain `pnpm test` at `82c2514` passed all 751 tests across 91 files in 237 seconds with the default two workers and a peak RSS of 6.83 GB. `pnpm build`, including typechecking, took 0.87 seconds on the same archive. The logs are in `/tmp/skyreach-feel/full-82c2514-tests.log` and `/tmp/skyreach-feel/full-82c2514-build.log`.

## Draw submissions on the later V2 build

At `d53410b`, individual draw traces found 141–253 adjacent phone-tier submissions sharing a material, attributes and identity transform. A static shadow prototype saved 93–100 phone-tier calls and 105–123 desktop calls. At a fixed Westgate pose its shadow pass submitted 618 fewer triangles and added 84.47 MiB of backing storage. The measured CPU frame delta ranged from 0.2 ms faster to 0.3 ms slower. The shipped renderer keeps the existing passes. A shared-buffer implementation would need the existing per-source culling and live index ranges in both passes. Runtime extension detection matters even where broad compatibility is reported. [MDN WebGL multi-draw reference](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_multi_draw)

Raw frame and pass timings, boot profiles, and paired screenshots are under `/tmp/skyreach-v2/engine-perf`. `samples-v1-current.json` holds all 36 baseline shots, with per-pass counts and frame timings. `boot-pairs-kit-terrain.json`, `equivalence-transforms-storage.json`, and `passes-{terrain,transforms}.json` hold the controlled comparisons. The draw trace and scratch comparison are `draw-groups-head.json` and `samples-unbatched-batched.json`.

## Live V2 with the HUD

The two fresh openings used `6c80159`, the ordinary title and 300 wall-clock seconds each after Begin. The runs used keyboard and mouse at 1440×900 DPR 1 and emulated portrait touch at 402×874 DPR 2. Both reached the Rootvault with live inputs. The driver read the world to choose its inputs. The desktop run spent the last 61.6 seconds in a menu opened after the driver released pointer lock. The desktop row uses its active frames. The route driver's terrain search accounted for the longest opening gaps, 136 ms on desktop and 134 ms in portrait. The raw logs retain them. A nearby photo capture and short test ran from 03:25:34 to 03:25:48 UTC during the portrait run.

Moored Kitewick, the live departure and Harrow's final gale were staged in the ordinary game at `228ec8c`. The actual bridle, controls, moving residents, boss hazards and HUD ran. The desktop rider led the town and landed on the moving dock. The portrait rider stayed on deck as a passenger. The governor stayed at tier zero across these captures on Chromium’s Apple M5 Pro Metal backend. GPU queries sampled every seventeenth staged frame. The figures are local measurements for these scenes and input layouts. Handset performance is open.

| Scene | Layout | Frame interval median / p95 | Game CPU median / p95 | GPU median / p95 | Peak submitted triangles |
| --- | --- | ---: | ---: | ---: | ---: |
| Opening | Desktop | 16.7 / 21.8 ms | 2.5 / 3.1 ms | — | 4.89 M |
| Opening | Portrait | 16.7 / 22.2 ms | 2.6 / 3.2 ms | — | 4.14 M |
| Moored Kitewick | Desktop | 16.7 / 21.2 ms | 2.7 / 3.6 ms | 6.45 / 15.90 ms | 4.05 M |
| Moored Kitewick | Portrait | 16.7 / 20.9 ms | 2.6 / 3.4 ms | 8.48 / 15.87 ms | 3.51 M |
| Kitewick departure | Desktop | 16.7 / 22.7 ms | 2.8 / 3.5 ms | 7.46 / 19.75 ms | 4.64 M |
| Kitewick departure | Portrait | 16.6 / 22.7 ms | 2.9 / 3.3 ms | 8.44 / 18.51 ms | 3.97 M |
| Harrow’s final gale | Desktop | 16.7 / 22.7 ms | 2.0 / 2.6 ms | 6.18 / 16.64 ms | 1.32 M |
| Harrow’s final gale | Portrait | 16.6 / 22.7 ms | 1.9 / 3.0 ms | 6.93 / 17.90 ms | 1.28 M |

The first live title rendered 2.87 s after navigation on desktop and 3.17 s on portrait. The local script arrived by 30 and 34 ms respectively. After Begin, the title yielded to play in 790 and 872 ms. The first fight added two shader programs on a frame that spent 15.6 ms in desktop rendering submission and 15.3 ms in portrait. First construction of the Galewing Fan took 5.9 and 6.8 ms. A first crossbow bolt took up to 0.2 ms in its projectile view. The opening game script was 6.62 MB uncompressed. Periodic samples showed 113.6–158.5 MiB of live JS heap on desktop and 115.5–163.3 MiB on portrait. The backing storage samples reached 356.3 and 344.3 MiB respectively.

Separate CPU samples on cold `228ec8c` starts put 2.53 s of desktop and 2.41 s of portrait time under world construction. The authored zone and landscape dressing each took roughly one second inclusive. Mesh assembly accounted for 0.39–0.40 s across those stages. Early render work accounted for 0.21 s across the sampled boot. The profiler captures and source-mapped stacks are `boot-{desktop,portrait}.cpuprofile` and `boot-stacks.log`.

The scratch vertex-bookkeeping experiment saved a median 13 ms on desktop and 34 ms on portrait across five alternating cold pairs per layout. The desktop attribute comparison matched all 2,069 geometries. The portrait snapshot included live particle and deck activity. The existing build path ships. The pair data is in `skin-pairs-{desktop,portrait}.json`.

`7b4ad91` releases meshes and materials owned by the retired weapon. Over 24 visible equipment swaps in the paired desktop session, tracked WebGL geometries previously grew from 680 to 734. With release they finished at 679. The forced-GC backing storage grew 4.85 MiB before the change and 2.91 MiB afterward. Both runs used the same world stamp, ordinary first-person rendering and the same equipment sequence. Tam’s board parts share a separate resource cache.

`4706e92` releases the unique weapons in both hands when a pirate despawns. In the same Chromium scene, 24 visible spawn and despawn cycles of a gunner, Vane and a raider left 779 tracked WebGL geometries before the fix and 635 after it. The patched count settled at 635 after the first cycle. Both started at 632 and retained 36 textures at the end. Shared bodies and raider sails stay in their caches. The real combat reset regression also checks that Grask’s shared ironwork is disposed once by his anchor. The paired traces are `/tmp/skyreach-lifecycle-audio/gpu-{before,after}.json`.

`eb862bd` measures the rim of a static glide when a caller reads its entry. The position is then reused. A paired `228ec8c` desktop launch with full HUD put the first airborne route search at 38.4 ms before and 2.7 ms afterward. Peak complete-frame CPU work fell from 42.0 to 14.7 ms. The two runs used the same board, took the line in flight and landed near x 21 m, z 0.8 m on the moving Heights deck. The graph evaluates the original route costs and reads moving landings at their live positions. The paired fixes passed 58 focused tests, including all four physical campaign routes, low landings, ranged input, board handling and save migration.

Raw runs, Chromium heap samples, stage stills, route logs and the analysis script are in `/tmp/skyreach-live-perf`. The opening frame series are `opening-{desktop,portrait}/frames.json`. The staged series are `stages-228ec8c-{desktop,portrait}/{launch,fight}.json`. The waypoint pair is `stages-228ec8c-route-{before,after}-desktop/launch.json`.

## Late transfers and fights with the HUD

These live traces used pinned `df3a051` with an active HUD on the same M5 Pro Chromium setup. The player opened the bridle, walked the deck, took both sampled broadside jumps, and used ordinary inputs in active staged fights. GPU values come from whole-frame timer queries. The peak triangles column includes shadow and post passes. Portrait uses touch emulation, and sustained performance on a physical handset still needs measurement.

| Scene | Layout | Frame interval median / p95 | Game CPU median / p95 | GPU median / p95 | Peak submitted triangles |
| --- | --- | ---: | ---: | ---: | ---: |
| Kitewick departure as passenger | Portrait | 16.6 / 22.7 ms | 3.3 / 3.8 ms | 9.46 / 17.34 ms | 4.19 M |
| Starboard jump to Cinder Gull | Portrait | 16.7 / 22.7 ms | 2.7 / 3.5 ms | 8.30 / 13.70 ms | 3.23 M |
| Port jump back to Kitewick | Portrait | 16.2 / 22.6 ms | 2.9 / 3.5 ms | 8.77 / 14.81 ms | 3.21 M |
| Grask’s anchor fight | Portrait | 16.7 / 18.1 ms | 2.7 / 3.3 ms | 9.15 / 16.67 ms | 1.94 M |
| Mossback raider boarding | Portrait | 16.6 / 22.7 ms | 2.6 / 3.3 ms | 8.39 / 15.03 ms | 3.78 M |
| Zephra’s locks | Desktop | 16.7 / 20.1 ms | 1.8 / 2.3 ms | 9.77 / 18.42 ms | 1.31 M |
| Harrow’s final gale | Portrait | 16.6 / 22.8 ms | 1.9 / 2.6 ms | 7.68 / 15.57 ms | 1.74 M |

The lens and Warden probes stayed clear in all 1,009 passenger samples and in the 177 samples across the two broadside jumps. In a separate portrait 60 Hz replay, the Warden led through the high pilot wind, landed on the moving Kitewick deck at 18.67 seconds, and parked a simulation step later. All 353 samples in the pilot current kept the Warden visible and the lens clear. This stepped replay measures control and framing.

Kitewick’s active passenger samples reached 289.2 MiB of JS heap and 375.3 MiB of backing storage without forced collection. After a forced collection, the three measured late arenas with active Harrow, Zephra or Mossback raiders held 119.7–123.3 MiB of JS heap and 343.5–353.1 MiB of backing storage. These are Chrome heap counters from individual runs. The raw traces are in `/tmp/skyreach-late-audit`. `tools/playtest/framing.mjs` can capture camera clearance, threats, live HUD pennants, draw submissions and heap counters from a local Studio build.

A separate draw attribution pass sampled each departing or fighting view about every 0.73 seconds. At its 4.25 M triangle departure peak, the shadow pass took 2.22 M triangles across 216 draws and the scene took 2.03 M across 270. Static terrain, dressed scenery and loose landscape accounted for 1.61 M, grass for 329,322, and Kitewick’s hull and streets for 426,800 across the two passes. The largest street batch submitted 105,975 triangles in each pass. At the selected Zephra peak, her skinned body submitted 108,910 triangles in each pass and bypassed frustum culling. The animated body positions live in the bones, so a culling experiment needs bounds that follow the pose and a separate test for each pass. The exact object lists are in the `drawcost.json` files under `/tmp/skyreach-late-audit`.

## Directional shadow submissions

`0234786` extends the camera’s view volume toward the sun and skips rigid casters entirely outside it in the shadow pass. The margin covers the shadow filter, normal bias, and grass roots near a screen edge. Merged loose rocks use the union of their source bounds. The live light frustum still selects the casters that can reach its own fixed shadow map.

The paired samples held the pose, lighting, viewport and quality tier fixed. GPU timings are medians of 39 interleaved shadow-pass draws per variant on Apple M5 Pro Chromium. The Kitewick poses were 14.83 seconds after departure. The Harrow pose included a completed gale impact.

| Scene | Layout | Shadow triangles before → after | Shadow draws before → after | Shadow GPU before → after |
| --- | --- | ---: | ---: | ---: |
| Kitewick departure | Portrait | 2,420,830 → 1,538,037 | 219 → 135 | 1.294 → 0.917 ms |
| Kitewick departure | Landscape | 2,420,866 → 1,722,040 | 219 → 154 | 1.182 → 0.876 ms |
| Kitewick departure | Desktop | 2,524,966 → 1,688,696 | 244 → 160 | 1.195 → 0.820 ms |
| Harrow’s final gale | Portrait | 526,613 → 331,939 | 68 → 28 | 0.398 → 0.265 ms |
| Zephra’s locks | Desktop | 670,920 → 413,732 | 78 → 27 | 0.431 → 0.286 ms |

The final pinned revision matched every output pixel in 159 paired WebGL frames over all three layouts, including full turns during a Kitewick departure, Grask on Cinder Gull, Harrow, Zephra and the static Kite Camp view. The exact output matched through moving props, projected weapon shadows and active boss effects. Kite Camp’s portrait view dropped from 966,147 to 556,038 shadow triangles. The desktop view dropped from 1,158,356 to 704,548.

In a separate real-time portrait passenger take, alternating the filter across the middle of the climb gave 240 frames per variant. Median shadow submissions went from 2.20 M to 1.59 M triangles and from 211 to 128 draws. Renderer CPU was 1.5 ms in both groups. Whole-frame GPU medians were 9.92 and 10.21 ms across 27 and 26 timer samples respectively.

The loose-rock partition experiment saved another 127,962 triangles and added six draws at the peak portrait departure pose. Its whole-frame GPU median was 11.94 ms, up from 11.55 ms. Cropping the shadow raster also gave little benefit at departure and changed four output pixels in the sampled scenes. The render pass ships the conservative caster filter and source bounds. Raw frame pairs, timer queries and experimental controls are in `/tmp/skyreach-shadow-study`.

## 7C budget recheck with the town crowd

The archived `c0b2fc9` production build ran in Chromium with ANGLE Metal on an Apple M5 Pro. Each scene ran alone with the normal HUD and default render governor. Portrait was 402×874 at DPR 2, landscape was 874×402 at DPR 2, and desktop was 1440×900 at DPR 1. The governor stayed at tier 0. The touch layouts used browser emulation.

The street sample watched the busy stalls from the same deck position in each layout. At every crowd check all 12 market actors were loaded and visible in the scene graph. The inn sample used the ordinary controls for all three Plum Rally returns and included the reward and cheer. Launches started at the real bridle and sampled the sailing phase. The Crown sample staged Harrow's late phase, then used normal movement, attacks and dodges.

Frame interval and game CPU come from the real-time frame probe. Game CPU includes renderer submission. The GPU column uses whole-frame WebGL timer queries on every seventeenth frame when a query was available. The peak triangle count includes shadow and post passes.

| Scene | Layout | Frames / GPU queries | Frame interval median / p95 | Game CPU median / p95 | GPU median / p95 | Peak draws / triangles |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Busy Kitewick stall | Portrait | 721 / 42 | 16.7 / 18.1 ms | 3.5 / 5.0 ms | 9.1 / 19.2 ms | 349 / 3.09 M |
| Busy Kitewick stall | Landscape | 721 / 42 | 16.7 / 21.8 ms | 3.5 / 4.4 ms | 10.4 / 19.5 ms | 389 / 3.39 M |
| Busy Kitewick stall | Desktop | 721 / 42 | 16.7 / 17.3 ms | 3.4 / 4.2 ms | 7.4 / 15.1 ms | 405 / 3.38 M |
| Plum Rally at the inn | Portrait | 477 / 28 | 16.5 / 22.2 ms | 3.3 / 3.9 ms | 7.0 / 20.1 ms | 235 / 2.49 M |
| Plum Rally at the inn | Landscape | 482 / 28 | 16.6 / 21.4 ms | 3.3 / 3.8 ms | 8.3 / 19.1 ms | 284 / 2.70 M |
| Plum Rally at the inn | Desktop | 479 / 28 | 16.7 / 17.3 ms | 3.3 / 3.7 ms | 6.5 / 23.8 ms | 280 / 2.74 M |
| Kitewick launch in motion | Portrait | 1,336 / 79 | 16.7 / 22.7 ms | 3.9 / 4.4 ms | 9.4 / 17.4 ms | 481 / 3.56 M |
| Kitewick launch in motion | Landscape | 1,337 / 79 | 16.7 / 17.2 ms | 4.1 / 4.6 ms | 11.1 / 19.9 ms | 597 / 4.19 M |
| Kitewick launch in motion | Desktop | 967 / 57 | 16.7 / 18.2 ms | 3.9 / 4.7 ms | 9.2 / 20.8 ms | 579 / 4.27 M |
| Storm Crown late fight | Portrait | 1,404 / 83 | 16.7 / 22.7 ms | 2.8 / 4.4 ms | 8.2 / 17.1 ms | 229 / 1.13 M |
| Storm Crown late fight | Landscape | 1,406 / 83 | 16.7 / 21.8 ms | 3.0 / 4.5 ms | 7.5 / 16.9 ms | 234 / 1.22 M |
| Storm Crown late fight | Desktop | 1,308 / 77 | 16.6 / 22.8 ms | 2.9 / 4.3 ms | 5.9 / 13.5 ms | 228 / 1.13 M |

At the busy stall, projected actor centres fell within the camera frame for 8–9 in portrait, 11 in landscape and 10–11 on desktop. The desktop launch followed the pilot wind on the board. The two touch layouts rode the moving deck.

Median frame intervals ranged from 16.5 to 16.7 ms and game CPU p95 reached 5.0 ms. GPU p95 ranged from 13.5 to 23.8 ms. It exceeded the 16.7 ms frame period in every touch-emulated scene and in the desktop launch and rally. The longest single rally gap ranged from 66.8 to 70.9 ms across layouts. Physical handset timing remains open.

JavaScript exception and WebGL warning counts were zero. Chrome logged two pre-gesture Web Audio warnings during the staged desktop fight. URL-identified HTTP 404s were favicon requests. The desktop log also retained five 404 messages without URLs. Raw frames, timer samples, warning logs and stills are in `/tmp/skyreach-v2/perf-7c`.

# Reading the islands from below

## Starting point

The evening key, soft plum shadows, warm grass, red cloth and the single cool accent of wind and glass belong to the Reach. In flight the eye should pick out the destination by its side, even when the entire top has disappeared. The sun stays the brightest thing. Keep the existing ground, coast and cliffs, including every physical chip in the Orchard cut.

The starting archive is `c84be8d4f5578a7bd1dc1b3fb9a2e0599b44b27f`. I ran the production game on a private loopback with the game’s fixed media clock, fresh start and no governor. I sampled the ordinary Westgate walk, then reset the rider at each approach and used keyboard board and forward input through the normal third-person rig. Separate quiet passes hide the HUD. These are posed flight starts in the real world. Arrival notices in a short sequence can refer to the previous stop. The hand-played opening first exposed the problem on a fall under the first rope bridge.

| View | Fault at the original lens |
|---|---|
| [Westgate](isleArt/before-gate-l.jpg) and [the rope bridge](isleArt/before-pass-l.jpg) | The red kite and the first crossing are clear. The harbour and the orchard have the same stone lip when the grass is out of sight. |
| [Orchard pair](isleArt/before-twin-d.jpg) and [the gap](isleArt/before-lane-p.jpg) | The tiny islands end in bare brown points. A pendant garden should identify them from either side. |
| [Kitewick from the west](isleArt/before-kites-l.jpg) and [east](isleArt/before-harbour-d.jpg) | Most of a 78 m keel is featureless from the lower route. The town deserves a structure that explains the lift and reads over a 100 m gap. |
| [Millstone](isleArt/before-bread-d.jpg) and [Goatfell](isleArt/before-highsalt-p.jpg) | Half a screen of cliff reads much the same at both, even with the lantern string. Give the mill a wheel and the high pasture a seam of pale broken columns. |
| [Windfall](isleArt/before-falls-l.jpg) and [Lanternwood](isleArt/before-mist-l.jpg) | The same colour and root treatment conceals which is a lake and which is a forest. |
| [Mushroom Terraces](isleArt/before-spores-d.jpg) and [Embers](isleArt/before-ashes-p.jpg) | The change in elevation reads mainly from sky colour. Give the low mushroom cliffs a living underside and keep the high chime clear against the stone. |

## Read receipt and working limits

I read REMASTER, the ten laws, §§4, 5 and 11 of the graphics bible and the terrain and surface notes in max-ladders §§8 and 11 and threejs-ecosystem §2.16.

| Entry | API | Starting values and trap |
|---|---|---|
| §4.1–2, §5.4 | Island vertex tint and occlusion, strike and ROCK_BED | Keep the 5.45 m inclined bed. Vary groups of beds over 10–24 m. Avoid narrow, regular level lines and shader relief. |
| §4.4 | BIOME_PAL and the existing terrain attributes | Fork the warm stone, pale lime, mineral seams and forest shade at biome scale. Leave light, fog and paths alone. |
| §5.1–2, §5.6–8 | cliffPoint and the cooked flank rings | Sample the exact wall. Use tapering mineral fans in groups several metres across. Preserve the physical wall and avoid free-floating panels or false steps. |
| §5.9 | MeshBuilder, SceneryBuilder and detail | Keep one existing prop draw. Use braces and sheets sized for a 40–120 m approach. Keep the biggest reads in all ranges. Fund them by cutting hidden caps and little hardware from the repeated trusses. |
| §11.2, §11.6 and §11.9 | Fresh production build, fixed-clock input, camera and pass counters | Keep the original game lens at 1440×900 high, 874×402 and 402×874 mid. Assess shape and size in actual gameplay. No lighting or grade matching. |

Baseline underworks across the island set cost 166,216 triangles near, 151,960 in the middle and 94,580 far. The heaviest of the first 26 flight and walking samples cost 3,841,468 triangles at desktop, 3,202,865 portrait and 3,781,724 landscape including shadows. The aim is to stay within that cost, keep the static draw count and preserve every collider byte. These are headless viewport readings. Physical handset performance is still open.

## What to look for on the road

The first crossing has two views. Come in beside the red kite and the folded half sun under Westgate marks home. Look back from below the next rope and the flowers carry the Orchard down into the gap. The high bough stays on the south bank so the westbound ride has room on the other side.

| Flight | Before | After | Detail to follow |
|---|---|---|---|
| Homeward | [Desktop](isleArt/before-gate-d.jpg) · [Landscape](isleArt/before-gate-l.jpg) | [Desktop](isleArt/after-gate-d.jpg) · [Landscape](isleArt/after-gate-l.jpg) | Red and ivory linen stretched around a brass pivot on the east face |
| Orchard crossing | [At the lip](isleArt/before-twins-l.jpg) · [Below](isleArt/before-pass-l.jpg) | [At the lip](isleArt/after-twins-l.jpg) · [Below](isleArt/after-pass-l.jpg) | Rose stone and a fringe of pink flowers above the catch net |
| Orchard Steps | [Side](isleArt/before-twin-d.jpg) · [Underneath](isleArt/before-lane-p.jpg) | [Side](isleArt/after-twin-d.jpg) · [Underneath](isleArt/after-lane-p.jpg) | Three tiers of petals with turned lips and a paler reverse |
| Kitewick | [West](isleArt/before-kites-l.jpg) · [East](isleArt/before-harbour-d.jpg) | [West](isleArt/after-kites-l.jpg) · [East](isleArt/after-harbour-d.jpg) | Four pairs of curved timber knees around the keel, stitched pennants, a bronze weight and open sky behind the braces |
| Millstone | [Over the fields](isleArt/before-spelt-l.jpg) · [Beneath](isleArt/before-bread-d.jpg) | [Over the fields](isleArt/after-spelt-l.jpg) · [Beneath](isleArt/after-bread-d.jpg) | Stubble above an eight-sail wheel. An open toothed wheel faces the far side. Both are fixed scenery. |
| Goatfell | [Southwest](isleArt/before-highsalt-p.jpg) | [Southwest](isleArt/after-highsalt-p.jpg) | Blunt salt columns that split and step back along the cliff |
| Windfall | [Lake](isleArt/before-glassworks-l.jpg) · [Keel](isleArt/before-falls-l.jpg) | [Lake](isleArt/after-glassworks-l.jpg) · [Keel](isleArt/after-falls-l.jpg) | Sage grass thinning over pale ledges and long green mineral points |
| Lanternwood | [Underside](isleArt/before-mist-l.jpg) | [Underside](isleArt/after-mist-l.jpg) | Amber light between the ribs of heavy seed pods |
| Mushroom Terraces | [Above](isleArt/before-mushrooms-l.jpg) · [Below](isleArt/before-spores-d.jpg) | [Above](isleArt/after-mushrooms-l.jpg) · [Below](isleArt/after-spores-d.jpg) | Heather grass over plum rock. Scalloped fans glow along the folds of their gills. |
| Shrine of Embers | [Approach](isleArt/before-amber-l.jpg) · [Bell](isleArt/before-ashes-p.jpg) | [Approach](isleArt/after-amber-l.jpg) · [Bell](isleArt/after-ashes-p.jpg) | Saffron grass above burnt orange shards around the resonator |

The large fields of colour follow the existing patch pattern shared by terrain and grass blades. On the rim, exposure, slope and soil cover let stone show through between the paths. Farther down, groups of beds collect broad mineral stains. The inclination agrees with the original cliff cuts. Each formation uses the actual wall triangles for its roots. New ornaments are scenery and have no collision. A rider deliberately leaving the routes can fly through them.

## Cost and clearance

The comparison uses the starting archive plus only the six island files for the second build. The changes use the existing surface attributes, prop meshes and distance ranges. Packing the three fixed masks together leaves tint, occlusion and depth at full precision until the final colour pass. Each island now writes its detail ranges straight into the index buffer. The truss lamps share four profiles and the short streamers need just three fabric panels. No new shader, material, light or frame callback is involved.

| Underworks across 166 islands | Before | After |
|---|---:|---:|
| Vertices | 261,630 | 241,173 |
| Triangles near | 166,216 | 149,816 |
| Triangles at middle distance | 151,960 | 121,812 |
| Triangles far | 94,580 | 72,180 |

[Island counts and collider hashes](isleArt/islands.csv) cover the underworks built on their own with the regular scenery builder and distance packing. Each SHA-256 covers the contiguous position bytes and then the triangle index bytes for that island’s solid mesh. All 166 match their originals. Terrain triangle counts match at every distance. A separate comparison of the packing change also matched every terrain and underworks attribute, index and bound against the unpacked art version.

[Generation times](isleArt/generation.csv) cover terrain construction and the underworks batch in Node. After one warm-up per build I alternated the order for twelve pairs. The median was 358.87 ms before and 355.73 ms after. Treat that small difference as timing noise on a shared machine.

| Fixed quality, 98 frames per viewport | Mean triangles before → after | Peak triangles before → after | Mean draws before → after |
|---|---:|---:|---:|
| Desktop high | 2,722,217 → 2,714,777 | 4,055,463 → 4,039,211 | 461.20 → 461.67 |
| Portrait mid | 2,325,256 → 2,321,675 | 3,473,336 → 3,441,118 | 371.39 → 371.97 |
| Landscape mid | 2,763,157 → 2,753,746 | 4,033,363 → 4,006,257 | 485.82 → 486.27 |

[Frame counters and ride starts](isleArt/survey.csv) include shadows, scene and post. The changing extent of the scenery can bring an existing batch into view sooner. The two Orchard batches now extend well below the grass. Across this sample the largest local increases were seven draws at portrait `landing` and 50,594 triangles at portrait `stream`. Isolated frames also vary with moving scenery. Moving the harbour weight 3.9 m higher brought Kitewick’s culling sphere back to its old radius. With the governor enabled I repeated the 26 HUD frames in both phone orientations. Portrait peaked at 3,201,487 triangles and landscape at 3,772,294. These counts do not establish frame time or thermal behaviour on a physical phone.

[Route clearance](isleArt/clearance.csv) covers 15,137 points at roughly half-metre intervals on 61 curves for currents, lifts and wind roads, including dormant lanes. Some curves share a route name. I tested each point at its own height, 0.88 m higher and 1.71 m higher against the triangles of the new scenery in its rest pose. The tightest pass was on the Orchard overpass, 4.93 m from the centreline against a 4.2 m radius.

The fixed-quality rows in the frame survey also give the nearest island decoration to the line of sight. I sampled 16 points from the camera to each of three heights above the rider’s feet (0, 0.8 and 1.61 m). Across 294 poses those points stayed at least 1.93 m from these additions. An earlier fan under Windfall crossed the camera on the way to the mill. It now grows farther round the wall.

## Replaying the measurements

Each survey starts on a new local page with the fixed clock and seeded random source from `tools/media/init.js`, fresh storage, virtual time and keyboard input. Use `?media&fresh&nogov&tier=desktop` for `d` and `tier=phone` for `p` and `l`. Phone viewports used device scale 2. Remove `nogov` for rows marked on. The HUD is visible in `approach` and hidden in `quiet` and `skyline`.

Run ten steps at 60 Hz, then hold forward for 105 steps. In `approach`, draw one extra frame at each endpoint. Release forward, equip the level-five diagnostic kit and run eight steps. For each flight row, reset the rider at the recorded start and snap the normal chase rig behind the bearing and elevation toward the look point. Run two steps, press board and forward together for four, release board and continue for 28. Render the following step, release forward and run two more. The world and rig advance on every step. Only the listed samples draw. The paired captures agree in rider position, camera position and field of view within the precision of the CSV.

I also inspected the upper and lower routes in a separate live-source Lantern Tide preview. The pods and gills hold their warm edges against the darker sky. The daylight gallery and counters above isolate the island work.

The isolated production build and TypeScript check passed. The render and world suites passed all 274 tests across 51 files. I reran the 13 save tests after restoring their archived JSON fixtures to the isolated copy.

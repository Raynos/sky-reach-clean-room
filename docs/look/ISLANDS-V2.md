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

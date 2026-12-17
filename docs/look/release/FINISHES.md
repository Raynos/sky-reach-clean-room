# The places you miss when you start at Westgate

**Sky Reach d35fa3c · 17 December 2026** · [Compare the game in three layouts](../COMPARISON.md) · [Sound](../SOUND.md)

The last finish to turn up was the water in a shepherd’s trough. Take Wick’s Iron Brute posting, follow the trail to Skyfold and turn back to the pasture. This is the only stop in the sample where the world mesh carries `glow/22`. Two other good places to check are the mill race for `plain/27` and the Crown fight for `plain/28`. A pass through the launch alone misses all three.

## What reached the renderer

Each link opens the record by scene. The camera and scenery ran at the ordinary game settings for each window. The two phone sizes are Chromium touch emulation on a Mac.

| Window | Visits and actions | Kind and finish pairs | Camera shader sources | Other camera only | Unseen resident finishes | Script or page errors |
|---|---:|---:|---:|---:|---:|---:|
| [1440 × 900](finishes-desktop.json) | 23 | 38 | 22 | 3 | 0 | 0 |
| [402 × 874](finishes-portrait.json) | 23 | 38 | 22 | 3 | 0 | 0 |
| [874 × 402](finishes-landscape.json) | 23 | 38 | 22 | 3 | 0 | 0 |

| Kind | Low five bits of the surface tag in [MeshBuilder](../../../src/util/meshBuilder.ts) |
|---|---|
| Plain | 0, 1, 2, 3, 4, 5, 8, 9, 12, 13, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31 |
| Foliage | 0, 16 |
| Glow | 0, 1, 21, 22, 26 |
| Metal | 0, 1 |
| Grass, rock and water | 0 each |

[The capture](../../../tools/playtest/finishes.mjs) starts in a disposable workshop. It visits 18 scenes and includes five extra windows for the ram reversal, Galespine strings, the horn, Harrow and Skyfold. After each draw submission it records the camera, shader sources and packed surface values in the submitted geometry. The final scene traversal looks for any resident values missed by the combined windows. All layouts saw the same set. Shader identity uses the material name or type and a hash of the source pair. The three other-camera sources include shadow passes. These counts describe source combinations, independent of the number of compiled GPU programs.

A batch can span hundreds of metres. Some triangles may be off screen, occluded or outside the active draw range. This check establishes which batches were used. The [paired photographs](../COMPARISON.md), [flight through town](FILM.md), [twelve hunts](../WICKS-TWELVE.md) and [street, inn and battle captures](PERFORMANCE.md) show what a player sees. Skyfold illustrates why a visit to a side road matters even for a small prop.

## Repeat locally

Serve the workshop build on its own local port. Use one browser at a time. Read the `unseen`, `unobserved` and `errors` fields along with the scene names, as timing can affect the visible attacks.

```sh
for view in desktop portrait landscape
do
  node tools/playtest/finishes.mjs http://127.0.0.1:5794 "/tmp/finishes-$view.json" "$view"
done
```

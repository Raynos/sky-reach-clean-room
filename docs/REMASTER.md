# Remaster: Sky Reach

A graphics remaster takes this room to the maximum look and feel,
by `docs/HOW-TO-GRAPHICS-BIBLE.md`: its ten laws first, then each
area's whole section before building in it. It starts when Jake
says so. Bible §3 to §10 were being written when this was made; the
technique names cited from them may move.

## Keep

One pastel look and the cloud sea: the audit names these as the
room's strength. The style is the zone's own, from
`ZONE-DESCRIPTION.md`, Look:

> A storybook painting of an evening above the clouds: the sun low
> and ahead, never moving, and nothing in the frame ever black.
> Warm everywhere, with wind you can always see and one cool accent:
> the cyan glow of the hover bridges and the wind.

The sun never moves, so there is one light key to set, not a day.

## What reads as prototype

Graphics scored 6.3 of 10 at `6471a38`, which is still the head; the
last five commits only shot `docs/media/`. The audit's read: toy
trees and houses, flat grass. The room's own notes add:

- Captions marked "Weak:" in `docs/media/` say elites and bosses are
  small, pale or half out of frame; Zephra "reads as a wash of light
  more than a shape".
- In the golden stills the cumulus towers are faceted lumps and the
  trees are round blobs on cones.

## Where the picture is made today

- `src/render/engine.ts`: three's `WebGLRenderer`; its own sun shadow
  map, HDR scene with MSAA, bloom chain, light shafts and grade.
- `src/render/shared.ts` and `materials.ts`: every world material is
  the room's own `ShaderMaterial` on shared GLSL (light, shadow, fog),
  "so the whole frame shares one light, one fog and one hand".
- `src/render/sky.ts`: a painted dome, cumulus towers as "a pile of
  displaced spheres", far banks, and the cloud sea as one huge disc.
- `src/world/flora.ts`: trees, bushes and boulders baked per island
  into one mesh, with per-part AO, sway and a light-through value.
- `src/render/grass.ts`: instanced tufts that glow against the sun.
- 18 `ShaderMaterial` builds (the name is in 11 files); no
  `onBeforeCompile`; no three lit material in the world. three 0.187.

## Numbers to hold

- The busiest view seen: the Goatfell meadows in a new game, about
  1.9M triangles and 420 draws, in a browser (`NEXT.md`).
- Presets in `engine.ts`: low, mid, high; shadow 1024 / 2048 / 2048
  over 60 / 75 / 85 m; grass density 0.5 / 0.8 / 1.
- No phone number exists (`NEXT.md`); label each "desktop viewport".

## Already in the room

- `src/render/governor.ts`: trades buffer resolution, then shadow,
  shaft and grass tiers, for a steady frame rate (`?nogov` turns it
  off). The bible lists governors as untried (§1.9); this room has one.
- `tools/media/` shoots `docs/media/`; `tools/playtest/` has the bot,
  its runner and three saves. 47 test files, 395 tests (`NEXT.md`).
- No `docs/LOOK.md` yet. Start it from the Look section above; the
  bible's read receipts go at its top.

## First five from the bible

1. **bible §1.1, `WebGPURenderer` with a node post chain.** All world
   materials pass through one file, so the port has one seam; 18
   `ShaderMaterial`s is fewer than the Western room's 51, ported in an
   evening.
2. **bible §1.4, fewer draws: blocks, a phone LOD.** 420 draws at
   Goatfell will cost two to three times as much on the new renderer.
3. **bible §3.3–3.4, clouds as lobes on a level base, lit by thickness
   toward the sun.** The cloud sea and towers are the room's frame;
   they are faceted sphere piles now.
4. **bible §2.10, wrap light and a grey fill for leaves.** Sun behind
   the trees and grass is the storybook evening; it keeps shade warm.
5. **bible §5.9, buildings and props as geometry.** The toy houses are
   the audit's complaint; buildings by grammar worked in both rooms.

## Traps that apply

- **Far distance (law 1, bible §5).** The far islands and towers are the
  view from every edge. Far form painted into a sky shader failed three
  times in the Western room; a real far mesh worked in the industrial
  town room.
- **Vegetation (bible §6).** Trees with volume and grass as a lit
  field failed in both remastered rooms. Measure a tree's screen
  size at the game's lens first (law 5).
- **Clouds by trial (law 4).** the Western room spent eight commits on
  noise clouds; lobes on a base held. Build that first.
- **Neon cyan (law 9).** The bridges and wind are the one cool
  accent. Keep bloom tight and the cyan bounded, or it swallows them.
- **Draws on the new renderer (law 6).** Plan the draw count before
  any effect; the Western room's first spike drew 4,810 times at 27 ms.

## One night, in order

1. Shoot the baseline: the golden frames in `docs/media/golden/`,
   all three views, plus draws and triangles per frame.
2. Start `docs/LOOK.md` from the Look section; write read receipts
   for bible §1 and §3.
3. §1.1: bring up `WebGPURenderer` behind a URL switch with the post
   chain; port `shared.ts` and `materials.ts` first.
4. §1.4: count Goatfell's 420 draws by kind and batch the largest;
   measure it on both renderers.
5. §3: rebuild one cumulus tower as lobes on a level base; re-shoot
   the cloud sea and the whole reach.
6. Shoot the phone tier of every changed frame, with the governor on
   and off; commit per step.

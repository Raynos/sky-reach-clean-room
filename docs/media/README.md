# Sky Reach media library

Pictures and short videos of the game as it is, organised so an agent
arriving cold can see what the game is, how it looks and plays, and why
it is built that way, before reading any code.

## The game in one paragraph

Sky Reach is a single-player game that plays like one zone of an MMO:
a cube of sky about 500 m on a side, filled from the cloud sea to the
top with floating islands. The Underglow sits low under the road isles,
the road isles and the village of Kitewick fill the middle band, the
Gale Heights climb above them, and the Storm Crown caps the cube. The
light is golden hour forever and there is no weather, so the zone
changes with altitude instead. The hero, the Reachwarden, rides a
hoverboard along wind rivers, updrafts, gust vents and glow bridges,
dives and catches the board in mid-air, rides Old Mossback the sky
whale, boards the pirate flagship the Cinder Gull, and levels from 1 to
12 through a ten-quest main story ending against Captain Vane Harrow
and the chained wind Zephra, with ten side quests, bounties and
happenings. It is phone first (portrait and landscape touch HUDs) with
a full desktop HUD, third person with first person for ranged weapons,
and is built in TypeScript with three.js and Rapier, no server. The
brief is `README.md` and the zone spec is `ZONE-DESCRIPTION.md` at the
repo root.

## How it is organised

Each folder has a README that shows its pictures inline. Every caption
says what is in the frame, where it is in the game (a place,
coordinates, or how to reach it) and why it is like that, pointing at
the doc or code that holds the reason. Where something is weak, the
caption says so and starts "Weak:".

| Section                         | What is in it                         |
|---------------------------------|---------------------------------------|
| [zone/](zone/README.md)         | Every part of the map, every altitude |
| [golden/](golden/README.md)     | Fixed golden frames, HUD off          |
| [hud/](hud/README.md)           | The HUD in three layouts; every panel |
| [combat/](combat/README.md)     | Enemies, elites, bosses, weapons      |
| [features/](features/README.md) | One showcase per system               |
| [clips/](clips/README.md)       | Gameplay videos, 10 s or less         |
| [trailer/](trailer/README.md)   | Two trailers, landscape and portrait  |

In all: 144 stills (zone 53, golden 18, HUD 19, combat 31, features
23), each shot in portrait, landscape and desktop, so 432 takes; 21
clips with their posters and 4 trailers; about 100 MB.

## What is not here yet

- Day, night and storm frames: the game has none. The light is golden
  hour forever and there is no weather (`ZONE-DESCRIPTION.md`, Look),
  so zone/ and golden/ vary by altitude and by part of the map instead:
  the Underglow, the road isles, the Gale Heights, the Storm Crown and
  the cloud sea.
- Loot orbs: the game picks loot up almost as it drops, so a staged
  kill showed only dust and a higher marks counter. The still was
  dropped.
- The hawk in flight: the hawk launcher's still shows the launcher
  and its sight but not the hawk, and is marked Weak.
- Flying foes up close: Stormcrows, Skyrender and Galecaller dive
  straight at the lens when engaged and fill the frame with a wing.
  Their stills spawn them unengaged, so they hang back over the
  hero; the captions say so.
- The play-test bot (`tools/playtest`) runs on wall-clock timers and
  would race in stepped clips, so nothing here uses it.
- Sound in the clips: clips are silent by spec. The trailers carry the
  game's own score and effects, rendered offline.

## Single-view shots

None. Every still has a portrait, a landscape and a desktop take.

## Below the floor

None. Every section is at or above its floor.

## Hooks added

None. Everything is driven from the page through the game's own
handle (`window.__dbg.game`) and flags that already existed: `?fresh`
starts a new game without the title card and `?nogov` turns off the
resolution governor (which would read stepped frames as slow). The
adapter also switches the governor off and sets the quality tier
from the page. The patches it makes (keep the hero alive, stop
natural spawns, no camera shake, a held field of view) are page-side,
in `tools/media/adapter.js`, and none changes play.

## How it was shot

The stills were shot from the production build of commit `7dfbbcf`,
served locally, on 2026-12-01; the clips and trailers from commit
`2b9ea44` on 2026-11-30. The game's code is the same at both: the
commits between them add only this library.

- **Stills** are shot three times, once per layout, each with that
  layout's own HUD: 402x874 portrait and 874x402 landscape (both
  rendered at device ratio 2 and scaled down), and 1440x900 desktop,
  JPEG quality 80. Golden frames keep the HUD off in all three. Each
  section README shows a shot's three takes in one row; click a take
  for its full size.
- **Clips** are frame-stepped: the page runs on a fixed 60 Hz clock
  (`tools/media/init.js`, with `performance.now` and `Date.now` on
  that clock too), the shooter freezes the game every two simulation
  frames, takes a screenshot and thaws it, and ffmpeg assembles the
  frames at 30 fps (libx264, CRF 28, `+faststart`, no audio). CSS
  animations are paused with the game between frames.
- **Trailers** are recorded the same way at 1920x1080 and 1080x1920
  with the HUD off, cut on a 104 bpm grid, and scored offline from the
  game's audio code (`tools/media/trailer/audio.ts`).
- Every shot starts from a fresh save with `?media&fresh&nogov` (the
  title card with `?media&nogov`), the governor off, the phone quality
  tier (medium; trailers high), a seeded RNG and natural spawns off.
  Most stage the scene directly: the story is stepped to the right
  quest with the game's own dev hooks, the hero is given that stage's
  gear and teleported, enemies are spawned, the hero cannot die and
  the camera is held. Some use the game's own spawns instead (the
  Gull's deck crew, Bosun Grask, the kite raid). That is staging, not
  play: the frames show what a player would see at that moment, but
  the moment was set up by script.

## Re-shooting it

The scripts are in `tools/media/` (its `README.md` lists each file).

```sh
# 1. build a committed HEAD in a scratch copy, outside the repo
mkdir -p "$TMPDIR/media-build"
git archive HEAD | tar -x -C "$TMPDIR/media-build"
ln -s "$PWD/node_modules" "$TMPDIR/media-build/node_modules"
(cd "$TMPDIR/media-build" && npx vite build)
node tools/media/serve.mjs --dir "$TMPDIR/media-build/dist" \
  --out "$TMPDIR/media-frames" --port 5211 &

# 2. shoot (one agent-browser session, closed at the end)
node tools/media/shoot.mjs list            # every id
node tools/media/shoot.mjs zone/ hud/bag   # sections and/or ids
node tools/media/shoot.mjs --view d zone/  # one view of a section
node tools/media/shoot.mjs all             # everything

# 3. captions: edit shots.js / clips.js after looking, then
node tools/media/readme.mjs

# 4. trailers: record both aspects, the card, the sound, then cut
node tools/media/trailer/shoot.mjs l all
node tools/media/trailer/shoot.mjs p all
node tools/media/trailer/shoot.mjs l --frames "$TMPDIR/media-frames" card
node tools/media/trailer/shoot.mjs p --frames "$TMPDIR/media-frames" card
node tools/media/trailer/render.mjs
node tools/media/trailer/cut.mjs "$TMPDIR/media-frames" docs/media/trailer

# 5. check, then clean up
node tools/media/check.mjs
kill %1; rm -rf "$TMPDIR/media-build" "$TMPDIR/media-frames"
```

`render.mjs` runs a Vite dev server whose cache goes to
`node_modules/.vite-media-audio`; run it from the scratch copy (with
the cache path pointed outside `node_modules`) to keep the checkout's
`node_modules` untouched.

Judge every picture before committing it: reject a black or loading
frame, a clipped hero, debug overlays, or a frame that does not show
what its caption says.

Sizes: this folder is in git, so keep stills at their view's size
(JPEG q80), clips under about 3 MB each, trailers under 15 MB, and the
whole folder under 120 MB.

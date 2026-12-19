# Sky Reach media library

Pictures and short videos of the game as it is, organised so an agent
arriving cold can see what the game is, how it looks and plays, and why
it is built that way, before reading any code.

## The game in one paragraph

Sky Reach is a single-player game that plays like one zone of an MMO:
a cube of sky about 500 m on a side, filled from the cloud sea to the
top with floating islands. This library shows V2, the full remake:
the hero, the Reachwarden, learns to fly a paper kite with Marshal Oda
at Westgate, owns a board in the first minutes and rides it along
wind rivers, updrafts, gust vents and glow bridges; then, with the
same move, flies the whole timber town of Kitewick, which casts off
from its stone island under one great kite sail and is led through
the Gale Heights and alongside the pirate flagship the Cinder Gull.
The Underglow sits low under the road isles, the road isles and
Kitewick fill the middle band, the Gale Heights climb above them and
the Storm Crown caps the cube; the light is golden hour forever and
there is no weather, so the zone changes with altitude instead. Ten
chapters and 45 objectives take the hero from level 1 to 12 through
the Rootvault in an island's keel, Old Mossback the sky whale, the
Gull's decks and hold, and the final fight against Captain Vane
Harrow and the chained wind Zephra, then home to take Oda flying; side
quests, bounties, happenings and the people of the Reach, who call
you from the Reach panel, fill the rest. It is phone first (portrait
and landscape touch HUDs) with a full desktop HUD, third person with
first person for ranged weapons, and is built in TypeScript with
three.js and Rapier, no server. The brief is `README.md` and
`ZONE-DESCRIPTION.md` at the repo root; the remake is
`docs/V2-FULL-REMAKE-PLAN.md` and its state is `NEXT.md`.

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
| [trailer/](trailer/README.md)   | The 30 s trailer, with sound          |

In all: 151 stills (zone 55, golden 20, HUD 20, combat 32, features
24), each shot in portrait, landscape and desktop, so 453 takes; 20
clips (22 files: two are shot in both portrait and landscape) with
their posters, and one trailer in three files (the master, a web copy
and a silent loop); about 162 MB.

## What is not here yet

- Day, night and storm frames: the game has none. The light is golden
  hour forever and there is no weather (`ZONE-DESCRIPTION.md`, Look),
  so zone/ and golden/ vary by altitude and by part of the map instead:
  the Underglow, the road isles, the Gale Heights, the Storm Crown and
  the cloud sea.
- Loot orbs: V2 still pulls loot to the hero a third of a second after
  it drops (`ORB_MAGNET_R` in `src/game/director/loot.ts`), so a staged
  kill shows only dust and a higher marks counter. No still.
- The hawk in flight: the hawk launcher's still shows the launcher
  and its sight but not the hawk, and is marked Weak.
- Flying foes up close: Stormcrows, Skyrender, Galecaller and the
  Driftrays dive straight at the lens when engaged and fill the frame
  with a wing. Their stills spawn them unengaged, so they hang back
  over the hero; the captions say so.
- The hero steering Kitewick on its line: the stills set the town at
  its high berth and broadside to the Gull through the journey's own
  save (`zone.kitewick.restore`), and the clip shows the cast-off, but
  nothing shows the hero leading the town through the sky by its line
  (main quest "Cast off" to "Bring Kitewick alongside").
- The last ride: the ending is shown by its card (hud/victory); taking
  Oda flying after it (main quest "The Storm Crown", last step) is not
  shot.
- The Keelwarden for a whole clip: his slam throws the hero far back,
  even spawned unengaged with the hero kept alive, so the clip loses
  him in its last seconds (Weak in its caption). Changing that is game
  code, which this lane does not touch.
- The play-test bot (`tools/playtest`) runs on wall-clock timers and
  would race in stepped clips, so nothing here uses it.
- Sound in the clips: clips are silent by spec. The trailer carries the
  game's own score and effects, rendered offline.

## Weak

Shots whose captions start a "Weak:" line, by section:

- zone: great-updraft.
- golden: great-updraft.
- combat: driftrays, old-butterhorn, whistling-meg, mother-gloom,
  sunscale, the-echoing-warden, captain-vane-harrow, hawk-launcher,
  flintlock.
- features: mossback-sings.
- clips: the-keelwarden, starfall, kitewick-casts-off.
- trailer: it opens hazy, and two shots are small in frame
  ([TRAILER-30.md](trailer/TRAILER-30.md), What is still weak).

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
natural spawns, no camera shake, a held field of view, the
neighbours' overheard lines hidden) are page-side, in
`tools/media/adapter.js`, and none changes play. So is the trailer's
look (less blur and wind, a solid board trail, no storm wall, light
shafts or loose loot), which only its shots ask for. Kitewick is set
aloft through its own journey save (`zone.kitewick.restore`) and cast
off through its own launch (`launch` and `takeLine`).

## How it was shot

This library shows V2, the full remake. The stills and clips were shot
on 2026-12-17 from the production build of commit `1d674b3`, served
locally; the game's code last changed at `d5d15e8`, and the commits
after it touch only `NEXT.md`. The trailer was shot the same way on
2026-12-18 from commit `7066b90`, with the shots of `539e9cd`. The
library replaces the V1 library shot on
2026-12-01 at `7dfbbcf`: every V1 shot was re-shot, the ones whose
subject V2 moved or remade were re-aimed (Kitewick's market, its
wharf, the kite raid, which now hunts the Anchorhold ferry, the
happenings round the town, the launches), and new ones were added
for what V2 is about (Oda's kite, Kitewick under sail and alongside
the Gull, casting off, the ram on Westgate's shoulder, the Reach
panel). Nothing was dropped.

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
- **The trailer** is recorded the same way at 1920x1080 with the HUD
  off, cut on a 104 bpm grid, scored offline from the game's audio code
  (`tools/media/trailer/audio.ts`), and mastered over a layer of booms,
  risers and hits (`tools/media/trailer/design-30.json`).
- Every shot starts from a fresh save with `?media&fresh&nogov` (the
  title card with `?media&nogov`), the governor off, the phone quality
  tier (medium; the trailer high), a seeded RNG and natural spawns off.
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

# 4. the trailer, all of it: records its 15 shots and the card, then the
#    score, the cut, the sound design, the review, the web copy and loop
AUDIO_PORT=5232 node tools/media/shoot.mjs --url http://127.0.0.1:5211 \
  --workers 2 trailer
#    again from the same frames, after a change to the edit or the sound
node tools/media/trailer/make.mjs --from "$TMPDIR/media-frames"

# 5. check, then clean up
node tools/media/check.mjs
kill %1; rm -rf "$TMPDIR/media-build" "$TMPDIR/media-frames"
```

The trailer's files change only when its review passes; its strips are
in `tmp/trailer-make/review`. Add `--out tmp/try` to step 4 to try it
away from this folder. `render.mjs` starts its own Vite server on
`AUDIO_PORT` with a cache of its own (`node_modules/.vite-media-audio`);
delete that folder after.

Judge every picture before committing it: reject a black or loading
frame, a clipped hero, debug overlays, or a frame that does not show
what its caption says.

Sizes: this folder is in git, so keep stills at their view's size
(JPEG q80), clips under about 3 MB each, and the whole folder under
170 MB. The trailer runs at about 11 Mbps so its wind, particles and
fast moves never block. `tools/media/floors.json` (`trailers.files`)
caps the master at 45 MB, the web copy at 24 MB and the loop at 8 MB.
V2's denser islands make the same q80 stills about half again as heavy
as V1's (zone/ went from 13 to 20 MB). If the folder must shrink, the
clips are the place: raise a clip's `crf` in `clips.js`.

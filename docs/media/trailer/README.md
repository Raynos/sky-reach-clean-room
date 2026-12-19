# Trailers

Two cuts, 30 s and 15 s, each in landscape (1920x1080) and portrait
(1080x1920), H.264 at 30 fps with sound. Every shot is the game itself
(V2) with the HUD off, at the game's high quality tier, recorded frame
by frame on the fixed clock; the edit is cut to a 104 bpm grid (the
game's flight theme), and the sound is the game's own score, stingers
and effects rendered offline through its own mix
(`tools/media/trailer/audio.ts`). The last three seconds are the title
card. Staging is the same as the stills: the story is stepped to the
right quest, foes are spawned, the hero cannot die, lenses are held.
The first frame of each cut is its cover: the cut opens straight on the
whole Reach, with no fade from black.

| File                                                       | Length |
|------------------------------------------------------------|--------|
| [sky-reach-30s.mp4](sky-reach-30s.mp4)                     | 30 s   |
| [sky-reach-30s-portrait.mp4](sky-reach-30s-portrait.mp4)   | 30 s   |
| [sky-reach-15s.mp4](sky-reach-15s.mp4)                     | 15 s   |
| [sky-reach-15s-portrait.mp4](sky-reach-15s-portrait.mp4)   | 15 s   |
| [sky-reach-trailer-30s.mp4](sky-reach-trailer-30s.mp4) new | 30 s   |

## The new 30 s cut (polished, landscape)

![Poster, the new 30 s cut](sky-reach-trailer-30s-poster.jpg)

[sky-reach-trailer-30s.mp4](sky-reach-trailer-30s.mp4) is the new cut:
1920x1080 only, about 11 Mbps (43 MB), sound mastered to -14 LUFS with
a sound-design layer (booms, a riser, whooshes, hits, a sting) under
the game's own score, quiet under the world and loud in the fights.
Fifteen shots: the whole Reach, Kitewick, Old Mossback, the Cinder Gull,
a wind river, a rope bridge, an updraft, a skiff, a glowing bridge, the
dive past Mossback's eye, the fan's gust throwing goats off Goatfell, a
crossbow shot, the kite raid on the ferry, Captain Harrow, and the board
beside Zephra; then the game's own wordmark on a moving vista. The hero
is seen from the front or the side, never chased. The
storyboard, the list it covers and the review against the trailer bar
are in [TRAILER-30.md](TRAILER-30.md). The older cuts below stay until
the new one is approved.

Re-make it: shoot the `t30-*` shots in landscape, run `render.mjs
trailer-30`, then `cut.mjs <frames> <out> trailer-30 --aspect l`. Trim
45 ms off the score's start (its beats sound that much after the cuts),
then `polish.mjs --video <cut> --score <score.wav> --design
tools/media/trailer/design-30.json --out <polished.mp4>`, then
`levels.mjs <polished.mp4> --design <the same> --out
docs/media/trailer/sky-reach-trailer-30s.mp4`, and check it with
`review.mjs <mp4> --out <dir> --card 25.96 --cuts <the edit's cuts>`.

## The 30 s cut

![Poster, 30 s](sky-reach-30s-poster.jpg)

The whole Reach from outside the cube, Kitewick flying under its kite
sail, the board down the Kite Run, a gust vent throwing the hero to
Goatfell, a dive and a board catch, Old Mossback swimming past with his
island, the fan and its gust among Cragrams, the Keelwarden, Kitewick
alongside the Cinder Gull, Bosun Grask in her hold, the Gale Road,
Captain Vane Harrow on the Storm Crown, and the Crown itself; then the
card ("Sky Reach", "Bring the wind home"). The score moves title,
flight, combat, boss, victory, with the game's own wind, catch, whale
song, gust and roar effects on the cuts.

- What: the zone from the bottom of its story to the top of the cube,
  in the order a player climbs it, with the town that flies in the
  middle of it.
- Where: every shot is a scene in `tools/media/trailer/shots.js` with
  its place; the edit is `tools/media/trailer/cuts.json`. The two
  Kitewick shots set the town aloft through the game's own journey
  save (`zone.kitewick.restore`): at its high berth, then broadside to
  the Gull.
- Why: "You learn to fly a paper kite. Then you use the same move to
  fly your hometown" (`docs/V2-FULL-REMAKE-PLAN.md`, Bring the wind
  home); islands over the clouds and a stolen wind to bring home
  (`ZONE-DESCRIPTION.md`).
- Weak: the edit, lengths and music are V1's, re-staged on V2's
  subjects; the cast-off itself (the town lifting off its stone
  island) is a clip, not a trailer shot.

![Poster, 30 s portrait](sky-reach-30s-portrait-poster.jpg)

## The 15 s cut

![Poster, 15 s](sky-reach-15s-poster.jpg)

The Reach, the Kite Run, the dive, Old Mossback, the fight, Kitewick
alongside the Cinder Gull, Vane Harrow and the Storm Crown, then the
card.

![Poster, 15 s portrait](sky-reach-15s-portrait-poster.jpg)

## Re-cutting

See "Re-shooting it" in `../README.md`, step 4. The shots are
recorded once per aspect; `cuts.json` takes frames from each by beat,
so a re-cut needs no new recording.

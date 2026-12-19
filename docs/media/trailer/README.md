# The trailer

![Poster: the whole Reach over the cloud sea](sky-reach-trailer-30s-poster.jpg)

## Sky Reach in 30 s

Islands fill the sky over a sea of cloud, with a whale that carries
an island on his back and a village that flies under a kite. Ride the
wind between them on a hoverboard, dive and catch yourself on the way
down, and fight the pirates who chained the wind. Every shot is the game
itself, cut to its own score.

## The files

| File                               | What it is               | Size    |
|------------------------------------|--------------------------|---------|
| `sky-reach-trailer-30s.mp4`        | The master, 1080p, sound | 43.1 MB |
| `sky-reach-trailer-30s-web.mp4`    | The same, for a website  | 23.2 MB |
| `sky-reach-trailer-30s-loop.mp4`   | 720p, silent, no card    | 7.7 MB  |
| `sky-reach-trailer-30s-poster.jpg` | Frame 0 of the master    | 0.3 MB  |

Watch [the master](sky-reach-trailer-30s.mp4), [the web
copy](sky-reach-trailer-30s-web.mp4) or [the
loop](sky-reach-trailer-30s-loop.mp4). All are H.264 High at 30 fps. The
loop is the first 25.93 s, the shots before the title card, so it crops
cleanly on a tall screen.

This master holds 899 frames, one short of 30 s, and its card starts a
frame early, at 25.93 s. The loop was cut a frame shorter to match, so
the card never flashes at its end. A remake has all 900, with the card
at 25.97 s. It also draws the wind fainter behind the card, and no light
shafts on the Crown in the wind-river shot: that look was set after
those two takes were recorded.

- What: 15 shots and a card in three acts: the world (the whole Reach,
  Kitewick under its kite sail, Old Mossback, the Cinder Gull), the play
  (a wind river, a rope bridge, an updraft, a skiff, a glowing bridge,
  the dive past Mossback's eye, the fan's gust, the crossbow), and the
  spectacle (the kite raid, Captain Harrow, Zephra).
- Where: every shot is a scene in `tools/media/trailer/shots.js`; the
  edit is `trailer-30` in `cuts.json`, the sound design
  `design-30.json`, the card `trailer.card` in `tools/media/adapter.js`.
  The storyboard and the checks are in [TRAILER-30.md](TRAILER-30.md).
- Why: islands over the clouds, the wind as a road, and something huge
  that swims through the sky (ZONE-DESCRIPTION.md, In the zone).
- How: the HUD is off and every frame is recorded on a fixed clock at
  the game's high quality tier. The sound is the game's own score and
  effects, rendered offline, over a layer of booms, risers and hits.
  Staging is the same as the stills: the story is stepped to the right
  quest, foes are spawned, the hero cannot die, lenses are held.

## Remaking it

One command, with `serve.mjs` running on a build ("Re-shooting it" in
`../README.md`):

```sh
node tools/media/shoot.mjs trailer
```

It records the shots and the card, renders the score, cuts, masters and
reviews, and replaces the four files here only when the review passes.
After a change to the edit or the sound alone, `trailer/make.mjs --from
<frames>` does the same from frames already recorded, in about a minute.

# The polished 30 s trailer

`sky-reach-trailer-30s.mp4`: 1920x1080, 30 fps, 30.0 s, about 11 Mbps,
mastered to -14 LUFS. Landscape only. What ships beside it, and how to
remake it, is in [README.md](README.md). The edit is `trailer-30` in
`tools/media/trailer/cuts.json`; its shots are the `t30-*` shots in
`tools/media/trailer/shots.js`; its sound-design layer is
`tools/media/trailer/design-30.json`, laid by `polish.mjs`, and its quiet
and loud passages are the `levels` in the same file, ridden by
`levels.mjs`. The bar it is held to is the B1-B30 trailer bar (the table
at the end). This is the second version: most shots re-shot, the sound
re-mixed.

## What the Reach is proud of (B26)

Each line: the thing, where it is in the game, and the shot that shows
it (or why none does).

1. The whole Reach, islands filling the cube from the cloud sea up:
   the zone from outside its cube. `t30-reach`.
2. Kitewick, the village that flies under its kite sail: the berth by
   Anchorhold. `t30-kitewick`.
3. Old Mossback, the sky whale with an island on his back: his swim
   round the zone (site `mossback`). `t30-mossback`, `t30-dive`.
4. The Cinder Gull's deck and her gull figurehead, the pirates' ship
   at the Crown (`gull_deck`). `t30-crown-gull`.
5. The wind is a road: the board on the visible wind rivers (Kite
   Run, Gale Road). `t30-kite-run`.
6. The hoverboard itself, in every move shot of act two.
7. Glowing bridges that carry only the board (the bridge to the kite
   camp). `t30-glow-bridge`.
8. Updrafts that throw the board high (the vent by Windmill isle).
   `t30-updraft`.
9. Every fall is a dive: the steered dive and the board catch, past
   Mossback. `t30-dive`.
10. Controllable vehicles: the sky skiffs at Anchorhold. `t30-skiff`.
11. The war fan's gust, blowing foes off an edge (Goatfell's rim).
    `t30-gust`.
12. Sky goats that ram, with their rare variant (Goatfell).
    `t30-gust`.
13. The keel dungeon and its Keelwarden: not in the cut (beside him the
    hero is tiny and her hits land out of sight behind his fist).
14. Set piece: Kitewick casts off and lifts from the Orchard isle
    (quest mq08): not in the cut (a second look at Kitewick).
15. Set piece: Kitewick alongside the Cinder Gull for the broadside: not
    in the cut (a second look at both).
16. Captain Harrow's duel on the chained Crown (`boss_vane`).
    `t30-vane`.
17. Zephra, the chained wind the main quest frees, the final boss at
    the Crown. `t30-ride-zephra`.
18. The golden hour and the cyan wind everywhere: every shot.
19. Ferries between the isles: the raid is fought on one's deck.
    `t30-raid`. The rope bridges between them: `t30-rope`.
20. The pirates' kite raid. `t30-raid`, `t30-xbow`.
21. Ranged weapons: the bellows crossbow. `t30-xbow`.

Not in the game, so not in the list: night, storms or any weather.
The Reach is one evening that never ends, by its own brief ("the sun
low and ahead, never moving").

Covered: 18 of 21, 86%.

## Storyboard (B21)

104 bpm, one beat 0.577 s; every cut lands on the frame nearest its
whole beat (`grid`). "Lens" says where the camera sits relative to the
hero and where she faces.

Act one, the world (beats 0-14, 0-8.1 s), music `title`, held low:

1. Beat 0, 0.0 s, `t30-reach` (5 beats). The whole Reach from outside
   the cube, islands to the cloud sea. Slow push-in and tilt down.
   No hero. Boom on frame 0 (the cover), whale, a swell into the cut.
2. Beat 5, 2.9 s, `t30-kitewick` (3). Kitewick under its kite sail.
   Orbit, closing in. No hero. Kite flap.
3. Beat 8, 4.6 s, `t30-mossback` (3). Old Mossback swims through with
   his island. Lateral dolly with him. No hero. Whale song.
4. Beat 11, 6.3 s, `t30-crown-gull` (3). The Cinder Gull against the
   sun. Push in. No hero. Gull cry; the riser climbs into the hit.

Act two, the play (beats 14-34, 8.1-19.6 s), music `flight` then
`combat` at beat 30. Riser hits on beat 14.

5. Beat 14, 8.1 s, `t30-kite-run` (2). The board on the wind's road.
   Lens leads, front quarter; she faces it. Wind-river whoosh.
6. Beat 16, 9.2 s, `t30-rope` (3). She runs at the lens down a rope
   bridge. Lens leads at deck height. Steps on the boards.
7. Beat 19, 11.0 s, `t30-updraft` (2). An updraft throws her up past
   the isles. Lens rises with her, front quarter. Updraft roar.
8. Beat 21, 12.1 s, `t30-skiff` (3). She flies a skiff over the isles.
   Lens flanks off the beam. Board boost, kite flap.
9. Beat 24, 13.8 s, `t30-glow-bridge` (2). The board across a glowing
   bridge. Lens above and ahead. Glow chime.
10. Beat 26, 15.0 s, `t30-dive` (4). The dive past Mossback's face, the
    board caught on beat 28. Lens falls with her, on her face. Dive
    whoosh, whale song, catch.
11. Beat 30, 17.3 s, `t30-gust` (2). The fan's gust throws three goats
    off Goatfell's rim. Lens out over the drop, facing her. Gust, bleat;
    design hit on beat 31.
12. Beat 32, 18.5 s, `t30-xbow` (2). Through her own eyes: a crossbow
    bolt takes a pirate off his kite. Shot, hit on beat 33.

Act three, the spectacle (beats 34-45, 19.6-26.0 s), music `boss`,
then `victory` at beat 41. A breath, then the boom on beat 34.

13. Beat 34, 19.6 s, `t30-raid` (4). The kite raid on the ferry: she
    cuts two pirates as they land and blows the rest off the deck. Lens
    on the line between them, riding with the ferry. Hits on beats 35,
    36 and 37.
14. Beat 38, 21.9 s, `t30-vane` (3). The duel with Captain Harrow on
    the chained Crown. Lens at her front right. Hits on beats 39 and 40;
    the third blow is the cut on beat 41.
15. Beat 41, 23.7 s, `t30-ride-zephra` (4). The heroic shot: her board
    beside Zephra's great face, over the Crown. Lens leads them both.
    Captive wind, boss roar, gale burst.

Card, beats 45-52, 26.0-30.0 s: the game's own gold SKY REACH wordmark,
"Bring the wind home", "THE WIND IS A ROAD", over a slow drift across
the isles. Victory sting, shrine light; design sting.

No supers: the pictures carry it.

## The bar (B1-B30)

Review: `review.mjs ... --card 25.96 --cuts <the edit's cuts>` says
"machine checks pass": 30.00 s, 43.1 MB, 11.2 Mbps, 16 shots, -14.0
LUFS, loudness range 7 LU, no flat frames, freezes or silences. Read
against the strips, the sheet and full-size frames of every blow.

| B   | Verdict | Why                                                    |
|-----|---------|--------------------------------------------------------|
| B1  | pass    | 1920x1080 30 fps yuv420p High, 30.00 s, faststart      |
| B2  | pass    | 11.2 Mbps, 43.1 MB (own 45 MB cap in floors.json)      |
| B3  | pass    | -14.0 LUFS, true peak under -1, no drop-out            |
| B4  | pass    | opens on the whole Reach, bright, no fade or title     |
| B5  | pass    | no flat frame; the card's white flash is gone          |
| B6  | pass    | no freeze; shots 1.2-2.9 s, the card 4 s               |
| B7  | pass    | faces or flanks in every hero shot; none from behind   |
| B8  | pass    | one run, on the rope bridge; the feet keep step        |
| B9  | pass    | feet on board or ground; fan in hand in fights         |
| B10 | pass    | one subject each                                       |
| B11 | pass    | every blow checked at full size: arc, flash, recoil    |
| B12 | pass    | canvas only, no nameplates; telegraphs switched off    |
| B13 | pass    | no clipping; rock edges a frame late in kite-run       |
| B14 | pass    | no pop-in, seams or map edge seen                      |
| B15 | pass    | every frame has a subject                              |
| B16 | pass    | no place twice; Mossback twice, whole then his eye     |
| B17 | pass    | held lenses: dolly, orbit, crane, lead, flank          |
| B18 | pass    | subjects on thirds; card text clear of the action      |
| B19 | pass    | act two flows left to right; steps up on the beats     |
| B20 | partial | golden hour at its best; no night, the room has none   |
| B21 | pass    | 4 world shots, riser into 8.1 s, 8 play, 3 spectacle   |
| B22 | pass    | every cut on a whole beat; hits on beats               |
| B23 | pass    | shots enter mid-move; the raid ends on the dust        |
| B24 | pass    | no supers                                              |
| B25 | pass    | the game's own wordmark, centred, over moving isles    |
| B26 | pass    | 18 of 21 (86%); keel, cast-off, broadside left out     |
| B27 | partial | 15 places, 3 mounts, 4 foes; no night or storm         |
| B28 | pass    | act three is the raid, the duel, Zephra                |
| B29 | pass    | title, flight, combat, boss, victory; sfx on picture   |
| B30 | pass    | booms at 0 and 19.6 s, risers, whooshes, hits, sting   |

What could not pass, and why:

- B20 and B27 ask for a lit night and a storm. The Reach has neither:
  its brief is one golden hour that never moves. The cut shows the
  finish it has instead: the sunset light, the wind rivers, Mossback,
  the long view of the whole zone, many things moving at once.

What is still weak:

- Act one opens hazy: the whole Reach is seen through its own sunset air.
- The sky is lilac in most shots; only the Gull, the raid and the dive
  break the colour.
- In the crossbow shot the pirates are small, and in the gust shot the
  hero is.
- Harrow keeps his back half to the lens, and rocks back from a blow but
  does not swing at her.

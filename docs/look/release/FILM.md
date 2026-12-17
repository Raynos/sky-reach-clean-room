# Bring them home

[Watch on the private journal](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#watchRemake) · [Full 1440 × 900 film](sky-reach-v2.mp4) · [Play from the beginning](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/)

Select **Watch 0:30** next to **Play the story**. The story ending stays out of this cut.

## From a boot to a whole town

| Time | In the film | Try it |
|---|---|---|
| 0:00 | The rider looks up. Cut to the board spinning under one boot. | [Fitting bench](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=boards) |
| 0:02 | Run out along the deck and see how much of Kitewick is flying with you. | [Launch](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=launch) |
| 0:07 | Cut through a sail, then meet a hatchling at the nest. | [Mill](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=millstone) · [Heights](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=heights) |
| 0:11 | Turn a ram into a shower of apples. Meet Grask in the hold. | [Meadow](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=meadow) · [Hold](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=encounters&variant=ring) |
| 0:16 | The bell lifts the rider into open air. Mossback passes. The rays race the board over the strings. | [Belfry](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=encounters&variant=bell) · [Mossback](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=whale) |
| 0:23 | The same sky goes from daylight to a procession of lanterns. The red kite takes the last beat. | [Lantern Tide](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=tide) |

These are workshop captures made during development, with the live title from `d35fa3c`. The workshop supplies temporary equipment, starting positions and encounters. In some views the HUD or workshop controls are hidden. The title shot hides the buttons and instruction line. [The two campaign records](../RELEASE.md) show the actual journey with the interface visible.

The 14 shots run at game speed. Each frame was rendered from the game in [the take tool](../../../tools/v2/take.mjs) with a 1/30 second simulation step. There are no interpolated or generated in-between frames. Capture time says nothing about frame rate on a phone.

## Picture and sound

The [edit](../../../tools/v2/bring-home.json) counts 52 beats at 104 BPM. Shot rows give the local take, first source frame and length in beats. Each effect row gives its beat, game cue and gain. A continuous new stereo mix replaces the individual take audio. [The music renderer](../../../tools/v2/music.mjs) plays the actual flight score, brings in the festival part ahead of the night crossing and closes with the vista phrase. Thirty effects use the same voice recipes as play. The mix is louder than the game’s default music setting.

Both copies have 900 frames, 30.000 seconds of H.264 picture and 48 kHz stereo AAC. The master and the 1024 × 640 journal copy both measured −15.2 LUFS integrated and −2.2 dB true peak after encoding. The journal uses two passes to keep the fast moving feathers and grass legible within its size limit.

## Recut from the local rushes

The delivered film is self-contained. The separate source JPEG sequences stay in the capture workspace. The [editor](../../../tools/v2/bring-home.py) reads `<take>/d-film/0000.jpg` onward, places cuts on cumulative beat boundaries, and encodes straight from those frames. Rerendering the score can change the exact waveform because the effects use noise.

```sh
# With the source server at 5173 and the source JPEGs under $TAKES
node tools/v2/music.mjs http://127.0.0.1:5173 /tmp/reel --reel
python3 tools/v2/bring-home.py "$TAKES" /tmp/reel/bring-home.wav /tmp/reel/sky-reach-v2.mp4 --web /tmp/reel/bring-home.mp4
```

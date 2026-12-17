# Oda’s last ride

**Ending spoilers.** [Play a repeat flight](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=home) · [Watch both routes](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#lastRide) · [Earlier flight decisions](FLIGHT.md)

![Oda slips ahead of the Warden while Zephra crosses the Orchard](home/over.webp)

At Westgate a paper kite asks the player to hold a line. The final errand is a chance to fly it again, with the town back at its moorings and the creature the player saved crossing the road overhead. Oda rides ahead on her own board. At the square she waits close enough to talk.

## Choose the line

At Westgate choose **Fly with**, call the board and push forward. On a keyboard use F, R and W. Let the bridge carry you through the fork. Look down before the lip if you want to pass beneath the wheel. Lift your eyes under the span and turn around at the market to find Oda.

| Above the roofs | Under the wheel |
|---|---|
| [![Two riders and the lifted tail](home/two.webp)](home/over.mp4) | [![The wheel passes overhead](home/dive.webp)](home/under.mp4) |
| [Local film · 10.43 s](home/over.mp4) · [Journal](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#lastRide) | [Local film · 11.60 s](home/under.mp4) · [Journal](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#underWheel) |
| ![Turning around to face Oda on the street](home/dock.webp) | ![Looking up at Zephra from the mill](home/low.webp) |

Both clips are continuous captures with game sound. The private workshop initializes the repeatable quest state, so the chapter completion card does not interrupt the ride. The player controls drive the route and the last turn of the camera. The films show one story ending and two ways to fly there. The full campaign also has to win the fight, bring the town home, speak with Brisa and finish the errand.

## What changed in play

- Oda used to wait until the Warden was almost back at the market. In `f0ce511` she reads the same branch and paces the crossing. A rider leaving the route can still come back.
- Freeing Zephra in `9c70aa4` brings an unbound, 49-joint version of the Gale across the active route. Her head follows the riders and six trails leave the feathers. Nearby sections fade to protect the view. The three wind notes answer the score. The high view and a glance from below share the moving animal.
- A short jump on a deck in `0b60716` can land back on that deck without the tail of the Orchard current carrying the player away. A trip over the edge can still find the wind.

| Portrait at the bridge | Alongside | Toward the square |
|---|---|---|
| ![A blue arc over the bridge](home/high.webp) | ![The passing wing](home/flight.webp) | ![Riders beside the kite](home/knot.webp) |

## How close is close enough to talk?

These samples are from a diagnostic replay of the companion change. The lead is Oda’s distance ahead along the line. The last column is the separation at the first sample with both riders on Kitewick. The occlusion check used the active play camera.

| Branch | Layout | Samples in view and clear | Oda’s lead | At the wharf |
|---|---|---:|---:|---:|
| Over | Desktop | 8/8 | 2.34–4.02 m | 1.99 m |
| Over | Portrait | 8/8 | 2.34–4.02 m | 1.99 m |
| Under | Desktop | 7/7 | 1.61–3.96 m | 2.82 m |
| Under | Portrait | 7/7 | 1.58–3.94 m | 1.27 m |

The samples check a moving relationship. They cannot measure the emotional payoff for a first-time player. The two [reviewers](../reviews/V2-CANDIDATE.md) reached the finale through separate assisted setups.

## Reproduce the films

The footage was captured from `0b60716` at 1440 × 900 and 30 frames/s. The local copies are 928 × 580 with stereo AAC. From that revision, build a private workshop and serve it on loopback. Use a second terminal to record after the server starts. See [the capture driver](../../tools/v2/take.mjs) for the browser dependency and controls.

```sh
pnpm exec vite build --mode studio --outDir /tmp/sky-home
python3 -m http.server 5398 -b 127.0.0.1 -d /tmp/sky-home
```

```sh
SKY_AUDIO=1 node tools/v2/take.mjs http://127.0.0.1:5398 /tmp/sky-over d 'home,@21,hide,grab,@27,rec,@17,use,@18,+R,@2,-R,+W,@35,@16,@18,@7,@7,@15,@16,@22,@20,@24,@14,-W,+R,@2,-R,@6,look:1324:-43:42,@31,cut'
SKY_AUDIO=1 node tools/v2/take.mjs http://127.0.0.1:5398 /tmp/sky-under d 'home,@21,hide,grab,@27,rec,@17,use,@18,+R,@2,-R,+W,@35,@16,look:0:277:18,@7,@7,look:0:-240:15,@16,@22,@20,@35,@29,@9,-W,+R,@2,-R,@6,look:1324:-43:42,@31,cut'
```

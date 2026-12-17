# Lantern Tide

[Start beside Westgate’s shrine](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=tide) · [Watch the crossing](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#tide) · [Listen to the score](SOUND.md)

A wish on a paper boat is small enough to fit in a child's pocket. In the Reach the wish grows into a whole school of flying fish, big enough to lead the Warden home.

![Red paper carp, an ivory belly and two gilded fins above the roof of Lanternwood](lanterns/dancer.webp)

## From a standing start

On foot at an attuned shrine, at full health and out of danger, ring for Lantern Tide. At Westgate, ring again to ride with the carp. Press F on a keyboard or touch the action. There are two different things to try.

- Leave the stick alone. Watch the light going out along the islands. Pass three shrines, earn a lamp on the board and come to rest by Fenn. Step off and visit him.
- Bank left, right and left again through the blue hoops. That takes a little listening and a little steering. Bring Fenn a perfect flight and look at the braid on the lamp. Hold back to leave the procession at any time.

| Under the outer line | Among the streamers |
| --- | --- |
| ![Our school gathering over Westgate](lanterns/procession.webp) | ![The rider following a bend with the shoal above her](lanterns/song.webp) |

A rider can ignore the invitations, ring a lamp in passing, open a fan beside one or bring the board within nine horizontal metres, from 2.5 m below the shrine to 10 m above it. Every shrine has a say in the festival, including the moving one on Mossback. The lights belong to the buildings. A gleam across the valley tells you which way to go next. The old lantern quest at the cottage remains available.

## Two kinds of memory

The [play clock](../../src/game/lanternTide.ts) opens a tide at 4 minutes 30 seconds and then every 12 minutes. A tide lasts 164 seconds. The sky falls over 20 seconds and recovers over the final 26. Calling a tide starts a new interval. A world flag for each station remembers its most recent cycle. A repeat at the same lamp within one cycle gives nothing. A visit to each of the first six different stations pays two marks once. Three lit stations in one tide pay 35 marks the first time, eight on a later tide. Catching all [three wishes](../../src/world/tide/wishes.ts) adds ten marks and the braid once. The lighting study has no rewards.

| Turn for blue | Three wishes | Neutral arrival |
| --- | --- | --- |
| ![Bank at the blue hoop](lanterns/hoop.webp) | ![Gold braid and lamp earned](lanterns/charm.webp) | ![The actual parked board on the grass near Fenn](lanterns/catch.webp) |

## What the renderer does

I used the graphics bible’s §§2–3, 5.9, 9–11 for sky light, translucency, geometry, guide paths, compositing and evidence. Keep the sun’s direction and the shadows fixed. Dim the source behind a passing disc and bring the horizon back through peach. Give the underside enough borrowed light to read as painted paper under a lamp. Cool the sky through plum and teal. Warm light on the rider, the cottages and the shrine bells stays legible against the darker field.

The [carp](../../src/world/tide/carp.ts) have shaped ribs, separate fins, lacquered markings and foil edges. The [shoal](../../src/world/tide/shoal.ts) and [lanterns](../../src/world/tide/flight.ts) share the rider’s sky. The [parade](../../src/world/tide/procession.ts) uses a physical current with steering in its moving frame. Crossing a hoop checks the board’s track through the opening. A camera turn alone earns nothing. On the first trial a long bank could lose the whole current and an early release could erase the last wish. Keep the lateral challenge and reserve a deliberate brake for breaking away.

## Checks

- Fixed-step studio journeys on 1440 × 900, 402 × 874 and 874 × 402 earned 3/3 lights, 3/3 wishes, braid, best three and a parked board. The neutral-input control earned three lights and no hoops. Desktop used keyboard and the narrow layouts used browser touch emulation.
- In real time the private build from `5ff4a96` repeated the two actions on desktop and portrait. Both arrived with three lights at the cottage after about 28.5 seconds of play. Neither touched the campaign save or reported a browser error. The separate recording uses a fixed step and the game's own stereo mix. See [the audio measurements](SOUND.md). Its duration includes the two prompts.
- These checks show continuity, earning rules and framing in browsers. Handset temperature, touch feel on glass and acoustic balance on phone speakers remain unknown.

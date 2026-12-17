# Sound in the Reach

The score, instruments, field sounds and interface cues use original Web Audio synthesis. The title score starts after a player gesture. It hands off on the next beat when the player begins, with the dry score and its echo fading together.

| Place or action | What the player hears |
| --- | --- |
| Westgate and open flight | The flute asks three questions before the campaign chimes have voices. Depths, Tides and Gales each fill their own previously empty bar on the title, road and flying arrangements. An existing save restores the parts it already owns. |
| Kitewick | The waltz begins at the fixed wharf and follows the deck underway. The two moving ferry bells precede the wood and hemp castoff. Mill sail, runner and cradle sounds stay with their working parts. |
| Rootvault | The room entrances damp the rush and whistle from outside air. That shelter also applies during a fight and clears when the player returns above the shaft. |
| Belfry and Mossback | The bronze strike comes from the moving clapper. The air answers at the mouth of the Great Updraft when the way opens. That response carries the chapter handoff, and Mossback keeps his own positional voice. |
| Heights and Storm Crown | Bright, thin Heights pitches give way to lower stone tones and a restrained frame drum on the Crown itself. The Crown arrangement uses actual arrival and departure around the island. Boss and combat music still take precedence. |
| Lantern Tide | A plucked string answers a small bell, then leaves room for a breath of flute. The procession makes the phrase quicker and brings the flight percussion forward. Both arrangements follow the current song’s harmony and bar grid, with space for the shrine bell and the Chime answers the player has earned. |
| Dialogue and danger | A dialogue lowers the continuous beds and score until it closes. Windfall stillness also draws down the score while Pim holds the scene. Committed tells, exposed collars and armed kegs get a short window through the moving air. Each window releases on its own time. |
| The Reach | A short reed and tine pair announces the first unread call when the field is quiet. A pending sound waits behind dialogue, encounters, fast flight and nearby signals for up to 14 seconds. Reading the call clears it, and Continue restores an old badge quietly. |
| Oda’s return | The Three Winds phrase still follows Harrow. The completed ride with Oda gets its own flute and three-chime coda at the ending, with space under the melody. |

## Browser evidence

Real production Chromium audio was recorded from the game’s final stereo output in fresh 402 × 874 emulated portrait profiles. The earlier `5381db8` build and the audio pass both used ordinary title, movement, talk and board touches. Both reached Oda, completed her conversation and mounted and dismounted the starter plank. The muted profile completed the same decisions and recorded digital silence. No reload or scripted placement was used in these opening runs.

| Opening measurement | Earlier build | Audio pass |
| --- | ---: | ---: |
| Remaining title fade when road control became available | 2.35 s | 0.79 s |
| Score gain while held in Oda’s conversation | 1.00 | 0.55 |
| Bed gain while held in Oda’s conversation | 1.00 | 0.43 |
| Slow board movement window, full mix RMS | −17.83 dBFS | −21.83 dBFS |
| Full opening peak | −7.23 dBFS | −7.46 dBFS |

The staged browser run covered the fixed wharf, East Ferry, moving Kitewick, the Belfry, Crown combat and the ending. It used scripted placement and chapter setup, with the real ferry clock, town lift, touch at the Belfry bell and a real enemy windup. Both ferry warnings sounded before castoff. A call received during the bombardier’s attack stayed quiet until the combat hold ended, then sounded once. Completing Oda’s last quest step entered the homecoming score. The staged peak was −3.86 dBFS.

With the final Belfry response, the answering note sounded from the mouth of the Great Updraft about 1.1 seconds after the strike. Identical audible and muted touch runs both opened the visible current and reached above 155 m on the board. Another staged run held Pim through full stillness, released three actual raiders and then carried the sheltered wind through the Rootvault Gallery and Heart. The low-pass cutoff went from 453 Hz in the Gallery to 942 Hz above the shaft in that run. The optional Mossback song played from the moving whale at the end of the same capture.

The stereo captures and staged band-limited mono folds had zero clipped decoded samples. The muted opening and Belfry lifts recorded digital silence.

Chrome Web Audio renders of the first 15 seconds of the flight score measured −28.8 dBFS RMS in daylight, −30.2 dBFS during the eclipse and −29.6 dBFS on the voyage. The two Tide versions scheduled 382 and 396 oscillator and sample starts against 509 for normal flight. The music slider at zero rendered digital silence, and the boss score scheduled zero Tide notes. [Score measurements](/tmp/skyreach-v2/tide-music/score.log).

In the studio, ringing the Westgate lamp brought in the eclipse score on the existing bar and ducked it under the bell. Real-time portrait touch and desktop keyboard runs each lit three shrines and parked at Lanternwood without browser errors. The studio voyage film carries the full game mix with a −21.2 dBFS mean and a −7.4 dBFS peak across 32 seconds. [Westgate interaction](/tmp/skyreach-v2/tide-music/native-light.log), [portrait route trace](/tmp/skyreach-v2/rtTide/p.json), [desktop route trace](/tmp/skyreach-v2/rtTide/d.json), [studio voyage film](/tmp/skyreach-v2/tideReel/d-film.mp4).

The private capture directory contains the [decoded measurements](/tmp/skyreach-v2/final-sound/levels.json), [native opening](/tmp/skyreach-v2/final-sound/candidate-native/opening.webm), [muted opening](/tmp/skyreach-v2/final-sound/candidate-muted/opening.webm), [travel and combat audio](/tmp/skyreach-v2/final-sound/candidate-final-staged/staged.webm), [Belfry lift audio](/tmp/skyreach-v2/final-sound/vent-audible/staged.webm) and [Pim, the vault and Mossback audio](/tmp/skyreach-v2/final-sound/candidate-places/staged.webm). Independent listening on phone speakers and headphones remains open.

## Synthesis budget

The wharf, moving town, three-enemy deck fight and open Settings each measured 0.10 ms p95 per audio update in the loopback Chromium production runs. This is main-thread audio scheduling on a portrait browser emulation. Rendering remained active. The final run’s largest audio updates were 2.3 ms at the wharf and 2.8 ms while sailing, down from 8.0 ms and 5.8 ms in the audio pass before the sample-generation change. [Earlier build](/tmp/skyreach-v2/final-sound/baseline-budget/budget.json), [audio pass](/tmp/skyreach-v2/final-sound/candidate-budget/budget.json), [final sample](/tmp/skyreach-v2/final-sound/optimized-budget/budget.json).

The median Node render time for 14 cold harp buffers fell from 6.07 ms to 5.31 ms. The same batch of 14 tines fell from 43.45 ms to 13.33 ms. Both changes retain the sample waveform within 0.00000006 on a normalized scale. [Sample generation measurements](/tmp/skyreach-v2/final-sound/buffers.json).

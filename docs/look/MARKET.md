# Market day at Kitewick

[Play Plum Rally](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=market) · [Watch the walk through the square](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#market) · [Return to the story](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/)

![The market seen from the square](market/square.webp)

## Join the game

At the Three Plums Inn, Teg and Nima leave a space between them. Step inside the chalk circle. Tap **Play** or press **F**, then return the plum on three gold flashes. The fan works too. Each pass gets a little faster. A miss repeats that throw. Walk off and the game ends. The first win pays 15 marks and puts the pennant over the hatch. On a return visit the flag stays up and the players still cheer.

| [Miss](market/miss.webp) | [Gold](market/gold.webp) | [Three](market/flag.webp) |
|---|---|---|
| ![A missed catch](market/miss.webp) | ![The plum reaches the strike zone](market/gold.webp) | ![The winning pennant](market/flag.webp) |

The [timing code](../../src/game/plumRally.ts) gives the fruit 1.17, 0.97 and 0.831 seconds in flight. A tap up to 244 ms early waits for the plum to reach the player. The late allowance is 397 ms. The [prompt and volley](../../src/world/kitewick/plums.ts) credit the third contact even if the player leaves before the celebration. Leaving on an earlier throw clears the pending catch. The workshop resets progress on reload.

## Stay for a minute

[Watch the parcel](market/toss.webp) from one palm to the other. Each trip takes 728 ms. The recipient's wrist meets the goods and the elbow absorbs the catch. Four traders and four customers make sixteen exchanges around the [four stalls](market/shop.webp) in 66 seconds. The delivery slots differ in length so a customer can leave before the next one reaches the counter. Earlier, two walkers came within 4 cm of one another. The closest measured pass on the revised round was 4.56 m. There are at most two parcels in the air at once.

Look back at [the kitchen](market/oven.webp). Cress and Adit take breakfast to the dock. Count the two players [at the inn](market/inn.webp) and there are twelve extra residents. The same [market](../../src/world/kitewick/marketDay.ts) moves with the floor when the town flies. The lines you overhear change with the wind, the Lantern Tide and the return from the Crown. A shared [contact shadow](../../src/render/groundShade.ts) follows the ground under each boot and weakens as the foot lifts.

## Evidence

- The 22-second stereo film follows one keyboard and pointer run at `1fc63b0`. The [market round](../../src/world/kitewick/round.ts) subsequently changed at `a797524`. Earlier pictures preserve the earlier timing.
- Live prompt and timing checks at 24, 30, 60 and 90 Hz cover early input, a miss, cancellation, a winning departure and a second game. Separate keyboard and touch replays missed, recovered from that miss and played again. Marks went from 25 to 40 and stayed at 40. Fresh runs at `c0b2fc9` returned all three in desktop, portrait and landscape. [Crowd performance](PERFORMANCE.md#7c-budget-recheck-with-the-town-crowd) includes the neighbouring stalls.
- The next local errand leads to [Ora's chime notes](EXPLORATION.md). At the far end of the next band a woven path marks [Mossback's lower landing](market/tail.webp). [Campaign observations](PLAYTEST.md#following-the-landing-through-to-the-next-objective) describe why both the art and the definition of a landing changed.


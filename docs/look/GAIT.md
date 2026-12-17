# Where the Warden puts her weight

[Watch the run, reversal, ascent and stop together](gait/motion.mp4). Original on the left, revised on the right. The fixed side camera tracks the rider, so a planted boot travels backwards in the frame with its paving stone. At full speed there is a short interval with both feet off the ground.

**In the game** · [Portrait walk](gait/walk-p-hud-035.jpg) · [Westgate run](gait/turn-d-hud-035.jpg) · [Pushing against Tam's counter](gait/wall-d-hud-110.jpg)

The clearest fault was on Tam’s roof ramp. In a single step the leading foot cut 13.7 cm through the slope. At the counter, holding forward after hitting the counter kept the run going. Over ticks 90–162 the left heel travelled up to 1.36 m from its starting point. Both heels now stay within 0.2 mm during that same interval. The controller still reports 6.3 m/s and the player can leave at once.

| Sequence | Watch the second row |
|---|---|
| [Run](gait/run.jpg) | Heel catches, hip passes over the foot, boot rolls over the welt. The opposite arm is already coming back. |
| [Reversal](gait/turn.jpg) | Head leads, pelvis follows, the ankle turns over the toe rather than forcing the knee across the body. |
| [Ascent](gait/rise.jpg) | The reach shortens. Weight comes onto the forefoot, then the shin comes up through the slope. |
| [Stop](gait/stop.jpg) | One boot catches the weight, shoulders ease back and the other foot steps under the hip. |

## Read receipt and construction

I used REMASTER, the ten laws, graphics bible §§7, 8 and 11, max-ladders §13 and procedural-authoring §7.

* §§8.2–4 guide stance duration and replanting. The stride clock uses the existing 2.1 + 0.42 × speed contacts per second at pace. Speed comes from measured displacement after carrying the last pose with the deck. Support spans up to 74 cm on a walk, 70 cm on a run and about 50 cm on the 31° ramp. Limit stance to 62% of a cycle. Catch a stop in flight over 75 ms and gather the free boot in 205 ms.
* The foot samples once ahead of impact, then across the heel and toe on arrival. Carry both the point and its normal with the rigid platform. The leg solver uses the Warden’s bind lengths, a soft knee limit before straightening and a pelvis that can yield 16.5 cm. Keep the faster recoil on landing critically damped.
* §7 keeps the original held gear sockets, action keys, board targets and authored cast. Only the player passes the optional gait to Humanoid. Full-body actions take over, including galeThrow and galeKneel. A step uses the rendered heel or toe at impact and the sampled surface for sound and particles. Foot rings use the same point. The board keeps its own wake.
* §11 calls for the ordinary lens first. I used fresh production builds from `f9cbab3af29e23fd04433b335b02f2258ccebb5d` with and without these gait changes. The desktop viewport was 1040×768 high, touch was 402×874 mid at 2×. The paired strips and movie use a separate 40° side lens, HUD hidden during capture. The movie takes every other tick at 60 Hz, played at 30 fps. No motion interpolation.

## Measuring contact

Using the game’s fixed media clock at 60 Hz, dispatch a 22 px upward touch drag at Westgate for 195 ticks. Run with W for 103 ticks and sprint with Shift. Reverse with 38 ticks W, 30 S and 33 D. For the stop, release W at tick 43. For the ramp, start on Kitewick at local (−20.35, 0.13, −0.65) facing −Z and hold W for 142 ticks. Come down from (−20.35, 4.98, −10.4) facing +Z for 74 ticks. These last two and the counter use repositioned starts, so a previous district’s title can still be onscreen. The paths matched the original on every recorded tick, including separate jump and board sequences.

For each boot, take the lower of the rendered heel and toe above their respective ground rays. While grounded from tick 16 through the input, count the lowest boot within ±2 cm of the floor. Measure drift by following the same material point on consecutive frames when both distances are below 3.5 cm, including penetration. Divide the summed horizontal travel of those points by the summed horizontal travel of the player for those pairs. The samples include toe roll and release. The original sprint had only four such pairs, so read both columns together.

| Input | Ground contact, before → after | Drift, before → after | Pairs |
|---|---:|---:|---:|
| Walk | 5% → 100% | 35.1% → 2.4% | 65 → 253 |
| Run | 2% → 58% | 55.4% → 3.9% | 10 → 49 |
| Sprint | 5% → 50% | 46.1% → 5.4% | 4 → 41 |
| Uphill | 3% → 66% | 194.3% → 13.5% | 85 → 89 |
| Downhill | 7% → 44% | 39.1% → 4.1% | 26 → 23 |
| Reversal | 3% → 63% | 60.6% → 15.3% | 8 → 57 |

**Limits.** Across these foot sequences, stop and jump, knees flexed 15–137° at 60 Hz. The largest single-frame change in a thigh, shin or ankle was 28° at the downhill lip. Planted soles were within 6 mm, with up to 3 cm during the jump landing blend. The separate handoff to the board peaked at 35° against 39° before. At 30 Hz the controller went airborne for seven frames over the descending lip. The contact on re-entry was within 2 cm and the fastest joint change there was 43° per frame. Tight pivots still let a toe slide to keep the legs from crossing.

**Cost.** Alternating 26 batches of 640 Warden pose updates in the production portrait build, discarding six warmups, gave median 2.03 μs without the solve and 3.91 μs including tracking and solving. The 6.3 m/s repeat course with resets used 17.25 casts/s. A settled stance used none after the first four probes. These are desktop-hosted CPU timings, excluding rendering. Physical handset timing remains open.

The regression checks in `tests/render/groundGait.test.ts` run the actual controller against a rigid test deck, a wall and inclined decks. They include mixed 30/90 Hz support motion, step positions and cadence, action handoff and probe limits.

# Combat handoff

## Shared timing

Every damaging enemy move announces a windup with `enemyAttack`. Read `time` and `duration` from the event on the combat clock and animate the live state with `enemy.stateTime / enemy.stateDur`. Even after phase speed-ups, at least 0.5 seconds pass from that tell to the start of its damaging phase. Delayed areas use the `aoeTelegraph.time` countdown on that same clock.

The Warden faces up to one committed enemy at levels 1–3 and two from level 4. While waiting, enemies close, open distance or circle according to their archetype. Each commitment lasts through its last possible contact, including projectiles and shockwaves. A dead caster's shot can still be live. `enemyThreatEnded` carries the original enemy, attack ID and clock time when the slot is cleared. Use that event to end directional warnings even when a projectile outlives the enemy. Tells and warnings should retain the same bearing on either side of the screen.

## Goatfell and the Belfry

| Cue | Play and timing | View and audio |
|---|---|---|
| Zephyrling `puff` | A 0.75-second inflate. Aim follows for the first 55%, then fixes. The puff travels at 7 m/s. Step sideways, then close while the Zephyrling deflates onto ground and remains exposed for 1.55 seconds from touchdown. | Swell through the tell and hold the committed aim. Release the core sharply as the puff separates. Settle the little cloud into the grass. Read `enemy.fx.groundedOpening === 1` for the low pose through hits. Give takeoff a distinct reset. |
| `puffReversed` | The ordinary reed fan can flick an incoming puff in its normal sweep. The returned puff travels at 15 m/s in the new direction and can scatter nearby foes within 3.6 m. It can ground a Zephyrling it hits. | The event carries the projectile, source, player sweep origin and return direction. The same projectile changes ownership and sets `fx.reversed = 1`. Fold the trail back instantly and give the flick one short, dry snap. A secondary `enemyHit` uses `puff_reversal`. |
| Belfry bell | An engaged Gloomwing brought within 8 m of an active bell can be struck by its pulse. On safe ground it drops and stays low for 1.8 seconds after touchdown. | Use `belfry_bell` on contact and `fx.groundedOpening` once down. The bell's strike should precede the flock's collapse. |

## The rams

A Cragram scrapes for 0.8 seconds. Its direction is fixed when it plants a hoof. The line shown by `aoeTelegraph` matches the body's path. A sidestep leaves it skidding a few metres beyond the original target into one second of recovery. A light fan swipe can turn the shoulder in the back half of the tell or before the charging body connects. The contact uses `fan_reversal` and gives the new shove direction. The Westgate duel records the reversal immediately.

After the first nonlethal reversal, the shoulder ram finishes its skid and rests for ten seconds. It approaches a clear, settled apple 1.3–4 m away. Another hit starts the rematch immediately. `shoulderRest` is `1` during the skid and approach and `2` at the apple. `appleX/Y/Z` give the fruit’s position. A cold Apple trial was started by touch, switched to Puff and back, then reversed with a timed fan press. The ram reached the fallen fruit and the rider held full health through the meal. Restart restored a single fresh ram.

Old Butterhorn braces against ordinary interruption. Its 1.05-second tell, faster commitment and 1.6-second recovery give the rider time to bait it toward the cracked Goatfell rail. A fan turning the shoulder carries its momentum into the skid. A charge or redirected skid must physically meet the fence to release the cache. `ramFenceBroken` gives the enemy and rail location. Direct the dust and slats along the actual slide and keep the broken opening apparent on a return visit.

## Dungeon controls

| Opening | Play and timing | View and audio |
|---|---|---|
| Rootvault `rootvault_turn_wind` | Turn the vane while the Keelwarden raises a fist or sweeps. The action cancels that attack and nearby shockwaves for a four-second opening. Once an ordinary fist lands, the flat shockwave can be jumped. | Read `state === 'stagger'` and `attackId === 'rootvault_turn_wind'` for the brace that gives way. Match the floor dust to the redirected wind. Keep the exposed side low and still. |
| Grask’s `anchor` | Bait the one-second locked line through the hold ring. The advancing tip must pass within 0.72 m of it. A catch immediately opens the louvers and puts Grask into a six-second opening. A missed catch gives the normal 0.9-second recovery. The lever remains usable after victory. | The line and `fx.reach` describe the throw. `graskAnchorCaught` gives the exact ring position for a short metal snap and a taut chain. `fx.anchorCaught` stays up during the opening. Read `fx.anchorX/Y/Z` to keep the chain’s far end on the moving ring. |

## Pirates and smaller creatures

| Attack | Counter and recovery | View and audio |
|---|---|---|
| Kite landing | A kite raider's path follows the deck. A landing gives a 0.7-second opening before the cutlass comes out. | `attackId === 'glide'` with `state === 'recover'` marks deck contact and the time to fold the kite. Foot contact gets the first sound. |
| Gunner `shot` | The 0.9-second aim locks at 70%. Sidestep the locked line or break sight. Against a player on foot a gunner has to find reachable ground to fire. It moves toward an opening and follows the ledge when the direct approach is blocked. | `fx.aim` rises with the tell. `fx.ax/ay/az` hold the endpoint. Keep the line steady after the lock and clear it at release. |
| Powder Monkey `bomb` and Grask `kegs` | The toss is visible in flight. Each landed keg waits 0.85 seconds at its actual resting point before it can hurt. The flight can glance off a wall. The blast can shove nearby pirates. | The ground circle begins at landing. `projectile.fx.armed === 1` marks the fuse on a stationary keg. Give the landing, hiss and blast their own sounds. |
| Gloomwing `bite`, Driftray `swoop`, Stormcrow `dive` and Rootling `hop` | The movement is aimed at the point the player occupied when the tell began. Move across it, then cut back during recovery. The flock's screeches come in turns across the shared budget. | Point the bank, beak and disturbed roots toward the committed path. Waiting wings orbit. Keep the diving body visible until the pass fades. |

## Storm Crown

| Act | Play and timing | View and audio |
|---|---|---|
| Harrow controls the rim | Her `dash` now sweeps one locked lane after a 1.08-second tell. Walk across the lane or bank outside it, then close across her 1.45-second recovery. Hits in dash recovery get a 20% damage bonus. | The line matches the path the coat and fan will take. Animate a planted preparation instead of tracking the player after commitment. `fx.dash` is set through the sliding active phase. Bring the coat and voice down during the opening. |
| Release three collars | Harrow leaves the target list at half HP. Zephra's one exposed collar is the ranged aim point. Intact closed collars stop a shot and break only once exposed. The `breath` tell marks the exact floor stripe that will sweep. Each broken collar clears Zephra's pending hazards and gives a 1.5-second pause before she resumes attacking. | `fx.openLock` identifies the live collar. `zephraLockBroken` identifies the release and note. The breath line's direction is its sweep direction. Draw it moving toward `fx.bx/by/bz` once `fx.beam` is set. |
| Turn the gale | `gale_sweep` opens the final act with a 1.275-second tell. Turning the Crown Vane during the tell or launch clears Harrow’s hazards and throws him onto open slate near the wheel. Actual touchdown starts eight seconds of doubled damage from player hits. The wheel can turn once per fight attempt. A late fan reversal still opens 3.8 seconds at close range, and ordinary recoveries remain punishable. | `crownGaleCounter` sends the release point, projected landing and flight time, then the actual contact point and opening duration. `harrow_reversal` remains the direct fan catch. |

## Measured play

`COMBAT_PRINT=1 npm test -- tests/combat/liveArena.test.ts` drives the real Player, physics, campaign arena and earned equipment through a scripted input policy. With the Crown floor recovery in `5a045e7`, level 11 reached the collar act in 135.6 seconds, with 64.7 seconds in reach and eight intentionally skipped openings. At level 12, it took 120.5 seconds, with 56.3 seconds in reach and seven skipped openings. Both used the quest-awarded Galewing Fan and finished without tonics. The level-two Goatfell run used the Reed Fan and cleared all three meadow Zephyrlings in 9.9 seconds, with two returned puffs and grounded hits on all three.

A level-12 final-act fixture resumed with all collars released and used the ordinary fan openings. Harrow fell at 127.4 seconds after 15 dodges, eight skipped openings and two tonics. The Crown vane stayed unused.

Paired 30 Hz portrait Chrome runs used the real Crown Vane, Galewing Fan and touch controls. Across the same 8.6 seconds after turning the wheel, the old response allowed 11 hits for 675 damage and the rider took 47 damage. The counter landed Harrow in 0.83 seconds, and the rider struck at 1.07 seconds and dealt 1,677 damage with 18 hits while keeping full health. Turning the wheel itself dealt zero damage. In a separate built-world check, the real player ran 7.4 m to the wheel under pursuit, turned it at 0.83 seconds and dealt 876 damage in the first four seconds after touchdown. Traces and matched frames are in `/tmp/skyreach-v2/crown-counter`.

Staged portrait Chrome touch controls released all three collars with 11 charged Bellows Crossbow hits or 15 Practice Crossbow hits. A shot aimed at the closed second collar left all three intact at the start. The solver's aim point matched the visible collar group's center throughout the sampled attempts. Both runs made Harrow targetable again and restored the final act. The director tests also catch a fall without clearing live collar damage, reset unbroken collar health after death, and reload Harrow's victory with the saved uncollected marks credited once. Browser traces and stills are in `/tmp/skyreach-v2/engine-perf/crown-shots-*.json` and `crown-lock-*.jpg`.

`?studio=crown` opens Zephra’s locks with the Bellows Crossbow and the first exposed collar in view. Select Harrow or Final gale to enter those checkpoints. Start with G, a tap or a combat input, then use Z or the restart button to reset the selected take. Native pointer-lock and portrait touch runs freed Zephra in about 22 seconds at 60 Hz. A combat death preserved one broken collar, rearmed Harrow and resumed on the second collar from the Crown shrine. The Gale take used the actual vane during the tell. Restarting each take left the campaign’s disk saves intact. Evidence is in `/tmp/skyreach-crown-studio`.

A crossbow pump ends quietly on a cancelled gesture, screen rotation, loss of capture or menu open. The 30 Hz emulated portrait run previously fired a two-pump bolt on browser cancellation. It now holds fire through both cancellation and rotation. The 60 Hz desktop run released its charge and movement over the menu before closing. Each run fired exactly once on the next deliberate release. The controller tests cover held buttons and sticks returning to rest after focus loss. Input traces are in `/tmp/skyreach-feel`.

A trigger press during the crossbow draw now carries into first person. A tap fires at 12% and a held release reaches 100%. Menu capture, rotation, a dodge and holstering clear the pending intent. Keyboard and emulated portrait presses verified the early shot, the two charge levels and quiet cancellation at 30 Hz. Controller tests cover the draw at 30 and 60 Hz. A 67.6° portrait turn on the release frame stayed aligned with that frame’s aim. At a real Kitewick wall 0.512 m from the eye, the shot stopped at first contact on its release frame. Before the spawn check it left on the far side of the wall and hit the next surface. Input traces are in `/tmp/skyreach-sound-pass/range-{before,after}-*.json`.

With a ranged weapon drawn, right-click, Q, the touch sight or LT toggles fine aim. Press again to lower the sight. Choose **Hold** under **Settings → Camera → Fine aim** to use the sight only while the control is pressed. The choice persists. Fine aim adjusts the camera and look sensitivity together. Holstering, opening a menu, losing focus or pointer lock, and cancelling an aiming touch clear the sight.

Desktop, 402 × 874 portrait and 874 × 402 landscape Chrome runs staged the Bellows Crossbow on the wharf and used the real input controls. Desktop checked pointer lock, Escape while scoped, and a browser tab switch followed by a fresh aim press on return. Both touch layouts checked a second tap, touch cancellation on the sight and look area, and holster and redraw. All three changed the setting to Hold through the menu, used it, and confirmed it after reload. The controller regression also covers the standard gamepad’s left trigger and disconnect. Traces and settings stills are in `/tmp/skyreach-v2/m9-keyboard`, `/tmp/skyreach-v2/m9-portrait-final` and `/tmp/skyreach-v2/m9-landscape-proof`. [Input regressions](../../tests/input/input.test.ts) · [Ranged Player regressions](../../tests/player/ranged.test.ts)

An early tap also launches a Silkwing on desktop at 60 Hz or a Gilded Hawk on emulated portrait at 30 Hz. Both started with the weave of the equipped launcher. The Spark Flintlock now fires one shot on that same early tap and still repeats while held. Both layouts fired exactly once per tap, including the first tap during the draw. Input and projectile traces are in `/tmp/skyreach-sound-pass/{hawk,pistol}-*.log`.

Melee poses prepare the stroke. `playerSwingHit` carries the resolved origin, direction, radius, arc and animation for the stroke itself. A keyboard dodge during the wind-up stopped both the sweep and its arc. The uninterrupted 2.7 m, 150° Reed Fan arc and sweep landed on the same 30 Hz simulation frame. The former 3.2 m arc appeared two frames before the sweep and could outlast a cancelled wind-up. The comparison is in `/tmp/skyreach-sound-pass/swing-{before,after}.log`.

Harrow’s opening now yields immediately to manual look. The earlier camera consumed 24° of yaw and 9.6° of pitch during the same portrait swipe. The input traces at 30 Hz portrait and 60 Hz pointer lock match the actual camera rotation, hold the chosen frame through a brief pause and smoothly resume following when idle. Mounting keeps the fight running and releases its automatic framing.

`combat.offscreenDangers(isVisible)` samples the actual shared attack budget. Read the returned cues in order of estimated contact and use `pos` for direction. The list is reused on the next call. A portrait touch turn away from Harrow’s live dash returned a cue 1.08 seconds before estimated contact. Turning back cleared the cue during the same wind-up. Tests cover two concurrent sources, cleared tells, floor waves, kegs and a puff that outlives its caster. The turn trace is in `/tmp/skyreach-feel/native-dangers.json`.

The 1,560-approach Crown sweep tested foot and board movement from both sides at 30 and 60 simulation steps per second. It reproduced four foot stops on the exact R1 review revision `7dfbbcf` and three on V2 `d53410b`. An approach from x 14, z 16.5 toward the Windheart stopped at z 14.70 on a single slab contact with time of impact zero and an upward normal. A separate convex-hull experiment increased the stalls to six. The shipped contact recovery retained the authored mesh and its world stamp and cleared all 1,560 crossings. The regression also crosses with a dodge and orbits between the pillars in both directions. The sweep traces are in `/tmp/skyreach-v2/engine-perf/crown-seam-*.json`.

A loss after reaching the Keelwarden wakes the Warden on safe ground in the Keel Gallery, 3.2 m from the final vent. The three gallery controls stay open and the fight resets. Earlier losses wake at the attuned shrine. In the staged 30 Hz portrait run the Keelwarden defeated the rider in live combat. The ordinary stick crossed the remaining vent and reached the next fight in 3.9 seconds after waking. The run paid the ordinary marks loss, kept Anchorhold attuned and started the next Keelwarden at full health. Logs are in `/tmp/skyreach-feel`.

On build `9be5b86`, emulated Chrome touch taps on the actual attack button turned a Cragram in a 402 × 874 portrait viewport and returned a Zephyrling puff in an 874 × 402 landscape viewport. Both used the Reed Fan and took zero damage on the successful attempts. The landscape tap began with the puff about 3.7 m away, allowing for the fan swing and forward step. The fixtures used the real Westgate and Goatfell terrain. Captures and input trace are in `/tmp/skyreach-v2/combat-proof`.

## Corwin’s moving targets

Bolts, sparks and diving Hawks sweep against each kite’s moving 1.5 m hit sphere during the same projectile substep. The first eligible kite contact consumes the shot and advances the quest once. World geometry and enemies still compete for that first contact. Cover also blocks a kite whose padded hit sphere extends past the obstacle. A Hawk aimed at a clear kite keeps that target through the orbit while it remains viable. A foreground foe on the launch ray, a missed aim or a covered kite leaves the ordinary enemy dive in charge.

The wharf’s six kites return after seven seconds at their current wind position. While a kite is alive, its `t` briefly runs from below zero to zero for the unfurl. The `practiceKiteHit` event carries `index`, `pos`, `dir`, `kind` and `charge`. One positional brass fastener strike and silk flutter sound at that contact. The stereo game mix from the chalk mark peaked at −5.12 dBFS. A separate hit from a closer walkable stance peaked at −5.06 dBFS. Both had zero clipped output samples.

At a fixed 20 Hz, matched browser inputs on the earlier wharf layout went from zero to three full-pump Bellows hits on desktop and from one to three Spark hits on emulated portrait. On the current layout, three full pumps at 20 Hz and three 12% taps at 30 Hz each reached Corwin’s orders from the painted firing mark. In the portrait cover probe, the spark hit the wall before one shot down the cleared lane credited the target. The live wharf regression checks three distinct credits and the seven-second return at 20 Hz.

In `?studio=range&variant=hawk`, Gilded at 60 Hz with desktop aim and Paper at 30 Hz with emulated portrait touch each hit three distinct kites in three launches, with roaming rays 34–40 m from the rider on the sampled dives. The real controller regression also checks the first tap during the draw, three simultaneous circling Hawks for Paper and four for Gilded. A launch at capacity sends the oldest out first. Input traces and stereo renders are in `/tmp/skyreach-kite-pass`.

## Contact and sound

| Moment | Cue and live check |
|---|---|
| Powder | A short lift cues the throw, and the grounded `projectileArmed` event starts the hiss at the actual keg. In the keyboard run the lift began at 0.567 s, the keg armed at 2.200 s and the blast followed at 3.067 s. The roughly 0.867-second observed fuse includes a 30 Hz simulation step. The stereo mix gained 7–8 dB in the fuse’s high-passed band during its first half-second. |
| Harrow | The final gale has distinct preparation and discharge sounds on its committed tell and launch. The first tell at 0.333 s and release at 1.633 s each had their own voice. Turning the Crown vane on portrait at 0.867 s played the latch and redirected wind from the actual vane as it interrupted the attack. Harrow’s defeat brings in the Three Winds phrase. |
| Iron | Grask’s chain prepares on the moving deck and strikes its ring once on the catch. On the collar run, impacts on intact locks gave a short metal strike. Each of the three releases played one chain break and its corresponding Chime at the impact location. A resumed release keeps the broken lock state. |
| Crew | A raider’s touchdown follows its real deck contact. Each of Bessa’s ordered ties has a local latch, with more weight at the second. The moving portrait ferry run secured its ties at 3.733 s and 5.433 s. Suli’s accepted answer sounds at the pipe. |

The stereo tracks came from the game’s Web Audio mix during scripted keyboard and emulated portrait play in staged scenes. The measured keg, gale, ring and ferry tracks had zero clipped PCM samples. The traces verify event timing, position and level. A headphone or handset listening review remains open. WAV files, clock traces and the waveform comparison are in `/tmp/skyreach-sound-pass`.

## Travel sound

The real title selects its original theme after browser audio unlock. Kitewick’s score follows the deck from the wharf into the climb, and the Rootvault score follows the shaft and Heart. The desktop title and passenger test retained the village score as the rider climbed from 258 m to 369 m. The existing launch cues played once as its kite unfurled and took the town’s weight.

The East Ferry’s two warning bells precede castoff. Hemp and wood sound once from the ferry’s moving sling as it starts down the leg. The portrait capture recorded both warning voices and a single castoff at route time 16.33 seconds, with the Warden still carried on deck. On board, descent adds wind to the existing hum. Regaining support plays a touchdown pitched for the contact surface, while a hard side impact plays a shorter scrape. Starting from the same staged 8 m drop, keyboard and emulated portrait controls reached hover support at 8.58 m/s and played one board contact on that frame. The title-to-town, ferry and two board recordings had zero clipped samples, with peaks from −6.49 to −4.01 dBFS. The captures and timing traces are in `/tmp/skyreach-lifecycle-audio`.

## Named hunts

| Hunt | Attack and opening |
|---|---|
| Whistling Meg | The 1.08-second whistle and inflation cue two puffs 0.67 radians apart. Read the gap, or move out to flick one back. She deflates for 1.9 seconds after touchdown. |
| Red Jory | `crosscut` is a 0.9-second planted blade tell and a committed rush down its line. A cross-step gives 1.45 seconds to take his side. Close up, he trades the rush for two cuts. |
| The Tollkeeper | Its 1.2-second raised `slam` casts a 2.3-metre-wide line. Dodge across and close in the 1.9-second recovery. At arm’s reach, it can sweep a wide, shorter arc. |
| Mother Gloom | `brood_screech` charges for 0.96 seconds, then sends a floor ring under the flock. Jump it or lead her to a bell. She lands for at least 1.7 seconds of vulnerability. |
| Sunscale | A long 1.1-second bank precedes a faster sweep. Turn across it, then follow to the place it skims down. On land the ray gives 1.9 seconds after touchdown. |
| Gunnery Sergeant Pell | Distinguish his low powder toss from a full 1.05-second rifle aim. The keg can pressure space while Pell moves. The original committed volley still owns its threat slot until the blast. |
| Skyrender | A 1.04-second bank fixes the dive. The strike circle under the committed target warns for another 0.88 seconds before the shadow discharges. Move sideways and let the crow fly past. |
| Emberjaw | A heavy 1.48-second raise precedes the 13-metre ring. Jump the floor surge or get outside it. His recovery holds for 1.85 seconds. |
| Galecaller | `shrine_gust` announces a crosswind ring over 1.18 seconds. It reaches riders around the bell up to 17 metres from the cast. Leave its radius or change altitude, then punish the 1.6-second recovery. |
| The Echoing Warden | The ground crack runs out, pauses for 0.65 seconds, then runs back along the same path. The second marker points in the return direction from the far end. A line hazard with `delay > 0` is still waiting to move. |

A projectile or shockwave carries its attacking enemy’s `sourceId` for its whole lifetime. Track an offscreen warning against the live effect when its caster is gone. A cancelled or expired projectile emits `projectileRemoved` on the same frame that it stops threatening the Warden. The Westgate training rams have authored pursuit radii and return to their own shoulders before the player reaches the market.

The HUD checks broad solid cover as well as the edge of the camera. At the outer Crown pillar, the same portrait replay showed Harrow’s warning for all 99 sampled frames between the first eligible tell and the hit. The previous build showed it for zero. Both replays took 33 damage at 3.90 seconds and the warning cleared on impact. A nearby view with Harrow and his ring visible around the corner stayed quiet. Grask’s open louver aisle also stayed quiet where the collision skin spans a visible opening. Long-lived waves use the advancing front for visibility, and Zephra’s active breath uses the moving contact point. Paired views and the impact frame are in `/tmp/skyreach-late-audit/pair-pillar-{before,final}`.

On the `df3a051` late playtest, the Warden and Harrow shared the frame in 337 of 360 engaged portrait samples, including all 155 with an eligible tell. The Warden and Grask shared all 297 sampled frames of the anchor encounter. During the Mossback boarding wave, scripted free turns kept the Warden visible and the primary raider shared 279 of 466 engaged frames. A pennant appeared in all 57 samples with a direct threat beyond the camera edge. The Zephra desktop run exercised the first-person view through live breath, rain and tail tells with the locks intact. The separate clear above covers the complete collar sequence.

## Eight beats on the slate

The Crown Vane had been paying for a correct read with a brief interruption at the far end of a long run. At `b8f4e83` the gale carries Harrow back to reach. At `0e8a0a3` he leaves his feet, falls hard and braces on one knee. Each of the eight illuminated marks on the slate buys another second to attack. The last goes dark with the opening. The wheel itself deals zero damage.

| Launched | Reach him | Last beat |
| --- | --- | --- |
| ![Harrow blown back above the slate](lanterns/fight.webp) | ![First fan hit following touchdown](lanterns/floor.webp) | ![Harrow remains staggered while the last mark is lit](lanterns/end.webp) |

The twice-played controlled final phase on 402 × 874 touch at 30 Hz and desktop at 60 Hz used the live counter, walked into range and attacked. The slate caught Harrow about 0.83 and 0.90 seconds after the turn. His eight seconds began on the floor. One sampled opening at 30 Hz yielded 18 hits for 1,680 damage. At 60 Hz the sample reached 23 hits for 2,100 damage. Health remained 520. Input cadence and the number of hits differ between these trials. This fixture measures reachability, timing and agency in the opening. Use the campaign for total difficulty.

[Landing search](../../src/game/combat/crownCounter.ts) · [Live arena tests](../../tests/combat/liveArena.test.ts) · [Phase rules](../../tests/combat/bosses.test.ts)

## The last half second

The first contact beat used to cover the ram with smoke just as the near knee folded. [Before](finish/left.webp) and [after](finish/lean.webp) are 400 ms after the same final strike in Sparring. Inspect [the landing](finish/land.webp) at 500 ms, then follow [the folds](finish/paper.webp) at 800 ms in [portrait](finish/lift.webp) or [landscape](finish/wide.webp).

The hit vector drives a small additive bend through the ribs. Horns, ears and wing tips follow 48 ms behind. A committed windup takes one quarter of the bend and an active attack takes 17%. This doesn't move a combat target. The ram now tucks its knees, the wisp loses pressure and the ray folds its wings. A gold seam unpicks the skin from the bottom in bind coordinates. The contact shadow stays with it. Kite paper takes the fallen body's drift and catches the crosswind. Nothing scatters off Zephra or a creature knocked off the rim.

Reproduce with `tools/v2/take.mjs` and `meadow,@24,begin,hide,+W,@14,-W,hit,@7,@7,hit,@4,@6,hit,@5,@8,hit,@9,@2,@1,@3,@3,@3,@3,@3,@3,@3,@3,@3,@3,@8,@10`. For the visibility check, render frame 21 twice on the same simulation tick with only the folded paper mesh toggled. Read both final colour buffers and count pixels changing by more than 3 in any 8-bit RGB channel. At 800 ms the paper contributed 2,501 pixels on desktop, 4,468 in portrait and 2,015 in landscape. Six pieces on this hit, a pool of 88, one draw and no draw when clear. Render and combat tests passed 225 checks across 46 files.


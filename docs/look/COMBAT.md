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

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

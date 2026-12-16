# Campaign hooks

`buildWorld` installs these gameplay sites before dressing the islands. `Sites.get(id)` and `Sites.interactable(id)` provide live transforms. Fixed positions settle to open ground after collision loads. Mossback and the Gull use their existing mover anchors.

| Point or interaction | What happens in play | State for the view |
|---|---|---|
| `westgate_duel` on Kitewick's west shoulder | One level-one ram guards the optional landing. A second ram is on Westgate near the fence. | `starter_ram` records the first win or reversal. The combat hit tag `fan_reversal` carries the actual hit and shove direction. |
| `windglass_line_1`, `windglass_line_2` | Take one sliver from each line at Goatfell. Three eligible wisps also credit slivers directly. | `found:<id>` hides a spent sliver. `rpg.boardPatch` is orchard, courier or gull. `threaded_line` unlocks the Kite Run pennant. |
| `windfall_raider_sail` | Turn a raider sail to disperse the active landing without kill credit. | `windfall_raider_sail` marks the turned sail. |
| `rootvault_air_1`–`3` | Open the vane, rescue the worker and fill the lift. Each control activates its own gallery. | Each exact ID is its operated flag. `rootvault_g1`–`3` are the cleared galleries. |
| `rootvault_turn_wind`, `rootvault_lift`, `rootvault_lift_exit` | Turning the vane during a tell gives a four-second Keelwarden opening. The Depths Chime unlocks the quick return lift. | A Keelwarden stagger with attack ID `rootvault_turn_wind` marks the opening. `rootvault_lift_open` enables the lift. `campaignTransit` carries checked start and end positions for the lift ride. |
| `belfry_lure_bell_1`, `belfry_lure_bell_2` | An operated bell rings for seven seconds and grounds nearby engaged Gloomwings that follow the rider past it. | `interacted` starts its swing. Affected enemies receive a `belfry_bell` hit. |
| `mossback_approach_line` | Cut the raiders' approach instead of fighting through every wave. | `mossback_approach_line` records the cut. |
| `tides_home_wake` | The Tides Chime wakes a downhill board current from Heights Dock to the old Kitewick wharf. | Read `Flows.river('tides_home_wake')` for the live path and activation. |
| `kitewick_helm` | Maren readies the bridle after Tides. The helm launches Kitewick, takes it alongside after the shrines, and brings it home after Harrow. | The actual mover raises `kitewick_launched`, `kitewick_broadside`, and `kitewick_home`. `kitewick_launch_ready` comes from talking to Maren. Her dialogue option sets `kitewick_maren_home`. |
| `shrine_ember_tow` | Secure the crew's line and fend off its arriving raiders. | `shrine_ember_tow_started` and `shrine_ember_ready`. |
| `shrine_gale_vane`, `shrine_gale_check`, `shrine_gale_finish` | Set the signal, then ride round the two marking points on the board. | `shrine_gale_aligned`, `shrine_gale_check`, and `shrine_gale_ready`. |
| `shrine_echo_false`, `shrine_echo_answer` | The false call repeats. The leeward pipe signals the crew. | `shrine_echo_ready`. `rpg.shrineOrder` gives the chosen order, and `heights_shrines_lit` enables the approach. |
| `gull_yard`, `gull_louvers` | Swing the yard to open the deck fight. Bait Grask's anchor beside the louvers to open them during the fight, or open them after the fight. | `gull_yard`, `gull_rigging`, `gull_deck`, `gull_gundeck`, and `gull_louvers`. |
| `crown_practice`, `crown_gale_vane` | Corwin's kit is available if there is no equipped ranged weapon. Near a final-phase sweep, the vane staggers Harrow. | `rpg.crownCheckpoint` holds phase, broken collar bits and whether the gale was turned. `zephraLockBroken` gives the collar index. `enemy.fx.openLock` gives the exposed collar. `crownFallCaught` carries the two ends of a live rim rescue. |
| `oda_ride_start`, `oda_ride_finish` | Talk to Oda after mooring, take her kite and fly across the Orchard bridges to the finish. | `oda_ride_ready` opens the start. `odaRideStarted` gives the cue for Oda and Brisa. `oda_last_ride` carries the finish and completes the journey. |

The board and reed fan are equipped on a fresh save. Ilse grants the stronger Gust later. Both gull and town transfers use the moving sites provided by the world. The Director is authoritative for prompt availability and the RPG for committed quest rewards.

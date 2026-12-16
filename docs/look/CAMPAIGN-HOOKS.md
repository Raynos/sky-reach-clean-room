# Campaign hooks

`buildWorld` installs these gameplay sites before dressing the islands. `Sites.get(id)` and `Sites.interactable(id)` provide live transforms. Fixed positions settle to open ground after collision loads. Mossback and the Gull use their existing mover anchors.

| Point or interaction | What happens in play | State for the view |
|---|---|---|
| `westgate_duel` on Kitewick's west shoulder | One level-one ram guards the optional landing. A second ram is on Westgate near the fence. | `starter_ram` records the first win or reversal. The combat hit tag `fan_reversal` carries the actual hit and shove direction. |
| `butterhorn_fence`, `butterhorn_cache` | Use Butterhorn’s charge at the cracked Goatfell fence to expose the shepherd’s cache. | The fence is 4.5 m wide along X at world (−175, terrain, −82.5). `ramFenceBroken` gives the contact point. `butterhorn_fence_broken` drops the collision and `butterhorn_cache_open` remembers the payout. |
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
| `gull_yard`, `gull_louvers` | Swing the yard to open the deck fight. Bait Grask’s anchor into the moving ring to open the louvers and expose him for six seconds. The lever still works after the fight. | `gull_yard`, `gull_rigging`, `gull_deck`, `gull_gundeck` and `gull_louvers`. `graskAnchorCaught` carries the ring position and `grask_anchor_caught` records the opening. |
| `crown_practice`, `crown_gale_vane` | Corwin's kit is available if there is no equipped ranged weapon. Near a final-phase sweep, the vane staggers Harrow. | `rpg.crownCheckpoint` holds phase, broken collar bits and whether the gale was turned. `zephraLockBroken` gives the collar index. `enemy.fx.openLock` gives the exposed collar. `crownFallCaught` carries the two ends of a live rim rescue. |
| `oda_ride_start`, `oda_ride_finish` | Talk to Oda after mooring, take her kite and fly across the Orchard bridges to the finish. | `oda_ride_ready` opens the start. `odaRideStarted` gives the cue for Oda and Brisa. `oda_last_ride` carries the finish and completes the journey. |
| `brisa_rescue_line`, `corwin_rescue_deck`, `corwin_rescue_wharf` | Find Brisa at the Orchard recovery net. The board takes her line to Corwin’s skiff, which carries both riders to the west lip. If the rider keeps going, Corwin makes the same trip later. | `brisaRescue` gives `beat`, `from` and `to` for `missed_ferry`, `rescued` and `corwin_late`. `brisa_helped` and `brisa_corwin_recovered` remember the outcome. |
| `kitewick_brisa_recovery` | A missed Gull transfer catches Brisa’s board wake if helped in the Orchard. Otherwise Corwin carries the rider around the outside of the ships. Both broadside positions work. | `brisaRescue` sends `gull_line`, `gull_skiff` and `gull_returned`. Check `brisa_returned_favor` or `corwin_gull_recovery` for the completed recovery. |
| `orchard_brisa_home`, `oda_ride_watch` | Follow Brisa’s board wake under the bridge from Kitewick to Westgate. Oda’s last ride has to pass Orchard Steps on the way back. | `kitewick_home` opens the westbound road. `brisa_home_road_taken` records the crossing, and `oda_ride_ready` clears the opposing current when Oda takes over. The Orchard fight groups go quiet for the homecoming. |
| `departure_bell` | Ring at the moored fountain after Oda’s ride to plan a mail, salvage or song outing. Take the normal helm to leave, land for the crew’s shore job and return to the helm for home. | `rpg.crewVoyage`, `rpg.crew.ashore`, `rpg.crew.nextTask`, `rpg.crewVoyageReady`, `crewVoyageChanged` and `crew_home:mail`, `crew_home:salvage`, `crew_home:song`. |
| `crew_mail_post`, `crew_salvage_drop_1`, `crew_salvage_drop_2`, `crew_song_pipe` | Brisa’s mail goes to Fisher’s Cove, Corwin’s two pieces of glass are in Highmeadow, and Suli’s quiet listening spot is at the Shrine of Echoes. | Exact point IDs are the flags until the trip returns. `kitewickVoyageArrived` supplies the live berth ID. `kitewickVoyageReturned` confirms a completed docking. |
| `ferry_cargo`, `ferry_salvage_1`–`3` | Secure the scheduled ferry’s cargo at a safe berth or bring the parcels back to Ilse from the Orchard. Corwin’s side quest shares the public raid. | `rpg.ferry.status`, `ferryCargoChanged`, `ferry_sail_torn`, `ferry_sail_repaired`, `ferry_cargo_saved` and `service:cloth_commission`. |
| `ferry_salvage_notice` | The dispatch board at the fixed Kitewick wharf gives the current ferry notice. Read it after the loss to follow the next parcel, then Ilse, with Reach muted or active. | `rpg.ferry.followingRecovery` stays active across Continue until the cloth is repaired. |
| `mossback_listen` | Step off the board and listen still for two seconds at the shrine while Mossback Sings. | `mossback_song_heard` credits the real listening encounter. The spot rides the same moving body as the shrine. |
| `starfall_road_mouth` | Twelve shafts fall onto a nearby open crossing. Catch them in the air or pick up the ones that settle on land. | `happeningStarted.announcement` supplies the actual starting site to Reach. `starfallShard` marks catches and landings, and `starfall_glass` credits the event. |
| `merchant_balloon`, `merchant_berth_kitewick`, `merchant_berth_windfall` | A walkable basket carries Bartleby, his shop and passengers between two fixed moorings. | `merchantVoyage` gives `phase` and `berth`. Bartleby, the shop visit and the entry lip all use the balloon’s live anchor. The `merchant_current_berth` site points to the ship’s destination. |
| `fenn_lantern_run`, `quill_smugglers_passage`, `nan_landing_net`, `hesk_high_home` | Side stories open the low forest route to Sunnock, Quill’s return to the Belfry, a lower net with a working hoist, and the high Windwall route home. | `fenn_lantern_shortcut`, `quill_passage_open`, `nan_nets_rehung` and `hesk_home_light`. Hesk’s route also waits for Gales. `lit:lantern_1`–`5` restore individual lamps. |

The board and reed fan are equipped on a fresh save. Ilse grants the stronger Gust later. Both gull and town transfers use the moving sites provided by the world. The Director is authoritative for prompt availability and the RPG for committed quest rewards.

The ten side outcomes are in `SIDE_ENDINGS`. `rpg.collectibles.chime.found` and `.vista.found` give the actual collection and missing sketches. Dell’s completed bells play spatially from living Goatfell goats. `rpg.keepsakes.trophy` gives the displayed hunt’s enemy definition and `rpg.keepsakes.kite` gives the square kite’s chosen patch. Wick and Ilse’s ordinary dialog selects both.

Oda’s same `oda_ride_start` kite opens repeat rides after the credits. `odaRideStarted` includes `repeat`. `odaRideFinished` includes `repeat` and the freshly earned `sideEndings` available to the celebration. `oda_repeat_ride` records completed repeat flights without awarding the main quest again.

`rpg.reach.calls` gives the local channel, `rpg.reach.unread` holds the single unread badge and `reachReplied` carries the chosen response and named meeting place. `rpg.reach.waitingAt(npcId)` can drive a waiting actor while their quest or service remains available. Courier rematches expose `rpg.courier.records`, `.active` and `courierChanged`. `rpg.boardFitting` and `rpg.outfit` give the selected fittings. Shops return `view.buybacks` and accept `buy(shopId, 'buyback:<id>', count)` and `sellJunk(shopId)`.

Construct `ReachTravel(rpg, sites, physics, zone.windRoads)` after creating the talk sites. `ReachTravel.update(dt)` runs after `Sites.update()` and writes the actor’s live talk point before the Director reads it. `ReachTravel.pose(npcId)` supplies world position, facing and walk or board motion for the same character model. Actors pause during conversations and protect active quest duties. A talking resident remains on the same moving support throughout the pause. `ReachTravel.ownsRide(ride)` lets the wind-road view defer Brisa’s first delivery to that same actor. She continues to Pim’s lookout when the invitation closes on delivery and waits through the lookout chapter.

The live Crown victory holds the home current for 2.4 seconds. Continue after an earned victory opens the same current at the restored berth immediately.

## Chapter economy

`MAINQUEST_PRINT=1 pnpm test tests/game/mainquest.test.ts` records the chapter budget from the built world. The first run makes zero purchases, forces optional loot rolls to miss and lets the first ferry warning expire. The retry run records ordinary drops and a lost first attempt at each scripted fight. Tonics are counted as minor, regular and major. The log records usable equipped gear at each chapter. The Reed Fan carries the opening. Ilse’s free Galewing and Corwin’s bellows crossbow carry the buyer-free route through Harrow with Tam’s original plank.

| Chapter | Level | XP | Marks | Tonics | Marks after reloads and defeats | Defeats |
|---|---:|---:|---:|---:|---:|---:|
| 01 | 2 | 150 | 50 | 5 / 0 / 0 | 48 | 0 |
| 02 | 2 | 312 | 98 | 5 / 0 / 0 | 93 | 0 |
| 03 | 3 | 462 | 128 | 5 / 0 / 0 | 123 | 0 |
| 04 | 4 | 906 | 188 | 7 / 0 / 0 | 251 | 1 |
| 05 | 6 | 2,324 | 931 | 7 / 3 / 0 | 687 | 5 |
| 06 | 7 | 3,110 | 1,186 | 7 / 3 / 0 | 897 | 5 |
| 07 | 8 | 4,030 | 1,384 | 7 / 3 / 0 | 1,123 | 6 |
| 08 | 9 | 5,991 | 2,152 | 7 / 6 / 0 | 1,719 | 6 |
| 09 | 11 | 8,312 | 3,498 | 7 / 6 / 3 | 2,040 | 10 |
| 10 | 12 | 10,040 | 4,888 | 7 / 6 / 4 | 3,079 | 11 |

The explorer run finishes all ten optional side stories after Oda, raising 4,888 marks to 7,363 and holding 10 minor, 10 regular and four major tonics. The race simulation improves its stock record from 66 to 50 seconds over four finishes. The record yields 45 marks at the first sub-61 finish, and the 48-second exhibition yields one 25-mark medal. Subsequent qualifying finishes update the personal best and leave the balance steady.

At levels 2, 6, 10 and 12, simulated budgets of 25, 48, 85 and 110 marks buy a basic fitting or tonic. The corresponding ordinary campaign budgets buy a long-glide fitting, Swiftwing Board, Galeheart Board or Bartleby’s Galebreaker. The Death and Continue run reaches Harrow at level 11 as well.

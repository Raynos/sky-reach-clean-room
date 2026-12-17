# Optional play in the Reach

The built-world campaign walk starts on Westgate and completes Oda’s last ride with no completed side quests, then returns to all ten givers and earns their endings. The walk uses the real Director, combat and quest logic, and stages arrivals between distant islands. The separate portrait input record follows the actual journey and has two Continue stops. [Campaign walk](../../tests/game/mainquest.test.ts) · [Portrait journey](PLAYTEST.md#continuous-journey-by-touch)

## Ten side endings

| Ending | Lasting outcome | Verification |
| --- | --- | --- |
| Ora’s Chime-Collector | The chimes join the arrangement in the square. | Actual chime reaches and hand-in. A later Oda ride includes the earned ending. |
| Bells of Goatfell | Living Goatfell goats ring the returned bells within earshot. | Quarry proof and Dell’s hand-in. The bell hook reads the living herd. |
| Pim’s Eyes on the Horizon | Pim keeps the vistas found so far and a place for the missing sketch. | Actual vista reaches and hand-in. The collection tracks each place independently. |
| Lamps for Lanternwood | Fenn’s lamps open the low way to Sunnock. | Five distinct lamps. A mounted rider flies the restored wind and lands on Sunnock. |
| Brisa’s Fast Post | Corwin signs for the satchel, then Brisa opens rematches. Beating her 61-second record earns the one-time medal. | The portrait trip on the scheduled ferry finished in 72.533 seconds. A desktop rider jumped from the ferry on its descent to Anchorhold and glided to the dock in 38.817 seconds. Both handed the post to Corwin and returned to Brisa. |
| The Anchorhold Ferry | Corwin’s quest shares the saved shipment. A lost shipment opens the peaceful Orchard recovery. Both feed the cloth work in the square. | Cargo was saved under raid in both layouts. The quiet route recovered all three parcels and returned them to Ilse. |
| A Quiet Word in the Hollow | Quill’s unloading point opens the Smuggler’s Passage to the Belfry. | Built-world hand-in. A mounted rider from the Hollow lands in the Belfry on the earned wind. |
| Nan’s Nets | The recovered lower net takes the player’s weight. Its hoist returns to Fisher’s Cove. | Actual landing and hoist use on the unlocked platform. |
| Silk for the Kite-mother | Suli receives the reclaimed silk and records the repaired paper flock. | Built-world hand-in and durable ending. The separate song trip was played in both input layouts. |
| Thunder on the Perch | Hesk’s brazier opens a high road home once Gales is complete. | The gate stays shut with the story condition missing. The unlocked route lands on Kitewick. |

The routes and hand-ins are covered by the [physical route fixture](../../tests/game/brisaRescue.test.ts) and [campaign walk](../../tests/game/mainquest.test.ts). The landscape art review runs alongside these checks. A saved ending and a pass here establish its gameplay state. The appearance of each ending needs its own in-world review.

## Wick, boards and the clock

- Wick has 11 named elites, four rare hunts and 13 culls. For all 28 posters the fixture accepts and tracks through Wick, rejects a different quarry or a natural death, then records exact kill credit and pays Wick’s listed marks after Continue. All four posted rare quarries have a live placement. Goldhorn was hunted from a single accepted poster in both layouts, with Goatfell’s outgoing and returning vents and the actual board payout. [Contract matrix](../../tests/rpg/bounties.test.ts) · [Live tracking](../../tests/director/bountyTravel.test.ts)
- Tam’s Plank, Swiftwing, Kitewing and Galeheart each ride the same course in Deep Carve after equipping through the normal inventory. The three upgrades come from Tam’s actual shop. The expected speed multipliers are 1.00, 1.15, 1.22 and 1.30, with 2, 3, 3 and 4 boosts. [Controller test](../../tests/player/boardHandling.test.ts)
- Brisa awards the first-post medal at 60.75 seconds and records a successful delivery without it at 61 or 89.75 seconds. A timeout returns her satchel and permits another attempt. Stock and exhibition keep separate bests and pay each first medal once. Stock keeps the original plank and fitting. Leaving a course by teleport cancels either rematch. The clock and dock marker lead during a rematch. The previous tracked activity resumes at the finish. [Clock and rematches](../../tests/rpg/sideContent.test.ts) · [Dock marker](../../tests/director/director.test.ts)

## Public happenings and crossings

| Happening | Enter and finish | Other outcomes |
| --- | --- | --- |
| Kite Raid | Desktop 60 Hz and portrait touch 30 Hz walked from the fixed wharf onto the ferry, stayed through the defence, then secured the original cloth with F or Secure. Both earned the 45-mark Silver outcome and opened the recovered bolt. | Ignoring the warning on shore leaves the shipment lost. With Reach muted, a desktop visit read the dispatch, walked to all three Orchard parcels and brought them to Ilse for 36 marks, the seam and one bolt. |
| Starfall | A public board crossing catches live shards. For Corwin’s order, both browser layouts caught the two pieces in the return current, landed on the travelling town and sailed it home. | The ground and mixed orders use the same two materials. Partial progress survives Continue. The first order pays 12 marks. A public event can expire without a tier. |
| Mossback Sings | Step off the board and listen on the moving shrine. Suli’s outing also accepts a real fan Gust in the Echo pipe’s answer window. Both input layouts played the answered outing and took the helm all the way home. | Staying quiet completes the voyage. An ignored public call expires without credit. The answered voyage is saved only after docking. |
| Merchant Balloon | Both input layouts walked aboard Bartleby’s basket at Kitewick, opened his real shop, bought a Major Tonic for 104 marks, and stayed on the basket to Windfall. | An unvisited balloon closes without payout. The passenger keeps physical support when the shop shuts. |

Bessa’s repeat watch was secured on both inputs. The rider walks two ordered ties while the ferry moves, or drives off its two pairs of raiders. The bow and stern approaches alternate and the first clear alone pays. The original shipment status persists. The physical skiff tests cover Brisa’s Orchard rescue line onto Corwin’s moving deck and the old wharf’s return passage to Kitewick at Heights. The full portrait main journey used the wharf skiff after falling short of Kitewick’s west approach. [Happening tests](../../tests/director/happenings.test.ts) · [Physical catches and boarding](../../tests/game/brisaRescue.test.ts) · [Wharf skiff](../../tests/world/v2Flight.test.ts)

Reply to a live invitation to reveal **Follow call**. It is available in Calls and on the invitation’s map card. Choosing it closes the menu and puts the existing route marker on that call. With Bartleby, it leads to the current mooring, the basket opening when he ties up, and Bartleby once aboard. **Stop following**, an expired invitation, or a completed visit brings back the previously tracked activity. The balloon stays open for trade after the visit. [Tracker and expiry checks](../../tests/rpg/sideContent.test.ts) · [Live destination and visit checks](../../tests/director/happenings.test.ts)

An emulated 402 × 874 touch session followed and stopped following Bartleby in Calls. An 874 × 402 session used the invitation’s map card for both actions. The game kept Oda’s marker through **Go ahead** and **Show on map**, replaced it when asked, and put it back in the same place after stopping. In a separate staged mooring approach on each layout, ordinary touch controls boarded the real basket and opened Bartleby’s conversation. Both visits restored the current quest marker and left the shop open. These staged invitations used the ordinary title and UI input. Screenshots and state samples are under `/tmp/skyreach-v2/reach-follow`.

The missed-ferry recovery is the peaceful visit. Goldhorn is the hunt-only visit. In both cases the native input episodes started from a staged chapter and left the active main quest in place. A native episode uses the ordinary game controls at the stated frame rate. Read-only position and prompt samples guide the input script. The browser touch layouts were emulated.

Raw observations are in `/tmp/skyreach-feel`. The original saves are `ferry-saved-{desktop,touch}.json`, the peaceful route is `ferry-original-desktop.json`, and the repeat ties are `ferry-watch-{desktop,touch}.json`. For the other optional outings use `hunt-play-{desktop,touch}.json`, `salvage-flight-{desktop,touch}.json`, `suli-native-{desktop,touch}.json` and `merchant-{desktop,touch}.json`. The two courier routes are `courier-desktop-fast.json` and `courier-touch.json`, with the corresponding `courier-return-*.log`. Matching logs retain the assertions and timings.

## The first purse

The first Westgate ram pays six marks once, whether the rider turns its charge or defeats it. A rider who turns it reaches Tam at level 2 with 51 marks from the starting purse and Maren’s payment. Quick-turn costs 24, Long-glide costs 32, and Tam will restore stock handling or refit an owned part for free. The patch and windglass heart still have their own story steps. Ora buys Cragram horns and sells the 14-mark Lucky Acorn. [Early spending and Continue checks](../../tests/rpg/earlyEconomy.test.ts)

Ora’s five-chime job gives a level-2 Pocket Bell with 16 maximum health and 12% more stamina. The original Little Belfry Bell keeps its strength and is available through Ora at level 7 after the errand. Bartleby sells gustberries for 8, Minor Tonics for 12, and the stronger Tonic for 24. His 28-mark brass clasp gives four defense and 10% more knockback. He has one clasp per journey.

A cold 402 × 874 touch run reached Tam with 51 marks, read the fitting details, paid 32 for Long-glide, and independently chose Courier red. The same rider collected the five slivers, fitted the heart, drew the Kite Run and carried the first passenger to Windfall at 137.5 seconds of game time. Physical pennant trials at 30 and 60 Hz landed with each fitting from at least seven valid prompt positions, using one interaction and no steering.

In the staged 874 × 402 market check, a level-2 rider boarded Bartleby’s basket with ordinary touch controls and spent 28 of 51 marks on the clasp. The rider accepted Ora’s job in dialogue. Four chimes were staged so the rider could walk to the fifth and return to Ora for the bell. Equipping it from the pack raised maximum health from 193 to 209 and stamina from 100 to 112. See `/tmp/skyreach-v2/early-economy/{proof-portrait,tam-portrait,market-landscape}`.

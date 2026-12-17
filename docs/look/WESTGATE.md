# Missed crossings and the journey back

[Play the story](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/) · [Two films and two practice rides](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#borrowedWind) · [Unassisted first impressions](../reviews/V2-CANDIDATE.md) · [Homecoming](HOMECOMING.md)

The first fifteen minutes of the independent reviews had a common pattern. A plausible turn led to the wrong floor, then a marker kept asking the player to do something that no longer worked from there. The changes below begin at the point of that first decision. The review still describes the earlier game. All photos here show the running game.

## 1 · A loan from Oda

[Watch the crossing in portrait with sound · 13.3 s](westgate/loan.mp4)

| Westgate | Clear of the ram | First pull | Deep Carve | Kitewick | Off the board |
|---|---|---|---|---|---|
| ![The kite](westgate/kite.webp) | ![The choice](westgate/choice.webp) | ![The catch](westgate/arc.webp) | ![The turn](westgate/carve.webp) | ![The gate](westgate/town.webp) | ![The arrival](westgate/park.webp) |

**Where to try it.** Begin on an empty profile. Help Oda, then use the fan against the ram. Call the board from the grass. Let go to fly the gold line, or look down early to take the wheel. Try steering away and coming back. On foot the rope bridges still go to town.

A short loaned current joins the real Orchard route. The approach starts where the player ended the fight. It teaches braking in the air and releases at the market. A same-deck hop by Tam no longer surrenders the board to a passing current. Both west ramps close the shallow gap under their first treads, preserving the taller walk-through sections. See `6780482`, `0b60716` and `99b4750`.

The portrait film is from `6780482`. The capture driver starts at the regular title and supplies player inputs. Recording begins on the lawn. There is no inventory injection or position change. To repeat it, serve the private build of that revision as in [Homecoming](HOMECOMING.md#reproduce-the-films), then run

```sh
SKY_AUDIO=1 node tools/v2/take.mjs http://127.0.0.1:5398 /tmp/sky-loan p 'title,@60,enter,@25,+W,@53,-W,@18,use,@121,read,@108,read,@133,farewell,@14,+W,+A,@19,-A,@62,-W,rec,@26,hit,@12,hit,@8,hit,@16,hit,@10,hit,@45,+R,@4,-R,@12,@24,@35,@45,@62,@65,+R,@3,-R,@27,cut'
```

## 2 · Keep the cost of a mistake local

| Wake at Lanternwood | Choose a shrine | Arrive with the same health |
|---|---|---|
| ![Back at the lanterns](westgate/safe.webp) | ![Travel in the map](westgate/map.webp) | ![Back on the road](westgate/returned.webp) |
| ![Keelwarden fight](westgate/boss.webp) | ![Below the lip](westgate/caught.webp) | ![Back inside the fight](westgate/back.webp) |

- **Lanternwood** · The player retains the health and marks cost of falling. A fall alone no longer starts the six-second combat lock. Nearby enemies guard the lamps away from the path back. We tested the map after a forced fall and separately after a real damage event in a fixture. The second case still locks travel. Four starting seeds also cleared the walk to the bridge after a fourteen-second wait. See `491c26c`.
- **Rootvault** · An earlier landscape run lost the fight to a sweep, fell clean through the arena approach and headed toward Fisher’s Cove. Eight bellows at the lip now answer a boss knockback, retaining damage and the encounter. The ordinary exit and a voluntary jump still work. The images use a combat fixture with a forced hit and a live physics return. See `54d2215`.
- **Cinder Gull** · A returning fighter could walk off a stair into the bilge as the wall advanced. Solid handrails prevented all 24 failures in 40 side-turn cases. Two of 40 further approaches off the adjacent flat deck still passed through the wall. The ship now resolves a moving wall’s overlap with a falling player. [All 80 cases](../../tests/world/cinderGull.test.ts) then passed at 30 or 60 updates per second. The route under a companionway still leads to the open foot of the stairs. See `55eb08c`.

## 3 · The market should let you try what you bought

[Take the helm](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=kestrel) · [Watch the charter with sound · 7.9 s](westgate/kestrel.mp4)

| Corwin’s terms | Kestrel | Clear of the pier | Across the cut |
|---|---|---|---|
| ![Charter](westgate/call.webp) | ![Red sail](westgate/kestrel.webp) | ![Flying the new hull](westgate/leave.webp) | ![The Kestrel in flight](westgate/flight.webp) |

Corwin’s 15-mark charter permanently opens the racing fans and makes later calls free. Kestrel’s cruise speed rises from 21 to 26 m/s. Both the red Kestrel and the blue Tidewing have working twin rotors, a clinker-built hull, wing cloth and a stern lantern. Look up to climb and down to sink. Use R or the anchor to leave the boat and call your board. Both free moorings remain in the world.

| Buy and equip | Buy back | Restored | Jump clear |
|---|---|---|---|
| ![Acorn charm](westgate/fit.webp) | ![Original sale price](westgate/buyback.webp) | ![After buying back](westgate/spent.webp) | ![Off the Kestrel](westgate/exit.webp) |

The film begins in the shop with the first two quests and spending money supplied. The purchase and flight use game controls. The matching diagnostic checks used all three layouts. A 24-mark fitting took 175 to 151, stock stayed at 151, an equipped 14-mark charm took it to 137, selling a tonic paid three, and buying it back restored five tonics at 137. See [inventory checks](../../tests/rpg/inventory.test.ts), `f4c7c0a` and `e25da53`.

## 4 · Hear the answer from the other pier

[Sound the tide horn](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=heights&variant=song)

![The horn on the edge of Heights Dock](westgate/horn.webp)

At the first call the whale waits at the Great Updraft. A player who missed the meadow and reached Heights Dock used to be told to wait at the pier for the same whale. The clock showed a swimmer that could never arrive. The pier now offers a copper horn. If he is still swimming, listen for his answer and sound it again. A five-and-a-half-second flight crosses the bay in the company of eight silver fish. The landing is attached to the live whale. After the first boarding, the regular timetable returns.

| Rising together | Dropping into the meadow | On the whale |
|---|---|---|
| ![School of fish](westgate/jump.webp) | ![A real approach](westgate/wake.webp) | ![Beside camp](westgate/touch.webp) |

The workshop prepares the missed landing. The player still has to sound the horn. In the desktop, portrait and landscape samples the quest flag stayed off during the flight and advanced only after landing on Mossback. The [physics check](../../tests/world/mossback.test.ts) samples the arc against the scene and confirms support on the meadow. See `fadfdea`. Separately the Heights crossing now arches above his shell and the rider keeps a touching span through an intersection. See `5274d01`.

## 5 · The shrine flies too

![The travelling shrine is set into the market’s bell tower](westgate/bell.webp)

The wharf shrine stays on the island. The market carries a second crystal at the foot of its belfry. Attune there or fly the town to the Heights. A player returning from the Gull can now wake aboard Kitewick facing the correct ramp. A save at the gun deck previously selected Mossback. A first repair selected the new bell, then failed the landing check 242 metres away because collision queries still used the home berth. The [load sequence](../../src/game/director/journeySave.ts) now commits the deck’s position before checking the shrine.

| Port | Starboard |
|---|---|
| ![Facing the west ramp](westgate/port.webp) | ![Facing the east ramp](westgate/starboard.webp) |

The diagnostic moved the village to each berth, placed the rider aboard the Gull, saved, returned the deck to its home address and loaded. In all six layout and berth combinations the camera matched the new facing, the rider had the market as support and the measured distance to the shrine’s waking spot was 0.04 m. See [the cold-load regression](../../tests/world/saves.test.ts), [save contract](../SAVES.md) and `1d5768c`.

## Other changes to watch in the field

| Above the whale | Starfall | The rescue shot |
|---|---|---|
| ![High bridge](westgate/cross.webp) | ![Following Starfall](westgate/shard.webp) | ![The exposed collar](westgate/collar.webp) |

The Starfall input stays still as nearby status text changes. Following it opens the map at the predicted landing. In the Crown fight, the bright collar takes precedence over Harrow’s objective during the rescue. The bridge and Starfall images use isolated setups. The collar is from an uninterrupted guided portrait campaign on `5274d01`.


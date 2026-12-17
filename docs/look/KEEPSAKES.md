# The brass hook and the hill

[Open the dispatch bag](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#keepsakes) · [Wear Night Watch](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=keepsakes&item=charm_watch) · [Choose a hunt](WICKS-TWELVE.md) · [Try three on the hill](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=meadow&variant=trio)

## What to try

In the pack, compare a charm with the one you wear, then equip it. **Character → Charm** follows the brass eye on the dispatch bag. Turn the character, take a running step and bank on the board. The hook moves with the hip. The weight lags behind the motion and comes to rest below the strap. **Inspect** lets you turn the actual piece.

| At the hook | Pack | Compare | After equipping |
|---|---|---|---|
| ![Lucky Acorn hangs beside the satchel](keepsakes/acorn-bag.webp) | ![Items in the test character's pack](keepsakes/pack.webp) | ![Zephra's Scale compared with Ora's bell](keepsakes/choice.webp) | ![Zephra's Scale on the character](keepsakes/zephra-bag.webp) |

The workshop lends a level 12 character every charm and discards changes on exit. The portraits here are developer touch captures from a working build during the first nineteen-piece pass. The comparison shows a different equipped baseline from the first picture. The final book reward was added later.

## Each piece has a second job

A charm can change how the player takes a fight or approaches a landing. On the character, silhouette and the direction of the swing have to survive at arm's length. In the inventory, the customer can see how the ring attaches and where the stone, knot or hinge sits. Both versions are made by [one bench](../../src/entities/armament/charms.ts). The worn mesh adds one draw in a normal colour pass. The detailed mesh only appears in the viewer.

| Open the study | In play | Worn triangles | Viewer triangles |
|---|---|---:|---:|
| [Lucky Acorn](keepsakes/acorn.webp) | +3% critical chance | 920 | 4,682 |
| [Ora’s Pocket Bell](keepsakes/pocket_bell.webp) | +16 health · +12% stamina | 1,568 | 6,060 |
| [Gusset’s Brass Clasp](keepsakes/basket_clasp.webp) | +4 defence · +10% knockback | 856 | 3,504 |
| [Goathorn Knot](keepsakes/hornknot.webp) | +15% knockback | 1,520 | 5,696 |
| [Pim's Spare Lens](keepsakes/spyglass.webp) | +5% critical chance | 1,104 | 4,624 |
| [Lantern Ember](keepsakes/lantern.webp) | +30 health · faster recovery | 1,480 | 4,440 |
| [Smuggler's Compass](keepsakes/compass.webp) | +20% mark find | 1,000 | 4,328 |
| [Cloudshell](keepsakes/cloudshell.webp) | +12 defence | 1,172 | 5,290 |
| [Little Belfry Bell](keepsakes/bell.webp) | +40 health · +8 defence | 1,436 | 5,540 |
| [Gloomdust Vial](keepsakes/gloomdust.webp) | +4% critical chance · +4% move speed | 1,740 | 7,580 |
| [Keelstone Heart](keepsakes/keelheart.webp) | +15 defence · +25 health | 712 | 2,320 |
| [Stormcrow Feather](keepsakes/feather.webp) | +25% critical damage · +3% critical chance | 1,192 | 4,600 |
| [Sailor's Monkey-Fist](keepsakes/rope.webp) | +20% knockback · +10% stamina | 2,092 | 12,172 |
| [Mossback's Barnacle](keepsakes/mossback.webp) | +60 health · faster recovery | 2,432 | 7,856 |
| [Ironlung Bellows-Valve](keepsakes/ironlung.webp) | +20 defence · +15% stamina | 1,020 | 3,872 |
| [Windsong Charm](keepsakes/windsong.webp) | +5% critical chance · +5% move speed · +10% stamina | 2,340 | 10,808 |
| [Horizon Glass](keepsakes/horizon.webp) | +6% critical chance · +15% critical damage | 1,888 | 6,172 |
| [Hoarder's Key](keepsakes/hoard.webp) | +35% mark find · +6 defence | 1,304 | 4,872 |
| [Zephra's Scale](keepsakes/zephra.webp) | +6% critical chance · +20% critical damage · +6% move speed | 1,408 | 5,372 |
| [Night Watch](keepsakes/watch.webp) | +6% critical chance · +20% stamina · +15% knockback | 1,456 | 13,992 |

Values come from the [item definitions](../../src/game/data/items.ts). Bonuses are relative to an empty slot. The first nineteen full-size game captures and mesh counts were collected on `30cfbe8be118dec562ee5f4a5fc3faeeca7a0d34`. Night Watch was recorded during the illustrated hunt book pass, included in `c965fec95f8331a7e88a02dcb69a1e72e3d27fb4`. [Mesh and swing checks](../../tests/render/charms.test.ts) cover finite attributes, separate shapes, bounds, batch count, detail levels and disposal.

![The owl and its twelve settings in the inventory viewer](keepsakes/watch.webp)

## One fan, three attackers

[Watch the 5.9 second exchange with game audio](keepsakes/three.mp4). Start by watching the wings on the charge indicator. Open the fan into the ram, then turn toward the incoming puff. A second wisp makes it risky to keep swinging in one direction. The same reversals work against the separate field encounters.

| First sweep | Returning a puff | Follow through |
|---|---|---|
| ![Ram closing on the fan](keepsakes/fan0.webp) | ![A puff goes back toward the wisps](keepsakes/fan1.webp) | ![The three attackers recover at different distances](keepsakes/fan2.webp) |

The film is an input-driven studio encounter on `30cfbe8`. It covers 177 frames at 30 fps, 848 × 530, with stereo game audio. Peak was −5.2 dBFS and RMS −27.6 dBFS. The projectile became player-owned during the exchange. At the end, the character still had all 156 health and all three enemies were alive. This clip shows an opening, with the rest of the fight left to play.


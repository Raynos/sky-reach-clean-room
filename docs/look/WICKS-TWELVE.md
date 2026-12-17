# Wick’s Twelve

[Play the hunt book](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=hunts) · [Compare all twelve pairs](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#twelve) · [Turn the reward](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=keepsakes&item=charm_watch)

When both earlier reviewers met a rare enemy, a different coat of paint sometimes did most of the work. A hunter coming over a ridge needs the shape first. Give each rare something that interrupts the outline and let Wick draw attention to it in his voice.

![The first pages of Wick's bounty book](hunts/wick.webp)

## Two ways to play

**Story.** Read the board in Kitewick or ask Wick for his sightings. Choose a name and **Take and track**. The pin leads to a live quarry on its island. An unclaimed poster can give up its slot. A signed poster, including one waiting for payment, stays until you collect. Normal kills of the same species do not fill the contract. At the board you can collect your marks or hang a trophy. The book remembers earlier rare kills through the existing hunt proof flags, including chance encounters before you spoke to Wick. Collect [Night Watch](KEEPSAKES.md) once all twelve are found.

**Workshop.** The temporary level 9 Warden starts with the book open. Pick a hunt and choose **To the hunt**. After the fight, choose **Collect at Wick’s**. You can also return early. The workshop provides a lift between the board and the island. The live packs still wander and fight, and reloading the workshop clears its session. Everything in the story save stays separate.

| Read the book | Follow the lead |
|---|---|
| [Portrait](hunts/p-02-settle.webp) | [Portrait](hunts/p-04-settle.webp) |
| [Landscape](hunts/l-02-settle.webp) | [Landscape](hunts/l-04-settle.webp) |

## Look for these details

The studies use the same enemy models as the game. The field column shows actual workshop arrivals, including other enemies, scenery and the HUD. Screens are from the implementation pass leading to `c965fec95f8331a7e88a02dcb69a1e72e3d27fb4`. The common forms are the unchanged models from `30cfbe8`.

| Common | Rare | Field arrival | What Wick noticed |
|---|---|---|---|
| ![Cragram](hunts/goat.webp) Cragram | ![Goldhorn Cragram](hunts/goat_rare.webp) **Goldhorn Cragram** | [![Goatfell](hunts/goat-field.webp) Goatfell](hunts/goat-field.webp) | A second pair of horns sweeps back over the ears. Look for blue studs in the gold. |
| ![Zephyrling](hunts/wisp.webp) Zephyrling | ![Gleamling](hunts/wisp_rare.webp) **Gleamling** | [![Lanternwood](hunts/wisp-field.webp) Lanternwood](hunts/wisp-field.webp) | Find the fork in each long fin. A point of light hangs from each tip as she turns. |
| ![Kite Raider](hunts/kite_raider.webp) Kite Raider | ![Crimson Kite](hunts/kite_raider_rare.webp) **Crimson Kite** | [![The Windfall](hunts/kite_raider-field.webp) The Windfall](hunts/kite_raider-field.webp) | Six scarlet vanes rise from two brass rings. You can see them after he lands. |
| ![Rootling](hunts/rootling.webp) Rootling | ![Bloomling](hunts/rootling_rare.webp) **Bloomling** | [![Mushroom Terraces](hunts/rootling-field.webp) Mushroom Terraces](hunts/rootling-field.webp) | A rounded pink blossom replaces the green shoot. The back petals touch the soil. |
| ![Driftray](hunts/skyray.webp) Driftray | ![Sunray](hunts/skyray_rare.webp) **Sunray** | [![Fisher’s Cove](hunts/skyray-field.webp) Fisher’s Cove](hunts/skyray-field.webp) | Two pleated sails break the line of its back. Look for gold in the sky beyond the cove. |
| ![Gull Deckhand](hunts/deckhand.webp) Gull Deckhand | ![Scarred Deckhand](hunts/deckhand_rare.webp) **Scarred Deckhand** | [![Anchorhold](hunts/deckhand-field.webp) Anchorhold](hunts/deckhand-field.webp) | Five shark teeth rise from the left shoulder. The scar goes across the eye patch. |
| ![Gloomwing](hunts/gloomwing.webp) Gloomwing | ![Emberwing](hunts/gloomwing_rare.webp) **Emberwing** | [![Sunken Belfry](hunts/gloomwing-field.webp) Sunken Belfry](hunts/gloomwing-field.webp) | A smaller pair of wings follows the downstroke. Each carries a false eye. |
| ![Gull Gunner](hunts/gunner.webp) Gull Gunner | ![Deadeye](hunts/gunner_rare.webp) **Deadeye** | [![Smugglers’ Hollow](hunts/gunner-field.webp) Smugglers’ Hollow](hunts/gunner-field.webp) | Two egret feathers above the brim. Below it, a brass sight catches the light. |
| ![Keel Sentinel](hunts/sentinel.webp) Keel Sentinel | ![Runed Sentinel](hunts/sentinel_rare.webp) **Runed Sentinel** | [![Lowmere](hunts/sentinel-field.webp) Lowmere](hunts/sentinel-field.webp) | A pair of tall stone tablets juts from its back. Watch for the gold cuts in the sides. |
| ![Stormcrow](hunts/stormcrow.webp) Stormcrow | ![Thunderhead](hunts/stormcrow_rare.webp) **Thunderhead** | [![Crow’s Perch](hunts/stormcrow-field.webp) Crow’s Perch](hunts/stormcrow-field.webp) | A lightning crest above the beak and two long feathers in its tail. |
| ![Powder Monkey](hunts/bombardier.webp) Powder Monkey | ![Fuse-Mad Monkey](hunts/bombardier_rare.webp) **Fuse-Mad Monkey** | [![Kite Camp](hunts/bombardier-field.webp) Kite Camp](hunts/bombardier-field.webp) | Three signal rockets fan out behind his head. The fuses are already lit. |
| ![Gull Brute](hunts/brute.webp) Gull Brute | ![Iron Brute](hunts/brute_rare.webp) **Iron Brute** | [![Skyfold](hunts/brute-field.webp) Skyfold](hunts/brute-field.webp) | A barred iron jaw and twin hooks above the shoulders. Let the maul swing past. |

On the first trip to the Belfry, the lift dropped the Warden into the pickup for the Great Updraft. She left the fight without touching the stick. The shortcut now looks for a clear line to the quarry and room to stand along the contour. In a second pass all twelve choices produced their intended living targets, between 4.8 and 14.7 metres from the Warden after 38 frames. These arrival checks cover contact. The [contract tests](../../tests/rpg/sightings.test.ts) use simulated kills, then save, reload, collect the reward and reload again.

## Implementation notes for Wildshard

- Keep the [description, destination, level band and location](../../src/game/data/sightings.ts) together. Both the board and [postings](../../src/game/data/spawns.ts) read that record. Existing world sightings still roll naturally.
- Use [physical trophies](../../src/world/keepsakes/wick.ts) and [earned proof](../../src/game/rpg/keepsakes.ts) for collection state. A returning player can see what they have done without accepting another copy of a hunt.
- The [portrait sheet](../../src/hud/wick.webp) uses in-game faces in row order. The [field guide](../../tools/v2/field-guide.mjs) positions and turns the live rigs. If the roster changes, capture the face angle in the same order, crop each to 440 × 344 and replace the four-column, three-row WebP sheet.
- The [first review](../reviews/V2-CANDIDATE.md) predates the book. W4, W6, M11 and A4 are the relevant questions to revisit with someone playing blind.


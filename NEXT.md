# Sky Reach V2 · Bring the wind home

**17 December 2026 · Full remake**  
The Warden learns to fly a paper kite, then flies the town. This is one standalone Sky Reach zone for Project Wildshard. The adventurers, parties, conversations and events in the Reach run locally. The [original zone brief](ZONE-DESCRIPTION.md), [remake plan](docs/V2-FULL-REMAKE-PLAN.md) and [V1 handover](docs/NEXT-V1.md) explain the work. The existing [media index](docs/media/README.md) describes V1. For V2, use the [private progress journal](https://wildshard-sky-reach-v2.raynos.chatgpt.site/) and the [art and capture log](docs/LOOK.md).

[Overnight handoff and remaining save issue](docs/look/RELEASE.md#stop-at-the-weekly-reserve) · [94 journey photos with playable links](docs/look/release/route/index.html) · [Film](docs/look/release/FILM.md)

## Start here

- [Play the story](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/) on the same browser and origin to return to a character. Story progress saves locally. [Workshop starts](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#compare) use a temporary profile.
- For a local run, use `pnpm install --frozen-lockfile` if dependencies are missing, then `pnpm dev`. Open the printed URL. Run `pnpm run preview` to build and play [the latest V2 locally](http://localhost:5274/). For the optional comparison launcher run `pnpm exec vite build --mode studio --outDir dist-studio` and `pnpm exec vite preview --outDir dist-studio`.
- The approved defaults are **Gold against plum**, **Handoff**, **Orchard with Deep Carve**, and **Keep My Turn**. The selected turn survives an exit from the wind. Tam, the delivery and the moving wharf all use the direction of the live crossing.
- For desktop controls see [bindings](src/core/input/bindings.ts). Walk with WASD, interact with F, ride with R, jump with Space and attack with K or the pointer. M opens the map, B the pack, C the character sheet, J the log and Y the Reach. Use U to clear the desktop HUD during peaceful travel.
- A story save may be older than this game. Keep its RPG and director payloads together and follow [the save policy](docs/SAVES.md). Use disposable profiles for test runs.

## What to verify

[Input record](docs/look/PLAYTEST.md) · [Flight](docs/look/FLIGHT.md) · [Fights](docs/look/COMBAT.md) · [Moving town](docs/look/KITEWICK.md) · [Campaign](docs/look/CAMPAIGN-STATUS.md) · [Optional stories](docs/look/OPTIONAL.md) · [Approaches](docs/look/APPROACHES.md) · [Performance](docs/look/PERFORMANCE.md) · [Sound](docs/look/SOUND.md)

The first full portrait run on `924f448` used ordinary touch events and read game state to steer. It pressed Continue once after a browser connection loss and earned the last ride at Westgate with 520/520 health. No grants or repairs. A controller with access to positions and quest state can miss a navigation problem that a newcomer has to solve. Record those two experiences separately.

The next evidence comes from a pinned full build, fresh reviewers, a continuous journey and actual phone play. The independent human run, an iPhone 17 Pro Safari session in both orientations, sustained frame pacing and heat, thumb aim, listening and Jake’s final judgement remain open. The [review checklist](docs/V2-FULL-REMAKE-PLAN.md#review-checklist) keeps those separate from browser results.

## Bible: what was wrong or missing

- **A clear view at a travel marker can still fail a person walking in.** The board appeared behind the Westgate wheel after a conversation. The real walk changed the launch point. `728b451` moves the current to meet the player in the grass. Approach the same place on foot, on a board and in a turn.
- **Carry the material with the deformation.** The scarf’s tip used a few smudged vertex colours. `f388ba5` gives both mesh densities the same coordinates along the cloth. In `9a5b880` local badge surfaces receive the same transform as their mount before normals are derived. Inspect both sides while banking.
- **Judge the reply as well as the portrait.** A face can look finished and still stare through a line. At `9558d79` the speaker can fall quiet, follow a person down the road and await a reply. The answer comes from Brisa’s actual position. At `6656077` smaller cuts preserve the important part and contour on approach.
- **Include the losing attempt.** The defeat, lost marks, fighting HUD and active objective used to compete for the same pixels. At `ac2359f` one return screen uses the actual cost, destination and attacker. The game retains its two existing retry clocks.


# Sky Reach V2 · Bring the wind home

**17 December 2026 · Full remake**  
The Warden learns to fly a paper kite, then flies the town. This is one standalone Sky Reach zone for Project Wildshard. The adventurers, parties, conversations and events in the Reach run locally. The [original zone brief](ZONE-DESCRIPTION.md), [remake plan](docs/V2-FULL-REMAKE-PLAN.md) and [V1 handover](docs/NEXT-V1.md) explain the work. The existing [media index](docs/media/README.md) describes V1. For V2, use the [private progress journal](https://wildshard-sky-reach-v2.raynos.chatgpt.site/) and the [art and capture log](docs/LOOK.md).

[Overnight handoff and remaining save issue](docs/look/RELEASE.md#stop-at-the-weekly-reserve) · [94 journey photos with playable links](docs/look/release/route/index.html) · [Film](docs/look/release/FILM.md)

## Where we stopped

**V2 is on main.** Game commit `d5d15e8` was pushed to GitHub. The [implementation checklist](docs/V2-FULL-REMAKE-PLAN.md#9-implementation-checklist) has **31 of 35 items checked**. The campaign is playable through the ending. Finish 7C and 8A–8C before calling the remake complete. The [previous review](docs/reviews/V2-CANDIDATE.md) scored an earlier build 7.24/10. The current build is unscored and the goal remains 9/10.

**Resume with the browser restart issue below.** The overnight run stopped at the weekly reserve. Check the allowance before restarting. Follow the [team and budget instructions](docs/V2-FULL-REMAKE-PLAN.md#team-and-weekly-budget). Astra owns graphics with at most one extra Astra teammate. Up to three GPT‑6.2 Sol teammates can handle logic, engine, saves and verification. Checkpoint at 15% remaining and stop at 10%.

## Start here

- [Play the story](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/) on the same browser and origin to return to a character. Story progress saves locally. [Workshop starts](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#compare) use a temporary profile.
- For a local run, use `pnpm install --frozen-lockfile` if dependencies are missing, then `pnpm dev`. Open the printed URL. Run `pnpm run preview` to build and play [the latest V2 locally](http://localhost:5274/). For the optional comparison launcher run `pnpm exec vite build --mode studio --outDir dist-studio` and `pnpm exec vite preview --outDir dist-studio`.
- The approved defaults are **Gold against plum**, **Handoff**, **Orchard with Deep Carve**, and **Keep My Turn**. The selected turn survives an exit from the wind. Tam, the delivery and the moving wharf all use the direction of the live crossing.
- For desktop controls see [bindings](src/core/input/bindings.ts). Walk with WASD, interact with F, ride with R, jump with Space and attack with K or the pointer. M opens the map, B the pack, C the character sheet, J the log and Y the Reach. Use U to clear the desktop HUD during peaceful travel.
- A story save may be older than this game. Keep its RPG and director payloads together and follow [the save policy](docs/SAVES.md). Use disposable profiles for test runs.

### Which build am I playing?

- The repo previously served a stale November 29 build from `dist/`. Use `pnpm run preview` to rebuild before serving. Open the printed address and look for the red kite. The first objective offers helping Oda with her kite or setting out for the Orchard. The original lighting path was removed. Old bookmarks using `?look=old` now open Plum.
- The [release log](docs/look/RELEASE.md) records the earlier cutoff. Its local-only status was superseded by the push. GitHub Pages builds on pushes to main. Verify the deployed revision before sharing it. The private ChatGPT Site is a separate publication. Its last recorded story was `d35fa3c` at site revision `fc04199`. Confirm the live version before using it for review.
- Browser storage depends on profile, scheme, host and port. Localhost, a LAN address and the journal have separate saves. Keep the same address throughout a persistence check.

## First priority — Continue after a full browser restart

Same-tab reloads kept the Westgate checkpoint and both endings. Quitting the test browser and reopening sometimes restored an older checkpoint. A copied profile also failed to load in another Chrome installation. The cause remains unresolved.

1. Start with a fresh persistent test profile in one Chrome installation. Open the bare production URL without workshop, media or instant-start parameters. Keep the same profile directory and origin.
2. Earn the Westgate checkpoint (`mq01/3`), then repeat at victory with the earned board. Record active and completed quests, level, board, marks and ending rewards. Compare both stored payloads with live state before leaving.
3. Test reload, tab close and reopen, then an orderly full browser quit and restart separately. Inspect storage before pressing Continue and compare again after entering. Repeat immediately after the objective changes and after waiting for autosave. Check for lost progress and duplicate rewards.
4. If stored values already lag before exit, trace [director saves](src/game/director/index.ts), [page lifecycle hooks](src/main.ts) and [storage](src/game/rpg/save.ts). If only a restarted session loses them, compare browser profile persistence with the automated runner. Preserve evidence before editing. Add a regression test for the confirmed cause and record successful repeat runs in the release log.

## Remaining work in order

1. **7C · Finish graphics and sound during ordinary play.** Walk out of Westgate, bank into and away from the sun, approach the moving wharf from below, leave both interiors, take an unexpected route and lose a busy fight. Watch for hidden landings, camera obstruction, unreadable attacks, character detail changes and crowded HUD elements. Listen for competing cues on speakers and headphones. Fix the weakest moments across all four bands. Repeat with market traffic and HUD enabled. Compare against [the measured scenes](docs/look/release/PERFORMANCE.md).
2. **8A · Freeze one release candidate.** Record the full game SHA. From a clean checkout run `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Build the workshop separately. Save hashes, logs and first-load console output. Follow [the capture instructions](docs/look/RELEASE.md#repeat-the-build) for continuous portrait and landscape journeys, all 45 objectives, the album and reviewer ZIP. Retake desktop, portrait and landscape media. Check all 48 workshop starts with an existing story and confirm neither save payload changes.
3. **8B · Get independent evidence.** Give fresh reviewers only the [blind handoff](docs/reviews/BLIND-HANDOFF.md) and frozen packet. Record the first fifteen minutes unaided, including wrong turns and dead time. On a real iPhone 17 Pro in Safari, check cold loading, sustained frame pacing, heat, thumb aim, audio, rotation and resume in both orientations. Keep human observations, device measurements, automated inputs and fixtures separate. Label missing measurements explicitly.
4. **8C · Decide what to reopen with Jake.** Compare reviews on the same SHA against the [rubric checklist](docs/V2-FULL-REMAKE-PLAN.md#review-checklist). Trace each blocked route, unfair death or missed cue back to where the player first went wrong. Fix recurring causes across the zone. If the game changes, refresh affected evidence and identify the new revision. Record the score, unresolved issues, strongest moments and [findings for Wildshard](docs/V2-FULL-REMAKE-PLAN.md#what-goes-back-to-project-wildshard).
5. **Release handoff.** When publishing the next journal update, include the matching studio export, journey photos, film and playable links. Verify the bare story, Continue and temporary workshop starts on the published site. Record the site revision and game SHA together. Update this file and the release log so reviewers can distinguish local, GitHub Pages and journal builds.

## Evidence already available

| Game revision | What was verified |
| --- | --- |
| `d5d15e8` | Typecheck and production build passed. The LAN preview at port 5274 matched the built files. The bare URL entered gameplay and the old lighting bookmark opened Plum. No browser or network errors in those checks. The full suite has yet to run on this revision. |
| `1ff6177` | Saves settled quest changes and flushes pending edits on suspension. The follow-up suite passed 1,020 tests in 135 files. All 48 workshop starts passed with an existing story and preserved both records. Full browser restart remains open. |
| `d35fa3c` | Two continuous assisted touch runs finished ten chapters at level 12 with 520/520 HP and the earned board. See [timings and inputs](docs/look/RELEASE.md#what-finished). |

### Further reading

[Input record](docs/look/PLAYTEST.md) · [Flight](docs/look/FLIGHT.md) · [Fights](docs/look/COMBAT.md) · [Moving town](docs/look/KITEWICK.md) · [Campaign](docs/look/CAMPAIGN-STATUS.md) · [Optional stories](docs/look/OPTIONAL.md) · [Approaches](docs/look/APPROACHES.md) · [Performance](docs/look/PERFORMANCE.md) · [Sound](docs/look/SOUND.md)

## Bible: what was wrong or missing

- **A clear view at a travel marker can still fail a person walking in.** The board appeared behind the Westgate wheel after a conversation. The real walk changed the launch point. `728b451` moves the current to meet the player in the grass. Approach the same place on foot, on a board and in a turn.
- **Carry the material with the deformation.** The scarf’s tip used a few smudged vertex colours. `f388ba5` gives both mesh densities the same coordinates along the cloth. In `9a5b880` local badge surfaces receive the same transform as their mount before normals are derived. Inspect both sides while banking.
- **Judge the reply as well as the portrait.** A face can look finished and still stare through a line. At `9558d79` the speaker can fall quiet, follow a person down the road and await a reply. The answer comes from Brisa’s actual position. At `6656077` smaller cuts preserve the important part and contour on approach.
- **Include the losing attempt.** The defeat, lost marks, fighting HUD and active objective used to compete for the same pixels. At `ac2359f` one return screen uses the actual cost, destination and attacker. The game retains its two existing retry clocks.


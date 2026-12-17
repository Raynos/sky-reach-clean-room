# Cuts for dialogue

## Reference and fit

I returned to the character guidance in the graphics bible, including §§7.11–7.12 and 11, then traced the skinned silhouettes through body, profile, pilotHair, shape and the portrait camera. In the earlier in-world portraits Oda’s part ended at a dark band, hair broke through Fenn’s and Pim’s caps, and the same pointed lock repeated around the scalp. Brisa and Bartleby shared a similar silhouette when they turned. Maren’s silver braids already reached her collar but needed a clear start above the ear.

The Warden keeps her jaw-length copper bob, brass-bound plait, ear pieces, goggle position and moving hair joint. The top sweep now tucks under the V at the back buckle. Light and dark strands follow the same section as each curved lock. A thin strip of triangles replaces each highlight tube so the moving plait and loose ends stay affordable.

Oda’s short silver sweep turns up at the brow. Maren’s softer centre curl leads to two folded temples, a pinned bun and her existing braids. Brisa’s asymmetric cheek locks separate from the high ponytail and frame her earrings. Tam keeps the long orange crest and pencils. Wick’s smooth roll frames his spectacles. Bartleby has a low wave following the padded headset. Two sewn peaks, a turned moustache on Fenn and Corwin’s longer beard gathered into its old brass bands give them distinct profiles. Pim keeps a loose blond fringe under the post badge.

## Checks on 6656077

On an isolated build of ac2359f with the changes in 6656077 I ran `pnpm typecheck`, then `pnpm exec vitest run tests/render/hairstyles.test.ts tests/render/crew.test.ts tests/render/delivery.test.ts --maxWorkers=1`. All 13 cases passed. The new test checks finite bind positions, hair vertices in front of the eye opening, clearance inside the crown of both sewn caps and the combined distant triangle count. The eye check measures the front projection in the rest pose. It cannot prove clearance under every expression or gust.

I compared `tools/v2/portraits.mjs` views of all ten speakers on the square at desktop and portrait sizes. The study’s tightest vertical framing crops the top of Tam’s crest and Corwin’s tricorn. Their eyes and moving mouths stay visible. I also inspected napes and opposing profiles in a private camera study and sampled a 270-frame turn and wind reel of the Warden, Oda and Brisa. The same skeleton and outfit system drive these shots.

## Geometry cost

These are indexed triangle counts from `hairAndHeadwear` alone. They include goggles, hats and facial hair. Each column sums one model of each character at a single detail level. The engine switches residents to the closer mesh inside 11 metres. The totals describe geometry, and GPU time depends on which characters are visible.

| Cut | Previous close | Close | Previous distant | Distant |
| --- | ---: | ---: | ---: | ---: |
| Warden | 42,454 | 35,406 | 8,410 | 7,280 |
| Oda | 3,878 | 9,716 | 1,016 | 1,208 |
| Brisa | 14,276 | 17,062 | 4,660 | 4,468 |
| Maren | 9,606 | 11,736 | 2,652 | 2,460 |
| Bartleby | 12,680 | 12,728 | 4,286 | 3,806 |
| Corwin | 6,974 | 12,238 | 2,172 | 2,204 |
| Fenn | 7,058 | 11,612 | 2,256 | 1,692 |
| Pim | 7,030 | 8,510 | 2,064 | 1,308 |
| Tam | 12,916 | 12,930 | 3,694 | 2,990 |
| Wick | 8,408 | 9,664 | 1,862 | 1,510 |
| Total | 125,280 | 141,602 | 33,072 | 28,926 |

The close set costs 13% more across the ten characters. The distant set costs 12.5% less. Oda and Corwin are the two distant increases. Their part and tied beard remain readable in silhouette. All geometry stays on the existing character mesh and material.

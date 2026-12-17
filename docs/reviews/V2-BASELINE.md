# Sky Reach V2 historical review baseline

**Clean room · Astra and GPT‑6.2 Sol, merged · 17 December 2026**

`Raynos/sky-reach-clean-room` at frozen SHA `a13582bef3d1b1fea743fa0b0c0fd66a48464b59`

Both runs started from a fresh production title and an idle level 1 Warden at Westgate. Sol recorded 120 HP and a source checkout on `main`, 518 commits ahead of the local `origin/main` reference, with edits to `docs/look/PLAYTEST.md` and `tools/playtest/campaign-touch.mjs`. Astra worked from the assigned archive with origin parity unmeasured. Both lanes built the same archived SHA with linked dependencies and used isolated headless Chrome profiles. [Astra draft and play log](baseline/ASTRA.md) · [Sol draft and run record](baseline/SOL.md)

Both first 15-minute samples used rendered HUD cues and ordinary touch at 402 × 874 CSS pixels. Landscape samples used 874 × 402 and desktop samples used 1440 × 900. Subsequent samples included native-save continuation, diagnostic relocation, scripted ordinary input, or Studio checkpoints. Sol's uninterrupted L12 boss fight used assisted camera steering, and its epilogue restored the town's broadside phase and used staged travel. Astra's L12 driver supplied movement, aiming and attack inputs, then used comparable Studio staging after the fight. The whole fresh campaign remains unverified for this revision. The dedicated U4 and P6 rows record the open handset measurements. M10 scores audio coverage and leaves listening quality open.

This is the original merged assessment of the frozen revision. Selected screenshots are unchanged bytes from the two review lanes. The [evidence inventory](baseline/EVIDENCE.md) identifies unstored frames, structured receipts and frozen source paths. The JSON preserves the board’s `opus` and `codex` keys for Astra and GPT‑6.2 Sol respectively.

## Scores

Category means use scored rows. The overall score weights the six unrounded category means equally.

| Category | Points / measured rows | Score / 10 | Unknown |
|---|---:|---:|---:|
| G · Graphics | 45 / 6 | 7.50 | 0 |
| W · Zone, content and world | 89 / 12 | 7.42 | 0 |
| M · MMO feel and play | 83 / 12 | 6.92 | 0 |
| A · Animation and detail | 61 / 8 | 7.63 | 0 |
| U · UI and HUD | 69 / 10 | 6.90 | 1 |
| P · Polish and stability | 38 / 6 | 6.33 | 1 |
| **Overall** | **54 measured** | **7.12** | **2** |

### G · Graphics

| ID | Criterion | Score | Strength | Weakness | Evidence |
|---|---|---:|---|---|---|
| G1 | Style and first frame | 8 | The illustrated sunset, red kite and fine gold title establish the wind as a character before Begin. The live view carries the kite into a deep stack of islands with ochre light, violet cloud shadows, cyan roads and red sails. | Signage, ribbons and foreground structures crowd some dense scenes. Vegetation and occlusion dither show at close range, and a low stall angle can collapse the image into a flat field of orange or red. | [A loader](baseline/captures/astra/hand/001-title.jpg), [A Westgate](baseline/captures/astra/hand/005-screen.jpg), [A stall angle](baseline/captures/astra/hand/108-screen.jpg), [Sol opening (index)](baseline/EVIDENCE.md#sol-portrait), [Sol quiet desktop](baseline/captures/sol/samples/desktop-quiet.jpg) |
| G2 | Dressing and surfaces | 8 | A wax-sealed letter, Tam's drawings and wood shavings, board racks and stacked sailcloth give the market trades a purpose. Road pavers, painted bridge posts, cargo, vines and the launcher trim hold up at player or inspection height. | The small roofs, carts, rocks and grass clumps recur away from the main stalls. The broad caps, stems and undersides in the mushroom tier show simpler surfaces than the workstations. | [A market (index)](baseline/EVIDENCE.md#astra-portrait), [A bench](baseline/captures/astra/hand/116-screen.jpg), [A launcher (index)](baseline/EVIDENCE.md#astra-other), [Sol dressing (index)](baseline/EVIDENCE.md#sol-portrait), [Sol Underglow](baseline/captures/sol/samples/boosted-underglow-before.jpg) |
| G3 | Light and image | 8 | Boardwalk rails and lantern posts cast clear shadows, and amber rim light catches cloth and grass under violet cloud. Point lights give the deck depth and the lilac haze separates suspended islands even in long downward views. | Low sun and dust lower the contrast of the player, gold text and pale trails. Some shaded interiors flatten to pink with weak contact shadows, and foliage against bright cloud shows dither. | [A Westgate](baseline/captures/astra/hand/005-screen.jpg), [A hold (index)](baseline/EVIDENCE.md#astra-other), [Sol boardwalk (index)](baseline/EVIDENCE.md#sol-portrait), [Sol fight](baseline/captures/sol/samples/boosted-heights-pell-result.jpg) |
| G4 | Composition and camera clearance | 5 | Westgate lines up the kite, lantern gate, bridge and village above the road. Goatfell's ring frames a distant windmill and the genuine homeward current exposes the depth beneath Kitewick. | Both lanes lost the whole portrait view across multiple inputs in ordinary travel. Drawers, hanging cloth, trusses, walls and a shrine can stay opaque long enough to hide the Warden and the next step, even where nearby objects fade. | [A west road](baseline/captures/astra/hand/005-screen.jpg), [A market obstruction](baseline/captures/astra/hand/108-screen.jpg), [A home current](baseline/captures/astra/follow-up/homeWind2.jpg), [Sol shrine obstruction](baseline/captures/sol/portrait/133-screen.jpg), [Sol gangway obstruction](baseline/captures/sol/portrait/196-screen.jpg) |
| G5 | Distinct places | 8 | Flowering road isles, broad Underglow mushrooms, the hold, Kite Camp's yellow scrub and palisade, the chained Crown and the market each have a recognizable silhouette. Going from the underside of the islands to tower level changes how the world reads. | Neighbouring road isles reuse green turf, yellow or pink foliage and the same sandstone bellies and cottages. Maps and captions help identify individual islands, while some parts of the Heights depend on a specific structure or prop. | [A Orchard (index)](baseline/EVIDENCE.md#astra-portrait), [A hold (index)](baseline/EVIDENCE.md#astra-other), [Sol Underglow](baseline/captures/sol/samples/boosted-underglow-before.jpg), [Sol Heights (index)](baseline/EVIDENCE.md#sol-other), [Sol Crown (index)](baseline/EVIDENCE.md#sol-other) |
| G6 | Effects | 8 | The cyan board wake, dust on turns, water ripples and reflections make speed visible in the same palette as the sky. Fan crescents, tether light, sparks and the Crown Vane's colour response distinguish the actions that create them. | Overlapping gusts cover much of a portrait frame. At full impact, light can occupy the same area as both bodies and hide the instant of weapon contact and the reaction. | [A board (index)](baseline/EVIDENCE.md#astra-portrait), [A lake (index)](baseline/EVIDENCE.md#astra-portrait), [A impact](baseline/captures/astra/follow-up/rootA3.jpg), [Sol Vane](baseline/captures/sol/samples/studio-final-gale-vane.jpg) |

### W · Zone, content and world

| ID | Criterion | Score | Strength | Weakness | Evidence |
|---|---|---:|---|---|---|
| W1 | First five minutes | 8 | Oda's kite offers a conversation or a way forward, and the first ram gives a clear charge to read. A bridge, a recoverable fall and the first lift around Kitewick make the opening turn-in feel earned within minutes. | Oda's exit can leave the next target behind the player. The first board coast overshot the intended path in Astra's run, and Sol's marker briefly flashed Fisher's Cove before sending the player to find Maren among the stalls by the fountain. | [A Oda](baseline/captures/astra/hand/007-screen.jpg), [A fall (index)](baseline/EVIDENCE.md#astra-portrait), [A turn-in (index)](baseline/EVIDENCE.md#astra-portrait), [Sol first flight (index)](baseline/EVIDENCE.md#sol-portrait), [Sol fountain (index)](baseline/EVIDENCE.md#sol-portrait) |
| W2 | Zone depth | 8 | A small cloud-floor post, markets at different heights, a mobile town, the deck on a living beast, high nests, two dungeon settings and a summit arena give the footprint distinct purposes. Both lanes sampled fights across the L1–4 Road, L4–8 Underglow, L7–11 Heights and L12 Crown, and the assisted retry entered the Root Gallery below Anchorhold. | Some ledges function mainly as scenery and small road islands repeat meadow routes and familiar enemies. The livelier clusters rely on finding the correct vertical crossing, and both lanes covered portions of the dungeon paths. | [A beast deck (index)](baseline/EVIDENCE.md#astra-other), [A nest (index)](baseline/EVIDENCE.md#astra-other), [Sol Root Gallery](baseline/captures/sol/campaign-retry/006-t60-mq05-2.jpg), [Frozen spawn bands](baseline/EVIDENCE.md#frozen-source) |
| W3 | Main and side quests | 8 | Tam's patch choice, five slivers, board fitting and a saved road that Brisa uses change what the player can do. Ora's chime collection pays off with her bell, the contracts point to other places, and Oda's final lesson brings the opening back into the story. | The journal tells the story more clearly than a route prompt that sends the rider under a gangway or leaves them to remount. A complete-looking first flight can leave the road unfinished, and Ora's five similar proximity pickups yield a reward gated four levels above Astra's character. | [A patch (index)](baseline/EVIDENCE.md#astra-portrait), [A road result](baseline/captures/astra/hand/241-screen.jpg), [A bell](baseline/captures/astra/follow-up/bellCompare.jpg), [A Oda (index)](baseline/EVIDENCE.md#astra-other), [Sol journal (index)](baseline/EVIDENCE.md#sol-portrait), [Sol passenger route (index)](baseline/EVIDENCE.md#sol-portrait) |
| W4 | Enemy roster | 8 | Rams, hovering Zephyrlings, leaping Rootlings, the Keel Sentinel, diving raiders, gunners and a brute ask for different spacing. The lanes encountered Goldhorn, Butterhorn, a marked quarry and a rare Bloomling joining the Rootfall fight. | Several rare or elite models share silhouettes with their ordinary counterparts, and layers of plates at Goatfell and near Pell obscure threats. On Astra's first practice route, the level 6 Red Jory was already closing on the level 2 rider when rank and danger became apparent. | [A Rootfall](baseline/captures/astra/follow-up/rootA0.jpg), [A first-route encounter stats](baseline/receipts/astra-frames.ndjson), [Sol rare (index)](baseline/EVIDENCE.md#sol-portrait), [Sol Keel Sentinel](baseline/captures/sol/samples/boosted-underglow-before.jpg), [Sol Pell (index)](baseline/EVIDENCE.md#sol-other) |
| W5 | Elites and bosses | 8 | Butterhorn's charge and ledge, Pell's named fight and Grask's anchor catching the hauling ring give their arenas an identity. Harrow opens at close range, withdraws while the player shoots Zephra's three moving collars, then returns with a timed Vane opening. | Ordinary flight or shrine approaches can pull an elite, and Butterhorn can run into the regular rams. Astra cleared Harrow's last act by pursuing him without using the Vane, while Sol demonstrated its opening. Both fought Harrow from L12 checkpoints with assistance and left the release approach unverified. | [A Butterhorn (index)](baseline/EVIDENCE.md#astra-other), [A final exchange (index)](baseline/EVIDENCE.md#astra-other), [Sol anchor caught (index)](baseline/EVIDENCE.md#sol-other), [Sol collar](baseline/captures/sol/samples/studio-whole-crown-middle-collar.jpg), [Sol Vane](baseline/captures/sol/samples/studio-final-gale-vane.jpg) |
| W6 | Combat activities | 7 | The board supports named hunts and culls with tracking, and Astra collected the named hunt payout and saw refreshed offers. On Mossback the player can fight the boarding party or cut its tether. The moving dock-target practice, Rootvault shutter and worker, Grask's ring and the Crown Vane change the fight's task or timing. | Two of Astra's first three offers were kill counts. The hunt variants and ordinary crews can play as repeated fan swings, and only portions of the two dungeon chains were sampled from their entrances. | [A claim (index)](baseline/EVIDENCE.md#astra-other), [A severed tether (index)](baseline/EVIDENCE.md#astra-other), [Sol board (index)](baseline/EVIDENCE.md#sol-portrait), [Sol dock targets (index)](baseline/EVIDENCE.md#sol-native-save), [Sol shutter](baseline/captures/sol/campaign-retry/006-t60-mq05-2.jpg) |
| W7 | Peaceful activities | 9 | The title kite, rope crossings, vent, tiered descent and drawn road give the board something different to do at every height. Astra established the freight route and won its race by reading a shorter fork, played the harp to summon rays, reached the hatchling by basket and banked a skiff. Windfall's lake, platform and shrine make room for a quieter route. | The placard yielded no race interaction before the freight run. A missed fork or a poorly aligned first Kite Run can drop the rider a tier before the recovery cue is readable, and the successful retry required a deliberate mount and turn. | [A race branch (index)](baseline/EVIDENCE.md#astra-other), [A rays](baseline/captures/astra/follow-up/rays.jpg), [A hatchling (index)](baseline/EVIDENCE.md#astra-other), [A skiff (index)](baseline/EVIDENCE.md#astra-other), [Sol missed launch](baseline/captures/sol/portrait/241-screen.jpg), [Sol lake (index)](baseline/EVIDENCE.md#sol-portrait) |
| W8 | Exploration rewards | 7 | A descent below Kitewick revealed a navigable tier, shrine and rewards. Bounties hint at specific quarry, and Ora gives a reason to listen away from the path. The reviewers found hanging chimes, a tucked-away marks cache and a vista, and Astra collected the fifth chime milestone. | Recognizing a place across a gap comes more easily than finding the entry. The journal gives little help narrowing the chime search, and cache and chime completion used some diagnostic relocation. A vista can register even when a post cuts off the view. | [A chime lore (index)](baseline/EVIDENCE.md#astra-portrait), [A cache (index)](baseline/EVIDENCE.md#astra-other), [A vista (index)](baseline/EVIDENCE.md#astra-other), [Sol lower tier](baseline/captures/sol/portrait/129-screen.jpg), [Sol cache payout (index)](baseline/EVIDENCE.md#sol-other) |
| W9 | Density and rhythm | 6 | Both openings deliver new sights roughly every 35–37 active seconds. Oda, the first ram, the market arrival, the balloon and the vent lead into a distinct late flight, and Sol reached Brisa within the sample. | Clusters of discoveries bookend long stretches of circling the same stalls, recovering lower down and looking for the gangway. Sol logged a 3:38 gap between discoveries, and Astra ended at the pennant retry with the successful-looking flight still uncredited. | [A touch log](baseline/receipts/astra-opening.ndjson), [A timing reconstruction](baseline/receipts/astra-w9.json), [Sol touch log](baseline/receipts/sol-opening.ndjson), [Sol timing observations](baseline/receipts/sol-w9.md) |
| W10 | Traversal and route clarity | 5 | Physical signs, coloured posts, multi-leg altitude routing, shrine return and a clear fall recovery card give several ways to recover a trip. A deliberate board approach works on luminous bridges, and the gust under Mossback was straightforward. | “Gangway to Kitewick” can send a player already in town in either direction, and the tracker can switch from Tam to a distant ramp. A full pennant flight can fail to register, and the first native-save touch driver stalled below the Anchorhold bridge. A dry-side alignment retry crossed it. | [A handoff (index)](baseline/EVIDENCE.md#astra-portrait), [A deck route (index)](baseline/EVIDENCE.md#astra-portrait), [A stalled road and retry](baseline/receipts/astra-trials.md), [Sol gangway (index)](baseline/EVIDENCE.md#sol-portrait), [Sol lower-shelf stop](baseline/receipts/sol-campaign.json), [Sol successful bridge retry](baseline/captures/sol/campaign-retry/003-mq05-1.jpg) |
| W11 | Happenings | 6 | The Merchant Balloon has a 3:00 countdown, a striped sail visible in the sky, a reply and a map pin. The timer persisted across screens and a missed call showed Ended before the merchant returned. Astra triggered a fresh staged visit that credited the conversation and opened the stall. | The active world arrow remained on the story objective after accepting the call. Astra saw the distance change from 51 m to 212 m during the approach, and the repeat visit offered the same small shop. The visible consequence of failure was the departure and loss of the buying window. | [A timer (index)](baseline/EVIDENCE.md#astra-portrait), [A accepted call (index)](baseline/EVIDENCE.md#astra-portrait), [A paid visit](baseline/captures/astra/follow-up/visitPaid.jpg), [Sol meeting pin](baseline/captures/sol/portrait/114-screen.jpg), [Sol second visit (index)](baseline/EVIDENCE.md#sol-portrait) |
| W12 | Signature | 9 | Flying under Mossback, laying a road for Brisa and landing at Windfall make height integral to the story. The same market the player learned to walk becomes a ship they can sail home, and the flight with Oda turns the opening lesson into something the player passes on. | Dropping into a lower tier or missing the road's start can make the first signature ride a route-finding exercise. The town's full transformation comes late, and on the final ride the Warden and kite are easier to follow than Oda before the crowded landing. | [A town flight](baseline/captures/astra/follow-up/homeWind2.jpg), [A final ride](baseline/captures/astra/follow-up/flight7.jpg), [Sol Mossback (index)](baseline/EVIDENCE.md#sol-portrait), [Sol Windfall ride](baseline/captures/sol/portrait/260-screen.jpg), [Sol Brisa](baseline/captures/sol/portrait/271-screen.jpg) |

### M · MMO feel and play

| ID | Criterion | Score | Strength | Weakness | Evidence |
|---|---|---:|---|---|---|
| M1 | Life around the player | 6 | Brisa appears in Oda's opening conversation and later follows the player's line to Windfall. Riders are visible above the road, Tam and Corwin work at identifiable stations, the trader keeps to a schedule and boarders descend onto Mossback in play. | Several stalls stay empty and the staffed counters show short routines on repeat visits. Calls is correspondence with a small cast, with little ambient conversation, trade or evidence of adventurers independently pursuing goals. | [A boarding party (index)](baseline/EVIDENCE.md#astra-other), [A trader (index)](baseline/EVIDENCE.md#astra-portrait), [Sol riders (index)](baseline/EVIDENCE.md#sol-portrait), [Sol bench (index)](baseline/EVIDENCE.md#sol-portrait), [Sol passenger](baseline/captures/sol/portrait/271-screen.jpg) |
| M2 | Levels and danger signals | 6 | Early kills award XP, and Maren's quest and chimes also advance the character. Enemy plates show rank and level, with green for L4 Rootlings against a L6 Warden and gold for comparable targets. The elevation bands carry the player from the opening Cragram through Emberjaw to Harrow at L12. | The meaning of the enemy colours and yellow quest markers takes inference. The reviewers saw available quest markers, with consistent grey marks for over-levelled quests still unverified. A much stronger early enemy could be identified only after it closed. | [A early XP (index)](baseline/EVIDENCE.md#astra-portrait), [A encounter stats](baseline/receipts/astra-frames.ndjson), [Sol colour sample](baseline/captures/sol/samples/boosted-underglow-before.jpg), [Frozen spawn bands](baseline/EVIDENCE.md#frozen-source) |
| M3 | Hub | 8 | The village offers Maren's quests, Tam's board-wright, fan and supply vendors, Ora's errand and a contract board with multiple jobs. Hand-painted signs distinguish the stalls, and later the bell, crew and helm turn the learned hub into a working port the player can sail. | Activity concentrates in a few staffed stalls. Finding a specific worker above or below the deck can be harder via the dense minimap than from a physical ramp, while booth panels and poor sightlines make the connecting stretch hard to pick out. | [A market (index)](baseline/EVIDENCE.md#astra-portrait), [A departure choices (index)](baseline/EVIDENCE.md#astra-other), [A helm (index)](baseline/EVIDENCE.md#astra-other), [Sol board](baseline/captures/sol/portrait/213-screen.jpg), [Sol signage](baseline/captures/sol/portrait/027-screen.jpg) |
| M4 | Working quests, chat and commerce | 7 | Astra accepted, tracked and turned in quests and a contract, collected payment and bought and sold with visible balance changes. Sol tracked a bounty, delivered Tam's windglass, sold a horn and verified marks and stack changes on an assisted tonic purchase. Calls can be answered and pinned. | Answering the merchant adds a map destination while world guidance keeps pointing toward the main quest. The invitation can remain in history after a successful meeting, and Tam's initially empty shelves provide little guidance about when stock unlocks. | [A transaction (index)](baseline/EVIDENCE.md#astra-portrait), [A contract payment (index)](baseline/EVIDENCE.md#astra-other), [A post-visit Calls](baseline/captures/astra/follow-up/chatAfter.jpg), [Sol empty store](baseline/captures/sol/portrait/069-screen.jpg), [Sol reply pin](baseline/captures/sol/portrait/114-screen.jpg), [Sol purchase (index)](baseline/EVIDENCE.md#sol-other) |
| M5 | Loot and spending | 7 | An opening horn sold for three marks, a 14-mark charm gave an immediate critical bonus and a tonic helped finish the Goatfell fight. Astra spent 56 marks on a glaive that changed reach and appearance, and later shops offer board adjustments and skiff hire. | Early drops are mostly materials or objective progress, and Tam's stock gate delays the first obvious combat-funded upgrade. Astra's chime bell required L7 at L3 and the two-item balloon shop was out of reach on that visit. A long-term sink for surplus marks remains unproven in play. | [A early stock and trade (index)](baseline/EVIDENCE.md#astra-portrait), [A reward comparison](baseline/captures/astra/follow-up/bellCompare.jpg), [A glaive purchase (index)](baseline/EVIDENCE.md#astra-other), [A balloon stock](baseline/captures/astra/follow-up/wares.jpg), [Sol tonic in combat (index)](baseline/EVIDENCE.md#sol-portrait), [Frozen shop definitions](baseline/EVIDENCE.md#frozen-source) |
| M6 | Fight, earn and advance | 7 | The first fight pays XP and marks, and hunting and gathering supply Tam with the five slivers for a carryable road. Sol finished the first 15 minutes at L3 after Brisa reached Windfall. A later contract payout and visible weapon upgrade made another hunt worthwhile. | Most of the early payoff depends on fitting the heart and crediting the crossing. Astra visibly crossed the gap but was back at the start for a retry at minute 15, while both samples spent time recovering from hub route confusion. Later successes used guidance or staged approaches. | [A first level (index)](baseline/EVIDENCE.md#astra-portrait), [A fitted heart (index)](baseline/EVIDENCE.md#astra-portrait), [A retry](baseline/captures/astra/hand/255-screen.jpg), [A contract claim (index)](baseline/EVIDENCE.md#astra-other), [Sol Brisa payoff](baseline/captures/sol/portrait/271-screen.jpg) |
| M7 | Combat quality and fairness | 7 | Ram charges, later melee areas and gunner pressure ask for different movement, with red off-screen warnings and visible tells when the view is clear. Gust, staggers, ranged attacks and the Vane give different openings. The scheduler allows one committed attacker through L3 and two later. | Mixed packs, terrain, overlapping plates and bright hit effects can hide an already committed attacker. Tracking an off-screen shot and reading the scheduler limit are harder when attacks are already in flight. Astra's assisted Harrow fight also allowed close pursuit to win with no Vane use. | [A ram fight (index)](baseline/EVIDENCE.md#astra-portrait), [A Rootfall](baseline/captures/astra/follow-up/root1.jpg), [A assisted clear record](baseline/ASTRA.md), [Sol Pell fight](baseline/captures/sol/samples/boosted-heights-pell-result.jpg), [Frozen scheduler](baseline/EVIDENCE.md#frozen-source) |
| M8 | Movement and mounts | 7 | Running and double-jumping make the first bridges quick, and the switch into a vent, catch, boost or skiff bank makes changing height a choice. The board's faster branch mattered in the carrier race, with a separate rhythm to the basket and moving supports. | The board keeps coasting when the player releases movement and can overshoot into scenery or a lower tier. The map and distance arrow are weak steering aids for precision landings and narrow mouths below the player. The first luminous bridge can be mistaken for a foot route. | [A board-only bridge](baseline/captures/astra/hand/158-screen.jpg), [A race branch (index)](baseline/EVIDENCE.md#astra-other), [A skiff (index)](baseline/EVIDENCE.md#astra-other), [Sol vent (index)](baseline/EVIDENCE.md#sol-portrait), [Sol drop](baseline/captures/sol/portrait/140-screen.jpg) |
| M9 | Camera controls | 6 | Third-person orbit and follow work during travel. Drawing the bellows crossbow moves straight into first person on touch and desktop, then a second swap restores the melee view. Aim and fire work while following airborne targets. | With the desktop pointer locked, each lane observed ADS enter with right mouse press and leave on release. The required click-to-toggle behaviour is missing. | [A ranged view (index)](baseline/EVIDENCE.md#astra-other), [A mouse test](baseline/receipts/astra-trials.md), [Sol held ADS](baseline/captures/sol/samples/studio-desktop-rmb-held.jpg), [Sol released ADS](baseline/captures/sol/samples/studio-desktop-rmb-released.jpg), [Sol input readings](baseline/receipts/sol-samples.ndjson) |
| M10 | Audio coverage | 8 | Music selects among title, village, flight, dungeon, four altitude moods, combat, boss and victory. Combat holds for four seconds through lulls. Separate controls and hooks cover wind, board hum, dives, sails, tells, weapon families, loot, chimes and the Vane. | Distinct encounters share some high-priority combat music. Source and controls establish coverage, with instrumentation, impact, audible timing, clarity and mix still unmeasured. | [A audio settings](baseline/captures/astra/follow-up/pref.jpg), [Sol settings sample](baseline/captures/sol/portrait/245-screen.jpg), [Frozen music and effects bindings](baseline/EVIDENCE.md#frozen-source), [Frozen ambient beds](baseline/EVIDENCE.md#frozen-source), [Frozen chime music](baseline/EVIDENCE.md#frozen-source) |
| M11 | World systems and reasons to return | 6 | Astra completed a postgame mail voyage and found more departure choices. The carrier race, repeat merchant, named bounties and unfinished chimes and caches give distinct shorter goals. Fixed golden hour and the authored Crown storm establish place and tone. | The golden hour is permanent by design, with changing general weather unobserved outside authored moments. The early event pool surfaced the same merchant repeatedly, and most repeat outings are solo goals. | [A departure choices (index)](baseline/EVIDENCE.md#astra-other), [A completed mail (index)](baseline/EVIDENCE.md#astra-other), [Sol Fast Post (index)](baseline/EVIDENCE.md#sol-portrait), [Sol bounties](baseline/captures/sol/portrait/213-screen.jpg), [Frozen zone description](baseline/EVIDENCE.md#frozen-source) |
| M12 | Would the reviewers continue? | 8 | Both reviewers would play another zone here. Leaving a road for Brisa, freeing Zephra and returning to Oda make the campaign memorable, and Astra sailed the town again and finished a mail voyage after the ending. | The desire to continue comes chiefly from flight, people and the places that open up. Another market errand or pack fight is less inviting after the opaque views and recovery loops, and the reviewers' boss impressions come from assisted checkpoint play. | [A freed dragon (index)](baseline/EVIDENCE.md#astra-other), [A ending](baseline/captures/astra/follow-up/afterWin.jpg), [A mail (index)](baseline/EVIDENCE.md#astra-other), [Sol Crown clear](baseline/captures/sol/samples/studio-whole-crown-cleared.jpg), [Sol production continuation](baseline/receipts/sol-campaign.json) |

### A · Animation and detail

| ID | Criterion | Score | Strength | Weakness | Evidence |
|---|---|---:|---|---|---|
| A1 | Player model and gear | 8 | Goggles, scarf, brass shoulder pieces, coat trim and boots read from the rear and hold up in portrait. The fan and equipped glaive change the silhouette, the board carries the chosen colour, and the layered crossbow and pressure gauge are readable in its held pose. | Parts of the sleeves and bevels flatten in close-up, while legs and cape can intersect geometry. The Acorn Charm has little visible presence on the outfit, and the longest weapon intrudes into labels in the board preview. | [A portrait (index)](baseline/EVIDENCE.md#astra-other), [A equipped glaive](baseline/captures/astra/follow-up/worn.jpg), [A board preview (index)](baseline/EVIDENCE.md#astra-other), [Sol ranged model (index)](baseline/EVIDENCE.md#sol-other), [Sol gear view](baseline/captures/sol/portrait/049-screen.jpg) |
| A2 | Player motion | 7 | The stride lifts into an open-armed jump and settles into a run or idle. Dust, body lean and the moving scarf show direction changes, and the board balance, vent rise and dive each have a distinctive pose. | Feet and long steps can look detached on slopes, and tight turns against obstacles expose the blends or hide the character. Astra's stop beside Oda brought the bodies together. A sustained climbing cycle remained outside the samples. | [A run (index)](baseline/EVIDENCE.md#astra-other), [A stop (index)](baseline/EVIDENCE.md#astra-other), [A vent](baseline/captures/astra/hand/167-screen.jpg), [Sol slope (index)](baseline/EVIDENCE.md#sol-portrait), [Sol dive](baseline/captures/sol/portrait/140-screen.jpg) |
| A3 | Combat motion | 7 | A short fan strike opens on the follow-through, a glaive sweep turns the torso from a crouch, and a fan shove visibly lifts a ram. The pumped first-person shot, flying staggers, Grask's anchor exchange and the Vane interruption have distinct contact and recovery beats. | Fast repeated hits collapse into bright discs and dust, sometimes longer than the visible reaction. Some early deaths read as a smoke pop, and the pauses in a swing were easier to assess than the exact weight of hit-stop. | [A glaive (index)](baseline/EVIDENCE.md#astra-other), [A anchor exchange (index)](baseline/EVIDENCE.md#astra-other), [A impacts](baseline/captures/astra/follow-up/rootA3.jpg), [Sol shot (index)](baseline/EVIDENCE.md#sol-other), [Sol Vane stagger](baseline/captures/sol/samples/studio-final-gale-vane.jpg) |
| A4 | Enemy models | 8 | Horned rams, round Zephyrlings, sprouting roots, pink-winged bats, the hammer brute and uniformed captains have readable shapes. Zephra's long blue body fills the arena and the collars carry detail at weapon-view distance. | The small red raiders are close relatives visually, and rare variants change finish, size or trim more than the silhouette. Plates help separate a special quarry from its crew, while small ground enemies can disappear into the grass. | [A lesser enemies](baseline/captures/astra/follow-up/rootA0.jpg), [A rare (index)](baseline/EVIDENCE.md#astra-other), [A Zephra (index)](baseline/EVIDENCE.md#astra-other), [Sol Pell models](baseline/captures/sol/samples/boosted-heights-pell-result.jpg), [Sol collar detail (index)](baseline/EVIDENCE.md#sol-other) |
| A5 | Enemy motion | 7 | Butterhorn launches down a clear lane, boarders descend under red sails and Grask visibly pulls against the ring. Gunner poses, spinning fans and Zephra's circling communicate actions before their effects fire, with distinct chase, wind-up and stagger states. | Ordinary enemies lean on ground markings for readability, especially when a small flyer attacks from outside the frame. A body can pass through the near camera, and impact bloom can hide the reaction or death, including Harrow's last beat. | [A charge](baseline/captures/astra/follow-up/ram4.jpg), [A boarding (index)](baseline/EVIDENCE.md#astra-other), [A last blow (index)](baseline/EVIDENCE.md#astra-other), [Sol wind-up (index)](baseline/EVIDENCE.md#sol-other), [Sol early tell (index)](baseline/EVIDENCE.md#sol-portrait) |
| A6 | NPC models | 8 | Oda's coat, Maren's bell staff, Tam's glasses and apron, Suli's feathered headpiece and Bartleby's oversized goggles make quick introductions. Dialogue portraits make stitching, hair, freckles and carried props visible at close range. | Similar eye and face proportions and repeated upright close poses soften the distinction. Dither or narrow market corners cut into silhouettes, and Maren's staff crosses her face in one setup. | [A Suli (index)](baseline/EVIDENCE.md#astra-other), [A Bartleby](baseline/captures/astra/follow-up/bart.jpg), [A Maren close (index)](baseline/EVIDENCE.md#astra-other), [Sol Maren (index)](baseline/EVIDENCE.md#sol-portrait), [Sol Tam](baseline/captures/sol/portrait/062-screen.jpg) |
| A7 | NPC motion | 7 | Oda handles the kite and runs to the final line, Tam tends the bench with animated hands and Corwin points down the dock. Conversation views show eye, mouth and gesture changes and work when the carried props stay in frame. | Vendors repeatedly return to short idle loops and Suli showed little response to a boarding fight close by. At tight dialogue distances the Warden, a staff or another piece of gear can cross the speaker's face. | [A Oda's run (index)](baseline/EVIDENCE.md#astra-other), [A nearby boarding (index)](baseline/EVIDENCE.md#astra-other), [A Tam's bench](baseline/captures/astra/hand/116-screen.jpg), [Sol Corwin (index)](baseline/EVIDENCE.md#sol-portrait), [Sol conversation (index)](baseline/EVIDENCE.md#sol-portrait) |
| A8 | Mounts and creatures | 9 | Mossback's spotted back, huge fins and carried landscape retain their scale in motion, and the player can stand on the moving deck. The wood-and-brass board leans into motion, harp rays pace the rider and even the hatchling has a distinct shift in head and posture. | From below, Mossback can read as a ceiling, and once aboard the creature is easy to forget. Cliffs and trusses can cover the board. Long views lean on repeating fin, trail and balance cycles, with less variation in the rider's stance than in the craft. | [A Mossback (index)](baseline/EVIDENCE.md#astra-other), [A rays](baseline/captures/astra/follow-up/rays.jpg), [A hatchling (index)](baseline/EVIDENCE.md#astra-other), [Sol board motion (index)](baseline/EVIDENCE.md#sol-portrait), [Sol moving support (index)](baseline/EVIDENCE.md#sol-other) |

### U · UI and HUD

| ID | Criterion | Score | Strength | Weakness | Evidence |
|---|---|---:|---|---|---|
| U1 | Title | 9 | The bright wordmark, draggable kite and live town make the opening feel playable before the single gold Begin action. Continue shows the saved level and active story, and entry remains legible in the two sampled phone layouts. | A high kite drag crosses the premise copy, and the moving backdrop can compete with the small italic instruction. The shorter viewport has less space for secondary choices. | [A title drag](baseline/captures/astra/hand/004-screen.jpg), [A desktop Continue (index)](baseline/EVIDENCE.md#astra-other), [Sol portrait entry (index)](baseline/EVIDENCE.md#sol-portrait), [Sol landscape title (index)](baseline/EVIDENCE.md#sol-other) |
| U2 | Loading | 8 | The arrival card has its own layered sunset, taut kite, distant silhouettes, wordmark and short status line. Replacing the illustrated silhouettes with the live landscape introduces depth while preserving the same identity. | Gathering the Wind gives a sense of activity, with little indication of work remaining. The same illustration and kite loop provide few new details on a longer wait, and changing tips were unverified. | [A arrival](baseline/captures/astra/hand/001-title.jpg), [A live title (index)](baseline/EVIDENCE.md#astra-portrait), [Sol portrait loader](baseline/captures/sol/samples/loading-portrait.jpg), [Frozen arrival code](baseline/EVIDENCE.md#frozen-source) |
| U3 | HUD restraint | 5 | The crosshair and proximity prompts use the centre for actions, and combat trims some exploration text. Board speed and boost sit by the relevant vitals, chat can start as a badge and desktop quiet mode clears the view. | On an ordinary walk the full vitals, tonic and action controls, five menu shortcuts, minimap and quest tracker stay visible. The merchant adds a second tracker and a central announcement during movement. At Goatfell the countdown and discovery copy overlap. | [A opening HUD](baseline/captures/astra/hand/005-screen.jpg), [A overlap](baseline/captures/astra/hand/167-screen.jpg), [Sol happening HUD (index)](baseline/EVIDENCE.md#sol-portrait), [Sol quiet desktop](baseline/captures/sol/samples/desktop-quiet.jpg) |
| U4 | Phone layout and touch | ? | The emulated seven-button kit kept slots anchored through melee and aim. Attack, skill, dodge, jump, board, swap and use measured 82, 60, 54, 58, 50, 46 and 44 CSS px in portrait and 86, 62, 56, 58, 50, 46 and 44 in landscape. Sol saw the same primary sizes and 44 px minimum. | The largest button occupies about 21% of the 402 px landscape height. Prompts can cover the rider, the Goatfell event and discovery labels cross, and the portrait route summary partly covers the shrine travel action. Native safe areas, thumb reach and touch feel remain unmeasured. | [A portrait full kit](baseline/captures/astra/follow-up/portraitAll.jpg), [A overlapping labels](baseline/captures/astra/hand/167-screen.jpg), [Sol landscape idle](baseline/captures/sol/samples/landscape-idle.jpg), [Sol landscape aim (index)](baseline/EVIDENCE.md#sol-other), [Sol shrine overlap](baseline/captures/sol/portrait/132-screen.jpg), [Frozen HUD styles](baseline/EVIDENCE.md#frozen-source) |
| U5 | Desktop HUD | 7 | At 1440 × 900, keyboard input moves the bars to the bottom with bindings. The minimap and dedicated lock-on frame occupy opposite corners, shopping has a readable panel, and U hides or restores the interactive HUD. | Resizing from touch leaves virtual buttons until keyboard input, and the character label truncates even in the wide menu. Vitals and the large minimap persist outside fighting. Off-screen warnings can approach or fall behind the hotbar, and Calls and battle history need a separate panel. | [A desktop (index)](baseline/EVIDENCE.md#astra-other), [A quiet mode (index)](baseline/EVIDENCE.md#astra-other), [A history](baseline/captures/astra/follow-up/combatlog.jpg), [Sol desktop measurements (index)](baseline/EVIDENCE.md#sol-other), [Sol fight HUD (index)](baseline/EVIDENCE.md#sol-other) |
| U6 | Minimap | 6 | The rotating local chart makes nearby land, crossing lines, actors, hostiles and tracking legible at a fork. The scene's distance arrow can complement the round chart across an island. | Player, quest and NPC markers stack in Kitewick, with cyan crossing types of similar emphasis. The last meters to somewhere on or below the deck often require opening the full map. | [A fork (index)](baseline/EVIDENCE.md#astra-portrait), [A Kitewick (index)](baseline/EVIDENCE.md#astra-portrait), [Sol hub icons](baseline/captures/sol/portrait/027-screen.jpg), [Sol nearby routes (index)](baseline/EVIDENCE.md#sol-portrait) |
| U7 | Zone map and route planning | 7 | The painted single-zone map has layer tabs, moving docks, shrine status, appointment and tracking pins, and legs with start and end elevations. It helped both reviewers find the merchant and orient or travel out of the lower tier. | Similar crossing marks and the final steps onto a raised deck still require inference. In portrait, the drawer, controls and route card compete, and part of the shrine travel action is visually underneath the route card. | [A route map (index)](baseline/EVIDENCE.md#astra-other), [A market approach (index)](baseline/EVIDENCE.md#astra-portrait), [Sol appointment pin](baseline/captures/sol/portrait/114-screen.jpg), [Sol map and overlap](baseline/captures/sol/portrait/132-screen.jpg) |
| U8 | Character and inventory | 8 | Distinct renders, stack counts, equipped rows and stat comparisons make the speed-for-power trade readable before purchase or equip. The character and items can be turned and inspected, with foot, board and portrait views. | The blue bell sits in a tiny corner of its bag slot. The last narrow-pack filter label is clipped until scrolled, and the model and equipment crowd detailed stats below the first portrait screen. | [A item inspection](baseline/captures/astra/follow-up/inspect.jpg), [A portrait pack](baseline/captures/astra/follow-up/bagP.jpg), [A bell comparison](baseline/captures/astra/follow-up/bellCompare.jpg), [Sol gear](baseline/captures/sol/portrait/049-screen.jpg), [Sol filters (index)](baseline/EVIDENCE.md#sol-portrait) |
| U9 | Quest HUD and journal | 6 | Main, offered, active and completed entries present detailed objectives, progress, rewards and tracking options. The board task and bounty have distinct states in the journal. | The outer 1/2 chime step can conceal an inner 0/5 count, and a displayed 5/5 can mean the final step is active with both tasks still due. The automatic tracker can replace the specific task with an ambiguous gangway label or disappear during a fight, sending the player back to the journal. | [A nested chime count (index)](baseline/EVIDENCE.md#astra-portrait), [A road objectives](baseline/captures/astra/hand/241-screen.jpg), [A hunt tracking (index)](baseline/EVIDENCE.md#astra-other), [Sol fight tracker (index)](baseline/EVIDENCE.md#sol-portrait), [Sol gangway label](baseline/captures/sol/portrait/224-screen.jpg) |
| U10 | Chat and shop UI | 7 | A small Calls icon and unread badge lead to a distinct voice, deadline and three replies, while Journey and Battle history are separate. Talking, pinning, buying and selling show feedback, prices, balance and stock changes. | Going from a call to the meeting uses several views, and an already visited merchant can retain the offer. The two-item flying shop leaves a lot of blank space when its items are out of reach, and Tam's first Buy panel is empty until an unlock. | [A Calls after visit](baseline/captures/astra/follow-up/chatAfter.jpg), [A flying shop](baseline/captures/astra/follow-up/wares.jpg), [A battle history](baseline/captures/astra/follow-up/combatlog.jpg), [Sol empty Buy](baseline/captures/sol/portrait/069-screen.jpg), [Sol purchase (index)](baseline/EVIDENCE.md#sol-other) |
| U11 | Hints and player chrome | 6 | The title suggests a gesture, Oda and Tam teach through short exchanges and board practice, and Catch appears during a fall. Controls and Unstuck are available in the menu and ordinary production is free of Studio chrome. | Board, jump and dodge symbols take inference in the opening. Catch and road start rules arrive late, and Take the line can leave the player without a clear remount or reorientation cue or a reason for missing credit. | [A explanation from Oda (index)](baseline/EVIDENCE.md#astra-portrait), [A Catch (index)](baseline/EVIDENCE.md#astra-portrait), [A late road result](baseline/captures/astra/hand/241-screen.jpg), [A settings (index)](baseline/EVIDENCE.md#astra-other), [Sol pennant (index)](baseline/EVIDENCE.md#sol-portrait), [Sol missed approach](baseline/captures/sol/portrait/241-screen.jpg) |

### P · Polish and stability

| ID | Criterion | Score | Strength | Weakness | Evidence |
|---|---|---:|---|---|---|
| P1 | Finished assets | 8 | Walkable ground, stalls, fittings, equipment, map and stores use authored models and presentation. A full-screen weapon inspection shows split blade, gilding, bindings and a ribbon. The sampled routes were free of grey stand-ins, grid floors and placeholder labels. | Repeated rocks, plain stretched surfaces under some edges and broad simple mushroom caps read like a small building kit up close. A sharply folded slope cuts across the harp's careful craftwork. | [A weapon inspection](baseline/captures/astra/follow-up/inspect.jpg), [A harp slope (index)](baseline/EVIDENCE.md#astra-other), [Sol dressing (index)](baseline/EVIDENCE.md#sol-portrait), [Sol undersides](baseline/captures/sol/samples/boosted-underglow-before.jpg) |
| P2 | Consistency and placement | 7 | Brass, surface wear, textiles, painted signage and wind ribbons connect equipment, screens, stalls and the moving port. The helm view still looks like the same place where the player shopped. | Close geometry and dither draw attention to the renderer, and strong effects clutter the composition. A kite can pass across the avatar, gear can show through a speaker in a tight conversation and the bag bell sits off to one corner. | [A helm (index)](baseline/EVIDENCE.md#astra-other), [A tight dialogue (index)](baseline/EVIDENCE.md#astra-other), [A bag](baseline/captures/astra/follow-up/bagP.jpg), [Sol booth view (index)](baseline/EVIDENCE.md#sol-portrait), [Sol Crown effects (index)](baseline/EVIDENCE.md#sol-other) |
| P3 | Quality through an orbit | 6 | Astra's eight-angle quiet sweep at Goatfell retained a coherent horizon. The board exposes actual underside structure, and the back of the flying market reads as a built place from the homeward view. | One Goatfell angle hides most of the player behind a foreground boulder, and some Kitewick corners and crossing soffits fill the frame with a wall or timber. Looking away from the harp exposes abrupt changes of slope and detail. | [A quiet orbit (index)](baseline/EVIDENCE.md#astra-other), [A flying market (index)](baseline/EVIDENCE.md#astra-other), [A harp (index)](baseline/EVIDENCE.md#astra-other), [Sol near geometry](baseline/captures/sol/portrait/125-screen.jpg), [Sol market exterior (index)](baseline/EVIDENCE.md#sol-other) |
| P4 | Physics and collisions | 5 | Ordinary bridge, shop and rail contact generally reads correctly. The player can stand by the helm during a turn, ride the vent, fall through a board-only road on foot and pay the authored recovery cost. The fan displaces a ram and Grask's tether can catch the fixed ring. | The camera repeatedly enters opaque geometry at stalls, shrines and caps. Standing bodies intersect at Westgate, and near a bell conversation the player's gear can cross a face despite the fade. One campaign attempt grounded the Warden on a shelf below an intended crossing and recorded no successful direct climb on that attempt. | [A near contact (index)](baseline/EVIDENCE.md#astra-other), [A helm (index)](baseline/EVIDENCE.md#astra-other), [A tether (index)](baseline/EVIDENCE.md#astra-other), [Sol market collision](baseline/captures/sol/portrait/196-screen.jpg), [Sol lower shelf](baseline/captures/sol/campaign/017-last.jpg) |
| P5 | Stability | 6 | Both builds launched, native Continue recovered the quest, and falls and death offered authored recovery with a marks cost and a return to a shrine. The assisted continuation and Astra's later harness recorded no uncaught runtime errors. | The first road can fail silently on an otherwise complete-looking flight, including Astra's landscape retry. One native-save continuation repeatedly tried to climb back from under the glow bridge and stopped. An altered dry-side approach crossed it, leaving the original lower-shelf recovery open. | [A death](baseline/captures/astra/follow-up/mushDeath3.jpg), [A respawn (index)](baseline/EVIDENCE.md#astra-other), [A road trials](baseline/receipts/astra-trials.md), [Sol first continuation](baseline/receipts/sol-campaign.json), [Sol retry](baseline/receipts/sol-campaign-retry.json) |
| P6 | Frame rate on phone | ? | Headless landscape samples at a CSS viewport of 874 × 402 reported 60 fps. Astra recorded 352 calls, 2,459,270 triangles and 552 MB of JS heap at land, and 509 calls, 3,588,235 triangles and 540 MB on the road. Sol recorded 784 calls and 3,507,892 triangles near Westgate, and 367 calls and 2,150,203 triangles in the L6 fight at 1,311 × 603 render size. | Astra's portrait combat sample at 322 × 699 internal resolution reported 60 fps, 203 calls, 1,658,006 triangles and 3,500 MB JS heap after multiple navigations. A single reading cannot establish a leak. The reviewers sampled headless render counters, leaving real handset pacing, hitches, heat and memory behaviour open. | [A land, line3 and spin counters](baseline/receipts/astra-frames.ndjson), [A landscape road frame (index)](baseline/EVIDENCE.md#astra-other), [A portrait fight frame](baseline/captures/astra/follow-up/spin.jpg), [Sol landscape and L6 counters](baseline/receipts/sol-samples.ndjson), [Sol L6 fight frame (index)](baseline/EVIDENCE.md#sol-other) |
| P7 | Completion and recovery | 6 | Death and recovery worked, including a readout of the killer, marks cost and full-health shrine respawn. Both L12 checkpoint runs cleared Harrow and the three collars with steering and combat assistance. Sol's same-session fight took about 2:15 game time, then continued through Maren and Oda to “The winds return” and the final tally. Astra chose Keep exploring and completed a mail voyage. | The fresh opening reached L3 in Sol's lane. Its native-save continuation stopped at the chapter-five bridge, while the revised take crossed it and reached L5 before a Lantern Gallery fall and recovery timeout. The boss and ending evidence starts at L12, with broadside restored and staged travel afterward. Project QA records a journey using an earlier build and a retained native save across a build switch and two Continues. Fresh L1-to-ending completion at the assigned SHA remains open. | [A recovery (index)](baseline/EVIDENCE.md#astra-other), [A mail complete (index)](baseline/EVIDENCE.md#astra-other), [Sol continuation](baseline/receipts/sol-campaign.json), [Sol retry](baseline/receipts/sol-campaign-retry.json), [Sol boss clear](baseline/captures/sol/samples/studio-whole-crown-cleared.jpg), [Sol ending](baseline/captures/sol/samples/studio-whole-crown-ending.jpg), [Archived project QA, historical journey](baseline/EVIDENCE.md#frozen-source) |

## W9 · First 15 minutes

Both timings begin at Begin. Each lane used its touch log to subtract visible menus that pause the game from the 15-minute wall-clock window, yielding about **13:15 of estimated active play** in each lane. Between-input observation counts while the world is running. Loot, combat text, routine chat and repeated toasts are excluded. Astra grouped exchanges, crossings and fights as single interactions and counted sustained changes in motion or scale as set pieces. Sol also counted smaller traversal beats and individual meaningful actions. Rates below retain the original lane methods, so the set-piece counts describe different granularity. [A touch log](baseline/receipts/astra-opening.ndjson) · [A timing reconstruction](baseline/receipts/astra-w9.json) · [Sol touch log](baseline/receipts/sol-opening.ndjson) · [Sol event timings](baseline/receipts/sol-w9.md)

| Class | Rubric target | Astra count and active cadence | Sol count and mean gap | Sol median / longest gap |
|---|---|---|---|---|
| Notices | 20–40 s | 23 · 34.6 s per notice | 22 · 36.7 s | 28.1 s / 3:38 |
| Interactions | 1–2 min | 15 · 53.0 s per interaction | 21 · 38.1 s | 31.8 s / 2:25 |
| Set pieces | 5–15 min | 3 · 4:25 per set piece | 6 · 2:12 | 1:38 / 5:41 |

| Beat | Astra estimated active time | Sol estimated active time |
|---|---|---|
| Oda and the kite | 00:14 [A H007](baseline/captures/astra/hand/007-screen.jpg) | 00:13 [Sol portrait 007 (index)](baseline/EVIDENCE.md#sol-portrait) |
| First road ram | 01:17 fight [A H026 (index)](baseline/EVIDENCE.md#astra-portrait) | 00:53 victory [Sol portrait 018 (index)](baseline/EVIDENCE.md#sol-portrait) |
| First Kitewick arrival | 02:30 market landing after board catch [A H050 (index)](baseline/EVIDENCE.md#astra-portrait) | 01:15 flight above the roofline [Sol portrait 024 (index)](baseline/EVIDENCE.md#sol-portrait) |
| Merchant Balloon begins | 05:55 [A H130 (index)](baseline/EVIDENCE.md#astra-portrait) | 05:10 [Sol portrait 108 (index)](baseline/EVIDENCE.md#sol-portrait) |
| Board heart | 11:00 fit [A H219 (index)](baseline/EVIDENCE.md#astra-portrait) | 09:06 fit [Sol portrait 183 (index)](baseline/EVIDENCE.md#sol-portrait) |
| Kite Run to Windfall | 12:09 crossing in flight, with road and passenger credit still due [A H237](baseline/captures/astra/hand/237-screen.jpg) [A H241](baseline/captures/astra/hand/241-screen.jpg) | 11:21 missed launch, 12:17 successful run, and 12:55 at Brisa [Sol portrait 238](baseline/captures/sol/portrait/238-screen.jpg) [Sol portrait 260](baseline/captures/sol/portrait/260-screen.jpg) [Sol portrait 269 (index)](baseline/EVIDENCE.md#sol-portrait) |

Notices meet the target by both methods, with the longest lull coming during repeated route recovery in Sol's log. Astra's two early set pieces land within three active minutes, followed by almost ten minutes before the Kite Run. Both logs show the same rhythm issue in the middle even though one trip credited the late payoff.

## Five strengths

1. **Flight changes the world and the story.** The player gets a board, makes a route Brisa can use and eventually returns Oda's first lesson. [A last ride](baseline/captures/astra/follow-up/flight7.jpg) · [Sol Brisa](baseline/captures/sol/portrait/271-screen.jpg)
2. **Kitewick becomes a ship the player can sail.** The traders, stalls, bench and helm form a town worth learning twice. The homeward voyage and postgame mail run carry the idea beyond the reveal. [A home current](baseline/captures/astra/follow-up/homeWind2.jpg) · [A mail fulfilment (index)](baseline/EVIDENCE.md#astra-other) · [Sol moving town (index)](baseline/EVIDENCE.md#sol-other)
3. **The sky supports different activities.** Racing the freight carrier rewards reading a fork, the wind harp summons rays, and the basket, skiff and cache runs reward looking at the world from a different height. [A race branch (index)](baseline/EVIDENCE.md#astra-other) · [A rays](baseline/captures/astra/follow-up/rays.jpg) · [A skiff (index)](baseline/EVIDENCE.md#astra-other) · [Sol cache (index)](baseline/EVIDENCE.md#sol-other)
4. **The Crown asks for spacing, aim and timing.** Harrow's charge, the change to ranged collar shots and the Vane opening each ask for a different response. [Sol charge (index)](baseline/EVIDENCE.md#sol-other) · [Sol collar](baseline/captures/sol/samples/studio-whole-crown-middle-collar.jpg) · [Sol Vane](baseline/captures/sol/samples/studio-final-gale-vane.jpg)
5. **Visual details make the place worth looking at.** The title kite, staffed benches, bow fittings, layers of flying islands and painted chart keep a recognizable hand and give familiar spaces more to discover. [A title](baseline/captures/astra/hand/004-screen.jpg) · [A bench](baseline/captures/astra/hand/116-screen.jpg) · [A inspector](baseline/captures/astra/follow-up/inspect.jpg) · [Sol map](baseline/captures/sol/portrait/114-screen.jpg)

## Ten gaps ranked by effect on zone and MMO play

1. **Make the first road start and credit reliable.** Give visible confirmation that weaving has begun when Take the line sends a rider across, and offer a clear retry from a missed start. Astra crossed at roughly 20–21 m/s with zero draft progress in one landscape trial, while a repositioned immediate-mount trial credited both the road and passenger. The five-metre start check is a candidate explanation because the retries also differed in position and angle. [A road sequence and diagnostics](baseline/receipts/astra-trials.md) · [A start rule](baseline/EVIDENCE.md#frozen-source) · [Sol successful opening crossing](baseline/captures/sol/portrait/260-screen.jpg)
2. **Keep the rider and next foothold visible around Kitewick.** The stalls between Ora and Tam, the shrine arrival and the lower truss all led the ordinary portrait camera into an opaque view. [A stall occlusion](baseline/captures/astra/hand/108-screen.jpg) · [Sol shrine occlusion](baseline/captures/sol/portrait/133-screen.jpg) · [Sol truss and wall occlusion](baseline/captures/sol/portrait/196-screen.jpg)
3. **Guide to the correct level and approach of each mandatory crossing.** Show whether the current destination is on deck, below it or ashore, label the specific gangway endpoint, and retain a clear dry-side run-in before the Anchorhold marker hands over to the bridge. Add a reachable recovery route from the shelf below. [Sol ambiguous label (index)](baseline/EVIDENCE.md#sol-portrait) · [Sol shelf stop](baseline/receipts/sol-campaign.json) · [Sol aligned bridge retry](baseline/captures/sol/campaign-retry/003-mq05-1.jpg)
4. **Teach the first mount, brake and catch where they matter.** Give a safe recovery attempt at the Kite Run pennant, identify the board-only light bridge before the lip and signal the elite at the first route's far end. [A light bridge](baseline/captures/astra/hand/158-screen.jpg) · [A Red Jory proximity](baseline/receipts/astra-frames.ndjson) · [Sol launch fall](baseline/captures/sol/portrait/241-screen.jpg)
5. **Let an accepted happening guide a meeting.** Surface the live berth in world guidance, keep the pin and moving position in sync and mark the call fulfilled after credit. [A credited visit](baseline/captures/astra/follow-up/visitPaid.jpg) · [A stale invitation](baseline/captures/astra/follow-up/chatAfter.jpg) · [Sol merchant map](baseline/captures/sol/portrait/114-screen.jpg)
6. **Make recovery from dungeon falls finish the route.** Sol's native-save retry crossed Anchorhold and got into the Lantern Gallery, then ended in a recovery timeout after falling in combat. A usable re-entry from the recovery state would let a new player finish the chapter. [Sol retry record](baseline/receipts/sol-campaign-retry.json) · [Sol retry final frame](baseline/captures/sol/campaign-retry/017-last.jpg)
7. **Keep the main route legible during events and quiet travel.** A single transient slot would protect the Goatfell reveal, and the shrine travel action needs to stay above the competing route card. Let idle vitals and shortcuts recede while preserving the next useful instruction and the actual quest counts. [A overlapping text](baseline/captures/astra/hand/167-screen.jpg) · [A nested objective (index)](baseline/EVIDENCE.md#astra-portrait) · [Sol covered shrine action](baseline/captures/sol/portrait/132-screen.jpg)
8. **Show what the first combat payout buys.** Explain Tam's stock gate, make Ora's early reward usable sooner and give the timed shop a useful offer for riders who can reach it. [A level-gated bell](baseline/captures/astra/follow-up/bellCompare.jpg) · [A balloon stock](baseline/captures/astra/follow-up/wares.jpg) · [Sol empty Buy panel](baseline/captures/sol/portrait/069-screen.jpg)
9. **Preserve combat tells and weapon control.** Keep enemy wind-ups readable through close geometry and hit effects, make the final Vane opening worthwhile against pursuit, and apply the required desktop right-click aim toggle to reduce simultaneous holds. [A combat effects](baseline/captures/astra/follow-up/rootA3.jpg) · [Sol Vane tell](baseline/captures/sol/samples/studio-final-gale-telegraph.jpg) · [Sol mouse evidence](baseline/receipts/sol-samples.ndjson)
10. **Give the quieter routes more discoveries and reactions.** A clue to the next cache or chime would reward the backtrack, and visible responses to boarding or departures would make the existing vendors and crew feel more present. [A crew during boarding (index)](baseline/EVIDENCE.md#astra-other) · [Sol hidden cache approach](baseline/captures/sol/samples/boosted-hidden-cache-before.jpg) · [Sol opening discovery intervals](baseline/receipts/sol-w9.md)

## Fix first

No polish criterion scored 0–2. The broken or obstructed interactions observed in the lanes were as follows.

- Restore readable camera views at the market panels and workbenches, the Kitewick shrine arrival and the approach under the deck. [A stall](baseline/captures/astra/hand/108-screen.jpg) · [Sol shrine](baseline/captures/sol/portrait/133-screen.jpg)
- Verify Take the line with neutral, delayed and immediate mount input from prompt range, checking start, weave and passenger credit separately. Provide a quick retry after a silent miss. [A road trials](baseline/receipts/astra-trials.md) · [Sol missed launch](baseline/captures/sol/portrait/238-screen.jpg)
- Give mandatory crossings an explicit approach and recovery route. Reproduce both the Anchorhold shelf stop and the Lantern Gallery fall using the native save and ordinary touch. [Sol first stop](baseline/receipts/sol-campaign.json) · [Sol retry stop](baseline/receipts/sol-campaign-retry.json)
- Resolve the Goatfell event text overlap and keep the shrine travel button actionable across its full visible area in portrait. [A label overlap](baseline/captures/astra/hand/167-screen.jpg) · [Sol partial travel action](baseline/captures/sol/portrait/132-screen.jpg)
- Restore quest and call state at handoffs. Identify the gangway direction and elevation, preserve the current task, guide an accepted call to the berth and remove the stale offer after credit. [A completed visit](baseline/captures/astra/follow-up/chatAfter.jpg) · [Sol route label](baseline/captures/sol/portrait/224-screen.jpg) · [Sol meeting pin](baseline/captures/sol/portrait/114-screen.jpg)
- Implement the desktop aim toggle and verify its state through press, release, second click and weapon swap. [A mouse test](baseline/receipts/astra-trials.md) · [Sol mouse test](baseline/receipts/sol-samples.ndjson)

## Verdict

Sky Reach V2 reaches the polished indie bar in its best moments and makes a strong case for another zone. Board flight feels integral to the geography, Kitewick works as both market and ship, and Harrow's collars and Oda's last ride pay off the early lessons. Ordinary play falls short of that consistency when the hub hides the next step, guidance sends the player below a crossing or a completed-looking flight earns no road. The reviewers cleared Harrow and saw the ending with assistance. A continuous fresh run on the frozen build, native phone touch and sustained frame pacing remain open.

## Disagreements

No numerical split reached three points. The two unmeasured criteria are included because either draft being unknown triggers an evidence check under the brief.

| ID | Astra | GPT‑6.2 Sol | Merged | What settled it |
|---|---:|---:|---:|---|
| U4 | ? | ? | ? | The portrait full-kit and landscape captures support the measured slots and sizes. Astra's Goatfell frame and Sol's map frame confirm two different overlays collide in portrait. Under the rubric the handset score stays unknown pending actual safe-area and touch measurements. [A full-kit frame](baseline/captures/astra/follow-up/portraitAll.jpg) · [A event text](baseline/captures/astra/hand/167-screen.jpg) · [Sol landscape](baseline/captures/sol/samples/landscape-idle.jpg) · [Sol shrine layout](baseline/captures/sol/portrait/132-screen.jpg) |
| P6 | ? | ? | ? | Both logs put the 60 fps figures in headless samples at the cited render sizes. The readings demonstrate scene submission counts and browser-reported heap where recorded. The rubric calls for device frame pacing, so the score stays unknown. [A render and heap counters](baseline/receipts/astra-frames.ndjson) · [Sol render counters](baseline/receipts/sol-samples.ndjson) |

The largest numerical split was G4, Astra 5 and Sol 7. The merged 5 reflects both ordinary play streams repeatedly losing the entire view near the market or shrine for several inputs. The composed vistas still count as a strength in that row. [A market panel](baseline/captures/astra/hand/108-screen.jpg) · [Sol shrine](baseline/captures/sol/portrait/133-screen.jpg) · [Sol wall](baseline/captures/sol/portrait/196-screen.jpg)

## Launch

Both lanes extracted the frozen Git revision, linked the installed dependencies, then launched production and Studio previews. Astra used production port 5495 and Studio port 5505. Sol used production port 5496 and Studio port 5506. Both builds reached their entry screens. The merger also served the archived production and Studio assets over private loopback and stopped its smoke servers. Studio was used for assisted starts. [Astra launch record](baseline/ASTRA.md#run-and-evidence) · [Sol launch record](baseline/SOL.md)

From the repository checkout, extract the archived source into a disposable directory. These commands use the checkout’s installed dependencies, as the review lanes did.

```sh
review_revision=a13582bef3d1b1fea743fa0b0c0fd66a48464b59
review_repository=$(git rev-parse --show-toplevel)
review_checkout=$(mktemp -d)
git -C "$review_repository" archive "$review_revision" | tar -x -C "$review_checkout"
ln -s "$review_repository/node_modules" "$review_checkout/node_modules"
cd "$review_checkout"
```

Production, with Begin at the ordinary title.

```sh
node_modules/.bin/vite build
node_modules/.bin/vite preview --host 127.0.0.1 --port 5495 --strictPort
```

Studio, with checkpoint starts.

```sh
node_modules/.bin/vite build --mode studio --outDir dist-studio
node_modules/.bin/vite preview --host 127.0.0.1 --outDir dist-studio --port 5505 --strictPort --bypass-lock
```

```json
{
  "zone": "Sky Reach V2",
  "side": "cleanroom",
  "sha": "a13582bef3d1b1fea743fa0b0c0fd66a48464b59",
  "author": "merged",
  "scores": {
    "G1": 8,
    "G2": 8,
    "G3": 8,
    "G4": 5,
    "G5": 8,
    "G6": 8,
    "W1": 8,
    "W2": 8,
    "W3": 8,
    "W4": 8,
    "W5": 8,
    "W6": 7,
    "W7": 9,
    "W8": 7,
    "W9": 6,
    "W10": 5,
    "W11": 6,
    "W12": 9,
    "M1": 6,
    "M2": 6,
    "M3": 8,
    "M4": 7,
    "M5": 7,
    "M6": 7,
    "M7": 7,
    "M8": 7,
    "M9": 6,
    "M10": 8,
    "M11": 6,
    "M12": 8,
    "A1": 8,
    "A2": 7,
    "A3": 7,
    "A4": 8,
    "A5": 7,
    "A6": 8,
    "A7": 7,
    "A8": 9,
    "U1": 9,
    "U2": 8,
    "U3": 5,
    "U4": null,
    "U5": 7,
    "U6": 6,
    "U7": 7,
    "U8": 8,
    "U9": 6,
    "U10": 7,
    "U11": 6,
    "P1": 8,
    "P2": 7,
    "P3": 6,
    "P4": 5,
    "P5": 6,
    "P6": null,
    "P7": 6
  },
  "opus": {
    "G1": 9,
    "G2": 8,
    "G3": 8,
    "G4": 5,
    "G5": 7,
    "G6": 8,
    "W1": 8,
    "W2": 8,
    "W3": 8,
    "W4": 8,
    "W5": 8,
    "W6": 7,
    "W7": 9,
    "W8": 7,
    "W9": 7,
    "W10": 5,
    "W11": 6,
    "W12": 9,
    "M1": 6,
    "M2": 6,
    "M3": 8,
    "M4": 7,
    "M5": 7,
    "M6": 7,
    "M7": 7,
    "M8": 7,
    "M9": 6,
    "M10": 8,
    "M11": 7,
    "M12": 8,
    "A1": 8,
    "A2": 7,
    "A3": 7,
    "A4": 8,
    "A5": 7,
    "A6": 8,
    "A7": 7,
    "A8": 9,
    "U1": 9,
    "U2": 8,
    "U3": 5,
    "U4": null,
    "U5": 7,
    "U6": 6,
    "U7": 8,
    "U8": 8,
    "U9": 6,
    "U10": 7,
    "U11": 6,
    "P1": 9,
    "P2": 7,
    "P3": 6,
    "P4": 6,
    "P5": 7,
    "P6": null,
    "P7": 6
  },
  "codex": {
    "G1": 8,
    "G2": 8,
    "G3": 8,
    "G4": 7,
    "G5": 8,
    "G6": 8,
    "W1": 8,
    "W2": 8,
    "W3": 8,
    "W4": 8,
    "W5": 8,
    "W6": 7,
    "W7": 8,
    "W8": 7,
    "W9": 6,
    "W10": 5,
    "W11": 7,
    "W12": 8,
    "M1": 7,
    "M2": 7,
    "M3": 8,
    "M4": 8,
    "M5": 7,
    "M6": 7,
    "M7": 7,
    "M8": 7,
    "M9": 6,
    "M10": 8,
    "M11": 6,
    "M12": 7,
    "A1": 8,
    "A2": 7,
    "A3": 7,
    "A4": 8,
    "A5": 7,
    "A6": 8,
    "A7": 7,
    "A8": 8,
    "U1": 9,
    "U2": 8,
    "U3": 5,
    "U4": null,
    "U5": 8,
    "U6": 7,
    "U7": 7,
    "U8": 8,
    "U9": 6,
    "U10": 8,
    "U11": 6,
    "P1": 8,
    "P2": 7,
    "P3": 6,
    "P4": 5,
    "P5": 6,
    "P6": null,
    "P7": 6
  },
  "notes": {
    "G1": {
      "s": "The illustrated sunset, red kite and fine gold title establish the wind as a character before Begin. The live view carries the kite into a deep stack of islands with ochre light, violet cloud shadows, cyan roads and red sails.",
      "w": "Signage, ribbons and foreground structures crowd some dense scenes. Vegetation and occlusion dither show at close range, and a low stall angle can collapse the image into a flat field of orange or red.",
      "e": "[A loader](baseline/captures/astra/hand/001-title.jpg), [A Westgate](baseline/captures/astra/hand/005-screen.jpg), [A stall angle](baseline/captures/astra/hand/108-screen.jpg), [Sol opening (index)](baseline/EVIDENCE.md#sol-portrait), [Sol quiet desktop](baseline/captures/sol/samples/desktop-quiet.jpg)"
    },
    "G2": {
      "s": "A wax-sealed letter, Tam's drawings and wood shavings, board racks and stacked sailcloth give the market trades a purpose. Road pavers, painted bridge posts, cargo, vines and the launcher trim hold up at player or inspection height.",
      "w": "The small roofs, carts, rocks and grass clumps recur away from the main stalls. The broad caps, stems and undersides in the mushroom tier show simpler surfaces than the workstations.",
      "e": "[A market (index)](baseline/EVIDENCE.md#astra-portrait), [A bench](baseline/captures/astra/hand/116-screen.jpg), [A launcher (index)](baseline/EVIDENCE.md#astra-other), [Sol dressing (index)](baseline/EVIDENCE.md#sol-portrait), [Sol Underglow](baseline/captures/sol/samples/boosted-underglow-before.jpg)"
    },
    "G3": {
      "s": "Boardwalk rails and lantern posts cast clear shadows, and amber rim light catches cloth and grass under violet cloud. Point lights give the deck depth and the lilac haze separates suspended islands even in long downward views.",
      "w": "Low sun and dust lower the contrast of the player, gold text and pale trails. Some shaded interiors flatten to pink with weak contact shadows, and foliage against bright cloud shows dither.",
      "e": "[A Westgate](baseline/captures/astra/hand/005-screen.jpg), [A hold (index)](baseline/EVIDENCE.md#astra-other), [Sol boardwalk (index)](baseline/EVIDENCE.md#sol-portrait), [Sol fight](baseline/captures/sol/samples/boosted-heights-pell-result.jpg)"
    },
    "G4": {
      "s": "Westgate lines up the kite, lantern gate, bridge and village above the road. Goatfell's ring frames a distant windmill and the genuine homeward current exposes the depth beneath Kitewick.",
      "w": "Both lanes lost the whole portrait view across multiple inputs in ordinary travel. Drawers, hanging cloth, trusses, walls and a shrine can stay opaque long enough to hide the Warden and the next step, even where nearby objects fade.",
      "e": "[A west road](baseline/captures/astra/hand/005-screen.jpg), [A market obstruction](baseline/captures/astra/hand/108-screen.jpg), [A home current](baseline/captures/astra/follow-up/homeWind2.jpg), [Sol shrine obstruction](baseline/captures/sol/portrait/133-screen.jpg), [Sol gangway obstruction](baseline/captures/sol/portrait/196-screen.jpg)"
    },
    "G5": {
      "s": "Flowering road isles, broad Underglow mushrooms, the hold, Kite Camp's yellow scrub and palisade, the chained Crown and the market each have a recognizable silhouette. Going from the underside of the islands to tower level changes how the world reads.",
      "w": "Neighbouring road isles reuse green turf, yellow or pink foliage and the same sandstone bellies and cottages. Maps and captions help identify individual islands, while some parts of the Heights depend on a specific structure or prop.",
      "e": "[A Orchard (index)](baseline/EVIDENCE.md#astra-portrait), [A hold (index)](baseline/EVIDENCE.md#astra-other), [Sol Underglow](baseline/captures/sol/samples/boosted-underglow-before.jpg), [Sol Heights (index)](baseline/EVIDENCE.md#sol-other), [Sol Crown (index)](baseline/EVIDENCE.md#sol-other)"
    },
    "G6": {
      "s": "The cyan board wake, dust on turns, water ripples and reflections make speed visible in the same palette as the sky. Fan crescents, tether light, sparks and the Crown Vane's colour response distinguish the actions that create them.",
      "w": "Overlapping gusts cover much of a portrait frame. At full impact, light can occupy the same area as both bodies and hide the instant of weapon contact and the reaction.",
      "e": "[A board (index)](baseline/EVIDENCE.md#astra-portrait), [A lake (index)](baseline/EVIDENCE.md#astra-portrait), [A impact](baseline/captures/astra/follow-up/rootA3.jpg), [Sol Vane](baseline/captures/sol/samples/studio-final-gale-vane.jpg)"
    },
    "W1": {
      "s": "Oda's kite offers a conversation or a way forward, and the first ram gives a clear charge to read. A bridge, a recoverable fall and the first lift around Kitewick make the opening turn-in feel earned within minutes.",
      "w": "Oda's exit can leave the next target behind the player. The first board coast overshot the intended path in Astra's run, and Sol's marker briefly flashed Fisher's Cove before sending the player to find Maren among the stalls by the fountain.",
      "e": "[A Oda](baseline/captures/astra/hand/007-screen.jpg), [A fall (index)](baseline/EVIDENCE.md#astra-portrait), [A turn-in (index)](baseline/EVIDENCE.md#astra-portrait), [Sol first flight (index)](baseline/EVIDENCE.md#sol-portrait), [Sol fountain (index)](baseline/EVIDENCE.md#sol-portrait)"
    },
    "W2": {
      "s": "A small cloud-floor post, markets at different heights, a mobile town, the deck on a living beast, high nests, two dungeon settings and a summit arena give the footprint distinct purposes. Both lanes sampled fights across the L1–4 Road, L4–8 Underglow, L7–11 Heights and L12 Crown, and the assisted retry entered the Root Gallery below Anchorhold.",
      "w": "Some ledges function mainly as scenery and small road islands repeat meadow routes and familiar enemies. The livelier clusters rely on finding the correct vertical crossing, and both lanes covered portions of the dungeon paths.",
      "e": "[A beast deck (index)](baseline/EVIDENCE.md#astra-other), [A nest (index)](baseline/EVIDENCE.md#astra-other), [Sol Root Gallery](baseline/captures/sol/campaign-retry/006-t60-mq05-2.jpg), [Frozen spawn bands](baseline/EVIDENCE.md#frozen-source)"
    },
    "W3": {
      "s": "Tam's patch choice, five slivers, board fitting and a saved road that Brisa uses change what the player can do. Ora's chime collection pays off with her bell, the contracts point to other places, and Oda's final lesson brings the opening back into the story.",
      "w": "The journal tells the story more clearly than a route prompt that sends the rider under a gangway or leaves them to remount. A complete-looking first flight can leave the road unfinished, and Ora's five similar proximity pickups yield a reward gated four levels above Astra's character.",
      "e": "[A patch (index)](baseline/EVIDENCE.md#astra-portrait), [A road result](baseline/captures/astra/hand/241-screen.jpg), [A bell](baseline/captures/astra/follow-up/bellCompare.jpg), [A Oda (index)](baseline/EVIDENCE.md#astra-other), [Sol journal (index)](baseline/EVIDENCE.md#sol-portrait), [Sol passenger route (index)](baseline/EVIDENCE.md#sol-portrait)"
    },
    "W4": {
      "s": "Rams, hovering Zephyrlings, leaping Rootlings, the Keel Sentinel, diving raiders, gunners and a brute ask for different spacing. The lanes encountered Goldhorn, Butterhorn, a marked quarry and a rare Bloomling joining the Rootfall fight.",
      "w": "Several rare or elite models share silhouettes with their ordinary counterparts, and layers of plates at Goatfell and near Pell obscure threats. On Astra's first practice route, the level 6 Red Jory was already closing on the level 2 rider when rank and danger became apparent.",
      "e": "[A Rootfall](baseline/captures/astra/follow-up/rootA0.jpg), [A first-route encounter stats](baseline/receipts/astra-frames.ndjson), [Sol rare (index)](baseline/EVIDENCE.md#sol-portrait), [Sol Keel Sentinel](baseline/captures/sol/samples/boosted-underglow-before.jpg), [Sol Pell (index)](baseline/EVIDENCE.md#sol-other)"
    },
    "W5": {
      "s": "Butterhorn's charge and ledge, Pell's named fight and Grask's anchor catching the hauling ring give their arenas an identity. Harrow opens at close range, withdraws while the player shoots Zephra's three moving collars, then returns with a timed Vane opening.",
      "w": "Ordinary flight or shrine approaches can pull an elite, and Butterhorn can run into the regular rams. Astra cleared Harrow's last act by pursuing him without using the Vane, while Sol demonstrated its opening. Both fought Harrow from L12 checkpoints with assistance and left the release approach unverified.",
      "e": "[A Butterhorn (index)](baseline/EVIDENCE.md#astra-other), [A final exchange (index)](baseline/EVIDENCE.md#astra-other), [Sol anchor caught (index)](baseline/EVIDENCE.md#sol-other), [Sol collar](baseline/captures/sol/samples/studio-whole-crown-middle-collar.jpg), [Sol Vane](baseline/captures/sol/samples/studio-final-gale-vane.jpg)"
    },
    "W6": {
      "s": "The board supports named hunts and culls with tracking, and Astra collected the named hunt payout and saw refreshed offers. On Mossback the player can fight the boarding party or cut its tether. The moving dock-target practice, Rootvault shutter and worker, Grask's ring and the Crown Vane change the fight's task or timing.",
      "w": "Two of Astra's first three offers were kill counts. The hunt variants and ordinary crews can play as repeated fan swings, and only portions of the two dungeon chains were sampled from their entrances.",
      "e": "[A claim (index)](baseline/EVIDENCE.md#astra-other), [A severed tether (index)](baseline/EVIDENCE.md#astra-other), [Sol board (index)](baseline/EVIDENCE.md#sol-portrait), [Sol dock targets (index)](baseline/EVIDENCE.md#sol-native-save), [Sol shutter](baseline/captures/sol/campaign-retry/006-t60-mq05-2.jpg)"
    },
    "W7": {
      "s": "The title kite, rope crossings, vent, tiered descent and drawn road give the board something different to do at every height. Astra established the freight route and won its race by reading a shorter fork, played the harp to summon rays, reached the hatchling by basket and banked a skiff. Windfall's lake, platform and shrine make room for a quieter route.",
      "w": "The placard yielded no race interaction before the freight run. A missed fork or a poorly aligned first Kite Run can drop the rider a tier before the recovery cue is readable, and the successful retry required a deliberate mount and turn.",
      "e": "[A race branch (index)](baseline/EVIDENCE.md#astra-other), [A rays](baseline/captures/astra/follow-up/rays.jpg), [A hatchling (index)](baseline/EVIDENCE.md#astra-other), [A skiff (index)](baseline/EVIDENCE.md#astra-other), [Sol missed launch](baseline/captures/sol/portrait/241-screen.jpg), [Sol lake (index)](baseline/EVIDENCE.md#sol-portrait)"
    },
    "W8": {
      "s": "A descent below Kitewick revealed a navigable tier, shrine and rewards. Bounties hint at specific quarry, and Ora gives a reason to listen away from the path. The reviewers found hanging chimes, a tucked-away marks cache and a vista, and Astra collected the fifth chime milestone.",
      "w": "Recognizing a place across a gap comes more easily than finding the entry. The journal gives little help narrowing the chime search, and cache and chime completion used some diagnostic relocation. A vista can register even when a post cuts off the view.",
      "e": "[A chime lore (index)](baseline/EVIDENCE.md#astra-portrait), [A cache (index)](baseline/EVIDENCE.md#astra-other), [A vista (index)](baseline/EVIDENCE.md#astra-other), [Sol lower tier](baseline/captures/sol/portrait/129-screen.jpg), [Sol cache payout (index)](baseline/EVIDENCE.md#sol-other)"
    },
    "W9": {
      "s": "Both openings deliver new sights roughly every 35–37 active seconds. Oda, the first ram, the market arrival, the balloon and the vent lead into a distinct late flight, and Sol reached Brisa within the sample.",
      "w": "Clusters of discoveries bookend long stretches of circling the same stalls, recovering lower down and looking for the gangway. Sol logged a 3:38 gap between discoveries, and Astra ended at the pennant retry with the successful-looking flight still uncredited.",
      "e": "[A touch log](baseline/receipts/astra-opening.ndjson), [A timing reconstruction](baseline/receipts/astra-w9.json), [Sol touch log](baseline/receipts/sol-opening.ndjson), [Sol timing observations](baseline/receipts/sol-w9.md)"
    },
    "W10": {
      "s": "Physical signs, coloured posts, multi-leg altitude routing, shrine return and a clear fall recovery card give several ways to recover a trip. A deliberate board approach works on luminous bridges, and the gust under Mossback was straightforward.",
      "w": "“Gangway to Kitewick” can send a player already in town in either direction, and the tracker can switch from Tam to a distant ramp. A full pennant flight can fail to register, and the first native-save touch driver stalled below the Anchorhold bridge. A dry-side alignment retry crossed it.",
      "e": "[A handoff (index)](baseline/EVIDENCE.md#astra-portrait), [A deck route (index)](baseline/EVIDENCE.md#astra-portrait), [A stalled road and retry](baseline/receipts/astra-trials.md), [Sol gangway (index)](baseline/EVIDENCE.md#sol-portrait), [Sol lower-shelf stop](baseline/receipts/sol-campaign.json), [Sol successful bridge retry](baseline/captures/sol/campaign-retry/003-mq05-1.jpg)"
    },
    "W11": {
      "s": "The Merchant Balloon has a 3:00 countdown, a striped sail visible in the sky, a reply and a map pin. The timer persisted across screens and a missed call showed Ended before the merchant returned. Astra triggered a fresh staged visit that credited the conversation and opened the stall.",
      "w": "The active world arrow remained on the story objective after accepting the call. Astra saw the distance change from 51 m to 212 m during the approach, and the repeat visit offered the same small shop. The visible consequence of failure was the departure and loss of the buying window.",
      "e": "[A timer (index)](baseline/EVIDENCE.md#astra-portrait), [A accepted call (index)](baseline/EVIDENCE.md#astra-portrait), [A paid visit](baseline/captures/astra/follow-up/visitPaid.jpg), [Sol meeting pin](baseline/captures/sol/portrait/114-screen.jpg), [Sol second visit (index)](baseline/EVIDENCE.md#sol-portrait)"
    },
    "W12": {
      "s": "Flying under Mossback, laying a road for Brisa and landing at Windfall make height integral to the story. The same market the player learned to walk becomes a ship they can sail home, and the flight with Oda turns the opening lesson into something the player passes on.",
      "w": "Dropping into a lower tier or missing the road's start can make the first signature ride a route-finding exercise. The town's full transformation comes late, and on the final ride the Warden and kite are easier to follow than Oda before the crowded landing.",
      "e": "[A town flight](baseline/captures/astra/follow-up/homeWind2.jpg), [A final ride](baseline/captures/astra/follow-up/flight7.jpg), [Sol Mossback (index)](baseline/EVIDENCE.md#sol-portrait), [Sol Windfall ride](baseline/captures/sol/portrait/260-screen.jpg), [Sol Brisa](baseline/captures/sol/portrait/271-screen.jpg)"
    },
    "M1": {
      "s": "Brisa appears in Oda's opening conversation and later follows the player's line to Windfall. Riders are visible above the road, Tam and Corwin work at identifiable stations, the trader keeps to a schedule and boarders descend onto Mossback in play.",
      "w": "Several stalls stay empty and the staffed counters show short routines on repeat visits. Calls is correspondence with a small cast, with little ambient conversation, trade or evidence of adventurers independently pursuing goals.",
      "e": "[A boarding party (index)](baseline/EVIDENCE.md#astra-other), [A trader (index)](baseline/EVIDENCE.md#astra-portrait), [Sol riders (index)](baseline/EVIDENCE.md#sol-portrait), [Sol bench (index)](baseline/EVIDENCE.md#sol-portrait), [Sol passenger](baseline/captures/sol/portrait/271-screen.jpg)"
    },
    "M2": {
      "s": "Early kills award XP, and Maren's quest and chimes also advance the character. Enemy plates show rank and level, with green for L4 Rootlings against a L6 Warden and gold for comparable targets. The elevation bands carry the player from the opening Cragram through Emberjaw to Harrow at L12.",
      "w": "The meaning of the enemy colours and yellow quest markers takes inference. The reviewers saw available quest markers, with consistent grey marks for over-levelled quests still unverified. A much stronger early enemy could be identified only after it closed.",
      "e": "[A early XP (index)](baseline/EVIDENCE.md#astra-portrait), [A encounter stats](baseline/receipts/astra-frames.ndjson), [Sol colour sample](baseline/captures/sol/samples/boosted-underglow-before.jpg), [Frozen spawn bands](baseline/EVIDENCE.md#frozen-source)"
    },
    "M3": {
      "s": "The village offers Maren's quests, Tam's board-wright, fan and supply vendors, Ora's errand and a contract board with multiple jobs. Hand-painted signs distinguish the stalls, and later the bell, crew and helm turn the learned hub into a working port the player can sail.",
      "w": "Activity concentrates in a few staffed stalls. Finding a specific worker above or below the deck can be harder via the dense minimap than from a physical ramp, while booth panels and poor sightlines make the connecting stretch hard to pick out.",
      "e": "[A market (index)](baseline/EVIDENCE.md#astra-portrait), [A departure choices (index)](baseline/EVIDENCE.md#astra-other), [A helm (index)](baseline/EVIDENCE.md#astra-other), [Sol board](baseline/captures/sol/portrait/213-screen.jpg), [Sol signage](baseline/captures/sol/portrait/027-screen.jpg)"
    },
    "M4": {
      "s": "Astra accepted, tracked and turned in quests and a contract, collected payment and bought and sold with visible balance changes. Sol tracked a bounty, delivered Tam's windglass, sold a horn and verified marks and stack changes on an assisted tonic purchase. Calls can be answered and pinned.",
      "w": "Answering the merchant adds a map destination while world guidance keeps pointing toward the main quest. The invitation can remain in history after a successful meeting, and Tam's initially empty shelves provide little guidance about when stock unlocks.",
      "e": "[A transaction (index)](baseline/EVIDENCE.md#astra-portrait), [A contract payment (index)](baseline/EVIDENCE.md#astra-other), [A post-visit Calls](baseline/captures/astra/follow-up/chatAfter.jpg), [Sol empty store](baseline/captures/sol/portrait/069-screen.jpg), [Sol reply pin](baseline/captures/sol/portrait/114-screen.jpg), [Sol purchase (index)](baseline/EVIDENCE.md#sol-other)"
    },
    "M5": {
      "s": "An opening horn sold for three marks, a 14-mark charm gave an immediate critical bonus and a tonic helped finish the Goatfell fight. Astra spent 56 marks on a glaive that changed reach and appearance, and later shops offer board adjustments and skiff hire.",
      "w": "Early drops are mostly materials or objective progress, and Tam's stock gate delays the first obvious combat-funded upgrade. Astra's chime bell required L7 at L3 and the two-item balloon shop was out of reach on that visit. A long-term sink for surplus marks remains unproven in play.",
      "e": "[A early stock and trade (index)](baseline/EVIDENCE.md#astra-portrait), [A reward comparison](baseline/captures/astra/follow-up/bellCompare.jpg), [A glaive purchase (index)](baseline/EVIDENCE.md#astra-other), [A balloon stock](baseline/captures/astra/follow-up/wares.jpg), [Sol tonic in combat (index)](baseline/EVIDENCE.md#sol-portrait), [Frozen shop definitions](baseline/EVIDENCE.md#frozen-source)"
    },
    "M6": {
      "s": "The first fight pays XP and marks, and hunting and gathering supply Tam with the five slivers for a carryable road. Sol finished the first 15 minutes at L3 after Brisa reached Windfall. A later contract payout and visible weapon upgrade made another hunt worthwhile.",
      "w": "Most of the early payoff depends on fitting the heart and crediting the crossing. Astra visibly crossed the gap but was back at the start for a retry at minute 15, while both samples spent time recovering from hub route confusion. Later successes used guidance or staged approaches.",
      "e": "[A first level (index)](baseline/EVIDENCE.md#astra-portrait), [A fitted heart (index)](baseline/EVIDENCE.md#astra-portrait), [A retry](baseline/captures/astra/hand/255-screen.jpg), [A contract claim (index)](baseline/EVIDENCE.md#astra-other), [Sol Brisa payoff](baseline/captures/sol/portrait/271-screen.jpg)"
    },
    "M7": {
      "s": "Ram charges, later melee areas and gunner pressure ask for different movement, with red off-screen warnings and visible tells when the view is clear. Gust, staggers, ranged attacks and the Vane give different openings. The scheduler allows one committed attacker through L3 and two later.",
      "w": "Mixed packs, terrain, overlapping plates and bright hit effects can hide an already committed attacker. Tracking an off-screen shot and reading the scheduler limit are harder when attacks are already in flight. Astra's assisted Harrow fight also allowed close pursuit to win with no Vane use.",
      "e": "[A ram fight (index)](baseline/EVIDENCE.md#astra-portrait), [A Rootfall](baseline/captures/astra/follow-up/root1.jpg), [A assisted clear record](baseline/ASTRA.md), [Sol Pell fight](baseline/captures/sol/samples/boosted-heights-pell-result.jpg), [Frozen scheduler](baseline/EVIDENCE.md#frozen-source)"
    },
    "M8": {
      "s": "Running and double-jumping make the first bridges quick, and the switch into a vent, catch, boost or skiff bank makes changing height a choice. The board's faster branch mattered in the carrier race, with a separate rhythm to the basket and moving supports.",
      "w": "The board keeps coasting when the player releases movement and can overshoot into scenery or a lower tier. The map and distance arrow are weak steering aids for precision landings and narrow mouths below the player. The first luminous bridge can be mistaken for a foot route.",
      "e": "[A board-only bridge](baseline/captures/astra/hand/158-screen.jpg), [A race branch (index)](baseline/EVIDENCE.md#astra-other), [A skiff (index)](baseline/EVIDENCE.md#astra-other), [Sol vent (index)](baseline/EVIDENCE.md#sol-portrait), [Sol drop](baseline/captures/sol/portrait/140-screen.jpg)"
    },
    "M9": {
      "s": "Third-person orbit and follow work during travel. Drawing the bellows crossbow moves straight into first person on touch and desktop, then a second swap restores the melee view. Aim and fire work while following airborne targets.",
      "w": "With the desktop pointer locked, each lane observed ADS enter with right mouse press and leave on release. The required click-to-toggle behaviour is missing.",
      "e": "[A ranged view (index)](baseline/EVIDENCE.md#astra-other), [A mouse test](baseline/receipts/astra-trials.md), [Sol held ADS](baseline/captures/sol/samples/studio-desktop-rmb-held.jpg), [Sol released ADS](baseline/captures/sol/samples/studio-desktop-rmb-released.jpg), [Sol input readings](baseline/receipts/sol-samples.ndjson)"
    },
    "M10": {
      "s": "Music selects among title, village, flight, dungeon, four altitude moods, combat, boss and victory. Combat holds for four seconds through lulls. Separate controls and hooks cover wind, board hum, dives, sails, tells, weapon families, loot, chimes and the Vane.",
      "w": "Distinct encounters share some high-priority combat music. Source and controls establish coverage, with instrumentation, impact, audible timing, clarity and mix still unmeasured.",
      "e": "[A audio settings](baseline/captures/astra/follow-up/pref.jpg), [Sol settings sample](baseline/captures/sol/portrait/245-screen.jpg), [Frozen music and effects bindings](baseline/EVIDENCE.md#frozen-source), [Frozen ambient beds](baseline/EVIDENCE.md#frozen-source), [Frozen chime music](baseline/EVIDENCE.md#frozen-source)"
    },
    "M11": {
      "s": "Astra completed a postgame mail voyage and found more departure choices. The carrier race, repeat merchant, named bounties and unfinished chimes and caches give distinct shorter goals. Fixed golden hour and the authored Crown storm establish place and tone.",
      "w": "The golden hour is permanent by design, with changing general weather unobserved outside authored moments. The early event pool surfaced the same merchant repeatedly, and most repeat outings are solo goals.",
      "e": "[A departure choices (index)](baseline/EVIDENCE.md#astra-other), [A completed mail (index)](baseline/EVIDENCE.md#astra-other), [Sol Fast Post (index)](baseline/EVIDENCE.md#sol-portrait), [Sol bounties](baseline/captures/sol/portrait/213-screen.jpg), [Frozen zone description](baseline/EVIDENCE.md#frozen-source)"
    },
    "M12": {
      "s": "Both reviewers would play another zone here. Leaving a road for Brisa, freeing Zephra and returning to Oda make the campaign memorable, and Astra sailed the town again and finished a mail voyage after the ending.",
      "w": "The desire to continue comes chiefly from flight, people and the places that open up. Another market errand or pack fight is less inviting after the opaque views and recovery loops, and the reviewers' boss impressions come from assisted checkpoint play.",
      "e": "[A freed dragon (index)](baseline/EVIDENCE.md#astra-other), [A ending](baseline/captures/astra/follow-up/afterWin.jpg), [A mail (index)](baseline/EVIDENCE.md#astra-other), [Sol Crown clear](baseline/captures/sol/samples/studio-whole-crown-cleared.jpg), [Sol production continuation](baseline/receipts/sol-campaign.json)"
    },
    "A1": {
      "s": "Goggles, scarf, brass shoulder pieces, coat trim and boots read from the rear and hold up in portrait. The fan and equipped glaive change the silhouette, the board carries the chosen colour, and the layered crossbow and pressure gauge are readable in its held pose.",
      "w": "Parts of the sleeves and bevels flatten in close-up, while legs and cape can intersect geometry. The Acorn Charm has little visible presence on the outfit, and the longest weapon intrudes into labels in the board preview.",
      "e": "[A portrait (index)](baseline/EVIDENCE.md#astra-other), [A equipped glaive](baseline/captures/astra/follow-up/worn.jpg), [A board preview (index)](baseline/EVIDENCE.md#astra-other), [Sol ranged model (index)](baseline/EVIDENCE.md#sol-other), [Sol gear view](baseline/captures/sol/portrait/049-screen.jpg)"
    },
    "A2": {
      "s": "The stride lifts into an open-armed jump and settles into a run or idle. Dust, body lean and the moving scarf show direction changes, and the board balance, vent rise and dive each have a distinctive pose.",
      "w": "Feet and long steps can look detached on slopes, and tight turns against obstacles expose the blends or hide the character. Astra's stop beside Oda brought the bodies together. A sustained climbing cycle remained outside the samples.",
      "e": "[A run (index)](baseline/EVIDENCE.md#astra-other), [A stop (index)](baseline/EVIDENCE.md#astra-other), [A vent](baseline/captures/astra/hand/167-screen.jpg), [Sol slope (index)](baseline/EVIDENCE.md#sol-portrait), [Sol dive](baseline/captures/sol/portrait/140-screen.jpg)"
    },
    "A3": {
      "s": "A short fan strike opens on the follow-through, a glaive sweep turns the torso from a crouch, and a fan shove visibly lifts a ram. The pumped first-person shot, flying staggers, Grask's anchor exchange and the Vane interruption have distinct contact and recovery beats.",
      "w": "Fast repeated hits collapse into bright discs and dust, sometimes longer than the visible reaction. Some early deaths read as a smoke pop, and the pauses in a swing were easier to assess than the exact weight of hit-stop.",
      "e": "[A glaive (index)](baseline/EVIDENCE.md#astra-other), [A anchor exchange (index)](baseline/EVIDENCE.md#astra-other), [A impacts](baseline/captures/astra/follow-up/rootA3.jpg), [Sol shot (index)](baseline/EVIDENCE.md#sol-other), [Sol Vane stagger](baseline/captures/sol/samples/studio-final-gale-vane.jpg)"
    },
    "A4": {
      "s": "Horned rams, round Zephyrlings, sprouting roots, pink-winged bats, the hammer brute and uniformed captains have readable shapes. Zephra's long blue body fills the arena and the collars carry detail at weapon-view distance.",
      "w": "The small red raiders are close relatives visually, and rare variants change finish, size or trim more than the silhouette. Plates help separate a special quarry from its crew, while small ground enemies can disappear into the grass.",
      "e": "[A lesser enemies](baseline/captures/astra/follow-up/rootA0.jpg), [A rare (index)](baseline/EVIDENCE.md#astra-other), [A Zephra (index)](baseline/EVIDENCE.md#astra-other), [Sol Pell models](baseline/captures/sol/samples/boosted-heights-pell-result.jpg), [Sol collar detail (index)](baseline/EVIDENCE.md#sol-other)"
    },
    "A5": {
      "s": "Butterhorn launches down a clear lane, boarders descend under red sails and Grask visibly pulls against the ring. Gunner poses, spinning fans and Zephra's circling communicate actions before their effects fire, with distinct chase, wind-up and stagger states.",
      "w": "Ordinary enemies lean on ground markings for readability, especially when a small flyer attacks from outside the frame. A body can pass through the near camera, and impact bloom can hide the reaction or death, including Harrow's last beat.",
      "e": "[A charge](baseline/captures/astra/follow-up/ram4.jpg), [A boarding (index)](baseline/EVIDENCE.md#astra-other), [A last blow (index)](baseline/EVIDENCE.md#astra-other), [Sol wind-up (index)](baseline/EVIDENCE.md#sol-other), [Sol early tell (index)](baseline/EVIDENCE.md#sol-portrait)"
    },
    "A6": {
      "s": "Oda's coat, Maren's bell staff, Tam's glasses and apron, Suli's feathered headpiece and Bartleby's oversized goggles make quick introductions. Dialogue portraits make stitching, hair, freckles and carried props visible at close range.",
      "w": "Similar eye and face proportions and repeated upright close poses soften the distinction. Dither or narrow market corners cut into silhouettes, and Maren's staff crosses her face in one setup.",
      "e": "[A Suli (index)](baseline/EVIDENCE.md#astra-other), [A Bartleby](baseline/captures/astra/follow-up/bart.jpg), [A Maren close (index)](baseline/EVIDENCE.md#astra-other), [Sol Maren (index)](baseline/EVIDENCE.md#sol-portrait), [Sol Tam](baseline/captures/sol/portrait/062-screen.jpg)"
    },
    "A7": {
      "s": "Oda handles the kite and runs to the final line, Tam tends the bench with animated hands and Corwin points down the dock. Conversation views show eye, mouth and gesture changes and work when the carried props stay in frame.",
      "w": "Vendors repeatedly return to short idle loops and Suli showed little response to a boarding fight close by. At tight dialogue distances the Warden, a staff or another piece of gear can cross the speaker's face.",
      "e": "[A Oda's run (index)](baseline/EVIDENCE.md#astra-other), [A nearby boarding (index)](baseline/EVIDENCE.md#astra-other), [A Tam's bench](baseline/captures/astra/hand/116-screen.jpg), [Sol Corwin (index)](baseline/EVIDENCE.md#sol-portrait), [Sol conversation (index)](baseline/EVIDENCE.md#sol-portrait)"
    },
    "A8": {
      "s": "Mossback's spotted back, huge fins and carried landscape retain their scale in motion, and the player can stand on the moving deck. The wood-and-brass board leans into motion, harp rays pace the rider and even the hatchling has a distinct shift in head and posture.",
      "w": "From below, Mossback can read as a ceiling, and once aboard the creature is easy to forget. Cliffs and trusses can cover the board. Long views lean on repeating fin, trail and balance cycles, with less variation in the rider's stance than in the craft.",
      "e": "[A Mossback (index)](baseline/EVIDENCE.md#astra-other), [A rays](baseline/captures/astra/follow-up/rays.jpg), [A hatchling (index)](baseline/EVIDENCE.md#astra-other), [Sol board motion (index)](baseline/EVIDENCE.md#sol-portrait), [Sol moving support (index)](baseline/EVIDENCE.md#sol-other)"
    },
    "U1": {
      "s": "The bright wordmark, draggable kite and live town make the opening feel playable before the single gold Begin action. Continue shows the saved level and active story, and entry remains legible in the two sampled phone layouts.",
      "w": "A high kite drag crosses the premise copy, and the moving backdrop can compete with the small italic instruction. The shorter viewport has less space for secondary choices.",
      "e": "[A title drag](baseline/captures/astra/hand/004-screen.jpg), [A desktop Continue (index)](baseline/EVIDENCE.md#astra-other), [Sol portrait entry (index)](baseline/EVIDENCE.md#sol-portrait), [Sol landscape title (index)](baseline/EVIDENCE.md#sol-other)"
    },
    "U2": {
      "s": "The arrival card has its own layered sunset, taut kite, distant silhouettes, wordmark and short status line. Replacing the illustrated silhouettes with the live landscape introduces depth while preserving the same identity.",
      "w": "Gathering the Wind gives a sense of activity, with little indication of work remaining. The same illustration and kite loop provide few new details on a longer wait, and changing tips were unverified.",
      "e": "[A arrival](baseline/captures/astra/hand/001-title.jpg), [A live title (index)](baseline/EVIDENCE.md#astra-portrait), [Sol portrait loader](baseline/captures/sol/samples/loading-portrait.jpg), [Frozen arrival code](baseline/EVIDENCE.md#frozen-source)"
    },
    "U3": {
      "s": "The crosshair and proximity prompts use the centre for actions, and combat trims some exploration text. Board speed and boost sit by the relevant vitals, chat can start as a badge and desktop quiet mode clears the view.",
      "w": "On an ordinary walk the full vitals, tonic and action controls, five menu shortcuts, minimap and quest tracker stay visible. The merchant adds a second tracker and a central announcement during movement. At Goatfell the countdown and discovery copy overlap.",
      "e": "[A opening HUD](baseline/captures/astra/hand/005-screen.jpg), [A overlap](baseline/captures/astra/hand/167-screen.jpg), [Sol happening HUD (index)](baseline/EVIDENCE.md#sol-portrait), [Sol quiet desktop](baseline/captures/sol/samples/desktop-quiet.jpg)"
    },
    "U4": {
      "s": "The emulated seven-button kit kept slots anchored through melee and aim. Attack, skill, dodge, jump, board, swap and use measured 82, 60, 54, 58, 50, 46 and 44 CSS px in portrait and 86, 62, 56, 58, 50, 46 and 44 in landscape. Sol saw the same primary sizes and 44 px minimum.",
      "w": "The largest button occupies about 21% of the 402 px landscape height. Prompts can cover the rider, the Goatfell event and discovery labels cross, and the portrait route summary partly covers the shrine travel action. Native safe areas, thumb reach and touch feel remain unmeasured.",
      "e": "[A portrait full kit](baseline/captures/astra/follow-up/portraitAll.jpg), [A overlapping labels](baseline/captures/astra/hand/167-screen.jpg), [Sol landscape idle](baseline/captures/sol/samples/landscape-idle.jpg), [Sol landscape aim (index)](baseline/EVIDENCE.md#sol-other), [Sol shrine overlap](baseline/captures/sol/portrait/132-screen.jpg), [Frozen HUD styles](baseline/EVIDENCE.md#frozen-source)"
    },
    "U5": {
      "s": "At 1440 × 900, keyboard input moves the bars to the bottom with bindings. The minimap and dedicated lock-on frame occupy opposite corners, shopping has a readable panel, and U hides or restores the interactive HUD.",
      "w": "Resizing from touch leaves virtual buttons until keyboard input, and the character label truncates even in the wide menu. Vitals and the large minimap persist outside fighting. Off-screen warnings can approach or fall behind the hotbar, and Calls and battle history need a separate panel.",
      "e": "[A desktop (index)](baseline/EVIDENCE.md#astra-other), [A quiet mode (index)](baseline/EVIDENCE.md#astra-other), [A history](baseline/captures/astra/follow-up/combatlog.jpg), [Sol desktop measurements (index)](baseline/EVIDENCE.md#sol-other), [Sol fight HUD (index)](baseline/EVIDENCE.md#sol-other)"
    },
    "U6": {
      "s": "The rotating local chart makes nearby land, crossing lines, actors, hostiles and tracking legible at a fork. The scene's distance arrow can complement the round chart across an island.",
      "w": "Player, quest and NPC markers stack in Kitewick, with cyan crossing types of similar emphasis. The last meters to somewhere on or below the deck often require opening the full map.",
      "e": "[A fork (index)](baseline/EVIDENCE.md#astra-portrait), [A Kitewick (index)](baseline/EVIDENCE.md#astra-portrait), [Sol hub icons](baseline/captures/sol/portrait/027-screen.jpg), [Sol nearby routes (index)](baseline/EVIDENCE.md#sol-portrait)"
    },
    "U7": {
      "s": "The painted single-zone map has layer tabs, moving docks, shrine status, appointment and tracking pins, and legs with start and end elevations. It helped both reviewers find the merchant and orient or travel out of the lower tier.",
      "w": "Similar crossing marks and the final steps onto a raised deck still require inference. In portrait, the drawer, controls and route card compete, and part of the shrine travel action is visually underneath the route card.",
      "e": "[A route map (index)](baseline/EVIDENCE.md#astra-other), [A market approach (index)](baseline/EVIDENCE.md#astra-portrait), [Sol appointment pin](baseline/captures/sol/portrait/114-screen.jpg), [Sol map and overlap](baseline/captures/sol/portrait/132-screen.jpg)"
    },
    "U8": {
      "s": "Distinct renders, stack counts, equipped rows and stat comparisons make the speed-for-power trade readable before purchase or equip. The character and items can be turned and inspected, with foot, board and portrait views.",
      "w": "The blue bell sits in a tiny corner of its bag slot. The last narrow-pack filter label is clipped until scrolled, and the model and equipment crowd detailed stats below the first portrait screen.",
      "e": "[A item inspection](baseline/captures/astra/follow-up/inspect.jpg), [A portrait pack](baseline/captures/astra/follow-up/bagP.jpg), [A bell comparison](baseline/captures/astra/follow-up/bellCompare.jpg), [Sol gear](baseline/captures/sol/portrait/049-screen.jpg), [Sol filters (index)](baseline/EVIDENCE.md#sol-portrait)"
    },
    "U9": {
      "s": "Main, offered, active and completed entries present detailed objectives, progress, rewards and tracking options. The board task and bounty have distinct states in the journal.",
      "w": "The outer 1/2 chime step can conceal an inner 0/5 count, and a displayed 5/5 can mean the final step is active with both tasks still due. The automatic tracker can replace the specific task with an ambiguous gangway label or disappear during a fight, sending the player back to the journal.",
      "e": "[A nested chime count (index)](baseline/EVIDENCE.md#astra-portrait), [A road objectives](baseline/captures/astra/hand/241-screen.jpg), [A hunt tracking (index)](baseline/EVIDENCE.md#astra-other), [Sol fight tracker (index)](baseline/EVIDENCE.md#sol-portrait), [Sol gangway label](baseline/captures/sol/portrait/224-screen.jpg)"
    },
    "U10": {
      "s": "A small Calls icon and unread badge lead to a distinct voice, deadline and three replies, while Journey and Battle history are separate. Talking, pinning, buying and selling show feedback, prices, balance and stock changes.",
      "w": "Going from a call to the meeting uses several views, and an already visited merchant can retain the offer. The two-item flying shop leaves a lot of blank space when its items are out of reach, and Tam's first Buy panel is empty until an unlock.",
      "e": "[A Calls after visit](baseline/captures/astra/follow-up/chatAfter.jpg), [A flying shop](baseline/captures/astra/follow-up/wares.jpg), [A battle history](baseline/captures/astra/follow-up/combatlog.jpg), [Sol empty Buy](baseline/captures/sol/portrait/069-screen.jpg), [Sol purchase (index)](baseline/EVIDENCE.md#sol-other)"
    },
    "U11": {
      "s": "The title suggests a gesture, Oda and Tam teach through short exchanges and board practice, and Catch appears during a fall. Controls and Unstuck are available in the menu and ordinary production is free of Studio chrome.",
      "w": "Board, jump and dodge symbols take inference in the opening. Catch and road start rules arrive late, and Take the line can leave the player without a clear remount or reorientation cue or a reason for missing credit.",
      "e": "[A explanation from Oda (index)](baseline/EVIDENCE.md#astra-portrait), [A Catch (index)](baseline/EVIDENCE.md#astra-portrait), [A late road result](baseline/captures/astra/hand/241-screen.jpg), [A settings (index)](baseline/EVIDENCE.md#astra-other), [Sol pennant (index)](baseline/EVIDENCE.md#sol-portrait), [Sol missed approach](baseline/captures/sol/portrait/241-screen.jpg)"
    },
    "P1": {
      "s": "Walkable ground, stalls, fittings, equipment, map and stores use authored models and presentation. A full-screen weapon inspection shows split blade, gilding, bindings and a ribbon. The sampled routes were free of grey stand-ins, grid floors and placeholder labels.",
      "w": "Repeated rocks, plain stretched surfaces under some edges and broad simple mushroom caps read like a small building kit up close. A sharply folded slope cuts across the harp's careful craftwork.",
      "e": "[A weapon inspection](baseline/captures/astra/follow-up/inspect.jpg), [A harp slope (index)](baseline/EVIDENCE.md#astra-other), [Sol dressing (index)](baseline/EVIDENCE.md#sol-portrait), [Sol undersides](baseline/captures/sol/samples/boosted-underglow-before.jpg)"
    },
    "P2": {
      "s": "Brass, surface wear, textiles, painted signage and wind ribbons connect equipment, screens, stalls and the moving port. The helm view still looks like the same place where the player shopped.",
      "w": "Close geometry and dither draw attention to the renderer, and strong effects clutter the composition. A kite can pass across the avatar, gear can show through a speaker in a tight conversation and the bag bell sits off to one corner.",
      "e": "[A helm (index)](baseline/EVIDENCE.md#astra-other), [A tight dialogue (index)](baseline/EVIDENCE.md#astra-other), [A bag](baseline/captures/astra/follow-up/bagP.jpg), [Sol booth view (index)](baseline/EVIDENCE.md#sol-portrait), [Sol Crown effects (index)](baseline/EVIDENCE.md#sol-other)"
    },
    "P3": {
      "s": "Astra's eight-angle quiet sweep at Goatfell retained a coherent horizon. The board exposes actual underside structure, and the back of the flying market reads as a built place from the homeward view.",
      "w": "One Goatfell angle hides most of the player behind a foreground boulder, and some Kitewick corners and crossing soffits fill the frame with a wall or timber. Looking away from the harp exposes abrupt changes of slope and detail.",
      "e": "[A quiet orbit (index)](baseline/EVIDENCE.md#astra-other), [A flying market (index)](baseline/EVIDENCE.md#astra-other), [A harp (index)](baseline/EVIDENCE.md#astra-other), [Sol near geometry](baseline/captures/sol/portrait/125-screen.jpg), [Sol market exterior (index)](baseline/EVIDENCE.md#sol-other)"
    },
    "P4": {
      "s": "Ordinary bridge, shop and rail contact generally reads correctly. The player can stand by the helm during a turn, ride the vent, fall through a board-only road on foot and pay the authored recovery cost. The fan displaces a ram and Grask's tether can catch the fixed ring.",
      "w": "The camera repeatedly enters opaque geometry at stalls, shrines and caps. Standing bodies intersect at Westgate, and near a bell conversation the player's gear can cross a face despite the fade. One campaign attempt grounded the Warden on a shelf below an intended crossing and recorded no successful direct climb on that attempt.",
      "e": "[A near contact (index)](baseline/EVIDENCE.md#astra-other), [A helm (index)](baseline/EVIDENCE.md#astra-other), [A tether (index)](baseline/EVIDENCE.md#astra-other), [Sol market collision](baseline/captures/sol/portrait/196-screen.jpg), [Sol lower shelf](baseline/captures/sol/campaign/017-last.jpg)"
    },
    "P5": {
      "s": "Both builds launched, native Continue recovered the quest, and falls and death offered authored recovery with a marks cost and a return to a shrine. The assisted continuation and Astra's later harness recorded no uncaught runtime errors.",
      "w": "The first road can fail silently on an otherwise complete-looking flight, including Astra's landscape retry. One native-save continuation repeatedly tried to climb back from under the glow bridge and stopped. An altered dry-side approach crossed it, leaving the original lower-shelf recovery open.",
      "e": "[A death](baseline/captures/astra/follow-up/mushDeath3.jpg), [A respawn (index)](baseline/EVIDENCE.md#astra-other), [A road trials](baseline/receipts/astra-trials.md), [Sol first continuation](baseline/receipts/sol-campaign.json), [Sol retry](baseline/receipts/sol-campaign-retry.json)"
    },
    "P6": {
      "s": "Headless landscape samples at a CSS viewport of 874 × 402 reported 60 fps. Astra recorded 352 calls, 2,459,270 triangles and 552 MB of JS heap at land, and 509 calls, 3,588,235 triangles and 540 MB on the road. Sol recorded 784 calls and 3,507,892 triangles near Westgate, and 367 calls and 2,150,203 triangles in the L6 fight at 1,311 × 603 render size.",
      "w": "Astra's portrait combat sample at 322 × 699 internal resolution reported 60 fps, 203 calls, 1,658,006 triangles and 3,500 MB JS heap after multiple navigations. A single reading cannot establish a leak. The reviewers sampled headless render counters, leaving real handset pacing, hitches, heat and memory behaviour open.",
      "e": "[A land, line3 and spin counters](baseline/receipts/astra-frames.ndjson), [A landscape road frame (index)](baseline/EVIDENCE.md#astra-other), [A portrait fight frame](baseline/captures/astra/follow-up/spin.jpg), [Sol landscape and L6 counters](baseline/receipts/sol-samples.ndjson), [Sol L6 fight frame (index)](baseline/EVIDENCE.md#sol-other)"
    },
    "P7": {
      "s": "Death and recovery worked, including a readout of the killer, marks cost and full-health shrine respawn. Both L12 checkpoint runs cleared Harrow and the three collars with steering and combat assistance. Sol's same-session fight took about 2:15 game time, then continued through Maren and Oda to “The winds return” and the final tally. Astra chose Keep exploring and completed a mail voyage.",
      "w": "The fresh opening reached L3 in Sol's lane. Its native-save continuation stopped at the chapter-five bridge, while the revised take crossed it and reached L5 before a Lantern Gallery fall and recovery timeout. The boss and ending evidence starts at L12, with broadside restored and staged travel afterward. Project QA records a journey using an earlier build and a retained native save across a build switch and two Continues. Fresh L1-to-ending completion at the assigned SHA remains open.",
      "e": "[A recovery (index)](baseline/EVIDENCE.md#astra-other), [A mail complete (index)](baseline/EVIDENCE.md#astra-other), [Sol continuation](baseline/receipts/sol-campaign.json), [Sol retry](baseline/receipts/sol-campaign-retry.json), [Sol boss clear](baseline/captures/sol/samples/studio-whole-crown-cleared.jpg), [Sol ending](baseline/captures/sol/samples/studio-whole-crown-ending.jpg), [Archived project QA, historical journey](baseline/EVIDENCE.md#frozen-source)"
    }
  },
  "verdict": "Sky Reach V2 reaches the polished indie bar in its best moments and makes a strong case for another zone. Board flight feels integral to the geography, Kitewick works as both market and ship, and Harrow's collars and Oda's last ride pay off the early lessons. Ordinary play falls short of that consistency when the hub hides the next step, guidance sends the player below a crossing or a completed-looking flight earns no road. The reviewers cleared Harrow and saw the ending with assistance. A continuous fresh run on the frozen build, native phone touch and sustained frame pacing remain open.",
  "top_strengths": [
    "Flight changes the world and the story. The player gets a board, makes a route Brisa can use and eventually returns Oda's first lesson.",
    "Kitewick becomes a ship the player can sail. The traders, stalls, bench and helm form a town worth learning twice. The homeward voyage and postgame mail run carry the idea beyond the reveal.",
    "The sky supports different activities. Racing the freight carrier rewards reading a fork, the wind harp summons rays, and the basket, skiff and cache runs reward looking at the world from a different height.",
    "The Crown asks for spacing, aim and timing. Harrow's charge, the change to ranged collar shots and the Vane opening each ask for a different response.",
    "Visual details make the place worth looking at. The title kite, staffed benches, bow fittings, layers of flying islands and painted chart keep a recognizable hand and give familiar spaces more to discover."
  ],
  "top_gaps": [
    "Make the first road start and credit reliable. Give visible confirmation that weaving has begun when Take the line sends a rider across, and offer a clear retry from a missed start. Astra crossed at roughly 20–21 m/s with zero draft progress in one landscape trial, while a repositioned immediate-mount trial credited both the road and passenger. The five-metre start check is a candidate explanation because the retries also differed in position and angle.",
    "Keep the rider and next foothold visible around Kitewick. The stalls between Ora and Tam, the shrine arrival and the lower truss all led the ordinary portrait camera into an opaque view.",
    "Guide to the correct level and approach of each mandatory crossing. Show whether the current destination is on deck, below it or ashore, label the specific gangway endpoint, and retain a clear dry-side run-in before the Anchorhold marker hands over to the bridge. Add a reachable recovery route from the shelf below.",
    "Teach the first mount, brake and catch where they matter. Give a safe recovery attempt at the Kite Run pennant, identify the board-only light bridge before the lip and signal the elite at the first route's far end.",
    "Let an accepted happening guide a meeting. Surface the live berth in world guidance, keep the pin and moving position in sync and mark the call fulfilled after credit.",
    "Make recovery from dungeon falls finish the route. Sol's native-save retry crossed Anchorhold and got into the Lantern Gallery, then ended in a recovery timeout after falling in combat. A usable re-entry from the recovery state would let a new player finish the chapter.",
    "Keep the main route legible during events and quiet travel. A single transient slot would protect the Goatfell reveal, and the shrine travel action needs to stay above the competing route card. Let idle vitals and shortcuts recede while preserving the next useful instruction and the actual quest counts.",
    "Show what the first combat payout buys. Explain Tam's stock gate, make Ora's early reward usable sooner and give the timed shop a useful offer for riders who can reach it.",
    "Preserve combat tells and weapon control. Keep enemy wind-ups readable through close geometry and hit effects, make the final Vane opening worthwhile against pursuit, and apply the required desktop right-click aim toggle to reduce simultaneous holds.",
    "Give the quieter routes more discoveries and reactions. A clue to the next cache or chime would reward the backtrack, and visible responses to boarding or departures would make the existing vendors and crew feel more present."
  ],
  "fix_first": [
    "Restore readable camera views at the market panels and workbenches, the Kitewick shrine arrival and the approach under the deck.",
    "Verify Take the line with neutral, delayed and immediate mount input from prompt range, checking start, weave and passenger credit separately. Provide a quick retry after a silent miss.",
    "Give mandatory crossings an explicit approach and recovery route. Reproduce both the Anchorhold shelf stop and the Lantern Gallery fall using the native save and ordinary touch.",
    "Resolve the Goatfell event text overlap and keep the shrine travel button actionable across its full visible area in portrait.",
    "Restore quest and call state at handoffs. Identify the gangway direction and elevation, preserve the current task, guide an accepted call to the berth and remove the stale offer after credit.",
    "Implement the desktop aim toggle and verify its state through press, release, second click and weapon swap."
  ]
}
```

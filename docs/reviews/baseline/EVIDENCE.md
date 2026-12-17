# Frozen V2 evidence inventory

These receipts belong to `a13582bef3d1b1fea743fa0b0c0fd66a48464b59`. The merged baseline and both independent write-ups retain their recorded scores, findings and methods.

[Merged baseline](../V2-BASELINE.md) · [Astra review](ASTRA.md) · [GPT‑6.2 Sol review](SOL.md)

The archive retains 71 screenshot files byte for byte. The filtered receipts preserve event timing and results. In the structured logs, `sourceLine` identifies the corresponding line in the original recording. The capture manifest records the retained files and their SHA-256 checksums. [Capture manifest](captures.tsv)

A capture marked **Index only** identifies a frame cited in the historical reports. The original frame is outside this archive. An ID in a timing range refers to the corresponding frame or event in the opening receipt. The inventory retains the original labels so the evidence can be matched to the review lanes.

## Play receipts

| Receipt | Scope |
|---|---|
| [Astra opening](receipts/astra-opening.ndjson) | Relative timings, frame IDs, ordinary touch points and rendered HUD payload |
| [Astra W9](receipts/astra-w9.json) | Original event choices and eight deducted menu intervals, with elapsed and estimated active time |
| [Astra frame counters](receipts/astra-frames.ndjson) | In-game positions, levels, foe states, headless render counters and reported heap |
| [Astra road and input trials](receipts/astra-trials.md) | Live observations of draft progress, road credit and pointer-locked mouse press and release |
| [Sol opening](receipts/sol-opening.ndjson) | Relative timings, frame IDs, ordinary touch points and rendered HUD payload |
| [Sol W9](receipts/sol-w9.md) | Original event list and cadence calculations |
| [Sol follow-up samples](receipts/sol-samples.ndjson) | Browser-counter samples, input observations, assisted boss phases and ending results |
| [Sol native-save continuation](receipts/sol-campaign.json) · [timeline](receipts/sol-campaign-timeline.ndjson) | Chapter changes and final position during guided ordinary touch play |
| [Sol native-save retry](receipts/sol-campaign-retry.json) · [timeline](receipts/sol-retry-timeline.ndjson) | Chapter changes and final recovery state after the Anchorhold retry |

## Frozen source

Read a file at the assessed revision with `git show a13582bef3d1b1fea743fa0b0c0fd66a48464b59:src/world/windRoads.ts`, substituting a path from the table. Use `git ls-tree -r` for the audio directory. The linked Git object is the source of record.

| Repository-relative path | References in the archive |
|---|---|
| `ZONE-DESCRIPTION.md` | Frozen zone description · game/ZONE-DESCRIPTION.md |
| `docs/look/PLAYTEST.md` | Archived project QA, historical journey |
| `src/arrival.ts` | Frozen arrival code |
| `src/core/audio` | src/core/audio/ |
| `src/core/audio/beds.ts` | Frozen ambient beds · core/audio/beds.ts |
| `src/core/audio/music/chimes.ts` | Frozen chime music · core/audio/music/chimes.ts |
| `src/game/audioBindings.ts` | Frozen music and effects bindings · game/audioBindings.ts |
| `src/game/combat/sim.ts` | Frozen scheduler · game/combat/sim.ts#171 |
| `src/game/data/crew.ts` | game/data/crew.ts |
| `src/game/data/shops.ts` | Frozen shop definitions · game/data/shops.ts |
| `src/game/data/spawns.ts` | Frozen spawn bands · game/data/spawns.ts |
| `src/game/game.ts` | game/game.ts |
| `src/hud/hud.css` | Frozen HUD styles |
| `src/player/player.ts` | player/player.ts#1448 |
| `src/world/windRoads.ts` | A start rule · world/windRoads.ts |
| `tools/playtest/campaign-touch.mjs` | Independent review source citation |

## Capture index

## Astra portrait

Ordinary production portrait touch at 402 × 874 CSS px. The input receipt provides the original timing, including frames outside the first fifteen minutes.

| Original frame ID | Receipt | References |
|---|---|---|
| `H001` | [Screenshot](captures/astra/hand/001-title.jpg) | G1 · U2 · Astra G1 · Astra U2 · Astra draft · A arrival · A loader |
| `H002` | Index only | U2 · Astra U1 · Astra U2 · Astra U11 · A live title |
| `H004` | [Screenshot](captures/astra/hand/004-screen.jpg) | U1 · Astra U1 · Merged commentary · A title · A title drag |
| `H005` | [Screenshot](captures/astra/hand/005-screen.jpg) | G1 · G3 · G4 · U3 · Astra G1 · Astra G3 · Astra G4 · Astra M1 · Astra P7 · Astra U3 · Astra W1 · Astra U11 · Astra W12 · Astra draft · A Westgate · A opening HUD · A west road |
| `H006` | Index only | Astra U4 |
| `H007` | [Screenshot](captures/astra/hand/007-screen.jpg) | W1 · Astra A7 · Astra draft · Merged commentary · A H007 · A Oda |
| `H008` | Index only | U11 · Astra A6 · Astra W12 · A explanation from Oda |
| `H010` | Index only | Astra A7 · Astra M1 · Astra W1 · Astra U11 |
| `H017` | Index only | Astra P2 · Astra W1 |
| `H020` | Index only | Astra draft |
| `H024` | Index only | Astra A4 · Astra M2 · Astra W4 · Astra draft |
| `H026` | Index only | M7 · Astra A3 · Astra M7 · Astra U3 · Astra U4 · Astra W1 · Astra draft · Merged commentary · A H026 · A ram fight |
| `H027` | Index only | M2 · Astra A3 · Astra M2 · Astra M5 · Astra W4 · A early XP |
| `H029` | Index only | G6 · Astra G6 · Astra M8 · Astra W1 · Astra draft · A board |
| `H032` | Index only | W1 · U11 · Astra P3 · Astra W2 · Astra U11 · Astra draft · A Catch · A fall |
| `H033` | Index only | Astra draft |
| `H034` | Index only | Astra M8 · Astra U6 · Astra W1 |
| `H035` | Index only | Astra U7 |
| `H037` | Index only | Astra U7 |
| `H039` | Index only | Astra draft |
| `H043` | Index only | U6 · Astra G3 · Astra U6 · A fork |
| `H045` | Index only | G5 · Astra G5 · Astra U3 · Astra draft · A Orchard |
| `H049` | Index only | Astra G3 · Astra W1 · Astra draft |
| `H050` | Index only | Astra draft · Merged commentary · A H050 |
| `H052` | Index only | Astra G4 |
| `H054` | Index only | G2 · Astra G2 · Astra G4 · Astra P1 · Astra P4 · A market |
| `H056` | Index only | Astra M1 · Astra M2 |
| `H058` | Index only | Astra U6 |
| `H059` | Index only | Astra M1 · Astra M3 · Astra U6 · Astra draft |
| `H061` | Index only | Astra draft |
| `H062` | Index only | Astra A6 |
| `H063` | Index only | M3 · A market |
| `H067` | Index only | M6 · W1 · Astra M2 · Astra M6 · A first level · A turn-in |
| `H068` | Index only | Astra W1 |
| `H070` | Index only | Astra G4 |
| `H072` | Index only | Astra G2 · Astra draft |
| `H074` | Index only | Astra A6 · Astra A7 · Astra P2 |
| `H077` | Index only | W8 · Astra A7 · Astra W8 · Astra draft · A chime lore |
| `H079` | Index only | Astra W8 |
| `H080` | Index only | M5 · Astra M4 · Astra M5 · Astra U10 · Astra draft · A early stock and trade |
| `H082` | Index only | M4 · A transaction |
| `H085` | Index only | Astra M3 · Astra M5 · Astra U10 |
| `H086` | Index only | Astra M2 |
| `H091` | Index only | Astra draft |
| `H094` | Index only | Astra U9 |
| `H095` | Index only | U9 · Astra M4 · Astra U9 · Astra W8 · Merged commentary · A nested chime count · A nested objective |
| `H097` | Index only | Astra A1 · Astra U8 |
| `H099` | Index only | Astra A1 · Astra U8 |
| `H105` | Index only | Astra G4 · Astra M3 · Astra M12 · Astra draft |
| `H107` | Index only | Astra G1 · Astra P3 · Astra P4 · Astra W9 |
| `H108` | [Screenshot](captures/astra/hand/108-screen.jpg) | G1 · G4 · Astra draft · Merged commentary · A market obstruction · A market panel · A stall · A stall angle · A stall occlusion |
| `H110` | Index only | Astra P3 |
| `H114` | Index only | Astra G4 · Astra P4 · Astra draft |
| `H115` | Index only | Astra W9 · Astra M12 · Astra draft |
| `H116` | [Screenshot](captures/astra/hand/116-screen.jpg) | A7 · G2 · Astra A7 · Astra G2 · Astra P1 · Merged commentary · A Tam's bench · A bench |
| `H123` | Index only | W3 · Astra A1 · Astra A6 · Astra W3 · Astra draft · A patch |
| `H124` | Index only | Astra A1 |
| `H125` | Index only | Astra A7 |
| `H127` | Index only | Astra M3 · Astra W3 |
| `H130` | Index only | Astra M1 · Astra M11 · Astra W11 · Astra draft · Merged commentary · A H130 |
| `H131` | Index only | W11 · Astra U3 · Astra draft · A timer |
| `H133` | Index only | Astra U7 |
| `H134` | Index only | Astra U7 |
| `H140` | Index only | Astra M4 · Astra U10 · Astra draft |
| `H141` | Index only | W11 · Astra draft · A accepted call |
| `H142` | Index only | Astra U7 · Astra U10 |
| `H144` | Index only | Astra M4 |
| `H145` | Index only | Astra U6 |
| `H147` | Index only | M1 · Astra draft · A trader |
| `H153` | Index only | Astra M1 · Astra U7 · Astra W11 · Astra draft |
| `H156` | Index only | Astra draft |
| `H158` | [Screenshot](captures/astra/hand/158-screen.jpg) | M8 · Astra M8 · Astra P4 · Astra W10 · Astra draft · Merged commentary · A board-only bridge · A light bridge |
| `H160` | Index only | Astra P5 |
| `H161` | Index only | Astra P5 · Astra W10 · Astra draft |
| `H165` | Index only | Astra A2 · Astra draft |
| `H166` | Index only | Astra draft |
| `H167` | [Screenshot](captures/astra/hand/167-screen.jpg) | A2 · U3 · U4 · Astra A2 · Astra A8 · Astra M6 · Astra M8 · Astra P4 · Astra U3 · Astra U4 · Astra draft · Merged commentary · A event text · A label overlap · A overlap · A overlapping labels · A overlapping text · A vent |
| `H168` | Index only | Astra W4 · Astra draft |
| `H169` | Index only | Astra draft |
| `H174` | Index only | Astra G5 |
| `H175` | Index only | Astra draft |
| `H176` | Index only | Astra A8 · Astra G2 |
| `H183` | Index only | Astra M7 |
| `H191` | Index only | Astra draft |
| `H192` | Index only | Astra M6 |
| `H196` | Index only | U6 · Astra G4 · Astra M8 · Astra U6 · Astra U9 · Astra W9 · Astra W10 · Astra draft · A Kitewick |
| `H198` | Index only | U7 · Astra U7 · A market approach |
| `H201` | Index only | W10 · Astra M3 · Astra U6 · A handoff |
| `H205` | Index only | Astra draft |
| `H211` | Index only | Astra M1 · Astra M11 · Astra W11 |
| `H214` | Index only | W10 · Astra U9 · Astra W9 · Astra W10 · A deck route |
| `H218` | Index only | Astra M3 |
| `H219` | Index only | M6 · Astra M6 · Astra draft · Merged commentary · A H219 · A fitted heart |
| `H222` | Index only | Astra M6 |
| `H232` | Index only | Astra draft |
| `H234` | Index only | Astra U11 · Astra draft |
| `H235` | Index only | Astra M6 · Astra W10 |
| `H237` | [Screenshot](captures/astra/hand/237-screen.jpg) | Astra draft · Merged commentary · A H237 |
| `H238` | Index only | G6 · Astra G6 · Astra draft · A lake |
| `H239` | Index only | Astra U9 |
| `H241` | [Screenshot](captures/astra/hand/241-screen.jpg) | U9 · W3 · U11 · Astra U9 · Astra W3 · Astra U11 · Astra W10 · Merged commentary · A H241 · A late road result · A road objectives · A road result |
| `H244` | Index only | Astra A8 · Astra draft |
| `H255` | [Screenshot](captures/astra/hand/255-screen.jpg) | M6 · Astra M6 · Astra draft · A retry |

## Astra other

Later production continuation and assisted checkpoint samples. Astra’s play log describes the input and staging for each encounter or trial.

| Original frame ID | Receipt | References |
|---|---|---|
| `afterCrown` | Index only | Astra P7 |
| `afterWin` | [Screenshot](captures/astra/follow-up/afterWin.jpg) | M12 · Astra P7 · Astra M12 · A ending |
| `answer` | Index only | Astra W3 |
| `answer2` | Index only | Astra M4 · Astra W3 |
| `arrival` | Index only | Astra W6 |
| `ash4` | Index only | Astra W6 |
| `bagD` | Index only | Astra U8 |
| `bagP` | [Screenshot](captures/astra/follow-up/bagP.jpg) | P2 · U8 · Astra P2 · Astra U8 · A bag · A portrait pack |
| `bank` | Index only | M8 · W7 · Astra A8 · Astra M8 · Astra W7 · Merged commentary · A skiff |
| `bart` | [Screenshot](captures/astra/follow-up/bart.jpg) | A6 · Astra A6 · A Bartleby |
| `basket2` | Index only | Astra A2 · Astra M8 |
| `basket3` | Index only | Astra A8 |
| `basketTalk` | Index only | Astra W11 |
| `bellCompare` | [Screenshot](captures/astra/follow-up/bellCompare.jpg) | M5 · U8 · W3 · Astra M5 · Astra U8 · Astra W3 · Merged commentary · A bell · A bell comparison · A level-gated bell · A reward comparison |
| `bigMap` | Index only | Astra U5 · Astra U7 |
| `blade0` | Index only | Astra A3 · Astra M7 |
| `blade6` | Index only | A3 · Astra A1 · Astra M6 · A glaive |
| `boarder0` | Index only | Astra A5 · Astra M1 · Astra W6 |
| `boarder2` | Index only | A5 · A boarding |
| `boarder3` | Index only | M1 · Astra A7 · A boarding party |
| `boarder4` | Index only | A7 · Astra A4 · Merged commentary · A crew during boarding · A nearby boarding |
| `bought` | Index only | M5 · Astra M5 · A glaive purchase |
| `box2` | Index only | Astra W8 |
| `boxNear` | Index only | W8 · Astra W8 · A cache |
| `broadside` | Index only | Astra P7 |
| `burst` | Index only | Astra A3 · Astra G6 |
| `butter` | Index only | W5 · Astra A4 · Astra A5 · Astra W5 · A Butterhorn |
| `call` | Index only | Astra P1 |
| `calls` | Index only | Astra M3 · Astra W6 · Astra M11 |
| `chain0` | Index only | G3 · Astra G3 · A hold |
| `chain3` | Index only | Astra A3 · Astra A5 · Astra P4 · Astra W5 |
| `chain6` | Index only | A3 · P4 · A anchor exchange · A tether |
| `chatAfter` | [Screenshot](captures/astra/follow-up/chatAfter.jpg) | M4 · U10 · Astra M4 · Astra U5 · Astra U10 · Merged commentary · A Calls after visit · A completed visit · A post-visit Calls · A stale invitation |
| `chime1` | Index only | Astra W8 |
| `chime24` | Index only | Astra M2 · Astra W8 |
| `claim` | Index only | M4 · M6 · W6 · Astra M4 · Astra M6 · Astra W6 · A claim · A contract claim · A contract payment |
| `combatlog` | [Screenshot](captures/astra/follow-up/combatlog.jpg) | U5 · U10 · Astra U5 · Astra U10 · A battle history · A history |
| `cross` | Index only | Astra W7 |
| `depart2` | Index only | M3 · M11 · Astra M3 · Astra M11 · A departure choices |
| `desk` | Index only | Astra U5 |
| `desktop` | Index only | U5 · Astra G3 · Astra M9 · Astra U5 · Astra U6 · A desktop |
| `doneMail` | Index only | P7 · M11 · M12 · Astra P7 · Astra M11 · Astra M12 · Merged commentary · A completed mail · A mail · A mail complete · A mail fulfilment |
| `dragon0` | Index only | A4 · Astra A4 · A Zephra |
| `dragon11` | Index only | M12 · Astra W5 · Astra M12 · A freed dragon |
| `dragon4` | Index only | Astra G6 |
| `ember` | Index only | Astra M2 · Astra W5 |
| `farm` | Index only | Astra G2 · Astra G5 |
| `fastB1` | Index only | Astra P5 · Astra road trials |
| `fastB6` | Index only | Astra road trials |
| `fastB7` | [Screenshot](captures/astra/follow-up/fastB7.jpg) | Astra road trials · Immediate remount retry |
| `final11` | Index only | A5 · W5 · A final exchange · A last blow |
| `final9` | Index only | Astra A5 · Astra P7 · Astra W5 |
| `find` | Index only | Astra W8 |
| `fish` | Index only | Astra W2 · Astra M11 |
| `flight0` | Index only | Astra W12 |
| `flight2` | Index only | Astra G1 · Astra M12 |
| `flight7` | [Screenshot](captures/astra/follow-up/flight7.jpg) | W12 · Astra P7 · Astra M12 · Merged commentary · A final ride · A last ride |
| `full` | Index only | M9 · Astra A3 · Astra M9 · Astra U4 · A ranged view |
| `glaive` | Index only | Astra M5 |
| `grapple1` | Index only | Astra A4 · Astra P4 |
| `grask` | Index only | G5 · Astra G5 · Astra W2 · A hold |
| `hawk` | Index only | G2 · Astra G2 · A launcher |
| `hero` | Index only | A1 · Astra A1 · Astra M2 · Astra U8 · A portrait |
| `homeWind` | Index only | Astra W12 |
| `homeWind2` | [Screenshot](captures/astra/follow-up/homeWind2.jpg) | G4 · W12 · Astra G4 · Astra M3 · Astra W12 · Merged commentary · A home current · A town flight |
| `huntMap` | Index only | Astra U7 |
| `huntTrack` | Index only | U9 · Astra M4 · Astra U9 · A hunt tracking |
| `inspect` | [Screenshot](captures/astra/follow-up/inspect.jpg) | P1 · U8 · Astra G2 · Astra P1 · Astra U8 · Merged commentary · A inspector · A item inspection · A weapon inspection |
| `journey` | Index only | Astra U10 |
| `kite3` | Index only | Astra A3 |
| `kiteDone` | Index only | Astra A3 |
| `land` | Index only | Astra P6 · Astra U4 |
| `landAfter` | Index only | Astra P5 |
| `landSettings` | Index only | U11 · Astra U11 · A settings |
| `lane` | Index only | Astra W7 |
| `lane2` | Index only | Astra W7 |
| `lane3` | Index only | M8 · W7 · Astra M8 · Astra W7 · Astra M11 · Merged commentary · A race branch |
| `line1` | Index only | Astra P5 · Astra U11 · Astra W10 |
| `line10` | [Screenshot](captures/astra/follow-up/line10.jpg) | Astra M2 · Astra W4 · Astra W5 · Astra road trials · Red Jory in pursuit |
| `line3` | Index only | P6 · Astra P6 · Astra U3 · Astra road trials · A landscape road frame · Prompt area and staged continuation |
| `low` | Index only | Astra A4 · Astra G2 · Astra G5 · Astra P1 · Astra U4 |
| `maker` | Index only | Astra A6 · Astra M3 |
| `marenFace` | Index only | A6 · P2 · Astra A6 · Astra P2 · Astra P4 · A Maren close · A tight dialogue |
| `mid11` | Index only | Astra W5 |
| `mob` | Index only | Astra A4 |
| `moss` | Index only | A8 · W2 · Astra A8 · Astra W2 · A Mossback · A beast deck |
| `mousePressed` | Index only | Astra M9 · Astra desktop input · press |
| `mouseReleased` | Index only | Astra M9 · Astra desktop input · release |
| `mushDeath3` | [Screenshot](captures/astra/follow-up/mushDeath3.jpg) | P5 · Astra M7 · Astra P5 · Astra P7 · A death |
| `nest2` | Index only | W2 · Astra A8 · Astra W2 · Astra W7 · A nest |
| `nest3` | Index only | A8 · W7 · A hatchling |
| `oda1` | Index only | Astra W12 |
| `oda2` | Index only | W3 · Astra P7 · Astra W3 · Astra M12 · A Oda |
| `oda3` | Index only | A7 · Astra A7 · A Oda's run |
| `orbit0` | Index only | Astra P3 |
| `orbit5` | Index only | P3 · Astra P3 · A quiet orbit |
| `plank` | Index only | A1 · Astra A1 · Astra A8 · Astra P1 · Astra U8 · A board preview |
| `portraitAll` | [Screenshot](captures/astra/follow-up/portraitAll.jpg) | U4 · Astra U4 · A full-kit frame · A portrait full kit |
| `portraitNotice` | Index only | Astra W11 |
| `post` | Index only | Astra W7 |
| `postReady` | Index only | Astra M11 |
| `postRide` | Index only | Astra G3 · Astra M1 · Astra P2 |
| `posted` | Index only | Astra M11 |
| `pref` | [Screenshot](captures/astra/follow-up/pref.jpg) | M10 · Astra M10 · Astra U11 · A audio settings |
| `questPaid` | Index only | Astra M4 |
| `quiet2` | Index only | U5 · Astra U5 · A quiet mode |
| `race` | Index only | Astra W7 |
| `racePrep` | Index only | Astra W7 |
| `ram0` | Index only | Astra A5 |
| `ram4` | [Screenshot](captures/astra/follow-up/ram4.jpg) | A5 · Astra A5 · Astra W5 · A charge |
| `ranged` | Index only | Astra M9 |
| `rare` | Index only | A4 · Astra A4 · Astra M2 · Astra U5 · Astra W4 · A rare |
| `rays` | [Screenshot](captures/astra/follow-up/rays.jpg) | A8 · W7 · Astra A8 · Astra W7 · Merged commentary · A rays |
| `rep` | Index only | Astra P5 · Astra U1 |
| `respawn` | Index only | P5 · P7 · Astra P5 · Astra P7 · A recovery · A respawn |
| `roadDone` | [Screenshot](captures/astra/follow-up/roadDone.jpg) | Astra road trials · Road and passenger flags |
| `root1` | [Screenshot](captures/astra/follow-up/root1.jpg) | M7 · Astra M7 · Astra U3 · Astra U4 · Astra W4 · Astra M12 · A Rootfall |
| `root2` | Index only | Astra U4 |
| `rootA0` | [Screenshot](captures/astra/follow-up/rootA0.jpg) | A4 · W4 · Astra A3 · Astra A4 · Astra W4 · A Rootfall · A lesser enemies |
| `rootA3` | [Screenshot](captures/astra/follow-up/rootA3.jpg) | A3 · G6 · Astra G6 · Astra M7 · Merged commentary · A combat effects · A impact · A impacts |
| `run1` | Index only | Astra A2 · Astra M8 |
| `run10` | Index only | Astra A2 |
| `run13` | Index only | A2 · P4 · Astra A2 · Astra P4 · A near contact · A stop |
| `run15` | Index only | Astra A2 |
| `run5` | Index only | A2 · Astra A2 · A run |
| `run7` | Index only | Astra A2 |
| `sail0` | Index only | Astra A7 · Astra M1 · Astra P3 · Astra P4 |
| `sail2` | Index only | M3 · P2 · P4 · Astra M3 · Astra P2 · Astra W12 · A helm |
| `sail4` | Index only | P3 · A flying market |
| `search20` | Index only | Astra W8 |
| `severed` | Index only | W6 · Astra W6 · A severed tether |
| `shot` | Index only | Astra A3 · Astra M9 |
| `skiffSky` | Index only | Astra M8 |
| `spin` | [Screenshot](captures/astra/follow-up/spin.jpg) | P6 · Astra A3 · Astra M7 · Astra P6 · A portrait fight frame |
| `start` | Index only | Astra G5 · Astra M2 · Astra W2 |
| `strings` | Index only | P1 · P3 · Astra G5 · Astra P1 · Astra P3 · A harp · A harp slope |
| `strum` | Index only | Astra A8 · Astra G6 · Astra W7 |
| `suli` | Index only | A6 · Astra A6 · Astra A7 · A Suli |
| `titleDesk` | Index only | U1 · Astra P5 · Astra U1 · A desktop Continue |
| `toBow` | Index only | Astra M9 |
| `van1` | Index only | Astra A5 |
| `visitPaid` | [Screenshot](captures/astra/follow-up/visitPaid.jpg) | W11 · Astra U10 · Astra W11 · Merged commentary · A credited visit · A paid visit |
| `vista` | Index only | W8 · Astra W8 · A vista |
| `wares` | [Screenshot](captures/astra/follow-up/wares.jpg) | M5 · U10 · Astra M5 · Astra U10 · Astra W11 · Merged commentary · A balloon stock · A flying shop |
| `wideMap` | Index only | U7 · Astra U7 · Astra W10 · A route map |
| `worn` | [Screenshot](captures/astra/follow-up/worn.jpg) | A1 · Astra A1 · Astra M5 · Astra U8 · A equipped glaive |

## Sol portrait

Ordinary production portrait touch at 402 × 874 CSS px. Sol made the opening decisions from the rendered HUD.

| Original frame ID | Receipt | References |
|---|---|---|
| `002-screen.jpg` | Index only | G1 · U1 · Sol G1 · Sol U1 · Sol opening · Sol portrait entry |
| `004-screen.jpg` | Index only | Sol G1 · Sol W1 · Sol W9 · Sol U11 |
| `006-screen.jpg` | Index only | Sol W1 · Sol W9 |
| `007-screen.jpg` | Index only | Sol A7 · Sol W7 · Sol W9 · Sol draft · Merged commentary · Sol portrait 007 |
| `008-screen.jpg` | Index only | Sol A6 · Sol U11 |
| `010-screen.jpg` | Index only | Sol W9 |
| `013-screen.jpg` | Index only | Sol M9 · Sol P3 |
| `014-screen.jpg` | Index only | Sol U3 · Sol draft |
| `015-screen.jpg` | Index only | Sol W9 |
| `017-screen.jpg` | Index only | Sol A5 · Sol M7 · Sol draft |
| `018-screen.jpg` | Index only | Sol A3 · Sol M2 · Sol M5 · Sol M6 · Sol W1 · Sol W9 · Sol draft · Merged commentary · Sol portrait 018 |
| `021-screen.jpg` | Index only | M1 · Sol G4 · Sol M1 · Sol M8 · Sol P1 · Sol riders |
| `022-screen.jpg` | Index only | Sol W9 |
| `023-screen.jpg` | Index only | A8 · Sol A8 · Sol W9 · Sol board motion |
| `024-screen.jpg` | Index only | W1 · Sol U3 · Sol W1 · Sol W2 · Sol W9 · Sol draft · Merged commentary · Sol first flight · Sol portrait 024 |
| `027-screen.jpg` | [Screenshot](captures/sol/portrait/027-screen.jpg) | M3 · U6 · Sol M3 · Sol U6 · Sol W9 · Sol hub icons · Sol signage |
| `029-screen.jpg` | Index only | Sol G2 · Sol P2 |
| `032-screen.jpg` | Index only | Sol U6 |
| `037-screen.jpg` | Index only | G3 · Sol G3 · Sol boardwalk |
| `038-screen.jpg` | Index only | W1 · Sol M3 · Sol W1 · Sol W9 · Sol fountain |
| `040-screen.jpg` | Index only | A7 · Sol A7 · Sol W9 · Sol conversation |
| `044-screen.jpg` | Index only | A6 · Sol A6 · Sol Maren |
| `045-screen.jpg` | Index only | Sol M2 |
| `046-screen.jpg` | Index only | Sol U7 · Sol W9 |
| `047-screen.jpg` | Index only | Sol U7 |
| `048-screen.jpg` | Index only | Sol U9 |
| `049-screen.jpg` | [Screenshot](captures/sol/portrait/049-screen.jpg) | A1 · U8 · Sol A1 · Sol U8 · Sol gear · Sol gear view |
| `050-screen.jpg` | Index only | U8 · Sol U8 · Sol filters |
| `054-screen.jpg` | Index only | Sol A2 |
| `056-screen.jpg` | Index only | Sol M1 |
| `057-screen.jpg` | Index only | Sol W9 |
| `058-screen.jpg` | Index only | Sol M3 |
| `060-screen.jpg` | Index only | Sol A7 · Sol W9 |
| `062-screen.jpg` | [Screenshot](captures/sol/portrait/062-screen.jpg) | A6 · Sol A6 · Sol W3 · Sol draft · Sol Tam |
| `068-screen.jpg` | Index only | Sol W3 |
| `069-screen.jpg` | [Screenshot](captures/sol/portrait/069-screen.jpg) | M4 · U10 · Sol M4 · Sol M5 · Sol U10 · Sol draft · Merged commentary · Sol empty Buy · Sol empty Buy panel · Sol empty store |
| `071-screen.jpg` | Index only | Sol M5 · Sol U8 · Sol U10 |
| `072-screen.jpg` | Index only | Sol M4 · Sol M5 · Sol W9 · Sol draft |
| `075-screen.jpg` | Index only | G2 · M1 · P1 · Sol A7 · Sol G2 · Sol M1 · Sol P1 · Sol draft · Sol bench · Sol dressing |
| `080-screen.jpg` | Index only | P2 · Sol P2 · Sol W8 · Sol W9 · Sol booth view |
| `082-screen.jpg` | Index only | W12 · Sol A8 · Sol W9 · Sol W12 · Sol draft · Sol Mossback |
| `083-screen.jpg` | Index only | Sol G2 |
| `089-screen.jpg` | Index only | Sol W9 |
| `090-screen.jpg` | Index only | A2 · M8 · Sol A2 · Sol G4 · Sol M8 · Sol W7 · Sol W9 · Sol W12 · Sol draft · Sol slope · Sol vent |
| `091-screen.jpg` | Index only | Sol P2 |
| `095-screen.jpg` | Index only | Sol G3 |
| `096-screen.jpg` | Index only | Sol A1 |
| `098-screen.jpg` | Index only | U9 · Sol A4 · Sol U6 · Sol U9 · Sol W4 · Sol W9 · Sol fight tracker |
| `099-screen.jpg` | Index only | M5 · Sol M5 · Sol M6 · Sol W9 · Sol tonic in combat |
| `100-screen.jpg` | Index only | Sol A2 |
| `102-screen.jpg` | Index only | A5 · Sol A5 · Sol M7 · Sol early tell |
| `106-screen.jpg` | Index only | Sol M7 · Sol draft |
| `107-screen.jpg` | Index only | W4 · Sol A4 · Sol W4 · Sol W9 · Sol rare |
| `108-screen.jpg` | Index only | Sol W9 · Sol draft · Merged commentary · Sol portrait 108 |
| `110-screen.jpg` | Index only | U3 · Sol U3 · Sol W11 · Sol draft · Sol happening HUD |
| `112-screen.jpg` | Index only | Sol M1 · Sol U10 |
| `113-screen.jpg` | Index only | Sol M4 · Sol W9 · Sol W11 · Sol draft |
| `114-screen.jpg` | [Screenshot](captures/sol/portrait/114-screen.jpg) | M4 · U7 · W11 · Sol M4 · Sol U7 · Sol U10 · Sol W11 · Sol draft · Merged commentary · Sol appointment pin · Sol map · Sol meeting pin · Sol merchant map · Sol reply pin |
| `119-screen.jpg` | Index only | Sol A8 · Sol P3 · Sol W9 |
| `121-screen.jpg` | Index only | Sol G5 · Sol W2 · Sol W7 · Sol W9 |
| `123-screen.jpg` | Index only | Sol M8 |
| `125-screen.jpg` | [Screenshot](captures/sol/portrait/125-screen.jpg) | P3 · Sol G4 · Sol P3 · Sol P4 · Sol draft · Sol near geometry |
| `127-screen.jpg` | Index only | Sol G3 |
| `129-screen.jpg` | [Screenshot](captures/sol/portrait/129-screen.jpg) | W8 · Sol W8 · Sol W9 · Sol lower tier |
| `131-screen.jpg` | Index only | Sol U7 · Sol W8 · Sol W10 · Sol draft |
| `132-screen.jpg` | [Screenshot](captures/sol/portrait/132-screen.jpg) | U4 · U7 · Sol U4 · Sol U7 · Sol draft · Merged commentary · Sol covered shrine action · Sol map and overlap · Sol partial travel action · Sol shrine layout · Sol shrine overlap |
| `133-screen.jpg` | [Screenshot](captures/sol/portrait/133-screen.jpg) | G4 · Sol P4 · Sol W9 · Sol draft · Merged commentary · Sol shrine · Sol shrine obstruction · Sol shrine occlusion |
| `136-screen.jpg` | Index only | Sol W10 · Sol draft |
| `138-screen.jpg` | Index only | Sol W9 · Sol W11 |
| `140-screen.jpg` | [Screenshot](captures/sol/portrait/140-screen.jpg) | A2 · M8 · Sol A2 · Sol M8 · Sol W9 · Sol draft · Sol dive · Sol drop |
| `141-screen.jpg` | Index only | Sol P4 · Sol P5 · Sol W9 |
| `149-screen.jpg` | Index only | Sol draft |
| `151-screen.jpg` | Index only | A7 · Sol A6 · Sol A7 · Sol M1 · Sol Corwin |
| `153-screen.jpg` | Index only | Sol G4 · Sol draft |
| `155-screen.jpg` | Index only | Sol M3 |
| `164-screen.jpg` | Index only | Sol P3 · Sol draft |
| `165-screen.jpg` | Index only | U6 · Sol U6 · Sol M11 · Sol W11 · Sol nearby routes |
| `169-screen.jpg` | Index only | Sol A2 |
| `175-screen.jpg` | Index only | W10 · Sol W10 · Sol draft · Merged commentary · Sol ambiguous label · Sol gangway |
| `183-screen.jpg` | Index only | Sol M4 · Sol W9 · Sol draft · Merged commentary · Sol portrait 183 |
| `184-screen.jpg` | Index only | Sol M6 |
| `187-screen.jpg` | Index only | Sol W3 · Sol U11 |
| `190-screen.jpg` | Index only | W11 · Sol W11 · Sol second visit |
| `191-screen.jpg` | Index only | Sol W9 |
| `196-screen.jpg` | [Screenshot](captures/sol/portrait/196-screen.jpg) | G4 · P4 · Sol G4 · Sol P4 · Sol draft · Merged commentary · Sol gangway obstruction · Sol market collision · Sol truss and wall occlusion · Sol wall |
| `200-screen.jpg` | Index only | Sol M2 |
| `202-screen.jpg` | Index only | M11 · Sol W9 · Sol M11 · Sol draft · Sol Fast Post |
| `213-screen.jpg` | [Screenshot](captures/sol/portrait/213-screen.jpg) | M3 · M11 · Sol M3 · Sol W4 · Sol W6 · Sol W8 · Sol M11 · Sol draft · Sol board · Sol bounties |
| `214-screen.jpg` | Index only | Sol W9 |
| `215-screen.jpg` | Index only | W6 · Sol M4 · Sol W6 · Sol board |
| `221-screen.jpg` | Index only | W3 · Sol U9 · Sol W3 · Sol journal |
| `224-screen.jpg` | [Screenshot](captures/sol/portrait/224-screen.jpg) | U9 · Sol U9 · Sol W10 · Sol draft · Merged commentary · Sol gangway label · Sol route label |
| `231-screen.jpg` | Index only | Sol U9 · Sol M11 · Sol W11 |
| `234-screen.jpg` | Index only | Sol G1 |
| `237-screen.jpg` | Index only | U11 · Sol U3 · Sol W7 · Sol W9 · Sol U11 · Sol draft · Sol pennant |
| `238-screen.jpg` | [Screenshot](captures/sol/portrait/238-screen.jpg) | Sol W9 · Sol draft · Merged commentary · Sol missed launch · Sol portrait 238 |
| `241-screen.jpg` | [Screenshot](captures/sol/portrait/241-screen.jpg) | W7 · U11 · Sol W7 · Sol U11 · Sol W12 · Sol draft · Merged commentary · Sol launch fall · Sol missed approach · Sol missed launch |
| `245-screen.jpg` | [Screenshot](captures/sol/portrait/245-screen.jpg) | M10 · Sol M10 · Sol settings sample |
| `256-screen.jpg` | Index only | Sol draft |
| `260-screen.jpg` | [Screenshot](captures/sol/portrait/260-screen.jpg) | W12 · Sol G6 · Sol M6 · Sol M8 · Sol W7 · Sol W9 · Sol M12 · Sol W12 · Sol draft · Merged commentary · Sol Windfall ride · Sol portrait 260 · Sol successful opening crossing |
| `261-screen.jpg` | Index only | W7 · Sol G5 · Sol W2 · Sol W7 · Sol W9 · Sol lake |
| `262-screen.jpg` | Index only | W3 · Sol W3 · Sol passenger route |
| `263-screen.jpg` | Index only | Sol G6 · Sol M6 · Sol W12 |
| `268-screen.jpg` | Index only | Sol W9 |
| `269-screen.jpg` | Index only | Sol W9 · Sol draft · Merged commentary · Sol portrait 269 |
| `271-screen.jpg` | [Screenshot](captures/sol/portrait/271-screen.jpg) | M1 · M6 · W12 · Sol M1 · Sol M6 · Sol W12 · Sol draft · Merged commentary · Sol Brisa · Sol Brisa payoff · Sol passenger |
| `274-screen.jpg` | Index only | Sol P7 |

## Sol other

Landscape and desktop production checks, diagnostic relocations and assisted Studio starts. Filenames and the sample receipt carry the original sample markers.

| Original frame ID | Receipt | References |
|---|---|---|
| `boosted-butterhorn-opening` | Index only | Sol W4 · Sol W5 |
| `boosted-butterhorn-result` | Index only | U5 · Sol A3 · Sol A5 · Sol P4 · Sol U5 · Sol fight HUD |
| `boosted-epilogue-oda` | Index only | Sol draft |
| `boosted-glow-board-mid` | Index only | Sol P5 · Sol draft |
| `boosted-glow-destination` | [Screenshot](captures/sol/samples/boosted-glow-destination.jpg) | Sol P5 · Sol draft |
| `boosted-heights-pell-before` | Index only | A5 · G5 · W4 · Sol A5 · Sol G5 · Sol W2 · Sol W4 · Sol W5 · Sol Heights · Sol Pell · Sol wind-up |
| `boosted-heights-pell-result` | [Screenshot](captures/sol/samples/boosted-heights-pell-result.jpg) | A4 · G3 · M7 · Sol A4 · Sol G3 · Sol M7 · Sol U5 · Sol draft · Sol Pell fight · Sol Pell models · Sol fight |
| `boosted-hidden-cache-before` | [Screenshot](captures/sol/samples/boosted-hidden-cache-before.jpg) | Sol draft · Merged commentary · Sol hidden cache approach |
| `boosted-hidden-cache-reward` | Index only | W8 · Sol W8 · Merged commentary · Sol cache · Sol cache payout |
| `boosted-kitewick-flight-exterior` | Index only | P3 · Sol A8 · Sol P3 · Sol draft · Merged commentary · Sol market exterior · Sol moving town |
| `boosted-landscape-ranged` | Index only | A1 · U4 · Sol A1 · Sol M9 · Sol U4 · Sol landscape aim · Sol ranged model |
| `boosted-ora-chimes-offer` | Index only | Sol W8 |
| `boosted-shop-bought` | Index only | M4 · U10 · Sol M4 · Sol M5 · Sol U10 · Sol purchase |
| `boosted-shop-stock` | Index only | Sol P1 · Sol U5 · Sol draft |
| `boosted-underglow-before` | [Screenshot](captures/sol/samples/boosted-underglow-before.jpg) | G2 · G5 · M2 · P1 · W4 · Sol G2 · Sol G5 · Sol M2 · Sol P1 · Sol W2 · Sol W4 · Sol Keel Sentinel · Sol Underglow · Sol colour sample · Sol undersides |
| `boosted-underglow-result` | Index only | P6 · Sol U4 · Sol L6 fight frame |
| `desktop-idle` | Index only | U5 · Sol U5 · Sol desktop measurements |
| `desktop-quiet` | [Screenshot](captures/sol/samples/desktop-quiet.jpg) | G1 · U3 · Sol A1 · Sol G1 · Sol U3 · Sol U5 · Sol quiet desktop |
| `desktop-title-continue` | Index only | Sol U1 |
| `landscape-idle` | [Screenshot](captures/sol/samples/landscape-idle.jpg) | U4 · Sol U4 · Sol landscape · Sol landscape idle |
| `landscape-title` | Index only | U1 · Sol U1 · Sol landscape title |
| `loading-portrait` | [Screenshot](captures/sol/samples/loading-portrait.jpg) | U2 · Sol U2 · Sol portrait loader |
| `studio-assisted-final-gale-cleared` | Index only | Sol A5 |
| `studio-crown-stage1` | Index only | G5 · Sol G5 · Sol M2 · Sol Crown |
| `studio-death` | Index only | Sol P7 |
| `studio-desktop-rmb-held` | [Screenshot](captures/sol/samples/studio-desktop-rmb-held.jpg) | M9 · Sol M9 · Sol draft · Sol held ADS |
| `studio-desktop-rmb-released` | [Screenshot](captures/sol/samples/studio-desktop-rmb-released.jpg) | M9 · Sol M9 · Sol draft · Sol released ADS |
| `studio-final-gale-telegraph` | [Screenshot](captures/sol/samples/studio-final-gale-telegraph.jpg) | Sol M7 · Merged commentary · Sol Vane tell |
| `studio-final-gale-vane` | [Screenshot](captures/sol/samples/studio-final-gale-vane.jpg) | A3 · G6 · W5 · Sol A3 · Sol G6 · Sol W5 · Sol W6 · Sol draft · Merged commentary · Sol Vane · Sol Vane stagger |
| `studio-gull-anchor-caught` | Index only | W5 · Sol W5 · Sol anchor caught |
| `studio-gull-anchor-counter` | Index only | Sol W6 |
| `studio-harrow-after-idle` | Index only | P2 · Sol G6 · Sol P2 · Sol Crown effects |
| `studio-harrow-close` | Index only | Sol W5 · Sol draft · Merged commentary · Sol charge |
| `studio-locks-aim` | Index only | A4 · Sol A4 · Sol W5 · Sol M12 · Sol draft · Sol collar detail |
| `studio-locks-fired` | Index only | A3 · Sol A3 · Sol shot |
| `studio-mossback-riding` | Index only | A8 · Sol A8 · Sol moving support |
| `studio-respawn` | Index only | Sol P7 |
| `studio-whole-crown-cleared` | [Screenshot](captures/sol/samples/studio-whole-crown-cleared.jpg) | P7 · M12 · Sol P7 · Sol W5 · Sol M12 · Sol Crown clear · Sol boss clear |
| `studio-whole-crown-ending` | [Screenshot](captures/sol/samples/studio-whole-crown-ending.jpg) | P7 · Sol P7 · Sol ending |
| `studio-whole-crown-middle-collar` | [Screenshot](captures/sol/samples/studio-whole-crown-middle-collar.jpg) | W5 · Sol W5 · Merged commentary · Sol collar |

## Sol native save

Ordinary touch through a read-only guided continuation of the native save on the production build.

| Original frame ID | Receipt | References |
|---|---|---|
| `008-mq04-3` | Index only | W6 · Sol W6 · Sol dock targets |
| `010-mq04-4` | Index only | Sol W6 |
| `017-last` | [Screenshot](captures/sol/campaign/017-last.jpg) | P4 · Sol P4 · Sol U9 · Sol W10 · Sol lower shelf |

## Sol native retry

A separate guided continuation of the native save on production, including the Anchorhold crossing and the Lantern Gallery attempt.

| Original frame ID | Receipt | References |
|---|---|---|
| `003-mq05-1` | [Screenshot](captures/sol/campaign-retry/003-mq05-1.jpg) | W10 · Sol P5 · Sol W10 · Merged commentary · Sol aligned bridge retry · Sol successful bridge retry |
| `006-t60-mq05-2` | [Screenshot](captures/sol/campaign-retry/006-t60-mq05-2.jpg) | W2 · W6 · Sol W2 · Sol W6 · Sol Root Gallery · Sol shutter |
| `017-last` | [Screenshot](captures/sol/campaign-retry/017-last.jpg) | Merged commentary · Sol retry final frame |

## Provenance

The independent write-ups preserve their original author tags and scored text. The score board’s merged payload retains its historical `opus` and `codex` fields. Launch locations, receipt paths and evidence labels were made portable.

The input artifacts were hashed before editing references.

| Input | SHA-256 |
|---|---|
| Astra independent review | `9d9dab255893aa8a329e86360fe1f86d9970c8b0d1a8b5dd710d71d8edf0e952` |
| Sol independent review | `c4cb5b6844e4ea2369b43c73fb1e0477a81e0dab75db5e5da80626d18200f1a0` |
| Merged review | `79e10f3ca481836e967d61fce61201527438feb86d9668d9b73a2046f0002740` |

The archive carries no device frame-pacing or handset touch data. Practical handset measurements for U4 and P6, direct listening for M10 sound quality and a human verdict remain open. The continuous fresh campaign through the ending is also unverified at this revision.

Astra built the assigned archive and left origin parity unmeasured. Sol recorded the relationship to the local origin reference before archiving. The merged source credits both lanes and has no separate named merger field.

# Sky Reach V2 · The two first flights

**7.24/10 for the frozen review build** · 54 measured criteria · two unknown · 17 December 2026

Sky Reach is a fun solo MMO zone when flight gives a relationship a consequence. The delivery run and Oda’s return are the clearest reasons to keep playing. It reaches the polished indie bar for art, identity and the town. A misplaced takeoff or a bad approach to the wharf can still consume minutes that should belong to adventure. One lane saw the ending in pieces, so confidence in the whole journey is lower than confidence in these moments. A nine remains unearned.

Astra reached level 3 and made a courier handoff. Sol reached level 2 and bought a fitting. In [Round 1](../REVIEW-R1.md) both reviewers had been stuck at two slivers. The biggest remaining gap here is what happens **after a plausible mistake**. Each first flight slipped under the road and each rider ended up beneath the market stairs.

[First review](V2-BASELINE.md) · [Astra’s complete draft](candidate/ward/REVIEW.md) · [Sol’s complete draft](candidate/lee/REVIEW.md) · [Frame index](candidate/EVIDENCE.md) · [Frozen rubric](https://github.com/project-wildshard/shard-showcase/blob/main/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md)

## Conditions

The two lanes played separate fresh profiles from the same unchanging production archive `9c70aa4b13f19aa49687f9bb3c8f3175aef1110d` at loopback port 5693. Local main was 576 commits ahead of its origin reference. The archive was isolated from ongoing edits. Live checkout idleness and remote parity were not established. The first samples used the visible title, rendered HUD and touch only, starting as a new level 1 Warden at Westgate. Neither reviewer saw the other draft before playing. These are internal agent observations. The pair was Astra and GPT‑6.2 Sol, merged here by the lead, outside the saga’s official Opus panel. No external leaderboard has been changed.

Both started in 402 × 874 portrait. Supplementary play included 874 × 402 landscape and 1440 × 900 desktop. Follow-ups used assisted placement, gear, battle inputs and separate starts. Astra completed a boosted fight and a separately staged final ride. Sol sampled boss openings, a death, recovery and an ending state. Neither first flight traversed the entire campaign. Sol’s [focused quest run](candidate/lee/mainquest-qa.log) passed. The [full suite](candidate/suite.log) failed one of 988 tests on the Hesk journey. Later fixes and later through-runs earn no points on this sheet.

## Scorecard

Each row gets one evidence-based mark. Categories average observed rows. The overall score weights all six unrounded category means equally. A question mark stays out of the arithmetic. The earlier review is a separate gameplay sample. Different routes can change a mark without a change in the underlying asset.

| Category | Earlier | Astra | Sol | Merged | Measured | Unknown |
|---|---:|---:|---:|---:|---:|---:|
| Graphics | 7.50 | 8.17 | 7.67 | 7.83 | 6 | 0 |
| Zone, content and world | 7.42 | 7.33 | 6.50 | 6.92 | 12 | 0 |
| MMO feel and play | 6.92 | 7.67 | 6.82 | 7.17 | 12 | 0 |
| Animation and detail | 7.62 | 7.88 | 7.38 | 7.50 | 8 | 0 |
| Interface and HUD | 6.90 | 7.50 | 7.30 | 7.20 | 10 | 1 |
| Polish and stability | 6.33 | 7.33 | 6.83 | 6.83 | 6 | 1 |
| **Overall** | 7.12 | 7.65 | 7.08 | 7.24 | 54 | 2 |

## W9 · Fifteen minutes from Begin

| Lane | New sights or leads | Distinct interactions | Set pieces | The thin stretch |
|---|---:|---:|---:|---|
| [Astra](candidate/ward/REVIEW.md#w9--first-15-minutes) | 25 · every 36 s | 13 · 69 s | 2 · 450 s | 486–683 s between the market underside and the pennant |
| [Sol](candidate/lee/w9/moments.csv) | 22 · every 41 s | 18 · 50 s | 2 · 450 s | 360–539 s with one new lead across repeated attempts |

The full 910-second observation windows were cut at 900 seconds for counting. Both used elapsed time during a live session, including decisions, menus and time between visual samples. Timer checks agreed over short intervals. A continuous independent game clock was unavailable. These rates are approximations. No repeated pop-ups, loot notifications or chat lines count. [Astra timeline](candidate/ward/natural/touch.ndjson) · [Sol timeline](candidate/lee/w9/touch.ndjson)

## How the calls were settled

No pair of numeric scores differed by three or more. The largest two-point splits concerned encounters, discovery, progression, life and finish. A completed boosted boss sequence supports W5. For W6 and W8 the assisted samples establish that the mechanisms work, while natural discovery remained thin. M1, M6 and A3 combine a successful response in one run with ambiguity or repetition in the other. W11 includes both an enjoyable ride and an unusable tap. P7 includes demonstrated death and ending states alongside the failed travel test.

| Criterion | Astra | Sol | Merged | Evidence checked |
|---|---:|---:|---:|---|
| M12 | 8 | ? | 8 | [Fight over](candidate/ward/finale/battle132.jpg) and [last flight](candidate/ward/oda/win.jpg) support one explicit after-boss answer. Sol reserved judgment. |
| U4 | ? | ? | ? | [Portrait](candidate/ward/controls/port.jpg) and [landscape](candidate/ward/controls/land.jpg) show the controls. Neither was a physical device. |
| P6 | ? | ? | ? | [Browser sample](candidate/ward/assisted/log.ndjson) and [second lane](candidate/lee/desktop/trace.ndjson) cannot establish sustained phone performance. |

Astra’s codes follow the [frame key](candidate/EVIDENCE.md). Sol’s links open the cited captures or traces. The order in the two source columns is Astra then Sol.

### G · Graphics

| ID | Criterion | Merged | A / S | Strength | Limitation | Evidence |
|---|---|---:|---|---|---|---|
| G1 | Style and first frame | 8 | 9 / 8 | At Westgate the red of Oda’s kite outlives the illustration. Sunlit cliffs lead down into lilac cloud. | The first missed landing costs that strong silhouette. A field of pale cloud gives little sense of direction. | Astra · [N001](candidate/ward/natural/001-title.jpg)–004,175<br>Sol · [Arrival](candidate/lee/w9/003-screen.jpg), [Cloud sea](candidate/lee/w9/089-screen.jpg) |
| G2 | Dressing and surfaces | 8 | 8 / 8 | Lanterns, linens and brass put a trade at each stall. You can identify Tam’s bench before he speaks. | The same few trees repeat away from the road. Grassy shoulders lack the detail of the workspaces. | Astra · [N052](candidate/ward/natural/052-screen.jpg),075,087,206<br>Sol · [Orchard](candidate/lee/w9/035-screen.jpg), [Tam](candidate/lee/w9/213-screen.jpg), [Lower islands](candidate/lee/w9/085-screen.jpg) |
| G3 | Light and image | 8 | 9 / 8 | Late sunlight separates the tiers. The eclipse turns a familiar wharf into a different place in seconds. | The brightest lamps erase thin rails. At the other extreme, deep forest shadows hide ground detail. | Astra · [N004](candidate/ward/natural/004-screen.jpg),094–096,150<br>Sol · [Eclipse](candidate/lee/w9/087-screen.jpg), [Foliage](candidate/lee/w9/027-screen.jpg), [Lanternwood](candidate/lee/w9/058-screen.jpg) |
| G4 | Composition and camera clearance | 7 | 7 / 7 | Two arches lead the eye to the bridge. A drop below the lip reveals a whole second landscape. | The market approach can put the camera under a tread. At Rootfall an enormous cap cuts into the fight. | Astra · [N033](candidate/ward/natural/033-screen.jpg)–038,022–024,233, [A toll03](candidate/ward/assisted/toll03.jpg)<br>Sol · [Bridge](candidate/lee/w9/034-screen.jpg), [Market](candidate/lee/w9/164-screen.jpg), [Ramp](candidate/lee/w9/159-screen.jpg) |
| G5 | Distinct places | 8 | 8 / 7 | Blossom, yellow mushroom caps and chained stone read at phone size. Their colors help you find the next band. | The edges of the smaller islands look alike. Orchard and village read as a single stretch of road. | Astra · [A roots01](candidate/ward/assisted/roots01.jpg),camp06, [F battle54](candidate/ward/finale/battle54.jpg), [N035](candidate/ward/natural/035-screen.jpg)–038<br>Sol · [Orchard](candidate/lee/w9/035-screen.jpg), [Lanternwood](candidate/lee/w9/054-screen.jpg), [Belfry](candidate/lee/w9/134-screen.jpg) |
| G6 | Effects | 8 | 8 / 8 | The fan traces a precise sweep. Water rings and a burst of notes make small discoveries feel tactile. | Cyan trails and impacts can wash over both enemy and marker. In the rescue the brightest point can also be the place you need to aim. | Astra · [N123](candidate/ward/natural/123-screen.jpg),196,188, [E chime2](candidate/ward/extra/chime2.jpg), [F battle64](candidate/ward/finale/battle64.jpg)<br>Sol · [Catch](candidate/lee/w9/019-screen.jpg), [Lantern Tide](candidate/lee/w9/053-screen.jpg), [Impact](candidate/lee/w9/080-screen.jpg) |

### W · Zone, content and world

| ID | Criterion | Merged | A / S | Strength | Limitation | Evidence |
|---|---|---:|---|---|---|---|
| W1 | First five minutes | 7 | 8 / 7 | The kite gives you an obvious first conversation. A ram immediately lets you try the gift. | Both first rides went below the route. The game taught the brake after the moment it would have helped most. | Astra · [N003](candidate/ward/natural/003-screen.jpg),020–030,082,162<br>Sol · [Oda](candidate/lee/w9/006-screen.jpg), [Ram](candidate/lee/w9/015-screen.jpg), [Drop](candidate/lee/w9/017-screen.jpg) |
| W2 | Zone depth | 7 | 7 / 7 | One crossing exposes several distinct playable heights. The lower forest and open Crown ask for different kinds of movement. | The wharf does a lot of connective work. Neither reviewer played the intervening dungeons end to end. | Astra · [N022](candidate/ward/natural/022-screen.jpg)–025,093,138–151, [A roots04](candidate/ward/assisted/roots04.jpg),camp06<br>Sol · [Map](candidate/lee/w9/201-screen.jpg), [Lower tier](candidate/lee/w9/085-screen.jpg), [Keel fixture](candidate/lee/supplemental/keel-boss-start-fixture.jpg), [Crown fixture](candidate/lee/desktop/crown-boss-start-fixture.jpg) |
| W3 | Main and side quests | 8 | 8 / 7 | Tam answers your choice of patch. The first load of glass becomes a road that another rider can use. | The first landing still leaves a long route to the turn-in. The courier handoff also needs a return before payment. | Astra · [N081](candidate/ward/natural/081-screen.jpg)–085,110–118,191–193,238–243<br>Sol · [Maren](candidate/lee/w9/171-screen.jpg), [Patch](candidate/lee/w9/195-screen.jpg), [Gather or fight](candidate/lee/w9/207-screen.jpg) |
| W4 | Enemy roster | 7 | 8 / 7 | A grounded charge and a flying pack demand different spacing. The field even yielded a natural rare sighting. | The horned rare is hard to distinguish in motion. Repeated fan sweeps can solve a crowd without much change of tactics. | Astra · [N119](candidate/ward/natural/119-screen.jpg)–123,130–132, [E gold](candidate/ward/extra/gold.jpg),ram4, [A toll00](candidate/ward/assisted/toll00.jpg)–18<br>Sol · [Ram](candidate/lee/w9/145-screen.jpg), [Gleamling](candidate/lee/w9/066-screen.jpg), [Fight fixture trace](candidate/lee/supplemental/trace.ndjson) |
| W5 | Elites and bosses | 8 | 8 / 6 | Harrow gives way to a rescue. Picking locks off a moving creature changes what you are trying to achieve in a fight. | The tracker kept asking for Harrow during the collar phase. Only one lane saw the finish, from a boosted start. | Astra · [F battle54](candidate/ward/finale/battle54.jpg),59–79,84,132, [A toll02](candidate/ward/assisted/toll02.jpg)<br>Sol · [Harrow](candidate/lee/desktop/crown-boss-start-fixture.jpg), [Keelwarden](candidate/lee/supplemental/keel-boss-step-7-fixture.jpg), [Butterhorn](candidate/lee/desktop/butterhorn-elite-start-fixture.jpg), [Zephra presentation fixture](candidate/lee/crown/whole-p.jpg) |
| W6 | Combat activities | 6 | 7 / 5 | A named hunt sits beside an ordinary cull. Several kills counted toward a live bounty. | The cull mostly repeats field combat. Neither lane completed a long wave event or a full hunt. | Astra · [N048](candidate/ward/natural/048-screen.jpg)–049,119–124, [A camp06](candidate/ward/assisted/camp06.jpg)–14<br>Sol · [Bounty fixture](candidate/lee/ending/bounty-fixture.jpg), [Road duel](candidate/lee/w9/015-screen.jpg), [Forest encounter](candidate/lee/w9/072-screen.jpg), [Elite fixture](candidate/lee/desktop/butterhorn-elite-step-2-fixture.jpg) |
| W7 | Peaceful activities | 8 | 8 / 8 | Race a courier, take a wind and sprint the last yards. Hoop runs and fittings also give flight a purpose between fights. | Coasting made it easy to miss the passenger following on the new road. Neither run saw every payout. | Astra · [N191](candidate/ward/natural/191-screen.jpg)–194,218–220,227–241<br>Sol · [Lantern Tide intro](candidate/lee/w9/048-screen.jpg), [Hoop result](candidate/lee/w9/052-screen.jpg), [Glow bridge](candidate/lee/w9/124-screen.jpg) |
| W8 | Exploration rewards | 6 | 7 / 5 | Ora’s blue tubes make a good clue. A chime answered with notes and kept count. | Several finds needed assisted placement. The cache disappeared quickly, and the first detour offered little direction to the next secret. | Astra · [N064](candidate/ward/natural/064-screen.jpg)–068, [E chime1](candidate/ward/extra/chime1.jpg)–3,cache1–3,vista1<br>Sol · [Gustberry](candidate/lee/w9/015-screen.jpg), [Lantern and shrine](candidate/lee/w9/078-screen.jpg), [New lower island](candidate/lee/w9/134-screen.jpg) |
| W9 | Density and rhythm | 6 | 7 / 6 | Both openings fit a memorable flight into four minutes. Town gave each run another burst of decisions. | Each run also had a dry spell near three minutes. In one, no new sight followed the underside of the market for 197 seconds. | Astra · Timing table, [N135](candidate/ward/natural/135-screen.jpg)–185<br>Sol · [W9 table](candidate/lee/REVIEW.md#w9-first-15-minutes), [Run log](candidate/lee/w9/touch.ndjson) |
| W10 | Traversal and route clarity | 5 | 6 / 5 | The chart explains heights and crossings. Looking down a bridge usually reveals its destination. | Both players reached the wrong side of a market ramp. Even a successful guided ride suggested leaving for Fisher’s Cove. | Astra · [N033](candidate/ward/natural/033-screen.jpg)–038,140–148,188–190<br>Sol · [Reroutes](candidate/lee/w9/083-screen.jpg), [Crossing route](candidate/lee/w9/091-screen.jpg), [Bridge aim](candidate/lee/w9/120-screen.jpg), [Ramp](candidate/lee/w9/159-screen.jpg) |
| W11 | Happenings | 6 | 5 / 7 | A ringing lantern starts a visible race with an eclipse and a school of carp. The timer made a second errand compete with the first. | The Starfall tap failed during travel. An accelerated expiry barely explained what had happened to the reward. | Astra · [N197](candidate/ward/natural/197-screen.jpg)–204,244, [E event](candidate/ward/extra/event.jpg),timer,expire,outcome<br>Sol · [Timer and signals](candidate/lee/w9/048-screen.jpg), [Progress](candidate/lee/w9/052-screen.jpg), [Landing](candidate/lee/w9/053-screen.jpg), [Ferry-loss QA](candidate/lee/mainquest-qa.log) |
| W12 | Signature | 9 | 9 / 8 | The wind becomes a road you can give away. The final flight with Oda returns to familiar crossings with the roles reversed. | The biggest creature first appeared as a belly. Neither natural session found a perch on Mossback. | Astra · [N003](candidate/ward/natural/003-screen.jpg),077,100,187–193, [O ride2](candidate/ward/oda/ride2.jpg)–11,win<br>Sol · [Dive](candidate/lee/w9/017-screen.jpg), [Catch](candidate/lee/w9/019-screen.jpg), [Sky carp](candidate/lee/w9/053-screen.jpg) |

### M · MMO feel and play

| ID | Criterion | Merged | A / S | Strength | Limitation | Evidence |
|---|---|---:|---|---|---|---|
| M1 | Life around the player | 7 | 8 / 6 | Two residents discuss silk in passing. A tray carrier crosses the path on the way back. | Some arrivals saw an empty inbox, others only old calls. Much of the crowd has little to say on a second visit. | Astra · [N059](candidate/ward/natural/059-screen.jpg)–060,151,244<br>Sol · [Market](candidate/lee/w9/164-screen.jpg), [Carrying goods](candidate/lee/w9/186-screen.jpg), [Calls](candidate/lee/w9/210-screen.jpg) |
| M2 | Levels and danger signals | 7 | 7 / 7 | Color and numbers separate the road enemy from the stronger pack. The same early turn-in visibly increased health and level. | The market bunches several markers together. Later XP pacing and the full level palette remain open. | Astra · [N043](candidate/ward/natural/043-screen.jpg),058,119–126,193, [A roots01](candidate/ward/assisted/roots01.jpg),camp14<br>Sol · [Character XP](candidate/lee/w9/063-screen.jpg), [Higher-level foes](candidate/lee/w9/066-screen.jpg), [Level 2](candidate/lee/w9/177-screen.jpg) |
| M3 | Hub | 8 | 9 / 8 | A short walk links the fountain, supply stall, board fittings and wanted posters. The market rewards stopping to browse. | Getting there costs more than the icon suggests. Even a short plank can send the player around the block. | Astra · [N043](candidate/ward/natural/043-screen.jpg),052–060,081,138–156<br>Sol · [Kitewick](candidate/lee/w9/039-screen.jpg), [Market](candidate/lee/w9/166-screen.jpg), [Tam](candidate/lee/w9/188-screen.jpg), [Wick’s board fixture](candidate/lee/ending/bounty-fixture.jpg) |
| M4 | Working quests, chat and commerce | 8 | 8 / 7 | One session accepted a bounty and side quest, traded both ways and handed over a parcel. Both used real quest updates. | Neither completed a long side contract. Neither verified a natural invitation and reply in the field. | Astra · [N049](candidate/ward/natural/049-screen.jpg),067–075,124–127,241–246<br>Sol · [Journal](candidate/lee/w9/061-screen.jpg), [Turn-in](candidate/lee/w9/172-screen.jpg), [Purchase balance](candidate/lee/w9/201-screen.jpg), [Log](candidate/lee/w9/175-screen.jpg) |
| M5 | Loot and spending | 7 | 8 / 7 | An acorn bought for fourteen marks raised critical chance. A turning upgrade offered a practical alternative to a longer glide. | Early marks came easily. The pilot gave little reason to weigh more healing against the next equipment purchase. | Astra · [N069](candidate/ward/natural/069-screen.jpg)–075,124–127,132<br>Sol · [Inventory](candidate/lee/w9/062-screen.jpg), [Fitting](candidate/lee/w9/198-screen.jpg), [Balance](candidate/lee/w9/201-screen.jpg), [Fall fee](candidate/lee/w9/090-screen.jpg) |
| M6 | Fight, earn and advance | 7 | 8 / 6 | One player reached level three, the other level two. Both changed the board in the time available. | Most visible gains came from hand-ins. Recovery spent a large share of one run with no new combat decision. | Astra · [N015](candidate/ward/natural/015-screen.jpg)–016,058,120–124,193,238–244<br>Sol · [Level-up](candidate/lee/w9/177-screen.jpg), [Patch selection](candidate/lee/w9/205-screen.jpg), [Cutoff](candidate/lee/w9/219-cutoff.jpg) |
| M7 | Combat quality and fairness | 6 | 7 / 6 | A ram draws a readable lane. Fan knockback and a directional warning give the player a response. | Against three flying bodies the dangerous attack was hard to identify. The test did not establish how many could actually strike together. | Astra · [N107](candidate/ward/natural/107-screen.jpg),120–123, [A roots04](candidate/ward/assisted/roots04.jpg),camp09–14 and log<br>Sol · [Pack](candidate/lee/w9/066-screen.jpg), [Warning](candidate/lee/w9/074-screen.jpg), [Fan hit fixture data](candidate/lee/desktop/trace.ndjson) |
| M8 | Movement and mounts | 7 | 7 / 7 | Board speed changes what a jump can reach. A player salvaged a bad landing by running back up the slope. | Releasing the stick still carries speed. An automatic wind catch can turn a small hop into an unwanted ride. | Astra · [N020](candidate/ward/natural/020-screen.jpg),038,169–171,199–208<br>Sol · [Board catch](candidate/lee/w9/019-screen.jpg), [Bridge match](candidate/lee/w9/124-screen.jpg), [Low recovery](candidate/lee/w9/085-screen.jpg) |
| M9 | Camera controls | 8 | 8 / 8 | Drawing the crossbow entered first person. The first click engaged fine aim, the second released it, and swapping back restored third person. | Diagonal travel still costs some camera correction. Neither lane spent long aiming indoors. | Astra · [C fan](candidate/ward/controls/fan.jpg),ranged,toggle,charged,unzoom,third and log, [N014](candidate/ward/natural/014-screen.jpg)–019<br>Sol · [Touch orbit](candidate/lee/w9/023-screen.jpg), [RMB on](candidate/lee/supplemental/range-toggle-1-fixture.jpg), [RMB off](candidate/lee/supplemental/range-toggle-2-fixture.jpg), [State trace](candidate/lee/supplemental/trace.ndjson) |
| M10 | Audio coverage | 8 | 8 / 8 | Flight, territory, dungeon and combat each have an authored musical response. Steps, surfaces, hits and wind have separate cues. | The score measures coverage. Speaker balance, sound weight and audibility in a dense fight remain open. | Astra · [cue inventory](candidate/lee/audio.txt)<br>Sol · [Audio inventory](candidate/lee/audio.txt) |
| M11 | World systems and reasons to return | 5 | 6 / 5 | The eclipse, chime count and unfinished hunts invite another trip. The timed errand could support a faster second attempt. | Forced returns dominated the sample. Neither player established three voluntary return trips or a lasting weather cycle. | Astra · [N094](candidate/ward/natural/094-screen.jpg),119,124,218, [O win](candidate/ward/oda/win.jpg)<br>Sol · [Eclipse](candidate/lee/w9/087-screen.jpg), [Shrine listing](candidate/lee/w9/091-screen.jpg), [Calls](candidate/lee/w9/210-screen.jpg) |
| M12 | Would the reviewers continue? | 8 | 8 / ? | One reviewer wanted another zone after the boss and final flight. The other wanted another ride after the opening. | Only the first gave an after-boss answer. That reviewer used two separate boosted starts and still wanted less time correcting course. | Astra · [F battle55](candidate/ward/finale/battle55.jpg)–84,132, [O ride2](candidate/ward/oda/ride2.jpg)–11,win, [N140](candidate/ward/natural/140-screen.jpg)–151<br>Sol · [Run cutoff](candidate/lee/w9/219-cutoff.jpg), [Boss sample](candidate/lee/desktop/crown-boss-step-7-fixture.jpg) |

### A · Animation and detail

| ID | Criterion | Merged | A / S | Strength | Limitation | Evidence |
|---|---|---:|---|---|---|---|
| A1 | Player model and gear | 8 | 8 / 8 | The pilot’s goggles, scarf and buckle hold up close. A drawn crossbow changes the profile as clearly as the fan. | Play mostly shows a familiar coat from behind. A worn charm is harder to verify on the figure. | Astra · [N003](candidate/ward/natural/003-screen.jpg),126,166, [C fan](candidate/ward/controls/fan.jpg),ranged<br>Sol · [Character](candidate/lee/w9/063-screen.jpg), [Field close view](candidate/lee/w9/023-screen.jpg) |
| A2 | Player motion | 7 | 7 / 7 | The stance widens at takeoff. Fabric and lean still signal momentum after the landing. | A foot extended past the rail. Climbing a steep bank can look like level running. | Astra · [N034](candidate/ward/natural/034-screen.jpg),098,135–136,204–208<br>Sol · [Fall](candidate/lee/w9/017-screen.jpg), [Catch](candidate/lee/w9/019-screen.jpg), [Ramp](candidate/lee/w9/159-screen.jpg) |
| A3 | Combat motion | 7 | 8 / 6 | The fan opens with the arm. A successful counter lifts the target and gives the swing a visible consequence. | Repeated arcs run together in a crowd. Neither sample settled hit-stop timing across weapon classes. | Astra · [N120](candidate/ward/natural/120-screen.jpg)–123, [E ram3](candidate/ward/extra/ram3.jpg)–6, [C charged](candidate/ward/controls/charged.jpg), [A roots04](candidate/ward/assisted/roots04.jpg)–07<br>Sol · [Swing](candidate/lee/w9/147-screen.jpg), [Fixture trace](candidate/lee/desktop/trace.ndjson) |
| A4 | Enemy models | 8 | 8 / 8 | The flying herd, Tollkeeper and chained creature are readable at a glance. The biggest fights have clear points to aim at. | Some rare silhouettes depend on a tint or a name. Distant raiders share a common outline. | Astra · [N108](candidate/ward/natural/108-screen.jpg),119, [E gold](candidate/ward/extra/gold.jpg), [A toll03](candidate/ward/assisted/toll03.jpg),camp06, [F battle71](candidate/ward/finale/battle71.jpg)<br>Sol · [Cragram](candidate/lee/w9/145-screen.jpg), [Gleamling and Zephyrlings](candidate/lee/w9/066-screen.jpg), [Sentinel fixture](candidate/lee/desktop/sentinel-deep-start-fixture.jpg) |
| A5 | Enemy motion | 7 | 7 / 7 | The ram shows the approach to a charge. Harrow and Zephra move differently enough to change the job mid-fight. | Attacks overlap in a close pack. Particles or leaves can hide the end of a small enemy’s motion. | Astra · [N109](candidate/ward/natural/109-screen.jpg)–110,120–123, [E ram3](candidate/ward/extra/ram3.jpg)–6, [F battle59](candidate/ward/finale/battle59.jpg)–79<br>Sol · [Ram](candidate/lee/w9/013-screen.jpg), [Forest](candidate/lee/w9/080-screen.jpg), [Boss fixture trace](candidate/lee/supplemental/trace.ndjson) |
| A6 | NPC models | 8 | 9 / 8 | Oda, Maren and Tam are distinct up close. Their costumes say what they do for a living. | Facial proportions repeat. Background residents lose some of their differences at ordinary distances. | Astra · [N006](candidate/ward/natural/006-screen.jpg),045,059,064,081,241<br>Sol · [Oda](candidate/lee/w9/006-screen.jpg), [Maren](candidate/lee/w9/171-screen.jpg), [Tam](candidate/lee/w9/191-screen.jpg) |
| A7 | NPC motion | 7 | 8 / 7 | Oda looks away from the rider toward the line. A market worker walks by carrying a tray. | Long exchanges settle into similar standing poses. The most important workshop actions are sometimes described in dialogue. | Astra · [N006](candidate/ward/natural/006-screen.jpg)–011,151,159–164,212–221<br>Sol · [Tam at bench](candidate/lee/w9/213-screen.jpg), [Passing worker](candidate/lee/w9/186-screen.jpg) |
| A8 | Mounts and creatures | 8 | 8 / 8 | The rider braces on the plank. Mossback’s passing bulk makes the scale of the sky tangible. | The view from below hides his face. Neither reviewer rode on his back through a full circuit. | Astra · [N020](candidate/ward/natural/020-screen.jpg)–024,076–077,100–102,188–192<br>Sol · [Board pose](candidate/lee/w9/019-screen.jpg), [Carp](candidate/lee/w9/052-screen.jpg), [Mossback passes overhead](candidate/lee/w9/182-screen.jpg), [Mossback fixture](candidate/lee/supplemental/visit-mossback-fixture.jpg) |

### U · Interface and HUD

| ID | Criterion | Merged | A / S | Strength | Limitation | Evidence |
|---|---|---:|---|---|---|---|
| U1 | Title | 8 | 9 / 8 | One warm button beneath a paper kite gives the opening a clear action. The same shape hangs over the road at Begin. | The drag invitation is faint. The illustration competes for space with the title in portrait. | Astra · [N002](candidate/ward/natural/002-screen.jpg)–003<br>Sol · [Portrait load](candidate/lee/w9/001-title.jpg), [Ready portrait title](candidate/lee/portrait/title.jpg) |
| U2 | Loading | 8 | 8 / 8 | A painted tower and sun establish the light of the playable scene. A short line gives the kite a purpose before the first turn. | Stage labels give little sense of time left. Cold starts used a local server. | Astra · [N001](candidate/ward/natural/001-title.jpg)–002<br>Sol · [Portrait load](candidate/lee/w9/001-title.jpg), [Landscape load](candidate/lee/landscape/loading.jpg) |
| U3 | HUD restraint | 6 | 6 / 6 | The center is usually clear enough for a rider or a target. The compact tracker gives a destination and a next action. | Five menu controls stay up. Travel, event and discovery text can all demand attention at once. | Astra · [N019](candidate/ward/natural/019-screen.jpg),087,120,197,227<br>Sol · [Safe travel](candidate/lee/w9/023-screen.jpg), [Fade example](candidate/lee/w9/032-screen.jpg), [Event stack](candidate/lee/w9/048-screen.jpg) |
| U4 | ? | ? | ? / ? | Both orientations fit seven combat actions. Main diameters measured 82 and 86 CSS pixels, with secondary controls at least 44. | The landscape menu icons measured 38. Real thumb reach, cutouts and accidental activations still need a phone. | Astra · [C port](candidate/ward/controls/port.jpg),land,fight,log.ndjson<br>Sol · [Portrait](candidate/lee/w9/003-screen.jpg), [Landscape](candidate/lee/landscape/fresh.jpg), [Landscape touch map](candidate/lee/phone/map-touch.jpg), [Landscape measurements](candidate/lee/phone/trace.ndjson), [Portrait measurements](candidate/lee/portrait/trace.ndjson) |
| U5 | Desktop HUD | 7 | 8 / 7 | The hotbar puts keys beside actions. Map, status and menu access leave the sight clear. | Small icons can take a second look. Chat needs a panel and the early hotbar has little party information. | Astra · [A desk](candidate/ward/assisted/desk.jpg),toll03, [C ranged](candidate/ward/controls/ranged.jpg),charged<br>Sol · [Initial HUD](candidate/lee/desktop/fresh.jpg), [Boss HUD fixture](candidate/lee/desktop/crown-boss-step-7-fixture.jpg) |
| U6 | Minimap | 6 | 6 / 7 | The minimap orients a walk across the road. The direction of a crossing is usually easy to see. | Substantial descents can leave an almost empty circle. Nearby but inaccessible decks remain ambiguous. | Astra · [N021](candidate/ward/natural/021-screen.jpg)–029,035,139–148<br>Sol · [Road layout](candidate/lee/w9/034-screen.jpg), [Local threat](candidate/lee/w9/066-screen.jpg), [Fall minimap](candidate/lee/w9/085-screen.jpg) |
| U7 | Zone map and route planning | 8 | 8 / 8 | A drawn chart separates three altitude bands. Each route shows the crossing type and elevation profile. | Pins bunch together at full extent. Wind travel needs both a list and a selected shrine. | Astra · [N088](candidate/ward/natural/088-screen.jpg)–091,172–173<br>Sol · [Layer map](candidate/lee/w9/090-screen.jpg), [Crossing itinerary](candidate/lee/w9/091-screen.jpg), [Blocked travel](candidate/lee/w9/094-screen.jpg) |
| U8 | Character and inventory | 8 | 8 / 8 | The character sheet combines a figure, level progress and equipment. Inventory separates materials from food. | Empty slots dominate a fresh bag. Several icons look alike without inspection. | Astra · [N070](candidate/ward/natural/070-screen.jpg)–072,126–127<br>Sol · [Pack](candidate/lee/w9/062-screen.jpg), [Character](candidate/lee/w9/063-screen.jpg), [Landscape character fixture](candidate/lee/landscape/character-fixture.jpg) |
| U9 | Quest HUD and journal | 7 | 7 / 7 | A completed handoff changed the objective immediately. The journal preserved detail when the compact line faded. | A final turn-in can still display a complete-looking count. The route line contradicted the road carrying the rider. | Astra · [N124](candidate/ward/natural/124-screen.jpg)–125,188–191<br>Sol · [Journal](candidate/lee/w9/061-screen.jpg), [Hidden tracker](candidate/lee/w9/058-screen.jpg), [Next crossing](candidate/lee/w9/140-screen.jpg) |
| U10 | Chat and shop UI | 7 | 8 / 7 | The market supported buying, equipping and selling. Journey and Battle kept useful history. | A service closed the shop, while a trinket left another purchase live. Calls were quiet for the early explorer. | Astra · [N069](candidate/ward/natural/069-screen.jpg)–075,244–246<br>Sol · [Calls](candidate/lee/w9/173-screen.jpg), [Buy detail](candidate/lee/w9/198-screen.jpg), [Postpurchase](candidate/lee/w9/199-screen.jpg) |
| U11 | Hints and player chrome | 7 | 7 / 7 | The prompt attaches a verb to an interaction. Riders can pick out a landing distance while moving. | The first brake cue was late. Direction changes made recovery prompts hard to act on. | Astra · [N020](candidate/ward/natural/020-screen.jpg)–030,162–164,188<br>Sol · [Ram instruction](candidate/lee/w9/008-screen.jpg), [Catch](candidate/lee/w9/017-screen.jpg), [Reroute](candidate/lee/w9/089-screen.jpg) |

### P · Polish and stability

| ID | Criterion | Merged | A / S | Strength | Limitation | Evidence |
|---|---|---:|---|---|---|---|
| P1 | Finished assets | 8 | 9 / 8 | Painted signs and merchandise survive a close approach. Late encounter fixtures include detailed machinery, chains and moving locks. | Some outlying caps and exposed steps are spare. The independent samples covered little of the interiors. | Astra · [N075](candidate/ward/natural/075-screen.jpg),087,198, [F battle64](candidate/ward/finale/battle64.jpg)<br>Sol · [Stall](candidate/lee/w9/213-screen.jpg), [Underglow](candidate/lee/w9/085-screen.jpg), [Keel fixture](candidate/lee/supplemental/keel-boss-start-fixture.jpg) |
| P2 | Consistency and placement | 7 | 7 / 7 | Red paper and gold connect the opening to the last ride. The wharf and workshops share the same weathered finish. | One broken line was easier to find by its prompt than by sight. Foliage near the eye shows stippling. | Astra · [N002](candidate/ward/natural/002-screen.jpg),087,116–118, [O win](candidate/ward/oda/win.jpg)<br>Sol · [Boardwright](candidate/lee/w9/191-screen.jpg), [Map](candidate/lee/w9/059-screen.jpg), [Dither](candidate/lee/w9/100-screen.jpg) |
| P3 | Quality through an orbit | 7 | 7 / 7 | Turning all the way around Westgate still reveals lamps, a bridge and scenery. The skyline works in several directions. | Under the market, timber can fill the screen. Broad rock and grass planes are visible from below. | Astra · [A orbit0](candidate/ward/assisted/orbit0.jpg)–315, [N140](candidate/ward/natural/140-screen.jpg)–144,233<br>Sol · [Orbit sides](candidate/lee/w9/009-screen.jpg), [Reverse](candidate/lee/w9/023-screen.jpg), [Underside](candidate/lee/w9/041-screen.jpg) |
| P4 | Physics and collisions | 5 | 5 / 6 | Both players got back onto solid ground. Recovery from a plunge into the cloud sea worked. | Both walked into or behind a market tread on a plausible route. A rail could leave a foot unsupported. | Astra · [N030](candidate/ward/natural/030-screen.jpg),098,135–136,138,141–144<br>Sol · [Ramp side](candidate/lee/w9/159-screen.jpg), [Board crossing](candidate/lee/w9/124-screen.jpg), [Fall recovery](candidate/lee/w9/108-screen.jpg) |
| P5 | Stability | 7 | 8 / 7 | Both first sessions kept accepting input across falls and panels. The separate assisted logs show no widespread runtime failure. | A recovered player can face another pursuit. A quarter-hour sample says little about very long sessions. | Astra · [N030](candidate/ward/natural/030-screen.jpg)–038,141–149, logs A C E F O<br>Sol · [Shrine return](candidate/lee/w9/118-screen.jpg), [Cutoff](candidate/lee/w9/219-cutoff.jpg), [Fixture trace](candidate/lee/supplemental/trace.ndjson) |
| P6 | ? | ? | ? / ? | Desktop-hosted portrait samples reached a median reported 60 fps. Astra recorded 242 median draws and 1,787,803 median triangles over 29 samples. | Browser counters on a reused host cannot establish real handset pacing. Battery, thermal and memory pressure remain open. | Astra · A log.ndjson camp00–14,death0–13<br>Sol · [Desktop stats](candidate/lee/desktop/trace.ndjson), [Supplemental stats](candidate/lee/supplemental/trace.ndjson) |
| P7 | Completion and recovery | 7 | 8 / 6 | Each lane saw recovery from a lethal hit. A boosted fight reached homecoming and a separate ride produced the ending. | Neither lane played the full campaign from a fresh title. The targeted quest simulation passed but the full run stranded its pilot at chapter eight. | Astra · [A death0](candidate/ward/assisted/death0.jpg)–9, [F battle129](candidate/ward/finale/battle129.jpg)–142, [O ride2](candidate/ward/oda/ride2.jpg)–11,win · [suite](candidate/suite.log)<br>Sol · [Fall return](candidate/lee/w9/108-screen.jpg), [Death fixture](candidate/lee/ending/death-fixture.jpg), [Restart fixture](candidate/lee/ending/recovered-fixture.jpg), [Ending fixture](candidate/lee/ending/zone-complete-fixture.jpg), [Targeted QA](candidate/lee/mainquest-qa.log) |

## Five strengths to preserve

1. The first interaction and the last flight tell the same story. Oda’s paper kite teaches the player how to help someone else fly.
2. Flight is a way to keep a promise. The delivery timer gives the rider a reason to understand the shortcuts and pick a landing.
3. Kitewick earns time on foot. A single street links characters who make, sell, fit and commission what the player uses in the air.
4. The boss changes the player’s job. A sword fight becomes a rescue that needs precision fire, and the rescue changes the flight home.
5. Light makes altitude legible. A trip below the road reveals routes and settlements that were visible from above.

## Ten gaps ranked by likely effect on world and MMO play

1. Keep the first flight on course. Both riders followed a plausible departure into a fall. Let an early launch join the road and teach stopping before the first miss.
2. Preserve the destination after a slip. A brief change of altitude should leave an understandable path back to the intended crossing.
3. Make the Lanternwood shrine a place of safety. Give the player a clear walk to the bridge and a reliable way to leave after a fall.
4. Let the player enter a glow bridge from the path they are already on. The first few metres should teach its heading before precision is required.
5. Fix the sides of the market stairs. The correct quest marker still led two players into the lower face of the same structure.
6. Protect the most urgent combat cue. A forest group should announce which enemy is dangerous, and the Crown should identify the exposed collar.
7. Turn a nearby happening into a decision the player can act on. Keep the card still long enough to touch and explain a missed reward.
8. Give the passenger on the new road a readable arrival. A pilot who reaches the pennant fast can miss the person the road was for.
9. Make the middle of a failed trip worth exploring. A visible chime, a local errand or a resident in trouble should reward a detour, especially on repeat visits.
10. Show what a purchase did. Distinguish wearing, switching, buying a spare and recovering a sale. A fitting should leave the player able to compare the other option.

## Fix first

1. Neither lane gave a polish row 0–2. The following concrete failures take priority regardless of the averages.
2. Walk against the west ramp from its side. A player following the objective can end up beneath a tread. See Astra N098 and Sol 159.
3. Take the completed road hands off. The chart calls for a 173–208 m detour while the plank is already going to the right place. See Astra N188–190.
4. Fall from the Lanternwood approach and open the map on waking. Sol 094 shows the refusal. The new portrait fixture isolates it from hostile attacks.
5. Run the full story travel simulation. The archived run lost the Hesk leg after a jump beside the bridle, even though the focused quest check passed.
6. Hold the Starfall target while the status strip fades. N201–202 record the missed tap. During the boss rescue, replace the obsolete Harrow command with the active collar.

## What changed after the score

| First point of failure | Follow-through across the zone |
|---|---|
| Heading off the lawn after a ram fight can miss the bridge. | `6780482` lends a wind from the launch position. It feeds the Orchard carve and teaches how to leave. Check the story ride at the opposite end, too. The golden road now outranks any lower island below it. |
| A route reaches the right coordinates on the wrong floor. | `99b4750` closes the shallow ramp sides while retaining headroom under the high part. `5274d01` leads a returning passenger to the foot of the Gull stairs. |
| A jump by Tam hands control to a passing current. | `0b60716` protects a short hop over its launching deck. `5274d01` raises the Heights crossing above Mossback and keeps the rider on a touching span. |
| A rescue registered as an attack. | `491c26c` separates fall recovery from combat. The actual health and marks costs remain. The forest now has a safe footpath back to the bridge. |
| A sweep caused the board to take a long way out of the dungeon. | Seen in a later landscape campaign. `54d2215` returns the pilot on the nearest bellows after a boss knock. The regular exit stays open. |
| During a later landscape fight the drifting ship could pass through a falling player. | `55eb08c` makes the two lower handrails solid and moves the player clear of an advancing bulkhead, including when stepping off the side. The two missed cases survived the first fix and passed after the second. |
| The urgent action lost its place. | `5274d01` holds Starfall still, opens the relevant map, follows the predicted landing and gives the rescue shot priority. |
| The shop either closed or offered another purchase immediately. | `f4c7c0a` keeps comparisons available, labels automatic equipment, exposes buyback and puts the customer aboard the chartered windskiff. |

These are changes for the next player to try. No later change was assigned an estimated score. The hardest remaining questions are first-route comprehension without assistance, the clarity of a crowded fight, the second visit to a quiet island and sustained comfort on a phone.

## Reproduction

Extract this revision separately and start on the plain URL. The two lane reports label all later assisted samples.

```sh
repository=$(git rev-parse --show-toplevel)
archive=$(mktemp -d)
git -C "$repository" archive 9c70aa4b13f19aa49687f9bb3c8f3175aef1110d | tar -x -C "$archive"
ln -s "$repository/node_modules" "$archive/node_modules"
cd "$archive"
pnpm build
python3 -m http.server 5693 -b 127.0.0.1 -d dist
```

## Machine-readable record

The board’s historical keys `opus` and `codex` contain this run’s Astra and Sol rows respectively. No Opus score is claimed.

```json
{
  "zone": "Sky Reach V2",
  "side": "cleanroom",
  "sha": "9c70aa4b13f19aa49687f9bb3c8f3175aef1110d",
  "author": "merged",
  "scores": {
    "G1": 8,
    "G2": 8,
    "G3": 8,
    "G4": 7,
    "G5": 8,
    "G6": 8,
    "W1": 7,
    "W2": 7,
    "W3": 8,
    "W4": 7,
    "W5": 8,
    "W6": 6,
    "W7": 8,
    "W8": 6,
    "W9": 6,
    "W10": 5,
    "W11": 6,
    "W12": 9,
    "M1": 7,
    "M2": 7,
    "M3": 8,
    "M4": 8,
    "M5": 7,
    "M6": 7,
    "M7": 6,
    "M8": 7,
    "M9": 8,
    "M10": 8,
    "M11": 5,
    "M12": 8,
    "A1": 8,
    "A2": 7,
    "A3": 7,
    "A4": 8,
    "A5": 7,
    "A6": 8,
    "A7": 7,
    "A8": 8,
    "U1": 8,
    "U2": 8,
    "U3": 6,
    "U4": null,
    "U5": 7,
    "U6": 6,
    "U7": 8,
    "U8": 8,
    "U9": 7,
    "U10": 7,
    "U11": 7,
    "P1": 8,
    "P2": 7,
    "P3": 7,
    "P4": 5,
    "P5": 7,
    "P6": null,
    "P7": 7
  },
  "opus": {
    "G1": 9,
    "G2": 8,
    "G3": 9,
    "G4": 7,
    "G5": 8,
    "G6": 8,
    "W1": 8,
    "W2": 7,
    "W3": 8,
    "W4": 8,
    "W5": 8,
    "W6": 7,
    "W7": 8,
    "W8": 7,
    "W9": 7,
    "W10": 6,
    "W11": 5,
    "W12": 9,
    "M1": 8,
    "M2": 7,
    "M3": 9,
    "M4": 8,
    "M5": 8,
    "M6": 8,
    "M7": 7,
    "M8": 7,
    "M9": 8,
    "M10": 8,
    "M11": 6,
    "M12": 8,
    "A1": 8,
    "A2": 7,
    "A3": 8,
    "A4": 8,
    "A5": 7,
    "A6": 9,
    "A7": 8,
    "A8": 8,
    "U1": 9,
    "U2": 8,
    "U3": 6,
    "U4": null,
    "U5": 8,
    "U6": 6,
    "U7": 8,
    "U8": 8,
    "U9": 7,
    "U10": 8,
    "U11": 7,
    "P1": 9,
    "P2": 7,
    "P3": 7,
    "P4": 5,
    "P5": 8,
    "P6": null,
    "P7": 8
  },
  "codex": {
    "G1": 8,
    "G2": 8,
    "G3": 8,
    "G4": 7,
    "G5": 7,
    "G6": 8,
    "W1": 7,
    "W2": 7,
    "W3": 7,
    "W4": 7,
    "W5": 6,
    "W6": 5,
    "W7": 8,
    "W8": 5,
    "W9": 6,
    "W10": 5,
    "W11": 7,
    "W12": 8,
    "M1": 6,
    "M2": 7,
    "M3": 8,
    "M4": 7,
    "M5": 7,
    "M6": 6,
    "M7": 6,
    "M8": 7,
    "M9": 8,
    "M10": 8,
    "M11": 5,
    "M12": null,
    "A1": 8,
    "A2": 7,
    "A3": 6,
    "A4": 8,
    "A5": 7,
    "A6": 8,
    "A7": 7,
    "A8": 8,
    "U1": 8,
    "U2": 8,
    "U3": 6,
    "U4": null,
    "U5": 7,
    "U6": 7,
    "U7": 8,
    "U8": 8,
    "U9": 7,
    "U10": 7,
    "U11": 7,
    "P1": 8,
    "P2": 7,
    "P3": 7,
    "P4": 6,
    "P5": 7,
    "P6": null,
    "P7": 6
  },
  "notes": {
    "G1": {
      "s": "At Westgate the red of Oda’s kite outlives the illustration. Sunlit cliffs lead down into lilac cloud.",
      "w": "The first missed landing costs that strong silhouette. A field of pale cloud gives little sense of direction.",
      "e": "Astra · [N001](candidate/ward/natural/001-title.jpg)–004,175<br>Sol · [Arrival](candidate/lee/w9/003-screen.jpg), [Cloud sea](candidate/lee/w9/089-screen.jpg)"
    },
    "G2": {
      "s": "Lanterns, linens and brass put a trade at each stall. You can identify Tam’s bench before he speaks.",
      "w": "The same few trees repeat away from the road. Grassy shoulders lack the detail of the workspaces.",
      "e": "Astra · [N052](candidate/ward/natural/052-screen.jpg),075,087,206<br>Sol · [Orchard](candidate/lee/w9/035-screen.jpg), [Tam](candidate/lee/w9/213-screen.jpg), [Lower islands](candidate/lee/w9/085-screen.jpg)"
    },
    "G3": {
      "s": "Late sunlight separates the tiers. The eclipse turns a familiar wharf into a different place in seconds.",
      "w": "The brightest lamps erase thin rails. At the other extreme, deep forest shadows hide ground detail.",
      "e": "Astra · [N004](candidate/ward/natural/004-screen.jpg),094–096,150<br>Sol · [Eclipse](candidate/lee/w9/087-screen.jpg), [Foliage](candidate/lee/w9/027-screen.jpg), [Lanternwood](candidate/lee/w9/058-screen.jpg)"
    },
    "G4": {
      "s": "Two arches lead the eye to the bridge. A drop below the lip reveals a whole second landscape.",
      "w": "The market approach can put the camera under a tread. At Rootfall an enormous cap cuts into the fight.",
      "e": "Astra · [N033](candidate/ward/natural/033-screen.jpg)–038,022–024,233, [A toll03](candidate/ward/assisted/toll03.jpg)<br>Sol · [Bridge](candidate/lee/w9/034-screen.jpg), [Market](candidate/lee/w9/164-screen.jpg), [Ramp](candidate/lee/w9/159-screen.jpg)"
    },
    "G5": {
      "s": "Blossom, yellow mushroom caps and chained stone read at phone size. Their colors help you find the next band.",
      "w": "The edges of the smaller islands look alike. Orchard and village read as a single stretch of road.",
      "e": "Astra · [A roots01](candidate/ward/assisted/roots01.jpg),camp06, [F battle54](candidate/ward/finale/battle54.jpg), [N035](candidate/ward/natural/035-screen.jpg)–038<br>Sol · [Orchard](candidate/lee/w9/035-screen.jpg), [Lanternwood](candidate/lee/w9/054-screen.jpg), [Belfry](candidate/lee/w9/134-screen.jpg)"
    },
    "G6": {
      "s": "The fan traces a precise sweep. Water rings and a burst of notes make small discoveries feel tactile.",
      "w": "Cyan trails and impacts can wash over both enemy and marker. In the rescue the brightest point can also be the place you need to aim.",
      "e": "Astra · [N123](candidate/ward/natural/123-screen.jpg),196,188, [E chime2](candidate/ward/extra/chime2.jpg), [F battle64](candidate/ward/finale/battle64.jpg)<br>Sol · [Catch](candidate/lee/w9/019-screen.jpg), [Lantern Tide](candidate/lee/w9/053-screen.jpg), [Impact](candidate/lee/w9/080-screen.jpg)"
    },
    "W1": {
      "s": "The kite gives you an obvious first conversation. A ram immediately lets you try the gift.",
      "w": "Both first rides went below the route. The game taught the brake after the moment it would have helped most.",
      "e": "Astra · [N003](candidate/ward/natural/003-screen.jpg),020–030,082,162<br>Sol · [Oda](candidate/lee/w9/006-screen.jpg), [Ram](candidate/lee/w9/015-screen.jpg), [Drop](candidate/lee/w9/017-screen.jpg)"
    },
    "W2": {
      "s": "One crossing exposes several distinct playable heights. The lower forest and open Crown ask for different kinds of movement.",
      "w": "The wharf does a lot of connective work. Neither reviewer played the intervening dungeons end to end.",
      "e": "Astra · [N022](candidate/ward/natural/022-screen.jpg)–025,093,138–151, [A roots04](candidate/ward/assisted/roots04.jpg),camp06<br>Sol · [Map](candidate/lee/w9/201-screen.jpg), [Lower tier](candidate/lee/w9/085-screen.jpg), [Keel fixture](candidate/lee/supplemental/keel-boss-start-fixture.jpg), [Crown fixture](candidate/lee/desktop/crown-boss-start-fixture.jpg)"
    },
    "W3": {
      "s": "Tam answers your choice of patch. The first load of glass becomes a road that another rider can use.",
      "w": "The first landing still leaves a long route to the turn-in. The courier handoff also needs a return before payment.",
      "e": "Astra · [N081](candidate/ward/natural/081-screen.jpg)–085,110–118,191–193,238–243<br>Sol · [Maren](candidate/lee/w9/171-screen.jpg), [Patch](candidate/lee/w9/195-screen.jpg), [Gather or fight](candidate/lee/w9/207-screen.jpg)"
    },
    "W4": {
      "s": "A grounded charge and a flying pack demand different spacing. The field even yielded a natural rare sighting.",
      "w": "The horned rare is hard to distinguish in motion. Repeated fan sweeps can solve a crowd without much change of tactics.",
      "e": "Astra · [N119](candidate/ward/natural/119-screen.jpg)–123,130–132, [E gold](candidate/ward/extra/gold.jpg),ram4, [A toll00](candidate/ward/assisted/toll00.jpg)–18<br>Sol · [Ram](candidate/lee/w9/145-screen.jpg), [Gleamling](candidate/lee/w9/066-screen.jpg), [Fight fixture trace](candidate/lee/supplemental/trace.ndjson)"
    },
    "W5": {
      "s": "Harrow gives way to a rescue. Picking locks off a moving creature changes what you are trying to achieve in a fight.",
      "w": "The tracker kept asking for Harrow during the collar phase. Only one lane saw the finish, from a boosted start.",
      "e": "Astra · [F battle54](candidate/ward/finale/battle54.jpg),59–79,84,132, [A toll02](candidate/ward/assisted/toll02.jpg)<br>Sol · [Harrow](candidate/lee/desktop/crown-boss-start-fixture.jpg), [Keelwarden](candidate/lee/supplemental/keel-boss-step-7-fixture.jpg), [Butterhorn](candidate/lee/desktop/butterhorn-elite-start-fixture.jpg), [Zephra presentation fixture](candidate/lee/crown/whole-p.jpg)"
    },
    "W6": {
      "s": "A named hunt sits beside an ordinary cull. Several kills counted toward a live bounty.",
      "w": "The cull mostly repeats field combat. Neither lane completed a long wave event or a full hunt.",
      "e": "Astra · [N048](candidate/ward/natural/048-screen.jpg)–049,119–124, [A camp06](candidate/ward/assisted/camp06.jpg)–14<br>Sol · [Bounty fixture](candidate/lee/ending/bounty-fixture.jpg), [Road duel](candidate/lee/w9/015-screen.jpg), [Forest encounter](candidate/lee/w9/072-screen.jpg), [Elite fixture](candidate/lee/desktop/butterhorn-elite-step-2-fixture.jpg)"
    },
    "W7": {
      "s": "Race a courier, take a wind and sprint the last yards. Hoop runs and fittings also give flight a purpose between fights.",
      "w": "Coasting made it easy to miss the passenger following on the new road. Neither run saw every payout.",
      "e": "Astra · [N191](candidate/ward/natural/191-screen.jpg)–194,218–220,227–241<br>Sol · [Lantern Tide intro](candidate/lee/w9/048-screen.jpg), [Hoop result](candidate/lee/w9/052-screen.jpg), [Glow bridge](candidate/lee/w9/124-screen.jpg)"
    },
    "W8": {
      "s": "Ora’s blue tubes make a good clue. A chime answered with notes and kept count.",
      "w": "Several finds needed assisted placement. The cache disappeared quickly, and the first detour offered little direction to the next secret.",
      "e": "Astra · [N064](candidate/ward/natural/064-screen.jpg)–068, [E chime1](candidate/ward/extra/chime1.jpg)–3,cache1–3,vista1<br>Sol · [Gustberry](candidate/lee/w9/015-screen.jpg), [Lantern and shrine](candidate/lee/w9/078-screen.jpg), [New lower island](candidate/lee/w9/134-screen.jpg)"
    },
    "W9": {
      "s": "Both openings fit a memorable flight into four minutes. Town gave each run another burst of decisions.",
      "w": "Each run also had a dry spell near three minutes. In one, no new sight followed the underside of the market for 197 seconds.",
      "e": "Astra · Timing table, [N135](candidate/ward/natural/135-screen.jpg)–185<br>Sol · [W9 table](candidate/lee/REVIEW.md#w9-first-15-minutes), [Run log](candidate/lee/w9/touch.ndjson)"
    },
    "W10": {
      "s": "The chart explains heights and crossings. Looking down a bridge usually reveals its destination.",
      "w": "Both players reached the wrong side of a market ramp. Even a successful guided ride suggested leaving for Fisher’s Cove.",
      "e": "Astra · [N033](candidate/ward/natural/033-screen.jpg)–038,140–148,188–190<br>Sol · [Reroutes](candidate/lee/w9/083-screen.jpg), [Crossing route](candidate/lee/w9/091-screen.jpg), [Bridge aim](candidate/lee/w9/120-screen.jpg), [Ramp](candidate/lee/w9/159-screen.jpg)"
    },
    "W11": {
      "s": "A ringing lantern starts a visible race with an eclipse and a school of carp. The timer made a second errand compete with the first.",
      "w": "The Starfall tap failed during travel. An accelerated expiry barely explained what had happened to the reward.",
      "e": "Astra · [N197](candidate/ward/natural/197-screen.jpg)–204,244, [E event](candidate/ward/extra/event.jpg),timer,expire,outcome<br>Sol · [Timer and signals](candidate/lee/w9/048-screen.jpg), [Progress](candidate/lee/w9/052-screen.jpg), [Landing](candidate/lee/w9/053-screen.jpg), [Ferry-loss QA](candidate/lee/mainquest-qa.log)"
    },
    "W12": {
      "s": "The wind becomes a road you can give away. The final flight with Oda returns to familiar crossings with the roles reversed.",
      "w": "The biggest creature first appeared as a belly. Neither natural session found a perch on Mossback.",
      "e": "Astra · [N003](candidate/ward/natural/003-screen.jpg),077,100,187–193, [O ride2](candidate/ward/oda/ride2.jpg)–11,win<br>Sol · [Dive](candidate/lee/w9/017-screen.jpg), [Catch](candidate/lee/w9/019-screen.jpg), [Sky carp](candidate/lee/w9/053-screen.jpg)"
    },
    "M1": {
      "s": "Two residents discuss silk in passing. A tray carrier crosses the path on the way back.",
      "w": "Some arrivals saw an empty inbox, others only old calls. Much of the crowd has little to say on a second visit.",
      "e": "Astra · [N059](candidate/ward/natural/059-screen.jpg)–060,151,244<br>Sol · [Market](candidate/lee/w9/164-screen.jpg), [Carrying goods](candidate/lee/w9/186-screen.jpg), [Calls](candidate/lee/w9/210-screen.jpg)"
    },
    "M2": {
      "s": "Color and numbers separate the road enemy from the stronger pack. The same early turn-in visibly increased health and level.",
      "w": "The market bunches several markers together. Later XP pacing and the full level palette remain open.",
      "e": "Astra · [N043](candidate/ward/natural/043-screen.jpg),058,119–126,193, [A roots01](candidate/ward/assisted/roots01.jpg),camp14<br>Sol · [Character XP](candidate/lee/w9/063-screen.jpg), [Higher-level foes](candidate/lee/w9/066-screen.jpg), [Level 2](candidate/lee/w9/177-screen.jpg)"
    },
    "M3": {
      "s": "A short walk links the fountain, supply stall, board fittings and wanted posters. The market rewards stopping to browse.",
      "w": "Getting there costs more than the icon suggests. Even a short plank can send the player around the block.",
      "e": "Astra · [N043](candidate/ward/natural/043-screen.jpg),052–060,081,138–156<br>Sol · [Kitewick](candidate/lee/w9/039-screen.jpg), [Market](candidate/lee/w9/166-screen.jpg), [Tam](candidate/lee/w9/188-screen.jpg), [Wick’s board fixture](candidate/lee/ending/bounty-fixture.jpg)"
    },
    "M4": {
      "s": "One session accepted a bounty and side quest, traded both ways and handed over a parcel. Both used real quest updates.",
      "w": "Neither completed a long side contract. Neither verified a natural invitation and reply in the field.",
      "e": "Astra · [N049](candidate/ward/natural/049-screen.jpg),067–075,124–127,241–246<br>Sol · [Journal](candidate/lee/w9/061-screen.jpg), [Turn-in](candidate/lee/w9/172-screen.jpg), [Purchase balance](candidate/lee/w9/201-screen.jpg), [Log](candidate/lee/w9/175-screen.jpg)"
    },
    "M5": {
      "s": "An acorn bought for fourteen marks raised critical chance. A turning upgrade offered a practical alternative to a longer glide.",
      "w": "Early marks came easily. The pilot gave little reason to weigh more healing against the next equipment purchase.",
      "e": "Astra · [N069](candidate/ward/natural/069-screen.jpg)–075,124–127,132<br>Sol · [Inventory](candidate/lee/w9/062-screen.jpg), [Fitting](candidate/lee/w9/198-screen.jpg), [Balance](candidate/lee/w9/201-screen.jpg), [Fall fee](candidate/lee/w9/090-screen.jpg)"
    },
    "M6": {
      "s": "One player reached level three, the other level two. Both changed the board in the time available.",
      "w": "Most visible gains came from hand-ins. Recovery spent a large share of one run with no new combat decision.",
      "e": "Astra · [N015](candidate/ward/natural/015-screen.jpg)–016,058,120–124,193,238–244<br>Sol · [Level-up](candidate/lee/w9/177-screen.jpg), [Patch selection](candidate/lee/w9/205-screen.jpg), [Cutoff](candidate/lee/w9/219-cutoff.jpg)"
    },
    "M7": {
      "s": "A ram draws a readable lane. Fan knockback and a directional warning give the player a response.",
      "w": "Against three flying bodies the dangerous attack was hard to identify. The test did not establish how many could actually strike together.",
      "e": "Astra · [N107](candidate/ward/natural/107-screen.jpg),120–123, [A roots04](candidate/ward/assisted/roots04.jpg),camp09–14 and log<br>Sol · [Pack](candidate/lee/w9/066-screen.jpg), [Warning](candidate/lee/w9/074-screen.jpg), [Fan hit fixture data](candidate/lee/desktop/trace.ndjson)"
    },
    "M8": {
      "s": "Board speed changes what a jump can reach. A player salvaged a bad landing by running back up the slope.",
      "w": "Releasing the stick still carries speed. An automatic wind catch can turn a small hop into an unwanted ride.",
      "e": "Astra · [N020](candidate/ward/natural/020-screen.jpg),038,169–171,199–208<br>Sol · [Board catch](candidate/lee/w9/019-screen.jpg), [Bridge match](candidate/lee/w9/124-screen.jpg), [Low recovery](candidate/lee/w9/085-screen.jpg)"
    },
    "M9": {
      "s": "Drawing the crossbow entered first person. The first click engaged fine aim, the second released it, and swapping back restored third person.",
      "w": "Diagonal travel still costs some camera correction. Neither lane spent long aiming indoors.",
      "e": "Astra · [C fan](candidate/ward/controls/fan.jpg),ranged,toggle,charged,unzoom,third and log, [N014](candidate/ward/natural/014-screen.jpg)–019<br>Sol · [Touch orbit](candidate/lee/w9/023-screen.jpg), [RMB on](candidate/lee/supplemental/range-toggle-1-fixture.jpg), [RMB off](candidate/lee/supplemental/range-toggle-2-fixture.jpg), [State trace](candidate/lee/supplemental/trace.ndjson)"
    },
    "M10": {
      "s": "Flight, territory, dungeon and combat each have an authored musical response. Steps, surfaces, hits and wind have separate cues.",
      "w": "The score measures coverage. Speaker balance, sound weight and audibility in a dense fight remain open.",
      "e": "Astra · [cue inventory](candidate/lee/audio.txt)<br>Sol · [Audio inventory](candidate/lee/audio.txt)"
    },
    "M11": {
      "s": "The eclipse, chime count and unfinished hunts invite another trip. The timed errand could support a faster second attempt.",
      "w": "Forced returns dominated the sample. Neither player established three voluntary return trips or a lasting weather cycle.",
      "e": "Astra · [N094](candidate/ward/natural/094-screen.jpg),119,124,218, [O win](candidate/ward/oda/win.jpg)<br>Sol · [Eclipse](candidate/lee/w9/087-screen.jpg), [Shrine listing](candidate/lee/w9/091-screen.jpg), [Calls](candidate/lee/w9/210-screen.jpg)"
    },
    "M12": {
      "s": "One reviewer wanted another zone after the boss and final flight. The other wanted another ride after the opening.",
      "w": "Only the first gave an after-boss answer. That reviewer used two separate boosted starts and still wanted less time correcting course.",
      "e": "Astra · [F battle55](candidate/ward/finale/battle55.jpg)–84,132, [O ride2](candidate/ward/oda/ride2.jpg)–11,win, [N140](candidate/ward/natural/140-screen.jpg)–151<br>Sol · [Run cutoff](candidate/lee/w9/219-cutoff.jpg), [Boss sample](candidate/lee/desktop/crown-boss-step-7-fixture.jpg)"
    },
    "A1": {
      "s": "The pilot’s goggles, scarf and buckle hold up close. A drawn crossbow changes the profile as clearly as the fan.",
      "w": "Play mostly shows a familiar coat from behind. A worn charm is harder to verify on the figure.",
      "e": "Astra · [N003](candidate/ward/natural/003-screen.jpg),126,166, [C fan](candidate/ward/controls/fan.jpg),ranged<br>Sol · [Character](candidate/lee/w9/063-screen.jpg), [Field close view](candidate/lee/w9/023-screen.jpg)"
    },
    "A2": {
      "s": "The stance widens at takeoff. Fabric and lean still signal momentum after the landing.",
      "w": "A foot extended past the rail. Climbing a steep bank can look like level running.",
      "e": "Astra · [N034](candidate/ward/natural/034-screen.jpg),098,135–136,204–208<br>Sol · [Fall](candidate/lee/w9/017-screen.jpg), [Catch](candidate/lee/w9/019-screen.jpg), [Ramp](candidate/lee/w9/159-screen.jpg)"
    },
    "A3": {
      "s": "The fan opens with the arm. A successful counter lifts the target and gives the swing a visible consequence.",
      "w": "Repeated arcs run together in a crowd. Neither sample settled hit-stop timing across weapon classes.",
      "e": "Astra · [N120](candidate/ward/natural/120-screen.jpg)–123, [E ram3](candidate/ward/extra/ram3.jpg)–6, [C charged](candidate/ward/controls/charged.jpg), [A roots04](candidate/ward/assisted/roots04.jpg)–07<br>Sol · [Swing](candidate/lee/w9/147-screen.jpg), [Fixture trace](candidate/lee/desktop/trace.ndjson)"
    },
    "A4": {
      "s": "The flying herd, Tollkeeper and chained creature are readable at a glance. The biggest fights have clear points to aim at.",
      "w": "Some rare silhouettes depend on a tint or a name. Distant raiders share a common outline.",
      "e": "Astra · [N108](candidate/ward/natural/108-screen.jpg),119, [E gold](candidate/ward/extra/gold.jpg), [A toll03](candidate/ward/assisted/toll03.jpg),camp06, [F battle71](candidate/ward/finale/battle71.jpg)<br>Sol · [Cragram](candidate/lee/w9/145-screen.jpg), [Gleamling and Zephyrlings](candidate/lee/w9/066-screen.jpg), [Sentinel fixture](candidate/lee/desktop/sentinel-deep-start-fixture.jpg)"
    },
    "A5": {
      "s": "The ram shows the approach to a charge. Harrow and Zephra move differently enough to change the job mid-fight.",
      "w": "Attacks overlap in a close pack. Particles or leaves can hide the end of a small enemy’s motion.",
      "e": "Astra · [N109](candidate/ward/natural/109-screen.jpg)–110,120–123, [E ram3](candidate/ward/extra/ram3.jpg)–6, [F battle59](candidate/ward/finale/battle59.jpg)–79<br>Sol · [Ram](candidate/lee/w9/013-screen.jpg), [Forest](candidate/lee/w9/080-screen.jpg), [Boss fixture trace](candidate/lee/supplemental/trace.ndjson)"
    },
    "A6": {
      "s": "Oda, Maren and Tam are distinct up close. Their costumes say what they do for a living.",
      "w": "Facial proportions repeat. Background residents lose some of their differences at ordinary distances.",
      "e": "Astra · [N006](candidate/ward/natural/006-screen.jpg),045,059,064,081,241<br>Sol · [Oda](candidate/lee/w9/006-screen.jpg), [Maren](candidate/lee/w9/171-screen.jpg), [Tam](candidate/lee/w9/191-screen.jpg)"
    },
    "A7": {
      "s": "Oda looks away from the rider toward the line. A market worker walks by carrying a tray.",
      "w": "Long exchanges settle into similar standing poses. The most important workshop actions are sometimes described in dialogue.",
      "e": "Astra · [N006](candidate/ward/natural/006-screen.jpg)–011,151,159–164,212–221<br>Sol · [Tam at bench](candidate/lee/w9/213-screen.jpg), [Passing worker](candidate/lee/w9/186-screen.jpg)"
    },
    "A8": {
      "s": "The rider braces on the plank. Mossback’s passing bulk makes the scale of the sky tangible.",
      "w": "The view from below hides his face. Neither reviewer rode on his back through a full circuit.",
      "e": "Astra · [N020](candidate/ward/natural/020-screen.jpg)–024,076–077,100–102,188–192<br>Sol · [Board pose](candidate/lee/w9/019-screen.jpg), [Carp](candidate/lee/w9/052-screen.jpg), [Mossback passes overhead](candidate/lee/w9/182-screen.jpg), [Mossback fixture](candidate/lee/supplemental/visit-mossback-fixture.jpg)"
    },
    "U1": {
      "s": "One warm button beneath a paper kite gives the opening a clear action. The same shape hangs over the road at Begin.",
      "w": "The drag invitation is faint. The illustration competes for space with the title in portrait.",
      "e": "Astra · [N002](candidate/ward/natural/002-screen.jpg)–003<br>Sol · [Portrait load](candidate/lee/w9/001-title.jpg), [Ready portrait title](candidate/lee/portrait/title.jpg)"
    },
    "U2": {
      "s": "A painted tower and sun establish the light of the playable scene. A short line gives the kite a purpose before the first turn.",
      "w": "Stage labels give little sense of time left. Cold starts used a local server.",
      "e": "Astra · [N001](candidate/ward/natural/001-title.jpg)–002<br>Sol · [Portrait load](candidate/lee/w9/001-title.jpg), [Landscape load](candidate/lee/landscape/loading.jpg)"
    },
    "U3": {
      "s": "The center is usually clear enough for a rider or a target. The compact tracker gives a destination and a next action.",
      "w": "Five menu controls stay up. Travel, event and discovery text can all demand attention at once.",
      "e": "Astra · [N019](candidate/ward/natural/019-screen.jpg),087,120,197,227<br>Sol · [Safe travel](candidate/lee/w9/023-screen.jpg), [Fade example](candidate/lee/w9/032-screen.jpg), [Event stack](candidate/lee/w9/048-screen.jpg)"
    },
    "U4": {
      "s": "Both orientations fit seven combat actions. Main diameters measured 82 and 86 CSS pixels, with secondary controls at least 44.",
      "w": "The landscape menu icons measured 38. Real thumb reach, cutouts and accidental activations still need a phone.",
      "e": "Astra · [C port](candidate/ward/controls/port.jpg),land,fight,log.ndjson<br>Sol · [Portrait](candidate/lee/w9/003-screen.jpg), [Landscape](candidate/lee/landscape/fresh.jpg), [Landscape touch map](candidate/lee/phone/map-touch.jpg), [Landscape measurements](candidate/lee/phone/trace.ndjson), [Portrait measurements](candidate/lee/portrait/trace.ndjson)"
    },
    "U5": {
      "s": "The hotbar puts keys beside actions. Map, status and menu access leave the sight clear.",
      "w": "Small icons can take a second look. Chat needs a panel and the early hotbar has little party information.",
      "e": "Astra · [A desk](candidate/ward/assisted/desk.jpg),toll03, [C ranged](candidate/ward/controls/ranged.jpg),charged<br>Sol · [Initial HUD](candidate/lee/desktop/fresh.jpg), [Boss HUD fixture](candidate/lee/desktop/crown-boss-step-7-fixture.jpg)"
    },
    "U6": {
      "s": "The minimap orients a walk across the road. The direction of a crossing is usually easy to see.",
      "w": "Substantial descents can leave an almost empty circle. Nearby but inaccessible decks remain ambiguous.",
      "e": "Astra · [N021](candidate/ward/natural/021-screen.jpg)–029,035,139–148<br>Sol · [Road layout](candidate/lee/w9/034-screen.jpg), [Local threat](candidate/lee/w9/066-screen.jpg), [Fall minimap](candidate/lee/w9/085-screen.jpg)"
    },
    "U7": {
      "s": "A drawn chart separates three altitude bands. Each route shows the crossing type and elevation profile.",
      "w": "Pins bunch together at full extent. Wind travel needs both a list and a selected shrine.",
      "e": "Astra · [N088](candidate/ward/natural/088-screen.jpg)–091,172–173<br>Sol · [Layer map](candidate/lee/w9/090-screen.jpg), [Crossing itinerary](candidate/lee/w9/091-screen.jpg), [Blocked travel](candidate/lee/w9/094-screen.jpg)"
    },
    "U8": {
      "s": "The character sheet combines a figure, level progress and equipment. Inventory separates materials from food.",
      "w": "Empty slots dominate a fresh bag. Several icons look alike without inspection.",
      "e": "Astra · [N070](candidate/ward/natural/070-screen.jpg)–072,126–127<br>Sol · [Pack](candidate/lee/w9/062-screen.jpg), [Character](candidate/lee/w9/063-screen.jpg), [Landscape character fixture](candidate/lee/landscape/character-fixture.jpg)"
    },
    "U9": {
      "s": "A completed handoff changed the objective immediately. The journal preserved detail when the compact line faded.",
      "w": "A final turn-in can still display a complete-looking count. The route line contradicted the road carrying the rider.",
      "e": "Astra · [N124](candidate/ward/natural/124-screen.jpg)–125,188–191<br>Sol · [Journal](candidate/lee/w9/061-screen.jpg), [Hidden tracker](candidate/lee/w9/058-screen.jpg), [Next crossing](candidate/lee/w9/140-screen.jpg)"
    },
    "U10": {
      "s": "The market supported buying, equipping and selling. Journey and Battle kept useful history.",
      "w": "A service closed the shop, while a trinket left another purchase live. Calls were quiet for the early explorer.",
      "e": "Astra · [N069](candidate/ward/natural/069-screen.jpg)–075,244–246<br>Sol · [Calls](candidate/lee/w9/173-screen.jpg), [Buy detail](candidate/lee/w9/198-screen.jpg), [Postpurchase](candidate/lee/w9/199-screen.jpg)"
    },
    "U11": {
      "s": "The prompt attaches a verb to an interaction. Riders can pick out a landing distance while moving.",
      "w": "The first brake cue was late. Direction changes made recovery prompts hard to act on.",
      "e": "Astra · [N020](candidate/ward/natural/020-screen.jpg)–030,162–164,188<br>Sol · [Ram instruction](candidate/lee/w9/008-screen.jpg), [Catch](candidate/lee/w9/017-screen.jpg), [Reroute](candidate/lee/w9/089-screen.jpg)"
    },
    "P1": {
      "s": "Painted signs and merchandise survive a close approach. Late encounter fixtures include detailed machinery, chains and moving locks.",
      "w": "Some outlying caps and exposed steps are spare. The independent samples covered little of the interiors.",
      "e": "Astra · [N075](candidate/ward/natural/075-screen.jpg),087,198, [F battle64](candidate/ward/finale/battle64.jpg)<br>Sol · [Stall](candidate/lee/w9/213-screen.jpg), [Underglow](candidate/lee/w9/085-screen.jpg), [Keel fixture](candidate/lee/supplemental/keel-boss-start-fixture.jpg)"
    },
    "P2": {
      "s": "Red paper and gold connect the opening to the last ride. The wharf and workshops share the same weathered finish.",
      "w": "One broken line was easier to find by its prompt than by sight. Foliage near the eye shows stippling.",
      "e": "Astra · [N002](candidate/ward/natural/002-screen.jpg),087,116–118, [O win](candidate/ward/oda/win.jpg)<br>Sol · [Boardwright](candidate/lee/w9/191-screen.jpg), [Map](candidate/lee/w9/059-screen.jpg), [Dither](candidate/lee/w9/100-screen.jpg)"
    },
    "P3": {
      "s": "Turning all the way around Westgate still reveals lamps, a bridge and scenery. The skyline works in several directions.",
      "w": "Under the market, timber can fill the screen. Broad rock and grass planes are visible from below.",
      "e": "Astra · [A orbit0](candidate/ward/assisted/orbit0.jpg)–315, [N140](candidate/ward/natural/140-screen.jpg)–144,233<br>Sol · [Orbit sides](candidate/lee/w9/009-screen.jpg), [Reverse](candidate/lee/w9/023-screen.jpg), [Underside](candidate/lee/w9/041-screen.jpg)"
    },
    "P4": {
      "s": "Both players got back onto solid ground. Recovery from a plunge into the cloud sea worked.",
      "w": "Both walked into or behind a market tread on a plausible route. A rail could leave a foot unsupported.",
      "e": "Astra · [N030](candidate/ward/natural/030-screen.jpg),098,135–136,138,141–144<br>Sol · [Ramp side](candidate/lee/w9/159-screen.jpg), [Board crossing](candidate/lee/w9/124-screen.jpg), [Fall recovery](candidate/lee/w9/108-screen.jpg)"
    },
    "P5": {
      "s": "Both first sessions kept accepting input across falls and panels. The separate assisted logs show no widespread runtime failure.",
      "w": "A recovered player can face another pursuit. A quarter-hour sample says little about very long sessions.",
      "e": "Astra · [N030](candidate/ward/natural/030-screen.jpg)–038,141–149, logs A C E F O<br>Sol · [Shrine return](candidate/lee/w9/118-screen.jpg), [Cutoff](candidate/lee/w9/219-cutoff.jpg), [Fixture trace](candidate/lee/supplemental/trace.ndjson)"
    },
    "P6": {
      "s": "Desktop-hosted portrait samples reached a median reported 60 fps. Astra recorded 242 median draws and 1,787,803 median triangles over 29 samples.",
      "w": "Browser counters on a reused host cannot establish real handset pacing. Battery, thermal and memory pressure remain open.",
      "e": "Astra · A log.ndjson camp00–14,death0–13<br>Sol · [Desktop stats](candidate/lee/desktop/trace.ndjson), [Supplemental stats](candidate/lee/supplemental/trace.ndjson)"
    },
    "P7": {
      "s": "Each lane saw recovery from a lethal hit. A boosted fight reached homecoming and a separate ride produced the ending.",
      "w": "Neither lane played the full campaign from a fresh title. The targeted quest simulation passed but the full run stranded its pilot at chapter eight.",
      "e": "Astra · [A death0](candidate/ward/assisted/death0.jpg)–9, [F battle129](candidate/ward/finale/battle129.jpg)–142, [O ride2](candidate/ward/oda/ride2.jpg)–11,win · [suite](candidate/suite.log)<br>Sol · [Fall return](candidate/lee/w9/108-screen.jpg), [Death fixture](candidate/lee/ending/death-fixture.jpg), [Restart fixture](candidate/lee/ending/recovered-fixture.jpg), [Ending fixture](candidate/lee/ending/zone-complete-fixture.jpg), [Targeted QA](candidate/lee/mainquest-qa.log)"
    }
  },
  "verdict": "Sky Reach is a fun solo MMO zone when flight gives a relationship a consequence. The delivery run and Oda’s return are the clearest reasons to keep playing. It reaches the polished indie bar for art, identity and the town. A misplaced takeoff or a bad approach to the wharf can still consume minutes that should belong to adventure. One lane saw the ending in pieces, so confidence in the whole journey is lower than confidence in these moments. A nine remains unearned.",
  "top_strengths": [
    "The first interaction and the last flight tell the same story. Oda’s paper kite teaches the player how to help someone else fly.",
    "Flight is a way to keep a promise. The delivery timer gives the rider a reason to understand the shortcuts and pick a landing.",
    "Kitewick earns time on foot. A single street links characters who make, sell, fit and commission what the player uses in the air.",
    "The boss changes the player’s job. A sword fight becomes a rescue that needs precision fire, and the rescue changes the flight home.",
    "Light makes altitude legible. A trip below the road reveals routes and settlements that were visible from above."
  ],
  "top_gaps": [
    "Keep the first flight on course. Both riders followed a plausible departure into a fall. Let an early launch join the road and teach stopping before the first miss.",
    "Preserve the destination after a slip. A brief change of altitude should leave an understandable path back to the intended crossing.",
    "Make the Lanternwood shrine a place of safety. Give the player a clear walk to the bridge and a reliable way to leave after a fall.",
    "Let the player enter a glow bridge from the path they are already on. The first few metres should teach its heading before precision is required.",
    "Fix the sides of the market stairs. The correct quest marker still led two players into the lower face of the same structure.",
    "Protect the most urgent combat cue. A forest group should announce which enemy is dangerous, and the Crown should identify the exposed collar.",
    "Turn a nearby happening into a decision the player can act on. Keep the card still long enough to touch and explain a missed reward.",
    "Give the passenger on the new road a readable arrival. A pilot who reaches the pennant fast can miss the person the road was for.",
    "Make the middle of a failed trip worth exploring. A visible chime, a local errand or a resident in trouble should reward a detour, especially on repeat visits.",
    "Show what a purchase did. Distinguish wearing, switching, buying a spare and recovering a sale. A fitting should leave the player able to compare the other option."
  ],
  "fix_first": [
    "Neither lane gave a polish row 0–2. The following concrete failures take priority regardless of the averages.",
    "Walk against the west ramp from its side. A player following the objective can end up beneath a tread. See Astra N098 and Sol 159.",
    "Take the completed road hands off. The chart calls for a 173–208 m detour while the plank is already going to the right place. See Astra N188–190.",
    "Fall from the Lanternwood approach and open the map on waking. Sol 094 shows the refusal. The new portrait fixture isolates it from hostile attacks.",
    "Run the full story travel simulation. The archived run lost the Hesk leg after a jump beside the bridle, even though the focused quest check passed.",
    "Hold the Starfall target while the status strip fades. N201–202 record the missed tap. During the boss rescue, replace the obsolete Harrow command with the active collar."
  ]
}
```

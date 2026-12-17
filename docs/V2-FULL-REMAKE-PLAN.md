# Sky Reach V2 · Bring the wind home

**Full remake plan for Project Wildshard · 16 December 2026**

**Status** · A guided portrait journey now completes all ten chapters from fresh storage. V1 remains at `ad83760`. The design target is **9/10**. An independent score is still open. See the [35 implementation tasks](#9-implementation-checklist) for progress and [NEXT.md](../NEXT.md) for the latest handoff.

**First review, 16 December** · Jake chose **Handoff**, **Deep Carve**, **Keep My Turn** and **Gold against plum**. These are the gameplay and art defaults. Reopen the [playable comparison](https://wildshard-sky-reach-v2.raynos.chatgpt.site/?trial=launch#compare) to try the alternatives. The full rationale follows in the [first session](#first-playable-comparison-session).

**Overnight build, 17 December** · [Play your story](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/) or [pick one of 37 starting points](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#compare). [Follow the red kite](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#westroad), [Windfall lookout](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#lookout), the [Great Bell](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#belfry) and [Grask’s two openings](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#iron) each have a playable version and a film with sound. Trials use temporary saves. Your character keeps the story in this browser. We’ve built the first drop, the road that carries a passenger, the sailing town, both moving-deck transfers and the journey home. The [portrait run](look/PLAYTEST.md#continuous-journey-by-touch) used touch events and read-only state to steer. On the pinned `924f448` run, the driver lost the browser connection, selected Continue once and finished at 520/520 HP without save edits or item grants. Human navigation, physical phone performance and the final review remain open.

## Plan contents

| Where to start | Sections |
|---|---|
| Understand the game | [The pitch](#bring-the-wind-home) · [Proven defaults](#decisions-to-borrow-wholesale) · [Wildshard goal](#1-what-wildshard-gets-from-this-room) · [Fly a road](#2-the-verb-that-connects-the-zone) · [First 15 minutes](#3-first-play-minute-by-minute) · [Ten chapters](#4-the-whole-campaign) |
| Design a scene | [The launch of Kitewick](#the-launch-of-kitewick) · [Kitewick](#5-people-who-use-the-sky) · [Movement and combat](#6-the-next-ten-seconds-of-play) · [Art, sound and interface](#7-one-art-direction-from-loading-to-landing) |
| Start building | [Jake’s first playable comparisons](#first-playable-comparison-session) · [Milestones](#8-build-order) · [Implementation checklist](#9-implementation-checklist) · [Saves and retries](#10-progress-and-recovery) |
| Compare and verify | [Why the leaders stayed near seven](#why-the-leaders-stayed-near-seven) · [Wildshard research](#11-research-and-evidence) · [Eight siblings](#what-the-other-eight-rooms-teach) · [R1 audit](#current-build-audit) · [Graphics workflow](#graphics-workflow) · [Ten PlayStation studies](#12-playstation-studies) · [Review checklist](#review-checklist) |

## Bring the wind home

**You learn to fly a paper kite. Then you use the same move to fly your hometown.**

Oda is losing a fight with a knot. “Hold this.” You lean into the wind. A patched kite lifts above Westgate. On the other side of two rope bridges, someone has used that same funny knot on a rope as thick as a tree.

Hours later the wind stops. For the first time you hear somebody hammering on the other side of Kitewick. Three blows. An answer from the dock. Maren slots her staff into the paving. Its little bells are the first things in Kitewick to move.

Every roof in the village opens.

The long market awnings turn out to be one folded sail. The bell tower is its mast. Those enormous knots are the bridle. Through the gaps between the floorboards you see the stone island drop away. Tam is still at his workbench. The plane slides off it.

**Kitewick is a kite. You're holding the line.**

Push off the bell tower on your board. Dive under Old Mossback's fin, climb the wake and bank toward the warm air above the Belfry. The line comes taut, a hundred windows catch the sun in sequence and your entire town banks behind you. You can let go. Turn back, land on the roof of the shop where you bought your boots, run through the square and jump straight from the fountain into the rigging of the Cinder Gull. Somebody you helped hours ago is already up there.

That's the middle of the game.

### The big decisions

1. **Give away flying. Let players earn the power to take others with them.** Own a board in the opening minute. We spent V1's first quarter hour making people ask when the game starts. Spend V2's showing them what a great rider can do.
2. **Let a great flight become a road.** Carve a line between two windsocks. Turn around and see a courier take your shortcut. Later, see an entire rescue crew arrive by it. The glowing roads in this world have authors. By the end someone can point to one and say you made it.
3. **Build a whole RPG around the launch of Kitewick.** Before it flies, every street quietly teaches you how it's built. While it flies, your neighbours become your crew, your shops travel and the sky changes outside their windows. After it lands, take it out again on a different voyage.
4. **Keep the best moment small enough to touch.** Back at Westgate, Oda holds out the string. The player can fly the little kite again. Oda takes the line. For once she's the one asking where to put her feet. Leave the player free to go with her.

**The production priority is the uninterrupted passage from a familiar street to a flying town to an enemy deck and back.** Build that passage first, across all departments. Wind, character acting, combat, art and music have to make the same event happen. The rest of the remake earns that moment and lives with its consequences.

| First crossing | Where flight takes you | A place to come back to |
|---|---|---|
| [![Westgate in V1](media/golden/westgate-road-in-p.jpg)](media/golden/westgate-road-in-d.jpg) | [![Mossback in V1](media/golden/old-mossback-p.jpg)](media/golden/old-mossback-d.jpg) | [![Kitewick in V1](media/golden/kitewick-square-p.jpg)](media/golden/kitewick-square-d.jpg) |

*Existing V1 camera studies. The proposed scenes above have yet to be built.*

## 1. What Wildshard gets from this room

Sky Reach is one of nine standalone experiments in the [cleanroom saga](https://github.com/project-wildshard/shard-showcase/blob/main/docs/plans-jake/CLEANROOM-SAGA/2026-11-26-opus-cleanroom-saga-master-PLAN.md). Its particular question is **can a player read, fight and make friends across a whole vertical world with two thumbs?** The strongest evidence will be a person choosing their own route through moving air, between moving places, to help someone they recognise.

Keep the [zone brief](../ZONE-DESCRIPTION.md), the [platform contract](../README.md), the warmth and wit of the writing, the goggle-wearing Reachwarden, the war fan, hoverboard, long falls, Old Mossback, the Cinder Gull and the Windheart. Keep a single open 500 m cube, four road exits at mid-height, four altitude bands, both dungeons inside it, levels 1–12, ten main and ten side quests, the named hunts, bounties, peaceful discoveries and four happenings. Preserve the option to go somewhere dangerous early.

Rebuild the island approaches, encounter spaces, quest steps, handling, camera, cast, animation, sound, visuals and interface wherever they fall short in play. Keep the TypeScript, three.js and Rapier game single-player and locally saved. Leave the engine, format and live service work to the saga. Bring back playable evidence, tuning ranges, failure cases and the rules a future implementation would have to preserve.

### Decisions to borrow wholesale

Use proven interactions wherever a player already has good instincts. The left column identifies real references and links to the studies. The tradeoffs and defaults are our decisions for Sky Reach. Only two ideas need significant new invention here, a road made by riding it and a hometown you can fly.

| Reference | Default for Sky Reach | What we give up |
|---|---|---|
| [Granblue Fantasy: Relink](#12-playstation-studies) · action and staging | Immediate movement, readable anticipation, crisp contact, quick recovery. Let the fan carry a basic chain, a dodge and one well-timed reversal. Allies talk while we move. | Long compulsory animations, an elaborate starter rotation and repeated stops for dialogue. |
| [Marvel’s Spider-Man 2](https://blog.playstation.com/2023/09/15/marvels-spider-man-2-hands-on-report-gameplay-details-on-symbiote-powers-combat-ps5-features-and-more/) · traversal | Chain a dive, a current and a launch without a mode menu. Assist the catch generously. Reward experts for the speed and angle they carry out. | Full flight simulation. The interesting choice is where to leave a current. |
| [Final Fantasy XIV](https://na.finalfantasyxiv.com/lodestone/topics/detail/8fe819184fa9f441fe018c134584e3bd75a7a4d1) · revisiting a zone | Familiar quest grammar, clear jobs and unlocks that change the geography of the return trip. Progress from solo flight to leading traffic to guiding the town. | Holding the board until a collection is finished. This is the deliberate departure from the reference. |
| [Horizon Forbidden West](https://blog.playstation.com/2021/11/22/horizon-forbidden-west-an-authentic-world/) · communities | A settlement organised around work. The sailmaker's table, drying lanes and cloth loft explain the shape of a street. Give the cast jobs on both sides of launch. | Interchangeable crowds and a separate management screen. |
| [Ghost of Tsushima](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/) · direction | Share the wind between scenery, cloth, navigation and characters. Let the environment point first. Keep optional explicit guidance. | Unrelated effects competing for attention and permanent racing hoops. |
| [Final Fantasy VII Rebirth](https://ffvii.square-enix-games.com/en-gb/games/rebirth/world) and [Monster Hunter: World](https://blog.playstation.com/archive/2017/12/07/6-things-you-need-to-know-for-monster-hunter-worlds-ps4-open-beta-out-this-weekend/) · regional play | Use the same terrain for travel, local work and a hunt. Know the shortcut, arrive above the target, turn its charge into a way through the fence. | A parallel progression system for every diversion. |
| [Gravity Rush 2, Genshin Impact and Rift Apart](#12-playstation-studies) · clarity at speed | Recognisable undersides, distance grouped by colour and continuous handoffs into combat. Keep the horizon steady and the landing readable through effects. | Equal detail at every depth, camera somersaults and frequent cuts. |

**When in doubt**, take the familiar version of a menu, revival, shop, quest log, party call or dodge. Spend the saved animation, engineering and writing time on the instant that person from the shop flies past and catches you.

### What 9/10 means

[Round 1](REVIEW-R1.md) scored **5.84**. Both reviewers stopped at **2/5 windglass after about 15 minutes**. Neither got to play the best part of the game in that time. The [R1 brief](BORROW-R1.md) projects 6.8. Its fixes are the floor. The [three strongest latest reviews](#why-the-leaders-stayed-near-seven) have no measured score above 8. Copying the highest mark in each row would average 7.34. Our bet is that making one wonderful thing change an entire zone can lift ordinary minutes too. Walking into Tam's shop means something different once you've stood on its roof above the clouds.

Use the [same 56 criteria](https://github.com/project-wildshard/shard-showcase/blob/main/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md). Aim for **9.0 overall**, averaging six equally weighted categories. Proposed safeguard against hiding a weak area is **at least 8.5 in each**. The review owns the score. All new designs, timings, sample sizes and additional thresholds below are proposals to test.

| Category | R1 | A player should be able to do this |
|---|---:|---|
| Graphics | 6.3 | Recognise an island from below, fly up to it and find the same care in a shopkeeper's hands as in the skyline. |
| World | 6.5 | Notice a route, try it, fail into another adventure and return by a better line. |
| MMO feel | 5.5 | Meet a person on the road, change their plans, then see the result at home. Enjoy a rematch with the same equipment. |
| Animation | 5.9 | Read a ram, a change of wind and the instant the board takes weight with sound and HUD off. |
| Interface | 5.5 | Leave a menu, turn the phone and pick up the route or fight without hunting for a control. |
| Polish | 5.3 | Play from a cold start through Oda's last line, including deaths, interruptions and Continue, without assistance. |

## 2. The verb that connects the zone

**Fly a road.** In V1, you find lines of blue in the sky and ride them. In V2, you discover how they got there.

### What the player does

**Catch.** Open the reed fan beside a launch pennant. Its long thread catches the tail of the board. A windsock across the gap fills and lifts. Go when ready. On a phone the same hand that steers a board steers the kite during loading and leads the village in flight. The other thumb can look back. No rope inventory, knot minigame or extra steering mode.

**Carve.** Climb the generous arc through apple blossom or drop beneath a turning waterwheel. The loose thread draws a gold curve behind the rider. Climbing too steeply makes it go slack. Spend height to gather speed and hear the hum rise as it comes tight. Let go of the stick and ride the main current. Lean out of it to find a faster line.

**Pass it on.** Fly through the receiving streamers. The near end rings first. A little wave of tight cloth runs away from you, around the keel and out of sight. A second bell answers. Look back and see cyan travel down the curve you just flew. Dell's baskets come over the ridge one after another. The last one still has his goat in it.

**Live with it.** Come back on foot an hour later. Hear the bells overhead, look up and find Brisa using the road you made. Her post now arrives before the ferry. A new landing on the quiet side of the mill becomes a good place to meet the merchant balloon. Lead a different route on the next shipment to change who can use it.

### Give the line rules the world can afford

- **The player's gesture survives.** Use pairs of authored landings with several navigable channels between them. Record a sparse curve through the gates the rider actually passed, preserve the apex, side and dive, then smooth within the available clearance. A rider can recognise their own turn from the ground. Expose a reachable beginner path through all required links.
- **Width has meaning.** A tight channel fits a board, a generous one can take baskets or a skiff. Show the difference with two sizes of pennant and the waiting traveller. A tight road never sends a ferry through a keyhole. Optional fast post and freight choices can coexist on different spans.
- **Keep the open sky.** Any ordinary flight still works. Only taking a tagged line starts a road. Losing it reveals a lower landing and the next launch. An existing road keeps working until the replacement connects and the last passenger clears. A completed route persists, shows on the chart and can be flown again.
- **Only the big kite needs a broad corridor.** A pilot flies ahead between high or low signal sails. The helmspeople take the bridle as each leg fills. The whole village follows a corresponding safe sweep, with a slow bank and a trailing shadow. It never attempts to follow a board through the wheel. Leave for a hunt and the crew moors at the next stop.

### Millstone is the first place you see the whole trick

Recover the split vane from the [earlier Sky Reach design](#where-the-idea-came-from). Fan the orchard sail and the mill starts to turn. Its wheel lifts the baskets to launch height. Draw the broad road toward Kitewick and watch the load leave. Can you cut through the hollow keel and beat it there? Dell is waiting at the far end with his back to you. If you win, he jumps.

Turn the vane back from the far side. This time carry the thin line through the hollow for the post and reach the high cache. A slower permanent way remains open for freight. The fan has redirected the air, the board has shaped the route and another person has used it. Do this with a real passenger, moving light and both ends in sight before building more switches.

## 3. First play, minute by minute

**Give the player Tam's Plank for good in the first minute.** The five slivers make the board capable of carrying a line. The board itself already rides, brakes, dives, catches and crosses glow spans. Someone who ignores the story can leave Westgate and go flying. Someone who walks gets the original bridges, the orchard, the ram duel and Maren's welcome.

| Time | The first uninterrupted adventure |
|---|---|
| Loading to control | A little paper kite strains against a thumb. Move it and the string sings. As soon as the live scene is ready, the paper fills the same part of the frame in Oda's hand. A fast load goes straight to her. The story begins on **Begin your journey**. |
| 0–1 | “Hold this.” Lean the kite into the wind. A huge moving shadow eclipses the orchard. Brisa drops out from under it, skims the second bridge and kicks a spare board up the bank to you. Oda hands over the reed fan. Stand on the board and the kite carries you off the lip. The roofs of Kitewick appear below its tail. |
| 1–3 | Follow Brisa low under the bridge or take the easy way over the trees. A gust dies. The kite drops into a ram's horns. Land on a wide shoulder, sidestep its stamp and turn it with the fan. Its skid shakes a hundred apples out of one tree. Pick up the kite. A second duel is available by the fence. Walkers meet the same herd from the gate. |
| 3–5 | A ferry bell sounds below. Race its shadow across a real board-only span into town or walk the rope bridge. A lower net catches a missed turn here. See the sailmakers fold an enormous piece of cloth into what looks like a roof. Maren directs you to the sound of Tam's plane. He recognises his loan board. “Brisa gave it away again?” |
| 5–8 | At Tam's, choose a patch. Ride to Goatfell. Two slivers sing on broken lines. Three wisps inflate, puff and tumble to ground within fan reach. Turn a puff into the next one. Each eligible kill credits at least one even over cloud. Five hunted slivers or previous finds work too. No repeated spawn, purchases or lucky roll. |
| 8–12 | Tam seats the five slivers. A thread of light runs right through the wood grain and past your heel. Take the Kite Run, catch the pennant by the yard and draw your first short road back across the gap. A waiting rider follows your curve and overtakes you up the spiral. The wind continues into the climb to Pim. |
| 12–15 | Arrive at the lookout beside that rider. The Cinder Gull's red sails pass across Old Mossback. Then, flag by flag, the wind goes out all the way down the valley towards you. The rider catches their hat just as the last note dies. Pim quietly folds his spyglass. You can dive after the raiders, return by your new road or stop at the shrine. |

**Freedom at the entrance.** Put Oda, Brisa and the handoff on the safe side of the first drop. Grant the kit before the launch, including skip and walk-away paths. Let the Warden step off. Stage the optional low crossing beneath the second span and the duel on its far shoulder. The ordinary road stays safe from ranged fire and Butterhorn. First contact with the herd earns the required combat experience through a clean reversal or a win. Keep stronger Gust for Ilse. Make later falls into cloud matter.

**The eye gets there first.** From the first step the player should be able to point to their village, an impossible red sail and the gap between two banks of cloud where something just moved. Save the first full sight of the whale for the lookout, the first full sight of his eye for the Belfry and the first time he swims level with the square for launch.

## 4. The whole campaign

The ten existing chapters now tell a story about who gets to use the wind. Harrow would concentrate it in one ship. The Warden learns to spread it into a network that can carry a community. Each Chime restores part of Zephra's melody and gives the Warden a bigger responsibility. Let us hear her before we know who's singing.

| Quest | Remade play | What remains afterwards |
|---|---|---|
| 01 · A Step Into Sky | Oda's kite, Brisa's plank, the ram and the first flight or walk to Maren. | A board for life and a question about those enormous ropes. |
| 02 · A Board of Your Own | Gather the heart, fit a chosen patch, thread Tam's first line and take a passenger across the gap. | Other people can now fly the roads you leave behind. Tam keeps the matching offcut. |
| 03 · The Wind Is a Road | Follow the rider up to Pim. See the wind fail. Try the optional freight and courier fork at Millstone. | The first link carries traffic past the start of your journey. |
| 04 · Teeth of the Gale-Thief | Raiders peel off the passing ship. Defend the landing or turn their own sail against them. Ilse teaches the stronger Gust. Corwin's dock practice teaches moving targets and the three brass fasteners seen later. | The new kit changes earlier encounters. A rescued crew member reports to the dock. |
| 05 · The Keel Chime | Walk beneath ground previously crossed. Divert air through the Rootvault's three galleries to expose a door, save a trapped worker and open a lift. The Keelwarden braces into the incoming wind. Switch its direction to expose his unguarded side. | **Depths.** Release the keel doors and dive through lit roots to Nan's nets. The lift remains a route back. Its bridle bears the same knot as the square. |
| 06 · Under the Islands | Sight the Sunken Belfry through hanging nets. Steer a descending arc or take the longer ledge. Clear nests by drawing the flock past swinging bells. Strike the last bell yourself. | A pressure wave flattens the cloud sea. An orchard slips below the cloud. A vast shape turns. The Great Updraft rises where the wave meets it. |
| 07 · Riding Old Mossback | Catch his slipstream, skim the fin and land on the shrine island. Give the player a quiet ride before meeting Suli. Repel boarders by cutting their approach or guarding the shrine. | **Tides.** Mossback climbs to Heights Dock. Follow his wake home with the Chime. Lift Kitewick off its stone bed. |
| 08 · The Gale Heights | Sail the town to the saddle. Choose the order. At Ember defend the crew setting a tow. At Gale ride through crosswinds to guide the fleet. At Echo follow a call through cloud and recognise the false answer. | Each opens a sector of the wall and brings a crew aboard. The last determines which side of the Gull the town comes alongside. |
| 09 · The Cinder Gull | Launch from the moving market onto the Gull's rigging, swing a yard to make a gangway, break a deck blockade, silence the gun deck and descend to Grask. Make his anchor catch a ring and haul open the hold's louvers. | **Gales.** The hold exhales. Ride out past the decks you just fought through and join the Gale Road. Keep a return route for missed discoveries. |
| 10 · The Storm Crown | Tune the Windheart, face Harrow, free Zephra, turn a gale and fly home. Lead the town back into its cradle, then take Oda flying. | The restored current stays. Travellers use it, the square fills with kites, and the last line and victory card reflect the journey. Continue opens this world. |

### The launch of Kitewick

**The discovery starts on the first walk through town.** Tall houses lean in pairs. Every street runs toward the same point. Brass rings worn smooth on one side are set into the square. Children use them for a hopping game. From the air the negative space between streets draws a diamond. From underneath, a spar passes straight through the base of the fountain. Give each detail a normal use long before its other job becomes clear.

**The reason to move.** Harrow draws the high winds into her Stormwall. From the Belfry you watch an empty orchard islet slip into cloud, apples first. Kitewick's mooring ropes begin to hang down. Suli remembers when the village travelled in Mossback's wake. Bring the Chime of Tides to the square. Maren orders everyone to take their roofs down. Nobody asks why.

| Beat | What you do | What the whole place does |
|---|---|---|
| The hush | Walk back through the market while the last pennant droops. Find Tam by ear. | The mill spins down. Wind, score and chatter disappear one layer at a time. The sound of three hammer blows travels from street to street. |
| Cast off | Lift the patched kite from the fountain with the same motion Oda taught you. Pull the loose line across the square. | Workers run with it. The whole length of the market rises into a translucent sail. Seen from underneath, a seam made after the ferry raid runs across the sun. |
| Take the weight | Ride out along the tilted bell tower. Cross the whale's wake. Lean into a broad rising stream or dive behind his fin for the lower pull. | The rope loses its slack in a visible wave. First the dock lifts a handspan, then daylight cuts through the square. The town's shadow slides across the old stone wharf. |
| Fly it | Lead the next turn past the Belfry or up through a break in the Heights. Look back whenever you like. Land at home while the crew carries the turn. | Washing trails horizontal, water climbs one side of the fountain and a flock of startled birds returns to the same chimney forty metres higher. The shop bell rings as the floor banks. |
| Broadside | Ride the inclined market street like a ramp. Launch from the fountain, grab the Gull's wake and land on the yard. Miss it and take Corwin's ferry around. | The last open shrine has brought Kitewick alongside. The ship blanks out the sun street by street. Raiders come the other way. The market awning catches the ones knocked loose. |
| Look down | From the rigging, pick out the spot where you bought your first fitting. Drop back to it if you want. | The fight is over a town full of people you can still visit. A stolen banner comes down over the same roof that sheltered you earlier. |

**No forced tour.** Launch waits for the player's tug. The first turn settles at a safe berth. Leave on any leg, shop, take a side road, descend to the old dock or return hours later. Crew finish committed legs, hold at signal sails and cast off again on a call. Keep a skiff, a return current and the map's moving bearing available. The assault begins when the Warden crosses to the Gull. Attacks stay out of essential services.

**Inside the same cube.** Keep the stone island, rope approaches and four zone exits fixed. Build the inhabited timber town on a continuous, detachable lattice. The old wharf under it becomes a second public space, with mooring crews, uncovered cellars, a shortcut to the fishers and departures to the living town. Nothing important vanishes with the square. Keep Anchorhold and both dungeons in the same sky throughout.

**Design the sky around the moving skyline.** Start with the [current layout](../src/world/layout.ts) as a list of places. Redraw the islands and the Gull and whale paths together. Give the village a western launch column, a high saddle where the shrine approaches split, a broad reach alongside the Gull and a homeward descent over the Orchard. Wrap the Underglow in roots and lit balconies. A low route should skim above the Belfry while a high one sees its bell swing through the opening in Anchorhold. Shape nearby cliffs to frame the sails, thin their far sides and fill the space below with playable vertical streets. Preserve density and the height of the fall.

**The engineering bet.** Move one town. Keep the square, shops, residents, walkable decks, furniture and interactions in the same local frame. Use the existing [moving supports](../src/world/zoneMovers.ts) as a starting point. Move the hull on a handful of authored, swept-clear paths with bounded banking. Give the tall cloth and suspended props more freedom than the floor. Inherit velocity once when jumping. Share the same journey state between map, light, audio, wind, witnesses, quest routing and saves. Spend the expensive simulation on things at hand. Distant activity can follow a route and timetable until it draws near.

If the entire timber town is too heavy, fold the residential terraces inward at launch, cluster their far silhouettes and limit the visible interior depth. Preserve a single continuous, walkable market with Tam, Ilse, the fountain and dock. **The player can go back inside the shop while the view through its door is moving.** A film of a town lifting could never deliver that.

### How the routes connect

Arrows show the proposed campaign journey. Players can detour and return when ready. The return trips let players recognise familiar ground from a different height.

```mermaid
flowchart LR
    W[Westgate] -->|Fly or walk the Orchard| K[Kitewick]
    K -->|Board or vent| G[Goatfell]
    G -->|Windglass| K
    G -->|Optional| M[Millstone fork]
    M -->|Courier shortcut| K
    K -->|Glow span and Kite Run| P[Windfall]
    P -->|Return current| K
    K -->|Anchorhold| R[Rootvault]
    R -->|Chime of Depths| B[Belfry]
    B -->|Great Updraft| O[Old Mossback]
    O -->|Chime of Tides via Heights Dock| T[Kitewick sets sail]
    T -->|Lead the town| H[Heights shrines]
    H -->|Gale Road| C[Cinder Gull]
    C -->|Chime of Gales| S[Storm Crown]
    S -->|Lead the town home| K
    K -->|Under the bridges with Brisa| W
```

### The final exam

1. **Harrow owns the rim.** She telegraphs a broad lane with her coat and a sweep of dust. Cross it on foot and punish the recovery, or board around the outside to get there sooner. Tune phase one to 60–150 seconds for a normally equipped level 11–12 player. Measure how long she is reachable and how many clean openings players take before changing HP.
2. **Free Zephra is required.** When Harrow retreats, remove her target and give the screen to Zephra. Three locks whistle the three incomplete phrases. Clear sightlines from the floor, a stable place to draw in first person, an unmistakable silhouette and one open fastener at a time. Rehearse at the dock. If the player sold their last compatible item, provide Corwin's practice kit at the Windheart. Each release shows the curve of her spine, frees motion and restores a note.
3. **The wind answers.** Harrow makes her largest sweep. The freed creature banks her long body, showing the turn. Redirect a vane and let the gale break Harrow's footing. A skilled rider can cut under the rim and meet her on the other side. Finish with a fan reversal or the player's chosen kit. Give the camera two breaths to hold the fall before the home current opens.
4. **Failure has rules.** A visible moving wind wall catches an accidental fall and returns the player to the rim with phase, HP and locks intact. Intentional exits stay available. Death retries the current phase at a clear starting state. Persist completed phases and broken lock identities. On Continue reconstruct one consistent encounter with the matching UI. After victory persist the cleared storm before the flight to Oda. Never reward a lock or boss twice. Outside the arena, reaching the cloud sea still costs marks.

5. **Bring the wind home.** The storm unwinds from the top. The music plays the three Chime phrases together for the first time. Take the bridle or let Maren take it. As the village settles, crews on the fixed wharf catch ropes at the brass rings. Follow Brisa under the second bridge. Oda sees the patched kite, offers her hand and steps onto a plank. She wobbles on the first turn of the road you made. The Warden repeats [Oda's own advice](../src/game/data/npcs.ts), “Keep your feet under you, Warden.” She steadies herself and gets the last line. “I said it was good advice. Never said it was easy.” If you depart early, she waits to fly again.

**Five ten-second portrait tests** from ordinary inputs are the first low crossing, the bell and whale catch, Kitewick taking the wind, the leap from the flying square to the Gull, and Zephra opening the road home. Also record the minutes on either side. A great isolated clip can hide a bad approach.

## 5. People who use the sky

### The party you recognise across a valley

Brisa is the rider who makes the low crossing look easy. She is also terrible at landing with a full bag. Corwin is slow and always there when you miss. Ilse can tell the wind is about to turn because she can feel the stitching in her palm tighten. Give each of them a skill you can see at a distance, a shortcoming you can help with and a moment when they save you.

**Make a rescue reciprocal.** Early, Brisa misses the ferry while showing off. Follow her down and draw a rising line to Corwin's deck. If you carry on, Corwin circles for her and arrives late, with the two still arguing. On the broadside, miss the Gull yourself. If you helped, a familiar red mailbag drops past you, Brisa threads the same turn and you can catch her line straight back to the yard. Otherwise the ferry arrives on its wider loop. Both recoveries are journeys. Neither needs a results panel.

**Spend a whole evening with the crew.** After the story, ring the departure bell and choose who to sail out with. Take Brisa on a mail run through the low markets, Corwin on a salvage voyage through the scattered Starfall or Suli out to meet Mossback's song above the shrines. Give each a distinct route, a place to stop on foot and one encounter that can be solved without fighting. The crew recognise their own street when the town comes back. Use the existing happenings, side stories and moving berths. A player can still leave the town docked and go hunting alone.

### Give Kitewick a working day under a fixed sun

Run the town on arrivals, deliveries and departure bells. Try a five-minute circuit with ten named residents across the Reach changing work posts, including the six regulars in Kitewick. Add a dozen townsfolk with small jobs and a handful of named sky-farers with a route, a speciality and a reason to recognise the Warden. At distance represent a journey cheaply. Up close show a person doing the work.

Follow one roll of sailcloth all the way from Corwin's queue to Ilse's shears to Tam's bench to Brisa's departing board. A customer waits under the awning. A gust makes the apprentice chase a loose end. Maren holds it down with her staff. Build the hand contact, pause, look and shared joke before multiplying the crowd. Allow conversations to pause a job and resume it. Route to the live giver. Essential services stay reachable even during a celebration.

Give each sky-farer an authored voice. A small **Reach** channel gathers calls overheard on the road. One badge for direct replies. Tap “I'll meet you there” and a named rider waits at the right dock. Tap “Go ahead” and see them leave. Expire stale invitations, allow muting, describe these as local characters and protect quest targets from their activity. Their messages refer to actual places and events.

### Prove one public story from end to end

| Stage | What anyone can see | How the world responds |
|---|---|---|
| Warning | Red kites approach the scheduled Anchorhold ferry. A crew member pulls down a white pennant. | A lookout names the threatened crossing. Join by interception, boarding at either berth or staying aboard. |
| Play | Raiders try to tear loose the sailcloth. The timer starts with a reachable crossing. | Defend the crew, drive raiders off the deck or secure cargo at the other end. Keep the event tied to this ferry and its cargo. |
| Cargo saved | Workers carry cloth into the square. | The balloon brings a special weave. Ilse can use it on your next commission. |
| Cargo lost or ignored | The ferry limps home. A ripped market awning and floating parcels tell the story. | A peaceful Orchard salvage run restores the shipment. Crews repair it eventually even if ignored. No story dependency. |
| Recovery | The mended awning carries a seam. A rider mentions the crossing once. | Clear the event, resume normal service and remember the outcome on Continue. No duplicate payout. |

Use this as the richer **Kite Raid**, sharing the ferry with Corwin's side quest. One encounter scores both when eligible. Keep **Starfall** as an aerial collection route with windglass raining across islands, **Mossback Sings** as a moving rendezvous with a quiet listening spot, and **Merchant Balloon** as a travelling workshop with distinctive goods. Show each from afar. Success, expiry and an ignored call all end visibly. Defer new starts through boss and elite engagements, including untargetable intervals. Existing events can resolve quietly and report later.

### Ten side stories with visible endings

| Pair | Return to the same place and notice |
|---|---|
| Ora's chimes and Pim's vistas | Found chimes build a small arrangement in the square. Pim's sketches mark overlooks on a wall, including one unvisited gap. |
| Dell's bells and Fenn's lamps | The herd can be followed by ear. Lit lanterns show a low shortcut beneath the trees. |
| Brisa's Fast Post and Corwin's ferry | Keep the 90-second side quest. Beat Brisa's stated 61-second record and she acknowledges it. A rescued crew flies your patch. |
| Quill's crate and Nan's nets | A discreet unloading point leads to a smuggler's passage. Recovered nets become a visible lower landing. |
| Suli's silk and Hesk's brazier | The paper flock wears reclaimed red silk. The brazier points out a high route home when the wall opens. |

**Reasons to return.** Race personal bests on a stock board or fly an unrestricted exhibition run. Hunt named rares for distinctive equipment and display a trophy at Wick's board. Finish a village kite with the cloth and chime patterns found on optional routes. All three remain playable after Oda. A late side quest can update the celebration on a repeat flight.

**Make marks matter.** Keep one currency. Budget the main route with zero optional purchases and no luck. Check XP, usable gear, tonics and marks after each chapter, including a death and a missed event. Give one affordable meaningful choice in the first session. Try two reversible board fittings at Tam's, one for quick turns and one for longer glides. Keep later boards desirable. Spend surplus marks on fittings, commissions and outfit variants. First medals pay once. Show comparisons, buyback and bulk junk sales. Reserve required materials through hand-in, including overflow and reload. Log whether poor and wealthy players make different choices at levels 2, 6, 10 and 12.

## 6. The next ten seconds of play

### Hands, feet and flight

**One body through the whole sequence.** You come off a dive with bent knees. Plant the tail against the roof edge, step straight off the board into a fan reversal, take the ram's shove as launch speed and catch the board underneath you. Carry direction and momentum through the transitions. The feet meet the surface before the sound, dust or recoil pays off. A beginner can stop, dismount and fight one step at a time. A practiced player can do all four in one breath.

- Keep the present 14.5 m/s cruise and 24 m/s boost as the control. Test back-stick braking **before** turning, low-speed pivot, soft docking and a deliberate outward carve that breaks river pull. No extra action button. Let go in an updraft and keep the gentle spiral. Hold a direction and choose an exit.
- Make the catch feel physical. The scarf goes slack at the apex, then snaps up in the fall. At contact the board flexes, knees compress, a narrow fan of seeds shoots past, and the propulsive note resolves. The player keeps the horizon and forward intent. Compare at normal speed with effects off. Keep an option to reduce shake, roll and streaks.
- On foot, tie stride and planted boots to actual travel relative to the deck. Test starts, quick stops, slopes and missed steps. Check both ends and the low middle of rope bridges. Guard both sides of every waymarked bridge. Fit the collision to the sagging rope deck. On glow spans, keep a board gently inside the wind rails while allowing a walker to fall through. Mark places designed for a leap. A fall into cloud still matters, with an ordinary return to the missed action within 45 seconds.
- Compose each jump from both ends. At launch see the destination and a fallback underneath. At landing see where to go next. Respect velocities on a ferry, the skiff, a fin and the Gull. A player waiting for a mover should see its approach or have something useful to do.

### Fighting over empty air

Build one exceptional duel before restaging the roster. The first ram scrapes the ground, commits and skids to a stop. The fan flick can turn its shoulder. The same timing later turns Butterhorn toward a cracked fence and reveals a cache. A player who dodges still gets a punish window. Ask a new player to explain what they saw before showing the hint.

| Family | Decision | Proof on a rematch |
|---|---|---|
| Zephyrlings and flyers | Sidestep the inflated puff and close as it deflates over land for about 1.5 s. A timed fan flick redirects it. | A first-time player can finish the hunt with a grounded starter fan. A second attempt uses the puff to scatter a pair. |
| Pirates | Read the kite bank, choose the landing spot and turn the wind. Force a ledge gunner to reposition if no reachable counter exists. | Without plates, identify the diver, heavy and gunner by outline and anticipation. |
| Rootvault creatures | Watch disturbed roots and dust to locate an emergence. Lure a heavy across a gallery mechanism. | Players can bait the opening deliberately without a warning card. |
| Elites and bosses | Give each a distinct tell, answer and exposed interval. Build one changed arena condition per major encounter. | A rematch gets cleaner through positioning and timing on unchanged gear. |

Give every encounter a reason to occupy that piece of land. The pirate wants the line to stay slack, the ram owns the shoulder and the flock wants the bell silent. Leave the shoulder and the ram goes back to rubbing its horn on a post. The [current pursuit logic](../src/game/combat/ai.ts) separates detection from loss of interest. Shape both around the local fight so a rider who hesitates on a crossing can escape and waiting enemies have a job. Keep decisive counterplay worth learning even when basic attacks will eventually win.

Across melee, ranged, swarms, adds and boss moves allow **one attacker at levels 1–3, two thereafter**. Count from first tell through final damaging contact or expiry. An unspent projectile still counts. Waiting enemies reposition, signal or tend a kite. Make every attack legible for at least 0.5 seconds after speed modifiers. Give offscreen threats a directional arc and sound. A hit uses a brief edge tint, recoil, a distinct sound and a material response. Keep the next tell visible.

Third person for movement and melee. Drawing ranged enters first person, right click toggles fine aim, holstering returns smoothly. Test touch cancellation, menus, lost focus and re-entry. Check the final camera position after bob, shake and transitions. Collapse the shoulder near rock, pull in for walls and clear only a thin obstruction such as rigging. Respect hand camera input. A centred target behind a mast is still invisible.

## 7. One art direction from loading to landing

**16 December art brief.** Use *Final Fantasy VII Rebirth* as the finish benchmark at conversation distance, from behind the rider and across a whole valley. [Square Enix’s art and lighting leads describe rebuilding the world for a more convincing setting](https://www.square-enix-games.com/en_US/news/final-fantasy-vii-rebirth-developer-comments). Keep every design original to the Reach. The first [flight study](https://wildshard-sky-reach-v2.raynos.chatgpt.site) shows the moving deck and the wing. Its plain faces, repeated cliffs, undecorated walls and flat ground are unfinished.

Cover the whole cast and world. Give each enemy family anatomy and a recognisable wind-up, and its boss a distinct silhouette, movement and breakable parts. Give every face a profile, cheek planes, gaze, layered hair and a job. Carry the Warden's detail into boots, first-person hands, gear changes and the board. Rebuild trees, rocks, roots, clouds and grass at the scale a rider can pass them. Break up long views with silhouettes at several distances. At every doorstep show timber, glass, plaster and iron changing in light. Follow one material system from Westgate to Zephra, including interiors, dungeons, machinery and the undersides of ships. Both Astra artists own this work. Sol handles the systems that support it, including streaming and gameplay.

Recover **Gilded Air**, the earlier Sky Reach name for this painted evening. Keep the sun low and still, gold through grass, warm plum in shade, peach cloud, wind-bent trees, a red scarf against the sky and cyan reserved for the wind and glass. Keep the brightest point deliberate. Every close object should tell you something about how these people live in air.

**Rebuild the silhouettes before dressing them.** Replace repeated island cones with a linked family of shapes. Hanging gardens have roots stretched taut by winches. Inhabited islands have cut stone shoulders threaded with timber ribs. The Gull looks like a broken red wing. Kitewick at rest looks like a familiar sloping street. Aloft, it becomes a luminous diamond with a tiny inhabited edge. Put these shapes in the same view at the moment of boarding.

**Light through a place.** The folded roof casts a scalloped patch of shade over Tam's tools every day. On launch it climbs the wall, crosses his cheek and leaves the bench in direct sun for the first time. Let the broad sail colour the square with light transmitted through repairs, handprints and the chosen patch. Run the keel shadow across Orchard grass below. The fixed sunset never moves. Build the light change out of the moving town.

**Score the labour.** Tam's plane, the cord through a pulley and the ferry bell introduce the rhythm separately. At launch those sounds lock into tempo. Hold the orchestra until the village takes weight, then let the melody climb as far as the rider does. On landing let the last note decay into a shop-door bell. Make speech short enough to survive a dive. Save room for the joke about the board.

| Place | Design at flight speed | Reward when the player stops |
|---|---|---|
| Road and Kitewick | Windmill blades, orchard arches and steep grouped roofs. Kite tails give the bearing of the docks. | Layered shingles, braced posts, repairs, worn steps, baskets with woven rims, shop tools handled by their owners. |
| Underglow | Hanging roots, upturned bells and amber fishing lights below heavy keels. | Knots, dripping resin, net shadows and roots threaded through the masonry. A bell heard through stone before the room opens. |
| Gale Heights | Swept crests, long flag lines and pink snow blowing sideways. Different silhouettes for the three shrines. | Cloth tension, carved pipes and old boot paths to leeward shelter. Let a wind lull make the silence surprising. |
| Gull and Crown | Sails stitched from many raids, a ring of broken stone and a gold-edged spiral of cloud. Zephra has a readable head, spine, fins and tail. | Working pulleys, scars where chains dragged, collars that separate clearly from the creature. The score thins to breath and three notes on release. |

**Characters.** Keep the Warden's recognisable proportions, goggles and scarf. Rebuild the face, fingers, joints, boots, hair, cloth and first-person hands for the nearest real camera. Let three outfits tell the journey from road recruit to sky courier to Warden. Make every carried item clear her head and the board. Give residents at least four builds, individual profiles and trade gestures. Put Maren's weight on her bell staff, let Tam brush away shavings when nervous and give Oda's pinned sleeve its own motion. Test silhouettes at phone size before modelling tiny trim.

**Props.** Make the merchant basket a woven hull with a low entry, build glow pylons around the same brass pivots as the mill, and expose broken stone cores under the Crown pillar caps. Give Corwin’s crossbow a recognisable bellows silhouette in the hand and shop. Walk all the way around each prop. Check sightlines and collision from the least flattering side.

**Sound.** Let a player navigate by the mill, the ferry bell, Mossback's breath and the Belfry's answering note. Each Chime restores a part of a melody first heard incomplete at Westgate. Separate Crown music from Heights. Lower background layers under a tell or a spoken cue. Verify the same decisions muted. Have a listener compare phone speakers and headphones before claiming quality.

**Interface.** Start with a playable kite tether over a code-drawn view, one lore line and actual loading steps. Hand off to the live title once the real scene is warm. Expose a retry on failure. Never prolong a fast load. Keep the serif title, warm paper panels and button language. Add a height profile to the map showing takeoff, descent, transfer, moving dock and fallback. The minimap, tracked text and marker should describe the same next leg.

| State | What earns space |
|---|---|
| Exploring | Minimap, one route line, waypoint and stable thumb positions. One toast at a time. Direct-message badge folds into the menu. |
| Riding or diving | The same board button, speed in motion, usable boosts and a readable landing edge. Show the catch once when it becomes possible. |
| Fighting or aiming | Health, current target, warnings and the relevant controls. No stale Talk, happening card or discovery banner. Five threat colours with level and shape cues. Grey or yellow giver marks and distinct turn-ins. |
| Boss | One strip and one current objective. Clear the middle for the boss, the locks and the place to land. |
| Town and menus | Keep main tracking on accepting a side job. Honour explicit tracking. Inspect, equip and compare without losing the vendor or scroll position. Restore input and camera on close. |
| Desktop | Full hotbar, key hints, target, effects, chat tabs, log, map and resizable readable panels. Offer a quiet exploration view. Support a trackpad. |

## 8. Build order

### Team and weekly budget

Jake's execution instructions for the full remake, 16 December 2026, supersede the older staffing and timing examples in the graphics bible.

1. **Astra owns all graphics.** The main agent leads art direction, rendering, lighting, characters, effects, UI and integration. Use at most one additional Astra teammate for Kitewick's architecture, the moving market and the rest of the art pass. Keep visual decisions and implementation with Astra.
2. **Use up to three GPT‑6.2 Sol teammates** for backend logic, gameplay rules, engine, physics, saves, glue code and verification. Start flight and campaign alongside the art. Rotate combat, tools and input-driven playthroughs into available slots. Keep each shared file with one owner at a time.
3. **Show playable alternatives early.** The first local build should expose whatever can already be compared. Keep the launcher out of the release UI. Carry Jake's selections forward into the next integrated build. Continue independent work during review.
4. **Leave 10% of the weekly allowance.** Check the current Codex weekly meter (10,080-minute window) during work and before substantial new assignments. Coordinate a rolling handoff as the reserve approaches. Checkpoint parallel work at 15% remaining so the lead can finish integration and record remaining gaps. At 10% remaining, stop all work. If the meter becomes unavailable, do not assume a fresh allowance.
5. **Keep the handoff usable.** Commit work in playable pieces. Record the revision, how to start the game, chosen variants, save compatibility, real playthrough status, platform measurements and any unresolved issues. Keep human sign-off and actual hardware results distinct from browser evidence.

### First playable comparison session

**Jake's first build should open on the best idea in the game.** One local link, a phone-sized launcher and **Fly Kitewick** already selected. Start at Tam's bench with the Gull behind the roofline. Step through the door, take the wind, bank the town and get back to the shop. Skip straight to the middle of the story. No save setup or replay of the opening. The [private journal](https://wildshard-sky-reach-v2.raynos.chatgpt.site) carries current captures. Use the development entry `?studio=launch` for the interactive work in progress.

#### What to put in Jake's hands during the first few hours

| Target from kickoff | What Jake can try | Decision it can inform |
|---|---|---|
| First 30–60 minutes | A live flight from Westgate through a street to the underside of a roof. Two lighting treatments on the existing world. Switch while moving. | Warmth, clarity, contrast and how close to fly. Temporary buildings say little about the finished art. |
| Around 1–2 hours | One repeatable downhill run with two board tunes. Bank under an arch, catch a current, peel out early and land on a shop roof. Swap at the launch lip. | How forgiving the catch should be and how much speed the player gets to keep. |
| Around 2–4 hours | A rough moving section of market with one walkable shop, a fountain, one enormous folding roof, a whale silhouette and a stationary proxy for the Gull. Try riding inside and leading from outside on the same ascent. | Where the player belongs during the reveal and whether the town feels big, heavy and controllable. |
| First integrated build | The preferred controls on the same bank with a third, continuous handoff. Carry a line, watch a courier use it, cross to the Gull and drop back into the moving street. | Does the fantasy survive actual play? Choose which version earns finished animation, sound and architecture. |

These are targets for parallel work with existing assets. The moving floor is the largest uncertainty. If it slips, give Jake the first two comparisons as soon as they work. A cheap motion study can communicate silhouette and tempo. Label it clearly and leave the movement decision open until he can walk, jump and reland on the moving surface.

#### The fifteen-minute session

**At the first check-in**, open whatever is ready. Even two minutes on the Orchard Run are enough to steer the controls. If only the lighting is ready, switch between the two treatments at the same instant the roof cuts across the sun. Send back a direction on that choice alone.

**For the full session, start with the launch.** Run each variant from the same point in the music and the same whale pass. Keep the first attempt free of commentary. Use one-tap restart, back-to-back replay and an always available way to change variant. After trying both, Jake can keep either, mix named parts, reject both or ask for a more extreme version. No scorecard.

| Time | A | B | What to listen for |
|---|---|---|---|
| 0–5 min · Where am I when my home flies? | **The passenger.** Walk across the square pulling the kite. The shop door frames a mountain moving downwards. Stay on the roof until the first bank, then jump. | **The pilot.** Leave the roof on the board immediately. Fly through the wake, feel the tug and turn to see the town lift behind you. | When did it feel like *my town*? When did it feel like *I did that*? Which instant would you show somebody? |
| 5–8 min · What do my thumbs own? | **Easy catch.** Broad pull toward the current, speed settles in a tight turn and a forgiving roof stop. | **Deep carve.** Lighter pull, carry dive speed through a bank and brake deliberately. The low route gives a clear lead. | Where did the game take the stick from you? Which turn would you fly again for fun? |
| 8–11 min · How should a road remember me? | **Choose a branch.** Rider crosses a sail, a beautifully shaped fixed road fills and a courier follows. | **Keep my turn.** The same rider traces a curve. The road retains the side, depth and apex. The courier repeats that distinctive dip. | Does seeing someone copy your turn change the way you fly? Would you miss it if it vanished? |
| 11–13 min · What kind of painting? | **Sun through paper.** Broad honey light, translucent awnings, soft peach distance, wind legible in drifting seed. | **Gold against plum.** Deep warm keel shadows, a bright rim on every moving sail, sharper planes and quieter air. | Switch at the shop door, under the village and against the sky. Which makes you want to go inside? Can you still pick out the rider? |
| 13–15 min · Director's cut | **C, the handoff.** Stand beside Tam through the first metre of lift. Run up the rising roof and jump. Feel the line take the town's weight yourself. | Turn around, land, go back inside. Try it with the chosen handling and lighting. Give the last minute to going anywhere. | Keep the moment Jake remembers. Change the moment he wanted control back. |

#### What Jake chose on 16 December

| Decision | What goes into the campaign | What to preserve in the comparison build |
|---|---|---|
| C · Handoff | Stand with Tam and the crew for the first lift. Leave the moving street under your own control, take the weight of the line, then look back. The crew can complete the climb if the rider stays aboard. | Passenger lets you explore the rising market. Pilot starts at the lip. |
| B · Deep Carve | Keep the drift and speed Jake felt at Orchard. Look down to dive, bank out of a current, brake to line up the roof. Build the opening and later transfers around that handling. | Easy Catch gives extra steering help. Classic retains the old turnaround. |
| B · Keep My Turn | Fly either the high freight or the low post fork. Fit a safe, smooth curve to the actual ride. A courier takes that curve and the road survives Continue. | Choose a Branch sends the same delivery on a fixed path. |
| B · Gold against plum | Keep the warm sail edge, purple shade and gold against distant cloud across the cast, islands and airships. | Sun through paper remains available in the lighting comparison. |

The workshop uses temporary state. A published take can be replayed without touching a campaign save. [Goatfell](https://wildshard-sky-reach-v2.raynos.chatgpt.site/?trial=meadow#compare) presents three different encounters. The first two teach when to meet a charge or return a puff. The third opens the shepherd's cache by luring Old Butterhorn through the rails. All three stay in the world.

**What the first session can settle.** Choose who leads the launch, how much help to give the rider, what the road remembers and which lighting direction to develop. Keep the final scale, detailed faces, cloth quality, phone performance, full campaign pacing and ending open. A rough shop is enough to choose where to stand when it lifts. It tells us very little about whether we love the people in it.

**The smallest useful reply** is one sentence per strong feeling. “Keep the floor dropping in A. Let me leave sooner. I want B's dive and A's landing. Double the size of the sail.” Capture the exact variant, location and time with a bookmark if convenient. Bring back that combination on the same route before applying it everywhere. Leave unreviewed choices provisional and keep building shared assets.

#### Build once, change one thing

- **One local preview entry.** A development-only scene picker offers Launch, Orchard Run, Millstone and Light. Keep preview state in memory, isolated from existing saves and absent from the release interface. Use the ordinary touch and desktop controller, the live camera and the same scale as the final world. Give the launcher a visible return button.
- **One world clock.** Reset rider, boarding surface, cloud, courier, wind, audio cue and town motion together. Hold the same course, input hardware, screen size and camera framing for handling comparisons. For art, swap at the current pose. For a different launch, reset before the first hammer blow. No rebuild between takes.
- **Separate the branches.** The world builder owns the common lift and deck. Movement owns the two handling profiles and line fitting. Art owns the shared market kit and lighting switch. Music and animation own the hush, hammer, cloth tension and release. One integrator joins the variants. No independent forks of the campaign.
- **Only build further comparisons where the decision is expensive.** Next compare a duel won by a precise fan reversal against a duel won by using the surroundings, on the same ram and bridge. Compare sailing past the Gull at matched speed with a brief crossing where the ferry catches late arrivals. Compare quiet strings through launch with near silence until the bridle pulls taut. Keep those out of the first session.

### Production milestones

Build in parallel around the launch. Use the same town, board, cast and wind system for the prologue, the assault and the ending. The [35 tasks](#9-implementation-checklist) describe the work behind these milestones. Keep a continuous journey playable as each piece lands.

| Order | Deliver together | Exit test and response to failure |
|---|---|---|
| 0 · Start together | Preserve the V1 baseline and player saves while the preview team builds a movable market, two lighting choices and the Orchard Run. | Deliver each working choice without waiting for the others. |
| 1 · Fly the town | Walk through the shop, lead the town through the first bank, raid the Gull and return to the same shop. | Pick the reveal, handling, line and light. Go back with a combined take. Spend finished craft on the chosen version. |
| 2 · Own the sky | Cold boot through Pim. Fly in minute one, meet the herd, make the board your own and leave a road in the sky. | The player can walk away with their board immediately. The first rider follows their line before the lookout. |
| 3 · A town worth taking | Finish Kitewick in port and aloft. Follow the cloth supply, people, market, fleet and old wharf. | See the crew turn an ordinary day's work into the lift. Keep services open during the voyage. |
| 4 · Call the whale | Complete Windfall, Rootvault, Belfry, Mossback and the return to launch. | Meet the whale from above or below. Bring the Chime back, walk to the fountain and lift the actual town from the campaign save. |
| 5 · Bring the town alongside | Three shrine expeditions in any order, a moving broadside, rigging to hold, Grask and the departing gale. | Every last shrine delivers a viable boarding side. A missed jump reveals another passage. The square stays open. |
| 6 · Return the wind | Crown, Zephra, Harrow, homeward convoy, mooring, Oda's flight and Continue. | Finish a main-only trip and one with the people helped on detours. Take the bridle again after victory. |
| 7 · The rest of the cube | Bring every approach, side story, hunt, happening, skiff, ferry, quiet island and return activity to the same bar. | Visit every island from above and below. Ride the four road approaches both ways. Explain every detour's clue, decision and reward. Rework repeated stretches that offer none. |
| 8 · Independent review | Freeze the candidate, refresh media and supply a clean real-input run plus independently played reviews. | Apply the Wildshard rubric. Resolve every progression blocker first, then rank gaps by world and MMO benefit. Repeat failed scenes and the surrounding journey on the next candidate. |

### Checks that travel with every slice

- **Pressure and framing.** Log overlapping attackers and impact times. Zero excess threats. Sample the final lens and subject visibility separately. Below 0.5% inside geometry across play, zero repeatable intrusions at the Westgate rail, Tam’s bench, Goatfell landing, Rootvault door, Mossback fin, flying market, Gull mast and Crown rim, both hero and primary threat readable in at least 95% of engaged third-person frames. Investigate every hidden lethal tell.
- **Touch and readability.** Test 402×874, 874×402 and 1440×900, plus rotation, safe areas, larger text and desktop ultrawide. At most seven fight actions on touch, secondary targets at least 44 pt, primary about 18% of landscape height. In 30 sampled frames per state keep the central 30–70% width and 22–75% height clear except the crosshair, waypoint, prompts and short combat feedback.
- **Pace.** Log game time between genuine new sights or sounds (20–40 s), interactions (1–2 min) and set pieces (5–15 min). Exclude repeated UI and loot. Examine the longest gaps as well as the median. Preserve intentional quiet time on Mossback.
- **Reliability.** Verify full bags, sell attempts, death, quit, restart, save migration, lost focus and return from all moving supports. Preserve [save guarantees](SAVES.md). A clean run uses normal inputs and in-game resources only. Keep a separate record of assisted staging. No teleports, grants, direct quest writes or save repairs in a completion proof.
- **Beauty in motion.** Keep fixed camera pairs, an uncut route, an orbit, a close-up and slow motion for each material change. Follow the [graphics process](#graphics-workflow) for both tiers. Record the busiest actual view, memory, cold boot, hitches and sustained performance. Target 60 fps on iPhone 17 Pro Safari in both orientations. Browser results retain their desktop label.

### What goes back to Project Wildshard

Keep a record per result with the build SHA, device, input, initial save, expected outcome, observed result, uncut clip or test, owner and open fault. Label it **proposed, built, verified or reopened**. A change to the underlying behaviour reopens its proof. Start from the [56 review questions](#review-checklist). Keep the review independent of the implementation team.

Deliver the nine-room review team the 56-row evidence table, timed first 15 minutes, combat and peaceful play in every band, the five portrait moments, one unassisted touch-bot run and one human run to victory, save and performance reports, and five transferable findings. Cover legible branching wind, moving-platform encounters, recovery without lost progress, believable local adventurers and thumb controls across modes. For each finding show the failed version as well as the kept one.

Use two fresh blind reviews and a third merger on the same revision. Follow the rubric's limits on unplayed fun, single-zone maps and phone-only scores. Keep U4 and P6 unknown until tested on hardware. Jake judges the feel, sound and final sign-off. Ask one last question after the credits fade.

**Where would you fly now, if nobody gave you a quest?**

[Back to contents](#plan-contents)

## 9. Implementation checklist

A check records working gameplay observed in a build. It leaves the [candidate review](#8--review-the-candidate) and human judgement separate. An empty box can be an incomplete feature, a missing playthrough or a missing observation. See the evidence below before picking up a task.

| Where to look | Working today | Remaining question |
|---|---|---|
| [Frozen build and input](look/PLAYTEST.md) · [Performance](look/PERFORMANCE.md) · [Recovery](SAVES.md) | The original gallery, movement, input, frame costs and V2 saves have repeatable comparisons. The screen-only V1 run stopped in the Orchard. A later V2 run reached Kitewick at 128.4 s. | Where will an unfamiliar human need help? |
| [Flight](look/FLIGHT.md) · [Town](look/KITEWICK.md) | The four selected variants run in the story. The village and its crew move together. Both sides of the Gull have physical transfers. | Do a first-time rider’s eyes catch every part of the launch, especially the whale and the moving shadow? |
| [Main campaign](look/CAMPAIGN-STATUS.md#main-arc-review) · [Combat](look/COMBAT.md) | The portrait journey earned its upgrades, overcame a Rootvault retry, restored all three terraces and finished Oda’s ride. The ending accepts a second trip without paying the quest twice. | Repeat the physical journey on the release candidate. Keep the [approach inventory](look/APPROACHES.md) with it. |
| [Crew and rewards](look/CAMPAIGN-HOOKS.md) · [Art direction](LOOK.md) | All ten endings change the landscape. Compare [21 views of the return trips](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#returns) with the [earned outcomes](look/OPTIONAL.md). | Can a returning player spot the changes from the board without a marker? |
| [Ring three bells](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#range) · [Workshop](LOOK.md#ring-three-bells) | Turn any of 40 weapons and boards in the bag or at a stall. Try the thirteen ranged weapons at the dock. | Which differences in the silhouette and firing sound can a player recognise while moving? |
| [Production milestones](#production-milestones) | Keep the story playable between changes. Use the controls in the private journal to revisit the alternatives. | Freeze a shared revision for the final runs. Compare the least convincing ordinary play with the best moments. |

### 0 · Capture what happens today

- [x] **0A · Freeze the comparison.** Keep a clean copy of `ad83760`. Record a new game, the first five minutes with HUD, the exact point the unaided attempt stops and the 18 fixed views in all three layouts. Record build time, first interactive frame, maximum visible geometry and per-pass cost at Westgate, Goatfell and Kitewick. Save the raw observations beside the captures.
- [x] **0B · Separate two kinds of automation.** The [current bot](../tools/playtest/bot.js) reads game state and drives actions through the debug handle. Keep it for fast diagnosis. Add a browser run that presses actual touch targets, drags the stick and moves the camera through the input layer. Allow read-only diagnostics. Reject direct movement commands, state mutation, teleports, grants and imported mid-run saves in the touch proof. Guard [the runner](../tools/playtest/play.sh) against clearing another room's storage.
- [x] **0C · Find the first broken leg.** Record the marker, expected entry, actual position, mode, height, supporting surface and recent inputs at the Belfry glide and Gale Road. Run each approach manually from a fixture, then with the bot. Classify a misleading marker, unreachable surface, missed input and bot steering error separately. Repeat from a clean start after repairs.
- [x] **0D · Protect existing players.** Save examples from before Tam, partway through windglass, the moving shrine, the Gull, each Crown transition and the completed game. Include a full bag and a save newer than the running build. Write the expected outcome for each using [the migration table](#10-progress-and-recovery).

**Dependencies.** Let 0A and 0D protect comparison and migration in parallel with the preview. The first creative review can go ahead while work on V1's bot continues.

### 1 · Build the launch and compare alternatives

- [x] **1A · Make a town that can leave.** Split the inhabited deck from the wharf in [zoneRoad](../src/world/zoneRoad.ts). Start with Tam's, the market, one roof and the fountain. Add one rising turn to [zoneMovers](../src/world/zoneMovers.ts). Carry the player, a worker, the shop interaction and sound sources. Cross the edge both ways and drop back inside.
- [x] **1B · Give Jake the board.** Put both [controller](../src/player/player.ts) profiles on the Orchard Run. Include a fast underpass, a 4 m roof landing, a braking turn and a low recovery. Keep the current board as a reference. Allow deliberate exits from river pull in both variants.
- [x] **1C · Make other people follow.** Connect [flow](../src/world/flow.ts), [ways](../src/world/ways.ts) and the courier to one active route. Compare authored branches to the fitted ride at Millstone. Save the connection, support a late passenger and keep the last safe road until the new one arrives. Fit the [practice span](../tests/world/glowBridges.test.ts) and [route](../tests/world/ways.test.ts) into the journey.
- [x] **1D · Put the sun through the sail.** Build the two live lighting looks, then the three launch variants on the same deck path. Align Tam, the hammer calls, the folding roof, the whale, the tug, the moving shadow and the silence before the cloth fills. Give Jake direct control in the [preview](#first-playable-comparison-session).
- [x] **1E · Make the round trip magnificent.** Join the preferred launch to a matched pass of the Gull, one playable deck encounter and the jump home. Carry velocity between decks. Give the passage final silhouettes, character poses, sound and a working shop door. Keep the town moving through the return.

**Decision after 1E.** Record the chosen elements and the one feeling still missing. Retire losing experiments from the campaign. Preserve the settings in development for the next comparison.

### 2 · Ship the first fifteen minutes as a complete experience

- [x] **2A · Enter the world.** Show the kite before [game creation](../src/main.ts) blocks the first view. Report real progress through world construction, shader preparation and the first live frame. Check audio unlock, Retry, New Game and Continue on fast and slow loads. Keep the title camera off the player's controls until the handoff.
- [x] **2B · Give Oda the opening.** Update [quest steps](../src/game/data/quests.ts), [spawns](../src/game/data/spawns.ts), dialogue and ownership together. Grant the board and fan before the first drop. Make a reversal or win count at the herd, keep the second pull optional and balance XP to level 2 by Tam. Fit [rails](../src/world/skyways.ts) to the deck, leaving launch gaps and reliable [brink behaviour](../tests/player/brink.test.ts).
- [x] **2C · Make five slivers inevitable.** Put two single-use sources beside the safe vent landing and three reachable wisps in the meadow. Keep the Orchard hunting route. Demonstrate the puff and vulnerable interval without a text card. Order the [kill credit](../src/game/rpg/index.ts), reserved inventory, orb and hand-in changes as one transaction. Extend [loot](../tests/rpg/loot.test.ts), [inventory](../tests/rpg/inventory.test.ts) and [main quest](../tests/director/mainQuest.test.ts) checks. Run with the least favourable random drops.
- [x] **2D · Let the player leave a road behind.** Track the slivers, return to Tam, heart fitting, first line and lookout. Apply the heart once even with a full bag. Credit a prior valid ride. Keep an explicit journal choice. Link the road to its first passenger, then let the player see them again at Pim's.
- [x] **2E · Enforce one shared limit on danger.** In [combat](../src/game/combat/sim.ts), account for every committed enemy through the end of its last damaging effect. Test simultaneous melee, a slow projectile, swarm arrivals, adds, boss transitions, cancelled attacks and a defeated caster. Trace the peak overlap, the earliest visible tell and its first possible contact. Use the same clock for animation, edge warning and damage.
- [x] **2F · Make controls predictable.** Exercise the [camera](../src/player/camera.ts), [input](../src/core/input.ts) and [HUD](../src/hud/hud.ts) across walking, riding, diving, fighting, drawing, trading and pausing. Keep the same finger positions for shared actions. Rotate during a drag and release over a menu. Verify no stray attack, lost movement, stale Talk or stuck aim after close.

**Dependencies.** Build the opening on the chosen handling and launch gesture. Walking, flying, leaving for a side job and returning from below should all lead into the same adventure.

### 3 · Make one shipment connect the town

- [x] **3A · Cast the crew.** Give Tam, Ilse, Corwin and Brisa a work post, a job at launch and a specific person they look out for. Bind the live [NPC](../src/world/npcs.ts), job, interaction and quest marker to the same support. Keep services open underway. Make the old wharf a useful place to miss the boat.
- [x] **3B · Run one ferry story.** Share a single event identity between [the scheduler](../src/game/director/index.ts), [event progress](../src/game/rpg/happenings.ts), the ferry, quest credit, shop stock and the bulletin. Test the story while on deck, arriving late, pursuing the raiders, ignoring the call and already on Corwin's quest. Keep starts quiet throughout an elite or boss encounter, even between attacks.
- [x] **3C · Let the square remember.** Show the intact shipment, torn awning and repaired seam in the world. Route each reply to the matching rider and dock. Reconcile the market, message badge and stock on return. A new player should be able to find the salvage opportunity with chat muted.
- [x] **3D · Close the money loop.** Compare main-only, explorer and repeated-race balances in [progression](../src/game/rpg/progression.ts) and [shops](../src/game/rpg/shops.ts). Record what can be bought after normal losses. Tune stock, repeat rewards and buyback together. Never allow buying, selling or overflow to invalidate a required hand-in.

**Decision after 3D.** Follow the shipment in one uncut take, then try the failure branch. Only extend the pattern to the balloon, Starfall and the song when a player recognises the difference without opening the journal.

### 4 · Descend and meet Mossback

- [x] **4A · Pay off the lookout.** Stage the Windfall approach, the first raider landing, Ilse's lesson and Corwin's moving dock targets. Give every target a readable rest pose. Test a player with no prior shop visit and a player arriving with better equipment.
- [x] **4B · Build three distinct galleries.** In [the deep zone](../src/world/zoneDeep.ts), use one gallery to show the wind direction, one to make the player redirect it for someone else, and one to combine the result with traversal under pressure. Replay from every cleared gallery. Defeating the Keelwarden opens a safe return lift and an optional dive. Preserve the exit on reload.
- [x] **4C · Make the dive teach altitude.** Frame a low goal under a high one and test the [glide](../tests/world/glideEdge.test.ts) and [adrift](../tests/world/adrift.test.ts) routes above, beside and below both. An early catch, a late catch and a missed catch end in three recoverable situations. Ringing the bell should make the player's next destination visible before the next instruction.
- [x] **4D · Bring Mossback to the square.** In the [moving world](../src/world/zoneMovers.ts), catch his wake, board his shrine island, defend Suli and reach Heights Dock. Lead the return to Kitewick. Join the whale pass to the first sail lift. Extend [Mossback](../tests/world/mossback.test.ts) and [moving deck](../tests/player/updraftDeck.test.ts) coverage through departure.

### 5 · Board the moving dungeon

- [x] **5A · Let the shrine crews pilot.** Give each [Heights shrine](../src/world/zoneHigh.ts) a sightline to the town, a distinct job and an effect on the wall. Persist the order and last secure berth. Use the last job to decide which side approaches the Gull. Support all six orders and a player who leaves mid-crossing.
- [x] **5B · Walk the Gull.** Check every transfer from [Gale Road to hold](../src/world/zoneCrown.ts) at the fastest and slowest relative approaches. Author landing, crew and contact points in the mover's frame. Test the camera while facing into a mast and walking backwards under rigging. Add a physical return to a missed deck. Extend [Gull traversal](../tests/world/cinderGull.test.ts) and [raider deck](../tests/combat/raiderDeck.test.ts) tests.
- [x] **5C · Earn the last Chime.** Give Grask a readable opening through the room mechanism and one through ordinary movement. A failed attempt cannot close a cleared deck. Trigger the exit once, verify it clears the hull and confirm that the departing ride reaches the Crown approach without intersecting any island.

### 6 · Return the wind

- [x] **6A · Make the arena dependable.** Reproduce the seam from both sides and record the final collider history. Walk, ride, dodge and orbit the rim. Check the wind wall's rescue path and the distinct exit route before adding a boss.
- [x] **6B · Rehearse the whole fight.** Keep [boss behaviour](../src/game/combat/bosses.ts), [Zephra's visible locks](../src/entities/enemyViews.ts), objectives, targeting and recovery in agreement. Test each checkpoint below. Extend [boss tests](../tests/combat/bosses.test.ts) and [integration](../tests/integration/integration.test.ts). Measure phase one on earned equipment including missed openings.
- [x] **6C · Bring everyone home.** Restore the wind and music at victory. Return the village, land the dock over the brass rings and put Oda on a board. Support a player who delegates the crossing or takes a detour. Keep the closing conversation deliberate. Let a returning player take the crew out again.

### 7 · Finish the whole cube

- [x] **7A · Review every approach.** Inventory named destinations, routes, bridges, transfers and optional islands from [layout](../src/world/layout.ts) and [ways](../src/world/ways.ts). For each, record a visible clue, a landing, an activity or reason to stop, a reward or new perspective and an exit. Inspect island undersides from a falling camera. Keep some places quiet.
- [x] **7B · Complete the optional stories.** Verify ten side endings in the landscape, all contracts and named hunts, alternate outcomes for four happenings, both Brisa times, every board tier, the ferry and the skiff. Play one visit with no combat and one entirely devoted to hunts. Retest the opening and homecoming with no optional completions.
- [ ] **7C · Finish the visual and sound passes.** Apply the [graphics workflow](#graphics-workflow) throughout the previous stages. Here close gaps at the least attractive headings, transitions and character distances. Check each material and sound in a live scene. Include out-of-order travel, interior exits and busy fights. Re-run the budget tests with UI and town traffic active.

### 8 · Review the candidate

- [ ] **8A · Freeze the build.** Record the revision and run `pnpm test`, `pnpm typecheck` and `pnpm build`. Keep the output and first-load console. Retake the three-layout media set and capture the complete playthroughs on that revision.
- [ ] **8B · Separate evidence.** Keep fixture tests, assisted diagnostic runs, unaided input runs, independent human observations and real handset readings in separate rows. For any missing reading, name what remains unknown. Prepare the blind review from the original zone brief and frozen rubric.
- [ ] **8C · Decide what to reopen.** Compare the independent reviews against the same candidate. Trace an unfair death, a blocked route or a misunderstood mechanic back to the first point where the game misled the player. Recheck that cause across the other bands. Deliver the unresolved list with the score, strongest moments and reusable Wildshard findings.

## 10. Progress and recovery

**Game V2 and save version 2 are separate things.** The old game already writes version 2. [Quest progress](../src/game/rpg/state.ts) stores numeric step indices and objective arrays. Inserting a new step in front of an existing step can silently change a returning player's objective. Build a migration test before rearranging any quest.

| State change | Keep across sessions | Rebuild safely on arrival |
|---|---|---|
| Existing campaign | Completed quests, unlocks, gear, counted items, discoveries, shrines and tracking | Translate old indices by objective meaning. Any credited road goat satisfies the herd. A V1 player past Tides starts with the travelling town at a safe berth for their chapter. A completed journey starts at home. Offer launch as an optional voyage. |
| Tam and the board | Slivers, line finds, patch, board tier, hand-in and fitted heart | Early saves receive a missing starter board once. Existing unlocks count as a fitted heart. Keep better equipment and all earned credit. Reserve only missing quest needs and reconcile pending loot once. |
| Vane and roads | Settled branch, endpoint IDs, road class, shape relative to anchors and credited deliveries | Regenerate wind, curve and passengers together. Restore a known safe branch if geometry changed. Preserve the choice of courier or freight. Discard an uncommitted attempt. |
| Flying town | Home or at sea, sail phase, leg, last safe berth, next destination, crew, shrine order and boarding side | Restore the deck before its residents and rider. Resume underway at a safe point on the same journey or the last berth if its path changed. Keep the old wharf and return ferry live. Never duplicate the town or remove a completed launch. |
| Working town | Event outcome, cargo recovery, service unlocks, finished commissions and paid medals | Recreate the corresponding work and stock. Expire a stale invitation. Make a lost shipment recoverable even if a quest giver was between posts. |
| Moving world | Cleared galleries, shrine IDs, ship deck progress and access flags | Update movers and sites first. Use the validated shrine resolver. A changed geometry stamp may change where the player wakes while preserving progress. |
| Crown | Current completed phase, freed state, identities of broken locks, defeated flag, home flight and Oda's turn-in | A fall preserves the live attempt. Death and reload restore the last earned checkpoint on safe ground. A victory takes precedence over any saved active encounter. |

When changing a schema, increment the affected version and migrate the existing pair of keys together. Validate both payloads before replacing either. Include interrupted writes, older formats, missing fields, a different world stamp and a newer version under either key. Protect other rooms and preferences. Follow [SAVES.md](SAVES.md) and extend [RPG save tests](../tests/rpg/save.test.ts) and [world save tests](../tests/world/saves.test.ts).

### Crown retry matrix

| Interruption | Return state | Critical check |
|---|---|---|
| Fall during a live phase | Safe rim, same phase and live HP, same lock damage | No false disengagement, repeated opening or additional reward. |
| Death in phase one | Fresh phase one | Remove old hazards and clear lingering ownership of attack slots. |
| Death or reload with one or two locks broken | Zephra active, the same locks broken, remaining intact locks restored | Tracker shows the correct count. Harrow cannot be selected. A required tool is available. |
| Death or reload after release | Harrow's final phase with Zephra free | No repeated collar objective or forced replay of the first phase. |
| Quit after Harrow falls | Cleared Crown and open flight to Westgate | No boss, storm reset or second payout. Restore the destination even when the player wakes elsewhere. |
| Continue after Oda | Completed world with optional content available | No forced ending replay. The player can launch another voyage. |

**Legacy ambiguity.** The current aggregate lock count does not identify individual broken collars. For an older partial encounter, preserve the count by assigning it to the first locks in the new fixed sequence. Clamp to three, honour an existing freed flag and never reissue rewards. Retest older saves where the count and the actual encounter disagree.

### Evidence record for each result

| Field | What to record |
|---|---|
| Identity | Task ID, review criterion, build revision, test owner and date. |
| Conditions | Save origin, route, device, input, viewport, graphics tier, governor and whether assistance was used. |
| Expected and observed | The player action, visible response, actual timings, retries and where control was lost. |
| Proof | Relative path to the uncut take, still, trace or test. Include the failed example when fixing a regression. |
| Decision | Proposed, built, verified or reopened. Record the unresolved fault and the next action when applicable. |

[Back to contents](#plan-contents)

## 11. Research and evidence

Planning research on 16 December 2026. The evidence here consists of existing play reports, stills, source inspection and a fresh test run. No new human playthrough, phone reading or visual score has been claimed.

### Where the idea came from

The [saga master plan](https://github.com/project-wildshard/shard-showcase/blob/main/docs/plans-jake/CLEANROOM-SAGA/2026-11-26-opus-cleanroom-saga-master-PLAN.md) puts the quality of each standalone game first. The [zone research](https://github.com/project-wildshard/shard-showcase/blob/main/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-research.md) traces Sky Reach back to the fan, hover bridges and Storm Roc. In the local Wildshard singleplayer archive, see `project/archive/2026-11-04-sky-reach.md` row C4 and `docs/design/far-reach/style-bible.md`. The old player turned three vanes to raise a bridge to the Crown. The look was called **Gilded Air**.

The [current game](../src/game/data/quests.ts) gives us the missing human payoff. Oda says the village kites rose, Tam blames the sawdust and Pim has been shouting. The player can spend the whole trip back without actually seeing those things. Combine the old ability to reroute air with the current cast and give the player that flight. The flying village, ability to lay roads, first-minute board and Oda's ride are new proposals for V2. Keep Harrow, Zephra and the existing three Chimes. The old eight-island scope, budget and boss belong to the earlier project.

The [Wildshard design research](https://github.com/project-wildshard/shard-showcase/blob/main/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/WHAT-GOOD-LOOKS-LIKE.md) gives exploration and fighting equal standing. Three further sources inform the choice of experiments.

- [ArenaNet on movement](https://www.guildwars2.com/en-gb/news/developer-diary-joy-of-movement-on-mounts/) links a well-liked glide to new ways of exploring. Give each board fitting a different useful line and compare the journeys with the same start and finish.
- [ArenaNet on dynamic events](https://www.guildwars2.com/en-gb/the-game/dynamic-events/) describes characters changing plans after victory or failure. Follow the ferry crew after the timer disappears. Verify the repair or delivery physically happens.
- [Insomniac on designing Sunset Overdrive](https://www.gdcvault.com/play/1022114/Level-Design-in-a-Day) describes how changes in traversal demanded changes to the world. Test the board's braking distance and turn radius before freezing a dock, river fork or landing shelf.

### What the other eight rooms teach

Scores use the [newest merged review per room in the cross-zone catalogue](https://github.com/project-wildshard/shard-showcase/blob/main/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/CATALOGUE.md) at the research date. The local sibling checkouts include older snapshots. In particular, the local Dunes checkout is V1. The Dunes V2 sources, new reviews and updated catalogue were read from the project repositories. Source pointers identify implementations to inspect. A technique can exist even if the independent review still found failures.

| Sibling and review | Technique worth studying | Sky Reach test and caution |
|---|---|---|
| [Signal Dunes R2 · 7.10](https://github.com/Raynos/signal-dunes-clean-room/blob/main/docs/REVIEW-R2.md) | [Wakes](https://github.com/Raynos/signal-dunes-clean-room/blob/main/src/combat/wakes.ts) put harmful and rideable parts of a moving surface on one clock. [Caravan events](https://github.com/Raynos/signal-dunes-clean-room/blob/main/src/quests/caravanEvent.ts) distinguish participants and outcomes. | Make what the sail shows, what carries the board and what the courier does agree. Test a missed intercept and a return trip. Reviewers still found camera clipping, early groups and route snags. W10 and P4 each scored 5. |
| [Cratefall R3 · 7.02](https://github.com/Raynos/showcase-zone-clean-room/blob/main/docs/REVIEW-R3.md) | [Freighter-driven events](https://github.com/Raynos/showcase-zone-clean-room/blob/main/src/systems/events.ts), [near and distant adventurers](https://github.com/Raynos/showcase-zone-clean-room/blob/main/src/systems/adventurers.ts) and [interactive boot](https://github.com/Raynos/showcase-zone-clean-room/blob/main/src/ui/loading.ts). | One ferry drives the event, map, witnesses and sale. Follow a far rider into conversation. No duplicate event cards. Test the fastest repeatable course against prices before giving unlimited rewards. |
| [Mossgate R3 · 6.94](https://github.com/Raynos/mossgate-clean-room/blob/main/docs/REVIEW-R3.md) | [Work rounds](https://github.com/Raynos/mossgate-clean-room/blob/main/src/game/life/rounds.ts) and [animation hooks](https://github.com/Raynos/mossgate-clean-room/blob/main/src/game/combat/animhooks.ts) connect people to work and pose to attack timing. | Bring a giver back to the counter, protect shrine access on a loss and test approaching from an unintended direction. The earlier R2 scored 7.07. A later pass still left a shortcut through a gate and a quarry trap. |
| [Brasscap R2 · 6.82](https://github.com/Raynos/brasscap-clean-room/blob/main/docs/REVIEW-R2.md) | [Queen encounter logic](https://github.com/Raynos/brasscap-clean-room/blob/main/src/game/queen-logic.ts) finds usable windows along a moving route. [Town work](https://github.com/Raynos/brasscap-clean-room/blob/main/src/game/rpg/townlife-logic.ts) and [cost attribution](https://github.com/Raynos/brasscap-clean-room/blob/main/src/base/cost.ts) cover the spaces between set pieces. | Sample the whole Mossback and Gull laps for reachable transfers, including wraparound. Use deck-local positions. Turn obstructed stretches into a short recovery or a task on deck. Measure longest idle wait. |
| [Driftwood R2 · 6.68](https://github.com/Raynos/driftwood-clean-room/blob/main/docs/REVIEW-R2.md) | [Boat steering](https://github.com/Raynos/driftwood-clean-room/blob/main/src/game/boat.ts) separates turning, grip and braking. Early ownership lets a player practise travel repeatedly. | Keep speed across open gaps, test stopping beside a 4 m pad. Count overshoots and failed dismounts. The last two metres matter as much as the launch. |
| [Pine Hollow R2 · 6.42](https://github.com/Raynos/pine-hollow-clean-room/blob/main/docs/REVIEW-R2.md) | [Hunt claims](https://github.com/Raynos/pine-hollow-clean-room/blob/main/src/game/life/claims.ts), [remembered outcomes](https://github.com/Raynos/pine-hollow-clean-room/blob/main/src/game/life/scars.ts) and [occluder handling](https://github.com/Raynos/pine-hollow-clean-room/blob/main/src/game/occluders.ts). | Sky-farers can join without consuming the last required wisp. Market damage persists safely. Test a close swing past a rope net and a solid wall separately. |
| [Nalati R2 · 6.26](https://github.com/Raynos/nalati-clean-room/blob/main/docs/REVIEW-R2.md) | The local earlier [boss routines](https://github.com/Raynos/nalati-clean-room/blob/240b662/src/game/ai/bosses.ts) reward previously learned movement during a major fight. R2 marked special bosses and mounts 8. | The rider who understands a current can meet Harrow earlier. A cautious fighter still gets a fair opening. Compare two wins and both miss paths. |
| [Nine Dragon R1 · 6.14](https://github.com/Raynos/nine-dragon-clean-room/blob/main/docs/REVIEW-R1.md) | The Throat is an uninterrupted fall through recognisable places. Inspect [player state](https://github.com/Raynos/nine-dragon-clean-room/blob/main/src/actors/player.ts) when a thumb releases. | The Belfry dive should teach the vertical map. Test losing touch halfway down. Check the marker leads to a usable entrance from below as well as from above. |

### Why the leaders stayed near seven

**The leading rooms made memorable set pieces. All three left gaps in the journey between them.** Every one earned 8 for depth, enemy variety, special bosses, signature moments and the hub. Across the same three reviews, the best score for framing, clean traversal and physics was 6. These three problems often appeared together. A player takes an unexpected line, the camera hides the next decision, a collision stops movement, then a second threat or timer punishes the delay.

| Room and published review history | What earned the high marks | What the next player actually experienced |
|---|---|---|
| Signal Dunes · [5.94](https://github.com/Raynos/signal-dunes-clean-room/blob/main/docs/REVIEW-R1.md) → [7.10](https://github.com/Raynos/signal-dunes-clean-room/blob/main/docs/REVIEW-R2.md) | A mountain on the opening skyline becomes the final encounter. The sand changes how you move and fight. Animation rose from 5.50 to 7.25. | W10 and P4 stayed at 5. A camel snag cost a rescue, an over-levelled enemy joined an early fight, and a reviewer needed a debug turn to expose the final prompt. Neither reviewer finished unaided. |
| Cratefall, the Showcase · [7.07](https://github.com/Raynos/showcase-zone-clean-room/blob/main/docs/REVIEW-R1.md) → [7.14](https://github.com/Raynos/showcase-zone-clean-room/blob/main/docs/REVIEW-R2.md) → [7.02](https://github.com/Raynos/showcase-zone-clean-room/blob/main/docs/REVIEW-R3.md) | The same premise shapes the loading toy, public event, enemies and Titan. The peaceful west has a real game of its own. | An attack-only bot took nine damage over 22 kills. A hesitant traveller could draw a lethal queue. One course paid 1,090 scrip. The first fight could frame a wall. R3's finale evidence used a boosted checkpoint. |
| Mossgate · [5.76](https://github.com/Raynos/mossgate-clean-room/blob/main/docs/REVIEW-R1.md) → [7.07](https://github.com/Raynos/mossgate-clean-room/blob/main/docs/REVIEW-R2.md) → [6.94](https://github.com/Raynos/mossgate-clean-room/blob/main/docs/REVIEW-R3.md) | Reawakening the land changes the image, travel and the final fight. The central idea survives the entire campaign. | A jump beside the hub dropped a level-3 player into a level-18 dungeon. The quarry trapped a player under attack. One respawn put a player 169 m away. Boss staging could frame the hero's hat. Polish fell from 6.67 to 6.00. |

The [catalogue](https://github.com/project-wildshard/shard-showcase/blob/main/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/CATALOGUE.md) ranks the **latest** reviews. Cratefall's earlier 7.14 remains a higher historical score. Reviewers, routes and builds changed. Small differences between rounds cannot establish which change caused a score to move.

#### What to take from a long Dunes build

[Dunes' finish report](https://github.com/Raynos/signal-dunes-clean-room/blob/main/docs/look/critic/r55/README.md) records 1,557 tests and zero obstructions observed in 18,000 sampled frames across 30 staged takes. The [one-life finale](https://github.com/Raynos/signal-dunes-clean-room/blob/main/docs/look/critic/r52/README.md) began from an earned level-14 save during an assisted journey. Both achievements can coexist with a hidden interaction in a fresh run. Cratefall's [seven framing cases](https://github.com/Raynos/showcase-zone-clean-room/blob/main/docs/ROUND-2.md) included two weak passes. Mossgate's shortcut was already [first in the previous brief](https://github.com/Raynos/mossgate-clean-room/blob/main/docs/BORROW-R2.md). A long checklist gave all three rooms useful information. It could never supply a reason to love another hour of play.

Across the latest merged reviews at Dunes `2cbb10a`, Cratefall `f565b75` and Mossgate `ae09fae`, the 162 measured scores include **48 eights, 83 sevens, 26 sixes and 5 fives**. No nines. Two hardware questions per room remain unknown. Using the [six equally weighted category means](https://github.com/project-wildshard/shard-showcase/blob/main/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md) with unknowns omitted, lifting every measured Dunes score below 7 to 7 gives **7.34**. Taking the best measured row from any of the three also gives **7.34**. Giving that combination a perfect 10 for framing, clean traversal and physics yields **7.62**. Twenty-seven other rows still sit at 7. These are calculations on past judgments, never forecasts for a game. The [reviewer brief](https://github.com/project-wildshard/shard-showcase/blob/main/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/REVIEWER-BRIEF.md) treats a 9 as exceptional. This sample could also reflect reviewer calibration.

**Where to spend the next day of development.** All three reached 8 on bosses, signature moments and hubs. All three stayed at 7 on wandering and close detail. In Sky Reach the wood grain at Tam's bench, the rope outside his window, the line you discover below it, the neighbour who rides it and the village you later pull into the sky are parts of one idea. A player wandering under town early can work out the secret. A player who didn't can recognise the evidence hours later. Give every discipline the same job.

| Keep from the leaders | Go further in Sky Reach | Spend less on |
|---|---|---|
| Dunes makes the mountain on the skyline a destination. | Make the village on the skyline a place you can launch and lead. From any altitude, tell whether your friends are home, aloft or coming for you. | Another spectacular summit seen only once. |
| Cratefall commits to one theme across the whole game. | Teach the gesture with a toy, use it on a board, hand it to a courier and feel the weight of a hundred homes on it. | A new control scheme for every vehicle or set piece. |
| Mossgate lets restoration alter what the player sees and does. | Allow two players to return to different routes, crews, sail patterns and arrivals because of how they flew and whom they helped. | Another completion counter whose only consequence lives in a menu. |

### Current build audit

[Review R1](REVIEW-R1.md) describes `7dfbbcf`. The [latest follow-up](BORROW-R1.md) is at `ad83760`. The latter is the planning baseline. At that revision **51 files and 440 tests passed** with `pnpm test`. The [main quest harness](../tests/game/mainquest.test.ts) teleports its stand-in to objectives, and [travel tests](../tests/game/questTravel.test.ts) isolate movement. Neither demonstrates an unaided playthrough.

| R1 brief | Current evidence and implementation question | Verification |
|---|---|---|
| 1 · Windglass | [Loot](../src/game/data/loot.ts) gives an ordinary wisp a 65% chance for 1–2. [Orbs](../src/game/director/loot.ts) already return over void. [Tam](../src/game/data/quests.ts) needs five. The recommended Goatfell pack has only three wisps. | Guarantee one needed unit on the kill path, subtract it from any later rolled amount. Verify five qualifying kills at worst RNG, rare bonus, prior finds, void, pending drop, full bag and reload. Two line finds keep the first visit sufficient. |
| 2 · Start | [Spawns](../src/game/data/spawns.ts) group four goats, plus the level-4 elite at Goatfell. [Sim](../src/game/combat/sim.ts) has separate 2/2/4 pools, raised in a boss fight. [Recovery](../src/game/combat/ai.ts) can release a token before a projectile expires. | Trace danger through impact. Walk from Westgate to both vent landings with off-route patrols at their nearest. No enemy two levels above the intended player can initiate there. |
| 3 · Crown seam | R1 reports a stop near z≈11. [Crown geometry](../src/world/zoneCrown.ts) and movement need an input replay. | Test foot and board both ways. Log contact handles and normals, then fix the responsible collider if reproduced. Also check Gale Road against meadow_rise. |
| 4 · Happenings | [Scheduler](../src/game/director/index.ts) already checks inCombat. A lull can differ from the lifetime of a boss or elite encounter. | Force the timer due during transitions and quiet intervals. Check scheduler and direct start. Keep event rewards and suppress interruptions. |
| 5–6 · Harrow | [Locks](../src/game/combat/bosses.ts) have individual live HP. [RPG](../src/game/rpg/index.ts) tracks aggregate progress and freedom. [Quest](../src/game/data/quests.ts) calls the required locks optional. Crown storm removal uses a transient win or completed mq10. | Check state across each fall, death and Continue. Restore the cleared sky on the pre-Oda save. Measure time to the midpoint separately from the remainder. R1's 9,438 HP display alone does not establish phase duration. |
| 7 · Aim | [Player](../src/player/player.ts) uses held input for fine aim. | Toggle on two clicks. Verify pointer lock, focus loss, touch and holster. |
| 8–9 · Tracking and sale | [Quest start](../src/game/rpg/quests.ts) can replace the main track. [Shop](../src/game/rpg/shops.ts) protects quest-kind items. Windglass is a material and [overflow](../src/game/rpg/inventory.ts) can sell it automatically. | Test acceptance, manual retracking, Talk through combat, sale attempts at 4/5 and 5/5 through hand-in, and a full pack when earning a unique item. |
| 10 · Snags and pose | Inspect the [basket and stalls](media/zone/README.md), [carried gear](../src/entities/humanoid.ts) and [camera](../src/player/camera.ts). | Approach from four sides. Orbit through a full gait and equip cycle. Verify the final lens after the camera moves. |
| 11 · Boot | [Boot](../src/main.ts) awaits game creation before the live title. | Draw a responsive first view before the wait, report real work, and test a failed load and fast Continue. |
| 12–13 · Finish | [Runner](../tools/playtest/play.sh) can resume a local fixture and clears storage. [V1 notes](../NEXT.md) document assistance. | Use an isolated origin and empty profile, discard fixture state, log all inputs, attempts and interventions. If adapting the runner, restrict storage operations to Sky Reach. Keep normal saves intact. |

**Two corrections to carry forward.** [Rope bridges](../src/world/skyways.ts) already build a straight box per side while the walking surface sags. Test coverage at each end and midpoint under knockback before changing it. [Mossback's boot order and ride](../tests/world/neverStuck.test.ts) now have regression tests following `6db5ad0` and `0530a0b`. Retest the actual old save. Protect those fixes when changing deck shapes or adding new save fields.

### Graphics workflow

Use the local [remaster-room skill](../.claude/skills/remaster-room/SKILL.md), [room note](REMASTER.md) and [graphics bible](HOW-TO-GRAPHICS-BIBLE.md) as the visual process inside the full remake.

1. **Freeze views first.** Preserve the 18 [golden lenses](media/golden/README.md) in three layouts and add a 2–6 minute real-input opening, crowded Goatfell, ferry arrival, a fight below the mast and the three locks. Record the same clocks, seeds and lenses. Keep the old views even when a rebuilt route needs additional cameras.
2. **Resolve the renderer discrepancy.** The room note starts with WebGPU. The later §§1.8b and 11.4 allow deferral above roughly 15 hand-written shaders without a phone reading. This room has 18 ShaderMaterial construction sites and no onBeforeCompile patches. Recommend keeping WebGL for the first slice, logging the departure and measuring before funding a port. No spike has been run or failed. Keep shared shading in one named module with an old-look comparison.
3. **Make measurement reliable.** [Capture staging](../tools/media/adapter.js) sets quality after creation and uses nogov. Select and report phone or desktop before world construction. Capture controlled fixed resolution and governor-on play separately. Attribute shadow, scene and post draws and triangles independently. The old Goatfell estimate is 420 draws and 1.9M triangles. Use §1.2's stricter 184 draws and 671k triangles as provisional phone guardrails from a different room, desktop 600 and 2.65M. Measure this room on the handset. Keep visible reads while testing §§1.4b–c culling and batching. Pixel-diff unchanged art before accepting a performance cut.
4. **Declare and study.** At implementation start create docs/LOOK.md with the time, palette, brightest point and constraints. Follow §11.2 for real reference measurements before changing lighting, fog or grade. Read each relevant section in full and add its technique, API and starting values before its first build. Use §11.9 registered edits only for shape, material, density and composition. The original one-shot's art direction came from words. Keep generated targets out of the game.
5. **Order by what players see.** Cloud thickness and lobes §§3.3–4, leaf and cloth fill §2.10, architecture §5.9, vegetation §6, faces and contact §§7–8, impact and framing §§9.1–5, bloom §10.5, loading §10.8 and HUD §10.14. Test a single flight from cloud to shop. Inspect pylons, pillars, basket, first-person model, sails, cloud edges, undersides and shadows on that journey. Stage every effect where it actually draws.
6. **Separate builders and critics.** Keep fresh blind comparisons and the severity rules in §§11.5–6. Two consecutive rounds with no severity 3 and at most two severity 2 faults pass the visual check. At eight rounds log remaining faults. Change approach after two flat rounds. Diagnose a recurring fault in a debug view. Record departures, missing techniques, proof revisions, hardware gaps and unresolved fault IDs in the build handover. A visual pass cannot close the gameplay review.

[Back to contents](#plan-contents)

## 12. PlayStation studies

Ranked for how much each game can teach this particular zone. These are existing PS4 or PS5 releases, including an MMO, large-scale action RPGs, JRPGs and action adventures. The references are from published material. The comparison runs below are assignments for the team. No hands-on comparison or parity claim is implied.

**Start with the first three.** They answer what a finished sky village looks like at two distances, how players find their way underneath it, and why anyone would return once they can fly. Use the other seven at the decision indicated. Keep the art, characters, geometry, dialogue and mechanics original to the Reach.

### 1. [Granblue Fantasy: Relink](https://www.playstation.com/en-us/games/granblue-fantasy-relink/) · PS4/PS5 · art direction and character acting

Study the approach to Folca, the walk past a shop and a quest with party reactions. [Cygames describes reducing distant detail and refining the result while walking through it.](https://blog.playstation.com/2024/01/30/granblue-fantasy-relink-devs-discuss-crafting-an-immersive-rpg-world-for-ps5-ps4-out-feb-1) Watch which shapes survive the transition from island to street and how quickly dialogue gives the action back to the player.

**Apply at the first crossing.** Design Kitewick at three distances. One roofline and the windmill read across the gap, a distinctive shop silhouette leads to Tam, and moving hands, a plane and real shavings reward the last metre. Have Pim react to an actual flyby. Compare a continuous approach with the names hidden. Dense party effects would hide a thumb-sized target here.

### 2. [Gravity Rush 2](https://store.playstation.com/en-us/product/UP9000-CUSA03694_00-GRAVITYRUSH20000/) · PS4 · a city with an underside

Try the [Jirga Para Lhao market walkway challenge](https://blog.playstation.com/archive/2016/12/22/8-things-you-should-try-out-in-the-new-gravity-rush-2-demo). Leave a busy upper street, pass a structure from below, then find it again. Notice which protrusions and sightlines make the return possible.

**Apply at Millstone and the Belfry.** Carry a landmark through all three elevations. Blades above, a turning axle in the street and the same shaft disappearing through the keel. Test whether players can point to the mill after diving below it with the waypoint off. Keep an upright horizon and real consequences for losing height.

### 3. [Final Fantasy XIV Online · Heavensward](https://www.playstation.com/en-us/games/final-fantasy-xiv-online/) · PS4/PS5 · MMO progression through place

Compare the Sea of Clouds before and after earning flight. [Square Enix documents the relationship between aether currents, quests and flying.](https://na.finalfantasyxiv.com/lodestone/topics/detail/8fe819184fa9f441fe018c134584e3bd75a7a4d1) Sketch the second journey over the first and mark where the geography acquires a new use.

**Apply when a Chime returns.** A courier route crosses the player's original footpath. A familiar dock becomes a forward launch point. Let the player enjoy the board early and earn new uses of the sky later. Have testers draw a shorter route to a place they know, then take it.

### 4. [Genshin Impact](https://www.playstation.com/en-us/games/genshin-impact/) · PS5 · layered air on a small screen

Look across Chenyu Vale toward Yilong Wharf and descend. [The developers discuss terrain-sensitive fog, rock gradients and platform-specific choices.](https://blog.playstation.com/2024/01/19/genshin-impact-version-4-4-brings-new-friends-and-visual-enhancements-jan-31/) Compare the silhouette immediately behind the player with the third ridge out.

**Apply at the Great Updraft.** Keep gold-edged clouds below the whale, warm shadow on the keel and a clear band around the landing. Test the actual moving ascent on both rendering tiers. Can the player see the offered landing before having to steer? Preserve the fixed evening and avoid a blanket of haze over the playable layer.

### 5. [Marvel’s Spider-Man 2](https://direct.playstation.com/en-us/buy-games/marvels-spider-man-2-ps5) · PS5 · connecting moves

Study the [Talon Drone pursuit and Web Wings wind tunnels](https://blog.playstation.com/2023/09/15/marvels-spider-man-2-hands-on-report-gameplay-details-on-symbiote-powers-combat-ps5-features-and-more/). Count the moments where the player has to steer, can opt out or can recover. Observe where the camera looks as speed changes.

**Apply on the Kite Run.** Link vent, board catch, current, intentional early exit, lower shortcut and precise stop with no interruption. At 24 m/s a 500 m straight lasts about 21 seconds. Build bends with distant exits and a parallel slower line. Test a rider trying to leave as carefully as one trying to stay in.

### 6. [Ghost of Tsushima Director’s Cut](https://www.playstation.com/en-us/games/ghost-of-tsushima/) · PS4/PS5 · wind as information

Follow Guiding Wind across grass into a village. [Sucker Punch describes sharing wind, terrain and character data across effects.](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/) Watch for the order in which different materials answer a gust.

**Apply at the split sail.** A stiff rope responds later than a silk thread. They agree about direction. Distinguish ambient breeze from rideable flow with shape and rhythm as well as colour. With HUD hidden and audio muted, ask the player to predict which dock will receive the cargo before turning the vane.

### 7. [Horizon Forbidden West](https://www.playstation.com/en-us/games/horizon-forbidden-west/) · PS4/PS5 · believable work

Walk through Chainscrape from the working edge of town to the tavern. [Guerrilla describes the settlement, its people and their animations.](https://blog.playstation.com/2021/11/22/horizon-forbidden-west-an-authentic-world/) Follow one worker instead of watching the whole crowd.

**Apply in Kitewick.** Follow the roll of cloth from ferry to workshop to sail. Hands should meet the prop and the next person should have a reason to take it. Interrupt the exchange, talk, shop and leave. Check that the job resumes and the giver remains reachable. Prove a small number of convincing exchanges before increasing crowd size.

### 8. [Final Fantasy VII Rebirth](https://www.playstation.com/en-us/games/final-fantasy-vii-rebirth/) · PS5 · regional traversal

Study [Cosmo Canyon and sky chocobo gliding](https://ffvii.square-enix-games.com/en-gb/games/rebirth/world). Stand at the takeoff, name a landing and trace the intervening height changes. Look for optional places a player can discover while already travelling somewhere else.

**Apply at Anchorhold.** Frame a generous descent to Nan's dock and a line through roots to a hidden chime from the same edge. Keep free launches. A missed high path should naturally reveal the next low path. Test with an unfamiliar player who ignores the marker.

### 9. [Ratchet & Clank: Rift Apart](https://www.playstation.com/en-us/games/ratchet-and-clank-rift-apart/) · PS5 · action polish

Study the [Nefarious City gameplay demonstration](https://blog.playstation.com/2021/04/29/15-mins-of-new-gameplay-for-ratchet-clank-rift-apart/), especially the transition from traversal to combat. Scrub a Phantom Dash through anticipation, displacement and recovery. Note when control resumes and where the next threat is visible.

**Apply on the Gull.** Give Gust the same bodily preparation, timing and recovery when crossing a broken gangway and evading a sweep. Check the camera through a mast, once with particles disabled. A player must be able to move immediately after recovery without fighting a camera cut.

### 10. [Monster Hunter: World](https://www.playstation.com/en-us/games/monster-hunter-world/) · PS4 · ecology and boss mastery

Study a Rathalos hunt around the Ancient Forest's treetop dam. [Capcom's director calls out the dam as an opportunity for players who know the area.](https://blog.playstation.com/archive/2017/12/07/6-things-you-need-to-know-for-monster-hunter-worlds-ps4-open-beta-out-this-weekend/) Look for the differences between discovering a hazard, setting up its use and recovering after missing it.

**Apply to Grask and Butterhorn.** Draw a charge into the fence or catch Grask's anchor on the hold ring. The space should change visibly and stay changed. Ordinary play can still win. Compare two attempts on unchanged equipment and ask the player what they would try differently.

### How to use a comparison

Choose the matching stage **before** building. Record the reference, scene, timestamp and the precise player decision. Put an ordinary ten seconds of Sky Reach beside it at comparable subject size. Watch at speed, then muted, then frame by frame. Record the first missed cue, lost input, contact error or point of confusion. Change one cause and replay the whole approach. Keep both takes and the result in the evidence log. Measure production performance in Sky Reach itself.

[Back to contents](#plan-contents)

## Review checklist

Use this index to gather evidence for the [frozen rubric](https://github.com/project-wildshard/shard-showcase/blob/main/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md). Each question names a concrete scene to investigate. A pass on that scene alone cannot establish a 9. Keep reviewers blind to R1 scores and design intent. Use a separate clean score sheet for the independent review.

| ID | R1 | What to show or measure in V2 |
|---|---:|---|
| G1 | 7 | Does the live Westgate reveal hold up once the player moves? |
| G2 | 6 | Inspect a roof fastening at hand distance and recognise its purpose when the market rises. |
| G3 | 7 | Can a player see a landing both into and away from the low sun? |
| G4 | 6 | How often do real fight and dialogue views lose the subject? |
| G5 | 6 | Identify the four bands from unnamed, off-route frames. |
| G6 | 6 | Can a player see the next attack through the largest impact? |
| W1 | 5 | In five minutes, what did the player do without help? |
| W2 | 8 | Visit all four roads, both interiors and the quieter corners at height. |
| W3 | 7 | Show a side story changing the return from a main chapter. |
| W4 | 7 | Compare an ordinary foe, its rare variant and an elite in each band. |
| W5 | 6 | Did the player deliberately enter and learn each major fight? |
| W6 | 6 | Compare the decisions made during a hunt, boarding and a contract. |
| W7 | 8 | Spend a full session on the mill, courier run, windskiff and vistas without initiating combat. |
| W8 | 6 | What did a player find under the square before launch? What changed at the old wharf? |
| W9 | 5 | Supply the actual first-quarter-hour timing table, including long gaps. |
| W10 | 5 | Traverse bridges, launch points, landings and gangways both ways. |
| W11 | 7 | Observe a complete public event from warning to failure and recovery. |
| W12 | 8 | What would the player show a friend? Can they return to the flying market at will? |
| M1 | 4 | Follow one traveller from a road the player made to a rescue on the broadside. |
| M2 | 5 | Compare level bands, XP from fights, threat colours and giver marks before and after levelling. |
| M3 | 8 | Return to town, trade, repair, find a lead and leave on a new route. |
| M4 | 6 | Take an invitation and a contract while preserving the chosen quest. |
| M5 | 6 | Inspect actual purchases, useful loot and excess currency at four levels. |
| M6 | 5 | What did the player learn between the gift of a board and the first person following their line? |
| M7 | 4 | Compare visible tells with the damage timeline in mixed groups. |
| M8 | 7 | Fly the same course twice. Where did the rider improve? |
| M9 | 5 | Verify stance, holster, aim toggle and cancellation on each input device. |
| M10 | 7 | Compare the four ambience beds, combat cues and Chime phrases with a listener. |
| M11 | 4 | Check a second session for changed traffic, events and reasons to return. Record the fixed-sun tradeoff against the rubric. |
| M12 | 5 | After Harrow, would the player follow a road into another Wildshard zone? Why? |
| A1 | 6 | Inspect the Warden's close face, hands, outfit changes and carried equipment. |
| A2 | 6 | Follow a weighted landing, dismount, reversal and board catch across two moving decks. |
| A3 | 6 | Can the player tell contact, miss and recovery apart without numbers? |
| A4 | 6 | Identify pirates and elites from an unlabelled silhouette. |
| A5 | 6 | Does the body predict the exact direction and moment of each threat? |
| A6 | 6 | Identify four residents by proportions and tools alone. |
| A7 | 4 | Interrupt the cloth handoff, trade, leave and observe work resume. |
| A8 | 7 | Inspect the whale's weight and Zephra's articulation through a turn. |
| U1 | 8 | Confirm fresh start and Continue on the live title with a valid save. |
| U2 | 0 | Observe a cold load, playable kite, progress, retry and warm start. |
| U3 | 4 | Count persistent elements in motion and check the reserved centre. |
| U4 | ? | On the phone, rotate during a ride, conversation and fight. Record thumb comfort and missed actions. |
| U5 | 6 | Try simultaneous boss, objective, quickbar, chat and target updates on desktop. |
| U6 | 6 | Can a returning rider find the moving market from the old wharf and tell which is higher? |
| U7 | 7 | Plan a multi-leg trip using legend, fog, height, pin and moving destination. Single-zone cap 8. |
| U8 | 7 | Compare, equip and inspect a fitting with the pack full. |
| U9 | 7 | Follow a moving giver, fall, reroute and intentionally switch objectives. |
| U10 | 4 | Reply, meet a courier, trade, bulk sell and buy back without losing progress. |
| U11 | 6 | Check first-use hints, input names, repeat suppression and clean release UI. |
| P1 | 6 | Inspect now-finished props against the V1 placeholders. |
| P2 | 6 | Look for floating feet, bad sockets, seams and mismatched treatment in ordinary play. |
| P3 | 7 | Orbit town, keels, interiors, arena backs and all four exits. |
| P4 | 4 | Walk into Tam’s moving shop, jump across to the Gull and miss. Does the ferry recovery work? |
| P5 | 5 | Lose focus, die, save, reload and recover on every major platform. Check errors and fees. |
| P6 | ? | Record sustained on-device pacing, heat, resolution and the worst view in both orientations. |
| P7 | 4 | Show an unaided run, a death and retry, Oda's ending, victory and Continue. |

[Back to contents](#plan-contents)

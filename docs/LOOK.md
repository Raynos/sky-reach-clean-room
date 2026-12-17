# Gilded Air · Sky Reach V2

**Art direction** · A hand-painted archipelago suspended in the last hour of sunlight. One constant sun, warm plum shade, grass lit like brass, peach and ivory clouds, vermilion cloth on the Warden, cyan reserved for current and glass. A change in weather or a passing sail can hide the light. The sun stays put. In daylight the brightest point is the sun or the edge of the sail it passes through. Below ground the eye goes to the next door or the ringing Chime.

[See the first crossing and the new ways back](look/WESTGATE.md) · [Watch Oda and Zephra on both lines](look/HOMECOMING.md) · [Independent review](reviews/V2-CANDIDATE.md)

## Read receipts

- §§5, 6, 8 and 9 | [Heights Dock and the travelling bell](look/WESTGATE.md#4--hear-the-answer-from-the-other-pier) | Let the flukes in the pier point to a playable answer. A school of eight silver fish rises with the horn. The bell carries a live windglass on its own moving frame, with a lower sight line for the rider.


- §§5.4–5.9, 8.2 and 9.4 | Corwin’s windskiffs | Follow the sheer of a real clinker hull. Give the pilot a clear view under silk, with two working brass fans and a swallowtail for a rudder. Cut a sun into the stern so the charter can be recognised from behind.

- §§5.9, 8.2 and 9.4 | Rootvault, MeshBuilder and gustDrop | Hang eight flared brass bellows from the underside of the Keel, one in each opening between the roots. Sound the one that blows the rider back into the fight. Keep the normal current open beyond the west gate.

- §§8.2 and 11 | CameraRig, GlowStrip and the Crown HUD | Give the rider a view down the illuminated slope, clear the rail near the eye and honour a manual look. Track a moving gold collar with a hollow sight. Leave its centre and Harrow’s face clear.

- §§2.4, 8.2 and 9.4 | GlowBridge and swimPath | Raise the light from Heights Dock over the whale’s camp, carry it across the top of his breathing arc and open Kite Camp toward the descent. Both directions use the same luminous surface and collider.

- §§5.9 and 8.2 | MeshBuilder and GlowStrip | Splay the enamel feathers to a 5.3 m mouth at the first tile. Taper toward the original beacon posts. Share the outline with the on-foot action, board pull and distant guidance.

- §§8.2 and 9.4 | Flows, Brush and the opening shot | Let Brisa’s spare plank draw a reed-blue stroke above the first bridge from the player’s own footing. Let the grip go in the Orchard and preserve the split around the wheel. The stroke must disappear when the rider peels away.

- §§8.2, 9.4 and 10 | CatmullRomCurve3, Rig and OdaJourney | Give the freed Zephra an arc-length spine through the Orchard. Bank into the bend, look back at Oda and answer the three Chimes. Keep the rider's hands on the board and the camera.
- §§9.1b and 9.5 | BufferGeometry and ShaderMaterial | Trace the true outer quills into long ribbons that break into short, sunlit curls as the dragon dives away.

- §§8.2, 9.1 and 9.4 | Pose, the shared lit material and EnemyViews | Feed actual hits into each creature’s body, then let ears, fins and wrists follow. Keep the 0.015 centre and a hot edge. Preserve the silhouette for at least 0.34 s on a normal finish and mask the near side of an enemy that crosses the lens.
- §§9.1b and 9.3 | BufferGeometry, DynamicDrawUsage and ShaderMaterial | Fold six coloured paper pieces into the prevailing wind on a finishing hit. Start with a 0.41 s delay and 0.75 m radius. Clear the centre and keep the red wind-up visible. Compare the same frame with and without the draw.

- §§7.2 and 8 | BufferGeometry, whaleSurface and the shared skin vertex program | Fit the upper tail to the true deck triangles in local XZ before building normals. Start easing the swim hinge behind the rider from local z −26 m. The last 7 m of approach should be steady underfoot even when the visible stroke exceeds a metre. Keep the outer fingers and the flukes swimming.

- §§5.9 and 6.4 | MeshBuilder, Kit, boards and laundry | A 3.50 m woven saddle path climbs the whale from the tail. Lay its three sections against the same four points as the walkable surface. Keep side lashings below the ankle and the opening at full width. Mark the ascent with gold wing tips, a pair of camp lights and dyed cloth with a free hem.

- §2.4 | BufferGeometry, BufferAttribute and ShaderMaterial | Ground the soles of the hero and passers-by on the real floor. Start with 16 × 27 cm radii on each foot, a broader 52 cm pool in plum, a 22 m draw limit and a soft fade by 82 cm above ground. Fit a tangent plane to moving decks and ramps, share one dynamic draw and bound landing shadows for larger creatures.

- §5.9 | SceneryBuilder hanging pipe mouths | Tie three stepped bronze resonators to the northwest face of Echo. Keep the openings below the lip of the shrine and clear of the board route.
- §§9.1, 9.5b | updraftVisual and gustDrop | Follow the blue columns out from under the rock before cresting the chime island. Start with 5.12 m mouths and 2.24 seconds. Set the third to 6.3 m to reach the shelf. Recheck the ordinary board jump and both bearings by the cliff.
- §§7.1–10 | Humanoid and takeHold | Dress the market from the same skeleton as the named cast. Use real hand contacts and head turns within 10 m, sample fewer poses outside the stalls. Check the sightline through a customer and a seller from the Warden’s shoulder.
- §§5.9, 9.4 | MeshBuilder with moving goods | Start a throw at the seller’s hand and end at the buyer. Keep the interaction strip for the regulars, the main quest, the look input and the approach to the dock clear.

- [Lantern Tide](look/TIDE.md) · [The Crown counter](look/COMBAT.md#eight-beats-on-the-slate) · [Music](look/SOUND.md) · [Island underworks](look/ISLANDS-V2.md) · [Playthroughs](look/PLAYTEST.md)


- §§5, 6 and 9 | [Speaking cast](#the-westgate-exchange) | 24, 30, 60 and 90 Hz delivery, 1.54 m back fitting, both mesh densities. UV in the sway and transmission bytes for plain finishes 29–31. No new material, draw or atlas.
- §§2, 8 and 11 | [Return after a hit](#after-a-fall) | full 2.6 s knockout or 0.7 s cloud catch, three normal HUD sizes, one recovery clock.

- [Kitewick architecture and launch](look/KITEWICK.md) · §§1.4, 2.10, 4.7–10, 5.9–11 and 6.4. The town's receipt lists its APIs, dimensions and starting values.
- §11.1–10 | shared staged lenses, actor view and gameplay | V1 `ad83760`, 402×874 portrait, 874×402 landscape and 1440×900 desktop. Real hardware and Jake's sign-off remain open.

## Starting material

[The remake plan](V2-FULL-REMAKE-PLAN.md) sets the world, first review and staffing. Preserve the [V1 golden album](media/golden/README.md). Keep the two light treatments switchable in the preview. Stage the same turn, clock and crew before comparing.

| Guide | System | Starting values |
|---|---|---|
| §1.2, §1.8b–d | WebGLRenderer, selective shared shader chunks, meter per pass | Query tier before construction, mid on touch phones, full quality desktop. Keep 4 samples at mid and high. Compare draw counts and triangles separately for scene, shadow and post. 184 draws and 671k triangles on phone, 600 and 2.65M on desktop are provisional budgets. |
| §2.5, §2.9, §2.10 | shadeToon, sky/ground bounce, thin fabric | Sun direction (1, 0.25, −0.185) normalized. A 0.015 shift lets the beam clear Highmeadow and cross Tam’s cheek as the window opens. Keep a pale key. Mix toward neutral 70% for leaf fill, wrap 0.38, lift 0.22. Keep the scarf visible in shade. |
| §3.1–4 | skyHaze and applyFog, high cloud, rolling banks | Clear nearest 12 m. Limit optical coverage to 86%. Mipmapped billows with two thickness samples at 0.03 and 0.085. Lobe bases at 0.05, 0.105 and 0.2. |
| §3.5, §10.2–6 | bright pass, shafts, final composite | Use partial peak-channel mapping at strength 0.55. Try exposure 0.91 and 0.88 on this game's sun, threshold 1.15, bloom 0.22, shafts 0.19. Retain warm coloured toe. |
| §1.5, §10.8–9, §10.14 | boot, comparison and play | Match ignition to the first rendered world frame. Switch whole looks at the same instant. Reserve the central 30–70% by 22–75% of the phone for play. |
| §4.1–2 | Blended normals and stratified stone | Keep 85% smooth up normal and reduce harsh seams, place the breaks in the mesh. |
| §4.3–5 | Filtered packed material field, ground grit, exposed plates | 512² in linear channels, cover 2.7 m and 8 m. Fade small grit to 60 m and avoid glossy dry stone. |
| §4.9–10 | Wood, moving grain and amber glass | Decode axis bytes 4, 8, 12 on the rest pose. Preserve joints and wear while the whole town moves. Keep lamp colour close to 3:2:1. |
| §4.12 | Specular AA and cloth, steel, polished wood | Start dry roughness 0.8 and worn metal at 0.32. Vary with the normal footprint. Check a tilted moving hull. |
| §9.1–3 | Amber rim, parcel wake, streamers | Rim power 2.6, edge gain 0.9, centre 0.015. Fade a streamer that comes within 1.6 m of the lens. Give a route one set of wind strokes. |
| §9.4–5c | Approach, arrival and view of a moving platform | Preserve a landing sightline at 5.7–6.6 m. Show the workshop from the door. Use the ordinary rig during play. |
| §9.7 | Retained flight path and bridle | Build the road from the chosen Catmull–Rom curve, place the passenger on the same curve and tint the line with tension. |
| §7.1–3 | One fitted skinned cast and one set of expression controls | V1 has 23 joints with one influence per vertex. Fit one common skeleton, add weighted elbows, collar, cuffs and lip corners, use 16–28 sides at close range. |
| §7.4–6 | Fitted brows, lids and eyes, skin masks under the visor | Dark limbal ring, a separate corneal highlight, shadow under the upper lashes. Fit each surface to the cheek. Socket and lips use baked regions. |
| §7.7–9 | Brim, expression, warm reflector | Use a neutralised sky bounce. Aim for a 0.3 s response, lip lift under 8 mm, partial upper lid occlusion. |
| §7.10–12 | Bounding volumes, distant rig and hair | Expand bind spheres, share outfits by key. Taper and overlap hair clumps. Use curved shoulder pieces instead of round joint covers. |
| §8.1 | Head and eye targeting | Max 0.8 rad on the head, 0.4 on the eyes, lift for short speakers. Blink with a lower-lid follow. |
| §8.2–4 | Contact and gait | Heel contacts at quarter and three-quarter phase, match duration to travel. Lock work poses to the three real grips on the moving ship. |

The first full flight and the launch comparison use the same collision deck. See the [private journal](https://wildshard-sky-reach-v2.raynos.chatgpt.site) and the [whole-cast brief](V2-FULL-REMAKE-PLAN.md#7-one-art-direction-from-loading-to-landing). Preserve the sparse V1 look in its own revision. The remake targets materially rich original models across the entire zone.

## References measured before lighting

These are composition and value studies using published game frames from [the developer's article on Chenyu Vale](https://blog.playstation.com/2024/01/19/genshin-impact-version-4-4-brings-new-friends-and-visual-enhancements-jan-31/). The art stays in its owner's publication. At 360 × 202, take display luma over three 9 × 9 patches and HSV saturation on the far patch. Ratios are approximate screen projections and the horizon is inferred behind the terrain. Sky is estimated by visible area.

| Frame | Shadow / height | Horizon from top | Near / middle / far luma of 255 | Far saturation | Sky |
|---|---:|---:|---|---:|---:|
| [Party in meadow](https://live.staticflickr.com/65535/53469419755_2f3aa5732a_h.jpg) | ~0.55 | ~40% | 84 / 128 / 188 at (102,153), (121,128), (211,57) | 7% | ~11% |
| [Stone arch](https://live.staticflickr.com/65535/53469419735_8af1ff8005_h.jpg) | ~0.48 | ~66% | 62 / 101 / 166 at (72,120), (63,68), (254,86) | 35% | ~2% |
| [Sunlit court](https://live.staticflickr.com/65535/53468094677_d58d1a3bec_h.jpg) | ~0.35 | ~61% | 139 / 186 / 193 at (310,142), (267,96), (10,109) | 17% | ~20% |

The contrast rises from a distinct dark shape to a light, less detailed background. Keep more sky and a longer shadow in the Reach. In V1 the shaded foreground, next island and distant ridge fade into a similar rose. Try **Sun through paper** with a bright linen fill and soft honey light, then **Gold against plum** with a clear canopy, stronger local contrast and muted violets under stone.

## Renderer choice

Baseline inventory is 18 hand-written ShaderMaterial construction sites with zero onBeforeCompile patches. No on-device reading is available. Follow §1.8b and §11.4 and keep WebGL on this pass. No failed WebGPU spike is implied. Preserve the same shader interfaces for materials and keep the V1 renderer accessible in the archived revision. See also [performance and atmosphere](reference/max-ladders.md) and [rendering APIs](reference/threejs-ecosystem.md).

## The cast at arm's length

§7 and §8. The close Warden and crew share the same skeleton and equipment sockets as their riding, walking and work poses. Hood, hairline, eyes, cheek planes, wrinkles and the four layers at each cuff are authored surfaces. The same leather, cloth and skin material codes work in the sun, the shade of a sail and the light trial. A separate low-detail mesh takes over beyond conversation range. Build the studio, serve the result locally and run `node tools/v2/portraits.mjs http://127.0.0.1:5287 /tmp/cast warden,tam,oda,maren,ilse,brisa,ora face,talk,full,gear` to inspect all sides in the running renderer. The lab borrows the square and moves residents temporarily. It doesn't retouch the light or replace game models.

The first inspection found a fan turning sideways through the chest and trouser panels crossing the uniform. Both were visible at rest. The folded fan now hangs flat from the sling, and the skirt is flared and follows both knees. Oda has her pinned sleeve. Early looks still need individual gestures and stronger cloth contact. The 17-person capture on desktop is a model inspection, with movement and phone checks separate.

## Resolved contact shade

§2, §10. On high, use 16 screen-space depth samples and a seven-step sun contact trace for nearby surfaces. Mid has nine samples. The last governor tier and low skip the effect. Reconstruct view metres using the projection of the current frame, so the portrait and landscape lenses both put a shadow where glass meets a frame. Confirmed with the Warden against the workshop, Tam's leather apron, the outdoor market and the launch on emulated touch. The 18-second [portrait study](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#cast) records the in-game geometry and lighting. The camera orbits a temporary lineup in the square.

## At Tam's bench

§8.3–5. The plane, shears and pestle use the grip curves in `world/kitewick/tools.ts`. Each artisan pauses their own tool during speech. The wrist follows the tool in two links, with the elbow constrained outwards. On the first run Ilse missed her shears by 61 mm and Ora reached the pestle only through the inner half of its turn. Moving their feet brought maximum primary grip separation below 8 mm across a rotating, pitching deck. Run `pnpm exec vitest run tests/render/crew.test.ts` to check grip, conversation state and skin influences.

## Flying through the cloud sea

§3 and §10. The horizon now has thickness. The warm bank climbs in the sun's frame and the low layer wraps under all four edges of the cube. Each texel stores distance, transmission toward the sun, light from above and a little local variation. The sky shader integrates both volumes separately before the sun and shafts. Only the lower deck tiles. A bounded drift keeps the tall banks in the distance during a long campaign. The first pass had peppery blue shadow and a hard seam along the lower bank. The second favours large shapes in the shadow and small curls along the edge. At high quality the two maximum step counts are 51 and 33, at the governor floor 23 and 16. The far field can reuse its last integration for at most 79 ms, provided the new lens still fits inside its margin and the rider hasn't moved enough to see parallax. The solar disc still updates at full frame rate.

Serve a studio build and run `node tools/v2/skyline.mjs http://127.0.0.1:5287 /tmp/skyline dpl plum`. The 14 directions include open water, the lowest interval under Westgate, head-on sun and backlight on town. Desktop and two phone-shaped viewports completed with no WebGL errors. These checks use desktop Chromium. Device cost and sustained frame time remain separate measurements.

## The underside is another coast

§5.2, §5.4–7. The original profiles shared one radial taper. Extra noise only put bumps on the same triangular silhouettes. Six families of shoulders now lose material at different depths. The hard ledges dip along the bearing of the old sea bed. Their weathered faces use the same strike in metres as the shader and are part of the actual solid. The high holes at Anchorhold keep their original shape down to the bottom gallery. At range the chipped edges collapse to the strongest two rings, then disappear. A 14-view flight pass from the western edge went from 2.52M total triangles including sun shadow on one view to 2.31M on that view with these ranges. Phone GPU time remains to be measured.

The initial cut turned up a problem in the old Orchard line. The flight could enter rock at the beginning of the dive and on the pull-up. Recessing both cliffs in the radius function moves the bridge anchors and living turf together. Retiming two dive points keeps the board above ground until clear of the takeoff. The underpass, recovery net and game collider are compared in `tests/render/keels.test.ts`. The four flight, campaign, ship and zone suites then passed with 37 checks. A previous high-concurrency run timed out on the 300-second Gull sweep.

## A bearing from below

§5.9 and §6.2–4. Glimpse a steel bell with three luminous collars under Echo, the swept vanes under Gale and the short dipped brass teeth under Ember. Timber collars and fish lamps cross the broken beds at inhabited ledges. Root arms split into whip tips under low terraces. The attachments follow the actual diagonal of a cliff triangle, in a separate seed stream. No new traversable platforms are implied by the timbers. They carry the rigging and lamps. The ground and the exposed stone under them remain solid. Check the view with the skyline tool using `bells,echochime,hearth,wood,cove,homes,rootfall`. The first root trial was almost invisible under the deepest rock, so some arms now start on the second and third outcrops.

## Under the blossom

§6. Frost-pink flowering boughs, young and sun-faded leaves, ash and resinous shoots grow from the forks of the trunk. Each of the eight painted sprays has its own leaf shafts and veins. The bend runs down its midrib. The tips move farther in gusts than the branch joint. The depth pass casts the same leaf shapes into the grass. The back of Old Mossback carries a little grove on his moving support.

At the Orchard in `tools/v2/skyline.mjs`, the old pink globes closed off the sky between the trunks. The first cut left repeated fan shapes at eye height. The second made the cards smaller, curled the extended shoots and kept the sprays on both sides of each branch. Check `roses,roofline,lantern,edge,green` from a desktop and a portrait run. The same seed leaves the path, grass and local clearings in place. The nine matching comparisons are in [the island gallery](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#world).

## A current you can follow

§3, §8 and §10. Looking down caught the low river, then left the rider watching the cliff while the turn went by. The camera now aims toward a point up to 0.39 seconds along the current and shortens the boom as the board catches. Manual input and the visual correction stay separate. The broad trail fades near the lens and the unused line drops away. Gold goes over the bridge, blue under it. Wake lines follow the actual wind spline.

Use `tools/v2/take.mjs` on the studio build with landscape and portrait touch layouts. In Easy catch drive straight for 91 frames at 30 Hz, then brake for 21. In Deep carve look down 57 CSS pixels before the first push, drive for 114 and brake for 23. The working take reaches the roof at x −125.4 and x −126.6 respectively. In Deep carve a later brake at 130 carries the rider over the awning into the square. There the camera briefly clips cloth. Keep that one open for the camera pass. The phone layouts are emulated in a browser.

## Carrying an island

§5–6 and §8. Old Mossback's skin uses a continuous section through the head and tail stock. Folds run under the jaw and the leading and trailing edges of each fin have separate profiles. Fins, feelers and flukes share a swim clock with the depth pass. On the moving flank, the mottling lives in bind coordinates. His theme raises the light in the spots. Each eye sits on a curved patch sampled from the cheek. The first iris looked startled. Lowering the lid at the far corner and darkening the whites gave him the quieter expression at board height. A rider crossing his cheek draws the pupil.

The back the rider stands on retains its tested collision. The new skin, blooming roof, shortened grass under the stepping stones, ivy, tents and carried lamps all inherit that mover. The blade tips move independently. The other camps share the curved canvas, stitched borders and enamel furnishings. The bench on the ferry has a bronze bell at the route sign. It strikes once before a stop, twice just before the boat leaves. The metallic partials decay across the first 0.547 s of travel until the returning clapper taps again.

In `?studio=whale`, A follows the face and C the flukes. B returns to the same player aboard. Check the movement against `moss-hello,moss-kin,moss-tail,moss-up` in the skyline sweep. The 18-second film on [the journal](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#whale) uses A, C, B and keyboard input for the walk to Suli. These are curated angles. The back of the island, nose and cockpit also need to read when the player enters from the Great Updraft at an arbitrary lap time.

## A field guide that moves

§§5, 6 and 8. Seven wild families now use independent expression and locomotion rigs. The ram scrapes the grass. The front legs flex below the shoulder and the chime hangs from the neck. Meg puffs up around two reeds. Driftrays flex a single continuous membrane through the shoulder and carpus. Crows fold rows of feathers over the same type of bend. Gloomwing fingers stretch three scallops of membrane. The ears and jaw lead the bite. The Rootling leaves remain visible at its physical ground height and the bulb springs up through them. The Keelwarden wears a broken arch and a garden. Turn the vane to see the gates lever open over the rotor while the braced shoulder drops. Clipped masonry samples its quarry marks in bind space, as do fur, flight feathers and nacre.

The [field guide](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#wildlife) pairs 23 variants with the frozen build. Recreate a selection using `node tools/v2/field-guide.mjs http://127.0.0.1:5287 /tmp/guide elite_butterhorn,elite_meg,elite_sunscale,elite_mothergloom,rootling_rare,boss_keelwarden,elite_skyrender full,face,windup,above d plum`. The camera follows the same pose on the same patch of Goatfell in both builds. The ground sample uses physics. The old analytical point there floated 21 cm above the collision triangles. The 21-second film runs each rig for three seconds. The selected pose studies exercise live skins and animation. The poses use a manually supplied state, so the gallery doesn't measure reaction time, damage or performance in a crowded fight.

Initial checks found an orb occluding Meg, a too-regular fur collar, stray shadow geometry in the overhead arch view and a first lip on Mother Gloom that read as a second muzzle. All four were revised before capture. The next distance check belongs on the riding line under Sunscale and in the actual Echo and Rootvault fights.


## A sparring field, a kite and the delivery

- §6.4, §8.1–4 | Shepherd's rails, split planks and fan contacts | One crossing in Goatfell, 4.5 m along X. Old Butterhorn exposes the cache at his actual impact. In the workshop, Start and K or the fan can return a charge or a puff. The third take rewards a late sidestep. See the [sparring comparison](https://wildshard-sky-reach-v2.raynos.chatgpt.site/?trial=meadow#compare).
- §9.4–7 | Brush, three folds and a moving deck | From Tam at local (−14.9, 0.08, −3.9) a paper dispatch kite leads a gold thread past the fountain. Take the board in the air. Only engagement with a pilot current pulls the town. Let go to settle at the brass inlay. Steering, manual look and walking aboard are available through the climb. Handoff, gold against plum, Deep Carve and the fitted road are Jake's choices.
- §7.1–2, §8.1–4 | ReachTravel, takeHold and the two working hands | Keep the actor, prompt, job and talk view on one person. A resident walks at 4.2 m/s, a courier flies at 24. Brisa takes the first connection herself. Subsequent deliveries use the teal post jacket. One teal bolt goes from Corwin to Ilse, to Tam and out with Brisa. The carrier leans into the pass. At a workbench, set the bolt down clear of the tool.

For the crossing, a hold forward, jump and mount from Tam's reached a supported stop in all three layouts of the browser build. The 60 Hz physics case is in [v2Flight](../tests/world/v2Flight.test.ts). The two touch runs used a virtual phone and overlapping touches. [The parcel observer](../tools/v2/parcel.mjs) seeds a successful ferry, advances the actual delivery at 30 Hz, samples the hands and checks world positions throughout. In this run the largest gap between an actor and its talk point was below 0.001 m. Separate from this staged study, the [campaign record](look/CAMPAIGN-HOOKS.md) includes both rescued and repaired shipments.


## From Westgate to the Storm Crown

§§4–6, 8–9. The [Handoff](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#handoff) uses the live stereo bus on an uninterrupted 687-frame run. Start in `?studio=launch`, dismiss the studio strip, press G, hold W for 166 frames at 30 Hz, Space then R, coast at the gold marker, and dismount at the next pier. In portrait the follow boom first clipped the door and the lantern obscured the departing rider. A second sweep from the pivot and more clearance under the lantern keep the launch readable. The east workroom corner is now open to riders from Maren's stall. The building changed after the film.

The Cinder Gull's eight-point star repeats on belts, hats, packs and shoulder clasps throughout the [crew list](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#corsairs). In the first pass the lamps' shoulder loops flew at the ankles because their bind points were in pack space. The loops now start at the pack and cross the shoulder in chest space. Grask's silver beard and diving bell separate his silhouette from Emberjaw's hot iron jaw. `tools/v2/field-guide.mjs` shows all fifteen pirates in the same place, at the same relative camera distance as V1. The job-specific gear lives inside each existing figure's draw.

The [dragon study](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#dragon) uses the actual enemy view. Its 49 spinal joints follow the battle positions including the three exposed targets. The joints between them roll under the enamel plates. Each pair of webbed fins has a second joint nearer the tip. Free the last clasp to see the entire back rise, followed by the last tail pennant. A first pass swept the front fin across the amber latch. Its inner rays now sweep forward. The open gem and the two split doors use different joints. The unbroken collars stay dark. Both stone faces lie inside their 2.6 m target sphere. All three chains retract through the same floor socket positions used by the Crown builders.

For a repeatable art check use `node tools/v2/crown.mjs http://127.0.0.1:5287 /tmp/sky-crown face,whole,player,seal,iron,port p` with the studio build on a disposable origin. Use `orbit,breathe,release d` for the staged film. The full encounter at the art check drew 144,790 triangles across seven meshes, plus one breath surface when active. This describes the creature and restraints alone. The film uses staged phases, a stripped HUD and the earlier arena floor. Gameplay checks are separate. The three Chimes play on acquisition, at the matching broken shackle and together after victory. Loading a partly cleared checkpoint silences the earlier break.


## The wheel and the hollow

§§6.4, 8 and 11. A moving chain of buckets and the pieced sunwheel wrap two real routes. Both lead to playable landings. The loft lifts freight past the grain floor. The hollow cuts through the wheel, serves post and lets the rider beat the returning basket. The net and its two gusts remain clear of the turn. The timber aprons follow the collision triangles. Dell and the kid in his lap are rigged riders. Follow the passenger, sign for the load at the counter and ride back. He can also travel on the first post road.

[Millstone](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#millstone) combines two native keyboard runs in 21.2 s with stereo game sound. In a local copy of the hosted build the signatures went from 0/0 to 1/0 to 1/1 on keyboard, portrait touch and landscape touch. These phone layouts used browser emulation. Board dust stayed too high during the last flare. Moving the spray beneath the tail kept the rider visible. A landing in Windfall shallows now throws water and plays a wet step. [Storm Crown](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=crown) now has separate fight starts. Leave the challenge idle and the dragon remains attached to the irons. Starting on the controls and opening three collars took about 22 s on both keyboard and portrait touch. That is the opening of this encounter.

## At the boardwright's

§§2, 6 and 11. A board needs its own silhouette when the rider is turning away. Look for the split amber tail on Tam's spare, blue rails on Swiftwing, the battened silk bow on Kitewing and the layered china feathers on Galeheart. All have a shared outline for the pad positions. See [board](../src/entities/board/) for the separate veneer, stitched welts, repair swatch, fittings, glowglass and rotor. The tail picks up the flag set by the story and the shop changes a real fitting. Each part has a geometry cache by cut. The windmill belongs to its rider.

In a posed turn the old rear sole went 17 cm below the board origin. After solving the two legs, a full bank holds the heel within 2 mm of each pad. Test both ways with the Warden, Brisa and Oda. The four local equipment examples in `node tools/v2/sailboards.mjs http://127.0.0.1:5287 /tmp/boards plank,swift,kite,gale deck,sole,ride,carve,tail d` take 18,898 to 25,382 triangles and three or four meshes each. Staging uses the inventory equipment path on a disposable level-ten character. The Quick Turn tabs sit under the heel. The Long Glide foils sit farther aft on Kitewing to clear its existing bow sail.


## When the orchard lets go

§§5.4, 6.4, 8 and 11. The first neutral ride now ends on the grass by the bridge. A rider who keeps climbing can go straight to Kitewick. A hundred real pieces of fruit and a matching fall of leaves share the tree. Their launch velocity, gravity, local ground height and bounce decide where the ram can actually reach one. A reversal starts the truce. The AI walks up, plants its feet, bends both knees, and the same apple rises from the path to its muzzle. Listen for three bites. Swinging again breaks the truce. Portrait leaves space for the apple until the player looks or moves.

The [orchard take](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#orchard) uses keyboard controls, the ordinary combat clock and stereo sound. All three layouts reached the bite with 120 HP. A random starting radius originally made the same key timing work on one rehearsal and fail on another. The practice group starts at a fixed distance. The live story keeps its wandering ram. The starter trial now uses Oda’s Reed Fan. The warning at the edge of the screen shares the attack clock with the mark under the ram. On the ground, the painted attack follows the actual facing and the grade of the hill.

## Reading the Warden from behind

§§2.10, 6, 8 and 11. At the boardwright’s, the goggle strap cut through the hair, two diamonds floated over the sleeves and the raised knee pierced the long coat. The [new cuts](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#wardrobe) compress the hair beneath the strap, roll the shoulder braid over the arm and split the riding coat at the saddle. Check the letter seals in the courier's bag, the little dial on the left wrist and the satin lining of the high cloak. A low lead wrist and a trailing elbow now balance the lean. A standing pose, a hard carve and a bank to the other side all keep the same two boot targets.

The [twelve fans](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#fans) keep a physical spread instead of scaling flat in X. The arc narrows onto the sling, snaps open before contact and closes partway during guard. The paintings follow each fold. Read a packed normal through its signed, normalized components. The fourth byte is padding. Copying the buffer as if it were XYZ turned part of the metal black. A reverse angle, a sharp bend and the half-float scene buffer caught the error. The corrected reverse of Galewing had zero non-finite samples at 1360 × 820. The [gear fixture](../tools/v2/gear.mjs) equips the actual item on a disposable character and uses the market light for all 12 models. Their prints, radius and normal lengths are checked through four openings in [fan.test.ts](../tests/render/fan.test.ts).


## A string close to the lens

§§2.10, 6 and 8. The camera used to cut to an empty glove as Oda said “Hold this.” She now lifts the reel by the red handgrip and casts it to the Warden. Both wrists solve to the load. The reel spins once and gravity pulls its arc down into the waiting palm. The flax narrows in dialogue. Its normals follow the line. The prop uses the same close material as the things the Warden carries, so scenery fading no longer eats the thread.

In a new game on desktop and portrait, both conversations completed with the starter kit intact. On emulated touch a walker passed Oda without speaking, rode the Orchard wind and landed on the shoulder beside the ram. The same approach with a 120 px upward swipe and forward stick kept the Warden on the high road. A jump tap did not count as steering upward. Both input layouts also finished a ride with Oda from a prepared final quest. The two focused suites passed all 20 checks.

## Read a kite from below

§§5.9, 6 and 11. The [Red Kite study](../tools/v2/field-guide.mjs) uses the same enemy view as Bessa’s watch. The first four triangles have become scalloped silk over five reed bows per side. Gold and cream follow cut edges of the cloth. Set the eight-point eyes between the poles, with turquoise for Red Jory. The grips and sleeve contacts are solved in the banking frame. Both wings hinge to the bar on landing. Test the palm error through the bank, the view from the ground, the view straight down and the first frames on foot.

After saving the first shipment, a staged arrival on the wharf let a level-five Warden step aboard, ring the bell, wait for both red sails to descend, lash the indicated cloth skids and receive 28 marks. The deck travelled 15.15 m on desktop at 60 Hz and 15.65 m on emulated touch at 30 Hz. A fast touch run caught the HUD waiting 200 ms to expose its button. The button now follows the live interaction every frame. The second tie appeared immediately on both runs. The next end and the number of ties secured also follow the job in the corner of the screen.


## How a village takes flight

§§2.1, 2.10, 6.4, 9.4–5 and 11. The [launch](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#handoff) begins with a real tool in Tam’s grip. His wrist aims at the anvil on the three knocks at 0.375, 0.563 and 1.125 seconds. His plane slides away as the town takes weight. He tries to catch it, and the roof crew look up. The hand stayed within a millimetre in the [close inspection](../tools/v2/release.mjs). The staged street camera is separate from the 22.9 s keyboard film, which follows the actual handoff and includes sound. The later [cloth pass](look/KITEWICK.md#following-a-fold-from-the-market-into-the-sky) brings the prints into the light on the deck.

The [keepsake study](../tools/v2/keepsakes.mjs) stages a disposable character at the wharf. Every rare and elite proof has its own badge. At Wick’s you can hang one at a time. Above Ora’s stall five oscillating chimes play a pentatonic scale as the Warden runs under them. Twenty-five additional finds place coloured beads on those pendants. Brisa’s clock compares a real delivery time with 61 s. At the last stall the finished village kite wears the player’s patch. The stall, chimes, badges and clock use the same moving parent as the town. The journal’s sample clock and collections use seeded values. See [Optional play](look/OPTIONAL.md) for the earned ones.

## Ring the bell, cross the hold

§§5, 6, 8–9 and 11. Two sounding bells point down into the [Sunken Belfry](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#belfry). The main bell strikes before four sections of the bronze and enamel shell travel apart. After the initial 1.20 s cue the wind strikes the player. Looking or steering releases the guide. In the playable study, ring once, let the board climb until the grove levels out, move forward over the flags, then step off. Desktop and both emulated touch orientations ended on the moving back at (51.0, 361.4, 149.9) with the same timed inputs. The continuous 17.90 s film uses a prepared starting state and keyboard input. The full journey separately earned the ascent. The return current from Heights passes under the earlier part of Mossback’s circuit so a delayed departure still lands on the wharf.

On the [Cinder Gull](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#iron) alternating iron links pay out from Grask’s hand. The shield opens when the hook catches the deck ring. Both ends follow the moving ship. The [anchor check](../tests/render/graskAnchor.test.ts) tracks the wrist, ring and return. With a nine-second wait on deck before starting, either a ring catch or a sidestep left 447 HP on all three layouts. The actual attack tests and alternate exits are in [Combat](look/COMBAT.md) and [Campaign](look/CAMPAIGN-STATUS.md).

A cancelled swing no longer leaves a misleading flash. The painted edge and its two trailing threads appear with the resolved simulation sweep at its measured position, heading, angle and reach. The first fan stroke used to show 3.2 m at 1.100 s in the keyboard run. Its actual 150° sweep now draws at 2.7 m at 1.167 s, and a last-moment dodge leaves no stroke.

## What you find on a second visit

§§2.10, 5, 6.4, 7 and 11. The camps and walkways carry the story outside the quest log.

- Eight little prints above Windfall are individual layers of ochre, indigo, jade and red geometry. Each vista pins one to Pim’s board. A five-view save leaves three empty clips. The wind turns each sheet about its clip.
- On Mossback six folded birds rest on the rack behind Suli. The repaired birds depart at 216 ms intervals and circle above the fire. The launcher, flying shot and camp share the same pleated wings, bill and bridle. Live projectile pools retain their own paper, red silk or gold weave across equipment changes.
- At Crow’s Perch twelve flame surfaces curl above the signal bowl and 24 sparks lift out on the same wind as the grass. The bronze bird opens its wings in two movements. The lights turn on when Hesk’s home route opens. A [real controller check](../tests/game/brisaRescue.test.ts) walks from the bowl up the 36 treads, summons the board at the gate and rides home.
- Marigold, Pip and the other three lamps have separate turning cages on brass hinges. After the hand-in two strings of smaller lights trace the actual curve to Sunnock. Pip’s post stands to one side of the entrance so you can ride between it and the sign.

- Dell’s three recovered bells have separate clappers and pitches. Fan an individual bell or stand back and sweep across the row. The ribbons at Goatfell follow the neck as each animal tosses its head.
- Quill’s cargo looks back from a crate of “lamp oil”. Try stopping a few paces away, then move left and right.
- Below Fisher’s Cove, lines carry the weight of Nan’s patched net up to the rock. The platform stays level at the centre. The [landing check](../tests/game/brisaRescue.test.ts) dropped the Warden at nine points, including the cliff edge, and rode the hoist.
- Corwin flies the saved patch. The same [study](../tools/v2/keepsakes.mjs) compares his plain pennant, the patched one, and Brisa’s two clock outcomes at 43.60 and 70.38 seconds.

[The second visit](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#returns) collects 21 in-engine views of the ten endings. These photos set story flags for the views. [Optional play](look/OPTIONAL.md) records which outcomes were actually earned and how.

## Lookout Rock

§§2.1, 5, 6 and 11. From the path you can see the lookout watching the sky. The [first talk](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=encounters&variant=pim) swings round to the same view. Old Mossback rests on the western stretch of his lap until the ship forces him to swim on. The distant Cinder Gull shares the encounter's hull and sail buffers. Her later deck, interior and boarding routes stay closed.

The three spinning highlights on Pim’s telescope belong to nested brass tubes. The eyecup meets his right eye and his left hand follows the objective in as the tubes slide together. Brisa grabs her flying cap, heels still on the hillside. Nine open silk windsocks hang above the lake. Each section follows the previous one at the same seam length while the tube empties. The ends of the near fish fall last. High grass folds below a close lens so the steep bank stays visible when the camera drops.

The ship and the three approaching kites use a [single flight clock](../src/game/director/lookout.ts). A quiet reader can watch them wheel over Windfall for as long as they like. The fight begins from their actual positions. [Four releases](../tests/director/mainQuest.test.ts) closed the dialogue immediately and after 3.05, 8.15 and 33.3 seconds. In each case three airborne enemies picked up within 1 cm. Restoring a pending raid uses the west-shore approach. The full-screen studio checkpoint skips the journey to the lookout and uses its own temporary save.

The [wind failure](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#lookout) is a 14-second continuous take from checkpoint 8eeacb3 with game sound. Both the boat and the whale turn through the gap. Across five nearby lap positions, [the 32 m ship corridor](../tests/world/lookout.test.ts) cleared the body by 29 m, the outer fins by 8 m and Highmeadow's footprint by 4.6 m. These are horizontal distances to the sampled rest surface. Brisa pushes out over the lake on the right and accelerates across the lip. Health and experience update as soon as the quest pays out. The camera and soundtrack wait until the conversation ends to celebrate.

A separate fresh portrait run in the production build, with automated touch and read-only state sensing, reached Pim in 135.6 game seconds. The return camera found a lamp directly behind the Warden on the lakeside slope. In 07af6bf the lamp hangs beside the lookout tower and a new fighting terrace gives the raiders and player room. The limestone and slate compass points along five actual bearings. Another run from the beginning reached this version at 134.5 game seconds. All four held samples through six seconds had zero active attackers. After the farewell three approached from their circling formation. The player held 193/193 health. Both runs used a desktop browser with touch emulation.

The [working street](look/KITEWICK.md) now has household trades, a public scale and new inventory for the four market stalls. [Walking up](../src/world/windfall/footpath.ts) from the water follows the west side of the lookout, past the trees above the Wind Cup.


## Ring three bells

§§2, 4, 5 and 11. Pick up a [Paper Hawk](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=range&variant=hawk) at the end of the dock. The beak and folded wings repeat the shape of the bird you launch. Try curving a shot past the skyray. During filming a bird turned on the ray after the player had aimed at the lower kite. That surprise attack cost the player sixteen health. The paper now carries the identity of the target you picked while it lives and stays in range. A Gilded Hawk can keep four birds circling at once.

[The uncut run](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#range) rings all three bells in 446 frames at 30 Hz with the Bellows, Hawk and Pepperbox. The recording uses scripted mouse and keyboard inputs with native stereo game sound. The trial supplies equipment. The campaign still expects you to earn it.

The collection has 40 weapons and boards. Their [inspection view](../src/render/collection.ts) uses a pair of lights over plum cloth, with a separate fit for long polearms, folded fans and wide boards. The game pauses while the item turns. Open **Inspect** from the bag, from a stall or directly with **I** in the range. Look under the hammer head, along the edge of a glaive and through the slotted barrel. These are the same [models](../src/entities/armament) used in play. The [inspection sweep](../tools/v2/inspect.mjs) covered all 40 on desktop and sample turns on desktop and emulated touch, including a 355 px wide screen. The journal offers a still for each and a playable shot with every ranged weapon.

## Suli’s boarding line and the Heights

§§3, 5, 7 and 11. Stand on Mossback and talk to Suli. Her hummingbird sleeves and blue comb move with her arms and head. The raid waits for her to spot the red line. A grapnel bites into the turf, the tackle snaps tight and the player can run to the hook and cut the line. The [four strands](../src/world/leviathan/boarding.ts) pass through the same moving pulley. Your equipped melee weapon cuts them. A torn cord and empty hook survive the save. The broken line falls back toward the departing kite. Listen for the strain between the hit and the cut.

A 507-frame uncut desktop recording in the Boarders workshop follows the first version of Suli’s warning with native game audio. A separate assisted run with emulated touch starts at the Great Bell and lands at the cut with 338 health intact. The faster line around the stone shrine used to catch its corner. The new stepping stones give both the feet and the tracker a way around.

At Heights Dock, stand by Brother Hesk and look up. A [carved swimmer](../src/world/heights/berth.ts) circles his roof in time with the whale. Light a shrine and watch the matching lantern rise on the mast. The lights are dormancy, travel and arrival cues you can still read without an objective line. A prayer post obstructed the board takeoff. The wharf now stands beside the runway. All six glow bridge mouths have inlaid arrows aligned to the actual launch bearing. The lettering names the far landing. A ride from each mouth on desktop and both emulated touch layouts cleared all 18 crossings. These were scripted inputs from local starting points.


## Nine strings

§§2, 4, 5.9, 7–9 and 11. [Call the Bellwings](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#heights) on the ridge at Galespine. Wind plays the harp as you approach. The bronze arrows at your feet tell you where to start a sweep. The two little enamel rays show who might answer. Each note lights the string and a collar far above it. Play all nine before the light dies. On foot, pluck with the prompt to choose a single pitch. On a board, the two ends lead to [different flights](look/FLIGHT.md).

The [matriarch](../src/entities/bestiary/bellwing.ts) is 15.38 m across. Her leading edge is thicker than the trailing scallops. Six pairs of gills open into the pale belly. A [wave through the wing](../src/render/raySkin.ts) bends the chord and span, carrying the eyespots and the dotted rail with it. Each of the [nine animals](../src/world/heights/school.ts) answers on its own pitch. The first three leave a pair of [luminous traces](../src/world/heights/silverWake.ts) in the path of their tail lights. A downstroke moves a cushion of air past the listener. [Model study](../tools/v2/bellwings.mjs) revealed the eyes set back behind the leading edge. The sockets are now forward and clear. The first route carried the player into a boulder and coasted back through the strings. A change of course and a safe landing in the meadow fixed both.

The [Sunward take](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=heights&variant=sweep) leaves the board idle after 1.3 seconds of pressure. The movie runs for 499 frames at 30 Hz with game audio and no cut, reaching (196.1, 419.1, −180.9). The opposite start rests at (217.8, 422.6, −181.4) beneath the same ridge. Keyboard, portrait and landscape received identical positions to 0.1 m. Touch was emulated. The film predates a change to the second brass plaque and the live pitch count in the prompt.

On [the Aerie lift](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=heights&variant=nest) listen for a crack on the left. The [newborn](../src/world/heights/hatching.ts) sings as the rider comes level with the nest. A narrow window through any stays between the camera and the player keeps the rail from blocking the view during a turn. The nine-second film starts in an empty basket on the lower platform. The workshop has the raiders cleared in this take. In the campaign you can fight, slip through or arrive by air. The [Boarders take](https://wildshard-sky-reach-v2.raynos.chatgpt.site/play/?studio=encounters&variant=suli) now carries Suli’s revised warning and the new stones around the shrine.

Journal build `98ae12f`. Three films with game sound, nine views, the [Heights](../src/studio/heights.ts) and Boarders take the total to 37 workshop starts. The private release tested all six new starts with game inputs at desktop and both emulated touch layouts. It also checked Continue after visiting the workshop on a saved character and the journal viewer at widths 355, 402, 820 and 1360.


## One line at Westgate

§§2, 5.9, 7–9 and 11. At `813b711`, drag the kite over the sun before the title comes up. Hold through the transition, move it in a circle, let the thread go taut and begin. The [paper drawing](../src/arrival.ts) passes its pointer and position to [Oda’s actual silk and bridle](../src/fx/firstWind.ts). The last metre of line goes to her animated wrist. The approach starts above the gate opening so a tower no longer passes between the rider and the lens. Moving or looking takes over, reduced motion goes straight to the road, Continue picks up at the saved camera. The hand-lettered [Sky Reach mark](../src/hud/windMark.ts) shares its R stroke and diamond with the flying line.

[Arrival](../tools/v2/arrival.mjs) held a pointer from the load screen to the live title in a new profile at 1440 × 900 and emulated touch at 402 × 874 and 874 × 402. Enter reached the road in each. [Interface](../tools/v2/interface.mjs) sampled the descent at 1, 3, 6, 10, 15, 21, 28, 36 and 46 ticks at 30 Hz. A separate local portrait journey reached Oda and saved the fan objective, opened workshop links and returned through Continue. Five New Journey cancellations including rotation and a narrow 355 px view left both save records, HP, position and simulation time unchanged. The story resumed at the fan objective. The end panel now follows Oda's ride and holds the simulation during the result.


## A chart you can follow

§§2, 5.9, 7, 9 and 11. Open M or tap the compass. The default chart follows the rider’s height, the little north rose fits the whole Reach, and each crossing in the list centres the actual way. Portrait folds the list under the shrine key. The inked profile gives more space to a short transfer than a literal horizontal scale would. Its elevations come directly from the planner's [live snapshot](../src/game/director/chart.ts). Ground markers without a route get a distance and height difference. A pinned landing, return shrine or wait remains distinguishable.

[Measured rims, paths, ponds and holes](../src/hud/chart/terrain.ts) stay in plan view. Only the cliffs are drawn in relief. [Landmark and ship miniatures](../src/hud/chart/miniatures.ts) use painter's order by foot position. The player adds colour and local names on discovery. The moving stamps read the live mooring sites while the chart is open. [The compass](../src/hud/chart/dial.ts) uses the same coasts, active spans and trail data. North rotates with the viewing direction. It used to be painted at the top even when looking east.

[Interface survey](../tools/v2/interface.mjs) on a disposable studio origin. `begin,play,map,click-rose,click-road,click-high,click-low,clear,known,at-millstone-1,open-mill,click-next,at-sunken_belfry,open-bells,at-shrine_echo,open-echo` exercises a fresh pin, tier controls, a three-way transfer, a five-way climb and a 161 m descent. The second half grants discoveries and stages positions and early quest progress. Desktop, portrait, landscape and compact landscape were inspected. The first pass let a long call run across the buttons. The revised caption wraps. Tests cover compass orientation, profiles, the waiting Crown and the Gull stairs as well as island-local loops.


## What the Warden carries

§§2, 5.9, 7, 9 and 11. At `776f1be` the [inspection](../src/hud/inspection.ts) uses the Warden’s own cut and dyes and the same tools as a live ride. The portrait, stance on foot and riding crouch share the turn control. The pack and shop frame the objects in the grid before you open a large view. At `5381db8` the [Reach](../src/hud/reach.ts) connects a call to the actual meeting point. It keeps the quest and the meeting separately. Open the speech bubble or press Y. On keyboard U hides the everyday controls until danger or a conversation.

[Interface views](../tools/v2/interface.mjs) in desktop, portrait, landscape, narrow portrait and compact landscape. The 55 call frames use staged invitations and exercise `begin,posts,click-post,click-reply,click-chart,click-next,click-pass,click-mute,click-travel,clear,quiet`. The equipment series uses `begin,items,char,bust,riding,bag,shop` with an expanded pack. The [private journal](https://wildshard-sky-reach-v2.raynos.chatgpt.site/#range) includes 40 full-size gear views. The plate and compass changes at `1ea3207` use silhouette as well as colour for rank and access. Close and distant Brisa, the Old Butterhorn windup, and a board crossing at speed were checked separately. The two boost marks stay beside the board speed.

## One continuous opening

§§2, 5.9, 6–9 and 11. Walking from Oda reached the sign west of the original rehearsal mark. Calling the board there used to put timber between the lens and the Warden. At `728b451` the first wind reaches the grass and follows the open side of the wheel. Pointing down still reaches the cutting. Let go for the landing or climb or boost to keep going. [Travel coverage](../tests/world/v2Flight.test.ts) starts on the real road from Westgate at both 30 and 60 Hz. It checks clearance, separate currents, the first landing and the later full ride.

The [lesson](../src/hud/firstFlight.ts) reads the sign, actual current, parked board and charge. Once the board stops, the ram appears clear of the rider on the narrow screen. Moving or looking ends the help. The horn signal follows the combat tell. An incoming charge can meet the trailing edge of a missed swing for up to 180 ms while the fan is open. The same sweep stays in place, can’t hit other enemies twice and ends when the attack is cancelled. At `3e76fec` the ram waits for the apples to bounce clear of the lamp and eats an actual fruit in reach. Twelve landings on the physical shoulder cover 24, 30, 60 and 90 Hz with the ram starting in different positions.

Capture from the new story title with [take](../tools/v2/take.mjs) and `SKY_AUDIO=1`. The game advances at 30 Hz. Keyboard and mouse events on desktop become contacts on emulated touch. No quest, position, gear or combat edits. The second fan input turns the ram at full health and the late frames show the snack. This is a repeatable short take. The guided campaign results are [reported separately](look/PLAYTEST.md).

```text
title,rec,@60,enter,@25,+W,@53,-W,@18,use,@121,read,@108,read,@133,farewell,@14,+W,@182,+R,@6,-R,@10,@6,@8,@8,-W,@9,@24,@26,hit,@7,@7,@7,hit,@8,@8,@12,@39,@48,@26,@42,@39,@28,cut
```

## The Westgate exchange

Oda used to talk through a slack face, then send a new Warden towards a name. The second line now turns her gaze and arm towards the rider down the road. Brisa answers there on her board. Watch their timing in the opening sequence above. Pause during the second line to leave both figures on screen. This runs in the world and keeps the view down the road in portrait. The reel rises to clear the string.

[Delivery](../src/entities/people/delivery.ts) at `9558d79` reads the line for stress, word groups, pauses and a final look back up. The lips, lids, head, hand and shoulder rest when the phrase is over. The actors get no audio transcript and this is silent dialogue. In `9d12631`, the light around the eyes follows the viewing direction and the lids, smile lines and cheeks vary with age. Use [portraits](../tools/v2/portraits.mjs) with the same name at `line,pause,turn,talk,gear` to separate delivery, rest, profile and distance.

Warden scarves used to get four or five bands of interpolated vertex colour. A low-resolution mesh turned every mark into a smudge. [Needlework](../src/render/needlework.ts) at `f388ba5` uses undistorted coordinates on the original cloth, the shared detail plate and pixel derivatives. The outline, piping and satin highlights ride the folds of the kite, Maren’s quilt and the two gold mantles. Plain surfaces 29 through 31 carry these coordinates. Other cloth keeps the existing wind and transmission packing. At `9a5b880` Oda wears the same winged mark in enamel on the pinned sleeve and the collar. Small surfaces now take the transform of their support before normal construction. An offset brooch used to leave the gold feathers at the feet. [The geometry and timing checks](../tests/render/delivery.test.ts) include this failure, a mirrored pin and both cloth densities.

## After a fall

The Heights retry used to overlay a red loss message, the quest list, targeting and two lines about waking at a shrine. At `ac2359f` [one short return](../src/hud/recovery.ts) shows who hit the Warden, how to answer, the actual deduction and the intended return site, including the Third Gallery and Crown shortcuts. A quick cloud catch retains the fee on landing. The same 0.7 s or 2.6 s applies with reduced motion. The separate test at Westgate supplied a Galecaller hit, checked the return, then took a cloud catch in all three layouts. Treat those pictures as staged UI checks. The campaign records its own retries.

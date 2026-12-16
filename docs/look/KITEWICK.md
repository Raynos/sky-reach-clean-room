# Kitewick • town art and construction

| Guide | API | Starting values |
|---|---|---|
| §1.4 | Merge static detail by function into MeshBuilder blocks on the town node | 50 × 36 m hull. Keep fine trim separate from the structural silhouette. Count both passes. |
| §2.10 | Shared propMaterialDouble, packed translucency and occlusion | Canvas 0.65–0.88 transmission weight, reinforced cloth 0.26, indirect fill and wrap from shared light. |
| §4.7 | Extruded stroke geometry merged in Kit.b | Shop letters with strokes 0.17 of cap height and 0.13 spacing, cut-out trade emblems. |
| §4.8 | Uncollided paint geometry | 2 cm raised, 14–18 cm strokes, cream and ochre on the launch path. |
| §4.9 | Seeded board courses in MeshBuilder | Six worn tones, pale repair 6%, stagger joints within each row. Seed town work independently. |
| §4.10 | Warm window recesses with per-vertex gradients in the shared material | Window reveal 16 cm, warm dim and bright variants, limit the brightest lanterns to the tower. |
| §5.9 | Kit + MeshBuilder for post, bay, roof and shop fittings | 0.21 m boards, 0.03 m lap, 0.44 m shingles. Use low contrast across adjacent tiles to avoid chequers at 100 m. |
| §5.11 | Interior dressing on individual wall faces | Real open bays for Tam, 4 m clear height, workbench and rack on the shaded side. |
| §6.4 | Weighted sway in the shared prop shader and pinned CPU cloth in BufferGeometry | 1.3 and 2.9 rad/s gusts, tip flutter, stiffer mass around the seams. |
| §11 | Fixed lens and reproducible clock | Keep the golden studies and add a standing, flying and underside view plus the moving shop. |

## First pass

The [square](../media/golden/kitewick-square-p.jpg) and [overhead](../media/golden/kitewick-from-the-sky-p.jpg) lenses show clear pasture but little sense of everyday work. The roof faces have horizontal stripes and the stalls stand in isolation. The descending approach should lead to a connected workshop street. Start with a wide arrival from the west, brass running rings in the square and a loading deck to the east. The tower lifts the awnings into a single stitched wing. Viewed from below, look for lattice braces and the underside of the same fountain. The old approach remains a useful route to the wharf.

Gilded Air, late afternoon with gold sun and plum shade. Cream sailcloth, red paint, dark oiled timber and weathered brass. Keep cyan for air and glass. The hottest source stays the sun. Architecture and cloth use shared lighting. A sunny bench should become possible when the canopy rises. Preserve the open view from inside the shop and real roof transfers. A broad floor prevents a mast, stall post or board seam becoming a movement trap.

Source notes include the graphics guide introduction, §§1, 2, 4, 5, 6 and 11, the [procedural authoring notes](../reference/procedural-authoring.md) on profiles, bays, weathering and cloth and the [geometry and surface ladders](../reference/max-ladders.md). The V2 plan governs staffing, timing and local publication. The lead coordinates the frozen archive, shared lighting and independent review. The art lane works on local code geometry and documents its own shots as desktop evidence.

## First lift • 16 December

The fixed east and west gangways meet the 50 m street at Y 258. Tam's roof has a 4.8 m rise, a sloping walk and a flat arrival area above the workbench. The four market canopies share 1,700 deforming knots. Their outer corners meet as the bell tower extends, bringing a 66 m sail to full span.

First staged browser check on the development tree with companion work in progress, governor off, fixed clock and no HUD. Viewed from local (−36, 4.6, 2) to (0, 4, −3), the desktop 1440 × 900 view drew 310 scene / 161 shadow / 13 post calls and 1,454,698 / 726,956 / 26 triangles. The portrait 402 × 874 @2 mid preset drew 212 / 145 / 13 calls and 1,068,409 / 702,214 / 26 triangles. The moving architecture accounts for seven meshes and 67,890 triangles before culling or a second pass. These are desktop observations with no phone timing. The first check exposed a missing top face on floorboards, corrected before the second capture. The sail still needs a leading edge, suspension, shaped motifs and a trailing line. The repeated end walls, undecorated door posts and floating look of the bare lamps need a second pass.

## Working hands and Orchard entrance

Tam's block plane, Ilse's shears and Ora's pestle have explicit grip positions on the journey clock for the character pass. The next staged square check reports 279 / 160 / 13 calls and 1,324,608 / 723,170 / 26 triangles on desktop, 207 / 144 / 13 calls and 1,014,962 / 698,428 / 26 triangles in portrait, each in scene, shadow, post order. The fixed camera is (−10, 1.9, 1.97) looking at (0, 3, −2) relative to the fountain. This confirms the props appear. Hand posing and working through a conversation remain separate checks.

The inspection below the second bridge found a rock crossing the recovery net. The movement lane is checking the flight corridor and exit height. Use §5.9 construction for the wheel timber and spokes, §4.9 for deck boards, §2.10 for weighted cloth, §6.4 for the signals. Leave the pilot room to change route and keep the returning water out of the landing area.

The low branch now has a red woven recovery platform, braced arches and a moving wheel facing the approach. The rock no longer appears in the new inspection. Before the last support braces the desktop launch camera recorded 337 / 160 / 13 calls and 1,612,743 / 732,186 / 26 triangles. Its portrait counterpart recorded 222 / 144 / 13 and 1,163,590 / 707,444 / 26. Both exceed the provisional limits and share the zone-wide passes. No handset timing.

§4.9 material follow-up uses the [procedural grain](../reference/procedural-authoring.md#wood-grain) note. Keep the direction in the prop's frame. In MeshBuilder the surface byte is 32 × kind + 4, 8 or 12 for grain along X, Y or Z. A zero tag leaves existing material behavior alone. A shared material can read the tag without changing the vertex format.

## The bridle

Each corner drum has a line carried on the same deforming mesh as the sail. The folded cloth rises off brass cups and pulls out the two forked tails. A fixed point above the stern bell pulls the lower pair of sheets together. The first side view found a rope end in empty space, now attached to a block above the west landing. The refitted town has nine moving meshes and 73,820 triangles before culling. With the wing camera at (−23, 35, 65) facing (0, 11, 0), 51° vertical field, the staged desktop browser reported 268 / 146 / 12 calls, 1,053,269 / 683,336 / 24 triangles. The 65° portrait view reported 163 / 131 / 12 calls and 808,706 / 652,202 / 24 triangles. These measurements precede the material update. Inspect line ends and roof clearances again after changing profiles.

§2.10 material follow-up uses explicit woven finish 16, with perforation and embroidery in the mesh. The other low-bit surface tags on plain material are reserved for the character lane. Keep actual pins on the market posts and bell, with the highest contrast on the sunburst. Use the same side, street and wing lenses to judge silhouette and the underside of the cloth.

The final appliqué follows 1,040 extra knots bilinearly sampled from the moving grid. It changes an angular eight-ray weave into curved cream, gold and crimson contours. The checked rig with cloth finish 16 and forked streamers still uses a single material, now at 7,000 triangles. The same wing view gave 268 / 146 / 12 calls and 1,054,237 / 684,304 / 24 triangles on desktop. Portrait gave 163 / 131 / 12 and 809,674 / 653,170 / 24. The shared scene still dominates both passes. The tighter overhead view at (−14, 58, 48) toward (0, 10, 0), 46°, shows the central eye best. The collar at each drum needs to stay within 25 m of the centerline while folded. A construction test checks the extents and finite coordinates through 25 stages.

## The shade at Tam's

Use §2.10 and §6.4 on the eight pleats of the blind. Weight the lower hem and let each fold move out as the rail rises. The bell tower and the tip of Highmeadow crossed the solar path from Tam's face. His bench moved 0.68 m toward the street and the two east pitches came down slightly. At the shared light direction (1, 0.25, −0.185) a shaft now cuts between the buildings and grazes Highmeadow. The animation uses the same sunlight as every other object. The green, red or white offcut hanging from the left edge of the table uses the same dye as a panel of the kite.

Reproducible close view from (−13.73, 1.75, −3.4) facing (−15.25, 1.3, −6.2), 47° vertical or 61° portrait. Advance the opening wing through 0, 0.14, 0.28, 0.42, 0.56 and 0.70 before translating the hull. At 0.28 the edge of the table catches the sun. At 0.42 the light reaches Tam's cheek. At 0.56 the block plane starts falling over the front. At 0.70 the desktop check gave 128 / 163 / 12 calls and 1,005,131 / 755,120 / 24 triangles. Portrait gave 106 / 145 / 12 and 824,911 / 716,218 / 24. These are forced poses in the stand-alone desktop staging setup. Keep clear of the ray from (−15, 1.5, −6.17) and compare after the interior pass.

## Tam's workroom

A curved steam-bent blank has dark edge laminations and a brass strip at each rail. The rule marks the matching shoe positions on the numbered test boards. Ink lines on the west wall trace one of the sail plans between the dividers. Two spools behind the bench echo the sewing theme. Wall drawers are backed against the west wall with a matching support and the roof keeps its existing clear landing.

The same close view at opening 0.42 now gives 129 / 163 / 12 calls and 1,010,633 / 760,142 / 24 triangles on desktop. Portrait gives 107 / 145 / 12 and 830,413 / 721,240 / 24. Inspection found that putting the rule at the center would cross the plane's slide, so it was moved to the left. A closer study also found a gap at the bent nose. A 22-point section through 16 stations closes the side and carries the turned-up lip. The plane casts no dynamic shadow at this stage. Character hand posing is a separate pass.

## Where the village becomes a kite

Use §1.4's shared indexed batches. Mark contiguous groups by camera distance and reorder indices once. On a transition one draw range changes before the shadow camera and the scene camera. The high and medium bands cease at nominally 76 and 163 m. A four-percent buffer protects the boundary against the motion of the deck. Keep both ends of the bridle and the pennants at every distance.

With the hull 72 m up, framed from (−23, 35, 63), (−26, 39, 77) and (−52, 78, 152) looking at (0, 11, 0), moving town meshes account for 81,058, 39,644 and 15,140 triangles respectively. The forced narrow 16° far camera reported 125 / 141 / 12 calls and 626,259 / 606,494 / 24 triangles. The matching portrait crop at 30° reported 123 / 125 / 12 and 630,909 / 571,684 / 24. These counts cover the zone; the architecture itself uses nine draws nearby and four farther away. The projected silhouette in a narrow field is a stress case.

A 51-stage sweep of the animated vertices through the compound solids caught the trailing hem crossing a two-storey roof. The stern point now lifts higher and pays out after the vertical motion. The sweep no longer intersects the houses. There is intentional contact at Tam's shade support.

## The long sides

The inn's projecting bay now turns the corner toward the orchard. Above the balcony are two pots fed by a single chimney. A red mail loft faces the other boarding edge, with seven sorting cabinets, round windows and a copper crown. Ilse's and the opposite ridge run across the street, and the two low workhouses have single slopes. The back of Tam's shop has a delivery hatch and hoist. The flight clearance sweep still misses the new roof supports.

From the masthead camera at (−30, 12, −49) facing (0, 11, 0), 53°, scene / shadow / post reported 191 / 144 / 12 calls and 949,834 / 689,328 / 24 triangles. Portrait 67° reported 126 / 131 / 12 and 738,824 / 652,080 / 24. Totals on the moving village itself are 88,972 / 43,042 / 15,964 triangles at the three camera distances. Next checks should include balcony laundry movement, service queues, the handoff at Ilse's and the long view past the west stair.

## Westgate and the bridge road

The [old approach](../media/golden/westgate-road-in-d.jpg) shows a plain pink arch, small blue cottage and a grass road beyond the first shrine. Keep the gaps above the road, the shrine and Oda clear. The new profile should connect the road and the work yard on both sides of the arch. Use the readings recorded above, especially §5.9 timber, §4.9 staggered courses, §4.10 light through a reveal, §4.7 emblems, §2.10 cloth and §1.4 static grouping. Use an elliptical stone arch with tapered voussoirs, 20 to 35 mm joints, a glazed watch room and a sun wheel in worked brass. Change the two lookouts' cap profiles. Keep the silhouettes just above the high wall legible against the warm sky. The descending sightline over the east path into Orchard is the key low lens.

Four road arches now use fitted masonry, stepped bases, inset glazing and two watch rooms of unequal height. Each elliptical opening clears 5.83 m between the bases. The Warden's starting position and Oda's site did not move. Repositioning the free-standing lamps cleared the pier lights. A new grass clearing under Oda also makes the contact of her boots visible. From (−41, 8, −8) toward (−16, 6, 0) relative to the Westgate island center (−227, 250, 0), vertical field 44°, desktop reported 331 / 145 / 13 calls, 1,367,835 / 724,972 / 26 triangles. Portrait 58° reported 239 / 131 / 12 and 1,069,862 / 664,712 / 24. The pre-pass desktop shot reported 330 / 145 / 13 and 1,360,918 / 718,612 / 26. The same geometry distance marks now work on island-by-island static batches. The 36 render, zone, route and flight tests passed after the gate switch.

## Shared fittings

§5.9 calls for merged hardware, visible joins and offset boards. §2.11's lamp study showed that spill should stay local. Keep the current source points and separate warmly lit paper from a dark metal cage. An actual axle is missing on the old Westgate cart. Its existing torus rotation leaves the wheel facing down the road rather than across the bed. Show the axle, spokes, hub pins, trim, slats, shafts and load lashings. Shape exposed fire with separate roots, curled tips and glowing coal under the logs. Restrict fine detail to the near draw range and use a separate fixed seed for any variation.

The wheels now run across a real axle, with inset spokes, steel tires and chocks. Westgate's parked cart turns slightly away from the incoming cargo. Separate tongues of fire carry material byte 4 × 32 + 21 and pinned roots at each ring of coals. The common light list includes these emitters. The cargo view at (4.5, 2.67, −0.42) looking at (3.2, 1.75, −3.5) in Westgate space reported 70 / 146 / 12 calls and 623,946 / 788,418 / 24 triangles at 43°. A 57° portrait crop gave 56 / 129 / 12 and 479,484 / 714,428 / 24. These figures preceded replacing a label with the diamond emblem. The desktop shot exposed a small gap under the hay ropes and some straw through the slats. Both were corrected in the cargo pass. The shared flight test under development showed a missed landing on Mossback, reported to the route lane. The cargo and lighting changes leave all Mossback colliders untouched.

## Marshal Kessrin's office

Apply §5.9 at cottage scale, §5.11 to the open interior, §4.9 boards, §4.10 window reveals, §2.10 woven ribbons. The Westgate office lens at (−10.7, 2.4, 1.75) looking at (−5.6, 3.4, −8.5) shows a door that can't open and a hanging sign buried in the roof. Use an actual opening, east-facing windows and a ledger desk. A relief chart of the west road should make the map readable from the sill. Leave the west road and the arch untouched. Footing should match the 43° cottage pitches and the door step. The cottage RNG stream must stay stable across the whole zone.

The front door now opens onto an office with a real floor, desk, ledger, an inkwell with a feather, tied scrolls, two clear side windows and a hanging lantern. A 1:172 relief chart shows both branches of the Orchard crossing in red thread. The Westgate exterior study gave 201 / 148 / 13 calls and 1,087,947 / 811,328 / 26 triangles on desktop at 54°. At 68° portrait it gave 124 / 131 / 12 calls and 745,183 / 736,538 / 24 triangles. The mesh budgets at close range span about 7 to 12 thousand triangles per cottage, mostly dropped at the first detail boundary. A scratch comparison with 32 original builds showed identical subsequent map random values. A second scratch test on the current physics crossed from (−233.715, floor, −3.81) to the desk and back over 72 + 72 moves of 7.5 cm with no embedded frames. The roof uses closed sloping boxes with a 43° incline, validated with a turned house. Four test files passed, with one separate development route failure for the new Brisa rescue exit reported to the route lane.

A second office pass set the island chart scale to 1:192 to leave space for the frame. Tiny emblems identify Kitewick, the arch, mountains and lake. The chart faces a fringed two-kite rug. At the other end of the desk the records cupboard stands below the reading lamp. A closer office view from (−7.68, 2.74, −6.66) toward (−5.9, 2.01, −9.9) gave 196 / 148 / 13 calls and 846,124 / 814,124 / 26 triangles at 62°. Portrait at 76° gave 123 / 132 / 12 calls, 529,425 / 742,214 / 24 triangles. Both are desktop browser studies.

## A little kite beside the road

The loading-screen paper diamond has a red border, golden center, curved four-point star and pale eye. Preserve that shape on a bowed spar, echo the physical sewing in the town sail and let a distinctive offcut recall Tam's patch. Use §2.10 translucency and §6.4 time-driven motion with 1.3 and 2.9 rad/s gusts. Keep the bridle attachment at local zero for towing. The site remains Westgate (5.5, 3.5) relative to the island. Check silhouette from spawn, the center of the road, the flight edge and through the clear gap before the wheeled cart.

The bridle knot is shared between four lines, the yard peg and a tow attachment. The paper has 56 bowed panels cut radially through the eye. A split tail bends along 22 moving sections. The Westgate camera at (2.71, 3.58, −0.66) toward (5.31, 4.42, 5.03) at 52° gives 155 / 149 / 12 calls and 621,903 / 819,056 / 24 triangles. Portrait at 66° gave 89 / 133 / 12 calls, 307,160 / 747,146 / 24 triangles. These counts precede adding loops of thread on both sides of the repair. The patch changes with Tam’s board choice. A 19-pose test found the center of each bridle line rests within 10 micrometers of the mounting point and only the repaired paper changes color.

## Signs and contracts

The Westgate close view catches an arrowhead standing upright on the end of a blank pointer. The other signs use that same kit. Use §4.7 raised strokes at 0.17 cap height, 0.13 minimum spacing with additional daylight between words, and a carved point. Rotate each pointer toward a real nearby destination. Use §4.10 warm local lantern light at the bounty board. Show recognisable contracts from the actual bounty list and leave the standing space at Wick’s counter clear.

Westgate, the old ferry berth and Windfall have directional arrows with both faces labelled. At (9.41, 3.29, 1.76) looking at (9.15, 3.31, 5.38), the 49° desktop view gave 57 / 149 / 12 calls, 214,023 / 798,244 / 24 triangles. At 63° portrait it gave 58 / 133 / 12 calls, 213,959 / 726,334 / 24 triangles. The reverse view checks that the two faces read correctly without mirroring.

At Wick’s counter the flyers have wax seals and illustrated portraits of three named bounties. A close look showed that Butterhorn's label needed extra clearance. At (11.85, 1.84, 5.99) toward (11.95, 1.97, 9.2), 51° desktop gave 88 / 161 / 12 calls and 739,047 / 1,024,741 / 24 triangles. At 65° portrait it gave 65 / 145 / 12 calls and 548,070 / 982,433 / 24 triangles. The moving village now draws 98,637 triangles across ten meshes in close range. This was a staged browser test. Its scene and shadow totals include separate ongoing development of the surrounding world.

## Orchard crossing

Using the real low curve sampled at 142 intervals, the first support crossed (-179.0, 248.8, 3.7), with a banner only 0.33 m from the line. The island edges also reached the traveling capsule at the start and exit. The terrain lane is cutting back those edges. Widen the first span toward the wheel, raise its crown to just below the walking deck and attach the wheel housing to the frame. Keep §5.9 exposed joints and §6.4 wind motion. The raising wheel should lift a visible load of water. The principal cameras are the takeoff at (−186.3, 254.4, 4.4), the first span at (−182.19, 251.09, 2.02), the net and a banked exit at (−171.92, 250.19, 12).

The first arch now spans 11.3 m and reaches 8.16 m over the net. The second reaches 7.96 m. Rechecking the revised coasts and curve found 1.43 m clearance from terrain at departure, over 1.8 m at exit and at least 0.66 m from the frame to the sampled line between the board and 1.45 m up. The look along the arch from (−179.84, 249.23, 3.92) to (−175, 248.16, 7.98) at 76° gave 308 / 162 / 13 calls and 1,373,804 / 1,027,085 / 26 triangles. Portrait at 90° gave 207 / 144 / 12 calls and 961,833 / 968,567 / 24 triangles. The new views show the edge of the catching net all the way to its east beam.

§6.4 geometry motion follows the wheel's own angular clock for the irrigation race. Raise the tank water to 5.139 m below the axle. At a spout, free water leaves with the current tangential velocity and falls under 9.81 m/s². A gutter at Z 1.36 in the axle frame empties back into the tank. Use a single short-range material draw and turn off mesh updates out of sight.

The now-immersed twenty buckets feed a spill gutter. Replaying the close shot at five points separated by 132 ms shows the stream start at its spout, then leave the lip and drain down to a few moving droplets. A field of 51° from (−179.1, 253.38, 2.42) toward (−175, 251.52, −1.51) reported 190 / 166 / 13 calls and 1,210,633 / 1,182,053 / 26 triangles. Portrait at 65° reported 139 / 144 / 12 calls and 790,586 / 1,080,839 / 24 triangles. This includes the surrounding terrain system in development. The new moving water is one draw with no shadows. A second underpass sweep gave the same frame clearances. All 29 current render, route and zone checks passed in the six selected test files.

## Wind shrines

The current Westgate view from the waking direction shows a pale column across the crystal. The front view from (−13.02, 2.51, 0.904) relative to Westgate shows the three small pennants overlap nearby stone. Keep the collision, existing attunement radius and original wake position. Put the entrance on the same axis as the wake. Taper the stone toward three brass pivots framing the airborne crystal. Vary the vanes in height, give the tied ribbons pinned roots and fit the central rose to the socket. Use §5.9 modelling, §4.3 and §4.4 cut stone and wet highlights, §2.10 cloth and §6.4 weighted motion. The triangle tone in shrine_light has a 0.4 s attack and 2 s decay with a bell at 0.1 s. Let the ring of vanes rise from its socket on that envelope. Existing saved shrines should load in their elevated state.

Facing each wake point leaves the central view clear. At the wake camera (−4.67, 2.43, 6.89) toward (−8.5, 2.39, 5.5), the sleeping frame at 67° desktop gave 33 / 149 / 12 calls and 209,047 / 1,048,622 / 24 triangles. The 81° portrait crop after the ring came up gave 31 / 137 / 12 calls and 193,693 / 996,110 / 24. The ring sits in a local frame, which now also includes the moving shrine on Mossback. A close view found the side of each stone far plainer than its front. Brass collars and glass-inlaid wraps have since been added.

## Berths and travelling shops

Use §5.9 geometry for floorboards, axle ends and cabin ribs, §4.9 staggered deck courses and §2.10 translucent fabric on the two lifting envelopes. The old ferry is a box below a long sphere with six more intersecting spheres pretending to be stripes. The merchant's basket is closed and the collision remains fixed while the airship leaves. Restore the double-ended ferry's clear approaches and cargo station, fit scalloped gores and lashing bands to an actual shaped envelope and keep the basket as a live moving platform. The first merchant layout is 6.4 × 6.8 m with floor Y zero. The front opening faces +Z. Make the buyer's standing area accessible from either side of the counter. Keep it aligned while the shop moves.

## The Orchard climb

A rider’s view of the cut coast at world (−170.7, 248.8, 12.2) showed a band of flat green covering the first metre of the cliff, especially bright above the exposed grey undercut. Use the actual first row of the cliff as the anchor for loose §4.3 stone, §5 small foliage with hanging stems, tiny late meadow flowers and blades pressed back from the road. Leave the face low enough to see the route between the arches. Check the clearance along the moving board and the flight line again with this dressing in place.

The first pass showed square leaves and dark, loose blocks. The next uses folded ivy leaves with a curved silhouette and stones receding into the cliff. The new lip stayed outside 1.8 m of the rider in the 142-interval scratch sweep. At (−170.7, 248.8, 12.2) facing (−164, 251.56, 15), 68° desktop, the counters were 371 / 169 / 13 calls, 1,688,296 / 1,327,435 / 26 triangles. The 82° portrait crop gave 239 / 146 / 13 calls, 1,210,860 / 1,233,923 / 26 triangles. Those counts include the world in active development, along with new bridge traffic and air currents.

## Signal and crossing bell

The double-ended ship now has a curved jade hull with 16 shaped strakes per side, a bronze bell, three-stop notice, properly stretched canvas, separate loading berths and a signal for the raid. The close view toward the bell from local (0.038, 2.325, −2.71) gave 194 / 171 / 12 calls and 1,266,327 / 1,395,878 / 24 triangles at 56°. Portrait gave 129 / 159 / 12 calls and 1,001,265 / 1,334,208 / 24 at 70°. Both are browser counts before the rails got new canvas. Initially the central aisle caught the foot controller against a cedar crate. Moving the crates by 68 cm toward port and fitting inclined footrests by the benches clears a walk in either direction. A six-angle push against the side rails still traps the controller. The movement lane has the reproducer.

On the white halyard, the neutral, warning, saved, lost and recovered views from (2.88, 3.4, −1.69) show a real change to both the signal and the three bolts of sailcloth on the crate. Continue this state onto the two halves of the starboard village sail. Under §2.10 and §6.4, give torn edges physically separated positions with pinned ends. Stitch the rejoined edges using the same warm ochre as the signal hems. Keep the existing patch on the opposite wing intact.

The two starboard sections now share a seam that splits when the load is lost and draws tight when it is replaced. From local (18.31, 10.164, 5.34) toward (20.65, 16.91, −2.5) at 57° desktop, the repaired wing gave 170 / 178 / 13 calls, 1,228,756 / 1,503,455 / 26 triangles. The 71° portrait crop gave 114 / 156 / 12 calls, 1,026,816 / 1,405,031 / 24 triangles. These totals are for the world in development. The moving village alone had 100,045 triangles in ten calls. The new test compares the whole, ripped, mended, rescued and specially sewn fabric folded on the market, during launch and aloft.

## The Cinder Gull

I read plan §5B, chapter 9, the control timings in docs/look/COMBAT.md and the two current tests of movement on the ship. The six close views under the rigging show several sails across the descent. The tip of the bow disappears in the level landing floor. From (−0.87, −8.67, −37.55) looking at the hold, the upstairs room is a plain wall and the lever site is bare deck. The vessel currently takes 60,622 triangles in four visible batches including the halo. Use §5.9 framing and §4.9 decking, §5.11 deep interior architecture, §2.10 moving cloth pinned at the yards and §6.4 weighted motion in the moving frame. Leave an opening over the receiving site. Respect the bridge height, stage heights, hold ring, three chime approaches and the drop through the rail gaps. Open a physical hatch with the louvers and run a return current up to the gallery. Preserve all original walking paths at local heights 13, 0, −5.5 and −11. Check them on foot in both directions.

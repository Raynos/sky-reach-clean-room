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

The copper windlass is at the real yard interaction. When released, the gangway rotates into line with a third walkable stair. A 60-station comparison against its intended 13:23 pitch passed, after flushing physics to read the same pose as the rendering. On the hold floor, a bronze hauling ring meets the moving cue. Both shutters now have real supports on their own axes. A return vent follows the turning frame up to the forward gallery. The clearance test fires 5,376 player-height rays around the edge of the usable vent in addition to moving the real player through four different cases. The side rail regressions on the passenger ferry also pass with the movement lane's controller fix.

Looking aft inside the open hold from (−3.34, −8.45, −38.1) toward (0.12, −4.96, −54.13) at 66° desktop gave 74 / 57 / 12 calls, 283,096 / 367,075 / 24 triangles. Portrait at 80° gave 60 / 47 / 12 calls, 194,390 / 341,567 / 24 triangles. The ship was positioned at the port rendezvous. The stern wall fails to meet either side and the whole casting room looks blank. Use §§4.3, 4.4, 5.9 and 5.11 for the foundry, its workbenches and a copper hood carrying light up to the top gallery. Reserve the central lane to the chime and leave the original solid footprints alone.

## Ship silhouette and handover

Three separate yards now spill against the wind with the landing gangway, clearing the deck and defeat of Grask. The setting sun on the mainsail is cut into the same triangles as its scarlet ground. A test compares the sum of the dyed areas against the uncut gores. The two sides part along different seams. The compass at the landing is tested underneath 108 poses per moving yard, with the real controller taking a drop of 28 m onto the turning ship. The same controller crossed to both the port and starboard arrivals from the moving market.

The port study on desktop at local (41.71, 37.916, −11.917) at 47° drew 165,843 ship triangles in 14 batches. At (−118, 25, 78) it drew 57,057, and at (225, 7, 0) it drew 22,981. This is the geometry of the ship with props visible, before the extra shadow submissions. The camera and the quest flags in the browser studies were staged independently. All motion checks used the live-world harness. The aft cabin has an exterior lookout and a logbook on the chart table. The door to the captain’s private room is shut.

## The Rootvault and the Chimes

I read the gallery and return lift entries in [the campaign notes](CAMPAIGN-HOOKS.md), the four-second Keelwarden opening in [combat](COMBAT.md), chapter five and its return in the V2 plan, and the matching lift and vent paths. The first 24 sightlines in the live build show the three controls as bare floor and an invisible lift. In portrait from (2.27, 2.664, 6.012) relative to the first gallery, the round floor and straight root poles do little to distinguish the galleries. The five white bars at (2.064, 1.867, 2.516) from the Heart center overexpose against a peach sky. Use §§4.3, 4.4, 5.9 and 5.11 for the chambers, with the same §2.10 cloth faces and §6.4 pinned motion as the ship. Distinguish the Chimes with a filigree crown and weighted brass pipes. Use cold shaded blue in the root shaft, resin amber in the worker gallery, warm red earth and green copper at the gate. Frame the Keel mechanism with a lower wind intake. Give the Heart more open sky than the galleries.

The lift rises from (16.58, 135.85, 53.75) inside the 13.04 m galleries’ outer ring. Leave 1.6 m each way beside the car. Keep a handrail at each 1.1 m lip and clear passage through both ends. Carry the square’s knot to the lift. Keep the worker’s path from (−7, −3) to (−2, 7), the whole curved pressure draft, the exit at (−15, 2) on the Heart disk and the vent sweep between levels clear. Use separate batches by level to limit fine relief to nearby rooms.

## Thresholds of the first builders

The revised Lantern Gallery viewed from (8.942, 14.11, 8.172) relative to the floor at 65° gave 303 / 145 / 12 calls, 1,792,572 / 1,396,756 / 24 triangles. Portrait gave 229 / 133 / 12 and 1,402,433 / 1,348,000 / 24. Both look up into the braces beneath the Root Gallery. The high windows and chandelier now clear the vent sweep and the return lift.

The entrance seen from (1, 3.1, 11) relative to rootvault_entrance, 58° desktop, gave 291 / 165 / 12 calls, 1,746,399 / 1,275,057 / 24 triangles. From inside at (−2.146, 3.731, −3.114) portrait, 79°, it gave 98 / 147 / 12 calls, 730,408 / 1,217,382 / 24. The regular arches, solid posts and long cyan rectangles stand out against the interlocked strata of the sky. Carry §§4.3, 4.4, 5.9 and 5.11 into ashlar, pale chamfered drums, rubbed metal and bronze-framed inlay. Base the arch on the wedges in Westgate and the piers on the sun and compass in the gallery floors. Leave all jambs standing in their original footprints. Echo that compass in the Chime's cup and the stone under the Heart floor.

The new entrance at (−4.1, 6.96, 15.114) from rootvault_entrance, 58° desktop and 72° portrait, gave 221 / 165 / 13 calls and 1,751,776 / 1,417,339 / 26 triangles, then 177 / 148 / 12 and 1,272,485 / 1,373,084 / 24. Looking at the Chime from (2.064, 1.867, 2.516), 48° desktop and 62° portrait, gave 149 / 109 / 12 and 765,952 / 1,204,029 / 24, then 124 / 97 / 12 and 761,887 / 1,099,839 / 24. Neither is an isolated model count. From (−6.843, 2.439, 1.231) on the Heart, 72°, the western root and its foot crossed the Keel Current. Their foot now holds up the north lantern. A rider sweep against the visible triangles clears the center of that current, the four vent drops and the nine places across the rising lift.

## Storm Crown, the Windheart and its fittings

I read the three movements in plan §6B, the sightlines and collar sequence in [combat](COMBAT.md), the final checkpoint rules and the actual collar motion. The last link feeds through a guide at R 7, 0.5 m over the arena site. Each of three chain grooves runs to a different angle. The scars should stay after freedom. Copper, patina, dark iron and broken ivory insulators in §§4.3, 4.4 and 5.11 should lead to a great bell in a cage of fitted ribs. Leave its face open toward the approach and both air paths clear. Use §6.4 motion to seat the three Chimes, ring the bell, open the cage and turn the gale. Retain active collar emphasis on Zephra and give her silhouette a quiet background.

From (−7.928, 3.784, 11.841) relative to storm_crown_arena at 65° desktop the starting image gave 93 / 59 / 13 calls and 277,683 / 304,495 / 26 triangles. At 79° portrait it gave 87 / 53 / 12 and 300,500 / 264,712 / 24. The way to the Windheart from (1.711, 3.487, −19.136) at 62° desktop gave 58 / 59 / 12 and 200,655 / 308,419 / 24. At 76° portrait it gave 41 / 53 / 12 and 176,373 / 264,044 / 24. A square rod crosses the bell through its waist and the pillars show glowing rectangles against unbroken cylinders. The floor rings dominate the image. Keep the playable flat slate at Y 0.16 and give that space back to the actors.

With the tower span routed behind the bell, the same sweep gave 104 / 70 / 13 calls, 351,787 / 378,671 / 26 triangles, and portrait gave 97 / 64 / 12 and 385,460 / 339,300 / 24. The Crown floor now has a running wind motif, split slate courses, scuffed arcs and three brass guides. A test loads saves from the first released collar and full release, including a gale turned on the flush vane. At the north altar, a ring of six folded vents opens when Zephra is freed.

## The gale pylons

The first view from (8.373, 12.732, 23.967) relative to stormwall at 65° desktop gave 141 / 109 / 12 calls, 697,668 / 687,287 / 24 triangles. The lower view from (0.972, 3.118, 7.277) at 62° gave 88 / 110 / 12 and 499,614 / 690,469 / 24. The two cyan rectangles disappear where the gale crosses them. The Kite Run and Heights still use the same flat signal and in places the yard hangs in air. Use §§2.10 and 6.4 to vary the cloth wind by distance from the pole, §5.9 to tie it to an extended spar and §§4.3–4.4 to match the signal ceramics at the two ends of the road. Leave at least the full existing lane to enter the wind.

## Windfall, the shore and the three lookouts

I read the live shoreline passage, the Windfall raid regression and the tower locations again. First look toward the tower from (40.484, 284.617, −81.439), 61° desktop, gave 98 / 195 / 13 calls and 729,845 / 1,399,513 / 26 triangles. At 75° portrait it gave 89 / 166 / 13 and 572,735 / 1,291,000 / 26. Looking down the west shore from (−8.117, 274.226, −52.444) at 60° desktop gave 234 / 196 / 12 and 1,651,686 / 1,530,905 / 24. The 74° portrait gave 176 / 166 / 12 and 1,246,081 / 1,385,408 / 24. From the head of the jetty at (32.782, 271.904, −58.615), 61° desktop, it gave 205 / 194 / 12 and 1,360,272 / 1,467,005 / 24. The 75° portrait gave 151 / 166 / 12 and 1,056,743 / 1,342,578 / 24.

The old spiral disappears into the solid lid of the tower and its first step hangs over a slope. Test the actual climb, aligning landings with the treads in §§4.9 and 5.9. Use a weathered tile roof overhead and give each lookout a different local job. The settled Raider Sail marker is down the shore at (56.12, 273.67, −83.1) and needs open ground on both sides. Indicate the safe west bend on the ground. The jetty ends over a bowl of grass. Restore the boat and its mooring at the lake edge, with the hull shaped under §§4.3, 4.9 and the canvas weighted from its clew under §§2.10 and 6.4.

## Windfall water

I reread §§6.6 and 6.7 on reflection budgets, depth and foam and checked the shared sky and shadow uniforms. The dry ground under the jetty in the Windfall frames above reaches Y 265.44 and its low bank reaches Y 269.38. Fit the contour of the existing triangles and keep the surface below the boards. Reflect the high key, cool upper deck and lookout, with three lengths of ripples travelling at different speeds. Wind, shallows, foot contact and board wake should all be legible from the bank. The Kite Run sends a rider across the middle of the basin. Check support there as well as riding and wading to the shore.

After filling the basin, the jetty view above gave 206 / 194 / 12 calls and 1,338,963 / 1,432,449 / 24 triangles. Portrait gave 152 / 166 / 12 and 1,022,783 / 1,307,222 / 24. Looking toward the tower from (6.688, 270.842, −62.369), 63°, gave 139 / 193 / 13 and 1,053,899 / 1,523,737 / 26. At Lowmere from (14.233, 61.258, −145.115), 63°, the scene gave 49 / 172 / 13 and 449,294 / 1,000,227 / 26. The 77° portrait gave 51 / 146 / 13 and 371,070 / 906,264 / 26. Water adds one draw in view of the basin. Its reflection estimates cloud banks with the shared sky palette and the lookout with a profile, so it can work without an extra camera.

The jetty is still unworked. From the end, its posts break the far shore without any trim, flotation, reflections or breaking water. Apply §§4.3, 4.9 and 5.9 to rail ropes, spikes, bands and worn timber and carry them to the common pier at the other ports. Step the hull and rigging down into the water with narrow ripples along the posts and restore an uneven shore at Windfall and Lowmere. Keep the lanes at the center of the crossing open.

From the plank over the side of the new moored boat at (28.851, 271.638, −61.664), 64° desktop gave 155 / 196 / 12 calls and 1,037,617 / 1,504,977 / 24 triangles. The 78° portrait gave 98 / 168 / 12 and 791,335 / 1,343,458 / 24. The first bare step from boat to pier stopped a slow walker. The new sloping board gives a continuous descent past the lip, and a slow walk, ordinary walk and run back. Both shores still show a thin pale rim around bare grass. Use §§6.2, 6.4 and 6.7 to break it into groups of reeds and lilies. At Windfall, leave the rider's view of the lookout open.

With the littoral edges complete, the low camera toward the lookout gave 141 / 195 / 13 and 1,112,417 / 1,608,723 / 26. From (37.288, 274.339, −57.923) above the landward end of the jetty, 61° desktop gave 234 / 197 / 12 and 1,568,067 / 1,489,969 / 24. The portrait at 75° gave 158 / 168 / 12 and 1,059,179 / 1,364,174 / 24. Eight boarding and return samples confirmed the short plank's abutment at different heights on the hull. The low camera now sees the reflection of the lookout break behind the rushes.

## Windfall's signals and the return path

At the settled sail point from (56.077, 276.966, −79.634), 60° desktop, the first scene gave 113 / 194 / 12 calls and 768,804 / 1,330,853 / 24 triangles. At 74° portrait it gave 85 / 164 / 12 and 588,690 / 1,246,786 / 24. Looking down at Quill's crate from (−5.124, 273.454, −49.731), 55° desktop gave 184 / 193 / 12 and 1,321,823 / 1,512,425 / 24. The 69° portrait gave 129 / 165 / 12 and 974,928 / 1,384,330 / 24. The updraft from (42.313, 274.613, −69.184), 63° desktop, gave 171 / 194 / 12 and 1,140,866 / 1,443,875 / 24.

The sail marker is on grass dropping nearly one metre per metre run. The willow trunk stands over six metres farther east. Set the mechanical post and turning wheel down the hill, above the three-metre-wide clearing near the center of this gap. Bring the yard up into view from the tower with the sweep of the first wing on the Gull. Use §§2.10 and 6.4 with lower wind weight along the boltrope, plus the built-up bronze and enamel in §§4.3 and 4.4 for a large wheel. Accentuate the shore curve leading away from Quill with warm lights and pale stones at the outer edge. The old crate needs a tangible reason for Quill's interest.

After the raid rig went in, the view from (47.15, 281.785, −84.761), 60° desktop, gave 124 / 197 / 13 calls and 1,072,630 / 1,453,547 / 26 triangles. At 74° portrait it gave 86 / 168 / 13 and 689,228 / 1,345,188 / 26. From the winding wheel at (54.991, 276.151, −82.315), 51° desktop gave 115 / 200 / 12 and 947,507 / 1,476,231 / 24. The 65° portrait gave 72 / 170 / 13 and 573,070 / 1,367,680 / 26. The wheel stays just over half a metre from the settled marker. The restore test checks both bearings after a fresh load.

On the same west path, the first new sign fell outside portrait framing. It now stands farther round the bend. The portrait after that change gave 178 / 173 / 12 and 1,327,690 / 1,502,120 / 24. The updraft at 63° desktop gave 172 / 201 / 12 and 1,198,419 / 1,556,871 / 24. Quill's case at 55° desktop gave 186 / 200 / 12 and 1,398,604 / 1,631,929 / 24. Taking the case leaves the same solid lower crates.

## The Gale Heights

I reread the Gale Heights beats, the shrine controls and the V2 look target at the three beacons. A quiet dock becomes home on the way back from the high loop. The opening crest and profile should identify each shrine from a voyage away. The underside bells already give the glass its division into eight, five and three. Use that in the ground inlay, bearing posts, vane count, bells and central mechanisms. Use the masonry and material guidance in §§4.3–4.4, 5.9 and 5.11, weighted prayer cloth from §§2.10 and 6.4 and the flare of brass at the low key. Give the stair noses a worn leading edge and the sheltered side of the stone a deep patina. Anchor every hanging object at a real weight-bearing point. Leave the tow, circuit, all three listening sites and actual arrival and departure approaches open.

Before work the courtyard camera sat at (−2.887, 3.204, 7.353) in the frame of the stone drum, looking at (0, 3.928, 0). Yaw at Ember, Gale and Echo was 0, 0.7 and 1.4 radians. FOV was 63° on desktop and 77° in portrait. The counters are scene / shadow / post.

| Place | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| Ember | 72 / 180 / 13 | 361,802 / 1,082,749 / 26 | 64 / 157 / 12 | 312,021 / 994,253 / 24 |
| Gale | 89 / 112 / 12 | 462,640 / 718,227 / 24 | 65 / 101 / 12 | 355,800 / 679,345 / 24 |
| Echo | 95 / 70 / 12 | 438,311 / 451,317 / 24 | 62 / 60 / 12 | 351,534 / 343,319 / 24 |

At Heights Dock with the camera (11.069, 8.336, 13.311) from island center, desktop 64° gave 511 / 123 / 12 and 1,782,740 / 751,723 / 24. Portrait 78° gave 351 / 106 / 12 and 1,332,778 / 697,947 / 24. These wide shots include the view through to the road deck below.

The old islands had nine columns with luminous strips, two horizontal rings, a few flags and almost identical open silhouettes. At 37% of stick travel on level ground, all nine inward approaches at all three shrines stopped at radius 7.7. The old step there is 45 cm high. Keep the three floor elevations, match ramps to a flight of shallower stone risers and run the same movement inputs again.

At matching angles after the new terraces and instruments, before placing the five exterior controls, I saw the following totals.

| Place | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| Ember | 72 / 182 / 13 | 408,273 / 1,163,361 / 26 | 64 / 159 / 12 | 361,593 / 1,052,677 / 24 |
| Gale | 84 / 113 / 12 | 515,691 / 776,307 / 24 | 66 / 102 / 12 | 408,749 / 738,321 / 24 |
| Echo | 92 / 72 / 12 | 505,815 / 518,207 / 24 | 64 / 62 / 12 | 416,105 / 403,261 / 24 |

All 27 approaches reached the level altar at walking speed after replacing the high lips. The previous west pitch also trapped a rider on the signal circuit. Relocating the tent and three lamp posts let the rider clear both checks from three starting positions. The five-note harp phrase travels between three real arches after lighting the shrine. An isolated stereo render of the game graph with the listener in the forecourt had its first half second 10.3 dB louder on the right than the left, with the next half second within 0.2 dB between channels. This checks the panning, with the phone and headphone listening still open.

## Millstone Shelf and Goatfell

I reviewed the plan’s split vane, post hollow, freight and cache sequence, the Goatfell lesson, the current wind and trace paths, the Dell pickup and the 30 Hz and 60 Hz return checks. Use §§5.9, 5.11 and 4.3–4.4 for a weathered working mill. Carry the hanging span’s ochre and peacock across the ridge. Use the mill seal, weight the cloth between battens and model the transmission under the windshaft. Use §§6.1–6.5 for crops growing out of the actual surface, with variation in the heads, folds, gaps and height by row. Show which end of the goat pen has an opening. Leave both rideable currents, the live handover, the trace starts, the challenge fence, the cache and the run through the rails clear.

The old door is a board hanging over a fall of 1.1 m, taken from a grid at 1 m spacing through the windmill footprint. The second field slopes over 1.5 m between corners. Many entire plants and part of the fence disappear below the grass. Preserve the island surface and take these changes of level into the building and farm geometry.

Before work on the farm, from (5.808, 7.712, 15.112) relative to the centre of Millstone Shelf at 65° desktop, the counts were 112 / 187 / 12 and 1,013,162 / 1,483,299 / 24. Portrait 79° gave 96 / 168 / 12 and 801,169 / 1,370,394 / 24. At the first field (−9.606, 2.538, 13.169), 59° desktop gave 160 / 187 / 13 and 1,058,425 / 1,457,195 / 26. Portrait 73° gave 115 / 167 / 13 and 735,129 / 1,340,866 / 26.

Above the Goatfell pen at (16.649, 5.482, 17.517) and 61° desktop I saw 116 / 189 / 12 and 979,651 / 1,568,233 / 24. Portrait 75° gave 91 / 175 / 12 and 701,387 / 1,489,870 / 24. Parent work on the rails and shepherd’s chest is already visible. The shed and stone circle show stronger detail than the fence. The slivers still need their broken lines.

At the same Millstone angles after the mill and fields were in, I saw 113 / 188 / 12 and 1,090,048 / 1,591,571 / 24 at the mill on desktop and 97 / 169 / 12 and 873,371 / 1,445,324 / 24 in portrait. Looking along the grain I saw 161 / 188 / 13 and 1,130,627 / 1,560,427 / 26 on desktop and 116 / 168 / 13 and 806,567 / 1,413,044 / 26 in portrait. The windmill turned with the vane and reversed at its second stop. Six walking approaches passed.

## How the road meets the bridges

On the first crossing I saw a broad path that misses the uprights on both sides, then the path continues past the new gangway. The cart and Oda’s office have grass right to the door. Apply §§5.2, 5.4, 5.8–5.9 and 6.1–6.2, 6.4 to lead the eye from the arch through the office stop, the two Orchard passages and along the wharf. Use the bridge directions measured on the built route. Put high wear on the stones at the feet of ramps and posts. Fit paired wheel marks and split courses directly to the slopes. Preserve the seeded trees and boulders, playable widths, early apple view, movement traces and jump gaps. Use §§4.3–4.4 for the hauliers’ knots, tie ends and pennants.

Camera positions in the table are relative to the island’s central ground. Portrait adds 14° to the field of view. The before view is a fresh build with the windmill and its new sound.

| Place, position and desktop FOV | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| Westgate (−14.5, 2.814, 0), 62° | 542 / 179 / 13 | 2,227,105 / 1,256,681 / 26 | 380 / 166 / 13 | 1,705,257 / 1,199,836 / 26 |
| Orchard Steps (−5.371, 2.466, 1.092), 63° | 472 / 199 / 13 | 2,114,960 / 1,564,264 / 26 | 334 / 167 / 13 | 1,465,092 / 1,384,576 / 26 |
| Kitewick (−55.662, 3.172, −9.122), 64° | 454 / 198 / 13 | 2,080,428 / 1,645,240 / 26 | 317 / 169 / 13 | 1,545,091 / 1,479,917 / 26 |

The new cart tracks, steps, planks and fittings preserved every surveyed bridge endpoint and tree position. A 17-test run covering road wear and routes passed. Tests include the road texture boundary, separation from seeded tree placement and contact on the rendered ground across six islands. The combined grayscale texture data stays under 2 MiB before mipmaps. The same staged angles now gave these figures.

| Place | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| Westgate | 542 / 179 / 13 | 2,296,644 / 1,331,243 / 26 | 380 / 166 / 13 | 1,771,265 / 1,273,998 / 26 |
| Orchard Steps | 471 / 199 / 13 | 2,191,781 / 1,661,750 / 26 | 334 / 167 / 13 | 1,537,633 / 1,480,278 / 26 |
| Kitewick | 454 / 198 / 13 | 2,122,975 / 1,743,966 / 26 | 317 / 169 / 13 | 1,583,096 / 1,578,123 / 26 |

## Banks and hanging strata

The exposed turf at Orchard Steps forms a band cut off from the cliff. Where the ridge turns, these two edges follow different curves. A large area of level olive paint sits just below the topsoil. Apply §§5.2–5.8 and 6.1–6.5 at the lip. Work down the same triangle faces that carry the stone. Form the soil and attached roots around the edge, opening the layers in runs with natural vertical breaks. Below, use the same bedding direction as the ledges and the grooves beneath the shadow line. Retain the cut for the Orchard dive, the lift and gallery clearance at Anchorhold, every landing, and the tested flying lanes. Keep fine growth close to the camera.

The first bank view at (−12.51, .947, −4.234) from Orchard Steps at 58° gave 421 / 197 / 13 and 2,071,257 / 1,623,492 / 26. Portrait 72° gave 311 / 165 / 13 and 1,503,227 / 1,441,652 / 26. From (−25.186, −11.423, 15.864) for the two Orchard keels at 64°, desktop gave 527 / 194 / 13 and 2,325,383 / 1,580,098 / 26, and portrait 78° gave 385 / 163 / 13 and 1,731,623 / 1,398,654 / 26.

The wider review exposed submerged planks at Goatfell and a complete obstruction uphill from Anchorhold to Harrowmere. Seventeen of 84 original walk trials stopped before the far bank. At 37% forward stick, all three walkers leaving Orchard Steps for Westgate jammed on the first plank. I raised the spans that ran into the hillside and added approach boards overlapping the ground. The fitted revision passed 168 exploratory traversals at two speeds, three offsets and two starting distances in both directions. A separate 6.118 m setback on Harrowmere revealed almost two metres of sideways drift before stepping on the bridge. A level landing now carries the player on to the downward slope there. A permanent test checks every one of the original fourteen slow crossings for lateral drift, height over the wooden deck and a real exit on the next island. A focused run of 12 cases passed including Oda’s opening walk, Brisa’s rescue, the return under the bridge and Corwin’s delivery.

For a second set of underside studies I returned to §§5.4–5.8 and photographed the shoulders of 23 large islands. The old outcrops look like pegs sticking out of a smooth bowl. Align the rock lip to the hard beds at about 0.9 of each 5.45 m local layer. Break these runs at vertical joints. Keep them short at faults, curve them into the actual wall and erode the weaker bands beneath. Uphold terrain contact and measure the flight corridor again before checking in.

| Camera from central ground, aimed at the centre plus the given Y, 60° desktop and 74° portrait | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| Goatfell (67.044, −28.745, 4.027), −24.484 | 123 / 198 / 12 | 1,399,164 / 1,838,482 / 24 | 81 / 181 / 12 | 792,045 / 1,748,513 / 24 |
| Highmeadow (48.819, −24.675, −43.286), −20.688 | 283 / 199 / 12 | 2,160,573 / 1,708,051 / 24 | 205 / 178 / 12 | 1,494,736 / 1,600,681 / 24 |
| Sunken Belfry (63.213, −23.486, 3.797), −19.832 | 321 / 86 / 12 | 1,593,111 / 738,561 / 24 | 215 / 80 / 12 | 1,168,599 / 693,775 / 24 |

The new stone blocks trace the real mesh at their centres and both ends. I kept the old dry land and cut the soft layers back beneath the hard shelves. On the lit rock of Gale, the old surface bump calculation speckled every bevel where the blended normal ran nearly along the face. A fixed-camera comparison with and without self-shadowing showed the cause. The relief now comes from the real facet before being applied to the softer normal. The result on Highmeadow was 282 / 199 / 12 calls and 2,202,997 / 1,763,069 / 24 triangles on desktop, 205 / 179 / 12 and 1,543,406 / 1,664,089 / 24 in portrait. The revised version adds no passes or texture units. Orchard clearances, contact with the hanging shelves, the moving rescue, the underpass, Corwin's delivery and the shaft lift passed focused tests. A problem entering Gale Road at right angles appeared on both the old and new cliffs. The travel team has the two physical traces.

## Returning to the launch

I returned to the original flight beats and checklist 1D, §2.1 sun shadows, §2.10 transmission through cloth, §6.4 wind, §§9.4–9.5b travel framing and §11 comparisons. The 22.9 s keyboard flight and a second run of the same sequence on touch both reach the deck. In the first second Tam stays out to the left while the shade opens. The market roof goes overhead before the runner reaches the fountain. After the jump the bridle leads off the edge of the screen, showing only part of a wing and a house for most of the climb. Mossback never comes into view.

Use the existing CameraRig, its sphere sweep and the rider's live support. Begin within 5 m of the workbench. Look through the unfolding roof from the square, pull back along the tether during the climb, then face the pier. Keep the controls live and yield the view to manual look. Compare what fits in portrait with the wider travel lens, including each turn, and keep a returning rider within reach of the original shop. The sun remains fixed. The cloth, its shadow and the hands that let it go should share the launch clock.

I counted 693 frames under the third-person guide on each of keyboard, portrait touch and landscape touch. The lines from the moving eye to the rider’s head and breast stayed clear in these three runs. Holding the turn after a thumb drag immediately gave the eye back to the rider. The first run that looked good from outside still had Mossback catching the rider on the way home. He now leaves Heights Dock after she crosses his swimming lane. A real departure from beside his back reaches Kitewick without boarding him a second time.

The fixed-sun experiment found Highmeadow’s new lower shelves blocking all 24 rays from the shop even after the blind opened. A sloping notch in the physical stone lets the sun land on the tools and reach Tam’s cheek on the third strike. Eight rays now guard that opening. The moving hull shades the ground and grass with the plan of its four stepped decks, preserving the fine shadow map nearby. Light from the sail returns to the square with the sunburst, the actual choice of linen and the repaired or torn seam. From (−18.6, 3.7, −1.27) relative to the street at 2.95 seconds, aimed at (−2, 1, .3), desktop 56° measured 371 / 205 / 13 calls and 1,997,108 / 1,920,783 / 26 triangles. Portrait 70° measured 265 / 175 / 13 and 1,464,391 / 1,625,711 / 26. No extra render pass or sampler.

## Showing where to mount

Returning to §4.7 carved signs, §4.9 workshop boards, §2.10 cloth and §6.4 wind, check the two approaches to Orchard Steps from the first rope at eye level. The rider should recognise a board from its outline before she can read a word, see its nose bend toward the current, then see the upper and lower winds divide. Keep the whole running line and dive lip open. Compare on desktop and in portrait before keeping the sign.

The first trial read clearly from the rope but covered her head when she called the board beneath the lantern. Raising the bow and hinging it out over the walking span cleared the second flight. Two portrait title starts used the ordinary buttons and stick. One walked to Kitewick, the other called the board at the fork and rode the upper air. On the first rope at (−13, 2.65, −1.92) relative to the jump, aimed at (3, .9, .32), desktop 56° gave 466 / 187 / 13 and 2,091,092 / 1,625,681 / 26. Portrait 70° gave 319 / 170 / 13 and 1,595,493 / 1,492,150 / 26.

## Following a fold from the market into the sky

Returned to §§2.10, 4.9, 5.9, 6.4 and 11. The small scallops and ropes change shape, but the broad linen looks flat in the air. Detail needs to stay on the bolt as the knots move out of the square. Compare folded seams, the awning rising, the shoulder carrying the green patch and the shape against the clouds. Beneath the folded market from (−5.8, 1.96, 1.8) toward (−5.6, 4.25, 5.5) desktop 58° gives 115 / 195 / 12 calls and 1,073,011 / 1,848,361 / 24 triangles. In portrait 72°, 94 / 171 / 12 and 898,369 / 1,651,397 / 24.

The village now leaves a palm on each of 24 lengths of linen. I checked that all four patterns and each unprinted line keep the same cutting coordinates through 25 poses, from the awning covering Tam's bench to the spread of 66 metres. The edging is held between eight small brass cuffs on each quarter. The raised view at (−15, 36, 29) toward (0, 13, 1) at 4.75 seconds gave 373 / 198 / 12 calls and 2,167,425 / 1,833,533 / 24 triangles at 68° desktop. At 82° portrait it measured 231 / 176 / 12 and 1,801,926 / 1,742,855 / 24.

## The camp in motion

I returned to §§2.10–2.11, 5.9, 6.1–6.4 and 11. From beneath a willow at the back-shrine you can see through the empty tents. The fire has a white centre but few coals, the cooking ring is too regular and nearby grass looks sparse. Start with Westgate at (2.2, 1.14, 3.84) toward (.5, .5, 5.5), 52° desktop and 66° portrait. The original fire measured 42 / 184 / 12 and 327,966 / 1,432,371 / 24 on desktop, 31 / 172 / 12 and 250,458 / 1,385,242 / 24 in portrait. Check the side and entrance of the moving tents too. Keep Suli, the shrine path, the defenders and the way to Heights Dock clear.

All 17 pitches now use one of five roles. The keeper sells nothing. You can climb aboard her porch, stand by the kite and retreat through the moving curtains. On three approaches the real player crossed the threshold of the translating and turning tent in both directions. Mossback’s lap repeated clear on 2,273 walkable spots at 2,000 points along the motion. The smallest shelters have beds and boots at their openings. The high watch keeps its charts on a wooden counter.

The lawn uses local seeds and moving roots, and still yields to each footstep. The first version mixed grass and path material codes on one face, giving the impression of a narrow blue ditch. The path now blends its pigments over one earthen texture. At (5.7, 2.515, −.549) looking toward (5.45, 1.516, −3.81) on the moving back, 44° desktop measured 133 / 179 / 12 calls and 1,362,090 / 1,631,291 / 24 triangles. At 58° portrait this was 99 / 163 / 12 and 1,097,612 / 1,466,469 / 24. All five tents keep their silhouettes below 192 triangles at the distant tier.

The seven trees keep their old positions. I checked all seven root collars from both uphill and downhill. At each trunk the timber continues below the sloping cap. The angled view up at the willow from (−10.53, .816, −9.75) toward (−14, 2.21, −12) gave 229 / 179 / 12 calls and 1,347,686 / 1,716,325 / 24 triangles on desktop at 61°. At 75° portrait it gave 147 / 163 / 12 and 1,226,104 / 1,553,453 / 24. The old broad, bright diamond leaves nearest the lens now grow along a continuous bending shoot, with a raised vein in each narrow blade.

## The breathing well

I returned to §§2.11, 4.4, 5.9 and 6.4 and the landing sequence in checklist 4D. The rider sees an almost white disk between nine matching stones. From the shrine, neither the pointing edge nor the breathing cycle reads while his back is moving. Keep the departure radius of 2.2 m and exact riding surface. The openings between the vanes should show a dark throat. Match the flare with the existing breath at sea every 3.2 seconds and at dock every .35 seconds. Check crest and nearest landing view at the old (−3.18, .674, 21.744) toward (0, −.68, 17), both on the lap and at the stop.

Twelve brass vanes now open below the standing grate, revealing turquoise air in a deep throat. At 56° desktop the well measured 108 / 185 / 12 calls and 1,358,660 / 1,738,171 / 24 triangles. The 70° portrait measured 80 / 170 / 12 and 1,159,460 / 1,671,479 / 24. A rider waiting above the well took flight 28.1 seconds into the dock test, landed 12 cm from the mark and walked on open ground.

## What the launch reveals

I returned to the launch sequence and §§2.10, 4.9, 5.9, 6.4, 9.4–9.5 and 11. On a flight beside the new sail, the belly of the town looks like a flat grid. Around the back the two outer lanes feel empty. In the square, loose jars and the same two lit windows repeat at every shop. Compare the lower view at (−37.33, −8.72, −38.61) in the moving frame toward (0, 8, 0) at 11.2 seconds. The first shot measured 254 / 199 / 13 draws and 1,581,277 / 1,970,408 / 26 triangles at 58° desktop, 208 / 178 / 12 and 1,362,749 / 1,837,929 / 24 at 72° portrait.

Set four folding fins into the actual grid and let the bell at the fountain hang under it on a pivot. Keep the hardware within the existing reserved sweep. Check all four cradle shoes, the central post, the original passages, the crew voyages and the approach over Mossback. The stall projects, front doors and back walls should show what the household does with its tools. Keep the visible footprints and use points of the actors and trophies free.

### Trades at the moving market

The four counters now carry Orchard Steps fruit, Pell's remedies, the letter post's weights and wrapped parcels, and four colours of cloth with a shuttle and samples. Ilse hangs three pleated fans coloured from the same styles as the weapons. The loft above has a glazed fanlight. Coloured shutters, leaded door lights, curtains, drying herbs, pigeonholes, a copper sorting hatch, and wet silk distinguish the six houses. The lines are pinned at their pegs and the loose hems catch the wind. Check Ora's mortar and her chimes in the gap between the two trays. The doors remain scenery. The working interiors, landings, counters and actor positions keep their original collision.

The 11.2 second view above now measures 255 / 198 / 13 draws and 1,612,755 / 1,979,386 / 26 triangles on desktop, 209 / 177 / 12 and 1,394,227 / 1,840,697 / 24 on portrait. The new keel draws once from outside and sleeps under the street. It costs 11,164 triangles near, 6,156 in the middle and 2,148 at distance. The counter stock packs into the existing street draw and drops to 288 triangles at the middle distance. The fixed frames include the entire scene and other concurrent changes. Both still run above the art budgets, especially portrait. These are desktop browser draws at fixed dimensions. The actual phone cost, a timed run with moving traffic and UI, and fresh independent readability checks remain for final review.

I tested both faces of the drying cloth, the projecting eave trim and the customer side of all counters. On the ground the mail leg had been dragging the lee frame through one stone gripper. The deck now lifts first. The crew also pulls in the topmast under Mossback on this passage. A sampled sweep against the body across the two directions improved the closest separation from an overlap of 2.29 m to 3.54 m clear. The new aft service bay sits further under the deck so the same trip clears the southern coast. Both directions of the nine sailing paths were sampled near the lower and upper islands. All three Crew voyages returned the player to Tam's counter and the campaign parcel reached Fisher's Cove and saved back at home.

### Nan's cove

I returned to §§2.10, 4.4, 5.9 and 6.4, the real Low Road entrance, the northern rescue net and the postgame parcel. From (−122.322, 127.143, 82.72) toward (−116.12, 126.474, 67.93) the rack is six unconnected rectangles beside a hut. From the current's start, the trusses of a floating pier and an undressed hanging ball obscure the route. The village view measures 224 / 137 / 13 draws and 1,255,297 / 1,325,178 / 26 triangles desktop at 57°, 152 / 105 / 12 and 972,437 / 1,198,438 / 24 at 71° portrait.

Seat the pier on real ground, bring the line tackle around to the side and dress the drying racks in the colours of Nan's rescue corks. Preserve the launch, return fall, recovered net and the mail approach. Compare the line of sight through the current from land and from the deck.

### Flying the High Road

The first fishing run passed all four campaign checks including delivery and Continue. The Low Road apron also took six walking lines and six board approaches at two speeds in the exploratory test. A normal follow-camera ride gave a better view of the next problem.

I returned to §§5.4–5.8 and 6.2. On the run to Crow's Perch I can count out a line of near-identical brown cups. The same shape recurs on either side of Ember's upper approach and behind the roofs on the Low Road. Record the boarded view with the usual rear camera at the mouths, free flight at 30 Hz with neutral controls after placement, then compare the shelf and the canyons from the same angles. A separate close camera here is one radius down from the stone centre, then offset 4.25 radii horizontally at yaw 1 and another .63 radii down, 49° desktop, 65° portrait. The measurements use the game counters in shadow, scene and post order.

| View | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| Ember approach at 100 ticks, eye near (168, 386, 21) | 164 / 400 / 12 | 1,105,749 / 1,386,580 / 24 | 140 / 274 / 12 | 1,035,583 / 1,078,842 / 24 |
| Galespine at 70 ticks, eye near (134, 402, −131) | 175 / 62 / 13 | 1,313,789 / 366,797 / 26 | 153 / 60 / 13 | 1,206,092 / 332,624 / 26 |
| Perch stone 417 at (−145.719, 403.280, 218.549) | 58 / 64 / 12 | 406,222 / 252,364 / 24 | 51 / 52 / 12 | 296,854 / 219,454 / 24 |

Keep each of the 537 little landing surfaces and the real flight corridors. Follow the strata through broken fingers, riven pendants and broad thin shelves. Let the exposed stone and what grows there tell the heights apart. The current merge of the tiny stones draws both variants of each turf rim at once. Recover that cost before adding small detail. On named isles carry a strong silhouette across the horizon so the rider can pick a landing while moving.

Six cuts give the little stones broken faces at the summit, a pair of teeth, a tilted rib, or a thin weathered shelf. Their upper contact vertices are unchanged. I checked 548 stones before the last travel exclusions. The riding test passed fourteen Heights landings each at 30 and 60 Hz. In the final dressed build the desktop and portrait rider paths agree to the recorded metre with the original on the first Gale Ring, Meadow Rise, Galespine, Kite Run and Low Road. The stone mesh lost 22,876 triangles before adding growth, in part by dropping a duplicated turf border. A single index buffer selects the nearby quartz, vines and fungi. Ivy uses the existing windblown canopy. The Ember portrait view now gives 141 / 275 / 12 calls and 1,037,687 / 1,092,779 / 24 triangles. The total still exceeds the original phone target. These are game counters from a phone-sized desktop browser.

### Outer Heights

The last live-board surveys revealed that from the Heights Dock, the Aerie is two and a half seconds of dark wall, then upright cylinders with bowls of light. Galespine lies ahead as a series of cones with cyan rings. Both have brass vista markers very close to obstacles. I returned to §§4.3, 5.4–5.9, 6.2, 6.4, 7–8 and 9.5. I also checked the Stormcrow anatomy in this game and the exact entry and return wind paths. Carry the shape of a place down into its exposed rock, so it can be recognised from below. Keep the lookout, enemies and both wind paths on each shoulder. Use broken stone, bone-white scars and lost feather shafts around the rookery. Let the clasp and peg-work be visible in Galespine's wind harp, then follow the wire out to its speaking crags. For the outer pastures work on how the houses, fences, packs and watches make practical use of the available ground.

Before measurements use angles relative to each island centre's ground height. The portrait lens adds 14 degrees to the stated desktop vertical angle.

| Place, eye to target, angle | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| Aerie, (−2.166, −12.299, −45.117) to (6.17, −10.739, −19.717), 63° | 76 / 44 / 12 | 474,610 / 268,303 / 24 | 68 / 40 / 12 | 428,544 / 241,457 / 24 |
| Aerie, (−5.506, 4.591, −10.277) to (2.217, 4.951, −2.1), 61° | 68 / 39 / 13 | 373,016 / 263,715 / 26 | 52 / 36 / 12 | 337,194 / 231,906 / 24 |
| Galespine, (−24.63, 8.415, 34.117) to (0, 8.718, −3), 55° | 114 / 43 / 13 | 706,603 / 197,024 / 26 | 102 / 41 / 12 | 624,937 / 182,177 / 24 |
| Highmeadow, (3.383, 3.33, 12.773) to (.846, 2.481, 3.311), 64° | 198 / 202 / 12 | 1,823,332 / 1,562,988 / 24 | 179 / 151 / 12 | 1,670,458 / 1,260,726 / 24 |
| Skyfold, (−16.183, 4.034, −6.981) to (−7.132, 2.504, .664), 58° | 53 / 642 / 13 | 430,798 / 2,149,060 / 26 | 48 / 475 / 12 | 402,268 / 1,792,936 / 24 |
| Crow's Perch, (14.384, 3.711, 16.339) to (2.763, 4.113, 1.102), 61° | 55 / 89 / 12 | 242,285 / 339,935 / 24 | 49 / 54 / 12 | 232,017 / 257,443 / 24 |

### The Aerie

From Heights Dock the lowest clutch now sits in the roots of a broken chalk arch. The same ascent passes a tufted stormcrow testing its wings, its guarding pair above and the empty shelf to the west. The five meadow nests and three cliff nests carry a board. The thieves left a rope basket at local (5.73, −2.31) on the east side of the tallest nest. Walk on, use Ride up, and step across the short ramp to the eggs. Ride down works after exploring the rim. The basket waits there and returns when you leave. A rider under the floor interrupts an empty descent.

| Aerie after | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| Same low cliff view | 84 / 51 / 12 | 562,638 / 356,532 / 24 | 76 / 47 / 12 | 519,320 / 329,833 / 24 |
| Same court view | 76 / 46 / 13 | 472,932 / 352,049 / 26 | 60 / 43 / 12 | 437,110 / 320,303 / 24 |

The eight stone and wattle structures cost 76,878 / 54,174 / 19,648 triangles across the three viewing distances. These two portrait scenes still exceed the phone triangle target when shadows are included. The pulley, cables and chick turn off at distance. A separate 30 and 60 Hz controller sweep walked twelve round trips with two stick speeds and three approach offsets. The committed 30 Hz check covers both edges and pauses at the top. A real board ride at level 9 and again at level 10 with no counterattacks drew three crows to the nest at once. Tracing the actual hits led to the patrol split. The two outer guards now defend the chick. A level 11 crow still attacks at the nest. The level 9 rider had 180 of 411 HP after 10 seconds on the raised basket. The level 10 rider had 300 of 447 HP after 9 seconds. These combat traces used a desktop browser at 30 Hz with the starting level set for each run. The camera checks used desktop and portrait emulation.

### Galespine

The wind sounds nine stopped pipes on approach. Each string has its own pitch and collar on the ridge. Walk along the frame to select a note and pluck it, ride through for a single stroke, or skim along either side on the board to strum. A golden pulse climbs to the peg box before the collar answers. The player's stroke interrupts the wind's phrase for eleven seconds.

The first four-crow patrol chased a level 10 player away from the strings within two seconds. The same four now patrol the lightning-scarred roost north of the ridge. Repeating the seven-second take left 447 of 447 HP after a full strum and two hand plucks. The 48 kHz stereo game mix peaked at 15,722 of 32,767 with zero clipped samples. Hardware listening is still open. Twenty-four lateral rides across six offsets at 30 and 60 Hz all played nine notes in order, twenty perpendicular passes cleared the frame and eighteen hand plucks sounded the selected note. Both frame rates are represented in the checked-in flight tests.

The same southwest view measured 114 / 44 / 13 calls and 770,355 / 263,968 / 26 triangles on desktop, 102 / 42 / 12 calls and 690,481 / 251,270 / 24 triangles in portrait. The strings and collars update together in one non-shadow draw. The full scene remains over the phone triangle goal, mostly in its shadow pass.

### Highmeadow, Skyfold and Crow’s Perch

The battery has hollow bronze barrels, sights, recoil tackle and real carriages. Walking both sides of the four guns at 30 and 60 Hz found one blocked path beside the fourth gun. Moving the supply cases toward the tower cleared all sixteen paths and eight carriage jumps. At Skyfold the old landing line passed through the post and stopped in the powder. The raiders now store their kegs on a raised rack under sewn canvas. The mast stands beside them. A rider coasting without steering passes through the old herd gate and swings the bell once at either frame rate. Twenty-four walking approaches from either side passed.

On Crow’s Perch an uphill view from (3.268, 2.271, −1.66) at 63° showed the high road under a bank of turf. Both the summit and shrine approaches now share the same survey as the ground. The shrine faces the signal fire and its wake point is on the shorter stair. The fallen pillar to the west leaves the walk open. The gate reads from both directions and a screen of broken brass feathers rises behind it.

| Same view after | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| Highmeadow | 200 / 203 / 12 | 1,995,864 / 1,648,633 / 24 | 181 / 150 / 12 | 1,835,792 / 1,316,509 / 24 |
| Skyfold | 54 / 657 / 13 | 509,264 / 2,331,805 / 26 | 49 / 490 / 12 | 480,734 / 1,932,687 / 24 |
| Crow’s Perch | 55 / 94 / 12 | 273,259 / 393,338 / 24 | 49 / 54 / 12 | 270,579 / 285,443 / 24 |

The cross-world views over both pastures still exceed the triangle target. In portrait, facing the powder from (15.371, 3.139, 16.522) gave 54 / 38 / 12 and 509,780 / 297,371 / 24. The Perch’s incoming gate gave 53 / 42 / 12 and 306,188 / 214,236 / 24. All 48 measured stair crossings passed at 30 and 60 Hz, with the shrine wake standing clear and a neutral board descending to the signal. The focused suite passed 15 cases including the full high road home, excursion landings and Corwin’s order.

### Aerie hatch

I returned to the nest, the stormcrow rig and the references for eyes, lighting, motion and skinned bodies in §§2, 7 and 8. I also checked the game’s positional crow call. A visitor arriving by the hauling basket looks straight through the middle of a three-egg clutch on both layouts. From (4.663, 13.832, −1.766) towards (2.04, 12.549, −1.311) at 52° the desktop counters gave 74 / 312 / 12 and 499,282 / 1,349,013 / 24, portrait 66° gave 58 / 169 / 12 and 446,916 / 721,683 / 24. At (2.15, 17.418, −1.93) looking down on the eggs at 53° the desktop counters gave 74 / 161 / 12 and 499,158 / 779,233 / 24, portrait 67° gave 58 / 142 / 12 and 446,792 / 666,138 / 24. Fit a single late egg by the left side of the approach. Use the actual basket and visiting rider to wake it. Give the chick a warm eye, down, first unsteady flaps, a call and time to settle.

The finished chick shares the older bird’s feather geometry and bone layout. The two poses, eye movements, calls and visits are independent. A saved-game restoration resets the cup and cap as well as the hoist. Paired tests use 30 and 60 Hz for the rise, the first visible pose, the three openings of the bill, the turn toward a visitor and the return to sleep. The same two off-centre approaches still reach the shell on foot and go back down in the waiting basket. With the chick awake, the closer shot gave 77 / 314 / 12 and 525,892 / 1,374,555 / 24 on desktop, 61 / 172 / 12 and 473,526 / 748,293 / 24 on portrait. The higher shot gave 77 / 164 / 12 and 525,768 / 805,843 / 24 on desktop, 61 / 145 / 12 and 473,402 / 692,748 / 24 on portrait. The small bird costs one extra visible mesh and 10,958 triangles, culled at 55 m.

### The Gull’s battery

I returned to §§4.1, 4.9, 5.9 and the Highmeadow field piece. At deck height the raised pair near the bow has wagon parts inside the gunwale, the trucks on the lower deck lie on their faces and the sealed muzzles point into windows. The round shot rests on other balls without a stop. Aim for a recognisable family resemblance to the hill guns, but an entirely different short bed, with low trucks and a breeching rope. Fit the lower pieces behind closed port lids and revise the position of the forward pair where the rail curves. Preserve both ways onto the ship, the routes to the hold and Grask’s field of action.

| Ship frame before, eye to target | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| (6.113, 1.358, 11.651) to (7.879, .749, 14.121), 52° | 77 / 42 / 12 | 549,085 / 377,421 / 24 | 68 / 43 / 12 | 493,189 / 383,622 / 24 |
| (3.112, −3.87, −17.414) to (7.599, −4.812, −17.45), 62° | 77 / 28 / 12 | 575,671 / 253,784 / 24 | 67 / 26 / 12 | 517,891 / 306,572 / 24 |
| (6.012, 2.05, 36.831) to (7.65, .721, 35.951), 47° | 77 / 57 / 12 | 550,881 / 403,682 / 24 | 68 / 46 / 12 | 521,031 / 489,450 / 24 |

The portrait camera adds 14°. These views already exceed the phone triangle target. Keep the 15 ship draws. Make use of the existing distance switch.

The forward pair now stands 5.955 m from the centreline at station 35.7. The muzzles rise clear of the cap rail. Each piece has an open bore, timber cheek pieces, a copper cascabel, two iron side eyes, a breeching rope and trucks turning on a transverse axle. The short guns sit below mica lights at the closed ports. Hawsers wind around the capstan, shot sits in a low rack, a sling hangs above each lower aisle and a white wing leads to the jump stage.

| Same frames after | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| Stage gun | 77 / 42 / 12 | 582,135 / 409,295 / 24 | 68 / 43 / 12 | 525,063 / 415,496 / 24 |
| Lower gun | 77 / 28 / 12 | 608,721 / 285,658 / 24 | 67 / 26 / 12 | 549,765 / 338,446 / 24 |
| Bow | 77 / 57 / 12 | 583,931 / 435,556 / 24 | 68 / 46 / 12 | 552,905 / 520,420 / 24 |

The old bow lens now looks down alongside the elevated barrel. I also checked the side of the carriage at the jump stage, the cast rim, coil, capstan, belaying pins, shutters and hammocks separately. The ship stays at 15 calls. Sharing turns of rope, opening the collars and simplifying trucks cut the first complete pass from 210,421 to 200,725 triangles on the forward deck, still 32,770 over the old ship. At 143 m the cost is 60,665 versus 60,483. The portrait limit remains exceeded. These are render submissions from the Studio build. The four actual boarding routes, lower stairs and platform, machinery and sail tests passed. One new test measures the vertices against the rail as well as the hull against each solid.

### Kite Camp

I returned to §§2.10, 4.9, 5.9 and 11 and read Suli’s request for six bundles from the raiders. The island presents its east gate to riders coming across the light bridge. The only piece of flyable silk visible on approach is a flat standard. The three drying racks behind the tents carry single triangles. A row of identical triplets of logs floats above the slope in places. A player should recognise where the raiders come from across a moving sky, and see where Suli’s silk went from the ground. Keep the sun on the red silk. Fit the stockade to the slope, give it cut ends and lashings, keep its gaps, and keep a clear approach from the light gate. No new solid in Pell’s or the landing party’s reach. Use the existing cloth batch and keep the battens, pegs and tied ends local to the camp.

| Kite Camp before, eye to target relative to centre | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| (38.43, 4.42, 1.651) to (2.511, 2.097, −.914), 61° | 142 / 342 / 12 | 1,074,063 / 1,636,483 / 24 | 116 / 196 / 12 | 872,612 / 1,083,479 / 24 |
| (8.16, 6.28, 16.374) to (−.132, 2.51, −.298), 63° | 141 / 428 / 12 | 1,058,887 / 1,753,105 / 24 | 115 / 287 / 12 | 873,214 / 1,379,790 / 24 |
| (−5.511, 1.882, −6.672) to (−9.162, 1.291, −11.307), 60° | 148 / 337 / 12 | 1,214,936 / 1,667,182 / 24 | 121 / 269 / 12 | 938,392 / 1,370,837 / 24 |

The stills use the game’s Studio renderer on a fixed clock with the player at Westgate. Portrait adds 14°. These long views pass the full Heights chain, and both desktop and phone already exceed their triangle targets. Recheck on an actual rider.

The first board run also exposes the back of the plum sleeping tent. By (70.4, 345.9, 94.7) it fills much of the left side of the frame. Put a drying wing there, rigged to the actual tent, so the camp’s purpose is visible the moment the rider reaches it.

The white sapling to the right of this bridge is a `bareTree`. Looking back at §5 and the earlier living trees, the unbroken pole and four crosspieces look more like a coat stand. Branch the storm-bitten wood, split the crown and darken the char, without changing its seed or collider. The before frame is the first bridge view above.

A great hawk now hangs from the signal mast. Its narrower cousins dry above the spools and one is lashed to the back of the sleeping tent. The split crown of a dead tree stands right of the incoming light strip. The posts lean separately and the gate colours are bound to them, with a clear path between. Across the light bridge in the Heights workshop, both desktop and portrait boards repeated the original recorded positions from (172.8, 356.5, 103.5) to (61.7, 346.9, 94). The trunk seed, camp, road and bridge checks passed.

| Same frames after | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| Light gate | 142 / 342 / 12 | 1,098,063 / 1,657,677 / 24 | 116 / 195 / 12 | 894,820 / 1,103,257 / 24 |
| Sleeping tent | 72 / 428 / 12 | 717,524 / 1,774,491 / 24 | 57 / 286 / 12 | 631,726 / 1,399,576 / 24 |
| Drying line | 76 / 337 / 12 | 801,142 / 1,689,505 / 24 | 62 / 268 / 12 | 639,552 / 1,391,169 / 24 |

All three views remain above the portrait budget. The large rolloff in shadow calls in the last two rows is the separate caster culling in 0234786. No new draw was needed for the kites, timber, scorched wood or path.

### Westgate on foot

I returned to §§2.10, 5.9, 5.11 and 11 for the first twenty seconds after pressing Begin. On desktop and portrait, holding forward from a new game passes Oda’s talk prompt, then leaves the cliff to the left of the near post of the first rope bridge. At the current spawn, the direction of Orchard’s first landing differs by 3.61° from due east. I tested that angle first with the original banks, then tried a flared handrail on each shoulder. Design the weight of the rail from inside the turn and keep enough sky between the ropes to see the edge. Keep the Brisa routes, Oda’s kite, the post shrine and the path to the office legible.

| Before the new handrope, facing the Orchard landing | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| New game, 104 frames after Begin | 165 / 582 / 13 | 1,318,074 / 2,518,188 / 26 | 134 / 437 / 13 | 1,119,127 / 2,010,976 / 26 |
| Passing Oda | 173 / 572 / 13 | 1,406,410 / 2,591,836 / 26 | 142 / 440 / 13 | 1,203,019 / 2,122,150 / 26 |
| Approaching the bridge | 175 / 546 / 13 | 1,480,303 / 2,625,802 / 26 | 137 / 422 / 13 | 1,221,751 / 2,078,064 / 26 |
| Call Board | 175 / 501 / 13 | 1,633,526 / 2,493,926 / 26 | 150 / 386 / 13 | 1,376,543 / 1,822,030 / 26 |

The pin uses desktop and portrait movement from the real opening camera at 30 Hz, sampled 49, 123 and 269 frames into a full forward press. The view already exceeds both triangle budgets at full distance. The gatehouse stands on the left. Its edge and the spare cart could carry more signs of work. The blue shrine on the right needs a clearer profile through the nearest lamp. The foremost trees and path have room for smaller scale, better contact and wear underfoot. Keep the centre free for Oda and the kite.

| Same timing, facing Westgate’s near bank | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| New game | 165 / 583 / 13 | 1,321,370 / 2,523,922 / 26 | 134 / 438 / 13 | 1,112,895 / 2,014,214 / 26 |
| Passing Oda | 174 / 571 / 13 | 1,410,210 / 2,585,994 / 26 | 142 / 436 / 13 | 1,204,979 / 2,117,866 / 26 |
| Approaching the bridge | 175 / 551 / 13 | 1,483,599 / 2,631,222 / 26 | 143 / 420 / 13 | 1,244,441 / 2,053,781 / 26 |
| Call Board | 175 / 507 / 13 | 1,636,822 / 2,577,777 / 26 | 151 / 388 / 13 | 1,399,211 / 1,905,268 / 26 |

The final heading differs by 2.99° from due east. The 2.68 m bridge and curved rope returns keep the over-shoulder camera clear. On the straight run, the minimum horizontal distance from the hero between X −219 and −190 went from 0.57 to 5.54 m on desktop, and stayed above 5.40 m on portrait. The real controller crosses both ways at 30 and 60 Hz. I tested through Oda’s opening with a fresh title on both layouts. Entering the talk changes the hero’s facing by almost a quarter turn. Releasing into that facing had sent a steady forward press over the northern cliff. Retaining the player’s initial road view here carried me to Orchard Step in both runs.

### Westgate’s first spring

The near-bank run above is the before measurement for the post-office approach. I used the same timing on desktop and portrait. I checked Oda from either side of the kite string, the view down the road, the office threshold, the inside of its window box, the underside of the old plum and the candles on the shrine step. The first low branch touched the edge of Oda’s hair in the conversation crop. Lifting that bend and shifting a brass bell gave her head room in the portrait view.

| After dressing the post and shrine | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| New game | 166 / 584 / 13 | 1,355,010 / 2,557,413 / 26 | 135 / 439 / 13 | 1,146,535 / 2,047,898 / 26 |
| Passing Oda | 175 / 572 / 13 | 1,443,850 / 2,619,477 / 26 | 143 / 437 / 13 | 1,238,619 / 2,151,568 / 26 |
| Approaching the bridge | 176 / 552 / 13 | 1,517,239 / 2,664,085 / 26 | 144 / 421 / 13 | 1,278,081 / 2,086,839 / 26 |
| Call Board | 175 / 507 / 13 | 1,662,270 / 2,602,491 / 26 | 151 / 388 / 13 | 1,424,659 / 1,930,014 / 26 |

The plum adds one leaf draw per pass. The cart blanket, awning, ivy, mail, flowers, rain chain and votives share existing batches. Each wick uses 70 triangles of the moving fire material. The first trial using nine full fires cost another 35,226 triangles here. The crystal is visible from the arch after turning the decorative vanes without changing the recovery position. A separate physical check exercised 24 passes through the office door and eight shrine approaches across 30 and 60 Hz. The two real new-game runs, through the conversation and past it, retained the same camera clearance on both layouts. The opening remains over budget, particularly on the long view between the towers. I traced the opaque batches and shadow submissions at those same camera positions to locate where distance detail would matter most.

### Holding the distant skyline

I traced the long view from Westgate again. At the start, 707,000 of the desktop scene’s triangles belonged to a single opaque prop material more than 225 m away. The view included distant harps, rigging and iron. I kept the existing paint and vertex positions. Round fittings use fewer columns around their circumference in the last distance band. Small closed fittings drop from the final range, with exceptions for emissive pieces and hand-marked art. The segments of both the sides and caps of a tapered post must meet without cracks. The tests also exercise the two seams on a ring and a return to its full geometry.

I compared both versions in the same browser frame, under one clock and camera. I moved through the title, the first bridge, the low Orchard line and the sailing village with the camera following the player. The table gives submitted triangles before and after, shadow / scene, leaving out the unchanged 26 post triangles. Both layouts ran in the desktop browser with quality fixed for the comparison.

| Scene | Desktop before | Desktop after | Portrait before | Portrait after |
|---|---|---|---|---|
| Title | 1,439,188 / 2,481,660 | 1,269,918 / 2,203,092 | 1,193,653 / 1,921,304 | 1,090,151 / 1,722,030 |
| After Begin | 1,355,010 / 2,557,419 | 1,227,320 / 2,299,397 | 1,147,431 / 2,048,790 | 1,047,841 / 1,859,160 |
| First bridge | 1,502,475 / 2,586,851 | 1,391,827 / 2,369,903 | 1,253,873 / 2,021,884 | 1,172,839 / 1,869,298 |
| Wharf approach | 1,758,713 / 2,618,777 | 1,473,154 / 2,253,170 | 1,413,677 / 1,908,018 | 1,215,314 / 1,652,453 |
| Launch, 14.9 s | 1,694,169 / 2,465,232 | 1,507,350 / 2,205,283 | 1,537,817 / 2,039,201 | 1,370,598 / 1,818,092 |

On the wharf approach, taking the largest absolute RGB channel difference at each pixel gave an average of 0.052 on desktop and 0.079 on portrait, both out of 255. The paired images still showed individual differences on thin wires and tiny fittings. Reducing the distant leaf cards in an earlier trial shifted the title foliage more visibly, so I kept the fuller canopy. In the headless world without grass, the additional prop indices occupied 2,055,348 bytes. This remains above the original mobile triangle budget.

In a second check, I switched between the original and reduced prop indices on a fixed frame in Chrome. The query covers an entire render, including shadows and post effects. Each pose used an alternating four-frame sequence, 76 frames, discarding the first 8. These are median GPU milliseconds from 34 samples per variant. Another browser was travelling through the campaign on the same machine. Both layouts ran on the desktop GPU.

| Frozen view | Desktop before → after | Portrait before → after |
|---|---|---|
| First road | 6.25 → 5.96 | 7.31 → 7.07 |
| Bridge | 8.05 → 7.70 | 8.78 → 8.51 |
| Wharf | 7.68 → 7.07 | 9.23 → 8.77 |
| Town rising | 9.91 → 9.80 | 7.63 → 9.39 |

The first three scenes point to a saving on the road. The portrait launch was noisy. Repeating it with 88 samples per variant reversed the result to 9.53 → 8.91 ms. I can’t draw a speed conclusion for that shot. These timings isolate the skyline change on an earlier build and do not measure sustained phone performance.

### Coming in low beneath Kitewick

On the first build I checked, walking forward from Begin, past Oda without pressing another button, took the low recovery current and mounted the board. On that line the west stair is on the right. Holding forward passes beneath the four cradles. At eye (−123.85, 256.47, 13.38), and again at (−102.10, 256.69, 12.74), the red leeboards fill much of the frame. The gripper and long diagonal under the hull hide part of the rider as the camera follows through. I returned to §§2.10 and 5.9 to stage an actual stowed position, retain the opening air sequence and check the approach from the ground. At that point the rider needed a reason to turn toward the boarding ramp. The unlit bare planks and four stone supports did little to explain where to go.

| Before | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| West stair | 161 / 448 / 13 | 1,393,247 / 2,040,222 / 26 | 109 / 311 / 13 | 1,197,185 / 1,571,710 / 26 |
| Cradle | 131 / 175 / 12 | 1,343,962 / 1,358,240 / 24 | 110 / 114 / 12 | 1,217,557 / 990,055 / 24 |
| Hinges | 130 / 349 / 13 | 1,375,265 / 2,003,074 / 26 | 96 / 246 / 12 | 1,113,184 / 1,401,207 / 24 |
| Riding under western fin | 164 / 436 / 13 | 1,391,768 / 2,072,304 / 26 | 151 / 331 / 13 | 1,242,288 / 1,647,230 / 26 |
| Riding under eastern fin | 153 / 398 / 13 | 1,439,641 / 2,083,201 / 26 | 144 / 300 / 13 | 1,354,257 / 1,757,212 / 26 |

The home berth now packs four red fins into three alternating folds apiece. Each batten, hem and normal travels with its own panel. Motion starts on real vertical separation from the grippers. The folded reach stays under 6.11 m either side, opens beyond 6.8 m and folds back on approach. Under the home deck, the third-person eye follows the clearance for the length of the boom. Input, aim, first person, the deck view and the launch handoff keep their original coordinates.

The private west-arrival-a and west-arrival-b captures show the original live low ride before and after, on desktop and portrait. The underDeck test casts to the rider’s chest through 644 positions, eastbound and westbound, against the actual deck lattice, rig and fins. All rays clear. The keel test covers 33 positions through lift and landing. Those checks and the lens and ranged combat cases passed together, 16 tests. The later shoulder landing adds an optional stop before the wharf.

A separate 60 Hz walk used the real controller across the east and west ramps in both directions, on five lines between ±1.98 m at 43% and full speed. One of 40 crossings originally stopped beside the east fairlead. At that foot position, the controller hit the flat deck 20 times in a single step. Its usual 3 cm lift repeated the jam. A second attempt inside the existing gap, restricted to a stationary horizontal platform, frees the step. All 40 walks then passed. The small permanent regression places the same step first in the open and then against a blocking wall.

I repeated the whole sweep on b338f26 at both 30 and 60 Hz. One initial 30 Hz exit started at the generic deck height at (−131.55, 258.06, 18.02), which put the player inside the low end of the sloping roof stair. I changed the harness to query the real support height on both banks before placing the player. The same footprints and sticks then passed all 80 crossings. This last sweep used a temporary test in a private copy.

### The old wharf in service

Both ramps have a working departure board on the first handrope post. Facing uphill, the painted arrow changes to a red cross and AWAY as soon as the village physically pulls clear. The whole assembly stands over the edge of the ramp. After a live low ride I moved the frame about a metre toward the post to clear the approaching camera. Oak stringers carry each plank joint, and the post feet follow the actual ground. A red kite, gilded sun, gulls and foam fill the dark west wall beneath Tam’s stair. The free ends of its three uprights now tie into a common beam under the stair.

Below, Kitewick rests on four stone bearings with working spring bolts, an amber lamp under each brake hood and iron handwheels facing inward. The bolts withdraw together before lift and reset on return. I watched the same fittings through a staged passenger ride to the Heights and back. At 1.65 seconds into unfurling the pins were already 0.395 m down, with the blind still facing KITEWICK. In flight and at the distant berth, the boards read AWAY. On landing the bolts and signs returned to their original positions. Neither the new shore works nor the painted stair adds any support colliders.

| After | Desktop calls | Desktop triangles | Portrait calls | Portrait triangles |
|---|---|---|---|---|
| West stair | 161 / 451 / 13 | 1,406,831 / 2,055,286 / 26 | 109 / 314 / 13 | 1,210,769 / 1,586,774 / 26 |
| Cradle | 131 / 175 / 12 | 1,357,546 / 1,372,272 / 24 | 109 / 115 / 12 | 1,210,853 / 1,004,663 / 24 |
| Hinges | 130 / 351 / 13 | 1,388,849 / 2,017,910 / 26 | 96 / 248 / 12 | 1,126,768 / 1,416,043 / 24 |

These are frozen comparison poses on the same base as the earlier table, with all the home-berth changes applied. The three counts in each cell include the whole world, in shadow, scene and post order. At the west stair, +13,584 shadow triangles and +15,064 scene triangles in either layout, with three extra scene calls for the two moving boards and one shared set of bolts. Smaller stamped heads and simplified handropes saved about 4,300 triangles per pass from the first version. Camera-facing and shadow culling can change the totals, as in the portrait cradle view. The wharf is still over the original mobile scene budget.

On b338f26, I started again from Begin at 30 Hz, once on desktop and once with portrait touch. Moving straight on past Oda showed her talk prompt and took the low current. Both layouts displayed “Let go to land by the ram” at (−167.82, 253.36, 13.90). Releasing forward there parked the rider at (−158.64, 251.63, 13.66), at rest with 120/120 health and the fan prompt. Portrait framed the ram, and desktop also showed Tam’s mural. A closer lamp post obscured the first letter on the board from that stopped desktop view. With forward held, both runs passed the new mural on the way beneath the town.

The 23 selected controller cases passed, including the first ride, the two-stage departure, pilot and passenger paths, Brisa and Corwin, Oda’s opening and the Echo return. The departure regression checks both blind angles, the lead time on the spring bolts and their reset alongside the player’s moving-deck contacts.

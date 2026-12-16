# Flight and travel handoff

## Playable comparisons

- **Orchard Run.** Easy Catch slows sooner and catches uneven surfaces more eagerly. Deep Carve builds longer turns and carries more momentum. Classic remains in Studio for comparison. Start from the same lip, hold forward across the first span, then brake over Tam’s roof. Look down early to take the underpass. The net and its return gust recover an early drop.
- **Launch.** Passenger leaves with the crew. Pilot waits for the rider to take the bridle from the east lip. Hold forward to enter the lift and release once caught. Bank left early to steer the low route. Handoff raises the ship, pauses to let the rider lead, and resumes with crew help if the rider stays aboard. The market floor, roof collisions, shop prompts and jump momentum move with the ship throughout.
- **Millstone.** Holding forward and releasing after the current catches gives the freight branch. An early right bank enters the post branch. Trace mode fits the curve to the ride. Existing passengers finish the road they took before a replacement. A completed road can be saved and replayed.

## Travel checks

- The real Player and Rapier tests cover both Gull berths, jumps out and back, the departing gale, the Great Updraft onto Mossback, the Belfry and Gale Road landings, the Tides home wake, the crew voyage berths and the opening wind road with its first passenger. A 180-pose sweep checks Kitewick’s flight paths against Mossback’s hull.
- Gale last selects port. Ember or Echo last selects starboard. The return road begins inside the Crown’s arena rim. Kitewick’s recovery skiff departs the fixed wharf when the town is stationed aloft. Corwin and Brisa’s separate missed-Gull recovery is owned by the campaign.
- Three crew outings use separate berths at Fisher’s Cove, Highmeadow and the Shrine of Echoes. Interrupted crossings settle at a safe berth. Cruise, shop carry and the outward and return approaches have independent tests.

## Comparison and test gaps

- **0A.** The launch and route recordings in `/tmp/skyreach-v2/flight-*` are V2 comparisons. For the V1 baseline use the original `ad83760` capture set. This pass did not complete the unaided five-minute baseline or the build, first-frame and per-pass budget readings.
- **0B.** `tools/v2/take.mjs` drove browser input and read game state for measurement. The portrait and landscape touch runs verified Pilot and the Millstone freight branch from Studio fixtures, with keyboard runs for braking, carving and the post branch. A cold-start touch playthrough, menu release checks and physical phone checks remain. The fixture runs cover the isolated courses.
- **0C.** The Belfry and Gale Road approaches now land the real Player in the built-world tests. Neither needed an altered destination. The later campaign simulation exposed a separate Cinder Gull departure gap and an unreachable Crown return mouth, both replaced by authored, physically reachable winds. The last logged campaign run passed every named travel leg, with Oda’s closing prompt still under campaign work. The clean browser journey and original bot comparison remain.

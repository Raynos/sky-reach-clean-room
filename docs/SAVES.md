# Saves

How Sky Reach saves, why a save can never leave the hero inside the
world, and how she gets out if the world ever traps her anyway.

## What is saved

Autosave and Save now write the RPG and world records together.

| Key                    | Version          | Holds                         |
|------------------------|------------------|-------------------------------|
| `skyreach.save.v2`     | 3                | Quest progress, equipment, inventory, flags, buybacks and rewards awaiting pickup |
| `skyreach.director.v2` | 3                | World stamp, discovery and gallery records, checked shrine ID, committed roads and Kitewick voyage |
| `skyreach.save.transaction` | 3          | The paired write while it is in progress |

- `skyreach.save.v2` (src/game/rpg/save.ts): `{ v, savedAt, xp, marks,
  hp, slots, equipped, quests, flags, unlocks, bounties, collectibles,
  shrines, lastShrine, uncollected, sales, nextSale }`. Active quest steps
  use a stable step ID. Partial credit and used interactables are saved by
  objective identity.
- `skyreach.director.v2` (src/game/director/index.ts): `{ v, world,
  savedAt, discovered, cleared, at, journey }`. `at` is the ID of the attuned
  wind shrine nearest to where she saved, with elevation differences counted
  twice to favor a shrine she can return from by board.
- The Kitewick Bell shrine travels with the flying market. It can be
  attuned at the foot of the belfry and becomes the return point on
  arrival at the Heights and beside the Gull. The fixed wharf keeps
  its original shrine. Loading restores the voyage and refreshes moving
  collision surfaces before the ground check. The bell faces the boarding
  side chosen by the shrine order. No saved coordinates are needed.
- The player always loads on foot at a shrine ID resolved in the built
  world. Committed road shapes save their control points. The road builder
  validates the road and lane against the authored course before restoring
  the path. If Brisa was still crossing, she sets off again on the saved
  route. After her first arrival, Continue in the lookout chapter puts her
  beside Pim and preserves the earned reward. An unfinished line starts
  again at the pennant.
- Preferences are separate and survive everything: `skyreach.input.v1`
  (camera), `skyreach.audio` (sound).

All nine rooms share one origin and localStorage. Sky Reach uses keys
under `skyreach.`. The two main key names stay stable so cached builds
can read their version guards. Once the journal has been written,
Continue can recover both new records even if the browser stopped
between writes. Preview and media modes switch save reads, writes
and legacy cleanup to session memory at boot.

## The world stamp

`Physics.stamp()` (src/core/worldStamp.ts) hashes every static Rapier
collider: shape, size, place, mesh data. The hero's capsule and the
moving decks (Mossback, the Cinder Gull, the ferries) are left out.
Game takes it once in its constructor, right after the last static
collider is placed and before the rpg (which reads its save) exists,
and hands it to the director, which writes it into every save.

On load, a save from another world (`world` differs) keeps all its
progress but not its `at`: she wakes at her last shrine.

The rule:

- **Change the world and the stamp changes by itself.** Nobody bumps
  it. A test proves it is the same for the same build and changes
  when a static collider is added or moved.
- **Change the save schema: bump `SAVE_VERSION`** (or the director's
  version), and migrate the old version in `deserialize` and
  `parseDirectorSave`. The V2 reader maps progress by the old objective's
  meaning. An unrecognised or corrupt version starts fresh.
- **A newer version is left alone** (`newerSave`, src/game/rpg/save.ts,
  either key): not loaded, not removed by a load, Reset or New game,
  never written over (`save()` returns false, "Save now" says so), and
  Continue does not offer it. Every build of every room shares one
  origin: an older build cached in a tab must never eat a newer save.

## Continuing the campaign

- Earlier players receive the opening board once if they still need it.
  Earned equipment, completed quests, attunements, consumed turn-ins and
  reserve windglass survive migration. The installed heart satisfies the
  old hand-in. Pending loot is claimed when the pair is loaded.
- Kitewick resumes at an authored berth for the saved campaign chapter.
  A completed journey begins at home. Midair trips recover at a stable
  end of their committed leg. Crew outing choices, completed shore jobs
  and previous round trips persist. Local replies and the current courier
  clock expire on Continue. Pending work can issue a fresh call. Mute,
  record times and paid medals persist.
- The Crown catches an ordinary fall during a live fight on a checked rim
  and keeps HP and lock damage. Death and reload rebuild the last completed
  phase, with each already-broken collar preserved. Older aggregate lock
  counts fill collars in release order. When the Crown is won the game
  writes both records immediately, before the return flight and Oda’s ride.
- An interrupted ferry defence resumes as a recoverable lost shipment.
  The account of saved, lost or repaired cargo controls Ilse’s work and
  the merchant stock. One shipment can pay out once. The working-day
  cloth transfer resumes from its last bearer when Kitewick is moored.
- Rootvault gallery exits and the return lift stay unlocked after their
  recorded milestones. An interrupted worker escort resumes from the
  gallery entrance with the shutter already turned. The return cage
  waits at the heart after Continue, and the rider wakes on secure ground.
- Continuing after ringing the Belfry bell settles its pending answer
  once. The 120 marks and the open Great Updraft persist on later loads.

### Release migration fixtures

[The V2 save pairs](../tests/fixtures/v2-continue.json) were written by
the historical `Director.save()` from `6453af1a360d15409636ba1642fbd2b4bdc03c15`
on its built world. A fixture driver advanced earlier chapters and used
their ordinary quest events for the recorded states. It filled the pack
and left three slivers uncollected for the overflow case, then removed
compatible ranged gear for the Crown cases. The future-version probe
uses the same payloads with version `4`.

| Fixture | Expected Continue result |
|---|---|
| `credited_road_ram` | One of the old four ram kills satisfies the new check. The board arrives and the crossing is next. |
| `before_tam` | Tam’s introduction still waits in the square. The opening board is ready to use. |
| `partial_windglass` | Two slivers stay in the pack. Tam’s hand-in still offers a patch and needs five. |
| `full_bag_pending_glass` | All forty stacks survive. Three pending slivers and pending marks are paid once. Tam takes exactly five slivers after the patch is chosen. |
| `moving_shrine` | The Warden wakes on Mossback’s live shrine and can claim Tides from Suli. Kitewick remains moored. |
| `tides_ember_lit` | Ember stays lit and credit for Gale and Echo still waits. Kitewick is at the Heights berth. |
| `gull_main_deck` | Kitewick is alongside the Gull and the cleared rigging stays cleared. The earned Galeheart Board remains equipped. |
| `crown_before_locks` | The arena starts from Harrow’s opening. With zero broken collars V2 recorded no lasting phase transition. |
| `crown_one_lock`, `crown_two_locks` | Zephra is active with the first one or two collars broken. Corwin’s practice kit is available. |
| `crown_freed` | Zephra stays free and the final phase begins. |
| `crown_won_before_oda` | The Crown is cleared and pending rewards are claimed once. Kitewick waits alongside the Gull for the homeward leg. |
| `home_complete` | The Crown stays cleared, Kitewick is home and the Warden wakes at Westgate. Crew voyages are available. |
| `future_pair` | A future version in either key hides Continue. Save and Reset leave both records untouched. |

[The migration test](../tests/game/saveMigration.test.ts) uses the game’s
world builder and journey adapter. It checks the chosen berth and open
ground at arrival, continues during Brisa’s first crossing and checks that
another Continue preserves the finished trip and its single payout.
[The controller test](../tests/game/questTravel.test.ts) continues a native
save at the start of Tam’s chapter, travels the main route and makes
Brisa’s postgame delivery before checking that the finished trip survives
another Continue.

## Every place she is put is checked

`Director.shrinePoint` is the one door for a load, a respawn and a
fast travel:

- Only ids of this world's wind shrines count (a `windshrine_<id>` to
  attune). Unknown ids are dropped from `shrines`; an unknown
  `lastShrine` becomes Westgate.
- `Director.load` first puts every site on a mover where its mover is
  (`sites.update()`): Old Mossback's shrine, read at its build place,
  was no open ground, and she woke at Westgate.
- The waking spot must be open ground (`Physics.spotProblem`, the one
  check): finite, inside the bounds, above the cloud sea, walkable
  ground under her feet within 1.2 m, her body in nothing solid
  (a capsule lifted 0.2 m, and `insideMesh` at the chest), and her feet
  in nothing: the feet ball (0.2 m, 0.25 m over the feet, 5 cm inside
  her capsule all round, so an overlap is a real one) clear, and the
  feet no more than 0.3 m under the land (`underLand`: the point 0.3 m
  over them inside a closed mesh).
- Islands are hollow trimeshes: Rapier sees only their skin, so a point
  inside one reads as open to every overlap test. `insideMesh`
  (src/core/unstuck-shared.ts, the same file in every room) counts ray
  crossings, per mesh, five ways out to 200 m. There is no heightfield
  here (a capsule never hits one in Rapier 0.21: probe with balls).
  The land test uses the island colliders themselves, so it is exact.
- Not open: the nearest open ground within 10 m that she can reach from
  the spot (`Physics.findOpenGround` with `reaches`: lines at the knees
  and the chest, leaving out only what she stands in; a spot within
  0.9 m needs none), else Westgate.
- `save()` writes a checked attuned shrine ID. The distance calculation
  counts changes in elevation twice, so a save near Ember prefers Heights Dock
  over a shrine far below it along the valley.

**Every teleport goes through open ground.** `Player.teleport` (a load,
a respawn, a fast travel, a revive, an unstuck), the end of a gust's
arc, and stepping off a craft call `settle()`: a spot in a solid
(buried, the feet in one, under the land) moves to the nearest open
ground she can reach. Never put her by setting `pos`;
`placeUnchecked` is for tests that need her inside a solid.

**Every designed spot is open ground at the exact height she is put
there.** tests/world/saves.test.ts checks each shrine's waking spot and
the start at their own y; tests/world/neverStuck.test.ts stands her on
each and walks off, drives every gust vent and Old Mossback's ride
(the blowhole to Heights Dock, his lap past Kite Camp) to its end, and
tests/world/mossback.test.ts sweeps every walkable spot of his back
round his whole lap. `buildWorld` sets each shrine's waking spot on
what is built there (the Storm Crown's plaza stood 0.16 m over its
land). Add every new respawn, travel or exit spot to them.

**Tests build the browser's world**: tests/world/harness.ts builds
through src/game/buildWorld.ts, Game's own build, and adds nothing.
A step the game misses, a test misses too.

## The pre-fix saves

Builds before 2026-12-08 wrote `skyreach.save.v1` and
`skyreach.director.v1`. `purgeLegacySaves` removes them in Game's
constructor, before anything reads a save, so every player starts
clean once. The title's Continue reads `hasDirectorSave`, after the
purge, so it is never stale.

## Unstuck

The watch (src/player/unstuck.ts and the no-progress watch, run by
`Player.update`) puts her back on open ground when she is:

| Held                                     | Freed after    | To   |
|------------------------------------------|----------------|------|
| buried: shins and chest, a mesh, 0.3 m   | 0.5 s          | near |
| under the land                           |                |      |
| feet in a solid, chest clear, still      | 0.5 s          | near |
| either, carried there (a deck, the wind) | 1 s            | near |
| wedged in a crease, off the ground       | 0.6 s          | near |
| no progress: a trap (below)              | 1.5 s pushed   | step |
| out of bounds                            | at once        | safe |
| NaN                                      | at once        | home |

near: the nearest open ground she can reach (20 m at most), else (wedged)
the open ground she stood on last, else the last safe spot, else her
shrine, else (a bare test rig with no shrine) she stays: never the
origin. step: the same, at least 1 m away. safe: the last safe spot,
else her shrine. home: her shrine.

**Carried.** A deck carried her into rock and nothing freed her: Old
Mossback rested 26 s by the Great Updraft with 2.7% of his back in
Kite Camp's rock (0.13 m moved in 32 s). Now buried or sunk counts on a
deck and in the wind too, and frees her after 1 s. And Mossback rises
16 m past Kite Camp (zoneMovers.ts `swimPath`): no walkable spot of his
back meets static rock anywhere round his lap. A gust's arc is not
watched (it owns her); its end goes through open ground. A hop or a
step off a deck takes on its speed; down on the same deck again, she
gives it back (kept, the quest walk ran off his tail at twice his speed
and fell to the cloud sea).

**No progress** (`NoProgressWatch`, src/core/unstuck-shared.ts) looks
at no geometry: pushed (or jumping) and within 0.2 m of where it began
for 1.5 s. A wall stops her too, so that alone moves nobody. A trap is
told from a wall by what a wall allows: a push is dead when 0.25 s of
it moves her under 5 cm, a jump is dead when she rises under 5 cm. Dead
pushes 135 degrees or more apart (one way, then back), a dead jump, her
feet in a solid, or solid within 0.5 m all round (boxed) mean a trap. A
player pushing into a wall, a fence or a corner for any time has dead
pushes within 90 degrees and is never moved.

**The last safe spot** is open ground she stood on (off any deck) and
then walked 0.5 m off, kept 4 times a second; a trap no test sees is
never left, so never kept. Every teleport clears it. Never kept while
she is in a solid or going nowhere (`suspect`).

Falling through the ground ends in the cloud sea, whose catch already
wakes her at her shrine. There is no water to sink in.

**The Unstuck button** (Settings, Journey) steps her to the nearest
open ground she can reach, at least a step away. Press it again within
8 s, or with nothing near, and she wakes at her shrine.

## The audit (2026-12-08)

- No shipped pin ever saved a position, and the save schema did not
  change from the first pin (c0eef8f) to the last (4306939).
- The static world changed once, between 260f644 and 2b9ea44: eight
  trunk colliders went and seven came elsewhere (stamp 4b431e40... to
  09bab1aa...). All 9,407 walkable points of the first pin's world
  (a 5 m grid) are still open ground today.
- The real hole: load trusted any site id, and seven sites (three
  beacon islands, Kitewick square, the merchant balloon, the
  windriver hint, the Rootvault heart) stand inside solid things.
  There was no unstuck for buried, wedged, out-of-bounds or NaN, and
  no button.

## The second review (2026-12-08)

An adversarial review of the first fix found: Mossback carried her into
Kite Camp's rock with the watch off; the boot read his shrine before
it moved; a load deleted newer saves. The fixes above hold each with a
test: tests/player/neverStuck.test.ts (the reviewer's carry probe, the
no-progress watch, the feet, rescues, every exit) and
tests/world/neverStuck.test.ts (the boot order, the Mossback ride, the
travel exits).

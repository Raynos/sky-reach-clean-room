# Saves

How Sky Reach saves, why a save can never leave the hero inside the
world, and how she gets out if the world ever traps her anyway.

## What is saved

Two localStorage keys, written together (autosave, "Save now"):

| Key                    | Version          | Holds                         |
|------------------------|------------------|-------------------------------|
| `skyreach.save.v2`     | `SAVE_VERSION` 2 | progress: xp, pack, quests    |
| `skyreach.director.v2` | 2                | world stamp, zones, `at`      |

- `skyreach.save.v2` (src/game/rpg/save.ts): `{ v, savedAt, xp, marks,
  hp, slots, equipped, quests, flags, unlocks, bounties, collectibles,
  shrines, lastShrine, uncollected }`.
- `skyreach.director.v2` (src/game/director/index.ts): `{ v, world,
  savedAt, discovered, cleared, at }`. `at` is the id of the attuned
  wind shrine nearest to where she saved.
- No coordinates are ever saved. Where she stands is a shrine id,
  resolved in the world that is built on load. No mount, board, craft
  or mode is saved: she always loads on foot.
- Preferences are separate and survive everything: `skyreach.input.v1`
  (camera), `skyreach.audio` (sound).

All nine rooms are served from one origin and share one localStorage.
Every key here starts with `skyreach.`; never touch another room's.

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
  version), and migrate the old version in `deserialize` /
  `parseDirectorSave`, or let it drop. A save of another version is
  removed from storage and the game starts fresh. It is never
  half-loaded.

## Every place she is put is checked

`Director.shrinePoint` is the one door for a load, a respawn and a
fast travel:

- Only ids of this world's wind shrines count (a `windshrine_<id>` to
  attune). Unknown ids are dropped from `shrines`; an unknown
  `lastShrine` becomes Westgate.
- The waking spot must be open ground (`Physics.spotProblem`): finite,
  inside the bounds, above the cloud sea, walkable ground under her
  feet within 1.2 m, and her body in nothing solid. Islands are hollow
  trimeshes, so "in something solid" also counts ray crossings up and
  down through her chest.
- Not open: the nearest open ground within 10 m
  (`Physics.findOpenGround`), else Westgate.
- `save()` never names a shrine whose spot is not open ground.

## The pre-fix saves

Builds before 2026-12-08 wrote `skyreach.save.v1` and
`skyreach.director.v1`. `purgeLegacySaves` removes them in Game's
constructor, before anything reads a save, so every player starts
clean once. The title's Continue reads `hasDirectorSave`, after the
purge, so it is never stale.

## Unstuck

The watch (src/player/unstuck.ts, run by `Player.update`) puts her
back on open ground when she is:

- **buried**: shins and chest in solid world, or inside a closed mesh,
  for 0.5 s. Goes to the nearest open ground.
- **wedged**: in a crease or V-notch, off the ground (or pushing on
  ground too steep to stand on) and not moving for 0.6 s, outside any
  wind. Goes to the nearest open ground.
- **out of bounds**: |x|, |z| past 330 m or above 560 m. Goes to her
  last safe spot, else her shrine.
- **NaN**: a position or velocity that is not finite. Goes to her
  shrine.

Falling through the ground ends in the cloud sea, whose catch already
wakes her at her shrine. There is no water to sink in. On a moving
deck or in a gust she is never "stuck". The last safe spot is
recorded only on open ground, never on a deck.

**The Unstuck button** (Settings, Journey) steps her to the nearest
open ground, at least a step away. Press it again within 8 s, or with
nothing near, and she wakes at her shrine.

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

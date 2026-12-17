# Sky Reach clean room: where V1 stands and what is next

Written 2026-11-30 at the end of the V1 build. Delete or rewrite freely.

## Where V1 stands

- Playable on a phone-sized screen (402x874) from a new game to the
  victory screen: all ten main quests, final boss Captain Vane Harrow.
- That was shown by a bot using real inputs, not by a person, and not
  cleanly: it died about ten times, was handed tonics through the dev
  handle five times, and one save was repaired by hand.
- 47 test files, 395 tests, type check clean.
- Never run on a real iPhone. "Looks and feels AAA the whole way" is
  not signed off.

## Next, in order

1. **Real iPhone 17 Pro, Safari, portrait and landscape.** Measure
   frame rate and heat, and judge thumb-aim by hand. The busiest view
   seen in the browser was about 1.9 million triangles and 420 draw
   calls (the Goatfell meadows in a new game); expect that to need a
   budget. Nothing else on this list matters if this fails.
2. **A clean playthrough with no help.** New game to victory with no
   dev grants and no save repair. Where the bot died or needed tonics
   is where balance is off (early Zephyrlings, the Gale Heights, the
   Storm Crown). After the last movement change the "gather windglass"
   step was not seen to finish (0/5 after two minutes); check it first.
3. **Feel.**
   - Climbing a slope is about half of flat speed.
   - The camera sometimes sits inside the Cinder Gull's rope nets.
   - The Gull's rigging gangways are covered by tests but were never
     walked in the browser.
   - Can she walk off an island's brink by accident? Never settled.
4. **World and marker.**
   - No built way home from the Storm Crown (you glide down).
   - The Gale Road passes through the island `meadow_rise`.
   - The kite-raid happening does not hold its ground like the others.
5. **HUD.** In landscape the tracker's "held" line wraps and leaves one
   word alone on a row, and reads faintly over bright sky.
6. **A playable link.** GitHub Pages now redirects to
   showcase.wildshard.io and the deploy workflow is disabled, so these
   builds are on `main` only. Decide where V1 should be hosted.

## Tools left for whoever picks this up

- `tools/playtest/`: the bot that plays the game with real inputs
  (`bot.js`), its runner (`play.sh`, usage in its header), helpers to
  place the hero (`gtp.js`, `gull.js`, `climb.js`), a screenshot
  montage script, and three saves (start of the last quest, the Gale
  Heights, after victory). They are scratch quality: the bot has rules
  bolted on quest by quest.
- `pnpm dev` no longer pins a port: it takes a free one and prints it.
  Pass that address to `play.sh` as `URL`.

## Housekeeping

- Three finished agent worktrees sit under `.claude/worktrees/`. All
  their work is on `main`; they can be removed with
  `git worktree remove`.

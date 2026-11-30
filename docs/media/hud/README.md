# The HUD

The HUD in its contexts and every panel, in portrait, landscape and desktop (src/hud/hud.ts, src/hud/menus.ts, src/hud/title.ts). One DOM, three layouts, chosen from the input scheme and the window (Hud.relayout).

Re-shoot: `node tools/media/shoot.mjs hud/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [Exploring on foot](#exploring-on-foot)
- [On the hoverboard, in a wind river](#on-the-hoverboard-in-a-wind-river)
- [Falling: the dive](#falling-the-dive)
- [The crossbow drawn, first person](#the-crossbow-drawn-first-person)
- [In a fight](#in-a-fight)
- [A boss fight](#a-boss-fight)
- [A conversation](#a-conversation)
- [Trading with the fan-maker](#trading-with-the-fan-maker)
- [The bounty board](#the-bounty-board)
- [The bag](#the-bag)
- [The character sheet](#the-character-sheet)
- [The quest journal](#the-quest-journal)
- [The map](#the-map)
- [Settings](#settings)
- [The title card](#the-title-card)
- [Arriving somewhere new](#arriving-somewhere-new)
- [A quest completed](#a-quest-completed)
- [Caught by the clouds](#caught-by-the-clouds)
- [The ending](#the-ending)

## Exploring on foot

![Exploring on foot, portrait 402x874](explore-p.jpg) ![Exploring on foot, landscape 874x402](explore-l.jpg)

![Exploring on foot, desktop 1440x900](explore-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The everyday HUD on foot in Kitewick: level badge, health and stamina bars, the quest tracker ("The Keel Chime": fly to Anchorhold, glow bridge needs your board), the round minimap, menu buttons and the marks counter; on touch a move stick and the action buttons (fan, gust, dodge, jump, swap, board, tonic); on desktop an action bar along the bottom.
- **Where:** Kitewick square, main quest at "The Keel Chime" (level 5).
- **Why:** One DOM, three layouts (Hud.relayout in src/hud/hud.ts): portrait and landscape for touch, 'desk' for keyboard and mouse.

## On the hoverboard, in a wind river

![On the hoverboard, in a wind river, portrait 402x874](board-p.jpg) ![On the hoverboard, in a wind river, landscape 874x402](board-l.jpg)

![On the hoverboard, in a wind river, desktop 1440x900](board-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero on the hoverboard riding the Kite Run wind river, the board button lit, the dash button showing its wind charge.
- **Where:** The Kite Run, from Kitewick Sky Dock toward the Windfall (kite_run in src/world/zoneRoad.ts).
- **Why:** Flying is the zone's core verb (ZONE-DESCRIPTION.md, Movement): the HUD swaps its buttons for the board's (Hud.update, mode 'board').

## Falling: the dive

![Falling: the dive, portrait 402x874](dive-p.jpg) ![Falling: the dive, landscape 874x402](dive-l.jpg)

![Falling: the dive, desktop 1440x900](dive-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Falling: the dive, speed lines and blur round the screen edge, the islands below rushing up, the board button turned to its catch icon.
- **Where:** Dropped from (-40, 330, -170) over the road isles.
- **Why:** "Falling is the danger" (ZONE-DESCRIPTION.md): in a dive you can catch the board before the clouds (Player 'dive' mode in src/player/player.ts).

## The crossbow drawn, first person

![The crossbow drawn, first person, portrait 402x874](crossbow-aim-p.jpg) ![The crossbow drawn, first person, landscape 874x402](crossbow-aim-l.jpg)

![The crossbow drawn, first person, desktop 1440x900](crossbow-aim-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The crossbow drawn: the view goes first person, the Bellows Crossbow fills the bottom of the frame with its round sight and a centre reticle, the aim and fire buttons in place of the fan.
- **Where:** Goatfell Meadows, two Cragrams out of frame.
- **Why:** Ranged weapons play first person (Player.rangedClass and the view model in src/player/player.ts; makeCrossbow in src/entities/weapons.ts).

## In a fight

![In a fight, portrait 402x874](combat-p.jpg) ![In a fight, landscape 874x402](combat-l.jpg)

![In a fight, desktop 1440x900](combat-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A fight: the hero mid-swing with the fan, three Cragrams round her with name plates and levels (one a gold-named Goldhorn Cragram, a rare), damage numbers floating up.
- **Where:** Goatfell Meadows (-166, 265, -80).
- **Why:** Enemy plates, damage numbers and the rare's gold name (src/hud/hud.ts; goat and goat_rare in src/game/data/enemies.ts).

## A boss fight

![A boss fight, portrait 402x874](boss-p.jpg) ![A boss fight, landscape 874x402](boss-l.jpg)

![A boss fight, desktop 1440x900](boss-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A boss fight: the Keelwarden, a mossy stone golem with crystal spikes and a glowing core, faces the hero on the rune floor; the boss bar with its name and poise sits under the hero's bars, the tracker reads "Defeat the Keelwarden".
- **Where:** Heart of the Keel (30, 136, 46), main quest at "The Keel Chime", Defeat the Keelwarden.
- **Why:** Bosses get their own bar (Hud.updateBoss in src/hud/hud.ts follows director.boss, src/game/director/index.ts); the Keelwarden is boss_keelwarden in src/game/data/enemies.ts.

## A conversation

![A conversation, portrait 402x874](dialogue-p.jpg) ![A conversation, landscape 874x402](dialogue-l.jpg)

![A conversation, desktop 1440x900](dialogue-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A conversation: Reeve Maren Tole of Kitewick in the square, her line in the dialogue box at the bottom ("Warden! Sit, sit. Well, stand, then."), the action buttons hidden.
- **Where:** Kitewick square, talking to Maren at (-107, 253, 23).
- **Why:** NPC dialogue (src/game/rpg/dialog.ts; Maren in src/game/data/npcs.ts).

## Trading with the fan-maker

![Trading with the fan-maker, portrait 402x874](shop-p.jpg) ![Trading with the fan-maker, landscape 874x402](shop-l.jpg)

![Trading with the fan-maker, desktop 1440x900](shop-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Ilse's shop, Fennick Fans: Buy and Sell tabs, the stock with prices and levels, a locked item still to come at level 7; in landscape and desktop a detail pane compares the Paperbark Fan with the Galewing Fan equipped.
- **Where:** Kitewick, the fan-maker's stall (shop 'ilse' in src/game/data/shops.ts).
- **Why:** Shops are one of the panels of src/hud/menus.ts (menus.open('shop')).

## The bounty board

![The bounty board, portrait 402x874](bounty-board-p.jpg) ![The bounty board, landscape 874x402](bounty-board-l.jpg)

![The bounty board, desktop 1440x900](bounty-board-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The bounty board: Wick's line at the top and parchment cards for hunts and culls (Goldhorn Cragram, Zephyrlings, Crimson Kite), each with quarry, place, reward in marks and xp, and a Take the bounty button.
- **Where:** Kitewick bounty hall (-89, 254, 35).
- **Why:** Bounties (BOUNTIES in src/game/data/quests.ts, src/game/rpg/bounties.ts) on the 'bounty' panel of src/hud/menus.ts.

## The bag

![The bag, portrait 402x874](bag-p.jpg) ![The bag, landscape 874x402](bag-l.jpg)

![The bag, desktop 1440x900](bag-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The bag: the equipped melee, ranged, board and charm slots, the pack grid with filter chips, and in landscape and desktop a detail pane for the Minor Tonic with Use and Set quick-slot.
- **Where:** Opened in Kitewick square, level 5.
- **Why:** The 'bag' panel of src/hud/menus.ts, items from src/game/data/items.ts.

## The character sheet

![The character sheet, portrait 402x874](char-p.jpg) ![The character sheet, landscape 874x402](char-l.jpg)

![The character sheet, desktop 1440x900](char-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The character sheet: the Reachwarden's level ring and xp, health, the equipped gear, then offense and defense stats (melee and ranged power, crit, knockback, attack speed, max health, defense); desktop adds the journey stats.
- **Where:** Opened in Kitewick square, level 5.
- **Why:** The 'char' panel of src/hud/menus.ts.

## The quest journal

![The quest journal, portrait 402x874](quests-p.jpg) ![The quest journal, landscape 874x402](quests-l.jpg)

![The quest journal, desktop 1440x900](quests-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The quest journal: the main quest "The Keel Chime", offered side quests with their levels and givers, completed quests ticked; landscape and desktop add the selected quest's steps and rewards.
- **Where:** Opened in Kitewick square, main quest at "The Keel Chime".
- **Why:** The 'quests' panel of src/hud/menus.ts, quests from src/game/data/quests.ts.

## The map

![The map, portrait 402x874](map-p.jpg) ![The map, landscape 874x402](map-l.jpg)

![The map, desktop 1440x900](map-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The map of the Reach: a parchment map with layer filters (All, Underglow, Road, Heights), the discovered Kitewick and Westgate, wind-shrine and quest markers, an altitude legend; landscape and desktop add the tracked quest and the wind-shrine list.
- **Where:** Opened in Kitewick square.
- **Why:** The 'map' panel of src/hud/menus.ts; altitude bands as in ZONE-DESCRIPTION.md (Underglow, road isles, Gale Heights, Storm Crown).

## Settings

![Settings, portrait 402x874](settings-p.jpg) ![Settings, landscape 874x402](settings-l.jpg)

![Settings, desktop 1440x900](settings-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Settings: graphics quality (Low, Medium, High), camera sensitivities, invert and motion aiming, sound volumes; landscape and desktop add Journey (save, reset) and the controls list for touch, keyboard or gamepad.
- **Where:** Opened in Kitewick square; quality shows Medium because the stills run at mid quality.
- **Why:** The 'settings' panel of src/hud/menus.ts.

## The title card

![The title card, portrait 402x874](title-p.jpg) ![The title card, landscape 874x402](title-l.jpg)

![The title card, desktop 1440x900](title-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The title card: "A tale of the Reach", the Sky Reach name in gold, the tag line "The wind has been stolen. Ride out and bring it home.", Begin your journey, the zone turning slowly behind.
- **Where:** The page with no ?fresh or ?continue.
- **Why:** The game's front door (showTitle in src/hud/title.ts, src/main.ts).

## Arriving somewhere new

![Arriving somewhere new](discovery.jpg)

- **What:** Arriving somewhere new: the "Discovered: The Road Isles" banner names The Windfall across the top, while the hero glides down toward it.
- **Where:** Over the Windfall (22, 270, -72), called with hud.place as the game does on a first visit.
- **Why:** Place banners name each island the first time you reach it (Hud.place in src/hud/hud.ts; PLACE_NAMES in src/world/names.ts).

## A quest completed

![A quest completed](quest-complete.jpg)

- **What:** A quest completed: the "Quest complete: The Wind Is a Road" banner across the top of the frame in Kitewick square.
- **Where:** Kitewick square; the banner is the one hud.announce shows when a quest ends.
- **Why:** Quest ends get the big banner (Hud.announce in src/hud/hud.ts).

## Caught by the clouds

![Caught by the clouds](respawn.jpg)

- **What:** Caught by the clouds: the veil over the frame with "The clouds caught you" and the line under it, the hero set back on her last safe island, the marks counter a little lower.
- **Where:** After a fall into the cloud sea under the road isles.
- **Why:** "A long, long fall under every edge" ends here: the clouds catch you and the wind carries you back (beginRespawn in src/game/director/index.ts).

## The ending

![The ending, portrait 402x874](victory-p.jpg) ![The ending, landscape 874x402](victory-l.jpg)

![The ending, desktop 1440x900](victory-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The ending: Victory, "The winds return", the closing lines, the stat grid (level reached, quests completed, places discovered, wind chimes, marks) and Keep exploring.
- **Where:** On the Storm Crown, the last main quest completed.
- **Why:** The game's end screen (showEnding and endingStats in src/hud/title.ts).

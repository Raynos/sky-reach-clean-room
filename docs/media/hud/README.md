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

<a href="explore-p.jpg"><img src="explore-p.jpg" height="180" alt="Exploring on foot, portrait 402x874"></a> <a href="explore-l.jpg"><img src="explore-l.jpg" height="180" alt="Exploring on foot, landscape 874x402"></a> <a href="explore-d.jpg"><img src="explore-d.jpg" height="180" alt="Exploring on foot, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The everyday HUD on foot in Kitewick: level badge, health and stamina bars, the quest tracker ("The Keel Chime": fly to Anchorhold, glow bridge needs your board), the round minimap, menu buttons and the marks counter; on touch a move stick and the action buttons (fan, gust, dodge, jump, swap, board, tonic); on desktop an action bar along the bottom.
- **Where:** Kitewick square, main quest at "The Keel Chime" (level 5).
- **Why:** One DOM, three layouts (Hud.relayout in src/hud/hud.ts): portrait and landscape for touch, 'desk' for keyboard and mouse.

## On the hoverboard, in a wind river

<a href="board-p.jpg"><img src="board-p.jpg" height="180" alt="On the hoverboard, in a wind river, portrait 402x874"></a> <a href="board-l.jpg"><img src="board-l.jpg" height="180" alt="On the hoverboard, in a wind river, landscape 874x402"></a> <a href="board-d.jpg"><img src="board-d.jpg" height="180" alt="On the hoverboard, in a wind river, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero on the hoverboard riding the Kite Run wind river, the board button lit, the dash button showing its wind charge.
- **Where:** The Kite Run, from Kitewick Sky Dock toward the Windfall (kite_run in src/world/zoneRoad.ts).
- **Why:** Flying is the zone's core verb (ZONE-DESCRIPTION.md, Movement): the HUD swaps its buttons for the board's (Hud.update, mode 'board').

## Falling: the dive

<a href="dive-p.jpg"><img src="dive-p.jpg" height="180" alt="Falling: the dive, portrait 402x874"></a> <a href="dive-l.jpg"><img src="dive-l.jpg" height="180" alt="Falling: the dive, landscape 874x402"></a> <a href="dive-d.jpg"><img src="dive-d.jpg" height="180" alt="Falling: the dive, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Falling: the dive, speed lines and blur round the screen edge, the islands below rushing up, the board button turned to its catch icon.
- **Where:** Dropped from (-40, 330, -170) over the road isles.
- **Why:** "Falling is the danger" (ZONE-DESCRIPTION.md): in a dive you can catch the board before the clouds (Player 'dive' mode in src/player/player.ts).

## The crossbow drawn, first person

<a href="crossbow-aim-p.jpg"><img src="crossbow-aim-p.jpg" height="180" alt="The crossbow drawn, first person, portrait 402x874"></a> <a href="crossbow-aim-l.jpg"><img src="crossbow-aim-l.jpg" height="180" alt="The crossbow drawn, first person, landscape 874x402"></a> <a href="crossbow-aim-d.jpg"><img src="crossbow-aim-d.jpg" height="180" alt="The crossbow drawn, first person, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The crossbow drawn: the view goes first person, the Bellows Crossbow fills the bottom of the frame with its round sight and a centre reticle, the aim and fire buttons in place of the fan.
- **Where:** Goatfell Meadows, two Cragrams out of frame.
- **Why:** Ranged weapons play first person (Player.rangedClass and the view model in src/player/player.ts; makeCrossbow in src/entities/weapons.ts).

## In a fight

<a href="combat-p.jpg"><img src="combat-p.jpg" height="180" alt="In a fight, portrait 402x874"></a> <a href="combat-l.jpg"><img src="combat-l.jpg" height="180" alt="In a fight, landscape 874x402"></a> <a href="combat-d.jpg"><img src="combat-d.jpg" height="180" alt="In a fight, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A fight: the hero mid-swing with the fan, three Cragrams round her with name plates and levels (one a gold-named Goldhorn Cragram, a rare), damage numbers floating up.
- **Where:** Goatfell Meadows (-166, 265, -80).
- **Why:** Enemy plates, damage numbers and the rare's gold name (src/hud/hud.ts; goat and goat_rare in src/game/data/enemies.ts).

## A boss fight

<a href="boss-p.jpg"><img src="boss-p.jpg" height="180" alt="A boss fight, portrait 402x874"></a> <a href="boss-l.jpg"><img src="boss-l.jpg" height="180" alt="A boss fight, landscape 874x402"></a> <a href="boss-d.jpg"><img src="boss-d.jpg" height="180" alt="A boss fight, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A boss fight: the Keelwarden, a mossy stone golem with crystal spikes and a glowing core, faces the hero on the rune floor; the boss bar with its name and poise sits under the hero's bars, the tracker reads "Defeat the Keelwarden".
- **Where:** Heart of the Keel (30, 136, 46), main quest at "The Keel Chime", Defeat the Keelwarden.
- **Why:** Bosses get their own bar (Hud.updateBoss in src/hud/hud.ts follows director.boss, src/game/director/index.ts); the Keelwarden is boss_keelwarden in src/game/data/enemies.ts.

## A conversation

<a href="dialogue-p.jpg"><img src="dialogue-p.jpg" height="180" alt="A conversation, portrait 402x874"></a> <a href="dialogue-l.jpg"><img src="dialogue-l.jpg" height="180" alt="A conversation, landscape 874x402"></a> <a href="dialogue-d.jpg"><img src="dialogue-d.jpg" height="180" alt="A conversation, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A conversation: Reeve Maren Tole of Kitewick in the square, her line in the dialogue box at the bottom ("Warden! Sit, sit. Well, stand, then."), the action buttons hidden.
- **Where:** Kitewick square, talking to Maren at (-107, 253, 23).
- **Why:** NPC dialogue (src/game/rpg/dialog.ts; Maren in src/game/data/npcs.ts).

## Trading with the fan-maker

<a href="shop-p.jpg"><img src="shop-p.jpg" height="180" alt="Trading with the fan-maker, portrait 402x874"></a> <a href="shop-l.jpg"><img src="shop-l.jpg" height="180" alt="Trading with the fan-maker, landscape 874x402"></a> <a href="shop-d.jpg"><img src="shop-d.jpg" height="180" alt="Trading with the fan-maker, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Ilse's shop, Fennick Fans: Buy and Sell tabs, the stock with prices and levels, a locked item still to come at level 7; in landscape and desktop a detail pane compares the Paperbark Fan with the Galewing Fan equipped.
- **Where:** Kitewick, the fan-maker's stall (shop 'ilse' in src/game/data/shops.ts).
- **Why:** Shops are one of the panels of src/hud/menus.ts (menus.open('shop')).

## The bounty board

<a href="bounty-board-p.jpg"><img src="bounty-board-p.jpg" height="180" alt="The bounty board, portrait 402x874"></a> <a href="bounty-board-l.jpg"><img src="bounty-board-l.jpg" height="180" alt="The bounty board, landscape 874x402"></a> <a href="bounty-board-d.jpg"><img src="bounty-board-d.jpg" height="180" alt="The bounty board, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The bounty board: Wick's line at the top and parchment cards for hunts and culls (Goldhorn Cragram, Zephyrlings, Crimson Kite), each with quarry, place, reward in marks and xp, and a Take the bounty button.
- **Where:** Kitewick bounty hall (-89, 254, 35).
- **Why:** Bounties (BOUNTIES in src/game/data/quests.ts, src/game/rpg/bounties.ts) on the 'bounty' panel of src/hud/menus.ts.

## The bag

<a href="bag-p.jpg"><img src="bag-p.jpg" height="180" alt="The bag, portrait 402x874"></a> <a href="bag-l.jpg"><img src="bag-l.jpg" height="180" alt="The bag, landscape 874x402"></a> <a href="bag-d.jpg"><img src="bag-d.jpg" height="180" alt="The bag, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The bag: the equipped melee, ranged, board and charm slots, the pack grid with filter chips, and in landscape and desktop a detail pane for the Minor Tonic with Use and Set quick-slot.
- **Where:** Opened in Kitewick square, level 5.
- **Why:** The 'bag' panel of src/hud/menus.ts, items from src/game/data/items.ts.

## The character sheet

<a href="char-p.jpg"><img src="char-p.jpg" height="180" alt="The character sheet, portrait 402x874"></a> <a href="char-l.jpg"><img src="char-l.jpg" height="180" alt="The character sheet, landscape 874x402"></a> <a href="char-d.jpg"><img src="char-d.jpg" height="180" alt="The character sheet, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The character sheet: the Reachwarden's level ring and xp, health, the equipped gear, then offense and defense stats (melee and ranged power, crit, knockback, attack speed, max health, defense); desktop adds the journey stats.
- **Where:** Opened in Kitewick square, level 5.
- **Why:** The 'char' panel of src/hud/menus.ts.

## The quest journal

<a href="quests-p.jpg"><img src="quests-p.jpg" height="180" alt="The quest journal, portrait 402x874"></a> <a href="quests-l.jpg"><img src="quests-l.jpg" height="180" alt="The quest journal, landscape 874x402"></a> <a href="quests-d.jpg"><img src="quests-d.jpg" height="180" alt="The quest journal, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The quest journal: the main quest "The Keel Chime", offered side quests with their levels and givers, completed quests ticked; landscape and desktop add the selected quest's steps and rewards.
- **Where:** Opened in Kitewick square, main quest at "The Keel Chime".
- **Why:** The 'quests' panel of src/hud/menus.ts, quests from src/game/data/quests.ts.

## The map

<a href="map-p.jpg"><img src="map-p.jpg" height="180" alt="The map, portrait 402x874"></a> <a href="map-l.jpg"><img src="map-l.jpg" height="180" alt="The map, landscape 874x402"></a> <a href="map-d.jpg"><img src="map-d.jpg" height="180" alt="The map, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The map of the Reach: a parchment map with layer filters (All, Underglow, Road, Heights), the discovered Kitewick and Westgate, wind-shrine and quest markers, an altitude legend; landscape and desktop add the tracked quest and the wind-shrine list.
- **Where:** Opened in Kitewick square.
- **Why:** The 'map' panel of src/hud/menus.ts; altitude bands as in ZONE-DESCRIPTION.md (Underglow, road isles, Gale Heights, Storm Crown).

## Settings

<a href="settings-p.jpg"><img src="settings-p.jpg" height="180" alt="Settings, portrait 402x874"></a> <a href="settings-l.jpg"><img src="settings-l.jpg" height="180" alt="Settings, landscape 874x402"></a> <a href="settings-d.jpg"><img src="settings-d.jpg" height="180" alt="Settings, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Settings: graphics quality (Low, Medium, High), camera sensitivities, invert and motion aiming, sound volumes; landscape and desktop add Journey (save, reset) and the controls list for touch, keyboard or gamepad.
- **Where:** Opened in Kitewick square; quality shows Medium because the stills run at mid quality.
- **Why:** The 'settings' panel of src/hud/menus.ts.

## The title card

<a href="title-p.jpg"><img src="title-p.jpg" height="180" alt="The title card, portrait 402x874"></a> <a href="title-l.jpg"><img src="title-l.jpg" height="180" alt="The title card, landscape 874x402"></a> <a href="title-d.jpg"><img src="title-d.jpg" height="180" alt="The title card, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The title card: "A tale of the Reach", the Sky Reach name in gold, the tag line "The wind has been stolen. Ride out and bring it home.", Begin your journey, the zone turning slowly behind.
- **Where:** The page with no ?fresh or ?continue.
- **Why:** The game's front door (showTitle in src/hud/title.ts, src/main.ts).

## Arriving somewhere new

<a href="discovery-p.jpg"><img src="discovery-p.jpg" height="180" alt="Arriving somewhere new, portrait 402x874"></a> <a href="discovery-l.jpg"><img src="discovery-l.jpg" height="180" alt="Arriving somewhere new, landscape 874x402"></a> <a href="discovery-d.jpg"><img src="discovery-d.jpg" height="180" alt="Arriving somewhere new, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Arriving somewhere new: the "Discovered: The Road Isles" banner names The Windfall across the top, while the hero glides down toward it.
- **Where:** Over the Windfall (22, 270, -72), called with hud.place as the game does on a first visit.
- **Why:** Place banners name each island the first time you reach it (Hud.place in src/hud/hud.ts; PLACE_NAMES in src/world/names.ts).

## A quest completed

<a href="quest-complete-p.jpg"><img src="quest-complete-p.jpg" height="180" alt="A quest completed, portrait 402x874"></a> <a href="quest-complete-l.jpg"><img src="quest-complete-l.jpg" height="180" alt="A quest completed, landscape 874x402"></a> <a href="quest-complete-d.jpg"><img src="quest-complete-d.jpg" height="180" alt="A quest completed, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A quest completed: the "Quest complete: The Wind Is a Road" banner across the top of the frame in Kitewick square.
- **Where:** Kitewick square; the banner is the one hud.announce shows when a quest ends.
- **Why:** Quest ends get the big banner (Hud.announce in src/hud/hud.ts).

## Caught by the clouds

<a href="respawn-p.jpg"><img src="respawn-p.jpg" height="180" alt="Caught by the clouds, portrait 402x874"></a> <a href="respawn-l.jpg"><img src="respawn-l.jpg" height="180" alt="Caught by the clouds, landscape 874x402"></a> <a href="respawn-d.jpg"><img src="respawn-d.jpg" height="180" alt="Caught by the clouds, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Caught by the clouds: the veil over the frame with "The clouds caught you" and the line under it, the hero set back on her last safe island, the marks counter a little lower.
- **Where:** After a fall into the cloud sea under the road isles.
- **Why:** "A long, long fall under every edge" ends here: the clouds catch you and the wind carries you back (beginRespawn in src/game/director/index.ts).

## The ending

<a href="victory-p.jpg"><img src="victory-p.jpg" height="180" alt="The ending, portrait 402x874"></a> <a href="victory-l.jpg"><img src="victory-l.jpg" height="180" alt="The ending, landscape 874x402"></a> <a href="victory-d.jpg"><img src="victory-d.jpg" height="180" alt="The ending, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The ending: Victory, "The winds return", the closing lines, the stat grid (level reached, quests completed, places discovered, wind chimes, marks) and Keep exploring.
- **Where:** On the Storm Crown, the last main quest completed.
- **Why:** The game's end screen (showEnding and endingStats in src/hud/title.ts).

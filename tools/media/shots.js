// The still shot list for docs/media (see shoot.mjs and readme.mjs). Staged
// through adapter.js; the conventions (axes, yaws, camera holds) are written
// at its top. Captions: what is in the frame, where it is, and why.

/** staging helpers shared by shots.js and clips.js */
const MS = {
  /** yaw facing from (x, z) toward (tx, tz) (body and camera alike) */
  ang(x, z, tx, tz) { return Math.atan2(tx - x, tz - z); },
  /** the hero at (x, z) looking toward (tx, tz), the game's camera behind, no enemies; o.from: search for ground below this y */
  async vista(M, A, x, z, tx, tz, o = {}) {
    if (!o.keepFoes) A.clear();
    const yaw = MS.ang(x, z, tx, tz);
    A.place(x, z, yaw, o.y ?? null, o.from ?? 498);
    M.cam({ yaw: yaw + (o.turn ?? 0), pitch: o.pitch ?? -0.1, dist: o.dist ?? 0, fov: o.fov });
    await M.secs(o.secs ?? 1.5);
    A.hideClutter();
  },
  /** a fixed lens from pos to at (absolute world points), the hero at o.hero [x, z] (ground below o.from) */
  async lens(M, A, pos, at, o = {}) {
    if (!o.keepFoes) A.clear();
    if (o.hero) A.place(o.hero[0], o.hero[1], o.face ?? MS.ang(o.hero[0], o.hero[1], at[0], at[2]), null, o.from ?? 498);
    M.cam({ pos, at, fov: o.fov });
    await M.secs(o.secs ?? 1.5);
    A.hideClutter();
  },
};

/** zone captions: [what, where, why] */
const ZC = {
  "westgate-road-out": ["The hero on the West Road at Westgate Rest, the stone gate arch with its blue banners ahead, a wind-shrine crystal glowing on the left and the road running on under the arch toward the edge.", "Westgate Rest (-227, 250, 0), the west edge island; the hero at (-224, 2) facing west.", "One of the four edge islands with a road running off the cube to the rest of the world (ZONE-DESCRIPTION.md, Shape); a new game starts here (Zone.start in src/world/zone.ts, mq01 in src/game/data/quests.ts)."],
  "westgate-to-kitewick": ["The first view of a new game at level 1: the road east out of Westgate between lamp posts, Kitewick's roofs on the next islands, and islands hanging over islands into the golden haze; the tracker reads \"A Step Into Sky: Speak with Marshal Oda\".", "Westgate Rest, the hero at (-236, 1) looking east toward Kitewick.", "The first frame has to sell the zone: islands of every size filling the whole view, empty sky never the most of it (ZONE-DESCRIPTION.md, Shape and Look; README.md, \"a big wow from the very first frame\")."],
  "rope-bridge-orchard": ["A rope bridge slung between Westgate and Orchard Steps over the drop, the hero small on it, Kitewick's roofs and the stacked islands beyond.", "The first bridge east of Westgate, from (-207, 250, 2) to (-194, 251, 3).", "Rope bridges are the first way across and work on foot (way kind 'rope' in src/world/ways.ts; built by Zone.bridge in src/world/zone.ts)."],
  "orchard-steps": ["Orchard Steps: a small orchard isle with pink blossom trees, the hero on its path, rope-bridge posts and the next island close behind.", "Orchard Steps (-188, 251, 3), between Westgate and Kitewick.", "Two little stepping-stone isles that break the walk from the gate to the village (HAND islands orchard1 and orchard2 in src/world/layout.ts)."],
  "kitewick-square": ["Kitewick square: a market stall under a striped teal awning with fruit on its counter, red and yellow bunting, cottages and the bounty hall behind.", "Kitewick square (-110, 253, 20); the hero at (-118, 8).", "The village isle of the brief, with its sky dock, fan-maker and board-wright (ZONE-DESCRIPTION.md, In the zone; the square in src/world/zone.ts)."],
  "kitewick": ["Kitewick from the sky: the biggest road isle, its pastel cottages, paths and the square spread over a green hump, lanes of wind running past, the Road Isles stacked behind.", "Kitewick (-110, 252, 20), radius 52 m; the lens out in the sky south-west of it.", "\"One that carries a town\" (ZONE-DESCRIPTION.md, Shape): the hub where the main quest returns between legs (src/world/layout.ts, the kitewick island and its pads)."],
  "board-wright": ["Tam the board-wright's open workshop: a timber shelter with lamps and a workbench, Kitewick's west end around it.", "The board-wright (-141, 253, 12) at Kitewick's west end; the hero at (-132, 6).", "Where the hoverboard comes from: \"A Board of Your Own\" (mq02 in src/game/data/quests.ts); a board-wright is named in ZONE-DESCRIPTION.md, In the zone."],
  "fan-maker": ["Ilse's fan shop: a pink house with a purple roof, Ilse at its door, coloured fan stock on the counter in the foreground.", "The fan-maker (-93, 254, 2), north-east of the square; the hero at (-100, 12).", "The fan is the hero's melee weapon and the source of the gust skill (\"A proper fan\" in mq04; fans in src/game/data/items.ts)."],
  "bounty-hall": ["The bounty hall: a red timber house with a notice board, a lamp post, a lone tree and pennants.", "The bounty hall (-89, 254, 35), south-east of the square; the hero at (-96, 24).", "The bounty board posts culls, hunts and elites (BOUNTIES in src/game/data/quests.ts; the board in src/game/rpg/bounties.ts)."],
  "sky-dock": ["Kitewick Sky Dock: the plank road out to the dock's posts, Corwin the dockmaster on it, and Bartleby's striped hot-air balloon tethered over the dock against the low sun.", "Kitewick Sky Dock (-59, 253, 20) at the village's east end; the hero at (-72, 22) looking east.", "The sky dock of the brief; the ferry to Eastgate leaves from here and the merchant balloon trades over it (src/world/zoneExtras.ts)."],
  "goatfell": ["Goatfell Meadows from the sky: a high, rolling meadow isle with orchard clumps and paths, a wind lane sweeping across it, Kitewick and the road isles beyond.", "Goatfell Meadows (-152, 265, -74), north-west of Kitewick, reached by the gust vent.", "The first hunting ground: Cragrams and the windglass for the board (mq02 in src/game/data/quests.ts; ambient spawns in src/game/data/spawns.ts)."],
  "millstone-farm": ["Millstone Farm: a windmill with turning sails, a farmhouse with lit windows and a timber fence, the hero in the yard.", "Millstone Shelf (-70, 258, -114), north of Kitewick; the hero at (-58, -102).", "Dell's farm and the side quest Bells of Goatfell (sq_goats); windmills turn in the wind (Zone.windmills, src/world/zone.ts)."],
  "lanternwood": ["Lanternwood from the sky: a forest isle of dark spruce and orange autumn trees, lamp posts glowing among them, more islands stacked above.", "Lanternwood (-76, 245, 128), south of Kitewick across the glow bridge.", "A forest of lamps for the side quest Lamps for Lanternwood (sq_lanterns); Whistling Meg haunts it (b_meg in src/game/data/quests.ts)."],
  "glow-bridge-lanternwood": ["The glow bridge from Kitewick to Lanternwood: a cyan ribbon of light curving over the gap between two glowing posts, the forest isle on the far side.", "From Kitewick's south rim (-93, 251, 63) to Lanternwood (-91, 246, 90).", "\"Glowing bridges carry only the board; on foot you fall straight through them\" (ZONE-DESCRIPTION.md, In the zone; way kind 'glow' with needs 'board' in src/world/ways.ts). The cyan is the one cool accent (Look)."],
  "the-windfall": ["The Windfall from the sky: a lake isle with a pond, a tall stone arch and the lookout tower on its far mound, wind ribbons over it, the Reach stacked behind.", "The Windfall (22, 270, -72), north-east of Kitewick, at the end of the Kite Run wind river.", "The first wind road leads here (kite_run in src/world/zoneRoad.ts); the kite raid of \"Teeth of the Gale-Thief\" lands on it (mq04)."],
  "windfall-lookout": ["Windfall Lookout: a stone tower with a teal pagoda roof on the Windfall's mound, the \"Talk: Pim\" prompt by the hero, a wind ribbon rising beside it and islands hanging above.", "Windfall Lookout (47, 281, -86); Pim stands at its foot.", "\"Climb to the lookout\" (mq03) and the vistas side quest Eyes on the Horizon start here; an updraft rides you up the mound (windfall_updraft in src/world/zoneRoad.ts)."],
  "anchorhold": ["Anchorhold from the sky: the ferry's red and white balloon over a wooden landing stage, the ruined isle's stones and trees, the Reach and the clouds beyond.", "Anchorhold (30, 250, 46), the middle of the zone; the lens west of it, the hero at (-30, 40).", "\"Heart of the Reach\": a ruin with a hole through its middle and the Rootvault dungeon in its keel (anchorhold in src/world/layout.ts: hole 19, depth 132; src/world/zoneDeep.ts)."],
  "rootvault-door": ["The Rootvault door: a ruined stone arch over a glowing vent in the ground, the hero standing beside it, Anchorhold's grass around.", "The Rootvault entrance (30, 250, 67) on Anchorhold.", "\"One [mini dungeon] in the keel of an island\" (ZONE-DESCRIPTION.md): the vent drops you gallery by gallery down through Anchorhold (vents anchorhold to rootvault_g1..heart in src/world/zoneDeep.ts)."],
  "harrowmere": ["Harrowmere from the sky: a broad green meadow isle with scattered trees and shadows, smaller islands drifting behind.", "Harrowmere (128, 256, 56), east of Anchorhold across a rope bridge.", "Road-level isles are \"calm\" (ZONE-DESCRIPTION.md, Shape); the layout fills the cube's footprint with named isles so every corner is somewhere (HAND in src/world/layout.ts)."],
  "thornlea": ["Thornlea from the sky: a forest isle of spruce and orange trees on a thick rock keel, islands above and below it.", "Thornlea (96, 244, 152), the south-east road isles.", "\"Filled with islands, each with its own look\" (ZONE-DESCRIPTION.md): biome 'forest' (src/world/island.ts)."],
  "sunnock": ["Sunnock from the sky: an orchard isle of pink blossom trees on a round green top, a column of cloud behind.", "Sunnock (-152, 246, 152), the south-west corner, across a rope bridge from Lanternwood.", "Biome 'orchard' (src/world/island.ts); the far isles keep the whole footprint in use (ZONE-DESCRIPTION.md, \"Use the whole cube, every corner of it\")."],
  "hollin-rise": ["Hollin Rise from the sky: a hilly forest isle with orange and green trees, more islands floating above it.", "Hollin Rise (-140, 256, -172), the north-west road isles.", "Biome 'forest' with hill 5 (src/world/layout.ts); one of the far road isles reached by glide or a filler chain of rocks."],
  "brackenfold": ["Brackenfold from the sky: a green meadow isle with tree clumps on a pale rock keel, a smaller isle under its rim.", "Brackenfold (104, 259, -170), the north-east road isles.", "Biome 'meadow' (src/world/layout.ts); islands under islands, \"the gaps narrow and deep\" (ZONE-DESCRIPTION.md, Shape)."],
  "gulls-rest": ["Gull's Rest from the sky: a grassy ruin isle with standing stones, a smaller isle hanging above it, cloud all around.", "Gull's Rest (176, 250, 134), the south-east corner.", "Biome 'ruin' (src/world/island.ts); a corner of the cube at road level."],
  "eastwatch": ["Eastwatch from the sky: a terraced crag isle of yellow grass and lone trees, set against a wall of cloud.", "Eastwatch (184, 262, -112), the east edge.", "Biome 'crag' with terraces (src/world/layout.ts), the rockier look the zone uses more of as it climbs."],
  "eastgate": ["Eastgate: a ruin isle with a stone arch at its east rim where the East Road leaves, a picnic bench and shrine post on the grass, the cloud sea beyond.", "Eastgate (224, 250, 0), the east edge island; the lens north-west of it.", "One of the four edge islands with a road off the cube (ZONE-DESCRIPTION.md, Shape); the Kitewick ferry ends here (ferry:kitewick-eastgate in src/world/zoneExtras.ts)."],
  "northgate": ["Northgate: the stone gate arch with blue banners at the north edge, a spruce and a round tree beside the road.", "Northgate (0, 250, -224); the hero at (0, -212) facing north.", "The north road out (ZONE-DESCRIPTION.md, Shape: four edge islands, each with a road off the edge)."],
  "southgate": ["Southgate from the sky: an orchard isle with a signpost and the gate's two banner pillars at its rim, pink and green trees, the road isles stacked behind.", "Southgate (0, 250, 224), the south edge.", "The south road out (ZONE-DESCRIPTION.md, Shape)."],
  "rootvault-first-gallery": ["Inside the Rootvault: the first gallery's pale hexagon-tiled floor ringed with cyan runes, root columns slanting up into the keel, a lantern glowing on the left.", "The first gallery (30, 224, 46), 26 m under Anchorhold's surface.", "The keel dungeon is a stack of galleries joined by gust vents (rootvault_g1..g3 in src/world/zoneDeep.ts); galleries wake their guards when the quest wants them (GALLERIES in src/game/data/spawns.ts)."],
  "rootvault-heart": ["Heart of the Keel: a round rune-ringed floor under the island's root tip, open to the sky on one side with islands hanging in the gap, the boss's dais in the middle.", "Heart of the Keel (30, 136, 46), the bottom of the Rootvault.", "The Keelwarden's arena and the Chime of Depths (mq05 in src/game/data/quests.ts; boss rootvault_heart in src/game/data/spawns.ts); the Keel Current wind river leaves it for the Underglow."],
  "fishers-cove": ["Fisher's Cove from the sky: a mushroom-shaded isle with Nan's blue-roofed hut and a shrine, the fisher's lift updraft rising beside it, dark keels of the road isles overhead.", "Fisher's Cove (-118, 122, 66), in the Underglow 130 m below Kitewick.", "The first Underglow isle: the cloud-fisher Nan's home (mq06), with an updraft straight back up to Kitewick (fisher_lift in src/world/zoneDeep.ts)."],
  "sunken-belfry": ["The Sunken Belfry from the sky: ruined belfry pillars on a grassy isle among giant mushrooms, a shrine crystal and a wind lane running past.", "The Sunken Belfry (106, 96, 106), the deepest Underglow isle.", "Gloomwings roost here and ringing its bell wakes the Great Updraft (mq06 in src/game/data/quests.ts)."],
  "smugglers-hollow": ["Smugglers' Hollow from the sky: a grassy pirate isle with a crate stack and a shrine, banks of cloud close below.", "Smugglers' Hollow (150, 150, -84), in the Underglow east.", "Red Jory's hideout for the side quest A Quiet Word in the Hollow (sq_fence); biome 'pirate' (src/world/island.ts)."],
  "mushroom-terraces": ["The Mushroom Terraces from the sky: stepped terraces crowded with giant red and cream mushrooms, a wind river arcing above.", "The Mushroom Terraces (-62, 162, -104), the Underglow north-west.", "Terraced biome 'mushroom' (src/world/layout.ts: terrace 0.8); Rootlings burst from its ground (c_rootlings in src/game/data/quests.ts)."],
  "rootfall": ["Rootfall from the sky: a low mushroom isle with orange caps and long shadows, the cloud sea close beneath.", "Rootfall (-30, 84, 150), one of the lowest isles.", "Low in the cube the light is warmer and the cloud sea fills the frame: \"calm around road level, wilder the higher you climb\" works downward too (ZONE-DESCRIPTION.md, Shape)."],
  "lowmere": ["Lowmere from the sky: a low Underglow isle with yellow mushroom trees, the keels of the road isles hanging in the haze above.", "Lowmere (20, 60, -150), just over the cloud sea.", "Islands under islands, from the cloud sea to the top (ZONE-DESCRIPTION.md, Shape)."],
  "driftwood-shoal": ["Driftwood Shoal from the sky: a low isle with mushroom trees and long shadows, the cloud sea rolling below.", "Driftwood Shoal (-170, 70, -60), the Underglow west.", "Biome 'underglow' (src/world/island.ts); the low tier fills y 40..212 (fill('low', ...) in src/world/layout.ts)."],
  "great-updraft": ["The Great Updraft: a column of pale wind rising past the rock keels of the islands above the Sunken Belfry.", "Over the Sunken Belfry at (106, 98..372, 106), once its bell is rung (main quest at \"Riding Old Mossback\").", "\"Updrafts throw you high\" (ZONE-DESCRIPTION.md): the longest one carries you 270 m from the Underglow to Old Mossback's path (GREAT_UPDRAFT in src/world/layout.ts). Weak: the rocks in front hide much of the column."],
  "heights-dock": ["Heights Dock: a cottage with a purple roof and bunting, a shrine crystal glowing on the left, the hero on the grass.", "Heights Dock (185, 356, 110), the first island of the Gale Heights.", "Where Old Mossback rests and where Brother Hesk sends you round the wind shrines (mq08; src/world/zoneHigh.ts)."],
  "shrine-of-embers": ["The Shrine of Embers from the sky: a ring of standing stones and pillars on a raised dais, red banners and blossom trees around it.", "Shrine of Embers (84, 372, -84), the Gale Heights.", "One of three wind shrines lit in \"The Gale Heights\" (mq08); the Gale Ring wind rivers carry you between them (HEIGHT_LEGS in src/world/layout.ts)."],
  "shrine-of-gales": ["The Shrine of Gales close up: the pillared ring with its lintels on a stepped base, orange trees and a wind ribbon behind.", "Shrine of Gales (-82, 396, -76), the Gale Heights; the lens north-east of it.", "The second wind shrine, and the start of the Gale Road to the Storm Crown (gale_road in src/world/zoneCrown.ts)."],
  "shrine-of-echoes": ["The Shrine of Echoes from the sky: the ring of pillars on its dais, red banners, pink trees, islands floating around.", "Shrine of Echoes (-70, 418, 96), the highest of the three.", "The third wind shrine (mq08); the Echoing Warden guards it (b_echo in src/game/data/quests.ts)."],
  "kite-camp": ["Kite Camp from the sky: a stockade of stakes round tents and red kites on a pirate isle, a wind river streaming overhead.", "Kite Camp (60, 344, 92), the Gale Heights, by glow bridge from Heights Dock.", "The kite pirates' camp (ZONE-DESCRIPTION.md, pirate sky ship; sq_suli's red silk; Gunnery Sergeant Pell, b_pell)."],
  "crows-perch": ["Crow's Perch from below the rim: a terraced crag isle, grass at its top edge in the foreground, the Gale Heights beyond. Weak: the perch itself is mostly hidden by the near slope.", "Crow's Perch (-206, 432, 196), the far south-west corner of the Heights.", "Stormcrows and Skyrender nest here (sq_crows, b_skyrender in src/game/data/quests.ts): \"wilder the higher you climb\" (ZONE-DESCRIPTION.md)."],
  "galespine": ["Galespine from the sky: a crag isle bristling with tall dark rock spires, wind ribbons curling round them.", "Galespine (206, 420, -200), the far north-east of the Heights.", "Biome 'crag' (src/world/layout.ts: hill 8, terrace 0.7); the spine_run wind river comes here from the Shrine of Embers."],
  "highmeadow": ["Highmeadow from the sky: a high meadow isle with a blue-roofed pavilion, tents and orange trees, the Gale Heights around.", "Highmeadow (-14, 322, -20), above Anchorhold.", "Biome 'heights' (src/world/layout.ts); the meadow_run and meadow_rise wind rivers pass through it."],
  "skyfold": ["Skyfold from the sky: a heights isle of yellow grass with a small hut and orange trees, smaller isles floating below.", "Skyfold (-210, 380, -196), the north-west corner of the Heights.", "\"Use the whole cube, every corner of it\" (ZONE-DESCRIPTION.md); fold_run brings you here from the Shrine of Gales."],
  "the-aerie": ["The Aerie from the sky: rock pillars capped with glowing nests on a golden heights isle, orange trees between them.", "The Aerie (208, 404, 206), the south-east corner of the Heights.", "A far isle on the aerie_run wind river (HEIGHT_LEGS in src/world/layout.ts)."],
  "storm-crown": ["The Storm Crown from the sky: a round stone arena with cyan rune rings on a cliff-walled isle, chime pylons around it, the Windheart's frame in front, light beams rising; the Cinder Gull's red sails at the right edge.", "The Storm Crown (0, 462, -10), the top of the cube; main quest at \"The Storm Crown\".", "The final boss's arena, Captain Vane Harrow (mq10; storm_crown_arena in src/world/zoneCrown.ts)."],
  "reach-from-the-crown": ["The Reach from the top of the cube: looking 200 m down past a ruined isle of the Heights to the road isles far below, wind ribbons crossing the gap.", "From the Storm Crown's west rim (-14, 476, 20), looking down to the south-west.", "The light never changes (golden hour forever), so altitude is how the zone varies: the higher, the more of the cube is below you (ZONE-DESCRIPTION.md, Shape and Look)."],
  "cloud-sea": ["Looking up from just above the cloud sea: the rock keels of the Underglow isles and loose drifting rocks overhead against a deep blue sky, wind ribbons between them.", "Near the cube's floor under Fisher's Cove, the lens at (-200, 34, -10) looking up.", "\"A long, long fall under every edge\" (ZONE-DESCRIPTION.md): this is what falling toward the clouds looks like before the clouds catch you (cloudY 12 in src/world/layout.ts)."],
  "old-mossback": ["Old Mossback: the pale, spotted flank of the sky leviathan with a whole meadow isle on his back, trees, tents and bunting on top, an island drifting above him.", "His loop round the middle of the cube (leviathanPath in src/world/layout.ts); main quest at \"Riding Old Mossback\".", "\"Something huge swims through the sky with an island on its back. Catch it on your board, land on it and ride it across the zone\" (ZONE-DESCRIPTION.md; src/world/zoneMovers.ts)."],
  "cinder-gull": ["The Cinder Gull close up: the pirate flagship's dark hull, its gangways and rails, red batwing sails above, wind ribbons around her.", "Circling the Storm Crown a little below its rim (gullPath in src/world/layout.ts), once she is revealed in \"The Gale Heights\".", "\"One [mini dungeon] that flies, a pirate sky ship you board and fight through, deck by deck, from the rigging down to the hold\" (ZONE-DESCRIPTION.md; src/world/zoneCrown.ts)."],
};

/**
 * a zone still. o.lens [pos, at]: a fixed lens (absolute), the hero at (x, z); o.orbit [island, bearing
 * (degrees: 0 puts the lens toward +z, 90 toward +x), distance (in island radii), height above its top,
 * look height]: a lens out in the sky looking back at a whole island, the hero on it (at (x, z), or
 * between its centre and the lens when x is null); else the game's camera held behind the hero at
 * (x, z) looking at (tx, tz). o.from: search for ground below this height (islands sit under
 * islands). The story stands at o.quest (default mq05: level 5, the board and the gust).
 */
const Z = (name, title, x, z, tx, tz, o = {}) => ({
  id: 'zone/' + name, title, natural: o.natural,
  async setup(M, A) {
    if (o.quest !== null) A.progress(o.quest ?? 'mq05');
    if (o.before) await o.before(M, A);
    if (o.orbit) {
      const [id, deg, k, up, look] = o.orbit;
      const I = A.isle(id), b = (deg * Math.PI) / 180;
      const pos = [I.x + Math.sin(b) * I.r * k, I.y + up, I.z + Math.cos(b) * I.r * k];
      const hx = x ?? I.x + Math.sin(b) * I.r * 0.25, hz = z ?? I.z + Math.cos(b) * I.r * 0.25;
      await MS.lens(M, A, pos, [I.x, I.y + (look ?? 0), I.z], { ...o, hero: [hx, hz], from: o.from ?? I.y + 30, face: MS.ang(hx, hz, I.x, I.z) });
    } else if (o.lens) await MS.lens(M, A, o.lens[0], o.lens[1], { ...o, hero: [x, z] });
    else await MS.vista(M, A, x, z, tx, tz, { dist: 1.5, pitch: -0.14, ...o });
    if (o.after) await o.after(M, A);
  },
  what: (ZC[name] || [])[0] || '', where: (ZC[name] || [])[1] || '', why: (ZC[name] || [])[2] || '',
});
/** an orbit lens on a whole island (see Z) */
const ZO = (name, title, id, deg, k = 2.2, up = 30, o = {}) => Z(name, title, o.x ?? null, o.z ?? null, 0, 0, { ...o, orbit: [id, deg, k, up, o.look ?? 0] });

/** [pos, at] for a lens out in the sky looking back at island `id` (see Z's o.orbit) */
const orbitLens = (A, id, deg, k, up, look = 0) => {
  const I = A.isle(id), b = (deg * Math.PI) / 180;
  return [[I.x + Math.sin(b) * I.r * k, I.y + up, I.z + Math.cos(b) * I.r * k], [I.x, I.y + look, I.z]];
};

/** golden captions: [what, where, why] */
const GC = {
  "the-whole-reach": ["The whole zone from outside its south-west corner: hundreds of islands stacked from the cloud sea to the top of the cube, road isles in the middle band, rock keels hanging under them, haze toward the sun.", "Lens at (-330, 400, 330) looking at the cube's centre (0, 240, 0).", "\"Use the whole cube, every corner of it ... islands under islands ... empty sky is never most of the view\" (ZONE-DESCRIPTION.md, Shape); the layout packs it in tiers (buildLayout in src/world/layout.ts)."],
  "westgate-road-in": ["Westgate from behind and above: the gate arch, a blue-roofed cottage, the wind-shrine crystal, and the road isles and Kitewick's roofs stretching away east under hanging rocks.", "Lens at (-262, 262, -8) over the West Road, looking east; a new game (level 1).", "The arrival: the road comes in from the rest of the world at the west edge, and the whole road level opens up ahead (ZONE-DESCRIPTION.md, Shape)."],
  "kitewick-from-the-sky": ["Kitewick from 34 m up: pastel cottages, the square's stalls, the dock and Bartleby's balloon at the back, a wind river streaming past on the left, long golden shadows.", "Lens south-west of Kitewick (-110, 252, 20), 1.5 radii out.", "The village isle of the brief, warm everywhere with the cyan wind as the one cool accent (ZONE-DESCRIPTION.md, Look)."],
  "kitewick-square": ["Kitewick square at hero height: market stalls under awnings, lamp posts, the fountain, cottages in yellow, pink and blue, the hero by a stall.", "Lens at (-98, 258, 4) looking south-west across the square.", "The hub's heart, where Reeve Maren and Ora the chime-collector stand (src/game/data/npcs.ts; the square pads in src/world/layout.ts)."],
  "glow-bridge": ["The glow bridge as a faint cyan ribbon between glowing posts from Kitewick's rim to Lanternwood's forest, wind columns falling past the forest isle's flank.", "Lens at (-114, 262, 50) looking south along the bridge.", "Glow bridges carry only the board (ZONE-DESCRIPTION.md); their cyan is the one cool accent in a warm frame (Look)."],
  "windfall-lookout": ["The Windfall's green mound with the lookout tower and its teal roof, trees and a bench along the slope, the road isles and hanging keels behind.", "Lens at (10, 292, -118) looking at the lookout (47, 281, -86).", "A landmark you can see across the road level and climb to (mq03 \"Climb to the lookout\")."],
  "anchorhold-ferry": ["Anchorhold's broad ruin isle from the west: the ferry's red-and-white balloon over the landing stage in front, the ruined arch and gardens beyond, the road isles around.", "Lens west of Anchorhold (30, 250, 46).", "The middle of the zone and a ferry stop; the Rootvault is in its keel (src/world/zoneDeep.ts, src/world/zoneExtras.ts)."],
  "rootvault-heart": ["Heart of the Keel: the rune-ringed floor of the bottom gallery, cyan circles inlaid in the stone, pale pillars and the island's great roots slanting overhead, a lantern on the right.", "Lens at (12, 142, 30) inside the Rootvault's bottom gallery, y 136.", "The dungeon is the keel of Anchorhold itself: roots and stone instead of sky (src/world/zoneDeep.ts)."],
  "fishers-cove": ["Fisher's Cove under the road isles: Nan's blue-roofed hut and shrine on a mushroom isle, the fisher's lift updraft rising on the right, keels and wind lanes overhead.", "Lens south-west of Fisher's Cove (-118, 122, 66).", "The Underglow: the shaded world under the road isles, still warm, never black (ZONE-DESCRIPTION.md, Look)."],
  "great-updraft": ["The Great Updraft rising between the rock keels of the islands above the Sunken Belfry, a blue sky showing through the gaps. Weak: the near rocks fill half the frame.", "Lens at (40, 110, 170) looking up at (106, 220, 106); main quest at \"Riding Old Mossback\".", "The longest updraft, 270 m from the Underglow to Old Mossback's path (GREAT_UPDRAFT in src/world/layout.ts)."],
  "cloud-sea": ["Looking up from just over the cloud sea: the rock undersides of the Underglow isles and swarms of loose rocks against a blue sky, wind ribbons threading through.", "Lens at (-210, 30, -20) looking up toward Fisher's Cove.", "The bottom of the cube, where every fall ends unless the board catches you (ZONE-DESCRIPTION.md, \"Falling is the danger\")."],
  "old-mossback": ["Old Mossback in flight: a vast pale-green sky whale with a meadow isle and its trees on his back, a small isle slung under his belly, islands drifting round him. A near island's grass is in the bottom-left corner.", "On his loop round the middle of the cube (leviathanPath in src/world/layout.ts); the lens rides 80 m off his flank.", "\"Something huge swims through the sky with an island on its back\" (ZONE-DESCRIPTION.md; src/world/zoneMovers.ts)."],
  "heights-dock": ["Heights Dock from the sky: a purple-roofed cottage, bunting, lamp posts and a wooden landing on a meadow isle, wind rivers curling round it and the cloud sea far below.", "Lens south-west of Heights Dock (185, 356, 110).", "The doorway to the Gale Heights, where Mossback rests (src/world/zoneHigh.ts)."],
  "shrine-of-echoes": ["The Shrine of Echoes: a ring of pale pillars on a stepped dais, red banners, pink and orange trees, wind streaming past.", "Lens south-west of the shrine (-70, 418, 96).", "Wind shrines are respawn points and fast-travel ends (the 'shrine' way kind in src/world/ways.ts; mq08)."],
  "galespine": ["Galespine: a crag isle crowned with tall dark spires, wind ribbons wrapping round it, the low sun behind.", "Lens west of Galespine (206, 420, -200).", "Wilder the higher you climb (ZONE-DESCRIPTION.md): the Heights turn to crag and spire."],
  "cinder-gull": ["The Cinder Gull under sail: a long dark pirate hull with gun ports and lanterns, three masts with red batwing sails, gangways on her flanks, the sun behind her.", "Circling the Storm Crown (gullPath in src/world/layout.ts); main quest at \"The Cinder Gull\".", "The flying dungeon you board from the rigging down to the hold (ZONE-DESCRIPTION.md; src/world/zoneCrown.ts)."],
  "storm-crown": ["The Storm Crown: the round arena with its cyan rune rings, chime pylons with glowing tops, the Windheart's golden frame in front, beams of light rising, the Cinder Gull's red sails behind.", "Lens south-west of the Storm Crown (0, 462, -10); main quest at \"The Storm Crown\".", "The epic final boss fight happens here, against Captain Vane Harrow and the chained wind Zephra (mq10; src/game/combat/bosses.ts)."],
  "down-from-the-crown": ["From the top of the cube: a ruined isle of the Heights below, and the road isles far below it in a band, wind ribbons crossing between.", "Lens at (-14, 476, 20) on the Storm Crown's rim, looking down to the south-west.", "Altitude is the zone's variety: the same golden light, but the whole Reach under you."],
};

/**
 * a golden frame: a fixed lens, HUD off, landscape. o.lens [pos, at] (absolute) or o.orbit [island,
 * bearing, distance, height, look] or o.cam(A) returning [pos, at]; the hero at o.hero [x, z] (ground
 * below o.from), or on the orbited island between its centre and the lens.
 */
const GD = (name, title, o = {}) => ({
  id: 'golden/' + name, title, views: ['l'], hud: false, natural: o.natural,
  async setup(M, A) {
    A.progress(o.quest ?? 'mq05');
    if (o.before) await o.before(M, A);
    let pos, at, hero = o.hero, from = o.from;
    if (o.orbit) {
      [pos, at] = orbitLens(A, ...o.orbit);
      const I = A.isle(o.orbit[0]), b = (o.orbit[1] * Math.PI) / 180;
      hero = hero ?? [I.x + Math.sin(b) * I.r * 0.25, I.z + Math.cos(b) * I.r * 0.25];
      from = from ?? I.y + 30;
    } else if (o.cam) [pos, at] = o.cam(A);
    else [pos, at] = o.lens;
    if (typeof pos === 'function') {
      A.clear();
      if (hero) A.place(hero[0], hero[1], 0, null, from ?? 498);
      M.cam({ pos, at, fov: o.fov ?? 50 });
      await M.secs(o.secs ?? 2);
    } else await MS.lens(M, A, pos, at, { hero, from, fov: o.fov ?? 50, secs: o.secs ?? 2, face: o.face });
    if (o.after) await o.after(M, A);
  },
  what: (GC[name] || [])[0] || '', where: (GC[name] || [])[1] || '', why: (GC[name] || [])[2] || '',
});
/** a lens on a mover (a live site): offset [dx, dy, dz] from it, looking at it plus `look` */
const onSite = (id, off, look = [0, 0, 0]) => (A) => [
  () => { const q = A.site(id); return [q.x + off[0], q.y + off[1], q.z + off[2]]; },
  () => { const q = A.site(id); return [q.x + look[0], q.y + look[1], q.z + look[2]]; },
];
/** a lens beside the Cinder Gull, `out` metres outboard of her and `side` along, `up` above her main deck */
const gullCam = (out, side, up, lookUp = 4) => (A) => {
  const f = () => { const q = A.site('gull_deck'); const dx = q.x, dz = q.z + 10, l = Math.hypot(dx, dz) || 1; return [q, dx / l, dz / l]; };
  return [() => { const [q, ux, uz] = f(); return [q.x + ux * out - uz * side, q.y + up, q.z + uz * out + ux * side]; }, () => { const [q] = f(); return [q.x, q.y + lookUp, q.z]; }];
};
/** stand the hero on the Storm Crown (the Gull circles it), then give the lens a moment */
const onCrown = async (M, A) => { const I = A.isle('storm_crown'); A.place(I.x + 10, I.z + 20, 0, null, I.y + 30); };
const onMossback = async (M, A) => { const q = A.site('mossback'); A.place(q.x, q.z, 0, null, q.y + 30); };

const MEDIA_SECTIONS = {
  golden: ['Golden frames', 'Fixed lenses, HUD off, landscape 874x402: the frames every change to the look is measured against. Only the "now" column exists: there are no painted targets and no earlier baseline. There is no clock and no weather to vary (golden hour forever), so the set spans the cube by altitude instead: road isles, the Underglow, the Gale Heights, the Storm Crown and the movers.'],
  zone: ['The zone, part by part', 'Every part of the 500 x 500 x 500 m cube, from the road isles at y 250 down to the Underglow over the cloud sea and up through the Gale Heights to the Storm Crown. Portrait, as a phone player sees it. The sky is a golden hour that never ends and there is no weather (ZONE-DESCRIPTION.md, Look), so altitude, not the clock, is what changes the light. Coordinates are game metres: x and z across, y up (src/world/layout.ts).'],
};

const MEDIA_SHOTS = [
  // ---------------------------------------------------------------- the west road in
  Z('westgate-road-out', 'Westgate Rest and the West Road', -224, 2, -262, 0),
  Z('westgate-to-kitewick', 'From Westgate toward Kitewick', -236, 1, -120, 20, { quest: 'mq01', dist: 0 }),
  Z('rope-bridge-orchard', 'The rope bridge to Orchard Steps', -201, 2, -186, 4, { lens: [[-212, 258, -10], [-192, 251, 4]] }),
  Z('orchard-steps', 'Orchard Steps', -190, 0, -187, 27),
  // ---------------------------------------------------------------- Kitewick
  Z('kitewick-square', 'Kitewick square', -118, 8, -108, 22),
  ZO('kitewick', 'Kitewick, the village isle', 'kitewick', 210, 1.6, 40, { look: -6 }),
  Z('board-wright', "Tam the board-wright's workshop", -132, 6, -141, 13),
  Z('fan-maker', "Ilse the fan-maker's shop", -100, 12, -93, 2),
  Z('bounty-hall', 'The bounty hall', -96, 24, -88, 36, { turn: 0.25 }),
  Z('sky-dock', 'Kitewick Sky Dock and the merchant balloon', -72, 22, -34, 20),
  // ---------------------------------------------------------------- the road isles
  ZO('goatfell', 'Goatfell Meadows', 'goatfell', 250, 2.2, 28),
  Z('millstone-farm', 'Millstone Farm', -58, -102, -72, -118),
  ZO('lanternwood', 'Lanternwood', 'lanternwood', 230, 2.0, 30),
  Z('glow-bridge-lanternwood', 'The glow bridge to Lanternwood', -93, 58, -91, 90, { lens: [[-110, 262, 52], [-91, 248, 78]] }),
  ZO('the-windfall', 'The Windfall and its lake', 'windfall', 240, 1.8, 34),
  Z('windfall-lookout', 'Windfall Lookout', 48, -87, -60, 0, { lens: [[14, 292, -116], [47, 283, -86]], fov: 56 }),
  ZO('anchorhold', 'Anchorhold, the ruined heart of the Reach', 'anchorhold', 250, 1.8, 30, { x: -30, z: 40 }),
  Z('rootvault-door', 'The Rootvault door', 30, 74, 30, 64, { lens: [[34, 258, 84], [30, 249, 64]], from: 262 }),
  ZO('harrowmere', 'Harrowmere', 'harrowmere', 260, 2.2, 24),
  ZO('thornlea', 'Thornlea', 'thornlea', 220, 2.2, 26),
  ZO('sunnock', 'Sunnock', 'sunnock', 200, 2.4, 24),
  ZO('hollin-rise', 'Hollin Rise', 'hollin', 320, 2.4, 26),
  ZO('brackenfold', 'Brackenfold', 'brackenfold', 280, 2.4, 26),
  ZO('gulls-rest', "Gull's Rest", 'gullsrest', 250, 2.4, 24),
  ZO('eastwatch', 'Eastwatch', 'eastwatch', 270, 2.6, 24),
  Z('eastgate', 'Eastgate and the East Road out', 215, 4, 250, 0, { lens: [[196, 262, 34], [240, 249, 0]] }),
  Z('northgate', 'Northgate', 0, -212, 0, -260),
  ZO('southgate', 'Southgate', 'southgate', 330, 2.2, 24),
  // ---------------------------------------------------------------- the Rootvault, in Anchorhold's keel
  Z('rootvault-first-gallery', 'The Rootvault: the first gallery', 26, 52, 32, 40, { from: 240 }),
  Z('rootvault-heart', 'The Rootvault: Heart of the Keel', 24, 40, 32, 48, { from: 150 }),
  // ---------------------------------------------------------------- the Underglow
  ZO('fishers-cove', "Fisher's Cove", 'fisher_cove', 250, 2.0, 26),
  ZO('sunken-belfry', 'The Sunken Belfry', 'sunken_belfry', 250, 1.9, 24),
  ZO('smugglers-hollow', "Smugglers' Hollow", 'smugglers_hollow', 260, 2.0, 24),
  ZO('mushroom-terraces', 'The Mushroom Terraces', 'mushroom_terraces', 240, 2.0, 28),
  ZO('rootfall', 'Rootfall', 'rootfall', 230, 2.2, 24),
  ZO('lowmere', 'Lowmere', 'lowmere', 260, 2.0, 24),
  ZO('driftwood-shoal', 'Driftwood Shoal', 'driftwood', 280, 2.2, 22),
  Z('great-updraft', 'The Great Updraft', 92, 112, 106, 106, { lens: [[50, 140, 160], [106, 230, 106]], from: 125, quest: 'mq07', fov: 70 }),
  // ---------------------------------------------------------------- the Gale Heights
  Z('heights-dock', 'Heights Dock', 178, 98, 187, 108, { from: 380, quest: 'mq08' }),
  ZO('shrine-of-embers', 'Shrine of Embers', 'shrine_ember', 250, 2.0, 22, { quest: 'mq08' }),
  ZO('shrine-of-gales', 'Shrine of Gales', 'shrine_gale', 30, 1.7, 14, { quest: 'mq08', look: 6 }),
  ZO('shrine-of-echoes', 'Shrine of Echoes', 'shrine_echo', 250, 2.0, 22, { quest: 'mq08' }),
  ZO('kite-camp', 'Kite Camp', 'kite_camp', 250, 2.0, 24, { quest: 'mq08' }),
  ZO('crows-perch', "Crow's Perch", 'crows_perch', 200, 2.4, 16, { quest: 'mq08' }),
  ZO('galespine', 'Galespine', 'galespine', 300, 2.4, 20, { quest: 'mq08' }),
  ZO('highmeadow', 'Highmeadow', 'highmeadow', 250, 2.0, 24, { quest: 'mq08' }),
  ZO('skyfold', 'Skyfold', 'skyfold', 60, 2.4, 22, { quest: 'mq08' }),
  ZO('the-aerie', 'The Aerie', 'aerie', 250, 2.4, 22, { quest: 'mq08' }),
  ZO('storm-crown', 'The Storm Crown', 'storm_crown', 200, 1.8, 26, { quest: 'mq10' }),
  Z('reach-from-the-crown', 'The whole Reach from the Storm Crown', 4, 26, -100, 60, { lens: [[-14, 476, 20], [-120, 290, 120]], quest: 'mq08', fov: 66 }),
  Z('cloud-sea', 'The cloud sea under the Underglow', -122, 64, 0, 0, { lens: [[-200, 34, -10], [-110, 150, 70]], from: 150, fov: 70 }),
  // ---------------------------------------------------------------- the movers
  { id: 'zone/old-mossback', title: 'Old Mossback, the wandering isle', async setup(M, A) {
    A.progress('mq07');
    A.clear();
    const s = A.site('mossback');
    A.place(s.x, s.z, 0, null, s.y + 30);
    await M.secs(0.5);
    M.cam({ pos: () => { const q = A.site('mossback'); return [q.x + 70, q.y + 2, q.z + 60]; }, at: () => { const q = A.site('mossback'); return [q.x, q.y - 10, q.z]; }, fov: 58 });
    await M.secs(1.5);
    A.hideClutter();
  }, what: ZC['old-mossback'][0], where: ZC['old-mossback'][1], why: ZC['old-mossback'][2] },
  { id: 'zone/cinder-gull', title: "The Cinder Gull, Vane Harrow's flagship", async setup(M, A) {
    A.progress('mq09');
    A.clear();
    const I = A.isle('storm_crown');
    A.place(I.x + 10, I.z + 20, 0, null, I.y + 30);
    await M.secs(0.5);
    M.cam({ pos: () => { const q = A.site('gull_deck'); const dx = q.x, dz = q.z + 10, l = Math.hypot(dx, dz) || 1; return [q.x + (dx / l) * 42 - (dz / l) * 20, q.y + 6, q.z + (dz / l) * 42 + (dx / l) * 20]; }, at: () => { const q = A.site('gull_deck'); return [q.x, q.y + 2, q.z]; }, fov: 58 });
    await M.secs(1.5);
    A.hideClutter();
  }, what: ZC['cinder-gull'][0], where: ZC['cinder-gull'][1], why: ZC['cinder-gull'][2] },
  // ================================================================ golden frames
  GD('the-whole-reach', 'The whole Reach from outside the cube', { lens: [[-330, 400, 330], [0, 240, 0]], fov: 55, hero: [-110, 20] }),
  GD('westgate-road-in', 'The West Road into the Reach', { lens: [[-262, 262, -8], [-120, 256, 20]], hero: [-236, 1], quest: 'mq01' }),
  GD('kitewick-from-the-sky', 'Kitewick from the sky', { orbit: ['kitewick', 210, 1.5, 34, -4] }),
  GD('kitewick-square', 'Kitewick square', { lens: [[-98, 258, 4], [-114, 254, 26]], hero: [-106, 12] }),
  GD('glow-bridge', 'The glow bridge to Lanternwood', { lens: [[-114, 262, 50], [-91, 248, 80]], hero: [-93, 58] }),
  GD('windfall-lookout', 'The Windfall and its lookout', { lens: [[10, 292, -118], [40, 280, -84]], hero: [46, -86] }),
  GD('anchorhold-ferry', 'Anchorhold and the ferry landing', { orbit: ['anchorhold', 250, 1.7, 28], hero: [-30, 40] }),
  GD('rootvault-heart', 'Heart of the Keel', { lens: [[12, 142, 30], [32, 137, 48]], hero: [28, 44], from: 150 }),
  GD('fishers-cove', "Fisher's Cove in the Underglow", { orbit: ['fisher_cove', 240, 2.0, 18] }),
  GD('great-updraft', 'The Great Updraft', { lens: [[40, 110, 170], [106, 220, 106]], hero: [92, 112], from: 125, quest: 'mq07', fov: 62 }),
  GD('cloud-sea', 'Under the islands, over the cloud sea', { lens: [[-210, 30, -20], [-110, 140, 70]], hero: [-122, 64], from: 150, fov: 62 }),
  GD('old-mossback', 'Old Mossback in flight', { cam: onSite('mossback', [80, 4, 70], [0, -10, 0]), quest: 'mq07', before: onMossback }),
  GD('heights-dock', 'Heights Dock', { orbit: ['heights_dock', 230, 2.2, 14, 2], quest: 'mq08' }),
  GD('shrine-of-echoes', 'The Shrine of Echoes', { orbit: ['shrine_echo', 250, 1.9, 16, 2], quest: 'mq08' }),
  GD('galespine', 'Galespine', { orbit: ['galespine', 300, 2.4, 14, 6], quest: 'mq08' }),
  GD('cinder-gull', 'The Cinder Gull under sail', { cam: gullCam(60, 30, 10), quest: 'mq09', before: onCrown }),
  GD('storm-crown', 'The Storm Crown', { orbit: ['storm_crown', 200, 1.7, 22], quest: 'mq10' }),
  GD('down-from-the-crown', 'Down from the top of the cube', { lens: [[-14, 476, 20], [-120, 300, 120]], hero: [4, 26], quest: 'mq08', fov: 56 }),
];

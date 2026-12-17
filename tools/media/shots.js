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

// Kitewick's town deck stands on timber 6 m above its stone island (y 258
// against 252): a ground search from the top of the cube lands on a roof, so
// town shots search from just above the deck.
const DECK = 262;

/** zone captions: [what, where, why] */
const ZC = {
  "westgate-road-out": ["The hero on the West Road at Westgate Rest, the stone gate arch with its blue banners ahead, a wind-shrine crystal glowing on the left and the road running on under the arch toward the edge.", "Westgate Rest (-227, 250, 0), the west edge island; the hero at (-224, 2) facing west.", "One of the four edge islands with a road running off the cube to the rest of the world (ZONE-DESCRIPTION.md, Shape). The V2 remake keeps the stone islands, rope approaches and four exits fixed (docs/V2-FULL-REMAKE-PLAN.md, The launch of Kitewick)."],
  "westgate-to-kitewick": ["The first view of a new game at level 1: the road east out of Westgate between lamp posts, Kitewick's roofs on the next islands, and islands hanging over islands into the golden haze; the tracker reads \"Help Oda with her kite or set out for the Orchard\".", "Westgate Rest, the hero at (-236, 1) looking east toward Kitewick.", "V2's first objective offers a choice at once: Oda's kite, or straight out along the road (mq01 \"A Step Into Sky\" in src/game/data/quests.ts). The first frame still has to sell the zone: islands of every size, empty sky never the most of it (ZONE-DESCRIPTION.md, Shape and Look)."],
  "odas-kite": ["Marshal Oda Kessrin under Westgate's arch, her patched red and gold kite flying high above the gate on its long line, a camp fire with a kettle in the foreground, the blue-roofed cottage and the West Road beside her; the tracker offers her kite or the Orchard.", "Westgate Rest, Oda at (-229, 251, -1); a new game, main quest at \"Oda's kite\".", "V2 opens on this kite: \"You learn to fly a paper kite. Then you use the same move to fly your hometown\" (docs/V2-FULL-REMAKE-PLAN.md, Bring the wind home; Oda in src/game/data/npcs.ts, the kite in src/world/kitewick/odaKite.ts)."],
  "rope-bridge-orchard": ["The rope bridges east of Westgate slung over the drop to the Orchard Steps, the Orchard's waterwheel and blossom trees on the next isle, Kitewick's roofs beyond.", "The first bridge east of Westgate, from (-207, 250, 2) to (-194, 251, 3).", "\"Fly to Kitewick or take the rope bridges\" (mq01, step \"Cross to Kitewick\"): rope bridges are the walking way across (way kind 'rope' in src/world/ways.ts)."],
  "orchard-steps": ["Orchard Steps: a small orchard isle with pink blossom trees, the hero on its path, rope-bridge posts and the next island close behind.", "Orchard Steps (-188, 251, 3), between Westgate and Kitewick.", "Two little stepping-stone isles that break the walk from the gate to the town; in V2 the Orchard is also where the town comes home at the end (docs/V2-FULL-REMAKE-PLAN.md, How the routes connect)."],
  "kitewick-square": ["Kitewick's market square at deck height: the plank deck, the fountain, the striped awnings of the stalls and the bell tower, townsfolk at the stalls.", "Kitewick square (-110, 258, 20) on the town's timber deck; the hero at (-106, 28) looking north.", "V2 rebuilds Kitewick as a timber town on a detachable lattice over its stone island: the awnings are one folded sail and the bell tower its mast (docs/V2-FULL-REMAKE-PLAN.md, The launch of Kitewick; src/world/kitewickJourney.ts)."],
  "kitewick": ["Kitewick from the sky: the timber town on its stone island, roofs, the market's striped awnings and the bell tower, wind lanes running past, the Road Isles stacked behind.", "Kitewick (-110, 252, 20), radius 52 m; the lens out in the sky south-west of it.", "\"One that carries a town\" (ZONE-DESCRIPTION.md, Shape): the hub the main quest returns to, and in V2 the town that later flies (src/world/layout.ts; src/world/kitewickJourney.ts)."],
  "kitewick-under-sail": ["Kitewick in flight: the whole timber town under its great red and gold kite sail, the market hanging below it on its lattice, lifted far above the road isles with Anchorhold and the wind lanes below.", "At the high berth over the Heights saddle (-128, 429, 79), main quest at \"The shrine-keeper\" (mq08); set with the town's own journey save (zone.kitewick.restore, phase 'berth'); the lens 55 m west and 55 m south of the town.", "The heart of V2: \"Kitewick is a kite. You're holding the line.\" The town casts off in mq08 \"Cast off\" and the player leads it through the Heights (docs/V2-FULL-REMAKE-PLAN.md, The launch of Kitewick; src/world/kitewickJourney.ts)."],
  "board-wright": ["Tam's workshop on the town deck: the carved TAM sign over the bench, lamps along the boardwalk, townsfolk passing, the wind ribbons of a road overhead.", "Tam's bench (-125, 258, 16) at Kitewick's west end; the hero at (-118, 22).", "Where the board is fitted in \"A Board of Your Own\" (mq02): gather the heart, pick a patch and thread Tam's first line (Tam Barrow in src/game/data/npcs.ts)."],
  "fan-maker": ["Fennick Fans: Ilse's stall with fans spread on its rack and counter, the Post and Parcels counter and a wind-shrine crystal beside it.", "The fan-maker (-97, 258, 12), north-east of the square; the hero at (-100, 17).", "The fan is the hero's melee weapon; Ilse teaches the stronger Gust in mq04 (Ilse Fennick in src/game/data/npcs.ts; shop 'ilse' in src/game/data/shops.ts)."],
  "bounty-hall": ["The bounty corner: the Bounties board with its wanted posters, the Fast Post pigeon-holes and clock, Lin's Silks and the Sailcloth stall beside it.", "Wick's bounty board (-98, 258, 28), south-east of the square; the hero at (-100, 24).", "The bounty board posts culls, hunts and elites and Wick's Twelve (BOUNTIES in src/game/data/quests.ts; src/game/rpg/bounties.ts)."],
  "sky-dock": ["The stone wharf under Kitewick's east end: Corwin the dockmaster on the path, the dock posts and stairs, a cottage on the left and Bartleby's striped balloon over the trees.", "Kitewick's old wharf (-59, 253, 20), on the stone island below the town deck; the hero at (-72, 22) looking east.", "In V2 the stone wharf stays when the town flies and becomes a second public space with mooring crews and departures (docs/V2-FULL-REMAKE-PLAN.md, Inside the same cube; Corwin in src/game/data/npcs.ts)."],
  "goatfell": ["Goatfell Meadows from the sky: a high, rolling meadow isle with orchard clumps and paths, a wind lane sweeping across it, Kitewick and the road isles beyond.", "Goatfell Meadows (-152, 265, -74), north-west of Kitewick, reached by the gust vent.", "Where the windglass for the board's heart is gathered (mq02); Cragrams graze it (src/game/data/spawns.ts)."],
  "millstone-farm": ["Millstone Farm: a windmill with turning sails, a farmhouse with lit windows and a timber fence, the hero in the yard.", "Millstone Shelf (-70, 258, -114), north of Kitewick; the hero at (-58, -102).", "\"Millstone is the first place you see the whole trick\": the optional freight and courier fork of mq03 (docs/V2-FULL-REMAKE-PLAN.md; src/world/millstoneJob.ts); Dell's side quest Bells of Goatfell."],
  "lanternwood": ["Lanternwood from the sky: a forest isle of dark spruce and orange autumn trees, lamp posts glowing among them, more islands stacked above.", "Lanternwood (-76, 245, 128), south of Kitewick across the glow bridge.", "A forest of lamps for the side quest Lamps for Lanternwood (Fenn); Whistling Meg haunts it."],
  "glow-bridge-lanternwood": ["The glow bridge from Kitewick to Lanternwood: a cyan ribbon of light curving over the gap between two glowing posts, the forest isle on the far side.", "From Kitewick's south rim (-93, 251, 63) to Lanternwood (-91, 246, 90).", "\"Glowing bridges carry only the board; on foot you fall straight through them\" (ZONE-DESCRIPTION.md; way kind 'glow' with needs 'board' in src/world/ways.ts)."],
  "the-windfall": ["The Windfall from the sky: a lake isle with a pond, a tall stone arch and the lookout tower on its far mound, wind ribbons over it, the Reach stacked behind.", "The Windfall (22, 270, -72), north-east of Kitewick, at the end of the Kite Run.", "mq03 follows a rider up here to Pim and watches the wind fail; mq04's raiders land on it (\"Raid on the Windfall\" in src/game/data/quests.ts)."],
  "windfall-lookout": ["Windfall Lookout: a stone tower with a teal pagoda roof on the Windfall's mound, a wind ribbon rising beside it and islands hanging above.", "Windfall Lookout (47, 281, -86); Pim stands at its foot.", "Pim the young lookout's post (mq03 and the vistas side quest Eyes on the Horizon); an updraft rides you up the mound (windfall_updraft in src/world/zoneRoad.ts)."],
  "anchorhold": ["Anchorhold from the sky: a ferry's red and white balloon over the wooden landing stage, the ruined isle's stones and trees, the Reach and the clouds beyond.", "Anchorhold (30, 250, 46), the middle of the zone; the lens west of it, the hero at (-30, 40).", "\"Heart of the Reach\": a ruin with a hole through its middle and the Rootvault in its keel (anchorhold in src/world/layout.ts; src/world/zoneDeep.ts)."],
  "rootvault-door": ["The Rootvault door: a ruined stone arch signed ROOTVAULT over a glowing vent in the ground, Anchorhold's grass around.", "The Rootvault entrance (30, 250, 67) on Anchorhold. Landscape and desktop stand the lens 10 m east, past a bush that fills the left of a wide frame.", "mq05 \"The Keel Chime\": find the signed arch on the Rootvault's south rim, then walk beneath ground you crossed before (vents anchorhold to rootvault_g1..heart in src/world/zoneDeep.ts)."],
  "harrowmere": ["Harrowmere from the sky: a broad green meadow isle with scattered trees and shadows, smaller islands drifting behind.", "Harrowmere (128, 256, 56), east of Anchorhold across a rope bridge.", "Road-level isles are \"calm\" (ZONE-DESCRIPTION.md, Shape); named isles fill the cube's footprint so every corner is somewhere (src/world/layout.ts)."],
  "thornlea": ["Thornlea from the sky: a forest isle of spruce and orange trees on a thick rock keel, islands above and below it.", "Thornlea (96, 244, 152), the south-east road isles.", "\"Filled with islands, each with its own look\" (ZONE-DESCRIPTION.md): biome 'forest' (src/world/island.ts)."],
  "sunnock": ["Sunnock from the sky: an orchard isle of pink blossom trees on a round green top, a column of cloud behind.", "Sunnock (-152, 246, 152), the south-west corner, across a rope bridge from Lanternwood.", "Biome 'orchard' (src/world/island.ts); the far isles keep the whole footprint in use (ZONE-DESCRIPTION.md, \"Use the whole cube, every corner of it\")."],
  "hollin-rise": ["Hollin Rise from the sky: a hilly forest isle with orange and green trees, more islands floating above it.", "Hollin Rise (-140, 256, -172), the north-west road isles.", "One of the far road isles reached by glide (src/world/layout.ts)."],
  "brackenfold": ["Brackenfold from the sky: a green meadow isle with tree clumps on a pale rock keel, a smaller isle under its rim.", "Brackenfold (104, 259, -170), the north-east road isles.", "Islands under islands, \"the gaps narrow and deep\" (ZONE-DESCRIPTION.md, Shape)."],
  "gulls-rest": ["Gull's Rest from the sky: a grassy ruin isle with standing stones, a smaller isle hanging above it, cloud all around.", "Gull's Rest (176, 250, 134), the south-east corner.", "Biome 'ruin' (src/world/island.ts); a corner of the cube at road level."],
  "eastwatch": ["Eastwatch from the sky: a terraced crag isle of yellow grass and lone trees, set against a wall of cloud.", "Eastwatch (184, 262, -112), the east edge.", "Biome 'crag' with terraces (src/world/layout.ts), the rockier look the zone uses more of as it climbs."],
  "eastgate": ["Eastgate: a ruin isle with a stone arch at its east rim where the East Road leaves, a picnic bench and shrine post on the grass, the cloud sea beyond.", "Eastgate (224, 250, 0), the east edge island; the lens north-west of it.", "One of the four edge islands with a road off the cube (ZONE-DESCRIPTION.md, Shape); home of Brisa the courier, and a ferry's far end."],
  "northgate": ["Northgate: the stone gate arch with blue banners at the north edge, a spruce and a round tree beside the road.", "Northgate (0, 250, -224); the hero at (0, -212) facing north.", "The north road out (ZONE-DESCRIPTION.md, Shape: four edge islands, each with a road off the edge)."],
  "southgate": ["Southgate from the sky: an orchard isle with a signpost and the gate's two banner pillars at its rim, pink and green trees, the road isles stacked behind.", "Southgate (0, 250, 224), the south edge.", "The south road out (ZONE-DESCRIPTION.md, Shape)."],
  "rootvault-first-gallery": ["Inside the Rootvault: the first gallery's pale tiled floor ringed with cyan runes, root columns slanting up into the keel, a lantern glowing on the left.", "The first gallery (30, 224, 46), 26 m under Anchorhold's surface.", "V2's Rootvault: divert air through three galleries to expose a door, save a trapped worker and open a lift (mq05 in docs/V2-FULL-REMAKE-PLAN.md; GALLERIES in src/game/data/spawns.ts)."],
  "rootvault-heart": ["Heart of the Keel: a round rune-ringed floor under the island's root tip, open to the sky on one side with islands hanging in the gap, the boss's dais in the middle.", "Heart of the Keel (30, 136, 46), the bottom of the Rootvault.", "The Keelwarden's arena and the Chime of Depths (mq05; boss rootvault_heart in src/game/data/spawns.ts); its lift stays as a route back up (src/game/director/rootvaultLift.ts)."],
  "fishers-cove": ["Fisher's Cove from the sky: a mushroom-shaded isle with Nan's blue-roofed hut and a shrine, the fisher's lift updraft rising beside it, dark keels of the road isles overhead.", "Fisher's Cove (-118, 122, 66), in the Underglow 130 m below Kitewick.", "Nan the cloud-fisher's home: the keel doors of the Rootvault drop you to her nets (mq05 \"Depths\" and mq06), and an updraft goes straight back up (fisher_lift in src/world/zoneDeep.ts)."],
  "sunken-belfry": ["The Sunken Belfry from the sky: ruined belfry pillars on a grassy isle among giant mushrooms, a shrine crystal and a wind lane running past.", "The Sunken Belfry (106, 96, 106), the deepest Underglow isle.", "mq06 \"Under the Islands\": draw the gloomwing flock past the swinging bells, then strike the last bell yourself to raise the Great Updraft."],
  "smugglers-hollow": ["Smugglers' Hollow from the sky: a grassy pirate isle with a crate stack and a shrine, banks of cloud close below.", "Smugglers' Hollow (150, 150, -84), in the Underglow east.", "Quill the fence's hideout and Red Jory's haunt (side quest A Quiet Word in the Hollow); biome 'pirate' (src/world/island.ts)."],
  "mushroom-terraces": ["The Mushroom Terraces from the sky: stepped terraces crowded with giant red and cream mushrooms, a wind river arcing above.", "The Mushroom Terraces (-62, 162, -104), the Underglow north-west.", "Terraced biome 'mushroom' (src/world/layout.ts); Rootlings burst from its ground (Cull: Rootlings)."],
  "rootfall": ["Rootfall from the sky: a low mushroom isle with orange caps and long shadows, the cloud sea close beneath.", "Rootfall (-30, 84, 150), one of the lowest isles.", "Low in the cube the light is warmer and the cloud sea fills the frame (ZONE-DESCRIPTION.md, Shape)."],
  "lowmere": ["Lowmere from the sky: a low Underglow isle with yellow mushroom trees, the keels of the road isles hanging in the haze above.", "Lowmere (20, 60, -150), just over the cloud sea.", "Islands under islands, from the cloud sea to the top (ZONE-DESCRIPTION.md, Shape)."],
  "driftwood-shoal": ["Driftwood Shoal from the sky: a low isle with mushroom trees and long shadows, the cloud sea rolling below.", "Driftwood Shoal (-170, 70, -60), the Underglow west.", "Biome 'underglow' (src/world/island.ts); the low tier fills y 40..212 (src/world/layout.ts)."],
  "great-updraft": ["The Great Updraft: a column of pale wind rising out of the Underglow between drifting rock keels toward Old Mossback's pale belly high above.", "Over the Sunken Belfry at (106, 98..372, 106), once its bell is rung (main quest at \"Riding Old Mossback\"); the lens south of the column.", "\"Updrafts throw you high\" (ZONE-DESCRIPTION.md): the longest carries you from the Underglow to Old Mossback's path (GREAT_UPDRAFT in src/world/layout.ts). Weak: near rocks still frame much of the column."],
  "heights-dock": ["Heights Dock: a cottage with a purple roof and bunting, signs for Old Mossback and Hesk, a shrine crystal glowing on the left, the hero on the grass.", "Heights Dock (185, 356, 110), the first island of the Gale Heights.", "Where Old Mossback climbs to with the Chime of Tides and where Hesk the shrine-keeper sends you round the wind shrines (mq08; src/world/zoneHigh.ts)."],
  "shrine-of-embers": ["The Shrine of Embers from the sky: a ring of standing stones and pillars on a raised dais, red banners and blossom trees around it.", "Shrine of Embers (84, 372, -84), the Gale Heights.", "One of three wind shrines in \"The Gale Heights\" (mq08): at Ember you defend the crew setting a tow (docs/V2-FULL-REMAKE-PLAN.md; HEIGHT_LEGS in src/world/layout.ts)."],
  "shrine-of-gales": ["The Shrine of Gales close up: the pillared ring with its lintels on a stepped base, orange trees and a wind ribbon behind.", "Shrine of Gales (-82, 396, -76), the Gale Heights; the lens north-east of it.", "The second wind shrine, where you ride crosswinds to guide the fleet; the Gale Road to the Storm Crown starts here (gale_road in src/world/zoneCrown.ts)."],
  "shrine-of-echoes": ["The Shrine of Echoes from the sky: the ring of pillars on its dais, red banners, pink trees, islands floating around.", "Shrine of Echoes (-70, 418, 96), the highest of the three.", "The third wind shrine: follow a call through cloud and pick out the false answer (mq08); the Echoing Warden guards it."],
  "kite-camp": ["Kite Camp from the sky: a stockade of stakes round tents and red kites on a pirate isle, a wind river streaming overhead.", "Kite Camp (60, 344, 92), the Gale Heights, by glow bridge from Heights Dock.", "The kite pirates' camp (Cull: Kite Camp Raiders; Gunnery Sergeant Pell)."],
  "crows-perch": ["Crow's Perch from the sky: a terraced crag isle crowned with stone arches and banners, cloud far below and small isles floating round it.", "Crow's Perch (-206, 432, 196), the far south-west corner of the Heights.", "Stormcrows and Skyrender nest here: \"wilder the higher you climb\" (ZONE-DESCRIPTION.md)."],
  "galespine": ["Galespine from the sky: a crag isle bristling with tall dark rock spires, wind ribbons curling round them.", "Galespine (206, 420, -200), the far north-east of the Heights.", "Biome 'crag' (src/world/layout.ts); a far isle off the Gale Ring."],
  "highmeadow": ["Highmeadow from the sky: a high meadow isle with a blue-roofed pavilion, tents and orange trees, the Gale Heights around.", "Highmeadow (-14, 322, -20), above Anchorhold.", "Biome 'heights' (src/world/layout.ts); Driftrays sweep its slopes."],
  "skyfold": ["Skyfold from the sky: a heights isle of yellow grass with a small hut and orange trees, smaller isles floating below.", "Skyfold (-210, 380, -196), the north-west corner of the Heights.", "\"Use the whole cube, every corner of it\" (ZONE-DESCRIPTION.md)."],
  "the-aerie": ["The Aerie from the sky: rock pillars capped with glowing nests on a golden heights isle, orange trees between them.", "The Aerie (208, 404, 206), the south-east corner of the Heights.", "A far isle on the Heights' wind rivers (HEIGHT_LEGS in src/world/layout.ts)."],
  "storm-crown": ["The Storm Crown from the sky: a round stone arena with cyan rune rings on a cliff-walled isle, chime pylons around it, the Windheart's frame in front, light beams rising.", "The Storm Crown (0, 462, -10), the top of the cube; main quest at \"The Storm Crown\".", "The final exam: tune the Windheart, face Harrow, free Zephra and turn a gale (mq10; docs/V2-FULL-REMAKE-PLAN.md, The final exam)."],
  "reach-from-the-crown": ["The Reach from the top of the cube: looking 200 m down past a ruined isle of the Heights to the road isles far below, wind ribbons crossing the gap.", "From the Storm Crown's west rim (-14, 476, 20), looking down to the south-west.", "The light never changes (golden hour forever), so altitude is how the zone varies: the higher, the more of the cube is below you (ZONE-DESCRIPTION.md, Shape and Look)."],
  "cloud-sea": ["Looking up from just above the cloud sea: the rock keels of the Underglow isles and loose drifting rocks overhead against a deep blue sky, wind ribbons between them.", "Near the cube's floor under Fisher's Cove, the lens at (-200, 34, -10) looking up.", "\"A long, long fall under every edge\" (ZONE-DESCRIPTION.md): this is what falling toward the clouds looks like before they catch you."],
  "old-mossback": ["Old Mossback: the pale, spotted flank of the sky leviathan with a whole meadow isle on his back, trees, tents and bunting on top, an island drifting above him.", "His loop round the middle of the cube (leviathanPath in src/world/layout.ts); main quest at \"Riding Old Mossback\".", "\"Something huge swims through the sky with an island on its back\" (ZONE-DESCRIPTION.md); in V2 Kitewick once travelled in his wake, and he carries the Chime of Tides to Heights Dock (mq07; src/world/zoneMovers.ts)."],
  "cinder-gull": ["The Cinder Gull close up: the pirate flagship's dark hull, its gangways and rails, red batwing sails above, wind ribbons around her.", "Circling the Storm Crown a little below its rim (gullPath in src/world/layout.ts), once she is revealed in \"The Gale Heights\".", "The dungeon that flies, boarded \"from the rigging down to the hold\" (ZONE-DESCRIPTION.md); in V2 you launch onto her from the flying market (mq09; src/world/zoneCrown.ts)."],
};

/**
 * a zone still. o.lens [pos, at]: a fixed lens (absolute), the hero at (x, z); o.orbit [island, bearing
 * (degrees: 0 puts the lens toward +z, 90 toward +x), distance (in island radii), height above its top,
 * look height]: a lens out in the sky looking back at a whole island, the hero on it (at (x, z), or
 * between its centre and the lens when x is null); else the game's camera held behind the hero at
 * (x, z) looking at (tx, tz). o.from: search for ground below this height (islands sit under
 * islands). The story stands at o.quest (default mq05: level 5, the board and the gust). Any option
 * may differ per view under o.p, o.l and o.d (M.lens), e.g. { d: { orbit: [...] } }.
 */
const Z = (name, title, x, z, tx, tz, o0 = {}) => ({
  id: 'zone/' + name, title, natural: o0.natural,
  async setup(M, A) {
    const o = M.lens(o0);
    if (o.quest !== null) A.progress(o.quest ?? 'mq05', o.step ?? 0);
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

/** Kitewick aloft (A.town) with the hero on its square, then a lens `off` [dx, dy, dz] from the town looking at it plus `look` */
const townAloft = (phase, off, look = [0, 0, 0], side = 'starboard') => async (M, A) => {
  const k = A.town(phase, side);
  await M.frames(2);
  const s = A.site('kitewick_square');
  A.place(s.x, s.z, 0, s.y + 0.3);
  const n = () => k.node.position;
  M.cam({ pos: () => [n().x + off[0], n().y + off[1], n().z + off[2]], at: () => [n().x + look[0], n().y + look[1], n().z + look[2]], fov: 55 });
  await M.secs(1.5);
  A.hideClutter();
};

/** golden captions: [what, where, why] */
const GC = {
  "the-whole-reach": ["The whole zone from outside its south-west corner: hundreds of islands stacked from the cloud sea to the top of the cube, road isles in the middle band, rock keels hanging under them, haze toward the sun.", "Lens at (-330, 400, 330) looking at the cube's centre (0, 240, 0).", "\"Use the whole cube, every corner of it ... islands under islands ... empty sky is never most of the view\" (ZONE-DESCRIPTION.md, Shape); the layout packs it in tiers (buildLayout in src/world/layout.ts)."],
  "westgate-road-in": ["Westgate from behind and above: the gate arch, a blue-roofed cottage, the wind-shrine crystal, and the road isles and Kitewick's roofs stretching away east under hanging rocks.", "Lens at (-262, 262, -8) over the West Road, looking east; a new game (level 1).", "The arrival: the road comes in from the rest of the world at the west edge, and the whole road level opens up ahead (ZONE-DESCRIPTION.md, Shape)."],
  "kitewick-from-the-sky": ["Kitewick from 34 m up: the timber town's roofs, the market's striped awnings and the bell tower on the deck over its stone island, wind rivers streaming past, long golden shadows.", "Lens south-west of Kitewick (-110, 252, 20), 1.5 radii out.", "The town warm everywhere with the cyan wind as the one cool accent (ZONE-DESCRIPTION.md, Look); V2's \"Gold against plum\" art default (docs/V2-FULL-REMAKE-PLAN.md)."],
  "kitewick-square": ["Kitewick square from a balcony: the plank deck and the fountain in the middle, the bell tower behind with the wind-shrine crystal at its foot, Tam's sign on the left, the Post and the stalls under red and gold awnings.", "Lens at (-110, 264, 32) looking north across the square (-110, 258, 20).", "The town's heart, and in V2 its machinery: the brass rings children hop between, the fountain the kite lifts from and the tower that is the mast (docs/V2-FULL-REMAKE-PLAN.md, The launch of Kitewick)."],
  "kitewick-under-sail": ["Kitewick under sail: the whole town hanging from its great red and gold kite, cottages, market and bell tower on the timber deck in mid-air, islands and wind lanes far below.", "The high berth (-128, 429, 79); the lens 60 m east, 60 m south and 25 m above the town. Set with the game's own journey save (zone.kitewick.restore, phase 'berth').", "\"Every roof in the village opens ... Kitewick is a kite\" (docs/V2-FULL-REMAKE-PLAN.md, Bring the wind home; src/world/kitewickJourney.ts)."],
  "kitewick-alongside-the-gull": ["Broadside: Kitewick under its kite sail flying alongside the Cinder Gull, the pirate ship's lit stern windows and red sails filling the right, the Heights' isles and wind rivers below.", "Both ships over the Storm Crown's skirts, town at (-107, 451, -21), Gull at (-50, 445, 21); main quest at \"The Cinder Gull\", the town's journey save at 'broadside'.", "\"The last open shrine has brought Kitewick alongside. The ship blanks out the sun street by street\" (docs/V2-FULL-REMAKE-PLAN.md, The launch of Kitewick, Broadside)."],
  "glow-bridge": ["The glow bridge as a faint cyan ribbon between glowing posts from Kitewick's rim to Lanternwood's forest, wind columns falling past the forest isle's flank.", "Lens at (-114, 262, 50) looking south along the bridge; portrait from 6 m higher, over a near bush.", "Glow bridges carry only the board (ZONE-DESCRIPTION.md); their cyan is the one cool accent in a warm frame (Look)."],
  "windfall-lookout": ["The Windfall's green mound with the lookout tower and its teal roof, trees and a bench along the slope, the road isles and hanging keels behind.", "Lens at (10, 292, -118) looking at the lookout (47, 281, -86).", "A landmark you can see across the road level and climb to (mq03)."],
  "anchorhold-ferry": ["Anchorhold's broad ruin isle from the west: a ferry's red-and-white balloon over the landing stage in front, the ruined arch and gardens beyond, the road isles around.", "Lens west of Anchorhold (30, 250, 46).", "The middle of the zone and a ferry stop; the Rootvault is in its keel (src/world/zoneDeep.ts, src/world/zoneExtras.ts)."],
  "rootvault-heart": ["Heart of the Keel: the round rune floor with its cyan compass rings and the dais in the middle, the lift's timber cage on the left, the island's great roots arching overhead, open sky and clouds beyond.", "Lens at (30, 147, 66) inside the Rootvault's bottom gallery, y 136, looking north.", "The dungeon is the keel of Anchorhold itself: roots and stone instead of sky; the lift you open stays as the way back (mq05; src/game/director/rootvaultLift.ts)."],
  "fishers-cove": ["Fisher's Cove under the road isles: Nan's blue-roofed hut and shrine on a mushroom isle, the fisher's lift updraft rising on the right, keels and wind lanes overhead.", "Lens south-west of Fisher's Cove (-118, 122, 66).", "The Underglow: the shaded world under the road isles, still warm, never black (ZONE-DESCRIPTION.md, Look)."],
  "great-updraft": ["The Great Updraft rising out of the Underglow between drifting keels, Old Mossback's pale belly overhead where it ends, a blue sky through the gaps. Weak: the near keels crowd the column.", "Lens at (110, 105, 60) looking up at (106, 240, 106); main quest at \"Riding Old Mossback\".", "The longest updraft, from the Underglow to Old Mossback's path (GREAT_UPDRAFT in src/world/layout.ts)."],
  "cloud-sea": ["Looking up from just over the cloud sea: the rock undersides of the Underglow isles and swarms of loose rocks against a blue sky, wind ribbons threading through.", "Lens at (-210, 30, -20) looking up toward Fisher's Cove.", "The bottom of the cube, where every fall ends unless the board catches you (ZONE-DESCRIPTION.md, \"Falling is the danger\")."],
  "old-mossback": ["Old Mossback in flight: a vast pale-green sky whale with a meadow isle and its trees on his back, a small isle slung under his belly, islands drifting round him.", "On his loop round the middle of the cube (leviathanPath in src/world/layout.ts); the lens rides 80 m off his flank.", "\"Something huge swims through the sky with an island on its back\" (ZONE-DESCRIPTION.md; src/world/zoneMovers.ts)."],
  "heights-dock": ["Heights Dock from the sky: a purple-roofed cottage, bunting, lamp posts and a wooden landing on a meadow isle, wind rivers curling round it and the cloud sea far below.", "Lens south-west of Heights Dock (185, 356, 110).", "The doorway to the Gale Heights, where Mossback rests (src/world/zoneHigh.ts)."],
  "shrine-of-echoes": ["The Shrine of Echoes: a ring of pale pillars on a stepped dais, red banners, pink and orange trees, wind streaming past.", "Lens south-west of the shrine (-70, 418, 96).", "Wind shrines are respawn points and fast-travel ends (the 'shrine' way kind in src/world/ways.ts; mq08)."],
  "galespine": ["Galespine: a crag isle crowned with tall dark spires, wind ribbons wrapping round it, the low sun behind.", "Lens west of Galespine (206, 420, -200).", "Wilder the higher you climb (ZONE-DESCRIPTION.md): the Heights turn to crag and spire."],
  "cinder-gull": ["The Cinder Gull under sail: a long dark pirate hull with gun ports and lanterns, three masts with red batwing sails, gangways on her flanks, the sun behind her.", "Circling the Storm Crown (gullPath in src/world/layout.ts); main quest at \"The Cinder Gull\".", "The flying dungeon you board from the rigging down to the hold (ZONE-DESCRIPTION.md; src/world/zoneCrown.ts)."],
  "storm-crown": ["The Storm Crown: the round arena with its cyan rune rings, chime pylons with glowing tops, the Windheart's golden frame in front, beams of light rising.", "Lens south-west of the Storm Crown (0, 462, -10); main quest at \"The Storm Crown\".", "The final fight happens here, against Captain Vane Harrow and the chained wind Zephra (mq10; src/game/combat/bosses.ts)."],
  "down-from-the-crown": ["From the top of the cube: a ruined isle of the Heights below, and the road isles far below it in a band, wind ribbons crossing between.", "Lens at (-14, 476, 20) on the Storm Crown's rim, looking down to the south-west.", "Altitude is the zone's variety: the same golden light, but the whole Reach under you."],
};

/**
 * a golden frame: a fixed lens, HUD off, in all three views. o.lens [pos, at] (absolute) or o.orbit [island,
 * bearing, distance, height, look] or o.cam(A) returning [pos, at]; the hero at o.hero [x, z] (ground
 * below o.from), or on the orbited island between its centre and the lens. o.stage(M, A) instead stages
 * the whole frame itself.
 */
const GD = (name, title, o0 = {}) => ({
  id: 'golden/' + name, title, hud: false, natural: o0.natural,
  async setup(M, A) {
    const o = M.lens(o0);
    A.progress(o.quest ?? 'mq05', o.step ?? 0);
    if (o.before) await o.before(M, A);
    if (o.stage) { await o.stage(M, A); return; }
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
/** broadside: Kitewick alongside the Gull, the lens out on the side away from the Crown looking at the pair */
const broadside = (dist = 110, up = 20) => async (M, A) => {
  A.clear();
  const k = A.town('broadside', 'starboard');
  await M.frames(2);
  const s = A.site('kitewick_square');
  A.place(s.x, s.z, 0, s.y + 0.3);
  const mid = () => { const t = k.node.position, g = A.site('gull_deck'); return [(t.x + g.x) / 2, (t.y + g.y) / 2, (t.z + g.z) / 2, g.x - t.x, g.z - t.z]; };
  M.cam({ pos: () => { const [x, y, z, dx, dz] = mid(), l = Math.hypot(dx, dz) || 1; return [x - (dz / l) * dist, y + up, z + (dx / l) * dist]; }, at: () => { const [x, y, z] = mid(); return [x, y - 2, z]; }, fov: 55 });
  await M.secs(2);
  A.hideClutter();
};

/** a HUD still, in portrait, landscape and desktop; setup gets (M, A); cap [what, where, why] */
const HU = (name, title, setup, cap, o = {}) => ({
  id: 'hud/' + name, title, keep: o.keep, titleCard: o.titleCard, natural: o.natural,
  async setup(M, A) { await setup(M, A); },
  what: cap[0], where: cap[1], why: cap[2],
});
const HS = {
  /** the HUD's usual place: Kitewick square, mid-story */
  async town(M, A, quest = 'mq05') {
    A.progress(quest);
    await MS.vista(M, A, -104, 24, -110, 12, { dist: 1, pitch: -0.12, from: DECK });
  },
  /** swing the fan n times */
  async swing(M, A, n = 3, gap = 16) { for (let i = 0; i < n; i++) { await A.tap('attack', M, 3); await M.frames(gap); } },
  /** foes of `kind` round the hero on Goatfell, the hero swinging; the hero cannot die */
  async fight(M, A, kinds = ['goat', 'goat', 'goat'], at = [-150, -66], o = {}) {
    A.progress(o.quest ?? 'mq05');
    A.god(true);
    A.clear();
    const [x, z] = at, yaw = o.yaw ?? 0.9;
    // cast for the ground from just above Goatfell: from higher up, Old Mossback can be overhead
    A.place(x, z, yaw, null, o.from ?? 290);
    await M.frames(4);
    const foes = kinds.map((k, i) => A.spawn(k, x + Math.sin(yaw + (i - (kinds.length - 1) / 2) * 0.6) * (o.r ?? 4), z + Math.cos(yaw + (i - (kinds.length - 1) / 2) * 0.6) * (o.r ?? 4), { level: o.level }));
    M.cam({ yaw: yaw + (o.turn ?? 0.35), pitch: o.pitch ?? -0.22, dist: o.dist ?? 1 });
    await M.secs(o.wait ?? 1.2);
    if (o.swing !== false) await HS.swing(M, A, o.swings ?? 2);
    return foes;
  },
};

/** panel captions and titles */
const HC = {
  "bag": ["The bag: the equipped melee, ranged, board and charm slots, the pack grid with filter chips (All, Gear, Tonics, Materials, Quest), and in landscape and desktop a detail pane for the Minor Tonic (\"Honey, mint and a pinch of cloud\") with Use and Set quick-slot.", "Opened in Kitewick square, level 5.", "The 'bag' panel of src/hud/menus.ts (key B), items from src/game/data/items.ts."],
  "char": ["The character sheet: the Reachwarden's level ring, xp and health, the hero turning on a stand with Tam's Plank under \"West Road\" (On foot, On board, Portrait), then offense and defense stats; desktop adds travel and the journey stats (chapters, quests, bounties, vistas, caches, chimes, wind shrines).", "Opened in Kitewick square, level 5.", "The 'char' panel of src/hud/menus.ts (key C)."],
  "quests": ["The quest journal: the main quest \"The Keel Chime\" (To Anchorhold, 1 of 5), offered side quests with their levels and givers, completed quests below; landscape and desktop add the selected quest's steps, the steps still ahead and its rewards.", "Opened in Kitewick square, main quest at \"The Keel Chime\".", "The 'quests' panel of src/hud/menus.ts (key J), quests from src/game/data/quests.ts."],
  "map": ["The map of the Reach: a parchment map with layer filters (All, Underglow, Road, Heights), Kitewick, Orchard Steps and Westgate Rest drawn on it, quest markers and the route as a dotted line; the tracked step's crossings (a rope bridge down to the wharf, then a glow bridge that needs the board) and in landscape and desktop the wind-shrine list.", "Opened in Kitewick square, main quest at \"The Keel Chime\".", "The 'map' panel of src/hud/menus.ts (key M); V2 lists each crossing with its kind and heights (PLACE_NAMES and ways in src/world/ways.ts)."],
  "settings": ["Settings: graphics quality, camera (fine aim Toggle or Hold, sensitivities, invert), sound volumes; landscape and desktop add Journey (Save now, Reset progress, Unstuck) and the controls for touch, keyboard or gamepad.", "Opened in Kitewick square; quality shows Medium (portrait, landscape) or High (desktop) because the stills run at those tiers.", "The 'settings' panel of src/hud/menus.ts; Unstuck is V2's way out of a wedge (docs/SAVES.md)."],
  "reach": ["The Reach: the panel of calls from people round the zone, with Calls, Journey and Battle tabs; Brisa of the Kite Run Pennant calls (\"Tam said the plank can carry a line now. I can meet you at the Kite Run pennant and try the road you leave.\") with I'll meet you there, Go ahead and Show on map, and the time left to answer.", "Opened in Kitewick square, main quest at \"The Keel Chime\".", "V2's 'reach' panel (key Y; src/hud/reach.ts): the people of the Reach run locally and call you to meet them on the roads you leave (NEXT.md; docs/V2-FULL-REMAKE-PLAN.md, People who use the sky)."],
};
const HT = { "bag": "The bag", "char": "The character sheet", "quests": "The quest journal", "map": "The map", "settings": "Settings", "reach": "The Reach: calls and journey" };

/** combat captions: [what, where, why] */
const CC = {
  "the-ram": ["The ram on the shoulder: a road ram, a Cragram, charging the hero at the head of the rope bridge to Kitewick, a red and gold kite on its line beside them, Kitewick's sign and stairs behind.", "The Westgate shoulder (-153, 252, 9), a new game at \"A ram on the shoulder\".", "V2's first fight: \"Turn a road ram with your fan or defeat it\" (mq01; westgate_duel in src/game/data/spawns.ts)."],
  "cragrams": ["The hero swinging her fan at a herd of Cragrams, the stocky horned sky goats, name plates and levels over them, a swing arc in the air.", "Goatfell Meadows (-166, 265, -80).", "The first foes of the zone: the goat family (src/game/data/enemies.ts), hunted for the windglass in \"A Board of Your Own\" (mq02)."],
  "zephyrlings": ["Zephyrlings, little wind wisps, bobbing round the hero under the orchard trees as she swings.", "Orchard Steps (-188, 251, 3).", "The wisp family (Zephyrling, rare Gleamling) puffing through the orchards (Cull: Zephyrlings, src/game/data/quests.ts)."],
  "kite-raiders": ["Two Kite Raiders, pirates hanging from red kites, swooping at the hero on the Windfall's slope, a damage number over one.", "The Windfall (14, 270, -62).", "Raiders peel off the passing ship in mq04: defend the landing or turn their own sail against them (\"Raid on the Windfall\"; kite_raider in src/game/data/enemies.ts)."],
  "gull-crew": ["Aboard the Cinder Gull: Gull Deckhands, Gunners and a Brute on the main deck with their plates, the hero turning on them by the mast, cannon on the rail.", "The Gull's main deck, main quest at \"The main deck\"; the crew are the game's own deck spawns.", "\"Break a deck blockade, silence the gun deck and descend to Grask\" (mq09; gull_deck in src/game/data/spawns.ts)."],
  "gull-brute": ["A Gull Brute, a hulking bald pirate, squaring up to the hero among the tents of Kite Camp, its plate and a damage number over it.", "Kite Camp (60, 345, 72), the Gale Heights.", "The heavy of the crew (brute, Iron Brute when rare, in src/game/data/enemies.ts)."],
  "driftrays": ["Two Driftrays, gliding sky mantas, hovering over Highmeadow by its tower and a red tent, their plates over them, the hero below turning to meet them. Weak: the rays are small in the frame.", "Highmeadow (-14, 322, -24), the Gale Heights; spawned unengaged so they hold off long enough to frame.", "The skyray family that swoops the ferry lanes (Cull: Driftrays; skyray in src/game/data/enemies.ts)."],
  "gloomwings": ["Gloomwings, pink moth-winged creatures, swarming the hero among the Sunken Belfry's ruined pillars.", "The Sunken Belfry (100, 96, 100), the Underglow.", "The Underglow's moths (gloomwing in src/game/data/enemies.ts); in mq06 you draw the flock past the swinging bells."],
  "rootlings": ["Rootlings, small root creatures, bursting up round the hero among the giant mushrooms.", "The Mushroom Terraces (-60, 162, -100), the Underglow.", "The rootling family of the deep isles (src/game/data/enemies.ts)."],
  "keel-sentinel": ["A Keel Sentinel, a stone guardian with glowing runes, taking the hero's swing on the rune floor of the Rootvault, dust thrown up.", "The Rootvault's first gallery (26, 224, 42).", "The dungeon's guards (sentinel in src/game/data/enemies.ts; GALLERIES in src/game/data/spawns.ts)."],
  "stormcrows": ["Stormcrows wheeling over Highmeadow's pavilion, name plates over them, the hero below ready to strike.", "Highmeadow (-14, 322, -24), the Gale Heights; spawned unengaged so they hold off long enough to frame.", "The highest flyers of the Reach (stormcrow, levels 8 to 11, in src/game/data/enemies.ts)."],
  "old-butterhorn": ["Old Butterhorn, the elite Cragram, a big pale ram with a lavender plate, squaring up to the hero past a standing stone as she swings. Weak: he is small behind the stone, and at the right edge in portrait.", "Goatfell Meadows (-166, 265, -80).", "An elite with its own bounty (elite_butterhorn in src/game/data/enemies.ts; b_butterhorn in src/game/data/quests.ts)."],
  "whistling-meg": ["Whistling Meg, the elite wisp, a pale glow off the hero's shoulder in Lanternwood, a dust puff where she struck. Weak: Meg is small and pale against the light.", "Lanternwood (-80, 245, 124).", "The elite who haunts the lamp forest (elite_meg in src/game/data/enemies.ts; b_meg)."],
  "red-jory": ["Red Jory on his kite, the smugglers' elite, diving at the hero past a signpost in Smugglers' Hollow.", "Smugglers' Hollow (146, 150, -84), the Underglow.", "Kite raider elite, \"wanted for forty-one counts of rudeness and two of piracy\" (b_jory in src/game/data/quests.ts)."],
  "the-tollkeeper": ["The Tollkeeper, the elite sentinel, a stone guardian with a lantern head, taking a hit in a Rootvault gallery, damage numbers and sparks.", "The Rootvault's second gallery (26, 196, 42).", "Elite sentinel (elite_tollkeeper in src/game/data/enemies.ts)."],
  "mother-gloom": ["Mother Gloom, the great elite Gloomwing, her plate at the left edge of the frame as the hero turns at the Sunken Belfry. Weak: she is mostly out of frame.", "The Sunken Belfry (100, 96, 100).", "Elite gloomwing (elite_mothergloom in src/game/data/enemies.ts)."],
  "sunscale": ["Sunscale, the elite Driftray, its wing sweeping over Highmeadow's pavilion past the hero. Weak: only part of the ray is in frame.", "Highmeadow (-14, 322, -24).", "Elite skyray (elite_sunscale in src/game/data/enemies.ts)."],
  "gunnery-sergeant-pell": ["Gunnery Sergeant Pell, the elite gunner, among the tents and kites of Kite Camp, the hero turning on him.", "Kite Camp (60, 345, 72).", "Elite gunner with a bounty (elite_pell in src/game/data/enemies.ts; b_pell)."],
  "skyrender": ["Skyrender, the elite Stormcrow, over Highmeadow's pavilion with its plate, the hero below.", "Highmeadow (-14, 322, -24); spawned unengaged so it holds off long enough to frame.", "Elite stormcrow (elite_skyrender in src/game/data/enemies.ts; b_skyrender)."],
  "emberjaw": ["Emberjaw, the elite brute, a burly pirate rearing up behind the hero at the Shrine of Embers.", "Shrine of Embers (80, 372, -80).", "Elite brute guarding the ember shrine (elite_ember in src/game/data/enemies.ts)."],
  "galecaller": ["Galecaller, the elite Stormcrow, hovering by the Shrine of Gales' pillars with its plate, the hero on the path below.", "Shrine of Gales (-78, 396, -72); spawned unengaged so it holds off long enough to frame.", "Elite stormcrow of the gale shrine (elite_gale in src/game/data/enemies.ts)."],
  "the-echoing-warden": ["The Echoing Warden, the elite sentinel, half hidden in a burst of dust as the hero swings at the Shrine of Echoes. Weak: the warden is hard to read through the dust.", "Shrine of Echoes (-70, 418, 92).", "Elite sentinel of the echo shrine (elite_echo in src/game/data/enemies.ts)."],
  "the-keelwarden": ["The Keelwarden, a mossy stone golem with crystal spikes and a glowing core, facing the hero as her gust skill bursts round her; its boss bar under the hero's bars.", "Heart of the Keel (30, 136, 46).", "The first boss (boss_keelwarden, level 6); in V2 he braces into the incoming wind and you turn the vane to expose his side (mq05)."],
  "bosun-grask": ["The Gull's lantern-lit hold, crates stacked and the grated floor glowing, the hero's swing flaring gold with a damage number; Bosun Grask Ironlung's boss bar is up and the tracker reads \"Defeat Bosun Grask Ironlung\".", "The Cinder Gull's hold, main quest at \"The bosun\"; the game spawns him when the hero boards.", "The second boss, at the bottom of the flying dungeon: make his anchor catch a ring and haul open the hold's louvers (mq09; boss_grask in src/game/data/enemies.ts)."],
  "captain-vane-harrow": ["Captain Vane Harrow, the Gale-Thief, in red coat and plumed hat with violet batwing sails, squaring up to the hero across the Storm Crown's rune floor, her boss bar across the top, the chained pylons behind. Weak: in portrait both are small.", "The Storm Crown arena (-8, 463, -22).", "The final boss: \"Harrow owns the rim\" (boss_vane, level 12; docs/V2-FULL-REMAKE-PLAN.md, The final exam)."],
  "zephra": ["Zephra, the Chained Gale, a long pale wind creature streaming over the Storm Crown, chains running down to the pylons, the hero below.", "The Storm Crown arena (-8, 463, -22).", "The stolen wind itself; freeing her is required: shoot the exposed collars one at a time and each release restores a note (mq10; boss_zephra in src/game/data/enemies.ts)."],
  "the-gust": ["The gust: the hero's fan skill throwing a ring of wind into the Cragrams round her.", "Goatfell Meadows (-166, 265, -80).", "The fan's skill (Player.skillName in src/player/player.ts); Ilse teaches the stronger Gust in mq04."],
  "glaive": ["The Keelstone Glaive's whirl: a cyan spinning burst round the hero among the Rootlings on the Mushroom Terraces.", "The Mushroom Terraces (-60, 162, -100).", "Glaives spin (MELEE.glaive in src/player/player.ts; glaive_keel in src/game/data/items.ts)."],
  "maul": ["The Anchor Maul: the hero swinging the heavy maul among the Cragrams, a goat in front of her.", "Goatfell Meadows (-166, 265, -80).", "Mauls slam (MELEE.maul in src/player/player.ts; maul_anchor in src/game/data/items.ts)."],
  "crossbow": ["The crossbow fired, first person: the Bellows Crossbow's brass gauge and sight in the frame, a Kite Raider diving in at the top.", "The Windfall (14, 270, -62).", "Ranged weapons go first person (makeCrossbow in src/entities/weapons.ts); Corwin's dock practice teaches moving targets (mq04)."],
  "hawk-launcher": ["The Silkwing Launcher drawn, first person, its sight on the Cragrams across the meadow. Weak: the hawk it throws is not in this frame.", "Goatfell Meadows (-166, 265, -80).", "The hawk launcher class (makeHawkLauncher in src/entities/weapons.ts; hawk_silkwing in src/game/data/items.ts)."],
  "flintlock": ["The Sergeant's Longpiece flintlock, first person, aimed into Kite Camp past a tent. Weak: the Gull Deckhand it aims at is small behind the sight.", "Kite Camp (60, 345, 72).", "The flintlock class (makeFlintlock in src/entities/weapons.ts; pistol_sergeant in src/game/data/items.ts)."],
};

/**
 * a combat still: foes `kinds` in front of the hero at `at` [x, z] (ground below o.from), the camera
 * behind her turned by o.turn; then o.act: 'swing' (fan or melee weapon), 'skill', 'shoot' (ranged,
 * first person) or a function. o.gear equips items first; o.boss puts the first foe on the boss bar;
 * o.up lifts flying foes that far above the ground.
 * o.fastPump: false stages it at the display's pace (see adapter.js, fastPump).
 */
const CB = (name, title, kinds, at, o0 = {}) => ({
  id: 'combat/' + name, title, fastPump: o0.fastPump,
  async setup(M, A) {
    const o = M.lens(o0);
    A.progress(o.quest ?? 'mq05', o.step ?? 0);
    if (o.gear) { A.gear(o.gear); A.g.player.refreshGear(); }
    A.god(true);
    A.clear();
    const [x, z] = at, yaw = o.yaw ?? 0;
    const gy = A.place(x, z, yaw, null, o.from ?? 498);
    await M.frames(4);
    const n = kinds.length, r = o.r ?? 5, spread = o.spread ?? 0.6;
    const foes = kinds.map((kind, i) => A.spawn(kind, x + Math.sin(yaw + (i - (n - 1) / 2) * spread) * r, z + Math.cos(yaw + (i - (n - 1) / 2) * spread) * r, { level: o.level, from: (o.from ?? 498), engaged: o.engaged, y: o.up ? gy + o.up : undefined }));
    M.cam({ yaw: yaw + (o.turn ?? 0.3), pitch: o.pitch ?? -0.12, dist: o.dist ?? 1 });
    await M.secs(o.wait ?? 1.5);
    if (o.boss && foes[0] && !A.g.director.boss) A.g.director.boss = foes[0];
    const act = o.act ?? 'swing';
    if (act === 'swing') await HS.swing(M, A, o.swings ?? 2, o.gap ?? 14);
    else if (act === 'skill') { await A.tap('skill', M, 3); await M.frames(o.after ?? 18); }
    else if (act === 'shoot') {
      await A.tap('swap', M);
      await M.secs(0.5);
      A.hold('aim', true);
      await M.secs(0.5);
      for (let i = 0; i < (o.shots ?? 1); i++) { await A.tap('attack', M, 3); await M.frames(o.gap ?? 10); }
    } else if (typeof act === 'function') await act(M, A, foes);
  },
  what: (CC[name] || [])[0] || '', where: (CC[name] || [])[1] || '', why: (CC[name] || [])[2] || '',
});

/** feature captions: [what, where, why] */
const FC = {
  "hoverboard": ["The hero on her board carving along the Kite Run, the wind river's pale ribbons and a dotted trail under her, Goatfell and the road isles beyond; the board's dash button shows its charge.", "The Kite Run, 30% along it from Kitewick toward the Windfall.", "V2 gives away flying in the opening minute: own a board, then learn what a great rider can do (docs/V2-FULL-REMAKE-PLAN.md, The big decisions; kite_run in src/world/zoneRoad.ts)."],
  "glow-bridge": ["The hero on the board riding onto the glow bridge from Kitewick, its cyan ribbon of light curving off the rim toward Lanternwood's orange trees.", "The glow bridge Kitewick to Lanternwood, from (-93, 251, 63).", "\"Glowing bridges carry only the board; on foot you fall straight through them\" (ZONE-DESCRIPTION.md; way 'glow:kitewick-lanternwood' in src/world/ways.ts)."],
  "rope-bridge": ["A rope bridge slung between Westgate and the Orchard Steps, the hero small on its planks mid-crossing, the drop to the islands below.", "The rope bridge from Westgate (-207, 250, 2) to Orchard Steps (-194, 251, 3).", "Rope bridges work on foot: the walking way to Kitewick in mq01 (way kind 'rope' in src/world/ways.ts)."],
  "gust-vent": ["The gust vent throwing the hero up off Kitewick's north rim toward Goatfell, arms out over the cherry trees, the town's tower and timber houses below her.", "The Kitewick to Goatfell vent (vent:kitewick-goatfell), (-124, 254, -21).", "\"Gust vents launch you up\" (ZONE-DESCRIPTION.md, Movement; z.vent in src/world/zoneRoad.ts)."],
  "updraft": ["The hero carried up the Windfall's updraft, Old Mossback swimming past close behind her with his isle on his back, the Windfall below.", "The Windfall updraft (37, 271, -77).", "\"Updrafts throw you high\" (ZONE-DESCRIPTION.md; windfall_updraft in src/world/zoneRoad.ts)."],
  "great-updraft": ["The hero on her board inside the Great Updraft, its pale column streaming up past her toward the islands overhead.", "Over the Sunken Belfry (104, 200, 108), main quest at \"Riding Old Mossback\".", "The longest updraft, raised when the last Belfry bell is struck in mq06 (great_updraft in src/world/zoneDeep.ts)."],
  "dive-and-catch": ["The hero caught by her board after a dive, a trail behind her and the road isles rushing below.", "Dropped from (-40, 330, -170) over the road isles, the board called mid-fall.", "\"Falling is the danger ... catch your board in the air\" (ZONE-DESCRIPTION.md, Movement; the catch in src/player/player.ts)."],
  "windskiff": ["The windskiff, first person: the hero at the skiff's helm flying low over a meadow isle, its sink and climb buttons on screen.", "Skiff 0, flown north from Kitewick's wharf (-38, 252, 12).", "A vehicle that flies anywhere under the Heights; V2 keeps a skiff as a way back to the town wherever it is (docs/V2-FULL-REMAKE-PLAN.md, No forced tour; src/world/zoneExtras.ts)."],
  "ferry": ["Aboard a ferry in flight: the hero on its plank deck between rails with diamond-painted boards, the balloon's envelope and its ropes overhead, bunting, and islands slipping past in the haze.", "The Anchorhold ferry once it has cast off from the landing (ferry_deck), mid-crossing.", "A ride you can just stand on; Corwin's ferry is the way round if you miss the leap to the Gull (docs/V2-FULL-REMAKE-PLAN.md, Broadside; src/world/zoneExtras.ts)."],
  "riding-old-mossback": ["On Old Mossback's back: the hero on the meadow isle he carries, the shrine and Suli the kite-mother, bunting round her, the sky sliding past.", "On Mossback mid-flight, main quest at \"Riding Old Mossback\".", "\"Catch his slipstream, skim the fin and land on the shrine island\" (mq07 in docs/V2-FULL-REMAKE-PLAN.md; src/world/zoneMovers.ts)."],
  "boarding-the-gull": ["On the Cinder Gull's main deck: planks and rails, the great mast's timbers, the hero aboard in the low sun.", "The Gull's main deck, circling the Storm Crown, main quest at \"The Cinder Gull\".", "The flying dungeon, boarded from the rigging down (ZONE-DESCRIPTION.md; GULL_SITES in src/world/zoneCrown.ts)."],
  "casting-off": ["Kitewick casting off: the town's great red and gold kite open over its roofs as the timber town lifts off its stone island into the wind lanes, the Heights' isles above; the tracker reads \"Lead Kitewick from its cradle to the Heights berth\" and Tam's line \"Follow the gold thread to the pier\" is on screen.", "Kitewick (-110, 258, 20), main quest at \"Cast off\" (mq08); the launch is the game's own (zone.kitewick.launch and takeLine), the lens fixed south-east of the town.", "\"Every roof in the village opens. The long market awnings turn out to be one folded sail\" (docs/V2-FULL-REMAKE-PLAN.md, The launch of Kitewick; src/world/kitewickJourney.ts)."],
  "wind-shrine": ["Attuning a wind shrine: the hero in its ring of light, the \"Lanternwood\" place banner and \"Wind shrine attuned. You will return here if you fall.\"", "Lanternwood's wind shrine (-85, 246, 136).", "Shrines are where the clouds return you, and the fast-travel ends (Director.use in src/game/director/index.ts)."],
  "wind-chime": ["A wind chime to find: a hanging chime on its post over a glowing ring, the hero beside it on a high isle.", "Wind chime 3 (-43, 373, 48), in the Gale Heights.", "Thirty chimes for Ora's side quest The Chime-Collector (chimes in src/world/zoneExtras.ts)."],
  "treasure-cache": ["A treasure cache, a small golden box on the grass by a spruce, the hero beside it.", "Cache 1 (-137, 267, -56) on Goatfell.", "Caches hidden round the cube (caches in src/world/zoneExtras.ts)."],
  "vista": ["A vista point: a brass spyglass on a stand glowing in its ring at the edge of Goatfell, islands floating beyond, the hero beside it.", "Vista 3 (-164, 268, -82) on Goatfell.", "Vista points for Pim's side quest Eyes on the Horizon (vistas in src/world/zoneExtras.ts)."],
  "level-up": ["A level gained: \"Level 6\" in gold across the middle of the frame, the hero among townsfolk in Kitewick's market, Tam's sign, the Post and Fennick Fans behind.", "Kitewick square (-104, 258, 24); experience given with the game's own rpg.dev.addXp.", "Levels and their banner (Hud in src/hud/hud.ts)."],
  "merchant-balloon": ["The Merchant Balloon happening: Bartleby's striped balloon and its basket coming down over Kitewick's wharf among the hanging rocks; desktop shows the happening's timer under the tracker.", "A lens over Kitewick's stone wharf (-62, 262, 18) on the balloon; started with director.startHappening.", "Happenings are the zone's events (HAPPENINGS in src/game/data/quests.ts; src/game/director/merchantVoyage.ts)."],
  "starfall": ["The Starfall happening: streaks of falling windglass across the sky over Kitewick's east stairs, the hero by the KITEWICK sign; landscape and desktop carry its timer. A wind-shrine note sits at the left.", "Kitewick's east stairs (-72, 258, 22).", "A happening (starfall in src/game/data/quests.ts): \"Windglass is falling like shooting stars\"."],
  "kite-raid": ["The Kite Raid happening: Kite Raiders on their red kites swooping over the Anchorhold ferry at its Kitewick pier, their plates over them, the hero on the ferry's deck under the balloon's ropes and bunting.", "The ferry pier east of Kitewick (-30, 253, 20), the hero aboard; the raid and its raiders are the game's own (director.startHappening).", "V2's raid comes for the ferry: \"Red kites are bearing down on the Anchorhold ferry. Guard the crew and keep the sailcloth aboard\" (kite_raid in HAPPENINGS, src/game/data/quests.ts)."],
  "mossback-sings": ["The Mossback Sings happening: Old Mossback, the spotted sky whale, swimming past beyond Kitewick's east gate with his isle on his back; desktop carries its timer. Weak: the KITEWICK sign and a roof crowd the frame's edges, and a wind-shrine note sits at the left.", "Kitewick's east stairs (-72, 258, 22), main quest at \"Riding Old Mossback\"; the lens over the hero's shoulder held on him.", "A happening (mossback_song in src/game/data/quests.ts)."],
  "gale-ring": ["Riding the Gale Ring high in the Gale Heights: the hero on the board in a wind river curving between high isles, the cloud sea far below.", "Gale Ring leg 1, Heights Dock to the Shrine of Embers.", "The wind rivers that join the three shrines (HEIGHT_LEGS in src/world/layout.ts)."],
  "gale-road": ["The Gale Road: the hero on the board in the great wind river climbing through the Stormwall to the Storm Crown, the Cinder Gull close by, ribbons of wind all round.", "The Gale Road, halfway along, main quest at \"The Storm Crown\".", "The last road up, joined when the Gull's hold exhales (mq09, mq10; gale_road in src/world/zoneCrown.ts)."],
  "rootvault-vent": ["Dropping into the Rootvault: the hero falling onto the first gallery's rune-ringed floor, the roots of Anchorhold's keel round her.", "Through the Rootvault door (30, 250, 67) into the first gallery.", "The keel dungeon you fall into, gallery by gallery (src/world/zoneDeep.ts)."],
};
const FT = (name, title, setup, o = {}) => ({
  id: 'features/' + name, title, keep: o.keep, natural: o.natural,
  async setup(M, A) { await setup(M, A); },
  what: (FC[name] || [])[0] || '', where: (FC[name] || [])[1] || '', why: (FC[name] || [])[2] || '',
});
const FS = {
  /** a way by id (rivers, vents, updrafts, bridges) */
  way(A, id) { const w = A.g.zone.ways.ways.find((x) => x.id === id); if (!w) throw new Error('no way ' + id); return w; },
  /** the hero on the board in river `id`, a fraction `t` along its path, heading along it */
  riverAt(A, id, t = 0.15, speed = 16) {
    const P = FS.way(A, id).path, n = P.length - 1, f = Math.min(n - 1e-3, t * n), i = Math.floor(f), u = f - i;
    const a = P[i], b = P[i + 1];
    const x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u, z = a.z + (b.z - a.z) * u;
    A.board(x, y, z, Math.atan2(b.x - a.x, b.z - a.z), speed);
    return [x, y, z];
  },
  /** the hero `d` metres from a point, facing it */
  near(A, q, d = 4, bearing = 0, from = null) {
    const x = q.x - Math.sin(bearing) * d, z = q.z - Math.cos(bearing) * d;
    A.place(x, z, bearing, null, from ?? q.y + 6);
  },
  /** the hero beside a thing at q, a lens off to the side showing both */
  async show(M, A, q, bearing = 0, o = {}) {
    FS.near(A, q, o.d ?? 3, bearing);
    const sx = Math.sin(bearing), sz = Math.cos(bearing), side = o.side ?? 5, back = o.back ?? 6;
    M.cam({ pos: [q.x - sx * back + sz * side, q.y + (o.up ?? 2.5), q.z - sz * back - sx * side], at: [q.x - sx * 1.5, q.y + 0.6, q.z - sz * 1.5], fov: o.fov ?? 55 });
    await M.secs(o.secs ?? 1);
  },
  collectible(A, id) { const c = A.g.sites.collectibles.find((x) => x.id === id); if (!c) throw new Error('no collectible ' + id); return c; },
  /** walk the hero into a vent or updraft (way `id`) from `back` metres short of it, until she is `rise` metres up */
  async launch(M, A, id, back = 3, rise = 8, o = {}) {
    const w = FS.way(A, id), a = w.from.pos, b = w.to ? w.to.pos : { x: a.x + 1, z: a.z };
    const yaw = o.yaw ?? MS.ang(a.x, a.z, b.x, b.z);
    A.place(a.x - Math.sin(yaw) * back, a.z - Math.cos(yaw) * back, yaw, null, a.y + 6);
    // the touch stick is camera-relative: walk in behind the hero, turn the camera once she is up
    M.cam({ yaw, pitch: 0, dist: 0 });
    A.stick({ x: 0, y: 1 });
    await M.until(() => A.g.player.pos.y > a.y + rise, 600);
    A.stick(null);
    M.cam({ yaw: yaw + (o.turn ?? 0), pitch: o.pitch ?? 0.05, dist: o.dist ?? 1.5 });
  },
  /** the hero aboard a moving site (a ship, a ferry, a leviathan) once it is up where it flies */
  async aboard(M, A, site, dx = 0, dz = 0, up = 0.3) {
    await M.until(() => A.site(site).y > 0, 900);
    const q = A.site(site);
    A.place(q.x + dx, q.z + dz, 0, q.y + up);
    await M.frames(6);
  },
};

const MEDIA_SECTIONS = {
  features: ['Features', 'The ways to get around and the things that happen: the board, wind rivers, updrafts, gust vents, bridges, the skiff, the ferry, Old Mossback, the Cinder Gull, Kitewick casting off, wind shrines, collectibles and the happenings. In V2 flying is given away in the opening minute and the same move later flies the whole town (docs/V2-FULL-REMAKE-PLAN.md, The verb that connects the zone).'],
  combat: ['Combat', 'Every enemy family where it lives, the elites and the bosses, and each weapon class in use, from the ram on the Westgate shoulder to Captain Vane Harrow on the Storm Crown. Foes are placed with the game\'s own spawner (combat.spawnOne) at their home ground, or are the game\'s own quest spawns where the caption says so; the hero cannot die during a shot (god mode in tools/media/adapter.js).'],
  hud: ['The HUD', 'The HUD in its contexts and every panel, in portrait, landscape and desktop (src/hud/hud.ts, src/hud/menus.ts, src/hud/reach.ts, src/hud/title.ts). One DOM, three layouts, chosen from the input scheme and the window (Hud.relayout). Kitewick\'s overheard lines, which float over whoever speaks, are hidden in every shot (tools/media/adapter.js).'],
  golden: ['Golden frames', 'Fixed lenses, HUD off, each in portrait, landscape and desktop: the frames every change to the look is measured against. Only the "now" column exists: there are no painted targets in this library and the earlier set shot the first version of the game, which V2 replaced. There is no clock and no weather to vary (golden hour forever), so the set spans the cube by altitude instead: road isles, the Underglow, the Gale Heights, the Storm Crown and the movers, Kitewick itself among them once it flies.'],
  zone: ['The zone, part by part', 'Every part of the 500 x 500 x 500 m cube, from the road isles at y 250 down to the Underglow over the cloud sea and up through the Gale Heights to the Storm Crown, and Kitewick, the town that casts off and flies. The sky is a golden hour that never ends and there is no weather (ZONE-DESCRIPTION.md, Look), so altitude, not the clock, is what changes the light. Each place is shot in portrait, landscape and desktop. Coordinates are game metres: x and z across, y up (src/world/layout.ts).'],
};

const MEDIA_SHOTS = [
  // ---------------------------------------------------------------- the west road in
  Z('westgate-road-out', 'Westgate Rest and the West Road', -224, 2, -262, 0),
  Z('westgate-to-kitewick', 'From Westgate toward Kitewick', -236, 1, -120, 20, { quest: 'mq01', dist: 0 }),
  Z('odas-kite', "Oda's kite over Westgate", -225.5, 1.5, -229.5, -1.5, { quest: 'mq01', turn: 0.4, pitch: -0.02, dist: 0 }),
  Z('rope-bridge-orchard', 'The rope bridges to Orchard Steps', -201, 2, -186, 4, { lens: [[-212, 258, -10], [-192, 251, 4]] }),
  Z('orchard-steps', 'Orchard Steps', -190, 0, -187, 27),
  // ---------------------------------------------------------------- Kitewick
  Z('kitewick-square', 'Kitewick square', -106, 28, -110, 12, { from: DECK, dist: 1, pitch: -0.1 }),
  ZO('kitewick', 'Kitewick, the town isle', 'kitewick', 210, 1.6, 40, { look: -6 }),
  { id: 'zone/kitewick-under-sail', title: 'Kitewick under sail', async setup(M, A) {
    A.progress('mq08', 3);
    A.clear();
    await townAloft('berth', [-55, 22, 55], [0, 5, 0])(M, A);
  }, what: ZC['kitewick-under-sail'][0], where: ZC['kitewick-under-sail'][1], why: ZC['kitewick-under-sail'][2] },
  Z('board-wright', "Tam the board-wright's bench", -118, 22, -125, 15, { from: DECK, dist: 0.5, turn: 0.3, pitch: -0.08 }),
  Z('fan-maker', "Ilse's fan stall", -100, 17, -97, 12, { from: DECK, dist: 0, turn: 0.5, pitch: -0.05 }),
  Z('bounty-hall', "Wick's bounty board", -100, 24, -96, 29, { from: DECK, dist: 0, turn: -0.4, pitch: -0.05 }),
  Z('sky-dock', "Kitewick's old wharf and Corwin's dock", -72, 22, -55, 20, { from: DECK, dist: 1, pitch: -0.1 }),
  // ---------------------------------------------------------------- the road isles
  ZO('goatfell', 'Goatfell Meadows', 'goatfell', 250, 2.2, 28),
  Z('millstone-farm', 'Millstone Farm', -58, -102, -72, -118),
  ZO('lanternwood', 'Lanternwood', 'lanternwood', 230, 2.0, 30),
  Z('glow-bridge-lanternwood', 'The glow bridge to Lanternwood', -93, 58, -91, 90, { lens: [[-110, 262, 52], [-91, 248, 78]] }),
  ZO('the-windfall', 'The Windfall and its lake', 'windfall', 240, 1.8, 34),
  Z('windfall-lookout', 'Windfall Lookout', 48, -87, -60, 0, { lens: [[14, 292, -116], [47, 283, -86]], fov: 56 }),
  ZO('anchorhold', 'Anchorhold, the ruined heart of the Reach', 'anchorhold', 250, 1.8, 30, { x: -30, z: 40 }),
  Z('rootvault-door', 'The Rootvault door', 30, 74, 30, 64, { lens: [[34, 258, 84], [30, 249, 64]], from: 262, l: { lens: [[44, 260, 81], [30, 250, 66]] }, d: { lens: [[44, 260, 81], [30, 250, 66]] } }),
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
  Z('rootvault-first-gallery', 'The Rootvault: the first gallery', 26, 52, 32, 40, { from: 240, pitch: -0.4 }),
  Z('rootvault-heart', 'The Rootvault: Heart of the Keel', 24, 40, 32, 48, { from: 150 }),
  // ---------------------------------------------------------------- the Underglow
  ZO('fishers-cove', "Fisher's Cove", 'fisher_cove', 250, 2.0, 26),
  ZO('sunken-belfry', 'The Sunken Belfry', 'sunken_belfry', 250, 1.9, 24),
  ZO('smugglers-hollow', "Smugglers' Hollow", 'smugglers_hollow', 260, 2.0, 24),
  ZO('mushroom-terraces', 'The Mushroom Terraces', 'mushroom_terraces', 240, 2.0, 28),
  ZO('rootfall', 'Rootfall', 'rootfall', 230, 2.2, 24),
  ZO('lowmere', 'Lowmere', 'lowmere', 260, 2.0, 24),
  ZO('driftwood-shoal', 'Driftwood Shoal', 'driftwood', 280, 2.2, 22),
  Z('great-updraft', 'The Great Updraft', 92, 112, 106, 106, { lens: [[110, 105, 60], [106, 240, 106]], from: 125, quest: 'mq07', fov: 70 }),
  // ---------------------------------------------------------------- the Gale Heights
  Z('heights-dock', 'Heights Dock', 178, 98, 187, 108, { from: 380, quest: 'mq08' }),
  ZO('shrine-of-embers', 'Shrine of Embers', 'shrine_ember', 250, 2.0, 22, { quest: 'mq08' }),
  ZO('shrine-of-gales', 'Shrine of Gales', 'shrine_gale', 30, 1.7, 14, { quest: 'mq08', look: 6 }),
  ZO('shrine-of-echoes', 'Shrine of Echoes', 'shrine_echo', 250, 2.0, 22, { quest: 'mq08' }),
  ZO('kite-camp', 'Kite Camp', 'kite_camp', 250, 2.0, 24, { quest: 'mq08' }),
  ZO('crows-perch', "Crow's Perch", 'crows_perch', 119, 2.5, 40, { quest: 'mq08' }),
  ZO('galespine', 'Galespine', 'galespine', 300, 2.4, 20, { quest: 'mq08' }),
  ZO('highmeadow', 'Highmeadow', 'highmeadow', 250, 2.0, 24, { quest: 'mq08' }),
  ZO('skyfold', 'Skyfold', 'skyfold', 60, 2.4, 22, { quest: 'mq08' }),
  ZO('the-aerie', 'The Aerie', 'aerie', 250, 2.4, 22, { quest: 'mq08' }),
  ZO('storm-crown', 'The Storm Crown', 'storm_crown', 200, 1.8, 26, { quest: 'mq10' }),
  Z('reach-from-the-crown', 'The whole Reach from the Storm Crown', 4, 26, -100, 60, { lens: [[-14, 476, 20], [-95, 290, 145]], quest: 'mq08', fov: 66 }),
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
  GD('kitewick-square', 'Kitewick square', { lens: [[-110, 264, 32], [-110, 258, 12]], hero: [-108, 18], from: DECK }),
  GD('kitewick-under-sail', 'Kitewick under sail', { quest: 'mq08', step: 3, stage: townAloft('berth', [60, 25, 60], [0, 5, 0]) }),
  GD('kitewick-alongside-the-gull', 'Kitewick alongside the Cinder Gull', { quest: 'mq09', stage: broadside(110, 20) }),
  GD('glow-bridge', 'The glow bridge to Lanternwood', { lens: [[-114, 262, 50], [-91, 248, 80]], hero: [-93, 58], p: { lens: [[-114, 268, 50], [-91, 248, 80]] } }),
  GD('windfall-lookout', 'The Windfall and its lookout', { lens: [[10, 292, -118], [40, 280, -84]], hero: [46, -86] }),
  GD('anchorhold-ferry', 'Anchorhold and the ferry landing', { orbit: ['anchorhold', 250, 1.7, 28], hero: [-30, 40] }),
  GD('rootvault-heart', 'Heart of the Keel', { lens: [[30, 147, 66], [30, 136, 40]], hero: [28, 44], from: 150 }),
  GD('fishers-cove', "Fisher's Cove in the Underglow", { orbit: ['fisher_cove', 240, 2.0, 18] }),
  GD('great-updraft', 'The Great Updraft', { lens: [[110, 105, 60], [106, 240, 106]], hero: [92, 112], from: 125, quest: 'mq07', fov: 62 }),
  GD('cloud-sea', 'Under the islands, over the cloud sea', { lens: [[-210, 30, -20], [-110, 140, 70]], hero: [-122, 64], from: 150, fov: 62 }),
  GD('old-mossback', 'Old Mossback in flight', { cam: onSite('mossback', [80, 4, 70], [0, -10, 0]), quest: 'mq07', before: onMossback, p: { fov: 68 } }),
  GD('heights-dock', 'Heights Dock', { orbit: ['heights_dock', 230, 2.2, 14, 2], quest: 'mq08' }),
  GD('shrine-of-echoes', 'The Shrine of Echoes', { orbit: ['shrine_echo', 250, 1.9, 16, 2], quest: 'mq08' }),
  GD('galespine', 'Galespine', { orbit: ['galespine', 300, 2.4, 14, 6], quest: 'mq08' }),
  GD('cinder-gull', 'The Cinder Gull under sail', { cam: gullCam(60, 30, 10), quest: 'mq09', before: onCrown }),
  GD('storm-crown', 'The Storm Crown', { orbit: ['storm_crown', 200, 1.7, 22], quest: 'mq10' }),
  GD('down-from-the-crown', 'Down from the top of the cube', { lens: [[-14, 476, 20], [-95, 300, 145]], hero: [4, 26], quest: 'mq08', fov: 56 }),
  // ================================================================ features
  FT('hoverboard', 'The board in a wind river', async (M, A) => {
    A.progress('mq05'); A.clear();
    FS.riverAt(A, 'kite_run', 0.3);
    M.cam({ yaw: A.g.player.boardYaw + 0.5, pitch: -0.1, dist: 1.4 });
    await M.secs(1.6);
  }),
  FT('glow-bridge', 'Boarding a glow bridge', async (M, A) => {
    A.progress('mq05'); A.clear();
    A.board(-93, 252.5, 66, MS.ang(-93, 66, -91, 90), 12);
    M.cam({ yaw: MS.ang(-93, 66, -91, 90) + 0.6, pitch: -0.12, dist: 1.4 });
    await M.secs(0.9);
  }),
  FT('rope-bridge', 'Crossing a rope bridge on foot', async (M, A) => {
    A.progress('mq05'); A.clear();
    A.place(-205, 2, Math.PI / 2, null, 270);
    A.stick({ x: 0, y: 1 });
    M.cam({ pos: [-209, 262, -14], at: [-200, 250, 2], fov: 55 });
    await M.secs(1.2);
    A.stick(null);
  }),
  FT('gust-vent', 'A gust vent launches the hero', async (M, A) => {
    A.progress('mq05'); A.clear();
    await FS.launch(M, A, 'vent:kitewick-goatfell', 3, 9, { turn: 2.4, pitch: 0.05, dist: 2 });
    await M.frames(6);
  }),
  FT('updraft', 'Riding the Windfall updraft', async (M, A) => {
    A.progress('mq05'); A.clear();
    await FS.launch(M, A, 'windfall_updraft', 3, 10, { yaw: -2.4, turn: 0.4, pitch: 0.1, dist: 1.6 });
    await M.frames(6);
  }),
  FT('great-updraft', 'Riding the Great Updraft', async (M, A) => {
    A.progress('mq07'); A.clear();
    A.board(104, 200, 108, 0, 4);
    M.cam({ yaw: 0.8, pitch: -0.5, dist: 1.6 });
    await M.secs(1.5);
  }),
  FT('dive-and-catch', 'Diving, then catching the board', async (M, A) => {
    A.progress('mq05'); A.clear();
    A.place(-40, -170, 0, 330);
    await M.secs(1.8);
    await A.tap('board', M, 3);
    await M.secs(0.5);
  }),
  FT('windskiff', 'Flying the windskiff', async (M, A) => {
    A.progress('mq05'); A.clear();
    const it = A.g.sites.interactable('skiff_0');
    const q = it.anchor ? it.anchor.position : it.pos;
    A.place(q.x + 2, q.z + 2, 0, null, q.y + 6);
    await M.frames(4);
    A.g.director.use(it);
    await M.frames(4);
    A.stick({ x: 0, y: 1 });
    await M.secs(2.5);
    M.cam({ yaw: A.g.player.yaw + 0.6, pitch: -0.1, dist: 1.4 });
    await M.secs(1);
  }),
  FT('ferry', 'Aboard a ferry', async (M, A) => {
    A.progress('mq05'); A.clear();
    await FS.aboard(M, A, 'ferry_deck');
    // ride along until the ferry has cast off and is out over the gap
    const q0 = { ...A.site('ferry_deck') };
    await M.until(() => { const q = A.site('ferry_deck'); return Math.hypot(q.x - q0.x, q.z - q0.z) > 60; }, 3600);
    M.cam({ yaw: 1.2, pitch: -0.1, dist: 1.6 });
    await M.secs(1);
  }),
  FT('riding-old-mossback', 'Riding Old Mossback', async (M, A) => {
    A.progress('mq07', 1); A.clear();
    const q = A.site('mossback');
    A.place(q.x, q.z, 0, null, q.y + 40);
    await M.secs(1);
    M.cam({ yaw: A.g.player.yaw + 2.6, pitch: -0.18, dist: 2 });
    await M.secs(1.5);
  }),
  FT('boarding-the-gull', 'On the Cinder Gull\'s deck', async (M, A) => {
    A.progress('mq09'); A.clear();
    await M.until(() => A.site('gull_deck').y > 300, 900);
    await M.secs(2);
    const q = A.site('gull_deck');
    A.place(q.x, q.z, 0, q.y + 0.3);
    await M.secs(0.5);
    M.cam({ yaw: 2.4, pitch: -0.08, dist: 1.5 });
    await M.secs(1.2);
  }),
  FT('casting-off', 'Kitewick casts off', async (M, A) => {
    A.progress('mq08', 2); A.clear();
    const k = A.g.zone.kitewick;
    const s = A.site('kitewick_square');
    A.place(s.x + 2, s.z + 4, 0, null, DECK);
    k.launch('handoff', 'high');
    k.takeLine();
    M.cam({ pos: [-40, 282, 84], at: () => { const n = k.node.position; return [n.x, n.y + 10, n.z]; }, fov: 55 });
    await M.until(() => k.state.unfurl >= 1 && k.node.position.y > 262, 1200);
    await M.secs(0.5);
  }),
  FT('wind-shrine', 'Attuning a wind shrine', async (M, A) => {
    A.progress('mq05'); A.clear();
    const it = A.g.sites.interactable('windshrine_lanternwood');
    FS.near(A, it.pos, 4, -2.6);
    await M.secs(0.5);
    A.g.director.use(it);
    await M.frames(20);
  }, { keep: true }),
  FT('wind-chime', 'A wind chime to find', async (M, A) => {
    A.progress('mq05'); A.clear();
    await FS.show(M, A, FS.collectible(A, 'chime_3').pos, -1.2, { up: 1.5 });
  }),
  FT('treasure-cache', 'A treasure cache', async (M, A) => {
    A.progress('mq05'); A.clear();
    await FS.show(M, A, FS.collectible(A, 'cache_1').pos, -1.2);
  }),
  FT('vista', 'A vista point', async (M, A) => {
    A.progress('mq05'); A.clear();
    await FS.show(M, A, FS.collectible(A, 'vista_3').pos, -1.2, { up: 3, side: 6 });
  }),
  FT('level-up', 'A level gained', async (M, A) => {
    A.progress('mq05'); A.clear();
    await MS.vista(M, A, -104, 24, -110, 12, { from: DECK, dist: 1, pitch: -0.08 });
    A.g.rpg.dev.addXp(700);
    await M.secs(0.8);
  }, { keep: true }),
  FT('merchant-balloon', 'The merchant balloon happening', async (M, A) => {
    A.progress('mq05'); A.clear();
    A.place(-74, 30, MS.ang(-74, 30, -87, 46), null, DECK);
    await M.frames(4);
    A.hideClutter();
    A.g.director.startHappening('merchant_balloon');
    // a lens over the wharf on the balloon as it comes down
    M.cam({ pos: [-62, 262, 18], at: () => { const b = A.site('merchant_balloon'); return [b.x, b.y - 2, b.z]; }, fov: 55 });
    await M.secs(3.5);
    A.hideClutter();
  }, { keep: true }),
  FT('starfall', 'The starfall happening', async (M, A) => {
    A.progress('mq05'); A.clear();
    A.place(-72, 22, MS.ang(-72, 22, -110, 20), null, DECK);
    await M.frames(4);
    A.hideClutter();
    A.g.director.startHappening('starfall');
    M.cam({ yaw: MS.ang(-72, 22, -110, 20), pitch: 0.3, dist: 1.4 });
    await M.secs(4);
  }, { keep: true }),
  FT('kite-raid', 'The kite raid happening', async (M, A) => {
    // V2's raid comes for the Anchorhold ferry at its Kitewick pier: the hero aboard, the game's own raiders
    A.progress('mq05'); A.god(true); A.clear();
    await FS.aboard(M, A, 'ferry_deck');
    A.hideClutter();
    A._allowAdd = true;
    A.g.director.startHappening('kite_raid');
    const near = () => A.g.combat.enemies.filter((m) => m.alive && /raider/.test(m.defId) && m.pos.distanceTo(A.g.player.pos) < 14);
    await M.until(() => near().length >= 2, 900);
    A._allowAdd = false;
    const c = near(), p = A.g.player.pos;
    const cx = c.reduce((s, m) => s + m.pos.x, 0) / Math.max(1, c.length), cz = c.reduce((s, m) => s + m.pos.z, 0) / Math.max(1, c.length);
    M.cam({ yaw: Math.atan2(cx - p.x, cz - p.z) + 0.3, pitch: 0.1, dist: 1.6 });
    await M.secs(0.6);
  }, { keep: true }),
  FT('mossback-sings', 'Old Mossback sings', async (M, A) => {
    A.progress('mq07'); A.clear();
    A.place(-72, 22, 0, null, DECK);
    await M.frames(4);
    A.hideClutter();
    A.g.director.startHappening('mossback_song');
    // a lens over the hero's shoulder on Old Mossback wherever he swims
    const p = A.g.player.pos, h = [p.x, p.y + 3, p.z];
    M.cam({ pos: () => { const q = A.site('mossback'), d = Math.hypot(q.x - h[0], q.z - h[2]) || 1; return [h[0] - ((q.x - h[0]) / d) * 4, h[1], h[2] - ((q.z - h[2]) / d) * 4]; }, at: () => { const q = A.site('mossback'); return [q.x, q.y, q.z]; }, fov: 50 });
    await M.secs(3);
  }, { keep: true }),
  FT('gale-ring', 'The Gale Ring wind rivers', async (M, A) => {
    A.progress('mq08'); A.clear();
    FS.riverAt(A, 'gale_ring_1', 0.35);
    M.cam({ yaw: A.g.player.boardYaw - 0.6, pitch: -0.15, dist: 1.6 });
    await M.secs(1.6);
  }),
  FT('gale-road', 'The Gale Road to the Storm Crown', async (M, A) => {
    A.progress('mq10'); A.clear();
    FS.riverAt(A, 'gale_road', 0.5);
    M.cam({ yaw: A.g.player.boardYaw + 0.4, pitch: -0.1, dist: 1.6 });
    await M.secs(1.6);
  }),
  FT('rootvault-vent', 'Down the Rootvault\'s vents', async (M, A) => {
    A.progress('mq05'); A.clear();
    A.place(30, 67, Math.PI, null, 262);
    await M.secs(1.4);
    M.cam({ yaw: Math.PI, pitch: -0.6, dist: 1.4 });
    await M.secs(0.6);
  }),
  // ================================================================ combat
  CB('the-ram', 'The ram on the shoulder', ['goat'], [-159, 6], { quest: 'mq01', step: 1, yaw: MS.ang(-159, 6, -153, 9), from: 262, r: 6, level: 1, turn: 0.35, pitch: -0.1, dist: 0.5, wait: 1.0, swings: 1 }),
  CB('cragrams', 'Cragrams on Goatfell', ['goat', 'goat', 'goat'], [-166, -80], { yaw: -1.3, from: 290, turn: 0.35, r: 4 }),
  CB('zephyrlings', 'Zephyrlings in the orchards', ['wisp', 'wisp', 'wisp'], [-188, 3], { yaw: -1.3, from: 270, pitch: 0.02 }),
  CB('kite-raiders', 'Kite raiders over the Windfall', ['kite_raider', 'kite_raider'], [14, -62], { yaw: -0.6, from: 300, pitch: 0.05, r: 7 }),
  { id: 'combat/gull-crew', title: 'The Gull\'s crew on her main deck',
    async setup(M, A) {
      // the main quest at "The main deck": the game spawns the deck crew round the hero
      A.progress('mq09', 1);
      A.god(true);
      A.clear();
      A._allowAdd = true;
      await M.until(() => A.site('gull_deck').y > 300, 900);
      await M.secs(2);
      const q = A.site('gull_deck');
      A.place(q.x, q.z, 0, q.y + 0.3);
      const crew = () => A.g.combat.enemies.filter((m) => m.alive && m.pos.distanceTo(A.g.player.pos) < 16);
      await M.until(() => crew().length >= 3, 600);
      A._allowAdd = false;
      await M.secs(1);
      // stand off the crew's middle and face it, so they are in front of the hero, not behind the lens
      const c = crew(), p = A.g.player.pos;
      const cx = c.reduce((s, m) => s + m.pos.x, 0) / c.length, cz = c.reduce((s, m) => s + m.pos.z, 0) / c.length;
      const yaw = Math.atan2(cx - p.x, cz - p.z);
      A.place(cx - Math.sin(yaw) * 7, cz - Math.cos(yaw) * 7, yaw, A.site('gull_deck').y + 0.3);
      M.cam({ yaw: yaw + 0.25, pitch: -0.12, dist: 1.4 });
      await M.secs(0.6);
      await HS.swing(M, A, 1, 14);
    },
    what: (CC['gull-crew'] || [])[0] || '', where: (CC['gull-crew'] || [])[1] || '', why: (CC['gull-crew'] || [])[2] || '' },
  CB('gull-brute', 'A Gull Brute', ['brute'], [60, 72], { yaw: 0, quest: 'mq08', from: 370, r: 6 }),
  CB('driftrays', 'Driftrays over Highmeadow', ['skyray', 'skyray'], [-14, -24], { yaw: -1.2, quest: 'mq08', from: 350, pitch: 0.05, r: 9, up: 4, spread: 0.5, turn: 0.2, dist: 2, engaged: false, wait: 0.8, swings: 1 }),
  CB('gloomwings', 'Gloomwings at the Sunken Belfry', ['gloomwing', 'gloomwing', 'gloomwing'], [100, 100], { yaw: -0.8, from: 125, pitch: 0.04 }),
  CB('rootlings', 'Rootlings on the Mushroom Terraces', ['rootling', 'rootling', 'rootling'], [-60, -100], { yaw: -1.2, from: 190 }),
  CB('keel-sentinel', 'A Keel Sentinel in the Rootvault', ['sentinel'], [26, 42], { yaw: 0.8, from: 240, r: 6 }),
  CB('stormcrows', 'Stormcrows at Crow\'s Perch', ['stormcrow', 'stormcrow'], [-14, -24], { yaw: -1.2, quest: 'mq08', from: 350, pitch: 0.16, r: 9, turn: 0.2, engaged: false, wait: 0.3, swings: 1, dist: 1.3, l: { pitch: 0.04, dist: 2.2 }, d: { pitch: 0.04, dist: 2.2 } }),
  CB('old-butterhorn', 'Old Butterhorn', ['elite_butterhorn'], [-166, -80], { yaw: -1.3, from: 290, r: 9, turn: 0.7, wait: 0.5, swings: 1, p: { turn: 0.55, dist: 2.5, pitch: -0.32 } }),
  CB('whistling-meg', 'Whistling Meg', ['elite_meg'], [-80, 124], { yaw: -1.2, from: 270, pitch: 0.04, r: 6 }),
  CB('red-jory', 'Red Jory', ['elite_jory'], [146, -84], { yaw: -1.3, from: 175, pitch: 0.08, r: 9, turn: 0.5, l: { turn: 0.85 }, d: { turn: 0.85 } }),
  CB('the-tollkeeper', 'The Tollkeeper', ['elite_tollkeeper'], [26, 42], { yaw: 0.8, from: 210, r: 6, quest: 'mq08' }),
  CB('mother-gloom', 'Mother Gloom', ['elite_mothergloom'], [100, 100], { yaw: -0.8, from: 125, pitch: 0.06, r: 7 }),
  CB('sunscale', 'Sunscale', ['elite_sunscale'], [-14, -24], { yaw: -1.2, quest: 'mq08', from: 350, pitch: 0.06, r: 8 }),
  CB('gunnery-sergeant-pell', 'Gunnery Sergeant Pell', ['elite_pell'], [60, 72], { yaw: 0, quest: 'mq08', from: 370, r: 7 }),
  CB('skyrender', 'Skyrender', ['elite_skyrender'], [-14, -24], { yaw: -1.2, quest: 'mq09', from: 350, pitch: 0.18, r: 12, turn: 0.2, engaged: false, wait: 0.3, swings: 1, dist: 1.3, l: { pitch: 0.06, dist: 2.2 }, d: { pitch: 0.06, dist: 2.2 } }),
  CB('emberjaw', 'Emberjaw', ['elite_ember'], [80, -80], { yaw: -1.2, quest: 'mq09', from: 400, r: 7 }),
  CB('galecaller', 'Galecaller', ['elite_gale'], [-78, -72], { yaw: -1.2, quest: 'mq09', from: 420, pitch: 0.16, r: 10, turn: 0.2, engaged: false, wait: 0.3, swings: 1, dist: 1.3 }),
  CB('the-echoing-warden', 'The Echoing Warden', ['elite_echo'], [-70, 92], { yaw: -1.2, quest: 'mq09', from: 440, r: 7 }),
  CB('the-keelwarden', 'The Keelwarden', ['boss_keelwarden'], [21, 37], { yaw: Math.PI / 4, from: 150, r: 11, boss: true, level: 6, act: 'skill', quest: 'mq05', turn: 0, pitch: -0.08 }),
  { id: 'combat/bosun-grask', title: 'Bosun Grask Ironlung',
    async setup(M, A) {
      // the game's own boss spawn: the main quest at "The bosun", the hero dropped into the hold
      A.progress('mq09', 3);
      A.god(true);
      A.clear();
      A._allowAdd = true;
      // the Gull rises from below the clouds when she is revealed; board her once she is up
      await M.until(() => A.site('gull_hold').y > 300, 900);
      await M.secs(2);
      const q = A.site('gull_hold');
      A.place(q.x, q.z, 0, q.y + 0.3);
      const grask = () => A.g.combat.enemies.find((m) => m.defId === 'boss_grask' && m.alive);
      await M.until(() => grask(), 600);
      A._allowAdd = false;
      for (const m of A.g.combat.enemies) if (m.defId !== 'boss_grask') { m.removed = true; m.alive = false; }
      const face = () => { const b = grask(), p = A.g.player.pos; return b ? Math.atan2(b.pos.x - p.x, b.pos.z - p.z) : 0; };
      M.cam({ yaw: face(), pitch: -0.08, dist: 1 });
      await M.secs(1.5);
      M.cam({ yaw: face() + 0.3, pitch: -0.08, dist: 1 });
      if (!A.g.director.boss && grask()) A.g.director.boss = grask();
      await HS.swing(M, A, 2, 14);
    },
    what: (CC['bosun-grask'] || [])[0] || '', where: (CC['bosun-grask'] || [])[1] || '', why: (CC['bosun-grask'] || [])[2] || '' },
  CB('captain-vane-harrow', 'Captain Vane Harrow', ['boss_vane'], [-8, -22], { yaw: 0.6, from: 490, boss: true, level: 12, quest: 'mq10', r: 10, engaged: false, wait: 0.6, turn: 0.45, dist: 1.6, pitch: -0.08, swings: 0 }),
  CB('zephra', 'Zephra, the Chained Gale', ['boss_zephra'], [-8, -22], { yaw: 0.6, from: 490, level: 12, quest: 'mq10', r: 18, pitch: 0.3, dist: 1.4, turn: 0.2 }),
  CB('the-gust', 'The gust: the fan\'s skill', ['goat', 'goat', 'goat'], [-166, -80], { yaw: -1.3, from: 290, r: 4, act: 'skill', after: 12 }),
  CB('glaive', 'A glaive\'s whirl', ['rootling', 'rootling', 'rootling'], [-60, -100], { yaw: -1.2, from: 190, r: 3.5, gear: ['glaive_keel'], act: 'skill', after: 20 }),
  CB('maul', 'A maul\'s slam', ['goat', 'goat', 'goat'], [-166, -80], { yaw: -1.3, from: 290, r: 3.5, gear: ['maul_anchor'], act: 'skill', after: 34 }),
  CB('crossbow', 'A crossbow bolt', ['kite_raider'], [14, -62], { yaw: -0.6, from: 300, r: 12, act: 'shoot', gap: 8 }),
  CB('hawk-launcher', 'The hawk launcher', ['goat', 'goat'], [-166, -80], { yaw: -1.3, from: 290, r: 12, gear: ['hawk_silkwing'], act: 'shoot', gap: 5 }),
  CB('flintlock', 'A flintlock shot', ['deckhand'], [60, 72], { yaw: 0, quest: 'mq08', from: 370, r: 10, gear: ['pistol_sergeant'], act: 'shoot', gap: 3 }),
  // ================================================================ the HUD
  HU('explore', 'Exploring on foot', async (M, A) => { await HS.town(M, A); }, ["The everyday HUD on foot in Kitewick's market: level badge, health and stamina bars, the quest tracker (\"The Keel Chime\": fly to Anchorhold, then the route's next step), a distance marker for it, the round minimap, menu buttons and the marks counter; on touch a move stick and the action buttons (fan, gust, dodge, jump, swap, board, tonic); on desktop an action bar along the bottom.", "Kitewick's market, by the post and Fennick Fans, main quest at \"The Keel Chime\" (level 5).", "One DOM, three layouts (Hud.relayout in src/hud/hud.ts): portrait and landscape for touch, 'desk' for keyboard and mouse. V2's tracker names each crossing of the route in turn."]),
  HU('board', 'On the board, in a wind river', async (M, A) => {
    A.progress('mq05');
    A.clear();
    FS.riverAt(A, 'kite_run', 0.6);
    M.cam({ yaw: A.g.player.boardYaw, pitch: -0.14, dist: 1.2 });
    await M.secs(1.6);
  }, ["The hero on the board riding the Kite Run wind river, seen from behind on its later stretch toward the Windfall: speed in metres a second under the health bar, the board button lit, the dash button showing its wind charge, the tracker's next step.", "The Kite Run, 60% along it from Kitewick toward the Windfall (kite_run in src/world/zoneRoad.ts).", "Flying is the zone's core verb (ZONE-DESCRIPTION.md, Movement): the HUD swaps its buttons for the board's (Hud.update, mode 'board')."]),
  HU('dive', 'Falling: the dive', async (M, A) => {
    A.progress('mq05');
    A.clear();
    A.place(-40, -170, 0, 330);
    A.g.player.vel.set(0, -5, 2);
    await M.secs(2.6);
  }, ["Falling: the dive, speed lines and blur round the screen edge, the islands below rushing up, the speed readout and the board button turned to its catch.", "Dropped from (-40, 330, -170) over the road isles.", "\"Falling is the danger\" (ZONE-DESCRIPTION.md): in a dive you can catch the board before the clouds (Player 'dive' mode in src/player/player.ts)."]),
  HU('crossbow-aim', 'The crossbow drawn, first person', async (M, A) => {
    await HS.fight(M, A, ['goat', 'goat'], [-150, -66], { swing: false, r: 12, turn: 0 });
    await A.tap('swap', M);
    await M.secs(0.6);
    A.hold('aim', true);
    await M.secs(0.6);
  }, ["The crossbow drawn: the view goes first person, the Bellows Crossbow fills the bottom of the frame with its brass gauge and sight, a Cragram's plate across the meadow, the aim and fire buttons in place of the fan.", "Goatfell Meadows.", "Ranged weapons play first person (src/player/player.ts; makeCrossbow in src/entities/weapons.ts); V2 rehearses the aim at Corwin's dock before Zephra's collars."]),
  HU('combat', 'In a fight', async (M, A) => { await HS.fight(M, A, ['goat', 'goat', 'goat_rare'], [-166, -80], { yaw: -1.3, from: 290 }); }, ["A fight: the hero mid-swing with the fan among Cragrams with name plates and levels, one a gold-named Goldhorn Cragram (a rare) whose plate also tops the screen, damage numbers floating up.", "Goatfell Meadows (-166, 265, -80).", "Enemy plates, damage numbers and the rare's gold name (src/hud/hud.ts; goat and goat_rare in src/game/data/enemies.ts)."]),
  HU('boss', 'A boss fight', async (M, A) => {
    A.progress('mq05', 3);
    A.god(true);
    A.clear();
    const h = A.site('rootvault_heart');
    A.place(h.x - 9, h.z - 9, MS.ang(h.x - 9, h.z - 9, h.x, h.z), null, h.y + 8);
    await M.frames(4);
    const b = A.spawn('boss_keelwarden', h.x + 2, h.z + 2, { level: 6, from: h.y + 8 });
    M.cam({ yaw: MS.ang(h.x - 9, h.z - 9, h.x, h.z), pitch: -0.1, dist: 1 });
    await M.secs(3);
    // the boss bar follows director.boss, which the game sets on the boss's first phase
    if (!A.g.director.boss) A.g.director.boss = b;
    await HS.swing(M, A, 1);
  }, ["A boss fight: the Keelwarden, a mossy stone golem with crystal spikes and a glowing core, faces the hero on the rune floor; its name and bar sit across the top, and the tracker reads \"Defeat the Keelwarden. Turn the vane to expose its side.\"", "Heart of the Keel (30, 136, 46), main quest at \"The Keel Chime\".", "Bosses get their own bar (Hud.updateBoss in src/hud/hud.ts follows director.boss); V2's tracker states the boss's trick in a line (mq05)."]),
  HU('dialogue', 'A conversation', async (M, A) => {
    A.progress('mq05');
    A.clear();
    A.place(-104, 20, MS.ang(-104, 20, -107, 23), null, DECK);
    await M.secs(0.5);
    A.g.rpg.dialog.open('maren');
    await M.secs(3);
  }, ["A conversation: Reeve Maren Tole of Kitewick close up in the square with her belled staff, her name and title and her line in the box at the bottom (\"Warden! Sit, sit. Well, stand, then.\"), the action buttons hidden.", "Kitewick square, talking to Maren at (-107, 258, 23).", "NPC dialogue (src/game/rpg/dialog.ts; Maren in src/game/data/npcs.ts); V2 frames the speaker in a close shot."], { keep: true }),
  HU('shop', 'Trading with the fan-maker', async (M, A) => { await HS.town(M, A); A.openPanel('shop', 'ilse'); await M.secs(0.8); }, ["Ilse's shop, Fennick Fans: Buy, Sell and Buy back tabs, the stock with prices and levels, a glaive still locked to a later level; in landscape and desktop a detail pane turns the Paperbark Fan and compares it with the Galewing Fan equipped.", "Kitewick, the fan-maker's stall (shop 'ilse' in src/game/data/shops.ts).", "Shops are one of the panels of src/hud/menus.ts (menus.open('shop'))."], { keep: true }),
  HU('bounty-board', 'The bounty board', async (M, A) => { await HS.town(M, A); A.openPanel('bounty'); await M.secs(0.8); }, ["The bounty board: Wick's line at the top (\"Proof, Warden. I pay for proof.\"), Wick's Twelve 0/12, and parchment cards for culls and hunts, each with quarry, place, reward in marks and xp and a Take the bounty button.", "Kitewick, Wick's board (-98, 258, 28).", "Bounties (BOUNTIES in src/game/data/quests.ts, src/game/rpg/bounties.ts) on the 'bounty' panel of src/hud/menus.ts."], { keep: true }),
  ...['bag', 'char', 'quests', 'map', 'settings', 'reach'].map((n) => HU(n, HT[n], async (M, A) => { await HS.town(M, A); A.openPanel(n); await M.secs(0.8); }, HC[n], { keep: true })),
  HU('title', 'The title card', async (M, A) => { await M.secs(4); }, ["The title card: the Sky Reach name in gold, the tag line \"The wind has been stolen. Ride out and bring it home.\", Begin your journey, and Oda's red and gold kite flying over Westgate behind it, with \"Drag to fly the kite\" on touch.", "The page with no ?fresh or ?continue.", "The game's front door (showTitle in src/hud/title.ts, src/main.ts): V2 starts on the kite you learn to fly."], { titleCard: true, keep: true }),
  HU('discovery', 'Arriving somewhere new', async (M, A) => {
    A.progress('mq05');
    A.clear();
    A.place(-48, -64, MS.ang(-48, -64, 10, -78));
    await M.secs(0.3);
    A.g.hud.place('The Windfall', 'The Road Isles', true);
    await M.secs(1.2);
  }, ["Arriving somewhere new: the \"Discovered: The Road Isles\" banner names The Windfall across the top, while the hero glides down toward it.", "Over the Windfall (22, 270, -72), called with hud.place as the game does on a first visit.", "Place banners name each island the first time you reach it (Hud.place in src/hud/hud.ts; PLACE_NAMES in src/world/names.ts)."], { keep: true }),
  HU('quest-complete', 'A quest completed', async (M, A) => {
    A.progress('mq05');
    A.clear();
    await HS.town(M, A);
    A.g.hud.announce('Quest complete', 'The Wind Is a Road');
    await M.secs(1.2);
  }, ["A quest completed: the \"Quest complete: The Wind Is a Road\" banner across the top of the frame in Kitewick's market.", "Kitewick square; the banner is the one hud.announce shows when a quest ends.", "Quest ends get the big banner (Hud.announce in src/hud/hud.ts)."], { keep: true }),
  HU('respawn', 'Caught by the clouds', async (M, A) => {
    A.progress('mq05');
    A.clear();
    A.place(-40, -170, 0, 60);
    A.g.player.vel.set(0, -30, 0);
    await M.until(() => document.querySelector('.veil.show'), 600);
    await M.secs(0.8);
  }, ["Caught by the clouds: the veil over the frame with \"The clouds caught you\" and the place you are set back at, Westgate Rest, the hero on her last safe island behind it.", "After a fall into the cloud sea under the road isles.", "\"A long, long fall under every edge\" ends here: the clouds catch you and the wind carries you back; reaching the cloud sea costs marks (beginRespawn in src/game/director/index.ts)."], { keep: true }),
  HU('victory', 'The ending', async (M, A) => {
    A.progress('mq10', 3);
    A.clear();
    const c = A.isle('storm_crown');
    A.place(c.x, c.z + 10, Math.PI, null, c.y + 30);
    A.g.rpg.dev.completeQuest('mq10');
    await M.until(() => document.querySelector('.tt.end'), 900);
    await M.secs(1.5);
  }, ["The ending: \"The winds return\", the closing lines (\"Below the bridges, Old Mossback sings. Above them, Zephra flies free ... Oda's already lining up for another go.\"), the stat grid (level reached, quests completed, places discovered, wind chimes, marks) and Keep exploring.", "On the Storm Crown, the last main quest completed with the game's own rpg.dev.completeQuest.", "The game's end screen (showEnding and endingStats in src/hud/title.ts); in play it follows the flight home and Oda's last ride (mq10)."], { keep: true }),
];

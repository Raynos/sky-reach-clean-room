// The clip list for docs/media/clips: same shape as shots.js plus secs, act(M, A) (runs while
// recording, two simulation frames per video frame at 30 fps) and poster. shots.js is loaded
// first in the same scope, so CB, FS, HS, MS, onSite and gullCam come from there.
//
// Clips let the game's own camera follow (M.camFree) unless they hold a lens. Everything the
// game runs on its frame clock; nothing here leans on the play-test bot or on timers.

/** a clip: `setup` stages, `act` runs on camera; cap [what, where, why] */
const CL = (name, title, secs, setup, act, cap, o = {}) => ({
  id: 'clips/' + name, title, secs, views: o.views ?? ['p'], poster: o.poster, keep: o.keep, crf: o.crf,
  async setup(M, A) { await setup(M, A); },
  act,
  what: cap[0], where: cap[1], why: cap[2],
});
/** a combat clip: CB's staging with no action of its own; act runs on camera */
const CLB = (name, title, secs, kinds, at, o, act, cap) => {
  const base = CB(name, title, kinds, at, { ...o, act: async () => {} });
  return CL(name, title, secs, (M, A) => base.setup(M, A), act, cap, o);
};
const wait = (secs) => async (M) => { await M.secs(secs); };
const swings = (rounds, then) => async (M, A) => {
  for (let i = 0; i < rounds; i++) { await HS.swing(M, A, 3, 12); await A.tap('dodge', M); await M.secs(0.3); }
  if (then) await then(M, A);
};

const MEDIA_CLIPS = [
  // ---------------------------------------------------------------- getting around
  CL('the-kite-run', 'Riding the Kite Run', 8, async (M, A) => {
    A.progress('mq05'); A.clear();
    FS.riverAt(A, 'kite_run', 0.05);
    M.camFree();
    await M.secs(0.3);
  }, wait(8),
  ['Eight seconds on the board down the Kite Run: the wind river carries the hero off Kitewick, out over the gap and along toward the Windfall, ribbons of wind streaming past.', 'The Kite Run, from Kitewick toward the Windfall.', 'Wind rivers are the zone\'s roads, and in V2 the first one is where Brisa tries the road you leave (ZONE-DESCRIPTION.md, Movement; kite_run in src/world/zoneRoad.ts).'], { views: ['p', 'l'] }),
  CL('glow-bridge-crossing', 'Across a glow bridge', 6, async (M, A) => {
    A.progress('mq05'); A.clear();
    A.board(-93, 252.5, 60, MS.ang(-93, 60, -91, 90), 12);
    A.stick({ x: 0, y: 1 });
    M.cam({ yaw: MS.ang(-93, 60, -91, 90) + 0.7, pitch: -0.14, dist: 1.6 });
    await M.secs(0.2);
  }, async (M, A) => { await M.secs(6); A.stick(null); },
  ['The hero boards off Kitewick\'s rim onto the cyan glow bridge and rides it across the gap to Lanternwood.', 'The glow bridge Kitewick to Lanternwood (-93, 251, 63) to (-91, 246, 90).', '"Glowing bridges carry only the board" (ZONE-DESCRIPTION.md; way kind \'glow\' in src/world/ways.ts).']),
  CL('gust-vent', 'Launched by a gust vent', 8, async (M, A) => {
    A.progress('mq05'); A.clear();
    const w = FS.way(A, 'vent:kitewick-goatfell').from.pos;
    A.place(w.x + 5, w.z + 4, MS.ang(w.x + 5, w.z + 4, w.x, w.z), null, w.y + 6);
    M.camFree();
    await M.secs(0.3);
  }, async (M, A) => { A.stick({ x: 0, y: 1 }); await M.secs(1); A.stick(null); await M.secs(7); },
  ['The hero walks onto the gust vent at Kitewick\'s north rim and is thrown high, sailing over the gap to Goatfell Meadows.', 'The Kitewick to Goatfell vent (-124, 254, -21).', '"Gust vents launch you up" (ZONE-DESCRIPTION.md, Movement; vent:kitewick-goatfell in src/world/zoneRoad.ts).']),
  CL('windfall-updraft', 'Up the Windfall updraft', 7, async (M, A) => {
    A.progress('mq05'); A.clear();
    const w = FS.way(A, 'windfall_updraft').from.pos;
    A.place(w.x + 4, w.z + 4, MS.ang(w.x + 4, w.z + 4, w.x, w.z), null, w.y + 6);
    M.cam({ yaw: -2.4, pitch: 0.05, dist: 1.6 });
    await M.secs(0.2);
  }, async (M, A) => { A.stick({ x: 0, y: 1 }); await M.secs(0.8); A.stick(null); await M.secs(6.2); },
  ['The hero steps into the Windfall\'s updraft and rides it up off the mound, the road isles dropping away, while Old Mossback happens to swim past behind her.', 'The Windfall updraft (37, 271, -77).', '"Updrafts throw you high" (ZONE-DESCRIPTION.md; windfall_updraft in src/world/zoneRoad.ts).']),
  CL('the-great-updraft', 'Riding the Great Updraft', 8, async (M, A) => {
    A.progress('mq07'); A.clear();
    A.board(104, 130, 108, 0, 4);
    M.cam({ yaw: 0.8, pitch: -0.45, dist: 1.8 });
    await M.secs(0.3);
  }, wait(8),
  ['Eight seconds up the Great Updraft on the board: the column of wind lifts the hero from the Underglow past the keels of the road isles.', 'Over the Sunken Belfry (106, 98..372, 106), main quest at "Riding Old Mossback".', 'The longest updraft, the way up to Old Mossback (great_updraft in src/world/zoneDeep.ts).']),
  CL('dive-and-catch', 'A dive and a catch', 8, async (M, A) => {
    A.progress('mq05'); A.clear();
    A.place(-40, -170, 0, 340);
    M.camFree();
    await M.secs(0.1);
  }, async (M, A) => { await M.secs(2.6); await A.tap('board', M, 3); A.stick({ x: 0, y: 1 }); await M.secs(5); A.stick(null); },
  ['The hero drops off into the sky, dives head first toward the road isles, then calls her board mid-fall and pulls out into a glide.', 'Over the road isles from (-40, 340, -170).', '"Falling is the danger ... catch your board in the air" (ZONE-DESCRIPTION.md, Movement; the dive and catch in src/player/player.ts).']),
  CL('windskiff', 'Flying the windskiff', 8, async (M, A) => {
    A.progress('mq05'); A.clear();
    const it = A.g.sites.interactable('skiff_0');
    const q = it.anchor ? it.anchor.position : it.pos;
    A.place(q.x + 2, q.z + 2, 0, null, q.y + 6);
    await M.frames(4);
    A.g.director.use(it);
    M.camFree();
    await M.secs(0.3);
  }, async (M, A) => { A.stick({ x: 0, y: 1 }); await M.secs(4); A.stick({ x: 0.5, y: 1 }); await M.secs(4); A.stick(null); },
  ['The hero takes the windskiff off Kitewick\'s wharf and flies it first person, low over the meadows toward Anchorhold.', 'Skiff 0 at Kitewick\'s wharf (-38, 252, 12).', 'A flyer for anywhere under the Heights; V2 keeps a skiff as a way back to the town wherever it has flown (src/world/zoneExtras.ts; docs/V2-FULL-REMAKE-PLAN.md, No forced tour).']),
  CL('the-gale-ring', 'The Gale Ring', 8, async (M, A) => {
    A.progress('mq08'); A.clear();
    FS.riverAt(A, 'gale_ring_1', 0.2);
    A.stick({ x: 0, y: 1 });
    M.camFree();
    await M.secs(0.3);
  }, async (M, A) => { await M.secs(8); A.stick(null); },
  ['The board in the Gale Ring high in the Gale Heights: the wind river sweeps the hero between the high isles over the cloud sea, Old Mossback swimming by below near the end.', 'Gale Ring leg 1, Heights Dock to the Shrine of Embers.', 'Wilder the higher you climb (ZONE-DESCRIPTION.md); HEIGHT_LEGS in src/world/layout.ts.'], { views: ['p', 'l'] }),
  CL('the-gale-road', 'Up the Gale Road', 8, async (M, A) => {
    A.progress('mq10'); A.clear();
    FS.riverAt(A, 'gale_road', 0.3);
    A.stick({ x: 0, y: 1 });
    M.camFree();
    await M.secs(0.3);
  }, async (M, A) => { await M.secs(8); A.stick(null); },
  ['The Gale Road: the last wind river climbing past the high isles toward the Storm Crown at the top of the cube, the Stormwall\'s wind lines streaming past.', 'The Gale Road from the Shrine of Gales, main quest at "The Storm Crown".', 'The road the main quest opens to the final fight (gale_road in src/world/zoneCrown.ts).']),
  CL('into-the-rootvault', 'Into the Rootvault', 8, async (M, A) => {
    A.progress('mq05'); A.clear();
    A.place(30, 72, Math.PI, null, 262);
    M.camFree();
    await M.secs(0.3);
  }, async (M, A) => { A.stick({ x: 0, y: 1 }); await M.secs(1); A.stick(null); await M.secs(7); },
  ['The hero walks through the Rootvault door and drops down the vent into the keel of Anchorhold, landing on the first gallery\'s rune floor.', 'The Rootvault door (30, 250, 67) to the first gallery (30, 224, 46).', 'The dungeon in an island\'s keel (ZONE-DESCRIPTION.md; vent:anchorhold-rootvault_g1 in src/world/zoneDeep.ts).']),
  // ---------------------------------------------------------------- the movers
  CL('old-mossback-passes', 'Old Mossback passes', 8, async (M, A) => {
    A.progress('mq07'); A.clear();
    const q = A.site('mossback');
    A.place(q.x, q.z, 0, null, q.y + 40);
    M.cam({ pos: () => { const s = A.site('mossback'); return [s.x + 80, s.y + 6, s.z + 70]; }, at: () => { const s = A.site('mossback'); return [s.x, s.y - 8, s.z]; }, fov: 50 });
    await M.secs(0.5);
  }, wait(8),
  ['Old Mossback swimming through the sky with his meadow isle on his back, the lens riding beside him as islands slide past behind.', 'On his loop round the middle of the cube (leviathanPath in src/world/layout.ts).', '"Something huge swims through the sky with an island on its back" (ZONE-DESCRIPTION.md; src/world/zoneMovers.ts).'], { views: ['l'] }),
  CL('the-cinder-gull-under-sail', 'The Cinder Gull under sail', 8, async (M, A) => {
    A.progress('mq09'); A.clear();
    await onCrown(M, A);
    await M.until(() => A.site('gull_deck').y > 300, 900);
    const [pos, at] = gullCam(60, 30, 10)(A);
    M.cam({ pos, at, fov: 50 });
    await M.secs(1);
  }, wait(8),
  ['The Cinder Gull sailing her circle round the Storm Crown, red batwing sails and lanterns, the lens keeping pace off her side.', 'Circling the Storm Crown (gullPath in src/world/layout.ts), main quest at "The Cinder Gull".', 'The flying dungeon (ZONE-DESCRIPTION.md; src/world/zoneCrown.ts).'], { views: ['l'] }),
  // ---------------------------------------------------------------- combat
  CLB('fan-and-gust', 'The fan and its gust', 8, ['goat', 'goat', 'goat'], [-166, -80], { yaw: -1.3, from: 290, r: 4, turn: 0.35, wait: 0.3 },
    swings(2, async (M, A) => { await A.tap('skill', M, 3); await M.secs(2); }),
    ['Two strings of fan swings and a dodge among three Cragrams, then the gust skill blasting them back.', 'Goatfell Meadows (-166, 265, -80). Staged: Cragrams spawned, the hero cannot be hurt.', 'The fan is the hero\'s first weapon and the gust its skill (MELEE.fan in src/player/player.ts).']),
  CLB('the-keelwarden', 'The Keelwarden', 8, ['boss_keelwarden'], [21, 37], { yaw: Math.PI / 4, from: 150, r: 11, boss: true, level: 6, turn: 0, pitch: -0.08, wait: 0.5 },
    swings(2, async (M, A) => { await A.tap('skill', M, 3); await M.secs(2); }),
    ['The Keelwarden lumbering at the hero on the Heart of the Keel\'s rune floor, the hero swinging and dodging, then his slam: his fist fills the lens and throws her far back. Weak: the last seconds face her where she lands, not him; his slam throws her that far even when he is spawned unengaged, so no held lens kept both in frame for eight seconds.', 'Heart of the Keel (30, 136, 46). Staged: the boss spawned, the hero cannot die.', 'The first boss (boss_keelwarden; mq05); in V2 he braces into the wind until you turn the vane to expose his side.']),
  CLB('glaive-whirl', 'A glaive among rootlings', 8, ['rootling', 'rootling', 'rootling', 'rootling'], [-60, -100], { yaw: -1.2, from: 190, r: 4, gear: ['glaive_keel'], wait: 0.3 },
    swings(2, async (M, A) => { await A.tap('skill', M, 3); await M.secs(2); }),
    ['The Keelstone Glaive in use among Rootlings on the Mushroom Terraces: long sweeping strings, a dodge, then the whirl.', 'The Mushroom Terraces (-60, 162, -100). Staged: rootlings spawned, the glaive equipped.', 'Glaives sweep and whirl (MELEE.glaive in src/player/player.ts).']),
  CLB('crossbow-at-raiders', 'The crossbow against kite raiders', 8, ['kite_raider', 'kite_raider'], [14, -62], { yaw: -0.6, from: 300, r: 14, pitch: 0.05, wait: 0.3 },
    async (M, A) => { await A.tap('swap', M); await M.secs(0.4); A.hold('aim', true); for (let i = 0; i < 6; i++) { await A.tap('attack', M, 3); await M.secs(0.9); } A.hold('aim', false); },
    ['First person with the crossbow drawn: bolts loosed at Kite Raiders swooping over the Windfall, one diving in close in front of the sight.', 'The Windfall (14, 270, -62). Staged: raiders spawned.', 'Ranged weapons go first person (makeCrossbow in src/entities/weapons.ts).']),
  CL('bosun-grask', 'Bosun Grask in the hold', 8, async (M, A) => {
    await MEDIA_SHOTS.find((s) => s.id === 'combat/bosun-grask').setup(M, A);
  }, swings(3),
  ['Fighting Bosun Grask Ironlung in the Gull\'s lantern-lit hold: fan strings and dodges, his boss bar dropping.', 'The Cinder Gull\'s hold, main quest at "The bosun"; the game spawns him.', 'The flying dungeon\'s boss (boss_grask; mq09).']),
  CLB('captain-vane-harrow', 'Captain Vane Harrow', 8, ['boss_vane'], [-8, -22], { yaw: 0.6, from: 490, boss: true, level: 12, quest: 'mq10', r: 10, wait: 0.3, turn: 0.45, dist: 1.6 },
    swings(2, async (M, A) => { await A.tap('skill', M, 3); await M.secs(2); }),
    ['The final fight on the Storm Crown: Captain Vane Harrow closing on the hero across the rune floor, strings, dodges and the gust.', 'The Storm Crown arena (-8, 463, -22). Staged: Harrow spawned, the hero cannot be hurt.', 'The last boss: "Harrow owns the rim" (boss_vane; mq10; docs/V2-FULL-REMAKE-PLAN.md, The final exam).']),
  // ---------------------------------------------------------------- happenings
  CL('starfall', 'Starfall', 8, async (M, A) => {
    A.progress('mq05'); A.clear();
    A.place(-72, 22, MS.ang(-72, 22, -110, 20), null, DECK);
    await M.frames(4);
    A.hideClutter();
    A.g.director.startHappening('starfall');
    M.cam({ yaw: MS.ang(-72, 22, -110, 20), pitch: 0.3, dist: 1.4 });
    await M.secs(0.3);
  }, wait(8),
  ['The Starfall happening over Kitewick: its card and timer come up and streaks of windglass fall across the sky over the town\'s east stairs. Weak: the card sits in the middle of the frame for its first seconds.', 'Kitewick\'s east stairs (-72, 258, 22); started with director.startHappening.', 'A happening (starfall in src/game/data/quests.ts).'], { keep: true }),
  // ---------------------------------------------------------------- the town that flies
  CL('kitewick-casts-off', 'Kitewick casts off', 9, async (M, A) => {
    A.progress('mq08', 2); A.clear();
    const s = A.site('kitewick_square');
    A.place(s.x + 2, s.z + 4, 0, null, DECK);
    const k = A.g.zone.kitewick;
    M.cam({ pos: [-40, 282, 84], at: () => { const n = k.node.position; return [n.x, n.y + 10, n.z]; }, fov: 55 });
    await M.secs(0.5);
    A.hideClutter();
  }, async (M, A) => { const k = A.g.zone.kitewick; k.launch('handoff', 'high'); k.takeLine(); await M.secs(9); },
  ['Kitewick casts off: the great kite unfurls over the roofs, the line comes taut, and the whole timber town lifts off its stone island and climbs away into the wind lanes. Weak: the HUD is busy here, with Tam\'s line "Follow the gold thread to the pier" on screen throughout and a talk prompt in the first second.', 'Kitewick (-110, 258, 20), main quest at "Cast off" (mq08); the launch is the game\'s own (zone.kitewick.launch and takeLine), the lens fixed south-east of the town.', 'The heart of V2: "Kitewick is a kite. You\'re holding the line" (docs/V2-FULL-REMAKE-PLAN.md, The launch of Kitewick; src/world/kitewickJourney.ts).'], { views: ['l'] }),
];

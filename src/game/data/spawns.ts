/**
 * Spawn tables for the whole zone, read by the director.
 *
 * Ambient groups are placed by island id: centre = island (x, z) + `off` ×
 * island radius, y from the island's ground (or the island's rim height +
 * `lift` for flyers out in the gaps). Site groups wait for the world layer to
 * register their site and follow it when it moves (ship decks, the
 * leviathan).
 *
 * Spawn ids are what quests and bounties match on (`area` = spawnId prefix,
 * encounter kills = encounter id prefix), so ambient ids never start with an
 * encounter id ('windfall_raid', 'mossback_boarding', 'ferry_escort').
 *
 * Level bands: road (y≈250) L1–4, Underglow (y 40–200) L4–8,
 * Gale Heights (y 300–440) L7–11, Storm Crown L12.
 */

export const DEFAULT_RARE_CHANCE = 0.06;
export const DEFAULT_RESPAWN = 45;
export const ELITE_RESPAWN = 300;

export interface AmbientSpawn {
  /** Spawn group id (= enemy.spawnId). */
  id: string;
  island: string;
  defId: string;
  count: number;
  level: number;
  /** Wander radius in metres. */
  radius: number;
  /** Maximum distance from the group centre for a location-specific fight. */
  leash?: number;
  /** Centre offset in fractions of the island radius (x, z). */
  off?: readonly [number, number];
  /** Metres above the ground (or above the rim height when out in a gap). */
  lift?: number;
  /** Seconds; default 45 (elites 300). */
  respawn?: number;
  rareChance?: number;
  /** The group arrives once this campaign outcome is committed. */
  fromFlag?: string;
  /** The group leaves when this campaign outcome is committed. */
  untilFlag?: string;
  /** A guaranteed rare quarry belongs to an accepted, unfinished hunt. */
  fromBounty?: string;
}

/** One spawn group anchored to a site. `off` is in metres from the site. */
export interface SiteGroupSpec {
  defId: string;
  count: number;
  level: number;
  radius?: number;
  leash?: number;
  rareChance?: number;
  off?: readonly [number, number, number];
  /** Kite raiders glide in from this offset (metres, relative to their spawn point). */
  arriveFrom?: readonly [number, number, number];
  /** Interpret the arrival offset in the moving site's local frame. */
  localArrival?: boolean;
}

/**
 * A dungeon gallery: dormant until the player steps into the site's zone
 * while a quest step wants `id` as a flag; emits questFlag{flag: id} when
 * every enemy in it is dead. Group ids are `<id>_<n>`.
 */
export interface GallerySpawn {
  id: string;
  site: string;
  groups: SiteGroupSpec[];
}

/** A boss in an arena; present while an active quest step wants it dead. */
export interface BossSpawn {
  /** Group id (= the boss's spawnId; its adds get `<id>:adds`). */
  id: string;
  site: string;
  defId: string;
  level: number;
  /** Arena radius (combat leashes / resets the boss on it). */
  arena: number;
}

/** Always-on group riding a site (e.g. the leviathan). */
export interface SiteAmbientSpawn extends SiteGroupSpec {
  id: string;
  site: string;
  respawn: number;
  untilFlag?: string;
}

export interface EncounterWave {
  groups: SiteGroupSpec[];
  /** Seconds after the previous wave is cleared (default 2.5). */
  delay?: number;
}

/** Scripted encounter (rpg asks for it by id); groups are `<id>_w<wave>_<n>`. */
export interface EncounterSpawn {
  id: string;
  site: string;
  /** Starts when the player is this close to the site (default: site radius, else 30). */
  startRadius?: number;
  waves: EncounterWave[];
}

const A = (
  id: string, island: string, defId: string, count: number, level: number, radius: number,
  off?: readonly [number, number], extra: Partial<AmbientSpawn> = {},
): AmbientSpawn => ({ id, island, defId, count, level, radius, off, ...extra });

export const AMBIENT_SPAWNS: readonly AmbientSpawn[] = [
  // ── road tier, L1–4 ──
  A('westgate_road', 'westgate', 'goat', 1, 1, 2.5, [0.57, -0.55], { respawn: 30, rareChance: 0, leash: 12, untilFlag: 'kitewick_home' }),
  // Leave the first trip clear of ranged fire. Tam opens the Orchard hunt when he fits her patch.
  A('orchard_steps_a', 'orchard1', 'wisp', 3, 2, 2.3, [-0.54, -0.53], { leash: 5.5, fromFlag: 'board_patch', untilFlag: 'kitewick_home' }),
  A('orchard_steps_b', 'orchard2', 'wisp', 2, 2, 3, [-0.35, 0.4], { leash: 7, fromFlag: 'board_patch', untilFlag: 'kitewick_home' }),
  A('orchard_grazer', 'orchard2', 'goat', 1, 1, 1.3, [-0.18, 0.67], { leash: 2.8, rareChance: 0, untilFlag: 'board_patch' }),
  A('goatfell_goats', 'goatfell', 'goat', 5, 2, 9, [-0.48, 0.05]),
  A('goatfell_wisps', 'goatfell', 'wisp', 3, 2, 7, [-0.05, 0.23], { rareChance: 0 }),
  A('goatfell_butterhorn', 'goatfell', 'elite_butterhorn', 1, 4, 6, [-0.65, -0.5]),
  A('millstone_goats', 'millstone', 'goat', 3, 2, 10, [0.4, 0.3]),
  // Fenn keeps the path between his house, the shrine and Kitewick clear.
  // Leave that path for the outlying lamps and the patrols still guard them.
  A('lanternwood_wisps', 'lanternwood', 'wisp', 4, 3, 8, [0.45, -0.4], { leash: 15 }),
  A('lanternwood_glade', 'lanternwood', 'wisp', 3, 4, 6, [-0.66, -0.27], { leash: 11 }),
  A('lanternwood_meg', 'lanternwood', 'elite_meg', 1, 5, 6, [-0.65, 0.4], { leash: 13 }),
  A('windfall_kites', 'windfall', 'kite_raider', 3, 4, 8, [0.35, 0.62]),
  // Keep the route over the west bank clear and give Jory the south shore.
  A('windfall_jory', 'windfall', 'elite_jory', 1, 6, 9, [-0.45, 0.68], { leash: 11 }),
  A('harrowmere_kites', 'harrowmere', 'kite_raider', 3, 4, 14, [0.1, -0.1]),
  A('eastmarch_kites', 'eastmarch', 'kite_raider', 3, 3, 12, [0.3, 0.2]),
  A('eastmarch_goats', 'eastmarch', 'goat', 3, 3, 12, [-0.35, -0.2]),
  A('eastwatch_kites', 'eastwatch', 'kite_raider', 3, 4, 10, [0, 0]),
  A('eastgate_kites', 'eastgate', 'kite_raider', 2, 4, 8, [-0.45, 0.4]),
  A('brackenfold_goats', 'brackenfold', 'goat', 4, 3, 12, [0.2, 0.2]),
  A('brackenfold_wisps', 'brackenfold', 'wisp', 2, 3, 8, [-0.4, -0.2]),
  A('hollin_wisps', 'hollin', 'wisp', 3, 3, 10, [0, 0.2]),
  A('sunnock_goats', 'sunnock', 'goat', 3, 2, 10, [0.1, -0.2]),
  A('thornlea_wisps', 'thornlea', 'wisp', 3, 4, 12, [0, 0]),
  A('gullsrest_kites', 'gullsrest', 'kite_raider', 2, 4, 10, [0, 0]),
  // driftrays out in the gaps
  A('gap_rays_kitewick', 'kitewick', 'skyray', 2, 4, 16, [1.35, -0.36], { lift: 4, leash: 17 }),
  A('gap_rays_anchorhold', 'anchorhold', 'skyray', 2, 4, 16, [1.3, 0.4], { lift: 4 }),
  A('gap_rays_windfall', 'windfall', 'skyray', 2, 4, 16, [-1.35, -0.45], { lift: 4, leash: 19 }),
  A('anchorhold_crew', 'anchorhold', 'deckhand', 4, 5, 12, [0.55, -0.2]),

  // ── the Underglow, L4–8 ──
  A('fisher_cove_rays', 'fisher_cove', 'skyray', 3, 5, 12, [-1.24, 0.35], { lift: 4 }),
  A('mushroom_terraces_rootlings', 'mushroom_terraces', 'rootling', 5, 4, 14, [0.2, 0.1]),
  A('mushroom_terraces_sentinel', 'mushroom_terraces', 'sentinel', 1, 6, 8, [-0.45, 0.3]),
  A('rootfall_rootlings', 'rootfall', 'rootling', 4, 5, 12, [0.1, 0.2]),
  A('rootfall_gloom', 'rootfall', 'gloomwing', 3, 6, 10, [-0.35, -0.2]),
  A('sunken_belfry_nest', 'sunken_belfry', 'gloomwing', 5, 6, 12, [0.15, 0.1]),
  A('sunken_belfry_tower', 'sunken_belfry', 'gloomwing', 4, 7, 10, [-0.4, -0.3]),
  A('sunken_belfry_mothergloom', 'sunken_belfry', 'elite_mothergloom', 1, 8, 10, [0.45, -0.4]),
  A('smugglers_hollow_crew', 'smugglers_hollow', 'deckhand', 3, 6, 10, [0.5, 0.2]),
  A('smugglers_hollow_guns', 'smugglers_hollow', 'gunner', 2, 6, 8, [0.45, -0.4]),
  A('lowmere_sentinels', 'lowmere', 'sentinel', 2, 7, 12, [0.3, 0.3]),
  A('lowmere_rays', 'lowmere', 'skyray', 3, 7, 16, [1.25, 0], { lift: 4 }),
  A('lowmere_tollkeeper', 'lowmere', 'elite_tollkeeper', 1, 8, 8, [-0.55, 0.1]),
  A('driftwood_rays', 'driftwood', 'skyray', 3, 6, 14, [0.2, 0], { lift: 3 }),
  A('driftwood_rootlings', 'driftwood', 'rootling', 3, 5, 10, [-0.3, 0.3]),

  // ── the Gale Heights, L7–11 ──
  A('highmeadow_crew', 'highmeadow', 'deckhand', 4, 7, 12, [0.2, 0.2]),
  A('highmeadow_guns', 'highmeadow', 'gunner', 2, 8, 10, [-0.4, -0.3]),
  A('highmeadow_sunscale', 'highmeadow', 'elite_sunscale', 1, 9, 18, [1.2, -0.3], { lift: 6 }),
  A('kite_camp_raiders', 'kite_camp', 'kite_raider', 4, 8, 14, [0.2, 0.3]),
  A('kite_camp_guns', 'kite_camp', 'gunner', 2, 9, 10, [-0.4, 0.2]),
  A('kite_camp_powder', 'kite_camp', 'bombardier', 2, 9, 10, [0.3, -0.4]),
  A('kite_camp_brutes', 'kite_camp', 'brute', 2, 9, 10, [-0.2, -0.3]),
  A('kite_camp_pell', 'kite_camp', 'elite_pell', 1, 10, 8, [-0.55, -0.1]),
  A('crows_perch_flock', 'crows_perch', 'stormcrow', 5, 10, 14, [0, 0]),
  A('crows_perch_skyrender', 'crows_perch', 'elite_skyrender', 1, 11, 12, [0.3, 0.3]),
  // Lighting a shrine lifts its occupation. The named bounties remain on the outer slopes.
  A('shrine_ember_warden', 'shrine_ember', 'elite_ember', 1, 9, 6, [0, 0], { untilFlag: 'shrine_order:ember' }),
  A('shrine_ember_crew', 'shrine_ember', 'deckhand', 3, 9, 8, [0.5, 0.3], { untilFlag: 'shrine_order:ember' }),
  A('shrine_ember_powder', 'shrine_ember', 'bombardier', 2, 9, 8, [-0.45, -0.35], { untilFlag: 'shrine_order:ember' }),
  A('shrine_ember_retreat', 'shrine_ember', 'elite_ember', 1, 9, 2, [-0.41, -0.64], { fromFlag: 'shrine_order:ember', leash: 8 }),
  A('shrine_gale_warden', 'shrine_gale', 'elite_gale', 1, 10, 2.3, [0.07, 0.17], { untilFlag: 'shrine_order:gale' }),
  // The battery guards the vane. The noise of the turn flushes the
  // flock from the north pitch as the rider heads round the south rim.
  A('shrine_gale_guns', 'shrine_gale', 'gunner', 2, 10, 5, [-0.32, -0.29], { untilFlag: 'shrine_gale_aligned' }),
  A('shrine_gale_flock', 'shrine_gale', 'stormcrow', 3, 9, 5, [0.34, -0.51], { fromFlag: 'shrine_gale_aligned', untilFlag: 'shrine_gale_ready' }),
  A('shrine_gale_retreat', 'shrine_gale', 'elite_gale', 1, 10, 2, [-0.54, -0.53], { fromFlag: 'shrine_order:gale', leash: 8 }),
  A('shrine_echo_warden', 'shrine_echo', 'elite_echo', 1, 10, 6, [0, 0], { untilFlag: 'shrine_order:echo' }),
  A('shrine_echo_sentinels', 'shrine_echo', 'sentinel', 2, 9, 8, [0.45, 0.35], { untilFlag: 'shrine_order:echo' }),
  A('shrine_echo_crew', 'shrine_echo', 'deckhand', 3, 10, 8, [-0.4, -0.4], { untilFlag: 'shrine_order:echo' }),
  A('shrine_echo_retreat', 'shrine_echo', 'elite_echo', 1, 10, 2, [-0.25, -0.72], { fromFlag: 'shrine_order:echo', leash: 8 }),
  A('skyfold_brutes', 'skyfold', 'brute', 2, 9, 10, [0.2, 0.1]),
  A('skyfold_powder', 'skyfold', 'bombardier', 2, 9, 10, [-0.3, -0.3]),
  // The flock circles the empty roost behind the sounding collars.
  A('galespine_crows', 'galespine', 'stormcrow', 4, 10, 10, [0, -0.36], { leash: 12.5 }),
  // One bird defends the highest nest, the pair guard the chick on
  // the outer chalk arch. The updraft skirts their territory to the west.
  A('aerie_crows', 'aerie', 'stormcrow', 1, 11, 8, [0.2, 0]),
  A('aerie_arch', 'aerie', 'stormcrow', 2, 11, 6, [0.92, -1.24], { lift: 3, leash: 16 }),
  A('aerie_guns', 'aerie', 'gunner', 2, 11, 8, [-0.35, 0.3]),

  // Posted quarry signs lead to these pockets, clear of the main crossings.
  A('hunt_goldhorn', 'goatfell', 'goat_rare', 1, 1, 4, [-0.64, 0.27], { leash: 13, fromBounty: 'r_goldhorn' }),
  A('hunt_gleamling', 'lanternwood', 'wisp_rare', 1, 2, 4, [0.28, 0.52], { leash: 13, fromBounty: 'r_gleamling' }),
  A('hunt_crimson', 'windfall', 'kite_raider_rare', 1, 3, 5, [0.39, -0.5], { leash: 15, fromBounty: 'r_crimson' }),
  A('hunt_thunderhead', 'crows_perch', 'stormcrow_rare', 1, 8, 6, [-0.5, -0.35], { leash: 17, fromBounty: 'r_thunderhead' }),
];

/** Interactables held by an elite: no prompt while that spawn group has a live member. */
export const HELD_BY: Readonly<Record<string, string>> = {
  shrine_ember: 'shrine_ember_warden',
  shrine_gale: 'shrine_gale_warden',
  shrine_echo: 'shrine_echo_warden',
};

export const GALLERIES: readonly GallerySpawn[] = [
  { id: 'rootvault_g1', site: 'rootvault_g1', groups: [
    { defId: 'rootling', count: 4, level: 5, radius: 8 },
    { defId: 'sentinel', count: 1, level: 5, radius: 6 },
  ] },
  { id: 'rootvault_g2', site: 'rootvault_g2', groups: [
    { defId: 'gloomwing', count: 4, level: 5, radius: 8 },
    { defId: 'rootling', count: 2, level: 6, radius: 6 },
  ] },
  { id: 'rootvault_g3', site: 'rootvault_g3', groups: [
    { defId: 'sentinel', count: 2, level: 6, radius: 8 },
    { defId: 'rootling', count: 3, level: 6, radius: 7 },
  ] },
  { id: 'gull_rigging', site: 'gull_rigging', groups: [
    { defId: 'deckhand', count: 3, level: 10, radius: 6 },
    { defId: 'kite_raider', count: 2, level: 10, radius: 6 },
  ] },
  { id: 'gull_deck', site: 'gull_deck', groups: [
    { defId: 'deckhand', count: 3, level: 10, radius: 8 },
    { defId: 'gunner', count: 2, level: 10, radius: 8 },
    { defId: 'brute', count: 1, level: 10, radius: 6 },
  ] },
  { id: 'gull_gundeck', site: 'gull_gundeck', groups: [
    { defId: 'gunner', count: 2, level: 10, radius: 7 },
    { defId: 'bombardier', count: 3, level: 10, radius: 7 },
  ] },
];

export const BOSSES: readonly BossSpawn[] = [
  { id: 'rootvault_heart', site: 'rootvault_heart', defId: 'boss_keelwarden', level: 6, arena: 16 },
  { id: 'gull_hold', site: 'gull_hold', defId: 'boss_grask', level: 10, arena: 12 },
  // Zephra is spawned by Vane's own script at half health.
  { id: 'storm_crown', site: 'storm_crown_arena', defId: 'boss_vane', level: 12, arena: 28 },
];

export const SITE_AMBIENT: readonly SiteAmbientSpawn[] = [
  // Graze within one step of the clover patch. At the outer edge of
  // the old pasture the opening counter could miss even on the horn cue.
  { id: 'westgate_duel', site: 'westgate_duel', defId: 'goat', count: 1, level: 1, radius: 0.85, leash: 8.5, respawn: 40, rareChance: 0, untilFlag: 'opening_maren_met' },
  { id: 'mossback_rays', site: 'mossback_ray_wake', defId: 'skyray', count: 2, level: 7, radius: 8, respawn: 60 },
];

export const ENCOUNTERS: readonly EncounterSpawn[] = [
  {
    id: 'ember_tow_defense', site: 'shrine_ember_tow', startRadius: 22,
    waves: [{ groups: [{ defId: 'kite_raider', count: 3, level: 9, radius: 6, arriveFrom: [16, 10, 17] }] }],
  },
  {
    id: 'windfall_raid', site: 'windfall_lookout', startRadius: 45,
    waves: [
      { groups: [{ defId: 'kite_raider', count: 3, level: 4, radius: 9, off: [-6, 0, 4], arriveFrom: [-36, 16, 8] }] },
      { groups: [{ defId: 'kite_raider', count: 3, level: 4, radius: 9, off: [6, 0, -4], arriveFrom: [34, 18, -10] }] },
    ],
  },
  {
    id: 'mossback_boarding', site: 'mossback_shrine', startRadius: 30,
    waves: [
      { groups: [{ defId: 'kite_raider', count: 3, level: 8, radius: 8, arriveFrom: [-30, 14, 0] }] },
      { groups: [
        { defId: 'deckhand', count: 3, level: 8, radius: 8, off: [4, 0, 0] },
        { defId: 'kite_raider', count: 1, level: 8, radius: 6, arriveFrom: [30, 14, 6] },
      ] },
      { groups: [
        { defId: 'deckhand', count: 2, level: 8, radius: 8 },
        { defId: 'gunner', count: 1, level: 8, radius: 6, off: [-5, 0, 3] },
      ] },
    ],
  },
  {
    // the ferry is a platform the view registers as site 'ferry_deck'
    id: 'ferry_escort', site: 'ferry_deck', startRadius: 12,
    waves: [
      { groups: [{ defId: 'kite_raider', count: 3, level: 5, radius: 6, arriveFrom: [-34, 14, 0] }] },
      { groups: [{ defId: 'kite_raider', count: 3, level: 5, radius: 6, arriveFrom: [30, 16, 12] }], delay: 6 },
      { groups: [{ defId: 'kite_raider', count: 2, level: 5, radius: 6, arriveFrom: [0, 18, -34] }], delay: 6 },
    ],
  },
  {
    id: 'ferry_watch', site: 'ferry_deck', startRadius: 11,
    waves: [
      { groups: [{ defId: 'kite_raider', count: 2, level: 5, radius: 5, arriveFrom: [-12, 12, 28], localArrival: true, rareChance: 0 }] },
      { groups: [{ defId: 'kite_raider', count: 2, level: 5, radius: 5, arriveFrom: [30, 13, -9], localArrival: true, rareChance: 0 }], delay: 3.5 },
    ],
  },
];


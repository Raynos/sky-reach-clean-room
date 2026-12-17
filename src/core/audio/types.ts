/** Public audio types. Everything here is plain data (no WebAudio). */

export type MusicMood =
  | 'none'
  | 'title'
  | 'village'
  | 'explore'
  | 'underglow'
  | 'heights'
  | 'crown'
  | 'flight'
  | 'combat'
  | 'dungeon'
  | 'boss'
  | 'victory';

export type StingKind = 'discover' | 'questComplete' | 'levelUp' | 'bossIntro' | 'death' | 'victory' | 'vista' | 'homecoming';
export type LanternTideArrangement = 'off' | 'eclipse' | 'voyage';

export interface PlayOpts {
  volume?: number;
  pitch?: number;
  /** world position for panning/attenuation */
  pos?: { x: number; y: number; z: number };
  /** 0..1 generic intensity (charge level, impact strength) */
  power?: number;
  /** A committed enemy tell briefly clears the moving ambience underneath. */
  focus?: 'tell';
}

export interface AudioSettings {
  master: number;
  music: number;
  sfx: number;
  muted: boolean;
}

export const SFX_NAMES = [
  // movement
  'step_grass', 'step_wood', 'step_stone', 'step_water', 'jump', 'air_jump', 'land', 'land_hard', 'dodge',
  // board / flight
  'board_mount', 'board_dismount', 'board_boost', 'board_land', 'board_scrub', 'glow_enter', 'windriver_enter', 'updraft',
  'dive_start', 'catch', 'cloud_catch',
  // melee
  'fan_swing1', 'fan_swing2', 'fan_swing3', 'fan_swing4', 'fan_hit', 'gust', 'glaive_swing',
  'glaive_hit', 'whirl', 'maul_swing', 'maul_slam', 'hit_crit', 'hit_stone', 'knock_off',
  // ranged
  'xbow_pump', 'xbow_fire', 'bolt_hit', 'hawk_launch', 'hawk_cry', 'hawk_hit', 'spark_fire',
  'reload', 'draw', 'holster',
  // player
  'hurt', 'death', 'tonic', 'respawn',
  // enemies
  'goat_bleat', 'goat_charge', 'apple_bite', 'rail_split', 'wind_return', 'wisp_chime', 'wisp_puff', 'pirate_shout', 'kite_flap', 'kite_line', 'gun_fire',
  'powder_lift', 'bomb_fuse', 'explosion', 'rifle_ready', 'bat_squeak', 'root_burst', 'golem_step', 'golem_slam', 'crow_caw', 'shell_crack', 'hatchling',
  'thunder', 'ray_whoosh', 'enemy_die', 'elite_roar', 'boss_roar', 'boss_slam', 'chain_break',
  'rigging_pull', 'rigging_latch', 'kite_touchdown', 'practice_kite_hit', 'gale_draw', 'gale_burst', 'collar_impact',
  'eel_cry', 'captive_wind', 'chime_depths', 'chime_tides', 'chime_gale', 'three_winds',
  // world
  'mill_sail', 'mill_roll', 'mill_cradle',
  'gale_strings', 'ember_hush', 'echo_whisper', 'galespine_note', 'bellwing_answer', 'bellwing_wash',
  'bell_toll', 'belfry_wake', 'shrine_light', 'chime_collect', 'chest_open', 'ferry_horn', 'ferry_bell', 'ferry_castoff', 'whale_song', 'whale_answer',
  'bridge_creak', 'door_stone', 'lightning', 'kitewright', 'village_lift', 'thread_taut',
  // rpg / ui
  'xp', 'level_up', 'loot', 'loot_rare', 'coin', 'quest_accept', 'quest_update', 'quest_complete',
  'ui_click', 'ui_open', 'ui_close', 'ui_equip', 'ui_error', 'talk_blip', 'discover', 'reach_call',
] as const;

export type SfxName = (typeof SFX_NAMES)[number];

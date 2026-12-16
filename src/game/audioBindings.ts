/**
 * Game-event → audio bindings, plus the music mood director.
 *
 *   const unbind = bindAudio(audio);          // once, after creating rpg + combat
 *   const moods = new MoodDirector();
 *   // each frame:
 *   audio.setMood(moods.update(dt, { inCombat: combat.inCombat(), bossActive, tier, ... }));
 *
 * Covers combat (hits, deaths, knock-offs, enemy tells, projectile impacts,
 * boss phases), rpg (xp, levels, loot, marks, quests, vitals, collectibles,
 * shrines, equipment, consumables, dialog, happenings) and the world events
 * playerFell / playerRespawned. Player-action sounds (swings, skills, jumps,
 * board, shots, reloads) are played by the player controller, not here.
 *
 * Anything that can fire many times in one frame is throttled per sound, and
 * a few beats that arrive together in one emit chain are coalesced on a
 * microtask (quest_update vs. quest_accept/complete, coin vs. loot pickup).
 */
import { bus as defaultBus, type Emitter, type GameEvents } from '../core/events';
import type { GameAudio, MusicMood, PlayOpts, SfxName } from '../core/audio';
import type { Enemy } from './contracts';
import { Vector3 } from 'three';
import { zephraLockPos } from './combat/bosses';
import './combat/events';
import './rpg/events';
import '../world/worldEvents';

/** The part of GameAudio the bindings use (GameAudio itself satisfies it). */
export type AudioSink = Pick<GameAudio, 'play' | 'sting'>;

export interface BindAudioOptions {
  /** Seconds; defaults to performance.now() / 1000. */
  now?: () => number;
}

/** Minimum seconds between two plays of the same sound from these bindings. */
const GAP: Partial<Record<SfxName, number>> = {
  fan_hit: 0.035, glaive_hit: 0.035, hit_crit: 0.05, hit_stone: 0.05, bolt_hit: 0.04, hawk_hit: 0.04,
  enemy_die: 0.05, knock_off: 0.1, explosion: 0.06, wisp_puff: 0.08, lightning: 0.1, chain_break: 0.2,
  pirate_shout: 1.4, goat_bleat: 0.6, bat_squeak: 0.25, root_burst: 0.15, golem_step: 0.3, crow_caw: 0.6,
  kite_flap: 0.3, elite_roar: 2, boss_roar: 1, eel_cry: 1, gun_fire: 0.06, bomb_fuse: 0.15, thunder: 0.15,
  xp: 0.35, level_up: 0.5, coin: 0.12, loot: 0.08, loot_rare: 0.15, hurt: 0.15, quest_update: 0.4,
  ui_equip: 0.1, talk_blip: 0.08, tonic: 0.2,
};
const DEFAULT_GAP = 0.03;

interface Cue {
  name: SfxName;
  volume?: number;
  pitch?: number;
  power?: number;
}

/** Enemy tells / attack sounds, keyed `${kind}:${attackId}`. */
const ATTACK_SFX: Record<string, { windup?: Cue; active?: Cue }> = {
  'goat:ram': { windup: { name: 'goat_bleat' }, active: { name: 'goat_charge' } },
  'goat:butt': { windup: { name: 'goat_bleat', volume: 0.6, pitch: 1.1 } },
  'wisp:puff': { windup: { name: 'wisp_chime' }, active: { name: 'wisp_puff', volume: 0.7 } },
  'kiteRaider:combo': { windup: { name: 'pirate_shout', volume: 0.8 } },
  'deckhand:slash2': { windup: { name: 'pirate_shout', volume: 0.7 } },
  'gunner:bash': { windup: { name: 'pirate_shout', volume: 0.6 } },
  'gunner:shot': { active: { name: 'gun_fire' } },
  'bombardier:bomb': { windup: { name: 'bomb_fuse' } },
  'brute:slam': { windup: { name: 'pirate_shout', pitch: 0.75 }, active: { name: 'golem_slam', power: 0.7 } },
  'brute:swing': { active: { name: 'maul_swing', pitch: 0.85 } },
  'skyray:swoop': { windup: { name: 'ray_whoosh' } },
  'gloomwing:bite': { windup: { name: 'bat_squeak' } },
  'rootling:hop': { windup: { name: 'root_burst', volume: 0.5 } },
  'sentinel:punch': { windup: { name: 'golem_step' } },
  'sentinel:slam': { windup: { name: 'golem_step' }, active: { name: 'golem_slam' } },
  'stormcrow:dive': { windup: { name: 'crow_caw' } },
  'stormcrow:spit': { windup: { name: 'crow_caw', volume: 0.5 }, active: { name: 'thunder', volume: 0.7 } },
  'keelwarden:fist': { windup: { name: 'golem_step', pitch: 0.7 }, active: { name: 'boss_slam' } },
  'keelwarden:sweep': { windup: { name: 'golem_step', pitch: 0.7 }, active: { name: 'boss_slam', power: 0.6 } },
  'grask:anchor': { windup: { name: 'pirate_shout', pitch: 0.7 }, active: { name: 'maul_swing', pitch: 0.7 } },
  'grask:chain': { windup: { name: 'pirate_shout', pitch: 0.7 }, active: { name: 'whirl', pitch: 0.8 } },
  'grask:leap': { windup: { name: 'pirate_shout', pitch: 0.7 }, active: { name: 'boss_slam' } },
  'grask:kegs': { windup: { name: 'bomb_fuse' } },
  'vane:dash': { active: { name: 'dodge', pitch: 0.9 } },
  'vane:whirl': { active: { name: 'whirl' } },
  'vane:hawks': { active: { name: 'hawk_cry' } },
  'vane:gust': { windup: { name: 'boss_roar', volume: 0.6 }, active: { name: 'gust', power: 1 } },
  'zephra:breath': { windup: { name: 'eel_cry' }, active: { name: 'thunder' } },
  'zephra:rain': { windup: { name: 'eel_cry', volume: 0.6 }, active: { name: 'lightning' } },
  'zephra:tail': { windup: { name: 'eel_cry', volume: 0.5 }, active: { name: 'boss_slam' } },
};

/** Melee weapon tag → impact sound (projectile impacts come from projectileHit). */
const MELEE_HIT: Record<string, Cue> = {
  fan: { name: 'fan_hit' },
  glaive: { name: 'glaive_hit' },
  whirl: { name: 'glaive_hit' },
  maul: { name: 'glaive_hit', pitch: 0.7, power: 1 },
  plunge: { name: 'glaive_hit', pitch: 0.8, power: 1 },
};

const STONE = new Set<string>(['sentinel', 'keelwarden']);
const CHIMES = ['chime_depths', 'chime_tides', 'chime_gale'] as const;

export function bindAudio(audio: AudioSink, bus: Emitter<GameEvents> = defaultBus, opts: BindAudioOptions = {}): () => void {
  const now = opts.now ?? (() => performance.now() / 1000);
  const last: Partial<Record<SfxName, number>> = {};
  const knocked = new WeakSet<Enemy>();
  const locksBroken = new WeakMap<Enemy, number>();
  const latch = new Vector3();
  function brokenCount(e: Enemy): number {
    return CHIMES.reduce((n, _, i) => n + Number((e.fx['lock'+i] ?? 1) <= 0), 0);
  }
  function whistle(e: Enemy) {
    const i = e.fx.openLock;
    if (i >= 0 && i < CHIMES.length) play('captive_wind', zephraLockPos(e, i, latch), {power:i*.5});
  }
  const po: PlayOpts = {};

  function play(name: SfxName, pos?: { x: number; y: number; z: number }, cue?: Partial<Cue>): void {
    const t = now();
    const prev = last[name];
    if (prev !== undefined && t - prev < (GAP[name] ?? DEFAULT_GAP)) return;
    last[name] = t;
    po.pos = pos;
    po.volume = cue?.volume;
    po.pitch = cue?.pitch;
    po.power = cue?.power;
    audio.play(name, po);
  }
  const cue = (c: Cue | undefined, pos?: { x: number; y: number; z: number }) => {
    if (c) play(c.name, pos, c);
  };

  // ── beats coalesced over one emit chain ──
  let queued = false;
  let wantCoin = false;
  let wantQuestUpdate = false;
  let sawLoot = false;
  let sawQuestBeat = false;
  const flush = () => {
    queued = false;
    if (wantCoin && !sawLoot) play('coin');
    if (wantQuestUpdate && !sawQuestBeat) play('quest_update');
    wantCoin = wantQuestUpdate = sawLoot = sawQuestBeat = false;
  };
  const later = () => {
    if (queued) return;
    queued = true;
    queueMicrotask(flush);
  };

  const offs: (() => void)[] = [];
  const on = <K extends keyof GameEvents>(k: K, fn: (p: GameEvents[K]) => void) => offs.push(bus.on(k, fn));

  // ───────────────────────── combat ─────────────────────────
  on('enemyHit', (p) => {
    const e = p.enemy;
    const power = Math.min(1, Math.max(0.2, p.amount / Math.max(1, e.maxHp) * 3 + p.shove / 40));
    if (e.kind === 'zephra') {
      const broken = brokenCount(e);
      if (broken > (locksBroken.get(e) ?? 0)) {
        locksBroken.set(e, broken);
        play('chain_break', p.pos, { power: 1 });
      }
    }
    if (!p.fromPlayer) return; // friendly-fire bombs: the explosion is the sound
    const melee = MELEE_HIT[p.tag];
    if (STONE.has(e.kind)) play('hit_stone', p.pos, { power, volume: melee ? 1 : 0.6 });
    else if (melee) play(melee.name, p.pos, { pitch: melee.pitch, power: melee.power ?? power });
    if (p.crit) play('hit_crit', p.pos, { power });
  });

  on('enemyKilled', (p) => {
    const e = p.enemy;
    play('enemy_die', p.pos, { pitch: e.rank === 'boss' ? 0.6 : e.rank === 'elite' ? 0.8 : 1, power: e.rank === 'normal' ? 0.5 : 1 });
    if (p.knockedOff && !knocked.has(e)) {
      knocked.add(e);
      play('knock_off', p.pos);
    }
    if (e.rank === 'boss') audio.sting('victory');
    if (e.kind === 'vane') play('three_winds');
  });

  on('enemyLeftEdge', (p) => {
    if (knocked.has(p.enemy)) return;
    knocked.add(p.enemy);
    play('knock_off', p.enemy.pos);
  });

  on('ramFenceBroken',({point})=>play('rail_split',point));
  on('puffReversed',({origin})=>play('wind_return',origin,{pitch:1.126}));
  on('enemyHit',({tag,pos})=>{
    if(tag==='fan_reversal'||tag==='harrow_reversal')play('wind_return',pos);
  });
  on('enemyAttack', (p) => {
    if (p.enemy.kind==='zephra' && p.phase==='windup') whistle(p.enemy);
    const a = ATTACK_SFX[`${p.enemy.kind}:${p.attackId}`];
    if (a) cue(p.phase === 'windup' ? a.windup : a.active, p.enemy.pos);
  });

  on('enemySpawned', (p) => {
    const e = p.enemy;
    if (e.rank === 'elite') play('elite_roar', e.pos);
    if (e.kind === 'kiteRaider' && e.fx.kite === 1) play('kite_flap', e.pos);
    else if (e.kind === 'rootling' && e.attackId === 'burst') play('root_burst', e.pos);
  });

  on('projectileHit', (p) => {
    switch (p.p.kind) {
      case 'bolt':
        play('bolt_hit', p.pos, { power: Math.max(0.3, p.p.charge) });
        break;
      case 'hawk':
        play('hawk_hit', p.pos);
        break;
      case 'spark':
        play('bolt_hit', p.pos, { volume: 0.55, pitch: 1.35, power: 0.3 });
        break;
      case 'enemyBomb':
        play('explosion', p.pos, { power: 1 });
        break;
      case 'enemyPuff':
        play('wisp_puff', p.pos, { volume: 0.6 });
        break;
      case 'lightning':
        play('lightning', p.pos, { volume: 0.5 });
        break;
      case 'enemyShot':
        if (!p.hitPlayer) play('bolt_hit', p.pos, { volume: 0.35, pitch: 0.8 });
        break;
    }
  });

  on('bossPhase', (p) => {
    const e = p.enemy;
    if (p.phase <= 0) return;
    if (e.kind === 'zephra') {
      if (p.phase===2) {
        // Restored collars are already off. The next hit must not replay
        // the sound of breaking a chain from an earlier visit.
        locksBroken.set(e,brokenCount(e));
        whistle(e);
      }
      play('eel_cry', e.pos, { power: 1, volume: .73 });
      return;
    }
    play('boss_roar', e.pos, { power: 1 });
    if (p.phase === 1) audio.sting('bossIntro');
  });

  // ───────────────────────── rpg ─────────────────────────
  on('itemAdded', ({itemId}) => {
    for(const chime of CHIMES)if(chime===itemId)play(chime);
  });
  on('zephraLockBroken', ({index}) => {
    if(CHIMES[index])play(CHIMES[index]);
  });
  on('levelUp', () => {
    audio.sting('levelUp');
    play('level_up');
  });
  on('xpGained', () => play('xp'));
  on('lootCollected', (p) => {
    sawLoot = true;
    later();
    const r = p.rarity;
    if (r === 'rare' || r === 'epic' || r === 'legendary') play('loot_rare', undefined, { power: r === 'rare' ? 0.6 : 1 });
    else if (r) play('loot');
    else play('coin');
  });
  on('marksChanged', (p) => {
    if (p.delta <= 0) return;
    wantCoin = true;
    later();
  });
  on('questStarted', () => {
    sawQuestBeat = true;
    later();
    play('quest_accept');
  });
  on('questUpdated', () => {
    wantQuestUpdate = true;
    later();
  });
  on('questStepChanged', () => {
    wantQuestUpdate = true;
    later();
  });
  on('questCompleted', () => {
    sawQuestBeat = true;
    later();
    play('quest_complete');
    audio.sting('questComplete');
  });
  on('playerDamaged', (p) => {
    if (p.source === 'cloud') return; // cloud_catch covers it
    play('hurt', undefined, { power: Math.min(1, Math.max(0.2, (p.amount / Math.max(1, p.maxHp)) * 6)) });
  });
  on('playerDied', () => {
    play('death');
    audio.sting('death');
  });
  on('collectibleFound', (p) => {
    if (p.kind === 'cache') play('chest_open');
    else play('chime_collect');
    if (p.kind === 'vista') audio.sting('vista');
  });
  on('shrineUnlocked', () => play('shrine_light'));
  on('equipmentChanged', () => play('ui_equip'));
  on('itemUsed', (p) => play('tonic', undefined, p.effect === 'stamina' ? { pitch: 1.3 } : undefined));
  on('dialogChanged', (p) => {
    if (p.view) play('talk_blip');
  });
  on('happeningStarted', () => audio.sting('discover'));

  // ───────────────────────── world ─────────────────────────
  on('kitewickPhase', ({phase}) => {
    if (phase === 'unfurling') play('kitewright');
    else if (phase === 'sailing') play('village_lift');
    else if (phase === 'berth' || phase === 'broadside') play('ferry_horn',undefined,{volume:.65});
    else if (phase === 'returning') play('whale_song',undefined,{volume:.54});
    else if (phase === 'moored') play('bell_toll',undefined,{volume:.45,pitch:1.4});
  });
  on('windRoad', ({status,reason}) => {
    if(status==='woven')play('thread_taut');
    else if(status==='armed')play('kite_flap');
    else if(status==='arrived')play('chime_collect',undefined,{volume:.42});
    else if(reason!=='cancelled')play('bridge_creak',undefined,{volume:.32});
  });
  on('playerFell', () => play('cloud_catch'));
  on('playerRespawned', () => play('respawn'));

  return () => {
    for (const off of offs) off();
    offs.length = 0;
  };
}

// ───────────────────────── music moods ─────────────────────────

export type Tier = 'low' | 'road' | 'high' | 'crown';

export interface MoodContext {
  inCombat: boolean;
  bossActive: boolean;
  tier: Tier;
  inVillage: boolean;
  inDungeon: boolean;
  flying: boolean;
  title: boolean;
  victory: boolean;
}

const TIER_MOOD: Record<Tier, MusicMood> = { low: 'underglow', road: 'explore', high: 'heights', crown: 'heights' };

/** Stateless mapping, highest priority first. */
export function musicMoodFor(ctx: MoodContext): MusicMood {
  if (ctx.title) return 'title';
  if (ctx.victory) return 'victory';
  if (ctx.bossActive) return 'boss';
  if (ctx.inCombat) return 'combat';
  if (ctx.inDungeon) return 'dungeon';
  if (ctx.flying) return 'flight';
  if (ctx.inVillage) return 'village';
  return TIER_MOOD[ctx.tier];
}

/** Seconds the combat / boss score keeps playing after the fight goes quiet. */
export const COMBAT_HOLD = 4;
/** Seconds an ambient mood must be wanted before it replaces another ambient mood. */
export const AMBIENT_SETTLE = 1;

/**
 * Stateful wrapper: combat and boss start at once and are held for
 * COMBAT_HOLD seconds after they end (no flapping between swings); ambient
 * moods (explore / flight / village …) settle for AMBIENT_SETTLE seconds so
 * a short hop off the board does not restart the score. Title and victory
 * always switch at once.
 */
export class MoodDirector {
  mood: MusicMood = 'none';
  private hold = 0;
  private pending: MusicMood = 'none';
  private pendingT = 0;

  update(dt: number, ctx: MoodContext): MusicMood {
    const want = musicMoodFor(ctx);
    if (want === 'boss' || want === 'combat') {
      // boss outranks combat while both are held
      if (!(this.mood === 'boss' && want === 'combat' && this.hold > 0)) this.mood = want;
      if (want === this.mood) this.hold = COMBAT_HOLD;
      else this.hold -= dt;
      this.pending = want;
      this.pendingT = 0;
      return this.mood;
    }
    const urgent = want === 'title' || want === 'victory';
    if (!urgent && this.hold > 0) {
      this.hold -= dt;
      if (this.hold > 0) return this.mood;
      this.mood = want; // the fight is over: straight back to the ambient score
      this.pending = want;
      this.pendingT = 0;
      return this.mood;
    }
    this.hold = 0;
    if (want === this.mood) {
      this.pending = want;
      this.pendingT = 0;
      return this.mood;
    }
    if (want !== this.pending) {
      this.pending = want;
      this.pendingT = 0;
    } else {
      this.pendingT += dt;
    }
    if (urgent || this.mood === 'none' || this.mood === 'title' || this.mood === 'victory' || this.pendingT >= AMBIENT_SETTLE) {
      this.mood = want;
      this.pendingT = 0;
    }
    return this.mood;
  }

  /** Forget held / pending state (e.g. after a respawn or load). */
  reset(): void {
    this.mood = 'none';
    this.hold = 0;
    this.pending = 'none';
    this.pendingT = 0;
  }
}

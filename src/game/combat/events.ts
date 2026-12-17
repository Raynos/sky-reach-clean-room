/**
 * Events emitted by the combat system. Payload objects are fresh per emit
 * (safe to keep); vectors in them are copies.
 */
import type { Vector3 } from 'three';
import type { Enemy, Projectile } from '../contracts';
import type { PracticeKiteImpact } from './practiceKites';
import type { ArenaAction } from './types';

export type TelegraphShape = 'circle' | 'ring' | 'line' | 'arc';

export interface AoeTelegraph {
  /** Centre (circle/ring/arc) or start point (line). Ground height. */
  pos: Vector3;
  /** Radius (circle/arc), final radius (ring) or half width (line). */
  radius: number;
  /** Seconds until it goes off. */
  time: number;
  kind: TelegraphShape;
  /** Line direction / arc facing (unit, xz). */
  dir?: Vector3;
  /** Line length. */
  length?: number;
  /** Arc width in degrees. */
  arcDeg?: number;
  source: Enemy | null;
}

declare module '../../core/events' {
  interface GameEvents {
    enemySpawned: { enemy: Enemy };
    /** The enemy object left `combat.enemies` (death finished, despawn, reset). */
    enemyRemoved: { enemy: Enemy };
    enemyHit: {
      enemy: Enemy;
      amount: number;
      crit: boolean;
      pos: Vector3;
      /** Unit hit direction (attacker → enemy). */
      dir: Vector3;
      /** Weapon / source tag ('fan', 'bolt', 'hawk', 'spark', 'fall', 'bomb', 'lock' …). */
      tag: string;
      killed: boolean;
      fromPlayer: boolean;
      /** Knock speed applied (m/s) for hit-stop / shake scaling. */
      shove: number;
    };
    enemyKilled: { enemy: Enemy; pos: Vector3; knockedOff: boolean; byPlayer: boolean };
    enemyAttack: {
      enemy: Enemy;
      attackId: string;
      phase: 'windup' | 'active';
      /** Combat clock and duration of the announced phase. */
      time?: number;
      duration?: number;
    };
    /** All damage from this tell has been resolved, cancelled or expired. Time is the combat clock. */
    enemyThreatEnded: { enemy: Enemy; attackId: string; time: number };
    aoeTelegraph: AoeTelegraph;
    /** A starter fan or Gust caught an incoming puff. Use direction for the returned trail. */
    puffReversed: { p: Projectile; source: Enemy | null; origin: Vector3; direction: Vector3 };
    kiteRaiderLanded: { enemy: Enemy; point: Vector3 };
    /** One accepted shot on a practice kite, by authored index. */
    practiceKiteHit: PracticeKiteImpact & { index: number };
    projectileSpawned: { p: Projectile };
    /** A keg hit an upward-facing surface and started its ground fuse. */
    projectileArmed: { p: Projectile; pos: Vector3; duration: number };
    projectileHit: { p: Projectile; pos: Vector3; normal: Vector3; enemy: Enemy | null; hitPlayer: boolean;
      lock?: 'closed' | 'struck' | 'broken' };
    projectileRemoved: { p: Projectile };
    /** Boss phase change. 0 = boss reset / disengaged, 1 = engaged … */
    bossPhase: { enemy: Enemy; phase: number };
    zephraLockBroken: { enemy: Enemy; index: number; pos: Vector3 };
    /** Something was launched off an island (knock-off flourish). */
    enemyLeftEdge: { enemy: Enemy };
    ramFenceBroken: { enemy: Enemy; point: Vector3 };
    graskAnchorCaught: { enemy: Enemy; point: Vector3 };
    galeSignal: { point: Vector3; stage: 'vane' | 'wing' };
    /** The Crown wheel throws Harrow; the punish window starts on real slate contact. */
    crownGaleCounter: {
      enemy: Enemy;
      phase: 'release' | 'land';
      vane: Vector3;
      from: Vector3;
      landing: Vector3;
      duration: number;
    };
    arenaMechanismOpened: { action: Exclude<ArenaAction, 'gull_louvers'>; enemy: Enemy; point: Vector3 };
  }
}

export {};

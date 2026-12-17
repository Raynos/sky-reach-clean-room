/** Public surface of the combat system. */
import './events';

export { createCombat, ACTIVATE_DIST, DESPAWN_DIST, RESPAWN_CLEAR, type CombatDeps } from './combat';
export type { Combat, DangerCue, HazardView, HazardKind } from './types';
export type { AoeTelegraph, TelegraphShape } from './events';
export {
  zephraBodyPos,
  zephraLockPos,
  zephraSegmentPos,
  ZEPHRA_BODY_ARC,
  ZEPHRA_LOCK_FRAC,
  ZEPHRA_LOCK_R,
} from './bosses';

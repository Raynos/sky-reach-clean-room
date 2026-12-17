/** Events emitted by the director (declaration-merged into GameEvents). */
import type { Vector3 } from 'three';
import type { Enemy } from '../contracts';
import type { Interactable } from '../../world/sites';
import type { LootOrb } from './types';

export type RespawnReason = 'fell' | 'died';

declare module '../../core/events' {
  interface GameEvents {
    /** The innermost named zone changed to `id`. `first`: never entered before on this save (discovery banner). */
    zoneEntered: { id: string; first: boolean };
    /** The player left zone `id` (any zone, not only the innermost). */
    zoneLeft: { id: string };
    /** The interact prompt changed (null = hide). */
    promptChanged: { prompt: Interactable | null };
    /** A loot orb popped out of a kill / cache. */
    lootOrbSpawned: { orb: LootOrb };
    /** A loot orb reached the player (or was auto-collected). */
    lootOrbCollected: { orb: LootOrb };
    /** Fade-out starts; the player is placed back at a wind shrine after `seconds`. */
    respawnBegin: { reason: RespawnReason; seconds: number };
    crownFallCaught: { from: Vector3; to: Vector3 };
    campaignTransit: { id: string; from: Vector3; to: Vector3 };
    odaRideStarted: { repeat: boolean };
    odaRideFinished: { repeat: boolean; sideEndings: string[] };
    ilseGustLesson: { at: Vector3 };
    ferryTieSecured: { at: Vector3; final: boolean };
    mossbackApproachCut: { at: Vector3; landing: Vector3 };
    mossbackSongHeard: { at: Vector3; site: 'mossback_listen' | 'crew_song_pipe'; answered: boolean };
    /** A boss fight started: show the boss bar for `enemy`. */
    bossEngaged: { enemy: Enemy };
    /** The boss died. */
    bossCleared: { defId: string };
    /** The boss fight reset (player died / left): hide the bar. */
    bossDisengaged: { enemy: Enemy };
    /** A scripted encounter started (first wave in). `waves` = total waves. */
    encounterStarted: { id: string; waves: number };
    /** Next wave of a running encounter (1-based). */
    encounterWave: { id: string; wave: number; waves: number };
    /** A running encounter was abandoned (player died / left); it restarts on return. */
    encounterReset: { id: string };
    /** Starfall shard landed / was caught (view fx). */
    starfallShard: { pos: Vector3; caught: boolean };
  }
}

export {};

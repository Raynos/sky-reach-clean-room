/** Earned Crown progress. HP and partially damaged collars belong to the live attempt. */
export interface CrownCheckpoint {
  phase: 'harrow' | 'locks' | 'final' | 'cleared';
  broken: number;
  galeTurned: boolean;
}

export const ALL_CROWN_LOCKS = 0b111;

export function crownCheckpoint(flags: Readonly<Record<string, number>>): CrownCheckpoint {
  const broken = (flags.crown_locks ?? 0) & ALL_CROWN_LOCKS;
  const phase = flags['boss_defeated:vane'] ? 'cleared'
    : flags.zephra_freed || broken === ALL_CROWN_LOCKS ? 'final'
      : flags.crown_phase === 2 || broken ? 'locks' : 'harrow';
  return {
    phase,
    broken: phase === 'cleared' || phase === 'final' ? ALL_CROWN_LOCKS : broken,
    galeTurned: !!flags.crown_gale_turned,
  };
}

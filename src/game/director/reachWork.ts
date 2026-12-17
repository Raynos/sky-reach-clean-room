import { Vector3 } from 'three';
import type { KitewickPhase } from '../../world/kitewickJourney';
import type { Interactable, Sites } from '../../world/sites';

export type ResidentJob = 'bench' | 'inspection' | 'launch' | 'cargo';

interface WorkShift {
  readonly starts: number;
  readonly post: readonly [x: number, z: number];
  readonly keepsWatchFor: string;
  readonly launch?: readonly [x: number, z: number];
}

/** Each post is an offset along the same street, measured from the resident's ordinary station. */
const WORK_SHIFTS: Readonly<Record<string, WorkShift>> = {
  maren: { starts: 65, post: [4.2, 0.2], launch: [8.1, -1.5], keepsWatchFor: 'wick' },
  tam: { starts: 81, post: [3.6, 2.5], launch: [2.7, 5.1], keepsWatchFor: 'ilse' },
  ilse: { starts: 105, post: [3.5, 2.2], launch: [3.8, 5.4], keepsWatchFor: 'tam' },
  ora: { starts: 125, post: [3.2, 0.2], keepsWatchFor: 'maren' },
  wick: { starts: 145, post: [-2.1, -4.1], launch: [1.9, -4.4], keepsWatchFor: 'corwin' },
  corwin: { starts: 166, post: [-3.7, 1.8], launch: [2.8, 1.8], keepsWatchFor: 'brisa' },
  brisa: { starts: 185, post: [2.9, 2.8], keepsWatchFor: 'corwin' },
  pim: { starts: 205, post: [-3.2, 1.1], keepsWatchFor: 'brisa' },
  dell: { starts: 225, post: [-2.8, 2.1], keepsWatchFor: 'tam' },
  nan: { starts: 243, post: [1.6, -2.7], keepsWatchFor: 'corwin' },
};

export const RESIDENT_WORKERS = Object.keys(WORK_SHIFTS);
export const BRISA_CREW_POST = 'crew_brisa_launch_watch';
export const BRISA_LOOKOUT_POST = 'brisa_windfall_watch';

function workPost(npc: string, job: 'inspection' | 'launch'): string {
  return `crew_${npc}_${job}`;
}

export function installWorkPosts(sites: Sites, resident: Interactable): void {
  const shift = WORK_SHIFTS[resident.id];
  if (!shift) return;
  const home = resident.local ?? resident.pos;
  const place = (id: string, [x, z]: readonly [number, number]) => {
    const anchor = resident.anchor ?? undefined;
    const platform = resident.anchor === sites.get('kitewick_square')?.anchor ? sites.get('kitewick_square')?.platform ?? undefined : undefined;
    sites.set(id, home.clone().add(new Vector3(x, 0, z)), { anchor, platform });
  };
  place(workPost(resident.id, 'inspection'), shift.post);
  if (shift.launch) place(workPost(resident.id, 'launch'), shift.launch);
  if (resident.id === 'brisa') {
    const lookout = sites.pos('windfall_lookout');
    if (lookout) sites.set(BRISA_LOOKOUT_POST, lookout.clone().add(new Vector3(-1.61, 0, -0.39)));
    const deck = sites.get('kitewick_square');
    if (deck?.anchor && deck.platform) {
      sites.set(BRISA_CREW_POST, new Vector3(20.4, 0.055, -1.8), { anchor: deck.anchor, platform: deck.platform });
    }
  }
}

export function workTarget(npc: string, seconds: number, phase: KitewickPhase): string | null {
  const shift = WORK_SHIFTS[npc];
  if (!shift) return null;
  if (shift.launch && phase !== 'moored') return workPost(npc, 'launch');
  const clock = seconds % 300;
  return clock >= shift.starts && clock < shift.starts + 27 ? workPost(npc, 'inspection') : null;
}

export function workJob(npc: string, target: string | null): ResidentJob | null {
  if (target === BRISA_CREW_POST || target === workPost(npc, 'launch')) return 'launch';
  if (target === workPost(npc, 'inspection')) return 'inspection';
  if (!target && (npc === 'tam' || npc === 'ilse' || npc === 'ora')) return 'bench';
  return null;
}

export function workPartner(npc: string): string | null {
  return WORK_SHIFTS[npc]?.keepsWatchFor ?? null;
}

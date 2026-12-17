import { ENEMY_DEFS } from '../data/enemies';
import { BOARD_PATCHES, type BoardPatch } from '../data/journey';
import { HUNT_REWARD, SIGHTINGS } from '../data/sightings';
import type { RpgCore } from './core';
import type { Result } from './inventory';

const hunts = Object.values(ENEMY_DEFS).filter(({ rank }) => rank === 'rare' || rank === 'elite');
const proof = (id: string): string => `hunt_proof:${id}`;
const displayed = (id: string): string => `hunt_display:${id}`;
const VILLAGE_CLOTH = 3;

export class TownKeepsakes {
  constructor(private readonly core: RpgCore) {}

  earn(defId: string): void {
    const hunt = hunts.find(({ id }) => id === defId);
    if (!hunt || this.core.flag(proof(defId))) return;
    this.core.setFlag(proof(defId));
    if (hunt.rank === 'rare') {
      const n = this.rareCount;
      this.core.toast(n === SIGHTINGS.length ? 'All twelve found! Collect the Night Watch from Wick.' :
        `Wick’s Twelve · ${n}/${SIGHTINGS.length} · ${hunt.name}`, 'discovery');
    } else this.core.toast(`Wick can display a trophy from ${hunt.name}.`, 'discovery');
  }

  hasProof(id: string): boolean { return !!this.core.flag(proof(id)); }

  get rareCount(): number {
    return SIGHTINGS.filter((s) => this.hasProof(s.defId)).length;
  }

  get nightWatchReady(): boolean {
    return !this.core.flag('wick_watch') && this.rareCount === SIGHTINGS.length;
  }

  claimWatch(): boolean {
    if (!this.nightWatchReady) return false;
    this.core.setFlag('wick_watch');
    this.core.inventory.add(HUNT_REWARD, 1, { required: true });
    return true;
  }

  get trophies(): { id: string; name: string }[] {
    return hunts.filter(({ id }) => this.core.flag(proof(id))).map(({ id, name }) => ({ id, name }));
  }

  get trophy(): string | null {
    return hunts.find(({ id }) => this.core.flag(displayed(id)) && this.core.flag(proof(id)))?.id ?? null;
  }

  hangTrophy(defId: string): boolean {
    if (!this.core.flag(proof(defId)) || !hunts.some(({ id }) => id === defId)) return false;
    const previous = this.trophy;
    if (previous && previous !== defId) this.core.setFlag(displayed(previous), 0);
    this.core.setFlag(displayed(defId));
    return true;
  }

  get kite(): BoardPatch | null { return BOARD_PATCHES[this.core.flag('village_kite') - 1]?.id ?? null; }

  get canAskAboutKite(): boolean {
    return !this.kite && this.core.state.quests.completed.includes('mq02');
  }

  finishKite(patch: BoardPatch): Result {
    const index = BOARD_PATCHES.findIndex(({ id }) => id === patch);
    if (index < 0 || !this.canAskAboutKite) return { ok: false, reason: 'The kite is already rigged for the square.' };
    if (!this.core.state.quests.completed.includes('sq_chimes')) return { ok: false, reason: 'Bring Ora her five chimes. I need the patterns on their rims.' };
    if (this.core.inventory.sellable('kite_silk') < VILLAGE_CLOTH) return { ok: false, reason: 'Three lengths of kite silk will do it. Leave the good edges for the seams.' };
    this.core.inventory.remove('kite_silk', VILLAGE_CLOTH);
    this.core.setFlag('village_kite', index + 1);
    return { ok: true };
  }
}

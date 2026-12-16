import type { RpgCore } from './core';

export const FERRY_SALVAGE = ['ferry_salvage_1', 'ferry_salvage_2', 'ferry_salvage_3'] as const;
const STATUS = ['waiting', 'at_risk', 'saved', 'lost', 'repaired'] as const;
export type FerryCargoStatus = typeof STATUS[number];

/** One shipment. Raid scoring belongs to the ferry encounter that defends it. */
export class FerryShipment {
  private repairFraction = 0;

  constructor(private readonly core: RpgCore) {}

  get status(): FerryCargoStatus {
    return STATUS[this.core.flag('ferry_cargo_state')] ?? 'waiting';
  }

  get salvageCount(): number {
    return FERRY_SALVAGE.filter((id) => this.core.flag(id) > 0).length;
  }

  get followingRecovery(): boolean {
    return this.status === 'lost' && this.core.flag('ferry_recovery_tracked') > 0;
  }

  followRecovery(): boolean {
    if (this.status !== 'lost') return false;
    if (!this.followingRecovery) this.core.setFlag('ferry_repair_seconds', 0);
    this.core.setFlag('ferry_recovery_tracked');
    return true;
  }

  get engaged(): boolean {
    return this.status === 'at_risk' && this.core.flag('ferry_raid_joined') > 0;
  }

  warn(): boolean {
    if (this.status !== 'waiting') return false;
    this.set('at_risk');
    return true;
  }

  join(): void {
    if (this.status === 'at_risk') this.core.setFlag('ferry_raid_joined');
  }

  finish(saved: boolean): boolean {
    if (this.status !== 'at_risk') return false;
    if (saved) {
      this.core.setFlag('ferry_cargo_saved');
      this.core.setFlag('ferry_weave_stock');
    } else {
      this.core.setFlag('ferry_sail_torn');
    }
    this.set(saved ? 'saved' : 'lost');
    return true;
  }

  salvage(id: string): boolean {
    if (this.status !== 'lost' || !FERRY_SALVAGE.some((entry) => entry === id) || this.core.flag(id)) return false;
    this.core.setFlag(id);
    this.core.setFlag('ferry_repair_seconds', 0);
    this.core.toast(`Recovered sailcloth parcel ${this.salvageCount}/${FERRY_SALVAGE.length}.`, 'discovery');
    return true;
  }

  deliver(): boolean {
    if (this.status !== 'lost' || this.salvageCount < FERRY_SALVAGE.length) return false;
    this.core.addMarks(36);
    this.repair();
    return true;
  }

  private repair(): void {
    this.core.setFlag('ferry_recovery_tracked', 0);
    this.core.setFlag('ferry_sail_torn', 0);
    this.core.setFlag('ferry_sail_repaired');
    this.core.setFlag('ferry_weave_stock');
    this.set('repaired');
  }

  private set(status: FerryCargoStatus): void {
    this.core.setFlag('ferry_cargo_state', STATUS.indexOf(status));
    this.core.emit('ferryCargoChanged', { status });
  }

  restore(): void {
    this.repairFraction = 0;
    if (this.engaged) this.finish(false);
    else this.core.emit('ferryCargoChanged', { status: this.status });
  }

  update(dt: number): void {
    if (this.status !== 'lost') return;
    this.repairFraction += dt;
    if (this.repairFraction < 1) return;
    this.repairFraction -= 1;
    this.core.addFlag('ferry_repair_seconds');
    if (this.core.flag('ferry_repair_seconds') >= 240) this.repair();
  }
}

import { CREW_JOBS, CREW_VOYAGES, type CrewVoyage } from '../data/crew';
import type { RpgCore } from './core';

const SELECTION = 'crew_voyage';
const ASHORE = 'crew_voyage_ashore';
const BONUS = 'crew_voyage_happening';

/** Short outings can be repeated. The town owns travel and reports actual arrivals. */
export class CrewOutings {
  constructor(private readonly core: RpgCore) {}

  get selected(): CrewVoyage | null { return CREW_VOYAGES[this.core.flag(SELECTION) - 1] ?? null; }
  get ashore(): boolean { return !!this.selected && this.core.flag(ASHORE) > 0; }
  get ready(): boolean { return this.ashore && this.nextTask === null; }
  get hasHappening(): boolean { return this.core.flag(BONUS) > 0; }
  get ownsHappening(): boolean { return this.core.flag(BONUS) === 1; }

  noteHappening(startedForVoyage: boolean): void { this.core.setFlag(BONUS, startedForVoyage ? 1 : 2); }
  get nextTask(): { id: string; label: string } | null {
    const voyage = this.selected;
    if (!voyage || !this.ashore) return null;
    return CREW_JOBS[voyage].sites.find(({ id }) => !this.core.flag(id)) ?? null;
  }

  select(voyage: CrewVoyage | null): boolean {
    if (!this.core.state.quests.completed.includes('mq10') || this.ashore) return false;
    for (const job of Object.values(CREW_JOBS)) {
      for (const { id } of job.sites) if (this.core.flag(id)) this.core.setFlag(id, 0);
    }
    if (this.hasHappening) this.core.setFlag(BONUS, 0);
    this.core.setFlag(SELECTION, voyage ? CREW_VOYAGES.indexOf(voyage) + 1 : 0);
    this.changed();
    return true;
  }

  arrive(voyage: CrewVoyage, berth: string): void {
    if (this.selected !== voyage || this.ashore || berth !== CREW_JOBS[voyage].berth) return;
    this.core.setFlag(ASHORE);
    this.core.toast(CREW_JOBS[voyage].welcome, 'quest');
    this.changed();
  }

  hasTask(id: string): boolean {
    const voyage = this.selected;
    return !!voyage && this.ashore && !this.core.flag(id) && CREW_JOBS[voyage].sites.some((site) => site.id === id);
  }

  doTask(id: string): boolean {
    if (!this.hasTask(id)) return false;
    this.core.setFlag(id);
    if (id.startsWith('crew_salvage_drop')) this.core.inventory.add('windglass');
    if (this.ready) this.core.toast('The crew is ready. Take the line when you get back to Kitewick.', 'quest');
    this.changed();
    return true;
  }

  returnHome(voyage: CrewVoyage): boolean {
    if (voyage !== this.selected || !this.ready) return false;
    this.core.setFlag(ASHORE, 0);
    this.core.addFlag(`crew_home:${voyage}`);
    this.select(null);
    this.core.toast(CREW_JOBS[voyage].home, 'info');
    return true;
  }

  private changed(): void {
    this.core.emit('crewVoyageChanged', { voyage: this.selected, ashore: this.ashore, ready: this.ready });
  }
}

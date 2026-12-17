import { CREW_JOBS, CREW_VOYAGES, type CrewVoyage } from '../data/crew';
import type { RpgCore } from './core';

const SELECTION = 'crew_voyage';
const ASHORE = 'crew_voyage_ashore';
const BONUS = 'crew_voyage_happening';
const SALVAGE_AIR = 'crew_salvage_air_catches';
const SONG_ANSWERED = 'crew_song_answered';

/** Short outings can be repeated. The town owns travel and reports actual arrivals. */
export class CrewOutings {
  constructor(private readonly core: RpgCore) {}

  get selected(): CrewVoyage | null { return CREW_VOYAGES[this.core.flag(SELECTION) - 1] ?? null; }
  get ashore(): boolean { return !!this.selected && this.core.flag(ASHORE) > 0; }
  get ready(): boolean { return this.ashore && this.nextTask === null; }
  get hasHappening(): boolean { return this.core.flag(BONUS) > 0; }
  get ownsHappening(): boolean { return this.core.flag(BONUS) === 1; }
  get salvageCount(): number {
    return CREW_JOBS.salvage.sites.filter(({ id }) => this.core.flag(id) > 0).length;
  }

  noteHappening(startedForVoyage: boolean): void { this.core.setFlag(BONUS, startedForVoyage ? 1 : 2); }
  restore(): void {
    // Public events restart independently of a saved voyage and its delivery progress.
    if (this.hasHappening) this.core.setFlag(BONUS, 0);
  }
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
    if (this.core.flag(SALVAGE_AIR)) this.core.setFlag(SALVAGE_AIR, 0);
    if (this.core.flag(SONG_ANSWERED)) this.core.setFlag(SONG_ANSWERED, 0);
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
    return this.finishTask(id, 'shore');
  }

  answerSong(): boolean {
    const pipe = 'crew_song_pipe';
    if (!this.hasTask(pipe)) return false;
    this.core.setFlag(SONG_ANSWERED);
    return this.doTask(pipe);
  }

  /** Starfall has already supplied the shard. Credit the next part of Corwin's order. */
  catchSalvageGlass(airborne: boolean): void {
    if (this.selected !== 'salvage') return;
    const next = this.nextTask;
    if (next) this.finishTask(next.id, airborne ? 'airborne' : 'caught');
  }

  private finishTask(id: string, source: 'shore' | 'caught' | 'airborne'): boolean {
    if (!this.hasTask(id)) return false;
    this.core.setFlag(id);
    if (source !== 'shore') {
      if (source === 'airborne') this.core.addFlag(SALVAGE_AIR);
      if (!this.ready) this.core.toast('One catch for Corwin. Catch one more or look in the meadow.', 'quest');
    } else if (id.startsWith('crew_salvage_drop')) this.core.inventory.add('windglass');
    if (this.ready) this.core.toast('The crew is ready. Take the line when you get back to Kitewick.', 'quest');
    this.changed();
    return true;
  }

  returnHome(voyage: CrewVoyage): boolean {
    if (voyage !== this.selected || !this.ready) return false;
    const aloft = voyage === 'salvage' ? this.core.flag(SALVAGE_AIR) : 0;
    const answered = voyage === 'song' && this.core.flag(SONG_ANSWERED) > 0;
    if (aloft >= CREW_JOBS.salvage.sites.length) this.core.addFlag('crew_home:salvage_aloft');
    if (answered) this.core.addFlag('crew_home:song_answered');
    this.core.setFlag(ASHORE, 0);
    this.core.addFlag(`crew_home:${voyage}`);
    this.select(null);
    const home = answered ? 'I heard your answer again on the way in. I think Mossback is keeping it.'
      : aloft >= CREW_JOBS.salvage.sites.length ? 'Two clean catches from the return wind. Ilse will want to hear about that.'
      : aloft > 0 ? 'One from the meadow and one from the wind. Ilse can use both.' : CREW_JOBS[voyage].home;
    this.core.toast(home, 'info');
    return true;
  }

  private changed(): void {
    this.core.emit('crewVoyageChanged', { voyage: this.selected, ashore: this.ashore, ready: this.ready });
  }
}

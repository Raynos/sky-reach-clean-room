import type { Emitter, GameEvents } from '../../core/events';
import { HAPPENINGS } from '../data/quests';
import { REACH_CALLS } from '../data/reach';
import { happeningNeed } from '../rpg/happenings';
import type { ReachReply } from '../rpg/reach';
import type { DirectorHost } from './types';
import type { Spawner } from './spawner';

const BELL = 'ferry_watch_bell';
const ENCOUNTER = 'ferry_watch';
const BOW = { id: 'ferry_watch_bow_tie', label: 'Lash the bow cargo tie', side: 'bow' } as const;
const STERN = { id: 'ferry_watch_stern_tie', label: 'Lash the stern cargo tie', side: 'stern' } as const;
const COOLDOWN = 25;
const SECURED_DURATION = 12;
const ROUNDS = [
  { ties: [BOW, STERN], reverseArrival: false },
  { ties: [STERN, BOW], reverseArrival: true },
] as const;

interface Rigging {
  phase: 'idle' | 'warning' | 'watch' | 'secured';
  nextTie: 'bow' | 'stern' | null;
  bowTied: boolean;
  sternTied: boolean;
}

/** An opt-in crossing after the original sailcloth shipment is resolved. */
export class FerryWatch {
  private readonly rigging: Rigging = { phase: 'idle', nextTie: null, bowTied: false, sternTied: false };
  private offered = 0;
  private accepted = false;
  private cooldown = 0;
  private round: typeof ROUNDS[number] | null = null;
  private tied = 0;
  private away = 0;
  private disperse = false;

  constructor(private readonly host: DirectorHost, private readonly spawner: Spawner, private readonly bus: Emitter<GameEvents>) {}

  get view(): Readonly<Rigging> { return this.rigging; }
  get pending(): boolean { return this.offered > 0; }
  get warning(): boolean { return this.pending || this.round !== null; }
  get target() {
    if (this.round) return this.round.ties[this.tied] ?? null;
    return this.accepted ? { id: 'ferry_deck', label: 'Board Bessa to stand watch' } : null;
  }

  private get escortPending(): boolean {
    const state = this.spawner.encounters.get('ferry_escort')?.state;
    return state === 'armed' || state === 'running';
  }

  private get available(): boolean {
    const { rpg, sites } = this.host;
    return (rpg.ferry.status === 'saved' || rpg.ferry.status === 'repaired') &&
      this.cooldown <= 0 && !this.round && !rpg.happenings.active.length &&
      !this.escortPending && !!sites.get('ferry_deck')?.platform;
  }

  private get aboard(): boolean {
    const { player, sites } = this.host;
    return player.mode === 'foot' && !!player.platform && player.platform === sites.get('ferry_deck')?.platform &&
      (player.grounded ?? Math.abs(player.vel.y) < 0.5);
  }

  offer(): boolean {
    const { player, rpg, sites } = this.host;
    const deck = sites.pos('ferry_deck');
    if (!deck || deck.distanceToSquared(player.pos) > 145 ** 2 || this.pending || !this.available) return false;
    this.offered = REACH_CALLS.ferry_watch.expires;
    this.rigging.phase = 'warning';
    rpg.reach.post('ferry_watch');
    return true;
  }

  reply(reply: ReachReply): void {
    if (!this.pending) return;
    if (reply === 'meet') this.accepted = true;
    else this.withdraw();
  }

  private withdraw(): void {
    this.offered = 0;
    this.accepted = false;
    if (this.rigging.phase === 'warning') this.rigging.phase = 'idle';
    this.host.rpg.reach.close('ferry_watch');
  }

  canUse(id: string): boolean {
    if (!this.aboard) return false;
    return id === BELL ? this.available && !this.accepted : this.round?.ties[this.tied]?.id === id;
  }

  use(id: string): void {
    if (!this.canUse(id)) return;
    const { rpg } = this.host;
    if (id === BELL) {
      if (!this.pending) this.offer();
      this.reply('meet');
      return;
    }
    if (id === BOW.id) this.rigging.bowTied = true;
    else this.rigging.sternTied = true;
    this.tied++;
    this.rigging.nextTie = this.round?.ties[this.tied]?.side ?? null;
    const at = this.host.sites.interactable(id)?.pos;
    if (at) this.bus.emit('ferryTieSecured', { at: at.clone(), final: this.tied === 2 });
    if (this.tied === 2) {
      rpg.happenings.advance('ferry_watch', happeningNeed(HAPPENINGS.ferry_watch));
    } else if (this.target) rpg.core.toast(`First tie firm. ${this.target.label}.`, 'info');
  }

  ended(success: boolean): void {
    if (!this.round) return;
    // Kills finish inside combat's update. Leave its defeated bodies to the encounter's normal cleanup.
    if (!success || this.tied === 2) this.disperse = true;
    this.round = null;
    this.cooldown = COOLDOWN;
    this.rigging.nextTie = null;
    if (success) this.rigging.phase = 'secured';
    else this.clearRigging();
  }

  private clearRigging(): void {
    this.rigging.phase = 'idle';
    this.rigging.nextTie = null;
    this.rigging.bowTied = this.rigging.sternTied = false;
  }

  reset(): void {
    if (this.round) this.spawner.disarm(ENCOUNTER);
    this.round = null;
    this.flushDisperse();
    this.withdraw();
    this.host.rpg.happenings.stop('ferry_watch', false);
    this.cooldown = 0;
    this.clearRigging();
  }

  private flushDisperse(): void {
    if (!this.disperse) return;
    this.spawner.disarm(ENCOUNTER);
    this.disperse = false;
  }

  update(dt: number, canStart: boolean): void {
    const { rpg, player, sites } = this.host;
    this.flushDisperse();
    if (this.cooldown > 0) this.cooldown -= dt;
    if (this.rigging.phase === 'secured' && this.cooldown <= COOLDOWN - SECURED_DURATION) this.clearRigging();
    if (this.round) {
      const deck = sites.pos('ferry_deck');
      this.away = deck && deck.distanceToSquared(player.pos) < 36 ** 2 ? 0 : this.away + dt;
      if (this.away > 8 || this.escortPending) {
        rpg.happenings.stop('ferry_watch', false);
        this.flushDisperse();
      }
      return;
    }
    if (!this.pending) return;
    this.offered -= dt;
    if (this.offered <= 0) {
      this.withdraw();
      return;
    }
    if (!this.accepted || !canStart || !this.aboard || !this.available) return;
    const run = rpg.flag('ferry_watch_runs');
    this.round = ROUNDS[run % ROUNDS.length];
    this.tied = this.away = 0;
    this.withdraw();
    this.rigging.phase = 'watch';
    this.rigging.nextTie = this.round.ties[0].side;
    rpg.happenings.start('ferry_watch');
    rpg.flagEvent('ferry_watch_runs');
    this.spawner.arm(ENCOUNTER, this.round.reverseArrival);
    rpg.core.toast(`${this.round.ties[0].label}, or take on the red kites.`, 'info');
  }
}

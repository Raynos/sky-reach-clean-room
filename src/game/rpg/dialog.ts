/** Conversation resolver: quest talk / offers / progress / bounties / shops / chatter. */
import { DIALOG, FALLBACK_DIALOG, type ChatterCond, type NpcDialog } from '../data/dialog';
import { BOARD_PATCHES, type BoardPatch } from '../data/journey';
import { NPCS } from '../data/npcs';
import { QUESTS } from '../data/quests';
import { SHOPS } from '../data/shops';
import { SIGHTINGS } from '../data/sightings';
import type { BountyBoard } from './bounties';
import type { RpgCore } from './core';
import type { DialogChoice, DialogView } from './events';
import type { QuestEngine } from './quests';
import type { Shops } from './shops';
import { FERRY_SALVAGE, type FerryShipment } from './ferry';
import type { CourierTrials } from './courier';
import type { CrewOutings } from './crew';
import { CREW_JOBS, CREW_VOYAGES, isCrewVoyage } from '../data/crew';
import type { ChimeRegion } from '../data/chimeRumours';
import { CHIME_NOTE, nextChimeRumour, rumourRegions } from './ora';
import type { TownKeepsakes } from './keepsakes';

export class DialogEngine {
  current: DialogView | null = null;
  private chatterIdx: Record<string, number> = {};
  private greetIdx: Record<string, number> = {};

  constructor(
    private core: RpgCore,
    private quests: QuestEngine,
    private bounties: BountyBoard,
    private shops: Shops,
    private ferry: FerryShipment,
    private courier: CourierTrials,
    private crew: CrewOutings,
    private keepsakes: TownKeepsakes,
    private choosePatch: (patch: BoardPatch) => boolean,
  ) {}

  private data(npcId: string): NpcDialog {
    return DIALOG[npcId] ?? FALLBACK_DIALOG;
  }

  private condOk(c: ChatterCond | undefined): boolean {
    if (!c) return true;
    if (c.done && !c.done.every((q) => this.quests.isComplete(q))) return false;
    if (c.notDone && c.notDone.some((q) => this.quests.isComplete(q))) return false;
    if (c.flags && !c.flags.every((f) => this.core.flag(f) > 0)) return false;
    if (c.notFlags?.some((f) => this.core.flag(f) > 0)) return false;
    return true;
  }

  private greeting(npcId: string): string {
    const g = this.data(npcId).greeting;
    const i = this.greetIdx[npcId] ?? 0;
    this.greetIdx[npcId] = i + 1;
    return g[i % g.length];
  }

  /** Next idle line; newest story-appropriate chatter comes first, then rotates. */
  private chatter(npcId: string): string[] {
    const list = this.data(npcId).chatter.filter((c) => this.condOk(c.when));
    if (!list.length) return [];
    const i = this.chatterIdx[npcId] ?? 0;
    this.chatterIdx[npcId] = i + 1;
    return list[(list.length - 1 - (i % list.length) + list.length) % list.length].lines;
  }

  /** Idle barks for floating speech (story-aware: includes current chatter). */
  bark(npcId: string): string {
    const npc = NPCS[npcId];
    if (!npc) return '';
    const n = npc.barks.length;
    return npc.barks[Math.floor(this.core.rng() * n)] ?? '';
  }

  private speaker(npcId: string): { speaker: string; title: string } {
    const npc = NPCS[npcId];
    return { speaker: npc?.name ?? npcId, title: npc?.title ?? '' };
  }

  private patchPending(npcId: string): boolean {
    if (npcId !== 'tam' || this.core.flag('board_patch')) return false;
    const board = this.quests.progress('mq02');
    return !!board && this.quests.currentStep(board)?.id !== 'tam';
  }

  private canAskMarenHome(npcId: string): boolean {
    return npcId === 'maren' && this.core.flag('boss_defeated:vane') > 0 &&
      !this.core.flag('kitewick_home') && !this.core.flag('kitewick_maren_home');
  }

  private menuChoices(npcId: string, exclude?: string): DialogChoice[] {
    const out: DialogChoice[] = [];
    if (this.patchPending(npcId)) {
      for (const patch of BOARD_PATCHES) out.push({ id: `patch:${patch.id}`, label: patch.label, kind: 'more' });
    }
    if (this.canAskMarenHome(npcId)) {
      out.push({ id: 'maren_home', label: 'Take us home, Maren', kind: 'more' });
    }
    if (npcId === 'ora' && rumourRegions(this.core.state).length) {
      out.push({ id: 'chime_rumours', label: 'Ask where to hear a wind chime', kind: 'more' });
    }
    if (npcId === 'oda') {
      out.push({ id: 'field_signs', label: 'Ask how to read the field signs', kind: 'more' });
    }
    if (npcId === 'dell' && this.core.state.unlocks.includes('threaded_line')) {
      out.push({ id: 'millstone_vane', label: 'Ask how the mill sends freight and post', kind: 'more' });
    }
    if (npcId === 'ilse' && this.ferry.status === 'lost' && this.ferry.salvageCount === FERRY_SALVAGE.length) {
      out.push({ id: 'ferry_salvage', label: 'Return the ferry’s sailcloth', kind: 'turnin' });
    }
    if (npcId === 'ilse' && this.keepsakes.canAskAboutKite) out.push({ id: 'village_kite', label: 'Finish a kite for the square', kind: 'more' });
    if (npcId === 'brisa' && this.quests.isComplete('sq_courier') && !this.courier.active) {
      out.push(
        { id: 'race:stock', label: 'Race the stock plank', kind: 'more' },
        { id: 'race:exhibition', label: 'Fly an exhibition run', kind: 'more' },
      );
    }
    for (const q of this.quests.offersFor(npcId)) {
      if (q.id === exclude) continue;
      out.push({ id: `offer:${q.id}`, label: q.title, kind: 'more' });
    }
    if (npcId === 'wick') {
      out.push({ id: 'bounty', label: this.bounties.hasTurnIn ? 'Collect bounty' : 'Bounty board', kind: 'bounty' });
      out.push(this.huntChoice());
      if (this.keepsakes.trophies.length) out.push({ id: 'trophies', label: 'Hang a hunt trophy', kind: 'more' });
    }
    const npc = NPCS[npcId];
    if (npc?.shop) {
      const shop = SHOPS[npc.shop];
      if (shop && this.shops.isOpen(shop)) {
        out.push({ id: `shop:${shop.id}`, label: this.data(npcId).shopLabel ?? 'Trade', kind: 'shop' });
      }
    }
    out.push({ id: 'chat', label: 'Chat', kind: 'more' });
    out.push({ id: 'bye', label: this.data(npcId).bye ?? 'Goodbye', kind: 'bye' });
    return out;
  }

  private set(view: DialogView | null): DialogView | null {
    this.current = view;
    this.core.emit('dialogChanged', { view });
    return view;
  }

  private make(npcId: string, lines: string[], choices: DialogChoice[]): DialogView {
    return { npcId, ...this.speaker(npcId), lines, choices };
  }

  private offerView(npcId: string, questId: string): DialogView {
    const q = QUESTS[questId];
    return this.make(npcId, q.offer ?? [q.summary], [
      { id: `accept:${q.id}`, label: `Accept: ${q.title}`, kind: 'accept' },
      ...this.menuChoices(npcId, q.id).filter((c) => c.id !== 'chat'),
    ]);
  }

  private bountyView(npcId: string, lead?: string): DialogView {
    const list = this.bounties.list();
    const lines: string[] = [lead ?? 'The board. Read it, take one, bring me proof. Simple.'];
    const choices: DialogChoice[] = [];
    for (const b of list) {
      if (b.done) {
        choices.push({ id: `bounty_turnin:${b.id}`, label: `Turn in: ${b.title} (${b.rewardMarks} marks)`, kind: 'turnin' });
      } else if (b.accepted) {
        lines.push(`${b.title}: ${b.have}/${b.need}.`);
        if (!b.tracker) choices.push({ id: `bounty_track:${b.id}`, label: `Track: ${b.title}`, kind: 'more' });
      } else {
        choices.push({ id: `bounty_accept:${b.id}`, label: `Take: ${b.title}`, kind: 'accept' });
      }
    }
    choices.push(this.huntChoice());
    if (this.keepsakes.trophies.length) choices.push({ id: 'trophies', label: 'Hang a hunt trophy', kind: 'more' });
    choices.push({ id: 'bye', label: this.data(npcId).bye ?? 'Goodbye', kind: 'bye' });
    return this.make(npcId, lines, choices);
  }

  private huntChoice(): DialogChoice {
    if (this.keepsakes.nightWatchReady) return { id: 'night_watch', label: 'Collect Night Watch', kind: 'turnin' };
    const next = SIGHTINGS.findIndex((s) => !this.keepsakes.hasProof(s.defId));
    return { id: 'sightings:' + Math.floor(Math.max(0, next) / 4),
      label: `Wick’s Twelve · ${this.keepsakes.rareCount}/${SIGHTINGS.length}`, kind: 'more' };
  }

  private sightings(page: number): DialogView {
    const choices: DialogChoice[] = SIGHTINGS.slice(page * 4, page * 4 + 4).map((s) => {
      const status = this.keepsakes.hasProof(s.defId) ? 'Found' : this.bounties.wantsQuarry(s.id) ? 'Taken' : 'Lv ' + s.minLevel;
      return { id: 'lead:' + s.id, label: s.name + ' · ' + status, kind: 'more' };
    });
    const next = (page + 1) % Math.ceil(SIGHTINGS.length / 4);
    choices.push({ id: 'sightings:' + next, label: 'Next page · ' + (next + 1) + '/3', kind: 'more' },
      { id: 'bounty', label: 'Bounty board', kind: 'bounty' });
    const line = this.keepsakes.rareCount === SIGHTINGS.length
      ? 'All twelve crossed off in your hand. Want to hear a story again?'
      : 'Every rare you bring down goes in my book. Find all twelve and you get my lucky charm. Pick a name for a lead.';
    return this.make('wick', [line], choices);
  }

  private describeLead(id: string): DialogView {
    const index = SIGHTINGS.findIndex((s) => s.id === id);
    const s = SIGHTINGS[index];
    const choices: DialogChoice[] = [];
    const lines = [s.lead];
    const slot = this.bounties.list().find((b) => b.id === id);
    if (slot?.done) choices.push({ id: 'bounty_turnin:' + id, label: `Collect ${s.marks} marks`, kind: 'turnin' });
    else if (slot?.accepted) choices.push({ id: 'bounty_track:' + id, label: 'Track ' + s.name, kind: 'more' });
    else if (this.keepsakes.hasProof(s.defId)) {
      choices.push({ id: 'trophy:' + s.defId, label: 'Hang this trophy', kind: 'more' });
    } else if (this.core.state.level < s.minLevel) {
      lines.push(`Come back at level ${s.minLevel}. I’ll keep an ear out.`);
    } else {
      choices.push({ id: 'hunt:' + id, label: `Take and track · ${s.marks} marks`, kind: 'accept' });
    }
    choices.push({ id: 'sightings:' + Math.floor(index / 4), label: 'Other sightings', kind: 'more' },
      { id: 'bounty', label: 'Bounty board', kind: 'bounty' });
    return this.make('wick', lines, choices);
  }

  private trophyView(npcId: string, lead = 'One good hook. Choose what goes on it.'): DialogView {
    const current = this.keepsakes.trophy;
    const choices: DialogChoice[] = this.keepsakes.trophies.filter(({ id }) => id !== current)
      .map(({ id, name }) => ({ id: `trophy:${id}`, label: name, kind: 'more' }));
    choices.push({ id: 'bounty', label: 'Bounty board', kind: 'bounty' }, { id: 'bye', label: 'Close', kind: 'bye' });
    return this.make(npcId, [lead], choices);
  }

  private villageKiteView(npcId: string, lead: string): DialogView {
    const choices: DialogChoice[] = BOARD_PATCHES.map(({ id, label }) => ({ id: `kite:${id}`, label, kind: 'more' }));
    choices.push({ id: 'bye', label: 'Come back later', kind: 'bye' });
    return this.make(npcId, [lead], choices);
  }

  private chimeRumoursView(): DialogView {
    const choices: DialogChoice[] = rumourRegions(this.core.state)
      .map(({ id, label }) => ({ id: `chime_where:${id}`, label, kind: 'more' }));
    choices.push({ id: 'chime_back', label: 'Back to Ora', kind: 'more' });
    return this.make('ora', ['Where are you headed? I know a few places worth listening.'], choices);
  }

  private chimeRumourView(region: ChimeRegion, another: boolean): DialogView {
    const state = this.core.state;
    const rumour = nextChimeRumour(state, region, another);
    if (!rumour) return this.chimeRumoursView();
    this.core.setFlag(CHIME_NOTE, rumour.chime);
    const choices: DialogChoice[] = [];
    if (nextChimeRumour(state, region, true)) {
      choices.push({ id: `chime_another:${region}`, label: 'Another lead in this area', kind: 'more' });
    }
    choices.push(
      { id: 'chime_rumours', label: 'Ask about a different area', kind: 'more' },
      { id: 'chime_back', label: 'Back to Ora', kind: 'more' },
      { id: 'bye', label: 'I’ll go and listen', kind: 'bye' },
    );
    return this.make('ora', [rumour.line, 'I’ve written that in your quest journal, love.'], choices);
  }

  /** Called on `npcTalked`. Resolves what the npc says, completing talk objectives. */
  onTalk(npcId: string): DialogView {
    const spoken = this.quests.talk(npcId);
    if (spoken.length) {
      const lines = spoken.flatMap((s) => s.lines);
      if (npcId === 'brisa' && spoken.some((s) => s.questId === 'sq_courier')) {
        const time = this.core.flag('courier_latest_ms');
        if (time > 0 && time < 61000) lines.unshift('Sixty-one stood for three years. It can sit down now. I want a rematch.');
        else if (time >= 61000) lines.unshift('I’ll keep sixty-one for now. You made me look at the clock twice, though.');
      }
      return this.set(this.make(npcId, lines.length ? lines : [this.greeting(npcId)], this.menuChoices(npcId)))!;
    }
    if (this.patchPending(npcId)) {
      return this.set(this.make(npcId, ['Which patch do you want?'], this.menuChoices(npcId)))!;
    }
    if (this.canAskMarenHome(npcId)) {
      return this.set(this.make(npcId, ['Everyone is aboard. I can take the bridle if you’d like to see the Reach from the deck.'], this.menuChoices(npcId)))!;
    }
    if (npcId === 'wick' && (this.bounties.hasTurnIn || this.keepsakes.nightWatchReady)) {
      return this.set(this.bountyView(npcId, 'Ah. Proof. I like proof.'))!;
    }
    if (npcId === 'brisa' && this.quests.isActive('mq03') && this.core.flag('first_road_passenger') &&
        !this.core.flag('brisa_first_road_thanks')) {
      this.core.setFlag('brisa_first_road_thanks');
      return this.set(this.make(npcId, [
        'The post came through dry. That’s a good road. I’ll fly it again.',
        'Pim saw something red pass below the clouds on my way in. Come over here and look.',
      ], this.menuChoices(npcId)))!;
    }
    if (npcId === 'fenn' && this.core.flag('lantern_tide_completed')) {
      const braid = this.core.flag('lantern_tide_wishes') >= 3;
      const response = braid ? 2 : 1;
      if (this.core.flag('fenn_tide_welcome') < response) {
        this.core.setFlag('fenn_tide_welcome', response);
        return this.set(this.make(npcId, braid ? [
          'Three wishes in one piece. Even the one I tied on backwards!',
          'I know that gold braid. I taught Pip the knot. Now you’ll have to think of a name for your lamp.',
        ] : [
          'A little blue one followed you home. Careful with her. She’s still learning to fly.',
          'The carp leave three wishes in their wake. Catch all three on one ride from Westgate and she’ll grow a tail of gold.',
        ], this.menuChoices(npcId)))!;
      }
    }
    const offers = this.quests.offersFor(npcId);
    if (offers.length) return this.set(this.offerView(npcId, offers[0].id))!;
    const progress = this.core.state.quests.active
      .map((qp) => QUESTS[qp.id])
      .find((q) => q?.giver === npcId && q.progress?.length);
    if (progress) {
      return this.set(this.make(npcId, [this.greeting(npcId), ...progress.progress!], this.menuChoices(npcId)))!;
    }
    const npc = NPCS[npcId];
    const shopLine = npc?.shop ? this.data(npcId).shopLine : undefined;
    const lines = [this.greeting(npcId), ...(shopLine ? [shopLine] : this.chatter(npcId))];
    return this.set(this.make(npcId, lines, this.menuChoices(npcId)))!;
  }

  /** Open a conversation: emits `npcTalked` (so quests see it) and returns the view. */
  open(npcId: string): DialogView | null {
    this.core.emit('npcTalked', { npcId });
    return this.current;
  }

  openDepartureBell(): DialogView | null {
    if (!this.quests.isComplete('mq10') || this.crew.ashore) return null;
    const choices: DialogChoice[] = CREW_VOYAGES.map((voyage) => ({ id: `voyage:${voyage}`, label: CREW_JOBS[voyage].title, kind: 'more' }));
    if (this.crew.selected) choices.push({ id: 'voyage:clear', label: 'Cancel the planned outing', kind: 'more' });
    choices.push({ id: 'bye', label: 'Leave the town docked', kind: 'bye' });
    const selected = this.crew.selected;
    const lead = selected ? CREW_JOBS[selected].departure : 'The market can spare you and a sail. Where shall we go?';
    return this.set(this.make('maren', [lead], choices));
  }

  close(): void {
    if (this.current) this.set(null);
  }

  /**
   * Pick a choice. Returns the next view, or null when the conversation ends.
   * Choices of kind 'shop' end the dialog: open the shop UI with id `choice.id.slice(5)`.
   */
  choose(choiceId: string): DialogView | null {
    const cur = this.current;
    if (!cur) return null;
    if (!cur.choices.some((choice) => choice.id === choiceId)) return cur;
    const npcId = cur.npcId;
    const [verb, arg] = choiceId.split(':') as [string, string | undefined];
    switch (verb) {
      case 'bye':
      case 'shop':
        return this.set(null);
      case 'patch': {
        const patch = BOARD_PATCHES.find((p) => p.id === arg);
        if (!patch || !this.choosePatch(patch.id)) return cur;
        const spoken = this.quests.talk(npcId).flatMap((s) => s.lines);
        const direction = 'A heart needs five slivers of windglass. Two are on the broken lines at Goatfell. Zephyrlings shed the rest. The ones in the Orchard count too.';
        const lines = spoken.length ? spoken : [direction];
        return this.set(this.make(npcId, [patch.line, ...lines], this.menuChoices(npcId)));
      }
      case 'maren_home':
        this.core.setFlag('kitewick_maren_home');
        return this.set(null);
      case 'chime_rumours':
        return this.set(this.chimeRumoursView());
      case 'chime_where':
      case 'chime_another':
        return this.set(this.chimeRumourView(arg as ChimeRegion, verb === 'chime_another'));
      case 'chime_back':
        return this.set(this.make(npcId, [this.greeting(npcId)], this.menuChoices(npcId)));
      case 'field_signs':
        return this.set(this.make(npcId, [
          'Compare a creature’s level to yours. Green and grey flags point down. Gold means it’s near your strength. Orange and red point up. Give red a wide berth.',
          'A crown marks an elite, a diamond marks a rare one. Those stay even if you grow stronger.',
          'Over a person, a gold exclamation mark means work is ready. Grey with a level means come back stronger. The blue question mark means they’re waiting for your report.',
        ], this.menuChoices(npcId)));
      case 'millstone_vane':
        return this.set(this.make(npcId, [
          'Fan the sail beside the wheel, then call your board into the wind. I’ll send a load along the line you leave.',
          'Take the wide arc over the wheel for sacks, or bank through the hollow for letters. Freight keeps its own slower road.',
          'Sign for the load when it arrives. Turn Kitewick’s return vane to bring the next one back to me.',
        ], this.menuChoices(npcId)));
      case 'ferry_salvage': {
        if (!this.ferry.deliver()) return cur;
        return this.set(this.make(npcId, ['You found all three. I’ll leave the seam where everyone can see it.'], this.menuChoices(npcId)));
      }
      case 'race': {
        if (arg !== 'stock' && arg !== 'exhibition') return cur;
        const result = this.courier.start(arg);
        if (!result.ok) return this.set(this.make(npcId, [result.reason ?? 'The clock is already running.'], this.menuChoices(npcId)));
        this.core.toast('Ninety seconds to the Kitewick dock. Go!', 'quest');
        return this.set(null);
      }
      case 'voyage': {
        if (arg === 'clear' && this.crew.select(null)) return this.set(null);
        if (!isCrewVoyage(arg) || !this.crew.select(arg)) return cur;
        this.bounties.track(null);
        this.core.toast(CREW_JOBS[arg].departure, 'quest');
        return this.set(null);
      }
      case 'trophies': return this.set(this.trophyView(npcId));
      case 'trophy': {
        if (!arg || !this.keepsakes.hangTrophy(arg)) return cur;
        return this.set(this.trophyView(npcId, 'I hung it where the light reaches. It can tell the story from there.'));
      }
      case 'village_kite': return this.set(this.villageKiteView(npcId, 'I’ll take the pattern from Ora and three lengths of kite silk from you. Pick the cloth.'));
      case 'kite': {
        const patch = BOARD_PATCHES.find(({ id }) => id === arg);
        if (!patch) return cur;
        const result = this.keepsakes.finishKite(patch.id);
        if (!result.ok) return this.set(this.villageKiteView(npcId, result.reason ?? 'Come back when you have the cloth.'));
        return this.set(this.make(npcId, ['The square has a kite of its own. Ask Ora which note I stitched on the tail.'], this.menuChoices(npcId)));
      }
      case 'offer':
        return this.set(this.offerView(npcId, arg!));
      case 'accept': {
        const ok = this.quests.accept(arg!);
        const q = QUESTS[arg!];
        if (ok && q.id === 'sq_courier') {
          this.bounties.track(null);
          this.quests.track(q.id);
        }
        const lines = ok
          ? [q.progress?.[0] ?? 'Good. Off you go, then.']
          : ['Hm. Perhaps another time.'];
        return this.set(this.make(npcId, lines, this.menuChoices(npcId)));
      }
      case 'sightings':
        return this.set(this.sightings(Number(arg)));
      case 'lead':
        return this.set(this.describeLead(arg!));
      case 'hunt': {
        const result = this.bounties.followLead(arg!);
        return this.set(result.ok ? null : this.bountyView(npcId, result.reason));
      }
      case 'night_watch':
        if (!this.keepsakes.claimWatch()) return cur;
        return this.set(this.bountyView(npcId, 'I counted the stones every night you were out. All twelve. Your turn to keep watch.'));
      case 'bounty':
        return this.set(this.bountyView(npcId));
      case 'bounty_accept': {
        const r = this.bounties.accept(arg!);
        return this.set(this.bountyView(npcId, r.ok ? 'Noted. Don\'t die; it ruins the ledger.' : r.reason));
      }
      case 'bounty_track':
        if (!arg) return cur;
        this.bounties.track(arg);
        return this.set(null);
      case 'bounty_turnin': {
        const r = this.bounties.turnIn(arg!);
        return this.set(this.bountyView(npcId, r.ok ? 'Paid in full. There\'s a fresh poster up already.' : r.reason));
      }
      case 'chat': {
        const lines = this.chatter(npcId);
        return this.set(this.make(npcId, lines.length ? lines : [this.greeting(npcId)], this.menuChoices(npcId)));
      }
      default:
        return cur;
    }
  }
}

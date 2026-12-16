/** Conversation resolver: quest talk / offers / progress / bounties / shops / chatter. */
import { DIALOG, FALLBACK_DIALOG, type ChatterCond, type NpcDialog } from '../data/dialog';
import { BOARD_PATCHES, type BoardPatch } from '../data/journey';
import { NPCS } from '../data/npcs';
import { QUESTS } from '../data/quests';
import { SHOPS } from '../data/shops';
import type { BountyBoard } from './bounties';
import type { RpgCore } from './core';
import type { DialogChoice, DialogView } from './events';
import type { QuestEngine } from './quests';
import type { Shops } from './shops';
import { FERRY_SALVAGE, type FerryShipment } from './ferry';
import type { CourierTrials } from './courier';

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

  private menuChoices(npcId: string, exclude?: string): DialogChoice[] {
    const out: DialogChoice[] = [];
    const board = this.quests.progress('mq02');
    if (npcId === 'tam' && board && this.quests.currentStep(board)?.id !== 'tam' && !this.core.flag('board_patch')) {
      for (const patch of BOARD_PATCHES) out.push({ id: `patch:${patch.id}`, label: patch.label, kind: 'more' });
    }
    if (npcId === 'maren' && this.core.flag('boss_defeated:vane') && !this.core.flag('kitewick_home') && !this.core.flag('kitewick_maren_home')) {
      out.push({ id: 'maren_home', label: 'Take us home, Maren', kind: 'more' });
    }
    if (npcId === 'ilse' && this.ferry.status === 'lost' && this.ferry.salvageCount === FERRY_SALVAGE.length) {
      out.push({ id: 'ferry_salvage', label: 'Return the ferry’s sailcloth', kind: 'turnin' });
    }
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
      } else {
        choices.push({ id: `bounty_accept:${b.id}`, label: `Take: ${b.title}`, kind: 'accept' });
      }
    }
    choices.push({ id: 'bye', label: this.data(npcId).bye ?? 'Goodbye', kind: 'bye' });
    return this.make(npcId, lines, choices);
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
    if (npcId === 'wick' && this.bounties.hasTurnIn) {
      return this.set(this.bountyView(npcId, 'Ah. Proof. I like proof.'))!;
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
        return this.set(this.make(npcId, [patch.line, ...spoken], this.menuChoices(npcId)));
      }
      case 'maren_home':
        this.core.setFlag('kitewick_maren_home');
        return this.set(null);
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
      case 'offer':
        return this.set(this.offerView(npcId, arg!));
      case 'accept': {
        const ok = this.quests.accept(arg!);
        const q = QUESTS[arg!];
        const lines = ok
          ? [q.progress?.[0] ?? 'Good. Off you go, then.']
          : ['Hm. Perhaps another time.'];
        return this.set(this.make(npcId, lines, this.menuChoices(npcId)));
      }
      case 'bounty':
        return this.set(this.bountyView(npcId));
      case 'bounty_accept': {
        const r = this.bounties.accept(arg!);
        return this.set(this.bountyView(npcId, r.ok ? 'Noted. Don\'t die; it ruins the ledger.' : r.reason));
      }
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

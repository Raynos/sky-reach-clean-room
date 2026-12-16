import { Vector3 } from 'three';
import { dampAngle } from '../../util/noise';
import type { KitewickPhase } from '../../world/kitewickJourney';
import type { Sites } from '../../world/sites';
import type { Rpg } from '../rpg';
import type { ReachActorPose } from './reachTravel';
import { BRISA_CREW_POST } from './reachWork';

export const CORWIN_CLOTH_POST = 'crew_corwin_cloth_delivery';
const SHIPMENT_STEP = 'ferry_shipment_step';

interface WorkPost {
  npc: string;
  site: string | null;
}

interface Transfer {
  action: 'unload' | 'cut' | 'carry_to_bench' | 'fit' | 'pass_to_brisa' | 'deliver';
  holder: WorkPost;
  receiver?: WorkPost;
  wait: number;
}

const TRANSFERS: readonly Transfer[] = [
  { action: 'unload', holder: { npc: 'corwin', site: CORWIN_CLOTH_POST }, receiver: { npc: 'ilse', site: 'crew_ilse_cloth_receive' }, wait: 1.5 },
  { action: 'cut', holder: { npc: 'ilse', site: null }, wait: 3.2 },
  { action: 'carry_to_bench', holder: { npc: 'ilse', site: 'crew_ilse_cloth_delivery' }, receiver: { npc: 'tam', site: 'crew_tam_cloth_receive' }, wait: 1.5 },
  { action: 'fit', holder: { npc: 'tam', site: null }, wait: 3.2 },
  { action: 'pass_to_brisa', holder: { npc: 'tam', site: 'crew_tam_cloth_delivery' }, receiver: { npc: 'brisa', site: BRISA_CREW_POST }, wait: 1.5 },
  { action: 'deliver', holder: { npc: 'brisa', site: null }, wait: 1.2 },
];

const TOWN_POSTS: Readonly<Record<string, readonly [number, number]>> = {
  [CORWIN_CLOTH_POST]: [19.8, -0.45],
  crew_ilse_cloth_receive: [18.25, -1.1],
  crew_ilse_cloth_delivery: [-9.95, -3.35],
  crew_tam_cloth_receive: [-11.4, -3.748],
  crew_tam_cloth_delivery: [19, -0.6],
};

export interface SailclothPose {
  readonly action: Transfer['action'];
  readonly holder: string;
  readonly receiver: string | null;
  readonly pos: Vector3;
  readonly yaw: number;
  /** Progress while both hands are at the hand-off point. */
  readonly transfer: number;
}

/** One physical roll; the current bearer is durable and the short movements can be retried. */
export class ShipmentWork {
  private active: Transfer | undefined;
  private elapsed = 0;
  private readonly hand = new Vector3();
  private readonly receivingHand = new Vector3();

  constructor(private readonly rpg: Rpg, private readonly sites: Sites) {
    const square = sites.get('kitewick_square');
    if (!square?.anchor || !square.platform) return;
    for (const [id, [x, z]] of Object.entries(TOWN_POSTS)) {
      sites.set(id, new Vector3(x, 0.055, z), { anchor: square.anchor, platform: square.platform });
    }
  }

  reset(): void {
    this.active = undefined;
    this.elapsed = 0;
  }

  prepare(phase: KitewickPhase): void {
    const { rpg, sites } = this;
    const status = rpg.ferry.status;
    let step = rpg.flag(SHIPMENT_STEP);
    const deck = sites.pos('ferry_deck');
    const wharf = sites.pos('kitewick_ferry');
    const home = !!deck && !!wharf && deck.distanceToSquared(wharf) < 11 * 11 && Math.abs(deck.y - wharf.y) < 1;
    const present = phase === 'moored' && !!sites.get(CORWIN_CLOTH_POST);
    if (present && !step && ((status === 'saved' && home) || status === 'repaired')) {
      step = 1;
      rpg.core.setFlag(SHIPMENT_STEP, step);
    }
    const transfer = present ? TRANSFERS[step - 1] : undefined;
    const next = transfer?.action === 'pass_to_brisa' && !rpg.quests.isComplete('mq03') ? undefined : transfer;
    if (next !== this.active) this.elapsed = 0;
    this.active = next;
  }

  target(npc: string): string | null | undefined {
    if (this.active?.holder.npc === npc) return this.active.holder.site;
    if (this.active?.receiver?.npc === npc) return this.active.receiver.site;
    return undefined;
  }

  finishStep(dt: number, atPost: (post: WorkPost) => boolean, sample: (npc: string) => ReachActorPose | undefined): void {
    const transfer = this.active;
    if (!transfer) return;
    const talk = this.rpg.dialog.current?.npcId;
    if (talk && (talk === transfer.holder.npc || talk === transfer.receiver?.npc)) return;
    if (!atPost(transfer.holder) || (transfer.receiver && !atPost(transfer.receiver))) {
      this.elapsed = 0;
      return;
    }
    if (transfer.receiver) {
      const holder = sample(transfer.holder.npc);
      const receiver = sample(transfer.receiver.npc);
      if (holder && receiver) {
        const yaw = Math.atan2(receiver.pos.x - holder.pos.x, receiver.pos.z - holder.pos.z);
        holder.yaw = dampAngle(holder.yaw, yaw, 7, dt);
        receiver.yaw = dampAngle(receiver.yaw, yaw + Math.PI, 7, dt);
      }
    }
    this.elapsed += dt;
    if (this.elapsed >= transfer.wait) this.rpg.core.addFlag(SHIPMENT_STEP);
  }

  pose(sample: (npc: string) => ReachActorPose | undefined): SailclothPose | null {
    const stage = this.active;
    if (!stage) return null;
    const holder = sample(stage.holder.npc);
    if (!holder) return null;
    const receiver = stage.receiver ? sample(stage.receiver.npc) : undefined;
    const progress = Math.min(1, this.elapsed / stage.wait);
    const hand = this.handAt(holder, this.hand);
    if (receiver) hand.lerp(this.handAt(receiver, this.receivingHand), progress);
    return { action: stage.action, holder: stage.holder.npc, receiver: stage.receiver?.npc ?? null,
      pos: hand, yaw: holder.yaw, transfer: progress };
  }

  private handAt(actor: ReachActorPose, out: Vector3): Vector3 {
    return out.set(actor.pos.x + Math.sin(actor.yaw) * 0.36, actor.pos.y + 0.98, actor.pos.z + Math.cos(actor.yaw) * 0.36);
  }
}

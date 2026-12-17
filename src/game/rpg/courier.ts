import type { Result } from './inventory';
import type { RpgCore } from './core';
import type { TrackedQuestView } from './quests';

export type CourierMode = 'stock' | 'exhibition';

interface Trial {
  mode: CourierMode;
  remaining: number;
}

export class CourierTrials {
  private trial: Trial | null = null;
  private last: { x: number; y: number; z: number } | null = null;

  constructor(private readonly core: RpgCore) {}

  get active(): Readonly<Trial> | null { return this.trial; }

  get tracker(): TrackedQuestView | null {
    const trial = this.trial;
    if (!trial) return null;
    const stepTitle = 'Race to the Kitewick dock';
    return {
      id: `courier_${trial.mode}`,
      title: trial.mode === 'stock' ? 'Brisa’s Stock Rematch' : 'Brisa’s Exhibition',
      kind: 'side', stepTitle, stepIndex: 0, stepCount: 1,
      objectives: [{ text: stepTitle, have: 0, need: 1, done: false, optional: false }],
      hint: 'kitewick_dock', timeLeft: Math.ceil(trial.remaining),
    };
  }

  get records(): { post: number | null; stock: number | null; exhibition: number | null } {
    const seconds = (id: string) => this.core.flag(`brisa_${id}_ms`) / 1000 || null;
    return { post: seconds('post'), stock: seconds('stock'), exhibition: seconds('exhibition') };
  }

  private stockEquipped(): boolean {
    return this.core.state.equipped.board === 'board_plank' && this.core.flag('board_fitting') === 0;
  }

  start(mode: CourierMode): Result {
    if (!this.core.state.quests.completed.includes('sq_courier')) return { ok: false, reason: 'Run Brisa’s first post before taking a rematch.' };
    if (this.trial) return { ok: false, reason: 'Brisa’s clock is already running.' };
    if (mode === 'stock' && !this.stockEquipped()) return { ok: false, reason: 'Equip Tam’s Plank with the stock fitting.' };
    this.trial = { mode, remaining: 90 };
    this.last = null;
    this.core.emit('courierChanged', { trial: { ...this.trial } });
    return { ok: true };
  }

  recordPost(): void {
    const time = this.core.flag('courier_latest_ms');
    if (time > 0 && time <= 90000) this.record('post', time);
  }

  finish(): void {
    if (!this.trial) return;
    const { remaining, mode } = this.trial;
    this.record(mode, Math.max(1, Math.round((90 - remaining) * 1000)));
    this.cancel();
  }

  private record(mode: CourierMode | 'post', milliseconds: number): void {
    const flag = `brisa_${mode}_ms`;
    const best = this.core.flag(flag);
    if (!best || milliseconds < best) this.core.setFlag(flag, milliseconds);
    const medal = `courier_medal:${mode}`;
    if (milliseconds < 61000 && !this.core.flag(medal)) {
      this.core.setFlag(medal);
      this.core.addMarks(mode === 'stock' ? 45 : mode === 'post' ? 35 : 25);
      this.core.toast('Brisa’s sixty-one seconds are beaten.', 'reward');
    }
  }

  observe(p: { x: number; y: number; z: number }, dt: number): void {
    if (!this.trial) return;
    const previous = this.last;
    if (previous && Math.hypot(previous.x - p.x, previous.y - p.y, previous.z - p.z) > 9 + dt * 90) {
      this.cancel('Brisa stopped the clock when you left the course.');
      return;
    }
    this.last = { x: p.x, y: p.y, z: p.z };
  }

  update(dt: number): void {
    const trial = this.trial;
    if (!trial) return;
    if (trial.mode === 'stock' && !this.stockEquipped()) {
      this.cancel('Stock runs keep the same fitting and plank from start to finish.');
      return;
    }
    const before = Math.ceil(trial.remaining);
    trial.remaining -= dt;
    if (trial.remaining <= 0) this.cancel('Brisa stopped the clock. Try the post again.');
    else if (Math.ceil(trial.remaining) < before) this.core.emit('courierChanged', { trial: { ...trial } });
  }

  cancel(reason?: string): void {
    if (!this.trial) return;
    this.trial = null;
    this.last = null;
    this.core.emit('courierChanged', { trial: null });
    if (reason) this.core.toast(reason, 'info');
  }
}

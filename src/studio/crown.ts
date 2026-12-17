import { Vector3 } from 'three';
import { bus } from '../core/events';
import type { Enemy } from '../game/contracts';
import { ALL_CROWN_LOCKS } from '../game/data/crown';
import type { Game } from '../game/game';
import { EYE } from '../player/player';

export const crownTakes = { harrow: 'Harrow', locks: 'Zephra’s locks', gale: 'Final gale' };
export type CrownTake = keyof typeof crownTakes;

const ARENA = 'storm_crown_arena';
const BOSS = 'storm_crown';
const TICK = 1 / 60;
export const EARLIER_QUESTS = ['mq01', 'mq02', 'mq03', 'mq04', 'mq05', 'mq06', 'mq07', 'mq08', 'mq09'];

/** Take a campaign checkpoint into the isolated Studio session. The director
 * owns the encounter, lock saves, damage, respawns and victory as usual. */
export class CrownTrial {
  private take: CrownTake = 'locks';
  private active = false;
  private released = false;
  private won = false;

  constructor(private game: Game, private cue: (message: string, duration?: number) => void, private refresh: () => void) {
    bus.on('bossPhase', ({ enemy, phase }) => {
      if (!this.active || !this.released) return;
      if (enemy.spawnId === `${BOSS}:zephra` && phase === 2) this.lockCue();
      if (enemy.spawnId === `${BOSS}:zephra` && phase === 3) {
        this.cue('Zephra is free. Switch to your fan as Harrow returns.', 7);
      }
      if (enemy.spawnId === BOSS && phase === 3) {
        this.cue('Dodge the gale. Use the Crown Vane during his tell to open him up.', 7);
      }
    });
    bus.on('enemyKilled', ({ enemy }) => {
      if (!this.active || enemy.spawnId !== BOSS) return;
      this.won = true;
      this.cue('Harrow has fallen.', 8);
      this.refresh();
    });
    bus.on('playerRespawned', () => {
      if (!this.active) return;
      const { player, rig, rpg, sites } = this.game;
      const at = sites.pos(ARENA)!;
      rig.snapBehind(Math.atan2(at.x - player.pos.x, at.z - player.pos.z));
      this.cue(rpg.crownCheckpoint.broken ? 'Broken collars stay broken. Walk into the ring to resume.'
        : 'Walk into the ring to challenge Harrow again.', 7);
    });
  }

  get ready(): boolean { return this.active && !this.released; }
  get finished(): boolean { return this.active && this.won; }

  leave(): void {
    if (!this.active) return;
    this.active = false;
    this.game.holdCombat = false;
  }

  start(take: CrownTake): void {
    const g = this.game;
    const { combat, director, player, rpg, sites } = g;
    const center = sites.pos(ARENA)!;
    this.take = take;
    this.active = true;
    this.released = this.won = false;
    g.holdCombat = true;

    const prior = rpg.core.state.quests;
    prior.active = [];
    prior.completed = [...EARLIER_QUESTS];
    prior.tracked = null;
    rpg.dev.setLevel(12);
    rpg.quests.checkAutoStart();
    rpg.dev.completeStep('mq10');
    rpg.dev.completeStep('mq10');
    rpg.quests.track('mq10');
    rpg.unlockShrine(BOSS);
    for (const item of ['fan_gale', 'xbow_bellows', 'board_plank']) {
      rpg.core.inventory.add(item, 1, { required: true, silent: true, equip: true });
    }
    rpg.core.inventory.add('tonic_major', 2, { silent: true });
    rpg.core.unlock('board');
    rpg.core.unlock('gust');
    if (take !== 'harrow') rpg.core.setFlag('crown_phase', take === 'locks' ? 2 : 3);
    if (take === 'gale') {
      rpg.core.setFlag('crown_locks', ALL_CROWN_LOCKS);
      rpg.core.setFlag('zephra_freed');
      rpg.flagEvent('zephra_lock', 3);
    }
    combat.setCrownCheckpoint(rpg.crownCheckpoint);

    const start = this.floor(center, take === 'gale' ? -10.6 : 0, take === 'gale' ? 8.4 : -10);
    player.resetRide(start, Math.atan2(center.x - start.x, center.z - start.z));
    if (take !== 'locks' && player.firstPerson) player.swapWeapon();
    // Update the real mq10 gate, then prime the requested act to its first live target.
    director.update(TICK);
    let target: Enemy | undefined;
    for (let i = 0; i < 100 && !target; i++) {
      combat.update(TICK);
      target = combat.enemies.find(e => e.alive && (take === 'locks'
        ? e.spawnId === `${BOSS}:zephra` && e.fx.phase === 2
        : e.spawnId === BOSS && e.fx.phase === (take === 'gale' ? 3 : 1)));
    }
    if (!target) {
      this.leave();
      this.cue('Restart this take to load the Crown fight.', 7);
      this.refresh();
      return;
    }
    if (take === 'locks') {
      this.faceFirstCollar(center, target);
      if (!player.firstPerson) player.swapWeapon();
      this.lockCue(3600);
    } else {
      this.face(start, target);
      this.fightCue(3600);
    }
    this.refresh();
  }

  release(): void {
    if (!this.ready) return;
    this.released = true;
    this.game.holdCombat = false;
    if (this.take === 'locks') this.lockCue();
    else this.fightCue(5);
    this.refresh();
  }

  update(): void {
    if (!this.ready) return;
    const { input } = this.game;
    if (Math.hypot(input.move.x, input.move.y) > 0.11 || input.pressed('attack') || input.pressed('dodge')
      || input.pressed('jump') || input.pressed('skill') || input.pressed('interact')) this.release();
  }

  private lockCue(duration = 8): void {
    const touch = this.game.hud.layout !== 'desk';
    this.cue(touch ? 'Aim at the bright collar. Hold the shot to pump, then release. Move when Zephra breathes.'
      : 'Aim at the bright collar. Hold K or the mouse button to pump, then release. Move when Zephra breathes.', duration);
  }

  private fightCue(duration: number): void {
    this.cue(this.take === 'harrow' ? 'Dodge Harrow’s charge. Close in while he recovers.'
      : 'Use the Crown Vane during Harrow’s wind-up, then strike while he’s exposed.', duration);
  }

  private floor(center: Vector3, x: number, z: number): Vector3 {
    const pos = center.clone().add(new Vector3(x, 0, z));
    pos.y = (this.game.physics.groundY(pos.x, pos.z, center.y + 4, 11) ?? center.y) + 0.05;
    return pos;
  }

  private faceFirstCollar(center: Vector3, dragon: Enemy): void {
    const { combat, physics, player } = this.game;
    const eye = new Vector3(0, EYE, 0);
    const collar = combat.aimPoint(dragon, player.pos, new Vector3());
    const angle = Math.atan2(collar.z - center.z, collar.x - center.x);
    for (const offset of [0, 0.35, -0.35, 0.7, -0.7, Math.PI]) {
      const pos = this.floor(center, 9 * Math.cos(angle + offset), 9 * Math.sin(angle + offset));
      if (physics.isOpenGround(pos) && physics.lineOfSight(pos.clone().add(eye), collar)) {
        this.face(pos, dragon);
        return;
      }
    }
    this.face(player.pos.clone(), dragon);
  }

  private face(pos: Vector3, target: Enemy): void {
    const { combat, player, rig } = this.game;
    const eye = pos.clone().add(new Vector3(0, EYE, 0));
    const look = combat.aimPoint(target, eye, new Vector3()).sub(eye);
    const yaw = Math.atan2(look.x, look.z);
    player.resetRide(pos, yaw);
    rig.snapBehind(yaw, Math.atan2(look.y, Math.hypot(look.x, look.z)));
    rig.idleLook = 0;
  }
}

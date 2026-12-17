import { Vector3 } from 'three';
import type { Player } from '../player/player';
import type { Zone } from './zone';

/** Mapped through the rock cutting before the climb over the wharf. */
export function orchardDive() {
  return [
    new Vector3(-184, 251.8, 6), new Vector3(-183.6, 251.76, 3.4), new Vector3(-182.3, 250.53, 2.04),
    new Vector3(-180.7, 248.35, 2.7), new Vector3(-178, 247.4, 4.4),
    new Vector3(-176, 247.25, 7.0), new Vector3(-173.5, 247.45, 8.2),
    new Vector3(-172, 248.3, 11.4), new Vector3(-169.5, 251.7, 13.25), new Vector3(-165, 255.8, 14.15),
    new Vector3(-153, 260.8, 13),
  ];
}

export class OrchardRun {
  readonly start: Vector3;
  readonly yaw = Math.PI / 2;
  readonly low: readonly Vector3[];
  readonly easy: readonly Vector3[];
  readonly landing = new Vector3(-119.9, 258.12, 16.7);
  readonly recovery = new Vector3(-175, 241.9, 7.2);

  constructor(zone: Zone) {
    this.start = zone.pt('orchard1', 4, 3, 0.06);
    const roof = [
      // Clear the eaves over Tam, then bank down the open slot between
      // the pump and the fruit stalls. A coasting exit misses both awnings.
      new Vector3(-138, 265.65, 13.4), new Vector3(-131, 264.4, 15.82),
      new Vector3(-125.6, 261.18, 17.43), this.landing.clone().add(new Vector3(0, 0.64, 0)),
    ];
    this.low = [
      ...orchardDive(), ...roof,
    ];
    this.easy = [
      new Vector3(-184, 253, 7.8), new Vector3(-176, 253.5, 11), new Vector3(-166, 255.4, 13),
      new Vector3(-153, 259.6, 12.5), ...roof,
    ];
    const coast = { exitSpeed: 8.5 };
    const under = zone.h.flows.addRiver('orchard_underpass', [...this.low], 2.8, 17.5, true, { ...coast, secondaryMouth: true });
    const over = zone.h.flows.addRiver('orchard_overpass', [...this.easy], 4.2, 19, true, coast);
    for (const run of [under, over]) zone.ways.add({
      id: run.id, kind: 'river', oneWay: true, needs: 'board',
      from: { place: 'orchard1', pos: this.start }, to: { place: 'kitewick', pos: this.landing },
      path: run.pts, width: run.radius, speed: run.speed,
    });
    const { x, y, z } = this.recovery;
    zone.h.physics.addBox(x, y - 0.2, z, 4.5, 0.2, 3, 0, { surface: 'wood' });
    const back = this.start.clone().add(new Vector3(-0.7, 0.08, 1.8));
    zone.ways.addFloor('orchard_recovery', 'Orchard net', this.recovery, 3.3);
    zone.recoveryVent(new Vector3(x - 2.4, y + 0.04, z), back, 5.5, 1.65, { from: 'orchard_recovery', to: 'orchard1', id: 'orchard:recovery' });
    zone.site('orchard_run', this.start, 0, this.yaw);
    zone.site('orchard_recovery', this.recovery, 0, this.yaw);
    zone.h.world.addClearing('orchard1', this.start.x, this.start.z, 4);
    zone.h.world.addClearing('kitewick', -155, 10, 11);
  }

  reset(player: Player): void {
    player.resetRide(this.start, this.yaw);
    if (player.canBoard) {
      player.toggleBoard();
      player.boardHold = true;
    }
  }
}

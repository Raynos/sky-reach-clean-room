import { Vector3 } from 'three';
import type { Player } from '../player/player';
import type { Zone } from './zone';

export class OrchardRun {
  readonly start: Vector3;
  readonly yaw = Math.PI / 2;
  readonly low: readonly Vector3[];
  readonly easy: readonly Vector3[];
  readonly landing = new Vector3(-125, 262.87, 13);
  readonly recovery = new Vector3(-175, 241.9, 7.2);

  constructor(zone: Zone) {
    this.start = zone.pt('orchard1', 4, 3, 0.06);
    this.low = [
      new Vector3(-181, 248.9, 8.7), new Vector3(-176, 247.6, 6.6), new Vector3(-172, 249.0, 5.8),
      new Vector3(-169, 253.0, 5.9), new Vector3(-162, 256.3, 8.4), new Vector3(-150, 260.8, 10),
      new Vector3(-138, 266.0, 12), new Vector3(-132, 265.0, 12.6),
    ];
    this.easy = [
      new Vector3(-184, 253, 7.8), new Vector3(-176, 253.5, 11), new Vector3(-166, 255.4, 13),
      new Vector3(-153, 259.6, 12.5), this.low[6], this.low[7],
    ];
    const under = zone.h.flows.addRiver('orchard_underpass', [...this.low], 2.8, 17.5);
    const over = zone.h.flows.addRiver('orchard_overpass', [...this.easy], 4.2, 19);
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
    if (player.canBoard) player.toggleBoard();
  }
}

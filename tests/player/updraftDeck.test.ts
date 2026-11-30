/**
 * An updraft and a deck (src/player/player.ts, Player.wind): the wind does not
 * blow through a moving deck under her (standing on Old Mossback where he lies
 * in the Great Updraft's column), nor lift her into the belly of one passing
 * overhead. The real Player on real (Rapier) physics, in a column at the
 * origin, with ground or a platform (a MovingPlatform, collision group
 * PLATFORM) above or below her.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { BoxGeometry, Object3D, Vector3 } from 'three';
import type { Input } from '../../src/core/input';
import { Physics } from '../../src/core/physics';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { Flows } from '../../src/world/flow';
import { seeded } from '../combat/helpers';

const DT = 1 / 60;

const pad = {
  move: { x: 0, y: 0 },
  look: { x: 0, y: 0 },
  scheme: 'keyboard',
  pressed: () => false,
  held: () => false,
};
const rig = {
  yaw: 0, pitch: -0.12, ads: 0, adsTarget: 0, fp: 0, position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
  look() {}, shake() {}, dip() {}, recoil() {},
};

/** A 20 x 20 m slab whose top is at `top`: world ground, or a moving deck. */
type Slab = { kind: 'ground' | 'deck'; top: number; thick?: number };

let rpg: Rpg | null = null;
afterEach(() => {
  rpg?.dispose();
  rpg = null;
});

/** Her in the column at (0, y, 0) with these slabs about, and the column blowing from far below to far above. */
async function setup(y: number, slabs: Slab[]): Promise<{ player: Player; frames(s: number, each?: () => void): void }> {
  const physics = await Physics.create(-400);
  for (const s of slabs) {
    const t = s.thick ?? 1;
    if (s.kind === 'ground') {
      physics.addBox(0, s.top - t / 2, 0, 10, t / 2, 10);
    } else {
      const g = new BoxGeometry(20, t, 20).translate(0, s.top - t / 2, 0);
      physics.addPlatform(`deck${s.top}`, new Object3D(), new Float32Array(g.getAttribute('position').array), new Uint32Array(g.getIndex()!.array));
    }
  }
  physics.step(DT);
  const flows = new Flows();
  flows.addUpdraft('column', 0, 0, -300, 300, 7, 26);
  rpg = createRpg({ storage: memoryStorage(), rng: seeded(3), now: () => 0, autoload: false });
  const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
  player.flow = flows;
  player.teleport(new Vector3(0, y, 0), 0);
  return {
    player,
    frames(seconds, each) {
      for (let i = 0; i < Math.round(seconds / DT); i++) {
        physics.step(DT);
        player.update(DT);
        each?.();
      }
    },
  };
}

describe('an updraft and a deck', () => {
  it('stood on ground in the column, the wind takes her off her feet (the rig works)', async () => {
    const { player, frames } = await setup(0.05, [{ kind: 'ground', top: 0 }]);
    let top = -Infinity;
    frames(2, () => void (top = Math.max(top, player.pos.y)));
    expect(top).toBeGreaterThan(3);
  });

  it('stood on a deck in the column (Mossback lying in the Great Updraft), the wind does not blow through it', async () => {
    const { player, frames } = await setup(0.05, [{ kind: 'deck', top: 0 }]);
    let top = -Infinity;
    frames(3, () => void (top = Math.max(top, player.pos.y)));
    expect(top).toBeLessThan(0.5);
    expect(player.grounded).toBe(true);
  });

  it('in the air over a deck up to 14 m below her, the wind does not hold her up: she falls', async () => {
    const { player, frames } = await setup(10, [{ kind: 'deck', top: 0 }]);
    frames(0.6);
    expect(player.pos.y).toBeLessThan(7);
  });

  it('in the air over a deck farther down than that, the wind holds her up (on foot it slows her fall to a hover)', async () => {
    const { player, frames } = await setup(30, [{ kind: 'deck', top: 0 }]);
    frames(0.6);
    expect(player.pos.y).toBeGreaterThan(29);
  });

  it('under a deck up to 16 m overhead (a mover passing over the column), the wind does not lift her into its belly: she falls', async () => {
    // (cast from half a metre over her feet: a deck whose underside is 14 m up)
    const { player, frames } = await setup(0, [{ kind: 'deck', top: 15, thick: 1 }]);
    frames(0.6);
    expect(player.pos.y).toBeLessThan(-3);
  });

  it('under a deck farther overhead than that, the wind holds her up', async () => {
    const { player, frames } = await setup(0, [{ kind: 'deck', top: 31, thick: 1 }]);
    frames(0.6);
    expect(player.pos.y).toBeGreaterThan(-1);
  });
});

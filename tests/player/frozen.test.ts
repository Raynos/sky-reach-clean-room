/**
 * A frozen player (dialog open, respawn fade) cannot fight back, so nothing
 * may hurt them: `invulnerable` is true and `applyHit` refuses the hit.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import type { Physics } from '../../src/core/physics';
import type { Input } from '../../src/core/input';
import type { IncomingHit } from '../../src/game/contracts';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { seeded } from '../combat/helpers';

let rpg: Rpg | null = null;
afterEach(() => {
  rpg?.dispose();
  rpg = null;
});

/** A Player with a real rpg; physics, input and camera are never touched by applyHit except rig.shake. */
function makePlayer(): { player: Player; rpg: Rpg } {
  rpg = createRpg({ storage: memoryStorage(), rng: seeded(3), now: () => 0, autoload: false });
  const rig = { shake() {} } as unknown as CameraRig;
  const player = new Player({} as Physics, {} as Input, rig, rpg);
  return { player, rpg };
}

const hit = (damage = 10): IncomingHit => ({ damage, knock: new Vector3(1, 0, 0), kind: 'melee', source: null, heavy: false });

describe('player frozen', () => {
  it('is invulnerable while frozen and applyHit refuses the hit', () => {
    const { player, rpg } = makePlayer();
    expect(player.invulnerable).toBe(false);
    player.frozen = true;
    expect(player.invulnerable).toBe(true);
    const hp = rpg.hp;
    expect(player.applyHit(hit())).toBe(false);
    expect(rpg.hp).toBe(hp);
    expect(player.vel.length()).toBe(0);
  });

  it('takes hits again once unfrozen', () => {
    const { player, rpg } = makePlayer();
    player.frozen = true;
    player.frozen = false;
    expect(player.invulnerable).toBe(false);
    const hp = rpg.hp;
    expect(player.applyHit(hit())).toBe(true);
    expect(rpg.hp).toBeLessThan(hp);
  });
});

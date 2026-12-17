import { beforeAll, expect, it } from 'vitest';
import { bus } from '../../src/core/events';
import { chalkMark } from '../../src/world/kitewick/range';
import { practiceKitePosition, type PracticeKite } from '../../src/game/combat/practiceKites';
import { bindStandIn, buildRealWorld, type BuiltWorld } from './harness';
import type { Vector3 } from 'three';

let B: BuiltWorld;
beforeAll(async () => { B = await buildRealWorld(); });

it('hits three live mooring kites from Corwin’s chalk mark at 20 Hz and returns one after seven seconds', () => {
  const { player, rpg, combat } = bindStandIn(B, { director: false });
  const progress = rpg.core.state.quests;
  progress.active = [];
  progress.completed = ['mq01', 'mq02', 'mq03'];
  progress.tracked = null;
  rpg.dev.setLevel(12);
  rpg.quests.checkAutoStart();
  for (let i = 0; i < 3; i++) expect(rpg.dev.completeStep('mq04')).toBe(true);
  const step = () => rpg.quests.currentStep(rpg.quests.progress('mq04')!)?.id;
  expect(step()).toBe('kites');

  const at = chalkMark(B.sites.pos('kitewick_dock')!);
  at.y = (B.physics.groundY(at.x, at.z, at.y + 2, 4) ?? at.y) + 0.04;
  expect(B.physics.isOpenGround(at)).toBe(true);
  player.teleport(at);
  const eye = at.clone();
  eye.y += 1.56;
  const dt = 1 / 20;
  const frame = () => {
    B.physics.step(dt);
    B.sites.update();
    combat.update(dt);
    rpg.update(dt);
    B.zone.update(dt);
  };
  frame();
  const kites = (B.zone as unknown as { targets: (PracticeKite & { pos: Vector3 })[] }).targets;
  const hits: { index: number; time: number }[] = [];
  const unlisten = bus.on('practiceKiteHit', ({ index }) => hits.push({ index, time: B.zone.time }));
  try {
    for (let i = 0; i < 3; i++) {
      const target = kites.find((kite) => kite.alive && B.physics.lineOfSight(eye, kite.pos));
      expect(target, `visible kite for shot ${i + 1}`).toBeDefined();
      const dir = target!.pos.clone().sub(eye).normalize();
      const origin = eye.clone().addScaledVector(dir, 0.6);
      const shot = combat.playerShoot({ kind: 'spark', origin, dir, charge: 1 });
      for (let n = 0; n < 8 && shot.alive; n++) frame();
      expect(shot.alive).toBe(false);
      expect(target!.alive).toBe(false);
      expect(hits).toHaveLength(i + 1);
    }
    expect(new Set(hits.map(({ index }) => index)).size).toBe(3);
    expect(rpg.flag('kite_target_shot')).toBe(3);
    expect(step()).toBe('orders');

    const first = hits[0];
    const kite = kites[first.index];
    const returnAt = first.time + 7;
    while (B.zone.time < returnAt - dt * 2) frame();
    expect(kite.alive).toBe(false);
    while (B.zone.time < returnAt + dt * 2) frame();
    expect(kite.alive).toBe(true);
    expect(kite.pos).toEqual(practiceKitePosition(kite, B.zone.time, kite.pos.clone()));
    expect(hits).toHaveLength(3);
  } finally {
    unlisten();
  }
});

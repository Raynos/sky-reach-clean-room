import { afterEach, describe, expect, it } from 'vitest';
import { harness, ISLAND_Y, v, type Harness } from './helpers';

let h: Harness | undefined;
afterEach(() => h?.dispose());

describe('named hunts', () => {
  it('Whistling Meg’s split puffs leave a counter line down the middle', () => {
    h = harness({ R: 40, level: 5 });
    const { combat, player } = h;
    const meg = combat.spawnOne('elite_meg', v(6, ISLAND_Y, 0), 5, { engaged: true });
    let split = 0;
    h.run(3, () => {
      const puffs = combat.projectiles.filter((p) => p.kind === 'enemyPuff' && p.alive);
      if (puffs.length === 2) split = Math.max(split, puffs[0].vel.angleTo(puffs[1].vel));
    });
    expect(split).toBeCloseTo(0.63, 1);
    expect(player.hits).toHaveLength(0);
    expect(meg.grounded).toBe(true);
    expect(meg.fx.groundedOpening).toBe(1);
  });

  it('Mother Gloom sends a jumpable screech under other waiting wings', () => {
    h = harness({ R: 30, level: 3, seed: 36 });
    const { combat, player } = h;
    const mother = combat.spawnOne('elite_mothergloom', v(4.5, ISLAND_Y, 0), 8, { engaged: true });
    const wing = combat.spawnOne('gloomwing', v(-4, ISLAND_Y, 0), 6, { engaged: true });
    let grounded = false;
    h.run(2.8, () => {
      if (combat.hazards.some((hazard) => hazard.kind === 'gust')) player.pos.y = ISLAND_Y + 1.1;
      if (mother.grounded && mother.fx.groundedOpening) grounded = true;
    });
    expect(grounded).toBe(true);
    expect(h.of('enemyAttack').some(({ enemy, attackId }) => enemy === mother && attackId === 'brood_screech')).toBe(true);
    const end = h.of('enemyThreatEnded').find(({ enemy }) => enemy === mother)!;
    const otherTell = h.of('enemyAttack').find(({ enemy, phase }) => enemy === wing && phase === 'windup')!;
    expect(otherTell.time!).toBeGreaterThanOrEqual(end.time);
    expect(player.hits).toHaveLength(0);
  });

  it('the Echoing Warden has a delayed return shockwave even after its cast is over', () => {
    h = harness({ R: 40, level: 10, pz: 6 });
    const { combat, player } = h;
    const echo = combat.spawnOne('elite_echo', v(0, ISLAND_Y, 0), 10, { engaged: true });
    let evaded = false;
    let sawDelay = false;
    h.run(3.1, () => {
      if (!evaded && echo.state === 'windup') {
        evaded = true;
        player.pos.x = 2.4;
      }
      if (combat.hazards.some((hazard) => hazard.kind === 'line' && hazard.delay > 0)) sawDelay = true;
    });
    expect(sawDelay).toBe(true);
    const beams = h.of('aoeTelegraph').filter((t) => t.source === echo && t.kind === 'line');
    expect(beams).toHaveLength(2);
    expect(beams[0].dir!.dot(beams[1].dir!)).toBeCloseTo(-1);
    expect(beams[1].time).toBeCloseTo(14 / 12 + 0.65);
    expect(h.of('enemyThreatEnded').some(({ enemy }) => enemy === echo)).toBe(false);
    expect(player.hits).toHaveLength(0);
    player.pos.x = 0;
    h.run(2);
    expect(player.hits.some(({ source }) => source === echo)).toBe(true);
    expect(h.of('enemyThreatEnded').some(({ enemy }) => enemy === echo)).toBe(true);
  });

  it('Skyrender shows where its diver’s shadow will discharge, with time to move again', () => {
    h = harness({ R: 40, level: 11, pz: 12 });
    const { combat, player } = h;
    const crow = combat.spawnOne('elite_skyrender', v(0, ISLAND_Y, 0), 11, { engaged: true });
    let dodged = false;
    h.run(3.2, () => {
      if (dodged || crow.attackId !== 'dive' || crow.state !== 'windup') return;
      dodged = true;
      player.pos.x = 4;
    });
    expect(h.of('aoeTelegraph').find((t) => t.source === crow && t.kind === 'circle')?.time).toBe(0.88);
    expect(player.hits).toHaveLength(0);
  });
});

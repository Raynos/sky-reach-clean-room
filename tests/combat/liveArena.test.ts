import { Vector3 } from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bus } from '../../src/core/events';
import type { Input } from '../../src/core/input';
import { createCombat } from '../../src/game/combat';
import type { Enemy } from '../../src/game/contracts';
import { AMBIENT_SPAWNS } from '../../src/game/data/spawns';
import { MAIN_QUEST_IDS } from '../../src/game/data/quests';
import { createDirector } from '../../src/game/director';
import { islandPoint } from '../../src/game/director/spawner';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { rebound } from '../../src/world/rootvault/bellows';
import { heartAngle } from '../../src/world/rootvault/roots';
import { buildRealWorld, printOut, type BuiltWorld } from '../world/harness';
import { seeded } from './helpers';

const DT = 1 / 60;
const PRINT = !!(globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.COMBAT_PRINT;
let world: BuiltWorld;
let rpg: Rpg | undefined;
beforeAll(async () => { world = await buildRealWorld(); }, 20_000);
afterAll(() => rpg?.dispose());

function footPlayer(level: number, fan: string, seed: number) {
  const { physics, flows } = world;
  rpg?.dispose();
  const kit = rpg = createRpg({ storage: memoryStorage(), rng: seeded(seed + 1), autoload: false });
  kit.dev.setLevel(level);
  if (!kit.has(fan)) kit.dev.give(fan);
  kit.equip(fan);
  expect(kit.weapon('melee')?.itemId).toBe(fan);
  const pad = {
    move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'keyboard', press: '',
    pressed(a: string) { return a === this.press; },
    held() { return false; },
  };
  const rig = {
    yaw: 0, pitch: -0.12, ads: 0, adsTarget: 0, fp: 0,
    position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
    look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; },
  };
  const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, kit);
  player.flow = flows;
  const combat = createCombat({ world: physics, player, stats: () => kit.combatStats(), rng: seeded(seed) });
  player.combat = combat;
  const step = () => {
    physics.step(DT);
    player.update(DT);
    combat.update(DT);
    kit.update(DT);
  };
  return { player, pad, rig, combat, kit, step };
}

describe('scripted player inputs on the real Crown floor', () => {
  it('runs to the Crown wheel under pursuit and turns the gale into a reachable live punish', () => {
    const { player, pad, rig, combat, kit, step } = footPlayer(12, 'fan_gale', 17);
    const center = world.sites.get('storm_crown_arena')!.pos;
    const vane = world.sites.interactable('crown_gale_vane')!;
    const start = vane.pos.clone().sub(center).setY(0).normalize().multiplyScalar(7.4).add(vane.pos);
    start.y = world.physics.groundY(start.x, start.z, center.y + 5, 8)! + 0.04;
    const toward = (pos: Vector3) => Math.atan2(pos.x - player.pos.x, pos.z - player.pos.z);
    player.resetRide(start, Math.atan2(vane.pos.x - start.x, vane.pos.z - start.z));
    kit.core.state.quests.active = [];
    kit.core.state.quests.completed = MAIN_QUEST_IDS.slice(0, -1);
    kit.quests.checkAutoStart();
    kit.dev.completeStep('mq10');
    kit.dev.completeStep('mq10');
    kit.core.setFlag('crown_phase', 3);
    kit.core.setFlag('crown_locks', 7);
    kit.core.setFlag('zephra_freed');
    // A previous attempt used the wheel. The lasting flag must not spend this attempt's counter.
    kit.core.setFlag('crown_gale_turned', 1);
    const director = createDirector({
      rpg: kit, combat, player, sites: world.sites, islands: world.world.byId, world: world.physics,
      ways: world.zone.ways, input: pad,
    }, { storage: memoryStorage(), ambient: [], happenings: false });
    const tick = () => {
      step();
      world.sites.update();
      director.update(DT);
    };
    try {
      const counter: { time: number; beat: 'release' | 'land'; pos: Vector3 }[] = [];
      let time = 0;
      const off = bus.on('crownGaleCounter', e => counter.push({ time, beat: e.phase, pos: e.landing }));
      try {
        pad.move.y = 1;
        let tracked: Enemy | undefined;
        let beforeMove: Vector3 | undefined;
        for (; time < 2 && counter.length === 0; time += DT) {
          tracked ??= combat.enemies.find(enemy => enemy.defId === 'boss_vane');
          beforeMove ??= tracked?.pos.clone();
          rig.yaw = toward(vane.pos);
          pad.move.y = player.pos.distanceTo(vane.pos) > 1.6 ? 1 : 0;
          pad.press = director.prompt?.id === vane.id ? 'interact' : '';
          tick();
        }
        expect(counter.map(e => e.beat)).toEqual(['release']);
        const harrow = tracked!;
        expect(harrow.pos.distanceTo(beforeMove!)).toBeGreaterThan(1);
        expect(kit.flag('crown_gale_turned')).toBe(1);
        const hp = harrow.hp;
        pad.press = '';
        pad.move.y = 0;
        while (counter.length < 2 && time < 3.3) {
          time += DT;
          tick();
        }
        expect(counter.map(e => e.beat)).toEqual(['release', 'land']);
        expect(harrow.hp).toBe(hp);
        expect(harrow.pos.distanceTo(vane.pos)).toBeLessThan(5.5);
        expect(harrow.grounded).toBe(true);
        const afterTouchdown = time;
        let nextSwing = 0;
        while (time < afterTouchdown + 4) {
          time += DT;
          rig.yaw = toward(harrow.pos);
          const gap = player.pos.distanceTo(harrow.pos);
          pad.move.y = gap > 2.15 ? 1 : 0;
          pad.press = '';
          if (gap <= 2.9 && time >= nextSwing) {
            pad.press = 'attack';
            nextSwing = time + 0.3;
          }
          tick();
        }
        if (PRINT) printOut(`Crown counter ${JSON.stringify({ time, counter, damage: hp - harrow.hp, hp: kit.hp })}`);
        expect(hp - harrow.hp).toBeGreaterThan(350);
        expect(harrow.state).toBe('stagger');
        expect(kit.hp).toBe(kit.maxHp);
        expect(harrow.alive).toBe(true);
      } finally {
        off();
      }
    } finally {
      director.dispose();
    }
  }, 20_000);

  it.each([
    { level: 11, act: 'first' },
    { level: 12, act: 'first' },
    { level: 12, act: 'final' },
  ])('finishes Harrow’s $act act at level $level on the quest fan after missing openings', ({ level, act }) => {
    const { player, pad, rig, combat, kit, step } = footPlayer(level, 'fan_gale', level + 5);
    const center = world.sites.get('storm_crown_arena')!.pos;
    const start = center.clone().add(new Vector3(0, 0, 7));
    start.y = world.physics.groundY(start.x, start.z, center.y + 5, 12)! + 0.06;
    player.resetRide(start, Math.PI);
    if (act === 'final') combat.setCrownCheckpoint({ phase: 'final', broken: 7, galeTurned: false });
    combat.addSpawnGroup({
      id: 'storm_crown', defId: 'boss_vane', center, radius: 28, count: 1, level: 12, respawn: 0, rareChance: 0,
    });
    step();
    const harrow = combat.enemies.find((e) => e.kind === 'vane')!;
    let time = 0;
    let nextSwing = 0;
    let usedTonic = 0;
    let missed = 0;
    let dodgeWindow = 0;
    let reachTime = 0;
    let landed = 0;
    let dodge = 0;
    let previousState: Enemy['state'] = 'idle';
    const warning = { lane: null as { x: number; z: number; dx: number; dz: number } | null };
    let opening = 0;
    const off = bus.on('enemyHit', ({ enemy, fromPlayer }) => {
      if (enemy === harrow && fromPlayer) landed++;
    });
    const offLane = bus.on('aoeTelegraph', (t) => {
      if (t.source === harrow && t.kind === 'line' && t.dir) {
        warning.lane = { x: t.pos.x, z: t.pos.z, dx: t.dir.x, dz: t.dir.z };
      }
    });
    try {
      while (time < 170 && (act === 'first' ? harrow.fx.phase < 2 : harrow.alive) && player.alive) {
        time += DT;
        const dx = harrow.pos.x - player.pos.x, dz = harrow.pos.z - player.pos.z;
        const d = Math.hypot(dx, dz);
        rig.yaw = Math.atan2(dx, dz);
        pad.press = '';
        pad.move.x = pad.move.y = 0;
        if (harrow.state === 'recover' && previousState !== 'recover') opening++;
        const skip = harrow.state === 'recover' && opening % 5 === 2;
        if (skip && previousState !== 'recover') missed++;
        previousState = harrow.state;
        if (d < 3.4 && Math.abs(player.pos.y - harrow.pos.y) < 2.3 && !harrow.fx.untargetable) reachTime += DT;

        const safe = harrow.state === 'recover' || harrow.state === 'stagger';
        if (safe && !skip && d > 2.25) pad.move.y = 1;
        if (safe && !skip && d < 3.2 && time >= nextSwing) {
          pad.press = 'attack';
          nextSwing = time + 0.27;
        }
        if (harrow.state === 'chase' && d > 4.3) pad.move.y = 0.8;

        if (harrow.state === 'windup') {
          const line = warning.lane;
          if (harrow.attackId === 'dash' && line) {
            const across = (player.pos.x - line.x) * line.dz - (player.pos.z - line.z) * line.dx;
            if (Math.abs(across) < 2.8) {
              const side = across >= 0 ? 1 : -1;
              const sx = line.dz * side, sz = -line.dx * side;
              pad.move.x = -sx * Math.cos(rig.yaw) + sz * Math.sin(rig.yaw);
              pad.move.y = sx * Math.sin(rig.yaw) + sz * Math.cos(rig.yaw);
              if (harrow.stateTime > 0.65 && dodgeWindow <= time) {
                pad.press = 'dodge';
                dodge++;
                dodgeWindow = time + 1.25;
              }
            }
          } else if (harrow.attackId === 'whirl' && d < 4.55) {
            pad.move.y = -1;
          } else if (harrow.attackId === 'hawks') {
            pad.move.x = 1;
          }
        }

        if (harrow.attackId === 'hawks' && (harrow.state === 'attack' || safe)) {
          pad.move.x = 0.65;
        }
        if ((harrow.attackId === 'gust' || harrow.attackId === 'gale_sweep') && harrow.state === 'attack' && dodgeWindow <= time) {
          pad.move.x = 1;
          pad.press = 'dodge';
          dodgeWindow = time + 1.25;
          dodge++;
        }
        if (kit.hp < kit.maxHp * 0.55 && kit.vitals.useTonic().ok) usedTonic++;
        step();
      }
    } finally {
      off();
      offLane();
    }
    const evidence = { time, reachTime, missed, landed, dodge, usedTonic, hp: kit.hp, bossHp: harrow.hp, phase: harrow.fx.phase };
    if (PRINT) printOut(`Harrow ${act} act level ${level} ${JSON.stringify(evidence)}`);
    expect(evidence).toMatchObject({ phase: act === 'first' ? 2 : 3 });
    expect(player.alive).toBe(true);
    if (act === 'first') {
      expect(time).toBeGreaterThanOrEqual(60);
      expect(time).toBeLessThanOrEqual(150);
    } else {
      expect(harrow.alive).toBe(false);
      expect(time).toBeLessThan(170);
    }
    expect(missed).toBeGreaterThan(0);
    expect(reachTime).toBeGreaterThan(15);
  }, 20_000);
});

describe('the real Goatfell meadow', () => {
  it('hunts all three sliver wisps with normal level-two movement and the reed fan', () => {
    const { player, pad, rig, combat, kit, step } = footPlayer(2, 'fan_reed', 42);
    const group = AMBIENT_SPAWNS.find((s) => s.id === 'goatfell_wisps')!;
    const center = new Vector3();
    expect(islandPoint(world.world.byId.get(group.island)!, group.off![0], group.off![1], center)).toBe(true);
    const start = world.sites.get('windglass_line_1')!.pos.clone();
    start.y = world.physics.groundY(start.x, start.z, start.y + 4, 10)! + 0.03;
    player.resetRide(start, Math.atan2(center.x - start.x, center.z - start.z));
    combat.addSpawnGroup({ ...group, center, respawn: 0 });
    step();
    const deaths = new Set<Enemy>();
    const groundedAttacks = new Set<Enemy>();
    let time = 0;
    let nextSwing = 0;
    let returns = 0;
    const off = [
      bus.on('enemyHit', ({ enemy, fromPlayer }) => {
        if (fromPlayer && enemy.spawnId === group.id && enemy.grounded) groundedAttacks.add(enemy);
      }),
      bus.on('enemyKilled', ({ enemy, byPlayer }) => {
        if (byPlayer && enemy.spawnId === group.id) deaths.add(enemy);
      }),
      bus.on('puffReversed', () => returns++),
    ];
    try {
      while (time < 55 && deaths.size < 3 && player.alive) {
        time += DT;
        let next: Enemy | undefined;
        let best = Infinity;
        for (const e of combat.enemies) {
          if (!e.alive || e.spawnId !== group.id) continue;
          const score = e.pos.distanceTo(player.pos) - (e.fx.groundedOpening ? 4 : 0);
          if (score < best) { best = score; next = e; }
        }
        if (!next) break;
        pad.press = '';
        pad.move.x = pad.move.y = 0;
        const dx = next.pos.x - player.pos.x, dz = next.pos.z - player.pos.z;
        const d = Math.hypot(dx, dz);
        rig.yaw = Math.atan2(dx, dz);
        const puff = combat.projectiles.find((p) => p.kind === 'enemyPuff' && !p.fromPlayer &&
          p.pos.distanceToSquared(player.pos) < 3.35 ** 2);
        if (puff && returns === 0 && time >= nextSwing) {
          rig.yaw = Math.atan2(puff.pos.x - player.pos.x, puff.pos.z - player.pos.z);
          pad.move.y = 0.25;
          pad.press = 'attack';
          nextSwing = time + 0.35;
        } else if (next.fx.groundedOpening || next.state === 'recover' || next.state === 'stagger') {
          if (d > 2.1) pad.move.y = 1;
          if (d < 3.05 && time >= nextSwing) {
            pad.press = 'attack';
            nextSwing = time + 0.28;
          }
        } else if (next.attackId === 'puff' && next.state === 'windup' && next.stateTime > 0.45 && returns > 0) {
          pad.move.x = 0.8;
        } else if (d > 7.3) {
          pad.move.y = 1;
        }
        if (kit.hp < kit.maxHp * 0.5) kit.vitals.useTonic();
        step();
      }
    } finally {
      for (const unsubscribe of off) unsubscribe();
    }
    const evidence = { time, kills: deaths.size, returns, groundedTargets: groundedAttacks.size, hp: kit.hp };
    if (PRINT) printOut(`Goatfell level 2 ${JSON.stringify(evidence)}`);
    expect(evidence).toMatchObject({ kills: 3, groundedTargets: 3 });
    expect(returns).toBeGreaterThan(0);
  }, 12_000);
});

describe('Lanternwood’s return path', () => {
  it('lets a level-one rider rest at the shrine and walk back to the glow bridge', () => {
    const wake = world.sites.get('lanternwood')!.pos;
    const rim = world.zone.ways.ways.find(w => w.id === 'glow:kitewick-lanternwood')!.to.pos;
    for (const seed of [1, 28, 501, 92]) {
      const { player, pad, rig, combat, kit, step } = footPlayer(1, 'fan_reed', seed);
      player.resetRide(wake.clone(), 0);
      const forest = world.world.byId.get('lanternwood')!;
      for (const group of AMBIENT_SPAWNS.filter(s => s.island === 'lanternwood' && !s.fromBounty)) {
        const center = new Vector3();
        expect(islandPoint(forest, group.off![0], group.off![1], center)).toBe(true);
        combat.addSpawnGroup({ ...group, center, respawn: 0 });
      }
      const threats = new Set<string>();
      let remaining = Infinity;
      for (let i = 0; i < 60 * 35; i++) {
        if (i >= 60 * 14) {
          rig.yaw = Math.atan2(rim.x - player.pos.x, rim.z - player.pos.z);
          pad.move.y = 1;
          remaining = Math.hypot(rim.x - player.pos.x, rim.z - player.pos.z);
          if (remaining < 2) break;
        }
        step();
        for (const mob of combat.enemies) if (mob.engaged) threats.add(mob.spawnId ?? mob.defId);
      }
      if (PRINT) printOut(`Lanternwood ${seed}, ${remaining.toFixed(1)} m to bridge, ${threats.size} pursuers, ${kit.hp} HP`);
      expect(combat.enemies.length).toBeGreaterThanOrEqual(8);
      expect([...threats]).toEqual([]);
      expect(remaining).toBeLessThan(2);
      expect(kit.hp).toBe(kit.maxHp);
    }
  });
});

describe('the eight mouths of the Keel', () => {
  it('reclaims a real sweep at each opening without undoing its damage or ending combat', () => {
    const center = world.sites.pos('rootvault_heart')!;
    for (let i = 0; i < 8; i++) {
      // The cage of the return lift occupies the middle of the west bay.
      const a = i === 3 ? Math.PI - .13 : (heartAngle(i) + heartAngle(i + 1)) / 2;
      const out = new Vector3(Math.cos(a), 0, Math.sin(a));
      const { player, combat, kit, step } = footPlayer(5, 'fan_reed', 43 + i);
      player.resetRide(center.clone().addScaledVector(out, 12.1).setY(center.y + .05), 0);
      const boss = combat.spawnOne('boss_keelwarden', center.clone().addScaledVector(out, 5), 6, { engaged: true });
      for (let j=0;j<4;j++) step();
      expect(player.applyHit({ damage: 42, source: boss, kind: 'ram', heavy: true, knock: out.clone().multiplyScalar(18).setY(5) })).toBe(true);
      const hp = kit.hp;
      let launches = 0, low = 1e9, peak = 0;
      for (let j=0;j<135;j++) {
        step();
        const answer = rebound(player, center);
        if (answer !== null) launches++;
        low = Math.min(low, player.pos.y - center.y);
        peak = Math.max(peak, player.pos.y - center.y);
      }
      if (PRINT) printOut(`Keel ${i}: ${launches} gusts, ${low.toFixed(1)} to ${peak.toFixed(1)}, landed ${player.pos.distanceTo(center).toFixed(1)} m away`);
      expect(launches).toBe(1);
      expect(peak).toBeGreaterThan(3);
      expect(low).toBeGreaterThan(-2.5);
      expect(player.pos.distanceTo(center)).toBeLessThan(14);
      expect(player.grounded).toBe(true);
      expect(kit.hp).toBeLessThanOrEqual(hp);
      expect(boss.engaged).toBe(true);
    }
  });

  it('leaves a clean drop and the current to the Cove alone', () => {
    const center = world.sites.pos('rootvault_heart')!;
    const { player } = footPlayer(5, 'fan_reed', 4);
    player.resetRide(center.clone().add(new Vector3(-18, -.4, 2)), 0);
    expect(rebound(player, center)).toBeNull();
    expect(player.launched).toBe(false);
  });
});

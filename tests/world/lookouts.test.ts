import { Vector3 } from 'three';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { audio } from '../../src/core/audio';
import type { Input } from '../../src/core/input';
import { createCombat } from '../../src/game/combat';
import { createDirector } from '../../src/game/director';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { bus } from '../../src/core/events';
import { lookoutClimb } from '../../src/world/windfall/footpath';
import { skiff, waterLevel } from '../../src/world/windfall/water';
import { startAngle } from '../../src/world/windfall/lookout';
import { bindStandIn, buildRealWorld, type BuiltWorld } from './harness';

let world: BuiltWorld;
let rpg: Rpg;
beforeAll(async () => {
  world = await buildRealWorld();
  rpg = createRpg({ storage: memoryStorage(), autoload: false });
}, 30_000);
afterAll(() => rpg.dispose());

const towers = [
  { id: 'windfall', kind: 'windfall', x: 29, z: -19.5, h: 8, r: 2.2, yaw: 0 },
  { id: 'kitewick', kind: 'coast', x: -6, z: -33, h: 7.2, r: 2.1, yaw: 0 },
  { id: 'highmeadow', kind: 'meadow', x: -14, z: 8, h: 8, r: 2.2, yaw: 1.1 },
] as const;

function controls(kit = rpg) {
  const { physics, flows } = world;
  const pad = {
    move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'kbm', interact: false,
    pressed(action: string) { return action === 'interact' && this.interact; }, held: () => false,
  };
  const rig = {
    yaw: 0, pitch: -0.1, ads: 0, adsTarget: 0, fp: 0,
    position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
    look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; },
  };
  const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, kit);
  player.flow = flows;
  const step = () => {
    physics.step(1/60);
    player.update(1/60);
  };
  return { player, rig, pad, step };
}

it('walks from the lake to Pim, then turns the sail on foot during the raid', () => {
  const kit = createRpg({ storage: memoryStorage(), autoload: false });
  const { player, rig, pad, step } = controls(kit);
  const { sites, zone, physics } = world;
  const combat = createCombat({ world: physics, player, stats: () => kit.combatStats() });
  player.combat = combat;
  const director = createDirector({ rpg: kit, combat, player, input: pad, sites, world: physics, islands: world.world.byId, ways: zone.ways },
    { storage: memoryStorage(), ambient: [], happenings: false });
  const pim = sites.interactable('pim')!;
  const sail = sites.interactable('windfall_raider_sail')!;
  const frame = () => {
    step();
    sites.update();
    combat.update(1 / 60);
    kit.update(1 / 60);
    director.update(1 / 60);
    pad.interact = false;
  };
  const walk = (to: Vector3, arrived: () => boolean, speed = 0.53) => {
    for (let i = 0; i < 500 && player.alive && !arrived(); i++) {
      rig.yaw = Math.atan2(to.x - player.pos.x, to.z - player.pos.z);
      pad.move.y = speed;
      frame();
    }
    pad.move.y = 0;
    expect(arrived(), `at ${player.pos.toArray()} walking to ${to.toArray()}`).toBe(true);
    expect(player.mode).toBe('foot');
  };
  try {
    kit.dev.completeQuest('mq01');
    kit.dev.completeQuest('mq02');
    const path = lookoutClimb.pts.map(([x, z]) => zone.pt('windfall', x, z, 0.06));
    for (const speed of [0.5, 0.72]) {
      const start = path[0].clone().add(new Vector3(-2.5, 0, 1.3));
      start.y = physics.groundY(start.x, start.z, start.y + 2, 5)! + 0.06;
      expect(physics.surfaceOf(physics.lastHandle)).toBe('water');
      player.resetRide(start, 0);
      frame();
      for (const point of path) {
        walk(point, () => Math.hypot(player.pos.x - point.x, player.pos.z - point.z) < 0.7, speed);
      }
      walk(pim.pos, () => director.prompt === pim && player.grounded, speed);
    }
    pad.interact = true;
    frame();
    expect(kit.dialog.current?.npcId).toBe('pim');
    kit.dialog.close();
    for (let i = 0; i < 165; i++) frame();
    expect(director.spawner.encounters.get('windfall_raid')?.state).toBe('running');
    expect(director.prompt?.id).not.toBe('pim');

    walk(sail.pos, () => director.prompt === sail && player.grounded);
    pad.interact = true;
    frame();
    expect(kit.flag(sail.id)).toBe(1);
    expect(director.spawner.encounters.get('windfall_raid')?.state).toBe('done');
  } finally {
    director.dispose();
    player.dispose();
    kit.dispose();
  }
}, 30_000);

// Every slow approach used to stop at the 45 cm stair. Start in the
// middle of each opening between pillars and keep the stick steady.
it.each([
  ['shrine_ember',0], ['shrine_gale',.7], ['shrine_echo',1.4],
] as const)('reaches the altar at %s from all nine entrances at walking speed', (id, yaw) => {
  const { player, pad, step } = controls();
  const { zone, physics } = world;
  const center = zone.pt(id,0,0);
  for (let i=0; i<9; i++) {
    const a = yaw+Math.PI/2-(i+.5)*Math.PI*2/9;
    const p = center.clone().add(new Vector3(Math.sin(a)*10.86,0,Math.cos(a)*10.86));
    p.y = physics.groundY(p.x,p.z,center.y+2,6)!+.04;
    pad.move.y = 0;
    player.resetRide(p,a+Math.PI);
    for (let frame=0;frame<8;frame++) step();
    pad.move.y = .37;
    const radius = () => Math.hypot(player.pos.x-center.x,player.pos.z-center.z);
    for (let frame=0;frame<550 && radius()>3.8;frame++) step();
    expect(radius(), 'opening '+i).toBeLessThanOrEqual(3.8);
    expect(player.pos.y).toBeGreaterThan(center.y+.99);
    physics.groundY(player.pos.x,player.pos.z,player.pos.y+.081,.45);
    expect(physics.surfaceOf(physics.lastHandle)).toBe('stone');
  }
},30_000);

// The old uncut deck blocked ascent through the last two metres.
// Steer from ordinary ground into the opening and back with no jumps.
it.each(towers)('climbs and descends the $id spiral with only the movement stick', ({id,kind,x,z,h,r,yaw}) => {
  const { player, rig, pad, step } = controls();
  const { zone, physics } = world;
  const center = zone.pt(id,x,z);
  const radius = r + 0.65;
  const turn = Math.PI * 2.5;
  for (const direction of [-1, 1]) for (const speed of [0.46, 0.72, 1]) {
    const up = direction < 0;
    const initial = startAngle(kind) - yaw + (up ? 0.161 : -turn - 0.262);
    const entry = center.clone().add(new Vector3(Math.cos(initial)*radius, 0, Math.sin(initial)*radius));
    entry.y = physics.groundY(entry.x, entry.z, center.y + (up ? 1.04 : h+0.66), 12)! + 0.045;
    pad.move.y = 0;
    player.revive(entry, up ? Math.PI-yaw : -yaw);
    for (let i=0; i<8; i++) step();
    pad.move.y = speed;
    let theta = initial;
    let nearest = Infinity, farthest = 0;
    for (let frame=0; frame<1200 && direction*(theta-initial)<turn+0.013; frame++) {
      const dx = player.pos.x-center.x, dz = player.pos.z-center.z;
      const d = Math.hypot(dx,dz);
      nearest = Math.min(nearest,d);
      farthest = Math.max(farthest,d);
      const error = Math.max(-0.88, Math.min(0.88,(d-radius)*1.06 + 0.104*speed));
      rig.yaw = Math.atan2(-direction*dz-dx*error,direction*dx-dz*error);
      step();
      const next = Math.atan2(player.pos.z-center.z,player.pos.x-center.x);
      theta += Math.atan2(Math.sin(next-theta),Math.cos(next-theta));
    }
    const trial = [direction, speed].join(', ');
    expect(direction*(theta-initial),trial).toBeGreaterThanOrEqual(turn);
    expect(nearest,trial).toBeGreaterThan(radius-0.506);
    expect(farthest,trial).toBeLessThan(radius+0.554);
    if (up) expect(player.pos.y,trial).toBeGreaterThan(center.y+h-0.108);
    else expect(player.pos.y,trial).toBeLessThan(center.y+0.675);
  }
},30_000);


it.each(['windfall','lowmere'] as const)('can wade and skim across %s and mount both banks', (id) => {
  const { player, pad, step } = controls();
  const { physics, zone } = world;
  const land = zone.isl(id);
  const pd = land.def.ponds![0];
  const x = land.def.x+pd.x, z = land.def.z+pd.z, y = waterLevel[id], r = pd.r+1.5;
  const previous = new Vector3(x,land.topY(x,z)!+.02,z);
  expect(physics.isOpenGround(previous)).toBe(false);
  player.teleport(previous);
  expect(physics.isOpenGround(player.pos)).toBe(true);
  expect(player.pos.y).toBeGreaterThan(y-.19);
  const start = new Vector3(x-r,physics.groundY(x-r,z,y+6,11)!+.045,z);
  let splashes = 0;
  const stop = bus.on('playerStep',({surface})=>{ if(surface==='water') splashes++; });
  try {
    for (const board of [false,true]) {
      player.resetRide(start,Math.PI/2);
      pad.move.y = 0;
      for (let i=0; i<20; i++) step();
      if (board) player.toggleBoard();
      pad.move.y = 1;
      let min=Infinity;
      for (let i=0; i<540 && player.pos.x<x+r; i++) {
        step();
        if (Math.abs(player.pos.x-x)<4) min = Math.min(min,player.pos.y-y);
      }
      expect(player.mode).toBe(board?'board':'foot');
      expect(player.pos.x).toBeGreaterThanOrEqual(x+r);
      expect(min).toBeGreaterThan(board ? .12 : -.184);
      expect(min).toBeLessThan(board ? .46 : -.063);
    }
    expect(splashes).toBeGreaterThan(0);
  } finally { stop(); }
});

it('lets a new board coast out of the Kite Run onto Windfall water', () => {
  const { player, pad, step } = controls();
  const { physics, flows } = world;
  const road = flows.river('kite_run')!;
  const forward = road.curve.getTangentAt(0);
  player.resetRide(road.pts[0],Math.atan2(forward.x,forward.z));
  for (let i=0; i<90; i++) step();
  player.toggleBoard();
  pad.move.y = .7;
  let near = Infinity, wetFrames = 0;
  for (let frame=0; frame<570; frame++) {
    if (frame===27) pad.move.y = 0;
    step();
    const { x,y,z } = player.pos;
    near = Math.min(near,Math.hypot(x-18,z+70));
    if (x<8) continue;
    if (physics.groundY(x,z,y,1.1)===null) continue;
    if (physics.surfaceOf(physics.lastHandle)==='water') {
      expect(y).toBeGreaterThan(waterLevel.windfall);
      wetFrames++;
    }
  }
  expect(near).toBeLessThan(4.6);
  expect(wetFrames).toBeGreaterThan(75);
});


it('steps onto the moored dory and off again as it rocks', () => {
  const { player, pad, step, rig } = controls();
  const { zone } = world;
  const env = bindStandIn(world,{director:false});
  const yaw = zone.face(9,12,-4,2);
  const axis = new Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const berth = zone.pt('windfall',9,12,.5).addScaledVector(new Vector3(Math.sin(yaw),0,Math.cos(yaw)),skiff.z);
  const along = () => player.pos.clone().sub(berth).dot(axis);
  const tick = () => { step(); zone.update(1/60); };
  try {
    for (const speed of [.33,.4,.7,1]) {
      pad.move.y = 0;
      player.resetRide(berth.clone().add(new Vector3(0,.033,0)),yaw-Math.PI/2);
      for (let i=0; i<8; i++) tick();
      pad.move.y = speed;
      for (let i=0; i<120 && along()>skiff.x+.111; i++) tick();
      pad.move.y = 0;
      for (let i=0; i<90; i++) tick();
      expect(player.platform?.id).toBe('windfall_dory');
      rig.yaw = yaw+Math.PI/2;
      pad.move.y = speed;
      for (let i=0; i<120 && along()<-.24; i++) tick();
      expect(along()).toBeGreaterThanOrEqual(-.24);
      expect(player.grounded).toBe(true);
      expect(player.pos.y).toBeGreaterThan(berth.y-.02);
    }
  } finally { env.rpg.dispose(); }
});

it('sets the raider wheel by the settled prompt, tacks and keeps that heading through Continue', () => {
  const { scene, sites, physics } = world;
  const { rpg, run } = bindStandIn(world,{director:false});
  try {
    const prompt = sites.interactable('windfall_raider_sail')!;
    const sail = scene.getObjectByName('Windfall • turn the sail')!;
    const wheel = scene.getObjectByName('Windfall • haul')!;
    expect(physics.isOpenGround(prompt.pos)).toBe(true);
    const face = wheel.getWorldPosition(new Vector3());
    expect(face.y-prompt.pos.y).toBeCloseTo(1.106);
    expect(face.setY(prompt.pos.y).distanceTo(prompt.pos)).toBeLessThan(.75);
    const before = rpg.savePayload(), home = sail.rotation.y;
    rpg.flagEvent(prompt.id);
    run(.54);
    expect(sail.rotation.y-home).toBeGreaterThan(.35);
    expect(sail.rotation.y-home).toBeLessThan(.98);
    run(.8);
    const turned = sail.rotation.y, after = rpg.savePayload();
    expect(turned-home).toBeGreaterThan(1.32);
    expect(rpg.load(before)).toBe(true);
    run(1/60);
    expect(sail.rotation.y).toBeCloseTo(home);
    expect(rpg.load(after)).toBe(true);
    run(1/60);
    expect(sail.rotation.y).toBeCloseTo(turned);
  } finally { rpg.dispose(); }
});

it('keeps the three Heights instruments tuned independently and restores their settled positions', () => {
  const { scene, sites } = world;
  const { rpg, run } = bindStandIn(world,{director:false});
  try {
    const piece = (id: string) => scene.getObjectByName(id)!;
    const effects = ['Ember • watch fires','Gale • winds','Echo • echoes'].map(piece);
    const visible = () => effects.map(o=>o.visible);
    const dark = rpg.savePayload();
    expect(visible()).toEqual([false,false,false]);
    const wheel = piece('Gale • wheel');
    const angle = wheel.rotation.z;
    sites.interactable('shrine_gale')!.onUse!();
    run(1);
    expect(visible()).toEqual([false,true,false]);
    expect(wheel.rotation.z-angle).toBeGreaterThan(.81);
    const one = rpg.savePayload();
    rpg.flagEvent('shrine_ember_ready');
    run(.24);
    expect(piece('Ember • pilot').visible).toBe(true);
    sites.interactable('shrine_ember')!.onUse!();
    run(.19);
    expect(piece('Ember • pilot').visible).toBe(false);
    expect(piece('Ember • furnace').visible).toBe(true);
    expect(visible()).toEqual([false,true,false]);
    run(.31);
    expect(visible()).toEqual([true,true,false]);
    sites.interactable('shrine_echo')!.onUse!();
    run(.38);
    const bell = piece('Echo • bell'), tongue = piece('Echo • clapper');
    expect(bell.rotation.x).toBeGreaterThan(.21);
    expect(tongue.rotation.x).toBeLessThan(-.44);
    const all = rpg.savePayload();
    expect(rpg.load(dark)).toBe(true);
    run(1/60);
    expect(visible()).toEqual([false,false,false]);
    expect(rpg.load(one)).toBe(true);
    run(1/60);
    expect(visible()).toEqual([false,true,false]);
    expect(rpg.load(all)).toBe(true);
    run(1/60);
    expect(visible()).toEqual([true,true,true]);
    expect(Math.abs(bell.rotation.x)).toBeLessThan(.045);
    expect(Math.abs(tongue.rotation.x)).toBeLessThan(.045);
    expect(piece('Ember • furnace').scale.y).toBeCloseTo(1.321);
  } finally { rpg.dispose(); }
});

it('lets Gale’s five-note phrase travel between three harps only after liberation in a quiet court', () => {
  const { rpg, run, player, combat } = bindStandIn(world,{director:false});
  const { zone } = world;
  const original = audio.play;
  const harps:Vector3[]=[];
  const p = zone.pt('shrine_gale',4,0,1.2);
  const clear = combat.inCombat;
  try {
    audio.play = (name,opts) => {
      if(name==='gale_strings' && opts?.pos){
        const {x,y,z}=opts.pos;
        harps.push(new Vector3(x,y,z));
      }
    };
    player.teleport(p,0);
    run(2);
    expect(harps).toHaveLength(0);
    combat.inCombat = () => true;
    rpg.flagEvent('shrine_order:gale');
    run(1);
    expect(harps).toHaveLength(0);
    combat.inCombat = clear;
    player.frozen = true;
    run(1.7);
    expect(harps).toHaveLength(0);
    player.frozen = false;
    run(3.5);
    expect(harps).toHaveLength(5);
    expect(harps[0]).toEqual(harps[1]);
    expect(harps[1].distanceTo(harps[2])).toBeGreaterThan(16);
    expect(harps[2].distanceTo(harps[3])).toBeGreaterThan(16);
    expect(harps[3]).toEqual(harps[4]);
    player.teleport(zone.start,0);
    run(8.8);
    expect(harps).toHaveLength(5);
  } finally {
    audio.play = original;
    combat.inCombat = clear;
    rpg.dispose();
  }
});

it('walks the flour ramp into Millstone and back down to Dell’s lane without jumping', () => {
  const { player, rig, pad, step } = controls();
  const { zone, physics } = world;
  const p = zone.pt('millstone',-8,-6);
  const fwd = new Vector3(Math.sin(.5),0,Math.cos(.5));
  const right = new Vector3(fwd.z,0,-fwd.x);
  const depth = () => player.pos.clone().sub(p).dot(fwd);
  for (const bias of [0,-.53,.53]) for (const speed of [.37,1]) {
    const start = p.clone().addScaledVector(fwd,9.767).addScaledVector(right,bias);
    start.y=physics.groundY(start.x,start.z,p.y+1,6)!+.051;
    player.resetRide(start,.5+Math.PI);
    pad.move.y=0;
    for(let i=0;i<9;i++)step();
    pad.move.y=speed;
    for(let i=0;i<540&&depth()>1.583;i++)step();
    const where=()=>[bias,speed,...player.pos.toArray()].join(', ');
    expect(depth(),where()).toBeLessThan(1.6);
    expect(player.pos.y,where()).toBeGreaterThan(p.y+.216);
    rig.yaw=.5;
    for(let i=0;i<540&&depth()<9.334;i++)step();
    expect(depth(),where()).toBeGreaterThan(9.32);
    expect(player.pos.y,where()).toBeLessThan(p.y-1);
  }
});

it('engages the Shelf sails and reverses the runner when the cargo vane turns', () => {
  const { scene } = world;
  const { rpg, run } = bindStandIn(world,{director:false});
  try {
    const sails=scene.getObjectByName('Millstone • windshaft')!;
    const stone=scene.getObjectByName('Millstone • runner')!;
    const stop=sails.rotation.z;
    run(.92);
    expect(sails.rotation.z).toBeCloseTo(stop);
    rpg.flagEvent('millstone_vane');
    run(2.74);
    const out=sails.rotation.z;
    expect(out-stop).toBeGreaterThan(1.233);
    expect(stone.rotation.y).toBeCloseTo(.5-out*2.25);
    rpg.core.setFlag('millstone_vane',2);
    run(2.74);
    expect(out-sails.rotation.z).toBeGreaterThan(.869);
    expect(stone.rotation.y).toBeCloseTo(.5-sails.rotation.z*2.25);
  } finally { rpg.dispose(); }
});

// A real approach from each side, without jumping over the first plank.
// Finishing the distance alone can hide a miss along the ground below.
it('stays over a wooden deck on all fourteen slow bridge walks', () => {
  const { player, pad, step, rig } = controls();
  const { zone, physics } = world;
  const spans = ['westgate-orchard1', 'orchard1-kitewick', 'orchard1-orchard2',
    'orchard2-kitewick', 'goatfell-millstone', 'lanternwood-sunnock', 'anchorhold-harrowmere'];
  for (const name of spans) {
    const w = zone.ways.ways.find(w => w.id === 'rope:' + name)!;
    for (const from of [w.from, w.to]) {
      const to = from === w.from ? w.to : w.from;
      const axis = to.pos.clone().sub(from.pos).setY(0);
      const run = axis.length();
      axis.normalize();
      const side = new Vector3(axis.z, 0, -axis.x);
      const slope = from.place === 'harrowmere' || from.place === 'anchorhold';
      const start = from.pos.clone().addScaledVector(axis, slope ? -6.118 : -1.1);
      if (from.place === 'goatfell') start.addScaledVector(side, .33);
      start.y = physics.groundY(start.x, start.z, from.pos.y + 2, 6)! + .051;
      const angle = Math.atan2(axis.x, axis.z);
      pad.move.y = 0;
      player.resetRide(start, angle);
      rig.yaw = angle;
      for (let i = 0; i < 8; i++) step();
      pad.move.y = .37;
      const lane = player.pos.clone().sub(from.pos);
      let widest = 0, lowest = 0, timber = 0;
      for (let i = 0; i < 2460 && lane.dot(axis) < run + 1.32; i++) {
        step();
        lane.subVectors(player.pos, from.pos);
        const d = lane.dot(axis);
        if (d < .25 || d > run - .25) continue;
        widest = Math.max(widest, Math.abs(lane.dot(side)));
        if (i % 12) continue;
        const high = from.pos.y + (to.pos.y - from.pos.y) * d / run + 1.19;
        const deck = physics.groundY(player.pos.x, player.pos.z, high, 4.2);
        if (deck === null || physics.surfaceOf(physics.lastHandle) !== 'wood') continue;
        lowest = Math.min(lowest, player.pos.y - deck);
        timber++;
      }
      const direction = from.place + ' to ' + to.place;
      expect(lane.dot(axis), direction).toBeGreaterThan(run + 1.26);
      expect(widest, direction).toBeLessThan(.82);
      expect(timber, direction).toBeGreaterThan(8);
      expect(lowest, direction).toBeGreaterThan(-.07);
    }
  }
}, 30_000);

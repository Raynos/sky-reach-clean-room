import { Object3D, Scene, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { palm } from '../../src/entities/people/reach';
import { mossbackBackY } from '../../src/world/leviathan/back';
import { KiteMother } from '../../src/world/leviathan/kiteMother';
import { NpcActors } from '../../src/world/npcs';
import { Sites } from '../../src/world/sites';
import type { Zone } from '../../src/world/zone';

const hit = .421;
const v = (x=0,y=0,z=0) => new Vector3(x,y,z);

function cast(yaw = -2.47) {
  const scene = new Scene();
  const deck = new Object3D();
  scene.add(deck);
  const people = new NpcActors(scene,new Sites());
  const post = v(3.2,mossbackBackY(3.2,-1.5),-1.5);
  const actor = people.add('suli',post,yaw,deck);
  const hand = actor.man.rig;
  const anchor = v(4.7,-.18,5.6);
  const player = { pos: v() };
  const raider = { id: 1, alive: false, state: 'chase', spawnId: 'mossback_boarding_w1_0', pos: v(), height: 1.8 };
  const z = { ctx:{ player, combat:{ enemies:[raider] } } } as unknown as Zone;
  const performance = new KiteMother(actor,z,anchor,hit);
  const bird = deck.getObjectByName('Suli • the wind scout')!;
  let time = 0;
  const dt = 1/60;
  function frame(t: number, line = '', age: number | null = null, finished = false) {
    time += dt;
    deck.position.set(43+time*2.1, 285+Math.sin(time*2), -56);
    deck.rotation.set(.036*Math.sin(time),time*.37,.012,'YXZ');
    deck.localToWorld(player.pos.set(2*Math.sin(yaw),.1,2*Math.cos(yaw)).add(post));
    deck.localToWorld(raider.pos.set(.72,0,1.62).add(post));
    people.update(dt,player.pos,player.pos,line?'suli':null,line);
    const hook = anchor.clone();
    const inFlight = Math.max(0,1-t/hit);
    hook.y += 1.32+2.7*Math.sin(inFlight*Math.PI);
    hook.x += 9.5*inFlight;
    hook.z += 9.3*inFlight;
    if (finished) performance.finish(dt);
    else performance.pose(dt,t,hook,age);
    actor.node.updateWorldMatrix(true,true);
  }
  return { deck, actor, post, bird, frame, raider,
    palmAt:(side:string)=>hand.bone('hand'+side).localToWorld(palm.clone()),
    local:(name:string)=>deck.worldToLocal(hand.bone(name).getWorldPosition(v())).sub(post),
  };
}

it('opens the real wing under the free palm and launches from the other hand on a rotating deck', () => {
  const { bird, frame, palmAt, deck, post } = cast();
  const wing = bird.getObjectByName('starboard')!;
  const fold = () => Math.abs(wing.rotation.z);
  for(let f=0;f<95;f++) frame(0,'The bell rang.');
  expect(fold()).toBeGreaterThan(1.2);
  for(let f=0;f<74;f++){
    frame(0,'I fold kites, and the kites tell me things.');
    expect(bird.getWorldPosition(v()).distanceTo(palmAt('L'))).toBeLessThan(.001);
    if(f>43 && f<66) expect(wing.localToWorld(v(-.187,.042,-.052)).distanceTo(palmAt('R'))).toBeLessThan(.01);
  }
  expect(fold()).toBeLessThan(.21);
  for(let f=1;f<=72;f++){
    frame(f/60);
    expect(bird.getWorldPosition(v()).distanceTo(palmAt('L'))).toBeLessThan(.001);
  }
  for(let f=73;f<=132;f++) frame(f/60);
  const scout = deck.worldToLocal(bird.getWorldPosition(v())).sub(post);
  expect(scout.z).toBeGreaterThan(5);
  expect(scout.y).toBeGreaterThan(4);
});

it.each([-2.47,2.39,.18])('ducks at impact, shields against a windup and regains the post from yaw %s', yaw => {
  const { frame, local, actor, post, raider, bird } = cast(yaw);
  const r = actor.man.rig;
  for(let i=0;i<62;i++) frame(0,'Cut the red line when their hook lands.');
  const joints = ['armL','armR','foreL','foreR','legR','legL','shinL','shinR'].map(n=>r.bone(n));
  const q = joints.map(j=>j.quaternion.clone());
  let quickest = 0, low = 2;
  for(let f=1;f<=170;f++){
    frame(f/60);
    joints.forEach((j,i)=>{
      quickest = Math.max(quickest,q[i].angleTo(j.quaternion));
      q[i].copy(j.quaternion);
    });
    if(f>=26 && f<=34) low = Math.min(low,local('hips').y);
    // The interaction stays at the original post even while she steps.
    expect(actor.node.position.distanceTo(post)).toBeLessThan(.0001);
  }
  expect(quickest).toBeLessThan(.42);
  expect(low).toBeLessThan(.91);
  expect(Math.abs(local('hips').x)).toBeGreaterThan(.47);
  const elbow = local('handR').y;
  raider.alive = true;
  raider.state = 'windup';
  for(let f=171;f<=213;f++) frame(f/60);
  expect(local('handR').y).toBeGreaterThan(elbow+.25);
  for(let f=1;f<=220;f++) frame((213+f)/60,'',f/60);
  expect(actor.man.root.position.length()).toBe(0);
  expect(actor.man.root.rotation.y).toBe(0);
  expect(bird.visible).toBe(false);
});

it('also steps home after defeating the boarders without cutting the line', () => {
  const { frame, actor, bird } = cast();
  for(let f=1;f<=240;f++)frame(f/60);
  expect(actor.man.root.position.length()).toBeGreaterThan(.4);
  for(let f=0;f<200;f++)frame(0,'',null,true);
  expect(actor.man.root.position.length()).toBe(0);
  expect(bird.visible).toBe(false);
});

it.each([1,6,36,72])('handles early page advance after %i ticks and a gift conversation during recovery', ticks => {
  const { frame, actor, palmAt, bird } = cast();
  for(const page of ['The bell rang.','I fold kites.','Cut the red line.']) {
    for(let i=0;i<ticks;i++) frame(0,page);
  }
  const bones = ['head','armL','armR','foreL','foreR'].map(n=>actor.man.rig.bone(n));
  const prev = bones.map(b=>b.quaternion.clone());
  let change = 0;
  for(let i=1;i<=24;i++) {
    frame(i/60);
    for(const [j,b] of bones.entries()){
      change = Math.max(change,prev[j].angleTo(b.quaternion));
      prev[j].copy(b.quaternion);
    }
    expect(bird.getWorldPosition(v()).distanceTo(palmAt('L'))).toBeLessThan(.001);
  }
  expect(change).toBeLessThan(.48);
  for(let f=25;f<=190;f++)frame(f/60);
  for(let f=1;f<=20;f++)frame((190+f)/60,'Take the Chime of Tides.',f/60);
  expect(actor.man.root.position.length()).toBe(0);
  expect(actor.man.root.rotation.y).toBe(0);
});

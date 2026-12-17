import { Mesh, Scene, Vector3 } from 'three';
import { expect, it } from 'vitest';
import type { Enemy } from '../../src/game/contracts';
import { Pose } from '../../src/entities/rig';
import { Impact } from '../../src/entities/bestiary/impact';
import { PartingWind } from '../../src/fx/partingWind';

const ram=()=>({
  pos:new Vector3(-152,269,-78),vel:new Vector3(3,-4,2),id:16,
  height:1.2,kind:'goat',rank:'normal',yaw:Math.PI/2,state:'chase'
} as Enemy);

it('leans into a flank hit, follows through at the horns, and recovers without changing the tell',()=>{
  const e=ram(),hit=new Impact(),p=new Pose(21);
  hit.take(e,new Vector3(0,0,-1),1);
  expect(hit.fallSide(16)).toBe(1);
  hit.apply(e,p,.044);
  const torso=p.rot[5];
  expect(torso).toBeLessThan(-.14);
  expect(p.rot[17*3+2]).toBe(0);
  hit.apply(e,p.clear(),.11);
  expect(p.rot[17*3+2]).toBeGreaterThan(.28);
  e.state='windup';
  hit.apply(e,p.clear(),.044);
  expect(p.rot[5]).toBeCloseTo(torso*.25);
  hit.apply(e,p.clear().set(1,.1,0,.35),.55);
  expect(p.rot[5]).toBeCloseTo(.35);
  expect(e.state).toBe('windup');
  expect(e.yaw).toBe(Math.PI/2);
});

it('lets the folds leave the moving body, bounds a crowd to one draw and retires unseen paper',()=>{
  const scene=new Scene(),paper=new PartingWind(scene),e=ram(),eye=e.pos.clone();
  const mesh=scene.children[0] as Mesh, g=mesh.geometry;
  expect(mesh.visible).toBe(false);
  paper.open(e);
  paper.update(.13,eye);
  expect(g.drawRange.count).toBe(6*18);
  const p=g.getAttribute('position');
  const a=new Vector3().fromBufferAttribute(p,0);
  const b=new Vector3().fromBufferAttribute(p,1).sub(a);
  const c=new Vector3().fromBufferAttribute(p,2).sub(a);
  expect(b.cross(c).lengthSq()).toBeGreaterThan(1e-7);
  e.pos.x+=100;
  paper.update(.12,eye);
  expect(new Vector3().fromBufferAttribute(p,0).distanceTo(a)).toBeLessThan(2);
  paper.update(.1,e.pos);
  expect(mesh.visible).toBe(false);
  for(let i=0;i<18;i++)paper.open(e);
  paper.update(.16,e.pos);
  expect(scene.children).toHaveLength(1);
  expect(g.drawRange.count).toBe(88*18);
  expect(p.count).toBe(g.drawRange.count);
  expect(p.array.every(Number.isFinite)).toBe(true);
  paper.update(1.35,e.pos);
  expect(g.drawRange.count).toBe(0);
  expect(mesh.visible).toBe(false);
});

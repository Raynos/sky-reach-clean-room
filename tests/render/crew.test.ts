import { Group, Scene, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { HERO_LOOK, Humanoid } from '../../src/entities/humanoid';
import { palm } from '../../src/entities/people/reach';
import { NpcActors } from '../../src/world/npcs';
import { Sites } from '../../src/world/sites';
import { planeGrip, pestleGrip, shearsGrip } from '../../src/world/kitewick/tools';
import type { KitewickJourney } from '../../src/world/kitewickJourney';

it('keeps the same skeleton and consistent influences for every outfit and distance',()=>{
  const m=new Humanoid(HERO_LOOK), sk=m.rig.mesh.skeleton;
  const cuts=new Set();
  for(const outfit of ['road','courier','warden'] as const){
    for(const near of [true,false]){
      m.setDetail(near,outfit);
      const g=m.rig.mesh.geometry;
      cuts.add(g);
      expect(m.rig.mesh.skeleton).toBe(sk);
      const ix=g.getAttribute('skinIndex').array, w=g.getAttribute('skinWeight').array;
      const p=g.getAttribute('position').array;
      let worst=0,mixed=0;
      for(let i=0;i<w.length;i+=4){
        worst=Math.max(worst,Math.abs(1-w[i]-w[i+1]-w[i+2]-w[i+3]));
        if(w[i]>0&&w[i+1]>0)mixed++;
      }
      expect(mixed).toBeGreaterThan(150);
      expect(worst).toBeLessThan(.00001);
      expect(p.every(Number.isFinite)).toBe(true);
      expect(ix.every(j=>j<sk.bones.length)).toBe(true);
    }
  }
  expect(cuts.size).toBe(6);
  m.setDetail(true,'road');
  expect(cuts.has(m.rig.mesh.geometry)).toBe(true);
  m.rig.dispose();
});

it('holds each moving grip as the deck pitches and pauses only the speaker',()=>{
  const scene=new Scene(),sites=new Sites(),node=new Group();
  scene.add(node);
  const journey={node,time:0,state:{unfurl:0}};
  const actors=new NpcActors(scene,sites,()=>journey as unknown as KitewickJourney);
  const V=(x=0,y=0,z=0)=>new Vector3(x,y,z);
  const jobs=[
    ['tam',V(-15,0,-6.248),'handR',planeGrip],
    ['ilse',V(13.10,0,-7.847),'handR',shearsGrip],
    ['ora',V(-6,0,5.18),'handL',pestleGrip],
  ] as const;
  for (const [id,pos,hand,grip] of jobs){
    const a=actors.add(id,pos,0,node);
    let max=0;
    for(let i=0;i<144;i++){
      const t=journey.time+=1/30;
      node.position.set(710-t*.48,283+t*.9,56);
      node.rotation.set(.142*Math.sin(t),-2+.41*t,.084*Math.cos(1.33*t));
      const eye=node.localToWorld(pos.clone().add(V(.27,1.6,2.4)));
      actors.update(1/30,eye,eye,null);
      if(i<30)continue;
      const world=a.man.rig.bone(hand).localToWorld(palm.clone());
      const target=node.localToWorld(grip(t,0,V()));
      max=Math.max(max,world.distanceTo(target));
    }
    expect(max,id).toBeLessThan(.008);
  }
  const cam=node.localToWorld(V(-14,1.6,-4));
  actors.update(.033,cam,cam,'tam');
  const now=actors.workTime('tam',journey.time);
  journey.time+=1;
  actors.update(.033,cam,cam,'tam');
  expect(actors.workTime('tam',journey.time)).toEqual(now);
  expect(actors.workTime('ilse',journey.time)).toBeGreaterThan(now);
  actors.update(.033,cam,cam,null);
  expect(actors.workTime('tam',journey.time)).toBeCloseTo(now);
  expect(actors.workTime('tam',journey.time+.2)).toBeCloseTo(now+.2);
});

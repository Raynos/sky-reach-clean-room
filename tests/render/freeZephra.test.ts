import { Scene, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { HomeFlight, homecoming } from '../../src/entities/zephra/home';
import type { Game } from '../../src/game/game';

it.each([24,60,90])('makes one pass with a continuously spaced spine and six trailing vanes at %i Hz',hz=>{
  const pass=new HomeFlight();
  const rider=new Vector3(-218,251,3);
  const dt=1/hz;
  const {points}=pass.gale;
  const mesh=pass.stream.mesh;
  let done=false,calls=0,nearest=Infinity,shortest=Infinity,longest=0;
  try{
    for(let i=0;i<24*hz&&!done;i++){
      rider.x=Math.min(-119,rider.x+dt*(rider.x< -193?14:19));
      rider.y=251+Math.max(0,rider.x+187)*.17;
      rider.z=Math.min(17,3+Math.max(0,rider.x+191)*.32);
      done=!pass.step(dt,rider,()=>calls++);
      if(i<3)continue;
      for(let j=1;j<points.length;j++){
        const gap=points[j].distanceTo(points[j-1]);
        shortest=Math.min(shortest,gap);
        longest=Math.max(longest,gap);
        nearest=Math.min(nearest,points[j].distanceTo(rider));
      }
      if(i%hz===0){
        const p=mesh.geometry.getAttribute('position');
        expect(p.count).toBe(6*2*40);
        expect(p.array.every(Number.isFinite)).toBe(true);
      }
    }
    expect(done).toBe(true);
    expect(calls).toBe(1);
    expect(nearest).toBeGreaterThan(7);
    expect(shortest).toBeGreaterThan(.73);
    expect(longest).toBeLessThan(1.87);
    expect(mesh.visible).toBe(false);
  }finally{
    pass.stream.dispose();
    pass.gale.body.dispose();
  }
});

it('respects the quest, never adds a target, and clears the guest on a new playthrough',()=>{
  const scene=new Scene(),ride={serial:1,repeat:false},pos=new Vector3(-217,251,3);
  let freed=0;
  const g={
    engine:{scene},director:{odaFlight:ride},player:{pos,mode:'board'},
    rpg:{core:{state:{}},flag:(name:string)=>name==='zephra_freed'?freed:0},
  };
  const tick=homecoming(g as unknown as Game);
  tick(.02);
  expect(scene.children).toHaveLength(0);
  freed++;
  tick(0);
  expect(scene.children).toHaveLength(0);
  tick(.02);
  expect(scene.children).toHaveLength(1);
  const first=scene.children[0];
  tick(.02);
  expect(scene.children[0]).toBe(first);
  ride.serial++;
  ride.repeat=true;
  tick(.02);
  expect(scene.children).toHaveLength(1);
  expect(scene.children[0]).not.toBe(first);
  g.rpg.core.state={};
  tick(0);
  expect(scene.children).toHaveLength(0);
});

import { Group, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { Humanoid, HERO_LOOK } from '../../src/entities/humanoid';
import { palm } from '../../src/entities/people/reach';
import { RaiderSail } from '../../src/entities/raiderSail';

it('banks a red kite around both hands and stows it on landing',()=>{
  const crew=new Group();
  crew.position.set(17,266.1,-114);
  crew.scale.setScalar(1.12);
  const body=new Humanoid(HERO_LOOK);
  const sail=new RaiderSail();
  const spare=new RaiderSail();
  crew.add(body.root,sail);
  const point=new Vector3(),grip=new Vector3();
  body.anim.mode='glide';
  body.anim.grounded=false;
  let worst=0,bank=0;
  for(let i=0;i<96;i++){
    crew.rotation.y=Math.sin(i/22);
    body.update(1/30);
    sail.fly(body,1/30,crew.rotation.y,i/30,3.2,true);
    bank=Math.max(bank,Math.abs(sail.rotation.z));
    for(const [j,wing] of sail.wings.entries()){
      body.rig.bone(j?'handL':'handR').localToWorld(point.copy(palm));
      wing.localToWorld(grip.set(0,0,0));
      worst=Math.max(worst,point.distanceTo(grip));
      expect(wing.geometry).toBe(spare.wings[j].geometry);
    }
    expect(sail.visible).toBe(true);
  }
  expect(worst).toBeLessThan(.019);
  expect(bank).toBeGreaterThan(.12);
  body.anim.mode='foot';
  body.anim.grounded=true;
  for(let i=0;i<22;i++){
    body.update(1/30);
    sail.fly(body,1/30,crew.rotation.y,0,0,false);
    if(i===8){
      expect(sail.visible).toBe(true);
      expect(Math.abs(sail.wings[0].rotation.z)).toBeGreaterThan(.43);
    }
  }
  expect(sail.visible).toBe(false);
  expect(spare.visible).toBe(false);
  body.rig.dispose();
});


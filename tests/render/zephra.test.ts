import { Vector3 } from 'three';
import { it, expect } from 'vitest';
import type { Enemy } from '../../src/game/contracts';
import { ZEPHRA_LOCK_FRAC, ZEPHRA_LOCK_R, zephraLockPos } from '../../src/game/combat';
import type { Fx } from '../../src/fx/fx';
import { ZephraView } from '../../src/entities/zephra';
import { SEGMENTS } from '../../src/entities/zephra/body';

it('keeps each moving clasp centred on its combat target and shows only the active gem',()=>{
  const e:Enemy={id:1,kind:'zephra',name:'Zephra',defId:'boss_zephra',rank:'boss',level:12,
    pos:new Vector3(),vel:new Vector3(),yaw:0,hp:100,maxHp:100,attackId:'',grounded:false,radius:2,
    height:2,scale:1,flying:true,alive:true,engaged:true,spawnId:'storm_crown:zephra',platform:null,
    state:'chase',stateTime:.3,stateDur:2,
    fx:{t:0,angle:0,cx:0,cy:462.1,cz:-10,orbitR:23,lock0:1,lock1:1,lock2:1,openLock:0}};
  const fx={burst:()=>{},parts:{glow:{emit:()=>{}}}} as unknown as Fx;
  const model=new ZephraView(e,fx);
  const {gale,collars}=model;
  const pos=new Vector3();
  const g=gale.body.mesh.geometry;
  const weight=g.getAttribute('skinWeight').array;
  let error=0;
  for(let i=0;i<weight.length;i+=4)error=Math.max(error,Math.abs(1-weight[i]-weight[i+1]-weight[i+2]-weight[i+3]));
  expect(error).toBeLessThan(.00001);
  expect(g.getAttribute('position').array.every(Number.isFinite)).toBe(true);
  for(const {hoop} of collars){
    const mesh=hoop.mesh.geometry;
    const p=mesh.getAttribute('position'),id=mesh.getAttribute('skinIndex');
    let radius=0;
    for(let k=0;k<p.count;k++)if(id.getX(k)===hoop.boneIndex('heart'))radius=Math.max(radius,pos.fromBufferAttribute(p,k).length());
    expect(radius).toBeGreaterThan(2);
    expect(radius).toBeLessThan(ZEPHRA_LOCK_R);
  }
  for(let i=0;i<3;i++){
    e.fx.openLock=i;
    for(let j=0;j<48;j++){
      e.fx.t+=1/6;
      e.fx.angle+=.2/6;
      model.update(1/6);
      for(let k=i;k<3;k++){
        zephraLockPos(e,k,pos);
        expect(gale.body.bones[SEGMENTS*ZEPHRA_LOCK_FRAC[k]].position.distanceTo(pos)).toBeLessThan(1e-6);
        expect(collars[k].hoop.root.position.distanceTo(pos)).toBeLessThan(1e-6);
        expect(collars[k].hoop.bone('heart').scale.x>.5).toBe(i===k);
      }
    }
    e.fx['lock'+i]=0;
  }
  e.fx.openLock=-1;
  e.fx.freed=1;
  for(let j=0;j<90;j++)model.update(1/60);
  expect(collars.every(c=>!c.root.visible)).toBe(true);
  expect(gale.body.mesh.visible).toBe(true);
  model.dispose();
});


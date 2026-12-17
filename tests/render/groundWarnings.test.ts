import { Mesh, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { followGround, warningGrid } from '../../src/fx/groundWarnings';

it('grows away from each caster along the same local axis as a charge and follows the hillside',()=>{
  const m=new Mesh(warningGrid());
  const floor=(x:number,z:number)=>251-.063*(x+153)+.023*(z-9);
  const q=new Vector3();
  for(const yaw of [0,Math.PI/2,2.265,-Math.PI/2]){
    m.rotation.y=yaw;
    m.scale.set(1.82,1,5);
    m.position.set(-153+5*Math.sin(yaw),251.12,9+5*Math.cos(yaw));
    m.updateMatrixWorld();
    followGround(m,{groundY:floor});
    const position=m.geometry.getAttribute('position');
    for(let i=0;i<position.count;i++){
      q.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld);
      expect(q.y).toBeCloseTo(floor(q.x,q.z)+.115,4);
      const distance=(q.x+153)*Math.sin(yaw)+(q.z-9)*Math.cos(yaw);
      expect(distance).toBeCloseTo(5*(position.getZ(i)+1),4);
    }
  }
});

it('drops the slope from the previous cast when reusing a lane over the clouds',()=>{
  const m=new Mesh(warningGrid());
  followGround(m,{groundY:()=>.68});
  const a=m.geometry.getAttribute('position');
  expect(a.getY(10)).toBeGreaterThan(.6);
  followGround(m,{groundY:()=>null});
  for(let i=0;i<a.count;i++)expect(a.getY(i)).toBe(0);
});

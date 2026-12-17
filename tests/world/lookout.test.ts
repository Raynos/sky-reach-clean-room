import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { LookoutPass } from '../../src/game/director/lookout';
import { whaleSurface } from '../../src/world/leviathan/shape';
import { leviathanPath } from '../../src/world/layout';

// The ship is not yet a platform. Measure the rendered silhouettes in
// plan so a dip or a change in the whale's bob can't hide a collision.
describe('the low pass over Windfall',()=>{
  const rock=new Vector3(46.5,280,-86);
  const {sin,cos}=Math;
  const ship=new LookoutPass();
  function clearance(x:number,z:number){
    const a=ship.bank.y;
    const dx=x-ship.hull.x,dz=z-ship.hull.z;
    const across=dx*cos(a)-dz*sin(a);
    const along=dx*sin(a)+dz*cos(a);
    const past=Math.max(0,along-56,-74-along);
    return Math.sqrt(across*across+past*past)-16;
  }

  it('keeps the Gull’s 32 m wide corridor east of the swimming body after the wind fails',()=>{
    const skin=whaleSurface(true);
    const pos=skin.getAttribute('position');
    const part=skin.getAttribute('aBody');
    const p=new Vector3(),q=new Vector3();
    let body=Infinity,other=Infinity;
    for(const start of [.564,.57,.58,.593,.601]){
      let lap=start,pace=start<.57?.55:0;
      for(let j=0;j<300;j++){
        const t=j/25;
        ship.prow(rock,t);
        leviathanPath(lap,p);
        leviathanPath(lap+.004,q);
        const a=Math.atan2(q.x-p.x,q.z-p.z);
        const c=cos(a),s=sin(a);
        for(let i=0;i<pos.count;i++){
          const x=pos.getX(i),z=pos.getZ(i);
          const u=clearance(p.x+x*c+z*s,p.z+z*c-x*s);
          if(part.getX(i)===0)body=Math.min(body,u);
          else other=Math.min(other,u);
        }
        pace+=((t<8.83?.16:1)-pace)*.6/25;
        lap+=9/1015/25*pace;
      }
    }
    skin.dispose();
    expect(body).toBeGreaterThan(4);
    expect(other).toBeGreaterThan(0);
  });

  it('clears Highmeadow, including the approach behind it',()=>{
    let best=Infinity;
    for(let j=-180;j<160;j++){
      ship.prow(rock,j/10);
      best=Math.min(best,clearance(-14,-20)-34);
    }
    expect(best).toBeGreaterThan(3);
  });
});

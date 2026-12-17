import { expect, it } from 'vitest';
import { ENEMY_DEFS } from '../../src/game/data/enemies';
import { MeshBuilder } from '../../src/util/meshBuilder';
import { trophyBadge } from '../../src/world/keepsakes/wick';

it('gives every possible Wick proof a finished badge confined to its hook',()=>{
  const hunts=Object.values(ENEMY_DEFS).filter(e=>e.rank==='rare'||e.rank==='elite');
  const prints=new Set<string>();
  for(const h of hunts){
    const b=new MeshBuilder();
    trophyBadge(b,h.id);
    const g=b.build();
    const pos=g.getAttribute('position'),col=g.getAttribute('color');
    let score=0,extent=0;
    for(let i=0;i<pos.count;i++){
      score=(score+Math.imul(i+1,Math.round(pos.getY(i)*463+col.getX(i)*1421+col.getY(i)*327+col.getZ(i)*81)))|0;
      extent=Math.max(extent,Math.abs(pos.getX(i)),Math.abs(pos.getY(i)),Math.abs(pos.getZ(i)));
    }
    expect(extent,h.id).toBeLessThan(.65);
    prints.add([pos.count,score].join('/'));
    g.dispose();
  }
  expect(prints.size).toEqual(hunts.length);
});

import { Vector3 } from 'three';
import { LAUNCH_STRIKES, launchStrike } from '../../src/world/kitewick/launchActing';

it('closes the hammer on the bell release exactly on the three knocks',()=>{
  const grip=new Vector3(),head=new Vector3();
  const z=new Vector3(0,0,1);
  function lift(t:number){
    const rotate=launchStrike(t,grip);
    return head.set(-.346,-.124,0).applyAxisAngle(z,rotate).add(grip);
  }
  for(const t of LAUNCH_STRIKES){
    expect(lift(t).distanceTo(new Vector3(-15.662,1.162,-5.835))).toBeLessThan(1e-5);
    expect(lift(t-1/30).y).toBeGreaterThan(1.17);
    expect(lift(t+1/30).y).toBeGreaterThan(1.17);
  }
  expect(lift(.934).y).toBeGreaterThan(1.7);
  for(let i=0;i<130;i++)expect(lift(i/80).y).toBeGreaterThan(1.16199);
});


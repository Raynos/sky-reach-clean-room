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

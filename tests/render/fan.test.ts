import { expect, it } from 'vitest';
import { FAN_STYLES, makeFan } from '../../src/entities/weapons';
import { openFan } from '../../src/entities/foldingFan';
import { ITEM_LIST } from '../../src/game/data/items';

it('turns every printed fan around its pin and keeps the packed normals unit length',()=>{
  const patterns=new Set<string>();
  const items=ITEM_LIST.filter(item=>item.id.startsWith('fan_'));
  for(const gear of items){
    const style=FAN_STYLES[gear.id];
    expect(style?.print,gear.id).toBeDefined();
    patterns.add(style.print!);
    const fan=makeFan(style);
    const {position:p,normal:n}=fan.geometry.attributes;
    const bind=p.array.slice(),light=n.array.slice();
    for(const k of [.09,.51,.83,1]){
      openFan(fan,k);
      let error=0,width=0;
      for(let j=0;j<p.count;j++){
        width=Math.max(width,Math.abs(p.getX(j)));
        const before=Math.hypot(bind[3*j],bind[3*j+1]);
        const after=Math.hypot(p.getX(j),p.getY(j));
        const len=Math.hypot(n.getX(j),n.getY(j),n.getZ(j));
        error=Math.max(error,Math.abs(before-after),Math.abs(1-len));
      }
      expect(error,gear.id).toBeLessThan(.016);
      if(k<.1)expect(width).toBeLessThan(.137);
      if(k===1)expect(width).toBeGreaterThan(.53);
    }
    expect(p.array.every((x,i)=>x===bind[i])).toBe(true);
    expect(n.array.every((x,i)=>x===light[i])).toBe(true);
    fan.geometry.dispose();
  }
  expect(patterns.size).toBe(items.length);
});


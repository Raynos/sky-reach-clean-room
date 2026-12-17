import { expect, it } from 'vitest';
import { Group, Mesh } from 'three';
import { CharmSwing, makeCharm } from '../../src/entities/armament/charms';
import { disposeHeldTool } from '../../src/entities/armament/dispose';
import { ITEM_LIST } from '../../src/game/data/items';
import { itemStudy } from '../../src/render/collection';
import { slingTool } from '../../src/entities/weapons';

it('fits each charm in one batch on the runner and gives the same item a detailed independent study',()=>{
  const pieces=ITEM_LIST.filter(it=>it.kind==='charm');
  const shapes=new Set<string>();
  expect(pieces.length).toBeGreaterThanOrEqual(19);
  for(const d of pieces){
    const carried=makeCharm(d.id,false),preview=itemStudy(d)!;
    expect(preview.family).toBe('charm');
    const totals=[];
    for(const g of [carried,preview.model]){
      expect(g.name).toBe(d.id);
      expect(g.children).toHaveLength(1);
      const m=g.children[0] as Mesh;
      const geo=m.geometry;
      expect(geo.attributes.position.array.every(Number.isFinite)).toBe(true);
      expect(geo.attributes.normal.array.every(Number.isFinite)).toBe(true);
      geo.computeBoundingBox();
      const box=geo.boundingBox!;
      expect(box.max.y).toBeLessThan(.019);
      expect(box.min.y).toBeLessThan(-.112);
      expect(box.min.y).toBeGreaterThan(-.25);
      totals.push(geo.index!.count/3);
      let disposed=false;
      geo.addEventListener('dispose',()=>{disposed=true});
      disposeHeldTool(g);
      expect(disposed).toBe(true);
    }
    expect(totals[0],d.id).toBeLessThan(2550);
    expect(totals[1],d.id).toBeGreaterThan(totals[0]);
    shapes.add(totals.join('/'));
  }
  expect(shapes.size).toBe(pieces.length);
});

it('the clasp catches a sudden turn and settles on a still deck after a long gap',()=>{
  const pin=new Group(),jewel=new Group(),swing=new CharmSwing();
  pin.add(jewel);
  jewel.rotation.set(-.153,-2.665,.083,'YXZ');
  const held=jewel.rotation.z;
  for(let i=0;i<120;i++){
    pin.position.x+=i===63?113:.008*Math.cos(.52*i);
    swing.update(jewel,i===63?.37:1/60);
    expect(jewel.rotation.x).toBeLessThan(0);
    expect(Math.abs(jewel.rotation.z)).toBeLessThanOrEqual(.76);
  }
  expect(jewel.rotation.z).not.toBeCloseTo(held,3);
  for(let i=0;i<300;i++)swing.update(jewel,1/60);
  expect(jewel.rotation.z).toBeCloseTo(held,2);
  const tool=new Group();
  slingTool(tool,'fan',false);
  const y=tool.position.y;
  slingTool(tool,'fan',true);
  expect(tool.position.y).toBeGreaterThan(y);
  slingTool(tool,'fan',false);
  expect(tool.position.y).toBe(y);
});

import { Group } from 'three';
import { tierAt, type TierSwitch, type ViewTier } from '../artDistance';
import type { Zone } from '../zone';
import { AXLE, FREIGHT, wheel } from './wheel';
import { loft } from './loft';
import { landings } from './landing';

/** Both rides go through a single building. The mill keeps working
 * after you've left the wind and can be seen from the crew's deck. */
export function installMillstone(z:Zone){
  const root = new Group();
  root.name = 'Millstone • the hanging mill';
  z.h.scene.add(root);
  const levels:TierSwitch[]=[];
  const spin=wheel(z,root,levels);
  loft(z,root,levels);
  landings(z,root);
  z.h.world.clearFlyingRocks([AXLE,FREIGHT],16);
  z.h.world.addClearing('millstone',-82,-99,7);
  z.h.world.addClearing('millstone',-80,-105,3.8);
  z.h.world.addClearing('kitewick',-103,-23,7);
  let last:ViewTier=0,range=0;
  z.h.world.onView.push(eye=>{
    range=eye.distanceTo(AXLE);
    const next=tierAt(last,range,51,119);
    if(next===last)return;
    last=next;
    for(const set of levels)set(next);
  });
  z.ticks.push(dt=>{
    const s=z.windRoads.millstone.state;
    spin(dt,s.opened,s.vane==='return',range<111);
  });
}

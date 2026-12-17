import { expect,it } from 'vitest';
import { waypointFrame as frame } from '../../src/hud/waypoint';
it('keeps a projected goal in place while it is visible',()=>{
  expect(frame(1440,900,'desk',.2,.2,false)).toMatchObject({x:864,y:360,away:false,turn:false});
});
it('leaves the buttons clear and distinguishes a return trip from a dive',()=>{
  for(const [w,h,layout] of [[1440,900,'desk'],[402,874,'portrait'],[355,711,'portrait'],[667,375,'landscape'],[874,402,'landscape']] as const){
    for(const x of [-1e4,-2,-.1,0,.1,2,1e4]){
      for(const y of [-1e4,-2,-.1,0,.1,2,1e4]){
        for(const behind of [true,false]){
          const p=frame(w,h,layout,x,y,behind);
          expect(p.x).toBeGreaterThanOrEqual(36);
          expect(p.x).toBeLessThanOrEqual(w-36);
          expect(p.y).toBeGreaterThan(32);
          expect(p.y).toBeLessThan(h-69);
          expect(p.turn).toBe(behind);
          if(behind||Math.abs(x)>1||Math.abs(y)>1)expect(p.away).toBe(true);
        }
      }
    }
  }
});

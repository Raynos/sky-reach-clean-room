import { describe, expect, it } from 'vitest';
import { compassPoint } from '../../src/hud/chart/dial';
import { bearingText, legText, riseProfile, routeState } from '../../src/hud/chart/course';
import type { ChartLeg, ChartPoint, ChartRoute } from '../../src/game/director/chart';

const origin:ChartPoint=[-5,130,36], jetty:ChartPoint=[-3,130,42], dock:ChartPoint=[-3,258,42], whale:ChartPoint=[30,265,38];
const first:ChartLeg={id:'jet',kind:'updraft',entry:jetty,exit:dock,label:'Climb',fromPlace:'cove',toPlace:'town',points:[jetty,dock],onWay:false};
const last:ChartLeg={id:'whale',kind:'mover',entry:dock,exit:whale,label:'Board',fromPlace:'town',toPlace:'whale',points:[dock,whale],onWay:false};
const route:ChartRoute={origin,waypoint:jetty,label:'Updraft',target:whale,targetLabel:'Board',legs:[first,last],recovery:null,hold:null};

describe('The folding chart',()=>{
  it('unrolls a vertical updraft followed by a moving berth, leaving a gap at the transfer',()=>{
    const [a,b]=riseProfile(route);
    expect(a.kind).toBe('updraft');
    expect(a.points[0][0]).toBeLessThan(a.points[1][0]);
    expect(a.points[0][1]).toBeGreaterThan(a.points[1][1]);
    expect(a.points[1][0]).toBeLessThan(b.points[0][0]);
    expect(a.points[1][1]).toBe(b.points[0][1]);
    expect(legText(last)).toContain('258 m → 265 m');
    expect(routeState(route)).toBe('Takeoff');
    expect(bearingText(origin,dock)).toContain('128 m above');
  });

  it('keeps waits, recovery pins and zero-length shrine hops finite without inventing spans',()=>{
    const idle={...route,legs:[]};
    expect(riseProfile(idle)).toEqual([]);
    expect(routeState(idle)).toBe('Next stop');
    expect(routeState({...idle,recovery:'wait'})).toBe('Wait for passage');
    expect(routeState({...idle,recovery:'landing'})).toBe('Recovery landing');
    const hop:ChartLeg={...last,kind:'shrine',exit:dock,points:[dock]};
    expect(riseProfile({...route,legs:[hop]})[0].points).toEqual([[4,16],[256,16]]);
    const left:ChartLeg={...first,points:[[0,230,36],dock],onWay:true};
    expect(legText(left)).toContain('230 m → 258 m');
    expect(routeState({...route,legs:[left]})).toBe('Landing');
  });

  it('keeps north on the dial aligned with the camera at every heading',()=>{
    for(let i=0;i<32;i++){
      const a=Math.PI*i/16;
      const [x,z]=compassPoint(Math.sin(a),Math.cos(a),a);
      expect(x).toBeCloseTo(0,6);
      expect(z).toBeCloseTo(-1,6);
    }
    expect(compassPoint(0,-1,Math.PI/2)[0]).toBeCloseTo(-1,6);
    expect(compassPoint(0,-1,Math.PI)[1]).toBeCloseTo(-1,6);
  });
});

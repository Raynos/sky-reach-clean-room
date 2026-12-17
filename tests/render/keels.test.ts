import { describe, expect, it } from 'vitest';
import { CatmullRomCurve3, Ray, Triangle, Vector3 } from 'three';
import { SUN_DIR } from '../../src/render/shared';
import { KITEWICK_HOME } from '../../src/world/kitewickRoutes';
import { Island } from '../../src/world/island';
import { buildLayout } from '../../src/world/layout';
import { orchardDive } from '../../src/world/orchardRun';

function build(id:string){
  const i=new Island(buildLayout().islands.find(d=>d.id===id)!);
  i.build();
  return i;
}

function clearance(island:Island,points:Vector3[]){
  const tri=new Triangle(),foot=new Vector3();
  const p=island.colliderVerts,indices=island.colliderIndices;
  let closest=Infinity;
  for(let j=0;j<indices.length;j+=3){
    const offset=indices[j]*3;
    if(p[offset]> -143 || p[offset+1]<224 || p[offset+2]>38 || p[offset+2]< -20)continue;
    tri.a.fromArray(p,offset);
    tri.b.fromArray(p,indices[j+1]*3);
    tri.c.fromArray(p,indices[j+2]*3);
    for(const point of points){
      tri.closestPointToPoint(point,foot);
      closest=Math.min(closest,foot.distanceToSquared(point));
    }
  }
  return Math.sqrt(closest);
}

describe('The two faces of the Orchard underpass',()=>{
  const line=new CatmullRomCurve3(orchardDive()).getSpacedPoints(112);
  const path=line.flatMap(p=>[p,p.clone().add(new Vector3(0,1.14,0))]);
  const net:Vector3[]=[];
  for(let x=-179.5;x<=-170.5;x+=1.5)for(let z=4.2;z<=10.2;z+=1.5){
    for(const y of [241.9,243.8])net.push(new Vector3(x,y,z));
  }
  it.each(['kitewick','orchard1'])('%s leaves room for the board, the rider and the catch net',id=>{
    const isl=build(id);
    const a=clearance(isl,path),b=clearance(isl,net);
    expect(a).toBeGreaterThan(.53);
    expect(b).toBeGreaterThan(2);
  });
  it('uses the same stone faces for physics and rendering, including the chips on a close pass',()=>{
    for(const id of ['kitewick','shrine_echo','anchorhold','westgate','highmeadow']){
      const isl=build(id);
      const g=isl.geometry;
      const rendered=g.getAttribute('position').array;
      const physical=isl.colliderVerts;
      let gap=0;
      for(let i=0;i<physical.length;i++)gap=Math.max(gap,Math.abs(physical[i]-rendered[i]));
      expect(gap).toBe(0);
      expect(g.drawRange.count).toBeGreaterThanOrEqual(isl.colliderIndices.length);
      const full=g.drawRange.count;
      isl.detail(1);
      const light=g.drawRange.count;
      isl.detail(2);
      expect(g.drawRange.count).toBeLessThan(light);
      expect(light).toBeLessThan(full);
      isl.detail(0);
      expect(g.drawRange.count).toEqual(full);
      expect(g.drawRange.start).toBe(0);
    }
  });
});

it('keeps the low sun on Tam’s cheek, mallet and block plane when the blind lifts', () => {
  const high = build('highmeadow');
  const p = high.colliderVerts, indices = high.colliderIndices;
  const tri = new Triangle(), hit = new Vector3();
  const rays: Ray[] = [];
  for (const y of [1.1, 1.58]) for (const z of [-6.48, -6.21, -5.88, -5.7]) {
    rays.push(new Ray(new Vector3(-15.18, y, z).add(KITEWICK_HOME), SUN_DIR));
  }
  for (let i = 0; i < indices.length; i += 3) {
    tri.a.fromArray(p, indices[i] * 3);
    tri.b.fromArray(p, indices[i + 1] * 3);
    tri.c.fromArray(p, indices[i + 2] * 3);
    for (const ray of rays) {
      if (ray.intersectTriangle(tri.a, tri.b, tri.c, false, hit)) {
        throw new Error('Highmeadow blocks the workshop at ' + hit.toArray());
      }
    }
  }
});

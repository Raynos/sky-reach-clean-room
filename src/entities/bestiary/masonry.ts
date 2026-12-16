/** Chiselled solids with planar sides, clipped corners and a second cut
 * across the top. Share the source mesh across every piece of masonry
 * so assembling a boss doesn't generate thousands of small geometries. */
import { BufferAttribute, BufferGeometry } from 'three';
import type { MeshBuilder, Paint } from '../../util/meshBuilder';

function cut(taper:number,corner:number,bevel:number):BufferGeometry{
  const points:number[]=[],index:number[]=[];
  type Point=[number,number,number];
  const ring=(y:number,r:number):Point[]=>{
    const a=(.5-corner)*r, z=.5*r;
    return [[-a,y,z],[a,y,z],[z,y,a],[z,y,-a],[a,y,-z],[-a,y,-z],[-z,y,-a],[-z,y,a]];
  };
  const rings=[ring(-.5,(1-bevel)*taper),ring(-.5+bevel,taper),ring(.5-bevel,1),ring(.5,1-bevel)];
  const add=(a:Point,b:Point,c:Point,d:Point)=>{
    const i=points.length/3;
    points.push(...a,...b,...c,...d);
    index.push(i,i+1,i+2,i+2,i+3,i);
  };
  for(let layer=1;layer<4;layer++){
    const low=rings[layer-1],high=rings[layer];
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      add(low[i],low[j],high[j],high[i]);
    }
  }
  for(const i of [0,3]){
    const face=[...rings[i]];
    if(!i)face.reverse();
    const off=points.length/3;
    for(const p of face)points.push(...p);
    for(let j=1;j<7;j++)index.push(off,off+j,off+j+1);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(points),3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const slab=cut(1,.141,.087),pier=cut(.779,.211,.128),cap=cut(1,.23,.161);

export function block(b:MeshBuilder,x:number,y:number,z:number,w:number,h:number,d:number,p:Paint,
    kind:'slab'|'pier'|'cap'='slab'){
  b.push().translate(x,y,z).scale(w,h,d).add(kind==='cap'?cap:kind==='pier'?pier:slab,p).pop();
}

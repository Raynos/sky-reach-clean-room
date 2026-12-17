/** A narrow ridge of steel catches the light before the broad face.
 * The edge is a second bevel. Each row runs from the spine to the
 * cutting edge, so a billhook can bend back towards the handle. */
import type { MeshBuilder, Paint } from '../../util/meshBuilder';
import { cloth, ellipse, leather, metal, mix, sweep, v } from '../people/shape';
import { black, brass, copper, cos, edge, list, PI, rivet, shine, sin, tau } from './bench';

export type Leaf=[number,number,number,number,number];
export function grind(b:MeshBuilder,rows:Leaf[],steel:number,back:number,light:Paint,inlay=.37){
  // Cross-section belongs to the cutting tool. The gold line is let
  // into the face rather than painted over a coplanar steel polygon.
  const courses=[0,.075,.30,inlay,inlay+.046,.742,.873,1];
  const fore=metal(steel),cold=metal(mix(steel,0xd7ffff,.37));
  const lip=metal(mix(steel,0xfff9dc,.82));
  const colors=[metal(back),metal(mix(steel,back,.72)),fore,light,fore,cold,lip];
  for(const s of [-1,1]){
    function point(r:Leaf,j:number){
      const [x,y,X,Y,h]=r,t=courses[j];
      return v(x+t*(X-x),y+t*(Y-y),h*[0,.662,1,.976,.934,.683,.421,0][j]*s);
    }
    for(let i=1;i<rows.length;i++)for(let j=0;j<courses.length-1;j++){
      b.quad(point(rows[i-1],j),point(rows[i-1],j+1),point(rows[i],j+1),point(rows[i],j),colors[j]);
    }
    // Inlay each wide face with feather marks. Interpolate the two
    // triangles of the steel so the etching can follow a curved edge.
    for(let i=2;i<rows.length-1;i++){
      const a=point(rows[i-1],4),c=point(rows[i],4);
      const r=point(rows[i-1],5),e=point(rows[i],5);
      if(a.distanceTo(r)<.043||c.distanceTo(e)<.036)continue;
      const on=(u:number,t:number)=>{
        const p=t>u?c.clone().multiplyScalar(t-u):r.clone().multiplyScalar(u-t);
        p.addScaledVector(a,1-Math.max(u,t)).addScaledVector(e,Math.min(u,t));
        p.z+=s*.00124;
        return p;
      };
      const dark=metal(mix(steel,back,.83));
      b.tri(on(.066,.888),on(.664,.643),on(.169,.057),dark);
      b.tri(on(.21,.924),on(.887,.632),on(.767,.537),dark);
      b.tri(on(.68,.497),on(.552,.22),on(.759,.062),brass);
    }
  }
}

const pale=metal(0xffe7a3);
export function ring(b:MeshBuilder,y:number,r:number,w:number,p:Paint,n=14){
  b.cyl(r*.943,r*.953,w+.005,n,black,0,y-w*.5-.0025);
  b.cyl(r,r,w*.77,n,p,0,y-w*.385);
  b.cyl(r*.96,r,.125*w,n,pale,0,y+.381*w);
  b.cyl(r,r*.89,.14*w,n,copper,0,y-.523*w);
}

export function windGrip(b:MeshBuilder,y:number,span:number,r:number,color:number,n:number,trim:Paint){
  b.cyl(r*.939,r*.964,span,12,leather(0x24182b),0,y,0);
  // Offset seams around a single continuous wrapped binding.
  for(const s of [-1,1]){
    const a=list(11*n,t=>v(r*sin(tau*n*t),y+t*span+s*.22*span/n,r*cos(tau*n*t)));
    sweep(b,a,()=>({w:.279*span/n,d:r*.122}),
      leather(s>0?color:mix(color,0xe69562,.14)),6,v(0,1,0));
  }
  for(const k of [y,y+span])ring(b,k,r*1.18,.032,trim);
}

export function tie(b:MeshBuilder,y:number,p:Paint,light:Paint,scale=1){
  for(const s of [-1,1]){
    const loop=list(17,t=>v(s*(.025+.034*sin(PI*t)*scale),y-.037*t,
      scale*(.017+.018*sin(tau*t))));
    sweep(b,loop,.009,p,6);
    const pos=(t:number,w:number)=>{
      const d=scale*(s===1?1:.716);
      return v(s*(.051+d*(.154*sin(t*1.78)+.088*t*t)+w*(.021+.017*t)),
        y-d*(.029+.371*t)+.014*w*cos(3.1*t),.019+.033*cos(t*5)+w*.018*sin(4*t));
    };
    for(let i=0;i<12;i++){
      const a=i/12,c=(i+1)/12;
      for(const [l,r] of [[-1,-.78],[-.78,.79],[.79,1]]){
        b.quad(pos(a,l),pos(a,r),pos(c,r),pos(c,l),
          {...(i===1||i===9||r===1||l===-1?light:p),sss:.46});
      }
    }
    b.tri(pos(1,-1),pos(1,.25),pos(1.084,-1),p);
    b.tri(pos(1,1),pos(1,.25),pos(1.121,1),p);
  }
  ring(b,y,.049,.044,p);
}

export function lozenge(b:MeshBuilder,y:number,w:number,h:number,z:number,paint:Paint,trim:Paint){
  for(const s of [-1,1]){
    b.push().translate(0,y,z*s).rotateY(s>0?PI:0);
    for(const [k,d,col] of [[1,0,trim],[.73,.007,black],[.561,.011,paint]] as const){
      const l=v(-w*k,0,-d),r=v(w*k,0,-d),a=v(0,h*k,-d),c=v(0,-h*k,-d);
      const mid=v(0,0,-d-.018*k);
      b.tri(l,c,mid,col).tri(c,r,mid,col).tri(r,a,mid,col).tri(a,l,mid,col);
    }
    b.pop();
  }
}

/** The Gull's short sword. The guard follows the fingers all the
 * way to the weighted pommel, with a single enamel feather. */
export function cutlass(b:MeshBuilder){
  windGrip(b,-.108,.193,.024,0x522333,7,brass);
  ellipse(b,0,-.12,0,.041,.036,.037,brass);
  b.push().translate(.019,.089,0).scale(1,.21,.64).sphere(.119,14,7,brass).pop();
  const bow=list(22,t=>v(.009+.112*sin(PI*t*.627)+.026*sin(tau*t),-.121+.213*t,
    .02*sin(tau*t)));
  sweep(b,bow,t=>({w:.015+.025*sin(PI*t)**2,d:.009}),brass,8,v(0,0,1));
  sweep(b,bow.map(q=>q.clone().add(v(.008,0,0))),.0047,edge,6);
  b.cyl(.052,.048,.094,9,black,0,.09,0);
  grind(b,[[0,.114,.013,.116,.001],[-.041,.143,.063,.143,.018],
    [-.041,.24,.05,.24,.017],[-.057,.482,.039,.482,.015],[-.064,.616,.038,.616,.014],
    [-.069,.739,.022,.757,.012],[-.089,.835,-.013,.829,.009],
    [-.123,.923,-.121,.921,.0001]],0xb5beca,0x242638,brass);
  for(const s of [-1,1]){
    b.push().rotateY(s>0?PI:0);
    rivet(b,0,.147,-.02,.017,.8);
    ellipse(b,0,.147,-.03,.013,.013,.009,metal(0xab292a));
    b.pop();
  }
  tie(b,.076,cloth(0xbe3031),brass,.384);
}

export function bolt(b:MeshBuilder){
  b.push().rotateX(PI/2);
  b.cyl(.011,.012,.654,9,{color:0xffdb9a,grain:'z'},0,-.345,0);
  ring(b,.305,.017,.05,brass,8);
  ring(b,-.286,.014,.018,black,8);
  b.cyl(.006,.029,.114,8,metal(0xcddee3),0,.324,0);
  b.pop();
  for(let i=0;i<3;i++){
    b.push().rotateZ((i/3)*tau);
    b.quad(v(0,.01,-.324),v(0,.043,-.37),v(0,.051,-.262),v(0,.01,-.156),cloth(i?0xed4532:0xffcb3d));
    b.tri(v(0,0,.354),v(0,.048,.288),v(0,0,.448),metal(0xf7f7ed));
    b.pop();
  }
}

export function bomb(b:MeshBuilder){
  b.sphere(.19,16,12,metal(0x372f48));
  ring(b,0,.2,.043,brass,18);
  for(let i=0;i<10;i++){
    b.push().rotateY(i*tau/10);
    rivet(b,0,0,-.199,.013,i*.375);
    b.quad(v(-.014,.031,-.191),v(.014,.031,-.191),v(.006,.116,-.157),v(-.006,.116,-.157),
      metal(i%2?0x6b3a3f:0xa52924));
    b.pop();
  }
  b.cyl(.066,.092,.046,11,black,0,.152);
  ring(b,.201,.071,.026,copper);
  const fuse=list(11,t=>v(.056*t*t,.204+.129*t,.029*sin(t*PI)));
  sweep(b,fuse,.015,cloth(0xdb9b54),7);
  ellipse(b,.056,.332,0,.027,.038,.031,shine(0xff7e36,4.8));
}

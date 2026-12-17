import { MeshBuilder, type Paint } from '../../util/meshBuilder';
import { cloth, leather, metal, mix, patch, sweep, TAU, tint, v } from '../people/shape';
import { RIDING_STANCE, DECK_TOP } from './stance';
import { brassDark, enamel, ivory, lamp, lin, type Profile, sides } from './profile';

export function makeDeck(p:Profile){
  const b=new MeshBuilder();
  const {style,dark,aft,fore,point,plank,gale}=p;
  const {deck:[wood,sap],trim,glow}=style;
  const edge=metal(trim),epoxy=enamel(dark),ink=metal(brassDark);
  // Each layer includes the downturn of its lip. No open edges at the bow.
  const strips:[number,number,Paint][]=[
    [-.036,.835,epoxy],[-.034,.908,ink],[-.026,.94,edge],[-.021,.945,epoxy],
    [-.013,.976,{color:wood,grain:'z'}],[-.008,.98,metal(mix(trim,wood,.61))],
    [.007,.984,{color:wood,grain:'z'}],[.009,.993,epoxy],[.026,1,edge],
    [.033,.987,metal(mix(trim,ivory,.38))],[.037,.96,epoxy],[.039,.93,{color:wood,grain:'z'}],
  ];
  for(const sign of sides){
    for(let k=1;k<strips.length;k++){
      const [h0,u0,paint]=strips[k-1], [h1,u1]=strips[k];
      patch(b,1,30,paint,(i,_j,_u,t)=>({p:point(sign*(i?u1:u0),lin(aft,fore,t),i?h1:h0)}),false,sign<0);
    }
    for(const z of [aft,fore]){
      patch(b,1,strips.length-1,edge,(i,j)=>({p:point(i?sign*strips[j][1]:0,z,strips[j][0]),
        color:j<2||j>7?trim:j===4?dark:wood}),false,sign*z<0);
    }
    // Individual veneered gores. The lighter strips bookmatch along the centre.
    const band:[number,number,Paint][]=[
      [0,.083,{color:wood,grain:'z'}],[.083,.108,edge],[.108,.3,{color:sap,grain:'z'}],
      [.3,.316,epoxy],[.316,.585,{color:mix(sap,wood,.25),grain:'z'}],[.585,.62,epoxy],
      [.62,.675,{color:sap,grain:'z'}],[.675,.806,{color:mix(wood,sap,.26),grain:'z'}],
      [.806,.84,edge],[.84,.93,{color:wood,grain:'z'}],
    ];
    for(const [u0,u1,paint] of band){
      patch(b,2,30,paint,(_i,_j,u,t)=>({
        p:point(sign*lin(u0,u1,u),lin(aft,fore,t),.039+.0014*Math.sin(Math.PI*u)),
        ao:.96+.039*Math.sin(u*Math.PI),
      }),false,sign>0);
    }
    patch(b,4,30,epoxy,(_i,_j,u,t)=>({p:point(sign*.835*u,lin(aft,fore,t),-.036),
      color:mix(wood,dark,.5+.4*u)}),false,sign<0);
    for(const base of [-.586,-.272,.28,.592]){
      const a=base-(base<0?.076:.04);
      const path=Array.from({length:8},(_,j)=>point(sign*1.003,a+j*.017,.018));
      sweep(b,path,()=>({w:.006,d:.012}),ink,6);
      sweep(b,path.slice(1,-1),()=>({w:.008,d:.009}),edge,6);
      const x=path[3].x,y=path[3].y;
      b.sphere(.011,7,5,epoxy,x,y,path[3].z);
      b.sphere(.007,6,4,lamp(glow,1.32),x+sign*.008,y,path[3].z);
    }
    // Stepped brass wing inlays shaped to the surface at each end.
    for(const up of sides){
      const end=up>0?fore:-aft;
      for(let feather=0;feather<(plank?3:gale?6:4);feather++){
        const root=(up>0?.505:.47)+feather*(gale?.045:.048);
        const tip=Math.min(root+(plank?.151:.197),end-.005);
        patch(b,4,10,edge,(i,_j,u,t)=>{
          const stem=(.065+.765*t**.69);
          const width=.176*(.92-feather*.055)*Math.sin(t*Math.PI)**.62;
          return {p:point(sign*stem,(lin(root,tip,t)+(u-.5)*width*.32)*up,.0427),
            color:i===2?(plank?wood:dark):i===1?trim:ivory};
        },false,sign<0);
      }
    }
  }
  for(const foot of RIDING_STANCE){
    const {x,z,yaw}=foot;
    pad(b,x+.058*Math.sin(yaw),z+.058*Math.cos(yaw),yaw,dark,trim);
  }
  compass(b,p);
  return b;
}

/** Quilted pads, welt and a row of stitches. The soles sit at y=.06. */
function pad(b:MeshBuilder,x:number,z:number,yaw:number,dark:number,trim:number){
  const tan=mix(dark,0x5d3337,.51),stitch=mix(ivory,trim,.36);
  const at=(a:number,u:number,y:number)=>{
    const s=Math.sin(a),c=Math.cos(a);
    const X=Math.sign(s)*Math.abs(s)**.48*.097*u,Z=Math.sign(c)*Math.abs(c)**.58*.165*u;
    return v(x+X*Math.cos(yaw)+Z*Math.sin(yaw),y,z-X*Math.sin(yaw)+Z*Math.cos(yaw));
  };
  const rows=[[1,.039],[1.01,.046],[.977,.051],[.94,.053],[.88,.057],[.76,DECK_TOP],[.01,DECK_TOP]];
  patch(b,40,rows.length-1,leather(tan),(_i,j,u)=>({p:at(u*TAU,rows[j][0],rows[j][1]),
    color:j===2?mix(trim,dark,.31):j===1||j===4?dark:tan}),true);
  for(let k=0;k<23;k++){
    b.pole(at(k/23*TAU,.84,.0588),at((k+.56)/23*TAU,.84,.0588),.00155,4,cloth(stitch));
  }
  for(let j=-4;j<=4;j++){
    b.push().translate(x,.0597,z).rotateY(yaw);
    b.box(.109-.002*j*j,.0026,.009,leather(tint(tan,.65)),0,0,j*.023);
    b.pop();
  }
}

function compass(b:MeshBuilder,p:Profile){
  const {dark,style:{trim,glow},gale}=p;
  const r=gale?.127:.108;
  b.cyl(r,r+.012,.009,32,metal(brassDark),0,.04,0);
  b.cyl(r*.865,r,.007,32,metal(trim),0,.047,0);
  b.cyl(r*.82,r*.88,.004,32,enamel(dark),0,.053,0);
  for(let n=0;n<12;n++){
    b.push().rotateY(n*TAU/12);
    const length=n%3===0?r*.79:r*.56;
    for(const sign of sides)b.tri(v(0,.064,0),v(sign*r*.109,.058,r*.3),v(0,.058,length),metal(sign>0?ivory:trim),true);
    b.pop();
  }
  b.push().translate(0,.06,0).rotateX(Math.PI*.5);
  b.torus(.029,.006,6,16,metal(trim));b.pop();
  b.push().scale(1,.52,1).sphere(.023,10,7,lamp(glow,1.8),0,.12,0).pop();
}

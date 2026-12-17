/** A common bind pose with a different pattern for each member of the crew.
 * Cut the coat around the chest, the waistband around the hips, the sleeves
 * around bent arms. All the layers share the joints underneath. */
import type { BufferGeometry } from 'three';
import type { MeshBuilder } from '../../util/meshBuilder';
import { smoothstep } from '../../util/noise';
import type { HumanLook } from '../humanoid';
import { portrait } from './face';
import { fitLook } from './profile';
import { hairAndHeadwear } from './hair';
import { type BoneSetter, type Section, SKIN, cloth, leather, loft, metal, mix, patch, piping, skin, strap, stud, sweep, tint, v } from './shape';
import { arms, legs } from './limbs';
import { gullDress } from './gull';
import { insignia } from './trade';
import { pilotGear } from './pilotDress';
import { marshalCoat } from './marshal';
import { trappings } from './dress';

/** Weight contours on either side of a joint identically. This avoids the
 * hollow elbows, dislocated knees and opening seams of segmented dolls. */
export function skinSeams(g:BufferGeometry) {
  const pos=g.getAttribute('position');
  const ix=g.getAttribute('skinIndex'), w=g.getAttribute('skinWeight'),m=g.getAttribute('aMat');
  for(let i=0;i<pos.count;i++){
    const j=ix.getX(i),x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    let a=j,b=j,t=0;
    if((j===2||j===3)&&y<.949&&z<.153) {
      a=1;b=x>0?11:14;t=(1-smoothstep(.77,.947,y))*smoothstep(.004,.120,Math.abs(x))*.74;
    } else if(j>=5&&j<=10){
      const shoulder=j<=7?5:8;
      if(y>1.275) {
        // Keep the low sleeve completely on the upper arm. A continuous
        // falloff from underarm to neck avoids pulling cuffs into a point.
        a=3;b=shoulder;
        t=1-(1-smoothstep(.097,.223,Math.abs(x)))*smoothstep(1.275,1.410,y);
      } else if(y>1.01) { a=shoulder+1;b=shoulder;t=smoothstep(1.086,1.20,y); }
      else { a=shoulder+2;b=shoulder+1;t=smoothstep(.873,.936,y); }
    } else if(j>=11&&j<=16) {
      const thigh=j<14?11:14;
      if(y>.74) { a=thigh;b=1;t=smoothstep(.785,.949,y); }
      else if(y>.26) { a=thigh+1;b=thigh;t=smoothstep(.431,.565,y); }
      else { a=thigh+2;b=thigh+1;t=smoothstep(.064,.136,y); }
    } else if(j===2||j===3){
      if(y<1.148){a=1;b=2;t=smoothstep(.98,1.128,y);}
      else if(y>1.433){a=3;b=4;t=smoothstep(1.444,1.523,y)*.84;}
      else {a=2;b=3;t=smoothstep(1.150,1.305,y);}
    } else if(j>=17&&j<=19) {
      a=z>-.535?17:18;b=a+1;t=smoothstep(.13,-.13,z+(a===17?.40:.68));
    } else if(j===20||j===21) {
      // Sew the collar to the chest. Only the part below it lifts.
      if(y>1.23){a=3;b=20;t=1-smoothstep(1.242,1.415,y);}
      else {a=20;b=21;t=smoothstep(1.20,.845,y);}
    } else if(j===22){
      a=4;b=22;t=(1-smoothstep(1.404,1.655,y))*(.22+.78*smoothstep(.036,-.112,z));
    } else if((j===4||j===29) && z>.042 && y<1.562){
      const surface=Math.round(m.getX(i)*255);
      // The lower lip is authored on the jaw. A height threshold
      // splits the Cupid’s bow and the corners of a broad smile.
      const ax=Math.abs(x);
      const corner=smoothstep(.006,.031,ax)*(1-smoothstep(.031,.071,ax))*(1-smoothstep(.007,.026,Math.abs(y-1.539)));
      const scale=j===29?1:surface===SKIN?1-smoothstep(1.521,1.54,y):0;
      const weight=(.7+.3*smoothstep(.09,.013,ax))*scale*(1-corner);
      ix.setXYZ(i,4,29,x>0?30:31);
      w.setXYZ(i,1-weight-corner,weight,corner);
      continue;
    } else continue;
    t=Math.max(0,Math.min(1,t));
    ix.setXY(i,a,b);w.setXY(i,1-t,t);
  }
}

export function tailoredBody(b:MeshBuilder,bone:BoneSetter,look:HumanLook,close:boolean) {
  const L=look.outfit==='courier'?{...look,top:0xa7422d,trim:0xffdf9c,pants:0x323353,scarf:0xffb83c,boots:0x482f32}:
    look.outfit==='warden'?{...look,top:0x24445f,trim:0xffda97,pants:0x2b283e,scarf:0x9d2540,coat:0x26506f,cape:0x172b50,pauldron:0xe7a64c}:look;
  const k=fitLook(L);
  const chest=bone('chest');
  // The sternomastoid and the base of the throat. The neck stays under
  // both the moving jaw and the upturned collar.
  const n=k.broad*(k.lashes?1:1.12);
  loft(b,[[1.38,.106*n,.086,0,-.005,0,.56],[1.432,.080*n,.061,0,-.006,0,.67],
    [1.458,.058*n,.052,0,-.008,0,.92],[1.49,.050*n,.050,0,-.012,0,.80],
    [1.520,.055*n,.059,0,-.013,0,.67],[1.562,.061*n,.061,0,-.016,0,.61]],close?20:10,skin(L.skin));
  const {hip,waist,shoulder}=k;
  const depth=.096*(1+(k.stock-1)*.77),chestZ=depth+.019;
  const belly=(L.belly??0)*.044;
  const rib=waist*.4+shoulder*.6;
  const seam=close?26:14;
  const silk=L.id==='suli'||L.id==='ilse';
  const major=L.coat??L.top;
  const coat=cloth(major),dark=cloth(tint(major,.55));
  const border=cloth(mix(L.trim,major,.22));
  const brass=metal(mix(L.trim,0xe2a351,.46));
  const shirt=cloth(mix(0xf9eace,L.top,.10));
  const shirtY=L.apron!==undefined?1.359:1.263;
  const panel:Section[]=[
    [.775,hip*1.23,depth*1.46,0,-.007,.003,.56],[.787,hip*1.29,depth*1.51,0,-.007,.003,.95],
    [.805,hip*1.285,depth*1.49,0,-.007,.004],[.864,hip*1.246,depth*1.45,0,-.011,.003],
    [.928,hip*1.20,depth*1.35,0,-.009,.002,.83],[.975,waist*1.10,depth,0,belly*.26,.002,.69],
    [1.042,waist,depth,0,belly*.73,.002,.68],[1.059,waist*1.065,depth*1.07,0,belly,.004,.80],
    [1.084,waist*1.08,depth*1.07,0,belly,.003],[1.104,waist*1.035,depth*1.025,0,belly,.002,.95],
    [1.175,rib*.928,depth*1.025,0,belly*.87,.002],[1.216,rib*.97,depth*1.048,0,belly*.7,.002,.92],
    [1.262,rib,chestZ*.98,0,belly*.4,.0019],[1.302,rib*1.03,chestZ*1.02,0,.003,.0013],
    [1.335,rib*1.065,chestZ*.97,0,.001,.001],[1.384,shoulder*1.106,chestZ*.81,0,-.003,.001],
    [1.414,shoulder*1.03,chestZ*.69,0,-.008,.001],[1.437,shoulder*.707,.068,0,-.009,.001,.84],
    [1.453,.058*n,.055,0,-.002,0,.64],
  ];
  loft(b,panel,seam,coat,(p,theta,_t,row)=>{
    const f=Math.cos(theta),u=Math.sin(theta);
    const light=smoothstep(-.29,.39,f);
    if(k.name==='warden'&&row<5){
      // Draw the tunic in under the fitted riding panels. Both leave room
      // for the knee to fold into the high outside turn.
      p.y=.902+row*.013+.004*f;
      p.x*=.896;
      p.z*=.932;
    }else if(row<5) {
      // A flared skirt with room for a walking stride under it.
      p.y+=(.021*f-.017*Math.abs(u)+.009*u)*(5-row)/5;
      p.z+=.021*f*Math.abs(u)*smoothstep(.954,.824,p.y);
      p.x*=1+.041*smoothstep(.93,.79,p.y);
    }
    if(row===7||row===8)p.y+=.009*Math.sin(theta*2+1.7);
    const fullness=Math.exp(-(((p.y-1.302)/.060)**2));
    p.z+=fullness*light*(k.bust*.020*(.72+.28*Math.cos(theta*7-3.14)));
    const cp=1-.18*Math.abs(u)**6-.14*(1-Math.abs(f))+.03*Math.sin(theta*3+1.8);
    return {color:row===1?mix(major,L.trim,.62):tint(major,cp)};
  });
  const front=(y:number,x:number)=>{
    let i=1;
    while(i<panel.length-1&&panel[i][0]<y)i++;
    const l=panel[i-1],r=panel[i],t=(y-l[0])/(r[0]-l[0]);
    const xr=l[1]+t*(r[1]-l[1]),zr=l[2]+t*(r[2]-l[2]);
    const cz=(l[4]??0)*(1-t)+(r[4]??0)*t;
    const q=Math.max(-.97,Math.min(.97,x/xr));
    const bust=.020*k.bust*Math.exp(-(((y-1.302)/.06)**2))*(.72-.28*Math.cos(Math.asin(q)*7));
    return cz+zr*Math.sqrt(1-q*q)+bust+.006;
  };
  // Open V and rolled facing. Keep the lapel off the weave so that the
  // stitched edge casts its own shadow.
  const neck=(y:number)=>.013+.081*(y-shirtY)/(1.428-shirtY);
  patch(b,close?12:4,close?10:4,shirt,(_i,_j,u,t)=>{
    const y=shirtY+(1.427-shirtY)*t,x=neck(y)*(u*2-1);
    const z=front(y,x)+.0016*Math.cos(19*u);
    return {p:v(x,y,z),ao:.84+.16*t};
  });
  for(const side of [-1,1]){
    const low=L.coat!==undefined?1.145:shirtY-.027;
    const path=Array.from({length:close?12:6},(_,i)=>{
      const t=i/(close?11:5);
      const y=low+t*(1.428-low);
      const x=side*(.005+.086*t**1.49);
      return v(x,y,front(y,x)+.007);
    });
    sweep(b,path,t=>({w:(L.coat?.030:.017)*(.2+.8*t**.64),d:.0065}),dark,close?8:5);
    if(close)sweep(b,path.map((p,i)=>v(p.x-side*.007*(i/11),p.y,p.z+.006)),.0028,border,4);
    if(close && !L.apron) {
      for(let j=0;j<(L.coat?5:3);j++){
        const x=side*(.023+j*.007), y=1.098+j*.043;
        stud(b,x,y,front(y,x)+.003,.0062,brass,.72);
      }
    }
    if(silk||L.coat||L.id==='warden') {
      const line=Array.from({length:10},(_,i)=>{
        const y=1.016+i*.038;
        const x=side*((waist-.038)+.013*Math.sin(i*.32));
        return v(x,y,front(y,x)+.001);
      });
      sweep(b,line,.0036,border,5);
    }
  }

  // Tight undercollar, standing back and folded points.
  loft(b,[[1.390,.115*n,.073,0,-.006],[1.428,.099*n,.090,0,-.008],[1.459,.081*n,.078,0,-.011],
    [1.466,.079*n,.076,0,-.011],[1.468,.069*n,.070,0,-.011]],seam,dark,(p,theta,t,j)=>{
      p.y-=Math.max(0,Math.cos(theta))**4*(.048-.018*(1-t));
      return {color:j===3?L.trim:tint(major,.60)};
    });
  if(k.name==='oda')marshalCoat(b,front,close);
  const beltTone=L.bandolier??mix(L.boots,0x42242b,.20);
  const buckle=front(1.004,0)+.007;
  const br=waist*1.12;
  const bz=depth*1.09+belly*.33;
  loft(b,[[.965,br*.963,bz*.99,0,belly*.43,0,.64],[.971,br*1.035,bz*1.06,0,belly*.43],
    [.982,br*1.034,bz*1.055,0,belly*.43],[1.029,br*.98,bz*1.04,0,belly*.5],[1.038,br*.976,bz*1.036,0,belly*.5],
    [1.041,br*.934,bz*.97,0,belly*.5]],seam,leather(beltTone),(p,a,_t,j)=>{
      p.y+=Math.sin(a)*.013;
      return {color:j===1||j===4?tint(beltTone,1.33):beltTone};
    });
  if(!L.apron) {
    const z=Math.max(buckle,bz*1.06+belly*.48+.008);
    b.box(.078,.050,.011,brass,0,1.005,z);
    b.box(.060,.035,.009,leather(tint(beltTone,.72)),0,1.005,z+.0045);
    stud(b,0,1.005,z+.009,.012,brass);
    if(close){
      for(const s of [-1,1])for(const x of [.064,.085]){
        stud(b,s*x,1.005+.009*s,bz*Math.sqrt(1-(x/br)**2)+belly*.46+.005,.0049,brass,1.23);
      }
    }
  }
  if(L.bandolier || k.name==='brisa' || k.name==='oda'){
    const color=L.bandolier??0x6f3c29;
    const sling=Array.from({length:14},(_,i)=>{
      const t=i/13,y=1.015+.399*t,x=(t-.48)*shoulder*1.38;
      return v(x,y,front(y,x)+.019);
    });
    strap(b,sling,.056,leather(color),close?leather(tint(color,1.63)):undefined);
    if(close){
      for(const j of k.name==='warden'?[2,3]:[2,3,8,9]){
        const p=sling[j];
        b.push().translate(p.x,p.y,p.z+.006).rotateZ(-.548).box(.061,.008,.011,brass).pop();
      }
      for(const j of [4,5,6]){
        const p=sling[j];
        stud(b,p.x,p.y,p.z+.005,.0048,brass,.79);
      }
    }
    strap(b,[v(shoulder*.65,1.376,.060),v(shoulder*.69,1.423,.048),v(shoulder*.69,1.446,-.008),
      v(shoulder*.64,1.420,-.069),v(shoulder*.45,1.34,-.108),v(.023,1.250,-chestZ-.004),
      v(-waist*.52,1.10,-depth),v(-waist*.9,1.012,-depth*.64)],.049,leather(color));
  }
  b.bone=chest;
  if(L.apron!==undefined) {
    const apron=k.name==='ora'?cloth(L.apron):leather(L.apron);
    const d=(u:number,t:number)=>{
      const x=(u*2-1)*((.088*k.stock)+.091*(1-smoothstep(.43,.84,t)));
      const y=.646+t*.717+.013*Math.cos(u*6.283)*(1-t);
      const z=y>1.048 ?front(y,x)+.028:.157+belly*.68+.065*(1-t)-.044*(u*2-1)**2;
      return v(x,y,z+.003*Math.cos(19*u));
    };
    patch(b,close?14:6,close?23:9,apron,(_i,_j,u,t)=>{
      const p=d(u,t);
      return {p,color:tint(L.apron!,t<.025||t>.97?1.31:.88+t*.12)};
    });
    for(const s of [-1,1]){
      strap(b,[v(.097*s*k.stock,1.327,front(1.326,.097*k.stock)+.024),v(.128*s,1.395,.094),v(.126*s,1.446,0),v(.116*s,1.396,-.089),v(.066*s,1.25,-chestZ-.006),v(-.082*s,1.016,-depth-.007)],.03,apron);
      const eye=d(s>0?.914:.086,.979);
      stud(b,eye.x,eye.y,eye.z+.006,.0095,brass);
    }
    if(close){
      for(let j=0;j<2;j++){
        const u=.248+j*.506;
        const p=d(u,.35);
        b.push().translate(p.x,p.y,p.z+.005).rotateY((u-.5)*1.15)
          .box(.133,.105,.024,leather(tint(L.apron,.84)))
          .box(.139,.025,.026,leather(tint(L.apron,1.13)),0,.046,.009)
          .pop();
        stud(b,p.x,p.y+.043,p.z+.032,.0058,brass);
      }
      for(const u of [.037,.963]){
        sweep(b,Array.from({length:21},(_,j)=>d(u,j/20).add(v(0,0,.0034))),.0025,border,4);
      }
      piping(b,d(.1,.714),d(.49,.66).add(v(0,0,.031)),d(.9,.714),.0025,border);
    }
  }
  arms(b,bone,L,k,close);
  legs(b,bone,L,k,close);
  trappings(b,bone,L,k,close);
  if(k.name==='warden')pilotGear(b,bone,L,close);
  insignia(b,bone,L,k,close);
  portrait(b,bone,L,k,close);
  hairAndHeadwear(b,bone,L,k,close);
  gullDress(b,bone,L,k,close);
}

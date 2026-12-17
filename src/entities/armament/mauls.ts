/** The miller's mallet, the Gull's anchor, a smith's thunderhead. */
import type { MeshBuilder } from '../../util/meshBuilder';
import { cloth, ellipse, metal, sweep, v } from '../people/shape';
import { black, brass, copper, edge, list, PI, rivet, shine, sin, cos, tau } from './bench';
import { grind, lozenge, ring, tie, windGrip } from './blades';

const iron=metal(0x39435a),pale=metal(0xafc5cb),gold=metal(0xf9af39);

function millstone(b:MeshBuilder){
  // A pared-down roller from Dell's threshing floor. Parallel cuts
  // expose the end grain on each striking face.
  b.push().translate(0,1.117,0).rotateZ(-PI/2);
  b.cyl(.224,.224,.732,14,{color:[0xb16931,0xd89a4b],grain:'x'},0,-.366,0);
  for(const s of [-1,1]){
    const y=.359*s;
    b.cyl(.212,.212,.043,14,{color:0xe3b76e,grain:true},0,y-.022);
    for(const r of [.198,.157,.11,.072,.042])b.ring(r,.004,4,14,{color:0x9e5325},0,y+.021*s);
    ring(b,.29*s,.237,.084,iron);
    ring(b,.19*s,.228,.026,copper);
    for(let i=0;i<7;i++){
      b.push().rotateY(tau*i/7).translate(0,.289*s,.234);
      b.sphere(.017,7,5,brass);
      b.pop();
    }
  }
  ring(b,0,.245,.228,{color:0x733e2c,grain:'x'});
  b.pop();
  for(let i=0;i<2;i++){
    b.push().rotateY(PI*i);
    // The same three ears of grain as the flour sacks on the shelf.
    b.torus(.097,.014,6,18,brass,0,1.129,.239);
    for(let a=-1;a<=1;a++){
      b.push().translate(0,1.059,.243).rotateZ(a*.403);
      b.cyl(.003,.004,.146,6,gold);
      for(const s of [-1,1])for(let j=0;j<3;j++){
        b.push().translate(s*.009,.081+j*.018,.002).rotateZ(-s*.67);
        ellipse(b,0,0,0,.0077,.015,.006,edge,8,5);
        b.pop();
      }
      b.pop();
    }
    b.pop();
  }
  b.cyl(.051,.067,.079,10,iron,0,1.337);
  ring(b,1.395,.068,.037,brass);
}

function anchor(b:MeshBuilder){
  // Two great barbs and a broken chain through the head.
  const core=[[-.046,1.078],[-.034,1.173],[.044,1.312],[.192,1.348],[.251,1.303],[.306,1.209],[.362,1.006]];
  for(const s of [-1,1]){
    const path=core.map(([x,y])=>v(s*x,y,0));
    sweep(b,path,t=>({w:.071+.016*sin(t*PI),d:.071+.02*cos(t*PI)}),iron,9,v(0,0,1));
    for(const side of [-1,1]){
      const bevel=path.map(p=>v(p.x,p.y,p.z+side*.078));
      sweep(b,bevel,.014,pale,6);
      sweep(b,bevel.map(p=>p.clone().add(v(-s*.039,-.008,0))),.0072,brass,5);
    }
    grind(b,[[.331*s,1.18,.38*s,1.16,.004],[.198*s,1.159,.506*s,1.153,.044],
      [.287*s,1.044,.43*s,1.017,.083],[.304*s,.916,.307*s,.918,.001]],0x93a1ba,0x273044,brass);
    b.push().rotateY(s>0?PI:0);
    for(let i=1;i<6;i++){
      const [x,y]=core[i];
      rivet(b,x,y,-.089,.0181,i*.395);
    }
    b.pop();
  }
  b.cyl(.081,.054,.518,10,iron,0,.9);
  for(const y of [.962,1.25,1.381])ring(b,y,.089,.054,brass);
  b.torus(.103,.027,7,18,pale,0,1.514,0);
  b.push().translate(0,1.657,0).rotateY(PI*.5).scale(.78,1.19,.89);
  b.torus(.066,.022,6,14,iron);
  b.pop();
  lozenge(b,1.181,.093,.134,.093,metal(0x5fb6b4),brass);
  ring(b,1.06,.09,.029,pale);
}

function thunder(b:MeshBuilder){
  const storm=shine(0x62eeff,1.48);
  // Recessed shock faces separated by an illuminated cage.
  b.push().translate(0,1.149,0).rotateZ(PI*.5);
  b.cyl(.173,.173,.698,8,metal(0x20253d),0,-.349);
  for(const s of [-1,1]){
    ring(b,.356*s,.209,.119,pale,8);
    ring(b,.381*s,.222,.064,iron,8);
    ring(b,.267*s,.201,.049,brass,8);
    ring(b,.21*s,.19,.019,storm,8);
    ring(b,.086*s,.218,.094,iron,8);
    b.cyl(.153,.153,.051,8,black,0,.421*s-.026);
    b.cyl(.111,.111,.054,8,copper,0,.421*s-.027);
    b.cyl(.088,.088,.073,8,pale,0,.421*s-.037);
    b.ring(.131,.009,5,16,storm,0,.446*s);
  }
  for(let i=0;i<8;i++){
    b.push().rotateY(PI/8+tau*i/8);
    b.box(.068,.462,.064,metal(0x33446b),0,0,.176);
    b.box(.027,.419,.016,brass,0,0,.204);
    b.box(.009,.352,.018,storm,0,0,.204);
    for(const s of [-1,1]){
      b.box(.082,.103,.095,iron,0,s*.39,.176);
      ellipse(b,0,s*.39,.223,.023,.022,.009,gold,8,5);
    }
    b.pop();
  }
  b.pop();
  for(const s of [-1,1]){
    b.push().translate(0,1.149,s*.209).rotateY(s<0?PI:0);
    b.torus(.131,.017,7,20,brass);
    b.torus(.108,.012,7,20,black);
    ellipse(b,0,0,.002,.103,.103,.042,metal(0x1a2a43));
    for(let j=0;j<3;j++){
      b.push().rotateZ(j*tau/3);
      b.tri(v(.026,.003,.051),v(0,.021,.051),v(.02,.093,.034),storm,true);
      b.pop();
    }
    b.pop();
  }
  lozenge(b,1.152,.043,.081,.255,storm,edge);
  b.cyl(.06,.123,.171,9,iron,0,1.334);
  ring(b,1.423,.116,.061,brass);
  for(let j=0;j<5;j++){
    const a=tau*j/5;
    b.cone(.034,.088,5,pale,.075*cos(a),1.459,.075*sin(a));
  }
  ellipse(b,0,1.509,0,.049,.061,.049,storm);
}

export function forgeMaul(b:MeshBuilder,id:string){
  const grain=id==='maul_mallet',sky=id==='maul_thunder';
  const tint=grain?0xa33e2b:sky?0x264578:0x17636c;
  const stem=grain?0xa26634:sky?0x282230:0x643831;
  b.cyl(.04,.031,1.526,12,{color:stem,grain:'y'},0,-.444);
  windGrip(b,-.263,.49,.035,tint,10,brass);
  for(const y of [-.406,.321,.664,.737,.878])ring(b,y,.052,.045,iron);
  b.cyl(.042,.057,.096,8,brass,0,-.498);
  b.cyl(.05,.002,.083,8,iron,0,-.562);
  tie(b,.749,cloth(tint),brass,.776);
  if(grain)millstone(b);
  else if(sky)thunder(b);
  else anchor(b);
}

/** Tools borrowed from the orchard, the lamp road, the vault and the
 * last high forge. Grip at the right hand. The four great blades have
 * different counterweights when seen across the Warden's back. */
import type { MeshBuilder, Paint } from '../../util/meshBuilder';
import { cloth, ellipse, metal, mix, sweep, v } from '../people/shape';
import { black, brass, copper, edge, list, PI, rivet, shine, sin, cos, tau } from './bench';
import { grind, type Leaf, lozenge, ring, tie, windGrip } from './blades';

interface Pike {
  timber:number; ribbon:number; dark:number; cold:number; lamp:number;
  rows:Leaf[]; tip?:Leaf[];
}
const blades:Record<string,Pike>={
  pruning:{timber:0xb56a34,ribbon:0xc73a24,dark:0x41303a,cold:0xb3a690,lamp:0,
    rows:[[-.018,1.22,.015,1.22,.002],[-.051,1.3,.06,1.3,.022],[-.084,1.52,.038,1.51,.021],
      [-.103,1.743,.05,1.691,.016],[-.058,1.888,.117,1.766,.018],
      [.058,1.95,.193,1.76,.014],[.215,1.895,.245,1.714,.011],
      [.294,1.781,.266,1.69,.006],[.269,1.605,.269,1.603,0]]},
  drift:{timber:0xb68453,ribbon:0x34746e,dark:0x27434c,cold:0xc7d6ca,lamp:0,
    rows:[[-.021,1.211,.017,1.211,.003],[-.046,1.29,.079,1.29,.017],
      [-.072,1.38,.127,1.4,.024],[-.061,1.493,.156,1.514,.024],
      [-.029,1.616,.169,1.66,.018],[-.01,1.701,.146,1.815,.014],
      [-.006,1.802,.086,1.924,.013],[-.025,2.02,-.023,2.019,0]]},
  lamplighter:{timber:0x55252a,ribbon:0xdf4c25,dark:0x86313a,cold:0xf9b353,lamp:0xffae33,
    rows:[[-.022,1.183,.015,1.193,.001],[-.038,1.32,.089,1.277,.021],
      [.083,1.462,.18,1.416,.023],[.106,1.635,.221,1.548,.02],
      [.059,1.759,.186,1.71,.017],[-.004,1.836,.1,1.884,.017],
      [.03,1.966,.077,1.985,.01],[.061,2.094,.062,2.093,0]],
    tip:[[0,1.229,.024,1.229,0],[-.108,1.386,-.035,1.39,.022],
      [-.158,1.54,-.089,1.55,.018],[-.151,1.644,-.093,1.651,.013],[-.048,1.804,-.048,1.803,0]]},
  keel:{timber:0x403033,ribbon:0x19a390,dark:0x1d3044,cold:0x568484,lamp:0x7affd2,
    rows:[[-.036,1.19,.049,1.19,.004],[-.106,1.256,.113,1.264,.043],[-.081,1.39,.258,1.282,.053],
      [-.12,1.56,.265,1.568,.05],[-.064,1.607,.216,1.699,.047],
      [-.115,1.747,.165,1.821,.04],[-.094,1.932,.068,1.994,.033],[-.083,2.084,-.081,2.084,.002]]},
  gloamreed:{timber:0x392445,ribbon:0x814895,dark:0x312353,cold:0x9e7ff7,lamp:0x43fff3,
    rows:[[-.044,1.226,.022,1.226,.001],[-.056,1.327,.101,1.308,.026],
      [-.003,1.465,.169,1.43,.023],[.007,1.573,.173,1.575,.018],
      [-.095,1.69,.103,1.722,.016],[-.164,1.828,-.036,1.844,.011],
      [-.127,1.96,-.071,1.959,.008],[.003,2.124,.004,2.122,0]],
    tip:[[-.038,1.181,.006,1.202,.002],[-.19,1.278,-.076,1.311,.022],
      [-.23,1.509,-.159,1.492,.012],[-.166,1.684,-.166,1.682,0]]},
  heights:{timber:0x512f3c,ribbon:0xff552a,dark:0x253254,cold:0xdceefa,lamp:0xffbd47,
    rows:[[-.029,1.159,.029,1.159,.003],[-.102,1.273,.116,1.274,.023],
      [-.116,1.393,.251,1.358,.033],[-.038,1.479,.203,1.621,.024],
      [-.016,1.67,.138,1.82,.026],[.026,1.843,.093,1.965,.011],[.001,2.097,.002,2.095,0]],
    tip:[[-.015,1.28,.038,1.232,.003],[-.181,1.407,-.051,1.452,.025],[-.171,1.553,-.11,1.583,.021],
      [-.225,1.747,-.224,1.743,0]]},
  tempest:{timber:0x2b2c47,ribbon:0x2c82ae,dark:0x1e2950,cold:0x9cceff,lamp:0x8afbff,
    rows:[[-.024,1.18,.029,1.179,.002],[-.133,1.461,.078,1.323,.031],
      [-.049,1.48,.164,1.522,.035],[-.13,1.701,.055,1.583,.022],
      [-.046,1.739,.118,1.682,.017],[-.047,1.807,.046,1.936,.013],
      [.006,2.125,.007,2.123,.001]],
    tip:[[-.028,1.178,.014,1.18,.001],[-.209,1.279,-.148,1.388,.028],
      [-.257,1.626,-.155,1.59,.022],[-.231,1.745,-.199,1.718,.015],[-.199,1.922,-.199,1.921,0]]},
  crown:{timber:0xe5bf83,ribbon:0xcd2834,dark:0x75234a,cold:0xffdc73,lamp:0xfff2ad,
    rows:[[-.031,1.169,.039,1.164,.003],[-.134,1.399,.194,1.315,.031],
      [-.071,1.55,.285,1.445,.038],[.06,1.648,.283,1.664,.037],
      [.088,1.803,.246,1.811,.033],[.041,1.917,.176,1.987,.021],
      [-.066,2.114,-.065,2.112,0]],
    tip:[[-.03,1.195,.062,1.256,.011],[-.211,1.391,-.054,1.473,.036],
      [-.281,1.562,-.172,1.544,.021],[-.241,1.61,-.179,1.672,.026],
      [-.233,1.706,-.13,1.794,.018],[-.057,1.975,-.056,1.973,0]]}
};

function mountLamp(b:MeshBuilder,p:Pike,lamp:Paint,kind:string){
  const cage=kind==='lamplighter';
  const reed=kind==='gloamreed';
  const y=cage?1.565:reed?1.46:kind==='crown'?1.778:1.38;
  const r=cage?.071:reed?.034:.051;
  const x=cage?-.003:reed?-.115:-.038;
  b.push().translate(x,y,0);
  if(cage){
    b.cyl(.003,.087,.059,8,metal(0x50223b),0,.083,0);
    b.cyl(.079,.047,.029,8,brass,0,-.12);
    for(let j=0;j<6;j++){
      const a=tau*j/6;
      b.cyl(.0052,.0052,.182,5,brass,.069*cos(a),-.091,.069*sin(a));
    }
    for(const t of [-1,1])b.ring(.073,.009,6,12,edge,0,t*.085);
  }else{
    b.torus(r*1.329,r*.16,7,18,brass);
    for(const s of [-1,1]) b.pole(v(s*r*1.265,0,0),v(0,-.175,0),.008,6,brass);
  }
  ellipse(b,0,0,0,r*.807,r*1.181,r*.81,lamp);
  ellipse(b,0,0,-r*.63,r*.359,r*.68,r*.36,shine(mix(p.lamp,0xffedaf,.383),1.84));
  b.pop();
}

export function forgeGlaive(b:MeshBuilder,id:string){
  const kind=id.slice(7);
  const p=blades[kind]??blades.drift;
  const lamp=p.lamp?shine(p.lamp,1.38):edge;
  const band=kind==='crown'||kind==='lamplighter'?edge:kind==='drift'?copper:brass;
  const long=kind==='gloamreed'||kind==='crown';
  const stone=kind==='keel';
  const r=stone?.035:.029;
  b.cyl(r*.89,r,1.906,12,{color:[mix(p.timber,0x2c1831,.25),p.timber],grain:'y'},0,-.706);
  // The carving changes under the wraps. Keep the actual grip slim.
  windGrip(b,-.161,.346,.03,p.dark,8,band);
  windGrip(b,.794,.244,r+.004,p.ribbon,6,band);
  for(const y of [-.618,-.556,.232,.691,.756,1.051,1.159]){
    ring(b,y,r*1.217,y===1.159?.086:.029,band);
  }
  if(kind==='drift'||kind==='pruning'){
    for(let j=0;j<4;j++){
      const y=.27+j*.116;
      b.push().translate(-.031,y,0).rotateZ(.867);
      b.cyl(.006,.018,.053,7,{color:0x623425});
      b.pop();
    }
  }else{
    for(let j=0;j<3;j++){
      b.push().rotateY(j*tau/3);
      const col=metal(p.dark);
      b.box(.014,1.13,.007,col,0,-.044,r-.002);
      for(const a of [-1,1])b.box(.003,.835,.008,band,a*.012,.09,r-.003);
      for(let i=0;i<5;i++){
        b.push().translate(0,.365+.055*i,r+.002).rotateZ(PI*.25);
        b.box(.016,.016,.005,i===2?lamp:band);
        b.pop();
      }
      b.pop();
    }
  }
  // Butt spike and balancing pendant.
  b.cyl(r*1.45,r*1.123,.137,9,metal(p.dark),0,-.739);
  b.cyl(.039,.002,.13,7,metal(p.cold),0,-.861);
  for(const y of [-.716,-.645])ring(b,y,r*1.477,.024,y<-.7?band:lamp);
  if(long||stone)lozenge(b,-.686,.068,.106,.041,lamp,band);
  tie(b,1.105,cloth(p.ribbon,.7),band,kind==='pruning'?.57:stone?.688:1.045);
  grind(b,p.rows,p.cold,p.dark,lamp);
  if(p.tip)grind(b,p.tip,mix(p.cold,0xe69444,.18),p.dark,band);
  if(kind==='tempest'){
    grind(b,p.tip!.map(([x,y,u,w,h])=>[-x,y,-u,w,h]),p.cold,p.dark,lamp);
    for(const s of [-1,1]){
      for(let i=0;i<3;i++){
        b.push().translate(.222*s,1.484+.038*i,0).rotateZ(-s*.103);
        b.box(.095,.009,.046,band);
        b.pop();
      }
    }
  }
  b.cyl(.054,.039,.126,10,metal(p.dark),0,1.168);
  ring(b,1.218,stone?.09:.068,.046,band);
  ring(b,1.294,stone?.087:.058,.052,band);
  for(const s of [-1,1]){
    const l=long?.23:.149;
    const path=list(14,t=>v(s*(.029+sin(t*1.673)*l),1.214+t*t*(long?.219:.084),.004));
    sweep(b,path,t=>({w:.003+.021*(1-t*t),d:.003+.023*(1-t)}),band,8,v(0,0,1));
    if(stone){
      b.push().rotateY(s<0?PI:0);
      for(let i=0;i<4;i++){
        b.push().translate(.101,1.411+.115*i,.053-.005*i).rotateZ(PI*.22);
        b.box(.059,.059,.014,black);
        b.box(.03,.03,.018,lamp).pop();
      }
      b.pop();
    }
  }
  if(kind==='crown'){
    for(const s of [-1,1]){
      b.pole(v(s*.124,1.653,0),v(-.038,1.678,0),.008,8,edge);
      b.pole(v(s*.116,1.843,0),v(-.038,1.843,0),.004,6,band);
      b.push().translate(s*.151,1.583,.002).rotateZ(.34*s);
      for(const j of [-1,1]){
        ellipse(b,0,0,j*.033,.034,.071,.014,metal(p.dark));
        ellipse(b,0,0,j*.044,.016,.049,.008,edge);
      }
      b.pop();
    }
  }
  if(kind==='lamplighter'||kind==='gloamreed'||kind==='crown')mountLamp(b,p,lamp,kind);
  if(p.lamp)lozenge(b,1.276,stone?.096:.064,stone?.16:.112,.047,lamp,band);
  else for(const s of [-1,1]){
    b.push().rotateY(s<0?PI:0);
    rivet(b,0,1.272,-.053,.024,.283,band);
    b.pop();
  }
}

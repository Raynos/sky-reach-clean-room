import { KIND, type MeshBuilder, type Paint } from '../../util/meshBuilder';
import { type BoneSetter, cloth, ellipse, loft, metal, mix, patch, piping, sweep, tint, v } from './shape';

/** Suli. Her sign is a two-tone paper bird. All the wings fold back
 * onto the gold crease, from the tiny ear ornaments to the skirt. */
const night=0x243455, pool=0x167791, foam=0x97efe2, linen=0xffefdc, amber=0xf5aa45;
const gold=metal(0xe59d51),rim=metal(0xffda93),blue=metal(0x204966);
const tassel=cloth(0xb53331),silk=cloth(linen,.27);
const stone:Paint={color:0x46d1c8,kind:KIND.metal,emissive:.352};

function feather(b:MeshBuilder,x:number,y:number,z:number,s:number,angle:number,scale:number,dark:boolean){
  b.push().translate(x,y,z).rotateZ(angle*s).scale(scale);
  const dye=dark?cloth(0x167387,.41):silk;
  const a=v(0,-.005,.004),q=v(.026*s,.044,.022),far=v(.111*s,.123,-.023);
  const wide=v(.074*s,.035,-.001),crease=v(.091*s,.064,.012);
  b.tri(a,q,far,dye,true);
  b.tri(a,far,crease,dark?blue:cloth(0x90c9d1),true);
  b.tri(a,crease,wide,dye,true);
  b.pole(a,far,.0035,5,gold,.0007);
  b.tri(v(.011*s,.019,.011),q,v(.05*s,.07,.011),rim,true);
  b.pop();
}

function jewel(b:MeshBuilder,x:number,y:number,z:number,scale:number,close:boolean) {
  b.push().translate(x,y,z).scale(scale*.76,scale,scale);
  b.push().rotateZ(Math.PI/4);
  b.box(.050,.050,.012,blue);
  b.box(.042,.042,.014,gold,0,0,.001);
  b.box(.034,.034,.016,metal(0x0d6474),0,0,.003);
  b.pop();
  ellipse(b,0,0,.012,.012,.019,.012,stone,close?9:6,close?7:4);
  if(close){
    ellipse(b,-.004,.008,.022,.003,.005,.002,rim,6,4);
    for(const s of [-1,1]) ellipse(b,.032*s,0,.009,.004,.004,.004,rim,6,4);
  }
  b.pop();
}

export function tideRegalia(b:MeshBuilder,bone:BoneSetter,close:boolean){
  bone('head');
  const fine=close?9:4;
  for(const s of [-1,1]){
    const right=s>0;
    // A folded tern peaks above the part. Her other comb sits flat.
    const x=s*.118,y=1.719,z=.022;
    for(let j=0;j<(right?5:3);j++){
      feather(b,x,y,z-.012*j,s,.58-.247*j,(right?1.037:.56)*(1-.071*j),j%2===0);
    }
    jewel(b,x,y,z+.02,right?.784:.54,close);
    piping(b,v(.071*s,1.722,-.062),v(s*.122,1.737,-.044),v(x,y,z+.018),.01,blue,5);
    b.pole(v(x,y-.018,.055),v(s*.164,1.625,.067),.0032,5,gold);
    for(let j=0;j<3;j++){
      const y=1.609-j*.022;
      ellipse(b,s*.164,y,.067,.006,.011,.006,j%2?stone:rim,6,5);
    }
    b.push().translate(s*.164,1.554,.067).rotateZ(.073*s);
    b.cyl(.005,.012,.045,7,tassel,0,-.028,.001);
    b.cyl(.008,.009,.009,7,gold,0,.014,.001);
    b.pop();
    const edge=Array.from({length:fine+1},(_,i)=>{
      const t=i/fine;
      return v(s*t*.119,1.689+.03*t+.012*Math.sin(Math.PI*t),.126-.091*t*t);
    });
    sweep(b,edge,.008,blue,6);
    if(close){
      for (const s of [-1,1])sweep(b,edge.map(p=>v(p.x,p.y+.006*s,p.z+.005)),.0022,rim,4);
    }
  }
  jewel(b,0,1.688,.132,.731,close);
  bone('chest');
  // Split over the shirt in front. A second velvet collar lies on the
  // outer shoulder so the little flock can nest above its pale piping.
  const collar=(a:number,t:number)=>{
    const rise=Math.abs(Math.sin(a));
    return v((.089+.152*t)*Math.sin(a),
      1.443-.215*t+.163*t*rise**1.68+.015*Math.cos(a*11)*t*t,
      (.114+.042*t)*Math.cos(a)+.005+.024*(1-t));
  };
  patch(b,close?44:18,close?10:5,cloth(pool),(_i,j,u,t)=>{
    const a=u*Math.PI*2;
    const edge=t>.942||t<.108;
    return {p:collar(a,t),color:edge?amber:t<.67?mix(night,pool,.41+.352*Math.cos(a*16)):night,ao:.74+.26*t};
  },true,true);
  for(const q of [.914,.751])sweep(b,Array.from({length:close?47:20},(_,i)=>
    collar(i/(close?46:19)*Math.PI*2,q)),q>.78?.0038:.0023,rim,4,v(0,1,0));
  for(const s of [-1,1]){
    for(let i=0;i<3;i++)feather(b,.027*s,1.334+i*.008,.152-i*.006,s,-i*.286,.584-i*.018,i!==1);
    if(close)for(let i=0;i<7;i++){
      const p=collar((.295+i*.131)*s,.772);
      ellipse(b,p.x,p.y-.022,p.z+.003,.005,.008,.005,i%2?stone:rim,7,5);
      b.pole(p,v(p.x,p.y-.021,p.z+.003),.0015,4,gold);
    }
    // The feathered side panels sit over bone-white sleeves.
    bone(s>0?'armL':'armR');
    for(let i=0;i<3;i++){
      b.push().translate(s*.205,1.364-.035*i,0).rotateZ(s*.266);
      b.cyl(.087-i*.004,.084-i*.005,.029,14,i===1?gold:blue);
      b.pop();
    }
    bone(s>0?'foreL':'foreR');
    loft(b,[[.987,.049,.053,s*.245],[1.003,.05,.053,s*.245],[1.049,.057,.064,s*.238,.004],
      [1.08,.06,.065,s*.235,.007],[1.086,.059,.064,s*.235,.007]],close?16:9,blue);
    b.ring(.051,.005,5,12,rim,s*.245,.994,0);
    b.ring(.062,.005,5,12,rim,s*.235,1.077,.007);
    jewel(b,.246*s,1.038,.064,.623,close);
    bone('chest');
  }
  jewel(b,0,1.331,.172,1.13,close);
  jewel(b,0,1.257,.166,.61,close);
  bone('hips');
  loft(b,[[.91,.188,.145,0,0,.003],[.923,.187,.142],[.961,.173,.129],[.998,.146,.122],[1.009,.142,.119]],
    close?30:14,cloth(night),(_p,_a,_t,j)=>({color:j===4||j===0?amber:j===2?pool:night}));
  jewel(b,0,.956,.148,1.26,close);
  // Asymmetric two-part apron. Expose the darker sash in every notch.
  for(const s of [-1,1]){
    bone(s>0?'legL':'legR');
    patch(b,close?16:8,close?18:9,cloth(linen,.23),(i,j,u,t)=>{
      const a=u*(1.417+.318*t);
      const y=.933-(.628+.082*s)*t-.086*t*Math.cos(5*a+.4);
      const radius=.186+.148*t+.013*Math.cos(8*a);
      const x=s*(.005+Math.sin(a)*radius+.013*t);
      const z=.027+(.148+.065*t)*Math.cos(a)+.011*Math.sin(19*a);
      const zone=t+.042*Math.cos(9*a);
      const color=zone>.964||i===0?amber:zone>.83||u>.891?night:zone>.719?pool:mix(linen,foam,t*.53);
      return {p:v(x,y,z),color:tint(color,.934+.071*Math.sin(a*13))};
    },false,s>0);
  }
}

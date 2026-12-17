import type { MeshBuilder } from '../../util/meshBuilder';
import type { HumanLook } from '../humanoid';
import type { Features } from './profile';
import { type BoneSetter, cloth, ellipse, leather, loft, metal, mix, patch, piping, strap, stud, sweep, tint, v } from './shape';
import { smoothstep } from '../../util/noise';

/** Clothing which trails behind the skeleton, the courier's rig, and the
 * wing-shaped clasps found on the town's kites, uniforms and door lintels. */
export function trappings(b:MeshBuilder,bone:BoneSetter,L:HumanLook,k:Features,close:boolean){
  const chest=bone('chest');
  const brass=metal(0xd99d53),rim=metal(0xffdb84),blue=metal(0x2a8798),hide=leather(0x613628);
  const w=k.broad;
  const ident=k.name;
  const courier=ident==='brisa'||L.outfit==='courier';
  const flier=ident==='warden'||courier||ident==='oda'||ident==='maren';
  if(L.scarf!==undefined){
    const c=L.scarf;
    const fabric=cloth(c,.28);
    const neck=ident==='maren'?1.18:w;
    loft(b,[[1.366,.116*neck,.093,0,.007,.004,.69],[1.391,.127*neck,.113,0,.004,.003],
      [1.423,.125*neck,.120,0,.002,.003],[1.45,.117*neck,.112,0,.003,.003],
      [1.479,.101*neck,.109,0,-.002,.003],[1.488,.090*neck,.094,0,-.008,.002],
      [1.485,.074*neck,.084,0,-.008,.001,.57],[1.452,.066*neck,.067,0,-.008,0,.7]],
      close?36:16,fabric,(p,a,t,j)=>{
        p.y-=.033*Math.max(0,Math.cos(a))*(1-t)+.017*Math.sin(a-.93)*Math.sin(t*Math.PI);
        return {color:j===5?mix(c,L.trim,.19):tint(c,.84+.14*Math.sin(t*2.7))};
      });
    for(let j=0;j<(close?3:1);j++){
      const order=j===1?-1:1;
      const ridge=Array.from({length:18},(_,i)=>{
        const a=i/17*3.71-1.84;
        return v(.117*neck*Math.sin(a),1.371+.028*j+.050*Math.abs(Math.sin(a*.88))+.020*order*Math.sin(a*1.88),.113*Math.cos(a)+.007);
      });
      sweep(b,ridge,t=>({w:(.011+.008*Math.sin(t*Math.PI)),d:.008,
        color:tint(c,.94+.093*Math.sin(2.1*t))}),fabric,close?8:4,v(0,1,0));
    }
    ellipse(b,-.061*w,1.432,-.114,.065,.050,.056,cloth(tint(c,.91)),12,8);
    const j1=bone('sc1');
    const j2=bone('sc2'),j3=bone('sc3');
    const short=ident==='ilse'||ident==='maren'||ident==='hesk';
    for(let i=0;i<2;i++){
      const length=(short?.43:flier?.87:.68)*(i?.73:1);
      const hue=tint(c,i?.73:1);
      const rows=close?28:10;
      const cols=close?12:5;
      patch(b,cols,rows,cloth(hue,.40),(_a,_j,u,t)=>{
        const q=u*2-1;
        const f=t*length;
        const z=-.127-f+.039*Math.sin(u*3.14)*smoothstep(.88,1,t);
        const x=-.055+.038*Math.sin(f*6+i)+q*(i?.037:.066)*(.72+.35*t)+f*(i?.202:-.032);
        const y=1.439-f*.14+Math.sin(f*12+.4)*.017+(i?-.020:0)+.016*Math.sin(u*5+t*12)+q*.022*Math.sin(f*10+i);
        const selvedge=u<.087||u>.913||t>.95;
        const motif=Math.abs(t-.86+Math.abs(q)*.065)<.036;
        return {p:v(x,y,z),bone:z>-.4?j1:z>-.68?j2:j3,ao:.73+.26*smoothstep(0,.22,t),
          color:motif?L.trim:selvedge?mix(L.trim,hue,.62):hue};
      });
    }
    b.bone=chest;
    if(flier || ident==='ilse') {
      // The broken kite pin, one dark vane and one gilded.
      b.push().translate(-.066,1.395,.116).rotateY(-.47).rotateZ(-.12);
      ellipse(b,0,0,0,.024,.026,.006,hide);
      b.torus(.020,.0039,6,close?20:9,brass,0,0,.005);
      b.push().rotateZ(.785).box(.022,.022,.011,rim,0,0,.007)
        .box(.015,.015,.014,blue,0,0,.009).pop();
      if(close){
        for(const s of [-1,1]){
          for(let j=0;j<3;j++){
            const x0=s*(.038-.005*j),y=.017-.008*j;
            b.tri(v(s*.011,.001-j*.004,.007),v(x0,y-.003,.002),v(x0+.002*s,y+.006,.001),j===1?brass:rim);
          }
        }
      }
      b.pop();
    }
  }

  if(ident==='warden')return;
  const coat=L.coat;
  if(coat!==undefined){
    const hips=bone('hips');
    const shrink=k.name==='pim'?.72:1;
    for(const s of [1,-1]){
      const leg=bone(s>0?'legL':'legR');
      const length=(k.name==='suli'?.768:k.name==='vane'?.677:.512)*shrink;
      patch(b,close?15:7,close?15:6,cloth(coat,.16),(_i,_j,u,t)=>{
        const angle=.44+.75*t+u*(2.64-.72*t);
        const x=s*Math.sin(angle)*(k.hip+.010+.112*t);
        const y=.954-length*t*(.69+.34*u)+.048*t*Math.cos(u*7.3);
        const z=Math.cos(angle)*(.145+.137*t)-.048*t+.013*Math.sin(5*Math.PI*u+1.5*t);
        const stitch=t>.90||u<.071||u>.93;
        return {p:v(x,y,z),bone:t>.10?leg:hips,color:stitch?mix(L.trim,coat,.30):tint(coat,.77+t*.23)};
      },false,s>0);
    }
  }
  if(L.cape!==undefined){
    const short=ident==='maren'||L.outfit==='warden';
    const cp1=bone('cp1'),cp2=bone('cp2');
    const hue=L.cape;
    patch(b,close?32:14,close?20:9,cloth(hue,.29),(_i,_j,u,t)=>{
      const q=u*2-1;
      const x=q*(k.shoulder+.027+.116*t);
      const y=1.434-t*(short?.60:.954)+(.15*t-.015)*q*q+.033*t*Math.cos(u*13);
      const ripple=Math.cos(u*28+.68*t)*(.016+.014*t);
      const z=-.137-.132*t+.099*q*q*(1-t)+ripple;
      const hem=t>.934||Math.abs(q)>.908;
      const diamonds=(Math.abs(Math.abs(q)-.67)-.20)**2+(t-.75)**2<.0128;
      const tile=ident==='maren'?[0xc15b45,0xc1724e,0x48767e,0x517f8c,0xb46976,0xe2b76f][(Math.floor(u*8)+Math.floor(t*7)*11)%6]:hue;
      return {p:v(x,y,z),bone:y>1.?cp1:cp2,color:hem||diamonds?L.trim:tile,ao:.84+.16*t};
    });
  }
  bone('hips');
  if(courier||k.name==='jory'||k.name==='vane'||k.name==='oda'||k.name==='tam'){
    // Strap and lock of a diagonal mail pouch. Worn on the off side so
    // the handle over the right shoulder remains free.
    const cx=-k.hip*.80;
    b.push().translate(cx,.934,-.087).rotateY(-2.32).rotateZ(-.112);
    b.box(.142,.131,.066,leather(0x472431),0,0,.014);
    b.box(.130,.121,.077,leather(0x784027),0,0,.018);
    b.box(.145,.063,.064,leather(0x955337),0,.038,.035);
    b.box(.028,.09,.011,hide,0,.014,.068);
    b.box(.036,.024,.014,brass,0,.008,.074);
    stud(b,0,.006,.082,.0078,rim);
    if(close){
      for(const s of [-1,1]){
        b.box(.009,.116,.012,leather(0xad7142),s*.059,-.002,.056);
        for(let i=0;i<4;i++)b.box(.009,.002,.002,leather(0xdfab72),s*(.019+.012*i),.015,.068);
        stud(b,s*.058,.052,.069,.0046,brass);
      }
    }
    b.pop();
    if(courier){
      b.push().translate(-.175,.951,.051).rotateY(-.93).rotateZ(-.18)
        .box(.122,.082,.023,cloth(0xffe5a3)).box(.016,.082,.025,cloth(0x954239));
      stud(b,0,0,.015,.013,leather(0xb73826));b.pop();
    }
  }
}

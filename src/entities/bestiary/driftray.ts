/** Old Driftrays molt to gold from the wingtips inward. The long leading
 * strakes are countershaded, with a second constellation on the belly so
 * riders below the school can read the species by its lights. */
import { clamp, smoothstep } from '../../util/noise';
import { curl, eye, glow, ink, ivory, loft, nacre, pebble, sides, tint, V, type Builder, type Joint } from './form';
import { wing } from './wing';

export function driftray(sun:boolean,elder:boolean):Builder{
  const dark=elder?0x542243:sun?0x97273c:0x1c204e;
  const back=elder?0x9f3830:sun?0xea5927:0x255da5;
  const side=elder?0xf29822:sun?0xffb137:0x3ac3c0;
  const seam=elder?0xffcf45:sun?0xffdd7a:0x7dffdc;
  const star=sun||elder?0xfffbb1:0xa8ffff;
  const milk=sun||elder?0xffe8ce:0xf0e7db;
  const lip=sun||elder?0xcf403d:0x2a6382;
  const span=elder?1.63:1.54;
  return (b,bone,near)=>{
    const k=near?26:12;
    bone('body');
    loft(b,[[0,.31,-.94,.059],[0,.324,-.67,.226,.5],[0,.321,-.35,.356,.48],
      [0,.334,.08,.478,.43],[0,.335,.36,.506,.407],[0,.324,.58,.436,.423],
      [0,.312,.73,.339,.39],[0,.293,.802,.193,.52],[0,.296,.829,.027]],
      {color:dark,tip:back,underside:milk,sides:k,finish:nacre,sss:.29});
    pebble(b,0,.246,.3,.348,.097,.523,{color:[milk,ivory],finish:nacre},k);
    const line:Joint[]=[];
    for(let i=-5;i<=5;i++){
      const t=i/5;
      line.push([.24*t,.252+.028*t*t,.816-.027*t*t,.014-.008*t*t,.7]);
    }
    loft(b,line,{color:ink,axis:V(0,1,0),sides:near?8:5});
    for(const s of sides){
      bone('body');
      // The cephalic fins curl around the intake, clear of the eyes.
      loft(b,[[.276*s,.299,.587,.137],[.287*s,.31,.735,.094],[.282*s,.291,.884,.087,.65],
        [.318*s,.314,1.03,.061,.61],[.348*s,.371,1.124,.041,.7],[.336*s,.446,1.15,.016],
        [.31*s,.486,1.107,.001]],
        {color:lip,tip:seam,underside:ivory,sides:near?13:7,finish:nacre,flutes:.05});
      eye(b,s,.321*s,.395,.665,s*.557,.082,elder?0xf58c27:sun?0x55ddda:0xf7b141,.84,near,.38);
      curl(b,V(.242*s,.451,.738),V(.347*s,.545,.646),V(.458*s,.443,.477),
        .03,.013,{color:dark,tip:side,finish:nacre,axis:V(0,1,0)},near?8:4);
      if(near)for(let i=0;i<5;i++){
        const z=.47-.069*i;
        curl(b,V(.137*s,.178,z),V(.213*s,.173,z-.061),V(.291*s,.208,z-.02),.008,.003,
          {color:lip,tip:back,axis:V(0,0,1),aspect:.51,sides:5});
      }
      if(sun){
        // One pleated fan on each side of the keel. A high first ray,
        // two little scallops and a trailing edge rolled out of the wake.
        wing(b,s,near?38:15,near?12:6,nacre,(u,a)=>{
          const t=.5+.5*Math.cos(a),sin=Math.sin(Math.PI*u);
          const sail=Math.pow(Math.max(0,sin),.63);
          const rib=Math.cos(6*Math.PI*u-.73);
          const h=sail*(.502+.075*rib+.088*(1-u));
          const y=.414-.174*u+t*h;
          const z=.52-u*1.082-.502*t*sin;
          const x=.126+.061*u+t*(.228+.028*rib)*sin-.022*Math.sin(a);
          const line=smoothstep(.53,1,rib);
          const trim=smoothstep(.78,.97,t);
          const color=tint(tint(dark,back,.56*t+.29*line),seam,trim+.15*line*(1-trim));
          return {x,y,z,color,light:.35*trim+.09*line,sss:.822};
        });
      }
      // Two ribbon-shaped dorsal flaps bend away from the slipstream.
      for(let j=0;j<(elder?3:1);j++){
        const x=s*(.144+.051*j),y=.47-.047*j,z=.32-.134*j;
        loft(b,[[x,y-.076,z,.067],[x,y+.061,z-.091,.085,.55],
          [x*1.26,y+.138,z-.198,.064,.49],[x*1.8,y+.151+(elder?.05:0),z-.34,.038,.49],
          [x*2.02,y+.112,z-.49,.001]],
          {color:back,tip:seam,axis:V(0,1,0),sides:near?11:6,finish:nacre,sss:.48});
      }
      // Lights trace a broken V along the centre of the back.
      for(let i=0;i<(near?8:4);i++){
        const t=i/(near?7:3);
        const h=.548-Math.pow(t-.32,2)*.241;
        const r=.011+.015*Math.pow(Math.cos(t*7.84),2);
        pebble(b,s*(.036+.057*Math.sin(t*5.24)),h-.007,.543-.998*t,r,.015,r*1.42,glow(star,.75),7);
      }
      bone(s>0?'l1':'r1');
      const shape=(t:number,a:number)=>{
        const cs=Math.cos(a),sn=Math.sin(a);
        const x=.238+span*t;
        const chord=.748*Math.pow(1-.989*t,.694);
        const scallop=.018*Math.cos(36*t)*Math.pow(1-t,.39);
        const z=.006-.373*t*t + chord*cs + Math.max(0,-cs)*(scallop-.062*Math.sin(t*5.71));
        const caustic=.5+.5*Math.sin(38*t-2*cs);
        const arch=.312+.08*Math.sin(4.97*t)+.111*t*t*t;
        const thickness=.107*(1-.91*Math.pow(t,.64))*(.91+.24*cs);
        const y=arch+.036*cs-.041*cs*cs+sn*thickness+.009*caustic*Math.max(0,-cs);
        const spine=tint(back,side,.21+.48*t+.11*caustic);
        let color=sn>=0?spine:tint(milk,lip,.13+.22*t);
        const stripe=cs-.11*Math.sin(5.8*t)-.07*Math.sin(11.4*t);
        const saddle=1-smoothstep(.15,.31,Math.abs(stripe-.27));
        color=tint(color,dark,(sn>=0?.86:.22)*saddle);
        color=tint(color,side,smoothstep(.84,.97,t)*.73);
        const contour=smoothstep(.872,.989,Math.abs(cs));
        const spark=1-smoothstep(.039,.114,Math.abs(stripe-.06));
        color=tint(color,seam,Math.max(contour,.81*spark));
        const light=.1+spark*.29+contour*.145;
        return {x,y,z,color,sss:.33+.31*t,light,ao:clamp(.77+.36*t,.77,1)};
      };
      wing(b,s,near?51:16,near?26:12,nacre,shape);
      for(let i=0;i<(near?11:6);i++){
        const t=.176+.716*i/(near?11:6);
        for(const upper of [true,false]){
          const a=Math.acos(.281+.121*Math.sin(t*6.82)+.159*Math.sin(18.23*t))*(upper?1:-1);
          const q=shape(t,a),r=(.021+.015*Math.pow(Math.cos(19*t),2))*(1.34-t);
          pebble(b,s*q.x,q.y,q.z,r,.012,r*1.28,glow(star,.92),near?8:5);
          if(near && i%2===0 && upper){
            const f=shape(t+.025,a+.177);
            pebble(b,s*f.x,f.y,f.z,r*.5,.006,r*.51,glow(star,.89),6);
          }
        }
      }
      if(elder||sun){
        const count=elder?6:3;
        for(let i=0;i<count;i++){
          const t=.422+.488*i/count;
          const q=shape(t,Math.PI-.55);
          const length=(.34+.45*t)*(elder?1:.4);
          curl(b,V(s*q.x,q.y,q.z),V(s*(q.x+.204),q.y-.063,q.z-length*.66),
            V(s*(q.x+.254),q.y+.015,q.z-length),.052,.001,
            {color:side,tip:star,aspect:.3,finish:nacre,sss:.63,sides:near?9:5},near?8:4);
        }
      }
    }
    bone('t1');
    loft(b,[[0,.31,-.693,.129,.68],[0,.31,-.849,.096,.64],[0,.302,-1.072,.047],[0,.298,-1.343,.033],
      [0,.3,-1.627,.029]],{color:back,tip:side,underside:milk,finish:nacre,sides:near?12:6});
    bone('t2');
    if(sun)for(const s of sides){
      const fin:Joint[]=[[0,.298,-1.628,.02],[.154*s,.313,-1.811,.083],
        [.372*s,.362,-1.989,.119],[.518*s,.437,-2.272,.094],
        [.553*s,.387,-2.491,.043],[.497*s,.312,-2.656,.005]];
      loft(b,fin,{color:back,tip:seam,underside:side,aspect:.22,axis:V(1,0,0),
        twist:.446*s,sss:.52,finish:nacre,sides:near?11:7});
      pebble(b,.442*s,.419,-2.123,.067,.029,.114,glow(star,.719),near?10:6);
    }
    loft(b,[[0,.299,-1.57,.031],[0,.303,-1.82,.027],[0,.28,-2.092,.017],[0,.305,-2.34,.013],
      [0,.393,-2.62,.001]],{color:side,tip:star,finish:nacre,emissive:.21,sides:near?9:5});
    for(const s of sides){
      curl(b,V(0,.278,-2.061),V(.17*s,.21,-2.203),V(.107*s,.354,-2.51),.064,.002,
        {color:lip,tip:seam,aspect:.24,finish:nacre,sss:.62,sides:near?10:5});
    }
    pebble(b,0,.279,-2.131,.035,.034,.101,glow(star),near?12:6);
  };
}

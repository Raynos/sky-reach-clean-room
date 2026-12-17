import { KIND, type MeshBuilder, type Paint } from '../../util/meshBuilder';
import { Rng } from '../../util/rng';
import { type Builder, type Joint, V, TAU, sides, fur, nacre, loft, curl, lock, eye, pebble,
  wool, coat, ink, ivory, brass, glow, tint } from './form';

function spiral(b:MeshBuilder,side:number,gold:boolean,elder:boolean,near:boolean) {
  const count=near?56:24;
  const path:Joint[]=[];
  const size=elder?1.23:gold?1.12:1;
  const root=gold?0x985324:elder?0x452938:0x66443c;
  const tip=gold?0xffda78:elder?0xe79a48:0xfde2ad;
  const sweep=elder?5.88:gold?5.24:4.92;
  for(let i=0;i<=count;i++){
    const t=i/count, a=-.29+sweep*t;
    const rad=(.288-.164*t*t)*size;
    const set=Math.exp(-t*t*112);
    const z=.639-rad*Math.sin(a)-.058*t-.088*set;
    const y=1.161+rad*Math.cos(a)+.039*t-(.205+(size-1)*.22)*set;
    const x=side*(.114+.165*Math.sin(t*2.48)+.149*t-.004*set)*size;
    const radius=.109*size*Math.pow(1-t,.61)*(1+.072*Math.cos(22*t*Math.PI))+.0039;
    path.push([x,y,z,radius]);
  }
  loft(b,path,{color:root,tip,aspect:1.13,axis:V(1,0,0),sides:near?16:9,finish:nacre,
    flutes:.057,twist:.71,sss:.08});
  const band=(i:number,m:Paint,sz:number)=>{
    const a=path[i],c=path[i+1];
    b.pole(V(a[0],a[1],a[2]),V(c[0],c[1],c[2]),a[3]*sz,near?12:7,m,c[3]*sz);
  };
  if(near)for(let i=2;i<count-5;i+=3){
    const tone=tint(root,tip,i/count);
    band(i,{color:tint(tone,0xffdba4,.17),finish:nacre},1.075);
  }
  for(const i of (elder?[.11,.15,.51,.58,.78]:gold?[.19,.48,.77]:[.19])){
    const j=Math.floor(i*count);
    band(j,brass,1.21);
    if(near&&elder)band(j+1,brass,1.153);
  }
  if(elder || gold){
    const k=path[Math.floor(count*.51)];
    const x=k[0]+side*k[3]*1.28;
    b.pole(V(k[0],k[1],k[2]),V(x,k[1],k[2]),.028,7,brass);
    const opal=glow(elder?0xe84d34:0x4bcad6,.69);
    b.push().translate(x,k[1],k[2]).rotateY(side*1.32);
    b.torus(.048,.01,5,14,brass);
    b.blob(.034,.041,.022,1,opal);
    b.pop();
  }
  if(gold){
    // The old horn curls in on itself. A second, younger tine sweeps
    // outside that curl. The turquoise rings follow the head on a charge.
    const tine:Joint[]=[];
    const steps=near?22:11;
    for(let i=0;i<=steps;i++){
      const t=i/steps;
      tine.push([side*(.264+.397*Math.sin(2.02*t)),1.314+.421*t*t,
        .536-.364*t+.096*Math.sin(5.6*t),.008+.103*(1-t)**.73,1.214-.36*t]);
    }
    loft(b,tine,{color:0x9a3922,tip:0xffed97,sides:near?12:7,axis:V(0,1,0),
      finish:nacre,flutes:.121,ribs:5,twist:-1.28*side});
    for(const f of [.21,.47,.68]){
      const j=Math.floor(steps*f),a=tine[j],c=tine[j+1];
      b.pole(V(a[0],a[1],a[2]),V(c[0],c[1],c[2]),a[3]*1.32,near?10:6,
        f===.47?{color:0x178584,kind:KIND.metal}:brass,c[3]*1.35);
    }
    if(near)for(let j=0;j<3;j++){
      const c=tine[6+j*3];
      b.blob(.026,.019,.025,1,glow(0xb2fff2,.28),c[0],c[1]+.011,c[2]+c[3]*1.21);
    }
  }
}

export const cragram=(gold:boolean,elder:boolean):Builder=>(b,bone,near)=>{
  const rng=new Rng(133);
  const woolTop=gold?0xffdf89:elder?0xeab267:0xffedce;
  const woolBase=gold?0xbb5d2c:elder?0x87432f:0xb48665;
  const hide=elder?0x503035:gold?0x793329:0x924933;
  const snout=gold?0xffc37b:0xe1a172;
  const cone=wool(woolBase,woolTop),hidePaint=coat(hide,tint(hide,snout,.44));
  const N=near?18:10;
  bone('body');
  // The shoulder blades stand higher than the rump. The near coat grows
  // out of the same oval in overlapping, individually raked locks.
  loft(b,[[0,.823,-.628,.041],[0,.817,-.58,.218],[0,.806,-.4,.339],[0,.792,-.25,.384],
    [0,.806,-.02,.381],[0,.819,.18,.393],[0,.839,.35,.366],[0,.876,.481,.282],[0,.87,.566,.06]],
    {color:woolBase,tip:woolTop,underside:hide,finish:fur,sss:.42,sides:near?22:12,flutes:.031});
  for(let j=0;j<6;j++){
    const z=.398-j*.15;
    const size=.121+rng.range(-.013,.017);
    for(let i=0;i<(near?12:7);i++){
      const a=(i/(near?11:6)-.5)*4.44+(j%2===0?.102:-.043)+rng.range(-.067,.052);
      const s=Math.sin(a), c=Math.cos(a);
      const x=s*.334,y=.804+c*.349;
      const base=V(x,y,z),tip=V(x*1.16,y+.032*c-.064+rng.range(-.058,.049),z-.173-rng.range(-.038,.089));
      const mid=V(x*1.284,y+c*.145,z-.084);
      const tinting=rng.range(.15,.53);
      lock(b,base,mid,tip,size,tint(woolBase,woolTop,tinting),woolTop,V(c,-s,0),.69,near);
    }
  }
  if(near)for(const s of sides)for(let i=0;i<64;i++){
    const ang=rng.range(-.71,1.61),z=rng.range(-.415,.361);
    const x=.38*s*Math.cos(ang),y=.827+.38*Math.sin(ang);
    const u=V(x*.83,y,z+.061),m=V(x*1.22,y+Math.sin(ang)*.08,z-.04);
    const end=V(x*1.144,y-.072+rng.range(-.039,.051),z-.172);
    lock(b,u,m,end,.039,tint(woolBase,woolTop,.42),woolTop,V(-Math.sin(ang),Math.cos(ang),0),.81,false);
  }
  bone('tail');
  lock(b,V(0,.91,-.497),V(0,1.14,-.649),V(.01,1.09,-.812),.119,woolBase,woolTop,V(1,0,0),.85,near);
  for(const [i,side] of sides.entries()){
    for(const front of [false,true]){
      const label=(front?'f':'b')+(i===0?'r':'l');
      const x=.24*side,z=front?.34:-.36;
      const knee=z+(front?.042:-.069);
      bone(label);
      pebble(b,x,.615,z,.146,.246,front?.151:.174,cone,N);
      loft(b,[[x,.65,z,.128],[x,.493,z,.104],[x,.365,knee,.069],[x,.315,knee,.067]],
        {color:woolBase,tip:hide,finish:fur,sides:near?10:6});
      if(near)for(let j=0;j<3;j++){
        const a=(j-1)*1.08;
        lock(b,V(x+side*.108*Math.cos(a),.6,z+.11*Math.sin(a)),
          V(x+side*.156*Math.cos(a),.51,z+.145*Math.sin(a)),
          V(x+side*.111*Math.cos(a),.394,z-.025+.12*Math.sin(a)),.066,woolBase,woolTop,V(0,0,1));
      }
      bone(label+'Knee');
      loft(b,[[x,.378,knee,.069],[x,.309,knee,.067],[x,.226,z-.019,.049],
        [x,.149,z-.012,.056],[x,.112,z,.064]],{color:hide,tip:0x412233,sides:near?10:6,finish:20});
      pebble(b,x,.339,knee,.076,.077,.075,hidePaint,near?10:6);
      if(gold||elder)b.ring(.065,.013,4,9,brass,x,.167,z-.012);
      bone(label+'Foot');
      for(const sign of sides){
        b.push().translate(x+sign*.042,.026,z+.031).rotateY(sign*.126).scale(.69,1,1.62);
        b.cyl(.057,.064,.083,near?9:5,{color:[0x27182a,0x543c46],finish:20},0,-.022,0);
        b.cyl(.053,.057,.023,near?9:5,{color:elder?0xc77a41:0x88624e},0,.06,0);
        b.pop();
      }
    }
  }
  bone('neck');
  loft(b,[[0,.79,.24,.277],[0,.895,.411,.319],[0,1.04,.489,.254],[0,1.109,.609,.192]],
    {color:woolBase,tip:woolTop,sss:.24,sides:N,finish:fur});
  for(let j=0;j<11;j++){
    const a=(j/10-.5)*4.9;
    const x=Math.sin(a),z=Math.cos(a);
    lock(b,V(.204*x,1.024,.471+.174*z),V(.323*x,.919,.431+.301*z),
      V(.308*x,.702-.054*Math.cos(a),.413+.247*z),.092,woolBase,woolTop,V(z,0,-x),.83,near);
  }
  const straps:Paint={color:elder?0x2e6661:gold?0x982525:0x9e392a,finish:20};
  b.push().translate(0,.961,.437).rotateX(.744);
  b.ring(.289,.044,6,near?28:18,straps);
  b.ring(.319,.008,4,near?28:18,brass,0,.017,0);
  b.ring(.319,.008,4,near?28:18,brass,0,-.018,0);
  b.pop();
  bone('chime');
  const k=elder?1.27:.97;
  b.push().translate(0,.768,.721).scale(k);
  b.torus(.032,.009,5,10,brass);
  b.lathe([[.013,-.011],[.046,-.022],[.061,-.075],[.084,-.104],[.088,-.116],[.014,-.115]],near?16:9,brass);
  b.ring(.083,.007,5,12,{color:0xffcc6b,kind:7},0,-.102,0);
  b.sphere(.021,7,5,liningBell,0,-.128,0);b.pop();
  bone('head');
  // Long bridge to the split upper lip. The eyes sit ahead of the ear roots.
  loft(b,[[0,1.135,.51,.094],[0,1.173,.58,.165],[0,1.164,.671,.193,1.09],
    [0,1.16,.759,.175,1.02],[0,1.136,.859,.127,1.05],[0,1.095,.956,.125,.82],
    [0,1.078,1.023,.058,.85]],{color:hide,tip:snout,underside:tint(hide,ink,.39),sides:N,finish:24});
  for(const s of sides){
    pebble(b,s*.058,1.072,.972,.077,.07,.081,wool(snout,ivory),N);
    pebble(b,.034*s,1.105,1.053,.025,.013,.011,coat(ink),near?10:6);
    spiral(b,s,gold,elder,near);
    lock(b,V(s*.031,1.321,.694),V(s*.121,1.294,.841),V(s*.199,1.243,.761),
      .043,woolBase,woolTop,V(0,1,0),.89,near);
    if(near)for(let j=0;j<4;j++){
      lock(b,V(s*.106,1.139-j*.022,.841),V(s*.174,1.131-j*.031,.814),
        V(s*(.191+.019*j),1.105-.035*j,.744),.025,snout,woolTop,V(0,1,0));
    }
  }
  pebble(b,0,1.121,1.041,.072,.032,.024,{color:0x45212e,finish:21},N);
  curl(b,V(-.078,1.039,1.009),V(0,.994,1.044),V(.078,1.039,1.009),.008,.006,{color:ink,sides:5});
  for(let i=0;i<6;i++){
    const a=i*2.4;
    const x=Math.sin(a);
    lock(b,V(.08*x,1.274,.741),V(.066*x,1.36,.827),V(.095*x,1.263+.037*Math.cos(a),.871),
      .05,woolBase,woolTop,V(1,0,0),.75,near);
  }
  bone('beard');
  for(let i=-2;i<=2;i++){
    const u=i*.5;
    lock(b,V(u*.055,1.033,.901),V(.119*u,.917,.969),V(.089*u,.864+.066*Math.abs(u)-(elder?.11:0),.929+.024*u),
      .049,hide,elder?0xffe7c7:woolTop,V(1,0,0),.97,near);
  }
  for(const s of sides){
    bone(s>0?'earL':'earR');
    const earRoot=V(.104*s,1.208,.668);
    const tip=V(.357*s,1.226,.801);
    lock(b,earRoot,V(.249*s,1.247,.793),tip,.087,hide,woolTop,V(0,1,0),.61,near);
    lock(b,V(.175*s,1.206,.719),V(.259*s,1.238,.812),tip,.042,0x873c42,0xfc9776,V(0,1,0),.66,near);
    if(s===1||elder)b.torus(.033,.008,5,9,brass,.302*s,1.202,.814);
    bone(s>0?'eyeL':'eyeR');
    eye(b,s,s*.131,1.169,.828,s*.72,.048,elder?0x75d59d:0xf1ac41,.86,near,.69);
  }
};
const liningBell:Paint={color:0x62291e,kind:KIND.metal};

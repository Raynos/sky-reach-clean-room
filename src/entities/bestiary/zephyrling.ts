/** Small spirits that inflate before they whistle. The living windglass
 * sits in a ruff of cloud. Meg has two reed pipes, one per returning puff. */
import type { Paint } from '../../util/meshBuilder';
import { type Builder, type Joint, V, sides, TAU, brass, glint, glow, loft, curl, lock,
  eye, pebble, feather, nacre, tint, ivory } from './form';

export const zephyrling=(gold:boolean,meg:boolean):Builder=>(b,bone,near)=>{
  const dark=meg?0x452258:gold?0x61331f:0x1b3a65;
  const rim=meg?0xff9087:gold?0xffde7e:0x56e7ec;
  const belly=meg?0xde6486:gold?0xf09737:0x2794ce;
  const velvet=meg?0xeab1bc:gold?0xffdaaf:0x98a3d6;
  const cloud:Paint={color:[velvet,0xfff9e9],sss:.44,ao:[.72,1],finish:24};
  const pearl:Paint={color:[belly,rim],finish:nacre,sss:.28,emissive:.21};
  const light=glow(rim,.85);
  const N=near?20:11;
  bone('core');
  loft(b,[[0,.247,-.022,.036],[0,.306,-.028,.155],[0,.363,-.026,.247],
    [0,.504,-.014,.304],[0,.628,0,.288],[0,.731,-.017,.232],
    [0,.81,-.07,.149],[0,.847,-.107,.076],[0,.89,-.155,.008]],
    {color:dark,tip:rim,aspect:.96,finish:nacre,sides:N,emissive:.146,sss:.32,twist:.38});
  // A single broad, dark face keeps its value at midday, even inside the bloom.
  pebble(b,0,.583,.201,.253,.175,.115,{color:[dark,0x202449],finish:22},N);
  for(const s of sides){
    const arc:Joint[]=[];
    for(let j=0;j<=10;j++){
      const a=j/10*2.97-.04;
      arc.push([s*(.075+.177*Math.sin(a)),.575+.144*Math.cos(a),
        .27-.065*Math.sin(a),.008+.011*Math.sin(j/10*Math.PI)]);
    }
    loft(b,arc,{color:rim,tip:ivory,kind:4,emissive:.45,sides:near?8:5});
    for(let j=0;j<3;j++){
      b.blob(.011,.007,.007,0,glow(0xff9b81,.71),s*(.132+j*.023),.531+j*.011,.305-j*.008);
    }
    // Long, slender eyebrows. They draw down when the whole core swells.
    curl(b,V(s*.045,.687,.28),V(s*.119,.736,.292),V(s*.226,.695,.202),.014,.003,
      {color:0xfff8d3,tip:rim,kind:4,emissive:.51,sides:6},near?8:5);
  }
  const knot:Joint[]=[];
  for(let j=0;j<=28;j++){
    const t=j/28,a=t*1.22*TAU-.41;
    const r=.156*(1-t*.88);
    knot.push([.011+Math.sin(a)*r,.938-Math.cos(a)*r,-.094-.11*t,.062*(1-t*.97)]);
  }
  loft(b,knot,{color:velvet,tip:rim,sides:near?9:6,finish:feather,sss:.45,emissive:.17});
  if(meg){
    // A tall fan, like the split crown of a bellflower.
    for(let i=-2;i<=2;i++){
      const h=1.181-Math.abs(i)*.054;
      curl(b,V(i*.044,.731,-.123),V(i*.139,.96,-.067),V(i*.148,h,-.096),
        .061,.004,{color:belly,tip:ivory,aspect:.42,finish:feather,sss:.35,sides:8},near?8:5);
      b.blob(.029,.045,.029,1,brass,i*.148,h-.018,-.096);
    }
    b.ring(.203,.019,6,near?24:12,brass,0,.76,-.027);
  }
  for(let j=0;j<9;j++){
    const a=TAU*j/9;
    const y=.366+.029*Math.sin(a*3.45);
    const x=.26*Math.sin(a),z=.223*Math.cos(a)-.021;
    const s=.131+.028*Math.cos(a*2);
    pebble(b,x,y,z,s,s*.72,s*.95,cloud,near?12:7);
    if(near||j%2===0){
      curl(b,V(x,y+.024,z),V(1.52*x,y+.117,1.51*z),V(1.65*x-.07,y+.154,1.62*z),
        s*.64,.004,{color:velvet,tip:0xffffff,finish:24,sss:.46,sides:near?7:4},5);
    }
  }
  bone('mouth');
  b.push().translate(0,.539,.32).scale(1,.87,1);
  b.torus(.036,.015,7,near?18:9,meg?brass:light);
  pebble(b,0,0,.002,.031,.029,.006,{color:0x151128,finish:19},8);
  b.pop();
  for(const s of sides){
    bone(s>0?'eyeL':'eyeR');
    eye(b,s,.101*s,.609,.307,.16*s,.052,rim,1.29,near,.62);
    b.blob(.011,.016,.009,1,glow(rim,.66),.101*s,.59,.344);
    bone(s>0?'finL':'finR');
    if(meg){
      const x=s*.317;
      b.push().translate(x,.54,.152).rotateY(.35*s).rotateX(Math.PI/2);
      b.lathe([[.056,-.15],[.044,-.054],[.059,.072],[.093,.121],[.092,.134],
        [.081,.134],[.029,.076],[.018,.002]],near?16:9,brass);
      b.ring(.082,.011,5,14,light,0,.136,0);
      b.cyl(.029,.036,.012,8,{color:dark},0,.057,0);
      b.pop();
    }
    for(let j=0;j<3;j++){
      const toward=V(s*(.484-j*.056),.837-j*.089,-.179-.061*j);
      lock(b,V(s*.19,.626,.019-j*.057),V(s*.393,.678-j*.035,-.014),toward,.066,
        belly,0xfffdea,V(0,1,0),.61,near);
      if(near)curl(b,V(s*.211,.643,.05-j*.051),V(s*.422,.716-j*.061,-.031),toward,
        .011,.003,{color:rim,tip:ivory,kind:4,emissive:.84,sides:4});
    }
    if(gold){
      b.torus(.061,.012,5,12,brass,s*.389,.603,-.048);
      b.blob(.039,.057,.034,1,pearl,s*.389,.519,-.046);
      // Gleamlings unfold paired kite fins. Keep the air between the
      // forked tips so they read even against a pale afternoon sky.
      for(let j=0;j<2;j++){
        const start=V(s*.242,.626,.032-j*.041);
        const hinge=V(s*(.683+.113*j),.644+.189*j,-.082);
        const tip=V(s*(.816-.187*j),.566+.571*j,-.39+.226*j);
        curl(b,start,hinge,tip,.114,.005,{color:0xda6730,tip:0xffeb93,
          underside:0x9b3838,axis:V(0,1,0),aspect:.329,twist:.915*s,sides:near?10:6,
          finish:feather,sss:.59},near?13:7);
        curl(b,start,hinge.clone().add(V(0,.057,.136)),tip,.024,.006,
          {color:rim,tip:ivory,emissive:.426,sides:5},near?9:5);
      }
      curl(b,V(s*.26,.529,.018),V(s*.61,.243,.072),V(s*.653,.32,-.176),.018,.01,
        {color:0xa9522b,tip:ivory,sides:5,finish:nacre});
      b.blob(.051,.053,.048,near?1:0,glow(0x7cfff8,.58),s*.653,.32,-.176);
    }
  }
  // Three orbital planes, each with one bright seed and a tapered contrail.
  for(let j=0;j<3;j++){
    bone('r'+(j+1));
    const r=.482+j*.061;
    const y=.184+j*.058;
    const a=j*2.399;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const size=j===0?.041:.032;
    const wisp=glow(tint(rim,0xffffff,.53),1.41);
    b.blob(size,size*1.14,size,1,wisp,x,y,z);
    const arc:Joint[]=[];
    for(let i=0;i<=12;i++){
      const u=i/12,v=a+u*(j===1?-1:1)*1.86;
      const d=r-.087*u;
      arc.push([d*Math.cos(v),y+.047*Math.sin(5*u),d*Math.sin(v),.013*(1-u*.972)]);
    }
    loft(b,arc,{color:ivory,tip:rim,sides:near?5:3,kind:4,emissive:.82,aspect:.52});
    if(near){
      b.blob(.028,.024,.03,0,glint,arc[3][0],arc[3][1],arc[3][2]);
      b.blob(.015,.014,.017,0,light,arc[6][0],arc[6][1],arc[6][2]);
    }
  }
  bone('tail');
  loft(b,[[0,.335,-.094,.161],[0,.271,-.156,.136],[.033,.177,-.188,.098],
    [.098,.123,-.253,.069],[.147,.121,-.302,.051],[.179,.171,-.375,.012]],
    {color:velvet,tip:rim,sss:.51,sides:N,finish:nacre,emissive:.16,flutes:.11,twist:1.54});
  b.blob(.041,.043,.04,1,glow(rim,1.27),.177,.169,-.371);
};

/** The gardeners call them angry turnips. When one buries itself the leaves
 * stay out. The flower and its pollen are a clue to the rarer harvest. */
import { TAU, V, curl, eye, glow, ink, ivory, loft, nacre, pebble, sides, tint, type Builder, type Joint } from './form';
import { plume } from './plume';

export function rootling(bloom:boolean):Builder{
  const peel=bloom?0xac2850:0xa55225, shoulder=bloom?0xf16d8b:0xf1a848;
  const tip=bloom?0xffdbbc:0xffe2a7, seed=bloom?0x75314c:0x5b2b29;
  const bark=bloom?0x602133:0x512729,hand=bloom?0xd16c4a:0xaa672e;
  const leaf=bloom?0x136645:0x316327,bright=bloom?0x68ca7c:0x8ed945;
  const light=bloom?0xffebb1:0xffdb65;
  const up=V(0,1,0);
  return (b,bone,near)=>{
    const k=near?14:8;
    bone('body');
    loft(b,[[0,.125,-.03,.025],[0,.208,-.025,.175],[0,.277,-.012,.27],[0,.372,.003,.324,.998],
      [0,.478,.006,.347],[0,.547,.008,.329],[0,.639,.018,.283,.98],[0,.708,.021,.207],
      [0,.741,.024,.111],[0,.756,.018,.06]],{color:tip,tip:shoulder,sides:near?33:14,
        finish:17,flutes:.027,ribs:8,twist:.19,sss:.46});
    // Russet skin pulls away in little burrs. Their tips point back down
    // the furrows. Scratch rings meet up around the back of the bulb.
    for(let i=0;i<(near?11:7);i++){
      const a=(i+.5)*TAU/(near?11:7),s=Math.sin(a),c=Math.cos(a);
      const x=.182*s,z=.182*c;
      curl(b,V(x,.251,z),V(.193*s,.14,.192*c),
        V(.24*s,.113+.047*Math.sin(17*a),.221*c),.024,.0012,
        {color:hand,tip:tip,axis:V(c,0,-s),aspect:.54,sides:near?7:4},near?5:3);
      if(!near||c>.58)continue;
      const scallop:Joint[]=[];
      for(let j=0;j<=6;j++){
        const t=j/6,ang=a+t*.3,rad=.34+.009*Math.cos(ang*8+1.54);
        scallop.push([Math.sin(ang)*rad,.435+.076*Math.cos(a*4)+.025*Math.sin(t*4.91),
          .008+Math.cos(ang)*rad,.001+.006*Math.sin(t*3.13)]);
      }
      loft(b,scallop,{color:peel,tip:shoulder,sides:6,axis:up,finish:17});
    }
    for(const s of sides){
      eye(b,s,s*.136,.525,.306,.387*s,.064,bloom?0x64d4c7:0xfcb33a,1.154,near,.567);
      // A gnarled brow, pale under-eye lining and flecks of dirt.
      curl(b,V(.04*s,.58,.329),V(.128*s,.61,.342),V(.225*s,.651,.187),
        .021,.003,{color:bark,tip:peel,finish:17,axis:up,sides:near?10:6},near?8:5);
      curl(b,V(.056*s,.495,.341),V(.139*s,.407,.33),V(.204*s,.477,.284),
        .011,.003,{color:peel,tip:tip,finish:17,axis:up,sides:near?9:5});
      pebble(b,s*.205,.431,.279,.05,.023,.027,{color:bloom?0xee6058:0xd97b37,finish:17},near?13:7);
      if(near)for(let i=0;i<9;i++){
        const angle=.659+.144*Math.sin(i*10.471)+(i%2)*.213;
        const y=.407+.055*Math.sin(7.177*i);
        const r=.344-.103*Math.max(0,.456-y);
        const size=.004+.009*Math.pow(Math.sin(i*17),2);
        b.sphere(size,7,5,{color:i%3?peel:tip,finish:17},s*Math.sin(angle)*r,y,Math.cos(angle)*r+.009);
      }
      // Two layers of leaf scales hug the shoulders, behind the face.
      for(let j=0;j<(near?4:2);j++){
        const y=.625-.049*j, z=-.015-.049*j;
        plume(b,V(.212*s,y,z),V(.374*s,y+.034,z-.047),
          V(.351*s,y-.197,z-.059),.072,leaf,bright,tip,V(s,.3,.1),near);
      }
    }
    pebble(b,0,.387,.326,.081,.043,.032,{color:[0xa74b3b,ink],finish:20},k);
    curl(b,V(-.091,.344,.317),V(0,.496,.4),V(.091,.344,.317),
      .015,.01,{color:seed,tip:bark,finish:17,sides:near?9:6},near?10:6);
    for(const s of sides){
      loft(b,[[.041*s,.41,.352,.016],[.041*s,.399,.354,.015],[.036*s,.382,.354,.003]],
        {color:ivory,tip:0xffe7a1,finish:nacre,sides:near?9:5});
    }
    if(bloom){
      // A trailing collar below the leaves. The petals stay on the
      // bulb as it burrows and part around the elbows and lip.
      for(let i=0;i<9;i++){
        const a=.99+i*(TAU-1.98)/8,x=Math.sin(a),z=Math.cos(a);
        const y=.459-.168*(1-z)*.5+.03*(i%2);
        loft(b,[[.169*x,.666,.169*z,.032],[.283*x,.659,.285*z,.084],
          [.362*x,.589,.364*z,.113],[.401*x,y+.046,.411*z,.075],
          [.446*x,y,.477*z,.004]],{color:0x9e1c4d,tip:i%2?0xffaa94:0xffdfb5,
          axis:V(z,0,-x),aspect:.198,sides:near?10:6,twist:.195,sss:.84,finish:25});
      }
    }
    bone('lip');
    curl(b,V(-.074,.354,.319),V(0,.387,.379),V(.074,.354,.319),.009,.009,
      {color:peel,tip:tip,sides:near?8:5,finish:17});
    bone('leaf');
    // Tiny rough calyx around the sprouting leaves.
    loft(b,[[0,.686,.018,.098],[0,.752,.014,.118],[0,.784,.007,.062],[0,.811,0,.041]],
      {color:peel,tip:leaf,sides:near?17:9,ribs:6,flutes:.126});
    const leaves=near?8:5;
    for(let i=0;i<leaves;i++){
      const a=i/leaves*TAU+.33;
      const x=Math.sin(a),z=Math.cos(a);
      const r=.361+.091*Math.cos(a*3.41);
      const end=.776+.184*Math.sin(3.597*i)-.071*z;
      const summit=1.052+.143*Math.sin(i*2.99);
      const axis=V(z,0,-x);
      const path:Joint[]=[];
      for(let j=0;j<=8;j++){
        const t=j/8,m=1-t;
        const h=m*m*.746+2*t*m*summit+end*t*t;
        const d=.036+r*t;
        path.push([x*d+z*t*t*.047,h,z*d-x*t*t*.047,.001+.105*Math.pow(Math.sin(t*3.14159),.76),.128]);
      }
      loft(b,path,{color:leaf,tip:i%2===0?bright:tint(bright,light,.32),sides:near?8:5,axis,twist:.37,
        flutes:.081,ribs:4,finish:25,sss:.83});
      if(near){
        const veins=path.map(([x,y,z],index):Joint=>[x,y+.013,z,.008*(1-index*.105),1]);
        loft(b,veins,{color:bright,tip:light,axis,sides:5,sss:.82,finish:nacre});
      }
    }
    if(!bloom){
      curl(b,V(0,.756,.02),V(-.096,1.179,-.064),V(.194,1.051,.03),
        .049,.001,{color:leaf,tip:bright,finish:25,sss:.74,axis:V(0,0,1),aspect:.42,sides:near?10:6},9);
    }else{
      loft(b,[[0,.771,0,.045],[.025,.912,0,.026],[.012,.976,.081,.034]],
        {color:leaf,tip:bright,sss:.42,sides:near?9:5});
      const petals=near?15:8;
      for(let i=0;i<petals;i++){
        const a=i/petals*TAU,x=Math.sin(a),z=Math.cos(a),r=(i%2?.197:.251);
        const y=.973;
        loft(b,[[.012,y,.064,.025],[.089*x,y-.021,.072+.06*z,.058],
          [.153*x,y+.049-.04*z,.074+.127*z,.077],
          [r*x,y+.105-.061*z,.091+r*.79*z,.046],
          [r*x*1.035,y+.159-.066*z,.083+r*.846*z,.001]],
          {color:0xb72963,tip:i%2?0xffb795:0xffdead,axis:V(z,0,-x),sides:near?9:6,
            finish:25,aspect:.261,sss:.84,twist:.3});
      }
      pebble(b,.008,1.036,.085,.107,.082,.109,{color:[0xd65317,0xffc736],finish:17,emissive:.233},k);
      for(let i=0;i<(near?9:4);i++){
        const a=i*2.4, r=.09*Math.sqrt(i/9);
        b.sphere(.016,6,5,glow(light,.63),Math.sin(a)*r,1.118-r*.253,.082+Math.cos(a)*r);
      }
    }
    for(const s of sides){
      const left=s>0;
      bone(left?'al':'ar');
      loft(b,[[.263*s,.472,0,.061],[.343*s,.456,.019,.067],[.419*s,.387,.06,.05],
        [.46*s,.316,.049,.035]],{color:hand,tip:bark,sides:k,flutes:.069,finish:17,axis:up});
      bone(left?'handL':'handR');
      loft(b,[[.439*s,.353,.055,.036],[.473*s,.296,.059,.06],[.51*s,.234,.105,.059],
        [.526*s,.19,.135,.032]],{color:bark,tip:hand,sides:k,finish:17,ribs:4,flutes:.09,twist:1.052});
      for(let i=-1;i<=1;i++){
        const x=.51+i*.041;
        curl(b,V(x*s,.228,.107),V((x+.024)*s,.129,.159),V((x-.007)*s,.158,.217-i*i*.039),
          .025,.001,{color:hand,tip:tip,sides:near?8:5,finish:17});
      }
      curl(b,V(.47*s,.254,.135),V(.415*s,.195,.182),V(.472*s,.206,.185),
        .021,.002,{color:hand,tip:tip,sides:near?8:5,finish:17});
      bone(left?'ll':'lr');
      loft(b,[[.139*s,.241,-.017,.08],[.155*s,.182,.012,.067],[.161*s,.083,.038,.047],
        [.166*s,.041,.082,.061]],{color:hand,tip:bark,sides:k,finish:17,ribs:5,flutes:.135});
      pebble(b,.172*s,.05,.067,.084,.052,.092,{color:[bark,hand],finish:17},k);
      for(let i=-1;i<=1;i++){
        const x=(.17+.046*i)*s;
        curl(b,V(x,.051,.099),V(x,.027,.144),V(x,.027,.217-.034*Math.abs(i)),.035,.011,
          {color:bark,tip:tip,sides:near?8:5,finish:17,aspect:.78},4);
      }
    }
  };
}

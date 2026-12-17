/** The Belfry swarm. The fan has a pointed wrist, hooked thumb, three
 * tensioned scallops and a spotted false eye on each side. */
import { smoothstep } from '../../util/noise';
import { curl, eye, feather, fur, glint, glow, ink, ivory, lock, loft, nacre, pebble, sides, tint, V, wool, type Builder } from './form';
import { wing } from './wing';

export function gloomwing(ember:boolean,mother:boolean):Builder{
  const dark=mother?0x241134:ember?0x4c162c:0x261734;
  const tuft=mother?0x47325a:ember?0xac3420:0x54367a;
  const tips=mother?0xc4a2eb:ember?0xff9438:0x9983d3;
  const collar=mother?0xffd69c:ember?0xffdf93:0xe0baf4;
  const light=mother?0xffdb74:ember?0xffefa1:0xffae44;
  const web=mother?0x3c2475:ember?0xc92d24:0x8e497c;
  const edge=mother?0x9174d3:ember?0xffad23:0xe68099;
  const frost=mother?0xfdedc9:ember?0xffdb72:0xf598aa;
  return (b,bone,near)=>{
    const detail=near?15:8;
    bone('body');
    loft(b,[[0,.107,-.08,.042],[0,.17,-.053,.09],[0,.25,-.026,.137],
      [0,.312,0,.142],[0,.381,.021,.107],[0,.404,.021,.067]],
      {color:dark,tip:tuft,finish:fur,sides:detail,flutes:.061,ribs:7});
    for(let i=0;i<(near?22:9);i++){
      const a=i/(near?22:9)*Math.PI*2;
      const r=Math.sin(a),s=Math.cos(a);
      const down=.281-.054*Math.max(0,s)-.039*Math.sin(i*2.247);
      const reach=.173+.024*Math.sin(a*4.2+.631);
      const twist=.026*Math.cos(i*1.345);
      lock(b,V(.088*r,.348,.094*s+.02),V(.172*r,.337,.157*s+.03),
        V(reach*r+twist*s,down,.159*s+.023-twist*r),near?.047:.066,tuft,collar,V(s,0,-r),.61,near);
      if(near)lock(b,V(.088*r,.341,.089*s+.018),V(.154*r,.359,.156*s+.021),
        V((reach+.034)*r-.023*s,down+.052,.191*s+.022+.025*r),.029,
        tuft,i%3===1?tips:collar,V(s,0,-r),.76,true);
    }
    if(mother){
      // A strip of luminous scales on the breast marks the matriarch.
      for(let i=0;i<3;i++){
        pebble(b,0,.28-.042*i,.171-.025*i,.013,.029,.013,glow(light),7);
      }
    }
    bone('feet');
    for(const s of sides){
      curl(b,V(.043*s,.17,-.055),V(.107*s,.092,-.09),V(.078*s,.082,-.147),.036,.018,
        {color:tuft,tip:dark,finish:fur});
      for(let i=-1;i<=1;i++){
        const x=(.079+i*.014)*s;
        curl(b,V(x,.09,-.139),V(x,.044,-.136),V(x,.052,-.181),
          .011,.001,{color:dark,tip:tips,sides:5},3);
      }
      if(mother||ember){
        lock(b,V(.04*s,.18,-.083),V(.086*s,.061,-.21),V(.131*s,mother?-.054:.015,-(mother?.42:.251)),
          .047,web,edge,V(1,0,0),.34,near);
      }
    }
    bone('head');
    pebble(b,0,.439,.061,.151,.137,.153,wool(dark,tuft),detail+2);
    for(const s of sides){
      for(let i=0;i<(near?5:2);i++){
        const y=.482-i*(near?.023:.059);
        lock(b,V(.094*s,y,.096),V(.141*s,y-.015,.114),
          V(s*((mother?.247:.196)-i*.009),y-(mother?.032:.059),.078),.033,tuft,i>1?collar:tips,V(0,1,0),.57,near);
      }
      eye(b,s,.074*s,.451,.185,s*.386,.046,light,1.047,near,mother?.242:.417);
      curl(b,V(.026*s,.495,.204),V(.09*s,.535,.193),V(.127*s,.519,.129),
        .014,.006,{color:dark,tip:tips,sides:near?8:5},near?6:3);
      if(near){
        pebble(b,.052*s,.519,.178,.008,.007,.006,glow(light,.71),7);
        pebble(b,.067*s,.521,.168,.005,.005,.005,glow(light,.71),6);
      }
      pebble(b,.022*s,.404,.208,.031,.024,.027,wool(tips,collar),near?12:7);
      // Small paired canines hang down over the moving jaw.
      curl(b,V(s*.033,.398,.223),V(s*.035,.38,.231),V(s*.029,mother?.358:.366,.221),
        .009,.0006,{color:ivory,tip:0xfac29b,sides:near?8:5},4);
    }
    pebble(b,0,.414,.234,.025,.015,.012,{color:[0x44213b,0x7b4250],finish:22},detail);
    if(near)b.sphere(.003,5,4,glint,.006,.418,.245);
    pebble(b,0,.378,.199,.043,.028,.016,{color:ink},detail);
    for(let j=-1;j<=1;j++){
      const x=j*.035;
      lock(b,V(x,.542,.108),V(x*1.5,.586,.081),
        V(x*1.71,.581+(mother?.079:.029)-.021*Math.abs(j),.027),
        .029,tuft,mother?light:tips,V(1,0,0),.57,near);
    }
    bone('jaw');
    pebble(b,0,.376,.189,.051,.017,.037,wool(tuft,dark),detail);
    pebble(b,0,.386,.208,.046,.007,.025,{color:0x4f172b},detail);
    pebble(b,0,.389,.217,.024,.005,.012,{color:0xfb778a},near?10:6);
    for(const s of sides){
      bone(s>0?'earL':'earR');
      const apex=mother?.818:ember?.726:.694;
      const ear=(x:number,y:number,z:number,r:number,q:number)=>[
        x*s,y,z,r,q] as [number,number,number,number,number];
      loft(b,[ear(.1,.48,.05,.057,.58),ear(.13,.535,.04,.079,.58),
        ear(.169,.592,.021,.069,.49),ear(.179,apex-.056,-.007,.044,.36),
        ear(.184,apex-.017,-.033,.022,.39),ear(.211,apex,-.079,.001,.36)],
        {color:dark,tip:tips,finish:fur,sides:near?13:7});
      loft(b,[ear(.117,.518,.083,.025,.55),ear(.139,.552,.081,.049,.36),
        ear(.16,.603,.049,.045,.34),ear(.179,apex-.059,.011,.023,.41),
        ear(.188,apex-.019,-.023,.001,.37)],
        {color:web,tip:frost,finish:nacre,sss:.62,sides:near?12:6});
      if(mother){
        curl(b,V(.198*s,.61,.027),V(.304*s,.723,.068),V(.236*s,.821,-.022),.018,.001,
          {color:edge,tip:light,finish:nacre,emissive:.243});
        pebble(b,.224*s,.648,.045,.014,.032,.015,glow(light,.98),8);
      }
      bone(s>0?'l1':'r1');
      const span=mother?.917:.813;
      const section=(t:number,a:number)=>{
        const cs=Math.cos(a),sn=Math.sin(a),tip=Math.pow(1-.986*t,.384);
        const tension=Math.abs(Math.sin(3*Math.PI*t));
        const wrist=.134*Math.sin(Math.PI*t);
        const front=.056+wrist-.313*t*t;
        const back=front-tip*(.439+.055*Math.sin(5*t)-.132*Math.pow(tension,.64));
        const x=.079+t*span;
        const z=back+(front-back)*(.5+.5*cs);
        const y=.332+.082*t+.089*Math.sin(t*3.16)+.024*cs-.028*tension*(1-cs)-.061*t*t+
          sn*(.006+.018*Math.max(0,cs)+.008*(1-t));
        const wave=cs+.227*Math.sin(3.16*t);
        const border=smoothstep(.81,.971,Math.abs(cs)),rib=1-smoothstep(.013,.299,tension);
        let color=tint(web,edge,.264+.573*tension-.224*cs);
        const blaze=1-smoothstep(0,.167,Math.abs(wave+.43));
        let lunar=0;
        if(mother){
          const r=Math.hypot((t-.469)*1.45,(cs-.02)*.263);
          lunar=1-smoothstep(.017,.041,Math.abs(r-.124));
          color=tint(color,dark,1-smoothstep(.112,.158,r));
          color=tint(color,frost,lunar);
        }
        color=tint(color,frost,blaze*.56);
        color=tint(color,dark,Math.max(border,.63*rib));
        return {x,y,z,color,sss:.86,light:.111*tension+.07*blaze+.47*lunar,ao:.876+.124*t};
      };
      wing(b,s,near?60:18,near?24:10,feather,section);
      if(ember){
        // Two slender hindwings like a comet moth. The tips curve down
        // below the membrane on a downstroke, clear of the false ears.
        for(let j=0;j<2;j++){
          const t=j?.642:.329,q=section(t,Math.PI),reach=j?.52:.842;
          wing(b,s,near?28:12,near?18:8,feather,(u,a)=>{
            const v=Math.cos(a),sail=Math.sin(Math.PI*u);
            const width=(.044+.073*sail+.021*Math.cos(3.35*Math.PI*u))*(1-u**4)+.003;
            const x=q.x+.082*sail-.037*u*u+width*v;
            const y=q.y-.317*sail-.124*u*u+.52*width*v+.014*Math.sin(a);
            const z=q.z+.073-reach*u+.04*v*sail;
            const r=Math.hypot((u-.497)*3.56,v);
            const rim=1-smoothstep(.08,.244,Math.abs(r-.531));
            const border=smoothstep(.62,.956,Math.abs(v));
            const base=tint(tint(dark,edge,.08+.525*sail),dark,Math.max(border,1-smoothstep(.328,.51,r)));
            return {x,y,z,color:tint(base,frost,rim),light:.58*rim,sss:.66};
          });
        }
        // The three unlit ribs of the wing are echoed by one hooked spur.
        const q=section(.573,0);
        curl(b,V(q.x*s,q.y,q.z-.039),V(.727*s,.529,.237),V(.776*s,.361,.312),
          .053,.004,{color:dark,tip:light,finish:nacre,sides:near?9:6});
      }
      // Knuckles project through the top of the membrane. Fingers follow
      // its front edge and separate where each concave trailing edge ends.
      for(const t of [1/3,2/3,1]){
        const q=section(t,0),p=section(t,Math.PI);
        const r=t>.9?.019:.013;
        curl(b,V(q.x*s,q.y,q.z),V(q.x*s,p.y+.02,(q.z+p.z)*.5),V(s*p.x,p.y,p.z-.027),
          r,.003,{color:dark,tip:edge,sides:near?8:5,finish:nacre});
      }
      const tip=section(1,0),start=section(0,0),wrist=section(.52,0);
      curl(b,V(start.x*s,start.y,start.z),V(.24*s,.514,.21),V(wrist.x*s,wrist.y,wrist.z),
        .041,.023,{color:tuft,tip:dark,sides:near?10:6,finish:fur});
      curl(b,V(wrist.x*s,wrist.y,wrist.z),V(.7*s,.501,.011),V(tip.x*s,tip.y,tip.z),
        .026,.009,{color:dark,tip:edge,sides:near?9:6,finish:nacre});
      curl(b,V(wrist.x*s,wrist.y,wrist.z),V((wrist.x+.012)*s,wrist.y+.095,wrist.z+.081),
        V((wrist.x-.034)*s,wrist.y+.123,wrist.z+.03),.017,.001,
        {color:dark,tip:frost,finish:nacre,sides:near?8:5});
      // Dots occupy the downstroke-facing skin, with brighter guiding eyes
      // along the upstroke on the matriarch.
      for(const a of (mother?[1.51,-1.51]:[-1.51])){
        for(let i=0;i<(near?8:3);i++){
          const t=.251+i*(near?.087:.241),q=section(t,a+.27*Math.cos(12*t));
          const size=(mother?.023:.013)*(.71+.42*Math.sin(t*16)**2);
          pebble(b,q.x*s,q.y,q.z,size,.008,size*1.5,glow(i%2?frost:light,.85),near?7:5);
        }
      }
      if(mother){
        for(let i=0;i<3;i++){
          const q=section((i+1)/3,Math.PI);
          const length=(i===2?.432:.197+.082*i);
          curl(b,V(q.x*s,q.y,q.z+.047),V(s*(q.x+.08),q.y+.024,q.z-length*.75),
            V(s*(q.x+.11),q.y+.147,q.z-length),.031,.001,
            {color:web,tip:light,axis:V(1,0,0),aspect:.37,sss:.67,finish:nacre});
        }
      }
    }
  };
}

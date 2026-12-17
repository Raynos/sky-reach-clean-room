/** Stormcrows wear the colours of a storm front — deep ink on the outside,
 * a white throat, a ragged streak of light under the primaries. */
import { KIND } from '../../util/meshBuilder';
import { brass, curl, eye, feather, glow, ink, ivory, lock, loft, nacre, pebble, sides, tint, V, type Builder } from './form';
import { plume } from './plume';
import { wing } from './wing';

export function stormcrow(thunder:boolean,id:string):Builder{
  const lord=id==='elite_skyrender',gale=id==='elite_gale',crest=gale||lord;
  const base=gale?0x073d52:lord?0x1b0e39:thunder?0x2e1b48:0x0e1438;
  const back=gale?0x175976:lord?0x49408b:thunder?0x633b88:0x284573;
  const edge=gale?0x39b6b6:lord?0x6c73ed:thunder?0xad78df:0x527aba;
  const flash=gale?0xffd966:lord?0x85f6ff:thunder?0xffcc58:0xadf5fc;
  const fire=gale?0xffbc29:lord?0xce77fe:thunder?0xff7a1d:0x94dffa;
  const mantle=gale?0xd0f1dc:lord?0xe7d1ff:thunder?0xffca72:0xa3d2e8;
  const beak=gale?0xea841d:lord?0x4c2f68:0xbf6427;
  const point=gale?0xffe098:lord?0xedbf68:0xffca58;
  const up=V(0,1,0),side=V(1,0,0),front=V(0,0,1);
  return (b,bone,near)=>{
    const k=near?15:8;
    bone('body');
    loft(b,[[0,.416,-.674,.042],[0,.41,-.458,.141],[0,.397,-.186,.221,.84],
      [0,.389,.048,.277,.842],[0,.408,.248,.252,.86],[0,.484,.382,.178],[0,.509,.478,.065]],
      {color:base,tip:back,underside:edge,sides:k+2,finish:feather,sss:.283});
    // Frontal mantle frames a V over the keel and runs back under the wing.
    for(const s of sides){
      const n=near?7:4;
      for(let i=0;i<n;i++){
        const f=i/(n-1),x=(.059+f*.164)*s;
        plume(b,V(x,.512,.36-.125*f),V(x*1.33,.273-.152*f,.594-.219*f),V(x*.773,.107+.052*f,.191-.385*f),
          near?.069:.109,back,f<.54?mantle:edge,f<.44?flash:edge,front,near,f<.39);
      }
      for(let i=0;i<(near?5:2);i++){
        const f=i/(near?4:1);
        plume(b,V(s*(.04+.089*f),.527,.134),V(s*(.14+.089*f),.71-.079*f,-.117),
          V(s*(.041+.137*f),.44+.052*f,-.572+.25*f),.064,base,back,edge,up,near);
      }
    }
    for(let i=-3;i<=3;i++){
      const x=.047*i,h=Math.abs(x);
      plume(b,V(x,.43,.401-.2*h),V(1.138*x,.331,.521-.6*h),
        V(.931*x,.183+h*.318,.343-h*.43),.044,
        back,mantle,lord?fire:flash,front,near,i%2===0);
    }
    if(gale){
      // Galecaller carries the clapper from the shrine under its throat.
      curl(b,V(-.182,.457,.351),V(0,.049,.639),V(.182,.457,.351),.017,.017,
        {color:0xb15a21,tip:0xffde72,kind:KIND.metal,sides:7},12);
      b.torus(.087,.016,7,17,brass,0,.222,.503);
      loft(b,[[0,.126,.498,.063],[0,.152,.503,.031],[0,.197,.504,.018]],
        {color:0xa85818,tip:0xffda68,sides:12,kind:KIND.metal});
      b.sphere(.027,8,6,glow(flash),0,.116,.503);
    }
    for(const s of sides){
      bone(s>0?'footL':'footR');
      pebble(b,s*.123,.271,-.085,.083,.114,.126,{color:[base,back],finish:feather},k);
      curl(b,V(.119*s,.272,-.119),V(.155*s,.188,-.228),V(.122*s,.088,-.147),.035,.018,
        {color:base,tip:beak,sides:near?9:6,finish:nacre});
      for(let i=-1;i<=1;i++){
        const x=(.127+i*.04)*s;
        const z=-.064-.021*Math.abs(i);
        curl(b,V(s*.122,.089,-.16),V(x,.047,-.102),V(x,.065,z),
          .016,.012,{color:beak,tip:point,sides:near?7:5},4);
        curl(b,V(x,.065,z),V(x,.028,z+.053),V(x,.013,z+.008),
          .013,.001,{color:base,tip:ink,sides:near?6:4},4);
      }
    }
    bone('head');
    loft(b,[[0,.55,.183,.101],[0,.597,.296,.182],[0,.619,.407,.198,1.017],
      [0,.627,.498,.177,.92],[0,.611,.583,.118,.84],[0,.593,.62,.055]],
      {color:back,tip:base,finish:feather,sides:k+2,flutes:.044,ribs:9});
    // A downturned bill made from two overlapping shells.
    loft(b,[[0,.605,.541,.116,.59],[0,.607,.622,.113,.634],[0,.594,.716,.076,.813],
      [0,.562,.772,.041,1.11],[0,.501,.784,.021,.92],[0,.465,.75,.002]],
      {color:beak,tip:point,underside:ink,sides:near?13:7,finish:nacre,ribs:3,flutes:.079,sss:.19});
    curl(b,V(0,.645,.57),V(0,.718,.728),V(0,.584,.777),.031,.003,
      {color:back,tip:point,sides:near?10:6,finish:nacre});
    for(const s of sides){
      eye(b,s,.126*s,.641,.547,.729*s,.052,flash,.84,near,.31);
      pebble(b,.069*s,.628,.683,.009,.008,.021,{color:ink},near?9:5);
      curl(b,V(.074*s,.674,.591),V(.177*s,.682,.535),V(.226*s,.768,.366),
        .034,.003,{color:back,tip:edge,aspect:.54,finish:feather,sides:near?11:6,axis:up});
      curl(b,V(.068*s,.673,.597),V(.173*s,.69,.538),V(.216*s,.746,.423),.006,.002,
        {color:flash,tip:fire,emissive:.57,sides:6});
      for(let i=0;i<(near?5:3);i++){
        const y=.642-.041*i, z=.548-.013*i;
        plume(b,V(.127*s,y,z),V((.242-.008*i)*s,y-.003,z-.175),
          V(s*(.307-i*.029),y-.091+.054*(i%2),.056+.074*i),
          .049,base,i===1?edge:back,i===1?flash:edge,V(s,0,.159),near,i===1);
      }
      if(lord){
        // Lightning splits below each long brow in two different fork lengths.
        for(const split of [false,true]){
          loft(b,[[s*.137,.719,.348,.047],[s*.201,.858,.27,.034],
            [s*.177,.862,.224,.03],[s*(split?.332:.211),split?.945:1.013,split?.131:.103,.018],
            [s*(split?.39:.257),split?.967:1.101,split?.058:-.079,.001]],
            {color:back,tip:flash,finish:nacre,emissive:split?.47:.76,aspect:.63,flutes:.116,sides:near?7:5});
        }
      }
    }
    if(thunder)for(const s of sides){
      // Two bolt-shaped brow plumes. The dark outer edge holds
      // against the high sun as the bird folds into its dive.
      loft(b,[[s*.073,.68,.486,.043],[s*.158,.789,.402,.086],[s*.237,.979,.29,.063],
        [s*.148,.952,.252,.051],[s*.22,1.173,.086,.004]],
        {color:base,tip:flash,aspect:.44,axis:V(1,0,0),sides:near?9:6,finish:feather});
      plume(b,V(s*.131,.644,.531),V(s*.342,.784,.292),V(s*.462,.842,.047),
        .075,base,fire,flash,V(0,0,1),near,true);
    }
    const steps=crest?3:2;
    for(let i=-steps;i<=steps;i++){
      const d=Math.abs(i);
      plume(b,V(.048*i,.751-.017*d,.511),
        V(.07*i,(gale?1.161:.956)-.044*d,.282),
        V(.133*i,(gale?.911:.677)-.083*d,(crest?-.231:-.066)+.04*d),
        .054,base,d%2?edge:back,d%2?fire:flash,up,near,d%2===0);
    }
    if(near)for(let i=0;i<4;i++){
      lock(b,V(.039*(i-1.5),.501,.478),V(.061*(i-1.5),.414,.521),
        V(.064*(i-1.5),.34+.034*Math.cos(i*2.1),.405),.046,base,mantle,side,.63);
    }
    bone('jaw');
    loft(b,[[0,.525,.49,.098,.62],[0,.524,.593,.104,.513],
      [0,.52,.695,.057,.39],[0,.512,.761,.008,.53]],
      {color:base,tip:beak,sides:near?11:6,finish:nacre});
    pebble(b,0,.551,.623,.079,.015,.095,{color:[ink,0xd75652]},near?10:6);
    bone('tail');
    if(thunder)for(const s of sides){
      plume(b,V(s*.07,.431,-.321),V(s*.41,.61,-1.046),
        V(s*.511,.103,-1.684),.107,edge,fire,flash,up,near,true);
      plume(b,V(s*.128,.402,-.429),V(s*.48,.505,-.831),
        V(s*.692,.324,-1.235),.086,base,back,flash,up,near,true);
    }
    for(let i=-4;i<=4;i++){
      if(!near&&Math.abs(i)%2)continue;
      const x=i/4,stretch=1.046+(crest?.25:.087),span=crest?.511:.336;
      plume(b,V(x*.094,.389,-.372),V(.31*x,.538-.052*Math.abs(x),-.639),
        V(x*span,.351+.114*x*x,-stretch+.244*x*x),near?.081:.136,
        base,edge,Math.abs(i)%2===0?flash:fire,up,near,i%2===0);
    }
    if(lord||gale)for(const s of sides){
      plume(b,V(s*.066,.437,-.414),V(s*.416,.478,-1.162),
        V(s*.587,.681,-1.613),.047,back,fire,flash,up,near,true);
    }
    for(const s of sides){
      bone(s>0?'l1':'r1');
      // An elliptical arm carries the overlapping coverts. The paired tips
      // bend against the shaft line as the wrist turns.
      wing(b,s,near?18:9,near?12:6,feather,(t,a)=>{
        const sn=Math.sin(a),cs=Math.cos(a);
        const bow=Math.sin(t*3.15);
        return {x:.128+t*1.094,y:.481+.094*bow+sn*(.088-.076*t),z:.066+.135*bow-.241*t*t+cs*(.259-.207*t),
          color:tint(base,back,.48+.421*cs),ao:.791+.181*t,sss:.21};
      });
      const n=near?13:9;
      for(let i=0;i<n;i++){
        const t=i/(n-1),fan=Math.pow(t,1.54);
        const x=.236+1.622*t+(crest?.122:0)*fan;
        const h=.457+.061*t+.187*fan+.071*Math.sin(4.1*t);
        plume(b,V(s*(.176+.913*t),.5+.061*Math.sin(3*t),.067-.128*t),
          V(s*(x-.154),.557+.082*fan,-.338+.213*fan),
          V(s*x,h,-.539-.258*t+.487*fan+.022*Math.cos(4.3*i)),
          (near?.109:.158)*(1-.223*t),base,t<.697?back:edge,flash,up,near,t>.4||i%3===0);
      }
      for(let j=0;j<(near?2:1);j++){
        const count=near?12-j:9;
        for(let i=0;i<count;i++){
          const t=i/(count-1),h=.528+.083*Math.sin(3.31*t)+.016*j;
          const x=.192+.932*t;
          plume(b,V(s*x,h,.176+.084*Math.sin(3.4*t)-.235*t*t),
            V(s*(x+.061+.173*t),h+.119,.044-.141*t*t),
            V(s*(x+.062+t*(.393-.221*j)),h-.064+.052*t+.054*j,-.399+.221*j+.079*t),
            near?.083:.128,back,j?edge:back,(i%2===0||j)?edge:mantle,up,near,j===1&&crest);
        }
      }
      const leading=crest?6:4;
      for(let i=0;i<leading;i++){
        const t=i/(leading-1);
        plume(b,V(s*(.341+.374*t),.58,.268-.107*t),
          V(s*(.759+.248*t),.691,.319-.112*t),
          V(s*(1.234+.419*t),.587+.164*t,.321-.426*t),
          .065,base,edge,crest?flash:edge,up,near,i%2===1);
      }
    }
  };
}

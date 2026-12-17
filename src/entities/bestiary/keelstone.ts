/** The shrine bells grew stone limbs. The old toll gate carries its hanging
 * chimes, the Echoing Warden has two clocks, and the first one still has a
 * whole roof-garden and a crown of windglass on its back. */
import { KIND, type MeshBuilder, type Paint } from '../../util/meshBuilder';
import { brass, curl, glow, ivory, nacre, pebble, sides, TAU, tint, V, type Builder } from './form';
import { block } from './masonry';
import { plume } from './plume';

export type StoneKind='sentinel'|'runed'|'toll'|'echo'|'warden';
const bronze:Paint={color:[0x4c2d35,0xb26b32],kind:KIND.metal};
const coal:Paint={color:[0x181929,0x402f3c],finish:27,ao:[.43,.81]};
const vine:Paint={color:[0x32604c,0x93b644],finish:25,sss:.28};
const angle=Math.PI/2;
const stone=(a:number,c:number):Paint=>({color:[a,c],finish:27,ao:[.66,.99],jitter:.036});

function drum(b:MeshBuilder,x:number,y:number,z:number,r:number,d:number,p:Paint,n:number){
  b.push().translate(x,y,z).rotateX(angle).cyl(r,r,d,n,p).pop();
}
function bell(b:MeshBuilder,x:number,y:number,z:number,scale:number,mark:Paint,detail:boolean){
  b.push().translate(x,y,z).scale(scale);
  b.torus(.048,.018,5,detail?12:7,bronze,0,.179,0);
  b.lathe([[.003,.016],[.103,-.112],[.149,-.134],[.144,-.109],[.107,-.051],[.094,.084],[.081,.122],[.038,.147],[0,.148]],
    detail?15:8,brass);
  b.ring(.118,.013,5,detail?15:8,bronze,0,-.071,0);
  b.sphere(.048,detail?8:5,5,mark,0,-.144,0);
  b.pop();
}

/** A layered clock with a diamond iris. Thickness and relief survive the
 * camera grazing the chest on the way under an arm. */
function dial(b:MeshBuilder,x:number,y:number,z:number,scale:number,light:Paint,face:Paint,near:boolean){
  const ring=near?24:12;
  b.push().translate(x,y,z).scale(scale);
  drum(b,0,0,-.049,.466,.147,coal,ring);
  b.torus(.423,.064,near?8:5,ring,face);
  b.torus(.383,.021,near?6:4,ring,brass,0,0,.061);
  drum(b,0,0,.027,.355,.064,bronze,ring);
  b.torus(.312,.012,5,ring,light,0,0,.066);
  b.torus(.231,.027,near?7:5,ring,coal,0,0,.084);
  for(let i=0;i<12;i++){
    b.push().rotateZ(i*TAU/12);
    const major=i%3===0;
    if(major||near)b.box(major?.046:.017,major?.142:.045,.041,major?brass:light,0,major?.363:.348,.084);
    b.pop();
  }
  b.pop();
}

function crown(b:MeshBuilder,x:number,y:number,z:number,length:number,width:number,color:number,seed:number){
  const glint=glow(tint(color,ivory,.24),.67);
  b.push().translate(x,y,z).rotateZ(Math.sin(seed)*.24).rotateX(-.224).scale(width,length,width);
  b.cyl(.888,.622,.769,5,{color:[0x28294e,color],finish:nacre,emissive:.236,flat:true},0,.358,0);
  b.cone(.888,.361,5,{color:[color,ivory],finish:nacre,emissive:.57,flat:true},0,.924,0);
  b.cyl(.995,.946,.105,5,brass,0,.184,0);
  b.box(.096,.354,.117,glint,0,.519,.791);
  b.pop();
}

export function keelstone(kind:StoneKind):Builder{
  const old=kind==='warden', toll=kind==='toll',echo=kind==='echo', fired=kind==='runed';
  const lit=old?0x4ef8f1:toll?0xffad35:echo?0xe390ff:fired?0xffbf55:0x69edff;
  const light=glow(lit,1.62),star=glow(tint(lit,ivory,.69),2.02);
  const face=stone(old?0x435067:toll?0x855451:echo?0x635773:fired?0x69514c:0x665e63,
    old?0xb9cdc8:toll?0xd89e62:echo?0xd6c4d1:fired?0xcd8f6a:0xd1bea1);
  const dark=stone(old?0x27374f:toll?0x412939:0x352f42,
    old?0x537a81:toll?0x8b4c39:echo?0x635486:fired?0x804442:0x625358);
  const bleached=stone(0x966f52,0xf5dfad);
  return (b,bone,near)=>{
    const seg=near?16:8;
    bone('hips');
    block(b,0,1.01,.021,1.081,.412,.827,dark,'cap');
    block(b,0,1.173,0,1.202,.173,.936,bronze);
    b.cyl(.391,.47,.273,seg,coal,0,1.349,0);
    for(let i=0;i<12;i++){
      b.push().rotateY(i*TAU/12);
      block(b,0,1.328,.416,.101,.179,.071,bronze);
      b.pop();
    }
    b.ring(.406,.027,5,seg,light,0,1.373,0);
    for(let i=-2;i<=2;i++){
      const a=i*.558;
      b.push().translate(Math.sin(a)*.506,1.09,Math.cos(a)*.458).rotateY(a).rotateX(-.13);
      block(b,0,-.152,0,.255,.371-.037*Math.abs(i),.133,i%2?dark:face,'pier');
      b.box(.121,.024,.031,brass,0,-.136,.071);
      if(!i||near)b.box(.037,.115,.028,i===0?light:bronze,0,-.219,.073);
      b.pop();
    }
    bone('chest');
    block(b,0,1.842,0,1.563,.993,1.112,dark,'pier');
    block(b,0,2.203,-.044,1.662,.315,1.253,face,'cap');
    b.cyl(.349,.449,.191,seg,bronze,0,2.362,.118);
    for(const s of sides){
      b.push().translate(s*.538,1.854,.488).rotateY(s*.497).rotateZ(-s*.154);
      block(b,0,0,0,.383,.782,.267,face,'pier');
      block(b,0,.149,.131,.248,.097,.093,bronze);
      b.box(.069,.321,.059,coal,0,-.066,.133);
      b.box(.036,.293,.054,light,0,-.051,.156);
      b.pop();
      for(let j=0;j<(near?4:2);j++){
        const y=1.44+j*(near?.18:.367);
        block(b,s*(.597+.044*j),y,-.16,.262,.132,.713,j%2?bronze:face);
      }
      // A climbing vine reaches from beneath the old lintel to the ribs.
      if(!echo&&!fired){
        curl(b,V(s*.734,2.327,.32),V(.911*s,1.893,.634),V(.633*s,1.378,.534),
          .044,.003,{color:0x304032,tip:0x739b4e,finish:27,sides:near?8:5},near?7:4);
        if(near)for(let j=0;j<6;j++){
          const t=j/6;
          const x=(.713+.084*Math.sin(4*t))*s;
          plume(b,V(x,2.316-t*.854,.427+.189*t),V(x+.079*s,2.27-t*.853,.611+.061*t),
            V(x+(j%2?-.066:.112)*s,2.16-t*.844,.641),.054,0x284536,0x5e8736,0x93bf49,V(0,0,1),true);
        }
      }
    }
    dial(b,0,1.914,.603,1,light,face,near);
    b.push().translate(0,1.841,-.642).rotateY(Math.PI);
    dial(b,0,0,0,.739,light,dark,false);
    b.pop();
    // A line of dovetailed stones closes the joints of the rear clock.
    b.push().translate(0,1.818,-.712).rotateY(Math.PI);
    if(near||old){
      b.torus(.216,.024,6,18,brass);
      b.torus(.157,.011,5,14,light,0,0,.012);
      for(let j=0;j<6;j++){
        b.push().rotateZ(Math.PI*j/3);
        block(b,0,.257,.046,.077,.14,.091,j%2?bronze:face);
        b.box(.039,.048,.036,brass,0,.257,.102);
        b.pop();
      }
    }
    b.pop();
    for(let j=-2;j<=2;j++){
      block(b,.248*j,2.137,-.559,.191,.63-(j*j)*.054,.149,j%2?dark:face);
      if(near)b.box(.053,.252,.024,bronze,j*.248,2.231,-.635);
    }
    if(fired)for(const s of sides){
      // Paired inscription stones ride with the torso. Leave a gap
      // between them for the gaze and the two moving gates below.
      b.push().translate(.543*s,2.356,-.516).rotateZ(-.221*s).rotateY(.307*s);
      block(b,0,.417,0,.388,1.176,.307,dark,'pier');
      for(const y of [.107,.879]){
        block(b,0,y,0,.461,.117,.366,bronze,'cap');
        b.box(.417,.032,.355,brass,0,y+.071,0);
      }
      block(b,0,1.015,0,.354,.162,.335,face,'cap');
      // The lintel's little diamonds are cut right through, with
      // a different number of strokes on the two uprights.
      for(const side of sides){
        b.push().translate(0,.481,side*.163).rotateY(side===1?0:Math.PI);
        b.box(.261,.634,.037,coal);
        b.box(.046,.487,.051,light);
        for(let j=0;j<(s===1?2:1);j++){
          b.push().translate(0,s===1?.119-j*.247:0,.029).rotateZ(.7854);
          b.box(.164,.164,.045,light).box(.094,.094,.046,coal,0,0,.023);
          b.pop();
        }
        if(near)for(const hand of sides)b.box(.017,.613,.036,brass,hand*.149,.014,.004);
        b.pop();
      }
      b.push().translate(0,1.13,0).rotateZ(Math.PI*.25);
      block(b,0,0,0,.199,.199,.226,bronze);
      b.box(.108,.108,.235,star).pop();
      b.pop();
    }
    if(old){
      // A crescent of glass and broken arches rises behind the shoulders.
      b.push().translate(0,2.473,-.54).rotateZ(-.29);
      b.torus(.82,.102,7,near?29:15,bronze,0,0,0,Math.PI+.58);
      b.torus(.767,.018,5,near?29:15,light,0,0,.071,Math.PI+.58);
      b.pop();
      for(let i=-3;i<=3;i++){
        const a=i*.379;
        b.push().translate(.858*Math.sin(a),2.457+.821*Math.cos(a),-.534).rotateZ(-a);
        block(b,0,.021,0,.292,.255,.348,i%2?dark:face,'pier');
        crown(b,0,.13,0,i?i%2?.279:.497:.592,.131,lit,i);
        b.pop();
      }
      for(let j=-4;j<=4;j++){
        const x=.187*j;
        curl(b,V(x,2.198,-.471),V(x*1.308,1.672,-.896),V(x*1.13,.789+.174*Math.cos(j*4.19),-.937),
          .06,.006,{color:0x3a2f31,tip:0x975c36,finish:27,sides:near?8:5});
      }
    }
    // The rotor and its opposing gates have independent joints.
    bone('core');
    for(let i=0;i<8;i++){
      b.push().translate(0,1.914,.716).rotateZ(i/8*TAU);
      b.box(.026,.065,.036,i%2?light:brass,0,.244,0);
      b.pop();
    }
    pebble(b,0,1.914,.703,.191,.191,.067,{color:[lit,ivory],finish:26,emissive:1.32},near?19:10);
    b.push().translate(0,1.914,.789).rotateZ(.7854);
    b.box(.122,.122,.037,coal);
    b.box(.054,.054,.047,star);
    b.pop();
    for(const s of sides){
      bone(s>0?'gateL':'gateR');
      b.push().translate(s*.235,1.914,.779);
      block(b,0,0,0,.158,.374,.109,dark,'cap');
      b.box(.039,.28,.027,brass,0,0,.061);
      b.box(.071,.062,.038,light,0,0,.077);
      b.pop();
    }
    bone('head');
    block(b,0,2.599,.188,.629,.498,.571,face,'pier');
    block(b,0,2.766,.149,.714,.239,.71,dark,'cap');
    block(b,0,2.677,.423,.513,.178,.17,coal,'cap');
    b.box(.426,.039,.062,light,0,2.655,.506);
    b.push().translate(0,2.66,.551).rotateZ(.7854);
    b.box(.081,.081,.063,star);b.pop();
    for(const s of sides){
      b.push().translate(.183*s,2.789,.469).rotateZ(.238*s);
      block(b,0,0,0,.373,.129,.161,toll?brass:face);
      b.box(.284,.028,.021,bronze,0,-.053,.084);b.pop();
      block(b,.235*s,2.481,.409,.163,.271,.194,dark,'pier');
      b.box(.037,.126,.036,brass,.229*s,2.481,.516);
      if(echo||fired||old)crown(b,s*.217,2.822,.016,.238,.079,lit,s);
      if(toll){
        b.torus(.098,.019,6,12,brass,s*.334,2.476,.354);
        bell(b,.334*s,2.311,.36,.569,light,near);
      }
    }
    for(let i=-1;i<=1;i++)block(b,.081*i,2.466,.465,.059,.18-.04*Math.abs(i),.081,bronze);
    block(b,0,2.892,.172,.477,.106,.43,toll?bronze:face);
    if(toll)bell(b,0,3.067,.151,.97,light,near);
    if(echo)crown(b,0,2.889,.19,.322,.117,lit,0);
    for(const s of sides){
      const left=s>0;
      bone(left?'al':'ar');
      const x=.969*s;
      b.push().translate(x,2.139,0).rotateZ(-.196*s);
      b.cyl(.256,.211,.742,seg,coal,0,-.227,0);
      block(b,0,-.344,0,.58,.521,.587,face,'pier');
      b.ring(.279,.041,5,seg,bronze,0,-.525,0);
      b.ring(.239,.017,5,seg,light,0,-.621,0);
      block(b,0,.067,0,.774,.509,.951,dark,'cap');
      block(b,0,.278,-.017,.887,.217,1.047,face);
      block(b,0,.363,-.047,.789,.103,.971,bronze);
      if(toll){
        block(b,0,.588,-.084,.513,.357,.479,dark);
        block(b,0,.766,-.084,.581,.087,.534,brass);
        bell(b,0,.532,.216,.981,light,near);
      }else if(echo){
        b.torus(.317,.052,7,seg,bronze,0,.557,0);
        b.torus(.239,.021,5,seg,light,0,.557,0);
        crown(b,0,.383,0,.299,.129,lit,0);
      }else{
        b.blob(.414,.144,.493,near?1:0,vine,0,.402,-.049);
        for(let i=0;i<(near?8:3);i++){
          const a=i*2.399963,r=.317*Math.sqrt((i+.39)/(near?8:3));
          const dx=Math.sin(a)*r,dz=Math.cos(a)*r;
          if(i%3===0&&(old||fired))crown(b,dx,.463,dz,.258+.182*Math.cos(a),.092,lit,i+1.);
          else{
            b.blob(.116,.119,.141,0,{color:[0x275539,0xa6cc55],finish:24,sss:.32},dx,.483,dz);
            if(near)b.sphere(.034,6,4,{color:i%2?0xf6bd55:ivory},dx,.598,dz+.016);
          }
        }
      }
      dial(b,0,.081,.487,.536,light,dark,false);
      drum(b,0,.081,.549,.081,.046,light,8);
      if(near){
        b.push().translate(.399*s,.019,.029).rotateY(s*angle);
        block(b,0,0,0,.382,.361,.118,bronze,'cap');
        drum(b,0,0,.087,.143,.064,coal,9);
        b.torus(.135,.018,5,11,brass,0,0,.12);
        b.push().rotateZ(.7854);
        b.box(.131,.131,.051,light,0,0,.121);
        b.box(.079,.079,.071,bronze,0,0,.133);
        b.pop();
        b.pop();
        for(const q of sides){
          b.box(.03,.129,.024,brass,q*.294,.082,.472);
          b.box(.055,.024,.029,light,q*.294,.123,.473);
          b.box(.044,.041,.032,bronze,q*.331,.272,.514);
        }
      }
      b.pop();
      bone(left?'fl':'fr');
      const f=1.11*s;
      b.sphere(.232,seg,8,coal,f,1.358,0);
      block(b,f,1.109,.042,.782,.58,.767,face,'cap');
      block(b,f,1.261,.038,.817,.097,.797,bronze);
      block(b,f,.932,.048,.736,.152,.763,dark);
      block(b,f,.731,.062,.642,.336,.631,coal,'pier');
      b.ring(.361,.038,5,seg,brass,f,.82,.068);
      b.ring(.309,.019,5,seg,light,f,.733,.068);
      b.push().translate(f,1.096,.439).rotateZ(.7854);
      block(b,0,0,0,.292,.292,.092,dark);
      b.box(.207,.207,.056,brass,0,0,.046);
      b.box(.148,.148,.056,coal,0,0,.076);
      b.box(.089,.089,.051,light,0,0,.111);
      b.pop();
      if(near)for(const side of sides){
        b.push().translate(f+.362*side,1.027,.066).rotateY(side*angle);
        block(b,0,0,0,.307,.376,.097,dark);
        b.push().rotateZ(.7854);
        b.box(.171,.171,.035,brass,0,0,.056);
        b.box(.126,.126,.049,coal,0,0,.065);
        b.box(.069,.069,.035,light,0,0,.083);
        b.pop();b.pop();
        b.box(.063,.242,.046,bronze,f+side*.266,1.087,.419);
        b.box(.021,.182,.037,light,f+side*.266,1.087,.439);
      }
      bone(left?'fingersL':'fingersR');
      block(b,f,.548,.085,.691,.391,.647,dark,'cap');
      for(let j=-1;j<=1;j++){
        const x=f+j*.199;
        block(b,x,.472,.311,.185,.372,.232,face,'cap');
        block(b,x,.311,.147,.175,.139,.301,bronze);
        b.box(.098,.046,.042,brass,x,.509,.434);
      }
      block(b,f-s*.283,.469,.269,.214,.227,.375,face);
      bone(left?'ll':'lr');
      const leg=.415*s;
      block(b,leg,.757,0,.522,.583,.558,dark,'pier');
      block(b,leg,.615,.066,.604,.31,.622,face);
      b.cyl(.236,.227,.184,seg,bronze,leg,.388,.022);
      b.ring(.242,.019,5,seg,light,leg,.407,.021);
      block(b,leg,.134,.099,.633,.247,.871,coal);
      block(b,leg,.249,.053,.603,.227,.685,dark,'cap');
      for(let j=-1;j<=1;j++){
        block(b,leg+.194*j,.131,.414,.187,.201,.301,face);
      }
      b.push().translate(leg,.621,.376).rotateZ(.785);
      b.box(.165,.165,.079,bronze);
      b.box(.088,.088,.088,light);
      b.pop();
    }
    if(near&&old) {
      bone('chest');
      for(const s of sides){
        for(let i=0;i<6;i++){
          const x=s*(.141+i*.113);
          curl(b,V(x,2.291,-.572),V(x*1.21,2.007,-.898),
            V(x*1.184,1.384+.149*Math.cos(i*3.14),-.954),.038,.004,
            {color:0x876347,tip:0xc2af7b,finish:27,sides:7});
          for(let j=0;j<4;j++){
            const y=1.993-.117*j,side=j%2?1:-1;
            plume(b,V(x*1.17,y,-.83),V(x*1.17+side*.093,y-.046,-.956),
              V(x*1.17+side*.105,y-.152,-.977),.05,
              0x2b4d3c,0x498754,0x9bb454,V(0,0,-1),false);
          }
        }
      }
    }
    bone('pendulum');
    if(toll||old)bell(b,0,.828,.623,.764,light,near);
    if(echo)dial(b,0,.949,.605,.296,light,face,false);
  };
}

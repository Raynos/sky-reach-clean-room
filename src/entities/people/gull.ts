/** The Cinder Gull. Eight points and two hooked wings recur on the
 * officers' rosettes, the deck flags and the stolen chime below stairs. */
import type { Vector3 } from 'three';
import { KIND, type MeshBuilder, type Paint } from '../../util/meshBuilder';
import type { Features } from './profile';
import type { HumanLook } from '../humanoid';
import {
  LENS, type BoneSetter, TAU, cloth, curve, ellipse, leather, loft, metal,
  mix, patch, piping, strap, stud, sweep, tint, v,
} from './shape';

const {sin,cos,PI}=Math;
const brass=metal(0xc0843f),rim=metal(0xffdb83), old=metal(0x72503c), steel=metal(0x495063);
const ink=leather(0x291a2a), pearl=metal(0xede7c9);
const glass:Paint={color:0x37bad1,finish:LENS,emissive:.53};
const fire:Paint={color:0xff6317,kind:KIND.glow,emissive:1.47};
const S=[-1,1] as const;
const kinds=new Set(['kiteRaider','kiteRaider_rare','redJory','deckhand','deckhand_rare','brute','brute_rare','emberjaw',
  'bombardier','bombardier_rare','gunner','gunner_rare','sergeantPell','grask','vane']);

function badge(b:MeshBuilder,x:number,y:number,z:number,r:number,stone:Paint,detail:boolean){
  b.push().translate(x,y,z).scale(r);
  stud(b,0,0,0,.85,ink,.2);
  b.torus(.742,.091,4,detail?18:10,brass);
  for(let i=0;i<8;i++){
    const length=i%2?1:1.33;
    b.push().rotateZ(TAU*i/8);
    b.tri(v(-.264,.236,.121),v(0,length,.053),v(0,.309,.336),rim,true);
    b.tri(v(.264,.236,.121),v(0,length,.053),v(0,.309,.336),brass,true);
    b.pop();
  }
  stud(b,0,0,.246,.369,stone,.66);
  b.pop();
}

// Lay separate vanes along the rachis, with pairs of barbs cut away.
function plume(b:MeshBuilder,root:Vector3,knee:Vector3,tip:Vector3,r:number,base:number,end:number,close:boolean){
  const p=curve(root,knee,tip,close?22:10);
  const key=cloth(base,.43);
  for(const sign of S){
    patch(b,3,p.length-1,key,(i,j,u,t)=>{
      const a=p[Math.max(0,j-1)],d=p[Math.min(p.length-1,j+1)];
      const across=v(d.y-a.y,a.x-d.x,.15*(d.z-a.z)).normalize();
      const toe=v().subVectors(d,a).normalize();
      const barbs=j%5===1&&t>.34?.61:1;
      const w=Math.pow(sin(PI*t),.64)*r*(1.3-.58*t);
      const nick=i===3?barbs:1;
      const pt=p[j].clone().addScaledVector(across,u*sign*w*nick)
        .addScaledVector(toe,w*(u*.73+.08*sin(j)*u));
      pt.z+=w*(.32-.55*u*u+.12*sign);
      return {p:pt,color:mix(tint(base,sign<0?.75:1),end,Math.min(1,Math.pow(t,2.36)+.13*u+.04*(j%2))),ao:.79+.21*u};
    },false,sign>0);
  }
  sweep(b,p,t=>({w:(.0052-.0046*t)*(r/.041)}),rim,4);
}

function officerHat(b:MeshBuilder,L:HumanLook,k:Features,close:boolean){
  const vane=k.name==='vane', pell=k.name==='sergeantPell', iron=k.name==='grask';
  const main=L.hatColor??0x3d2547;
  const w=vane?1.44:iron?1.52:pell?1.23:1;
  const fold=(u:number,t:number)=>{
    const a=u*TAU;
    const lift=.5-.5*cos(3*a);
    const r=.128+t*(.155-lift*.108)*w;
    return v(w*.3*r*sin(a)+r*.754*sin(a),
      1.681-.041*sin(PI*t)+t*t*(.055+.139*lift)+sin(a)*.019,
      r*cos(a)-.007);
  };
  patch(b,close?60:32,6,cloth(main),(_i,_j,u,t)=>({
    p:fold(u,t),ao:.7+.3*t,color:t>.95?L.trim:t>.79?mix(main,L.trim,.21):main,
  }),true,true);
  const n=close?50:25;
  sweep(b,Array.from({length:n+1},(_,i)=>fold(i/n,1)),vane?.009:.0065,brass,5);
  loft(b,[[1.742,.138,.146],[1.751,.137,.143],[1.794,.128,.14]],22,cloth(iron?0x8e251c:0x621d3b));
  const stone=vane?fire:pell?glass:pearl;
  badge(b,0,1.798,.143,vane?.056:.036,stone,close);
  if(vane){
    for(const s of S){
      for(let j=0;j<3;j++){
        const len=(.52-.081*j)*(s>0?1:.74);
        plume(b,v(.102*s,1.784,.008),v(.245*s,2.176-.084*j,.025),
              v(len*s,1.975-.086*j-.119*Number(s<0),-.226-.034*j),.045,
              j===0?0xeee5d9:j===1?0xb1203d:0x391539,j===0?0xffc275:0xfe5b3e,close);
      }
      piping(b,v(0,1.748,.162),v(.067*s,1.812,.157),v(.105*s,1.928,.063),.0065,rim);
    }
    const spire=curve(v(0,1.798,.134),v(0,1.914,.147),v(-.033,2.035,.063),7);
    sweep(b,spire,t=>({w:.021*(1-t)+.0027,d:.007}),rim,6);
  }else if(iron){
    piping(b,v(-.159,1.785,.048),v(-.32,1.96,-.036),v(-.213,1.97,-.206),.018,brass);
    for(let i=0;i<4;i++)b.torus(.028,.006,5,11,i%2?old:rim,-.18-i*.024,1.804+.037*i,.035-.032*i);
  }else{
    plume(b,v(.096,1.78,.05),v(.191,2.04,.006),v(pell?.417:.328,1.935,-.136),.038,
      pell?0x9bdad2:0xfb8f4b,pell?0xe6fff1:0xb62540,close);
    if(pell)plume(b,v(.103,1.769,.06),v(.23,1.97,.032),v(.36,1.819,-.111),.041,0x144163,0x32bad8,close);
  }
}

function roped(b:MeshBuilder,points:Vector3[],r:number,close:boolean,color:number){
  sweep(b,points,r,cloth(tint(color,.51)),6);
  if(!close)return;
  const tangent=v(),side=v(),out=v();
  const curve=points.map((p,j)=>{
    tangent.subVectors(points[Math.min(j+1,points.length-1)],points[Math.max(j-1,0)]).normalize();
    side.crossVectors(tangent,v(.17,0,1)).normalize();
    out.crossVectors(side,tangent);
    return p.clone().addScaledVector(side,r*.81*sin(j*1.68)).addScaledVector(out,r*.81*cos(j*1.68));
  });
  sweep(b,curve,r*.41,cloth(color),4);
}

function officerCoat(b:MeshBuilder,bone:BoneSetter,k:Features,close:boolean){
  const name=k.name, vane=name==='vane', pell=name==='sergeantPell';
  const depth=.146*(1+(k.stock-1)*.7),ruby:Paint={color:0xbb1833,emissive:.19,finish:LENS};
  const colour=vane?ruby:pell?glass:rim;
  bone('chest');
  for(const side of S){
    // Folded collar standing clear of the cheeks.
    const edge=(u:number,t:number)=>{
      const a=u*2.47+.16;
      const x=(.175+.028*t)*sin(a);
      return v(side*x,1.296+.108*u+.035*sin(PI*u)+t*(.05+u*(vane?.218:.12)),
           (.156+.028*t)*cos(a)+.019*t);
    };
    patch(b,close?20:10,4,cloth(vane?0x301537:0x2e2138),(_i,j,u,t)=>({
      p:edge(u,t),color:j===4?0xffc966:j===3&&vane?0xac193d:undefined,ao:.68+t*.32,
    }),false,side<0);
    sweep(b,Array.from({length:15},(_,i)=>edge(i/14,1)),.006,rim,5);
    const x=k.shoulder+.026;
    const epaulette=vane?0x76213f:pell?0x175164:0x7b3434;
    bone(side>0?'armL':'armR');
    ellipse(b,x*side,1.414,0,.113,.057,.11,cloth(epaulette),close?16:10,5);
    ellipse(b,x*side,1.438,.008,.113,.028,.111,brass,close?16:10,4);
    for(let j=0;j<9;j++){
      const a=(j/8-.5)*PI*1.3;
      const cx=(x+.1*cos(a))*side,cz=.096*sin(a);
      const l=.075+.05*cos(a);
      const foot=v(cx+side*l*.39,1.411-l,cz*1.15);
      b.pole(v(cx,1.431,cz),foot,j%2?.011:.014,5,j%2?brass:rim,.0057);
      if(close)stud(b,foot.x,foot.y,foot.z,.009,old,1);
    }
    if(vane||pell){
      for(let j=0;j<(vane?5:3);j++){
        const x0=x+.035-j*.007;
        const a=v(x0*side,1.458,.067-j*.036);
        const mid=v((x0+.121)*side,1.466-j*.003,.022-j*.038);
        const d=v((x0+.158)*side,1.383-j*.027,-.044-j*.042);
        plume(b,a,mid,d,.028,j%2?0x431432:0x301531,vane?0xd74839:0x62bfc0,close);
      }
    }
    bone('chest');
    for(let j=0;j<(vane?3:2);j++){
      const y=1.382-.044*j;
      piping(b,v(.029*side,y-.045,depth),v(.112*side,y-.073,depth+.022),v(.172*side,y+.006,.075),
             .0054,j%2?brass:rim,close?10:5);
      if(close)stud(b,.048*side,y-.053,depth+.013,.009,rim);
    }
  }
  badge(b,0,1.353,depth+.012,.046,colour,close);
  if(vane||pell){
    bone('hips');
    // A long asymmetric sash with a second, shorter split hem.
    for(const side of S){
      const paint=vane?0xbf2438:0x2d9195;
      patch(b,7,12,cloth(paint,.26),(_i,_j,u,t)=>({
        p:v(side*(.088+.142*u+t*(.11+.046*u)),.991-t*(side>0?.56:.335)+t*.15*u,.156-.133*u+.05*t+.024*sin(t*2+u*6)),
        ao:.68+.32*sin(u*PI),color:u<.07||u>.91||t>.91?0xf5b45e:tint(paint,.77+.19*sin(10*u)),
      }),false,side>0);
    }
    if(vane){
      bone('chest');
      for(const s of S){
        const hem=curve(v(s*.115,1.32,.11),v(s*.172,1.174,.11),v(.051*s,1.03,.112),15);
        sweep(b,hem,t=>({w:.013,d:.007,color:mix(0xaf6029,0xffba55,t)}),brass);
      }
    }
  }
}

function monocle(b:MeshBuilder,side:number,k:Pick<Features,"broad">,close:boolean){
  const x=side*.043*k.broad;
  const y=1.613,z=.125;
  b.torus(.029,.0055,6,18,rim,x,y,z);
  b.torus(.026,.0045,5,16,old,x,y,z+.008);
  stud(b,x,y,z+.008,.024,glass,.32);
  piping(b,v(x+side*.029,y,z),v(side*.093,y+.027,z),v(side*.103,1.645,.006),.005,brass);
  if(close){
    for(let i=0;i<3;i++)stud(b,x+.008-i*.006,y+.012+i*.002,z+.017,.0036,pearl);
    for(let i=0;i<11;i++){
      b.push().translate(x+side*(.031+.016*sin(PI*i/10)),y-.017*i,z+.017*sin(PI*i/10))
        .rotateY(i%2?.83:-.36).torus(.0095,.0018,4,8,brass).pop();
    }
  }
}

function suit(b:MeshBuilder,bone:BoneSetter,k:Features,close:boolean){
  const iron=k.name==='grask', ember=k.name==='emberjaw',rare=k.name==='brute_rare';
  const coal=metal(ember?0x321e29:0x333343);
  const plate=ember?metal(0x753127):iron?metal(0x855836):steel;
  bone('chest');
  // Pierced lamellae, flaring below the arms. Rivet paths follow each row.
  for(let j=0;j<4;j++){
    const rows=close?22:12;
    const y=1.041+j*.084;
    const face=(u:number,t:number)=>{
      const a=(u-.5)*2.51;
      const x=(.231+.014*j-.017*t)*sin(a);
      return v(x,y+t*.096-.038*cos(a),.032+(.194+.019*sin(j)-.018*t)*cos(a));
    };
    patch(b,rows,4,plate,(_i,i,u,t)=>({
      p:face(u,t),color:i===0?0xe5b96c:i===1?0x301b24:undefined,ao:.72+.28*sin(u*PI),
    }));
    for(const side of S){
      const r=face(.5+.325*side,.51);
      stud(b,r.x,r.y,r.z+.007,.011,rim);
    }
  }
  if(!iron) badge(b,0,1.279,.238,.055,ember?fire:glass,close);
  for(const side of S){
    bone(side>0?'armL':'armR');
    const x=.282*side;
    for(let j=0;j<3;j++){
      const h=1.295+.056*j;
      const width=.116+.011*j;
      loft(b,[[h,width,.142,x],[h+.012,width+.005,.146,x],[h+.086,width-.024,.131,x],[h+.118,.056,.067,x],
        [h+.124,.031,.036,x],[h+.126,0,0,x]],close?18:10,plate,
        (p,a,_t,i)=>{p.y+=.037*cos(a*2)*[1,1,.64,.23,.1,0][i];return {color:i<1?0xedaf57:i===1?0x482730:i===4?0xedbf74:undefined}});
    }
    for(let j=0;j<3;j++){
      const a=-.55+j*.55;
      stud(b,x+.11*sin(a),1.387+.02*cos(2*a),.15*cos(a),.0154,rim,.91);
    }
    bone('fore'+(side>0?'L':'R'));
    for(const y of [.944,1.093]){
      b.cyl(.097,.098,.034,close?16:9,coal,side*.243,y,-.012);
      b.cyl(.101,.102,.011,close?16:9,brass,side*.243,y+.033,-.012);
    }
    if(iron||ember){
      bone('chest');
      const u=.179*side;
      b.push().translate(u,1.129,-.184).rotateZ(-.16*side);
      const h=iron?.576:.403;
      b.cyl(.078,.085,h,12,plate);
      for(let j=0;j<4;j++)b.cyl(.088,.09,.028,12,j===3?rim:coal,0,j*h*.29);
      b.cyl(.095,.069,.09,14,old,0,h-.043);
      b.cyl(.071,.071,.016,14,ember?fire:ink,0,h+.034);
      b.pop();
      for(let j=0;j<(iron?1:2);j++){
        if(iron && side<0) continue;
        const path=curve(v(u,1.51+j*.04,-.165),v(.157*side,1.64+j*.079,.138),v(.122*side,1.337,.181),close?18:9);
        sweep(b,path,t=>({w:j?.017:.024,color:mix(0x27182a,0x755346,.38+.2*sin(t*43))}),ink,7);
        if(close)for(let i=1;i<path.length;i+=3){
          const p=path[i];
          const ring=path[i-1].clone().lerp(p,.54);
          b.pole(p,ring,.026,7,j?steel:brass);
        }
      }
    }
  }
  if(iron){
    // A lung made from a ship's diving bell. Its brass reeds follow the
    // sternum. The jaw can still move freely over the padded top seal.
    bone('chest');
    b.push().translate(0,1.231,.225);
    stud(b,0,0,0,.135,coal,.39);
    b.torus(.123,.014,6,24,brass);
    b.torus(.103,.009,5,22,rim,0,0,.037);
    for(let j=0;j<12;j++){
      b.push().rotateZ(j*PI/6);
      stud(b,0,.125,.014,.0095,j%2?steel:pearl,.88);
      b.push().translate(0,.055,.056).rotateZ(.39);
      b.box(.021,.071,.014,j%2?brass:old);
      b.box(.005,.064,.012,glass,.012,0,-.006);
      b.pop().pop();
    }
    b.torus(.047,.009,5,18,old,0,0,.073);
    stud(b,0,0,.07,.043,glass,.52);
    b.pop();
    const pipe=curve(v(.131,1.392,.178),v(.212,1.313,.267),v(.091,1.245,.238),close?16:8);
    sweep(b,pipe,.025,steel,8);
    for(let j=1;j<pipe.length;j+=2)b.pole(pipe[j-1],pipe[j],.028,8,brass);
    // A pair of counterweights plaited into Grask's broad silver beard.
    bone('head');
    for(const side of S){
      sweep(b,curve(v(side*.012,1.552,.126),v(side*.081,1.529,.168),v(side*.115,1.57,.096)),
        t=>({w:.017*(1-t*t)+.002,d:.013,color:mix(0xcac0b7,0xfff4d1,t)}),cloth(0xe3d7cd),8);
      for(let j=0;j<3;j++){
        const braid=Array.from({length:17},(_,i)=>{
          const t=i/16, phase=j*TAU/3+t*PI*5;
          return v(side*(.059+.014*sin(phase)+t*.025),1.512-.155*t,.098+.038*sin(t*1.8)+.009*cos(phase));
        });
        sweep(b,braid,t=>({w:.012*(1-.42*t)}),cloth([0xa89892,0xf3e6d6,0xcfbfac][j]),5);
      }
      b.cyl(.024,.021,.036,9,brass,.081*side,1.343,.135);
      b.ring(.021,.004,4,9,rim,.081*side,1.368,.135);
      stud(b,.081*side,1.337,.135,.016,glass,1);
    }
  } else if(ember){
    bone('head');
    const mask=metal(0x4a262b);
    const front=(u:number,t:number)=>{
      const a=(u-.5)*2.98;
      return v(.135*sin(a),1.45+.131*t+.043*(1-t)*sin(a)**2,.008+(.161+.016*sin(PI*t))*cos(a));
    };
    patch(b,close?32:16,7,mask,(_i,j,u,t)=>({p:front(u,t),color:j===0||j===7?0xe4a85f:undefined}));
    for(let i=-4;i<=4;i++){
      const u=.5+.053*i;
      const begin=front(u,.145);
      const end=front(u,.79);
      b.pole(begin,end,.008,5,i%2?coal:fire);
    }
    for(const s of S){
      const gem=front(.5+.363*s,.59);
      stud(b,gem.x,gem.y,gem.z,.031,brass,1);
      const base=v(.103*s,1.657,-.011),c=v(.31*s,1.707,.058),high=v(.25*s,1.934,.119);
      sweep(b,curve(base,c,high,14),t=>({w:.062*(1-t*t)+.0012,color:t>.86?0xffcf7b:t>.73?0xed6a3a:t>.66?0x321c28:t>.57?0xe39b35:0x542834}),plate,close?10:7);
      sweep(b,curve(v(.021*s,1.59,.128),v(.079*s,1.562,.154),v(.128*s,1.632,.093)),
        t=>({w:.023*(1-t)+.002}),rim,6);
    }
    badge(b,0,1.727,.145,.063,fire,close);
  } else if(rare){
    bone('head');
    badge(b,0,1.735,.128,.044,glass,close);
  }
}


function hands(b:MeshBuilder,bone:BoneSetter,k:Features,L:HumanLook,close:boolean){
  const raider=k.name.startsWith('kiteRaider')||k.name==='redJory';
  const named=k.name==='redJory', rare=k.name.endsWith('_rare');
  const orange=cloth(named?0xffc764:rare?0xb32941:0xd88432);
  bone('head');
  // Layered wrap, gathered round a knot behind the ear.
  const width=k.broad;
  if(L.hat==='bandana'){
    const band=L.hatColor!;
    loft(b,[[1.66,.124*width,.149,0,0],[1.669,.125*width,.157,0,0],[1.703,.129*width,.158],[1.73,.122*width,.15]],26,cloth(band),
      (p,a,t,i)=>{
        p.y+=.014*cos(a+.7)+.007*sin(a*2.6);
        return {color:i===0?tint(band,.41):i===1?mix(band,L.trim,.46):band};
      });
    const x=.112*width;
    ellipse(b,x,1.684,-.037,.049,.039,.041,cloth(band),10,5);
    for(const s of S){
      const bent=curve(v(x,1.691,-.042),v(.21,1.707+s*.079,-.126),v(.236+s*.061,1.62-s*.126,-.28));
      sweep(b,bent,t=>({w:.036*(1-t**6),d:.011,color:t>.75?L.trim:band}),cloth(band,.31),6);
    }
  }
  if(named){
    plume(b,v(.112,1.69,-.023),v(.182,2.002,-.038),v(.331,1.87,-.188),.044,0xffba41,0xfbe598,close);
    plume(b,v(.134,1.69,-.05),v(.231,1.883,-.133),v(.348,1.737,-.216),.038,0xc42929,0xff7020,close);
    badge(b,.084,1.713,.121,.046,fire,close);
    for(const s of S)sweep(b,curve(v(s*.01,1.546,.13),v(s*.086,1.506,.151),v(s*.132,1.581,.103)),
      t=>({w:.014*(1-t*t)+.002,d:.008}),cloth(0x71262b),7);
  }
  if(rare&&raider){
    // A scarf pulled up over the nose. The back of the knot is on the hair joint.
    loft(b,[[1.438,.069,.088,0,.02],[1.484,.091,.127],[1.533,.102,.135],[1.572,.11,.14]],22,ink,
      (p,a,_t,i)=>{p.y+=.018*sin(a+.9);return {color:i===3?L.trim:undefined}});
  }
  b.torus(.024,.004,4,13,brass,.107*width,1.545,.022);
  bone('chest');
  for(const side of S){
    if(raider){
      const top=v(.147*side,1.448,-.041);
      const loop=v(.102*side,1.302,.142);
      const points=curve(top,v(.143*side,1.451,.119),loop,7)
        .concat(curve(loop,v(.077*side,1.182,.152),v(.051*side,1.01,.126),7).slice(1));
      strap(b,points,.043,leather(0x53303a),close?brass:undefined);
      roped(b,curve(v(.138*side,1.436,.014),v(.19*side,1.53,-.335),v(.07*side,1.044,-.113),24),.013,close,0xdc9347);
      b.torus(.037,.008,4,12,brass,.09*side,1.257,.139);
    }else if(side===1){
      // A pair of shoulder loops, with individual strands in the near view.
      for(let j=0;j<2;j++){
        const path=Array.from({length:close?51:24},(_,i)=>{
          const a=TAU*i/(close?50:23);
          return v(.193-.042*cos(a)+.022*j,1.261+.221*cos(a),.165*sin(a));
        });
        roped(b,path,.0176,close,0xe1ac71);
      }
      for(let j=0;j<3;j++)b.cyl(.042,.042,.009,8,j===1?brass:ink,.193,1.236+j*.012,.165);
    }
  }
  bone('hips');
  const hue=named?0x69192d:rare?0xc99642:raider?0x922635:0x405574;
  loft(b,[[.936,.182,.131],[.97,.192,.128,0,0,.003],[1,.18,.117],[1.041,.172,.12]],18,cloth(hue),
       (p,a,_t,j)=>{p.y+=.035*sin(a+.1);return {color:j===0?L.trim:undefined}});
  badge(b,-.097,.972,.124,.034,orange,close);
  if(named||rare){
    const side=named?-1:1;
    bone(side===1?'legL':'legR');
    patch(b,8,15,cloth(hue),(_i,_j,u,t)=>({
      p:v(side*(.132+.111*u+.05*t+.025*sin(5*t)),.996-t*.491+t*.1*u,
        .117-.132*u+.045*t+.029*sin(t*3+u*7.5)),
      color:t>.93||u>.9||u<.1?0xffac43:hue,ao:.81+.19*sin(4*t+7*u),
    }),false,side>0);
  }
}

function lampTender(b:MeshBuilder,bone:BoneSetter,rare:boolean,close:boolean){
  const color=rare?fire:glass;
  bone('chest');
  b.push().translate(0,1.209,-.212);
  b.box(.386,.458,.169,ink);
  for(const s of S){
    b.box(.033,.507,.19,brass,.168*s,0,0);
    for(const j of S)stud(b,s*.168,j*.213,-.105,.023,brass);
    b.push().translate(s*.181,.011,-.035).rotateZ(-s*.18);
    b.cyl(.074,.082,.354,11,steel,0,-.118,0);
    b.cyl(.048,.068,.146,12,color,0,.241,0);
    for(let j=0;j<3;j++)b.cyl(.085-.011*j,.085-.011*j,.029,9,j===2?rim:brass,0,-.101+j*.228,0);
    b.cyl(.025,.083,.081,9,brass,0,.381,0);
    for(let i=0;i<4;i++){
      const x=sin(i*PI*.5)*.06,z=cos(i*PI*.5)*.06;
      b.pole(v(x,.251,z),v(x*.83,.395,z*.83),.007,4,old);
    }
    b.pop();
  }
  b.push().rotateY(PI);
  badge(b,0,.011,.103,.1,color,close);
  b.pop().pop();
  for(const s of S){
    roped(b,curve(v(.166*s,1.434,-.212),v(.213*s,1.61,.066),v(.101*s,1.292,.135),close?21:9),.017,close,0xd78b44);
  }
  bone('hips');
  for(const s of S){
    for(let i=0;i<2;i++){
      const x=(.121+i*.059)*s;
      b.push().translate(x,.956-i*.063,.147-.061*i).rotateZ(s*.54);
      ellipse(b,0,0,0,.048,.062,.048,steel,9,6);
      b.ring(.05,.006,4,9,rim);
      b.cyl(.019,.025,.03,8,old,0,.051,0);
      stud(b,0,.085,0,.017,color,1);
      b.pop();
    }
  }
  bone('head');
  if(rare)monocle(b,1,{broad:.96},close);
  b.torus(.047,.007,5,12,brass,.096,1.74,.114);
  stud(b,.096,1.74,.118,.043,steel,.19);
  b.pole(v(.106,1.762,.129),v(.096,1.74,.129),.003,4,pearl);
}

// A raider may be read from beneath the hull, from behind on a board,
// or head on, when there's a wind-up pose and very little time. Keep the
// big pieces at both distances. Thread, clasps and fuse stars are local.
function huntKit(b:MeshBuilder,bone:BoneSetter,id:string,close:boolean){
  const ivory=metal(0xffeabf),red=cloth(0xa11731),copper=metal(0xb34931);
  if(id==='gunner_rare'){
    bone('head');
    // Egret quills above a three-draw eyepiece.
    for(let j=0;j<2;j++){
      plume(b,v(-.101,1.79,.043),v(-.234,2.271-j*.159,.015),
        v(-.463-j*.04,2.041-j*.199,-.218),.063-j*.009,j?0x1899af:0xffe8b7,0xfff5de,close);
    }
    badge(b,-.142,1.808,.093,.044,glass,close);
    b.push().translate(-.044,1.613,.137).rotateX(PI/2);
    for(let i=0;i<3;i++){
      const r=.028+.006*i;
      b.cyl(r,r-.002,.029,close?14:8,i===1?steel:old,0,i*.028,0);
      b.cyl(r+.003,r+.003,.006,close?14:8,rim,0,.022+i*.028,0);
    }
    b.pop();
    stud(b,-.044,1.613,.222,.034,glass,.28);
    if(close){
      b.torus(.025,.002,4,14,brass,-.044,1.613,.23);
      b.box(.064,.002,.002,rim,-.044,1.613,.232);
      b.box(.002,.064,.002,rim,-.044,1.613,.232);
    }
  }else if(id==='kiteRaider_rare'){
    bone('chest');
    // Swept, overlapping vanes lashed to the two lift rings.
    for(const s of S){
      const ring=v(s*.181,1.404,-.112);
      for(let j=0;j<3;j++){
        const reach=.323+.075*j, height=.51-.123*j;
        const at=(u:number,t:number)=>{
          const w=Math.pow(sin(PI*t),.53)*(.132-.05*t);
          return v(s*(.172+reach*t+(u-.5)*w-.088*t*t),
            1.378+t*height+.07*sin(PI*t)-(u-.5)*w*.71,
            -.104-(.132+j*.041)*t*t-.066*sin(PI*t)+.018*cos(PI*(u-.5)));
        };
        patch(b,4,close?18:9,red,(_i,_j,u,t)=>({
          p:at(u,t),color:t>.88||u===0?0xffd268:t>.74?0x611831:mix(0x8a102d,0xff3827,u),
        }),true,s===1);
        sweep(b,Array.from({length:9},(_,i)=>at(.071,i/8)),t=>({w:.011*(1-t)+.002}),brass,5);
      }
      b.torus(.057,.012,5,13,rim,ring.x,ring.y,ring.z);
      badge(b,ring.x,ring.y,ring.z+.02,.051,fire,close);
      if(close)roped(b,curve(ring,v(.244*s,1.6,-.088),v(.15*s,1.403,.114)),.008,true,0xec5934);
    }
  }else if(id==='bombardier_rare'){
    bone('chest');
    // Lacquered signalling rockets. The fuses fan out clear of his hat.
    for(let j=-1;j<=1;j++){
      b.push().translate(j*.09,1.316,-.315).rotateZ(-j*.568).rotateX(-.208);
      const length=j?.527:.544;
      b.cyl(.056,.056,length,10,red);
      for(const t of [.15,.72,.93])b.cyl(.063,.063,.034,10,brass,0,length*t,0);
      b.cyl(.004,.087,.149,10,copper,0,length,0);
      b.cyl(.086,.088,.021,10,rim,0,length,0);
      for(const s of S){
        b.tri(v(.045*s,.221,0),v(.107*s,-.018,0),v(.041*s,.009,0),brass,true);
      }
      const tip=v(.148,length+.038,.043);
      piping(b,v(.043,length-.091,.028),v(.153,length-.15,.055),tip,.009,ink);
      stud(b,tip.x,tip.y,tip.z,.029,fire,1);
      if(close)for(let i=0;i<6;i++){
        const a=TAU*i/6;
        b.pole(tip,tip.clone().add(v(.047*cos(a),.057*sin(a),.027*cos(2*a))),.004,4,fire);
      }
      b.pop();
    }
  }else if(id==='deckhand_rare'){
    bone('armL');
    // A sawn-down jawbone on the boarding shoulder. The three deep
    // notches in the varnish continue through the brass rim.
    const arc=curve(v(.153,1.388,.139),v(.445,1.644,.053),v(.306,1.38,-.188),close?21:11);
    sweep(b,arc,t=>({w:.027+.023*sin(PI*t),d:.033,color:t>.86?0xb2814d:0xe3c084}),ivory,8);
    for(let j=0;j<5;j++){
      const t=(j+.5)/5,base=arc[Math.round(t*(arc.length-1))];
      const h=.123+.142*sin(PI*t);
      const point=base.clone().add(v(.117+.044*t,h,-.121*t));
      sweep(b,curve(base,base.clone().add(v(.041,h*.73,.041)),point,7),
        u=>({w:.047*(1-u**1.25)+.002,d:.032*(1-u)+.001,
          color:u<.21?0x5f2831:u<.31?0xeaae53:u<.53?0xa16438:0xffebc7}),ivory,close?9:6);
    }
    badge(b,.271,1.39,.162,.073,copper,close);
    if(close)for(let j=-1;j<2;j++){
      const a=v(.19+j*.022,1.36,.171);
      b.pole(a,a.clone().add(v(.079,.095,-.011)),.006,4,old);
    }
    bone('head');
    sweep(b,curve(v(.036,1.684,.114),v(.068,1.615,.117),v(.088,1.55,.077),9),
      t=>({w:.006*sin(PI*t)+.0006}),leather(0x873837),5);
  }else if(id==='brute_rare'){
    bone('chest');
    for(let j=0;j<4;j++){
      const y=1.053+j*.087;
      const arc=curve(v(-.181,y,-.097),v(0,y-.103,-.306-.007*j),v(.181,y,-.097),close?14:8);
      sweep(b,arc,t=>({w:.044,d:.019,color:t<.13||t>.87?0xb48657:0x414460}),steel,6,v(0,1,0));
      sweep(b,arc.map(q=>q.clone().add(v(0,-.036,-.014))),.008,brass,5);
    }
    b.push().translate(0,1.256,-.226).rotateY(PI);
    badge(b,0,0,0,.079,glass,close);
    b.pop();
    bone('head');
    // Fluted iron muzzle. The eyes and forehead insignia stay uncovered.
    loft(b,[[1.43,.098,.111,0,.042],[1.466,.132,.155,0,.03],[1.511,.144,.163,0,.029],
      [1.574,.138,.141,0,.037]],close?24:16,steel,(p,a,t,i)=>{
        p.y+=.032*(1-cos(a))*(1-t);
        return {color:i===0||i===3?0xeabd74:0x34314a};
      });
    for(let j=-3;j<=3;j++){
      const a=j*.277;
      piping(b,v(.133*sin(a),1.454,.036+.145*cos(a)),v(.151*sin(a),1.502,.044+.167*cos(a)),
        v(.139*sin(a),1.576,.037+.145*cos(a)),.009,j%2?brass:pearl);
    }
    for(const s of S){
      bone(s>0?'armL':'armR');
      // Turned flukes over the armoured shoulders.
      const p=v(.294*s,1.432,-.026), bend=v(.619*s,1.521,-.051), tip=v(.547*s,1.746,-.127);
      sweep(b,curve(p,bend,tip,close?15:9),
        t=>({w:.069*(1-t*t)+.004,d:.091*(1-t)+.007,
          color:t>.87?0xf2cd81:t>.76?0xb17436:t>.65?0xffdc9a:t>.38?0x393346:0xb48657}),steel,8);
      b.torus(.061,.014,6,13,brass,.405*s,1.424,.038);
      stud(b,.356*s,1.481,.077,.027,rim);
    }
  }
}

export function gullDress(b:MeshBuilder,bone:BoneSetter,L:HumanLook,k:Features,close:boolean){
  const id=k.name;
  if(!kinds.has(id))return;
  const officer=L.hat==='tricorn';
  const rare=id.endsWith('_rare');
  if(officer){
    bone('head');
    officerHat(b,L,k,close);
    if(id==='sergeantPell'||id==='gunner_rare')monocle(b,-1,k,close);
    if(id!=='grask')officerCoat(b,bone,k,close);
  }
  if(id.startsWith('brute')||id==='grask'||id==='emberjaw')suit(b,bone,k,close);
  else if(id.startsWith('bombardier'))lampTender(b,bone,rare,close);
  else if(!officer)hands(b,bone,k,L,close);
  if(rare)huntKit(b,bone,id,close);
}


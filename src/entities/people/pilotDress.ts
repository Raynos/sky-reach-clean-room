/** The Westgate pilot's three cuts share a pair of gloves, the courier
 * colours and the same seven-feather mark embossed on the lift gate. */
import type { MeshBuilder } from '../../util/meshBuilder';
import type { HumanLook } from '../humanoid';
import { type BoneSetter, type Section, TAU, cloth, ellipse, leather, loft, metal,
  mix, patch, piping, stud, sweep, tint, v } from './shape';

const gold=metal(0xe4a452),glint=metal(0xffdfa0),brass=metal(0x9e602d);
const deep=leather(0x432127);
const enamel=metal(0x18848a);
const {sin,cos,PI,abs,sqrt}=Math;
const points=<T>(n:number,f:(t:number)=>T)=>Array.from({length:n+1},(_,i)=>f(i/n));

/** The sleeve-head closes the space over the rotator. Set the braid into
 * its nap, so it moves with the cut of the sleeve even at full extension. */
export function shoulder(b:MeshBuilder,L:HumanLook,s:number,x:number,close:boolean){
  const guard=L.outfit==='warden',mail=L.outfit==='courier';
  const shield=guard&&s>0;
  const ink=mail?0xf9e2b2:guard?0x172956:0x11485a;
  const field=mail?0xa8392d:guard?0x242c4a:0x19758a;
  const trim=mail?0xd07e3f:0xf4c687;
  const r=close?28:13;
  const arc=shield?.014:0;
  const h=shield?1.296:mail?1.31:1.322;
  const yoke:Section[]=[
    [h-.015,.063+arc,.074+arc,x+s*.005,0,.001,.56],
    [h-.011,.074+arc,.082+arc,x+s*.004,0,.001,.76],
    [h-.003,.077+arc,.083+arc,x+s*.004],
    [h,.079+arc,.084+arc,x+s*.003],
    [h+.006,.078+arc,.084+arc,x+s*.003],
    [h+.012,.077+arc,.083+arc,x+s*.003],
    [1.36,.077+arc,.085+arc,x],[1.40,.078+arc,.084+arc,x],
    [1.421,.074+arc,.082+arc,x-s*.01],[1.442,.064+arc,.070+arc,x-s*.020],
    [1.448,.049+arc,.053+arc,x-s*.026],[1.452,.026+arc,.037+arc,x-s*.037],
    [1.451,.012,.011,x-s*.041],
  ];
  const hem=(a:number)=>-.034*Math.max(0,cos(a))**4+.014*Math.max(0,-cos(a));
  loft(b,yoke,r,shield?metal(ink):cloth(ink),(p,a,t,j)=>{
    const out=sin(a)*s;
    p.y+=hem(a-PI*.5*s)*Math.max(0,1-t*1.4)+arc*(1.4*t);
    if(mail)p.y+=.012*cos(a-.2)*(1-t)+.005*t;
    const c=j===2||j===4||j===10?trim:j<2?0x512c33:j===3?0x966134:ink;
    return {color:tint(c,.78+.24*Math.max(0,out)+.05*t),ao:.72+.28*t};
  });
  if(!close)return;
  const skin=(a:number,y:number,lift=0)=>{
    const t=Math.max(0,(y-1.397-arc)/.061);
    const c=Math.max(0,1-t*t);
    return v(x+s*((.079+arc+lift)*sqrt(c)*cos(a)-.038*t),y,(.086+arc+lift)*sqrt(c)*sin(a));
  };
  if(shield){
    // Hammered scales alternate brass and blued lacquer. The root of
    // each scale sits under the next. The inner lip rolls over the joint.
    for(let j=0;j<3;j++){
      const rim=(a:number,t:number)=>{
        const y=1.28+.046*j+.085*t-.024*cos(a*3.5)*(1-t);
        const bulge=.006+.009*(1-t)+j*.002;
        return skin(a,y,bulge);
      };
      patch(b,36,9,j===1?metal(0x325579):gold,(_i,_j,u,t)=>{
        const a=(u-.5)*3.6;
        const hue=j===1?0x25405a:0xc48737;
        const band=t<.135||u<.038||u>.962;
        return {p:rim(a,t),color:band?0xffe29d:tint(hue,.84+.25*cos(7*a)),ao:1-.39*t**3};
      },false,true);
      sweep(b,points(34,t=>rim((t-.5)*3.6,.015)),.0033,glint,5);
      for(const a of [-1.22,1.22]){
        const p=rim(a,.24);
        ellipse(b,p.x,p.y,p.z,.005,.005,.005,gold,7,5);
      }
    }
  }
  // Follow the sleeve contour with a folded, split-wing badge. Each
  // feather is a little curved leaf with its point tucked under the pin.
  const lift=shield?.029:.0035;
  const y=shield?1.382:1.365;
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const feather=(u:number,t:number)=>{
        const a=side*(.05+t*(1.13-.17*i));
        const z=y+.003-.010*i+t*(.022-i*.006)+t*t*.009;
        return skin(a,z+.008*Math.sin(PI*t)**.65*(2*u-1),lift+.0031+.0025*sin(PI*u));
      };
      patch(b,3,9,i===1?(mail?leather(field):enamel):glint,(_i,_j,u,t)=>({p:feather(u,t)}),false,side*s<0);
      sweep(b,points(7,t=>feather(.965,t)),.0015,brass,4);
    }
  }
  const pin=skin(0,y-.006,lift+.009);
  b.push().translate(pin.x,pin.y,pin.z).rotateY(PI*.5*s).rotateZ(.18*s);
  ellipse(b,0,0,-.005,.023,.027,.009,mail?leather(0xad2e26):deep,16,8);
  b.torus(.020,.0036,6,19,gold,0,0,.002);
  b.push().rotateZ(PI/4).box(.022,.022,.004,glint,0,0,.006).pop();
  ellipse(b,0,0,.009,.009,.013,.005,mail?metal(0xe76532):enamel);
  stud(b,.001,.004,.014,.0028,glint);
  b.pop();
  if(!shield){
    // Raised blind hem behind the badge.
    for(const side of [-1,1]){
      const path=points(14,t=>skin((.26+1.46*t)*side,1.407-.052*t+.008*sin(t*PI),.002));
      sweep(b,path,.0033,mail?leather(0xc67346):leather(mix(field,trim,.48)),5);
    }
  }
}

export function pilotCuffs(b:MeshBuilder,bone:BoneSetter,L:HumanLook,s:number){
  const mail=L.outfit==='courier',guard=L.outfit==='warden';
  const c=L.gloves??L.boots,leatherInk=leather(tint(c,.63));
  const ring=guard?gold:leather(mix(L.trim,c,.52));
  const x=s*.245,x2=.235*s;
  bone(s>0?'foreL':'foreR');
  const hi=mail?.984:1.052;
  const width=mail?.046:.060;
  // Rolled lower hem, wide upper binding, leather cheek and two rivets.
  loft(b,[[.890,.036,.038,x,0,0,.65],[.896,.041,.043,x],[.905,.041,.043,x],
    [.908,.038,.042,x]],22,leatherInk,(p,a,_t,j)=>{
      p.y+=sin(a)*s*.006;
      return {color:j===2?L.trim:tint(c,.70)};
    });
  const fore=(a:number,t:number,raise:number)=>{
    const dx=.04+(width-.039)*t+raise;
    const y=.904+(hi-.91)*t-.013*(1-t)*cos(a);
    return v(x*(1-t)+x2*t+s*dx*cos(a),y,(dx+.003)*sin(a));
  };
  patch(b,15,14,guard?metal(0x203653):leather(c),(_i,j,u,t)=>{
    const a=(u-.5)*(2.1-.5*t);
    return {p:fore(a,t,.004),color:j===1?0xffbf68:guard?0x203653:tint(c,.71+t*.29)};
  },false,s>0);
  for(const dir of [-1,1]){
    sweep(b,points(10,t=>fore(dir*(1.02-.25*t),t,.006)),.0021,ring,5);
    for(const t of [.13,.92]){
      const p=fore(dir*(.8-.27*t),t,.006);
      ellipse(b,p.x,p.y,p.z,.0045,.0045,.0045,gold,7,4);
    }
  }
  if(!mail){
    loft(b,[[1.048,.058,.062,x2],[1.056,.064,.067,x2],[1.069,.065,.068,x2],
      [1.081,.061,.061,x2]],24,ring,(p,a,_t,j)=>{
      p.y+=.009*cos(a)-.012*s*sin(a);
      return {color:j===1?0xf3c178:j===2?(guard?0xae7032:0x864834):0x613325};
    });
  }
  if(s>0){
    // The pilot reads the tiny horizon dial on her left wrist.
    const pin=fore(0,mail?.63:.53,.009);
    const r=mail?.023:.033;
    b.push().translate(pin.x,pin.y,pin.z).rotateY(PI/2).rotateX(-.10);
    ellipse(b,0,0,0,r*1.16,r*1.16,.008,deep);
    b.torus(r,.0038,6,22,gold,0,0,.006);
    ellipse(b,0,0,.006,r*.96,r*.96,.004,metal(0x134156));
    for(let i=0;i<12;i++){
      b.push().rotateZ(i*PI/6).box(i%3?.0014:.0027,r*.16,.002,glint,0,r*.80,.009).pop();
    }
    b.push().rotateZ(.51);
    for(const d of [1,-1])b.tri(v(-.004,0,.011),v(.004,0,.011),v(0,d*r*.8,.012),d>0?metal(0xef372c):glint,true);
    stud(b,0,0,.013,.004,gold);b.pop().pop();
  }else{
    for(const dir of [-1,1])sweep(b,points(9,t=>fore((t*1.27-.64)*dir,.24+t*.59,.007)),.0024,ring,4);
  }
  bone(s>0?'handL':'handR');
  const glove=(a:number,t:number)=>v(x+.029*s*cos(a),.812+t*.070,.008-.005*t+sin(a)*.043);
  patch(b,9,8,leatherInk,(_i,j,u,t)=>({p:glove((u-.5)*1.6*(.81+.19*t),t),color:j<2?tint(c,1.31):tint(c,.63)}),false,s>0);
  for(let i=0;i<4;i++){
    const a=(i-1.5)*.36;
    const p=glove(a,.32);
    ellipse(b,p.x,p.y,p.z,.0045,.009,.0065,guard?gold:leather(tint(c,1.38)),8,5);
    sweep(b,points(5,t=>glove(a*(1-t*.36),.38+.55*t)),.0014,leather(mix(c,L.trim,.39)),4);
  }
}


/** The two panels of a riding coat overlap at the waist. Below the
 * saddle cut, each hem follows one leg without stretching across both. */
function skirts(b:MeshBuilder,bone:BoneSetter,L:HumanLook,close:boolean){
  const mail=L.outfit==='courier',guard=L.outfit==='warden';
  const hue=L.coat??L.top;
  const lining=mail?0xffde92:guard?0x882537:0xc16436;
  const border=guard?0xf4c472:mix(L.trim,hue,.29);
  for(const s of [-1,1]){
    bone(s>0?'legL':'legR');
    const edge=(u:number,t:number,under=0)=>{
      const a=.18+u*3.46+t*(mail?.62:guard?.96:.44)*(1-u);
      const wav=sin(u*12.1+t*3.8);
      const drop=guard?.138+.34*u:mail?.094+.138*u:.121+.208*u;
      const y=.978-t*(drop+(.017+.032*u)*wav+.064*sin(PI*u));
      const q=Math.min(1,t*3.2),flow=t*t*(guard?.087:.041);
      const r=.08+.031*q+flow+.014*wav*t;
      const z=-.008-(.016+flow*.95)*q;
      const cx=.090+.009*q;
      const fold=t*(.006*sin(21*u+3*t)+.002*sin(u*44+3*t));
      const x=s*(cx+(r+fold+under)*sin(a));
      return v(x,y,z+(.110+.014*q+flow*1.33+fold+under)*cos(a));
    };
    const m=close?28:14,n=close?19:11;
    patch(b,m,n,cloth(hue,.14),(_i,j,u,t)=>{
      const p=edge(u,t);
      const pip=t>.914||u<.047||u>.966;
      return {p,color:j===n?lining:pip?border:tint(hue,.74+.19*t+.084*cos(19*u+3*t)),ao:.63+.37*Math.min(t*3.8,1)};
    },false,s>0);
    if(!close)continue;
    patch(b,m,7,cloth(lining,.22),(_i,_j,u,t)=>{
      const f=.61+.39*t;
      return {p:edge(u,f,-.004),color:t<.94?tint(lining,.84):border};
    },false,s<0);
    const seam=points(32,t=>edge(t,.998,-.002));
    sweep(b,seam,.0036,guard?gold:leather(lining),5);
    for(const u of [.092,.964])sweep(b,points(13,t=>edge(u,t,.002)),.0021,cloth(border),4);
    if(guard){
      // Gold shoots grow from each fold of the skirt. The roots and
      // tips remain registered to the folds at all animation phases.
      for(let j=0;j<8;j++){
        const u=.16+.095*j;
        const spine=points(12,t=>edge(u+.063*sin(t*PI),.922-t*(.113+.12*(j%2)),.0037));
        sweep(b,spine,t=>({w:.002+.004*sin(PI*t),d:.002}),gold,5);
      }
    }
  }
}

function mantle(b:MeshBuilder,bone:BoneSetter,L:HumanLook,close:boolean){
  const yoke=bone('cp1'),hem=bone('cp2');
  const blue=L.cape!,red=0x99233c;
  const cut=(s:number,u:number,t:number,inset=0)=>{
    const q=(.02+u*.98)*s;
    const length=.61+.11*sin(PI*u)-.154*u+.024*s;
    const open=t*t*.107+.006;
    const x=q*(.208+.09*t)+s*open*(1-u)+.009*sin(t*10);
    const z=-.136-.129*t+.080*q*q*(1-t)+.018*cos(u*13+t*2.4)-.025*sin(PI*t)+inset;
    const y=1.429-length*t+.014*cos(PI*6*u)*t+.018*sin(PI*u);
    return v(x,y,z);
  };
  for(const s of [-1,1]){
    b.bone=yoke;
    const fit=(u:number,t:number,d:number)=>{
      const p=cut(s,u,t,d);
      return {p,bone:p.y>1.0?yoke:hem};
    };
    // Cut separately so the contrasting satin lining falls into the
    // shadow of the hem as the cloak lifts, even over a gust.
    for(const front of [true,false]){
      const face=front?blue:red;
      patch(b,close?24:10,close?32:13,cloth(face,.28),(_i,_j,u,t)=>{
        const trim=t>.941||u<.057||u>.938;
        const shade=tint(face,.80+.144*t+.12*cos(u*13+t*2.4));
        return {...fit(u,t,front?0:.004),color:trim?mix(L.trim,face,.16):shade,ao:.75+.24*t};
      },false,front?s<0:s>0);
    }
    if(!close)continue;
    const stitch=(f:(t:number)=>[number,number],wide:number,paint=gold)=>{
      const tape=points(24,t=>fit(...f(t),-.0041));
      sweep(b,tape.map(a=>a.p),(_t,i)=>({w:wide,bone:tape[i].bone}),paint,4);
    };
    stitch(t=>[t,.984],.0044,glint);
    stitch(t=>[.091+.813*t,.894],.0027);
    stitch(t=>[.104,t*.896],.0027);
    stitch(t=>[.912,t*.895],.0027);
    // A rising wing is visible on each half, recessed toward the slit.
    stitch(t=>[.146+t*.70,.822-.367*t*t],.0048,glint);
    for(let i=0;i<6;i++){
      const n=i/6;
      const u=.16+.67*n, t=.81-.367*n*n;
      stitch(q=>[u+.164*sin(q*1.5),t-.244*q-.042*q*n],.005,i%2?enamel:gold);
      stitch(q=>[u+.04+.124*sin(q*1.5),t-.244*q-.042*q*n-.024*(1-q)],.0027);
    }
  }
}

/** Clothes have a second, easier read from the ordinary following view.
 * The sorting bag sits clear of the folded fan; the dispatches stick up
 * above the flap and the handles are hooked through the waistband. */
function sortingBag(b:MeshBuilder,bone:BoneSetter,L:HumanLook,close:boolean){
  const mail=L.outfit==='courier',guard=L.outfit==='warden';
  bone('hips');
  const w=mail?.115:.077;
  const centre=v(-.126,mail?.949:.943,-.117);
  const a=-2.48,cs=cos(a),sn=sin(a);
  const pos=(x:number,y:number,z:number)=>v(centre.x+cs*x+sn*z,centre.y+y-.108*x,centre.z-sn*x+cs*z);
  const hide=leather(mail?0x9a482c:guard?0x443143:0x874630);
  const welts=leather(0xbd7950);
  const xAt=(u:number)=>w*Math.sign(u)*Math.abs(u)**.57;
  const box=(t:number,j:number)=>{
    const q=cos(t),p=sin(t);
    const amount=[.76,.957,1,1.025,1,.98,.88][j];
    return pos(xAt(p)*amount,[-.103,-.096,-.088,-.021,.048,.069,.078][j],.026+.052*amount*Math.sign(q)*abs(q)**.48);
  };
  patch(b,close?28:12,6,hide,(_i,j,u)=>({p:box(u*TAU,j),color:j===1||j===4?0xbc6e3e:j===6?0x40202a:undefined}),true);
  for(const t of [0,1])patch(b,close?28:12,1,deep,(_i,j,u)=>({p:j?box(u*TAU,t*6):pos(0,t?.077:-.102,.027)}),true,!t);
  const flap=(u:number,t:number)=>{
    const half=u*2-1;
    return pos(w*half*.99,.082-.102*t+.019*half**2,.033+.067*sin(t*1.98)-.015*half**4);
  };
  patch(b,close?18:8,9,hide,(_i,_j,u,t)=>({p:flap(u,t),color:mix(guard?0x3b2744:0x9a4b2d,mail?0xff995f:0xc9885a,.46*t)}),false,true);
  sweep(b,points(20,t=>flap(t,1)),.0036,welts,5);
  for(const side of [-1,1]){
    const x=side*w*.79;
    piping(b,pos(.83*x,.119,-.033),pos(x,.163,.05),pos(x,.046,.084),.009,deep);
    const p=pos(x,.067,.078);
    ellipse(b,p.x,p.y,p.z,.0055,.0055,.0055,gold,7,5);
  }
  if(mail){
    for(let j=0;j<3;j++){
      const p=pos((j-1)*.034,.086+.011*j,.01+j*.009);
      b.push().translate(p.x,p.y,p.z).rotateY(a).rotateZ((j-1)*.19-.12);
      b.box(.133,.105,.006,cloth([0xecca9f,0xfef2b8,0xffedd5][j]));
      b.tri(v(-.064,.050,.0035),v(.063,.050,.0035),v(.002,.002,.0042),cloth(0xf5ce8d),true);
      stud(b,.002,.005,.0048,.012,leather(0xc32c23));
      b.pop();
    }
  }
  const clasp=pos(0,-.011,.097);
  // The outer brass eye accepts a keepsake. It stays on the pouch
  // when the player lends, sells or swaps the piece that hangs here.
  if(close){
    const p=pos(.061,.012,.086);
    sweep(b,[p,v(-.241,.955,-.168),v(-.246,.935,-.177),v(-.229,.917,-.183),pos(.061,-.035,.088)],.006,gold,6);
  }
  b.push().translate(clasp.x,clasp.y,clasp.z).rotateY(a).rotateZ(-.108);
  b.box(.027,.112,.009,deep,0,.002,-.002);
  b.torus(.016,.0038,6,15,gold,0,.006,.003);
  ellipse(b,0,.006,.004,.013,.013,.004,mail?leather(0xca382b):enamel);
  stud(b,0,.006,.009,.0042,glint);
  b.pop();
  if(close){
    for(let j=1;j<20;j++){
      const p=flap(j/20,.948);
      ellipse(b,p.x,p.y,p.z,.0018,.0018,.0018,cloth(0xffd391),5,3);
    }
  }
}

export function pilotGear(b:MeshBuilder,bone:BoneSetter,L:HumanLook,close:boolean){
  skirts(b,bone,L,close);
  sortingBag(b,bone,L,close);
  if(L.outfit==='warden')mantle(b,bone,L,close);
  if(!close)return;
  const mail=L.outfit==='courier',guard=L.outfit==='warden';
  bone('chest');
  // A proper folded strap adjuster. The old buckle was two bars.
  b.push().translate(.037,1.279,.16).rotateY(.08).rotateZ(-.53);
  for(const s of [-1,1]){
    b.box(.005,.048,.008,gold,.027*s,0,.002);
    b.box(.058,.006,.008,gold,0,.021*s,.002);
  }
  b.box(.058,.005,.012,glint,0,0,.002);
  b.pop();
  // The diagonal seam is the route into the bag. Keep the outer two
  // stay straps tucked under, over the belt, and into the bag mouth.
  for(const side of [-1,1]){
    const r=.148,rz=.12;
    for(const a of [.71,1.33,2.11]){
      const c=cos(a),s=sin(a);
      const x=side*r*s,z=rz*c;
      b.push().translate(x,1.002+.011*s*side,z).rotateY(side*a);
      b.box(.021,.086,.012,leather(guard?0x24314c:0x663729));
      stud(b,0,-.023,.006,.0037,glint);
      b.pop();
    }
    const base=side*.128;
    sweep(b,[v(.011,1.375,-.132),v(base*.66,1.349,-.114),v(base,1.266,-.09),v(.118*side,1.166,-.066),v(.097*side,1.02,-.088)],
      ()=>({w:mail?.021:.014,d:.005}),leather(guard?0x462637:0x78402c),7);
  }
  const p=v(.107,1.36,-.117);
  b.push().translate(p.x,p.y,p.z).rotateY(2.60);
  b.torus(.027,.004,6,18,gold);
  stud(b,0,0,.004,.018,mail?leather(0xbe352e):enamel);
  b.pop();
}


/** The shin guard and heel spur both face the outer edge of the board.
 * Leave the outsole completely clear for the articulated foot plant. */
export function pilotBoots(b:MeshBuilder,bone:BoneSetter,L:HumanLook,s:number){
  const guard=L.outfit==='warden',mail=L.outfit==='courier';
  const leatherTop=mail?0x993e2a:guard?0x223753:0x874129;
  const lining=mail?0xf4cc8c:guard?0xa83b37:0x23656a;
  const x=.105*s;
  bone(s>0?'shinL':'shinR');
  const side=(u:number,t:number,raise=0)=>{
    const a=.45+u*1.98;
    const y=.176+t*.191+.009*cos(9*u)*t+.022*abs(u-.43);
    const radius=.060+.019*t+raise;
    return v(x+s*radius*sin(a),y,(radius+.006)*cos(a)-.011*t);
  };
  patch(b,18,16,guard?metal(leatherTop):leather(leatherTop),(_i,_j,u,t)=>({
    p:side(u,t),color:t<.08||u<.058||u>.938?mix(L.boots,L.trim,.48):tint(leatherTop,.83+.16*sin(u*PI))}),false,s<0);
  for(let i=0;i<3;i++){
    for(const dir of [-1,1]){
      const stroke=points(9,t=>side(.502+t*.34*dir,.205+.19*i+.16*t*t,.003));
      sweep(b,stroke,t=>({w:.0012+.0039*sin(PI*t),d:.002}),i===1?gold:leather(mix(L.trim,leatherTop,.48)),5);
    }
  }
  const hinge=side(.50,.695,.005);
  b.push().translate(hinge.x,hinge.y,hinge.z).rotateY(s*1.443);
  b.torus(.016,.0035,6,15,gold);
  ellipse(b,0,0,.001,.013,.013,.006,guard?enamel:deep,10,6);
  stud(b,0,0,.007,.004,glint);
  b.pop();
  // Suede roll with a turned back corner and an enamel outer shield.
  const top=(u:number,t:number,raise=0)=>{
    const a=u*TAU;
    const r=.080+.005*sin(PI*t)+raise;
    const v0=Math.max(0,cos(a*s-.58));
    const y=.362+t*(.050+(guard?.052:.019)*v0**3)+.014*sin(a*s);
    return v(x+r*sin(a),y,(r+.006)*cos(a)-.005);
  };
  patch(b,32,9,leather(lining),(_i,j,u,t)=>({
    p:top(u,t),color:j===0||j===8?mix(L.trim,leatherTop,.43):j<5?leatherTop:lining}),true);
  sweep(b,points(33,t=>top(t,1)),.0038,guard?gold:leather(mix(lining,L.trim,.44)),5);
  const heel=leather(tint(L.boots,.84));
  bone(s>0?'footL':'footR');
  // The heel rides high on the dark welt. Keep its sides behind the laces.
  const toe=(u:number,t:number)=>{
    const a=(u-.5)*2.36;
    const y=.041+.031*t+.015*t*cos(a)**3;
    const r=.071-.017*t*t;
    return v(x+r*sin(a)+.006*s*cos(a),y,.053+(.14-.034*t*t)*cos(a));
  };
  patch(b,22,6,guard?metal(0x36516b):heel,(_i,j,u,t)=>({p:toe(u,t),color:j===1?0xc88b49:undefined}));
  sweep(b,points(22,t=>toe(t,.98)),.0034,guard?gold:leather(mix(L.trim,L.boots,.36)),5);
  const rear=(u:number,t:number)=>{
    const a=(.97+u*1.56);
    return v(x+(.071-t*.012)*s*sin(a),.041+t*(.036+.043*u),.053+.136*cos(a)-.037*t);
  };
  patch(b,16,6,heel,(_i,j,u,t)=>({p:rear(u,t),color:j>4?leatherTop:undefined}),false,s<0);
  sweep(b,points(16,t=>rear(t,.975)),.003,gold,4);
}


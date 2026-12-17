import { Vector3 } from 'three';
import { type MeshBuilder, type Paint } from '../../util/meshBuilder';
import { Rng,hashStr } from '../../util/rng';
import type { HumanLook } from '../humanoid';
import type { Features } from './profile';
import { cutHair, underCap, beard, peakedCap } from './locks';
import { pilotBand, pilotHair } from './pilotHair';
import { type BoneSetter, HAIR,LENS,TAU,arc,cloth,curve,ellipse,leather,loft,metal,mix,patch,piping,stud,sweep,tint,v } from './shape';

export function hairAndHeadwear(b:MeshBuilder,bone:BoneSetter,l:HumanLook,k:Features,close:boolean){
  const id=k.name;
  const head=bone('head');
  const trim=metal(mix(l.trim,0xb07738,.36));
  const line=metal(0xffdda2);
  const hide=leather(l.hatColor??0x753d29);
  const rng=new Rng(hashStr('fringe.'+id));
  const style=l.hairStyle??'short', hat=l.hat??'none';
  const hi=l.hair,mid=mix(hi,0x1f121e,.22);
  const hair:Paint={color:mid,finish:HAIR};
  const width=k.broad;
  const maxR=.114*width;
  const wild=style==='tuft', clipped=id==='oda'||id==='fenn'||id==='corwin';
  const thick=style==='long'||style==='tail';
  const peaked=hat==='cap'&&(id==='pim'||id==='fenn');
  const cover=hat==='helm'||hat==='hood'||hat==='cap'||hat==='tricorn'||hat==='straw';

  // A curved lock with a broad shoulder, a sharp tip and a ridge of
  // lighter fibres. Seams stay inside the next lock, away from the scalp.
  function lock(a:Vector3,c:Vector3,d:Vector3,w:number,plane:Vector3,base:number,edge=false){
    const sections=close?7:4;
    const path=curve(a,c,d,sections);
    const side=v().crossVectors(plane,v().subVectors(d,a)).normalize();
    const stroke=rng.range(.84,1.045);
    sweep(b,path,(t)=>({
      w:w*(.01+(.86+.25*Math.sin(4*t))*(1-Math.pow(t,1.93))),
      d:w*(.019+.55*(1-Math.pow(t,1.69))),
      color:tint(mix(base,hi,t*.65),stroke*(.84+.23*Math.sin(2.6*t)+t*.09)),
      ao:.73+.26*Math.sin(2.34*t),twist:(t-.5)*.28,
    }),hair,close?7:4,side);
    if(close&&edge){
      const thread=tint(mix(base,hi,.58),1.22);
      const ridge=path.map((p,j)=>{
        const u=j/sections;
        return p.clone().addScaledVector(plane,w*(.058+.51*(1-u**1.68))).addScaledVector(side,w*.24*(1-u));
      });
      sweep(b,ridge,t=>({w:w*(.006+.062*Math.sin(Math.PI*t)),d:.00049}),{color:thread,finish:HAIR},4,side);
    }
  }

  if(style!=='bald'){
    // Hairline cut away at the brow, longer over the nape. The tilted
    // crown and side part are visible even when the head fills 40 pixels.
    const capLevel=cover?.9:1;
    const bareTemple=id==='wick'||id==='bartleby'||id==='tam'||id==='pim';
    const outline=bareTemple?.043:(clipped?.035:0);
    const gathered=id==='maren'||id==='brisa'||id==='oda';
    const cut=gathered||bareTemple||clipped;
    const root=tint(mid,cut?(id==='brisa'?.67:.86):.63);
    patch(b,close?36:20,close?14:7,hair,(_i,_j,u,t)=>{
      const a=u*TAU,s=Math.sin(a),c=Math.cos(a),front=Math.max(0,c);
      const nape=gathered?1-front:0;
      const lower=1.487+.036*Math.abs(s)+.165*front**1.6+outline
        +nape*(id==='oda'?.012:.034)+(id==='maren'?.055*front**2:0);
      const minPhi=Math.asin(Math.max(-1,Math.min(.95,(lower-1.615)/.16)));
      const phi=minPhi+(1.566-minPhi)*t;
      const r=Math.cos(phi)*(1+.018*Math.sin(11*a+4*t))*(1-.087*nape*(1-t)**3);
      const x=maxR*s*r+.008*Math.sin(phi);
      const y=1.615+.166*Math.sin(phi)*capLevel;
      const z=-.011+.145*c*r;
      return {p:peaked?underCap(v(x,y,z),width):v(x,y,z),color:mix(root,hi,cut?.08+t*.75:t*.8),ao:.7+.26*t};
    },true);
    if(id==='warden')pilotHair(b,bone,l.hair,close);
    else if(!cutHair(b,l,k,close)) {
      const count=close?27:15;
      for(let j=0;j<count;j++){
        const t=j/(count-1);
        const a=.825+4.63*t+rng.range(-.07,.07),s=Math.sin(a),c=Math.cos(a);
        const normal=v(s,0,c);
        const y=1.513+.039*Math.abs(s)-(thick?.053:0)+rng.range(-.031,.023);
        const r=maxR*(wild?1.21:1.07);
        const kick=(wild?.04:.024)*rng.next();
        const x=(r+kick*.77)*s,z=-.021+(.132+kick)*c;
        const a0=v(s*maxR*.57,1.734,c*.077-.016);
        const c0=v(s*r*1.20,1.652,c*.165-.024);
        const end=v(x+.018*s,y,z-.016);
        if(wild)end.y+=rng.range(.0,.07);
        lock(a0,c0,end,(close?.024:.031)*rng.range(.80,1.13),normal,mid,j%3===0);
      }
      // Sideburns float forward of the ears, clear of the blink and gaze.
      for(const s of [-1,1]){
        lock(v(s*.061*width,1.716,.076),v(s*.111*width,1.632,.055),
          v(s*.084*width,1.539,.046),.016,v(s*.8,0,.6),hi,true);
        if(close)lock(v(.066*s*width,1.671,.093),v(.088*s*width,1.615,.061),
          v(.077*s*width,1.57,.069),.0064,v(s*.75,0,.64),hi);
      }
      const bangs=wild?12:9;
      for(let i=0;i<bangs;i++){
        const u=i/(bangs-1),x=(u-.5)*.186*width;
        const z=.126-.041*(2*u-1)**2;
        const sy=1.631;
        const y=sy+.028*Math.sin(Math.PI*u)+.022*Math.sin(9*u+1)+rng.range(-.007,.01);
        const end=v(x,y,z+.008);
        const a=v(x*.27+.017,1.737,.054);
        const m=v(x*.91+.037,1.684+rng.range(-.013,.022),z+.032);
        lock(a,m,end,.018*rng.range(.78,1.22),v(0,0,1),hi,i%2===0);
      }
      if(!cover){
        const n=wild?17:10;
        for(let i=0;i<n;i++){
          const a=i*TAU/n,s=Math.sin(a),c=Math.cos(a);
          const q=rng.next(),r=wild?.102+.048*q:.081+.022*q;
          const root=v(s*.04,1.694,c*.045);
          const peak=v(.03+s*r,1.8+(wild?.063:.021)*q,.01+c*.097);
          const e=v(s*r+.042,1.724+(wild?.084:.033)*q,c*r-.045);
          lock(root,peak,e,wild?.023:.02,v(s*.51,.78,c*.48),hi,i%3===0);
        }
        if(close){
          for(let i=0;i<7;i++){
            const r=rng.range(-1,1);
            const top=1.784+rng.next()*(wild?.064:.025);
            lock(v(r*.040,1.737,.039),v(r*.08+.041,top+.018,-.006),v(r*.094+.032,top,-.051),.003,v(0,1,0),hi);
          }
        }
      }
    }
    if(style==='bun'){
      ellipse(b,.01,1.708,-.117,.071,.076,.068,hair,16,10);
      for(let n=0;n<(close?9:5);n++){
        const a=n*.825;
        b.push().translate(.01,1.704,-.116).rotateY(a).rotateX(a*.51)
          .torus(.059,.012,6,14,{color:tint(hi,.72+.29*rng.next()),finish:HAIR}).pop();
      }
      b.pole(v(-.113,1.684,-.126),v(.102,1.743,-.128),.0038,7,trim);
      stud(b,.112,1.747,-.128,.011,metal(l.trim));
    }
    if(thick){
      b.bone=bone('hair');
      const braid=style==='tail';
      const length=braid?.35:.5;
      for(let i=0;i<(close?11:6);i++){
        const a=TAU*i/(close?11:6);
        const x=Math.sin(a),z=Math.cos(a);
        const at=braid?v(.018*x,1.693,-.124):v(.078*x,1.685,-.095+.023*z);
        const turn=v((braid?.09:.148)*x,1.553,-.234+.061*z);
        const end=v(.065+(braid?.073:.135)*x,1.65-length+rng.range(-.061,.048),-.238+.051*z);
        lock(at,turn,end,braid?.021:.036,v(x,0,z),mid,i%2===0);
      }
      if(braid){
        b.push().translate(0,1.682,-.142).rotateX(-.51).torus(.034,.0085,7,13,trim).pop();
      }
    }
    b.bone=head;
  }
  if(l.beard!==undefined){
    if(id==='corwin'||id==='fenn')beard(b,k,l.beard,close);
    else {
      const white=l.beard;
      for(const s of [-1,1])for(let j=0;j<(close?8:5);j++){
        const t=j/(close?7:4),x=s*(.005+.078*t);
        const z=.082-.073*t*t;
        const drop=(id==='grask'?.103:.074)*(1-t*.58);
        const a=v(x,1.535+.041*t*t,z);
        const m=v(x,1.465+.043*t*t,z+.061);
        const end=v(x*.81,1.497-drop+.072*t*t,z+.02);
        lock(a,m,end,.021,v(0,0,1),white,j%2===0);
      }
      for(const s of [-1,1])lock(v(0,1.556,.109),v(.035*s,1.548,.137),v(.058*s,1.515,.091),.011,v(0,0,1),white,true);
    }
    if(id==='corwin'){
      b.cyl(.028,.029,.018,10,trim,0,1.381,.115);
      b.cyl(.025,.025,.019,10,hide,0,1.361,.11);
    }
  }

  if(hat==='tricorn'){
    const felt=cloth(l.hatColor??0x50333e);
    loft(b,[[1.688,.127,.143],[1.704,.134,.145],[1.807,.118,.128],[1.833,.10,.11],[1.838,.01,.01]],24,felt);
    if(id==='corwin'||id==='jory')patch(b,36,5,felt,(_i,_j,u,t)=>{
      const a=u*TAU;
      const fold=.5+.5*Math.cos(3*a);
      const q=.133+t*(.032+.095*fold);
      return {p:v(q*Math.sin(a),1.697-.028*Math.sin(Math.PI*t)+t*t*(.039+.10*(1-fold)),q*Math.cos(a)),color:t>=.99?l.trim:l.hatColor};
    },true,true);
    if(id==='corwin'||id==='jory')for(const s of [-1,1])piping(b,v(.095*s,1.763,.085),v(s*.202,1.994,-.063),v(s*.252,1.866,-.239),.009,cloth(l.trim));
  } else if(hat==='straw'){
    const straw=cloth(0xc58a46);
    loft(b,[[1.659,.254,.263],[1.671,.248,.26],[1.712,.125,.14],[1.812,.066,.073],[1.82,.006,.006]],28,straw);
    for(let i=0;i<9;i++)b.ring(.133+i*.014,.0029,4,32,i%2?straw:cloth(0xeecc7b),0,1.709-i*.005);
    b.ring(.128,.011,6,24,cloth(l.hatColor??l.trim),0,1.72);
  } else if(hat==='hood'){
    const fabric=cloth(l.hatColor??l.top);
    patch(b,32,12,fabric,(_i,_j,u,t)=>{
      const a=.82+(TAU-1.64)*u, r=.171-.018*Math.sin(Math.PI*t)-.115*t**8;
      return {p:v(r*Math.sin(a),1.396+t*.422,-.035+r*1.31*Math.cos(a)),color:(u<.04||u>.96)?l.trim:l.hatColor};
    });
    ellipse(b,0,1.756,-.02,.14,.086,.19,fabric);
  } else if(peaked){
    peakedCap(b,k,l.hatColor??l.top,l.trim,close);
  } else if(hat==='helm'||hat==='cap'||hat==='bandana'){
    const base=hat==='helm'?metal(l.hatColor??0x6d5566):cloth(l.hatColor??l.top);
    loft(b,[[1.661,maxR*1.06,.143],[1.678,maxR*1.11,.146],[1.734,maxR*1.06,.133],[1.792,.082,.085],[1.801,.004,.004]],24,base);
    if(hat==='cap'){
      b.ring(.133*width,.012,6,28,hide,0,1.681,0);
      stud(b,0,1.712,.134,.0145,line);
    }
    if(hat==='cap')ellipse(b,0,1.686,.11,.124,.011,.102,base,22,7);
    if(hat==='helm')b.torus(.054,.012,6,20,trim,0,1.749,.116);
  }

  // Padded headset. The straps have return tabs, the goggles have two
  // cylindrical brass walls and a tinted convex lens with a reflected sky.
  const glasses=id==='wick';
  if(l.goggles||hat==='aviator'){
    if(id==='warden')pilotBand(b,l.hatColor??0x9a6240,close);
    const fy=glasses?1.609:1.709;
    const fr=(glasses?.031:.037)*width;
    for(const s of [-1,1]){
      b.bone=head;
      const x=s*(glasses?.044:.049)*width;
      if(!glasses&&id!=='warden'){
        sweep(b,curve(v(s*.064*width,fy,.112),v(s*.164*width,fy-.01,.044),v(s*.114*width,fy-.038,-.039)),
          ()=>({w:.021,d:.009}),hide,8,v(0,1,0));
        sweep(b,curve(v(s*.114*width,fy-.038,-.039),v(s*.114*width,fy-.082,-.163),v(0,fy-.092,-.159)),
          ()=>({w:.021,d:.008}),hide,8,v(0,1,0));
      }
      if(hat==='aviator'){
        ellipse(b,s*.114*width,1.597,-.003,.027,.054,.041,leather(0x40232a));
        b.push().translate(s*(id==='warden'?.146:.129)*width,1.602,-.002).rotateY(s*1.57);
        b.torus(.030,.005,7,16,trim);
        ellipse(b,0,0,.002,.028,.028,.014,hide);
        stud(b,0,0,.017,.009,trim);
        b.pop();
        if(id!=='warden')b.pole(v(s*.121,1.631,-.021),v(s*.118,1.69,-.084),.006,6,trim);
      }
      b.push().translate(x,fy,glasses?.128:id==='warden'?.136:.122).rotateY(s*.29).rotateX(glasses?0:-.34);
      if(!glasses){
        b.torus(fr,.0086,7,close?24:14,hide,0,0,-.01);
        ellipse(b,0,0,-.003,fr,fr,.018,{color:0x123e50,finish:LENS},close?20:10,9);
      }
      b.torus(fr,glasses?.0027:.005,6,close?26:15,trim,0,0,.008);
      if(close&&!glasses){
        b.torus(fr*.878,.0017,5,24,line,0,0,.0094);
        for(let j=0;j<6;j++)stud(b,fr*Math.sin(j*TAU/6),fr*Math.cos(j*TAU/6),.013,.0022,line);
      }
      b.pop();
      if(id==='tam'||(id==='jory'&&s===1)){
        const a=v(s*.119,1.537,-.071),end=v(s*.128,1.729,-.044);
        b.pole(a,end,.0056,6,cloth(0xfbb02c));
        b.pole(end,end.clone().add(v(0,.025,.003)),.0057,6,leather(0xe9cd94),.0004);
        stud(b,end.x,end.y+.024,end.z+.003,.0017,metal(0x222333));
      }
    }
    piping(b,v(-.02,fy,.142),v(0,fy+.015,.16),v(.02,fy,.142),glasses?.0027:.0051,trim);
    if(!glasses&&hat!=='aviator'){
      stud(b,0,fy-.092,-.162,.013,trim);
    }
  }
  b.bone=head;
}

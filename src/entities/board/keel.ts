import { MeshBuilder } from '../../util/meshBuilder';
import { cloth, curve, ellipse, metal, mix, patch, sweep, TAU, v } from '../people/shape';
import { brassDark, enamel, ivory, lamp, lin, type Profile, sides } from './profile';

/** A glowglass spine held off the underside with hoops. Its light reads
 * between the brass collars in profile. The hub sits inside the rear lip. */
export function mountKeel(b:MeshBuilder,p:Profile){
  const {style:{trim,glow,deck},hull,gale,plank,kite,dark}=p;
  const bronze=metal(brassDark),rim=metal(trim),cover=enamel(dark);
  const path=Array.from({length:24},(_,i)=>v(0,-.11+.076*(i/23)**2,-.777+i*.065));
  sweep(b,path,t=>({w:.074*(1-.68*t**3),d:.066*(1-.57*t**3)}),lamp(glow,1.77),16);
  for(const sign of sides){
    const rail=path.map((a,i)=>v(sign*(.065+.027*Math.sin(i/23*Math.PI))*(1-.57*(i/23)**3),a.y+.018,a.z));
    sweep(b,rail,t=>({w:.022*(1-.67*t**5),d:.039,twist:sign*.35,color:mix(deck[0],dark,.67-.55*t)}),cover,10);
    sweep(b,rail.map(a=>v(a.x*1.183,a.y-.026,a.z)),.007,rim,5);
    const spar=path.slice(1,21).map((a,i)=>v(sign*(.115+.042*Math.sin(i/19*Math.PI)),a.y+.048,a.z));
    sweep(b,spar,t=>({w:Math.max(.003,.029*Math.sin(Math.PI*t)),d:.02,color:t<.1||t>.89?trim:deck[0]}),cover,8);
    sweep(b,spar.slice(2,-3).map(a=>v(a.x+sign*.018,a.y-.012,a.z)),.006,lamp(glow,1.75),5);
  }
  const pattern=plank?[.05,.20,.57,.78,.91]:[.03,.15,.30,.53,.68,.81,.92];
  for(const t of pattern){
    const z=lin(-.777,.718,t),y=-.11+.076*t*t,r=.086*(1-.55*t**3);
    b.torus(r,.013,6,18,bronze,0,y,z);
    b.torus(r+.006,.009,6,18,rim,0,y,z-.009);
    b.box(r*2+.019,.044,.04,bronze,0,y+.045,z);
    for(const sign of sides){
      b.pole(v(sign*r,y,z),v(sign*r*1.86,-.035,z+.043),.012,5,rim,.015);
    }
  }
  b.torus(.103,.012,7,24,rim,0,-.106,-.778);
  b.torus(.087,.012,6,24,cover,0,-.106,-.785);
  ellipse(b,0,-.106,-.78,.071,.071,.049,lamp(glow,3),12,10);
  for(const s of sides){
    const q=curve(v(s*.094,-.061,.286),v(s*.128,-.16,.53),v(0,p.rise(.871)-.017,.892),12);
    sweep(b,q,t=>({w:.032*(1-t*.91),d:.017*(1+.16*Math.sin(t*Math.PI))}),rim,9);
    const upper=curve(v(s*.107,-.065,.412),v(s*.184,-.157,.646),v(s*.034,p.rise(.862)-.043,.847),11);
    sweep(b,upper,t=>({w:.019*Math.sin(t*Math.PI)+.002,d:.012}),enamel(deck[1]),8);
    if(gale){
      // Open porcelain pinions with light between their vanes.
      for(let k=0;k<4;k++){
        const z=-.22-.129*k;
        const wing=curve(v(s*.13,-.07,z),v(s*(.307+.017*k),-.015,z-.114),v(s*(.395-.017*k),.05+.031*k,z-.33),14);
        sweep(b,wing,t=>({w:.049*Math.sin(Math.PI*t)**.69+.001,d:.021*(1-t*.85),
          color:t>.82?trim:mix(deck[1],ivory,t),twist:-s*(.38+1.32*t)}),enamel(deck[1]),10,v(0,0,1));
        sweep(b,wing.map(a=>v(a.x,.017+a.y,a.z)),t=>({w:.008*(1-.87*t)}),lamp(glow,1.33),6);
      }
    }
  }
  if(kite) silkBow(b,p);
  if(hull==='swift')for(const s of sides){
    const rail=curve(v(s*.235,.011,.096),v(s*.313,-.064,-.253),v(s*.351,.055,-.875),17);
    sweep(b,rail,t=>({w:.042*(1-.9*t**3),d:.028*(1-.85*t**3),twist:.52*s,
      color:t>.81?trim:t<.19?dark:deck[1]}),enamel(deck[0]),10);
    sweep(b,rail.map(a=>v(a.x,a.y+.018,a.z)),.005,rim,5);
    b.beam(v(s*.18,-.025,-.485),v(s*.298,-.018,-.467),.02,rim);
  }
}

function silkBow(b:MeshBuilder,p:Profile){
  const {style:{trim,sail,deck},dark}=p;
  const brass=metal(trim);
  for(const s of sides){
    const at=(u:number,t:number)=>{
      const billow=Math.sin(Math.PI*u);
      const z=lin(.33,1.061,u)-(.24-.211*u)*t+.043*billow*t;
      return v(s*lin(.129-.078*u,.513-.454*u,t),
        p.rise(z)-.045-(1-u)*(.082-.069*t)-.083*billow*(1-.32*t)+.0048*Math.sin(18.8*t),z);
    };
    patch(b,12,20,cloth(sail,.62),(i,j,u,t)=>{
      const h=Math.abs(.4+.24*t-u);
      const ink=j===0||j===20||i===0||i===12?dark:i===1||j===19?trim:
        h<.056?ivory:h<.139?deck[0]:h>.21?sail:deck[1];
      return {p:at(u,t),color:ink,ao:.74+.26*t};
    },false,s<0);
    for(const t of [0,.5,1]){
      const rail=Array.from({length:13},(_,i)=>at(i/12,t));
      sweep(b,rail,t===.5?.0046:.011,brass,6);
    }
    const tip=at(0,1);
    b.sphere(.024,8,5,brass,tip.x,tip.y,tip.z);
    b.pole(tip,v(s*.205,-.026,-.364),.004,4,cloth(ivory));
    b.pole(tip,at(0,0),.009,6,brass);
  }
}

/** Spin about +Z. The spacing is deliberately uneven so it reads at speed. */
export function turbine(p:Profile){
  const {style:{trim,glow},dark,gale,plank}=p;
  const b=new MeshBuilder(),n=gale?7:plank?3:5;
  const radius=gale?.132:plank?.095:.105;
  for(let i=0;i<n;i++){
    const a=TAU*i/n;
    const at=(t:number,w:number)=>{
      const angle=a+t*.57+w*.18*Math.sin(Math.PI*t);
      return v(radius*t*Math.sin(angle),radius*t*Math.cos(angle),-.017*t+.008*w);
    };
    patch(b,4,9,metal(trim),(j,_k,u,t)=>({
      p:at(t,2*u-1),color:j===0?brassDark:j===1?ivory:j===4?dark:trim,
    }));
    const spot=at(.85,0);
    b.sphere(.0072,6,4,lamp(glow,2.7),spot.x,spot.y,spot.z-.004);
  }
  b.torus(.029,.007,7,15,metal(trim));
  b.sphere(.019,8,6,lamp(glow,2.7));
  if(gale)b.torus(radius+.003,.008,6,25,metal(trim));
  return b;
}

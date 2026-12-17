/** Small paintings on Tam's fans, projected onto the folds of real cloth.
 * A wing from the Underbloom and a leaf from the whale are shaped as well
 * as printed. Each of the less common finds carries its source with it. */
import type { Vector3 } from 'three';
import type { MeshBuilder, Paint } from '../util/meshBuilder';
import { cloth, metal, mix, patch, sweep } from './people/shape';
import type { FanStyle } from './weapons';

const {sin,cos,PI}=Math;
const gold=metal(0xf4ba61),ivory=cloth(0xffefbe),ruby=cloth(0xd73e28);
type Project=(x:number,y:number,offset?:number)=>Vector3;
type Path=(t:number)=>[number,number];
export function landscape(b:MeshBuilder,side:number,at:Project,S:FanStyle,hem:number,glow:Paint){
  const ink=cloth(hem),shadow=cloth(0x241939);
  const stroke=(fn:Path,w:number,tone:Paint,rise=.013,count=23)=>{
    const path=Array.from({length:count+1},(_,j)=>at(...fn(j/count),rise));
    sweep(b,path,t=>({w:w*Math.sin(.22+t*2.7)**.66,d:Math.min(w,.0021)}),tone,4);
  };
  const disc=(cx:number,cy:number,rx:number,ry:number,paint:Paint,rise=.009,slant=0)=>{
    patch(b,19,6,paint,(_i,_j,u,t)=>{
      const f=2*u-1,dy=Math.sqrt(Math.max(0,1-f*f))*(2*t-1)*ry;
      return {p:at(cx+rx*f,cy+dy+slant*rx*f,rise)};
    },false,side<0);
  };
  const leaf=(x:number,y:number,dx:number,dy:number,w:number,color:number,raise=.011)=>{
    const span=Math.max(.001,Math.hypot(dx,dy)),nx=-dy/span,ny=dx/span;
    patch(b,4,12,cloth(color),(_i,_j,u,t)=>{
      const q=w*(2*u-1)*sin(PI*t)**.66;
      const q2=q+w*.41*sin(PI*t);
      return {p:at(x+t*dx+q2*nx,y+t*dy+q2*ny,raise),color:u<.5?color:mix(color,0xffdf79,.28)};
    },false,side>0);
    stroke(t=>[x+t*dx,y+t*dy+w*.39*sin(t*PI)],.0025,gold,raise+.002,8);
  };
  const bell=(cx:number,y:number,size:number,col:Paint)=>{
    patch(b,17,10,col,(_i,_j,u,t)=>{
      const x=(u-.5)*size*(.47+.46*(1-t)**4+.15*(1-t**6));
      return {p:at(cx+x,y+t*size*.87,.009)};
    },false,side<0);
    disc(cx,y,size*.57,size*.067,gold,.011);
    disc(cx,y-.042,size*.119,size*.122,col);
    stroke(t=>[cx-size*(.45-t*.90),y+.040+.005*sin(PI*t)],.0042,gold);
  };
  if(S.print==='orchard'){
    // A single arching orchard branch. Carry its flower, fruit and pip.
    stroke(t=>[-.71+t*1.37,.42+.236*sin(PI*.91*t)+.044*sin(13*t)],.011,ink);
    for(const [x,y,w] of [[-.48,.53,.083],[.055,.495,.112],[.442,.546,.065]]){
      stroke(t=>[x-.037+.038*t,y+.16-t*.126],.005,ink);
      disc(x-w*.30,y,w*.77,w,ruby,.014,.22);
      disc(x+w*.30,y,w*.77,w,cloth(0xc62f25),.015,-.22);
      disc(x-.023,y+.037,.015,.025,ivory,.017,.54);
      leaf(x,y+w*.88,.114,.071,.033,0x145b3d,.017);
    }
    for(let j=0;j<5;j++){
      const a=j*1.257;
      disc(-.238+.056*cos(a),.730+.055*sin(a),.037,.036,ivory);
    }
    disc(-.238,.73,.027,.024,gold,.014);
  }else if(S.print==='horn'){
    disc(0,.577,.149,.178,ivory);
    for(const d of [-1,1]){
      const curl:Path=t=>[d*(.297+(.21-.142*t)*cos(t*PI*1.98+2.36)),.589+(.185-.16*t)*sin(t*PI*1.98+2.36)];
      stroke(curl,.057,ink,.011,46);
      stroke(curl,.029,ivory,.018,46);
      for(let j=0;j<8;j++){
        const t=j*.086+.082,[x,y]=curl(t);
        const a=t*PI*1.98+2.36;
        stroke(q=>[x+.078*(q-.5)*cos(a)*d,y+.078*(q-.5)*sin(a)],.0038,gold,.022,5);
      }
      disc(d*.075,.615,.031,.013,shadow,.022,.32*d);
    }
    disc(0,.50,.044,.03,ink,.022);
  }else if(S.print==='lantern'){
    for(const [x,y,w] of [[-.48,.46,.112],[.0,.55,.184],[.50,.502,.133]]){
      stroke(t=>[x,y+.25*t],.005,gold);
      disc(x,y,w,w*.87,ruby);
      for(let j=-3;j<=3;j++){
        stroke(t=>[x+(j/3)*w*cos((t-.5)*2.13),y+(t-.5)*1.44*w],.0047,gold,.014,15);
      }
      disc(x,y,.37*w,.6*w,glow,.015);
      for(const d of [-1,1])disc(x,y+.78*w*d,.71*w,.108*w,ink,.016);
      stroke(t=>[x-.043*t,y-.88*w-.12*t],.009,gold,.014);
    }
  }else if(S.print==='moss'){
    for(let j=-3;j<=3;j++){
      const a=.286*j;
      const x=sin(a),y=cos(a);
      leaf(.36*x,.36*y,.487*x,.487*y,.09,j%2?0x27823c:0x19715b);
      for(let k=0;k<3;k++){
        const r=.514+k*.084;
        stroke(t=>[x*(r+t*.052)+y*.063*t,y*(r+t*.052)-x*.063*t],.003,glow,.014,7);
      }
    }
    // Mossback's arched spine and the split fluke breaking the clouds.
    stroke(t=>[-.47+.93*t,.461+.093*sin(t*PI)+.043*cos(11*t)],.026,shadow,.015,46);
    for(const d of [-1,1])leaf(.375,.488,.162*d,.101,.04,0x194564,.021);
    disc(-.27,.55,.018,.015,ivory,.020);
  }else if(S.print==='bellsong'){
    for(const d of [-1,1]){
      for(let j=0;j<3;j++)stroke(t=>[d*(.21+.52*t),.581+.041*j-.099*t+.048*sin(t*6+.2*j)],.0049,j===0?glow:gold);
      bell(d*.384,.449,.154,ink);
    }
    bell(0,.416,.348,metal(0xfcbe46));
    disc(0,.590,.042,.051,glow,.017);
  }else if(S.print==='moth'){
    for(const d of [-1,1]){
      for(const [x,y,h] of [[.236,.62,.16],[.532,.50,.113]]){
        disc(x*d,y,h,h*.87,shadow,.008,.38*d);
        disc(x*d,y,h*.81,h*.7,glow,.012,.38*d);
        disc((x+.012)*d,y+.015,h*.66,h*.64,ink,.015,.36*d);
        disc((x+.031)*d,y+.053,h*.215,h*.19,ivory,.019,.36*d);
      }
      for(let j=0;j<5;j++){
        const a=j*.41+.56;
        disc(d*(.245+.17*cos(a)),.584+.21*sin(a),.012,.014,gold,.019);
      }
      stroke(t=>[d*.125*t,.627+.18*t-.018*cos(5*t)],.0058,glow,.018);
    }
    disc(0,.521,.028,.163,gold);
  }else if(S.print==='crow'){
    for(const d of [-1,1]){
      for(let j=0;j<6;j++){
        const r=.772-j*.071,a=.688-.058*j;
        leaf(d*.087,.46+.027*j,d*r,a-.51,.040,0x202546,.01+.0012*j);
      }
      stroke(t=>[d*.023+t*.708*d,.594+.092*sin(PI*t)+.11*t],.012,glow,.022);
      disc(d*.093,.569,.038,.016,glow,.021,.41*d);
    }
    leaf(0,.621,0,-.225,.08,0xf5a14b,.026);
  }else if(S.print==='heights'){
    for(const [j,hue] of [0x79d7e8,0xf7c66b,0xad9ff5].entries()){
      const x=(j-1)*.381;
      const top=j===1?.833:.697;
      for(let k=0;k<4;k++){
        const y=.432+.063*k;
        const span=.167-k*.026;
        stroke(t=>[x+span*(2*t-1),y+.054*(1-Math.abs(2*t-1))],.012,ink,.013);
      }
      stroke(t=>[x,.366+(top-.35)*t],.007,metal(hue),.018);
      disc(x,top,.049,.05,metal(hue),.019);
      disc(x,top,.025,.026,glow,.021);
    }
  }
}


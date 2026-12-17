/** A hawk from Suli's camp, with a crisp folded keel, two independently
 * pleated fans and a bridle. Nose towards +Z, crown towards +Y. */
import { Vector3 } from 'three';
import { KIND, type MeshBuilder, type Paint } from '../util/meshBuilder';

const v=(x:number,y:number,z:number)=>new Vector3(x,y,z);
const ink:Paint={color:0x34253a,finish:16};
const brass:Paint={color:[0xd26d28,0xffd766],kind:KIND.metal};
const ivory:Paint={color:0xffefbe,finish:16,sss:.64};
const crest:Paint={color:0xffab34,sss:.48,finish:16};
const iris:Paint={color:0x88f9ee,kind:KIND.glow,emissive:1.8};
const red:Paint={color:0xe33620,sss:.67,finish:16};
const {sin,cos,PI}=Math;

export function foldHawk(b:MeshBuilder,weave:number) {
  const body=weave===1?red:weave===2?crest:ivory;
  const lapel:Paint={color:weave===1?0x98233a:weave===2?0xb44919:0xf4b371,sss:.58,finish:16};
  const stripe=weave===1?ivory:red;
  const tip=v(0,.016,.378),chin=v(0,-.053,.18),nape=v(0,.072,.138);
  const keel=v(0,-.062,-.128),pin=v(0,.034,-.239);
  for(const s of [-1,1]){
    const jowl=v(s*.041,.027,.244),brow=v(s*.046,.046,.189);
    const root=v(s*.069,.018,.133),hip=v(s*.041,.039,-.137);
    b.tri(tip,jowl,nape,brass);
    b.tri(tip,jowl,chin,ink);
    b.tri(jowl,nape,root,body);
    b.tri(jowl,root,chin,lapel);
    b.tri(root,nape,hip,body);
    b.tri(root,hip,keel,lapel);
    b.tri(root,keel,chin,ink);
    b.tri(hip,nape,pin,lapel);
    b.tri(hip,keel,pin,body);
    b.tri(v(.033*s,.053,.236),brow,v(s*.061,.04,.11),ink);
    b.blob(.006,.016,.023,1,ink,.049*s,.026,.21);
    b.blob(.0055,.01,.013,1,iris,.054*s,.026,.215);
    b.tri(v(s*.016,.06,.157),v(s*.109,.091,.012),v(.043*s,.048,.119),stripe);
    // One batten follows the leading edge. The flights below it
    // taper to individual points, each folded on the centre crease.
    function wing(u:number,q:number) {
      const w=u*u;
      const x=.046+.423*u+.087*w*q;
      const y=.032+.071*sin(u*PI*.82)+.037*u+.033*sin(q*PI)-.094*w*q;
      const z=.179-.082*u-.201*w-q*(.302-.11*u);
      return v(s*x,y,z);
    }
    const flutes=8;
    for(let j=0;j<flutes;j++){
      const u=j/flutes,U=(j+1)/flutes;
      const row=[0,.056,.102,.171,.395,.451,.557,.678];
      const colors=[ink,crest,stripe,body,lapel,body,weave===2?ink:lapel];
      for(let r=0;r<row.length-1;r++){
        const a=wing(u,row[r]),b0=wing(U,row[r]),c=wing(U,row[r+1]),d=wing(u,row[r+1]);
        b.quad(a,b0,c,d,colors[r]);
      }
      const x=wing(u,.678),y=wing(U,.678),mid=wing((u+U)*.5,.665);
      mid.y+=.014;
      const end=wing(U-.024,.967+.104*sin(u*5.7)+.05*Number(j%2===0));
      const inset=mid.clone().lerp(end,.743);
      b.tri(x,mid,inset,body);
      b.tri(y,mid,inset,lapel);
      b.tri(y,inset,end,ink);
      b.tri(x,inset,end,stripe);
    }
    // The eye is dyed through both faces of each wing.
    for(const side of [-1,1]){
      const co=(u:number,q:number,h:number)=>{
        const p=wing(u,q);p.y+=h*side;return p;
      };
      const disk=(radius:number,h:number,paint:Paint,du=0,dq=0)=>{
        const pt=(i:number)=>co(.54+du+cos(i*PI/10)*radius,.285+dq+sin(i*PI/10)*radius*1.67,h);
        for(let i=0;i<20;i++)b.tri(co(.54+du,.285+dq,h),pt(i),pt(i+1),paint);
      };
      disk(.104,.005,ink);disk(.086,.006,crest);disk(.057,.007,ink);
      disk(.024,.008,ivory,-.019,-.024);
    }
    const down=v(s*.138,.023,-.416),bend=v(s*.083,.062,-.278);
    const notch=v(s*.029,.047,-.389);
    b.tri(hip,bend,keel,ink);
    b.tri(hip,down,bend,stripe);
    b.tri(bend,down,notch,body);
    b.tri(bend,notch,pin,lapel);
    b.tri(keel,pin,bend,body);
    b.pole(v(.036*s,.011,-.126),v(.01*s,-.052,.083),.0026,5,brass);
  }
  b.torus(.015,.0034,6,15,brass,0,-.053,.077);
  b.pole(nape,v(0,.066,-.047),.006,7,brass,.003);
  b.blob(.016,.012,.021,1,iris,0,.079,.134);
}

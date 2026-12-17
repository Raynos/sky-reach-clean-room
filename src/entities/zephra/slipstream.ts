import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh,
  ShaderMaterial, Vector3, type Bone,
} from 'three';
import type { Rig } from '../rig';
import { wings } from './body';
import { S } from './plumes';

const count=40, stride=1/34;
const now=new Vector3(),sample=new Vector3(),delta=new Vector3();
const vertex=/* glsl */ `
  attribute vec3 along;
  attribute vec3 strip;
  varying vec3 ink;
  varying float clearEye;
  void main(){
    vec3 p=(viewMatrix*vec4(position,1.)).xyz;
    vec3 d=mat3(viewMatrix)*along;
    vec3 axis=cross(p,d);
    axis*=inversesqrt(max(1.e-6,dot(axis,axis)));
    float t=strip.y;
    float w=(.63+.31*sin(t*3.14))*(1.-.691*t)*strip.z;
    p+=axis*w*strip.x;
    gl_Position=projectionMatrix*vec4(p,1.);
    ink=strip;
    clearEye=smoothstep(1.91,6.75,-p.z);
  }`;

const fragment=/* glsl */ `
  uniform float clock;
  uniform float opacity;
  varying vec3 ink;
  varying float clearEye;
  void main(){
    float t=ink.y;
    float wave=sin(t*27.-5.*clock+7.*ink.z);
    float axis=ink.x-wave*t*.28;
    float stripe=exp(-118.*axis*axis);
    float split=axis-.426-.14*wave;
    float torn=sin(76.*t+22.*ink.x-11.*clock)*.24+sin(31.*t-clock*9.)*.38+.51;
    float gilt=exp(-220.*split*split)*smoothstep(.08,.63,torn);
    float foam=exp(-3.73*axis*axis);
    float taper=(1.-smoothstep(.14,1.,t))*smoothstep(0.,.054,t);
    float a=(.62*stripe+.33*foam+.86*gilt)*taper;
    vec3 col=mix(vec3(.029,.854,1.32),vec3(1.14,1.63,1.55),stripe);
    col=mix(col,vec3(1.96,1.12,.282),min(1.,gilt*2.));
    gl_FragColor=vec4(col,opacity*clearEye*min(.93,a));
  }`;

// The tip pivots are authored in the same body coordinates as the
// individual vanes. Use the end of the first primary on each fin.
function quill(body:Rig,rank:number,sign:number){
  const scale=[1,.681,.421][rank];
  const tip=body.bone('tip'+rank+'/'+sign);
  const end=new Vector3(sign*(9.701*scale-[3.94,2.58,1.77][rank]),2.784*scale+.22-.43,
    1.24+(-5.51+(sign<0?9.061*.362:0))*scale);
  return new Print(tip,end,scale);
}

class Print {
  private last=new Vector3();
  private history=Array.from({length:count},()=>new Vector3());
  private head=-1;
  private carried=0;
  constructor(private tip:Bone,private end:Vector3,readonly size:number){}

  trace(dt:number,i:number,pt:BufferAttribute,axis:BufferAttribute){
    this.tip.localToWorld(now.copy(this.end));
    if(this.head<0||dt>.4){
      this.head=this.carried=0;
      for(const p of this.history)p.copy(now);
      this.last.copy(now);
    }
    let at=stride-this.carried;
    for(;at<=dt;at+=stride){
      this.head=(this.head+1)%count;
      this.history[this.head].lerpVectors(this.last,now,at/dt);
    }
    this.carried=stride-at+dt;
    this.last.copy(now);
    const u=this.carried/stride;
    for(let k=0;k<count;k++){
      const a=this.history[(this.head-k+count)%count];
      const b=this.history[(this.head-k+1+count)%count];
      if(k===0)sample.copy(now);
      else sample.lerpVectors(a,b,u);
      sample.y+=k*k*.00145;
      const next=this.history[(this.head-k-1+count*2)%count];
      delta.subVectors(sample,k===count-1?a:next);
      for(let j=0;j<2;j++){
        pt.setXYZ(i,sample.x,sample.y,sample.z);
        axis.setXYZ(i,delta.x,delta.y,delta.z);
        i++;
      }
    }
  }
}

/** All six quill wakes in a single, depth-tested transparent draw. */
export class Slipstream {
  private traces:Print[];
  private position:BufferAttribute;
  private along:BufferAttribute;
  readonly mesh:Mesh<BufferGeometry,ShaderMaterial>;
  constructor(body:Rig){
    this.traces=wings.flatMap((_,i)=>S.map(s=>quill(body,i,s)));
    const geometry=new BufferGeometry(),n=count*2*this.traces.length;
    const strip=new BufferAttribute(new Float32Array(n*3),3);
    this.position=new BufferAttribute(new Float32Array(n*3),3).setUsage(DynamicDrawUsage);
    this.along=new BufferAttribute(new Float32Array(n*3),3).setUsage(DynamicDrawUsage);
    const ix:number[]=[];
    for(const [j,trail] of this.traces.entries()){
      for(let k=0;k<count;k++){
        const i=2*(count*j+k);
        strip.setXYZ(i,-1,k/(count-1),trail.size);
        strip.setXYZ(i+1,1,k/(count-1),trail.size);
        if(k>0)ix.push(i-2,i-1,i,i-1,i+1,i);
      }
    }
    geometry.setIndex(ix);
    geometry.setAttribute('position',this.position);
    geometry.setAttribute('along',this.along);
    geometry.setAttribute('strip',strip);
    const material=new ShaderMaterial({
      vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,side:DoubleSide,
      uniforms:{clock:{value:0},opacity:{value:0}},
    });
    material.forceSinglePass=true;
    this.mesh=new Mesh(geometry,material);
    this.mesh.name='Zephra • Six quills';
    this.mesh.frustumCulled=false;
    body.root.add(this.mesh);
  }
  step(dt:number,age:number,opacity:number){
    this.mesh.visible=opacity>0;
    const u=this.mesh.material.uniforms;
    u.clock.value=age;
    u.opacity.value=opacity;
    for(let j=0;j<this.traces.length;j++)this.traces[j].trace(dt,2*j*count,this.position,this.along);
    this.position.needsUpdate=this.along.needsUpdate=true;
  }
  dispose(){
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

import {
  AdditiveBlending, DynamicDrawUsage, InstancedMesh, Mesh, Object3D,
  PlaneGeometry, ShaderMaterial, Vector3, type BufferGeometry, type Scene,
} from 'three';
import { propMaterialDouble } from '../../render/materials';
import { smoothstep } from '../../util/noise';
import { TAU } from '../kitewick/craft';
import { braid, cradle, lantern } from './paper';

const sin=Math.sin, cos=Math.cos;
const body=new Object3D();
const nearPaper=lantern(true).build();
const farPaper=lantern(false).build();
const keeper=lantern(true,true).build();
const braided=braid().build();
const seat=cradle().build();
const quad=new PlaneGeometry(1,1);

function batch(scene: Scene, name: string, shape: BufferGeometry, cap: number, material: ShaderMaterial) {
  const mesh = new InstancedMesh(shape, material, cap);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.count = 0;
  scene.add(mesh);
  return mesh;
}

function add(batch: InstancedMesh) {
  if(batch.count < batch.instanceMatrix.count) batch.setMatrixAt(batch.count++, body.matrix);
}

function update(batch: InstancedMesh) {
  batch.visible = batch.count > 0;
  if(batch.visible) batch.instanceMatrix.needsUpdate=true;
}

/** A lens bloom under each distant flame. Its core is shaded 3D paper,
 * with real depth on both the lantern and its pool of scattered light. */
function glow() {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vUV;
      varying float vLight;
      void main(){
        vec4 eye=modelViewMatrix*instanceMatrix[3];
        float r=length(instanceMatrix[0].xyz);
        vUV=position.xy*2.;
        float dist=max(.0,-eye.z);
        vLight=smoothstep(1.12,2.9,dist)*(1.-smoothstep(216.,421.,dist));
        eye.xy+=position.xy*(4.8*r+.002*dist);
        eye.z+=r*.35;
        gl_Position=projectionMatrix*eye;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUV;
      varying float vLight;
      void main(){
        float d=dot(vUV,vUV);
        float light=(.41*exp(-d*6.7)+1.21*exp(-d*46.))*(1.-smoothstep(.51,1.,d));
        gl_FragColor=vec4(vec3(1.,.234,.052)*light*vLight,1.);
      }
    `,
  });
}

export class LanternFlight {
  private detail: InstancedMesh;
  private distant: InstancedMesh;
  private royal: InstancedMesh;
  private halos: InstancedMesh;
  private cradles: InstancedMesh;
  private eye=new Vector3();
  private focus=new Vector3();
  private point=new Vector3();
  private time=0;
  private shade=0;
  private readonly limit:number;
  readonly keepsake:Mesh;

  constructor(scene:Scene, phone:boolean) {
    const mat=propMaterialDouble();
    this.limit=phone?528:870;
    this.detail=batch(scene,'Waxed paper • nearby',nearPaper,phone?28:68,mat);
    this.distant=batch(scene,'Waxed paper • distant',farPaper,this.limit,mat);
    this.royal=batch(scene,'Festival • blue lamps',keeper,phone?8:18,mat);
    this.halos=batch(scene,'Lanterns • pollen',quad,this.limit,glow());
    this.cradles=batch(scene,'Lanterns • cradle',seat,15,mat);
    this.keepsake=new Mesh(keeper,mat);
    this.keepsake.name='The Warden’s third light';
    this.keepsake.visible=false;
  }

  trim(perfect:boolean){ this.keepsake.geometry=perfect?braided:keeper; }

  start(eye:Vector3,focus:Vector3,time:number,shade:number) {
    this.eye.copy(eye);
    this.focus.copy(focus);
    this.time=time;
    this.shade=shade;
    this.distant.count=this.detail.count=this.royal.count=this.halos.count=this.cradles.count=0;
  }

  private write(at:Vector3, size:number, seed:number, marked=false, still=false) {
    if(size<.053)return;
    const dist=at.distanceToSquared(this.eye);
    if(dist>420**2 || dist<.63)return;
    const yaw=seed*.367+this.time*.212;
    const near=dist<Math.max(13,36*size)**2;
    if(!still) {
      size*=smoothstep(.8,3,Math.sqrt(dist))*(1-smoothstep(300,420,Math.sqrt(dist)));
      if(size<.05)return;
    }
    body.position.copy(at);
    body.scale.setScalar(size);
    body.rotation.set(.098*sin(yaw*3.11),yaw,.146*cos(yaw*4.45)+.087,'YXZ');
    body.updateMatrix();
    const close=marked ? this.royal : this.detail;
    add(near && close.count<close.instanceMatrix.count ? close : this.distant);
    add(this.halos);
  }

  atStation(pole:Vector3, yaw:number, lit:boolean, seed:number, elapsed:number) {
    if(pole.distanceToSquared(this.focus)<108**2){
      body.position.copy(pole);
      body.scale.setScalar(1);
      body.rotation.set(0,yaw,0);
      body.updateMatrix();
      add(this.cradles);
      const lamp=this.point.copy(pole);
      lamp.y+=1.59+.026*sin(this.time*1.7+seed);
      this.write(lamp,lit?.88:.664,seed,lit,true);
      if(lit){
        for(let k=0;k<3;k++){
          const a=this.time*.87+k*TAU/3;
          lamp.set(pole.x+.527*sin(a),pole.y+2.25+.174*cos(a*2),pole.z+.527*cos(a));
          this.write(lamp,.218,seed+k,true);
        }
      }
    }
    if (elapsed < 0) return;
    // A lit station answers with a double helix of long-tailed lights.
    // Unlit districts send up only their own scattered offerings.
    if (lit) {
      const phase=this.time*.92;
      for(let j=0;j<25;j++){
        const t=(phase+j*1.08)%27/27;
        const a=t*12.3+phase*.27+(j%2)*Math.PI;
        const r=.92+5.7*t+.531*sin(a*1.54);
        const at=this.point.set(pole.x+sin(a)*r+10*t*t,pole.y+2.36+49*t,pole.z+cos(a)*r-2.6*t);
        this.write(at,(.46+t*.568)*(1-smoothstep(.74,1,t))*this.shade,seed+j*11,true);
      }
    }
    this.release(pole,seed,lit?31:17,5.2);
  }

  /** A shallow braid runs above the stalls. Each row takes the
   * movement of the flying town, even when the deck starts to tilt. */
  market(deck:Object3D){
    if(this.shade<.02 || deck.position.distanceToSquared(this.focus)>163**2)return;
    const t=this.time;
    for(let i=0;i<5;i++){
      const x=-14+7*i;
      for(let j=-4;j<=4;j++){
        const k=i*9+j;
        const phase=t*1.24+.51*k;
        const y=4.18+.131*j*j+.4*cos(k*.52)+.187*cos(phase);
        const p=this.point.set(x+.326*sin(phase),y,j*1.82-.238*sin(phase));
        p.applyMatrix4(deck.matrixWorld);
        this.write(p,(.763+.164*cos(k*1.94))*this.shade,k,j===0);
      }
    }
  }

  /** Wind shears east above the roofs. Each offering is assigned to a
   * group at the quay so release times form distinct, uneven shoals. */
  release(base:Vector3,seed:number,n:number,radius:number) {
    if(this.shade<=.01 || base.distanceToSquared(this.focus)>470**2)return;
    const t=this.time;
    for(let j=0;j<n;j++){
      const k=seed+j*19.17;
      const beat=seed*.31+Math.floor(j/5)*11.627;
      const age=(t+beat+(j%5)*1.649+2.55*sin(k))%64;
      const life=age/64;
      const grow=smoothstep(0,2.63,age)*(1-smoothstep(.72,1,life))*this.shade;
      if(grow<.04)continue;
      const reach=radius+2.3*sin(k)+life*8;
      const height=age*(1.39+.34*sin(k*.39))+.46*sin(t*.92+beat);
      const east=age*(.78+.29*sin(beat))+2.69*sin(life*9+beat)+.537*sin(k+age*.78);
      const north=-age*(.23+.39*sin(beat*3))+2.1*sin(beat+life*11);
      const at=this.point.set(base.x+reach*sin(k)+east,base.y+1.8+height,base.z+reach*cos(k)+north);
      // Keep the character silhouette and the board's landing zone clear.
      if(at.distanceToSquared(this.focus)<6.5)continue;
      this.write(at,grow*(.775+.26*cos(k*.42)+(j%8===0?.59:0)),k);
    }
  }

  /** A fresh lamp starts on the stand, follows the local breeze and
   * separates into the sailing formations. The first one never loops. */
  burst(base:Vector3,time:number,seed:number) {
    for(let i=0;i<16;i++){
      const t=time-i*.145;
      if(t<0 || t>=20)continue;
      const a=seed+i*2.39996+t*.176;
      const r=(1-Math.exp(-t*.71))*(1.66+i*.237);
      const at=this.point.set(base.x+r*sin(a)+t*t*.053,base.y+1.62+t*(1.41+.047*i),
        base.z+r*cos(a)-t*.27);
      this.write(at,(i===0?.94:.569+.154*sin(i))*smoothstep(0,.511,t)*(1-smoothstep(14,20,t)),a,i===0);
    }
  }

  end() {
    update(this.distant); update(this.detail); update(this.royal);
    update(this.halos); update(this.cradles);
  }
}

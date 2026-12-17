import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, ShaderMaterial,
  Vector3, type Scene,
} from 'three';
import type { Enemy } from '../game/contracts';
import { clamp, smoothstep } from '../util/noise';

// The hem of the last hit unfolds into a handful of scraps of kite paper.
// A scrap has a spine, two creases, an asymmetric cut and a gold underside.
// It picks up the moving body's drift, then turns into the crosswind.
type Dye=readonly [number,number,number];
const frost:Dye=[.058,.796,1.11],glaze:Dye=[.047,.513,.512];
const leaf:Dye=[.529,.838,.05],rust:Dye=[.748,.054,.031];
const indigo:Dye=[.38,.176,.783],berry:Dye=[.925,.098,.189];
const gilt:Dye=[1.51,.768,.103],ivory:Dye=[1.414,1.149,.629];
const ink:Dye=[.076,.021,.065];
const {sin,cos}=Math;
const tau=2*Math.PI;
const limit=88;
const faceVertices=18;
const origin=new Vector3(),forward=new Vector3(),side=new Vector3(),normal=new Vector3();

function colour(e:Enemy):Dye{
  switch(e.kind){
    case 'goat':return rust;
    case 'rootling':return leaf;
    case 'wisp':case 'skyray':return frost;
    case 'stormcrow':case 'gloomwing':return indigo;
    case 'keelwarden':case 'sentinel':return glaze;
    default:return berry;
  }
}

class Scrap {
  readonly pos=new Vector3();
  readonly drift=new Vector3();
  active=false;
  dye:Dye=rust;
  angle=0;
  speed=0;
  turn=0;
  life=0;
  time=0;
  height=0;
  radius=0;
  size=0;
  emit(e:Enemy,j:number,n:number) {
    const a=(j+.071*e.id)*tau/n;
    const variation=.5+.5*cos(a*3.577+j*.47);
    const large=e.rank==='boss'?1.54:e.rank==='elite'?1.219:1;
    this.dye=j%5===2?gilt:colour(e);
    this.angle=a;
    this.time=-.023*(j%6);
    this.turn=(j%2?1:-1)*(1.18+.71*variation);
    this.speed=3.29+variation*3.51;
    this.life=.734+.317*variation;
    this.radius=large*(.934+.746*variation);
    this.height=large*(.86+1.196*(.5+.5*sin(j*5.79+e.id)));
    this.size=large*(.136+variation*.081);
    this.pos.copy(e.pos);
    this.pos.y+=e.height*(.198+.181*variation);
    this.drift.copy(e.vel).clampLength(0,6).multiplyScalar(.089);
    this.active=true;
  }
}

function attribute(){
  return new BufferAttribute(new Float32Array(3*limit*faceVertices),3).setUsage(DynamicDrawUsage);
}

export class PartingWind {
  private pool=Array.from({length:limit},()=>new Scrap());
  private pt=attribute();
  private dye=attribute();
  private g=new BufferGeometry();
  private mesh:Mesh;
  private next=0;
  private v=0;

  constructor(scene:Scene) {
    const material=new ShaderMaterial({
      side:DoubleSide,
      vertexShader:`
        attribute vec3 dye;
        varying vec3 vDye;
        varying float vEye;
        void main(){
          vec4 v=viewMatrix*vec4(position,1.);
          vDye=dye;
          vEye=-v.z;
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:`
        varying vec3 vDye;
        varying float vEye;
        void main(){
          if(vEye<.79)discard;
          vec3 reflected=gl_FrontFacing?vDye:mix(vDye,vec3(.91,.239,.046),.18);
          gl_FragColor=vec4(reflected,1.);
        }`
    });
    this.g.setAttribute('position',this.pt);
    this.g.setAttribute('dye',this.dye);
    this.g.setDrawRange(0,0);
    this.mesh=new Mesh(this.g,material);
    this.mesh.frustumCulled=false;
    this.mesh.visible=false;
    this.mesh.name='Parting wind • folded paper';
    scene.add(this.mesh);
  }

  open(e:Enemy){
    const n=e.rank==='boss'?15:e.rank==='normal'?6:9;
    for(let j=0;j<n;j++)this.pool[this.next++%limit].emit(e,j,n);
  }

  private tip(x:number,y:number,z:number,c:Dye) {
    this.pt.setXYZ(this.v,
      origin.x+x*side.x+y*normal.x+z*forward.x,
      origin.y+x*side.y+y*normal.y+z*forward.y,
      origin.z+x*side.z+y*normal.z+z*forward.z);
    this.dye.setXYZ(this.v,c[0],c[1],c[2]);
    this.v++;
  }

  private draw(b:Scrap,u:number) {
    const a=b.angle+b.turn*(u+.174*sin(4*u));
    const r=(.158+.936*(1-(1-u)**3))*b.radius;
    const lift=1-(1-u)**2;
    origin.copy(b.pos).addScaledVector(b.drift,1-Math.exp(-5*u));
    origin.x+=r*sin(a)+u*u*.672;
    origin.z+=r*cos(a)-u*u*.234;
    origin.y+=b.height*(lift+.217*u)-.622*u*u+.071*sin(7.2*u+b.angle);
    const pitch=.568*b.height+.246-1.56*u;
    forward.set(sin(a+.214*b.turn),pitch,cos(a+.214*b.turn)).normalize();
    side.set(forward.z,0,-forward.x).normalize();
    normal.crossVectors(forward,side);
    const spin=b.angle+b.speed*u;
    side.multiplyScalar(cos(spin)).addScaledVector(normal,sin(spin));
    normal.crossVectors(forward,side);
    const fold=.12+.359*sin(u*17+b.angle);
    const size=b.size*(.22+.78*smoothstep(0,.27,u))*(1-smoothstep(.48,1,u));
    side.multiplyScalar(size);normal.multiplyScalar(size);forward.multiplyScalar(size);
    for(const s of [-1,1]){
      const end=s<0?.947:1.098;
      this.tip(0,.091,.89,ivory); this.tip(.29*s,.026,.022,b.dye); this.tip(0,0,-.911,ink);
      this.tip(0,.091,.89,ivory); this.tip(.72*s,fold,-.21,gilt); this.tip(.29*s,.026,.022,b.dye);
      this.tip(.29*s,.026,.022,ink); this.tip(.72*s,fold,-.21,b.dye); this.tip(.26*s,-.072,-end,b.dye);
    }
  }

  update(dt:number,eye:Vector3) {
    this.v=0;
    for(const b of this.pool){
      if(!b.active)continue;
      b.time+=dt;
      if(b.time>=b.life){b.active=false;continue}
      if(b.time<0||eye.distanceToSquared(b.pos)>54*54)continue;
      this.draw(b,clamp(b.time/b.life,0,1));
    }
    this.mesh.visible=this.v!==0;
    this.g.setDrawRange(0,this.v);
    if(this.v)this.pt.needsUpdate=this.dye.needsUpdate=true;
  }
}

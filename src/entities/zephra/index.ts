import { AdditiveBlending, CylinderGeometry, Group, Mesh, ShaderMaterial, Vector3 } from 'three';
import type { Enemy } from '../../game/contracts';
import { COL, type Fx } from '../../fx/fx';
import { P } from '../../fx/particles';
import type { EnemyView } from '../enemyViews';
import type { Rig } from '../rig';
import { Gale } from './motion';
import { Collar } from './collars';

const a=new Vector3(),b=new Vector3();
const beamVertex=/*glsl*/`
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;
const beamFragment=/*glsl*/`
varying vec2 vUv;
uniform float uTime;
void main(){
  float x=vUv.x*6.283185;
  float y=vUv.y;
  float spin=x*4.-y*17.+uTime*8.;
  float curl=sin(spin+.39*sin(3.*x+y*38.-uTime*24.));
  float light=smoothstep(.31,.91,curl);
  float edge=.5+.5*cos(3.*x+9.*y-uTime*9.4);
  float pulse=.76+.24*sin(36.*y-uTime*26.+x);
  vec3 ink=mix(vec3(.031,.31,.55),vec3(.49,1.31,1.67),light);
  ink+=vec3(.63,.34,.39)*pow(edge,8.);
  gl_FragColor=vec4(ink*pulse*smoothstep(.0,.13,y),.89);
}
`;

export class ZephraView implements EnemyView {
  readonly root=new Group();
  // Only her shackles take damage. The manager must never dissolve or
  // flash the dragon when the Warden frees her.
  readonly rigs:Rig[]=[];
  readonly gale=new Gale();
  readonly collars=[new Collar(0),new Collar(1),new Collar(2)];
  hurt=9;
  flash=0;
  private beamMat=new ShaderMaterial({
    vertexShader:beamVertex,fragmentShader:beamFragment,uniforms:{uTime:{value:0}},
    transparent:true,depthWrite:false,blending:AdditiveBlending,
  });
  private beam=new Mesh(new CylinderGeometry(1,.32,1,24,1,true).translate(0,.5,0).rotateX(Math.PI/2),this.beamMat);

  constructor(readonly e:Enemy,private fx:Fx){
    this.root.name='Zephra • the chained gale';
    this.beam.visible=false;
    this.beam.frustumCulled=false;
    this.root.add(this.gale.body.root,this.beam,...this.collars.map(c=>c.root));
  }

  update(dt:number){
    const {e,gale,fx}=this;
    gale.pose(e,dt);
    for(const collar of this.collars)collar.update(e,dt,fx,this.flash);
    this.beam.visible=!!e.fx.beam;
    if(this.beam.visible){
      b.set(e.fx.bx,e.fx.by,e.fx.bz);
      this.beam.position.copy(gale.mouth);
      this.beam.lookAt(b);
      const r=1.31+.072*Math.sin(e.fx.t*23);
      this.beam.scale.set(r,r,gale.mouth.distanceTo(b));
      this.beamMat.uniforms.uTime.value=e.fx.t;
      if(dt>0){
        fx.burst(b,3,COL.cyan,9,.12,.4,0,P.streak);
        fx.parts.soft.emit({x:b.x,y:b.y+.3,z:b.z,vx:(Math.random()-.5)*4,vy:3,vz:(Math.random()-.5)*4,
          life:.6,size:.6,size1:2,r:.78,g:.944,b:1,a:.4,kind:P.puff,drag:2});
      }
    }
    if(Math.random()<dt*(e.fx.freed?58:12)){
      a.copy(gale.points[Math.floor(Math.random()*gale.points.length)]);
      fx.parts.glow.emit({x:a.x+(Math.random()-.5)*3,y:a.y+(Math.random()-.5)*3,z:a.z+(Math.random()-.5)*3,vy:1,life:.72,size:.24,size1:.02,r:.18,g:.77,b:1,kind:P.star,spin:4});
    }
  }

  dispose(){
    this.gale.body.dispose();
    for(const collar of this.collars)collar.dispose();
    this.beam.geometry.dispose();
    this.beamMat.dispose();
  }
}


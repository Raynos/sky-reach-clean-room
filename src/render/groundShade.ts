import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, MultiplyBlending, ShaderMaterial, Vector3,
} from 'three';
import type { Humanoid } from '../entities/humanoid';
import type { Game } from '../game/game';

// Direct sun may be almost sideways. The little pocket of occluded
// skylight under a boot stays with the boot even inside a blue shadow.
// Commit all actors to one transparent draw after the opaque surfaces.
const limit=112;
const down=new Vector3(0,-1,0);
const left=new Vector3(),right=new Vector3(),middle=new Vector3(),heading=new Vector3();
const normal=new Vector3(),across=new Vector3(),ahead=new Vector3();
const floor=new Vector3(),origin=new Vector3(),corner=new Vector3();

const material=()=>new ShaderMaterial({
  vertexShader:`
    attribute vec3 field;
    varying vec3 vField;
    void main() {
      vField=field;
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0);
    }`,
  fragmentShader:`
    varying vec3 vField;
    void main() {
      float rr=dot(vField.xy,vField.xy);
      float falloff=max(0.0,1.0-rr);
      float weight=falloff*falloff*vField.z;
      gl_FragColor=vec4(mix(vec3(1.),vec3(.29,.236,.39),weight),1.);
    }`,
  transparent:true,premultipliedAlpha:true,blending:MultiplyBlending,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
});

function stream() {
  return new BufferAttribute(new Float32Array(limit*4*3),3).setUsage(DynamicDrawUsage);
}

export class GroundShade {
  private points=stream();
  private fields=stream();
  private strips=new BufferGeometry();
  private mesh=new Mesh(this.strips,material());
  private n=0;
  constructor(private game:Game) {
    const indices:number[]=[];
    for(let j=0;j<limit*4;j+=4)indices.push(j,j+2,j+1,j+2,j+3,j+1);
    this.strips.setIndex(indices);
    this.strips.setAttribute('position',this.points);
    this.strips.setAttribute('field',this.fields);
    this.strips.setDrawRange(0,0);
    this.mesh.name='Underfoot • occluded skylight';
    this.mesh.frustumCulled=false;
    this.mesh.renderOrder=-12;
    this.mesh.visible=false;
    game.engine.scene.add(this.mesh);
  }

  private field(center:Vector3,w:number,l:number,strength:number,fade:number) {
    if(this.n===limit||strength<.012)return;
    // Use the colliding face. In particular the gallery is above the
    // street, and the street itself rolls and pitches in flight.
    origin.copy(center).y+=.243;
    const hit=this.game.physics.raycast(origin,down,fade+.243,floor,normal);
    if(hit<0||normal.y<.68||hit<.067)return;
    const h=Math.max(0,hit-.243);
    const u=Math.min(1,h/fade);
    const density=strength*(1-u)*(1-u);
    if(density<.01)return;
    across.crossVectors(normal,heading).normalize();
    ahead.crossVectors(across,normal);
    const spread=1+.48*u;
    floor.addScaledVector(normal,.012);
    for(let i=0;i<4;i++){
      const x=i&1?1:-1,z=i&2?1:-1;
      corner.copy(floor).addScaledVector(across,x*w*spread).addScaledVector(ahead,z*l*spread);
      this.points.setXYZ(4*this.n+i,corner.x,corner.y,corner.z);
      this.fields.setXYZ(4*this.n+i,x,z,density);
    }
    this.n++;
  }

  person(body:Humanoid) {
    if(!body.root.visible||body.anim.mode!=='foot'||!body.rig.mesh.visible)return;
    const eye=this.game.engine.camera.position;
    body.root.getWorldPosition(middle);
    const d2=middle.distanceToSquared(eye);
    if(d2>484)return;
    const scale=body.scale;
    const range=Math.min(1,(484-d2)/254);
    const rig=body.rig;
    body.root.getWorldDirection(heading);
    heading.y=0;
    const a=rig.bone('footL'),b=rig.bone('footR');
    a.localToWorld(left.set(0,-.086,.061));
    b.localToWorld(right.set(0,-.086,.061));
    middle.lerpVectors(left,right,.5);
    middle.y=Math.min(left.y,right.y);
    this.field(middle,.52*scale,.511*scale,.395*range,.82);
    if(d2>=289)return;
    const amount=.832*Math.min(1,(289-d2)/132);
    heading.set(0,0,1).transformDirection(a.matrixWorld);
    heading.y=0;
    this.field(left,.163*scale,.269*scale,amount,.314);
    heading.set(0,0,1).transformDirection(b.matrixWorld);
    heading.y=0;
    this.field(right,.163*scale,.269*scale,amount,.314);
  }

  readonly update=()=>{
    const g=this.game;
    if(g.player.root.visible&&g.player.mode==='foot')this.person(g.player.hero);
    for(const a of g.zone.npcs.actors.values())if(a.node.visible)this.person(a.man);
    heading.set(0,0,1);
    for(const m of g.combat.enemies){
      if((!m.alive&&m.state!=='dying')||m.fx.untargetable||m.fx.buried)continue;
      const d2=m.pos.distanceToSquared(g.engine.camera.position);
      if(d2>=676)continue;
      const size=Math.min(1.8,Math.max(.42,1.27*m.radius+.21));
      const fade=Math.min(1,(676-d2)/276);
      const weight=m.alive?1:Math.min(1,Math.max(0,2.55-3.11*m.stateTime/Math.max(.1,m.stateDur)));
      this.field(m.pos,size,size,.635*fade*weight,1.32);
    }
    this.mesh.visible=this.n>0;
    this.strips.setDrawRange(0,6*this.n);
    if(this.n)this.points.needsUpdate=this.fields.needsUpdate=true;
    this.n=0;
  };
}

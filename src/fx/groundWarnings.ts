/** Telegraphs are aligned to the attack's positive local Z. A plane rotated
 * flat from XY has its V coordinate running the other way. Derive the
 * warning coordinates from the vertex itself so even arcs face the strike. */
import { DynamicDrawUsage, PlaneGeometry, type Mesh, type BufferAttribute } from 'three';
import type { WorldQuery } from '../game/contracts';

export type WarningFloor=Pick<WorldQuery,'groundY'>;

export function warningGrid(){
  const g=new PlaneGeometry(2,2,6,10).rotateX(-Math.PI/2);
  (g.getAttribute('position') as BufferAttribute).setUsage(DynamicDrawUsage);
  return g;
}

/** Once per cast. Trace the passing slope against the same surface as
 * the rider. A high post or the next floor of a building is ignored. */
export function followGround(mesh:Mesh,world:WarningFloor){
  const a=mesh.geometry.getAttribute('position');
  const c=Math.cos(mesh.rotation.y),s=Math.sin(mesh.rotation.y);
  const {x:ox,y:oy,z:oz}=mesh.position;
  for(let i=0;i<a.count;i++){
    const x=a.getX(i)*mesh.scale.x,z=a.getZ(i)*mesh.scale.z;
    const y=world.groundY(ox+x*c+z*s,oz-x*s+z*c,oy+.36,2.48);
    const lift=y===null?0:y-oy+.115;
    a.setY(i,lift>1.03?0:lift);
  }
  a.needsUpdate=true;
}

export const warningVertex=/* glsl */`
varying vec2 vMark;
void main(){
  vMark=position.xz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;

export const warningFragment=/* glsl */`
uniform float uKind;   // 0 circle, 1 ring, 2 lane, 3 sweep
uniform float uT;
uniform float uFade;
uniform float uArc;
uniform float uInner;
uniform vec3 uColor;
varying vec2 vMark;
float ink(float d,float radius,float aa){
  return 1.-smoothstep(max(0.,radius-aa),radius+aa,abs(d));
}
void main(){
  vec2 p=vMark;
  float r=length(p);
  float radial=clamp(fwidth(r),.002,.065);
  float x=abs(p.x);
  float crossing=clamp(fwidth(x),.004,.082);
  float edge,rail,stroke,fire,inside,clock;
  if(uKind>1.5&&uKind<2.5){
    // Folded tails on both rails. The points always travel out from the
    // caster. Only the thin white-hot line marks remaining cast time.
    float t=p.y*.5+.5;
    float aa=clamp(.5*fwidth(p.y),.001,.034);
    edge=min(1.-x,3.9*min(t,1.-t));
    inside=smoothstep(0.,crossing+.004,edge);
    clock=t;
    rail=ink(edge-.043,.021,crossing)+.58*ink(edge-.112,.007,crossing);
    float repeatAt=fract((t+.076*x)*4.-uT*2.15);
    float tail=1.-smoothstep(.0,.24,abs(repeatAt-.65));
    float chevron=ink(repeatAt-.691,.045,aa*3.)*.61+tail*.44;
    float barb=smoothstep(.046,.23,x)*(1.-smoothstep(.64,.84,x));
    stroke=chevron*barb;
    float pennon=fract(t*11.-uT*1.6+.83*x);
    stroke+=.62*(1.-smoothstep(.02,.18,abs(pennon-.41)))*ink(x-.818,.048,crossing);
    fire=ink(t-uT,.011,aa)+.51*ink(t-uT+.033,.004,aa);
  } else {
    bool hollow=uKind>.5&&uKind<1.5;
    float theta=atan(p.x,p.y+.00001);
    float path=abs(theta);
    edge=hollow?min(1.-r,r-uInner):1.-r;
    if(uKind>2.5)edge=min(edge,r*(uArc-path));
    inside=smoothstep(0.,radial+.001,edge);
    clock=hollow?(r-uInner)/max(.05,1.-uInner):r;
    rail=ink(edge-.023,.014,radial)+.41*ink(edge-.084,.008,radial);
    // Diamond eyelets like the ones on the yard sail, with a thread
    // between them. Centre and danger boundary remain free of decoration.
    float spacing=abs(fract(theta*1.9098593+.5)-.5);
    float eye=abs(r-.867)*1.55+spacing*.5;
    float jewel=ink(eye-.081,.013,radial)+.74*ink(eye,.035,radial);
    stroke=jewel+.39*ink(edge-.134,.006,radial);
    fire=ink(clock-uT,.018,radial)+.47*ink(clock-uT+.052,.005,radial);
  }
  float fill=1.-smoothstep(uT-.09,uT+.021,clock);
  float nearing=smoothstep(.71,1.,uT);
  float border=1.-smoothstep(.035,.102,edge);
  float trim=min(1.,rail+.72*stroke);
  float silk=inside*clamp(uFade,0.,1.);
  float opacity=clamp(.135+.17*fill+.41*border+.46*trim+.37*fire+.097*nearing,0.,.94);
  if(silk*opacity<.004)discard;
  bool warm=uColor.r>uColor.b;
  vec3 inkColor=warm?vec3(.29,.015,.052):vec3(.018,.105,.194);
  vec3 body=mix(inkColor,uColor*.37,.28+fill*.51+nearing*.19);
  vec3 rim=mix(inkColor,uColor,.83*trim);
  vec3 flame=warm?vec3(3.57,1.52,.57):vec3(1.68,3.55,3.79);
  vec3 color=mix(body,rim,max(border,trim))+fire*flame*.77+stroke*uColor*.18;
  gl_FragColor=vec4(color*opacity*silk,opacity*silk);
}
`;

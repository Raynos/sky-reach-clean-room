/** Contact shade in camera metres. Use the resolved scene depth directly.
 * Keep the filter screen-stable between frames, avoid an additional world
 * pass and exclude sky, distant mist and silhouettes on the far bank.
 * The near tier has a second test for contact with the low sun. */
export const CONTACT = /* glsl */ `
uniform sampler2D tDepth;
uniform vec4 uLens; // inverse focal scale in XY, near, far
uniform vec2 uResolution;
uniform vec3 uKeyView;
uniform float uContact;
float cameraDepth(vec2 uv){
  float d=texture2D(tDepth,uv).x;
  return uLens.z*uLens.w / max(uLens.z,uLens.w*(1.-d)+uLens.z*d);
}
vec3 eyeFromDepth(vec2 uv,float z){
  return vec3((uv*2.-1.)*uLens.xy,-1.)*z;
}
vec3 neighbour(vec2 uv,vec2 off,vec3 p){
  vec2 a=uv+off,b=uv-off;
  vec3 da=eyeFromDepth(a,cameraDepth(a))-p;
  vec3 db=p-eyeFromDepth(b,cameraDepth(b));
  return abs(da.z)<abs(db.z)?da:db;
}
float shadeNear(vec2 uv){
  if(uContact<.25)return 1.;
  float d=cameraDepth(uv);
  if(d>82.)return 1.;
  vec3 p=eyeFromDepth(uv,d);
  vec2 px=1./uResolution;
  vec3 X=neighbour(uv,vec2(px.x,0.),p),Y=neighbour(uv,vec2(0.,px.y),p);
  vec3 norm=cross(X,Y);
  float n2=dot(norm,norm);
  if(n2<1e-19)return 1.;
  vec3 N=norm*inversesqrt(n2);
  float unit=2.*uLens.y*d*px.y;
  float rad=clamp(d*.082,.028,1.24);
  float span=clamp(.76*rad/unit,2.,44.);
  float spin=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  float phi=3.14159*spin;
  vec2 dir=vec2(cos(phi),sin(phi));
  const mat2 turn=mat2(-.737369,.67549,-.67549,-.737369);
  float shade=0.;
  int count=uContact>1.5?16:9;
  float inv=1./float(count);
  for(int i=0;i<16;i++){
    if(i>=count) break;
    float stepN=(float(i)+.5)*inv;
    vec2 shift=dir*(1.42+span*stepN*stepN);
    vec2 st=uv+floor(shift+.5)*px;
    vec3 dp=eyeFromDepth(st,cameraDepth(st))-p;
    float len=max(dot(dp,dp),1.e-11);
    float facing=dot(dp,N)*inversesqrt(len);
    float range=clamp(1.-len/(rad*rad),0.,1.);
    shade+=range*max(0.,facing-.115);
    dir=turn*dir;
  }
  float occlusion=min(.59,shade*inv*2.55);
  float key=dot(uKeyView,N);
  float contact=0.;
  if(uContact>1.5 && d<25. && key>.02){
    // Trace a few centimetres toward the sun from the receiver. A small
    // thickness test rejects background sky seen next to a foreground edge.
    float travel=min(.23,1.22*rad);
    for(int j=0;j<7;j++){
      float k=(.54+float(j)+.47*spin)/7.25;
      vec3 test=p+N*(.00047+.77*unit)+uKeyView*(travel*k*k+unit);
      vec2 q=.5-.5*test.xy/(test.z*uLens.xy);
      if(min(min(q.x,q.y),min(1.-q.x,1.-q.y))<.001)break;
      float dd=(-test.z)-cameraDepth(q);
      float hit=smoothstep(.36*unit,2.*unit+.001,dd)*(1.-smoothstep(.065*travel+unit,.44*travel+unit,dd));
      contact=max(contact,hit*(1.-k*k));
    }
    contact*=smoothstep(.01,.41,key)*(1.-smoothstep(9.,25.,d));
  }
  float lost=1.-(1.-occlusion)*(1.-.41*contact);
  return 1.-lost*(1.-smoothstep(44.,82.,d));
}
`;

import { GLSL_COMMON, GLSL_UNIFORMS } from '../../render/shared';

export const vertexShader = /* glsl */ `
${GLSL_UNIFORMS}
attribute float depth;
varying vec3 vPoint;
varying float vDepth;
void main(){
  vec2 p=position.xz;
  float a=dot(p,uWind.xy)*1.45-uTime*2.1;
  float b=dot(p,vec2(.32,-1.18))+uTime*1.81;
  float lift=(.017*sin(a)+.012*sin(b))*uWind.z;
  vPoint=position+vec3(0.,lift,0.);
  vDepth=depth+lift;
  gl_Position=projectionMatrix*viewMatrix*vec4(vPoint,1.);
}
`;

/** The far treeline, lookout and two layers of cloud in one reflected ray.
 * Sun, wind, shadows and fog use the same frame as the land. */
export const fragmentShader = /* glsl */ `
${GLSL_COMMON}
varying vec3 vPoint;
varying float vDepth;
uniform vec4 uBasin; // centre x,z, radius, height
uniform vec4 uWake;  // direction x,z, skimming strength, contact
uniform vec4 uRings[6]; // x,z, seconds since contact, amplitude
uniform int uRingCount;

vec3 reflectedSky(vec3 R,vec2 p){
  float sa=clamp(dot(R,uSunDir),0.,1.);
  float h=max(0.,R.y);
  vec3 dusk=mix(vec3(.495,.372,.502),vec3(1.23,.574,.214),pow(sa,1.22));
  vec3 sky=mix(skyHaze(R),dusk,smoothstep(.0,.12,h));
  sky=mix(sky,vec3(.088,.178,.493),smoothstep(.11,.83,h)*(.99-.37*sa*sa));
  vec2 q=R.xz/(h+.16)*vec2(1.69,2.87)-uWind.xy*uTime*.007;
  float cloud=vnoise(q)*.69+vnoise(q*2.79+.34)*.31;
  vec3 cloudLight=mix(vec3(.54,.44,.636),vec3(1.27,.765,.408),sa);
  sky=mix(sky,cloudLight,.9*smoothstep(.47,.747,cloud)*smoothstep(.04,.26,h));
  sky+=uSunColor*(.21*pow(sa,17.)+.44*pow(sa,91.));

  // Intersect the bank first. Its angular profile changes with the
  // observer's position, as do the breaks among the crowns.
  vec2 horiz=R.xz*inversesqrt(max(.00001,dot(R.xz,R.xz)));
  float rise=R.y/max(.001,length(R.xz));
  vec2 toLake=uBasin.xy-p;
  float d=dot(toLake,horiz);
  float r=1.39*uBasin.z;
  float range=d+sqrt(max(0.,d*d-dot(toLake,toLake)+r*r));
  vec2 shore=p+horiz*range;
  float bush=vnoise(shore*.217)*.68+.32*vnoise(shore*1.28);
  float silhouette=1.85+smoothstep(.27,.61,bush)*5.74+.46*bush;
  vec3 trees=mix(vec3(.087,.096,.191),vec3(.19,.236,.252),bush);
  float height=rise*range;
  sky=mix(trees,sky,smoothstep(-.38,.31,height-silhouette));

  if(uBasin.w>200.) {
    vec2 tower=vec2(51.,-91.5);
    vec2 line=tower-p;
    float along=max(0.,dot(line,horiz));
    float y=rise*along-9.28;
    float x=length(line-horiz*along);
    float hill=1.-smoothstep(7.,18.,x);
    vec3 rock=mix(vec3(.113,.113,.173),vec3(.27,.218,.212),vnoise(vec2(x,y)*.57));
    sky=mix(sky,rock,1.-smoothstep(8.5*hill,8.5*hill+.42,y+9.28));
    float roof=smoothstep(9.1,10.6,y);
    float width=mix(2.83,4.27,roof)-smoothstep(10.6,13.26,y)*4.21;
    vec3 frame=mix(vec3(.32,.17,.14),vec3(.038,.144,.183),roof);
    sky=mix(sky,frame,(1.-smoothstep(width-.15,width+.15,x))*(1.-smoothstep(13.,13.32,y)));
  }
  return sky;
}

// Wave slope and a little broken foam at each expanding contact front.
vec3 contact(vec2 p, float fizz) {
  vec3 result=vec3(0.);
  vec2 rel=p-uPlayerPos.xz;
  float behind=-dot(rel,uWake.xy);
  float crosswind=dot(rel,vec2(uWake.y,-uWake.x));
  float flank=abs(crosswind)-.29-.268*behind;
  float streak=uWake.z*(1.-smoothstep(1.2,5.8,behind))*smoothstep(-.42,.28,behind);
  float wake=smoothstep(-.61,.0,flank)*(1.-smoothstep(.0,.19,flank))*streak;
  result.xy=(.27*wake)*sign(crosswind)*vec2(uWake.y,-uWake.x);
  result.z=wake*(.25+.75*smoothstep(.29,.69,fizz));
  for(int i=0;i<6;i++) {
    if(i>=uRingCount) break;
    vec4 point=uRings[i];
    vec2 off=p-point.xy;
    float l=length(off);
    float x=l-.116-point.z*1.56;
    float crest=point.w*(1.-smoothstep(.01,1.43,point.z))*(1.-smoothstep(0.,.43,abs(x+.09)));
    result.xy+=crest*.185*cos(17.*x)*off/max(l,.03);
    result.z+=crest*(1.-smoothstep(.014,.09,abs(x)))*(.45+.45*fizz);
  }
  result.z+=uWake.w*(1.-smoothstep(.0,.12,abs(length(rel)-.258)));
  return result;
}

void main(){
  if(vDepth<.0) discard;
  vec2 p=vPoint.xz;
  vec3 V=normalize(cameraPosition-vPoint);
  vec2 along=uWind.xy;
  vec2 side=vec2(-along.y,along.x);
  float t=uTime*uWind.w;
  float fade=1.-smoothstep(.018,.12,max(fwidth(p.x),fwidth(p.y)));
  float chop=vnoise(p*.53-along*t*.22);
  float fizz=vnoise(p*8.+chop-t*.43);
  vec2 loose=p+chop*.69;
  vec2 slope=cos(dot(p,along)*1.45-t*2.1)*.027*along;
  slope+=cos(dot(p,vec2(.32,-1.18))+t*1.81)*vec2(.007,-.021);
  slope+=sin(dot(loose,along+side*.64)*3.71-t*2.92)*.024*(along+side*.64);
  slope+=sin(dot(loose,along-side*.12)*11.42-t*4.91)*.032*along*fade;
  slope+=sin(dot(loose,side-along*.48)*12.83+t*4.32)*.015*side*fade;
  slope+=vec2(fizz-.5,vnoise(p*7.83+t*.76)-.5)*.031*fade;
  vec3 ring=vec3(0.);
  if(uRingCount>0||uWake.w>0.) ring=contact(p,fizz);
  vec3 N=normalize(vec3(-slope.x*uWind.z-ring.x,1.,-slope.y*uWind.z-ring.y));
  vec3 R=reflect(-V,N);
  float nv=clamp(dot(N,V),0.,1.);
  float fres=.09+.86*pow(1.-nv,5.);
  float shadow=getShadow(vPoint,vec3(0.,1.,0.));
  float key=pow(clamp(dot(R,uSunDir),0.,1.),510.);
  vec3 sky=reflectedSky(R,p);
  // Optical length increases obliquely. The blue-green body holds a
  // little warmth where light can still reach the bottom.
  float path=vDepth/max(.46,nv);
  float deep=1.-exp(-path*.75);
  vec3 jade=uBasin.w<200.?vec3(.11,.353,.417):vec3(.053,.537,.454);
  vec3 pool=mix(vec3(.525,.56,.296),jade,smoothstep(.04,.91,path));
  pool=mix(pool,vec3(.014,.128,.261),smoothstep(1.,5.36,path));
  float focus=1.-smoothstep(.0,.079,abs(vnoise(loose*2.9+N.xz)-vnoise(p*2.64-N.xz)));
  pool+=vec3(.15,.197,.114)*focus*chop*(1.-deep)*fade;
  pool*=vec3(.416,.556,.768)+shadow*vec3(.658,.536,.293);
  vec3 col=mix(pool,sky,clamp(fres+.169*deep,0.,1.));
  col+=uSunColor*(2.31*key)*shadow;
  if(uLampCount>0)col+=.35*localLight(N,vPoint,V,.12,1.);
  float lace=abs(vDepth-.085-.025*sin(3.64*t+chop*17.)-.034*fizz);
  float edge=(1.-smoothstep(.015,.059+fwidth(vDepth),lace))*(.28+.54*fizz);
  float foam=min(.95,edge+ring.z);
  col=mix(col,vec3(.632,.904,.882)*(.61+.39*shadow),foam);
  float opacity=mix(.36,.94,deep)+.42*fres+.62*foam;
  gl_FragColor=vec4(applyFog(col,vPoint),min(1.,opacity));
}
`;

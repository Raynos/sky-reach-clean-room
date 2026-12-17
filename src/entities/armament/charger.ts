/** A brass hinge swings the cylinder out to meet a clip in the
 * pilot's other hand. The clip has one collar for each live primer. */
import { Group } from 'three';
import { MeshBuilder } from '../../util/meshBuilder';
import { smoothstep } from '../../util/noise';
import { ellipse, leather, metal } from '../people/shape';
import { black, brass, cos, edge, ferrule, type Kit, part, PI, rivet, shine, sin, tau } from './bench';
import { gauntlet } from './gauntlet';

export const jamb=.063,low=-.047,reach=.061;
export function cradle(root:Group,kit:Kit,cap:number,stock:number,heat:number){
  const hinge=new MeshBuilder();
  const trim=metal(stock);
  hinge.push().translate(0,0,-.044).rotateZ(-.767);
  hinge.box(.0877,.021,.014,trim,-.04385,0,0);
  hinge.box(.062,.014,.005,black,-.04385,0,-.006);
  hinge.box(.047,.003,.003,edge,-.04385,0,-.008);
  hinge.pop();
  for(const [x,y] of [[0,0],[-jamb,reach]]){
    ferrule(hinge,x,y,-.043,.016,.017,trim,14);
    rivet(hinge,x,y,-.055,.008,.34);
  }
  const link=part(root,hinge,'Gull • hinge',kit);
  link.position.set(jamb,low,0);
  const left=new Group();
  root.add(left);
  left.visible=false;
  const b=new MeshBuilder();
  b.cyl(.022,.025,.137,12,leather(0x441e27),0,-.132,0);
  b.cyl(.026,.028,.011,12,brass,0,-.144);
  b.cyl(.031,.028,.012,12,trim,0,-.009);
  b.box(.032,.03,.053,black,0,0,.029);
  ferrule(b,0,0,.064,.061,.024,trim,24);
  ferrule(b,0,0,.052,.055,.004,black,20);
  for(let i=0;i<cap;i++){
    const a=i*tau/cap;
    const x=.041*sin(a),y=.041*cos(a);
    b.push().translate(x,y,.046).rotateX(PI/2);
    b.cyl(.012,.012,.044,12,brass).cyl(.011,.011,.006,10,black,0,-.005,0).pop();
    ellipse(b,x,y,.041,.007,.007,.005,shine(heat,1.26),10,5);
  }
  part(left,b,'Pilot • spindle and clip',kit);
  gauntlet(left,1,kit);
  return (angle:number,t:number)=>{
    link.rotation.z=angle;
    const feed=smoothstep(.15,.417,t)*(1-smoothstep(.632,.868,t));
    if(!(left.visible=feed>.001))return;
    const clear=1-feed;
    const twist=smoothstep(.42,.56,t)*(1-smoothstep(.69,.852,t));
    left.rotation.set(-.59*clear,.377*clear,twist*tau/cap-.65*clear);
    left.position.set(.144+clear*.228,-.016-.493*clear,-.114-.142*clear-.025*sin(PI*feed));
  };
}

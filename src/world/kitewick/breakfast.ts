import { CatmullRomCurve3, Group, Mesh, Vector3 } from 'three';
import { PI, V, ease } from './craft';
import type { Stock } from './handGoods';
import type { Neighbour } from './neighbour';
import type { Overheard } from './overheard';

const lines=[
  ['They go in the little oven.', 'And come out THIS big?'],
  ['Breakfast for the west gate!', 'I’ll go the long way.'],
  ['Two buns for the watch.', 'We’ve only got one guard.'],
  ['Tea with that?', 'They asked for plum butter.'],
];

/** The landing crew eat first, even while their town is moving.
 * The board is supported at the outside of both thumbs. */
export class Breakfast {
  private tray:Mesh;
  private route=new CatmullRomCurve3([V(-16.482,.016,3.661),V(-17.938,.016,3.65),
    V(-19.574,.016,2.513),V(-20.372,.016,.62),V(-20.762,.016,-1.849)]);
  private ahead=new Vector3();
  private behind=new Vector3();
  private baker=new Vector3();
  private worker=new Vector3();
  private plate=new Vector3();

  constructor(private parent:Group,private stock:Stock){
    this.tray=stock.item(4);
    this.tray.name='Cress • an early breakfast';
    this.parent.add(this.tray);
  }

  pose(t:number,dt:number,wind:number,eye:Vector3,rider:Vector3,chat:Overheard,adit:Neighbour,cress:Neighbour) {
    const a=t%24.6, words=lines[Math.floor(t/24.6)%lines.length];
    const send=a>1.39&&a<4.2?words[0]:'', reply=a>4.62&&a<7.8?words[1]:'';
    const out=ease(6.59,12.05,a),back=ease(18.67,23.68,a);
    const f=out-back;
    const reach=ease(2,3.82,a)*(1-ease(4.38,5.28,a));
    const look=ease(12.63,13.32,a)*(1-ease(17.48,18.31,a));
    cress.pos.set(-16.537-.43*Math.sin((a-3.25)*.82)*(1-reach),.012,4.98);
    cress.show(dt,eye,rider,PI+.086*Math.sin(.45*t),0,send,1,reach,.09,wind);
    this.route.getPointAt(f,adit.pos);
    this.route.getPointAt(Math.min(1,f+.05),this.ahead);
    this.route.getPointAt(Math.max(0,f-.05),this.behind);
    const dir=Math.atan2(this.ahead.x-this.behind.x,this.ahead.z-this.behind.z);
    const walk=ease(6.05,7.01,a)*(1-ease(23.53,24.42,a));
    const turn=ease(17.97,19.22,a);
    const yaw=(dir+.56*look+PI*turn)*walk;
    const speed=out>0&&out<1?Math.sin(out*PI):back>0&&back<1?Math.sin(back*PI):0;
    const carry=ease(3.76,4.65,a)*(1-ease(23.64,24.56,a));
    const share=ease(14.48,15.91,a)*(1-ease(16.73,17.68,a));
    adit.show(dt,eye,rider,yaw,2.38*speed,reply,carry,reach+.7*share,0,wind);
    this.baker.copy(cress.palm(0,1.148,.379+.069*reach));
    this.worker.copy(adit.palm(0,1.157-.059*share+.014*speed*Math.sin(8*t),.385+.082*(reach+share)));
    const plate=this.plate;
    const take=ease(3.61,4.77,a);
    const setDown=ease(23.85,24.54,a);
    plate.lerpVectors(this.baker,this.worker,take);
    if(a<2.04||setDown>0){
      const lay=this.ahead.set(-16.502,.975,4.379);
      plate.lerp(lay,Math.max(1-ease(.19,2.04,a),setDown));
    }
    this.tray.position.copy(plate);
    this.tray.rotation.set(.021*Math.sin(t*8)*speed,yaw,.031*Math.cos(t*5.5)*speed);
    this.tray.visible=take<.5?cress.root.visible:adit.root.visible;
    this.stock.change(this.tray,a>16.14?5:4);
    for(const s of [-1,1]){
      cress.hold(plate,s<0,(1-ease(4.06,4.75,a))*ease(.03,.83,a),.026,.261*s);
      adit.hold(plate,s>0,carry,.031,.237*s);
    }
    chat.offer(this.parent,cress,send,rider);
    chat.offer(this.parent,adit,reply,rider);
  }
}

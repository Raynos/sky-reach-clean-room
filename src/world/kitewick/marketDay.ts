import { Group, Mesh, Vector3 } from 'three';
import type { GroundShade } from '../../render/groundShade';
import type { Game } from '../../game/game';
import { ease, PI } from './craft';
import { marketGoods, type Stock } from './handGoods';
import { Neighbour } from './neighbour';
import { Breakfast } from './breakfast';
import { PlumGame } from './plums';
import { exchange, Overheard } from './overheard';
import { Customer, flight, inbound, outbound, shops } from './round';

const {sin}=Math;

// The new hand comes underneath before the old hand lets go. A catch
// yields into the elbow, then the bearer lowers the piece into their stride.
function pass(rider:Neighbour, vendor:Neighbour, item:Mesh, stock:Stock, route:Customer):void {
  const j=route.index;
  const a=route.age;
  const inAir=a<4.13;
  const t=a-(inAir?inbound:outbound);
  const u=Math.min(1,Math.max(0,t/flight));
  const side=inAir?-1:1;
  const offered=inAir?rider:vendor, receiver=inAir?vendor:rider;
  const hand=ease(-.62,-.13,t)*(1-ease(.08,.54,t));
  const lift=ease(-.233,.051,t);
  const yieldToCatch=ease(.41,.705,t)*(1-ease(.932,1.2,t));
  const reach=ease(.11,.59,t)*(1-ease(.91,1.49,t));
  const bob=.036*sin(a*8)*Math.min(1,route.speed);
  const packing=ease(3.86,4.11,a)*(1-ease(4.147,4.62,a));
  const holdY=1.154 + bob;
  const start=offered.palm(.218*side,
    holdY+hand*(.23*lift-.056*sin(lift*PI))-.081*packing,.328+.154*hand);
  const goal=receiver.palm(-.218*side,holdY+.261*reach-.104*yieldToCatch-.061*packing,.324+.128*reach);
  const goods=inAir?(j+3)%4:j;
  stock.change(item,goods);
  item.visible=packing<.985&&offered.root.visible&&receiver.root.visible;
  item.scale.setScalar(1-.9*packing);
  const pitch=goods===1?1.4:goods===3?.51:PI*2;
  item.rotation.set(-.08+(pitch>=2?pitch*u:pitch*sin(u*PI)),.24+2.6*sin(u*PI),goods===3?sin(u*PI)*.2:u*PI*2);
  item.position.lerpVectors(start,goal,u);
  item.position.y+=4*u*(1-u)*(shops[j].h-.445);
  offered.hold(start,side>0,inAir?1-ease(.054,.4,t):ease(-1.27,-.78,t)*(1-ease(.061,.45,t)));
  receiver.hold(goal,side<0,ease(.152,.612,t));
}

class Street {
  private parent=new Group();
  private speaker:Overheard;
  private people:Neighbour[]=[];
  private stock:Stock|undefined;
  private goods:Mesh[]=[];
  private plum?:PlumGame;
  private kitchen?:Breakfast;
  private routes=shops.map((_,i)=>new Customer(i));
  private serving = new Map<number, Customer>();
  private rider=new Vector3();
  private camera=new Vector3();
  private shown=false;
  private time=0;

  constructor(private g:Game,private shade:GroundShade) {
    this.parent.name='Kitewick • the four corners';
    g.zone.kitewick!.node.add(this.parent);
    this.speaker=new Overheard(g);
  }

  private prepare(){
    const n=this.people.length;
    // Pre-cut away from the street. Leave the first painted frame and
    // the opening shot of Oda free of a large synchronous skin build.
    if(n>=12)return;
    if(!this.stock)this.stock=marketGoods();
    this.people.push(new Neighbour(n,this.parent));
    if(n===11)this.kitchen=new Breakfast(this.parent,this.stock);
    if(n===9)this.plum=new PlumGame(this.g,this.parent,this.stock,this.people);
    if(n>=4&&n<8) {
      const b=this.stock.item(n-4);
      b.name='Market • parcel '+(n-3);
      b.visible=false;
      this.goods.push(b);
      this.parent.add(b);
    }
  }

  private trade(dt:number,wind:number) {
    const {people,goods,rider,camera,speaker,serving,parent}=this;
    const t=this.time;
    const tide=this.g.lanterns.tide.active;
    const returned=!!this.g.rpg.flag('zephra_freed');
    serving.clear();
    for(const courier of this.routes) {
      courier.sample(t);
      if(courier.walk===0)serving.set(courier.index,courier);
    }
    for(let j=0;j<4;j++) {
      const seller=people[j], call=serving.get(j);
      const a=call?.age??-2, shop=shops[j];
      const s=shop.z/6;
      const chat=call?exchange(j,call.visit,wind>.37,tide,returned):null;
      const line=chat&&a>=3.51&&a<6.74?chat[1]:'';
      // Let the last customer leave and the next one come round
      // the canopy post before the vendor turns to serve them.
      let free=1;
      for(const person of this.routes) {
        if(person.index===j)free*=ease(0,.15,person.walk);
        if((person.index+1)%4===j)free*=ease(.3,1.53,person.until);
      }
      const drift=free*sin(.75*t+seller.seed);
      const watch=free*.48*sin(.9*t+seller.seed);
      const focus=ease(3.22,3.57,a)*(1-ease(5.53,5.88,a));
      const lean=ease(3.57,4.08,a)*(1-ease(4.11,4.78,a));
      const glance=call?sin(ease(2.21,3.73,a)*PI)+sin(ease(5.11,6.3,a)*PI):0;
      seller.pos.set(shop.x+.37*drift,.229,shop.z+s*(1.09-.062*lean));
      seller.show(dt,camera,rider,(s>0?PI:0)+watch+.238*lean,.37*Math.abs(drift),line,focus,lean,glance,wind);
      speaker.offer(parent,seller,line,rider);
    }
    for(const route of this.routes) {
      const buyer=people[route.id+4],shop=people[route.index];
      const {age:a,walk,index:j,visit}=route;
      const line=walk===0&&a>.38&&a<3.27?exchange(j,visit,wind>.37,tide,returned)[0]:'';
      const glance=sin(ease(2.47,3.74,a)*PI)+sin(ease(4.91,6.19,a)*PI);
      const reach=ease(5.46,5.89,a)*(1-ease(6.09,6.38,a))*.62;
      const weight=1-ease(2.78,3.1,a)+ease(5.73,5.96,a);
      buyer.pos.copy(route.here);
      buyer.show(dt,camera,rider,route.yaw,route.speed,line,weight,reach,glance,wind);
      speaker.offer(parent,buyer,line,rider);
      pass(buyer,shop,goods[route.id],this.stock!,route);
    }
  }

  readonly update=(dt:number)=>{
    const g=this.g,town=g.zone.kitewick!;
    const distance=town.node.position.distanceToSquared(g.engine.camera.position);
    if(distance<148*148)this.prepare();
    const talk=g.rpg.dialog.current;
    if(!talk)this.time+=dt;
    const active=distance<66*66&&this.people.length>=8;
    if(!active){
      if(this.shown){this.plum?.off();this.speaker.begin(0,false);this.speaker.finish();}
      this.parent.visible=this.shown=false;
      return;
    }
    this.parent.visible=this.shown=true;
    this.parent.updateWorldMatrix(true,false);
    this.parent.worldToLocal(this.camera.copy(g.engine.camera.position));
    this.parent.worldToLocal(this.rider.copy(g.player.pos));
    this.speaker.begin(dt,!talk);
    this.trade(talk?0:dt,town.state.unfurl);
    this.plum?.pose(talk?0:dt,town.state.unfurl,this.camera,this.rider,this.speaker);
    this.kitchen?.pose(this.time,talk?0:dt,town.state.unfurl,this.camera,this.rider,this.speaker,this.people[10],this.people[11]);
    for(const local of this.people)if(local.root.visible)this.shade.person(local.body);
    this.speaker.finish();
  };
}

export function marketDay(g:Game,shade:GroundShade) {
  return new Street(g,shade).update;
}

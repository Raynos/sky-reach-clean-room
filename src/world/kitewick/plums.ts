import { Group, Mesh, Vector3 } from 'three';
import { audio } from '../../core/audio';
import { takeHold } from '../../entities/people/reach';
import { COL } from '../../fx/fx';
import type { Game } from '../../game/game';
import { PlumRally } from '../../game/plumRally';
import { propMaterialDouble } from '../../render/materials';
import { MeshBuilder, type Paint } from '../../util/meshBuilder';
import type { Interactable } from '../sites';
import { brass, ease, P, PI, TAU, V } from './craft';
import type { Stock } from './handGoods';
import type { Neighbour } from './neighbour';
import type { Overheard } from './overheard';

const plumSeal='kitewick_plum_rally';
const x=-15.14,z=2.92;
const {sin}=Math;

function wreath() {
  const b=new MeshBuilder();
  const gold:Paint={color:[0xffb12f,0xffeda1],kind:4,emissive:1.41};
  for(let j=0;j<12;j++){
    b.push().rotateY(j*TAU/12);
    b.pole(V(0,0,.196), V(0,0,j%3?.318:.423),.022,5,gold,.004);
    b.pop();
  }
  b.ring(.278,.016,5,18,gold);
  return new Mesh(b.build(),propMaterialDouble());
}

// The innkeeper hangs the children's victory pennant with three
// real enamel plums. Its centre is the mark for standing in the game.
function pennant() {
  const b=new MeshBuilder();
  b.pole(V(-.631,.027,0),V(.631,.027,0),.044,7,brass);
  const goldThread:Paint={color:[0xffac34,0xffcd5a],emissive:.44};
  const silk:Paint={color:[P.plum,0xc33a54],finish:16,sss:.58};
  for(const s of [-1,1]){
    b.pole(V(.572*s,0,0),V(.639*s,.686,.34),.016,5,brass);
    b.blob(.067,.067,.067,0,goldThread,.653*s,.027,0);
    b.pole(V(.57*s,-.009,0),V(.57*s,-.473,0),.023,5,goldThread);
  }
  b.box(1.139,.462,.069,silk,0,-.239,0);
  for(const s of [-1,0,1]){
    b.push().translate(.356*s,-.273-.078*(1-Math.abs(s)),0);
    const tip=V(0,-.418,0);
    for(const k of [-1,1]){
      const a=V(.161*k,-.097,.012),c=V(.161*k,-.253,.012);
      b.quad(a,V(0,-.097,0),tip,c,silk,true);
      b.pole(c,tip,.014,5,goldThread);
    }
    b.blob(.033,.056,.036,0,goldThread,0,-.449,0);
    b.pole(V(0,-.012,-.101),V(0,-.012,.063),.139,10,brass);
    b.blob(.106,.1,.082,1,{color:[0xf63236,0xff9681],emissive:.62},0,-.012,-.09);
    b.push().translate(.061,.105,-.1).rotateZ(.32);
    b.blob(.079,.041,.022,0,{color:0xa5ba36});
    b.pop().pop();
  }
  return new Mesh(b.build(),propMaterialDouble());
}

export class PlumGame {
  private rally=new PlumRally();
  private prompt:Interactable;
  private here=new Vector3();
  private to=new Vector3();
  private hand=new Vector3();
  private ball:Mesh;
  private flash=wreath();
  private award=pennant();
  private key:object;
  private ballAtJoin=new Vector3();
  private side=0;
  private playtime=0;
  private active=false;
  private gold=false;
  private justHit=false;
  private caught=new Vector3();

  constructor(private g:Game, parent:Group, stock:Stock,private players:Neighbour[]) {
    this.key=g.rpg.core.state;
    this.ball=stock.item(0);
    this.ball.name='Teg and Nima • the last plum';
    this.flash.name='Three plums • now';
    this.award.name='Three plums • victory flag';
    this.award.position.set(-15.098,2.951,4.674);
    this.award.scale.setScalar(1.106);
    this.award.visible=this.flash.visible=false;
    parent.add(this.ball,this.flash,this.award);
    const anchor=g.zone.kitewick!.node;
    this.prompt=g.sites.addInteractable({
      id:'plum_rally',kind:'object',pos:V(x,.25,z-.38),name:'Plum Rally',verb:'Play',radius:2.18,markerY:1.4,anchor,
      canUse:()=>this.ready(),
      onUse:()=>{
        if(this.rally.active)this.rally.returnPlum();
        else {
          this.ballAtJoin.copy(this.ball.position);
          this.rally.start(1-this.side);
          this.active=true;
        }
      },
    });
    g.zone.listen('playerSwingHit',({tag})=>{
      if(this.active&&(tag==='fan'||tag==='gust'))this.rally.returnPlum();
    });
  }

  private ready(){
    const {rpg,player,zone}=this.g;
    return player.platform===zone.kitewick!.platform&&player.grounded&&player.mode==='foot'&&!player.launched&&
      !rpg.inCombat&&!player.firstPerson&&!rpg.dialog.current;
  }

  private text() {
    const r=this.rally,p=this.prompt;
    if(!r.active){p.verb='Play';p.name='Plum Rally'}
    else if(r.step==='cheer'){p.verb='Three!';p.name=''}
    else if(r.step==='miss'){p.verb='Again';p.name='Same throw'}
    else {
      p.name=r.count+'/3';
      p.verb=r.step==='back'||r.buffered?'Good!':r.ready?'Return now':'Wait for gold';
    }
    const show=r.ready&&this.g.director.prompt===p;
    if(show!==this.gold){
      this.gold=show;
      this.g.hud.root.classList.toggle('plum-gold',show);
      if(show)audio.play('coin',{pos:this.g.player.pos,pitch:1.12+r.count*.14,volume:.41});
    }
  }

  private leave(){
    const {rally:r}=this;
    if(!r.active&&!this.active)return;
    this.side=r.side;
    this.playtime=.05;
    r.leave();
    this.active=false;
    this.text();
  }

  off(){this.leave()}

  private advance(dt:number,rider:Vector3){
    const {g,rally:r}=this;
    if(this.key!==g.rpg.core.state){this.key=g.rpg.core.state;this.leave()}
    if(!r.active)return;
    if(Math.hypot(rider.x-x,rider.z-z+.38)>this.prompt.radius||!this.ready()) {
      this.leave();
      return;
    }
    const step=r.advance(dt);
    if(step==='miss')this.justHit=true;
    if(step==='back') {
      this.justHit=true;
      const where=this.here.copy(this.ball.position).applyMatrix4(this.ball.parent!.matrixWorld);
      g.fx.fx.burst(where,13,COL.gold,3,.071,.39,-2);
      g.fx.fx.ring(where,.22,.76,.224,COL.gold,.45);
      audio.play('bell_toll',{pos:where,pitch:1.39+r.count*.23,volume:.52});
      // The player can leave the instant they return the last one.
      if(r.count===3){
        const first=!g.rpg.flag(plumSeal);
        if(first){g.rpg.core.setFlag(plumSeal);g.rpg.core.addMarks(15)}
        g.fx.fx.flutter(where,36,COL.petal,6,1.32);
        g.rpg.core.toast(first?'Three plums!  +15 marks  ·  Your flag hangs at the inn.':
          r.tries===3?'Three for three! The siblings salute you.':'Three plums! A cheer from the inn.', 'reward');
        for(const id of ['tam','ora','maren'])g.zone.npcs.celebrate(id);
      }
    }else if(step==='rest')this.leave();
  }

  pose(dt:number,wind:number,eye:Vector3,rider:Vector3,chat:Overheard){
    const {rally:r,g}=this;
    const parent=this.ball.parent! as Group;
    const first=this.players[8],second=this.players[9];
    this.advance(dt,rider);
    this.award.visible=!!g.rpg.flag(plumSeal);
    this.award.rotation.x=.093+.06*sin(g.zone.time*3.64);
    this.text();
    if(!r.active){
      this.playtime+=dt;
      if(this.playtime>1.69){
        this.playtime-=1.69;
        this.side=1-this.side;
      }
    }
    const side=r.active?r.side:this.side;
    const lead=side===0?first:second, other=side===0?second:first;
    const returning=r.step==='back'||r.step==='miss';
    const time=r.active?r.t:this.playtime-.427;
    const arc=r.active?(returning?.867:r.approach):1.107;
    const u=Math.min(1,Math.max(0,time/arc));
    const celebration=r.step==='cheer'?sin(ease(0,.53,time)*PI)**2:0;
    const inPlay=r.active&&!returning&&r.step!=='cheer';
    for(const who of [first,second]) {
      const s=who===first?-1:1;
      const hop=celebration*(s<0?.227:.341);
      const launch=who===lead&&!returning;
      const cheer=r.step==='cheer'?ease(s<0?.028:.144,s<0?1.453:1.743,time):0;
      const reach=r.step==='cheer'?(who===lead?1-ease(.092,.313,time)+ease(1.08,1.4,time):0):
        launch?1-ease(.016,.36,time):who===other&&!inPlay?ease(.412,.892,u):0;
      const lean=launch?sin(ease(-.28,.24,time)*PI):sin(ease(.78,1.14,time/arc)*PI);
      const wag=.063*sin(3.75*g.zone.time+s);
      who.pos.set(x+s*(1.913+.073*sin(1.81*g.zone.time+s)),.016+hop,z+.193*s+wag);
      const yaw=r.active?Math.atan2(rider.x-who.pos.x,rider.z-who.pos.z):-s*1.693;
      const line=r.step==='cheer'&&who===other?'You’re on our team!':
        r.step==='miss'&&who===other?'On the gold flash!':
        !r.active&&who===first&&g.zone.time%21<3.3?'Room for one more!':'';
      who.show(dt,eye,rider,yaw,0,line,reach,.45*lean,sin(u*PI),wind,cheer);
      const grip=who.palm(.213*s,1.32+.143*reach-.13*lean,.377+.062*lean);
      who.hold(grip,s>0,reach,.086);
      chat.offer(parent,who,line,rider);
    }
    const start=lead.grip,end=other.grip;
    const hand=this.hand;
    if(r.active){
      hand.set(.31,1.227+.066*sin(PI*u),.412);
      g.player.root.localToWorld(hand);
      const weight=inPlay?ease(.39,.805,u):returning?1-ease(.01,.331,time):0;
      if(!g.player.isSwinging) takeHold(g.player.hero.rig,true,this.to.copy(hand).setY(hand.y-.098),weight);
      parent.worldToLocal(hand);
      if(this.justHit){this.caught.copy(hand);this.justHit=false}
    }
    const ball=this.ball;
    ball.scale.setScalar(1.073);
    if(r.step==='cheer'){
      // The last catcher throws the plum straight up as both sets of
      // hands go overhead. Catch it again before the next rally.
      ball.position.copy(start);
      const w=Math.min(1,Math.max(0,(time-.135)/1.217));
      ball.position.y+=4*w*(1-w)*1.53;
    }
    else if(inPlay&&time<0) {
      if(r.tries===0)ball.position.lerpVectors(this.ballAtJoin,start,ease(-.59,-.13,time));
      else ball.position.copy(start);
    }else {
      const from=returning?this.caught:start, to=inPlay?hand:end;
      ball.position.lerpVectors(from,to,u);
      ball.position.y+=4*u*(1-u)*(returning?.986:r.active?1.287:1.86);
    }
    ball.rotation.set(.118*sin(g.zone.time*9),u*TAU,.46*sin(u*TAU));
    this.flash.visible=this.gold;
    if(this.flash.visible){
      this.flash.position.copy(ball.position);
      this.flash.rotation.set(.8,g.zone.time*4,0);
      this.flash.scale.setScalar(1.27+.19*sin(g.zone.time*19));
    }
  }
}

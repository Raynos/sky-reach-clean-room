import { Mesh, Vector3 } from 'three';
import { audio } from '../../core/audio';
import { COL } from '../../fx/fx';
import type { Game } from '../../game/game';
import { propMaterialDouble } from '../../render/materials';
import { smoothstep } from '../../util/noise';
import { V } from '../kitewick/craft';
import { wish } from './paper';

const seal=wish().build();
const BEST='lantern_tide_wishes';
const hand=new Vector3();

/** Flank of a current, roughly three metres across from the neutral line.
 * A sighting on one ridge sets up the next bank across the valley. */
function frame(g:Game,at:Vector3,forward:Vector3,side:'left'|'right') {
  const glyph=new Mesh(seal,propMaterialDouble());
  glyph.visible=false;
  glyph.position.copy(at);
  glyph.rotation.order='YXZ';
  glyph.rotation.y=Math.atan2(forward.x,forward.z);
  glyph.rotation.x=-Math.atan2(forward.y,Math.hypot(forward.x,forward.z));
  glyph.name='Fenn’s wish • '+side;
  g.engine.scene.add(glyph);
  return {at,forward:forward.normalize(),side,glyph};
}

export class Wishes {
  readonly seals;
  score=0;
  private next=0;
  private time=0;

  constructor(private g:Game){
    this.seals=[
      frame(g,V(-183.41,279.42,-4.43),V(14,2,2),'left'),
      frame(g,V(-143.19,267.39,35.33),V(10,-3,11),'right'),
      frame(g,V(-92.21,279.91,84.31),V(-6,1,13),'left'),
    ];
  }

  get best(){ return this.g.rpg.flag(BEST); }
  get complete(){ return this.best===this.seals.length; }
  get hint(){
    const lamp=this.seals[this.next];
    if(!lamp)return this.score===3?'Three wishes caught':this.score?'Wishes caught  '+this.score+'/3':'Pull back to leave the tide';
    if(this.time<1.46)return 'Steer through the blue hoops';
    return (lamp.side==='left'?'←  Bank left':'→  Bank right')+'  ·  Wishes '+this.score+'/3';
  }
  reset(){
    for(const seal of this.seals){
      seal.glyph.visible=false;
    }
    this.next=this.score=this.time=0;
  }

  tick(dt:number){
    this.time+=dt;
    const {player,rpg,fx}=this.g;
    const lamp=this.seals[this.next];
    if(!lamp)return;
    const {at,forward,glyph}=lamp;
    hand.copy(player.pos);hand.y+=.861;
    hand.sub(at);
    const along=hand.dot(forward);
    const d=hand.length();
    glyph.rotation.z=.066*Math.sin(this.time*1.28);
    glyph.visible=d<69;
    glyph.scale.setScalar(1-smoothstep(49,69,d));
    if(d<2.16){
      this.score++;
      fx.fx.ring(at,.46,4.65,.57,COL.cyan,.29,undefined,forward);
      fx.fx.flutter(at,18,COL.cyan,5,.89);
      audio.play('bellwing_answer',{pitch:[1,1.25,1.5][this.score-1],volume:.86,pos:at});
      if(this.score>this.best){
        rpg.core.setFlag(BEST,this.score);
        if(this.complete){
          rpg.core.addMarks(10);
          rpg.core.toast('Three wishes. Gold braid for your lantern.', 'reward');
        }
      }
    }else if(along<3.3 && this.time<19.6)return;
    glyph.visible=false;
    this.next++;
  }
}

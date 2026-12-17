import { CatmullRomCurve3, Vector3 } from 'three';
import { audio } from '../../core/audio';
import type { Game } from '../../game/game';
import { clamp, smoothstep } from '../../util/noise';
import { Gale } from './motion';
import { Slipstream } from './slipstream';

// Approach from the open south side of the bridge. Cross it above the
// Orchard, outrun the two boards, then bank over the roof of Kitewick.
// Both ends lie far below the road so the full train clears the horizon.
const line=[
  [-207,140,100],[-184,193,84],[-168,226,57],[-166,249,32],
  [-167,260.7,12],[-153,265,1],[-137,274,1],[-114,283,5],
  [-83,279,17],[-52,276,36],[-31,247,68],[-32,203,69],
  [-63,151,75],[-129,117,93],
];

export function homeLine(){
  const curve=new CatmullRomCurve3(line.map(([x,y,z])=>new Vector3(x,y,z)));
  curve.arcLengthDivisions=640;
  const length=curve.getLength();
  // The fourth bend is the first clear view across the Orchard.
  const cross=curve.getLengths((line.length-1)*40)[4*40];
  return {curve,length,cross};
}

export class HomeFlight {
  readonly path=homeLine();
  readonly gale=new Gale();
  readonly stream=new Slipstream(this.gale.body);
  private travel=this.path.cross-33;
  private age=0;
  private answered=false;
  constructor(){
    const {body}=this.gale;
    body.mesh.name='Zephra • Home on the wind';
    body.mesh.visible=false;
  }

  step(dt:number,rider:Vector3,onCall:()=>void){
    const {curve,length,cross}=this.path;
    this.age+=dt;
    // Keep some forward flight even if the rider stops on the bridge.
    const along=this.travel-cross;
    const lead=clamp(rider.x+206,-25,100);
    const speed=along<135?clamp(24+(lead*1.377-along)*.89,16,36):33;
    this.travel=Math.min(length,this.travel+speed*dt);
    const call=smoothstep(-21,-7,along)*(1-smoothstep(-3,12,along));
    if(!this.answered&&along>=-21){
      this.answered=true;
      onCall();
    }
    const {body}=this.gale;
    this.gale.escort(curve,length,this.travel,this.age,dt,rider,call);
    const fade=Math.max(1-smoothstep(0,.466,this.age),smoothstep(length-49,length-1,this.travel));
    this.stream.step(dt,this.age,1-fade);
    body.ghost=fade;
    body.mesh.visible=fade<1;
    return this.travel<length-1;
  }
}

/** The story and the repeat ride share the director's real trigger. This
 * visitor has no combat id, no targeting, no collision and no save keys. */
export function homecoming(game:Game){
  let state=game.rpg.core.state;
  let serial:number|undefined, pass:HomeFlight|undefined;
  function release(){
    if(!pass)return;
    const {body}=pass.gale;
    game.engine.scene.remove(body.root);
    pass.stream.dispose();
    body.dispose();
    pass=undefined;
  }
  const song=()=>audio.play('three_winds',{pitch:1.125,volume:.74});
  return (dt:number)=>{
    if(state!==game.rpg.core.state){
      state=game.rpg.core.state;
      serial=undefined;
      release();
    }
    if(!dt)return;
    const ride=game.director.odaFlight;
    const {pos,mode}=game.player;
    if(ride&&ride.serial!==serial&&game.rpg.flag('zephra_freed')&&
       pos.x>=-219&&pos.x< -158&&pos.y>=233&&pos.y<271&&Math.abs(pos.z-4)<22&&
       (mode==='board'||pos.x>=-195)){
      release();
      serial=ride.serial;
      pass=new HomeFlight();
      game.engine.scene.add(pass.gale.body.root);
    }
    if(pass&&!pass.step(dt,pos,song))release();
  };
}

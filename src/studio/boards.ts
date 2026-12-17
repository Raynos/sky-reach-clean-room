import { readVariant } from './variant';
import type { Game } from '../game/game';
import { BOARD_FITTINGS, BOARD_PATCHES, OUTFITS } from '../game/data/journey';
import { clamp, damp } from '../util/noise';

export const boardCuts={plank:'Tam’s Plank',swift:'Swiftwing',kite:'Kitewing',gale:'Galeheart'};
export type Cut=keyof typeof boardCuts;
const fits=['Stock','Quick Turn','Long Glide'];
const dyes=['Original','Orchard','Courier','Gull'];
const coats=['Road','Courier','Warden'];
const angles=['Rider','Deck','Face'];
function choice(raw:string|null,ids:readonly string[],fallback:number){
  const n=ids.indexOf(raw??'');
  return n<0?fallback:n;
}

/** Fitting table on the actual Orchard lip. Movement releases the very
 * same player onto the course. Every choice is confined to studio storage. */
export class BoardTrial {
  cut:Cut='plank';
  private fit=0;
  private dye=0;
  private look=0;
  private lens=0;
  private turning=0;
  private angle=0;
  private height=0;
  private lastLook=0;
  private active=false;
  inspecting=false;
  constructor(private game:Game,q:URLSearchParams){
    this.cut=readVariant(boardCuts,q.get('variant'),'plank');
    this.fit=choice(q.get('fit'),['stock',...BOARD_FITTINGS],0);
    this.dye=choice(q.get('cloth'),['bare',...BOARD_PATCHES.map(p=>p.id)],0);
    this.look=choice(q.get('coat'),OUTFITS,0);
    this.lens=choice(q.get('view'),angles.map(a=>a.toLowerCase()),0);
  }
  remember(q:URLSearchParams){
    const entries=[
      ['fit',BOARD_FITTINGS[this.fit-1]],['cloth',BOARD_PATCHES[this.dye-1]?.id],
      ['coat',OUTFITS[this.look]],['view',angles[this.lens].toLowerCase()],
    ];
    for(const [key,value] of entries){
      if(this.active&&value)q.set(key,value);
      else q.delete(key);
    }
  }
  actions(button:(id:string,label:string)=>string){
    if(!this.inspecting)return button('bench','Return to fitting');
    const item=(key:string,action:string,current:string)=>button(key,'<small>'+action+'</small>'+current);
    return item('coat','Outfit',coats[this.look])+item('cloth','Patch',dyes[this.dye])+
      item('fit','Fitting',fits[this.fit])+item('lens','View',angles[this.lens])+button('ride','Ride ↗');
  }
  start(){
    const {rpg,zone,player}=this.game;
    this.active=true;
    rpg.dev.setLevel(10);
    for(const key of Object.keys(boardCuts)){
      const id='board_'+key;
      if(!rpg.core.inventory.owned(id))rpg.core.inventory.add(id,1,{silent:true});
    }
    this.apply();
    // The prop on the rope bridge stands within the wingspan of a fitted
    // Galeheart. Start three steps up the bank with space for a full turn.
    player.resetRide(zone.pt('orchard1',.68,4.01,.38),zone.orchardRun.yaw);
    player.toggleBoard();
    player.boardHold=true;
    this.inspecting=true;
    this.game.holdCombat=true;
    this.resetView();
    this.frame(0);
  }
  choose(cut:Cut){
    this.cut=cut;this.apply();
  }
  private apply(){
    const {rpg}=this.game;
    const id='board_'+this.cut;
    if(rpg.equipped.board?.itemId!==id)rpg.equip(id);
    rpg.core.setFlag('outfit',this.look);
    rpg.core.setFlag('board_fitting',this.fit);
    rpg.core.setFlag('board_patch',this.dye);
  }
  act(key:string){
    if(key==='ride'){
      this.release();
      this.game.player.boardHold=false;
      return;
    }
    if(key==='lens'){this.lens=(this.lens+1)%angles.length;this.resetView();return}
    if(key==='fit')this.fit=(this.fit+1)%fits.length;
    if(key==='cloth')this.dye=(this.dye+1)%dyes.length;
    if(key==='coat')this.look=(this.look+1)%coats.length;
    this.apply();
  }
  private resetView(){
    this.lastLook=0;
    this.angle=this.lens===0?-.82:this.lens===1?-2.13:-.28;
    this.height=this.lens===0?.12:this.lens===1?.37:.055;
    this.turning=.029;
  }
  release(){
    if(!this.inspecting)return;
    const {rig,player}=this.game;
    this.inspecting=false;
    this.game.holdCombat=false;
    rig.cineTarget=rig.cine=0;
    rig.snapBehind(player.yaw);
  }
  leave(){this.release();this.active=false}
  frame(dt:number){
    const {engine,input,player,rig}=this.game;
    if(!this.inspecting)return;
    if(input.look.x||input.look.y){
      this.angle+=input.look.x;
      this.height=clamp(this.height-input.look.y,-.125,1.34);
      this.lastLook=6;
      this.turning=0;
      input.look.x=input.look.y=0;
    }else if(this.lastLook>0)this.lastLook-=dt;
    this.turning=damp(this.turning,this.lastLook>0?0:this.lens===2?.035:.123,2,dt);
    this.angle+=dt*this.turning;
    const tall=engine.camera.aspect<1;
    const short=innerHeight<500;
    const distance=this.lens===2?(tall?.79:.795):this.lens===1?(tall?3.26:1.75):tall?3.18:short?3.24:2.78;
    const theta=player.yaw+this.angle;
    const bob=this.lens===2?.021*Math.sin(this.game.time*2.4):0;
    const aim=this.lens===2?1.385+bob:this.lens===1?.04:.69;
    rig.cineLook.copy(player.pos);
    rig.cineLook.y+=aim+(short?.14:tall?.044:.064)*distance;
    rig.cinePos.set(player.pos.x+distance*Math.cos(this.height)*Math.sin(theta),
      player.pos.y+aim+distance*Math.sin(this.height),player.pos.z+distance*Math.cos(this.height)*Math.cos(theta));
    rig.cineTarget=rig.cine=1;
  }
}

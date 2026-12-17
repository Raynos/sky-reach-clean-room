import { readVariant } from './variant';
import type { Game } from '../game/game';
import { chalkMark, PRACTICE_HEADING, PRACTICE_RISE } from '../world/kitewick/range';
import { ITEMS } from '../game/data/items';
import { xpForLevel } from '../game/rpg/progression';

export const families={bow:'Crossbow',hawk:'Hawk',pistol:'Flintlock'};
export type Family=keyof typeof families;
const caseAt:Record<Family,string[]>={
  bow:['xbow_bellows','xbow_thunder','xbow_galebreaker','xbow_practice','xbow_reed','xbow_dock'],
  hawk:['hawk_paper','hawk_silkwing','hawk_gilded'],
  pistol:['pistol_pepperbox','pistol_deadeye','pistol_sergeant','pistol_spark']
};

/** Same wharf, six moving practice kites and equipped-weapon controls
 * as the campaign. Changing a weapon leaves time and aim untouched. */
export class DockTrial {
  family:Family='bow';
  hits=0;
  private selection={bow:0,hawk:0,pistol:0};

  constructor(private game:Game,q:URLSearchParams){
    this.family=readVariant(families,q.get('variant'),'bow');
    const slot=caseAt[this.family].indexOf(q.get('item')??'');
    if(slot>=0)this.selection[this.family]=slot;
  }
  get item(){return caseAt[this.family][this.selection[this.family]]}
  get title(){return ITEMS[this.item].name}
  caption(touch:boolean){
    const fire = touch ? {
      bow: 'Hold the bolt to pump. Drag to line up and release to fire.',
      hawk: 'Tap to send a hawk.',
      pistol: 'Hold the spark to fire a volley.',
    } : {
      bow: 'Hold K or left click to pump, then release to fire.',
      hawk: 'K launches a hawk.',
      pistol: 'Hold K or left click to fire.',
    };
    const control = touch ? 'the sight' : 'Q or the right mouse button';
    const fineAim = this.game.input.settings.aimMode === 'hold'
      ? `Hold ${control} for fine aim.`
      : `${touch ? 'Tap' : 'Press'} ${control} to toggle fine aim.`;
    return `${fire[this.family]} ${fineAim}`;
  }
  start(){
    const {rpg,player,physics,sites,rig}=this.game;
    rpg.core.state.xp=xpForLevel(12);
    rpg.core.applyLevel(12,false);
    const p=chalkMark(sites.pos('kitewick_dock')!);
    p.y=(physics.groundY(p.x,p.z,p.y+2,4)??p.y)+.04;
    player.resetRide(p,PRACTICE_HEADING);
    this.hits=0;
    this.equip();
    rig.snapBehind(PRACTICE_HEADING,PRACTICE_RISE);
  }
  fromPack(id:string){
    for(const f of Object.keys(caseAt) as Family[]){
      const i=caseAt[f].indexOf(id);
      if(i<0)continue;
      this.family=f;
      this.selection[f]=i;
      break;
    }
  }
  next(){
    const f=this.family;
    this.selection[f]=(this.selection[f]+1)%caseAt[f].length;
    this.equip();
  }
  equip(){
    const {rpg,player}=this.game;
    const id=this.item;
    if(!rpg.core.inventory.owned(id))rpg.core.inventory.add(id,1,{required:true,silent:true});
    if(rpg.equipped.ranged?.itemId!==id)rpg.equip(id);
    if(player.weaponOut!=='ranged')player.swapWeapon();
  }
}

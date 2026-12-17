import { Vector3, type Group } from 'three';
import type { Game } from '../../game/game';
import type { Neighbour } from './neighbour';
import './overheard.css';

const trade = [
  [
    ['One with a bruise, please.', 'Going to eat it right here, then?'],
    ['This one’s still warm.', 'Sun on the north wall.'],
    ['Where’s the big basket?', 'The little ones made a boat of it.'],
    ['Do you take honey?', 'Set it here. Try a plum.'],
  ],
  [
    ['Letter for the lower isles.', 'Can it swim?'],
    ['I’ve got two for Brisa.', 'Then I owe you a stamp.'],
    ['The usual. No address.', 'Off to sleepy Corwin it goes.'],
    ['Has the post gone?', 'She’s tying her boots. Hurry.'],
  ],
  [
    ['How much for the blue?', 'A story from the ferry.'],
    ['That’s my sister’s writing!', 'She sent the pattern too.'],
    ['Will this hold a sail?', 'Half your town hangs by it.'],
    ['I broke another string.', 'Try a knot this time.'],
  ],
  [
    ['Do you have anything for heights?', 'Keep both feet in your boots.'],
    ['A jar for the night watch.', 'Don’t wake them.'],
    ['What’s that green one for?', 'Keeping flies off the yellow one.'],
    ['Can you use this silk?', 'Just what I needed for the jars.'],
  ],
];
const high = [
  ['There go the plums!', 'Catch the big one for me!'],
  ['Any letters for the sky?', 'Taking them up myself.'],
  ['I think the mast just moved.', 'Hold this end. Pull!'],
  ['Bottle rolling your way!', 'That’s the third one.'],
];
const wishes = [
  ['That light in the branches…', 'Make a wish before it gets away.'],
  ['Look at the size of her!', 'She started as a sheet of paper.'],
  ['A tail like that!', 'Took me three winters to stitch.'],
  ['The little ones shine too.', 'They’re the ones to follow.'],
];
const home = [
  ['A whole tray for Oda?', 'She’s got a long ride ahead.'],
  ['Will you sign my first letter?', 'There. Now the wind knows you.'],
  ['Save that red for me.', 'Another sail for Maren?'],
  ['Is that a song I hear?', 'The wind’s back in my bottles.'],
];
export function exchange(j:number, visit:number, sailing:boolean, tide:boolean, returned:boolean) {
  if(tide&&visit%2)return wishes[j];
  if(sailing)return high[j];
  if(returned&&visit%3===1)return home[j];
  return trade[j][(visit+Math.floor(visit/4))%4];
}

/** Project exactly one voice into the street. A roof or the back of
 * a house hides it. Talking to someone always takes precedence. */
export class Overheard {
  private paper=document.createElement('div');
  private author=document.createElement('b');
  private message=document.createElement('span');
  private point=new Vector3();
  private ndc=new Vector3();
  private chosen:Neighbour|null=null;
  private distance=Infinity;
  private words='';
  private x=0;
  private y=0;
  private width=0;
  private height=0;
  private rest=0;
  private heard:Neighbour|null=null;
  private shown='';
  private enabled=false;

  constructor(private g:Game) {
    this.paper.className='neighbour-call';
    this.paper.setAttribute('aria-hidden','true');
    this.paper.hidden=true;
    this.paper.append(this.author,this.message);
    g.hud.root.append(this.paper);
    g.zone.onDispose(()=>this.paper.remove());
  }
  begin(dt:number, present:boolean):void {
    const g=this.g;
    this.chosen=null;
    this.distance=Infinity;
    this.rest=Math.max(0,this.rest-dt);
    this.enabled=present && this.rest===0 && g.player.mode==='foot' && !g.rpg.inCombat &&
      !g.rpg.reach.muted && !g.input.uiOpen && !g.rpg.dialog.current && !g.player.firstPerson;
    if(!this.enabled)return;
    this.width=innerWidth;
    this.height=innerHeight;
  }

  offer(parent:Group, speaker:Neighbour, line:string, ear:Vector3):void {
    if(!line || !this.enabled || !speaker.root.visible || this.heard && this.heard!==speaker)return;
    const d=speaker.pos.distanceToSquared(ear);
    if(d>10.75**2||d>this.distance||d<1)return;
    const {camera}=this.g.engine;
    const p=this.point.copy(speaker.head).applyMatrix4(parent.matrixWorld);
    const q=this.ndc.copy(p).project(camera);
    if(Math.abs(q.z)>1||Math.abs(q.x)>.88||Math.abs(q.y)>.76)return;
    const x=(q.x+1)*.5*this.width, y=(1-q.y)*.5*this.height;
    const narrow=this.g.hud.layout!=='desk';
    if(y<(narrow?103:121)||y>this.height*.708||x<46||x>this.width-56)return;
    if(this.g.physics.occludesCamera(camera.position,p))return;
    this.x=x;
    this.y=y;
    this.chosen=speaker;
    this.distance=d;
    this.words=line;
  }

  finish(){
    const card=this.paper;
    if(!this.chosen) {
      if(this.heard){this.rest=.43;this.heard=null;}
      if(!card.hidden)card.hidden=true;
      return;
    }
    if(this.heard!==this.chosen||this.words!==this.shown) {
      this.author.textContent=this.chosen.name;
      this.message.textContent=this.words;
      this.shown=this.words;
      this.heard=this.chosen;
    }
    const margin=this.g.hud.layout==='desk'?124:92;
    const x=Math.max(margin,Math.min(this.x,this.width-margin));
    card.hidden=false;
    card.style.setProperty('--stem',Math.round(this.x-x)+'px');
    card.style.transform='translate('+Math.round(x)+'px,'+Math.round(this.y)+'px) translate(-50%,-100%)';
  }
}

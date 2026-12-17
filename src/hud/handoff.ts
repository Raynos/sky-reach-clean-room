import { Vector3 } from 'three';
import { audio } from '../core/audio';
import type { Game } from '../game/game';
import { RUN_TO_PIER } from '../world/kitewickJourney';
import { ICON } from './icons';
import './handoff.css';

type Call = 'run' | 'jump' | 'board' | 'carry' | 'land' | '';

/** Follow the rider's actual progress along the street. A player who
 * watches the sail rise from the market can simply let the call pass. */
export function guideLift(game:Game) {
  const town=game.zone.kitewick;
  if(!town)return;
  const {input,player:p,hud,rig}=game;
  const local=new Vector3();
  const panel=document.createElement('aside');
  panel.className='lift-call';
  panel.setAttribute('role','status');
  hud.root.append(panel);
  let call:Call='', active=false, last='', led=false, caught=0;
  const show=(key:Call)=>{
    const gamepad=input.scheme==='gamepad', touch=hud.layout!=='desk'&&!gamepad;
    const id=key+input.scheme+hud.layout;
    if(last===id)return;
    last=id;
    if(key==='jump'&&call!==key)audio.play('ferry_bell',{power:.54});
    call=key;
    panel.hidden=!key;
    hud.root.dataset.lift=key;
    const control=(name:string,k:string,g:string)=>touch?ICON[name]:'<kbd>'+(gamepad?g:k)+'</kbd>';
    const board=control('board','R','LB');
    panel.innerHTML={
      '':'',
      run:'<em>Tam</em> Follow the gold thread to the pier',
      jump:control('jump','Space','A')+' Jump &ensp; '+board+' Call board',
      board:board+' Call your board',
      carry:'<em>Tam</em> You’ve got us! Let the line pull.',
      land:'<em>Brisa</em> Ease off to land on the pier',
    }[key];
  };
  panel.hidden=true;
  game.onLate.push(()=>{
    const {state}=town;
    rig.launch.tick(town.unfurlAge);
    if(!town.lifting||state.variant!=='handoff'){
      if(active){ show(''); active=false; }
      return;
    }
    town.node.worldToLocal(local.copy(p.pos));
    if(!active){
      active=true;
      led=false;
      if(rig.idleLook>.14&&state.phase==='unfurling'&&p.mode==='foot'&&local.x<0&&p.platform===town.platform){
        // Start looking along the street. Any subsequent turn belongs to the rider.
        rig.snapBehind(RUN_TO_PIER,-.12);
        if(Math.hypot(local.x+14.9,local.z+3.9)<2.7){
          rig.launch.bench(town.node.position);
        }
      }
    }
    if(game.paused||game.rpg.dialog.current){show('');return;}
    if(state.leading){
      if(!led){caught=town.time;led=true;}
      show(town.time-caught<1.85?'carry':p.pos.y>412?'land':'');
      return;
    }
    if(led||state.progress>.13||Math.abs(local.z)>14||local.y < -12){show('');return;}
    if(p.mode==='board'){show('');return;}
    if(local.x<7){show('run');return;}
    show(p.grounded?'jump':'board');
  });
}

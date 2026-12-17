import { offersBorrowedWind } from '../world/borrowedWind';
import type { Game } from '../game/game';
import { angleDelta, dampAngle, smoothstep } from '../util/noise';
import { ICON } from './icons';

type Hint = 'borrow' | 'brake' | 'step' | 'call' | 'coast' | 'dismount' | 'wait' | 'turn' | '';

/** While riding the actual road, Oda's lesson follows the sign, the
 * sheltered landing and the ram's animation. The long flight, a walker
 * and a returning rider can all pass by without stopping. */
export function guideOrchard(game: Game) {
  const { player, input, rig, rpg, hud } = game;
  const cue = document.createElement('aside');
  cue.className = 'lift-call road-call';
  cue.setAttribute('role', 'status');
  cue.hidden = true;
  hud.root.append(cue);
  let last = '';
  let coasted = false;
  let framing = 0;
  function show(hint: Hint) {
    const key = hint && hint + input.scheme + hud.layout;
    if (key === last) return;
    last = key;
    cue.hidden = !hint;
    hud.root.dataset.road = hint;
    const pad = input.scheme === 'gamepad';
    const button = (icon: string, key: string, controller: string) =>
      !pad && hud.layout !== 'desk' ? ICON[icon] : '<kbd>' + (pad ? controller : key) + '</kbd>';
    const fan = button('fan', 'K', 'X');
    cue.innerHTML = {
      '': '',
      borrow: button('board', 'R', 'LB') + ' Ride to town or walk the bridge',
      brake: 'Pull back to brake · Let go to land',
      step: button('board', 'R', 'LB') + ' Step off in the market',
      call: button('board', 'R', 'LB') + ' Call your board at the sign',
      coast: 'Let go to land by the ram',
      dismount: fan + ' Leap off with your fan',
      wait: 'Watch for lowered horns',
      turn: fan + ' Turn the charge!',
    }[hint];
  }
  function update(dt: number): Hint {
    const { x, y, z } = player.pos;
    if (x < -224 || x > -107 || Math.abs(z) > 26 || y < 243 || y > 268 || !player.alive ||
        game.titleCam || game.paused || input.uiOpen || rpg.dialog.current || document.getElementById('studio')) {
      coasted = false;
      framing = 0;
      return '';
    }
    const q = rpg.quests.progress('mq01');
    if (!q) return '';
    const step = rpg.quests.currentStep(q)?.id;
    const river = player.currentRiver;
    if (rpg.flag('starter_ram')) {
      if (step === 'bridges' && player.mode === 'foot' && player.canBoard && player.grounded &&
          offersBorrowedWind(player.pos) && !player.isSwinging) return 'borrow';
      if (step === 'bridges' && river.startsWith('orchard_')) return 'brake';
      if (step === 'maren' && player.boardHold && player.platform?.id === 'kitewick_deck') return 'step';
      return '';
    }
    if (step !== 'goats' || x < -214 || x > -143 || y > 263) return '';
    if (river === 'orchard_shoulder') coasted = true;
    if (coasted && river !== 'orchard_shoulder') {
      if (player.boardHold && rig.idleLook > .55) framing = 1.15;
      coasted = false;
    }
    if (!rpg.flag('opening_orchard_ride')) {
      if (player.mode === 'foot' && player.canBoard && x < -183 && Math.abs(z - 3) < 7 &&
          Math.sin(rig.yaw) > .62) return 'call';
      if (river.startsWith('orchard_') && !player.climbingOnBoard && player.boostT <= 0 &&
          x < -161) return 'coast';
    }
    if (x < -169 || player.firstPerson || player.meleeClass !== 'fan') return '';
    const ram = game.combat.enemies.find(e => e.spawnId === 'westgate_duel' && e.alive);
    if (!ram || ram.pos.distanceToSquared(player.pos) > 9.5 ** 2) return '';
    // Once the board has come to rest, give the ram space beside the
    // rider's silhouette. A manual look, a step or a swing ends it.
    if (!player.boardHold || rig.idleLook < .15 || Math.hypot(input.move.x, input.move.y) > .11) framing = 0;
    if (framing > 0) {
      framing -= dt;
      const target = Math.atan2(ram.pos.x - x, ram.pos.z - z);
      const turn = angleDelta(rig.yaw, target);
      const margin = rig.camera.aspect < 1 ? .158 : .245;
      if (Math.abs(turn) > margin && Math.abs(turn) < 1.58 && rig.motionScale > 0) {
        rig.yaw = dampAngle(rig.yaw, target - margin * Math.sign(turn), 6 * smoothstep(.55, 1, rig.idleLook), dt);
      }
    }
    if (player.boardHold) return 'dismount';
    if (player.mode === 'foot' && ram.engaged && !ram.fx.shoulderRest) {
      if (ram.attackId === 'ram' && (ram.state === 'windup' && ram.stateTime >= .5 * ram.stateDur ||
          ram.state === 'attack' && ram.stateTime < .26)) return 'turn';
      if (ram.state !== 'stagger' && ram.state !== 'attack') return 'wait';
    }
    return '';
  }
  game.onLate.push(dt => show(update(dt)));
}


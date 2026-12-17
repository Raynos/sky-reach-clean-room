import type { Game } from '../game/game';
import { MAIN_QUEST_IDS } from '../game/data/quests';
import { previewWake } from '../world/zoneMovers';
import { HARP } from '../world/heights/approach';
import { glowBridgeApproach } from '../world/ways';

export const heightsTakes = { sweep: 'Sunward', west: 'Crownward', pluck: 'Pluck', nest: 'Hatchling', bridge: 'Kite Camp', song: 'Tide horn' };
export type HighTake = keyof typeof heightsTakes;

export function highTakeFromURL(key: string | null): HighTake {
  return key && Object.hasOwn(heightsTakes,key) ? key as HighTake : 'sweep';
}

/** Free-roam starts with the kit for a Heights visit. The strings,
 * basket and bridge all follow the same rules as the story versions. */
export function startHeights(g: Game, take: HighTake, cue: (text:string, seconds:number)=>void) {
  const { zone, player, rpg, rig, sites, hud } = g;
  const touch = hud.layout !== 'desk';
  const ride = take === 'sweep' || take === 'west';
  rpg.dev.setLevel(11);
  for (const id of ['board_swift', 'fan_heights', 'xbow_bellows']) {
    rpg.core.inventory.add(id, 1, {equip:true, required:true, silent:true});
  }
  rpg.core.inventory.add('tonic_major', 3, {silent:true});
  rpg.core.unlock('board');
  rpg.core.unlock('gust');
  let yaw = 0;
  let pitch = -.136;
  if (take === 'song') {
    const q=rpg.core.state.quests;
    q.active=[];
    q.completed=MAIN_QUEST_IDS.slice(0,6);
    q.tracked=null;
    rpg.core.setFlag('mossback_called');
    rpg.core.unlock('great_updraft');
    rpg.quests.checkAutoStart();
    rpg.quests.track('mq07');
    previewWake(zone,'song');
    sites.update();
    const start=sites.get('heights_landing')!;
    const dir=sites.pos('hint_mossback_landed')!.clone().sub(start.pos);
    yaw=Math.atan2(dir.x,dir.z);
    const p=start.pos.clone().addScaledVector(dir.setY(0).normalize(),-.83);
    player.resetRide(p,yaw);
    pitch=-.08;
    cue(touch?'Tap Sound to ride the song to Mossback.':'F to sound the horn and ride to Mossback',5.2);
  } else if (take === 'nest') {
    // Try the basket after the raiders and their guard are gone.
    for (const group of g.director.spawner.ambient) {
      if (group.g.id.startsWith('aerie_')) g.director.spawner.remove(group);
    }
    sites.update();
    yaw = -Math.PI / 2;
    const p = sites.pos('aerie_haul')!.clone();
    p.y += .061;
    player.resetRide(p, yaw);
    cue(touch ? 'Tap Ride up. Step into the nest when the basket stops.' :
      'Press F to ride up. Walk forward to the nest when the basket stops.', 6);
  } else if (take === 'bridge') {
    const way = zone.ways.ways.find(w => w.id === 'glow:heights_dock-kite_camp')!;
    const p = glowBridgeApproach(way);
    p.y = (zone.isl('heights_dock').topY(p.x,p.z) ?? p.y) + .096;
    yaw = Math.atan2(way.from.pos.x - p.x, way.from.pos.z - p.z);
    player.resetRide(p, yaw);
    pitch = -.214;
    cue(touch ? 'Tap Ride to or walk between the lamps. Let go to stop at Kite Camp.' :
      'Press F or walk between the lamps. Let go to stop at Kite Camp.', 6);
  } else {
    const side = take === 'west' ? -1 : 1;
    const u = ride ? -5.21 * side : 0, v = ride ? 1.043 : -.91;
    const {x,z} = HARP, c = Math.cos(HARP.yaw), s = Math.sin(HARP.yaw);
    yaw = HARP.yaw + (ride ? side * Math.PI / 2 : 0);
    const p = zone.pt('galespine', x + u*c + v*s, z - u*s + v*c, .086);
    player.resetRide(p, yaw);
    cue(ride ?
      (touch ? 'Push forward across all nine strings. Let go when the rays appear.' : 'Hold W across all nine strings. Let go when the rays appear.') :
      (touch ? 'Tap Pluck. Sidestep to try another string.' : 'F plucks a string. Sidestep with A and D to change the note.'), 6);
  }
  if (ride) {
    player.toggleBoard();
    player.boardHold = true;
  }
  rig.snapBehind(yaw, pitch);
}


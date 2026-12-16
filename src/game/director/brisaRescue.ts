import { Vector3 } from 'three';
import { bus } from '../../core/events';
import { audio } from '../../core/audio';
import type { River } from '../../world/flow';
import type { Zone, ZoneCtx } from '../../world/zone';
import { skiffMesh } from '../../world/zoneExtras';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const belowSky = v(-176.2, 18, 21.4);
const netBerth = v(-176.2, 248.1, 21.4);
const GULL_RECOVERY = 'kitewick_brisa_recovery';

type RescueBeat = 'missed_ferry' | 'rescued' | 'corwin_late' | 'gull_line' | 'gull_skiff' | 'gull_returned';

declare module '../../core/events' {
  interface GameEvents {
    brisaRescue: { beat: RescueBeat; from: Vector3; to: Vector3 };
  }
}

/** Corwin's relief skiff serves the Orchard and the later Gull approach. */
export function installBrisaRescue(zone: Zone): void {
  const { flows, sites } = zone.h;
  const net = zone.orchardRun.recovery;
  const line = net.clone().add(v(0, 0.07, 1.3));
  const shore = zone.rim('kitewick', -210, 24, 0.94).add(v(0, 0.1, 0));
  const landing = shore.clone().add(v(-4.4, 0.3, 0));
  const { node, plat } = zone.mover('corwin_rescue_skiff', (kit) => {
    skiffMesh(kit);
    kit.walk.box(1.9, 0.22, 4.2, { color: 0 }, 0, 0.19, 0);
  });
  node.position.copy(belowSky);
  node.visible = false;
  plat.sync(1 / 60, false);
  const deck = sites.set('corwin_rescue_deck', v(0, 0.32, 0), { anchor: node, platform: plat });
  zone.ways.addMover(deck.id, 'Corwin’s skiff', deck);
  sites.set('corwin_rescue_wharf', shore);
  sites.set('brisa_rescue_line', line);
  sites.addInteractable({
    id: 'brisa_rescue_line', kind: 'object', pos: line, radius: 3.5, name: 'Brisa’s Lost Line', verb: 'Take',
    canUse: () => openingReady(zone.ctx) && !openingRide,
    onUse: () => {
      if (!openingReady(zone.ctx) || openingRide) return;
      openingRide = true;
      zone.setWind('orchard_brisa_rescue', true);
      zone.ctx?.rpg.core.toast('Mount your board and let the line pull you up to Corwin’s deck.', 'quest');
    },
  });

  zone.river('orchard_brisa_rescue', [line, v(-175.15, 243.4, 13), v(-176.05, 248.15, 17.7),
    netBerth.clone().add(v(0.1, 0.7, -0.45))], 2.8, 10, false,
  { from: 'orchard_recovery', to: deck.id, noun: 'Rescue line' });
  const put = new Vector3();
  const approach = new Vector3();
  const wideTurn = new Vector3();
  const from = new Vector3();
  const passes = new Vector3();
  let openingRide = false;
  let openingAge = 0;
  let ferryHome = 0;
  let nearGull = 0;
  let cooldown = 0;
  let gullRide = 0;
  let gullWind: River | null = null;
  let gullWindAge = 0;
  let state: ZoneCtx['rpg']['core']['state'] | null = null;

  function openingReady(ctx: ZoneCtx | null): boolean {
    const rpg = ctx?.rpg;
    return !!rpg && !!rpg.flag('brisa_missed_ferry') && !rpg.flag('brisa_helped') && !rpg.quests.isComplete('mq01');
  }

  const showSkiff = (pos: Vector3, yaw: number, dt: number): void => {
    node.visible = true;
    node.position.copy(pos);
    node.rotation.y = yaw;
    plat.sync(dt);
  };
  const hideSkiff = (dt: number): void => {
    if (!node.visible) return;
    node.visible = false;
    node.position.copy(belowSky);
    plat.sync(dt, false);
  };
  const announce = (beat: RescueBeat, a: Vector3, b: Vector3): void => {
    bus.emit('brisaRescue', { beat, from: a.clone(), to: b.clone() });
  };

  function updateOrchard(dt: number, { rpg, player }: ZoneCtx): boolean {
    const finished = rpg.quests.isComplete('mq01');
    if (!rpg.flag('brisa_missed_ferry')) {
      if (finished || !rpg.flag('westgate_departed') || player.pos.distanceToSquared(net) > 47 ** 2) return false;
      rpg.flagEvent('brisa_missed_ferry');
      announce('missed_ferry', zone.orchardRun.low[2], net);
    }
    if (rpg.flag('brisa_skiff_home')) return false;
    openingAge += dt;
    if (openingRide && player.platform === plat) {
      openingRide = false;
      zone.setWind('orchard_brisa_rescue', false);
      if (!rpg.flag('brisa_helped')) {
        if (player.mode === 'board') {
          player.setMode('foot');
          player.vel.set(0, 0, 0);
        }
        rpg.flagEvent('brisa_helped');
        rpg.core.toast('Brisa made the deck. Corwin is taking you both to Kitewick.', 'info');
        announce('rescued', net, deck.pos);
      }
    }
    if (!finished && !rpg.flag('brisa_helped')) {
      if (openingAge < 3) {
        const a = openingAge / 3;
        put.copy(netBerth).add(v(4 * (1 - a), -5 * (1 - a), 11 * (1 - a)));
        showSkiff(put, Math.PI, dt);
      } else showSkiff(netBerth, 0, dt);
      return true;
    }
    zone.setWind('orchard_brisa_rescue', false);
    const helped = !!rpg.flag('brisa_helped');
    const departed = helped || ferryHome > 15;
    ferryHome += dt;
    if (!departed) {
      showSkiff(netBerth, 0.4, dt);
      return true;
    }
    const t = Math.min(1, (ferryHome - (helped ? 0 : 15)) / 5.2);
    const ease = t * t * (3 - 2 * t);
    put.lerpVectors(netBerth, landing, ease);
    put.y += Math.sin(Math.PI * ease) * 3.6;
    showSkiff(put, Math.atan2(landing.x - netBerth.x, landing.z - netBerth.z), dt);
    if (t === 1 && !helped && !rpg.flag('brisa_corwin_recovered')) {
      rpg.flagEvent('brisa_corwin_recovered');
      announce('corwin_late', net, landing);
    }
    if (t === 1 && player.platform !== plat && player.pos.distanceToSquared(put) > 55 ** 2) {
      rpg.flagEvent('brisa_skiff_home');
      return false;
    }
    return true;
  }

  function updateGull(dt: number, { player, rpg }: ZoneCtx): boolean {
    if (gullWind) {
      gullWindAge += dt;
      if (player.platform === sites.get('gull_rigging')?.platform && gullWindAge < 11) {
        if (!rpg.flag('brisa_returned_favor')) rpg.flagEvent('brisa_returned_favor');
        announce('gull_returned', from, player.pos);
        gullWindAge = 11;
      }
      if (gullWindAge >= 11) {
        flows.removeRiver(gullWind);
        gullWind = null;
      }
    }
    const yard = sites.pos('gull_rigging');
    if (gullRide) {
      if (player.mode === 'dead' || !yard) {
        gullRide = 0;
        return false;
      }
      if (player.launched) {
        showSkiff(put.copy(player.pos).add(v(0, -0.32, 0)), player.yaw, dt);
        return true;
      }
      if (gullRide === 1) {
        gullRide = 2;
        player.rideGust(approach.copy(yard).add(v(0, 0.35, 0)), 4.8, 3.2, true);
        return true;
      }
      gullRide = 0;
      if (!rpg.flag('corwin_gull_recovery')) rpg.flagEvent('corwin_gull_recovery');
      announce('gull_returned', from, yard);
      return false;
    }
    if (!yard || player.mode === 'dead' || zone.kitewick?.state.phase !== 'broadside' || !rpg.quests.isActive('mq09')) return false;
    nearGull = Math.max(0, nearGull - dt);
    cooldown = Math.max(0, cooldown - dt);
    const p = player.pos;
    const port = zone.kitewick.state.side === 'port';
    const x = port ? -215 - p.x : p.x;
    const z = port ? p.z + 22 : p.z;
    const gap = x > -100 && x < -59 && z > -43 && z < -13;
    if (gap && p.y > 448 && p.y < 470) nearGull = 5;
    if (!gap || !nearGull || cooldown > 0 || p.y > 442 || p.y < 407 || player.vel.y > -4 || player.platform || player.launched) return false;
    from.copy(p);
    nearGull = 0;
    cooldown = 12;
    if (rpg.flag('brisa_helped')) {
      const edge = zone.kitewick.broadsideWake.at(-1)!;
      passes.copy(p).lerp(edge, 0.42);
      passes.y = Math.min(edge.y - 11, passes.y + 2.4);
      passes.z = Math.min(edge.z + 1, passes.z);
      const swing = v(port ? -151 : -64, 453, edge.z - 3);
      gullWind = flows.addRiver(GULL_RECOVERY, [p.clone().add(v(0, -2.7, 0)), passes.clone(), swing, edge.clone()], 6.4, 17, true,
        { draft: true, exitSpeed: 6.8 });
      gullWindAge = 0;
      announce('gull_line', p, edge);
    } else {
      gullRide = 1;
      announce('gull_skiff', p, yard);
      wideTurn.set(port ? -105 : -110, 444, port ? -75 : -53);
      player.rideGust(wideTurn, 3, 2.8, true);
      audio.play('ferry_horn', { power: 0.45 });
    }
    return gullRide > 0;
  }

  zone.ticks.push((dt, ctx) => {
    if (ctx.rpg.core.state !== state) {
      state = ctx.rpg.core.state;
      openingRide = false;
      openingAge = ferryHome = nearGull = cooldown = gullRide = 0;
      zone.setWind('orchard_brisa_rescue', false);
      if (gullWind) flows.removeRiver(gullWind);
      gullWind = null;
      hideSkiff(dt);
    }
    if (gullRide || zone.kitewick?.state.phase === 'broadside') {
      if (!updateGull(dt, ctx)) hideSkiff(dt);
    } else if (!updateOrchard(dt, ctx)) hideSkiff(dt);
  });
}

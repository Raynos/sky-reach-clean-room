/**
 * Old Mossback's swim on the real world (src/world/zoneMovers.ts): round his
 * lap (layout.leviathanPath) he rests beside Heights Dock (STOP_DOCK) and just
 * past the Great Updraft (STOP_UP). He used to re-arrive at a stop he had
 * rested at for ever (`before <= stop`); and with a rider aboard who is not
 * fighting he swims faster than his cruise.
 */
import { steadyHinge } from '../../src/world/leviathan/saddle';
import { onMossbackMeadow } from '../../src/world/leviathan/back';
import { Matrix4, Vector3, type Mesh } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Input } from '../../src/core/input';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { G, RAPIER, type MovingPlatform } from '../../src/core/physics';
import { leviathanPath } from '../../src/world/layout';
import { STOP_DOCK, STOP_UP, swimPath } from '../../src/world/zoneMovers';
import { buildRealWorld, bindStandIn, printOut, type Bound, type BuiltWorld } from './harness';

let B: BuiltWorld;
let S: Bound;
let him: MovingPlatform;

const xz = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * Run `seconds`, sampling where he is once a second: the seconds he spent at
 * each stop, and the fastest he went over any one second (metres, level).
 */
function swim(seconds: number): { dock: number; up: number; fastest: number; firstUp: number } {
  const dock = leviathanPath(STOP_DOCK, new Vector3());
  const up = leviathanPath(STOP_UP, new Vector3());
  const at = him.object.position;
  const prev = at.clone();
  const hand=B.zone.h.scene.getObjectByName('Mossback • lap hand')!;
  const moon=B.zone.h.scene.getObjectByName('Mossback • berth light')!;
  const predicted=new Vector3();
  const out = { dock: 0, up: 0, fastest: 0, firstUp: -1 };
  for (let t = 1; t <= seconds; t++) {
    S.run(1);
    leviathanPath(STOP_DOCK-hand.rotation.z/(Math.PI*2),predicted);
    expect(xz(at,predicted)).toBeLessThan(.001);
    if(moon.visible)expect(xz(at,dock)).toBeLessThan(.001);
    if (xz(at, dock) < 0.5) out.dock++;
    if (xz(at, up) < 0.5) {
      out.up++;
      if (out.firstUp < 0) out.firstUp = t;
    }
    out.fastest = Math.max(out.fastest, xz(at, prev));
    prev.copy(at);
  }
  return out;
}

beforeAll(async () => {
  B = await buildRealWorld();
  // (no director: nothing spawns, so nobody is in a fight)
  S = bindStandIn(B, { director: false });
  him = B.sites.get('mossback')!.platform as MovingPlatform;
}, 120_000);

describe('Old Mossback', () => {
  it('supports the heels on the swimming stock while the blades keep beating', () => {
    const skin=him.object.getObjectByName('Old Mossback • beneath the garden') as Mesh;
    const field=skin.geometry.getAttribute('position');
    const tags=skin.geometry.getAttribute('aBody');
    const w=new Vector3(),p=new Vector3();
    const col=him.body.collider(0);
    let sampled=0,worst=0;
    for(let i=0;i<field.count;i++){
      p.fromBufferAttribute(field,i);
      if(tags.getX(i)!==0||tags.getZ(i)<1.15||p.z> -41.3||p.z< -77)continue;
      const hinge=steadyHinge(p);
      expect(Math.max(0,-p.z-33-hinge)).toBe(0);
      him.object.localToWorld(w.copy(p));
      const hit=B.physics.world.castRay(new RAPIER.Ray({x:w.x,y:w.y+1,z:w.z},{x:0,y:-1,z:0}),
        3,false,undefined,undefined,undefined,undefined,c=>c.handle===col.handle);
      if(!hit)throw new Error('Missing tail support at '+p.toArray());
      worst=Math.max(worst,Math.abs(1-hit.timeOfImpact));
      sampled++;
    }
    expect(sampled).toBeGreaterThan(150);
    expect(worst).toBeLessThan(.024);
    expect(steadyHinge(new Vector3(0,0,0))).toBe(0);
    expect(steadyHinge(new Vector3(0,30,-64))).toBe(0);
    expect(steadyHinge(new Vector3(0,-9,-64))).toBe(38);
    expect(steadyHinge(new Vector3(48,-9,-64))).toBe(0);
    printOut(`  Tail stock: ${sampled} samples, worst gap ${(1000*worst).toFixed(2)} mm`);
  });

  it('lets the player step onto the keeper’s moving threshold and walk back out', () => {
    const DT = 1 / 60;
    const { physics } = B;
    const platform = him;
    const deck = him.object;
    const originalPos = deck.position.clone();
    const originalRotation = deck.quaternion.clone();
    const rpg = createRpg({ storage: memoryStorage(), autoload: false });
    const pad = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'kbm', pressed: () => false, held: () => false };
    const rig = {
      yaw: 0, pitch: 0, ads: 0, adsTarget: 0,
      position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
      look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; },
    };
    const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
    try {
      const offset = new Vector3(-9, -5 + 5 * Math.sqrt(1 - (9 / 24) ** 2 - (3 / 32) ** 2), -5);
      const up = new Vector3(0, 1, 0);
      const local = new Vector3();
      platform.sync(DT, false);
      physics.step(DT);
      const step = () => {
        deck.position.x += .047;
        deck.position.z += .038;
        deck.rotation.y += .0017;
        rig.yaw = deck.rotation.y + .9;
        platform.sync(DT);
        physics.step(DT);
        player.update(DT);
        deck.worldToLocal(local.copy(player.pos)).sub(offset).applyAxisAngle(up, -.9);
      };
      for (const x of [0, -.39, .39]) {
        pad.move.y = 0;
        player.resetRide(deck.localToWorld(new Vector3(x, .45, 3.86).applyAxisAngle(up, .9).add(offset)), deck.rotation.y);
        for (let i = 0; i < 26; i++) step();
        pad.move.y = -1;
        for (let i = 0; i < 57; i++) step();
        // The curtain hangs at z=1.96, the table ends at z=.60.
        expect(local.z).toBeLessThan(1.54);
        expect(local.z).toBeGreaterThan(.86);
        expect(local.y).toBeCloseTo(.22, 1);
        expect(player.platform).toBe(platform);
        expect(physics.embeddedSpot(player.pos)).toBe(false);
        pad.move.y = 1;
        for (let i = 0; i < 57; i++) step();
        expect(local.z).toBeGreaterThan(3.14);
        expect(player.platform).toBe(platform);
        expect(physics.embeddedSpot(player.pos)).toBe(false);
      }
    } finally {
      player.dispose();
      rpg.dispose();
      deck.position.copy(originalPos);
      deck.quaternion.copy(originalRotation);
      platform.sync(DT, false);
      physics.step(DT);
    }
  });

  it('rests at the dock, leaves it, and reaches his stop by the Great Updraft (he used to stay at the dock for ever)', () => {
    // a full lap at his cruise is under two minutes, and he rests 34 s at the dock and 26 s by the updraft
    const s = swim(200);
    expect(s.dock, 'rested at the dock').toBeGreaterThanOrEqual(30);
    expect(s.dock, 'and left it').toBeLessThanOrEqual(36);
    expect(s.firstUp, 'reached his stop by the Great Updraft').toBeGreaterThan(0);
    expect(s.up, 'and rested there').toBeGreaterThanOrEqual(20);
    expect(s.up).toBeLessThanOrEqual(28);
    // nobody aboard: his cruise, 9 m/s
    expect(s.fastest).toBeGreaterThan(7);
    expect(s.fastest).toBeLessThan(11);
    expect(S.rpg.inCombat).toBe(false);
  });

  it('no walkable spot of his back meets static rock anywhere round his lap (he rested 26 s by the Great Updraft with 2.7% of his back in Kite Camp\'s rock)', () => {
    // every walkable top spot of his walk mesh, 1.5 m apart, in his own frame
    const P = B.physics, W = P.world, node = him.object;
    const col = him.body.collider(0);
    const vs = col.vertices();
    let x0 = Infinity, x1 = -Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < vs.length; i += 3) {
      x0 = Math.min(x0, vs[i]); x1 = Math.max(x1, vs[i]); y1 = Math.max(y1, vs[i + 1]); z0 = Math.min(z0, vs[i + 2]); z1 = Math.max(z1, vs[i + 2]);
    }
    node.updateMatrixWorld(true);
    const inv = new Matrix4().copy(node.matrixWorld).invert();
    const spots: Vector3[] = [];
    for (let lx = x0; lx <= x1; lx += 1.5) {
      for (let lz = z0; lz <= z1; lz += 1.5) {
        const top = new Vector3(lx, y1 + 2, lz).applyMatrix4(node.matrixWorld);
        const hit = W.castRayAndGetNormal(new RAPIER.Ray({ x: top.x, y: top.y, z: top.z }, { x: 0, y: -1, z: 0 }), 300, false, undefined, undefined, undefined, undefined, (c) => c.handle === col.handle);
        if (hit && Math.abs(hit.normal.y) >= 0.6) spots.push(new Vector3(top.x, top.y - hit.timeOfImpact + 0.02, top.z).applyMatrix4(inv));
      }
    }
    expect(spots.length).toBeGreaterThan(1500);
    // her body standing on each, round his whole lap at both ends of his bob: never in the static world
    const body = new RAPIER.Capsule((1.7 - 0.2) / 2 - 0.3, 0.3);
    const rot = { x: 0, y: 0, z: 0, w: 1 };
    const WORLD = ((0xffff << 16) | G.WORLD) >>> 0;
    const p = new Vector3(), q = new Vector3(), w = new Vector3();
    const bad: string[] = [];
    let samples = 0;
    for (let k = 0; k < 1000; k++) {
      const u = k / 1000;
      for (const bob of [-1.6, 1.6]) {
        swimPath(u, p);
        swimPath(u + 0.004, q);
        node.position.set(p.x, p.y + bob, p.z);
        node.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
        node.updateMatrixWorld(true);
        samples++;
        for (const s of spots) {
          w.copy(s).applyMatrix4(node.matrixWorld);
          const overlap = W.intersectionWithShape({ x: w.x, y: w.y + 0.95, z: w.z }, rot, body, undefined, WORLD);
          // (and inside a closed mesh, which an overlap does not see: every tenth step, it is slow)
          if (overlap || (k % 10 === 0 && P.insideMesh(w.x, w.y + 1, w.z, G.WORLD))) {
            if (bad.length < 5) bad.push(`u ${u.toFixed(3)} bob ${bob}: (${w.x.toFixed(1)}, ${w.y.toFixed(1)}, ${w.z.toFixed(1)})`);
          }
        }
      }
    }
    printOut(`  Mossback's lap: ${spots.length} walkable spots x ${samples} places round it, ${bad.length ? bad.length + '+' : 0} in rock`);
    expect(bad).toEqual([]);
    // the swim goes on from where the sweep left him
    S.run(1 / 60);
  });

  it('with a rider aboard who is not fighting he swims faster than his cruise', () => {
    // on the back of his island, riding him
    S.player.teleport(B.sites.get('hint_mossback_landed')!.pos.clone());
    S.player.platform = him;
    const s = swim(60);
    expect(S.player.platform).toBe(him);
    expect(S.rpg.inCombat).toBe(false);
    expect(s.fastest).toBeGreaterThan(14);
  });

  it('raises just the answered lamps on the Heights mast, in the order played',()=>{
    const {scene}=B.zone.h;
    const lights=['Ember','Gale','Echo'].map(n=>scene.getObjectByName(n+' • mast light')!);
    const height=()=>lights.map(l=>l.position.y);
    const low=height();
    try {
      for(const i of [2,0,1]){
        const old=height();
        S.rpg.core.setFlag(['lit:shrine_ember','lit:shrine_gale','lit:shrine_echo'][i],1);
        S.run(1.6);
        const next=height();
        for(const j of [0,1,2]){
          if(i===j)expect(next[j]-old[j]).toBeGreaterThan(2.8);
          else expect(Math.abs(next[j]-old[j])).toBeLessThan(.024);
        }
      }
    }finally{
      for(const key of ['ember','gale','echo'])S.rpg.core.setFlag('lit:shrine_'+key,0);
      S.run(1.6);
    }
    height().forEach((y,i)=>expect(Math.abs(y-low[i])).toBeLessThan(.024));
  });

  it('answers a missed first landing from Heights pier while he waits at the updraft', () => {
    const { zone, physics, sites } = B;
    const ctx = zone.ctx!;
    const original = ctx.player;
    const pad = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'touch', pressed: () => false, held: () => false };
    const rig = {
      yaw: 0, pitch: 0, ads: 0, adsTarget: 0,
      position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
      look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; },
    };
    const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, S.rpg);
    const pier = sites.get('heights_landing')!;
    const regular = zone.ways.ways.find(w => w.id === 'mossback:heights_dock-board')!;
    const previous = S.rpg.flag('mossback_landed');
    const tick = () => {
      physics.step(1/60);
      player.update(1/60);
      sites.update();
      zone.update(1/60);
    };
    try {
      ctx.player = player;
      player.resetRide(pier.pos.clone(), pier.yaw);
      S.rpg.core.setFlag('mossback_landed', 0);
      S.rpg.core.setFlag('mossback_called', 1);
      for (let n = 0; n < 3600; n++) {
        tick();
        if (n > 120 && xz(him.object.position, swimPath(STOP_UP, new Vector3())) < .08) break;
      }
      expect(regular.open(), 'a wait for an arrival that cannot happen').toBe(false);
      const call = sites.interactable('mossback_horn')!;
      expect(player.pos.distanceTo(call.pos)).toBeLessThan(call.radius);
      expect(call.canUse!()).toBe(true);
      call.onUse!();
      expect(player.launched).toBe(true);
      expect(call.canUse!()).toBe(false);
      for (let i = 0; i < 418; i++) {
        tick();
        if (player.launched && i > 3 && physics.insideMesh(player.pos.x, player.pos.y + .95, player.pos.z, G.WORLD | G.PLATFORM))
          throw new Error('Song through solid scenery at ' + player.pos.toArray().join(', '));
      }
      expect(player.launched).toBe(false);
      expect(player.platform).toBe(him);
      expect(onMossbackMeadow(him.object.worldToLocal(player.pos.clone()), .94)).toBe(true);
      S.rpg.core.setFlag('mossback_landed', 1);
      expect(regular.open()).toBe(true);
      expect(call.canUse!()).toBe(false);
    } finally {
      ctx.player = original;
      S.rpg.core.setFlag('mossback_landed', previous);
      S.rpg.core.setFlag('mossback_called', 0);
      player.dispose();
    }
  });
});

/**
 * Happenings you can see from across the sky: windglass falling as shooting
 * stars, red kites wheeling over a raided isle under a beacon of ember light,
 * rings of gold song rolling off Old Mossback. The director and the rpg own
 * the rules; this only draws them.
 */
import { Mesh, type Scene, Vector3 } from 'three';
import { bus } from '../core/events';
import type { StarShard } from '../game/director/types';
import { propMaterial } from '../render/materials';
import { MeshBuilder } from '../util/meshBuilder';
import { softLights } from '../world/skyways';
import type { Fx, Rgb } from './fx';
import { P } from './particles';

const GLASS: Rgb = [1.2, 2.6, 3.0];
const EMBER: Rgb = [3.2, 1.2, 0.5];
const SONG: Rgb = [3.6, 2.0, 0.5];
const KITES = 11;
const _v = new Vector3();

export interface HappeningSource {
  shards(): readonly StarShard[];
  active(id: string): boolean;
  /** Where the kite raid is landing, or null. */
  raidCenter(): Vector3 | null;
  /** Old Mossback's back, or null. */
  mossback(): Vector3 | null;
  player(): Vector3;
}

export class HappeningView {
  private shardPool: Mesh[] = [];
  private shardGeo: Mesh['geometry'];
  private kites: Mesh[] = [];
  private raidBeam: Mesh | null;
  private songBeam: Mesh | null;
  private raidAt = new Vector3();
  private raidOn = 0;
  private t = 0;
  private starT = 0;
  private songT = 0;
  private glintT = 0;

  constructor(private scene: Scene, private src: HappeningSource, private fx: Fx) {
    // a shard of windglass: a long crystal with a halo
    const b = new MeshBuilder();
    b.cone(0.2, 0.62, 6, { color: [0x9ae8ff, 0xffffff], kind: 4, emissive: 3.2 }, 0, 0, 0);
    b.push().rotateX(Math.PI).cone(0.2, 0.36, 6, { color: [0x6ad8f8, 0xd0fbff], kind: 4, emissive: 2.6 }, 0, 0, 0).pop();
    b.ring(0.42, 0.03, 5, 18, { color: 0x9ae8ff, kind: 4, emissive: 2.4 }, 0, 0.1, 0);
    this.shardGeo = b.build();

    // a raider's kite seen from below: a red diamond with a dark tail
    const kb = new MeshBuilder();
    const red = { color: [0x8a2a2a, 0xe8482a] as [number, number], emissive: 0.35, sss: 0.7 };
    kb.quad(new Vector3(0, 0, 1.5), new Vector3(1.1, 0, 0), new Vector3(0, 0, -1.1), new Vector3(-1.1, 0, 0), red, true);
    kb.beam(new Vector3(0, 0, 1.5), new Vector3(0, 0, -1.1), 0.06, { color: 0x3a2a34 });
    kb.beam(new Vector3(-1.1, 0, 0), new Vector3(1.1, 0, 0), 0.05, { color: 0x3a2a34 });
    kb.beam(new Vector3(0, 0, -1.1), new Vector3(0, -0.5, -3.2), 0.05, { color: 0x3a2a34 });
    for (let i = 0; i < 3; i++) kb.box(0.3, 0.02, 0.22, { color: [0xe8b83a, 0xfff0a0], emissive: 0.3 }, 0, -0.15 - i * 0.12, -1.7 - i * 0.5);
    const kiteGeo = kb.build();
    for (let i = 0; i < KITES; i++) {
      const m = new Mesh(kiteGeo, propMaterial());
      m.visible = false;
      m.frustumCulled = false;
      scene.add(m);
      this.kites.push(m);
    }
    this.raidBeam = softLights(scene, [], [{ top: new Vector3(0, 110, 0), height: 110, rTop: 5, rBot: 2.4, color: 0xff5a3a, power: 1.1 }]);
    this.songBeam = softLights(scene, [], [{ top: new Vector3(0, 90, 0), height: 90, rTop: 12, rBot: 6, color: 0xffc050, power: 1.8 }]);
    if (this.raidBeam) this.raidBeam.visible = false;
    if (this.songBeam) this.songBeam.visible = false;

    bus.on('starfallShard', (e) => {
      if (e.caught) {
        fx.burst(e.pos, 16, GLASS, 6, 0.09, 0.6, 0, P.star);
        fx.ring(e.pos, 0.3, 3.2, 0.5, GLASS, 0.4);
      } else {
        // it lands: a chime of light and a ring across the grass
        fx.ring(e.pos, 0.4, 5, 0.7, GLASS, 0.5);
        fx.burst(e.pos, 10, GLASS, 5, 0.08, 0.7, 6, P.streak);
        fx.pillar(e.pos, GLASS, 12, 16);
      }
    });
  }

  update(dt: number): void {
    this.t += dt;
    const fx = this.fx;
    const p = this.src.player();

    // ── starfall ──
    let n = 0;
    for (const s of this.src.shards()) {
      if (!s.active) continue;
      let m = this.shardPool[n];
      if (!m) {
        m = new Mesh(this.shardGeo, propMaterial());
        m.frustumCulled = false;
        this.scene.add(m);
        this.shardPool[n] = m;
      }
      n++;
      m.visible = true;
      m.position.copy(s.pos);
      m.rotation.y = this.t * 2.2 + n;
      if (!s.landed) {
        m.scale.setScalar(1.7);
        m.rotation.z = 0.5;
        // a tail of light all the way down
        fx.parts.glow.emit({ x: s.pos.x, y: s.pos.y + 0.4, z: s.pos.z, vx: 0, vy: 9, vz: 0, life: 0.5, size: 0.5, size1: 0.05, r: GLASS[0], g: GLASS[1], b: GLASS[2], a: 0.8 });
        fx.parts.glow.emit({ x: s.pos.x, y: s.pos.y, z: s.pos.z, vx: (Math.random() - 0.5) * 2, vy: 4, vz: (Math.random() - 0.5) * 2, life: 0.7, size: 0.1, size1: 0.02, r: 2.6, g: 2.8, b: 3, kind: P.star });
      } else {
        m.scale.setScalar(1 + Math.sin(this.t * 4 + n) * 0.08);
        m.rotation.z = 0;
        m.position.y += Math.sin(this.t * 2 + n) * 0.1;
      }
    }
    for (let i = n; i < this.shardPool.length; i++) this.shardPool[i].visible = false;
    // landed shards wink so you can find them in tall grass
    this.glintT -= dt;
    if (this.glintT <= 0) {
      this.glintT = 0.45;
      for (const s of this.src.shards()) {
        if (s.active && s.landed) fx.parts.glow.emit({ x: s.pos.x, y: s.pos.y + 0.3, z: s.pos.z, vx: 0, vy: 7, vz: 0, life: 0.9, size: 0.34, size1: 0.04, r: GLASS[0], g: GLASS[1], b: GLASS[2], a: 0.7 });
      }
    }
    // and the whole sky is full of them: shooting stars far off, all falling the same way
    if (this.src.active('starfall')) {
      this.starT += dt * 55;
      while (this.starT >= 1) {
        this.starT -= 1;
        // spread over the band of sky you actually look at, not straight overhead
        const a = Math.random() * 6.283;
        const r = 110 + Math.random() * 190;
        const up = r * (0.2 + Math.random() * 0.9);
        fx.parts.glow.emit({
          x: p.x + Math.cos(a) * r + 25, y: p.y + up + 20, z: p.z + Math.sin(a) * r - 12,
          vx: -44, vy: -30, vz: 20, life: 1.0 + Math.random() * 0.7, size: 0.2 + r * 0.0055, size1: 0.1,
          r: 1.5, g: 3.4, b: 4.2, a: 0.85, kind: P.streak, stretch: 0.3, inOut: 1, fogless: 1,
        });
      }
    }

    // ── kite raid ──
    const rc = this.src.raidCenter();
    if (rc) this.raidAt.copy(rc);
    this.raidOn += ((rc ? 1 : 0) - this.raidOn) * Math.min(1, dt * 1.5);
    const show = this.raidOn > 0.02;
    if (this.raidBeam) {
      this.raidBeam.visible = show;
      if (show) {
        this.raidBeam.position.copy(this.raidAt);
        this.raidBeam.scale.set(this.raidOn, 1, this.raidOn);
      }
    }
    for (let i = 0; i < KITES; i++) {
      const m = this.kites[i];
      m.visible = show;
      if (!show) continue;
      // they wheel in two rings, dipping as they pass
      const ring = i % 2;
      const a = this.t * (ring ? -0.34 : 0.42) + i * 1.9;
      const rad = (ring ? 24 : 15) + Math.sin(this.t * 0.7 + i) * 2;
      const up = (ring ? 26 : 17) + Math.sin(this.t * 1.1 + i * 2.3) * 2.5 + (1 - this.raidOn) * 60;
      m.position.set(this.raidAt.x + Math.cos(a) * rad, this.raidAt.y + up, this.raidAt.z + Math.sin(a) * rad);
      const dir = ring ? -1 : 1;
      m.rotation.set(-0.5, Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir), Math.sin(this.t * 1.3 + i) * 0.25, 'YXZ');
      m.scale.setScalar(2.3);
    }
    if (show && Math.random() < dt * 3) {
      // embers drift up the beacon
      const a = Math.random() * 6.283;
      fx.parts.glow.emit({ x: this.raidAt.x + Math.cos(a) * 2, y: this.raidAt.y + 1 + Math.random() * 10, z: this.raidAt.z + Math.sin(a) * 2, vx: 0, vy: 9, vz: 0, life: 2.2, size: 0.22, size1: 0.03, r: EMBER[0], g: EMBER[1], b: EMBER[2] });
    }

    // ── Mossback sings ──
    const singing = this.src.active('mossback_song');
    const mb = singing ? this.src.mossback() : null;
    if (this.songBeam) {
      this.songBeam.visible = !!mb;
      if (mb) this.songBeam.position.copy(mb);
    }
    if (mb) {
      this.songT -= dt;
      if (this.songT <= 0) {
        this.songT = 1.25;
        // each note is a ring of gold rolling out over the clouds
        fx.ring(_v.set(mb.x, mb.y + 6, mb.z), 8, 85, 3.4, SONG, 3.2);
        fx.ring(_v.set(mb.x, mb.y + 14, mb.z), 4, 40, 2.6, [3.4, 2.6, 1.2], 1.6);
      }
      if (Math.random() < dt * 9) {
        const a = Math.random() * 6.283;
        const r = 6 + Math.random() * 24;
        fx.parts.glow.emit({ x: mb.x + Math.cos(a) * r, y: mb.y + 2 + Math.random() * 6, z: mb.z + Math.sin(a) * r, vx: 0, vy: 5 + Math.random() * 4, vz: 0, life: 2.6, size: 0.3, size1: 0.05, r: SONG[0], g: SONG[1], b: SONG[2], kind: P.star, inOut: 1 });
      }
    }
  }
}

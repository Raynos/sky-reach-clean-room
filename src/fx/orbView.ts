/**
 * Loot you can see: every drop is a little glowing orb that pops out of the
 * fallen foe, rests, then flies to you. The director owns the motion; this
 * only draws it.
 */
import { Mesh, type Scene } from 'three';
import { bus } from '../core/events';
import type { LootOrb } from '../game/director';
import { propMaterial } from '../render/materials';
import { MeshBuilder } from '../util/meshBuilder';
import type { Fx } from './fx';

type Rgb = [number, number, number];
const TINT: Record<string, { hex: number; rgb: Rgb }> = {
  marks: { hex: 0xffd070, rgb: [3, 2.2, 0.8] },
  common: { hex: 0xfff4e0, rgb: [2.6, 2.4, 2.0] },
  uncommon: { hex: 0x8ae86a, rgb: [1.0, 2.8, 0.8] },
  rare: { hex: 0x6ac8ff, rgb: [0.8, 2.0, 3.2] },
  epic: { hex: 0xd08aff, rgb: [2.4, 1.0, 3.2] },
  legendary: { hex: 0xffa040, rgb: [3.4, 1.6, 0.4] },
};

export class OrbView {
  private pool: Mesh[] = [];
  private geo = new Map<string, Mesh['geometry']>();
  private t = 0;

  constructor(private scene: Scene, private orbs: () => readonly LootOrb[], private fx: Fx) {
    for (const key in TINT) {
      const b = new MeshBuilder();
      const c = TINT[key].hex;
      b.sphere(0.17, 10, 8, { color: [c, 0xffffff], kind: 4, emissive: 3.2 });
      b.ring(0.3, 0.03, 5, 16, { color: c, kind: 4, emissive: 2.4 });
      this.geo.set(key, b.build());
    }
    bus.on('lootOrbSpawned', (e) => {
      const tint = TINT[e.orb.rarity ?? 'marks'];
      if (e.orb.rarity && e.orb.rarity !== 'common') this.fx.pillar(e.orb.pos, tint.rgb, e.orb.rarity === 'uncommon' ? 3 : 6, 18);
    });
    bus.on('lootOrbCollected', (e) => {
      const tint = TINT[e.orb.rarity ?? 'marks'];
      this.fx.burst(e.orb.pos, 8, tint.rgb, 3.5, 0.07, 0.4);
    });
  }

  update(dt: number): void {
    this.t += dt;
    const orbs = this.orbs();
    let n = 0;
    for (const o of orbs) {
      let m = this.pool[n];
      if (!m) {
        m = new Mesh(this.geo.get('marks')!, propMaterial());
        m.frustumCulled = false;
        this.scene.add(m);
        this.pool[n] = m;
      }
      n++;
      const key = o.rarity ?? 'marks';
      m.geometry = this.geo.get(key)!;
      m.visible = true;
      const bob = o.state === 'rest' ? Math.sin(this.t * 3 + o.id) * 0.08 : 0;
      m.position.set(o.pos.x, o.pos.y + bob, o.pos.z);
      m.rotation.y = this.t * 2.4 + o.id;
      m.rotation.x = Math.sin(this.t * 1.3 + o.id) * 0.5;
      const s = o.state === 'pop' ? 0.6 + Math.min(1, o.age * 4) * 0.5 : o.state === 'fly' ? 0.8 : 1 + (o.rarity && o.rarity !== 'common' ? 0.3 : 0);
      m.scale.setScalar(s);
      // a sparkle now and then so it reads against bright grass
      if (((o.id * 7 + Math.floor(this.t * 8)) & 15) === 0) this.fx.burst(m.position, 1, TINT[key].rgb, 0.8, 0.05, 0.5, -1);
    }
    for (let i = n; i < this.pool.length; i++) this.pool[i].visible = false;
  }
}

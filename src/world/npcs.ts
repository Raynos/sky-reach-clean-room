/**
 * The people of the Reach: one Humanoid per NPC, standing where the world
 * puts them, turning to look at you when you come close.
 */
import { Object3D, Vector3, type Scene } from 'three';
import { Humanoid, type HumanLook } from '../entities/humanoid';
import { NPCS } from '../game/data/npcs';
import { LAYER_SHADOW } from '../render/engine';
import { damp } from '../util/noise';
import type { Interactable, Sites } from './sites';

export const NPC_LOOKS: Record<string, HumanLook> = {
  oda: { height: 1.08, bulk: 1.18, skin: 0xd9a47c, hair: 0xd8d0c8, hairStyle: 'short', top: 0x3f6f9a, trim: 0xf0c060, pants: 0x4a4660, boots: 0x5a4034, coat: 0x3a6490, pauldron: 0xd0a860, cape: 0x2f5a84, gloves: 0x6a4a38 },
  maren: { height: 0.88, skin: 0xf0c8a6, hair: 0xe8e4e0, hairStyle: 'bun', top: 0xb8647a, trim: 0xf2d27a, pants: 0x7a5a78, boots: 0x6a4a3a, cape: 0xd88a5a, scarf: 0x6fb6b0 },
  tam: { height: 1.06, bulk: 0.92, skin: 0xf4c8a0, hair: 0xe0683a, hairStyle: 'tuft', top: 0xe8d8b0, trim: 0x9a6a40, pants: 0x6a7a8a, boots: 0x6a4630, apron: 0x9a6a44, goggles: true, gloves: 0x8a5a3a },
  ilse: { height: 1.0, bulk: 0.94, skin: 0xe8b890, hair: 0x4a3248, hairStyle: 'bun', top: 0x5a4a8a, trim: 0xf0d890, pants: 0x3a3a5a, boots: 0x4a3440, coat: 0x6a4a94, scarf: 0xf0d890 },
  corwin: { height: 1.06, bulk: 1.3, skin: 0xd89a74, hair: 0xf0ece4, hairStyle: 'short', top: 0x2f5f7a, trim: 0xf0c060, pants: 0x5a4a40, boots: 0x4a3428, beard: 0xf4f0ea, hat: 'tricorn', hatColor: 0x2f4f6a, belly: 0.5, coat: 0x2f5f7a },
  wick: { height: 1.02, bulk: 0.88, skin: 0xf0d0b0, hair: 0x7a6a5a, hairStyle: 'short', top: 0x7a6a4a, trim: 0xe8d8a0, pants: 0x4a4a44, boots: 0x4a3830, coat: 0x6a5a44, goggles: true },
  ora: { height: 0.94, bulk: 1.2, skin: 0xf4c4a4, hair: 0xa85a3a, hairStyle: 'bun', top: 0xe89a4a, trim: 0xfff0c0, pants: 0x8a5a4a, boots: 0x6a4a3a, apron: 0xfff0d8, belly: 0.4 },
  pim: { height: 0.7, skin: 0xf6ccaa, hair: 0xe0a04a, hairStyle: 'tuft', top: 0x4a7a9a, trim: 0xf0c060, pants: 0x6a5a4a, boots: 0x5a4030, coat: 0x4a7a9a, hat: 'cap', hatColor: 0x3a5a7a },
  dell: { height: 1.0, bulk: 1.25, skin: 0xc8875c, hair: 0x6a4a34, hairStyle: 'short', top: 0xd8c8a0, trim: 0x8a5a3a, pants: 0x6a7a4a, boots: 0x5a4030, hat: 'straw', hatColor: 0xe8c870, belly: 0.4, bandolier: 0x8a5a3a },
  nan: { height: 0.92, skin: 0xc89a7a, hair: 0xd8d0c0, hairStyle: 'bun', top: 0xc8a03a, trim: 0x6a5a3a, pants: 0x5a5a4a, boots: 0x4a4038, coat: 0xd0a83a, hat: 'hood', hatColor: 0xd0a83a },
  suli: { height: 1.14, bulk: 0.9, skin: 0xe8c4a8, hair: 0xf4f0ec, hairStyle: 'long', top: 0xfaf4ea, trim: 0x8ae8f0, pants: 0xe8e0d4, boots: 0xd8c8b0, coat: 0xfaf4ea, cape: 0xf4ece0 },
  hesk: { height: 1.04, skin: 0xd8a070, hair: 0xd8a070, hairStyle: 'bald', top: 0xe89a3a, trim: 0x9a9498, pants: 0x9a8a84, boots: 0x7a6a5a, coat: 0xe89a3a, scarf: 0xb0a8a8 },
  fenn: { height: 0.9, bulk: 0.95, skin: 0xe8c0a0, hair: 0xf4f0ec, hairStyle: 'short', top: 0x6a7a5a, trim: 0xf0c060, pants: 0x5a4a40, boots: 0x4a3830, beard: 0xf4f0ec, hat: 'cap', hatColor: 0x8a6a4a },
  brisa: { height: 1.0, bulk: 0.9, skin: 0xd8a078, hair: 0x3a2a34, hairStyle: 'tail', top: 0x7a5a4a, trim: 0xf0c060, pants: 0x4a5a6a, boots: 0x5a4030, scarf: 0xe04a3a, goggles: true, hat: 'aviator', hatColor: 0x8a5a3a, gloves: 0x6a4630 },
  jory: { height: 1.06, bulk: 0.94, skin: 0xe8c0a0, hair: 0x4a3a4a, hairStyle: 'long', top: 0x8a4a7a, trim: 0xf0d080, pants: 0x4a3a4a, boots: 0x3a2a34, coat: 0x7a3f70, hat: 'tricorn', hatColor: 0x6a3460 },
  bartleby: { height: 0.96, bulk: 1.3, skin: 0xf4c4a4, hair: 0x8a5a3a, hairStyle: 'short', top: 0xe8d8b0, trim: 0xd04a3a, pants: 0x6a4a3a, boots: 0x5a4030, hat: 'aviator', hatColor: 0x9a6240, goggles: true, belly: 0.6, apron: 0xd04a3a },
};

interface Actor {
  id: string;
  man: Humanoid;
  node: Object3D;
  it: Interactable;
  yaw: number;
  home: number;
  seen: boolean;
  wave: number;
}

const _p = new Vector3();

export class NpcActors {
  readonly actors = new Map<string, Actor>();

  constructor(
    private scene: Scene,
    private sites: Sites,
  ) {}

  /**
   * Stand an NPC at `pos` (world, or local to `anchor`) facing `yaw`.
   * Registers the interactable the director talks through.
   */
  add(id: string, pos: Vector3, yaw: number, anchor?: Object3D): Actor {
    const def = NPCS[id];
    const man = new Humanoid({ ...(NPC_LOOKS[id] ?? NPC_LOOKS.maren), id });
    const node = new Object3D();
    node.position.copy(pos);
    node.rotation.y = yaw;
    node.add(man.root);
    man.rig.mesh.layers.enable(LAYER_SHADOW);
    (anchor ?? this.scene).add(node);
    man.anim.wind = 0.25;
    const it = this.sites.addInteractable({ id, kind: 'npc', pos, name: def?.name ?? id, verb: 'Talk', radius: 3.0, markerY: 2.25 * (man.scale || 1), anchor: anchor ?? null });
    const a: Actor = { id, man, node, it, yaw, home: yaw, seen: false, wave: 0 };
    this.actors.set(id, a);
    return a;
  }

  get(id: string): Actor | undefined {
    return this.actors.get(id);
  }

  update(dt: number, player: Vector3, cam: Vector3, talkingTo: string | null): void {
    for (const a of this.actors.values()) {
      a.node.getWorldPosition(_p);
      const camD = _p.distanceTo(cam);
      const visible = camD < 90 && a.it.enabled;
      a.node.visible = visible;
      if (!visible) continue;
      const dx = player.x - _p.x;
      const dz = player.z - _p.z;
      const d = Math.hypot(dx, dz);
      const near = d < 7 && Math.abs(player.y - _p.y) < 4;
      // turn toward the player when close, back home otherwise
      let want = a.home;
      if (near) {
        want = Math.atan2(dx, dz) - (a.node.parent && a.node.parent !== this.scene ? a.node.parent.rotation.y : 0);
      }
      let diff = want - a.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      a.yaw += diff * Math.min(1, dt * 4);
      a.node.rotation.y = a.yaw;
      const anim = a.man.anim;
      anim.talking = talkingTo === a.id;
      anim.lookYaw = damp(anim.lookYaw, near ? Math.max(-0.7, Math.min(0.7, diff)) : 0, 6, dt);
      // a wave the first time you come by
      if (near && !a.seen) {
        a.seen = true;
        a.wave = 1.1;
      }
      if (!near && d > 16) a.seen = false;
      if (a.wave > 0) {
        a.wave -= dt;
        anim.action = 'wave';
        anim.actionT = 1 - Math.max(0, a.wave) / 1.1;
        if (a.wave <= 0) anim.action = '';
      }
      a.man.setDetail(camD < 11);
      if (camD < 60) a.man.update(dt);
    }
  }
}

import { Object3D, PerspectiveCamera, Scene, Vector3 } from 'three';
import { expect, it } from 'vitest';
import type { Input } from '../../src/core/input';
import { Physics } from '../../src/core/physics';
import { palm } from '../../src/entities/people/reach';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { LAYER_SHADOW } from '../../src/render/engine';
import { NpcActors } from '../../src/world/npcs';
import { Sites } from '../../src/world/sites';
import { seeded } from '../combat/helpers';

const dt = 1/60;
const v = (x=0,y=0,z=0) => new Vector3(x,y,z);

it('keeps Maren’s palm on the staff and the bells clear of her eyes as she turns on deck', () => {
  const scene = new Scene(), deck = new Object3D();
  scene.add(deck);
  const people = new NpcActors(scene,new Sites());
  const actor = people.add('maren',v(),.6,deck);
  const {man,staff} = actor;
  const hand = man.rig.bone('handR');
  const s = man.scale;
  const at = v();
  for (let i=0;i<180;i++) {
    deck.rotation.y = .032*i;
    deck.position.set(i*.04,218+Math.sin(i*.073),-187);
    const lens = deck.localToWorld(v(.408*s,1.578*s,1.191*s));
    const wearer = deck.localToWorld(v(0,0,i<100 ? .34 : 2.1));
    people.update(dt,wearer,lens,'maren','Sit, sit. West road, then.');
    const grip = hand.localToWorld(palm.clone());
    expect(staff!.localToWorld(v(0,1.029)).distanceTo(grip)).toBeLessThan(.001);
    if (i<36) continue;
    // Test the chain on the edge nearest the face against each sightline.
    for(const eye of ['irisL','irisR']) {
      const ray = man.rig.bone(eye).getWorldPosition(at).sub(lens).normalize();
      const chain = staff!.localToWorld(v(.217,1.58)).sub(lens);
      expect(chain.addScaledVector(ray,-chain.dot(ray)).length()).toBeGreaterThan(.075);
    }
  }
  man.rig.dispose();
  staff!.geometry.dispose();
});

it('preserves shadows and restores the slung weapon and first-person view when a conversation ends', async () => {
  const physics = await Physics.create(-100);
  physics.addBox(0,-.2,0,10,.2,10);
  const rpg = createRpg({ storage:memoryStorage(), rng:seeded(3), now:()=>0, autoload:false });
  const input = {move:{x:0,y:0},look:{x:0,y:0},scheme:'keyboard',held(){return false;},pressed(){return false;}};
  const rig = {
    yaw:0,pitch:-.12,fp:0,ads:0,adsTarget:0,cine:0,cineLook:v(.12,1.22,.37),
    position:v(0,3,-5),camera:new PerspectiveCamera(56,1,.04,500),
    shake(){},dip(){},look(){},recoil(){},
  };
  const player = new Player(physics,input as unknown as Input,rig as unknown as CameraRig,rpg);
  const step = () => { physics.step(dt); player.update(dt); };
  try {
    rpg.dev.setLevel(12);
    for (const id of ['glaive_crown','xbow_bellows']) {
      rpg.dev.give(id);
      rpg.equip(id);
    }
    player.refreshGear();
    player.teleport(v(0,.05,0),0);
    for(let i=0;i<30;i++) step();
    const gear = player.hero.back.children[0];
    const body = player.hero.rig.mesh;
    expect(gear.visible).toBe(true);
    for (const aim of [false,true]) {
      if (aim) player.swapWeapon();
      rig.fp = aim ? 1 : 0;
      rpg.dialog.open('maren');
      player.frozen = true;
      rig.cine = .92;
      step();
      expect(body.layers.mask).toBe(1 << LAYER_SHADOW);
      expect(gear.visible).toBe(false);
      expect(player.viewmodel.visible).toBe(false);
      rpg.dialog.close();
      player.frozen = false;
      rig.cine = 0;
      step();
      expect(body.layers.isEnabled(0)).toBe(!aim);
      expect(gear.visible).toBe(!aim);
      expect(player.viewmodel.visible).toBe(aim);
    }
  } finally {
    player.dispose();
    rpg.dispose();
    physics.dispose();
  }
});

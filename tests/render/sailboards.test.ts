import { Group, Mesh, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { BOARD_STYLES, makeBoard, turnBoard } from '../../src/entities/board';
import { DECK_TOP, RIDING_STANCE } from '../../src/entities/board/stance';
import { HERO_LOOK, Humanoid } from '../../src/entities/humanoid';
import { NPC_LOOKS } from '../../src/world/npcs';
import { BOARD_FITTINGS, BOARD_PATCHES } from '../../src/game/data/journey';

it('keeps ankle targets and soles on the same two pads through a full bank and pitch change',()=>{
  const q=new Vector3(),off=new Vector3();
  for(const look of [HERO_LOOK,NPC_LOOKS.oda,NPC_LOOKS.brisa]){
    const rider=new Humanoid(look);
    const root=new Group(),board=new Group();
    root.add(rider.root,board);
    root.position.set(380,202,106);
    root.rotation.y=-1.68;
    rider.anim.mode='board';
    for(let i=0;i<30;i++)rider.update(1/30);
    for(const k of [-1,-.38,0,.35,1]){
      rider.anim.lean=k;rider.anim.pitch=k;rider.anim.wind=1.5;
      rider.root.rotation.set(.5*k,0,.44*k,'YXZ');
      board.quaternion.copy(rider.root.quaternion);
      board.position.set(0,-DECK_TOP,0).applyQuaternion(board.quaternion);
      rider.update(1/30);
      for(const pad of RIDING_STANCE){
        const foot=rider.rig.bone(pad.ankle);
        board.worldToLocal(foot.localToWorld(q.set(0,0,0)));
        expect(q.x).toBeCloseTo(pad.x,4);
        expect(q.z).toBeCloseTo(pad.z,4);
        for(const end of [-.056,.142]){
          board.worldToLocal(foot.localToWorld(off.set(0,-.09,end)));
          expect(Math.abs(off.y-DECK_TOP)).toBeLessThan(.002);
        }
      }
    }
    rider.rig.dispose();
  }
});

it('shares board parts, preserves the chosen cloth and moves each rotor independently',()=>{
  const hulls=new Set();
  for(const style of Object.values(BOARD_STYLES)){
    const plain=makeBoard(style);
    hulls.add((plain.children[0] as Mesh).geometry);
    for(const patch of BOARD_PATCHES)for(const fit of BOARD_FITTINGS){
      const a=makeBoard(style,patch.id,fit),b=makeBoard(style,patch.id);
      expect(a.children.length).toBe(4);
      const parts=a.children as Mesh[];
      for(const item of parts){
        expect(item.geometry.attributes.position.array.every(Number.isFinite)).toBe(true);
        if(!item.name.startsWith('Fitting'))expect((b.getObjectByName(item.name) as Mesh).geometry).toBe(item.geometry);
      }
      expect(a.getObjectByName('Cloth • '+patch.id)).toBeDefined();
      const wheel=a.getObjectByName('Windglass')!;
      turnBoard(a,.1,.97,true);
      expect(wheel.rotation.z).toBeGreaterThan(0);
      expect(b.getObjectByName('Windglass')!.rotation.z).toBe(0);
    }
  }
  expect(hulls.size).toBe(4);
});

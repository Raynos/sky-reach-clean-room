import { Group, Matrix4, Scene, Vector3 } from 'three';
import { expect, it, vi } from 'vitest';
import { GraskAnchor } from '../../src/entities/graskAnchor';
import { HERO_LOOK, Humanoid } from '../../src/entities/humanoid';
import type { Fx } from '../../src/fx/fx';

it('pins the iron to the moving louver, pulls the chain tight and reels it into the glove',()=>{
  const scene=new Scene(),deck=new Group(),ring=new Group(),root=new Group();
  ring.name='Hold • hauling ring';
  ring.position.set(4.5,-10.776,-47.617);
  deck.add(ring);
  scene.add(root,deck);
  const man=new Humanoid(HERO_LOOK);
  root.add(man.root);
  root.scale.setScalar(1.32);
  const hit=vi.fn();
  const chain=new GraskAnchor(root,man,scene,{ring:hit,burst:vi.fn()} as unknown as Fx);
  man.gripR.add(chain.hand);
  const e={pos:root.position,yaw:0,alive:true,attackId:'gull_louvers',stateTime:0,stateDur:6,fx:{anchorCaught:1,reach:6}};
  const tip=new Vector3(),pin=new Vector3(),m=new Matrix4();
  for(let i=0;i<=180;i++){
    deck.rotation.y=i*.023;
    deck.position.set(i*.44,450+.33*Math.sin(i*.03),-i*.181);
    ring.rotation.x=-.34+.28*Math.sin(i*.3);
    deck.localToWorld(root.position.set(-1.5,-11,-47.6));
    root.rotation.y=deck.rotation.y+Math.PI/2;
    man.update(1/30);
    e.stateTime=i/30;
    chain.update(e,1/30);
    expect(chain.chain.visible).toBe(true);
    expect(chain.hand.visible).toBe(false);
    expect(chain.chain.count).toBeGreaterThan(0);
    chain.chain.getMatrixAt(chain.chain.count-1,m);
    expect(m.elements.every(Number.isFinite)).toBe(true);
    if(i<169){
      chain.thrown.localToWorld(tip.set(0,.931,0));
      ring.localToWorld(pin.set(0,.548,0));
      expect(tip.distanceTo(pin)).toBeLessThan(.0001);
    }
  }
  expect(hit).toHaveBeenCalledTimes(1);
  chain.hand.getWorldPosition(pin);
  chain.thrown.getWorldPosition(tip);
  expect(tip.distanceTo(pin)).toBeLessThan(.0001);
  e.fx.anchorCaught=e.fx.reach=0;
  chain.update(e,1/30);
  expect(chain.chain.visible||chain.thrown.visible).toBe(false);
  expect(chain.hand.visible).toBe(true);
  chain.dispose();
  man.rig.dispose();
});

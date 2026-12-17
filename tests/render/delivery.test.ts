import { describe, expect, it } from 'vitest';
import { Humanoid } from '../../src/entities/humanoid';
import { Delivery } from '../../src/entities/people/delivery';
import { LIP } from '../../src/entities/people/shape';
import { NPC_LOOKS } from '../../src/world/npcs';

const reading = (line: string, hz = 60, id = 'oda') => {
  const d = new Delivery();
  const samples = [];
  for (let i = 0; i < hz * 3; i++) {
    d.advance(line, true, id, 1 / hz);
    samples.push({ mouth: d.open, width: d.spread, nod: d.nod, hand: d.gesture, attention: d.attention });
  }
  return samples;
};

describe('dialogue at conversation distance', () => {
  it.each([24, 30, 60, 90])('reads the words then waits quietly for input at %s Hz', hz => {
    const d = reading('Out to sea?', hz);
    expect(Math.min(...d.map(s => s.width))).toBeLessThan(-.44);
    expect(Math.max(...d.map(s => s.width))).toBeGreaterThan(.4);
    expect(Math.min(...d.map(s => s.nod))).toBeLessThan(-.38);
    expect(Math.max(...d.map(s => s.mouth))).toBeGreaterThan(.3);
    expect(d.at(-1)?.mouth).toBeLessThan(.001);
    expect(d.at(-1)?.hand).toBeLessThan(.001);
    expect(d.at(-1)?.attention).toBeGreaterThan(.99);
    expect(reading('', hz).every(s => s.mouth === 0)).toBe(true);
  });

  it('drops the rest of a phrase on advance, closes on silence, and can read the line again', () => {
    const d = new Delivery();
    const step = (text: string, count: number, held = true) => {
      let opened = 0;
      for (let i = 0; i < count; i++) {
        d.advance(text, held, 'brisa', 1 / 60);
        opened = Math.max(d.open, opened);
      }
      return opened;
    };
    const line = 'Through the Orchard, across to the dock, then bring it home!';
    expect(step(line, 32)).toBeGreaterThan(.4);
    expect(d.indicate).toBeGreaterThan(.5);
    step('...', 120);
    expect(d.open).toBeLessThan(.001);
    expect(d.indicate).toBeLessThan(.001);
    step('', 120, false);
    expect(d.attention).toBe(0);
    expect(step(line, 32)).toBeGreaterThan(.4);
  });

  it('keeps the two lips separate even at the centre of the curved upper lip', () => {
    const actor = new Humanoid({ ...NPC_LOOKS.oda, id: 'oda' }, 0);
    actor.setDetail(true);
    const geom = actor.rig.mesh.geometry;
    const p = geom.getAttribute('position'), weight = geom.getAttribute('skinWeight');
    const mat = geom.getAttribute('aMat');
    let fixed = 0, moving = 0;
    for (let i = 0; i < p.count; i++) {
      if (Math.round(mat.getX(i) * 255) !== LIP || Math.abs(p.getX(i)) > .003) continue;
      if (weight.getY(i) > .99) moving++;
      else if (weight.getX(i) > .99) fixed++;
    }
    expect(fixed).toBeGreaterThan(4);
    expect(moving).toBe(fixed);
    actor.anim.talking = true;
    actor.anim.line = 'Hold this.';
    const jaw = actor.rig.bone('jaw');
    let open = 0;
    for (let f = 0; f < 55; f++) {
      actor.update(1 / 60);
      open = Math.max(open, actor.rig.rest('jaw').y - jaw.position.y);
    }
    expect(open).toBeGreaterThan(.002);
    expect(open).toBeLessThan(.011);
  });
});

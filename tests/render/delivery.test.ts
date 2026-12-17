import { describe, expect, it } from 'vitest';
import { HERO_LOOK, Humanoid } from '../../src/entities/humanoid';
import { Delivery } from '../../src/entities/people/delivery';
import { LIP, MANTLE, QUILT, SCARF } from '../../src/entities/people/shape';
import { MeshBuilder } from '../../src/util/meshBuilder';
import { cloth, patch, v } from '../../src/entities/people/shape';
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

describe('the cloth on the road', () => {
  it('keeps the feathers on the brooch when the badge is offset, rotated and mirrored', () => {
    const b = new MeshBuilder();
    b.push().translate(.20, 1.41, .10).rotateY(.21).scale(-1, 1, 1);
    patch(b, 6, 3, cloth(0xffdf90), (_i, _j, u, t) => ({ p: v(.040 * u, .015 * t, 0) }));
    b.pop();
    const g = b.build(), p = g.getAttribute('position'), n = g.getAttribute('normal');
    expect(p.getX(0)).toBeCloseTo(.20);
    expect(p.getX(6)).toBeCloseTo(.20 - .04 * Math.cos(.21));
    expect(p.getZ(6)).toBeCloseTo(.10 + .04 * Math.sin(.21));
    expect(p.getY(27)).toBeCloseTo(1.425);
    expect(n.getZ(0)).toBeCloseTo(Math.cos(.21));
  });

  it.each([
    { look: HERO_LOOK, finish: SCARF },
    { look: { ...NPC_LOOKS.oda, id: 'oda' }, finish: MANTLE },
    { look: { ...NPC_LOOKS.maren, id: 'maren' }, finish: QUILT },
  ])('keeps every edge of $look.id embroidery at both detail levels', ({ look, finish }) => {
    const actor = new Humanoid(look, 0);
    for (const close of [false, true]) {
      actor.setDetail(close);
      const mat = actor.rig.mesh.geometry.getAttribute('aMat');
      const corners = new Set<number>();
      let samples = 0, interior = 0, glowing = 0;
      for (let i = 0; i < mat.count; i++) {
        if (Math.round(mat.getX(i) * 255) !== finish) continue;
        const u = mat.getY(i), v = mat.getW(i);
        if (Number.isInteger(u) && Number.isInteger(v)) corners.add(u + v * 2);
        if (u > 0 && v > 0 && u < 1 && v < 1) interior++;
        glowing += mat.getZ(i);
        samples++;
      }
      expect(corners).toEqual(new Set([0, 1, 2, 3]));
      expect(samples).toBeGreaterThan(48);
      expect(interior).toBeGreaterThan(samples * .45);
      expect(glowing).toBe(0);
    }
  });
});

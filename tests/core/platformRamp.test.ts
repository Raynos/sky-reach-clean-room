import { describe, expect, it } from 'vitest';
import { BoxGeometry, Matrix4, Object3D, Vector3 } from 'three';
import { Physics } from '../../src/core/physics';

/** Triangles of a set of boxes, each placed by its matrix. */
function boxes(list: { size: [number, number, number]; m: Matrix4 }[]): { v: Float32Array; i: Uint32Array } {
  const v: number[] = [];
  const idx: number[] = [];
  for (const b of list) {
    const g = new BoxGeometry(...b.size).applyMatrix4(b.m);
    const base = v.length / 3;
    v.push(...(g.getAttribute('position').array as Float32Array));
    for (const k of g.getIndex()!.array) idx.push(base + k);
  }
  return { v: new Float32Array(v), i: new Uint32Array(idx) };
}

/** A slab whose top runs from (y 0 at z 5) up to (`rise` at z 5 + `run`): a ship's gangway. */
function rampM(rise: number, run: number, thick: number): Matrix4 {
  return new Matrix4()
    .makeTranslation(0, rise / 2, 5 + run / 2)
    .multiply(new Matrix4().makeRotationX(-Math.atan2(rise, run)))
    .multiply(new Matrix4().makeTranslation(0, -thick / 2, 0));
}

/**
 * Walk her forward for `frames` across a deck toward a gangway (as the Player does on foot: her
 * run, and the 3 m/s that holds her to the ground). Returns where her feet end up.
 */
async function walk(kind: 'island' | 'ship', rise: number, run: number, frames: number): Promise<Vector3> {
  const ph = await Physics.create(-100);
  const mesh = boxes([
    { size: [20, 1, 40], m: new Matrix4().makeTranslation(0, -0.5, 0) },
    { size: [2.2, 0.6, Math.hypot(rise, run)], m: rampM(rise, run, 0.6) },
  ]);
  if (kind === 'ship') ph.addPlatform('deck', new Object3D(), mesh.v, mesh.i);
  else ph.addTrimesh(mesh.v, mesh.i);
  ph.step(1 / 60);
  const feet = new Vector3(0, 0.02, 2);
  for (let f = 0; f < frames; f++) {
    ph.movePlayer(feet, new Vector3(0, -0.05, 0.105), { snap: true });
    ph.step(1 / 60);
  }
  return feet;
}

describe('walking a deck and its gangways', () => {
  it('crosses the flat deck of a ship as fast as she crosses ground', async () => {
    const ground = await walk('island', 5.5, 7.5, 20);
    const deck = await walk('ship', 5.5, 7.5, 20);
    expect(ground.z).toBeGreaterThan(3.9);
    expect(deck.z).toBeGreaterThan(ground.z - 0.25);
  });

  it('starts up a gangway from the deck and climbs it, on a ship as on ground', async () => {
    for (const [rise, run] of [
      [5.5, 7.5], // the stairs between her decks
      [5.5, 9.7], // the gangways down from the kite deck
    ]) {
      const ground = await walk('island', rise, run, 90);
      const deck = await walk('ship', rise, run, 90);
      expect(ground.y, `ground, rise ${rise} over ${run}`).toBeGreaterThan(1.5);
      expect(deck.y, `ship, rise ${rise} over ${run}`).toBeGreaterThan(ground.y - 0.4);
    }
  });
});

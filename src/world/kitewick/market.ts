import type { Group } from 'three';
import type { MeshBuilder } from '../../util/meshBuilder';
import { Kit } from '../kit';
import { detail } from '../artDistance';
import { pestleGrip, shearsGrip } from './tools';
import { PI, P, SIDES, V, brass, beam, redwood, hemp, stay, bell, bake, ease, type Pose, type RigPose } from './craft';

/** The belfry forms the stepped sleeve of the topmast. */
export function tower(parent: Group, k: Kit): RigPose {
  k.at(0, 0, -11.6);
  const b = k.b;
  k.solid(0, 4.18, 0, 1.58, 4.18, 1.58);
  k.solid(0, 8.42, 0, 2.42, 0.18, 2.42);
  k.solid(0, 11.17, 0, 1.36, 2.59, 1.36);
  b.cyl(1.36, 1.94, 8.3, 8, { color: [0xad6655, P.chalk], ao: [0.65, 1] });
  const lights = detail(b, 'throughMid');
  for (let i = 0; i < 8; i++) {
    b.push().rotateY(i * PI / 4);
    b.beam(V(0, 0, 1.95), V(0, 8.6, 1.33), 0.21, beam);
    b.beam(V(0, 5.88, 1.49), V(0, 8.35, 2.49), 0.18, redwood);
    b.push().rotateY(PI / 8);
    for (const step of [1.1, 4.6]) {
      b.push().translate(0, step, 1.834 - step * 0.068).rotateX(-0.069);
      b.boxOn(0.76, 1.95, 0.12, beam);
      b.boxOn(0.5, 1.7, 0.14, { color: [P.cedar, P.gleam], kind: 4, emissive: 0.68 }, 0, 0.11, 0.017);
      b.box(0.64, 0.1, 0.18, beam, 0, 1.24, 0.02);
      b.pop();
    }
    b.pop();
    b.boxOn(0.15, 1.08, 0.15, redwood, 0, 8.6, 2.54);
    b.beam(V(0, 9.61, 2.54), V(1.8, 9.61, 1.8), 0.09, brass);
    b.pop();
  }
  lights();
  for (const [y, r] of [[0.09, 2.1], [3.55, 1.81], [7.17, 1.61], [8.16, 2.68], [12.18, 2.12]]) {
    b.cyl(r, r + 0.05, 0.32, 8, beam, 0, y, 0);
    b.cyl(r + 0.09, r + 0.06, 0.09, 8, brass, 0, y + 0.31, 0);
  }
  for (const s of SIDES) for (const t of SIDES) {
    b.boxOn(0.27, 3.9, 0.27, beam, 1.21 * s, 8.53, 1.21 * t);
    b.beam(V(1.21 * s, 10.62, 1.21 * t), V(0.3 * s, 12.22, 1.21 * t), 0.15, redwood);
    b.beam(V(1.21 * s, 10.62, 1.21 * t), V(1.21 * s, 12.22, 0.3 * t), 0.15, redwood);
  }
  // Scalloped apron of red copper with a turned lip.
  b.lathe([[0.01, 12.4], [2.52, 12.4], [2.62, 12.54], [1.68, 12.97], [1.06, 13.64], [0.48, 15.1], [0.36, 15.44]],
    12, { color: [P.brick, P.red], ao: [0.7, 1] });
  const fluting = detail(b, 'throughMid');
  for (let j = 0; j < 12; j++) {
    b.push().rotateY(j * PI / 6);
    b.beam(V(0, 12.55, 2.6), V(0, 13.03, 1.68), 0.082, brass);
    b.beam(V(0, 13.03, 1.68), V(0, 13.7, 1.06), 0.082, brass);
    b.beam(V(0, 13.7, 1.06), V(0, 15.19, 0.46), 0.082, brass);
    b.pop();
  }
  b.ring(2.58, 0.095, 5, 12, brass, 0, 12.54, 0);
  fluting();
  b.cyl(0.25, 0.47, 2.16, 10, redwood, 0, 15, 0);
  b.ring(0.44, 0.078, 6, 12, brass, 0, 15.22, 0);
  const moving = new Kit();
  moving.b.pole(V(0, 0, 0), V(0, 13.2, 0), 0.19, 8, beam, 0.102);
  for (let j = 0; j < 5; j++) moving.b.cyl(0.19, 0.22, 0.19, 8, brass, 0, 1.12 + 2.32 * j, 0);
  moving.b.cyl(0.34, 0.45, 0.34, 8, brass, 0, 12.78, 0);
  moving.lantern(0, 13.56, 0, 3.12);
  moving.b.pole(V(-1.62, 12.44, 0), V(1.62, 12.44, 0), 0.082, 7, redwood);
  const mast = bake(parent, moving, 'Belfry • topmast');
  const bronze = new Kit();
  bell(bronze.b, 0, -2.06, 0, 2.55);
  const bourdon = bake(parent, bronze, 'Belfry • number three');
  bourdon.position.set(0, 12.1, -11.6);
  return (t, f, wind, drop = 0) => {
    const lift = ease(0, 0.48, f);
    mast.position.set(0, 4.69 + lift * (11.76 - drop), -11.6);
    bourdon.rotation.z = 0.56 * Math.sin(t * 3) * Math.sin(f * PI) + 0.05 * Math.sin(t * 1.9) * wind;
  };
}

function fan(b: MeshBuilder, color: number): void {
  const p = (u: number, r: number) => {
    const a = 0.28 + u * (PI - 0.56);
    return V(r * Math.cos(a), r * Math.sin(a), u * 12 % 2 > 0.5 ? -0.07 : 0);
  };
  for (let i = 0; i < 12; i++) {
    const u = i / 12, v = (i + 1) / 12;
    b.quad(p(u, 0.31), p(u, 0.77), p(v, 0.77), p(v, 0.31), { color: i % 2 ? color : P.chalk, sss: 0.65 }, true);
    b.beam(p(u, 0.018), p(u, 0.79), 0.023, brass);
  }
  b.beam(p(1, 0.02), p(1, 0.79), 0.023, brass);
  b.torus(0.081, 0.03, 4, 7, brass);
}

export function fanwright(k: Kit): void {
  k.at(13.7, 0, -6.97);
  const b = k.b;
  b.box(3.42, 0.16, 1.04, redwood, 0, 0.86, 0);
  for (const s of SIDES) {
    b.boxOn(0.18, 1.02, 0.9, beam, 1.42 * s, 0, 0);
    b.boxOn(0.105, 2.85, 0.12, redwood, 1.61 * s, 0, 0.45);
  }
  b.box(3.66, 0.114, 0.11, beam, 0, 2.83, 0.45);
  stay(b, V(-1.61, 2.8, 0.45), V(1.61, 2.8, 0.45), 0.21, 0.023);
  b.push().translate(0.31, 1.38, 0.26).rotateX(-1.4).scale(0.78);
  fan(b, P.plum);
  b.pop();
  for (let i = 0; i < 3; i++) {
    b.push().translate(1.12 * (i - 1), i === 1 ? 2.07 : 2.21, 0.44).scale(0.69);
    fan(b, [P.red, P.plum, P.amber][i]);
    b.pop();
  }
  for (let i = 0; i < 4; i++) {
    b.box(1.12, 0.077, 0.69, { color: [P.sail, P.cedar, P.plum, P.ivory][i] }, 0.74, 0.99 + 0.078 * i, 0);
  }
  k.solid(0, 0.49, 0, 1.68, 0.5, 0.5);
}

/** Fruit, medicine and sail-cloth share the awning's four pin sets. */
export function stalls(k: Kit): void {
  for (const s of SIDES) for (const d of SIDES) {
    const b = k.at(6.53 * s, 0, d * 6, d < 0 ? 0 : PI).b;
    for (const t of SIDES) {
      const inner = s * d === t;
      b.boxOn(0.15, 4.62, 0.15, redwood, t * 3.12, -0.03, -1.82);
      b.boxOn(0.2, 0.19, 0.2, brass, t * 3.12, 3.06, -1.82);
      b.boxOn(0.13, 3.51, 0.13, redwood, t * 3.12, 0, 1.95);
      b.beam(V(t * 3.12, 3.43, 1.95), V(t * 3.12, 4.56, -1.82), 0.1, redwood);
      const end = detail(b, 'near');
      k.lantern(t * 3.12, 2.95, 1.95, 1.48);
      b.pole(V(t * 3.12, 2.97, 1.95), V(t * 3.12, 3.49, 1.95), 0.052, 6, hemp);
      // The inside pair stand taller to let rain run off the folded roof.
      for (const rear of [false, true]) {
        const a = V(t * 3.12, rear ? 4.54 : 3.46, rear ? -1.82 : 1.95);
        const c = V(t * (inner ? 3.38 : 3.27), (rear ? 4.51 : 3.48) + (inner ? 0.52 : 0), rear ? -2.12 : 2.33);
        b.pole(a, c, 0.092, 5, brass);
        b.box(0.23, 0.23, 0.23, redwood, c.x, c.y - 0.06, c.z);
      }
      end();
    }
    b.box(6.68, 0.14, 0.15, beam, 0, 3.51, 1.95);
    b.box(6.68, 0.14, 0.15, beam, 0, 4.58, -1.82);
    b.box(4.2, 0.17, 1.07, redwood, 0, 0.85, -0.02);
    b.box(4.16, 0.7, 0.9, beam, 0, 0.44, -0.04);
    k.solid(0, 0.47, 0, 2.1, 0.47, 0.53);
    const color = s === 1 ? P.plum : d === 1 ? P.red : P.amber;
    const goods = detail(b, 'near');
    for (let j = 0; j < 12; j++) {
      b.box(0.333, 0.66, 0.09, { color: j % 4 ? color : P.sail, ao: [0.79, 1] }, (j - 5.5) * 0.346, 0.52, 0.43);
    }
    if (s > 0) {
      for (let j = 0; j < 8; j++) {
        const x = (j - 3.5) * 0.47;
        b.push().translate(x, 1.02, 0.04).rotateX(-0.29);
        b.cyl(0.18, 0.19, 0.54 + j % 3 * 0.18, 9, { color: [P.ivory, P.red, P.plum, P.amber][j % 4], ao: [0.62, 1] });
        b.cyl(0.199, 0.2, 0.094, 9, hemp, 0, 0.14, 0);
        b.pop();
      }
    } else if (d < 0) {
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * 1.31;
        b.box(1.19, 0.22, 0.89, redwood, x, 1.02, 0);
        for (let i = 0; i < 15; i++) b.blob(0.14, 0.18, 0.14, 0, { color: [P.red, P.amber, P.green][j], ao: [0.61, 1] },
          x + (i % 5 - 2) * 0.22, 1.15 + 0.12 * Math.sin(i * PI / 15), (Math.floor(i / 5) - 1) * 0.23);
      }
    } else {
      for (let j = 0; j < 10; j++) {
        const x = (j - 4.5) * 0.39;
        if (j === 3 || j === 2) continue;
        b.lathe([[0.12, 0], [0.14, 0.21], [0.072, 0.29], [0.065, 0.41]], 7, { color: [P.red, P.amber, P.plum][j % 3], ao: [0.65, 1], emissive: 0.23 }, x, 0.93, 0.14);
        b.cyl(0.08, 0.066, 0.091, 7, hemp, x, 1.33, 0.14);
      }
    }
    goods();
  }
}

/** Ilse draws her shears across the cloth before lifting them back to
 * the near corner. Ora leans her pestle against the inside of a mortar. */
export function hands(parent: Group, k: Kit, clock:(name:string,t:number)=>number=(_,t)=>t): Pose {
  const b = k.at(0, 0, 0).b;
  const x = -5.84, z = 5.65;
  b.lathe([[0.005, 0], [0.12, 0.004], [0.14, 0.05], [0.18, 0.11], [0.21, 0.22],
    [0.2, 0.25], [0.17, 0.25], [0.138, 0.13], [0.004, 0.08]], 13, { color: [P.brick, P.chalk], ao: [0.68, 1] }, x, 0.94, z);
  b.ring(0.205, 0.019, 5, 13, brass, x, 1.165, z);
  b.cyl(0.141, 0.137, 0.04, 10, { color: 0x869542 }, x, 1.068, z);
  const mortar = new Kit();
  mortar.b.lathe([[0.001, -0.286], [0.07, -0.27], [0.075, -0.24], [0.047, -0.17], [0.035, 0.056],
    [0.057, 0.087], [0.05, 0.12], [0.003, 0.135]], 8, redwood);
  mortar.b.ring(0.044, 0.009, 4, 8, brass, 0, 0.07, 0);
  const pestle = bake(parent, mortar, 'Ora • pestle', false);

  const scissors = new Kit();
  // The thumb and finger loops ride the same low carriage.
  for (const s of SIDES) {
    scissors.b.ring(0.064, 0.016, 5, 11, brass, 0, 0, s * 0.077);
    scissors.b.beam(V(0.045, 0, s * 0.078), V(0.166, 0, 0), 0.029, brass);
    scissors.b.tri(V(0.166, 0, 0), V(0.167, 0, -s * 0.06), V(0.44, 0, -s * 0.087), { color: P.ivory, kind: 7 }, true);
  }
  scissors.b.cyl(0.035, 0.036, 0.04, 8, redwood, 0.166, -0.02, 0);
  b.box(1.23, 0.038, 0.88, { color: P.sail }, 13.18, 0.964, -6.99);
  b.box(1.17, 0.016, 0.092, { color: P.red }, 13.18, 0.99, -7.36);
  const shears = bake(parent, scissors, 'Ilse • shears', false);
  return (t, f) => {
    pestleGrip(clock('ora',t), f, pestle.position);
    pestle.rotation.set((pestle.position.z - z) * 3.91, 0, (x - pestle.position.x) * 3.91);
    t=clock('ilse',t);
    shearsGrip(t, f, shears.position);
    shears.rotation.y = 0.166 * Math.sin(5.63 * t);
    shears.rotation.z = -0.087 * Math.abs(Math.sin(7.07 * t));
  };
}

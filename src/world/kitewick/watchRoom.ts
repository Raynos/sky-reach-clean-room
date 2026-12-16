import { KIND, type MeshBuilder, type Paint } from '../../util/meshBuilder';
import { Rng } from '../../util/rng';
import { detail } from '../artDistance';
import type { Kit } from '../kit';
import { P, PI, V, SIDES, beam, redwood, brass } from './craft';

const paper: Paint = { color: [0xcd9359, 0xffedbc], ao: [0.94, 1] };
const ink: Paint = { color: 0x533043 };
const binding: Paint = { color: [P.brick, P.red], finish: 20 };
const brassDark: Paint = { color: [0x713341, 0xcb6c35], kind: KIND.metal };
const maple: Paint = { color: [0x995837, 0xdea164], grain: true, ao: [0.72, 1] };

/** A relief chart of the western part of the road. Scale is 1:172.
 * The red thread runs over both branches of the Orchard crossing. */
export function westernChart(b: MeshBuilder): void {
  const rng = new Rng(5173);
  b.box(2.237, 1.532, 0.096, beam);
  b.box(2.107, 1.382, 0.038, { color: [0xd69458, 0xf3ca8d], finish: 16 }, 0, 0, 0.055);
  for (const s of SIDES) {
    b.box(2.284, 0.148, 0.15, redwood, 0, s * 0.73, 0);
    b.box(2.144, 0.022, 0.042, brass, 0, s * 0.65, 0.065);
    b.box(0.091, 1.332, 0.111, maple, s * 1.065, 0, 0.028);
    for (const t of SIDES) b.blob(0.044, 0.044, 0.026, 0, brass, s * 1.047, t * 0.729, 0.076);
  }
  // Fine brass parallels and a gilded compass rose.
  for (let i = -4; i <= 4; i++) {
    const m = 0.205 * i;
    b.box(0.006, 1.296, 0.004, brassDark, m, 0, 0.074);
    if (Math.abs(i) <= 2) b.box(2.045, 0.006, 0.004, brassDark, 0, m, 0.075);
  }
  b.push().translate(-0.803, 0.432, 0.091);
  b.torus(0.134, 0.008, 3, 17, brassDark);
  for (let i = 0; i < 8; i++) {
    b.push().rotateZ(i * PI / 4);
    const tip = V(0, i % 2 ? 0.121 : 0.203, 0.004);
    b.tri(V(0.032, 0.033, 0.003), tip, V(0, 0, 0.037), i === 0 ? binding : brassDark);
    b.tri(V(0, 0, 0.037), tip, V(-0.032, 0.033, 0.003), i === 0 ? binding : brass);
    b.pop();
  }
  b.pop();
  const point = (x: number, z: number, depth: number) => V((x + 85) / 172, (1 - z) / 172, depth);
  const islands = [
    [-227, 0, 21, 0x697735], [-188, 3, 7, 0x8e9034], [-187, 27, 7, 0x9d9b37],
    [-110, 20, 52, 0x567052], [-152, -74, 35, 0x657439],
    [22, -72, 47, 0x67793e], [30, 46, 56, 0x86624a],
  ];
  for (const [x, z, radius, color] of islands) {
    const p = point(x, z, 0.082), r = radius / 172;
    b.push().translate(p.x, p.y, p.z).rotateX(PI / 2);
    b.cyl(r * 0.91, r, 0.026, 13, { color: 0x80483c });
    b.cyl(r * 0.82, r * 0.89, 0.013, 13, { color }, 0, 0.025, 0);
    if (x > 0) b.cyl(r * 0.429, r * 0.442, 0.008, 10, { color: z < 0 ? 0x589ba0 : P.sail }, 0, 0.038, 0);
    const trees = radius < 10 ? 0 : 7;
    for (let j = 0; j < trees; j++) {
      const a = 2 * PI * j / trees;
      b.cone(r * 0.13, rng.range(0.033, 0.089), 5, { color: [color, 0xbba85e] },
        Math.cos(a) * r * 0.644, 0.038, Math.sin(a) * r * 0.644);
    }
    b.pop();
  }
  const route = [[0, 1], [1, 3], [0, 2], [2, 3], [3, 4], [3, 6], [3, 5]];
  const pins = islands.map(([x, z]) => point(x, z, 0.212));
  for (const [from, to] of route) {
    const a = pins[from], c = pins[to];
    b.beam(a, c, 0.014, to >= 5 ? brass : binding);
  }
  pins.forEach(({ x, y, z }, i) => {
    b.pole(V(x, y, 0.111), V(x, y, z), 0.01, 5, brassDark);
    b.blob(0.028, 0.028, 0.026, 0, i > 3 ? brass : binding, x, y, z);
  });
  for (let i = 0; i < 4; i++) {
    const y = -0.337 - i * 0.067;
    b.box(0.034, 0.034, 0.016, i % 2 ? binding : brass, -0.913, y, 0.083);
    b.box(0.102 + i * 0.022, 0.011, 0.016, ink, -0.828 + i * 0.011, y, 0.084);
  }
}

function ledger(b: MeshBuilder): void {
  b.box(0.588, 0.028, 0.384, binding, 0, 0.014, 0);
  const rng = new Rng(379);
  for (const s of SIDES) {
    b.push().translate(s * 0.142, 0.069, 0).rotateZ(s * 0.062);
    b.box(0.265, 0.091, 0.354, paper);
    for (let row = 0; row < 9; row++) {
      const z = row * 0.031 - 0.135;
      const w = rng.range(0.077, 0.144);
      b.box(w, 0.002, row ? 0.006 : 0.014, row ? ink : binding, w / 2 - 0.106, 0.046, z);
      if (row) b.box(rng.range(0.013, 0.036), 0.002, 0.006, ink, 0.09, 0.046, z);
    }
    b.box(0.004, 0.003, 0.289, binding, 0.057, 0.047, 0.008);
    b.pop();
  }
  b.box(0.023, 0.096, 0.332, paper, 0, 0.044, 0);
  b.box(0.024, 0.009, 0.152, binding, 0, 0.094, 0.144);
}

/** The chart rolls have a hollow core and a darker overlap under the tie. */
function scroll(b: MeshBuilder, length: number, r: number): void {
  b.lathe([[r * 0.57, 0], [r, 0], [r, length], [r * 0.77, length], [r * 0.73, length - 0.056],
    [r * 0.56, 0.06], [r * 0.57, 0]], 9, paper);
  b.cyl(r + 0.008, r + 0.008, 0.054, 8, binding, 0, length * 0.51, 0);
}

function writingSet(b: MeshBuilder): void {
  b.push().translate(-0.008, 0.003, 0.108).rotateY(-0.201);
  ledger(b);
  b.pop();
  for (let j = 0; j < 3; j++) {
    b.push().translate(-0.873, j < 2 ? 0.067 : 0.172, -0.191 + [0.171, 0.311, 0.225][j]);
    b.rotateY(-0.355).rotateZ(-PI / 2);
    scroll(b, 0.481, 0.066);
    b.pop();
  }
  b.push().translate(0.403, 0, 0.091);
  b.lathe([[0.058, 0], [0.091, 0.056], [0.041, 0.123], [0.046, 0.158], [0.03, 0.156]], 9, ink);
  b.cyl(0.048, 0.049, 0.021, 8, brass, 0, 0.125, 0);
  b.push().translate(0, 0.144, 0).rotateZ(-0.468).rotateX(-0.249);
  b.cyl(0.003, 0.01, 0.354, 5, maple);
  for (const s of SIDES) {
    const root = V(0, 0.067, 0), tip = V(0, 0.377, 0.025);
    const edge = V(s * 0.045, 0.261, 0.025);
    b.tri(root, edge, tip, { color: s < 0 ? P.ivory : P.sail }, true);
  }
  b.pop();
  b.pop();
  b.push().translate(0.925, 0.021, -0.046).rotateY(-0.17);
  b.box(0.591, 0.029, 0.379, paper);
  b.ring(0.136, 0.009, 3, 14, brassDark, -0.011, 0.022, 0);
  for (let i = 0; i < 6; i++) {
    b.push().rotateY(i * PI / 6);
    b.box(0.292, 0.003, 0.004, ink, 0, 0.016, 0);
    b.pop();
  }
  b.pop();
}

/** A low drawer chest, a ledger open at two columns of duties, and a
 * feather left in the inkwell while the Marshal attends to the gates. */
export function watchRoom(k: Kit): void {
  const b = k.b;
  const close = detail(b, 'near');
  b.push().translate(-0.33, 2.096, -1.907);
  westernChart(b);
  b.pop();
  b.push().translate(-0.339, 1.171, -1.437);
  b.box(2.997, 0.153, 0.812, maple, 0, -0.079, 0);
  b.box(2.881, 0.212, 0.742, beam, 0, -0.254, 0);
  for (const s of SIDES) {
    b.box(0.576, 0.638, 0.699, redwood, s * 1.119, -0.586, 0);
    for (let j = 0; j < 3; j++) {
      const y = -0.46 - j * 0.174;
      b.box(0.513, 0.142, 0.063, maple, s * 1.119, y, 0.35);
      b.box(0.191, 0.046, 0.058, brassDark, s * 1.119, y, 0.386);
      b.blob(0.034, 0.024, 0.034, 0, brass, s * 1.119, y, 0.422);
    }
  }
  for (let i = -1; i <= 1; i++) {
    b.box(0.894, 0.167, 0.053, redwood, i * 0.927, -0.254, 0.365);
    b.box(0.199, 0.038, 0.067, brass, i * 0.927, -0.254, 0.401);
  }
  writingSet(b);
  b.pop();
  close();
  k.solid(-0.339, 0.696, -1.437, 1.49, 0.471, 0.406);
}

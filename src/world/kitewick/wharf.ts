import { C, ROOFS } from '../kit';
import { dispatchBoard } from './dispatch';
import type { Zone } from '../zone';
import { PI, P, SIDES, V, brass, beam, redwood, hemp, stay } from './craft';

export const KITEWICK_RAMP_HALF_WIDTH = 2.64;

/** Slipway stays on stone. Walkable surface is a single continuous slope,
 * with the top course ending flush against the timber town at X=±25. */
function approach(z: Zone, side: number): void {
  const start = z.pt('kitewick', side * 39, 0, -0.32);
  const k = z.kit('kitewick').at(start.x, start.y, start.z, -side * PI / 2);
  const b = k.b, rise = 258 - start.y;
  const run = 14.08, w = KITEWICK_RAMP_HALF_WIDTH;
  const left = V(-w, 0, 0), right = V(w, 0, 0), endL = V(-w, rise, run), endR = V(w, rise, run);
  k.walk.quad(left, endL, endR, right, { color: P.oak });
  const length = Math.hypot(rise, run);
  const n = Math.ceil(length / 0.4);
  b.push().rotateX(-Math.atan2(rise, run));
  for (let j = 0; j < n; j++) b.box(w * 2, 0.16, length / n - 0.017,
    { color: j % 4 === 0 ? 0xe2a66a : P.cedar, ao: [0.63, 1] }, 0, -0.08, (j + 0.5) * length / n);
  for (const s of SIDES) {
    b.box(0.23, 0.4, length, beam, s * (w - 0.23), -0.31, length / 2);
    b.box(0.16, 0.02, length, { color: P.ivory }, s * (w - 0.48), 0.01, length / 2);
  }
  b.pop();
  for (const s of SIDES) {
    const x = s * (w - 0.12);
    for (let j = 1; j <= 4; j++) {
      const y = j * rise / 4, z = j * run / 4 - 0.23;
      b.boxOn(0.24, y + 3.22, 0.24, redwood, x, -2.1, z);
      b.boxOn(0.29, 0.14, 0.29, brass, x, y + 0.81, z);
      if (j === 4) k.lantern(x, y + 1.35, z, 1.88);
      if (j > 1) {
        stay(b, V(x, y + 0.89, z), V(x, y + 0.89 - rise / 4, z - run / 4), 0.24, 0.048);
        b.beam(V(x, y - 0.35, z), V(x, y - 3, z - run / 4), 0.19, beam);
      }
    }
  }
}

/** The four stone shoes below the running eyes of the flight deck.
 * A narrow slot between the two jaws is where the spring bolt was mounted. */
function cradle(z: Zone): void {
  for (const s of SIDES) for (const t of SIDES) {
    const x = s * 18.55, depth = t * 11.5;
    const g = z.pt('kitewick', x, depth);
    const k = z.kit('kitewick').at(g.x, g.y, g.z, Math.atan2(s, t));
    const b = k.b, h = 256.9 - g.y;
    b.cyl(1.43, 1.87, 0.56, 9, { color: C.stoneDark, kind: 2, ao: [0.46, 0.94] }, 0, -0.2, 0);
    b.cyl(0.91, 1.38, h - 1.15, 9, { color: C.stone, kind: 2, ao: [0.68, 1] }, 0, 0.36, 0);
    b.cyl(1.17, 1.05, 0.24, 9, beam, 0, h - 0.87, 0);
    k.solid(0, h / 2, 0, 1.05, h / 2, 1.05, 'stone');
    for (const side of SIDES) {
      b.box(0.45, 0.94, 1.22, beam, side * 0.8, h - 0.19, 0);
      b.box(0.52, 0.22, 1.29, brass, side * 0.8, h + 0.13, 0);
      b.pole(V(side * 1.37, 0.18, 0.85), V(side * 0.8, h - 0.42, 0), 0.11, 7, hemp);
    }
    b.pole(V(-1.21, h, 0), V(1.21, h, 0), 0.2, 10, brass);
  }
  const k = z.put('kitewick', 0, 0, 0);
  k.b.cyl(1.5, 1.81, 0.29, 16, beam);
  k.b.ring(1.32, 0.098, 7, 20, brass, 0, 0.33, 0);
  k.b.cyl(0.61, 0.79, 0.86, 8, redwood, 0, 0.29, 0);
  k.b.ring(0.72, 0.14, 7, 18, brass, 0, 1.21, 0);
  k.solid(0, 0.68, 0, 0.74, 0.68, 0.74);
}

export function oldWharf(z: Zone): void {
  const id = 'kitewick';
  const kw = z.isl(id).def;
  z.h.world.addClearing(id, kw.x, kw.z, 29);
  for (const s of SIDES) {
    z.h.world.addClearing(id, kw.x + s * 33, kw.z, 9);
    approach(z, s);
  }
  z.shrine(id, -9.5, 22.5, id, 60, 2.2, 'Kitewick Shrine');
  z.site('kitewick_return', z.pt(id, 39, 0), 0, -PI / 2);
  cradle(z);

  // Spyglass on its old hill above the Goatfell vent.
  const look = z.put(id, -6, -33, 0, 3.4);
  look.lookoutTower(7.2, 2.1);
  look.kite(0, 14.13, 0, 8.5, 16.2, 5, P.red, P.ivory, 1.43);
  look.kite(0, 14.13, 0, 4.1, 13.4, 8.3, P.amber, P.plum, 1.06);

  // The old Eastgate ferry berth stays put even on the long voyages.
  const dock = z.rim(id, 400, kw.z + 3, 0.9);
  z.h.world.addClearing(id, dock.x - 4, dock.z, 7);
  z.kit(id).at(dock.x - 1.5, dock.y + 0.25, dock.z, PI / 2).pier(19, 5);
  z.kit(id).at(dock.x + 17.5, dock.y + 0.25, dock.z - 6).pier(12, 4.2, false);
  z.put(id, 43.5, -5.5, z.face(43.5, -5.5, 46, 3), 4).cottage(z.rng, { w: 4.4, d: 3.8, floors: 1, roof: ROOFS[0], sign: C.sky, chimney: false });
  const cargo = z.put(id, 47, 8.5, 0.3, 2.4);
  cargo.crate(0.9).crate(0.7, 1, 0, 0.3, 0.4).crate(0.6, 0.15, 0.9, 0.1, 0.2).barrel(-1.1, 0, 0.5).barrel(-1.5, 0, -0.4, 0.85).sack(0.6, 0, -0.9);
  z.put(id, 41, 6.5, 2.4).lampPost(3.6);
  z.put(id, 48.5, -1.2, 0).signpost([
    ['FERRY', 24, 4.2, 0x96502f], ['KITEWICK', -48.5, 1.2, 0x923b35],
  ]);
  z.site('kitewick_dock', V(dock.x - 3, dock.y + 0.3, dock.z), 13, PI / 2, 10);
  z.site('kitewick_ferry', V(dock.x + 17.5, dock.y + 0.25, dock.z), 0);
  dispatchBoard(z, dock.x + 17.5, dock.y + 0.25, dock.z);
  z.npc('corwin', id, 45.2, 1.2, z.face(45.2, 1.2, 30, 2));
  const fl = z.kit(id).at(dock.x - 1.5, dock.y + 0.25, dock.z, PI / 2);
  for (let i = 0; i < 4; i++) {
    fl.banner(2.4, 2.6, 3 + i * 4.6, 0.5, 1.1, [C.red, C.mustard, C.teal, C.rose][i], 0xfff0d8, PI / 2);
    fl.b.cyl(0.03, 0.03, 1.5, 4, { color: C.timber }, 2.4, 1.2, 3 + i * 4.6);
  }
}

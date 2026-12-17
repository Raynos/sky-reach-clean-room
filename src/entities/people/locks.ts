import type { Vector3 } from 'three';
import type { MeshBuilder } from '../../util/meshBuilder';
import { Rng, hashStr } from '../../util/rng';
import type { HumanLook } from '../humanoid';
import type { Features } from './profile';
import {
  type Section,
  HAIR,
  TAU,
  cloth,
  curve,
  ellipse,
  leather,
  loft,
  metal,
  mix,
  patch,
  stud,
  sweep,
  tint,
  v,
} from './shape';

const { sin, cos, PI } = Math;
type Point = [number, number, number];
type Lock = (width: number, normal: Point, a: Point, b: Point, c: Point, d: Point, value?: number, glint?: boolean) => void;
const front: Point = [0, 0, 1],
  top: Point = [0, 1, 0];

/** All cut lengths and positions in mm, measured against the rest skull.
 * A flattened section follows each cubic and rolls at the ends. The fibres
 * share its actual frame to stay on the lock while the head turns. */
function brush(b: MeshBuilder, k: Features, base: number, close: boolean): Lock {
  const hair = { color: base, finish: HAIR };
  const rnd = new Rng(hashStr('lock.' + k.name));
  const w = k.broad;
  const pale = k.age > 0.69;
  const light = mix(base, pale ? 0xffedd4 : 0xffac65, pale ? 0.41 : 0.195);
  const dark = mix(base, 0x211429, pale ? 0.22 : 0.278);
  const point = ([x, y, z]: Point) => v(x * w * 0.001, y * 0.001, z * 0.001);
  return (width, normal, from, early, late, end, value = 1, glint = true) => {
    const loose = width < 7;
    if (!close && loose) return;
    const a = point(from),
      c = point(early),
      d = point(late),
      e = point(end);
    const steps = close ? (loose ? 8 : glint ? 11 : 8) : 4;
    const segs = close ? (loose ? 4 : glint ? 10 : 7) : 4;
    const thickness = width * 0.001 * (close ? 1 : 1.096);
    const twist = rnd.range(-0.46, 0.45),
      phase = rnd.range(0, TAU);
    const out = v(...normal).normalize();
    const sample = (t: number) => {
      const u = 1 - t;
      return a
        .clone()
        .multiplyScalar(u * u * u)
        .addScaledVector(c, 3 * u * u * t)
        .addScaledVector(d, 3 * u * t * t)
        .addScaledVector(e, t * t * t);
    };
    const path = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      const forward = sample(t + 0.002)
        .sub(sample(t - 0.002))
        .normalize();
      const widthAxis = forward.clone().cross(out);
      if (widthAxis.lengthSq() < 1e-7) widthAxis.crossVectors(forward, Math.abs(forward.y) > 0.9 ? v(0, 0, 1) : v(0, 1, 0));
      widthAxis.normalize();
      out.crossVectors(widthAxis, forward);
      widthAxis.applyAxisAngle(forward, twist * (t - 0.34));
      const axis = widthAxis.clone().cross(forward);
      const r = (0.06 + (0.68 + 0.37 * sin(t * 3.8)) * (1 - t ** 3.3)) * thickness;
      return { p: sample(t), widthAxis, axis, r, t };
    });
    const place = (i: number, a: number, offset = 0) => {
      const { p, widthAxis, axis, r, t } = path[i];
      const wave = 1 + 0.048 * cos(5 * a + phase + t);
      const q = p
        .clone()
        .addScaledVector(widthAxis, r * sin(a))
        .addScaledVector(axis, r * wave * cos(a) * 0.456 + offset);
      return k.name === 'fenn' || k.name === 'pim' ? underCap(q, k.broad) : q;
    };
    const dye =
      k.name === 'brisa' ? mix(tint(base, value), 0xb18ba5, Math.max(0, value - 0.861) * 0.48) : tint(base, value);
    patch(
      b,
      segs,
      steps,
      hair,
      (_, i, u, t) => {
        const a = u * TAU;
        const ridge = 0.5 + 0.5 * cos(a * 4 + t + phase);
        const body = 0.49 + 0.31 * cos(a) + 0.14 * ridge;
        return {
          p: place(i, a),
          color: tint(mix(dark, dye, body), 0.88 + 0.135 * sin(t * PI) + 0.068 * t),
          ao: 0.72 + 0.26 * sin(t * 2.45),
        };
      },
      true,
    );
    if (!glint || !close || loose) return;
    // Thin highlights split and rejoin the clump. The two edges of the
    // ribbon lie outside the comb ridge, with widths graduating to zero.
    for (const s of [-1, 1, 2]) {
      const ink = { color: s === 2 ? mix(dye, dark, 0.84) : tint(mix(dye, light, 0.6), 1.135), finish: HAIR };
      const offset = rnd.range(0.11, 0.39) * s;
      patch(b, 1, steps, ink, (_, i, u, t) => {
        const a = offset + 0.13 * sin(4 * t + phase) + (u - 0.5) * 0.054 * sin(PI * t);
        return { p: place(i, a, 0.0011 * sin(t * PI)), ao: 0.72 + 0.28 * sin(t * PI) };
      });
    }
  };
}

/** Keep the hair inside the crown and clear of the peak. */
export function underCap(p: Vector3, width: number): Vector3 {
  if (p.y < 1.633) return p;
  const fade = Math.max(0, Math.min(1, (p.y - 1.633) / 0.028));
  const r = 0.999 - 0.18 * Math.max(0, (p.y - 1.689) / 0.079) ** 2;
  const q = Math.min(1, r / Math.hypot(p.x / (0.112 * width), p.z / 0.128));
  p.x *= 1 + (q - 1) * fade;
  p.z *= 1 + (q - 1) * fade;
  return p;
}

function marshal(lock: Lock, close: boolean) {
  // Oda's part runs from her right temple to the crown. The last
  // silver fold turns back above the brow instead of falling in her eyes.
  lock(32, [0, 0.43, 1], [49, 1723, 33], [11, 1804, 108], [-81, 1768, 124], [-95, 1651, 41], 1.07);
  lock(32, [0, 0.23, 1], [52, 1721, 61], [21, 1784, 141], [-66, 1713, 155], [-98, 1637, 61], 1.02);
  lock(22, front, [52, 1723, 68], [43, 1764, 119], [-19, 1669, 173], [-77, 1666, 96], 1.09);
  lock(18, front, [41, 1716, 72], [73, 1732, 128], [93, 1697, 118], [97, 1625, 52], 1.09);
  lock(26, front, [47, 1711, 63], [34, 1676, 144], [73, 1667, 98], [92, 1610, 68], 0.96);
  lock(15, front, [34, 1714, 91], [64, 1667, 130], [82, 1661, 102], [87, 1621, 84], 1.06);
  lock(18, front, [49, 1714, 72], [36, 1741, 112], [16, 1678, 141], [-27, 1662, 124], 0.97);
  lock(24, [0.7, 0.43, 0.8], [44, 1712, 64], [97, 1774, 61], [132, 1688, 29], [99, 1590, -31], 0.984);
  lock(21, [-0.9, 0.08, 0.5], [-66, 1711, 57], [-114, 1703, 88], [-128, 1614, 57], [-95, 1571, 42], 1.025);
  lock(15, [0.9, 0, 0.4], [72, 1696, 61], [109, 1642, 93], [85, 1615, 53], [96, 1579, 46], 0.99);
  lock(23, [0.6, 0, 1], [41, 1714, 71], [97, 1723, 122], [112, 1661, 88], [88, 1616, 60], 1.06);
  if (close) {
    lock(9, front, [41, 1717, 101], [20, 1687, 155], [-39, 1638, 150], [-68, 1666, 111], 1.14);
    lock(3, front, [48, 1714, 91], [48, 1686, 114], [31, 1662, 126], [1, 1655, 125], 1.14);
    lock(3, front, [-1, 1712, 133], [-47, 1670, 154], [-89, 1689, 122], [-99, 1636, 81], 1.17);
    lock(4, [0.5, 0, 1], [51, 1703, 76], [88, 1689, 119], [81, 1625, 93], [97, 1653, 72], 1.15);
    lock(6, [0.5, 0, 1], [42, 1717, 98], [85, 1728, 130], [116, 1668, 87], [98, 1644, 66], 1.11);
    lock(5, front, [-22, 1735, 114], [-112, 1699, 132], [-79, 1611, 82], [-86, 1606, 72], 1.14);
    lock(2, top, [21, 1764, 71], [-44, 1814, 116], [-102, 1744, 66], [-105, 1716, 33], 1.1);
  }
}

function hostess(lock: Lock, close: boolean) {
  // Maren's temple curls turn into the plaits on her shawl.
  for (const s of [-1, 1]) {
    const n: Point = [s * 0.64, 0, 1];
    lock(33, front, [s * 3, 1734, 59], [s * 22, 1789, 112], [s * 97, 1694, 156], [s * 101, 1626, 53], 1.02);
    lock(27, n, [s * 3, 1717, 84], [s * 27, 1744, 147], [s * 106, 1647, 117], [s * 92, 1614, 67], 1.09);
    lock(19, front, [s * 15, 1693, 76], [s * 29, 1724, 135], [s * 78, 1658, 143], [s * 84, 1639, 78], 1.035);
    lock(25, n, [s * 72, 1714, 68], [s * 125, 1694, 73], [s * 113, 1574, 47], [s * 95, 1558, 19], 1.055);
    lock(14, n, [s * 80, 1685, 78], [s * 114, 1647, 101], [s * 78, 1591, 67], [s * 100, 1558, 36], 0.96);
    if (close) {
      lock(3.5, n, [s * 55, 1725, 88], [s * 145, 1677, 115], [s * 74, 1602, 84], [s * 93, 1570, 62], 1.14);
      lock(4, front, [s * 7, 1722, 115], [s * 22, 1738, 140], [s * 65, 1652, 130], [s * 82, 1675, 94], 1.14);
    }
  }
  if (close) {
    lock(5, top, [28, 1763, 30], [65, 1806, 61], [116, 1711, 61], [106, 1651, 32], 1.16);
    lock(2.4, top, [28, 1755, 30], [37, 1810, 51], [-114, 1792, 45], [-115, 1709, -16], 1.08);
    lock(3, front, [-45, 1722, 111], [-109, 1673, 114], [-108, 1676, 68], [-106, 1615, 61], 1.12);
  }
  lock(17, front, [-11, 1724, 79], [18, 1731, 151], [38, 1667, 119], [-8, 1666, 119], 1.1);
  lock(12, front, [6, 1704, 89], [-11, 1736, 137], [-49, 1658, 134], [-67, 1674, 102], 1.06);
  lock(3, front, [-4, 1724, 109], [35, 1690, 151], [2, 1654, 150], [-9, 1664, 125], 1.15);
}

function courier(lock: Lock, close: boolean) {
  lock(36, top, [55, 1722, 20], [43, 1816, 79], [-46, 1811, 82], [-98, 1730, 22], 1.14);
  lock(24, [0.5, 0.65, 0.65], [39, 1724, 34], [87, 1802, 55], [118, 1776, -34], [109, 1701, -68], 1.12);
  lock(21, [0, 0.67, 0.72], [17, 1725, 41], [-4, 1798, 127], [-71, 1784, 56], [-101, 1732, -21], 1.19);
  lock(21, top, [74, 1721, -25], [81, 1824, 11], [-31, 1832, 52], [-70, 1716, 44], 1.15);
  lock(14, [0, 0.84, 0.63], [-24, 1754, 16], [16, 1838, 47], [99, 1814, -11], [114, 1778, -48], 1.123);
  lock(4, top, [14, 1774, 5], [-44, 1817, 99], [-132, 1775, 45], [-121, 1738, 42], 1.09);
  lock(2.2, top, [16, 1764, 9], [-59, 1842, 54], [-121, 1801, 22], [-131, 1751, 13], 1.24);
  // The goggle bridge covers the part. Loose ends hook past the chin.
  lock(21, front, [34, 1699, 71], [13, 1670, 124], [-39, 1652, 148], [-83, 1625, 88], 1.05);
  lock(13, front, [32, 1686, 98], [-18, 1658, 134], [3, 1633, 141], [-26, 1638, 121], 1.02);
  lock(18, front, [21, 1689, 77], [75, 1682, 121], [73, 1646, 89], [86, 1619, 74], 1.07);
  for (const s of [-1, 1]) {
    const n: Point = [0.87 * s, 0, 0.74];
    const low = s < 0 ? 19 : 0;
    lock(23, n, [s * 67, 1688, 68], [s * 137, 1668, 103], [s * 83, 1543, 61], [s * 114, 1493 - low, 89], 0.91);
    lock(16, n, [s * 77, 1677, 66], [s * 117, 1654, 108], [s * 72, 1541, 79], [s * 127, 1515 - low, 91], 1.088);
    if (close) {
      lock(5, n, [s * 83, 1667, 78], [s * 125, 1623, 93], [s * 92, 1534, 74], [s * 97, 1499 - low, 102], 1.12);
      lock(2, n, [s * 86, 1661, 67], [s * 119, 1613, 113], [s * 80, 1541, 89], [s * 124, 1493 - low, 119], 1.19);
    }
  }
}

/** Keep the same sweep of the nape and crown at both distances. */
function cropped(lock: Lock, k: Features, close: boolean, goggles: boolean, hat: boolean) {
  const id = k.name;
  const cut = id === 'oda' || id === 'fenn' || id === 'corwin' || id === 'wick';
  const gathered = id === 'maren' || id === 'brisa';
  const loose = id === 'tam' || id === 'pim';
  const n = close ? 14 : 9;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1),
      a = 1.069 + t * (TAU - 2.138);
    const s = sin(a),
      c = cos(a),
      z = cos(t * 5 * PI);
    const r = (loose ? 135 : 113) + z * 9;
    const y = (cut ? 1519 : gathered ? 1517 : 1501) + 24 * Math.abs(s) + 10 * sin(t * 7.3 * PI);
    const wrap = cut || gathered;
    const end: Point = [s * (wrap ? r * 0.74 : r) + 9 * c, y, (wrap ? c * 91 : c * 146) - 39 - s * 10];
    const peak: Point = hat ? [s * 129, 1661, c * 149 - 17] : [s * 142, 1719, c * 167 - 18];
    const root: Point = hat ? [s * 109, 1691, c * 116 - 14] : [s * 51, 1743, c * 57 - 11];
    if (goggles) {
      root[1] = 1650;
      peak[0] = s * 125;
      peak[1] = 1638;
      peak[2] = c * 138 - 14;
    }
    const low: Point = [s * (r + 19) + 15 * c, y + 31, c * 168 - 23 - s * 8];
    if (id === 'oda' || id === 'maren') {
      // Turn the whole low section in first, then fold it back up
      // below the bun. Keep Oda's shorter hair off the collar.
      const rise = id === 'oda' ? 11 : 0;
      end[0] = s * 82 + 6 * c;
      end[1] += rise + 15;
      end[2] = c * 92 - 18;
      low[0] = s * (r + 17);
      low[1] -= 29;
      low[2] = c * 168 - 22;
    } else if (id === 'fenn' || id === 'corwin') {
      low[1] -= 19;
      end[1] += 13;
      end[0] -= c * 8;
    }
    lock((close ? 29 : 39) + ((i % 3) - 1) * 1.52, [s, 0, c], root, peak, low, end, 0.98 + 0.059 * z, i % 3 === 1);
  }
  // A short second row slips out from the back of the hat. These
  // overlap the ends of the comb rather than showing a bald strip.
  if (close && (hat || goggles || id === 'wick')) {
    for (let i = 0; i < 7; i++) {
      const a = 1.93 + i * 0.405,
        s = sin(a),
        c = cos(a),
        d = sin(3 * i);
      const high = goggles && id !== 'brisa';
      const h = high ? 1746 : 1664,
        low = high ? 1639 : 1532;
      const z = high ? 13 : 0;
      lock(
        24,
        [s, 0, c],
        [100 * s, h, 108 * c - 17],
        [117 * s, h - 14, 146 * c - 23 + z],
        [131 * s + c * 17, low + 34 + d * 17, 170 * c - 21],
        [106 * s + c * 28, low + 13 * d, 135 * c - 23],
        1.046,
        false,
      );
    }
  }
  if (hat) return;
  if (gathered || id === 'oda') {
    // Sweep the low temple around behind the ear into the tied hair.
    for (const s of [-1, 1]) {
      const n: Point = [s, -0.2, -0.43];
      const y = id === 'oda' ? 1526 : 1514;
      lock(22, n, [101 * s, 1606, -31], [113 * s, y + 22, -64], [62 * s, y + 7, -126], [26 * s, 1570, -129], 1.04, false);
      lock(14, n, [102 * s, 1596, -12], [110 * s, y + 27, -60], [73 * s, y - 3, -85], [25 * s, 1545, -105], 1.09);
      if (close)
        lock(2, n, [115 * s, 1602, -35], [119 * s, y + 29, -56], [79 * s, y - 7, -106], [54 * s, 1540, -132], 1.13);
    }
  }
  const rows = close ? 9 : 5;
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1),
      a = 1.03 + t * (TAU - 2.06);
    const s = sin(a),
      c = cos(a);
    const lift = loose ? 14 : id === 'brisa' ? -12 : -19;
    const end: Point = goggles ? [87 * s, 1690, 101 * c - 16] : [109 * s, 1653, 138 * c - 36];
    const root: Point = [id === 'oda' ? 23 : 19, 1743, 42];
    lock(
      close ? 31 : 42,
      [s, 0.65, c],
      root,
      [s * 76 - 18, 1819 + lift + 8 * sin(i * 5), c * 76],
      [s * 127, 1756 + lift, c * 166 - 9],
      end,
      1 + 0.079 * sin(i * 2),
      i % 3 === 1,
    );
  }
}

/** Pim pushes the peak down with both hands. Fenn's battered cap
 * sits further back over a few folded silver wisps. */
function post(lock: Lock, k: Features) {
  const kid = k.name === 'pim';
  if (kid) {
    lock(22, front, [-35, 1676, 68], [-6, 1665, 122], [-42, 1628, 140], [-73, 1622, 98], 1.095);
    lock(19, front, [31, 1671, 68], [72, 1654, 117], [18, 1622, 137], [2, 1648, 124], 1.08);
    lock(14, front, [7, 1665, 79], [22, 1643, 141], [-10, 1646, 136], [-28, 1634, 126]);
    lock(4, front, [32, 1665, 77], [-7, 1642, 139], [-16, 1634, 138], [-38, 1629, 117], 1.14);
    for (const s of [-1, 1]) {
      const n: Point = [s, 0, 0.65];
      lock(22, n, [69 * s, 1677, 43], [113 * s, 1627, 103], [74 * s, 1584, 96], [103 * s, 1561, 51], 1.02);
      lock(12, n, [83 * s, 1667, 38], [134 * s, 1585, 88], [157 * s, 1592, -42], [132 * s, 1626, -67], 1.04);
      lock(4, n, [99 * s, 1643, 32], [129 * s, 1576, 62], [138 * s, 1563, -29], [154 * s, 1594, -23], 1.14);
    }
  } else
    for (const s of [-1, 1]) {
      const n: Point = [s, 0, 0.64];
      lock(21, n, [53 * s, 1687, 53], [96 * s, 1661, 91], [109 * s, 1624, 73], [86 * s, 1609, 64], 1.04);
      lock(15, n, [82 * s, 1662, 41], [114 * s, 1627, 68], [95 * s, 1577, 48], [89 * s, 1566, 43], 1.07);
      lock(3, n, [82 * s, 1666, 46], [113 * s, 1655, 81], [129 * s, 1577, 44], [104 * s, 1584, 46], 1.17);
      if (k.name === 'corwin') {
        lock(28, n, [79 * s, 1677, 39], [136 * s, 1655, 49], [103 * s, 1581, 84], [68 * s, 1537, 52], 0.92);
        lock(17, n, [85 * s, 1654, 29], [120 * s, 1607, 61], [113 * s, 1554, 52], [80 * s, 1528, 33], 1.15);
      }
    }
}

function workshop(lock: Lock, k: Features, close: boolean) {
  const tam = k.name === 'tam';
  if (tam) {
    lock(32, top, [-52, 1724, 24], [-66, 1849, 74], [111, 1886, -24], [154, 1767, 37], 1.01);
    lock(22, [0, 0.6, 1], [-20, 1738, 42], [38, 1841, 129], [142, 1819, 22], [147, 1777, -21], 1.14);
    lock(26, [0, 0.6, 1], [6, 1728, 62], [-8, 1834, 115], [32, 1852, 110], [49, 1839, 77], 1.06);
    lock(25, top, [-38, 1722, 5], [-64, 1799, 93], [-126, 1814, 47], [-124, 1781, -21], 0.94);
    lock(16, top, [0, 1776, -21], [18, 1834, -41], [137, 1808, -55], [150, 1735, -99], 1.13);
    lock(5, top, [-27, 1767, -4], [-88, 1837, 34], [42, 1888, -33], [148, 1845, 19], 1.12);
    lock(4, top, [18, 1751, 29], [88, 1826, 76], [128, 1821, 14], [163, 1814, -54], 1.06);
    lock(13, front, [61, 1679, 58], [62, 1654, 119], [5, 1654, 148], [-31, 1628, 132], 1.15);
    lock(22, front, [40, 1687, 71], [5, 1664, 119], [-18, 1642, 145], [-84, 1638, 80], 1.05);
    lock(18, front, [47, 1687, 59], [99, 1666, 79], [69, 1601, 107], [100, 1594, 58], 0.97);
    for (const s of [-1, 1]) {
      lock(17, [s, 0.22, 0.4], [81 * s, 1656, 24], [139 * s, 1610, 68], [98 * s, 1560, 73], [135 * s, 1538, 14], 1.06);
      if (close)
        lock(6, [s, 0.03, 0.5], [75 * s, 1633, 49], [118 * s, 1609, 83], [150 * s, 1585, 33], [159 * s, 1587, -26], 1.09);
    }
  } else {
    // Bartleby's curls follow the edge of the padded headset.
    lock(31, [0, 0.85, 0.43], [59, 1754, 2], [73, 1827, 88], [-47, 1801, 138], [-117, 1738, 34], 1.095);
    lock(19, top, [72, 1756, -9], [50, 1854, 56], [-31, 1807, 75], [-90, 1770, 29], 1.018);
    lock(25, front, [-34, 1688, 71], [-9, 1665, 142], [72, 1665, 131], [83, 1618, 75], 1.024);
    lock(19, front, [-61, 1675, 64], [-54, 1652, 97], [-9, 1644, 145], [41, 1661, 116], 1.03);
    lock(8, front, [27, 1677, 96], [71, 1658, 113], [81, 1633, 80], [58, 1638, 111], 1.06);
    for (const s of [-1, 1])
      lock(24, [s, 0.17, 0.79], [85 * s, 1685, 25], [114 * s, 1641, 107], [81 * s, 1614, 80], [101 * s, 1561, 28]);
  }
}

function scholar(lock: Lock) {
  lock(24, front, [-60, 1704, 68], [-14, 1672, 142], [66, 1702, 126], [87, 1620, 65], 0.96);
  lock(16, front, [-58, 1696, 71], [-19, 1650, 140], [42, 1698, 128], [87, 1644, 78], 1.07);
  lock(41, [0, 0.73, 0.62], [-47, 1711, 58], [49, 1824, 96], [121, 1778, 89], [104, 1641, 28], 1.04);
  lock(32, [0, 0.64, 0.79], [-52, 1716, 75], [61, 1771, 175], [90, 1696, 107], [96, 1657, 51], 1.08);
  lock(26, front, [-52, 1691, 75], [-11, 1748, 153], [73, 1715, 138], [92, 1663, 64], 1.13);
  lock(12, front, [-59, 1704, 61], [-27, 1718, 139], [24, 1676, 146], [58, 1673, 94], 1.04);
  lock(29, [-0.67, 0, 0.73], [-52, 1714, 44], [-108, 1718, 77], [-116, 1667, 54], [-109, 1616, 24], 0.88);
  lock(4, front, [-51, 1703, 91], [-1, 1719, 146], [31, 1679, 134], [51, 1656, 123], 1.15);
  for (const s of [-1, 1]) {
    lock(17, [s, 0, 0.54], [65 * s, 1708, 65], [112 * s, 1637, 75], [108 * s, 1604, 33], [92 * s, 1558, 29], 1.02);
    lock(8, [s, 0, 0.7], [71 * s, 1698, 69], [109 * s, 1611, 78], [90 * s, 1625, 36], [102 * s, 1581, 45], 1.09);
  }
}

export function cutHair(b: MeshBuilder, l: HumanLook, k: Features, close: boolean) {
  const id = k.name;
  if (!['oda', 'maren', 'brisa', 'pim', 'fenn', 'tam', 'bartleby', 'wick', 'corwin'].includes(id)) return false;
  const lock = brush(b, k, l.hair, close);
  cropped(lock, k, close, !!l.goggles && id !== 'wick', l.hat === 'cap' || l.hat === 'tricorn');
  if (id === 'oda') marshal(lock, close);
  else if (id === 'maren') hostess(lock, close);
  else if (id === 'brisa') courier(lock, close);
  else if (id === 'wick') scholar(lock);
  else if (id === 'tam' || id === 'bartleby') workshop(lock, k, close);
  else post(lock, k);
  return true;
}

/** Fenn turns his moustache up from the sides of a short, round beard.
 * Corwin ties his longer forked one into the two old brass bands. */
export function beard(b: MeshBuilder, k: Features, base: number, close: boolean) {
  const sea = k.name === 'corwin';
  const lock = brush(b, k, base, close);
  const hem = sea ? 1377 : 1438;
  lock(sea ? 34 : 32, front, [0, 1514, 73], [6, 1492, 128], [2, 1451, 123], [0, hem, 108], 0.965);
  lock(31, front, [0, 1504, 54], [1, 1485, 77], [0, hem + 22, 92], [3, hem + 4, 104], 0.86, false);
  lock(14, front, [-2, 1514, 74], [9, 1492, 132], [-1, hem + 39, 145], [3, hem - 10, 117], 1.065);
  for (const s of [-1, 1]) {
    const n: Point = [s * 0.61, 0, 1];
    lock(25, n, [82 * s, 1581, 24], [91 * s, 1529, 37], [47 * s, 1484, 86], [37 * s, 1460, 85], 0.94, false);
    lock(24, n, [68 * s, 1554, 38], [65 * s, 1507, 92], [32 * s, 1498, 98], [37 * s, sea ? 1434 : 1461, 98], 0.98);
    lock(
      25,
      n,
      [45 * s, 1531, 69],
      [58 * s, 1499, 111],
      [39 * s, 1460, 116],
      [sea ? 5 * s : 30 * s, hem + 22, sea ? 127 : 99],
      1.056,
    );
    lock(
      22,
      front,
      [22 * s, 1514, 79],
      [27 * s, 1486, 137],
      [22 * s, hem + 29, 139],
      [sea ? 10 * s : 13 * s, hem - 4, 112],
      1.065,
    );
    if (sea) {
      lock(15, front, [53 * s, 1525, 77], [44 * s, 1473, 117], [2 * s, 1416, 132], [6 * s, 1374, 118], 1.064);
      lock(
        19,
        front,
        [12 * s, 1397, 103],
        [14 * s, 1371, 125],
        [10 * s, 1345, 111],
        [19 * s, 1324 + s * 6, 99],
        1.037,
        false,
      );
    }
    const tip: Point = sea ? [67 * s, 1504, 94] : [77 * s, 1548, 81];
    lock(12, front, [3 * s, 1556, 109], [22 * s, 1560, 129], [44 * s, 1520, 124], tip, 1.07);
    lock(
      8,
      front,
      [3 * s, 1555, 113],
      [18 * s, 1559, 138],
      [47 * s, 1519, 124],
      sea ? [61 * s, 1517, 119] : [69 * s, 1544, 95],
      1.11,
    );
    if (close) {
      lock(
        3,
        front,
        [6 * s, 1555, 117],
        [23 * s, 1557, 142],
        [64 * s, 1512, 114],
        sea ? [69 * s, 1502, 103] : [73 * s, 1551, 93],
        1.13,
      );
      lock(5, n, [39 * s, 1515, 88], [68 * s, 1487, 124], [45 * s, 1457, 118], [sea ? 26 * s : 32 * s, hem + 20, 87], 1.11);
    }
  }
}

/** Sewn panels follow the actual crown, even where it curves into the peak. */
export function peakedCap(b: MeshBuilder, k: Features, base: number, trim: number, close: boolean) {
  const post = k.name === 'pim';
  const w = 0.114 * k.broad;
  const clothEdge = cloth(mix(base, 0xffdfb5, 0.28));
  const rows: Section[] = [
    [1.661, w * 1.06, 0.143],
    [1.678, w * 1.11, 0.146],
    [1.718, w * 1.097, 0.141],
    [1.751, w * 1.04, 0.128],
    [1.781, w * 0.89, 0.106],
    [1.795, w * 0.62, 0.075],
    [1.801, 0.008, 0.008],
  ];
  loft(b, rows, close ? 36 : 18, cloth(base));
  const leatherDye = post ? 0x442d31 : 0x573426;
  loft(
    b,
    [
      [1.665, w * 1.1, 0.144],
      [1.668, w * 1.14, 0.147],
      [1.684, w * 1.156, 0.15],
      [1.689, w * 1.117, 0.147],
    ],
    close ? 36 : 18,
    leather(leatherDye),
  );
  const rim = cloth(mix(base, trim, post ? 0.32 : 0.23));
  const peak = (a: number, r: number, upper: number) => {
    const x = sin(a) * r;
    return v(x * 0.125, 1.681 - 0.011 * x * x + (1 - r * r) * upper, 0.102 + 0.109 * cos(a) * r);
  };
  for (const side of [-1, 1]) {
    patch(
      b,
      close ? 28 : 16,
      close ? 4 : 2,
      side === 1 ? cloth(base) : leather(leatherDye),
      (_i, _j, u, t) => {
        return { p: peak(TAU * u, 0.001 + 0.999 * t, 0.01 * side) };
      },
      true,
      side === 1,
    );
  }
  if (close) {
    const piping = Array.from({ length: 23 }, (_, i) => peak((i / 22 - 0.5) * 3.12, 1, 0));
    sweep(b, piping, 0.00235, rim, 5, v(0, 1, 0));
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) * TAU) / 6;
      const line = rows.slice(1).map(([y, x, z]) => v(sin(a) * (x + 0.001), y + 0.0009, cos(a) * (z + 0.001)));
      sweep(b, line, 0.00186, clothEdge, 5, v(cos(a), 0, -sin(a)));
    }
    ellipse(b, 0, 1.801, 0, 0.013, 0.006, 0.013, cloth(base), 9, 4);
    for (const s of [-1, 1]) {
      stud(b, w * 1.098 * s, 1.679, 0.042, 0.006, metal(trim), 0.94);
      for (let j = 0; j < 2; j++) {
        const h = 1.716 + j * 0.009;
        const pieces = curve(
          v(s * 0.009, h, 0.143),
          v(s * 0.023, h + 0.002, 0.141),
          v(s * (0.032 + j * 0.009), h + (post ? 0.014 : 0.008), 0.132),
          4,
        );
        sweep(b, pieces, (t) => ({ w: 0.0044 * (1 - 0.84 * t), d: 0.0017 }), metal(trim), 5, v(0, 1, 0));
      }
    }
  }
  stud(b, 0, 1.721, 0.142, 0.015, metal(trim));
  if (close) stud(b, 0, 1.721, 0.149, 0.009, metal(0xffdda2));
}

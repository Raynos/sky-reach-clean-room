/** Allocation-free geometry helpers for the combat simulation. */
import type { Vector3 } from 'three';

export const TAU = Math.PI * 2;
/** Gravity for ballistic enemies (m/s²). */
export const GRAVITY = -28;

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Wrap an angle to [-π, π]. */
export function wrapAngle(a: number): number {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
}

/** Yaw of an xz direction with the convention forward = (sin yaw, 0, cos yaw). */
export function yawOf(x: number, z: number): number {
  return Math.atan2(x, z);
}

/** Turn `from` toward `to` by at most `maxStep` radians. */
export function turnToward(from: number, to: number, maxStep: number): number {
  const d = wrapAngle(to - from);
  if (d > maxStep) return from + maxStep;
  if (d < -maxStep) return from - maxStep;
  return to;
}

/** Output of segSegDistSq: parameters of the closest points on each segment. */
export const segOut = { s: 0, t: 0 };

/**
 * Squared distance between segments P1Q1 and P2Q2 (Ericson, RTCD 5.1.9).
 * Writes the closest-point parameters into `segOut`.
 */
export function segSegDistSq(
  p1x: number, p1y: number, p1z: number, q1x: number, q1y: number, q1z: number,
  p2x: number, p2y: number, p2z: number, q2x: number, q2y: number, q2z: number,
): number {
  const d1x = q1x - p1x, d1y = q1y - p1y, d1z = q1z - p1z;
  const d2x = q2x - p2x, d2y = q2y - p2y, d2z = q2z - p2z;
  const rx = p1x - p2x, ry = p1y - p2y, rz = p1z - p2z;
  const a = d1x * d1x + d1y * d1y + d1z * d1z;
  const e = d2x * d2x + d2y * d2y + d2z * d2z;
  const f = d2x * rx + d2y * ry + d2z * rz;
  const EPS = 1e-9;
  let s = 0, t = 0;
  if (a <= EPS && e <= EPS) {
    s = 0; t = 0;
  } else if (a <= EPS) {
    s = 0; t = clamp(f / e, 0, 1);
  } else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= EPS) {
      t = 0; s = clamp(-c / a, 0, 1);
    } else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z;
      const denom = a * e - b * b;
      s = denom > EPS ? clamp((b * f - c * e) / denom, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); }
      else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
    }
  }
  segOut.s = s; segOut.t = t;
  const cx = p1x + d1x * s - (p2x + d2x * t);
  const cy = p1y + d1y * s - (p2y + d2y * t);
  const cz = p1z + d1z * s - (p2z + d2z * t);
  return cx * cx + cy * cy + cz * cz;
}

/** Squared distance from point P to segment AB; writes the parameter into segOut.s. */
export function pointSegDistSq(
  px: number, py: number, pz: number,
  ax: number, ay: number, az: number, bx: number, by: number, bz: number,
): number {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const l2 = dx * dx + dy * dy + dz * dz;
  let s = 0;
  if (l2 > 1e-9) s = clamp(((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / l2, 0, 1);
  segOut.s = s;
  const cx = ax + dx * s - px, cy = ay + dy * s - py, cz = az + dz * s - pz;
  return cx * cx + cy * cy + cz * cz;
}

/** First contact of a moving point with a moving sphere, on the same interval. */
export function movingSphereEntry(from: Vector3, to: Vector3, centerFrom: Vector3, centerTo: Vector3, radius: number): number {
  const x = from.x - centerFrom.x, y = from.y - centerFrom.y, z = from.z - centerFrom.z;
  const beyond = x * x + y * y + z * z - radius * radius;
  if (beyond <= 0) return 0;
  const dx = to.x - centerTo.x - x, dy = to.y - centerTo.y - y, dz = to.z - centerTo.z - z;
  const speedSq = dx * dx + dy * dy + dz * dz;
  const toward = x * dx + y * dy + z * dz;
  if (speedSq < 1e-12 || toward >= 0) return -1;
  const discriminant = toward * toward - speedSq * beyond;
  if (discriminant < 0) return -1;
  const contact = (-toward - Math.sqrt(discriminant)) / speedSq;
  return contact <= 1 ? contact : -1;
}

// arm IK for the Video 05 characters (Yashoda = adult girl rig, Krishna = toddler boy rig). Local coords: x right, y DOWN (feet at y = 0 is the ground, head is negative).
export type Rig = { sx: number; sy: number; l1: number; l2: number; s: number };
export const RIG_Y: Rig = { sx: 28, sy: -204, l1: 31, l2: 28, s: 1 };
export const RIG_K: Rig = { sx: 30, sy: -164, l1: 28, l2: 26, s: 0.8 };
const D = 180 / Math.PI;
export type ArmPose = { a: number; b: number; l1: number; l2: number };
/** pose (for chars.posedArm) so the hand of `side` (+1 = right of the screen) lands on local point (tx, ty) */
export function reach(r: Rig, side: 1 | -1, tx: number, ty: number): ArmPose {
  const vx = (tx - side * r.sx) * side, vy = ty - r.sy, d0 = Math.hypot(vx, vy) || 1e-3;
  const dd = Math.min(r.l1 + r.l2 - 0.5, Math.max(Math.abs(r.l1 - r.l2) + 0.5, d0)), k = dd / d0;
  const phi = Math.atan2(vx * k, vy * k), al = Math.acos(Math.max(-1, Math.min(1, (r.l1 * r.l1 + dd * dd - r.l2 * r.l2) / (2 * r.l1 * dd))));
  const a = phi + al, ex = r.l1 * Math.sin(a), ey = r.l1 * Math.cos(a), bAbs = Math.atan2(vx * k - ex, vy * k - ey);
  return { a: a * D, b: (bAbs - a) * D, l1: r.l1, l2: r.l2 };
}
/** local position of the hand for a pose */
export function handLocal(r: Rig, side: 1 | -1, p: ArmPose) {
  const a = (p.a / D), b = ((p.a + p.b) / D), ex = side * r.sx + side * p.l1 * Math.sin(a), ey = r.sy + p.l1 * Math.cos(a);
  return { x: ex + side * p.l2 * Math.sin(b), y: ey + p.l2 * Math.cos(b) };
}
/** world (actor x, y offset) -> hand world position and the pose that gets there from a world target */
export function aimW(r: Rig, ax: number, ay: number, side: 1 | -1, wx: number, wy: number) {
  const pose = reach(r, side, (wx - ax) / r.s, (wy - ay) / r.s), h = handLocal(r, side, pose);
  return { pose, x: ax + h.x * r.s, y: ay + h.y * r.s };
}

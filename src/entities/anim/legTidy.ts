/**
 * The last word on a standing or walking leg, after the clips and the foot lock: nobody's knee sits inside the line from the hip to the
 * ankle, and nobody's foot points far in or far out. The knee is swung about that line, so the ankle stays exactly where it was (no foot
 * slide), and the foot keeps its own tilt. Legs that are far from hanging (sitting, kicking, falling) are left alone.
 * (RP-MOVE, after the owner's "no one stands like that": the foot lock's two-bone solve could pick an inward knee, up to 14 cm.)
 */
import * as THREE from 'three';

/** how far (rig units, about metres) a knee may sit toward the midline of the hip-ankle line */
export const KNEE_IN = 0.01;
/** the most a captured knee is swung (rad): more would twist the thigh. A leg the foot lock has bent may be swung all the way back. */
const TURN_MOST = 0.8;
/** toe-out limits (rad): a standing adult's feet point ahead to about 14 degrees out */
export const TOE_IN = -0.09, TOE_OUT = 0.24;

const K = new THREE.Vector3(), A = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), F = new THREE.Vector3(), O = new THREE.Vector3(), C = new THREE.Vector3();
const world = new THREE.Quaternion(), R = new THREE.Quaternion(), inv = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const fade = (a: number, b: number, x: number): number => Math.min(1, Math.max(0, (x - a) / (b - a)));

/** What the foot's heading was turned by, per side: `planted` keeps last frame's turn, so a held shoe does not swivel about its ankle. */
export interface FootTurn { by: number; planted: boolean }

/** `leg`, `knee`, `ankle` are one side's bones (leg a child of the rig). Without `foot` only the knee is seen to. */
export function tidyLeg(leg: THREE.Object3D, knee: THREE.Object3D, ankle: THREE.Object3D, foot?: FootTurn, most = TURN_MOST): void {
  const side = leg.position.x < 0 ? -1 : 1;
  K.copy(knee.position).applyQuaternion(leg.quaternion);
  A.copy(ankle.position).applyQuaternion(knee.quaternion).applyQuaternion(leg.quaternion).add(K);
  const len = A.length();
  if (len < 1e-4) return;
  D.copy(A).divideScalar(len);
  const hanging = fade(0.7, 0.85, -D.y);
  if (hanging === 0) return;
  world.copy(leg.quaternion).multiply(knee.quaternion).multiply(ankle.quaternion);
  // the knee's offset from the line, in the plane across it: `F` forward, `O` to this leg's own side
  P.copy(K).addScaledVector(D, -K.dot(D));
  F.set(0, 0, -1).addScaledVector(D, D.z).normalize();
  O.set(side, 0, 0).addScaledVector(D, -side * D.x);
  O.addScaledVector(F, -O.dot(F)).normalize();
  const h = P.length(), out = P.dot(O);
  if (out < -KNEE_IN && h > KNEE_IN) {
    const now = Math.atan2(out, P.dot(F)), want = -Math.asin(KNEE_IN / h);
    // never more than a quarter turn and a bit, and none for a knee that is behind the line (a leg drawn back), which would be a twisted thigh
    const turn = Math.min(most, Math.max(0, want - now)) * fade(-0.4, 0, P.dot(F) / h) * hanging * (C.crossVectors(D, F).dot(O) < 0 ? -1 : 1);
    leg.quaternion.premultiply(R.setFromAxisAngle(D, turn));
  }
  // the foot: its heading against the body, kept while it is near enough to level to have one
  if (foot) {
    if (!foot.planted) {
      C.set(0, 0, -1).applyQuaternion(world);
      const flat = fade(0.3, 0.6, Math.hypot(C.x, C.z)) * hanging;
      const yaw = Math.atan2(C.x, -C.z) * side;
      foot.by = -(Math.min(TOE_OUT, Math.max(TOE_IN, yaw)) - yaw) * side * flat;
    }
    if (foot.by !== 0) world.premultiply(R.setFromAxisAngle(UP, foot.by));
  }
  ankle.quaternion.copy(inv.copy(leg.quaternion).multiply(knee.quaternion).invert().multiply(world));
}

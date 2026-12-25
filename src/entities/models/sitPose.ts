/** ROOMS2 / INSIDE4: a held sit, set on a built person: hips over the seat, thighs on it, shins down, hands toward the lap. */
import type { HumanModel } from './humanModel';

/**
 * Poses `m` on a seat whose top is `seatY` m over the floor its group stands on; `foot` is the height its soles rest at (a
 * stool's rail). Returns the rig's drop (rig.position.y) so a caller can breathe around it.
 */
export function sitPose(m: HumanModel, seatY: number, foot = 0): number {
  const k = m.group.scale.y || 1;
  const hip = m.legs[0].position.y, thigh = Math.max(0.2, -m.knees[0].position.y), ankle = m.ankles?.[0];
  const shin = ankle && ankle.position.length() > 0.1 ? -ankle.position.y : thigh * 0.92;
  const sole = Math.max(0.03, hip - thigh - shin); // ankle bone over the floor
  const want = (seatY + 0.085) / k; // the hip joint sits a thigh's flesh over the seat
  const swing = Math.acos(Math.min(1, Math.max(-0.2, (want - foot / k - sole - shin) / thigh)));
  for (let i = 0; i < 2; i++) {
    m.legs[i].rotation.set(swing, 0, i ? 0.03 : -0.03);
    m.knees[i].rotation.x = -swing;
    if (ankle) m.ankles![i].rotation.x = 0;
    m.arms[i].rotation.x = 0.28 + (i ? 0.04 : 0);
    m.elbows[i].rotation.x = 0.85 + (i ? 0 : 0.12);
  }
  m.rig.position.y = want - hip;
  m.torso.rotation.x = 0.06;
  return want - hip;
}

/**
 * GRIP: the hands of a person doing something with them. `poseHands` picks the hand shapes (a punch closes both fists, a held thing is
 * gripped, the left hand closes on it while both arms work it); `reachOff` bends the left arm so its hand is really on the thing held, on any
 * build: the elbow's fold gives the distance, the shoulder the direction, starting from the hand-keyed pose so the elbow stays where it was put.
 */
import * as THREE from 'three';
import type { ActionPose } from './controller';
import { handsOf, type HandPose } from '../models/pedHands';

const FISTS = new Set<ActionPose['kind']>(['punchL', 'punchR', 'heavy', 'lunge', 'kickF', 'stomp']);
const TWO_HANDED = new Set<ActionPose['kind']>(['aim', 'longgun', 'swingR', 'swingL', 'smash']);

/** `w` is how far the action is blended in (0..1). */
export function poseHands(group: THREE.Object3D | undefined, a: ActionPose | null, w: number): void {
  const h = handsOf(group);
  if (!h) return;
  const on = a !== null && w > 0.35, fist = on && FISTS.has(a.kind);
  const right: HandPose = h.held ?? (fist ? 'fist' : 'open');
  const left: HandPose = h.held && on && h.offTarget && TWO_HANDED.has(a.kind) ? h.heldOff : fist ? 'fist' : 'open';
  h.set(left, right);
}

const T = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Q = new THREE.Quaternion(), K = new THREE.Quaternion();
/** Put the left hand on `offTarget`. Runs after the pose is written; `arm` and `elbow` are the left arm's bones, `torso` their parent. */
export function reachOff(group: THREE.Object3D | undefined, torso: THREE.Object3D, arm: THREE.Object3D, elbow: THREE.Object3D, a: ActionPose | null, w: number): void {
  const h = handsOf(group);
  if (!h?.offTarget || !a || w <= 0.01 || !TWO_HANDED.has(a.kind)) return;
  h.offTarget.updateWorldMatrix(true, false);
  torso.updateWorldMatrix(true, false);
  torso.worldToLocal(T.setFromMatrixPosition(h.offTarget.matrixWorld)).sub(arm.position);
  const want = T.length(), u = elbow.position, v = h.holdL;
  const reach = (th: number): number => C.copy(v).applyAxisAngle(X, th).add(u).length();
  let lo = 0, hi = 2.5;
  if (reach(lo) <= want) hi = lo; else if (reach(hi) >= want) lo = hi;
  else for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (reach(m) > want) lo = m; else hi = m; }
  const th = (lo + hi) / 2;
  reach(th);
  K.copy(arm.quaternion);
  S.copy(C).applyQuaternion(K).normalize();
  Q.setFromUnitVectors(S, T.normalize()).multiply(K);
  arm.quaternion.slerp(Q, w);
  elbow.rotation.x += (th - elbow.rotation.x) * w;
}

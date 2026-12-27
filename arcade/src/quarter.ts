/** ARCADE: a quarter goes in: the crouch, the reach under the panel and the coin, laid over the walking controller's pose. */
import * as THREE from 'three';
import type { HumanModel } from '@/entities/models/humanModel';
import type { RocketHands } from '@/entities/models/rocketHands';

export const PAY = { walk: 0, reach: 0.7, push: 1.2, back: 1.9 };
const ease = (k: number): number => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const X = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Vector3(), H = new THREE.Vector3(), goal = new THREE.Vector3(), pole = new THREE.Vector3(), dq = new THREE.Quaternion(), pq = new THREE.Quaternion();

/** turns a bone by a rotation given in the world */
function spin(o: THREE.Object3D, d: THREE.Quaternion): void { o.parent!.getWorldQuaternion(pq); o.quaternion.premultiply(pq.clone().invert().multiply(d).multiply(pq)); o.updateMatrixWorld(true); }
const pitch = (o: THREE.Object3D, by: number): void => spin(o, dq.setFromAxisAngle(X, by));
const aim = (o: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3): void => spin(o, dq.setFromUnitVectors(from.normalize(), to.normalize()));

export class Quarter {
  readonly coin = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.005, 28).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f4f2e8', metalness: 0.7, roughness: 0.2, emissive: '#c8ccd4', emissiveIntensity: 0.6 }));
  private readonly hands: RocketHands; private readonly at: THREE.Vector3;
  constructor(private readonly m: HumanModel) { this.coin.visible = false; this.hands = m.group.userData.hands as RocketHands; this.at = this.hands.frame('pinch', 1)?.at ?? this.hands.holdR; }
  /** `t` seconds into it; `slot` in the world; `out` the way the machine faces. Call after the pose of the frame. */
  pose(t: number, slot: THREE.Vector3, out: THREE.Vector3): void {
    this.hands.set('open', t < PAY.back * 0.85 ? 'pinch' : 'open');
    const m = this.m, w = t < PAY.push ? ease(t / PAY.reach) : 1 - ease((t - PAY.push) / (PAY.back - PAY.push)), q = m.group.quaternion; X.set(1, 0, 0).applyQuaternion(q);
    const drop = 0.2 * w; m.group.position.y = -drop; m.group.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) { const L = -m.knees[i].position.y * 2 || 0.84, c = Math.acos(1 - drop / Math.max(0.6, L)); pitch(m.legs[i], c); pitch(m.knees[i], -2 * c); if (m.ankles?.[i]) pitch(m.ankles[i], c); }
    // the head hangs beside the chest in this rig, not under it: carry it round the chest's pivot by hand
    m.torso.getWorldPosition(S); m.head.getWorldPosition(H); H.sub(S).applyQuaternion(dq.setFromAxisAngle(X, -0.86 * w)).add(S); pitch(m.torso, -0.86 * w); m.head.position.copy(m.head.parent!.worldToLocal(H)); pitch(m.head, -0.5 * w);
    const arm = m.arms[1], el = m.elbows[1], keep = [arm.quaternion.clone(), el.quaternion.clone()], push = ease((t - PAY.push + 0.3) / 0.3);
    goal.copy(slot).addScaledVector(out, 0.05 - push * 0.025); pole.copy(X).multiplyScalar(0.5).addScaledVector(out, 0.8); // the elbow goes back, clear of the panel
    arm.getWorldPosition(S); el.getWorldPosition(E); this.tip(H); const u = S.distanceTo(E), f = E.distanceTo(H), d = Math.min(S.distanceTo(goal), (u + f) * 0.985);
    a.copy(goal).sub(S).normalize(); const along = (u * u - f * f + d * d) / (2 * d), off = Math.sqrt(Math.max(0, u * u - along * along));
    pole.addScaledVector(a, -pole.dot(a)).normalize(); b.copy(a).multiplyScalar(along).addScaledVector(pole, off); const elbowAt = b.clone().add(S);
    aim(arm, E.clone().sub(S), b); el.getWorldPosition(E); this.tip(H); aim(el, H.clone().sub(E), goal.clone().sub(elbowAt));
    arm.quaternion.slerpQuaternions(keep[0], arm.quaternion.clone(), w); el.quaternion.slerpQuaternions(keep[1], el.quaternion.clone(), w); arm.updateMatrixWorld(true);
    // the coin: between his fingers, then on by itself and gone
    this.tip(this.coin.position).addScaledVector(out, -0.012); this.coin.quaternion.copy(q);
    if (push > 0.6) this.coin.position.addScaledVector(out, -(push - 0.6) * 0.09);
    this.coin.visible = t < PAY.push;
  }
  /** where he holds a flat thing (measured on this body: HANDS3) */
  private tip(o: THREE.Vector3): THREE.Vector3 { return this.m.elbows[1].localToWorld(o.copy(this.at)); }
  rest(): void { this.coin.visible = false; this.hands.set('open', 'open'); this.m.group.position.y = 0; }
}

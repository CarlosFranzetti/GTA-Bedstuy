// RP-CAST: closed hands for the Rocketbox people. The finger bones are used here, at bake time: the resting hand gets a gentle curl and the
// fist, grip and gun hands are written as extra positions for the same vertices, so the run-time skeleton keeps its 14 bones.
// Finger number: hand * 15 + finger * 3 + joint (hand 0 = L, 1 = R as the source names them; finger 0 = thumb, 1 = index).
export const FINGER = (name) => { const m = /([LR])[ _]Finger(\d)(\d?)$/.exec(name); return m ? (m[1] === 'L' ? 0 : 1) * 15 + Number(m[2]) * 3 + (m[3] ? Number(m[3]) : 0) : -1; };
// extra bend at the three knuckles (rad): [fingers 2..4, index]; thumb: [toward the palm, across the palm, end joints]
const POSE = {
  rest: { f: [0.22, 0.32, 0.18], i: [0.14, 0.24, 0.14], t: [0.1, 0.12, 0.12] },
  fist: { f: [1.3, 1.5, 0.95], i: [1.25, 1.5, 0.95], t: [0.55, 0.55, 0.75] },
  grip: { f: [0.95, 1.15, 0.65], i: [0.9, 1.1, 0.65], t: [0.6, 0.25, 0.5] },
  gun: { f: [1.0, 1.2, 0.7], i: [0.3, 0.75, 0.35], t: [0.5, 0.1, 0.25] },
};
export function closedHands(THREE, w, fj) {
  const V = THREE.Vector3, Q = THREE.Quaternion, ids = []; w.fi.forEach((f, i) => { if (f) ids.push(i); });
  const solve = (pose) => {          // the 30 finger joints' turns for a pose: child turns ride on the parent's
    const out = {};
    for (const h of [0, 1]) {
      const J = (f, k) => fj[h * 15 + f * 3 + k]; if (!J(1, 0)) continue;
      const across = J(4, 0).clone().sub(J(1, 0)).normalize(), along = J(2, 1).clone().sub(J(2, 0)).normalize();
      // which way the hand already curls is toward the palm
      let bend = 0; for (let f = 1; f < 5; f++) bend += J(f, 1).clone().sub(J(f, 0)).normalize().cross(J(f, 2).clone().sub(J(f, 1)).normalize()).dot(across);
      const sgn = Math.sign(bend) || 1, palm = across.clone().multiplyScalar(sgn).cross(along).normalize();
      for (let f = 0; f < 5; f++) {
        let acc = new Q(), pivotMove = (p) => p;
        for (let k = 0; k < 3; k++) {
          const j = J(f, k); if (!j) continue;
          let dq;
          if (f === 0) { // thumb: swing toward the palm, then across it, then bend its two end joints the same way
            const dir = (J(0, Math.min(2, k + 1)).clone().sub(J(0, k === 2 ? 1 : k))).normalize();
            const toPalm = new V().crossVectors(dir, palm).normalize(), toHand = new V().crossVectors(dir, across).normalize();
            dq = k === 0 ? new Q().setFromAxisAngle(toPalm, pose.t[0]).multiply(new Q().setFromAxisAngle(toHand, pose.t[1])) : new Q().setFromAxisAngle(toHand.lerp(toPalm, 0.35).normalize(), pose.t[2]);
          } else {
            const dir = (k < 2 ? J(f, k + 1).clone().sub(j) : j.clone().sub(J(f, 1))).normalize(), axis = across.clone().addScaledVector(dir, -across.dot(dir)).normalize().multiplyScalar(sgn);
            dq = new Q().setFromAxisAngle(axis, (f === 1 ? pose.i : pose.f)[k]);
          }
          const prev = pivotMove, q = acc.clone().multiply(dq), at = prev(j.clone()), j0 = j.clone();
          pivotMove = (p) => p.sub(j0).applyQuaternion(q).add(at); acc = q;
          out[h * 15 + f * 3 + k] = { q, move: pivotMove };
        }
      }
    }
    return out;
  };
  const apply = (pose) => {
    const T = solve(pose), pos = new Float32Array(ids.length * 3), nor = new Float32Array(ids.length * 3), p = new V(), n = new V(), sum = new V(), sn = new V();
    ids.forEach((i, k) => {
      p.set(w.pos[i * 3], w.pos[i * 3 + 1], w.pos[i * 3 + 2]); n.set(w.nor[i * 3], w.nor[i * 3 + 1], w.nor[i * 3 + 2]); sum.set(0, 0, 0); sn.set(0, 0, 0); let left = 1;
      for (const [f, ww] of w.fi[i]) { const t = T[f]; if (!t) continue; left -= ww; sum.addScaledVector(t.move(p.clone()), ww); sn.addScaledVector(n.clone().applyQuaternion(t.q), ww); }
      sum.addScaledVector(p, Math.max(0, left)); sn.addScaledVector(n, Math.max(0, left)).normalize();
      sum.toArray(pos, k * 3); sn.toArray(nor, k * 3);
    });
    return { pos, nor };
  };
  const res = { ids, fist: apply(POSE.fist), grip: apply(POSE.grip), gun: apply(POSE.gun) }, rest = apply(POSE.rest);
  ids.forEach((i, k) => { for (let c = 0; c < 3; c++) { w.pos[i * 3 + c] = rest.pos[k * 3 + c]; w.nor[i * 3 + c] = rest.nor[k * 3 + c]; } });
  return res;
}

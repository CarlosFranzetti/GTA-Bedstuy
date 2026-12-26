/** RP-FINAL: how big each limb of a standing body is (metres), from the triangles themselves: a level plane's cut through it, and the footprint. */
export interface Soup { position: ArrayLike<number>; index: ArrayLike<number> }

export function limbSizes(s: Soup, joints: Record<string, number[]>): Record<string, number> {
  const P = s.position, I = s.index, out: Record<string, number> = {};
  /** width plus depth of what a plane across axis `a` at `v` cuts, inside `near` of (cx, cz) */
  const cut = (v: number, near: (x: number, z: number) => boolean): number => {
    let x0 = 9, x1 = -9, z0 = 9, z1 = -9;
    for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) {
      const a = I[t + e] * 3, b = I[t + ((e + 1) % 3)] * 3, ya = P[a + 1], yb = P[b + 1];
      if ((ya - v) * (yb - v) > 0 || ya === yb) continue;
      const k = (v - ya) / (yb - ya), x = P[a] + (P[b] - P[a]) * k, z = P[a + 2] + (P[b + 2] - P[a + 2]) * k;
      if (!near(x, z)) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    return x1 >= x0 ? (x1 - x0 + z1 - z0) / 2 : 0;
  };
  const lerp = (a: number[], b: number[], k: number): number[] => a.map((v, i) => v + (b[i] - v) * k);
  for (const side of ['L', 'R']) {
    const knee = joints[`knee${side}`], ankle = joints[`ankle${side}`], leg = joints[`leg${side}`], arm = joints[`arm${side}`], elbow = joints[`elbow${side}`];
    if (!knee || !ankle) continue;
    const sign = Math.sign(ankle[0]) || (side === 'L' ? 1 : -1);
    const around = (c: number[], r: number) => (x: number, z: number): boolean => x * sign > 0 && Math.hypot(x - c[0], z - c[2]) < r;
    for (const [name, k] of [['shin-high', 0.25], ['shin', 0.55], ['ankle', 0.9]] as const) { const c = lerp(knee, ankle, k); out[`${name}${side}`] = cut(c[1], around(c, 0.14)); }
    const thigh = lerp(leg, knee, 0.6); out[`thigh${side}`] = cut(thigh[1], around(thigh, 0.16));
    // the foot: footprint of what lies under the ankle
    let x0 = 9, x1 = -9, z0 = 9, z1 = -9;
    for (let i = 0; i < P.length; i += 3) if (P[i + 1] < ankle[1] && P[i] * sign > 0 && Math.abs(P[i] - ankle[0]) < 0.16) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); }
    // the sole and the instep, cut level: a boot collapsed into a fin keeps its footprint but not these
    for (const [name, k] of [['sole', 0.3], ['instep', 0.7]] as const) out[`${name}${side}`] = cut(ankle[1] * k, around(ankle, 0.17));
    out[`footW${side}`] = x1 > x0 ? x1 - x0 : 0; out[`footL${side}`] = z1 > z0 ? z1 - z0 : 0;
    // forearm: cut half way down; hand: a hand's length further on the same line
    const fore = [elbow[0] + (elbow[0] - arm[0]) * 0.45, elbow[1] + (elbow[1] - arm[1]) * 0.45, elbow[2] + (elbow[2] - arm[2]) * 0.45];
    out[`forearm${side}`] = cut(fore[1], around(fore, 0.08));
    const hand = [elbow[0] + (elbow[0] - arm[0]) * 1.12, elbow[1] + (elbow[1] - arm[1]) * 1.12, elbow[2] + (elbow[2] - arm[2]) * 1.12];
    out[`hand${side}`] = cut(hand[1], around(hand, 0.1));
  }
  return out;
}

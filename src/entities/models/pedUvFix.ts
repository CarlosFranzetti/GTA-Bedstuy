/**
 * BODY9: a few corners behind the ears sit on another skin chart than all their neighbours (the unwrap put them across half the head's tile), so the triangles round them ran right over the painted cheek
 * and showed a scrap of beard behind each ear. Such a corner takes the middle of its neighbours' places on the map. Done once when a shape is read; the files are untouched.
 */
export function healHeadUv(uv: Float32Array, position: Float32Array, index: Uint32Array, chinY: number, eyeY: number): number {
  const near = new Map<number, Set<number>>(), y0 = chinY + 0.02, y1 = eyeY + 0.03;
  for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) {
    const v = index[t + k], y = position[v * 3 + 1];
    if (y < y0 || y > y1 || position[v * 3 + 2] < -0.03 || uv[v * 2] > 0.5) continue;
    const s = near.get(v) ?? new Set<number>(); s.add(index[t + (k + 1) % 3]); s.add(index[t + (k + 2) % 3]); near.set(v, s);
  }
  let healed = 0;
  for (let pass = 0; pass < 3; pass++) {
    const set: Array<[number, number]> = [];
    for (const [v, s] of near) {
      const us = [...s].map((q) => uv[q * 2]).sort((a, b) => a - b), mid = us[us.length >> 1];
      if (us.length < 4 || Math.abs(uv[v * 2] - mid) < 0.05) continue;
      // most of the neighbours must agree: on a real seam of the map they do not
      if (us.filter((u) => Math.abs(u - mid) < 0.03).length >= us.length * 0.6) set.push([v, mid]);
    }
    if (!set.length) break;
    for (const [v, u] of set) { uv[v * 2] = u; healed++; }
  }
  return healed;
}

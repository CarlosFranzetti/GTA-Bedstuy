// HASIDIC2: the coat and the skirts over a stride, on the baked weights. Every skin or trouser point that is under the cloth's hem must stay
// inside the cloth: a ray from it, level and away from the middle of the body, has to meet the coat or skirt.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Matrix4, Ray, Vector3 } from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { open } from './rocketGlb';

const ROOT = resolve(__dirname, '../../..');
const index = (JSON.parse(readFileSync(`${ROOT}/public/rocket/index.json`, 'utf8')) as Array<{ name: string; file: string; sex: string; tags?: string[] }>).filter((e) => e.tags?.includes('hasidic'));
/** the kit's own corner of the atlas: what is drawn from it is cloth, hat or beard, everything else is the person */
const inKit = (u: number, v: number): boolean => u > 0.75 && v > 0.571 && v < 0.787;

/** HASIDIC3: the women's built ankles and shoes are kit too, but no skirt: kit below this height is not the cloth */
const SHOE = 0.22;
/** thigh swing (forward positive) and knee bend, radians: left, right */
const POSES = [[0, 0, 0, 0], [0.42, 0.1, -0.32, 0.15], [-0.32, 0.15, 0.42, 0.1], [0.15, 0.2, -0.25, 0.75]];

describe('the neighbours in a stride', () => {
  it('show no leg through the coat or the skirt', async () => {
    await MeshoptDecoder.ready;
    for (const e of index) {
      const m = open(`${ROOT}/public/rocket/${e.file}`), L = m.levels.close, n = L.position.length / 3;
      const J = (name: string): Vector3 => new Vector3().fromArray(m.joints[name]);
      // the hem: the lowest cloth round the legs
      let hem = 9;
      for (let i = 0; i < n; i++) if (inKit(L.uv[i * 2], L.uv[i * 2 + 1]) && L.position[i * 3 + 1] > SHOE && L.position[i * 3 + 1] < J('hips').y) hem = Math.min(hem, L.position[i * 3 + 1]);
      expect(hem, e.name).toBeLessThan(e.sex === 'f' ? 0.34 : 0.56);
      let worst = 0, tested = 0;
      for (const [tl, kl, tr, kr] of POSES) {
        const bone = new Map<string, Matrix4>();
        const about = (at: Vector3, angle: number): Matrix4 => new Matrix4().makeTranslation(at.x, at.y, at.z).multiply(new Matrix4().makeRotationX(angle)).multiply(new Matrix4().makeTranslation(-at.x, -at.y, -at.z));
        // the figure faces -z: a positive turn about x takes a hanging leg forward
        for (const [leg, knee, ankle, t, k] of [['legL', 'kneeL', 'ankleL', tl, kl], ['legR', 'kneeR', 'ankleR', tr, kr]] as const) {
          const thigh = about(J(leg), t), shin = thigh.clone().multiply(about(J(knee), -k));
          bone.set(leg, thigh); bone.set(knee, shin); bone.set(ankle, shin);
        }
        const P: Vector3[] = [];
        for (let i = 0; i < n; i++) {
          const rest = new Vector3().fromArray(L.position, i * 3), out = new Vector3();
          for (let c = 0; c < 4; c++) { const w = L.jw[i * 4 + c]; if (w > 0) out.addScaledVector(rest.clone().applyMatrix4(bone.get(m.order[L.ji[i * 4 + c]]) ?? new Matrix4()), w); }
          P.push(out);
        }
        const cloth: number[][] = [];
        for (let t = 0; t < L.index.length; t += 3) { const tri = [L.index[t], L.index[t + 1], L.index[t + 2]]; if (tri.every((i) => inKit(L.uv[i * 2], L.uv[i * 2 + 1]) && L.position[i * 3 + 1] > SHOE && L.position[i * 3 + 1] < J('hips').y + 0.2)) cloth.push(tri); }
        let through = 0;
        const ray = new Ray(), hit = new Vector3();
        for (let i = 0; i < n; i++) {
          const [x, y] = [L.position[i * 3], L.position[i * 3 + 1]];
          // the person's own leg points above the hem (a hem lifts some centimetres over a bent knee; hands hang further out than the hips)
          if (inKit(L.uv[i * 2], L.uv[i * 2 + 1]) || y > J('hips').y - 0.08 || y < hem + (e.sex === 'f' ? 0.05 : 0.1) || Math.abs(x) > 0.22) continue;
          if ([0, 1, 2, 3].some((c) => L.jw[i * 4 + c] > 0.3 && /arm|elbow/i.test(m.order[L.ji[i * 4 + c]]))) continue;
          // the man's coat may stand open a finger's width down the front
          if (e.sex === 'm' && Math.abs(x) < 0.05) continue;
          tested++;
          const p = P[i], dir = new Vector3(p.x, 0, p.z - J('hips').z).normalize();
          ray.set(p, dir);
          if (!cloth.some(([a, b, c]) => ray.intersectTriangle(P[a], P[b], P[c], false, hit))) through++;
        }
        worst = Math.max(worst, through);
      }
      console.log(`STRIDE ${e.name} hem ${hem.toFixed(2)} through ${worst} of ${Math.round(tested / POSES.length)} points`);
      // a man keeps the front of his trouser legs under the coat; a woman's legs are taken away down to the hem, so there is little left to test
      if (e.sex === 'm') expect(tested, e.name).toBeGreaterThan(40);
      expect(worst, e.name).toBeLessThanOrEqual(6);
    }
  }, 180_000);
});

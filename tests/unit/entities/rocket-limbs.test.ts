// RP-FINAL: the mid and far levels of every baked person keep their limbs. The bake's simplifier can collapse a boot or a shin into a
// spike (seen on the phone set, 26 Dec). Each level is cut by level planes at the same heights as the close level and the cut's size
// compared; the feet by their footprint.
import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { limbSizes } from './rocketLimbs';
import { open } from './rocketGlb';

const ROOT = resolve(__dirname, '../../../public/rocket');
beforeAll(async () => { await MeshoptDecoder.ready; });

/** the smallest share of the close level's size any limb keeps, per level (far has about 500 triangles and is seen from 14 m on) */
const FLOOR = { mid: 0.6, far: 0.35 };
for (const set of ['', 'low/']) describe(`limbs, ${set || 'full'}`, () => {
  const index = JSON.parse(readFileSync(`${ROOT}/${set}index.json`, 'utf8')) as Array<{ name: string; file: string }>;
  for (const e of index) it(e.name, () => {
    const { levels, joints } = open(`${ROOT}/${set}${e.file}`);
    const close = limbSizes(levels.close, joints);
    const thin: string[] = [];
    for (const level of ['mid', 'far'] as const) {
      const now = limbSizes(levels[level], joints);
      for (const [k, v] of Object.entries(close)) if (v > 0.02 && !((now[k] ?? 0) >= v * FLOOR[level])) thin.push(`${level} ${k} ${((now[k] ?? 0) * 100).toFixed(1)} of ${(v * 100).toFixed(1)} cm`);
    }
    expect(thin).toEqual([]);
  });
});

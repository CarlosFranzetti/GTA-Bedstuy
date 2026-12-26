/**
 * KOSC2: the player's circle against the colliders of both written streets (Kosciuszko east and Throop): walks the pavement
 * end to end, pushes into every half metre of every front (stopped before the wall, then walks back out), and drags along the
 * fronts at a slant to find pockets. Colliders of these sites only: street props and other buildings are not in this test.
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import type { Body2D, IMaterialLibrary } from '@/world/types';
import { World2D } from '@/physics/World2D';
import { Kit } from '@/world/landmarks/kit';
import { buildFacadeRun } from '@/world/landmarks/facadeKit/build';
import { KOSC_EAST_SITES } from '@/world/landmarks/facadeKit/koscEast';
import { THROOP_SITES } from '@/world/landmarks/facadeKit/throop';
import { DEKALB2_SITES } from '@/world/landmarks/facadeKit/dekalb';
import { DEKALB3_SITES } from '@/world/landmarks/facadeKit/dekalb3';

function stubLib(): IMaterialLibrary {
  const cache = new Map<string, THREE.Material>();
  const get = (k: string): THREE.Material => { let m = cache.get(k); if (!m) { m = new THREE.MeshStandardMaterial(); m.name = k; cache.set(k, m); } return m; };
  return { get: (key: string, v = 0) => get(`${key}:${v}`), awning: (c: string, t: string) => get(`aw:${c}|${t}`), sign: (t: string) => get(`sign:${t}`), carPaint: () => get('paint'), setNight: () => undefined } as unknown as IMaterialLibrary;
}

const R = 0.35, DT = 1 / 60, LANE = -3.2;
const SITES = [...KOSC_EAST_SITES, ...THROOP_SITES, ...DEKALB2_SITES, ...DEKALB3_SITES];
const world = new World2D();
for (const row of SITES) {
  const s = row.site, k = new Kit(stubLib(), { ox: s.ax, oz: s.az, fx: s.fx, fz: s.fz, nx: s.nx, nz: s.nz }, row.id);
  for (const _ of buildFacadeRun({ k, row, detail: 2 } as never)) void _;
  for (const c of k.colliders) world.addStatic(c.shape, c.pos, c.id);
}
const player: Body2D = { id: 'player', kind: 'ped', shape: { kind: 'circle', r: R }, pos: { x: 0, z: 0 }, vel: { x: 0, z: 0 }, heading: 0, mass: 80 };
world.addBody(player);

describe('KOSC2 walking the written fronts', () => {
  for (const row of SITES) {
    it(row.id, () => {
      const s = row.site;
      const at = (x: number, z: number): { x: number; z: number } => ({ x: s.ax + s.fx * x + s.nx * z, z: s.az + s.fz * x + s.nz * z });
      const local = (): [number, number] => { const dx = player.pos.x - s.ax, dz = player.pos.z - s.az; return [dx * s.fx + dz * s.fz, dx * s.nx + dz * s.nz]; };
      const put = (x: number, z: number): void => { const p = at(x, z); player.pos.x = p.x; player.pos.z = p.z; };
      const walk = (vx: number, vz: number, secs: number): void => {
        for (let t = 0; t < secs; t += DT) {
          player.vel.x = (s.fx * vx + s.nx * vz) * 1; player.vel.z = (s.fz * vx + s.nz * vz) * 1;
          player.pos.x += player.vel.x * DT; player.pos.z += player.vel.z * DT;
          world.step(DT);
        }
      };
      put(0.5, LANE); walk(3, 0, (s.w - 1) / 3);
      expect(local()[0], 'the pavement is open end to end').toBeGreaterThan(s.w - 1.2);
      for (let x = 0.6; x <= s.w - 0.6; x += 0.5) {
        put(x, LANE); walk(0, 2.5, 3);
        const [px, z] = local();
        // a corner cut across (row's low end) lets the circle go further, or slide off round the corner
        const cut = px < 1.6 ? 1.6 - Math.max(0, px) : 0;
        if (px > -R / 2) expect(z, `walked through at x=${x.toFixed(1)}`).toBeLessThanOrEqual(0.2 + cut);
        walk(0, -2.5, 2.5);
        expect(local()[1], `stuck at x=${x.toFixed(1)}`).toBeLessThan(-2.5);
      }
      for (const dir of [1, -1]) for (let x = 1; x <= s.w - 1; x += 3) {
        put(x, LANE); walk(dir * 2, 1.5, 3); walk(0, -2.5, 2.5);
        expect(local()[1], `held in a pocket from x=${x} going ${dir}`).toBeLessThan(-2.3);
      }
      expect(world.rescues, 'the stuck rescue was never needed').toBe(0);
    });
  }
});

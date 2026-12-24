// STOPS3: the pieces of a person (hair, beard, hat, accessories, shoes) are found with rays against the dressed skin. The rays now go
// through an index of the triangles; the index must give the answer of the plain loop, bit for bit, for every ray.
// With STOPS3_OUT=<file> the test also writes a fingerprint of every piece of every person (hi and mid) and what the hair cost:
// run it before and after a change and compare the two files.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { clearPeople, dressLod, parseShape, peopleRig, registerShape, shapeFor, type MhShape } from '@/entities/models/pedMesh';
import { bodyTypeOf } from '@/entities/models/pedBodyTypes';
import { makeCtx, personPieces } from '@/entities/models/pedPieces';
import { dirOf } from '@/entities/models/pedPiecesKit';
import { Rng } from '@/core/Rng';
import { PED_SPECS } from '@/textures/painters/ped';

type Fs = { readFileSync(p: URL): { buffer: ArrayBufferLike; byteOffset: number; byteLength: number }; readdirSync(p: URL): string[]; writeFileSync(p: string, s: string): void };
const nodeFs = async (): Promise<Fs> => (await import(/* @vite-ignore */ 'node:' + 'fs')) as unknown as Fs;
const DIR = new URL('../../../src/assets/models/people/', import.meta.url);
const shapes: MhShape[] = [];
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
function fnv(h: number, a: ArrayLike<number>): number { const b = new Uint8Array((a as Float32Array).buffer, (a as Float32Array).byteOffset, (a as Float32Array).byteLength); for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 16777619); } return h >>> 0; }
function ctxOf(v: number, detail: 'hi' | 'mid') {
  const spec = PED_SPECS[v], s = shapes.find((x) => x.name === shapeFor(spec))!;
  return makeCtx(s, spec, bodyTypeOf(spec), dressLod(s, spec, s.lods[detail], true), peopleRig(s, spec), detail);
}
function printOf(v: number, detail: 'hi' | 'mid'): { print: string; ms: number; pieces: number } {
  const ctx = ctxOf(v, detail), t0 = performance.now(), ps = personPieces(ctx).pieces, ms = performance.now() - t0;
  let h = 2166136261 >>> 0;
  for (const p of ps) {
    for (const ch of p.id) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    for (const name of Object.keys(p.geo.attributes).sort()) h = fnv(h, p.geo.attributes[name].array as ArrayLike<number>);
    if (p.geo.index) h = fnv(h, p.geo.index.array as ArrayLike<number>);
  }
  return { print: (h >>> 0).toString(16), ms, pieces: ps.length };
}

describe('pieces of a person: the ray index', () => {
  beforeAll(async () => {
    clearPeople();
    const fs = await nodeFs();
    for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.glb')).sort()) {
      const b = fs.readFileSync(new URL(f, DIR));
      const s = await parseShape(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
      shapes.push(s); registerShape(s);
    }
  }, 60000);
  afterAll(() => { clearPeople(); });

  it('the index gives the plain loop\'s nearest hit and crossing count for every ray, bit for bit', () => {
    let rays = 0, hits = 0, slow = 0, fast = 0;
    const ids = ['wh-flannel', 'ba-elder', 'ca-tracksuit', 'ea-sundress', 'ba-puffer-braids', 'me-hijabi', 'la-jersey-teen', 'player-ea-2'];
    for (const id of ids) for (const detail of ['hi', 'mid'] as const) {
      const v = PED_SPECS.findIndex((s) => s.id === id); expect(v, id).toBeGreaterThanOrEqual(0);
      const ctx = ctxOf(v, detail), rng = new Rng(v * 7 + 1), C = ctx.C;
      const check = (o: [number, number, number], d: [number, number, number], tmax: number): void => {
        for (const m of [ctx.head, ctx.torso]) {
          const t0 = performance.now(), a = m.hitSlow(o, d, tmax), ca = m.crossingsSlow(o, d, tmax), t1 = performance.now(), b = m.hit(o, d, tmax), cb = m.crossings(o, d, tmax), t2 = performance.now();
          slow += t1 - t0; fast += t2 - t1; rays++; if (isFinite(a)) hits++;
          if (!Object.is(a, b) || ca !== cb) throw new Error(`${id} ${detail}: ray ${o} -> ${d} (${tmax}): plain ${a} / ${ca}, index ${b} / ${cb}`);
        }
      };
      // the rays of the skull field (from the head centre over the polar grid), the axis rays the ring helpers use, and rays from anywhere to anywhere
      for (let i = 0; i < 27; i++) for (let j = 0; j < 48; j++) check(C, dirOf(i * 0.1, (j / 48) * Math.PI * 2), 0.5);
      for (let k = 0; k < 60; k++) { const y = ctx.lm.hemY + (ctx.lm.crownY - ctx.lm.hemY) * (k / 59); for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]] as [number, number, number][]) { check([0, y, C[2]], d, 0.6); check([0.3 * (k % 3 - 1), y, C[2] + 0.2], d, 3); } }
      for (let k = 0; k < 1500; k++) {
        const o: [number, number, number] = [rng.range(-0.5, 0.5), rng.range(ctx.lm.hemY - 0.4, ctx.lm.crownY + 0.2), rng.range(-0.5, 0.5)], d = dirOf(rng.range(0, Math.PI), rng.range(0, Math.PI * 2));
        check(o, d, k % 3 === 0 ? 0.3 : 2);
      }
      // from a vertex of the mesh along and against the axes: rays that graze edges and corners
      const P = ctx.skin.position;
      for (let k = 0; k < 400; k++) { const i = Math.floor(rng.range(0, P.length / 3)) * 3, o: [number, number, number] = [P[i], P[i + 1], P[i + 2]]; check(o, [0, 1, 0], 2); check(o, [1, 0, 0], 2); check([0, o[1], C[2]], [Math.sign(o[0]) || 1, 0, 0], 1); const l = Math.hypot(o[0], o[2] - C[2]) || 1; check([0, o[1], C[2]], [o[0] / l, 0, (o[2] - C[2]) / l], 1); }
    }
    console.log(`[stops3] ${rays} rays (${hits} hit): plain ${slow.toFixed(0)} ms, index ${fast.toFixed(0)} ms`);
    expect(hits).toBeGreaterThan(rays * 0.2);
    expect(fast).toBeLessThan(slow * 0.5);
  }, 900000);

  it.runIf(!!env.STOPS3_OUT)('fingerprints of every person, hi and mid (written to STOPS3_OUT)', async () => {
    const out: Record<string, { print: string; ms: number; pieces: number }> = {};
    for (let v = 0; v < PED_SPECS.length; v++) for (const d of ['hi', 'mid'] as const) out[`${PED_SPECS[v].id}:${d}`] = printOf(v, d);
    const ms = Object.entries(out).filter(([k]) => k.endsWith(':hi')).map(([, o]) => o.ms).sort((a, b) => a - b);
    console.log(`[stops3] ${ms.length} people, pieces of the hi level: median ${ms[ms.length >> 1].toFixed(1)} ms, worst ${ms[ms.length - 1].toFixed(1)} ms, sum ${ms.reduce((a, b) => a + b, 0).toFixed(0)} ms`);
    (await nodeFs()).writeFileSync(env.STOPS3_OUT!, JSON.stringify(out, null, 1));
  }, 900000);
});

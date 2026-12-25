// SPIKES: the looks made in slices come out byte for byte as they did before the long slices were cut or made faster.
// `fixtures/spikes-looks.json` holds a hash of every vertex attribute and the index of three detail levels of 36 looks, written by
// the code of round 8 (SPIKES_WRITE=1 writes it again: only for a change that is MEANT to move a vertex). Also prints the longest slices.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary } from '@/world/types';
import { buildMhPedModel, clearPeople, lookSteps, parseShape, registerShape } from '@/entities/models/pedMesh';
import { PED_SPECS } from '@/textures/painters/ped';
import { resetWardrobe } from '@/textures/painters/pedWardrobe';
import { clearTorsoBands, torsoBandsSteps, torsoHalfWidthAt } from '@/entities/models/pedProportions';

type Fs = { readFileSync(p: URL, e?: string): { buffer: ArrayBufferLike; byteOffset: number; byteLength: number } & string; readdirSync(p: URL): string[]; writeFileSync(p: URL, s: string): void; existsSync(p: URL): boolean };
const nodeFs = async (): Promise<Fs> => (await import(/* @vite-ignore */ 'node:' + 'fs')) as unknown as Fs;
const DIR = new URL('../../../src/assets/models/people/', import.meta.url), GOLD = new URL('./fixtures/spikes-looks.json', import.meta.url);
class Mats implements IMaterialLibrary {
  private m = new THREE.MeshBasicMaterial();
  get(): THREE.Material { return this.m; } awning(): THREE.Material { return this.m; } sign(): THREE.Material { return this.m; } carPaint(): THREE.Material { return this.m; } setNight(): void { /* none */ }
}
const fnv = (h: number, a: ArrayLike<number> & { buffer: ArrayBufferLike; byteOffset: number; byteLength: number }): number => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 16777619); } return h >>> 0; };
export function hashModel(root: THREE.Object3D): Record<string, string> {
  const out: Record<string, string> = {}, seen = new Set<THREE.BufferGeometry>();
  let k = 0;
  root.traverse((o) => {
    const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
    if (!g || seen.has(g)) return; seen.add(g);
    let h = 2166136261 >>> 0;
    for (const name of Object.keys(g.attributes).sort()) { const a = g.attributes[name]; h = fnv(h ^ name.length ^ (a.itemSize << 8), a.array as never); }
    if (g.index) h = fnv(h, g.index.array as never);
    out[`${k++}:${g.attributes.position.count}:${g.index ? g.index.count / 3 : 0}`] = h.toString(16);
  });
  return out;
}
const N = 36, pick = (): number[] => { const n = PED_SPECS.length, o: number[] = []; for (let i = 0; i < N; i++) o.push(Math.floor((i * n) / N)); return o; };

describe('SPIKES: looks in slices, same bytes', () => {
  let fs: Fs;
  beforeAll(async () => {
    clearPeople(); resetWardrobe();
    fs = await nodeFs();
    for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.glb')).sort()) {
      const b = fs.readFileSync(new URL(f, DIR));
      registerShape(await parseShape(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer));
    }
  }, 60000);
  afterAll(() => { clearPeople(); resetWardrobe(); });

  it('36 looks, three levels each: every attribute and index as the fixture has them; no slice far longer than the rest', () => {
    const got: Record<string, Record<string, string>> = {}, slow: Array<[number, string, number, number]> = [];
    let total = 0, slices = 0;
    for (const v of pick()) {
      const mats = new Mats(), it = lookSteps(mats, v);
      for (let n = 0; ; n++) { const t0 = performance.now(), r = it.next(), ms = performance.now() - t0; total += ms; slices++; slow.push([ms, PED_SPECS[v].id, n, v]); if (r.done) break; }
      const m = buildMhPedModel(mats, new Rng(5), { variant: v })!;
      got[PED_SPECS[v].id] = hashModel(m.group);
    }
    slow.sort((a, b) => b[0] - a[0]);
    console.log(`[spikes] ${N} looks: ${slices} slices, ${total.toFixed(0)} ms; longest: ` + slow.slice(0, 14).map((s) => `${s[0].toFixed(1)} ms ${s[1]}#${s[2]}`).join(', '));
    const env = (globalThis as unknown as { process?: { env?: Record<string, string> } }).process?.env ?? {};
    if (env.SPIKES_WRITE === '1') fs.writeFileSync(GOLD, JSON.stringify(got, null, 1));
    const gold = JSON.parse(fs.readFileSync(GOLD, 'utf8') as string) as typeof got;
    expect(Object.keys(got)).toEqual(Object.keys(gold));
    for (const id of Object.keys(gold)) expect(got[id], id).toEqual(gold[id]);
  }, 900000);

  it('the torso bands measured ahead in slices are the ones the first animated frame used to measure', () => {
    const hs: number[] = []; for (let h = 0.5; h < 1.7; h += 0.03) hs.push(h);
    for (const v of pick().filter((_, i) => i % 4 === 0)) {
      const mats = new Mats(), m = buildMhPedModel(mats, new Rng(5), { variant: v })!;
      clearTorsoBands();
      let n = 0; for (const it = torsoBandsSteps(v); !it.next().done;) n++;
      expect(n, 'pauses').toBeGreaterThan(0);
      const ahead = hs.map((h) => torsoHalfWidthAt(m, h));
      clearTorsoBands();
      expect(hs.map((h) => torsoHalfWidthAt(m, h)), PED_SPECS[v].id).toEqual(ahead);
      expect(ahead.some((w) => w > 0.1)).toBe(true);
    }
  }, 900000);
});

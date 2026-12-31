/**
 * OPENCAR: reads `public/opencar/fairheaven80.bin` (made by `scripts/opencar-bake.mjs`) and builds the car's parts.
 * Mesh: "80s Generic midsize sedan - Low poly model" (Fairheaven LT '80) by Daniel Zhabotinsky, CC BY 4.0, modified here:
 * geometry only, plates, badges, engine bay, suspension and inner panels removed, reduced, fitted to our sedan's length, width and axles.
 * Draws per car: paint, glass, details (chrome, trim and cabin by vertex colour), head lamps, tail lamps, four wheels = 9.
 */
import * as THREE from 'three';
import type { OpenCarArgs, OpenCarBuilder, OpenCarBuilt } from './openCar';

interface PartRec { verts: number; tris: number; pos: number; nrm: number; col: number; idx: number; wide: boolean }
interface Header { unit: number; parts: Record<string, PartRec>; wheels: { x: number; y: number; z: number; front: boolean }[]; wheelR: number; wheelW: number; dims: { L: number; W: number; H: number }; tris: { close: number; mid: number } }
export interface OpenCarData { header: Header; bin: ArrayBuffer; base: number }

/** Distance at which the mid level replaces the close one (m). Beyond the far-car range our own merged car is drawn, as for every car. */
export const OPEN_MID_AT = 28;

export function parseOpenCar(buf: ArrayBuffer): OpenCarData {
  const n = new DataView(buf).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Header;
  return { header, bin: buf, base: 4 + n };
}

/** z of the source (nose at -z) to z of our car: the axles land on ours, the overhangs fill what is left of the length. */
export function zMap(h: Header, length: number, axleFront: number, axleRear: number): (z: number) => number {
  const sf = h.wheels.filter((w) => w.front).reduce((a, w) => a + w.z, 0) / 2, sr = h.wheels.filter((w) => !w.front).reduce((a, w) => a + w.z, 0) / 2;
  const s0 = -h.dims.L / 2, s1 = h.dims.L / 2, d0 = -length / 2, d1 = length / 2;
  const kF = (axleFront - d0) / (sf - s0), kM = (axleRear - axleFront) / (sr - sf), kR = (d1 - axleRear) / (s1 - sr);
  return (z) => (z < sf ? d0 + (z - s0) * kF : z < sr ? axleFront + (z - sf) * kM : axleRear + (z - sr) * kR);
}

/** ITALOCAR reads its body from the same file. */
export function openCarGeometry(d: OpenCarData, name: string, f: (x: number, y: number, z: number, out: Float32Array, o: number) => void, colour: boolean): THREE.BufferGeometry {
  const p = d.header.parts[name], u = d.header.unit;
  const P = new Int16Array(d.bin, d.base + p.pos, p.verts * 3), N = new Int8Array(d.bin, d.base + p.nrm, p.verts * 3), C = new Uint8Array(d.bin, d.base + p.col, p.verts * 3);
  const pos = new Float32Array(p.verts * 3), nrm = new Float32Array(p.verts * 3);
  for (let i = 0; i < p.verts * 3; i += 3) {
    f(P[i] * u, P[i + 1] * u, P[i + 2] * u, pos, i);
    nrm[i] = N[i] / 127; nrm[i + 1] = N[i + 1] / 127; nrm[i + 2] = N[i + 2] / 127;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  if (colour) {
    const col = new Float32Array(p.verts * 3);
    for (let i = 0; i < col.length; i++) col[i] = (C[i] / 255) ** 2.2; // stored as display values
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.verts * 2), 2)); // our paint and glass shaders read a uv
  const I = p.wide ? new Uint32Array(d.bin.slice(d.base + p.idx, d.base + p.idx + p.tris * 12)) : new Uint16Array(d.bin.slice(d.base + p.idx, d.base + p.idx + p.tris * 6));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

/** Triangles of one car at a level (four wheels counted). */
export function openCarTris(d: OpenCarData, level: 'close' | 'mid'): number { return d.header.tris[level]; }

export function makeOpenCarBuilder(d: OpenCarData): OpenCarBuilder {
  const h = d.header;
  const cache = new Map<string, Record<string, THREE.BufferGeometry>>();
  let detailsMat: THREE.MeshStandardMaterial | null = null, wheelMat: THREE.MeshStandardMaterial | null = null;
  return (a: OpenCarArgs): OpenCarBuilt => {
    const zm = zMap(h, a.length, a.axleFront, a.axleRear);
    const sx = a.width / h.dims.W, sy = a.length / h.dims.L, sw = sy;
    const key = `${a.length}|${a.width}|${a.axleFront}|${a.axleRear}`;
    let gs = cache.get(key);
    if (!gs) {
      gs = {};
      const body = (x: number, y: number, z: number, o: Float32Array, i: number): void => { o[i] = x * sx; o[i + 1] = y * sy; o[i + 2] = zm(z); };
      const wheel = (x: number, y: number, z: number, o: Float32Array, i: number): void => { o[i] = x * sw; o[i + 1] = y * sw; o[i + 2] = z * sw; };
      for (const lv of ['', '_mid']) {
        for (const n of ['paint', 'glass', 'lampHead', 'lampTail']) gs[n + lv] = openCarGeometry(d, n + lv, body, false);
        gs['details' + lv] = openCarGeometry(d, 'details' + lv, body, true);
        gs['wheel' + lv] = openCarGeometry(d, 'wheel' + lv, wheel, true);
      }
      cache.set(key, gs);
    }
    detailsMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.55, name: 'openCarDetails' });
    wheelMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.25, name: 'openCarWheel' });
    const G = gs;
    const paintMeshes: THREE.Mesh[] = [], headlights: THREE.Mesh[] = [], taillights: THREE.Mesh[] = [];
    const lod = new THREE.LOD();
    lod.name = 'openCarBody';
    for (const [lv, dist] of [['', 0], ['_mid', OPEN_MID_AT]] as const) {
      const g = new THREE.Group();
      const add = (n: string, m: THREE.Material, name: string): THREE.Mesh => { const o = new THREE.Mesh(G[n + lv], m); o.name = name; g.add(o); return o; };
      paintMeshes.push(add('paint', a.paint, 'body'));
      add('glass', a.glass, 'glass');
      add('details', detailsMat, 'trim');
      headlights.push(add('lampHead', a.headMat, 'headlight'));
      taillights.push(add('lampTail', a.tailMat, 'taillight'));
      lod.addLevel(g, dist);
    }
    a.group.add(lod);
    const wheels: THREE.Object3D[] = [], steerPivots: THREE.Object3D[] = [];
    const R = h.wheelR * sw;
    for (const w of h.wheels) {
      const steer = new THREE.Group();
      steer.name = w.front ? 'steerPivot' : 'wheelMount';
      steer.position.set(w.x * sx, R, w.front ? a.axleFront : a.axleRear);
      const roll = new THREE.Group();
      roll.name = 'wheel';
      const wl = new THREE.LOD();
      for (const [lv, dist] of [['', 0], ['_mid', OPEN_MID_AT]] as const) {
        const m = new THREE.Mesh(G['wheel' + lv], wheelMat);
        m.name = 'tyre';
        if (w.x < 0) m.rotation.y = Math.PI; // stored as a right wheel
        wl.addLevel(m, dist);
      }
      roll.add(wl); steer.add(roll); a.group.add(steer);
      wheels.push(roll);
      if (w.front) steerPivots.push(steer);
    }
    return { wheels, steerPivots, headlights, taillights, paintMeshes, wheelRadius: R, ownMaterials: [] };
  };
}

export async function loadOpenCar(url: string): Promise<OpenCarBuilder> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`open car: ${r.status}`);
  return makeOpenCarBuilder(parseOpenCar(await r.arrayBuffer()));
}

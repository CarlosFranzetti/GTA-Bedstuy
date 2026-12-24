/**
 * LANDMARKS draw batching (SPEED, 24 Dec). The layer builds one mesh per material per site; a street of sites then costs one draw
 * each, twice with the shadow pass (measured: 120 to 180 draws of a Kosciuszko or DeKalb view). This merges what is SHOWN, per
 * ground cell, into one mesh per material: the wall classes join the buildings' shared facade sheet (same shader, same tone
 * attributes, so the same look), and every opaque caster of a cell casts through one position-only mesh.
 *
 * The site groups stay as they are (tests, colliders, review tools read them); the meshes that went into a batch are only hidden,
 * so their buffers are never uploaded to the GPU. A cell is rebuilt when the set of sites shown in it changes, at most one cell
 * per frame, and a cell whose batch no longer matches is dropped at once (its sites draw themselves until it is rebuilt).
 */
import * as THREE from 'three';

export interface BatchItem {
  /** stable id of what is shown, e.g. "bobbin-lofts:near" */
  id: string;
  /** ground cell the item is merged with */
  cell: string;
  meshes: readonly THREE.Mesh[];
  /** false while more of this cell is still being built: wait, so a cell is not merged once per site */
  settled: boolean;
}

interface Cell { sig: string; ids: Set<string>; group: THREE.Group; hidden: THREE.Mesh[] }

interface Bucket { material: THREE.Material; sheet: boolean; cast: boolean; meshes: THREE.Mesh[] }

const U8_ONE = 255;

export class LandmarkBatch {
  readonly root = new THREE.Group();
  private readonly cells = new Map<string, Cell>();
  private readonly casters: Record<number, THREE.MeshBasicMaterial> = {};

  /** `proxyShadows`: cast through one merged position-only mesh per cell (not on the phone tier, which has no sun shadow map) */
  constructor(private readonly proxyShadows: boolean) { this.root.name = 'landmark-batch'; }

  /** call every frame with what is shown; merges at most `max` cells and returns how many are still waiting */
  update(items: readonly BatchItem[], max = 1): number {
    const wanted = new Map<string, BatchItem[]>();
    for (const it of items) { const l = wanted.get(it.cell); if (l) l.push(it); else wanted.set(it.cell, [it]); }
    // drop what no longer matches: a batch holding a site that left (or changed level) must not be drawn
    for (const [key, c] of this.cells) {
      const now = wanted.get(key);
      let stale = !now;
      if (now) { let n = 0; for (const it of now) if (c.ids.has(it.id)) n++; stale = n !== c.ids.size; }
      if (stale) this.drop(key);
    }
    let waiting = 0, built = 0;
    for (const [key, list] of wanted) {
      const sig = list.map((i) => i.id).join('|');
      const have = this.cells.get(key);
      if (have && have.sig === sig) continue;
      if (built >= max || list.some((i) => !i.settled)) { waiting++; continue; }
      this.drop(key);
      this.cells.set(key, this.build(key, sig, list));
      built++;
    }
    // the site loop re-shows its groups every frame; the meshes stay hidden until their cell is dropped
    return waiting;
  }

  private drop(key: string): void {
    const c = this.cells.get(key);
    if (!c) return;
    for (const m of c.hidden) m.visible = true;
    for (const o of c.group.children) (o as THREE.Mesh).geometry.dispose();
    this.root.remove(c.group);
    this.cells.delete(key);
  }

  private build(key: string, sig: string, list: readonly BatchItem[]): Cell {
    const buckets = new Map<string, Bucket>();
    const hidden: THREE.Mesh[] = [];
    for (const it of list) {
      for (const m of it.meshes) {
        const own = m.material;
        if (Array.isArray(own) || m.geometry.index || !m.geometry.getAttribute('position')) continue;
        const canon = (own.userData.sharedAs as THREE.Material | undefined) ?? own;
        const layer = canon.userData.sheetLayer as number | undefined;
        const sheetMat = layer === undefined ? undefined : (canon.userData.sheetMat as THREE.Material | undefined);
        const material = sheetMat ?? own;
        const attrs = sheetMat ? '' : Object.entries(m.geometry.attributes).filter(([n]) => n !== 'aTint').map(([n, a]) => `${n}${a.itemSize}${a.array.constructor.name}`).sort().join();
        const k = `${material.uuid}:${m.castShadow ? 1 : 0}:${attrs}`;
        let b = buckets.get(k);
        if (!b) buckets.set(k, (b = { material, sheet: !!sheetMat, cast: m.castShadow, meshes: [] }));
        b.meshes.push(m);
        hidden.push(m);
      }
    }
    const group = new THREE.Group();
    group.name = `landmark-batch:${key}`;
    const shadow = new Map<THREE.Side, THREE.Mesh[]>();
    for (const b of buckets.values()) {
      const geo = b.sheet ? mergeSheet(b.meshes) : mergeSame(b.meshes);
      const mesh = new THREE.Mesh(geo, b.material);
      mesh.name = `lm:batch:${b.material.name || 'mat'}`;
      mesh.receiveShadow = true;
      const opaque = !b.material.transparent && !(b.material as THREE.MeshStandardMaterial).alphaTest;
      mesh.castShadow = b.cast && !(this.proxyShadows && opaque);
      if (b.cast && this.proxyShadows && opaque) { const l = shadow.get(b.material.side); if (l) l.push(mesh); else shadow.set(b.material.side, [mesh]); }
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
    for (const [side, meshes] of shadow) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', concat(meshes, 'position'));
      g.computeBoundingSphere();
      // writes neither colour nor depth: it exists for the sun's shadow map only
      const mat = (this.casters[side] ??= new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false, name: `lm-caster-${side}` }));
      const p = new THREE.Mesh(g, mat);
      p.name = 'lm:batch:caster';
      p.castShadow = true;
      p.matrixAutoUpdate = false;
      group.add(p);
    }
    for (const m of hidden) m.visible = false;
    this.root.add(group);
    return { sig, ids: new Set(list.map((i) => i.id)), group, hidden };
  }

  dispose(): void {
    for (const key of [...this.cells.keys()]) this.drop(key);
    for (const m of Object.values(this.casters)) m.dispose();
    this.root.removeFromParent();
  }
}

const vertices = (m: THREE.Mesh): number => m.geometry.getAttribute('position').count;

function concat(meshes: readonly THREE.Mesh[], name: string): THREE.BufferAttribute {
  const first = meshes[0].geometry.getAttribute(name) as THREE.BufferAttribute;
  const Ctor = first.array.constructor as new (n: number) => Float32Array | Uint8Array;
  let n = 0;
  for (const m of meshes) n += vertices(m) * first.itemSize;
  const out = new Ctor(n);
  let at = 0;
  for (const m of meshes) { const a = m.geometry.getAttribute(name).array as Float32Array; out.set(a, at); at += a.length; }
  return new THREE.BufferAttribute(out, first.itemSize, first.normalized);
}

function mergeSame(meshes: readonly THREE.Mesh[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const name of Object.keys(meshes[0].geometry.attributes)) if (name !== 'aTint') g.setAttribute(name, concat(meshes, name));
  g.computeBoundingSphere();
  return g;
}

/** wall classes of one cell as one geometry for the facade sheet: `aLayer` per vertex, the lot-tone attributes filled where a class has none */
function mergeSheet(meshes: readonly THREE.Mesh[]): THREE.BufferGeometry {
  let n = 0;
  for (const m of meshes) n += vertices(m);
  const g = new THREE.BufferGeometry();
  const color = new Uint8Array(n * 4).fill(U8_ONE), tone = new Uint8Array(n * 4), style = new Uint8Array(n * 4), layers = new Float32Array(n);
  let at = 0;
  for (const m of meshes) {
    const a = m.geometry.attributes, c = vertices(m);
    const own = m.material as THREE.Material;
    const canon = (own.userData.sharedAs as THREE.Material | undefined) ?? own;
    layers.fill(canon.userData.sheetLayer as number, at, at + c);
    if (a.color && a.color.itemSize === 4 && a.color.array instanceof Uint8Array) color.set(a.color.array, at * 4);
    if (a.aTone) tone.set(a.aTone.array as Uint8Array, at * 4);
    if (a.aStyle) style.set(a.aStyle.array as Uint8Array, at * 4);
    at += c;
  }
  for (const name of ['position', 'normal', 'uv']) g.setAttribute(name, concat(meshes, name));
  g.setAttribute('color', new THREE.BufferAttribute(color, 4, true));
  g.setAttribute('aTone', new THREE.BufferAttribute(tone, 4, true));
  g.setAttribute('aStyle', new THREE.BufferAttribute(style, 4, true));
  g.setAttribute('aLayer', new THREE.BufferAttribute(layers, 1));
  g.computeBoundingSphere();
  return g;
}

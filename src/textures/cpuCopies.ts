/**
 * ARRAYS (round 10): the script-side copy of pixels the GPU already holds is let go after the upload, on every tier.
 * The census (`scripts/dev/arrays-owners.mjs`) found 118 MB of car skin pixels and 56 MB of wall sheet pixels kept for the whole
 * session on medium and high, next to the same pixels on the GPU (docs/swarm/tasks/ARRAYS.md).
 *
 * Off switch: `?keepcpu=1` keeps every copy (the behaviour before round 10); `?keepcpu=skins,sheet,covered,proxynormals` keeps the named ones
 * (`proxynormals`: the shadow and AO cell proxies keep Float32 normals instead of 16-bit ones).
 *
 * A lost graphics context: before, three.js sent the kept pixels again on restore. A texture dropped here carries a function
 * that makes its pixels again (`regen`); `restoreCpuCopies()` (called by ContextGuard on restore) runs them and marks the
 * textures for upload, so a restore still ends with the same pictures. A texture without `regen` counts in
 * `canvasStats.released`, which makes ContextGuard ask for a reload, as for every canvas emptied on phone and low.
 */
import type * as THREE from 'three';
import { canvasStats } from './texTier';

export type CpuCopy = 'skins' | 'sheet' | 'covered' | 'proxynormals';

let kept: ReadonlySet<string> | null = null;
function keptNow(): ReadonlySet<string> {
  if (kept) return kept;
  let v: string | null = null;
  try { v = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('keepcpu') : null; } catch { v = null; }
  kept = new Set(v === null ? [] : v === '' || v === '1' || v === 'all' ? ['all'] : v.split(','));
  return kept;
}
/** True when this kind of copy is let go once the GPU has it (default); false with `?keepcpu=1` or `?keepcpu=<kind>`. */
export function dropsCpu(kind: CpuCopy): boolean { const k = keptNow(); return !k.has('all') && !k.has(kind); }
/** Tests: force the switch (`null` reads the address again). */
export function setKeepCpu(kinds: readonly string[] | null): void { kept = kinds ? new Set(kinds) : null; }

/** Counters (the `?debug=mem` overlay, probes, tests). */
export const cpuCopyStats = { dropped: 0, droppedBytes: 0, restored: 0 };

type Pixels = { data: ArrayBufferView | null };
const live = new Set<WeakRef<THREE.Texture>>();
const regens = new WeakMap<THREE.Texture, () => ArrayBufferView | null>();

/**
 * After the next upload of `tex` (a DataTexture or DataArrayTexture) its `image.data` is set to null and the texture is flagged
 * `userData.canvasReleased` (every place that asks for a re-upload already checks that flag: `texTier.canvasReleased`).
 * `regen` makes the same pixels again (lost context). Use ONLY where nothing reads or writes the pixels afterwards.
 */
export function dropDataAfterUpload(tex: THREE.Texture, regen?: () => ArrayBufferView | null): void {
  if (regen) regens.set(tex, regen);
  let known = false;
  for (const w of live) { if (w.deref() === tex) { known = true; break; } }
  if (!known) live.add(new WeakRef(tex));
  const prev = tex.onUpdate;
  tex.onUpdate = function (this: THREE.Texture) {
    const im = this.image as Pixels | undefined;
    if (im?.data) {
      cpuCopyStats.dropped++; cpuCopyStats.droppedBytes += im.data.byteLength;
      if (!regens.has(this)) canvasStats.released++; // no way back: a restored context must reload
      im.data = null;
      this.userData.canvasReleased = true;
    }
    this.onUpdate = null;
    prev?.call(this, this);
  };
}

/** True when the pixels of `tex` were let go by `dropDataAfterUpload`. */
export function dataDropped(tex: THREE.Texture): boolean { return (tex.image as Pixels | undefined)?.data === null && tex.userData.canvasReleased === true; }

/** A restored context has no textures: make the dropped pixels again and mark them for upload (they are dropped again after it). Returns how many. */
export function restoreCpuCopies(): number {
  let n = 0;
  for (const w of [...live]) {
    const tex = w.deref();
    if (!tex) { live.delete(w); continue; }
    if (!dataDropped(tex)) continue;
    const regen = regens.get(tex);
    let data: ArrayBufferView | null = null;
    try { data = regen ? regen() : null; } catch { data = null; }
    if (!data) continue;
    (tex.image as Pixels).data = data;
    tex.userData.canvasReleased = false;
    tex.needsUpdate = true;
    dropDataAfterUpload(tex);
    n++;
  }
  cpuCopyStats.restored += n;
  return n;
}

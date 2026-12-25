import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { cpuCopyStats, dataDropped, dropDataAfterUpload, dropsCpu, restoreCpuCopies, setKeepCpu } from '@/textures/cpuCopies';
import { canvasReleased, canvasStats, setTextureTier } from '@/textures/texTier';
import { FacadeSheet } from '@/textures/facadeSheet';

// what three.js does after it has sent a texture: the hook is called once with the texture
const upload = (t: THREE.Texture): void => { const f = t.onUpdate as ((x: THREE.Texture) => void) | null; f?.call(t, t); };
const pixels = (t: THREE.Texture): Uint8Array | null => (t.image as { data: Uint8Array | null }).data;

afterEach(() => { setKeepCpu(null); setTextureTier(null); });

describe('ARRAYS: pixels let go after their upload', () => {
  it('the switch: on by default, off as a whole or by name', () => {
    setKeepCpu([]); expect(dropsCpu('skins')).toBe(true); expect(dropsCpu('sheet')).toBe(true);
    setKeepCpu(['all']); expect(dropsCpu('skins')).toBe(false); expect(dropsCpu('covered')).toBe(false);
    setKeepCpu(['sheet']); expect(dropsCpu('sheet')).toBe(false); expect(dropsCpu('skins')).toBe(true);
  });

  it('a data texture keeps its pixels until the upload, then lets them go and is flagged so nobody asks for a re-upload', () => {
    const data = new Uint8Array(64).map((_, i) => i);
    const t = new THREE.DataTexture(data, 4, 4);
    const before = cpuCopyStats.dropped;
    dropDataAfterUpload(t, () => new Uint8Array(64).map((_, i) => i));
    expect(pixels(t)).toBe(data); expect(dataDropped(t)).toBe(false);
    upload(t);
    expect(pixels(t)).toBeNull(); expect(canvasReleased(t)).toBe(true); expect(dataDropped(t)).toBe(true);
    expect(t.onUpdate).toBeNull();
    expect(cpuCopyStats.dropped).toBe(before + 1);
  });

  it('a restored context gets the same pixels again, marked for upload, and they go again after it', () => {
    const make = (): Uint8Array => new Uint8Array(64).map((_, i) => (i * 7) & 255);
    const t = new THREE.DataTexture(make(), 4, 4);
    const releasedBefore = canvasStats.released;
    dropDataAfterUpload(t, make);
    upload(t);
    expect(canvasStats.released).toBe(releasedBefore); // it can be made again: no reload is asked for
    const v = t.version;
    expect(restoreCpuCopies()).toBeGreaterThanOrEqual(1);
    expect([...pixels(t)!]).toEqual([...make()]);
    expect(canvasReleased(t)).toBe(false); expect(t.version).toBeGreaterThan(v);
    upload(t);
    expect(pixels(t)).toBeNull();
    expect(restoreCpuCopies()).toBeGreaterThanOrEqual(1); // and a second loss
    expect([...pixels(t)!]).toEqual([...make()]);
  });

  it('a texture that cannot be made again counts as released, so a restored context asks for a reload', () => {
    const t = new THREE.DataTexture(new Uint8Array(16), 2, 2);
    const releasedBefore = canvasStats.released;
    dropDataAfterUpload(t);
    upload(t);
    expect(canvasStats.released).toBe(releasedBefore + 1);
  });

  it('a hook that was there before still runs', () => {
    const t = new THREE.DataTexture(new Uint8Array(16), 2, 2);
    let ran = 0; t.onUpdate = () => { ran++; };
    dropDataAfterUpload(t, () => new Uint8Array(16));
    upload(t);
    expect(ran).toBe(1); expect(pixels(t)).toBeNull();
  });
});

describe('ARRAYS: the wall sheet on medium and high', () => {
  const layer = () => new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const arrays = (s: FacadeSheet): THREE.DataArrayTexture[] => { const u = s as unknown as { colour: THREE.DataArrayTexture; nr: THREE.DataArrayTexture | null }; return u.nr ? [u.colour, u.nr] : [u.colour]; };

  it('lets its two arrays go after each upload and makes the same bytes again at the next refresh', () => {
    setTextureTier('medium'); setKeepCpu([]);
    const s = new FacadeSheet(layer, 4);
    s.refresh();
    const first = arrays(s).map((t) => pixels(t)!.slice());
    expect(first.length).toBe(2);
    for (const t of arrays(s)) upload(t);
    for (const t of arrays(s)) expect(pixels(t)).toBeNull();
    s.refresh(); // a late photo set, a mod
    arrays(s).forEach((t, i) => { const d = pixels(t)!; expect(d.length).toBe(first[i].length); let same = true; for (let k = 0; k < d.length; k += 4099) if (d[k] !== first[i][k]) same = false; expect(same).toBe(true); expect(canvasReleased(t)).toBe(false); });
    for (const t of arrays(s)) upload(t);
    for (const t of arrays(s)) expect(pixels(t)).toBeNull();
    // a restored context: the sheet is read again
    expect(restoreCpuCopies()).toBeGreaterThanOrEqual(1);
    for (const t of arrays(s)) expect(pixels(t)).not.toBeNull();
    s.dispose();
  });

  it('keeps them with ?keepcpu=sheet, as before round 10', () => {
    setTextureTier('medium'); setKeepCpu(['sheet']);
    const s = new FacadeSheet(layer, 4);
    s.refresh(); s.finalize();
    for (const t of arrays(s)) { upload(t); expect(pixels(t)).not.toBeNull(); }
    s.dispose();
  });

  it('low is unchanged: pixels go only after finalize, and a later refresh does nothing', () => {
    setTextureTier('low'); setKeepCpu([]);
    const s = new FacadeSheet(layer, 4);
    s.refresh();
    for (const t of arrays(s)) { upload(t); expect(pixels(t)).not.toBeNull(); }
    s.finalize();
    for (const t of arrays(s)) { upload(t); expect(pixels(t)).toBeNull(); }
    s.refresh();
    for (const t of arrays(s)) expect(pixels(t)).toBeNull();
    s.dispose();
  });
});

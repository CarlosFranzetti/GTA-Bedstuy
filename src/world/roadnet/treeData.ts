/**
 * TREES3: where the street trees really stand (REAL PATH ONLY). `public/data/real/trees.bin` is written by
 * scripts/fetch-tree-points.mjs from NYC Parks "Forestry Tree Points" (NYC Open Data) and fetched once here; it is never
 * imported, so the single-file build does not contain it (there, and in node tests, the loader returns null and propsReal.ts
 * keeps its every-12-metres rule).
 */

export interface TreeData {
  count: number;
  /** grid metres, REAL_FRAME */
  x: Float32Array;
  z: Float32Array;
  /** trunk diameter at breast height, inches (steps of 3) */
  dbhIn: Uint8Array;
  /** 0 other, 1 plane, 2 honey locust, 3 pear, 4 oak, 5 maple, 6 ginkgo, 7 linden, 8 small ornamental, 9 deciduous conifer */
  species: Uint8Array;
}

export function decodeTreeData(buf: ArrayBuffer): TreeData | null {
  if (buf.byteLength < 8) return null;
  const v = new DataView(buf);
  if (v.getUint32(0, false) !== 0x54524531) return null; // 'TRE1'
  const count = v.getUint32(4, true);
  if (buf.byteLength !== 8 + count * 5) return null;
  const x = new Float32Array(count), z = new Float32Array(count), dbhIn = new Uint8Array(count), species = new Uint8Array(count);
  for (let i = 0, o = 8; i < count; i++, o += 5) {
    x[i] = v.getInt16(o, true) / 4;
    z[i] = v.getInt16(o + 2, true) / 4;
    const s = v.getUint8(o + 4);
    dbhIn[i] = (s >> 4) * 3;
    species[i] = s & 15;
  }
  return { count, x, z, dbhIn, species };
}

let cached: Promise<TreeData | null> | null = null;
/** One fetch per page; null when the file is absent or malformed. */
export function loadTreeData(fetcher: typeof fetch | undefined = typeof fetch === 'function' ? fetch : undefined, baseUrl?: string): Promise<TreeData | null> {
  if (cached) return cached;
  if (!fetcher) return Promise.resolve(null);
  const base = baseUrl ?? (() => { try { return (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/'; } catch { return '/'; } })();
  cached = (async () => {
    try {
      const r = await fetcher(`${base}data/real/trees.bin`);
      return r.ok ? decodeTreeData(await r.arrayBuffer()) : null;
    } catch { return null; }
  })();
  return cached;
}
export function resetTreeDataCache(): void { cached = null; }

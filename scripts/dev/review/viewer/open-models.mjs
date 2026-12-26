// node scripts/dev/review/viewer/open-models.mjs <folder of <key>/<key>.glb> <out dir> <key>...   Writes open-<key>.glb, small enough for a phone.
// Plate and badge parts are taken out (they carry real and film references: docs/swarm/tasks/HUNTCARS.md). The author and licence stay inside the file.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, quantize, textureCompress } from '@gltf-transform/functions'; import sharp from 'sharp';
const [src, out, ...keys] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const k of keys) {
  const doc = await io.read(`${src}/${k}/${k}.glb`), root = doc.getRoot();
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) if (/numberplate|badge/i.test((p.getMaterial()?.getName() ?? '') + m.getName())) m.removePrimitive(p);
  for (const n of root.listNodes()) if (/numberplate|badge/i.test(n.getName())) n.setMesh(null);
  for (const m of root.listMaterials()) { m.setNormalTexture(null); m.setOcclusionTexture(null); }
  await doc.transform(dedup(), prune(), weld(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 72 }), quantize(), prune());
  await io.write(`${out}/open-${k}.glb`, doc); console.log(k, root.getAsset().extras?.license);
}

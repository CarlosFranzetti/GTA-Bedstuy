import { readFileSync, readdirSync } from 'node:fs';
globalThis.self = globalThis.window = globalThis;
const THREE = await import('three'); const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); };
const [src, ...names] = process.argv.slice(2);
for (const name of names) {
  const b = readFileSync(`${src}/${name}/Export/${name}.fbx`); const root = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); root.updateMatrixWorld(true);
  root.traverse((m) => { if (!m.isSkinnedMesh) return; const g = m.geometry, mats = [m.material].flat();
    if (process.env.BONES) console.log(m.skeleton.bones.map((x) => x.name).join(' '));
    for (const gr of g.groups.length ? g.groups : [{ start: 0, count: g.attributes.position.count, materialIndex: 0 }]) {
      let au = 0, a3 = 0, mnu = 9, mxu = -9; const P = g.attributes.position, U = g.attributes.uv; const v = [0, 1, 2].map(() => new THREE.Vector3());
      for (let k = gr.start; k < gr.start + gr.count; k += 3) { v.forEach((q, c) => q.fromBufferAttribute(P, k + c).applyMatrix4(m.matrixWorld)); a3 += v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).length() / 2;
        const u = [0, 1, 2].map((c) => [U.getX(k + c), U.getY(k + c)]); au += Math.abs((u[1][0] - u[0][0]) * (u[2][1] - u[0][1]) - (u[2][0] - u[0][0]) * (u[1][1] - u[0][1])) / 2; for (const q of u) { mnu = Math.min(mnu, ...q); mxu = Math.max(mxu, ...q); } }
      console.log(name, m.name, mats[gr.materialIndex]?.name, 'tris', gr.count / 3, 'uvarea', au.toFixed(3), 'texels/unit@1024', (1024 * Math.sqrt(au / a3)).toFixed(3), 'uv', mnu.toFixed(2), mxu.toFixed(2)); } });
}

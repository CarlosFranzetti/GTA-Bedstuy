// PICFIX: near people are drawn into the AO depth buffer as themselves (a copy of their skinned mesh), far ones as the stand-in figure.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { PERSON_REAL_M, PERSON_REAL_MAX, RenderProxies, personProxy } from '@/render/AoProxy';

function person(): { root: THREE.Group; body: THREE.SkinnedMesh; far: THREE.SkinnedMesh } {
  const root = new THREE.Group(), bone = new THREE.Bone();
  root.add(bone);
  const skeleton = new THREE.Skeleton([bone]);
  const mk = (): THREE.SkinnedMesh => {
    const g = new THREE.BoxGeometry(0.4, 1.7, 0.3);
    const n = g.getAttribute('position').count;
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 === 0 ? 1 : 0)), 4));
    const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial());
    m.bind(skeleton);
    return m;
  };
  const body = mk(), far = mk();
  far.visible = false;
  root.add(body, far);
  return { root, body, far };
}
const hulls = (p: RenderProxies): number => (p.ao.children.find((c) => c.name === 'hull:capsule') as THREE.InstancedMesh).count;
const copies = (p: RenderProxies): THREE.SkinnedMesh[] => (p.ao.getObjectByName('ao-people')?.children ?? []) as THREE.SkinnedMesh[];
function make(active = true): RenderProxies {
  const p = new RenderProxies();
  p.addHull('capsule', personProxy(), false);
  p.attachToPipeline(active ? { gtao: { scene: new THREE.Scene() } } : { gtao: null });
  return p;
}

describe('people in the AO depth buffer', () => {
  it('a near person is copied (visible meshes only), a far one is the stand-in', () => {
    const p = make(), a = person(), b = person();
    p.beginFrame();
    p.addPerson(a.root, 3, 0, 0, 0);
    p.addPerson(b.root, PERSON_REAL_M + 1, 0, 0, 0);
    p.endFrame();
    expect(p.realPeople).toBe(1);
    expect(hulls(p)).toBe(1);
    const c = copies(p);
    expect(c.length).toBe(1);
    expect(c[0].visible).toBe(true);
    expect(c[0].geometry).toBe(a.body.geometry);   // shared: no new buffers
    expect(c[0].skeleton).toBe(a.body.skeleton);
  });

  it('follows the original at draw time and hides when the person is not sent', () => {
    const p = make(), a = person();
    p.beginFrame(); p.addPerson(a.root, 1, 0, 0, 0); p.endFrame();
    a.root.position.set(5, 0, 7); a.root.updateMatrixWorld(true);
    p.ao.onBeforeRender(null as never, p.ao, new THREE.PerspectiveCamera(), null as never, null as never, null as never);
    const c = copies(p)[0];
    expect(c.matrixWorld.elements[12]).toBe(5);
    expect(c.matrixWorld.elements[14]).toBe(7);
    expect(c.bindMatrixInverse.equals(a.body.bindMatrixInverse)).toBe(true);
    p.ao.updateMatrixWorld(true); // the AO scene's own update must not move the copy
    expect(c.matrixWorld.elements[12]).toBe(5);
    p.beginFrame(); p.endFrame();
    expect(c.visible).toBe(false);
    // the level of detail changed: the other mesh is the visible one now
    a.body.visible = false; a.far.visible = true;
    p.beginFrame(); p.addPerson(a.root, 1, 0, 0, 0); p.endFrame();
    expect(copies(p).filter((m) => m.visible).map((m) => m.geometry)).toEqual([a.far.geometry]);
  });

  it('never more than the cap, and none without an AO pass', () => {
    const p = make();
    p.beginFrame();
    for (let i = 0; i < PERSON_REAL_MAX + 3; i++) p.addPerson(person().root, 1, i * 0.5, 0, 0);
    p.endFrame();
    expect(p.realPeople).toBe(PERSON_REAL_MAX);
    expect(hulls(p)).toBe(3);
    const q = make(false);
    q.beginFrame(); q.addPerson(person().root, 1, 0, 0, 0); q.endFrame();
    expect(q.realPeople).toBe(0);
    expect(hulls(q)).toBe(1);
    expect(q.peopleCopies).toBe(0);
  });

  it('a hidden person has no copy, and copies of people who left are dropped', () => {
    const p = make(), a = person(), gone = person();
    gone.root.visible = false;
    p.beginFrame(); p.addPerson(gone.root, 1, 0, 0, 0); p.addPerson(a.root, 1, 0, 0, 0); p.endFrame();
    expect(p.realPeople).toBe(1);
    expect(hulls(p)).toBe(1);
    expect(p.peopleCopies).toBe(1);
    for (let i = 0; i < 320; i++) { p.beginFrame(); p.endFrame(); }
    expect(p.peopleCopies).toBe(0);
    expect(copies(p).length).toBe(0);
  });
});

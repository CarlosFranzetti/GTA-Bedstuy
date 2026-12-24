/**
 * CARFIRE: draws the smoke, flames, blast, debris and scorch marks of `CarFireSim` (src/entities/vehicleFire.ts).
 * Four draw calls however many cars burn: one instanced smoke mesh (normal blending), one instanced fire mesh (additive: flames,
 * fireball, flash), one instanced debris mesh, one instanced scorch mesh; plus at most ONE point light, only on medium and high,
 * added the first time something burns (a one-off shader build) and kept at zero when nothing does. Everything is made in code:
 * a canvas puff texture, no files. Particle counts are capped per tier (`FIRE_CAPS`); when a pool is full the oldest is reused.
 */
import * as THREE from 'three';
import { groundAt } from '@/world/Ground';
import { FIRE_CAPS, type FireFx, type FireTier } from '@/entities/vehicleFire';

const GRAV = 14;

function puffTexture(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const blob = (x: number, y: number, r: number, a: number): void => {
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(0.55, `rgba(255,255,255,${a * 0.45})`); q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  };
  blob(32, 32, 27, 0.9);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.4; blob(32 + Math.cos(a) * 12, 32 + Math.sin(a) * 12, 13 + (i % 3) * 3, 0.55); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function blotchTexture(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const q = g.createRadialGradient(32, 32, 4, 32, 32, 31);
  q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.6, 'rgba(255,255,255,0.8)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 12; i++) { const a = i * 0.53 + 0.2, r = 14 + (i * 7) % 12, x = 32 + Math.cos(a) * r, y = 32 + Math.sin(a) * r, k = g.createRadialGradient(x, y, 0, x, y, 9); k.addColorStop(0, 'rgba(255,255,255,0.55)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A pool of billboard particles with a ring for ordinary ones and a small reserved ring for the blast. */
class Pool {
  readonly n: number;
  readonly pos: Float32Array; readonly vel: Float32Array;
  readonly age: Float32Array; readonly life: Float32Array;
  readonly s0: Float32Array; readonly s1: Float32Array; readonly rot: Float32Array; readonly rotV: Float32Array;
  readonly c0: Float32Array; readonly c1: Float32Array; readonly a0: Float32Array;
  readonly drag: Float32Array; readonly buoy: Float32Array; readonly wind: Float32Array;
  private head = 0; private headB = 0;
  constructor(readonly cap: number, readonly reserve: number) {
    this.n = cap;
    this.pos = new Float32Array(cap * 3); this.vel = new Float32Array(cap * 3);
    this.age = new Float32Array(cap).fill(1); this.life = new Float32Array(cap).fill(1);
    this.s0 = new Float32Array(cap); this.s1 = new Float32Array(cap); this.rot = new Float32Array(cap); this.rotV = new Float32Array(cap);
    this.c0 = new Float32Array(cap * 3); this.c1 = new Float32Array(cap * 3); this.a0 = new Float32Array(cap);
    this.drag = new Float32Array(cap); this.buoy = new Float32Array(cap); this.wind = new Float32Array(cap);
  }
  slot(blast: boolean): number {
    const free = this.cap - this.reserve;
    if (blast && this.reserve > 0) { const i = free + (this.headB++ % this.reserve); return i; }
    return this.head++ % Math.max(1, free);
  }
  live(): number { let c = 0; for (let i = 0; i < this.cap; i++) if (this.age[i] < this.life[i]) c++; return c; }
}

const VERT = /* glsl */ `
attribute vec3 aPos; attribute vec4 aCol; attribute vec2 aSR;
varying vec2 vUv; varying vec4 vCol;
void main() {
  vUv = uv; vCol = aCol;
  vec4 mv = viewMatrix * vec4(aPos, 1.0);
  float c = cos(aSR.y), s = sin(aSR.y);
  vec2 q = position.xy * aSR.x;
  mv.xy += vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */ `
uniform sampler2D map; varying vec2 vUv; varying vec4 vCol;
void main() {
  float a = texture2D(map, vUv).a * vCol.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vCol.rgb, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

class Billboards {
  readonly mesh: THREE.Mesh;
  private readonly aPos: THREE.InstancedBufferAttribute; private readonly aCol: THREE.InstancedBufferAttribute; private readonly aSR: THREE.InstancedBufferAttribute;
  private readonly geo = new THREE.InstancedBufferGeometry();
  readonly mat: THREE.ShaderMaterial;
  constructor(readonly pool: Pool, map: THREE.Texture, additive: boolean, name: string) {
    const quad = new THREE.PlaneGeometry(1, 1);
    this.geo.index = quad.index; this.geo.setAttribute('position', quad.getAttribute('position')); this.geo.setAttribute('uv', quad.getAttribute('uv'));
    const n = pool.cap;
    this.aPos = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.aPos.setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.aCol.setUsage(THREE.DynamicDrawUsage);
    this.aSR = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); this.aSR.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('aPos', this.aPos); this.geo.setAttribute('aCol', this.aCol); this.geo.setAttribute('aSR', this.aSR);
    this.geo.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { map: { value: map } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.name = name; this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 6 : 5;
  }
  step(dt: number, wx: number, wz: number): void {
    const p = this.pool;
    let k = 0;
    const pa = this.aPos.array as Float32Array, ca = this.aCol.array as Float32Array, sa = this.aSR.array as Float32Array;
    for (let i = 0; i < p.cap; i++) {
      if (p.age[i] >= p.life[i]) continue;
      p.age[i] += dt;
      const t = p.age[i] / p.life[i];
      if (t >= 1) continue;
      const i3 = i * 3;
      const d = Math.exp(-p.drag[i] * dt);
      p.vel[i3] = p.vel[i3] * d + wx * p.wind[i] * dt; p.vel[i3 + 2] = p.vel[i3 + 2] * d + wz * p.wind[i] * dt; p.vel[i3 + 1] = p.vel[i3 + 1] * d + p.buoy[i] * dt;
      p.pos[i3] += p.vel[i3] * dt; p.pos[i3 + 1] += p.vel[i3 + 1] * dt; p.pos[i3 + 2] += p.vel[i3 + 2] * dt;
      p.rot[i] += p.rotV[i] * dt;
      const o3 = k * 3, o4 = k * 4, o2 = k * 2;
      pa[o3] = p.pos[i3]; pa[o3 + 1] = p.pos[i3 + 1]; pa[o3 + 2] = p.pos[i3 + 2];
      const e = 1 - (1 - t) * (1 - t); // fast then slow growth
      sa[o2] = p.s0[i] + (p.s1[i] - p.s0[i]) * e; sa[o2 + 1] = p.rot[i];
      for (let c = 0; c < 3; c++) ca[o4 + c] = p.c0[i3 + c] + (p.c1[i3 + c] - p.c0[i3 + c]) * t;
      ca[o4 + 3] = p.a0[i] * Math.min(1, t * 8) * (1 - t) * (1 - t * 0.3);
      k++;
    }
    this.geo.instanceCount = k;
    this.aPos.needsUpdate = this.aCol.needsUpdate = this.aSR.needsUpdate = true;
  }
  dispose(): void { this.geo.dispose(); this.mat.dispose(); }
}

interface Chip { x: number; y: number; z: number; vx: number; vy: number; vz: number; rx: number; ry: number; rz: number; wx: number; wy: number; wz: number; sx: number; sy: number; sz: number; age: number; life: number }

export class VehicleFireView implements FireFx {
  readonly root = new THREE.Group();
  private readonly caps: (typeof FIRE_CAPS)[FireTier];
  private readonly smoke_: Billboards; private readonly fire_: Billboards;
  private readonly chips: Chip[] = []; private readonly chipMesh: THREE.InstancedMesh;
  private readonly marks: { x: number; z: number; r: number; rot: number; age: number; life: number }[] = [];
  private readonly markMesh: THREE.InstancedMesh | null; private readonly markAlpha: THREE.InstancedBufferAttribute | null;
  private lamp: THREE.PointLight | null = null;
  private lightK = 0; private lightTarget = 0; private kick = 0;
  private readonly textures: THREE.Texture[] = [];
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(); private readonly p = new THREE.Vector3(); private readonly s = new THREE.Vector3();
  private readonly qFlat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  private readonly zAxis = new THREE.Vector3(0, 0, 1);

  constructor(scene: THREE.Object3D, readonly tier: FireTier) {
    this.caps = FIRE_CAPS[tier];
    this.root.name = 'vehicleFire';
    const puff = puffTexture(), blot = blotchTexture(); this.textures.push(puff, blot);
    this.smoke_ = new Billboards(new Pool(this.caps.smoke, Math.round(this.caps.smoke * 0.15)), puff, false, 'fireSmoke');
    this.fire_ = new Billboards(new Pool(this.caps.fire, Math.round(this.caps.fire * 0.25)), puff, true, 'fireFlames');
    this.root.add(this.smoke_.mesh, this.fire_.mesh);
    const chipGeo = new THREE.BoxGeometry(1, 1, 1);
    this.chipMesh = new THREE.InstancedMesh(chipGeo, new THREE.MeshLambertMaterial({ color: 0x2a2623 }), this.caps.debris);
    this.chipMesh.name = 'fireDebris'; this.chipMesh.count = 0; this.chipMesh.frustumCulled = false;
    this.chipMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.root.add(this.chipMesh);
    if (this.caps.scorch > 0) {
      const geo = new THREE.PlaneGeometry(1, 1);
      this.markAlpha = new THREE.InstancedBufferAttribute(new Float32Array(this.caps.scorch), 1); this.markAlpha.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aAlpha', this.markAlpha);
      const mat = new THREE.MeshBasicMaterial({ map: blot, color: 0x050505, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      mat.onBeforeCompile = (sh): void => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAlpha;\nvarying float vScorch;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvScorch = aAlpha;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vScorch;').replace('#include <dithering_fragment>', 'gl_FragColor.a *= vScorch;\n#include <dithering_fragment>');
      };
      this.markMesh = new THREE.InstancedMesh(geo, mat, this.caps.scorch);
      this.markMesh.name = 'fireScorch'; this.markMesh.count = 0; this.markMesh.frustumCulled = false; this.markMesh.renderOrder = 1;
      this.markMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.root.add(this.markMesh);
    } else { this.markMesh = null; this.markAlpha = null; }
    // Lit from the start at intensity 0: adding a light later changes the light count, and every lit material's shader is then rebuilt at once.
    if (this.caps.light) { this.lamp = new THREE.PointLight(0xff7a2a, 0, 16, 2); this.lamp.name = 'fireLight'; this.root.add(this.lamp); }
    scene.add(this.root);
  }

  // ------------------------------------------------------------------ FireFx
  smoke(x: number, y: number, z: number, level: number, wx: number, wz: number): void {
    const P = this.smoke_.pool, i = P.slot(false), i3 = i * 3;
    const dark = 0.78 - 0.7 * level; // light grey wisp to near black
    P.pos[i3] = x; P.pos[i3 + 1] = y; P.pos[i3 + 2] = z;
    P.vel[i3] = (Math.random() - 0.5) * 0.6; P.vel[i3 + 1] = 1.1 + level * 1.6 + Math.random() * 0.8; P.vel[i3 + 2] = (Math.random() - 0.5) * 0.6;
    P.age[i] = 0; P.life[i] = 2.2 + 1.8 * level + Math.random() * 1.2;
    P.s0[i] = 0.35 + 0.25 * level; P.s1[i] = 1.4 + 1.9 * level + Math.random() * 0.6;
    P.rot[i] = Math.random() * 6.28; P.rotV[i] = (Math.random() - 0.5) * 0.8;
    P.c0[i3] = P.c0[i3 + 1] = P.c0[i3 + 2] = dark; P.c1[i3] = P.c1[i3 + 1] = P.c1[i3 + 2] = dark * 0.8;
    P.a0[i] = 0.22 + 0.62 * level; P.drag[i] = 0.5; P.buoy[i] = 0.5 + 0.4 * level; P.wind[i] = 0.9;
    void wx; void wz;
  }
  flame(x: number, y: number, z: number, size: number): void {
    const P = this.fire_.pool, i = P.slot(false), i3 = i * 3;
    P.pos[i3] = x; P.pos[i3 + 1] = y; P.pos[i3 + 2] = z;
    P.vel[i3] = (Math.random() - 0.5) * 0.8; P.vel[i3 + 1] = 1.6 + Math.random() * 1.6; P.vel[i3 + 2] = (Math.random() - 0.5) * 0.8;
    P.age[i] = 0; P.life[i] = 0.45 + Math.random() * 0.4;
    P.s0[i] = size * 1.2; P.s1[i] = size * 0.4;
    P.rot[i] = Math.random() * 6.28; P.rotV[i] = (Math.random() - 0.5) * 3;
    P.c0[i3] = 1.35; P.c0[i3 + 1] = 0.55; P.c0[i3 + 2] = 0.07; P.c1[i3] = 0.9; P.c1[i3 + 1] = 0.14; P.c1[i3 + 2] = 0.02;
    P.a0[i] = 0.95; P.drag[i] = 1.2; P.buoy[i] = 3; P.wind[i] = 0.5;
  }
  blast(x: number, z: number, size: number): void {
    const gy = groundAt(x, z);
    const F = this.fire_.pool, S = this.smoke_.pool;
    const put = (P: Pool, px: number, py: number, pz: number, vx: number, vy: number, vz: number, life: number, s0: number, s1: number, c0: number[], c1: number[], a: number, drag: number, buoy: number, w: number): void => {
      const i = P.slot(true), i3 = i * 3;
      P.pos[i3] = px; P.pos[i3 + 1] = py; P.pos[i3 + 2] = pz; P.vel[i3] = vx; P.vel[i3 + 1] = vy; P.vel[i3 + 2] = vz;
      P.age[i] = 0; P.life[i] = life; P.s0[i] = s0; P.s1[i] = s1; P.rot[i] = Math.random() * 6.28; P.rotV[i] = (Math.random() - 0.5) * 2;
      P.c0[i3] = c0[0]; P.c0[i3 + 1] = c0[1]; P.c0[i3 + 2] = c0[2]; P.c1[i3] = c1[0]; P.c1[i3 + 1] = c1[1]; P.c1[i3 + 2] = c1[2];
      P.a0[i] = a; P.drag[i] = drag; P.buoy[i] = buoy; P.wind[i] = w;
    };
    // the flash: one big white-yellow sprite for a few frames
    put(F, x, gy + 1.0, z, 0, 0, 0, 0.09, size * 0.7, size * 1.8, [1.6, 1.3, 0.8], [1.2, 0.7, 0.2], 0.6, 0, 0, 0);
    // the fireball: sprites flung outward and up, growing, fading from yellow to dull red
    const n = Math.max(5, Math.round(F.reserve * 0.7));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283 + Math.random() * 0.5, sp = 2 + Math.random() * 5.5, up = 2 + Math.random() * 6;
      put(F, x + Math.cos(a) * 0.5, gy + 0.9 + Math.random() * 0.6, z + Math.sin(a) * 0.5, Math.cos(a) * sp, up, Math.sin(a) * sp, 0.65 + Math.random() * 0.5, size * 0.4, size * (0.8 + Math.random() * 0.5), [1.5, 0.7, 0.14], [0.4, 0.06, 0.015], 0.55, 1.4, 1.5, 0.2);
    }
    // black smoke after it
    const m = Math.max(4, Math.round(S.reserve * 0.8));
    for (let k = 0; k < m; k++) {
      const a = Math.random() * 6.283, sp = Math.random() * 2.5;
      put(S, x, gy + 1.2, z, Math.cos(a) * sp, 3 + Math.random() * 3, Math.sin(a) * sp, 3.5 + Math.random() * 2.5, size * 0.5, size * (1.2 + Math.random() * 0.8), [0.06, 0.055, 0.05], [0.16, 0.15, 0.14], 0.85, 0.6, 0.8, 0.9);
    }
    // panel bits
    const cn = Math.min(this.caps.debris, 6 + Math.round(this.caps.debris * 0.3));
    for (let k = 0; k < cn; k++) {
      const a = Math.random() * 6.283, sp = 3 + Math.random() * 6;
      const c: Chip = { x: x + Math.cos(a) * 0.6, y: gy + 0.9, z: z + Math.sin(a) * 0.6, vx: Math.cos(a) * sp, vy: 7 + Math.random() * 7, vz: Math.sin(a) * sp, rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6, wx: (Math.random() - 0.5) * 14, wy: (Math.random() - 0.5) * 14, wz: (Math.random() - 0.5) * 14, sx: 0.25 + Math.random() * 0.35, sy: 0.03 + Math.random() * 0.03, sz: 0.2 + Math.random() * 0.3, age: 0, life: 5 + Math.random() * 2 };
      if (this.chips.length >= this.caps.debris) this.chips.shift();
      this.chips.push(c);
    }
    // scorch mark on the road
    if (this.markMesh) {
      if (this.marks.length >= this.caps.scorch) this.marks.shift();
      this.marks.push({ x, z, r: size * 0.75, rot: Math.random() * 6.28, age: 0, life: 90 });
    }
    this.kick = 1;
  }
  light(x: number, y: number, z: number, k: number): void {
    if (!this.lamp) return;
    this.lamp.position.set(x, y + 0.5, z);
    this.lightTarget = k;
  }
  noLight(): void { this.lightTarget = 0; }

  // ------------------------------------------------------------------ frame
  /** wind in m/s (world x, z) */
  update(dt: number, wind: { x: number; z: number } = { x: 0, z: 0 }): void {
    dt = Math.min(0.1, Math.max(0, dt));
    this.smoke_.step(dt, wind.x, wind.z);
    this.fire_.step(dt, wind.x * 0.4, wind.z * 0.4);
    // debris: ballistic, bounces and settles, shrinks away at the end
    let k = 0;
    for (let i = this.chips.length - 1; i >= 0; i--) { if ((this.chips[i].age += dt) >= this.chips[i].life) this.chips.splice(i, 1); }
    for (const c of this.chips) {
      c.vy -= GRAV * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      const gy = groundAt(c.x, c.z) + 0.05;
      if (c.y < gy) { c.y = gy; if (c.vy < -1) { c.vy *= -0.3; c.vx *= 0.6; c.vz *= 0.6; c.wx *= 0.5; c.wy *= 0.5; c.wz *= 0.5; } else { c.vy = 0; c.vx *= 0.9; c.vz *= 0.9; c.wx *= 0.8; c.wy *= 0.8; c.wz *= 0.8; } }
      c.rx += c.wx * dt; c.ry += c.wy * dt; c.rz += c.wz * dt;
      const sh = Math.min(1, (c.life - c.age) * 2);
      this.e.set(c.rx, c.ry, c.rz); this.q.setFromEuler(this.e);
      this.p.set(c.x, c.y, c.z); this.s.set(c.sx * sh, c.sy * sh, c.sz * sh);
      this.m.compose(this.p, this.q, this.s); this.chipMesh.setMatrixAt(k++, this.m);
    }
    this.chipMesh.count = k; this.chipMesh.instanceMatrix.needsUpdate = true; this.chipMesh.visible = k > 0;
    // scorch
    if (this.markMesh && this.markAlpha) {
      for (let i = this.marks.length - 1; i >= 0; i--) { if ((this.marks[i].age += dt) >= this.marks[i].life) this.marks.splice(i, 1); }
      this.marks.forEach((mk, j) => {
        const f = 1 - mk.age / mk.life, a = Math.min(1, f / 0.4) * 0.82 * Math.min(1, mk.age * 6);
        this.e.set(0, 0, mk.rot); this.q.copy(this.qFlat).multiply(new THREE.Quaternion().setFromAxisAngle(this.zAxis, mk.rot));
        this.p.set(mk.x, groundAt(mk.x, mk.z) + 0.035, mk.z); this.s.set(mk.r * 2, mk.r * 2, 1);
        this.m.compose(this.p, this.q, this.s); this.markMesh!.setMatrixAt(j, this.m); this.markAlpha!.setX(j, a);
      });
      this.markMesh.count = this.marks.length; this.markMesh.visible = this.marks.length > 0;
      this.markMesh.instanceMatrix.needsUpdate = true; this.markAlpha.needsUpdate = true;
    }
    // light
    this.kick = Math.max(0, this.kick - dt * 1.4);
    if (this.lamp) {
      this.lightK += (this.lightTarget - this.lightK) * Math.min(1, dt * 12);
      this.lamp.intensity = 38 * this.lightK + 220 * this.kick * this.kick;
    }
  }

  /** counts for tests and stats */
  counts(): { smoke: number; fire: number; debris: number; scorch: number; lightOn: boolean } {
    return { smoke: this.smoke_.pool.live(), fire: this.fire_.pool.live(), debris: this.chips.length, scorch: this.marks.length, lightOn: !!this.lamp && this.lamp.intensity > 0.5 };
  }
  /** draw calls this system adds when something is alive */
  drawCalls(): number { return (this.smoke_.mesh.visible && (this.smoke_.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount > 0 ? 1 : 0) + ((this.fire_.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount > 0 ? 1 : 0) + (this.chipMesh.visible ? 1 : 0) + (this.markMesh?.visible ? 1 : 0); }

  dispose(): void {
    this.root.removeFromParent();
    this.smoke_.dispose(); this.fire_.dispose();
    this.chipMesh.geometry.dispose(); (this.chipMesh.material as THREE.Material).dispose();
    if (this.markMesh) { this.markMesh.geometry.dispose(); (this.markMesh.material as THREE.Material).dispose(); }
    for (const t of this.textures) t.dispose();
  }
}

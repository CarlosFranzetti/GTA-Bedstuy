/**
 * TRASH: the litter the player can see, as ONE mesh (one draw call, one material, one atlas). It is a window that travels: the
 * strips round the player are planned (litterPlan, cached), the nearest items are copied into a fixed buffer until the tier's
 * triangle cap is reached, and the whole thing is rebuilt after ten metres of walking or when the bags go out or in. Nothing
 * collides. A foot or a wheel shoves what it meets; light things stir in the wind and behind a car (vertex shader).
 */
import * as THREE from 'three';
import type { Quality } from '@/render/Shadows';
import { BIG_KINDS, LOOSE_KINDS, planStrip, type LitterGround, type LitterItem, type LitterStrip } from './litterPlan';
import { makeShape, paintLitterAtlas, type Shape } from './litterArt';
import { bagsOutNow } from './litterClock';

export interface LitterBudget { tris: number; small: number; big: number }
/** triangle cap of the mesh and how far small and big things are drawn (m). The phone draws none. */
export const LITTER_BUDGET: Record<Quality, LitterBudget> = {
  phone: { tris: 0, small: 0, big: 0 },
  low: { tris: 9_800, small: 36, big: 55 },
  medium: { tris: 24_500, small: 48, big: 85 },
  high: { tris: 24_500, small: 48, big: 85 },
};
const REBUILD_M = 10;

interface Live { item: LitterItem; dx: number; dz: number; spin: number; vx: number; vz: number; start: number }

export interface LitterSource {
  /** strips whose pavement comes within `r` m of (x, z) */
  near(x: number, z: number, r: number): LitterStrip[];
  ground: LitterGround;
  /** bumps when the streets known to the source change */
  version(): number;
}

export class LitterLayer {
  readonly mesh: THREE.Mesh | null = null;
  /** items drawn after the last rebuild */
  drawn: LitterItem[] = [];
  triangles = 0;
  private readonly budget: LitterBudget;
  private readonly plans = new Map<string, LitterItem[]>();
  private readonly moved = new Map<LitterItem, Live>();
  private readonly shapes = new Map<string, Shape>();
  private live: Live[] = [];
  private readonly uniforms = { uLitterTime: { value: 0 }, uLitterMover: { value: new THREE.Vector3() } };
  private at = { x: Infinity, z: Infinity };
  private bags = false;
  private seen = -1;
  private last = { x: 0, z: 0 };

  constructor(private readonly source: LitterSource, tier: Quality) {
    this.budget = LITTER_BUDGET[tier];
    if (!this.budget.tris) return;
    const n = this.budget.tris * 3;
    const g = new THREE.BufferGeometry();
    const dyn = (arr: Float32Array | Uint8Array, size: number, norm = false): THREE.BufferAttribute => new THREE.BufferAttribute(arr, size, norm).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', dyn(new Float32Array(n * 3), 3));
    g.setAttribute('normal', dyn(new Float32Array(n * 3), 3));
    g.setAttribute('uv', dyn(new Float32Array(n * 2), 2));
    g.setAttribute('color', dyn(new Uint8Array(n * 4), 4, true));
    g.setAttribute('sway', dyn(new Float32Array(n), 1));
    g.setDrawRange(0, 0);
    const atlas = paintLitterAtlas();
    const map = atlas ? new THREE.CanvasTexture(atlas) : null;
    if (map) { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; }
    const m = new THREE.MeshStandardMaterial({ name: 'litter', map, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.66, metalness: 0.02 });
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float sway;\nuniform float uLitterTime;\nuniform vec3 uLitterMover;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        if ( sway > 0.0 ) {
          float gust = max( 0.0, sin( uLitterTime * 0.7 + position.x * 0.13 + position.z * 0.17 ) );
          transformed.x += sway * gust * 0.035 * sin( uLitterTime * 5.0 + position.z * 9.0 );
          transformed.y += sway * gust * 0.02 * abs( sin( uLitterTime * 6.3 + position.x * 7.0 ) );
          vec2 away = position.xz - uLitterMover.xy;
          float k = sway * uLitterMover.z * max( 0.0, 1.0 - length( away ) / 5.0 );
          transformed.xz += normalize( away + 0.001 ) * k * 0.3;
          transformed.y += k * 0.16 * abs( sin( uLitterTime * 11.0 + position.x * 5.0 ) );
        }`);
    };
    m.customProgramCacheKey = () => 'litter1';
    const mesh = new THREE.Mesh(g, m);
    mesh.name = 'props:litter';
    mesh.frustumCulled = false; // always round the player; one draw
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.userData.castByProxy = true; // keeps Shadows.ts's traverse from switching casting back on (a shadow draw and its triangles)
    this.mesh = mesh;
  }

  /** drop the cached plans (the streets or what stands on them changed) */
  forget(): void { this.plans.clear(); this.moved.clear(); this.seen = -1; }

  update(dt: number, px: number, pz: number): void {
    if (!this.mesh) return;
    const speed = dt > 1e-4 ? Math.hypot(px - this.last.x, pz - this.last.z) / dt : 0;
    const vx = dt > 1e-4 ? (px - this.last.x) / dt : 0, vz = dt > 1e-4 ? (pz - this.last.z) / dt : 0;
    this.last = { x: px, z: pz };
    const fast = speed > 6 && speed < 60; // faster than a runner: taken for a car (a jump across the map is neither)
    this.uniforms.uLitterTime.value = (this.uniforms.uLitterTime.value + dt) % 3600;
    const mover = this.uniforms.uLitterMover.value;
    mover.set(px, pz, Math.max(mover.z * Math.exp(-dt * 2.5), fast ? Math.min(1, speed / 12) : 0));
    const bags = bagsOutNow(), version = this.source.version();
    if (bags !== this.bags || version !== this.seen || Math.hypot(px - this.at.x, pz - this.at.z) > REBUILD_M) {
      this.bags = bags;
      this.seen = version;
      this.rebuild(px, pz);
    }
    if (speed > 0.3 && speed < 60) this.shove(px, pz, fast ? 1.5 : 0.55, vx, vz, speed);
    this.slide(dt);
  }

  rebuild(px: number, pz: number): void {
    if (!this.mesh) return;
    this.at = { x: px, z: pz };
    const b = this.budget;
    const strips = this.source.near(px, pz, b.big);
    const bagsNow = this.bags = bagsOutNow();
    const found: Array<{ it: LitterItem; d: number }> = [];
    for (const s of strips) {
      let plan = this.plans.get(s.key);
      if (!plan) { plan = planStrip(s, this.source.ground); this.plans.set(s.key, plan); }
      for (const it of plan) {
        if (it.eve && !bagsNow) continue;
        const d = Math.hypot(it.x - px, it.z - pz);
        const big = BIG_KINDS.has(it.kind);
        if (d > (big ? b.big : b.small)) continue;
        // big things win over small ones farther off: they are what shows from there
        found.push({ it, d: big ? d * 0.6 : d });
      }
    }
    found.sort((p, q) => p.d - q.d);
    if (this.plans.size > 900) this.plans.clear();
    const g = this.mesh.geometry;
    const cap = b.tris * 3;
    let used = 0;
    this.live = [];
    this.drawn = [];
    for (const { it } of found) {
      const shape = this.shape(it);
      const n = shape.pos.length / 3;
      if (used + n > cap) continue;
      const l = this.moved.get(it) ?? { item: it, dx: 0, dz: 0, spin: 0, vx: 0, vz: 0, start: 0 };
      l.start = used;
      this.write(l, shape);
      this.live.push(l);
      this.drawn.push(it);
      used += n;
    }
    this.triangles = used / 3;
    g.setDrawRange(0, used);
    for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) { a.clearUpdateRanges(); a.addUpdateRange(0, used * a.itemSize); a.needsUpdate = true; }
  }

  private shape(it: LitterItem): Shape {
    const k = `${it.kind}:${it.variant}`;
    let s = this.shapes.get(k);
    if (!s) { s = makeShape(it.kind, it.variant); this.shapes.set(k, s); }
    return s;
  }

  private write(l: Live, s: Shape): void {
    const g = this.mesh!.geometry;
    const pos = g.getAttribute('position').array as Float32Array, nor = g.getAttribute('normal').array as Float32Array;
    const it = l.item, k = it.scale, c = Math.cos(it.yaw + l.spin), sn = Math.sin(it.yaw + l.spin);
    const ox = it.x + l.dx, oz = it.z + l.dz;
    for (let i = 0, j = l.start * 3; i < s.pos.length; i += 3, j += 3) {
      const x = s.pos[i] * k, z = s.pos[i + 2] * k;
      pos[j] = ox + x * c + z * sn; pos[j + 1] = it.y + s.pos[i + 1] * k; pos[j + 2] = oz - x * sn + z * c;
      const nx = s.nor[i], nz = s.nor[i + 2];
      nor[j] = nx * c + nz * sn; nor[j + 1] = s.nor[i + 1]; nor[j + 2] = -nx * sn + nz * c;
    }
    (g.getAttribute('uv').array as Float32Array).set(s.uv, l.start * 2);
    (g.getAttribute('color').array as Uint8Array).set(s.col, l.start * 4);
    (g.getAttribute('sway').array as Float32Array).set(s.sway, l.start);
  }

  /** a foot or a bumper at (px, pz): loose things within `r` are knocked on ahead of it */
  private shove(px: number, pz: number, r: number, vx: number, vz: number, speed: number): void {
    for (const l of this.live) {
      const it = l.item;
      if (!LOOSE_KINDS.has(it.kind) || it.y > 0.6) continue;
      const dx = it.x + l.dx - px, dz = it.z + l.dz - pz;
      const d2 = dx * dx + dz * dz;
      if (d2 > r * r) continue;
      const d = Math.sqrt(d2) || 0.01;
      const heavy = BIG_KINDS.has(it.kind) ? 0.55 : 1;
      const k = Math.min(6, speed * 0.6 + 0.6) * heavy;
      l.vx = (dx / d) * k * 0.7 + (vx / speed) * k * 0.6;
      l.vz = (dz / d) * k * 0.7 + (vz / speed) * k * 0.6;
      this.moved.set(it, l);
    }
  }

  private slide(dt: number): void {
    if (!this.moved.size) return;
    let lo = Infinity, hi = 0;
    for (const l of this.moved.values()) {
      if (l.vx === 0 && l.vz === 0) continue;
      l.dx += l.vx * dt; l.dz += l.vz * dt;
      l.spin += (l.vx - l.vz) * dt * 1.4;
      const k = Math.exp(-dt * 6);
      l.vx *= k; l.vz *= k;
      if (Math.hypot(l.vx, l.vz) < 0.05) { l.vx = 0; l.vz = 0; }
      if (this.live.includes(l)) {
        const s = this.shape(l.item);
        this.write(l, s);
        lo = Math.min(lo, l.start); hi = Math.max(hi, l.start + s.pos.length / 3);
      }
    }
    if (hi > lo) for (const name of ['position', 'normal']) {
      const a = this.mesh!.geometry.getAttribute(name) as THREE.BufferAttribute;
      a.clearUpdateRanges(); a.addUpdateRange(lo * 3, (hi - lo) * 3); a.needsUpdate = true;
    }
  }
}

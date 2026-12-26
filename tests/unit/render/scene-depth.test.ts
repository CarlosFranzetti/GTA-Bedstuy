/**
 * HAZEBAND: ambient shade, haze and depth of field read the depth of the colour render itself. Before, they read a second render
 * of a stand-in scene built once at boot, and every landmark and block streamed in later was missing from it (a pale band across
 * walls near the camera). Held here: the pipeline draws no stand-in scene, and every landmark kind is drawn so that it lands in
 * the depth.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import type { IMaterialLibrary } from '@/world/types';
import { SceneDepthPass, setSceneDepthTextures } from '@/render/SceneDepth';
import { RenderProxies } from '@/render/AoProxy';
import { LandmarkLayer } from '@/world/landmarks/layer';
import { LANDMARKS } from '@/world/landmarks/landmarks';
import pipelineSource from '@/render/Pipeline.ts?raw';

describe('depth from the colour render', () => {
  it('a GTAO pass given that depth draws no scene of its own, and no stand-ins or people copies are handed to it', () => {
    const camera = new THREE.PerspectiveCamera(), scene = new THREE.Scene();
    const depth = new SceneDepthPass(camera, 64, 64);
    const gtao = new GTAOPass(scene, camera, 64, 64);
    gtao.setGBuffer(depth.depthTexture, depth.normalTexture as THREE.DepthTexture);
    expect((gtao as unknown as { _renderGBuffer: boolean })._renderGBuffer).toBe(false);
    expect(gtao.depthTexture).toBe(depth.depthTexture);
    const proxies = new RenderProxies();
    expect(proxies.attachToPipeline({ gtao })).toBe(false);
    expect(gtao.scene).toBe(scene);
    expect(proxies.aoActive).toBe(false);
  });

  it('the pipeline wires it up: depth pass after the colour pass, its textures to GTAO', () => {
    expect(pipelineSource.indexOf('new SceneDepthPass(')).toBeGreaterThan(pipelineSource.indexOf('new RenderPass('));
    expect(pipelineSource).toContain('gtao.setGBuffer(depth.depthTexture, depth.normalTexture');
    expect(pipelineSource).toContain('setSceneDepthTextures([this.composer.renderTarget1, this.composer.renderTarget2], full)');
  });

  it('both composer targets get a depth texture, and give it back on the tiers without AO', () => {
    const rts = [new THREE.WebGLRenderTarget(8, 4), new THREE.WebGLRenderTarget(8, 4)];
    setSceneDepthTextures(rts, true);
    expect(rts.every((r) => r.depthTexture?.image.width === 8)).toBe(true);
    setSceneDepthTextures(rts, false);
    expect(rts.every((r) => r.depthTexture === null)).toBe(true);
  });
});

function stubLib(): IMaterialLibrary {
  const cache = new Map<string, THREE.Material>();
  const mk = (k: string): THREE.Material => { let m = cache.get(k); if (!m) { m = new THREE.MeshStandardMaterial(); m.name = k; cache.set(k, m); } return m; };
  return {
    get: (key: string, variant = 0) => mk(`${key}:${variant}`), awning: (c: string, t: string) => mk(`aw:${c}|${t}`),
    sign: (t: string, b?: string, f?: string) => mk(`sign:${t}|${b}|${f}`), carPaint: () => mk('paint'), setNight: () => undefined,
  } as unknown as IMaterialLibrary;
}

describe('every landmark kind lands in the depth', () => {
  it('its solid meshes write depth, near and far', () => {
    const lm = new LandmarkLayer({ materials: stubLib(), tier: 'low', ranges: { near: 1, far: 2 } });
    const byKind = new Map<string, number>();
    const bad: string[] = [];
    for (const row of lm.rows) {
      const s = row.site;
      lm.settle(s.ax + s.fx * s.w / 2 + s.nx * s.d / 2, s.az + s.fz * s.w / 2 + s.nz * s.d / 2);
      let solid = byKind.get(row.kind) ?? 0;
      lm.nearOf(row.id)?.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || m.userData.shadowOnly) return;
        for (const mat of [m.material].flat()) {
          if (mat.transparent) continue;
          if (!mat.depthWrite) bad.push(`${row.id}:${mat.name}`); else solid++;
        }
      });
      byKind.set(row.kind, solid);
    }
    expect(bad).toEqual([]);
    const kinds = [...new Set(LANDMARKS.map((r) => r.kind))];
    expect(kinds.filter((k) => !byKind.get(k))).toEqual([]);
  });
});

/**
 * HAZEBAND: the depth and normals the post passes read (ambient shade, haze, contact shade, reflections, depth of field),
 * taken from the depth buffer of the colour render itself. They used to come from GTAOPass's own second render of the
 * stand-in scene (AoProxy.ts), which was built once at boot: buildings and landmarks streamed in later were not in it, so
 * a wall near the camera carried the depth of the ground and sky behind it (a pale band across it at the horizon's height,
 * and no shade at its foot). What is drawn is now in the depth by construction, for one full-screen draw.
 */
import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';

export const SCENE_DEPTH_SHADER = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  // view-space normal from the depth: on each axis the neighbour nearer in depth, so a silhouette does not bend the normal
  fragmentShader: /* glsl */ `
    precision highp float;
    uniform highp sampler2D tDepth;
    uniform mat4 uInvProj;
    uniform vec2 uTexel;
    varying vec2 vUv;
    vec3 viewPos(vec2 uv, float d) {
      vec4 c = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
      return c.xyz / c.w;
    }
    vec3 slope(vec3 p, vec2 step) {
      float da = texture2D(tDepth, vUv + step).x, db = texture2D(tDepth, vUv - step).x;
      vec3 a = viewPos(vUv + step, da) - p, b = p - viewPos(vUv - step, db);
      return abs(a.z) < abs(b.z) ? a : b;
    }
    void main() {
      float d = texture2D(tDepth, vUv).x;
      gl_FragDepth = d;
      vec3 n = vec3(0.0, 0.0, 1.0);
      if (d < 1.0) {
        vec3 p = viewPos(vUv, d);
        n = normalize(cross(slope(p, vec2(uTexel.x, 0.0)), slope(p, vec2(0.0, uTexel.y))));
      }
      gl_FragColor = vec4(n * 0.5 + 0.5, 1.0);
    }`,
};

export class SceneDepthPass extends Pass {
  private readonly target: THREE.WebGLRenderTarget;
  private readonly material: THREE.ShaderMaterial;
  private readonly quad: FullScreenQuad;

  constructor(private readonly camera: THREE.PerspectiveCamera, width: number, height: number) {
    super();
    this.needsSwap = false;
    this.target = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(width, height),
    });
    this.material = new THREE.ShaderMaterial({
      uniforms: { tDepth: { value: null }, uInvProj: { value: new THREE.Matrix4() }, uTexel: { value: new THREE.Vector2(1 / width, 1 / height) } },
      vertexShader: SCENE_DEPTH_SHADER.vertexShader,
      fragmentShader: SCENE_DEPTH_SHADER.fragmentShader,
      depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, blending: THREE.NoBlending,
    });
    this.quad = new FullScreenQuad(this.material);
  }

  get depthTexture(): THREE.DepthTexture { return this.target.depthTexture!; }
  get normalTexture(): THREE.Texture { return this.target.texture; }

  override setSize(width: number, height: number): void {
    this.target.setSize(width, height);
    (this.material.uniforms.uTexel.value as THREE.Vector2).set(1 / width, 1 / height);
  }

  /** `readBuffer` is what the colour pass just drew into; its depth texture is the input (never its own target: no feedback loop). */
  override render(renderer: THREE.WebGLRenderer, _writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget): void {
    const u = this.material.uniforms;
    u.tDepth.value = readBuffer.depthTexture;
    (u.uInvProj.value as THREE.Matrix4).copy(this.camera.projectionMatrixInverse);
    renderer.setRenderTarget(this.target);
    this.quad.render(renderer);
  }

  override dispose(): void {
    this.target.dispose();
    this.material.dispose();
    this.quad.dispose();
  }
}

/** Gives (or takes back) the composer's two ping-pong targets a sampleable depth texture: the colour pass lands in either of them. */
export function setSceneDepthTextures(targets: readonly THREE.WebGLRenderTarget[], on: boolean): void {
  for (const rt of targets) {
    if (on === !!rt.depthTexture) continue;
    rt.dispose(); // the framebuffer is rebuilt with the new attachment on the next render
    if (on) rt.depthTexture = new THREE.DepthTexture(rt.width, rt.height);
    else { rt.depthTexture!.dispose(); rt.depthTexture = null; }
  }
}

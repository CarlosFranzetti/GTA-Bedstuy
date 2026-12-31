/**
 * COYOTTOIN: the photobooth. The action key stands the player inside, four frames are taken of him by a lens of the booth's own (low,
 * tilted, far too close, from above), and the strip hangs on the screen for a few seconds. The pictures live in one canvas of this
 * page and nowhere else: nothing is stored, sent or offered for download. Loaded on the first visit; needs a document.
 */
import * as THREE from 'three';
import { playerStyle } from '@/core/PlayerStyle';
import type { SpotApi } from '../rooms';
import { PHOTOBOOTH, PHOTO_SIT, ROOM } from './config';

export const SHOT_TIMES: readonly number[] = [1.2, 2.1, 3.0, 3.9];
export const STRIP_AT = 4.5, STRIP_SECONDS = 6.5;
const FW = 200, FH = 230, PAD = 10;
/** the four ways the booth looks at you: lens height, how far, roll, field of view, where it aims (height), sideways slip */
const POSES: ReadonlyArray<{ y: number; back: number; roll: number; fov: number; aim: number; slip: number }> = [
  { y: 1.6, back: 0.95, roll: 0, fov: 46, aim: 1.6, slip: 0 },
  { y: 1.22, back: 0.8, roll: 0.26, fov: 58, aim: 1.66, slip: 0.1 },
  { y: 1.66, back: 0.42, roll: -0.3, fov: 92, aim: 1.6, slip: -0.07 },
  { y: 2.0, back: 0.7, roll: 0.13, fov: 64, aim: 1.52, slip: 0.12 },
];
const LENS_Z = PHOTOBOOTH.z - PHOTOBOOTH.d / 2 + 0.12;

export class Photobooth {
  /** the strip's canvas while it is up (checks) */
  strip: HTMLCanvasElement | null = null;
  shots = 0;
  private t = -1;
  private api: SpotApi | null = null;
  private held = false;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private readonly cam = new THREE.PerspectiveCamera(50, FW / FH, 0.05, 40);
  private target: THREE.WebGLRenderTarget | null = null;
  private box: HTMLElement | null = null;
  private flash: HTMLElement | null = null;
  private hideAt = 0;

  constructor(group: THREE.Object3D) {
    // whatever draws the room hands over its renderer and scene: the platters are always drawn
    const seen = group.getObjectByName('platters');
    if (seen) seen.onBeforeRender = (r, s) => { this.renderer = r as THREE.WebGLRenderer; this.scene = s as THREE.Scene; };
  }

  get busy(): boolean { return this.held; }

  start(api: SpotApi): void {
    if (this.held) return;
    this.close();
    this.api = api; this.t = 0; this.shots = 0; this.held = true;
    if (!playerStyle.mirror) api.mirror({ ...PHOTO_SIT }, { x: PHOTO_SIT.x + 0.1, y: 1.55, z: LENS_Z + 0.05, ly: 1.56 });
    api.say('Four poses. Look at the little window. No, the other little window.');
    const c = document.createElement('canvas'); c.width = FW + PAD * 2; c.height = (FH + PAD) * 4 + PAD + 26;
    const g = c.getContext('2d');
    if (g) { g.fillStyle = '#f1ecdf'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#2a1c14'; g.font = '600 17px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.fillText('COYOTTO · 4 POSES', c.width / 2, c.height - 11); }
    this.strip = c;
  }

  update(dt: number): void {
    if (this.t < 0) return;
    this.t += dt;
    if (this.held) {
      while (this.shots < SHOT_TIMES.length && this.t >= SHOT_TIMES[this.shots]) this.shoot(this.shots++);
      if (this.t >= STRIP_AT) { this.release(); this.show(); this.hideAt = this.t + STRIP_SECONDS; this.api?.say('The strip drops out, still warm. You look like you had a good night.'); }
    } else if (this.t >= this.hideAt) this.close();
    if (this.flash) this.flash.style.opacity = String(Math.max(0, Number(this.flash.style.opacity) - dt * 5));
  }

  /** the room is left, or the booth is asked again: the strip goes, and the player gets his hands back */
  close(): void {
    this.release();
    this.box?.remove(); this.box = null; this.flash?.remove(); this.flash = null;
    this.strip = null; this.t = -1;
  }

  private release(): void {
    if (!this.held) return;
    this.held = false;
    if (playerStyle.mirror) this.api?.mirror({ ...PHOTO_SIT }, { x: 0, y: 0, z: 0, ly: 0 });
  }

  private shoot(i: number): void {
    const g = this.strip?.getContext('2d');
    if (!g) return;
    const x = PAD, y = PAD + i * (FH + PAD), p = POSES[i];
    const data = this.render(p);
    if (data) g.putImageData(data, x, y);
    else { // no picture could be taken: the booth is honest about it
      g.fillStyle = '#2a2622'; g.fillRect(x, y, FW, FH); g.fillStyle = '#f1ecdf'; g.font = '600 20px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.fillText('(blinked)', x + FW / 2, y + FH / 2);
    }
    g.strokeStyle = 'rgba(20,14,10,0.6)'; g.lineWidth = 2; g.strokeRect(x, y, FW, FH);
    if (!this.flash) { const f = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;background:#fff;pointer-events:none;z-index:40;opacity:0'; document.body.appendChild(f); this.flash = f; }
    this.flash.style.opacity = matchMedia?.('(prefers-reduced-motion: reduce)').matches ? '0.15' : '0.8';
  }

  private render(p: (typeof POSES)[number]): ImageData | null {
    const r = this.renderer, s = this.scene;
    if (!r || !s) return null;
    try {
      const ox = ROOM.origin.x, oz = ROOM.origin.z, cam = this.cam;
      cam.fov = p.fov; cam.updateProjectionMatrix();
      cam.position.set(ox + PHOTO_SIT.x + p.slip, p.y, oz + PHOTO_SIT.z - p.back);
      cam.up.set(Math.sin(p.roll), Math.cos(p.roll), 0);
      cam.lookAt(ox + PHOTO_SIT.x, p.aim, oz + PHOTO_SIT.z);
      cam.updateMatrixWorld(true);
      this.target ??= new THREE.WebGLRenderTarget(FW, FH, { depthBuffer: true });
      const was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, buf = new Uint8Array(FW * FH * 4);
      r.shadowMap.autoUpdate = false;
      r.setRenderTarget(this.target); r.clear(); r.render(s, cam);
      r.readRenderTargetPixels(this.target, 0, 0, FW, FH, buf);
      r.setRenderTarget(was); r.shadowMap.autoUpdate = auto;
      // the target holds light, not a picture: find how bright it is, then expose, curve and flip it
      let sum = 0; for (let i = 0; i < buf.length; i += 16) sum += buf[i] * 0.3 + buf[i + 1] * 0.6 + buf[i + 2] * 0.1;
      const mean = sum / (buf.length / 16) / 255, gain = Math.min(8, Math.max(0.6, 0.2 / Math.max(0.004, mean)));
      const out = new ImageData(FW, FH), lut = new Uint8ClampedArray(256);
      for (let v = 0; v < 256; v++) lut[v] = 255 * Math.pow(Math.min(1, (v / 255) * gain), 1 / 2.2);
      for (let yy = 0; yy < FH; yy++) for (let xx = 0; xx < FW; xx++) {
        const a = ((FH - 1 - yy) * FW + xx) * 4, b = (yy * FW + xx) * 4;
        out.data[b] = lut[buf[a]]; out.data[b + 1] = lut[buf[a + 1]]; out.data[b + 2] = lut[buf[a + 2]]; out.data[b + 3] = 255;
      }
      return out;
    } catch { return null; }
  }

  private show(): void {
    if (!this.strip || this.box) return;
    const d = document.createElement('div');
    d.className = 'coyotto-strip';
    d.style.cssText = 'position:fixed;right:5vw;top:50%;transform:translateY(-50%) rotate(-4deg);z-index:39;pointer-events:none;box-shadow:0 10px 30px rgba(0,0,0,.6);max-height:86vh;display:flex';
    this.strip.style.cssText = 'height:min(86vh,760px);width:auto;display:block';
    d.appendChild(this.strip); document.body.appendChild(d); this.box = d;
  }
}

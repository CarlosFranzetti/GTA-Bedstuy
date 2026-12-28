/**
 * FRIENDS3: the picture at the end of "Golden Hour". One frame of the real scene, drawn by the game's own renderer from the cart's
 * side into a small target, read back once, tone mapped as the screen would be and put into a 2D canvas. The target is thrown away
 * at once: what the cart's screens and the print hold is an ordinary canvas (it comes back by itself after a lost context).
 * Returns null when nothing can be drawn (no renderer, a lost context, a black frame): the screens then keep their usual picture.
 */
import * as THREE from 'three';
import type { Vec2 } from '@/core/Math2';
import { headingTo } from './places';
import { groundAt } from '@/world/Ground';
import { bagView } from '@/ui/bagItems';

export const PHOTO_W = 512, PHOTO_H = 320, PHOTO_FOV = 52, LENS_Y = 1.3;

export interface Shot {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  /** the game's camera, for its layers */
  like: THREE.Camera | null;
  /** where the lens is, and who it looks at (the player, standing) */
  lens: Vec2;
  subject: Vec2;
  /** the player's group, turned to the lens for this one frame; null if it was not found */
  player: THREE.Object3D | null;
  /** what is interface, not street (the mission rings) */
  hide: ReadonlyArray<THREE.Object3D>;
}

/** Three's own ACES fit (tonemapping_pars_fragment), then sRGB. `c` is linear HDR in, 0..1 out. */
export function filmic(c: [number, number, number], exposure: number): [number, number, number] {
  const k = exposure / 0.6, r = c[0] * k, g = c[1] * k, b = c[2] * k;
  const fit = (v: number): number => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
  const x = fit(0.59719 * r + 0.35458 * g + 0.04823 * b), y = fit(0.076 * r + 0.90834 * g + 0.01566 * b), z = fit(0.0284 * r + 0.13383 * g + 0.83777 * b);
  const srgb = (v: number): number => { const u = Math.min(1, Math.max(0, v)); return u <= 0.0031308 ? u * 12.92 : 1.055 * u ** (1 / 2.4) - 0.055; };
  c[0] = srgb(1.60475 * x - 0.53108 * y - 0.07367 * z); c[1] = srgb(-0.10208 * x + 1.10813 * y - 0.00605 * z); c[2] = srgb(-0.00327 * x - 0.07276 * y + 1.07602 * z);
  return c;
}

export function takePicture(s: Shot): HTMLCanvasElement | null {
  const { renderer, scene, player } = s;
  if (typeof document === 'undefined' || !renderer?.render || renderer.getContext().isContextLost()) return null;
  const cam = new THREE.PerspectiveCamera(PHOTO_FOV, PHOTO_W / PHOTO_H, 0.15, 400);
  if (s.like) cam.layers.mask = s.like.layers.mask;
  cam.position.set(s.lens.x, groundAt(s.lens.x, s.lens.z) + LENS_Y, s.lens.z);
  cam.lookAt(s.subject.x, groundAt(s.subject.x, s.subject.z) + 0.95, s.subject.z);
  cam.updateMatrixWorld(true);
  const target = new THREE.WebGLRenderTarget(PHOTO_W, PHOTO_H, { type: THREE.HalfFloatType });
  (target.texture as THREE.Texture & { isPhoto?: boolean }).isPhoto = true;      // whoever watches the camera that draws the street: not this one
  const was = renderer.getRenderTarget(), hidden = s.hide.filter((o) => o.visible);
  const yaw = player?.rotation.y ?? 0, shown = player?.visible ?? true;
  const half = new Uint16Array(PHOTO_W * PHOTO_H * 4);
  try {
    for (const o of hidden) o.visible = false;
    if (player) { player.rotation.y = -headingTo(s.lens.x - s.subject.x, s.lens.z - s.subject.z); player.visible = true; player.updateMatrixWorld(true); }
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, cam);
    renderer.readRenderTargetPixels(target, 0, 0, PHOTO_W, PHOTO_H, half);
  } catch (e) {
    console.warn('photo not taken', e);
    return null;
  } finally {
    for (const o of hidden) o.visible = true;
    if (player) { player.rotation.y = yaw; player.visible = shown; player.updateMatrixWorld(true); }
    renderer.setRenderTarget(was);
    target.dispose();
  }
  const canvas = document.createElement('canvas'); canvas.width = PHOTO_W; canvas.height = PHOTO_H;
  const k = canvas.getContext('2d');
  if (!k) return null;
  const img = k.createImageData(PHOTO_W, PHOTO_H), c: [number, number, number] = [0, 0, 0], exposure = renderer.toneMappingExposure ?? 1;
  let light = 0;
  for (let y = 0; y < PHOTO_H; y++) for (let x = 0; x < PHOTO_W; x++) {
    const from = ((PHOTO_H - 1 - y) * PHOTO_W + x) * 4, to = (y * PHOTO_W + x) * 4;      // a target is read bottom row first
    for (let i = 0; i < 3; i++) { const v = THREE.DataUtils.fromHalfFloat(half[from + i]); c[i] = Number.isFinite(v) && v > 0 ? Math.min(v, 64) : 0; }
    filmic(c, exposure);
    for (let i = 0; i < 3; i++) img.data[to + i] = c[i] * 255;
    img.data[to + 3] = 255;
    light += c[0] + c[1] + c[2];
  }
  if (light / (PHOTO_W * PHOTO_H * 3) < 0.01) return null;
  k.putImageData(img, 0, 0);
  return canvas;
}

/** The flash, then the print held up for a moment. Returns what takes them away again. */
export function showPrint(picture: HTMLCanvasElement | null, seconds = 8): () => void {
  if (typeof document === 'undefined') return () => undefined;
  const flash = document.createElement('div');
  flash.className = 'golden-flash';
  flash.style.cssText = 'position:fixed;inset:0;z-index:41;pointer-events:none;background:#fff;opacity:.95;transition:opacity .7s';
  document.body.appendChild(flash);
  const fade = setTimeout(() => { flash.style.opacity = '0'; }, 120), gone = setTimeout(() => flash.remove(), 900);
  let box: HTMLDivElement | null = null, later: ReturnType<typeof setTimeout> | null = null, last: ReturnType<typeof setTimeout> | null = null;
  if (picture) {
    box = document.createElement('div');
    box.className = 'golden-print';
    box.style.cssText = 'position:fixed;right:3vw;bottom:14vh;width:min(36vw,420px);z-index:40;pointer-events:none;background:#f4f0e6;padding:10px 10px 36px;transform:rotate(-2.5deg);box-shadow:0 10px 36px rgba(0,0,0,.55);transition:opacity .6s';
    const c = document.createElement('canvas'); c.width = picture.width; c.height = picture.height; c.style.cssText = 'width:100%;display:block';
    c.getContext('2d')?.drawImage(picture, 0, 0);
    box.appendChild(c); document.body.appendChild(box);
    later = setTimeout(() => { if (box) box.style.opacity = '0'; }, seconds * 1000);
    last = setTimeout(() => box?.remove(), seconds * 1000 + 700);
  }
  return () => { clearTimeout(fade); clearTimeout(gone); if (later) clearTimeout(later); if (last) clearTimeout(last); flash.remove(); box?.remove(); };
}

/**
 * CLUB2: the print taken out of the bag, over the pause menu: the stored small copy on a full card. A key, a tap or a pad button puts
 * it back (on release, so that the menu underneath, which takes nothing meanwhile, never gets the same press).
 */
export function holdUpPrint(key: string): void {
  if (typeof document === 'undefined' || bagView.close) return;
  let src: string | null = null;
  try { src = localStorage.getItem(key); } catch { /* storage refused */ }
  const veil = document.createElement('div');
  veil.className = 'golden-card';
  veil.setAttribute('role', 'dialog');
  veil.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(8,6,5,.86);pointer-events:auto;cursor:pointer';
  const card = document.createElement('div');
  card.style.cssText = 'background:#f4f0e6;color:#26211b;padding:14px 14px 12px;width:min(88vw,118vh,760px);box-sizing:border-box;box-shadow:0 14px 48px rgba(0,0,0,.6);text-align:center;font:600 22px/1.3 "Barlow Condensed",sans-serif';
  const line = (text: string, css = ''): void => { const d = document.createElement('div'); d.textContent = text; d.style.cssText = css; card.appendChild(d); };
  const lost = (): void => line('The print is here, but the picture on it is gone: this browser kept no copy.', 'padding:48px 16px');
  if (src?.startsWith('data:image/')) {
    const img = document.createElement('img');
    img.alt = 'Golden Hour: you, against the brick wall'; img.style.cssText = 'display:block;width:100%;aspect-ratio:8/5;background:#1a1612';
    img.onerror = () => { img.remove(); lost(); };
    img.src = src; card.appendChild(img);
    line('Golden Hour', 'margin-top:10px');
  } else lost();
  line('Any key, tap or button to put it back', 'font-size:15px;opacity:.6;margin-top:4px');
  veil.appendChild(card);
  const keys = new Set<string>();
  const onDown = (e: KeyboardEvent): void => { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) keys.add(e.code); };
  const onUp = (e: KeyboardEvent): void => { e.preventDefault(); e.stopImmediatePropagation(); if (keys.has(e.code) || e.code === 'Escape') close(); };      // Esc's press is taken by the panels before it gets here
  const pressed = (): Set<string> => {
    const out = new Set<string>();
    for (const p of navigator.getGamepads?.() ?? []) p?.buttons.forEach((b, i) => { if (b.pressed) out.add(`${p.index}:${i}`); });
    return out;
  };
  const held = pressed(), fresh = new Set<string>();      // what was down when it was taken out does not count
  let raf = 0;
  const poll = (): void => {
    const now = pressed();
    for (const b of held) if (!now.has(b)) held.delete(b);
    for (const b of now) if (!held.has(b)) fresh.add(b);
    for (const b of fresh) if (!now.has(b)) { close(); return; }
    raf = requestAnimationFrame(poll);
  };
  const close = (): void => {
    bagView.close = null;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onDown, true); window.removeEventListener('keyup', onUp, true);
    veil.remove();
  };
  veil.addEventListener('click', (e) => { e.stopPropagation(); close(); });
  window.addEventListener('keydown', onDown, true); window.addEventListener('keyup', onUp, true);
  bagView.close = close;
  document.body.appendChild(veil);
  if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(poll);
}

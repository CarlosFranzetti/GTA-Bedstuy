/**
 * COYOTTO2: the fittings of kind 'c2' (front.ts): the plumbing house's banner and graffiti shutters, traffic cones, and unseen
 * colliders under what Coyotto's street front draws (game/npc/crowd/coyottoFront.ts). All wording and graffiti are invented here.
 * One painted canvas, one material.
 */
import * as THREE from 'three';
import type { IMaterialLibrary } from '@/world/types';
import type { Ctx, Fitting } from './front';
import { handLetters, pipePretzel } from '../pretzelHand';

/** the same owners as the Pretzel Pipe Shop (the owner, 31 Dec) */
export const PLUMB_NAME = 'PRETZEL PLUMBING SUPPLY';
export const PLUMB_SUB = 'from the people at Pretzel Pipe Shop';
const W = 1024, H = 512;
type Rect = readonly [number, number, number, number];
const RECTS: Record<string, Rect> = { banner: [0, 0, 1024, 134], shutterA: [0, 140, 384, 336], shutterB: [388, 140, 384, 336] };

function paint(g: CanvasRenderingContext2D): void {
  { const [x, y, w, h] = RECTS.banner;
    g.fillStyle = '#efede6'; g.fillRect(x, y, w, h); g.strokeStyle = '#b9b6ae'; g.lineWidth = 4; g.strokeRect(x + 4, y + 4, w - 8, h - 8);
    // the pipe shop's own hand lettering and its twisted pipe
    pipePretzel(g, x + 82, y + h / 2 + 4, 0.5);
    handLetters(g, x + w * 0.56, y + 52, PLUMB_NAME, 70, w - 190);
    g.fillStyle = '#3a2620'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 700 30px "Barlow Condensed", sans-serif'; g.fillText(PLUMB_SUB, x + w * 0.56, y + 108, w - 200);
    g.fillStyle = '#6d7072'; for (const u of [14, w - 14]) for (const v of [14, h - 14]) { g.beginPath(); g.arc(x + u, y + v, 5, 0, Math.PI * 2); g.fill(); }
  }
  const shutter = (r: Rect, word: string, a: string, b: string, seed: number): void => {
    const [x, y, w, h] = r;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let v = 0; v < h; v += 14) { g.fillStyle = '#8d9092'; g.fillRect(x, y + v, w, 14); g.fillStyle = '#b4b7b8'; g.fillRect(x, y + v, w, 4); g.fillStyle = '#5d6063'; g.fillRect(x, y + v + 12, w, 2); }
    // loose paint under the piece, then fat bubble letters with a shadow and a white edge
    g.globalAlpha = 0.75; g.lineCap = 'round';
    for (let i = 0; i < 5; i++) { g.strokeStyle = i % 2 ? a : '#2a2c30'; g.lineWidth = 6; g.beginPath(); let px = x + ((i * 97 + seed) % w), py = y + 30 + ((i * 61 + seed * 3) % (h - 60)); g.moveTo(px, py); for (let j = 0; j < 4; j++) { g.quadraticCurveTo(px + 70, py - 60 + ((j * seed) % 110), px + (j % 2 ? -20 : 60), py + 10); px += j % 2 ? -20 : 60; py += 10; g.lineTo(px, py); } g.stroke(); }
    g.globalAlpha = 1; g.translate(x + w / 2, y + h * 0.6); g.rotate(seed % 2 ? -0.09 : 0.07);
    g.font = '150px "Anton", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.fillStyle = '#17181c'; g.fillText(word, 10, 12, w - 50);
    g.strokeStyle = '#f2f0ea'; g.lineWidth = 22; g.strokeText(word, 0, 0, w - 50); g.strokeStyle = '#17181c'; g.lineWidth = 10; g.strokeText(word, 0, 0, w - 50);
    const grad = g.createLinearGradient(0, -70, 0, 70); grad.addColorStop(0, a); grad.addColorStop(1, b); g.fillStyle = grad; g.fillText(word, 0, 0, w - 50);
    g.fillStyle = b; for (let i = 0; i < 4; i++) g.fillRect(-w * 0.3 + i * w * 0.19, 66, 5, 20 + ((i * seed) % 40));
    g.restore();
  };
  shutter(RECTS.shutterA, 'ZOOB', '#35b7c9', '#8a3fc0', 37);
  shutter(RECTS.shutterB, 'YAWN', '#f2a52a', '#d4387a', 52);
}

const cache = new WeakMap<object, THREE.Material>();
function material(lib: IMaterialLibrary): THREE.Material {
  let m = cache.get(lib);
  if (m) return m;
  if (typeof document === 'undefined') m = new THREE.MeshStandardMaterial({ color: 0xd8d6d0 });
  else {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d')!;
    paint(g);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    void (document as Document & { fonts?: FontFaceSet }).fonts?.load('700 80px "Barlow Condensed"').then(() => { paint(g); map.needsUpdate = true; }).catch(() => undefined);
    m = new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
  }
  m.name = 'coyotto2';
  cache.set(lib, m);
  return m;
}

/** `colour` says what: 'banner', 'shutterA', 'shutterB', 'hydrant', 'cone', or 'solid' (a collider only) */
export function c2Fitting(c: Ctx, t: Fitting): void {
  const { f, detail } = c, k = f.k, a = t.a, y = t.y ?? 0, w = t.w ?? 1, h = t.h ?? 1, a0 = a - w / 2, a1 = a + w / 2, off = t.off ?? 0.1;
  if (t.colour === 'solid') {
    if (k.far) return;
    if (t.w && t.h) { const p = f.p(a0, 0, off), q = f.p(a1, 0, off + h); k.solidRect(Math.min(p[0], q[0]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[2], q[2])); }
    else { const p = f.p(a, 0, off); k.solidCircle(p[0], p[2], t.w ?? 0.2); }
    return;
  }
  if (t.colour === 'hydrant') { // red, a pale cap, no posts
    if (k.far || detail === 0) return;
    const p = f.p(a, 0, off), S = f.M.stucco;
    k.cyl(S, p[0], p[2], 0.14, 0, 0.62, 8, { color: 0xb02f24 }); k.cone(S, p[0], p[2], 0.17, 0.62, 0.82, 8, { color: 0xc9c6bd });
    f.sbox(a - 0.23, a + 0.23, 0.38, 0.52, off - 0.07, off + 0.07, 0xb02f24);
    k.solidCircle(p[0], p[2], 0.2);
    return;
  }
  if (t.colour === 'cone') {
    if (k.far || detail === 0) return;
    const p = f.p(a, 0, off), S = f.M.stucco;
    f.sbox(a - 0.2, a + 0.2, 0, 0.05, off - 0.2, off + 0.2, 0xd9631a);
    k.cone(S, p[0], p[2], 0.15, 0.05, 0.72, 8, { color: 0xe86c1c, r1: 0.03 });
    k.cone(S, p[0], p[2], 0.112, 0.28, 0.42, 8, { color: 0xeae8e0, r1: 0.09 });
    k.solidCircle(p[0], p[2], 0.2);
    return;
  }
  const [x, ry, rw, rh] = RECTS[t.colour!];
  if (detail > 0 && !k.far) f.sbox(a0 - 0.05, a1 + 0.05, y - (t.colour === 'banner' ? 0.04 : 0), y + h + (t.colour === 'banner' ? 0.04 : 0.3), 0, t.colour === 'banner' ? off - 0.01 : off - 0.02, t.colour === 'banner' ? 0xdedbd2 : 0x5a5d60, t.colour === 'banner' ? 'ltrb' : 'ltrbf');
  k.quad(material(k.lib), f.p(a0, y, off), f.p(a1, y, off), f.p(a1, y + h, off), f.p(a0, y + h, off), { hint: f.out, uv: [x / W, 1 - (ry + rh) / H, (x + rw) / W, 1 - ry / H] });
}

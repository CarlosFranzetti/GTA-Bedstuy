/**
 * ARCADEIN: LOST QUARTER from the street, laid against the ground floor of the house already standing on the lot: tired dark paint,
 * a sign from the SIGNS2 and SIGNS3 painters, a window with the tubes glowing in it, the door, and a shutter for the closed hours.
 * Local axes: x along the wall, y up, z out toward the pavement. All our own drawing.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Rng } from '@/core/Rng';
import { groundAt } from '@/world/Ground';
import { loadSignFonts } from '@/textures/painters/signFonts';
import { paintShopSign } from '@/textures/painters/signKinds';
import { ARCADE_NAME } from '@/game/arcade/config';
import type { DoorDef } from '../defs';

export interface ArcadeFront { group: THREE.Group; setOpen(open: boolean, hour: number): void }

type G = CanvasRenderingContext2D;
export const FRONT_W = 6.4, FRONT_H = 3.3;

export function buildArcadeFront(door: DoorDef): ArcadeFront {
  const group = new THREE.Group(); group.name = 'arcade-front';
  group.position.set(door.x, groundAt(door.x + door.outX, door.z + door.outZ), door.z);
  group.rotation.y = Math.atan2(door.outX, door.outZ);
  const rng = new Rng(1981);
  // REVIEW8: one painted sheet for the whole front (it was a texture and a draw a piece). What glows at night is one mesh, what does
  // not another, the shutter a third so it can come down; so two draws open, three shut.
  const AW = 1280, AH = 1024;
  type Rect = readonly [x: number, y: number, w: number, h: number];
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  if (canvas) { canvas.width = AW; canvas.height = AH; }
  const sheet = canvas?.getContext('2d') ?? null;
  const map = canvas && sheet ? new THREE.CanvasTexture(canvas) : null;
  if (map) { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; }
  const painters: Array<() => void> = [];
  const tex = (r: Rect, paint: (g: G) => void): Rect => {
    const [x, y, w, h] = r;
    const draw = (): void => {
      if (!sheet || !map) return;
      sheet.save(); sheet.translate(x, y); sheet.beginPath(); sheet.rect(0, 0, w, h); sheet.clip(); sheet.clearRect(0, 0, w, h); paint(sheet); sheet.restore(); map.needsUpdate = true;
    };
    draw(); painters.push(draw);
    return r;
  };
  /** `g`'s picture mapped into `r` of the sheet (a little inside, so no neighbour bleeds in) */
  const into = (g: THREE.BufferGeometry, [x, y, w, h]: Rect): THREE.BufferGeometry => {
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 1 + uv.getX(i) * (w - 2)) / AW, 1 - (y + 1 + (1 - uv.getY(i)) * (h - 2)) / AH);
    return g;
  };
  const grime = (g: G, w: number, h: number, n: number): void => {
    for (let i = 0; i < n; i++) { g.globalAlpha = rng.range(0.05, 0.22); g.fillStyle = rng.chance(0.6) ? '#0b0806' : '#8a7a5c'; const x = rng.range(0, w), y = rng.range(0, h); g.fillRect(x, y, rng.range(2, 40), rng.range(2, 9)); if (rng.chance(0.2)) g.fillRect(x, y, rng.range(1, 3), rng.range(20, 90)); }
    g.globalAlpha = 1;
  };
  const dark: THREE.BufferGeometry[] = [], lit: THREE.BufferGeometry[] = [], shut: THREE.BufferGeometry[] = [];
  const plane = (into_: THREE.BufferGeometry[], w: number, h: number, r: Rect, x: number, y: number, z: number): void => { into_.push(into(new THREE.PlaneGeometry(w, h), r).translate(x, y, z)); };

  // the painted-over ground floor: a slab, all one paint (a small square of the sheet), and its brickwork in front
  const swatch = tex([1200, 528, 32, 32], (g) => { g.fillStyle = '#2a1f2e'; g.fillRect(0, 0, 32, 32); });
  const slab = new THREE.BoxGeometry(FRONT_W, FRONT_H, 0.16), at = slab.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < at.count; i++) at.setXY(i, (swatch[0] + 16) / AW, 1 - (swatch[1] + 16) / AH);
  dark.push(slab.translate(0, FRONT_H / 2, 0.02));
  plane(dark, FRONT_W, FRONT_H, tex([0, 194, 640, 330], (g) => {
    g.fillStyle = '#2e2233'; g.fillRect(0, 0, 640, 330);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
    for (let y = 0; y < 330; y += 11) { g.beginPath(); g.moveTo(0, y); g.lineTo(640, y); g.stroke(); for (let x = (y / 11) % 2 ? 0 : 16; x < 640; x += 32) g.fillRect(x, y, 1, 11); }
    g.fillStyle = '#161018'; g.fillRect(0, 296, 640, 34);
    grime(g, 640, 330, 520);
  }), 0, FRONT_H / 2, 0.101);

  // the window: the backs of machines and what their tubes throw on the ceiling
  plane(lit, 2.3, 1.62, tex([644, 194, 460, 324], (g) => {
    g.fillStyle = '#0c0812'; g.fillRect(0, 0, 460, 324);
    const glow = (x: number, y: number, r: number, c: string): void => { const f = g.createRadialGradient(x, y, 2, x, y, r); f.addColorStop(0, c); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); };
    glow(100, 120, 150, 'rgba(160,110,255,.75)'); glow(330, 100, 170, 'rgba(255,90,160,.55)'); glow(230, 20, 190, 'rgba(226,240,196,.35)');
    for (const [x, w, c] of [[40, 90, '#ff8a1c'], [170, 140, '#58c8ff'], [350, 80, '#4ab04a']] as const) {
      g.fillStyle = '#060408'; g.fillRect(x, 92, w, 232);
      g.fillStyle = c; g.fillRect(x + 8, 100, w - 16, 26); g.globalAlpha = 0.85; g.fillRect(x + 14, 142, w - 28, 62); g.globalAlpha = 1;
    }
    g.strokeStyle = '#4a3a42'; g.lineWidth = 12; g.strokeRect(0, 0, 460, 324); g.lineWidth = 6; g.beginPath(); g.moveTo(230, 0); g.lineTo(230, 324); g.stroke();
    g.fillStyle = '#e8e0c8'; g.save(); g.translate(120, 262); g.rotate(-0.06); g.fillRect(-70, -26, 140, 52); g.fillStyle = '#8a1c1c'; g.font = 'bold 22px "Permanent Marker", sans-serif'; g.textAlign = 'center'; g.fillText('25c A GO', 0, 8); g.restore();
    grime(g, 460, 324, 120);
  }), -1.85, 1.45, 0.112);

  // the door, at the spot the prompt measures from
  plane(lit, 1.12, 2.36, tex([0, 528, 224, 472], (g) => {
    g.fillStyle = '#3c4a3a'; g.fillRect(0, 0, 224, 472); g.fillStyle = '#10140f'; g.fillRect(34, 36, 156, 170);
    g.fillStyle = 'rgba(255,120,190,.35)'; g.fillRect(34, 36, 156, 170);
    g.fillStyle = '#e8dcc0'; g.fillRect(56, 108, 112, 52); g.fillStyle = '#8a1c1c'; g.font = 'bold 24px "Permanent Marker", sans-serif'; g.textAlign = 'center'; g.fillText('PULL', 112, 132); g.fillText('(push)', 112, 154);
    g.fillStyle = '#232c22'; g.fillRect(34, 240, 156, 190); g.fillStyle = '#b8a060'; g.fillRect(186, 244, 20, 40);
    grime(g, 224, 472, 130);
  }), 0, 1.18, 0.114);

  // a board of old flyers, our own words
  plane(dark, 1.7, 1.4, tex([228, 528, 340, 280], (g) => {
    g.fillStyle = '#5a4632'; g.fillRect(0, 0, 340, 280);
    const paper = (x: number, y: number, a: number, w: number, h: number, c: string, lines: string[]): void => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = '#1c1612'; g.textAlign = 'center'; g.font = 'bold 20px "Permanent Marker", sans-serif'; lines.forEach((l, i) => g.fillText(l, 0, -h / 2 + 30 + i * 26, w - 8)); g.restore(); };
    paper(90, 90, -0.08, 140, 130, '#e8e0c8', ['HIGH SCORE', 'NIGHT', 'FRIDAYS', '(some)']);
    paper(245, 100, 0.06, 150, 150, '#d8f04a', ['NO GUM IN', 'THE SLOTS', 'WE MEAN IT', '- Dee']);
    paper(140, 215, 0.03, 200, 80, '#ff9ab8', ['LOST: ONE JOYSTICK', 'ASK INSIDE']);
    grime(g, 340, 280, 90);
  }), 1.95, 1.45, 0.112);

  // the name, in neon
  const sign = tex([0, 0, 1280, 190], (g) => { g.fillStyle = '#120c16'; g.fillRect(0, 0, 1280, 190); paintShopSign(g, 1280, 190, 'neon', { name: ARCADE_NAME, tag: 'ARCADE', trade: 'arcade', pal: 2 }, 1981); });
  plane(lit, 5.6, 0.83, sign, 0, 2.82, 0.14);

  // the shutter, down outside the hours
  plane(shut, 5.9, 2.4, tex([572, 528, 590, 240], (g) => {
    for (let y = 0; y < 240; y += 14) { g.fillStyle = '#6e716c'; g.fillRect(0, y, 590, 14); g.fillStyle = '#8c908a'; g.fillRect(0, y + 2, 590, 4); g.fillStyle = '#44463f'; g.fillRect(0, y + 11, 590, 3); }
    grime(g, 590, 240, 300);
    g.fillStyle = '#efe6cc'; g.textAlign = 'center'; g.font = 'bold 34px "Permanent Marker", sans-serif'; g.fillText('OPEN 12 NOON TO 2 AM', 295, 112); g.font = 'bold 22px "Permanent Marker", sans-serif'; g.fillText('no, we do not have change at this hour', 295, 150);
  }), 0, 1.2, 0.17);

  const mesh = (parts: THREE.BufferGeometry[], glow: boolean): THREE.Mesh => {
    const m = new THREE.MeshStandardMaterial({ map, color: map ? '#ffffff' : '#2e2233', roughness: 0.88 });
    if (glow) { m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = map; }
    const geo = mergeGeometries(parts)!;
    for (const p of parts) p.dispose();
    const o = new THREE.Mesh(geo, m); o.receiveShadow = true; group.add(o); return o;
  };
  mesh(dark, false);
  const glowing = mesh(lit, true).material as THREE.MeshStandardMaterial;
  const shutter = mesh(shut, false);
  shutter.visible = false;

  if (typeof document !== 'undefined') void loadSignFonts().then(() => { for (const draw of painters) draw(); });

  return {
    group,
    setOpen(open, hour) {
      shutter.visible = !open;
      const night = hour >= 19 || hour < 6 ? 1 : hour >= 17 ? (hour - 17) / 2 : 0;
      glowing.emissiveIntensity = open ? 0.18 + night * 0.95 : 0.04;
    },
  };
}

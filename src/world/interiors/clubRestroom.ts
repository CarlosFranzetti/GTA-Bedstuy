/**
 * CLUB4: the restroom at Aftersloth, `club:wc`: two stalls with their doors, a long sink that drips under a cracked mirror, a hand
 * dryer, a tube that cannot make up its mind, a wet floor, and writing on the walls (all made up and drawn here). Nothing is shown
 * in use. Reached from the club's `wc-door` and left by `wc-exit` (both `go` spots); the club's music comes through the wall
 * (ambient.ts). Spots for later missions: `stall-1`, `stall-2`, `sink`, `mirror`.
 */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { RoomCamSpec } from '@/core/RoomCamera';
import type { HumanModel } from '@/entities/models/humanModel';
import { EVENT_ID, INTERIORS, type InteriorDef } from './defs';
import type { Room, RoomDeps, Spot } from './rooms';
import { ShopKit } from './shops/kit';
import { uvOf, type AtlasDef, type Panel } from './shops/atlas';
import { disc } from './shops/extra';
import { bakeLight, rod, skin } from './shops/retailParts';
import { handLetter } from './shops/handLetters';

export const WC_ID = 'club:wc' as const;
export const WC = { w: 5.2, d: 4.8, h: 2.8, origin: { x: 2880, z: 3120 } } as const;
/** where the player stands coming in, and where he comes back to on the floor (by the club's restroom door) */
export const WC_ARRIVE = { x: 1.4, z: 1.45, heading: 0 } as const;
export const WC_BACK = { x: 6.2, z: 5.7, heading: 0 } as const;
/** the one who is sometimes at the sink */
export const WC_PATRON = { x: 1.82, z: -1.4, heading: Math.PI / 2 } as const;

export const WC_SPOTS: readonly Spot[] = [
  { id: 'wc-exit', kind: 'go', x: 1.4, z: 1.9, r: 0.75, label: 'Back to the floor', to: 'club', at: WC_BACK },
  { id: 'stall-1', kind: 'mark', x: -2.02, z: -0.6, r: 0.55, label: 'First stall', say: 'Locked. Somebody inside is counting to ten, slowly, again.' },
  { id: 'stall-2', kind: 'mark', x: -0.87, z: -0.6, r: 0.55, label: 'Second stall', say: 'No paper, no hook, a very thorough history of the neighbourhood in marker.' },
  { id: 'mirror', kind: 'mark', x: 1.7, z: -0.55, r: 0.55, label: 'Look in the mirror', say: 'Three of you, in a manner of speaking. The middle one looks tired.' },
  { id: 'sink', kind: 'mark', x: 1.7, z: 0.3, r: 0.55, label: 'Run the tap', say: 'Cold. Also cold on the hot side.' },
];

const art = (w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void): Panel => ({ kind: 'art', w, h, paint });
const seeded = (seed: number): (() => number) => { let s = seed * 977 + 13; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

/** marker writing on nothing (cut out by alphaTest), crooked */
const scrawl = (lines: string[], color: string, seed: number): Panel => art(192, 96, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  const rnd = seeded(seed);
  g.save(); g.translate(w / 2, h / 2); g.rotate(-0.1 + rnd() * 0.18);
  lines.forEach((l, i) => handLetter(g, l, (rnd() - 0.5) * 14, (i - (lines.length - 1) / 2) * 30, lines.length > 1 ? 22 : 34, { color, maxW: w - 24, jitter: 0.1, weight: 0.17, seed: seed + i }));
  g.strokeStyle = color; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-70, 38); g.quadraticCurveTo(0, 30 + rnd() * 14, 72, 34); g.stroke();
  g.restore();
});

export const WC_ATLAS: AtlasDef = {
  name: 'clubwc',
  panels: {
    tile: art(256, 256, (g, w, h) => {
      const rnd = seeded(23);
      g.fillStyle = '#5b5f55'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        const col = ['#a8b4a4', '#9aa89a', '#b4bcab', '#8d9a8c'][Math.floor(rnd() * 4)];
        g.fillStyle = col; g.fillRect(c * 32 + 1.5, r * 32 + 1.5, 29, 29);
        g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(c * 32 + 1.5, r * 32 + 1.5, 29, 3);
        if (rnd() < 0.06) { g.fillStyle = '#4a4438'; g.fillRect(c * 32 + 1.5, r * 32 + 1.5, 29, 29); }
      }
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(48,36,18,${(rnd() * 0.22).toFixed(3)})`; g.beginPath(); g.arc(8 + rnd() * 240, 8 + rnd() * 240, 1 + rnd() * rnd() * 7, 0, 7); g.fill(); }
    }),
    g1: scrawl(['LEO OWES', 'ME A SOCK'], '#141414', 101),
    g2: scrawl(['FLUSH', 'THE PATRIARCHY'], '#a3206a', 102),
    g3: scrawl(['I WAS HERE', 'I THINK'], '#1f3f8a', 103),
    g4: scrawl(['NAP RAVE'], '#1d5c38', 104),
    g5: scrawl(['CALL YOUR', 'AUNTIE'], '#141414', 105),
    g6: scrawl(['SOUP > YOU'], '#b3261a', 106),
    g7: scrawl(['DRINK', 'WATER'], '#1f3f8a', 107),
    notice: art(128, 80, (g, w, h) => {
      g.fillStyle = '#e9e2cd'; g.fillRect(0, 0, w, h);
      for (const [i, l] of ['NO NAPS', 'IN THE STALLS', 'THIS MEANS YOU'].entries()) handLetter(g, l, w / 2, 18 + i * 22, i ? 11 : 16, { color: i === 2 ? '#b3261a' : '#20242c', maxW: w - 12, jitter: 0.05, seed: 110 + i });
    }),
    mirror: art(192, 96, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#8ea2a6'); gr.addColorStop(0.45, '#3d4a50'); gr.addColorStop(1, '#69797c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(240,250,250,0.3)'; g.lineWidth = 9; g.beginPath(); g.moveTo(22, 84); g.lineTo(74, 8); g.stroke();
      const rnd = seeded(31); g.strokeStyle = 'rgba(232,244,248,0.85)'; g.lineWidth = 1.3;
      for (let i = 0; i < 9; i++) { let x = 128, y = 40; const a = (i / 9) * 7 + rnd() * 0.5; g.beginPath(); g.moveTo(x, y); for (let j = 1; j < 5; j++) { x += Math.cos(a) * 17 + rnd() * 8 - 4; y += Math.sin(a) * 17 + rnd() * 8 - 4; g.lineTo(x, y); } g.stroke(); }
      g.strokeStyle = '#2a2420'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
      handLetter(g, 'U OK?', 48, 24, 17, { color: '#ff5cb0', maxW: 70, jitter: 0.1, seed: 33 });
    }),
    wet: art(64, 96, (g, w, h) => {
      g.fillStyle = '#e8b81e'; g.fillRect(0, 0, w, h);
      handLetter(g, 'DAMP', w / 2, 22, 17, { color: '#1d1a17', maxW: w - 8, weight: 0.17 });
      handLetter(g, 'FLOOR', w / 2, 44, 14, { color: '#1d1a17', maxW: w - 8, weight: 0.17 });
      g.strokeStyle = '#1d1a17'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, 68, 9, 0, 7); g.moveTo(w / 2 - 18, 86); g.lineTo(w / 2 + 18, 86); g.stroke();
    }),
  },
};

type P = [number, number, number];
const reduced = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function buildClubWc(deps: RoomDeps, person: () => HumanModel | null): Room {
  const { w: W, d: D, h: H } = WC, hx = W / 2, hz = D / 2;
  const k = new ShopKit('clubwc', deps, WC.origin, WC_ATLAS);
  const rng = new Rng('clubwc');
  k.solid.dim = 1; k.art.dim = 1;
  k.col.walls(W, D);

  // ---- the shell: tiles to head height, grubby paint above, a dark floor
  for (let x = -hx; x < hx - 0.01; x += W / 8) for (let z = -hz; z < hz - 0.01; z += D / 8) k.flat(x + W / 16, 0, z + D / 16, W / 8, D / 8, rng.pick(['#4a4640', '#423e3a', '#514c44']));
  for (const [o, u] of [[[-hx, 0, -hz], [W, 0, 0]], [[hx, 0, hz], [-W, 0, 0]], [[-hx, 0, hz], [0, 0, -D]], [[hx, 0, -hz], [0, 0, D]]] as Array<[P, P]>) {
    skin(k, WC_ATLAS, 'tile', o, u, [0, 1.9, 0], 1.0, 3);
    for (let i = 0; i < 6; i++) {
      const a = i / 6, b = (i + 1) / 6;
      k.solid.quad([o[0] + u[0] * a, 1.9, o[2] + u[2] * a], [o[0] + u[0] * b, 1.9, o[2] + u[2] * b], [o[0] + u[0] * b, H, o[2] + u[2] * b], [o[0] + u[0] * a, H, o[2] + u[2] * a], '#40564e', 1);
    }
  }
  k.flat(0, H, 0, W, D, '#26292a', false);

  // ---- the stalls: partitions on little legs, one door shut, one hanging half open; the lids are down
  const front = -1.05, door = '#6d3f55';
  for (const x of [-1.45, -0.3]) { k.box(x, 0.16, (front - hz) / 2, 0.05, 1.8, front + hz, '#566a70'); k.box(x, 0, front - 0.06, 0.05, 0.16, 0.05, '#c9ccd0'); }
  k.box(-1.45, 1.96, front, 2.34, 0.06, 0.05, '#c9ccd0');
  k.box(-2.02, 0.2, front, 1.06, 1.7, 0.04, door); k.box(-1.68, 1.0, front + 0.035, 0.05, 0.14, 0.03, '#c9ccd0'); disc(k, -1.68, 1.22, front + 0.022, 0.03, 's', '#d03428', 10);
  { // the second door, swung in on its hinge
    const a: P = [-1.4, 0.2, front], b: P = [-0.86, 0.2, front - 0.82];
    k.solid.quad(a, b, [b[0], 1.9, b[2]], [a[0], 1.9, a[2]], door, 0.95); k.solid.quad(b, a, [a[0], 1.9, a[2]], [b[0], 1.9, b[2]], door, 0.7);
    disc(k, -0.45, 1.22, front + 0.022, 0.03, 's', '#2e9d52', 10);
  }
  for (const x of [-2.02, -0.87]) { k.box(x, 0, -hz + 0.28, 0.3, 0.4, 0.4, '#d9d8d0'); k.box(x, 0.4, -hz + 0.3, 0.36, 0.05, 0.44, '#8a3a34'); k.box(x, 0.45, -hz + 0.09, 0.42, 0.34, 0.16, '#cfcec6'); rod(k, [x, 0.79, -hz + 0.08], [x, 2.3, -hz + 0.08], 0.04, '#8d9294'); }
  k.col.solid((-hx - 0.3) / 2, (front - hz) / 2, hx - 0.3, front + hz);
  k.blockers.push({ x: -1.45, z: (front - hz) / 2, w: 2.3, d: front + hz, top: 1.96 });

  // ---- the long sink along the east wall, two taps, soap that ran, the cracked mirror over it
  const sx = hx - 0.24, sz = -0.6;
  k.box(sx, 0.72, sz, 0.48, 0.16, 2.1, '#c9c8bf'); k.flat(sx, 0.882, sz, 0.36, 1.98, '#8b9694');
  k.flat(sx - 0.02, 0.884, sz + 0.5, 0.2, 0.5, '#5f7276');
  for (const z of [sz - 0.55, sz + 0.55]) { rod(k, [hx - 0.04, 1.04, z], [hx - 0.24, 1.06, z], 0.03, '#d7dade'); rod(k, [hx - 0.24, 1.06, z], [hx - 0.24, 1.0, z], 0.028, '#d7dade'); k.cyl(hx - 0.07, z + 0.14, 0.035, 0.88, 1.02, '#d6a21e', 8); }
  rod(k, [sx, 0.72, sz], [sx, 0.35, sz], 0.07, '#8d9294'); rod(k, [sx, 0.35, sz], [hx - 0.03, 0.35, sz], 0.07, '#8d9294');
  k.label('mirror', hx - 0.02, 1.58, sz, 1.84, 0.92, 'w', 1.25);
  k.box(hx - 0.04, 1.08, sz, 0.08, 0.025, 1.9, '#8d9294');
  k.col.solid(sx, sz, 0.5, 2.12);
  k.blockers.push({ x: sx, z: sz, w: 0.48, d: 2.1, top: 0.9 });

  // ---- the hand dryer, a full bin, paper that missed it
  k.box(hx - 0.1, 1.12, 1.15, 0.18, 0.3, 0.3, '#d7dade'); k.box(hx - 0.14, 1.07, 1.15, 0.08, 0.05, 0.12, '#55585e'); k.box(hx - 0.195, 1.3, 1.15, 0.006, 0.04, 0.06, '#ff3b30', true);
  k.cyl(hx - 0.28, 0.75, 0.19, 0, 0.55, '#55585e', 10); k.col.solid(hx - 0.28, 0.75, 0.38, 0.38);
  for (let i = 0; i < 26; i++) { const near = i < 7; k.flat(near ? hx - rng.range(0.2, 0.7) : rng.range(-2.3, 1.9), near ? 0.02 + i * 0.001 : 0.012 + i * 0.0002, near ? rng.range(0.4, 1.3) : rng.range(-0.9, 2.1), rng.range(0.05, 0.16), rng.range(0.04, 0.12), rng.pick(['#d8d2c0', '#cfc7b0', '#a9a292'])); }
  k.cyl(hx - 0.28, 0.75, 0.16, 0.55, 0.62, '#cfc7b0', 7);

  // ---- the way out, the writing
  k.box(1.4, 0, hz - 0.03, 1.06, 2.16, 0.05, '#20262a'); k.box(1.4, 0, hz - 0.065, 0.9, 2.06, 0.02, '#2f5258'); k.box(1.08, 1.0, hz - 0.1, 0.05, 0.2, 0.04, '#c9ccd0');
  k.label('g7', 1.4, 1.5, hz - 0.078, 0.6, 0.3, 'n', 1.1);
  k.label('notice', 0.35, 1.55, hz - 0.012, 0.56, 0.35, 'n', 1.1);
  k.label('g1', -hx + 0.012, 1.5, 0.6, 1.2, 0.6, 'e', 1.15); k.label('g2', -hx + 0.014, 1.15, -0.35, 1.0, 0.5, 'e', 1.15); k.label('g4', -hx + 0.012, 2.25, 0.1, 1.5, 0.75, 'e', 1.2); k.label('g6', -hx + 0.016, 0.8, 1.4, 0.8, 0.4, 'e', 1.15);
  k.label('g3', 0.55, 1.45, -hz + 0.012, 1.15, 0.58, 's', 1.15); k.label('g5', 1.45, 2.1, -hz + 0.014, 1.0, 0.5, 's', 1.15); k.label('g4', 1.6, 0.85, -hz + 0.012, 0.8, 0.4, 's', 1.1);
  k.label('g6', -1.2, 1.5, hz - 0.012, 0.9, 0.45, 'n', 1.15); k.label('g3', -2.0, 0.95, hz - 0.012, 0.7, 0.35, 'n', 1.1); k.label('g2', -2.02, 1.42, front + 0.024, 0.7, 0.35, 's', 1.2); k.label('g5', 2.1, 2.3, hz - 0.012, 0.8, 0.4, 'n', 1.1);

  // ---- the wet floor and the yellow sign about it
  const puddle = (x: number, z: number, r: number, y: number, color: string): void => {
    const rim: P[] = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * Math.PI * 2, d = r * rng.range(0.55, 1.2); return [x + Math.sin(a) * d, y, z + Math.cos(a) * d]; });
    for (let i = 0; i < 11; i++) k.glass.tri([x, y, z], rim[i], rim[(i + 1) % 11], color, 1);
  };
  [[1.6, -0.3, 0.55], [0.6, 0.5, 0.75], [-1.2, -0.4, 0.5], [-0.3, 1.3, 0.4], [1.9, -1.3, 0.35]].forEach(([x, z, r], i) => {
    for (let j = 0; j < 3; j++) puddle(x + rng.range(-0.1, 0.1), z + rng.range(-0.1, 0.1), r * (1 - j * 0.18), 0.026 + i * 0.001 + j * 0.0002, '#0b1a20');
    for (let j = 0; j < 4; j++) puddle(x + rng.range(-r, r) * 0.6, z + rng.range(-r, r) * 0.6, rng.range(0.04, 0.1), 0.033 + i * 0.001 + j * 0.0002, '#dff6ff');
  });
  { const x = -0.55, z = 0.75;
    k.art.quad([x - 0.17, 0, z + 0.14], [x + 0.17, 0, z + 0.14], [x + 0.13, 0.55, z], [x - 0.13, 0.55, z], 0xffffff, 1.2, uvOf(WC_ATLAS, 'wet'));
    k.solid.quad([x + 0.17, 0, z - 0.14], [x - 0.17, 0, z - 0.14], [x - 0.13, 0.55, z], [x + 0.13, 0.55, z], '#c79a12', 1);
    k.col.solid(x, z, 0.3, 0.26); }

  // ---- the tube's housing, and light baked from it
  k.box(-0.2, H - 0.07, 0.2, 1.3, 0.07, 0.18, '#8d9294');
  bakeLight(k, { w: W, d: D, h: H, ambient: [0.2, 0.24, 0.22], feet: [{ x: sx, z: sz, w: 0.48, d: 2.1 }, { x: -1.45, z: -1.7, w: 2.3, d: 1.3 }, { x: hx - 0.28, z: 0.75, w: 0.4, d: 0.4 }],
    lamps: [{ x: -0.2, y: H - 0.25, z: 0.2, r: 1.7, power: 0.85, color: [0.82, 1, 0.9] }, { x: hx - 0.5, y: 2.3, z: -0.6, r: 0.9, power: 0.5 }, { x: 1.4, y: 2.4, z: 1.9, r: 0.8, power: 0.45, color: [1, 0.3, 0.6] }] });
  const group = k.finish(deps.materials);
  const solidMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  (group.getObjectByName('solid') as THREE.Mesh).material = solidMat;
  const artMat = (group.getObjectByName('art') as THREE.Mesh).material as THREE.MeshBasicMaterial;
  if (artMat.name.startsWith('shop-atlas:clubwc')) artMat.alphaTest = 0.5;

  // ---- what moves: the tube and the drip
  const tubeMat = new THREE.MeshBasicMaterial({ color: '#effff4', fog: false });
  const tube = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.045, 0.06), tubeMat); tube.name = 'tube'; tube.position.set(-0.2, H - 0.095, 0.2); group.add(tube);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 5), new THREE.MeshBasicMaterial({ color: '#d8f2ff', fog: false }));
  drop.name = 'drip'; drop.position.set(hx - 0.24, 0.99, sz - 0.55); group.add(drop);
  // the people's light: the same number of lamps as the floor has, so nobody's shader is made again on the way in
  const lamp = new THREE.PointLight(0xe4fff0, 8, 7, 2); lamp.position.set(-0.2, 2.45, 0.2);
  const fill = new THREE.PointLight(0xffd9a8, 3, 5, 2); fill.position.set(1.0, 2.2, -0.8);
  group.add(lamp, fill);
  if (!k.phone) { const pink = new THREE.PointLight(0xff5cb0, 2.5, 5, 2); pink.position.set(1.4, 2.3, 1.7); group.add(pink); }

  // ---- sometimes somebody at the sink: the first time, the third, and so on
  let visits = 0, patron: HumanModel | null = null, wanted = false;
  const gone = (): void => {
    wanted = false;
    if (!patron) return;
    (patron.group.userData.lookRelease as (() => void) | undefined)?.();
    group.remove(patron.group); patron.group.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.dispose());
    patron = null;
  };
  const still = reduced();
  const camera: RoomCamSpec = { minX: -hx, maxX: hx, minZ: -hz, maxZ: hz, ceil: 2.75, dist: 2.4, height: 2.25, look: 1.1, fov: 72, blockers: k.blockers };

  return {
    id: WC_ID, group, spawn: { ...WC_ARRIVE }, spots: WC_SPOTS.map((s) => ({ ...s })), dancers: 0, camera,
    enter() { gone(); wanted = visits++ % 2 === 0; },
    leave: gone,
    update(t, beat) {
      // mostly on; now and then a stammer. Steady for somebody who asked for less motion.
      const u = t % 6.3, f = beat.dark ? 0.16 : still ? 1 : u > 5.2 && Math.sin(t * 47) + Math.sin(t * 29) > 0.4 ? 0.55 : 1 - 0.03 * Math.sin(t * 100);
      solidMat.color.setScalar(f);
      if (artMat.name.startsWith('shop-atlas:clubwc')) artMat.color.setScalar(f);
      tubeMat.color.set('#effff4').multiplyScalar(f * f);
      lamp.intensity = 8 * f * f;
      // a drop swells at the tap, then lets go
      const d = (t % 1.7) / 1.7, fall = Math.max(0, d - 0.75) / 0.25;
      drop.position.y = 0.99 - fall * fall * 0.1; drop.scale.setScalar(0.5 + Math.min(1, d / 0.75) * 0.6);
      if (wanted && !patron) {
        patron = person();
        if (patron) { patron.group.position.set(WC_PATRON.x, 0, WC_PATRON.z); patron.group.rotation.y = -WC_PATRON.heading; group.add(patron.group); }
      }
      if (patron) { // hands under the tap, a look up into the glass now and then
        const up = Math.max(0, Math.sin(t * 0.5)) ** 3;
        patron.torso.rotation.x = -0.22 + up * 0.14; patron.head.rotation.x = -0.3 + up * 0.42; patron.head.rotation.y = Math.sin(t * 0.37) * 0.2;
        for (let i = 0; i < 2; i++) { patron.arms[i].rotation.x = 0.42 + Math.sin(t * 5 + i * 3) * 0.04; patron.elbows[i].rotation.x = 0.85; patron.arms[i].rotation.z = (i ? 1 : -1) * 0.04; }
        patron.rig.position.y = Math.sin(t * 1.5) * 0.004;
      }
    },
  };
}

/** Puts the room in the door table (at run time, after the real map has moved the doors; its way out in a hurry is the club's). */
export function installClubWc(person: () => HumanModel | null): void {
  const def: InteriorDef = {
    id: WC_ID, name: 'the restroom', origin: { ...WC.origin }, w: WC.w, d: WC.d, h: WC.h, sign: '', inner: true,
    door: { ...INTERIORS.club.door }, build: (deps) => buildClubWc(deps, person),
  };
  INTERIORS[WC_ID] = def; EVENT_ID[WC_ID] = 'aftersloth:wc';
}

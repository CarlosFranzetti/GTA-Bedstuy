/**
 * ROOMS2: home. A small Bed-Stuy apartment a DJ lives in: decks over crates of records, a couch, a bed somebody just got out
 * of, a kitchenette, a radiator under a window that shows the hour across the street, plants, laundry on a chair, flyers.
 * Nothing in it says who lives here: no name, no number, no address.
 */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { INTERIORS } from '../defs';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from './kit';
import { foldingChair, disc } from './extra';
import { headphones, lpSpines, turntable } from './deli';
import type { AtlasDef, Panel } from './atlas';

const sign = (w: number, h: number, t: string, bg: string, fg: string): Panel => ({ kind: 'sign', w, h, text: t, bg, fg });
/** a gig poster: a big shape, one loud line */
const poster = (title: string, small: string, a: string, b: string): Panel => ({ kind: 'art', w: 192, h: 256, paint: (g, w, h) => {
  g.fillStyle = b; g.fillRect(0, 0, w, h);
  g.fillStyle = a; g.beginPath(); g.arc(w / 2, h * 0.46, 70, 0, 7); g.fill();
  g.strokeStyle = b; g.lineWidth = 3; for (let r = 20; r < 68; r += 8) { g.beginPath(); g.arc(w / 2, h * 0.46, r, 0, 7); g.stroke(); }
  g.fillStyle = '#f7f1df'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '40px "Anton", Impact, sans-serif'; g.fillText(title, w / 2, 32, w - 12);
  g.font = '24px "Barlow Condensed", sans-serif'; g.fillText(small, w / 2, h - 34, w - 12);
  g.fillStyle = 'rgba(255,255,240,0.55)'; for (const [x, y] of [[-4, -2], [w - 30, -2], [w - 26, h - 14]]) g.fillRect(x, y, 34, 16); // tape
} });

export const HOME_ATLAS: AtlasDef = {
  name: 'home',
  panels: {
    p1: poster('LOW END', 'all night, no requests', '#e0447c', '#1d1d2c'),
    p2: poster('STOOP', 'sundays till the cops', '#ffb347', '#22506a'),
    p3: poster('SUB LEVEL', 'bring earplugs', '#8dff9a', '#2b1d3a'),
    fly1: sign(128, 176, 'OPEN|DECKS|monday|be kind', '#ffd23f', '#1c1c1c'),
    fly2: sign(128, 176, 'RENT|PARTY|bring ice|and money', '#c8372a', '#fff4c8'),
    note: sign(128, 128, 'BUY MILK|call back|the man|about the needle', '#fff2a0', '#22242a'),
    menu: sign(96, 176, 'TEN MORE|MINUTES|KITCHEN|we deliver-ish', '#f7f3e6', '#a5262a'),
    cal: sign(160, 192, 'MARCH|still|MARCH', '#f4efdd', '#7a1f1f'),
    spines: lpSpines(51),
    pantry: { kind: 'goods', w: 384, h: 64, what: 'can', seed: 52 },
  },
};

/** the sky and the street across the way, by the hour: [hour, sky top, sky low, brick, window glass, room light] */
const HOURS: Array<[number, string, string, string, string, string]> = [
  [0, '#0b1330', '#232c4c', '#241d2a', '#2a3040', '#b9a596'], [5, '#141f45', '#4a4a6a', '#2e2430', '#343c4c', '#bcaa9c'],
  [6.8, '#6b7fb8', '#f2b48a', '#7a4636', '#54606c', '#e6d2c0'], [9, '#7fb2e8', '#d9ecf7', '#a4593f', '#46535f', '#ffffff'],
  [16, '#6fa4de', '#e8e4d0', '#aa5a3c', '#46535f', '#fff6e8'], [18.8, '#44609e', '#f6b36c', '#8a4230', '#5c5058', '#ffdcb8'],
  [20.4, '#1b2450', '#6a4a6c', '#3a2630', '#343c4c', '#cbb29c'], [24, '#0b1330', '#232c4c', '#241d2a', '#2a3040', '#b9a596'],
];
export function skyAt(hour: number): { top: THREE.Color; low: THREE.Color; brick: THREE.Color; glass: THREE.Color; room: THREE.Color; night: number } {
  const h = ((hour % 24) + 24) % 24;
  let i = 1; while (i < HOURS.length - 1 && HOURS[i][0] < h) i++;
  const a = HOURS[i - 1], b = HOURS[i], t = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0])));
  const mix = (n: 1 | 2 | 3 | 4 | 5): THREE.Color => new THREE.Color(a[n]).lerp(new THREE.Color(b[n]), t);
  const night = h >= 20 || h < 5.5 ? 1 : h >= 18.5 ? (h - 18.5) / 1.5 : h < 7 ? (7 - h) / 1.5 : 0;
  return { top: mix(1), low: mix(2), brick: mix(3), glass: mix(4), room: mix(5), night };
}

/** what is seen through the window: one mesh of flat quads, recoloured when the hour moves */
class View {
  private readonly pos: number[] = [];
  private readonly kind: number[] = [];
  private readonly col: Float32Array;
  readonly mesh: THREE.Mesh;
  private last = -99;
  /** u runs along the wall (south is +), v up; 0 top of sky, 1 low sky, 2 brick, 3 stone, 4 glass, 5 lit glass (dark by day), 6 frame */
  constructor(private readonly x: number, private readonly zc: number, w: number, y0: number, y1: number) {
    const rng = new Rng('home-view');
    this.quad(-w / 2, y0, w / 2, y1, 0, 1, 0);
    // three row houses across the street
    let u = -w / 2;
    for (const [bw, roof] of [[0.82, 0.86], [0.78, 0.74], [0.8, 0.94]]) {
      const top = y0 + (y1 - y0) * roof - 0.12;
      this.quad(u, y0, u + bw, top, 2, 2, 1);
      this.quad(u - 0.01, top, u + bw + 0.01, top + 0.07, 3, 3, 2);
      this.quad(u + bw - 0.015, y0, u + bw, top, 3, 3, 2);
      for (let row = 0; top - 0.3 - row * 0.32 > y0; row++) for (let i = 0; i < 3; i++) {
        const wx = u + 0.1 + i * (bw - 0.2) / 3 + 0.02, wy = top - 0.27 - row * 0.32;
        this.quad(wx - 0.015, wy - 0.02, wx + 0.14, wy + 0.19, 3, 3, 2);
        const k = rng.chance(0.4) ? 5 : 4;
        this.quad(wx, wy, wx + 0.125, wy + 0.17, k, k, 3);
      }
      u += bw;
    }
    // the sash
    for (const s of [-w / 2 + 0.02, 0, w / 2 - 0.02]) this.quad(s - 0.025, y0, s + 0.025, y1, 6, 6, 4);
    for (const v of [y0 + 0.02, (y0 + y1) / 2, y1 - 0.02]) this.quad(-w / 2, v - 0.02, w / 2, v + 0.02, 6, 6, 5);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    this.col = new Float32Array(this.pos.length);
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    this.mesh.name = 'window-view';
  }
  private quad(u0: number, v0: number, u1: number, v1: number, lowKind: number, topKind: number, layer: number): void {
    const x = this.x + layer * 0.002, z0 = this.zc + u0, z1 = this.zc + u1;
    // seen from the east, so south (+z) is on the left
    const p = [[z1, v0, lowKind], [z0, v0, lowKind], [z0, v1, topKind], [z1, v1, topKind]];
    for (const i of [0, 1, 2, 0, 2, 3]) { this.pos.push(x, p[i][1], p[i][0]); this.kind.push(lowKind === 0 ? (p[i][2] === 0 ? 1 : 0) : p[i][2]); }
  }
  set(hour: number): ReturnType<typeof skyAt> | null {
    if (Math.abs(hour - this.last) < 0.05) return null;
    this.last = hour;
    const s = skyAt(hour);
    const c = [s.top, s.low, s.brick, s.brick.clone().multiplyScalar(1.45), s.glass,
      s.glass.clone().lerp(new THREE.Color('#ffd27a'), s.night), new THREE.Color('#d8d0c4').multiplyScalar(1 - 0.55 * s.night)];
    this.kind.forEach((k, i) => c[k].toArray(this.col, i * 3));
    this.mesh.geometry.getAttribute('color').needsUpdate = true;
    return s;
  }
}

export function buildHome(deps: RoomDeps): Room {
  const def = INTERIORS.home; const { w, d, h } = def;
  const k = new ShopKit('home', deps, def.origin, HOME_ATLAS);
  const rng = new Rng('rooms2-home');
  const hx = w / 2, hz = d / 2;
  k.solid.dim = 0.9;
  k.col.walls(w, d);
  // boards, walls, ceiling
  for (let i = 0; i < 20; i++) {
    let z = -hz;
    while (z < hz - 0.01) { const len = Math.min(hz - z, rng.range(0.9, 2.6)); k.flat(-hx + 0.2 + i * 0.4, 0.004, z + len / 2, 0.39, len - 0.01, rng.pick(['#8a6038', '#7d5531', '#94683e', '#85592f']), true, 0.94); z += len; }
  }
  k.flat(0, 0, 0, w, d, '#2f2318'); k.flat(0, h, 0, w, d, '#d8d0c2', false);
  for (const [f, x, z, len, c, s] of [['s', 0, -hz, w, '#6f8a86', 1], ['n', 0, hz, w, '#c3ad90', 0.88], ['e', -hx, 0, d, '#c9b497', 0.95], ['w', hx, 0, d, '#c3ad90', 0.82]] as const) {
    const ix = f === 'e' ? 0.008 : f === 'w' ? -0.008 : 0, iz = f === 's' ? 0.008 : f === 'n' ? -0.008 : 0;
    k.face(x, h / 2, z, len, h, f, c, s);
    k.face(x + ix, 0.08, z + iz, len, 0.16, f, '#e2d8c6', s); k.face(x + ix, h - 0.05, z + iz, len, 0.1, f, '#e2d8c6', s);
  }
  for (const [x, z, gw, gd] of [[0, -hz + 0.05, w, 0.1], [0, hz - 0.05, w, 0.1], [-hx + 0.05, 0, 0.1, d], [hx - 0.05, 0, 0.1, d]]) k.contact(x, z, gw, gd);
  // rug under the middle of the room
  k.flat(0.2, 0.009, 0.3, 3.0, 2.2, '#d9b36a'); k.flat(0.2, 0.01, 0.3, 2.84, 2.04, '#8c3b3b'); k.flat(0.2, 0.011, 0.3, 2.1, 1.3, '#2f4858'); k.flat(0.2, 0.012, 0.3, 1.7, 0.9, '#b86a4a');
  for (let i = 0; i < 18; i++) for (const s of [-1, 1]) k.flat(0.2 + s * 1.56, 0.012, -0.72 + i * 0.12, 0.12, 0.035, '#d9c9a0');

  // ---- the radiator under the window (the view itself is its own mesh)
  const wz = -0.5;
  k.face(-hx + 0.012, 1.6, wz, 2.62, 1.62, 'e', '#e2d8c6');
  k.box(-hx + 0.11, 0.82, wz, 0.22, 0.06, 2.8, '#e2d8c6');
  for (let i = 0; i < 17; i++) k.box(-hx + 0.13, 0.12, wz - 0.64 + i * 0.08, 0.14, 0.56, 0.05, i % 2 ? '#c9c4b8' : '#d8d3c6');
  k.box(-hx + 0.13, 0.62, wz, 0.1, 0.05, 1.38, '#b9b4a8'); k.box(-hx + 0.13, 0.16, wz, 0.1, 0.05, 1.38, '#b9b4a8'); k.box(-hx + 0.13, 0.1, wz + 0.76, 0.05, 0.14, 0.05, '#8d9294');
  k.col.solid(-hx + 0.14, wz, 0.28, 1.45);
  const plant = (x: number, z: number, y: number, r: number, leaves: number): void => {
    k.cyl(x, z, r, y, y + r * 1.7, '#a8583a', 8); k.cyl(x, z, r * 1.12, y + r * 1.55, y + r * 1.8, '#b8643f', 8);
    for (let i = 0; i < leaves; i++) { const a = rng.range(0, 7), u = rng.range(0.1, 1.3) * r, ly = y + r * 1.8 + rng.range(0.02, r * 3); k.box(x + Math.cos(a) * u * 0.4, y + r * 1.7, z + Math.sin(a) * u * 0.4, 0.008, ly - y - r * 1.7, 0.008, '#5a7a38'); k.ball(x + Math.cos(a) * u, ly, z + Math.sin(a) * u, r * rng.range(0.4, 0.65), rng.pick(['#3f6b35', '#527a3c', '#6d8f45', '#2f5a30'])); }
  };
  plant(-hx + 0.11, wz - 1.05, 0.88, 0.07, 7); plant(-hx + 0.11, wz + 1.1, 0.88, 0.09, 9);
  k.box(-hx + 0.11, 0.88, wz + 0.55, 0.06, 0.11, 0.06, '#e9e4d4'); // a mug left on the sill
  plant(-hx + 0.34, -1.95, 0, 0.19, 18); k.col.solid(-hx + 0.34, -1.95, 0.42, 0.42);
  // a chair buried in laundry, in the corner
  foldingChair(k, -hx + 0.55, -hz + 0.6, 's', '#6b5a48'); k.col.solid(-hx + 0.55, -hz + 0.6, 0.55, 0.55);
  for (let i = 0; i < 22; i++) k.ball(-hx + 0.55 + rng.range(-0.17, 0.17), 0.52 + rng.range(0, 0.36) * (i < 14 ? 0.7 : 1), -hz + 0.6 + rng.range(-0.15, 0.15), rng.range(0.11, 0.19), rng.pick(['#39434d', '#d8d3c4', '#3d5f7c', '#8f3a32', '#b89a45', '#4a6a50']));
  k.box(-hx + 0.62, 0.3, -hz + 0.84, 0.12, 0.4, 0.04, '#3d5f7c'); k.box(-hx + 0.42, 0.45, -hz + 0.83, 0.1, 0.28, 0.04, '#d8d3c4');
  k.flat(-hx + 1.1, 0.014, -hz + 1.0, 0.09, 0.26, '#e9e4d4'); // the other sock is elsewhere

  // ---- the record shelf on the north wall: cubes full of spines, things on top
  const sx = -0.62, sz = -hz + 0.24;
  for (const y of [0, 0.42, 0.84, 1.26]) k.box(sx, y, sz, 2.8, 0.045, 0.42, '#b08a58');
  for (let i = 0; i <= 6; i++) k.box(sx - 1.38 + i * 0.46, 0, sz, 0.045, 1.3, 0.42, '#b08a58');
  k.box(sx, 0, sz - 0.2, 2.8, 1.3, 0.02, '#5c3f26');
  for (let c = 0; c < 6; c++) for (let r = 0; r < 3; r++) {
    const x = sx - 1.15 + c * 0.46;
    if ((c * 2 + r) % 7 === 3) { plant(x, sz + 0.05, 0.045 + r * 0.42, 0.06, 4); continue; }
    k.label('spines', x, 0.215 + r * 0.42, sz + 0.14 + ((c + r) % 3) * 0.012, 0.415 - (r % 2) * 0.03, 0.33, 's', 0.8 + ((c * 3 + r) % 4) * 0.07);
  }
  k.col.solid(sx, sz, 2.8, 0.44);
  plant(sx - 1.1, sz, 1.305, 0.11, 12); headphones(k, sx + 0.2, 1.31, sz + 0.05);
  k.box(sx + 0.85, 1.305, sz, 0.34, 0.24, 0.26, '#8a6a42'); k.box(sx + 0.85, 1.4, sz + 0.132, 0.16, 0.08, 0.008, '#e9e4d4');
  k.label('p1', -1.35, 2.05, -hz + 0.02, 0.66, 0.88, 's'); k.label('p2', -0.52, 2.0, -hz + 0.02, 0.62, 0.83, 's'); k.label('p3', 0.35, 2.08, -hz + 0.02, 0.66, 0.88, 's');

  // ---- the decks: a table over crates of records, a speaker either side
  const dx = 2.6, dz = -hz + 0.55;
  k.box(dx, 0.8, dz, 2.36, 0.06, 0.68, '#2b2b30');
  for (const s of [-1.14, 0, 1.14]) k.box(dx + s, 0, dz, 0.06, 0.8, 0.6, '#1c1c20');
  for (let i = 0; i < 4; i++) {
    const x = dx - 0.84 + i * 0.56, c = i % 2 ? '#2b4f9e' : '#b8642a';
    k.box(x, 0.02, dz + 0.04, 0.48, 0.3, 0.46, c); k.face(x, 0.25, dz + 0.272, 0.16, 0.05, 's', '#14141a');
    for (let j = 0; j < 9; j++) k.box(x - 0.19 + j * 0.047, 0.3, dz + 0.04, 0.03, 0.1 + rng.next() * 0.035, 0.34, rng.pick(['#e9e2cd', '#22242a', '#e63946', '#3a86ff', '#d9a72a', '#4a6a50']));
  }
  k.block(dx, dz, 2.36, 0.68, 0.92);
  turntable(k, dx - 0.66, 0.86, dz, '#e63946'); turntable(k, dx + 0.66, 0.86, dz, '#ffd23f');
  k.box(dx, 0.86, dz, 0.42, 0.08, 0.42, '#1a1a1e');
  for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) k.cyl(dx - 0.12 + i * 0.12, dz - 0.15 + j * 0.07, 0.018, 0.94, 0.965, '#d9d9d9', 6); k.box(dx - 0.12 + i * 0.12, 0.941, dz + 0.1, 0.012, 0.008, 0.13, '#555a60'); k.box(dx - 0.12 + i * 0.12, 0.945, dz + 0.08 + i * 0.025, 0.045, 0.018, 0.025, '#e9e9e9'); }
  k.box(dx + 0.12, 0.945, dz + 0.18, 0.02, 0.01, 0.02, '#8dff9a', true);
  k.box(dx - 0.2, 0.86, dz + 0.27, 0.11, 0.02, 0.08, '#e9e4d4'); k.cyl(dx + 1.05, dz + 0.22, 0.04, 0.86, 0.96, '#8a1f24', 7);
  for (const x of [1.1, 3.74]) {
    const z = -hz + 0.3;
    for (const s of [-0.1, 0.1]) k.box(x + s, 0, z, 0.03, 0.82, 0.2, '#2a2c30');
    k.box(x, 0.82, z, 0.34, 0.56, 0.32, '#141418'); disc(k, x, 0.98, z + 0.162, 0.11, 's', '#33363c', 12); disc(k, x, 0.98, z + 0.164, 0.045, 's', '#6b7075', 10); disc(k, x, 1.24, z + 0.162, 0.05, 's', '#3c3f46', 8);
    k.col.solid(x, z, 0.38, 0.36);
  }
  k.label('fly1', 2.0, 1.72, -hz + 0.02, 0.42, 0.58, 's'); k.label('note', 2.55, 1.62, -hz + 0.021, 0.3, 0.3, 's'); k.label('fly2', 3.15, 1.75, -hz + 0.022, 0.42, 0.58, 's');
  k.box(dx, 2.32, -hz + 0.06, 1.9, 0.03, 0.03, '#141416'); for (let i = 0; i < 9; i++) k.ball(dx - 0.9 + i * 0.225, 2.29 - Math.sin((i / 8) * Math.PI) * 0.07, -hz + 0.08, 0.028, ['#ffd27a', '#ff8a5c', '#8ad4ff'][i % 3]);

  // ---- the couch, facing the decks, with a blanket nobody folded
  const cx = 1.9, cz = 1.85;
  k.box(cx, 0.1, cz, 2.0, 0.28, 0.9, '#31536b');
  for (const s of [-0.46, 0.46]) { k.box(cx + s, 0.38, cz - 0.06, 0.86, 0.14, 0.72, '#3f6784'); k.box(cx + s, 0.5, cz + 0.29, 0.86, 0.42, 0.2, '#3d5a73'); }
  k.box(cx, 0.1, cz + 0.42, 2.0, 0.82, 0.14, '#31536b');
  for (const s of [-1.04, 1.04]) k.box(cx + s, 0.1, cz, 0.16, 0.54, 0.92, '#2c4a61');
  for (const s of [-0.9, 0.9]) for (const t of [-0.36, 0.36]) k.box(cx + s, 0, cz + t, 0.07, 0.1, 0.07, '#3b2a1a');
  k.box(cx - 0.7, 0.52, cz + 0.08, 0.36, 0.3, 0.14, '#d9a72a'); k.box(cx + 0.72, 0.52, cz + 0.1, 0.32, 0.28, 0.13, '#e9e4d4');
  k.box(cx + 0.45, 0.52, cz - 0.08, 0.55, 0.035, 0.66, '#8a3f4a'); k.box(cx + 0.45, 0.2, cz - 0.445, 0.55, 0.33, 0.035, '#8a3f4a');
  k.block(cx, cz + 0.05, 2.1, 0.95, 0.95);
  k.box(3.45, 0, 2.0, 0.4, 0.5, 0.4, '#6b4a30'); k.cyl(3.4, 1.92, 0.045, 0.5, 0.6, '#f4f0e4', 7); k.box(3.5, 0.5, 2.08, 0.16, 0.03, 0.22, '#c8372a'); k.col.solid(3.45, 2.0, 0.42, 0.42);
  // a tall lamp behind it
  k.cyl(3.6, 2.9, 0.18, 0, 0.04, '#2a2c30', 8); k.box(3.6, 0.04, 2.9, 0.03, 1.55, 0.03, '#c9a14a'); k.cyl(3.6, 2.9, 0.2, 1.52, 1.84, '#ffcf7a', 9); k.box(3.6, 1.5, 2.9, 0.22, 0.012, 0.22, '#fff1c4', true);
  k.col.solid(3.6, 2.9, 0.4, 0.4);

  // ---- the bed in the south-west corner, slept in
  const bx = -hx + 1.1, bz = hz - 1.3;
  k.box(bx, 0.06, bz, 1.6, 0.18, 2.0, '#6b4a30'); k.box(bx, 0.24, bz, 1.52, 0.2, 1.92, '#e6e2d6');
  k.box(bx, 0.06, bz + 1.02, 1.6, 0.86, 0.08, '#5e432f');
  k.box(bx - 0.36, 0.44, bz + 0.68, 0.6, 0.13, 0.36, '#f4f2ea'); k.box(bx + 0.38, 0.44, bz + 0.7, 0.58, 0.09, 0.34, '#e9e6da');
  // the duvet, thrown back diagonally
  for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) {
    const x = bx - 0.66 + j * 0.264, z = bz - 0.84 + i * 0.2;
    if (i > 3 && j > 6 - i) continue;
    k.box(x + rng.range(-0.02, 0.02), 0.43, z, 0.27, 0.05 + rng.next() * 0.09, 0.22, (i + j) % 5 === 0 ? '#46628f' : '#526f9c');
  }
  for (let i = 0; i < 8; i++) k.ball(bx + 0.45 - i * 0.12 + rng.range(-0.04, 0.04), 0.52, bz - 0.1 + i * 0.075, rng.range(0.08, 0.12), '#7189b4');
  k.box(bx + 0.8, 0.02, bz - 0.55, 0.05, 0.44, 0.7, '#526f9c'); // hanging off the side
  k.block(bx, bz, 1.6, 2.04, 0.6);
  k.box(-hx + 0.22, 0, hz - 2.55, 0.4, 0.52, 0.4, '#6b4a30'); k.cyl(-hx + 0.22, hz - 2.55, 0.015, 0.52, 0.78, '#c9a14a', 5); k.cyl(-hx + 0.22, hz - 2.55, 0.14, 0.76, 0.98, '#ffd98a', 9); k.box(-hx + 0.3, 0.52, hz - 2.42, 0.12, 0.08, 0.07, '#14141a'); k.face(-hx + 0.362, 0.56, hz - 2.42, 0.06, 0.04, 'e', '#ff5a4a', 1.9);
  k.col.solid(-hx + 0.22, hz - 2.55, 0.42, 0.42);
  for (const [x, z, c] of [[-1.9, 1.1, '#e9e4d4'], [-1.72, 1.28, '#e9e4d4']] as const) { k.box(x, 0.012, z, 0.12, 0.08, 0.28, c); k.box(x, 0.012, z - 0.02, 0.13, 0.025, 0.3, '#c8372a'); }
  k.label('p2', -hx + 0.02, 1.7, 2.3, 0.6, 0.8, 'e');

  // ---- the kitchenette on the east wall, and the fridge
  const kx = hx - 0.33;
  k.box(kx, 0, -0.5, 0.62, 0.86, 2.0, '#4a6a5c'); k.box(kx - 0.01, 0.86, -0.5, 0.66, 0.05, 2.04, '#d9cfb4');
  for (let i = 0; i < 4; i++) { const z = -1.25 + i * 0.5; k.face(kx - 0.312, 0.45, z, 0.44, 0.72, 'w', '#547564'); k.box(kx - 0.33, 0.66, z + 0.14, 0.02, 0.1, 0.02, '#c9a14a'); }
  k.block(kx, -0.5, 0.64, 2.02, 0.91);
  k.box(kx, 0.912, -1.15, 0.44, 0.012, 0.46, '#8d9294'); k.box(kx, 0.916, -1.15, 0.34, 0.012, 0.36, '#5a6064'); k.box(kx + 0.22, 0.91, -1.15, 0.03, 0.2, 0.03, '#c9ccd0'); k.box(kx + 0.13, 1.09, -1.15, 0.18, 0.025, 0.03, '#c9ccd0');
  for (const z of [-0.45, -0.1]) { k.cyl(kx, z, 0.13, 0.91, 0.925, '#1d1e21', 10); k.cyl(kx, z, 0.07, 0.925, 0.93, '#3c3d40', 8); }
  k.cyl(kx, -0.45, 0.11, 0.93, 1.06, '#b3261a', 9); k.box(kx - 0.16, 1.0, -0.45, 0.14, 0.02, 0.025, '#1d1e21'); k.ball(kx, 1.08, -0.45, 0.03, '#1d1e21');
  k.box(kx + 0.08, 0.91, 0.2, 0.2, 0.24, 0.16, '#2a2c30'); k.cyl(kx - 0.08, 0.3, 0.04, 0.91, 1.01, '#e9e4d4', 7); k.cyl(kx - 0.04, 0.42, 0.04, 0.91, 1.01, '#2b6c9e', 7);
  k.box(hx - 0.16, 1.55, -0.5, 0.32, 0.04, 2.0, '#8a6a42'); k.label('pantry', hx - 0.2, 1.71, -0.5, 1.8, 0.28, 'w');
  k.box(hx - 0.16, 1.95, -0.5, 0.32, 0.04, 2.0, '#8a6a42'); for (let i = 0; i < 9; i++) k.cyl(hx - 0.17, -1.35 + i * 0.21, 0.06, 1.99, 2.07 + (i % 3) * 0.05, ['#e9e4d4', '#2f5d4a', '#c9a14a'][i % 3], 7);
  const fz = 0.86;
  k.box(kx - 0.01, 0, fz, 0.66, 1.72, 0.66, '#e9e6dc'); k.face(kx - 0.345, 1.22, fz, 0.66, 0.015, 'w', '#8d9294');
  for (const y of [0.85, 1.42]) k.box(kx - 0.37, y, fz - 0.24, 0.04, 0.26, 0.035, '#aab0b4');
  k.label('menu', kx - 0.352, 1.47, fz + 0.14, 0.18, 0.33, 'w'); k.label('note', kx - 0.353, 0.9, fz + 0.06, 0.24, 0.24, 'w');
  for (const [y, z, c] of [[1.64, 0.12, '#e63946'], [1.07, -0.05, '#3a86ff'], [1.02, 0.18, '#ffd60a']] as const) k.box(kx - 0.352, y, fz + z, 0.015, 0.04, 0.04, c);
  k.block(kx - 0.01, fz, 0.68, 0.68, 1.72);
  plant(kx, fz, 1.72, 0.1, 8);

  // ---- the door wall: the door and its chain, coats, shoes, the calendar
  const z = hz - 0.03;
  k.face(0, 1.12, z, 1.14, 2.24, 'n', '#e2d8c6'); k.face(0, 1.07, z - 0.008, 0.98, 2.12, 'n', '#6b4226');
  for (const [y, ph] of [[1.56, 0.72], [0.6, 0.72]] as const) k.face(0, y, z - 0.016, 0.7, ph, 'n', '#7a4c2c');
  k.box(-0.36, 1.02, z - 0.06, 0.06, 0.06, 0.07, '#c9a14a'); k.box(-0.36, 1.22, z - 0.04, 0.06, 0.09, 0.03, '#c9ccd0'); for (let i = 0; i < 6; i++) k.ball(-0.36 + i * 0.035, 1.34 - Math.sin((i / 5) * Math.PI) * 0.06, z - 0.05, 0.014, '#c9ccd0'); disc(k, 0, 1.62, z - 0.03, 0.022, 'n', '#1d1e21', 6);
  k.box(1.25, 1.66, z - 0.04, 0.9, 0.08, 0.05, '#5e432f');
  for (const [x, c, l] of [[0.98, '#2c3440', 0.85], [1.33, '#8f3a32', 0.62]] as const) { k.box(x, 1.66 - l, z - 0.12, 0.3, l, 0.14, c); k.box(x, 1.62, z - 0.1, 0.13, 0.12, 0.08, c); }
  k.ball(1.66, 1.62, z - 0.1, 0.1, '#1d1e21');
  for (let i = 0; i < 3; i++) for (const s of [-0.08, 0.08]) { k.box(0.82 + i * 0.36 + s, 0.012, z - 0.22 - (i === 2 ? 0.1 : 0), 0.11, 0.09, 0.28, ['#e9e4d4', '#1d1e21', '#b89a45'][i]); }
  k.label('cal', -1.1, 1.6, z - 0.01, 0.42, 0.5, 'n'); k.label('fly1', -1.62, 1.55, z - 0.012, 0.34, 0.47, 'n');
  k.flat(0, 0.013, hz - 0.45, 1.0, 0.55, '#3a3d30');
  // a ceiling lamp and its pool, a pool at the tall lamp
  k.cyl(0, 0, 0.24, h - 0.14, h - 0.02, '#f0e2bc', 10); k.box(0, h - 0.16, 0, 0.26, 0.02, 0.26, '#fff0c4', true);

  const view = new View(-hx + 0.03, wz, 2.4, 0.9, 2.3);
  const solidMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const hour = (): number => deps.getHour?.() ?? 14;
  const relight = (): void => { const s = view.set(hour()); if (s) solidMat.color.copy(s.room); };
  const group = k.finish(deps.materials);
  const solid = group.getObjectByName('solid') as THREE.Mesh;
  solid.material = solidMat;
  relight();
  group.add(view.mesh);

  const spots: Spot[] = [
    { id: 'exit', kind: 'exit', x: 0, z: d / 2 - 0.7, r: 1.3, label: 'Leave the apartment' },
    { id: 'decks', kind: 'dj', x: dx, z: dz + 1.1, r: 1.6, label: 'Play the turntables' },
    { id: 'couch', kind: 'couch', x: 1.9, z: 0.6, r: 1.5, label: 'Sit on the couch', seat: { x: 1.73, z: 1.9, heading: 0, y: 0.52 } },
    { id: 'window', kind: 'window', x: -w / 2 + 1.2, z: -0.5, r: 1.5, label: 'Look out the window' },
  ];
  return {
    id: 'home', group, spawn: { x: 0, z: d / 2 - 1.5, heading: 0 }, dancers: 0, spots,
    camera: { minX: -hx, maxX: hx, minZ: -hz, maxZ: hz, ceil: h, dist: 2.4, height: 2.2, look: 1.15, fov: 70, blockers: k.blockers },
    update(t) { k.idle(t); relight(); },
  };
}

/**
 * WAXSHOP: The Wax Museum from the street. A record about 1.1 m across turns on a bracket over the pavement (grooves, a label
 * each side, a real edge, a neon rim), a board in our own drawn lettering, a display window with sleeves on little stands and
 * cards written by hand, and a glass door papered with flyers. Local frame: +z out to the street, +x to the viewer's right.
 */
import * as THREE from 'three';
import { cameoFlyer } from './afterloftFlyer';
import { sleeveSvg } from '@/ui/sleeve';
import type { DoorDef } from '../defs';
import { handLetter, signLetter } from './handLetters';
import { paintSvg } from './svgPaint';
import { ODD_SLEEVES, shopStock } from './waxStock';

/** metres across the record */
export const VINYL_D = 1.1;
/** where the record hangs: along the front (left of the door), its height, and how far out its middle stands */
export const VINYL_AT = { x: -1.12, y: 3.38, out: 0.76 };
/** nothing of the front reaches further left than this (the Afterloft door is 7 m along that way) */
export const FRONT_LEFT = -1.75, FRONT_RIGHT = 3.45;

export interface WaxFront { group: THREE.Group; update(dt: number, hour: number): void }

const AW = 1024, AH = 512;
type R = [number, number, number, number];
const RECT = {
  board: [0, 0, 1024, 224], win0: [0, 224, 144, 144], win1: [144, 224, 144, 144], win2: [288, 224, 144, 144], win3: [432, 224, 144, 144], win4: [576, 224, 144, 144], win5: [720, 224, 144, 144],
  card0: [864, 224, 160, 72], card1: [864, 296, 160, 72], card2: [864, 368, 160, 72],
  after: [0, 368, 96, 136], f1: [96, 368, 96, 136], f2: [192, 368, 96, 136], f3: [288, 368, 96, 136], open: [384, 368, 192, 72], vinylCard: [576, 368, 288, 72],
} satisfies Record<string, R>;

function paintAtlas(g: CanvasRenderingContext2D): void {
  const into = ([x, y, w, h]: R, draw: (w: number, h: number) => void): void => { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(w, h); g.restore(); };
  into(RECT.board, (w, h) => {
    g.fillStyle = '#152826'; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 13) { g.fillStyle = `rgba(255,240,210,${0.015 + ((y * 7) % 5) * 0.006})`; g.fillRect(0, y, w, 2); } // old boards under the paint
    g.strokeStyle = '#d9a441'; g.lineWidth = 6; g.strokeRect(11, 11, w - 22, h - 22); g.lineWidth = 2; g.strokeRect(22, 22, w - 44, h - 44);
    signLetter(g, 'THE WAX MUSEUM', w / 2, 92, 92, '#f2b84a', '#fff3cf', '#7a1f1f', w - 90);
    handLetter(g, 'NO FIGURES INSIDE', w / 2, 173, 40, { color: '#efe6cc', weight: 0.14, maxW: w - 180 });
    for (const x of [76, w - 76]) { g.strokeStyle = '#efe6cc'; for (const r of [24, 18, 12]) { g.lineWidth = 2; g.beginPath(); g.arc(x, 173, r, 0, 7); g.stroke(); } g.fillStyle = '#d9534a'; g.beginPath(); g.arc(x, 173, 7, 0, 7); g.fill(); }
  });
  const stock = shopStock();
  // the window shows what is really on sale, and one odd one
  const show = [stock[1], stock[3], stock[stock.length > 12 ? 9 : 4], stock[stock.length > 20 ? 19 : 6], stock[0], ODD_SLEEVES[5]];
  show.forEach((r, i) => into(RECT[`win${i}` as 'win0'], (w, h) => { g.fillStyle = r.colors[1]; g.fillRect(0, 0, w, h); paintSvg(g, sleeveSvg(r), w, h); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); }));
  const card = (key: keyof typeof RECT, lines: string[], bg: string, fg: string, seed: number): void => into(RECT[key], (w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const each = (h - 8) / lines.length;
    lines.forEach((l, i) => handLetter(g, l, w / 2, 4 + each * (i + 0.5), each * 0.64, { color: fg, jitter: 0.04, maxW: w - 16, seed: seed + i * 17 }));
  });
  card('card0', ['NEW IN', 'FRIDAY'], '#f4efdd', '#1d1a17', 3); card('card1', ['WE BUY', 'CRATES'], '#ffd23f', '#1d1a17', 5); card('card2', ['NO REQUESTS'], '#f4efdd', '#8a1f1f', 8);
  card('open', ['COME IN', 'DIG'], '#8a1f24', '#fff1d8', 9); card('vinylCard', ['USED + NEW WAX'], '#f4efdd', '#1d1a17', 12);
  if (cameoFlyer) into(RECT.after, (w, h) => cameoFlyer!(g, w, h));
  const fly = (key: 'f1' | 'f2' | 'f3' | 'after', a: string, b: string, c: string, bg: string, fg: string, n: number): void => into(RECT[key], (w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.2)';
    if (n % 2) { g.beginPath(); g.arc(w / 2, h * 0.57, w * 0.33, 0, 7); g.fill(); } else for (let i = 0; i < 5; i++) g.fillRect(8, h * 0.45 + i * 10, w - 16, 5 - i * 0.7);
    signLetter(g, a, w / 2, h * 0.17, h * 0.13, fg, bg, 'rgba(0,0,0,0.5)', w - 10);
    handLetter(g, b, w / 2, h * 0.34, h * 0.075, { color: fg, maxW: w - 10, jitter: 0.02, seed: n }); handLetter(g, c, w / 2, h * 0.9, h * 0.065, { color: fg, maxW: w - 10, jitter: 0.02, seed: n + 2 });
  });
  fly('f1', 'BASEMENT', 'SOUNDS', '$5 TILL 12', '#e0447c', '#fff6ea', 1); fly('f2', 'DUB', 'ON THE ROOF', 'BRING A CHAIR', '#e9e0c4', '#1f3b2c', 2); fly('f3', 'DECKS', 'LESSONS', 'ASK INSIDE', '#2b6c9e', '#f4f4f0', 3);
  if (!cameoFlyer) fly('after', 'ROOF', 'SLOW RECORDS', 'SUNDAY', '#3b2a5e', '#f6b45a', 4);
}

/** both sides of the record: black, grooved, two shallow fans of shine, the label and its hole */
function paintVinyl(g: CanvasRenderingContext2D, s: number): void {
  const c = s / 2;
  g.fillStyle = '#0d0d10'; g.fillRect(0, 0, s, s);
  for (let r = c * 0.4; r < c * 0.95; r += 3.2) { g.strokeStyle = (r / 3.2) % 3 < 1 ? '#2c2c33' : '#1a1a1f'; g.lineWidth = 1.2; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
  for (const r of [0.56, 0.71, 0.84]) { g.strokeStyle = '#050506'; g.lineWidth = 4; g.beginPath(); g.arc(c, c, c * r, 0, 7); g.stroke(); } // the gaps between tracks
  for (const at of [-0.85, 2.3]) for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(190,205,235,${0.028 * Math.sin(((i + 0.5) / 14) * Math.PI)})`;
    g.beginPath(); g.moveTo(c, c); g.arc(c, c, c * 0.95, at + i * 0.04, at + (i + 4) * 0.04); g.fill();
  }
  g.fillStyle = '#d9534a'; g.beginPath(); g.arc(c, c, c * 0.38, 0, 7); g.fill();
  g.fillStyle = '#f2b84a'; g.beginPath(); g.arc(c, c, c * 0.38, 0, Math.PI); g.fill();
  g.strokeStyle = '#2a1410'; g.lineWidth = 4; g.beginPath(); g.arc(c, c, c * 0.355, 0, 7); g.stroke();
  signLetter(g, 'THE WAX', c, c - c * 0.19, c * 0.13, '#fff3cf', '#d9534a', '#5a1010', c * 0.56);
  signLetter(g, 'MUSEUM', c, c + c * 0.18, c * 0.13, '#2a1410', '#f2b84a', 'rgba(255,240,200,0.5)', c * 0.6);
  g.fillStyle = '#0d0d10'; g.beginPath(); g.arc(c, c, c * 0.025, 0, 7); g.fill();
}

/** a canvas texture, painted now and once more when the page's fonts are in (null without a page) */
function canvasTex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); if (!g) return null;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const draw = (): void => { g.clearRect(0, 0, w, h); paint(g); t.needsUpdate = true; };
  draw(); void (document as Document & { fonts?: FontFaceSet }).fonts?.ready.then(draw);
  return t;
}

export function buildWaxFront(dr: DoorDef): WaxFront {
  const group = new THREE.Group(); group.name = 'wax-front';
  group.position.set(dr.x, 0, dr.z); group.rotation.y = Math.atan2(dr.outX, dr.outZ);

  // ---- the painted woodwork: one mesh, vertex colours
  const pos: number[] = [], col: number[] = [], nor: number[] = [];
  const colour = new THREE.Color();
  const push = (geo: THREE.BufferGeometry, color: string): void => {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.getAttribute('position'), n = g.getAttribute('normal');
    colour.set(color);
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(colour.r, colour.g, colour.b); }
  };
  /** a box by its middle in x and z and its foot in y */
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, color: string): void => push(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), color);
  // ---- panels of the atlas; `glow` ones are lit at night
  const art = { pos: [] as number[], uv: [] as number[], nor: [] as number[] }, lit = { pos: [] as number[], uv: [] as number[], nor: [] as number[] };
  const panel = (into: typeof art, key: keyof typeof RECT, x: number, y: number, z: number, w: number, h: number, tilt = 0, lean = 0): void => {
    const [ax, ay, aw, ah] = RECT[key], u0 = (ax + 1) / AW, u1 = (ax + aw - 1) / AW, v0 = 1 - (ay + ah - 1) / AH, v1 = 1 - (ay + 1) / AH;
    const c = Math.cos(tilt), s = Math.sin(tilt);
    const at = (a: number, b: number): number[] => [x + a * c - b * s, y + a * s + b * c, z - (b / h + 0.5) * lean];
    const q = [at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)], uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { into.pos.push(...q[i]); into.uv.push(...uv[i]); into.nor.push(0, 0, 1); }
  };

  // the board over the door and window, with a moulded frame and a hood
  const bx = 1.2, bw = 3.9, by = 2.56, bh = 0.86;
  box(bx, by, 0.15, bw, bh, 0.14, '#3a2a1c');
  box(bx, by + bh, 0.19, bw + 0.14, 0.07, 0.3, '#5a3d25'); box(bx, by - 0.05, 0.18, bw + 0.08, 0.05, 0.2, '#5a3d25');
  panel(lit, 'board', bx, by + bh / 2, 0.224, bw - 0.1, bh - 0.06);
  // goose-neck lamps over the board
  const bulbs: number[][] = [];
  for (const x of [bx - 1.25, bx, bx + 1.25]) {
    box(x, by + bh + 0.07, 0.2, 0.025, 0.14, 0.025, '#1d1a17'); box(x, by + bh + 0.2, 0.32, 0.025, 0.025, 0.26, '#1d1a17');
    push(new THREE.CylinderGeometry(0.03, 0.09, 0.09, 10).translate(x, by + bh + 0.17, 0.46), '#1f4a42');
    bulbs.push([x, by + bh + 0.12, 0.46]);
  }

  // the display window: a boarded bay with a dark teal back, two rows of sleeves on stands, the cards, a sill
  const wx = 2.02, ww = 2.3, y0 = 0.62, y1 = 2.42;
  box(wx, 0.08, 0.11, ww + 0.16, y0 - 0.14, 0.16, '#1c3a36'); // stall riser
  for (const x of [-0.55, 0.55]) box(wx + x, 0.2, 0.198, 0.9, 0.26, 0.02, '#152826');
  box(wx, y0 - 0.06, 0.17, ww + 0.24, 0.06, 0.3, '#8a6238'); // sill
  box(wx, y0, 0.085, ww, y1 - y0, 0.03, '#23302e');
  for (const x of [-ww / 2 - 0.04, ww / 2 + 0.04]) box(wx + x, y0, 0.17, 0.09, y1 - y0, 0.22, '#1c3a36');
  box(wx, y1, 0.17, ww + 0.17, 0.12, 0.22, '#1c3a36');
  box(wx, 1.5, 0.15, ww, 0.025, 0.14, '#8a6238'); // the middle shelf
  for (let i = 0; i < 3; i++) {
    for (const [y, k, s] of [[1.54, i, 0.56], [0.66, i + 3, 0.6]] as const) {
      const x = wx - 0.72 + i * 0.72 + (y > 1 ? 0 : 0.04), lean = 0.045;
      box(x, y, 0.19, 0.16, 0.035, 0.08, '#c29a66'); box(x, y, 0.13, 0.05, 0.22, 0.02, '#8a6238'); // the little stand
      panel(lit, `win${k}` as 'win0', x, y + 0.035 + s / 2, 0.2, s, s, ((i + k) % 3 - 1) * 0.025, lean);
    }
  }
  panel(lit, 'card0', wx - 0.36, 1.585, 0.245, 0.3, 0.135, -0.05); panel(lit, 'card1', wx + 0.38, 0.76, 0.25, 0.32, 0.145, 0.06); panel(lit, 'card2', wx + 0.36, 1.58, 0.246, 0.3, 0.135, 0.03);
  panel(art, 'vinylCard', wx, y1 + 0.06, 0.285, 0.8, 0.1);

  // the door: a dark wooden frame, a glass leaf papered with flyers, a kick plate and a brass handle
  for (const x of [-0.64, 0.64]) box(x, 0, 0.07, 0.16, 2.38, 0.14, '#1c3a36');
  box(0, 2.34, 0.07, 1.44, 0.14, 0.14, '#1c3a36'); box(0, 0, 0.11, 1.34, 0.12, 0.2, '#77706a');
  box(0, 0.1, 0.03, 1.12, 2.24, 0.06, '#4a3222');
  box(0, 0.84, 0.062, 0.9, 1.36, 0.01, '#2c3b40'); // the glass
  box(0, 0.22, 0.066, 0.86, 0.3, 0.012, '#8a6a3a');
  box(0.44, 0.9, 0.11, 0.04, 0.34, 0.04, '#d9b25a'); for (const y of [0.92, 1.2]) box(0.44, y, 0.085, 0.03, 0.03, 0.05, '#d9b25a');
  panel(art, 'after', -0.19, 1.57, 0.071, 0.36, 0.5, 0.02); panel(art, 'f1', 0.2, 1.72, 0.072, 0.29, 0.41, -0.05); panel(art, 'f2', 0.19, 1.27, 0.073, 0.28, 0.4, 0.04);
  panel(art, 'f3', -0.24, 1.08, 0.074, 0.25, 0.35, -0.03); panel(art, 'open', 0.0, 2.06, 0.075, 0.46, 0.17, -0.02);
  panel(art, 'f1', 0.68, 1.45, 0.145, 0.13, 0.19, 0.03);

  // the bracket the record hangs from
  const { x: vx, y: vy, out: vo } = VINYL_AT, R2 = VINYL_D / 2, arm = vy + R2 + 0.11;
  box(vx, vy - 0.1, 0.02, 0.1, arm - vy + 0.2, 0.04, '#1d1a17');
  box(vx, arm - 0.025, (vo + 0.1) / 2, 0.05, 0.05, vo + 0.1, '#1d1a17');
  push(new THREE.CylinderGeometry(0.016, 0.016, Math.hypot(0.5, 0.45), 6).rotateX(-Math.atan2(0.5, 0.45)).translate(vx, arm + 0.22, 0.27), '#1d1a17');
  box(vx, vy + R2 - 0.01, vo, 0.03, arm - vy - R2, 0.03, '#8d9294');

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const wood = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })); wood.name = 'wax-wood';
  group.add(wood);

  const atlas = canvasTex(AW, AH, paintAtlas);
  const paper = new THREE.MeshStandardMaterial({ map: atlas, emissiveMap: atlas, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.8, side: THREE.DoubleSide });
  const glow = new THREE.MeshStandardMaterial({ map: atlas, emissiveMap: atlas, emissive: '#ffffff', emissiveIntensity: 0.06, roughness: 0.6 });
  for (const [a, mat, name] of [[art, paper, 'wax-paper'], [lit, glow, 'wax-lit']] as const) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(a.nor, 3));
    const m = new THREE.Mesh(g, mat); m.name = name; group.add(m);
  }
  // the window's glass, with two slanting reflections
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(ww, y1 - y0), new THREE.MeshStandardMaterial({
    map: canvasTex(128, 128, (g) => { g.fillStyle = 'rgba(150,190,200,0.10)'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(235,248,255,0.16)'; for (const [a, w] of [[20, 14], [44, 5]]) { g.beginPath(); g.moveTo(a, 128); g.lineTo(a + w, 128); g.lineTo(a + w + 56, 0); g.lineTo(a + 56, 0); g.fill(); } }),
    transparent: true, depthWrite: false, roughness: 0.1, opacity: typeof document === 'undefined' ? 0.1 : 1,
  }));
  pane.position.set(wx, (y0 + y1) / 2, 0.285); pane.name = 'wax-pane';
  group.add(pane);

  // the bulbs of the goose necks and the neon round the record: plain colour, brighter after dark
  const lampMat = new THREE.MeshBasicMaterial({ color: '#8d7f5a', fog: false }), neonMat = new THREE.MeshBasicMaterial({ color: '#8a4a5a', fog: false });
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.032, 8, 6), lampMat, bulbs.length); lamps.name = 'wax-lamps';
  bulbs.forEach((p, i) => lamps.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p[0], p[1], p[2])));
  group.add(lamps);

  // ---- the record: it plays: it spins on its own middle at an angle to the wall, swaying a little, so its face shows from across the street and from both ends
  const vinyl = new THREE.Group(); vinyl.name = 'wax-vinyl'; vinyl.position.set(vx, vy, vo);
  const face = canvasTex(512, 512, (g) => paintVinyl(g, 512));
  const faceMat = new THREE.MeshStandardMaterial({ map: face, emissiveMap: face, emissive: '#ffffff', emissiveIntensity: 0.05, roughness: 0.32, metalness: 0.15, color: face ? '#ffffff' : '#111114' });
  const front = new THREE.CircleGeometry(R2 - 0.006, 48).translate(0, 0, 0.022), back = new THREE.CircleGeometry(R2 - 0.006, 48).rotateY(Math.PI).translate(0, 0, -0.022);
  for (const g of [front, back]) vinyl.add(new THREE.Mesh(g, faceMat));
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(R2 - 0.004, R2 - 0.004, 0.05, 48, 1, true).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#141418', roughness: 0.25, metalness: 0.3, side: THREE.DoubleSide }));
  edge.name = 'wax-edge';
  const neon = new THREE.Mesh(new THREE.TorusGeometry(R2 + 0.012, 0.016, 6, 64), neonMat); neon.name = 'wax-neon';
  vinyl.add(edge, neon);
  vinyl.rotation.y = 0.75; let sway = 0;
  group.add(vinyl);

  let night = -1;
  return {
    group,
    update(dt, hour) {
      vinyl.rotation.z = (vinyl.rotation.z - dt * 1.1) % (Math.PI * 2); // slower than a real one, so the label can be read
      sway = (sway + dt * 0.5) % (Math.PI * 2); vinyl.rotation.y = 0.75 + 0.22 * Math.sin(sway); // never edge-on
      const n = hour >= 19 || hour < 6.5 ? 1 : hour >= 17.5 ? (hour - 17.5) / 1.5 : 0;
      if (n === night) return;
      night = n;
      glow.emissiveIntensity = 0.06 + n * 0.72; faceMat.emissiveIntensity = 0.05 + n * 0.3; paper.emissiveIntensity = n * 0.22;
      lampMat.color.set('#8d7f5a').lerp(new THREE.Color('#fff0b8'), n).multiplyScalar(1 + n * 0.8);
      neonMat.color.set('#8a4a5a').lerp(new THREE.Color('#ff5f9a'), n).multiplyScalar(1 + n * 0.7);
    },
  };
}

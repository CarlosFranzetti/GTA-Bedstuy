/** ARCADE: one upright cabinet from its width and its pictures. x is across, +z is the player's side, origin on the floor at the middle of the back. */
import * as THREE from 'three';
import { texture, kick } from './art';

export interface CabinetArt { side: HTMLCanvasElement; marquee: HTMLCanvasElement; bezel?: HTMLCanvasElement; panel?: HTMLCanvasElement }
export interface CabinetOptions { width: number; art: CabinetArt; body: string; trim: string; screen: { w: number; h: number }; live?: HTMLCanvasElement; lit?: boolean; players?: 1 | 2; ball?: string; note?: HTMLCanvasElement;
  /** ARCADE4, for the game's room: square rubber edges, a coarser tube and one kick plate a colour, to spare triangles and draws */
  lean?: boolean }
export interface Cabinet { group: THREE.Group; width: number; depth: number; screen: THREE.Mesh; screenTexture: THREE.CanvasTexture | null; glow: THREE.PointLight | null; marqueeLight: THREE.PointLight | null; marqueeMat: THREE.MeshStandardMaterial }

const T = 0.026, DEPTH = 0.97, TOP = 2.05;
/** the outline of a side panel, (z, y) */
const SIDE: ReadonlyArray<readonly [number, number]> = [[0, 0], [0.82, 0], [0.82, 0.83], [0.97, 0.92], [0.97, 1.01], [0.72, 1.1], [0.56, 1.7], [0.74, 1.75], [0.77, TOP], [0, TOP]];
/** the front between the panels, from the floor up: kick, under the lip, lip, controls, screen, grille, marquee, roof */
const FRONT: ReadonlyArray<readonly [number, number]> = [[0.8, 0], [0.8, 0.84], [0.93, 0.92], [0.93, 0.97], [0.63, 1.05], [0.46, 1.71], [0.7, 1.77], [0.72, 2.03], [0, 2.03]];

const plastic = (color: string, rough = 0.5): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05 });

const kicks = new Map<string, HTMLCanvasElement>();

/** a strip of the front from point `i` to the next one up, facing out */
function strip(i: number, w: number, mat: THREE.Material, inset = 0): THREE.Mesh {
  const [az, ay] = FRONT[i], [bz, by] = FRONT[i + 1], h = w / 2 - inset, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-h, ay, az, h, ay, az, h, by, bz, -h, by, bz], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
/** puts a thing on a strip: `u` across (m from the middle), `k` 0..1 up it, standing out along its normal */
function seat(o: THREE.Object3D, i: number, u: number, k: number, out = 0): void {
  const [az, ay] = FRONT[i], [bz, by] = FRONT[i + 1], dy = by - ay, dz = bz - az, l = Math.hypot(dy, dz), n = new THREE.Vector3(0, -dz / l, dy / l);
  o.position.set(u, ay + dy * k, az + dz * k).addScaledVector(n, out); o.rotation.x = -Math.atan2(n.y, n.z);
}

export function buildCabinet(o: CabinetOptions): Cabinet {
  const group = new THREE.Group(), W = o.width, inner = W - 2 * T, dark = plastic('#0b0a0c', 0.8), lit = o.lit ?? false;
  const sideTex = texture(o.art.side), shape = new THREE.Shape(SIDE.map(([z, y]) => new THREE.Vector2(z, y)));
  for (const s of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(s > 0 ? W / 2 : -W / 2 + T, 0, 0);
    const p = g.getAttribute('position'), uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) { const u = p.getZ(i) / DEPTH; uv.setXY(i, s > 0 ? 1 - u : u, p.getY(i) / TOP); } // reads the right way round from outside
    const m = new THREE.Mesh(g, [new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.42, metalness: 0.02, emissive: '#ffffff', emissiveMap: sideTex, emissiveIntensity: lit ? 0.3 : 0.07 }), dark]); m.castShadow = m.receiveShadow = true; group.add(m);
    // the coloured rubber edge
    const path = new THREE.CurvePath<THREE.Vector3>(), x = s * (W / 2 + 0.001 - T / 2);
    for (let i = 1; i < SIDE.length - 1; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(x, SIDE[i][1], SIDE[i][0]), new THREE.Vector3(x, SIDE[i + 1][1], SIDE[i + 1][0])));
    const rubber = new THREE.MeshStandardMaterial({ color: o.trim, roughness: 0.35, emissive: o.trim, emissiveIntensity: lit ? 0.32 : 0.02 });
    if (!o.lean) group.add(new THREE.Mesh(new THREE.TubeGeometry(path as unknown as THREE.Curve<THREE.Vector3>, 160, 0.0155, 6), rubber));
    else for (let i = 1; i < SIDE.length - 1; i++) {
      const dz = SIDE[i + 1][0] - SIDE[i][0], dy = SIDE[i + 1][1] - SIDE[i][1];
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.029, 0.029, Math.hypot(dy, dz) + 0.02), rubber);
      bar.position.set(x, SIDE[i][1] + dy / 2, SIDE[i][0] + dz / 2); bar.rotation.x = -Math.atan2(dy, dz); group.add(bar);
    }
  }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(inner, TOP - 0.02).rotateY(Math.PI).translate(0, TOP / 2, 0.012), dark); group.add(back);
  let plate = o.lean ? kicks.get(o.body) : undefined; if (!plate) { plate = kick(o.body); if (o.lean) kicks.set(o.body, plate); }
  const kickTex = texture(plate); kickTex.wrapS = THREE.ClampToEdgeWrapping;
  const door = strip(0, Math.min(inner, 0.62), new THREE.MeshStandardMaterial({ map: kickTex, roughness: 0.55, emissiveMap: kickTex, emissive: '#ffffff', emissiveIntensity: lit ? 0.16 : 0 }));
  door.position.z = 0.002; group.add(strip(0, inner, new THREE.MeshStandardMaterial({ color: o.body, roughness: 0.55, emissive: o.body, emissiveIntensity: lit ? 0.5 : 0.1 })), door, strip(1, inner, dark), strip(2, inner, plastic(o.trim, 0.4)));
  group.add(strip(3, inner, o.art.panel ? new THREE.MeshStandardMaterial({ map: texture(o.art.panel), roughness: 0.35 }) : plastic('#26222a')));
  group.add(strip(4, inner, new THREE.MeshStandardMaterial({ map: o.art.bezel ? texture(o.art.bezel) : null, color: o.art.bezel ? '#ffffff' : '#141216', roughness: 0.3, emissive: '#ffffff', emissiveMap: o.art.bezel ? texture(o.art.bezel) : null, emissiveIntensity: lit && o.art.bezel ? 0.2 : 0 })));
  group.add(strip(5, inner, dark), strip(7, inner, dark));
  for (let i = -3; i <= 3; i++) for (const k of [0.35, 0.6]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.012), new THREE.MeshBasicMaterial({ color: '#000' })); seat(s, 5, i * 0.07, k, 0.002); group.add(s); }

  const mq = texture(o.art.marquee), marqueeMat = new THREE.MeshStandardMaterial({ map: mq, emissiveMap: mq, emissive: '#ffffff', emissiveIntensity: lit ? 1.25 : 0, roughness: 0.25 });
  group.add(strip(6, inner, marqueeMat));

  // ---- the tube: a little proud and a little round
  const sg = new THREE.PlaneGeometry(o.screen.w, o.screen.h, o.lean ? 8 : 16, o.lean ? 8 : 16), sp = sg.getAttribute('position');
  for (let i = 0; i < sp.count; i++) { const x = (sp.getX(i) / o.screen.w) * 2, y = (sp.getY(i) / o.screen.h) * 2; sp.setZ(i, 0.014 * (1 - x * x) + 0.012 * (1 - y * y)); }
  const screenTexture = o.live ? texture(o.live) : null; if (screenTexture) { screenTexture.generateMipmaps = false; screenTexture.minFilter = THREE.LinearFilter; }
  const screen = new THREE.Mesh(sg, screenTexture ? new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false }) : new THREE.MeshStandardMaterial({ color: '#0c1110', roughness: 0.12, metalness: 0.3 }));
  seat(screen, 4, 0, 0.5, 0.006); group.add(screen);
  const rim = new THREE.Mesh(new THREE.PlaneGeometry(o.screen.w + 0.05, o.screen.h + 0.04), new THREE.MeshStandardMaterial({ color: '#050506', roughness: 0.5 })); seat(rim, 4, 0, 0.5, 0.003); group.add(rim);
  if (o.note) { const n = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.235), new THREE.MeshStandardMaterial({ map: texture(o.note), roughness: 0.95 })); seat(n, 4, 0.02, 0.55, 0.05); n.rotateZ(-0.07); group.add(n); }

  // ---- sticks and buttons
  const players = o.players ?? 1, cyl = new THREE.CylinderGeometry(0.0155, 0.0155, 0.014, 16).rotateX(Math.PI / 2), cols = ['#e0342c', '#f2c230', '#38a8e8'];
  for (let p = 0; p < players; p++) {
    const at = players === 1 ? 0 : (p - 0.5) * inner * 0.5, k = players === 1 ? inner * 0.23 : inner * 0.13, stick = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 8).rotateX(Math.PI / 2).translate(0, 0, 0.035), plastic('#b8b8bc', 0.25)), ball = new THREE.Mesh(new THREE.SphereGeometry(0.019, 16, 12).translate(0, 0, 0.078), plastic(o.ball ?? '#e0342c', 0.25));
    stick.add(rod, ball, new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 20).rotateX(Math.PI / 2), dark)); seat(stick, 3, at - k, 0.46, 0.002); stick.rotateX(0.12); stick.children.forEach((c) => { c.castShadow = true; }); group.add(stick);
    const n = players === 1 ? 2 : 3;
    for (let b = 0; b < n; b++) { const m = new THREE.Mesh(cyl, new THREE.MeshStandardMaterial({ color: cols[b], roughness: 0.3, emissive: cols[b], emissiveIntensity: lit ? 0.35 : 0 })); seat(m, 3, at + k * 0.55 + b * 0.052, 0.42 + (b % 2) * 0.12, 0.008); group.add(m); }
    const start = new THREE.Mesh(cyl, plastic('#f4f0e8', 0.3)); start.scale.setScalar(0.75); seat(start, 3, at, 0.86, 0.006); group.add(start);
  }

  // ---- the light it throws
  let glow: THREE.PointLight | null = null, marqueeLight: THREE.PointLight | null = null;
  if (lit) {
    glow = new THREE.PointLight('#a08cff', 1.6, 3.4, 1.8); glow.position.set(0, 1.4, 1.05); group.add(glow);
    marqueeLight = new THREE.PointLight(o.trim, 1.5, 3, 1.8); marqueeLight.position.set(0, 1.95, 1.15); group.add(marqueeLight);
  }
  return { group, width: W, depth: DEPTH, screen, screenTexture, glow, marqueeLight, marqueeMat };
}

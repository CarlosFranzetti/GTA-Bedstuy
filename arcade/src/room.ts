/** ARCADE: the room: 12 by 9 metres under a laundromat, and everything nobody has thrown away. */
import * as THREE from 'three';
import { canvas, carpet, ceiling, neon, note, poster, range, rnd, scrawl, texture, wall, wear } from './art';

export const ROOM = { x: 6, z: 4.5, h: 2.9 };
export interface Solid { x: number; z: number; hw: number; hd: number; yaw: number }
export interface Room { group: THREE.Group; solids: Solid[]; tubes: Array<{ light: THREE.PointLight; mat: THREE.MeshBasicMaterial; base: number; bad: boolean }>; quarters: THREE.Mesh[]; neonMat: THREE.MeshBasicMaterial }

const std = (o: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, yaw = 0): THREE.Mesh => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = yaw; b.castShadow = b.receiveShadow = true; return b; };

/** `half` is half the room's width: the game's room is wider than this page's (ARCADE4) */
export function buildRoom(name = 'LOST QUARTER', half = ROOM.x): Room {
  const group = new THREE.Group(), solids: Solid[] = [], X = half, { z: Z, h: H } = ROOM;
  const plane = (w: number, h: number, m: THREE.Material): THREE.Mesh => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.receiveShadow = true; group.add(p); return p; };

  const floor = plane(X * 2, Z * 2, std({ map: texture(carpet()), roughness: 0.96 })); floor.rotation.x = -Math.PI / 2;
  const top = plane(X * 2, Z * 2, std({ map: texture(ceiling()), roughness: 1 })); top.rotation.x = Math.PI / 2; top.position.y = H;
  const backWall = plane(X * 2, H, std({ map: texture(wall(X * 2, (g, w, h) => { scrawl(g, 'MOOSE 2 GOT THE HI SCORE', w * 0.012, h * 0.24, 25, '#1c1a24'); scrawl(g, 'no he didnt', w * 0.05, h * 0.34, 22, '#7a1c1c', 0.05); scrawl(g, 'ASK DEE FOR CHANGE. DONT.', w * 0.72, h * 0.2, 24, '#1c1a24', -0.04); })) })); backWall.position.set(0, H / 2, -Z);
  const front = plane(X * 2, H, std({ map: texture(wall(X * 2)) })); front.position.set(0, H / 2, Z); front.rotation.y = Math.PI;
  const left = plane(Z * 2, H, std({ map: texture(wall(Z * 2, (g, w, h) => scrawl(g, 'THIS MACHINE EATS', w * 0.63, h * 0.52, 26, '#1c1a24', 0.03))) })); left.position.set(-X, H / 2, 0); left.rotation.y = Math.PI / 2;
  const right = plane(Z * 2, H, std({ map: texture(wall(Z * 2)) })); right.position.set(X, H / 2, 0); right.rotation.y = -Math.PI / 2;

  for (const [k, x, y, z, yaw, tilt] of [[0, -3.6, 1.72, -Z + 0.012, 0, -0.03], [2, 5.35, 1.75, -Z + 0.012, 0, 0.04], [1, X - 0.012, 1.7, -1.4, -Math.PI / 2, -0.05], [0, -X + 0.012, 1.8, 3.1, Math.PI / 2, 0.06]] as const) {
    const p = plane(0.62, 0.87, std({ map: texture(poster(k, name)), roughness: 0.6 })); p.position.set(x, y, z); p.rotation.set(0, yaw, tilt, 'YXZ');
  }

  // ---- light: two tired tubes, one of them dying
  const tubes: Room['tubes'] = [];
  for (const [x, z, bad] of [[-2.4 * X / ROOM.x, 0.6, false], [2.6 * X / ROOM.x, 0.9, true]] as const) {
    const mat = new THREE.MeshBasicMaterial({ color: '#e9ffdf' });
    group.add(box(1.5, 0.07, 0.3, std({ color: '#8b8672' }), x, H - 0.04, z)); for (const s of [-0.07, 0.07]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.36, 8).rotateZ(Math.PI / 2), mat); t.position.set(x, H - 0.095, z + s); group.add(t); }
    const light = new THREE.PointLight('#e2f0c4', 17, 12, 1.5); light.position.set(x, H - 0.3, z); group.add(light); tubes.push({ light, mat, base: 17, bad });
  }
  const spot = new THREE.SpotLight('#ffe2b0', 26, 9, 0.95, 0.8, 1.6); spot.position.set(0.3, H - 0.1, 0.6); spot.target.position.set(0.1, 0, -2); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.02; group.add(spot, spot.target);
  group.add(new THREE.HemisphereLight('#8c8ca6', '#4a3830', 1.5));

  // ---- the name, one letter short
  const neonMat = new THREE.MeshBasicMaterial({ map: texture(neon(name, '#ff4a8a', 1536, 256, 8)), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.45), neonMat); sign.position.set(-0.3, 2.45, -Z + 0.05); group.add(sign);
  const pink = new THREE.PointLight('#ff4a8a', 2.2, 4, 1.7); pink.position.set(-0.3, 2.4, -Z + 0.45); group.add(pink);

  // ---- change machine
  const face = canvas(512, 900, (g, w, h) => { g.fillStyle = '#7a2620'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0d890'; g.font = '66px "Lilita One"'; g.textAlign = 'center'; g.fillText('CHANGE', w / 2, 100); g.font = '26px "Lilita One"'; g.fillText('$1 IN, 4 QUARTERS OUT', w / 2, 146); g.fillText('(3 LATELY)', w / 2, 182); g.fillStyle = '#15100e'; g.fillRect(w * 0.3, 250, w * 0.4, 60); g.fillStyle = '#5aff6a'; g.fillRect(w * 0.34, 274, w * 0.32, 9); g.fillStyle = '#1b1512'; g.fillRect(w * 0.26, 520, w * 0.48, 130); wear(g, w, h, 2); });
  group.add(box(0.62, 1.5, 0.5, [std({ color: '#5c1d18' }), std({ color: '#5c1d18' }), std({ color: '#5c1d18' }), std({ color: '#2a0f0c' }), std({ map: texture(face), roughness: 0.5 }), std({ color: '#2a0f0c' })], X - 0.27, 0.75, 1.6, -Math.PI / 2)); solids.push({ x: X - 0.27, z: 1.6, hw: 0.28, hd: 0.34, yaw: 0 });
  const taped = plane(0.26, 0.2, std({ map: texture(note(['OUT OF', 'QUARTERS', 'look down'])), roughness: 0.95 })); taped.position.set(X - 0.526, 1.02, 1.62); taped.rotation.set(0, -Math.PI / 2, 0.06, 'YXZ');

  // ---- gumball machine
  const gum = new THREE.Group(); gum.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 10).translate(0, 0.4, 0), std({ color: '#3a3634', metalness: 0.6, roughness: 0.4 })), new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.05, 20).translate(0, 0.025, 0), std({ color: '#7a1c1c' })), new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.2, 8).translate(0, 0.86, 0), std({ color: '#a82a20', roughness: 0.35 })), new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16).translate(0, 1.1, 0), new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.18, roughness: 0.05 })));
  const gc = ['#e0342c', '#f2c230', '#38a8e8', '#5ac25a', '#e87ac0']; for (let i = 0; i < 60; i++) { const a = rnd() * 7, r = Math.sqrt(rnd()) * 0.13, b = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), std({ color: gc[i % 5], roughness: 0.3 })); b.position.set(Math.cos(a) * r, 0.99 + rnd() * 0.09, Math.sin(a) * r); gum.add(b); }
  gum.position.set(X - 0.4, 0, 0.55); gum.traverse((o) => { o.castShadow = true; }); group.add(gum); solids.push({ x: X - 0.4, z: 0.55, hw: 0.2, hd: 0.2, yaw: 0 });

  // ---- a stool with a split seat, a bucket under the leak, a cone somebody took from the street
  const stool = (x: number, z: number, fallen: boolean): void => { const s = new THREE.Group(); s.add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.165, 0.07, 24).translate(0, 0.66, 0), std({ color: '#8a1f24', roughness: 0.45 })), new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 10).translate(0, 0.33, 0), std({ color: '#9a948a', metalness: 0.8, roughness: 0.35 })), new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.03, 24).translate(0, 0.015, 0), std({ color: '#4a4640', metalness: 0.6, roughness: 0.5 }))); s.position.set(x, fallen ? 0.17 : 0, z); if (fallen) s.rotation.set(Math.PI / 2, 0, 0.8); s.traverse((o) => { o.castShadow = o.receiveShadow = true; }); group.add(s); if (!fallen) solids.push({ x, z, hw: 0.17, hd: 0.17, yaw: 0 }); };
  stool(-3.35, -2.55, false); stool(5.1, -0.9, true);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 20, 1, true), std({ color: '#c8b83a', side: THREE.DoubleSide })); bucket.position.set(3.35, 0.15, 2.6); bucket.castShadow = true; const water = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20).rotateX(-Math.PI / 2), std({ color: '#141a18', roughness: 0.05, metalness: 0.4 })); water.position.set(3.35, 0.23, 2.6); group.add(bucket, water); solids.push({ x: 3.35, z: 2.6, hw: 0.16, hd: 0.16, yaw: 0 });
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32).rotateX(-Math.PI / 2).scale(1.3, 1, 0.8), new THREE.MeshStandardMaterial({ color: '#0a0c0b', roughness: 0.04, metalness: 0.5, transparent: true, opacity: 0.55 })); puddle.position.set(3.1, 0.004, 2.35); group.add(puddle);

  // ---- the way out
  const door = canvas(400, 840, (g, w, h) => { g.fillStyle = '#3c4a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#232c22'; g.fillRect(50, 60, w - 100, 300); g.fillRect(50, 430, w - 100, 330); g.fillStyle = '#b8a060'; g.fillRect(w - 62, 420, 34, 46); g.fillStyle = '#e8dcc0'; g.fillRect(110, 170, 180, 90); g.fillStyle = '#8a1c1c'; g.font = '34px "Permanent Marker"'; g.textAlign = 'center'; g.fillText('PULL', 200, 212); g.fillText('(push)', 200, 248); wear(g, w, h, 2); });
  const d = plane(1, 2.1, std({ map: texture(door) })); d.position.set(3.9, 1.05, Z - 0.02); d.rotation.y = Math.PI;
  const exitMat = new THREE.MeshBasicMaterial({ map: texture(neon('EXIT', '#ff3a2c', 512, 200, 1)), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), exit = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.235), exitMat); exit.position.set(3.9, 2.35, Z - 0.03); exit.rotation.y = Math.PI; group.add(exit);

  // ---- rubbish
  const cup = new THREE.CylinderGeometry(0.038, 0.028, 0.11, 12), paper = new THREE.IcosahedronGeometry(0.045, 0);
  for (let i = 0; i < 34; i++) {
    const edge = rnd() < 0.72, side = Math.floor(rnd() * 4), x = edge ? (side === 0 ? -X + range(0.1, 0.5) : side === 1 ? X - range(0.1, 0.5) : range(-X, X)) : range(-X + 1, X - 1), z = edge ? (side === 2 ? -Z + range(0.05, 0.3) : side === 3 ? Z - range(0.1, 0.5) : range(-Z, Z)) : range(-1.2, Z - 0.6);
    const m = i % 3 === 0 ? new THREE.Mesh(cup, std({ color: ['#c8322a', '#e8e2d2', '#2f5fa8'][i % 3 === 0 ? (i / 3) % 3 : 0] })) : i % 3 === 1 ? new THREE.Mesh(paper, std({ color: '#cfc6ae' })) : new THREE.Mesh(new THREE.PlaneGeometry(range(0.08, 0.2), range(0.08, 0.16)), std({ color: ['#d8cfb4', '#b83a2a', '#d8a83a'][i % 3], side: THREE.DoubleSide }));
    if (i % 3 === 2) { m.rotation.set(-Math.PI / 2, 0, rnd() * 7); m.position.set(x, 0.006, z); } else { m.rotation.set(i % 3 ? rnd() * 3 : Math.PI / 2, rnd() * 7, rnd() * 3 * (i % 3 ? 1 : 0)); m.position.set(x, 0.036, z); } m.castShadow = true; group.add(m);
  }
  // extension leads, daisy chained in a way the fire department would have words about
  for (const pts of [[[-1.2, -4.3], [-0.2, -4.05], [0.1, -4.35], [1.9, -4.2], [3.2, -4.4]], [[-5.8, -2.6], [-5.6, -3.6], [-4.4, -4.2], [-2.6, -4.3]]]) { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0.012, z))); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 60, 0.011, 6), std({ color: '#c85a1c', roughness: 0.6 })); m.receiveShadow = true; group.add(m); }

  // ---- quarters: under things, mostly
  const quarters: THREE.Mesh[] = [], coin = new THREE.CylinderGeometry(0.05, 0.05, 0.008, 24), silver = new THREE.MeshStandardMaterial({ color: '#f2f2ea', metalness: 0.75, roughness: 0.22, emissive: '#aab4c0', emissiveIntensity: 0.35 });
  for (const [x, z] of [[-0.45, -3.05], [-4.7, 1.95], [5.4, -2.6], [5.2, 2.35], [-3.0, 2.9], [2.2, 3.6]]) { const q = new THREE.Mesh(coin, silver); q.position.set(x, 0.01, z); group.add(q); quarters.push(q); }
  return { group, solids, tubes, quarters, neonMat };
}

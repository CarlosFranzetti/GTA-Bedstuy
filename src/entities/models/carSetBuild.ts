/**
 * CARS6: builds `CarParts` (the game's own car parts) from a baked open model, so paint, damage, doors, lamps, wheels, far proxies and
 * the light bar work as they do for our lofted bodies. Loaded only by carSet.ts. Liveries and names on the taxi and police are ours.
 */
import * as THREE from 'three';
import type { IMaterialLibrary, VehicleSpec } from '@/world/types';
import { createCanvas } from '@/textures/canvas';
import { Acc, bx, PLATE_H, PLATE_W, type CarParts } from './carBodies';
import { openCarGeometry, parseOpenCar, type OpenCarData } from './openCarBuild';
import type { OpenSetEntry } from './carSet';

interface Extra {
  steer?: { x: number; y: number; z: number };
  door?: { zF: number; zR: number };
  bar?: { x: number; y: number; h: number; z: number; d: number };
  wheelW: number;
}

const POLICE = new Set(['cop', 'copsuv']);

export function makeSetEntry(d: OpenCarData): OpenSetEntry {
  const h = d.header as OpenCarData['header'] & Extra;
  const cache = new Map<string, CarParts>();
  const scale = (spec: VehicleSpec): [number, number, number] => [spec.width / h.dims.W, spec.height / h.dims.H, spec.length / h.dims.L];

  const parts = (spec: VehicleSpec, style: string, refine: 1 | 2): CarParts => {
    const key = `${style}|${spec.length}|${spec.width}|${spec.height}|${refine}`;
    let out = cache.get(key);
    if (out) return out;
    const [sx, sy, kz] = scale(spec);
    const L = spec.length, W = spec.width, H = spec.height;
    const lv = refine === 2 ? '' : '_mid';
    const read = (name: string, colour = false): THREE.BufferGeometry =>
      openCarGeometry(d, name + lv, (x, y, z, o, i) => { o[i] = x * sx; o[i + 1] = y * sy; o[i + 2] = z * kz; }, colour);

    // paint UVs: a flat side projection. Plain colours read it as the flake and dirt map; the taxi and police liveries are painted for
    // it (u runs nose to tail as seen from that side, v from the ground to the roof; faces that look up take the top or bottom row).
    const paint = read('paint');
    const pos = paint.getAttribute('position'), nor = paint.getAttribute('normal'), uv = paint.getAttribute('uv') as THREE.BufferAttribute;
    const livery = style === 'cab' || POLICE.has(style);
    for (let i = 0; i < pos.count; i++) {
      if (!livery) { uv.setXY(i, pos.getZ(i) * 0.5, (pos.getY(i) - 0.2) / 1.15); continue; }
      const y = pos.getY(i) / H;
      uv.setXY(i, 0.5 + ((pos.getX(i) < 0 ? 1 : -1) * pos.getZ(i)) / L, nor.getY(i) > 0.75 ? (y > 0.82 ? 0.99 : 0.01) : THREE.MathUtils.clamp(y, 0.01, 0.99));
    }

    const wheelR = h.wheelR * (sy + kz) / 2;
    const wheels = h.wheels.map((w) => ({ x: w.x * sx, z: w.z * kz, front: w.front }));
    // the plates sit on whatever is furthest forward and back at plate height
    const trim = read('details', true);
    const py = 0.32 * H;
    let zF = 0, zB = 0;
    for (const g of [paint, trim]) {
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(p.getY(i) - py) < 0.14 && Math.abs(p.getX(i)) < 0.35) { zF = Math.min(zF, p.getZ(i)); zB = Math.max(zB, p.getZ(i)); }
      }
    }
    const plates = new Acc();
    plates.add(new THREE.PlaneGeometry(PLATE_W, PLATE_H).rotateY(Math.PI).translate(0, py, (zF || -L / 2) - 0.008));
    plates.add(new THREE.PlaneGeometry(PLATE_W, PLATE_H).translate(0, py, (zB || L / 2) + 0.008));

    // the dash, wheel and seats of the model itself; these numbers only say where the game's drivers sit
    const st = h.steer;
    const wheelX = st ? st.x * sx : -W * 0.2, wheelY = st ? st.y * sy : H * 0.62, wheelZ = st ? st.z * kz : -L * 0.08;
    const dashY = wheelY + 0.05, dashZ = wheelZ - 0.14;
    const door = h.door ? { zF: h.door.zF * kz, zR: h.door.zR * kz } : { zF: -0.17 * L, zR: 0.07 * L };

    let lightbar: CarParts['lightbar'];
    if (POLICE.has(style)) {
      const b = h.bar ?? { x: h.dims.W * 0.6, y: h.dims.H + 0.05, h: 0.1, z: 0, d: 0.3 };
      const half = (b.x * sx) / 2;
      // the SUV shares its body with the civilian one, so its bar is ours; the cruiser's bar keeps the model's place and size
      const y = h.bar ? b.y * sy : H + 0.06;
      lightbar = { lens: bx(half - 0.02, Math.max(0.08, b.h * sy * 0.7), Math.max(0.2, b.d * kz * 0.8), 0, 0, 0), a: new THREE.Vector3(-half / 2, y, b.z * kz), b: new THREE.Vector3(half / 2, y, b.z * kz) };
    }

    out = {
      paint, glass: read('glass'), trim, lampHead: read('lampHead'), lampTail: read('lampTail'), plate: plates.merge(),
      wheels, wheelR, wheelW: Math.min(0.28, h.wheelW * sx), sections: 2,
      lightbar,
      cabin: { hw: W * 0.37, dashY, dashZ, wheelX, wheelY, wheelZ, wheelTilt: 0.9, seatY: dashY - 0.34, seatZ: wheelZ + 0.45, seatX: Math.abs(wheelX) || W * 0.2, seatW: 0.46, seatD: 0.5, seatBackH: 0.5 },
      doors: ([-1, 1] as const).map((side) => ({ side, zF: door.zF, zR: door.zR })),
    };
    cache.set(key, out);
    return out;
  };

  const paint = (materials: IMaterialLibrary, spec: VehicleSpec, style: string): THREE.Material => {
    if (style === 'cab') return liveryMaterial(materials, 'cab', h, spec);
    if (POLICE.has(style)) return liveryMaterial(materials, 'police', h, spec);
    return materials.carPaint(spec.color);
  };

  return { parts, paint };
}

const liveries = new WeakMap<IMaterialLibrary, Map<string, THREE.Material>>();

/** Our own words and colours, as on the lofted taxi and cruiser (carSkin): CITY TAXI, and BORO PD with its blue line. */
function liveryMaterial(materials: IMaterialLibrary, kind: 'cab' | 'police', h: OpenCarData['header'] & Extra, spec: VehicleSpec): THREE.Material {
  const plain = materials.carPaint(kind === 'cab' ? '#f2b611' : '#15171b');
  if (typeof document === 'undefined') return plain;
  const zF = h.door ? h.door.zF / h.dims.L : -0.17, zR = h.door ? h.door.zR / h.dims.L : 0.07;
  const key = `${kind}|${zF.toFixed(2)}|${spec.length}|${spec.height}`;
  let byKey = liveries.get(materials);
  if (!byKey) { byKey = new Map(); liveries.set(materials, byKey); }
  let m = byKey.get(key);
  if (m) return m;
  const W = 1024, H = 512;
  const c = createCanvas(W, H), x = c.getContext('2d');
  if (!x) return plain;
  // canvas y grows down, v grows up: Y(share of the roof height)
  const Y = (v: number): number => (1 - v) * H;
  const band = (u0: number, u1: number, v0: number, v1: number, col: string): void => { x.fillStyle = col; x.fillRect(u0 * W, Y(v1), (u1 - u0) * W, Y(v0) - Y(v1)); };
  // letters keep their shape on the car: px per metre differs along u and v
  const squash = (W / spec.length) / (H / spec.height);
  const word = (t: string, u: number, v: number, metres: number, col: string): void => {
    x.save();
    x.translate(u * W, Y(v));
    x.scale(squash, 1);
    x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `bold ${Math.round((metres / spec.height) * H)}px Arial, Helvetica, sans-serif`;
    x.fillText(t, 0, 0);
    x.restore();
  };
  const doorF = 0.5 + zF, doorR = 0.5 + Math.min(0.3, zR + (zR - zF) * 0.85), mid = (doorF + doorR) / 2;
  if (kind === 'cab') {
    band(0, 1, 0, 1, '#f2b611');
    for (let u = 0.04, i = 0; u < 0.96; u += 0.016, i++) { band(u, u + 0.016, 0.545, 0.575, i % 2 ? '#f2b611' : '#17181b'); band(u, u + 0.016, 0.515, 0.545, i % 2 ? '#17181b' : '#f2b611'); }
    word('CITY TAXI', mid, 0.43, 0.19, '#17181b');
    word('BK 4471', mid, 0.3, 0.1, '#17181b');
  } else {
    band(0, 1, 0, 1, '#15171b');
    band(0, 1, 0.82, 1, '#eeeee9'); // the roof
    band(doorF, doorR, 0.16, 0.66, '#eeeee9');
    band(doorF, doorR, 0.55, 0.59, '#1b4f93');
    word('POLICE', mid, 0.42, 0.26, '#15171b');
    word('BORO PD 14', mid, 0.24, 0.11, '#15171b');
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  m = materials.carPaint('#ffffff').clone();
  (m as THREE.MeshStandardMaterial).map = tex;
  m.name = `cars6Livery:${kind}`;
  byKey.set(key, m);
  return m;
}

export async function loadSetCar(url: string): Promise<OpenSetEntry> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`cars6: ${url} ${r.status}`);
  return makeSetEntry(parseOpenCar(await r.arrayBuffer()));
}

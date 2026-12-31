/**
 * LANES (26 Dec): DeKalb Avenue as it is today, Tompkins to Marcus Garvey (docs/swarm/tasks/DEKALB2.md section 6). Paint only:
 * one merged mesh, one material (`lanePaint`), no change to the road net or the traffic, which already drives this street one
 * way west in one lane along the middle. From the north kerb (`q`, metres from the edge of the 12.2 m road):
 *   0.22..3.45 red bus lane, 3.45..3.57 white line, the travel lane, 7.93..9.85 hatched buffer, 9.95..11.75 green bike lane,
 *   11.82..11.95 yellow kerb line. BUS ONLY before each crossing, bike marks, green bars through crossings and junctions,
 * patches and pink survey marks. A blue bus stop pole and a plain shelter stand on the north walk past Throop.
 * On; VITE_LANES=0 builds without it.
 */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { LANE_CELL, LANE_TILE_M, LANE_U, STROKES } from '@/textures/painters/lanePaint';
import { CROSSWALK_START, CROSSWALK_WIDTH, STOP_LINE } from './contract';
import type { Derived } from './derive';
import type { RoadNet } from './RoadNet';
import type { IMaterialLibrary, StaticCollider } from '@/world/types';

/** across the road, metres from the north edge */
export const LANE_Q = {
  bus: [0.22, 3.45], busLine: [3.45, 3.57], buffer: [7.93, 9.85], bike: [9.95, 11.75], yellow: [11.82, 11.95],
} as const;
const Y_PAINT = 0.008;
/** over the zebra mesh (0.02), for the green bars through a crossing */
const Y_BAR = 0.024;
const STEP = 4;
const UP = [0, 1, 0] as const;

type RGBA = readonly [number, number, number, number];
const WHITE: RGBA = [1, 1, 1, 1];
/** DEKALB3: arrows after the bike marks, a blue end panel on the shelter, a small tree in a low iron fence */
const TODAY = import.meta.env.VITE_DEKALB3 !== '0';
/** the invented stop name on the shelter's end panel */
export const STOP_NAME = 'KALE AVE';
/** where the young tree in its low fence stands, before the market */
export const TREE_X = -43.5;

export interface LaneBlock {
  /** ribbon ends of one block, travel is from east (large x) to west */
  west: number; east: number;
  /** the centre line, from the west node to the east node (the street bends a metre at Throop), and the road width */
  wx: number; wz: number; ex: number; ez: number; width: number;
}

/** z of the centre line at x, on this block's own line */
export const centreZ = (b: LaneBlock, x: number): number => b.wz + ((b.ez - b.wz) * (x - b.wx)) / (b.ex - b.wx);

/** the DeKalb ribbons between Tompkins (x about -242) and Marcus Garvey (x about 242), west to east */
export function lanesBlocks(net: RoadNet, d: Derived): LaneBlock[] {
  const out: LaneBlock[] = [];
  net.edges.forEach((e, i) => {
    if (e.level !== 0 || e.name !== 'Dekalb Ave' || e.oneway === 0) return;
    const a = net.nodes[e.a].p, b = net.nodes[e.b].p;
    if (Math.min(a.x, b.x) < -260 || Math.max(a.x, b.x) > 260) return;
    if ((e.oneway === 1 ? b.x - a.x : a.x - b.x) > 0) return; // westbound only, as painted
    const [wn, wc, en, ec] = a.x < b.x ? [a, d.cuts[i].cutA, b, d.cuts[i].cutB] : [b, d.cuts[i].cutB, a, d.cuts[i].cutA];
    out.push({ west: wn.x + wc, east: en.x - ec, wx: wn.x, wz: wn.z, ex: en.x, ez: en.z, width: e.width });
  });
  return out.sort((p, q) => p.west - q.west);
}

class Paint {
  readonly pos: number[] = [];
  readonly nrm: number[] = [];
  readonly uv: number[] = [];
  readonly col: number[] = [];
  readonly idx: number[] = [];
  /** corners in order west-north, west-south, east-north, east-south (x, q), with their uv and colour */
  quad(pts: ReadonlyArray<readonly [number, number]>, uvs: ReadonlyArray<readonly [number, number]>, cols: ReadonlyArray<RGBA>, y: number, zAt: (x: number) => number, hw: number): void {
    const base = this.pos.length / 3;
    pts.forEach(([x, q], k) => {
      this.pos.push(x, y, zAt(x) - hw + q);
      this.nrm.push(...UP);
      this.uv.push(...uvs[k]);
      this.col.push(...cols[k]);
    });
    this.idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 4));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

export function lanePaintGeometry(blocks: ReadonlyArray<LaneBlock>, seed = 'dekalb-lanes'): THREE.BufferGeometry {
  const rng = new Rng(seed);
  const p = new Paint();
  for (let n = 0; n < blocks.length; n++) {
    const { west, east, width } = blocks[n];
    const next = blocks[n + 1];
    // past this block's east end (the junction and the next block's crossing) the line runs on to the next block's
    const z = (x: number): number => {
      if (!next || x <= east) return centreZ(blocks[n], x);
      const t = Math.min(1, (x - east) / (next.west - east));
      return centreZ(blocks[n], east) * (1 - t) + centreZ(next, next.west) * t;
    };
    const hw = width / 2;
    const zebra = CROSSWALK_START + CROSSWALK_WIDTH + 0.15;
    const x0 = west + zebra, x1 = east - zebra;
    const tone = (a: number): RGBA => { const t = rng.range(0.86, 1.06); return [t, t, t, a]; };
    /** a band along the road, cut every STEP metres, each cut with its own wear */
    const band = (q: readonly [number, number], u: readonly [number, number], xa: number, xb: number, amin = 0.72): void => {
      const k = Math.max(1, Math.ceil((xb - xa) / STEP));
      let prev = tone(rng.range(amin, 1));
      for (let i = 0; i < k; i++) {
        const a = xa + ((xb - xa) * i) / k, b = xa + ((xb - xa) * (i + 1)) / k;
        const next = tone(rng.range(amin, 1));
        p.quad([[a, q[0]], [a, q[1]], [b, q[0]], [b, q[1]]], [[u[1], -a / LANE_TILE_M], [u[0], -a / LANE_TILE_M], [u[1], -b / LANE_TILE_M], [u[0], -b / LANE_TILE_M]], [prev, prev, next, next], Y_PAINT, z, hw);
        prev = next;
      }
    };
    band(LANE_Q.bus, LANE_U.red, x0, x1);
    band(LANE_Q.busLine, LANE_U.white, x0, x1);
    band([LANE_Q.buffer[0], LANE_Q.buffer[0] + 0.12], LANE_U.white, x0, x1);
    band([LANE_Q.buffer[1] - 0.12, LANE_Q.buffer[1]], LANE_U.white, x0, x1);
    band(LANE_Q.bike, LANE_U.green, x0, x1, 0.78);
    band(LANE_Q.yellow, LANE_U.yellow, x0, x1);

    const flat = (pts: Array<readonly [number, number]>, col: RGBA, y = Y_PAINT, u: readonly [number, number] = LANE_U.white): void => {
      const uvs = pts.map(([x, q], i) => [u[0] + (u[1] - u[0]) * ((i + 1) % 2), -(x + q) / LANE_TILE_M] as const);
      p.quad(pts, uvs, [col, col, col, col], y, z, hw);
    };
    // buffer hatching: slanted bars every 3 m
    for (let x = x0 + 1; x + 1.6 < x1; x += 3) {
      const q0 = LANE_Q.buffer[0] + 0.14, q1 = LANE_Q.buffer[1] - 0.14;
      flat([[x, q0], [x + 1.1, q1], [x + 0.35, q0], [x + 1.45, q1]], tone(rng.range(0.6, 0.95)));
    }

    /** a cell of the atlas, read by a driver heading west (top of the letters to the west, their left to the south) */
    const cell = (xc: number, len: number, q: readonly [number, number], v: readonly [number, number], a: number): void => {
      const [u0, u1] = LANE_U.cells;
      const w = xc - len / 2, e = xc + len / 2;
      p.quad([[w, q[0]], [w, q[1]], [e, q[0]], [e, q[1]]], [[u1, v[1]], [u0, v[1]], [u1, v[0]], [u0, v[0]]], [[1, 1, 1, a], [1, 1, 1, a], [1, 1, 1, a], [1, 1, 1, a]], Y_PAINT + 0.002, z, hw);
    };
    // BUS ONLY before the crossing at the west end: BUS is read first (nearest the driver), ONLY beyond it
    const bus: readonly [number, number] = [0.5, 3.15];
    const stop = west + STOP_LINE + 0.6;
    cell(stop + 2, 3.2, bus, LANE_CELL.only, 0.97);
    cell(stop + 6.6, 3.2, bus, LANE_CELL.bus, 0.97);
    // bike marks: after the crossing the rider comes from, and mid block
    const bike: readonly [number, number] = [LANE_Q.bike[0] + 0.25, LANE_Q.bike[1] - 0.25];
    for (const x of [east - 12, (west + east) / 2, west + 14]) { cell(x, 2.4, bike, LANE_CELL.bike, 0.92); if (TODAY) cell(x - 3.1, 2.2, bike, LANE_CELL.arrow, 0.9); }
    const bars = (xa: number, xb: number): void => {
      const k = Math.floor((xb - xa + 0.6) / 1.2);
      for (let i = 0; i < k; i++) {
        const x = xa + i * 1.2 + (xb - xa - (k * 1.2 - 0.6)) / 2;
        flat([[x, LANE_Q.bike[0]], [x, LANE_Q.bike[1]], [x + 0.6, LANE_Q.bike[0]], [x + 0.6, LANE_Q.bike[1]]], [1, 1, 1, rng.range(0.55, 0.92)], Y_BAR, LANE_U.green);
      }
    };
    // west crossing (and, between two blocks, the junction and the next block's crossing)
    if (n === 0) bars(west, x0);
    if (next) bars(x1, next.west + zebra);
    else bars(x1, east);

    // worn short white dashes carry the bus lane's line across the junction
    for (let x = x1 + 0.4; x + 0.6 < (next ? next.west + zebra : east); x += 1.8) {
      flat([[x, LANE_Q.busLine[0]], [x, LANE_Q.busLine[1]], [x + 0.6, LANE_Q.busLine[0]], [x + 0.6, LANE_Q.busLine[1]]], [1, 1, 1, rng.range(0.4, 0.8)], Y_BAR);
    }

    // patched asphalt through the paint, and pink survey marks
    for (let i = 0; i < 7; i++) {
      const x = rng.range(x0, x1 - 6), l = rng.range(0.8, 5), q = rng.range(0.4, 10.6), wq = rng.range(0.35, 1.3);
      const c: RGBA = [0.11, 0.11, 0.125, rng.range(0.62, 0.9)];
      flat([[x, q], [x + 0.1, q + wq], [x + l, q - 0.05], [x + l - 0.1, q + wq + 0.05]], c, Y_PAINT + 0.004);
    }
    for (let i = 0; i < 3; i++) {
      const x = rng.range(x0, x1), q = rng.range(2, 10), a = rng.range(0.5, 0.75);
      const pink: RGBA = [0.95, 0.16, 0.45, a];
      flat([[x, q], [x, q + 0.09], [x + 0.7, q], [x + 0.7, q + 0.09]], pink, Y_PAINT + 0.005);
      flat([[x + 0.3, q - 0.3], [x + 0.3, q + 0.4], [x + 0.39, q - 0.3], [x + 0.39, q + 0.4]], pink, Y_PAINT + 0.005);
    }
  }
  return p.geometry();
}

// ---------------------------------------------------------------- the bus stop

/** where the stop stands: on the north walk, past Throop for a westbound bus */
export const BUS_STOP_X = -27;

/** A pole with a blue plate and our own line letters, and a plain glass-backed shelter: one vertex-coloured mesh. */
function busStop(z0: number, x = BUS_STOP_X): { geometry: THREE.BufferGeometry; colliders: StaticCollider[] } {
  const parts: THREE.BufferGeometry[] = [];
  const paint = (g: THREE.BufferGeometry, color: string): void => {
    const gg = g.index ? g.toNonIndexed() : g;
    const c = new THREE.Color(color), n = gg.getAttribute('position').count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    gg.setAttribute('color', new THREE.BufferAttribute(a, 3));
    gg.deleteAttribute('uv');
    parts.push(gg);
  };
  const box = (w: number, h: number, d: number, px: number, py: number, pz: number, color: string): void => paint(new THREE.BoxGeometry(w, h, d).translate(px, py, pz), color);
  // the walk starts 0.2 m outside the road edge; z grows toward the road on the north side
  const kerb = z0;
  const poleX = x - 3.2, poleZ = kerb - 0.55;
  paint(new THREE.CylinderGeometry(0.045, 0.055, 3.1, 8).translate(poleX, 1.7, poleZ), '#1c4f9c');
  box(0.7, 0.62, 0.04, poleX, 3.05, poleZ, '#1c4f9c');
  box(0.7, 0.09, 0.05, poleX, 3.4, poleZ, '#e8e6de');
  // "K7" on both faces, made of thin boxes along the letter strokes
  for (const side of [1, -1]) {
    [...'K7'].forEach((ch, i) => {
      const lw = 0.19, lh = 0.3;
      for (const line of STROKES[ch]) {
        for (let k = 0; k + 1 < line.length; k++) {
          const at = (q: readonly [number, number]): [number, number] => [side * (-0.23 + i * 0.27 + q[0] * lw), 3.2 - q[1] * lh];
          const [ax, ay] = at(line[k]), [bx, by] = at(line[k + 1]);
          const len = Math.hypot(bx - ax, by - ay) + 0.04;
          paint(new THREE.BoxGeometry(len, 0.045, 0.008).rotateZ(Math.atan2(by - ay, bx - ax)).translate(poleX + (ax + bx) / 2, (ay + by) / 2, poleZ + side * 0.025), '#f4f2ea');
        }
      }
    });
  }
  // shelter: four posts, a roof, a back of pale glass panes in frames, a bench
  const back = kerb - 1.95, front = kerb - 0.75, hx = 1.7;
  for (const sx of [-hx, hx]) for (const pz of [back, front]) box(0.07, 2.35, 0.07, x + sx, 1.32, pz, '#3a3e44');
  box(3.7, 0.09, 1.5, x, 2.52, (back + front) / 2, '#4a4f56');
  box(3.72, 0.14, 0.04, x, 2.47, front + 0.14, '#2b2e33');
  for (const sx of [-1.13, 0, 1.13]) box(1.06, 1.7, 0.025, x + sx, 1.38, back, '#8fa6ac');
  for (const sx of [-hx + 0.57, hx - 0.57]) box(0.04, 1.75, 0.05, x + sx, 1.38, back, '#3a3e44');
  box(3.4, 0.05, 0.05, x, 2.26, back, '#3a3e44');
  box(3.4, 0.05, 0.05, x, 0.5, back, '#3a3e44');
  box(2.0, 0.07, 0.34, x, 0.62, back + 0.27, '#6e5138');
  for (const sx of [-0.85, 0.85]) box(0.06, 0.45, 0.3, x + sx, 0.38, back + 0.27, '#3a3e44');
  const posts: Array<[number, number, number]> = [[poleX, poleZ, 0.12], [x - hx, back, 0.12], [x - hx, front, 0.12], [x, back, 0.3], [x + hx, back, 0.12], [x + hx, front, 0.12]];
  if (TODAY) {
    // the blue end panel (east end, toward the oncoming bus) with the stop's name down it in two words
    const px = x + hx + 0.06, mid = (back + front) / 2;
    box(0.05, 1.85, 1.1, px, 1.35, mid, '#1c4f9c');
    box(0.06, 0.08, 1.1, px, 2.32, mid, '#e8e6de');
    for (const side of [1, -1]) STOP_NAME.split(' ').forEach((word, row) => {
      const lw = 0.14, lh = 0.24, gap = 0.06, total = word.length * (lw + gap) - gap;
      [...word].forEach((ch, i) => {
        for (const line of STROKES[ch] ?? []) for (let k = 0; k + 1 < line.length; k++) {
          const at = (q: readonly [number, number]): [number, number] => [-total / 2 + i * (lw + gap) + q[0] * lw, 1.95 - row * 0.38 - q[1] * lh];
          const [ax, ay] = at(line[k]), [bx, by] = at(line[k + 1]);
          paint(new THREE.BoxGeometry(0.008, 0.032, Math.hypot(bx - ax, by - ay) + 0.03).rotateX(Math.atan2(by - ay, bx - ax) * side).translate(px + side * 0.03, (ay + by) / 2, mid - side * (ax + bx) / 2), '#f4f2ea');
        }
      });
    });
    // a young bare tree inside a low iron fence, and two bins (blue and grey)
    const tx = TREE_X, tz = kerb - 0.75;
    paint(new THREE.CylinderGeometry(0.05, 0.08, 2.6, 6).translate(tx, 1.45, tz), '#4a3d33');
    for (const [dx, dy, lean, len] of [[-0.3, 2.75, 0.7, 0.9], [0.32, 2.9, -0.65, 1.0], [-0.12, 3.25, 0.3, 0.9], [0.14, 3.4, -0.25, 0.8]] as const) paint(new THREE.CylinderGeometry(0.012, 0.03, len, 4).rotateZ(lean).translate(tx + dx, dy, tz), '#4a3d33');
    box(1.2, 0.04, 0.9, tx, 0.17, tz, '#3b3128');
    for (const s of [-1, 1]) {
      for (const y of [0.4, 0.62]) { box(1.3, 0.03, 0.03, tx, y, tz + s * 0.5, '#17181a'); box(0.03, 0.03, 1.0, tx + s * 0.65, y, tz, '#17181a'); }
      for (let i = 0; i <= 8; i++) box(0.025, 0.55, 0.025, tx - 0.65 + i * 0.1625, 0.42, tz + s * 0.5, '#17181a');
      for (let i = 1; i < 6; i++) box(0.025, 0.55, 0.025, tx + s * 0.65, 0.42, tz - 0.5 + i * (1 / 6), '#17181a');
    }
    for (const [bx, colour] of [[tx - 1.3, '#2457a8'], [tx - 1.92, '#7b7f82']] as const) { box(0.5, 0.8, 0.55, bx, 0.55, tz, colour); box(0.56, 0.08, 0.6, bx, 0.99, tz, '#3a3d41'); }
    posts.push([tx - 0.35, tz, 0.45], [tx + 0.35, tz, 0.45], [tx - 1.3, tz, 0.36], [tx - 1.92, tz, 0.36]);
  }
  const geometry = mergeAll(parts);
  const colliders: StaticCollider[] = posts.map(([cx, cz, r], i) => ({ shape: { kind: 'circle', r }, pos: { x: cx, z: cz }, id: `lanes-stop-${i}` }));
  return { geometry, colliders };
}

function mergeAll(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const arrs = list.map((l) => l.getAttribute(name).array as Float32Array);
    const out = new Float32Array(arrs.reduce((n, a) => n + a.length, 0));
    let o = 0;
    for (const a of arrs) { out.set(a, o); o += a.length; }
    g.setAttribute(name, new THREE.BufferAttribute(out, 3));
  }
  for (const l of list) l.dispose();
  g.computeBoundingSphere();
  return g;
}

/** Two meshes (paint, stop) and the stop's colliders; null when DeKalb is not in the net. */
export function buildLanePaint(net: RoadNet, d: Derived, mats: IMaterialLibrary): { group: THREE.Group; colliders: StaticCollider[] } | null {
  const blocks = lanesBlocks(net, d);
  if (blocks.length === 0) return null;
  const group = new THREE.Group();
  group.name = 'lanes-dekalb';
  const paint = new THREE.Mesh(lanePaintGeometry(blocks), mats.get('lanePaint', 0));
  paint.name = 'lanes-paint';
  paint.receiveShadow = true;
  paint.renderOrder = -1;
  group.add(paint);
  const b = blocks.find((k) => k.west <= BUS_STOP_X && k.east >= BUS_STOP_X);
  const colliders: StaticCollider[] = [];
  if (b) {
    // the stop stands on the pavement, 0.15 m up
    const s = busStop(centreZ(b, BUS_STOP_X) - b.width / 2);
    const m = new THREE.Mesh(s.geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.25 }));
    m.name = 'lanes-busstop';
    m.receiveShadow = true;
    group.add(m);
    colliders.push(...s.colliders);
  }
  return { group, colliders };
}

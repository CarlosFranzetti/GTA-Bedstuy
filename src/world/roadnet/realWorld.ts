/**
 * REALWORLD: assembles a walkable world on the real street network (`?map=real`). DYNAMIC-IMPORT ONLY: nothing on the default
 * path may import this file (it pulls in the whole roadnet stack and the shipped network JSON).
 *
 *   const rw = await buildRealWorld({ materials, rng, tier });
 *   rw.group / rw.colliders / rw.spawn / rw.chunkMeshes / rw.lots / rw.notice
 *
 * Pieces, in the order they land in the group (each one is swapped for a plain stand-in if it throws, and the swap is recorded
 * in `rw.standIns`, so the build never fails for want of one piece):
 *   ground      one dull plane under everything (so a gap in the meshes is grey, not sky)
 *   roads       WP4 meshRoads: asphalt ribbons, junction polygons, sidewalks, curbs, markings (stand-in: flat grey ribbons)
 *   buildings   WP5 faces + lots on the real frontages -> BuildingGen (stand-in: extruded boxes from the building rings)
 *   el          WP10 elReal / elStructureReal: J/Z on Broadway and M on Myrtle, columns with colliders
 *   sidewalks   WP3 graph (returned, not drawn: pedestrians are off in this mode)
 * Traffic lanes and signals (WP2) come from `buildRealLanes(rw)` for when the traffic system is moved over; nothing in the
 * world uses them yet.
 */
import * as THREE from 'three';
import { TACO_CLEAR } from '@/game/npc/tacoSpot';
import { noteLitterNight } from '@/world/props/litterClock';
import type { Vec2 } from '@/core/Math2';
import type { Rng } from '@/core/Rng';
import type { IMaterialLibrary, LaneGraph, Lot, StaticCollider } from '@/world/types';
import type { Quality } from '@/render/Shadows';
import { CHUNK_RANGE_PER_M_HEIGHT, FINE_CELLS, chunkRangeFor, chunkKeyOf, chunkKeyOfCell, splitMeshesIntoCells, type ChunkLayout } from '@/render/Culling';
import { buildBuildings } from '@/world/BuildingGen';
import { SIDEWALK_HEIGHT } from '@/world/WorldBuilder';
import { loadRoadNet } from './MapSource';
import type { RoadNet } from './RoadNet';
import { deriveGeometry, pullInside, type Derived } from './derive';
import { buildRoadMeshes } from './meshRoads';
import { CHUNK_ANCHOR, chunkLayoutFromBounds, ROAD_CHUNK_PREFIX, tagRoadChunks } from './chunksReal';
import { buildSidewalkGraph, type SidewalkNet } from './sidewalks';
import { blockFaces } from './faces';
import { placeLots } from './lotsReal';
import { allColumnSpots, buildElPaths } from './elReal';
import { buildElStructureReal } from './elStructureReal';
import { RealTrains } from './elTrainsReal';
import { RealBuildingStreamer, type ColliderHost, type StreamRanges } from './buildingStream';
import type { RealLot } from './lotsReal';
import { pointInPolygon, signedArea } from './geom';
import { setLampsLit, type LampSpot } from '@/world/FurnitureGen';
import type { RealProps } from './propsReal';
import type { RealTraffic } from './trafficReal';
import type { RealPlaces, PlacesTable } from './placesReal';
import type { RealLotTiles, LotSource } from './lotStreamReal';
import type { LandmarkLayer } from '@/world/landmarks/layer';
import type { RingPropsStreamer } from './propsStream';
import { R1R2_EXTENT, R3_EXTENT, offsetRing } from './extents';

/** street furniture is built at boot for the first two rings plus this margin (m); the outer rings are streamed by tile (propsStream.ts) */
const PROPS_REACH = 150;

export interface RealWorld {
  net: RoadNet;
  derived: Derived;
  group: THREE.Group;
  colliders: StaticCollider[];
  lots: Lot[];
  /** building and road meshes with `userData.cell` / `userData.chunk`, for a ChunkCuller */
  chunkMeshes: THREE.Mesh[];
  chunks: ChunkLayout;
  sidewalks: SidewalkNet;
  /** player start on a sidewalk, and the heading (radians, 0 = north) along the street there */
  spawn: Vec2;
  spawnHeading: number;
  /** the streamed buildings (root is inside `group`) */
  streamer: RealBuildingStreamer | null;
  /** attach (or replace) the physics collider host: replays every collider currently standing */
  setColliderHost: (h: ColliderHost) => void;
  /** per frame: streams buildings around (px, pz), runs the el trains. cam = camera position. */
  update: (dt: number, px: number, pz: number, cam: { x: number; y: number; z: number }, night: boolean, inRoom?: boolean) => void;
  trains: RealTrains | null;
  /** one line for the screen; empty since the real map became the main map */
  notice: string;
  /** blocks left without lots and boxes because their building ring leaves the kerb ring */
  badBlocks: number[];
  /** pieces that fell back to a stand-in, with the reason */
  standIns: string[];
  /** the el: station list for the timetable hook-up later */
  el: ReturnType<typeof buildElPaths>;
  /** street furniture (lamps, signals, signs, trees, hydrants); null when it fell back. main: world.lamps = rw.lamps, world.furnitureGroup = rw.furnitureGroup */
  props: RealProps | null;
  /** MAP4: street furniture of the outer rings, built per tile near the player (null when the props failed); `.settle(x, z)` builds the tiles around a point now */
  ringProps: RingPropsStreamer | null;
  lamps: LampSpot[];
  furnitureGroup: THREE.Group;
  /**
   * Traffic adapter: the grid-shaped model of the real lanes, sidewalks and crosswalks plus the real signal controller, for the
   * unchanged TrafficSystem / CopSystem (see main.ts lines in docs). null when it fell back. `update` flips the signal heads from it.
   */
  traffic: RealTraffic | null;
  /** the lot tiles (512 m files placed as the player nears them); null when the buildings fell back to boxes */
  lotTiles: RealLotTiles | null;
  /** landmark sites under invented names, built by distance (src/world/landmarks); null when it fell back */
  landmarks: LandmarkLayer | null;
  /** the places table over the real lots; null when it fell back */
  places: RealPlaces | null;
  /** player start outside HOME's door (equals spawn / spawnHeading when places fell back) */
  homeSpawn: { x: number; z: number; heading: number };
  /** moves HOME / deli / club doors and nav targets onto the real lots; call once before the interiors are built (no-op without places) */
  applyDoors: () => void;
  stats: { meshes: number; triangles: number; lots: number; colliders: number; ms: Record<string, number>; /** REALFIX: fenced lots standing in for the blocks without buildings */ fences: { lots: number; panels: number }; /** REALFIX2: blocks whose building ring was repaired (repairBadBlocks) */ repaired?: number };
}

export interface RealWorldOptions {
  materials: IMaterialLibrary;
  rng: Rng;
  tier?: Quality;
  /** where the streamer hands building colliders (can also be set later with `rw.setColliderHost`) */
  colliders?: ColliderHost;
  /** override the streamer's ranges (renders: far = 1e5 shows boxes over the whole map) */
  streamRanges?: Partial<StreamRanges>;
  /** build the near ring around the spawn for up to this many ms before returning (default 2500); the rest streams in `update` */
  warmMs?: number;
  /** where the lot tiles come from (default: fetch public/data/real/); tests pass a reader of the files */
  lotSource?: LotSource;
  /** override the landmark layer's near / far ranges (renders) */
  landmarkRanges?: Partial<{ near: number; far: number }>;
  /** force the stand-ins (tests, and to compare against the real pieces) */
  forceStandIns?: boolean;
}

/** Was the "Real-map preview ... expect rough edges" line. The real map is the main map now (22 Nov 2026): nothing to say, so no text is drawn. */
export const REAL_NOTICE = '';

const triCount = (m: THREE.Mesh): number => {
  const g = m.geometry;
  const n = g.index ? g.index.count / 3 : g.getAttribute('position').count / 3;
  return n * ((m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1);
};

/** Triangles and mesh (= draw) counts of everything below `root`, optionally only meshes whose bounding sphere reaches `radius` of `centre`. */
export function measureWorld(root: THREE.Object3D, centre?: Vec2, radius = Infinity): { meshes: number; triangles: number } {
  let meshes = 0, triangles = 0;
  const c = new THREE.Vector3(), s = new THREE.Sphere();
  root.updateWorldMatrix(true, true);
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.visible) return;
    if (centre && radius < Infinity) {
      const g = m.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      s.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld);
      if ((m as THREE.InstancedMesh).isInstancedMesh) { meshes++; triangles += triCount(m); return; } // whole-line instanced kinds are counted whole
      c.set(centre.x, s.center.y, centre.z);
      if (c.distanceTo(s.center) > radius + s.radius) return;
    }
    meshes++;
    triangles += triCount(m);
  });
  return { meshes, triangles };
}

/** Flat grey ribbons from the derived legs plus one grey polygon per node polygon: the stand-in for meshRoads. */
function standInRoads(net: RoadNet, d: Derived, mats: IMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  g.name = 'roads-standin';
  const pos: number[] = [];
  const quad = (a: Vec2, b: Vec2, c: Vec2, dd: Vec2): void => {
    for (const p of [a, b, c, a, c, dd]) pos.push(p.x, 0.02, p.z);
  };
  net.edges.forEach((E, e) => {
    if (E.level !== 0) return;
    const L = net.lengths[e];
    const c0 = d.cuts[e].cutA, c1 = L - d.cuts[e].cutB;
    if (c1 - c0 < 0.05) return;
    for (let k = 0; k < E.pts.length - 1; k++) {
      const a = E.pts[k], b = E.pts[k + 1];
      const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const nx = (-(b.z - a.z) / l) * (E.width / 2), nz = ((b.x - a.x) / l) * (E.width / 2);
      quad({ x: a.x + nx, z: a.z + nz }, { x: b.x + nx, z: b.z + nz }, { x: b.x - nx, z: b.z - nz }, { x: a.x - nx, z: a.z - nz });
    }
  });
  for (const poly of d.nodePolys) {
    for (let i = 1; i < poly.length - 1; i++) for (const p of [poly[0], poly[i], poly[i + 1]]) pos.push(p.x, 0.02, p.z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const mat = mats.get('asphalt', 1);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'roadway';
  g.add(mesh);
  return g;
}

/** Box buildings from the building rings (height by block hash 8..20 m): the stand-in for faces + lots + BuildingGen. */
function standInBuildings(net: RoadNet, d: Derived, mats: IMaterialLibrary, skipBlocks?: ReadonlySet<number>): { group: THREE.Group; colliders: StaticCollider[] } {
  const group = new THREE.Group();
  group.name = 'buildings-standin';
  const pos: number[] = [];
  const colliders: StaticCollider[] = [];
  d.buildingRings.forEach((ring, i) => {
    if (ring.length < 3 || skipBlocks?.has(i)) return;
    const h = 8 + ((i * 2654435761) >>> 0) % 13;
    const pts = signedArea(ring) > 0 ? ring : ring.slice().reverse();
    const n = pts.length;
    for (let k = 0; k < n; k++) {
      const a = pts[k], b = pts[(k + 1) % n];
      pos.push(a.x, 0, a.z, b.x, 0, b.z, b.x, h, b.z, a.x, 0, a.z, b.x, h, b.z, a.x, h, a.z);
    }
    for (let k = 1; k < n - 1; k++) for (const p of [pts[0], pts[k], pts[k + 1]]) pos.push(p.x, h, p.z);
    colliders.push({ shape: { kind: 'polygon', points: pts.map((p) => ({ x: p.x, z: p.z })) }, pos: { x: 0, z: 0 }, id: `standin-bld-${i}` });
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mats.get('brickRed', 0));
  mesh.name = 'brickRed';
  group.add(mesh);
  return { group, colliders };
}

/**
 * Blocks whose building ring leaves the kerb ring (derive.ts defect: a ring vertex outside the kerb polygon; Lena listed 27, 46,
 * 64, 65, 176, 184). They get no stand-in box and no lots until derive.ts is fixed.
 */
export function badBlocks(net: RoadNet, d: Derived): Set<number> {
  const bad = new Set<number>();
  net.blocks.forEach((_, i) => {
    const ring = d.buildingRings[i], curb = d.curbRings[i];
    if (!ring || ring.length < 3) return;
    if (!curb || curb.length < 3 || ring.some((p) => !pointInPolygon(p, curb))) bad.add(i);
  });
  return bad;
}

/**
 * REALFIX: blocks whose kerb ring covers a carriageway: a centreline sample (every 3 m of a driven edge, outside the junction polygons) lies inside the ring.
 * Their sidewalk slab and kerb would stand on the road; the blocks are all in `badBlocks` (a ring that wrong cannot hold a building ring).
 */
export function kerbCoversRoad(net: RoadNet, d: Derived, blocks: Iterable<number>): Set<number> {
  const out = new Set<number>();
  for (const b of blocks) if (ringCoversRoad(net, d, d.curbRings[b])) out.add(b);
  return out;
}

/** a centreline sample (every 3 m of a driven edge, outside the junction polygons) lies inside `ring` */
export function ringCoversRoad(net: RoadNet, d: Derived, ring: ReadonlyArray<Vec2> | undefined): boolean {
  {
    if (!ring || ring.length < 3) return false;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const q of ring) { x0 = Math.min(x0, q.x); z0 = Math.min(z0, q.z); x1 = Math.max(x1, q.x); z1 = Math.max(z1, q.z); }
    return net.edges.some((E, e) => {
      if (E.level !== 0 || E.cls === 'ped' || E.a === E.b) return false;
      const L = net.lengths[e], c0 = d.cuts[e].cutA + 1, c1 = L - d.cuts[e].cutB - 1;
      for (let s = c0; s <= c1; s += 3) {
        const p = net.pointAt(e, s).p;
        if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) continue;
        if (pointInPolygon(p, ring)) return true;
      }
      return false;
    });
  }
}

/**
 * REALFIX2 (bare blocks): `deriveGeometry` has `repairRings` off because repaired rings put colliders where traffic drives. Here the repair is tried block by
 * block on the blocks `badBlocks` lists, and kept only when the pulled-in ring is simple, inside the kerb ring, covers no driven centreline and has no vertex or
 * edge midpoint on the roadway. A repaired block gets its building ring (so lots, walking ring and buildings follow); the rest stay bad (fenced lots).
 * Mutates `d.buildingRings`; returns the repaired block numbers.
 */
export function repairBadBlocks(net: RoadNet, d: Derived): number[] {
  const done: number[] = [];
  for (const b of badBlocks(net, d)) {
    const ring = d.buildingRings[b], curb = d.curbRings[b];
    if (!ring || ring.length < 4 || !curb || curb.length < 3) continue;
    const pulled = pullInside(ring, curb);
    if (!pulled || pulled.length < 3 || Math.abs(signedArea(pulled)) < REPAIR_MIN_AREA) continue;
    if (pulled.some((p, i) => !pointInPolygon(p, curb) || net.isOnRoad(p) || net.isOnRoad({ x: (p.x + pulled[(i + 1) % pulled.length].x) / 2, z: (p.z + pulled[(i + 1) % pulled.length].z) / 2 }))) continue;
    if (ringCoversRoad(net, d, pulled)) continue;
    d.buildingRings[b] = pulled;
    done.push(b);
  }
  return done;
}
const REPAIR_MIN_AREA = 60;

/** a lot tile's box (minX, minZ, maxX, maxZ) touches the polygon: some point of a 5 x 5 sample of the box is inside it */
export function boxTouchesPolygon(b: readonly [number, number, number, number], poly: ReadonlyArray<Vec2>): boolean {
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
    if (pointInPolygon({ x: b[0] + ((b[2] - b[0]) * i) / 4, z: b[1] + ((b[3] - b[1]) * j) / 4 }, poly)) return true;
  }
  return false;
}

/** nearest sidewalk-graph node to p, and the heading of the nearest street there */
function spawnNear(net: RoadNet, sw: SidewalkNet, p: Vec2): { spawn: Vec2; heading: number } {
  let best: Vec2 | null = null, bd = Infinity;
  for (const n of Object.values(sw.graph.nodes)) {
    const dd = Math.hypot(n.pos.x - p.x, n.pos.z - p.z);
    if (dd < bd) { bd = dd; best = n.pos; }
  }
  const at = best ?? p;
  const h = net.nearestEdge(at, 200);
  const heading = h ? Math.atan2(h.dir.x, -h.dir.z) : 0;
  return { spawn: { x: at.x, z: at.z }, heading };
}

export async function buildRealWorld(opts: RealWorldOptions): Promise<RealWorld> {
  const { materials: mats, rng } = opts;
  const tier: Quality = opts.tier ?? 'high';
  const ms: Record<string, number> = {};
  const standIns: string[] = [];
  const t = (name: string, t0: number): void => { ms[name] = Math.round(performance.now() - t0); };

  let t0 = performance.now();
  const net = await loadRoadNet();
  const derived = deriveGeometry(net);
  const repairedBlocks = opts.forceStandIns ? [] : repairBadBlocks(net, derived);
  t('net+derive', t0);

  const group = new THREE.Group();
  group.name = 'world-real';
  const colliders: StaticCollider[] = [];
  const chunkMeshes: THREE.Mesh[] = [];
  const fine = FINE_CELLS[tier];
  const chunks = chunkLayoutFromBounds(net.bounds, fine, CHUNK_ANCHOR);

  // ground
  {
    const b = net.bounds, pad = 400;
    // Cut into tiles of about 350 m: as two triangles 8 km wide its depth was rounded so badly at larger picture sizes (seen in the
    // software renderer at 1024 x 576) that it covered the road 6 cm above it
    const gw = b.maxX - b.minX + 2 * pad, gd = b.maxZ - b.minZ + 2 * pad;
    const g = new THREE.PlaneGeometry(gw, gd, Math.ceil(gw / 350), Math.ceil(gd / 350));
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x4b4f47, roughness: 1 }));
    m.position.set((b.minX + b.maxX) / 2, -0.06, (b.minZ + b.maxZ) / 2);
    m.name = 'ground-real';
    m.receiveShadow = true;
    group.add(m);
  }

  // sidewalk graph (also feeds the road zebra bands)
  t0 = performance.now();
  const sidewalks = buildSidewalkGraph(net, derived);
  t('sidewalks', t0);

  // roads
  t0 = performance.now();
  let roads: THREE.Group;
  try {
    if (opts.forceStandIns) throw new Error('forced');
    roads = buildRoadMeshes(net, derived, mats, { tier, crosswalks: sidewalks.crosswalks, core: R3_EXTENT, skipBlocks: kerbCoversRoad(net, derived, badBlocks(net, derived)) });
    roads.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && typeof m.userData.chunk === 'string') chunkMeshes.push(m); });
  } catch (e) {
    standIns.push(`roads: ${(e as Error).message}`);
    roads = standInRoads(net, derived, mats);
  }
  group.add(roads);
  t('roads', t0);

  // LANES: DeKalb's bus and bike lanes and the Throop bus stop, unless built with VITE_LANES=0
  if (import.meta.env.VITE_LANES !== '0' && !opts.forceStandIns) {
    const lanes = (await import('./lanePaint')).buildLanePaint(net, derived, mats);
    if (lanes) { group.add(lanes.group); colliders.push(...lanes.colliders); }
  }

  let { spawn, heading } = spawnNear(net, sidewalks, { x: 0, z: 0 });

  const bad = badBlocks(net, derived);

  // REALFIX: the blocks that cannot take buildings get a plain fenced lot instead of bare ground (fenceLots.ts); soft: no fence if it throws
  let fenceInfo = { lots: 0, panels: 0 };
  try {
    if (opts.forceStandIns) throw new Error('forced');
    const { buildFenceLots } = await import('./fenceLots');
    const fl = buildFenceLots(net, derived, bad, new THREE.MeshStandardMaterial({ color: 0x4d5256, roughness: 0.9, metalness: 0.2, side: THREE.DoubleSide }));
    if (fl) {
      const lay = { ...chunks, cellX: 256, cellZ: 256, chunkX: 256, chunkZ: 256 };
      splitMeshesIntoCells(fl.group, lay.cellX, lay.cellZ, undefined, 0, lay.originX, lay.originZ);
      tagRoadChunks(fl.group, lay);
      fl.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && typeof m.userData.chunk === 'string') chunkMeshes.push(m); });
      group.add(fl.group);
      colliders.push(...fl.colliders);
      fenceInfo = { lots: fl.lots, panels: fl.panels };
    }
  } catch (e) { if (!opts.forceStandIns) standIns.push(`fences: ${(e as Error).message}`); } // forced stand-ins skip the fences quietly: they are an extra, not a stand-in for something

  // buildings: streamed by 128 m chunk around the player (WP4 buildingStream), far boxes beyond; stand-in boxes if it throws
  t0 = performance.now();
  let lots: Lot[] = [];
  let places: RealPlaces | null = null;
  let applyDoors: () => void = () => undefined;
  let homeSpawn = { x: spawn.x, z: spawn.z, heading };
  let streamer: RealBuildingStreamer | null = null;
  let lotTiles: RealLotTiles | null = null;
  let landmarks: LandmarkLayer | null = null;
  let ownedLot: (l: Lot) => boolean = () => false;
  const held = new Map<string, StaticCollider>();
  let host: ColliderHost | undefined = opts.colliders;
  let litter: import('./litterReal').LitterReal | null = null; // TRASH: the street litter; it learns where streamed trees and bins stand
  const proxyHost: ColliderHost = {
    add: (cs) => { for (const c of cs) if (c.id) held.set(c.id, c); litter?.addFurniture(cs); host?.add(cs); },
    remove: (ids) => { for (const id of ids) held.delete(id); host?.remove(ids); },
  };
  try {
    if (opts.forceStandIns) throw new Error('forced');
    const faces = blockFaces(net, derived);
    // lots come as 512 m tiles (public/data/real/): the tiles over the first two rings are placed now (places, the home door and the
    // missions need them), the rest as the player comes near (RealLotTiles.update in `update`)
    const { RealLotTiles: Tiles, fetchLotSource } = await import('./lotStreamReal');
    lotTiles = new Tiles({ net, derived, faces, bad, source: opts.lotSource ?? fetchLotSource(), concurrency: 2, onLots: (ls) => { (lots as RealLot[]).push(...ls); streamer?.addLots(ls.filter((l) => !ownedLot(l))); } });
    await lotTiles.init();
    lots = await lotTiles.loadWhere((b) => boxTouchesPolygon(b, R1R2_EXTENT));
    // places (Gus): the POI lots carry their shop sign; the home door gives the spawn. Soft: without it the lots stay plain.
    try {
      if (opts.forceStandIns) throw new Error('forced');
      const { RealPlaces, applyRealDoors } = await import('./placesReal');
      const { installShops } = await import('@/world/interiors/shops/install'); // INSIDE1: the DeKalb shops you can walk into
      const { shutPetiskiStreetDoor } = await import('@/world/interiors/shops/petiski');
      const table = (await import('@/world/data/places-real-r4.json')).default as unknown as PlacesTable;
      const { installArms } = await import('@/world/interiors/arms/install'); // INSIDE2: Pistachio Arms, lobby to roof
      const { installSchool } = await import('@/world/interiors/school/install'); // SCHOOL: Sparrowhawk's lobby and gym
      const { loadBedstuyData } = await import('@/world/Grid');
      const pl = new RealPlaces({ net, derived, faces, lots: lots as RealLot[], table, pois: loadBedstuyData().pois });
      const withPois = pl.lotsWithPois();
      const hs = pl.homeSpawn();
      if (![hs.x, hs.z, hs.heading].every(Number.isFinite)) throw new Error('home spawn not finite');
      // ARCADEIN: LOST QUARTER across from Coyotto; hosted and desktop builds only, `VITE_ARCADE=0` leaves it out
      const arcade = import.meta.env.VITE_HOSTED === '1' && import.meta.env.VITE_ARCADE !== '0' ? (await import('@/world/interiors/arcade/install')).installArcade : null;
      // POSTERS: the owner's posters on walls and by doors; hosted and desktop builds, `VITE_POSTERS=0` leaves them out
      const posters = import.meta.env.VITE_HOSTED === '1' && import.meta.env.VITE_POSTERS !== '0' ? await import('@/world/posters/streetPosters') : null;
      const doors = posters ? (await import('@/world/interiors/defs')).INTERIORS : null;
      applyDoors = () => { applyRealDoors(pl); installShops(); shutPetiskiStreetDoor(); installArms(); installSchool(); arcade?.(); if (posters && doors) group.add(posters.buildStreetPosters({ club: doors.club.door, deli: doors.deli.door, home: doors.home.door })); };
      places = pl; lots = withPois; homeSpawn = hs; spawn = { x: hs.x, z: hs.z }; heading = hs.heading;
    } catch (e) { standIns.push(`places: ${(e as Error).message}`); }
    let looks: ((bbl: string) => never) | undefined;
    try { looks = (await import('@/world/data/facadeObserved')).observedLook as never; } catch (e) { standIns.push(`looks: ${(e as Error).message}`); }
    // landmarks (src/world/landmarks): the lots a landmark owns get no generic building; the layer builds the landmark by distance
    try {
      if (opts.forceStandIns) throw new Error('forced');
      const lm = await import('@/world/landmarks/layer');
      landmarks = new lm.LandmarkLayer({ materials: mats, tier, colliders: proxyHost, ranges: opts.landmarkRanges, batch: true });
      ownedLot = (l) => lm.OWNED_BBLS.has((l as RealLot).bbl);
      group.add(landmarks.root);
    } catch (e) { standIns.push(`landmarks: ${(e as Error).message}`); landmarks = null; ownedLot = () => false; }
    streamer = new RealBuildingStreamer({ lots: (lots as RealLot[]).filter((l) => !ownedLot(l)), materials: mats, rng: rng.fork('buildings'), layout: chunks, tier, colliders: proxyHost, ranges: opts.streamRanges, looks });
    group.add(streamer.root);
    const end = performance.now() + (opts.warmMs ?? 2500);
    while (performance.now() < end) {
      streamer.update(spawn.x, spawn.z, 0, 250);
      const st = streamer.stats();
      if (st.queued === 0 && st.building === 0) break;
    }
    // ROWS: the landmark beside the home door too (it stood as a flat red box for the first seconds); one site, built once
    landmarks?.settleNear(spawn.x, spawn.z, 8);
  } catch (e) {
    standIns.push(`buildings: ${(e as Error).message}`);
    const bld = standInBuildings(net, derived, mats, bad);
    bld.group.position.y = SIDEWALK_HEIGHT;
    group.add(bld.group);
    colliders.push(...bld.colliders);
  }
  t('buildings', t0);

  // the el
  t0 = performance.now();
  const el = buildElPaths(net);
  let elSpots: Array<{ p: Vec2 }> = [];
  try {
    const spots = allColumnSpots(el.paths, derived, net);
    elSpots = spots;
    const elGroup = buildElStructureReal(el.paths, spots, mats, el.stations);
    group.add(elGroup);
    chunkMeshes.push(...tagElChunks(elGroup, chunks));
    spots.forEach((s, i) => colliders.push({ shape: { kind: 'circle', r: 0.4 }, pos: { x: s.p.x, z: s.p.z }, id: `el-real-col-${i}` }));
  } catch (e) {
    standIns.push(`el: ${(e as Error).message}`);
  }
  t('el', t0);

  let trains: RealTrains | null = null;
  try { trains = new RealTrains(el.paths, el.stations); group.add(trains.group); } catch (e) { standIns.push(`trains: ${(e as Error).message}`); }
  // street furniture (June): lamps, signals, signs, trees, hydrants, bins
  /** STOPS2: work per frame on a streamed furniture tile (ms) */
  const PROPS_SLICE_MS = 2;
  let props: RealProps | null = null;
  let ringProps: RingPropsStreamer | null = null;
  const furnitureGroup = new THREE.Group();
  t0 = performance.now();
  try {
    if (opts.forceStandIns) throw new Error('forced');
    const { buildRealProps, buildRealPropsSteps } = await import('./propsReal');
    const { nodeControl } = await import('./signalPhases');
    const controlsJson = (await import('@/world/data/roadnet-controls-r4.json')).default as unknown;
    const surveyed = await (await import('./treeData')).loadTreeData(); // TREES3: null (no file, tests) keeps the rule
    props = buildRealProps({ surveyed, net, derived, sidewalks, materials: mats, rng: rng.fork('props'), layout: chunks, tier, controls: nodeControl(net, controlsJson), avoid: elSpots.map((s) => s.p), region: offsetRing(R1R2_EXTENT, PROPS_REACH, 1.5) });
    group.add(props.group);
    colliders.push(...props.colliders);
    chunkMeshes.push(...props.chunkMeshes);
    // the outer rings (R3, R4): the same generator, a 512 m tile at a time as the player comes near (propsStream.ts)
    const baseRegion = offsetRing(R1R2_EXTENT, PROPS_REACH, 1.5);
    const { RingPropsStreamer: Ring } = await import('./propsStream');
    const range = chunkRangeFor(tier);
    ringProps = new Ring({
      build: (inTile, key) => buildRealProps({ surveyed, net, derived, sidewalks, materials: mats, rng: rng.fork(`props-ring:${key}`), layout: chunks, tier, controls: nodeControl(net, controlsJson), avoid: elSpots.map((s) => s.p), regionFn: inTile }),
      // STOPS2: in play a tile is made over several frames (the same build, pausing every PROPS_SLICE_MS); ?propslice=0 keeps the one-frame build
      buildSteps: typeof location !== 'undefined' && /[?&]propslice=0\b/.test(location.search) ? undefined
        : (inTile, key) => buildRealPropsSteps({ surveyed, net, derived, sidewalks, materials: mats, rng: rng.fork(`props-ring:${key}`), layout: chunks, tier, controls: nodeControl(net, controlsJson), avoid: elSpots.map((s) => s.p), regionFn: inTile }, PROPS_SLICE_MS),
      parent: group, colliders: proxyHost, bounds: net.bounds, covered: (p) => pointInPolygon(p, baseRegion), load: range, drop: range + 500, range,
    });
  } catch (e) { standIns.push(`props: ${(e as Error).message}`); props = null; }
  t('props', t0);

  // TRASH: litter on the pavements and in the gutters, one mesh that travels with the player; the phone has none
  if (tier !== 'phone' && !opts.forceStandIns) {
    try {
      const { LitterReal } = await import('./litterReal');
      const { INTERIORS } = await import('@/world/interiors/defs');
      const doorSpots = (): Vec2[] => {
        const out: Vec2[] = [spawn, homeSpawn, ...Object.values(INTERIORS).map((d) => d.door)];
        if (places) for (const id of Object.keys(places.table.pois)) { try { out.push(places.poiSpot(id)); } catch { /* a poi without a lot has no spot */ } }
        return out;
      };
      let spots: Vec2[] | null = null;
      litter = new LitterReal({ net, faces: blockFaces(net, derived), lots: () => lots as RealLot[], crosswalks: sidewalks.crosswalks, spots: () => (spots ??= [...doorSpots(), ...(import.meta.env.VITE_HOSTED === '1' && import.meta.env.VITE_TACO !== '0' ? TACO_CLEAR : [])]), tier: tier ?? 'high' });
      if (props) litter.addFurniture(props.colliders);
      if (litter.layer.mesh) group.add(litter.layer.mesh);
    } catch (e) { standIns.push(`litter: ${(e as Error).message}`); litter = null; }
  }

  // traffic: lanes, walking graph, crossings and the signal controller in the shape TrafficSystem reads (trafficReal.ts)
  let traffic: RealTraffic | null = null;
  t0 = performance.now();
  try {
    if (!opts.forceStandIns) traffic = (await import('./trafficReal')).makeRealTraffic(net, derived, sidewalks, (await import('@/world/data/roadnet-controls-r4.json')).default as unknown, 0, true);
  } catch (e) { standIns.push(`traffic: ${(e as Error).message}`); traffic = null; }
  t('traffic', t0);
  let signalHeads: ((g: THREE.Object3D, l: RealTraffic['lights']) => void) | null = null;
  if (props && traffic) void import('./propsReal').then((m) => { signalHeads = m.updateRealSignals; });

  let ringLit = false, ringBuilt = -1;
  const update: RealWorld['update'] = (dt, px, pz, cam, night, inRoom = false) => {
    trains?.update(dt, cam, night);
    // INSIDE1: in a room the player stands kilometres off the map; leave the street as it was, or its walls are gone on the way out.
    // Lamps and signal heads still follow the clock and the lights: the Arms roof looks down on them
    if (!inRoom) {
      streamer?.update(px, pz, cam.y, undefined, cam.x, cam.z); landmarks?.update(px, pz, cam.y);
      if (lotTiles && streamer) lotTiles.update(px, pz, streamer.ranges.far + Math.max(0, cam.y - 3) * CHUNK_RANGE_PER_M_HEIGHT + 160);
      ringProps?.update(px, pz);
      noteLitterNight(night); litter?.layer.update(dt, px, pz);
    }
    if (ringProps) {
      // REALFIX: lamp heads of tiles that streamed in follow the night flag (main.ts sets it on its own group only)
      if (night !== ringLit || ringProps.totalBuilt !== ringBuilt) { ringLit = night; ringBuilt = ringProps.totalBuilt; for (const g of ringProps.groups()) setLampsLit(g, night); }
    }
    if (traffic && props && signalHeads) { signalHeads(props.group, traffic.lights); if (ringProps) for (const g of ringProps.groups()) signalHeads(g, traffic.lights); }
  };
  const setColliderHost = (h: ColliderHost): void => { host = h; if (held.size) h.add([...held.values()]); };
  const stats = { ...measureWorld(group), lots: lots.length, colliders: colliders.length, ms, fences: fenceInfo, repaired: repairedBlocks.length };
  void ROAD_CHUNK_PREFIX;
  if (typeof window !== 'undefined') { // debug: scripts/perf-real.mjs reads the world and the review frames from the page
    const w = window as unknown as { __gtaRealWorld?: () => RealWorld; __gtaRealFrames?: () => Promise<unknown> };
    w.__gtaRealFrames = async () => (await import('./reviewFrames')).reviewFrames(w.__gtaRealWorld!());
  }
  const rwOut: RealWorld = { net, derived, group, colliders, lots, chunkMeshes, chunks, sidewalks, spawn, spawnHeading: heading, badBlocks: [...bad].sort((a, b) => a - b), streamer, setColliderHost, update, trains, notice: REAL_NOTICE, standIns, el, props, ringProps, traffic, lamps: props?.lamps ?? [], furnitureGroup: props?.group ?? furnitureGroup, places, homeSpawn, applyDoors, lotTiles, landmarks, stats };
  if (typeof window !== 'undefined') (window as unknown as { __gtaRealWorld?: () => RealWorld }).__gtaRealWorld = () => rwOut;
  return rwOut;
}

/**
 * The el's deck sections and name boards are 80 to 125 m long and were never culled (each a draw whenever the frustum touched
 * its sphere: 80 draws on a side street 40 m from the line). They get the key of the chunk holding their centre, prefixed so the
 * el's boxes do not stretch the chunk bounds of the props and roads sharing the grid cell, and join `chunkMeshes` for the
 * game's ChunkCuller (per-tier range, hysteresis). The station deck, canopy and columns are single whole-line draws and stay as they are.
 */
export function tagElChunks(el: THREE.Object3D, layout: ChunkLayout): THREE.Mesh[] {
  const tagged: THREE.Mesh[] = [];
  const box = new THREE.Box3(), c = new THREE.Vector3();
  el.updateWorldMatrix(true, true);
  el.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || !/^el:(section|sign)/.test(m.name)) return;
    box.setFromObject(m).getCenter(c);
    m.userData.chunk = EL_CHUNK_PREFIX + chunkKeyOf(layout, c.x, c.z);
    tagged.push(m);
  });
  return tagged;
}

/** Chunk key prefix of the el's culling chunks (see tagElChunks). */
export const EL_CHUNK_PREFIX = 'el_';

/** WP2 lane graph of a built real world (async only to keep lanes.ts out of the first chunk). */
export async function buildRealLanes(rw: RealWorld): Promise<LaneGraph> {
  const { buildLaneGraph } = await import('./lanes');
  return buildLaneGraph(rw.net, rw.derived);
}

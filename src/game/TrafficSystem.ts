import { hyp } from '@/core/Math2';
import { householdOut, setPedDayContext, setPedPlace, setPedWant } from '@/entities/models/pedBody';
import { HOUSEHOLD_TOGETHER, PEDS_TOGETHER, companionsFor, companyShare, isNeighbour } from './company';
import * as THREE from 'three';
import type { EventBus } from '@/core/Events';
import { dist, headingFromVec, perpRight, type Vec2 } from '@/core/Math2';
import { Rng } from '@/core/Rng';
import type {
  GraphNode, GridModel, IMaterialLibrary, IVehicle, IWorld2D, LaneNode, Lot, VehicleType,
} from '@/world/types';
import { PedSpawnScheduler, LOCAL_RADIUS, NEAR_SHARE, RECYCLE_DIST, RECYCLE_DIST_DEFICIT, REMOVE_CLEAR, SPAWN_RING_MIN, SPAWN_RING_MAX, spawnAllowed, inViewCone } from '@/entities/PedestrianSpawn';
import { PedSocial } from '@/game/PedSocial';
import { Pedestrian, type PedCrossing, type PedEnvironment, type StoopSpot } from '@/entities/Pedestrian';
import { TrafficAgent } from '@/entities/TrafficAgent';
import { VEHICLE_SPECS, Vehicle } from '@/entities/Vehicle';
import { ParkedBuilder, movingShellOn, parkedBuildOn, parkedNearDist, PARKED_LEAD, PARKED_URGENT } from '@/entities/parkedBuild';
/** SPIKES: what `spawnTraffic` needs of a car made as a shell */
interface MovingShell { readonly modelBuilt: boolean; driveAsShell(): void; buildModelStep(): boolean; buildModelNow(): void }
import { parkedCentreFor } from '@/world/streetFit';
import { pickPaint } from '@/entities/models/carLook';
import { skinTextureCount } from '@/entities/models/carSkin';
import { TrafficLights, type SignalLights } from './TrafficLights';
import { VehicleHours } from './trafficHours';
import { NPC_LIFE_BUILT, npcLifeWanted } from '@/game/npc';
import type { NpcLife } from '@/game/npc/NpcLife';
import type { CameoHost } from '@/game/npc/mcbibbims';

/** `ln:<segment>:<dir>:<i>` -> `ln:<segment>:<dir>` */
const laneKey = (id: string): string => id.slice(0, id.lastIndexOf(':'));

export type MakeVehicle = (type: VehicleType, pos: Vec2, heading: number, color: string) => IVehicle;
export type MakePed = (id: string, node: GraphNode) => Pedestrian;

/** Crosswalk edges of the sidewalk graph keyed `${from}>${to}` (both directions), for signal-aware pedestrians. */
export function buildPedCrossings(grid: GridModel): Map<string, PedCrossing> {
  if (grid.pedCrossings) return grid.pedCrossings as Map<string, PedCrossing>; // real map: built from the sidewalk graph
  const out = new Map<string, PedCrossing>();
  const crosswalks = grid.crosswalks ?? [];
  if (crosswalks.length === 0) return out;
  const nodes = Object.values(grid.sidewalks.nodes);
  const find = (p: Vec2): GraphNode | undefined => {
    let best: GraphNode | undefined;
    let bd = CROSSWALK_MATCH;
    for (const n of nodes) { const d = dist(n.pos, p); if (d <= bd) { bd = d; best = n; } }
    return best;
  };
  for (const cw of crosswalks) {
    const inter = grid.intersections.find((i) => i.id === cw.intersectionId);
    if (!inter) continue;
    const ns = grid.streetById(inter.nsStreetId);
    const ew = grid.streetById(inter.ewStreetId);
    let pa: Vec2;
    let pb: Vec2;
    let crossed: string;
    if (cw.side === 'E' || cw.side === 'W') {
      pa = { x: cw.a.x, z: cw.a.z - ew.sidewalkWidth / 2 };
      pb = { x: cw.b.x, z: cw.b.z + ew.sidewalkWidth / 2 };
      crossed = ew.id;
    } else {
      pa = { x: cw.a.x - ns.sidewalkWidth / 2, z: cw.a.z };
      pb = { x: cw.b.x + ns.sidewalkWidth / 2, z: cw.b.z };
      crossed = ns.id;
    }
    const na = find(pa);
    const nb = find(pb);
    if (!na || !nb || na.id === nb.id) continue;
    const info: PedCrossing = { intersectionId: inter.id, crossedStreetId: crossed };
    out.set(`${na.id}>${nb.id}`, info);
    out.set(`${nb.id}>${na.id}`, info);
  }
  return out;
}

/** Sitting places on the stoops of brownstone and rowhouse lots. */
export function buildStoopSpots(lots: readonly Lot[]): StoopSpot[] {
  const out: StoopSpot[] = [];
  for (const l of lots) {
    if (l.type !== 'brownstone') continue;
    const mx = (l.frontA.x + l.frontB.x) / 2;
    const mz = (l.frontA.z + l.frontB.z) / 2;
    out.push({
      pos: { x: mx + l.outward.x * STOOP_OUT, z: mz + l.outward.z * STOOP_OUT },
      outward: { x: l.outward.x, z: l.outward.z },
    });
  }
  return out;
}

/** Standing places beside the front of every mixed-use (shop) lot, for pedestrians who stop outside a door. */
export function buildDoorSpots(lots: readonly Lot[]): StoopSpot[] {
  const out: StoopSpot[] = [];
  for (const l of lots) {
    if (l.type !== 'mixeduse') continue;
    const mx = (l.frontA.x + l.frontB.x) / 2;
    const mz = (l.frontA.z + l.frontB.z) / 2;
    // beside the door, a little off the lot's centre so two shops do not pile people on the same square
    const ax = l.frontB.x - l.frontA.x, az = l.frontB.z - l.frontA.z;
    const al = hyp(ax, az) || 1;
    const off = Math.min(1.6, l.width * 0.25);
    out.push({
      pos: { x: mx + (ax / al) * off + l.outward.x * DOOR_OUT, z: mz + (az / al) * off + l.outward.z * DOOR_OUT },
      outward: { x: l.outward.x, z: l.outward.z },
      kind: 'door',
    });
  }
  return out;
}

/**
 * Pedestrians out on the street as a fraction of the tier's budget, by hour of day (BIBLE section 7, the 'Peds' column
 * normalised so the 18-21 h peak is 1.0). Noon and 17-20 h are busy, 03-05 h is almost empty. Linear between keys.
 */
const PED_HOUR_KEYS: ReadonlyArray<readonly [number, number]> = [
  [0, 0.17], [3, 0.06], [5, 0.1], [6, 0.55], [8, 0.89], [9, 0.67], [11.5, 0.75], [12.5, 0.85], [14, 0.9], [16, 0.85],
  [17, 0.95], [18, 1], [20, 1], [21, 0.5], [24, 0.17],
];
export function pedHourFactor(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  for (let i = 1; i < PED_HOUR_KEYS.length; i++) {
    const [h1, f1] = PED_HOUR_KEYS[i];
    if (h <= h1) { const [h0, f0] = PED_HOUR_KEYS[i - 1]; return f0 + ((f1 - f0) * (h - h0)) / (h1 - h0); }
  }
  return PED_HOUR_KEYS[PED_HOUR_KEYS.length - 1][1];
}

/** Stoop sitting / door loitering rate multiplier by hour: lunchtime and evening stoops (BIBLE 7: 10-15% sitting), nights quiet. */
export function idleBoostForHour(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 11 && h < 15) return 7;
  if (h >= 16.5 && h < 21) return 4;
  if (h >= 15 && h < 16.5) return 4;
  if (h >= 8 && h < 11) return 2.5;
  if (h >= 21 || h < 5) return 0.5;
  return 1.5;
}

export const CAR_COLORS = [
  '#c0392b', '#2c3e50', '#ecf0f1', '#7f8c8d', '#1f6f8b', '#3a7ca5',
  '#27ae60', '#8e44ad', '#111111', '#d35400', '#5d4037', '#95a5a6',
] as const;

/** Cumulative traffic mix (CARS12): [type, upper edge of its slice of 0..1]. Sedans and crossovers lead, the oddities are rare. */
const BASE_MIX: ReadonlyArray<readonly [VehicleType, number]> = [
  ['sedan', 0.21], ['cab', 0.28], ['crossover', 0.38], ['suv', 0.46], ['hatch', 0.53], ['beater', 0.6], ['pickup', 0.66], ['minivan', 0.71],
  ['luxury', 0.75], ['towncar', 0.79], ['pony', 0.81], ['cargovan', 0.86], ['dollarvan', 0.89], ['boxtruck', 0.93], ['bus', 0.97], ['garbage', 0.982], ['ambulance', 0.99],
];
/** CARS14: share of all traffic per sports / electric type (released in CARS2 after the traffic suites passed with them: about 7.7 % together). */
export const CARS14_TRAFFIC_SHARE: Readonly<Record<string, number>> = {
  coupe911: 0.012, hothatch: 0.015, jdmcoupe: 0.012, muscle: 0.012, evsedan: 0.015, exotic: 0.006, wedgetruck: 0.005,
};
/** CARS2: share of all traffic per era street type (15 % together; the long ones, limo 7.8 m and step van 6.4 m, stay under 1 % and 1 %). */
export const CARS2_TRAFFIC_SHARE: Readonly<Record<string, number>> = {
  wagon: 0.025, bigsuv: 0.02, minitruck: 0.018, panelvan: 0.015, taxivan: 0.02, limo: 0.006, classic: 0.012, donk: 0.008, copsuv: 0.004, convertible: 0.01, stepvan: 0.01, icecream: 0.004,
};
/** Parked-car multiplier on a type's share (default 1): old cars and wagons are kerb cars, a limo or a police SUV is rarely left on a street. */
export const PARK_WEIGHT: Readonly<Record<string, number>> = { classic: 2.5, donk: 2.5, wagon: 1.6, minitruck: 1.4, taxivan: 0.4, limo: 0.5, copsuv: 0.4, exotic: 0.5, icecream: 1.5, convertible: 1.3,
  hearse: 0.3, livery: 0.6, schoolbus: 0.2, towtruck: 0.4, flatbed: 0.5, foodtruck: 0.8, sweeper: 0.1, bucket: 0.2 };
/** CARS4: share of all traffic per work and service type (about 3.7 % together; not part of the CARS14 + CARS2 25 % sum in cars2.test). */
export const CARS4_TRAFFIC_SHARE: Readonly<Record<string, number>> = {
  // GREEN3: CARS4 proposed hearse 0.003, livery 0.008, schoolbus 0.003, towtruck 0.005, flatbed 0.005, foodtruck 0.006, sweeper 0.003, bucket 0.004.
  // With any of them above zero the 5-minute grid sim (traffic-5min, seeds 7 + 21) went red in each of 3 trials: 4 hard AI impacts
  // (none involving a new type: hatch/bigsuv, luxury/luxury, convertible/bus), a car moving 9.5 m in 60 s, an icecream/other hit. The
  // baseline has a thin margin (2 impacts of 3 allowed), and a different mix shifts the random stream. Zero until the AI
  // collisions are fixed; the types are built, tested, and appear when this table is raised.
  hearse: 0, livery: 0, schoolbus: 0, towtruck: 0, flatbed: 0, foodtruck: 0, sweeper: 0, bucket: 0,
};
/**
 * Types kept out of the MOVING mix (they still park). The 7.8 m limo crawls a left turn at about 1 m/s with its tail
 * across the box, so cross traffic released on green drives into it (two hard impacts in two 5-minute seeds, both with
 * the limo; 2 limos spawned in all). Its turning circle is wider than the 14 m boxes of the street grid.
 */
const NOT_MOVING: ReadonlySet<string> = new Set(['limo', 'schoolbus']); // schoolbus (12 m): swings 4.6 m wide on the grid's 14 m left turn (long-vehicle-turns), so it only parks, until its turn is tuned
function cumulative(parked: boolean): ReadonlyArray<readonly [VehicleType, number]> {
  const extra: [string, number][] = [...Object.entries(CARS14_TRAFFIC_SHARE), ...Object.entries(CARS2_TRAFFIC_SHARE), ...Object.entries(CARS4_TRAFFIC_SHARE)];
  const baseShare = BASE_MIX.map(([t, e], k) => [t, e - (k ? BASE_MIX[k - 1][1] : 0)] as [VehicleType, number]);
  const baseTotal = BASE_MIX[BASE_MIX.length - 1][1];
  const scale = (1 - extra.reduce((a, [, w]) => a + w, 0)) / baseTotal;
  const list: [VehicleType, number][] = [...baseShare.map(([t, w]) => [t, w * scale] as [VehicleType, number]), ...extra.map(([t, w]) => [t as VehicleType, w] as [VehicleType, number])];
  const weighted = list.map(([t, w]) => [t, parked ? w * (PARK_WEIGHT[t] ?? 1) : NOT_MOVING.has(t) ? 0 : w] as [VehicleType, number]);
  const tot = weighted.reduce((a, [, w]) => a + w, 0);
  let edge = 0;
  return weighted.map(([t, w]) => [t, (edge += w / tot)] as const);
}
const TRAFFIC_MIX = cumulative(false);
const PARKED_MIX = cumulative(true);
const PED_COUNT = 40;
const MAX_TRAFFIC = 30;
/** TRAFFIC3, real map: cars no longer appear inside junctions (they were about one in five of those out, past the lane caps), so more lane nodes are tried,
 *  and the near-player cap is this share of the tier's, which keeps the street as full as it was (measured: 27 cars out on average, before and after) */
const REAL_SPAWN_TRIES = 24;
const REAL_NEAR_SHARE = 0.78;
const DEFAULT_PARK_OCCUPANCY_SHARE = 0.65;
/** most parked cars the world may hold at full density (bodies, meshes and colliders all cost); the grid map holds about 240, the real map would hold about 2,500 */
export const PARKED_CAP = 1000;
/** the parked-car share at which the cap applies in full: the real map's full-tier value (0.65 x its 0.4 thinning); lower tiers get a proportionally lower cap */
const PARKED_CAP_REF_OCCUPANCY = 0.26;
const NEAR_RADIUS = 160;
const SPAWN_MIN = 90;
const SPAWN_MAX = 150;
const DESPAWN = 190;
const SPAWN_TICK = 0.25;
/** spawn clearance: nobody within SPAWN_CLEAR m, no moving car within SPAWN_BEHIND m behind */
const SPAWN_CLEAR = 6;
/** a lane (one block, one direction) is fed only while the cars on it, bumper to bumper plus a queue gap, fill less than this share of its length */
const LANE_FILL_MAX = 0.6;
const QUEUE_GAP = 2.5;
const SPAWN_BEHIND = 32;
/** distance between parking slots along a face (m, centre to centre before jitter) */
const PARK_SPACING = 13.8;
/** Parked cars on a street face are never closer than this bumper to bumper (a stopped car must be able to pivot out). */
export const PARK_MIN_GAP = 6.9;
/** corners (and the hydrants next to them) stay clear: the first slot is this far from the intersection edge */
const PARK_END_MARGIN = 12;
/** no parked bumper closer than this to an intersection edge */
const CORNER_CLEAR = 8;
/** Where the player starts on foot; the parked car nearest to it is the "spawn car" and gets this much clear space. */
export const PLAYER_SPAWN: Vec2 = { x: 9, z: 20 };
export const SPAWN_CAR_CLEAR = 7;
const FLEE_RADIUS = 15;
const HORN_FLEE_RADIUS = 12;
/** speed limits: 30 mph on avenues, 25 mph on streets (m/s) */
export const AVENUE_LIMIT = 13;
export const STREET_LIMIT = 11;
const GROUP_CHANCE = 0.35;
const STOOP_OUT = 1.1;
const DOOR_OUT = 1.3;
/** a pedestrian is added / removed no closer to the player than this (m), so the crowd changes out of sight */
const PED_SWAP_CLEAR = 35;
/** metres between strangers when the crowd is first placed */
const STRANGERS_APART = 0.9;
/** real-street map: the opening crowd stands within this distance (m) of the start point (the grid map spreads it over the whole map) */
const OPENING_CROWD_RADIUS = 240;
const PED_TICK = 0.25;
/** m walked before the player's heading is taken again (the same at any frame rate) */
const FACING_STEP = 0.4;
/** most new pedestrians appear within this range of the player (m) */
const PED_NEAR = 110;
const PED_NEAR_SHARE = 0.75;
const CROSSWALK_MATCH = 0.6;

interface Active { agent: TrafficAgent; vehicle: IVehicle; }

/**
 * Static points filed in square cells. `near` returns, in ASCENDING index order, every point whose cell touches the square of half
 * side `r` round (x, z): a superset of the circle, in the same order as a scan of the whole list, so a caller that re-applies its
 * own distance test gets exactly what the full scan gave. The real map holds 36 k sidewalk and 84 k lane nodes; scanning them all
 * cost tens to hundreds of milliseconds in one step.
 */
class PointCells {
  private readonly cells = new Map<number, number[]>();
  private readonly out: number[] = [];
  constructor(points: ReadonlyArray<{ pos: Vec2 }>, private readonly size = 64) {
    for (let i = 0; i < points.length; i++) {
      const k = this.key(Math.floor(points[i].pos.x / size), Math.floor(points[i].pos.z / size));
      const l = this.cells.get(k);
      if (l) l.push(i); else this.cells.set(k, [i]);
    }
  }
  private key(ix: number, iz: number): number { return (ix + 4096) * 8192 + (iz + 4096); }
  /** The array is reused: read it before the next call. */
  near(x: number, z: number, r: number): readonly number[] {
    const out = this.out, s = this.size;
    out.length = 0;
    for (let ix = Math.floor((x - r) / s); ix <= Math.floor((x + r) / s); ix++) {
      for (let iz = Math.floor((z - r) / s); iz <= Math.floor((z + r) / s); iz++) {
        const l = this.cells.get(this.key(ix, iz));
        if (l) for (let j = 0; j < l.length; j++) out.push(l[j]);
      }
    }
    return out.sort((a, b) => a - b);
  }
}

/** How busy the streets are (quality tier: the phone tier runs ~10 cars / 14 peds). Defaults are the full-density numbers. */
export interface TrafficDensity {
  /** moving cars near the player */
  maxMoving: number;
  /** pedestrians */
  peds: number;
  /** share of kerb slots holding a parked car */
  parkOccupancy: number;
}
export const FULL_DENSITY: TrafficDensity = { maxMoving: MAX_TRAFFIC, peds: PED_COUNT, parkOccupancy: DEFAULT_PARK_OCCUPANCY_SHARE };

/**
 * Owns parked cars, moving traffic and pedestrians. It adds/removes their objects to the scene and bodies to the
 * world. The integrator must call `update` on every entity in `vehicles` and `peds` (this class only drives the
 * AI inputs of moving traffic) and route contacts to `onContact`.
 */
export class TrafficSystem {
  readonly vehicles: IVehicle[] = [];
  readonly peds: Pedestrian[] = [];
  /** The signal controller. This system is its only clock: it calls `lights.update(dt)` once per `update`. */
  readonly lights: SignalLights;

  private readonly active: Active[] = [];
  private readonly laneNodes: LaneNode[];
  private readonly laneCells: PointCells;
  /** sidewalk node ids, nodes and their cells: built once (the graph never changes; listing 36 k keys every pedestrian tick cost 10 ms and 300 kB) */
  private walkCache: { nodes: unknown; ids: string[]; list: GraphNode[]; cells: PointCells } | null = null;
  /** lane key (`ln:<segment>:<dir>`) -> length of that block's lane, from its first to its last node */
  private readonly laneLength = new Map<string, number>();
  private readonly speedCache = new Map<string, number>();
  private readonly offs: Array<() => void> = [];
  private readonly pedEnv: PedEnvironment;
  private spawnTimer = SPAWN_TICK;
  /** cars still to spawn from the budget granted at the last SPAWN_TICK (one per step) */
  private spawnOwed = 0;
  private warm = true;
  private density: TrafficDensity;
  /** parked-car occupancy the kerbs were filled with (can only be thinned at runtime, not refilled) */
  private parkedShare: number;
  private pedSeq = 0;
  /** hour-of-day scaling of the pedestrian budget (1 until `setHour` is called) and the ticker that eases toward it */
  private hourFactor = 1;
  /** share of `maxMoving` allowed to drive by hour (TRAFFIC2; exactly 1 until `setHour`) */
  private readonly vehicleHours = new VehicleHours('traffic-hours');
  private pedTimer = 0;
  private readonly pedSched = new PedSpawnScheduler();
  /** neighbourly behaviour of the pedestrians near the player (conversations, greetings, reactions, barks) */
  readonly social: PedSocial;
  /** NPCLIFE: affiliations, objectives, sayings, memory. Null unless `NPC_LIFE_ON` (src/game/npc/index.ts): then it loads lazily on the hosted build */
  npc: NpcLife | null = null;
  private npcHour = 12;
  private npcOff = false;
  /** the scheduler's own stream (seeded from a label, not forked from `rng`): ped relocation never shifts the cars' random sequence */
  private readonly pedRng = new Rng(Rng.hash('pedsched'));
  /** REFILL: who is with whom, on a stream of its own */
  private readonly companyRng = new Rng(Rng.hash('company'));
  private readonly playerAt: Vec2;

  constructor(
    private readonly grid: GridModel,
    private readonly world: IWorld2D,
    private readonly events: EventBus,
    private readonly rng: Rng,
    private readonly scene: THREE.Scene,
    private readonly materials: IMaterialLibrary,
    private readonly makeVehicle: MakeVehicle,
    private readonly makePed?: MakePed,
    lights?: SignalLights,
    lots?: readonly Lot[],
    density: Partial<TrafficDensity> = {},
    private readonly spawnPoint: Vec2 = PLAYER_SPAWN,
  ) {
    this.playerAt = { x: spawnPoint.x, z: spawnPoint.z };
    this.density = { ...FULL_DENSITY, ...density };
    this.parkedShare = this.density.parkOccupancy;
    this.lights = lights ?? new TrafficLights(grid);
    this.laneNodes = Object.values(grid.lanes.nodes);
    this.laneCells = new PointCells(this.laneNodes);
    const ends = new Map<string, { lo: number; hi: number; a: Vec2; b: Vec2 }>();
    for (const n of this.laneNodes) {
      const k = laneKey(n.id);
      const i = Number(n.id.slice(n.id.lastIndexOf(':') + 1));
      const e = ends.get(k);
      if (!e) ends.set(k, { lo: i, hi: i, a: n.pos, b: n.pos });
      else { if (i < e.lo) { e.lo = i; e.a = n.pos; } if (i > e.hi) { e.hi = i; e.b = n.pos; } }
    }
    for (const [k, e] of ends) this.laneLength.set(k, dist(e.a, e.b));
    this.pedEnv = {
      lights: this.lights,
      crossings: buildPedCrossings(grid),
      stoops: lots ? buildStoopSpots(lots) : undefined,
      doors: lots ? buildDoorSpots(lots) : undefined,
    };
    this.social = new PedSocial(events, { rng: new Rng(Rng.hash('pedsocial')), maxPairs: this.density.peds >= 24 ? 4 : this.density.peds >= 8 ? 2 : 1 });
    this.spawnParked();
    this.spawnPeds();
    if (lots) this.startNpc(lots);
    this.offs.push(
      events.on('pedKnockedDown', (e) => this.scare(e.pos, FLEE_RADIUS, e.id)),
      events.on('horn', (e) => this.scare(e.pos, HORN_FLEE_RADIUS, null)),
    );
  }

  /**
   * Quality-tier switch at runtime. Moving traffic follows `maxMoving` as cars spawn / despawn; pedestrians and parked cars
   * are removed down to the new numbers at once (cars the player drives are never touched). Raising the numbers adds
   * pedestrians but cannot refill parked kerbs (they were generated at start).
   */
  setDensity(d: Partial<TrafficDensity>): void {
    this.density = { ...this.density, ...d };
    this.social.setMaxPairs(this.density.peds >= 24 ? 4 : this.density.peds >= 8 ? 2 : 1);
    this.fitPeds(true);
    if (this.density.parkOccupancy < this.parkedShare) {
      const keep = this.density.parkOccupancy / Math.max(1e-6, this.parkedShare);
      for (let i = this.vehicles.length - 1; i >= 0; i--) {
        const v = this.vehicles[i];
        if (v.driver !== null || this.rng.chance(keep)) continue;
        this.removeVehicle(v);
      }
      this.parkedShare = this.density.parkOccupancy;
    }
  }

  /** Pedestrians out right now: the tier budget scaled by the hour of day. */
  /** Same, as a real number (the scheduler rounds it with hysteresis). */
  get pedTargetF(): number { return Math.max(this.density.peds > 0 ? 1 : 0, this.density.peds * this.hourFactor); }
  get pedTarget(): number { return Math.max(this.density.peds > 0 ? 1 : 0, Math.round(this.density.peds * this.hourFactor)); }

  /**
   * Moving cars allowed near the player right now (TRAFFIC2). `maxMoving` until `setHour` is called; after that the
   * hour's share of it (at least 2 when `maxMoving` is above 0). Over the cap, no car spawns; cars on the road are not
   * removed here (the despawn-out-of-sight rules thin them).
   */
  get movingCap(): number {
    const m = this.density.maxMoving;
    if (!this.vehicleHours.known || m <= 0) return m;
    return Math.max(2, Math.round(m * this.vehicleHours.factor));
  }

  /**
   * Time of day (hours, 0-24). The street fills and empties with the BIBLE section 7 curve inside the tier budget, and stoop
   * sitting / door loitering follow it. The crowd eases toward the target one pedestrian per tick out of the player's sight;
   * `snap` jumps straight there (scripted captures, tests).
   */
  setHour(hour: number, snap = false): void {
    this.vehicleHours.set(hour);
    this.hourFactor = pedHourFactor(hour);
    this.social.setHour(hour);
    this.npcHour = hour; this.npc?.setHour(hour);
    setPedDayContext(hour); // GTA3 people: church clothes are likelier in the late morning
    (this.pedEnv as { idleBoost?: number }).idleBoost = idleBoostForHour(hour);
    if (snap) this.fitPeds(true);
  }

  /**
   * A sidewalk node for a new pedestrian: most of the crowd is placed within PED_NEAR of the player (so the pavement near
   * the player is lived-in rather than the whole map evenly), never closer than `minD`.
   */
  private pickPedNode(ids: string[], minD: number, biased = true): GraphNode {
    const nodes = this.grid.sidewalks.nodes;
    const wantNear = biased && this.rng.chance(PED_NEAR_SHARE);
    let node = nodes[this.rng.pick(ids)];
    for (let k = 0; k < 24; k++) {
      const d = dist(node.pos, this.playerAt);
      if (d >= minD && (!wantNear || d <= PED_NEAR)) break;
      node = nodes[this.rng.pick(ids)];
    }
    return node;
  }

  private walk(): { nodes: unknown; ids: string[]; list: GraphNode[]; cells: PointCells } {
    const nodes = this.grid.sidewalks.nodes;
    if (this.walkCache?.nodes !== nodes) {
      const ids = Object.keys(nodes);
      const list = ids.map((id) => nodes[id]);
      this.walkCache = { nodes, ids, list, cells: new PointCells(list) };
    }
    return this.walkCache;
  }

  /** Unit vector the player is moving along; null until they have moved (or just after a jump). Measured every FACING_STEP m. */
  private facing: Vec2 | null = null;
  private walkedFrom: Vec2 | null = null;
  /** Unit vector the camera looks along, as the host gave it this step (it can look back or round); null without one. */
  private view: Vec2 | null = null;

  /** COMPANY2: out of the camera's sight AND behind the way the player is going; never without the camera's direction. */
  private hiddenAt(p: Vec2): boolean { return !!this.view && !inViewCone(this.playerAt, this.view, p) && !inViewCone(this.playerAt, this.facing, p); }
  /** Where a person may appear: the far ring, or nearer only where nothing shows them (`hiddenAt`, or behind a building). */
  private mayAppear(p: Vec2): boolean { return spawnAllowed(this.playerAt, this.hiddenAt(p) ? this.facing : null, p, () => this.lineBlocked(p)); }

  /** A pedestrian must not appear on a crosswalk or beside a moving / stopped car (it would stop traffic or be hit). */
  private pedSpawnUnsafe(node: GraphNode, vehicles: readonly IVehicle[] = this.vehicles): boolean {
    if (this.crosswalkNodeIds().has(node.id)) return true;
    for (let i = 0; i < vehicles.length; i++) if (dist(vehicles[i].body.pos, node.pos) < 14) return true;
    return false;
  }

  /** Does a static body (a building) sit between the player and `to`? */
  private lineBlocked(to: Vec2): boolean {
    const dx = to.x - this.playerAt.x, dz = to.z - this.playerAt.z, d = hyp(dx, dz);
    if (d < 1) return false;
    const hit = this.world.raycast(this.playerAt, { x: dx / d, z: dz / d }, d - 1);
    return !!hit && hit.body.kind === 'static';
  }

  /** A sidewalk node in the spawn ring around the player (out of the near view, within walking-in reach); falls back to any node far enough. */
  private pickRingNode(ids: string[]): GraphNode {
    const nodes = this.grid.sidewalks.nodes;
    let node = nodes[this.pedRng.pick(ids)];
    for (let k = 0; k < 64; k++) {
      if (this.mayAppear(node.pos) && !this.pedSpawnUnsafe(node)) return node;
      node = nodes[this.pedRng.pick(ids)];
    }
    // On a big map a random node almost never lands in the ring (the real-street map is 15 km2: about one pick in 500), so the
    // crowd used to stay spread over the whole map and the pavement by the player was empty. Search the ring itself before giving up.
    // Real-street map only (its lane graph carries signalLookAheadM): the grid map keeps its old picks, which its seeded traffic runs depend on.
    const ring: GraphNode[] = [];
    if (this.grid.lanes.signalLookAheadM !== undefined) {
      const { list, cells } = this.walk();
      // only the cars that could be within 14 m of a ring node: the map holds about a thousand
      const cars = this.vehicles.filter((v) => dist(v.body.pos, this.playerAt) < SPAWN_RING_MAX + 15);
      for (const i of cells.near(this.playerAt.x, this.playerAt.z, SPAWN_RING_MAX + 1)) {
        const n = list[i];
        if (this.mayAppear(n.pos) && !this.pedSpawnUnsafe(n, cars)) ring.push(n);
      }
    }
    if (ring.length > 0) return ring[Math.min(ring.length - 1, Math.floor(this.pedRng.next() * ring.length))];
    return this.pickPedNode(ids, PED_SWAP_CLEAR, false);
  }

  /**
   * The farthest company (a person alone, or a group with everyone in it) that may be moved or taken off the street, and how near its
   * NEAREST member is to the player; null if none. REFILL: groups count as one. Skipping them (as before) left a group behind for
   * good wherever the player went, and once only groups were left the street by the player never filled again.
   */
  private farthestCompany(walkingOnly = false): { members: Pedestrian[]; d: number } | null {
    let best: Pedestrian | null = null, bd = -1;
    for (const p of this.peds) {
      if (p.groupLeader || (walkingOnly && p.state !== 'walking') || !this.movable(p)) continue;
      let d = dist(p.body.pos, this.playerAt), ok = true;
      for (const q of this.peds) if (q.groupLeader === p) { ok &&= this.movable(q); d = Math.min(d, dist(q.body.pos, this.playerAt)); }
      if (ok && d > bd) { bd = d; best = p; }
    }
    return best ? { members: [best, ...this.peds.filter((q) => q.groupLeader === best)], d: bd } : null;
  }
  /** Not on the ground, not the cameo and not somebody another system placed: the crowd's own, which it may move. */
  private movable(p: Pedestrian): boolean { return p.state !== 'down' && !p.dodge && !p.regular; }

  /** One person of a company off the street: a follower before the leader, so nobody is left walking after someone who has gone. */
  private removeOneOf(members: readonly Pedestrian[]): void { this.removePedAt(this.peds.indexOf(members[members.length - 1])); }

  /** REFILL: the same number of people, together as before, at one spot round the player. */
  private addCompany(node: GraphNode, size: number, cross: Set<string>, rng: Rng): void {
    const from = this.peds.length;
    for (let k = 0; k < size; k++) this.addPed(node, cross, rng);
    this.together(this.peds.slice(from), node.pos);
  }

  /** Stand `members` side by side at `at` and set the others walking with the first. */
  private together(members: readonly Pedestrian[], at: Vec2): void {
    const [leader, ...rest] = members;
    for (let k = 0; k < rest.length; k++) {
      const f = rest[k], slot = members.length === 2 ? 1 : k === 0 ? -1 : 1;
      f.body.pos.x = at.x + slot * 0.85;
      f.body.pos.z = at.z + 0.35;
      f.follow(leader, slot);
    }
  }

  private removePedAt(i: number): void {
    const [p] = this.peds.splice(i, 1);
    this.npc?.forget(p); // first: it puts an indoor person's body back, which the next line then takes out (REVIEW4)
    this.world.removeBody(p.body.id);
    p.dispose();
  }

  // ------------------------------------------------------------------ company (REFILL)

  /** Would `size` more people walking together still leave about the hour's share of the crowd in company? */
  private wantCompany(size: number): boolean {
    let n = 0, grouped = 0;
    for (const p of this.peds) {
      if (p.regular || p.dodge) continue;
      n++;
      if (p.groupLeader || p.followerCount > 0) grouped++;
    }
    return grouped + size <= companyShare(this.npcHour) * (n + size) + 1;
  }

  /** How many to deal next, with room for `room` more: one, or a company of two or three. */
  private companySize(room: number): number {
    if (!PEDS_TOGETHER || room < 2) return 1;
    const three = this.companyRng.chance(0.25) && room >= 3;
    if (three && this.wantCompany(3)) return 3;
    return this.wantCompany(2) ? 2 : 1;
  }

  /**
   * Deal somebody at `node` and, for `size` above one, people who would be out with them (none for a child: fewer may arrive).
   * `spare` asks for one place more, for a neighbour dealt alone.
   */
  private deal(node: GraphNode, size: number, cross: Set<string>, rng: Rng = this.rng, spare: () => boolean = () => false): void {
    const from = this.peds.length;
    this.addPed(node, cross, rng);
    const lead = this.peds[from]?.person;
    if (!PEDS_TOGETHER || !lead) return;
    // a neighbour is mostly given company, and so is a child
    if (size < 2 && (lead.age === 'kid' || (isNeighbour(lead.id) && this.companyRng.chance(HOUSEHOLD_TOGETHER))) && spare()) size = 2;
    if (size < 2) return;
    for (const want of companionsFor(lead.id, size, this.npcHour, this.companyRng)) {
      setPedWant(want);
      // nobody walks out beside their own twin: the same borrowed body twice is drawn again (a few times; then it stands)
      for (let go = 0; go < 4; go++) {
        this.addPed(node, cross, rng);
        const body = this.peds[this.peds.length - 1].object3D.userData.rocket;
        if (go === 3 || !body || !this.peds.slice(from, -1).some((p) => p.object3D.userData.rocket === body)) break;
        this.removePedAt(this.peds.length - 1);
      }
      setPedWant(null);
    }
    const members = this.peds.slice(from).sort((a, b) => Number(a.person?.age === 'kid') - Number(b.person?.age === 'kid')); // the grown-up leads
    this.together(members, node.pos);
    members[0].body.pos.x = node.pos.x; members[0].body.pos.z = node.pos.z;
    if (isNeighbour(lead.id)) householdOut();
  }

  /** REFILL: move a far company (or two far loners, now out together) to the pavement round the player. */
  private bringOver(members: readonly Pedestrian[], ids: string[]): void {
    let size = members.length;
    for (let k = size - 1; k >= 0; k--) this.removePedAt(this.peds.indexOf(members[k]));
    const cross = this.crosswalkNodeIds();
    if (!PEDS_TOGETHER) { this.addCompany(this.pickRingNode(ids), size, cross, this.pedRng); return; }
    if (size === 1 && this.wantCompany(2)) {
      const other = this.farthestCompany(true);
      if (other && other.members.length === 1 && other.d > RECYCLE_DIST_DEFICIT) { this.removeOneOf(other.members); size = 2; }
    }
    let to = this.peds.length + size;
    // a place for somebody's company, taken from a second far loner
    const spare = (): boolean => {
      const other = this.farthestCompany(true);
      if (!other || other.members.length !== 1 || other.d <= RECYCLE_DIST_DEFICIT) return false;
      this.removeOneOf(other.members); to++;
      return true;
    };
    if (size > 1 && this.wantCompany(size)) this.deal(this.pickRingNode(ids), size, cross, this.pedRng);
    else if (size === 1) this.deal(this.pickRingNode(ids), 1, cross, this.pedRng, spare);
    while (this.peds.length < to) this.addPed(this.pickRingNode(ids), cross, this.pedRng);
  }

  /**
   * One scheduler tick (PedestrianSpawn.ts): adds one pedestrian in the spawn ring, removes one of the farthest company (out of sight
   * only), or relocates a company that wandered beyond RECYCLE_DIST into the ring, so the crowd near the player holds steady.
   */
  private stepPeds(dt: number): void {
    const ids = this.walk().ids;
    if (ids.length === 0) return;
    const far = this.farthestCompany(), farWalker = this.farthestCompany(true); // sitters and door loiterers are never relocated
    let near = 0;
    for (const p of this.peds) if (dist(p.body.pos, this.playerAt) <= LOCAL_RADIUS) near++;
    const target = this.pedTargetF, deficit = target >= 4 && near < Math.round(target * NEAR_SHARE);
    const act = this.pedSched.tick({ dt, count: this.peds.length, target, deficit, hasFar: !!farWalker && farWalker.d > (deficit ? RECYCLE_DIST_DEFICIT : RECYCLE_DIST), rand: this.pedRng.next() });
    if (act === 'add') this.deal(this.pickRingNode(ids), this.companySize(Math.round(target) - this.peds.length), this.crosswalkNodeIds(), this.pedRng, () => this.peds.length < Math.round(target));
    else if (act === 'remove') { if (far && far.d >= REMOVE_CLEAR) this.removeOneOf(far.members); }
    else if (act === 'recycle' && farWalker) this.bringOver(farWalker.members, ids);
  }

  /** Adds / removes pedestrians toward `pedTarget`: all at once, or one per call (far from the player first). */
  private fitPeds(all: boolean): void {
    const target = this.pedTarget;
    const cross = this.peds.length < target ? this.crosswalkNodeIds() : null;
    const ids = this.walk().ids;
    for (let guard = 0; this.peds.length !== target && guard < 512; guard++) {
      if (this.peds.length > target) {
        const far = this.farthestCompany();
        if (!far) this.removePedAt(this.peds.length - 1);
        else if (!all && far.d < PED_SWAP_CLEAR) break;
        else this.removeOneOf(far.members);
      } else {
        if (ids.length === 0 || !cross) break;
        this.deal(this.pickPedNode(ids, all ? 12 : PED_SWAP_CLEAR), this.companySize(target - this.peds.length), cross, this.rng, () => this.peds.length < target);
      }
      if (!all) break;
    }
  }

  /** Number of vehicles currently driven by a traffic AI. */
  get agentCount(): number { return this.active.length; }

  /** `view`: the camera's forward on the ground plane (any length). Without it nobody appears nearer than the far ring except behind a building. */
  update(dt: number, playerPos: Vec2, view?: Vec2): void {
    this.lights.update(dt);
    { const from = (this.walkedFrom ??= { x: this.playerAt.x, z: this.playerAt.z }), mx = playerPos.x - from.x, mz = playerPos.z - from.z, m = hyp(mx, mz);
      if (m >= FACING_STEP) { this.facing = m < 20 ? { x: mx / m, z: mz / m } : null; from.x = playerPos.x; from.z = playerPos.z; } }
    // a copy: the game hands in the player's own live position, and a kept reference never differed from it
    this.playerAt.x = playerPos.x; this.playerAt.z = playerPos.z;
    const vl = view ? hyp(view.x, view.z) : 0;
    this.view = view && vl > 1e-3 ? { x: view.x / vl, z: view.z / vl } : null;
    this.parkedBuilder?.update(this.vehicles, playerPos.x, playerPos.z); // PARKED: one slice of one parked car's model a step
    if (this.movingShells.length) this.buildMovingShell();
    this.social.update(dt, this.peds, playerPos);
    this.npc?.update(dt, this.peds, playerPos);
    this.pedTimer += dt;
    if (this.pedTimer >= PED_TICK) { const e = this.pedTimer; this.pedTimer = 0; this.stepPeds(e); }
    // drive
    for (let i = this.active.length - 1; i >= 0; i--) {
      const a = this.active[i];
      if (a.vehicle.driver !== 'traffic') { a.agent.release(); this.swapRemove(this.active, i); continue; } // stolen
      const p = a.vehicle.body.pos;
      if (!Number.isFinite(p.x) || !Number.isFinite(p.z) || dist(p, playerPos) > DESPAWN) {
        a.agent.release();
        this.swapRemove(this.active, i);
        this.removeVehicle(a.vehicle);
        continue;
      }
      // a lane that ends (a stub or dead end of the real map) has no successor: the car is recycled out of sight; never true on the grid
      const tg = a.agent.target;
      if (tg && this.grid.lanes.adjacency[tg.id]?.length === 0 && dist(tg.pos, p) < 6) { a.agent.release(); this.swapRemove(this.active, i); this.removeVehicle(a.vehicle); continue; }
      a.agent.update(dt);
    }
    this.vehicleHours.advance(dt);
    // spawn: the budget is owed at each tick and paid out one car per step, so building meshes and agents never piles
    // 20 cars into a single step (the first tick after loading used to)
    this.spawnTimer += dt;
    if (this.spawnTimer >= SPAWN_TICK) {
      this.spawnTimer = 0;
      this.spawnOwed = Math.min(this.spawnOwed + (this.warm ? 20 : 3), 24);
      this.warm = false;
    }
    if (this.spawnOwed > 0) {
      let near = 0;
      for (let i = 0; i < this.active.length; i++) {
        if (dist(this.active[i].vehicle.body.pos, playerPos) < NEAR_RADIUS) near++;
      }
      if (near < this.movingCap * (this.grid.lanes.signalLookAheadM === undefined ? 1 : REAL_NEAR_SHARE) && this.spawnTraffic(playerPos)) this.spawnOwed--;
      else this.spawnOwed = 0;
    }
  }

  /**
   * NPCLIFE / NPCMIND: load the system for these lots (the map's own: on the real map the host calls this, since the constructor gets no lots there).
   * Nothing happens while the switch is off or in the single file. Resolves when the system runs.
   */
  private npcLoad: Promise<NpcLife | null> | null = null;
  startNpc(lots: readonly Lot[], givers?: Array<{ name: string; x: number; z: number }>): Promise<NpcLife | null> {
    if (NPC_LIFE_BUILT) {
      if (this.npcLoad) return this.npcLoad;
      if (!npcLifeWanted() || this.npc || this.npcOff) return Promise.resolve(this.npc);
      const real = this.grid.lanes.signalLookAheadM !== undefined;
      return this.npcLoad = import('@/game/npc/loader').then((m) => m.loadNpcLife({ events: this.events, sidewalks: this.grid.sidewalks, lots, real, givers, ...this.npcHost() })).then((n) => {
        if (this.npcOff || this.npc) { n.dispose(); return this.npc; }
        this.attachNpc(n); return n;
      });
    }
    return Promise.resolve(null);
  }
  /** What the people system needs from this one: where its props are drawn, how to take a body off the street, the crosswalk ends, and whether to stay small. */
  npcHost(): { scene: THREE.Scene; solid: (p: Pedestrian, on: boolean) => void; crosswalkIds: ReadonlySet<string>; crossings?: ReadonlyMap<string, unknown>; lite: boolean; cameo: CameoHost; streetAt: (p: Vec2) => string; lights?: SignalLights } {
    return { scene: this.scene, solid: (p, on) => { if (on) this.world.addBody(p.body); else this.world.removeBody(p.body.id); }, crosswalkIds: this.crosswalkNodeIds(), crossings: this.pedEnv.crossings, lite: this.density.peds < 16, cameo: this.cameoHost(), streetAt: (p) => this.grid.nearestStreet(p).signName, lights: this.pedEnv.lights }; // streetAt, lights: SIDEJOBS
  }
  /** MCBIBBIMS: a person put on the street by name, outside the crowd's spawn and recycle rules (never drawn from its random stream). */
  private cameoHost(): CameoHost {
    return {
      add: (at, variant) => {
        const id = `cameo${this.pedSeq++}`, node = this.grid.nearestSidewalkNode(at);
        const p = new Pedestrian(id, node, this.grid.sidewalks, this.world, this.materials, this.events, new Rng(Rng.hash(id)), undefined, undefined, variant);
        p.body.pos.x = at.x; p.body.pos.z = at.z;
        this.peds.push(p); this.scene.add(p.object3D); this.world.addBody(p.body);
        return p;
      },
      remove: (p) => { const i = this.peds.indexOf(p); if (i >= 0) this.removePedAt(i); },
      peds: () => this.peds,
      cars: () => this.vehicles,
      limit: () => this.pedTarget,
      solid: (body, on) => { if (on) this.world.addBody(body); else this.world.removeBody(body.id); },
      addCar: (id, spec, at, heading) => { const v = new Vehicle(id, spec, at, heading, this.materials, this.events); this.register(v); return v; }, // ITALOCAR
      removeCar: (v) => this.removeVehicle(v),
      solidAt: (p, r) => !!(this.world as IWorld2D & { overlapsSolid?: (p: Vec2, r: number) => boolean }).overlapsSolid?.(p, r),
    };
  }
  /** NPCLIFE: hand over a ready system (tests, and any host that builds it itself) */
  attachNpc(n: NpcLife): void { n.setHour(this.npcHour); this.npc = n; }

  dispose(): void {
    this.npcOff = true; this.npc?.dispose(); this.npc = null;
    this.social.dispose();
    for (const off of this.offs) off();
    this.offs.length = 0;
  }

  // ------------------------------------------------------------------ parked cars

  /**
   * Parked cars on both kerbs of every two-way segment. Along a face the cars are at least PARK_MIN_GAP apart bumper to
   * bumper (alternate-side-parking spacing, so a car that is boxed in can always back and turn out), and the first slot is
   * PARK_END_MARGIN from the intersection edge (corners and hydrants stay clear). The car nearest the player's spawn
   * point (the one a new player walks up to) is kept and every other parked car within SPAWN_CAR_CLEAR of it is dropped.
   */
  private spawnParked(): void {
    interface Slot { type: VehicleType; pos: Vec2; h: number; color: string; }
    const slots: Slot[] = [];
    for (const seg of this.grid.segments) {
      const street = this.grid.streetById(seg.streetId);
      if (street.oneWay !== 0) continue;
      const dx = seg.b.x - seg.a.x;
      const dz = seg.b.z - seg.a.z;
      const length = hyp(dx, dz);
      if (length < PARK_END_MARGIN * 2 + 1) continue;
      const dir = { x: dx / length, z: dz / length };
      const right = perpRight(dir);
      const heading = headingFromVec(dir);
      for (const side of [1, -1]) {
        // side 1: right-hand curb of the a->b direction; side -1: right-hand curb of b->a
        const h = side === 1 ? heading : heading + Math.PI;
        let prevEnd = -Infinity; // far bumper of the previous car along the face
        for (let s = PARK_END_MARGIN; s <= length - PARK_END_MARGIN; s += PARK_SPACING) {
          if (!this.rng.chance(this.density.parkOccupancy)) continue;
          const along = s + this.rng.range(-0.6, 0.6);
          const type = this.pickType();
          const half = VEHICLE_SPECS[type].length / 2;
          const curbOffset = parkedCentreFor(seg.width, VEHICLE_SPECS[type].width);
          if (along - half < CORNER_CLEAR || along + half > length - CORNER_CLEAR || along - prevEnd - half < PARK_MIN_GAP) continue;
          prevEnd = along + half;
          slots.push({
            type,
            pos: {
              x: seg.a.x + dir.x * along + right.x * curbOffset * side,
              z: seg.a.z + dir.z * along + right.z * curbOffset * side,
            },
            h,
            color: this.paintFor(type),
          });
        }
      }
    }
    let spawnCar: Slot | null = null;
    for (const sl of slots) if (!spawnCar || dist(sl.pos, this.spawnPoint) < dist(spawnCar.pos, this.spawnPoint)) spawnCar = sl;
    // a map several times the size of the grid would hold thousands of parked bodies: thin them evenly to an absolute cap
    const cap = Math.round(PARKED_CAP * Math.min(1, this.density.parkOccupancy / PARKED_CAP_REF_OCCUPANCY));
    const keepShare = slots.length > cap ? cap / slots.length : 1;
    const thin = new Rng(Rng.hash('parked-thin')); // its own stream: the traffic rng sequence does not depend on how many slots the map offers
    const lazy = parkedBuildOn(), ring = parkedNearDist() + PARKED_LEAD, seenTypes = new Set<VehicleType>();
    for (const sl of slots) {
      if (spawnCar && sl !== spawnCar && dist(sl.pos, spawnCar.pos) < SPAWN_CAR_CLEAR) continue;
      if (sl !== spawnCar && keepShare < 1 && !thin.chance(keepShare)) continue;
      // PARKED: a parked car outside the build ring of the start point is made without its model (the builder in `update` makes it
      // when the player comes near). The first car of each type is made whole, so the boot compile sees every type's materials.
      const defer = lazy && dist(sl.pos, this.spawnPoint) > ring && seenTypes.has(sl.type);
      seenTypes.add(sl.type);
      Vehicle.deferModel = defer;
      let v: IVehicle;
      const skins = defer ? skinTextureCount(this.materials) : 0;
      try { v = this.makeVehicle(sl.type, sl.pos, sl.h, sl.color); } finally { Vehicle.deferModel = false; }
      // the first car that brings a new skin texture is made whole too: the texture is then in the scene for the boot compile and upload
      if (defer && skinTextureCount(this.materials) > skins) (v as { buildModelNow?: () => void }).buildModelNow?.();
      v.driver = null;
      this.register(v);
    }
  }

  /** SPIKES: moving cars spawned as shells whose model is still being built, oldest first */
  private readonly movingShells: Array<IVehicle & MovingShell> = [];
  /** SPIKES: one slice a step of the oldest one (the builder above builds it whole at once if the camera comes close first); more than six waiting: the oldest is finished now. */
  private buildMovingShell(): void {
    const q = this.movingShells, v = q[0];
    if (v.modelBuilt || this.vehicles.indexOf(v) < 0) { q.shift(); return; }
    if (q.length > 6) { v.buildModelNow(); q.shift(); return; }
    if (v.buildModelStep()) q.shift();
  }
  /** PARKED: builds the models of parked cars as the player comes near and lets them go behind (null when switched off). */
  readonly parkedBuilder: ParkedBuilder | null = parkedBuildOn() ? new ParkedBuilder() : null;

  // ------------------------------------------------------------------ pedestrians

  private spawnPeds(): void {
    const cross = this.crosswalkNodeIds();
    const ids = this.walk().ids;
    if (ids.length === 0) return;
    // The opening crowd is spread evenly; hour changes bias new arrivals toward the player. On the real-street map (its lane graph
    // carries signalLookAheadM) "evenly" would be 40 people over 15 km2, so the opening crowd is spread over the streets within
    // OPENING_CROWD_RADIUS of the start point instead, and the scheduler keeps it round the player from there.
    let openIds = ids;
    if (this.grid.lanes.signalLookAheadM !== undefined) {
      const nodes = this.grid.sidewalks.nodes;
      const local = ids.filter((id) => dist(nodes[id].pos, this.playerAt) <= OPENING_CROWD_RADIUS);
      if (local.length >= Math.max(8, this.pedTarget)) openIds = local;
    }
    while (this.peds.length < this.pedTarget) { const n = this.pickPedNode(openIds, 0, false); this.deal(TrafficSystem.spreadOpening ? this.roomy(n, openIds) : n, this.companySize(this.pedTarget - this.peds.length), cross, this.rng, () => this.peds.length < this.pedTarget); }
    this.formGroups();
  }

  /** set by src/main.ts when the realistic people are on, before the system is made: nobody starts inside somebody else */
  static spreadOpening = false;

  /** `node`, or if somebody already stands there the next one along the list with room: strangers do not start inside each other. Draws no random number. */
  private roomy(node: GraphNode, ids: string[]): GraphNode {
    const nodes = this.grid.sidewalks.nodes, taken = (n: GraphNode): boolean => this.peds.some((p) => dist(p.body.pos, n.pos) < STRANGERS_APART);
    if (!taken(node)) return node;
    for (let k = 1, at = ids.indexOf(node.id); k <= ids.length; k++) { const n = nodes[ids[(at + k * 7) % ids.length]]; if (!taken(n)) return n; }
    return node;
  }

  private addPed(node: GraphNode, cross: Set<string>, rng: Rng = this.rng): void {
    const id = `ped${this.pedSeq++}`;
    if (this.grid.lanes.signalLookAheadM !== undefined) setPedPlace(node.pos);      // HASIDIC2: who lives where (the real-street map)
    const ped = this.makePed
      ? this.makePed(id, node)
      : new Pedestrian(id, node, this.grid.sidewalks, this.world, this.materials, this.events, rng.fork(id), cross);
    setPedPlace(null);
    ped.setEnvironment(this.pedEnv);
    this.peds.push(ped);
    this.scene.add(ped.object3D);
    this.world.addBody(ped.body);
  }

  /** Some pedestrians walk in pairs / threes: followers start beside their leader and keep to its side. */
  private formGroups(): void {
    let i = 0;
    // REFILL: with company dealt as people arrive, this only draws what it always drew (the traffic's seeded runs depend on the stream)
    while (i < this.peds.length - 1) {
      if (!this.rng.chance(GROUP_CHANCE)) { i++; continue; }
      const size = Math.min(this.peds.length - i, this.rng.chance(0.6) ? 2 : 3);
      if (!PEDS_TOGETHER) this.together(this.peds.slice(i, i + size), this.peds[i].body.pos);
      i += size;
    }
  }

  private crosswalkIdCache: Set<string> | null = null;
  private crosswalkNodeIds(): Set<string> {
    if (this.crosswalkIdCache) return this.crosswalkIdCache;
    const set = new Set<string>();
    const { ids, list, cells } = this.walk();
    for (const cw of this.grid.crosswalks) {
      for (const end of [cw.a, cw.b]) for (const i of cells.near(end.x, end.z, 1.5)) if (dist(list[i].pos, end) < 1.5) set.add(ids[i]);
    }
    this.crosswalkIdCache = set;
    return set;
  }

  private scare(from: Vec2, radius: number, exceptId: string | null): void {
    for (let i = 0; i < this.peds.length; i++) {
      const p = this.peds[i];
      if (p.id === exceptId) continue;
      if (dist(p.body.pos, from) < radius) p.flee(from, 4);
    }
  }

  // ------------------------------------------------------------------ moving traffic

  private spawnTraffic(player: Vec2): boolean {
    const list = this.laneNodes;
    if (list.length === 0) return false;
    // the ring is a small share of the lane nodes on the big map, so random picks alone miss it (and a miss zeroed the
    // owed budget: the street stayed empty). Scan from a random start for nodes inside the ring instead.
    const start = Math.floor(this.rng.next() * list.length) % list.length;
    let tried = 0;
    // the same order a scan of the whole list from `start` would meet them in, over the ring's cells only
    const near = this.laneCells.near(player.x, player.z, SPAWN_MAX + 1);
    let from = 0;
    while (from < near.length && near[from] < start) from++;
    for (let k = 0; k < near.length; k++) {
      const n = list[near[(from + k) % near.length]];
      if (n.stopLine || n.id.startsWith('cx:')) continue; // never inside a junction: it would cross on whatever light the others have
      const d = dist(n.pos, player);
      if (d < SPAWN_MIN || d > SPAWN_MAX) continue;
      if (++tried > (this.grid.lanes.signalLookAheadM === undefined ? 14 : REAL_SPAWN_TRIES)) break;
      if (!this.spawnClear(n)) continue;
      const type = this.pickType(true);
      if (!this.laneHasRoom(n, VEHICLE_SPECS[type].length)) continue;
      // SPIKES: the car appears 90 to 150 m away, where every car is drawn as its far model: it is made as a shell (body, driver and all its numbers at once, so the
      // street is the same) and its model is built in three slices over the next steps (`buildMovingShell`). Built whole here it was 64 to 87 ms in one frame.
      const paint = this.paintFor(type), shell = this.parkedBuilder !== null && movingShellOn() && SPAWN_MIN > parkedNearDist() + PARKED_URGENT;
      Vehicle.deferModel = shell; Vehicle.deferBare = shell;
      let v: IVehicle;
      try { v = this.makeVehicle(type, { x: n.pos.x, z: n.pos.z }, n.heading, paint); } finally { Vehicle.deferModel = false; Vehicle.deferBare = false; }
      const sv = v as Partial<MovingShell>;
      if (shell && sv.modelBuilt === false && typeof sv.driveAsShell === 'function' && typeof sv.buildModelStep === 'function') { sv.driveAsShell(); this.movingShells.push(v as IVehicle & MovingShell); }
      else v.driver = 'traffic';
      this.register(v);
      const agent = new TrafficAgent(v, this.grid.lanes, this.world, this.rng.fork(v.id), {
        startNodeId: n.id,
        speedForStreet: (sid) => this.cruiseFor(sid),
        lights: this.lights,
      });
      this.active.push({ agent, vehicle: v });
      return true;
    }
    return false;
  }

  /**
   * Block storage: a lane holds about its length over (car length + queue gap) cars. Feeding one past LANE_FILL_MAX of that
   * only builds a queue that backs through the box behind it, so the spawner skips full lanes. Works from the lane's real
   * length and the real car lengths, so short and odd blocks get a small (possibly zero) share.
   */
  private laneHasRoom(n: LaneNode, newLength: number): boolean {
    const key = laneKey(n.id);
    const cap = (this.laneLength.get(key) ?? 0) * LANE_FILL_MAX;
    let used = newLength + QUEUE_GAP;
    for (let i = 0; i < this.active.length; i++) {
      const a = this.active[i];
      const t = a.agent.targetNodeId;
      if (t === null || laneKey(t) !== key) continue;
      used += a.vehicle.spec.length + QUEUE_GAP;
    }
    return used <= cap;
  }

  /**
   * A new car appears standing still: nobody may be within a few metres, and nobody may be driving up behind it
   * (a fast car cannot stop for a car that materialises 7 m ahead of it).
   */
  private spawnClear(n: LaneNode): boolean {
    const list = this.world.queryCircle(n.pos, SPAWN_BEHIND);
    const fx = Math.sin(n.heading);
    const fz = -Math.cos(n.heading);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const rx = b.pos.x - n.pos.x;
      const rz = b.pos.z - n.pos.z;
      const d = hyp(rx, rz);
      if (d < SPAWN_CLEAR) return false;
      if (b.kind !== 'vehicle' && b.kind !== 'cop' && b.kind !== 'player') continue;
      if (rx * fx + rz * fz < 0 && hyp(b.vel.x, b.vel.z) > 1.5) return false;
    }
    return true;
  }

  private cruiseFor(streetId: string): number {
    let s = this.speedCache.get(streetId);
    if (s === undefined) {
      s = this.grid.streetById(streetId).class === 'avenue' ? AVENUE_LIMIT : STREET_LIMIT;
      this.speedCache.set(streetId, s);
    }
    return s;
  }

  /** Traffic mix (a cab is its own type, always taxi yellow); the bus only drives, it is never parked at a kerb. */
  private pickType(moving = false): VehicleType {
    const r = this.rng.next();
    for (const [t, edge] of moving ? TRAFFIC_MIX : PARKED_MIX) {
      if (r >= edge) continue;
      // buses, refuse trucks and ambulances only drive, they are never parked at a kerb
      return !moving && (t === 'bus' || t === 'garbage' || t === 'ambulance' || t === 'schoolbus' || t === 'sweeper') ? 'hatch' : t;
    }
    return 'sedan';
  }

  /** Paint of a new car: its type's era palette (taxis, buses and the fleet vehicles keep their fixed colour). */
  private paintFor(type: VehicleType): string {
    if (type === 'cab') return '#e0b01e';
    if (type === 'bus') return '#f0f0ec';
    if (type === 'garbage') return '#eef1ec';
    if (type === 'ambulance') return '#f4f4f4';
    return pickPaint(type, this.rng).color;
  }

  private register(v: IVehicle): void {
    this.vehicles.push(v);
    this.scene.add(v.object3D);
    this.world.addBody(v.body);
  }

  private removeVehicle(v: IVehicle): void {
    const i = this.vehicles.indexOf(v);
    if (i >= 0) this.swapRemove(this.vehicles, i);
    this.scene.remove(v.object3D);
    this.world.removeBody(v.body.id);
    v.dispose();
  }

  private swapRemove<T>(arr: T[], i: number): void {
    const last = arr.pop() as T;
    if (i < arr.length) arr[i] = last;
  }
}

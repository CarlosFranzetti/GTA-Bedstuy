/**
 * Shared contracts between all modules. FROZEN during the parallel build:
 * agents implement against these; only the orchestrator edits this file.
 * Coordinates: see core/Math2.ts (metres, +x east, +z south, heading 0 = north, clockwise).
 */
import type * as THREE from 'three';
import type { Vec2 } from '@/core/Math2';

// ---------------------------------------------------------------- world data (bedstuy.json)

export type Side = 'N' | 'S' | 'E' | 'W';
export type StreetClass = 'avenue' | 'street';

export interface StreetDef {
  /** stable id, e.g. "throop", "kosciuszko" */
  id: string;
  /** official name for data/minimap, e.g. "Kosciuszko St" */
  name: string;
  /** what the in-game street sign shows (may differ, e.g. "Kosciusko St") */
  signName: string;
  /** 'ns' streets run north-south at x = offset; 'ew' streets run east-west at z = offset */
  axis: 'ns' | 'ew';
  offset: number;
  class: StreetClass;
  /** curb-to-curb roadway width in metres */
  roadWidth: number;
  /** sidewalk width each side in metres */
  sidewalkWidth: number;
  /** 0 = two-way; +1 = one-way in +axis direction (east for ew, south for ns); -1 = the opposite */
  oneWay: 0 | 1 | -1;
}

export type Archetype =
  | 'bodega' | 'laundromat' | 'barbershop' | 'braiding' | 'caribbean' | 'chinese' | 'pizza'
  | 'church' | 'liquor' | 'dollar' | 'pharmacy' | 'daycare' | 'funeral' | 'autorepair' | 'condo';

export interface PoiDef {
  id: string;
  /** block id "r{row}c{col}", rows 0..4 north->south, cols 0..1 west->east */
  block: string;
  face: Side;
  /** 0..1 position along the face, measured left->right when standing on the street facing the block */
  t: number;
  archetype: Archetype;
  /** awning / sign copy, parody only */
  sign: string;
  /** CSS colour for the awning */
  awningColor: string;
}

export interface BedstuyData {
  name: string;
  seed: number;
  streets: StreetDef[];
  pois: PoiDef[];
  /** WBURG: the elevated line; platform centres in grid metres (src/transit/ElLine.ts is the source of truth for timetables) */
  transit?: { operator: string; line: string; stations: Array<{ id: string; name: string; x: number; z: number }> };
}

// ---------------------------------------------------------------- grid model (output of Grid.ts)

export interface Intersection {
  id: string;                 // `${nsStreetId}|${ewStreetId}`
  center: Vec2;
  nsStreetId: string;
  ewStreetId: string;
  /** half extents of the paved intersection box: halfX = nsStreet.roadWidth/2, halfZ = ewStreet.roadWidth/2 */
  halfX: number;
  halfZ: number;
}

export interface RoadSegment {
  id: string;
  streetId: string;
  fromIntersection: string;
  toIntersection: string;
  /** centreline endpoints, trimmed to the edges of the intersections */
  a: Vec2;
  b: Vec2;
  width: number;
}

export interface Crosswalk {
  intersectionId: string;
  /** which approach of the intersection, by side */
  side: Side;
  a: Vec2;
  b: Vec2;
  width: number;
}

export interface BlockFace {
  blockId: string;
  side: Side;
  streetId: string;
  /** building line (back of sidewalk), left->right when standing on the street facing the block */
  a: Vec2;
  b: Vec2;
  /** curb line, same ordering */
  curbA: Vec2;
  curbB: Vec2;
  /** unit normal pointing from the block out toward the street */
  outward: Vec2;
}

export interface Block {
  id: string;                 // "r{row}c{col}"
  row: number;
  col: number;
  /** curb polygon, 4 points, clockwise viewed from above (NW, NE, SE, SW) */
  curb: Vec2[];
  /** building-line polygon (curb inset by sidewalk width), same ordering */
  buildingLine: Vec2[];
  faces: BlockFace[];
}

export interface GraphNode { id: string; pos: Vec2; }
export interface GraphEdge { from: string; to: string; length: number; streetId?: string; }
/** Directed graph. `adjacency[nodeId]` lists outgoing edge indices into `edges`. */
export interface Graph {
  nodes: Record<string, GraphNode>;
  edges: GraphEdge[];
  adjacency: Record<string, number[]>;
}

export interface LaneNode extends GraphNode {
  streetId: string;
  /** heading of travel at this node */
  heading: number;
  /** true if this node is where a lane enters an intersection (vehicles yield here) */
  stopLine: boolean;
  intersectionId?: string;
  /** optional speed cap (m/s) while this node is the target (the real map slows a turn's last stretch, which crosses the exit crosswalk) */
  maxSpeed?: number;
}
export interface LaneGraph extends Graph {
  nodes: Record<string, LaneNode>;
  /** when set (the real map), TrafficAgent.signalQueueAhead looks this many metres down a single-successor chain for a stop line instead of six nodes */
  signalLookAheadM?: number;
}

export interface GridBounds { minX: number; maxX: number; minZ: number; maxZ: number; }

export interface GridModel {
  seed: number;
  bounds: GridBounds;
  streets: StreetDef[];
  intersections: Intersection[];
  segments: RoadSegment[];
  crosswalks: Crosswalk[];
  blocks: Block[];
  /** vehicle lanes: one node chain per direction per segment, connected through intersections */
  lanes: LaneGraph;
  /** pedestrian graph: block corners + crosswalk endpoints + mid-face points, walking on sidewalks */
  sidewalks: Graph;
  streetById(id: string): StreetDef;
  blockById(id: string): Block;
  /** nearest lane node to a point */
  nearestLaneNode(p: Vec2): LaneNode;
  /** real map only: sidewalk crossing edges keyed `${from}>${to}` for signal-aware pedestrians (replaces the grid-derived table) */
  pedCrossings?: ReadonlyMap<string, { intersectionId: string; crossedStreetId: string }>;
  nearestSidewalkNode(p: Vec2): GraphNode;
  /** nearest street (for the HUD location label) */
  nearestStreet(p: Vec2): StreetDef;
  /** true if p is on a roadway (not sidewalk/block) */
  isOnRoad(p: Vec2): boolean;
}

// ---------------------------------------------------------------- lots & buildings

export type LotType = 'brownstone' | 'rowhouse' | 'mixeduse' | 'church' | 'apartment' | 'vacant' | 'scaffold';

export interface Lot {
  id: string;
  blockId: string;
  side: Side;
  /** front edge on the building line, left->right facing the block from the street */
  frontA: Vec2;
  frontB: Vec2;
  width: number;
  depth: number;
  /** unit normal from the lot toward the street */
  outward: Vec2;
  type: LotType;
  corner: boolean;
  poi?: PoiDef;
  /** SIGNS2: the kind of shop sign this lot hangs, set by `dressSigns` so neighbours differ; unset = picked from the lot id */
  signStyle?: { kind: import('@/textures/painters/signKinds').SignKind; pal: number; /** an awning under it (unset = as the kind decides) */ awning?: boolean };
}

// ---------------------------------------------------------------- materials / textures

export type MaterialKey =
  | 'asphalt' | 'asphaltWorn' | 'concrete' | 'curb' | 'laneLine' | 'crosswalk' | 'bluestone' | 'granite' | 'manhole' | 'grate'
  | 'brownstone' | 'brickRed' | 'brickPainted' | 'limestone' | 'cornice' | 'stoop'
  | 'window' | 'storefrontGlass' | 'rollGate' | 'roof' | 'waterTank'
  | 'treeTrunk' | 'treeLeaves' | 'metalDark' | 'metalGreen' | 'hydrant' | 'trash' | 'scaffold' | 'chainlink'
  | 'carGlass' | 'tire' | 'copLivery' | 'taxiLivery' | 'skin' | 'cloth'
  | 'lanePaint' | 'tireSidewall' | 'plate' | 'clothHoodie' | 'clothDenim' | 'clothVarsity' | 'clothSneaker'
  | 'corrugatedSteel' | 'chainlinkFence' | 'chainlinkRail' | 'graniteCurb' | 'castIronFence' | 'tarRoof' | 'graffiti';

export interface IMaterialLibrary {
  /** Shared material for a key. `variant` selects a deterministic colour/texture variant (0..n). Cached. */
  get(key: MaterialKey, variant?: number): THREE.Material;
  /** Awning material: coloured vinyl with the sign text printed along the front valance (cached by colour+text). */
  awning(color: string, text: string): THREE.Material;
  /** Sign board with text (cached). */
  sign(text: string, bg?: string, fg?: string): THREE.Material;
  /** Painted car body material for a CSS colour (cached). */
  carPaint(color: string): THREE.Material;
  /** Toggle night state: windows glow, storefronts light up. */
  setNight(night: boolean): void;
  /** Optional: environment map (PMREM) for reflections on glass, car paint, wet asphalt. */
  setEnvironment?(env: THREE.Texture | null): void;
  /** Optional: build and apply flake/dirt/scratch detail maps to every car paint material. */
  carPaintDetail?(): void;
}

// ---------------------------------------------------------------- physics (2D on the ground plane)

export interface Circle { kind: 'circle'; r: number; }
/** halfW across the heading, halfL along the heading */
export interface OBB { kind: 'obb'; halfW: number; halfL: number; }
/** static only, convex, clockwise */
export interface Polygon { kind: 'polygon'; points: Vec2[]; }
/** static only (curbs, fences) */
export interface Segment { kind: 'segment'; a: Vec2; b: Vec2; }
export type Shape2D = Circle | OBB | Polygon | Segment;

export type BodyKind = 'player' | 'vehicle' | 'ped' | 'cop' | 'static';

/** A static obstacle produced by world generation (building footprint, tree, pole, curb). */
export interface StaticCollider { shape: Polygon | Segment | Circle; pos: Vec2; id?: string; }

export interface Body2D {
  id: string;
  kind: BodyKind;
  shape: Shape2D;
  pos: Vec2;
  vel: Vec2;
  heading: number;
  /** kg; Infinity for static */
  mass: number;
  /** optional back-reference to the owning entity */
  userData?: unknown;
  /** optional visual height above the ground (m); an airborne player sets it so low props can be jumped over */
  height?: number;
  /** a person who is knocked down and flying: vehicles pass over the body instead of ploughing it along (set by Pedestrian / Player) */
  vehiclePass?: boolean;
  /** a car a person is steering with the throttle held (signed, -1..1; 0 or absent otherwise): World2D frees it when it is wedged (see World2D `RELIEF_AFTER`) */
  driveIn?: number;
}

export interface Contact {
  a: Body2D;
  b: Body2D;
  /** unit normal from a toward b */
  normal: Vec2;
  depth: number;
  point: Vec2;
  /** closing speed along the normal at the moment of contact, m/s (>= 0) */
  impulse: number;
}

export interface IWorld2D {
  /** Polygon/Segment points are in world space; `pos` is used for Circle centres (and may be {0,0} for the others). */
  addStatic(shape: Polygon | Segment | Circle, pos?: Vec2, id?: string): Body2D;
  addBody(body: Body2D): void;
  removeBody(id: string): void;
  /** Resolve overlaps for all dynamic bodies (push apart, damp velocity) and return the contacts generated this step. */
  step(dt: number): Contact[];
  /** All dynamic bodies whose shape overlaps the circle. */
  queryCircle(center: Vec2, r: number): Body2D[];
  /** First static or dynamic body hit along a ray, or null. */
  raycast(from: Vec2, dir: Vec2, maxDist: number, ignoreId?: string): { body: Body2D; dist: number; point: Vec2 } | null;
  bodies(): Iterable<Body2D>;
}

// ---------------------------------------------------------------- entities

export interface VehicleInput {
  /** -1 reverse .. 1 full throttle */
  throttle: number;
  /** -1 left .. 1 right */
  steer: number;
  brake: boolean;
  handbrake: boolean;
  horn: boolean;
}

export type VehicleType = 'sedan' | 'suv' | 'boxtruck' | 'cop' | 'cab' | 'cargovan' | 'hatch' | 'beater' | 'bus'
  | 'pickup' | 'crossover' | 'minivan' | 'luxury' | 'towncar' | 'pony' | 'garbage' | 'ambulance' | 'dollarvan'
  // CARS14: sports cars, an electric wedge pickup parody, an electric sedan
  | 'coupe911' | 'exotic' | 'jdmcoupe' | 'hothatch' | 'muscle' | 'wedgetruck' | 'evsedan'
  // CARS2: era Brooklyn street types (wagon, big SUV, small pickup, panel van, minivan taxi, stretch limo, 1970s sedan and its donk, police SUV, convertible, step van, ice-cream truck)
  | 'wagon' | 'bigsuv' | 'minitruck' | 'panelvan' | 'taxivan' | 'limo' | 'classic' | 'donk' | 'copsuv' | 'convertible' | 'stepvan' | 'icecream'
  // CARS4: hearse, livery sedan, school bus, tow truck, flatbed, food truck, street sweeper, bucket truck (not in traffic: see docs/swarm/tasks/CARS4.md)
  | 'hearse' | 'livery' | 'schoolbus' | 'towtruck' | 'flatbed' | 'foodtruck' | 'sweeper' | 'bucket';

export interface VehicleSpec {
  type: VehicleType;
  length: number;
  width: number;
  height: number;
  maxSpeed: number;    // m/s
  accel: number;       // m/s^2
  brakeDecel: number;  // m/s^2
  maxSteer: number;    // radians at low speed
  color: string;       // CSS colour
  /** Display name for the HUD and tools ("Sedan"); a car's body style can refine it (Coupe, Taxi). */
  name?: string;
  /** Driving feel (all optional, default = the old sedan values): mass kg, tyre grip multiplier, steering-rate multiplier,
   *  engine note pitch multiplier (audio: pass to AudioSystem.setEngine as the 4th argument). */
  mass?: number; grip?: number; steerRate?: number; enginePitch?: number;
  /** CARS14 (all optional; absent = the old behaviour): which axle(s) the engine drives. RWD rotates under power, FWD understeers
   *  under power, AWD stays planted. */
  drivetrain?: 'fwd' | 'rwd' | 'awd';
  /** electric motor(s): torque stays flat from 0 to near top speed (audio: electric whine, no gears) */
  electric?: boolean;
  /** share of the drive torque on the rear axle, 0..1 (default from the drivetrain: rwd 1, awd 0.5, fwd 0) */
  torqueBias?: number;
  /** extra chase-camera pull-back and lift (m) for big bodies, added to the camera's own length/height scaling (Camera.ts reads these) */
  camDist?: number; camHeight?: number;
  /** ITALOCAR: a one-off body registered in carModel.ts `customCars`, drawn instead of the type's own */
  body?: string;
}

export interface IVehicle extends Entity {
  readonly spec: VehicleSpec;
  /** forward speed, m/s, negative when reversing */
  readonly speed: number;
  /** 0..1, 1 = wrecked */
  damage: number;
  /** who is driving: 'player' | 'traffic' | 'cop' | null (parked) */
  driver: 'player' | 'traffic' | 'cop' | null;
  /** cop cars only: lightbar flashing + siren audio */
  siren: boolean;
  /** optional: headlights/taillights lit (night) */
  headlights?: boolean;
  /** optional: the static body (pole, wall) this car touched within the last ~0.25 s, else null */
  recentStaticContact?(): Body2D | null;
  setInput(input: VehicleInput): void;
  /** world position of the driver's door, for enter/exit */
  doorPos(): Vec2;
  /** DOORS (optional): open a front door (side -1 driver's, +1 passenger's) to 0..1 of its swing; `direct` sets it at once. Bodies without doors ignore it. */
  setDoor?(side: number, open: number, direct?: boolean): void;
  /** DOORS (optional): hinge (car space, x right, z back), length and largest angle (rad) of a door, or null */
  doorSwing?(side: number): { x: number; z: number; len: number; max: number } | null;
  /** DOORS (optional): the largest opening 0..1 a door may reach */
  setDoorLimit?(side: number, limit: number): void;
}

export interface Entity {
  readonly id: string;
  readonly object3D: THREE.Object3D;
  readonly body: Body2D;
  update(dt: number): void;
  /** Called by the integrator for every contact involving this entity's body after World2D.step(). */
  onContact?(contact: Contact, other: Body2D): void;
  dispose(): void;
}

// ---------------------------------------------------------------- environment / time

export interface Clock {
  /** hours, 0..24, wraps */
  timeOfDay: number;
  /** derived; true between 19:30 and 06:00 */
  isNight: boolean;
}

// ---------------------------------------------------------------- hud state

export interface HudState {
  stars: number;              // 0..3
  speedKmh: number;
  inVehicle: boolean;
  radioStation: string;
  /** contextual prompt, e.g. "F  Enter car", or '' */
  prompt: string;
  timeOfDay: number;
  streetName: string;         // nearest street for the location label
  fps: number;
}

// ---------------------------------------------------------------- characters (glTF or procedural)

/**
 * One animated person. `group` is the object to add to the scene (origin at the feet, local forward = -z,
 * y up). Drive it with setSpeed (m/s) + update(dt) each frame; the rig crossfades idle / walk / run itself.
 */
export interface CharacterRig {
  group: THREE.Group;
  mixer?: THREE.AnimationMixer;
  clips: Record<'idle' | 'walk' | 'run', THREE.AnimationAction | null>;
  /** current ground speed in m/s (walk > 0.3, run > 4.5) */
  setSpeed(mps: number): void;
  update(dt: number): void;
  /** knocked down: freeze the animation and lay the body flat */
  setDown(down: boolean): void;
  dispose(): void;
  /** nominal standing height in metres */
  height: number;
}

/** Factory for people: a rigged glTF model or the procedural fallback. `variant` picks a cloth colour. */
export interface CharacterSource {
  instantiate(variant: number): CharacterRig;
}

import { hyp } from '@/core/Math2';
import { angleDiff, clamp, dist, type Vec2 } from '@/core/Math2';
import { Rng } from '@/core/Rng';
import { nodeAhead } from './laneIndex';
import type { SignalLights } from '@/game/TrafficLights';
import type { Body2D, IVehicle, IWorld2D, LaneGraph, LaneNode, VehicleInput } from '@/world/types';

export type AgentState = 'driving' | 'waiting' | 'backing';

export interface TrafficAgentOptions {
  /** Spawn node: the agent's first target is one of its successors. Otherwise the nearest compatible node is used. */
  startNodeId?: string;
  /** Cops: never wait at stopLine nodes (and never obey signals). */
  ignoreStopLines?: boolean;
  /** Cruise speed by street id (m/s). Default 8. Scaled by a per-driver factor (0.88..1.05). */
  speedForStreet?: (streetId: string) => number;
  /** Fixed cruise speed, overrides speedForStreet (no per-driver variance). */
  cruiseSpeed?: number;
  /** Signal controller. Without it (or at an unsignalised intersection) stop lines behave as stop signs. */
  lights?: SignalLights;
  /** Pass a stopped car by moving into the adjacent lane when it is clear. Default true. */
  overtake?: boolean;
}

const STEER_GAIN = 2.5;
/** REALFIX4, real map only (lanes.signalLookAheadM set): pure pursuit. The car steers at the point PURSUIT_MIN + PURSUIT_SPEED_GAIN * speed (m) ahead along its lane path, never past a stop line or a fork */
const PURSUIT_MIN = 4;
const PURSUIT_SPEED_GAIN = 0.5;
const ARRIVE_RADIUS = 3;
/** TRAFFIC3: a node this far (m) behind the car, along the lane, and no further off than MISSED_RADIUS, was passed wide: take the next one (steering back at it circles for ever) */
const MISSED_BEHIND = 1;
const MISSED_RADIUS = 9;
const STOP_WAIT = 0.8;
const MAX_EXTRA_WAIT = 4;
const INTERSECTION_RADIUS = 9;
const INTERSECTION_CENTER_AHEAD = 7;
const DEFAULT_CRUISE = 8;
/** relative weight of continuing straight over each turn at a fork */
const STRAIGHT_WEIGHT = 5;
const STRAIGHT_ANGLE = 0.35;
/** comfortable braking used to plan stops (fraction of the vehicle's brakeDecel) */
const COMFORT_BRAKE = 0.6;
/** braking planned for a pedestrian ahead is gentler than for a stop line: people step out and flee toward the car */
const PED_BRAKE = 0.4;
const STOP_POINT = 2.5;
/** The pedestrian and obstacle distances assume a sedan (half length SEDAN_HALF_L): longer bodies (bus, box truck) add the difference so their FRONT, not their centre, stops short of a pedestrian. (Stop lines are judged by the centre and left alone.) */
const SEDAN_HALF_L = 2.4;
/** Inside the box: a car whose phase has ended (or that is merging) waits for a gap this long (time to arrival, s) in the conflicting stream. */
const BOX_GAP_TTC = 2.5;
/** ...but never longer than this in total, so a stalled cross car cannot hold the box shut. */
const BOX_HOLD_MAX = 4;
/** Merging: the yielding car crawls at this speed (m/s) instead of stopping, so it never locks a queue behind it. */
const MERGE_CRAWL = 2;
/** Merge yield looks at cars within this many metres of the exit node of the turn being made. */
const MERGE_RANGE = 16;
const MERGE_TIE_S = 0.2;
/**
 * Master switch for the in-box cross-traffic and merge yield. OFF: with it on, a dense junction on some seeds (58) knots up because
 * cars hold inside the box while others hold for them. It needs a proper arbiter (one yielder per conflict, others free to pass)
 * before it can ship; the conflict tests below are kept so that arbiter can be built on them.
 */
const BOX_YIELD = false;
const CROSS_ON = BOX_YIELD;
const MERGE_ON = BOX_YIELD;
/** Cross cars slower than this are not treated as a hazard. */
const CROSS_MIN_SPEED = 0.8;
/** Pedestrians faster than this (running / fleeing) beside the lane are predicted forward to the car's arrival (+ lookahead s) instead of judged where they stand. */
const RUN_PED_SPEED = 2;
const RUN_PED_LATERAL = 14;
/** real map: a pedestrian walking at least this fast within WALK_PED_LATERAL of the lane line is predicted forward like a runner */
const WALK_PED_SPEED = 0.6;
const WALK_PED_LATERAL = 5;
const RUN_PED_LOOKAHEAD = 0.5;
/** the hardest braking a driver commits to when deciding whether a yellow can still be stopped for */
const YELLOW_BRAKE = 0.85;
const SIGNAL_REACTION = 0.4;
const BLOCK_GRACE = 0.5;
const HORN_AFTER = 3;
const HORN_PERIOD = 4;
const HORN_PULSE = 0.3;
const STUCK_AFTER = 8;
/** wedged against a thin static (a signal pole) there is nothing to wait for: back out with a lock after this long */
const STUCK_AFTER_POLE = 2.5;
const POLE_MAX_RADIUS = 0.5;
const BACK_DISTANCE = 2;
const BACK_MAX_TIME = 1.8;
/** steering lock (|input|) used when backing out of a repeated wedge */
const BACK_LOCK_MIN = 0.6;
const BACK_LOCK_MAX = 1;
const OVERTAKE_SHIFT = 3.3;
const OVERTAKE_PARKED_AFTER = 0.8;
const OVERTAKE_STALLED_AFTER = 3;
/** ...but a traffic car with its driver in it is in a queue, giving way or waiting for someone to cross: only a very long stop counts as stalled */
const OVERTAKE_DRIVEN_AFTER = 12;
/** a stopped player's car (or the player on foot) blocking the lane: go round after this long (must stay under 3 s) */
const OVERTAKE_PLAYER_AFTER = 1.5;
const OVERTAKE_CLEAR_LEN = 60;
const LATERAL_RATE = 2.5;
const PED_SCAN_PERIOD = 0.1;
const PED_LATERAL = 2.4;
/** a vehicle whose half length exceeds a sedan's by more than this (m) waits noticeably short of a stop-line node */
const LONG_EXTRA = 0.5;
/** a car shifting into the passing lane creeps (m/s) until its body is this far (plus both half widths) off the blocker */
const PASS_CREEP = 1.2;
const PASS_CLEARANCE = 0.4;
/** the swing-out aim point: beside the blocker, this far back from its nose and this far beyond the clearance */
const PASS_AIM_BACK = 0.5;
const PASS_AIM_EXTRA = 0.3;
/** the lane offset still to travel above which the obstacle ray is also cast along the line the car is moving onto */
const OFFSET_RAY_MIN = 0.3;
/** a blocker moving faster than this is not "stalled": nobody starts a pass around it */
const PASS_BLOCKER_MAX_SPEED = 0.3;
/** a pass is only started by a car lined up with its lane (rad): begun mid turn, the shift to the left throws it wide of the corner */
const PASS_ALIGN = 0.5;
const PASS_REAR_CLEAR = 10;
/** oncoming traffic is fast and a pass is slow: look this far down the passing lane, on three lines across the car */
const PASS_ATTEMPT_PERIOD = 0.25;
const PASS_LANE_LINES = [2.6, 3.3, 4.2] as const;
/** turning: speed through the box, and how sharp a turn counts */
const TURN_SPEED = 6;
const TURN_SPEED_FAST = 13;
const TURN_MIN = 0.6;
/** how far past a node (m) the lane's turn is read from, so a curved connector counts as the turn it makes (see turnLook) */
const TURN_LOOK = 10;
/** vehicles longer than this (m) take corners proportionally slower, never below this share of the turn speed */
const TURN_LEN_REF = 6;
const TURN_LEN_MIN_SCALE = 0.4;
/** Vehicle wheelbase as a share of its length (as Vehicle.ts), turning circles below this radius (m) never limit a turn, slack on the needed arc */
const TURN_WHEELBASE_SHARE = 0.6;
const TURN_RADIUS_FREE = 6;
const TURN_RADIUS_SLACK = 1.15;
/** longer than this (m) a vehicle turns only where there is no way straight on: aimed at one node past the box it swings wide, into parked cars or the oncoming lane */
const STRAIGHT_ONLY_OVER = 8;
/** left turns yield to oncoming traffic that reaches the middle of the box within this many seconds */
const LEFT_YIELD_TTC = 3.5;
/** ...plus this much (s) for every metre a vehicle's half length exceeds a sedan's: a bus takes far longer to get across */
const LEFT_YIELD_PER_METRE = 0.8;
const LEFT_YIELD_WIDTH = 7;
/** a car waiting at the same green launches at about this acceleration; only the head of the queue (within this range of the box) counts */
const LAUNCH_ACCEL = 3;
const QUEUE_HEAD_RANGE = 22;
const LAUNCH_SPEED = 8;
/** the gap a left turn needs shrinks the longer it has waited (never below LEFT_YIELD_MIN_TTC); a hopeless wait ends after TURN_MAX_WAIT */
const LEFT_YIELD_MIN_TTC = 2.2;
const LEFT_YIELD_RELAX = 0.2;
const TURN_MAX_WAIT = 25;
const TURN_PED_MAX_WAIT = 20;
/** a left turn still without a gap after this long (s of green) is given up: straight on, so the queue behind is not held for another cycle */
const LEFT_GIVE_UP = 8;
const TURN_CHECK_PERIOD = 0.1;
/** the cone toward the target node is scanned for pedestrians once the car is turning toward it */
const TURN_SCAN_ERR = 0.3;
const TURN_SCAN_DIST = 24;
/** the obstacle ray leans toward the target by this fraction of the heading error (max RAY_LEAD_MAX rad) */
/** the flank rays run this fraction of the half width off the centre line */
const FLANK_RAY = 0.75;
/** a car (slower than FLANK_PED_SPEED) waits while a pedestrian is within FLANK_PED_MARGIN of its body */
const FLANK_PED_SPEED = 2.5;
const FLANK_PED_MARGIN = 1;
/** share of the half length that the tail swings sideways out of a turn */
const FLANK_TAIL_SWING = 0.5;
const FLANK_HOLD_MAX = 6;
const FLANK_IGNORE_FOR = 5;
/** real map only: the speed (m/s) a car may creep at while it is ignoring a pedestrian pressed against it */
const FLANK_CREEP_SPEED = 1.2;
/** do not block the box: a stop line is not entered while the exit lane is jammed this far past the box edge; a hopeless wait ends after BOX_JAM_MAX */
const BOX_EXIT_LOOKAHEAD = 9;
/** a parked car that the path to the aim point clears by this much (on top of both half widths) is not a blocker, even when a ray grazes it */
const PARKED_PATH_MARGIN = 0.3;
/** a vehicle this far (m) or less off its lane line is steering back onto it, so the lane line decides which parked cars are in the way */
const LANE_RECOVER_MAX = 2.2;
const BOX_EXIT_LATERAL = 2.6;
const BOX_JAM_SPEED = 1;
const BOX_JAM_MAX = 8;
const BOX_JAM_CHECK_PERIOD = 0.2;
/** an intersection is never a place to stand: blocked this long inside the box, the loser of a mutual block backs out */
const BOX_RADIUS = 16;
const BOX_YIELD_AFTER = 1.2;
const BOX_YIELD_AFTER_STRAIGHT = 3;
const BOX_YIELD_HOLD = 2.5;
const BOX_CROSS_ANGLE = 0.6;
const RAY_LEAD = 0.7;
const RAY_LEAD_MIN = 0.1;
const RAY_LEAD_MAX = 0.5;

/** Bodies whose agent is currently passing a stalled car: two queue cars must never pass side by side. */
const PASSING = new WeakSet<Body2D>();

/**
 * Drives a vehicle along the directed lane graph by feeding it VehicleInput.
 * Never reverses an edge: the next target is always a successor of the current node.
 */
export class TrafficAgent {
  state: AgentState = 'driving';
  /** Optional world-space goal: at forks the agent prefers the branch that gets closer to it (cops). */
  goal: Vec2 | null = null;

  private targetId: string | null = null;
  private prevId: string | null = null;
  private waitTimer = 0;
  private extraWait = 0;
  private blockedTime = 0;
  private blockGrace = 0;
  private lastBlocker: Body2D | null = null;
  private standBody: Body2D | null = null;
  private standTime = 0;
  private standX = 0;
  private standZ = 0;
  private stuckTime = 0;
  private stuckRetries = 0;
  private backSteer = 0;
  private resyncAfterBack = false;
  private ignoreRayTimer = 0;
  private hornClock = 0;
  /** stop line this agent has committed to run (yellow it could not stop for) */
  private goLatch: string | null = null;
  /** stop line this agent has been let go from: a long vehicle waits short of the node and must not stop for it twice */
  private released: string | null = null;
  /** stop line this agent has decided to stop at (so a yellow decision does not flip as it closes in) */
  private stopLatch: string | null = null;
  // overtaking
  private lat = 0;
  private latTarget = 0;
  private passBody: Body2D | null = null;
  // backing off
  private backStartX = 0;
  private backStartZ = 0;
  private backTime = 0;
  // pedestrians ahead (throttled query)
  private pedTimer = 0;
  private pedGap = Infinity;
  private pedFlank = false;
  private flankHold = 0;
  private flankIgnore = 0;
  // turn preview at the stop line this agent is approaching (chosen early so left turns can yield)
  private preFrom: string | null = null;
  private preEdge = 0;
  private preTurn = 0;
  /** signed heading change of the leg being driven (negative = left) */
  private legTurn = 0;
  private turnTimer = 0;
  private turnBlocked = false;
  private turnPed = false;
  private turnWait = 0;
  private boxHold = 0;
  /** a pedestrian beside the body is walking (not stuck against it): the car keeps holding rather than creeping on */
  private pedFlankMoving = false;
  private passTimer = 0;
  // do-not-block-the-box: exit lane jammed beyond the stop line being approached
  private jamTimer = 0;
  private jamBlocked = false;
  private jamWait = 0;
  /** after yielding inside the box: stand still until this runs out so the other car can clear */
  private yieldHold = 0;
  // next signalled stop line (cached per target)
  private stopAheadFor: string | null = null;
  private stopAhead: LaneNode | null = null;

  private readonly input: VehicleInput = { throttle: 0, steer: 0, brake: false, handbrake: false, horn: false };
  private readonly rayDir: Vec2 = { x: 0, z: -1 };
  private readonly rayFrom: Vec2 = { x: 0, z: 0 };
  private readonly scratch: Vec2 = { x: 0, z: 0 };
  private readonly scratch2: Vec2 = { x: 0, z: 0 };
  private readonly ignoreStop: boolean;
  private readonly speedForStreet?: (streetId: string) => number;
  private readonly fixedCruise?: number;
  private readonly lights?: SignalLights;
  private readonly canOvertake: boolean;
  /** per-driver cruise factor, derived from the vehicle id so it never touches the shared rng stream */
  private readonly driverMul: number;

  constructor(
    readonly vehicle: IVehicle,
    private readonly lanes: LaneGraph,
    private readonly world: IWorld2D,
    private readonly rng: Rng,
    opts: TrafficAgentOptions = {},
  ) {
    this.ignoreStop = opts.ignoreStopLines ?? false;
    this.speedForStreet = opts.speedForStreet;
    this.fixedCruise = opts.cruiseSpeed;
    this.lights = opts.lights;
    this.canOvertake = opts.overtake ?? true;
    this.driverMul = 0.88 + ((Rng.hash(vehicle.id) % 1000) / 1000) * 0.17;
    const start = opts.startNodeId ? lanes.nodes[opts.startNodeId] : undefined;
    if (start) {
      this.prevId = start.id;
      if (!this.pickNext(start)) this.targetId = start.id;
    } else {
      this.resync();
    }
  }

  get targetNodeId(): string | null { return this.targetId; }
  get previousNodeId(): string | null { return this.prevId; }
  get target(): LaneNode | null { return this.targetId ? this.lanes.nodes[this.targetId] ?? null : null; }
  get isOvertaking(): boolean { return this.passBody !== null; }
  /** current lateral shift to the left of the lane centre (m) */
  get lateralOffset(): number { return this.lat; }

  /** Called when the owner stops driving this agent (despawn, stolen): clears the shared passing flag. */
  release(): void { this.endPass(); }

  private startPass(blocker: Body2D): void {
    this.passBody = blocker;
    this.latTarget = OVERTAKE_SHIFT;
    PASSING.add(this.vehicle.body);
  }

  private endPass(): void {
    this.passBody = null;
    this.latTarget = 0;
    PASSING.delete(this.vehicle.body);
  }

  /** Retarget to the nearest node that lies ahead of the vehicle and roughly along its heading. */
  resync(): void {
    const b = this.vehicle.body;
    let best: LaneNode | null = nodeAhead(this.lanes.nodes, b.pos, b.heading);      // STOPS3: through 40 m cells; the same node as the loop over every node (laneIndex.ts)
    let bestScore = Infinity;
    if (!best) {
      // fall back to the plain nearest node
      for (const id in this.lanes.nodes) {
        const n = this.lanes.nodes[id];
        const d = dist(n.pos, b.pos);
        if (d < bestScore) { bestScore = d; best = n; }
      }
    }
    this.targetId = best ? best.id : null;
    this.prevId = null;
    this.state = 'driving';
    this.waitTimer = 0;
    this.extraWait = 0;
    this.goLatch = null;
    this.stopLatch = null;
    this.released = null;
    this.stuckTime = 0;
    this.blockedTime = 0;
    this.blockGrace = 0;
    this.lastBlocker = null;
    this.endPass();
    this.stopAheadFor = null;
  }

  update(dt: number): void {
    const v = this.vehicle;
    const pos = v.body.pos;
    let node = this.target;
    if (!node) {
      this.resync();
      node = this.target;
      if (!node) { this.hold(); return; }
    }

    this.turnTimer -= dt;
    this.jamTimer -= dt;
    if (this.state === 'backing') { this.back(dt); return; }

    if (this.state === 'waiting') {
      this.waitTimer += dt;
      if (!this.releaseFromWait(node, dt)) { this.hold(); this.noteQueued(); return; }
      this.state = 'driving';
      this.stuckTime = 0;
      // a long vehicle waited short of the node: it rolls up to it before the next one, or it would cut the corner
      if (dist(pos, node.pos) < ARRIVE_RADIUS || this.extraHalfL() < LONG_EXTRA) this.pickNext(node);
      else this.released = node.id;
      node = this.target ?? node;
    }

    if (node.stopLine) this.previewTurn(node);

    // ---- reaching nodes
    const arrive = ARRIVE_RADIUS + 0.15 * Math.max(0, v.speed);
    for (let guard = 0; guard < 3; guard++) {
      node = this.target ?? node;
      const d = dist(pos, node.pos);
      // a long vehicle stops further back, so that its nose (not its middle) is at the line and the junction stays clear
      const overhang = node.stopLine && !this.ignoreStop ? this.extraHalfL() : 0;
      if (d >= arrive + overhang && !this.missed(node)) break;
      // held up after being let go, short of the line and the light red again: it stops for it like anyone
      if (this.released === node.id && d >= arrive && Math.abs(v.speed) < 1 && this.signalGoverned(node) && this.lights!.phaseFor(node.intersectionId!, node.streetId) === 'red') this.released = null;
      if (node.stopLine && !this.ignoreStop && this.released !== node.id) {
        let stop = true;
        if (this.signalGoverned(node)) {
          const ph = this.lights!.phaseFor(node.intersectionId!, node.streetId);
          // the yellow-light go decision only stands while the car is fast enough that it cannot stop any more: one that has slowed (behind another car) before the line stops for the red
          const committed = (this.goLatch === node.id && (ph !== 'red' || v.speed > 3)) || ph === 'green' ||
            (ph === 'yellow' && this.stopLatch !== node.id && v.speed > 2);
          if (committed) { if (d < arrive) this.goLatch = null; stop = false; }
        }
        // green or not, a left turn waits for oncoming traffic and any turn waits for a pedestrian on the exit crosswalk
        if (!stop && (this.turnConflict(node, true) || this.exitJammed(node, true))) stop = true;
        if (stop) {
          this.state = 'waiting';
          this.waitTimer = 0;
          this.extraWait = 0;
          this.turnWait = 0;
          this.jamWait = 0;
          this.hold();
          return;
        }
      }
      if (d >= arrive && !this.missed(node)) break; // long, going through, not yet up to the node
      if (!this.pickNext(node)) break;
    }
    node = this.target ?? node;

    const speed = v.speed;
    const fx = Math.sin(v.body.heading);
    const fz = -Math.cos(v.body.heading);

    // ---- overtaking: ease the lateral shift
    if (this.passBody) {
      const pb = this.passBody;
      const along = (pb.pos.x - pos.x) * fx + (pb.pos.z - pos.z) * fz;
      const half = pb.shape.kind === 'obb' ? pb.shape.halfL : 2.2;
      if (along < -(half + 3.2) || hyp(pb.vel.x, pb.vel.z) > 1.5) this.endPass();
    }
    if (this.lat !== this.latTarget) {
      const step = LATERAL_RATE * dt;
      this.lat += clamp(this.latTarget - this.lat, -step, step);
      if (Math.abs(this.lat) < 1e-3 && this.latTarget === 0) this.lat = 0;
    }
    // left of travel: -perpRight(forward)
    const rx = -fz; // perpRight({x: fx, z: fz}) = (-fz, fx)
    const rz = fx;
    const aimX = node.pos.x - rx * this.lat;
    const aimZ = node.pos.z - rz * this.lat;

    // ---- steering
    let aimXs = aimX;
    let aimZs = aimZ;
    if (this.lanes.signalLookAheadM !== undefined && !this.passBody) {
      const a = this.pursuitPoint(node, PURSUIT_MIN + PURSUIT_SPEED_GAIN * Math.max(0, speed));
      aimXs = a.x - rx * this.lat;
      aimZs = a.z - rz * this.lat;
    }
    if (this.passBody) {
      // swinging round the car being passed: aim at the road beside it, not at a lane node 20 m away
      const pb = this.passBody;
      const sx = pb.pos.x - pos.x;
      const sz = pb.pos.z - pos.z;
      const hL = pb.shape.kind === 'obb' ? pb.shape.halfL : 2.2;
      const hW = pb.shape.kind === 'obb' ? pb.shape.halfW : 1;
      const mL = v.body.shape.kind === 'obb' ? v.body.shape.halfL : 2.2;
      const mW = v.body.shape.kind === 'obb' ? v.body.shape.halfW : 1;
      const clearSide = hW + mW + PASS_CLEARANCE;
      if (sx * fx + sz * fz > -(hL + mL) && Math.abs(sx * rx + sz * rz) < clearSide) {
        aimXs = pb.pos.x + fx * (hL - PASS_AIM_BACK) - rx * (clearSide + PASS_AIM_EXTRA);
        aimZs = pb.pos.z + fz * (hL - PASS_AIM_BACK) - rz * (clearSide + PASS_AIM_EXTRA);
      }
    }
    const dx = aimXs - pos.x;
    const dz = aimZs - pos.z;
    const desiredHeading = Math.atan2(dx, -dz);
    const err = angleDiff(v.body.heading, desiredHeading);
    const steer = clamp(STEER_GAIN * err, -1, 1);

    // ---- speed
    const dNode = hyp(node.pos.x - pos.x, node.pos.z - pos.z);
    let desired = this.cruise(node) * clamp(1 - Math.abs(err) / 1.4, 0.35, 1);
    if (this.passBody) {
      desired = Math.min(desired, 7);
      // creep until the body (not the lane-offset target) has really cleared the car being passed
      const pb = this.passBody;
      const rel = this.scratch;
      rel.x = pb.pos.x - pos.x;
      rel.z = pb.pos.z - pos.z;
      const along = rel.x * fx + rel.z * fz;
      const side = Math.abs(rel.x * rx + rel.z * rz);
      const halfL = pb.shape.kind === 'obb' ? pb.shape.halfL : 2.2;
      const halfW = pb.shape.kind === 'obb' ? pb.shape.halfW : 1;
      const myHalfW = v.body.shape.kind === 'obb' ? v.body.shape.halfW : 1;
      const myHalfL = v.body.shape.kind === 'obb' ? v.body.shape.halfL : 2.2;
      if (along > -(halfL + myHalfL) && side < halfW + myHalfW + PASS_CLEARANCE) desired = Math.min(desired, PASS_CREEP);
    }
    // cops and runaways ignore the lines but still have to get round the corner: a faster limit than civilians use
    // a long wheelbase swings wide: the longer the vehicle, the slower it takes a corner (a 12.5 m bus overshot a 14 m box onto the kerb at 6 m/s)
    const turnSpeed = (this.ignoreStop ? TURN_SPEED_FAST : TURN_SPEED) * clamp(TURN_LEN_REF / v.spec.length, TURN_LEN_MIN_SCALE, 1);
    if (node.stopLine) {
      const overhang = this.ignoreStop ? 0 : this.extraHalfL();
      const room = Math.max(0, dNode - STOP_POINT - overhang);
      if (!this.ignoreStop && this.released !== node.id && (this.mustStopAt(node, dNode, speed) || (dNode < 45 && (this.turnConflict(node, false) || this.exitJammed(node, false))))) {
        desired = Math.min(desired, Math.sqrt(2 * v.spec.brakeDecel * COMFORT_BRAKE * room));
      }
      // slow for the turn before entering the box
      if (this.preFrom === node.id && Math.abs(this.preTurn) > TURN_MIN) {
        desired = Math.min(desired, Math.sqrt(turnSpeed * turnSpeed + 2 * v.spec.brakeDecel * COMFORT_BRAKE * room));
      }
    }
    if (Math.abs(this.legTurn) > TURN_MIN) desired = Math.min(desired, turnSpeed);
    if (node.maxSpeed !== undefined) desired = Math.min(desired, node.maxSpeed);

    // ---- inside the box: do not pull out in front of cross traffic released by the new phase, and give way when two
    // cars turn into the same lane (the later arrival yields; equal arrival: the lower id hash goes first)
    if (!this.ignoreStop && this.inBox()) {
      const prev = this.lanes.nodes[this.prevId!];
      let hold = false;
      let crossHold = false;
      if (Math.abs(speed) < 0.5 && this.signalGoverned(prev) && this.lights!.phaseFor(prev.intersectionId!, prev.streetId) !== 'green') {
        hold = crossHold = CROSS_ON && this.crossConflict(prev);
      }
      if (!hold && MERGE_ON && Math.abs(this.legTurn) > TURN_MIN && this.target) hold = this.mergeConflict(this.target, speed, fx, fz);
      if (hold) {
        this.boxHold += dt;
        if (this.boxHold < BOX_HOLD_MAX) desired = crossHold ? 0 : Math.min(desired, MERGE_CRAWL);
      } else this.boxHold = Math.max(0, this.boxHold - 2 * dt);
    } else this.boxHold = 0;

    // ---- pedestrians in the crosswalk / lane ahead
    this.pedTimer -= dt;
    if (this.pedTimer <= 0) {
      this.pedTimer = PED_SCAN_PERIOD;
      this.pedGap = this.scanPeds(fx, fz, speed);
      this.pedFlank = speed < FLANK_PED_SPEED && this.pedBesideBody(fx, fz);
      if ((Math.abs(err) > TURN_SCAN_ERR || Math.abs(this.legTurn) > TURN_MIN) && dNode < TURN_SCAN_DIST) {
        // mid-turn: the crosswalk the car is about to cross lies toward the target node, not along the heading
        const inv = 1 / Math.max(dNode, 0.1);
        const toward = this.scanPeds(dx * inv, dz * inv, speed, dNode + 2);
        if (toward < this.pedGap) this.pedGap = toward;
      }
    }
    // a pedestrian pressed against the car's front half is not ahead of it by the cone's measure; hold, but a ped whose
    // path runs through the body must not gridlock the street: after FLANK_HOLD_MAX the car creeps on regardless
    if (this.flankIgnore > 0) {
      this.flankIgnore -= dt;
      this.flankHold = 0;
      // real map: creeping on past a pedestrian who has pinned the car is a creep (a car that pulled away at 2.4 m/s^2 clipped one at 5 m/s)
      if (this.lanes.signalLookAheadM !== undefined) desired = Math.min(desired, FLANK_CREEP_SPEED);
    } else if (this.pedFlank) {
      this.pedGap = Math.min(this.pedGap, 0.1);
      if (Math.abs(speed) < 0.3) this.flankHold += this.pedFlankMoving ? dt * 0.25 : dt; // a walking ped passes by: wait four times as long before creeping on
      if (this.flankHold > FLANK_HOLD_MAX) { this.flankIgnore = FLANK_IGNORE_FOR; this.flankHold = 0; }
    } else {
      this.flankHold = Math.max(0, this.flankHold - dt);
    }
    if (this.pedGap < Infinity) {
      const room = Math.max(0, this.pedGap - 3.2 - this.extraHalfL());
      desired = Math.min(desired, Math.sqrt(2 * v.spec.brakeDecel * PED_BRAKE * room));
    }

    // ---- obstacle
    let blocked = false;
    let blocker: Body2D | null = null;
    let creeping = false;
    if (this.ignoreRayTimer > 0) {
      this.ignoreRayTimer -= dt;
      // CARSIZE2: the rays are off so a car that has just backed off a pole is not held by it, but a car, a cop or a person right ahead still stops us
      // (a patrol car that backed out of a red-light queue drove at 7 m/s into the stopped car 1 m in front)
      this.rayDir.x = Math.sin(v.body.heading);
      this.rayDir.z = -Math.cos(v.body.heading);
      const near = this.world.raycast(pos, this.rayDir, 2.5 + Math.max(0, speed) * 0.9 + this.extraHalfL(), v.body.id);
      if (near && near.body.kind !== 'static') { blocked = true; blocker = near.body; }
    } else {
      const f = Math.max(0, speed);
      const reach = 6 + f + this.extraHalfL();
      // the ray follows where the car is going, not where it points: mid-turn the nose still points past the target
      // lane (toward the parked cars at the kerb) although the steering is already bringing it round
      const lead = Math.abs(err) > RAY_LEAD_MIN ? clamp(err * RAY_LEAD, -RAY_LEAD_MAX, RAY_LEAD_MAX) : 0;
      const aim = v.body.heading + lead;
      this.rayDir.x = Math.sin(aim);
      this.rayDir.z = -Math.cos(aim);
      const halfW = v.body.shape.kind === 'obb' ? v.body.shape.halfW : 1;
      let hit: { body: Body2D; dist: number } | null = null;
      const take = (h: { body: Body2D; dist: number } | null): void => {
        if (!h) return;
        // the car being passed is no obstacle: the car rolls out around it at PASS_CREEP (below the 1.5 m/s impact
        // threshold) until its body has really cleared it
        if (this.passBody && h.body === this.passBody) { creeping = true; return; }
        if (this.clearsPath(h.body, dx, dz)) return;
        if (!hit || h.dist < hit.dist) hit = h;
      };
      // always from the real body (the lane-offset line is only where the body is heading, not where it is) ...
      take(this.world.raycast(pos, this.rayDir, reach, v.body.id));
      // ... a car is wider than its centre line: a car easing back into the lane beside us is hit by neither centre ray,
      // so two more rays run along the flanks of the body
      for (let side = -1; side <= 1; side += 2) {
        this.rayFrom.x = pos.x + rx * halfW * FLANK_RAY * side;
        this.rayFrom.z = pos.z + rz * halfW * FLANK_RAY * side;
        take(this.world.raycast(this.rayFrom, this.rayDir, reach, v.body.id));
      }
      // ... and, while the lateral shift is still being eased in or out, also along the line it is moving onto
      const off = this.latTarget - this.lat;
      if (Math.abs(off) > OFFSET_RAY_MIN) {
        this.rayFrom.x = pos.x - rx * off;
        this.rayFrom.z = pos.z - rz * off;
        take(this.world.raycast(this.rayFrom, this.rayDir, reach, v.body.id));
      }
      if (creeping) desired = Math.min(desired, PASS_CREEP);
      const h = hit as { body: Body2D; dist: number } | null;
      if (h) { blocked = true; blocker = h.body }
    }
    if (blocked) {
      desired = 0;
      this.blockGrace = BLOCK_GRACE;
    } else if (this.blockGrace > 0) {
      this.blockGrace -= dt; // a car creeping up to a stationary one flickers in and out of ray range
    }
    if ((blocked || this.blockGrace > 0) && Math.abs(speed) < 0.6) {
      this.blockedTime += dt;
      if (blocker) this.lastBlocker = blocker;
      if (this.lastBlocker?.pos) this.noteStanding(this.lastBlocker, dt);
      this.passTimer -= dt;
      if (this.lastBlocker && this.passTimer <= 0) {
        this.passTimer = PASS_ATTEMPT_PERIOD;
        this.tryOvertake(this.lastBlocker, fx, fz, rx, rz, node);
      }
    } else if (!blocked && this.blockGrace <= 0) {
      this.blockedTime = 0;
      this.lastBlocker = null;
    }
    if (blocked && this.passBody && blocker !== this.passBody) {
      // something else is in the passing lane: give up and tuck back in behind the blocker
      this.endPass();
    }

    // ---- inside the box: never stand there. The loser of a mutual block backs out, then waits for the other to clear
    if (this.yieldHold > 0) {
      this.yieldHold -= dt;
      desired = 0;
    } else if (blocked && blocker && Math.abs(speed) < 0.3 && this.blockedTime > BOX_YIELD_AFTER && this.boxYield(blocker, node)) {
      this.yieldHold = BOX_YIELD_HOLD;
      this.stuckTime = 0;
      this.blockedTime = 0;
      this.beginBacking();
      this.backSteer = 0;
      this.back(dt);
      return;
    }

    // ---- stuck detection / honking
    const wantsToMove = desired > 0.5 || blocked;
    const queuedForSignal = this.signalQueueAhead();
    if (Math.abs(speed) < 0.3 && wantsToMove && this.pedGap === Infinity && !queuedForSignal) this.stuckTime += dt;
    else if (Math.abs(speed) > 1) { this.stuckTime = 0; if (speed > 2) this.stuckRetries = 0; }
    else if (this.pedGap < Infinity || queuedForSignal) this.stuckTime = Math.max(0, this.stuckTime - dt);

    const inp = this.input;
    inp.horn = false;
    if (this.stuckTime > HORN_AFTER && (blocked || this.blockGrace > 0)) {
      this.hornClock += dt;
      if (this.hornClock >= HORN_PERIOD) this.hornClock -= HORN_PERIOD;
      inp.horn = this.hornClock < HORN_PULSE;
      if (this.stuckTime - dt <= HORN_AFTER) { this.hornClock = 0; inp.horn = true; }
    } else {
      this.hornClock = 0;
    }
    // a pole the rays did not see (a signal pole clipped mid-turn) counts too: the car is touching it
    const touched = v.recentStaticContact?.() ?? null;
    const pole = (this.lastBlocker !== null && this.lastBlocker.kind === 'static' && this.lastBlocker.shape.kind === 'circle' && this.lastBlocker.shape.r <= POLE_MAX_RADIUS) ||
      (touched !== null && touched.shape.kind === 'circle' && touched.shape.r <= POLE_MAX_RADIUS);
    if (this.stuckTime > (pole ? STUCK_AFTER_POLE : STUCK_AFTER)) {
      this.stuckTime = 0;
      this.stuckRetries++;
      if (this.stuckRetries >= 2 || pole) {
        // two plain back-offs returned to the same line (a thin pole, a wedge): back out with a steering lock so the
        // next approach starts from a different heading, then re-pick the nearest forward lane node
        this.ignoreRayTimer = 2;
        this.stuckRetries = 0;
        this.beginBacking();
        this.backSteer = (this.rng.chance(0.5) ? 1 : -1) * this.rng.range(BACK_LOCK_MIN, BACK_LOCK_MAX);
        this.resyncAfterBack = true;
      } else {
        this.beginBacking();
      }
      // wedged on the corner of a parked car: backing straight comes back to the same line, so the wheel is turned to bring the nose away from it
      const wedge = this.lastBlocker;
      if (wedge && wedge.kind === 'vehicle' && (wedge.userData as { driver?: unknown } | undefined)?.driver === null) {
        this.backSteer = (wedge.pos.x - pos.x) * rx + (wedge.pos.z - pos.z) * rz > 0 ? BACK_LOCK_MAX : -BACK_LOCK_MAX;
      }
      this.back(dt);
      return;
    }

    inp.steer = steer;
    inp.handbrake = false;
    if (desired <= 0.01) {
      inp.throttle = 0;
      inp.brake = true;
    } else if (speed < desired) {
      inp.throttle = clamp((desired - speed) * 0.6, 0.15, 1);
      inp.brake = false;
    } else if (speed > desired + 1) {
      inp.throttle = 0;
      inp.brake = true;
    } else {
      inp.throttle = 0;
      inp.brake = false;
    }
    v.setInput(inp);
  }

  /** Is this node behind the car along its lane, passed too wide to have counted as reached? Stop lines are never skipped this way. */
  private missed(node: LaneNode): boolean {
    if (node.stopLine) return false;
    const p = this.vehicle.body.pos;
    const along = (p.x - node.pos.x) * Math.sin(node.heading) - (p.z - node.pos.z) * Math.cos(node.heading);
    return along > MISSED_BEHIND && dist(p, node.pos) < MISSED_RADIUS;
  }

  // ------------------------------------------------------------------ signals

  /** True when this stop line is governed by a working signal (otherwise it is a stop sign). */
  private signalGoverned(node: LaneNode): boolean {
    return !!this.lights && !!node.intersectionId && this.lights.hasSignal(node.intersectionId);
  }

  /**
   * Should the vehicle plan to stop at this stop line? Stop signs: always. Signals: on red, and on yellow when
   * it can still stop comfortably. A yellow it cannot stop for latches the node so the car carries through.
   */
  private mustStopAt(node: LaneNode, d: number, speed: number): boolean {
    if (!this.signalGoverned(node)) return true;
    const ph = this.lights!.phaseFor(node.intersectionId!, node.streetId);
    if (this.stopLatch === node.id) return ph !== 'green';
    const room = Math.max(0, d - STOP_POINT);
    const s = Math.max(0, speed);
    if (this.goLatch === node.id) {
      // the "go" was decided on a yellow; a car held up since then, with the light now red and room to stop, stops
      if (ph !== 'red' || room < (s * s) / (2 * this.vehicle.spec.brakeDecel * YELLOW_BRAKE)) return false;
      this.goLatch = null;
    }
    if (ph === 'green') return false;
    const brakeDist = (s * s) / (2 * this.vehicle.spec.brakeDecel * COMFORT_BRAKE);
    if (ph === 'yellow') {
      // drive on if the line is reached before the yellow ends (or a stop is no longer possible), else stop
      const left = this.lights!.phaseTimeLeft(node.intersectionId!, node.streetId);
      const reach = s > 0.5 ? Math.max(0, d - STOP_POINT) / s : Infinity;
      const canStop = room >= (s * s) / (2 * this.vehicle.spec.brakeDecel * YELLOW_BRAKE);
      if (reach > left && canStop) { this.stopLatch = node.id; return true; }
      this.goLatch = node.id;
      return false;
    }
    // red
    if (s > 1 && room < brakeDist * 0.5) { this.goLatch = node.id; return false; } // already in the box: clear it
    this.stopLatch = node.id;
    return true;
  }

  /** Waiting at a stop line: may we go? */
  private releaseFromWait(node: LaneNode, dt: number): boolean {
    let clear: boolean;
    if (this.signalGoverned(node)) {
      const ph = this.lights!.phaseFor(node.intersectionId!, node.streetId);
      if (ph !== 'green' || this.waitTimer < SIGNAL_REACTION) { this.extraWait = 0; return false; }
      clear = this.intersectionClear(node, true);
    } else {
      if (this.waitTimer < STOP_WAIT) return false;
      clear = this.intersectionClear(node, false);
    }
    if (!clear) {
      this.extraWait += dt;
      if (this.extraWait < MAX_EXTRA_WAIT) return false;
    }
    // the exit lane is full of standing cars: do not park across the box, but do not wait forever either
    if (this.exitJammed(node, false)) {
      this.jamWait += dt;
      if (this.jamWait < BOX_JAM_MAX) return false;
    }
    // oncoming traffic (left turns) and pedestrians on the exit crosswalk: wait, but not forever
    if (this.turnConflict(node, false)) {
      this.turnWait += dt;
      if (!this.turnPed && this.turnWait > LEFT_GIVE_UP && this.goStraight(node)) return false;
      return this.turnWait >= (this.turnPed ? TURN_PED_MAX_WAIT : TURN_MAX_WAIT);
    }
    return true;
  }

  /** Swap the previewed turn for the way straight on, if this stop line has one. */
  private goStraight(from: LaneNode): boolean {
    for (const i of this.lanes.adjacency[from.id] ?? []) {
      const to = this.lanes.nodes[this.lanes.edges[i].to];
      if (!to || Math.abs(angleDiff(from.heading, this.turnLook(from, to).heading)) >= STRAIGHT_ANGLE) continue;
      this.preEdge = i;
      this.preTurn = 0;
      this.turnBlocked = false;
      return true;
    }
    return false;
  }

  /**
   * True while the turn this agent will make from stop line `node` is not safe: a left turn with oncoming traffic
   * about to reach the box, or any turn with a pedestrian on the stretch toward the exit node. Cached for
   * TURN_CHECK_PERIOD (`fresh` forces a new query).
   */
  private turnConflict(node: LaneNode, fresh: boolean): boolean {
    if (this.preFrom !== node.id) return false;
    if (Math.abs(this.preTurn) < 0.25) return false;
    if (!fresh) {
      if (this.turnTimer > 0) return this.turnBlocked;
    }
    this.turnTimer = TURN_CHECK_PERIOD;
    this.turnPed = this.exitPedConflict(node);
    this.turnBlocked = this.turnPed || this.oncomingConflict(node);
    return this.turnBlocked;
  }

  private oncomingConflict(stop: LaneNode): boolean {
    if (this.preTurn > -TURN_MIN) return false; // only left turns cross the oncoming lane
    const dirx = Math.sin(stop.heading);
    const dirz = -Math.cos(stop.heading);
    const cx = stop.pos.x + dirx * INTERSECTION_CENTER_AHEAD;
    const cz = stop.pos.z + dirz * INTERSECTION_CENTER_AHEAD;
    const long = this.extraHalfL();
    this.scratch.x = cx + dirx * (18 + 5 * long);
    this.scratch.z = cz + dirz * (18 + 5 * long);
    const list = this.world.queryCircle(this.scratch, 28 + 6 * long);
    const need = Math.max(LEFT_YIELD_MIN_TTC, LEFT_YIELD_TTC - LEFT_YIELD_RELAX * this.turnWait) + LEFT_YIELD_PER_METRE * long;
    const signalled = this.signalGoverned(stop) && this.lights!.phaseFor(stop.intersectionId!, stop.streetId) === 'green';
    const selfId = this.vehicle.body.id;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.id === selfId) continue;
      if (b.kind !== 'vehicle' && b.kind !== 'cop' && b.kind !== 'player') continue;
      const sp = hyp(b.vel.x, b.vel.z);
      const rx = b.pos.x - cx;
      const rz = b.pos.z - cz;
      const along = rx * dirx + rz * dirz;
      if (along < -4) continue; // already through
      if (Math.abs(rx * -dirz + rz * dirx) > LEFT_YIELD_WIDTH) continue;
      if (sp < 1) {
        // the head of the oncoming queue stands at the same signal (same street, so the same phase): on green it is
        // about to pull away and reaches the box from a standstill
        if (!signalled || along > QUEUE_HEAD_RANGE) continue;
        const d = (b.userData as { driver?: unknown } | undefined)?.driver;
        if (d === null || d === undefined) continue; // parked
      } else if ((b.vel.x * dirx + b.vel.z * dirz) / sp > -0.6) continue; // not coming toward us
      // a car still pulling away keeps accelerating: time to the middle of the box with LAUNCH_ACCEL below LAUNCH_SPEED
      const d0 = Math.max(0, along);
      const ttc = sp < LAUNCH_SPEED
        ? (-sp + Math.sqrt(sp * sp + 2 * LAUNCH_ACCEL * d0)) / LAUNCH_ACCEL
        : d0 / sp;
      if (ttc < need) return true;
    }
    return false;
  }

  /** A pedestrian between the stop line and the exit node of the turn about to be made. */
  private exitPedConflict(stop: LaneNode): boolean {
    const exit = this.lanes.nodes[this.lanes.edges[this.preEdge].to];
    if (!exit) return false;
    const dx = exit.pos.x - stop.pos.x;
    const dz = exit.pos.z - stop.pos.z;
    const d = hyp(dx, dz);
    if (d < 1) return false;
    return this.coneGap(stop.pos, dx / d, dz / d, d + 2, 0) < Infinity;
  }

  /** The next stop line ahead (following single-successor chains) and whether it is currently not green. */
  private signalQueueAhead(): boolean {
    if (!this.lights || this.ignoreStop) return false;
    const t = this.target;
    if (!t) return false;
    if (this.stopAheadFor !== t.id) {
      this.stopAheadFor = t.id;
      this.stopAhead = null;
      let n: LaneNode | undefined = t;
      // real map: look a distance ahead (its connectors are dense); the grid map keeps the six-node look
      const maxM = this.lanes.signalLookAheadM;
      let walked = 0;
      for (let i = 0; i < (maxM !== undefined ? 80 : 6) && n; i++) {
        if (n.stopLine) { this.stopAhead = n; break; }
        const adj: number[] | undefined = this.lanes.adjacency[n.id];
        if (!adj || adj.length !== 1) break;
        const nx: LaneNode | undefined = this.lanes.nodes[this.lanes.edges[adj[0]].to];
        if (maxM !== undefined && nx) { walked += hyp(nx.pos.x - n.pos.x, nx.pos.z - n.pos.z); if (walked > maxM) break; }
        n = nx;
      }
    }
    const s = this.stopAhead;
    if (!s || !this.signalGoverned(s)) return false;
    return this.lights.phaseFor(s.intersectionId!, s.streetId) !== 'green';
  }

  /**
   * A parked car that sits beside, not on, the line from the car to its aim point: a swinging nose (a wide truck
   * coming out of a turn) makes a ray graze it although the car steers away from it, and then it never gets going.
   */
  private clearsPath(o: Body2D, dx: number, dz: number): boolean {
    if ((o.userData as { driver?: unknown } | undefined)?.driver !== null) return false;
    const len = hyp(dx, dz);
    if (len < 1) return false;
    const b = this.vehicle.body;
    const ux = dx / len;
    const uz = dz / len;
    const rx = o.pos.x - b.pos.x;
    const rz = o.pos.z - b.pos.z;
    if (rx * ux + rz * uz < 0) return false;
    const myHalfW = b.shape.kind === 'obb' ? b.shape.halfW : 1;
    // the parked car's extent across the path: its long side if it lies along the path, else its short side
    const extAcross = (dirX: number, dirZ: number): number => {
      if (o.shape.kind === 'obb') {
        const c = Math.abs(Math.cos(o.heading - Math.atan2(dirX, -dirZ)));
        return o.shape.halfW * c + o.shape.halfL * Math.sqrt(1 - c * c);
      }
      return o.shape.kind === 'circle' ? o.shape.r : 1;
    };
    if (Math.abs(rx * -uz + rz * ux) > myHalfW + extAcross(ux, uz) + PARKED_PATH_MARGIN) return true;
    // a long vehicle that swung wide of its lane in a turn aims its ray at the kerb row: a parked car that the vehicle
    // would clear were it on the lane line is no obstacle (it steers back onto the line as it rolls)
    const prev = this.prevId ? this.lanes.nodes[this.prevId] : null;
    const tgt = this.target;
    if (!prev || !tgt) return false;
    const lx0 = tgt.pos.x - prev.pos.x;
    const lz0 = tgt.pos.z - prev.pos.z;
    const ll = hyp(lx0, lz0);
    if (ll < 2) return false;
    const lx = lx0 / ll;
    const lz = lz0 / ll;
    const mine = Math.abs((b.pos.x - prev.pos.x) * -lz + (b.pos.z - prev.pos.z) * lx);
    if (mine > LANE_RECOVER_MAX) return false;
    const ox = o.pos.x - prev.pos.x;
    const oz = o.pos.z - prev.pos.z;
    return Math.abs(ox * -lz + oz * lx) > myHalfW + extAcross(lx, lz) + PARKED_PATH_MARGIN;
  }

  /**
   * Cross traffic that would reach this car's spot within BOX_GAP_TTC: moving cross cars by their arrival time, and (once our
   * phase is red, i.e. theirs is green) cars standing within QUEUE_HEAD_RANGE that are about to launch from rest.
   */
  private crossConflict(prev: LaneNode): boolean {
    const b0 = this.vehicle.body;
    const fx = Math.sin(b0.heading), fz = -Math.cos(b0.heading);
    const list = this.world.queryCircle(b0.pos, 30);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.id === b0.id || (b.kind !== 'vehicle' && b.kind !== 'cop' && b.kind !== 'player')) continue;
      if ((b.userData as { driver?: unknown } | undefined)?.driver === null) continue; // parked
      const dx = Math.sin(b.heading), dz = -Math.cos(b.heading);
      if (Math.abs(dx * fx + dz * fz) > 0.6) continue; // along our street, not across it
      const rx = b0.pos.x - b.pos.x, rz = b0.pos.z - b.pos.z;
      const along = rx * dx + rz * dz;
      if (along < -3) continue; // already past our spot
      if (Math.abs(rx * -dz + rz * dx) > 4.5) continue;
      const sp = hyp(b.vel.x, b.vel.z);
      let ttc: number;
      // a car standing still is not a hazard (it may be blocked by us, and waiting on it would lock the box); one that has
      // started to roll is, and a car still pulling away keeps accelerating
      if (sp < CROSS_MIN_SPEED) continue;
      const d0 = Math.max(0, along);
      ttc = sp < LAUNCH_SPEED ? (-sp + Math.sqrt(sp * sp + 2 * LAUNCH_ACCEL * d0)) / LAUNCH_ACCEL : d0 / sp;
      if (ttc < BOX_GAP_TTC) return true;
    }
    return false;
  }

  /** Another car heading into the same exit lane that gets there first (or ties and wins the id hash), not one just ahead of us in our own path. */
  private mergeConflict(exit: LaneNode, speed: number, fx: number, fz: number): boolean {
    const b0 = this.vehicle.body;
    const dm = dist(b0.pos, exit.pos);
    if (dm > MERGE_RANGE) return false;
    const ex = Math.sin(exit.heading), ez = -Math.cos(exit.heading);
    const tMe = dm / Math.max(1, Math.abs(speed));
    const list = this.world.queryCircle(exit.pos, MERGE_RANGE + 6);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.id === b0.id || (b.kind !== 'vehicle' && b.kind !== 'cop' && b.kind !== 'player')) continue;
      if ((b.userData as { driver?: unknown } | undefined)?.driver === null) continue;
      const sp = hyp(b.vel.x, b.vel.z);
      if (sp < 2) continue;
      const bx = b.vel.x / sp, bz = b.vel.z / sp;
      if (bx * ex + bz * ez < 0.35) continue; // not going our way
      const rx = b.pos.x - exit.pos.x, rz = b.pos.z - exit.pos.z;
      if (rx * ex + rz * ez > 2) continue; // already in the exit lane ahead of the node
      if (Math.abs(rx * -ez + rz * ex) > 7) continue;
      // ahead of us in our own path: plain car following, not a merge
      const ax = b.pos.x - b0.pos.x, az = b.pos.z - b0.pos.z;
      if (ax * fx + az * fz > 0 && Math.abs(ax * -fz + az * fx) < 2.6) continue;
      const tB = hyp(rx, rz) / sp;
      if (tB < tMe - MERGE_TIE_S) return true;
      if (Math.abs(tB - tMe) <= MERGE_TIE_S && Rng.hash(this.vehicle.id) > Rng.hash(b.id)) return true;
    }
    return false;
  }

  /** Past a stop line and still within the box of that intersection. */
  private inBox(): boolean {
    const prev = this.prevId ? this.lanes.nodes[this.prevId] : undefined;
    if (!prev || !prev.stopLine) return false;
    return dist(this.vehicle.body.pos, prev.pos) < BOX_RADIUS;
  }

  /**
   * Blocked by a standing car while inside the box: should this car be the one to back out? A left turn gives way to
   * a car crossing its path; otherwise (and for equal rank) the lower vehicle-id hash gives way, so exactly one of two
   * mutually blocked cars yields. Straight-through cars only yield after a longer wait.
   */
  private boxYield(blocker: Body2D, node: LaneNode): boolean {
    if (this.ignoreStop || !this.inBox()) return false;
    if (blocker.kind !== 'vehicle' && blocker.kind !== 'cop' && blocker.kind !== 'player') return false;
    if (hyp(blocker.vel.x, blocker.vel.z) > 0.5) return false;
    // something is right behind: backing would only trade one wedge for another
    const b = this.vehicle.body;
    const behind = this.world.raycast(b.pos, { x: -Math.sin(b.heading), z: Math.cos(b.heading) }, 3, b.id);
    if (behind) return false;
    const crossing = Math.abs(angleDiff(b.heading, blocker.heading)) > BOX_CROSS_ANGLE;
    const leftTurn = this.legTurn < -TURN_MIN;
    const myHash = Rng.hash(this.vehicle.id);
    const theirHash = Rng.hash(blocker.id);
    if (crossing && leftTurn) return true;
    if (this.blockedTime < BOX_YIELD_AFTER_STRAIGHT) return false;
    void node;
    return myHash < theirHash;
  }

  /**
   * Is the exit lane of the turn about to be made from stop line `node` jammed by standing traffic close behind the
   * box? Entering would park the car across the intersection. Cached for BOX_JAM_CHECK_PERIOD.
   */
  private exitJammed(node: LaneNode, fresh: boolean): boolean {
    if (this.ignoreStop || this.preFrom !== node.id) return false;
    if (!fresh && this.jamTimer > 0) return this.jamBlocked;
    this.jamTimer = BOX_JAM_CHECK_PERIOD;
    this.jamBlocked = false;
    const exit = this.lanes.nodes[this.lanes.edges[this.preEdge].to];
    if (!exit) return false;
    const dirx = Math.sin(exit.heading);
    const dirz = -Math.cos(exit.heading);
    const c = this.scratch;
    c.x = exit.pos.x + dirx * BOX_EXIT_LOOKAHEAD * 0.5;
    c.z = exit.pos.z + dirz * BOX_EXIT_LOOKAHEAD * 0.5;
    const list = this.world.queryCircle(c, BOX_EXIT_LOOKAHEAD * 0.5 + BOX_EXIT_LATERAL);
    const selfId = this.vehicle.body.id;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o.id === selfId || (o.kind !== 'vehicle' && o.kind !== 'cop' && o.kind !== 'player')) continue;
      if (hyp(o.vel.x, o.vel.z) > BOX_JAM_SPEED) continue;
      const d = (o.userData as { driver?: unknown } | undefined)?.driver;
      if (d === null || d === undefined) continue; // parked: passed, not queued
      const rx = o.pos.x - exit.pos.x;
      const rz = o.pos.z - exit.pos.z;
      const along = rx * dirx + rz * dirz;
      if (along < -1 || along > BOX_EXIT_LOOKAHEAD) continue;
      if (Math.abs(rx * -dirz + rz * dirx) > BOX_EXIT_LATERAL) continue;
      this.jamBlocked = true;
      break;
    }
    return this.jamBlocked;
  }

  private noteQueued(): void {
    this.stuckTime = 0;
    this.blockedTime = 0;
    this.hornClock = 0;
  }

  // ------------------------------------------------------------------ pedestrians

  /** Distance to the nearest pedestrian in the lane ahead (crosswalk or jaywalker), or Infinity. */
  /** A pedestrian touching or hugging the body: a car starting off would sweep it over. */
  private pedBesideBody(fx: number, fz: number): boolean {
    const b = this.vehicle.body;
    this.pedFlankMoving = false;
    const halfL = b.shape.kind === 'obb' ? b.shape.halfL : 2.2;
    const halfW = b.shape.kind === 'obb' ? b.shape.halfW : 1;
    // a car pulling out of a turn swings its tail out as it yaws (about halfL * sin(yaw) beyond the body): the walker beside the
    // rear quarter is inside that sweep, not beside the body
    const swing = Math.abs(this.legTurn) > TURN_MIN || Math.abs(this.preTurn) > TURN_MIN ? halfL * FLANK_TAIL_SWING : 0;
    const list = this.world.queryCircle(b.pos, halfL + FLANK_PED_MARGIN + halfW + swing);
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o.kind !== 'ped' && o.kind !== 'player') continue;
      const rx = o.pos.x - b.pos.x;
      const rz = o.pos.z - b.pos.z;
      const along = rx * fx + rz * fz;
      if (along < -(halfL + FLANK_PED_MARGIN) || along > halfL + FLANK_PED_MARGIN) continue;
      if (Math.abs(rx * -fz + rz * fx) <= halfW + FLANK_PED_MARGIN + swing) {
        if (hyp(o.vel.x, o.vel.z) > 0.4) this.pedFlankMoving = true;
        return true;
      }
    }
    return false;
  }

  /** Metres by which this body's half length exceeds a sedan's (0 for cars). */
  private extraHalfL(): number {
    const sh = this.vehicle.body.shape;
    return sh.kind === 'obb' ? Math.max(0, sh.halfL - SEDAN_HALF_L) : 0;
  }

  /** Point `ahead` metres along the lane path from the car: through `node`, then the single successors, ending at a stop line or a fork. */
  private pursuitPoint(node: LaneNode, ahead: number): Vec2 {
    const out = this.scratch2;
    let px = this.vehicle.body.pos.x, pz = this.vehicle.body.pos.z;
    let n: LaneNode = node;
    let left = ahead;
    for (let i = 0; i < 24; i++) {
      const seg = hyp(n.pos.x - px, n.pos.z - pz);
      if (seg >= left) {
        const t = left / Math.max(seg, 1e-6);
        out.x = px + (n.pos.x - px) * t; out.z = pz + (n.pos.z - pz) * t;
        return out;
      }
      left -= seg; px = n.pos.x; pz = n.pos.z;
      if (n.stopLine && !this.ignoreStop) break;
      const adj: number[] | undefined = this.lanes.adjacency[n.id];
      if (!adj || adj.length !== 1) break;
      const nx: LaneNode | undefined = this.lanes.nodes[this.lanes.edges[adj[0]].to];
      if (!nx) break;
      n = nx;
    }
    out.x = px; out.z = pz;
    return out;
  }

  private scanPeds(fx: number, fz: number, speed: number, minReach = 0): number {
    const reach = Math.max(minReach, 7 + Math.max(0, speed) * 1.2);
    return this.coneGap(this.vehicle.body.pos, fx, fz, reach, 0.5, speed);
  }

  /** Distance along (fx, fz) from `origin` to the nearest pedestrian within PED_LATERAL of that line, or Infinity. */
  private coneGap(origin: Vec2, fx: number, fz: number, reach: number, minAlong: number, carSpeed = 0): number {
    const c = this.scratch;
    c.x = origin.x + fx * reach * 0.5;
    c.z = origin.z + fz * reach * 0.5;
    const list = this.world.queryCircle(c, reach * 0.5 + PED_LATERAL);
    let best = Infinity;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.kind !== 'ped' && b.kind !== 'player') continue;
      const rx = b.pos.x - origin.x;
      const rz = b.pos.z - origin.z;
      const along = rx * fx + rz * fz;
      if (along < minAlong || along > reach) continue;
      const sl = rx * -fz + rz * fx;
      let lateral = Math.abs(sl);
      if (lateral > PED_LATERAL) {
        // a running or fleeing pedestrian beside the lane: where will it be when the car gets there?
        const pv = hyp(b.vel.x, b.vel.z);
        // CARFINISH: real map only, a WALKER 2.4 to 5 m beside the line who is heading toward it counts too (a car leaving a turn at 7 m/s met one on the exit crosswalk
        // that the cone only saw 2 m before it: the narrower cars of CARSIZE2 changed the timing of an old near miss)
        const walker = this.lanes.signalLookAheadM !== undefined && pv >= WALK_PED_SPEED && lateral <= WALK_PED_LATERAL;
        if (!walker && (pv < RUN_PED_SPEED || lateral > RUN_PED_LATERAL)) continue;
        const tArr = Math.max(0, along - 2) / Math.max(2, carSpeed) + RUN_PED_LOOKAHEAD;
        lateral = Math.abs(sl + (b.vel.x * -fz + b.vel.z * fx) * tArr);
        if (lateral > PED_LATERAL) continue;
      }
      if (along < best) best = along;
    }
    return best;
  }

  // ------------------------------------------------------------------ overtaking / backing

  /** How long (s) the car ahead has stood on the same spot while in our way. Our own backing up does not start it again; its moving on by a metre does. */
  private noteStanding(b: Body2D, dt: number): void {
    if (b === this.standBody && hyp(b.pos.x - this.standX, b.pos.z - this.standZ) < 1) { this.standTime += dt; return; }
    this.standBody = b;
    this.standTime = 0;
    this.standX = b.pos.x;
    this.standZ = b.pos.z;
  }

  private tryOvertake(blocker: Body2D, fx: number, fz: number, rx: number, rz: number, node: LaneNode): void {
    if (!this.canOvertake || this.passBody || this.state !== 'driving') return;
    // a red light ahead means a queue to wait in, but a car parked in the way is no queue
    if ((blocker.userData as { driver?: unknown } | undefined)?.driver !== null && this.lights && this.signalQueueAhead()) { this.blockedTime = 0; this.standTime = 0; return; }
    const sp = hyp(blocker.vel.x, blocker.vel.z);
    if (sp > PASS_BLOCKER_MAX_SPEED || PASSING.has(blocker)) return;
    const parked = (blocker.userData as { driver?: unknown } | undefined)?.driver === null;
    const driver = (blocker.userData as { driver?: unknown } | undefined)?.driver;
    const player = blocker.kind === 'player' || driver === 'player';
    // a stationary player is never waited on: re-plan around them well inside 3 s
    const wait = parked ? OVERTAKE_PARKED_AFTER : player ? OVERTAKE_PLAYER_AFTER : driver === 'traffic' || driver === 'cop' ? OVERTAKE_DRIVEN_AFTER : OVERTAKE_STALLED_AFTER;
    // a stuck car backs up well before this and starts its own clock again: what counts is how long the other one has stood on its spot
    if ((wait === OVERTAKE_DRIVEN_AFTER ? this.standTime : this.blockedTime) < wait) return;
    // no passing right before a stop line (a queue) or while the target is one we must stop at
    const pos = this.vehicle.body.pos;
    if (node.stopLine && dist(pos, node.pos) < 24) return;
    if (Math.abs(angleDiff(this.vehicle.body.heading, node.heading)) > PASS_ALIGN) return;
    // adjacent lane clear for a car length and a bit. Looked along the lane, not along the nose: a car a few degrees off saw the far kerb's cars in it
    fx = Math.sin(node.heading);
    fz = -Math.cos(node.heading);
    rx = -fz;
    rz = fx;
    const from = { x: pos.x - rx * OVERTAKE_SHIFT, z: pos.z - rz * OVERTAKE_SHIFT };
    const dir = { x: fx, z: fz };
    for (let i = 0; i < PASS_LANE_LINES.length; i++) {
      const o = { x: pos.x - rx * PASS_LANE_LINES[i], z: pos.z - rz * PASS_LANE_LINES[i] };
      if (this.world.raycast(o, dir, OVERTAKE_CLEAR_LEN, this.vehicle.body.id)) return;
    }
    // nobody close behind in the passing lane (the car queued behind us may be starting its own pass)
    const back = { x: -fx, z: -fz };
    if (this.world.raycast(from, back, PASS_REAR_CLEAR, this.vehicle.body.id)) return;
    const ahead = { x: from.x + fx * 8, z: from.z + fz * 8 };
    const near = this.world.queryCircle(ahead, 3);
    for (let i = 0; i < near.length; i++) {
      const b = near[i];
      if (b.id === this.vehicle.body.id || b === blocker) continue;
      if (b.kind === 'vehicle' || b.kind === 'cop' || b.kind === 'player' || b.kind === 'ped') return;
    }
    this.startPass(blocker);
    this.blockedTime = 0;
  }

  private beginBacking(): void {
    this.state = 'backing';
    this.released = null;
    this.goLatch = null; // the yellow/green that committed this car to the box may be over by the time it comes forward again: re-read the signal
    this.backStartX = this.vehicle.body.pos.x;
    this.backStartZ = this.vehicle.body.pos.z;
    this.backTime = 0;
    this.endPass();
  }

  /** Reverse about BACK_DISTANCE metres, then resume. */
  private back(dt: number): void {
    const v = this.vehicle;
    this.backTime += dt;
    const moved = hyp(v.body.pos.x - this.backStartX, v.body.pos.z - this.backStartZ);
    const bx = -Math.sin(v.body.heading);
    const bz = Math.cos(v.body.heading);
    const behind = this.world.raycast(v.body.pos, { x: bx, z: bz }, 2.8, v.body.id);
    if (moved >= BACK_DISTANCE || this.backTime >= BACK_MAX_TIME || behind) {
      this.state = 'driving';
      this.stuckTime = 0;
      this.blockedTime = 0;
      this.hold();
      if (this.resyncAfterBack) { this.resyncAfterBack = false; this.resync(); }
      this.backSteer = 0;
      return;
    }
    const inp = this.input;
    inp.throttle = -0.6;
    inp.steer = this.backSteer;
    inp.brake = false;
    inp.handbrake = false;
    inp.horn = false;
    v.setInput(inp);
  }

  // ------------------------------------------------------------------ misc

  private cruise(node: LaneNode): number {
    if (this.fixedCruise !== undefined) return this.fixedCruise;
    const base = this.speedForStreet ? this.speedForStreet(node.streetId) : DEFAULT_CRUISE;
    return base * this.driverMul;
  }

  private hold(): void {
    const inp = this.input;
    inp.throttle = 0;
    inp.steer = 0;
    inp.brake = true;
    inp.handbrake = false;
    inp.horn = false;
    this.vehicle.setInput(inp);
  }

  /**
   * True when nobody is crossing the intersection ahead of a stop line. Stop signs also wait for anybody parked in
   * the middle; signals only for moving cross traffic (a red-runner), so a stalled car cannot lock up the grid.
   */
  private intersectionClear(stop: LaneNode, movingOnly: boolean): boolean {
    const cx = stop.pos.x + Math.sin(stop.heading) * INTERSECTION_CENTER_AHEAD;
    const cz = stop.pos.z - Math.cos(stop.heading) * INTERSECTION_CENTER_AHEAD;
    this.scratch.x = cx;
    this.scratch.z = cz;
    const list = this.world.queryCircle(this.scratch, INTERSECTION_RADIUS);
    const selfId = this.vehicle.body.id;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.id === selfId) continue;
      if (b.kind !== 'vehicle' && b.kind !== 'cop' && b.kind !== 'player') continue;
      const sp = hyp(b.vel.x, b.vel.z);
      if (movingOnly) {
        if (sp > 2) {
          // moving across our path (not along it)
          const align = Math.abs(Math.sin(b.heading) * Math.sin(stop.heading) + Math.cos(b.heading) * Math.cos(stop.heading));
          if (align < 0.6) return false;
        }
        continue;
      }
      const near = hyp(b.pos.x - cx, b.pos.z - cz) < 5;
      if (sp > 0.5 || near) return false;
    }
    return true;
  }

  /**
   * The node that shows how far the lane turns after `from`: `to` itself, or, when `to` is less than TURN_LOOK m away and has a single
   * successor (a curved connector sampled every few metres, as on the real map), the node TURN_LOOK m along that chain. A connector
   * that is one edge from the stop line to the exit lane (the grid) is returned unchanged, so the grid behaves exactly as before.
   */
  private turnLook(from: LaneNode, to: LaneNode): LaneNode {
    let n = to;
    for (let g = 0; g < 8 && dist(from.pos, n.pos) < TURN_LOOK; g++) {
      const adj = this.lanes.adjacency[n.id];
      if (!adj || adj.length !== 1) break;
      const next = this.lanes.nodes[this.lanes.edges[adj[0]].to];
      if (!next || next.stopLine) break;
      n = next;
    }
    return n;
  }

  /** Decide the turn to make at stop line `from` before reaching it, so a left turn can yield and every turn can slow. */
  private previewTurn(from: LaneNode): void {
    if (this.preFrom === from.id) return;
    const adj = this.lanes.adjacency[from.id];
    if (!adj || adj.length === 0) { this.preFrom = null; return; }
    this.preEdge = this.chooseEdge(from, adj);
    this.preFrom = from.id;
    const to = this.lanes.nodes[this.lanes.edges[this.preEdge].to];
    this.preTurn = to ? angleDiff(from.heading, this.turnLook(from, to).heading) : 0;
    this.turnTimer = 0;
    this.turnBlocked = false;
  }

  private chooseEdge(from: LaneNode, adj: number[]): number {
    if (adj.length === 1) return adj[0];
    adj = this.edgesItCanTurn(from, adj);
    if (adj.length === 1) return adj[0];
    if (this.goal) return this.bestEdgeToGoal(adj, this.goal);
    return this.weightedEdge(from, adj);
  }

  /**
   * The successors this vehicle can actually drive: a turn whose arc (chord from the stop line to the first node of the new
   * lane, over the turn angle) is tighter than the vehicle's smallest turning circle is dropped when anything else is left.
   * A 12.5 m bus (circle ~13.7 m) cannot make a 90 degree turn in a 14 m box (needs ~9 m): it ends 3-4 m wide of the lane,
   * beside the kerb, behind a parked car, and sits there (traffic-5min seeds 7 and 21).
   */
  private edgesItCanTurn(from: LaneNode, adj: number[]): number[] {
    const spec = this.vehicle.spec;
    if (spec.length > STRAIGHT_ONLY_OVER) {
      const ahead = adj.filter((i) => { const to = this.lanes.nodes[this.lanes.edges[i].to]; return !!to && Math.abs(angleDiff(from.heading, this.turnLook(from, to).heading)) < TURN_MIN; });
      if (ahead.length > 0) return ahead;
    }
    const minR = (TURN_WHEELBASE_SHARE * spec.length) / Math.tan(spec.maxSteer);
    if (minR <= TURN_RADIUS_FREE) return adj;
    const ok: number[] = [];
    for (let i = 0; i < adj.length; i++) {
      const to = this.lanes.nodes[this.lanes.edges[adj[i]].to];
      if (!to) { ok.push(adj[i]); continue; }
      const end = this.turnLook(from, to);
      const turn = Math.abs(angleDiff(from.heading, end.heading));
      if (turn < TURN_MIN) { ok.push(adj[i]); continue; }
      const need = dist(from.pos, end.pos) / (2 * Math.sin(Math.min(turn, Math.PI - 0.1) / 2));
      if (minR <= need * TURN_RADIUS_SLACK) ok.push(adj[i]);
    }
    return ok.length > 0 ? ok : adj;
  }

  /** Choose the next target among the successors of `from` (never anything else, so edges are never reversed). */
  private pickNext(from: LaneNode): boolean {
    const adj = this.lanes.adjacency[from.id];
    if (!adj || adj.length === 0) return false;
    const edgeIdx = this.preFrom === from.id ? this.preEdge : this.chooseEdge(from, adj);
    this.preFrom = null;
    const e = this.lanes.edges[edgeIdx];
    const to = this.lanes.nodes[e.to];
    this.legTurn = to ? angleDiff(from.heading, this.turnLook(from, to).heading) : 0;
    this.prevId = from.id;
    this.targetId = e.to;
    this.stopLatch = null;
    this.released = null;
    return true;
  }

  /** Random successor, weighted toward going straight. */
  private weightedEdge(from: LaneNode, adj: number[]): number {
    let total = 0;
    const w: number[] = [];
    for (let i = 0; i < adj.length; i++) {
      const n = this.lanes.nodes[this.lanes.edges[adj[i]].to];
      const wi = Math.abs(angleDiff(from.heading, n.heading)) < STRAIGHT_ANGLE ? STRAIGHT_WEIGHT : 1;
      w.push(wi);
      total += wi;
    }
    let r = this.rng.next() * total;
    for (let i = 0; i < adj.length; i++) {
      r -= w[i];
      if (r < 0) return adj[i];
    }
    return adj[adj.length - 1];
  }

  private bestEdgeToGoal(adj: number[], goal: Vec2): number {
    let best = adj[0];
    let bestD = Infinity;
    for (let i = 0; i < adj.length; i++) {
      let n = this.lanes.nodes[this.lanes.edges[adj[i]].to];
      // follow single-successor chains so that we judge the branch by where it leads
      for (let s = 0; s < 10; s++) {
        const a2 = this.lanes.adjacency[n.id];
        if (!a2 || a2.length !== 1) break;
        n = this.lanes.nodes[this.lanes.edges[a2[0]].to];
      }
      const d = dist(n.pos, goal);
      if (d < bestD) { bestD = d; best = adj[i]; }
    }
    return best;
  }
}

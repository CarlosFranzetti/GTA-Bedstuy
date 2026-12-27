/**
 * TRAFFIC3: one small direct test per root cause found in the many-seed runs (docs/swarm/tasks/TRAFFIC3.md).
 */
import { describe, expect, it } from 'vitest';
import { EventBus } from '@/core/Events';
import { Rng } from '@/core/Rng';
import { TrafficAgent } from '@/entities/TrafficAgent';
import type { SignalLights } from '@/game/TrafficLights';
import { World2D } from '@/physics/World2D';
import type { LaneGraph, LaneNode, VehicleType } from '@/world/types';
import { DT, Sim, makeVehicle } from './harness';

/** A straight northbound (-z) lane, a node every 5 m from z = 0; `stopAt` makes that node a stop line. */
function straight(n: number, stopAt = -1, gap = 5): LaneGraph {
  const g = { nodes: {}, edges: [], adjacency: {} } as unknown as LaneGraph;
  for (let i = 0; i < n; i++) {
    g.nodes[`n${i}`] = { id: `n${i}`, pos: { x: 0, z: -gap * i }, heading: 0, streetId: 's', ...(i === stopAt ? { stopLine: true, intersectionId: 'x' } : {}) } as LaneNode;
    g.adjacency[`n${i}`] = [];
    if (i > 0) { g.adjacency[`n${i - 1}`].push(g.edges.length); g.edges.push({ from: `n${i - 1}`, to: `n${i}`, length: gap } as never); }
  }
  return g;
}

function setup(g: LaneGraph, type: VehicleType, x: number, z: number, lights?: SignalLights) {
  const sim = new Sim(new World2D(12));
  const v = makeVehicle(type, x, z, 0, new EventBus(), 'v');
  v.driver = 'traffic';
  sim.add(v);
  const agent = new TrafficAgent(v, g, sim.world, new Rng(1), { cruiseSpeed: 11, lights });
  const run = (seconds: number, each?: () => void) => { for (let i = 0; i < 60 * seconds; i++) { agent.update(DT); sim.step(DT); each?.(); } };
  return { sim, v, agent, run };
}
const set = (o: object, k: string, val: unknown): void => { (o as unknown as Record<string, unknown>)[k] = val; };

describe('a lane node missed wide', () => {
  it('the car takes the next node instead of circling the one it cannot reach', () => {
    const { v, agent, run } = setup(straight(40), 'pickup', 4.5, -20);
    set(agent, 'targetId', 'n4'); // abreast of the car, 4.5 m to its side: inside its turning circle
    set(agent, 'prevId', 'n3');
    run(15);
    expect(v.body.pos.z).toBeLessThan(-80);
    expect(Math.abs(v.body.pos.x)).toBeLessThan(1.5);
  });
});

describe('no pass is started by a car that is not lined up with its lane', () => {
  const blocker = { id: 'b', kind: 'vehicle', shape: { kind: 'obb', halfW: 0.9, halfL: 2.3 }, pos: { x: 0, z: -40 }, vel: { x: 0, z: 0 }, heading: 0, userData: { driver: null } };
  const attempt = (heading: number): boolean => {
    const { v, agent } = setup(straight(40), 'sedan', 0, -30);
    v.body.heading = heading;
    set(agent, 'blockedTime', 5);
    (agent as unknown as { tryOvertake(...a: unknown[]): void }).tryOvertake(blocker, Math.sin(heading), -Math.cos(heading), Math.cos(heading), Math.sin(heading), agent.target);
    return agent.isOvertaking;
  };
  it('lined up: it passes the parked car', () => expect(attempt(0)).toBe(true));
  it('mid turn (0.8 rad off the lane): it does not', () => expect(attempt(-0.8)).toBe(false));
});

describe('a long vehicle stops with its nose at the stop line', () => {
  const red = { hasSignal: () => true, phaseFor: () => 'red', phaseTimeLeft: () => 10, walkFor: () => false, walkStateFor: () => 'dont', secondsUntilGreen: () => 10, update: () => {} } as unknown as SignalLights;
  for (const type of ['bus', 'boxtruck', 'sedan'] as const) {
    it(`${type}: nose no more than 2.5 m past the line, and it still stops near it`, () => {
      const { v, agent, run } = setup(straight(16, 8, 12), type, 0, -30, red); // nodes 12 m apart as on the grid, the line at z = -96
      set(agent, 'targetId', 'n3'); set(agent, 'prevId', 'n2');
      run(30);
      const nose = v.body.pos.z - v.spec.length / 2;
      expect(Math.abs(v.speed)).toBeLessThan(0.3);
      expect(nose).toBeGreaterThan(-98.5);
      expect(v.body.pos.z).toBeLessThan(-82);
    });
  }
  it('at a stop sign the bus waits, then goes on and passes the line', () => {
    const { v, agent, run } = setup(straight(30, 8, 12), 'bus', 0, -30);
    set(agent, 'targetId', 'n3'); set(agent, 'prevId', 'n2');
    run(40);
    expect(v.body.pos.z).toBeLessThan(-140);
  });
});

describe('a yellow that was given up on', () => {
  it('a car that latched "go" but can still stop when the light is red stops', () => {
    let phase: 'yellow' | 'red' = 'red';
    const lights = { hasSignal: () => true, phaseFor: () => phase, phaseTimeLeft: () => 1, walkFor: () => false, walkStateFor: () => 'dont', secondsUntilGreen: () => 10, update: () => {} } as unknown as SignalLights;
    const { v, agent, run } = setup(straight(40, 20), 'sedan', 0, -60, lights); // 40 m short of the line
    set(agent, 'targetId', 'n13'); set(agent, 'prevId', 'n12'); set(agent, 'goLatch', 'n20');
    v.body.vel = { x: 0, z: -9 };
    run(20);
    expect(v.body.pos.z).toBeGreaterThan(-101);
  });
});

describe('a queue is not a row of stalled cars', () => {
  const queued = (driver: 'traffic' | 'player' | null, waited: number): boolean => {
    const { agent } = setup(straight(40), 'sedan', 0, -30);
    const blocker = { id: 'b', kind: 'vehicle', shape: { kind: 'obb', halfW: 0.9, halfL: 2.3 }, pos: { x: 0, z: -40 }, vel: { x: 0, z: 0 }, heading: 0, userData: { driver } };
    set(agent, 'blockedTime', waited); set(agent, 'standTime', waited);
    (agent as unknown as { tryOvertake(...a: unknown[]): void }).tryOvertake(blocker, 0, -1, 1, 0, agent.target);
    return agent.isOvertaking;
  };
  it('a car with a driver that has stood 4 s is waited for', () => expect(queued('traffic', 4)).toBe(false));
  it('one that has stood a very long time is passed', () => expect(queued('traffic', 14)).toBe(true));
  it('a parked or empty car is passed at once', () => expect(queued(null, 1)).toBe(true));
});

describe('a car parked in the way while the light ahead is red', () => {
  const parked = (x: number, z: number) => ({ id: 'p', kind: 'vehicle', shape: { kind: 'obb', halfW: 1.06, halfL: 2.85 }, pos: { x, z }, vel: { x: 0, z: 0 }, heading: Math.PI, userData: { driver: null } });
  it('a parked car is passed while the light ahead is red', () => {
    const red = { hasSignal: () => true, phaseFor: () => 'red', phaseTimeLeft: () => 10, update: () => {} } as unknown as SignalLights;
    const { agent } = setup(straight(16, 8, 12), 'sedan', 0, -20, red);
    set(agent, 'targetId', 'n3'); set(agent, 'prevId', 'n2'); set(agent, 'blockedTime', 2);
    (agent as unknown as { tryOvertake(...a: unknown[]): void }).tryOvertake(parked(0, -30), 0, -1, 1, 0, agent.target);
    expect(agent.isOvertaking).toBe(true);
  });
});

describe('the room to pass is looked for along the lane, not along the nose', () => {
  it('a car pointing 4 degrees left still sees that the passing lane is free of the far kerb', () => {
    const { sim, v, agent } = setup(straight(16, -1, 12), 'sedan', 0, -20);
    const far = makeVehicle('sedan', -6.5, -55, 0, new EventBus(), 'far'); far.driver = null; sim.add(far);
    v.body.heading = -0.07;
    set(agent, 'targetId', 'n3'); set(agent, 'prevId', 'n2'); set(agent, 'blockedTime', 2);
    const b = { id: 'p', kind: 'vehicle', shape: { kind: 'obb', halfW: 0.9, halfL: 2.3 }, pos: { x: 0.3, z: -28 }, vel: { x: 0, z: 0 }, heading: 0, userData: { driver: null } };
    (agent as unknown as { tryOvertake(...a: unknown[]): void }).tryOvertake(b, -Math.sin(0.07), -Math.cos(0.07), Math.cos(0.07), -Math.sin(0.07), agent.target);
    expect(agent.isOvertaking).toBe(true);
  });
});

describe('wedged behind the corner of a parked car with no way to pass', () => {
  for (const type of ['sedan', 'bus'] as const) {
    it(`${type}: backs off with the wheel turned and gets by`, () => {
      const sim = new Sim(new World2D(12));
      const v = makeVehicle(type, 0, -10, 0, new EventBus(), 'v'); v.driver = 'traffic'; sim.add(v);
      const p = makeVehicle('sedan', v.spec.width / 2 + 0.6, -34, 0, new EventBus(), 'p'); p.driver = null; sim.add(p);
      const agent = new TrafficAgent(v, straight(30, -1, 12), sim.world, new Rng(1), { cruiseSpeed: 8, overtake: false });
      for (let i = 0; i < 60 * 45; i++) { agent.update(DT); sim.step(DT); }
      expect(v.body.pos.z).toBeLessThan(-60);
    });
  }
});

describe('time spent queued at a red is not time spent stuck behind a stalled car', () => {
  it('on the green, the car ahead that has not rolled yet is not passed', () => {
    let phase = 'red';
    const lights = { hasSignal: () => true, phaseFor: () => phase, phaseTimeLeft: () => 10, update: () => {} } as unknown as SignalLights;
    const { agent } = setup(straight(16, 8, 12), 'sedan', 0, -20, lights);
    set(agent, 'targetId', 'n3'); set(agent, 'prevId', 'n2'); set(agent, 'blockedTime', 30);
    const b = { id: 'b', kind: 'vehicle', shape: { kind: 'obb', halfW: 0.9, halfL: 2.3 }, pos: { x: 0, z: -30 }, vel: { x: 0, z: 0 }, heading: 0, userData: { driver: 'traffic' } };
    const tryPass = () => (agent as unknown as { tryOvertake(...a: unknown[]): void }).tryOvertake(b, 0, -1, 1, 0, agent.target);
    tryPass(); // on the red
    phase = 'green';
    tryPass();
    expect(agent.isOvertaking).toBe(false);
  });
});

describe('a longer vehicle asks a longer gap before turning left', () => {
  // a northbound stop line at z = 0; oncoming traffic comes south, 55 m beyond the middle of the box, at 12 m/s (4.6 s away)
  const blocked = (type: VehicleType): boolean => {
    const { sim, agent } = setup(straight(4), type, 0, 2);
    const other = makeVehicle('sedan', -4, -62, Math.PI, new EventBus(), 'on'); other.driver = 'traffic'; other.body.vel = { x: 0, z: 12 }; sim.add(other);
    set(agent, 'preTurn', -1.57);
    return (agent as unknown as { oncomingConflict(n: unknown): boolean }).oncomingConflict({ id: 's', pos: { x: 0, z: 0 }, heading: 0, stopLine: true, streetId: 's' });
  };
  it('a sedan goes', () => expect(blocked('sedan')).toBe(false));
  it('a bus waits', () => expect(blocked('bus')).toBe(true));
});

describe('a left turn that never gets its gap', () => {
  it('after a while the car goes straight on instead of holding the queue for another cycle', () => {
    // a stop line with two ways on: straight (n-nodes) and left (w-nodes); a stream of oncoming cars never lets up
    const g = straight(20, 4, 12);
    for (let i = 0; i < 6; i++) {
      g.nodes[`w${i}`] = { id: `w${i}`, pos: { x: -12 * (i + 1), z: -56 }, heading: -Math.PI / 2, streetId: 'w' } as LaneNode;
      g.adjacency[`w${i}`] = [];
      g.adjacency[i ? `w${i - 1}` : 'n4'].push(g.edges.length); g.edges.push({ from: i ? `w${i - 1}` : 'n4', to: `w${i}`, length: 12 } as never);
    }
    const { v, agent } = setup(g, 'sedan', 0, -30);
    set(agent, 'targetId', 'n4'); set(agent, 'prevId', 'n3');
    const a = agent as unknown as Record<string, unknown> & { oncomingConflict: () => boolean; previewTurn(n: LaneNode): void };
    set(a, 'preFrom', 'n4'); set(a, 'preEdge', g.adjacency.n4[1]); set(a, 'preTurn', -1.57);
    a.oncomingConflict = () => a.preTurn as number < -0.6;
    const sim = new Sim(new World2D(12)); sim.add(v);
    for (let i = 0; i < 60 * 25; i++) { agent.update(DT); sim.step(DT); }
    expect(v.body.pos.z).toBeLessThan(-90);
    expect(Math.abs(v.body.pos.x)).toBeLessThan(1.5);
  });
});

describe('very long vehicles at a junction', () => {
  it('a refuse truck or a bus keeps straight on where it can: its turns end in the other lane', () => {
    const g = straight(20, 4, 12);
    g.nodes.w0 = { id: 'w0', pos: { x: -16, z: -62 }, heading: -Math.PI / 2, streetId: 'w' } as LaneNode;
    g.adjacency.w0 = []; g.adjacency.n4.push(g.edges.length); g.edges.push({ from: 'n4', to: 'w0', length: 20 } as never);
    for (const [type, turns] of [['bus', false], ['garbage', false], ['sedan', true]] as const) {
      const { agent } = setup(g, type, 0, -30);
      const ways = (agent as unknown as { edgesItCanTurn(n: LaneNode, a: number[]): number[] }).edgesItCanTurn(g.nodes.n4, g.adjacency.n4);
      expect(ways.length, type).toBe(turns ? 2 : 1);
    }
  });
});

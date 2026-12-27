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
function straight(n: number, stopAt = -1): LaneGraph {
  const g = { nodes: {}, edges: [], adjacency: {} } as unknown as LaneGraph;
  for (let i = 0; i < n; i++) {
    g.nodes[`n${i}`] = { id: `n${i}`, pos: { x: 0, z: -5 * i }, heading: 0, streetId: 's', ...(i === stopAt ? { stopLine: true, intersectionId: 'x' } : {}) } as LaneNode;
    g.adjacency[`n${i}`] = [];
    if (i > 0) { g.adjacency[`n${i - 1}`].push(g.edges.length); g.edges.push({ from: `n${i - 1}`, to: `n${i}`, length: 5 } as never); }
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

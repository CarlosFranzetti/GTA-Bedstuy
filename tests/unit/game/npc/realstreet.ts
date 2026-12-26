/** NPCMIND: the real map's first two rings with their lots, traffic, people and the street-life system, headless (not a test file). */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { EventBus } from '@/core/Events';
import { Rng } from '@/core/Rng';
import { Vehicle, VEHICLE_SPECS } from '@/entities/Vehicle';
import { TrafficSystem } from '@/game/TrafficSystem';
import { MissionSystem } from '@/game/missions/MissionSystem';
import { createNpcLife, type NpcLife } from '@/game/npc/NpcLife';
import { World2D } from '@/physics/World2D';
import core from '@/world/data/roadnet-core.json';
import controls from '@/world/data/roadnet-controls.json';
import type { RoadNetJson } from '@/world/roadnet/codec';
import { deriveGeometry } from '@/world/roadnet/derive';
import { blockFaces } from '@/world/roadnet/faces';
import { decodeFurniture } from '@/world/roadnet/furnitureData';
import { placeLots } from '@/world/roadnet/lotsReal';
import { RoadNet } from '@/world/roadnet/RoadNet';
import { buildSidewalkGraph } from '@/world/roadnet/sidewalks';
import { makeRealTraffic } from '@/world/roadnet/trafficReal';
import type { IVehicle, Lot, VehicleType } from '@/world/types';
import { DT, proxyMaterials, stubMaterials } from '../../sim/harness';

const net = RoadNet.fromJson(core as unknown as RoadNetJson);
const derived = deriveGeometry(net);
const sidewalks = buildSidewalkGraph(net, derived);
const lots: Lot[] = placeLots(net, derived, blockFaces(net, derived), JSON.parse(readFileSync('src/world/data/raw/lots-real-r1r2a.json', 'utf8')));
const f = decodeFurniture(JSON.parse(readFileSync('public/data/realmap-furniture.json', 'utf8')));
const stops = Array.from({ length: f.busStops.length / 2 }, (_, i) => ({ x: f.busStops[2 * i], z: f.busStops[2 * i + 1] }));

export interface Street { traffic: TrafficSystem; npc: NpcLife | null; missions: MissionSystem; player: { x: number; z: number }; purse: { cash: number }; s: { hour: number; stars: number; raining: boolean; car: boolean; speed: number }; captions: string[]; events: EventBus; step(): void }

export function realStreet(o: { seed: number; at?: { x: number; z: number }; life?: boolean; hour?: number; lite?: boolean }): Street {
  const rt = makeRealTraffic(net, derived, sidewalks, controls), physics = new World2D(12), events = new EventBus();
  let seq = 0;
  const mk = (type: VehicleType, pos: { x: number; z: number }, heading: number, color: string): IVehicle => new Vehicle('veh' + seq++, { ...VEHICLE_SPECS[type], color }, pos, heading, stubMaterials, events);
  const p0 = rt.grid.nearestSidewalkNode(o.at ?? { x: 0, z: -300 }).pos, player = { x: p0.x, z: p0.z };
  const traffic = new TrafficSystem(rt.grid, physics, events, new Rng(o.seed), new THREE.Scene(), proxyMaterials(), rt.fitVehicles(mk), undefined, rt.lights, undefined, {}, { ...player });
  const npc = o.life === false ? null : createNpcLife({ events, sidewalks: rt.grid.sidewalks, lots, stops, ...traffic.npcHost(), ...(o.lite ? { lite: true } : {}) });
  if (npc) traffic.attachNpc(npc);
  const s = { hour: o.hour ?? 14, stars: 0, raining: false, car: false, speed: 0 }, purse = { cash: 0 }, captions: string[] = [];
  traffic.setHour(s.hour, true);
  MissionSystem.autoPressF = false; // the shared setup presses F by itself
  const missions = new MissionSystem([], { pay: (n) => { purse.cash += n; }, bus: events });
  npc?.connect(missions);
  if (npc) { const say = npc.onLine!; npc.onLine = (who, text, p) => { captions.push(who + ': ' + text); say(who, text, p); }; }
  return {
    traffic, npc, missions, player, purse, s, captions, events,
    step() {
      traffic.update(DT, player);
      for (const p of traffic.peds) p.update(DT);
      for (const v of traffic.vehicles) v.update(DT);
      physics.step(DT);
      missions.update(DT, player, s.car, s.stars, s.speed, s.hour);
      npc?.host(DT, { pos: player, inVehicle: s.car, hour: s.hour, stars: s.stars, raining: s.raining, blocked: false });
    },
  };
}

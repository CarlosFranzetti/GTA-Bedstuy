/**
 * REFILL: people out together. Real map, headless: the shares, who is with whom, side by side at one pace over a minute, nobody over the
 * tier's count, no knot at a crossing, and children as protected in company as alone.
 */
import { describe, expect, it } from 'vitest';
import { realStreet, type Street } from './npc/realstreet';
import { DT } from '../sim/harness';
import { PED_SPECS } from '@/textures/painters/ped';
import { companionsFor, companyShare } from '@/game/company';
import { Rng } from '@/core/Rng';
import { Pedestrian } from '@/entities/Pedestrian';
import * as THREE from 'three';
import { EventBus } from '@/core/Events';
import { World2D } from '@/physics/World2D';
import type { Graph, IMaterialLibrary } from '@/world/types';

const run = (S: Street, s: number, each?: () => void): void => { for (let i = 0; i < s / DT; i++) { S.step(); each?.(); } };
const group = (p: Pedestrian): string => PED_SPECS.find((s) => s.id === p.person?.id)?.group ?? '';
const companies = (S: Street): Pedestrian[][] => S.traffic.peds.filter((p) => !p.groupLeader && p.followerCount > 0).map((l) => [l, ...S.traffic.peds.filter((q) => q.groupLeader === l)]);
const share = (S: Street): number => companies(S).reduce((n, c) => n + c.length, 0) / S.traffic.peds.length;
const d = (a: Pedestrian, b: Pedestrian): number => Math.hypot(a.body.pos.x - b.body.pos.x, a.body.pos.z - b.body.pos.z);

describe('who goes out with whom', () => {
  it('about a third of people, more towards evening', () => {
    expect(companyShare(19)).toBeGreaterThan(companyShare(13));
    expect((companyShare(13) + companyShare(19)) / 2).toBeGreaterThan(0.3);
    expect(companyShare(19)).toBeLessThan(0.5);
  });
  it('the neighbours keep their own company; a child gets a grown-up and never a teenager', () => {
    const rng = new Rng(3);
    for (const lead of PED_SPECS.filter((s) => s.role === 'civilian')) {
      for (let i = 0; i < 40; i++) {
        const wants = companionsFor(lead.id, 3, 14, rng);
        if (lead.age === 'kid') expect(wants).toHaveLength(1);
        for (const want of wants) {
          const ok = PED_SPECS.filter((s) => s.role === 'civilian' && want(s));
          expect(ok.length, lead.id).toBeGreaterThan(0);
          for (const s of ok) {
            expect(s.group === 'hj', `${lead.id} with ${s.id}`).toBe(lead.group === 'hj');
            if (lead.group === 'hj' && lead.age !== 'kid') expect(s.sex === 'f').toBe(lead.sex === 'f');
            if (lead.age === 'kid') expect(s.age === 'teen' || s.age === 'kid', s.id).toBe(false);
            if (s.age === 'kid') expect(lead.age ?? 'adult').toBe('adult');
            if (lead.age === 'teen') expect(s.age).toBe('teen'); else expect(s.age).not.toBe('teen');
          }
        }
      }
    }
  });
});

describe('walking together', () => {
  it('side by side at one pace for a minute, no knots, nobody extra', () => {
    for (const [seed, life] of [[7, false], [8, false], [9, false], [7, true]] as const) {
      const S = realStreet({ seed, life, hour: 18, at: { x: -30, z: -915 } });
      run(S, 30);
      const sharesSeen: number[] = [], stoppedFor = new Map<Pedestrian, number>();
      const pressed = new Map<string, number>();
      let jam = 0, stops = 0, paused = new Set<Pedestrian>();
      let samples = 0, beside = 0, far = 0, paceOff = 0, moving = 0, worst = 0, most = 0, step = 0;
      run(S, 60, () => {
        most = Math.max(most, S.traffic.peds.length);
        for (const p of S.traffic.peds) {
          const t = p.state === 'walking' && !p.groupLeader && Math.hypot(p.body.vel.x, p.body.vel.z) < 0.05 ? (stoppedFor.get(p) ?? 0) + DT : 0;
          stoppedFor.set(p, t); if (p.followerCount > 0) worst = Math.max(worst, t);
        }
        for (const [l] of companies(S)) { if (l.companyPausing) { if (!paused.has(l)) stops++; paused.add(l); } else paused.delete(l); }
        if (++step % 30) return;
        // a jam: two walkers pressed together and going nowhere (at a crossing or anywhere else)
        // (a follower standing by a leader who waits at the kerb is not jammed: only one whose leader is walking on)
        const still = S.traffic.peds.filter((p) => p.state === 'walking' && Math.hypot(p.body.vel.x, p.body.vel.z) < 0.2 && (!p.groupLeader || Math.hypot(p.groupLeader.body.vel.x, p.groupLeader.body.vel.z) > 0.5));
        const now = new Set<string>();
        for (let i = 0; i < still.length; i++) for (let j = i + 1; j < still.length; j++) if (d(still[i], still[j]) < 0.75) now.add(still[i].id + '>' + still[j].id);
        for (const k of pressed.keys()) if (!now.has(k)) pressed.delete(k);
        for (const k of now) { pressed.set(k, (pressed.get(k) ?? 0) + 30 * DT); jam = Math.max(jam, pressed.get(k)!); }
        sharesSeen.push(share(S));
        for (const [l, ...rest] of companies(S)) {
          for (const f of rest) {
            samples++;
            const gap = d(l, f); if (gap < 1.6) beside++; if (gap > 3) far++;
            const vl = Math.hypot(l.body.vel.x, l.body.vel.z), vf = Math.hypot(f.body.vel.x, f.body.vel.z);
            if (vl > 0.5) { moving++; if (Math.abs(vf - vl) > 0.45) paceOff++; }
          }
        }
      });
      const mean = sharesSeen.reduce((a, b) => a + b, 0) / sharesSeen.length;
      console.log(`seed ${seed} life ${life}: share ${mean.toFixed(2)} samples ${samples} beside ${(beside / samples).toFixed(2)} far ${(far / samples).toFixed(3)} pace off ${(paceOff / moving).toFixed(2)} longest stop of a leader ${worst.toFixed(0)}s most ${most} stops ${stops} longest jam ${jam.toFixed(1)}s`);
      expect(jam).toBeLessThan(5);
      expect(most).toBeLessThanOrEqual(S.traffic.pedTarget);
      expect(mean).toBeGreaterThan(0.25); expect(mean).toBeLessThan(0.55);
      expect(beside / samples).toBeGreaterThan(0.85);
      expect(far / samples).toBeLessThan(0.05);
      expect(paceOff / moving).toBeLessThan(0.15);
      expect(worst).toBeLessThan(30); // nobody stuck at a corner or a crossing
    }
  }, 600_000);

  it('the phone tier keeps its count', () => {
    const S = realStreet({ seed: 7, life: false, hour: 18 });
    S.traffic.setDensity({ peds: 14 });
    run(S, 20);
    S.player.x = -30; S.player.z = -915; run(S, 90);
    expect(S.traffic.peds.length).toBe(S.traffic.pedTarget);
    expect(S.traffic.pedTarget).toBeLessThanOrEqual(14);
  }, 300_000);

  it('dealt again as company after a move across the map, and the count holds', () => {
    const S = realStreet({ seed: 7, life: false, hour: 18 });
    run(S, 20);
    S.player.x = -30; S.player.z = -915; run(S, 120);
    expect(S.traffic.peds.length).toBe(S.traffic.pedTarget);
    expect(share(S)).toBeGreaterThan(0.25);
  }, 300_000);

  it('a child out with a grown-up is as safe as a child alone, and nobody is left walking after someone who has gone', () => {
    let kids = 0;
    for (let seed = 1; seed < 9; seed++) {
      const S = realStreet({ seed, life: false, hour: 14, at: { x: -30, z: -915 } });
      for (const k of S.traffic.peds.filter((p) => p.groupLeader && p.person?.age === 'kid')) {
        kids++;
        expect(k.isMinor).toBe(true);
        expect(k.groupLeader!.isMinor).toBe(false);
        expect(group(k) === 'hj').toBe(group(k.groupLeader!) === 'hj');
        const hp = k.vitals.health;
        expect(k.hitBy({ x: k.body.pos.x + 1, z: k.body.pos.z }, 'heavy')).toBe('ignored');
        expect(k.vitals.health).toBe(hp);
        expect(k.state).toBe('fleeing');
      }
      S.traffic.setHour(3, true);
      for (const p of S.traffic.peds) if (p.groupLeader) expect(S.traffic.peds).toContain(p.groupLeader);
    }
    expect(kids).toBeGreaterThan(0);
  }, 300_000);
});

describe('narrow places', () => {
  it('a pole on the outside one\'s line: they fall in behind, pass it and come back to the side', () => {
    const g: Graph = { nodes: { a: { id: 'a', pos: { x: 0, z: 0 } }, b: { id: 'b', pos: { x: 60, z: 0 } } }, edges: [{ from: 'a', to: 'b', length: 60 }, { from: 'b', to: 'a', length: 60 }], adjacency: { a: [0], b: [1] } };
    const world = new World2D(12), mats = { get: () => new THREE.MeshBasicMaterial() } as unknown as IMaterialLibrary;
    const make = (id: string): Pedestrian => { const p = new Pedestrian(id, g.nodes.a, g, world, mats, new EventBus(), new Rng(Rng.hash(id))); world.addBody(p.body); return p; };
    const L = make('L'), F = make('F');
    F.body.pos.z = 0.85; F.follow(L, 1);
    const pole = { x: 10, z: 0.85 };
    world.addStatic({ kind: 'circle', r: 0.2 }, pole);
    let behind = 0, most = 0, nearest = 9;
    for (let t = 0; t < 11.8; t += DT) {
      L.update(DT); F.update(DT); world.step(DT);
      most = Math.max(most, d(L, F));
      nearest = Math.min(nearest, Math.hypot(F.body.pos.x - pole.x, F.body.pos.z - pole.z));
      if (L.body.pos.x - F.body.pos.x > 0.5) behind += DT;
    }
    expect(F.groupLeader).toBe(L);
    expect(F.body.pos.x).toBeGreaterThan(12);
    expect(behind).toBeGreaterThan(0.5);
    expect(most).toBeLessThan(2.2);
    expect(nearest).toBeGreaterThan(0.35);
    expect(Math.abs(F.body.pos.z - L.body.pos.z)).toBeGreaterThan(0.6); // beside again
  });
});

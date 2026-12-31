/** SIDEJOBS: the rules of the ambulance and taxi jobs. */
import { describe, expect, it } from 'vitest';
import { CAB_LEAVE_SECONDS, DriveFeel, HAIL_PATIENCE, LEAVE_SECONDS, LOAD_SECONDS, Medic, TaxiShift, legSeconds, medicPay, multiplier } from '@/game/sidejobs/core';
import { BUMP_LINES, CALLS, FARES, PARTNER_DONE, PARTNER_MORE, PARTNER_PICKUP, PARTNER_ROUGH, RED_LINES } from '@/game/sidejobs/lines';

const at = { inCar: true, atTarget: true }, road = { inCar: true, atTarget: false };
const run = (m: Medic, secs: number, i = road) => { let e = null; for (let t = 0; t < secs && !e; t += 0.5) e = m.tick(0.5, i); return e; };
const load = (m: Medic) => { expect(m.tick(0.1, at)).toEqual({ type: 'loading' }); return run(m, LOAD_SECONDS + 1, at); };

describe('paramedic', () => {
  it('loads each patient of the level, then delivers and pays', () => {
    const m = new Medic();
    m.start(2, 100);
    expect(load(m)).toEqual({ type: 'loaded', aboard: 1, need: 2 });
    m.nextCall(100);
    expect(load(m)).toEqual({ type: 'loaded', aboard: 2, need: 2 });
    m.toHospital(200);
    expect(m.tick(0.5, at)).toEqual({ type: 'delivered', level: 2, pay: medicPay(2, 100), saved: 2 });
    expect(m.on).toBe(false);
  });

  it('gets tighter and pays more as the levels go up', () => {
    expect(legSeconds(140, 5)).toBeLessThan(legSeconds(140, 1));
    for (let l = 1; l < 8; l++) expect(medicPay(l + 1, 100)).toBeGreaterThan(medicPay(l, 100));
    expect(medicPay(3, 20)).toBeLessThan(medicPay(3, 100));
  });

  it('fails on the clock, on the patient and on leaving the ambulance', () => {
    const a = new Medic();
    a.start(1, 0);
    expect(run(a, 200)).toEqual({ type: 'fail', why: 'time' });

    const b = new Medic();
    b.start(1, 0);
    b.impact(40); b.jolt(20);
    expect(b.health).toBe(100);              // nobody aboard yet
    load(b); b.toHospital(2000);
    b.impact(2);
    expect(b.health).toBe(100);              // a nudge
    b.impact(60);
    expect(b.tick(0.1, road)).toEqual({ type: 'fail', why: 'patient' });

    const c = new Medic();
    c.start(1, 2000);
    expect(run(c, LEAVE_SECONDS + 1, { inCar: false, atTarget: false })).toEqual({ type: 'fail', why: 'left' });
  });

  it('puts the trolley back when you pull away half way through loading', () => {
    const m = new Medic();
    m.start(1, 100);
    m.tick(0.1, at);
    m.tick(1, road);
    expect([m.state, m.aboard]).toEqual(['call', 0]);
  });
});

describe('taxi', () => {
  const sit = { inCar: true, atHail: false, atDest: false, driven: 0 };
  const fare = (t: TaxiShift, secs: number) => {
    t.hail();
    t.tick(0.1, { ...sit, atHail: true });
    expect(t.tick(2, { ...sit, atHail: true })).toEqual({ type: 'boarded' });
    t.ride(300);
    t.tick(secs, { ...sit, driven: 300 });
    return t.tick(0.1, { ...sit, atDest: true }) as { type: 'paid'; pay: number; tip: number; mult: number; chain: number; meter: number };
  };

  it('runs a meter, tips speed, takes off for frights and builds a chain', () => {
    const t = new TaxiShift();
    t.start();
    const quick = fare(t, 12);
    expect([quick.type, quick.chain, quick.mult]).toEqual(['paid', 1, 1]);
    expect(quick.meter).toBe(12);            // 3 to get in, 3 cents a metre
    const second = fare(t, 12);
    expect(second.mult).toBe(multiplier(2));
    expect(second.pay).toBeGreaterThan(quick.pay);
    const slow = new TaxiShift();
    slow.start();
    expect(fare(slow, 60).tip).toBeLessThan(quick.tip);
    t.hail(); t.tick(0.1, { ...sit, atHail: true }); t.tick(2, { ...sit, atHail: true }); t.ride(300);
    const before = t.tip;
    t.impact(12); t.redLight(); t.jolt(3);
    expect(t.tip).toBeLessThan(before);
    expect(t.earned).toBe(quick.pay + second.pay);
  });

  it('loses the chain to a fare that bails, and ends when you walk off or stop taking people', () => {
    const t = new TaxiShift();
    t.start(); fare(t, 10);
    t.hail(); t.tick(0.1, { ...sit, atHail: true }); t.tick(2, { ...sit, atHail: true }); t.ride(300);
    expect(t.tick(500, sit)).toEqual({ type: 'bailed' });
    expect(t.chain).toBe(0);

    t.hail();
    expect(t.tick(HAIL_PATIENCE + 1, sit)).toEqual({ type: 'hailGone' });
    t.hail();
    expect(t.tick(HAIL_PATIENCE + 1, sit)).toEqual({ type: 'over', why: 'idle' });

    t.start();
    expect(t.tick(CAB_LEAVE_SECONDS + 1, { ...sit, inCar: false })).toEqual({ type: 'over', why: 'left' });
    expect(t.on).toBe(false);
  });
});

describe('the feel of the driving', () => {
  it('ignores ordinary driving and counts a slam', () => {
    const d = new DriveFeel();
    let j = 0;
    for (let i = 0; i <= 60; i++) j += d.update(1 / 30, { x: (i / 30) * 8, z: 0 });   // 8 m/s2
    expect(j).toBe(0);
    for (let i = 0; i < 6; i++) j += d.update(1 / 30, { x: 0, z: 0 });
    expect(j).toBeGreaterThan(1);
  });
});

describe('the writing', () => {
  it('has the pools the jobs need, with no line twice', () => {
    expect(CALLS.length).toBeGreaterThanOrEqual(20);
    for (const c of CALLS) expect(c).toContain('{st}');
    const partner = [...PARTNER_PICKUP, ...PARTNER_ROUGH, ...PARTNER_MORE, ...PARTNER_DONE];
    expect(PARTNER_PICKUP.length).toBeGreaterThanOrEqual(12);
    const riders = [...FARES.flatMap((f) => [f.hail, f.ride, f.arrive]), ...BUMP_LINES, ...RED_LINES];
    expect(riders.length).toBeGreaterThanOrEqual(30);
    for (const f of FARES) expect(f.hail).toContain('{to}');
    for (const list of [CALLS, partner, riders]) expect(new Set(list).size).toBe(list.length);
  });
});

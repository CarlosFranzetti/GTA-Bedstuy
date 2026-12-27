/** MCBIBBIMS: the cameo in the street life system. His hours, that nothing can hurt him, his one errand, and that the switch off leaves nothing of him. */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Combat } from '@/game/combat/Combat';
import { pickLockTarget } from '@/game/combat/brawl';
import { CarFireSim } from '@/entities/vehicleFire';
import { PED_SPECS } from '@/textures/painters/ped';
import { MCBIBBIMS_ON } from '@/game/npc/loader';
import { FLYER_ITEM, MCBIBBIMS_LINES, McBibbimsRegular, mcbibbimsShift } from '@/game/npc/mcbibbims';
import { DT, makeVehicle } from '../../sim/harness';
import { EventBus, World2D, fakeInput, fakePlayer, makeCar, recordEvents, soundRecorder } from '../combat/helpers';
import { realStreet, type Street } from './realstreet';

describe('his hours, across midnight', () => {
  it('flyers from nine at night to four, the door from four to ten, gone the rest of the day', () => {
    const want: Array<[number, string | null]> = [[10, null], [15, null], [20.99, null], [21, 'promo'], [23.99, 'promo'], [24, 'promo'], [0, 'promo'], [-1, 'promo'], [3.99, 'promo'], [4, 'host'], [9.99, 'host'], [28, 'host'], [34, null]];
    for (const [h, s] of want) expect(mcbibbimsShift(h), `hour ${h}`).toBe(s);
  });
});

function setup(hour = 22) {
  const st = realStreet({ seed: 7, hour });
  const p0 = { x: st.player.x, z: st.player.z };
  const items = new Map<string, number>(), bag = { itemCount: (i: string) => items.get(i) ?? 0, giveItem: (i: string) => { items.set(i, (items.get(i) ?? 0) + 1); } };
  const record = { x: p0.x, z: p0.z, outX: 1, outZ: 0 }, club = { x: p0.x, z: p0.z + 30, outX: 1, outZ: 0 };
  const scene = new THREE.Group(), mcbibbims = new McBibbimsRegular({ host: st.traffic.npcHost().cameo, record, club, scene });
  st.npc!.cameo = mcbibbims; mcbibbims.connect(st.missions, bag);
  st.player.x = p0.x + 12;
  return { st, mcbibbims, items, record, club, scene };
}
const run = (st: Street, seconds: number): void => { for (let i = 0; i < seconds / DT; i++) st.step(); };

describe('the regular', () => {
  it('is out with flyers at night, hosts at the door before sunrise, and is gone by day', () => {
    const { st, mcbibbims } = setup(22);
    run(st, 3);
    const p = mcbibbims.ped!;
    expect(p, 'on the street at ten at night').toBeTruthy();
    expect(st.traffic.peds).toContain(p);
    const promo = mcbibbims.spots!.record;
    expect(Math.hypot(p.body.pos.x - promo.x, p.body.pos.z - promo.z)).toBeLessThan(0.3);
    expect(mcbibbims.wearing).toBe('promo');
    st.s.hour = 4.5; run(st, 6);      // nobody is looking: he goes, and is at the door in the other clothes
    const q = mcbibbims.ped!;
    expect(q).not.toBe(p);
    expect(st.traffic.peds).not.toContain(p);
    expect(mcbibbims.wearing).toBe('host');
    const door = mcbibbims.spots!.door;
    expect(Math.hypot(q.body.pos.x - door.x, q.body.pos.z - door.z)).toBeLessThan(0.3);
    st.s.hour = 11; st.player.x = door.x + 60; run(st, 1);
    expect(mcbibbims.ped).toBeNull();
    expect(st.traffic.peds).not.toContain(q);
    st.traffic.dispose();
  }, 900000);

  it('never changes where the player can see him: he walks off in the old clothes, and comes back only unseen', () => {
    const { st, mcbibbims } = setup(22);
    run(st, 3);
    const p = mcbibbims.ped!, from = { x: p.body.pos.x, z: p.body.pos.z };
    let him = true, door = true;
    (mcbibbims as unknown as { o: { host: { seen(at: { x: number; z: number }): boolean } } }).o.host.seen = (at) => {
      const d = mcbibbims.spots!.door;
      return Math.hypot(at.x - d.x, at.z - d.z) < 0.01 ? door : him;
    };
    st.s.hour = 4.5; run(st, 6);
    expect(mcbibbims.ped, 'still the man in black').toBe(p);
    expect(mcbibbims.wearing).toBe('promo');
    expect(Math.hypot(p.body.pos.x - from.x, p.body.pos.z - from.z), 'walking off').toBeGreaterThan(2);
    him = false; run(st, 3);
    expect(st.traffic.peds).not.toContain(p);
    expect(mcbibbims.ped, 'not put down where the player is looking').toBeNull();
    door = false; run(st, 1);
    expect(mcbibbims.ped).toBeTruthy();
    expect(mcbibbims.wearing).toBe('host');
    st.traffic.dispose();
  }, 900000);

  it('is never one of the crowd: the street life neither runs him nor casts him, and nobody else is built as him', () => {
    const { st, mcbibbims } = setup(23);
    run(st, 90);
    const p = mcbibbims.ped!;
    expect(st.npc!.affiliationOf(p)).toBeNull();
    expect(p.isFree).toBe(false);
    const his = PED_SPECS.findIndex((s) => s.id === 'cameo-mcbibbims');
    expect(his).toBeGreaterThanOrEqual(0);
    for (const q of st.traffic.peds) if (q !== p) expect((q as unknown as { model: { variant: number } }).model.variant).not.toBe(his);
    st.traffic.dispose();
  }, 900000);

  it('talking to him gives the flyer once a night, as a kept item and a caption', () => {
    const { st, mcbibbims, items } = setup(5);
    run(st, 3);
    const p = mcbibbims.ped!, at = { x: p.body.pos.x + 1.5, z: p.body.pos.z };
    expect(st.npc!.talk(at, -Math.PI / 2)).toBe(true);
    expect(items.get(FLYER_ITEM)).toBe(1);
    expect(mcbibbims.tally.flyers).toBe(1);
    expect(st.missions.hud.subWho).toBe('McBibbims');
    expect(MCBIBBIMS_LINES.doorGive).toContain(st.missions.hud.subText);
    expect(st.npc!.talk(at, -Math.PI / 2)).toBe(true);
    expect(mcbibbims.tally.flyers).toBe(1);
    expect(items.get(FLYER_ITEM)).toBe(1);
    st.traffic.dispose();
  }, 900000);

  it('has between 12 and 18 short lines', () => {
    const all = Object.values(MCBIBBIMS_LINES).flat() as string[];
    expect(all.length).toBeGreaterThanOrEqual(12);
    expect(all.length).toBeLessThanOrEqual(18);
    for (const l of all) expect(l.length, l).toBeLessThanOrEqual(90);
  });
});

describe('nothing can hurt him', () => {
  it('fists, clubs, bricks, bottles, pistol and shotgun, a car, a car blowing up: never down, never hurt, no crime, and he steps aside', () => {
    const { st, mcbibbims } = setup(22);
    run(st, 3);
    const p = mcbibbims.ped!;
    // the real combat system round him, on a clear floor
    const events = new EventBus(), world = new World2D(), player = fakePlayer(p.body.pos.x, p.body.pos.z + 0.9, 0), input = fakeInput();
    world.addBody(p.body);
    const log = recordEvents(events, ['crime', 'pedHit', 'pedKnockedDown']);
    const combat = new Combat({ events, world, peds: () => [p], player, sfx: soundRecorder() });
    const step = (n: number): void => { for (let i = 0; i < n; i++) { combat.update(DT, { viewYaw: 0, blocked: false, input }); p.update(DT); input.edge = false; } };
    const full = p.vitals.health;
    const safe = (what: string): void => {
      expect(p.state, what).not.toBe('down');
      expect(p.state, what).not.toBe('fleeing');
      expect(p.special, what).toBeNull();
      expect(p.vitals.health, what).toBe(full);
      // firing a gun in the street is a crime whoever stands there; hurting, hitting or running somebody down must not be
      expect(log.filter((l) => !(l.type === 'crime' && (l.payload as { type: string }).type === 'gunshot')), what).toEqual([]);
      const dist = Math.hypot(p.body.pos.x - mcbibbims.spots!.record.x, p.body.pos.z - mcbibbims.spots!.record.z);
      expect(dist, what).toBeLessThan(2);
    };
    expect(pickLockTarget(player.body.pos, 0, [p]), 'no lock-on').toBeNull();
    for (let i = 0; i < 4; i++) { input.press(); step(30); input.release(); step(2); }
    safe('punches');
    for (const force of ['light', 'heavy', 'club', 'thrown', 'shot', 'blast'] as const) expect(p.hitBy({ x: player.body.pos.x, z: player.body.pos.z }, force, 500), force).toBe('ignored');
    for (const by of ['fist', 'thrown', 'shot'] as const) combat.hurt(p, 'blast', by, player.body.pos, true, 500);
    step(60); safe('every strength of blow');
    for (const gun of ['pistol', 'shotgun'] as const) {
      combat.hands.add(gun);
      for (let i = 0; i < 6; i++) { player.body.pos.x = p.body.pos.x; player.body.pos.z = p.body.pos.z + 2; combat.fire(0, gun, true); step(40); }
      safe(gun);
    }
    const moved = mcbibbims.tally.dodged;
    expect(moved).toBeGreaterThan(0);
    // a car at speed
    const car = makeCar(world, 'car', p.body.pos.x, p.body.pos.z + 1.5);
    car.vel.z = -12;
    p.onContact({} as never, car); world.removeBody('car'); step(30); safe('a car at 43 km/h');
    // fire: a car beside him blows up (the same wiring as main.ts)
    const v = makeVehicle('sedan', p.body.pos.x + 3, p.body.pos.z, 0, events);
    const fire = new CarFireSim({ events: new EventBus(), tier: 'low', fx: new Proxy({}, { get: () => () => undefined }) as never, vehicles: () => [v], peds: () => [p], hurt: (q, from, dmg) => combat.hurt(q as never, 'blast', 'shot', from, false, dmg), player: { body: fakePlayer(500, 500).body, inVehicle: false, vehicle: null } });
    expect(fire.explode(v)).toBe(true);
    step(90); safe('an explosion');
    // gunfire near him: he does not run, cower or film
    p.flee({ x: p.body.pos.x + 4, z: p.body.pos.z }, 6); p.cower(player.body.pos); p.film(player.body.pos); p.fightBack(player.body as never, () => { throw new Error('he fought'); });
    step(120); safe('fright');
    st.traffic.dispose();
  }, 900000);

  it('somebody without the protection is hurt by the same blow (the test can fail)', () => {
    const { st, mcbibbims } = setup(22);
    run(st, 3);
    const q = st.traffic.peds.find((x) => x !== mcbibbims.ped && !x.isMinor)!;
    expect(q.hitBy({ x: q.body.pos.x + 1, z: q.body.pos.z }, 'blast', 500)).toBe('knockedOut');
    st.traffic.dispose();
  }, 900000);
});

/** walk to a point and press F when the prompt shows */
function errandStart(w: ReturnType<typeof setup>) {
  const { st, mcbibbims } = w;
  run(st, 8);
  expect(mcbibbims.job?.phase).toBe('offered');
  const giver = st.missions.markers.find((m) => m.id.startsWith('street:mcbibbims'))!;
  expect(giver, 'a ring round him').toBeTruthy();
  st.player.x = giver.x + 1.2; st.player.z = giver.z; run(st, 0.5);
  expect(st.missions.hud.prompt).toContain('Help with the flyers');
  expect(st.missions.interact(st.player)).toBe(true);
  run(st, 0.5);
}
const mine = (st: Street): boolean => st.missions.markers.some((m) => m.id.startsWith('street:mcbibbims'));

describe('the errand', () => {
  it('take the stack, put up three, get paid; never in the save, not offered again that night', () => {
    const w = setup(22), { st, mcbibbims, items } = w;
    errandStart(w);
    expect(st.missions.isActive).toBe(true);
    expect(items.get(FLYER_ITEM)).toBe(1);
    for (let i = 0; i < 3; i++) {
      const m = st.missions.markers[0];
      st.player.x = m.x; st.player.z = m.z; run(st, 0.3);
      expect(st.missions.interact(st.player), 'flyer ' + (i + 1)).toBe(true);
      run(st, 0.3);
    }
    run(st, 1);
    expect(st.purse.cash).toBe(40);
    expect(mcbibbims.tally.done).toBe(1);
    expect(st.missions.serialize().completed).toEqual([]);
    st.player.x += 8; run(st, 60);
    expect(mcbibbims.tally.offered).toBe(1);
    st.traffic.dispose();
  }, 900000);

  it('a poster is on the wall where each flyer goes up, stays when the job is done, and goes at ten', () => {
    const w = setup(22), { st, mcbibbims, scene } = w;
    const up = (): number => scene.children.filter((o) => o.name === 'afterloftPoster').length;
    errandStart(w);
    expect(up()).toBe(0);
    for (let i = 0; i < 3; i++) {
      const m = st.missions.markers[0];
      st.player.x = m.x; st.player.z = m.z; run(st, 0.3);
      expect(st.missions.interact(st.player)).toBe(true);
      run(st, 0.6);
      expect(up(), `after flyer ${i + 1}`).toBe(i + 1);
    }
    // each on its own spot, a step behind where the player stood
    for (const [i, q] of mcbibbims.posterSpots.entries()) {
      const p = mcbibbims.posters[i]!.position;
      expect([p.x, p.z]).toEqual([q.wall.x, q.wall.z]);
      expect(Math.hypot(p.x - q.at.x, p.z - q.at.z)).toBeLessThan(1.2);
    }
    st.s.hour = 9.9; run(st, 1); expect(up()).toBe(3);
    st.s.hour = 10.01; run(st, 1); expect(up()).toBe(0);
    st.traffic.dispose();
  }, 900000);

  it('fails at four o\'clock and leaves the mission list', () => {
    const w = setup(22), { st, mcbibbims } = w;
    errandStart(w);
    st.s.hour = 3.9; run(st, 1);
    expect(st.missions.isActive).toBe(true);
    st.s.hour = 4.01; run(st, 1);
    expect(st.missions.isFailed).toBe(true);
    expect(st.missions.failReason).toBe('clockUp');
    run(st, 8);
    expect(mcbibbims.job).toBeNull();
    expect(st.missions.isFailed).toBe(false);
    expect(mine(st)).toBe(false);
    expect(st.purse.cash).toBe(0);
    st.traffic.dispose();
  }, 900000);

  it('is withdrawn when it gets too late, and by loading a save, with nothing left behind', () => {
    const late = setup(2);
    run(late.st, 8);
    expect(late.mcbibbims.job?.phase).toBe('offered');
    late.st.s.hour = 3.6; run(late.st, 1);
    expect(late.mcbibbims.job).toBeNull();
    expect(mine(late.st)).toBe(false);
    late.st.traffic.dispose();

    const w = setup(22), { st, mcbibbims } = w;
    errandStart(w);
    const save = JSON.parse(JSON.stringify(st.missions.serialize()));
    expect(JSON.stringify(save)).not.toContain('mcbibbims');
    expect(st.missions.restore(save)).toBe(true);
    run(st, 1);
    expect(st.missions.isActive).toBe(false);
    expect(mcbibbims.job).toBeNull();
    expect(mine(st)).toBe(false);
    expect(mcbibbims.tally.withdrawn).toBe(1);
    st.traffic.dispose();
  }, 900000);

  it('taking the system down takes him and his job with it', () => {
    const w = setup(22), { st, mcbibbims } = w;
    errandStart(w);
    const p = mcbibbims.ped!;
    st.traffic.dispose();
    expect(st.traffic.peds).not.toContain(p);
    expect(mine(st)).toBe(false);
  }, 900000);
});

describe('the switch off', () => {
  it('is on in hosted builds only, and VITE_MCBIBBIMS=0 turns him off', async () => {
    expect(MCBIBBIMS_ON).toBe(false);      // the tests are not a hosted build
    for (const [hosted, mcbibbims, on] of [['1', '', true], ['1', '1', true], ['1', '0', false], ['', '', false], ['', '1', false]] as const) {
      vi.resetModules(); vi.stubEnv('VITE_HOSTED', hosted); vi.stubEnv('VITE_MCBIBBIMS', mcbibbims);
      expect((await import('@/entities/models/cameoOn')).CAMEO_ON, `hosted '${hosted}', VITE_MCBIBBIMS '${mcbibbims}'`).toBe(on);
    }
    vi.unstubAllEnvs();
  });
  it('only the loader reaches his files at run time, and only behind the switch', () => {
    const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = `${dir}/${f}`; return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; });
    const reaching: string[] = [];
    for (const f of files('src')) {
      const src = readFileSync(f, 'utf8').replace(/^import type .*$/gm, '');
      if (/(from\s+|import\()'[^']*(\/mcbibbims|\/mcbibbimsFlyer|\/pedCameo)'/.test(src)) reaching.push(f);
    }
    expect(reaching.sort()).toEqual(['src/game/npc/loader.ts', 'src/game/npc/mcbibbims.ts', 'src/world/interiors/shops/afterloftFlyer.ts']);
    // the record shop hangs his flyer, through one file with the same switch in it (WAXSHOP once reached for it directly)
    expect(readFileSync('src/world/interiors/shops/afterloftFlyer.ts', 'utf8')).toMatch(/import\.meta\.env\.VITE_HOSTED === '1' && import\.meta\.env\.VITE_MCBIBBIMS !== '0' \? paintFlyer : null/);
    const loader = readFileSync('src/game/npc/loader.ts', 'utf8');
    expect(loader).toMatch(/if \(MCBIBBIMS_ON && o\.real && o\.cameo\) \{\s*const \{ McBibbimsRegular \} = await import\('\.\/mcbibbims'\)/);
    expect(loader).not.toMatch(/^import \{[^}]*\} from '\.\/mcbibbims'/m);
  });
  it('with no cameo the street is as before: the same people, none of them protected', () => {
    const st = realStreet({ seed: 7, hour: 22 });
    run(st, 5);
    expect(st.npc!.cameo).toBeNull();
    for (const p of st.traffic.peds) expect(p.unhurtable).toBe(false);
    st.traffic.dispose();
  }, 900000);
});

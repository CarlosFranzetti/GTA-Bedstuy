// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { Inventory } from '@/game/Inventory';
import { PROCEDURAL_RECORDS } from '@/game/records';
import {
  SaveManager, SaveStore, SAVE_PREFIX, LEGACY_SAVE_KEY, AUTOSAVE_INTERVAL_MS, captureSave, applySave, migrateSave,
  formatClock, formatDay, type SaveParts, type SavePose, type PlayerLook,
} from '@/ui/GameSave';
import { SavePanel } from '@/ui/SavePanel';
import { Menu } from '@/ui/Menu';
import { PhoneHud } from '@/ui/PhoneHud';
import { Phone } from '@/game/Phone';

const memStore = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }, m };
};

function world() {
  const live = {
    pose: { x: 10, z: 20, heading: 1.5, inCar: false } as SavePose,
    hour: 9.5, day: 2, wanted: 0, weather: 'dry', station: 'Static FM', look: { seed: 77, ethnicity: 'x' } as PlayerLook | null,
    mission: { v: 1, completed: ['a'], cash: 5 } as unknown, phoneData: { v: 1 } as unknown, street: 'Throop Ave',
  };
  const inventory = new Inventory(PROCEDURAL_RECORDS, null);
  const parts: SaveParts = {
    getPose: () => ({ ...live.pose }), setPose: (p) => { live.pose = { ...p }; },
    getHour: () => live.hour, setHour: (h) => { live.hour = h; },
    getDay: () => live.day, setDay: (d) => { live.day = d; },
    inventory,
    missions: { serialize: () => live.mission, restore: (d) => { live.mission = d; return true; } },
    phone: { serialize: () => live.phoneData, restore: (d) => { live.phoneData = d; return true; } },
    getWanted: () => live.wanted, setWanted: (n) => { live.wanted = n; },
    getWeather: () => live.weather, setWeather: (w) => { live.weather = w; },
    getStation: () => live.station, setStation: (s) => { live.station = s; },
    getLook: () => live.look, setLook: (l) => { live.look = l; },
    getStreet: () => live.street,
  };
  return { live, inventory, parts };
}

describe('GameSave round trip', () => {
  it('captures and restores every field', () => {
    const w = world();
    w.inventory.add(300); w.inventory.giveItem('keycard', 2); w.inventory.setFlag('aftersloth.unlocked');
    w.live.pose = { x: -42.5, z: 99, heading: 3, inCar: true, vehicleType: 'taxi' };
    w.live.wanted = 3; w.live.weather = 'rain'; w.live.station = 'Wax FM'; w.live.hour = 22.25; w.live.day = 4;
    const snap = JSON.parse(JSON.stringify(captureSave(w.parts, 1000)));
    expect(snap.v).toBe(3);
    expect(snap.cash).toBe(420);

    const w2 = world();
    const s = migrateSave(snap)!;
    applySave(w2.parts, s);
    expect(w2.live.pose).toEqual({ x: -42.5, z: 99, heading: 3, inCar: true, vehicleType: 'taxi' });
    expect([w2.live.wanted, w2.live.weather, w2.live.station, w2.live.hour, w2.live.day]).toEqual([3, 'rain', 'Wax FM', 22.25, 4]);
    expect(w2.inventory.cash).toBe(420);
    expect(w2.inventory.itemCount('keycard')).toBe(2);
    expect(w2.inventory.hasFlag('aftersloth.unlocked')).toBe(true);
    expect(w2.inventory.records.map((r) => r.id).sort()).toEqual(w.inventory.records.map((r) => r.id).sort());
    expect(w2.live.mission).toEqual(w.live.mission);
    expect(w2.live.look).toEqual({ seed: 77, ethnicity: 'x' });
  });

  it('a sold starter record stays sold after load', () => {
    const w = world();
    w.inventory.sell('wax-01');
    const snap = captureSave(w.parts);
    const w2 = world();
    applySave(w2.parts, snap);
    expect(w2.inventory.hasRecord('wax-01')).toBe(false);
  });

  it('SaveManager.playerLook is exposed after load and boot', () => {
    const w = world();
    const mgr = new SaveManager(new SaveStore(memStore()));
    mgr.bind(w.parts);
    mgr.save('slot1');
    const mgr2 = new SaveManager(mgr.store);
    expect(mgr2.bootSave()?.playerLook).toEqual({ seed: 77, ethnicity: 'x' });
    expect(mgr2.playerLook).toEqual({ seed: 77, ethnicity: 'x' });
    w.parts.setLook({ seed: 5 });
    mgr.load('slot1');
    expect(w.live.look).toEqual({ seed: 77, ethnicity: 'x' });
    expect(mgr.playerLook?.seed).toBe(77);
  });
});

describe('migration', () => {
  it('v1 position-only save becomes v3 with the rest left undefined', () => {
    const s = migrateSave({ x: 1, z: 2, heading: 0.5, hour: 30 }, 5)!;
    expect(s).toMatchObject({ v: 3, savedAt: 5, pose: { x: 1, z: 2, heading: 0.5, inCar: false }, hour: 6 });
    expect(s.cash).toBeUndefined();
    const w = world();
    w.inventory.add(10);
    applySave(w.parts, s);
    expect(w.live.pose.x).toBe(1);
    expect(w.inventory.cash).toBe(130); // untouched
    expect(w.live.look).toEqual({ seed: 77, ethnicity: 'x' }); // untouched
  });

  it('bootSave falls back to the legacy key and prefers a newer v2 slot', () => {
    const ms = memStore();
    ms.setItem(LEGACY_SAVE_KEY, JSON.stringify({ x: 3, z: 4, heading: 0, hour: 8 }));
    const mgr = new SaveManager(new SaveStore(ms));
    expect(mgr.bootSave()?.pose.x).toBe(3);
    const w = world(); mgr.bind(w.parts); mgr.save('auto', 5000);
    expect(mgr.bootSave()?.pose.x).toBe(10);
  });

  it('rejects junk', () => {
    for (const j of [null, 5, 'x', [], {}, { v: 2 }, { v: 2, pose: { x: 1, z: NaN, heading: 0 }, hour: 1 }, { v: 9, x: 1 }]) expect(migrateSave(j)).toBeNull();
  });
});

describe('storage failures', () => {
  it('corrupt slot text reports corrupt and does not load', () => {
    const ms = memStore();
    ms.setItem(`${SAVE_PREFIX}slot2`, '{not json');
    ms.setItem(`${SAVE_PREFIX}slot3`, JSON.stringify({ v: 2, pose: 'x' }));
    const w = world();
    const mgr = new SaveManager(new SaveStore(ms)); mgr.bind(w.parts);
    expect(mgr.slot('slot2')).toMatchObject({ corrupt: true, empty: false });
    expect(mgr.slot('slot3').corrupt).toBe(true);
    expect(mgr.load('slot2')).toBe(false);
    expect(w.live.pose.x).toBe(10);
  });

  it('a throwing store keeps saves in memory and flags storageOk false', () => {
    const bad = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('quota'); }, removeItem: () => { throw new Error('blocked'); } };
    const w = world();
    const mgr = new SaveManager(new SaveStore(bad)); mgr.bind(w.parts);
    expect(mgr.storageOk).toBe(false);
    expect(mgr.save('slot1')).toBe(true);
    expect(mgr.slot('slot1').empty).toBe(false);
    expect(mgr.load('slot1')).toBe(true);
    expect(() => mgr.delete('slot1')).not.toThrow();
    expect(mgr.slot('slot1').empty).toBe(true);
  });

  it('no storage at all (null) still works in memory', () => {
    const w = world();
    const mgr = new SaveManager(new SaveStore(null)); mgr.bind(w.parts);
    expect(mgr.storageOk).toBe(false);
    expect(mgr.save('slot2')).toBe(true);
    expect(mgr.bootSave()).not.toBeNull();
  });

  it('save and load do nothing before bind', () => {
    const mgr = new SaveManager(new SaveStore(memStore()));
    expect(mgr.save('slot1')).toBe(false);
    expect(mgr.load('slot1')).toBe(false);
  });
});

describe('slot metadata and autosave', () => {
  it('lists autosave + 3 slots with day, time, cash, street and timestamp', () => {
    const w = world();
    const mgr = new SaveManager(new SaveStore(memStore())); mgr.bind(w.parts);
    expect(mgr.slots().map((s) => s.id)).toEqual(['auto', 'slot1', 'slot2', 'slot3']);
    expect(mgr.slots().every((s) => s.empty)).toBe(true);
    w.inventory.add(80);
    mgr.save('slot2', 1_700_000_000_000);
    const s = mgr.slot('slot2');
    expect(s).toMatchObject({ empty: false, corrupt: false, day: 2, hour: 9.5, cash: 200, street: 'Throop Ave', savedAt: 1_700_000_000_000 });
    expect(formatClock(9.5)).toBe('9:30am');
    expect(formatClock(0)).toBe('12:00am');
    expect(formatClock(23.99)).toBe('11:59pm');
    expect(formatDay(2)).toBe('Day 3 Wed');
  });

  it('autosave is throttled to 60 s, skipped when canSave is false, and forced on demand', () => {
    const w = world();
    const mgr = new SaveManager(new SaveStore(memStore())); mgr.bind(w.parts);
    expect(mgr.autosave(1000)).toBe(true);
    expect(mgr.autosave(1000 + AUTOSAVE_INTERVAL_MS - 1)).toBe(false);
    expect(mgr.autosave(1000 + AUTOSAVE_INTERVAL_MS)).toBe(true);
    expect(mgr.autosave(1e9, false)).toBe(false);
    expect(mgr.autosave(1000 + AUTOSAVE_INTERVAL_MS + 1, true, true)).toBe(true);
    expect(mgr.slot('auto').empty).toBe(false);
  });
});

describe('export / import', () => {
  it('exports a slot as JSON and imports it into another store', () => {
    const w = world();
    const a = new SaveManager(new SaveStore(memStore())); a.bind(w.parts);
    a.save('slot1', 42);
    const text = a.exportSlot('slot1')!;
    expect(JSON.parse(text).format).toBe('gta-bedstuy-save');
    expect(a.exportSlot('slot2')).toBeNull();
    const b = new SaveManager(new SaveStore(null));
    expect(b.importInto('slot3', text)).toBe(true);
    expect(b.slot('slot3')).toMatchObject({ empty: false, savedAt: 42, cash: 120 });
    expect(b.importInto('slot3', 'garbage')).toBe(false);
    expect(b.parseImport(JSON.stringify(captureSave(w.parts)))).not.toBeNull(); // a bare save also imports
  });
});

describe('Save panel, menu and phone', () => {
  let root: HTMLElement;
  beforeEach(() => { document.body.innerHTML = ''; document.body.className = ''; root = document.createElement('div'); document.body.appendChild(root); });

  it('asks before overwriting, saves, loads and starts a new game', () => {
    const w = world();
    let newGames = 0, done: string[] = [];
    const mgr = new SaveManager(new SaveStore(memStore()), { newGame: () => { newGames++; } }); mgr.bind(w.parts);
    const panel = new SavePanel(root, mgr, { newGame: true, onDone: (k) => done.push(k) });
    const slot = (id: string) => root.querySelector<HTMLElement>(`.sv-slot[data-slot="${id}"]`)!;
    expect(root.querySelectorAll('.sv-slot').length).toBe(4);
    expect(slot('auto').querySelector('.sv-save')).toBeNull(); // autosave cannot be written by hand
    slot('slot1').querySelector<HTMLButtonElement>('.sv-save')!.click(); // empty: saves at once
    expect(document.querySelector('.sv-toast')!.textContent).toBe('Saved to Slot 1');
    expect(slot('slot1').textContent).toContain('Day 3 Wed');
    expect(slot('slot1').textContent).toContain('$120');
    expect(slot('slot1').textContent).toContain('Throop Ave');
    w.inventory.add(50);
    slot('slot1').querySelector<HTMLButtonElement>('.sv-save')!.click(); // occupied: confirm first
    expect((root.querySelector('.sv-confirm') as HTMLElement).hidden).toBe(false);
    expect(mgr.slot('slot1').cash).toBe(120);
    root.querySelector<HTMLButtonElement>('.sv-no')!.click();
    expect(mgr.slot('slot1').cash).toBe(120);
    slot('slot1').querySelector<HTMLButtonElement>('.sv-save')!.click();
    root.querySelector<HTMLButtonElement>('.sv-yes')!.click();
    expect(mgr.slot('slot1').cash).toBe(170);
    w.inventory.add(1000);
    slot('slot1').querySelector<HTMLButtonElement>('.sv-load')!.click();
    expect(w.inventory.cash).toBe(170);
    expect(document.querySelector('.sv-toast')!.textContent).toBe('Loaded Autosave'.replace('Autosave', 'Slot 1'));
    expect(done).toEqual(['load']);
    root.querySelector<HTMLButtonElement>('.sv-new')!.click();
    expect(newGames).toBe(0);
    root.querySelector<HTMLButtonElement>('.sv-yes')!.click();
    expect(newGames).toBe(1);
    expect(done).toEqual(['load', 'new']);
    panel.dispose();
  });

  it('shows the blocked-storage warning and refuses to save when canSave is false', () => {
    const w = world();
    const mgr = new SaveManager(new SaveStore(null)); mgr.bind(w.parts);
    let ok = false;
    new SavePanel(root, mgr, { canSave: () => ok });
    expect((root.querySelector('.sv-warn') as HTMLElement).hidden).toBe(false);
    root.querySelector<HTMLButtonElement>('.sv-slot[data-slot="slot1"] .sv-save')!.click();
    expect(mgr.slot('slot1').empty).toBe(true);
    ok = true;
    root.querySelector<HTMLButtonElement>('.sv-slot[data-slot="slot1"] .sv-save')!.click();
    expect(mgr.slot('slot1').empty).toBe(false);
  });

  it('STOPS2: while not on screen a save only marks the rows stale; showing the panel redraws them', () => {
    const w = world();
    const mgr = new SaveManager(new SaveStore(memStore())); mgr.bind(w.parts);
    let shown = false;
    const panel = new SavePanel(root, mgr, { shown: () => shown });
    const first = root.querySelector('.sv-slot[data-slot="slot1"]')!;
    expect(first.textContent).toContain('Empty');
    mgr.save('slot1', 1); mgr.save('slot2', 1); // as an autosave does: the saves change with the panel closed
    expect(root.querySelector('.sv-slot[data-slot="slot1"]')).toBe(first); // the same row: nothing was rebuilt
    expect(panel.stale).toBe(true);
    panel.refresh(); // what the menu and the phone do when they show it
    expect(panel.stale).toBe(false);
    expect(root.querySelector('.sv-slot[data-slot="slot1"]')!.textContent).toContain('Day 3 Wed');
    shown = true;
    const before = root.querySelector('.sv-slot[data-slot="slot3"]')!;
    mgr.save('slot3', 1); // on screen: redrawn at once, as before
    expect(root.querySelector('.sv-slot[data-slot="slot3"]')).not.toBe(before);
    expect(root.querySelector('.sv-slot[data-slot="slot3"]')!.textContent).toContain('Day 3 Wed');
  });

  it('pasted import validates and confirms before replacing', () => {
    const w = world();
    const mgr = new SaveManager(new SaveStore(memStore())); mgr.bind(w.parts);
    mgr.save('slot1', 1);
    const text = mgr.exportSlot('slot1')!;
    const panel = new SavePanel(root, mgr);
    panel.importText('nope');
    expect(root.querySelector('.sv-msg')!.textContent).toContain('not a valid');
    panel.importText(text); // slot1 is occupied
    expect((root.querySelector('.sv-confirm') as HTMLElement).hidden).toBe(false);
    root.querySelector<HTMLButtonElement>('.sv-yes')!.click();
    expect(root.querySelector('.sv-msg')!.textContent).toContain('Imported');
  });

  it('the pause menu has a SAVE tab with the slots; loading a slot closes the menu', () => {
    const w = world();
    const mgr = new SaveManager(new SaveStore(memStore())); mgr.bind(w.parts);
    const menu = new Menu(root, {}, { saves: mgr, storage: null, openOnPointerUnlock: false });
    menu.open();
    root.querySelector<HTMLButtonElement>('.menu-tab[data-tab="save"]')!.click();
    expect(menu.tabName).toBe('save');
    expect(root.querySelector('.sv-slot')).not.toBeNull();
    root.querySelector<HTMLButtonElement>('.sv-slot[data-slot="slot2"] .sv-save')!.click();
    expect(mgr.slot('slot2').empty).toBe(false);
    root.querySelector<HTMLButtonElement>('.sv-slot[data-slot="slot2"] .sv-load')!.click();
    expect(menu.isOpen).toBe(false); // loading closes the menu so the game resumes
  });

  it('a menu without saves has no SAVE tab', () => {
    new Menu(root, {}, { storage: null, openOnPointerUnlock: false });
    expect(root.querySelector<HTMLElement>('.menu-tab[data-tab="save"]')!.hidden).toBe(true);
  });

  it('the phone has a Save app', () => {
    const w = world();
    const mgr = new SaveManager(new SaveStore(memStore())); mgr.bind(w.parts);
    const phone = new Phone();
    const hud = new PhoneHud(root, phone, { saves: mgr });
    hud.toggle();
    const tab = root.querySelector<HTMLButtonElement>('[data-app="save"]')!;
    tab.click();
    expect(root.querySelectorAll('.ph-body .sv-slot').length).toBe(4);
    root.querySelector<HTMLButtonElement>('.ph-body .sv-slot[data-slot="slot3"] .sv-save')!.click();
    expect(mgr.slot('slot3').empty).toBe(false);
    // a phone without saves has no Save app
    const root2 = document.createElement('div'); document.body.appendChild(root2);
    new PhoneHud(root2, new Phone()).toggle();
    expect([...root2.querySelectorAll<HTMLElement>('.ph-app')].map((x) => x.dataset.app)).toEqual(['messages', 'goals']);
  });
});


describe('the hands in the save', () => {
  const handsPart = () => {
    const state: { d: unknown; resets: number } = { d: { bottles: 0, bricks: 0, pistol: false, mag: 0, reserve: 0, current: 'fists' }, resets: 0 };
    return { state, hands: { serialize: () => state.d, restore: (d: unknown) => { state.d = d; }, reset: () => { state.resets++; state.d = { bottles: 0, bricks: 0, pistol: false, mag: 0, reserve: 0, current: 'fists' }; } } };
  };
  it('are captured, survive the JSON round trip and are put back', () => {
    const w = world(), h = handsPart();
    w.parts.hands = h.hands;
    h.state.d = { bottles: 2, bricks: 1, pistol: true, mag: 7, reserve: 24, current: 'pistol' };
    const snap = JSON.parse(JSON.stringify(captureSave(w.parts, 5)));
    expect(snap.hands).toMatchObject(h.state.d as object);
    const w2 = world(), h2 = handsPart();
    w2.parts.hands = h2.hands;
    applySave(w2.parts, migrateSave(snap)!);
    expect(h2.state.d).toMatchObject(h.state.d as object);
  });
  it('an old save without them loads and leaves empty hands', () => {
    const w = world(), h = handsPart();
    w.parts.hands = h.hands;
    h.state.d = { bottles: 9, bricks: 9, pistol: true, mag: 1, reserve: 1, current: 'pistol' };
    const old = JSON.parse(JSON.stringify(captureSave(world().parts, 5)));
    expect(old.hands).toBeUndefined();
    const s = migrateSave(old)!;
    expect(s.hands).toBeUndefined();
    applySave(w.parts, s);
    expect(h.state.resets).toBe(1);
    expect(h.state.d).toMatchObject({ pistol: false, current: 'fists' });
    // a host that has no hands part at all still loads
    expect(() => applySave(world().parts, s)).not.toThrow();
  });
  it('a damaged hands block is cleaned, and New Game resets them', () => {
    const base = JSON.parse(JSON.stringify(captureSave(world().parts, 5)));
    const s = migrateSave({ ...base, hands: { bottles: 'x', pistol: true, mag: 500, reserve: -1, current: 'rocket' } })!;
    expect(s.hands).toMatchObject({ bottles: 0, bricks: 0, pistol: true, mag: 12, reserve: 0, current: 'fists' });
    expect(migrateSave({ ...base, hands: 'junk' })!.hands).toBeUndefined();
    const w = world(), h = handsPart();
    w.parts.hands = h.hands;
    const m = new SaveManager(new SaveStore(memStore()), { newGame: () => undefined });
    m.bind(w.parts);
    h.state.d = { bottles: 3, bricks: 0, pistol: false, mag: 0, reserve: 0, current: 'bottle' };
    m.newGame();
    expect(h.state.resets).toBe(1);
  });
});

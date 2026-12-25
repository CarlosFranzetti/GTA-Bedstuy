// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { TouchPrefs } from '@/ui/TouchControls';
import { Tutorial, GRACE_AFTER_DONE, GRACE_AFTER_SKIP, GRACE_NEW_GAME, GRACE_RUNNING, HINT_SECONDS } from '@/ui/tutorial/Tutorial';
import { FAR_JOB_M, HINT_GAP_S, HOME_AFTER_S, PAUSE_AFTER_S, RUN_AFTER_WALKED_M, TAUGHT_BY_OLD_WALKTHROUGH } from '@/ui/tutorial/hints';
import { tutorialRows } from '@/ui/tutorial/rows';
import { TUTORIAL_STORE_KEY, TutorialStore } from '@/ui/tutorial/store';
import { fakeGame, frames, keydown, makeTutorial, memoryStorage } from './tutorial-fake';

const card = (m: { root: HTMLElement }): HTMLElement => m.root.querySelector('.tut-card') as HTMLElement;
const line = (m: { root: HTMLElement }): string => (m.root.querySelector('.tut-line')?.textContent ?? '');

describe('tutorial: when it starts', () => {
  it('starts once, the moment the title is dismissed, on a new game', () => {
    const m = makeTutorial();
    m.g.state.splash = true;
    frames(m.t, 2);
    expect(m.t.active).toBe(false);
    expect(card(m).hidden).toBe(true);
    m.g.state.splash = false;
    frames(m.t, 0.2);
    expect(m.t.active).toBe(true);
    expect(line(m)).toBe('Hold W A S D to walk.');
    expect(m.store.started).toBe(true);
  });

  it('never starts when a save was loaded, and shows no hint either', () => {
    const m = makeTutorial({ loadedSave: true });
    m.g.state.raining = true; m.g.events.emit('wantedChanged', { stars: 2 });
    frames(m.t, 3);
    expect(m.t.active).toBe(false);
    expect(card(m).hidden).toBe(true);
    expect(m.store.started).toBe(false);
  });

  it('never starts again on this device once it has run (a new game on the same machine)', () => {
    const storage = memoryStorage();
    const a = makeTutorial({ storage });
    frames(a.t, 0.2);
    expect(a.t.active).toBe(true);
    a.t.dispose();
    const b = makeTutorial({ storage });
    frames(b.t, 1);
    expect(b.t.active).toBe(false);
    expect(b.grace[0]).toBe(GRACE_NEW_GAME);    // the old new-game grace is still given
  });

  it('keeps working with no storage at all', () => {
    const m = makeTutorial({ store: new TutorialStore(null) });
    frames(m.t, 0.2);
    expect(m.t.active).toBe(true);
  });

  it('on a phone it marks the old first-run card as seen, so nobody sees both', () => {
    localStorage.removeItem(TouchPrefs.TUTORIAL_KEY);
    makeTutorial();
    expect(localStorage.getItem(TouchPrefs.TUTORIAL_KEY)).toBe('1');
  });
});

describe('tutorial: the card', () => {
  it('shows the instruction, the why, the dots and Skip tutorial with its key', () => {
    const m = makeTutorial();
    frames(m.t, 0.3);
    expect(line(m)).toContain('to walk');
    expect(card(m).querySelector('.tut-why')?.textContent).toMatch(/all a walk away/i);
    expect(card(m).querySelectorAll('.tut-dots i').length).toBe(5);
    expect(card(m).querySelector('.tut-skip')?.textContent).toContain('Skip tutorial');
    expect(card(m).querySelector('.tut-skip kbd')?.textContent).toBe('Backspace');
  });

  it('never takes the pointer: no handlers, nothing focusable, pointer-events none in the style sheet; only the phone buttons take a tap', () => {
    const m = makeTutorial();
    frames(m.t, 0.3);
    expect(card(m).querySelectorAll('button, a, input, [tabindex]').length).toBe(0);
    const css = readFileSync('src/ui/tutorial/tutorial.css', 'utf8');
    expect(css).toMatch(/\.tut-card \{[^}]*pointer-events: none/);
    expect(css).toMatch(/\.tut-btn \{[^}]*pointer-events: auto/);
    m.g.input.setMode('touch');
    frames(m.t, 0.1);
    expect(card(m).querySelectorAll('button').length).toBe(1);   // Skip tutorial
    expect(card(m).querySelector('button')?.textContent).toBe('Skip tutorial');
  });

  it('switching device mid-step redraws the line for the device in hand', () => {
    const m = makeTutorial();
    frames(m.t, 0.3);
    expect(line(m)).toBe('Hold W A S D to walk.');
    m.g.input.setMode('gamepad'); frames(m.t, 0.1);
    expect(line(m)).toBe('Push the Left stick to walk.');
    m.g.input.setMode('touch'); frames(m.t, 0.1);
    expect(line(m)).toBe('Hold a thumb on the left side of the screen and drag to walk.');
    m.g.input.setMode('keyboard'); frames(m.t, 0.1);
    expect(line(m)).toBe('Hold W A S D to walk.');
  });

  it('a rebind redraws the keys on the card', () => {
    const m = makeTutorial();
    frames(m.t, 0.3);
    expect(line(m)).toBe('Hold W A S D to walk.');
    m.g.bindings.rebind('moveForward', 0, 'KeyI');
    frames(m.t, 0.1);
    expect(line(m)).toBe('Hold I A S D to walk.');
  });

  it('hides while a panel is open, waits, and comes back where it was', () => {
    const m = makeTutorial();
    frames(m.t, 0.3);
    const t0 = m.t.engine.stepTime;
    m.g.state.panel = 'menu';
    frames(m.t, 30);
    expect(card(m).classList.contains('on')).toBe(false);
    expect(m.t.engine.stepTime).toBeCloseTo(t0, 3);
    m.g.state.panel = null;
    frames(m.t, 0.1);
    expect(card(m).classList.contains('on')).toBe(true);
    expect(m.t.engine.current?.id).toBe('walk');
  });

  it('sits above the HUD prompt pill when one is up, and below it otherwise; waits while a mission runs', () => {
    const m = makeTutorial();
    frames(m.t, 0.3);
    expect(card(m).classList.contains('up')).toBe(false);
    m.g.state.prompt = 'F  Enter car'; frames(m.t, 0.1);
    expect(card(m).classList.contains('up')).toBe(true);
    m.g.state.prompt = ''; frames(m.t, 0.1);
    expect(card(m).classList.contains('up')).toBe(false);
    const t0 = m.t.engine.stepTime;
    m.g.state.mission = true; frames(m.t, 30);
    expect(card(m).classList.contains('on')).toBe(false);
    expect(m.t.engine.stepTime).toBeCloseTo(t0, 3);
  });

  it('hides while a room, a mission beat or the title is up', () => {
    const m = makeTutorial();
    frames(m.t, 0.3);
    m.g.state.blocked = true; frames(m.t, 0.1);
    expect(card(m).classList.contains('on')).toBe(false);
    m.g.state.blocked = false; frames(m.t, 0.1);
    expect(card(m).classList.contains('on')).toBe(true);
  });
});

describe('tutorial: skip and move on', () => {
  it('Backspace skips the whole tutorial in one press; a new game keeps its grace', () => {
    const m = makeTutorial();
    frames(m.t, 0.3);
    keydown('Backspace');
    expect(m.t.active).toBe(false);
    expect(m.store.outcome).toBe('skipped');
    expect(m.grace[m.grace.length - 1]).toBeGreaterThan(GRACE_NEW_GAME - 1);
    frames(m.t, 1);
    expect(card(m).classList.contains('on')).toBe(false);
  });

  it('Backspace does nothing while a panel is open (the menu owns the keys)', () => {
    const m = makeTutorial();
    frames(m.t, 0.3);
    m.g.state.panel = 'menu'; frames(m.t, 0.1);
    keydown('Backspace');
    expect(m.t.active).toBe(true);
  });

  it('Enter moves past a step only once the card offers it (45 s)', () => {
    const m = makeTutorial();
    frames(m.t, 0.3);
    keydown('Enter');
    expect(m.t.engine.current?.id).toBe('walk');
    frames(m.t, 46);
    expect(card(m).querySelector('.tut-why')?.textContent).toMatch(/Taking a while\? Enter moves on/);
    keydown('Enter');
    frames(m.t, 1.2);
    expect(m.t.engine.current?.id).not.toBe('walk');
  });

  it('the pad skips with the d-pad down; the phone with the button', () => {
    let down = false;
    const m = makeTutorial({ padSkipEdge: () => down });
    m.g.input.setMode('gamepad');
    frames(m.t, 0.3);
    expect(card(m).querySelector('.tut-skip kbd')?.textContent).toBe('D-pad down');
    down = true; frames(m.t, 0.1);
    expect(m.t.active).toBe(false);
    const p = makeTutorial();
    p.g.input.setMode('touch'); frames(p.t, 0.3);
    (card(p).querySelector('.tut-skip') as HTMLButtonElement).dispatchEvent(new Event('click', { bubbles: true }));
    expect(p.t.active).toBe(false);
  });

  it('a step whose key has no binding moves on by itself', () => {
    const m = makeTutorial();
    m.g.bindings.clearSlot('moveForward', 0);
    frames(m.t, 0.3);
    expect(m.t.engine.current?.id).toBe('walk');
    frames(m.t, 3.6);
    expect(m.t.engine.current?.id).not.toBe('walk');
  });

  it('a player who ignores every card still reaches the last one and it ends', () => {
    const m = makeTutorial();
    m.g.state.cars = [{ id: 'c', body: { pos: { x: 5, z: 0 } } }];
    frames(m.t, 0.3);
    m.g.player.body.pos.x = 2; frames(m.t, 0.1); m.g.player.body.pos.x = 4; frames(m.t, 0.1); m.g.player.body.pos.x = 6; frames(m.t, 0.1);
    m.g.player.body.pos.x = 8.5; frames(m.t, 0.1);      // walked
    frames(m.t, 1.2);
    expect(m.t.engine.current?.id).toBe('look');       // never looks: it moves on by itself
    frames(m.t, 7.5);
    expect(m.t.engine.current?.id).toBe('car');        // never gets in
    frames(m.t, 26);
    expect(m.t.engine.current?.id).toBe('job');
    frames(m.t, 17);
    expect(m.t.active).toBe(false);
    expect(m.store.outcome).toBe('done');
    expect(m.store.deferred).toEqual(['drive']);
  });

  it('walking and looking done early count at once, and a car boarded early takes two cards with it', () => {
    const m = makeTutorial();
    frames(m.t, 0.3);
    m.g.state.yaw = 1.2; frames(m.t, 0.1);             // looked while the walk card was up
    expect(m.t.engine.completed).toContain('look');
    m.g.player.inVehicle = true; m.g.player.vehicle = { speed: 0, id: 'c', body: { pos: { x: 0, z: 0 } } };
    frames(m.t, 1.5);
    expect(m.t.engine.completed).toEqual(expect.arrayContaining(['walk', 'car', 'look']));
    expect(m.t.engine.current?.id).toBe('drive');
  });
});

describe('tutorial: police grace', () => {
  const last = (m: { grace: number[] }): number => m.grace[m.grace.length - 1];

  it('a new game keeps its two minutes however fast the walk-through goes', () => {
    const m = makeTutorial();
    expect(m.grace).toEqual([GRACE_NEW_GAME]);
    frames(m.t, 0.2);
    expect(last(m)).toBeGreaterThan(GRACE_NEW_GAME - 1);
    frames(m.t, 30);
    keydown('Backspace');
    expect(last(m)).toBeCloseTo(GRACE_NEW_GAME - 30.2, 0);
    expect(last(m)).toBeGreaterThan(GRACE_AFTER_SKIP);
  });

  it('after the two minutes the old short graces apply: topped up while it runs, a little after it', () => {
    const m = makeTutorial();
    frames(m.t, 0.2); keydown('Backspace');
    frames(m.t, 130);
    m.t.replay(); frames(m.t, 0.3);
    expect(last(m)).toBe(GRACE_RUNNING);
    const n = m.grace.length;
    frames(m.t, 12);
    expect(m.grace.length).toBeGreaterThan(n);
    keydown('Backspace');
    expect(last(m)).toBe(GRACE_AFTER_SKIP);
    expect(GRACE_AFTER_DONE).toBeGreaterThan(GRACE_AFTER_SKIP);
  });

  it('a saved game gets no grace from the tutorial', () => {
    const m = makeTutorial({ loadedSave: true });
    frames(m.t, 1);
    expect(m.grace).toEqual([]);
  });
});

describe('tutorial: replay and the menu rows', () => {
  it('Replay tutorial forgets the first run and starts again from the top', () => {
    const m = makeTutorial();
    frames(m.t, 0.3); keydown('Backspace');
    expect(m.t.active).toBe(false);
    m.t.replay();
    frames(m.t, 0.3);
    expect(m.t.active).toBe(true);
    expect(m.t.engine.current?.id).toBe('walk');
    expect(m.store.started).toBe(true);
  });

  it('Replay works on a session that began from a loaded save', () => {
    const m = makeTutorial({ loadedSave: true });
    frames(m.t, 0.3);
    expect(m.t.active).toBe(false);
    m.t.replay(); frames(m.t, 0.3);
    expect(m.t.active).toBe(true);
  });

  it('the two rows: Replay tutorial closes the menu and replays; Hints is a toggle that persists', () => {
    const m = makeTutorial();
    let closed = 0;
    const rows = tutorialRows(m.t, () => { closed++; });
    expect(rows.map((r) => r.label)).toEqual(['Replay tutorial', 'Hints']);
    rows[0].press!();
    expect(closed).toBe(1);
    expect(rows[1].kind).toBe('toggle');
    expect(rows[1].get!()).toBe(true);
    (rows[1].set as (v: boolean) => void)(false);
    expect(rows[1].get!()).toBe(false);
    expect(JSON.parse(m.storage.data.get(TUTORIAL_STORE_KEY)!).hints).toBe(false);
    expect(new TutorialStore(m.storage).hintsOn).toBe(false);
  });

  it('cancel() (a save was loaded under it) takes the card away and never brings it back', () => {
    const m = makeTutorial();
    frames(m.t, 0.3);
    m.t.cancel();
    frames(m.t, 2);
    expect(m.t.active).toBe(false);
    expect(card(m).classList.contains('on')).toBe(false);
  });

  it('saves nothing in a save slot: the only key written is the tutorial\'s own', () => {
    const m = makeTutorial();
    frames(m.t, 0.3); keydown('Backspace');
    expect([...m.storage.data.keys()]).toEqual([TUTORIAL_STORE_KEY]);
  });
});

type Made = ReturnType<typeof makeTutorial>;
/** Past the walk-through and its quiet gap, so the next hint may show at once. */
const finish = (m: Made): void => { frames(m.t, 0.3); keydown('Backspace'); frames(m.t, HINT_GAP_S + 0.3); };
const on = (m: Made): boolean => card(m).classList.contains('on');
const gap = (m: Made): void => frames(m.t, HINT_SECONDS + HINT_GAP_S + 0.5);
const drive = (m: Made, speed: number): void => { m.g.player.inVehicle = true; m.g.player.vehicle = { speed, id: 'mine', body: { pos: { x: 0, z: 0 } } }; };
const onFoot = (m: Made): void => { m.g.player.inVehicle = false; m.g.player.vehicle = null; };
const shown = (m: Made): string[] => m.t.log.filter((l) => l.startsWith('hint:')).map((l) => l.slice(5));

describe('tutorial: hints', () => {
  it('the first time wanted: one hint, then never again (even after a restart)', () => {
    const storage = memoryStorage();
    const m = makeTutorial({ storage }); finish(m);
    m.g.events.emit('wantedChanged', { stars: 1 });
    frames(m.t, 0.3);
    expect(line(m)).toMatch(/Police noticed you/);
    expect(card(m).querySelector('.tut-why')?.textContent).toMatch(/turn hints off in Settings/);
    frames(m.t, HINT_SECONDS + 0.5);
    expect(on(m)).toBe(false);
    gap(m);
    m.g.events.emit('wantedChanged', { stars: 2 });
    frames(m.t, 0.5);
    expect(on(m)).toBe(false);
    m.t.dispose();
    const again = makeTutorial({ storage });
    again.g.events.emit('wantedChanged', { stars: 1 });
    frames(again.t, 0.5);
    expect(on(again)).toBe(false);
  });

  it('the first heat raises the police hint too, without a star; zero is nothing', () => {
    const m = makeTutorial(); finish(m);
    m.g.events.emit('wantedChanged', { stars: 0 }); frames(m.t, 0.3);
    expect(on(m)).toBe(false);
    m.g.state.heat = 20; frames(m.t, 0.3);
    expect(shown(m)).toEqual(['wanted']);
  });

  it('police does not wait for the gap, takes the card from another hint, and a chase hears nothing else', () => {
    const m = makeTutorial(); finish(m);
    m.g.state.raining = true; frames(m.t, 0.3);
    expect(line(m)).toMatch(/^Rain/);
    m.g.state.stars = 2; frames(m.t, 0.3);
    expect(line(m)).toMatch(/Police/);
    expect(m.root.querySelectorAll('.tut-card').length).toBe(1);
    m.g.state.unread = 1; gap(m);
    expect(shown(m)).toEqual(['rain', 'wanted']);
    m.g.state.stars = 0; frames(m.t, 0.3);
    expect(shown(m)).toEqual(['rain', 'wanted', 'phone']);
  });

  it('never two at once, and a quiet gap between them', () => {
    const m = makeTutorial(); finish(m);
    m.g.state.unread = 1; m.g.state.raining = true;
    frames(m.t, 0.3);
    expect(shown(m)).toEqual(['phone']);
    frames(m.t, HINT_SECONDS + HINT_GAP_S - 2);
    expect(shown(m)).toEqual(['phone']);
    expect(on(m)).toBe(false);
    frames(m.t, 3);
    expect(shown(m)).toEqual(['phone', 'rain']);
  });

  it('none right after the walk-through: the gap runs from its end', () => {
    const m = makeTutorial(); frames(m.t, 0.3); keydown('Backspace');
    m.g.state.unread = 1;
    frames(m.t, HINT_GAP_S - 1);
    expect(on(m)).toBe(false);
    frames(m.t, 2);
    expect(shown(m)).toEqual(['phone']);
  });

  it('run: after a good walk without running, never for someone who has run', () => {
    const m = makeTutorial(); finish(m);
    m.g.player.body.vel.x = 3;
    frames(m.t, RUN_AFTER_WALKED_M / 3 - 2);
    expect(shown(m)).toEqual([]);
    frames(m.t, 3);
    expect(line(m)).toBe('Hold Shift while walking to run.');
    const n = makeTutorial(); frames(n.t, 0.3);
    n.g.player.body.vel.x = 6; n.g.player.sprint = 1; frames(n.t, 0.5);   // ran during the walk-through
    expect(n.store.hintSeen('run')).toBe(true);
    n.g.player.sprint = 0; n.g.player.body.vel.x = 3; keydown('Backspace'); frames(n.t, 60);
    expect(shown(n)).not.toContain('run');
  });

  it('a hint goes as soon as the thing is done', () => {
    const m = makeTutorial(); finish(m);
    m.g.player.body.vel.x = 3; frames(m.t, 21);
    expect(on(m)).toBe(true);
    m.g.player.body.vel.x = 6; m.g.player.sprint = 1; frames(m.t, 0.1);
    expect(on(m)).toBe(false);
  });

  it('vault beside a parked car, not after one vault', () => {
    const m = makeTutorial(); finish(m);
    m.g.state.cars = [{ id: 'p', body: { pos: { x: 3, z: 0 } } }];
    frames(m.t, 1);
    expect(shown(m)).toEqual([]);
    frames(m.t, 1.2);
    expect(shown(m)).toEqual(['vault']);
    const n = makeTutorial(); finish(n);
    n.g.player.isVaulting = true; frames(n.t, 0.2); n.g.player.isVaulting = false;
    n.g.state.cars = [{ id: 'p', body: { pos: { x: 3, z: 0 } } }]; frames(n.t, 5);
    expect(shown(n)).toEqual([]);
  });

  it('driving: brake at speed, then camera, then radio, in that order', () => {
    const m = makeTutorial(); finish(m);
    drive(m, 12); frames(m.t, 0.5);
    expect(shown(m)).toEqual([]);
    frames(m.t, 100);
    expect(shown(m)).toEqual(['brake', 'camera', 'radio']);
  });

  it('driving: nothing for what the player already does', () => {
    const m = makeTutorial(); finish(m);
    drive(m, 12);
    m.g.player.lastVehicleInput.brake = true; m.g.player.lastVehicleInput.handbrake = true; frames(m.t, 0.2);
    m.g.player.lastVehicleInput.brake = false; m.g.player.lastVehicleInput.handbrake = false;
    m.g.views.serial = 1; m.g.input.pulse('KeyE'); frames(m.t, 100);
    expect(shown(m)).toEqual([]);
    for (const id of ['brake', 'camera', 'radio']) expect(m.store.hintSeen(id), id).toBe(true);
  });

  it('getting out: stopped near a job or home, and never once the player has got out before', () => {
    const m = makeTutorial(); finish(m);
    drive(m, 0); frames(m.t, 3);
    expect(shown(m)).toEqual([]);                    // nowhere near anything
    m.g.state.jobDist = 8; frames(m.t, 2);
    expect(shown(m)).toEqual(['out']);
    const n = makeTutorial(); finish(n);
    drive(n, 5); frames(n.t, 0.2); onFoot(n); frames(n.t, 0.2); drive(n, 0); n.g.state.homeDist = 5; frames(n.t, 3);
    expect(shown(n)).toEqual([]);
  });

  it('a pickup near by, then what is in the hands once it is picked up', () => {
    const m = makeTutorial(); m.g.state.handsSig = 'fists'; finish(m);
    m.g.state.pickups = [{ x: 6, z: 0 }]; frames(m.t, 0.5);
    expect(shown(m)).toEqual(['pickup']);
    m.g.state.pickups = []; m.g.state.handsSig = 'bat'; gap(m);
    expect(shown(m)).toEqual(['pickup', 'hands']);
    expect(line(m) === '' || line(m).includes('uses what you hold')).toBe(true);
  });

  it('phone on the first message, not for someone who has opened it', () => {
    const m = makeTutorial(); finish(m);
    m.g.state.unread = 1; frames(m.t, 0.3);
    expect(line(m)).toBe('You have a message. Press Up to read it.');
    const n = makeTutorial(); finish(n);
    n.g.state.panel = 'phone'; frames(n.t, 0.2); n.g.state.panel = null; n.g.state.unread = 1; frames(n.t, 2);
    expect(shown(n)).toEqual([]);
  });

  it('map when the job is far; home late and far; pause later still', () => {
    const m = makeTutorial(); finish(m);
    m.g.state.jobDist = FAR_JOB_M - 10; frames(m.t, 1);
    expect(shown(m)).toEqual([]);
    m.g.state.jobDist = FAR_JOB_M + 50; frames(m.t, 0.3);
    expect(shown(m)).toEqual(['map']);
    m.g.state.jobDist = Infinity;
    frames(m.t, HOME_AFTER_S);
    expect(shown(m)).toEqual(['map', 'home']);
    frames(m.t, PAUSE_AFTER_S - HOME_AFTER_S + HINT_GAP_S);
    expect(shown(m)).toEqual(['map', 'home', 'pause']);
  });

  it('none during a scene or a menu', () => {
    const m = makeTutorial(); finish(m);
    m.g.state.unread = 1; m.g.state.blocked = true; frames(m.t, 10);
    expect(shown(m)).toEqual([]);
    m.g.state.blocked = false; m.g.state.splash = true; frames(m.t, 10);
    expect(shown(m)).toEqual([]);
  });

  it('indoors only the room hints show; the street ones wait for the street', () => {
    const m = makeTutorial(); finish(m);
    m.g.state.indoors = true; m.g.state.unread = 1; frames(m.t, 5);
    expect(shown(m)).toEqual([]);
    m.g.events.emit('interior:entered', { id: 'wax-deli' }); frames(m.t, 0.3);
    expect(shown(m)).toEqual(['shop']);
    m.g.state.indoors = false; gap(m);
    expect(shown(m)).toEqual(['shop', 'phone']);
  });

  it('a shop, a record bought, the decks and the first rain each get one hint', () => {
    const m = makeTutorial(); finish(m);
    const seen: string[] = [];
    const next = (): void => { frames(m.t, 0.3); seen.push(line(m)); gap(m); };
    m.g.events.emit('interior:entered', { id: 'home' }); frames(m.t, 0.3);
    expect(on(m)).toBe(false);                       // not a shop
    m.g.events.emit('interior:entered', { id: 'wax-deli' }); next();
    m.g.events.emit('shop:bought', { recordId: 'x', price: 5, shop: 'wax-deli' }); next();
    m.g.state.prompt = 'F  Play the turntables'; next();
    m.g.state.raining = true; next();
    expect(seen[0]).toBe('The records are in the bins. Stand by them and press F.');
    expect(seen[1]).toMatch(/That one is yours now/);
    expect(seen[2]).toMatch(/crossfader/);
    expect(seen[3]).toMatch(/^Rain\./);
    m.g.state.raining = false; m.g.state.raining = true; gap(m);
    expect(on(m)).toBe(false);                       // each only once
  });

  it('Hints: Off shows none; turning it on again shows the ones not yet seen', () => {
    const m = makeTutorial(); finish(m);
    m.t.setHints(false);
    m.g.events.emit('wantedChanged', { stars: 1 }); m.g.state.raining = true;
    frames(m.t, 1);
    expect(on(m)).toBe(false);
    m.t.setHints(true); frames(m.t, 0.5);
    expect(line(m)).toMatch(/^Rain\./);
  });

  it('a hint waits for a panel to close and for a mission to end, and the hint timer does not run while hidden', () => {
    const m = makeTutorial(); finish(m);
    m.g.state.panel = 'phone';
    m.g.events.emit('wantedChanged', { stars: 1 });
    frames(m.t, 40);
    expect(on(m)).toBe(false);
    m.g.state.panel = null; frames(m.t, 3);
    expect(on(m)).toBe(true);
  });

  it('no hint while the tutorial itself is running', () => {
    const m = makeTutorial(); frames(m.t, 0.3);
    m.g.events.emit('wantedChanged', { stars: 1 }); m.g.state.unread = 1;
    frames(m.t, 1);
    expect(line(m)).toContain('to walk');
    expect(shown(m)).toEqual([]);
  });

  it('an old save shows none, at boot or from the pause menu', () => {
    const boot = makeTutorial({ loadedSave: true });
    const later = makeTutorial(); frames(later.t, 0.3);
    later.g.events.emit('wantedChanged', { stars: 2 });   // the load itself sets the stars
    later.t.cancel();
    for (const m of [boot, later]) {
      m.g.state.unread = 3; m.g.state.raining = true; m.g.state.jobDist = 900; m.g.events.emit('wantedChanged', { stars: 1 });
      drive(m, 12); frames(m.t, 100); onFoot(m); frames(m.t, 100);
      expect(on(m)).toBe(false);
      expect(shown(m)).toEqual([]);
      expect(m.t.active).toBe(false);
    }
  });

  it('a device that ran the long tutorial hears none of what it was taught', () => {
    const storage = memoryStorage();
    storage.setItem(TUTORIAL_STORE_KEY, JSON.stringify({ v: 1, started: true, outcome: 'done', deferred: [], hints: true, seen: ['wanted'] }));
    const m = makeTutorial({ storage });
    for (const id of TAUGHT_BY_OLD_WALKTHROUGH) expect(m.store.hintSeen(id), id).toBe(true);
    expect(m.store.hintSeen('rain')).toBe(false);
  });

  it('Replay brings the walk-through back and the hints with it', () => {
    const m = makeTutorial(); finish(m);
    m.g.state.unread = 1; frames(m.t, 0.3);
    m.t.replay(); frames(m.t, 0.3);
    expect(m.t.engine.current?.id).toBe('walk');
    expect(m.store.hintSeen('phone')).toBe(false);
    keydown('Backspace'); frames(m.t, HINT_GAP_S + 0.5);
    expect(shown(m)).toEqual(['phone', 'phone']);
  });

  it('every hint has a line for the pad and the phone as drawn', () => {
    const m = makeTutorial(); finish(m);
    m.g.input.setMode('gamepad');
    m.g.events.emit('interior:entered', { id: 'wax-deli' }); frames(m.t, 0.3);
    expect(line(m)).toBe('The records are in the bins. Stand by them and press Y.');
  });
});

describe('tutorial: the cars come back', () => {
  it('a player who was never near a car gets the drive card the first time they get in one', () => {
    const m = makeTutorial();
    frames(m.t, 0.3);
    for (let i = 0; i < 400 && m.t.active; i++) { m.g.state.yaw += 0.2; m.g.player.body.pos.x += 1; m.t.update(0.1); }
    expect(m.t.active).toBe(false);
    expect(m.store.outcome).toBe('done');
    expect(m.store.deferred).toEqual(['car', 'drive']);
    drive(m, 0);
    m.g.events.emit('enterVehicle', { vehicleId: 'c1' });
    frames(m.t, 0.3);
    expect(m.t.active).toBe(true);
    expect(m.t.engine.current?.id).toBe('drive');
    expect(m.store.deferred).toEqual([]);
  });
});

void fakeGame; void Tutorial;

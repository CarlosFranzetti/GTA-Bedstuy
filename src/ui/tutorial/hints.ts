/**
 * One-time hints: one line, shown once, remembered. After the short walk-through they teach the rest, each when its moment comes.
 * Each is data: an id, a line per device (tokens as in steps.ts), `watch` (counts what the player is doing), `when` (the moment),
 * `done` (the player already did it: never shown) or an event that raises it. The order here is the priority when two are ready.
 * "Jump: climb over" when pinned between cars is the host's own toast (main.ts, `player.vaultPrompt`) and stays as it is.
 */
import type { Device, TutorialCtx } from './types';

/** A hint's own counters, kept for the session. */
export type HintMemory = Record<string, number>;

export interface HintDef {
  id: string;
  text: Record<Device, string>;
  /** Every frame the game is live: count, note baselines. `dt` is seconds. */
  watch?: (c: TutorialCtx, m: HintMemory, dt: number) => void;
  /** Raised by the frame test... */
  when?: (c: TutorialCtx, m: HintMemory) => boolean;
  /** ...or by one of the game's events (the Tutorial class listens). */
  event?: 'wantedChanged' | 'interior:entered' | 'shop:bought';
  /** For events: the payload must match. */
  match?: (payload: unknown) => boolean;
  /** The player has done it: marked seen without showing, or taken off the screen. */
  done?: (c: TutorialCtx, m: HintMemory) => boolean;
  /** May show inside a room (the rest wait for the street). */
  indoors?: boolean;
  /** Does not wait its turn, replaces the hint on screen, and is the only one during a chase. */
  urgent?: boolean;
  /** Needs the nearest car, pickup or hands scan. */
  scans?: boolean;
}

/** Seconds of play between one hint leaving and the next: long enough to read it and try it, short enough that a first drive hears all of its own. */
export const HINT_GAP_S = 20;
export const RUN_AFTER_WALKED_M = 60;
export const BESIDE_CAR_M = 4;
export const CAMERA_AFTER_DRIVING_S = 20;
export const RADIO_AFTER_DRIVING_S = 40;
export const FAR_JOB_M = 150;
export const HOME_AFTER_S = 180;
export const PAUSE_AFTER_S = 300;

const same = (s: string): Record<Device, string> => ({ keyboard: s, gamepad: s, touch: s });
/** Add `dt` while `on`, start again when not: "for so many seconds in a row". */
const held = (m: HintMemory, k: string, on: boolean, dt: number): void => { m[k] = on ? (m[k] ?? 0) + dt : 0; };
const add = (m: HintMemory, k: string, v: number): void => { m[k] = (m[k] ?? 0) + v; };
/** Times an action was pressed since this hint began to watch. */
const pressed = (c: TutorialCtx, m: HintMemory, code: string): boolean => c.presses(code) > (m[`p:${code}`] ?? Infinity);
const baseline = (c: TutorialCtx, m: HintMemory, ...codes: string[]): void => { for (const code of codes) m[`p:${code}`] ??= c.presses(code); };
const driving = (c: TutorialCtx, m: HintMemory, dt: number): void => { if (c.inVehicle && c.speed > 2) add(m, 'drive', dt); };

export const HINTS: readonly HintDef[] = [
  {
    id: 'wanted',
    urgent: true,
    event: 'wantedChanged',
    match: (p) => ((p as { stars?: number }).stars ?? 0) > 0,
    when: (c) => c.stars > 0 || c.heat >= 1,
    text: same('Police noticed you. Get out of sight; standing still gets you busted.'),
  },
  {
    id: 'shop',
    indoors: true,
    event: 'interior:entered',
    match: (p) => (p as { id?: string }).id === 'wax-deli',
    text: {
      keyboard: 'The records are in the bins. Stand by them and press {enter}.',
      gamepad: 'The records are in the bins. Stand by them and press {enter}.',
      touch: 'The records are in the bins. Stand by them and tap {enter}.',
    },
  },
  {
    id: 'record',
    indoors: true,
    event: 'shop:bought',
    text: {
      keyboard: 'That one is yours now. Play it on the decks at home or at the club.',
      gamepad: 'That one is yours now. Play it on the decks at home or at the club.',
      touch: 'That one is yours now. Play it on the decks at home or at the club.',
    },
  },
  {
    id: 'decks',
    indoors: true,
    when: (c) => /turntables|the decks/i.test(c.prompt),
    text: {
      keyboard: 'On the decks, match the tempo, line up the beats, then slide the crossfader on a bar line.',
      gamepad: 'On the decks, match the tempo, line up the beats, then slide the crossfader on a bar line.',
      touch: 'On the decks, match the tempo, line up the beats, then slide the crossfader on a bar line.',
    },
  },
  {
    id: 'vault',
    scans: true,
    watch: (c, m, dt) => held(m, 'beside', !c.inVehicle && c.nearCar <= BESIDE_CAR_M, dt),
    when: (_c, m) => m.beside >= 1.5,
    done: (c) => c.vaulting,
    text: {
      keyboard: 'Run at a parked car\u2019s hood and press {jump} to vault.',
      gamepad: 'Run at a parked car\u2019s hood and press {jump} to vault.',
      touch: 'Run at a parked car\u2019s hood and tap {jump} to vault.',
    },
  },
  {
    id: 'pickup',
    scans: true,
    when: (c) => !c.inVehicle && c.nearPickup <= 10,
    done: (c, m) => { if (c.handsSig === '') return false; const was = m.sig; m.sig = hash(c.handsSig); return was !== undefined && was !== m.sig; },
    text: same('Walk over the glow on the ground to pick it up.'),
  },
  {
    id: 'hands',
    scans: true,
    watch: (c, m) => {
      baseline(c, m, 'ActionButton', 'ItemNext', 'ItemPrev');
      if (c.handsSig === '') return;
      const h = hash(c.handsSig);
      m.sig ??= h;
      if (h !== m.sig && !c.inVehicle) m.got = 1;
    },
    when: (c, m) => !!m.got && !c.inVehicle,
    done: (c, m) => pressed(c, m, 'ActionButton') && (c.device === 'touch' || pressed(c, m, 'ItemNext') || pressed(c, m, 'ItemPrev')),
    text: {
      keyboard: '{attack} uses what you hold. {itemNext} changes it.',
      gamepad: '{attack} uses what you hold. {itemNext} changes it.',
      touch: 'Tap {=ACT} to use it. Tap the item icon to swap.',
    },
  },
  {
    id: 'brake',
    watch: (c, m, dt) => {
      held(m, 'fast', c.inVehicle && c.speed > 8, dt);
      if (c.inVehicle && c.speed > 2) { if (c.braking) m.brake = 1; if (c.handbraking) m.hand = 1; }
    },
    when: (_c, m) => m.fast >= 1,
    done: (_c, m) => !!m.brake && !!m.hand,
    text: {
      keyboard: 'Hold {moveBack} to brake. {handbrake} is the handbrake.',
      gamepad: 'Hold {moveBack} to brake. {handbrake} is the handbrake.',
      touch: 'Tap {=BRAKE} to brake, {=HAND} for the handbrake.',
    },
  },
  {
    id: 'camera',
    watch: (c, m, dt) => { driving(c, m, dt); if (c.inVehicle) m.view ??= c.viewSerial; },
    when: (c, m) => c.inVehicle && m.drive >= CAMERA_AFTER_DRIVING_S,
    done: (c, m) => m.view !== undefined && c.viewSerial !== m.view,
    text: {
      keyboard: '{camera} changes the view. Hold {lookBack} to look back.',
      gamepad: '{camera} changes the view. Hold {lookBack} to look back.',
      touch: 'Tap {=VIEW} to change view. Hold {=BACK} to look back.',
    },
  },
  {
    id: 'radio',
    watch: (c, m, dt) => { driving(c, m, dt); baseline(c, m, 'KeyE', 'RadioPrev'); },
    when: (c, m) => c.inVehicle && m.drive >= RADIO_AFTER_DRIVING_S,
    done: (c, m) => pressed(c, m, 'KeyE') || pressed(c, m, 'RadioPrev'),
    text: {
      keyboard: 'Radio: {radioNext} for the next station, {radioPrev} to go back.',
      gamepad: 'Radio: {radioNext} for the next station, {radioPrev} to go back.',
      touch: 'Tap {=RADIO} for the next station.',
    },
  },
  {
    id: 'out',
    watch: (c, m, dt) => {
      if (c.inVehicle) m.in = 1; else if (m.in) m.left = 1;
      held(m, 'stop', c.inVehicle && c.speed < 0.5 && (c.homeDist < 20 || c.jobDist < 15), dt);
    },
    when: (_c, m) => m.stop >= 1.5,
    done: (_c, m) => !!m.left,
    text: {
      keyboard: 'Press {enter} to get out. The car stays put.',
      gamepad: 'Press {enter} to get out. The car stays put.',
      touch: 'Tap {=EXIT} to get out. The car stays put.',
    },
  },
  {
    id: 'run',
    watch: (c, m, dt) => { if (!c.inVehicle && c.sprint < 0.2 && c.speed > 0.5) add(m, 'walked', c.speed * dt); },
    when: (c, m) => !c.inVehicle && m.walked >= RUN_AFTER_WALKED_M,
    done: (c) => !c.inVehicle && c.sprint > 0.6 && c.speed > 4,
    text: {
      keyboard: 'Hold {sprint} while walking to run.',
      gamepad: 'Hold {sprint} while walking to run.',
      touch: 'Tap {sprint} to run. Tap it again to stop.',
    },
  },
  {
    id: 'phone',
    when: (c) => c.unread > 0,
    done: (c) => c.panel === 'phone',
    text: {
      keyboard: 'You have a message. Press {phone} to read it.',
      gamepad: 'You have a message. Press {phone} to read it.',
      touch: 'You have a message. Tap {phone} to read it.',
    },
  },
  {
    id: 'map',
    when: (c) => c.jobDist > FAR_JOB_M && c.jobDist < Infinity,
    done: (c) => c.panel === 'map' || c.waypoint,
    text: {
      keyboard: 'Far job? Press {map} and click to drop a waypoint.',
      gamepad: 'Far job? Open Map on the phone and drop a waypoint.',
      touch: 'Far job? Open Map on the phone and drop a waypoint.',
    },
  },
  {
    id: 'home',
    watch: (c, m, dt) => { add(m, 't', dt); baseline(c, m, 'PointKey'); if (!c.indoors && c.homeDist > 60 && c.homeDist < Infinity) m.away = 1; },
    when: (c, m) => m.t >= HOME_AFTER_S && c.homeDist > 80 && c.homeDist < Infinity,
    done: (c, m) => pressed(c, m, 'PointKey') || (!!m.away && c.homeDist < 15),
    text: {
      keyboard: '{pointAt} points the arrow home, to the green awning.',
      gamepad: 'Home is the green awning. The map shows the way.',
      touch: 'Tap the arrow at the top to point it home.',
    },
  },
  {
    id: 'pause',
    watch: (_c, m, dt) => add(m, 't', dt),
    when: (c, m) => m.t >= PAUSE_AFTER_S && !c.inVehicle && c.heat < 1,
    done: (c) => c.panel === 'menu',
    text: {
      keyboard: 'Press {pause} to pause. Settings, Controls and Save are there.',
      gamepad: 'Press {pause} to pause. Settings, Controls and Save are there.',
      touch: 'The pause button, top right, has Settings, Controls and Save.',
    },
  },
  {
    id: 'rain',
    when: (c) => c.raining,
    text: {
      keyboard: 'Rain. It will pass. The city looks its best wet.',
      gamepad: 'Rain. It will pass. The city looks its best wet.',
      touch: 'Rain. It will pass. The city looks its best wet.',
    },
  },
];

/** A short number for a long string, so a hint can remember what the hands held. */
function hash(s: string): number { let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }

/** The hints that teach what the old walk-through taught (all but the police one, which it had too). */
export const TAUGHT_BY_OLD_WALKTHROUGH: readonly string[] = ['vault', 'pickup', 'hands', 'brake', 'camera', 'radio', 'out', 'run', 'phone', 'map', 'home', 'pause'];

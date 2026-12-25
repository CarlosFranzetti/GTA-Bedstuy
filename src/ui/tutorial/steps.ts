/**
 * The walk-through, as data: five cards (owner, 25 Dec: "Make it shorter"); everything else is a one-time hint (hints.ts) shown
 * when its moment comes. Add, remove or reorder steps here and nothing else changes. Every step has a line per device
 * (keyboard and mouse, pad, touch); the keys in the lines are tokens, so they follow the binding table and a rebind.
 *
 * Voice: dry, friendly, a little Brooklyn. Short. No exclamation marks. No other game is named.
 * Tokens: {jump} = the key, pad button or touch caption bound to the action now; {=EXIT} = a literal cap; {move} and {look} = the
 * four movement keys, or the stick; {confirm} = click or the pad's A; {pause} = Esc or the pad's menu button.
 */
import type { StepDef, StepState } from './types';

const TAU = Math.PI * 2;
const angDiff = (a: number, b: number): number => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const add = (s: StepState, k: string, v: number): number => (s.acc[k] = (s.acc[k] ?? 0) + v);
/** Looking never holds anyone up: the card moves on by itself (the follow camera does the work anyway). */
export const LOOK_SECONDS = 6;
/**
 * A player who ignores the car, or sits in it, still reaches the last card. The card is offered whether or not a car is near: in the
 * real game the nearest parked one to the start was 58 to 79 m away (25 Dec), and 35 s is room to jog to it.
 */
export const CAR_PATIENCE_S = 35;
export const DRIVE_PATIENCE_S = 30;

export const STEPS: readonly StepDef[] = [
  {
    id: 'walk',
    text: { keyboard: 'Hold {move} to walk.', gamepad: 'Push the {move} to walk.', touch: 'Hold a thumb on the left side of the screen and drag to walk.' },
    plain: { keyboard: 'Hold {moveForward} to go forward. {moveLeft} and {moveRight} go left and right.', gamepad: 'Push the left stick forward.', touch: 'Press and hold on the left half, then drag the way you want to go.' },
    why: 'The stoops, the avenue and the corner store are all a walk away.',
    background: true,
    when: (c) => !c.inVehicle,
    already: (c) => c.inVehicle,
    start: (c, s) => { s.acc.x = c.x; s.acc.z = c.z; },
    done: (c, s) => { const d = Math.hypot(c.x - (s.acc.x ?? c.x), c.z - (s.acc.z ?? c.z)); s.acc.x = c.x; s.acc.z = c.z; if (d < 3) add(s, 'dist', d); return (s.acc.dist ?? 0) >= 8; },
  },
  {
    id: 'look',
    text: { keyboard: 'Move the mouse to look around.', gamepad: 'Push the {look} to look around.', touch: 'Drag on the right side of the screen to look around.' },
    plain: { keyboard: 'Slide the mouse side to side. If the view will not turn, click the game once.', gamepad: 'Push the {look} left or right.', touch: 'Put a thumb on the right half of the screen and drag.' },
    why: 'Worth knowing who is behind you.',
    background: true,
    auto: LOOK_SECONDS,
    start: (c, s) => { s.acc.prev = c.yaw; },
    done: (c, s) => { add(s, 'turn', Math.abs(angDiff(c.yaw, s.acc.prev ?? c.yaw))); s.acc.prev = c.yaw; return (s.acc.turn ?? 0) >= 1.1; },
  },
  {
    id: 'car',
    text: { keyboard: 'Walk up to a car and press {enter} to get in.', gamepad: 'Walk up to a car and press {enter} to get in.', touch: 'Walk up to a car and tap {enter} to get in.' },
    plain: { keyboard: 'Stand beside a door of any parked car and press {enter}.', gamepad: 'Stand beside a door of any parked car and press {enter}.', touch: 'Stand beside a door of any parked car. The {=CAR} button lights up. Tap it.' },
    why: 'Walking is fine. Driving is faster.',
    patience: CAR_PATIENCE_S,
    when: (c) => !c.inVehicle,
    already: (c) => c.inVehicle,
    done: (c) => c.inVehicle,
  },
  {
    id: 'drive',
    text: { keyboard: 'Hold {moveForward} to drive. {moveLeft} and {moveRight} steer.', gamepad: 'Pull {moveForward} to drive. Steer with the {moveLeft}.', touch: 'Hold {=GAS} to drive. Steer with your left thumb.' },
    why: 'Take the road. Mind the pedestrians.',
    patience: DRIVE_PATIENCE_S,
    when: (c) => c.inVehicle,
    done: (c, s, dt) => { if (c.inVehicle && c.speed > 4) add(s, 'moving', dt); return (s.acc.moving ?? 0) >= 1.5; },
  },
  {
    id: 'job',
    last: true,
    text: { keyboard: 'Follow the arrow at the top to the nearest job.', gamepad: 'Follow the arrow at the top to the nearest job.', touch: 'Follow the arrow at the top to the nearest job.' },
    why: 'Jobs start at the markers on the map. Go and find one.',
    auto: 10,
  },
];

export const STEP_IDS: readonly string[] = STEPS.map((s) => s.id);
export const stepById = (id: string): StepDef | undefined => STEPS.find((s) => s.id === id);

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Phone } from '@/game/Phone';
import { PhoneHud } from '@/ui/PhoneHud';
import { PanelManager } from '@/ui/PanelManager';
import { SaveManager, SaveStore } from '@/ui/GameSave';

let root: HTMLElement;
let phone: Phone;
let hud: PhoneHud;
let reached: string[];

const press = (code: string): KeyboardEvent => {
  const e = new KeyboardEvent('keydown', { code, key: code.replace('Key', '').replace(/^Arrow/, 'Arrow'), bubbles: true, cancelable: true });
  document.dispatchEvent(e);
  return e;
};
const app = (): string => root.querySelector<HTMLElement>('.ph-panel')!.dataset.app!;
const selected = (): string => root.querySelector<HTMLElement>('.ph-body .sel')?.dataset.app ?? '';

beforeEach(() => {
  document.body.className = '';
  document.body.innerHTML = '';
  root = document.createElement('div');
  document.body.appendChild(root);
  phone = new Phone();
  phone.text('Ms. Odette', 'Buy three records.');
  phone.text('Rico', 'Where are you?');
  hud = new PhoneHud(root, phone);
  reached = [];
  // a bubble-phase listener standing in for the game's Input: swallowed keys must never get here
  window.addEventListener('keydown', (e) => reached.push(e.code));
});

describe('phone keyboard', () => {
  afterEach(() => hud.dispose()); // an open phone left behind would keep taking the next test's keys
  it('open phone marks the body and swallows arrow keys before they reach the camera', () => {
    hud.toggle();
    expect(document.body.classList.contains('phone-open')).toBe(true);
    expect(document.body.classList.contains('ui-panel-open')).toBe(true);
    for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
      const e = press(k);
      expect(e.defaultPrevented, k).toBe(true);
    }
    expect(reached.filter((c) => c.startsWith('Arrow'))).toEqual([]);
  });

  it('arrows move over the app grid, two across', () => {
    hud.toggle();
    expect(app()).toBe('home');
    expect(selected()).toBe('messages');
    press('ArrowRight'); expect(selected()).toBe('goals');
    press('ArrowLeft'); expect(selected()).toBe('messages');
    press('ArrowDown'); expect(phone.isOpen).toBe(false); // no hooks and no saves: one row, so down backs out
  });

  it('Enter opens an app and a thread; Backspace goes back one step at a time, then closes', () => {
    hud.toggle();
    press('Enter'); expect(app()).toBe('messages');
    const rows = () => Array.from(root.querySelectorAll('.ph-contact'));
    expect(rows()[0].classList.contains('sel')).toBe(true);
    press('ArrowDown');
    expect(rows()[1].classList.contains('sel')).toBe(true);
    press('Enter');
    expect(root.querySelector('.ph-title')!.textContent).toBe('Ms. Odette');
    expect(Array.from(root.querySelectorAll('.ph-text')).map((n) => n.textContent)).toEqual(['Buy three records.']);
    press('Backspace'); expect(rows()[1].classList.contains('sel')).toBe(true); // back on the person you came from
    press('Backspace'); expect(app()).toBe('home'); expect(selected()).toBe('messages');
    press('Backspace'); expect(phone.isOpen).toBe(false);
  });

  it('down past the last row goes back; a held key stops at the end instead', () => {
    hud.toggle(); press('Enter');
    press('ArrowDown');
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowDown', key: 'ArrowDown', repeat: true, bubbles: true, cancelable: true }));
    expect(app()).toBe('messages');
    press('ArrowDown'); expect(app()).toBe('home');
  });

  it('Escape goes through the PanelManager: back one step, then closed and the keys are the game\'s again', () => {
    const panels = new PanelManager(document);
    panels.register({ id: 'phone', isOpen: () => hud.isOpen, close: () => { if (hud.isOpen) hud.toggle(); }, back: () => hud.navigate('back') });
    hud.toggle(); panels.sync();
    press('Enter'); expect(app()).toBe('messages');
    expect(press('Escape').defaultPrevented).toBe(true);
    expect(app()).toBe('home');
    expect(press('Escape').defaultPrevented).toBe(true);
    expect(phone.isOpen).toBe(false);
    expect(document.body.classList.contains('phone-open')).toBe(false);
    expect(document.body.classList.contains('ui-panel-open')).toBe(false);
    expect(press('ArrowLeft').defaultPrevented).toBe(false);
    panels.dispose();
  });

  it('with every hook: six apps, Map closes the phone and calls the game, a new text shows as a count', () => {
    document.body.innerHTML = ''; root = document.createElement('div'); document.body.appendChild(root);
    const went: string[] = [];
    const p = new Phone(); p.text('Rico', 'hi');
    hud = new PhoneHud(root, p, { saves: new SaveManager(new SaveStore(null)), apps: { map: () => went.push('map'), radio: () => went.push('radio'), settings: () => went.push('settings') } });
    hud.toggle();
    expect(Array.from(root.querySelectorAll<HTMLElement>('.ph-app')).map((b) => b.dataset.app)).toEqual(['messages', 'goals', 'map', 'radio', 'save', 'settings']);
    expect(root.querySelector('.ph-app-badge')!.textContent).toBe('1');
    press('ArrowDown'); expect(selected()).toBe('map');
    press('Enter');
    expect(went).toEqual(['map']); expect(p.isOpen).toBe(false);
    hud.toggle();
    expect(root.querySelector('.ph-app-badge')).toBeNull();
    press('ArrowDown'); press('ArrowDown'); press('ArrowDown'); // bottom row, then closed
    expect(p.isOpen).toBe(false);
  });

  it('save: arrows skip the tucked-away export and import until they are opened', () => {
    hud.dispose(); document.body.innerHTML = ''; root = document.createElement('div'); document.body.appendChild(root);
    hud = new PhoneHud(root, new Phone(), { saves: new SaveManager(new SaveStore(null)) });
    hud.toggle();
    root.querySelector<HTMLElement>('[data-app="save"]')!.click();
    const walk = (): string[] => {
      const seen: string[] = [];
      for (let i = 0; i < 30; i++) { seen.push(root.querySelector('.ph-body .sel')!.textContent!); press('ArrowRight'); }
      for (let i = 0; i < 30; i++) press('ArrowLeft');
      return seen;
    };
    expect(walk()).not.toContain('Import file...');
    root.querySelector<HTMLElement>('.ph-save-more')!.click();
    expect(walk()).toContain('Import file...');
    expect(walk()).toContain('Paste or copy save text');
  });

  it('WASD still reaches the game while the phone is open (walk and read the Next arrow)', () => {
    hud.toggle();
    press('KeyW');
    expect(reached).toContain('KeyW');
  });

  it('gamepad: navigate() drives the apps and back closes', () => {
    hud.toggle();
    hud.navigate('right'); hud.navigate('confirm'); expect(app()).toBe('next');
    hud.navigate('back'); expect(selected()).toBe('goals');
    hud.navigate('back'); expect(phone.isOpen).toBe(false);
  });

  it('releases the pointer lock when it opens (mouse look stops)', () => {
    const exit = vi.fn();
    Object.defineProperty(document, 'pointerLockElement', { value: root, configurable: true });
    (document as unknown as { exitPointerLock: () => void }).exitPointerLock = exit;
    hud.toggle();
    expect(exit).toHaveBeenCalled();
    Object.defineProperty(document, 'pointerLockElement', { value: null, configurable: true });
  });
});

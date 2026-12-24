// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Credits, SPEED } from '@/ui/Credits';
import { Hud } from '@/ui/Hud';
import { allPeople, OWNER } from '@/ui/creditsData';

describe('Credits roll', () => {
  let parent: HTMLElement;
  beforeEach(() => { parent = document.createElement('div'); document.body.appendChild(parent); });
  afterEach(() => { parent.remove(); });
  const key = (code: string, target: EventTarget = document.body) => target.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));

  it('starts hidden, lists everyone, and opens / closes with callbacks', () => {
    const onOpen = vi.fn(), onClose = vi.fn();
    const c = new Credits(parent, { onOpen, onClose });
    expect(c.root.hidden).toBe(true);
    c.open();
    expect(c.isOpen).toBe(true);
    expect(c.root.hidden).toBe(false);
    expect(onOpen).toHaveBeenCalledTimes(1);
    for (const p of allPeople()) expect(c.root.textContent, p.name).toContain(p.name);
    expect(c.root.textContent).toContain('AI agents');
    c.close();
    expect(c.root.hidden).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
    c.close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape and Backspace, eats the key, and ignores keys while closed', () => {
    const c = new Credits(parent);
    const spy = vi.fn();
    window.addEventListener('keydown', spy);
    key('Escape');
    expect(spy).toHaveBeenCalledTimes(1); // closed: the key passes on to the pause menu
    c.open();
    key('Escape');
    expect(c.isOpen).toBe(false);
    expect(spy).toHaveBeenCalledTimes(1); // swallowed while open
    c.open();
    key('Backspace');
    expect(c.isOpen).toBe(false);
    window.removeEventListener('keydown', spy);
  });

  it('closes with the close button and with gamepad B; other pad input is eaten while open', () => {
    const c = new Credits(parent);
    expect(c.navigate('back')).toBe(false);
    c.open();
    c.root.querySelector<HTMLButtonElement>('.cr-x')!.click();
    expect(c.isOpen).toBe(false);
    c.open();
    expect(c.navigate('down')).toBe(true);
    expect(c.isOpen).toBe(true);
    expect(c.navigate('back')).toBe(true);
    expect(c.isOpen).toBe(false);
  });

  it('does not let a press reach the overlay (it would start the game)', () => {
    const c = new Credits(parent);
    const seen = vi.fn();
    parent.addEventListener('pointerdown', seen);
    c.open();
    c.root.querySelector('.cr-x')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(seen).not.toHaveBeenCalled();
  });

  it('is a plain list under reduced motion (no auto scroll)', () => {
    const mm = vi.fn().mockReturnValue({ matches: true });
    window.matchMedia = mm as never;
    const c = new Credits(parent);
    c.open();
    expect(c.root.classList.contains('cr-still')).toBe(true);
    expect(c.root.classList.contains('cr-auto')).toBe(false);
    c.dispose();
  });
});

describe('Credits: the owner, links and badges', () => {
  let parent: HTMLElement;
  beforeEach(() => { parent = document.createElement('div'); document.body.appendChild(parent); });
  afterEach(() => { parent.remove(); });

  it('shows Los Fiesta Los with the real name under it, safe links, and no LinkedIn until the address is known', () => {
    const c = new Credits(parent);
    c.open();
    const own = c.root.querySelector('.cr-owner')!;
    expect(own.querySelector('.cr-huge')!.textContent).toBe('Los Fiesta Los');
    expect(own.querySelector('.cr-real')!.textContent).toBe('Carlos Franzetti');
    const links = [...own.querySelectorAll('a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['https://github.com/CarlosFranzetti']);
    for (const a of links) { expect(a.target).toBe('_blank'); expect(a.rel).toBe('noopener noreferrer'); }
    expect(c.root.innerHTML).not.toContain('mailto');
    expect(c.root.querySelectorAll('.cr-badge').length).toBe(allPeople().length);
    c.dispose();
  });

  it('shows the LinkedIn link once the address is filled in', () => {
    OWNER.linkedin = 'https://example.org/in/test';
    try {
      const c = new Credits(parent);
      c.open();
      expect([...c.root.querySelectorAll('.cr-owner a')].map((a) => a.textContent)).toEqual(['GitHub', 'LinkedIn']);
      c.dispose();
    } finally { OWNER.linkedin = ''; }
  });
});

describe('Credits: the moving roll', () => {
  let parent: HTMLElement;
  let anim: { currentTime: number; startTime: null; playState: string; cancel: ReturnType<typeof vi.fn>; pause(): void; play(): void; onfinish: (() => void) | null };
  let frames: unknown[][];
  beforeEach(() => {
    parent = document.createElement('div'); document.body.appendChild(parent);
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as never;
    frames = [];
    anim = { currentTime: 0, startTime: null, playState: 'running', cancel: vi.fn(), pause: vi.fn(), play: vi.fn(), onfinish: null };
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => 5000 });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 700 });
    (HTMLElement.prototype as { animate?: unknown }).animate = vi.fn((k: unknown[]) => { frames.push(k); return anim; });
  });
  afterEach(() => {
    parent.remove();
    for (const k of ['offsetHeight', 'clientHeight', 'animate']) delete (HTMLElement.prototype as unknown as Record<string, unknown>)[k];
  });

  const open = () => { const c = new Credits(parent); c.open(); return { c, sc: c.root.querySelector<HTMLElement>('.cr-scroll')! }; };

  it('runs one transform animation and leaves scrollTop alone', () => {
    const { c, sc } = open();
    expect(frames).toEqual([[{ transform: 'translate3d(0, 0px, 0)' }, { transform: 'translate3d(0, -4300px, 0)' }]]);
    expect(sc.scrollTop).toBe(0);
    expect(c.root.classList.contains('cr-auto')).toBe(true);
    c.close();
    expect(anim.cancel).toHaveBeenCalled();
  });

  it('hands over at the same place on a press, a key and the gamepad', () => {
    for (const [type, init] of [['pointerdown', {}], ['touchstart', {}], ['keydown', { code: 'ArrowDown' }], ['keydown', { code: 'Tab' }]] as const) {
      const { c, sc } = open();
      anim.currentTime = 10_000;
      sc.dispatchEvent(type === 'keydown' ? new KeyboardEvent(type, init) : new Event(type));
      expect(sc.scrollTop, type).toBe(10 * SPEED);
      expect(c.root.classList.contains('cr-auto')).toBe(false);
      expect(c.root.querySelector<HTMLElement>('.cr-col')!.style.transform).toBe('');
      c.dispose();
      anim.currentTime = 0;
    }
    const { c, sc } = open();
    anim.currentTime = 10_000;
    c.navigate('down');
    expect(sc.scrollTop).toBe(10 * SPEED + 140);
    c.dispose();
  });

  it('adds the first wheel tick to where the roll is, then leaves the wheel to the browser', () => {
    const { sc, c } = open();
    anim.currentTime = 2000;
    const first = new WheelEvent('wheel', { deltaY: 100, cancelable: true });
    sc.dispatchEvent(first);
    expect(first.defaultPrevented).toBe(true);
    expect(sc.scrollTop).toBe(2 * SPEED + 100);
    const next = new WheelEvent('wheel', { deltaY: 100, cancelable: true });
    sc.dispatchEvent(next);
    expect(next.defaultPrevented).toBe(false);
    c.dispose();
  });

  it('becomes a plain list at the end of the roll', () => {
    const { c, sc } = open();
    anim.currentTime = 1e9;
    anim.onfinish!();
    expect(sc.scrollTop).toBe(4300);
    expect(c.root.classList.contains('cr-auto')).toBe(false);
    c.dispose();
  });
});

describe('title screen hooks', () => {
  it('shows byline, PRESS START and a CREDITS button that does not start the game', () => {
    const root = document.createElement('div');
    const hud = new Hud(root);
    const onCredits = vi.fn(), onSplash = vi.fn(), start = vi.fn();
    hud.onCredits = onCredits; hud.onSplash = onSplash;
    root.addEventListener('pointerdown', start);
    const btn = root.querySelector<HTMLButtonElement>('.hud-credits')!;
    expect(root.querySelector('.hud-splash')!.textContent).toContain('Carlos Franzetti presents');
    btn.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    btn.click();
    expect(start).not.toHaveBeenCalled();
    expect(onCredits).toHaveBeenCalledTimes(1);
    hud.hideSplash();
    expect(onSplash).toHaveBeenLastCalledWith(false);
    hud.showSplash();
    expect(onSplash).toHaveBeenLastCalledWith(true);
  });
});

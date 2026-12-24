// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { Hud } from '@/ui/Hud';
import { HAND_ICONS } from '@/game/combat/icons';
import { HAND_ORDER } from '@/game/combat/items';

describe('the hands widget', () => {
  const setup = () => { const root = document.createElement('div'); document.body.appendChild(root); const hud = new Hud(root); return { root, hud, el: root.querySelector('.hud-hands') as HTMLElement }; };

  it('is hidden until it has something to show, and hidden again in a car', () => {
    const { hud, el } = setup();
    expect(el.hidden).toBe(true);
    hud.setHands({ item: 'fists', count: null, reserve: null, reloading: false });
    expect(el.hidden).toBe(false);
    hud.setHands(null);
    expect(el.hidden).toBe(true);
  });
  it('shows a drawn icon and the count; the pistol shows rounds over spares', () => {
    const { hud, el } = setup();
    hud.setHands({ item: 'bottle', count: 3, reserve: null, reloading: false });
    expect(el.querySelector('svg')).toBeTruthy();
    expect(el.querySelector('.hud-hands-count')!.textContent).toBe('3');
    hud.setHands({ item: 'pistol', count: 9, reserve: 12, reloading: false });
    expect(el.querySelector('.hud-hands-count')!.textContent).toBe('9/12');
    hud.setHands({ item: 'pistol', count: 0, reserve: 0, reloading: false });
    expect(el.classList.contains('empty')).toBe(true);
    hud.setHands({ item: 'fists', count: null, reserve: null, reloading: false });
    expect(el.querySelector('.hud-hands-count')!.textContent).toBe('');
  });
  it('a tap asks for the next item', () => {
    const { hud, el } = setup();
    const f = vi.fn(); hud.onCycleHands = f;
    el.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('every item has its own drawn icon with no lettering', () => {
    const seen = new Set<string>();
    for (const k of HAND_ORDER) { expect(HAND_ICONS[k]).toContain('<svg'); expect(HAND_ICONS[k]).not.toContain('<text'); seen.add(HAND_ICONS[k]); }
    expect(seen.size).toBe(HAND_ORDER.length);
  });

  it('stays on screen but dimmed in a car, with the reticle gone', () => {
    const { hud, el, root } = setup();
    hud.setHands({ item: 'pistol', count: 9, reserve: 12, reloading: false, aim: true, shots: 0 });
    expect(root.querySelector('.hud-reticle')!.hasAttribute('hidden')).toBe(false);
    hud.setHands({ item: 'pistol', count: 9, reserve: 12, reloading: false, dim: true });
    expect(el.hidden).toBe(false);
    expect(el.classList.contains('dim')).toBe(true);
    expect(root.querySelector('.hud-reticle')!.hasAttribute('hidden')).toBe(true);
    hud.setHands({ item: 'pistol', count: 9, reserve: 12, reloading: false, aim: true });
    expect(el.classList.contains('dim')).toBe(false);
  });
  it('shows the reticle only while a pistol or a throwable is aimed, marks an empty gun, and kicks on each shot', () => {
    const { hud, root } = setup();
    const ret = root.querySelector('.hud-reticle') as HTMLElement;
    expect(ret.hidden).toBe(true);
    hud.setHands({ item: 'fists', count: null, reserve: null, reloading: false, aim: false, shots: 0 });
    expect(ret.hidden).toBe(true);
    hud.setHands({ item: 'bottle', count: 2, reserve: null, reloading: false, aim: true, shots: 0 });
    expect(ret.hidden).toBe(false);
    expect(ret.dataset.item).toBe('bottle');
    hud.setHands({ item: 'pistol', count: 0, reserve: 0, reloading: false, aim: true, shots: 1 });
    expect(ret.classList.contains('empty')).toBe(true);
    expect(ret.classList.contains('kick')).toBe(true);
    expect(ret.querySelectorAll('.hud-reticle-tick').length).toBe(4);
    expect(ret.getAttribute('aria-hidden')).toBe('true');
    expect(ret.textContent).toBe('');                  // drawn, no lettering
  });
});

describe('the hit mark on the reticle (FEEL)', () => {
  const gun = { item: 'pistol' as const, count: 9, reserve: 12, reloading: false, aim: true };
  const setup = () => { const root = document.createElement('div'); document.body.appendChild(root); const hud = new Hud(root); return { hud, el: root.querySelector('.hud-hitmark') as HTMLElement }; };
  it('shows on a hit, red on a knock-down, and never without a reticle', () => {
    const { hud, el } = setup();
    hud.hitMark(); expect(el.classList.contains('on')).toBe(false);
    hud.setHands(gun); hud.hitMark(); expect(el.className).toBe('hud-hitmark on');
    hud.hitMark(true); expect(el.classList.contains('down')).toBe(true);
    hud.hitMark(false); expect(el.classList.contains('down')).toBe(true); // the same shotgun load: the lighter hit does not hide the knock-down
  });
});

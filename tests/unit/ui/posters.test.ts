// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { PosterStage, POSTERS_ON, POSTER_MS, STORY_POSTERS } from '@/ui/posters';
import { LoadingScreen, BOOT_STEPS, TIP_MS } from '@/render/Loading';
import { Hud } from '@/ui/Hud';

let parent: HTMLElement;
beforeEach(() => { vi.useFakeTimers(); parent = document.createElement('div'); document.body.appendChild(parent); });
afterEach(() => { vi.useRealTimers(); parent.remove(); });
const fire = (id: string, ev: 'load' | 'error'): void => { for (const im of parent.querySelectorAll(`.po[data-id="${id}"] img`)) im.dispatchEvent(new Event(ev)); };
const up = (): string[] => [...parent.querySelectorAll<HTMLElement>('.po.on')].map((e) => e.dataset.id ?? '');
const P = STORY_POSTERS;

describe('story posters', () => {
  it('eight pictures, each with its files under the size limit and one short line', () => {
    expect(P.length).toBe(8);
    expect(new Set(P.map((p) => p.id)).size).toBe(8);
    for (const p of P) {
      expect(p.line.length, p.id).toBeLessThan(60);
      expect(p.lead.length, p.id).toBeLessThan(80);
      for (const l of ['fig', 'bg', 'bg-p']) {
        const f = resolve(__dirname, '../../../public/art/posters', `${p.id}-${l}.webp`);
        expect(existsSync(f), f).toBe(true);
        expect(statSync(f).size, f).toBeLessThan(250 * 1024);
      }
    }
  });
  it('shows the first as soon as both layers are in, then loads one ahead and moves on by the clock', () => {
    const st = new PosterStage(document, parent);
    expect(parent.querySelectorAll('.po').length).toBe(1); // nothing else is fetched before the first picture
    parent.querySelector('.po-bg')!.dispatchEvent(new Event('load'));
    expect(up()).toEqual([]);
    parent.querySelector('.po-fig')!.dispatchEvent(new Event('load'));
    expect(up()).toEqual([P[0]!.id]);
    expect(parent.querySelector('.po.on')!.classList.contains('first')).toBe(true);
    vi.advanceTimersByTime(POSTER_MS); // the second has not arrived: the first stays
    expect(up()).toEqual([P[0]!.id]);
    fire(P[1]!.id, 'load');
    vi.advanceTimersByTime(POSTER_MS);
    expect(up()).toEqual([P[1]!.id]);
    fire(P[2]!.id, 'load');
    vi.advanceTimersByTime(POSTER_MS);
    expect(parent.querySelectorAll('.po').length).toBe(3); // shown, fading out, next: never more
    st.release();
    expect(parent.querySelector('.po-stage')).toBeNull();
  });
  it('skips a picture whose file is missing, and gives up quietly when none exists', () => {
    const st = new PosterStage(document, parent);
    fire(P[0]!.id, 'error'); fire(P[1]!.id, 'load');
    expect(st.poster?.id).toBe(P[1]!.id);
    st.release();
    const none = new PosterStage(document, parent);
    for (const p of P) fire(p.id, 'error');
    vi.advanceTimersByTime(POSTER_MS * 3);
    expect(none.current).toBe(-1);
    expect(parent.querySelector('.po')).toBeNull();
    none.release();
  });
});

describe('where the posters are used', () => {
  it('the loading screen shows the story line with the picture, no tips in between, and lets go of the files at the end', async () => {
    const boot = document.createElement('div'); boot.id = 'ld-boot'; document.body.appendChild(boot);
    const ld = new LoadingScreen(parent, BOOT_STEPS, document, { posters: true });
    expect(ld.root.classList.contains('ld-posters')).toBe(true);
    expect(document.getElementById('ld-boot')).not.toBeNull(); // the page's own copy stays until the real one is ready
    fire(P[0]!.id, 'load');
    expect(document.getElementById('ld-boot')).toBeNull();
    expect(ld.tipText).toBe(P[0]!.line);
    vi.advanceTimersByTime(TIP_MS);
    expect(ld.tipText).toBe(P[0]!.line);
    fire(P[1]!.id, 'load'); vi.advanceTimersByTime(POSTER_MS);
    expect(ld.tipText).toBe(P[1]!.line); // the pictures tell the opening of the story in order
    const gone = ld.hide(100); vi.advanceTimersByTime(120); await gone;
    expect(document.querySelector('.po-stage')).toBeNull();
  });
  it('without the hosted flag (single file, tests) neither the loading screen nor the title asks for a poster', () => {
    expect(POSTERS_ON).toBe(false);
    const ld = new LoadingScreen(parent);
    const hud = new Hud(parent); hud.showSplash();
    expect(document.querySelector('.po-stage')).toBeNull();
    hud.hideSplash(); void ld.hide(0);
  });
});

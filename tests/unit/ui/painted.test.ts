// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { LoadingScreen, BOOT_STEPS, TIP_MS } from '@/render/Loading';
import { Hud } from '@/ui/Hud';
import { Credits } from '@/ui/Credits';
import { PAINTED, PAINTED_MS, PAINTED_ON } from '@/ui/painted';

let parent: HTMLElement;
beforeEach(() => { vi.useFakeTimers(); parent = document.createElement('div'); document.body.appendChild(parent); });
afterEach(() => { vi.useRealTimers(); parent.remove(); });
const load = (id: string): void => { parent.querySelector(`.pa[data-id="${id}"] img`)!.dispatchEvent(new Event('load')); };
const up = (): string[] => [...parent.querySelectorAll<HTMLElement>('.pa.on')].map((e) => e.dataset.id ?? '');

describe('painted pictures', () => {
  it('three crops each, under the size limits, and one short line', () => {
    expect(new Set(PAINTED.map((p) => p.id)).size).toBe(PAINTED.length);
    for (const p of PAINTED) {
      expect(p.line.length, p.id).toBeLessThan(60);
      expect(p.lead.length, p.id).toBeLessThan(80);
      for (const [shape, max] of [['', 260], ['-p', 110], ['-w', 180]] as const) {
        const f = resolve(__dirname, '../../../public/art/painted', `${p.id}${shape}.webp`);
        expect(existsSync(f), f).toBe(true);
        expect(statSync(f).size, f).toBeLessThan(max * 1024);
      }
    }
  });
  it('the loading screen shows the story line with the picture, no tips in between, and lets go of the files at the end', async () => {
    const boot = document.createElement('div'); boot.id = 'ld-boot'; document.body.appendChild(boot);
    const ld = new LoadingScreen(parent, BOOT_STEPS, document, { painted: true });
    expect(ld.root.classList.contains('ld-painted')).toBe(true);
    expect(document.getElementById('ld-boot')).not.toBeNull(); // the page's own copy stays until the real one is ready
    load(PAINTED[0]!.id);
    expect(document.getElementById('ld-boot')).toBeNull();
    expect(ld.tipText).toBe(PAINTED[0]!.line);
    vi.advanceTimersByTime(TIP_MS);
    expect(ld.tipText).toBe(PAINTED[0]!.line);
    load(PAINTED[1]!.id); vi.advanceTimersByTime(PAINTED_MS);
    expect(ld.tipText).toBe(PAINTED[1]!.line);
    const gone = ld.hide(100); vi.advanceTimersByTime(120); await gone;
    expect(document.querySelector('.pa-stage')).toBeNull();
  });
  it('the title screen shows them in turn, one ahead, skips a missing file and lets go when it closes', () => {
    const hud = new Hud(parent, { painted: true });
    expect(parent.querySelector('.pa-stage')).toBeNull(); // nothing is fetched before the title opens
    hud.showSplash();
    expect(parent.querySelectorAll('.hud-art .pa').length).toBe(1);
    load(PAINTED[0]!.id);
    expect(up()).toEqual([PAINTED[0]!.id]);
    parent.querySelector(`.pa[data-id="${PAINTED[1]!.id}"] img`)!.dispatchEvent(new Event('error'));
    load(PAINTED[2]!.id); vi.advanceTimersByTime(PAINTED_MS);
    expect(up()).toEqual([PAINTED[2]!.id]);
    expect(parent.querySelectorAll('.pa').length).toBeLessThanOrEqual(3);
    expect(parent.querySelector('.hud-start')?.textContent).toBe('press space to start');
    hud.hideSplash(); vi.advanceTimersByTime(1000);
    expect(parent.querySelector('.pa-stage')).toBeNull();
  });
  it('the credits use one, very dark, and drop it where the file is missing', () => {
    const cr = new Credits(parent);
    cr.open();
    const img = parent.querySelector<HTMLImageElement>('.cr-art img')!;
    expect(img.src).toContain(`art/painted/${PAINTED[PAINTED.length - 1]!.id}.webp`);
    img.dispatchEvent(new Event('error'));
    expect(parent.querySelector('.cr-art img')).toBeNull();
  });
  it('without the hosted flag (single file, tests) neither the loading screen nor the title asks for a picture', () => {
    expect(PAINTED_ON).toBe(false);
    const ld = new LoadingScreen(parent);
    const hud = new Hud(parent); hud.showSplash();
    expect(document.querySelector('.pa-stage')).toBeNull();
    hud.hideSplash(); void ld.hide(0);
  });

  it("the cameos' pictures wait beside their bodies, not in public/, so a switch can leave them out", () => {
    for (const [dir, id] of [['losfiesta', 'los'], ['berserker', 'berserker'], ['rocket', 'mcbibbims']]) for (const shape of ['', '-p', '-w']) {
      expect(existsSync(resolve(__dirname, `../../../cameo/${dir}/painted/${id}${shape}.webp`))).toBe(true);
      expect(existsSync(resolve(__dirname, `../../../public/art/painted/${id}${shape}.webp`))).toBe(false);
    }
  });
});

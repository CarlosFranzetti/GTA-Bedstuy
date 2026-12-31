/**
 * ARCADEIN: a machine's screen over the room. The game runs in a same-origin blank frame: its keys, pointer and sound live in the
 * frame and are gone with it, so they reach the game only while it is played and the city never hears them.
 * Loaded on first use (with the games), never in the single-file build.
 */
import { phonyix } from '../../../arcade/src/phonyix';
import spritesUrl from '../../../arcade/games/aassmaster/sprites.js?url';
import sfxUrl from '../../../arcade/games/aassmaster/sfx.js?url';
import levelsUrl from '../../../arcade/games/aassmaster/levels.js?url';
import renderUrl from '../../../arcade/games/aassmaster/render.js?url';
import gameUrl from '../../../arcade/games/aassmaster/game.js?url';
import { loadScript } from './load';

export type MachineId = 'phonyix' | 'aass' | 'stab';
export const STAB_URL = 'https://dubchords106.com/stab/';

/** credits, each game with its maker (owner, 27 Dec): nothing is claimed for the arcade as a whole */
export const CREDIT: Record<MachineId, readonly string[]> = {
  phonyix: ['Los Fiesta', '(Carlos Franzetti)', 'Original ideas, mashed-up concepts'],
  aass: ['Los Fiesta', '(Carlos Franzetti)', 'Original ideas, mashed-up concepts'],
  stab: ['STAB, a game by Berk Doan'],
};

const CSS = `html,body{margin:0;height:100%;overflow:hidden;background:#05030a;color:#fff3dc;font:16px/1.35 system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.cr{position:fixed;left:10px;bottom:8px;pointer-events:none;text-shadow:0 1px 3px #000;font-size:15px;max-width:44vw}.cr small{display:block;font-size:11px;opacity:.75}
canvas{image-rendering:pixelated;display:block;touch-action:none}
#big{height:100%;aspect-ratio:3/5;max-width:100vw;margin:0 auto}
#wrap{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
#game{width:min(100vw,177.78vh);height:auto;aspect-ratio:16/9;background:#000}
.turn{display:none;position:fixed;left:0;right:0;bottom:14%;text-align:center;font-size:18px}@media(orientation:portrait){.turn{display:block}}
.card{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:14px;padding:24px;text-align:center}
.card h1{font-size:clamp(80px,18vw,220px);line-height:.8;margin:0;font-style:italic;font-weight:800;color:#f3efe6}.card b{color:#ff7a2b}
.card a{background:#ff7a2b;color:#140800;text-decoration:none;font-size:28px;font-weight:800;padding:12px 34px}`;

const shut = (): void => arcadeScreen.close();

interface Open { id: MachineId; root: HTMLDivElement; frame: HTMLIFrameElement; raf: number; onClose: (() => void) | null; pad: boolean[] }
let cur: Open | null = null;

export const arcadeScreen = {
  get open(): MachineId | null { return cur?.id ?? null; },
  /** the frame's window while a machine is played (checks and tests) */
  get window(): Window | null { return cur?.frame.contentWindow ?? null; },

  async play(id: MachineId, onClose: (() => void) | null = null): Promise<void> {
    this.close();
    const root = document.createElement('div');
    root.id = 'arcade-screen';
    root.style.cssText = 'position:fixed;inset:0;z-index:9000;background:#000';
    for (const t of ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'click']) root.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
    const frame = document.createElement('iframe');
    frame.title = id === 'aass' ? 'aasssMASTER' : id.toUpperCase();
    frame.style.cssText = 'border:0;width:100%;height:100%;display:block';
    // aasssMASTER asks for full screen on a key; leaving it with the frame opened the city's pause menu (Fullscreen.ts)
    frame.allow = "fullscreen 'none'";
    const away = document.createElement('button');
    away.textContent = 'Walk away (Esc)';
    away.style.cssText = 'position:absolute;top:10px;right:10px;min-height:44px;padding:6px 14px;background:rgba(12,8,14,.8);color:#fff3dc;border:2px solid #ff8a1c;border-radius:4px;font:16px system-ui,sans-serif;cursor:pointer';
    away.onclick = () => this.close();
    root.append(frame, away);
    document.body.appendChild(root);
    // the host's panel manager watches the body's class: it shuts the city's input and frees the pointer (the frees-it-ourselves
    // way opened the pause menu under the screen). `arcade:close` is how the host's Back reaches us without importing this file.
    document.body.classList.add('arcade-open');
    window.addEventListener('arcade:close', shut);
    const me: Open = cur = { id, root, frame, raf: 0, onClose, pad: padNow() };

    const win = frame.contentWindow!, doc = frame.contentDocument!;
    const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, parent: Node = doc.body): HTMLElementTagNameMap[K] => { const e = Object.assign(doc.createElement(tag), props); parent.appendChild(e); return e; };
    el('style', { textContent: CSS }, doc.head);
    // first in line for every key in the frame: leaving is ours, the rest is the game's
    const key = (e: KeyboardEvent, down: boolean): void => {
      // leaving waits for the key to come up: shut on the way down, the same Esc opened the city's pause menu
      if (e.code === 'Escape' || e.code === 'KeyQ') { e.preventDefault(); e.stopImmediatePropagation(); if (!down) this.close(); return; }
      if (id === 'phonyix') { e.stopImmediatePropagation(); if (!e.metaKey && !e.ctrlKey && !e.altKey) phonyix.key(e, down); }
    };
    win.addEventListener('keydown', (e) => key(e, true), true);
    win.addEventListener('keyup', (e) => key(e, false), true);

    if (id === 'phonyix') {
      const big = el('canvas', { id: 'big' });
      big.addEventListener('pointerdown', (e) => { big.setPointerCapture(e.pointerId); phonyix.pointer('down', e.clientX); });
      big.addEventListener('pointermove', (e) => phonyix.pointer('move', e.clientX));
      for (const t of ['pointerup', 'pointercancel'] as const) big.addEventListener(t, (e) => phonyix.pointer('up', e.clientX));
      phonyix.open(big);
      win.addEventListener('resize', () => phonyix.fit());
    } else if (id === 'aass') {
      const wrap = el('div', { id: 'wrap' });
      el('canvas', { id: 'game', width: 384, height: 216 }, wrap);
      el('div', { className: 'turn', textContent: 'Turn your phone sideways. It is a wide machine.' });
    } else {
      const card = el('div', { className: 'card' });
      el('h1', { textContent: 'STAB' }, card);
      const by = el('p', { textContent: 'A game by ' }, card);
      el('b', { textContent: 'Berk Doan' }, by);
      el('a', { textContent: 'FLY', href: STAB_URL, target: '_blank', rel: 'noopener noreferrer' }, card);
      el('p', { textContent: 'Opens on Berk\'s own site, dubchords106.com' }, card);
    }
    if (id !== 'stab') {
      const cr = el('div', { className: 'cr', textContent: CREDIT[id][0] });
      el('small', { textContent: CREDIT[id][1] }, cr);
      el('small', { textContent: CREDIT[id][2] }, cr);
    }
    const focus = (): void => { frame.focus(); win.focus(); };
    focus();

    let last = performance.now();
    const loop = (now: number): void => {
      if (cur !== me) return;
      me.raf = requestAnimationFrame(loop);
      const dt = Math.min(50, now - last); last = now;
      if (document.activeElement !== frame) focus(); // the keys must never drop back into the city
      if (id === 'phonyix') phonyix.tick(dt, false);
      this.pad(me);
    };
    me.raf = requestAnimationFrame(loop);

    if (id === 'aass') for (const url of [spritesUrl, sfxUrl, levelsUrl, renderUrl, gameUrl]) { if (cur !== me) return; await loadScript(doc, url); }
  },

  /** the pad plays: stick or d-pad, A fire, X beam, Y the Force; B leaves, and so does Start (the city's pause menu is under the screen). */
  pad(me: Open): void {
    const now = padNow();
    const map: Array<[number, string]> = [[0, 'Space'], [2, 'KeyX'], [3, 'KeyC'], [12, 'ArrowUp'], [13, 'ArrowDown'], [14, 'ArrowLeft'], [15, 'ArrowRight']];
    const was = me.pad; me.pad = now;
    if ((now[1] && !was[1]) || (now[9] && !was[9])) { this.close(); return; }
    const win = me.frame.contentWindow as (Window & typeof globalThis) | null;
    if (!win) return;
    for (const [i, code] of map) if (!!now[i] !== !!was[i]) win.dispatchEvent(new win.KeyboardEvent(now[i] ? 'keydown' : 'keyup', { code, cancelable: true }));
  },

  close(): void {
    const me = cur;
    if (!me) return;
    cur = null;
    cancelAnimationFrame(me.raf);
    if (me.id === 'phonyix') phonyix.close();
    me.root.remove(); // the frame's loops, timers and audio go with it
    document.body.classList.remove('arcade-open');
    window.removeEventListener('arcade:close', shut);
    me.onClose?.();
  },
};

/** buttons of the first pad, the left stick folded into the d-pad */
function padNow(): boolean[] {
  const p = typeof navigator !== 'undefined' ? [...(navigator.getGamepads?.() ?? [])].find((g) => g) : null;
  if (!p) return [];
  const b = p.buttons.map((x) => x.pressed), [x = 0, y = 0] = p.axes;
  b[12] ||= y < -0.5; b[13] ||= y > 0.5; b[14] ||= x < -0.5; b[15] ||= x > 0.5;
  return b;
}

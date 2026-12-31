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
import tadpoleUrl from '../../../arcade/games/tadpole/tadpole.js?url';
import tadpoleCssUrl from '../../../arcade/games/tadpole/tadpole.css?url';
import terryUrl from '../../../arcade/games/terry/get-terry.js?url';
import terryCssUrl from '../../../arcade/games/terry/get-terry.css?url';
import pressStartUrl from '../../../arcade/fonts/press-start-2p.woff2?url';
import { loadScript } from './load';
import { DISCS, PLAYER_ORIGIN, embedUrl, isDisc, listenMessages, outOfOrder, playerError, type DiscId } from './laserdisc';

export type MachineId = 'phonyix' | 'aass' | 'stab' | 'tadpole' | 'terry' | DiscId;
const OURS = ['Los Fiesta', '(Carlos Franzetti)', 'Original ideas, mashed-up concepts'] as const;
const DISC_CREDIT = ['LASERDISC', 'the film is played by YouTube', 'from its uploader\'s channel'] as const;
export const STAB_URL = 'https://dubchords106.com/stab/';

/** credits, each game with its maker (owner, 27 Dec): nothing is claimed for the arcade as a whole */
export const CREDIT: Record<MachineId, readonly string[]> = {
  phonyix: OURS, aass: OURS, tadpole: OURS, terry: OURS,
  stab: ['STAB, a game by Berk Doan'],
  ld1: DISC_CREDIT, ld2: DISC_CREDIT, ld3: DISC_CREDIT, ld4: DISC_CREDIT,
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

/** what goes over the two games that bring their own stylesheet: the credit line only */
const OVER_CSS = `@font-face{font-family:"Press Start 2P";src:url(${pressStartUrl}) format("woff2")}
html,body{background:#05030a;touch-action:none}
.cr{position:fixed;left:10px;bottom:8px;pointer-events:none;color:#fff3dc;font:15px/1.35 system-ui,sans-serif;text-shadow:0 1px 3px #000;max-width:30vw}.cr small{display:block;font-size:11px;opacity:.75}`;

const DISC_CSS = `#arcade-screen.disc{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#fff3dc;font:16px/1.35 system-ui,sans-serif;text-align:center;padding:64px 12px 12px;box-sizing:border-box}
#arcade-screen.disc iframe{width:min(96vw,(100vh - 170px) * 1.7778);min-width:200px;aspect-ratio:16/9;height:auto;min-height:200px;border:0;background:#000}
#arcade-screen.disc .order{font:700 26px/1.4 system-ui,sans-serif;color:#ffd23c;max-width:30em}`;

const shut = (): void => arcadeScreen.close();

/** every sound the frame's game makes is closed with the machine */
const liveAudio = new Set<AudioContext>();
function trackAudio(win: Window & typeof globalThis, mine: AudioContext[]): void {
  for (const name of ['AudioContext', 'webkitAudioContext'] as const) {
    const Base = (win as unknown as Record<string, typeof AudioContext | undefined>)[name];
    if (!Base) continue;
    (win as unknown as Record<string, typeof AudioContext>)[name] = class extends Base { constructor(o?: AudioContextOptions) { super(o); mine.push(this); liveAudio.add(this); } };
  }
}

interface Open { id: MachineId; root: HTMLDivElement; frame: HTMLIFrameElement; raf: number; onClose: (() => void) | null; pad: boolean[]; sounds: AudioContext[]; off: Array<() => void> }
let cur: Open | null = null;

export const arcadeScreen = {
  get open(): MachineId | null { return cur?.id ?? null; },
  /** the frame's window while a machine is played (checks and tests) */
  get window(): Window | null { return cur?.frame.contentWindow ?? null; },
  /** sounds opened by a machine and not yet closed (checks) */
  get sounding(): number { return liveAudio.size; },

  async play(id: MachineId, onClose: (() => void) | null = null): Promise<void> {
    this.close();
    const root = document.createElement('div');
    root.id = 'arcade-screen';
    root.style.cssText = 'position:fixed;inset:0;z-index:9000;background:#000';
    for (const t of ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'click']) root.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
    const frame = document.createElement('iframe');
    const disc = isDisc(id);
    frame.title = id === 'aass' ? 'aasssMASTER' : id === 'terry' ? 'GET TERRY' : id === 'tadpole' ? 'TADPOLE DASH' : isDisc(id) ? DISCS[id].cabinet : id.toUpperCase();
    frame.style.cssText = 'border:0;width:100%;height:100%;display:block';
    // aasssMASTER asks for full screen on a key; leaving it with the frame opened the city's pause menu (Fullscreen.ts)
    frame.allow = "fullscreen 'none'";
    if (disc) {
      frame.style.cssText = '';
      frame.allow = 'autoplay; encrypted-media';
      frame.referrerPolicy = 'strict-origin-when-cross-origin'; // the player refuses a page that does not say where it is
    }
    const away = document.createElement('button');
    away.textContent = 'Walk away (Esc)';
    away.style.cssText = 'position:absolute;top:10px;right:10px;min-height:44px;padding:6px 14px;background:rgba(12,8,14,.8);color:#fff3dc;border:2px solid #ff8a1c;border-radius:4px;font:16px system-ui,sans-serif;cursor:pointer';
    away.onclick = () => this.close();
    root.append(frame, away);
    if (disc) {
      root.className = 'disc';
      const style = document.createElement('style'); style.textContent = DISC_CSS; root.prepend(style);
      const line = document.createElement('div'); const d = DISCS[id]; line.textContent = `${d.cabinet}. "${d.title}", from the channel ${d.channel}, played by YouTube. Esc walks away.`; root.appendChild(line);
    }
    document.body.appendChild(root);
    // the host's panel manager watches the body's class: it shuts the city's input and frees the pointer (the frees-it-ourselves
    // way opened the pause menu under the screen). `arcade:close` is how the host's Back reaches us without importing this file.
    document.body.classList.add('arcade-open');
    window.addEventListener('arcade:close', shut);
    const me: Open = cur = { id, root, frame, raf: 0, onClose, pad: padNow(), sounds: [], off: [] };
    if (isDisc(id)) { this.disc(me, id, away); return; }

    const win = frame.contentWindow! as Window & typeof globalThis, doc = frame.contentDocument!;
    trackAudio(win, me.sounds);
    const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, parent: Node = doc.body): HTMLElementTagNameMap[K] => { const e = Object.assign(doc.createElement(tag), props); parent.appendChild(e); return e; };
    const own = id === 'tadpole' || id === 'terry';
    if (own) el('link', { rel: 'stylesheet', href: new URL(id === 'tadpole' ? tadpoleCssUrl : terryCssUrl, document.baseURI).href }, doc.head);
    el('style', { textContent: own ? OVER_CSS : CSS }, doc.head);
    // first in line for every key in the frame: leaving is ours, the rest is the game's
    const key = (e: KeyboardEvent, down: boolean): void => {
      // leaving waits for the key to come up: shut on the way down, the same Esc opened the city's pause menu
      // Q is a letter where a high score's initials are typed
      if (e.code === 'Escape' || (e.code === 'KeyQ' && (e.target as Element | null)?.tagName !== 'INPUT')) { e.preventDefault(); e.stopImmediatePropagation(); if (!down) this.close(); return; }
      if (id === 'phonyix') { e.stopImmediatePropagation(); if (!e.metaKey && !e.ctrlKey && !e.altKey) phonyix.key(e, down); }
      // Tadpole Dash's menus are buttons with no keys of their own: fire and Enter press the one a finger would
      if (id === 'tadpole' && down && !e.repeat && (e.code === 'Space' || e.code === 'Enter')) pressMenu(doc, e);
    };
    win.addEventListener('keydown', (e) => key(e, true), true);
    win.addEventListener('keyup', (e) => key(e, false), true);

    if (id === 'phonyix') {
      const big = el('canvas', { id: 'big' });
      big.addEventListener('pointerdown', (e) => { big.setPointerCapture(e.pointerId); phonyix.pointer('down', e.clientX); });
      big.addEventListener('pointermove', (e) => phonyix.pointer('move', e.clientX));
      for (const t of ['pointerup', 'pointercancel'] as const) big.addEventListener(t, (e) => phonyix.pointer('up', e.clientX));
      phonyix.fresh();
      phonyix.open(big);
      win.addEventListener('resize', () => phonyix.fit());
    } else if (id === 'aass') {
      const wrap = el('div', { id: 'wrap' });
      el('canvas', { id: 'game', width: 384, height: 216 }, wrap);
      el('div', { className: 'turn', textContent: 'Turn your phone sideways. It is a wide machine.' });
    } else if (id === 'tadpole') {
      el('div', { id: 'root' });
    } else if (id === 'terry') {
      const wrap = el('div', { id: 'wrap' });
      el('canvas', { id: 'c', width: 160, height: 240 }, wrap);
      el('div', { id: 'crt' }, wrap);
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

    const scripts = id === 'aass' ? [spritesUrl, sfxUrl, levelsUrl, renderUrl, gameUrl] : id === 'tadpole' ? [tadpoleUrl] : id === 'terry' ? [terryUrl] : [];
    // the blank frame has the page's base address, but say it in full all the same
    for (const url of scripts) { if (cur !== me) return; await loadScript(doc, new URL(url, document.baseURI).href); }
  },

  /** YouTube's player in the overlay: its errors heard, the city's keys held off, everything gone on the way out */
  disc(me: Open, id: DiscId, away: HTMLButtonElement): void {
    const frame = me.frame;
    const broken = (code: number): void => {
      const sign = document.createElement('div'); sign.className = 'order'; sign.textContent = outOfOrder(code);
      frame.replaceWith(sign); // the player is destroyed with its frame
    };
    const hear = (e: MessageEvent): void => {
      if (e.origin !== PLAYER_ORIGIN || e.source !== frame.contentWindow) return;
      const code = playerError(e.data);
      if (code !== null && frame.isConnected) broken(code);
    };
    const hello = (): void => { for (const m of listenMessages(id)) frame.contentWindow?.postMessage(m, PLAYER_ORIGIN); };
    // keys are read here, ahead of the city; leaving waits for the key to come up, as for the games
    const key = (e: KeyboardEvent): void => {
      // key-ups pass: the city must hear the F that opened this come up, or it thinks it is still held and eats the next press
      if (e.type === 'keydown') e.stopImmediatePropagation();
      if (e.code !== 'Escape' && e.code !== 'KeyQ') return;
      e.preventDefault();
      if (e.type === 'keyup') this.close();
    };
    window.addEventListener('message', hear);
    window.addEventListener('keydown', key, true);
    window.addEventListener('keyup', key, true);
    me.off.push(() => window.removeEventListener('message', hear), () => window.removeEventListener('keydown', key, true), () => window.removeEventListener('keyup', key, true));
    frame.addEventListener('load', hello);
    frame.src = embedUrl(id, location.origin);
    away.focus();
    let held = 0, last = 0;
    const loop = (now: number): void => {
      if (cur !== me) return;
      me.raf = requestAnimationFrame(loop);
      // a click into the player takes the keys to YouTube; after a moment they come back, or Esc could not leave
      held = document.activeElement === frame ? held + (last ? now - last : 0) : 0;
      last = now;
      if (held > 1500) { away.focus(); held = 0; }
      this.pad(me);
    };
    me.raf = requestAnimationFrame(loop);
  },

  /** the pad plays: stick or d-pad, A fire, X beam, Y the Force; B leaves, and so does Start (the city's pause menu is under the screen). */
  pad(me: Open): void {
    const now = padNow();
    const map: Array<[number, string, string]> = [[0, 'Space', ' '], [2, 'KeyX', 'x'], [3, 'KeyC', 'c'], [12, 'ArrowUp', 'ArrowUp'], [13, 'ArrowDown', 'ArrowDown'], [14, 'ArrowLeft', 'ArrowLeft'], [15, 'ArrowRight', 'ArrowRight']];
    const was = me.pad; me.pad = now;
    if ((now[1] && !was[1]) || (now[9] && !was[9])) { this.close(); return; }
    const win = me.frame.contentWindow as (Window & typeof globalThis) | null;
    if (!win || isDisc(me.id)) return;
    // sent to the document and let rise: Get Terry listens there, the others on the window
    for (const [i, code, key] of map) if (!!now[i] !== !!was[i]) win.document.dispatchEvent(new win.KeyboardEvent(now[i] ? 'keydown' : 'keyup', { code, key, bubbles: true, cancelable: true }));
  },

  close(): void {
    const me = cur;
    if (!me) return;
    cur = null;
    cancelAnimationFrame(me.raf);
    if (me.id === 'phonyix') phonyix.close();
    for (const off of me.off) off();
    for (const c of me.sounds) void c.close().catch(() => {}).finally(() => liveAudio.delete(c));
    me.root.remove(); // the frame's loops, timers and audio go with it
    document.body.classList.remove('arcade-open');
    window.removeEventListener('arcade:close', shut);
    me.onClose?.();
  },
};

/** Tadpole Dash: the initials' SAVE, or else the first button showing (start, continue). Nothing is pressed while playing. */
function pressMenu(doc: Document, e: KeyboardEvent): void {
  const at = e.target as Element | null;
  if (at?.tagName === 'BUTTON') return; // a focused button presses itself
  const button = at?.tagName === 'INPUT' ? at.nextElementSibling as HTMLButtonElement | null : doc.querySelector('button');
  if (button && !button.disabled) { e.preventDefault(); button.click(); }
}

/** buttons of the first pad, the left stick folded into the d-pad */
function padNow(): boolean[] {
  const p = typeof navigator !== 'undefined' ? [...(navigator.getGamepads?.() ?? [])].find((g) => g) : null;
  if (!p) return [];
  const b = p.buttons.map((x) => x.pressed), [x = 0, y = 0] = p.axes;
  b[12] ||= y < -0.5; b[13] ||= y > 0.5; b[14] ||= x < -0.5; b[15] ||= x > 0.5;
  return b;
}

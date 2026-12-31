import { codeBound, glyphFor } from '@/core/Bindings';
import './mission.css';
import { angleDiff, headingFromVec, type Vec2 } from '@/core/Math2';
import type { MissionHudState, MissionMarker } from '@/game/missions/types';
import { cycleNavTarget, getNavTarget } from '@/game/missions/NavTargets';
import { WAYPOINT_REACHED_M, getWaypoint, setWaypoint } from '@/game/missions/Waypoint';

const TOAST_MS = 4200;
/** Subtitle (bottom-centre) hold time per objective change, and how long a +$/-$ delta chip lingers. */
export const SUBTITLE_MS = 6000;
export const CASH_DELTA_MS = 1800;
const LOW_SECONDS = 15;
/** Distance readout steps (m): the text only changes when the rounded value does. */
const POINTER_STEP_M = 5;
/** Arrow rotation is quantised to this many degrees so the DOM is not rewritten every frame. */
const POINTER_ANGLE_STEP = 3;

function setText(node: Element, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

/** m:ss for a whole number of seconds. */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function formatCash(n: number): string {
  return `$${Math.max(0, Math.round(Number.isFinite(n) ? n : 0)).toLocaleString('en-US')}`;
}

/** Words worth a highlight in a subtitle: money, numbers with units, and capitalised names after the first word. */
const KEYWORD = /\$[\d,]+|\b\d+(?:\.\d+)?\s?(?:m|km|min|sec|s|blocks?)\b|\b[A-Z][\w'.-]*(?:\s+[A-Z][\w'.-]*)*/g;

/** Splits `text` into text nodes and `<b class="msn-kw">` highlights. A lone capitalised first word is not highlighted. */
export function highlightKeywords(doc: Document, text: string): Node[] {
  const out: Node[] = [];
  let at = 0;
  for (const m of text.matchAll(KEYWORD)) {
    const i = m.index ?? 0;
    if (i === 0 && /^[A-Z][a-z'-]*$/.test(m[0])) continue;
    if (i > at) out.push(doc.createTextNode(text.slice(at, i)));
    const b = doc.createElement('b');
    b.className = 'msn-kw';
    b.textContent = m[0];
    out.push(b);
    at = i + m[0].length;
  }
  if (at < text.length) out.push(doc.createTextNode(text.slice(at)));
  return out;
}

const PASSED_MS = 4200;

/** "+$50" / "-$20" for a cash change (null for no change). */
export function formatCashDelta(d: number): string | null {
  const r = Math.round(Number.isFinite(d) ? d : 0);
  return r === 0 ? null : `${r > 0 ? '+' : '-'}$${Math.abs(r).toLocaleString('en-US')}`;
}

/**
 * Mission overlay inside the shared HUD root: objective text + timer top-left, cash counter top-right, toast for
 * started/complete/failed and the retry prompt. `update(mission.hud)` is cheap and writes the DOM only on change.
 * Works on a detached root.
 */
/** a phone or tablet: no N key to press */
const touchDevice = (): boolean => { try { return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches; } catch { return false; } };
export const HOME_HINT = 'Your place is the green awning on Throop Ave (press N to point at it)';

export class MissionHud {
  private readonly doc: Document;
  /** Left column that stacks the mission panel and the Goal/Offer pointer so the two can never overlap. */
  private readonly col: HTMLElement;
  private readonly panel: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly objEl: HTMLElement;
  private readonly metaEl: HTMLElement;
  private readonly stepEl: HTMLElement;
  private readonly timerEl: HTMLElement;
  private readonly barEl: HTMLElement;
  private readonly barFill: HTMLElement;
  private readonly carryEl: HTMLElement;
  private readonly cashEl: HTMLElement;
  private readonly deltaEl: HTMLElement;
  private readonly subEl: HTMLElement;
  private readonly passedEl: HTMLElement;
  private readonly passedTitle: HTMLElement;
  private readonly passedReward: HTMLElement;
  private passedTimer: ReturnType<typeof setTimeout> | null = null;
  private passedShown = 0;
  private passedTarget = 0;
  private deltaSum = 0;
  private deltaTimer: ReturnType<typeof setTimeout> | null = null;
  private subTimer: ReturnType<typeof setTimeout> | null = null;
  private lastObjective = '';
  private readonly toastEl: HTMLElement;
  private readonly retryEl: HTMLElement;
  private readonly pointerEl: HTMLElement;
  private readonly pointerArrow: HTMLElement;
  private readonly pointerText: HTMLElement;
  private router: ((from: Vec2, to: Vec2) => Vec2) | null = null;
  private readonly onKey: (e: KeyboardEvent) => void;
  private lastStatus: MissionHudState['status'] = 'idle';
  private inside = false;
  private lastPointerText = '';
  private lastPointerAngle = Number.NaN;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private seenToast = 0;
  private seenSub = 0;
  private cashShown = 0;
  private cashTarget = 0;
  private lastTimer = -1;
  private lastBar = -1;

  constructor(root: HTMLElement) {
    this.doc = root.ownerDocument;
    this.col = this.make('div', 'msn-col');
    this.panel = this.make('div', 'msn-panel');
    this.panel.hidden = true;
    this.titleEl = this.make('div', 'msn-title');
    this.objEl = this.make('div', 'msn-objective');
    this.metaEl = this.make('div', 'msn-meta');
    this.stepEl = this.make('span', 'msn-step');
    this.timerEl = this.make('span', 'msn-timer');
    this.timerEl.hidden = true;
    this.metaEl.append(this.stepEl, this.timerEl);
    this.barEl = this.make('div', 'msn-bar');
    this.barEl.hidden = true;
    this.barFill = this.doc.createElement('i');
    this.barEl.appendChild(this.barFill);
    this.carryEl = this.make('div', 'msn-carry');
    this.carryEl.hidden = true;
    this.panel.append(this.titleEl, this.objEl, this.metaEl, this.barEl, this.carryEl);

    this.cashEl = this.make('div', 'msn-cash');
    this.cashEl.hidden = true;
    this.deltaEl = this.make('div', 'msn-cash-delta');
    this.deltaEl.hidden = true;
    this.subEl = this.make('div', 'msn-sub');
    this.subEl.hidden = true;
    this.toastEl = this.make('div', 'msn-toast');
    this.toastEl.hidden = true;
    this.toastEl.setAttribute('role', 'status');
    this.retryEl = this.make('div', 'msn-retry');
    this.retryEl.hidden = true;

    this.pointerEl = this.make('div', 'msn-pointer');
    this.pointerEl.hidden = true;
    this.pointerArrow = this.make('span', 'msn-pointer-arrow');
    this.pointerArrow.textContent = '\u2191';
    this.pointerArrow.setAttribute('aria-hidden', 'true');
    this.pointerText = this.make('span', 'msn-pointer-text');
    this.pointerEl.append(this.pointerArrow, this.pointerText);

    this.col.append(this.panel, this.pointerEl);
    this.passedEl = this.make('div', 'msn-passed');
    this.passedEl.hidden = true;
    this.passedEl.setAttribute('role', 'status');
    const pw = this.make('div', 'msn-passed-word'); pw.textContent = 'Mission passed';
    this.passedTitle = this.make('div', 'msn-passed-title');
    this.passedReward = this.make('div', 'msn-passed-reward');
    this.passedEl.append(pw, this.passedTitle, this.passedReward);
    root.append(this.col, this.cashEl, this.deltaEl, this.subEl, this.toastEl, this.retryEl, this.passedEl);

    // Idle pointer: N (or a tap on the chip) cycles Offer -> HOME -> THE WAX MUSEUM -> Offer (see game/missions/NavTargets).
    this.pointerEl.style.pointerEvents = 'auto';
    this.pointerEl.title = `Press ${glyphFor('pointAt', { mode: 'keyboard' })} (or tap) to point at HOME or THE WAX MUSEUM`;
    this.pointerEl.addEventListener('click', () => { if (this.lastStatus === 'idle') cycleNavTarget(); });
    this.onKey = (e: KeyboardEvent): void => {
      if (!codeBound('pointAt', e.code) || e.repeat || e.ctrlKey || e.metaKey || e.altKey || this.lastStatus !== 'idle' || this.inside) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (this.doc.body?.classList.contains('ui-panel-open')) return;
      cycleNavTarget();
    };
    this.doc.addEventListener('keydown', this.onKey);
  }

  private make(tag: string, cls: string): HTMLElement {
    const el = this.doc.createElement(tag);
    el.className = cls;
    return el;
  }

  /** @param dt seconds since the last call (drives the cash count-up). */
  update(s: Readonly<MissionHudState>, dt = 1 / 60): void {
    const was = this.lastStatus;
    this.lastStatus = s.status;
    this.inside = s.inside === true;
    if (was === 'active' && s.status === 'complete') this.showPassed(s.title, 0); // the reward tallies as the cash lands (updateCash adds it)
    this.tallyPassed(dt);
    const show = s.status === 'active' || s.status === 'failed';
    this.panel.hidden = !show;
    if (show) {
      setText(this.titleEl, s.status === 'failed' ? `${s.title} · failed` : s.title);
      setText(this.objEl, s.objective);
      if (s.status === 'active' && s.objective !== this.lastObjective) this.showSubtitle(s.objective);
      this.lastObjective = s.status === 'active' ? s.objective : '';
      setText(this.stepEl, s.steps > 1 ? `${s.step}/${s.steps}` : '');

      const running = s.status === 'active' && s.timeLeft >= 0;
      this.timerEl.hidden = !running;
      if (running) {
        const whole = Math.ceil(s.timeLeft);
        if (whole !== this.lastTimer) {
          this.lastTimer = whole;
          setText(this.timerEl, formatClock(s.timeLeft));
          this.timerEl.classList.toggle('low', s.timeLeft <= LOW_SECONDS);
        }
      } else this.lastTimer = -1;

      const bar = s.status === 'active' && s.progress >= 0;
      this.barEl.hidden = !bar;
      if (bar) {
        const pct = Math.round(Math.min(1, s.progress) * 100);
        if (pct !== this.lastBar) { this.lastBar = pct; this.barFill.style.width = `${pct}%`; }
      } else this.lastBar = -1;

      this.carryEl.hidden = s.carrying === '';
      setText(this.carryEl, s.carrying);
    }

    if (!show) this.lastObjective = '';
    this.retryEl.hidden = !(s.status === 'failed' && s.retryPrompt !== '');
    setText(this.retryEl, s.retryPrompt);

    this.updateCash(s.cash, dt);

    // story dialogue: "Speaker  line" in the same bottom-centre bar as the objective subtitle
    if (s.subSeq !== undefined && s.subSeq !== this.seenSub) {
      this.seenSub = s.subSeq;
      if (s.subText) this.showDialogue(s.subWho ?? '', s.subText, s.subMs);
    }

    if (s.toastSeq !== this.seenToast) {
      this.seenToast = s.toastSeq;
      if (s.toast !== '') this.showToast(s.toast, s.toastKind);
    }
  }

  /**
   * Route the arrow around building blocks (see game/missions/PointerRoute). Optional: without it the arrow points
   * straight at the goal.
   */
  setRouter(router: ((from: Vec2, to: Vec2) => Vec2) | null): void { this.router = router; }

  /**
   * One arrow for what to do next. Idle: 'Offer: <title>  85 m' at the nearest giver that can start right now.
   * During a mission: 'Goal: <objective>  40 m' at the nearest objective marker. Hidden while a mission has failed
   * and when there is nothing to point at, so a stale arrow can never outlive its mission. The arrow turns relative
   * to where the SCREEN faces (pass the camera yaw; heading 0 = north = -z, like the minimap) and, with a router, bends
   * around building blocks along the sidewalk; the distance text is always the straight distance. Call every frame
   * after update().
   */
  updatePointer(markers: readonly MissionMarker[], playerPos: Vec2, heading: number): void {
    let best: MissionMarker | null = null;
    let bestD = Infinity;
    const active = this.lastStatus === 'active';
    const wp = this.lastStatus !== 'failed' ? getWaypoint() : null;
    const nav = !wp && !active && this.lastStatus === 'idle' ? getNavTarget() : null;
    const side = markers.find((m) => m.side);   // SIDEJOBS
    if (side) {
      best = side; bestD = Math.hypot(side.x - playerPos.x, side.z - playerPos.z);
    } else if (wp) {
      best = { id: 'waypoint', kind: 'giver', x: wp.x, z: wp.z, radius: WAYPOINT_REACHED_M, color: '#38bdf8', label: wp.label };
      bestD = Math.hypot(wp.x - playerPos.x, wp.z - playerPos.z);
      if (bestD < WAYPOINT_REACHED_M && !this.inside) { setWaypoint(null); this.showToast('Waypoint reached', 'good'); }
    } else if (nav) {
      best = { id: `nav:${nav.id}`, kind: 'giver', x: nav.x, z: nav.z, radius: nav.radius, color: '#7cd6a0', label: nav.label };
      bestD = Math.hypot(nav.x - playerPos.x, nav.z - playerPos.z);
    } else if (active || this.lastStatus === 'idle') {
      const want = active ? 'objective' : 'giver';
      for (const m of markers) {
        if (m.kind !== want) continue;
        const d = Math.hypot(m.x - playerPos.x, m.z - playerPos.z);
        if (d < bestD) { bestD = d; best = m; }
      }
    }
    if (!best || !Number.isFinite(bestD)) {
      this.pointerEl.hidden = true;
      this.lastPointerText = '';
      return;
    }
    this.pointerEl.hidden = false;
    this.pointerEl.dataset.dist = bestD.toFixed(1); // exact metres to the target, for the playtest state and tests
    this.pointerEl.dataset.kind = best.kind;
    const prefix = side ? 'Goal' : wp ? 'Pin' : active ? 'Goal' : nav ? 'Nav' : 'Offer';
    // Interiors are built 3 km off the map, so the straight distance to a street marker is meaningless in there.
    // "inside" is a where-it-is hint; for an objective that is to leave, it would contradict itself ("Head back outside  inside").
    const leaving = /\b(outside|leave|exit)\b/i.test(best.label);
    const text = this.inside ? (leaving ? `${prefix}: ${best.label}` : `${prefix}: ${best.label}  inside`) : bestD < best.radius + 2 ? `${prefix}: ${best.label}  here` : `${prefix}: ${best.label}  ${Math.round(bestD / POINTER_STEP_M) * POINTER_STEP_M} m`;
    if (text !== this.lastPointerText) { this.lastPointerText = text; this.pointerText.textContent = text; }
    this.pointerArrow.style.visibility = this.inside ? 'hidden' : '';
    if (this.inside) return;
    const aim = this.router && bestD >= best.radius + 2 ? this.router(playerPos, best) : best;
    const rel = angleDiff(heading, headingFromVec({ x: aim.x - playerPos.x, z: aim.z - playerPos.z }));
    const deg = Math.round((rel * 180 / Math.PI) / POINTER_ANGLE_STEP) * POINTER_ANGLE_STEP;
    if (deg !== this.lastPointerAngle) { this.lastPointerAngle = deg; this.pointerArrow.style.transform = `rotate(${deg}deg)`; }
  }

  /** Bottom-centre subtitle with highlighted keywords; clears itself after `ms`. */
  showSubtitle(text: string, ms = SUBTITLE_MS): void {
    if (this.subTimer !== null) clearTimeout(this.subTimer);
    this.subEl.textContent = '';
    this.subEl.append(...highlightKeywords(this.doc, text));
    this.subEl.hidden = text === '';
    this.subEl.classList.remove('in'); void this.subEl.offsetWidth; this.subEl.classList.add('in');
    this.subTimer = setTimeout(() => { this.subEl.hidden = true; this.subTimer = null; }, ms);
  }

  /** A speaker-tagged dialogue line (plain text, no keyword highlight); replaces whatever the bar showed. */
  showDialogue(who: string, text: string, ms = SUBTITLE_MS): void {
    if (this.subTimer !== null) clearTimeout(this.subTimer);
    this.subEl.textContent = '';
    if (who) {
      const w = this.doc.createElement('b');
      w.className = 'msn-who';
      w.textContent = who;
      this.subEl.append(w, this.doc.createTextNode(' '));
    }
    this.subEl.append(this.doc.createTextNode(text));
    this.subEl.hidden = text === '';
    this.subEl.classList.remove('in'); void this.subEl.offsetWidth; this.subEl.classList.add('in');
    this.subTimer = setTimeout(() => { this.subEl.hidden = true; this.subTimer = null; }, ms);
  }

  /**
   * Shows the banner when a job is done. The mission system goes straight from 'active' to 'idle' and never holds 'complete', so waiting for that
   * status (see `update`) showed no banner for any job; the event is what it does send.
   */
  connect(bus: { on(type: 'mission:completed', fn: (e: { title: string }) => void): unknown }): void {
    bus.on('mission:completed', (e) => this.showPassed(e.title, 0)); // the reward tallies as the cash lands (updateCash adds it)
  }

  /** "MISSION PASSED" banner: the title, then the reward tallies up. Cash that lands while it is up adds to the tally. */
  showPassed(title: string, reward = 0, ms = PASSED_MS): void {
    setText(this.passedTitle, title);
    this.passedShown = 0; this.passedTarget = reward;
    this.passedReward.hidden = reward <= 0;
    setText(this.passedReward, formatCash(0));
    this.passedEl.hidden = false;
    this.passedEl.classList.remove('in'); void this.passedEl.offsetWidth; this.passedEl.classList.add('in');
    if (this.passedTimer !== null) clearTimeout(this.passedTimer);
    this.passedTimer = setTimeout(() => { this.passedEl.hidden = true; this.passedTimer = null; }, ms);
  }

  private tallyPassed(dt: number): void {
    if (this.passedEl.hidden) return;
    this.passedReward.hidden = this.passedTarget <= 0;
    if (this.passedShown !== this.passedTarget) {
      const diff = this.passedTarget - this.passedShown;
      const step = Math.max(1, Math.abs(diff) * Math.min(1, dt * 2.2));
      this.passedShown = Math.abs(diff) <= step ? this.passedTarget : this.passedShown + Math.sign(diff) * step;
      setText(this.passedReward, formatCash(Math.round(this.passedShown)));
    }
  }

  private showCashDelta(d: number): void {
    this.deltaSum = this.deltaTimer !== null ? this.deltaSum + d : d;
    const txt = formatCashDelta(this.deltaSum);
    if (this.deltaTimer !== null) clearTimeout(this.deltaTimer);
    if (txt === null) { this.deltaEl.hidden = true; this.deltaTimer = null; return; }
    this.deltaEl.textContent = txt;
    this.deltaEl.dataset.sign = this.deltaSum > 0 ? 'up' : 'down';
    this.deltaEl.hidden = false;
    this.deltaEl.classList.remove('show'); void this.deltaEl.offsetWidth; this.deltaEl.classList.add('show');
    this.deltaTimer = setTimeout(() => { this.deltaEl.hidden = true; this.deltaTimer = null; this.deltaSum = 0; }, CASH_DELTA_MS);
  }

  private updateCash(target: number, dt: number): void {
    if (target !== this.cashTarget) {
      if (this.cashTarget > 0 || this.cashShown > 0) this.showCashDelta(target - this.cashTarget);
      if (!this.passedEl.hidden && target > this.cashTarget) this.passedTarget += target - this.cashTarget; // reward paid while the banner is up
      if (target > this.cashTarget) { this.cashEl.classList.remove('bump'); void this.cashEl.offsetWidth; this.cashEl.classList.add('bump'); }
      this.cashEl.dataset.flash = target > this.cashTarget ? 'up' : 'down';
      this.cashEl.classList.remove('flash'); void this.cashEl.offsetWidth; this.cashEl.classList.add('flash');
      this.cashTarget = target;
    }
    if (this.cashShown !== this.cashTarget) {
      const diff = this.cashTarget - this.cashShown;
      const step = Math.max(1, Math.abs(diff) * Math.min(1, dt * 6));
      this.cashShown = Math.abs(diff) <= step ? this.cashTarget : this.cashShown + Math.sign(diff) * step;
    }
    this.cashEl.hidden = this.cashShown <= 0 && this.cashTarget <= 0;
    setText(this.cashEl, formatCash(this.cashShown));
  }

  showToast(message: string, kind: 'info' | 'good' | 'bad' = 'info', ms = TOAST_MS): void {
    if (this.toastTimer !== null) clearTimeout(this.toastTimer);
    this.toastEl.textContent = message;
    this.toastEl.dataset.kind = kind;
    this.toastEl.hidden = false;
    this.toastEl.classList.remove('out');
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.add('out');
      this.toastTimer = setTimeout(() => { this.toastEl.hidden = true; this.toastTimer = null; }, 300);
    }, ms);
  }

  /**
   * One-time toast at the first spawn so a new player knows where HOME is (H7: nobody found it). Remembered in
   * localStorage; returns true when it was shown. main.ts calls this once after the first frame.
   */
  showHomeHint(): boolean {
    const KEY = 'gta-bedstuy.homeHint.v1';
    try { if (localStorage.getItem(KEY)) return false; } catch { /* private mode: show it every run */ }
    this.showToast(touchDevice() ? HOME_HINT.replace(/ \(press N.*\)$/, '') : HOME_HINT, 'info', 9000);
    try { localStorage.setItem(KEY, '1'); } catch { /* ignore */ }
    return true;
  }

  dispose(): void {
    if (this.toastTimer !== null) clearTimeout(this.toastTimer);
    this.doc.removeEventListener('keydown', this.onKey);
    if (this.deltaTimer) clearTimeout(this.deltaTimer); if (this.subTimer) clearTimeout(this.subTimer); this.deltaEl.remove(); this.subEl.remove(); this.col.remove(); this.cashEl.remove(); this.toastEl.remove(); this.retryEl.remove(); this.passedEl.remove(); if (this.passedTimer) clearTimeout(this.passedTimer);
  }
}

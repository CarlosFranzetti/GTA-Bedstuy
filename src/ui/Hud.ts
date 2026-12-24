import './hud.css';
import type { HudState } from '@/world/types';
import type { InputMode } from '@/core/Input';
import { GAME_BINDINGS, glyphFor } from '@/core/Bindings';
import { controlsLines } from '@/core/ControlsHelp';
import { DISCLAIMER } from './creditsData';
import { BACKDROPS, backdropUrl } from './backdrops';
import { POSTERS_ON, PosterStage } from './posters';
import { HAND_ICONS } from '@/game/combat/icons';
import type { HandsHudState } from '@/game/combat/items';

/** Optional radio extras next to `HudState.radioStation`: the now-playing file/speaker and the talk-show loop position. */
export interface RadioHudState {
  radioTrack?: string;
  /** 0..1 through the WBSY Talk loop; 0 or absent when another station is tuned. */
  talkProgress?: number;
}

/** Seconds the player's car has been pushed into something it cannot move (Vehicle.blockedSeconds); hint shows past BLOCKED_HINT_AFTER. */
export interface BlockedHudState {
  blockedSeconds?: number;
}
export const BLOCKED_HINT_AFTER = 1.5;
/** The prompt pill text while wedged, per input device (replaces "Exit car" until the car is free). */
export const BLOCKED_HINT: Record<InputMode, string> = {
  get keyboard() { return `Blocked: ${glyphFor('moveBack', { mode: 'keyboard' })} to reverse, ${glyphFor('handbrake', { mode: 'keyboard', inVehicle: true })} handbrake`; },
  touch: 'Blocked: pull back to reverse',
  get gamepad() { return `Blocked: ${glyphFor('moveBack', { mode: 'gamepad', inVehicle: true })} to reverse, ${glyphFor('handbrake', { mode: 'gamepad', inVehicle: true })} handbrake`; },
};

/** Optional real player vitals (0..1). The game has no health model yet: bars show HEAT (wanted) and SPEED until these are supplied. */
export interface VitalsHudState {
  health?: number;
  armour?: number;
}

/** Optional wanted cool-down flag: stars blink while the player is out of sight and the heat is draining. */
export interface WantedHudState { wantedCooling?: boolean }

/** POLICE2: the heat bar under the stars (0..1) and the one-line police state ("Police are watching", "Searching"). Both optional. */
export interface PoliceHudState { heat?: number; policeLine?: string }

/** Optional vehicle info: shown for a few seconds when the player gets in. */
export interface VehicleHudState { vehicleName?: string; vehicleClass?: string }
export const VEHICLE_CARD_MS = 3800;
/** How long the street and area name stay up after a new street, and how long a gained star flashes. */
export const PLACE_MS = 4500;
export const STAR_FLASH_MS = 1600;

/** Station banner: how long it stays after a tune, and how many stations the strip shows around the current one. */
export const STATION_BANNER_MS = 2600;
export const STATION_STRIP_SLOTS = 5;
const AREA_NAME = 'Bed-Stuy';
/** Speed bar full-scale (km/h). */
const SPEED_BAR_MAX = 140;

const FADE_MS = 400;
const MAX_STARS = 3;
/** Title backdrops: the in-engine shots (src/ui/backdrops.ts), one at a time, changing every TITLE_ART_MS. Missing in the single-file build, which keeps the graded dark backdrop. */
const TITLE_ART = BACKDROPS;
export const TITLE_ART_MS = 9000;

/**
 * Prompt prefixes the game may send (a key name, a touch caption or a pad button): they stand for the "enter / exit" action and
 * are rewritten to what the active device uses now, from the binding table ("F" on the keyboard unless rebound, "Y" on a pad).
 */
const GLYPH_ALIASES = new Set(['F', 'CAR', 'A', 'Y', 'Triangle']);

const WELCOME_TITLE = 'Welcome to Bed-Stuy';
const WELCOME_SUB = 'Brooklyn, New York';
const CARD_HOLD_MS = 3600;
const CARD_FADE_MS = 900;
const TOAST_MS = 2600;

const finite = (n: number, fallback = 0): number => (Number.isFinite(n) ? n : fallback);

/** Writes only when the value actually changed, to avoid needless DOM churn each frame. */
function setText(node: Element, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

/**
 * Plain-DOM HUD overlay built inside `root` (the root gets the `hud-root` class).
 * Works on a detached root too; `update()` never requires the DOM to be attached.
 */
export class Hud {
  private readonly doc: Document;
  private readonly rootEl: HTMLElement;
  private readonly fpsEl: HTMLElement;
  private readonly starsEl: HTMLElement;
  private readonly heatEl: HTMLElement;
  private readonly heatFill: HTMLElement;
  private readonly heatLine: HTMLElement;
  private readonly starEls: HTMLElement[] = [];
  private readonly promptEl: HTMLElement;
  private readonly speedEl: HTMLElement;
  private readonly speedValueEl: HTMLElement;
  private readonly streetEl: HTMLElement;
  private readonly areaEl: HTMLElement;
  private readonly vehicleEl: HTMLElement;
  private readonly vehicleNameEl: HTMLElement;
  private readonly vehicleClassEl: HTMLElement;
  private vehicleTimer: ReturnType<typeof setTimeout> | null = null;
  private starTimer: ReturnType<typeof setTimeout> | null = null;
  private wasInVehicle = false;
  private readonly locationEl: HTMLElement;
  private readonly barsEl: HTMLElement;
  private readonly bars = new Map<string, { row: HTMLElement; fill: HTMLElement }>();
  private readonly stationBanner: HTMLElement;
  private readonly stationNameEl: HTMLElement;
  private readonly stationSubEl: HTMLElement;
  private readonly stationStripEl: HTMLElement;
  private stations: string[] = [];
  private lastStation = '';
  private stationTimer: ReturnType<typeof setTimeout> | null = null;
  private lastStreet = '';
  private readonly placeEl: HTMLElement;
  private readonly radioEl: HTMLElement;
  private readonly splashEl: HTMLElement;
  /** The title screen appeared (true: showSplash) or the player started (false: hideSplash). The host starts / fades the title theme here. */
  onSplash: ((shown: boolean) => void) | null = null;
  /** The START prompt on the title screen was clicked: the host starts the game. */
  onStart: (() => void) | null = null;
  /** The CREDITS button on the title screen was pressed: the host opens the roll. */
  onCredits: (() => void) | null = null;
  private readonly cardEl: HTMLElement;
  private readonly cardTitleEl: HTMLElement;
  private readonly cardSubEl: HTMLElement;
  private readonly toastEl: HTMLElement;
  private fadeTimer: ReturnType<typeof setTimeout> | null = null;
  private cardTimers: Array<ReturnType<typeof setTimeout>> = [];
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private welcomed = false;
  private lastStars = -1;
  private lastSpeedText = '';
  private lastPrompt = '';
  private inputMode: InputMode = 'keyboard';
  /** The hands widget (top right, under the money): what the action button does now. Tapping it steps to the next item (phones). */
  onCycleHands: (() => void) | null = null;
  private readonly handsEl: HTMLElement;
  private readonly handsIconEl: HTMLElement;
  private readonly handsCountEl: HTMLElement;
  private handsKey = '';
  private readonly reticleEl: HTMLElement;
  private readonly hitMarkEl: HTMLElement;
  private hitMarkAt = -1e9;
  private lastShots = 0;

  constructor(root: HTMLElement) {
    this.doc = root.ownerDocument;
    this.rootEl = root;
    root.classList.add('hud-root');

    this.fpsEl = this.make('div', 'hud-fps');

    this.starsEl = this.make('div', 'hud-stars');
    for (let i = 0; i < MAX_STARS; i++) {
      const star = this.make('span', 'hud-star');
      this.starsEl.appendChild(star);
      this.starEls.push(star);
    }

    this.heatEl = this.make('div', 'hud-heat');
    this.heatEl.hidden = true;
    this.heatFill = this.make('div', 'hud-heat-fill');
    this.heatLine = this.make('div', 'hud-heat-line');
    this.heatEl.append(this.heatFill, this.heatLine);

    this.promptEl = this.make('div', 'hud-prompt');
    this.promptEl.hidden = true;
    this.promptEl.dataset.mode = this.inputMode;
    GAME_BINDINGS.onChange(() => { if (this.lastPrompt) this.renderPrompt(this.lastPrompt, true); }); // a rebind or a different pad rewrites the key shown

    this.speedEl = this.make('div', 'hud-speed');
    this.speedEl.hidden = true;
    this.speedValueEl = this.make('span', 'hud-speed-value');
    const unit = this.make('span', 'hud-speed-unit');
    unit.textContent = 'km/h';
    this.speedEl.append(this.speedValueEl, unit);

    // Bottom-right: street name (fades in on change), area name, radio caption.
    const location = this.make('div', 'hud-location');
    this.locationEl = location;
    this.streetEl = this.make('span', 'hud-street');
    this.areaEl = this.make('span', 'hud-area');
    this.areaEl.textContent = AREA_NAME;
    this.radioEl = this.make('span', 'hud-radio');
    this.vehicleEl = this.make('div', 'hud-vehicle');
    this.vehicleEl.hidden = true;
    this.vehicleNameEl = this.make('span', 'hud-vehicle-name');
    this.vehicleClassEl = this.make('span', 'hud-vehicle-class');
    this.vehicleEl.append(this.vehicleNameEl, this.vehicleClassEl);
    const place = this.make('div', 'hud-place');
    place.append(this.streetEl, this.areaEl);
    this.placeEl = place;
    location.append(this.vehicleEl, this.speedEl, place, this.radioEl); // the speed sits in the same column, so a long radio line can never overlap it

    // Bars under the minimap (bottom-left).
    this.barsEl = this.make('div', 'hud-bars');
    for (const [id, label] of [['health', 'HP'], ['armour', 'AR'], ['heat', 'HEAT'], ['speed', 'SPD']] as const) {
      const row = this.make('div', `hud-bar hud-bar-${id}`);
      row.hidden = true;
      const lbl = this.make('span', 'hud-bar-lbl');
      lbl.textContent = label;
      const track = this.make('span', 'hud-bar-track');
      const fill = this.make('i', 'hud-bar-fill');
      track.appendChild(fill);
      row.append(lbl, track);
      this.barsEl.appendChild(row);
      this.bars.set(id, { row, fill });
    }

    // Station banner: big name + horizontal strip, top-centre, shown briefly when the station changes.
    this.stationBanner = this.make('div', 'hud-station');
    this.stationBanner.hidden = true;
    this.stationNameEl = this.make('div', 'hud-station-name');
    this.stationSubEl = this.make('div', 'hud-station-sub');
    this.stationStripEl = this.make('div', 'hud-station-strip');
    this.stationBanner.append(this.stationNameEl, this.stationSubEl, this.stationStripEl);

    // GTA-style neighbourhood card, bottom-centre-left, fades on its own.
    this.cardEl = this.make('div', 'hud-card');
    this.cardEl.hidden = true;
    this.cardTitleEl = this.make('div', 'hud-card-title');
    this.cardSubEl = this.make('div', 'hud-card-sub');
    this.cardEl.append(this.cardTitleEl, this.cardSubEl);

    this.toastEl = this.make('div', 'hud-toast');
    this.toastEl.hidden = true;
    this.toastEl.setAttribute('role', 'status');

    // Splash is appended last so it paints over everything else.
    this.splashEl = this.make('div', 'hud-splash');
    const art = this.make('div', 'hud-art');
    art.setAttribute('aria-hidden', 'true');
    this.loadArt(art);
    const shade = this.make('div', 'hud-shade');
    const barT = this.make('div', 'hud-bar top'), barB = this.make('div', 'hud-bar bot');
    const by = this.make('p', 'hud-by');
    by.textContent = 'Carlos Franzetti presents';
    const title = this.make('h1', 'hud-title');
    const gta = this.make('span', 'hud-title-a');
    gta.textContent = 'GTA';
    const stuy = this.make('span', 'hud-title-b');
    stuy.textContent = 'BED-STUY';
    title.append(gta, this.doc.createTextNode(' '), stuy);
    const rule = this.make('div', 'hud-rule');
    const subtitle = this.make('p', 'hud-subtitle');
    subtitle.textContent = DISCLAIMER;
    const start = this.make('p', 'hud-start');
    // a phone has no space bar: there the prompt says what works
    let coarse = false;
    try { coarse = !!this.doc.defaultView?.matchMedia?.('(pointer: coarse)').matches; } catch { /* no matchMedia */ }
    start.textContent = coarse ? 'tap to start' : 'press space to start';
    // the prompt itself is a button for a mouse; a tap anywhere starts on a touch screen (the host decides, see onStart)
    for (const t of ['pointerdown', 'mousedown', 'touchstart']) start.addEventListener(t, (e) => e.stopPropagation());
    start.addEventListener('click', (e) => { e.stopPropagation(); this.onStart?.(); });
    start.style.cursor = 'pointer';
    start.style.pointerEvents = 'auto';
    const startSub = this.make('p', 'hud-start-sub');
    startSub.textContent = coarse ? 'best played sideways' : 'A on a gamepad · tap on a phone';
    const credits = this.make('button', 'hud-credits');
    credits.type = 'button';
    credits.textContent = 'Credits';
    // a press on the button is not "start the game": keep it from reaching the overlay's first-gesture handler
    for (const t of ['pointerdown', 'mousedown', 'touchstart']) credits.addEventListener(t, (e) => e.stopPropagation());
    credits.addEventListener('click', (e) => { e.stopPropagation(); this.onCredits?.(); });
    const fold = this.make('details', 'hud-fold');
    for (const t of ['pointerdown', 'mousedown', 'touchstart', 'click']) fold.addEventListener(t, (e) => e.stopPropagation());
    const summary = this.doc.createElement('summary');
    summary.textContent = 'Controls';
    const controls = this.make('ul', 'hud-controls');
    for (const label of controlsLines()) {
      const li = this.doc.createElement('li');
      li.textContent = label;
      controls.appendChild(li);
    }
    fold.append(summary, controls);
    const lock = this.make('div', 'hud-lock');
    const links = this.make('div', 'hud-links');
    links.append(credits, fold);
    lock.append(title, rule, start, startSub, links);
    this.splashEl.append(art, shade, barT, barB, by, lock, subtitle);

    // hands widget: a drawn icon of what is in hand and its count (hidden in a car, where the action button does nothing yet)
    this.handsEl = this.make('div', 'hud-hands');
    this.handsEl.hidden = true;
    this.handsIconEl = this.make('span', 'hud-hands-icon');
    this.handsCountEl = this.make('span', 'hud-hands-count');
    this.handsEl.append(this.handsIconEl, this.handsCountEl);
    this.handsEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.onCycleHands?.(); });
    // aiming reticle: a thin ring with four ticks and a centre dot, drawn in CSS at the middle of the screen while a pistol or a throwable is in hand
    this.reticleEl = this.make('div', 'hud-reticle');
    this.reticleEl.hidden = true;
    this.reticleEl.setAttribute('aria-hidden', 'true');
    this.reticleEl.append(this.make('span', 'hud-reticle-ring'), this.make('span', 'hud-reticle-dot'));
    for (const side of ['n', 'e', 's', 'w']) this.reticleEl.append(this.make('span', `hud-reticle-tick hud-reticle-${side}`));
    this.hitMarkEl = this.make('div', 'hud-hitmark');
    for (let i = 0; i < 4; i++) this.hitMarkEl.append(this.make('i', 'hud-hitmark-stroke'));
    this.reticleEl.append(this.hitMarkEl);

    root.append(
      this.fpsEl,
      this.starsEl,
      this.heatEl,
      this.handsEl,
      this.reticleEl,
      this.promptEl,
      this.barsEl,
      location,
      this.stationBanner,
      this.cardEl,
      this.toastEl,
      this.splashEl,
    );
  }

  /** A shot of the player's hit somebody (FEEL): four short strokes at the reticle; longer and red when the person went down. */
  hitMark(down = false): void {
    if (this.reticleEl.hidden) return;
    // a shotgun load can hit several people in one shot: a knock-down is not overwritten by the lighter hit after it
    if (!down && this.hitMarkEl.classList.contains('down') && performance.now() - this.hitMarkAt < 60) return;
    this.hitMarkAt = performance.now();
    this.hitMarkEl.classList.remove('on', 'down'); void this.hitMarkEl.offsetWidth;
    this.hitMarkEl.classList.toggle('down', down); this.hitMarkEl.classList.add('on');
  }

  /** Show what is in the player's hands (null hides the widget: in a car, indoors, nothing to show). Cheap to call every frame. */
  setHands(s: HandsHudState | null): void {
    const key = s ? `${s.item}|${s.count}|${s.reserve}|${s.reloading}|${s.aim ? 1 : 0}|${s.shots ?? 0}|${s.dim ? 1 : 0}` : '';
    if (key === this.handsKey) return;
    this.handsKey = key;
    this.handsEl.hidden = !s;
    this.reticleEl.hidden = !s || !s.aim || !!s.dim;
    if (!s) return;
    this.handsEl.classList.toggle('dim', !!s.dim);
    this.handsEl.title = s.dim ? 'No action from a car yet' : '';
    this.reticleEl.dataset.item = s.item;
    this.reticleEl.classList.toggle('empty', s.count === 0);
    this.reticleEl.classList.toggle('reloading', s.reloading);
    const shots = s.shots ?? 0;
    if (shots !== this.lastShots) {
      this.lastShots = shots;
      this.reticleEl.classList.remove('kick'); void this.reticleEl.offsetWidth; this.reticleEl.classList.add('kick'); // restart the CSS animation
    }
    this.handsEl.dataset.item = s.item;
    this.handsEl.classList.toggle('empty', s.count === 0);
    this.handsEl.classList.toggle('reloading', s.reloading);
    this.handsIconEl.innerHTML = HAND_ICONS[s.item];
    this.handsCountEl.textContent = s.reloading ? '...' : s.count === null ? '' : s.reserve === null ? String(s.count) : `${s.count}/${s.reserve}`;
  }

  update(state: HudState & RadioHudState & BlockedHudState & VitalsHudState & WantedHudState & VehicleHudState & PoliceHudState): void {
    const stars = Math.round(Math.min(MAX_STARS, Math.max(0, finite(state.stars))));
    this.starEls.forEach((el, i) => {
      const on = i < stars;
      setText(el, on ? '★' : '☆');
      el.classList.toggle('on', on);
    });
    if (this.lastStars !== -1 && stars !== this.lastStars) this.pulseStars();
    if (this.lastStars !== -1 && stars > this.lastStars) this.flashStars();
    this.starsEl.classList.toggle('cooling', stars > 0 && state.wantedCooling === true);
    if (stars !== this.lastStars) this.starsEl.setAttribute('aria-label', `Wanted level ${stars} of ${MAX_STARS}`);
    this.lastStars = stars;
    // POLICE2: a thin heat bar and a quiet state line under the stars; hidden while nothing is happening
    const heat = Math.min(1, Math.max(0, finite(state.heat ?? 0)));
    const line = state.policeLine ?? '';
    const showHeat = heat > 0.02 || line !== '';
    this.heatEl.hidden = !showHeat;
    if (showHeat) {
      this.heatFill.style.width = `${Math.round(heat * 100)}%`;
      this.heatEl.classList.toggle('warn', heat >= 0.45);
      setText(this.heatLine, line);
    }

    this.setSpeed(String(Math.round(Math.abs(finite(state.speedKmh)))));
    this.speedEl.hidden = !state.inVehicle;

    const blocked = state.inVehicle && finite(state.blockedSeconds ?? 0) > BLOCKED_HINT_AFTER;
    const prompt = blocked ? BLOCKED_HINT[this.inputMode] : state.prompt ?? '';
    this.setPrompt(prompt);
    this.promptEl.hidden = prompt.trim() === '';
    this.rootEl.classList.toggle('has-help', !this.promptEl.hidden); // the objective box makes room for the help text above it

    const street = state.streetName ?? '';
    setText(this.streetEl, street);
    if (street !== this.lastStreet) {
      if (street !== '' && this.lastStreet !== '') this.restart(this.locationEl, 'fresh');
      if (street !== '') this.restart(this.placeEl, 'show'); // fades in, holds PLACE_MS, fades out (CSS)
      this.lastStreet = street;
    }
    if (state.inVehicle && !this.wasInVehicle && state.vehicleName) this.showVehicle(state.vehicleName, state.vehicleClass ?? '');
    if (!state.inVehicle && this.wasInVehicle) this.vehicleEl.hidden = true;
    this.wasInVehicle = state.inVehicle;
    this.locationEl.hidden = street === '' && !state.radioStation && !state.inVehicle;
    const radio = state.radioStation ?? '';
    if (radio !== this.lastStation) {
      if (radio !== '' && this.lastStation !== '') this.showStationBanner(radio);
      this.lastStation = radio;
    }
    this.updateBars(state);
    const track = state.radioTrack ?? '';
    setText(this.radioEl, track ? `${radio} \u2014 ${track}` : radio);
    const talk = finite(state.talkProgress ?? 0);
    if (talk > 0 && talk <= 1) { this.radioEl.dataset.talk = '1'; this.radioEl.style.setProperty('--talk', talk.toFixed(3)); }
    else if (this.radioEl.dataset.talk) { delete this.radioEl.dataset.talk; this.radioEl.style.removeProperty('--talk'); }
    this.radioEl.hidden = !(state.inVehicle && radio !== '');

    setText(this.fpsEl, `${Math.round(finite(state.fps))} FPS`);
  }

  /** Switch glyphs (prompt pill) to the device the player is using. */
  setInputMode(mode: InputMode): void {
    if (mode === this.inputMode) return;
    this.inputMode = mode;
    this.promptEl.dataset.mode = mode;
    this.renderPrompt(this.lastPrompt, true);
  }

  getInputMode(): InputMode { return this.inputMode; }

  /** Station names for the banner's strip, in dial order. */
  setStations(names: readonly string[]): void { this.stations = [...names]; }

  /** Banner for `station`: big name (before the dash), tagline, and up to STATION_STRIP_SLOTS stations around it. */
  showStationBanner(station: string): void {
    const [head, ...rest] = station.split(/\s+[\u2014-]\s+/);
    setText(this.stationNameEl, head);
    setText(this.stationSubEl, rest.join(' \u2014 '));
    this.stationSubEl.hidden = rest.length === 0;
    this.stationStripEl.textContent = '';
    const list = this.stations.length > 0 && this.stations.includes(station) ? this.stations : [station];
    const n = list.length;
    const slots = Math.min(STATION_STRIP_SLOTS, n);
    const cur = list.indexOf(station);
    for (let k = 0; k < slots; k++) {
      const name = list[(((cur + k - Math.floor(slots / 2)) % n) + n) % n];
      const chip = this.make('span', 'hud-station-chip');
      chip.textContent = name.split(/\s+[\u2014-]\s+/)[0];
      if (k === Math.floor(slots / 2)) chip.classList.add('on');
      this.stationStripEl.appendChild(chip);
    }
    this.stationBanner.hidden = false;
    this.restart(this.stationBanner, 'in');
    if (this.stationTimer !== null) clearTimeout(this.stationTimer);
    this.stationTimer = setTimeout(() => { this.stationBanner.hidden = true; this.stationTimer = null; }, STATION_BANNER_MS);
  }

  private updateBars(state: VitalsHudState & HudState): void {
    const frac = (v: number): number => Math.min(1, Math.max(0, finite(v)));
    const set = (id: string, show: boolean, v = 0): void => {
      const b = this.bars.get(id);
      if (!b) return;
      b.row.hidden = !show;
      if (show) b.fill.style.width = `${Math.round(frac(v) * 100)}%`;
    };
    const hasHealth = typeof state.health === 'number';
    set('health', hasHealth, state.health);
    set('armour', typeof state.armour === 'number' && state.armour > 0, state.armour);
    set('heat', true, Math.round(Math.min(MAX_STARS, Math.max(0, finite(state.stars)))) / MAX_STARS);
    set('speed', !!state.inVehicle, Math.abs(finite(state.speedKmh)) / SPEED_BAR_MAX);
  }

  private restart(el: HTMLElement, cls: string): void {
    el.classList.remove(cls);
    void el.offsetWidth; // restart the CSS animation
    el.classList.add(cls);
  }

  /** Short message at the top-centre (e.g. "Controller connected"). */
  showToast(message: string, ms = TOAST_MS): void {
    if (this.toastTimer !== null) clearTimeout(this.toastTimer);
    this.toastEl.textContent = message;
    this.toastEl.hidden = false;
    this.toastEl.classList.remove('out');
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.add('out');
      this.toastTimer = setTimeout(() => { this.toastEl.hidden = true; this.toastTimer = null; }, 300);
    }, ms);
  }

  /** Neighbourhood card: holds, then fades out. */
  showLocationCard(title: string, sub = ''): void {
    for (const t of this.cardTimers) clearTimeout(t);
    this.cardTimers = [];
    this.cardTitleEl.textContent = title;
    this.cardSubEl.textContent = sub;
    this.cardSubEl.hidden = sub === '';
    this.cardEl.hidden = false;
    this.cardEl.classList.remove('out');
    void this.cardEl.offsetWidth; // restart the CSS entrance animation
    this.cardEl.classList.add('in');
    this.cardTimers.push(setTimeout(() => {
      this.cardEl.classList.remove('in');
      this.cardEl.classList.add('out');
      this.cardTimers.push(setTimeout(() => { this.cardEl.hidden = true; }, CARD_FADE_MS));
    }, CARD_HOLD_MS));
  }

  /** The vehicle name and class, a few seconds after getting in. */
  showVehicle(name: string, cls = ''): void {
    setText(this.vehicleNameEl, name);
    setText(this.vehicleClassEl, cls);
    this.vehicleClassEl.hidden = cls === '';
    this.vehicleEl.hidden = false;
    this.restart(this.vehicleEl, 'in');
    if (this.vehicleTimer !== null) clearTimeout(this.vehicleTimer);
    this.vehicleTimer = setTimeout(() => { this.vehicleEl.hidden = true; this.vehicleTimer = null; }, VEHICLE_CARD_MS);
  }

  private flashStars(): void {
    this.restart(this.starsEl, 'gain');
    if (this.starTimer !== null) clearTimeout(this.starTimer);
    this.starTimer = setTimeout(() => { this.starsEl.classList.remove('gain'); this.starTimer = null; }, STAR_FLASH_MS);
  }

  private pulseStars(): void {
    this.starsEl.classList.remove('pulse');
    void this.starsEl.offsetWidth; // restart the animation
    this.starsEl.classList.add('pulse');
  }

  /** One fixed-width cell per digit so the readout never jitters. */
  private setSpeed(text: string): void {
    if (text === this.lastSpeedText) return;
    this.lastSpeedText = text;
    this.speedValueEl.textContent = '';
    for (const ch of text) {
      const d = this.doc.createElement('span');
      d.className = 'hud-digit';
      d.textContent = ch;
      this.speedValueEl.appendChild(d);
    }
  }

  private setPrompt(prompt: string): void {
    if (prompt === this.lastPrompt) return;
    this.lastPrompt = prompt;
    this.renderPrompt(prompt, false);
  }

  private renderPrompt(prompt: string, force: boolean): void {
    if (!force && this.promptEl.dataset.src === prompt) return;
    this.promptEl.dataset.src = prompt;
    const m = /^(\S+)\s{2}(.*)$/.exec(prompt);
    this.promptEl.textContent = '';
    if (m) {
      const glyph = GLYPH_ALIASES.has(m[1]) ? glyphFor('enter', { mode: this.inputMode }) : m[1];
      const key = this.doc.createElement('span');
      key.className = 'hud-key';
      key.textContent = glyph;
      this.promptEl.append(key, this.doc.createTextNode(`  ${m[2]}`));
    } else {
      this.promptEl.textContent = prompt;
    }
  }

  /** Title illustration (public/art, hosted and native builds). Missing files (the single-file artifact) leave the graded dark backdrop. */
  private loadArt(host: HTMLElement): void {
    this.artHost = host;
    if (this.storyPosters) return; // the story posters are built when the title screen opens (showSplash) and let go when it closes
    for (const shot of TITLE_ART) {
      const img = this.doc.createElement('img');
      img.alt = '';
      img.style.objectPosition = shot.pos;
      img.decoding = 'async';
      // the first picture to arrive shows at once; the others join the rotation (see cycleArt)
      img.addEventListener('load', () => { this.artReady.push(img); if (this.artReady.length === 1) img.classList.add('on'); });
      img.addEventListener('error', () => img.remove());
      const url = backdropUrl(this.doc, shot.file);
      if (!url) continue;
      img.src = url;
      host.appendChild(img);
    }
  }

  /** Hosted and native builds: the title screen shows the story posters (src/ui/posters.ts), not the in-engine shots. */
  private readonly storyPosters: boolean = POSTERS_ON;
  private artHost: HTMLElement | null = null;
  private posters: PosterStage | null = null;
  /** Title pictures that have loaded, and which one is up. */
  private readonly artReady: HTMLImageElement[] = [];
  private artAt = 0;
  private artTimer: ReturnType<typeof setInterval> | null = null;
  /** Brings the next loaded title picture up (the CSS cross-fades `.on`). */
  private cycleArt(): void {
    if (this.artReady.length < 2) return;
    this.artReady[this.artAt % this.artReady.length]?.classList.remove('on');
    this.artAt = (this.artAt + 1) % this.artReady.length;
    this.artReady[this.artAt]?.classList.add('on');
  }

  showSplash(): void {
    this.clearFadeTimer();
    this.splashEl.classList.remove('fading');
    this.splashEl.style.display = '';
    if (this.storyPosters) { if (this.artHost && !this.posters) this.posters = new PosterStage(this.doc, this.artHost, { bleed: true }); }
    else if (this.artTimer === null) this.artTimer = setInterval(() => this.cycleArt(), TITLE_ART_MS);
    this.onSplash?.(true);
  }

  hideSplash(): void {
    this.clearFadeTimer();
    if (this.artTimer !== null) { clearInterval(this.artTimer); this.artTimer = null; }
    this.splashEl.classList.add('fading');
    this.fadeTimer = setTimeout(() => {
      this.fadeTimer = null;
      this.posters?.release(); this.posters = null;
      this.splashEl.style.display = 'none';
    }, FADE_MS);
    this.onSplash?.(false);
    if (!this.welcomed) {
      this.welcomed = true;
      this.showLocationCard(WELCOME_TITLE, WELCOME_SUB);
    }
  }

  private clearFadeTimer(): void {
    if (this.fadeTimer !== null) {
      clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private make<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
    const el = this.doc.createElement(tag);
    el.className = className;
    return el;
  }
}

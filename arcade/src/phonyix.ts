/** ARCADE: PHONYIX, the owner's own engine unchanged (games/phonyix), with a player's game on the big canvas and a demo on the cabinet's tube. */
import { createGame, updateGame, renderGame, startGame, getGameDimensions, type GameState } from '../games/phonyix/engine';
import { initAudio, setMuted } from '../games/phonyix/audio';

const { w: GW, h: GH } = getGameDimensions(), STEP = 1000 / 60;
export const phonyix = {
  /** the picture on the cabinet */
  tube: Object.assign(document.createElement('canvas'), { width: 360, height: 600 }),
  big: null as HTMLCanvasElement | null, on: false, muted: false, score: 0,
  demo: createGame(), game: createGame(), left: false, right: false, acc: 0, demoT: 0, drag: null as { x: number; at: number } | null,
  /** a new machine for the next quarter (ARCADE2: the walk-in arcade never resumes an abandoned game) */
  fresh(): void { this.game = createGame(); this.drag = null; this.acc = 0; this.left = this.right = false; },
  open(big: HTMLCanvasElement): void { this.big = big; this.on = true; initAudio(); setMuted(this.muted); this.fit(); },
  close(): void { this.on = false; this.left = this.right = false; this.game.shooting = false; setMuted(true); },
  fit(): void { if (!this.big) return; const r = this.big.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); this.big.width = Math.max(1, Math.round(r.width * d)); this.big.height = Math.max(1, Math.round(r.height * d)); },
  waiting(): boolean { return ['title', 'gameover', 'victory'].includes(this.game.state); },
  fire(down: boolean): void { if (down && this.waiting()) { startGame(this.game); return; } this.game.shooting = down; },
  key(e: KeyboardEvent, down: boolean): void {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.left = down; else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.right = down;
    else if (e.code === 'Space' || e.code === 'KeyZ' || (e.code === 'Enter' && this.waiting())) { if (!e.repeat) this.fire(down); } else if (e.code === 'KeyM' && down) { this.muted = !this.muted; setMuted(this.muted); } else return;
    e.preventDefault();
  },
  pointer(kind: 'down' | 'move' | 'up', x: number): void {
    const g = this.game, k = this.big!.getBoundingClientRect().height / GH;
    if (kind === 'down') { if (this.waiting()) { startGame(g); return; } this.drag = { x, at: g.targetInputX }; g.shooting = true; }
    else if (kind === 'move' && this.drag) g.targetInputX = Math.max(0, Math.min(GW, this.drag.at + (x - this.drag.x) / k)); else if (kind === 'up') { this.drag = null; g.shooting = false; }
  },
  /** a player who is quite good and never looks up */
  bot(g: GameState): void {
    if (g.state !== 'playing' && g.state !== 'waveclear') { if (++this.demoT > 260) { this.demoT = 0; startGame(g); } return; }
    const danger = g.bullets.find((b) => b.isEnemy && b.alive && b.y > GH * 0.6 && Math.abs(b.x - g.player.x) < 20), prey = g.enemies.filter((e) => e.alive).sort((a, b) => Math.abs(a.x - g.player.x) - Math.abs(b.x - g.player.x))[0];
    const want = danger ? g.player.x + (danger.x > g.player.x ? -46 : 46) : prey ? prey.x + prey.vx * 20 : GW / 2; g.targetInputX += Math.max(-3.4, Math.min(3.4, Math.max(12, Math.min(GW - 12, want)) - g.targetInputX)); g.shooting = g.frame % 40 < 30;
  },
  tick(ms: number, near: boolean): void {
    this.acc = Math.min(100, this.acc + ms); const g = this.on ? this.game : this.demo; let n = 0;
    for (; this.acc >= STEP; this.acc -= STEP, n++) {
      if (this.on) { if (g.state === 'playing') { if (this.left) g.targetInputX = Math.max(0, g.targetInputX - 4); if (this.right) g.targetInputX = Math.min(GW, g.targetInputX + 4); } } else { this.bot(g); g.hiScore = 1e9; } // the demo never writes a high score
      updateGame(g);
    }
    if (!n) return;
    if (this.on && this.big) { renderGame(this.big.getContext('2d')!, g, this.big.width, this.big.height); this.score = g.score; }
    else if (near) { g.hiScore = 25250; renderGame(this.tube.getContext('2d')!, g, this.tube.width, this.tube.height); }
  },
};
setMuted(true);

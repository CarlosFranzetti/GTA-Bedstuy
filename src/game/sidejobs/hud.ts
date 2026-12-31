/** SIDEJOBS: the job's own corner of the screen: a block and a key pill under the mission box. Plain DOM in the house styles. */
import './sidejobs.css';

export interface PanelView { title: string; line: string; clock: number | null; bar: number | null; barLabel: string; foot: string }

const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class SideHud {
  private panel: HTMLElement | null = null;
  private pill: HTMLButtonElement | null = null;
  private last = '';
  private lastPill = '';

  constructor(private readonly doc: Document | null, private readonly onTap: () => void) {}

  private make(tag: string, cls: string, into: Element): HTMLElement { const e = this.doc!.createElement(tag); e.className = cls; into.appendChild(e); return e; }

  show(v: PanelView | null): void {
    const col = this.doc?.querySelector('.msn-col');
    if (!col) return;
    if (!v) { if (this.panel) this.panel.hidden = true; this.last = ''; return; }
    const key = `${v.title}|${v.line}|${v.clock === null ? '' : Math.ceil(v.clock)}|${v.bar === null ? '' : Math.round(v.bar)}|${v.foot}`;
    if (key === this.last && this.panel) return;
    this.last = key;
    if (!this.panel) {
      this.panel = this.make('div', 'msn-panel sj-panel', col);
      this.make('div', 'msn-title', this.panel); this.make('div', 'msn-objective', this.panel);
      const meta = this.make('div', 'msn-meta', this.panel); this.make('span', 'msn-timer', meta); this.make('span', 'sj-barlabel', meta);
      this.make('i', '', this.make('div', 'msn-bar', this.panel));
      this.make('div', 'sj-foot', this.panel);
    }
    const p = this.panel, q = (s: string): HTMLElement => p.querySelector<HTMLElement>(s)!;
    p.hidden = false;
    q('.msn-title').textContent = v.title;
    q('.msn-objective').textContent = v.line;
    const t = q('.msn-timer');
    t.hidden = v.clock === null;
    if (v.clock !== null) { t.textContent = clock(Math.ceil(v.clock)); t.classList.toggle('low', v.clock <= 10); }
    q('.sj-barlabel').textContent = v.barLabel;
    q('.msn-bar').hidden = v.bar === null;
    if (v.bar !== null) q('.msn-bar > i').style.width = `${Math.max(0, Math.min(100, v.bar))}%`;
    q('.sj-foot').textContent = v.foot;
  }

  /** the key pill; '' hides it. `key` is what the player presses (empty on a touch screen: the pill itself is the button). */
  prompt(key: string, text: string): void {
    const root = this.doc?.querySelector('.msn-col');
    if (!root) return;
    const sig = text ? `${key}|${text}` : '';
    if (sig === this.lastPill) return;
    this.lastPill = sig;
    if (!this.pill) {
      this.pill = this.make('button', 'hud-prompt sj-prompt', root) as HTMLButtonElement;
      this.pill.type = 'button';
      this.pill.addEventListener('click', (e) => { e.preventDefault(); this.onTap(); });
    }
    this.pill.hidden = !text;
    this.pill.textContent = '';
    if (!text) return;
    if (key) this.make('span', 'hud-key', this.pill).textContent = key;
    this.pill.appendChild(this.doc!.createTextNode(`${key ? '  ' : ''}${text}`));
  }

  dispose(): void { this.panel?.remove(); this.pill?.remove(); this.panel = null; this.pill = null; }
}

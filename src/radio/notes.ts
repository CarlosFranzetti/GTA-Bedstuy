/**
 * RADIOLAB: the owner's thumbs up, thumbs down and notes. Kept in localStorage under one key (there is no server) and
 * exported as the same Markdown as scripts/dev/review/index.html. Item ids are the ones scripts/dev/review/build.py uses.
 */
export const NOTES_KEY = 'gta-bedstuy.radiopage.notes.v1';
/** Section order of the Markdown, as the review page's cards are ordered. */
export const NOTE_KINDS = ['Skits', 'Ads', 'Stations', 'Radio voices', 'Street voices', 'Story voices'] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];

/** What a vote is about. `n` orders items inside their section. */
export interface Rated { id: string; kind: NoteKind; title: string; n: number }
export interface Mark extends Omit<Rated, 'id'> { vote: 'up' | 'down' | ''; note: string; at: string }
export type Marks = Record<string, Mark>;

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const storage = (): Store | null => { try { return localStorage; } catch { return null; } };

export class Notes {
  marks: Marks = {};
  /** False when the last save did not reach the device (private mode, storage full). */
  saved = true;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly store: Store | null = storage()) {
    try {
      const v = JSON.parse(store?.getItem(NOTES_KEY) ?? '{}') as unknown;
      if (v && typeof v === 'object') for (const [id, m] of Object.entries(v as Marks)) if (m && typeof m.title === 'string') this.marks[id] = m;
    } catch { /* unreadable: start empty */ }
  }

  get(id: string): Mark | undefined { return this.marks[id]; }

  private change(item: Rated, part: Partial<Pick<Mark, 'vote' | 'note'>>): void {
    const old = this.marks[item.id];
    this.marks[item.id] = { vote: old?.vote ?? '', note: old?.note ?? '', ...part, kind: item.kind, title: item.title, n: item.n, at: new Date().toISOString() };
    try { this.store?.setItem(NOTES_KEY, JSON.stringify(this.marks)); this.saved = !!this.store; } catch { this.saved = false; }
    this.listeners.forEach((f) => f());
  }

  /** The same thumb again takes the vote back. */
  vote(item: Rated, v: 'up' | 'down'): void { this.change(item, { vote: this.marks[item.id]?.vote === v ? '' : v }); }
  note(item: Rated, text: string): void { this.change(item, { note: text }); }

  onChange(f: () => void): () => void { this.listeners.add(f); return () => { this.listeners.delete(f); }; }

  count(): string {
    const v = Object.values(this.marks);
    return `${v.filter((m) => m.vote === 'up').length} up, ${v.filter((m) => m.vote === 'down').length} down, ${v.filter((m) => m.note).length} notes`;
  }

  markdown(d: Date = new Date()): string {
    const two = (x: number): string => String(x).padStart(2, '0');
    const o = [`# Review votes, ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, '', this.count() + '.'];
    for (const k of NOTE_KINDS) {
      const rows = Object.entries(this.marks).filter(([, m]) => m.kind === k && (m.vote || m.note)).sort((a, b) => a[1].n - b[1].n || a[0].localeCompare(b[0]));
      if (!rows.length) continue;
      o.push('', `## ${k}`, '');
      for (const [id, m] of rows) o.push(`- ${m.vote === 'up' ? 'KEEP' : m.vote === 'down' ? 'CHANGE' : 'NOTE'}: ${m.title} (${id})${m.note ? '\n  ' + m.note.replace(/\n/g, '\n  ') : ''}`);
    }
    return o.join('\n') + '\n';
  }
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '', attrs: Record<string, string> = {}): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

const THUMB = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M2 10h4v11H2zM8 21V10l5-8c2 0 3 1.400 2.500 3.500L15 9h5c1.500 0 2.400 1.300 2 2.800l-2.200 7.500c-.3 1-1.200 1.700-2.3 1.700z"/></svg>';

export interface RateBar { el: HTMLElement; show(item: Rated | null): void; vote(v: 'up' | 'down'): void }

/** Thumbs up, thumbs down and a note field for whatever `show` was last given. */
export function rateBar(notes: Notes, label: string): RateBar {
  let item: Rated | null = null;
  const box = el('div', 'rate', '', { role: 'group', 'aria-label': label });
  const head = el('div', 'rate-head');
  const title = el('b', 'rate-title');
  const btn = (v: 'up' | 'down', name: string): HTMLButtonElement => {
    const b = el('button', `thumb ${v}`, '', { type: 'button', 'data-vote': v, 'aria-pressed': 'false', 'aria-label': name });
    b.innerHTML = THUMB;
    b.addEventListener('click', () => { if (item) notes.vote(item, v); });
    return b;
  };
  const up = btn('up', 'Thumbs up: keep'), down = btn('down', 'Thumbs down: change');
  head.append(title, up, down);
  const note = el('textarea', 'rate-note', '', { rows: '2', placeholder: 'Note', 'aria-label': 'Note' });
  note.addEventListener('input', () => { if (item) notes.note(item, note.value); });
  box.append(head, note);
  const paint = (): void => {
    const m = item ? notes.get(item.id) : undefined;
    up.setAttribute('aria-pressed', String(m?.vote === 'up'));
    down.setAttribute('aria-pressed', String(m?.vote === 'down'));
  };
  notes.onChange(paint);
  return {
    el: box,
    vote: (v) => { if (item) notes.vote(item, v); },
    show(next) {
      box.hidden = !next;
      const moved = next?.id !== item?.id;
      item = next;
      if (!next) return;
      title.textContent = `Rate: ${next.title}`;
      if (moved) { note.value = notes.get(next.id)?.note ?? ''; paint(); }
    },
  };
}

/** "Copy my notes" and "Save .md", and the plain statement of where the notes live. */
export function notesBar(notes: Notes): HTMLElement {
  const box = el('section', 'notesbar', '', { 'aria-label': 'My notes' });
  const copy = el('button', 'n-copy', 'Copy my notes', { type: 'button' });
  const save = el('button', 'n-save', 'Save .md', { type: 'button' });
  const state = el('span', 'n-state', '', { role: 'status' });
  const out = el('textarea', 'n-out', '', { rows: '8', readonly: '', 'aria-label': 'My notes as Markdown' });
  out.hidden = true;
  const paint = (): void => {
    state.textContent = notes.saved ? notes.count() : 'This browser is not keeping notes. Copy them before you close the page.';
    if (!out.hidden) out.value = notes.markdown();
  };
  const reveal = (): void => { out.hidden = false; out.value = notes.markdown(); out.focus(); out.select(); };
  copy.addEventListener('click', () => {
    const done = navigator.clipboard?.writeText(notes.markdown());
    if (!done) { reveal(); return; }
    done.then(() => { state.textContent = `Copied. ${notes.count()}`; }, reveal);
  });
  save.addEventListener('click', () => {
    try {
      const url = URL.createObjectURL(new Blob([notes.markdown()], { type: 'text/markdown' }));
      const a = el('a', '', '', { href: url, download: 'review-votes.md' });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch { reveal(); }
  });
  notes.onChange(paint);
  paint();
  box.append(copy, save, state, out, el('p', 'note', 'There is no server: your votes and notes stay in this browser on this device until you copy or save them and send them.'));
  return box;
}

/**
 * STORES3: trying on, buying and keeping. What is owned and worn lives in the inventory's flags, so it saves, loads and resets with
 * the game without a new save field. What is only being tried on lives here and is never saved.
 */
import { BARE, playerStyle, showStyle, type StyleSlot, type Worn } from '@/core/PlayerStyle';
import { styleItem, type StyleItem } from './catalogue';

export interface StylePurse { spend(amount: number): boolean; setFlag(flag: string, on?: boolean): void; hasFlag(flag: string): boolean; readonly flags: string[] }

const CLOTHES: StyleSlot[] = ['top', 'bottom', 'shoes', 'hat'];
const SLOTS: StyleSlot[] = ['outfit', ...CLOTHES, 'hair', 'beard'];
const OWN = 'style.own.', WEAR = 'style.wear.';
/** hair and beard are a service: paid every time, never "owned" */
const SERVICE: ReadonlySet<StyleSlot> = new Set(['hair', 'beard']);

export class StyleDesk {
  private trial: Worn = {};
  constructor(private readonly purse: StylePurse) {}

  /** what has been bought and is on */
  saved(): Worn {
    const out: Worn = {};
    for (const f of this.purse.flags) {
      if (!f.startsWith(WEAR)) continue;
      const item = styleItem(f.slice(WEAR.length));
      if (item) out[item.slot] = item.id;
    }
    return out;
  }
  /** what the figure shows: the saved clothes with whatever is on trial over them */
  shown(): Worn {
    const out = this.saved();
    if (this.trial.outfit) for (const s of CLOTHES) delete out[s];
    return Object.assign(out, this.trial);
  }
  owns(id: string): boolean { return this.purse.hasFlag(OWN + id); }
  publish(): void { showStyle(this.shown()); }

  /** the next piece on a rail after the one on trial; past the last one the trial comes off (null) */
  cycle(rail: readonly StyleItem[]): StyleItem | null {
    if (!rail.length) return null;
    const slot = rail[0].slot, at = rail.findIndex((i) => i.id === this.trial[slot]);
    const next = rail[at + 1] ?? null;
    if (next) {
      // a whole outfit replaces the pieces on trial; a piece goes over the outfit
      if (slot === 'outfit') for (const s of CLOTHES) delete this.trial[s];
      this.trial[slot] = next.id;
    } else delete this.trial[slot];
    if (SERVICE.has(slot)) { // the hat comes off in the chair and goes back on after
      if (next) this.trial.hat = BARE; else if (this.trial.hat === BARE) delete this.trial.hat;
    }
    this.publish();
    return next;
  }

  /** what paying now would cost, and for what */
  bill(): { items: StyleItem[]; total: number } {
    const saved = this.saved(), items: StyleItem[] = [];
    for (const s of SLOTS) {
      const item = this.trial[s] ? styleItem(this.trial[s]!) : undefined;
      if (!item || saved[s] === item.id) continue;
      items.push(item);
    }
    return { items, total: items.reduce((a, i) => a + (!SERVICE.has(i.slot) && this.owns(i.id) ? 0 : i.price), 0) };
  }
  buy(): { items: StyleItem[]; total: number } | 'poor' | 'nothing' {
    const b = this.bill();
    if (!b.items.length) return 'nothing';
    if (b.total > 0 && !this.purse.spend(b.total)) return 'poor';
    if (b.items.some((i) => i.slot === 'outfit')) for (const s of CLOTHES) this.takeOff(s);
    for (const i of b.items) {
      this.takeOff(i.slot);
      if (!SERVICE.has(i.slot)) this.purse.setFlag(OWN + i.id, true);
      this.purse.setFlag(WEAR + i.id, true);
    }
    this.trial = {};
    this.publish();
    return b;
  }
  private takeOff(slot: StyleSlot): void { for (const f of this.purse.flags) if (f.startsWith(WEAR) && styleItem(f.slice(WEAR.length))?.slot === slot) this.purse.setFlag(f, false); }
  /** back into the clothes he started the game in (what he bought stays his) */
  ownClothes(): void { this.trial = {}; for (const s of ['outfit', ...CLOTHES] as StyleSlot[]) this.takeOff(s); this.publish(); }
  /** out of the door without paying: it all goes back on the rail */
  dropTrial(): void { this.trial = {}; playerStyle.mirror = null; this.publish(); }
}

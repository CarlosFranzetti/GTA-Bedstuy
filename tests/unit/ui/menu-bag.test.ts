// @vitest-environment jsdom
/** CLUB2: a thing in the bag has a row on the STATS tab; while it is held up the menu takes no input, and closing the menu puts it back. */
import { describe, expect, it, vi } from 'vitest';
import { Menu } from '@/ui/Menu';
import { bagItems, bagView } from '@/ui/bagItems';
import { holdUpPrint } from '@/game/npc/friendsPhoto';

const key = (type: 'keydown' | 'keyup', code: string) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
const card = () => document.querySelector<HTMLElement>('.golden-card');

describe('the print in the bag', () => {
  it('is a row only while held, opens a card, and any key, Esc or a tap puts it back', () => {
    const parent = document.createElement('div'); document.body.appendChild(parent);
    let has = false;
    bagItems.set('golden-print', { label: 'Golden Hour print', desc: '', has: () => has, open: () => holdUpPrint('test.print') });
    const menu = new Menu(parent, {}, { storage: null });
    const row = () => menu.root.querySelector<HTMLElement>('[data-id="bag:golden-print"]');
    menu.open(); menu.showTab('stats');
    expect(row()).toBeNull();
    menu.close(); has = true; menu.open(); menu.showTab('stats');
    row()!.click();
    expect(card()!.textContent).toContain('kept no copy');
    menu.navigate('confirm'); menu.back(); menu.toggle(); menu.tab(1);      // the pad, while the card is up
    expect(menu.isOpen).toBe(true); expect(row()).not.toBeNull();
    key('keyup', 'Enter'); expect(card()).not.toBeNull();      // the release of the press that opened it does nothing
    key('keydown', 'KeyQ'); key('keyup', 'KeyQ'); expect(card()).toBeNull();
    row()!.click(); key('keyup', 'Escape'); expect(card()).toBeNull();
    localStorage.setItem('test.print', 'data:image/jpeg;base64,AAAA');
    row()!.click(); expect(card()!.querySelector('img')).not.toBeNull();
    card()!.click(); expect(card()).toBeNull();
    row()!.click(); menu.close(); expect(card()).toBeNull(); expect(bagView.close).toBeNull();
    bagItems.clear(); parent.remove(); vi.restoreAllMocks();
  });
});

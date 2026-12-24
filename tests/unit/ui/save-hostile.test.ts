// @vitest-environment jsdom
// REVIEW, 24 Dec: a save may be a file somebody else made. It must never put markup on the page, crash a sleeve or lose honest records.
import { describe, it, expect } from 'vitest';
import { migrateSave, SaveManager, SaveStore } from '@/ui/GameSave';
import { sleeveElement } from '@/ui/sleeve';
import { PROCEDURAL_RECORDS } from '@/game/records';
import { ARCHIVE_RECORDS } from '@/game/archiveRecords';

const save = (records: unknown[]) => ({ v: 2, savedAt: 1, pose: { x: 0, z: 0, heading: 0 }, hour: 9, inventory: { records, items: {}, flags: [] } });
const good = { id: 'p-x', title: 'T', artist: 'A', genre: 'house', price: 5, bpm: 120, colors: ['#111', '#eee'], kind: 'procedural' };
const kept = (records: unknown[]) => migrateSave(JSON.parse(JSON.stringify(save(records))))?.inventory?.records ?? [];

describe('a hostile or damaged save', () => {
  it('keeps every record the game itself sells, unchanged', () => {
    const all = JSON.parse(JSON.stringify([...PROCEDURAL_RECORDS, ...ARCHIVE_RECORDS]));
    expect(all.length).toBeGreaterThan(20);
    expect(kept(all)).toEqual(all);
  });
  it('drops markup in the year, and a sleeve escapes it even when handed one', () => {
    const evil = '<img src=x onerror=alert(1)>';
    const [r] = kept([{ ...good, year: evil }]);
    expect(r.year).toBeUndefined();
    const el = sleeveElement(document, { ...good, sleeve: 'sticker', year: evil } as never);
    expect(el.querySelector('img')).toBeNull();
  });
  it('a record without its text is left out; one with bad numbers gets plain ones and still draws', () => {
    expect(kept([{ id: 'only-id' }, null, 7])).toEqual([]);
    const [r] = kept([{ ...good, bpm: 'fast', price: -4, colors: ['#111'], label: {} }]);
    expect(r.bpm).toBe(120); expect(r.price).toBe(0); expect(r.colors.length).toBe(2);
    expect(() => sleeveElement(document, r)).not.toThrow();
  });
  it('refuses an import of more than two million characters', () => {
    const m = Object.create(SaveManager.prototype) as SaveManager;
    void SaveStore;
    expect(m.parseImport(JSON.stringify(save([good])))).not.toBeNull();
    expect(m.parseImport(JSON.stringify(save([good])) + ' '.repeat(2_000_001))).toBeNull();
  });
});

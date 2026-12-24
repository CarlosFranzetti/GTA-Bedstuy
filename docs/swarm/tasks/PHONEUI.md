# PHONEUI (24 Dec 2026): a simpler phone

Seat: Theo Marsh. Ask: WAVE-DEC24 item 12 (21 Nov: "meh"). Status: done. No `src/main.ts` change needed.

## What it is now (`src/ui/PhoneHud.ts`, `src/ui/phone.css`)
- Always opens on the app grid: Messages, Next job, Map, Radio, Save, Settings. Two across (three on a screen 480 px high or less).
- Messages: one row per person with their latest text (this replaces Contacts); one press opens the conversation.
- Gone: tabs, status bar, notch, home bar, Q / E in the phone. One accent (`--accent`).
- Save: four slots; Export, Import and paste are behind "Export and import".
- Back: Backspace, Esc (PanelManager only; the phone has no Esc handler), right click, pad B, the arrow button.
  Down on the last row also goes back and then closes (a held key stops at the end instead).
- The Messages tile counts the texts that were unread when the phone opened.
- `map.css`: its one `.ph-panel` rule removed (it would have fought the new placement).

## Proof
- Sheet `docs/swarm/teams/sheets/phoneui-1.jpg`. Tools `scripts/dev/phoneui-sheet.html|.ts`, `phoneui-shoot.mjs` (SWARM_SMALL=1).
- tests/unit/ui + tests/unit/game/phone_hud: 496 passed.
- Running game, desktop, real keys: open, move, open an app, Backspace, Esc, down to close; no page errors.
- Test edits (old tab layout): `game/phone_hud.test.ts` (two tests use the apps), `ui/phone-keys.test.ts` (tab and Esc tests
  rewritten; Esc now goes through a PanelManager; new: grid, down-to-close, six apps and hooks, save rows),
  `ui/game-save.test.ts` (Save app instead of Save tab; a phone without saves has no Save app).

## Not verified
A real phone or iPhone safe areas, a real pad, mouse hover in the running game.

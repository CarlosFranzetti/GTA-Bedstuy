# REVIEW-DEC24: code and security check, 24 Dec 2026

Seat REVIEW, Ines Calder. Range: `c4e2461f` (live) to the working tree of about 20:30 UTC, plus the security of what is live.
No file in `src/` was edited. No browser was run, nothing was heard, no real device was used.

How sure: REPRODUCED = seen in a throwaway test. TRACED = read through the code from end to end. SUSPECTED = not proven.

## Fix these first

### 1. A save file from somebody else can run script in the game page. Medium. REPRODUCED (jsdom)

- Where: `src/ui/sleeve.ts:156` (`year` is the one text not passed through `esc`), written with `innerHTML` in `sleeveElement`. Let in by `src/ui/GameSave.ts:136`.
- How it goes wrong: a player imports a save he was sent. One record has `year: "<img src=x onerror=...>"`. The import keeps any record that has a text `id`. When the crate or record shop draws that sleeve, the markup becomes a real element. Only the default "sticker" sleeve is open; the six others escape the year.
- What it can reach: the site's own local storage (saves, settings) and the page itself. There are no accounts. In the desktop apps the content policy should block the inline handler (traced).
- Same door, second fault, REPRODUCED: a record with only an `id` makes the sleeve throw a TypeError, so the shop screen cannot be drawn with that save.

```ts
// src/ui/sleeve.ts:156
${year ? ' · ' + esc(String(year)) : ''}
// src/ui/GameSave.ts:136
const str = (v: unknown): v is string => typeof v === 'string' && v.length <= 200;
const okRecord = (r: unknown): boolean => isObj(r) && str(r.id) && str(r.title) && str(r.artist) && str(r.genre)
  && Array.isArray(r.colors) && r.colors.length >= 2 && r.colors.every(str)
  && Number.isFinite(r.price) && Number.isFinite(r.bpm) && (r.year === undefined || Number.isFinite(r.year))
  && (r.label === undefined || str(r.label)) && (r.cat === undefined || str(r.cat));
const records = Array.isArray(o.records) ? (o.records.filter(okRecord).slice(0, 500) as unknown as RecordDef[]) : [];
```

Before applying the second part, check that every record in the catalogue passes `okRecord` (one line in a test), or old saves would lose records.

### 2. Knocked out during a cutscene: billed, then put back beside the attacker. Medium. REPRODUCED

- Where: `src/game/cutscene/Cutscenes.ts` `finish()` puts the player where the scene began; `src/main.ts:487` `knockedOut()` and `:475` `bustHost.teleport` move him without telling the scene.
- How it goes wrong: a person is already fighting the player when he takes a job. The scene plays, the player cannot act, but `combat.update` still runs and the person keeps hitting. In the test, with health 100 he left the scene with 74 and never had a chance to defend himself. With health 20 he was knocked out, charged the hospital bill, sent to the hospital, and when the scene ended he was back at the job's door.
- An arrest already under way when a scene starts takes the same path (TRACED, not tested).

```ts
// src/main.ts, first statement of function knockedOut() and of bustHost.teleport
cutscene.abort();
// src/main.ts:515, no scene while the police are after him or he is on the ground (it is not marked seen, so it plays next time)
events.on('mission:started', (e) => { if (wanted.stars > 0 || vitals.out || vitals.stunned || !cutscene.mission(e.id)) cam.setLetterbox(true, 2.5); });
```

`cutscene.abort()` was tried in the same test: the player stays at the hospital. The second line was not tested. To stop the free hits as well, have `Combat.playerHit` return early while a scene is on (one flag from main).

### 3. The live entry script carries Vercel's build variables. Low to medium (privacy). REPRODUCED

- Where: `src/entities/anim/library.ts:42`, the only place that reads `import.meta.env` as a whole object. It puts the deployment and project ids, the commit id and message and the repository owner's name in the bundle. No secret was found in it.
- Tested with a small Vite build: the whole-object read embeds a `VITE_VERCEL_*` value, the property read does not.

```ts
export function streetUrl(): string {
  try {
    if (import.meta.env?.VITE_HOSTED !== '1') return '';
    return `${import.meta.env?.BASE_URL ?? './'}anim/street.bin`;
  } catch { return ''; }
}
```

After it: hosted build, `grep -rl VITE_VERCEL dist/assets` must print nothing on Vercel's own build, and a boot check that the street clips still load.

## Smaller findings

4. **Dependencies.** `npm audit`, read only. None of the flagged packages ships in the game.
   - Site: `vite` 8.3.5, critical, remote code execution through a dev server opened to the network (GHSA-p4f5-76q4-ffq7), fixed in 8.3.7. It matters only when somebody runs `vite --host`. `parse5` 8.0.1 (through jsdom, tests only), high, fixed in 8.1.1.
   - `native/`: 9 build-time warnings through electron-builder, the worst being `cross-spawn` (critical, Windows) and `tar` (high). Electron itself is not flagged.
   - Fix: `npm audit fix` in both folders, then the release check, because the build tool changes.
5. **A mod can pass the triangle limit many times over.** Low (the player's own file). REPRODUCED. `src/mods/rw/dff.ts:90` puts no limit on the number of parts (atomics), and `src/mods/convert.ts:166` copies the shape for each. A 209 kB file made 8,000 meshes with 48,000 triangles; larger files multiply further. A stored mod is loaded again at every start (`?mods=off` gets out).
   ```ts
   // dff.ts:90
   else if (h.type === RW.ATOMIC) { if (out.atomics.length >= limits.maxFrames) throw new ModError('The model has too many parts for this device.', 'oversize'); out.atomics.push(parseAtomic(r, h)); }
   ```
   Also refuse in `convert.ts` once the running `triangles` total passes the limit.
6. **glTF check counts only positions and indices.** Low. REPRODUCED that the check accepts it: `src/mods/glb.ts:44` accepts a normals accessor with a count of 2,000,000,000. Loading would then ask for gigabytes (traced, not run). Fix: refuse any accessor whose `count` is not a whole number or is over three times the triangle limit.
7. **A 12 to 19 byte .glb gives a raw RangeError**, not the friendly message. Trivial. REPRODUCED. `src/mods/glb.ts:30`: check `data.length >= 20` first.
8. **Web headers.** Low. TRACED. `vercel.json` has no content policy, so any site can frame the game. Smallest step, once it is clear nothing of ours embeds the site: `Content-Security-Policy: frame-ancestors 'self'; object-src 'none'; base-uri 'none'` and `Permissions-Policy: camera=(), microphone=(), geolocation=()`. A full policy can follow `buildCsp` in `native/src/policy.ts` and would have blunted finding 1.
9. **Save import has no size limit.** Low. TRACED. `SaveManager.parseImport`: refuse text over 2 MB before `JSON.parse`.
10. **Desktop apps.** Low. TRACED. `GTA_SMOKE=1` in the environment switches a shipped app's sandbox off (`native/src/main.ts:13`), and no Electron fuses are set. Both need somebody already on the computer. Fix: turn off the RunAsNode, NODE_OPTIONS and inspect fuses in `native/electron-builder.config.cjs`; first check that the smoke tests do not need them.
11. **A scene whose place lookup throws.** Low. The fault path is REPRODUCED with a stub; no real scene is known to do it. The step throws until the scene's time runs out, then recovers by itself. Fix: wrap `this.cut(0)` in `play()` in a try that calls `abort()` and returns false.

## Looked at and found sound

- Cutscenes: page hidden, page closed, skip on every shot, new game, a person or car removed during the scene, player in a car, menus opened and closed. The letterbox, the input gate and the collision body come back on each path (traced; the seat's own tests cover most).
- `Governor.ts` is unchanged in this round. `AoProxy.addPerson` drops its copies after 300 unused frames; no leak found. It is not wired into `src/main.ts` yet, nor is `pedPrewarm.ts`.
- `pedHands.ts`, `pedSeat.ts`, `pedPrewarm.ts`: the caches are bounded in practice by the number of looks and poses. No shared shape is disposed while in use.
- `Camera.ts`, `CameraViews.ts`, `src/game/combat`, `PhoneHud.ts` (player and message text goes in as text), Input and Gamepad: no serious fault found.
- SoundCloud: pasted links and the remote feed are held to https and soundcloud.com, and the address is encoded before it goes into the player frame. The game has no `message` listener of its own.
- Prototype pollution through a save: tried, no effect.
- 80,000 randomly damaged .dff and .txd files (from two small generated ones): only the friendly error type came out; the slowest took 4 ms.
- Desktop apps: context isolation on, node integration off, sandbox on, new windows and navigation refused, path traversal guarded, strict content policy.

## Reuse and simplification, by value

1. One `movePlayer(spot)` in `src/main.ts` for the hospital, the station house and the review teleport. It is written three times, and finding 2 is what the copies cost.
2. One record validator used by `GameSave` and `Inventory`.
3. One `gameBlocked()` for the long condition repeated at `src/main.ts:463` and `:879`.
4. One `advanceClock(hours)`: the same line sits in `bustHost` and `knockedOut`.
5. One `src/core/env.ts` with `HOSTED` and `BASE`: 24 files name `VITE_HOSTED` themselves. It would also prevent finding 3 from coming back.
6. One safe storage helper (get, set, never throws): 30 files mention `localStorage`.
7. A release check step that greps the build for `VITE_VERCEL`.
8. One content policy builder for the web and the desktop apps.

## Not checked

A real browser, the real SoundCloud player, the packaged apps, a real phone. Texture pictures (PNG, JPEG) in mods were not fuzzed. The arrest path of finding 2 was not run.
The throwaway tests were in the session's scratch folder and are not kept.

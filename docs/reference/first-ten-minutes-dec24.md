# The first ten minutes, 24 Dec 2026 (RESEARCH4, Nora Quill)

"Read" = page or paper opened. "Snippet" = search summary only: check before quoting. Nothing here was played.

## 1. Findings

| # | Finding | Source | Kind, how sure |
|---|---------|--------|----------------|
| 1 | Across three games and over 45,000 players, tutorials raised play time by up to 29% and progress by up to 75% in the most complex, least conventional game, and did not significantly help the two simpler ones. | [Andersen et al., CHI 2012](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf) | Study, read. High; small web games, not open worlds. |
| 2 | In that complex game, help given when needed (not in an up-front manual) raised play time 16% and progress 40%; no effect in the other two. On-demand help ranged from helpful to harmful. | same | Study, read. High, same limit. |
| 3 | "First hour" paper (200+ reviews, industry interviews): intrigue and information matter as much as fun in deciding whether to go on. | [Cheung, Zimmermann, Nagappan, CHI PLAY 2014](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/First20Hour20-20CHIPlay20201420-20preprint2.pdf) | Qualitative study, read in part. Medium. |
| 4 | Ten tutorial tips: blend it in; do rather than read; spread mechanics out; at most eight words on screen; do not stop the player; message only those who need it. | [George Fan, GDC 2012, as reported](https://gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan) | Talk (designer's opinion), read. Medium. |
| 5 | "Teach through play"; a written tutorial is a reference, not a gate. | [Apple HIG, Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games.md) | Platform guidance, read. |
| 6 | Offer a way to skip introductions and tutorials, and do not show a skipped one again. | [Apple, Onboarding for Games](https://developer.apple.com/app-store/onboarding-for-games/) | Guidance, snippet. Medium. |
| 7 | New users "land in gameplay immediately", at most 1 click. Onboarding is in play, skippable, mostly visual. | [CrazyGames gameplay](https://docs.crazygames.com/requirements/gameplay/), [quality](https://docs.crazygames.com/requirements/quality/) | Portal rule, read. |
| 8 | Skip splash and title screens for first-timers; introduce actions gradually; show loading progress; portrait-capable games see more players reach gameplay. | [Poki, Easy access](https://developers.poki.com/guide/easy-access) | Portal advice, read. No data shown. |
| 9 | iPhone Safari cannot lock orientation, having no element fullscreen. | [WebKit 257695](https://bugs.webkit.org/show_bug.cgi?id=257695), [caniuse](https://caniuse.com/mdn-api_screenorientation_lock) | Browser tracker, snippet. Medium-high. |
| 10 | Web audio on iOS waits for a user gesture. | [WebKit bugs](https://bugs.webkit.org/show_bug.cgi?id=180522) | Snippet, old but long-standing. |
| 11 | Phone grips watched in the street: 49% one-handed, 36% cradled, 15% two-handed. | [Hoober, UXmatters 2013](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php) | Observation study, snippet. Old, not about games. |
| 12 | GTA III's first mission is the controls lesson (get in, drive to a safehouse, go to a club), with no wanted level for the first two minutes. | [gta.wiki](https://gta.wiki/w/Give_Me_Liberty) | Fan wiki, snippet. Medium. |

**Not found:** any study of skippable intros, open-world tutorial length, time to first reward, or when to stage a first chase. Those suggestions below are our judgement.

## 2. Our first ten minutes, from the code

1. Loading screen ("Tap for sound"), then the title; Space or a tap starts.
2. New game: opening scene of 28.8 s, skippable. Control at the home door.
3. Tutorial: 18 cards in list order, some waiting until they apply (look, walk, run, jump, vault, car, drive, brake, camera, radio, out, pickup, action, police, phone, map, pause, home). Skippable; police grace while it runs. The job markers are only explained on the last card.
4. Bodega Run (first on the list; Troop Deli is across Throop from home): press F, wait a 3 s timer, three deliveries in 120 s, $150.
5. Laundromat Getaway: two stars and an escape, $400. It is our first scripted chase. Each of these two jobs has a scene of about 11 s first.
6. Phone: two-thumb layout, portrait allowed with a once-per-session "turn sideways" hint.

**Already matches the advice:** skippable opening and tutorial, tap for sound, teaching by doing, in-world cards that do not pause, police grace.

**Not measured:** load time or download size of the hosted build, time to finish the tutorial, where players give up.

## 3. Suggestions, ranked (S under a seat-hour of edits, M one seat)

1. **Cut the walk-through to what the first job needs** (walk, look, car, drive, "the job is across the street"). Show the other cards as hints when their moment comes. Findings 1, 2, 4, 8. Files: `src/ui/tutorial/steps.ts`, `hints.ts`, their tests. M. *Owner: shorter tutorial, yes or no.*
2. **Put the first job in minute one.** Move the "job" card to right after walking, and drop or shorten Bodega Run's opening 3 s wait. Files: `steps.ts`, `src/game/missions/content/bodegaRun.ts`. S. *Owner: keep the waiting joke?*
3. **Count the drop-off before changing more:** load time, start pressed, opening skipped, first job taken and passed. No identifiers. Files: `src/core/Analytics.ts`, lines for `src/main.ts`. S. Custom events may need a paid Vercel plan (not checked). *Owner: may we count this?*
4. **Offer the chase straight after the first pay:** Tay texts as Bodega Run ends. Judgement only. Files: `src/game/Phone.ts` or `src/game/story`, `laundromatGetaway.ts`. S. *Owner: should the police arrive in the first ten minutes?*
5. **Fewer words per card**, especially on phones: drop the second "why" line on touch and split the police card. Finding 4. Files: `steps.ts`, `card.ts`. S. *Owner: the dry "why" lines are voice; keep them on desktop?*
6. **One-thumb start on touch:** make "look" opportunistic instead of card one, so walking comes first and the follow camera does the rest. Findings 11, 8. File: `steps.ts`. S. No owner choice; needs a real phone.
7. **A shorter opening on phones** (two or three shots, about 10 s), full one on desktop. It is already skippable, so the gain is for people who do not know that. File: `src/game/cutscene/scenes.ts`. S. *Owner: trim it?* Keep portrait playable as it is (finding 9 rules out forcing landscape).
8. **One story in the first minute:** posters tell Pedro's, the opening and jobs tell Air Rights (`docs/swarm/tasks/CUTSCENE.md`). Finding 3 suggests a clear hook matters. Files: `scenes.ts`, `src/ui/posterList.ts`. M, waits on the story rewrite. *Owner: which story greets a new player?*

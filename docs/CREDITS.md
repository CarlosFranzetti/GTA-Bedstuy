# Credits

Status: current (checked 21 Nov 2026). Completeness was checked on 21 Nov against every third-party source in the repository (`src/assets`, `public`, `tests/fixtures`, `package.json`, the data-import scripts under `scripts/`) and every dataset the real map uses; the entries added that day are marked "added 21 Nov".

## Studio

**Created and directed by Los Fiesta Los** (Carlos Franzetti), the owner and the only human on the project.
Studio lead: **Fable Hart**.

Fable Hart and the studio team are AI agents working under Carlos Franzetti's direction.

Directors: **Imani Adeyemi** (Streetscape: world), **Tomas Inkwell** (Inkwell: art), **Nia** (Airwaves: sound), **Greta Voss** (Foundry: engine).
The same list is rolled in the game (Credits on the title screen and in Settings > Game); the data is `src/ui/creditsData.ts`.

| Team | People |
|---|---|
| Streetscape (map, streets, buildings, environment) | Rafael Stoop, Chidi Okafor, Gus Calloway, Noor, Bea, Ivy, Marta Velez, Odette, Iris, Rowan |
| Inkwell (characters, cars, interface, controls) | Leila Seamstress, Priya Ink, Kenji Okafor-Lyle, Dmitri Volkov, Sam, Zadie Okafor, Ines, Rocco, Nadia Okafor, Tobias Lind, Nell, Ward, Lou Marchbank |
| Airwaves (radio, voices, effects, music) | Jules Okonkwo-Reyes, Andre, Mei Vance, Cal, Otis "Crate" Digger, Ada, Dario Venn, Dot Mazursky, Ida Kowalczyk, Imani Okafor, Ines Baptiste, Priya Raman |
| Foundry (stability, performance, platforms, QA) | Omar Quill, Lena "Hashmark", Hana, Viktor, Ash, Theo Greenwave, June Crosswalk, Wren, Jonah, Nadia Ferreira, Quinn, Remy, June Okafor, Nadia Ferrell |

A fan tribute, not affiliated with Rockstar Games or Take-Two. Third-party sources are listed below.

## Fonts (UI14)

Hosted and native builds load subset woff2 files from `public/fonts/` (Latin only). All three families are
**SIL Open Font License 1.1**; licence texts are in the same folder. The single-file artifact does not embed them.

| Family | Use | Source | Licence text |
|---|---|---|---|
| Anton (Anton Project Authors) | display: banners, logo-level text | https://fonts.google.com/specimen/Anton | `public/fonts/OFL-Anton.txt` |
| Barlow Condensed (Jeremy Tribby / Barlow Project Authors) | HUD labels and numbers | https://fonts.google.com/specimen/Barlow+Condensed | `public/fonts/OFL-Barlow.txt` |
| Barlow (Jeremy Tribby / Barlow Project Authors) | body text, prompts | https://fonts.google.com/specimen/Barlow | `public/fonts/OFL-Barlow.txt` |

## Shop sign fonts (SIGNS3)

Seven fonts for the painted shop signs, in `public/fonts/signs/`, all **SIL Open Font License 1.1**, taken from the npm
`@fontsource` packages (version 6.0.0) with their licence texts. Each file is cut down to capitals, figures and punctuation (the
serif keeps lower case) and renamed "GTAB Sign ..." because a cut-down font is a changed version and must not use a reserved
name. Hosted and native builds only; the single-file build falls back to fonts it has. The neon tube alphabet, the stencil cuts
and the dot matrix are our own code.

| Font (authors) | File (bytes) | Package | Licence text |
|---|---|---|---|
| Caveat Brush (2015 Google Inc.) | `sign-block.woff2` (12,036) | @fontsource/caveat-brush | `OFL-sign-block.txt` |
| Kaushan Script (Pablo Impallari, Igino Marini) | `sign-brush.woff2` (8,312) | @fontsource/kaushan-script | `OFL-sign-brush.txt` |
| Alfa Slab One (The Alfa Slab One Project Authors) | `sign-slab.woff2` (3,544) | @fontsource/alfa-slab-one | `OFL-sign-slab.txt` |
| Lilita One (Juan Montoreano) | `sign-round.woff2` (4,152) | @fontsource/lilita-one | `OFL-sign-round.txt` |
| Archivo Black (The Archivo Black Project Authors) | `sign-grot.woff2` (3,404) | @fontsource/archivo-black | `OFL-sign-grot.txt` |
| PT Serif Bold (ParaType Ltd.) | `sign-serif.woff2` (7,588) | @fontsource/pt-serif | `OFL-sign-serif.txt` |
| Cinzel Bold (The Cinzel Project Authors) | `sign-roman.woff2` (6,016) | @fontsource/cinzel | `OFL-sign-roman.txt` |

## Textures

The photo-based PBR texture sets in `src/assets/textures/` are derived from
[ambientCG](https://ambientcg.com) assets, released under
**CC0 1.0 Universal (public domain)**: no attribution is required, but credit is given anyway.

| ambientCG asset | derived files in this repo |
|---|---|
| Bricks097 | brick_red, brick_brown, brick_white, brick_grey |
| Concrete042A | concrete, sidewalk, brownstone, limestone |
| Asphalt026C | asphalt, asphalt_worn, roof |
| Ground111 | dirt |
| Bricks105 | brick_tan |
| Wood027 (via the CC0 `aframe-enviropacks` npm package) | cedar (water tanks) |

The 1K JPG sets were obtained from public mirrors (the `ubyjvovk/asciicity` and
`amazingsammed/mini_textures` repositories, which vendored them with the same CC0 notice) because this build
environment cannot reach ambientcg.com directly. Derived variants (painted
brick, brownstone and limestone courses, worn asphalt, sidewalk slabs, tar roof)
were generated with the script in `scripts/derive-textures.py`. Normal and roughness maps
shared between variants are stored once (`brick_normal`, `brick_rough`, `brick_painted_rough`).

### CC0 PBR sets (src/assets/textures/cc0/)

Fetched by `scripts/fetch-cc0-textures.mjs` (re-runnable). Each set folder has a `LICENSE.txt` with the source URL,
author and licence. All are **CC0 1.0 Universal**. 1K JPEG albedo / OpenGL normal / roughness, plus 512 px re-encodes
(`*_512.jpg`). In use: the material library (`src/textures/cc0.ts`, `packs.ts`), the clothing tiles of the people textures (`src/entities/models/pedBodyHi.ts`) and the detail atlas (`src/textures/detailAtlas.ts`, built by `scripts/fetch-detail-atlas.mjs`).

| set | source asset | author | source URL |
|---|---|---|---|
| brick_red_common | Poly Haven `red_brick_03` | Rob Tuytel | https://polyhaven.com/a/red_brick_03 |
| brick_brownstone | Poly Haven `concrete_brick_wall_001` | see LICENSE.txt | https://polyhaven.com/a/concrete_brick_wall_001 (no longer loaded since WALLS2) |
| stone_brownstone (WALLS2) | Poly Haven `old_sandstone_02` | Dimitrios Savva | https://polyhaven.com/a/old_sandstone_02 |
| brick_whitewashed (WALLS2) | Poly Haven `whitewashed_brick` | Charlotte Baglioni | https://polyhaven.com/a/whitewashed_brick |
| brick_painted | Poly Haven `painted_brick` | see LICENSE.txt | https://polyhaven.com/a/painted_brick (no longer loaded since WALLS2) |
| asphalt | Poly Haven `asphalt_03` | see LICENSE.txt | https://polyhaven.com/a/asphalt_03 |
| concrete_sidewalk | Poly Haven `concrete_pavers_03` | see LICENSE.txt | https://polyhaven.com/a/concrete_pavers_03 |
| concrete_pavement | Poly Haven `concrete_pavement` | see LICENSE.txt | https://polyhaven.com/a/concrete_pavement |
| bluestone_slate | Poly Haven `castle_wall_slates` | see LICENSE.txt | https://polyhaven.com/a/castle_wall_slates |
| corrugated_metal | Poly Haven `corrugated_iron_02` | see LICENSE.txt | https://polyhaven.com/a/corrugated_iron_02 |
| painted_metal | Poly Haven `rusty_painted_metal` | see LICENSE.txt | https://polyhaven.com/a/rusty_painted_metal |
| tar_roof | Poly Haven `bitumen` | see LICENSE.txt | https://polyhaven.com/a/bitumen |
| weathered_wood | Poly Haven `brown_planks_05` | see LICENSE.txt | https://polyhaven.com/a/brown_planks_05 |
| grime_wall | Poly Haven `concrete_wall_006` | see LICENSE.txt | https://polyhaven.com/a/concrete_wall_006 |
| denim | Poly Haven `denim_fabric` | see LICENSE.txt | https://polyhaven.com/a/denim_fabric |
| cotton_knit | Poly Haven `cotton_jersey` | see LICENSE.txt | https://polyhaven.com/a/cotton_jersey |
| leather | Poly Haven `brown_leather` | see LICENSE.txt | https://polyhaven.com/a/brown_leather |
| nylon_puffer | Poly Haven `bi_stretch` (stretch fabric; closest found) | see LICENSE.txt | https://polyhaven.com/a/bi_stretch |
| car_paint_flake | ambientCG `Metal027` (powder-coat metal; closest found) | ambientCG.com | https://ambientcg.com/view?id=Metal027 |
| tyre_rubber | ambientCG `Rubber001` | ambientCG.com | https://ambientcg.com/view?id=Rubber001 |
| brushed_chrome | ambientCG `Metal009` (brushed steel; proxy) | ambientCG.com | https://ambientcg.com/view?id=Metal009 |
| detail_stucco | ambientCG `Plaster007` | CC0 (see LICENSE.txt) | https://ambientcg.com/view?id=Plaster007 |
| detail_tile | ambientCG `Tiles107` | CC0 (see LICENSE.txt) | https://ambientcg.com/view?id=Tiles107 |
| detail_cobble | ambientCG `PavingStones046` | CC0 (see LICENSE.txt) | https://ambientcg.com/view?id=PavingStones046 |
| detail_caststone | ambientCG `Concrete034` | CC0 (see LICENSE.txt) | https://ambientcg.com/view?id=Concrete034 |

Everything else in the game (geometry, signage, awnings, audio) is procedural and
original to this project.

## Models

glTF car and character files in `src/assets/models/` (MDL found them, MDLI integrated them, Stage 3). Licence status is stated
per pack; "secondary" means the licence text was taken from a repackager's NOTICE rather than the author's own page, which this
build environment cannot reach. The files are copies of the pack files: no geometry or texture was edited (the character files had
their animation clips renamed to `Idle` / `Walk` / `Run`). The game only changes how they are drawn (fitted to the vehicle
dimensions, recoloured, lights and plates added at load time).

- **Kenney Car Kit** (`vehicle-sedan.glb` = sedan, `vehicle-suv.glb` = SUV, `vehicle-cop.glb` = police car, `vehicle-boxtruck.glb` =
  the delivery van, standing in for the box truck). Author: Kenney (https://kenney.nl/assets/car-kit). Licence: **CC0 1.0 Universal**
  (secondary; the repackager NOTICE says each archive's License.txt reads CC0). Obtained via `@netforge/asset-library-files@0.2.0`
  (npm; MIT wrapper, art CC0 per its NOTICE).
- **Quaternius characters** (`character.glb` = the player and one of the six pedestrian models; the hooded adventurer `character-hoodie.glb` was removed, nothing used it).
  Author: Quaternius (https://quaternius.com). Licence: **CC0 1.0 Universal**. The Quaternius Ultimate Animated Character Pack
  LICENSE.txt (CC0 1.0) is verified; the exact pack of the two characters is secondary (repackager NOTICE). Obtained via
  `@netforge/asset-library-files@0.2.0`.
- Not included: `truck-box` from `munim-maps-vehicles@0.5.0` (Apache-2.0), held until its wheels are split into nodes.

### Open car: Fairheaven LT '80 (OPENCAR, 25 Dec 2026; hosted and native builds, only with `?opencars=1`, medium and high)

| Title | Author | Source | Licence | Changes |
|---|---|---|---|---|
| "80s Generic midsize sedan - Low poly model" (the author's Fairheaven LT '80) | Daniel Zhabotinsky, https://sketchfab.com/DanielZhabotinsky | https://sketchfab.com/3d-models/80s-generic-midsize-sedan-low-poly-model-e2678da920cc4be68dbc193727919ffb (file fetched from the Objaverse mirror, see `docs/swarm/tasks/HUNTCARS.md`) | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ (on the model page and in the file's `asset.extras`) | Modified: geometry only (none of its textures or texture coordinates are used or shipped); number plates, badges, engine bay, suspension and inner panels removed; cabin and trim reduced to 42 percent of their triangles, a second level reduced to about 4,150; fitted to our sedan's length, width and axles; our own paint, glass and lamp materials. File `public/opencar/fairheaven80.bin`, made by `scripts/opencar-bake.mjs`. |

Also the body of ITALO, Los Fiesta's car (ITALOCAR, 31 Dec; hosted and native builds, every quality tier, friends on): the same file, fitted to 4.45 x 1.78 x 1.32 m, bumpers recoloured dark, its tail lamps not drawn and our lamps, black panel, plates and invented maker's word added in code (`src/entities/models/carItalo.ts`), our paint, glass and wheels.

### Open cars (CARS6, 31 Dec 2026; hosted and native builds, medium and high; `VITE_CARS6=0` leaves them out)

All by Daniel Zhabotinsky, https://sketchfab.com/DanielZhabotinsky , CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ (read from the
model pages' API on 31 Dec 2026; files from the Objaverse mirror). Modified: geometry only (none of their textures or texture coordinates);
number plates, badges, engine bay, suspension and inner panels removed; wheels replaced by ours; reduced to at most about 11,000 triangles
and a second level of 3,500 to 4,150; fitted to our cars' sizes; our paint, glass, lamps, taxi and police liveries. A plain lens was added at
the tail of the hatch and tuner models. Made by `scripts/cars6-bake.mjs`.

| Title | Source | File |
|---|---|---|
| "Fairheaven LT '80 - Low poly model" | https://sketchfab.com/3d-models/e2678da920cc4be68dbc193727919ffb | `public/cars6/sedan.bin` |
| "Canyon '75 Taxi - Low poly model" | https://sketchfab.com/3d-models/9e8f92a215784f3d8aaaaeab1bef54c4 | `public/cars6/cab.bin` |
| "Fairheaven LT '80 Cop Cruiser - Low poly model" | https://sketchfab.com/3d-models/61766c1e6e1e4b2b803c174f33433a74 | `public/cars6/cop.bin` |
| "Urban '10 - Low poly model" | https://sketchfab.com/3d-models/2866efdfa943484391ef8313768e074d | `public/cars6/suv.bin` |
| "Conquer '89 Pickup - Low poly model" | https://sketchfab.com/3d-models/6c48c94be8974dc7a5932f697c0ba68f | `public/cars6/pickup.bin` |
| "Ace '11 - Low Poly model" | https://sketchfab.com/3d-models/055ff8a21b8d4d279debca089e2fafcd | `public/cars6/hatch.bin` |
| "Shvan '92 - Low poly model" | https://sketchfab.com/3d-models/09d718c9cf72401b8534d265a06a803f | `public/cars6/van.bin` |
| "Fairheaven SW '84 - Low poly model" | https://sketchfab.com/3d-models/aa0becb6e854422596cac6b21bf79787 | `public/cars6/wagon.bin` |
| "Riverside '88 - Low poly model" | https://sketchfab.com/3d-models/8509a7f82665442592627940b7a1cfab | `public/cars6/saloon.bin` |
| "Kiri '10 - Low poly model" | https://sketchfab.com/3d-models/7fd6e15785fa4aa9bfd6e31eb7c97ba6 | `public/cars6/electric.bin` |
| "Phoenix 455 '71 - Low poly model" | https://sketchfab.com/3d-models/955edc733c6d44fabc0ad7c246a15896 | `public/cars6/muscle.bin` |
| "Tiara GT '83 Tuned - Low poly model" | https://sketchfab.com/3d-models/59a0eaaa2af144b2956957e7032d0221 | `public/cars6/tuner.bin` |
| "Negotiator '80 - Low poly model" | https://sketchfab.com/3d-models/892b2684fb37442299bfad9222cf331c | `public/cars6/classic.bin` |
| "Doutrive '78 - Low poly model" | https://sketchfab.com/3d-models/30700a84311c4bea9ef722f0773ce92a | `public/cars6/minitruck.bin` |

### Quaternius Ultimate Animated Character Pack (five civilians, MDL2 research, MDLI2 integration)

- **Quaternius Ultimate Animated Character Pack**: `character-casual-male.glb`, `character-casual-female.glb`, `character-suit-male.glb`,
  `character-suit-female.glb`, `character-worker.glb` (pedestrians pick one of these or `character.glb`, deterministically per ped).
  Author: Quaternius (https://quaternius.com, https://www.patreon.com/quaternius). Licence: **CC0 1.0 Universal**, verified from
  the pack's own `LICENSE.txt` (https://raw.githubusercontent.com/wellmota/tutory-personagens/main/quaternius-uac/LICENSE.txt,
  sha256 83d8959f9fc56353ed571fbe2dc52e4bcd64508e2399501cd45ac2ce3df0bf8c). Obtained via the public GitHub repository
  `wellmota/tutory-personagens` (branch `main`, commit 318fec6), folder `quaternius-uac/`.
- **Modified**: these five files are compressed derivatives, made with `scripts/compress-models.mjs` (glTF-Transform): every animation
  clip except `Idle`, `Walk` and `Run` is dropped, vertex data is quantized and meshopt-compressed (EXT_meshopt_compression). Geometry
  shape and rig are unchanged; the near-black `Skin` colour of the pack is replaced by a natural skin tone per person. About 1.2 MB each became about 0.3 MB each. The raw sha256 values are in the MDL2 notes.

## Records at THE WAX MUSEUM: real recordings under parody sleeves (RECORDS 21 Nov 2026, reworked by RECORDS2 the same day; hosted build only)

Two crates of real recordings, clipped, re-encoded and served from `public/records/` (loaded only when a record is previewed or put on a deck; 28 clips, about 12 MB). The sleeve (artist, title, label, catalogue number) is an invention of this project; the real credit is in the liner note in the shop and on the decks and in the tables below. Sleeve art is painted in code (`src/ui/sleeve.ts`, Anton and Barlow Condensed only); no real cover, label or logo is copied. Built by `scripts/records/crate.py`; evidence for every track: `docs/swarm/tasks/RECORDS2.md`.

**Withdrawn on the owner's request on 21 Nov 2026:** 18 of the original 28 public-domain 78s (1909 to 1925: ragtime, blues, gospel, island strings, the Rhapsody in Blue and Fats Waller sides) and the synthesised jazz, dub and trap loops. Old saves holding them get the price paid back in cash.

### Dance crate (18 clips, 2005 to 2018): CC BY and CC BY-SA, 60 s stereo clips, 56 kbit/s MP3

Rules: only CC0, CC BY or CC BY-SA (any version), never NC or ND. "Tier A": a second statement (the release notes or the audio file's own tag) agrees with the item's licence field. "Tier B": the item's licence field, set by the label's own upload to the Internet Archive, is the only statement reachable from the build box (the label sites do not answer). Changes made to every clip: clipped to 60 seconds, faded in and out, re-encoded. Every CC BY-SA clip is itself shared under the same licence. Years are the ones the source shows; none is relabelled. No 1980s or 1990s track could be cleared (see the task file).

| Sleeve (invented) | Really (performer, title, label, year) | Source | Licence | Check |
|---|---|---|---|---|
| Stoop Surgeon: Bodega Python (Basement Mix) (Throop Basement Sound TBS 017) | Beat Doctor: Anaconda (original mix); Toucan Music (tou269, "Anaconda E.P."). 2010 | https://archive.org/details/tou269 | CC BY 3.0 | A |
| Scratch Card Syndicate: Lotto Fever (Dub Cut) (Throop Basement Sound TBS 018) | Beat Doctor: Itchy And Scratchy; Toucan Music (tou269, "Anaconda E.P."). 2010 | https://archive.org/details/tou269 | CC BY 3.0 | A |
| Antenna Mary: Rooftop Aerial (Antenna Mix) (Halsey Heights Recordings HHR 04) | Marc Burt & Beat Doctor: Aerial Photograph (Marc Burt mix); Toucan Music (tou220). 2006 | https://archive.org/details/tou220 | CC BY-SA 2.5 | B |
| Penny Pickle & the Stoop Kids: H.O.M.E. (Hip House Mix) (Corner Store Discs CSD 301) | Pasquale: H.O.U.S.E; TekTek Music (tek07, "H.O.U.S.E EP"). 2006 | https://archive.org/details/tek07 | CC BY-SA 2.5 | B |
| Pennyroyal Pete: Sunday Rent Come Back (Corner Store Discs CSD 302) | Pasquale: Sunshine Come Back; TekTek Music (tek07, "H.O.U.S.E EP"). 2006 | https://archive.org/details/tek07 | CC BY-SA 2.5 | B |
| Lenox Lola: Who's At The Door (Corner Store Discs CSD 303) | Pasquale: I Like To Know; TekTek Music (tek07, "H.O.U.S.E EP"). 2006 | https://archive.org/details/tek07 | CC BY-SA 2.5 | B |
| Kings Highway Collective: Carnival Vibes on Utica (Utica Avenue Tech UAT 03) | Das Boogie: Caribbean Vibes; TekTek (tek03, "Caribbean Vibes EP"). 2005 | https://archive.org/details/tek03 | CC BY-SA 2.5 | B |
| Kings Highway Collective: Rum and Coke at the Corner (Utica Avenue Tech UAT 04) | Das Boogie: Cuba Libre; TekTek (tek03, "Caribbean Vibes EP"). 2005 | https://archive.org/details/tek03 | CC BY-SA 2.5 | B |
| Pigeon Control Unit: Flight Path (Rooftop Coop) (Dollar Van Dispatch Records DVD 10) | Battle Breaks: Line of Fly; Blue Oranges netlabel (bo010, "Line of Flight"). 2009 | https://archive.org/details/Bo010-BattleBreaks-LineOfFlight | CC BY-SA 3.0 | B |
| Pigeon Control Unit: Flight Path (Dub Techno) (Dollar Van Dispatch Records DVD 11) | Battle Breaks: Line of Flight; Blue Oranges netlabel (bo010, "Line of Flight"). 2009 | https://archive.org/details/Bo010-BattleBreaks-LineOfFlight | CC BY-SA 3.0 | B |
| The Blackout Brothers: Third Rail Breaks (Marcy Mixtapes MM 12) | Psychadelik Pedestrian: Power Line (original mix); Toucan Music (tou227). 2006 | https://archive.org/details/tou227 | CC BY 2.5 | B |
| Lemon Ice Lenny: Cry Over Cold Ice (Marcy Mixtapes MM 13) | Psychadelik Pedestrian: Cry Over You (original mix); Toucan Music (tou258). 2009 | https://archive.org/details/tou258 | CC BY 2.0 | B |
| Sodium Vapor Kid: Streetlight Plasma (Afterhours Cut-Outs AHC 05) | Redmann: Plasma (original mix); Toucan Music (tou252, "God In The Detail E.P."). 2008 | https://archive.org/details/tou252 | CC BY 3.0 | B |
| Fire Hydrant Orchestra: Hydrant Disco (Italo Mix) (Gowanus Gold Records GGR 11) | Aquatone: Magic AquaDisco; United Studios Cloud, USC-WR-1706.0364 ("Alpha Song"). 2018 | https://archive.org/details/aquatone-alpha-song | CC BY-SA 4.0 | A |
| Fire Hydrant Orchestra: Alternate Side Song (Gowanus Gold Records GGR 12) | Aquatone: Alpha Song; United Studios Cloud, USC-WR-1706.0364. 2018 | https://archive.org/details/aquatone-alpha-song | CC BY-SA 4.0 | A |
| Rosalind Rooftop: Run 4 Da Shade (Gold Stoop Boogie GSB 49) | Disco Romancin': Run 4 Da Sun; Get Some! Records / The Daft Club (TDCDV003, "Disco Romance"). 2011 | https://archive.org/details/TDCDV003 | CC BY-SA 3.0 | B |
| Rosalind Rooftop: Streetlampz (Gold Stoop Boogie GSB 50) | Disco Romancin': Starburstz; Get Some! Records / The Daft Club (TDCDV003, "Disco Romance"). 2011 | https://archive.org/details/TDCDV003 | CC BY-SA 3.0 | B |
| Mirrorball Marcy: Disco Downstairs (Gold Stoop Boogie GSB 43) | Disco Romancin': Disco Down; Get Some! Records / The Daft Club (TDC043, "DiscoTech D'Amour"). 2011 | https://archive.org/details/TDC043 | CC BY-SA 3.0 | B |

The attribution line the licence requires for each clip is printed in its liner note (`Credit:`) and is built from the table above (`src/game/danceRecords.ts`). Allowed licences for any later addition: public domain (with its basis written down), CC0, CC BY, CC BY-SA. Never NC or ND. A licence stated on a release page that contradicts the label's own site is left out (see RECORDS2.md: the Monofonicos netlabel).

### Listening post (stream only)

Four real Kompakt tracks (Kölsch "Liath" 2017, WhoMadeWho & Mano Le Tough "Oblivion" 2020, T.Raumschmiere "Wacker" 2017, Kollmorgen "Taciturn" 2022) are listed under parody sleeves, played ONLY through SoundCloud's official embedded player from the label's own verified account (https://soundcloud.com/kompakt, linked from https://kompakt.fm). Nothing is downloaded, cached, re-hosted or put on the decks. No licence from the rights holders is claimed: the stream is SoundCloud's, under SoundCloud's terms.

### Pre-war dance floor (10 clips, 80 s mono, 40 kbit/s): public domain in the United States

Every record is a US sound recording first published in 1925 or earlier. Under 17 U.S.C. 1401(a)(2) (Music Modernization Act, Title II; text checked at https://www.law.cornell.edu/uscode/text/17/1401 on 21 Nov 2026) the federal protection of a recording first published 1923 to 1946 ends 100 years after the year of first publication, so 1925 recordings left protection on 1 Jan 2026 and earlier ones before that; the compositions (US works published 1930 or earlier) are also free. This is a statement about United States law only, written without legal counsel; the first-publication year is the year the Internet Archive item shows (the owner of the page, not an authority). Modern transfers of a public-domain recording add no US copyright. A takedown request from any rights holder would be honoured by removing the file. Ten were kept: the dance-band, fox trot, Charleston, stomp and rag sides with the best-documented years; six have a steady measured beat.

| Sleeve (invented) | Really (performer, title, year) | Source item | Item licence field | Basis |
|---|---|---|---|---|
| The Brownstone Society Orchestra: Stoop Step Rag (Stuyvesant Talking Machine Co. STM 3511) | Europe's Society Orchestra (James Reese Europe): Castle House Rag (one-step), 1914 | https://archive.org/details/Europes_Society_Orch-Castle_Rag | No licence statement on the item page | PD-US: first published 1914; 17 U.S.C. 1401(a)(2) |
| The Original Pigeon Jass Band: Bodega Barnyard Blues (Fort Greene Phonograph Co. FGP 7001) | Original Dixieland Jass Band: Livery Stable Blues, 1917 | https://archive.org/details/OriginalDixielandJassBand | No licence statement on the item page | PD-US: first published 1917; 17 U.S.C. 1401(a)(2) |
| The Original Throop Six: Fire Escape Fox Trot (Halsey Hi-Fi HHF 4107) | Original Memphis Five (Hanley): Africa (fox trot), 1924 | https://archive.org/details/78_africa_original-memphis-five-hanley_gbia0101463a | No licence statement on the item page | PD-US: first published 1924; 17 U.S.C. 1401(a)(2) |
| The Street Cleaning Five: Alternate Side Blues (Nostrand Novelty NN 1450) | Original Memphis Five: Four O'Clock Blues, 1923 | https://archive.org/details/Original_Memphis_Five-Four_O_Clock_Blues | No licence statement on the item page | PD-US: first published 1923; 17 U.S.C. 1401(a)(2) |
| Gates Avenue Blue Five: Stoop Walking Babies (Gates Avenue Gramophone GAG 1425) | Clarence Williams' Blue Five: Cake Walking Babies from Home, 1925 | https://archive.org/details/ClarenceWilliamsBlueFive | No licence statement on the item page | PD-US: first published 1925; 17 U.S.C. 1401(a)(2) |
| King Throop's Dance Band: Nostrand Stomp (Shimmy One-Step) (Tompkins Tone TT 1300) | King Oliver's Jazz Band: New Orleans Stomp (Shimmy One Step), 1923 | https://archive.org/details/king-olivers-jazz-band-new-orleans-stomp-shimmy-one-step-columbia-13003-d-81304- | No licence statement on the item page | PD-US: first published 1923; 17 U.S.C. 1401(a)(2) |
| Halsey Street Dixie Steppers: Shake Your Stoop (Marcy Disc Co. MD 2310) | Fletcher Henderson: Shake Your Feet, 1923 | https://archive.org/details/FletcherHenderson | No licence statement on the item page | PD-US: first published 1923; 17 U.S.C. 1401(a)(2) |
| The Golden Stoop Orchestra: Charleston Place Fox Trot (Throop Records TR 2504) | Golden Gate Orchestra: Charleston (fox trot), 1925 | https://archive.org/details/charleston1925 | "Public Domain" CC licence field on the item | PD-US: first published 1925; 17 U.S.C. 1401(a)(2) |
| The Tompkins Ten: Waitin' on the Mail Truck (Lewis Lane Records LL 1923) | Tennessee Ten: Waitin' for the Evenin' Mail, 1923 | https://archive.org/details/Tennessee_Ten-Three_Jazz_Sides_From_1923 | No licence statement on the item page | PD-US: first published 1923; 17 U.S.C. 1401(a)(2) |
| The Throop Avenue Shiverers: Shimmy Like My Cousin Kate (Marcy Disc Co. MD 1925) | The Virginians: I Wish I Could Shimmy Like My Sister Kate, 1923 | https://archive.org/details/Virginians | No licence statement on the item page | PD-US: first published 1923; 17 U.S.C. 1401(a)(2) |

## Music (researched, not shipped)

No recorded music is bundled in the repo. Candidate source checked by MUSIC on 2026-11-03 (see docs/swarm/tasks/MUSIC.md):

- **Open Lo-Fi** (upstream `btahir/open-lofi`, mirror `MdShahnawazSheikh/thaxas-lofi`): tracks declared CC0-1.0 by the uploader in the upstream README and LICENSE. Tracks are AI-generated (Suno v5) per the upstream README; chain of title not independently verified. Ten samples were downloaded to the scratchpad only, not into the repo. Status: pending orchestrator approval.

## Map data (GEO2)

- Building data pipeline (`scripts/import-osm.mjs`, `docs/REAL-BLOCKS.md`): (c) OpenStreetMap contributors, Open Database License (ODbL) 1.0, https://www.openstreetmap.org/copyright. No OSM data is in `bedstuy.json` yet (the Overpass hosts were unreachable); the credit applies as soon as an import is written.
- NYC MapPLUTO, NYC Department of City Planning, via NYC Open Data, and NYC Building Footprints (DoITT/OTI), via NYC Open Data: the lots in `src/world/data/bedstuy.json` (width, storeys, class, year built, roof height) come from them via `scripts/fetch-pluto.mjs` and `scripts/import-pluto.mjs`; raw rows in `src/world/data/raw/`. Public data; credit kept.
- Venue positions for the grid map (added 21 Nov): NYC DOHMH Restaurant Inspection Results (`43nn-pn8j`) and NYC DCWP business licences (`w7w3-xahh`), both from NYC Open Data, joined to MapPLUTO by address or BBL. The raw rows are `src/world/data/raw/venues-current.json` and `venues-expansion.json` (fetched 9 Nov 2026). They decide where a shop of a given kind stands; every shop name in the game is a generated parody (`parody_name`), and no real venue name is shown. Public data; credit kept.
- Block descriptions in `docs/reference/BLOCKS.md` come from the public web pages named inline there (Brownstoner, New York YIMBY, GrowNYC, MTA Bus Time, Wikipedia, CityLand, listing sites). Facts only; no text or images copied. No Google Maps, Street View or Earth data is used anywhere.

## Real map, R1 + R2 + R3 (`?map=real`, hosted and native builds only; MAP7, fetched 18 Nov 2026)

All of it is NYC Open Data (City of New York), public datasets, fetched over the open Socrata endpoints without a token, a few pages of 2,500 to 5,000 rows 1.5 s apart, cached on disk under `cache/real-r3/` (git-ignored). No Google Maps or Street View data, and no OpenStreetMap data: `scripts/import-osm.mjs` and its ODbL credit above belong to the stylised grid map and are not used by the real map. Queries and row counts are in `src/world/data/raw/*-r3.query.json`.

| Data | Dataset (data.cityofnewyork.us) | Query (what the import scripts send) | Used for |
|---|---|---|---|
| Street centrelines | NYC Centerline (CSCL) `inkn-q76z` | `within_box(the_geom, <R3 extent box>) AND boroughcode in ('3','4')`, fields physicalid, full_street_name, rw_type, status, trafdir, streetwidth, number_travel_lanes, level codes, truck route, carto level, posted_speed (`scripts/import-streets.mjs --r3`; first two rings fetched 11 Nov 2026 by the same script) | `src/world/data/roadnet-r123.json` (streets, widths, one-way, lanes, diagonals, blocks) |
| Tax lots | NYC DCP MapPLUTO `64uk-42ks` | `borough='BK' AND latitude/longitude between <R3 extent box>` (`scripts/import-lots-real.mjs --r3`): address, bbl, bldgclass, landuse, lotarea, lotfront, lotdepth, bldgfront, bldgdepth, numfloors, yearbuilt, ownername, unitsres | `public/data/real/lots-*.json` (lot frontage, depth, floors, class, year; PLUTO has no polygons, so a lot is its centroid) |
| Building footprints | NYC Building Footprints `5zhs-2jue` | `within_box(the_geom, <R3 extent box>)`, fields base_bbl, bin, height_roof, construction_year, shape_area (no polygons) | roof height and building count per lot |
| Pedestrian signal points | VZV Leading Pedestrian Interval Signals `xc4v-ntf4`, Accessible Pedestrian Signal Locations `de3m-c5p4`, Exclusive Pedestrian Signal (Barnes Dance) `8kuj-2n3u` | `within_box(the_geom, <R3 extent box>)` (`scripts/import-signals.mjs --r3`) | `src/world/data/roadnet-controls-r123.json` (which junctions are signalised; the city publishes no full signal inventory) |

R3 is the R1+R2 area pushed out seven city blocks on every side (`src/world/roadnet/extents.ts`; the outline encloses about 9.8 km2).

R4 growth (MAP4, fetched 21 Nov 2026, `scripts/import-streets.mjs --r4`, `import-signals.mjs --r4`, `import-lots-real.mjs --r4`, `build-places-real.mjs --r4`): the same four NYC Open Data datasets again over the bigger extent (R3 plus five blocks north, east, south and west and two streets on the diagonals, about 15.2 km2): Centerline `inkn-q76z` (`within_box` over the R4 extent box, boroughcode 3 and 4), MapPLUTO `64uk-42ks` (`borough in ('BK','QN')` because the east edge reaches Ridgewood, Queens; fields as above), Building Footprints `5zhs-2jue` (as above), and the three pedestrian signal point layers `xc4v-ntf4`, `de3m-c5p4`, `8kuj-2n3u` (as above). Raw rows stay in `cache/real-r4/` (git-ignored); the queries, row counts and dates are in `src/world/data/raw/*-r4.query.json`. NYC Open Data terms of use (public data, credit: City of New York). No Google data.

Brooklyn overview layer (added 21 Nov; `public/data/brooklyn-overview.json`, `src/world/data/brooklyn-overview-lite.json`, built by `scripts/build-brooklyn-overview.mjs`): NYC Open Data again, with no Google data: street centrelines CSCL `inkn-q76z`, Borough Boundaries clipped to the shoreline `gthc-hcne`, and 2020 Neighborhood Tabulation Areas `9nt8-h7nd` (label points).

The tax-lot rows in `src/world/data/raw/*pluto*.json` carry whatever MapPLUTO publishes for a lot, including an owner-name column. The game does not show it.

## Landmarks under invented names (LANDMARKS, added 21 Nov; `src/world/landmarks/`, `?map=real` only)

Each landmark is a real kind of place in the neighbourhood built under an invented name: the massing, height, materials and function are kept, every name, sign and detail is made up, and everything is generated in code (no photograph, drawing or model is used or traced). Facts about a place came only from the open sources below. The per-place list (what each place really is, where, what was built, which source) is in `docs/swarm/tasks/LANDMARKS.md`; the same URLs sit in each row of `src/world/landmarks/landmarks.ts`. The list of real names that the invented names are checked against lives in the test `tests/unit/world/landmarks-names.test.ts` only.

| Source | What was read | Licence |
|---|---|---|
| NYC Parks Properties `enfh-gkve`, NYC Open Data | acreage, kind and bounding streets of parks and playgrounds (fetched 21 Nov 2026, Socrata, no token) | NYC Open Data terms of use (public data) |
| NYC Facilities Database `ji82-xba5`, NYC Open Data | kind and position of libraries, firehouses, schools, hospitals, gardens, plazas, historic sites; also the list of real names to avoid | NYC Open Data terms of use (public data) |
| NY State open data (data.ny.gov): retail food stores `9a8c-vfzj`, liquor licences `9s3h-dpkz`, cannabis licences `jskf-tt3q`, appearance enhancement and barber licences `y3u4-jbgh` | which kind of shop stands where on DeKalb Avenue (fetched 24 Dec 2026); names are not used, every shop has an invented one | State of New York open data terms of use (public data) |
| NYC MapPLUTO `64uk-42ks` and NYC Building Footprints `5zhs-2jue`, NYC Open Data | lot class, storeys, year built and roof height of every landmark lot (already in the real-map import above) | NYC Open Data terms of use (public data) |
| Wikipedia articles on Boys High School (Brooklyn), 83rd Precinct Police Station, St. George's Protestant Episcopal Church (Brooklyn), Marcy Houses, Sumner Houses, Herbert Von King Park, Maria Hernandez Park and the list of armories in New York City | year, style, materials, storey counts and boundaries only; paraphrased, no sentence, image or table copied | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/) |
| Bushwiki (bushwiki.nyc), page on the Bushwick Avenue church at Madison Street | that the corner tower is octagonal and part of a 1901 addition | facts only; no text or image used |

No Google Maps or Street View data or imagery, no OpenStreetMap data, no Wikimedia Commons image and no Mapillary or KartaView image was used for the landmarks. Where a place could not be sourced beyond its footprint, height and building class, the row in `landmarks.ts` says so and the building is a generic one of its kind.

## Landmarks, second set (LANDMARKS2, added 21 Nov night; `src/world/landmarks/landmarks2.ts`)

Fourteen more real places under invented names (13 places, the housing pair counts as one). This set was built looking at open-licence photographs. The photographs were looked at and measured by eye only: nothing was cut, traced or sampled from them, no texture or image from them is in the game or the repository (walls use the shared material library, coloured in code), so nothing in the game is a derivative of them. They are credited here because the look follows them. Written facts (Wikipedia, designation reports) and NYC Open Data (MapPLUTO, Building Footprints) are listed in each row of `landmarks2.ts`.

| Photograph (Wikimedia Commons file page) | Author | Licence | Used for |
|---|---|---|---|
| File:Main_entrance_of_St._Barbara%E2%80%99s_Roman_Catholic_Church_in_New_York_City.jpg | Wiktoriapopek | CC BY 4.0 | proportions and colours of the twin-tower church front |
| File:RKO_BUSHWICK_THEATER_IN_BROOKLYN,_NEW_YORK_CITY..._-_NARA_-_555919.jpg | Danny Lyon, US National Archives (Documerica) | public domain | the round corner tower, marquee and white terracotta of the movie palace |
| File:Ulmer_Brewery_Bushwick_Av_Belvedere_St_jeh.jpg | Jim Henderson | CC0 | window rhythm, hoods, cornice and colour of the brewery |
| File:Wyckoff_Heights_Medical_Center.jpg | Jim Henderson | CC BY-SA 3.0 (and GFDL) | podium, glass-block bay, tower, brick colour of the medical centre |
| File:Brooklyn-9-27-2013_038_-_US_Post_Office_-_Metropolitan_Station,_47_Debevoise_Street.JPG | photographer credited on the file page | CC BY-SA 3.0 | arched windows, belt course and colour of the post office |
| File:Rugged_Cross_BC_Lafayette_jeh.JPG | Jim Henderson | CC0 | tower, porch and window layout of the Romanesque church |
| File:13th_Regiment_Armory,_August_2025.jpg | on the file page | CC0 | towers and gate of the armoury |
| File:RIDGEWOOD-GLENDALE-FRESH_POND_008.JPG | ALT55 - Victor M | CC BY-SA 3.0 | arched windows and dark hoods of the tenement row |
| File:HylanHousesBushwickBK.JPG | on the file page | public domain (PD-self) | brick colour and proportions of the towers (looked at) |

The mural walls carry ORIGINAL artwork painted in code from flat-coloured shapes (a sunrise, a bird, a skyline, waves): no real person, no copied mural. No Google Maps or Street View, news, listing or Flickr image was looked at or saved.

## Landmarks, third set (LANDMARKS3, added 21 Nov night; `src/world/landmarks/landmarks3.ts`, `buildCivic3.ts`)

Photos were looked at (and measured by eye) only; nothing is cut from them. No texture is derived from any photo, so the CC BY-SA files impose no share-alike duty here; they are credited anyway. Licence read from each file's Commons page listing.

| Source | Author | Licence | Used for |
|---|---|---|---|
| File:Girls_HS_Nostrand_Av_jeh.jpg | Jim Henderson | CC0 | massing, tower, portico and colours of the Victorian school |
| File:Alhambra_Apts_Nostrand_Av_jeh.jpg | Jim Henderson | CC0 | pilasters, corner bay, tile mansard, shop arcade of the Moorish apartment house |
| File:Victory_RCC_Throop_Av_jeh.jpg | Jim Henderson | CC0 | gable front, round window, porch, buttresses of the Gothic stone church |
| File:Decatur_Stuyvesant_Heights_HD_1.JPG | Smallbones | CC BY-SA 3.0 | colour, arches and bay of the Stuyvesant Heights house row |
| MapPLUTO, Building Footprints | NYC Open Data | NYC Open Data terms of use | lot sites, floors, years |

## Landmarks, fourth set (REALBLOCKS2, 15 Dec 2026; `src/world/landmarks/landmarks4.ts`, `buildAvenue.ts`)

No photograph was looked at or used for this set (the Commons API refused this machine). Places are built from NYC Open Data lot facts and written facts only.

| Source | Author | Licence | Used for |
|---|---|---|---|
| MapPLUTO (64uk-42ks), Building Footprints (5zhs-2jue), Parks Properties (enfh-gkve) | NYC Open Data | NYC Open Data terms of use | lot sites, frontage widths, floors, years, building classes |
| Wikipedia articles on a 1907 branch library, an 1889 church and a historic district | Wikipedia contributors | CC BY-SA 4.0 | facts only (year, style); no text or image used |

## People base mesh (HUMAN)

| Asset | Source | Licence | Where |
|---|---|---|---|
| MakeHuman base mesh, default rig + weights, macro targets (data files only; the AGPL application code is not used) | https://github.com/makehumancommunity/makehuman (`makehuman/data/3dobjs/base.obj`, `rigs/default.*`, `targets/macrodetails/*`), (c) Data Collection AB, Joel Palmius, Jonas Hauquier, original Manuel Bastioni | CC0 1.0 (released September 2020) | `src/assets/models/people/src/` (+ LICENSE.txt); derived `people/*.glb` via `scripts/people-pipeline.mjs` |
| MakeHuman skin pictures, HEAD PART ONLY (face, ears, scalp, top of the neck of 20 skins: young / middle-aged / old x african / asian / caucasian x female / male, plus two second young caucasian skins), resampled into our head tile and stored as a colour-free detail layer (ratio to each skin's own colour; the pictures' eyes, eyebrows and hair are filled in with skin). The rest of each body picture is neither kept nor shipped; the pack itself is not in the repository | MakeHuman "system assets" pack, `makehuman_system_assets.zip` (sha256 `b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107`, 280,737,770 bytes), https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html ; files `skins/<age>_<group>_<sex>[2]/*_diffuse*.png`. Each skin's `.mhmat` says: "explicitly released as CC0 in september 2020", (C) 2020 Data Collection AB, Joel Palmius, Jonas Hauquier (no per-file author field) | CC0 1.0 (https://static.makehumancommunity.org/about/license.html) | derived `src/assets/faces/faces.jpg`, `faces-lite.jpg`, `faces.json` via `scripts/face-bake.mjs`; read by `src/textures/painters/pedFaceBake.ts` |
| Microsoft Rocketbox avatars: 39 people (35 adults, 4 children; names in `scripts/rocketbox-cast.json`; five of them, `Elder_*` and `East_*`, are made from the set's own parts: a face picture moved to another body, made older, or a print painted out; `scripts/rocketbox-age.mjs`), meshes and body, head, opacity, helmet, tool and glasses colour pictures. Changed here: 80 Biped bones merged onto our 13, arms turned down from the A pose, scaled to street statures, hands curled and closed hands added, two simplified levels, all pictures packed into one 1024 x 1792 WebP (and a half-size set), garment masks made by us, prints, numbers, lettering and side stripes painted out on seven of them. The makers ask users to consider citing: M. Gonzalez-Franco, E. Ofek, Y. Pan, A. Antley, A. Steed, B. Spanlang, A. Maselli, D. Banakou, N. Pelechano, S. Orts-Escolano, V. Orvalho, L. Trutoiu, M. Wojcik, M. V. Sanchez-Vives, J. Bailenson, M. Slater, J. Lanier, "The Rocketbox library and the utility of freely available rigged avatars", Frontiers in Virtual Reality, 2020, doi 10.3389/frvir.2020.561558 | https://github.com/microsoft/Microsoft-Rocketbox (`Assets/Avatars/{Adults,Professions,Children}/<name>/`). "Copyright (c) 2020 Microsoft" | MIT (the repository's `LICENSE.md`, copied whole to `public/rocket/LICENSE.txt` so it ships with the files) | derived `public/rocket/*.glb`, `*.mask.png`, `index.json`, `public/rocket/low/` via `scripts/rocketbox-bake.mjs`; read by `src/entities/models/rocketPeople.ts` |
| Six more bodies for the people of the bar COYOTTO and Miss Verna (added 27 Dec 2026): `Female_Adult_15`, `_14`, `_13`, `_02`, `Business_Male_01`, `_04`, with head pictures from `Military_Female_02`, `Military_Male_01`, `Business_Female_04`, `Pilot_Female_02` (faces only, no uniform). Clothes repainted by our code; the hat and hoop earrings are our own shapes | https://github.com/microsoft/Microsoft-Rocketbox | Microsoft, MIT | `public/rocket/dressed_*`, `neighbor_verna.*` and `low/`, via `scripts/rocketbox-couture.mjs` |
| McBibbims (added 26 Dec 2026): a cameo. Body and pictures from Rocketbox `Delivery_Male_01` (MIT, row above), repainted by our code; coat, hat, glasses, earring, chain and line tattoos are our own shapes, no design copied | made here | ours; the base stays MIT | `cameo/rocket/mcbibbims_male.*`, `cameo/rocket/low/mcbibbims_male.*` via `scripts/rocketbox-mcbibbims.mjs` |
| Los Fiesta and Berserker Berkshire (added 27 Dec 2026): two cameos. Bodies and pictures from Rocketbox `Male_Adult_10`, `20` and `08` (MIT, row above), reshaped and repainted by our code; the mark on the track suit and the cart of screens are our own | made here | ours; the base stays MIT | `cameo/losfiesta/`, `cameo/berserker/` via `scripts/rocketbox-losfiesta.mjs` and `-berserker.mjs`; `src/game/npc/friendsCart.ts` |
| The Hasidic neighbours (added 26 Dec 2026): men on Rocketbox `Male_Adult_05`, `08`, `10`, `20`, `Delivery_Male_01` (face picture of `Business_Male_07`), women on `Female_Adult_05`, `09`, `11`, `Business_Female_02` (MIT, row above), dressed by us: hats, scarves, coats, skirts, beards, sidelocks, glasses, bags and the dress patterns are our own shapes and painting; no lettering, no design copied | made here | ours; the base stays MIT | `public/rocket/hasid_*`, `public/rocket/low/hasid_*` via `scripts/rocketbox-hasidic*.mjs`, `src/entities/models/rocketHasidicDress.ts` |

What is used since 23 Nov 2026 (round 3 of the body team), all from the same CC0 data and all kept in
`src/assets/models/people/src/`: the base mesh (`base.obj.gz`); the default skeleton (`default.mhskel`, 163 bones) and its
vertex weights (`default_weights.mhw.gz`), now also used to hang the arms; and 66 macro targets from `targets/macrodetails/`:
the 18 group targets (`african-`, `asian-`, `caucasian-` x `male`/`female` x `child`/`young`/`old`) and the 48 `universal-`
targets, the full grid of min, average and max muscle by min, average and max weight for both sexes at child, young and old
(the average-muscle, average-weight point has no file). The two child figures `kid_a.glb` and `kid_b.glb` are derived from the
child targets. The derived `.glb` files carry the grid as extra vertex attributes. `LICENSE.txt` quotes the files' own
headers: "This asset was explicitly released as CC0 in september 2020", and says: "Only these DATA files are used. The
MakeHuman application code is AGPL and is neither copied nor used." Licence text:
https://creativecommons.org/publicdomain/zero/1.0/

## HD voices (VOX): on-device neural text-to-speech

Opt-in "HD voices" for the music-station DJs and WBSY Talk. Nothing below is bundled in the game: the library is loaded from a public CDN and the model from Hugging Face at run time, and cached by the browser. Full decision record: `docs/reference/VOICES.md`.

| Component | Used as | Licence | Source |
|---|---|---|---|
| kokoro-js 1.2.1 (hexgrad, contributor Xenova) | TTS runtime, `dist/kokoro.web.js` loaded from jsDelivr | Apache-2.0 | https://github.com/hexgrad/kokoro (npm `kokoro-js`) |
| Kokoro-82M v1.0 (ONNX export `onnx-community/Kokoro-82M-v1.0-ONNX`, from `hexgrad/Kokoro-82M`) | model weights and the 28 English voice style packs (`af_*`, `am_*`, `bf_*`, `bm_*`) | Apache-2.0 (HF model card metadata of both repos). Trained on permissive or public-domain audio and synthetic audio from closed TTS providers; no voice clones. | https://huggingface.co/hexgrad/Kokoro-82M |
| Kokoro training data, attribution requested by the model card | CC BY audio used in training: Koniwa `tnc` (CC BY 3.0) and SIWIS (CC BY 4.0). Neither is an English voice we ship, but the card asks for this credit. | CC BY 3.0 / CC BY 4.0 | model card, "Creative Commons Attribution" |
| StyleTTS 2 (architecture) | Kokoro is built on it | MIT | https://github.com/yl4579/StyleTTS2 |
| transformers.js (`@huggingface/transformers` 3.x) and onnxruntime-web | inference, pulled in by kokoro-js | Apache-2.0 and MIT | https://github.com/huggingface/transformers.js |
| phonemizer.js (Xenova) wrapping eSpeak NG | text to phonemes inside kokoro-js | wrapper Apache-2.0; eSpeak NG is GPL-3.0 (its `COPYING`) | https://github.com/xenova/phonemizer.js |

eSpeak NG is GPL-3.0. We do not copy or redistribute it: the user's browser downloads it from the CDN as part of kokoro-js. If this project is ever repackaged with the library vendored into the build, re-check the GPL implications first.

Candidates not used, with the reason, are in `docs/reference/VOICES.md` (Piper: GPL-3.0 engine and per-voice dataset licences; Supertonic: OpenRAIL; KittenTTS: Apache-2.0 but fewer voices).

All DJs, hosts, callers, shows and commercials (`src/audio/voice/**`) are original fiction written for this fan tribute. No real person, station or brand is named or imitated; a lint test (`tests/unit/audio/voice-content.test.ts`) enforces a deny-list of real brands, outlets and public figures.

### Recorded talk hosts (VOICEBAKE, 29 Nov 2026)

Thirteen talk hosts' lines are recorded offline on the maintainer's machine and shipped as MP3 clips (`public/voice/banks/talk-*.mp3`, `public/voice/manifest-talk.json`); no text left the machine (VOICEPICK, 15 Dec 2026; the owner said "You pick for me"; picks and numbers in `docs/swarm/tasks/VOICEPICK.md`). Every voice is Kokoro-82M (Apache-2.0, table above): single presets or style vectors mixed by weight (Buck `am_onyx`; Candace `af_bella`, `af_heart`, `af_sarah`; Mr. Abernathy `am_onyx`, `am_adam`, `bm_lewis`; Lorraine, Trent, Dana, Noelle, Juniper, Declan blends; Garrett `am_eric`). Three accented hosts (Boards, Marisol Quinones, Rico Valdez) are Kokoro's own foreign-language presets (`am_liam`, `ef_dora`, `em_alex`) reading an English sentence after a written substitution of sounds (`scripts/voice/accent_rules.py`, plain descriptions, no recording of any speaker); the English sentence is phonemised with eSpeak NG through kokoro-onnx on the rendering machine only (eSpeak NG is GPL-3.0; its code is not in the clips or the build). Candace's clips are lifted half a semitone with ffmpeg's `rubberband` filter (Rubber Band library, GPL-2.0-or-later, used offline; the audio is not a copy of the library). Word error of the accent hosts was checked with openai/whisper-base.en (MIT), measurement only, nothing shipped. The earlier Chatterbox clips (Buck, 29 Nov) are no longer in the pack; `docs/swarm/tasks/VOICEBAKE.md` tells of them. Chatterbox (MIT) and its Perth watermark therefore no longer apply to the shipped clips. The L2-ARCTIC voices (CC BY-NC) were not used.

### Cutscene voices: "Drop Off" (CUTDROP, 31 Dec 2026; shipped in hosted and native builds)

Cutscene voices generated with ElevenLabs (https://elevenlabs.io). ElevenLabs free plan: attribution required, non-commercial use. The game is free and non-commercial. The MP3 clips are in `public/voice/scenes/dropoff/` (what each says, and which voice, in its `README.md`): model `eleven_v3`, one voice designed from a written description ("Cart Runner") and one stock voice from the ElevenLabs voice library ("Edgars"). No voice was cloned by this project, and no recording of any person was sent to the service. The lines are this project's own.

### Casting samples (CASTING, 24 Dec 2026; listening files only, nothing in the game)

Rendered offline on the build machine; all lines are original; no recording of any real person was used as a reference.

| Engine | Used for | Licence (code and weights) | Source |
| --- | --- | --- | --- |
| Kokoro-82M v1.0 (kokoro-onnx; eSpeak NG, GPL-3.0, on the build machine only) | `docs/swarm/voice-samples/2026-12-24-writers/` | Apache-2.0 | as above |
| Qwen3-TTS 12Hz 1.7B VoiceDesign (`qwen-tts` 0.1.1), voices designed from a written description | two test clips in `2026-12-24-casting/` | Apache-2.0 (model card; GitHub `LICENSE`) | https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign , https://github.com/QwenLM/Qwen3-TTS |
| Chatterbox Turbo (`chatterbox-tts`, Resemble AI), built-in voice; output carries the inaudible Perth watermark | one test clip in `2026-12-24-casting/` | MIT (model card; GitHub `LICENSE`) | https://huggingface.co/ResembleAI/chatterbox-turbo , https://github.com/resemble-ai/chatterbox |
| openai/whisper-base.en | word check (measurement only) | as listed for the recorded talk hosts above | https://huggingface.co/openai/whisper-base.en |

### Performance samples (VOICEHUMAN, 26 Dec 2026; listening files only, nothing in the game)

`docs/swarm/voice-samples/2026-12-26-human/`: Kokoro-82M (Apache-2.0, today's host voices); Chatterbox Turbo (MIT) for Buck's versions B and C, conditioned on a clip of
the game's own Kokoro `am_onyx` Buck recordings (a synthetic voice; no recording of a person), its output carries Resemble's inaudible Perth watermark; breaths made in
code; music and effects the game's own (`public/voice/themes/`, sources above); whisper base.en (MIT) for the word check only.

## Radio stations (RADIO15, as rebalanced on 11 Nov; table corrected 21 Nov from `src/audio/stations.ts`)
Nothing is bundled. SoundCloud sets play only through SoundCloud's official widget (`https://w.soundcloud.com/player/api.js`); internet radio plays as each station's own public stream. Real set and artist names come from SoundCloud or the station and are shown as published. The dial has 15 stations; the "My Library" station appears only when the player adds their own files.

| Station | Type | Source | Site |
|---|---|---|---|
| Boiler Room | SoundCloud account | soundcloud.com/platform | https://boilerroom.tv |
| Dekmantel Podcast | SoundCloud account | soundcloud.com/dkmntl | https://www.dekmantel.com |
| Resident Advisor (RA NYC pool and RA Podcast) | RA pool, SoundCloud account | soundcloud.com/resident-advisor and the studio's own RA NYC proxy | https://ra.co |
| Rinse FM | SoundCloud account | soundcloud.com/rinsefm | https://rinse.fm |
| Soulection | SoundCloud account | soundcloud.com/soulection | https://soulection.com |
| Universal Hip Hop Radio | SoundCloud account | soundcloud.com/uhhmradio | https://soundcloud.com/uhhmradio |
| SilverStarSound | SoundCloud account | soundcloud.com/silver-star-sound | https://soundcloud.com/silver-star-sound |
| DJ RubyTunes Latin | SoundCloud account | soundcloud.com/djrubytunes | https://soundcloud.com/djrubytunes |
| The Lot Radio | SoundCloud account | soundcloud.com/thelotradio | https://www.thelotradio.com |
| WFMU Rock'n'Soul | live public stream | stream0.wfmu.org/rocknsoul | https://wfmu.org/ |
| WFMU 91.1 | live public stream | stream0.wfmu.org/freeform-128k | https://wfmu.org |
| KEXP 90.3 | live public stream | kexp.streamguys1.com/kexp128.mp3 | https://www.kexp.org |
| SomaFM Underground 80s | live public stream | ice2.somafm.com/u80s-128-mp3 (with fallbacks) | https://somafm.com/u80s/ |
| WNYC 93.9 FM | live public stream | fm939.wnyc.org/wnycfm (with a fallback) | https://www.wnyc.org |
| WBSY Talk | scripted, synthesized voices | original fiction | n/a |

KEXP's current-song line uses its open API (`api.kexp.org`); SomaFM's uses `channels.json`. Credit and link are shown in the Radio panel. Earlier versions of this table also listed Mixmag, FACT Mixes, dublab and Radio Paradise; they are no longer on the dial.

## Radio, 22 Nov (RADIO3): pools of live streams, SoundCloud mix pools, hip hop
Same rules as above: nothing bundled, nothing downloaded. Live streams play as each broadcaster's own public stream in an audio element; mixes play only through SoundCloud's official widget, each with the mix's own page linked in the Radio panel.
Each live stream below was requested from this box on 22 Nov 2026 and answered `200` with an audio content type and the station's own `icy-name` (a request for the first byte only; nothing was listened to). SomaFM refuses requests from this box for most of its streams (HTTP 403), one answered once; its streams are the broadcaster's published player URLs and are NOT verified from here.

| Dial station | Stream (what plays) | Source | Site |
|---|---|---|---|
| Soul & Funk Live | WFMU Rock'n'Soul | stream0.wfmu.org/rocknsoul | https://wfmu.org/ |
| Soul & Funk Live | 181.FM Soul | listen.181fm.com/181-soul_128k.mp3 | https://www.181.fm |
| Soul & Funk Live | SomaFM Seven Inch Soul | ice2.somafm.com/7soul-128-mp3 (not verified from this box) | https://somafm.com/7soul/ |
| WFMU Live | WFMU 91.1 Freeform | stream0.wfmu.org/freeform-128k | https://wfmu.org |
| WFMU Live | WFMU Give the Drummer Radio | stream0.wfmu.org/drummer | https://wfmu.org |
| WFMU Live | WFMU Sheena's Jungle Room | stream0.wfmu.org/sheena | https://wfmu.org |
| Indie & Rock Live | KEXP 90.3 | kexp.streamguys1.com/kexp128.mp3 | https://www.kexp.org |
| Indie & Rock Live | 181.FM Rock 181 | listen.181fm.com/181-rock_128k.mp3 | https://www.181.fm |
| Indie & Rock Live | Radio Paradise Rock Mix | stream.radioparadise.com/rock-128 (AAC) | https://radioparadise.com |
| Indie & Rock Live | KCRW Eclectic24 | streams.kcrw.com/e24_mp3 | https://www.kcrw.com |
| SomaFM Underground 80s | SomaFM Underground 80s (not verified from this box) | ice2.somafm.com/u80s-128-mp3 (with mirrors) | https://somafm.com/u80s/ |
| SomaFM Underground 80s | 181.FM Awesome 80s | listen.181fm.com/181-awesome80s_128k.mp3 | https://www.181.fm |
| 181.FM The Beat | 181.FM The Beat (hip hop and R&B) | listen.181fm.com/181-beat_128k.mp3 | https://www.181.fm |

The Group Chat 99.9 is original fiction (script by the TALK2 lane), spoken by the browser's own synthesized voices.

SoundCloud mixes (`src/audio/sc/mixes.json`, researched and each page opened by the SCMIXES lane and the lead on 22 Nov 2026; these are other people's DJ mixes, played through SoundCloud's own player with credit and a link; the pools go stale as uploaders remove tracks). Uploader accounts by station:
- weird: thelotradio (10 mixes)
- sc: resident-advisor (7 mixes)
- bkhouse: platform (9 mixes)
- dublab: dkmntl (5 mixes)
- flashback: rinsefm (10 mixes)
- boogie: soulection (10 mixes)
- yard: silver-star-sound (9 mixes)
- latin: djrubytunes (8 mixes)
- Stoop Hip Hop Radio (two shows of the old Universal Hip Hop Radio account): uhhmradio (2 mixes)
- Stoop Hip Hop Radio: back-to-the-classics, dj-xclusive-g2b, djchiefone, djwashburn, illsound, mrchriswaters, pfcuttin, ruboxmusic, uncledoobie (11 mixes)

## Street photos and observed facades (ENV14)

Facts only (a wall colour, material class and shop-awning colour per lot) derived from the photos below; no photo pixels are in the game, the atlas or the artifact. Method and licence reasoning: `docs/STREET-PHOTOS.md`. Per-lot photo, author, licence and URL: `src/world/data/facade-observed.provenance.json`.

| Source | Author | Licence | Photos used |
|---|---|---|---|
| Wikimedia Commons | Jim.henderson | 3 public domain, 2 CC0 | 5 |
| KartaView (OpenStreetCam) | 15 contributors (names in the sidecar) | CC BY-SA 4.0 | 215 |

NYC Parks 2015 Street Tree Census (`uvpi-gqnh`) and NYC DCP MapPLUTO / Building Footprints via NYC Open Data: public data, no restriction.

## Real-map street furniture positions (ENV14, hosted and native only)

`public/data/realmap-furniture.json`, built by `scripts/fetch-real-furniture.mjs`; fetched at run time on the real-map path, never inside the single-file artifact.

| Data | Source | Licence / terms |
|---|---|---|
| Hydrants | NYC DEP Hydrants (`5bgh-vtsn`), NYC Open Data | public data |
| Litter baskets | DSNY Litter Basket Inventory (`8znf-7b2c`), NYC Open Data | public data |
| LinkNYC kiosks | NYC OTI LinkNYC Kiosk Locations (`s4kf-3yrf`), NYC Open Data | public data |
| Street trees (positions, trunk size, species) | NYC Parks 2015 Street Tree Census (`uvpi-gqnh`) | public data |
| Bus stops | MTA New York City Transit Brooklyn bus GTFS `stops.txt` | MTA developer data terms (free use; credit MTA) |
| Bike docks | Citi Bike GBFS `station_information` (NYC Bike Share / Lyft) | published open data under the NYC Bike Share data licence (attribution; no endorsement implied) |

## Body motion (ANIM): captured walk, jog, run, idles, turn, jump, stumble, sit

`src/entities/anim/corePack.ts` (bundled, generated) and `public/anim/core.bin`, `public/anim/street.bin` (the larger pack, fetched on the hosted and native builds only),
built by `scripts/anim/build-clips.mjs` from the trials listed in `scripts/anim/catalog.mjs`. The source files are parsed as text and never executed.

- **Source: Carnegie Mellon University Graphics Lab Motion Capture Database** (http://mocap.cs.cmu.edu), subjects 1, 5, 7, 8, 13, 16, 17, 18, 19, 22, 40, 77, 79, 80, 105 (trial numbers below and in `scripts/anim/catalog.mjs`).
  The BVH versions are the conversion by Bruce Hahne (cgspeed, 2010 release), fetched from the public mirror
  https://github.com/una-dinosauria/cmu-mocap (`data/<subject>/<subject>_<trial>.bvh`, master at commit 09a07f54f3bbb58797325f009282d0b2048a2871).
- **Licence, verified on 12 Nov 2026 from the database's own home page** (https://mocap.cs.cmu.edu/): "This dataset of motions is free for all uses." and
  "This data is free for use in research projects. You may include this data in commercially-sold products, but you may not resell this data directly, even in converted form."
  We ship a few kilobytes of derived joint angles inside a game, we do not sell or redistribute the data as data. Requested acknowledgement:
  *The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.* The credits roll should carry that line.
- **Trials used** (subject_trial; CMU's own descriptions): walk 07_01, brisk walk 07_12, fast walk 08_01, slow walk 08_04, heavyset walk 17_08, angry walk 17_01, jaunty walk 17_06, hobble 17_05, sad walk 105_13, drunk walk 105_09, limp 105_16, scared walk 105_32;
  jog 16_36, run 16_46, run start 16_55, stops 16_33 and 16_57, 180-degree turn 01_01, walking 90-degree turn 16_17, forward jump 16_05, stumble 22_12, sit down and stand up 13_01,
  waiting idles 40_10 and 40_11, answering a phone 80_25, getting up from lying on the back 77_18, ducking a flying object (flinch) 77_09, conversation with hand gestures 18_08 and 19_08, eating dinner 79_12.
  Not in CMU's data, so not captured: smoking, a real sprint (the fastest run is about 4 m/s), a child's run, strafing for a game that turns to face its direction of travel; arms crossed and leaning are hand-keyed.
- **Modified**: retargeted from the CMU skeleton to our 12-bone person (angles re-derived from bone directions, rest pose and proportions replaced), one gait cycle cut and
  loop-closed per walk or run, resampled to 15 to 24 frames per second, 8-bit quantised. Nothing is ripped from any game.
- **Checked and not used**: Quaternius Universal Animation Library (CC0 per https://quaternius.com/packs/universalanimationlibrary.html, "License CC0"; the download is behind an itch.io page, not fetched, its rig is also not ours);
  Kenney animated characters (CC0 as far as known; kenney.nl returned 403 from this machine, not verified);
  Ubisoft LaFAN1 (CC BY-NC-ND 4.0 per the README at https://github.com/ubisoft/ubisoft-laforge-animation-dataset: non-commercial and no derivatives, ruled out);
  Bandai Namco Research Motion Dataset (CC BY-NC 4.0 per its README https://github.com/BandaiNamcoResearchInc/Bandai-Namco-Research-Motiondataset, ND on part of it per press coverage: non-commercial, ruled out);
  100STYLE (CC BY 4.0 per its Zenodo record https://zenodo.org/records/8127870; not needed, CMU covered the list). Mixamo is excluded (its licence does not allow passing the files on).

## Title track (THEME, 24 Dec 2026)

`public/theme/title-*.mp3` (hosted and native builds; one file ships) and the three versions in `docs/swarm/theme/2026-12-24/` and `docs/swarm/voice-samples/2026-12-24-theme/`: original instrumental music
written for this game, rendered offline by `scripts/theme/`. Every sound is computed by our own code: no samples, no loops, no voice and no voice model.

## Talk show themes, stings and effects (TALKTHEMES, 26 Dec 2026; `public/voice/themes/`, hosted and native builds)

Themes, outros, motifs, advert tags and nine effects (rimshot, scratch, trombone, siren, subway, buzzer, gavel, air horn,
gong): original music and sound for this game, rendered offline by `scripts/dev/talkthemes/compose.py` (with the
synthesiser of `scripts/theme/`). No samples, no voice, no existing tune.

Eleven effects are recordings from Freesound under CC0 1.0 (licence read on each page, 26 Dec 2026), taken from the
site's high-quality preview file, trimmed and levelled. The originals used are in `scripts/dev/talkthemes/cc0/`.

| File | Recording, author | Page |
|---|---|---|
| `fx-laugh` | Voice_Crowd_Small_Expression_Laugh_Stereo by Nox_Sound | https://freesound.org/people/Nox_Sound/sounds/752711/ |
| `fx-chuckle` | AF Crowd Small Laugh.wav by mglennsound | https://freesound.org/people/mglennsound/sounds/678668/ |
| `fx-groan` | Group Groan 2 by CHallSmith | https://freesound.org/people/CHallSmith/sounds/870631/ |
| `fx-applause` | Small applause by Breviceps | https://freesound.org/people/Breviceps/sounds/462362/ |
| `fx-door` | Open/close door forcefully 2.MP3 by SoundsForHim | https://freesound.org/people/SoundsForHim/sounds/395655/ |
| `fx-click` | phone call click off.wav by dkcu | https://freesound.org/people/dkcu/sounds/498823/ |
| `fx-hangup` | phone_hang_up by loganzsound | https://freesound.org/people/loganzsound/sounds/774256/ |
| `fx-paper` | rustling paper.wav by keweldog | https://freesound.org/people/keweldog/sounds/181774/ |
| `fx-sip` | Sipping coffee by aldenroth2 | https://freesound.org/people/aldenroth2/sounds/272037/ |
| `fx-dog` | single bark - small to medium dog by haulaway | https://freesound.org/people/haulaway/sounds/630648/ |
| `fx-register` | Cash Register Purchase by Zott820 | https://freesound.org/people/Zott820/sounds/209578/ |

## Build and test tooling (added 21 Nov)

Run-time dependencies of the game: three.js 0.186 (MIT), and on the live site only `@vercel/analytics` 2.0.1 (MIT), which
loads Vercel's page-view script (`src/core/Analytics.ts`). Development tools, none shipped in the game: Vite, vite-plugin-singlefile, Vitest and jsdom (MIT), TypeScript (Apache-2.0), glTF-Transform and meshoptimizer (MIT; used by `scripts/compress-models.mjs` and `scripts/people-pipeline.mjs`). The desktop shell adds Electron and electron-builder (see the table below). The browser tests use Playwright and Chromium, installed outside the project.

Test fixture, not shipped (`tests/fixtures/`): `CesiumMan.glb`, a skinned walking man from the Khronos glTF Sample Assets (https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CesiumMan), (c) Cesium (Analytical Graphics, Inc.), **CC BY 4.0**: attribution required if redistributed. `osm-sample.geojson` is synthetic (made by `tests/fixtures/make-osm-sample.mjs`), not OpenStreetMap data.

## Desktop apps (NATIVE2): what the installers contain

The macOS (Apple Silicon) and Windows (x64) apps are the hosted web build inside Electron. Full list with the run-time downloads: `docs/NATIVE.md`.

| Component | Where it is in the installer | Licence | Source |
|---|---|---|---|
| Electron 45 (shell, Node.js, V8) | the app itself | MIT (`LICENSE` in the app folder) | https://github.com/electron/electron |
| Chromium and its third-party libraries, including FFmpeg (LGPL-2.1 build, a separate `ffmpeg` library file) | the app itself | BSD-3-Clause and many others, listed in `LICENSES.chromium.html` shipped inside the app | https://www.chromium.org/ |
| three.js (bundled in the game code) | `resources/web/assets/three-*.js` | MIT | https://github.com/mrdoob/three.js |
| The game code, procedural audio, title theme, credits | `resources/web/assets/index-*.js` | original to this project | n/a |
| Fonts Anton, Barlow, Barlow Condensed | `resources/web/fonts/` | SIL OFL 1.1 (texts beside the fonts) | see Fonts above |
| Textures, car and character models, MakeHuman base mesh | inside the game files | CC0 1.0 | see Textures, Models, People above |
| Microsoft Rocketbox avatars (realistic people; added 26 Dec 2026) | `resources/web/rocket/` | MIT, "Copyright (c) 2020 Microsoft", notice in `resources/web/rocket/LICENSE.txt` | see People above |
| Painted loading pictures (added 26 Dec 2026) | `resources/web/art/painted/` | our renders of Rocketbox people (MIT), CC BY 4.0 cars and CC0 surfaces | see Painted loading pictures below |
| Radio crate tracks and dance records | `resources/web/records/` | CC0, CC BY, CC BY-SA and public domain, per track | see Radio crate tracks and Records above |
| Talk show themes and effects (added 26 Dec 2026) | `resources/web/voice/themes/` | ours; eleven effects CC0 (Freesound) | see Talk show themes above |
| Open car (only with `?opencars=1`) | `resources/web/opencar/` | CC BY 4.0, Daniel Zhabotinsky | see Open car above |
| Open cars | `resources/web/cars6/` | CC BY 4.0, Daniel Zhabotinsky | see Open cars above |
| Captured body motion (CMU) | `resources/web/anim/*.bin` | CMU mocap terms (free for all uses) | see Body motion above |
| Baked DJ and talk-show voice clips (Kokoro-82M output, 8 MP3 banks plus `manifest.json`; from the next build also 13 talk-host banks plus `manifest-talk.json`) | `resources/web/voice/` | the model is Apache-2.0; the clips are audio rendered by them. eSpeak NG ran only on the machine that rendered them; its code is not in the clips or the installer. | see HD voices and Recorded talk hosts above |
| Brooklyn overview map layer (street centrelines `inkn-q76z`, borough boundaries `gthc-hcne`, neighbourhood label points `9nt8-h7nd`) and real-map street furniture | `resources/web/data/*.json` | NYC Open Data public datasets (credit: City of New York). The terms page was not re-read by NATIVE2; the rows above treat these datasets the same way. | https://opendata.cityofnewyork.us |

Not in the installer, fetched by the player's machine at run time (never bundled): the SoundCloud player, the live radio streams, the radio schedule API, and (opt-in "HD voices") kokoro-js with its eSpeak NG phonemizer from jsDelivr and the Kokoro model from Hugging Face. Where each comes from is listed in `docs/NATIVE.md`.

## Mods (24 Nov 2026)

The game ships NO third-party mod pack. Players load their own `.glb`, image, RenderWare `.dff` and `.txd` files from their own disk;
the files are parsed in the browser and kept only on that device (`docs/MODS.md`). The `.dff` and `.txd` readers (`src/mods/rw/`) were
written from the publicly documented chunk layouts; no third-party code is included. The worked example in `docs/examples/mod-example/`
refers to two CC0 assets already credited above (the Kenney sedan and the Poly Haven asphalt set).

## Open low-poly set, first intake (INTAKE, 24 Nov 2026; `src/assets/open/`, hosted and native builds only)

Cars, props and photo surfaces for the early-2000s low-poly look (`docs/swarm/art/LOWPOLY.md`). Every licence was read on the
item's own page on 24 Nov 2026; each folder has a `SOURCE.md` (page, author, licence line, what was changed). All items are
**CC0 1.0 Universal**: credit is given anyway. Converted by `scripts/dev/open-assets-build.mjs`; the typed list is
`src/assets/open/manifest.ts`. Note: the PSX Style Cars zip also holds sound effects; none were taken.

| Item | Kind | Licence | Credit | Folder |
|---|---|---|---|---|
| `psx-sedan` | car | CC0 | PSX Style Cars by GGBotNet (CC0), opengameart.org | `src/assets/open/psx-style-cars/psx-sedan/` |
| `psx-sedan4` | car | CC0 | PSX Style Cars by GGBotNet (CC0), opengameart.org | `src/assets/open/psx-style-cars/psx-sedan4/` |
| `psx-police` | car | CC0 | PSX Style Cars by GGBotNet (CC0), opengameart.org | `src/assets/open/psx-style-cars/psx-police/` |
| `psx-taxi` | car | CC0 | PSX Style Cars by GGBotNet (CC0), opengameart.org | `src/assets/open/psx-style-cars/psx-taxi/` |
| `psx-hatch` | car | CC0 | PSX Style Cars by GGBotNet (CC0), opengameart.org | `src/assets/open/psx-style-cars/psx-hatch/` |
| `psx-wagon` | car | CC0 | PSX Style Cars by GGBotNet (CC0), opengameart.org | `src/assets/open/psx-style-cars/psx-wagon/` |
| `psx-minivan` | car | CC0 | PSX Style Cars by GGBotNet (CC0), opengameart.org | `src/assets/open/psx-style-cars/psx-minivan/` |
| `psx-stepvan` | car | CC0 | PSX Style Cars by GGBotNet (CC0), opengameart.org | `src/assets/open/psx-style-cars/psx-stepvan/` |
| `kenney-sedan` | car | CC0 | Kenney (www.kenney.nl), CC0 | `src/assets/open/kenney/kenney-sedan/` |
| `kenney-taxi` | car | CC0 | Kenney (www.kenney.nl), CC0 | `src/assets/open/kenney/kenney-taxi/` |
| `kenney-police` | car | CC0 | Kenney (www.kenney.nl), CC0 | `src/assets/open/kenney/kenney-police/` |
| `kenney-suv` | car | CC0 | Kenney (www.kenney.nl), CC0 | `src/assets/open/kenney/kenney-suv/` |
| `kenney-van` | car | CC0 | Kenney (www.kenney.nl), CC0 | `src/assets/open/kenney/kenney-van/` |
| `kenney-delivery` | car | CC0 | Kenney (www.kenney.nl), CC0 | `src/assets/open/kenney/kenney-delivery/` |
| `kenney-hatch-sports` | car | CC0 | Kenney (www.kenney.nl), CC0 | `src/assets/open/kenney/kenney-hatch-sports/` |
| `kenney-garbage` | car | CC0 | Kenney (www.kenney.nl), CC0 | `src/assets/open/kenney/kenney-garbage/` |
| `oga-bus` | car | CC0 | 3D Vehicles Pack (CC0), opengameart.org/content/3d-vehicles-pack | `src/assets/open/oga-vehicles/oga-bus/` |
| `oga-pickup` | car | CC0 | 3D Vehicles Pack (CC0), opengameart.org/content/3d-vehicles-pack | `src/assets/open/oga-vehicles/oga-pickup/` |
| `kenney-skateboard` | prop | CC0 | Kenney (www.kenney.nl), CC0 | `src/assets/open/kenney/kenney-skateboard/` |
| `mb-hydrant` | prop | CC0 | Traffic Road Assets by MilkAndBanana (CC0), opengameart.org | `src/assets/open/milkandbanana/mb-hydrant/` |
| `mb-streetlight` | prop | CC0 | Traffic Road Assets by MilkAndBanana (CC0), opengameart.org | `src/assets/open/milkandbanana/mb-streetlight/` |
| `mb-manhole` | prop | CC0 | Traffic Road Assets by MilkAndBanana (CC0), opengameart.org | `src/assets/open/milkandbanana/mb-manhole/` |
| `mb-cone` | prop | CC0 | Traffic Road Assets by MilkAndBanana (CC0), opengameart.org | `src/assets/open/milkandbanana/mb-cone/` |
| `kenney-trafficlight` | prop | CC0 | Kenney (www.kenney.nl), CC0 | `src/assets/open/kenney/kenney-trafficlight/` |
| `kenney-dumpster` | prop | CC0 | Kenney (www.kenney.nl), CC0 | `src/assets/open/kenney/kenney-dumpster/` |
| `kenney-bin` | prop | CC0 | Kenney (www.kenney.nl), CC0 | `src/assets/open/kenney/kenney-bin/` |
| `oga-mailbox` | prop | CC0 | Low Poly Textured Mailbox by Braveo (CC0), opengameart.org | `src/assets/open/oga-mailbox/oga-mailbox/` |
| `asphalt-plain` | surface | CC0 | Asphalt Road Texture Free by ForKotLow (CC0), opengameart.org | `src/assets/open/oga-textures/asphalt-plain/` |
| `asphalt-cracked` | surface | CC0 | Poly Haven (polyhaven.com), CC0; artists named per item (Rob Tuytel) | `src/assets/open/polyhaven/asphalt-cracked/` |
| `sidewalk-slabs` | surface | CC0 | Poly Haven (polyhaven.com), CC0; artists named per item (Charlotte Baglioni) | `src/assets/open/polyhaven/sidewalk-slabs/` |
| `brick-mixed` | surface | CC0 | Poly Haven (polyhaven.com), CC0; artists named per item (Dimitrios Savva (photography), Dario Barresi (processing)) | `src/assets/open/polyhaven/brick-mixed/` |
| `brick-painted` | surface | CC0 | Poly Haven (polyhaven.com), CC0; artists named per item (Poly Haven artists) | `src/assets/open/polyhaven/brick-painted/` |
| `brownstone` | surface | CC0 | Poly Haven (polyhaven.com), CC0; artists named per item (Poly Haven artists) | `src/assets/open/polyhaven/brownstone/` |
| `limestone` | surface | CC0 | Poly Haven (polyhaven.com), CC0; artists named per item (Poly Haven artists) | `src/assets/open/polyhaven/limestone/` |
| `shutter` | surface | CC0 | Poly Haven (polyhaven.com), CC0; artists named per item (Charlotte Baglioni (photography), Dario Barresi (baking), Rico Cilliers (processing)) | `src/assets/open/polyhaven/shutter/` |
| `awning-canvas` | surface | CC0 | ambientCG (ambientcg.com), CC0 | `src/assets/open/ambientcg/awning-canvas/` |
| `awning-navy` | surface | CC0 | ambientCG (ambientcg.com), CC0 | `src/assets/open/ambientcg/awning-navy/` |
| `grate-storm` | surface | CC0 | ambientCG (ambientcg.com), CC0 | `src/assets/open/ambientcg/grate-storm/` |

### REALBLOCKS3 (16 Dec 2026): 11 more places in `landmarks4.ts` (avenue runs, Cinderwick Court, Gantry Junction Station)
Same sources as the fourth set above (NYC Open Data MapPLUTO and Building Footprints, terms of use); no photograph or image used; shop and place names invented.

## Street tree positions on the real map (TREES3, fetched 24 Dec 2026)

NYC Parks **Forestry Tree Points** (`hn5i-inap`), NYC Open Data, City of New York: the Parks Department's live tree inventory (it carries on from the 2015 Street Tree Census). Only position, trunk diameter and species of standing trees near a street are kept, in `public/data/real/trees.bin` (hosted and native builds only), written by `scripts/fetch-tree-points.mjs`. NYC Open Data terms of use (public data, credit kept). The leaf and bark textures of those trees are painted in code (`src/world/props/treeReal.ts`); no photograph or map image is used.

## Radio crate tracks (RADIO5, 24 Dec 2026)

Played by the radio while a station connects or without a network (`public/records/cr-*.mp3`, hosted and native builds). Changes made: level adjusted (-16 LUFS) and re-encoded to 96 kbit/s MP3; played with small tempo changes and cross-fades. The crate also plays the `dc-*` dance clips credited above. Licences read on each track's own page on 24 Dec 2026.

| file | title | author | source | licence |
|---|---|---|---|---|
| cr-busted-ac-unit.mp3 | Busted AC Unit | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/city-slacker/busted-ac-unit/ | CC0 1.0 https://creativecommons.org/publicdomain/zero/1.0/ |
| cr-bus-stop.mp3 | Bus Stop | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/city-slacker/bus-stop/ | CC0 1.0 https://creativecommons.org/publicdomain/zero/1.0/ |
| cr-hooptie-with-the-windows-down.mp3 | Hooptie With The Windows Down | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/city-slacker/hooptie-with-the-windows-down/ | CC0 1.0 https://creativecommons.org/publicdomain/zero/1.0/ |
| cr-bouncing.mp3 | Bouncing | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/power-pop/bouncing/ | CC0 1.0 https://creativecommons.org/publicdomain/zero/1.0/ |
| cr-funky-pop.mp3 | Funky Pop | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/power-pop/funky-pop/ | CC0 1.0 https://creativecommons.org/publicdomain/zero/1.0/ |
| cr-funky-chunk.mp3 | Funky Chunk | Kevin MacLeod (incompetech.com) | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500054 | CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| cr-disco-con-tutti.mp3 | Disco con Tutti | Kevin MacLeod (incompetech.com) | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1200091 | CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| cr-montego.mp3 | Montego | Kevin MacLeod (incompetech.com) | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100808 | CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| cr-wepa.mp3 | Wepa | Kevin MacLeod (incompetech.com) | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700020 | CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| cr-peppy-pepe.mp3 | Peppy Pepe | Kevin MacLeod (incompetech.com) | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100115 | CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |

## Loading pictures, realistic samples (LOADART3, 26 Dec 2026)

`docs/swarm/teams/sheets/loadart3-*.jpg`: renders made with Blender's Python wheel (`bpy` 5.3.1; the tool only, nothing of it is shipped),
painted over by our own script. Poses, lights, street, room, turntables and paint are ours. The people stand for nobody real.

| What | Source | Author | Licence |
|---|---|---|---|
| The three people (`Male_Adult_17`, `Male_Adult_12`, `Female_Party_02`), one printed mark painted out | https://github.com/microsoft/Microsoft-Rocketbox | Microsoft, "Copyright (c) 2020 Microsoft" | MIT (keep the notice with any copy of the models) |
| Car "Fairheaven LT '80 - Low poly model", badges and plates removed, repainted | https://sketchfab.com/3d-models/fairheaven-lt-80-low-poly-model-e2678da920cc4be68dbc193727919ffb | DanielZhabotinsky | Creative Commons Attribution 4.0 (CC BY 4.0) |
| Car "Conquer '89 Pickup - Low poly model", badges and plates removed, repainted | https://sketchfab.com/3d-models/conquer-89-pickup-low-poly-model-6c48c94be8974dc7a5932f697c0ba68f | DanielZhabotinsky | Creative Commons Attribution 4.0 (CC BY 4.0) |
| Car "Sigil '07 - Low poly model", badges and plates removed, repainted | https://sketchfab.com/3d-models/sigil-07-low-poly-model-22abe5284d4c4b55920b8462eb24a8c1 | DanielZhabotinsky | Creative Commons Attribution 4.0 (CC BY 4.0) |
| Car "Ace '11 - Low Poly model", badges and plates removed, repainted | https://sketchfab.com/3d-models/ace-11-low-poly-model-055ff8a21b8d4d279debca089e2fafcd | DanielZhabotinsky | Creative Commons Attribution 4.0 (CC BY 4.0) |
| Car "Exterminator '00 - Low poly model", badges and plates removed, repainted | https://sketchfab.com/3d-models/exterminator-00-low-poly-model-857f048c4bbb40b4be4fb0b765a52116 | DanielZhabotinsky | Creative Commons Attribution 4.0 (CC BY 4.0) |
| Surfaces: old_sandstone_02, red_sandstone_wall, red_brick, brick_wall_006, white_sandstone_blocks_02, concrete_pavement_02, asphalt_04 | https://polyhaven.com/a/<name> | Poly Haven authors, see each page | CC0 |
| Surface: WoodSiding009 | https://ambientcg.com/a/WoodSiding009 | ambientCG | CC0 |
| Sky light: venice_sunset | https://polyhaven.com/a/venice_sunset | Poly Haven, see the page | CC0 |

## Painted loading pictures (LOADART4, 26 Dec 2026; hosted and native builds)

`public/art/painted/*.webp`: rendered with Blender's Python wheel (`bpy` 5.3.1; the tool only, nothing of it is shipped) by the scripts in
`scripts/dev/loadart3/`, then painted over by our own script. Poses, lights, stoop, street, club door, neon, record bag and paint are ours.
The people are our own invented cast and stand for nobody real. No lettering anywhere.

| What | Source | Author | Licence |
|---|---|---|---|
| People `Male_Adult_04` (Pedro) and `Female_Adult_01` (Lana), clothes re-coloured, maker's print painted out | https://github.com/microsoft/Microsoft-Rocketbox | Microsoft, "Copyright (c) 2020 Microsoft" | MIT (notice carried in the in-game credits) |
| Cars (the DanielZhabotinsky models listed in the LOADART3 table above), badges and plates removed, repainted | as above | DanielZhabotinsky | CC BY 4.0 (attribution in the in-game credits) |
| Surfaces: old_sandstone_02, red_sandstone_wall, red_brick, brick_wall_006, white_sandstone_blocks_02, concrete_pavement_02, asphalt_04; sky light venice_sunset | https://polyhaven.com/a/<name> | Poly Haven authors, see each page | CC0 |

Added 27 Dec 2026 (LOADART6): `los`, `berserker` and `mcbibbims`, the same way (`p3_los.py`, `p4_berserker.py`, `p5_mcbibbims.py`, `cameo.py`).
People: Microsoft Rocketbox, MIT, "Copyright (c) 2020 Microsoft" (`Male_Adult_08`, `Male_Adult_10`, `Male_Adult_20`, `Delivery_Male_01`), repainted and
reshaped by our cameo bake code. The cart, the neon coyote (the game's own drawing), the record sleeves, the coat and hat, the signs and the flyer are
our own. Surfaces and one sky: Poly Haven, CC0 (as above); one car: DanielZhabotinsky, CC BY 4.0, badges and plates removed. Sign lettering: Anton
(SIL OFL, already in `public/fonts/`). No photo of any person is in any of them.

## Surface photographs (PHOTOTEX, 26 Dec 2026; `src/assets/textures/photo/`, hosted and native builds only)

Surface photographs by Carlos Franzetti, taken in Bedford-Stuyvesant, December 2026, used with his permission ("Yes I took them you can use them at will", 26 Dec). No photo is in the repository or any build:
each tile is rebuilt by `scripts/dev/phototex/make.py` from small patches of plain surface (brick faces, paint, render, paving), with no person, plate, face, name, number, poster, brand or graffiti, and no metadata.
Tiles: brickDeepRed, brickRedCharcoalBand, brickOldRed, brickOrange, brickSlateGlaze, brickPaleGlaze, brickPurpleWhiteJoint, paintRoseBrick, paintOxbloodBrick, stuccoCream, walkPlain, walkStone, asphaltOld, laneBusRed.
Added 1 Jan 2027 (PHOTOTEX2), from four more photographs of his (31 Dec: exposed-aggregate pavement, and brick painted white with thick mortar), made the same way:
walkAggregate, paintCreamBrick (whole painted bricks with their mortar, tinted to old cream), paintPeelBrick (paintCreamBrick with ragged patches showing brickOldRed).

## The arcade page (`arcade/`, 27 Dec 2026; a page of its own, not in the game's build)

Games PHONYIX and aasssMASTER: the owner's own, copied from his repositories unchanged (`arcade/games/`). Cabinet art and the room are painted by `arcade/src/art.ts`, the art from those games' own sprites.
Pedro: Microsoft Rocketbox (MIT, above). Fonts, licences beside them in `arcade/fonts/`: Bungee, Lilita One, Press Start 2P (OFL 1.1), Permanent Marker (Apache 2.0).
STAB: a game by Berk Doan, https://dubchords106.com/stab/. Its cabinet uses pictures taken from the running game, at his wish as the owner passed it on; the game itself is linked, not copied. Font: Barlow Condensed (OFL 1.1).

TADPOLE DASH and GET TERRY (added 31 Dec 2026): the owner's own games (`arcade/games/tadpole/`, `arcade/games/terry/`), made from his repositories by `scripts/dev/arcade-ports/`. Get Terry's head is a stand-in drawn by us, not the photograph his version carries. Tadpole Dash's bundle contains React and React DOM, scheduler, framer-motion, motion-dom, motion-utils (all MIT), lucide-react (ISC) and Tailwind CSS output (MIT); Get Terry has no library. Lettering: Press Start 2P (OFL 1.1).

LASERDISC ONE to FOUR: nothing is bundled, downloaded or re-hosted. They open YouTube's embedded player (youtube-nocookie.com) on four videos listed in the owner's LaserCade: "Dragon's Lair Full Playthrough" from the channel Hillside Games NC (`vgEJREf8PZU`) and "Space Ace - Full Playthrough" from DoctorBadvibes (`rlQrjjHW8Iw`). The films belong to their rights holders; we have not confirmed that either uploader may publish them. Cabinet art is ours (`arcade/src/art-more.ts`).
ARCADE4 (31 Dec) added "Road Blaster longplay (arcade game, 1985)" from the channel laffer35 (`ciMTAcqdh4o`) on LASERDISC THREE and "Cobra Command [Arcade Longplay] (1984) Data East {M.A.C.H. 3 hardware}" from the channel hirudov (`0j9xL5NxkYg`) on FOUR, from the same list. None of the four uploaders is shown to be the rights holder: their right to upload is NOT confirmed.
Los Fiesta and Berserker Berkshire (added 27 Dec 2026): bodies and heads from Microsoft Rocketbox `Male_Adult_10`, `Male_Adult_20` and `Male_Adult_08` (MIT, above), repainted and reshaped by our code; hair, marks and the cart are our own.

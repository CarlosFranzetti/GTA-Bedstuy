# PICÓ: the arc (second draft)

Status: second draft, 24 Dec 2026, lane STORY (Nadia Okafor), over the first draft of 24 Nov (WRITER seat). Reads with `REVIEW.md`
(why it changed), `BIBLE.md` (cast, limits, tone: unchanged where this page is silent), `SIDE.md` (numbers) and `COMEDY.md` (the bar).
Where this page and BIBLE.md disagree about a PLACE or about Kyle and Whit, this page is newer. The limits in BIBLE sections 2
and 7 are not touched. Nothing here has been played: the story is switched off in code.

Mission ids are unchanged (`pico-<slug>`); the eight Act 1 ids are in `src/game/missions/content/pedro/act1.ts`. Venue ids are
unchanged. No name on this page has been checked against real businesses or people (list at the end).

## 1. The story in ten lines

1. Pedro Martinez, 31, from Barranquilla, sleeps on his cousin's couch in Pistachio Arms and carries sofas for a living.
2. On the roof, bolted to the parapet, is the one thing he kept from his uncle's street sound system: a horn. It does not work.
3. He wants it to play one Sunday on his own street. He will not say so, because it sounds like a child's wish and he owes rent.
4. So he says he wants a residency, and lets a promoter, a bar and a delivery app each rent a piece of him.
5. Every job sends him to another part of the neighbourhood, and every part of it has a piece the horn needs.
6. Kyle Strand, who bought the lofts across the street, files for the same street on the same Sunday, with wristbands.
7. Kyle does not want the money. He wants to be invited. He has never been to a party he did not pay for.
8. Lana, who can price anything, and Adele, who works while the city sleeps, each take the story where Pedro cannot go.
9. The block gets one vote, in a school hall at night, on who owns a Sunday.
10. Then a sound system made of a church's columns, a pipe shop's frame, a hospital's generator and a dead man's horn is switched on.

## 2. Who wants what (COMEDY rule 1, for every scene these people are in)

| Who | Wants, and cannot say | Blind spot | Loses control by | The gag that must MOVE |
|---|---|---|---|---|
| Pedro | the horn to play on Kosciuszko Street; says "a residency" | thinks yes is generosity; it is fear of asking | going formal: "With respect" | "Just to look" (records, then a van, then a pistol on a seat) |
| Stavros | one more great room; hides that Kyle owns his speakers and his house | thinks a promise is a payment | dropping "beautiful": when he tells the truth he has no adjectives | "next month" becomes a date only once, and it costs him |
| Lana | her own name over a door; hides that she has never been thanked and keeps a list | prices people the way she prices coats | saying a number out loud that is too low: her own worth | the list (who owes her), read out in Act 3 |
| Adele | one whole day awake in daylight; hides that she is the tired one | treats her own life as the patient who can wait | laughing in triage voice | she is offered a seat in every scene and never sits until the last one |
| Akira | to keep the gym without asking anyone for money | thinks refusing help is strength; three months behind | talking a lot | "Pockets": in Act 3 he takes his hands out |
| Clem | his sign left alone and his name spelled right | will not be helped even when it is only friendship | humming a bass line instead of answering | the credit: Ashy, then Ashby, then top of the bill |
| Kyle | to be invited; says "community" | thinks paying is taking part | being given something for free: he cannot hold it | the wristband: he wears his own, and nobody checks it |
| Whit | to be bought out by Kyle and never see a van again | thinks a new word makes a new thing; frightened of his own couriers | using a plain noun | he has never made a delivery; in Act 3 he has to |
| Yesenia | Pedro off the couch and still in the building | thinks an invoice is not love | Spanish, fast | the envelope, relabelled each act |

Rules for this story's voices, on top of COMEDY.md: nobody but Ms. Viola may give advice, and hers is wrong. "In Barranquilla"
is said three times in the whole game. One aphorism an act. Somebody is cut off once a page.

## 3. The districts (the writer's grouping of the real map; not ids in code)

Nine districts, each with the named places that exist in `src/world/landmarks/` (x east, z south, metres from the home corner).
Every district carries at least one story mission, one side job, and one PIECE of the sound system that the finale shows and counts.
A piece is a flag (`pico.piece.<name>`) set by the mission or job named; no new system.

| # | District | Places that exist in code | Story missions here | Side job (repeatable unless said) | The piece |
|---|---|---|---|---|---|
| 1 | **The Block** (0, 0): Kosciuszko, Throop, DeKalb | Pistachio Arms and roof, Pretzel Pipe Shop, Bobbin & Thimble Lofts, Honeycomb Residence, Tallowmere Tower, Sparrowhawk school hall and yard, Mossbell Christian Fellowship, DeKale Market, Petiski Brasiski, Handy Kush Tush, Bravado Market, the DeKalb rows | A1-1, A1-7, A2-1, A2-2, A3-1, A3-4, A3-6, A3-8 | **Dispatch** (New New Wok delivery nights); **Price Match** (Bravado against DeKale, one-off) | the horn (roof), the frame (pipe shop), the columns (church) |
| 2 | **Thistledown** (west, -250 to -1200) | Thistledown Park, Merrow Pool, Fiddlehead Garden, Pennywhistle Row, The Crusty Rocko, Hollowell Arcade, the subway stairs | A1-3, A1-5, A1-7, A3-3 | **Double Six** (dominoes with Hollis: a bet game); the vintage van (resale zone `park`) | the bass (Clem's, from the pawn window in Hollowell Arcade) |
| 3 | **St. Osric's** (southwest) | St. Osric's Church (Second Act Thrift), Engine 901 Firehouse, Tamsin Corner, Wrenfield Parade, Cinderwick Court, The Tamarind Flats, Copperline Parade | A1-5, A2-1, A2-6 | **Engine Company Chili** (a gig for firefighters: soul and rock, one siren and the room empties); the church van haul for the thrift | chairs and tables (the church's, lent by the volunteers) |
| 4 | **Redmoor** (south) | Redmoor Armory, The Milk Run (moved here), Marrowgate Church, Lowmoor Branch Library, Juniper Row, Plumtree Row, Dogwood Row | A2-4, A3-5 | The Milk Run sets (SIDE 1); **Overdue** (find five records for the library's listening corner, one-off) | the amplifier (armory surplus sale, bought or won) |
| 5 | **Gantry Junction** (east, under the elevated line) | Gantry Junction Station, Sabor a Lunes (moved here), Cedarvane Church, Tillery Branch Library, Hawkridge Row | A1-2, A2-4 | Monday residency (SIDE 1); **Dollar Van** (Junior's route: pick up and set down adult riders, gently) | the mirror ball with the crack (Rafa lends it; the el made the crack) |
| 6 | **Alder** (far east) | The Alder Theatre, Stavros's sound yard (moved here), Bellweather Methodist Church, Wrenfield Church | A1-3, A2-7, A3-7 | **Load-Out** (4 a.m. speaker hauls for Stavros, fragile, paid two thirds) | the bins (Stavros's last speakers, or none: his choice in A3-7) |
| 7 | **Ironside** (northeast) | Ironside Station House, Plush's van lot (moved here), Cobbleford Row, Calle Verde Park, Ashgrove Medical Center, Gablewood Row, Paintbox Row | A2-1, A2-5, A2-8, A3-2 | **Pound** (get a towed vehicle out: pay, argue with a form, or come back at shift change); Calle Verde Sunday picnic gig | the paint (the mural painter of Paintbox Row) |
| 8 | **Wexcombe** (north) | Wexcombe Medical Center, Second Wind Boxing Club, Fenwick Post Office, Underhill Arcade, Hobart Brewhouse, Gaslight Arcade (Tincture & Ledger moved here), Quillfeather Parade, Caldwell Towers | A1-6, A2-3, A2-4, A2-5 | the gym (SIDE 5); Night Shift flyers; **Quiz Night** (a brewery gig where the room wants to hear itself: keep the meter LOW) | the generator (the hospital's retired stock, signed out by Adele) |
| 9 | **The Yards** (far north and northwest: Flushing, Wallabout) | Mothhouse (moved here), Clem's Corner, Bluebird Movers, Ridgeway Sanitation Garage, Harrowgate Armory, Larkspur Houses, Saltmarsh Park, Tamsin's Pizza Yard, Millstone Arcade | A1-3, A1-4, A1-8, A2-8, A3-5 | Moving jobs (SIDE 7); **Curb Alert** (bulk-trash night: reach the cabinet on the kerb before the sanitation truck does: a race) | the sub cabinets (off the kerb) |

Schools other than Sparrowhawk's hall at night, and every playground, are never a mission place. No mission spawns or needs a
child or teenager; mission areas for selling, fights, bars, dates and gunfire keep the existing rule (no minor within 30 m of a
door, none offered a flyer, none a target).

### The home block, place by place (so these places matter)

- **Pistachio Arms** (the hero building; no house number, and nobody real lives in it). Yesenia's flat is on the third floor; the couch
  is Pedro's home and save point. **The roof**: Wilfrido's horn on the parapet, facing the street; Tito's coop (moved from "411";
  ask the lead whether the old Air Rights missions mind); a folding chair. Pemberton's notice on the roof door: "ROOF ACCESS IS AN
  AMENITY. $40 A MONTH. ENQUIRE VIA PORTAL." The roof is where each act opens and where the finale's horn is switched on.
- **Bobbin & Thimble Lofts** (across the street). Kyle bought it. The floor added on top is his "community room"; from Pedro's roof
  you look straight into it. The two roofs are the story's two ends of one argument.
- **Pretzel Pipe Shop** (Sal and Connie, from COMEDY.md: he describes, she knows; no pretzels). The last working shop on the
  block; the lease ends this year and Kyle calls it "Phase Two". They bend the Huracán's frame from scaffold pipe. If the Sunday
  goes to the block, the board's letter saves the lease.
- **Sparrowhawk's hall and yard**. Only ever at night or on the Sunday, school closed, adults only: the community board meets in
  the hall (A3-4, Chair Tate, Mr. Alvin); the yard's gate is the far end of the street closure and its outdoor socket is on the
  custodian's key (Mr. Earl Dixon, 60, NEW, wants his floor left the way he waxed it).
- **Mossbell Christian Fellowship**, the church on Throop (Reverend Tillman, from COMEDY.md: wants a full kitchen, hides his
  temper, returns what people leave behind). The basement holds two grey column speakers from 1974 that have only ever carried
  sermons. His price is a Sunday lunch set for forty elders who will not be rushed (A3-1). Kyle has offered him a new roof.
- **Bravado Market** (Octavio Figueroa: runs a supermarket as a duel, honest about avocados) and **DeKale Market** (Posy
  Hale-Whitmer, 33, NEW, calls shoppers "eaters", has a chalkboard) face each other across DeKalb and both think the block party
  is theirs to feed. Price Match: drive Bravado's van against DeKale's cargo bike on six doorstep orders (`race`), or ride for
  DeKale; whoever you beat sends the ice anyway and pretends it was a different market.
- **Petiski Brasiski** (Neide: nobody has ever bought one of anything). The date stop in A1-7; the food for Night Shift in A2-4
  (four hundred pão de queijo that must arrive hot: fragile cargo, a timer); the finale's table.
- **Handy Kush Tush** is the story's licensed dispensary: it REPLACES "Mellowdrama" everywhere (venue id `dispensary` keeps its id;
  the door moves 170 m to the landmark's shopfront). Corinne Batts manages it. **Cornell** (COMEDY.md: twenty-two years outside,
  now inside with a lanyard and dental) works the floor and is the story's conscience on selling, because he did Pedro's job on
  this corner for two decades and it is now aisle two. He never lectures. He eats his lunch and watches.
- **New New Wok** (NEW; the takeout on DeKalb; sign: "NEW NEW WOK. UNDER OLD MANAGEMENT."). Winnie Tsang, 58, has run the counter,
  the phone and three delivery riders since 1994 and knows what every door on the block eats and when. She is what Whit pretends
  to be: last-mile, with names. Plush is taking her night orders. Her riders are adults; her nephew does the books from Queens,
  by phone, loudly. Dispatch (side job): her orders, her route, her voice in your ear. In Act 3 the Huracán's flyer goes out
  stapled to every bag, which is how the block has always been told things.
- **Kosciusz-K-O-Mat** (EXISTING; Doña Marisol; "The future is damp."). Lana's alterations bench; the Huracán's banner is sewn
  here; and A2-8 opens here, because a wash cycle is thirty-eight minutes and nobody leaves before their clothes do.

### Venue moves this arc asks for (for the VENUES seat; ids and interiors unchanged, only the `real` door in `venues.ts`)

`club` Mothhouse to the Yards (the bible always said the industrial edge); `bar-dance` Sabor a Lunes to Gantry Junction, under the
line; `bar-lounge` Tincture & Ledger to Gaslight Arcade; `afterhours` The Milk Run behind Redmoor Armory; `dispensary` to the
Handy Kush Tush shopfront; `bar-dive` Glenda's and `gym` Second Wind stay. Stavros's sound yard behind the Alder Theatre; Plush's
van lot two blocks from Ironside Station House (Sgt. Kowalski can see it from her desk, which is the joke); Bluebird Movers by
Ridgeway Sanitation. Until the doors move, every mission still works: it is only shorter.

## 4. Small systems (what the pages use)

The five from the first draft stand (flyers, thrift rack, guest list, crowd meter, reply picker), all built. This draft adds
only things made from kinds that exist in `src/game/missions/types.ts`:

1. **Pieces**: nine flags and a board on the phone (a drawing of the rig that fills in). The finale's start meter reads them.
2. **Riders**: an adult who "gets in" is an item on a `pickUp` and a `deliver`, with the mission's `fragile` set to "passengers"
   (the type's own comment allows it). Nobody is shown in the seat until someone builds that.
3. **Gentle driving**: `holdSpeedBelow` past a patrol car ("drive like candles").
4. **The room meter** of ACT2-03, reused for the hearing (A3-4): the meter is the board, not one person.
5. **Armed men** (A2-8, A3-6): people who shoot back do NOT exist in `src/game/combat` today. STORY2.md sizes it. Each page
   that asks for it also has a version that works without.

## 5. Act 1: Just to Look (Pedro)

The act's question: what will he rent of himself to get a hundred dollars? It now opens on the roof and ends with the horn's price.

| # | id | Title | District | What you do | The turn or choice | Changes |
|---|---|---|---|---|---|---|
| 1 | `pico-rent-money` | Rent Money | Block | NEW first step: on the roof, press F on the horn (nothing; a pigeon). Then as written: the envelope, THE WAX MUSEUM, two records, the sleeve | spend the rent (the player does it) | `pico.sleeveCredit`; Rafa's number. Page kept; add the roof step and Pemberton's notice |
| 2 | `pico-lunes-night` | Lunes Night | Gantry | the first real drive: records across the map (fragile), then the Monday set; trains overhead shake the meter every 50 s (+ or - 3 by what is playing) | play theirs or yours | $90; Monday residency; the mirror ball promised |
| 3 | `pico-paper-the-walls` | Paper the Walls | Thistledown, Wexcombe, Yards | flyers on Pennywhistle Row and Quillfeather Parade; posters; a poster on a non-board wall near the station house gets a witness: Act 1's first heat (lose it or eat it) | the last board is a man's sign | $60, two thirds paid |
| 4 | `pico-clems-corner` | Clem's Corner | Yards | as written: talk down, walk or fight | all three real | `pico.clem.*`. Page kept word for word |
| 5 | `pico-size-medium` | Size Medium, Vintage | St. Osric's, Thistledown, Wexcombe | as written, across three districts; Lana prices Pedro's jacket, then Pedro | sell in the wrong postcode | rent paid; Lana |
| 6 | `pico-second-wind` | Second Wind | Wexcombe | REWRITTEN (`missions/ACT1-06`): fill Akira's gym before a scout arrives (riders, a clock), then lose a round well | take the scout's money or not; the plan works, which is the bad news | gym; `pico.formwork.*` |
| 7 | `pico-not-a-date` | Coffee, Not a Date | Block, Thistledown | as written; the walk now passes Petiski Brasiski (Neide will not sell one: +10 mood for carrying twelve) | who; and the door at the end | `pico.date.*` |
| 8 | `pico-warm-up-slot` | Warm-Up Slot | Yards | as written; NEW last beat: on the roof at 3 a.m. with $50. Across the street the new floor of the lofts is lit; a man alone, practising a toast. Diaz & Confused quoted $400 to fix the horn | Whit's text | `pico.plush.offered`; the $400 is Act 2's hook |

## 6. Act 2: Some of the Box Is Candles (Pedro, then Lana and Adele)

The act's question: who sees you? Each mission is about being seen or not: by police, by a friend, by a room, by the man upstairs.

| # | id | Title | District | What you do | The turn or choice | Changes |
|---|---|---|---|---|---|---|
| 1 | `pico-last-mile` | Last-Mile Wellness | Block, St. Osric's, Ironside, Alder | REWRITTEN (`missions/ACT2-01`): Whit pitches on the pavement outside Handy Kush Tush while Cornell eats lunch; three doors in three far districts in a van that reports you | wait or go at the patrol; the third door is Stavros in a bathrobe | $220; `pico.plush.courier`; `pico.stavros.seen` |
| 2 | `pico-door-policy` | Door Policy | St. Osric's, Block, Yards | as written (thrift, the K-O-Mat, the door) | who gets in; she sees the fleece | Lana playable |
| 3 | `pico-pockets` | Pockets | Wexcombe | as written. One change: Kyle is not rude for sport. He has rehearsed a toast, nobody asked him to give it, and Pedro is who he takes it out on | talk, walk, fight | `pico.kyle.*` |
| 4 | `pico-night-shift` | Night Shift | Wexcombe, Gantry, Ironside, Block, Redmoor | as written, now a five-district morning: the ward, flyers to night workers, four hundred pão de queijo from Neide kept hot across the map, the party | the fee; who Adele sits with (she does not sit) | Adele playable; `pico.piece.generator` promised |
| 5 | `pico-shutter-down` | Shutter Down | Ironside, Wexcombe | as written; the van's telemetry (A2-1) is why the stake-out knows the route | skip the door or not | `pico.akira.knows` |
| 6 | `pico-flip-week` | Flip Week | St. Osric's, Block | as written, with one FIX: Whit does not show the ledger for a key press. Lana prices his coat wrong on purpose, three times, until he proves what MOTH is "really worth" by showing who gets paid in it. The player picks each wrong price | cash or the ledger | `pico.lana.moth` |
| 7 | `pico-personal-guarantee` | Personal Guarantee | Yards, Alder | REWRITTEN (`missions/ACT2-07`): a 4 a.m. load-out that is a theft; a race across the map to the dead theatre; you read the paper yourself; Kyle names your street | hide them, return them, or take the small one | `pico.stavros.truth`; `pico.kyle.filed` |
| 8 | `pico-exit-interview` | Exit Interview | Block, Ironside, Yards | as written, with a NEW opening: the "interview" is called at the K-O-Mat, during a wash, in front of Doña Marisol, who allows no fighting before the dryer. Thirty-eight minutes on the dial; the reply picker is the cycle. Then the lot. The river option becomes the hopper of a truck at Ridgeway Sanitation | hand in, dump, or sell | `pico.exit.*`; Act 3 |

## 7. Act 3: One Sunday (all three). Full pages: `missions/ACT3-01` to `ACT3-08`

The act's question: who do you ask? Pedro has to ASK for every piece. Missions 1 to 5 can be played in any order after 1.

| # | id | Title | Who | District | What you do | The turn or choice | Requires |
|---|---|---|---|---|---|---|---|
| 1 | `pico-parts` | Parts for a Hurricane | Pedro | Block, Yards | Sal and Connie bend the frame; the church's columns cost a Sunday lunch set for forty elders; a bulk-night race for the sub cabinets | Kyle has offered the church a roof: the Reverend asks what you would do | A2-8 |
| 2 | `pico-paint-job` | Paint Job | Lana | Ironside, Block | find the painter of Paintbox Row; she is already painting Kyle's "heritage wall" on the lofts | get the hurricane into the mural Kyle is paying for, or pay her from the shop fund | 1 |
| 3 | `pico-brooklyn-lights` | Brooklyn Lights | Pedro | Thistledown, Ironside | Hollis, dominoes, the pawn window; Whit bought Clem's bass that morning as "decor" | take it from the van, buy it back, or ask for it (asking works, and costs Clem a little) | 1 |
| 4 | `pico-permit` | Permit to Dance | Adele | Block | twelve signatures door to door; then the hearing in the school hall at night | who speaks for the block; and whether Kyle is allowed to finish | 1 |
| 5 | `pico-fight-night` | Fight Night | Pedro | Yards, Redmoor | the card at Harrowgate Armory; Pedro plays the walk-outs, then has to fight | the dive pays for the amplifier | 1 |
| 6 | `pico-investor-relations` | Investor Relations | Lana, Pedro | Block | Kyle's open house on the lofts' top floor, facing Pedro's roof | the room, the roof, or the shop he offers her | 2, 4 |
| 7 | `pico-stavros-chooses` | Stavros Chooses | Pedro | Alder to Block | the speakers on the stage of the dead theatre; a convoy home | HE chooses, by how you treated him; you choose whether to accept | 6 |
| 8 | `pico-huracan` | El Huracán | all three | Block | the power is cut at noon; every piece and every district you helped turns up with a cable | three endings by what you asked for | 3, 4, 5, 7 |

## 8. Endings (by flags; the finale page has the lines)

- **The Block's Sunday**: the permit won, Clem on bass, Stavros's bins or the church's columns carrying it. The horn plays. Kyle is
  handed a plate by Neide, free, and does not know where to put his hands. The Huracán plays the last Sunday of every month.
- **Wristbands**: the permit lost and never repaired, or Lana took the shop, or the last box was sold. The party happens inside
  Kyle's barriers; Pedro plays it and is paid well; the horn is on the roof, pointed at it, switched off. Clem's text.
- **Small Hours**: the block wins and somebody is missing. If Adele's trust is zero she works the Sunday. If Clem was fought and
  never asked, the bass part is played by nobody and everyone can hear where it should be.

## 9. Love lines (unchanged from the first draft, with places)

Margo (A1-7; Act 2 she is behind the bar in A2-3 if dated; Act 3 she runs the finale's bar from Glenda's ice). Remy (A1-7; quits
Mothhouse in Act 2; tunes the rig on the roof in A3-8). Lana says no once, then "ask me after the Sunday". Adele: breakfast at
Petiski Brasiski after Night Shift, Act 3 only; Neide brings twelve of everything. Teodor for Lana, Junior for Adele, as before.

## 10. What is written in full

- Kept pages (first draft): ACT1-01, 02, 03, 04, 05, 07, 08; ACT2-02, 03, 04, 05, 06, 08, with the amendments in the tables above.
  Where a kept page says "Mellowdrama", read Handy Kush Tush; where it says "In Barranquilla", cut all but the three best.
- Rewritten in this draft: ACT1-06, ACT2-01, ACT2-07.
- New in this draft: ACT3-01 to ACT3-08, all full pages.
- Loading-screen scenes: `POSTERS.md`. Build order and gaps: `docs/swarm/tasks/STORY2.md`.

## 11. Names added by this draft (none checked)

New New Wok; Winnie Tsang; Posy Hale-Whitmer; Earl Dixon; the district labels (Thistledown, St. Osric's, Redmoor, Gantry
Junction, Alder, Ironside, Wexcombe, The Yards: taken from landmark names already in the game); side jobs Dispatch, Price Match,
Double Six, Engine Company Chili, Overdue, Dollar Van, Load-Out, Pound, Quiz Night, Curb Alert; FORMWORK's "Brand Athlete";
"Mothhouse Open Air". Used from COMEDY.md and the existing cast, already in the game or on air: Sal and Connie, Reverend Tillman,
Octavio Figueroa, Neide, Cornell, Chair Tate, Mr. Alvin, Auntie G, Rivka, Tito, Sgt. Kowalski, Doña Marisol, Diaz & Confused.

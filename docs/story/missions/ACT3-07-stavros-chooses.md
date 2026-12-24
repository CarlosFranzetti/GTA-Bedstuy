# ACT3-07 Stavros Chooses (`pico-stavros-chooses`)

First full page, 24 Dec 2026 (lane STORY).

Who: Pedro (Stavros rides with him). Where: the stage of The Alder Theatre (Alder), then 2.6 km west to Kosciuszko Street (the
Block), or north to Tincture & Ledger in Gaslight Arcade (Wexcombe). Hours: 02:00 to 06:00, the night before the Sunday.
Requires: `pico-investor-relations`. Giver: Stavros, by phone: "Come to the theatre. Bring the key I gave you. Or don't, I
have another." Act 3.

## The scene

Six speakers stand on the dark stage where Stavros threw his first party. Five are Kyle's on paper and one, the small one, was
always his. (If Pedro took them back in ACT2-07, Kyle had them trucked here himself for "phase two storage", which Stavros
finds very funny.) In a pocket Stavros has an offer from Kyle's lawyers: return the system by nine tomorrow and the guarantee
is cancelled. In front of him is a man who needs a bottom end by noon.

In Act 2 he asked Pedro to choose for him, and Pedro refused. Tonight Stavros chooses. What he chooses was decided by how he
was treated, and the player cannot pick it. The player's choice comes after.

What each wants and cannot say. Stavros: to be told he was a good promoter once. Pedro: the speakers. Both know it.

## What Stavros chooses (computed; shown to the player only as what he says)

Count one for each: `pico.stavros.asked` (the bathrobe question), `pico.stavros.small` or `pico.stavros.returned` (Pedro did
not make him a thief), `pico.kyle.terms` or `pico.stavros.free` (the guarantee is already gone), the money he owed collected
without a fight (SIDE 2), `pico.permit.won`. Two or more: **he lends them**. Fewer: **he says he is selling**.

## Objectives (play terms)

1. The stage (`goTo` the stage door; `talkTo` Stavros; he is sitting on the small one).
2. He chooses (`scene: stavros-chooses`, his lines, then the player's one reply).
3. By outcome:
   - **Lent and accepted** (`pico.bins.lent`): load six (`collect`, on foot, item `case`), then a convoy home: `race`, rival
     `Seamless Relocations` (two men Kyle's lawyers sent with a box truck to collect at dawn; they have seen yours leave),
     2.6 km, `cargo: true`, `fragile` "the system", hp 5. Arrive first and the street's own cars close behind you.
   - **Lent and refused** (`pico.bins.refused`: "Take the deal. Keep your house."): drive him to Gaslight Arcade (`goTo`); he
     signs at the vault door; the Huracán runs on the church's columns alone. He gives you the small one on the pavement.
   - **Selling, and asked** (`pico.bins.asked`): one reply, a plain ask. It works only with `pico.stavros.asked` or
     `pico.stavros.small` set (he has been asked something true before, or has given once). Then as "lent and accepted".
   - **Selling, and let go** (`pico.bins.sold`): the drive to Gaslight Arcade. No small one.
4. Kosciuszko Street, before light (`deliver` at the pipe shop's frame, if there are speakers; `interact` "F  One test").

## Fail states

- `cargoBroken`: "Stavros: Thirty years. A pothole. ...No. Again. We go again." (retry from the stage door)
- Lose the race: the box truck is across the street when you arrive. "Mover: Morning. We've got paper for six cabinets. Is that
  them? That's them." (retry from the stage door; the movers leave ten seconds later next time)
- Wanted level 2 on arrival at the Block: "Stavros: Not to the street! Not with lights behind us!" (lose them first)

## Rewards

- One `pico.bins.*`. `pico.piece.bins` on lent or asked (full), on "refused" at half (the small one), none on sold.
- Stavros at the finale on every outcome but "sold".
- Toast (lent): "Six speakers, one street, no adjectives."
- Toast (refused): "He kept his house. You kept the small one. It has the best voice."
- Toast (sold): "Signed at a vault door, at five in the morning. The pen was Kyle's."

## Dialogue

Step 1, the stage (one work light on a stand; dust; Stavros on the small case with a paper cup):

- Stavros: Ninety-four. That wall was speakers. Borrowed. I told the owner it was a christening.
- Pedro: How many came?
- Stavros: Eleven hundred. To a christening. He never asked whose.
- Stavros: I have a letter. If these are at the club by nine, I am free. House, everything.
- Pedro: And if they are on my street at noon.
- Stavros: Then I'm a man with a mortgage and a very good Sunday.

Step 2, he chooses.

If he lends:

- Stavros: I've decided. Don't say anything, I'll lose it.
- Stavros: I've promised people rooms for thirty years. I never once owned the room. I'm not going to own this one either.
- Stavros: Take them. All six. I'll drive the second truck. I don't have a second truck. I'll sit in yours.
- Reply:
  - 1 "Get in." (accepted) → Stavros: Lift with the legs. I'm going to watch.
  - 2 "No. Take the deal. Keep your house." (refused) →
    - Stavros: Pedro.
    - Pedro: You have a wife who thinks it is a normal mortgage. Make it one.
    - Stavros: You need a bottom end.
    - Pedro: I have a church. Sign the paper.
    - Stavros: ...Nobody has ever turned down my speakers.

If he says he is selling:

- Stavros: I'm taking them back. I'm sorry. I'm fifty-two and I'd like to keep the house.
- Stavros: You told me to choose something. This is something.
- Reply:
  - 1 "Okay." (let go) → Stavros: That's all? You're not going to—
    - Pedro: [over] You chose. I asked you to. I will drive you.
  - 2 "I am asking you. Lend them to me. One Sunday." (asked)
    - (works) Stavros: ...You asked me a true thing once. In a yard. I've thought about it every night since.
      - Stavros: One Sunday. Then I go to Kyle with my hat in my hand and whatever's left.
    - (does not work) Stavros: Everybody asks, Pedro. That's my whole business. People asking. Get the truck.

Step 3, the convoy (in the cab; the box truck in the mirror):

- Stavros: That's a removals truck.
- Pedro: I know what it is. I work for one.
- Stavros: Can you lose a removals truck?
- Pedro: Stavros. I AM a removals truck.
- (under the elevated line) Stavros: Left. No, the left you'd deny later.
- (a hard impact) Stavros: The small—
- Pedro: [over] The small one is fine.
- (arriving; Sal's van, Octavio's delivery van and Junior's dollar van pull across the end of Kosciuszko behind them)
- Mover: (at the barrier of vans, to nobody) ...We'll come back Monday.

The drive to Gaslight Arcade (refused, or sold):

- Stavros: The vault door. He wants me to sign at the vault door. He thinks it's funny.
- Pedro: Is it?
- Stavros: A little.
- (refused; on the pavement, after) Stavros: Wait. Item thirty-one. Value zero. (He lifts the small one out himself, with his
  back.) Don't help me. I want to have carried one.

Step 4, the street, grey light. The frame stands outside the pipe shop. The first cabinet goes in. Pedro switches it on with
one record and no horn: just the low end, at a level that does not wake anyone. A car alarm two blocks off answers and stops.

- (Stavros, alone at the kerb, hands at his sides. He listens for four bars.)
- Stavros: ...Beautiful.
- Pedro: You said the word.
- Stavros: I've been saving it.

(On "refused", the test is the small one alone, and the same two lines. On "sold" there is no step 4: Pedro drives home with
an empty truck, parks, and looks at the frame. "Pedro: Two columns and a horn. Okay. Then two columns and a horn.")

## Barks (dawn; all adults)

- Regular (a street sweeper driver): Speakers at the dock, speakers at the theatre, now speakers at the pipe place. I follow
  this like a serial.
- Sal: (in a dressing gown, from the shop door) Is that it? Con! It's standing up! It's standing on our pipe!

## Notes for MISSIONS

- All built kinds: `talkTo`, `scene`, `collect`, `race`, `deliver`, `interact`, `goTo`. The barrier of vans is three parked
  vehicles spawned across the street's end on arrival.
- The choice Stavros makes is a count of flags; log the count in the debug overlay so a tester can see why.
- The four bars in step 4 are the first time the rig is heard: an original loop, low end only.

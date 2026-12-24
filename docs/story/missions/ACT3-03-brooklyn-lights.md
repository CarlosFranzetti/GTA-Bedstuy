# ACT3-03 Brooklyn Lights (`pico-brooklyn-lights`)

First full page, 24 Dec 2026 (lane STORY).

Who: Pedro. Where: Clem's Corner (the Yards), the dominoes table in Thistledown Park and the pawn window in Hollowell Arcade
(Thistledown), Plush's van lot (Ironside). Hours: 14:00 to 02:00. Requires: `pico-parts`. Giver: Pedro's own phone note
("No bass."). Act 3.

## The scene

A sound system with no bass is a horn and an apology. The best bass player Pedro has ever met sits on a crate four kilometres
from his roof, and has not played in six years. How this begins depends on Act 1.

What each wants and cannot say. Clem: to be asked as a musician, not helped as a case. Hollis, at the dominoes: an opponent
who is trying. Whit, who turns out to own the bass: something real in a room he is decorating.

The turn: the bass was in a pawn window for six years. Whit bought it this morning. It is "decor".

## Objectives (play terms)

0. Only with `pico.clem.fought` or `pico.clem.walked`: buy two coffees at Troop Deli (`pay` $4), go to the corner, and sit on
   the crate (`stakeout`, 30 s, slack 0). There is no reply picker. Pressing any talk key restarts the 30 seconds.
1. Ask Clem (`scene: clem-ask`, two rounds). He says no, and says where the bass is not.
2. Hollis, in the park (`scene: double-six`, three rounds of dominoes as a reply picker: each round shows three tiles; one is
   the strong play). Hollis tells you where the bass is only if you beat him or lose trying: throw a round and he knows.
3. The pawn window, Hollowell Arcade (`goTo`, `talkTo` the broker). Sold, 9:40 this morning, to "Mothhouse Open Air LLC".
4. The fork (three rings on the map).
   - **Take it** (`pico.bass.took`): the van lot at night. `stakeout` 20 s to learn the lead's round, `pickUp` from the back
     of van four, `escapeRadius` 200 m. The lot is in sight of the station house: seen means two stars (`loseWanted`).
   - **Buy it** (`pico.bass.bought`): Whit, at a table outside Handy Kush Tush. He paid $150. He wants $900 (`pay`).
   - **Ask for it** (`pico.bass.asked`): the same table (`scene: whit-ask`, one round). It works. It costs something else.
5. Bring it to the corner (`deliver`, `fragile` "a 1974 bass", hp 2). Clem (`talkTo`).

## Fail states

- BUSTED at the lot: the bass goes into evidence at Ironside. "Sgt. Kowalski: It's tagged. It's in a cage. It's the safest
  that instrument has been in six years." (retry: the fork reopens with a fourth ring, the station house: a form, $60, a day.)
- `cargoBroken`: "The neck. Pedro does not say anything for a while." (retry from the fork; the pawnbroker has a luthier's card)
- Leaving the crate in step 0: nothing fails. Clem just is not ready today.

## Rewards

- `pico.piece.bass`; `pico.clem.plays`; one `pico.bass.*`. With `pico.bass.asked`: `pico.plush.posted` (see the lines).
- Toast: "Clement Ashby. Bass. Top of the bill. Spelled right."

## Dialogue

Step 0, the crate (two coffees; Pedro puts one on the milk crate and sits; the radio plays; at 30 s):

- Clem: That mine?
- Pedro: Yes.
- Clem: (drinks) You sat there half a minute and didn't explain yourself.
- Pedro: I was told I talk too much.
- Clem: Who told you?
- Pedro: You. With your hands.
- Clem: Hm. ...Sugar's right, at least.

Step 1, the ask:

- Pedro: I am building a sound system. On my street. I need a bass player.
- Clem: You need a what?
- Round 1:
  - 1 "It would be good for you." → Clem: There it is. Everybody's got a programme for me.
  - 2 "I need the bass line on Brooklyn Lights. I can't hum it. You heard me try." → Clem: (he laughs) That was the kick drum.
  - 3 "I can pay." → Clem: With what? You count your money on a roof. Whole block's seen it.
- Round 2:
  - Clem: I don't have an instrument, Records. Had one. Seventy-four, sunburst. It's been in a window on the west side so long
    it's got a tan line.
  - 1 "I will get it." → Clem: I didn't ask you to.
    - Pedro: I know. I am asking you. To let me.
    - Clem: ...Hollis knows which window. Don't let him win. He hates that.
  - 2 "Which window?" → Clem: Ask Hollis. And play him straight.

Step 2, the dominoes (Hollis slaps tiles; two regulars watch):

- Hollis: You're the one that covered the sign.
- Pedro: I am the one that fixed it. (or, if fought) I am the one that is sorry.
- Hollis: Sit. Double six goes first. Don't you carry me, young man. I can smell being carried.
- (a strong play) Hollis: Ooh. He came to play. All right.
- (a weak play) Hollis: Was that a kindness? Take it back. Take the kindness back.
- (Pedro wins) Hollis: Nineteen years at this table! ...Hollowell Arcade. The pawn window. Don't tell him I lost.
- (Pedro loses trying) Hollis: You lost honest. That's worth an address. Hollowell Arcade.

Step 3, the pawn window (speaker `Broker`, adult, behind glass):

- Broker: The sunburst? Went this morning. Nine forty. A company.
- Pedro: Which company?
- Broker: (reads) "Mothhouse Open Air, LLC." Guy in a vest. Asked if it was "functional".
- Pedro: What did you say?
- Broker: I said it's a bass. He said "love that" and paid for it not to be.

Step 4, by choice.

Take it (at the lot, in the dark, to himself):

- Pedro: Van four. Of course it is van four.
- Van: (through the glass, faint) Good evening, Pedro. I've missed your braking.

Buy it (Whit; Cornell on his bench, eating):

- Whit: Nine hundred. It's an appreciated asset. It's been in my van all day, appreciating.
- Pedro: You paid one fifty.
- Whit: That's the appreciation!
- Cornell: (to his carton) Mm.

Ask for it:

- Pedro: It belongs to a friend. He played it on forty records. I have no money for it. I am asking you to give it back.
- Whit: ...Like, give?
- Pedro: Give.
- Whit: Nobody's ever— okay. Okay! That's a thing I can do. Hold it up. No, with me in it.
- (A phone flash.)
- Whit: "Plush returns heritage instrument to local legend." That's the caption. That's so good for us.
- Pedro: Do not write "legend".
- Whit: What do I write?
- Pedro: Write "bass". It is a bass.
- Whit: ...It's a bass. (He looks at it as if for the first time.) Huh. It's really heavy.

Step 5, the corner (Clem opens the case himself):

- Clem: ...Strings are dead.
- Pedro: Ms. Odette has strings.
- Clem: Odette has strings from nineteen eighty and she'll charge me for the envelope.
- (He plugs into the little radio's line-in. Four notes. Low. The first bass in the game.)
- Clem: One Sunday. Not a programme. A gig.
- Pedro: A gig.
- Clem: And on the paper. A-S-H-B-Y.
- (with `pico.plush.posted`) Clem: And I saw the picture. I'm a "local legend" in a vest man's telephone.
  - Pedro: I told him not to write that.
  - Clem: He wrote it. You got it back clean and I got used a little. That's the price. I've paid worse.

## Barks (all adults)

- Regular (the park): Hollis lost? To who? No. Hollis doesn't lose. Hollis runs out of time.
- Passer-by (the Yards): Is that Clem playing? I didn't know that radio went that low.

## Notes for MISSIONS

- Step 0 is a `stakeout` with `slack` 0 and a restart on any talk input: the scene card must stay closed.
- `double-six` is a reply picker with one best option a round and a hidden "threw it" flag (two weak plays in a row).
- Clem's four notes are the first bass heard from a character: a synthesised line, original, four notes, not a quotation.
- On `pico.exit.police` Whit has been charged and is out on a ticket: he is at the same table "between hearings", in the
  vest, and Open Air LLC bought the bass all the same. On that path "Buy it" is paid to his lawyer's assistant.

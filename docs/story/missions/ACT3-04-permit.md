# ACT3-04 Permit to Dance (`pico-permit`)

First full page, 24 Dec 2026 (lane STORY).

Who: Adele. Where: the Block: twelve doors on Kosciuszko, Throop and DeKalb; Gold's Copy & Print; then the hall of Sparrowhawk
school at 19:00 (a public meeting of Community Board Three; the school is closed; everyone in the room is an adult). Hours:
14:00 to 21:00. Requires: `pico-parts`. Giver: a letter under Yesenia's door, which Yesenia gives to Adele because Adele is
"the only one of you who reads forms". Act 3.

## The scene

Two applications for one street on one Sunday. Application A: "Mothhouse Open Air, a curated block experience", K. Strand.
Application B has not been filed, closes at six, and needs twelve signatures from the block and a form the city last printed
in 2011. Adele has come off a night shift. She has not sat down since Tuesday.

What each wants and cannot say. Adele: to go to bed, and for someone else to be the adult for one evening. Chair Tate: a quorum
that stays till the vote. Mr. Alvin, who has spoken at every meeting for nineteen years: to be the man who stopped something,
he does not mind what. Kyle: to give his toast.

The turn: Kyle asks the Chair for two minutes to read something. He is out of order. The Chair asks the other applicant
whether she objects. That is Adele, and it is the player's call.

## Objectives (play terms)

1. Twelve signatures (`spots`, twelve points, any order, prompt "F  Ask for a signature", item `signature`; a line at each).
2. The form (`goTo` Gold's Copy & Print; `talkTo` Rivka; `pay` $3).
3. File by 18:00 (`goTo` the school office door; `deadlineHour` 18).
4. The hearing, 19:00 (`waitUntilHour`, then `scene: hearing`: the room meter of ACT2-03, five rounds; five of nine members
   are needed, shown as nine lamps on the card).
   Start: 30, +2 a signature beyond eight, +3 for each district side job done (ARC.md section 3), +10 `pico.church.no`,
   +15 `pico.church.asked`, -10 `pico.church.roof`, +10 `pico.mural.huracan` (the board has seen the wall and thinks Kyle
   painted it for the block).
5. The witness (round 3, a `fork` inside the scene): who speaks for the block.
6. Kyle's two minutes (round 4): object, or let him.
7. The vote. Then the school steps (`talkTo`).

## The choices

- **The witness.** Clem (only with `pico.clem.plays`; +20: he reads the sign, both lines). Sal and Connie (+10, and the lease
  is entered in the minutes). Auntie G (+15, and she takes eleven minutes: the Chair loses a member to the bus: -5).
  Adele herself (+5: accurate, complete, and nobody remembers it).
- **Kyle's two minutes.** *Object* (`pico.kyle.unheard`): clean; +10; he sits down with the card still in his hand. In ACT3-06
  he is a man who was not allowed to speak. *Let him* (`pico.kyle.heard`): he reads it. It is sincere and it is terrible. The
  room is embarrassed for him, -5, and Mr. Alvin, moved to oppose it, speaks for the block for the first time in his life: +15.

## Outcomes (no fail state at the vote)

- Five lamps or more: `pico.permit.won`. The street is the block's from noon to eight.
- Fewer: `pico.permit.lost`. The street is Kyle's. The story goes on: ACT3-06 can get his application withdrawn.
- Fails before the hearing only: missing the six o'clock filing (`clockUp`: "The office closed. The form is perfect. It is in
  your hand.").

## Rewards

- One of `pico.permit.*`, one of `pico.kyle.*`. `pico.piece.generator` (Kowalski countersigns the hospital's release at the door).
- Toast (won): "Application B. Nine members, six in favour, one abstaining on principle."
- Toast (lost): "Application A. Wristbands. The locals' discount is five dollars."

## Dialogue

Step 1, the doors (a line each; the twelve):

- Tanya (2B): I brought my own pen. Where do I sign and who do I blame?
- Octavio (Bravado): Bravado signs first. Put me above the kale people.
- Posy (DeKale): Is it a low-waste gathering? I'll sign as an eater.
- Neide (Petiski Brasiski): One signature? No. I sign for me, my sister and the oven.
- Winnie (New New Wok): Sunday I have forty orders. You want my name, you take four bags to Tallowmere.
- Cornell (Handy Kush Tush): I'm staff. Corinne signs. I just nod. (He nods.)
- Doña Marisol (K-O-Mat): I already signed. I signed before you came. Here.
- Reverend Tillman: The church signs. (with `pico.church.roof`) ...Both papers. Don't look at me like a nurse.
- Sal: We sign! Connie, we sign?
  - Connie: I signed while you were asking.
- Tito (the roof): Put the birds down as one.
- Mr. Dixon (the school custodian): I'll sign if nobody dances on my floor. The yard, fine. The floor, no.
- Yesenia: (takes the pen) Three years on my couch and now he wants a street. Sit down, you look terrible.
- Adele: I'm fine.
- Yesenia: I didn't ask.

Step 2, Rivka (she has the form printed before Adele finishes the sentence):

- Adele: I need the SAPO-7, the one from—
- Rivka: Two thousand eleven. The city lost the file. I didn't. Three dollars. Block letters, black ink, no feelings.

Step 4, the hearing. A school hall: folding chairs, a flag, a banner that says READING IS A SUPERPOWER.

- Chair Tate: Item six. Street activity, Kosciuszko, the thirtieth. Two applicants. Four minutes each. There's a chair, Ms. Labos.
- Adele: I'm fine standing.
- Chair Tate: Suit yourself. Mr. Strand.
- Kyle: Thank you, Chair. Friends. Slide one. "A street is a platform."
- Mr. Alvin: Point of order! Is the gentleman a resident?
- Kyle: I own a building on the—
- Mr. Alvin: [over] I asked where he sleeps, Madam Chair. Not what he owns.
- Chair Tate: Noted, Mr. Alvin. You've used forty seconds of your own time on his.

Round 1 (Adele's four minutes):

- 1 "Twelve households signed. Here they are." (+10) → Chair Tate: Legible. I could weep.
- 2 "His has wristbands." (+5) → Kyle: Complimentary for residents! With registration.
- 3 "I've been awake since Tuesday, so I'll be brief." (+10) → Chair Tate: The first honest sentence tonight.

Round 2 (Kyle: "What's your security plan? Ours has eleven guards."):

- 1 "Sergeant Kowalski. And everybody's grandmother." (+10) → Sgt. Kowalski (from the back): I'm eleven days from my pension.
  I'll bring a chair.
- 2 "I'm an emergency nurse. I'm the plan." (+10)
- 3 "Why do you need eleven guards for a block party?" (+15) → Kyle: For the experience! To protect the experience.

Round 3, the witness (lines by who):

- Clem: Clement Ashby. I'll read you my whole application. "Watch your car, zero dollars. Tell me a joke, zero dollars."
  Been doing it two years. That's the kind of Sunday it is.
- Connie: (Sal has talked for a minute) We bend pipe. Lease is up the thirtieth. That's it. That's the testimony.
- Auntie G: I have lived on Throop since nineteen ninety-one, and in nineteen ninety-one— (the clock on the card runs)
- Adele: The generator is rated for it. The street has two exits. I checked.

Round 4, the two minutes:

- Kyle: Chair, I've written something. For the neighbours. It's two minutes. It's not on the slides.
- Chair Tate: You're out of time and out of order. Ms. Labos, do you object?
- 1 "I object." → Chair Tate: So ruled. Sit down, Mr. Strand.
  - (He sits. He folds the card in half, then in half again.)
- 2 "Let him read it." → Chair Tate: Two minutes. I'm timing it on my own telephone.
  - Kyle: "Neighbours. Friends. When I first discovered this block—" Came to. "Came to this block, I saw more than buildings.
    I saw... I saw people on steps. I've never had steps. We had a drive."
  - Kyle: "I just think it would be so great if we were all— if I could—" (He turns the card over. The back is blank.)
  - Kyle: That's all I have. I thought there was more.
  - Mr. Alvin: Madam Chair. Nineteen years I have risen to oppose. Tonight I rise to oppose that. Which puts me, God help me,
    in favour of the nurse.

Round 5, the vote (the lamps light one at a time; Chair Tate last):

- Chair Tate: (won) Six in favour of B. One abstaining, for reasons he'll explain in the hall. The street's yours, noon to eight.
- Chair Tate: (lost) Five for A. I don't like it either, Ms. Labos. I count. That's the job.

Step 7, the steps:

- (won) Yesenia: You did it. Now will you sit down?
  - Adele: Sunday. I'll sit on Sunday.
- (lost) Adele: I had twelve signatures.
  - Yesenia: He had a roof for the church and eleven guards. Go to bed. Lana says she has a list.

## Barks (outside the hall; all adults)

- Regular: Alvin spoke FOR something. I saw it. Mark the day.
- Passer-by: That man read a toast to a community board. To the board!

## Notes for MISSIONS

- `scene: hearing` is the room meter with nine lamps (five at 60, one more per 8 points). The hall is one interior (INSIDE2
  lists the school as partly enterable); until it exists the meeting plays on the school steps with the same card.
- No minor is spawned inside the school fence while this mission is active. The hall is a night meeting of adults.

# ACT3-01 Parts for a Hurricane (`pico-parts`)

First full page, 24 Dec 2026 (lane STORY). Act 3 opens here; missions 2 to 5 unlock when it ends.

Who: Pedro. Where: Diaz & Confused on DeKalb, the roof of Pistachio Arms, Pretzel Pipe Shop, Mossbell Christian Fellowship (the
Block); then three kerbs in the Yards, the last outside Tamsin's Pizza Yard. Hours: 09:00 to 23:00; the church lunch is at 13:00;
the bulk pick-up starts at 21:00. Requires: `pico-exit-interview`. Giver: Diaz & Confused (a text: "IT WORKS. SOME."). Act 3.

## The scene

The horn is fixed. Pedro carries it up six flights and switches it on, and it is terrible: thin, bright, a man shouting across
water. A horn is the top of a sound system and he has no middle and no bottom. For three years he has got what he needed by
doing a favour first. This time there is nothing to trade. He has to ask.

What each wants and cannot say. Sal and Connie at the pipe shop: an order, any order, before the lease ends. Reverend Tillman:
a kitchen full of people on a Sunday, and somebody to tell him what to do about the roof. Pedro: not to owe anybody.

The turn: Kyle has offered the church a new roof for a letter. The Reverend asks Pedro what he would do, and means it.

## Objectives (play terms)

1. Pay Diaz & Confused (`pay` $400; if short, the objective waits: every side job in ARC.md pays toward it).
2. Carry the horn to the roof and switch it on (`goTo` roof, on foot; `interact` "F  Switch it on").
3. The pipe shop (`scene: pipe-shop`, reply picker, two rounds). Only an ASK works; offers are refused.
4. The church by 13:00 (`goTo`; `talkTo` Reverend Tillman).
5. The lunch set (`djSet`, venue `church-hall`, 3 minutes, taste gospel, soul, quiet storm, 70 to 96 BPM; the meter must stay
   between 35 and 60: forty elders are eating). Above 60 for 15 s: Sister Odell turns her hearing aid off and the room follows.
6. The Reverend's question (`scene: roof-question`, one round). Then load the two columns (`pickUp`, `fragile` "church
   property", hp 3) and carry them home (`deliver`, Pistachio Arms).
7. Curb Alert, 21:00 (`race`, rival `Ridgeway 12`, the sanitation truck, three kerbs in order across the Yards; reach each
   before the truck does). The first two kerbs hold junk with one line each. The third holds two eighteen-inch cabinets.
8. Bring the cabinets home (`deliver`, `cargo: true`, `fragile` hp 4).

## The choice (objective 6)

- "Take the roof." (`pico.church.roof`): he takes it, writes Kyle's letter, and lends the columns anyway. The hearing starts
  ten lower. The church is dry.
- "Don't." (`pico.church.no`): no letter. The hearing starts ten higher. A bucket appears in the aisle for the rest of the game.
- "Ask the people under it." (`pico.church.asked`): he does, now, through Pedro's speakers, and forty elders vote with spoons.
  The hearing starts fifteen higher and Sister Odell comes to it.

## Fail states

- The lunch set peaks (above 60 for 30 s): "Deacon Avery has left the table. He was the grace." Retry at next Sunday's lunch
  (the next game day).
- The truck beats you to the third kerb: "Ridgeway 12 eats two cabinets and a floor lamp. The driver waves." Retry next night.
- `cargoBroken` (columns): "Reverend Tillman: Those carried fifty years of sermons. And you took a speed bump."

## Rewards

- `pico.piece.frame` (promised: Connie builds it by Sunday), `pico.piece.columns`, `pico.piece.subs`; one `pico.church.*`.
- Toast: "A horn, two columns, two cabinets and a drawing on cardboard. It is not a sound system. It is a list."

## Dialogue

Step 1, Diaz & Confused (speaker `Diaz`, adult, a soldering iron):

- Diaz: It works.
- Pedro: Fully?
- Diaz: Read the sign, brother.

Step 2, the roof (Tito by the coop; across the street a mural is going up on the lofts):

- (The horn: one long bright note. Forty pigeons leave.)
- Tito: My birds think that's a ferry.
- Pedro: It is my uncle.
- Tito: Then your uncle needs a chest. That's all throat.
- Tanya (from a window, two floors down): Whoever that is, I have a pen and I will write to someone!

Step 3, the pipe shop. Sal talks; Connie, at the bender, does not look up.

- Sal: Pipe! We got black pipe, galvanised, scaffold, conduit, we got a thing nobody knows what it is, Connie knows—
- Connie: It's a flange.
- Sal: It's a flange! What do you need?
- Reply picker, round 1:
  - 1 "I can fix your sign. For a discount." → Sal: The sign's bent. It's a pipe shop. Connie: It's meant.
  - 2 "I will pay. Next month." → Connie: (still not looking up) There's no next month. Lease is up the thirtieth.
  - 3 "I need a frame for a sound system. I cannot pay. I am asking." → (round 2)
- Round 2 (after 3; after 1 or 2 the picker returns with 3 alone):
  - Sal: Asking! He's asking, Con. When's the last time anybody—
  - Connie: [over] How heavy's the horn?
  - Pedro: Eleven kilos.
  - Connie: (she draws on a box lid for six seconds and holds it up) That. Sunday. You carry it.
  - Pedro: What do I owe you?
  - Connie: Put the name on it. Small.
  - Sal: No pretzels! Tell people. They come in for pretzels.

Step 4 and 5, Mossbell's hall:

- Reverend Tillman: You're Yesenia's cousin. With the noise.
- Pedro: Reverend. You have two speakers in your basement.
- Reverend Tillman: I have two speakers and forty hungry saints. You play them through lunch, quietly, and we'll discuss it.
- Pedro: How quietly?
- Reverend Tillman: Sister Odell should be able to hear herself be right.

During the set (by the meter):

- 35 to 60: Reverend Tillman: There. That's a blessing with a bass line.
- Toward 60: Sister Odell: Young man. I am chewing.
- Under 35: Deacon Avery: Is it on? Somebody tell him it's not on.
- Last 15 s: Reverend Tillman: Bring it down for the cobbler. Everything comes down for the cobbler.

Step 6, the question (the kitchen; a pan under a drip):

- Reverend Tillman: A man came. Nice shoes. He'll put a roof on this church.
- Pedro: For what?
- Reverend Tillman: A letter. Saying his Sunday is good for the neighbourhood.
- Reverend Tillman: I have preached under a tarpaulin since March. What would you do?
- 1 "Take the roof." → Reverend Tillman: ...Yes. I believe I will. And you'll have the speakers too. I can do two things.
- 2 "Don't." → Reverend Tillman: Easy for a man with a dry couch. (a breath) No. You're right. Hand me that bucket.
- 3 "Ask the people under it." → Reverend Tillman: Now? ...Is that thing still on?
  - Reverend Tillman: (through the system) Saints. A roof, for a letter. Spoons up if we write it.
  - (Silence. One spoon. Sister Odell looks at it. It goes down.)
  - Reverend Tillman: The spoons have it.

Step 7, the kerbs (Pedro, one line each; the truck's horn behind him):

- Kerb 1: Pedro: A treadmill. Everybody quits the same week.
- Kerb 2: Pedro: A mattress with a note. "It wasn't the mattress."
- Kerb 3: Pedro: ¡Ajá! Eighteens. Two. Just to look— no. No. To take.

## Barks (all adults)

- Regular (church steps): He kept it low. My soup did not move once.
- Passer-by (the Yards, night): Bulk night. Half this neighbourhood's furniture has lived in three apartments.

## Notes for MISSIONS

- New venue row for `gigs.ts`: `church-hall` (taste above, ceiling 60). The meter-with-a-ceiling rule is the warm-up's.
- `race` against a sanitation truck: the rival is a vehicle on a route with stops; `rivalSpeed` low, the route long.
- The roof needs INSIDE2's stairs and roof. The church hall is one room; until it exists the set plays in the yard behind.

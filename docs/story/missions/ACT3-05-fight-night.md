# ACT3-05 Fight Night (`pico-fight-night`)

First full page, 24 Dec 2026 (lane STORY).

Who: Pedro. Where: the drill hall of Harrowgate Armory (the Yards); afterwards the surplus counter at Redmoor Armory (Redmoor).
Hours: 18:00 to 23:00. Requires: `pico-parts`. Giver: Akira, in person, at the gym's shutter, which is new: he came to ask. Act 3.

## The scene

Second Wind has until the thirtieth. Akira has rented the armory's drill hall for one night of boxing to pay the arrears:
Ms. Viola against Frank, three amateur bouts, and Akira himself against FORMWORK's "Brand Athlete", who has offered to appear
"for the community". Pedro is there to play the walk-outs. Akira is talking a great deal, which is how you know.

What each wants and cannot say. Akira: someone else to take the main event, because his shoulder went on Thursday. Tanner
Voss, the Brand Athlete, 27: to be hit once by somebody who means it, so he can find out. The FORMWORK scout: a redemption
story with a second episode. Pedro: eighteen hundred dollars for the amplifier on the surplus counter at Redmoor.

The turn: the scout offers two thousand for Pedro to go down in the second. It is exactly the amplifier.

## Objectives (play terms)

1. The walk-outs (`djSet`, venue `armory`, 2 minutes; four fighters, thirty seconds each; the card shows who is walking and the
   room's taste changes with them: Ms. Viola wants brass, Frank wants something he can do a crossword to, Tanner's team has
   sent a file called ENERGY_FINAL_v4, Akira wants "the bad country one"). Score, not a fail: it sets the hall's noise.
2. Akira's corner (`talkTo`). The shoulder. He asks.
3. The offer (`scene: the-dive`, one round), in the corridor, the scout and her tablet.
4. Three rounds with Tanner (`scene: bout`, the sparring scene at full rules: gloves, a referee, stamina damage only, no blood,
   ninety seconds a round). Tanner is strong, slow to start, and has never been hit: his guard drops for a second after every
   clean shot he takes.
   - Dive accepted: go down in round 2 (stop blocking for 3 s when the card shows the scout's nod).
   - Otherwise: win on points or a third knockdown; or lose trying.
5. After (`talkTo` Akira at the ring; then, where it applies, `goTo` Redmoor Armory and `pay` $1,800 at the surplus counter).

## The choice and the three outcomes

- **The dive** (`pico.fight.dive`): $2,000 from FORMWORK. The gym's purse (the gate rides on a real main event) is half. The
  amplifier is bought tonight (`pico.piece.amp`). Akira watched it. Trust -2. FORMWORK's series is called "Getting Back Up".
- **Win** (`pico.fight.won`): the purse clears the arrears: `pico.gym.safe`. No money for Pedro. The amplifier arrives another
  way: two off-duty officers from the gym carry in the precinct's old PA amp. "It was in a cupboard. Don't write that down."
- **Lose straight** (`pico.fight.lost`): no bribe, half a purse. Ms. Viola passes her hat. Tanner, who has now been hit and is
  very grateful, lends FORMWORK's event amplifier, which has the logo on it. Lana covers it with tape in the finale.

With `pico.formwork.took` (ACT1-06), the poster outside has Pedro's face in FORMWORK's corner, and Akira has seen the poster.

## Fail states

- A weapon, a kick, or hitting the referee: disqualified. "Ms. Viola: Not in MY main event." (retry from the corner)
- Taking the money and then winning: allowed. The scout invoices Pedro. `pico.fight.won` AND `pico.formwork.owed` $2,000: a
  lawyer's letter follows him into the finale and is used to level a speaker.

## Rewards

- One `pico.fight.*`; `pico.piece.amp` on every outcome (three different amplifiers: the finale shows which).
- Toast (dive): "Second round. You have a great loss. You have been told."
- Toast (win): "The gym is safe for a year. Akira has not said thank you. He has put the weights back."
- Toast (lost straight): "You lost on purpose once this year. This was not that."

## Dialogue

Step 1, the hall (the announcer is Bash, from Mothhouse's door, reading off a card):

- Bash: Ladies and gentlemen. In the red corner. Seventy years old. Undefeated, because nobody will. Ms. Viola.
- Ms. Viola: Play the horns, DJ! I want to walk out like a verdict.
- Frank: Something calm. I'm on seven down.
- Bash: And from FORMWORK. Tanner Voss. His walk-out is a file. I have been asked to say "drop incoming".

Step 2, the corner. Akira, hands in his hoodie pocket, has not stopped talking:

- Akira: —and the thing about armories is the ceiling, sound goes up and stays there, you want to keep the mids, and Viola's
  going to win, obviously, Frank knows, Frank brought a book—
- Pedro: Akira.
- Akira: —and the ring's a rental, it's eighteen foot, I asked for twenty—
- Pedro: Akira. Take your hands out.
- (He does. The left comes out. The right does not come all the way.)
- Akira: Thursday. Heavy bag. It just went.
- Pedro: You cannot fight him.
- Akira: I can fight him. I can't hit him.
- Akira: I'm not good at this part. ...Would you. Will you do it. I'm asking.
- Pedro: You are asking.
- Akira: Don't make it a thing.

Step 3, the corridor:

- FORMWORK Scout: There he is! The great loser. So. Change of card, I hear.
- FORMWORK Scout: Tanner needs a win on camera. You need, what do you need? Everybody needs something.
- Pedro: Eighteen hundred dollars.
- FORMWORK Scout: Two thousand. Second round. Go down pretty. We'll shoot you getting back up in episode two.
- 1 "Second round." → FORMWORK Scout: Amazing. I'll nod. You'll see me nod.
- 2 "No." → FORMWORK Scout: Totally hear that. The offer's open until the bell. It's a bell-based offer.
- 3 "Does Tanner know?" → FORMWORK Scout: Tanner's talent. Talent doesn't know things. It's kinder.

Step 4, the bout (one line on each event):

- Round 1, bell: Tanner: Good luck, man. Seriously. I love what you guys are doing here.
- Pedro lands clean: Tanner: Ow! ...Oh. Oh, that's what that is.
- Tanner lands clean: Akira: Elbows in. You carry sofas. Carry one.
- Between rounds, Ms. Viola (she has won; she is wearing the belt, which is Frank's belt): Hit him first, baby. I keep
  telling everybody.
- Round 2, the nod (dive accepted): Akira: (seeing it) ...Don't.
- Pedro goes down (dive): Bash: He is down. He is... comfortable. He is down.
- Third knockdown (win): Tanner: (from the canvas, delighted) That was so real. Can we do that again? Not now. In general.
- The last bell (lost straight): Akira: You went three with a man who lifts cars for a logo. Sit. Sit down.

Step 5, the ring, the hall emptying. Akira is holding the ropes open with both hands.

- (dive) Akira: I saw her nod.
  - Pedro: It is an amplifier. It is two thousand dollars.
  - Akira: I know what it is. I'd have taken it. That's what I can't stand.
  - Akira: Go buy your amp.
- (win) Akira: That's the rent. That's a year.
  - Pedro: You can say it.
  - Akira: I'm going to stack these chairs. (He stacks one chair.) ...Thanks. Don't make it a thing.
- (lost straight) Akira: Half a purse. I'm short six hundred.
  - Ms. Viola: (the hat, upside down, full) You're short nothing. I told them it was for my funeral. Count it.

At the surplus counter, Redmoor Armory (dive only; speaker `Quartermaster`, adult):

- Quartermaster: Eighteen hundred. Ex parade-ground. It has announced six mayors.
- Pedro: Does it do bass?
- Quartermaster: It did a twenty-one gun salute through two horns. It'll do your bass.

## Barks (all adults)

- Regular: Viola won on a decision. The decision was Frank's.
- Dancer: The DJ fought the main event? What kind of night is this? I'm coming every month.

## Notes for MISSIONS

- `scene: bout` is the built `spar` scene with rounds, a referee prop and a points count; stamina-only damage as ACT1-06.
- New venue row `armory` in `gigs.ts`. Four taste windows of 30 s in one set is new: the taste table swaps on a timer.
- Both armories exist as landmarks (`harrowgate-armory`, `redmoor-armory`). The drill hall is one big room; until it is built
  the ring stands in the armory's yard under lights.
- Everyone in the hall is an adult. No minors are spawned inside the armory fence during the card.

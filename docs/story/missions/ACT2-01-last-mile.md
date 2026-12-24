# ACT2-01 Last-Mile Wellness (`pico-last-mile`)

Second draft, 24 Dec 2026 (lane STORY). Same id, same flags as the first draft (`pico.plush.courier`, `pico.plush.seen`), plus
`pico.stavros.seen` and one of `pico.stavros.pact` / `.asked` / `.paid`. "Mellowdrama" is now Handy Kush Tush (ARC.md section 3).

Who: Pedro. Where: the pavement tables outside Handy Kush Tush on DeKalb (venue `dispensary`, the Block); Plush's van lot, two
blocks from Ironside Station House; three doors: The Tamarind Flats (St. Osric's), Gablewood Row (Ironside), a yard behind
the Alder Theatre (Alder). Hours: the meeting 11:00 to 15:00; the run 22:00 to 04:00. Requires: `pico-warm-up-slot`.
Giver: Whit's text, then Whit at the table. Act 2. All customers are adults; nothing in a box is ever named or shown.

## The scene

Diaz & Confused will fix the horn for four hundred dollars. Pedro has fifty. He meets Whit "just to listen", at a table Whit chose
on purpose: outside the licensed shop, because "regulatory adjacency is a vibe". On the next bench Cornell, who works the floor
inside, is eating lunch out of a New New Wok carton. Cornell sold on this corner for twenty-two years. He hears the whole pitch.
He says nothing until Whit has gone.

What each wants and cannot say. Whit: a courier tonight, because two quit and he has never made a delivery himself and is
frightened of the lot after dark. Pedro: four hundred dollars for a speaker, which is a stupid reason and he knows it. Cornell:
to finish his lunch and not be anybody's wise old man.

Then the run: three boxes, three doors, in three corners of the map, in a grey van that talks. The van reports speed, braking
and every time a door opens. It is very kind about it. When nobody sees a hand-over, it pays, and that is the uncomfortable part.

The turn is the third door.

## Objectives (play terms)

1. Read Whit's text; go to the tables (`goTo`, on foot).
2. The pitch (`scene: whit-pitch`, reply picker, two rounds). Walking away is allowed: the mission shelves for two game days
   and returns when Diaz & Confused texts that the quote has gone up.
3. Cornell (`talkTo`, npc `Cornell`, automatic when the scene ends).
4. Wait until 22:00 (`waitUntilHour`).
5. The lot: get in the Plush van (`enterVehicle`) and take three boxes (`pickUp`, items `plushBox` x3).
6. Door 1, The Tamarind Flats (`deliver`). A quiet street: unseen by design. The van speaks for the first time on the way.
7. Door 2, Gablewood Row (`fork`, then `deliver`). A patrol car is parked forty metres from the stoop, lights off, one officer.
   - **Wait** (`stakeout`, 40 s, across the street, events below): the car leaves at 35 s. Unseen. The on-time bonus is lost.
   - **Go now**: `holdSpeedBelow` 20 km/h for 6 s past the car, then the hand-over inside 25 m of it: SEEN on the existing
     witness rule unless the player parks round the corner and walks the box in from the far side (the map allows it).
8. Door 3, "VIP: Steve", the yard behind the Alder Theatre (`deliver`, then `scene: steve`). The turn.
9. Return the van (`goTo`, in the van). The pay.
10. The roof (`goTo` Pistachio Arms roof, on foot; `interact` "F  Count it").

## Fail states

- BUSTED with boxes: the existing bust; the boxes and the night's cash go. "Van: Your journey has been paused by a third
  party." Retry the next night, $100 owed to Plush.
- `cargoBroken` is not used: the boxes are sealed foam. But the VAN keeps score: every hard brake or impact takes $5 off the
  pay ("Van: That felt abrupt. Plush felt it too."). At ten events the van locks at the kerb for 30 s, which at door 2 is fatal.
- `clockUp` at 04:00: "Whit: Wellness is time-sensitive, bro."
- Opening a box: not offered. "Pedro: Just to look. ...No."

## Rewards

- $60 a box, +$40 on time, minus the van's deductions. Flags as above. Plush runs unlock (SIDE 6).
- Toast (unseen): "Three doors. Nobody saw. It was easy. That is the problem."
- Toast (seen): "Three doors. One pair of eyes. The van says you did great."

## Dialogue

Step 1, the text:

- Whit: Coffee? The tables outside the kush place. NOT a kush thing lol. Different vertical. Bring the shoes.

Step 2, the pitch (Whit has two phones face down and looks at the lot's camera feed on a third):

- Whit: Pedro! Sit. Sit. Love the— are those the same shoes? Iconic.
- Pedro: You said coffee.
- Whit: It's coming. So: Plush. Self-care boxes. Candles, socks, a journal that asks how you are.
- Pedro: And at night.
- Whit: At night we do... deeper self-care.
- Pedro: Say what it is.
- Whit: I'm a platform, man. Platforms don't say.
- Cornell: (to his carton, not to them) Mm.
- Whit: You drive. You never open anything. Cash when the van's back.

Round 1:

- 1 "How much?" → Whit: Sixty a box, three boxes. Forty more if you're on time.
  - Pedro: (to himself) Two nights.
  - Whit: Sorry?
  - Pedro: Nothing. I was doing a sum.
- 2 "Why me?" → Whit: Honestly? Two guys quit Tuesday. They said the lot was "a lot". I thought that was good, actually.
- 3 (only with `pico.whit.joke`) "After your joke, you want me for THIS." → Whit: That's— okay. Yes. That's bad. I hear it now.
  - Whit: I want you because you have a licence and you came. Nobody comes.

Round 2:

- 1 "Why do you not drive it yourself?" → Whit: I'm more of a... I have a condition. With vans. At night. In that lot.
  - Pedro: You are afraid of your own parking.
  - Whit: I'm respectful of it.
- 2 "One night." → Whit: One night! That's how everything great starts. And Plush.
- 3 "Is it safe?" → Whit: You just don't get seen. That's the whole compliance deck. It's one slide.

Then:

- Whit: Ten o'clock. The lot by the police station.
- Pedro: By the police station.
- Whit: Hiding in plain sight, baby. Also it was cheap. Okay, I've got a breathwork.
- (He leaves his coffee. It never came. He leaves where it would have been.)

Step 3, Cornell (he does not turn round until the second line):

- Cornell: He didn't say what's in it.
- Pedro: No.
- Cornell: We always said. That was the one thing we had on these people. We said.
- Pedro: You did this work.
- Cornell: Right there. Where the bike rack is. Twenty-two years.
- Cornell: Now it's aisle two, and I've got a lanyard, and I floss.
- Pedro: Are you going to tell me not to?
- Cornell: I'm on lunch. I don't tell anybody anything on lunch.
- Cornell: (he slides a card along the bench) That's Corinne. Runs this place. Used to be a public defender.
- Pedro: I do not need a lawyer.
- Cornell: Nobody needs a lawyer. Keep the card. You'll know the day.
- Cornell: And don't take the van down Gablewood. They sit on Gablewood.

Step 5, the lot (speaker `Courier`, the lead, an adult in a grey fleece who is counting the hours to something):

- Courier: Three boxes. Van four. Don't open them.
- Pedro: Everybody tells me—
- Courier: [over] The van talks. Don't talk back. It learns.
- Pedro: What does it learn?
- Courier: Your name. Mine's on a list in there somewhere. How's that Monday gig pay?
- Pedro: Ninety. And a plate.
- Courier: A plate. Huh. ...Go on. Clock's running.

The van (speaker `Van`; a warm synthetic voice; one line per event, at most one every 15 s):

- Ignition: Van: Good evening, Pedro. Tonight is a gift. Let's unwrap it gently.
- First hard brake: Van: That felt abrupt. Plush felt it too.
- Over 50 km/h: Van: Somebody's excited. Excitement is noted.
- A door opened away from a drop: Van: You've stepped out. Is everything all right? You don't have to answer. I'll know.
- Near the patrol car: Van: There is a community partner ahead. Breathe.
- Pedro (once): You are a van.
- Van: I'm a journey. The van is how I get around.

Step 6, The Tamarind Flats (a man in a suit with his shoes off, speaker `Regular`):

- Regular: Six minutes. The app said four.
- Pedro: Traffic.
- Regular: At midnight?
- Pedro: Emotional traffic.
- Regular: ...Yeah. Okay. Yeah. Thanks.

Step 7, Gablewood Row. On the corner:

- Pedro: Cornell said Gablewood.
- Van: I don't know a Cornell. Would you like to add him to your circle?

Wait (stakeout events):

- 8 s: "One officer. Windows up. A paper bag on the dashboard."
- 20 s: "He is eating. Slowly. He has all night."
- 30 s: "The radio says something. He wipes his hands."
- 35 s: "The car pulls out. The street is yours. The bonus is not."

Go now (if seen):

- Pedro: Mierda. Okay. Drive like candles.
- Van: I'm so proud of how you handled that. A summary has been shared.
- Pedro: Shared with who?
- Van: With care.

The customer at door 2 (a woman with a ring light in the hall, speaker `Passer-by`):

- Passer-by: Can I film the hand-off? Just your hands.
- Pedro: No.
- Passer-by: Just one hand.
- Pedro: Señora, I am not here, and neither is the hand.

Step 8, the third door. A yard gate behind the dead theatre. One lit window. A man comes out in a bathrobe and very good shoes.

- Stavros: Finally! The app said four min—
- (They see each other. Three seconds. The van idles.)
- Van: You've arrived. Say hello to Steve.
- Stavros: Pedro. My friend. You... deliver candles now.
- Pedro: Some of the box is candles.
- Stavros: Beautiful. I love a candle. For my wife. She loves... light.
- Pedro: It says the customer is Steve.
- Stavros: Steve is a friend. He stays here. He's shy.
- Pedro: Does Steve sleep in the yard a lot?
- Stavros: Since the Friday numbers came in, Steve finds the yard very restful.

Reply picker (the choice):

- 1 "I was never here." (`pico.stavros.pact`)
  - Stavros: You were never here. I was never Steve.
  - Pedro: And the box.
  - Stavros: What box. Beautiful. Good night.
- 2 "Does your wife know about Steve?" (`pico.stavros.asked`)
  - Stavros: No.
  - (No adjective. He takes the box and stands there.)
  - Stavros: Don't do this job, Pedro. I'm saying it as a customer.
- 3 "You owe me twenty. From the posters." (`pico.stavros.paid`; +$40)
  - Stavros: Now? Here? ...Here. Forty.
  - Pedro: It was twenty.
  - Stavros: Twenty for the posters. Twenty for your eyes.
  - Pedro: What is wrong with my eyes?
  - Stavros: They were closed. All night. Go.

All three, as Pedro pulls away:

- Van: Steve rated you five stars. Steve added a note: "we never met".

Step 9, the pay:

- Courier: Two twenty, less the van. It says you brake like you're arguing.
- Pedro: One night. I said one night.
- Courier: Yeah. I said that. I said that in that exact spot.
- Courier: Same time tomorrow?
- (No reply is offered. The objective ends on his question.)

Step 10, the roof (Pedro alone, the horn, the money; across the street the lofts' top floor is dark):

- Pedro: Two twenty. Fifty. Two seventy.
- Pedro: (to the horn) You cost four hundred, viejo.
- Pedro: ...Two nights. Just two.

## Barks (near the lot and the doors, night; all adults)

- Passer-by: Those vans say good evening to you. I don't like it.
- Regular: I ordered socks from them once. Came at three a.m. with a guy who wouldn't look at me.
- Passer-by (near the lot): They park it right by the precinct. That's either very smart or the other thing.

## Notes for MISSIONS

- Built already: `fork`, `stakeout` with events, `holdSpeedBelow`, `deliver`, `scene` reply pickers, the witness and bust rules,
  `pack.ts` (seen and unseen, bust loses the pack).
- New, small: the van's event lines (speed, hard brake, door) and its $5 deductions: one listener on the vehicle the mission
  owns; a grey van livery (parody, invented lettering). The roof as a `goTo` needs Pistachio Arms' stairs and roof to be
  enterable (INSIDE2); until then step 10 plays on the forecourt, looking up.
- No child or teenager within 30 m of any door during the run (the first draft's hard line, kept).
- Corinne no longer texts. Her card is an item (`corinneCard`); ACT2-05 and ACT2-08 can use it.

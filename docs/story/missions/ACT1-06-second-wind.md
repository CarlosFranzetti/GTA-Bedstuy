# ACT1-06 Second Wind (`pico-second-wind`)

Second draft, 24 Dec 2026 (lane STORY). Replaces the first draft's errand, tutorial and proverb. Same id, same giver, same
unlocks, so `act1.ts` keeps its place in the chain.

Who: Pedro. Where: Stavros's sound yard, then Second Wind Boxing Club (venue `gym`, spots `gym:ring`, `gym:bags`), with three
pick-ups in the Wexcombe district: Caldwell Towers, Hobart Brewhouse, the steps of Fenwick Post Office. Hours: 08:00 to 13:00
(the scout comes at noon). Requires: `pico-clems-corner`. Giver: Stavros (phone), then Akira at the shutter. Act 1.

## The scene

Stavros has rented two speakers to a boxing gym for its open house and promised Pedro eighty dollars to deliver them, payable by
the gym. The gym is Akira Tonaka's, and Akira does not have eighty dollars. He has a letter from his landlord, three months of
it, and a visitor at noon: a scout from FORMWORK, the fitness chain that wants the building. Akira's plan is to look so busy that
FORMWORK decides the place is not for sale. The gym at eleven has one person in it, and she is seventy.

What each wants and cannot say. Akira: for the room to look full, without asking anyone to come. Pedro: his eighty dollars,
without saying that he needs eighty dollars. Ms. Viola: to be the main event.

So Pedro fills the gym. He drives the regulars in before noon. Then Akira needs the scout to watch a real round, and the only
other person under sixty is Pedro. The job in the ring is the job Pedro is given everywhere: be good, and lose. Last forty
seconds, land two, do not land a third.

The turn: it works. The scout loves it. That is the bad news.

## Objectives (play terms)

1. Answer Stavros's call (`timer` 5 s with lines).
2. Load two speakers at the sound yard (`pickUp`, items `speaker`, `speaker`; mission `fragile` "PA gear", hp 4).
3. Deliver them to Second Wind (`deliver`, `cargo: true`). Akira at the shutter (`talkTo`).
4. Fill the room. Three pick-ups, any order, on a clock: the scout arrives at 12:00 game time (`deadlineHour` 12; about four real
   minutes from the first pick-up). Each is a `pickUp` then one shared `deliver` at the gym; riders are items (`fragile` switches
   to "passengers", hp 5, for these objectives: drive like you have people in the back, because you do).
   - Ms. Viola's nephew and his two friends at Caldwell Towers (item `riders:caldwell`). They are adults and they were asleep.
   - Frank, at Hobart Brewhouse, at eleven in the morning (item `riders:frank`). He will not leave without his crossword.
   - Two off-duty transit workers on the post office steps (item `riders:steps`). They come if there is coffee. There is no coffee.
     OPTIONAL `pay` $6 at the coffee cart at the foot of the steps: with coffee they stay for the round (+1 to the room).
5. Plug in (`interact`, "F  Plug in", 3 presses). The room count shows on the HUD: "In the gym: 4 to 9".
6. The round (`scene: spar`, the built sparring scene, with one rule changed): 40 seconds; Pedro must still be standing at the
   bell AND land exactly two clean hits. Three or more and Akira goes down on one knee on purpose, furious ("you peaked"): the
   scout is delighted either way, see the turn. Zero or one: "Again. They're watching the door."
7. The scout (`scene: scout`, reply picker, one round): her offer, in front of Akira.
8. Talk to Akira by the bags (`talkTo`).

## The choice (objective 7)

The scout offers Pedro two hundred dollars for one Saturday as a "Brand Athlete" at FORMWORK's launch.

- **Take it** (`pico.formwork.took`): $200 now. Akira says "Take it" and means it, and trust with him starts one lower.
  In Act 3 FORMWORK's poster for Fight Night has Pedro's face on the wrong side of it.
- **Refuse** (`pico.formwork.refused`): nothing now. The scout writes "authentic" on her tablet and underlines it.
- **"Ask him"** (Pedro looks at Akira; `pico.formwork.asked`): Akira has to answer in front of her, which he hates. He says take
  it. If the player then refuses anyway, trust +1 and Akira does not mention it for the rest of the game.

## Fail states

- `cargoBroken` (the speakers): "Akira: That speaker had one job."
- `cargoBroken` (the riders: five hard impacts): "Frank gets out at a red light. He takes the crossword."
- `clockUp` at noon with fewer than four people in the gym: "The scout photographs an empty ring. She calls it 'a blank canvas'."
- A weapon in the ring: "Ms. Viola: Not in here. I'll do it myself." (retry from the shutter)
- Losing the round is not a fail. Winning it is not one either.

## Rewards

- No cash from Akira (see the lines). $200 only on "take it". The gym unlocks (SIDE 5). Stamina +10. Akira's number.
- Flags: one of `pico.formwork.*`; `pico.gym.full` if seven or more were in the room (Fight Night's crowd starts higher).
- Toast: "The gym looked alive. FORMWORK has doubled its offer for it."

## Dialogue

Step 1, the phone:

- Stavros: Pedro! Two speakers to a boxing gym. Eighty dollars.
- Pedro: From you?
- Stavros: From the gym. I arranged it. I am very generous with the gym's money.

Step 3, the shutter (Akira is counting chairs; there are eleven chairs):

- Akira: You're the truck.
- Pedro: I am Pedro. The truck is behind me. Stavros said eighty.
- Akira: Stavros said that to you. He said "a favour" to me.
- Pedro: So which is it?
- Akira: It's a favour that costs eighty. I don't have it. Put them by the ring.
- Pedro: With respect, I did not drive here for—
- Akira: [over] Twelve o'clock a woman comes from FORMWORK. With a tablet.
- Akira: She needs to see a gym nobody could afford to move.
- Pedro: How many people are in it?
- Akira: Viola.
- Ms. Viola: (from the heavy bag) And I'm plenty.
- Akira: I've got three hours and four names. You've got a truck.
- Pedro: And then eighty.
- Akira: And then we talk about eighty.

Step 4, the pick-ups.

Caldwell Towers (the nephew, at the kerb, in slides):

- Nephew: Auntie Viola sent a truck?
- Pedro: Your aunt sent a DJ in a truck. Get in.
- Nephew: We have to box?
- Pedro: You have to stand near boxing. Can you do that?
- Nephew: I can stand near anything.

Hobart Brewhouse (Frank, at a table outside, a pencil):

- Frank: Is it about the weights?
- Pedro: It is about the gym. Akira needs people.
- Frank: Nine letters. "Reluctant."
- Pedro: I do not know. Please get in the truck.
- Frank: "Unwilling" is nine. Huh. Okay. I'll come.

The post office steps:

- Rider: Akira's? Is there coffee?
- Pedro: There is... a speed bag.
- Rider: That's not coffee.
- (with coffee bought) Rider: That's coffee. Move over, Desmond.

Banter while driving with riders (at most three):

- Frank: You brake like you're angry at the floor.
- Nephew: Bro, is this a moving truck? Am I furniture?
- Pedro: Everyone in this truck is fragile. It says so on the form.

Step 5 and 6, the gym. The scout arrives on the third press (speaker `FORMWORK Scout`; a CAST extra, adult, a tablet):

- FORMWORK Scout: Hi! Don't mind me. I'm just absorbing.
- Akira: (low, to Pedro) Gloves. Now.
- Pedro: Me? I carry sofas.
- Akira: You're the only one here under sixty who's awake. Forty seconds.
- Akira: Hit me twice. Properly. Then stop.
- Pedro: And if I can hit you three times?
- Akira: Then you've hit a man with a landlord. Twice.

During the round (one line each, on the event):

- First clean hit: Ms. Viola: There he is! I taught him that. I didn't. I could have.
- Second clean hit: Akira: (quiet) That's it. Now be worse.
- A third: Akira: (kneeling, through his teeth) I said twice.
- Pedro is hit: Frank: That's the lesson. That's all it ever is. Put the weights back.
- The bell: FORMWORK Scout: Oh, that's so raw. That's so pre-optimised.

Step 7, the scout (she talks to Pedro; Akira is unlacing a glove with his teeth):

- FORMWORK Scout: You have a great loss. Has anyone told you that?
- Pedro: Many people. In different words.
- FORMWORK Scout: We're launching Saturday. We need a Brand Athlete. Two hundred, one day.
- FORMWORK Scout: You'd just do that. What you did. Near our logo.
- Reply picker:
  - 1 "Two hundred. Yes." → Akira: Take it. I mean it. It's two hundred.
    - Pedro: You do not mind.
    - Akira: I mind. Take it.
  - 2 "I only lose here." → FORMWORK Scout: Loyal! (she types) "Authentic." Love it.
    - Akira: Don't help.
  - 3 (looks at Akira) "Ask him." → Akira: Me? ...Take it. He should take it. It's a free country with a gym in it.
    - (the picker opens again with 1 and 2 only)

Then, whatever was chosen, the turn. She is at the door, delighted:

- FORMWORK Scout: Akira, honestly? I came to say it was too rough. It's perfect. The grandmother! The crossword man!
- FORMWORK Scout: We don't want to change a thing. We want to buy it exactly like this.
- Akira: It's not for sale.
- FORMWORK Scout: Totally. I'll tell your landlord you said that. He's so excited.
- (She goes. Nobody speaks. Frank puts a weight back.)

Step 8, by the bags:

- Pedro: It worked.
- Akira: It worked great. She's doubling the offer.
- Pedro: So the plan was bad.
- Akira: The plan was fine. The plan was for a different world.
- Pedro: About the eighty—
- Akira: [over] You know what my coach used to say?
- Pedro: Something wise.
- Akira: "Pockets." Just that. Hands in your pockets, walk out. I thought it was about fighting.
- Akira: I think he just didn't want to pay people. Here. Free gym. For life, or until Saturday.
- Ms. Viola: Don't listen to either of them, baby. Always hit first. That's how I got my husband.

## Barks (gym regulars; all adults)

- Regular: She photographed the rules wall. She said it was "voice".
- Frank: "Unwilling." I had it the whole time.
- Nephew: Auntie, can I go back to bed now? Auntie. Auntie.

## Notes for MISSIONS

- Built already: the `spar` scene, `pickUp`, `deliver`, fragile cargo, `deadlineHour`, `scene` with a reply picker.
- New, small: the "exactly two" rule in the spar scene (count clean hits; today it ends on three either way); a second
  `fragile` label for the rider objectives (the type allows one per mission: either make it one label, "the load", or add an
  optional per-objective label). Riders are not shown in the truck (no passenger seats exist): a line each on pick-up carries it.
- The coffee cart is a prop and a `pay` ring by the post office steps; no shop interior is needed.
- "Pockets" is said here once, and Akira undercuts it. Act 2's bar scene (ACT2-03) is where it is said in earnest, by a man who
  has decided to believe it.

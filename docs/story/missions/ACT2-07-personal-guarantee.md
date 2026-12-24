# ACT2-07 Personal Guarantee (`pico-personal-guarantee`)

Second draft, 24 Dec 2026 (lane STORY). Replaces the first draft, in which Stavros explained the plot from a speaker. Same id
and `pico.stavros.truth`; new flags `pico.kyle.filed` and one of `pico.stavros.hid` / `.returned` / `.small`.

Who: Pedro (Stavros rides with him). Where: Mothhouse's loading dock (venue `club`, the Yards), then right across the map to the
stage door of The Alder Theatre (Alder). Hours: 04:20 to 07:00. Requires: `pico-shutter-down`, `pico-flip-week`.
Giver: Stavros, by phone, at 04:20. Act 2.

## The scene

Stavros calls at twenty past four. His crew has gone, his back has gone, there is an inventory at seven and six cases have to
be "somewhere else" by then. Pedro goes, because Pedro goes. He is not told that he is stealing. He is not told from whom.

What each wants and cannot say. Stavros: six speakers out of Kyle's sight before Kyle counts them, and for Pedro not to read a
single label. Pedro: to be asked properly, once, by this man, for anything. Kyle, who turns up: an audience for a toast.

The player finds everything out by doing it: by the tags on the cases, by who is driving behind, by a sheet of paper on the
dashboard that nobody stops him reading. And then he hears a man he has met twice say the name of his own street.

## Objectives (play terms)

1. The call (`timer` 6 s with lines). Drive to the dock by 05:00 (`goTo`, in the truck).
2. Load out: six cases, on foot (`collect`, six points inside the dock door, item `case`). Each case shows its tag when picked
   up (a HUD line): five say "K.S.", one, the smallest, says "YANOS SOUND 1994".
3. Stavros gets in (`pickUp`, item `rider:stavros`). Mission `fragile`: "PA gear", hp 5.
4. Beat Kyle's car to the Alder Theatre (`race`, rival `Kyle`, a fixed route of about 2.4 km through the Wexcombe and Gantry
   districts, `rivalSpeed` set so that a clean drive wins by twenty seconds and one wrong turn does not; `cargo: true`). His
   car pulls out of the alley as you leave. Stavros says he is going to his gym.
5. Unload at the stage door before he arrives (`spots`, six points on the dock, prompt "F  Set it down", item `case`,
   `timeLimit` 75 s).
6. Stay behind the truck (`stakeout`, 40 s, slack 2 m, events below). Kyle and Whit. They do not look at the truck.
7. Read the sheet on the dashboard (`scene: guarantee`; like the sleeve in ACT1-01: F shows it; three lines).
8. Stavros (`scene: stavros-truth`, reply picker, three rounds).
9. The choice (`fork`, three rings at the stage door).
   - **Leave them here** (`pico.stavros.hid`): the cases stay on the dark stage. Stavros has something Kyle wants. So do you:
     you know where it is.
   - **Take them back** (`pico.stavros.returned`): a second drive, 2.4 km, the dock by 07:00 (`goTo`, `timeLimit` by the
     clock). Stavros says nothing the whole way. Kyle's count comes out right.
   - **Take the small one** (`pico.stavros.small`, sets `pico.piece.bins` at half): five go back as above; the one that says
     YANOS SOUND 1994 goes to Pistachio Arms. He offers it. He does not offer it twice.

## Fail states

- `cargoBroken`: "Stavros: That case was worth more than my car. ...That is not a high number. But still."
- Lose the race: Kyle is at the stage door first. "Kyle: Stavros! And the warm-up guy! Are you... bringing me my own speakers?
  That's so proactive." (`spotted`; retry from the dock)
- Out of time on the dock (objective 5) or seen moving in the stake-out: the same fail, the same line.
- Wanted level 2 or more on arrival: "Stavros: Not with police! It looks like a theft!" (retry from the dock)

## Rewards

- $200 on "take them back" or "the small one" (the hundred for tonight and the hundred he kept in Act 1). On "leave them
  here" he pays nothing: "We are partners now. Partners don't invoice."
- Flags: `pico.stavros.truth`, `pico.kyle.filed`, the choice. The phone's pointer moves to `pico-exit-interview`.
- Toast: "Stavros told you the truth. He ran out of adjectives first."

## Dialogue

Step 1, the phone:

- Stavros: Pedro. It's me. Do you have the truck?
- Pedro: It is four in the morning.
- Stavros: Four twenty. I waited. Out of respect.
- Pedro: What is it?
- Stavros: Six cases. From the club to another place. Before seven.
- Pedro: Why before seven?
- Stavros: Because at seven it is after seven. Please.
- (He has never said please. The line ends there.)

Step 2, the dock (one line per case; Stavros stands where he can see the alley):

- Case 1: Pedro: "K.S." What is K.S.?
  - Stavros: Kalamata Sound. My company. Lift with the legs.
- Case 2: Pedro: This one says K.S. also.
  - Stavros: It's a big company.
- Case 3: Pedro: You told me your company was Yanos Sound.
  - Stavros: It was. Then it rebranded. Everyone rebrands. Keep lifting.
- Case 4: (no line; Stavros is looking at the alley)
- Case 5: Stavros: Faster, my friend. Faster is beautiful.
- Case 6, the small one: Pedro: "Yanos Sound. Nineteen ninety-four."
  - Stavros: Careful with that one.
  - Pedro: It is the smallest.
  - Stavros: Careful with it anyway.

Step 4, in the cab. Kyle's car pulls out behind them:

- Pedro: That is Kyle.
- Stavros: Kyle goes to his gym at five. He is very disciplined. Turn left.
- Pedro: His gym is the other way. Akira told me. He tried to buy it.
- Stavros: Then he goes to a different gym. Left! Left.
- (if the player falls behind) Stavros: Pedro. I am going to ask you to drive in a way I will deny later.
- (a hard impact) Stavros: The small one! Is the small one—
- Pedro: You only ask about the small one.
- Stavros: It has the best voice. Drive.
- (passing under the elevated line) Stavros: I did my first party two blocks from here. Ninety-four. Six speakers and a
  borrowed van.
- Pedro: Where?
- Stavros: You'll see where.

Step 5, the stage door of The Alder Theatre (dark; a chain; Stavros has the key):

- Pedro: You have a key to a closed theatre.
- Stavros: I have had this key for thirty years. Nobody ever asked for it back. Inside. Quick.
- (on the last case) Stavros: Behind the truck. Now. Don't breathe like that.
- Pedro: Like what?
- Stavros: Like a witness.

Step 6, the stake-out. Kyle's car stops across the street. Kyle and Whit get out and look up at the theatre. Lines are heard
as subtitles; the HUD events are the plain notes.

- 5 s: "Kyle and Whit. They are not looking at the truck. They are looking at the building."
- Kyle: Open Air first. Then this. Phase two.
- Whit: It's so... dormant. I love a dormant asset.
- 15 s: "Kyle takes a card out of his jacket and reads from it."
- Kyle: "Neighbours. Friends. When I first came to this block—" Is "came to" right? Or "discovered"?
- Whit: "Discovered" tests badly.
- 25 s: "Whit is filming him. Kyle starts again."
- Whit: Which block is it, though? For the Sunday?
- Kyle: The one with the pipe place. Kosciuszko. I filed yesterday. Last Sunday of the month.
- Whit: Is there, like, a community there already?
- Kyle: There will be. I've written them a toast.
- 38 s: "They get back in the car. He is still holding the card."

Behind the truck, as the car goes:

- Pedro: He said Kosciuszko.
- Stavros: It's a street. He likes streets.
- Pedro: It is my street.

Step 7, the sheet (F; three HUD lines, then Pedro):

- "INVENTORY: MOTHHOUSE MAIN SYSTEM. OWNER: K. STRAND."
- "GUARANTOR: S. YANOS, PERSONALLY. SECURITY: ONE HOUSE, BAYSIDE."
- "ITEM 31: CABINET, SMALL, 1994. OWNER: S. YANOS. VALUE: $0."
- Pedro: K.S. is not Kalamata Sound.

Step 8, Stavros (he sits on the small case). Round 1:

- 1 "These are Kyle's." → Stavros: They are in dispute. It's a beautiful, complicated—
  - Pedro: [over] I just stole from Kyle. I have done it already. Tell me what I did.
- 2 "What is a personal guarantee?" → Stavros: It's a formality. Like a handshake, with a lawyer in it.
- 3 (says nothing; holds up the sheet) → Stavros: You read it. Of course you read it. I left it on the dashboard. Thirty years
  of promoting and I leave it on the dashboard.

Round 2 (whatever was picked, he lies once more, and it is a smaller lie):

- Stavros: If the Fridays do badly, I pay a little. It is normal.
- 1 "With a house." → Stavros: With a house.
- 2 "Does your wife know?" → (with `pico.stavros.asked`) Stavros: You asked me that already. In a bathrobe. The answer is the same.
  (otherwise) Stavros: No.
- 3 "How many Fridays went badly?" → Stavros: All of them. Since he made it a brand.

Round 3 (he has stopped saying "beautiful"; every line here is plain):

- Stavros: I thought, six cases. If I have six, he has to talk to me. That's the plan. That's all of it.
- Stavros: Kyle bought this building. Did you know? I threw my first party on that stage. He's going to put a gym in it.
- 1 "Why did you not ask me?" → Stavros: Because you would have said yes. And then it's on you too.
  - Pedro: I said yes anyway.
  - Stavros: I know. I counted on it. I'm sorry. Both are true.
- 2 "He is taking my street." → Stavros: He takes what's in front of him. He thinks that's what looking is.
- 3 "What do you want me to do with them?" → Stavros: I don't know. I've been promising things for so long I don't know what I
  want. You choose.
  - Pedro: No.
  - Stavros: Pedro—
  - Pedro: [over] You are fifty-two. Choose something.
  - (He does not. The fork opens.)

Step 9, by choice.

Leave them here:

- Stavros: Then we have something of his.
- Pedro: You have something of his. I have a key to a theatre.
- Stavros: I didn't give you the—
- Pedro: You will.
- (He does.)

Take them back (in the cab; one exchange, at the end):

- Stavros: ...
- Pedro: You can say something.
- Stavros: I'm trying to find a thing that isn't a promise.
- Stavros: Here. A hundred for tonight. And the hundred from the warm-up. I always meant to.

The small one:

- Stavros: That one's mine. It says so. Value, zero.
- Stavros: Take it. For whatever you're building. You're building something, you count money on a roof.
- Pedro: How do you know about the roof?
- Stavros: Everyone can see the roof, Pedro. It's a roof.
- Pedro: There is a horn. My uncle's. It does not work.
- Stavros: Then it needs a friend. Take it before I think about it.

Last line of the mission, all paths (Pedro alone, driving home, first light on the elevated line):

- Pedro: Last Sunday of the month. Qué vaina. He even has a toast.

## Barks (dawn; all adults)

- Regular (a street sweeper driver, at the dock): Every morning, speakers. This morning, speakers leaving. That's new.
- Passer-by (by the theatre): They say it's going to be a gym. They said it was going to be a theatre again, before that.
- Regular (under the el): Somebody's truck went through here like it owed money.

## Notes for MISSIONS

- Built already: `collect`, `race`, `spots` with `timeLimit`, `stakeout` with events, `fork`, `scene`, fragile cargo.
- New, small: HUD text per `collect` point (the tags: today `collect` has one `item` and no per-point text: use `say` on six
  `pickUp`s if simpler); subtitles during a `stakeout` (its `events` are toasts: the Kyle and Whit lines need `say` timed the
  same way); the `guarantee` scene is the `sleeve` scene with other text.
- The Alder Theatre exists as a landmark (`alder-theatre`); only its stage door and dock are used. No interior is needed.
- Stavros stops saying "beautiful" at round 3 and does not say it again until the last line of ACT3-07. Hold that everywhere.

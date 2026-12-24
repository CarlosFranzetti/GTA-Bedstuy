# ACT3-08 El Huracán (`pico-huracan`)

First full page, 24 Dec 2026 (lane STORY). The finale. Nobody is shot in it and nobody is hit.

Who: Pedro, then Adele, then Lana, then Pedro (three scripted switches). Where: Kosciuszko Street between the pipe shop and the
school yard gate, the roof of Pistachio Arms, the Kosciusz-K-O-Mat, Mossbell's side door (the Block). Hours: 10:00 to 20:00 on
the Sunday. Requires: `pico-brooklyn-lights`, `pico-permit`, `pico-fight-night`, `pico-stavros-chooses`. Giver: Tito, on the
roof, at ten: "Your uncle's looking at the street." Act 3.

The crowd is adults: no child or teenager is spawned inside the closed street while the mission runs (the same simple rule
as every story mission; there is a bar, and the lead's line does not bend for a nice afternoon).

## The scene

The street is closed with Sal's van at one end and the school yard gate at the other. The frame stands outside the pipe shop
with whatever the player managed to ask for bolted into it. Everything that happens today was earned somewhere else on the map.

Three people, three jobs, one afternoon. Pedro builds it. At noon the power goes, and Adele, who has not sat down in this
story, runs a street the way she runs a ward. Lana takes the far end, where a man in a vest has set up a table with a tablet
on it. Then Pedro plays six minutes, and at some point in them he has to decide whether to switch the horn in.

What each wants and cannot say, one last time. Pedro: for it to sound like a Sunday in Rebolo, to people who have never been.
Adele: to sit down. Lana: to see her work with nobody else's name on it. Kyle, if he comes: to be handed something.

## Objectives (play terms)

**Pedro, morning.**

1. The roof (`interact` "F  Unbolt it"). Carry the horn down (`goTo` the frame; `fragile` "Wilfrido", hp 2).
2. Build (`spots`, one point per piece owned, prompt "F  Fit it", a line from whoever gave it).

**Adele, noon.** The power is cut at the pole. (By `pico.kyle.exposed`: two of Kyle's guards with a hired cherry-picker. By
`pico.kyle.terms` or anything else: Whit, alone, with a pair of pliers and a video about it.)

3. Find power (`spots`, up to four sources, any order, prompt "F  Run the cable"; each exists only if earned):
   the K-O-Mat's dryer line (always: Doña Marisol), Mossbell's extension reel across Throop (`pico.piece.columns`), the school
   yard's outdoor socket on Mr. Dixon's key (`pico.permit.won`), the hospital generator in the back of Junior's dollar van
   (`pico.piece.generator`). Three sources run the whole rig. Two run it without the subs. One runs a horn and a turntable.
4. Three people need something (`interact` each): Sister Odell wants shade; Frank has heatstroke and a crossword; Sgt. Kowalski
   has a chair and nowhere flat to put it.

**Lana, two o'clock.** The far end of the street.

5. The table (`scene: the-gate`, the door from ACT2-02 turned round: eight arrivals, and the only answer the card offers for
   seven of them is "In"). The eighth depends on Act 3: Kyle, with ice and a wristband (`pico.kyle.terms`); Kyle's lawyer with
   an envelope (`pico.kyle.exposed`); or nobody, and Lana looks at the corner unit instead (`pico.lana.shop.kyle`).
   With `pico.permit.lost` and no later fix, the table is a real barrier with guards and wristbands, and Lana's job is
   reversed in earnest: she has to get eight neighbours past it, one outfit at a time.

**Pedro, four o'clock.**

6. The set (`djSet`, venue `street`, 6 minutes). Start meter: 20, +6 for each piece, +3 for each district side job done, +5
   for each of Margo or Remy at level 3, +10 `pico.permit.won`, +10 `pico.mural.huracan`. Taste: everything, in turn: the
   card shows whose corner of the crowd is loudest (the church, the gym, Sabor a Lunes' dancers, the Milk Run people) and the
   taste follows them. Clem plays along: +0.3/s while a disco or salsa record is on.
7. The horn (`interact` at the mixer, "F  Switch the horn in", offered from minute two; optional). The meter DROPS eight
   points at once: it is bright and strange and from somewhere else. If the player holds his nerve and does not switch it
   out for thirty seconds, the climb counts double to the end. This is the rule ACT1-02 taught on a Monday to six people.
8. Last record (`interact` "F  Leave it running"). The ending plays.

## Fail states

- The horn dropped on the stairs: "It is dented. It still works. Wilfrido dented it worse in 1989." (no fail; hp 0 costs 5
  points of start meter)
- The meter under 15 for 20 s: "The street goes back to its stoops. Clem unplugs. 'It's a Sunday. There's another one.'"
  Retry from objective 6.
- Wanted level 2 as any character: the street empties. Retry from that character's first objective.

## Endings (lines below)

- **The Block's Sunday**: `pico.permit.won` and Clem playing and the meter over 70 at the end.
- **Wristbands**: `pico.permit.lost` unrepaired, or `pico.lana.shop.kyle`, or `pico.exit.sold`.
- **Small Hours**: the block wins and somebody is missing (Adele at trust 0 works the shift; Clem never asked; Stavros sold).

## Dialogue

Objective 1, the roof:

- Tito: Forty birds and one horn. I'll miss the horn.
- Pedro: It is going sixty metres.
- Tito: That's what they all said. Jiménez. The Wongs. Go on. Take him down.

Objective 2, the pieces (one line as each is fitted):

- The frame: Connie: Torque it. Not like you're angry. Like you mean it.
- The columns: Reverend Tillman: Fifty years of sermons in those. Try not to convert anybody by accident.
- The subs: Pedro: Off a kerb, in the rain, ahead of a truck. Welcome.
- The amplifier: (dive) Akira: That's your amp. I'm not going to say anything. / (win) Sgt. Kowalski: I don't know that
  amplifier. / (lost straight) Lana: Give me the tape. I am not looking at that logo all day.
- The bins: Stavros: Left one's out of phase. It's always been out of phase. That's its character.
- The mirror ball: Rafa: The el cracked it in ninety-six. Hang it where the crack catches.
- The paint: Lucinda: Don't touch the gold. Gold takes a day.

Objective 3, noon. Everything stops mid-bar.

- Adele: Okay. Nobody move the patient. Who has a socket?
- Doña Marisol: Dryer three is two-twenty. Take it. Mrs. Ortiz's towels can wait.
- Mr. Dixon: The yard socket. Not the hall. I'll stand at the door of the hall.
- Reverend Tillman: The reel reaches. It reached for the fish fry in oh-nine.
- Junior: (the dollar van, the generator strapped in the back seats) Where do you want your hospital?

The cut, by path:

- Whit (alone at the pole, filming himself): Hey guys. So sometimes leadership means making a hard—
  - Adele: Give me the pliers.
  - Whit: These are a symbol.
  - Adele: They're pliers. Give them to me. Then go and help that woman with the trays. You have hands.
  - Whit: I'm not really a— what's in the trays?
  - Neide: Cheese bread. Four hundred. Take two trays. Nobody takes one.
  - Whit: (carrying) ...It's cheese bread. It's so heavy. Why is everything heavy?
- Guards (with `pico.kyle.exposed`): Guard: We're just contractors, ma'am.
  - Sgt. Kowalski: (not getting up) So am I. Eleven days. Come down off the pole.

Objective 4:

- Sister Odell: Young lady, you have not sat down since I got here.
- Adele: I'm fine.
- Sister Odell: I didn't ask how you were. I said sit.

Objective 5, the table at the far end (speaker `Courier`, the lead from the van lot, in a clean shirt, no fleece):

- Courier: He told me to check wristbands. I'm on my last day. I'm not checking anything.
- Lana: Then sit there and look official. Collar down.
- The eighth arrival, Kyle (with `pico.kyle.terms`; a bag of ice in each hand, a wristband on):
  - Kyle: I brought ice. Is ice— I didn't know what the thing was.
  - Lana: Ice is the thing.
  - Kyle: I'm wearing the— do you need to see the—
  - Lana: No.
  - Kyle: Nobody's checking it.
  - Lana: Nobody is checking anything. That is what it is, Kyle. Bar is on the left.
  - (Neide puts a plate in his hands before he reaches it. He stands holding the plate and the ice.)
  - Kyle: I didn't pay for this.
  - Neide: Eat. Then you carry chairs.

Objective 6 and 7, the set.

- Minute one: Yesenia: ¡Primo! Mamá is on the phone! She says it's too quiet!
- A church record: Sister Odell: Now that's the cobbler one.
- Minute two, the prompt appears: Clem: (over his shoulder, not stopping) You going to plug your uncle in or just look at him?
- The horn goes in; the meter drops: Stavros: What is that? Pedro! It's all top!
  - Rafa: Mijo. What is this.
  - Pedro: Thirty seconds.
- It climbs back: Clem: Oh. Oh, I see. It sits on top of me. All right. I can hold that up.
  - Akira: (both hands out of his pockets, on the barrier) Huh.
- Past 80: Tanya (2B): I'm not writing a letter! I want that known! I am NOT writing a letter!
- Last twenty seconds: Pedro: This one is for a man who dented it in eighty-nine.

Objective 8 and the endings.

The Block's Sunday (dusk; the rig running with nobody at it; Adele in Kowalski's chair, asleep, a plate on her knee):

- Lana: She sat down.
- Pedro: Do not wake her.
- Lana: I am not a monster. ...You asked. After the Sunday.
- Pedro: It is still the Sunday.
- Lana: So ask me Monday.
- (Pedro's phone: a video call. A corner in Rebolo, morning, an old woman holding the phone up to the sound.)
- Pedro: ¿La oyes, Mamá? / Can you hear it?

Wristbands (the same street, barriers, a sponsor's arch; Pedro at better equipment, well paid; the horn on the roof behind
him, pointing at all of it, not connected):

- Kyle: Great set. Great for a Sunday.
- (Pedro's phone, a text.) Clem: Heard you through the wall again. Still didn't peak.

Small Hours (the block's Sunday, with a gap in it):

- (Adele missing) Pedro puts a plate on the empty chair. Junior takes it to the hospital in the van.
- (Clem missing) Remy, or nobody, at the desk: "There's a hole at sixty hertz the shape of a person."
- (Stavros sold) A text at dusk. Stavros: I can hear it from the bridge. It has no bottom. It's beautiful anyway. I'm sorry.

After the credits: free roam as all three; the Huracán plays the last Sunday of every month (a repeatable six-minute set).

## Barks (the street; all adults)

- Regular: The man from the lofts is carrying chairs. Someone tell him he can stop. No, don't.
- Dancer: I came for the cheese bread. I'm staying for the bass player.
- Octavio: The ice is from Bravado! Write that down! The GOOD ice!
- Posy: (two metres away) It's actually from both of us.

## Notes for MISSIONS

- Every number in the start meter is a flag that exists in this draft's pages; the finale is where they are all read.
- New venue row `street` in `gigs.ts` with a rotating taste table (as ACT3-05's walk-outs) and the horn rule (a one-shot
  minus 8 and a doubled climb: the "risk" rule from SIDE 1 on a button instead of a record).
- Three scripted switches. Today a switch saves and reloads the page: three reloads in a finale is not acceptable; STORY2.md.
- The rig is a prop built from the piece flags: nine parts, each present or absent (the art seat; an original object).
- Music: the set uses the game's own openly licensed and synthesised records. No lyric is written here and none is needed.

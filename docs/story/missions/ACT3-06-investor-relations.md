# ACT3-06 Investor Relations (`pico-investor-relations`)

First full page, 24 Dec 2026 (lane STORY).

Who: Lana, then Pedro. Where: the top floor and terrace of Bobbin & Thimble Lofts, and the roof of Pistachio Arms across the
street (the Block). Hours: 19:00 to 23:00. Requires: `pico-paint-job`, `pico-permit`. Giver: an invitation on heavy card,
addressed "To Our Founding Neighbours", under every door on the block. Act 3.

## The scene

Kyle has invited the whole block to the room on top of his building. There is a string trio, a table of very small food, and
eleven guards with earpieces under a man whose badge says Head of Guest Experience. At eight o'clock the guests are: four
investors, two people filming, and Whit. Nobody from the block has come. Then Lana does, in a coat she priced herself.

She has three things. The inventory sheet with Stavros's house on it (ACT2-07). The MOTH ledger, if she took it (ACT2-06). And a
notebook: everyone who has ever owed her, in pen. Pedro is on his own roof, thirty metres away, level with the terrace, with a
horn that works. That is the signal if it goes wrong.

What each wants and cannot say. Lana: a door with her name over it. Kyle: one neighbour to walk in on their own. He has that
now, and she has come to end him.

The turn: he offers her the shop. Ground floor of this building, her name on the glass, two years free. It is real, it is
exactly what she wants, and he means it kindly.

## Objectives (play terms)

1. The door (`talkTo` the Head of Guest Experience; the outfit check from ACT2-03: Lana always passes; she corrects his collar).
2. The room (`timer` 20 s; overheard lines; the mural's top edge shows through the glass).
3. The terrace, Kyle (`scene: the-list`, reply picker, four rounds).
4. The choice (round 4).
5. By choice:
   - **The room**: the guards come for her phone. As Pedro: sound the horn from the roof (`interact` "F  Switch it in": the
     terrace staggers for 6 s), cross the street, and get her down six floors (the built brawl: three guards on the stairs, the
     Head on the landing; fists and what is lying about). Then `escapeRadius` 150 m together.
   - **The roof**: no fight. Lana walks out through the front door (`goTo` the street).
   - **The shop**: Lana goes down to the ground floor and looks through the glass (`goTo`; `interact` "F  Look"). Pedro,
     on the roof, sees the light come on.

## The choice (objective 4) and what it sets

- **The room** (`pico.kyle.exposed`): she reads the ledger to his investors. Open Air's "logistics partner" pays its couriers
  from Kyle's token. The application is withdrawn by morning (`pico.permit.won` is set if it was lost). Stavros's guarantee is
  now a lawyers' matter and will take a year. Kyle is finished on this block and knows who did it: the power cut in the
  finale is his.
- **The roof** (`pico.kyle.terms`): she tells him alone, and names terms: withdraw the application, tear up the guarantee,
  write the pipe shop a five-year lease. And: "You can come on Sunday. You carry something." The permit is won. He is
  invited, for nothing, and does not know what to do with it. The power cut in the finale is Whit's, on his own.
- **The shop** (`pico.lana.shop.kyle`): she keeps the ledger closed. The permit stays as the hearing left it. Her name goes
  on the glass on Monday. Pedro saw. The list gets its last line, and it is her own name.

## Fail states

- As Pedro, knocked down on the stairs: wake at Wexcombe; "Adele: Guards. Plural. Over a telephone." Retry from the horn.
- Lana leaves the terrace before round 4 (more than 15 m): the evening ends; the invitation comes again next week.
- With armed guards (when people who shoot back exist): the Head and two others draw on the landing; cover is the stairwell;
  the page is otherwise the same. Until then they are fists and a lot of earpieces.

## Rewards

- One of the three flags. `pico.stavros.free` on "the roof". Lana's shop fund is spent in the finale on "the room" and "the
  roof" (the bar, the ice), and is not needed on "the shop".
- Toast (room): "Four investors left before the dessert. It was a very small dessert."
- Toast (roof): "Kyle Strand has been invited to something. He has asked what to wear."
- Toast (shop): "PORSKAIA, in gold, on glass. Lucinda did the letters. She charged by the letter."

## Dialogue

Step 1, the door:

- Head of Guest Experience: Good evening. Founding neighbour?
- Lana: Third floor, across the street, six years.
- Head of Guest Experience: You're the first. Like, of anyone. We had a tracker.
- Lana: Your collar is inside your earpiece wire. (She fixes it.) Now you are in charge.

Step 2, the room (overheard):

- Investor: Is this the community? Is she the community?
- Whit: The vans are fine. The vans are resting. It's a seasonal business now.
- Investor: Kyle, the wall outside says "El Huracán". Is that us?
- Kyle: It's a bilingual heritage wordmark.

Step 3, the terrace. Kyle has a card in his hand. He puts it in his pocket when he sees her.

- Kyle: You came. Somebody came. I'm Kyle. I'm so glad you— sorry. I'm doing a thing with my hands.
- Lana: Lana Porskaia. You know my work. Your doormen are wearing it.

Round 1:

- 1 "I keep a list." → Kyle: Of what?
  - Lana: People who owe me. A photographer, since 2019: one credit. A magazine: four hundred dollars. A bouncer: a coat.
  - Kyle: Am I on it?
  - Lana: You are a whole page.
- 2 "Nobody is coming, Kyle." → Kyle: It's early. People here eat late. Do people here eat late?
- 3 "Nice wall." → Kyle: Thank you! The artist really got my brief. (with `pico.credit.lana`) Your name's on it. I saw. I
  thought, good, she's with us.

Round 2 (she puts the inventory sheet on the rail):

- Lana: Stavros Yanos. One house, Bayside. For speakers you bought and he rents back from you.
- 1 "Why his house?" → Kyle: It's standard! It's— everyone signs those. My dad made me sign one for a car.
- 2 "He threw his first party in the theatre you bought." → Kyle: I know. That's why I bought it. I thought he'd be pleased.
- 3 (says nothing) → Kyle: You're doing the thing the DJ does. The looking.

Round 3 (only with `pico.lana.moth`; otherwise she uses Corinne's card and the Plush livery on his permit application):

- Lana: And this is your token. Paying Whit's drivers. At night.
- Kyle: That's the incentive pool. That's wellness.
- Lana: Sergeant Kowalski calls it something shorter.
- Kyle: (he looks through the glass at the four investors) ...What do you want?

Round 4, the choice. Before she answers:

- Kyle: Wait. Before you say. The ground floor here is empty. Corner unit. Good light.
- Kyle: Your name on the glass. Two years, no rent. I'm not— it's not a bribe. I've seen what you do to a doorman.
- Kyle: I just want one person on this street to have a reason to say hello to me.

- 1 "Everyone inside should hear this." (the room)
  - Lana: (through the door, not loudly) Excuse me. Which of you put a boat in MOTH?
  - Investor: ...I did.
  - Lana: Come and read something.
- 2 "Withdraw it. Tear up the guarantee. Five years for the pipe shop. And come on Sunday." (the roof)
  - Kyle: Come as what?
  - Lana: As a man from across the street. You carry something. Ice, probably.
  - Kyle: I've got wristbands. I had them made.
  - Lana: Wear one if you like. Nobody will check it.
  - Kyle: ...What do people bring? Is there a thing people bring?
- 3 "Which corner?" (the shop)
  - Kyle: Northwest. Morning light.
  - Lana: (she closes the notebook) Show me.

Step 5, by choice.

The room (Pedro, on his roof, sees two guards take her elbow):

- Pedro: (to the horn) Okay, viejo. Not a ferry. A fire alarm.
- (The horn. On the terrace: glasses, the trio, a very small tray.)
- Head of Guest Experience: (on the stairs) Sir! This is a private community event!
- Pedro: I am the community. I live across the street.
- Lana: (on the fourth landing, a guard's earpiece in her hand) You took four minutes.
- Pedro: There are six floors.
- Lana: There were six floors for me also.

The roof (Lana on the pavement; Pedro calls down):

- Pedro: I had the horn ready!
- Lana: I know. Half the block could see you. Stand down. He is bringing ice.

The shop (the ground-floor unit, empty, the street lamp through the glass; Pedro's roof, far off, one figure standing):

- Lana: Good light.
- (She takes out the notebook and writes. The HUD shows the line: "L. Porskaia. One Sunday. Owed.")

## Barks (all adults)

- Passer-by: They had a party up there. With a harp or something. Nobody went. I didn't go. Did you go?
- Tanya (2B): I got the card. Heavy card. I'm using it to level my table.

## Notes for MISSIONS

- Two scripted character switches (Lana to Pedro) on "the room": the switcher saves and reloads today; see STORY2.md.
- The top floor and stairs of `bobbin-lofts` are an interior that does not exist. Fallback until it does: the party is on the
  forecourt under a marquee, the "six floors" become the scaffold from ACT3-02, and the horn still sounds from the roof.
- No guard is killed by the script. With fists the brawl ends when four are down or have backed off.

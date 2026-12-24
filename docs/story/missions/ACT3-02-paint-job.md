# ACT3-02 Paint Job (`pico-paint-job`)

First full page, 24 Dec 2026 (lane STORY).

Who: Lana. Where: Paintbox Row (Ironside, the far northeast), the street wall of Bobbin & Thimble Lofts and the Kosciusz-K-O-Mat
(the Block). Hours: 10:00 to 02:00. Requires: `pico-parts`. Giver: Pedro's text to Lana ("It needs a face."). Act 3.

## The scene

A picó has a painting on it: that is half of what it is. Pedro's uncle's had a hurricane in sunglasses. Lana knows who painted
every awning on Paintbox Row: Lucinda Paz, 64, a sign painter who charges by the letter and has never once been allowed to
sign a wall. Lucinda is busy. Kyle has hired her to paint four storeys of "heritage" on the side of his lofts, facing Pedro's
roof. The brief says: "Authentic local energy. No specific locals."

What each wants and cannot say. Lucinda: her name on a wall, once. Lana: the same thing, about everything. Kyle's assistant,
who approves the wall by phone: to get through the day without being asked to decide something.

The turn: Lana does not take Lucinda off Kyle's wall. She gets the hurricane ONTO it, one approved "element" at a time, in
Kyle's own words, on Kyle's money.

## Objectives (play terms)

1. Drive to Paintbox Row (`goTo`, Lana's van). Talk to Lucinda on her ladder (`talkTo`).
2. The fork: **pay her** from the shop fund (`pay` $600: she paints a banner in a day; the wall stays Kyle's) or **the wall**
   (go on to 3). Paying is always allowed and costs Lana a month of her shop.
3. The approvals (`scene: brand-call`, reply picker, four rounds, at the foot of the scaffold on Kosciuszko). Each round Lana
   describes one piece of the hurricane to Kyle's assistant. Say it plainly and it is refused; say it in his language and it is
   approved. Three approvals of four are needed.
4. Hold the lines (`spots`, five points up the scaffold, prompt "F  Hold the chalk line", on foot, at night: 21:00 to 02:00).
5. The banner for the rig itself (`interact` at the K-O-Mat's bench, "F  Feed the hem", 4 presses, with Doña Marisol).
6. The corner of the wall (`fork`, two rings at the foot of the scaffold): whose name goes in the bottom corner.

## The choice (objective 6)

There is room for one name, small.

- **Lucinda's** (`pico.credit.lucinda`): her first signature in forty-one years. Lana adds one line to her list.
- **Lana's** (`pico.credit.lana`): the first thing in Brooklyn with her name on it, and it is on Kyle's building. Lucinda says
  "Sure" and paints it perfectly. In ACT3-06 Kyle has read it.

## Fail states

- Fewer than three approvals: "Assistant: Love the passion. We're going with a gradient." Retry the call tomorrow; or pay.
- Seen on the scaffold by building security (wanted level 1 during objective 4): "Lucinda: I'm paid to be up here. You're
  a woman with a string." Lose the star and come back.
- The van towed (left on the hydrant by Paintbox Row for 60 s): the side job Pound, then retry.

## Rewards

- `pico.piece.paint`; one `pico.credit.*`; `pico.mural.huracan` if the wall was won (the finale's street has a four-storey
  hurricane over it, and Kyle paid).
- Toast (wall): "Heritage, four storeys, weatherproof. Invoice to K. Strand."
- Toast (paid): "Six hundred dollars. It is a very good banner. Lana has written the number down."

## Dialogue

Step 1, Paintbox Row (Lucinda does not come down):

- Lana: Lucinda Paz. You did the fish shop. The gold drop shadow.
- Lucinda: Nineteen ninety-eight. They painted over it in grey. Who are you?
- Lana: Somebody who noticed. I need a hurricane. In sunglasses.
- Lucinda: I'm on a wall till the thirtieth. Four storeys. For a man who says "elevated".
- Lana: What is on it?
- Lucinda: Nothing yet. He keeps approving the idea of a wall.

Step 3, the call (speaker `Assistant`, on Lucinda's phone, a tired adult voice):

- Assistant: Hi! Kyle's so excited. He just needs every element to feel, like, aligned.

Round 1, the spiral:

- 1 "A hurricane." → Assistant: Ooh. Weather is liability. No.
- 2 "A dynamic circular motif expressing momentum." → Assistant: Momentum! Yes. Approved.
- 3 "A swirl." → Assistant: Is it a logo? It sounds like somebody's logo.

Round 2, the sunglasses:

- 1 "Sunglasses. On the hurricane." → Assistant: Kyle doesn't do humour on exteriors.
- 2 "Eyewear. As aspiration." → Assistant: Aspiration is a pillar. Approved.
- 3 "It is looking at you." → Assistant: That's a no from legal and also from me.

Round 3, the palm trees and the sea:

- 1 "The Caribbean." → Assistant: Too specific. No specific locals, no specific oceans.
- 2 "A coastal palette honouring migration stories." → Assistant: "Stories." I can sell "stories".
- 3 "Blue." → Assistant: Which blue? He'll ask which blue. I can't today.

Round 4, the words EL HURACÁN, two metres high:

- 1 "The name of a sound system." → Assistant: Whose? No.
- 2 "A bilingual heritage wordmark." → Assistant: Bilingual! He'll cry. Approved.
- 3 "It says The Hurricane. In Spanish. Because it is one." → Assistant: ...Honestly? Fine. I'm leaving in June. Approved.

After:

- Lucinda: You just got that man to buy his neighbour's poster.
- Lana: He bought a dynamic circular motif. What he got is his business.
- Lucinda: Who taught you that?
- Lana: Eleven years of photo shoots. Nobody has ever paid me for a noun.

Step 4, on the scaffold (one line a point):

- Lucinda: Tighter. A line is a promise.
- Lucinda: Left hand. No. Your other left.
- Lana: Bozhe moi. Four storeys.
- Lucinda: You dress people. I dress buildings. Buildings don't suck their stomach in.
- (At the top, Pedro's roof is level with them, thirty metres off. He is asleep in the chair beside the horn.)
- Lana: (quiet) Idiot. Your face is going to be so big.

Step 5, the K-O-Mat:

- Doña Marisol: A banner. For the roof boy. What does it say?
- Lana: The same as the wall.
- Doña Marisol: And who pays?
- Lana: A man across the street. He doesn't know.
- Doña Marisol: (feeding the hem) Those are my favourite customers.

Step 6, the corner:

- Lucinda: There's a foot of wall left. Bottom right. That's where a name goes.
- (Lucinda's) Lana: Yours. Big enough to read from a bus.
  - Lucinda: ...Forty-one years. (She does not say anything else. She mixes the gold.)
  - Lana: (writing in her notebook) "Kyle Strand. One signature. Owed to Paz."
- (Lana's) Lana: Mine.
  - Lucinda: Sure.
  - Lana: You can say no.
  - Lucinda: I've said yes to worse people. Spell it.

## Barks (all adults)

- Passer-by (Kosciuszko): Is that... a storm? On the lofts? In shades?
- Regular: They said "heritage". I didn't know we had that one.
- Tanya (2B): I like it. I'm still writing a letter.

## Notes for MISSIONS

- All built kinds: `goTo`, `talkTo`, `pay`, `scene` (a reply picker whose right answer changes position each round: it does),
  `spots`, `interact`, `fork`. Lana as the player needs the character switch from a mission hook (exists; see STORY2.md).
- The mural is a texture swap on one wall of `bobbin-lofts` (art seat; an original painting, nothing traced).

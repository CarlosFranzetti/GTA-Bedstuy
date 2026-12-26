# PICÓ: ten loading-screen scenes (for the art seat)

Lane STORY, 24 Dec 2026. The owner: load and splash screens "related to the story", in the spirit of the pictures he sent,
"not identical". Each scene below is from a mission in `docs/story/`. All ten are ORIGINAL compositions written from the story:
no pose, framing, panel layout, lettering or figure taken from his reference pictures or from any game's art. The pictures
he sent are not in the repository and were not used to write this page.

How to read a scene: one figure dominates (three quarters of the frame or more), one prop tells you their job, the place is
two or three shapes behind them, and the light is one of the two in `docs/swarm/art/DIRECTION.md` (late-afternoon haze or
sodium night) unless the scene says otherwise. No lettering on clothes. Signs in the background use invented names only.
Everybody shown is an adult. Captions are one line, in the game's own type, set low.

Order for a first boot: 1, 4, 2, 7, 3, then by seed. Scenes 6, 9 and 10 show things from Acts 2 and 3: hold them back until
the player has reached that act (the loader can read the mission log), so a loading screen never gives away an ending.

| # | Scene (mission) | Who, and what they wear | The prop | Place | Light | Mood | Caption |
|---|---|---|---|---|---|---|---|
| 1 | **The Horn** (ACT1-01, the roof) | Pedro, 31, lean, a mustard bomber open over a white vest, record bag across his back, one foot on the parapet, looking down at the street and not at us | a grey flared horn bolted to the parapet beside him, as tall as his chest, a pigeon asleep in its mouth | the roof of Pistachio Arms: white stucco, a sage green band, a coop behind; across the street the old sewing factory with a new floor on top | late-afternoon haze, the horn's rim catching it | wanting something and not saying it | "It does not work. Yet." |
| 2 | **Just to Look** (ACT1-01, THE WAX MUSEUM) | Pedro from behind and a little above, shoulders up, an envelope sticking out of his back pocket; Ms. Odette, 60s, cardigan, reading glasses on a chain, watching him over a counter | a record held up to the window so the light comes through the sleeve's ring wear; the envelope | bins of records running away from us, a deli counter that became a shop counter | daylight through a dusty window, warm | a man about to do the wrong thing happily | "The envelope said RENT." |
| 3 | **Clem's Corner** (ACT1-04) | Clem, 61, seated, a long wool coat over two more layers, knit cap, clean grey beard, big hands on his knees; he is looking straight at us, amused | a hand-lettered cardboard sign leaning on a milk crate with a small radio on it; a torn poster in his fist | a black-painted factory wall; a queue of legs and good shoes going out of frame; a velvet rope's shadow across his feet | sodium night, one hard club light from the side door | a man who was here first | "Watch your car: $0. Tell me a joke: $0." |
| 4 | **Size Medium** (ACT1-05) | Lana, 29, tall, platinum bob, a man's overcoat worn like armour, a tape measure round her neck; one eyebrow; she is holding a jacket at arm's length by two fingers | the jacket, its zip pulled out toward us; four garment bags over her other arm | church basement steps, a rail of coats, a hand-written price card | flat basement fluorescent from above, daylight from the stair | being judged, accurately | "The zip is from 2017. The store is a liar." |
| 5 | **Great Loss** (ACT1-06) | Akira, 44, compact, flattened nose, grey gym hoodie with the sleeves pushed up, wraps on his hands, one glove unlaced and held in his teeth; behind his shoulder Ms. Viola, 70, in a tracksuit, fists up, delighted | the glove; a speed bag blurred at the edge of frame | an old body shop: one ring, a roll-up shutter half down, a wall of rules too small to read | daylight under the shutter, dust in it | a plan that worked, which is the problem | "Hit me twice. Properly. Then stop." |
| 6 | **Some of the Box Is Candles** (ACT2-01) | Pedro at the wheel, three-quarter view through the windscreen, a grey fleece zipped to the chin that does not suit him; Stavros reflected in the wing mirror in a bathrobe and good shoes, hand half raised | a sealed grey box on the passenger seat with a seat belt across it; the dashboard's soft blue glow | a yard gate behind a dark theatre; a patrol car's tail lights far down the street | sodium night outside, cold blue inside the van | two men agreeing they never met | "Steve rated you five stars." |
| 7 | **Triage** (ACT2-04) | Adele, 34, standing, scrubs under an open parka, hair tied up with a pen, a paper coffee cup in one hand and a stack of flyers in the other; she is the only person in the frame not sitting | the flyers, fanned; a coffee urn with a queue of tired people behind it | a bare warehouse floor at eight in the morning: folding chairs, a roll-up door a third open, a booth on pallets | hard low morning sun through the gap, long shadows of chairs | awake while the city sleeps | "A party at 8 a.m. Bring someone who works nights." |
| 8 | **Bilingual Heritage Wordmark** (ACT3-02) | Lana on a scaffold plank four storeys up, coat off, sleeves rolled, a chalk line taut in both hands; Lucinda Paz, 64, in a paint-stiff boiler suit and a headscarf, above her on a ladder with a brush of gold | the chalk line cutting the frame corner to corner; a tin of gold enamel | the side wall of the lofts, a painted hurricane in sunglasses rising behind them, only its lower curve and one lens in frame; far below, a roof with a horn on it and a man asleep in a chair | sodium night with a single work lamp clipped to the scaffold | getting away with it | "Invoice to K. Strand." |
| 9 | **Do You Object?** (ACT3-04) | Adele standing at a folding table with a clipboard held flat against her chest; beside her an empty chair pulled out for her; in the foreground, back to us, Kyle, 36, quarter-zip, a small card held in both hands like a hymn sheet | the card; a gavel resting on a lunch tray | a school hall at night: a flag, stacked chairs, nine people at a long table as silhouettes, a banner whose words are out of frame | overhead school strip light, greenish, with one warm lamp on the chair's table | one street, one Sunday, two applicants | "Item six. Four minutes each." |
| 10 | **One Sunday** (ACT3-08) | Three figures and a machine. Pedro at the decks, bomber tied round his waist, one hand on the mixer and one in the air, eyes on feet not faces; Clem on a crate beside him with a sunburst bass, head down; Lana at the edge, arms folded, almost smiling | the Huracán: a pipe frame taller than the people, two grey columns, mismatched cabinets, the horn on top, a cracked mirror ball throwing dots | Kosciuszko Street closed, the pipe shop's red front one side and the school yard's black fence the other, the painted hurricane four storeys high over all of it | late-afternoon haze going gold, the mirror ball's dots across faces | a block that decided to dance | "For a man who dented it in '89." |

## Notes for the art seat

- **Faces.** Use the cast specs in `src/game/story/cast/specs.ts` so a poster's Pedro is the game's Pedro. Lucinda Paz, the
  nine board members and Ms. Viola have no spec yet: design them fresh.
- **The horn** is the story's emblem: it is in scenes 1, 8 and 10 and should be recognisably the same object (grey, flared,
  a dent in the rim at about four o'clock). It can also stand alone as the small mark on the loading bar.
- **The hurricane in sunglasses** (scenes 8 and 10) is an original painting in a sign painter's hand: flat colour, a gold
  drop shadow, a spiral with two lenses. It is not a logo and is never used as the game's logo.
- **Scene 6** must not show what is in the box and does not: it is a sealed grey cube. Scene 3 must not make Clem pitiable:
  he is the most comfortable person on that pavement.
- **Scene 9**: the banner's words are out of frame so no school lettering is invented; no child is in the hall.
- **Splash screen**, if one is wanted from the same set: scene 1 without the caption, the title set in the sky.
- Nothing here was drawn, generated or seen. These are briefs.

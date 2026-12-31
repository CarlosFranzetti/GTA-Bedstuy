/**
 * COYOTTOIN: every line said inside Coyotto. Captions only, nothing recorded. The owner's rule (26 Dec) holds in here as on the
 * pavement: everybody is a person first; the jokes are about the bar, the music and the neighbourhood, never about who anyone is.
 * `tests/unit/game/npc/coyottoin.test.ts` reads every string here against the same forbidden list as the street crowd's.
 */

/** what somebody at the bar or in a booth says when you say hello */
export const INSIDE_LINES: readonly string[] = [
  'Welcome in. The good stool is the wobbly one, it has character.',
  'You picked a fine night. Every night here is a fine night, we checked.',
  'The decks are on the bar. Nobody planned it. Nobody will fix it.',
  'If the record skips, somebody put a drink down too hard. That is the system.',
  'Sit with us. We are arguing about the best bodega cat on Throop.',
  'The tots are five dollars and worth eleven.',
  'I came for one song. That was four hours ago. It was a long song.',
  'The photobooth has seen things. Mostly people blinking.',
  'Have you met Lalila? She runs the place. The rest of us just pay rent on stools.',
  'The bartender plays better with one hand than most do with two.',
  'This booth is ours until somebody with a birthday shows up.',
  'I know that banner is crooked. We voted. Crooked won.',
  'The G was late, so I walked. Now I am early. Brooklyn mathematics.',
  'Whoever is spinning, tell them the B-side was the right call.',
  'You have the face of a person who dances after the second drink.',
  'My coat has its own stool. Do not look at me like that, it is a good coat.',
  'We met in the bathroom line here. Three years. Best line of my life.',
  'They never turn the neon off. The coyote would get lonely.',
  'First time? Rule one, say hi to the dog. There is no rule two.',
  'That poster by the booths has been falling off the wall since spring.',
  'I asked for a request once. The whole bar said "ooooh". I never did it again.',
  'The water is free and cold and nobody will tease you for it.',
  'If you see a turntable free, lean over and have a go. That is how it works here.',
  'I love this block. It is loud, it is late and it knows my name.',
  'The mirror ball spins slower on Mondays. It needs a rest too.',
  'Somebody left a record here in the summer. It is the house favourite now.',
  'Tell me your song and I will tell you which booth you belong in.',
  'We are celebrating. We have not decided what yet.',
];

export const BARTENDER_LINES: readonly string[] = [
  'What can I get you? The decks are self-service, the drinks are not.',
  'If I am mixing when you order, wave. I can pour on the breakdown.',
  'House rule: be kind, tip the dog in scratches, no requests before midnight.',
  'People spin from your side of the bar all the time. Mind the limes.',
  'Three bathrooms. The big one is a social club. Plan your evening around it.',
  'Lalila gets the first biscuit of every shift. Union rules.',
];

/** heard in the large bathroom, where there are always three or four people who are in no hurry */
export const WC_LINES: readonly string[] = [
  'No, keep the jacket on. The jacket is doing the talking tonight.',
  'Hold still. One curl. There. Now you are a problem.',
  'We came in to wash our hands twenty minutes ago.',
  'Text him "ha". Just "ha". Let him wonder.',
  'This light is the kindest light in Bed-Stuy. I would pay rent in here.',
  'Is that your song? Go. Go! We will hold your spot at the mirror.',
  'She said she likes my laugh. So now I cannot stop laughing.',
  'Borrow my comb. Bring it back, it has been to three weddings.',
  'Somebody tell the DJ this bathroom has notes. Good notes.',
  'You look great. You too. Everybody in here looks great. Meeting adjourned.',
];

/** the dogs: what the screen says when you pet them */
export const LALILA_NAME = 'Lalila';
export const LALILA_LINES: readonly string[] = [
  'Lalila leans her whole weight into your leg. Her tail is going.',
  'Lalila looks up at you with brown eyes and decides you will do.',
  'Lalila gets her ears scratched. The grey muzzle tips up. Good girl.',
  'Lalila sighs like somebody who has heard this record before and likes it.',
];
export const DOG2_NAME = 'Biscuit';
export const DOG2_LINES: readonly string[] = [
  'Biscuit does not get up. The tail does.',
  'Biscuit opens one eye, approves of you, closes it.',
];

/** the doorman on the pavement, now that the door opens */
export const DOOR_OPEN_LINES: readonly string[] = [
  'Go on in. Say hi to the dog first, then the bartender. In that order.',
  'Doors at three, last song at four. In between, be nice.',
  'No list, no cover. The floor finally dried.',
  'Great shoes. In you go.',
];

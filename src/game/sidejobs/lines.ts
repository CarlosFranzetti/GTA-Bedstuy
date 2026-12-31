/** SIDEJOBS: every caption of the two side jobs. All written for this game. `{st}` is a street, `{to}` a place. */

export const DISPATCH = 'Dispatch';
export const PARTNER = 'Dolores';

export const CALLS: readonly string[] = [
  'Man down on {st}. He says he is fine. He is lying on a fire hydrant.',
  '{st}: a lady slipped on a flyer for her own party.',
  'We have a gentleman on {st} who tried to carry a couch alone. Bring a lot of sympathy.',
  '{st}. Caller says "it looks bad" and also "is this the pizza place".',
  'Somebody on {st} ate the hot sauce on a dare. The dare was from himself.',
  '{st}, adult down. Witnesses blame a skateboard that was not his.',
  'Report from {st}: ankle, sidewalk, gravity. You know the three of them.',
  'On {st}, a man fainted when he saw his electric bill. Treat both.',
  '{st}. A woman says she is only resting. She has been resting at an angle.',
  'Caller on {st}: "my neighbour did a split." My neighbour is sixty-eight.',
  '{st}. Someone lost an argument with a parking sign.',
  'Gentleman on {st} attempted to jump the stoop. The stoop was not consulted.',
  '{st}: stepped off a curb like it owed him money.',
  'We have a block party casualty on {st}. The block party continues.',
  '{st}. She says it is the heels. The heels say nothing.',
  'Man on {st} carrying nine grocery bags in one trip. Carried nine. Fell on ten.',
  '{st}: chest pains after a pickup game he described as "friendly".',
  'On {st}, a lady got up too fast from the best chair of her life.',
  '{st}. Sidewalk tree one, jogger zero. Please collect the jogger.',
  'Someone is flat on {st} and insisting it is a yoga position. It is not.',
  '{st}: the man who fixes everybody’s radiator needs fixing.',
  'Call from {st}. She tripped on the same crack as last week. New injury, same crack.',
];

export const PARTNER_PICKUP: readonly string[] = [
  'Got them. Drive like your grandmother is in the back.',
  'Strapped in. They want the window seat. There is no window seat.',
  'Loaded. Gentle on the brakes, I am holding a clipboard.',
  'Vitals are fine, attitude is critical.',
  'In the back. They asked if this counts as a ride-share.',
  'Okay, go. Try to miss at least some of the potholes.',
  'They are asking for their phone. They are sitting on their phone.',
  'Pulse is good. Story keeps changing.',
  'I gave them the blanket. The good one. Do not tell anyone.',
  'Loaded up. If they start singing, turn the siren on.',
  'Stable. Which is more than I can say for this stretcher.',
  'We have them. They say their cousin is a doctor. The cousin is a dentist.',
  'Doors shut. Smooth is fast, fast is not smooth. Somebody wrote that on the visor.',
];
export const PARTNER_ROUGH: readonly string[] = [
  'Easy! I am wearing the saline now.',
  'Was that a pothole or did we lose a wheel?',
  'Patient would like to file a complaint about your braking.',
  'That one went straight into the spine of the whole operation.',
  'My coffee is on the ceiling. It was a good coffee.',
];
export const PARTNER_MORE: readonly string[] = [
  'Another one. Room in the back if everybody breathes in.',
  'One more call on the way. Do not mind us, we are only sardines.',
  'Next one is close. Kind of close. Close for this neighbourhood.',
];
export const PARTNER_DONE: readonly string[] = [
  'Delivered. They even said thank you. Mark the date.',
  'Through the doors. Nice work, mostly on my side.',
  'Done. You drive like somebody who has seen a bill.',
];
export const PERK_LINE = 'Level five. The crew voted you a lasting perk: you are a bit harder to knock out now.';
export const MEDIC_FAILS = {
  time: 'Too slow. They walked to the clinic out of spite.',
  patient: 'That ride did more damage than the fall. They got out and are walking it off, angrily.',
  left: 'You left the ambulance. The crew has taken your lanyard back.',
} as const;

export interface Fare { who: string; hail: string; ride: string; arrive: string }
export const FARES: readonly Fare[] = [
  { who: 'Night nurse', hail: '{to}, please. I have been on my feet for thirteen hours.', ride: 'If I close my eyes, do not count it as a tip.', arrive: 'Bless you. I am going to sleep in my shoes.' },
  { who: 'DJ, late', hail: '{to}. My set started four minutes ago. The crowd is one guy and he is angry.', ride: 'Can you drive in time? About one hundred and twenty-four beats.', arrive: 'If he is still there, you were on time.' },
  { who: 'Man with a fish tank', hail: '{to}. Careful. Gerald does not like sharp turns. Gerald is the big one.', ride: 'He is looking at you. That is a compliment or a threat.', arrive: 'Gerald survived. Gerald will remember.' },
  { who: 'Grandmother', hail: 'Take me to {to}, sweetheart, and do not take the long way, I know the long way.', ride: 'In my day this street went the other direction. So did I.', arrive: 'Here is your money, and a mint. The mint is from 2009.' },
  { who: 'Man in one shoe', hail: '{to}. Do not ask about the shoe.', ride: 'It was a very good party until the shoe.', arrive: 'If anybody brings you a shoe, it is mine.' },
  { who: 'Caterer', hail: '{to}. I have forty patties and one lid.', ride: 'If you stop hard, we all smell like beef for a week.', arrive: 'Thirty-nine patties. Do not look at me like that.' },
  { who: 'First date', hail: '{to}! Is my collar weird? Do not answer. Drive.', ride: 'What do people talk about? Trains? I will talk about trains.', arrive: 'Okay. Trains. Here I go.' },
  { who: 'Landlord', hail: '{to}. And no music, I hear enough about the heat.', ride: 'A radiator is a suggestion. That is all I am saying.', arrive: 'Keep the change. There is not much of it.' },
  { who: 'Poet', hail: '{to}, wherever the streetlights take us, but mostly {to}.', ride: 'The meter is a little poem that only goes up.', arrive: 'You will be in the next chapbook. Page four. Small type.' },
  { who: 'Deli cat’s owner', hail: '{to}. I have the cat. The cat has opinions.', ride: 'He says you missed a turn. He says it in a low voice.', arrive: 'He did not scratch the seat much. That is love.' },
  { who: 'Office worker', hail: '{to}. I am on a video call, pretend this is my kitchen.', ride: 'Yes, Craig, I can see the chart. No, Craig, that was a horn in my house.', arrive: 'Craig says hi. Craig cannot be stopped.' },
  { who: 'Usher', hail: '{to}. Service starts at eleven and I am the one with the fans.', ride: 'Lord, give this driver patience and give me green lights.', arrive: 'You got me here before the choir. That is a miracle and a fare.' },
  { who: 'Record digger', hail: '{to}. Somebody told me there is a crate nobody has touched.', ride: 'If it is all holiday albums again I am walking home.', arrive: 'Wish me B-sides.' },
];
export const BUMP_LINES: readonly string[] = [
  'I felt that in my fillings.', 'Hey! There are organs back here.', 'Was that the car or my knee?', 'You drive like the meter owes you.', 'Subtract something for that. I already did.',
];
export const RED_LINES: readonly string[] = [
  'That light was red. It was really, truly red.', 'Oh, we do not do lights? Good to know.', 'My cousin is a crossing guard. She would cry.',
];
export const HAIL_GONE = 'They gave up and started walking. In this weather.';
export const BAILED = 'Your fare got out at a light. "I could have walked twice by now."';
export const SHIFT_LEFT = 'Shift over: the cab does not drive itself.';
export const SHIFT_IDLE = 'Nobody wants to wait for you today. Shift over.';

/**
 * What the block says (NPCLIFE). Written here, in a Brooklyn register, for the situations of a day on the street.
 * Rules (MEMORY rule 4, SOUND-BAR section 5): habits and small vanities are teased, never a people, a body, a faith or a
 * poor person; no slurs; no real person, brand, shop or gang; nothing sexual; children and teenagers get only gentle lines.
 * Lines are keyed by slot, then by affiliation (`any` is the fallback and is always filled). `{place}` and `{thing}` are
 * filled by the speaker's exchange (a landmark name, a shop trade); a line that needs one is only picked when it is known.
 *
 * AUDIO TODAY: none of these lines has recorded audio. The pedBark event carries them as text: the ped voice plays a cached or
 * system-voice read when it has one and shows a text bubble otherwise (BarkDirector accepts any line with `text`). The slots in
 * BAKED_FALLBACK below can instead defer to a line the bark pack already holds for 12 voice groups (src/audio/voice/peds/barks.ts).
 */
import { MIND_LINES } from './minds';
import type { AffId, Slot } from './types';

type Table = Partial<Record<AffId | 'any', readonly string[]>>;

export const LINES: Readonly<Record<Slot, Table>> = {
  ...MIND_LINES,
  greetFriend: {
    any: ['There you are!', 'Look at you, still alive.', 'I was just about to call you.', 'You owe me a text back.', 'Same time tomorrow?', 'Come here, come here.'],
    stoop: ['Pull up a step, we saved you the good one.', 'You are late. The gossip started without you.', 'Sit. You are making the stoop nervous.'],
    shop: ['The usual? It is already on the counter.', 'Boss is out back, so you got the real price.', 'You look like a person who needs a coffee.'],
    rider: ['Yo! You still on the red bike?', 'I got four orders and one working battery.', 'Tell me you found parking. Tell me anything.'],
    church: ['God bless you, and bring a dish on Sunday.', 'Did you hear? The board meeting went forty minutes on one pothole.', 'You are always in my prayers and on my list.'],
    student: ['Bro. Bro. Did you do the thing?', 'I did not do the thing. Do not look at me.', 'You coming after, or are you doing the responsible thing again?'],
    skater: ['Dude. Did you land it?', 'I landed it. There is no footage. It is a legend now.', 'The ledge is open. The ledge is always open.'],
    dogwalker: ['Say hi, Biscuit. No. Biscuit. No.', 'He likes you. He likes everybody. It is a problem.', 'We are on a schedule. He does not know that.'],
    driver: ['Slow day or good day?', 'Meter is off, I am just talking.', 'Seven fares and none of them tipped. Standard.'],
    vendor: ['I saved you the good ones.', 'Fresh today. Fresh yesterday too. Do not ask.', 'Tell your people I am here till dark.'],
    nightcrew: ['Are you going later? You are going later.', 'The set starts when the set starts.', 'I have a plus one and no plus.'],
    citywork: ['Clocked out, thank goodness.', 'Fourth form this week. Nobody reads them.', 'Do not ask me about the pothole. I know the pothole.'],
    visitor: ['Oh hey! Is this the neighbourhood from the pictures?', 'We are lost, but in a scenic way.', 'Do you know a place nobody knows about?'],
    commuter: ['Running late, running always.', 'The train was a rumour today.', 'I am only awake because of coffee and spite.'],
    resident: ['Neighbour! You look well.', 'How is your mother? Mine is fine and nosy.', 'Still no hot water, you?'],
  },
  passPlayer: {
    any: ['How you doing.', 'Evening.', 'Hey.', 'Nice jacket.', 'Mm-hm.', 'Watch the step.', 'Hmm. I know that walk.'],
    stoop: ['Morning, young person. Not morning? Hm, it feels like morning.', 'You walk like you have somewhere to be. Good for you.'],
    shop: ['Come on in, nobody bites. The slicer might.', 'We got it. Whatever it is, we got it.'],
    rider: ['Behind you! Kidding. Almost.', 'Left side, left side!'],
    church: ['Peace be with you, and with your shoelaces.', 'Come Sunday. The coffee is better than the sermon.'],
    student: ['Do you know what time it is? Never mind, I do not care.', 'Is it Friday yet? Say yes.'],
    skater: ['Nice shoes. Do not skate in them.', 'Yo, you good?'],
    dogwalker: ['Easy, he is friendly. He is just loud.', 'Do not make eye contact, he thinks it is an invitation.'],
    driver: ['Need a ride? I need a fare. Perfect.', 'Meter is cheaper than the train. Sometimes. In my head.'],
    vendor: ['Special today, only for you and everybody.', 'Look, taste, then decide. Backwards works too.'],
    nightcrew: ['Hey. You look like a Friday.', 'Cool jacket. It is going to get dark soon.'],
    citywork: ['Safe walk. That is the whole job.', 'Mind the cones. They are there for a reason I forgot.'],
    visitor: ['Excuse me, is this a normal street or a famous one?', 'Sorry, can you take our picture? On the stoop? Is that rude?'],
    commuter: ['Sorry, sorry, late, sorry.', 'Not now, but later, maybe.'],
    resident: ['Hey, neighbour.', 'Nice day for it, whatever it is.'],
  },
  bumped: {
    any: ['Hey, watch it!', 'Whoa, easy!', 'Wide sidewalk, my friend.', 'Excuse you!', 'Do you own the pavement?'],
    stoop: ['I have been here forty years and I have never been bumped on purpose.', 'Careful. That is a good stoop and a better knee.'],
    shop: ['We take returns, but not people.', 'You break it, you buy it. Talking about me.'],
    rider: ['Man, I am on a clock!', 'Respect the bag. The bag is hot.'],
    church: ['Lord, give me patience. Quickly.', 'I forgive you. Out loud. Through my teeth.'],
    student: ['Seriously?', 'Okay, rude. I will tell everybody.'],
    skater: ['Dude. Not the board.', 'Bro, I almost ate the pavement.'],
    dogwalker: ['Mind the dog! The dog minds you.', 'You scared him. Say sorry to the dog.'],
    driver: ['Eyes forward, friend. I drive for a living.', 'Same speed in the city as on the road, huh.'],
    vendor: ['My table! My table!', 'Careful with the goods, nothing is cheap anymore.'],
    nightcrew: ['It is not that crowded. Yet.', 'Okay, okay, save it for the dance floor.'],
    citywork: ['Sir, madam, there is a procedure for this.', 'I will need you to step back. Further. There.'],
    visitor: ['Oh my gosh, sorry! Was that me? That was me.', 'Is this how people say hello here?'],
    commuter: ['I am going to be so late.', 'I have a train. Please.'],
    resident: ['Hey, neighbour. Easy.', 'I live here, you know.'],
  },
  seeFight: {
    any: ['Oh no, oh no, not on my block.', 'Somebody should call someone.', 'Get a video. Do not get involved.', 'That is not how you settle it!', 'Okay, break it up, people are eating.'],
    stoop: ['Not in front of my stoop!', 'In my day we argued, then ate.'],
    church: ['Peace! Peace! Please!', 'Lord, not on a weekday.'],
    rider: ['I did not see anything, I just deliver.', 'Hold my bag. No. Actually, keep it.'],
    student: ['Yo, record this.', 'This is going on the group chat.'],
    visitor: ['Is this normal? Is this a show?', 'I think we should be somewhere else.'],
    citywork: ['Do I have to report this? I have to report this.', 'Not on my break, please.'],
  },
  carOnSidewalk: {
    any: ['Hey! This is a sidewalk, not a driveway!', 'That car is in my living room!', 'Learn to park, chief!', 'Did you buy that licence on a website?'],
    stoop: ['Boy, you are on my stoop!', 'That is my step you are parked on!'],
    driver: ['I drive for a living and I would never.', 'Whoever taught you, ask for a refund.'],
    dogwalker: ['Dog, behind me! Behind me!', 'Easy! He is more careful than you!'],
    rider: ['Man, that is my lane. On the sidewalk!', 'I got a bike for that. Use the road.'],
  },
  rain: {
    any: ['It is coming down.', 'Of course. Of course it rains.', 'Hood up and head down.', 'Perfect weather for a nap.'],
    stoop: ['Rain on the stoop. That is the end of the day.', 'We take it inside, we do not stop.'],
    vendor: ['Cover the table! Cover the table!', 'Rain makes umbrellas. I have umbrellas. Funny.'],
    dogwalker: ['He hates the rain. I hate the rain. Neither of us is brave.', 'The dog is a coward when it comes to puddles.'],
    visitor: ['Is it always like this? Do not answer.', 'We have no umbrella and a lot of optimism.'],
    commuter: ['The train will be a swimming pool.', 'Please let the bus come.'],
  },
  lateNight: {
    any: ['Still up? So am I. Bad habits.', 'Quiet tonight. Suspiciously.', 'The street belongs to the cats now.', 'Everybody has somewhere to be, except the pigeons.'],
    nightcrew: ['It is not even late yet.', 'The night has barely started.'],
    rider: ['Last order. Probably not.', 'Night shift: me, the app, and the moon.'],
    driver: ['Slow tonight. Everyone is home or hiding.', 'One more fare and then I sleep. I said that an hour ago.'],
    citywork: ['The truck comes at five, I swear.', 'There is always one more cone.'],
  },
  loudRadio: {
    any: ['Turn it down! Or turn it up, I am undecided.', 'That bass is rattling my windows, and my teeth.', 'Okay, that is a good song. Still loud.', 'Is the car or the radio louder?'],
    stoop: ['I could not hear myself gossip!', 'In my day we sang it, we did not rent it out to the street.'],
    nightcrew: ['Louder. No. Yes. Louder.', 'Who is the DJ? Ask the DJ.'],
    church: ['Even the choir would ask you to lower it.', 'That is a lot of bass for a Tuesday.'],
    student: ['Is this a song or a weather event?', 'Bro, send me that track.'],
  },
  groupTalk: {
    any: ['And then he said, bring the receipt.', 'You know what the real problem is? Parking. It is always parking.', 'I am just saying, the bus is a subscription to waiting.', 'My cousin is coming Sunday, hide the good chair.', 'Nobody asked, but here is my opinion.'],
    stoop: ['I remember when this was a vacant lot and a rumour.', 'They painted the building. It looks like a new haircut on an old man.', 'Whose turn is it to complain?', 'The block used to be louder. And better. And louder.'],
    shop: ['Eggs went up again, I am just the messenger.', 'Customer asked for the price of a sandwich, then the price of a different sandwich.', 'We do a lot of business, and no business.'],
    rider: ['The app says three minutes. The app lies.', 'Rain is double pay, double risk, double soggy.', 'Tip jar is a suggestion box now.'],
    church: ['The board wants to talk about the potholes. Again.', 'Who is bringing the rice? Do not say me.', 'Two meetings and a cake: that is a normal week.'],
    student: ['I am not stressed, I am just awake.', 'Teacher said it is on the test. Which test? Yes.', 'Group project means one person works and four people have a feeling.'],
    skater: ['Ledge, bench, rail, repeat.', 'My board is older than my phone and better at its job.', 'Security guard said I have good form. Then asked me to leave.'],
    driver: ['The app said ten minutes. The app is an optimist.', 'You know the fare is a mood, right?', 'I know a shortcut that is not a shortcut.'],
    vendor: ['Corner tax is the weather.', 'You cannot hurry fresh. You can only sell it faster.'],
    nightcrew: ['What time does it actually start?', 'Last week the line was around the block. This week: the lobby.', 'I have a mix of one song, and it is perfect.'],
    citywork: ['Cone count: three hundred. Mood count: two.', 'They changed the form and forgot to tell the form.', 'I am off the clock. Ask me tomorrow.'],
    resident: ['The super said Tuesday. The super said Tuesday last Tuesday.', 'It is the landlord, or it is the pipes, or both.', 'Did you see the new place on the corner? Took them a year to paint it.'],
  },
  queueTalk: {
    any: ['Is this the line? It is the line. Okay.', 'It moves, slowly, like a funeral for a hamster.', 'I only came in for one thing and now I am committed.', 'Who is last? You? Hi.', 'They are out of that. I can feel it.'],
    shop: ['One person at a time, we are human.', 'Next! Next! The line is the same size, I am just louder.'],
    nightcrew: ['The list is a rumour. Say your name and hope.', 'Do not look at the door, it knows.'],
    church: ['The pastry line is longer than the sermon.', 'Madam, you are in front of me with love.'],
    visitor: ['Is it worth the wait? Do not tell me.', 'We were told this line is the experience.'],
    student: ['I would give anything to skip this.', 'The line is just homework with no due date.'],
  },
  queueFront: {
    any: ['Okay, my turn. What do I want? I do not know.', 'Finally. Hello. I have been here since last week.', 'Two, no, three. Make it a surprise.'],
    nightcrew: ['Name is on the list. Probably.', 'We are just here to listen. Mostly dance.'],
  },
  delivering: {
    any: ['Delivery! Somebody ordered this, I am just the legs.', 'Order for the apartment on the stoop side. It is hot, take it.', 'Ring, ring. The ring does not work. Knock.'],
    rider: ['Did you leave a tip? No? That is fine, a story is also a tip.', 'Fifth floor. No elevator. Of course.', 'Door says third buzzer. Third buzzer is a lie.'],
  },
  dogTalk: {
    any: ['Biscuit, we have been over this.', 'He is friendly, he is just enthusiastic.', 'Do not eat that. Do not eat that. He ate it.', 'Good boy. Okay, bad boy. Good boy again.'],
    dogwalker: ['Dog park or stoop, he will decide.', 'Walk number three of nine.', 'We stop at every tree. It is a tour.'],
  },
  waiting: {
    any: ['Any minute now.', 'Where is the bus? Where is the anything?', 'I am not late, they are early.', 'Nothing wrong with waiting. Just everything.'],
    vendor: ['Afternoon rush is in ten minutes. Or ten hours.'],
    commuter: ['The next train is a legend.', 'I live in the gap between two trains.'],
    shop: ['The delivery comes at noon. The delivery is a philosophy.', 'Slow now, mad later. It is always mad later.'],
  },
  askHello: {
    any: ['Hey. Need something?', 'Yeah? Make it quick, I am talking to myself.', 'Hello to you too.', 'You know me? Cool. Nice to meet you, whoever you are.'],
    stoop: ['Well, hello. Take a step. Not that one.', 'Sit, sit. Do you eat? Never mind.'],
    shop: ['What can I get you? Not me, the store.', 'We are open. Come in, or do not come in, but do not stand in the door.'],
    rider: ['I have ninety seconds. Go.', 'Quick, I have a hot bag and a cold customer.'],
    church: ['Peace be with you. How is the family?', 'Come by Sunday. Come by anytime, actually.'],
    student: ['Do you know the answer to number five? No? Okay.', 'Hi. Sorry. Is this about the thing?'],
    skater: ['Hey. Do you skate? No? That is fine, mostly.', 'Yo, what is up.'],
    dogwalker: ['Hi! Do not pet him, he will never stop.', 'He is the one who wants attention, not me.'],
    driver: ['Where to? Kidding. Hello.', 'Hey. Need a lift or a chat?'],
    vendor: ['Looking? Looking is free. Buying is better.', 'Fresh, honest, and not the same thing.'],
    nightcrew: ['What is up. You on the list?', 'You look like somebody who knows a good record.'],
    citywork: ['Hi. I do not make the rules, I stand near them.', 'Can I help you? Within regulations.'],
    visitor: ['Oh! Hi! Sorry, is it okay to talk to you?', 'We are tourists. We think this is nice.'],
    commuter: ['Hey. Quick. I have a train.', 'Yes? I am between two things.'],
    resident: ['Hey, neighbour. What is up?', 'I know you from somewhere. The block. It is always the block.'],
  },
  askDirections: {
    any: ['That way, a couple of blocks. Do not trust the last block.', 'Straight, then left at the place that used to be a place.', 'Just follow the noise, you will find it.'],
    stoop: ['Straight on, and keep an eye on the third stoop. It looks back.', 'Go ahead and ask the next stoop, they will say the same, louder.'],
    rider: ['Faster by bike. By foot, it is that way.', 'Left at the light, then the corner with the thing.'],
    student: ['I think it is that way? I am not from here. I am from the next block.', 'Check your phone. Kidding. It is that way.'],
    visitor: ['I would say ask someone else. We are lost too.', 'Honestly? The map says left, our hearts say right.'],
    driver: ['Fastest way is not the shortest. I know a way. It is that way.', 'Go straight, then pretend you did not hear me and turn left.'],
    citywork: ['There is a detour sign. Ignore it. Wait, do not ignore it.', 'Left at the cone, then right at the other cone.'],
  },
  askRumour: {
    any: ['I heard {place} is the place to be this week.', 'Somebody told me {place} is where all the talk is.', 'My cousin said to try {place}. My cousin says many things.', 'If I were you, I would walk past {place}.'],
    stoop: ['The word on the stoop is, go by {place}. The word is usually right.', 'Heard it first on this step: {place}. Do not credit me.'],
    shop: ['Customers keep saying {place}. They are loud about it.', 'Lot of people talking about {place} on the counter side.'],
    rider: ['I see a lot of orders going to {place}. That is a sign.', 'If you have time, check {place}. If you do not, you will.'],
    church: ['There is a lot of good talk about {place} lately.', 'Somebody on the board mentioned {place}. That is rare.'],
    nightcrew: ['People are whispering about {place}. Whispering is how you know.', 'The scene says {place}. The scene is never wrong, only late.'],
    visitor: ['A local told us {place} is great. We think they meant it.', 'Is {place} real? Someone said it is real.'],
  },
  askComplaint: {
    any: ['Everything is more expensive and nothing is better.', 'They fixed the pothole by painting it, and it stayed.', 'Rent went up again. For the block. For the air.', 'The scaffold has been up longer than my relationship.'],
    stoop: ['They put a scaffold on the house and forgot to put the house back.', 'Nobody sits outside anymore. They film their stoops.'],
    shop: ['Eggs, rent, and the weather: all up.', 'People ask for the old price. The old price moved out.'],
    rider: ['Bike lanes are for bikes and double-parked trucks.', 'The app says it is a gig, the rent says it is a job.'],
    church: ['The roof, the heating, and the potluck: in that order.', 'The community board is a lovely idea with a long agenda.'],
    student: ['Homework on Friday is a crime.', 'The bus is always full or always late, and sometimes both.'],
    driver: ['Parking, fares, and traffic. In that order, and again.', 'They want me to go faster and the street to go slower.'],
    citywork: ['There is a form for the form.', 'I fix one thing and three more things appear.'],
    nightcrew: ['Noise complaints are the review section of nightlife.', 'The venue is a good venue until someone moves next door.'],
  },
  askRemember: {
    any: ['Oh, it is you.', 'I remember you.', 'You again. Hm.'],
    stoop: ['I do not forget a face, and I cannot find my glasses.'],
  },
  askWary: {
    any: ['Not now.', 'I do not want trouble.', 'Keep your distance, please.', 'I remember you, and not nicely.', 'Walk away. Please.'],
    church: ['I forgive you. From over here.'],
    shop: ['We close in a minute.'],
  },
};

/** Answers when the player has been kind: appended to the exchange. */
export const THANKS: readonly string[] = ['You are a good one, you know that?', 'Still thinking about that. Thank you.', 'The block has a long memory. For good things too.'];
/** Slots with a ready baked line in the bark pack: a person may say one of these instead of a written line. */
export const BAKED_FALLBACK: Readonly<Partial<Record<Slot, string>>> = {
  carOnSidewalk: 'carClose', rain: 'rain', passPlayer: 'greeting', greetFriend: 'greeting', seeFight: 'knockedDown',
};
/** Count of distinct lines, for tests and the notes. */
export function lineCount(): number { let n = 0; for (const t of Object.values(LINES)) for (const l of Object.values(t)) n += l?.length ?? 0; return n; }

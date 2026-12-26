/**
 * CROWD: every line said by the regulars who ask for change and by the people at COYOTTO. Captions only, nothing recorded.
 * The rule (owner, 26 Dec): neighbours with a life; the joke is never on who they are, on money trouble, on a body or on a way of speaking.
 * `tests/unit/game/npc/crowd.test.ts` reads this file's every string against a forbidden list.
 */

export interface RegularLines {
  /** to somebody walking past */
  pass: readonly string[];
  /** the player, first time */
  hello: string;
  /** the player, having given before */
  back: string;
  /** the player, having hit them */
  sore: string;
  /** after $1, $5, $20 */
  gave: readonly [string, string, string];
  /** the player offers and has nothing */
  short: string;
  /** a passer-by gave */
  thanks: string;
  chat: readonly string[];
}

export const REGULAR_LINES: Readonly<Record<'dell' | 'verna' | 'rico' | 'june' | 'abernathy', RegularLines>> = {
  dell: {
    pass: ['Morning. I take coins, compliments and coffee, in that order.', 'You walk like somebody with exact change.'],
    hello: 'I have had this crate since spring. Best chair on the avenue.',
    back: 'My regular. I saved you the good side of the crate.',
    sore: 'I remember a hand. Keep yours in your pockets.',
    gave: ['A dollar with no speech attached. The best kind.', 'Five. That is lunch with a pickle.', 'Twenty? Sit down before you change your mind. No, I mean it, thank you.'],
    short: 'Empty pockets? Then we are colleagues.',
    thanks: 'Bless you. Tell your mother she did fine.',
    chat: ['The pigeon by the hydrant and I have an arrangement. He gets crusts, I get quiet.', 'Cold mornings the bodega man brings me the first pot of coffee. It is terrible. I love it.'],
  },
  verna: {
    pass: ['Good afternoon. Anything helps, a smile counts half.', 'Watch that crack, baby, it has taken better shoes than yours.'],
    hello: 'You look like your mother raised you to stop. Good for her.',
    back: 'There you are. You still have not buttoned that collar.',
    sore: 'No. You keep walking, and you think about it.',
    gave: ['Thank you. I will put it with its friends.', 'Five dollars. Somebody has manners and a job.', 'Put that back. All right, do not put it back. Thank you, truly.'],
    short: 'Then give me a good afternoon instead. That one is free.',
    thanks: 'Thank you, sweetheart. Get home safe.',
    chat: ['I did thirty years of hems. Yours are a little long, if you were wondering.', 'The dryers in there run warm till six. I am a woman of strategy.'],
  },
  rico: {
    pass: ['Red light, people. Perfect time to feel generous.', 'Windows stay up, hearts stay open. Appreciate you.'],
    hello: 'Best spot on DeKalb. The light is long and I am charming.',
    back: 'Big spender. The light just turned red in your honour.',
    sore: 'You swung on a man at work. Not cool.',
    gave: ['One dollar. Respect. It all counts.', 'Five! You just bought the deluxe wave.', 'Twenty. I am going to tell the whole block you have great hair.'],
    short: 'Next light, then. I am here all afternoon.',
    thanks: 'Yes! That is a good person right there.',
    chat: ['I can read a windshield. That one said no before he even stopped.', 'I used to juggle at this light. Then came the bus lane. No room for art.'],
  },
  june: {
    pass: ['Spare a little? Or a transfer, I am not picky.', 'Stairs are slippery, take the rail.'],
    hello: 'Trains are late. I know because I am the one who tells people.',
    back: 'Hey, you. The train you want is nine minutes out. I made that up, but hopefully.',
    sore: 'I have a long memory and a loud voice. Step off.',
    gave: ['A dollar. Thank you, that is kind.', 'Five. That gets me a real sandwich, not a sad one.', 'That is a lot. Thank you. I am going to sit in a booth like a queen.'],
    short: 'Happens. Go catch your train.',
    thanks: 'Thank you, hon.',
    chat: ['The G is a rumour with a schedule.', 'I do the crossword in pen. Nobody can prove the wrong ones are wrong.'],
  },
  abernathy: {
    pass: ['Good evening. A small contribution to a gentleman, if convenient.', 'Lovely night. It would be lovelier with a dollar in it.'],
    hello: 'Abernathy. I would shake your hand but I am holding my cup.',
    back: 'My patron returns. I have told the church steps all about you.',
    sore: 'Sir, I have been struck by better. I did not care for it then either.',
    gave: ['Much obliged.', 'Five dollars. You are a person of discernment.', 'Good heavens. I shall spend this slowly and think well of you throughout.'],
    short: 'No matter. Conversation is also currency.',
    thanks: 'Most kind. Mind how you go.',
    chat: ['The choir rehearses Thursdays. They are flat on the high part and I adore them.', 'This tie has been to two weddings and one of them lasted.'],
  },
};

/** What a passer-by says when they give or stop for a moment. */
export const PASSER_LINES = ['Here you go.', 'Stay warm.', 'I only have coins. Is that alright?', 'Same spot tomorrow?'] as const;

/** Somebody saw the player hit one of them. */
export const OBJECT_LINES = ['Hey! Leave them alone!', 'What is wrong with you?', 'That is our neighbour. Back off.', 'I saw that. Everybody saw that.'] as const;

export const DOOR_LINES = [
  'Not tonight. The floor is being sanded, and so is my patience.',
  'We open the inside soon. For now the sidewalk is the party.',
  'Great shoes. Still no.',
  'No list, no cover, no inside. Come back when the paint dries.',
] as const;
export const DOOR_SORE = 'Not you. Not after that.';

/** Between friends outside COYOTTO: pairs, the first says one, the other answers. */
export const BAR_TALK: readonly (readonly [string, string])[] = [
  ['My landlord texted a heart. I am very worried.', 'That is a rent increase wearing perfume.'],
  ['Who is on the decks?', 'The one who only plays the long version.'],
  ['Those shoes. Where?', 'Thrift on Tompkins, ten dollars, I will take the secret to my grave.'],
  ['The G never came.', 'The G never comes. You walk and it passes you out of spite.'],
  ['My ex just walked in.', 'Great, we are outside. Perfect planning.'],
  ['I told myself one drink.', 'Which one of you was that?'],
  ['Are we dancing or talking?', 'Talking. My boots have a two-song limit.'],
  ['She has a cat and a label maker. I am smitten.', 'Marry her before she alphabetises you.'],
  ['He texted "u up" at seven in the evening.', 'Early bird. Kind of respectable.'],
  ['I wore the coat for this.', 'The coat is why we came.'],
  ['The dog sitter wants a raise.', 'The dog sitter is right.'],
  ['I changed outfits four times.', 'And you picked the first one. I can tell.'],
  ['Work at seven.', 'So we leave at six forty-five, like adults.'],
];

/** Couples and people out by day, who also go to the bar at night. */
export const DAY_TALK: readonly (readonly [string, string])[] = [
  ['He has sniffed that hydrant for four minutes.', 'He is reading the news. Let him finish.'],
  ['Tonight at the bar?', 'Only if I get the bench.'],
  ['Twelve hour shift. My feet have filed a complaint.', 'Sit. I will walk the dog.'],
  ['Peonies came in this morning.', 'Save me the sad ones, I like a project.'],
];

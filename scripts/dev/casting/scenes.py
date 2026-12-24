"""All lines and directions. Line: (id, who, text, mood, gap_before_s, opts)."""
VOICE = {
 'trent': "A male radio announcer in his thirties, American, crisp stage-actor consonants, smooth brochure voice, mid-low pitch.",
 'buck': "A big barrel-chested American man of fifty, Brooklyn morning radio host. Very deep, gruff, masculine bass-baritone voice with gravel, loud and close to the microphone.",
 'buck2': "An old-school Brooklyn man of sixty, rough gravelly growl, very low pitch, raspy smoker's chest voice, talks like a boxing promoter.",
 'boards': "A man of forty-five with a strong Russian accent, radio producer. Low, dry, completely flat and level voice, no smile, tired, precise.",
 'bev': "A woman of sixty-five from Brooklyn, retired school secretary. Warm, unhurried, sweet, a little nasal, completely unbothered.",
 'gerald': "A pleased, plummy American man of fifty-five, a landlord. Smooth, refined, slightly high and oily, speaks as if reading from papers.",
 'candace': "A very feminine young American woman of thirty, real estate TV host. Bright, light, high-pitched, sparkling voice with a big audible smile.",
 'candace2': "A polished, warm, breathy and feminine American woman of thirty-five, luxury property presenter, soft high voice, glossy and intimate, smiling.",
 'nettie': "A woman of seventy-nine from Brooklyn. Elderly, low, slightly husky voice, very slow and amused, never raises it, final.",
 'juniper': "A young American woman of twenty-six, very breathy, soft trailing endings, dreamy wellness influencer voice.",
 'declan': "A young American man of twenty-eight, startup founder. Bright, clipped, quick, pitch goes up at the ends.",
 'abernathy': "An elderly American man of seventy, very deep, warm, woody bass voice, stately and formal, slow. General American accent, not British.",
 'abernathy2': "A large old American preacher-like man, extremely low rumbling bass, deliberate, resonant, with a faint trace of an old East Coast patrician accent.",
}
P = lambda i,w,t,m,g=0.25,**o: dict(id=i,who=w,text=t,mood=m,gap=g,**o)
SPOT = [
 P('s01','trent',"WBSY Talk. Mercer in the Morning, live from... it says here... the passenger seat.","Slightly embarrassed, reading a card, a small pause before the last three words.",0.0),
 P('s02a','buck',"Good morning, Brooklyn!","Enormous, proud, shouting with joy, a man on his own yacht.",0.15),
 P('s02b','buck',"Buck Mercer, live from inside my own car on Kosciuszko Street! It's a quarter past eight, the sweeper comes at eight thirty, and I have had this spot for eleven months!","Big, proud, fast, building up, punching the last words.",0.2),
 P('s03','boards',"You are on ninety feet of extension cord, Buck. It goes through the bakery. A woman has already gone down in the rugelach.","Completely flat, reading out an incident report, no emotion at all.",0.1),
 P('s04a','buck',"She'll be compensated in exposure. I missed my cousin's wedding for this spot, Boards! I sent a toaster, and a framed photo of the spot!","Waving it off at first, then getting loud and righteous.",-0.12),
 P('s04b','buck',"Shade till noon! No hydrant! No tree, so no birds! Line one!","Loud, rapid triumphant list, then barks Line one.",0.3,breath=True),
 P('s05','bev',"Morning, Buck. It's Bev. Two cars behind you, grey hatchback. Don't turn around.","Calm and friendly, close to the phone, chewing a little, quietly ominous.",0.35,fx='phone'),
 P('s06','buck',"How long have you been there?","The bravado cracks. Suddenly quiet, low and suspicious, slow.",0.9),
 P('s07','bev',"Since Thursday. I've got a thermos, a crossword, and a nephew who brings me socks.","Cheerful, unhurried, counting them off.",0.2,fx='phone'),
 P('s08','buck',"You want my spot.","Very quiet, flat, a slow accusation.",0.45),
 P('s09','bev',"I don't want it, sweetheart. I'm just outliving you near it.","Very kind, gentle, smiling, slow on the second sentence.",0.3,fx='phone'),
 P('s10','bev',"My husband proposed to me in that spot. Nineteen eighty-eight. We were blocked in, so I said yes.","Fond and nostalgic, then matter-of-fact.",0.6,fx='phone'),
 P('s11a','buck',"That's the most beautiful thing I've ever heard,","Genuinely moved, soft, voice catching.",0.8),
 P('s11b','buck',"and you can't have it! Line two!","Snaps instantly back to loud and aggressive.",0.05),
 P('s12','gerald',"Buck. Gerald Pemberton. That's my building you're outside of. I've been going over my records, and eleven months is, technically, a residency.","Smooth and pleased with himself, papers in hand.",0.2,fx='phone'),
 P('s13','buck',"It's a public street, Gerald!","Outraged shout, cutting in.",-0.3),
 P('s14','gerald',"The street is. The shade's mine. That's my cornice. I can offer you a twelve-month shade lease. Four hundred, plus a leaf fee.","Silky salesman, unbothered, lands the last two words.",0.1,fx='phone'),
 P('s15','buck',"There are no leaves!","Exploding, voice cracking with outrage.",-0.2),
 P('s16','gerald',"That's what the fee's for!","Delighted that he asked, nearly laughing.",0.15,fx='phone'),
]
HOUSE = [
 P('h01','trent',"WBSY Talk. Flip That Brownstone, live from an open house. Please remove your shoes, and lower your expectations.","Glossy brochure voice, deadpan on the last words.",0.0),
 P('h02a','candace',"Hello, hello, hello, Brooklyn!","Sunrise, all teeth, ecstatic sing-song.",0.3),
 P('h02b','candace',"I'm Candace Prowse, and I am standing in four stories of pure potential on Kosciuszko Street! Two point nine million, and this week, reduced by one dollar!","Fast, thrilled sales pitch with a quick breath, treats one dollar as huge news.",0.15,breath=True),
 P('h03','nettie',"You're standing on my foot, baby.","Dry, slow, from deep in an armchair, not moving.",0.25),
 P('h04','candace',"And it comes with a Miss Nettie!","Instantly bright, covering, selling her as a feature.",-0.1),
 P('h05','nettie',"Nettie Boone. Parlor floor, since nineteen seventy-one. Everything else came with me.","Unhurried, amused, final.",0.3),
 P('h06','candace',"So charming! Let's meet today's buyers. They're pre-approved, they're in linen! Juniper Vale and Declan Frye!","Frightened-bright, rushing, presenting contestants.",0.1),
 P('h07','juniper',"Hi. I'm getting so much from this banister.","Already moved to tears, whispery and sincere.",0.35,breath=True),
 P('h08','nettie',"You're getting a splinter. Let go.","Flat, quick for once, a grandmother's order.",0.05),
 P('h09','declan',"Love the ceiling. Is that crack structural?","Squinting up, cheerful then worried.",0.4),
 P('h10','candace',"That crack is original!","Instant, overlapping, delighted.",-0.25),
 P('h11','nettie',"That crack's from when my sister-in-law sat down. Nineteen eighty-three. She's passed. The crack's still coming.","Storyteller, very dry, long pauses between sentences.",0.25),
 P('h12','candace',"A growing feature! And through here, an eat-in kitchen with exposed brick!","Without missing a step, chirping, moving on.",-0.05),
 P('h13','nettie',"That's not exposed. That's where the wall left.","Deadpan, slow.",0.2),
 P('h14','declan',"I'm seeing a cold plunge. Right there.","Visionary and excited, pitch up.",0.35),
 P('h15','nettie',"You'll see it in January, honey. That's where the pipe goes. We all plunge.","Warm, amused, a low chuckle in the voice, slow on We all plunge.",0.2),
]
ABER = P('a1','abernathy',"I was testing it. The meeting will come to order. On the ninth of November, nineteen ninety-four, I rose in this body to say one sentence. I got as far as the word, the. I was ruled out of order. Tonight, I intend to finish.","Solemn and wounded. Slow, with a full stop after every sentence. Quiet at first, gathering to a firm, thunderous last sentence.",0.0)
BUCKTAKE = [next(l for l in SPOT if l['id']==i) for i in ('s02a','s02b','s06','s08')]
CANTAKE = [HOUSE[1], HOUSE[2], P('h45','candace',"I came very close to a garage.","The smile is still there but the voice is gone: quiet, small, hollow, same pitch, no air.",1.2)]
def alt(lines, who, tag): return [dict(l, id=l['id']+tag, who=who) for l in lines]
TAKES = BUCKTAKE_ALL = None
EXTRA = alt(BUCKTAKE,'buck2','_t2') + alt(CANTAKE[:2],'candace2','_t2') + [dict(CANTAKE[2], id='h45_t2', who='candace2')] + [dict(ABER,id='a1_t2',who='abernathy2')] + [CANTAKE[2]]
ALL = SPOT + HOUSE + [ABER] + EXTRA
JREF = P('jref','juniper',"Oh, wow. I'm just really letting this room arrive. It's so much. I want to sit with it for a second.","Very breathy, soft trailing endings, dreamy, moved.",0)
DREF = P('dref','declan',"Okay, love this. Love the light. Quick question, is that wall load-bearing, or is that more of a vibe?","Bright, clipped, quick, pitch up at the ends, confident.",0)
ALL = ALL + [JREF, DREF]

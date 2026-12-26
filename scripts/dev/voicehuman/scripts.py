# Performance scripts. Each item: (who, id, text, speed, gap_before_s, gain_dB). who 'clip:' items reuse today's recording by its text.
# gap < 0 = the next person starts before the last has finished. 'br' = a breath made in code. Script edits for C are marked EDIT.
def K(who, i, t, sp, gap, db=0): return dict(who=who, id=i, text=t, speed=sp, gap=gap, db=db)
def R(who, t, gap, db=0): return dict(who=who, clip=t, gap=gap, db=db)   # today's recorded clip
def Br(who, gap, d=0.38): return dict(who=who, br=d, gap=gap, db=0)
def Fx(n, gap): return dict(fx=n, gap=gap)

MERCER_A = [
 K('buck','a01','Good morning, Brooklyn!',0.98,0,2), Br('buck',0.25), K('buck','a02','Buck Mercer here.',1.02,0.05),
 K('buck','a03','Never wrong.',0.86,0.45,1.5), K('buck','a04','Heh.',0.85,0.2,-4), K('buck','a05','Sometimes loud.',1.08,0.12,-2),
 Br('buck',0.55,0.45), K('buck','a06',"Today's topic:",0.92,0.05), K('buck','a07','the thing that is ruining this neighborhood.',1.12,0.6),
 K('buck','a08','I will tell you what it is,',1.0,0.75), K('buck','a09','after I finish telling you what it is not.',1.18,0.08),
 R('boards','Buck, we have a lot of callers.',0.15), R('boards','Maybe just say the topic.',0.1),
 K('buck','a10','Boards.',0.85,-0.55,2), K('buck','a11','I am building to it.',1.0,0.3), Br('buck',0.2,0.3), K('buck','a12','It is called pacing.',0.82,0.05),
 K('buck','a13','You would not know pacing.',1.15,0.55), K('buck','a14','You work the mute button!',0.95,0.2,2),
 R('boards','The mute button is pacing, Buck.',0.8), Fx('rimshot',0.1),
 K('buck','a15','Hm.',0.8,0.15,-4), K('buck','a16','The topic is:',0.85,0.5), K('buck','a17','scaffolding.',0.72,0.95,1),
 K('buck','a18','Scaffolding!',0.92,0.55,4), K('buck','a19','Those green sheds that never come down!',1.16,0.18,2),
 Br('buck',0.5,0.45), K('buck','a20','On Throop there is a shed so old,',0.98,0.05), K('buck','a21','it has a rent stabilized lease.',0.88,0.5),
 K('buck','a22','Pigeons have been born in there, Boards.',1.06,0.7,-1), K('buck','a23','Generations.',0.74,0.65,1),
 Br('buck',0.6), Fx('click',0.05), K('buck','a24','Line one! You are on W B S Y with Buck Mercer.',1.14,0.15,1),
 K('buck','a25','Speak fast,',1.3,0.3), K('buck','a26','be brief,',1.3,0.06), K('buck','a27','and agree with me.',0.86,0.45,1),
]
MERCER_A += [
 K('hakim','h01','Buck, long time listener. Hakim, Troop Deli.',1.02,0.4), K('hakim','h02','The shed in front of my store has been up,',1.0,0.25), K('hakim','h03','for six years.',0.82,0.5), K('hakim','h04','People think I sell shade.',1.08,0.3),
]
MERCER_A_2 = [
 K('buck','a28','Hakim,',0.9,0.05,1), K('buck','a29','that is outrageous!',1.04,0.22,3), K('buck','a30','Do you sell shade?',0.94,0.7,-3),
 K('hakim','h05','Sometimes. In July.',0.9,0.8), K('hakim','h06','But I do not have a permit for it.',1.06,0.55),
 K('buck','a31','Ha!',1.0,0.1,-1), K('buck','a32','You see?',0.9,0.15), K('buck','a33','The system punishes entrepreneurship.',0.96,0.35,1),
 Br('buck',0.45), K('buck','a34','Boards, write down:',1.12,0.05), K('buck','a35','shade permit.',0.78,0.4),
 R('boards','That is not a thing.',0.35),
 K('buck','a36','It will be,',0.8,0.75), K('buck','a37','after this show.',1.08,0.15), K('buck','a38','Line two, go ahead.',1.18,0.6),
]

MERCER_A = MERCER_A + MERCER_A_2
for _i in MERCER_A:
    if _i['gap']>0.3: _i['gap']=round(0.3+(_i['gap']-0.3)*(1.0 if _i.get('who')=='buck' else 0.6),2)
FLIP_A = [
 R('trent','WBSY Talk presents: Flip That Brownstone!',0), R('trent','With your host, Candace Prowse.',0.3),
 K('candace','f01','Hello,',1.0,0.15,1), K('candace','f02','hello,',1.1,0.05), K('candace','f03','hellooo, Brooklyn!',0.86,0.06,2),
 Br('candace',0.25), K('candace','f04','I am Candace Prowse,',1.04,0.05), K('candace','f05','and this is the hour where we turn your childhood home into,',1.14,0.3),
 K('candace','f06',"somebody else's equity!",0.84,0.65,3), K('candace','f07','Ha ha ha!',1.15,0.15,-2),
 Br('candace',0.35,0.4), K('candace','f08',"Today's guest is a visionary.",0.94,0.05), K('candace','f09','He has curated forty one blocks in this borough,',1.1,0.5),
 K('candace','f10','and he is here to tell us how to find value,',1.04,0.3), K('candace','f11','in a place that already has plenty of it.',1.12,0.35),
 K('candace','f12','Please welcome, Garrett Lyle Voss!',0.92,0.7,3),
 K('garrett','g01','Candace.',0.9,0.35), K('garrett','g02','Thanks for having me.',1.02,0.2), Br('garrett',0.5), K('garrett','g03','I think of myself as a listener first.',0.94,0.05),
 K('candace','f13','Mm hm.',0.9,-0.3,-7), K('garrett','g04','I listen to a neighborhood,',0.98,0.35), K('garrett','g05','and then I make it,',0.9,0.55), K('garrett','g06','quieter.',0.78,0.8,-4),
 K('candace','f14','Garrett, what is the first thing you look for in a brownstone?',1.12,0.6),
 K('garrett','g07','Mmm.',0.8,0.3,-5), K('garrett','g08','Bones.',0.75,0.45,1), K('garrett','g09','The bones are everything.',1.02,0.55),
 K('garrett','g10','Original moldings,',1.0,0.35), K('garrett','g11','original staircase,',1.06,0.2), K('garrett','g12','original tenant,',0.94,0.25), K('garrett','g13','ideally gone by closing.',1.12,0.75,-3),
 K('candace','f15','That is a lot of originals!',1.12,0.5,1), K('candace','f16','Ha!',1.1,0.05,-3),
 K('garrett','g14','We prefer to say,',0.96,-0.15), K('garrett','g15','a clean slate.',0.8,0.45), Br('garrett',0.35), K('garrett','g16','You cannot pour a new foundation on a person.',1.0,0.1),
 K('candace','f17','I love that!',1.16,-0.2,2), Br('candace',0.3), K('candace','f18','Let me ask,',0.95,0.05), K('candace','f19','how do you deal with the community?',1.08,0.25),
 K('garrett','g17','We activate it.',0.85,0.6,1), K('garrett','g18','We host a block party,',1.08,0.45), K('garrett','g19','we hire a local DJ,',1.14,0.15), K('garrett','g20','we put a mural on the side,',1.0,0.3), K('garrett','g21','and then the mural does the talking.',0.88,0.5),
 K('candace','f20','And what does the mural say?',1.02,0.35),
 K('garrett','g22','It says,',0.82,0.5), K('garrett','g23','welcome.',0.75,0.75), K('garrett','g24','In a font we chose.',0.94,1.0),
 Fx('groan',0.1),
]

_drop={'a34','a35','a36','a37'}
_i=next(n for n,x in enumerate(MERCER_A) if x.get('id')=='a34')
MERCER_A=[x for n,x in enumerate(MERCER_A) if not (x.get('id') in _drop or (n>_i and x.get('who')=='boards'))]
def T(i,gap,db=0,who='buck'): return dict(who=who,id=i,text='',gap=gap,db=db)
_h={x['id']:x for x in MERCER_A if x.get('who')=='hakim'}
def H(i,gap): return dict(_h[i],gap=gap)
MERCER_B = [
 T('b01',0,2), Br('buck',0.3), T('b02',0.1), T('b03',0.9),
 R('boards','Buck, we have a lot of callers.',0.15), R('boards','Maybe just say the topic.',0.1),
 T('b05',-0.45,1), T('b06',0.55,1), R('boards','The mute button is pacing, Buck.',0.8), Fx('rimshot',0.1),
 T('b07',0.55), T('b08',1.0,3), Br('buck',0.45,0.5), T('b09',0.05), Fx('click',0.4), T('b11',0.1,1),
 H('h01',0.35), H('h02',0.2), H('h03',0.4), H('h04',0.25),
]
# C: the same takes with spoken-language EDITS (fillers, restarts), interruptions, laughs
MERCER_C = [
 K('buck','a04','Heh.',0.85,0,-4), T('b01',0.2,2),  # EDIT: a chuckle before "Good morning"
 Br('buck',0.3), K('buck','a02','Buck Mercer here.',1.02,0.05), K('buck','a03','Never wrong.',0.86,0.45,1.5),
 K('buck','e01','Uh,',0.8,0.35,-3), K('buck','a05','Sometimes loud.',1.08,0.3,-2),  # EDIT: "Uh," before it
 Br('buck',0.5,0.45), K('buck','e02','Now.',0.9,0.05,1), K('buck','e03','Now listen.',1.0,0.35), K('buck','a06',"Today's topic:",0.92,0.4),  # EDIT: "Now. Now listen."
 K('buck','a07','the thing that is ruining this neighborhood.',1.12,0.55),
 K('buck','a08','I will tell you what it is,',1.0,0.7), K('buck','a09','after I finish telling you what it is not.',1.18,0.08),
 R('boards','Buck, we have a lot of callers.',0.1), R('boards','Maybe just say the topic.',0.05),
 K('buck','a10','Boards.',0.9,-0.9,1), K('buck','e04','Boards!',1.1,0.12,3), K('buck','a11','I am building to it.',1.02,0.25),  # EDIT: "Boards. Boards!" (talks over him)
 K('buck','a12','It is called pacing.',0.82,0.45), T('b06',0.5,1),
 R('boards','The mute button is pacing, Buck.',0.8), Fx('rimshot',0.1), K('buck','a15','Hm.',0.8,0.2,-4),
 K('buck','e05','And the topic is,',0.78,0.5),  # EDIT: "And the topic is," held
 T('b08',1.1,4),
 Br('buck',0.45,0.5), T('b09',0.05), Fx('click',0.4), T('b11',0.1,1),
 H('h01',0.35), H('h02',0.2), H('h03',0.4), H('h04',0.25),
]
# Flip C: today's voices with spoken-language EDITS (fillers, restarts, a self-correction) on top of performance A
def _ins(lst,after,*items):
    i=next(n for n,x in enumerate(lst) if x.get('id')==after)+1; lst[i:i]=list(items)
def _rep(lst,old,*items):
    i=next(n for n,x in enumerate(lst) if x.get('id')==old); lst[i:i+1]=list(items)
FLIP_C=[dict(x) for x in FLIP_A]
_rep(FLIP_C,'f08',K('candace','x01',"Today's guest is, oh,",0.95,0.05),K('candace','x02','he is a visionary.',0.92,0.45,1))           # EDIT
_rep(FLIP_C,'f09',K('candace','x03','He has curated forty one blocks. Forty one!',1.12,0.45,1))                                      # EDIT
_rep(FLIP_C,'g03',K('garrett','x04','I think of myself as, um,',0.92,0.05),K('garrett','x05','as a listener. First.',0.94,0.7))       # EDIT
_rep(FLIP_C,'g07',K('garrett','g07','Mmm.',0.8,0.3,-5),K('garrett','x06','So.',0.8,0.4,-2))                                          # EDIT
_rep(FLIP_C,'g13',K('garrett','x07','and ideally, well,',0.95,0.6,-2),K('garrett','x08','gone by closing.',1.08,0.45,-3))            # EDIT
_rep(FLIP_C,'g14',K('garrett','x09','We prefer to, we like to say,',1.02,-0.2))                                                     # EDIT: self-correction
_rep(FLIP_C,'g23',K('garrett','g23','welcome.',0.75,0.75),K('candace','x10','Aww.',0.8,0.25,-2))                                     # EDIT

for _i in FLIP_C:
    if _i['gap']>0.3: _i['gap']=round(0.3+(_i['gap']-0.3)*0.45,2)
FLIP_C=[x for x in FLIP_C if x.get('id') not in ('g07','x06','f07')]   # keeps it near 90 s

def P(i,gap,who,db=0): return dict(who=who,id=i,text='',gap=gap,db=db)
FLIP_B=[R('trent','WBSY Talk presents: Flip That Brownstone!',0), R('trent','With your host, Candace Prowse.',0.3),
 P('p01',0.2,'candace',1), Br('candace',0.3), P('p02',0.05,'candace'), P('p03',0.6,'candace'), P('p04',0.3,'candace'),
 P('p05',0.45,'garrett'), P('p06',0.55,'garrett'), P('p07',0.6,'candace'), P('p08',0.8,'garrett'), Br('garrett',0.45), P('p09',0.05,'garrett'),
 P('p10',0.35,'candace'), P('p11',-0.1,'garrett'), P('p12',-0.15,'candace'), P('p13',0.6,'garrett'), P('p14',0.3,'candace'), P('p15',0.7,'garrett'), Fx('groan',0.1)]
# Mercer B goes on past the Hakim call once the later takes exist
MERCER_B=MERCER_B+[T('b13',0.05,3), H('h05',0.75), H('h06',0.45), T('b14',0.3), R('boards','That is not a thing.',0.3), T('b16',0.75)]

# C now that the tagged Turbo takes exist: swap the stand-ins for them
def _swap(lst,ids,*new):
    i=next(n for n,x in enumerate(lst) if x.get('id')==ids[0]); lst[i:i+len(ids)]=list(new)
_swap(MERCER_C,['a04','b01'],T('c01',0,2))
_swap(MERCER_C,['a10','e04','a11'],T('c04',-0.9,2))
_swap(MERCER_C,['e05'],T('c07',0.5))
for _n,_x in enumerate(MERCER_C):
    if _x.get('id')=='b09': MERCER_C[_n]=dict(_x)
MERCER_C=MERCER_C+[T('c13',0.05,3), K('buck','a30','Do you sell shade?',0.94,0.6,-3), H('h05',0.75), H('h06',0.45), T('c14',0.25), T('b14',0.2), R('boards','That is not a thing.',0.3), T('b16',0.75)]

MERCER_C=MERCER_C[:-2]   # ends on 'shade permit', to stay near 90 s

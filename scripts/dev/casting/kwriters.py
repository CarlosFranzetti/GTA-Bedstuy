"""Kokoro (15 Dec recipe plus new blends) reading WRITERS-SAMPLES, directed sentence by sentence. usage: ko/bin/python kwriters.py"""
import re, sys, os, json, zlib, subprocess, numpy as np, soundfile as sf
V='/tmp/claude-0/s/790617274491/scratchpad/voices'; R='/home/user/GTA-Bedstuy'
sys.path.insert(0,V); sys.path.insert(0,R+'/scripts/voice')
import accent_rules, onnxruntime as ort
from kokoro_onnx import Kokoro
import mix   # shared room, phone, level, breath, sting, master
so=ort.SessionOptions(); so.intra_op_num_threads=2; so.inter_op_num_threads=1
k=Kokoro.from_session(ort.InferenceSession(V+'/kok/kokoro-v1.0.int8.onnx',so,providers=['CPUExecutionProvider']),V+'/kok/voices-v1.0.bin')
voc=set(k.tokenizer.vocab); SR=24000
OUT=R+'/docs/swarm/voice-samples/2026-12-24-writers'; os.makedirs(OUT,exist_ok=True)
# who: (blend, speed, pitch semitones, 15-Dec-recipe?)
C={'trent':([('am_michael',.5),('am_adam',.3),('bm_george',.2)],1.08,0,1),
 'buck':([('am_onyx',1)],1.04,0,1),
 'boards':([('am_liam',1)],0.95,0,1),
 'bev':([('af_kore',.5),('bf_isabella',.3),('af_jessica',.2)],0.92,-1.0,0),
 'gerald':([('bm_george',.6),('bm_fable',.4)],0.97,0.8,0),
 'hakim':([('am_puck',.6),('am_santa',.4)],1.13,0,0),
 'candace':([('af_bella',.4),('af_heart',.4),('af_sarah',.2)],1.04,0.5,1),
 'nettie':([('af_alloy',.6),('bf_alice',.4)],0.82,-2.6,0),
 'juniper':([('af_heart',.45),('af_aoede',.35),('af_sky',.2)],0.92,0,1),
 'declan':([('am_echo',.5),('am_eric',.3),('am_puck',.2)],1.07,0,1),
 'abernathy':([('am_onyx',.45),('am_adam',.4),('bm_lewis',.15)],0.86,0,1),
 'gus':([('am_fenrir',.6),('am_michael',.4)],1.14,1.2,0),
 'hollis':([('bm_daniel',.7),('bm_lewis',.3)],0.97,0,0),
 'dev':([('am_puck',1)],1.06,1.6,0),
 'tanya':([('af_jessica',.6),('af_river',.4)],1.12,-0.4,0),
 'fairly':([('af_sky',.8),('af_heart',.2)],1.0,1.2,0),
 'marty':([('am_echo',.5),('am_michael',.5)],1.02,2.2,0),
 'denise':([('bf_emma',.4),('af_sarah',.6)],0.93,-0.8,0),
 'winston':([('am_santa',.7),('am_onyx',.3)],0.84,-0.6,0),
 'cornell':([('am_adam',.8),('am_michael',.2)],0.87,-1.4,0),
 'street1':([('am_eric',.6),('am_puck',.4)],1.1,0,0),
 'street2':([('af_river',1)],1.05,0,0),
 'street3':([('am_liam',.5),('am_fenrir',.5)],0.9,-1,0),
 'street4':([('af_nova',.7),('af_kore',.3)],1.14,0.8,0)}
ST={}
N=0
for w,(b,*_) in C.items(): ST[w]=b[0][0] if len(b)==1 else sum(g*k.get_voice_style(n) for n,g in b)
def shift(a,st):
    if abs(st)<.05: return a
    p=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','pipe:0','-af',f'rubberband=pitch={2**(st/12):.5f}:formant=preserved:pitchq=quality','-f','f32le','pipe:1'],input=a.astype('float32').tobytes(),capture_output=True,check=True)
    return np.frombuffer(p.stdout,dtype='float32').copy()
def say(who,text,sp=1.0,st=0.0):
    b,base,pit,_=C[who]
    key=V+'/work/kc/%08x-%s%s.npy'%(zlib.crc32(f'{who}|{text}|{sp:.4f}|{st:.4f}'.encode()),who,'-l1' if who=='boards' and 'wife' in text else '')
    if os.path.exists(key): return np.load(key)
    global N
    if N>=600: sys.exit(75)   # hand the render lock back; the cache makes the next pass carry on
    N+=1
    if who=='boards':
        ph=accent_rules.apply('ru',k.tokenizer.phonemize(text,'en-us'),1 if 'wife' in text else 2); ph=''.join(c for c in ph if c in voc)
        a,_sr=k.create(ph,voice=ST[who],speed=base*sp,is_phonemes=True)
    else: a,_sr=k.create(text,voice=ST[who],speed=float(np.clip(base*sp,.55,1.5)),lang='en-gb' if who in ('gerald','hollis') else 'en-us')
    a=shift(a,pit+st)
    if who=='marty': a=(a+0.7*mix.bp(a,900,2400,2)).astype('float32')
    a=mix.tighten(a,keep=.16,limit=.3).astype('float32'); np.save(key,a); return a
def sil(s): return np.zeros(int(s*SR),'float32')
def act(who,text,note=''):
    """one line, sentence by sentence: pace, pitch, weight and pauses from the delivery note and the punctuation"""
    r=np.random.default_rng(zlib.crc32((who+text).encode())); n=note.lower()
    sents=[s for s in re.findall(r'[^.!?—]+[.!?—]*["\']?',text.replace('...', '…')) if re.search(r'\w',s)]
    quiet=any(w in n for w in ('quiet','small','no air','barely','low','hushed','crack','tiny'))
    loud=any(w in n for w in ('big','exploding','voice climbing','outraged','joy'))
    faster=any(w in n for w in ('faster','building','climbing','speed'))
    slow=any(w in n for w in ('slow','unhurried','flat','failing','heavy','dry'))
    out=[]; 
    for i,s in enumerate(sents):
        s=s.strip(); f=i/max(1,len(sents)-1) if len(sents)>1 else 0
        sp=1+r.uniform(-.05,.05); st=r.uniform(-.35,.35); db=0.0; pause=.16+r.uniform(0,.12)
        if s.endswith('!'): sp*=1.06; st+=.7; db+=1.5; pause*=.6
        if s.endswith('?'): st+=.3; pause+=.1
        if quiet: sp*=.86; st-=.5; db-=4; pause+=.3
        if loud: sp*=1.04; st+=.8; db+=2
        if faster: sp*=1+.2*f; st+=1.6*f; db+=2.5*f; pause*=1-.6*f
        if slow: sp*=.92; pause+=.15
        if len(s.split())<=3 and i==len(sents)-1 and len(sents)>1: sp*=.88; pause+=0; out and out.append(sil(.28))
        x=say(who,s.replace('…','...'),sp,st)
        out+= [mix.level(x,-18+db), sil(pause if not s.endswith('—') else .02)]
    return np.concatenate(out[:-1]) if out else sil(.1)
MD=open(R+'/docs/swarm/tasks/WRITERS-SAMPLES.md').read()
def sketch(title_key,slug):
    part=MD.split(title_key)[1].split('\n## ')[0]
    L=re.findall(r'^\*\*([A-Z]+)\*\*(?: \(([^)]*)\))?: (.*?)\s*$',part,re.M)
    return [(w.lower(),note,t) for w,note,t in L]
def clean(t): return re.sub(r'\[[^\]]*\]|\(over\)','',t).strip()
BEATS={'the first crack':.9,'the room changes hands':.8,'looking into the abyss':1.0,'very quiet':1.1,'no air at all':1.1,'the smile still on, the voice gone':1.3,
 'gentle as a dentist':.7,'tiny':.8,'genuinely moved, then not':.7,'small, boyish':.8,'barely':.7,'deeply satisfied':.5}
SPEC={'nettie':'slow','boards':'flat'}
def place(who,a,scene):
    if scene=='spot':
        if who in ('bev','gerald','hakim'): return mix.level(np.tanh(mix.bp(a,320,3300)*2.2)/2.2,-19.5)
        if who=='buck': return mix.car(a)
        return a
    y=mix.room(a,.5,.2 if who=='nettie' else .12)
    return y*(.85 if who=='nettie' else 1)
def mixsketch(lines,scene,path):
    rng=np.random.default_rng(5); events=[(0.05,mix.sting())]; end=.8
    for i,(who,note,text) in enumerate(lines):
        over='(over)' in text or (i and lines[i-1][2].rstrip().endswith('—'))
        a=act(who,clean(text),note+' '+SPEC.get(who,''))
        if 'airhorn' in text:
            n=int(.7*SR); t=np.arange(n)/SR; h=sum(2*((t*f)%1)-1 for f in (311,370,466)); h=(mix.bp(h.astype('float32'),250,3500,2)*.07*np.minimum(1,(n-np.arange(n))/2000)).astype('float32')
        a=place(who,a,scene)
        gap=BEATS.get(note, rng.uniform(.12,.42))
        if note in ('cutting in',) or (text.endswith('!') and i and lines[i-1][0]!=who and rng.random()<.35): gap=-.18
        if over: gap=-.55 if '(over)' in text else -.12
        start=max(0,end+gap)
        if len(text.split())>28: b=mix.breath(); events.append((start,b)); start+=len(b)/SR*.9
        events.append((start,a)); dur=len(a)/SR-(.45 if scene=='house' else 0); end=start+dur
        if 'airhorn' in text: events.append((end if text.strip().startswith('[') is False else start,h)); end+=.55
    total=int((end+1.2)*SR); m=np.zeros(total,'float32')
    for st,x in events:
        s=int(st*SR); e=min(total,s+len(x)); m[s:e]+=x[:e-s]
    bed=mix.sosfilt(mix.butter(2,250 if scene=='spot' else 900,'low',fs=SR,output='sos'),rng.standard_normal(total)).astype('float32')
    bed*=10**((-50 if scene=='spot' else -58)/20)/np.sqrt((bed**2).mean())
    return mix.master(m+bed,path)
ENG='Kokoro-82M v1.0 int8 (kokoro-onnx), directed per sentence'
LIC='Apache-2.0 (model); eSpeak NG (GPL-3.0) used on the build machine only for phonemes'
def recipe(w): return ('15 Dec recipe: ' if C[w][3] else 'new blend: ')+w+' = '+' + '.join(f'{n} {g}' for n,g in C[w][0])
clips=[]
def add(f,who,title,text,res):
    clips.append(dict(file=f,who=who,title=title,text=text,engine=ENG+'; '+'; '.join(recipe(w) for w in who),licence=LIC,**res))
    json.dump([dict(c,who=', '.join(x.title() if not x.startswith('street') else 'Street' for x in c['who'])) for c in clips],open(OUT+'/clips.json','w'),indent=1)
SK=(('## Sketch one','the-spot','spot','Mercer in the Morning: The Spot'),('## Sketch two','the-open-house','house','Flip That Brownstone: The Open House'))
for key,slug,scene,title in SK[:1]:
    L=sketch(key,slug); res=mixsketch(L,scene,f'{OUT}/sketch-{slug}.mp3')
    cast=list(dict.fromkeys(w for w,_,_ in L))
    add(f'sketch-{slug}.mp3',cast,title,'\n'.join(f'{w.title()}: {clean(t)}' for w,_,t in L),res); print(slug,len(L),'lines',res,flush=True)
# the thirty lines: (who, note) per number; a slash splits a two-hander
NOTE={1:'kindly, slow',2:'fond, slow',3:'voice climbing, faster',4:'big, faster',5:'',6:'faster',7:'exploding',8:'low',10:'dry, slow',11:'unhurried',13:'no air, quiet',14:'failing, slow',
 15:'',16:'dry',17:'voice climbing',18:'small',19:'low, flat',20:'heavy',21:'',22:'quiet, breath',23:'',24:'',25:'unhurried',26:'low',27:'slow'}
def two(i): return {9:[('boards','flat'),('buck','very quiet')],12:[('nettie','dry'),('juniper','')],29:[('street2',''),('street3','dry')]}.get(i)
block=MD.split('## Thirty lines')[1].split('\n## ')[0]
for num,body in re.findall(r'^(\d+)\. (.*)$',block,re.M):
    n=int(num); head,text=body.split(': ',1)
    if two(n):
        parts=[p.strip() for p in text.split(' / ')]; cast=[c[0] for c in two(n)]
        x=[]
        for (w,note),p in zip(two(n),parts): x+=[act(w,p,note),sil(.45 if n!=9 else .9)]
        a=np.concatenate(x[:-1])
    else:
        w=head.lower() if head!='Street' else {28:'street1',30:'street4'}[n]; cast=[w]; a=act(w,text,NOTE.get(n,''))
    a=mix.room(a,.28,.08)
    f=f'line-{n:02d}-'+'-'.join('street' if c.startswith('street') else c for c in cast)+'.mp3'
    add(f,cast,f'Line {n}',body,mix.master(a,f'{OUT}/{f}'))
    if n%10==0: print('lines',n,flush=True)
for key,slug,scene,title in SK[1:]:
    L=sketch(key,slug); res=mixsketch(L,scene,f'{OUT}/sketch-{slug}.mp3')
    cast=list(dict.fromkeys(w for w,_,_ in L))
    add(f'sketch-{slug}.mp3',cast,title,'\n'.join(f'{w.title()}: {clean(t)}' for w,_,t in L),res); print(slug,len(L),'lines',res,flush=True)

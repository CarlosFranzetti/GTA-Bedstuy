# mix.py <version> : builds <out>/<version>.mp3 and <version>.voice.wav / .json (placed phrases) from today's clips and new renders.
import sys,json,subprocess,os,numpy as np,soundfile as sf
R='/home/user/GTA-Bedstuy/.claude/worktrees/agent-adcb5f369f9819808'; SR=24000
OUT=R+'/docs/swarm/voice-samples/2026-12-26-human'; os.makedirs(OUT,exist_ok=True)
NOW={s['show']:s for s in json.load(open('now.json'))}
def dec(path,off=None,ln=None,af=None):
    data=open(path,'rb').read()
    if off is not None: data=data[off:off+ln]
    c=['ffmpeg','-v','error','-i','pipe:0']+(['-af',af] if af else [])+['-f','f32le','-ac','1','-ar',str(SR),'pipe:1']
    return np.frombuffer(subprocess.run(c,input=data,capture_output=True,check=True).stdout,np.float32).copy()
def trim(x,pad=0.02):
    h=240; n=len(x)//h
    r=np.array([np.sqrt(np.mean(x[i*h:(i+1)*h]**2)) for i in range(n)])
    on=np.where(r>max(r.max()*0.03,1e-4))[0]
    if not len(on): return x
    y=x[max(0,on[0]*h-int(pad*SR)):min(len(x),(on[-1]+1)*h+int(pad*SR)*3)].copy()
    f=120; y[:f]*=np.linspace(0,1,f); y[-f:]*=np.linspace(1,0,f); return y
def level(x,db):   # speech RMS (loud frames) to -18 dBFS + db
    h=480; r=np.array([np.sqrt(np.mean(x[i:i+h]**2)) for i in range(0,max(1,len(x)-h),h)])
    r=r[r>r.max()*0.15]; return x*(10**((-18+db)/20)/np.sqrt(np.mean(r**2)))
def breath(d,seed):
    n=int(d*SR); rng=np.random.default_rng(seed); w=rng.standard_normal(n)
    S=np.fft.rfft(w); f=np.fft.rfftfreq(n,1/SR); S*=np.exp(-((np.log(f+1)-np.log(1400))**2)/(2*0.6**2)); w=np.fft.irfft(S,n)
    t=np.linspace(0,1,n); e=np.sin(np.pi*np.minimum(1,t**0.7))**2
    return (w/np.std(w)*e*10**(-36/20)).astype(np.float32)
STUDIO=('highpass=f=90,lowshelf=g=2:f=170,equalizer=f=3200:t=q:w=1:g=2.5,deesser,'
        'acompressor=threshold=-24dB:ratio=3:attack=8:release=120:makeup=2,aecho=1:0.93:23|41:0.09|0.06')
CHAIN={'buck':STUDIO,'candace':STUDIO,'garrett':STUDIO,'boards':STUDIO,
       'hakim':'highpass=f=350,lowpass=f=3200,acompressor=threshold=-24dB:ratio=4:makeup=3',
       'trent':'highpass=f=110,equalizer=f=2500:t=q:w=1:g=3,acompressor=threshold=-22dB:ratio=4:makeup=2'}
def fxbus(x,af):
    p=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','pipe:0','-af',af,'-f','f32le','pipe:1'],input=x.astype(np.float32).tobytes(),capture_output=True,check=True)
    y=np.frombuffer(p.stdout,np.float32); return np.pad(y,(0,max(0,len(x)-len(y))))[:len(x)]
def banked(show,who,text):
    for e in NOW[show]['events']:
        if e.get('who')==who and e.get('text')==text: return dec(R+'/public/voice/'+e['file'],e['off'],e['len'])
    raise KeyError((who,text))
def themefile(n): return dec(f'{R}/public/voice/themes/{n}.mp3')
def envelope(x,log,at):
    g=np.ones(len(x),np.float32)
    if not log: return x
    t=np.arange(len(x))/SR+at; pts=[]; cur=1.0
    for kind,v,tt in log:
        if kind=='set': pts+=[(tt-1e-3,cur),(tt,v)]
        else: pts.append((tt,v))
        cur=v
    return x*np.interp(t,[p[0] for p in pts],[p[1] for p in pts]).astype(np.float32)

def nowitems(show,until):
    out=[]; music=[]
    for e in NOW[show]['events']:
        if e['at']>until: continue
        if e['kind']=='clip':
            out.append((e['at'],e['who'],level(dec(R+'/public/voice/'+e['file'],e['off'],e['len']),0),e['text']))
        else: music.append((e['at'],envelope(themefile(e['name']),e['gain'],e['at'])))
    return out,music

def perf(show,items,raw):
    JOBS={j['id']:j['text'] for j in json.load(open('jobs.json'))}
    """items as in scripts.py. raw(it) -> audio of a new render."""
    theme=next(e for e in NOW[show]['events'] if e['kind']=='sound')
    first=next(e for e in NOW[show]['events'] if e['kind']=='clip')['at']
    music=[(theme['at'],envelope(themefile(theme['name']),theme['gain'],theme['at']))]
    placed=[]; end=first; last_voice_end=first
    for i,it in enumerate(items):
        if 'fx' in it:
            x=themefile('fx-'+it['fx']); at=end+it['gap']; music.append((at,x*0.8)); end=at+min(1.2,len(x)/SR); continue
        if 'br' in it: x=breath(it['br'],i); txt=''
        elif 'clip' in it: x=level(trim(banked(show,it['who'],it['clip'])),it['db']); txt=it['clip']
        else: x=level(trim(raw(it)),it['db']); txt=it['text'] or JOBS[it['id']]
        at=max(first if not placed else 0,end+it['gap'])
        placed.append((at,it['who'],x,txt)); end=at+len(x)/SR
    return placed,music

def write(name,placed,music):
    n=int((max([a+len(x)/SR for a,_,x,_ in placed]+[0])+1.0)*SR)
    bus={}
    for at,who,x,_ in placed:
        b=bus.setdefault(who,np.zeros(n,np.float32)); i=int(at*SR); x=x[:n-i]; b[i:i+len(x)]+=x
    voice=sum(fxbus(b,CHAIN[w]) for w,b in bus.items())
    mus=np.zeros(n,np.float32)
    for at,x in music:
        i=int(at*SR); x=x[:n-i]; mus[i:i+len(x)]+=x
    mix=voice+mus
    sf.write(f'{name}.mix.wav',mix,SR,subtype='FLOAT'); sf.write(f'{name}.voice.wav',voice,SR,subtype='FLOAT')
    json.dump([dict(at=round(a,3),dur=round(len(x)/SR,3),who=w,text=t) for a,w,x,t in placed],open(f'{name}.json','w'))
    p=subprocess.run(['ffmpeg','-i',f'{name}.mix.wav','-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
    lufs=float(p.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'{name}.mix.wav','-af',f'volume={-17-lufs:.2f}dB,alimiter=limit=0.82:attack=2:release=60:level=false','-ac','1','-ar','24000','-b:a','56k',f'{OUT}/{name}.mp3'],check=True)
    print(name,round(n/SR,1),'s')

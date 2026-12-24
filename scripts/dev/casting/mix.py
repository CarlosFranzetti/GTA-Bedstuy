import os, sys, json, subprocess, numpy as np, soundfile as sf, librosa, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, fftconvolve
V='/tmp/claude-0/s/790617274491/scratchpad/voices'; sys.path.insert(0,V)
from scenes import SPOT, HOUSE, ABER, ALL
OUT='/home/user/GTA-Bedstuy/docs/swarm/voice-samples/2026-12-24-casting'; os.makedirs(OUT,exist_ok=True)
SR=24000; rng=np.random.default_rng(3); meter=pyln.Meter(SR)
def load(i):
    a,sr=sf.read(f'{V}/work/raw/{i}.wav',dtype='float32')
    if a.ndim>1: a=a.mean(1)
    return librosa.resample(a,orig_sr=sr,target_sr=SR) if sr!=SR else a
def have(i): return os.path.exists(f'{V}/work/raw/{i}.wav')
def tighten(a,keep=0.3,limit=0.42):
    "trim the ends and shorten long pauses inside a line"
    iv=librosa.effects.split(a,top_db=38,frame_length=1024,hop_length=256)
    if len(iv)==0: return a
    out=[]; prev=None
    for s,e in iv:
        if prev is not None:
            g=s-prev
            if g>limit*SR: out.append(a[prev:prev+int(keep*SR/2)]); out.append(a[s-int(keep*SR/2):s])
            else: out.append(a[prev:s])
        out.append(a[s:e]); prev=e
    x=np.concatenate(out); n=int(.008*SR); x[:n]*=np.linspace(0,1,n); x[-n:]*=np.linspace(1,0,n); return x
def lufs(a):
    if len(a)<SR//2: a=np.tile(a,int(np.ceil(SR/2/len(a)))+1)
    return meter.integrated_loudness(a)
def level(a,t): 
    g=10**((t-lufs(a))/20); return np.tanh(a*g*1.05)/1.05
def bp(a,lo,hi,o=3): return sosfilt(butter(o,[lo,hi],'bandpass',fs=SR,output='sos'),a).astype('float32')
def room(a,rt,wet,lp=4500,pre=0.008):
    n=int(rt*SR); ir=rng.standard_normal(n)*np.exp(-6.9*np.arange(n)/n); ir=sosfilt(butter(2,lp,'low',fs=SR,output='sos'),ir)
    ir/=np.sqrt((ir**2).sum()); ir=np.concatenate([np.zeros(int(pre*SR)),ir])
    w=fftconvolve(a,ir)[:len(a)+n]; d=np.concatenate([a,np.zeros(len(w)-len(a))]); return (d*(1-wet*.3)+w*wet).astype('float32')
def car(a):
    y=a.copy()
    for d,g in ((3.1,.22),(5.7,-.16),(9.3,.11)):
        k=int(d*SR/1000); y[k:]+=g*a[:-k]
    return y.astype('float32')
def breath(sec=0.28):
    n=int(sec*SR); x=bp(rng.standard_normal(n).astype('float32'),600,3800,2)
    env=np.sin(np.linspace(0,np.pi,n))**2*np.linspace(.5,1,n); x=x*env; return x/np.abs(x).max()*0.028
def sting():
    n=int(.7*SR); t=np.arange(n)/SR; x=sum(np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t) for f in (392,494,587,784))
    return (x*np.exp(-t*4.5)*np.minimum(1,t/.01)*0.05).astype('float32')
QUIET={'s06':-22,'s08':-23,'s11a':-22,'h45':-23,'h07':-20,'jref':-20,'h13':-19}
LOUD={'s02a':-15,'s02b':-16,'s04b':-15.5,'s11b':-15,'s13':-15,'s15':-15,'h02a':-16}
def master(a,path,t=-16.0):
    a=a*10**((t-meter.integrated_loudness(a))/20)
    p=10**(-2.0/20); over=np.abs(a)>p*.8
    a[over]=np.sign(a[over])*(p*.8+p*.2*np.tanh((np.abs(a[over])-p*.8)/(p*.2)))
    sf.write('/tmp/claude-0/s/790617274491/scratchpad/voices/work/m.wav',a,SR)
    subprocess.run(['ffmpeg','-v','error','-y','-i',V+'/work/m.wav','-ac','1','-ar','24000','-b:a','64k',path],check=True)
    return dict(seconds=round(len(a)/SR,1),lufs=round(float(meter.integrated_loudness(a)),1),peak_dbfs=round(float(20*np.log10(np.abs(a).max())),1))
def clip(ids,path,gap=0.45,tail=0.25):
    "a solo take: lines with pauses, dry but for a little studio room, levels kept apart"
    parts=[]
    for i in ids:
        x=tighten(load(i),limit=.7,keep=.5) if i.startswith('a1') else tighten(load(i))
        parts+= [level(x,QUIET.get(i.split('_')[0],LOUD.get(i.split('_')[0],-18))), np.zeros(int(gap*SR),'float32')]
    return master(room(np.concatenate(parts[:-1]),.28,.08),path)
def scene(lines,kind,path):
    t=0.8; events=[]; prev_end=0.8; used=[]
    for l in lines:
        i=l['id']
        if not have(i): continue
        x=load(i)
        x=tighten(x,limit=.75,keep=.55) if i in ('h11','h15','h05','s01') else tighten(x)
        x=level(x,QUIET.get(i,LOUD.get(i,-18)))
        w=l['who']
        if l.get('fx')=='phone': x=level(np.tanh(bp(x,320,3300)*2.2)/2.2,-19.5)
        elif kind=='spot' and w=='buck': x=car(x)
        elif kind=='house':
            x=room(x,.5,.2 if w=='nettie' else .12)
            if w=='nettie': x*=0.85
        start=max(0,prev_end+l['gap'])
        if l.get('breath'):
            b=breath(); events.append((max(0,start),b)); start+=len(b)/SR*0.9
        events.append((start,x)); used.append((i,w,round(start,2)))
        prev_end=start+len(x)/SR
        if kind=='house' and w!='trent': prev_end-= (len(room(np.zeros(1,'float32'),.5,.1))-1)/SR*0.9
    total=int((prev_end+1.0)*SR); mix=np.zeros(total,'float32')
    s=sting(); mix[int(.05*SR):int(.05*SR)+len(s)]+=s
    for st,x in events:
        a=int(st*SR); e=min(total,a+len(x)); mix[a:e]+=x[:e-a]
    bed=rng.standard_normal(total).astype('float32')
    bed=sosfilt(butter(2,250 if kind=='spot' else 900,'low',fs=SR,output='sos'),bed).astype('float32')
    bed*=10**((-50 if kind=='spot' else -58)/20)/np.sqrt((bed**2).mean())
    if kind!='spot': pass
    return dict(master(mix+bed,path), lines=len(used), order=used)
if __name__=='__main__':
    res={}
    takes={'buck-1':['s02a','s02b','s06','s08'],'buck-2':['s02a_t2','s02b_t2','s06_t2','s08_t2'],'buck-3':['s02a_t3','s02b_t3','s06_t3','s08_t3'],
      'candace-1':['h02a','h02b','h45'],'candace-2':['h02a_t2','h02b_t2','h45_t2'],'candace-3':['h02a_t3','h02b_t3','h45_t3'],
      'abernathy-1':['a1'],'abernathy-2':['a1_t2']}
    for n,ids in takes.items():
        if all(have(i) for i in ids): res[n]=clip(ids,f'{OUT}/{n}.mp3',gap=0.5 if 'candace' in n else .4)
    if all(have(l['id']) for l in SPOT): res['scene-the-spot']=scene(SPOT,'spot',f'{OUT}/scene-the-spot.mp3')
    if all(have(l['id']) for l in HOUSE): res['scene-the-open-house']=scene(HOUSE,'house',f'{OUT}/scene-the-open-house.mp3')
    json.dump(res,open(V+'/work/mix.json','w'),indent=1)
    for k,v in res.items(): print(k,{a:b for a,b in v.items() if a!='order'})

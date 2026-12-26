import sys,json,numpy as np,soundfile as sf,librosa
SR=24000
def pitch(x):
    f,v,p=librosa.pyin(x,fmin=55,fmax=500,sr=SR,frame_length=2048,hop_length=480)
    return f[v&~np.isnan(f)]
res={}
for name in sys.argv[1:]:
    pl=json.load(open(name+'.json')); x,_=sf.read(name+'.voice.wav',dtype='float32')
    start=min(p['at'] for p in pl); end=max(p['at']+p['dur'] for p in pl)
    y=x[int(start*SR):int(end*SR)]; h=480
    r=np.array([np.sqrt(np.mean(y[i:i+h]**2)) for i in range(0,len(y)-h,h)]); quiet=r<10**(-42/20)
    runs=[];n=0
    for q in quiet:
        if q: n+=1
        else:
            if n*h/SR>=0.15: runs.append(n*h/SR)
            n=0
    words=[p for p in pl if p['text']]
    gaps=[];over=0
    ss=sorted(pl,key=lambda p:p['at'])
    sp=[p for p in ss if p['text']]
    for a,b in zip(sp,sp[1:]):
        g=b['at']-(a['at']+a['dur'])
        if a['who']!=b['who']: gaps.append(g); over+=g<0
    out=dict(sec=round(end-start,1),pauses=len(runs),pause_per_min=round(len(runs)/(end-start)*60,1),pause_med=round(float(np.median(runs)),2),pause_sd=round(float(np.std(runs)),2),pause_p90=round(float(np.percentile(runs,90)),2),pause_max=round(max(runs),2),
        pauses_over_07=sum(r>0.7 for r in runs),turn_gap_mean=round(float(np.mean(gaps)),2),turn_gap_sd=round(float(np.std(gaps)),2),overlaps=int(over),nonverbal=len(pl)-len(words))
    for who in sorted({p['who'] for p in words}):
        ph=[p for p in words if p['who']==who]
        if who not in ('buck','candace','garrett'): continue
        rates=[];meds=[];db=[];allf=[]
        for p in ph:
            seg=x[int(p['at']*SR):int((p['at']+p['dur'])*SR)]
            nw=len(p['text'].replace('[chuckle]','').replace('[sigh]','').split())
            if nw>=2: rates.append(nw/p['dur'])
            f=pitch(seg)
            if len(f)>5: allf.append(f); meds.append(np.median(f))
            db.append(20*np.log10(np.sqrt(np.mean(seg**2))+1e-9))
        f=np.concatenate(allf); med=float(np.median(f))
        out[who]=dict(phrases=len(ph),hz=round(med),range_st=round(float(12*np.log2(np.percentile(f,90)/np.percentile(f,10))),1),line_to_line_st=round(float(np.std(12*np.log2(np.array(meds)/med))),2),wps_mean=round(float(np.mean(rates)),2),wps_sd=round(float(np.std(rates)),2),loud_sd_db=round(float(np.std(db)),1))
    res[name]=out; print(name,json.dumps(out),flush=True)
    json.dump(out,open(name+'.m.json','w'))

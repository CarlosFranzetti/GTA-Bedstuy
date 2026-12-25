"""Direction D: a screen-print poster. Three ink plates (mustard, red, navy) on cream paper, printed slightly out of register, halftone where a plate fades. Underdrawing "d1"."""
import sys, os, numpy as np; from draw import *
from PIL import Image, ImageDraw, ImageFont
HERE=os.path.dirname(os.path.abspath(__file__)); r=np.random.default_rng(5)
Y,R,K=(Art('#000000') for _ in range(3)); P={'y':Y,'r':R,'k':K}
def on(fn,inks):                                   # draw with fn(art, colour): full ink on the named plates, knocked out of the others
    for n,p in P.items(): fn(p,'#ffffff' if n in inks else '#000000')
def sh(p,inks): on(lambda a,c:a.shape(p,c),inks)
def po(p,inks): on(lambda a,c:a.poly(p,c),inks)
def re(x,y,w,h,inks): on(lambda a,c:a.rect(x,y,w,h,c),inks)
def di(x,y,q,inks,ry=None): on(lambda a,c:a.disc(x,y,q,c,ry),inks)
def ik(p,w,inks,**k): on(lambda a,c:a.ink(p,w,c,**k),inks)
def ln(x0,y0,x1,y1,w,inks): on(lambda a,c:a.line(x0,y0,x1,y1,w,c),inks)
def tone(art,fn,ang,pitch=11):                      # halftone: dots whose size follows fn(x,y) in 0..1
    yy,xx=np.mgrid[0:H*S,0:W*S].astype(np.float32); c,s=np.cos(ang),np.sin(ang); u,v=(xx*c+yy*s)/S/pitch,(-xx*s+yy*c)/S/pitch
    d=np.hypot(u-np.round(u),v-np.round(v)); q=np.clip(fn(xx/S,yy/S),0,1); m=(np.clip((np.sqrt(q)*.72-d)*pitch*S*.8+.5,0,1)*255).astype(np.uint8); m[q<.015]=0; return m
# sky: mustard rising from the horizon as dots, a red sun
m=tone(Y,lambda x,y:np.clip((y-250)/620,0,1)**1.3,.4); Y.put(m,'#ffffff'); Y.rect(0,880,1920,200,'#ffffff')
di(975,430,385,'r')
# the name, huge, behind everything (Anton, open licence, the game's own face)
f=ImageFont.truetype(sys.argv[2],455); im=Image.new('L',(W*S,H*S)); d=ImageDraw.Draw(im)
f=ImageFont.truetype(sys.argv[2],760)
def word(t,x0,x1,y0,y1):
    b=d.textbbox((0,0),t,font=f); g=Image.new('L',(b[2]-b[0],b[3]-b[1])); ImageDraw.Draw(g).text((-b[0],-b[1]),t,font=f,fill=255); im.paste(g.resize((int((x1-x0)*S),int((y1-y0)*S)),Image.LANCZOS),(int(x0*S),int(y0*S)))
word('BED',70,690,110,560); word('STUY',1290,1860,110,560)
t=np.array(im); 
for n,p in P.items(): p.put(t,'#ffffff' if n=='k' else '#000000')
# elevated line and train across the back, roofs under it
def skyline(base,lo,hi,inks,seed,wl,wh):
    q=np.random.default_rng(seed); x=-20
    while x<1930:
        w=int(q.integers(wl,wh)); h=int(q.integers(lo,hi)); re(x,base-h,w,h+300,inks); re(x-4,base-h-8,w+8,14,inks)
        if q.random()<.6: re(x+w*.2,base-h-34,w*.16,34,inks)
        x+=w
skyline(820,60,190,'r',2,70,150)
for a,c in ((Y,'#ffffff'),(R,'#ffffff'),(K,'#000000')): tower(a,300,690,104,c,c); tower(a,1560,650,128,c,c)
for x,y0,s0 in ((300,690,104),(1560,650,128)):
    b=y0-s0*.95
    for q in (.2,.45,.7,.93): re(x-s0*.5,b-s0*q,s0,s0*.03,'k')
    on(lambda a,c:a.ink(f"{x-s0*.56},{b-s0} {x},{b-s0*1.42} {x+s0*.56},{b-s0}",5,c,w0=1,w1=1),''); po([(x+s0*.18,b-s0*.05),(x+s0*.17,b-s0),(x+s0*.46,b-s0),(x+s0*.5,b-s0*.05)],'rk')
re(0,742,1920,26,'k'); re(0,776,1920,8,'k')
for i in range(0,97): ln(i*20,742,i*20,730,4,'k')
re(0,728,1920,5,'k')
for x in range(-90,1930,260):
    re(x,760,34,330,'k'); re(x-34,784,102,12,'k'); sh(f"{x-70},784! {x-20},806 {x},860! {x},784!",'k'); sh(f"{x+104},784! {x+54},806 {x+34},860! {x+34},784!",'k')
for i in range(5):                                                                    # the train: five cars, no lettering
    x=-120+i*430; re(x,606,416,118,'k'); re(x+8,612,400,10,'r'); re(x+8,690,400,14,'')
    for k in range(9): re(x+18+k*43,634,31,40,'y' if k not in(2,6) else ''); 
    for k in (60,330): di(x+k,724,12,'k')
# street
re(0,968,1920,112,'k'); re(0,968,1920,9,''); 
for i in range(9): po([(60+i*230,1034),(170+i*230,1034),(150+i*230,1050),(36+i*230,1050)],'y')
# ---- the man, knocked out of everything with a cream edge
hair="918,168 924,146 938,124 960,108 990,103 1016,113 1036,134 1042,162 1032,172 1004,172 984,188 964,190 950,206 932,192"
face="944,200 955,184 984,180 1004,168 1030,163 1043,180 1047,197 1045,206 1055,223 1048,230! 1045,236 1048,243 1042,248 1040,259 1028,267 1008,268 994,276 990,300 950,300 936,262 944,236"
jack="930,252 906,276 884,300 878,330 880,360 892,420 906,480 908,530 902,570 940,580 995,586! 1040,574! 1036,540 1036,440 1040,400 1030,340 1010,310 980,290 965,270 955,250"
arm="884,302 878,330 886,360 910,400 944,436 990,458 1040,456 1108,450! 1108,412! 1050,414 1006,412 990,398 962,352 940,318 910,300"
legB="908,572! 995,584! 1000,640 962,664 900,772 850,808 746,890! 712,856! 816,762 858,738 872,680 892,622"
legF="985,584! 1036,572! 1062,598 1100,722 1118,786 1158,926! 1112,942! 1060,796 1050,748 995,656 975,620"
shoeB="712,856! 698,864 668,888 682,914 734,984 756,994 770,984 770,960 760,920 746,892!"
shoeF="1120,944! 1160,920 1200,924 1232,918 1258,926 1262,938 1240,956 1136,986 1126,970"
crate=[(1054,402),(1268,402),(1268,568),(1054,568)]
def outline(a,c):
    for s0 in (hair,face,jack,arm,legB,legF,shoeB,shoeF): a.ink(s0,15,c,w0=1,w1=1,closed=True); a.shape(s0,c)
    a.poly([(1046,366),(1276,366),(1276,576),(1046,576)],c)
on(outline,'')
sh(legF,'k'); sh(legB,'k'); sh(shoeB,'' ); sh(shoeF,'')
sh("668,888 682,914 734,984 756,994 748,1000 726,990 674,920 660,890",'k'); sh("1136,986 1240,956 1262,938 1262,950 1242,966 1138,996",'k'); sh("668,888 690,868 700,880 690,910 706,950 690,934",'yr'); sh("1120,944! 1138,934 1146,956 1144,984 1136,986 1126,970",'yr')
for x,y in ((742,900),(750,914),(757,929)): ln(x-20,y+8,x+4,y-6,4,'k')
for x,y in ((1166,922),(1182,924),(1198,922)): ln(x-6,y+18,x+4,y-1,4,'k')
ik("1006,612 1040,700 1072,792 1112,920",7,'',w0=.1); ik("888,650 876,730 812,790 744,860",7,'',w0=.1); ik("940,600 952,640 930,690",5,'')
sh(jack,'y'); sh("1010,306 1030,340 1040,400 1036,440 1036,570 1012,566 1010,440 1004,370 990,310",'')           # jacket, tee
sh("878,330 892,420 906,480 908,530 902,570 940,580 995,586! 1000,540 960,520 938,470 920,410 900,370",'yr'); sh("962,470 990,466 1006,470 1006,520 984,500",'yr')
re(906,544,94,6,'k')
sh(arm,'y'); sh("886,360 910,400 944,436 990,458 1040,456 1108,450! 1108,436 1040,440 992,438 956,412 920,372 900,340",'yr')
ik("940,318 962,352 990,398 1006,412 1050,414 1106,412",6,'k',w0=.2); ik("880,356 910,400 944,436 990,459 1040,457 1108,451",7,'k'); ik("1010,430 1024,440 1022,452",4,'k'); ik("930,252 906,276 884,300 878,330 880,360 892,420 906,480 908,530 902,572 940,582 996,588",6,'k'); re(1084,410,7,44,'k')
sh(face,'y'); sh("944,200 955,184 976,182 990,204 992,226 1008,240 1020,258 1006,268 994,276 990,300 950,300 936,262 944,236",'yr')
sh("976,214 992,226 1012,234 1030,232 1044,236 1046,246 1041,260 1028,268 1008,269 992,262 980,246",'k'); ik("1034,242 1047,241",3,'y',w0=.6,w1=.6)
sh("1022,190 1034,186 1041,190 1036,196 1026,196",'k'); ik("1014,183 1028,177 1042,181",5,'k',w0=.4); ik("1045,206 1055,223 1048,230 1040,229",4,'k',w0=.2)
sh("958,192 970,190 977,204 970,220 960,214",'y'); ik("960,196 970,196 970,212",4,'k')
q=curve(hair,True,5); sh(hair,'k'); last=q[0]
for z in q:
    if np.linalg.norm(z-last)>13: di(z[0],z[1],9.5,'k'); last=z
for i in range(26): x,y=r.uniform(935,1026),r.uniform(114,164); on(lambda a,c:a.ink([(x+np.cos(t)*7,y+np.sin(t)*7) for t in np.linspace(-2.6,.2,8)],3,c),'r')
sh("950,250 936,262 916,280 946,300 976,322 996,322 986,300 966,280",'y'); ik("952,250 962,276 986,300 998,324",6,'k')
sh("958,270 976,264 992,280 1000,296 990,306 972,300",'k'); sh("1002,276 1018,276 1032,294 1026,312 1012,314 1000,296",'k'); di(1014,290,8,'r',12)
# the crate of records
po(crate,'k'); x=1062
for i,(w,h,c) in enumerate([(20,34,'r'),(16,24,''),(24,40,'y'),(18,28,'yr'),(22,38,''),(18,26,'r'),(26,42,'y'),(16,30,''),(20,36,'yr'),(18,28,'r')]):
    re(x,406-h,w-3,h+160,c); x+=w+.8
for y in (406,452,498,544): re(1054,y,214,26,'y'); re(1054,y+19,214,7,'yr')
for x in (1054,1250): re(x,402,18,168,'y'); re(x+13,402,5,168,'yr')
on(lambda a,c:[a.line(*l,5,c) for l in ((1054,402,1268,402),(1268,402,1268,570),(1268,570,1054,570),(1054,570,1054,402))],'k')
hand="1100,413! 1138,406 1172,406 1200,412 1214,424 1210,432 1192,430 1216,440 1216,450 1194,446 1206,458 1196,466 1176,458 1150,456 1100,453!"
on(lambda a,c:(a.ink(hand,13,c,w0=1,w1=1,closed=True),a.shape(hand,c)),'k'); sh(hand,'y'); sh("1100,434! 1140,440 1172,444 1196,456 1196,466 1176,458 1150,456 1100,453!",'yr'); po([(1080,416),(1112,415),(1112,436),(1080,438)],'y'); po([(1080,437),(1112,436),(1112,450),(1080,449)],'yr'); ik("1160,428 1184,430 1204,430",4,'k'); ik("1164,440 1186,444 1206,449",4,'k')
# print: each plate shifted a little, its ink a little uneven, multiplied on the paper
paper=np.array(rgb('#f1e2c0'),np.float32)/255; out=np.ones((H*S,W*S,3),np.float32)*paper
for p,c,dx,dy in ((Y,'#f2ac22',3,-2),(R,'#e0402c',-3,2),(K,'#1a2342',0,0)):
    m=p.a[...,0].astype(np.float32)/255; m=np.roll(np.roll(m,dx,1),dy,0); w=cv2.resize(cv2.GaussianBlur(r.normal(0,1,(H//2,W//2)).astype(np.float32),(0,0),1.6),(W*S,H*S)); w/=w.std(); m*=np.clip(.965+w*.022,0,1)-(w>3.1)*.5
    out*=1-m[...,None]*(1-np.array(rgb(c),np.float32)/255)
a=Art('#000000'); a.a=(np.clip(out,0,1)*255).astype(np.uint8); a.save(sys.argv[1],grain=3)

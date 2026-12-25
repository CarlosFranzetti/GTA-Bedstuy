"""Direction C: night, neon, club. Adele in profile, headphones and big glasses; two lamps: magenta from the front, cyan from behind (underdrawing "c1")."""
import sys, numpy as np; from draw import *
INK='#0b0618'; a=Art('#1b0d3a'); r=np.random.default_rng(9)
MAG,PINK,HOT,CY,VI='#c2185f','#ff4f8b','#ffc2b0','#25d4dc','#3a1766'
# the room: beams from a truss, stacks of speakers, then the neon record behind her head
a.poly([(0,0),(1920,0),(1920,1080),(0,1080)],'#1b0d3a'); a.shape("0,700! 500,640 1100,660 1920,600! 1920,1080! 0,1080!",'#2a1152')
for x0,x1,w,c,k in ((1180,1560,250,'#5a1f86',.55),(1420,1090,210,'#7a2090',.4),(1700,1880,260,'#5a1f86',.55),(300,-60,240,'#1f4f8a',.5),(560,300,200,'#1f4f8a',.35),(1860,1400,200,'#a01f74',.35)):
    a.poly([(x0-12,64),(x0+12,64),(x1+w/2,1080),(x1-w/2,1080)],c,k)
for y in (40,72): a.rect(0,y,1920,6,INK)
for k in range(0,49): a.line(k*40,43,k*40+20,75,4,INK); a.line(k*40+20,75,k*40+40,43,4,INK)
for x in (300,560,1180,1420,1700,1860): a.poly([(x-22,78),(x+22,76),(x+30,120),(x-30,120)],INK); a.disc(x,121,28,'#f4e7ff',ry=7)
for x in (1560,1745):
    for k in range(4):
        y=330+k*170; a.rect(x,y,176,164,'#120828'); a.rect(x,y,176,6,'#4a2078'); a.rect(x,y,6,164,'#4a2078'); a.disc(x+88,y+92,58,'#2a1152'); a.disc(x+88,y+92,48,'#0b0618'); a.disc(x+88,y+92,20,'#4a2078'); a.shape(f"{x+40},{y+92} {x+58},{y+58} {x+88},{y+44} {x+66},{y+66}",'#7a2090')
# neon: a record drawn in tubes, and an arrow
def tube(p,w,c,core,closed=False,sp=18):
    m=a.ink(p,w,c,w0=1,w1=1,closed=closed); a.glow(m,c,sp*2.2,.9); a.glow(m,c,sp*.6,.6); a.ink(p,w,c,w0=1,w1=1,closed=closed); a.ink(p,w*.36,core,w0=1,w1=1,closed=closed)
def ring(x,y,R,t0,t1): return [(x+np.cos(t)*R,y+np.sin(t)*R) for t in np.linspace(t0,t1,60)]
tube(ring(1000,500,430,-2.35,2.45),15,'#ff2f7e','#ffe3ea'); tube(ring(1000,500,392,-1.15,.15),9,'#ff2f7e','#ffe3ea',sp=10); tube(ring(1000,500,392,.5,1.5),9,'#ff2f7e','#ffe3ea',sp=10)
tube("1500,190! 1660,190! 1660,190",11,'#25d4dc','#eaffff',sp=12); tube("1610,146! 1662,190! 1610,234!",11,'#25d4dc','#eaffff',sp=12)
# the crowd: hands and heads, two rows
def crowd(y,c,n,sc,rim,x0=0,x1=1920,up=.4):
    for i in range(n):
        x=x0+i*(x1-x0)/(n-1)+r.normal(0,10)*sc; h=r.uniform(-24,26); R=34*sc
        a.disc(x,y+h,R*.8,c,ry=R); a.shape(f"{x-R*2},{y+h+R*3.4} {x-R*1.7},{y+h+R*1.7} {x-R*.5},{y+h+R*1.1} {x+R*.5},{y+h+R*1.1} {x+R*1.7},{y+h+R*1.7} {x+R*2},{y+h+R*3.4} {x+R*2},1100 {x-R*2},1100",c)
        if rim: a.ink(f"{x-R*.1},{y+h-R*.98} {x-R*.6},{y+h-R*.72} {x-R*.79},{y+h-R*.1} {x-R*.7},{y+h+R*.5}",5*sc,rim)
        if r.random()<up:
            q=r.choice([-1,1]); X=x+q*R*2.0; Y=y+h-R*r.uniform(2.0,3.2); w=R*.3
            a.poly([(x+q*R*1.5-w*1.4,y+h+R*3),(x+q*R*1.5+w*1.4,y+h+R*3),(X+w*.85,Y+R*.3),(X-w*.85,Y+R*.3)],c)
            a.shape(f"{X-R*.33},{Y+R*.35} {X-R*.42},{Y-R*.25} {X-R*.3},{Y-R*.52} {X+R*.3},{Y-R*.52} {X+R*.42},{Y-R*.25} {X+R*.33},{Y+R*.35}",c)
            if r.random()<.55:                                                       # open hand: four fingers fanned, a thumb
                for f,L in ((-.33,.62),(-.12,.8),(.1,.78),(.31,.58)): a.line(X+f*R,Y-R*.35,X+f*R*1.75,Y-R*(.4+L),R*.2,c); a.disc(X+f*R*1.75,Y-R*(.4+L),R*.1,c)
                a.line(X-q*R*.25,Y+R*.1,X-q*R*.82,Y-R*.34,R*.22,c); a.disc(X-q*R*.82,Y-R*.34,R*.11,c)
            else:                                                                    # a fist
                for f in (-.29,-.1,.1,.29): a.disc(X+f*R,Y-R*.5,R*.13,c)
                a.line(X-R*.3,Y-R*.12,X+R*.2,Y-R*.2,R*.2,c)
crowd(905,'#2a1152',11,.8,'#7a2090',1010,1960); 
# ---- the woman
SKD,SKM,SKL='#3b1244','#8e1f5c','#ff7a6b'
sil="560,700 548,740 556,790 552,850 538,900 510,940 466,975 440,1010 430,1100! 800,1100! 782,1060 764,1030 770,1010 788,990 800,983 840,978 872,974 892,964 899,945 905,930 916,914 923,902 922,888 932,876 939,862 936,846 940,838 952,832 964,820 968,808 962,792 950,764 942,740 938,722 943,706 951,694 950,672 942,640 934,600 900,520 700,500"
m=a.shape(sil,SKD); a.clip=m
a.shape("960,560! 960,1000! 880,1000! 846,968 838,930 858,896 868,850 850,800 836,760 830,720 800,680 770,640 750,590 780,540",SKM)                               # middle plane
a.shape("890,590 960,590! 980,820! 960,850! 944,900! 910,980! 880,966 884,940 900,912 893,896 902,872 916,852 914,836 894,816 890,790 916,760 926,730 918,690 904,650",SKL)  # lamp on the front of the face
a.shape("926,700 944,740 958,784 968,808 954,816 944,790 930,750",HOT)
a.shape("926,600 944,640 952,676 942,680 926,640",HOT)
a.shape("924,950 902,968 872,975 884,952 900,936",HOT)
# back light on the neck and shoulder
a.shape("540,700 556,745 562,790 556,856 542,904 512,946 470,980 440,1020 420,1100! 380,1100! 420,960 520,880",CY)
a.shape("620,1100! 640,1040 690,1006 752,984 800,980 772,1010 766,1030 780,1060 800,1100!",'#1d0a30')      # shadow the jaw throws
a.clip=None
a.ink("899,945 892,963 872,974 838,979 800,984 760,992 712,984 676,958",11,INK,w0=.2,w1=.05,peak=.45)                                                             # jaw
# ear below the cup
a.shape("622,690 612,730 624,770 646,800 672,798 676,770 690,740 694,700",SKM); a.shape("640,700 636,735 650,768 664,760 666,730 678,704",'#1d0a30'); a.ink("616,700 612,734 626,774 648,802 674,798",6,CY,w0=.2)
g=a.mask(np.array(ring(655,826,22,0,6.28))); a.ink(ring(655,828,23,0,6.28),7,'#ffd36b',w0=1,w1=1); a.ink(ring(655,828,23,2.4,4.2),7,'#fff3c4',w0=.3,w1=.3)
# nose, mouth
a.ink("968,808 960,824 944,835 930,836",6,INK,w0=.2,w1=.3); a.shape("914,806 926,800 938,806 930,816 916,816",'#6a1440'); a.ink("896,790 890,808 900,822",5,'#8e1f5c')
a.shape("940,848 938,866 928,876 921,882 900,884 884,888 896,872 914,858 928,850",'#7a0f3c'); a.shape("921,884 926,896 922,908 908,914 894,906 884,890 902,886",'#e01f56'); a.shape("914,892 922,896 918,906 906,904",'#ffb0b0')
a.ink("880,886 896,884 912,884 926,880",5,INK,w0=.6,w1=.2,peak=.2)
a.ink("950,694 943,708 938,722 943,742 952,768 963,794 968,808",4,INK,w0=.2,w1=.4)
# glasses: one big lens, the room in it
a.poly([(700,668),(860,684),(860,704),(700,684)],INK); a.poly([(704,671),(856,686),(856,692),(704,676)],'#ff4f8b')
lens="838,664 880,656 926,662 956,676 958,712 944,752 910,772 872,768 846,740 834,700"
lm=a.shape(lens,INK); inner=a.mask(curve("846,672 882,664 924,670 947,682 949,712 936,746 908,763 876,759 853,734 842,700")); a.put(inner,'#25105a'); a.clip=inner
a.poly([(830,660),(900,640),(860,790),(820,790)],'#ff2f7e'); a.poly([(912,640),(934,640),(890,790),(866,790)],'#ff8fb0'); a.shape("830,740 880,722 960,744 960,800! 830,800!",'#120828'); a.clip=None
a.shape("952,690 966,694 970,722 960,740 950,730",INK); 
# hair: one mass of curls with a cyan back edge and magenta front curls
import json
hair="600,712 560,724 520,716 482,722 440,706 418,684 412,656 392,628 386,590 396,560 388,520 400,480 432,452 442,412 466,392 462,354 492,316 540,306 566,276 616,272 646,258 690,264 716,250 764,244 806,252 828,280 872,282 902,312 938,320 958,356 958,392 984,424 990,452 1014,474 1022,510 1010,542 996,560 990,584 958,592 938,582 900,590 850,588 806,592 772,612 740,640 680,680"
def scallop(p,R,j):
    q=curve(p,True,6); out=[q[0]]
    for z in q:
        if np.linalg.norm(z-out[-1])>R*1.25: out.append(z)
    return out
hm=a.shape(hair,'#170a26')
for z in scallop(hair,24,0): R=r.uniform(19,28); hm=np.maximum(hm,a.disc(z[0],z[1],R,'#170a26'))
a.clip=hm
def curl(x,y,R,c,w,t0,t1): a.ink([(x+np.cos(t)*R*(1-.45*(t-t0)/(t1-t0)),y+np.sin(t)*R*(1-.45*(t-t0)/(t1-t0))) for t in np.linspace(t0,t1,14)],w,c,w0=.15,w1=.1,peak=.4)
P=[]
while len(P)<330:
    x,y=r.uniform(380,1030),r.uniform(240,730)
    if hm[int(y*2),int(x*2)]<128 or any((x-u)**2+(y-v)**2<24**2 for u,v in P): 
        if r.random()<.002: break
        continue
    P.append((x,y))
for x,y in P:
    back=(700-x)/320+(y-450)/900; front=(x-760)/230+(480-abs(y-450))/1400-.12; R=r.uniform(15,23); t=r.uniform(2.2,3.6) if back>front else r.uniform(-1.9,-.6)
    c='#4a1f6e'
    if front>.62: c='#ff4f8b'
    elif front>.28: c='#a3246c'
    elif back>.72: c='#25d4dc'
    elif back>.42: c='#2b6fb0'
    curl(x,y,R,c,r.uniform(6,9.5),t,t+r.uniform(2.6,3.6))
a.clip=None
# headphones
band=[(655+np.cos(t)*255*0.93+20,600+np.sin(t)*330) for t in np.linspace(-1.95,-1.2,20)]
a.ink([(648,520),(636,440),(640,350),(668,262),(700,226)],38,INK,w0=1,w1=.8); a.ink([(642,510),(630,440),(633,350),(660,264),(690,230)],10,CY,w0=.5,w1=.5); a.ink([(660,510),(650,440),(654,350),(680,268)],7,'#4a2078',w0=.5,w1=.5)
a.disc(655,600,112,INK,ry=118); a.disc(645,598,94,'#33155c',ry=102); a.disc(636,596,74,'#170a26',ry=84); a.disc(632,596,60,'#ff2f7e',ry=69); a.disc(632,596,44,'#7a1450',ry=52); a.disc(632,596,16,'#ffc2b0',ry=19)
a.ink(ring(648,600,104,2.0,4.1),11,CY); a.ink(ring(655,600,106,-1.1,.7),9,'#ff4f8b'); a.shape("590,566 604,540 630,530 612,554 600,584",'#ffb0c8')
# her jacket: high collar, satin
jm=a.shape("300,1100! 330,1040 400,992 452,966 500,960 540,975 600,1010 660,1046 700,1100!",'#241046'); a.clip=jm
a.shape("300,1100! 330,1040 400,992 452,966 480,962 420,1010 372,1060 360,1100!",CY); a.shape("560,990 640,1036 690,1100! 640,1100! 600,1050",'#8e1f5c'); a.shape("470,985 500,1030 510,1100! 470,1100! 460,1040",'#3a1a72'); a.clip=None
a.ink("330,1040 400,992 452,966 500,960 540,975 600,1010 660,1046 700,1100",9,INK,w0=.3,w1=.5)
a.ink("548,740 556,790 552,850 538,900 510,940 470,972",7,INK)
crowd(1040,'#0b0618',7,1.35,'#ff2f7e',1080,1930,.55)
a.save(sys.argv[1],grain=3.5)

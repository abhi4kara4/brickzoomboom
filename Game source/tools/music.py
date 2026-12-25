# Original background music, written and synthesised here. Four seamless loops.
import numpy as np, json, base64, subprocess, os, sys
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
SR=44100; rng=np.random.default_rng(3)
f=lambda n:440*2**((n-69)/12)
def env(n,a,d,s=0,r=.02):
    t=np.arange(n)/SR; e=np.minimum(1,t/max(a,1e-4))*(s+(1-s)*np.exp(-np.maximum(0,t-a)/d)); k=int(r*SR); e[-k:]*=np.linspace(1,0,k) if n>k else 1; return e
def pluck(n,dur,bright=.5,damp=.996):           # ukulele-ish plucked string
    N=SR/f(n); L=int(dur*SR); P=int(N); x=np.zeros(L); b=rng.uniform(-1,1,P); b=lfilter([1-bright*.0-.4,.4],[1],b); x[:P]=b-b.mean(); a=np.zeros(P+2); a[0]=1; fr=N-P; a[P]=-damp*(1-fr*.5-.25); a[P+1]=-damp*(fr*.5+.25); y=lfilter([1],a,x); return y*env(L,.001,dur*.9)*.5
def marimba(n,dur=.6): L=int(dur*SR); t=np.arange(L)/SR; q=f(n); return (np.sin(2*np.pi*q*t)*np.exp(-t*7)+.35*np.sin(2*np.pi*q*3.93*t)*np.exp(-t*20)+.12*np.sin(2*np.pi*q*9.2*t)*np.exp(-t*45))*env(L,.002,9)*.55
def bell(n,dur=1.1): L=int(dur*SR); t=np.arange(L)/SR; q=f(n); return (np.sin(2*np.pi*q*t+1.4*np.exp(-t*5)*np.sin(2*np.pi*q*2*t))*np.exp(-t*3.6)+.2*np.sin(2*np.pi*q*4.01*t)*np.exp(-t*9))*env(L,.003,9)*.36
def saw(q,L,det=0): t=np.arange(L)/SR; s=0
def bl(q,L,kind='saw',ph=0):
    t=np.arange(L)/SR; y=np.zeros(L); k=1
    while k*q<min(9000,SR/2.2) and k<40: y+=(np.sin(2*np.pi*q*k*t+ph*k)/k if kind=='saw' or k%2 else 0); k+=1
    return y*.6
LPc={}
def lp(x,c,o=2): 
    s=LPc.setdefault((round(c),o),butter(o,c/(SR/2),output='sos')); return sosfilt(s,x)
def hp(x,c): s=LPc.setdefault(('h',round(c)),butter(2,c/(SR/2),'high',output='sos')); return sosfilt(s,x)
def bass(n,dur,g=1): L=int(dur*SR); q=f(n); return np.tanh((np.sin(2*np.pi*q*np.arange(L)/SR)*1.2+lp(bl(q,L),500)*.5)*1.1)*env(L,.004,.45,.35,.03)*.5*g
def synbass(n,dur): L=int(dur*SR); q=f(n); return lp(bl(q,L)+bl(q*1.005,L,ph=1)*.6,900)*env(L,.003,.16,.25,.02)*.55
def lead(n,dur): L=int(dur*SR); t=np.arange(L)/SR; q=f(n)*2**(.12*np.sin(2*np.pi*5.4*t)*np.minimum(1,t/.25)/12); p=2*np.pi*np.cumsum(q)/SR; return lp(np.sin(p)+.33*np.sin(3*p)+.2*np.sin(5*p),4200)*env(L,.012,.5,.6,.05)*.26
def pad(ns,dur): L=int(dur*SR); y=sum(bl(f(n)*d,L,ph=i) for n in ns for i,d in enumerate((.996,1.004))); return lp(y,1100)*env(L,.18,3,.8,.25)*.05
def arp(n,dur=.2): L=int(dur*SR); return lp(bl(f(n),L,'sq'),3400)*env(L,.002,.07,.0,.02)*.26
def kick(): L=int(.32*SR); t=np.arange(L)/SR; return np.sin(2*np.pi*(48*t+ (150/28)*(1-np.exp(-t*28))))*np.exp(-t*10)*.95
def snare(): L=int(.2*SR); t=np.arange(L)/SR; return hp(rng.normal(0,1,L),1500)*np.exp(-t*24)*.22+np.sin(2*np.pi*190*t)*np.exp(-t*28)*.3
def clap(): L=int(.2*SR); t=np.arange(L)/SR; e=sum(np.where(t>=d,np.exp(-(t-d)*(60 if d<.02 else 20)),0) for d in (0,.011,.022)); return hp(lp(rng.normal(0,1,L),5200),900)*e*.16
def hat(o=False): L=int((.16 if o else .05)*SR); t=np.arange(L)/SR; return hp(rng.normal(0,1,L),7500)*np.exp(-t*(18 if o else 75))*.13
def shaker(): L=int(.07*SR); return hp(rng.normal(0,1,L),5500)*np.hanning(L)*.1
def wood(n=84): L=int(.09*SR); t=np.arange(L)/SR; return np.sin(2*np.pi*f(n)*t)*np.exp(-t*55)*.4
def snapf(): L=int(.09*SR); t=np.arange(L)/SR; return sosfilt(butter(2,[1300/(SR/2),3600/(SR/2)],'band',output='sos'),rng.normal(0,1,L))*np.exp(-t*50)*.5
class Song:
    def __init__(s,bpm,bars): s.b=60/bpm; s.L=int(round(bars*4*s.b*SR)); s.m=np.zeros((2,s.L+SR*3)); s.w=np.zeros((2,s.L+SR*3))
    def put(s,beat,y,g=1,pan=0,rev=.15): i=int(beat*s.b*SR); n=len(y); l,r=np.cos((pan+1)*np.pi/4)*1.2,np.sin((pan+1)*np.pi/4)*1.2; v=y*g; s.m[0,i:i+n]+=v*l; s.m[1,i:i+n]+=v*r; s.w[0,i:i+n]+=v*l*rev; s.w[1,i:i+n]+=v*r*rev
    def done(s,name,lufs=-17):
        ir_t=np.arange(int(1.3*SR))/SR; wet=np.stack([fftconvolve(s.w[c],lp(rng.normal(0,1,len(ir_t)),5200)*np.exp(-ir_t*4.6)*.055)[:s.m.shape[1]] for c in (0,1)]); x=s.m+wet; y=x[:,:s.L].copy(); t=x[:,s.L:]; y[:,:t.shape[1]]+=t          # wrap the tail so the loop is seamless
        y-=y.mean(1,keepdims=True); r=np.sqrt((y**2).mean()); y*=10**(lufs/20)/r; y=np.tanh(y*1.05)/1.05; p=int(.15*SR); q=int(.4*SR); z=np.concatenate([y[:,-p:],y,y[:,:q]],1); os.makedirs('gen/mus',exist_ok=True)
        raw=(np.clip(z,-1,1).T*32767).astype('<i2').tobytes(); mp3=f'gen/mus/{name}.mp3'; subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','80k','-ar','32000',mp3],input=raw,check=True)
        print(name,round(s.L/SR,2),'s peak',round(float(np.abs(y).max()),2),os.path.getsize(mp3)//1024,'KB'); return {'a':base64.b64encode(open(mp3,'rb').read()).decode(),'loop':s.L/SR}
CH={'C':[60,64,67],'G':[59,62,67],'Am':[60,64,69],'F':[60,65,69],'Dm':[62,65,69],'Em':[59,64,67],'D':[62,66,69],'Bb':[58,62,65],'Gm':[58,62,67],'Bm':[59,62,66],'A':[61,64,69]}
RT={'C':36,'G':43,'Am':45,'F':41,'Dm':38,'Em':40,'D':38,'Bb':46,'Gm':43,'Bm':47,'A':45}
out={}
# ---- home: sunny ukulele and marimba
s=Song(104,16); pr=['C','G','Am','F','C','G','F','G','C','Em','F','G','Am','F','G','C']
for b,c in enumerate(pr):
    for bt,v,up in [(0,1,0),(1,.55,0),(1.5,.5,1),(2.5,.5,1),(3,.7,0),(3.5,.45,1)]:
        for i,n in enumerate(sorted(CH[c]+[CH[c][0]+12],reverse=bool(up))): s.put(b*4+bt+i*.018,pluck(n,.9,.5,.992),v*.42,-.25,.12)
    s.put(b*4,bass(RT[c],.9),.8); s.put(b*4+2,bass(RT[c]+(7 if RT[c]<42 else 0),.45),.6); s.put(b*4+3,bass(RT[c],.4),.55)
    for k in range(8): s.put(b*4+k/2,shaker(),1.1 if k%2 else .6,.4,.02)
    s.put(b*4+1,snapf(),.5,.2); s.put(b*4+3,snapf(),.5,.2)
mel=[(0,76,.5),(.5,79,.5),(1,84,1),(2.5,83,.5),(3,81,.5),(3.5,79,.5),(4,74,1),(5.5,79,.5),(6,83,1),(7,81,1),(8,81,.5),(8.5,84,.5),(9,88,1),(10.5,86,.5),(11,84,1),(12,81,.75),(13,84,.5),(13.5,81,.5),(14,79,1.5)]
for t,n,d in mel: s.put(t,marimba(n-12+0),.55,.3,.25); s.put(t+32,marimba(n-12),.55,.3,.25); s.put(t+32,bell(n),.22,-.3,.4)
for t,n in [(16,79),(17,76),(18,79),(19,84),(20,83),(21.5,79),(22,74),(24,77),(25,81),(26,84),(27,81),(28,79),(29.5,83),(30,86),(48,88),(49,84),(50,81),(52,84),(53,81),(54,77),(56,79),(57,83),(58,86),(60,84)]: s.put(t,marimba(n-12,.8),.5,.3,.25)
out['mu_home']=s.done('home',-20)
# ---- race: fast and bright
s=Song(138,16); pr=['G','D','Em','C']*3+['C','D','Em','D']
for b,c in enumerate(pr):
    for k in range(4): s.put(b*4+k,kick(),.8,0,0)
    s.put(b*4+1,clap(),.9,.1,.2); s.put(b*4+3,clap(),.9,.1,.2)
    for k in range(8): s.put(b*4+k/2+.0,hat(k%2==1 and b%4==3 and k==7),.8 if k%2 else .45,.3,.02); s.put(b*4+k/2,synbass(RT[c]-(12 if RT[c]>43 else 0)+(12 if k in(3,6) else 0),.2),.8,0,.02)
    a=CH[c]+[CH[c][0]+12]
    for k in range(16): s.put(b*4+k/4,arp(a[[0,1,2,3,2,1,2,3][k%8]]+12,.16),.42,-.45 if k%2 else .45,.25)
    s.put(b*4,pad(CH[c],4*s.b+.1),1.0,0,.3)
L1=[(0,79,.5),(.5,83,.5),(1,86,.75),(2,83,.5),(2.5,86,.5),(3,88,1),(4,86,1),(5.5,81,.5),(6,78,.5),(6.5,81,.5),(7,81,1),(8,79,.5),(8.5,83,.5),(9,88,.75),(10,86,.5),(10.5,83,.5),(11,86,1),(12,84,.75),(13,83,.5),(13.5,81,.5),(14,79,1.5)]
for t,n,d in L1: s.put(t+16,lead(n-12,d*s.b*.95),.75,.05,.35); s.put(t+32,lead(n-12,d*s.b*.95),.75,.05,.35); s.put(t+32,lead(n,d*s.b*.9),.25,-.2,.35)
for t,n,d in [(48,88,1),(49.5,86,.5),(50,84,1.5),(52,86,1),(53.5,84,.5),(54,81,1.5),(56,83,1),(57.5,86,.5),(58,88,1.5),(60,86,.5),(60.5,86,.5),(61,88,.5),(61.5,90,.5),(62,93,1.2)]: s.put(t,lead(n-12,d*s.b*.95),.75,.05,.35)
out['mu_race']=s.done('race',-20)
# ---- blast: floaty space groove
s=Song(118,16); pr=['Am','Am','F','F','C','C','G','G','Am','Am','F','F','Dm','Dm','Em','G']
for b,c in enumerate(pr):
    s.put(b*4,kick(),.85,0,0); s.put(b*4+1.75,kick(),.5,0,0); s.put(b*4+2.5,kick(),.7,0,0); s.put(b*4+1,snare(),.8,0,.25); s.put(b*4+3,snare(),.8,0,.25)
    for k in range(8): s.put(b*4+k/2,hat(k==5),.7 if k%2 else .4,.35,.03)
    r=RT[c]-(12 if RT[c]>43 else 0)
    for t,o,d in [(0,0,.3),(.75,0,.16),(1.5,12,.16),(2,0,.25),(2.75,7,.16),(3.25,12,.16),(3.5,10 if c!='F' else 12,.16)]: s.put(b*4+t,synbass(r+o,d),.85,0,.03)
    s.put(b*4,pad([n+12 for n in CH[c]],4*s.b+.2),.85,0,.6); a=CH[c]+[CH[c][1]+12]
    for k in range(8): s.put(b*4+k/2+.25,bell(a[(k*3)%4]+12,.7),.2,(-.6,.6)[k%2],.8)
for t,n,d in [(8,81,1.5),(10,84,1),(11,83,1),(12,81,2),(16,79,1.5),(18,84,1),(19,86,1),(20,88,2.5),(24,86,1.5),(26,83,1),(27,79,1),(28,83,2.5),(40,81,1.5),(42,84,1),(43,88,1),(44,86,2),(48,86,1.5),(50,89,1),(51,86,1),(52,84,2),(56,83,1.5),(58,79,1),(60,83,1),(61,86,1),(62,88,1.5)]: s.put(t,lead(n-12,d*s.b*.95),.5,.1,.6)
out['mu_blast']=s.done('blast',-21)
# ---- build: tinkering, plinky and calm
s=Song(108,16); pr=['F','C','Dm','Bb','F','C','Bb','C','Dm','Am','Bb','F','Gm','Dm','Bb','C']
for b,c in enumerate(pr):
    a=CH[c]+[CH[c][0]+12]
    for k in range(8): s.put(b*4+k/2,pluck(a[[0,2,1,3,0,2,3,1][k]],.7,.5,.99),.5 if k%4==0 else .34,-.3,.18)
    s.put(b*4,bass(RT[c]-(12 if RT[c]>45 else 0),.7),.75); s.put(b*4+2.5,bass(RT[c]-(12 if RT[c]>45 else 0),.35),.55)
    s.put(b*4,kick(),.35,0,0); s.put(b*4+2,kick(),.3,0,0); s.put(b*4+1,wood(84),.4,.35,.15); s.put(b*4+3,wood(80),.4,.35,.15); s.put(b*4+3.5,wood(87),.25,.35,.15)
    for k in range(8): s.put(b*4+k/2,shaker(),.8 if k%2 else .45,.45,.02)
for t,n in [(0,81),(.5,84),(1,81),(2,77),(3,79),(4,79),(4.5,76),(5,72),(6,76),(8,77),(8.5,81),(9,86),(10,84),(11,81),(12,82),(13,81),(14,77),(16,84),(17,81),(18,84),(19,89),(20,88),(21,84),(22,79),(24,82),(25,86),(26,82),(27,81),(28,79),(30,76),(32,86),(32.5,84),(33,81),(34,77),(36,84),(37,81),(38,76),(40,82),(41,86),(42,82),(44,81),(45,77),(46,81),(48,82),(49,79),(50,86),(52,86),(53,81),(54,77),(56,82),(57,81),(58,77),(60,79),(61,81),(62,84)]: s.put(t,marimba(n-12 if n>84 else n,.7),.42,.25,.3)
out['mu_build']=s.done('build',-20)
json.dump(out,open('gen/music.json','w')); print(os.path.getsize('gen/music.json')//1024,'KB')

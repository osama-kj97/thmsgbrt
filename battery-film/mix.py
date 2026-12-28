"""Music and effects, placed from timeline.json, ducked under the voice -> out/mix.wav (stereo)."""
import json, subprocess, wave, numpy as np
R=44100; T=json.load(open("timeline.json")); S={s["id"]:s for s in T["shots"]}; A={k:v["start"] for k,v in S.items()}; D={k:v["dur"] for k,v in S.items()}; N=int(T["duration"]*R)
fx=np.zeros((N,2)); mus=np.zeros((N,2)); rng=np.random.default_rng(3)
def add(b,t,x,g=1.,pan=0.):
    i=int(t*R)
    if i<0 or i>=N: return
    x=x[:N-i]; b[i:i+len(x),0]+=x*g*np.sqrt((1-pan)/2)*1.41; b[i:i+len(x),1]+=x*g*np.sqrt((1+pan)/2)*1.41
hz=lambda m:440*2**((m-69)/12); secs=lambda d:np.arange(int(d*R))/R
def tone(f,d,dec=6,h=(1,.3,.1)): t=secs(d); return sum(a*np.sin(2*np.pi*f*(k+1)*t) for k,a in enumerate(h))*np.exp(-dec*t)*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.02)
def pluck(m,d=.3,k=10): return tone(hz(m),d,k)
def marimba(m,d=.7): t=secs(d); f=hz(m); return (np.sin(2*np.pi*f*t)*np.exp(-6*t)+.35*np.sin(2*np.pi*f*3.93*t)*np.exp(-22*t)+.12*np.sin(2*np.pi*f*9.2*t)*np.exp(-45*t))*np.minimum(1,t/.002)
def pad(ms,d): t=secs(d); e=np.minimum(1,t/.5)*np.minimum(1,(d-t)/.6); return sum(np.sin(2*np.pi*hz(m)*t+.8*np.sin(2*np.pi*.7*t+m))+.4*np.sin(2*np.pi*hz(m)*1.004*t) for m in ms)*e/len(ms)
def bass(m,d=.4): t=secs(d); return np.tanh(1.6*np.sin(2*np.pi*hz(m)*t))*np.exp(-5*t)*np.minimum(1,t/.006)
def sweep(a,b,d): t=secs(d); f=a*(b/a)**(t/d); return np.sin(2*np.pi*np.cumsum(f)/R)*np.sin(np.pi*t/d)**.5
noise=lambda d,w: np.convolve(rng.normal(size=int(d*R)),np.ones(w)/w,"same")*w**.5
def shaker(d=.05): n=np.diff(rng.normal(size=int(d*R)+1)); return n*np.exp(-secs(d)*70)*.12
def thud(d=.12): n=noise(d,40); return n*np.exp(-np.arange(len(n))/R*38)*.63
def slap(): n=noise(.09,5); return n*np.exp(-np.arange(len(n))/R*60)*.5+np.pad(tone(210,.06,40),(0,len(n)-int(.06*R)))*.4
def whoosh(d=.28,w=18): n=noise(d,w); return n*np.sin(np.pi*np.arange(len(n))/len(n))**2*.25
def boing(f=300,d=.35): t=secs(d); return np.sin(2*np.pi*np.cumsum(f*(1+.5*np.exp(-t*9)*np.sin(2*np.pi*16*t)))/R)*np.exp(-t*9)
def slam(): return thud(.22)*1.5+tone(70,.22,16)[:int(.22*R)]*.8
def crowd(d,f=520): t=secs(d); return sum(np.sin(2*np.pi*np.cumsum(f*r*(1+.25*np.sin(np.pi*t/d)+.03*np.sin(2*np.pi*(5+r)*t)))/R) for r in (1,1.21,1.47,.83,1.9))*np.sin(np.pi*t/d)*.12
def at(shot,t,x,g,pan=0.): add(fx,A[shot]+t,x,g,pan)

# ---- music: one tune, five moods ----
CH=[[53,60,65,69],[48,60,64,67],[50,57,62,65],[46,58,62,65]]
def groove(a,z,beat,drum=True,g=.1,up=0):
    i=0; t=a
    while t<z-.05:
        c=CH[(i//8)%4]; add(mus,t,marimba(c[[0,2,3,1,2,3,1,2][i%8]]+(12 if i%8 else 0)+up),g*(1.15 if i%4==0 else .85),(-.35,.3,.1,-.15)[i%4])
        if i%4==0: add(mus,t,bass(c[0]-12+(12 if c[0]<48 else 0)+up),g*.9)
        if drum and i%2: add(mus,t,shaker(),.5,.3)
        if drum and i%8==4: add(mus,t,thud(),g*1.3)
        t+=beat; i+=1
groove(0,A["nine"]+.42,.31)
k=0; t=A["night"]
while t<A["ate"]+.5: add(mus,t,pluck([45,48,51,48,45,48,52,51][k%8],.18,22),.17); k+=1; t+=.36          # tiptoe
groove(A["door"],A["zero"],.31); groove(A["tiptoe"],A["bench"]-.1,.36,False,.07)
for q,m in enumerate([53,57,60,65,69,72]): add(mus,A["bench"]+.1+q*.55,tone(hz(m),1.8,2),.09)
add(mus,A["clasp"],pad([53,60,65,69],D["clasp"]+D["up"]+.4),.075); add(mus,A["down"],pad([50,57,62,65],D["down"]+.4),.075)
groove(A["rule"],A["school"],.31,False,.08); groove(A["school"],A["stop"]+.62,.25,True,.1,2)                                          # greed: faster, a step higher
for q,m in enumerate([65,64,60,57,58,53]): add(mus,A["waves"]+q*.72,tone(hz(m),2.2,1.6),.11)                                         # the same tune, slow and alone
add(mus,A["one"],pad([50,57,60,65],D["one"]+D["guilt"]+.3),.06); add(mus,A["refuse"],pad([46,58,62,65],D["refuse"]+D["pull"]),.06)
add(mus,A["squeeze"]+.35,pad([53,60,65,69],D["squeeze"]+D["refill"]),.09)
for q,m in enumerate([65,69,72,77,81,84]): add(mus,A["squeeze"]+.42+q*.16,marimba(m,1),.08)
groove(A["giveback"],A["empty"]+.2,.25,True,.09)
for q,m in enumerate([69,65,62,60,57,58,60]): add(mus,A["dusk"]+.1+q*.6,tone(hz(m),2,1.7),.08)
# silence at zero; then the hands bring the music back, one voice at a time
add(mus,A["hand1"],pad([53,60],D["hand1"]+.8),.07); add(mus,A["hand2"],pad([50,57,65],D["hand2"]+.8),.075); add(mus,A["chain"],pad([46,58,62,65],D["chain"]+.8),.085); add(mus,A["pulse"],pad([48,60,64,67,72],D["pulse"]+.4),.1)
for q in range(int(D["pulse"]/.125)): add(mus,A["pulse"]+q*.125,marimba([60,64,67,72,76][q%5]+(12 if q>8 else 0),.5),.03+.05*q/16)
groove(A["even"]+.22,A["newcharger"]-.15,.25,True,.11); add(mus,A["even"]+.22,pad([53,60,65,69,72],D["even"]-.2),.08)
for q,m in enumerate([77,72,69,72,65]): add(mus,A["newcharger"]+q*.45,tone(hz(m),1.6,3),.07)                                         # lullaby
for q,m in enumerate([45,48,51,50]): add(mus,A["eyes"]+.3+q*.36,pluck(m,.18,22),.17)

# ---- effects ----
at("sleep",.25,sweep(130,95,.5)*.5,.25); at("sleep",D["sleep"]-.22,sweep(500,1500,.07),.35)
for a,z in ((.03,.36),(.48,.84)): t=secs(z-a); at("phone",a,np.sign(np.sin(2*np.pi*150*t))*(np.sin(2*np.pi*19*t)>-.2)*.12,.5,-.3)
at("stretch",.24,sweep(260,520,.6),.1); at("stretch",.88,whoosh(.22),.2); h=min(.8,D["hundred"]*.55)
for k in range(9): at("hundred",.1+k*(h-.1)/9,pluck(60+k*2,.12,24),.12)
for q in (84,88,91): at("hundred",h,pluck(q,.7,6),.09)
h=min(.42,D["nine"]*.32); at("nine",h,slam(),.32); at("nine",h,whoosh(.2),.3)
for k in range(3): at("nine",h+.3+k*.17,tone(330-k*40,.2,14),.2)
h=D["night"]-.78; [at("night",.1+k*.22,thud(.08),.12,.6-k*.15) for k in range(5)]; at("night",h-.36,whoosh(.16),.25); at("night",h,sweep(300,1400,.09),.4); at("night",h+.02,whoosh(.3),.4)
at("ate",0,sweep(300,1500,.62)*(.6+.4*np.sin(2*np.pi*13*secs(.62))),.22); at("ate",.7,sweep(320,90,.2),.5); at("ate",.98,boing(170,.3),.18)
at("door",.04,whoosh(.2),.4); at("door",.14,slam(),.25)
for k in range(5): at("door",.12+k*.19,thud(),.22)
for k in range(6): at("steps",.075+k*.25,thud(),.28)
at("steps",.82,sweep(620,240,.28),.18); at("wave",.24,whoosh(.22),.3); at("four",.08,slam(),.2); at("four",.35,sweep(520,180,.4),.22)
at("zero",0,sweep(700,60,.5),.2); at("zero",.02,noise(.14,4)*np.sin(np.linspace(0,60,int(.14*R)))*.2,.4)
for k in range(2): at("zero",.75+k*.22,tone(420,.16,10)*(1+.4*np.sin(2*np.pi*28*secs(.16))),.12,.2)
for k in range(5): at("tiptoe",.24+k*.3,pluck(64+(k%2)*3,.09,40),.1)
at("tiptoe",.98,sweep(260,120,.14),.3); at("bench",.55,whoosh(.3,30),.2); at("clasp",.1,thud(),.35)
for q in (77,81,84): at("clasp",.52,pluck(q,.6,6),.08)
for k in range(10): at("up",.05+.072*D["up"]*k,pluck(60+[0,2,4,5,7,9,11,12,14,16][k],.3,10),.1)
for k in range(8): at("down",.1+k*.1,pluck(70-k*2,.25,12),.08)
at("rule",.1,whoosh(.3),.25,-.4); at("rule",.2,whoosh(.3),.25,.4); at("rule",1.45,thud(),.45)
for k in range(7): at("rule",1.65+k*.12,pluck(65+k*2,.25,12),.08)
at("whatif",.3,thud(),.4)
for k in range(4): at("whatif",.5+k*.12,pluck(67+k*3,.25,12),.08)
for k in range(int(D["lasts"]/.153)): at("lasts",.08+k*.153,thud(),.2)
for k in range(5): at("school",.05+k*.24,thud(),.2)
at("loose",.34,boing(260,.5),.18); st=(D["fives"]-.35)/12
for k in range(12): at("fives",.12+st*(k+.85),slap(),.42,-.3+k*.05); at("fives",.12+st*(k+.85)+.02,pluck(60+k*2,.18,16),.09)
for k in range(5): at("yawns",.15+k*.3,sweep(330-k*20,170,.5),.05,-.3+k*.15)
at("full",.34,slam(),.2); at("full",.34,crowd(.6,620),.25)
for q in (77,81,84,89): at("full",.36,pluck(q,.8,5),.08)
for k in range(9): at("rundown",.14*k+.1,thud(),.2)
at("rundown",.62,sweep(620,240,.28),.14); at("stop",.55,noise(.3,7)*np.linspace(1,0,int(.3*R))**2*.25,.5); at("stop",1.1,tone(196,.8,4),.12); sg=D["waves"]/3
for i in range(3): at("waves",i*sg+.42,whoosh(.22),.2); at("waves",i*sg+.92,sweep(560-i*80,210-i*30,.3),.16)
for k in range(2): at("one",.2+k*.7,tone(150,.4,8),.22)
at("refuse",.05,whoosh(.2,30),.2)
for k in range(2): at("pull",.25+k*.7,whoosh(.25,30),.22)
at("squeeze",.42,slam(),.22); st=(D["giveback"]+.55)/12
for k in range(12): at("giveback",.1+st*(k+.85),slap(),.34,.3-k*.05); at("giveback",.1+st*(k+.85)+.02,pluck(84-k*2,.25,12),.08)
at("empty",.45,sweep(300,150,.4),.08); at("look3",.35,tone(150,.3,9),.16); at("waveback",.1,whoosh(.3),.3); at("waveback",.72,sweep(520,38,.9),.32)
at("hand1",.6,thud(),.3); at("hand2",.5,thud(),.3)
for k in range(12): at("chain",.12+k*.08,thud(.08),.18,-.5+k*.09)
at("pulse",.1,slam(),.2); at("pulse",.55,noise(.6,5)*(np.sin(2*np.pi*11*secs(.6))>.2)*np.linspace(1,0,int(.6*R))*.25,.4,-.2)
at("even",.22,sweep(200,900,.18),.3)
for q in (77,81,84,89): at("even",.3,pluck(q,.9,5),.08)
at("even",1.5,crowd(1.4),.3); at("even",1.55,crowd(1.2,700),.2,.4)
at("eyes",.35,boing(150,.3),.12); at("eyes",1.0,pluck(88,.4,8),.06); at("eyes",D["eyes"]-.35,slam(),.16)

raw=subprocess.check_output(["ffmpeg","-v","error","-i","out/voice.wav","-ac","1","-ar",str(R),"-f","f32le","-"]); v=np.frombuffer(raw,np.float32)[:N]; vo=np.zeros(N); vo[:len(v)]=v
vo*=.2/np.sqrt((vo[np.abs(vo)>.02]**2).mean())
def room(b,g):  # a small room: early, decaying, different left and right
    n=int(.7*R); out=b.copy(); L=1<<int(np.ceil(np.log2(N+n)))
    for c in (0,1): ir=rng.normal(size=n)*np.exp(-np.arange(n)/R*9); ir[:200]=0; ir/=np.sqrt((ir**2).sum()); out[:,c]+=g*np.fft.irfft(np.fft.rfft(b[:,1-c],L)*np.fft.rfft(ir,L),L)[:N]
    return out
W=int(.1*R); box=np.ones(W)/W
rms=lambda x:np.sqrt(np.maximum(np.fft.irfft(np.fft.rfft(x*x,1<<22)*np.fft.rfft(box,1<<22),1<<22)[W//2:W//2+N],0))+1e-6
env=np.clip(rms(vo)/.05,0,1); bed=(room(mus,.35)*1.25*(1-.5*env)[:,None]+np.tanh(room(fx,.16)*1.4)/1.4*(1-.25*env)[:,None])
m=np.tanh((vo[:,None]+bed)*1.5)/np.tanh(1.5)*.89; f=int(.12*R); m[-f:]*=np.linspace(1,0,f)[:,None]
with wave.open("out/mix.wav","wb") as o: o.setnchannels(2); o.setsampwidth(2); o.setframerate(R); o.writeframes((m*32767).astype(np.int16).tobytes())
a,b=rms(vo),rms(bed.mean(1)); d=20*np.log10(a/b); on=a>.05
print("voice over bed, dB: median %.1f, weakest tenth %.1f, clipped %d"%(*np.percentile(d[on],[50,10]),(np.abs(m)>.99).sum())); print("under 3 dB in:",sorted({next(s["id"] for s in reversed(T["shots"]) if t>=s["start"]) for t in np.where(on&(d<3))[0][::400]/R}))

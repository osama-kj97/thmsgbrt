"""Synthesise the music bed and effects, duck them under the voice, write out/mix.wav."""
import json, subprocess, wave, numpy as np
R=44100; T=json.load(open("timeline.json")); S={s["id"]:s for s in T["shots"]}; N=int(T["duration"]*R)
fx=np.zeros(N); mus=np.zeros(N); vo=np.zeros(N); rng=np.random.default_rng(3)
def add(b,t,x,g=1.):
    i=int(t*R); x=x[:max(0,N-i)]; b[i:i+len(x)]+=x*g
def tone(f,d,dec=6,h=(1,.3,.1)):
    t=np.arange(int(d*R))/R; return sum(a*np.sin(2*np.pi*f*(k+1)*t) for k,a in enumerate(h))*np.exp(-dec*t)*np.minimum(1,t/.004)
def sweep(a,b,d):
    t=np.arange(int(d*R))/R; f=a*(b/a)**(t/d); return np.sin(2*np.pi*np.cumsum(f)/R)*np.sin(np.pi*t/d)**.5
def thud(d=.12): 
    n=rng.normal(size=int(d*R)); n=np.convolve(n,np.ones(40)/40,"same"); return n*np.exp(-np.arange(len(n))/R*38)*4
hz=lambda m:440*2**((m-69)/12)
C=json.load(open("cuts.json")); A=dict(C["cuts"])          # every effect is placed from the same cut list as the picture
at=lambda shot,t,x,g: add(fx,A[shot]+t,x,g)
noise=lambda d,w: np.convolve(rng.normal(size=int(d*R)),np.ones(w)/w,"same")*w**.5
def whoosh(d=.28,w=18): n=noise(d,w); return n*np.sin(np.pi*np.arange(len(n))/len(n))**2*.25
def boing(f=300,d=.35): t=np.arange(int(d*R))/R; return np.sin(2*np.pi*np.cumsum(f*(1+.5*np.exp(-t*9)*np.sin(2*np.pi*16*t)))/R)*np.exp(-t*9)
def slam(): return np.concatenate([thud(.22)*1.6])+tone(70,.22,16)[:int(.22*R)]*.8
def pluck(m,d=.3,k=10): return tone(hz(m),d,k)
# plucked bed: F, C, Dm, Bb. Drops out on the 9% hit, sneaks at midnight, thins out when Grandpa's number falls
ch=[[53,60,65,69],[52,60,64,67],[50,57,62,65],[46,58,62,65]]; beat=.36
for i in range(int(A["down"]/beat)):
    t=i*beat; c=ch[(i//8)%4]
    if A["nine"]+.55<t<A["night"]: continue
    if A["night"]<=t<A["thief"]: add(mus,t,pluck([45,48,51,48][i%4],.18,22),.16); continue
    add(mus,t,tone(hz(c[[0,2,3,1,2,3,1,2][i%8]]+(12 if i%8 else 0)),.9,5),.10)
for k,q in enumerate([65,64,60,57,58,65]): add(mus,A["down"]+.25+k*.6,tone(hz(q),2,1.8),.13)
at("sleep",.25,sweep(130,95,.5)*.5,.25); at("sleep",1.28,sweep(500,1500,.07),.35)
for a,z in ((.05,.4),(.55,.9)):
    t=np.arange(int((z-a)*R))/R; at("phone",a,np.sign(np.sin(2*np.pi*150*t))*(np.sin(2*np.pi*19*t)>-.2)*.12,.5)
at("phone",.62,boing(420,.25),.2)
at("stretch",.28,sweep(260,520,.7),.13); at("stretch",1.04,whoosh(.22),.2)
for k in range(9): at("hundred",.1+k*.068,pluck(60+k*2,.12,24),.13)
for q in (84,88,91): at("hundred",.74,pluck(q,.7,6),.1)
at("nine",.56,whoosh(.2),.4); at("nine",.6,slam(),.3)
for k in range(3): at("nine",.95+k*.17,tone(330-k*40,.2,14),.2)
at("night",.14,boing(200,.25),.14); at("night",.66,whoosh(.16),.25); at("night",1.0,sweep(300,1400,.09),.4); at("night",1.02,whoosh(.3),.45)
t=np.arange(int(1.6*R))/R; at("thief",.05,noise(1.6,120)*(.5+.5*np.sin(2*np.pi*24*t))*np.sin(np.pi*t/1.6)*.12,.6)
at("thief",.72,pluck(88,.4,8),.12); at("thief",.8,pluck(93,.4,8),.1)
at("door",.06,whoosh(.2),.5); at("door",.2,slam(),.25)
for k in range(5): at("door",.3+k*.2,thud(),.28)
for k in range(6): at("steps",.075+k*.25,thud()+pluck(57-min(k,3)*2,.12,26)[:int(.12*R)]*.6,.24)
at("steps",.82,sweep(620,240,.28),.17)
for k in range(4): at("wave",.25+k*.25,thud(),.3)
at("wave",.34,whoosh(.22),.35)
at("four",.12,slam(),.15); at("four",.42,sweep(520,180,.4),.24); at("four",.36,whoosh(.25),.3)
at("bench",.6,whoosh(.3,30),.2); at("clasp",.12,thud(),.4)
for q in (77,81,84): at("clasp",.13,pluck(q,.6,6),.08)
for k in range(9): at("up",.1+.105*k,pluck(65+[0,2,4,7,9,12,14,16,19][k],.35,9),.12)
for q in (77,81,84): at("up",.8,pluck(q,.7,6),.09)
for k in range(8): at("down",.32+k*.1,pluck(70-k*2,.25,12),.08)
at("down",1.12,tone(150,.4,8),.3)
at("notice",.2,pluck(60,.6,6),.08); at("smile",.42,pluck(84,.5,7),.09)
for s in T["shots"]:
    raw=subprocess.check_output(["ffmpeg","-v","error","-i",f"audio/{s['id']}.mp3","-ac","1","-ar",str(R),"-f","s16le","-"])
    add(vo,s["start"]+.08,np.frombuffer(raw,np.int16)/32768)
env=np.convolve(np.abs(vo),np.ones(8000)/8000,"same"); duck=1-.5*np.clip(env/.05,0,1)
voice=vo*1.15; bed=(mus+np.tanh(fx*1.4)/1.4*.9)*duck              # soft ceiling, so one slam cannot pull the whole mix down
m=np.tanh((voice+bed)*2.2)/np.tanh(2.2)*.89; m[-int(.3*R):]*=np.linspace(1,0,int(.3*R))
W=int(.1*R); f=lambda x:np.sqrt(np.convolve(x*x,np.ones(W)/W,"same"))+1e-6; on=f(voice)>.03
print("voice over bed, dB: median %.1f, weakest tenth %.1f; clipped samples %d"%(*np.percentile(20*np.log10(f(voice)/f(bed))[on],[50,10]),(np.abs(m)>.99).sum()))
with wave.open("out/mix.wav","wb") as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes((m*32767).astype(np.int16).tobytes())
r=20*np.log10(f(voice)/f(bed)); w=np.where((f(voice)>.06)&(r<3))[0]/R
print("strong voice under 3 dB clear at:",sorted({round(float(x),1) for x in w}))

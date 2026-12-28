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
# plucked bed: F, C, Dm, Bb; thins to single notes when Grandpa's number falls
ch=[[53,60,65,69],[52,60,64,67],[50,57,62,65],[46,58,62,65]]; beat=.36
for i in range(int(S["grandpa"]["start"]/beat)):
    c=ch[(i//8)%4]; add(mus,i*beat,tone(hz(c[[0,2,3,1,2,3,1,2][i%8]]+(12 if i%8 else 0)),.9,5),.10)
for k,m in enumerate([65,64,60,57]): add(mus,S["grandpa"]["start"]+.25+k*.62,tone(hz(m),2,1.8),.13)
b=S["bed"]; add(fx,b["dur"]*.6,sweep(280,900,.25),.16)
g=S["badge"]; h=g["start"]+3.0
for k in range(3): add(fx,h+k*.17,tone(330-k*40,.2,14),.24)
c=S["cat"]
t=np.arange(int(2.9*R))/R; add(fx,c["start"]+.2,np.convolve(rng.normal(size=len(t)),np.ones(120)/120,"same")*(.5+.5*np.sin(2*np.pi*24*t))*np.sin(np.pi*t/2.9),.7)
add(fx,c["start"]+.05,tone(880,.5,7),.12); add(fx,c["start"]+.17,tone(1320,.6,6),.12)
w=S["walk"]; CUT=3.04  # same step and cut times as film.js
for a,z in ((0,CUT),(CUT,w["dur"])):
    x=a+.37
    while x<z-.05: add(fx,w["start"]+x,thud(),.4); x+=.37
for k in (1.95,CUT+.95): add(fx,w["start"]+k,sweep(620,240,.28),.28)
n=S["bench"]
for k in range(9): add(fx,n["start"]+n["dur"]*(.5+.38*k/9),tone(hz(65+[0,2,4,7,9,12,14,16,19][k]),.35,9),.11)
p=S["grandpa"]
for k in range(8): add(fx,p["start"]+.15+k*.15,tone(hz(70-k*2),.25,12),.13)
for s in T["shots"]:
    raw=subprocess.check_output(["ffmpeg","-v","error","-i",f"audio/{s['id']}.mp3","-ac","1","-ar",str(R),"-f","s16le","-"])
    add(vo,s["start"]+.08,np.frombuffer(raw,np.int16)/32768)
env=np.convolve(np.abs(vo),np.ones(8000)/8000,"same"); duck=1-.5*np.clip(env/.05,0,1)
m=vo*1.15+(mus+fx*.9)*duck; m[-int(.3*R):]*=np.linspace(1,0,int(.3*R)); m*=.89/np.abs(m).max()
with wave.open("out/mix.wav","wb") as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes((m*32767).astype(np.int16).tobytes())

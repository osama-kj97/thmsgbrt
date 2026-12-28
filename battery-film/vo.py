"""Voice each line with Edge TTS, then write timeline.json (shot times come from the voice)."""
import asyncio, json, os, subprocess, certifi
if os.environ.get("SSL_CERT_FILE"): certifi.where = lambda: os.environ["SSL_CERT_FILE"]  # behind a proxy
import edge_tts
V="en-US-AndrewNeural"
L=[("bed","What if you ran on a battery, just like your phone?",.35),
("badge","You slept eight hours. You should be at a hundred percent. You're at nine.",.35),
("cat","Because at midnight, your cat found the charger.",.7),
("walk","Now everything costs you. Stairs, two percent. Waving at the neighbor, four.",.4),
("bench","Then Grandpa takes your hand. And your number goes up.",.5),
("grandpa","His goes down.",1.9)]
async def go():
    for k, t, _ in L:  # one at a time: the free service drops parallel requests
        for n in range(4):
            try: await edge_tts.Communicate(t, V, rate="+8%").save(f"audio/{k}.mp3"); break
            except Exception:
                if n == 3: raise
                await asyncio.sleep(2 + n * 2)
asyncio.run(go())
t=0;out=[]
for k,txt,pad in L:
    d=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f"audio/{k}.mp3"]))
    out.append(dict(id=k,start=round(t,3),dur=round((d+pad)*25)/25,voice=d,text=txt)); t+=out[-1]["dur"]
json.dump(dict(fps=25,duration=round(t,2),shots=out),open("timeline.json","w"),indent=1); print(json.dumps(out)); print(t)

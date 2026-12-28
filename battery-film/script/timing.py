"""Voice -> timeline.json: when each line, word and shot starts. Swap the narrator and every cut moves with it.
    python script/timing.py              English placeholder voice (edge-tts, needs internet the first time)"""
import asyncio, json, os, pathlib, subprocess, hashlib
import numpy as np
here = pathlib.Path(__file__).parent; root = here.parent; R = 24000
ns = {"__file__": str(here / "script.py")}; exec((here / "script.py").read_text().replace("\nmain()\n", "\n"), ns)
LINES = [l for _, ls in ns["S"] for l in ls]; VOICE, RATE = ns["VOICE"], ns["RATE"]
# the shots of each line: (id, the word it cuts on, seconds after that word)
SHOTS = [[("sleep", 0), ("phone", 7)], [("stretch", 0), ("hundred", 4)], [("nine", 0)], [("night", 0), ("ate", 8)],
 [("door", 0), ("steps", 4), ("wave", 7), ("four", 11)], [("zero", 0), ("tiptoe", 5)],
 [("bench", 0), ("clasp", 5), ("up", 7)], [("down", 0)], [("rule", 0)], [("whatif", 0)],
 [("school", 0), ("loose", 3)], [("fives", 0), ("yawns", 6)], [("full", 0), ("rundown", 3)], [("lasts", 0)],
 [("stop", 0)], [("waves", 0)], [("one", 0)], [("guilt", 0)], [("refuse", 0)], [("pull", 0), ("squeeze", 8), ("refill", 12, .55)], [("giveback", 0), ("empty", 9, .12)],
 [("dusk", 0), ("look3", 7)], [("waveback", 0)], [("hand1", 0), ("hand2", 4), ("chain", 9)], [("pulse", 0)], [("even", 0)], [("newcharger", 0)], [("eyes", 0)]]
def pcm(f): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-ac", "1", "-ar", str(R), "-f", "s16le", "-"], capture_output=True, check=True).stdout, np.int16) / 32768
async def fetch():
    import certifi
    if os.environ.get("SSL_CERT_FILE"): certifi.where = lambda: os.environ["SSL_CERT_FILE"]
    import edge_tts
    d = here / "voice"; d.mkdir(exist_ok=True); gate = asyncio.Semaphore(4)
    async def one(en):
        f = d / (hashlib.md5((VOICE + RATE + en).encode()).hexdigest()[:10] + ".mp3"); j = f.with_suffix(".json")
        async with gate:
            for k in range(8):
                if f.exists() and j.exists(): return f, j
                async def get():
                    a, w = b"", []
                    async for m in edge_tts.Communicate(en, VOICE, rate=RATE, boundary="WordBoundary").stream():
                        if m["type"] == "audio": a += m["data"]
                        elif m["type"] == "WordBoundary": w.append([m["offset"] / 1e7, (m["offset"] + m["duration"]) / 1e7])
                    return a, w
                try: a, w = await asyncio.wait_for(get(), 30); assert a and w; f.write_bytes(a); j.write_text(json.dumps(w))
                except Exception: await asyncio.sleep(.4)
            raise SystemExit("no voice for: " + en)
    return await asyncio.gather(*(one(l[0]) for l in LINES))
def main():
    files = asyncio.run(fetch()); t = .12; lines, shots, track = [], [], [np.zeros(int(t * R))]
    for (en, _, gap, _), cuts, (f, j) in zip(LINES, SHOTS, files):
        x = pcm(f); loud = np.where(np.abs(x) > .01)[0]; a, b = max(0, loud[0] - 240), min(len(x), loud[-1] + 700); x = x[a:b]; lead = a / R; d = len(x) / R
        words = en.split(); w = json.loads(j.read_text())
        if len(w) != len(words): # spread by length if the voice counted words differently
            n = np.cumsum([0] + [len(q) + 1 for q in words]) / sum(len(q) + 1 for q in words); w = [[lead + n[i] * d, lead + n[i + 1] * d] for i in range(len(words))]
        w = [[q, round(t + s - lead, 3), round(t + e - lead, 3)] for q, (s, e) in zip(words, w)]
        for c in cuts: shots.append([c[0], 0 if not shots else round(round(((t - .06) if c[1] == 0 else w[c[1]][1] - .06 + (c[2] if len(c) > 2 else 0)) * 25) / 25, 2)])
        lines.append({"start": round(t, 3), "end": round(t + d, 3), "words": w}); track += [x, np.zeros(int(gap * R))]; t += d + gap
    end = round(round(t * 25) / 25, 2); S = [{"id": s, "start": a, "dur": round((shots[i + 1][1] if i + 1 < len(shots) else end) - a, 2)} for i, (s, a) in enumerate(shots)]
    (root / "timeline.json").write_text(json.dumps({"fps": 25, "duration": end, "lines": lines, "shots": S}, indent=1, ensure_ascii=False))
    (root / "out").mkdir(exist_ok=True); v = np.concatenate(track); subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(R), "-ac", "1", "-i", "-", str(root / "out/voice.wav")], input=v.astype("<f4").tobytes(), check=True)
    print(end, "s,", len(S), "shots:", " ".join(f"{s['id']}={s['start']}+{s['dur']}" for s in S))
main()

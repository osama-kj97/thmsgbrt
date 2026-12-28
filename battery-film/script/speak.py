"""Arabic narration on this computer: free, offline, no account. Uses Supertonic 3 (139 MB, fetched once).

    pip install sherpa-onnx numpy            (ffmpeg must be installed too)
    python script/speak.py                   narration.txt -> out/voice-ar.mp3
    python script/speak.py --voice 3         another voice, 0 to 9
    python script/speak.py --audition        the opening in every voice, each announced by its number
    python script/speak.py --say "مرحبا"     any sentence
"""
import argparse, pathlib, subprocess, sys, tarfile, time, urllib.request
import numpy as np, sherpa_onnx as so
here = pathlib.Path(__file__).parent; root = here.parent; NAME = "sherpa-onnx-supertonic-3-tts-int8-2026-05-11"
URL = f"https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/{NAME}.tar.bz2"
def model():
    d = root / "models" / NAME
    if not (d / "voice.bin").exists():
        d.parent.mkdir(exist_ok=True); f = d.parent / "part.tar.bz2"; print("fetching the voice model once (about 100 MB)...", flush=True)
        subprocess.run(["curl", "-fL", "--progress-bar", "-o", str(f), URL], check=True)
        with tarfile.open(f) as t: t.extractall(d.parent, filter="data")
        f.unlink()
    p = lambda n: str(d / n); c = so.OfflineTtsConfig(); c.model.num_threads = 4
    c.model.supertonic = so.OfflineTtsSupertonicModelConfig(duration_predictor=p("duration_predictor.int8.onnx"), text_encoder=p("text_encoder.int8.onnx"), vector_estimator=p("vector_estimator.int8.onnx"), vocoder=p("vocoder.int8.onnx"), tts_json=p("tts.json"), unicode_indexer=p("unicode_indexer.bin"), voice_style=p("voice.bin"))
    return so.OfflineTts(c)
def say(tts, text, voice, speed, steps=16):
    g = so.GenerationConfig(); g.sid = voice; g.speed = speed; g.num_steps = steps; g.extra = {"lang": "ar"}
    a = tts.generate(text, g); x = np.array(a.samples, np.float32); loud = np.where(np.abs(x) > .012)[0]
    m = int(.03 * a.sample_rate); return x[max(0, loud[0] - m):loud[-1] + 2 * m], a.sample_rate   # drop the silence around it
def write(x, sr, out):
    out.parent.mkdir(exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "44100", "-b:a", "160k", str(out)], input=x.astype("<f4").tobytes(), check=True)
def main():
    p = argparse.ArgumentParser(); p.add_argument("--voice", type=int, default=5); p.add_argument("--speed", type=float, default=1.08); p.add_argument("--audition", action="store_true"); p.add_argument("--say"); p.add_argument("--out"); o = p.parse_args()
    ns = {"__file__": str(here / "script.py")}; exec((here / "script.py").read_text().replace("\nmain()\n", "\n"), ns)
    gaps = [l[2] for _, ls in ns["S"] for l in ls]; lines = (here / "ar/narration.txt").read_text().strip().split("\n"); assert len(lines) == len(gaps), "narration.txt needs one line for each line of the script"
    began = time.time(); tts = model(); names = ["صفر", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"]
    if o.say: jobs = [(o.say, 0, o.voice)]
    elif o.audition: jobs = [j for v in range(tts.num_speakers) for j in [(f"الصوت رقم {names[v]}.", .5, v)] + [(l, g, v) for l, g in list(zip(lines, gaps))[:4]] + [("ومن يضغط، يُعطي.", 1.2, v)]]
    else: jobs = [(l, g, o.voice) for l, g in zip(lines, gaps)]
    x = []
    for text, gap, v in jobs: a, sr = say(tts, text, v, o.speed); x += [a, np.zeros(int(gap * sr), np.float32)]
    x = np.concatenate(x); out = pathlib.Path(o.out) if o.out else root / "out" / ("audition-ar.mp3" if o.audition else "voice-ar.mp3"); write(x, sr, out); print(f"{out}  {len(x)/sr:.1f} s of speech, made in {time.time()-began:.0f} s")
main()

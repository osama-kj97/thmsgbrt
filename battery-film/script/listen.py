"""Join the voiced lines with their pauses into out/script-voice.mp3."""
import sys, pathlib, subprocess, hashlib, re
src = (pathlib.Path(__file__).parent / "script.py").read_text().replace("\nmain()\n", "\n"); ns = {"__file__": str(pathlib.Path(__file__).parent / "script.py")}; exec(src, ns)
raw, used = b"", set()
cut = "silenceremove=start_periods=1:start_threshold=-45dB"
for _, ls in ns["S"]:
    for en, _, gap, _ in ls:
        f = pathlib.Path(__file__).parent / "voice" / (hashlib.md5((ns["VOICE"] + ns["RATE"] + en).encode()).hexdigest()[:10] + ".mp3"); used.add(f.name)
        raw += subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-af", f"areverse,{cut},areverse,{cut}", "-ac", "1", "-ar", "24000", "-f", "s16le", "-"], capture_output=True, check=True).stdout + b"\0\0" * int(gap * 24000)
for f in (pathlib.Path(__file__).parent / "voice").glob("*.mp3"):
    if f.name not in used: f.unlink()   # voices of lines that were rewritten
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", "-", "-af", "loudnorm=I=-16:TP=-1.5", "-b:a", "128k", "out/script-voice.mp3"], input=raw, check=True); print(round(len(raw) / 48000, 1), "s")

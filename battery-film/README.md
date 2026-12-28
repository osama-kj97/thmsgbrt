# Battery film (pilot)

23 s test of an original story: "What if you ran on a battery, just like your phone?"
Everything on screen is code (three.js). The picture is timed from the narration.

    bash make.sh --test        # 2-second speed test (installs what is missing)
    bash make.sh               # everything: sound, frames, out/film.mp4

Or step by step:

    npm i                      # three; Playwright with Chromium must also be installed
    python vo.py               # narration -> audio/, timeline.json (pip install edge-tts)
    python mix.py              # music + effects -> out/mix.wav (needs numpy, ffmpeg)
    node render.mjs --still 5  # check one moment
    node render.mjs --draft    # small, quick version for checking movement -> out/draft
    node render.mjs            # all frames -> out/frames
    ffmpeg -framerate 25 -i out/frames/%05d.jpg -i out/mix.wav -c:v libx264 -crf 17 -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.5 out/battery-pilot.mp4

- `CHECKLIST.md`: mistakes already made, checked on every shot
- `src/kit.js`: characters, faces, battery badge, props
- `src/film.js`: the two sets and the seventeen shots
- `cuts.json`: cut times, shared by picture and sound
- `MOTION.md`: what we learned from the reference, frame by frame
- `script/SCRIPT.md`: the full short, shot by shot. `script/speak.py`: Arabic narration, offline and free

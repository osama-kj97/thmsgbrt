# What if you ran on a battery?

An original animated short, 80 s, 1080x1920. Everything on screen is code (three.js), and every cut is timed from the narration.

    bash make.sh --test        # 2-second speed test (installs what is missing)
    bash make.sh               # sound, frames, out/film.mp4

While working:

    python script/timing.py                 # voice -> timeline.json, out/voice.wav (pip install edge-tts numpy)
    python script/script.py                 # checks the numbers, writes script/SCRIPT.md
    python mix.py                           # music + effects -> out/mix.wav
    node render.mjs --peek ate:0.3,full:.6  # one moment of a shot -> out/peek_*.jpg
    node render.mjs --shots .6              # one still from every shot -> out/shots
    node render.mjs --draft --step 3        # small and quick, for checking movement -> out/draft
    node render.mjs --from 0 --to 268       # only some frames, keeping the rest

- `script/script.py`: the story, line by line. `script/ar/narration.txt`: the Arabic. `script/speak.py`: Arabic narration, offline and free
- `src/kit.js`: characters, faces, hair, battery badge. `src/world.js`: sets, props, people. `src/shots.js`: the 44 shots and the captions
- `CHECKLIST.md`: mistakes already made, checked on every shot. `MOTION.md`: what we learned from the reference, frame by frame

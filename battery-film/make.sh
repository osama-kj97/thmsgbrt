#!/bin/bash
# One command from code to video:  bash make.sh          (add --test for a 2-second speed test)
set -e; cd "$(dirname "$0")"
for t in node ffmpeg python3; do command -v $t >/dev/null || { echo "Missing: $t. On a Mac:  brew install node ffmpeg python"; exit 1; }; done
[ -d node_modules/three ] || npm install
node -e "require('playwright')" 2>/dev/null || npm install --no-save playwright
[ "$(uname)" = Darwin ] && npx playwright install chromium
if [ "$1" = --test ]; then node render.mjs --from 0 --to 50; exit; fi
[ -d .venv ] || python3 -m venv .venv; .venv/bin/python -c "import numpy" 2>/dev/null || .venv/bin/pip install -q numpy
mkdir -p out; [ -f out/voice.wav ] || { .venv/bin/pip install -q edge-tts; .venv/bin/python script/timing.py; }; .venv/bin/python mix.py; node render.mjs
ffmpeg -v error -y -framerate 25 -i out/frames/%05d.jpg -i out/mix.wav -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -af loudnorm=I=-14:TP=-1.5 -ar 48000 -shortest -movflags +faststart out/film.mp4
echo "Done: $PWD/out/film.mp4"

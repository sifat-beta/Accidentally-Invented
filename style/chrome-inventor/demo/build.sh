#!/bin/sh
# One-command rebuild of "How You Accidentally Invented the 35mm SLR".
# Needs the Lemo-Opuscar library (with its .venv and node_modules) at LIB, ffmpeg 7+, Node.
LIB="${LIB:-$HOME/lemo-opuscar}"   # path to your Lemo-Opuscar clone
set -e
P="$(cd "$(dirname "$0")" && pwd)"
cd "$LIB"
node core/render/events.mjs "$P"                                                  # sound cues from window.EV → events.json
.venv/bin/python "$P/sound/build_audio.py" "$LIB"                                 # score + foley + voice → sound/mix.wav
LIB="$LIB" node "$P/render.mjs"                                                 # 60 fps, resumable 10 s chunks → out/video.mp4
sh "$P/sound/master.sh" "$P/out/video.mp4" "$P/sound/mix.wav" "$P/35mm-slr.mp4" # −11 LUFS, true peak ≤ −1 dBTP
node core/render/still.mjs "$P" 139.6 --size 1080x1920 --prefix poster_ --out "$P/out" && cp "$P/out/poster_139.6.jpg" "$P/poster.jpg"
echo "done: $P/35mm-slr.mp4"

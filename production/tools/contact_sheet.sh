#!/bin/bash
# contact_sheet.sh <project> <from> <to> <step> <out-dir> [q]
# Renders stills of a Lemo-Opuscar film every <step> seconds and tiles them 10×3 per sheet, each labelled with its time.
# Use it to check a whole film (captions, tags, framing, transitions) before the long render.
#   LIB defaults to ~/lemo-opuscar.  [q] is an optional still.mjs query, e.g. "clean=1&az=40&el=10&d=120&tx=0&ty=0&tz=0"
# Note: zsh doesn't word-split $VAR, so the time list is built and passed here in bash.
set -e
LIB=${LIB:-~/lemo-opuscar}; P="$1"; OUT="$5"; D="$OUT/frames"; rm -rf "$D"; mkdir -p "$D"
TS=$(python3 -c "import sys;a,b,s=map(float,sys.argv[1:4]);n=int(round((b-a)/s));print(' '.join(str(round(a+i*s,3)) for i in range(n+1)))" "$2" "$3" "$4")
cd "$LIB"
if [ -n "$6" ]; then node core/render/still.mjs "$P" $TS --size 1080x1920 --q "$6" --prefix c_ --out "$D" > /dev/null
else node core/render/still.mjs "$P" $TS --size 1080x1920 --prefix c_ --out "$D" > /dev/null; fi
cd "$D"; "$LIB/.venv/bin/python" - <<'PY'
from PIL import Image, ImageDraw
import glob
fs = sorted(glob.glob('c_*.jpg'), key=lambda f: float(f[2:-4]))
for sh in range(0, len(fs), 30):
    S = Image.new('RGB', (10 * 216, 3 * 384)); d = ImageDraw.Draw(S)
    for i, f in enumerate(fs[sh:sh + 30]):
        x, y = (i % 10) * 216, (i // 10) * 384
        S.paste(Image.open(f).resize((216, 384)), (x, y)); d.text((x + 4, y + 4), f[2:-4], fill=(255, 0, 0))
    S.save(f'../sheet_{sh // 30}.jpg')
print(len(fs), 'frames')
PY

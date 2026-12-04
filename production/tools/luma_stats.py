# luma_stats.py <frame.jpg> [...]
# Measures each frame's luma spread against the high-contrast "EEVEE" finish of the typewriter reference
# (RULES.md §6): std .23–.29, 5th percentile .18–.29, 95th percentile .94–1.0. Flat or hazy frames show a low std and a high p5.
import sys
import numpy as np
from PIL import Image
for f in sys.argv[1:]:
    a = np.asarray(Image.open(f).convert('L'), dtype=float) / 255
    p5, p50, p95 = np.percentile(a, [5, 50, 95])
    flag = [] if a.std() >= .2 else ['flat']
    if p95 < .9: flag.append('no clipped whites')
    print(f'{f}: std {a.std():.3f}  p5 {p5:.3f}  p50 {p50:.3f}  p95 {p95:.3f}  {" ".join(flag)}')

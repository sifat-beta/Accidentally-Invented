# poster.jpg as a click-worthy thumbnail: "IT STARTED WITH / ONE WIRE" → the finished grand.
# usage: $LIB/.venv/bin/python thumb.py <hero.jpg> <wire.jpg> <out.jpg>
# hero.jpg: the finished piano, overlays off (still.mjs t=145, --q "clean=1&az=35&el=20&d=5600&tx=-120&ty=150&tz=-650&fov=30&sh=-.16")
# wire.jpg: the first hard hit on the single wire (t=7.752, --q "clean=1&az=125&el=18&d=560&tx=-75&ty=228&tz=-305&fov=30&sh=0")
import sys, os, math
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 1080, 1920
RED, INK, WHITE = (227, 38, 43), (14, 22, 38), (255, 255, 255)

def font(size, weight=900):
    f = ImageFont.truetype(os.environ.get('INTER_VF', os.path.join(HERE, 'fonts', 'Inter-VF.ttf')), size)
    f.set_variation_by_axes([14 if size < 120 else 24, weight]); return f

def punch(im, c=1.12, s=1.15):
    return ImageEnhance.Color(ImageEnhance.Contrast(im).enhance(c)).enhance(s)

hero = punch(Image.open(sys.argv[1]).convert('RGB').resize((W, H)))
# a soft dark wash at the very top so white text has something to stand on, fading out before the piano
wash = Image.new('L', (W, H), 0); dw = ImageDraw.Draw(wash)
for y in range(0, 720): dw.line([(0, y), (W, y)], fill=int(150 * (1 - y / 720) ** 1.6))
hero = Image.composite(Image.new('RGB', (W, H), INK), hero, wash)
canvas = hero.convert('RGBA')

# ---- inset: the single wire and its felt hammer, in a red ring ----
wire = punch(Image.open(sys.argv[2]).convert('RGB'), 1.15, 1.2)
cx, cy, side = 330, 930, 580                       # crop around the hammer meeting the wire (plate coordinates)
wire = wire.crop((cx - side // 2, cy - side // 2, cx + side // 2, cy + side // 2))
D = 440; wire = wire.resize((D, D), Image.LANCZOS)
mask = Image.new('L', (D, D), 0); ImageDraw.Draw(mask).ellipse((0, 0, D - 1, D - 1), fill=255)
IX, IY = 52, 640                                   # inset top-left on the poster
sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse((IX + 10, IY + 18, IX + D + 10, IY + D + 18), fill=(0, 0, 0, 120))
canvas = Image.alpha_composite(canvas, sh.filter(ImageFilter.GaussianBlur(14)))
canvas.paste(wire, (IX, IY), mask)
d = ImageDraw.Draw(canvas)
d.ellipse((IX - 9, IY - 9, IX + D + 9, IY + D + 9), outline=WHITE, width=10)
d.ellipse((IX - 2, IY - 2, IX + D + 2, IY + D + 2), outline=RED, width=12)

# ---- arrow: from the inset into the finished piano ----
def bez(p0, p1, p2, n=60): return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / n for i in range(n + 1))]
pts = bez((IX + D + 6, IY + 150), (800, 640), (735, 1010))
def arrow(col, w, head):
    for x, y in pts[:-5]: d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=col)   # round brush: no joint ticks
    (x0, y0), (x1, y1) = pts[-8], pts[-1]; a = math.atan2(y1 - y0, x1 - x0)
    tip = (x1 + math.cos(a) * head * .35, y1 + math.sin(a) * head * .35)
    d.polygon([tip, (x1 - math.cos(a - .55) * head, y1 - math.sin(a - .55) * head), (x1 - math.cos(a + .55) * head, y1 - math.sin(a + .55) * head)], fill=col)
arrow(WHITE, 40, 92); arrow(RED, 24, 74)

# ---- text: hook line + red slab ----
def outlined(xy, text, f, fill, stroke, sw, anchor='mm'):
    d.text(xy, text, font=f, fill=fill, stroke_width=sw, stroke_fill=stroke, anchor=anchor)
f1 = font(80, 850); f2 = font(188, 900)
outlined((W // 2, 262), 'IT  STARTED  WITH', f1, WHITE, INK, 9)
slab = Image.new('RGBA', (W, 300), (0, 0, 0, 0)); ds = ImageDraw.Draw(slab)
tw = ds.textlength('ONE WIRE', font=f2)
ds.rounded_rectangle(((W - tw) / 2 - 44, 40, (W + tw) / 2 + 44, 262), 24, fill=RED)
ds.text((W // 2, 150), 'ONE WIRE', font=f2, fill=WHITE, anchor='mm')
slab = slab.rotate(2.5, resample=Image.BICUBIC, expand=False)
sshadow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sshadow.paste((0, 0, 0, 110), (0, 336), slab.split()[3])
canvas = Image.alpha_composite(canvas, sshadow.filter(ImageFilter.GaussianBlur(12)))
canvas.alpha_composite(slab, (0, 318))
canvas.convert('RGB').save(sys.argv[3], quality=93, subsampling=0)
print('thumbnail →', sys.argv[3])

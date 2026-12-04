# Score + foley + voice mix for "How You Accidentally Invented the Lockstitch Sewing Machine".
# usage: $LIB/.venv/bin/python sound/build_audio.py <LIB>   → sound/mix.wav (48 kHz stereo, pre-master)
# Every machine sound comes from the film's own events (events.json): each needle penetration, hook catch,
# take-up snap and feed-dog stroke is computed from the one master shaft angle, so the foley is stitch-locked.
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfiltfilt
from scipy.ndimage import uniform_filter1d, maximum_filter1d
LIB = sys.argv[1]; sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
import sfx as X, sampler as S
from sfx import SR, add
HERE = os.path.dirname(os.path.abspath(__file__)); PROJ = os.path.dirname(HERE)
DUR = 134.5; N = int(DUR * SR)
EV = json.load(open(os.path.join(PROJ, 'events.json')))['ev']
rng = np.random.default_rng(1846)   # Elias Howe's lockstitch patent, US 4,750, was granted in 1846
SLOW = [(23.9, 29.9), (32.2, 37.5), (46.2, 51.0), (63.3, 67.8), (105.5, 111.0)]

# ---------------- score: 112 bpm clockwork mallets over pizzicato bass, G major ----------------
BAR = 60 / 112 * 4; E8 = BAR / 8; Q = BAR / 4
CH = {'G': ['G', 'B', 'D'], 'Em': ['E', 'G', 'B'], 'C': ['C', 'E', 'G'], 'D': ['D', 'F#', 'A'], 'Am': ['A', 'C', 'E'], 'Bm': ['B', 'D', 'F#']}
PROG_A = ['G', 'Em', 'C', 'D']; PROG_B = ['Am', 'C', 'G', 'D']; PROG_C = ['C', 'D', 'Bm', 'Em']
ev = []
def bars(t0, t1, prog, lvl):
    k = 0; t = t0
    while t < t1 - .05:
        c = CH[prog[k % len(prog)]]; r = c[0]
        tones = [m + '4' for m in c] + [c[0] + '5', c[1] + '5']
        for i, p in enumerate([0, 2, 1, 3, 0, 2, 4, 2]):      # a little gear-train ostinato
            tt = t + i * E8
            if tt >= t1: break
            ev.append(dict(t=tt, inst='marimba', pitch=tones[p], dur=.22, vel=.4 + .1 * (i % 4 == 0), pan=-.3 + .6 * (i % 2), gain=.55))
        ev.append(dict(t=t, inst='vibraphone', pitch=c[0] + '4', dur=BAR, vel=.33, pan=-.1, gain=.32))
        ev.append(dict(t=t + .02, inst='vibraphone', pitch=c[2] + '4', dur=BAR, vel=.3, pan=.1, gain=.28))
        if lvl >= 1:
            ev.append(dict(t=t, inst='contrabass_pizz', pitch=r + '2', dur=.6, vel=.7, pan=0, gain=.9))
            ev.append(dict(t=t + 2 * Q, inst='contrabass_pizz', pitch=c[2] + '2', dur=.6, vel=.55, pan=0, gain=.8))
        if lvl >= 2:
            for j in range(4):                                   # glock ticks on the off-beats: the clockwork
                ev.append(dict(t=t + (2 * j + 1) * E8, inst='glockenspiel', pitch=c[j % 3] + '6', dur=.3, vel=.25, pan=.35, gain=.22))
        t += BAR; k += 1
FINAL = 130.0                                                    # the LOCKSTITCH SEWING MACHINE tag
bars(0, 16.2, PROG_A, 0); bars(16.2, 59.9, PROG_A, 1); bars(59.9, 99.6, PROG_B, 2); bars(99.6, FINAL - 6 * BAR, PROG_A, 1)
bars(FINAL - 6 * BAR, FINAL, PROG_C, 2)
for j, m in enumerate(['G2', 'D3', 'G3', 'B3', 'D4', 'G4', 'B4', 'D5', 'G5']):
    ev.append(dict(t=FINAL + j * .05, inst='harp', pitch=m, dur=4, vel=.45, pan=-.3 + .07 * j, gain=.4))
for m in ['G3', 'B3', 'D4']: ev.append(dict(t=FINAL, inst='vibraphone', pitch=m, dur=4, vel=.35, gain=.3))
ev.append(dict(t=FINAL, inst='contrabass_pizz', pitch='G1', dur=1, vel=.75, gain=.85))
TAGP = ['D6', 'G6', 'B6', 'D7', 'B6', 'G6', 'G7']
for i, e in enumerate([e for e in EV if e['type'] == 'tag']):
    ev.append(dict(t=e['t'], inst='glockenspiel', pitch=TAGP[i % len(TAGP)], dur=1.5, vel=.55, pan=.2, gain=.5))
music = S.render(ev, DUR, master=False)
tt = np.arange(N) / SR
def level(pts): return np.interp(tt, [p[0] for p in pts], [p[1] for p in pts])
PTS = [(0, .7), (16, .7), (16.4, 1)]
for a, b in SLOW: PTS += [(a - .3, 1), (a + .2, .3), (b - .2, .3), (b + .3, 1)]   # the bed steps back in every slow-motion demo
PTS += [(FINAL - 6 * BAR - .2, 1), (FINAL + 3.5, 1), (DUR, 0)]
music *= level(sorted(PTS))[:, None]
music = S.room(music, size=.35, mix=.16)

# ---------------- foley (from the stitch events) ----------------
def tink(f, d=.5, dec=.12): t_ = X.t_(d); return X.norm(sum(a * np.sin(2 * np.pi * f * k * t_) * X.env_exp(d, dec / k) for k, a in [(1, 1), (2.76, .4), (5.4, .2)]))
def clang(f, d=1.6):   # cast iron: low inharmonic partials, long ring
    t_ = X.t_(d); return X.norm(sum(a * np.sin(2 * np.pi * f * k * t_ + rng.random() * 6) * X.env_exp(d, .5 / k ** .7) for k, a in [(1, 1), (1.59, .7), (2.14, .5), (2.9, .35), (3.7, .2)]))
def pierce(v=1.0):     # needle point through woven cotton: a soft, dry tick with a little fibre
    d = .06; return X.norm(X.click(1.7, 1)[:int(d * SR)] + .5 * X.norm(X.bp(X.noise(d), 2500, 7000)) * X.env_exp(d, .006)) * v
def zip_(d=.12):       # thread pulled tight through the tension discs and cloth
    t_ = X.t_(d); return X.norm(X.bp(X.noise(d), 1800, 6500) * np.sin(np.pi * t_ / d) ** 2)

fol = np.zeros((N, 2), np.float32)   # transients: ticks, clacks, clicks
nzb = np.zeros((N, 2), np.float32)   # noisy SFX (whooshes, thread zips, slides, motor): own bus, kept far under the voice
for e in EV:
    t, k = e['t'], e['type']
    f = .45 if e.get('fast') else 1.0
    if k == 'punch': add(fol, pierce(), t, .16 * f, .05); add(fol, X.thump(.3, 140), t, .06 * f)
    elif k == 'catch': add(fol, tink(2300 + 300 * rng.random(), .25, .03), t, .06 * f, -.15)
    elif k == 'snap': add(fol, X.click(1.0, .8), t, .12 * f, .2); add(nzb, zip_(.14 if f == 1 else .08), t - .06, .35 * f, .2)
    elif k == 'dog': add(fol, X.click(2.3, .6), t, .045, -.1)
    elif k == 'land':
        kd = e['kind']
        if kd == 'metal': add(fol, tink(1500 + 400 * rng.random(), .5, .08), t, .14); add(fol, X.clack(1.4), t, .14)
        elif kd == 'case': add(fol, X.thump(1, 70), t, .2); add(fol, X.clack(.8), t, .12)
        elif kd == 'iron': add(fol, clang(190, 2.0), t, .09); add(fol, X.thump(1, 52), t, .16)
        elif kd == 'tink': add(fol, tink(1900, .6, .1), t, .14)
        elif kd == 'click': add(fol, X.click(1.2, .9), t, .14)
    elif k == 'punchout': add(fol, X.clack(1.3), t, .2); add(fol, tink(1700, .5, .08), t, .1)
    elif k == 'click': add(fol, X.click(.9, 1), t, .18); add(fol, X.thump(.5, 95), t, .15)          # the foot pedal goes down
    elif k == 'slide': add(nzb, X.norm(X.bp(X.noise(e['d']), 2500, 7000)) * np.sin(np.pi * X.t_(e['d']) / e['d']) ** 2, t, .12)
    elif k == 'slack': add(nzb, zip_(e['d']), t, .15)
    elif k == 'whoosh': add(nzb, X.whoosh(e['d']), t, .3)
for t, d in [(61.35, .9), (99.3, .9), (114.3, 1.0), (123.1, 1.0)]:                                   # the big camera pull-outs
    add(nzb, X.whoosh(d), t, .25)
# the motor: from the pedal press to the end, a low electric hum that rises with the machine's speed (quiet in slow motion)
m0 = next(e for e in EV if e['type'] == 'motor')['t']
mt = X.t_(DUR - m0); f0 = 98 + 14 * np.clip((mt - 1.0) / 1.5, 0, 1)
ph = 2 * np.pi * np.cumsum(f0) / SR
hum = np.sin(ph) + .5 * np.sin(2 * ph) + .25 * np.sin(3 * ph + 1) + .12 * X.norm(X.bp(X.noise(DUR - m0), 300, 1200))
hum *= np.clip(mt / .5, 0, 1) * np.clip((DUR - m0 - mt) / 1.5, 0, 1)
hl = level([(0, 1), (105.3, 1), (105.7, .3), (110.8, .3), (111.3, 1), (DUR, 1)])[int(m0 * SR):][:len(hum)]
add(nzb, X.norm(hum * hl), m0, .3)
fol = S.room(fol, size=.22, mix=.1)
nzb = S.room(nzb, size=.25, mix=.12)

# ---------------- voice + ducking ----------------
v, sr = sf.read(os.path.join(PROJ, 'voice', 'vo.wav'), dtype='float32')
if v.ndim > 1: v = v.mean(1)
v = resample_poly(v, SR, sr).astype(np.float32); v = X.hp(v, 80).astype(np.float32)
vo = np.zeros(N, np.float32); vo[:min(N, len(v))] = v[:N]
act = vo[np.abs(vo) > .02]; vo *= .1 / (np.sqrt(np.mean(act ** 2)) + 1e-9)
env = np.sqrt(np.maximum(uniform_filter1d(vo ** 2, int(.05 * SR)), 0)); env = maximum_filter1d(env, int(.25 * SR)); env = uniform_filter1d(env, int(.12 * SR))
vox = np.clip(env / .06, 0, 1)
duck, fduck = 1 - .68 * vox, 1 - .55 * vox   # music -10 dB, foley -7 dB under speech
def _db(x): return 10 * np.log10(np.mean(x ** 2) + 1e-12)
music *= .035 / (np.sqrt(np.mean(music ** 2)) + 1e-9)
# noisy bus: speech-band dip (1-4 kHz, zero-phase, ~70 %), -12 dB overall, -16 dB more while the voice speaks
_sos = butter(2, [1000, 4000], 'band', fs=SR, output='sos')
nzb *= .05 / (np.sqrt(np.mean(nzb[np.abs(nzb).max(1) > 1e-4] ** 2)) + 1e-9)
nzb = nzb - .7 * sosfiltfilt(_sos, nzb, axis=0)
nzb = nzb * 10 ** (-12 / 20) * (1 - .84 * np.clip(env / .03, 0, 1))[:, None]
fol *= .04 / (np.sqrt(np.mean(fol[np.abs(fol).max(1) > 1e-4] ** 2)) + 1e-9)
fol = fol * fduck[:, None]
def _rel(w, thr=1e-4):   # bus minus voice, dB, in 0.5 s windows where both sound
    L = int(.5 * SR); r = []
    for i in range(0, N - L, L):
        a, b = vo[i:i + L], w[i:i + L].mean(1)
        if env[i:i + L].mean() > .03 and np.abs(b).max() > thr: r.append((_db(b) - _db(a), i / SR))
    r = sorted(r); return len(r), np.median([x[0] for x in r]), r[-1][0], r[-1][1], r[-2][1], r[-3][1]
for nm, bus in [('music', music * duck[:, None]), ('foley', fol), ('noisy sfx', nzb)]:
    print('%-9s vs voice while both sound: n=%3d median %+.1f dB  worst %+.1f dB at %.1f s (next %.1f, %.1f)' % ((nm,) + _rel(bus)))
mix = music * duck[:, None] + fol + nzb + vo[:, None]
mix = np.stack([X.limit(mix[:, 0], .89), X.limit(mix[:, 1], .89)], 1).astype(np.float32)
sf.write(os.path.join(HERE, 'mix.wav'), mix, SR)
json.dump(sorted({e['inst'] for e in ev}), open(os.path.join(HERE, 'instruments_used.json'), 'w'))
print('mix.wav', mix.shape, 'peak', float(np.abs(mix).max()))

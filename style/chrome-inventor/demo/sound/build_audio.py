# Score + foley + voice mix for "How You Accidentally Invented the 35mm SLR".
# usage: $LIB/.venv/bin/python sound/build_audio.py <LIB>   → sound/mix.wav (48 kHz stereo, pre-master; mux sets loudness)
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
LIB = sys.argv[1]; sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
import sfx as X, sampler as S
from sfx import SR, add
HERE = os.path.dirname(os.path.abspath(__file__)); PROJ = os.path.dirname(HERE)
DUR = 141.0; N = int(DUR * SR)
EV = json.load(open(os.path.join(PROJ, 'events.json')))['ev']
rng = np.random.default_rng(35)

# ---------------- score: 108 bpm mallets over pizzicato bass ----------------
BAR = 60 / 108 * 4; E8 = BAR / 8; Q = BAR / 4
CH = {'D': ['D', 'F#', 'A'], 'Bm': ['B', 'D', 'F#'], 'G': ['G', 'B', 'D'], 'A': ['A', 'C#', 'E'], 'Em': ['E', 'G', 'B'], 'F#m': ['F#', 'A', 'C#']}
PROG_A = ['D', 'Bm', 'G', 'A']; PROG_B = ['Em', 'G', 'D', 'A']; PROG_C = ['G', 'A', 'F#m', 'Bm']
ev = []
def sec(t):
    if t < 14: return 0
    if t < 57: return 1
    if t < 116.4: return 2
    return 3
def bars(t0, t1, prog, lvl):
    k = 0; t = t0
    while t < t1 - .05:
        c = CH[prog[k % len(prog)]]; r = c[0]
        tones = [m + '4' for m in c] + [c[0] + '5', c[1] + '5']
        pat = [0, 2, 1, 3, 4, 2, 3, 1]
        for i, p in enumerate(pat):
            tt = t + i * E8
            if tt >= t1: break
            ev.append(dict(t=tt, inst='marimba', pitch=tones[p], dur=.25, vel=.42 + .08 * (i % 4 == 0), pan=-.25 + .5 * (i % 2), gain=.55))
        ev.append(dict(t=t, inst='vibraphone', pitch=c[0] + '4', dur=BAR, vel=.35, pan=-.1, gain=.35))
        ev.append(dict(t=t + .02, inst='vibraphone', pitch=c[2] + '4', dur=BAR, vel=.32, pan=.1, gain=.3))
        if lvl >= 1:
            ev.append(dict(t=t, inst='contrabass_pizz', pitch=r + '2', dur=.6, vel=.7, pan=0, gain=.9))
            ev.append(dict(t=t + 2 * Q, inst='contrabass_pizz', pitch=c[2] + '2', dur=.6, vel=.55, pan=0, gain=.8))
        if lvl >= 2 and k % 2 == 1:
            for j, m in enumerate(c + [c[0]]):
                ev.append(dict(t=t + j * .07, inst='harp', pitch=m + ('4' if j < 3 else '5'), dur=1.2, vel=.4, pan=.3, gain=.45))
        t += BAR; k += 1
bars(0, 14, PROG_A, 0); bars(14, 57, PROG_A, 1); bars(57, 116.4, PROG_B, 2)
# near-silence 116.4–117.2, then the slow-motion run: quarter ticks over a pedal
t = 117.2
while t < 126.3:
    ev.append(dict(t=t, inst='marimba', pitch='D5', dur=.15, vel=.5, pan=0, gain=.5)); t += Q
for t in np.arange(117.2, 126.3, BAR):
    ev.append(dict(t=float(t), inst='contrabass_pizz', pitch='D2', dur=.6, vel=.6, gain=.8))
    ev.append(dict(t=float(t), inst='vibraphone_bowed', pitch='A3', dur=BAR, vel=.3, gain=.3, attack=.3))
bars(126.6, 136.3, PROG_C, 2)
for j, m in enumerate(['D3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6']):   # final chord on "35mm SLR"
    ev.append(dict(t=136.3 + j * .05, inst='harp', pitch=m, dur=4, vel=.5, pan=-.3 + .07 * j, gain=.5))
for m in ['D4', 'F#4', 'A4']: ev.append(dict(t=136.3, inst='vibraphone', pitch=m, dur=4.5, vel=.4, gain=.35))
ev.append(dict(t=136.3, inst='contrabass_pizz', pitch='D2', dur=1, vel=.8, gain=.9))
TAGP = ['D6', 'A6', 'F#6', 'D7', 'A6', 'E6', 'B6', 'A6', 'F#6', 'D7']
for i, e in enumerate([e for e in EV if e['type'] == 'tag']):   # glock tink on every name tag
    ev.append(dict(t=e['t'], inst='glockenspiel', pitch=TAGP[i % len(TAGP)], dur=1.5, vel=.55, pan=.2, gain=.5))
music = S.render(ev, DUR, master=False)
g = np.ones(N); a0, a1 = int(116.2 * SR), int(116.45 * SR); g[a0:a1] = np.linspace(1, .04, a1 - a0); g[a1:int(117.2 * SR)] = .04
g[int(139.2 * SR):] = np.linspace(1, 0, N - int(139.2 * SR)); music *= g[:, None]
music = S.room(music, size=.35, mix=.16)

# ---------------- foley ----------------
fol = np.zeros((N, 2), np.float32)
def scrape(d, lo=300, hi=1800): return X.norm(X.bp(X.noise(d), lo, hi)) * np.sin(np.pi * X.t_(d) / d) ** 1.5
def tink(f, d=.5): tt = X.t_(d); return X.norm(sum(a * np.sin(2 * np.pi * f * k * tt) * X.env_exp(d, .12 / k) for k, a in [(1, 1), (2.76, .4), (5.4, .2)]))
GLASS = {'glass', 'prism', 'eyep', 'screen'}
for e in EV:
    t, k = e['t'], e['type']
    if k == 'slide': add(fol, scrape(.9, 120, 900), t, .25); add(fol, X.thump(.5, 90), t + .9, .3)
    elif k == 'hinge': add(fol, X.creak(), t, .25)
    elif k == 'film': add(fol, X.clack(.6), t, .25)
    elif k == 'tape': add(fol, X.norm(X.hp(X.noise(.22), 2000)) * X.env_exp(.22, .08), t - .2, .18)
    elif k == 'lid': add(fol, X.thump(.6, 80), t, .35); add(fol, X.clack(.8), t, .2)
    elif k == 'widen': add(fol, X.whoosh(.8), t, .15)
    elif k == 'land':
        p = e['part']
        if p in GLASS: add(fol, tink(2400 if p != 'prism' else 1700), t, .22); add(fol, X.click(1.2), t, .2)
        else: add(fol, X.clack(1.0 + .2 * rng.random()), t, .32); add(fol, X.thump(.4, 85), t, .25)
    elif k == 'twist': add(fol, scrape(2.8, 2500, 7000) * (.6 + .4 * np.abs(np.sin(2 * np.pi * 7 * X.t_(2.8)))), t, .08)
    elif k == 'sun': add(fol, X.whoosh(1.2), t, .18)
    elif k == 'iris': add(fol, X.whoosh(.9), t, .12); [add(fol, X.click(1.6), t + .15 * j, .08) for j in range(6)]
    elif k == 'fog': add(fol, X.rumble(1.4), t, .25)
    elif k == 'button': add(fol, X.click(.9), t, .35)
    elif k in ('curtain1', 'curtain2'):
        d = e.get('d', .05)
        if d >= .4: add(fol, X.whoosh(min(d, 1.6)), t, .2, -.3 if k == 'curtain1' else .3); add(fol, X.click(1.3), t + d, .2)
        else: add(fol, X.click(1.5), t, .3)
    elif k == 'mirrorUp': add(fol, X.clack(.75), t, .5); add(fol, X.thump(.5, 110), t, .3)   # "click…
    elif k == 'mirrorDown': add(fol, X.clack(1.05), t, .45)                              # …clack"
    elif k == 'cock': add(fol, scrape(max(.25, e.get('d', .3)), 800, 3000), t, .1)
    elif k == 'ratchet': add(fol, X.click(1.8), t, .22)
fol = S.room(fol, size=.2, mix=.1)

# ---------------- voice + ducking ----------------
v, sr = sf.read(os.path.join(PROJ, 'voice', 'vo.wav'), dtype='float32')
if v.ndim > 1: v = v.mean(1)
v = resample_poly(v, SR, sr).astype(np.float32); v = X.hp(v, 80).astype(np.float32)
vo = np.zeros(N, np.float32); vo[:min(N, len(v))] = v[:N]
act = vo[np.abs(vo) > .02]; vo *= .1 / (np.sqrt(np.mean(act ** 2)) + 1e-9)        # active-speech RMS → −20 dBFS
from scipy.ndimage import uniform_filter1d, maximum_filter1d
env = np.sqrt(np.maximum(uniform_filter1d(vo ** 2, int(.05 * SR)), 0)); env = maximum_filter1d(env, int(.25 * SR)); env = uniform_filter1d(env, int(.12 * SR))
duck = 1 - .55 * np.clip(env / .06, 0, 1)
mus_rms = np.sqrt(np.mean(music ** 2)) + 1e-9; music *= .05 / mus_rms                  # bed ≈ −26 dBFS before ducking
mix = music * duck[:, None] + fol * 1.0 + vo[:, None]
mix = np.stack([X.limit(mix[:, 0], .89), X.limit(mix[:, 1], .89)], 1).astype(np.float32)
sf.write(os.path.join(HERE, 'mix.wav'), mix, SR)
json.dump(sorted({e['inst'] for e in ev}), open(os.path.join(HERE, 'instruments_used.json'), 'w'))
print('mix.wav', mix.shape, 'peak', float(np.abs(mix).max()))

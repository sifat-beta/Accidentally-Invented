# Chrome Inventor: demo film

One example among many. Don't reuse its story, arc, shots, props or timings.

**How You Accidentally Invented the 35mm SLR.** 1080×1920, 60 fps, 141 s, on the creator's own voiceover (`demo/voice/`). `test.mp4` is the film, `test.jpg` its poster.

## Story
A black box with a pinhole becomes a working 35 mm SLR, one problem at a time: pinhole → lens → focus ring → aperture → shutter → reflex mirror → pentaprism → advance lever → the body closes. The box has the body's proportions and the hole sits where the lens mount will be, so it reads as a camera from the first frame (the teaser), and every part lands at its true final coordinates.

## Progress object
The camera's own picture of a white "R" sculpture 0.9 m away and a striped tower 5 m away, **rendered from the lens** on every frame: dim and blurry (pinhole) → bright → near blurry / far sharp → focused → white in the sun → correct at f/11 → fogged with no shutter → a slit exposure → mirrored on the focusing screen → correct in the eyepiece → frames on a 35 mm strip.

## Shots
One continuous take; camera keys on sentence breaks; macro on the pinhole to open; 3/4 front for each new part, behind for the picture; low inside view for the shutter; side section-height view for the mirror; top-down on the screen; a slow-motion tracking run of the whole release sequence, then the body seals and a hero orbit with the tag "35mm SLR".

## Palette
Chrome, satin top plate, matte black body and slab `#24272C`, white subject, the single red `#E3262B` on the named part; warm ray colour `#FFD98A` for light paths.

## Score
108 bpm: marimba eighth-note arpeggios, vibraphone chords, contrabass pizzicato, harp runs on alternate bars, a glockenspiel tink on each name tag; near-silence 116.4–117.2 s before the run; quarter-note ticks under the slow motion. Foley from `window.EV`: landings, mirror click-clack, curtain swishes, ratchet ticks. Voice ducks the bed by ~7 dB; master −11 LUFS, true peak ≤ −1 dBTP.

## Build
`demo/build.sh` (set `LIB=` at its top): events → audio → chunked render → master → poster. 141 s renders in about 19 min on an 8 GB M1.

## Which file draws what
- `src/world.js`: renderer, post, sky and reflection environment, lights, materials, floor, geometry builders.
- `src/parts.js`: every camera part, with its real dimensions (see `FACTS.md`).
- `src/optics.js`: the live image shader (orientation, thin-lens blur, exposure, slit).
- `src/main.js`: timeline, landings, red accent, camera keys, rays, captions and tags, sound events.
- `sound/build_audio.py`, `sound/master.sh`, `render.mjs`, `build.sh`.
- `FACTS.md`: every dimension and mechanism on screen, with its source or derivation.

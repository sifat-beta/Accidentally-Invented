# Chrome Inventor (铬质发明家) — Style Prompt

Made from a blank page; techniques from Color-Coded Mechanism (precise-mechanism) in Lemo-Opuscar, with materials and light borrowed from Exploded Teardown (teardown).
Default size: 1080×1920, 60 fps.

> A real mechanism is invented in front of the viewer, one part at a time: each part solves the problem the last one created. It's polished chrome and matte black under a bright sky on an endless pale grid floor, and the part being named glows a single red. The machine runs truthfully, and the camera never cuts: it glides from one part to the next and ends on the finished object running as a whole.
> References (grammar only): "you accidentally invented…" build-up Shorts made in Blender (additive assembly, red highlight on the named part, one continuous take); hardware-launch packshots (studio light on metal); anatomy plates (one thing in the accent at a time). Copy none of their models, scripts, music or typefaces; never name them in the film.

## 1. Essence, and what it is not

A frame reads as this style when:

- **It's built up, not taken apart.** The machine grows from a single part to the whole object. Every new part arrives to fix the problem the previous state shows on screen.
- **It's photographed, not drawn.** Physically based metal and plastic: tight highlights and sky reflections on chrome, soft contact shadows, a studio key and a cool rim. No outlines, no cel shading.
- **It has one red.** Everything is chrome, matte black or white. Only the part being named, or the force travelling through the chain, is red. Never two red things for two different reasons.
- **The machine is true.** Parts move by their real ratios and linkages from one master clock. A key travels its stroke, a lever pivots on its pin, a pawl drops into a real tooth. Slow motion is stated on screen.
- **It's one continuous take.** The camera never cuts. It glides on sentence breaks and settles framed on the part about to be named.

It is not Color-Coded Mechanism (no cel, no outlines, no system colours, no section cuts), not Exploded Teardown (no real-brand product from CAD files, no dark studio sweep, not taken apart), not Glass Product Render (opaque metal, no refraction, a mechanism rather than a beauty object), not Isometric Infographic (a perspective camera that travels through the machine).

## 2. Materials & rendering

- Real-time PBR (three.js `MeshPhysicalMaterial`), rendered at 2× and downsampled: `makePost` `ssaa: 2` with the renderer's pixel ratio at **1** (the two multiply). A gentle physical depth of field (shallow only in macro) and high-threshold bloom for specular glints only. **Neutral tone mapping** (`THREE.NeutralToneMapping`, exposure 1.0): it keeps the sky blue and the accent a true red, where ACES greys them. GTAO off (or ≤ 0.2): contact comes from the shadow map.
- **A small, fixed material set:**
  - **chrome**: metalness 1, roughness 0.12–0.2, mirror of the sky. For rods, typebars, gears, pins, linkages.
  - **brushed steel**: metalness 1, roughness 0.3–0.4. For plates and large flat parts, so that not everything is a mirror.
  - **matte black**: roughness 0.55–0.7, a thin clearcoat on cast parts. For frames, bodies, rollers, the work slab.
  - **white**: roughness 0.6. For paper, dials, the board the output lands on.
  - **red accent**: `#E3262B`, roughness 0.35, clearcoat 0.5, a faint self-glow (emissive 0.12 of the colour) so it stays red in shadow and in reflections.
  - **the object's own soft materials**, desaturated: rubber, fabric, ink, rope, wood. Never a fourth bright colour.
- **Geometry is engineered**: involute gears with real module and tooth counts, extruded profiles, cylinders for shafts, small bevels (0.03–0.06 of the part size) so edges catch a highlight line.
- **Light** (three.js physical units, so the values look high):
  - a warm key (`#FFF4E6`, intensity about 3.4) from front-above that casts soft shadows;
  - a white/grey hemisphere fill at about 0.45;
  - a cool rectangular rim behind that follows the camera, so chrome edges separate from the sky;
  - a soft top light;
  - a **reflection environment** made from the same sky, but with a darker ground below the horizon (`#A9B6C7 → #3B424D`) and two thin white studio strips, at about 0.85. Chrome needs dark as well as light to reflect, or it reads as white plastic. The background keeps the plain sky.
- **World:**
  - a procedural sky (vertical gradient from deep blue `#3F8EEA` to pale `#CFE2F7` at the horizon, soft fbm clouds), drawn as an equirectangular canvas and used as both background and reflections;
  - an infinite pale floor (`#E6EEF8`) with thin white grid lines every unit, fading into horizon haze;
  - a **dark matte work slab** (`#1E2126`, rounded corners, low clearcoat) that the machine stands on: it's the contrast plate for chrome.
- **One soft contact shadow** under the slab and under each part on it (shadow map, radius ≥ 4). Nothing floats except a part on its way in.
- Text, captions and leaders live in an HTML/canvas layer on top, anchored to projected 3D points every frame.

## 3. Colour logic

- **Ground**: sky blue above, pale grid floor below, dark slab under the machine. The slab is the darkest value in frame; chrome and paper are the brightest.
- **Neutrals**: chrome (reads as sky-blue and white), matte black, white. Everything not currently being discussed sits in these.
- **One accent**: red `#E3262B`, only for
  1. the part being named, from its name's first word until the next sentence break;
  2. the **force run**: red travelling through a finished chain in the order force flows;
  3. the one control the viewer is told to press.

  Then it returns to its own material over 0.3 s. Never two accents, never red for decoration, never red text.
- **Problem states** are shown in neutrals on the progress object (overlapping glyphs, fading ink, a slipping level). Red is reserved for the fix.
- Ink for name tags: near-black `#15171A` on a white tag; caption text white with a soft shadow.

Example (our style frame): sky `#3F8EEA → #CFE2F7`, floor `#E6EEF8`, grid `#FFFFFF`, slab `#1E2126`, matte black `#23262B`, white `#F4F5F2`, accent `#E3262B`.

## 4. Type & subtitles

- **Captions** (the subtitles of this style): **one word at a time**, synced to the voice's word timestamps. Inter 800, 54–60 px at 1080 width, white, soft shadow (0 3px 10px rgba(0,0,0,.45)), no box. Centred horizontally at 50–56 % of frame height. Trailing punctuation kept. The machine is framed so the caption never sits on the red part.
- **Name tags**: when a part receives its name ("the escapement"), a leader draws from a dot on the part (1.5 px, white with a faint shadow), then a small white tag slides out 10 px holding the name in IBM Plex Mono Medium caps, 26–30 px, tracking +0.08 em, ink `#15171A`. One tag at a time. It stays at least 1.8 s (and the readcheck length), re-projects every frame and leaves with the part's red.
- **Slow motion** is stated in a small mono tag ("× 1/8") at the top of the frame.
- No headline cards, no on-screen paragraphs, no numbers that the model doesn't compute.
- An `.srt` of full sentences is delivered alongside for accessibility; it's not burned in.
- Chinese films: captions in Noto Sans SC 800, one word or 2–4 characters at a time; name tags keep the mono caps for the English part name, with the Chinese name under it in Noto Sans SC 600.

## 5. Motion quality

- **60 fps**, smooth camera and parts; nothing on twos.
- **One master clock**: a smooth speed curve whose integral drives every moving part through its true ratios and linkages. Speed changes never jump.
- **Arrival**: a new part drops or slides into its place over 0.35–0.5 s (ease-out cubic), with a 1–2 mm real mechanical settle (a seat, not a bounce). Repeated parts (keys, bars, teeth) arrive in a wave ordered by distance from the first one. Parts never fade in or scale from zero.
- **Actuation**: a press travels its full stroke and returns. Stepped motion (escapements, ratchets) advances inside a short impulse window.
- **Red** comes on with the name's first word over 0.12 s and leaves over 0.3 s. In a force run it travels as a front along each part (0.15–0.25 s per part) in the order force flows.
- What never moves: the sky, the floor, the slab, the light rig's relation to the camera.
- No film grain (mux grain 0).

## 6. Camera grammar

One continuous take per film. Moves begin on sentence breaks and are interpolated without overshoot (monotone cubic per component), so a settled frame really holds.

| Move | What it expresses | Can serve |
|---|---|---|
| tight macro on a single tumbling part against the sky | the accident, the first idea | the hook |
| pull back to reveal the slab and the board | where we are, what's missing | the end of the hook |
| quick glide and settle on a new part as it lands | "you add a…" | every invention beat |
| low sweep under levers and bars | the hidden linkage | universal bars, wires, springs |
| push-in to a contact point | the one interaction that matters | a pawl in a tooth, a catch, a seat |
| rising three-quarter orbit | the machine growing | the end of a cycle, a new layer |
| tracking along the force path | following the force | the final full-chain run |
| slow hero orbit around the finished object | it's done | the ending |

Framing: the subject fills ≥ 55 % of the frame width in explanatory shots. The middle band (45–60 % height) stays clear of the red part for the caption. The top 12 % and the bottom 18 % hold nothing important (Shorts interface). No cuts, dissolves, slides or split screens.

## 7. Sound palette

- **Bed**: a continuous light score of plucked and struck pitched percussion (marimba, vibraphone, glockenspiel, harp, cello pizzicato) over a round bass. Bright, moving and in a major key, at a tempo near the narration's pace (100–120 bpm). It never stops, with one exception: a single near-silence (room tone and the bed's low end only, 0.6–1.2 s) right before the final full-chain run, whose first press is the hit after it.
- **Foley from the mechanism**, panned to the part:
  - a metallic clack for each part landing on the slab;
  - a click for each press and its return;
  - a ratchet tick per tooth;
  - an airy whoosh for camera glides;
  - a soft "tink" (glockenspiel) when a part turns red and receives its name.
- **Grid**: mechanical repetition sits on the music grid (a key pressed four times = four eighth notes).
- **Voice**: second person, warm and quick (180–200 wpm), pauses ≤ 0.8 s. The music ducks under the voice and gives way at 300 Hz–4 kHz; the voice sits about 10 dB over the bed by RMS.
- **Master: about −11 LUFS integrated, true peak ≤ −1 dB** (louder than library films: Shorts feed). Master with your own two-pass loudnorm at I=−11 rather than `mux.sh`'s −14, or raise the mix and limit before mux.

## 8. Native moves

- **Red on the name.** The instant a part is named, it turns red and a name tag grows from it. *Fits content like:* "you named it the escapement"; "the universal bar"; "that's why it's called the shift key".
- **Force run.** When a chain is complete, red travels through it in the order force flows, while it actuates once. *Fits content like:* key → lever → wire → typebar; crank → pinion → gear → drum → rope; trigger → sear → hammer → pin.
- **Additive build-up.** The machine starts as one part on the slab, and every invention lands into its true place with a clack. The film ends with the whole object running, then closed into its case or housing. *Fits content like:* a typewriter; a lock; a clock; a sewing machine; a winch.
- **Progress object.** Something in the scene records the machine's state and shows each problem before the fix: printed output, a hanging load's height, a dial, a counter, a water level. It keeps everything from earlier and pays off in the last shot (the word "Congratulations." printed; the bucket at the top). *Fits content like:* paper in a typewriter; a bucket on a winch; a tally on a counter; a stitched line under a sewing needle.

Our style frame shows *red on the name* and *progress object* on a ratchet winch. A new film opens and ends its own way: a single part tumbling against the sky; the finished object seen once at the start, then broken back to one part; an ending inside the case, or the camera rising to show the object in the place it's used.

## 9. Pitfalls of the medium

- **Chrome that reads as white plastic** → the reflection environment needs a dark ground and bright strips, not only pale sky. Check that chrome in every shot shows a dark edge and a highlight.
- **A grey sky and a muddy red** → Neutral tone mapping, not ACES.
- **A grey band at the horizon** → GTAO darkens the far floor at grazing angles (keep it off or ≤ 0.2). Fill the background below the horizon with the fog colour, and make the fog a touch brighter than the sky's horizon colour so the fogged floor meets the sky without a step.
- **A blue, dim floor** → give the floor its own `envMap` with `envMapIntensity` about 0.3: in three r170 a material's `envMapIntensity` is ignored without its own `envMap`, so the sky's blue floods it. Light it with a key of about 3.4: physical lights divide diffuse by π.
- **Blown-out highlights** → bloom threshold above the brightest diffuse surface; keep Neutral tone mapping; lower the key rather than the exposure.
- **Black parts vanishing on the black slab** → lift matte black to `#23262B` against slab `#1E2126` and keep the rim light on.
- **Two reds** (a red part plus a red label or prop) → one accent; tags are white, captions white.
- **Red that goes brown in shadow** → keep the faint emissive on the accent material.
- **A part that pops in** → every part moves in from somewhere on a real path; never fade, never scale from zero.
- **Fake mechanics** → drive every part from the master clock through its linkage; a pawl must sit in a real tooth gap at rest.
- **Captions on the red part** → frame the subject off the middle band; check in stills.
- **Interface overlap** → nothing important in the top 12 % or bottom 18 % of the vertical frame.
- **Overshooting camera splines** → monotone cubic per component, keys only on sentence breaks.
- **Aliased fine teeth or thin rods at 60 fps** → render at 2×; keep the tooth pitch ≥ 10 px; slow the clock rather than spinning fine teeth faster than ~30° per frame.
- **Dark parts that turn navy** → the bright sky floods black, matte and slab materials through reflections: set their `envMapIntensity` to about 0.3, slab `#24272C` with almost no clearcoat.
- **A helper outline that cuts the frame** → wireframe ghosts and guide lines read only in wide shots; fade them out as the camera comes closer than about 1.5× the object's width.
- **A name tag pointing at a hidden part** → hold the framing on the named part until its tag has faded (about 2.4 s for a two-word tag), then orbit away.
- **Light that the viewer can't believe** → when the film shows an image, a beam or a force, compute it from the real geometry (render it from the lens; trace the rays) rather than painting it; check orientation and blur in stills.
- **Renders that stall on a small machine** → pixel ratio 1 with ssaa 2 (pixel ratio 2 × ssaa 2 allocates GBs of half-float buffers per browser); one browser feeding one niced, 3-thread encoder in resumable chunks (`demo/render.mjs`), not several workers each with its own encoder.
- **Shadow acne on chrome** → shadow normalBias 0.02–0.05 in metres; small bias.

## 10. Engine

Start from this style's demo film, `demo/` (*How You Accidentally Invented the 35mm SLR*, see `DEMO.md`), then the technique base (`$LIB/styles/precise-mechanism/demo/`: involute gears, master clock, camera keys, labels) and `$LIB/styles/teardown/demo/src/main.js` (PBR material set, light rig).

- `demo/src/world.js`: renderer (Neutral tone mapping, pixel ratio 1, PCF soft shadows), `makePost(…, { ssaa: 2, ao: false })`, the procedural sky as background plus a separate reflection environment with a dark ground and studio strips, fog, key/rim/top/hemisphere lights, the fixed material set `M`, the grid floor, and builders: `extrudeX`, `slabXY` (rounded slab with holes and bevel), `latheZ`/`latheY`, `tube`, `rrect`, `circlePath`.
- `demo/src/main.js`: the master timeline `TL` from word times; parts landing on real paths (`land()` with a back ease); the single red accent (`redify` + per-part windows); orbit camera keys `[t, az, el, dist, target, fov, shift]` with shortest-path azimuth and a view-offset `shift` that keeps the subject above the caption band; the force/light run as a pool of cylinders; word-synced captions and name tags in a canvas overlay (`window.TEXTS` for `readcheck`); `window.EV` sound cues; `?t0=&dur=` to render a window of the film.
- `demo/src/optics.js`: images computed from geometry (a virtual camera renders into a target; a shader applies orientation, thin-lens blur, exposure and a moving-slit mask). Use the same idea for any "what the machine produces" progress object.
- `demo/src/parts.js`: engineered parts as code (lens barrel and helicoid, 6-blade iris, focal-plane curtains, reflex mirror, pentaprism, film transport, body panels).
- `demo/sound/build_audio.py`: the 108 bpm mallet/pizzicato bed from `sampler.py`, foley from `window.EV` with `sfx.py`, voice ducking; `demo/sound/master.sh`: −11 LUFS, true peak ≤ −1 dBTP after AAC.
- `demo/render.mjs`: resumable 60 fps chunked render; `demo/build.sh`: the whole film in one command.
- `core/lib.js`: `track`/`monotone`, easing, seeded random.

Minimal example: a two-gear crank on the slab. A chrome `involute(12, 2)` pinion and an `involute(36, 2)` gear on steel shafts; turn the crank, run red crank → pinion → gear, and print the 3:1 turns on a white dial as the progress object.

## 11. Variation space

The film decides the invention, the chain of problems, the progress object, the opening and ending, the camera path, the pacing and the voice.

- **Three structures**:
  - the problem→fix chain (each fix creates the next problem; 8–12 cycles for a 2–2.5 min Short);
  - "what if it were missing": the finished object, with one part pulled out at a time to show the failure it prevents;
  - two inventions racing side by side to the same job.
- **Three openings**: a single part tumbling against the sky and landing; the problem happening by hand (a bucket hauled on a bare rope); the finished object, which falls apart back to one part.
- **Three endings**: the full-chain run, then the case closes; the progress object's payoff held ("Congratulations." printed); the camera rising to show the object where it's used.

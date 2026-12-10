# Production rules

Standing rules for every "How You Accidentally Invented X" film. Each one exists because a film broke it once. They are written for whoever builds the film, human or LLM: follow them unless the creator overrides them for a specific film.

---

## 1. Facts

- **Every part and every motion must be physically correct.** Dimensions, ratios and timing come from sources or from a calculation, never from a guess.
- **Ship a `FACTS.md` with every film.** It contains:
  - the sources, with links;
  - each on-screen part and value with its basis;
  - the voiceover's slips, kept as spoken and flagged with the truth;
  - the deliberate simplifications.
- **The picture tells the truth even when the voiceover simplifies.** For example, the grand piano voiceover says "a felt block on each wire", but the film shows the real layout: about 70 dampers, the top 18 notes bare.
- **Slow motion and exaggeration are stated.** A `SLOW MOTION` pill appears whenever time is slowed. An exaggerated vibration or motion is listed in `FACTS.md`.
- **Captions follow the meaning, not the transcript's typos.** Correct mis-heard words in the captions ("escaping" → "escapement", "petals" → "pedals") and list each correction in `FACTS.md`.
- **The order of the ladder is for teaching, not history.** Never present it as history.

## 2. The voiceover always wins

The voice must be clearly audible over everything. In the flush-toilet film the water SFX buried the voice, which is where this rule comes from.

- **Noisy SFX go on their own bus.** That means water, whooshes, rumbles, hiss and groans: noise masks speech far more than tonal sound does. On that bus:
  - dip 1–4 kHz by about 70% with a zero-phase band-pass subtract;
  - cut about −12 dB overall;
  - duck a further −16 dB under the voice envelope.
- **Duck the other buses under speech too:**
  - music about −10 dB;
  - foley about −7 dB;
  - real instrument notes (for example the piano) about −9 dB.
- **Measure before mastering**, in 20 ms frames where the voice is actually sounding, grouped into 0.5 s windows. Targets:
  - noisy SFX: median about −30 dB or lower, worst window ≤ −14 dB;
  - music: median ≤ −20 dB;
  - foley and instrument notes: median ≤ −25 dB.
- **Read the worst windows against the word timings.** The voice envelope is held for a moment after each word, so a "loud" window can fall in a sentence gap where nothing is being said. Only a loud window inside a word is a problem.
- **Drive the foley from the film's own events.** Export every needle punch, hook catch, lever snap or key strike from the page (`window.EV` → `events.json`) and place one sound per event, so the sound is locked to the picture. Example: [`tools/build_audio_events_example.py`](tools/build_audio_events_example.py), from the lockstitch sewing machine film.
- **Confirm with faster-whisper on the final mp4** ([`tools/whisper_check.py`](tools/whisper_check.py)). The transcript should match the script at ≥ 98%, and the mix should score the same as the dry voice.
- **Master:** −11 LUFS integrated, true peak ≤ −1 dBTP.
  - Measure the true peak on the **encoded AAC**, not the WAV. AAC encoding adds overshoot: the nozzle film's first master measured +0.1 dBTP after encoding.
  - Limit at about −2.9 dBFS (`alimiter=limit=0.72`), then run up to three passes of measure → gain correction → re-encode until both targets hold. The nozzle film ended at −11.2 LUFS and −2.6 dBTP.

## 3. The poster is a high-CTR thumbnail

`poster.jpg` is a designed thumbnail, never a plain still from the film.

- **Plates:** render clean plates from the film's own engine, with captions, tags and pills off (`?clean=1`) and the camera set by `--q`. Composite them in PIL.
- **Subject:** one huge, recognisable subject.
- **Hook:** a curiosity hook of 2–4 words that doesn't repeat the title. A "one simple thing → this" transformation works well. Example: "IT STARTED WITH / ONE WIRE", with an inset of the single wire and an arrow into the finished grand piano.
- **Red:** the style's single red (`#E3262B`), used for one text slab and for the ring or arrow on the key detail.
- **Type:** Inter Black/ExtraBold, white, with a dark outline.
- **Safe zones:** keep the text out of the Shorts UI, the top ~8% and the bottom ~20%.
- **Check it at feed size** (120–200 px wide) before delivering.

Example compositors: [`tools/thumb_example.py`](tools/thumb_example.py) (grand piano: "IT STARTED WITH / ONE WIRE") and [`tools/thumb_example_loop.py`](tools/thumb_example_loop.py) (lockstitch sewing machine: "IT STARTED WITH / ONE LOOP", the needle's first loop in the inset and the arrow ending on the needle).

- **The inset must read on its own.** A thread lying across a bobbin didn't say "loop"; the loop bowing out beside the needle did. Pick the frame where the hook word is literally visible.
- **The whole subject fits.** Check that nothing important (a hand wheel, a lid) is cropped at the frame edge.

## 4. On-screen text

- **Text never overflows its box and never sits on the subject, a diagram or other text.** Size every box from its measured text and reserve text lanes.
- **Key lines can appear as word-synced kinetic text:** the hook question, rule changes, the closing line. Keep it rare so it stays special.
- **Captions** are one word at a time, centred in the middle band. The machine is framed so that the caption never covers the red part.

## 5. Rendering on a small machine (8 GB Apple M1)

- **Pixel ratio 1** with post-processing `ssaa: 2`. Pixel ratio 2 × ssaa 2 allocates GBs and stalls the render.
- **One browser** feeding **one** niced, 3-thread x264 encoder, in resumable 10 s chunks (`demo/render.mjs`). Several workers, each with its own encoder, starve the compositor and lose the render.
- **The page loads once per render run.** If you fix the source mid-render, stop the render, delete the affected chunks and restart. Kept chunks are reused.
- **Check free disk space** before rendering. A 146 s film at 60 fps takes about 17–20 min. The chunks, the joined video and the master each take about 170–200 MB; delete the chunks and the unmastered video once the master is verified.
- **Check the whole film on contact sheets first** ([`tools/contact_sheet.sh`](tools/contact_sheet.sh)), then the key moments with stills at the film's own cameras. It is far cheaper than finding a bad shot in the render.

## 6. The finish: high-contrast and glossy (the EEVEE look)

The picture must look like a glossy Blender EEVEE render, like the typewriter reference: deep blacks, clipped whites, a saturated blue sky, crisp contact shadows and mirror chrome. The grand piano film came out flatter and hazier than the reference, which is where this rule comes from.

- **Targets, measured on the reference's frames:** luma std .23–.29, 5th percentile .18–.29, 95th percentile .94–1.0. Measure stills with [`tools/luma_stats.py`](tools/luma_stats.py) before rendering. A low std or a 95th percentile below .9 means flat.
- **A display-space grade after tone mapping** (a `ShaderPass` added after the composer's output pass):
  - black point .045 and white point .90, so shadows go black and highlights clip;
  - a smoothstep S-curve mixed in at .42;
  - saturation × 1.12;
  - a little vignette contrast (.1).
- **Less haze:** push fog far out (start about 9 km in a millimetre world). Keep the hemisphere fill low (.3), so shadows stay dark.
- **Harder shadows:** a small PCF radius (about 2.5); scale the key light, its shadow camera and its bias with the camera distance, so close-ups keep crisp contact shadows.
- **Mirror chrome:** chrome roughness about .07, satin .2, brushed steel .28, with the environment at full strength. Cast iron is gloss black (clearcoat 1, roughness about .16).
- **Something dark to reflect:** a mid-grey floor instead of near-white, and dark parts near the chrome. Large parts that would read as a sky-blue mirror (a slab, a bobbin case) get dark steel or gloss black instead.
- **Thread and other thin white parts:** a faint warm self-glow (emissive about .2), with less environment reflection, so they stay white against blue chrome.
- **Light every shot.** Under a plate or inside a body the key light is blocked: move the key's azimuth per shot (a camera key parameter) so the subject keeps a highlight side and a shadow side.
- **Camera:** never fly through geometry between two shots. Cut instead, with two camera keys 0.01 s apart.
- **A part hidden by its own neighbours:** draw the cover clear (glass, like a cassette cover) or lift it off for the shot as a cutaway, hidden and restored at camera cuts. List both in `FACTS.md`.
- **Nothing between the lens and the subject.** In the seat-belt film the pillar, the headrest and the strap hid the retractor in four shots. Check every close-up for blockers. If the part sits against something big, move the part (the retractor went 120 mm outboard, which is also where a real B-pillar retractor sits) or choose a cut plane that faces the camera.
- **Test stills at the full frame size** (`--size 1080x1920`). A smaller size crops the top-left of the frame instead of scaling it, and a crop looks like a camera bug.

## 7. Every film delivers

All of these go in the film's folder:
- `<film>.mp4`: 1080×1920, 60 fps, −11 LUFS;
- `poster.jpg`: the thumbnail;
- `subtitles_en.srt`: full sentences, corrected words;
- `TREATMENT.md`: structure, shot list, sound plan;
- `FACTS.md`: sources, slips, simplifications;
- `CREDITS`: every licensed asset (e.g. Salamander Grand Piano V3, CC BY 3.0);
- `build.sh`, with `LIB=` at the top: one command rebuilds everything.

**No watermark or library credit** on screen.

**Verify before delivering:**
- the Whisper check;
- no black frames;
- no watermark strings in the files;
- a contact sheet of the whole film;
- the luma stats of a few key frames against the finish targets.

## 8. Cutaways and things that flow (from the fuel-nozzle film)

When the mechanism is inside a body (valves, passages, a latch), show it as a **cutaway**: the front half of every housing removed at its mid-plane.
- **One clipping plane per group** (`renderer.localClippingEnabled = true`; `new THREE.Plane(v3(0, 0, -1), c)` keeps z ≤ c). The nozzle, the tank and the filler neck each get their own plane, so each can open at its own beat. Animating `c` sweeps the cut open or closed, as when the shell seals everything at the end.
- **Cut faces without booleans:** draw every cut solid twice, once with its normal material and once as a child mesh with `side: BackSide` and a flat `MeshBasicMaterial`. Through the cut, the inside of a wall shows as a flat section colour. Housings must be closed solids (lathe profiles wound one way, `ExtrudeGeometry`), and pipes need wall thickness.
- **Make the section colour near-black** (`#1f2328`). The dark cut edges outline every part like a technical drawing. They also supply the deep blacks the finish needs in close-ups (§6): in the nozzle film, close-up luma std went from .17–.19 to .22–.25.
- **Openings:** a pipe that joins a chamber needs a gap in the chamber wall. Use a sector lathe (`LatheGeometry(..., phiStart, phiLength)`) around the joint, or the fluid visibly passes through a wall.
- **Moving solids** inside a cut housing (rods, pins, springs) can stay whole. Parts that hold something visible (a plunger with balls in it, a diaphragm) are cut too.
- **A part that would float in front of the cut** (the third of three balls) is shown whole while it is introduced, then hidden at a camera cut.

**Fluids as particles.** Fuel, air or water through passages: instanced spheres on a path, simulated at a fixed 120 Hz from t = 0, and re-simulated from 0 whenever time goes backwards. Every chunked render then gets the same frame. See [`tools/cutaway_flow_example.js`](tools/cutaway_flow_example.js).
- **Speed comes from continuity:** v = Q / A(s). The path is resampled at 1 mm with an outer (and inner, for annuli) radius at each point. The fluid then slows in wide chambers and races through a throat by itself, at (r₁/r₂)² times the speed.
- **Upstream conveyor:** fill the supply side uniformly in volume. A particle crossing the valve seat wraps back to the start and spawns a downstream particle. The downstream side keeps draining after the valve shuts, and a particle disappears when it reaches the fluid level.
- **Slow motion** scales the simulation's time step (τ), not the keyed mechanism tracks, so the fluid drifts slowly while the parts move on their own slowed keys.
- **The sound uses the same curves:** export flow, air, overflow and slow-motion amounts at 20 Hz as one event, and drive the noisy-bus fluid sounds from them. Clunks go where the computed valve lift reaches zero.
- **Name the time-scaling in FACTS.md:** real fuel runs about 2.6 m/s in a nozzle spout and was drawn at 0.25 m/s.

## 9. No part ever passes through another (from the seat-belt film)

The client rejected a film for overlapping 3D parts: "it cannot happen". Premium means every contact is real: a pawl touches the tooth it stops and never sinks into it.

- **Tag every mesh with a solid key** (`userData.solid`, inherited from the nearest tagged parent). Thin open parts (a strap, a wire, a spring ribbon) set `userData.open`: they are tested against others, but nothing is tested against them.
- **Sweep the whole film before rendering** with [`tools/clearance_sweep.mjs`](tools/clearance_sweep.mjs). It calls the page's `window.CLEAR(t)`, built on [`tools/clearance_example.js`](tools/clearance_example.js):
  - it samples points 0.35 mm under each surface;
  - it tests each point against every other solid by ray parity (3 rays, majority vote);
  - it prints each pair with the sample count and a world position, and exits 1 if any frame fails.

  Sweep once at 1 s steps, in the background. It also flags a camera inside a part's bounds.
- **Keep the check proportionate.** Fix what a viewer could see: hits deeper than about 1 mm, or many samples. Re-check only the fixed times. Chasing single-sample, sub-millimetre hits made the seat-belt film cost about 7× the tokens of earlier films for no visible gain. Review a film with one small contact sheet and one round of fixes.
- **Allow only true joints:** a shaft in its bore, a bolt in its hole, a strap wrapped round its bar. Joint zones (a shoulder, the lumbar) drop samples within a radius. Give those centres in **world** space, or they drift away when the parent moves.
- **Solve contacts; never keyframe them:**
  - 2D outline solvers (bisection on "clear / not clear") for the pawl against the ratchet, the lever against the pendulum head, the catch against its ring;
  - a string-pull for straps, against exact signed-distance fields of the body and the seat, testing the strap's edges as well as its centre line.
- **Extrude with `bevelOffset = -bevelSize`.** A bevel otherwise pushes every wall about 0.3 mm past the 2D outline the solver used, and solved contacts overlap by twice that.
- **Gears:** give a rack backlash (about 0.25 mm) and a stub addendum (0.8 m) against a small pinion; pull the centre distance out by about 0.15 mm.
- **Straps:**
  - close the creases a strap could slip into: the bight between dummy and seat, the gap under the thighs, and the armpit (a capsule hugging the top of each upper arm). Inflate or fill these for the strap only;
  - start a lap belt from a guide polyline that lies over the hips, so the solver can't find a path between the legs;
  - cap each relaxation step (≤ 6 mm), so the string can't tunnel through a thin part;
  - a solved strap is a chain of points about 20 mm apart. Drawn as straight runs, it sags into a round body by L²/8R, 1–2 mm over a chest edge. Resample it finely, then push each point (centre and edges) back out along the field's gradient;
  - the mesh smooths the strap's width direction, which can tilt an edge into a limb. Check the edges again on the final ribbon frames and push those points out;
  - a strap that leaves a spool at an angle clips the frame's side plates. Turn it round a webbing guide bar at the frame's mouth first, as real retractors do.
- **Moving parts land on clear paths** with no overshoot (ease-out only). A bouncy landing dips a part into its neighbour.
  - Check the whole path, not just the end pose. The seat-belt film's pretensioner tube dropped from above, straight through the pinion. It now rises from below as a channel open toward the pinion.
  - Fixed wires and pipes that end on a landing part connect only once that part has arrived.
- **Scene keys can collide too:** a braking cart keyed to stop at x = 0 rolled 25 mm into the crash block. Check the end of every motion against its surroundings.


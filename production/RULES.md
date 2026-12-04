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
- **Confirm with faster-whisper on the final mp4.** The transcript should match the script at ≥ 98%.
- **Master:** −11 LUFS integrated, true peak ≤ −1 dBTP.

## 3. The poster is a high-CTR thumbnail

`poster.jpg` is a designed thumbnail, never a plain still from the film.

- **Plates:** render clean plates from the film's own engine, with captions, tags and pills off (`?clean=1`) and the camera set by `--q`. Composite them in PIL.
- **Subject:** one huge, recognisable subject.
- **Hook:** a curiosity hook of 2–4 words that doesn't repeat the title. A "one simple thing → this" transformation works well. Example: "IT STARTED WITH / ONE WIRE", with an inset of the single wire and an arrow into the finished grand piano.
- **Red:** the style's single red (`#E3262B`), used for one text slab and for the ring or arrow on the key detail.
- **Type:** Inter Black/ExtraBold, white, with a dark outline.
- **Safe zones:** keep the text out of the Shorts UI, the top ~8% and the bottom ~20%.
- **Check it at feed size** (120–200 px wide) before delivering.

Example compositor: [`tools/thumb_example.py`](tools/thumb_example.py), from the grand piano film.

## 4. On-screen text

- **Text never overflows its box and never sits on the subject, a diagram or other text.** Size every box from its measured text and reserve text lanes.
- **Key lines can appear as word-synced kinetic text:** the hook question, rule changes, the closing line. Keep it rare so it stays special.
- **Captions** are one word at a time, centred in the middle band. The machine is framed so that the caption never covers the red part.

## 5. Rendering on a small machine (8 GB Apple M1)

- **Pixel ratio 1** with post-processing `ssaa: 2`. Pixel ratio 2 × ssaa 2 allocates GBs and stalls the render.
- **One browser** feeding **one** niced, 3-thread x264 encoder, in resumable 10 s chunks (`demo/render.mjs`). Several workers, each with its own encoder, starve the compositor and lose the render.
- **The page loads once per render run.** If you fix the source mid-render, stop the render, delete the affected chunks and restart. Kept chunks are reused.
- **Check free disk space** before rendering. A 146 s film at 60 fps takes about 17–20 min.

## 6. Every film delivers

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
- a contact sheet of the whole film.

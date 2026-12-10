# Accidentally-Invented

Skills for making **"How You Accidentally Invented X"** shorts: vertical, 3D, second-person build-up explainers. A real machine is rebuilt one problem at a time, and each fix creates the next problem.

| Skill | What it's for |
|---|---|
| [`you-invented-it-script-guide.md`](you-invented-it-script-guide.md) | Writing the narration: the problem ladder, re-hooks, language and accuracy rules, output format and self-check. Give it to an LLM with a machine name. |
| [`format/BREAKDOWN.md`](format/BREAKDOWN.md) | Why the viral reference short works (hook, problem cadence, red highlight, one continuous take, progress object, pacing, loudness) and the formula to reuse. |
| [`style/chrome-inventor/`](style/chrome-inventor/STYLE.md) | The visual style. Polished chrome and matte black under a bright sky on a grid floor; the named part is the only red; one continuous camera. `STYLE.md` is the full style prompt, `CHANGES.md` records why each choice was made, and `demo/` is the complete source of the 35mm SLR film. |
| [`production/RULES.md`](production/RULES.md) | Standing production rules: sourced facts, the voiceover always audible over SFX (with measured targets), the poster as a high-CTR thumbnail, on-screen text, rendering on an 8 GB machine, the high-contrast glossy finish, the deliverables checklist, and cutaways with particle flows. |
| [`production/tools/`](production/tools/) | `thumb_example.py` and `thumb_example_loop.py`: thumbnail compositors (grand piano, lockstitch sewing machine). `build_audio_events_example.py`: score, foley driven by the film's own events, noisy-SFX bus and ducking, with measurements. `contact_sheet.sh`: whole-film contact sheets. `whisper_check.py`: the voice-clarity check. `luma_stats.py`: the finish check. `cutaway_flow_example.js`: clipping-plane cutaways with flat section faces, and fluid particles whose speed follows the passage's cross-section. `clearance_example.js` and `clearance_sweep.mjs`: the no-overlap check (no part may pass through another), run over the whole film before rendering. |

## Workflow

1. **Script.** Write the narration with the script guide. Record the voiceover and transcribe it with word timings.
2. **Treatment.** Plan the problem → fix chain, the progress object and the shot list in Chrome Inventor grammar. Research every part and write `FACTS.md` with sources.
3. **Build.** Start from `style/chrome-inventor/demo/`. Model each part at its real dimensions, drive the motion from one master clock or a physics simulation, and turn the named part red as its name is spoken.
4. **Sound.** Score bed, foley from the film's own events, real instrument samples where they fit. Follow the ducking rules and measure.
5. **Render, master, verify.** Use a chunked single-browser render, master to −11 LUFS, run Whisper on the final file, and check for black frames.
6. **Poster.** Make a designed thumbnail, not a still.

The films are rendered in three.js with the [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) film library (MIT). `demo/build.sh` expects it at `$LIB` (default `~/lemo-opuscar`).

## Films made with these skills
- How You Accidentally Invented the 35mm SLR (the style's demo)
- How You Accidentally Invented the Flush Toilet
- How You Accidentally Invented the Grand Piano
- How You Accidentally Invented the Lockstitch Sewing Machine
- How You Accidentally Invented the Auto Shut-Off Gas Pump Nozzle

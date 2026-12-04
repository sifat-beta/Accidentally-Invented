# Chrome Inventor: decisions

Made from a blank page. Technique base: Color-Coded Mechanism (`precise-mechanism`). Borrowed from: Exploded Teardown (`teardown`). "Base" is the technique base's value.

| Section | Base | Now | Why |
|---|---|---|---|
| Size / fps | 1920×1080, 24 fps | 1080×1920, 60 fps | Vertical Shorts; the reference is silky 60 fps |
| §1 / §2 Materials | soft cel, own-colour outlines, no reflections | PBR chrome, brushed steel, matte black, white, red; studio key + cool rim + sky reflections (from Teardown) | The user wants the glossy metallic sheen of the Blender typewriter |
| §2 World | warm off-white flat ground | procedural sky, endless pale grid floor, dark matte work slab | Chrome needs something to reflect; matches the reference's bright, friendly feed look |
| §3 Colour | one colour per system + one red-orange accent | chrome/black/white neutrals + one red `#E3262B` accent only | A single red directs the eye; system hues fight metal |
| §1 / §6 Camera | section cuts, explode by layer, in-object cuts | one continuous take; moves start on sentence breaks; no section cuts or explosions | The reference's continuous build-up; invented machines are built up, not opened |
| §4 Type | leader labels + bilingual subtitles bottom-left | one-word centred captions (Inter 800, white, shadow, no box) + one mono name tag when a part is named | Shorts reading habit; keeps the frame clean |
| §7 Sound | sparse mallets, real silences, −14 LUFS | continuous mallet/pluck bed, foley on every actuation, one near-silence before the final run, ≈ −11 LUFS | Competes in the Shorts feed and keeps a breath before the payoff |
| §8 Native moves | dye by system, section, explode/remove, follow the force, slow-mo contact, parameter drag, whole object cut open | red on the name; force run (from "dye" + "follow the force"); additive build-up; progress object | The reference's signature, kept truthful by the base's master clock |
| Kept | true ratios on one master clock; one thing emphasised at a time; parts arrive on real paths, never fade in | same | The user asked for the base's force-tracking and single accent |
| §2 Rendering (from the style frame) | — | Neutral tone mapping; key light ≈ 3.4 (physical units); AO off; a separate reflection environment with a dark ground and studio strips | Found while proving the look: ACES greyed the sky and the red, AO drew a grey horizon band, and a pale-only environment made chrome look like white plastic |
| §2 Rendering (from the demo film) | — | Pixel ratio 1 with `ssaa: 2`; dark materials at `envMapIntensity` ≈ 0.3; slab `#24272C` | Pixel ratio 2 × ssaa 2 stalled renders on an 8 GB machine; without the env cut, black parts went navy under the sky |
| §8 Native moves (from the demo film) | — | The progress object may be computed from the geometry (the camera's own picture rendered from the lens) | It makes every claim checkable on screen; the 35mm SLR film's image went from dim to sharp to correct by real optics |
| §9 Pitfalls (from the demo film) | — | Hold on a named part until its tag fades; fade helper outlines in close shots | Tags were pointing at parts hidden behind the body; a guide box edge cut across close-ups |

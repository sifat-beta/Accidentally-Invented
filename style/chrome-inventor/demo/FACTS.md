# Facts used in the film

Every dimension and mechanism on screen. "Standard" means a widely documented, standardised value for 35 mm (135) still cameras. "Derived" means computed from the other values in this table.

| Claim / detail on screen | Value used | Source or method |
|---|---|---|
| 135 film width | 35 mm | ISO 1007 (135 film); [Wikipedia: 135 film](https://en.wikipedia.org/wiki/135_film) |
| Frame (image) size | 36 × 24 mm | ISO 1007; same source |
| Perforations | 8 per frame, pitch 4.75 mm (KS), frame advance 38 mm | 135 film standard; same source |
| Perforation hole | 2.794 × 1.98 mm, rounded corners | Kodak Standard (KS) perforation; same source |
| Film cassette on the photographer's left, take-up spool on the right, rewind crank above the cassette, advance lever and shutter button on the right of the top plate | layout | Standard 35 mm SLR layout (e.g. Nikon F, Canon AE-1, Pentax K1000 manuals) |
| Flange focal distance (mount face → film) | 45.5 mm | Typical 35 mm SLR mount (Pentax K 45.46 mm, Canon FD 42.0, Nikon F 46.5) |
| Lens | 50 mm, f/1.8, focus 0.45 m – ∞, 6-blade iris | Typical "normal" SLR lens |
| Focus by helicoid: turning the ring moves the glass along the axis | extension Δ = f² / (s − f): 0 mm at ∞, 4.6 mm at 0.6 m | Thin-lens equation (derived) |
| Aperture ring | 1.8 · 2.8 · 4 · 5.6 · 8 · 11 · 16 | Standard full-stop f-number series |
| Distance scale (m) | ∞ · 10 · 5 · 3 · 2 · 1.5 · 1 · .7 · .6 · .5 · .45 | Typical 50 mm lens scale |
| Shutter speed dial | B · 1 · 2 · 4 · 8 · 15 · 30 · 60 · 125 · 250 · 500 · 1000 | Standard speed series (1/x s) |
| Focal-plane shutter: two opaque cloth curtains running horizontally just in front of the film; the 1st opens, the 2nd follows in the same direction and closes | horizontal, same direction | [Wikipedia: Focal-plane shutter](https://en.wikipedia.org/wiki/Focal-plane_shutter); [Nikon: history of shutter mechanisms](https://imaging.nikon.com/imaging/information/chronicle/rhnc10shut-e/index.html) |
| Curtain travel across the frame | ≈ 16 ms (real time); the film slows it and says so | Nikon S2 figure, same Nikon source |
| Reflex mirror at 45°, crossing the lens axis 21 mm in front of the film (34 mm long, from 20 mm above the axis to 4 mm below). Its top edge is at the rear, so it hinges there and flips up to lie under the focusing screen | derived | Geometry: to send forward-travelling light up, the mirror normal must point up and toward the lens, which puts the top edge toward the film. Screen height = mirror-to-film distance, so the screen is in focus |
| Focusing screen 21 mm above the axis, 36 × 24 mm | derived | Equal path length lens→mirror→screen and lens→mirror→film |
| Image on film: upside down and reversed (rotated 180°) | optics | Real image of a single lens |
| Image on the screen seen from above: upright but left–right reversed | optics | One mirror reflection of the inverted image (waist-level view) |
| Pentaprism: two reflections in its cross-section (faces 45° apart, 90° total deviation), the first face a 90° roof; out through a rear eyepiece, image upright and correct | optics | Standard roof-pentaprism viewfinder |
| Auto diaphragm: on release, the iris stops down to the set f-number, then reopens with the mirror | sequence | Standard automatic-diaphragm SLR lens behaviour |
| Advance lever: one stroke moves the film one frame (38 mm), turns the sprocket and re-cocks (resets) the shutter | mechanism | Standard 35 mm SLR |
| Release sequence | button → mirror up → (iris stops down) → 1st curtain → exposure → 2nd curtain → mirror down (instant return) | Standard SLR sequence |
| Exposure slit at 1/125 s | gap between the curtains = curtain speed × exposure time: with a ≈16 ms run across 36 mm and 8 ms exposure, the gap is half the frame (≈18 mm); every point of the film gets the same 8 ms | Derived; the slow-motion fires keep that ratio (2nd curtain starts half a travel time after the 1st) |
| Pentaprism cross-section | entry face over the screen; light rising from the screen first meets the roof (upper rear face, ridge at 22.5° to the lens axis) and is sent forward and down, then the front face (at 67.5°) sends it straight back; the two faces are 45° apart, so the pair always turns the light by 90°; exit face vertical, at the eyepiece axis 38 mm above the lens axis | Derived from the reflection law; face order checked by tracing the rays drawn on screen |
| Mirror pivot | hinge at the mirror's rear top edge (z −1, y 20.5 mm); swings 45° up to lie flat under the screen, clear of the 36 × 24 light path, and drops back (instant return) | Derived from the mirror and screen geometry above |
| Front glass sheen | faint violet/green tint on the front element | Anti-reflection coating, standard on SLR lenses |
| Pinhole exposure takes minutes | f/≈130 pinhole vs f/1.8 lens ≈ 12 stops (×5000) less light | Derived: 0.3 mm hole at 38 mm |
| Body size | ≈ 140 × 90 × 50 mm (without lens) | Typical manual 35 mm SLR |

Fictional, generic camera: no brand, logo or model name anywhere.

## How the pictures on the film, screen and eyepiece are made
They are not drawn by hand. A virtual camera sits at the lens and renders the scene; each surface then looks up that render through the real optics:
- orientation: the film sees direction −(x, y)/v (rotated 180°); the screen is that image seen via one mirror (mirrored); the eyepiece adds the prism's roof (correct);
- blur: pinhole blur = hole × (1 + v/z); lens blur = circle of confusion A·|v − v(z)|/v(z) with A = 50 mm / N and v(z) from the thin-lens equation, so near things blur when focused far and vice versa;
- brightness: proportional to (1/N)² × light; film saturates to white when overexposed (bright sun at f/1.8), and f/11 brings it back (×37 less light ≈ 5.2 stops);
- the slit exposure: each film point is exposed only while it is between the two curtains.

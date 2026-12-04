// The SLR's parts, in camera coordinates (mm). Camera faces -Z, film plane z = 0, optical axis y = 0, +x = photographer's right.
import { THREE, M, sh, extrudeX, slabXY, rrect, circlePath, latheZ, latheY, tube } from './world.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { F, PIN_Z, FLANGE, vForD } from './optics.js';

export const BODY = { x0: -70, x1: 70, y0: -32, y1: 28, z0: -38, z1: 0 };   // the pinhole box = body footprint
export const MIRROR = { piv: [-1, 20.5], rear: [-8.5, 12.5], len: 24 * Math.SQRT2, w: 34 };   // (z, y)
export const SCREEN_Y = 21;
export const GATE = { w: 36, h: 24 };
export const LEAD = 11;            // helicoid lead, mm per turn
export const FOCUS_D = 770;        // the R's front face, mm from the film plane
export const DELTA_FOCUS = vForD(FOCUS_D) - F;
export const FSTOPS = [1.8, 2.8, 4, 5.6, 8, 11, 16];
export const DISTS = [[Infinity, '∞'], [10000, '10'], [5000, '5'], [3000, '3'], [2000, '2'], [1500, '1.5'], [1000, '1'], [700, '.7'], [600, '.6'], [500, '.5'], [450, '.45']];
export const deltaOf = d => d === Infinity ? 0 : vForD(d) - F;
export const ringAngle = delta => delta / LEAD * Math.PI * 2;

// ---------- canvas helpers ----------
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------- pinhole box ----------
export function makeBox() {
  const g = new THREE.Group();
  const B = BODY, t = 2, W = B.x1 - B.x0, Hh = B.y1 - B.y0, D = B.z1 - B.z0, cy = (B.y0 + B.y1) / 2, cz = (B.z0 + B.z1) / 2;
  const mat = M.black.clone();
  const wall = (w, h, d) => sh(new THREE.Mesh(slabXY(w, h, d, .6, .3), mat));
  const left = wall(t, Hh, D); left.geometry = slabXY(D, Hh, t, .6, .3); left.rotation.y = Math.PI / 2; left.position.set(B.x0 + t / 2, cy, cz);
  const right = left.clone(); right.position.x = B.x1 - t / 2;
  const bottom = sh(new THREE.Mesh(slabXY(W, D, t, .6, .3), mat)); bottom.rotation.x = Math.PI / 2; bottom.position.set(0, B.y0 + t / 2, cz);
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, B.y1, B.z1);   // hinged at the back edge
  const lid = sh(new THREE.Mesh(slabXY(W, D, t, .6, .3), mat)); lid.rotation.x = Math.PI / 2; lid.position.set(0, -t / 2, -D / 2); lidPivot.add(lid);
  // front wall with a hole (rebuilt when the hole widens)
  const front = sh(new THREE.Mesh(undefined, mat)); front.position.set(0, cy, B.z0 + t / 2);
  let lastR = -1;
  const setHole = r => {
    r = Math.round(r * 20) / 20; if (r === lastR) return; lastR = r;
    if (front.geometry) front.geometry.dispose();
    front.geometry = slabXY(W, Hh, t, .6, .3, [circlePath(Math.max(r, .05), 0, -cy, 96)]);
  };
  setHole(.15);
  g.add(left, right, bottom, lidPivot, front);
  return { g, left, right, bottom, lid, lidPivot, front, setHole, mat };
}

// back wall = ground glass carrying the live image (film plane z = 0), with a thin black frame
export function makeBackWall(imgMat) {
  const B = BODY, W = B.x1 - B.x0, Hh = B.y1 - B.y0, cy = (B.y0 + B.y1) / 2;
  const g = new THREE.Group();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W - 4, Hh - 4), imgMat); screen.position.set(0, cy, 0);
  const frame = sh(new THREE.Mesh(slabXY(W, Hh, 2, .6, .3, [rrect(W - 4, Hh - 4, .3)]), M.black)); frame.position.set(0, cy, 1);
  g.add(screen, frame);
  return { g, screen, W: W - 4, H: Hh - 4, cy };
}

// ---------- lens element: biconvex, f = 50 mm (R1 = R2 = 50, n = 1.5), Ø 30 ----------
export function lensElement() {
  const R = 50, r = 15, sag = R - Math.sqrt(R * R - r * r), e = 1.2, prof = [];
  for (let i = 0; i <= 24; i++) { const y = r * i / 24; prof.push([y, -(e / 2 + (R - Math.sqrt(R * R - y * y)) - sag) - sag]); }
  // front surface from axis to rim, then rim, then back surface back to axis
  const pts = [];
  for (let i = 0; i <= 24; i++) { const y = r * i / 24; pts.push([y, -(e / 2 + sag - (R - Math.sqrt(R * R - y * y)))]); }
  for (let i = 24; i >= 0; i--) { const y = r * i / 24; pts.push([y, (e / 2 + sag - (R - Math.sqrt(R * R - y * y)))]); }
  const g = new THREE.Group();
  const glass = new THREE.Mesh(latheZ(pts, 96), M.glass); glass.renderOrder = 5; g.add(glass);
  const rim = sh(new THREE.Mesh(tube(15, 15.6, -e / 2 - .4, e / 2 + .4), M.chrome)); g.add(rim);
  return g;
}

// ---------- lens barrel: mount + aperture ring (fixed), helicoid sleeve, focus ring (turns), inner barrel (translates) ----------
export function makeBarrel() {
  const fixed = new THREE.Group(), ring = new THREE.Group(), inner = new THREE.Group(), apRing = new THREE.Group();
  // body mount boss (chrome bayonet) on the front wall: z -38 .. -45.5
  const mount = sh(new THREE.Mesh(tube(24, 27, -45.5, -38), M.chrome));
  // lens rear: bayonet flange + aperture ring seat, z -45.5 .. -53
  const rear = sh(new THREE.Mesh(tube(21, 27.5, -53, -45.5), M.black));
  // aperture ring z -47 .. -52.5 with f-numbers
  const apTex = canvasTex(1024, 64, (g, w, h) => {
    g.fillStyle = '#1c1e21'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a2d31'; for (let i = 0; i < 160; i++) g.fillRect(i * w / 160, 0, 2, 12);
    g.font = '600 26px PlexMono'; g.textAlign = 'center'; g.textBaseline = 'middle';
    FSTOPS.forEach((n, i) => { const a = i * 16 / 360; g.fillStyle = n === 11 ? '#f3f3f3' : '#e9e9e9'; g.fillText(String(n), a * w, 40); });
  });
  apTex.wrapS = THREE.RepeatWrapping;
  const ap = sh(new THREE.Mesh(new THREE.CylinderGeometry(29, 29, 5.5, 128, 1, true), [new THREE.MeshPhysicalMaterial({ map: apTex, roughness: .5, clearcoat: .3 })]));
  ap.rotation.x = -Math.PI / 2; ap.position.z = -49.8; apRing.add(ap);
  apRing.add(sh(new THREE.Mesh(tube(27.5, 29, -52.55, -47.05), M.black)));
  // helicoid sleeve with visible thread (fixed), z -53 .. -60
  const sleeve = sh(new THREE.Mesh(tube(22.5, 26.5, -61, -53), M.steel));
  const thread = new THREE.Group();
  { const pts = []; for (let i = 0; i <= 400; i++) { const a = i / 400 * Math.PI * 2 * 1.6; pts.push(new THREE.Vector3(26.5 * Math.cos(a), 26.5 * Math.sin(a), -53.6 - a / (Math.PI * 2) * LEAD / 3 * 1)); }
    for (let k = 0; k < 3; k++) { const c = new THREE.CatmullRomCurve3(pts.map(p => p.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), k * Math.PI * 2 / 3))); thread.add(sh(new THREE.Mesh(new THREE.TubeGeometry(c, 300, .45, 6, false), M.chrome))); } }
  // index mark on the fixed part (top)
  const idx = new THREE.Mesh(new THREE.BoxGeometry(.8, .3, 1.4), new THREE.MeshBasicMaterial({ color: '#ffffff' })); idx.position.set(0, 27.6, -46.3);
  const idx2 = idx.clone(); idx2.position.set(0, 26.6, -60.2);
  fixed.add(mount, rear, sleeve, thread, idx, idx2);
  // focus ring z -61 .. -77: knurled grip + distance scale
  const scaleTex = canvasTex(2048, 96, (g, w, h) => {
    g.fillStyle = '#1a1c1f'; g.fillRect(0, 0, w, h);
    g.font = '600 30px PlexMono'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [d, s] of DISTS) { const a = ringAngle(deltaOf(d)) / (Math.PI * 2); const u = a % 1; g.fillStyle = '#f0f0f0'; g.fillText(s, u * w, 52); g.fillRect(u * w - 1, 10, 2, 18); }
    g.fillStyle = '#e8b04a'; g.font = '600 22px PlexMono'; g.fillText('m', (ringAngle(deltaOf(450)) / (Math.PI * 2)) * w + 52, 52);
  });
  scaleTex.wrapS = THREE.RepeatWrapping;
  const knurlTex = canvasTex(1024, 64, (g, w, h) => { g.fillStyle = '#202326'; g.fillRect(0, 0, w, h); g.fillStyle = '#0d0e10'; for (let i = 0; i < 180; i++) g.fillRect(i * w / 180, 0, w / 360, h); }, true);
  knurlTex.wrapS = THREE.RepeatWrapping;
  const sc = sh(new THREE.Mesh(new THREE.CylinderGeometry(28, 28, 5, 128, 1, true), new THREE.MeshPhysicalMaterial({ map: scaleTex, roughness: .5, clearcoat: .3 })));
  sc.rotation.x = -Math.PI / 2; sc.position.z = -63.5;
  const kn = sh(new THREE.Mesh(new THREE.CylinderGeometry(31, 31, 10, 128, 1, true), new THREE.MeshPhysicalMaterial({ map: knurlTex, bumpMap: knurlTex, bumpScale: 2, roughness: .75 })));
  kn.rotation.x = -Math.PI / 2; kn.position.z = -71.5;
  ring.add(sc, kn, sh(new THREE.Mesh(tube(26.5, 28, -66, -61), M.black)), sh(new THREE.Mesh(latheZ([[26.5, -66], [31, -66.6], [31, -76.4], [26.5, -77]]), M.black)));
  // inner barrel (moves with focus): holds glass + iris; front at z = -82 (at infinity)
  inner.add(sh(new THREE.Mesh(tube(17.5, 22.4, -82, -47), M.black)));
  inner.add(sh(new THREE.Mesh(tube(17.5, 24, -84, -82), M.chrome)));   // front name ring
  const win = new THREE.Mesh(new THREE.CylinderGeometry(17.5, 17.5, 1.2, 96), new THREE.MeshPhysicalMaterial({ color: '#3a4a7a', metalness: 0, roughness: .02, transparent: true, opacity: .14, clearcoat: 1, iridescence: .9, iridescenceIOR: 1.6, envMapIntensity: 2, depthWrite: false }));
  win.rotation.x = Math.PI / 2; win.position.z = -80.5; win.renderOrder = 5; inner.add(win);
  return { fixed, ring, inner, apRing, mount };
}

// ---------- iris: 6 blades; each is the lens-shaped overlap of a pivoting disc with the barrel bore ----------
export const IRIS = { n: 6, Rp: 17, u: 14, rho: 14, bore: 14.2 };
export function makeIris() {
  const g = new THREE.Group(), blades = [];
  const mat = new THREE.MeshPhysicalMaterial({ color: '#1b1c1f', metalness: .25, roughness: .5, envMapIntensity: .4, side: THREE.DoubleSide });
  for (let i = 0; i < IRIS.n; i++) { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.position.z = -i * .12; g.add(m); blades.push(m); }
  const plate = sh(new THREE.Mesh(tube(IRIS.bore - .1, 17.5, .3, 1), M.black)); g.add(plate);
  // set opening radius r (mm)
  const set = r => {
    const C = r + IRIS.rho, cg = (C * C - IRIS.Rp ** 2 - IRIS.u ** 2) / (2 * IRIS.Rp * IRIS.u), gam = Math.acos(Math.max(-1, Math.min(1, cg)));
    blades.forEach((m, i) => {
      const a = i * Math.PI * 2 / IRIS.n, px = IRIS.Rp * Math.cos(a), py = IRIS.Rp * Math.sin(a);
      const b = a + gam, cx = px + IRIS.u * Math.cos(b), cy = py + IRIS.u * Math.sin(b);
      // region: disc(c, rho) ∩ disc(0, bore), convex: collect boundary points of both circles inside the other, sort by angle
      const pts = [], N = 72, B = IRIS.bore, rho = IRIS.rho;
      for (let k = 0; k < N; k++) { const t = k / N * Math.PI * 2, x = cx + rho * Math.cos(t), y = cy + rho * Math.sin(t); if (x * x + y * y <= B * B) pts.push([x, y]); }
      for (let k = 0; k < N * 2; k++) { const t = k / (N * 2) * Math.PI * 2, x = B * Math.cos(t), y = B * Math.sin(t); if ((x - cx) ** 2 + (y - cy) ** 2 <= rho * rho) pts.push([x, y]); }
      if (pts.length < 3) { m.visible = false; return; } m.visible = true;
      let mx = 0, my = 0; pts.forEach(p => { mx += p[0]; my += p[1]; }); mx /= pts.length; my /= pts.length;
      pts.sort((p, q) => Math.atan2(p[1] - my, p[0] - mx) - Math.atan2(q[1] - my, q[0] - mx));
      const v2 = pts.map(p => new THREE.Vector2(p[0], p[1]));
      m.geometry.dispose(); m.geometry = new THREE.ShapeGeometry(new THREE.Shape(v2));
    });
  };
  return { g, set, blades, mat };
}

// ---------- reflex mirror on its pivot ----------
export function makeMirror() {
  const pivot = new THREE.Group(); pivot.position.set(0, MIRROR.piv[1], MIRROR.piv[0]);
  const L = MIRROR.len, hw = MIRROR.w / 2, cut = 6, tip = 11;
  const s = new THREE.Shape([[-hw, 0], [hw, 0], [hw, L - cut], [tip, L], [-tip, L], [-hw, L - cut]].map(([x, y]) => new THREE.Vector2(x, y)));
  const glassG = new THREE.ExtrudeGeometry(s, { depth: .9, bevelEnabled: false }); glassG.translate(0, 0, -.9);
  const backG = new THREE.ExtrudeGeometry(s, { depth: .7, bevelEnabled: false }); backG.translate(0, 0, -1.6);
  const holder = new THREE.Group();
  const X = new THREE.Vector3(1, 0, 0), d = new THREE.Vector3(0, -1, -1).normalize(), n = new THREE.Vector3(0, 1, -1).normalize();
  holder.matrix.makeBasis(X, d, n); holder.matrix.setPosition(0, MIRROR.rear[1] - MIRROR.piv[1], MIRROR.rear[0] - MIRROR.piv[0]); holder.matrixAutoUpdate = false;
  const glass = sh(new THREE.Mesh(glassG, [M.mirror, new THREE.MeshPhysicalMaterial({ color: '#9fb4bf', roughness: .1 })]));
  const back = sh(new THREE.Mesh(backG, M.black));
  holder.add(glass, back); pivot.add(holder);
  // pivot arms + pins
  const arms = new THREE.Group();
  for (const x of [-hw - .8, hw + .8]) {
    const a = sh(new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 10.5), M.steel)); a.position.set(x, -3.5, -4.2); a.rotation.x = .78; pivot.add(a);
  }
  const pins = new THREE.Group();
  for (const x of [-21, 21]) {
    const pin = sh(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 4, 24), M.chrome)); pin.rotation.z = Math.PI / 2; pin.position.set(x * .93, MIRROR.piv[1], MIRROR.piv[0]); pins.add(pin);
    const br = sh(new THREE.Mesh(new THREE.BoxGeometry(1.6, 14, 12), M.black)); br.position.set(x, MIRROR.piv[1] - 2, MIRROR.piv[0] - 4); pins.add(br);
  }
  return { pivot, glass, pins, holder };
}
// mirror angle a (rad): 0 = down at 45°, PI/4 = up under the screen
export const mirrorRot = a => a;

// ---------- focusing screen ----------
export function makeScreen(imgMat) {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.BoxGeometry(36, 1.5, 24), new THREE.MeshPhysicalMaterial({ color: '#dfe6ea', roughness: .7, transparent: true, opacity: .5 }));
  glass.position.set(0, SCREEN_Y + .75, -21);
  const img = new THREE.Mesh(new THREE.PlaneGeometry(36, 24), imgMat); img.rotation.x = -Math.PI / 2; img.position.set(0, SCREEN_Y + 1.55, -21);
  const frame = sh(new THREE.Mesh(slabXY(44, 32, 1.6, .8, .3, [rrect(36, 24, .2)]), M.black)); frame.rotation.x = -Math.PI / 2; frame.position.set(0, SCREEN_Y + .8, -21);
  g.add(glass, img, frame);
  return { g, img };
}

// ---------- roof pentaprism ----------
// cross-section (z, y): bottom F→R at y = 25, rear exit face R→E1 vertical, roof (1st reflection) E1→T, unused face T→U, 2nd reflection U→F.
// The two reflecting faces are 45° apart: 90° total deviation (up → toward the eye).
export const PRISM = (() => {
  const c = Math.cos, s = Math.sin, d2r = Math.PI / 180;
  const R = [-8, 25], E1 = [-8, 51];
  const T = [E1[0] + 27 * c(157.5 * d2r), E1[1] + 27 * s(157.5 * d2r)];
  const U = [T[0] + 16.1 * c(225 * d2r), T[1] + 16.1 * s(225 * d2r)];
  const Fp = [U[0] + 27 * c(292.5 * d2r), U[1] + 27 * s(292.5 * d2r)];
  return { R, E1, T, U, F: Fp, hw: 19 };
})();
export function makePrism() {
  const P = PRISM, poly = [P.F, P.R, P.E1, P.T, P.U];
  const n1 = [Math.cos(67.5 * Math.PI / 180), Math.sin(67.5 * Math.PI / 180)];   // outward normal of the roof ridge line (up-rear)
  const clip = (pts, off) => {   // keep n1·(p − E1) ≤ −off
    const f = p => n1[0] * (p[0] - P.E1[0]) + n1[1] * (p[1] - P.E1[1]) + off, out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], fa = f(a), fb = f(b);
      if (fa <= 0) out.push(a);
      if ((fa < 0) !== (fb < 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  };
  const vs = [];
  for (const x of [-P.hw, 0, P.hw]) for (const [z, y] of clip(poly, Math.abs(x))) vs.push(new THREE.Vector3(x, y, z));
  const geo = new ConvexGeometry(vs);
  const g = new THREE.Group();
  const glass = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#cfe6ff', metalness: 0, roughness: .03, transparent: true, opacity: .3, clearcoat: 1, envMapIntensity: 1.8, depthWrite: false, side: THREE.DoubleSide }));
  glass.renderOrder = 6;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85 }));
  g.add(glass, edges);
  return { g, glass, edges, geo };
}

// ---------- eyepiece ----------
export const EYE = { y: 38, z0: -8, z1: 14, r: 9 };
export function makeEyepiece(imgMat) {
  const g = new THREE.Group();
  const hous = sh(new THREE.Mesh(slabXY(28, 24, EYE.z1 - EYE.z0 - 2, 3, .6, [circlePath(EYE.r, 0, 0, 64)]), M.black)); hous.position.set(0, EYE.y, (EYE.z0 + 2 + EYE.z1) / 2);
  const lens = new THREE.Mesh(latheZ([[0, -1.5], [EYE.r, -.6], [EYE.r, .6], [0, 1.5]]), M.glass); lens.position.set(0, EYE.y, 2); lens.renderOrder = 5;
  const cup = sh(new THREE.Mesh(slabXY(30, 26, 4, 5, 1, [rrect(20, 14, 3)]), M.matte)); cup.position.set(0, EYE.y, EYE.z1 + 2);
  const img = new THREE.Mesh(new THREE.PlaneGeometry(18, 12), imgMat); img.position.set(0, EYE.y, EYE.z1 + .2);
  g.add(hous, lens, cup, img);
  return { g, img };
}

// ---------- shutter: two cloth curtains on vertical drums at x = ±22, travelling toward -x ----------
export const SHUT = { xl: -22, xr: 22, zc1: -2.9, zc2: -2.3, h: 30, closedE1: 19.5, closedE2: 19, openE1: -22, endE2: -19.5 };
export function makeShutter() {
  const g = new THREE.Group();
  const clothMat1 = new THREE.MeshPhysicalMaterial({ color: '#111214', roughness: .9, sheen: .4, side: THREE.DoubleSide });
  const clothMat2 = clothMat1.clone();
  const c1 = sh(new THREE.Mesh(new THREE.PlaneGeometry(1, SHUT.h), clothMat1)); c1.position.z = SHUT.zc1;
  const c2 = sh(new THREE.Mesh(new THREE.PlaneGeometry(1, SHUT.h), clothMat2)); c2.position.z = SHUT.zc2;
  const drums = [];
  for (const x of [SHUT.xl, SHUT.xr]) {
    const d = sh(new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, SHUT.h + 4, 32), M.steel)); d.position.set(x, 0, -5); g.add(d); drums.push(d);
    for (const y of [-(SHUT.h / 2 + 2.6), SHUT.h / 2 + 2.6]) { const f = sh(new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, .8, 32), M.chrome)); f.position.set(x, y, -5); g.add(f); }
  }
  // gate (aperture plate) with the 36 × 24 frame opening
  const gate = sh(new THREE.Mesh(slabXY(44, 34, .8, .6, .2, [rrect(36, 24, .3)]), M.matte)); gate.position.z = -1.4;
  g.add(c1, c2, gate);
  // curtain 1 covers [xl, e1]; curtain 2 covers [e2, xr]
  const set = (e1, e2) => {
    const a1 = Math.max(.01, e1 - SHUT.xl); c1.scale.x = a1; c1.position.x = SHUT.xl + a1 / 2; c1.visible = a1 > .05;
    const a2 = Math.max(.01, SHUT.xr - e2); c2.scale.x = a2; c2.position.x = SHUT.xr - a2 / 2; c2.visible = a2 > .05;
  };
  return { g, c1, c2, set, gate, clothMats: [clothMat1, clothMat2], drums };
}

// ---------- shutter button with plunger ----------
export const BTN = { x: 50, z: -26, y: 30 };
export function makeButton() {
  const g = new THREE.Group(), cap = new THREE.Group();
  cap.add(sh(new THREE.Mesh(latheY([[0, 0], [4.6, 0], [5, .6], [5, 3.4], [4.4, 4.2], [0, 4.4]]), M.chrome)));
  const rod = sh(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 9, 16), M.steel)); rod.position.y = -4.5; cap.add(rod);
  const collar = sh(new THREE.Mesh(latheY([[5.4, 0], [7.2, 0], [7.2, 1.2], [5.4, 1.2]]), M.chrome));
  g.add(cap, collar); g.position.set(BTN.x, BTN.y, BTN.z); cap.position.y = 1.2;
  return { g, cap };
}

// ---------- film: one-frame piece of 135 film (38 × 35 mm) with KS perforations ----------
export function perfTexture(lenMM, pxPerMM = 24) {
  const w = Math.round(lenMM * pxPerMM), h = Math.round(35 * pxPerMM);
  return canvasTex(w, h, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#000000';
    const pw = 1.981 * pxPerMM, ph = 2.794 * pxPerMM, r = .5 * pxPerMM, e = 2.01 * pxPerMM;
    for (let k = 0; k * 4.75 < lenMM + 4.75; k++) {
      const x = (k * 4.75 + 4.75 / 2) * pxPerMM - pw / 2;
      for (const y of [e, h - e - ph]) { g.beginPath(); g.roundRect(x, y, pw, ph, r); g.fill(); }
    }
  }, false);
}
export const FILM_BASE = '#4a3a2e';

// ---------- 35 mm cassette, take-up spool, sprocket ----------
export const CAS = { x: -52, z: -6, r: 12.5, h: 44 };
export const TAKE = { x: 52, z: -6, r: 7 };
export const SPR = { x: 33, r: 38 / (2 * Math.PI) };   // 8 teeth, 38 mm circumference: one turn = one frame
export function makeCassette() {
  const g = new THREE.Group(); g.position.set(CAS.x, 0, CAS.z);
  const shell = sh(new THREE.Mesh(new THREE.CylinderGeometry(CAS.r, CAS.r, CAS.h, 64), new THREE.MeshPhysicalMaterial({ color: '#e9ecef', metalness: .9, roughness: .3 })));
  const label = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#e9ecef'; c.fillRect(0, 0, w, h); c.fillStyle = '#1e2126'; c.fillRect(0, 70, w, 116);
    c.fillStyle = '#ffffff'; c.font = '800 64px Inter'; c.textBaseline = 'middle'; c.fillText('135 · 36 EXP', 300, 128);
  });
  shell.material.map = label;
  const caps = [-1, 1].map(s => { const m = sh(new THREE.Mesh(new THREE.CylinderGeometry(CAS.r + .6, CAS.r + .6, 1.4, 64), M.chrome)); m.position.y = s * (CAS.h / 2 + .7); return m; });
  const spool = sh(new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 6, 24), M.black)); spool.position.y = CAS.h / 2 + 3.5;
  const lip = sh(new THREE.Mesh(new THREE.BoxGeometry(8, CAS.h - 4, 4), new THREE.MeshPhysicalMaterial({ color: '#2a2a2a', roughness: .9 }))); lip.position.set(CAS.r - 1.6, 0, 6 + CAS.z * 0 + 2.2);
  g.add(shell, ...caps, spool, lip);
  return { g, spool };
}
export function makeTakeup() {
  const g = new THREE.Group(); g.position.set(TAKE.x, 0, TAKE.z);
  const core = sh(new THREE.Mesh(new THREE.CylinderGeometry(TAKE.r, TAKE.r, 38, 48), M.steel));
  const fl = [-1, 1].map(s => { const m = sh(new THREE.Mesh(new THREE.CylinderGeometry(TAKE.r + 4, TAKE.r + 4, 1, 48), M.chrome)); m.position.y = s * 19.5; return m; });
  const slots = []; for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(.8, 26, 1.2), M.black); const a = k / 6 * Math.PI * 2; s.position.set(TAKE.r * Math.cos(a), 0, TAKE.r * Math.sin(a)); s.rotation.y = -a; slots.push(s); }
  const wound = new THREE.Mesh(new THREE.CylinderGeometry(TAKE.r + .6, TAKE.r + .6, 35, 48), new THREE.MeshPhysicalMaterial({ color: FILM_BASE, roughness: .4, clearcoat: .6 }));
  g.add(core, ...fl, ...slots, wound);
  const spin = new THREE.Group(); g.add(spin); spin.add(...slots);
  return { g, wound, spin };
}
export function makeSprocket() {
  const g = new THREE.Group(); g.position.set(SPR.x, 0, -SPR.r);
  const spin = new THREE.Group(); g.add(spin);
  spin.add(sh(new THREE.Mesh(new THREE.CylinderGeometry(SPR.r - .4, SPR.r - .4, 34, 48), M.steel)));
  for (const y of [-14.09, 14.09]) {
    spin.add(sh(new THREE.Mesh(new THREE.CylinderGeometry(SPR.r, SPR.r, 3.2, 48), M.chrome)).translateY(y));
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2, t = sh(new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.4, 1.6), M.chrome));
      t.position.set((SPR.r + .7) * Math.cos(a), y, (SPR.r + .7) * Math.sin(a)); t.rotation.y = -a; spin.add(t);
    }
  }
  const shaft = sh(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 48, 16), M.chrome)); g.add(shaft);
  return { g, spin };
}

// ---------- advance lever on the take-up axis ----------
export const LEV = { x: TAKE.x, z: TAKE.z, y: 30, len: 36, rest: 30 * Math.PI / 180, stroke: 135 * Math.PI / 180 };
export function makeLever() {
  const g = new THREE.Group(); g.position.set(LEV.x, LEV.y, LEV.z);
  const hub = sh(new THREE.Mesh(latheY([[0, 0], [8, 0], [8, 2.2], [6.5, 3.6], [0, 3.6]]), M.chrome)); g.add(hub);
  const arm = new THREE.Group(); arm.position.y = 2.6; g.add(arm);
  const s = new THREE.Shape(); s.moveTo(0, -4.2); s.lineTo(-LEV.len + 4, -2.4); s.quadraticCurveTo(-LEV.len - 1, -2.4, -LEV.len - 1, 0); s.quadraticCurveTo(-LEV.len - 1, 2.4, -LEV.len + 4, 2.4); s.lineTo(0, 4.2); s.lineTo(0, -4.2);
  const ag = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelThickness: .4, bevelSize: .4, bevelSegments: 2 }); ag.rotateX(-Math.PI / 2);
  const armMesh = sh(new THREE.Mesh(ag, M.chrome)); arm.add(armMesh);
  const tip = sh(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 7, 24), M.black)); tip.position.set(-LEV.len + 2, 1, 0); arm.add(tip);
  return { g, arm, armMesh, tip };
}

// ---------- the sealed body (final): leatherette shell, silver top plate with prism housing, back door, bottom plate ----------
export function makeBody() {
  const parts = {};
  const B = BODY;
  // front plate (leatherette) with mount opening
  parts.front = sh(new THREE.Mesh(slabXY(140, 58, 1.2, 4, .3, [circlePath(27.6, 0, 2, 96)]), M.leather)); parts.front.position.set(0, -2, -38.6);
  // left/right end caps (rounded)
  const capG = slabXY(48, 58, 3, 8, .8);
  parts.left = sh(new THREE.Mesh(capG, M.leather)); parts.left.rotation.y = Math.PI / 2; parts.left.position.set(-70 + 1.5, -2, -14);
  parts.right = sh(new THREE.Mesh(capG, M.leather)); parts.right.rotation.y = Math.PI / 2; parts.right.position.set(70 - 1.5, -2, -14);
  // back door
  parts.back = sh(new THREE.Mesh(slabXY(140, 58, 3, 4, .8), M.leather)); parts.back.position.set(0, -2, 9.5);
  // bottom plate (silver)
  parts.bottom = sh(new THREE.Mesh(slabXY(140, 50, 2, 6, .6), M.satin)); parts.bottom.rotation.x = Math.PI / 2; parts.bottom.position.set(0, -32, -14);
  // inner shell walls (hide the mechanism): sides of the mirror box region
  parts.shell = sh(new THREE.Mesh(new THREE.BoxGeometry(136, 54, 44), M.black)); parts.shell.position.set(0, -2, -15.5); parts.shell.visible = false;
  // top plate: flat deck y 28 .. 31 with prism housing
  const deck = sh(new THREE.Mesh(slabXY(140, 50, 3, 6, .8), M.satin)); deck.rotation.x = Math.PI / 2; deck.position.set(0, 29.5, -14);
  const P = PRISM, o = 2.6;
  const hp = [[P.F[0] - 4.5, 29], [P.U[0] - o, P.U[1] + 1], [P.T[0] - .5, P.T[1] + o], [P.E1[0] + o, P.E1[1] + 1.4], [P.E1[0] + o, 29]];
  const housing = sh(new THREE.Mesh(extrudeX(hp, 2 * P.hw + 6, 1.4), M.satin));
  // name-free front plate of the housing: a small black window strip
  const top = new THREE.Group(); top.add(deck, housing);
  parts.top = top;
  // strap lugs
  parts.lugs = new THREE.Group();
  for (const x of [-71.5, 71.5]) { const l = sh(new THREE.Mesh(new THREE.TorusGeometry(2.6, .7, 10, 24), M.chrome)); l.rotation.y = Math.PI / 2; l.position.set(x, 20, -14); parts.lugs.add(l); }
  return parts;
}

// ---------- shutter speed dial, frame counter, rewind crank ----------
export const DIAL = { x: 31, z: -22, r: 10 };
export function makeDial() {
  const g = new THREE.Group(); g.position.set(DIAL.x, 31, DIAL.z);
  const speeds = ['B', '1', '2', '4', '8', '15', '30', '60', '125', '250', '500', '1000'];
  const tex = canvasTex(512, 512, (c, w) => {
    c.fillStyle = '#1b1d20'; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ececec'; c.font = '600 34px PlexMono'; c.textAlign = 'center'; c.textBaseline = 'middle';
    speeds.forEach((s, i) => { const a = -Math.PI / 2 + (i - 8) * Math.PI * 2 / 12; c.save(); c.translate(w / 2 + 180 * Math.cos(a), w / 2 + 180 * Math.sin(a)); c.rotate(a + Math.PI / 2); c.fillStyle = s === '125' ? '#ffffff' : '#d9d9d9'; c.fillText(s, 0, 0); c.restore(); });
  });
  const top = new THREE.Mesh(new THREE.CircleGeometry(DIAL.r - .6, 64), new THREE.MeshPhysicalMaterial({ map: tex, roughness: .4, clearcoat: .5 })); top.rotation.x = -Math.PI / 2; top.position.y = 5.01;
  const knurl = canvasTex(512, 32, (c, w, h) => { c.fillStyle = '#d8dce1'; c.fillRect(0, 0, w, h); c.fillStyle = '#8d939a'; for (let i = 0; i < 90; i++) c.fillRect(i * w / 90, 0, w / 220, h); });
  knurl.wrapS = THREE.RepeatWrapping;
  const side = sh(new THREE.Mesh(new THREE.CylinderGeometry(DIAL.r, DIAL.r, 5, 96), [new THREE.MeshPhysicalMaterial({ map: knurl, metalness: 1, roughness: .3 }), M.satin, M.satin])); side.position.y = 2.5;
  const ind = new THREE.Mesh(new THREE.BoxGeometry(.8, .3, 2.6), new THREE.MeshBasicMaterial({ color: '#ffffff' })); ind.position.set(0, .3 - 1.4, DIAL.r + 1.8);
  g.add(side, top, ind);
  return g;
}
export function makeCounter() {
  const g = new THREE.Group(); g.position.set(62, 31, 6);
  const win = sh(new THREE.Mesh(latheY([[0, 0], [4.2, 0], [4.2, 1.6], [3.4, 2.2], [0, 2.2]]), M.satin)); g.add(win);
  const c = document.createElement('canvas'); c.width = c.height = 128; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), new THREE.MeshBasicMaterial({ map: tex })); face.rotation.x = -Math.PI / 2; face.position.y = 2.25; g.add(face);
  let last = null;
  const set = n => { if (n === last) return; last = n; const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.font = '700 76px PlexMono'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 64, 68); tex.needsUpdate = true; };
  set(0);
  return { g, set };
}
export function makeRewind() {
  const g = new THREE.Group(); g.position.set(CAS.x, 31, CAS.z);
  g.add(sh(new THREE.Mesh(latheY([[0, 0], [10, 0], [10, 4.5], [9.2, 5.4], [0, 5.4]]), M.chrome)));
  const crank = new THREE.Group(); crank.position.y = 5.4; g.add(crank);
  const arm = sh(new THREE.Mesh(new THREE.BoxGeometry(17, 1.4, 4.2), M.chrome)); arm.position.set(8.5, .8, 0); crank.add(arm);
  const knob = sh(new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 5.5, 20), M.black)); knob.position.set(15.5, 3.6, 0); crank.add(knob);
  const shaft = sh(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 30, 16), M.steel)); shaft.position.y = -15; g.add(shaft);
  return { g, crank };
}

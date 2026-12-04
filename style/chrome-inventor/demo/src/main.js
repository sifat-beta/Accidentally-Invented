// How You Accidentally Invented the 35mm SLR — Chrome Inventor. render(t) is deterministic. Units: mm. Camera faces -Z; film plane z = 0.
import { THREE, W, H, Q, FLOOR_Y, renderer, scene, camera, post, key, rim, topL, M, sh, extrudeX, slabXY, rrect } from './world.js';
import { clamp, lerp, seg, ss, eio, eo, ei, back, spring, track, TAU } from '/core/lib.js';
import { F, PIN_Z, makeRT, renderView, imageMaterial, setMap, vOf, vForD } from './optics.js';
import * as P from './parts.js';

const WORDS = await (await fetch('voice/words.json')).json();
// ?t0=&dur= render a window of the film (chunked rendering); the full film is 141 s
const T0 = +(Q.get('t0') || 0);
window.DUR = Q.has('dur') ? +Q.get('dur') : 141;

// ======================================================================
// timeline (seconds; from the voiceover's word times)
// ======================================================================
const TL = {
  lidOpen: [9.1, 9.7], filmDrop: [10.0, 10.6], tapes: [10.6, 11.1], lidClose: [11.2, 11.7],
  move1: [7.0, 8.5], move2: [12.7, 13.7], cap1: 11.82,
  pinRed: [16.5, 17.7],
  widen: [25.3, 26.2], glass: [26.4, 27.1], cap2: 30.2, lensRed: [32.3, 33.3],
  fixed: [37.9, 38.6], ring: [38.8, 39.5], focusRed: [44.6, 45.6],
  sun: [46.8, 47.8], cap3: 48.6,
  blades: [51.8, 52.6], apRing: [52.2, 52.8], pinch: [53.8, 54.9], cap4: 55.1, apRed: [56.6, 57.4],
  lift: [57.4, 58.6], fog: [60.2, 61.6],
  curt: [63.0, 63.9], swapOut: [63.9, 64.3], swapIn: [64.3, 64.7], button: [65.4, 65.9],
  shutRed: [70.6, 71.5],
  irisOpen: [74.6, 75.0], mirror: [75.0, 75.9], screen: [77.4, 78.0], mirRed: [75.5, 76.5],
  prism: [91.5, 92.4], eyep: [95.9, 96.5], prismRed: [98.1, 99.1],
  slrLens: [99.6, 100.6], slrMirror: [100.7, 101.7], slrBoth: [102.0, 104.6],
  pieceOut: [106.2, 106.9], cas: [108.0, 108.6], strip: [108.9, 109.7], take: [110.0, 110.6], spr: [110.2, 110.8],
  lever: [111.3, 111.9], stroke: [112.1, 114.0], ret: [114.0, 114.5], levRed: [115.7, 116.4],
  flick: [125.2, 125.55], flickRet: [125.55, 125.8],
  front: [128.0, 128.6], caps: [128.4, 129.0], backDoor: [128.8, 129.4], bottom: [129.2, 129.8],
  top: [130.2, 131.0], lugs: [130.8, 131.3], btnPop: [131.7, 132.1], crank: [132.3, 132.9], heroTag: 136.3,
};
// shutter fires: ts1 = curtain 1 starts; D1 = curtain travel (screen seconds); ts2 = curtain 2 starts
const V = d => 41.5 / d;
const FIRES = [
  { ts1: 66.3, D: 1.2, ts2: 66.9 },
  { ts1: 80.0, D: .5, ts2: 80.25 },
  { ts1: 83.86, D: .05, ts2: 83.9 },
  { ts1: 86.0, D: .05, ts2: 86.04 },
  { ts1: 119.7, D: 1.8, ts2: 120.6 },
  { ts1: 126.15, D: .05, ts2: 126.19 },
];
const COCKS = [[74.3, 74.6], [82.3, 82.6], [84.6, 84.9], [112.1, 114.0], [125.2, 125.55]];
// mirror up/down: [upStart, upEnd, downStart, downEnd]
const MIRR = [[79.3, 79.75, 81.2, 81.6], [83.8, 83.84, 84.08, 84.12], [85.95, 85.99, 86.25, 86.29], [118.4, 118.95, 123.7, 124.3], [126.1, 126.14, 126.3, 126.34]];
const PRESS = [[66.05, 68.4], [78.85, 81.7], [83.75, 84.15], [85.9, 86.32], [117.6, 124.4], [126.06, 126.36]];

// ======================================================================
// world: plinth, subject (white R) and a far striped tower
// ======================================================================
const rig = new THREE.Group(); scene.add(rig);
{
  const pl = sh(new THREE.Mesh(slabXY(300, 230, 118, 14, 3), M.slab)); pl.rotation.x = Math.PI / 2; pl.position.set(0, -32 - 59, -30); scene.add(pl); window._plinth = pl;
}
const subject = new THREE.Group(); scene.add(subject);
{
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(0, 300); s.lineTo(130, 300); s.absarc(130, 220, 80, Math.PI / 2, -Math.PI / 2, true); s.lineTo(222, 0); s.lineTo(148, 0); s.lineTo(78, 140); s.lineTo(62, 140); s.lineTo(62, 0); s.lineTo(0, 0);
  const hole = new THREE.Path(); hole.moveTo(62, 192); hole.lineTo(62, 248); hole.lineTo(126, 248); hole.absarc(126, 220, 28, Math.PI / 2, -Math.PI / 2, true); hole.lineTo(62, 192); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: 56, bevelEnabled: true, bevelThickness: 3, bevelSize: 3, bevelSegments: 3, curveSegments: 24 });
  g.translate(-111, -150, -831);
  subject.add(sh(new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: '#f6f6f3', roughness: .45, clearcoat: .3 }))));
  // tower: dark/white bands
  const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f4f4f2' : '#2a2f36'; x.fillRect(0, i * 32, 8, 32); }
  const tt = new THREE.CanvasTexture(c); tt.colorSpace = THREE.SRGBColorSpace;
  const tw = sh(new THREE.Mesh(new THREE.CylinderGeometry(95, 130, 1500, 48), new THREE.MeshPhysicalMaterial({ map: tt, roughness: .6 }))); tw.position.set(600, FLOOR_Y + 750, -5000); subject.add(tw);
  const cap = sh(new THREE.Mesh(new THREE.ConeGeometry(120, 160, 48), new THREE.MeshPhysicalMaterial({ color: '#2a2f36', roughness: .5 }))); cap.position.set(600, FLOOR_Y + 1580, -5000); subject.add(cap);
}
const TOWER_TOP = new THREE.Vector3(600, FLOOR_Y + 1500, -5000);
const R_TOP = new THREE.Vector3(0, 150, -772);

// ======================================================================
// parts
// ======================================================================
const imgWall = imageMaterial({ base: '#050505' });
const imgPiece = imageMaterial({ base: P.FILM_BASE });
const imgPiece2 = imageMaterial({ base: P.FILM_BASE });
const imgScreen = imageMaterial({ base: '#0a0b0c' });
const imgEye = imageMaterial({ base: '#000000' });
const imgFrames = [imageMaterial({ base: P.FILM_BASE }), imageMaterial({ base: P.FILM_BASE })];

const box = P.makeBox(); rig.add(box.g);
const wall = P.makeBackWall(imgWall); rig.add(wall.g);
setMap(imgWall, wall.W, 0, -wall.W / 2, 0, wall.H, wall.cy - wall.H / 2);

// film piece (inside copy + behind copy), tape strips, pressure plate
const perfPiece = P.perfTexture(38);
const piece = new THREE.Group(); rig.add(piece);
const pieceIn = new THREE.Mesh(new THREE.PlaneGeometry(38, 35), imgPiece); pieceIn.position.z = -.35; piece.add(pieceIn);
const pieceOut = new THREE.Mesh(new THREE.PlaneGeometry(38, 35), imgPiece2); pieceOut.position.z = .2; piece.add(pieceOut);
for (const m of [imgPiece, imgPiece2]) { setMap(m, 38, 0, -19, 0, 35, -17.5); m.uniforms.tPerf.value = perfPiece; m.uniforms.usePerf.value = 1; }
const tapes = [];
for (const y of [17.5, -17.5]) { const tp = new THREE.Mesh(new THREE.BoxGeometry(30, 7, .15), new THREE.MeshPhysicalMaterial({ color: '#f3f0e6', roughness: .5, transparent: true, opacity: .7 })); tp.position.set(0, y, -.5); piece.add(tp); tapes.push(tp); }
const pplate = new THREE.Group();

// lens glass, barrel, iris
const glass = P.lensElement(); rig.add(glass);
const barrel = P.makeBarrel(); rig.add(barrel.fixed, barrel.ring, barrel.inner, barrel.apRing);
const iris = P.makeIris(); rig.add(iris.g);

// shutter, button, mirror, screen, prism, eyepiece
const shut = P.makeShutter(); rig.add(shut.g);
const btn = P.makeButton(); rig.add(btn.g);
const mir = P.makeMirror(); rig.add(mir.pivot, mir.pins);
const scr = P.makeScreen(imgScreen); rig.add(scr.g);
setMap(imgScreen, 36, 0, -18, 0, -24, 12);   // screen (x, z) shows film (x, y = z + 21): upright from above, left-right reversed
const prism = P.makePrism(); rig.add(prism.g);
const eye = P.makeEyepiece(imgEye); rig.add(eye.g);
setMap(imgEye, -36, 0, 18, 0, -24, 12);       // eyepiece shows the scene the right way round

// film transport
const cas = P.makeCassette(); rig.add(cas.g);
const take = P.makeTakeup(); rig.add(take.g);
const spr = P.makeSprocket(); rig.add(spr.g);
const STRIP = { x0: -40, x1: 52 };
const perfStrip = P.perfTexture(38); perfStrip.wrapS = THREE.RepeatWrapping;
const stripMat = new THREE.MeshPhysicalMaterial({ color: P.FILM_BASE, roughness: .35, clearcoat: .6, alphaMap: perfStrip, alphaTest: .5, side: THREE.DoubleSide });
perfStrip.repeat.set((STRIP.x1 - STRIP.x0) / 38, 1);
const strip = new THREE.Mesh(new THREE.PlaneGeometry(1, 35), stripMat); rig.add(strip);
const frames = imgFrames.map(m => { const q = new THREE.Group(); for (const z of [-.06, .06]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(36, 24), m); p.position.z = z; q.add(p); } setMap(m, 36, 0, -18, 0, 24, -12); rig.add(q); return q; });
const lever = P.makeLever(); rig.add(lever.g);

// body (final)
const body = P.makeBody(); for (const k of ['front', 'left', 'right', 'back', 'bottom', 'top', 'lugs']) rig.add(body[k]);
const dial = P.makeDial(); rig.add(dial);
const counter = P.makeCounter(); rig.add(counter.g);
const rew = P.makeRewind(); rig.add(rew.g);

// ghost outline of the body (after the box walls lift away)
const ghost = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(140, 60, 38)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, depthWrite: false }));
ghost.position.set(0, -2, -19); rig.add(ghost);

// light at the pinhole
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,250,235,1)'); r.addColorStop(.25, 'rgba(255,240,210,.5)'); r.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t; })(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
glow.position.set(0, 0, PIN_Z - 2.2); rig.add(glow);

// ======================================================================
// light rays: additive cylinders from a pool
// ======================================================================
const rayMat = new THREE.MeshBasicMaterial({ color: '#FFD98A', transparent: true, depthWrite: false, opacity: 1, toneMapped: false });
const rayGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
const rayPool = []; let rayUsed = 0;
const rayGroup = new THREE.Group(); scene.add(rayGroup);
function seg3(a, b, r, op) {
  let m = rayPool[rayUsed++];
  if (!m) { m = new THREE.Mesh(rayGeo, rayMat.clone()); m.renderOrder = 10; rayGroup.add(m); rayPool.push(m); }
  const d = b.clone().sub(a), L = d.length(); if (L < 1e-3) { m.visible = false; return; }
  m.visible = true; m.position.copy(a).add(b).multiplyScalar(.5); m.scale.set(r, L, r); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.material.opacity = op;
}
let RAYK = 1;
const poly = (pts, r, op) => { for (let i = 0; i + 1 < pts.length; i++) seg3(pts[i], pts[i + 1], r * RAYK, op); };

// ======================================================================
// helpers: landing, accent red
// ======================================================================
const BASE = new Map();
const base = o => { if (!BASE.has(o)) BASE.set(o, o.position.clone()); return BASE.get(o); };
[box.left, box.right, box.lidPivot, wall.g, pplate].forEach(base);
// visible from t0; arrives from offset `off` (mm) with a soft overshoot
function land(o, t, [t0, t1], off = [0, 60, 0], s = 1.1) {
  const b = base(o); const p = seg(t, t0, t1);
  o.visible = t >= t0; if (!o.visible) return 0;
  const e = back(p, s), k = 1 - e;
  o.position.set(b.x + off[0] * k, b.y + off[1] * k, b.z + off[2] * k);
  return p;
}
const ORIG = new Map();
function redify(o) { o.traverse(m => { if (m.isMesh && !ORIG.has(m) && !m.material.isShaderMaterial) { const arr = Array.isArray(m.material); const mats = arr ? m.material.map(x => x.clone()) : m.material.clone(); m.material = mats; ORIG.set(m, (arr ? mats : [mats]).map(x => ({ c: x.color ? x.color.clone() : null, e: x.emissive ? x.emissive.clone() : null, ei: x.emissiveIntensity, met: x.metalness, rough: x.roughness, op: x.opacity }))); } }); }
const RED = new THREE.Color(M.red.color), REDE = new THREE.Color('#E3262B');
function setRed(o, a) {
  o.traverse(m => {
    if (!m.isMesh || !ORIG.has(m)) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach((x, i) => { const O = ORIG.get(m)[i]; if (!O || !O.c) return;
      x.color.copy(O.c).lerp(RED, a); if (x.emissive) { x.emissive.copy(O.e).lerp(REDE, a); x.emissiveIntensity = lerp(O.ei ?? 0, .14, a); }
      if (x.metalness !== undefined) { x.metalness = lerp(O.met, .1, a); x.roughness = lerp(O.rough, .35, a); }
      if (x.transparent && O.op !== undefined) x.opacity = lerp(O.op, Math.max(O.op, .75), a);
      if (x.map && a > 0) { x.userData.map = x.userData.map || x.map; } });
  });
}
const redEnv = (t, a, b) => Math.min(ss(seg(t, a - .12, a + .12)), 1 - ss(seg(t, b - .2, b + .1)));
const ACCENT = [];
const accent = (o, ...wins) => { redify(o); ACCENT.push({ o, wins }); };
accent(box.g, TL.pinRed); accent(wall.g, TL.pinRed);
accent(glass, TL.lensRed, TL.slrLens, TL.slrBoth, [117.6, 118.2]);
accent(barrel.ring, TL.focusRed);
accent(iris.g, TL.apRed, [118.4, 119.0]);
accent(shut.g, TL.shutRed);
accent(mir.pivot, TL.mirRed, TL.slrMirror, TL.slrBoth, [118.4, 119.4], [123.7, 124.6]);
accent(prism.g, TL.prismRed);
accent(lever.g, TL.levRed, [125.2, 125.9]);
accent(btn.g, [65.6, 66.4], [117.4, 118.1], TL.btnPop);
redify(shut.c1); redify(shut.c2);
redify(rew.g); ACCENT.push({ o: rew.g, wins: [[132.4, 133.4]] });
ACCENT.push({ o: body.top, wins: [[130.4, 131.4]] }); redify(body.top);

// ======================================================================
// mechanism state at time t
// ======================================================================
function shutterAt(t) {   // returns {e1, e2}
  let e1 = P.SHUT.closedE1, e2 = P.SHUT.closedE2;   // cocked
  const ev = [];
  FIRES.forEach(f => ev.push({ t: f.ts1, k: 'f', f }));
  COCKS.forEach(c => ev.push({ t: c[0], k: 'c', c }));
  ev.sort((a, b) => a.t - b.t);
  for (const e of ev) {
    if (t < e.t) break;
    if (e.k === 'f') {
      const v = V(e.f.D);
      e1 = Math.max(P.SHUT.openE1, P.SHUT.closedE1 - v * (t - e.f.ts1));
      e2 = t < e.f.ts2 ? P.SHUT.closedE2 : Math.max(P.SHUT.endE2, P.SHUT.closedE2 - v * (t - e.f.ts2));
    } else {
      const p = eio(seg(t, e.c[0], e.c[1]));
      e1 = lerp(P.SHUT.openE1, P.SHUT.closedE1, p); e2 = lerp(P.SHUT.endE2, P.SHUT.closedE2, Math.max(0, p * 1.03 - .03));
    }
  }
  return { e1, e2 };
}
function mirrorAt(t) {   // 0 = down (45°), 1 = up
  for (const [a, b, c, d] of MIRR) {
    if (t >= a && t < c) return ei(seg(t, a, b)) * (t < b ? 1 : 1);
    if (t >= c && t < d + .5) { const p = seg(t, c, d); return p < 1 ? 1 - ei(p) : Math.max(0, .035 * Math.exp(-(t - d) * 18) * Math.sin((t - d) * 70)); }
  }
  return 0;
}
function pressAt(t) { for (const [a, b] of PRESS) if (t >= a && t < b + .15) return Math.min(ss(seg(t, a, a + .06)), 1 - ss(seg(t, b, b + .15))); return 0; }
// focus: helicoid extension Δ (mm)
const DF = P.DELTA_FOCUS;
const focusTrack = track([[0, [0]], [39.9, [0]], [40.9, [6.0]], [41.9, [1.6]], [42.75, [DF]], [200, [DF]]]);
function deltaAt(t) { return t < 39.9 ? 0 : t > 42.75 ? DF : focusTrack(t)[0]; }
// f-number
function fnumAt(t) {
  if (t < TL.pinch[0]) return 1.8;
  if (t < TL.irisOpen[0]) { const p = eio(seg(t, TL.pinch[0], TL.pinch[1])); return 1.8 * Math.pow(11 / 1.8, p); }
  let N = 11 * Math.pow(1.8 / 11, eio(seg(t, TL.irisOpen[0], TL.irisOpen[1])));
  for (const [a, b, c, d] of MIRR) {   // automatic diaphragm: stops down with the mirror, reopens after it
    if (t >= a && t < d + .4) { const k = Math.min(eio(seg(t, a, lerp(a, b, .8))), 1 - eio(seg(t, d, d + Math.max(.04, (d - c))))); N = 1.8 * Math.pow(11 / 1.8, k); }
  }
  return N;
}
const lightAt = t => lerp(1, 37, ss(seg(t, TL.sun[0], TL.sun[1])));
const holeAt = t => lerp(.15, 21.5, eio(seg(t, TL.widen[0], TL.widen[1])));
const pinMode = t => t < TL.glass[0] + .3;
const lensZ = t => -(F + deltaAt(t));

// rig pose (box moved by hand)
function rigPose(t) {
  let x = 0, ry = 0;
  for (const [a, b] of [TL.move1, TL.move2]) { const p = seg(t, a, b); const k = Math.sin(Math.PI * eio(p)); x += 46 * k; ry += .38 * k; }
  return { x, ry };
}
const homeMatrix = new THREE.Matrix4();

// captures on the one-frame film piece: what it shows at time t
function pieceAt(t) {
  const c = { show: 0, fog: 0, cap: null, slit: null, gate: 0 };
  const caps = [
    { t: TL.cap1, ramp: .8, pin: true, zL: PIN_Z, N: 127, smear: [2.4, -1.3], gain: .3 },
    { t: TL.cap2, ramp: .3, pin: false, zL: -F, N: 1.8, gain: 1 },
    { t: 42.75, ramp: .3, pin: false, zL: -(F + DF), N: 1.8, gain: 1 },
    { t: TL.cap3, ramp: .4, pin: false, zL: -(F + DF), N: 1.8, gain: 37 },
    { t: TL.cap4, ramp: .35, pin: false, zL: -(F + DF), N: 11, gain: .99 },
  ];
  for (const k of caps) if (t >= k.t - k.ramp * .2) { c.cap = k; c.show = ss(seg(t, k.t - k.ramp * .2, k.t + k.ramp)); }
  if (t >= TL.fog[0]) c.fog = ss(seg(t, TL.fog[0], TL.fog[1]));
  if (t >= TL.swapIn[0]) { c.fog = 0; c.cap = { pin: false, zL: -(F + DF), N: 11, gain: .99 }; c.show = 1; c.gate = 1; c.slit = FIRES[0]; }
  return c;
}

// ======================================================================
// render targets
// ======================================================================
const rtWide = makeRT(1100, 500), rtNarrow = makeRT(900, 720), rtFrozen = makeRT(900, 720);
const hideForRT = [rig, rayGroup, window._plinth];
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
function lensWorldMatrix(pose, zLens) {
  tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), pose.ry);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(pose.x, 0, 0), tmpQ, ONE);
  return m.multiply(new THREE.Matrix4().makeTranslation(0, 0, zLens));
}
function bindImage(mat, rt, tanX, tanY, o) {
  const u = mat.uniforms;
  u.tImg.value = rt.texture; u.tDep.value = rt.depthTexture; u.near.value = 20; u.far.value = 60000;
  u.tanE.value.set(tanX, tanY);
  u.vF.value = o.vF; u.A.value = o.pin ? 0 : F / o.N; u.pin.value = .3; u.gain.value = o.gain;
  u.smear.value.set(...(o.smear || [0, 0]));
}

// ======================================================================
// camera keys: [t, eye xyz, target xyz, fov, shift]  (shift: fraction of H the target sits above centre)
// ======================================================================
// orbit keys: [t, azimuth° (0 = behind the camera, 90 = its right side, 180 = in front), elevation°, distance mm, target xyz, fov, shift]
const CAMK = [
  [0.0, -165, 6, 75, [0, 0, -38], 24, .10],
  [1.9, -150, 16, 460, [0, 0, -30], 30, .10],
  [2.6, -110, 28, 600, [0, 0, -120], 30, .10],
  [3.4, -60, 20, 440, [0, 0, -60], 30, .12],
  [4.6, -12, 8, 330, [0, -2, 0], 26, .20],
  [8.4, -10, 8, 330, [0, -2, 0], 26, .20],
  [9.3, -12, 48, 400, [0, -6, -16], 30, .14],
  [11.6, -12, 48, 400, [0, -6, -16], 30, .14],
  [12.3, -8, 8, 320, [0, -2, 0], 26, .20],
  [13.8, -8, 8, 320, [0, -2, 0], 26, .20],
  [17.6, -130, 22, 560, [0, 0, -20], 30, .12],
  [19.6, -150, 15, 460, [0, 0, -30], 30, .12],
  [20.6, -20, 6, 200, [0, -2, 0], 26, .20],
  [24.8, -14, 6, 190, [0, -2, 0], 26, .20],
  [25.8, 150, 14, 360, [0, 0, -45], 28, .12],
  [28.6, 150, 14, 340, [0, 0, -45], 28, .12],
  [29.6, 10, 8, 330, [0, -2, 0], 26, .20],
  [31.3, 10, 8, 330, [0, -2, 0], 26, .20],
  [32.0, 120, 20, 460, [0, 0, -35], 30, .12],
  [34.0, 114, 20, 445, [0, 0, -35], 30, .12],
  [34.8, 8, 7, 300, [0, -2, 0], 26, .20],
  [37.2, 8, 7, 300, [0, -2, 0], 26, .20],
  [38.2, 140, 18, 340, [0, 0, -60], 28, .12],
  [42.6, 145, 16, 290, [0, 2, -62], 26, .12],
  [43.0, 8, 6, 300, [0, -2, 0], 26, .20],
  [43.9, 8, 6, 300, [0, -2, 0], 26, .20],
  [44.4, 130, 22, 360, [0, 0, -55], 28, .12],
  [46.2, 126, 21, 345, [0, 0, -55], 28, .12],
  [46.9, 10, 8, 320, [0, -2, 0], 26, .20],
  [49.3, 10, 8, 320, [0, -2, 0], 26, .20],
  [50.2, 172, 4, 190, [0, 0, -70], 24, .12],
  [57.0, 174, 4, 170, [0, 0, -66], 22, .12],
  [58.4, 40, 30, 640, [0, 0, -20], 30, .12],
  [59.6, 155, 48, 300, [0, 2, -4], 28, .14],
  [64.8, 155, 46, 270, [0, 2, -4], 26, .14],
  [74.2, 155, 46, 280, [0, 2, -4], 26, .14],
  [75.2, 110, 8, 260, [0, 6, -22], 28, .14],
  [84.6, 112, 10, 250, [0, 8, -22], 28, .14],
  [85.4, 0, 84, 180, [0, 22, -21], 26, .18],
  [90.0, 0, 84, 180, [0, 22, -21], 26, .18],
  [91.4, 60, 30, 340, [0, 34, -22], 28, .12],
  [92.8, 105, 8, 300, [0, 38, -22], 28, .12],
  [95.6, 100, 8, 300, [0, 36, -14], 28, .12],
  [96.6, 0, 5, 200, [0, 36, 8], 26, .14],
  [98.6, 0, 5, 210, [0, 36, 8], 26, .14],
  [99.6, 125, 22, 600, [0, 6, -30], 30, .12],
  [104.8, 132, 22, 620, [0, 6, -30], 30, .12],
  [105.8, 30, 28, 460, [0, 0, -6], 30, .12],
  [107.6, 20, 40, 450, [4, 6, -8], 30, .12],
  [116.4, 25, 42, 470, [8, 6, -8], 30, .12],
  [117.3, 60, 38, 300, [36, 24, -22], 28, .12],
  [118.3, 110, 10, 270, [0, 6, -22], 28, .14],
  [119.6, 120, 6, 250, [0, 2, -4], 26, .14],
  [122.6, 118, 6, 245, [0, 2, -4], 26, .14],
  [123.6, 110, 10, 270, [0, 6, -22], 28, .14],
  [124.8, 30, 45, 330, [30, 18, -6], 28, .12],
  [126.6, 30, 45, 340, [30, 18, -6], 28, .12],
  [127.6, 120, 22, 640, [0, 6, -24], 30, .12],
  [133.0, -140, 22, 640, [0, 10, -24], 30, .12],
  [135.0, -150, 14, 470, [0, 10, -30], 30, .12],
  [141.0, 160, 12, 440, [0, 10, -30], 30, .12],
];
{ let prev = CAMK[0][1]; for (const k of CAMK) { k[1] = prev + ((((k[1] - prev) % 360) + 540) % 360 - 180); prev = k[1]; } }
const camTrack = track(CAMK.map(([t, az, el, d, g, f, s]) => [t, [az, el, d, ...g, f, s]]));

// ======================================================================
// pose everything
// ======================================================================
const textsOut = [];
let STATE = {};
function pose(t) {
  rayUsed = 0;
  const rp = rigPose(t); rig.position.set(rp.x, 0, 0); rig.rotation.y = rp.ry;

  // --- box ---
  const liftP = seg(t, TL.lift[0], TL.lift[1]);
  box.g.visible = true;
  const lp = eio(liftP);
  box.left.position.set(base(box.left).x - 160 * lp, base(box.left).y + 60 * lp, base(box.left).z); box.left.visible = liftP < 1;
  box.right.position.set(base(box.right).x + 160 * lp, base(box.right).y + 60 * lp, base(box.right).z); box.right.visible = liftP < 1;
  box.lidPivot.position.set(0, base(box.lidPivot).y + 160 * lp, base(box.lidPivot).z); box.lidPivot.visible = liftP < 1;
  box.lidPivot.rotation.x = 1.85 * Math.min(eio(seg(t, ...TL.lidOpen)), 1 - eio(seg(t, ...TL.lidClose)));
  wall.g.position.set(0, base(wall.g).y + 60 * lp, base(wall.g).z + 120 * lp); wall.g.visible = liftP < 1;
  box.setHole(holeAt(t));
  // front wall + bottom stay until the body seals over them
  base(box.front); box.front.position.set(0, base(box.front).y + 70 * lp, base(box.front).z - 160 * lp); box.front.visible = liftP < 1; box.bottom.visible = t < TL.bottom[1];
  // pinhole glow
  glow.visible = t < TL.widen[1]; glow.scale.setScalar(lerp(2.2, 4, ss(seg(t, 0, 2))) * (1 - ss(seg(t, TL.widen[0], TL.widen[1]))));
  glow.material.opacity = .9;

  // --- film piece ---
  const pc = pieceAt(t);
  let py = 0;
  if (t < TL.filmDrop[1]) py = 70 * (1 - back(seg(t, ...TL.filmDrop), 1.05));
  if (t >= TL.swapOut[0] && t < TL.swapIn[0]) py = 70 * ei(seg(t, ...TL.swapOut));
  if (t >= TL.swapIn[0]) py = -70 * (1 - eo(seg(t, ...TL.swapIn)));
  if (t >= TL.pieceOut[0]) py = 90 * ei(seg(t, ...TL.pieceOut));
  piece.position.set(0, py, 0); piece.visible = t >= TL.filmDrop[0] && t < TL.pieceOut[1];
  tapes.forEach((tp, i) => { const p = seg(t, TL.tapes[0] + i * .25, TL.tapes[0] + i * .25 + .25); tp.visible = p > 0 && t < TL.swapOut[0]; tp.scale.set(Math.max(.01, eo(p)), 1, 1); });
  pieceOut.visible = true;

  // --- lens ---
  const zL = lensZ(t);
  glass.visible = t >= TL.glass[0];
  if (glass.visible) { const p = seg(t, ...TL.glass); glass.position.set(0, 70 * (1 - back(p, 1.0)), zL); }
  const fp = land(barrel.fixed, t, TL.fixed, [0, 0, -90]);
  land(barrel.ring, t, TL.ring, [0, 0, -110]); land(barrel.inner, t, TL.ring, [0, 0, -110]);
  barrel.inner.position.z += -deltaAt(t);
  barrel.ring.rotation.z = P.ringAngle(deltaAt(t));
  land(barrel.apRing, t, TL.apRing, [0, 0, -80]);
  const N = fnumAt(t);
  barrel.apRing.rotation.z = (16 * Math.PI / 180) * clamp(Math.log2(N / 1.8) / Math.log2(11 / 1.8) * 5, 0, 5) * (t < TL.irisOpen[0] ? 1 : 1) ;
  if (t >= TL.irisOpen[0]) barrel.apRing.rotation.z = 5 * 16 * Math.PI / 180;   // ring stays set at f/11; the diaphragm opens for viewing
  iris.g.visible = t >= TL.blades[0];
  if (iris.g.visible) {
    const p = eo(seg(t, ...TL.blades));
    iris.g.position.set(0, 0, zL - 3.2); iris.g.scale.setScalar(1);
    iris.set(lerp(30, F / N / 2, p));
  }

  // --- shutter + button ---
  land(shut.g, t, TL.curt, [0, 70, 0]);
  const sa = shutterAt(t); shut.set(sa.e1, sa.e2);
  if (t < TL.curt[1]) shut.set(lerp(P.SHUT.xl + .1, P.SHUT.closedE1, eo(seg(t, TL.curt[0] + .2, TL.curt[1]))), P.SHUT.closedE2);
  land(btn.g, t, TL.button, [0, 50, 0]); btn.cap.position.y = 1.2 - 1.3 * pressAt(t);

  // --- mirror, screen, prism, eyepiece ---
  const mp = seg(t, ...TL.mirror);
  mir.pivot.visible = mir.pins.visible = t >= TL.mirror[0];
  const mUp = mirrorAt(t);
  mir.pivot.position.set(0, P.MIRROR.piv[1] + 60 * (1 - eo(mp)), P.MIRROR.piv[0]);
  mir.pivot.rotation.x = (Math.PI / 4) * (mp < 1 ? (1 - eio(seg(t, TL.mirror[0] + .25, TL.mirror[1]))) : mUp);
  mir.pins.position.y = 60 * (1 - eo(mp));
  land(scr.g, t, TL.screen, [0, 50, 0]);
  land(prism.g, t, TL.prism, [0, 80, 0]);
  land(eye.g, t, TL.eyep, [0, 0, 60]);

  // --- film transport ---
  land(cas.g, t, TL.cas, [-80, 0, 0]);
  const stripP = eio(seg(t, ...TL.strip));
  strip.visible = t >= TL.strip[0] && t < TL.front[1] + 1;
  const sx1 = lerp(STRIP.x0 + 1, STRIP.x1, stripP);
  strip.scale.x = sx1 - STRIP.x0; strip.position.set((STRIP.x0 + sx1) / 2, 0, 0);
  perfStrip.repeat.set((sx1 - STRIP.x0) / 38, 1);
  land(take.g, t, TL.take, [80, 0, 0]); land(spr.g, t, TL.spr, [0, 0, -60]);
  // advance: one stroke = one sprocket turn = 38 mm
  const adv = 38 * eio(seg(t, ...TL.stroke)) + 38 * eio(seg(t, ...TL.flick));
  perfStrip.offset.x = -adv / 38;
  spr.spin.rotation.y = adv / P.SPR.r;
  take.spin.rotation.y = adv / 8;
  land(lever.g, t, TL.lever, [0, 40, 0]);
  const strokeA = Math.max(eio(seg(t, ...TL.stroke)) * (1 - eio(seg(t, ...TL.ret))), eio(seg(t, ...TL.flick)) * (1 - eio(seg(t, ...TL.flickRet))));
  lever.arm.rotation.y = P.LEV.rest + P.LEV.stroke * strokeA;
  counter.set(t < TL.stroke[1] - .3 ? 0 : t < TL.flick[1] - .1 ? 1 : 2);
  // exposed frames on the strip: frame k centre at x = -38k + adv
  frames.forEach((q, i) => { const k = i + 1; q.position.set(-38 * k + adv, 0, 0); q.visible = strip.visible && t > (i === 0 ? FIRES[4].ts1 : FIRES[5].ts1) - .01 && q.position.x > STRIP.x0 + 18 && q.position.x < STRIP.x1 - 2; });

  // --- body seal ---
  land(body.front, t, TL.front, [0, 0, -120]);
  land(body.left, t, TL.caps, [-120, 0, 0]); land(body.right, t, TL.caps, [120, 0, 0]);
  land(body.back, t, TL.backDoor, [0, 0, 120]);
  land(body.bottom, t, TL.bottom, [0, -90, 0]);
  land(body.top, t, TL.top, [0, 120, 0]); land(dial, t, TL.top, [0, 120, 0]); land(counter.g, t, TL.top, [0, 120, 0]);
  land(body.lugs, t, TL.lugs, [0, 40, 0]);
  land(rew.g, t, TL.crank, [0, 60, 0]); rew.crank.rotation.y = -1.2 * (1 - eio(seg(t, TL.crank[1], TL.crank[1] + .5)));
  ghost.visible = t > TL.lift[0] + .4 && t < TL.front[0] + .3;
  ghost.material.opacity = .45 * ss(seg(t, TL.lift[0] + .4, TL.lift[1] + .2)) * (1 - ss(seg(t, TL.front[0] - .2, TL.front[0] + .3)));
  // once sealed, hide what is inside (it cannot be seen and costs shadow passes)
  const sealed = t > TL.top[1] + .05;
  for (const o of [shut.g, mir.pivot, mir.pins, scr.g, prism.g, cas.g, take.g, spr.g, strip, ...frames, pplate]) if (sealed) o.visible = false;
  if (sealed) { btn.cap.children[1].visible = false; }

  // --- accent red ---
  for (const a of ACCENT) setRed(a.o, Math.max(0, ...a.wins.map(w => redEnv(t, w[0], w[1]))));
  // force run: curtains go red while they move in the final run
  const fr = FIRES[4];
  setRed(shut.c1, redEnv(t, fr.ts1 - .1, fr.ts1 + fr.D + .3) + redEnv(t, TL.shutRed[0], TL.shutRed[1]));
  setRed(shut.c2, redEnv(t, fr.ts2 - .1, fr.ts2 + 38.5 / V(fr.D) + .3) + redEnv(t, TL.shutRed[0], TL.shutRed[1]));

  STATE = { rp, zL, N, mUp, pc, sa, adv };
}

// ======================================================================
// images
// ======================================================================
function images(t) {
  const { rp, zL, N, mUp, pc } = STATE;
  const light = lightAt(t), pin = pinMode(t);
  const vF = pin ? -PIN_Z : -zL;
  const physGain = light * Math.pow(1.8 / N, 2);
  const liveGain = pin ? .5 : physGain;
  const lensZw = pin ? PIN_Z : zL;
  // wide: back wall (box stage)
  if (wall.g.visible) {
    const tx = 72 / vF, ty = 34 / vF;
    renderView(renderer, scene, rtWide, lensWorldMatrix(rp, lensZw), tx, ty, hideForRT);
    bindImage(imgWall, rtWide, tx, ty, { vF, pin, N: pin ? 127 : N, gain: liveGain * lerp(1, .32, ss(seg(t, TL.tapes[1], TL.lidClose[1]))) });
    imgWall.uniforms.cos4.value = 1;
  }
  // frozen capture for the film piece
  if (piece.visible && pc.cap) {
    const c = pc.cap, v = c.pin ? -PIN_Z : -c.zL, tx = 22 / v, ty = 19 / v;
    renderView(renderer, scene, rtFrozen, lensWorldMatrix({ x: 0, ry: 0 }, c.pin ? PIN_Z : c.zL), tx, ty, hideForRT);
    for (const m of [imgPiece, imgPiece2]) {
      bindImage(m, rtFrozen, tx, ty, { vF: v, pin: c.pin, N: c.N, gain: c.gain, smear: c.smear });
      const u = m.uniforms; u.fogW.value = pc.fog; u.gateMask.value = pc.gate;
      u.slitOn.value = pc.slit ? 1 : 0; u.cos4.value = 1;
      if (pc.slit) { const f = pc.slit, v2 = V(f.D); Object.assign(u, {}); u.now.value = t; u.ts1.value = f.ts1; u.ts2.value = f.ts2; u.x1.value = P.SHUT.closedE1; u.x2.value = P.SHUT.closedE2; u.vel.value = v2; u.texp.value = f.ts2 - f.ts1 + (P.SHUT.closedE2 - P.SHUT.closedE1) / v2; }
      // fade-in of a fresh capture: mix from base by `show`
      u.gain.value = c.gain; u.alpha.value = 1;
      if (!pc.slit) { u.slitOn.value = 1; u.now.value = pc.show; u.ts1.value = 0; u.ts2.value = 1; u.x1.value = 0; u.x2.value = 0; u.vel.value = 1e9; u.texp.value = 1; }
    }
  } else if (piece.visible) {
    for (const m of [imgPiece, imgPiece2]) { const u = m.uniforms; u.slitOn.value = 1; u.now.value = 0; u.ts1.value = 1; u.ts2.value = 2; u.vel.value = 1e9; u.texp.value = 1; u.fogW.value = 0; u.tImg.value = rtFrozen.texture; u.tDep.value = rtFrozen.depthTexture; }
  }
  // narrow live view: focusing screen, eyepiece, strip frames
  const needLive = (scr.g.visible || eye.g.visible || frames.some(f => f.visible)) && t < TL.top[1] + .05;
  if (needLive) {
    const tx = 22 / vF, ty = 19 / vF;
    renderView(renderer, scene, rtNarrow, lensWorldMatrix({ x: 0, ry: 0 }, zL), tx, ty, hideForRT);
    const view = Math.max(0, 1 - mUp * 1.15);   // light reaches the screen only while the mirror is down
    bindImage(imgScreen, rtNarrow, tx, ty, { vF, pin: false, N: 1.8, gain: view });   // viewing at full aperture, eye-adapted brightness
    bindImage(imgEye, rtNarrow, tx, ty, { vF, pin: false, N: 1.8, gain: view });
    imgScreen.uniforms.A.value = F / Math.min(N, 1.8 + 0 * N); imgEye.uniforms.A.value = imgScreen.uniforms.A.value;
    imgScreen.uniforms.gain.value = view * ss(seg(t, TL.screen[0] + .3, TL.screen[1] + .4));
    // strip frames: frame 1 exposed by the final run's slit, frame 2 by the repeat
    imgFrames.forEach((m, i) => {
      const f = FIRES[4 + i], u = m.uniforms;
      bindImage(m, rtNarrow, tx, ty, { vF, pin: false, N: 11, gain: .99 });
      const v2 = V(f.D); u.slitOn.value = 1; u.now.value = t; u.ts1.value = f.ts1; u.ts2.value = f.ts2; u.x1.value = P.SHUT.closedE1; u.x2.value = P.SHUT.closedE2; u.vel.value = v2; u.texp.value = f.ts2 - f.ts1 + (P.SHUT.closedE2 - P.SHUT.closedE1) / v2;
      // frames move with the film after exposure: shift the film coordinates so the picture stays on its frame
      setMap(m, 36, 0, -18, 0, 24, -12);
    });
  }
}

// ======================================================================
// light rays
// ======================================================================
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
function lensBundle(O, zL, apR, op, toMirror) {
  const s = zL - O.z, v = F * s / (s - F);
  const I = v3(-O.x * v / s, -O.y * v / s, zL + v);
  const r = .32;
  for (const a of [-apR, 0, apR]) {
    const L = v3(0, a, zL), d = I.clone().sub(L).normalize();
    const pts = [O, L];
    if (toMirror) {   // hit the mirror plane y = z + 21, reflect (swap dy, dz), run up to the screen
      const k = (L.z + 21 - L.y) / (d.y - d.z); const Mp = L.clone().addScaledVector(d, k); pts.push(Mp);
      const d2 = v3(0, d.z, d.y); const k2 = (P.SCREEN_Y - Mp.y) / d2.y; pts.push(Mp.clone().addScaledVector(d2, k2));
    } else {
      const k = (0 - L.z) / d.z; pts.push(L.clone().addScaledVector(d, k));
    }
    poly(pts, r, op);
  }
  return I;
}
function pinBundle(op) {
  for (const O of [v3(0, 150, -772), v3(0, -150, -772)]) {
    const H = v3(0, 0, PIN_Z), d = H.clone().sub(O).normalize(), k = (0 - H.z) / d.z;
    poly([O, H, H.clone().addScaledVector(d, k)], .32, op);
  }
}
function prismRays(op, upto = 3) {
  const P2 = P.PRISM, d2r = Math.PI / 180;
  const ref = (d, n) => { const k = 2 * (d[0] * n[0] + d[1] * n[1]); return [d[0] - k * n[0], d[1] - k * n[1]]; };
  const hit = (p, d, a, u) => { const den = d[0] * u[1] - d[1] * u[0]; const t = ((a[0] - p[0]) * u[1] - (a[1] - p[1]) * u[0]) / den; return [p[0] + d[0] * t, p[1] + d[1] * t]; };
  const u1 = [Math.cos(157.5 * d2r), Math.sin(157.5 * d2r)], n1 = [-u1[1], u1[0]];
  const u2 = [Math.cos(112.5 * d2r), Math.sin(112.5 * d2r)], n2 = [-u2[1], u2[0]];
  const out = [];
  for (const z0 of [-27, -21, -15]) {
    const p0 = [z0, P.SCREEN_Y + 1.6]; let d = [0, 1];
    const p1 = hit(p0, d, P2.E1, u1); d = ref(d, n1);
    const p2 = hit(p1, d, P2.F, u2); d = ref(d, n2);
    const p3 = [P.EYE.z1 + 34, p2[1]];
    const pts = [p0, p1, p2, p3].slice(0, upto + 1).map(([z, y]) => v3(0, y, z));
    poly(pts, .26, op); out.push(p2[1]);
  }
  return out;
}
function rays(t) {
  const { zL, N, mUp } = STATE;
  const A = F / N / 2;
  // pinhole: light crossing through the hole
  const a1 = Math.min(ss(seg(t, 2.5, 3.0)), 1 - ss(seg(t, 5.4, 5.9)));
  if (a1 > 0) pinBundle(a1);
  // lens: a far point focused to one sharp point on the back wall
  const a2 = Math.min(ss(seg(t, 27.4, 27.9)), 1 - ss(seg(t, 29.0, 29.5)));
  if (a2 > 0) lensBundle(TOWER_TOP, zL, A * .85, a2, false);
  // focus: the near R converges behind the wall, then on it
  const a3 = Math.min(ss(seg(t, 33.6, 34.0)), 1 - ss(seg(t, 37.0, 37.4))) + Math.min(ss(seg(t, 40.0, 40.4)), 1 - ss(seg(t, 43.4, 43.8)));
  if (a3 > 0) lensBundle(R_TOP, zL, A * .85, Math.min(1, a3), false);
  // aperture: the cone narrows
  const a4 = Math.min(ss(seg(t, 53.4, 53.8)), 1 - ss(seg(t, 55.4, 55.8)));
  if (a4 > 0) lensBundle(R_TOP, zL, A * .85, a4, false);
  // no shutter: light pours onto the film nonstop
  const a45 = Math.min(ss(seg(t, 59.6, 60.0)), 1 - ss(seg(t, 61.8, 62.3)));
  if (a45 > 0) lensBundle(R_TOP, zL, A * .85, a45, false);
  // mirror: bounce up to the screen
  const a5 = Math.min(ss(seg(t, 76.6, 77.0)), 1 - ss(seg(t, 78.6, 78.9))) + Math.min(ss(seg(t, 100.8, 101.2)), 1 - ss(seg(t, 104.2, 104.6)));
  if (a5 > 0) lensBundle(R_TOP, zL, A * .85, Math.min(1, a5) * (1 - mUp), true);
  // prism: two bounces then out of the eyepiece
  const a6 = Math.min(ss(seg(t, 93.2, 93.5)), 1 - ss(seg(t, 97.0, 97.4)));
  if (a6 > 0) prismRays(a6, t < 94.1 ? 1 : t < 95.3 ? 2 : 3);
  // final run: light reaches the film while both curtains are clear of a point
  const a7 = Math.min(ss(seg(t, 119.8, 120.2)), 1 - ss(seg(t, 122.0, 122.4)));
  if (a7 > 0 && mUp > .9) lensBundle(R_TOP, zL, A * .85, a7, false);
  for (let i = rayUsed; i < rayPool.length; i++) rayPool[i].visible = false;
}

// ======================================================================
// camera + lights
// ======================================================================
let SHIFT = 0;
function setCamera(t) {
  const k = camTrack(t);
  let [az, el, dd, tx, ty, tz, fov, shift] = k;
  if (Q.has('az')) { az = +Q.get('az'); el = +Q.get('el'); dd = +Q.get('d'); tx = +Q.get('tx'); ty = +Q.get('ty'); tz = +Q.get('tz'); fov = +(Q.get('fov') || 28); shift = +(Q.get('sh') || .12); }
  const ar = az * Math.PI / 180, er = el * Math.PI / 180;
  let ex = tx + dd * Math.sin(ar) * Math.cos(er), ey = ty + dd * Math.sin(er), ez = tz + dd * Math.cos(ar) * Math.cos(er);
  camera.position.set(ex, ey, ez); camera.fov = fov; camera.lookAt(tx, ty, tz);
  const dist = Math.hypot(ex - tx, ey - ty, ez - tz);
  camera.near = Math.max(1, dist * .04); camera.far = 60000;
  camera.setViewOffset(W, H, 0, shift * H, W, H); camera.updateProjectionMatrix(); SHIFT = shift;
  ghost.material.opacity *= ss(seg(dist, 330, 520));   // the outline only reads in wide shots; close up its edges cut across the frame
  RAYK = Math.max(1, dist / 220);
  post.dof.focus = dist; post.dof.aper = 7 * dist; post.dof.maxCoc = 9;
  const A = Math.atan2(ex - tx, ez - tz), la = A - .8;
  key.position.set(tx - 1400 * Math.sin(la), 2200, tz + 1400 * Math.cos(la)); key.target.position.set(tx, 0, tz);
  key.intensity = 3.4 + 1.2 * ss(seg(t, TL.sun[0], TL.sun[1])) - .5 * ss(seg(t, 50, 52));
  rim.position.set(tx + 1100 * Math.sin(A + 2.7), 600, tz + 1100 * Math.cos(A + 2.7)); rim.lookAt(tx, 25, tz);
  topL.position.set(tx, 1600, tz); topL.lookAt(tx, 0, tz);
}

// ======================================================================
// overlay: captions, name tags, SLOW MOTION
// ======================================================================
const ov = document.getElementById('ov'), g2 = ov.getContext('2d');
const pv = new THREE.Vector3();
const proj = v => { pv.copy(v).project(camera); return [(pv.x + 1) / 2 * W, (1 - pv.y) / 2 * H]; };
const rigPt = (x, y, z) => rig.localToWorld(v3(x, y, z));
const TAGS = [
  { text: 'PINHOLE CAMERA', t0: 16.5, t1: 19.0, at: () => rigPt(-60, 28, -30) },
  { text: 'LENS', t0: 32.3, t1: 34.15, at: () => rigPt(0, 15, STATE.zL) },
  { text: 'FOCUS RING', t0: 44.6, t1: 46.75, at: () => rigPt(0, 31, -71 - deltaAt(44.6) * 0) },
  { text: 'APERTURE', t0: 56.6, t1: 59.0, at: () => rigPt(3, 3, STATE.zL - 3.2) },
  { text: 'SHUTTER', t0: 70.6, t1: 73.0, at: () => rigPt(-12, 13, -2.9) },
  { text: 'MIRROR', t0: 75.5, t1: 77.9, at: () => rigPt(0, -4, -27) },
  { text: 'PENTAPRISM', t0: 98.1, t1: 100.5, at: () => rigPt(0, P.PRISM.T[1], P.PRISM.T[0]) },
  { text: 'SINGLE LENS REFLEX', t0: 102.0, t1: 106.9, at: () => rigPt(0, -4, -27) },
  { text: 'ADVANCE LEVER', t0: 115.7, t1: 118.1, at: () => lever.tip.getWorldPosition(new THREE.Vector3()) },
  { text: '35mm SLR', t0: 136.3, t1: 141.5, at: () => rigPt(0, 64, -33) },
];
const SLOWMO = [[66.15, 68.4], [79.2, 81.8], [117.5, 124.6]];
const capText = w => w.replace(/[.,!?;:"]+$/g, '').replace(/^["]+/, '');
function wordAt(t) {
  for (let i = 0; i < WORDS.length; i++) {
    const w = WORDS[i], nx = WORDS[i + 1];
    const end = nx ? Math.min(nx.t0, w.t1 + .35) : w.t1 + .5;
    if (t >= w.t0 && t < end) return { text: capText(w.text), i, a: ss(seg(t, w.t0, w.t0 + .06)) };
  }
  return null;
}
function drawOverlay(t) {
  g2.clearRect(0, 0, W, H); textsOut.length = 0;
  // sun flare (top right) while the sun comes out
  const sunA = ss(seg(t, TL.sun[0], TL.sun[1])) * (1 - .65 * ss(seg(t, 50, 52))) * (t < 57.4 ? 1 : 1 - ss(seg(t, 57.4, 58.4)));
  if (sunA > 0) {
    const r = g2.createRadialGradient(W * .86, H * .06, 0, W * .86, H * .06, 560);
    r.addColorStop(0, `rgba(255,252,240,${.95 * sunA})`); r.addColorStop(.18, `rgba(255,244,214,${.45 * sunA})`); r.addColorStop(1, 'rgba(255,244,214,0)');
    g2.fillStyle = r; g2.fillRect(0, 0, W, H);
  }
  // name tags
  for (const tg of TAGS) {
    if (t < tg.t0 || t > tg.t1) continue;
    const a = Math.min(ss(seg(t, tg.t0, tg.t0 + .18)), 1 - ss(seg(t, tg.t1 - .25, tg.t1)));
    let text = tg.text; if (text === 'SINGLE LENS REFLEX' && t > 103.9) text = 'SINGLE LENS REFLEX · SLR';
    const [ax, ay] = proj(tg.at());
    g2.font = '500 30px PlexMono'; g2.letterSpacing = '2.4px'; const wN = g2.measureText(text).width; g2.letterSpacing = '0px';
    const bw = wN + 34, bh = 50;
    // place the tag up-left or up-right of the anchor, clear of the caption band (52 % ± 60 px) and the frame edges
    let tx = ax < W / 2 ? ax + 70 : ax - 70 - bw, ty = ay - 170;
    if (ty < 150) ty = ay + 150;
    const capY = H * .52; if (Math.abs(ty + bh / 2 - capY) < 90) ty = capY - 90 - bh;
    tx = clamp(tx, 40, W - 40 - bw); ty = clamp(ty, 120, H - 260);
    const lx = ax < tx ? tx : tx + bw, ly = ty + bh / 2;
    g2.save(); g2.globalAlpha = a; g2.shadowColor = 'rgba(0,0,0,.35)'; g2.shadowBlur = 6;
    g2.strokeStyle = '#ffffff'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(ax, ay); g2.lineTo(lx, ly); g2.stroke();
    g2.fillStyle = '#ffffff'; g2.beginPath(); g2.arc(ax, ay, 7, 0, TAU); g2.fill();
    g2.beginPath(); g2.roundRect(tx, ty, bw, bh, 6); g2.fill(); g2.restore();
    g2.save(); g2.globalAlpha = a; g2.fillStyle = '#15171A'; g2.font = '500 30px PlexMono'; g2.textBaseline = 'middle'; g2.letterSpacing = '2.4px';
    g2.fillText(text, tx + 17, ty + bh / 2 + 1); g2.restore(); g2.letterSpacing = '0px';
    textsOut.push({ id: 'tag:' + text, text, x0: tx, y0: ty, x1: tx + bw, y1: ty + bh });
  }
  // SLOW MOTION
  for (const [a0, a1] of SLOWMO) {
    if (t < a0 || t > a1) continue;
    const a = Math.min(ss(seg(t, a0, a0 + .15)), 1 - ss(seg(t, a1 - .2, a1)));
    const text = 'SLOW MOTION'; g2.font = '500 28px PlexMono'; g2.letterSpacing = '3px'; const w = g2.measureText(text).width;
    const bx = W / 2 - w / 2 - 18, by = 150;
    g2.save(); g2.globalAlpha = a; g2.fillStyle = 'rgba(21,23,26,.72)'; g2.beginPath(); g2.roundRect(bx, by, w + 36, 48, 24); g2.fill();
    g2.fillStyle = '#ffffff'; g2.textBaseline = 'middle'; g2.fillText(text, bx + 18, by + 25); g2.restore(); g2.letterSpacing = '0px';
    textsOut.push({ id: 'slowmo', text, x0: bx, y0: by, x1: bx + w + 36, y1: by + 48 });
  }
  // caption: the spoken word
  const wd = wordAt(t);
  if (wd) {
    g2.font = '800 58px Inter'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.save(); g2.globalAlpha = wd.a; g2.shadowColor = 'rgba(0,0,0,.5)'; g2.shadowBlur = 12; g2.shadowOffsetY = 3; g2.fillStyle = '#ffffff';
    const y = H * .52 + 6 * (1 - wd.a);
    g2.fillText(wd.text, W / 2, y); g2.restore(); g2.textAlign = 'left';
    const cw = g2.measureText(wd.text).width; textsOut.push({ id: 'cap', pass: true, text: wd.text, x0: W / 2 - cw / 2, y0: H * .52 - 32, x1: W / 2 + cw / 2, y1: H * .52 + 32 });
  }
}

// ======================================================================
// events for sound
// ======================================================================
const EV = [];
const ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(3), type, ...o });
ev(TL.lidOpen[0], 'hinge'); ev(TL.filmDrop[1] - .05, 'film'); ev(TL.tapes[0] + .05, 'tape'); ev(TL.tapes[0] + .3, 'tape'); ev(TL.lidClose[1] - .05, 'lid');
ev(TL.move1[0], 'slide'); ev(TL.move2[0], 'slide');
for (const [k, w] of Object.entries(TL)) if (Array.isArray(w) && /^(glass|fixed|ring|blades|apRing|curt|button|mirror|screen|prism|eyep|cas|strip|take|spr|lever|front|caps|backDoor|bottom|top|lugs|crank)$/.test(k)) ev(w[1] - .02, 'land', { part: k });
ev(TL.widen[0], 'widen'); ev(TL.sun[0], 'sun');
for (const [a, b] of PRESS) ev(a, 'button');
FIRES.forEach(f => { ev(f.ts1, 'curtain1', { d: f.D }); ev(f.ts2 + 38.5 / V(f.D), 'curtain2', { d: f.D }); });
MIRR.forEach(([a, b, c, d]) => { ev(b, 'mirrorUp'); ev(d, 'mirrorDown'); });
COCKS.forEach(([a, b]) => ev(a, 'cock', { d: b - a }));
for (let k = 0; k < 8; k++) { ev(lerp(TL.stroke[0], TL.stroke[1], (k + .5) / 8), 'ratchet'); ev(lerp(TL.flick[0], TL.flick[1], (k + .5) / 8), 'ratchet'); }
TAGS.forEach(tg => ev(tg.t0, 'tag', { text: tg.text }));
ev(39.9, 'twist'); ev(TL.pinch[0], 'iris'); ev(TL.fog[0], 'fog');
EV.sort((a, b) => a.t - b.t);
window.EV = EV;

// ======================================================================
window.render = t0 => {
  const t = t0 + T0;
  pose(t); setCamera(t); scene.updateMatrixWorld(true);
  images(t); rays(t);
  post.composer.render(); drawOverlay(t);
};
window.TEXTS = () => textsOut;
window._dbg = { renderer, rtWide, rtNarrow, rtFrozen, imgWall, imgScreen, THREE, scene, camera };
window.DBG = () => ({ prism: P.PRISM, df: DF, state: { zL: STATE.zL, N: STATE.N, mUp: STATE.mUp }, rays: (() => { const out = []; return out; })() });
await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;

// Chrome Inventor world, in millimetres: renderer, procedural sky + studio reflection env, pale grid floor, lights, post, materials, helpers.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from '/core/three/post.js';
import { clamp, lerp, seg, ss } from '/core/lib.js';

export const W = 1080, H = 1920;
export const Q = new URLSearchParams(location.search);
export const FLOOR_Y = -150;

export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);   // post ssaa 2 already supersamples 2× (× pixel ratio would be 4×: GBs of buffers per render worker)
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = Number(Q.get('exp') || 1.0);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(30, W / H, 2, 60000);
export const post = makePost(renderer, scene, camera, W, H, { ssaa: 2, ao: false });
post.bloom.strength = .18; post.bloom.radius = .4; post.bloom.threshold = 1.9;
post.vig.uniforms.amt.value = .14; post.vig.uniforms.contrast.value = .06; post.vig.uniforms.warm.value = .03;

// ---------- procedural sky ----------
function hash2(x, y) { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
function vn(x, y, px) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(((xi % px) + px) % px, yi), b = hash2((((xi + 1) % px) + px) % px, yi);
  const c = hash2(((xi % px) + px) % px, yi + 1), d = hash2((((xi + 1) % px) + px) % px, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, px) { let s = 0, a = .5, f = 1; for (let o = 0; o < 5; o++) { s += a * vn(x * f, y * f, px * f); a *= .5; f *= 2; } return s; }
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const SKY_TOP = hex('#3F8EEA'), SKY_HOR = hex('#DCE6F1');
function skyCanvas(env) {
  const w = 2048, h = 1024, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
  const GH = env ? hex('#A9B6C7') : SKY_HOR, GL = env ? hex('#3B424D') : hex('#C9D6E4');
  for (let y = 0; y < h; y++) {
    const v = y / h, el = (.5 - v) * 180;
    for (let x = 0; x < w; x++) {
      let r, gg, b;
      if (el > 0) {
        const k = Math.exp(-el / 10);
        r = lerp(SKY_TOP[0], SKY_HOR[0], k); gg = lerp(SKY_TOP[1], SKY_HOR[1], k); b = lerp(SKY_TOP[2], SKY_HOR[2], k);
        const band = ss(seg(el, 1.5, 6)) * (1 - ss(seg(el, 22, 40)));
        if (band > 0) {
          const n = fbm(x / w * 16, y / h * 34, 16);
          const a = ss(seg(n, .5, .7)) * band;
          const shade = lerp(.84, 1, ss(seg(fbm(x / w * 16 + 3.1, y / h * 34 + 1.7, 16), .35, .7)));
          r = lerp(r, 252 * shade, a); gg = lerp(gg, 253 * shade, a); b = lerp(b, 255 * shade, a);
        }
        if (env) {
          const u = x / w;
          for (const [uc, e0, e1] of [[.62, 18, 46], [.12, 10, 30]]) {
            const du = Math.min(Math.abs(u - uc), 1 - Math.abs(u - uc));
            const s = (1 - ss(seg(du, .018, .03))) * ss(seg(el, e0, e0 + 3)) * (1 - ss(seg(el, e1 - 3, e1)));
            r = lerp(r, 255, s); gg = lerp(gg, 255, s); b = lerp(b, 255, s);
          }
        }
      } else {
        const k = env ? Math.pow(clamp(-el / 90), .35) : 0;
        r = lerp(GH[0], GL[0], k); gg = lerp(GH[1], GL[1], k); b = lerp(GH[2], GL[2], k);
      }
      const i = (y * w + x) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0); return c;
}
const eqTex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t; };
export const skyTex = eqTex(skyCanvas(false));
scene.background = skyTex;
export const envTex = new THREE.PMREMGenerator(renderer).fromEquirectangular(eqTex(skyCanvas(true))).texture;
scene.environment = envTex; scene.environmentIntensity = .85;
scene.fog = new THREE.Fog('#EAF0F8', 2500, 18000);

// ---------- lights ----------
RectAreaLightUniformsLib.init();
export const key = new THREE.DirectionalLight('#fff4e6', 3.4);
key.castShadow = true; key.shadow.mapSize.set(4096, 4096);
Object.assign(key.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 3000 });
key.shadow.bias = -.0002; key.shadow.normalBias = .3; key.shadow.radius = 5; key.shadow.blurSamples = 16;
scene.add(key, key.target);
export const rim = new THREE.RectAreaLight('#dfeaff', 5, 900, 300); scene.add(rim);
export const topL = new THREE.RectAreaLight('#ffffff', .7, 1200, 1200); scene.add(topL);
export const hemi = new THREE.HemisphereLight('#ffffff', '#b8c2cf', .45); scene.add(hemi);

// ---------- materials ----------
export const ACC = '#E3262B';
export const M = {
  chrome: new THREE.MeshPhysicalMaterial({ color: '#f2f4f7', metalness: 1, roughness: .14 }),
  satin: new THREE.MeshPhysicalMaterial({ color: '#e4e7eb', metalness: 1, roughness: .26 }),
  steel: new THREE.MeshPhysicalMaterial({ color: '#d4d8de', metalness: 1, roughness: .34 }),
  black: new THREE.MeshPhysicalMaterial({ color: '#23262B', roughness: .58, clearcoat: .25, clearcoatRoughness: .45 }),
  matte: new THREE.MeshPhysicalMaterial({ color: '#16181B', roughness: .85 }),
  slab: new THREE.MeshPhysicalMaterial({ color: '#1E2126', roughness: .62, clearcoat: .12, clearcoatRoughness: .55 }),
  white: new THREE.MeshPhysicalMaterial({ color: '#F4F5F2', roughness: .6 }),
  red: new THREE.MeshPhysicalMaterial({ color: ACC, roughness: .35, clearcoat: .5, clearcoatRoughness: .25, emissive: ACC, emissiveIntensity: .12 }),
  mirror: new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 1, roughness: .02 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#d9ecff', metalness: 0, roughness: .02, transparent: true, opacity: .18, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }),
};
// leatherette: fine noise bump
{
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), im = g.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) { const v = 110 + 60 * Math.random(); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6);
  M.leather = new THREE.MeshPhysicalMaterial({ color: '#1b1d20', roughness: .78, bumpMap: t, bumpScale: .6, clearcoat: .1, clearcoatRoughness: .7 });
}
for (const k of ['black', 'matte', 'slab', 'leather']) M[k].envMapIntensity = .3;
M.slab.color.set('#24272c'); M.slab.clearcoat = .05; M.slab.roughness = .72;
export const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };

// ---------- floor ----------
{
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#E9EDF3'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, 256, 5); g.fillRect(0, 0, 5, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(400, 400); t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80000, 80000), new THREE.MeshStandardMaterial({ map: t, roughness: .9, envMap: envTex, envMapIntensity: .3 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR_Y; floor.receiveShadow = true; scene.add(floor);
}

// ---------- geometry helpers ----------
// profile in (z, y) → extruded along X, centred on x = 0
export function extrudeX(pts, thick, bevel = .2) {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const b = Math.min(bevel, thick * .3);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * .8, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -thick / 2 + b); g.rotateY(-Math.PI / 2); g.computeVertexNormals(); return g;
}
// rounded rectangle (x, y) extruded along Z, centred
export function rrect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2 - .01, h / 2 - .01);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
export function slabXY(w, h, d, r = 1, bevel = .5, holes = []) {   // w×h in XY, thickness d along Z (centred)
  const s = rrect(w, h, r); for (const hl of holes) s.holes.push(hl);
  const b = Math.min(bevel, d * .3);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 12 });
  g.translate(0, 0, -d / 2 + b); return g;
}
export const circlePath = (r, cx = 0, cy = 0, n = 64) => { const p = new THREE.Path(); p.absarc(cx, cy, r, 0, Math.PI * 2, true); return p; };
// lathe around Z (profile [r, z])
export function latheZ(prof, seg = 96) { const g = new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(r, z)), seg); g.rotateX(Math.PI / 2); return g; }
// lathe around Y (profile [r, y])
export function latheY(prof, seg = 96) { return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); }
export const tube = (r0, r1, z0, z1, seg = 96) => latheZ([[r1, z0], [r1, z1], [r0, z1], [r0, z0], [r1, z0]], seg);   // along Z from z0 to z1
export { THREE };

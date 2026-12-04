// Live optics: a virtual camera at the lens renders the scene into a target; image surfaces (back wall, film, focusing screen, eyepiece)
// sample it with physically computed orientation, blur (thin-lens circle of confusion / pinhole), exposure, cos^4 fall-off and film saturation.
import * as THREE from 'three';

export const F = 50;            // focal length, mm
export const PIN_Z = -38;       // pinhole / front wall plane
export const FLANGE = -45.5;

export function makeRT(w, h) {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) });
  rt.texture.minFilter = THREE.LinearFilter; rt.texture.generateMipmaps = false;
  return rt;
}
export const vcam = new THREE.PerspectiveCamera(40, 1.5, 20, 60000);

// Render the scene from a lens at world position/orientation into rt, covering tan half-extents (tx, ty).
export function renderView(renderer, scene, rt, worldMatrix, tx, ty, hide) {
  vcam.matrixAutoUpdate = false; vcam.matrixWorldAutoUpdate = false;
  vcam.matrixWorld.copy(worldMatrix); vcam.matrixWorldInverse.copy(worldMatrix).invert();
  const n = vcam.near, f = vcam.far;
  vcam.projectionMatrix.makePerspective(-tx * n, tx * n, ty * n, -ty * n, n, f);
  vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert();
  const vis = hide.map(o => o.visible); hide.forEach(o => o.visible = false);
  const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, vcam); renderer.setRenderTarget(null);
  renderer.toneMapping = tm;
  hide.forEach((o, i) => o.visible = vis[i]);
}

const vert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
const frag = `
#include <packing>
varying vec2 vUv;
uniform sampler2D tImg, tDep; uniform float near, far;
uniform vec2 tanE;            // half-extent of the target in tan units
uniform mat3 uv2film;         // surface uv -> film-plane mm (x, y)
uniform float vF, f, A, pin;  // lens->film distance, focal length, aperture diameter (0 = pinhole), pinhole diameter
uniform vec2 smear;           // long-exposure smear, film mm
uniform float gain, sat, alpha, gateMask, cos4, fogW;
uniform vec3 base;            // colour where nothing is exposed
uniform float slitOn, now, ts1, ts2, x1, x2, vel, texp;   // focal-plane exposure (shutter curtains moving toward -x)
uniform float outside;        // 1 = draw base outside the image target
uniform sampler2D tPerf; uniform float usePerf;
float vz(float z){ return f * z / max(z - f, .01); }
float coc(vec2 uv){
  float d = texture2D(tDep, uv).x;
  float z = -perspectiveDepthToViewZ(d, near, far);
  if (A <= 0.) return pin * (1. + vF / z);
  float v = vz(z); return A * abs(vF - v) / v;
}
void main(){
  vec2 film = (uv2film * vec3(vUv, 1.)).xy;
  vec2 tn = -film / vF;                       // a real image: film point (x,y) sees the scene at direction (-x,-y)
  vec2 uv = .5 + .5 * tn / tanE;
  float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
  vec3 col = vec3(0.);
  if (inside > .5) {
    float c = coc(uv);                         // diameter on the film, mm
    vec2 rad = vec2(c * .5 / vF) / (2. * tanE);
    vec3 acc = texture2D(tImg, uv).rgb; float ws = 1.;
    if (max(rad.x, rad.y) > .0004) {
      for (int i = 0; i < 48; i++) {
        float r = sqrt((float(i) + .5) / 48.); float th = float(i) * 2.39996;
        vec2 o = vec2(cos(th), sin(th)) * r * rad;
        vec2 su = uv + o; float sc = coc(su);
        float w = smoothstep(r * c - .02, r * c + .02, sc) + .02;   // only samples whose own circle reaches here
        acc += texture2D(tImg, su).rgb * w; ws += w;
      }
    }
    if (length(smear) > 0.) {
      vec2 sv = smear / vF / (2. * tanE);
      for (int i = 0; i < 16; i++) { float k = (float(i) + .5) / 16. - .5; acc += texture2D(tImg, uv + sv * k).rgb * 1.5; ws += 1.5; }
    }
    col = acc / ws;
    float t2 = dot(tn, tn); col *= mix(1., 1. / ((1. + t2) * (1. + t2)), cos4);
  }
  // film response: exposure -> density, saturates to white
  float k = 1.6;
  vec3 img = (1. - exp(-k * col * gain)) / (1. - exp(-k));
  img = min(img, vec3(1.));
  float e = inside;
  if (gateMask > .5) e *= step(abs(film.x), 18.) * step(abs(film.y), 12.);
  if (slitOn > .5) {   // fraction of the full exposure this film point has received so far
    float t1 = ts1 + (x1 - film.x) / vel, tt2 = ts2 + (x2 - film.x) / vel;
    e *= clamp((min(now, tt2) - t1) / texp, 0., 1.);
  }
  vec3 o = mix(base, img, e * step(.5, max(inside, 1. - outside)));
  if (outside < .5 && inside < .5) o = base;
  o = mix(o, vec3(1.), fogW);
  if (usePerf > .5) o = mix(vec3(.035), o, step(.5, texture2D(tPerf, vUv).r));
  gl_FragColor = vec4(o, alpha);
  #include <colorspace_fragment>
}`;

export function imageMaterial(o = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      tImg: { value: null }, tDep: { value: null }, near: { value: 20 }, far: { value: 60000 },
      tanE: { value: new THREE.Vector2(1, 1) }, uv2film: { value: new THREE.Matrix3() },
      vF: { value: 50 }, f: { value: F }, A: { value: 0 }, pin: { value: .3 }, smear: { value: new THREE.Vector2() },
      gain: { value: 1 }, sat: { value: 1 }, alpha: { value: 1 }, gateMask: { value: 0 }, cos4: { value: 1 }, fogW: { value: 0 },
      base: { value: new THREE.Color(o.base || '#000000') }, outside: { value: 1 }, tPerf: { value: null }, usePerf: { value: 0 },
      slitOn: { value: 0 }, now: { value: 0 }, ts1: { value: 0 }, ts2: { value: 0 }, x1: { value: 0 }, x2: { value: 0 }, vel: { value: 1 }, texp: { value: 1 },
    },
    vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide, transparent: !!o.transparent, depthWrite: !o.transparent, toneMapped: false,
  });
  return m;
}
// uv2film from an affine map: film = (ax*u + bx*v + cx, ay*u + by*v + cy)
export function setMap(m, ax, bx, cx, ay, by, cy) { m.uniforms.uv2film.value.set(ax, bx, cx, ay, by, cy, 0, 0, 1); }
// thin lens: image distance for an object z mm in front of the lens
export const vOf = z => F * z / (z - F);
// lens-to-film distance needed to focus a subject at distance d from the film plane
export const vForD = d => (d - Math.sqrt(d * d - 4 * F * d)) / 2;

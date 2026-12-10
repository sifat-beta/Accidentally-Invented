// Clearance check: no two solid parts may overlap. Every visible mesh belongs to a solid (its nearest userData.solid); for each pair of
// solids whose world boxes meet, points sampled just inside one solid's surface (tol under it) are tested for being inside the other
// (ray parity, 3 rays, majority). Open surfaces (the belt, springs, wire) are sampled but never used as containers. Allowed pairs are
// joints and fastenings (a bolt in its hole, a shaft in its bore); `ignore` drops samples near a joint (a shoulder, the lumbar joint).
import * as THREE from 'three';
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SAMPLES = new WeakMap();
function keyOf(o) { let p = o; while (p) { if (p.userData && p.userData.solid) return p.userData.solid; p = p.parent; } return null; }
function visible(o) { let p = o; while (p) { if (!p.visible) return false; p = p.parent; } return true; }
function rnd(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// triangles of a geometry (respecting index, draw range); cached by geometry + version
function tris(g) {
  const pos = g.attributes.position, idx = g.index, dr = g.drawRange;
  const n = idx ? idx.count : pos.count, a0 = dr.start, a1 = Math.min(n, dr.start + dr.count);
  const out = new Float32Array(Math.max(0, Math.floor((a1 - a0) / 3)) * 9); let k = 0;
  for (let i = a0; i + 2 < a1; i += 3) for (let j = 0; j < 3; j++) { const v = idx ? idx.getX(i + j) : i + j; out[k++] = pos.getX(v); out[k++] = pos.getY(v); out[k++] = pos.getZ(v); }
  return out;
}
// points just under the surface (local frame): area-weighted, pushed along the inward face normal by tol
function samples(m, n, tol) {
  const T = tris(m.geometry), nt = T.length / 9; if (!nt) return [];
  const area = new Float32Array(nt); let tot = 0;
  const a = v3(), b = v3(), c = v3(), e1 = v3(), e2 = v3(), nn = v3();
  for (let i = 0; i < nt; i++) { a.fromArray(T, i * 9); b.fromArray(T, i * 9 + 3); c.fromArray(T, i * 9 + 6); e1.subVectors(b, a); e2.subVectors(c, a); area[i] = nn.crossVectors(e1, e2).length() / 2; tot += area[i]; }
  const r = rnd(nt * 7919 + n), out = [];
  const open = !!m.userData.open || !!(m.parent && m.parent.userData.open);
  for (let s = 0; s < n; s++) {
    let x = r() * tot, i = 0; while (i < nt - 1 && x > area[i]) { x -= area[i]; i++; }
    let u = r(), w = r(); if (u + w > 1) { u = 1 - u; w = 1 - w; }
    a.fromArray(T, i * 9); b.fromArray(T, i * 9 + 3); c.fromArray(T, i * 9 + 6);
    e1.subVectors(b, a); e2.subVectors(c, a); nn.crossVectors(e1, e2).normalize();
    const p = a.clone().addScaledVector(e1, u).addScaledVector(e2, w);
    if (!open) p.addScaledVector(nn, -tol);   // outward normals (CCW): step inside
    out.push(p);
  }
  return out;
}
const DIRS = [v3(.5773, .5774, .5775).normalize(), v3(-.6123, .3536, .7071).normalize(), v3(.1, -.9, .424).normalize()];
function inside(p, T) {
  let votes = 0;
  for (const d of DIRS) {
    let hits = 0;
    for (let i = 0; i < T.length; i += 9) {
      // Möller–Trumbore
      const ax = T[i], ay = T[i + 1], az = T[i + 2];
      const e1x = T[i + 3] - ax, e1y = T[i + 4] - ay, e1z = T[i + 5] - az, e2x = T[i + 6] - ax, e2y = T[i + 7] - ay, e2z = T[i + 8] - az;
      const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x;
      const det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
      const inv = 1 / det, tx = p.x - ax, ty = p.y - ay, tz = p.z - az;
      const u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
      const v = (d.x * qx + d.y * qy + d.z * qz) * inv; if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t > 1e-6) hits++;
    }
    if (hits & 1) votes++;
  }
  return votes >= 2;
}
export function clear(scene, { tol = .35, allow = [], ignore = [], n = 1200 } = {}) {
  scene.updateMatrixWorld(true);
  const ok = new Set(allow.map(([a, b]) => a < b ? a + '|' + b : b + '|' + a));
  const meshes = [];
  scene.traverse(o => {
    if (!o.isMesh || o.userData.noSolid || !visible(o)) return;
    const k = keyOf(o); if (!k) return;
    const g = o.geometry; if (!g || !g.attributes.position) return;
    if (!g.boundingBox || o.userData.dyn !== false) g.computeBoundingBox();
    const box = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
    if (box.isEmpty()) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (mat && mat.clippingPlanes && mat.clippingPlanes.some(pl => pl.constant < 1e5)) return;   // cut away: skip
    meshes.push({ o, k, box, open: !!o.userData.open });
  });
  const out = [];
  for (let i = 0; i < meshes.length; i++) for (let j = 0; j < meshes.length; j++) {
    const A = meshes[i], B = meshes[j];
    if (i === j || A.k === B.k || B.open) continue;
    const pk = A.k < B.k ? A.k + '|' + B.k : B.k + '|' + A.k; if (ok.has(pk)) continue;
    if (!A.box.intersectsBox(B.box)) continue;
    // samples of A, in world
    const nA = A.open ? n : Math.min(n, Math.max(300, (A.o.geometry.index ? A.o.geometry.index.count : A.o.geometry.attributes.position.count) / 3));
    const S = samples(A.o, nA, tol).map(p => p.applyMatrix4(A.o.matrixWorld)).filter(p => B.box.containsPoint(p))
      .filter(p => !ignore.some(([c, r, keys]) => keys.includes(A.k) && keys.includes(B.k) && p.distanceTo(c) < r));
    if (!S.length) continue;
    const inv = B.o.matrixWorld.clone().invert(), TB = tris(B.o.geometry);
    let bad = 0, worst = null;
    for (const p of S) { const q = p.clone().applyMatrix4(inv); if (inside(q, TB)) { bad++; worst = worst || p; } }
    if (bad) out.push({ a: A.k, b: B.k, n: bad, of: S.length, at: worst.toArray().map(v => +v.toFixed(1)), ma: A.o.name || A.o.geometry.type, mb: B.o.name || B.o.geometry.type });
  }
  // merge by pair
  const m = new Map();
  for (const r of out) { const k = r.a + ' → ' + r.b; const x = m.get(k); if (!x || r.n > x.n) m.set(k, r); }
  return [...m.values()];
}

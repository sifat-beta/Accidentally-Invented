// cutaway_flow_example.js: the cutaway and particle-flow pieces from the fuel-nozzle film (three.js, millimetres).
// Excerpts to copy into a film's main.js; they assume `scene`, `THREE`, `mesh(geometry, material, parent)` and the library's lerp/clamp.

// ---------- 1. cutaway: clip at the mid-plane, draw the cut faces as flat back faces ----------
renderer.localClippingEnabled = true;
const CUT = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);          // keeps z <= constant; animate .constant to sweep the cut
const SECT = new THREE.MeshBasicMaterial({ color: '#1f2328', side: THREE.BackSide, clippingPlanes: [CUT] });
function cmesh(geometry, material, parent, plane = CUT) {               // geometry must be a closed solid (a wall with thickness)
  const m = material.clone(); m.clippingPlanes = [plane]; m.clipShadows = true;
  const o = mesh(geometry, m, parent);
  const back = new THREE.Mesh(geometry, SECT); back.castShadow = back.receiveShadow = false; o.add(back);   // the cut face
  return o;
}
// a wall with a gap where a pipe joins it (angles in degrees; LatheGeometry puts x = r·sin φ, z = r·cos φ, so +x is φ = 90°)
const wall = (ri, ro, y0, y1) => [[ri, y1], [ri, y0], [ro, y0], [ro, y1], [ri, y1]].map(([r, y]) => new THREE.Vector2(r, y));   // counter-clockwise: faces point out
const sector = (prof, a0, a1, seg = 56) => new THREE.LatheGeometry(prof, seg, a0 * Math.PI / 180, (a1 - a0) * Math.PI / 180);
// e.g. a chamber wall with a 70° opening facing +x between y = 29 and 51: sector(wall(18, 20, 29, 51), 125, 415)

// ---------- 2. particles along a path, speed = flux / area ----------
// NODES: [x, y, outer radius, inner radius] in the part's frame; resample to 1 mm
function buildPath(NODES) {
  const P = { x: [], y: [], tx: [], ty: [], ro: [], ri: [] };
  for (let i = 0; i < NODES.length - 1; i++) {
    const [x0, y0, r0, i0] = NODES[i], [x1, y1, r1, i1] = NODES[i + 1];
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L));
    for (let k = 0; k < n; k++) { const u = k / n; P.x.push(lerp(x0, x1, u)); P.y.push(lerp(y0, y1, u)); P.tx.push((x1 - x0) / L); P.ty.push((y1 - y0) / L); P.ro.push(lerp(r0, r1, u)); P.ri.push(lerp(i0, i1, u)); }
  }
  P.n = P.x.length; return P;
}
const area = (P, s) => { const i = Math.min(P.n - 1, Math.floor(s)); return Math.PI * Math.max(P.ro[i] ** 2 - P.ri[i] ** 2, 12); };
// a particle keeps (u, th) for life: its place in the cross-section; th in [π − .3, 2π + .3] keeps it in the visible (back) half
function place(P, s, u, th, out) {
  const i = clamp(Math.floor(s), 0, P.n - 2), f = s - i, x = lerp(P.x[i], P.x[i + 1], f), y = lerp(P.y[i], P.y[i + 1], f);
  const rad = lerp(P.ri[i] ? P.ri[i] + 1.1 : 0, P.ro[i] - 1.1, u);
  return out.set(x - P.ty[i] * rad * Math.cos(th), y + P.tx[i] * rad * Math.cos(th), rad * Math.sin(th));
}
// fixed-step simulation, re-run from 0 when time goes backwards: deterministic for chunked renders
const SR = 120, SIM = { n: -1 };
function simTo(t, reset, step) { const n = Math.round(t * SR); if (SIM.n < 0 || n < SIM.n) { reset(SIM); SIM.n = 0; } while (SIM.n < n) { step(SIM, SIM.n / SR, 1 / SR); SIM.n++; } }
// in step(): for each particle  p.s += Q(t) / area(P, p.s) * dtau,  with dtau = dt * (1 - .86 * slowMotion(t))

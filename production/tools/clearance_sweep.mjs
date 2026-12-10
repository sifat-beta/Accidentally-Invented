// clearance.mjs <film> [t0 t1 step | t...] : sweep the film for overlapping solids (window.CLEAR); exit 1 if any
import path from 'path';
const LIB = process.env.LIB || path.join(process.env.HOME, 'lemo-opuscar');
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const [dir, ...a] = process.argv.slice(2);
let times = a.map(Number);
if (a.length === 3 && +a[2] < +a[1] && +a[2] < 2) { times = []; for (let t = +a[0]; t <= +a[1] + 1e-9; t += +a[2]) times.push(+t.toFixed(3)); }
const { browser, page } = await openDemo(dir, { w: 540, h: 960 });
let bad = 0; const T = Date.now();
for (const t of times) {
  const r = await page.evaluate(t => window.CLEAR(t), t);
  if (r.length) { bad++; console.log(`t=${t}`); for (const x of r) console.log(`   ${x.a} in ${x.b}: ${x.n}/${x.of} at ${x.at}`); }
}
console.log(`${times.length} frames, ${bad} with overlaps, ${((Date.now() - T) / 1000).toFixed(0)}s`);
await browser.close(); closeServer(); process.exit(bad ? 1 : 0);

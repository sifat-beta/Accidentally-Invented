// render.mjs: one browser → one capped x264 encoder, in resumable 10 s chunks, joined losslessly → out/video.mp4
// usage: LIB=<lemo-opuscar> node render.mjs     (the library's video.mjs runs one encoder per worker; on an 8 GB M1 they starve the browser's compositor and screenshots time out)
import fs from 'fs'; import path from 'path'; import { spawn, execFileSync } from 'child_process';
const LIB = process.env.LIB; if (!LIB) { console.error('set LIB'); process.exit(2); }
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const P = path.dirname((await import('url')).fileURLToPath(import.meta.url)), C = path.join(P, 'out', 'chunks'); fs.mkdirSync(C, { recursive: true });
const FPS = 60, DUR = +(process.env.DUR || 141), STEP = +(process.env.STEP || 10);
const frames = f => { try { return parseInt(execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', f]).toString()); } catch { return 0; } };
let { browser, page } = await openDemo(P, { w: 1080, h: 1920 });
const list = []; const T = Date.now();
for (let t = 0; t < DUR; t += STEP) {
  const d = Math.min(STEP, DUR - t), want = Math.round(d * FPS), f = path.join(C, `c_${String(t).padStart(3, '0')}.mp4`);
  list.push(`file '${path.basename(f)}'`);
  if (fs.existsSync(f) && frames(f) === want) { console.log(`chunk ${t} kept`); continue; }
  for (let attempt = 1; ; attempt++) {
    try {
      const tmp = f + '.part.mp4';
      const ff = spawn('nice', ['-n', '10', 'ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-threads', '3', '-pix_fmt', 'yuv420p', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
      const closed = new Promise(r => ff.on('close', r));
      for (let i = 0; i < want; i++) {
        await page.evaluate(x => window.render(x), t + i / FPS);
        const buf = await page.screenshot({ type: 'jpeg', quality: 95, timeout: 120000 });
        if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      }
      ff.stdin.end(); const code = await closed;
      { const n = frames(tmp); if (code !== 0 || n !== want) throw new Error(`encode failed (exit ${code}, ${n}/${want} frames)`); }
      fs.renameSync(tmp, f); console.log(`chunk ${t} done  ${((Date.now() - T) / 1000).toFixed(0)}s`); break;
    } catch (e) {
      console.error(`chunk ${t} attempt ${attempt}: ${String(e.message).split('\n')[0]}`); if (attempt >= 3) process.exit(1);
      try { await browser.close(); } catch {} ({ browser, page } = await openDemo(P, { w: 1080, h: 1920 }));
    }
  }
}
await browser.close(); closeServer();
fs.writeFileSync(path.join(C, 'list.txt'), list.join('\n') + '\n');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c', 'copy', path.join(P, 'out', 'video.mp4')], { cwd: C });
console.log('video:', path.join(P, 'out', 'video.mp4'), `${((Date.now() - T) / 1000).toFixed(0)}s`);

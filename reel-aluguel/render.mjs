// Uso:
//   node render.mjs frames 1.9 4.5 ...   -> PNGs de aprovação em resultados/frames/
//   node render.mjs video                -> resultados/roxxo-aluguel-sem-audio.mp4
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'resultados');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/index.html`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('ERRO NA PÁGINA:', e.message));
await page.goto(url);
await page.evaluate(() => window.ready);

const grab = async (t) => {
  const b64 = await page.evaluate((t) => { window.seek(t, 4); return document.getElementById('c').toDataURL('image/png').split(',')[1]; }, t);
  return Buffer.from(b64, 'base64');
};

const [mode, ...args] = process.argv.slice(2);
if (mode === 'frames') {
  const dir = path.join(OUT, 'frames');
  fs.mkdirSync(dir, { recursive: true });
  for (const a of args) {
    const [name, ts] = a.includes('=') ? a.split('=') : [`t${a}`, a];
    fs.writeFileSync(path.join(dir, `${name}.png`), await grab(parseFloat(ts)));
    console.log('quadro', name, ts);
  }
} else if (mode === 'video') {
  const fps = 30, total = 50 * fps;
  const file = path.join(OUT, 'roxxo-aluguel-sem-audio.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'medium', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < total; f++) {
    const buf = await grab(f / fps);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 150 === 0) console.log(`quadro ${f}/${total}`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log('ok', file);
}
await browser.close();
server.close();

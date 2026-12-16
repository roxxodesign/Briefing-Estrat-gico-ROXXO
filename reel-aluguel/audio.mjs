// Trilha original sintetizada em código, 120 BPM, com efeitos nos eventos da linha do tempo.
// Gera resultados/trilha.wav (normalizada a -14 LUFS) e beats.json.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'timeline.js'), 'utf8'), ctx);
const TL = ctx.TL;

const SR = 48000, DUR = TL.DURATION, N = SR * DUR, B = TL.beat;
const L = new Float32Array(N), R = new Float32Array(N);

// mulberry32: ruído com seed, nunca Math.random
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rnd = mulberry32(20261216);
const noise = new Float32Array(SR * 2).map(() => rnd() * 2 - 1);

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function add(t0, len, fn, gain = 1, pan = 0) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(len * SR);
  const gl = gain * Math.min(1, 1 - pan), gr = gain * Math.min(1, 1 + pan);
  for (let i = 0; i < n; i++) {
    const j = s0 + i; if (j < 0 || j >= N) continue;
    const v = fn(i / SR, i);
    L[j] += v * gl; R[j] += v * gr;
  }
}
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));

// instrumentos
const kick = (t0, g = 0.9) => add(t0, 0.45, (t) => Math.sin(2 * Math.PI * (48 * t + (110 / 28) * (1 - Math.exp(-t * 28)))) * env(t, 0.002, 0.12), g);
const hat = (t0, g = 0.12, pan = 0.2) => add(t0, 0.06, (t, i) => noise[i % noise.length] * env(t, 0.001, 0.012) * (i % 2 ? 1 : -0.6), g, pan);
const clap = (t0, g = 0.25) => add(t0, 0.2, (t, i) => noise[(i * 3) % noise.length] * (env(t, 0.001, 0.05) + 0.4 * env(Math.max(0, t - 0.012), 0.001, 0.02)), g, -0.1);
const pluck = (t0, m, len = 0.4, g = 0.18, pan = 0) => add(t0, len, (t) => { const f = mtof(m); return (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(4 * Math.PI * f * t)) * env(t, 0.004, len / 4); }, g, pan);
const bass = (t0, m, len, g = 0.32) => add(t0, len, (t) => { const f = mtof(m); return Math.tanh(1.6 * (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(2 * Math.PI * 2 * f * t))) * Math.min(1, t / 0.01) * Math.min(1, (len - t) / 0.05); }, g);
const pad = (t0, notes, len, g = 0.06) => notes.forEach((m, k) => add(t0, len, (t) => { const f = mtof(m) * (1 + 0.002 * Math.sin(t * 3 + k)); const a = Math.min(1, t / 0.6) * Math.min(1, (len - t) / 0.6); return (Math.sin(2 * Math.PI * f * t) + 0.2 * Math.sin(2 * Math.PI * 3 * f * t)) * a; }, g, (k - 1) * 0.3));
const thud = (t0, g = 0.6) => { add(t0, 0.3, (t) => Math.sin(2 * Math.PI * (70 + 80 * Math.exp(-t * 30)) * t) * env(t, 0.002, 0.07), g); add(t0, 0.08, (t, i) => noise[(i * 7) % noise.length] * env(t, 0.001, 0.015), g * 0.3); };
const click = (t0, g = 0.25) => add(t0, 0.03, (t, i) => (noise[(i * 5) % noise.length] * 0.6 + Math.sin(2 * Math.PI * 1800 * t)) * env(t, 0.0005, 0.006), g);
const buzz = (t0, len, g = 0.08) => add(t0, len, (t) => Math.sign(Math.sin(2 * Math.PI * 120 * t)) * 0.5 * Math.min(1, t / 0.005) * Math.min(1, (len - t) / 0.005), g);
const pop = (t0, g = 0.3) => add(t0, 0.12, (t) => Math.sin(2 * Math.PI * (500 + 900 * Math.exp(-t * 40)) * t) * env(t, 0.002, 0.03), g);
const whoosh = (t0, len, g = 0.18, up = true) => add(t0, len, (t, i) => { const k = t / len; const a = up ? Math.pow(k, 2) : 1 - k; let v = 0; for (let h = 0; h < 4; h++) v += noise[(i * (h + 3)) % noise.length]; return v * 0.25 * a * Math.min(1, (len - t) / 0.03); }, g);
const shimmer = (t0, len, base = 84, g = 0.06) => { for (let k = 0; k < len / 0.0625; k++) pluck(t0 + k * 0.0625, base + [0, 4, 7, 12, 16, 12, 7, 4][k % 8], 0.25, g, ((k % 4) - 1.5) * 0.3); };
const ding = (t0, g = 0.16) => { pluck(t0, 88, 1.2, g); pluck(t0 + 0.12, 84, 1.4, g * 0.8); };

// ---------- arranjo ----------
// Cena 1: vitrine acesa, pad leve e tique-taque; a luz falha e tudo cai.
pad(0, [57, 60, 64], 1.55, 0.05);
for (let b = 0; b < 3; b++) hat(b * B, 0.1);
[0, 0.06, 0.12, 0.2, 0.26, 0.33, 0.4].forEach((d, k) => { click(TL.lightFlickerStart + d, 0.3); if (k % 2 === 0) buzz(TL.lightFlickerStart + d, 0.05); });
kick(TL.title1In, 1.0); bass(TL.title1In, 33, 1.4, 0.35);

// Cenas 2–3: groove contido em Lá menor
const minorProg = [45, 45, 41, 43]; // A, A, F, G
for (let t = 3; t < 16; t += B) {
  const beatN = Math.round(t / B);
  if (beatN % 4 === 0 || beatN % 4 === 3) kick(t, 0.6);
  hat(t + B / 2, 0.07);
  if (beatN % 4 === 0) { const r = minorProg[Math.floor((t - 3) / 2) % 4]; bass(t, r - 12, 1.8, 0.22); pad(t, [r + 12, r + 15, r + 19], 2, 0.03); }
}
for (let i = 0; i < 4; i++) thud(TL.rearrangeStart + (3 - i) * 0.1 + 0.5, 0.45);
pop(TL.bubble3In, 0.35);
kick(TL.title3In, 0.9);

// Cena 4: subida durante a panorâmica, brilho da chave, R acende e o acorde abre em Dó maior
whoosh(TL.panStart - 0.5, 2.0, 0.16);
shimmer(TL.keyIn, TL.keySpinEnd - TL.keyIn + 0.5, 84, 0.05);
[0, 0.06, 0.14, 0.2, 0.3, 0.36, 0.45].forEach((d) => click(TL.signFlicker + d, 0.3));
kick(TL.signOn, 1.0); pad(TL.signOn, [60, 64, 67, 72], 3.5, 0.06); bass(TL.signOn, 36, 3.0, 0.3);
for (let t = 21; t < 24; t += B) hat(t + B / 2, 0.08);

// Cenas 5–6: groove pra frente em Dó maior; cada peça da fachada tem seu som
const majorProg = [48, 43, 45, 41]; // C, G, Am, F
for (let t = 24; t < 42.5; t += B) {
  const beatN = Math.round(t / B);
  kick(t, 0.75);
  hat(t + B / 2, 0.11);
  if (beatN % 2 === 1) clap(t, 0.22);
  if (beatN % 4 === 0) { const r = majorProg[Math.floor((t - 24) / 2) % 4]; bass(t, r - 12, 0.45, 0.26); bass(t + 1, r - 12, 0.45, 0.22); pad(t, [r + 12, r + 16, r + 19], 2, 0.03); }
}
const melody = [72, 76, 79, 76, 74, 72, 74, 76];
[TL.signMorph, TL.wallsUp, TL.vitrineUp, TL.counterUp, TL.doorUp].forEach((t0, k) => { pluck(t0, melody[k], 0.5, 0.2); whoosh(t0 - 0.25, 0.3, 0.08); });
[0, 0.06, 0.14, 0.2, 0.3, 0.36, 0.45].forEach((d) => click(TL.vitrineLight + d, 0.25));
[0.1, 0.2, 0.3].forEach((d, k) => pluck(TL.counterUp + d, 79 + k * 2, 0.3, 0.14));
TL.boxesIn.forEach((t0, k) => { whoosh(t0, 0.6, 0.08); thud(t0 + 0.9, 0.4); pluck(t0 + 0.9, 84 + [0, 4, 7, 12][k], 0.3, 0.1); });
pluck(TL.ownerWave, 88, 0.6, 0.12);
whoosh(TL.zoomStart - 0.3, 0.8, 0.1, false);
pop(TL.bubble6In, 0.35);
ding(TL.clientsEnter + 0.3); ding(TL.clientsEnter + 0.6, 0.12);

// Cena 7: fundo preto, chave, R, assinatura
whoosh(TL.worldFade - 0.3, 0.9, 0.12, false);
shimmer(TL.key7In, TL.key7ToR - TL.key7In, 79, 0.05);
kick(TL.key7ToR, 1.0); bass(TL.key7ToR, 36, 1.0, 0.3);
whoosh(TL.wordmark - 0.3, 0.45, 0.12);
pad(TL.wordmark, [60, 64, 67, 71, 74], 4.5, 0.05);
pop(TL.handleIn, 0.3); pluck(TL.handleIn, 84, 0.8, 0.14);
for (let t = 46; t < 49.5; t += B) hat(t + B / 2, 0.05);
pluck(TL.questionIn, 76, 1.0, 0.12); pluck(TL.questionIn + 0.1, 79, 1.0, 0.1);
pad(TL.questionIn, [57, 64, 67, 72], 2, 0.05);

// fade final
for (let i = Math.floor(49.2 * SR); i < N; i++) { const g = 1 - (i - 49.2 * SR) / (0.8 * SR); L[i] *= g; R[i] *= g; }

// ---------- saída ----------
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.round((L[i] / peak) * 0.9 * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round((R[i] / peak) * 0.9 * 32767), 46 + i * 4);
}
const raw = path.join(ROOT, 'resultados', 'trilha-bruta.wav');
fs.writeFileSync(raw, buf);
const outWav = path.join(ROOT, 'resultados', 'trilha.wav');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11', '-ar', '48000', outWav]);
fs.unlinkSync(raw);

const beats = []; for (let t = 0; t < DUR; t += B) beats.push({ t, downbeat: Math.round(t / B) % 4 === 0 });
fs.writeFileSync(path.join(ROOT, 'beats.json'), JSON.stringify({ bpm: TL.BPM, beats }, null, 0));
console.log('ok', outWav);

// armor clang takes for shots glancing off invulnerable plating: node tools/sfx/preview-clang.js OUTDIR
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..', '..'), out = process.argv[2] || '.';
const ctx = { Math, Float32Array, console };
vm.createContext(ctx);
const pick = (src, name) => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };
const bank = fs.readFileSync(path.join(root, 'src/game/03a-sfx-bank.js'), 'utf8');
const bv = fs.readFileSync(path.join(root, 'src/game/03c-boss-voice.js'), 'utf8');
const bvLines = bv.split('\n').filter(l => /^const bv(F|Env) =/.test(l)).join('\n');
vm.runInContext(['mulberry', 'svf', 'wobble'].map(n => pick(bank, n)).join('\n') + '\n' + ['bvOsc', 'bvNoise', 'bvAdd', 'bvHit'].map(n => pick(bv, n)).join('\n') + '\n' + bvLines + '\n' +
  fs.readFileSync(path.join(root, 'src/game/03d-enemy-voice.js'), 'utf8') + '\nthis.EV = ENEMY_VOICE; this.st = evStereo;' + `
// struck plate: a few inharmonic modes (thick bar ratios), each dying fast, so it reads as steel, not a note
function evModes(o, t0, f, dec, g, sr, rnd) {
  const R = [1, 2.32, 3.86, 5.41, 7.1], i0 = Math.floor(t0 * sr), n = Math.floor(dec * 7 * sr);
  R.forEach((r, k) => { const fq = f * r * (1 + (rnd() - 0.5) * 0.04), d = dec / (1 + k * 0.6), a = g / (1 + k * 0.5), ph = rnd() * 6.28;
    for (let j = 0; j < n && i0 + j < o.length; j++) { const t = j / sr; o[i0 + j] += Math.sin(6.283 * fq * t + ph) * Math.exp(-t / d) * a; } });
}
this.CL = {
  plate(sr, seed) {           // A: thick plate. a dull heavy clank, the shot just stops dead
    const rnd = mulberry(seed), o = evMono(0.16, sr);
    bvHit(o, 0, 3200, 0.003, 1.1, rnd, sr, 0);
    evModes(o, 0, 520 + rnd() * 90, 0.022, 0.9, sr, rnd);
    evPunch(o, 0, 150, 0.012, 0.6, sr);
    evNoise(o, 0, 0.05, 1800, 700, 1.5, 1, evExp(0.01), 0.5, sr, rnd);
    return evFade(evNorm(evLP(evDrive(o, 3.5), 5200, sr), 0.5), sr);
  },
  spall(sr, seed) {           // B: hardened shell. a sharp clink and a spray of grit as the shot shatters on it
    const rnd = mulberry(seed), o = evMono(0.14, sr);
    bvHit(o, 0, 6500, 0.002, 1.3, rnd, sr, 0);
    evModes(o, 0, 1150 + rnd() * 200, 0.016, 0.7, sr, rnd);
    evNoise(o, 0.003, 0.06, 6000, 3000, 1.2, 2, evExp(0.014), 0.55, sr, rnd);
    const ts = []; for (let k = 0; k < 3; k++) ts.push(0.012 + k * 0.014 + rnd() * 0.01);
    evClicks(o, ts, 7000, 0.25, sr, rnd);
    return evFade(evNorm(evLP(evDrive(o, 3), 7500, sr), 0.42), sr);
  },
  glance(sr, seed) {          // C: hull glance. a clank with a short steel ring, and a ragged scrape as it skids off
    const rnd = mulberry(seed), o = evMono(0.2, sr);
    bvHit(o, 0, 4200, 0.003, 1.2, rnd, sr, 0);
    evModes(o, 0, 760 + rnd() * 140, 0.04, 0.75, sr, rnd);
    evPunch(o, 0, 130, 0.01, 0.4, sr);
    evGristle(o, 0.006, 0.07, 3200, 0.5, 600, sr, rnd);
    evNoise(o, 0.006, 0.09, 4000, 1500, 2, 1, evExp(0.025), 0.35, sr, rnd);
    return evFade(evNorm(evLP(evDrive(o, 3), 6000, sr), 0.45), sr);
  },
};`, ctx);
const sr = 44100;
function wav(file, m) {
  const n = m.length, b = Buffer.alloc(44 + n * 4); let o = 44;
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { const v = Math.round(Math.max(-1, Math.min(1, m[i])) * 32000); b.writeInt16LE(v, o); b.writeInt16LE(v, o + 2); o += 4; }
  fs.writeFileSync(file, b);
}
// one hit, a pause, then a stream as the gun would fire into it (a hit every 65 ms, six variants rotating, slight level wobble)
for (const k of Object.keys(ctx.CL)) {
  const vars = [1, 2, 3, 4, 5, 6].map(s => ctx.CL[k](sr, 100 + s)), mix = new Float32Array(Math.floor(2.6 * sr));
  const put = (v, t, g) => { const i0 = Math.floor(t * sr); for (let j = 0; j < v.length && i0 + j < mix.length; j++) mix[i0 + j] += v[j] * g; };
  put(vars[0], 0.05, 1);
  for (let i = 0; i < 24; i++) put(vars[i % 6], 0.6 + i * 0.065 + (i % 3) * 0.004, 0.75 + 0.25 * ((i * 7) % 5) / 4);
  let pk = 0; for (const v of mix) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < mix.length; i++) mix[i] *= 0.6 / pk;
  wav(path.join(out, 'clang-' + k + '.wav'), mix); console.log(k, 'ok');
}

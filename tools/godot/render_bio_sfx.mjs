// Renders the bio stage's synthesized sounds (bone snap, arm tear, hull shear, death groan) to WAV files for the
// Godot port. The voices copy bioSfx in src/game/03b-bio-sfx.js (HTML reference build): sv() is an oscillator with a
// pitch sweep and an optional low-pass, sn() is filtered noise, crackle() is a scatter of short noise grains. The
// room send ("verb") goes through a small Schroeder reverb; "dirt" is a soft overdrive. Usage:
//   node tools/godot/render_bio_sfx.mjs godot/audio/sfx
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const SR = 44100, out = process.argv[2] || '.';
let rs = 7; const rnd = () => { rs = (rs * 1103515245 + 12345) & 0x7fffffff; return rs / 0x7fffffff; };
function biquad(type, q) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x, f) => {
    const w = 2 * Math.PI * Math.min(f, SR * 0.45) / SR, c = Math.cos(w), s = Math.sin(w);
    const Q = type === 'bandpass' ? (q || 1) : Math.max(0.5, Math.pow(10, (q ?? 1) / 20)), a = s / (2 * Q);
    let b0, b1, b2; const a0 = 1 + a, a1 = -2 * c, a2 = 1 - a;
    if (type === 'lowpass') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
    else if (type === 'highpass') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
    else { b0 = a; b1 = 0; b2 = -a; }
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y; return y;
  };
}
const expR = (v0, v1, u) => v0 * Math.pow(v1 / v0, Math.min(1, Math.max(0, u)));
function env(t, vol, att, dur) { if (t < 0 || t > dur) return 0; return t < att ? expR(0.0001, vol, t / att) : expR(vol, 0.0001, (t - att) / (dur - att)); }
function mk(len) { return { dry: new Float32Array(Math.ceil(len * SR)), wet: new Float32Array(Math.ceil(len * SR)) }; }
const drive = (x) => Math.tanh(x * 2.5) / Math.tanh(2.5);
function wave(type, ph) { const p = ph - Math.floor(ph); return type === 'sine' ? Math.sin(2 * Math.PI * p) : type === 'square' ? (p < 0.5 ? 1 : -1) : type === 'triangle' ? 1 - 4 * Math.abs(p - 0.5) : 2 * p - 1; }
function sv(B, type, f0, f1, dur, vol, o = {}) {
  const at = o.delay || 0, lp = o.lp ? biquad('lowpass', o.q) : null; let ph = 0;
  for (let i = Math.floor(at * SR); i < B.dry.length; i++) {
    const t = i / SR - at; if (t > dur + 0.05) break;
    const f = f1 && f1 !== f0 ? expR(f0, Math.max(20, f1), t / (o.sweep || dur)) : f0; ph += f / SR;
    let v = wave(type, ph); if (lp) v = lp(v, o.lp1 ? expR(o.lp, o.lp1, t / dur) : o.lp);
    v *= env(t, vol, o.attack || 0.003, dur); if (o.dirt) v = drive(v * 3) / 3;
    B.dry[i] += v; if (o.verb) B.wet[i] += v * o.verb;
  }
}
function sn(B, dur, vol, type, f0, f1, o = {}) {
  const at = o.delay || 0, fl = biquad(type, o.q); let br = 0;
  for (let i = Math.floor(at * SR); i < B.dry.length; i++) {
    const t = i / SR - at; if (t > dur + 0.05) break;
    let x = rnd() * 2 - 1; if (o.brown) { br = (br + 0.02 * x) / 1.02; x = br * 3.5; }
    let v = fl(x, f1 && f1 !== f0 ? expR(f0, f1, t / dur) : f0) * env(t, vol, o.attack || 0.002, dur);
    if (o.dirt) v = drive(v * 3) / 3;
    B.dry[i] += v; if (o.verb) B.wet[i] += v * o.verb;
  }
}
function crackle(B, n, spread, vol, delay) { for (let i = 0; i < n; i++) sn(B, 0.012 + rnd() * 0.02, vol * (0.5 + rnd() * 0.5), 'bandpass', 1500 + rnd() * 4000, 0, { q: 2, delay: (delay || 0) + rnd() * spread }); }
function reverb(x) {   // Schroeder: four combs into two allpasses, about a 1.4 s tail
  const y = new Float32Array(x.length), combs = [1557, 1617, 1491, 1422].map(d => ({ d, b: new Float32Array(d), i: 0 }));
  const aps = [225, 556].map(d => ({ d, b: new Float32Array(d), i: 0 }));
  for (let n = 0; n < x.length; n++) {
    let s = 0; for (const c of combs) { const o = c.b[c.i]; c.b[c.i] = x[n] + o * 0.84; c.i = (c.i + 1) % c.d; s += o; }
    s *= 0.25; for (const a of aps) { const o = a.b[a.i]; a.b[a.i] = s + o * 0.5; a.i = (a.i + 1) % a.d; s = o - s * 0.5; }
    y[n] = s;
  }
  return y;
}
function save(name, B) {
  const w = reverb(B.wet), n = B.dry.length, mix = new Float32Array(n); let pk = 0;
  for (let i = 0; i < n; i++) { mix[i] = B.dry[i] + w[i] * 0.9; pk = Math.max(pk, Math.abs(mix[i])); }
  let end = n; while (end > 1 && Math.abs(mix[end - 1]) < 0.0005) end--;
  const g = pk > 0.89 ? 0.89 / pk : 1, buf = Buffer.alloc(44 + end * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + end * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(end * 2, 40);
  for (let i = 0; i < end; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, mix[i] * g)) * 32767), 44 + i * 2);
  writeFileSync(join(out, name + '.wav'), buf); console.log(name, (end / SR).toFixed(2) + ' s', 'peak', pk.toFixed(2));
}
function snap(B, big) {
  const k = big ? 1 : 0.6;
  sn(B, 0.012, 0.32 * k, 'highpass', 3500, 0); sn(B, 0.06, 0.2 * k, 'bandpass', 2800, 1200, { q: 4 });
  crackle(B, big ? 7 : 4, 0.06, 0.12 * k); sv(B, 'sine', 210, 70, 0.14, 0.3 * k, { dirt: true });
  sv(B, 'sawtooth', 150, 96, 0.28, 0.05 * k, { lp: 700, q: 9, delay: 0.04, verb: 0.3 });
}
let B = mk(1.4); snap(B, false); save('bio_snap', B);
B = mk(1.4); snap(B, true); save('bio_snap_big', B);
B = mk(2.2);
sn(B, 0.42, 0.34, 'bandpass', 1400, 160, { q: 2.2, attack: 0.01, brown: true, dirt: true });
sn(B, 0.3, 0.12, 'bandpass', 3200, 700, { q: 3, delay: 0.03 }); crackle(B, 9, 0.38, 0.16);
sv(B, 'sawtooth', 96, 38, 0.7, 0.12, { lp: 420, lp1: 120, q: 6, verb: 0.5 }); sv(B, 'sine', 70, 32, 0.5, 0.35, { dirt: true, delay: 0.05 });
save('bio_tear', B);
B = mk(2.6);
sv(B, 'sawtooth', 124, 62, 0.9, 0.22, { lp: 900, lp1: 300, q: 8, verb: 0.7 }); sv(B, 'sawtooth', 125.4, 62.8, 0.9, 0.16, { lp: 900, lp1: 300, q: 8 });
sn(B, 0.5, 0.2, 'bandpass', 500, 1800, { q: 5, attack: 0.3 }); snap(B, true); save('bio_shear', B);
B = mk(4.4);
sv(B, 'sawtooth', 150, 58, 2.6, 0.26, { lp: 1100, lp1: 260, q: 10, attack: 0.25, verb: 0.8 });
sv(B, 'sawtooth', 151.8, 57, 2.6, 0.18, { lp: 1100, lp1: 260, q: 10, attack: 0.25 });
sv(B, 'square', 75, 30, 2.4, 0.12, { lp: 400, q: 4, attack: 0.3, dirt: true });
sn(B, 2.2, 0.16, 'bandpass', 700, 260, { q: 7, attack: 0.4, verb: 0.6 }); crackle(B, 12, 1.6, 0.14);
save('bio_groan', B);
// the star medal caught (03b-bio-sfx.js medal): a heavy struck clank, bronze dull and short, silver brighter, gold
// rings longer with a second clank. Rendered at chain level 0; sfx.gd raises the speed 2^(lv/36) as the chain climbs.
// Appended last so the seeded noise of the renders above stays the same.
for (let T = 0; T < 3; T++) {
  B = mk(1.6);
  const f = [430, 520, 610][T], ring = [0.09, 0.14, 0.24][T];
  sv(B, 'sine', 170, 70, 0.1, 0.2, { dirt: true });
  sv(B, 'triangle', f, f * 0.97, ring, 0.09, { verb: 0.25 });
  sv(B, 'sine', f * 2.31, 0, ring * 0.7, 0.05);
  sv(B, 'sine', f * 3.87, 0, ring * 0.4, 0.025 + 0.01 * T);
  sn(B, 0.03, 0.16, 'bandpass', 2600, 900, { q: 3 });
  if (T === 2) { sv(B, 'triangle', f * 1.5, 0, 0.3, 0.05, { delay: 0.07, verb: 0.45 }); sv(B, 'sine', f * 3.46, 0, 0.18, 0.02, { delay: 0.07 }); }
  save('bio_medal' + T, B);
}
// gold coins (03b-bio-sfx.js coin and cancel): one coin arriving at the ship, rendered at the first pitch (sfx.gd climbs
// it with the count); the flash turning the board to gold, rendered for a middling board (k 0.6). Appended last too.
{
  const mid = (n) => 440 * Math.pow(2, (n - 69) / 12);
  B = mk(0.5);
  const f = mid(88);
  sv(B, 'sine', f, 0, 0.08, 0.075, { verb: 0.2 });
  sv(B, 'sine', f * 2.76, 0, 0.04, 0.035);
  sv(B, 'triangle', f * 0.5, 0, 0.05, 0.03);
  sn(B, 0.01, 0.07, 'highpass', 6000, 0);
  save('bio_coin', B);
  B = mk(1.6);
  const k = 0.6, m = 6 + Math.round(k * 8);
  sn(B, 0.35 + 0.2 * k, 0.12 + 0.1 * k, 'highpass', 2500, 9000, { attack: 0.05, verb: 0.6 });
  for (let i = 0; i < m; i++) {
    const g = mid(84 + [0, 3, 7, 10, 12, 15, 19, 22][i % 8] + 12 * Math.floor(i / 8));
    sv(B, 'sine', g, 0, 0.22, 0.05 + 0.03 * k, { delay: 0.05 + i * 0.03, verb: 0.5 });
    sv(B, 'sine', g * 2.76, 0, 0.08, 0.02, { delay: 0.05 + i * 0.03 });
  }
  save('bio_cancel', B);
}

// Pat's Dec 18 play notes, appended last again so the seeded renders above stay the same: the story typing
// blip (03-sound-effects.js blip: square, Wren 494 / Maro 740, low-pass 3200), the Focus rack (03b-fold-rack.js
// rackRender pump/bolt, seeds 61/62 as the HTML bank), and the laser charge/fire voices (laserCharge at a
// 1 s warn, sfx.gd stretches it to the beam's warn; laserFire at burn 2 s, width 3).
for (const [who, f] of [['wren', 494], ['maro', 740]]) {
  B = mk(0.2); sv(B, 'square', f, 0, 0.035, 0.3, { lp: 3200 }); save('bio_blip_' + who, B);
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function svf(x, fc, q, mode, sr) {   // 03a-sfx-bank.js: state-variable filter, mode 0 low, 1 band, 2 high
  const y = new Float32Array(x.length); let lo = 0, bd = 0, f = 0; const damp = 1 / (q || 0.7);
  for (let i = 0; i < x.length; i++) {
    if ((i & 15) === 0) f = 2 * Math.sin(Math.PI * Math.min(0.24, fc(i) / sr));
    lo += f * bd; const hi = x[i] - lo - damp * bd; bd += f * hi;
    y[i] = mode === 0 ? lo : mode === 1 ? bd : hi;
  }
  return y;
}
function rackRender(kind, seed, sr) {   // 03b-fold-rack.js, verbatim parts
  const rnd = mulberry(seed), n = Math.floor(0.5 * sr), o = new Float32Array(n);
  const noiseArr = (m) => { const a = new Float32Array(m); for (let i = 0; i < m; i++) a[i] = rnd() * 2 - 1; return a; };
  const add = (t0, s) => { const i0 = Math.floor(t0 * sr); for (let i = 0; i < s.length && i0 + i < n; i++) o[i0 + i] += s[i]; };
  const envAt = (i, m, att) => { const g = Math.pow(1e-4, i / Math.max(1, m - 1)); const a = att * sr; return a > 0 && i < a ? g * i / a : g; };
  const click = (t0, vol, dec, hp) => { const m = Math.floor(0.03 * sr), s = svf(noiseArr(m), () => hp, 0.7, 2, sr); for (let i = 0; i < m; i++) s[i] *= vol * Math.exp(-i / (dec * sr)); add(t0, s); };
  const metal = (t0, freqs, vol, dec) => {
    const m = Math.floor(dec * 6 * sr), x = new Float32Array(m); for (let i = 0; i < 40; i++) x[i] = rnd() * 2 - 1;
    const s = new Float32Array(m);
    freqs.forEach((f, k) => { const r = svf(x, () => f, 30 + 10 * k, 1, sr); for (let i = 0; i < m; i++) s[i] += r[i] * vol / (1 + 0.5 * k); });
    for (let i = 0; i < m; i++) s[i] *= Math.exp(-i / (dec * sr));
    add(t0, s);
  };
  const nz = (t0, d, vol, mode, f0, f1, q, att) => {
    const m = Math.floor(d * sr), s = svf(noiseArr(m), (i) => f0 * Math.pow(f1 / f0, i / m), q, mode, sr), k = mode === 1 ? 1 / q : 1;
    for (let i = 0; i < m; i++) s[i] *= k * envAt(i, m, att);
    add(t0, s);
  };
  const thump = (t0, f0, d, vol, slide) => {
    const m = Math.floor(d * sr), s = new Float32Array(m); let ph = 0;
    for (let i = 0; i < m; i++) { ph += 2 * Math.PI * f0 * Math.pow(slide, i / m) / sr; s[i] = Math.sin(ph) * vol * envAt(i, m, 0.001); }
    add(t0, s);
  };
  const chick = (t, p, v, rattle) => {
    click(t, 0.9 * v, 0.003, 2500); nz(t, 0.045, 0.30 * v, 1, 4200 * p, 2200 * p, 1.6, 0.001);
    metal(t, [2950 * p, 4310 * p, 6120 * p], 0.12 * v, 0.02);
    for (let r = 0; r < rattle; r++) click(t + 0.009 + 0.007 * r, 0.35 * v / (r + 1), 0.002, 3000);
  };
  const chack = (t, p, v, body, ring) => {
    click(t, 1.2 * v, 0.005, 1200); nz(t, 0.03, 0.45 * v, 1, 2300 * p, 1200 * p, 1.4, 0.0005);
    metal(t, [1180 * p, 1870 * p, 2760 * p, 3990 * p], 0.16 * v, ring);
    thump(t, body, 0.09, 0.55 * v, 0.6); click(t + 0.011, 0.45 * v, 0.003, 1800);
  };
  if (kind === 'pump') { chick(0, 0.9, 1, 2); nz(0.03, 0.08, 0.06, 1, 1800, 1300, 2, 0.01); chack(0.12, 1, 1, 120, 0.03); }
  else { chick(0, 1.15, 0.9, 3); chack(0.12, 1.2, 0.9, 150, 0.022); }
  let pk = 1e-9; for (let i = 0; i < n; i++) { o[i] = Math.tanh(o[i] * 1.6) / Math.tanh(1.6); pk = Math.max(pk, Math.abs(o[i])); }
  const fade = Math.floor(0.02 * sr);
  for (let i = 0; i < n; i++) { o[i] *= 0.89 / pk; if (i > n - fade) o[i] *= (n - i) / fade; }
  return o;
}
for (const [name, kind, seed] of [['bio_fold_in', 'pump', 61], ['bio_fold_out', 'bolt', 62]]) {
  B = mk(0.5); const o = rackRender(kind, seed, SR);
  for (let i = 0; i < o.length; i++) { B.dry[i] = o[i]; B.wet[i] = o[i] * 0.05; }
  save(name, B);
}
{ // laserCharge, dur 1: detuned saws climb two octaves through a resonant low-pass opening 260 -> 2800,
  // a tremolo speeding 9 -> 34 Hz, a sub sine and brown noise under it
  B = mk(1.3);
  const dur = 1.0, lp = biquad('lowpass', 7), ph = [0, 0, 0, 0], lfoPh = { p: 0 };
  const vs = [['sawtooth', 65, 210, 0.16], ['sawtooth', 66.2, 213, 0.14], ['sawtooth', 64.1, 207, 0.12], ['square', 130, 420, 0.05]];
  for (let i = 0; i < Math.floor((dur + 0.06) * SR); i++) {
    const t = i / SR, u = Math.min(1, t / dur);
    let trem = t < dur * 0.25 ? expR(0.0001, 0.5, t / (dur * 0.25)) : expR(0.5, 1, (t - dur * 0.25) / (dur * 0.75));
    if (t > dur) trem *= Math.max(0, 1 - (t - dur) / 0.06);
    lfoPh.p += expR(9, 34, u) / SR;
    const am = 0.65 + 0.35 * wave('triangle', lfoPh.p);
    let x = 0;
    vs.forEach((v, k) => { ph[k] += expR(v[1], v[2], u) / SR; x += wave(v[0], ph[k]) * v[3]; });
    const y = lp(x, expR(260, 2800, u)) * am * trem;
    B.dry[i] += y; B.wet[i] += y * 0.3;
  }
  sv(B, 'sine', 55, 105, dur, 0.22, { attack: dur * 0.7, sweep: dur });
  sn(B, dur, 0.14, 'lowpass', 120, 900, { brown: true, attack: dur * 0.8 });
  save('bio_laser_charge', B);
}
{ // laserFire, burn 2, width 3 (k 1.06): the low thoom, then the beam buzz held for the burn
  B = mk(3.0);
  const k = 1.06, b = 2.0;
  sv(B, 'sine', 120, 30, 0.7, 0.55 * k, { dirt: true, sweep: 0.4 });
  sn(B, 0.7, 0.45 * k, 'lowpass', 700, 60, { brown: true, verb: 0.5 });
  sn(B, 0.12, 0.12 * k, 'lowpass', 2200, 300, { dirt: true });
  sv(B, 'sawtooth', 52, 47, b + 0.2, 0.06 * k, { lp: 380, lp1: 140, q: 3, attack: 0.03, dirt: true });
  sv(B, 'sawtooth', 52.7, 47.5, b + 0.2, 0.05 * k, { lp: 380, lp1: 140, q: 3, attack: 0.03 });
  sn(B, b + 0.15, 0.08 * k, 'bandpass', 240, 160, { brown: true, q: 1.5, attack: 0.03 });
  save('bio_laser_fire', B);
}
{ // alarm() (03-sound-effects.js): the boss WARNING siren, as the HTML played it with its sound bank loaded: the
  // recorded-style klaxon (renderKlaxon in 03a-sfx-bank.js: a horn lifting 300->430 Hz, rough with a 31 Hz tremolo,
  // through two vocal formants and a soft drive) three times 0.95 s apart, over a low detuned-saw swell and a noise
  // rise. Pat, Dec 18 8:04 PM: "bring back the old warning alarm sound", for the Ossuary and the end boss.
  const svf = (x, fc, q, mode) => {
    const y = new Float32Array(x.length); let lo = 0, bd = 0, f = 0; const damp = 1 / (q || 0.7);
    for (let i = 0; i < x.length; i++) {
      if ((i & 15) === 0) f = 2 * Math.sin(Math.PI * Math.min(0.24, fc / SR));
      lo += f * bd; const hi = x[i] - lo - damp * bd; bd += f * hi;
      y[i] = mode === 0 ? lo : mode === 1 ? bd : hi;
    }
    return y;
  };
  const kdur = 0.85, kn = Math.floor(kdur * SR), raw = new Float32Array(kn);
  let p1 = 0, p2 = 0;
  for (let i = 0; i < kn; i++) {
    const t = i / SR, f = 300 + 130 * Math.min(1, t / 0.12);
    p1 = (p1 + f / SR) % 1; p2 = (p2 + f * 1.007 / SR) % 1;
    const saw = (p1 * 2 - 1) + (p2 * 2 - 1), pulse = (p1 < 0.3 ? 1 : -1);
    const e = Math.min(1, t / 0.03) * (t > kdur - 0.12 ? (kdur - t) / 0.12 : 1);
    raw[i] = (saw * 0.6 + pulse * 0.5) * e * (0.75 + 0.25 * Math.sin(2 * Math.PI * 31 * t));
  }
  const fA = svf(raw, 750, 3, 1), fB = svf(raw, 1350, 4, 1), body = svf(raw, 2600, 0.7, 0);
  const klax = new Float32Array(kn);
  for (let i = 0; i < kn; i++) klax[i] = Math.tanh((fA[i] * 1.4 + fB[i] * 1.0 + body[i] * 0.35) * 2.2) * 0.85;
  B = mk(3.4);
  for (let k = 0; k < 3; k++) {
    const o = Math.floor(k * 0.95 * SR);
    for (let i = 0; i < kn && o + i < B.dry.length; i++) { B.dry[o + i] += klax[i] * 0.55; B.wet[o + i] += klax[i] * 0.55 * 0.9; }
  }
  sv(B, 'sawtooth', 55, 52, 3, 0.09, { lp: 220, lp1: 600, q: 6, attack: 1.2, verb: 0.6 });
  sv(B, 'sawtooth', 55.6, 52.4, 3, 0.07, { lp: 220, lp1: 600, q: 6, attack: 1.2 });
  sn(B, 2.8, 0.06, 'bandpass', 200, 1400, { q: 3, attack: 2 });
  save('bio_alarm', B);
}

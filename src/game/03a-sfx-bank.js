// ---------- sound bank: real-sounding effects rendered once into buffers ----------
// Oscillator beeps can't sound like a ship tearing apart, so the heavy effects are built sample by sample when the
// audio starts: turbulent filtered noise for the fireball, a pitched sub thump for the pressure wave, sparse
// crackles and metal debris for the tail, and a distorted klaxon for alarms. Each effect has a few variations,
// played at a random speed and panned to where it happened, so no two blasts sound the same.
const BANK = {};
let bankQ = null;
// a seeded random so each variation is fixed but different
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// state-variable filter run over a whole array, cutoff given per sample by fc(i) (Hz); mode 0 low, 1 band, 2 high
function svf(x, fc, q, mode, sr) {
  const y = new Float32Array(x.length); let lo = 0, bd = 0, f = 0; const damp = 1 / (q || 0.7);
  for (let i = 0; i < x.length; i++) {
    if ((i & 15) === 0) f = 2 * Math.sin(Math.PI * Math.min(0.24, fc(i) / sr));
    lo += f * bd; const hi = x[i] - lo - damp * bd; bd += f * hi;
    y[i] = mode === 0 ? lo : mode === 1 ? bd : hi;
  }
  return y;
}
// smoothed random wobble around 1, for turbulence: rate in Hz, depth 0..1
function wobble(n, rate, depth, rnd, sr) {
  const y = new Float32Array(n), step = Math.max(1, Math.floor(sr / rate)); let a = rnd(), b = rnd();
  for (let i = 0; i < n; i++) { if (i % step === 0) { a = b; b = rnd(); } const u = (i % step) / step, s = u * u * (3 - 2 * u); y[i] = 1 - depth + depth * 2 * (a + (b - a) * s); }
  return y;
}
// an explosion of size k (0.3 small .. 1 huge), stereo, `dur` seconds
function renderBlast(k, dur, seed, sr) {
  const rnd = mulberry(seed), n = Math.floor(dur * sr), out = [new Float32Array(n), new Float32Array(n)];
  const T = (i) => i / sr;
  const tBody = 0.12 + 0.45 * k, tTail = 0.5 + 1.6 * k, fall = 0.04 + 0.18 * k;
  // the pressure wave: a sub thump that drops in pitch, shared by both sides
  const sub = new Float32Array(n); let ph = 0;
  for (let i = 0; i < n; i++) { const t = T(i), f = 34 + (95 + 40 * (1 - k) - 34) * Math.exp(-t / (0.06 + 0.06 * k)); ph += 2 * Math.PI * f / sr; sub[i] = Math.sin(ph) * Math.exp(-t / (0.18 + 0.4 * k)) * Math.min(1, t / 0.002); }
  // crackles: a burst of sharp grains thinning out over the tail
  const crk = new Float32Array(n), nc = Math.floor(40 + 260 * k);
  for (let c = 0; c < nc; c++) { const t0 = -Math.log(1 - rnd() * 0.98) * tTail * 0.35 + 0.01, i0 = Math.floor(t0 * sr), a = (0.4 + rnd()) * Math.exp(-t0 / tTail), w = 2 + Math.floor(rnd() * 10); for (let j = 0; j < w && i0 + j < n; j++) crk[i0 + j] += (rnd() * 2 - 1) * a; }
  const crkF = svf(crk, () => 2600, 0.9, 2, sr);
  // metal debris: a few short resonant rings landing after the blast
  const deb = new Float32Array(n);
  if (k > 0.45) for (let d = 0; d < Math.floor(3 + 8 * k); d++) {
    const t0 = 0.08 + rnd() * tTail * 0.6, i0 = Math.floor(t0 * sr), f = 700 + rnd() * 2600, dec = 0.05 + rnd() * 0.18, a = 0.12 * (0.5 + rnd());
    for (let i = i0; i < n && i < i0 + dec * 5 * sr; i++) { const t = (i - i0) / sr; deb[i] += Math.sin(2 * Math.PI * f * t + Math.sin(2 * Math.PI * f * 1.41 * t) * 1.5) * a * Math.exp(-t / dec); }
  }
  // secondary blasts inside a big fireball
  const kicks = [0]; if (k > 0.55) for (let s = 0; s < Math.floor(1 + 3 * k); s++) kicks.push(0.07 + rnd() * 0.45 * k);
  for (let ch = 0; ch < 2; ch++) {
    const wn = new Float32Array(n); for (let i = 0; i < n; i++) wn[i] = rnd() * 2 - 1;
    const turb = wobble(n, 18 + 30 * rnd(), 0.55, rnd, sr), turb2 = wobble(n, 70 + 60 * rnd(), 0.35, rnd, sr);
    // the fireball roar: noise whose brightness closes down as it burns out
    const body = svf(wn, (i) => 140 + (5200 + 2500 * (1 - k)) * Math.exp(-T(i) / fall), 0.8, 0, sr);
    // the deep rumble: brown-ish noise from a second low filter
    const rum = svf(wn, (i) => 90 + 160 * Math.exp(-T(i) / (tTail * 0.5)), 0.6, 0, sr);
    const o = out[ch];
    for (let i = 0; i < n; i++) {
      const t = T(i); let env = 0;
      for (const kt of kicks) { const u = t - kt; if (u >= 0) env += (kt ? 0.55 : 1) * Math.min(1, u / 0.003) * (Math.exp(-u / tBody) * 0.8 + Math.exp(-u / tTail) * 0.32); }
      const crack = t < 0.012 ? wn[i] * (1 - t / 0.012) * 1.4 : 0;
      o[i] = body[i] * env * turb[i] * turb2[i] * 2.2 + rum[i] * Math.min(1, t / 0.03) * Math.exp(-t / tTail) * (1.8 + 2 * k) * turb[i]
        + crack + sub[i] * (0.9 + 0.5 * k) + crkF[i] * 0.38 + deb[i];
    }
  }
  // grit, then normalise
  const drive = 1.4 + k * 1.2; let pk = 0;
  for (const o of out) for (let i = 0; i < n; i++) { o[i] = Math.tanh(o[i] * drive); pk = Math.max(pk, Math.abs(o[i])); }
  const fadeN = Math.floor(0.05 * sr);
  for (const o of out) for (let i = 0; i < n; i++) { o[i] *= 0.92 / (pk || 1); if (i > n - fadeN) o[i] *= (n - i) / fadeN; }
  return out;
}
// a bullet tearing into a hull: a meaty thud, a chitin crunch and a little metal
function renderImpact(seed, sr) {
  const rnd = mulberry(seed), n = Math.floor(0.16 * sr), L = new Float32Array(n);
  const wn = new Float32Array(n); for (let i = 0; i < n; i++) wn[i] = rnd() * 2 - 1;
  const crunch = svf(wn, () => 1800 + rnd() * 1500, 1.4, 1, sr), thud = svf(wn, (i) => 900 * Math.exp(-i / sr / 0.02) + 120, 0.7, 0, sr);
  const f0 = 150 + rnd() * 60, mf = 1500 + rnd() * 2000; let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr; ph += 2 * Math.PI * (f0 * Math.exp(-t / 0.03) + 50) / sr;
    L[i] = Math.tanh(crunch[i] * Math.exp(-t / 0.018) * 3 + thud[i] * Math.exp(-t / 0.035) * 3 + Math.sin(ph) * Math.exp(-t / 0.04) * 0.8 + Math.sin(2 * Math.PI * mf * t) * Math.exp(-t / 0.012) * 0.15 + (t < 0.003 ? wn[i] : 0));
  }
  return [L, L];
}
// your gun: a compressed-air chuff with a low punch and a bolt click
function renderShot(seed, sr) {
  const rnd = mulberry(seed), n = Math.floor(0.09 * sr), L = new Float32Array(n);
  const wn = new Float32Array(n); for (let i = 0; i < n; i++) wn[i] = rnd() * 2 - 1;
  const chuff = svf(wn, (i) => 3200 * Math.exp(-i / sr / 0.025) + 500, 1.1, 1, sr);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr; ph += 2 * Math.PI * (120 * Math.exp(-t / 0.015) + 55) / sr;
    L[i] = Math.tanh(chuff[i] * Math.exp(-t / 0.02) * 2.4 + Math.sin(ph) * Math.exp(-t / 0.025) * 0.9 + (t < 0.0015 ? wn[i] * 0.8 : 0));
  }
  return [L, L];
}
// a distorted klaxon blast: a horn that lifts in pitch, rough with tremolo, through two vocal-ish formants
function renderKlaxon(sr) {
  const dur = 0.85, n = Math.floor(dur * sr), L = new Float32Array(n), R = new Float32Array(n);
  let p1 = 0, p2 = 0;
  const raw = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sr, f = 300 + 130 * Math.min(1, t / 0.12);
    p1 = (p1 + f / sr) % 1; p2 = (p2 + f * 1.007 / sr) % 1;
    const saw = (p1 * 2 - 1) + (p2 * 2 - 1), pulse = (p1 < 0.3 ? 1 : -1);
    const env = Math.min(1, t / 0.03) * (t > dur - 0.12 ? (dur - t) / 0.12 : 1);
    raw[i] = (saw * 0.6 + pulse * 0.5) * env * (0.75 + 0.25 * Math.sin(2 * Math.PI * 31 * t));
  }
  const fA = svf(raw, () => 750, 3, 1, sr), fB = svf(raw, () => 1350, 4, 1, sr), body = svf(raw, () => 2600, 0.7, 0, sr);
  for (let i = 0; i < n; i++) { const v = Math.tanh((fA[i] * 1.4 + fB[i] * 1.0 + body[i] * 0.35) * 2.2) * 0.85; L[i] = v; R[i] = v; }
  return [L, R];
}
// build the bank a buffer at a time, between frames, so starting the audio never stalls the game
// a salvo seed slamming into a hull: a heavy chest thump, a torn-metal crunch, an inharmonic clang and a short rattle tail
function renderStrike(seed, sr) {
  const rnd = mulberry(seed), n = Math.floor(0.62 * sr), L = new Float32Array(n), R = new Float32Array(n);
  const wn = new Float32Array(n); for (let i = 0; i < n; i++) wn[i] = rnd() * 2 - 1;
  const crunch = svf(wn, (i) => 2600 * Math.exp(-i / sr / 0.05) + 700, 1.1, 2, sr);
  const body = svf(wn, (i) => 1600 * Math.exp(-i / sr / 0.06) + 160, 0.8, 0, sr);
  const parts = [[1, 0], [1.71, 0], [2.63, 0], [3.9, 0]].map(([r]) => [(380 + rnd() * 120) * r, rnd() * 6]);
  const f0 = 70 + rnd() * 14; let ph = 0;
  const rat = []; for (let k = 0; k < 7; k++) rat.push([0.03 + rnd() * 0.25, 1200 + rnd() * 3000, 0.25 + rnd() * 0.5]);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    ph += 2 * Math.PI * (f0 + 90 * Math.exp(-t / 0.025)) / sr;
    let clang = 0; for (const [f, p0] of parts) clang += Math.sin(2 * Math.PI * f * t + p0) * Math.exp(-t / (0.05 + 30 / f));
    let r = 0; for (const [d, f, a] of rat) { const u = t - d; if (u > 0 && u < 0.04) r += Math.sin(2 * Math.PI * f * u) * Math.exp(-u / 0.008) * a; }
    const thump = Math.sin(ph) * Math.exp(-t / 0.13) * 1.5;
    const mid = crunch[i] * Math.exp(-t / 0.045) * 2.2 + body[i] * Math.exp(-t / 0.09) * 2 + clang * 0.22 + (t < 0.004 ? wn[i] * 1.3 : 0);
    L[i] = Math.tanh(thump + mid + r * 0.5) * 0.9; R[i] = Math.tanh(thump + mid * 0.9 + crunch[(i + 37) % n] * Math.exp(-t / 0.045) * 0.4 - r * 0.5) * 0.9;
  }
  for (let i = n - Math.floor(0.05 * sr); i < n; i++) { const k = (n - i) / (0.05 * sr); L[i] *= k; R[i] *= k; }
  return [L, R];
}
// a graft taking hold: a wet meaty thunk, a resonant squelch that opens up, and a hard servo clamp on top
// a seed latching on: a short suction pull that rises into a two-stage mechanical lock, a light pre-click then a
// heavy chunk with a low body under it, and a couple of tiny settling ticks as the clamp seats
// a seed latching into the shell: a crisp digital click, not a thump. A faint pre-tick, then a bit-crushed
// square-wave click and a higher confirm click a beat later, like a part snapping into a slot. No low body.
function renderGraft(seed, sr) {
  const rnd = mulberry(seed), n = Math.floor(0.11 * sr), L = new Float32Array(n), R = new Float32Array(n);
  const wn = new Float32Array(n); for (let i = 0; i < n; i++) wn[i] = rnd() * 2 - 1;
  const hiss = svf(wn, () => 5200 + rnd() * 600, 6, 1, sr);
  const T1 = 0.016 + rnd() * 0.003, T2 = T1 + 0.021 + rnd() * 0.004;
  const f1 = 2100 + rnd() * 250, f2 = f1 * 1.5, hold = Math.max(1, Math.round(sr / 12000));   // crushed to ~12 kHz
  let held = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, u1 = t - T1, u2 = t - T2;
    let v = 0;
    if (t < 0.006) v += hiss[i] * Math.exp(-t / 0.0015) * 0.35;                                   // pre-tick
    if (u1 >= 0) v += Math.sign(Math.sin(2 * Math.PI * f1 * u1)) * Math.exp(-u1 / 0.0055) * 0.9 + (u1 < 0.0004 ? 1.2 : 0);   // the click
    if (u2 >= 0) v += Math.sign(Math.sin(2 * Math.PI * f2 * u2)) * Math.exp(-u2 / 0.0035) * 0.55 + hiss[i] * Math.exp(-u2 / 0.003) * 0.3;  // confirm
    if (i % hold === 0) held = Math.round(v * 12) / 12;   // sample-and-hold plus a few bits gone: the digital edge
    const o = Math.tanh(held * 1.1);
    L[i] = o; R[i] = i > 12 ? Math.tanh(L[i - 12] * 1.0) : 0;   // a hair of stereo width
  }
  for (let i = n - Math.floor(0.01 * sr); i < n; i++) { const k = (n - i) / (0.01 * sr); L[i] *= k; R[i] *= k; }
  return [L, R];
}
// v33: the graft "chack": a hard, satisfying snap with bite, built to stack into a trill. A click, a short "ch" of
// bright noise, then the "ack": a tight burst of mid noise with two clangy, inharmonic plate partials and a small low
// knock under it, all saturated together so it punches. Short enough (about 70 ms) that a run plays as a clean trill.
function renderChack(seed, sr) {
  const rnd = mulberry(seed), n = Math.floor(0.085 * sr), L = new Float32Array(n), R = new Float32Array(n);
  const wn = new Float32Array(n); for (let i = 0; i < n; i++) wn[i] = rnd() * 2 - 1;
  const ch = svf(wn, () => 2900 + rnd() * 300, 1.2, 1, sr);
  const ack = svf(wn, (i) => 1500 + 900 * Math.exp(-i / sr / 0.012), 3.5, 1, sr);
  const p1 = 1180 + rnd() * 90, p2 = p1 * 2.37, k0 = 150 + rnd() * 20;
  let kph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    kph += 2 * Math.PI * k0 * (1 + 0.8 * Math.exp(-t / 0.006)) / sr;
    const click = t < 0.0007 ? 1.3 * (1 - t / 0.0007) : 0;
    const hiss = ch[i] * Math.exp(-t / 0.005) * 1.6;
    const a = t - 0.004, body = a > 0 ? ack[i] * Math.exp(-a / 0.022) * 3.2 : 0;
    const ring = a > 0 ? (Math.sin(2 * Math.PI * p1 * a) * 0.5 + Math.sin(2 * Math.PI * p2 * a) * 0.28) * Math.exp(-a / 0.028) : 0;
    const knock = Math.sin(kph) * Math.exp(-t / 0.02) * 0.9;
    L[i] = Math.tanh((click + hiss + body + ring + knock) * 1.5) * 0.92;
    R[i] = Math.tanh((click + hiss * 0.9 + body * 1.05 + ring * 0.9 + knock) * 1.5) * 0.92;
  }
  // a gentle top roll-off so the snap reads as a solid "chack" in the mids, not a hiss
  const lpk = 1 - Math.exp(-2 * Math.PI * 5200 / sr); let l = 0, r = 0;
  for (let i = 0; i < n; i++) { l += (L[i] - l) * lpk; r += (R[i] - r) * lpk; L[i] = l; R[i] = r; }
  for (let i = n - Math.floor(0.012 * sr); i < n; i++) { const k = (n - i) / (0.012 * sr); L[i] *= k; R[i] *= k; }
  return [L, R];
}
// a thorn hitting your armour: a hard, dry hit on a steel plate. A sharp noise crack, a crunch of torn metal,
// a short low body that rings for a moment without any pitch you could hum, and a heavy saturated thud.
function renderArmor(seed, sr) {
  const rnd = mulberry(seed), n = Math.floor(0.32 * sr), L = new Float32Array(n), R = new Float32Array(n);
  const wn = new Float32Array(n); for (let i = 0; i < n; i++) wn[i] = rnd() * 2 - 1;
  const crack = svf(wn, () => 6500, 0.9, 2, sr);                                          // highpass snap
  const crunch = svf(wn, (i) => 3200 * Math.exp(-i / sr / 0.05) + 900, 1.6, 1, sr);         // torn metal
  const body = svf(wn, () => 430 + rnd() * 60, 4, 1, sr), body2 = svf(wn, () => 760 + rnd() * 90, 4, 1, sr), body3 = svf(wn, () => 1250 + rnd() * 150, 4, 1, sr); // plate body, no single pitch
  const f0 = 95 + rnd() * 15; let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    ph += 2 * Math.PI * (f0 * (1 + 1.5 * Math.exp(-t / 0.012))) / sr;
    const thud = Math.sin(ph) * Math.exp(-t / 0.07) * 1.1;
    const snap = crack[i] * Math.exp(-t / 0.006) * 2.5;
    const crn = crunch[i] * Math.exp(-t / 0.035) * 2.2 * (0.6 + 0.4 * (rnd() < 0.3 ? 1 : 0));
    const ring = (body[i] * 1.3 + body2[i] * 1.1 + body3[i] * 0.9) * Math.exp(-t / 0.055);
    const v = Math.tanh((snap + crn + ring + thud) * 1.6);
    L[i] = v; R[i] = Math.tanh((snap + crn * 0.9 + ring * 1.05 + thud) * 1.6);
  }
  return [L, R];
}
// v36b: Pat's bio-tech graft voices (ported from Pat's biotech_latch_sfx Python script; the earlier latch voices are
// gone). Each voice is rendered once at every note of Pat's dark scale, so a graze streak climbs F3 up to A4 one
// graft at a time, and the twelfth link lands the carapace lock: a sub drop with a tense F3, Gb3, C4 cluster.
//  chitin:  a resonant liquid squelch and a hollow chitin knock that tightens upward in pitch
//  synapse: an inharmonic neural FM lock (ratios 1.414 and 3.17) over a damped sub thump, with a nerve crackle
//  ferro:   a filtered magnetic growl that closes down dark, a crisp metal latch click and a sub anchor
const BIO_SCALE = [174.61, 185.0, 220.0, 233.08, 261.63, 277.18, 329.63, 349.23, 369.99, 440.0];
function bioDecay(t, d, c) { if (t < 0 || t >= d) return 0; const u = t / d; return Math.exp(-c * u) * (1 - u); }
function bioSat(x, drive) { return Math.tanh(x * drive) / Math.tanh(drive); }
function renderBio(kind, f0, seed, sr) {
  const rnd = mulberry(seed), uni = () => rnd() * 2 - 1, TAUS = 2 * Math.PI;
  const d = kind === 'chitin' ? 0.095 : kind === 'synapse' ? 0.09 : 0.088, n = Math.floor(d * sr), out = new Float32Array(n);
  let low = 0, band = 0, pb = 0, ps = 0, pc = 0, pm1 = 0, pm2 = 0, lp = 0, prev = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr; let v;
    if (kind === 'chitin') {
      const sqe = bioDecay(t, 0.055, 4.5), cut = 380 + 1250 * Math.exp(-t * 75), f = 2 * Math.sin(Math.PI * Math.min(0.45, cut / sr));
      const high = uni() - low - 0.14 * band; band += f * high; low += f * band;
      const wet = band * 0.42 * sqe;
      const kt = Math.max(0, t - 0.012), ke = t >= 0.012 ? bioDecay(kt, 0.075, 7.5) : 0;
      pb += f0 * (1 + 0.18 * (1 - Math.exp(-kt * 60))) / sr; ps += f0 * 0.5 / sr;
      const ch = 0.7 * Math.sin(TAUS * pb) + 0.3 * Math.sin(TAUS * pb * 2.75) * Math.exp(-kt * 90) + 0.45 * Math.sin(TAUS * ps);
      v = bioSat(wet + ch * ke * 0.72, 1.6);
    } else if (kind === 'synapse') {
      ps += (55 + 65 * Math.exp(-t * 95)) / sr;
      const sub = Math.sin(TAUS * ps) * bioDecay(t, 0.075, 6.5) * 0.65;
      const fe = f0 * (1 + 0.22 * Math.exp(-t * 110)); pc += fe / sr; pm1 += fe * 1.414 / sr; pm2 += fe * 3.17 / sr;
      const mod = 3.2 * Math.exp(-t * 65) * Math.sin(TAUS * pm1) + 1.6 * Math.exp(-t * 95) * Math.sin(TAUS * pm2);
      const fm = Math.sin(TAUS * pc + mod) * bioDecay(t, d, 7);
      const cr = t < 0.01 ? (rnd() > 0.72 ? 1 : -0.4) * (0.2 + rnd() * 0.6) * (1 - t / 0.01) * 0.3 : 0;
      v = bioSat(sub + fm * 0.62 + cr, 1.9);
    } else {
      pb += f0 * (0.85 + 0.3 * Math.min(1, t / 0.045)) / sr;
      const saw = Math.sin(TAUS * pb) + 0.5 * Math.sin(2 * TAUS * pb) + 0.33 * Math.sin(3 * TAUS * pb) + 0.25 * Math.sin(4 * TAUS * pb);
      const cut = 950 * Math.exp(-t * 38) + 220, al = Math.min(0.95, TAUS * cut / sr); lp += al * (saw - lp);
      const rn = uni(), hp = rn - prev; prev = rn;
      const click = t < 0.009 ? hp * bioDecay(t, 0.009, 5) * 0.55 : 0;
      ps += f0 * 0.5 / sr;
      v = bioSat(lp * bioDecay(t, d, 5.5) * 0.55 + Math.sin(TAUS * ps) * bioDecay(t, 0.07, 7) * 0.55 + click, 2.1);
    }
    out[i] = Math.max(-1, Math.min(1, v));
  }
  const R = new Float32Array(n); for (let i = 9; i < n; i++) R[i] = out[i - 9];
  return [out, R];
}
// the carapace lock on the twelfth link: a sub impact dropping 95 Hz to 42 Hz under the F3, Gb3, C4 cluster
function renderBioLock(sr) {
  const n = Math.floor(0.26 * sr), L = new Float32Array(n), R = new Float32Array(n), TAUS = 2 * Math.PI; let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, env = bioDecay(t, 0.26, 4.2) * 0.42;
    p += (42 + 53 * Math.exp(-t * 35)) / sr;
    const sub = Math.sin(TAUS * p) * bioDecay(t, 0.24, 4.5) * 0.55;
    const cl = (Math.sin(TAUS * 174.61 * t) + 0.7 * Math.sin(TAUS * 185 * t) + 0.8 * Math.sin(TAUS * 261.63 * t)) * env * 0.45;
    L[i] = R[i] = bioSat(sub + cl, 1.7);
  }
  return [L, R];
}
// v46: the thorn lock: a ring of thorns slams to a halt in midair. A hard steel latch: a cracking transient, two
// clangy inharmonic partials that die in a few milliseconds, a second ratchet tooth just behind the first, and a
// short saturated knock under both. About 0.16 s, dry and hard, so you hear the instant before they dart.
function renderThornLock(seed, sr) {
  const rnd = mulberry(seed), n = Math.floor(0.16 * sr), L = new Float32Array(n), R = new Float32Array(n);
  const wn = new Float32Array(n); for (let i = 0; i < n; i++) wn[i] = rnd() * 2 - 1;
  const crack = svf(wn, () => 7000, 0.8, 2, sr), grit = svf(wn, () => 2600 + rnd() * 300, 2.5, 1, sr);
  const p1 = 2350 + rnd() * 150, p2 = p1 * 1.63, p3 = p1 * 2.71, k0 = 160 + rnd() * 25, gap = 0.022 + rnd() * 0.006;
  let kph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, t2 = t - gap;
    kph += 2 * Math.PI * k0 * (1 + 1.2 * Math.exp(-t / 0.004)) / sr;
    const tooth = (a, g) => a < 0 ? 0 : g * (crack[i] * Math.exp(-a / 0.0015) * 1.6 + grit[i] * Math.exp(-a / 0.006) * 1.8
      + (Math.sin(2 * Math.PI * p1 * a) * 0.6 + Math.sin(2 * Math.PI * p2 * a) * 0.4 + Math.sin(2 * Math.PI * p3 * a) * 0.25) * Math.exp(-a / 0.012));
    const knock = Math.sin(kph) * Math.exp(-t / 0.022) * 1.5;
    const v = tooth(t, 1) + tooth(t2, 0.75) + knock;
    L[i] = Math.tanh(v * 1.8) * 0.9;
    R[i] = Math.tanh((tooth(t, 0.95) + tooth(t2, 0.8) + knock) * 1.8) * 0.9;
  }
  // roll the top off so it lands as solid steel, not hiss
  const lpk = 1 - Math.exp(-2 * Math.PI * 6000 / sr); let l = 0, r = 0, l2 = 0, r2 = 0;
  for (let i = 0; i < n; i++) { l += (L[i] - l) * lpk; r += (R[i] - r) * lpk; l2 += (l - l2) * lpk; r2 += (r - r2) * lpk; L[i] = l2; R[i] = r2; }
  for (let i = n - Math.floor(0.02 * sr); i < n; i++) { const k = (n - i) / (0.02 * sr); L[i] *= k; R[i] *= k; }
  return [L, R];
}
function buildBank() {
  if (!actx || bankQ) return;
  const sr = actx.sampleRate;
  const jobs = [
    ['shot', () => renderShot(11, sr)], ['shot', () => renderShot(12, sr)], ['shot', () => renderShot(13, sr)],
    ['impact', () => renderImpact(21, sr)], ['impact', () => renderImpact(22, sr)], ['impact', () => renderImpact(23, sr)], ['impact', () => renderImpact(24, sr)],
    ['kachunk', () => kaChunkRender(101, sr)], ['kachunk', () => kaChunkRender(102, sr)], ['kachunk', () => kaChunkRender(103, sr)], ['kachunk', () => kaChunkRender(104, sr)], ['ringLock', () => ringLockRender(sr)],
    ['foldIn', () => rackRender('pump', 61, sr)], ['foldOut', () => rackRender('bolt', 62, sr)],
    ['chack', () => renderChack(91, sr)], ['chack', () => renderChack(92, sr)], ['chack', () => renderChack(93, sr)], ['chack', () => renderChack(94, sr)],
    ...['chitin', 'synapse', 'ferro'].flatMap(k => BIO_SCALE.map((f, i) => ['bio_' + k + '_' + i, () => renderBio(k, f, 42 + i, sr)])), ['bioLock', () => renderBioLock(sr)],
    ['strike', () => renderStrike(71, sr)], ['strike', () => renderStrike(72, sr)], ['strike', () => renderStrike(73, sr)],
    ['blastS', () => renderBlast(0.3, 1.0, 31, sr)], ['blastS', () => renderBlast(0.36, 1.1, 32, sr)], ['blastS', () => renderBlast(0.32, 1.0, 33, sr)],
    ['thornLock', () => renderThornLock(111, sr)], ['thornLock', () => renderThornLock(112, sr)], ['thornLock', () => renderThornLock(113, sr)],
    ['armor', () => renderArmor(81, sr)], ['armor', () => renderArmor(82, sr)], ['armor', () => renderArmor(83, sr)],
    ['klaxon', () => renderKlaxon(sr)],
    ['blastM', () => renderBlast(0.62, 1.9, 41, sr)], ['blastM', () => renderBlast(0.68, 2.0, 42, sr)],
    ['blastL', () => renderBlast(1, 3.4, 51, sr)], ['blastL', () => renderBlast(0.95, 3.2, 52, sr)],
    ...gvJobs(sr),   // Dec 1: the clamp-timed graft voices
    ...Object.keys(ENEMY_VOICE).map(k => ['en_' + k, () => evStereo(ENEMY_VOICE[k](sr), 0)]),   // v44: Stage 1 regulars
  ];
  bankQ = jobs;
  const step = () => {
    const j = bankQ.shift(); if (!j) return;
    try {
      const [l, r] = j[1](), b = actx.createBuffer(2, l.length, sr);
      b.getChannelData(0).set(l); b.getChannelData(1).set(r);
      (BANK[j[0]] = BANK[j[0]] || []).push(b);
    } catch (e) {}
    setTimeout(step, 0);
  };
  setTimeout(step, 0);
}
// play one of a bank's variations: vol, o.rate (speed/pitch), o.pan (-1..1), o.verb, o.delay, o.lp (Hz); false if not ready
function bank(name, vol, o) {
  const list = BANK[name]; if (!actx || muted || !sfxBus || !list || !list.length) return false;
  o = o || {};
  const at = actx.currentTime + (o.delay || 0), src = actx.createBufferSource();
  src.buffer = list[Math.floor(Math.random() * list.length)];
  src.playbackRate.value = (o.rate || 1) * (1 + (Math.random() * 2 - 1) * (o.vary === undefined ? 0.06 : o.vary));
  const g = actx.createGain(); g.gain.value = vol;
  let head = src;
  if (o.lp) { const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; head.connect(f); head = f; }
  head.connect(g); let tail = g;
  if (o.pan && actx.createStereoPanner) { const p = actx.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); g.connect(p); tail = p; }
  tail.connect(sfxBus);
  if (o.verb && verbSend) { const s = actx.createGain(); s.gain.value = o.verb; tail.connect(s); s.connect(verbSend); }
  src.start(at);
  return true;
}
const panX = (x) => x === undefined ? 0 : clamp((x - W / 2) / (W / 2), -1, 1) * 0.6;

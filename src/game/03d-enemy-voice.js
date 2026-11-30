// ---------- v44: Stage 1 regulars' own sounds ----------
// Rendered into the sound bank at start (buildBank), one bank entry each. Pure math into Float32Arrays, same helpers as the
// boss voices (svf, mulberry, wobble from 03a and the bv* helpers from 03c), so it can move into the game unchanged.
// Pat: hard and visceral, nothing cartoony. So no pitched sweeps, chimes or whines: transients, crunch, tearing
// metal, wet ruptures and a short sub punch, all pushed through saturation.
//   needler: a ratchet as the stinger locks, a hard crack when it fires, a dark rush as it peels away;
//            dies in a torn-metal crunch with a wet snap
//   bloom:   dies in a brittle crack, a wet burst and blades skittering off (replaces the old pop)
//   sower:   its arc shields slam open (hydraulic clunk) and the volley punches out;
//            dies in a heavy rupture, groaning metal, a gristly tear and debris
function evMono(dur, sr) { return new Float32Array(Math.floor(dur * sr)); }
function evStereo(m, pan) { const l = new Float32Array(m.length), r = new Float32Array(m.length), a = (pan + 1) * Math.PI / 4; for (let i = 0; i < m.length; i++) { l[i] = m[i] * Math.cos(a); r[i] = m[i] * Math.sin(a); } return [l, r]; }
function evNorm(o, peak) { let m = 0; for (const v of o) m = Math.max(m, Math.abs(v)); if (m > 0) for (let i = 0; i < o.length; i++) o[i] *= peak / m; return o; }
function evFade(o, sr) { const k = Math.min(o.length, Math.floor(0.012 * sr)); for (let i = 0; i < k; i++) o[o.length - 1 - i] *= i / k; return o; }
function evDrive(o, k) { const d = Math.tanh(k); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k) / d; return o; }
const evLP = (o, f, sr) => bvF(bvF(o, () => f, 0.7, 0, sr), () => f, 0.7, 0, sr);   // 4-pole low-pass, takes the fizz off the drive
const evExp = (d) => (t) => Math.exp(-t / d);
// filtered noise burst with envelope; mode 0 low, 1 band, 2 high; cutoff swept fa -> fb
function evNoise(o, t0, dur, fa, fb, q, mode, env, g, sr, rnd) {
  const i0 = Math.floor(t0 * sr), n = Math.floor(dur * sr);
  const y = bvF(bvNoise(n, rnd), (t) => fa * Math.pow(fb / fa, Math.min(1, t / dur)), q, mode, sr);
  for (let j = 0; j < n && i0 + j < o.length; j++) o[i0 + j] += y[j] * env(j / sr) * g;
}
// the chest punch: a very short low thump, fast pitch fall so it reads as impact, not as a note
function evPunch(o, t0, f, dec, g, sr) {
  const i0 = Math.floor(t0 * sr), n = Math.floor(dec * 6 * sr); let ph = 0;
  for (let j = 0; j < n && i0 + j < o.length; j++) { const t = j / sr; ph += f * (1 + 2.5 * Math.exp(-t / 0.006)) / sr; o[i0 + j] += Math.sin(2 * Math.PI * ph) * Math.exp(-t / dec) * g; }
}
// gristle: band noise chopped by random fast gates, the wet tearing texture
function evGristle(o, t0, dur, f, g, rate, sr, rnd) {
  const i0 = Math.floor(t0 * sr), n = Math.floor(dur * sr), y = bvF(bvNoise(n, rnd), () => f, 1.6, 1, sr);
  let gate = 0, nx = 0;
  for (let j = 0; j < n && i0 + j < o.length; j++) {
    if (j >= nx) { gate = rnd() < 0.65 ? 0.3 + rnd() * 0.7 : 0; nx = j + Math.floor(sr / (rate * (0.5 + rnd()))); }
    const t = j / sr, env = Math.min(1, t / 0.004) * Math.max(0, 1 - t / dur);
    o[i0 + j] += y[j] * gate * env * g;
  }
}
// clicks: a fast train of hard ticks (ratchets, debris)
function evClicks(o, times, f, g, sr, rnd) { for (const t of times) bvHit(o, t, f, 0.0025, g * (0.7 + 0.3 * rnd()), rnd, sr, 0); }

const ENEMY_VOICE = {
  needlerAim(sr) {           // 0.35 s: a ratchet that tightens as the stinger locks on
    const rnd = mulberry(11), o = evMono(0.4, sr), ts = [];
    for (let t = 0, d = 0.07; t < 0.34; t += d, d = Math.max(0.022, d * 0.8)) ts.push(t);
    evClicks(o, ts, 3200, 0.9, sr, rnd);
    for (const t of ts) bvHit(o, t, 700, 0.006, 0.35, rnd, sr, 0);
    evNoise(o, 0, 0.36, 1800, 3600, 1.2, 1, (t) => t / 0.36, 0.08, sr, rnd);
    return evFade(evNorm(evLP(evDrive(o, 2.5), 5500, sr), 0.45), sr);
  },
  needlerFire(sr) {          // hard crack: transient, a short punch, a ragged tail
    const rnd = mulberry(12), o = evMono(0.25, sr);
    bvHit(o, 0, 5200, 0.004, 1.2, rnd, sr, 0);
    evPunch(o, 0, 95, 0.035, 1.3, sr);
    evNoise(o, 0.002, 0.2, 3800, 900, 1.4, 1, evExp(0.035), 0.7, sr, rnd);
    return evFade(evNorm(evLP(evDrive(o, 3.5), 4800, sr), 0.6), sr);
  },
  needlerDive(sr) {          // a dark rush of air as it peels off
    const rnd = mulberry(13), o = evMono(0.5, sr);
    evNoise(o, 0, 0.5, 500, 1500, 1.6, 1, bvEnv(0.14, 0.08, 0.28), 1, sr, rnd);
    evNoise(o, 0, 0.5, 120, 220, 0.8, 0, bvEnv(0.1, 0.1, 0.3), 0.8, sr, rnd);
    return evFade(evNorm(evLP(evDrive(o, 1.6), 3000, sr), 0.35), sr);
  },
  needlerDie(sr) {           // torn-metal crunch with a wet snap
    const rnd = mulberry(14), o = evMono(0.5, sr);
    bvHit(o, 0, 2400, 0.012, 1.2, rnd, sr, 0);
    evPunch(o, 0, 70, 0.07, 1.6, sr);
    evNoise(o, 0, 0.22, 4200, 1100, 5, 1, evExp(0.05), 0.8, sr, rnd);           // metal shear
    evGristle(o, 0.01, 0.2, 1100, 0.9, 180, sr, rnd);                              // wet tear
    evClicks(o, [0.05, 0.09, 0.15, 0.22], 4500, 0.4, sr, rnd);                     // bits flying
    return evFade(evNorm(evLP(evDrive(o, 4), 4200, sr), 0.7), sr);
  },
  bloomDie(sr) {             // brittle crack, wet burst, blades skittering off
    const rnd = mulberry(21), o = evMono(0.45, sr);
    bvHit(o, 0, 6000, 0.003, 1.3, rnd, sr, 0);                                     // the crack
    evPunch(o, 0, 85, 0.04, 1.3, sr);
    evNoise(o, 0.003, 0.12, 900, 400, 1.2, 1, evExp(0.03), 0.9, sr, rnd);          // wet burst
    evGristle(o, 0.004, 0.12, 1600, 0.6, 260, sr, rnd);
    const ts = []; for (let k = 0; k < 7; k++) ts.push(0.03 + k * 0.035 + rnd() * 0.02);
    evClicks(o, ts, 5200, 0.45, sr, rnd);                                          // blades skittering
    return evFade(evNorm(evLP(evDrive(o, 3.5), 5000, sr), 0.55), sr);
  },
  sowerOpen(sr) {            // shields slam open (hydraulic clunk), then the volley punches out
    const rnd = mulberry(31), o = evMono(0.45, sr);
    evNoise(o, 0, 0.09, 3000, 1200, 1, 1, (t) => t / 0.09, 0.25, sr, rnd);         // hydraulic hiss in
    bvHit(o, 0.09, 1100, 0.01, 1.1, rnd, sr, 0);                                    // left shield slam
    bvHit(o, 0.115, 1300, 0.01, 1, rnd, sr, 0);                                     // right shield slam
    evPunch(o, 0.09, 60, 0.05, 0.8, sr);
    evPunch(o, 0.2, 52, 0.07, 1.2, sr);                                             // the volley
    evNoise(o, 0.2, 0.22, 1800, 400, 1.2, 1, evExp(0.05), 0.6, sr, rnd);
    return evFade(evNorm(evLP(evDrive(o, 3), 3200, sr), 0.55), sr);
  },
  sowerDie(sr) {             // heavy rupture, groaning metal, gristly tear, debris
    const rnd = mulberry(32), o = evMono(1.0, sr);
    bvHit(o, 0, 800, 0.05, 1.3, rnd, sr, 0);
    evPunch(o, 0, 48, 0.18, 2, sr);
    evNoise(o, 0, 0.6, 2400, 500, 2, 1, evExp(0.12), 0.8, sr, rnd);
    const groan = bvF(bvNoise(Math.floor(0.6 * sr), rnd), (t) => 260 + 90 * Math.sin(t * 9) - 140 * t, 9, 1, sr);  // bending steel, resonant and dirty
    for (let j = 0; j < groan.length; j++) { const t = j / sr; o[Math.floor(0.05 * sr) + j] += groan[j] * 0.9 * Math.min(1, t / 0.05) * Math.exp(-t / 0.25); }
    evGristle(o, 0.02, 0.45, 900, 1, 120, sr, rnd);                                // wet tearing
    const ts = []; for (let t = 0.2, k = 0; k < 8; k++, t += 0.05 + rnd() * 0.07) ts.push(t);
    evClicks(o, ts, 2400, 0.55, sr, rnd);                                          // debris and plates hitting
    for (const t of [0.34, 0.58]) { bvHit(o, t, 1200, 0.012, 0.7, rnd, sr, 0); evPunch(o, t, 80, 0.03, 0.4, sr); }
    return evFade(evNorm(evLP(evDrive(o, 4), 3400, sr), 0.8), sr);
  },
};

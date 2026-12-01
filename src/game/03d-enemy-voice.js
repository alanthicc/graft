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

// ---------- v49: Stage 2 regulars (same rules: transients, crunch, wet ruptures, no pitched sweeps) ----------
//   mite:     dies in a tiny chitin crunch (short, since a flock dies at once)
//   leech:    a wet suction clamp when it latches; a sucking spit as it throws its ring; bursts like a sac
//   lamprey:  a dry bone rattle running down its spine as each rib fires; dies with its spine snapping segment by segment
//   nautilus: a shell grind as its spiral opens; a deep implosion as the well pulls; a low gulp as it swallows a bullet;
//             dies in a cracking shell and a groan
Object.assign(ENEMY_VOICE, {
  miteDie(sr) {
    const rnd = mulberry(41), o = evMono(0.2, sr);
    bvHit(o, 0, 5600, 0.003, 1.2, rnd, sr, 0);
    evPunch(o, 0, 120, 0.02, 0.7, sr);
    evNoise(o, 0.002, 0.08, 2600, 900, 1.4, 1, evExp(0.018), 0.7, sr, rnd);
    evClicks(o, [0.02, 0.045, 0.07], 6200, 0.35, sr, rnd);
    return evFade(evNorm(evLP(evDrive(o, 3), 6000, sr), 0.45), sr);
  },
  leechLatch(sr) {
    const rnd = mulberry(42), o = evMono(0.45, sr);
    evNoise(o, 0, 0.06, 900, 2400, 2, 1, (t) => t / 0.06, 0.35, sr, rnd);          // the draw in
    bvHit(o, 0.06, 1800, 0.008, 1.2, rnd, sr, 0);                                   // the bite
    evPunch(o, 0.06, 75, 0.05, 1.3, sr);
    evNoise(o, 0.065, 0.3, 700, 260, 3, 1, evExp(0.08), 0.9, sr, rnd);             // the squelch
    evGristle(o, 0.08, 0.3, 600, 0.8, 90, sr, rnd);                                // sucking hold
    return evFade(evNorm(evLP(evDrive(o, 3.5), 3600, sr), 0.55), sr);
  },
  leechRing(sr) {
    const rnd = mulberry(43), o = evMono(0.5, sr);
    evNoise(o, 0, 0.16, 500, 1800, 2.5, 1, (t) => Math.pow(t / 0.16, 2), 0.6, sr, rnd);   // wet suck
    evGristle(o, 0.05, 0.12, 1200, 0.5, 220, sr, rnd);
    evPunch(o, 0.16, 62, 0.06, 1.4, sr);                                            // the spit
    bvHit(o, 0.16, 1400, 0.01, 1, rnd, sr, 0);
    evNoise(o, 0.16, 0.3, 1600, 300, 1.2, 1, evExp(0.06), 0.8, sr, rnd);
    return evFade(evNorm(evLP(evDrive(o, 3), 3800, sr), 0.5), sr);
  },
  leechDie(sr) {
    const rnd = mulberry(44), o = evMono(0.55, sr);
    evPunch(o, 0, 58, 0.08, 1.6, sr);
    bvHit(o, 0, 900, 0.02, 1.2, rnd, sr, 0);
    evNoise(o, 0, 0.2, 1100, 300, 1.4, 1, evExp(0.05), 1, sr, rnd);                // the sac bursts
    evGristle(o, 0.01, 0.3, 800, 1, 140, sr, rnd);
    const ts = []; for (let k = 0; k < 6; k++) ts.push(0.06 + k * 0.05 + rnd() * 0.03);
    for (const t of ts) evNoise(o, t, 0.03, 1800, 700, 2, 1, evExp(0.008), 0.35, sr, rnd);   // spatter
    return evFade(evNorm(evLP(evDrive(o, 4), 3600, sr), 0.65), sr);
  },
  lampreyRib(sr) {
    const rnd = mulberry(45), o = evMono(0.45, sr);
    for (let k = 0; k < 8; k++) { const t = k * 0.045; bvHit(o, t, 2600 - k * 120, 0.004, 0.8, rnd, sr, 0); bvHit(o, t + 0.008, 1100, 0.006, 0.4, rnd, sr, 0); }
    evNoise(o, 0, 0.4, 1500, 900, 2, 1, bvEnv(0.02, 0.3, 0.08), 0.15, sr, rnd);
    return evFade(evNorm(evLP(evDrive(o, 2.5), 5000, sr), 0.32), sr);
  },
  lampreyDie(sr) {
    const rnd = mulberry(46), o = evMono(0.9, sr);
    evPunch(o, 0, 55, 0.12, 1.6, sr);
    for (let k = 0; k < 8; k++) {                                                    // the spine snaps, segment by segment
      const t = k * 0.06 + rnd() * 0.015;
      bvHit(o, t, 3000 - k * 180, 0.006, 1.1 - k * 0.07, rnd, sr, 0);
      evPunch(o, t, 90 - k * 4, 0.025, 0.5, sr);
    }
    evGristle(o, 0.02, 0.55, 900, 0.8, 130, sr, rnd);
    evNoise(o, 0, 0.6, 2200, 400, 1.2, 1, evExp(0.15), 0.5, sr, rnd);
    return evFade(evNorm(evLP(evDrive(o, 4), 3800, sr), 0.7), sr);
  },
  nautSpin(sr) {
    const rnd = mulberry(47), o = evMono(0.55, sr), ts = [];
    for (let t = 0, d = 0.05; t < 0.3; t += d, d = Math.max(0.018, d * 0.82)) ts.push(t);
    evClicks(o, ts, 1800, 0.7, sr, rnd);                                            // the shell ratchets round
    const grind = bvF(bvNoise(Math.floor(0.35 * sr), rnd), (t) => 340 + 260 * t, 7, 1, sr);
    for (let j = 0; j < grind.length; j++) { const t = j / sr; o[j] += grind[j] * 0.8 * Math.min(1, t / 0.05) * Math.max(0, 1 - t / 0.35); }
    evPunch(o, 0.3, 58, 0.07, 1.3, sr);                                             // and opens
    evNoise(o, 0.3, 0.22, 1500, 400, 1.2, 1, evExp(0.05), 0.6, sr, rnd);
    return evFade(evNorm(evLP(evDrive(o, 3), 3400, sr), 0.5), sr);
  },
  nautWell(sr) {
    const rnd = mulberry(48), o = evMono(0.8, sr);
    evNoise(o, 0, 0.5, 2400, 160, 2, 1, (t) => Math.pow(t / 0.5, 1.5), 0.9, sr, rnd);   // the pull, dragged down
    evNoise(o, 0, 0.5, 90, 60, 0.9, 0, (t) => t / 0.5, 0.7, sr, rnd);
    evPunch(o, 0.5, 42, 0.14, 1.8, sr);                                             // implosion
    bvHit(o, 0.5, 600, 0.03, 0.9, rnd, sr, 0);
    evNoise(o, 0.5, 0.28, 800, 200, 1.2, 1, evExp(0.06), 0.5, sr, rnd);
    return evFade(evNorm(evLP(evDrive(o, 3), 2600, sr), 0.6), sr);
  },
  nautGulp(sr) {
    const rnd = mulberry(49), o = evMono(0.14, sr);
    evPunch(o, 0, 70, 0.03, 1, sr);
    evNoise(o, 0, 0.1, 500, 220, 3, 1, evExp(0.025), 0.6, sr, rnd);
    return evFade(evNorm(evLP(evDrive(o, 2.5), 2400, sr), 0.3), sr);
  },
  nautDie(sr) {
    const rnd = mulberry(50), o = evMono(1.1, sr);
    bvHit(o, 0, 4800, 0.004, 1.3, rnd, sr, 0);                                      // the shell cracks
    bvHit(o, 0.012, 1600, 0.02, 1.2, rnd, sr, 0);
    evPunch(o, 0, 46, 0.18, 2, sr);
    evNoise(o, 0, 0.5, 3600, 600, 2, 1, evExp(0.1), 0.8, sr, rnd);
    const groan = bvF(bvNoise(Math.floor(0.7 * sr), rnd), (t) => 200 + 70 * Math.sin(t * 7) - 100 * t, 9, 1, sr);
    for (let j = 0; j < groan.length; j++) { const t = j / sr; o[Math.floor(0.06 * sr) + j] += groan[j] * 0.8 * Math.min(1, t / 0.05) * Math.exp(-t / 0.28); }
    evGristle(o, 0.03, 0.4, 1000, 0.8, 120, sr, rnd);
    const ts = []; for (let t = 0.1, k = 0; k < 10; k++, t += 0.04 + rnd() * 0.06) ts.push(t);
    evClicks(o, ts, 3800, 0.5, sr, rnd);                                            // shell shards
    return evFade(evNorm(evLP(evDrive(o, 4), 3600, sr), 0.8), sr);
  },
});

// ---------- v49: the armor clang (Pat's pick "Plate", Nov 30) ----------
// Your shots hitting plating they can't hurt yet: a dull heavy clank, as if the shot hits thick steel and stops dead.
// Replaces the old high sine ping. Six slightly different takes rotate so a stream doesn't sound like one sample.
// struck plate: a few inharmonic modes (thick bar ratios), each dying fast, so it reads as steel, not a note
function evModes(o, t0, f, dec, g, sr, rnd) {
  const R = [1, 2.32, 3.86, 5.41, 7.1], i0 = Math.floor(t0 * sr), n = Math.floor(dec * 7 * sr);
  R.forEach((r, k) => { const fq = f * r * (1 + (rnd() - 0.5) * 0.04), d = dec / (1 + k * 0.6), a = g / (1 + k * 0.5), ph = rnd() * 6.28;
    for (let j = 0; j < n && i0 + j < o.length; j++) { const t = j / sr; o[i0 + j] += Math.sin(6.283 * fq * t + ph) * Math.exp(-t / d) * a; } });
}
function evClangPlate(sr, seed) {
  const rnd = mulberry(seed), o = evMono(0.16, sr);
  bvHit(o, 0, 3200, 0.003, 1.1, rnd, sr, 0);
  evModes(o, 0, 520 + rnd() * 90, 0.022, 0.9, sr, rnd);
  evPunch(o, 0, 150, 0.012, 0.6, sr);
  evNoise(o, 0, 0.05, 1800, 700, 1.5, 1, evExp(0.01), 0.5, sr, rnd);
  return evFade(evNorm(evLP(evDrive(o, 3.5), 5200, sr), 0.5), sr);
}
const CLANG_N = 6;
for (let i = 0; i < CLANG_N; i++) ENEMY_VOICE['clang' + i] = (sr) => evClangPlate(sr, 101 + i);

// ---------- graft voices v2 (Dec 1, Pat: "Need a fantastic sound effect and feel when grafting and it still eludes me") ----------
// The old graft sound played the instant a seed was caught, but the tendril only clamps it a tenth of a second later
// and seats it at a quarter second, so the ear heard the hit before the eye saw it. These voices follow the picture:
//  graze: a dry skritch while a bullet skims you
//  catch: the tendril lashing out, a quiet whip
//  clamp: the bite, when the tendril closes on the seed: a hard hit built from layers (a metal or bone transient, a wet
//         body, a low thump), a few milliseconds apart so they read as one blow. Every layer sits low, with the top
//         rolled off and no chirping bubbles (Pat, Dec 1: the first batch was "so bright and happy and cartoony").
//         Each link of a run climbs a semitone; the wet layer climbs half as far
//  seat:  a short wet seal as the seed sinks into its slot
// A whole ring locking, or the twelfth link of a run, adds the heavy lock and a hair of a freeze.
// Each layer is rendered once into the sound bank (several takes), like the other heavy effects.
const GV_KINDS = { BITE: 1, MAW: 1, RIVET: 1, SINEW: 1, GRISTLE: 1, ANVIL: 1, 'GRAFT A': 1 };
const gvOn = () => !!GV_KINDS[GRAFT_SNDS[graftSnd]];
function gvBuf(dur, sr) { const n = Math.floor(dur * sr); return { n, L: new Float32Array(n), R: new Float32Array(n), sr }; }
function gvNoise(n, rnd) { const w = new Float32Array(n); for (let i = 0; i < n; i++) w[i] = rnd() * 2 - 1; return w; }
// bubbles: tiny damped sines whose pitch rises as they burst; a cluster of them is what makes a sound read as wet
function gvBubbles(B, rnd, t0, span, count, fLo, fHi, amp, riseK) {
  const { L, R, sr, n } = B;
  for (let k = 0; k < count; k++) {
    const t = t0 + span * Math.pow(rnd(), 1.6), f = fLo * Math.pow(fHi / fLo, rnd()), d = 0.005 + rnd() * 0.01;
    const a = amp * (0.4 + 0.6 * rnd()), rise = riseK === undefined ? 1.5 + rnd() * 2.5 : riseK, pan = rnd() * 2 - 1;
    const i0 = Math.floor(t * sr), m = Math.floor(d * 3 * sr); let ph = 0;
    for (let i = 0; i < m && i0 + i < n; i++) {
      const u = i / sr; ph += 2 * Math.PI * f * (1 + rise * u / d * 0.3) / sr;
      const v = Math.sin(ph) * Math.exp(-u / d) * a;
      L[i0 + i] += v * (1 - pan * 0.3); R[i0 + i] += v * (1 + pan * 0.3);
    }
  }
}
// modes: a struck piece of metal, a few inharmonic partials each with its own short decay
function gvModes(B, t0, f0, ratios, decays, amp) {
  const { L, R, sr, n } = B, i0 = Math.floor(t0 * sr);
  for (let i = i0; i < n; i++) {
    const u = (i - i0) / sr; let v = 0;
    for (let k = 0; k < ratios.length; k++) v += Math.sin(2 * Math.PI * f0 * ratios[k] * u + k) * Math.exp(-u / decays[k]) / (1 + k * 0.5);
    L[i] += v * amp; R[i] += v * amp * 0.94;
  }
}
// a click: a one-sample spike smeared by a highpass, the very front edge of a hard hit
function gvClick(B, rnd, t0, amp, dur) {
  const { L, R, sr, n } = B, i0 = Math.floor(t0 * sr), m = Math.floor(dur * sr), w = gvNoise(m, rnd);
  for (let i = 0; i < m && i0 + i < n; i++) { const e = Math.exp(-i / sr / (dur * 0.3)) * amp; L[i0 + i] += w[i] * e; R[i0 + i] += w[(i + 3) % m] * e; }
}
// grains: a crackle of very short noise bursts, filtered into a band (bone, chitin, grit)
function gvGrains(B, rnd, t0, span, count, fc, q, amp) {
  const { L, R, sr, n } = B, w = svf(gvNoise(n, rnd), () => fc, q, 1, sr);
  for (let k = 0; k < count; k++) {
    const t = t0 + span * Math.pow(rnd(), 1.8), d = 0.0006 + rnd() * 0.002, a = amp * (0.3 + 0.7 * rnd()) * (rnd() < 0.5 ? -1 : 1);
    const i0 = Math.floor(t * sr), m = Math.floor(d * sr);
    for (let i = 0; i < m && i0 + i < n; i++) { const e = Math.sin(Math.PI * i / m) * a; L[i0 + i] += w[i0 + i] * e; R[i0 + i] += w[i0 + i] * e * (0.8 + 0.4 * rnd()); }
  }
}
// a sweep: filtered noise whose band glides from f0 to f1, with an envelope
function gvSweep(B, rnd, t0, dur, f0, f1, q, amp, att) {
  const { L, R, sr, n } = B, i0 = Math.floor(t0 * sr), m = Math.min(n - i0, Math.floor(dur * sr));
  const w = svf(gvNoise(m, rnd), (i) => f0 * Math.pow(f1 / f0, i / m), q, 1, sr);
  for (let i = 0; i < m; i++) {
    const u = i / m, e = (u < att ? u / att : Math.exp(-(u - att) / (1 - att) * 3.5)) * amp;
    L[i0 + i] += w[i] * e; R[i0 + i] += w[i] * e * 0.92;
  }
}
// a thump: a low sine falling in pitch, the weight under a hit
function gvThump(B, t0, f0, f1, tau, amp) {
  const { L, R, sr, n } = B, i0 = Math.floor(t0 * sr); let ph = 0;
  for (let i = i0; i < n; i++) { const u = (i - i0) / sr; ph += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-u / (tau * 0.4))) / sr; const v = Math.sin(ph) * Math.exp(-u / tau) * amp; L[i] += v; R[i] += v; }
}
function gvFinish(B, drive, lp) {
  const { L, R, sr, n } = B, k = 1 - Math.exp(-2 * Math.PI * (lp || 9000) / sr); let l = 0, r = 0;
  for (let i = 0; i < n; i++) { l += (Math.tanh(L[i] * drive) - l) * k; r += (Math.tanh(R[i] * drive) - r) * k; L[i] = l; R[i] = r; }
  const f = Math.floor(0.008 * sr); for (let i = n - f; i < n; i++) { const g = (n - i) / f; L[i] *= g; R[i] *= g; }
  return [L, R];
}
// the layers, all low and dark
function gvMetal(seed, sr) {          // a heavy clamp: a dull crack, a low ringing bite, a second ratchet tooth
  const rnd = mulberry(seed), B = gvBuf(0.11, sr), j = 1 + (rnd() - 0.5) * 0.06;
  gvClick(B, rnd, 0, 1.0, 0.003);
  gvModes(B, 0.001, 520 * j, [1, 1.47, 2.09, 2.71], [0.04, 0.026, 0.016, 0.01], 0.75);
  gvClick(B, rnd, 0.016, 0.6, 0.003);
  gvModes(B, 0.016, 470 * j, [1, 1.52, 2.2], [0.026, 0.016, 0.01], 0.45);
  return gvFinish(B, 1.9, 4200);
}
function gvWet(seed, sr) {            // the wet body: a choked, falling squelch with a few deep glugs
  const rnd = mulberry(seed), B = gvBuf(0.13, sr);
  gvSweep(B, rnd, 0, 0.1, 620, 130, 2.2, 1.5, 0.06);
  gvBubbles(B, rnd, 0.004, 0.06, 5, 110, 300, 0.4, -0.6);
  return gvFinish(B, 1.6, 1700);
}
function gvCrunch(seed, sr) {         // thick bone giving way: a dense low crackle and a short crack
  const rnd = mulberry(seed), B = gvBuf(0.11, sr);
  gvClick(B, rnd, 0, 0.9, 0.003);
  gvGrains(B, rnd, 0.001, 0.055, 34, 1000 + rnd() * 300, 1.2, 1.7);
  gvGrains(B, rnd, 0.004, 0.045, 16, 420, 1.4, 1.4);
  return gvFinish(B, 1.9, 4600);
}
function gvRivet(seed, sr) {          // a hydraulic ram: a gust, a deep clank, a low hiss of pressure behind it
  const rnd = mulberry(seed), B = gvBuf(0.22, sr), j = 1 + (rnd() - 0.5) * 0.05;
  gvSweep(B, rnd, 0, 0.03, 1800, 900, 0.8, 0.7, 0.02);
  gvClick(B, rnd, 0.006, 1.0, 0.004);
  gvModes(B, 0.006, 300 * j, [1, 1.41, 2.13, 2.9], [0.08, 0.05, 0.03, 0.018], 0.85);
  gvSweep(B, rnd, 0.035, 0.16, 1500, 1100, 1.4, 0.18, 0.2);
  return gvFinish(B, 1.7, 4000);
}
function gvThumpL(seed, sr, heavy) {  // the weight under it
  const rnd = mulberry(seed), B = gvBuf(heavy ? 0.16 : 0.11, sr);
  gvThump(B, 0, heavy ? 82 : 96, heavy ? 28 : 36, heavy ? 0.06 : 0.04, 1.0);
  gvSweep(B, rnd, 0, 0.025, 320, 110, 1, 0.35, 0.05);
  return gvFinish(B, 1.5, 1200);
}
function gvSeal(seed, sr) {           // the seed sinking in: a low suck and a deep glug
  const rnd = mulberry(seed), B = gvBuf(0.15, sr);
  gvSweep(B, rnd, 0, 0.13, 520, 110, 2, 0.8, 0.3);
  gvBubbles(B, rnd, 0.035, 0.07, 3, 80, 180, 0.4, -0.5);
  return gvFinish(B, 1.3, 1300);
}
function gvLash(seed, sr) {           // the tendril whipping out: a low swish ending on a dull snap
  const rnd = mulberry(seed), B = gvBuf(0.08, sr);
  gvSweep(B, rnd, 0, 0.06, 260, 1100, 1.4, 1.0, 0.8);
  gvClick(B, rnd, 0.057, 0.4, 0.002);
  return gvFinish(B, 1.3, 2400);
}
function gvSkritch(seed, sr) {        // a bullet skimming the hull: a short scrape of grit
  const rnd = mulberry(seed), B = gvBuf(0.04, sr);
  gvGrains(B, rnd, 0, 0.026, 9, 2600, 0.9, 1.3);
  return gvFinish(B, 1.2, 4500);
}
// the new batch
function gvTear(seed, sr) {           // meat tearing: a stuttering low rip, sinew giving way strand by strand
  const rnd = mulberry(seed), B = gvBuf(0.11, sr), { L, R, n } = B;
  const w = svf(gvNoise(n, rnd), (i) => 900 - 500 * i / n, 1.6, 1, sr);
  let on = 1, left = 0;
  for (let i = 0; i < n; i++) {
    if (--left <= 0) { on = rnd() < 0.72 ? 0.4 + rnd() * 0.6 : 0.05; left = Math.floor((0.002 + rnd() * 0.006) * sr); }
    const u = i / n, e = Math.min(1, u * 40) * Math.exp(-u * 2.6) * on * 1.9;
    L[i] += w[i] * e; R[i] += w[i] * e * (0.85 + 0.3 * rnd());
  }
  gvGrains(B, rnd, 0.002, 0.07, 12, 380, 1.3, 1.1);
  return gvFinish(B, 2.0, 3400);
}
function gvSnap(seed, sr) {           // a thick bone snapping: one hard, dull crack with a hollow knock in it
  const rnd = mulberry(seed), B = gvBuf(0.07, sr), j = 1 + (rnd() - 0.5) * 0.08;
  gvClick(B, rnd, 0, 1.6, 0.004);
  gvModes(B, 0.0005, 190 * j, [1, 2.3, 3.6], [0.022, 0.012, 0.006], 0.8);
  gvGrains(B, rnd, 0.001, 0.012, 10, 1400, 1.1, 1.3);
  return gvFinish(B, 2.1, 4600);
}
function gvGrowl(seed, sr) {          // a guttural "hrrk": a choked, distorted low buzz, like the flesh itself grunting
  const rnd = mulberry(seed), B = gvBuf(0.1, sr), { L, R, n } = B, f0 = 62 + rnd() * 10;
  const raw = new Float32Array(n); let ph = 0;
  for (let i = 0; i < n; i++) { const u = i / sr; ph += (f0 * (1 - u * 2) * (1 + (rnd() - 0.5) * 0.25)) / sr; raw[i] = (ph % 1) * 2 - 1; }
  const w = svf(raw, (i) => 520 - 260 * i / n, 2.4, 1, sr);
  for (let i = 0; i < n; i++) { const u = i / n, e = Math.min(1, u * 25) * Math.exp(-u * 3) * 3; L[i] += w[i] * e; R[i] += w[i] * e; }
  return gvFinish(B, 2.6, 1600);
}
function gvSlam(seed, sr) {           // a hatch slamming shut: a deep steel body and a sub hit, almost no top
  const rnd = mulberry(seed), B = gvBuf(0.2, sr), j = 1 + (rnd() - 0.5) * 0.04;
  gvClick(B, rnd, 0, 1.2, 0.004);
  gvModes(B, 0.001, 210 * j, [1, 1.33, 1.97, 2.61, 3.4], [0.09, 0.06, 0.035, 0.02, 0.012], 0.9);
  gvThump(B, 0, 70, 26, 0.07, 0.9);
  return gvFinish(B, 1.8, 3200);
}
function gvJobs(sr) {
  const J = [];
  const add = (name, f, seeds) => seeds.forEach(s => J.push([name, () => f(s, sr)]));
  add('gv_metal', gvMetal, [201, 202, 203, 204]); add('gv_wet', gvWet, [211, 212, 213, 214]);
  add('gv_crunch', gvCrunch, [221, 222, 223, 224]); add('gv_rivet', gvRivet, [231, 232, 233]);
  add('gv_thump', (s) => gvThumpL(s, sr, false), [241, 242]); add('gv_thumpH', (s) => gvThumpL(s, sr, true), [243, 244]);
  add('gv_seal', gvSeal, [251, 252, 253]); add('gv_lash', gvLash, [261, 262, 263]); add('gv_skritch', gvSkritch, [271, 272, 273, 274]);
  add('gv_tear', gvTear, [281, 282, 283, 284]); add('gv_snap', gvSnap, [291, 292, 293, 294]);
  add('gv_growl', gvGrowl, [301, 302, 303]); add('gv_slam', gvSlam, [311, 312, 313]);
  return J;
}
// each voice: [layer, volume, delay in s, how much of the run's climb it takes]
const GV_RECIPE = {
  BITE:    { hit: [['gv_metal', 0.55, 0, 1], ['gv_wet', 0.45, 0.005, 0.5], ['gv_thump', 0.40, 0.003, 0]], seal: 0.32 },
  MAW:     { hit: [['gv_crunch', 0.7, 0, 1], ['gv_wet', 0.5, 0.008, 0.5], ['gv_thumpH', 0.44, 0.002, 0]], seal: 0.4 },
  RIVET:   { hit: [['gv_rivet', 0.5, 0, 1], ['gv_wet', 0.32, 0.012, 0.5], ['gv_thump', 0.36, 0.006, 0]], seal: 0.28 },
  SINEW:   { hit: [['gv_snap', 0.6, 0, 1], ['gv_tear', 0.65, 0.004, 0.5], ['gv_thump', 0.40, 0.002, 0]], seal: 0.36 },
  GRISTLE: { hit: [['gv_snap', 0.45, 0, 1], ['gv_growl', 0.45, 0.006, 0.4], ['gv_thumpH', 0.40, 0.002, 0]], seal: 0.34 },
  ANVIL:   { hit: [['gv_slam', 0.55, 0, 1], ['gv_wet', 0.38, 0.01, 0.5], ['gv_thumpH', 0.36, 0.003, 0]], seal: 0.3 },
  // Dec 3: Pat's recorded graft (ElevenLabs), alone on the clamp, climbing a semitone a link; MAW stands in until it decodes
  'GRAFT A': { hit: [['sx_graft', 1.5, 0, 1]], seal: 0, need: 'sx_graft' },
};
let gvAt = 0;
// the clamp: called when a tendril closes on its seed (06b graftClamp)
function gvClamp(g) {
  if (!actx || muted || !gvOn()) return;
  let R = GV_RECIPE[GRAFT_SNDS[graftSnd]]; const now = actx.currentTime;
  if (R.need && !(BANK[R.need] || []).length) R = GV_RECIPE.MAW;
  const at = Math.max(now, gvAt + 0.042); if (at - now > 0.2) return;     // a crowd of clamps plays as a tight trill
  gvAt = at;
  const [x] = graftPos(g), pan = panX(x), step = Math.min((g.run || 1) - 1, 12), d = at - now;
  // each link of a run climbs a semitone (Pat, Dec 1: "bring back the climbing pitch"); the wet layer climbs half as far
  for (const [name, vol, dl, climb] of R.hit) bank(name, vol, { pan, rate: Math.pow(2, step * climb / 12), vary: 0.03, delay: d + dl, verb: 0.04 });
  if (g.ringLock || g.run === 12) { bank('ringLock', 0.6, { pan, vary: 0, verb: 0.12, delay: d + 0.03, rate: 0.8, lp: 3500 }); bank('gv_thumpH', 0.55, { delay: d + 0.03, vary: 0 }); if (g.fx !== undefined) hitStop = Math.max(hitStop, 0.03); }
}
// the seat: the seed sinks into its slot
function gvSeat(g) {
  if (!actx || muted || !gvOn() || !gate('gvseal', 45)) return;
  const [x] = graftPos(g), R = GV_RECIPE[GRAFT_SNDS[graftSnd]], v = R.need && !(BANK[R.need] || []).length ? GV_RECIPE.MAW.seal : R.seal; if (!v) return;
  bank('gv_seal', v, { pan: panX(x), vary: 0.06, verb: 0.06 });
}
// the catch: the tendril lashes out (in place of the old graft sound, which fired here)
function gvCatch(x) { if (gate('gvlash', 40)) bank('gv_lash', 0.18, { pan: panX(x), vary: 0.08 }); }
function gvGraze(x, semis) { const rate = Math.pow(2, (semis || 0) / 12); if (gate('graze', 45) && !bank('sx_graze', 0.32, { pan: panX(x), vary: 0.03, rate })) bank('gv_skritch', 0.12, { pan: panX(x), vary: 0.03, rate }); }   // Dec 3: Pat's recorded graze; Dec 15: pitch climbs the graze ladder (+7 semis cap, 06b)
// Options: hearing a voice plays a short run, catch to seat, so you hear the whole graft
function gvDemo() {
  for (let i = 0; i < 5; i++) {
    const g = { run: i + 1, ring: 0, slot: 0, ringLock: i === 4 };
    setTimeout(() => gvCatch(W / 2), i * 140); setTimeout(() => gvClamp(g), i * 140 + 100); setTimeout(() => gvSeat(g), i * 140 + 260);
  }
}

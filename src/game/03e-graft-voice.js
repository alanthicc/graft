// ---------- graft voices v2 (Dec 1, Pat: "Need a fantastic sound effect and feel when grafting and it still eludes me") ----------
// The old graft sound played the instant a seed was caught, but the tendril only clamps it a tenth of a second later
// and seats it at a quarter second, so the ear heard the hit before the eye saw it. These voices follow the picture:
//  graze: a dry skritch while a bullet skims you
//  catch: the tendril lashing out, a quiet whip
//  clamp: the bite, when the tendril closes on the seed: a hard hit built from layers (a metal or bone transient, a wet
//         body, a low thump), a few milliseconds apart so they read as one blow. Each link of a run climbs a semitone;
//         the wet layer climbs only half as far so it stays meaty, not cartoony
//  seat:  a short wet seal as the seed sinks into its slot
// A whole ring locking, or the twelfth link of a run, adds the heavy lock and a hair of a freeze.
// Each layer is rendered once into the sound bank (several takes), like the other heavy effects.
const GV_KINDS = { BITE: 1, MAW: 1, RIVET: 1 };
const gvOn = () => !!GV_KINDS[GRAFT_SNDS[graftSnd]];
function gvBuf(dur, sr) { const n = Math.floor(dur * sr); return { n, L: new Float32Array(n), R: new Float32Array(n), sr }; }
function gvNoise(n, rnd) { const w = new Float32Array(n); for (let i = 0; i < n; i++) w[i] = rnd() * 2 - 1; return w; }
// bubbles: tiny damped sines whose pitch rises as they burst; a cluster of them is what makes a sound read as wet
function gvBubbles(B, rnd, t0, span, count, fLo, fHi, amp) {
  const { L, R, sr, n } = B;
  for (let k = 0; k < count; k++) {
    const t = t0 + span * Math.pow(rnd(), 1.6), f = fLo * Math.pow(fHi / fLo, rnd()), d = 0.005 + rnd() * 0.01;
    const a = amp * (0.4 + 0.6 * rnd()), rise = 1.5 + rnd() * 2.5, pan = rnd() * 2 - 1;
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
// the layers
function gvMetal(seed, sr) {          // a staple-gun clamp: a crack, a bright ringing bite, a second ratchet tooth
  const rnd = mulberry(seed), B = gvBuf(0.09, sr), j = 1 + (rnd() - 0.5) * 0.06;
  gvClick(B, rnd, 0, 1.4, 0.003);
  gvModes(B, 0.001, 2150 * j, [1, 2.32, 3.74, 5.1], [0.028, 0.017, 0.011, 0.007], 0.55);
  gvClick(B, rnd, 0.013, 0.8, 0.002);
  gvModes(B, 0.013, 2290 * j, [1, 2.41, 3.9], [0.018, 0.01, 0.006], 0.32);
  return gvFinish(B, 1.6, 7500);
}
function gvWet(seed, sr) {            // the wet body: a squelch of bursting bubbles over a gliding, choked band of noise
  const rnd = mulberry(seed), B = gvBuf(0.12, sr);
  gvSweep(B, rnd, 0, 0.09, 1200, 260, 2.6, 1.3, 0.06);
  gvBubbles(B, rnd, 0.002, 0.06, 11, 320, 1500, 0.32);
  return gvFinish(B, 1.4, 5000);
}
function gvCrunch(seed, sr) {         // bone and chitin giving way: a dense crackle and a short crack
  const rnd = mulberry(seed), B = gvBuf(0.1, sr);
  gvClick(B, rnd, 0, 1.0, 0.002);
  gvGrains(B, rnd, 0.001, 0.05, 34, 2600 + rnd() * 900, 1.1, 1.6);
  gvGrains(B, rnd, 0.004, 0.04, 14, 900, 1.4, 1.1);
  return gvFinish(B, 1.7, 7000);
}
function gvRivet(seed, sr) {          // a pneumatic rivet: a blast of air, a heavy clank, a hydraulic hiss behind it
  const rnd = mulberry(seed), B = gvBuf(0.2, sr), j = 1 + (rnd() - 0.5) * 0.05;
  gvSweep(B, rnd, 0, 0.03, 5200, 2600, 0.8, 0.9, 0.02);
  gvClick(B, rnd, 0.006, 1.3, 0.003);
  gvModes(B, 0.006, 860 * j, [1, 1.58, 2.76, 3.93], [0.06, 0.04, 0.024, 0.014], 0.7);
  gvSweep(B, rnd, 0.03, 0.15, 3600, 2800, 1.6, 0.16, 0.2);
  return gvFinish(B, 1.5, 8000);
}
function gvThumpL(seed, sr, heavy) {  // the weight under it
  const rnd = mulberry(seed), B = gvBuf(heavy ? 0.13 : 0.09, sr);
  gvThump(B, 0, heavy ? 120 : 140, heavy ? 44 : 55, heavy ? 0.05 : 0.032, heavy ? 1.0 : 0.8);
  gvSweep(B, rnd, 0, 0.025, 500, 180, 1, 0.35, 0.05);
  return gvFinish(B, 1.3, 2500);
}
function gvSeal(seed, sr) {           // the seed sinking in: a small suck and a few low bubbles
  const rnd = mulberry(seed), B = gvBuf(0.14, sr);
  gvSweep(B, rnd, 0, 0.12, 1500, 320, 2, 0.7, 0.35);
  gvBubbles(B, rnd, 0.03, 0.08, 5, 240, 700, 0.3);
  return gvFinish(B, 1.2, 4000);
}
function gvLash(seed, sr) {           // the tendril whipping out: a rising swish ending on a tiny crack
  const rnd = mulberry(seed), B = gvBuf(0.08, sr);
  gvSweep(B, rnd, 0, 0.06, 700, 3800, 1.5, 0.9, 0.8);
  gvClick(B, rnd, 0.057, 0.55, 0.0015);
  return gvFinish(B, 1.2, 9000);
}
function gvSkritch(seed, sr) {        // a bullet skimming the hull: a few dry grains of grit
  const rnd = mulberry(seed), B = gvBuf(0.035, sr);
  gvGrains(B, rnd, 0, 0.022, 7, 6200, 0.9, 1.2);
  return gvFinish(B, 1.1, 11000);
}
function gvJobs(sr) {
  const J = [];
  const add = (name, f, seeds) => seeds.forEach(s => J.push([name, () => f(s, sr)]));
  add('gv_metal', gvMetal, [201, 202, 203, 204]); add('gv_wet', gvWet, [211, 212, 213, 214]);
  add('gv_crunch', gvCrunch, [221, 222, 223, 224]); add('gv_rivet', gvRivet, [231, 232, 233]);
  add('gv_thump', (s) => gvThumpL(s, sr, false), [241, 242]); add('gv_thumpH', (s) => gvThumpL(s, sr, true), [243, 244]);
  add('gv_seal', gvSeal, [251, 252, 253]); add('gv_lash', gvLash, [261, 262, 263]); add('gv_skritch', gvSkritch, [271, 272, 273, 274]);
  return J;
}
// each voice: [layer, volume, delay in s, how much of the run's climb it takes]
const GV_RECIPE = {
  BITE:  { hit: [['gv_metal', 0.5, 0, 1], ['gv_wet', 0.42, 0.005, 0.5], ['gv_thump', 0.42, 0.003, 0]], seal: 0.3 },
  MAW:   { hit: [['gv_crunch', 0.5, 0, 1], ['gv_wet', 0.48, 0.008, 0.5], ['gv_thumpH', 0.5, 0.002, 0]], seal: 0.42 },
  RIVET: { hit: [['gv_rivet', 0.46, 0, 1], ['gv_wet', 0.3, 0.012, 0.5], ['gv_thump', 0.4, 0.006, 0]], seal: 0.26 },
};
let gvAt = 0;
// the clamp: called when a tendril closes on its seed (06b graftClamp)
function gvClamp(g) {
  if (!actx || muted || !gvOn()) return;
  const R = GV_RECIPE[GRAFT_SNDS[graftSnd]], now = actx.currentTime;
  const at = Math.max(now, gvAt + 0.042); if (at - now > 0.2) return;     // a crowd of clamps plays as a tight trill
  gvAt = at;
  const [x] = graftPos(g), pan = panX(x), step = Math.min((g.run || 1) - 1, 12), d = at - now;
  for (const [name, vol, dl, climb] of R.hit) bank(name, vol, { pan, rate: Math.pow(2, step * climb / 12), vary: 0.03, delay: d + dl, verb: 0.05 });
  if (g.ringLock || g.run === 12) { bank('ringLock', 0.6, { pan, vary: 0, verb: 0.12, delay: d + 0.03 }); bank('gv_thumpH', 0.5, { delay: d + 0.03, vary: 0 }); if (g.fx !== undefined) hitStop = Math.max(hitStop, 0.03); }
}
// the seat: the seed sinks into its slot
function gvSeat(g) {
  if (!actx || muted || !gvOn() || !gate('gvseal', 45)) return;
  const [x] = graftPos(g);
  bank('gv_seal', GV_RECIPE[GRAFT_SNDS[graftSnd]].seal, { pan: panX(x), vary: 0.06, verb: 0.08 });
}
// the catch: the tendril lashes out (in place of the old graft sound, which fired here)
function gvCatch(x) { if (gate('gvlash', 40)) bank('gv_lash', 0.2, { pan: panX(x), vary: 0.08 }); }
function gvGraze(x) { if (gate('graze', 45)) bank('gv_skritch', 0.14, { pan: panX(x), vary: 0.12 }); }
// Options: hearing a voice plays a short run, catch to seat, so you hear the whole graft
function gvDemo() {
  for (let i = 0; i < 5; i++) {
    const g = { run: i + 1, ring: 0, slot: 0, ringLock: i === 4 };
    setTimeout(() => gvCatch(W / 2), i * 140); setTimeout(() => gvClamp(g), i * 140 + 100); setTimeout(() => gvSeat(g), i * 140 + 260);
  }
}

// ---------- v40: boss signature sounds ----------
// Every boss gets three sounds in its own voice: a roar as it arrives, a cue that winds up before its big attack, and
// a break-apart that runs with the staged death (the wrench and the crunches, then a critical whine that quickens
// until the bloom; the bloom itself is the boss's usual death blast).
// Voices come in six families, each boss tuned to its own pitch and grit:
//   metal (Halberd, Dreadnought, Spindle): engine growl, horn, bending steel, ringing plates
//   hive  (Broodline, Matriarch): a rough creature roar through moving vowel formants, mandible clicks, insect buzz
//   light (Loom, Heliostat, Corona): a swelling detuned chord with a rising whoosh; glass that shatters
//   choir (the Choir): a cluster of sung voices that slides down; voices cut out one by one as it dies
//   flesh (the First Graft): wet heartbeats and a gurgling roar; its heart speeds up and bursts
//   wood  (the Root): stick-slip creaks, a deep groan, cracking timber
// Pure math into Float32Arrays (uses svf, mulberry and wobble from 03a-sfx-bank.js), so it renders the same in the
// game's sound bank and in tools/sfx/preview-bosses.js.
const BOSS_VOICE = {
  halberd:    { fam: 'metal', f0: 72, grit: 0.7 },
  warship:    { fam: 'metal', f0: 40, grit: 1 },
  spindle:    { fam: 'metal', f0: 118, grit: 0.5 },
  // brood: v45, Pat: the Broodline's voice didn't fit, so it keeps the usual blasts
  matriarch:  { fam: 'hive', f0: 66, grit: 1 },
  loom:       { fam: 'light', f0: 220, grit: 0.4 },
  // Dec 2 (Pat): the Heliostat's arrival sounded like a moo; it comes in an octave and more lower, with no rising glide
  helio:      { fam: 'light', f0: 165, grit: 0.6, roarF0: 62, flat: true },
  corona:     { fam: 'light', f0: 98, grit: 1 },
  choir:      { fam: 'choir', f0: 196, grit: 0.5 },
  firstgraft: { fam: 'flesh', f0: 82, grit: 0.8 },
  root:       { fam: 'wood', f0: 55, grit: 1 },
  warden:     { fam: 'metal', f0: 50, grit: 0.9 },
  gate:       { fam: 'hive', f0: 150, grit: 0.5 },
};
function bvOsc(n, fq, shape, rnd, jit, sr) {
  const y = new Float32Array(n), wb = jit ? wobble(n, 9, jit, rnd, sr) : null; let ph = rnd();
  for (let i = 0; i < n; i++) {
    ph += fq(i / sr) * (wb ? wb[i] : 1) / sr; ph -= Math.floor(ph);
    y[i] = shape === 'saw' ? 2 * ph - 1 : shape === 'sq' ? (ph < 0.5 ? 1 : -1) : shape === 'tri' ? 1 - 4 * Math.abs(ph - 0.5) : Math.sin(2 * Math.PI * ph);
  }
  return y;
}
function bvNoise(n, rnd) { const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = rnd() * 2 - 1; return y; }
const bvF = (x, f, q, mode, sr) => svf(x, (i) => f(i / sr), q, mode, sr);
function bvAdd(o, x, g, sr) { for (let i = 0; i < o.length && i < x.length; i++) o[i] += x[i] * g(i / sr); }
// attack/hold/release envelope
const bvEnv = (a, h, r) => (t) => t < a ? t / a : t < a + h ? 1 : Math.max(0, 1 - (t - a - h) / r);
// a short hit at time t0: filtered noise burst plus an optional ring
function bvHit(o, t0, f, dec, g, rnd, sr, ring) {
  const i0 = Math.floor(t0 * sr), m = Math.floor(dec * 6 * sr);
  let lo = 0, bd = 0; const fc = 2 * Math.sin(Math.PI * Math.min(0.24, f / sr));
  for (let j = 0; j < m && i0 + j < o.length; j++) {
    const t = j / sr, x = rnd() * 2 - 1; lo += fc * bd; const hi = x - lo - 0.5 * bd; bd += fc * hi;
    o[i0 + j] += (bd * 1.6 + (t < 0.004 ? x : 0)) * g * Math.exp(-t / dec) + (ring ? Math.sin(2 * Math.PI * ring * t + Math.sin(2 * Math.PI * ring * 1.37 * t) * 1.2) * g * 0.35 * Math.exp(-t / (dec * 2.5)) : 0);
  }
}
// the family's sustained voice from t0 to t1, pitch following fq(t), loudness env(t)
function bvVoice(o, V, fq, env, rnd, sr, bright) {
  const n = o.length, g = V.grit, b = bright || 1;
  if (V.fam === 'metal') {
    const a = bvOsc(n, fq, 'saw', rnd, 0.01, sr), c = bvOsc(n, (t) => fq(t) * 1.007, 'saw', rnd, 0.01, sr);
    for (let i = 0; i < n; i++) a[i] += c[i];
    const lp = bvF(a, (t) => 400 + 2600 * b * env(t), 1.2, 0, sr), horn = bvF(a, (t) => Math.max(320, fq(t) * 6.02), 7, 1, sr), horn2 = bvF(a, () => 1250, 5, 1, sr);
    bvAdd(o, lp, (t) => env(t) * 0.35, sr); bvAdd(o, horn, (t) => env(t) * 1.3 * g, sr); bvAdd(o, horn2, (t) => env(t) * 0.9, sr);
    const scr = bvOsc(n, (t) => fq(t) * 23 * (1 + 0.02 * Math.sin(t * 31)), 'sin', rnd, 0.02, sr);
    bvAdd(o, scr, (t) => env(t) * env(t) * 0.07 * g, sr);
  } else if (V.fam === 'hive') {
    const a = bvOsc(n, fq, 'saw', rnd, 0.09, sr), fl = wobble(n, 34, 0.35, rnd, sr); for (let i = 0; i < n; i++) a[i] *= fl[i];
    const f1 = bvF(a, (t) => 520 + 260 * Math.sin(t * 2.1), 7, 1, sr), f2 = bvF(a, (t) => 1100 + 300 * Math.sin(t * 1.7 + 1), 8, 1, sr), f3 = bvF(a, () => 2500, 9, 1, sr);
    for (const [f, k] of [[f1, 0.7], [f2, 0.5], [f3, 0.3 * b]]) bvAdd(o, f, (t) => env(t) * k, sr);
    const buzz = bvOsc(n, (t) => fq(t) * 2.03, 'sq', rnd, 0.03, sr), bz = bvF(buzz, () => 1800, 3, 1, sr);
    bvAdd(o, bz, (t) => env(t) * 0.12 * g, sr);
  } else if (V.fam === 'light') {
    for (const [r, k, d] of [[1, 0.5, 0], [1.5, 0.35, 0.004], [2, 0.3, -0.003], [2.52, 0.22, 0.006], [3.01, 0.15, 0], [4.02, 0.08, 0.002]]) {
      const s = bvOsc(n, (t) => fq(t) * 2 * r * (1 + d), 'sin', rnd, 0.002, sr); bvAdd(o, s, (t) => env(t) * k * (0.75 + 0.25 * Math.sin(t * (7 + r * 3))), sr);
    }
    const w = bvF(bvNoise(n, rnd), (t) => 300 + 4000 * env(t) * b, 2.5, 1, sr); bvAdd(o, w, (t) => env(t) * 0.25 * g, sr);
    const hum = bvOsc(n, (t) => fq(t) / 2, 'tri', rnd, 0, sr); bvAdd(o, hum, (t) => env(t) * 0.12, sr);
  } else if (V.fam === 'choir') {
    for (const [r, k] of [[1, 0.4], [1.06, 0.3], [1.19, 0.3], [1.5, 0.3], [1.59, 0.22], [0.5, 0.3]]) {
      const s = bvOsc(n, (t) => fq(t) * r * (1 + 0.012 * Math.sin(t * (5 + r))), 'saw', rnd, 0.004, sr);
      const v = bvF(s, () => 700, 8, 1, sr), v2 = bvF(s, () => 1150, 9, 1, sr), v3 = bvF(s, () => 2600, 10, 1, sr);
      for (const [f, kk] of [[v, 1], [v2, 0.6], [v3, 0.25 * b]]) bvAdd(o, f, (t) => env(t) * k * kk, sr);
    }
    const br = bvF(bvNoise(n, rnd), () => 1800, 1.5, 1, sr); bvAdd(o, br, (t) => env(t) * 0.08, sr);
  } else if (V.fam === 'flesh') {
    const a = bvOsc(n, fq, 'saw', rnd, 0.12, sr), f1 = bvF(a, (t) => 420 + 180 * Math.sin(t * 3), 6, 1, sr), f2 = bvF(a, () => 900, 7, 1, sr);
    bvAdd(o, f1, (t) => env(t) * 0.8, sr); bvAdd(o, f2, (t) => env(t) * 0.4, sr);
    const wet = bvF(bvNoise(n, rnd), (t) => 220 + 160 * Math.sin(t * 23), 4, 1, sr); bvAdd(o, wet, (t) => env(t) * 0.5 * g, sr);
    // bubbles: little chirps rising in pitch
    for (let k = 0; k < 40; k++) { const t0 = rnd() * (o.length / sr), i0 = Math.floor(t0 * sr), f = 300 + rnd() * 600; if (env(t0) < 0.2) continue; for (let j = 0; j < 0.05 * sr && i0 + j < n; j++) { const u = j / sr; o[i0 + j] += Math.sin(2 * Math.PI * f * (1 + u * 12) * u) * Math.exp(-u / 0.012) * 0.25 * env(t0); } }
  } else {
    // wood: stick-slip creak (an impulse train at a wandering rate through body resonances) over a deep groan
    const tr = new Float32Array(n); let ph = 0; const wr = wobble(n, 3, 0.6, rnd, sr);
    for (let i = 0; i < n; i++) { ph += (14 + 50 * wr[i] * env(i / sr)) / sr; if (ph >= 1) { ph -= 1; tr[i] = 1; } }
    for (const [f, k] of [[260, 1], [710, 0.7], [1550, 0.4 * b]]) bvAdd(o, bvF(tr, () => f, 14, 1, sr), (t) => env(t) * k * 4, sr);
    const gr = bvF(bvOsc(n, fq, 'saw', rnd, 0.03, sr), (t) => 200 + 900 * env(t), 1.5, 0, sr); bvAdd(o, gr, (t) => env(t) * 0.2, sr);
  }
}
function bvFinish(o, sr, drive) {
  // normalise first so the drive only rounds the peaks and the shape of the sound survives
  const n = o.length, d = Math.floor(0.009 * sr), L = new Float32Array(n), R = new Float32Array(n); let p0 = 0;
  for (let i = 0; i < n; i++) p0 = Math.max(p0, Math.abs(o[i]));
  const k0 = 1 / (p0 || 1), dr = drive || 1.6, nd = 1 / Math.tanh(dr); let pk = 0;
  for (let i = 0; i < n; i++) { const x = Math.tanh(o[i] * k0 * dr) * nd; L[i] = x; R[i] = x * 0.82 + (i >= d ? Math.tanh(o[i - d] * k0 * dr) * nd * 0.3 : 0); pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); }
  const fade = Math.floor(0.05 * sr);
  for (let i = 0; i < n; i++) { const k = 0.9 / (pk || 1) * (i > n - fade ? (n - i) / fade : 1); L[i] *= k; R[i] *= k; }
  return [L, R];
}
// the arrival roar, 2.6 s: rises, holds, falls away
function renderBossRoar(name, sr) {
  const V = BOSS_VOICE[name], rnd = mulberry(500 + V.f0), n = Math.floor(2.6 * sr), o = new Float32Array(n);
  const f0 = V.roarF0 || V.f0, env = (t) => Math.min(1, t / 0.35) * (t < 1.6 ? 1 : Math.max(0, 1 - (t - 1.6) / 1));
  const bend = V.flat ? (t) => f0 * (1 - 0.1 * Math.max(0, t - 1.4)) : (t) => f0 * (0.78 + 0.32 * Math.min(1, t / 0.5) - 0.18 * Math.max(0, t - 1.4));
  bvVoice(o, V, bend, env, rnd, sr);
  const sub = bvOsc(n, (t) => bend(t) / 2, 'sin', rnd, 0, sr); bvAdd(o, sub, (t) => env(t) * (V.fam === 'wood' ? 0.05 : 0.22), sr);
  const rum = bvF(bvNoise(n, rnd), () => 110, 0.8, 0, sr); bvAdd(o, rum, (t) => env(t) * (V.fam === 'wood' ? 0.15 : 0.5) * V.grit, sr);
  if (V.fam === 'hive') for (let k = 0; k < 14; k++) bvHit(o, rnd() * 0.5, 3200, 0.006, 0.5, rnd, sr);
  if (V.fam === 'flesh') for (const t0 of [0, 0.28]) { bvHit(o, t0, 70, 0.07, 1.4, rnd, sr); }
  if (V.fam === 'wood') for (let k = 0; k < 5; k++) bvHit(o, 0.2 + rnd() * 1.6, 2200, 0.01, 0.9, rnd, sr);
  if (V.fam === 'metal') bvHit(o, 0, 900, 0.05, 1.2, rnd, sr, V.f0 * 11);
  return bvFinish(o, sr, 1.5 + V.grit);
}
// the wind-up before the big attack, 1.5 s: climbs and quickens, then a hard accent at 1.3 s when it lets go
function renderBossCue(name, sr) {
  const V = BOSS_VOICE[name], rnd = mulberry(700 + V.f0), n = Math.floor(1.5 * sr), o = new Float32Array(n), T = 1.3;
  const up = (t) => Math.min(1, t / T), fq = (t) => V.f0 * 1.5 * Math.pow(4, up(t)), trem = (t) => 0.55 + 0.45 * Math.sin(2 * Math.PI * (6 * t + 9 * t * t));
  const env = (t) => (t < T ? 0.25 + 0.75 * up(t) * up(t) : Math.max(0, 1 - (t - T) / 0.15)) * trem(t);
  bvVoice(o, V, fq, env, rnd, sr, 1.3);
  const hiss = bvF(bvNoise(n, rnd), (t) => 500 + 2800 * up(t), 3, 1, sr); bvAdd(o, hiss, (t) => (t < T ? up(t) * up(t) : 0) * 0.2, sr);
  // ticks that close up as it charges
  let tt = 0.05; while (tt < T) { bvHit(o, tt, V.fam === 'light' ? 5200 : V.fam === 'wood' ? 1800 : 2600, 0.005, 0.35 + 0.4 * up(tt), rnd, sr, V.fam === 'light' || V.fam === 'metal' ? V.f0 * 16 : 0); tt += 0.22 * (1 - up(tt)) + 0.035; }
  if (V.fam === 'flesh') { let h = 0; while (h < T) { bvHit(o, h, 80, 0.05, 1.2, rnd, sr); h += 0.34 * (1 - up(h) * 0.8); } }
  bvHit(o, T, 600, 0.08, 1.8, rnd, sr, V.f0 * 6);
  const sub = bvOsc(n, (t) => 50 * Math.exp(-(t - T) * 8), 'sin', rnd, 0, sr); bvAdd(o, sub, (t) => t > T ? Math.exp(-(t - T) / 0.12) * 0.9 : 0, sr);
  return bvFinish(o, sr, 1.8);
}
// the break-apart, 2.6 s from the moment it starts dying: its voice wrenched down (0-1 s), then crunches marching
// across the hull (1-2.2 s) as the breaches blow
function renderBossBreak(name, sr) {
  const V = BOSS_VOICE[name], rnd = mulberry(900 + V.f0), n = Math.floor(2.6 * sr), o = new Float32Array(n), A = 1.0, B = 2.2;
  const env = (t) => t < 0.05 ? t / 0.05 : t < B ? 1 - 0.55 * (t / B) : Math.max(0, 0.45 * (1 - (t - B) / 0.4));
  bvVoice(o, V, (t) => V.f0 * (1.1 - 0.5 * Math.min(1, t / 2.9)) * (1 + 0.04 * Math.sin(t * 13)), env, rnd, sr, 1.2);
  bvHit(o, 0, 500, 0.12, 2, rnd, sr, V.f0 * 9);
  for (let k = 0; k < 11; k++) {
    const t0 = A + (B - A) * (k / 11) + rnd() * 0.06;
    if (V.fam === 'metal') bvHit(o, t0, 700 + rnd() * 900, 0.05, 1.3, rnd, sr, 900 + rnd() * 2400);
    else if (V.fam === 'hive') { bvHit(o, t0, 2400 + rnd() * 1500, 0.02, 1.2, rnd, sr); bvHit(o, t0 + 0.01, 300, 0.05, 0.9, rnd, sr); }
    else if (V.fam === 'light') for (let s = 0; s < 6; s++) bvHit(o, t0 + rnd() * 0.08, 5000, 0.004, 0.5, rnd, sr, 2400 + rnd() * 4600);
    else if (V.fam === 'choir') bvHit(o, t0, 400, 0.06, 1, rnd, sr, V.f0 * (2 + (k % 4)));
    else if (V.fam === 'flesh') { bvHit(o, t0, 160, 0.08, 1.4, rnd, sr); bvHit(o, t0 + 0.02, 1200, 0.03, 0.6, rnd, sr); }
    else { bvHit(o, t0, 1900, 0.012, 1.6, rnd, sr); bvHit(o, t0 + 0.005, 380, 0.06, 0.9, rnd, sr); }
    bvHit(o, t0, 160, 0.1, 0.5, rnd, sr);
  }
  return bvFinish(o, sr, 2.2);
}
// critical, 0.75 s from DEATH_B: a whine climbing through pulses that come faster and faster, cut off by the bloom
function renderBossCrit(name, sr) {
  const V = BOSS_VOICE[name], rnd = mulberry(950 + V.f0), D = 0.7, n = Math.floor(0.75 * sr), o = new Float32Array(n);
  const wh = bvOsc(n, (t) => V.f0 * 4 * Math.pow(5, Math.min(1, t / D)), V.fam === 'light' || V.fam === 'choir' ? 'sin' : 'saw', rnd, 0, sr);
  const whf = bvF(wh, () => 1900, 1.2, 0, sr);
  bvAdd(o, whf, (t) => (0.3 + 0.7 * Math.min(1, t / D)) * (0.5 + 0.5 * Math.sign(Math.sin(2 * Math.PI * (8 * t + 22 * t * t)))), sr);
  const sw = bvOsc(n, (t) => V.f0 * 2 * Math.pow(3, Math.min(1, t / D)), 'sin', rnd, 0, sr); bvAdd(o, sw, (t) => 0.4 * Math.min(1, t / D), sr);
  return bvFinish(o, sr, 1.6);
}
// ---- in the game: every boss's sounds are rendered once the sound starts, on a background worker so the game never
// stalls (about 15 s of work, done long before the first boss). Where a worker can't be made, a boss's sounds are
// rendered the first time it shows up instead (the roar at once, the rest just after), at half rate to keep it short.
const bvDone = {}; let bvW = null;
const BV_KINDS = [['Roar', renderBossRoar], ['Cue', renderBossCue], ['Break', renderBossBreak], ['Crit', renderBossCrit]];
function bvPut(k, l, r, sr) { try { const b = actx.createBuffer(2, l.length, sr); b.getChannelData(0).set(l); b.getChannelData(1).set(r); BANK[k] = [b]; } catch (e) {} }
function bvStart() {
  if (!actx || bvW !== null) return; bvW = false;
  try {
    const fns = [mulberry, svf, wobble, bvOsc, bvNoise, bvAdd, bvHit, bvVoice, bvFinish, renderBossRoar, renderBossCue, renderBossBreak, renderBossCrit];
    const src = fns.map(String).join('\n') + '\nconst bvF = ' + bvF + ';\nconst BOSS_VOICE = ' + JSON.stringify(BOSS_VOICE) + ';\n' +
      'const R = {Roar: renderBossRoar, Cue: renderBossCue, Break: renderBossBreak, Crit: renderBossCrit};\n' +
      'onmessage = (m) => { const [name, kind, sr] = m.data; let l = null, r = null; try { [l, r] = R[kind](name, sr); } catch (e) {} postMessage([name, kind, sr, l, r], l ? [l.buffer, r.buffer] : []); };';
    const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    w.onmessage = (m) => { const [name, kind, sr, l, r] = m.data; if (l && !BANK['bv' + kind + '_' + name]) bvPut('bv' + kind + '_' + name, l, r, sr); };
    w.onerror = () => { bvW = false; for (const n in bvDone) if (bvDone[n] === 'w') delete bvDone[n]; };
    bvW = w; const sr = actx.sampleRate;
    for (const n of Object.keys(BOSS_VOICE)) { bvDone[n] = 'w'; for (const [k] of BV_KINDS) w.postMessage([n, k, sr]); }
  } catch (e) { bvW = false; }
}
function bvPrep(name) {
  if (!actx || !BOSS_VOICE[name] || bvDone[name]) return;
  bvDone[name] = true; const sr = Math.round(actx.sampleRate / 2);
  BV_KINDS.forEach(([k, f], i) => { const go = () => { if (BANK['bv' + k + '_' + name]) return; try { const [l, r] = f(name, sr); bvPut('bv' + k + '_' + name, l, r, sr); } catch (e) {} };
    if (i === 0) go(); else setTimeout(go, 80 * i); });
}
// whose voice: the boss's own, or (for a core or part that takes over) its parent's or the fight's
function bvName(e) { for (const o of [e, e && e.parent, typeof bossRef !== 'undefined' && bossRef]) if (o && BOSS_VOICE[o.type]) return o.type; return null; }
function bossSnd(e, kind, vol) { const n = bvName(e); return !!n && bank('bv' + kind + '_' + n, vol, { pan: panX(e.x) * 0.6, verb: 0.5, vary: 0.02 }); }
// each frame: a boss seen for the first time roars; a boss that moves on to a new stage of its fight winds up
function updateBossVoice() {
  for (const e of enemies) {
    if (!e.boss || e.dead || e.dying || e.type === 'tesseract') continue;
    const st = e.stage || 0;
    if (e.bvSeen === undefined) { e.bvSeen = st; const n = bvName(e); if (n && !bvDone[n]) bvPrep(n); if (!e.part && !e.parent) bossSnd(e, 'Roar', 0.85); }
    else if (st !== e.bvSeen) { e.bvSeen = st; if (gate('bvCue', 1500)) bossSnd(e, 'Cue', 0.8); }
  }
}

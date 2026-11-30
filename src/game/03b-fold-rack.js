// ---------- the focus fold: a heavy gun being racked ----------
// Pat's pick (v35): pressing focus racks a pump ("chick" as the slide goes back, "chack" as it slams home about
// 0.12 s later, right as the armour locks), and letting go works a rifle bolt. Rendered once into the sound bank,
// from the same parts as the preview: short noise clicks, scraping noise through a sweeping bandpass, resonant
// metal rings struck by a tiny burst, and a sine thump for the frame taking the hit.
function rackKit(seed, dur, sr) {
  const rnd = mulberry(seed), n = Math.floor(dur * sr), o = new Float32Array(n);
  const noiseArr = (m) => { const a = new Float32Array(m); for (let i = 0; i < m; i++) a[i] = rnd() * 2 - 1; return a; };
  const add = (t0, s) => { const i0 = Math.floor(t0 * sr); for (let i = 0; i < s.length && i0 + i < n; i++) o[i0 + i] += s[i]; };
  // decay to 1/10000 over the length, with a short attack, like the preview's exponential envelopes
  const envAt = (i, m, att) => { const g = Math.pow(1e-4, i / Math.max(1, m - 1)); const a = att * sr; return a > 0 && i < a ? g * i / a : g; };
  const click = (t0, vol, dec, hp) => { const m = Math.floor(0.03 * sr), s = svf(noiseArr(m), () => hp, 0.7, 2, sr); for (let i = 0; i < m; i++) s[i] *= vol * Math.exp(-i / (dec * sr)); add(t0, s); };
  const metal = (t0, freqs, vol, dec) => {
    const m = Math.floor(dec * 6 * sr), x = new Float32Array(m); for (let i = 0; i < 40; i++) x[i] = rnd() * 2 - 1;
    const s = new Float32Array(m);
    freqs.forEach((f, k) => { const r = svf(x, () => f, 30 + 10 * k, 1, sr); for (let i = 0; i < m; i++) s[i] += r[i] * vol / (1 + 0.5 * k); });
    for (let i = 0; i < m; i++) s[i] *= Math.exp(-i / (dec * sr));
    add(t0, s);
  };
  const nz = (t0, d, vol, mode, f0, f1, q, att, am) => {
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
    click(t, 0.9 * v, 0.003, 2500);
    nz(t, 0.045, 0.30 * v, 1, 4200 * p, 2200 * p, 1.6, 0.001);       // steel scraping back
    metal(t, [2950 * p, 4310 * p, 6120 * p], 0.12 * v, 0.02);
    for (let r = 0; r < rattle; r++) click(t + 0.009 + 0.007 * r, 0.35 * v / (r + 1), 0.002, 3000);
  };
  const chack = (t, p, v, body, ring) => {
    click(t, 1.2 * v, 0.005, 1200);
    nz(t, 0.03, 0.45 * v, 1, 2300 * p, 1200 * p, 1.4, 0.0005);       // the slide slamming forward
    metal(t, [1180 * p, 1870 * p, 2760 * p, 3990 * p], 0.16 * v, ring);
    thump(t, body, 0.09, 0.55 * v, 0.6);                              // the frame taking the hit
    click(t + 0.011, 0.45 * v, 0.003, 1800);                          // parts settling
  };
  // the preview's soft saturation and level, and a short fade so the buffer ends clean
  const finish = () => {
    let pk = 1e-9; for (let i = 0; i < n; i++) { o[i] = Math.tanh(o[i] * 1.6) / Math.tanh(1.6); pk = Math.max(pk, Math.abs(o[i])); }
    const R = new Float32Array(n), fade = Math.floor(0.02 * sr);
    for (let i = 0; i < n; i++) { o[i] *= 0.89 / pk; if (i > n - fade) o[i] *= (n - i) / fade; R[i] = o[i]; }
    return [o, R];
  };
  return { click, metal, nz, thump, chick, chack, finish };
}
function rackRender(kind, seed, sr) {
  const k = rackKit(seed, 0.5, sr);
  if (kind === 'pump') { k.chick(0, 0.9, 1, 2); k.nz(0.03, 0.08, 0.06, 1, 1800, 1300, 2, 0.01); k.chack(0.12, 1, 1, 120, 0.03); }
  else { k.chick(0, 1.15, 0.9, 3); k.chack(0.12, 1.2, 0.9, 150, 0.022); }
  return k.finish();
}
// v35 graft sound KA-CHUNK (Pat's pick, the light one): a "ka" as the latch tip catches, then a "chunk" 22 ms later
// as the plate seats. Short enough for the game's graze trills; the pitch climb comes from playback rate.
function kaChunkRender(seed, sr) {
  const k = rackKit(seed, 0.16, sr), j = 1 + (mulberry(seed + 7)() - 0.5) * 0.04;
  k.click(0, 0.55, 0.0025, 3200); k.metal(0, [3400 * j, 5100 * j], 0.05, 0.01);
  const t2 = 0.022;
  k.click(t2, 0.8, 0.004, 900); k.nz(t2, 0.03, 0.35, 1, 1300 * j, 700 * j, 1.3, 0.0005);
  k.thump(t2, 130 * j, 0.05, 0.5, 0.6); k.metal(t2, [980 * j, 1610 * j, 2470 * j], 0.05, 0.018);
  return k.finish();
}
// a whole ring of plates locking: a heavier racked ka-chunk with a low boom under it
function ringLockRender(sr) {
  const k = rackKit(77, 0.6, sr);
  k.chick(0, 0.95, 0.8, 2); k.chack(0.07, 0.9, 1.15, 95, 0.05);
  k.thump(0.07, 58, 0.28, 0.55 * 1.15, 0.7); k.nz(0.07, 0.14, 0.25 * 0.55 * 1.15, 0, 420, 70, 0.8, 0.002);
  return k.finish();
}

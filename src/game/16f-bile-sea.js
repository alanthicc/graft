// ---------- Stage 4: the bile sea (Dec 2, Pat's idea; Dec 5 rethink: the sea is the stage's first half) ----------
// Dec 5 (Pat: the angled flesh cliffs were "hard to read", strip it to its bones): the land is gone. You come in over
// a sea of glowing bile where wrecks of the swallowed fleet lie half sunk, the divers swim under it and surface to
// fire (11d6). Dec 5 (Pat: "it's kinda boring leading up to the choir"): the sea washes up on a beach of flesh and
// you fly on over the living ground into the Choir; after it the vessel swallows you (16g) and empties you back out over the sea, where the First Graft waits. Everything swells on
// the beat. Map units: m is distance along the flight from the start; the bottom of the screen is at m = S4.d.
const MAP_K = 0.22;            // the sea's share of the scroll; things on the surface ride at scrollV * MAP_K
const S4 = { d: 0, v: 0, k: 1, lastBg: -1, sea: null, flesh: null, shore: null, shore2: null };
const s4On = () => stageN === 4;
function s4Reset() { S4.d = 0; S4.lastBg = 0; S4.k = 1; S4.shore = null; S4.shore2 = null; if (typeof vReset === 'function') vReset(); }
// The sea runs on the stage clock, not the background clock, so the vessel arrives when its waves do. The stage
// clock stops while a guardian holds the screen (the Choir can take a minute), so the sea slows to a crawl then too,
// the way a shmup's scroll eases off for a midboss.
function s4Tick(dt) {
  if (!s4On()) return;
  const play = state === 'play' || state === 'clear' || state === 'gallery';
  S4.k += ((holdTimeline ? 0.18 : 1) - S4.k) * Math.min(1, dt * 0.9);
  // a jump in the stage clock (practice skipping to the guardian) moves the sea with it
  if (Math.abs(stageT - S4.lastBg) > 1 + dt) S4.d = Math.max(S4.d, stageT * 280 * MAP_K);
  else if (play) S4.d += scrollV * MAP_K * S4.k * dt;
  S4.lastBg = stageT; S4.v = play ? scrollV * MAP_K * S4.k : 0;
  if (S4.shore === null && stageT >= SHORE_T) S4.shore = s4M(0) - (stageT - SHORE_T) * 280 * MAP_K;
  vTick(dt);
  // Dec 5 (Pat): the vessel empties back out over the sea, where the First Graft waits; the land ends at its mouth
  if (S4.shore2 === null && VSL.m0 !== null) S4.shore2 = VSL.m1 + 170;
}
const s4Y = (m) => H - (m - S4.d);
const s4M = (y) => S4.d + (H - y);

// ---------- the bile sea: two baked swell tiles slid past each other; thin bright crests where they meet ----------
const SEA_T = 192;
function s4SeaBake() {
  if (S4.sea !== null) return S4.sea;
  S4.sea = false;
  if (!PIX || typeof document === 'undefined') return false;
  try {
    const rnd = mulberry(5150), mk = () => { const c = document.createElement('canvas'); c.width = c.height = SEA_T; return c; };
    const waves = () => Array.from({ length: 7 }, (_, j) => [Math.round((rnd() - 0.5) * 10), (j % 2 ? 1 : -1) * (2 + Math.round(rnd() * 7)), rnd() * TAU, 0.3 + rnd() * 0.6]);
    const field = (wv) => { const f = new Float32Array(SEA_T * SEA_T); for (let y = 0; y < SEA_T; y++) for (let x = 0; x < SEA_T; x++) { let v = 0; for (const [kx, ky, ph, am] of wv) v += Math.sin(TAU * (kx * x + ky * y) / SEA_T + ph) * am; f[y * SEA_T + x] = v; } return f; };
    const A = field(waves()), B = field(waves());
    const SEA = [[16, 22, 11], [24, 31, 14], [34, 40, 16], [46, 50, 18]], CR = [[70, 72, 24], [118, 120, 40], [176, 180, 92]];   // olive bile, yellow glints (the Dec 5 concept)
    const base = mk(), crest = mk(), g1 = base.getContext('2d'), g2 = crest.getContext('2d'), i1 = g1.createImageData(SEA_T, SEA_T), i2 = g2.createImageData(SEA_T, SEA_T);
    for (let y = 0; y < SEA_T; y++) for (let x = 0; x < SEA_T; x++) {
      const i = y * SEA_T + x, o = i * 4, v = A[i], d = BAYER[(y & 1) * 2 + (x & 1)];
      const k = clamp(Math.floor((v + 2.6) / 5.2 * 4 + d - 0.5), 0, 3), c = SEA[k];
      i1.data[o] = c[0]; i1.data[o + 1] = c[1]; i1.data[o + 2] = c[2]; i1.data[o + 3] = 255;
      // crests: thin contour lines of the second swell
      // only on the tops of the second swell, so they break up into glints instead of closed loops
      const w = B[i] * 0.9, f = w - Math.floor(w);
      if (f < 0.07 && B[i] > 0.5 && A[i] > -0.6) { const cc = CR[B[i] > 1.9 ? 2 : B[i] > 1.1 ? 1 : 0]; i2.data[o] = cc[0]; i2.data[o + 1] = cc[1]; i2.data[o + 2] = cc[2]; i2.data[o + 3] = 255; }
    }
    g1.putImageData(i1, 0, 0); g2.putImageData(i2, 0, 0);
    return (S4.sea = { base, crest });
  } catch (e) { return false; }
}
function s4Tile(c, ox, oy) {
  const N = c.width, M = c.height;
  ox = ((ox % N) + N) % N; oy = ((oy % M) + M) % M;
  ox = Math.round(ox * PXS) / PXS; oy = Math.round(oy * PXS) / PXS;
  for (let y = oy - M; y < H; y += M) for (let x = ox - N; x < W; x += N) ctx.drawImage(c, x, y, N, M);
}

// ---------- Dec 5 (Pat: "the water looks too calm"): the sea churns ----------
// Long swells roll down the screen faster than the scroll, glowing patches of bile drift under the surface, foam
// flecks break and fade, and bubbles rise and pop. All of it dim and warm, so the bullets stay the brightest thing.
// It has its own random stream, so drawing never touches the game's.
const S4C = { rnd: mulberry(4104), foam: [], pops: [], lt: -1, live: null };
// the surface itself, worked out live on a coarse grid: a big warped swell that heaves, and fast ridged wave crests
// bent across it that roll toward you. The grid is pinned to the sea (rows shift down as it scrolls) and half its
// rows are worked out each frame, so it costs about as much as a sprite layer; a slow phone gets bigger cells.
const SEA_C = [[14, 20, 9], [22, 29, 12], [32, 38, 15], [44, 48, 17], [60, 64, 20]], SEA_CR = [[184, 182, 122], [150, 150, 80], [96, 98, 34]];
const FS_K = 1 / TAU;
function fsin(x) { x *= FS_K; x -= Math.round(x); x *= TAU; const y = 1.2732395 * x - 0.4052847 * x * Math.abs(x); return 0.225 * (y * Math.abs(y) - y) + y; }   // within 0.002 of Math.sin
const FS_LUTN = 4096, FS_LUT = new Float32Array(FS_LUTN + 1);
for (let i = 0; i <= FS_LUTN; i++) FS_LUT[i] = fsin(i / FS_LUTN * TAU);
function fsinL(x) { let u = x * FS_K; u -= Math.round(u); const idx = (u + 0.5) * FS_LUTN, i = idx | 0, f = idx - i; return FS_LUT[i] * (1 - f) + FS_LUT[Math.min(FS_LUTN, i + 1)] * f; }
function s4LiveRow(L, y, T, cb) {
  const sc = L.sc, LW = L.w, d = L.im.data, su = L.su;
  const v = (H - (y - 1) * sc + L.d0) * 0.016, sv = fsinL(v * 1.1 - T * 0.4), sv2 = v * 0.8 + T * 0.35, by = (y & 1) * 2;
  for (let x = 0; x < LW; x++) {
    const u = x * sc * 0.016, w1 = su[x] + sv;
    const qx = u + 0.9 * fsinL(sv2 + w1), qy = v + 0.9 * fsinL(u * 0.9 - T * 0.3 + 0.5 * w1);
    const f = (fsinL(qx * 2.1 + qy * 1.3 + T * 0.8) + 0.6 * fsinL(qy * 2.4 - qx * 1.7 - T * 0.6)) / 1.6;
    const g = fsinL(qy * 5.2 + qx * 1.1 + fsinL(qx * 2.3 + T * 0.9) * 1.3 - T * 2.2), ridge = 1 - Math.abs(g);
    let c;
    if (ridge > cb && g > 0 && f > -0.1) c = SEA_CR[ridge > 0.96 && f > 0.55 ? 0 : f > 0.45 ? 1 : 2];
    else { const k = Math.floor((f * 0.75 + 0.35 * g + 0.75) * 2.5); c = SEA_C[k < 0 ? 0 : k > 4 ? 4 : k]; }   // Dec 5 Pat ("a little blurry"): flat bands, no dither
    const o = (y * LW + x) << 2; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  }
}
function s4Live(b) {
  if (!PIX || typeof document === 'undefined') return false;
  const sc = PERF.lite ? 4 : 2, LW = Math.ceil(W / sc) + 1, LH = Math.ceil(H / sc) + 2;
  let L = S4C.live;
  if (L === false) return false;
  if (!L || L.sc !== sc) {
    try { const c = document.createElement('canvas'); c.width = LW; c.height = LH; const g = c.getContext('2d'); L = S4C.live = { sc, w: LW, h: LH, c, g, im: g.createImageData(LW, LH), su: new Float32Array(LW), n: 0, d0: null }; }
    catch (e) { return (S4C.live = false); }
  }
  const T = t, cb = 0.89 - 0.04 * b;
  for (let x = 0; x < LW; x++) L.su[x] = fsinL(x * sc * 0.016 * 1.3 + T * 0.5);
  let fresh = 0;   // rows at the top that scrolled in and need working out now
  if (L.d0 === null || S4.d - L.d0 >= LH * sc || S4.d < L.d0) { L.d0 = Math.floor(S4.d / sc) * sc; fresh = LH; }
  else if (S4.d - L.d0 >= sc) { const k = Math.floor((S4.d - L.d0) / sc); L.im.data.copyWithin(k * LW * 4, 0, (LH - k) * LW * 4); L.d0 += k * sc; fresh = k; }
  // Dec 10 frame-rate pass: an eighth of the rows per frame instead of a quarter — the sea moves slowly, so a
  // row refreshing every 8 frames instead of every 4 is invisible, and it roughly halves this function's cost.
  const par = L.n++ & 7;
  for (let y = 0; y < LH; y++) if (y < fresh || (y & 7) === par) s4LiveRow(L, y, T, cb);
  L.g.putImageData(L.im, 0, 0);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(L.c, 0, 0, LW, LH, 0, Math.round(S4.d - L.d0 - sc), LW * sc, LH * sc); ctx.restore();
  return true;
}
function s4Churn(b) {
  const dt = S4C.lt < 0 ? 0 : clamp(t - S4C.lt, 0, 0.1); S4C.lt = t;
  const r = S4C.rnd, v = S4.v;
  // bile lit from below: a few soft patches that wander and swell on the beat
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const px = 180 + 150 * Math.sin(t * 0.13 + i * 2.3) + 40 * Math.sin(t * 0.31 + i), py = ((i * 197 + S4.d * 0.6 + t * 9) % (H + 200)) - 100;
    ctx.globalAlpha = 0.12 + 0.15 * b; glowDot(px, py, 70 + 18 * Math.sin(t * 0.7 + i), 'rgba(90,96,20,0.3)');
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  // foam flecks break and fade, and bubbles rise and pop
  for (let n = dt * (22 + 26 * b); n > 0; n--) { if (n < 1 && r() > n) break; S4C.foam.push({ x: r() * W, y: r() * H, life: 0.6 + r() * 1.1, a: 0, n: 2 + Math.floor(r() * 4), s: r() * 9 }); }
  if (r() < dt * 3) S4C.pops.push({ x: 20 + r() * (W - 40), y: r() * H, a: 0 });
  ctx.fillStyle = '#b8b47a';
  for (const f of S4C.foam) {
    f.a += dt; f.y += (v + 16) * dt; f.x += 4 * dt;
    const k = f.a / f.life; if (k >= 1) continue;
    ctx.globalAlpha = 0.55 * (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8);
    for (let i = 0; i < f.n; i++) pxDisc(f.x + Math.round(Math.sin(f.s + i * 2.1) * 2.5), f.y + Math.round(Math.cos(f.s + i * 1.7) * 1.5), 0.6);
  }
  S4C.foam = S4C.foam.filter(f => f.a < f.life && f.y < H + 10);
  ctx.fillStyle = '#8a8a44';
  for (const p of S4C.pops) {
    p.a += dt; p.y += v * dt; if (p.a > 0.7) continue;
    ctx.globalAlpha = 0.7 * (1 - p.a / 0.7); pxDisc(p.x, p.y, 1 + p.a * 6, 0.6);
  }
  S4C.pops = S4C.pops.filter(p => p.a <= 0.7);
  ctx.globalAlpha = 1;
}

// ---------- the shore and the flesh beyond it (Dec 5, Pat: "a fleshy beach edge and beyond into the choir") ----------
// The shore reaches the top of the screen at SHORE_T on the stage clock (anchored like the vessel, so a held Choir
// doesn't move it). Past it the ground is living tissue: folds, pores and veins that brighten on the beat, kept dark
// so the bullets stay the brightest thing on screen.
const SHORE_T = 33;
const s4ShoreM = (x) => S4.shore + 26 * Math.sin(x / 37 + 1.3) + 14 * Math.sin(x / 13 + 4) + 5 * Math.sin(x / 5.3);
// the far shore, where the land gives way to the sea again past the vessel's mouth (null until the vessel is laid out)
const s4Shore2M = (x) => S4.shore2 + 22 * Math.sin(x / 41 + 0.4) + 12 * Math.sin(x / 11 + 2) + 4 * Math.sin(x / 4.7);
// is the ground at screen row y (across the middle of the screen) flesh rather than sea?
const s4Land = (y, x) => { const m = s4M(y); return S4.shore !== null && m > s4ShoreM(x ?? 180) + 20 && (S4.shore2 === null || m < s4Shore2M(x ?? 180) - 20); };
// the far shore's row on screen at x, or above the screen while there is none
const s4FarY = (x) => S4.shore2 === null ? -20 : Math.max(-20, s4Y(s4Shore2M(x)));
function s4FleshBake() {
  if (S4.flesh !== null) return S4.flesh;
  S4.flesh = false;
  if (!PIX || typeof document === 'undefined') return false;
  // Pat's Gemini flesh floor (Dec 5), cut by tools/art/s4/flesh_cut.py: one screen of tissue, and the light its veins give off
  if (artOk('s4flesh')) {
    try {
      const im = SPR.s4flesh.im, np = Math.max(2, Math.round(im.width / 360)), tw = im.width / np, th = im.height;   // panels: tissue | vein light | wet glints
      const mk = (w) => { const c = document.createElement('canvas'); c.width = w; c.height = th; return c; }, all = mk(im.width), base = mk(tw), vein = mk(tw), spec = np > 2 ? mk(tw) : null;
      const g = all.getContext('2d'); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, im.width, th).data;
      for (const [c, x0] of [[base, 0], [vein, tw], [spec, tw * 2]]) {
        if (!c) continue;
        const cg = c.getContext('2d'), id = cg.createImageData(tw, th);
        for (let y = 0; y < th; y++) id.data.set(d.subarray((y * im.width + x0) * 4, (y * im.width + x0 + tw) * 4), y * tw * 4);
        cg.putImageData(id, 0, 0);
      }
      return (S4.flesh = { base, vein, spec, art: true });
    } catch (e) { /* fall through to the drawn flesh */ }
  }
  try {
    const rnd = mulberry(4412), mk = () => { const c = document.createElement('canvas'); c.width = c.height = SEA_T; return c; };
    const waves = (n, lo, hi) => Array.from({ length: n }, () => [Math.round((rnd() - 0.5) * 2 * lo), Math.round((rnd() - 0.5) * 2 * hi) || 1, rnd() * TAU, 0.4 + rnd() * 0.6]);
    const field = (wv) => { const f = new Float32Array(SEA_T * SEA_T); for (let y = 0; y < SEA_T; y++) for (let x = 0; x < SEA_T; x++) { let v = 0; for (const [kx, ky, ph, am] of wv) v += Math.sin(TAU * (kx * x + ky * y) / SEA_T + ph) * am; f[y * SEA_T + x] = v; } return f; };
    const A = field(waves(7, 6, 6)), B = field(waves(6, 3, 4)), C = field(waves(5, 9, 9));
    const FL = [[30, 7, 12], [42, 11, 18], [56, 15, 24], [70, 21, 30]], VEIN = [[96, 26, 40], [128, 38, 54]];
    const base = mk(), vein = mk(), g1 = base.getContext('2d'), g2 = vein.getContext('2d'), i1 = g1.createImageData(SEA_T, SEA_T), i2 = g2.createImageData(SEA_T, SEA_T);
    for (let y = 0; y < SEA_T; y++) for (let x = 0; x < SEA_T; x++) {
      const i = y * SEA_T + x, o = i * 4, v = A[i] + 0.35 * C[i], d = BAYER[(y & 1) * 2 + (x & 1)];
      let k = clamp(Math.floor((v + 2.4) / 4.8 * 4 + d - 0.5), 0, 3);
      if (Math.abs(A[i]) < 0.12) k = 0;                       // the creases between folds
      const c = FL[k]; i1.data[o] = c[0]; i1.data[o + 1] = c[1]; i1.data[o + 2] = c[2]; i1.data[o + 3] = 255;
      // veins: thin contours of a broad second field, only where the tissue is raised
      const w = B[i] * 1.1, f = w - Math.floor(w);
      if (f < 0.06 && v > -0.4) { const cc = VEIN[B[i] > 1.2 ? 1 : 0]; i2.data[o] = cc[0]; i2.data[o + 1] = cc[1]; i2.data[o + 2] = cc[2]; i2.data[o + 3] = 255; }
    }
    // pores: little dark pits with a lit lower lip
    for (let n = 0; n < 70; n++) {
      const px = (rnd() * SEA_T) | 0, py = (rnd() * SEA_T) | 0;
      for (const [dx, dy, c] of [[0, 0, [14, 3, 6]], [1, 0, [14, 3, 6]], [0, 1, [86, 28, 36]], [1, 1, [86, 28, 36]]]) {
        const o = (((py + dy) % SEA_T) * SEA_T + (px + dx) % SEA_T) * 4; i1.data[o] = c[0]; i1.data[o + 1] = c[1]; i1.data[o + 2] = c[2];
      }
    }
    g1.putImageData(i1, 0, 0); g2.putImageData(i2, 0, 0);
    return (S4.flesh = { base, vein });
  } catch (e) { return false; }
}
function s4ShorePath(dy) {   // the land between the near shore and the far one, grown by dy on both edges
  ctx.beginPath();
  for (let x = -20; x <= W + 20; x += 2) { const y = S4.shore2 === null ? -20 : s4FarY(x) - dy; x === -20 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  for (let x = W + 20; x >= -20; x -= 2) ctx.lineTo(x, s4Y(s4ShoreM(x)) + dy);
  ctx.closePath();
}
// Dec 5 Pat: "is it possible to give the flesh a glossy or wet look": the wet glints on the lumps always catch a little
// light, and broad bands of sheen slide across them as you fly, as if a light were passing over wet tissue.
function s4Sheen(spec) {
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.22; s4Tile(spec, 0, S4.d);
  const span = W + H * 0.6 + 260;
  for (let k = 0; k < 2; k++) {
    const c = ((t * 46 + k * span / 2 + S4.d * 0.25) % span) - 130;   // the band's place along x + 0.6y
    for (const [w, a] of [[110, 0.16], [64, 0.2], [26, 0.26]]) {
      ctx.save(); ctx.beginPath();
      ctx.moveTo(c - w / 2 + 12, -20); ctx.lineTo(c + w / 2 + 12, -20); ctx.lineTo(c + w / 2 - 0.6 * (H + 20), H + 20); ctx.lineTo(c - w / 2 - 0.6 * (H + 20), H + 20);
      ctx.closePath(); ctx.clip();
      ctx.globalAlpha = a; s4Tile(spec, 0, S4.d);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// Dec 5 Pat: "thick sea foam on the coast where the water touches the shore". A dense bank of foam hugs the edge and
// surges with the swell, thinning into lace further out; it churns slowly so it never looks pasted on.
const FOAM_C = ['#e2dfb0', '#c9c690', '#a9a76a', '#8a8a4c'];
function s4CoastFoam(edgeY, dir, lap, b, seed) {
  const step = PERF.lite ? 3 : 2, tq = Math.floor(t * 3);
  for (let x = -4; x < W + 4; x += step) {
    const y0 = edgeY(x) + dir * (lap - 2), ux = Math.floor(x / step);
    if (y0 < -20 || y0 > H + 20) continue;
    const th = 11 + 9 * hash(ux * 7 + seed * 131) + 5 * Math.sin(x / 23 + t * 0.9 + seed) + 3 * Math.sin(x / 7.3 - t * 1.7) + 4 * b;
    ctx.globalAlpha = 0.85; ctx.fillStyle = FOAM_C[0]; ctx.fillRect(x, Math.min(y0, y0 + dir * 4), step, 4);   // the bright lip right on the edge
    for (let k = 0; k < 7; k++) {
      const h = hash(ux * 31 + k * 17 + seed * 977 + (k > 3 ? tq * 3 : 0)), dd = (k / 7 + 0.15 * h) * th;
      const f = dd / th, r = (1 - f) * 3.2 + 0.8 * h + 0.6;
      ctx.globalAlpha = (0.85 - 0.6 * f) * (0.6 + 0.4 * hash(ux + k * 5 + seed));
      ctx.fillStyle = FOAM_C[Math.min(3, Math.floor(f * 3.2 + (h > 0.7 ? 1 : 0)))];
      pxDisc(x + step / 2 + Math.sin(t * 1.3 + h * 6) * 0.8, y0 + dir * dd, r);
    }
    if (hash(ux * 3 + seed * 41) > 0.8) {   // lace: loose clumps drifting out past the bank
      const h = hash(ux * 5 + tq + seed), dd = th * (1.1 + 0.7 * h);
      ctx.globalAlpha = 0.35 * (1 - h); ctx.fillStyle = FOAM_C[2]; pxDisc(x + step / 2, y0 + dir * dd, 1 + h);
    }
  }
  ctx.globalAlpha = 1;
}
function s4DrawLand(b) {
  if (S4.shore === null || s4Y(S4.shore - 50) < -20) return;   // the land is still above the screen (Dec 5 fix: this was upside down, so the land vanished once the shore passed below)
  if (S4.shore2 !== null && s4Y(S4.shore2 + 50) > H + 20) return;   // the land has passed below the screen
  const fl = s4FleshBake(); if (!fl) return;
  const lap = 3 + 2.5 * Math.sin(t * 1.4);
  // the wet sand line: dark bile soaked into the edge, then the foam where the swell runs up and drains back
  ctx.save(); s4ShorePath(lap + 5); ctx.clip();
  ctx.fillStyle = '#0c1a0e'; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.restore();
  ctx.save(); s4ShorePath(0); ctx.clip();
  s4Tile(fl.base, 0, S4.d);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fl.art ? 0.6 * b : 0.3 + 0.5 * b;   // the veins glow faintly in the tissue and flare on the beat
  s4Tile(fl.vein, 0, S4.d);
  if (fl.spec) s4Sheen(fl.spec);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  // the tide line: tissue darkened and glossy where the bile reaches
  for (let k = 0; k < 4; k++) {
    ctx.globalAlpha = 0.5 - k * 0.11; ctx.fillStyle = '#10180e';
    for (let x = -20; x < W + 20; x += 2) { const y = s4Y(s4ShoreM(x)) - 2 - k * 3; ctx.fillRect(x, y - 3, 2, 3); }
    if (S4.shore2 !== null) for (let x = -20; x < W + 20; x += 2) { const y = s4Y(s4Shore2M(x)) + 2 + k * 3; ctx.fillRect(x, y, 2, 3); }
  }
  ctx.globalAlpha = 1; ctx.restore();
  // thick foam where the swell breaks on the flesh, drawn on the sea side of each shore
  s4CoastFoam((x) => s4Y(s4ShoreM(x)), 1, lap, b, 0);
  if (S4.shore2 !== null) s4CoastFoam((x) => s4Y(s4Shore2M(x)), -1, lap, b, 1);
  ctx.globalAlpha = 1;
}

// Dec 5 Pat: "the wreckage in the ocean looks funny, like its floating on top, there is no effect where the wreckage
// breaks through the ocean surface". Each hull now sits in the water: its deep end sinks under a murky green film
// below a rolling waterline, a dark wet band rings it, foam piles up where the swell hits it and along the waterline,
// and streaks of foam trail away behind it with the current.
const S4WB = {};
function s4WreckBake(k) {
  if (S4WB[k] !== undefined) return S4WB[k];
  try {
    const s = SPR[k], im = s.im, IW = im.width, IH = im.height, sx = IW / s.w;
    const c = document.createElement('canvas'); c.width = IW; c.height = IH;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const id = g.getImageData(0, 0, IW, IH), d = id.data;
    const A = (x, y) => (x < 0 || y < 0 || x >= IW || y >= IH) ? 0 : d[(y * IW + x) * 4 + 3];
    const mw = Math.ceil(s.w), mh = Math.ceil(s.h), mask = new Uint8Array(mw * mh), edge = [];
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) mask[y * mw + x] = A(Math.floor((x + 0.5) * sx), Math.floor((y + 0.5) * sx)) > 110 ? 1 : 0;
    const M = (x, y) => (x < 0 || y < 0 || x >= mw || y >= mh) ? 0 : mask[y * mw + x];
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
      if (!M(x, y)) continue;
      let nx = 0, ny = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (!M(x + dx, y + dy)) { nx += dx; ny += dy; }
      if (nx || ny) { const l = Math.hypot(nx, ny) || 1; edge.push({ x: x + 0.5 - s.w / 2, y: y + 0.5 - s.h / 2, nx: nx / l, ny: ny / l, h: hash(x * 31 + y * 7) }); }
    }
    // the sunk copy: the hull seen through a film of bile
    for (let o = 0; o < d.length; o += 4) if (d[o + 3]) { d[o] = d[o] * 0.3 + 20; d[o + 1] = d[o + 1] * 0.3 + 30; d[o + 2] = d[o + 2] * 0.25 + 10; }
    const sunk = document.createElement('canvas'); sunk.width = IW; sunk.height = IH; sunk.getContext('2d').putImageData(id, 0, 0);
    return (S4WB[k] = { mask, mw, mh, edge, sunk });
  } catch (e) { return (S4WB[k] = null); }
}
function s4WreckInWater(wb, s, x, y, slot) {
  const x0 = Math.round((x - s.w / 2) * PXS) / PXS, y0 = Math.round((y - s.h / 2) * PXS) / PXS, ph = hash(slot * 3 + 9) * TAU;
  const wl = (u) => s.h * 0.12 + 3 * Math.sin(u * 0.13 + t * 1.5 + ph) + 1.5 * Math.sin(u * 0.31 - t * 2.3);   // the waterline, from the hull's top
  const lite = PERF.lite, ed = wb.edge;
  // the dark wet band where the hull meets the water
  ctx.fillStyle = '#0b1208';
  for (let i = 0; i < ed.length; i += lite ? 3 : 2) { const e = ed[i]; ctx.globalAlpha = 0.45; pxDisc(x + e.x + e.nx * 2, y + e.y + e.ny * 2, 2); }
  // foam trailing away with the current from the sides of the hull above the water
  ctx.fillStyle = '#b8b47a';
  for (let i = 0; i < ed.length; i += lite ? 6 : 3) {
    const e = ed[i], wy = y0 - y + wl(e.x + s.w / 2); if (e.y > wy + s.h * 0.35 || Math.abs(e.nx) < 0.5 || e.h < 0.4) continue;
    for (let j = 1; j < 7; j++) {
      const a = ((t * 0.8 + e.h * 3 + j / 7) % 1), dd = a * 34;
      ctx.globalAlpha = 0.4 * (1 - a) * (0.6 + 0.4 * e.h);
      pxDisc(x + e.x + e.nx * (2 + dd * 0.15) + Math.sin(dd * 0.3 + e.h * 9) * 1.2, y + e.y + dd, 0.9 - 0.4 * a);
    }
  }
  // the hull, then its deep end sunk under the film below the waterline
  ctx.globalAlpha = 1; ctx.drawImage(s.im, x0, y0, s.w, s.h);
  ctx.save(); ctx.beginPath(); ctx.moveTo(x0 - 4, y0 + s.h + 4);
  for (let u = -4; u <= s.w + 4; u += 2) ctx.lineTo(x0 + u, y0 + wl(u) + s.h * 0.45 * (u / s.w));
  ctx.lineTo(x0 + s.w + 4, y0 + s.h + 4); ctx.closePath(); ctx.clip();
  ctx.globalAlpha = 0.75; ctx.drawImage(wb.sunk, x0, y0, s.w, s.h);
  ctx.restore();
  // foam: a collar round the hull where it stands out of the water, heaped up on the side the swell comes from,
  // and a bright seam along the waterline across the hull
  ctx.fillStyle = FOAM_C[0];
  for (let i = 0; i < ed.length; i += lite ? 2 : 1) {
    const e = ed[i], u = e.x + s.w / 2, wy = y0 - y + wl(u) + s.h * 0.45 * (u / s.w); if (e.y > wy + 3) continue;
    const up = Math.max(0, -e.ny), fl = 0.5 + 0.5 * Math.sin(t * 5 + e.h * 20);
    ctx.globalAlpha = (0.35 + 0.35 * up) * (0.5 + 0.5 * fl);
    pxDisc(x + e.x + e.nx * (1.5 + up * 2 * fl), y + e.y + e.ny * (1.5 + up * 2 * fl), 0.8 + up * 1.2 * e.h);
  }
  for (let u = 0; u < wb.mw; u += lite ? 2 : 1) {
    const v = Math.round(wl(u) + s.h * 0.45 * (u / s.w)); if (v < 0 || v >= wb.mh || !wb.mask[v * wb.mw + u]) continue;
    const h = hash(u * 13 + slot); ctx.globalAlpha = 0.45 + 0.3 * Math.sin(t * 4 + h * 9);
    ctx.fillStyle = FOAM_C[h < 0.6 ? 0 : 1]; pxDisc(x0 + u + 0.5, y0 + v, 0.8 + h * 0.8);
  }
  ctx.globalAlpha = 1;
}

// wrecks half sunk in the sea, now and then, bobbing in the swell (Pat: the wreckage is just dressing)
const S4_SEAW_STEP = 300, S4_WRECKS = [{ k: 's4_wreck0' }, { k: 's4_wreck1', lamps: [[-15.5, -74]] }, { k: 's4_wreck2' }, { k: 's4_wreck3' }];
function s4SeaWrecks(b) {
  const list = S4_WRECKS.filter(w => artOk(w.k)); if (!list.length) return;
  const m0 = s4M(H + 90), m1 = s4M(-90);
  for (let slot = Math.floor(m0 / S4_SEAW_STEP); slot <= Math.floor(m1 / S4_SEAW_STEP); slot++) {
    const hs = hash(slot * 7 + 3); if (hs < 0.55) continue;
    const m = slot * S4_SEAW_STEP + hash(slot * 5 + 1) * S4_SEAW_STEP * 0.6, x = 40 + hash(slot * 11 + 2) * (W - 80);
    const wk = list[Math.abs(slot) % list.length], land = S4.shore !== null && m > s4ShoreM(x) - 10 && (S4.shore2 === null || m < s4Shore2M(x) + 10);
    const y = s4Y(m) + (land ? 0 : Math.sin(t * 0.9 + slot) * 1.2), s = SPR[wk.k];
    if (land) continue;   // the flesh has its own wreckage (s4FleshBits)
    // rings spreading from the hull, then the hull breaking the surface, then its last lamp
    ctx.strokeStyle = 'rgba(200,200,120,1)'; ctx.fillStyle = 'rgba(200,200,120,1)';
    for (let q = 0; q < 2; q++) { const a = ((t * 0.35 + q / 2 + hs) % 1); ctx.globalAlpha = 0.25 * (1 - a); if (PIX) pxRing(x, y + 4, 16 + a * 22, 1); }
    ctx.globalAlpha = 1;
    const wb = PIX ? s4WreckBake(wk.k) : null;
    if (wb) s4WreckInWater(wb, s, x, y, slot);
    else ctx.drawImage(s.im, Math.round((x - s.w / 2) * PXS) / PXS, Math.round((y - s.h / 2) * PXS) / PXS, s.w, s.h);
    for (const [lx, ly] of wk.lamps || []) { ctx.globalAlpha = 0.25 + 0.6 * b; glowDot(x + lx, y + ly, 3, 'rgba(255,170,80,0.8)'); }
    ctx.globalAlpha = 1;
  }
}

// wreckage the flesh has grown over: ribs, a plate, cables, a hatch, a girder, a pile of shrapnel (Pat's Gemini
// sheet, cut by tools/art/s4/bits_cut.py). Dec 5 Pat: "remove that random wreckage in the flesh and use these assets".
// Dec 5 Pat (4:48 PM): the spikes come up more often and the steel girder is gone ("id remove the steel beams and use those instead")
const S4_BIT_STEP = 170, S4_BITS = ['s4_bit0', 's4_bit1', 's4_bit2', 's4_bit0', 's4_bit1', 's4_bit2', 's4_bit3', 's4_bit4', 's4_bit5', 's4_bit7'];
function s4FleshBits() {
  if (S4.shore === null) return;
  const list = S4_BITS.filter(k => artOk(k)); if (!list.length) return;
  const m0 = s4M(H + 60), m1 = s4M(-60);
  for (let slot = Math.floor(m0 / S4_BIT_STEP); slot <= Math.floor(m1 / S4_BIT_STEP); slot++) {
    if (hash(slot * 13 + 5) < 0.4) continue;
    const m = slot * S4_BIT_STEP + hash(slot * 3 + 7) * S4_BIT_STEP * 0.7, x = 30 + hash(slot * 17 + 1) * (W - 60);
    if (!(m > s4ShoreM(x) + 45 && (S4.shore2 === null || m < s4Shore2M(x) - 45))) continue;
    const s = SPR[list[Math.floor(hash(slot * 29 + 11) * list.length) % list.length]], y = s4Y(m);
    ctx.fillStyle = '#12030a'; ctx.globalAlpha = 0.2; pxDisc(x + 2, y + 3, Math.min(s.w, s.h) * 0.44); ctx.globalAlpha = 0.25; pxDisc(x + 2, y + 3, Math.min(s.w, s.h) * 0.32); ctx.globalAlpha = 1;   // sunk into a dark hollow
    ctx.drawImage(s.im, Math.round(x - s.w / 2), Math.round(y - s.h / 2), s.w, s.h);   // whole art pixels (rule 1)
  }
}

function drawBileSea() {
  beatPulse = heartBeat();
  const b = beatPulse, sea = s4SeaBake();
  ctx.fillStyle = '#18200e'; ctx.fillRect(-20, -20, W + 40, H + 40);
  // the sea scrolls and drifts on a slow current of its own; the crests slide the other way
  if (sea) {
    if (!s4Live(b)) {
      s4Tile(sea.base, t * 3, S4.d + t * 2);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 + 0.3 * b;
      s4Tile(sea.crest, -t * 5, S4.d - t * 3);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    s4Churn(b);
  }
  // the shallows: the bile lit from below as it nears the shore, fading out to sea
  if (S4.shore !== null) {
    const ys = s4Y(S4.shore);
    if (ys > -20 && ys - 200 < H) {
      const g = ctx.createLinearGradient(0, ys, 0, ys + 200); g.addColorStop(0, 'rgba(70,66,16,0.5)'); g.addColorStop(1, 'rgba(70,66,16,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(-20, ys - 40, W + 40, 240); ctx.globalCompositeOperation = 'source-over';
    }
  }
  if (S4.shore2 !== null) {   // and off the far shore, out toward the First Graft
    const ys = s4Y(S4.shore2);
    if (ys < H + 20 && ys + 200 > 0) {
      const g = ctx.createLinearGradient(0, ys, 0, ys - 200); g.addColorStop(0, 'rgba(70,66,16,0.5)'); g.addColorStop(1, 'rgba(70,66,16,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(-20, ys - 200, W + 40, 240); ctx.globalCompositeOperation = 'source-over';
    }
  }
  if (PIX) { s4DrawLand(b); s4FleshBits(); s4SeaWrecks(b); }
  drawVessel(b);   // the vessel (16g), when you're in it
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.05 * b; ctx.fillStyle = '#ff2040'; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  speedLines(a => 'rgba(255,190,190,' + a.toFixed(3) + ')');
}

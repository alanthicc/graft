// ---------- Stage 4: the flesh cliffs and the bile sea (Dec 2, Pat's idea) ----------
// One long hand-laid map seen from above (S4MAP and the s4m_ tiles, from tools/art/steel/flesh_cliffs.py). You come in
// over a sea of glowing bile where wrecks of the swallowed fleet lie half sunk, flesh cliffs rise, and you cross mesas
// of meat split by canyons. Rivers of blood rush along the canyon floors (Pat liked the artery current too) and pour
// off the cliffs into the sea in red plumes. Then you drop back out over the sea for the boss. Everything swells on
// the beat. The land is baked; the sea, the rivers, the falls, the sea wrecks and the beat are drawn live.
// Map units: m is distance along the flight from the start of the map; the bottom of the screen is at m = S4.d.
const MAP_K = 0.22;            // the ground's share of the scroll; ground enemies ride at scrollV * MAP_K
const S4_LEAD = 13;            // seconds over the open sea before the first cliffs reach the top of the screen
const S4 = { d: 0, v: 0, k: 1, lastBg: -1, grid: null, rivers: null, sea: null, crest: null };
const s4On = () => stageN === 4 && typeof S4MAP !== 'undefined';
function s4Reset() { S4.d = S4_D0(); S4.lastBg = 0; S4.k = 1; if (typeof S4_USED !== 'undefined') S4_USED.clear(); if (typeof vReset === 'function') vReset(); }
const S4_D0 = () => (typeof S4MAP === 'undefined' ? 0 : S4MAP.coastIn - H - S4_LEAD * 280 * MAP_K);
// The map runs on the stage clock, not the background clock, so the land under a wave is the land it was laid out
// for. The stage clock stops while a guardian holds the screen (the Choir can take a minute), so the ground slows
// to a crawl then too, the way a shmup's scroll eases off for a midboss, and the river cells and the sea keep moving.
function s4Tick(dt) {
  if (!s4On()) return;
  const play = state === 'play' || state === 'clear' || state === 'gallery';
  S4.k += ((holdTimeline ? 0.18 : 1) - S4.k) * Math.min(1, dt * 0.9);
  // a jump in the stage clock (practice skipping to the guardian) moves the map with it
  if (Math.abs(stageT - S4.lastBg) > 1 + dt) S4.d = Math.max(S4.d, S4_D0() + stageT * 280 * MAP_K);
  else if (play) S4.d += scrollV * MAP_K * S4.k * dt;
  S4.lastBg = stageT; S4.v = play ? scrollV * MAP_K * S4.k : 0;
  vTick(dt);
  angTick();
}
const s4Y = (m) => H - (m - S4.d);
const s4M = (y) => S4.d + (H - y);
// the height code under a point: 0 sea, 1 river, 2 canyon floor, 3 low mesa, 4 high mesa (off the map: sea)
function s4Grid() {
  if (S4.grid || typeof S4MAP === 'undefined') return S4.grid;
  const G = S4MAP.G, rows = S4MAP.grid.map(r => { const a = new Int8Array(W / G); let i = 0; for (let k = 0; k < r.length; k += 2) { const v = +r[k], n = r.charCodeAt(k + 1) - 96; a.fill(v, i, i + n); i += n; } return a; });
  return (S4.grid = rows);
}
function s4At(x, m) {
  const g = s4Grid(); if (!g) return 0;
  const r = g[Math.floor(m / S4MAP.G)]; if (!r || x < 0 || x >= W) return 0;
  return r[Math.floor(x / S4MAP.G)];
}
// the rivers, with the length along each so the current can run down them
function s4Rivers() {
  if (S4.rivers || typeof S4MAP === 'undefined') return S4.rivers;
  return (S4.rivers = S4MAP.rivers.map(r => {
    const p = r.p, s = [0]; let lo = 1e9, hi = -1e9;
    for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    for (const q of p) { lo = Math.min(lo, q[1] - 60); hi = Math.max(hi, q[1] + 60); }
    const end = r.mouth == null ? p.length - 1 : r.mouth;
    const hw = p.reduce((a, q) => a + q[2], 0) / p.length;
    // where the river leaves the land: step along its last stretch until the ground under it is sea
    let mb = null, fx = 0, dir = 0;
    if (r.mouth != null && end > 0) {
      const a = p[end - 1], b = p[end], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
      for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, m = a[1] + (b[1] - a[1]) * k / n; if (s4At(x, m) === 0) { mb = m; fx = x; break; } }
      if (mb === null) { mb = b[1]; fx = b[0]; }
      dir = Math.sign(b[1] - a[1]);
    }
    return { p, s, len: s[end], end, lo, hi, hw, fall: r.fall || 0, n: r.n, mb, fx, dir, mhw: p[end][2] };
  }));
}
// a point a distance u along a river, and the way it runs there
function s4Along(R, u) {
  let i = 1; while (i < R.end && R.s[i] < u) i++;
  const a = R.p[i - 1], b = R.p[i], f = clamp((u - R.s[i - 1]) / Math.max(1e-3, R.s[i] - R.s[i - 1]), 0, 1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])];
}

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
    const SEA = [[14, 26, 16], [20, 36, 20], [28, 48, 24], [36, 60, 28]], CR = [[60, 96, 38], [120, 160, 70], [190, 220, 130]];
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
  ox = ((ox % SEA_T) + SEA_T) % SEA_T; oy = ((oy % SEA_T) + SEA_T) % SEA_T;
  ox = Math.round(ox * PXS) / PXS; oy = Math.round(oy * PXS) / PXS;
  for (let y = oy - SEA_T; y < H; y += SEA_T) for (let x = ox - SEA_T; x < W; x += SEA_T) ctx.drawImage(c, x, y, SEA_T, SEA_T);
}

// wrecks half sunk in the sea: one every so often wherever the map has open sea, bobbing in the swell
const S4_SEAW_STEP = 300;
function s4SeaWrecks(b) {
  const list = (S4MAP.seaWrecks || []).filter(w => artOk(w.k)); if (!list.length) return;
  const m0 = s4M(H + 60), m1 = s4M(-60);
  for (let slot = Math.floor(m0 / S4_SEAW_STEP); slot <= Math.floor(m1 / S4_SEAW_STEP); slot++) {
    const hs = hash(slot * 7 + 3); if (hs < 0.35) continue;
    const m = slot * S4_SEAW_STEP + hash(slot * 5 + 1) * S4_SEAW_STEP * 0.6, x = 40 + hash(slot * 11 + 2) * (W - 80);
    if (s4At(x, m) !== 0 || s4At(x, m + 30) !== 0 || s4At(x, m - 30) !== 0) continue;
    const wk = list[Math.abs(slot) % list.length], y = s4Y(m) + Math.sin(t * 0.9 + slot) * 1.2;
    // rings spreading from the hull, then the hull, then its last lamp
    ctx.strokeStyle = 'rgba(190,220,130,1)'; ctx.fillStyle = 'rgba(190,220,130,1)';
    for (let q = 0; q < 2; q++) { const a = ((t * 0.35 + q / 2 + hs) % 1); ctx.globalAlpha = 0.35 * (1 - a); if (PIX) pxRing(x, y + 4, 16 + a * 22, 1); }
    ctx.globalAlpha = 1;
    const s = SPR[wk.k]; ctx.drawImage(s.im, Math.round((x - s.w / 2) * PXS) / PXS, Math.round((y - s.h / 2) * PXS) / PXS, s.w, s.h);
    for (const [lx, ly] of wk.lamps || []) { ctx.globalAlpha = 0.25 + 0.6 * b; glowDot(x + lx, y + ly, 3, 'rgba(255,170,80,0.8)'); }
    ctx.globalAlpha = 1;
  }
}

// ---------- the artery current: blood running down the canyon floors, cells and spores carried in it ----------
const RIV_BED = '#4a0a14', RIV_MID = '#7a1422', RIV_CELL = ['#b8202e', '#d83a44', '#ff6a6a'], RIV_SPORE = '#ffd06a';
const RIV_SPEED = 46;
function s4Current(b) {
  const R = s4Rivers(); if (!R) return;
  // seen at an angle the low ground sinks in toward the ship, so more of the map ahead shows at the top
  const mT = s4M(angOn() ? -220 : -40), mB = s4M(H + 40);
  for (const r of R) {
    if (r.hi < mB || r.lo > mT) continue;
    // the bed: a thick dark stroke along the river, wide enough to fill the channel under the land's edges
    // (the angled view draws the river itself, so it only adds the cells, the spores and the falls)
    const ang = angOn();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (!ang) for (const [col, k] of [[RIV_BED, 2.4], [RIV_MID, 1.4]]) {
      ctx.strokeStyle = col; ctx.beginPath();
      let started = false;
      for (let i = 0; i <= r.end; i++) { const q = r.p[i], y = s4Y(q[1]); if (!started) { ctx.moveTo(q[0], y); started = true; } else ctx.lineTo(q[0], y); }
      ctx.lineWidth = Math.max(4, r.hw * k); ctx.stroke();
    }
    // the cells: each has its own lane across the river and its own speed; they swell a little on the beat
    const n = Math.floor(r.len / 7);
    for (let i = 0; i < n; i++) {
      const sp = RIV_SPEED * (0.75 + 0.5 * hash(i * 13 + 1)) * (1 + 0.35 * b), u = (hash(i * 7 + 5) * r.len + t * sp) % r.len;
      const [x, m, hw, a] = s4Along(r, u); const y = s4Y(m); if (y < (ang ? -200 : -6) || y > H + 6) continue;
      const lane = (hash(i * 3 + 9) - 0.5) * 1.6 * hw;
      let px = x + Math.cos(a + Math.PI / 2) * lane, py = s4Y(m + Math.sin(a + Math.PI / 2) * lane);
      if (ang) { const q = s4Pt(px, py, 40); if (!q || q[1] < -6) continue; px = q[0]; py = q[1]; }
      ctx.fillStyle = RIV_CELL[i % 3]; ctx.globalAlpha = i % 3 === 2 ? 0.8 : 1;
      if (PIX) pxDisc(px, py, i % 5 === 0 ? 1.6 + 0.5 * b : 1); else ctx.fillRect(px - 1, py - 1, 2, 2);
    }
    // now and then a glowing spore with a tail, faster than the cells
    const ns = Math.max(1, Math.floor(r.len / 90));
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < ns; i++) {
      const u = (hash(i * 31 + 7) * r.len + t * RIV_SPEED * 1.6) % r.len, [x, m, hw, a] = s4Along(r, u), lane = (hash(i * 17) - 0.5) * hw;
      let px = x + Math.cos(a + Math.PI / 2) * lane, py = s4Y(m + Math.sin(a + Math.PI / 2) * lane); if (py < (ang ? -200 : -10) || py > H + 10) continue;
      if (ang) { const q = s4Pt(px, py, 40); if (!q || q[1] < -10) continue; px = q[0]; py = q[1]; }
      ctx.globalAlpha = 0.85; ctx.fillStyle = RIV_SPORE; if (PIX) { pxDisc(px, py, 1.2); ctx.globalAlpha = 0.35; pxLine(px, py, px - Math.cos(a) * 7, py + Math.sin(a) * 7, 0.6); }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (r.mb !== null) s4Falls(r, b);
  }
}
// where a river meets the sea it pours over the cliff: the fall streaks down the face, foams at the foot, and spreads
// a red plume out into the bile
// (a river that runs off the far coast, away from you, just spills its plume out past the edge)
function s4Falls(r, b) {
  if (angOn()) return angFalls(r, b);
  const x = r.fx, hw = r.mhw, y0 = s4Y(r.mb); if (y0 < -120 || y0 > H + 120) return;
  const fh = r.dir < 0 ? r.fall : 0, y1 = y0 + fh, up = r.dir > 0 ? -1 : 1;
  if (fh) { ctx.fillStyle = RIV_MID; ctx.fillRect(x - hw, y0, hw * 2, fh); }
  for (let i = 0; i < (fh ? 14 : 0); i++) {
    const lx = x + (hash(i * 5 + 1) - 0.5) * hw * 2.1, sp = 70 + 50 * hash(i * 3), u = ((t * sp + hash(i) * fh) % fh);
    ctx.fillStyle = i % 3 ? RIV_CELL[1] : '#ffb0a0'; ctx.globalAlpha = 0.8;
    if (PIX) pxLine(lx, y0 + u, lx, Math.min(y1, y0 + u + 6), 0.7);
  }
  // the plume: rings of red thinning out over the sea below the fall
  for (let k = 0; k < 4; k++) {
    const a = ((t * 0.25 + k / 4) % 1), rr = hw * (1.2 + a * 3.2);
    ctx.globalAlpha = 0.45 * (1 - a); ctx.fillStyle = '#6a1018';
    if (PIX) pxDisc(x + Math.sin(k * 1.7) * 4 * a, y1 + up * (rr * 0.6 + a * 26), rr);
  }
  ctx.globalAlpha = 0.7; ctx.fillStyle = '#d8e8a0';
  for (let i = 0; i < 8; i++) { const fx = x + (hash(i * 9) - 0.5) * hw * 2.6, fy = y1 + up * (1 + Math.abs(Math.sin(t * 6 + i)) * 2); if (PIX) pxDisc(fx, fy, 0.8); }
  ctx.globalAlpha = 1;
}

function drawFleshCliffs() {
  beatPulse = heartBeat();
  const b = beatPulse;
  if (angOn()) {
    // Strong angle: the shader draws the land, the faces, the sea and the rivers; the live bits ride on top
    angDraw(b);
    if (PIX) angSeaWrecks(b);
    s4Current(b);
  } else s4FlatLand(b);
  drawVessel(b);   // the vessel (16g), when you're in it
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.05 * b; ctx.fillStyle = '#ff2040'; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  speedLines(a => 'rgba(255,190,190,' + a.toFixed(3) + ')');
}
function s4FlatLand(b) {
  const sea = s4SeaBake();
  ctx.fillStyle = '#16281a'; ctx.fillRect(-20, -20, W + 40, H + 40);
  // the sea scrolls with the land and drifts on a slow current of its own; the crests slide the other way
  if (sea) {
    s4Tile(sea.base, t * 3, S4.d + t * 2);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 + 0.3 * b;
    s4Tile(sea.crest, -t * 5, S4.d - t * 3);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  if (PIX) s4SeaWrecks(b);
  s4Current(b);
  // the land, a few tiles at a time
  const N = S4MAP.N, CHH = S4MAP.CH;
  const k0 = Math.max(0, Math.floor(s4M(H) / CHH)), k1 = Math.min(N - 1, Math.floor(s4M(0) / CHH));
  for (let k = k0; k <= k1; k++) {
    const key = 's4m_' + k; if (!artOk(key)) continue;
    const y = Math.round((s4Y((k + 1) * CHH)) * PXS) / PXS;
    ctx.drawImage(SPR[key].im, 0, y, W, CHH);
  }
  // what glows on the beat: cysts, veins, the lamps of the wrecks in the canyons
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, 0.15 + 0.85 * b);
  for (let k = k0; k <= k1; k++) {
    const key = 's4g_' + k; if (!artOk(key)) continue;
    ctx.drawImage(SPR[key].im, 0, Math.round((s4Y((k + 1) * CHH)) * PXS) / PXS, W, CHH);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
const s4Ready = () => s4On() && artOk('s4m_1');

// ---------- Stage 4: the bile sea (Dec 2, Pat's idea; Dec 5 rethink: the sea is the stage's first half) ----------
// Dec 5 (Pat: the angled flesh cliffs were "hard to read", strip it to its bones): the land is gone. You come in over
// a sea of glowing bile where wrecks of the swallowed fleet lie half sunk, the divers swim under it and surface to
// fire (11d6), and after the Choir the vessel swallows you (16g) and carries you to the heart. Everything swells on
// the beat. Map units: m is distance along the flight from the start; the bottom of the screen is at m = S4.d.
const MAP_K = 0.22;            // the sea's share of the scroll; things on the surface ride at scrollV * MAP_K
const S4 = { d: 0, v: 0, k: 1, lastBg: -1, sea: null };
const s4On = () => stageN === 4;
function s4Reset() { S4.d = 0; S4.lastBg = 0; S4.k = 1; if (typeof vReset === 'function') vReset(); }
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
  vTick(dt);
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

// wrecks half sunk in the sea, now and then, bobbing in the swell (Pat: the wreckage is just dressing)
const S4_SEAW_STEP = 300, S4_WRECKS = [{ k: 's4_wreck0' }, { k: 's4_wreck1', lamps: [[-15.5, -74]] }, { k: 's4_wreck2' }, { k: 's4_wreck3' }];
function s4SeaWrecks(b) {
  const list = S4_WRECKS.filter(w => artOk(w.k)); if (!list.length) return;
  const m0 = s4M(H + 90), m1 = s4M(-90);
  for (let slot = Math.floor(m0 / S4_SEAW_STEP); slot <= Math.floor(m1 / S4_SEAW_STEP); slot++) {
    const hs = hash(slot * 7 + 3); if (hs < 0.55) continue;
    const m = slot * S4_SEAW_STEP + hash(slot * 5 + 1) * S4_SEAW_STEP * 0.6, x = 40 + hash(slot * 11 + 2) * (W - 80);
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

function drawBileSea() {
  beatPulse = heartBeat();
  const b = beatPulse, sea = s4SeaBake();
  ctx.fillStyle = '#16281a'; ctx.fillRect(-20, -20, W + 40, H + 40);
  // the sea scrolls and drifts on a slow current of its own; the crests slide the other way
  if (sea) {
    s4Tile(sea.base, t * 3, S4.d + t * 2);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 + 0.3 * b;
    s4Tile(sea.crest, -t * 5, S4.d - t * 3);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  if (PIX) s4SeaWrecks(b);
  drawVessel(b);   // the vessel (16g), when you're in it
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.05 * b; ctx.fillStyle = '#ff2040'; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  speedLines(a => 'rgba(255,190,190,' + a.toFixed(3) + ')');
}

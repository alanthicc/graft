// ---------- backgrounds above the sky: orbit, the corona, the heart ----------
// Stage 2 opens as the ship breaks out of the air: the blue of the sky thins to black, the world's curve
// drops away below, and the hive's debris drifts past. Stage 3 crosses the face of a dying red star with the
// hive's comb nest between you and its light. Stage 4 is inside the hive's heart, and it beats.
let bgT = 0;                 // seconds since the stage began, paused only when the game is
const DEEP_K = 0.45;         // the near layers' scroll speed; things fixed to them (turrets on rock) move with it
function deepTile(k, speed) { if (artOk(k)) skyTile(k, speed); }
function speedLines(rgba) {
  const sl = clamp((scrollV - 60) / 140, 0, 2.5);
  if (sl < 0.05 || !PIX) return;
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(Math.min(0.2, 0.1 * sl));
  for (const r of RUSH) { const y = (r.y + scroll * r.k) % (H + 60) - 30; pxLine(r.x, y, r.x, y - 10 - 26 * sl * r.k, 0.5); }
  ctx.globalCompositeOperation = 'source-over';
}
// Stage 2: high orbit
function drawOrbit() {
  ctx.fillStyle = '#04050c'; ctx.fillRect(-20, -20, W + 40, H + 40);
  deepTile('space_far', 0.05);
  // twinkle: a few stars flare and fade
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 10; i++) {
    const ph = (t * 0.3 + hash(i * 5.3)) % 1, a = Math.max(0, Math.sin(ph * Math.PI)) ** 4;
    if (a < 0.05) continue;
    const x = hash(i * 9.1) * W, y = ((hash(i * 2.7) * H + scroll * 0.05) % H);
    ctx.globalAlpha = a; ctx.fillStyle = '#dfe8ff'; ctx.fillRect(Math.round(x * PXS) / PXS - 1.5, Math.round(y * PXS) / PXS, 3.5, 0.5); ctx.fillRect(Math.round(x * PXS) / PXS, Math.round(y * PXS) / PXS - 1.5, 0.5, 3.5);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  // the hive's nest, far ahead and slowly growing, lit by the planet
  const nestK = clamp(bgT / 95, 0, 1);
  drawHive(250, 120 + 10 * Math.sin(t * 0.2), 0.5 + 0.5 * nestK, 0.15 + 0.35 * nestK);
  // the world falling away below
  if (artOk('planet') && bgT < 14) {
    // the whole world fills the bottom of the screen at first, then drops away as you climb
    const y = 230 + 18 * bgT + 9 * bgT * bgT;
    if (y < H + 10) ctx.drawImage(SPR.planet.im, -20, Math.round(y * PXS) / PXS, W + 40, (W + 40) * 500 / 360);
    // flashes of the war on the surface
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const ph = (t * 0.7 + i * 0.37) % 1; if (ph > 0.18) continue;
      const fx = hash(Math.floor(t * 0.7 + i * 0.37) * 7 + i) * W, fy = y + 100 + hash(i * 3 + Math.floor(t * 0.7)) * 300;
      if (fy < H) { ctx.globalAlpha = 1 - ph / 0.18; pxGlow(fx, fy, 6, 'rgba(255,170,90,0.8)'); }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  if (skyMood > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(60,0,30,' + (0.3 * skyMood).toFixed(3) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalCompositeOperation = 'source-over'; }
  // the last of the air: the sky's blue thins to black over the first seconds
  const air = clamp(1 - bgT / 4, 0, 1);
  if (air > 0) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(20,40,90,' + (0.5 * air * air).toFixed(3) + ')'); g.addColorStop(1, 'rgba(90,150,230,' + (0.85 * air).toFixed(3) + ')');
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
  }
  speedLines(a => 'rgba(220,230,255,' + a.toFixed(3) + ')');
}
// Stage 3: the corona
function drawCoronaBg() {
  ctx.fillStyle = '#1a0402'; ctx.fillRect(-20, -20, W + 40, H + 40);
  deepTile('sun_far', 0.07);
  // the surface boils: a slow throb of light and a heat wash from below
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.1 + 0.06 * Math.sin(t * 0.9); ctx.fillStyle = '#ff7a20'; ctx.fillRect(-20, -20, W + 40, H + 40);
  const g = ctx.createLinearGradient(0, H, 0, H * 0.4); g.addColorStop(0, 'rgba(255,120,40,0.25)'); g.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.globalCompositeOperation = 'source-over';
  // prominences: loops of fire rising off the surface and falling back
  for (let i = 0; i < 2; i++) {
    const per = 7 + i * 3, ph = ((t + i * 4) / per) % 1, slot = Math.floor((t + i * 4) / per);
    const cx = 60 + hash(slot * 13 + i) * 240, cy = ((hash(slot * 7 + i) * H * 0.8 + scroll * 0.07) % H), r = 26 + 22 * Math.sin(ph * Math.PI);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 * Math.sin(ph * Math.PI); ctx.fillStyle = '#ffb347';
    if (PIX) pxArc(cx, cy, r, Math.PI, TAU, 1.5);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // dim it so bullets read, then the comb nest drifts past in silhouette
  ctx.fillStyle = 'rgba(20,4,2,0.35)'; ctx.fillRect(-20, -20, W + 40, H + 40);
  if (skyMood > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(80,10,0,' + (0.3 * skyMood).toFixed(3) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalCompositeOperation = 'source-over'; }
  speedLines(a => 'rgba(255,200,150,' + a.toFixed(3) + ')');
}
// Stage 4: the heart. Everything swells on the beat.
let beatPulse = 0;
function heartBeat() { const per = 60 / 132, ph = (t % per) / per; return Math.exp(-ph * 9) + 0.5 * Math.exp(-Math.max(0, ph - 0.22) * 12) * (ph > 0.22 ? 1 : 0); }
function drawHeartBg() {
  beatPulse = heartBeat();
  ctx.fillStyle = '#0e0204'; ctx.fillRect(-20, -20, W + 40, H + 40);
  const sw = 1 + 0.02 * beatPulse;
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sw, sw); ctx.translate(-W / 2, -H / 2);
  deepTile('vein_far', 0.12);
  ctx.restore();
  // the red tide: cells streaming down the vessel, faster on each beat
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const k = 0.6 + hash(i * 3.3) * 0.9, y = ((hash(i * 1.7) * (H + 60) + scroll * k * 0.5 + t * 30 * k) % (H + 60)) - 30, x = hash(i * 8.1) * W + Math.sin(t + i) * 6;
    ctx.globalAlpha = 0.25 + 0.35 * beatPulse; ctx.fillStyle = i % 4 ? '#a01828' : '#ff5a6e';
    if (PIX) pxDisc(x, y, 1.5 + (i % 3)); else ctx.fillRect(x, y, 3, 3);
  }
  ctx.globalAlpha = 0.12 * beatPulse; ctx.fillStyle = '#ff2040'; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(10,2,4,0.45)'; ctx.fillRect(-20, -20, W + 40, H + 40);
  speedLines(a => 'rgba(255,170,190,' + a.toFixed(3) + ')');
}
function drawDeepBackground() {
  if (stageN === 2) drawOrbit(); else if (stageN === 3) drawCoronaBg(); else if (stageN === 5) drawRootBg(); else drawHeartBg();
}
// Stage 5: the root. A void where the hive grows thought as crystal: a faint triangular lattice streams past
// below you, and far behind it a great figure of light turns slowly, circles and stars nested in each other.
// Nothing crowds the edges.
// The Root's backdrop is mostly fixed geometry, so it is baked into canvases instead of drawn pixel by pixel each frame:
// the lattice once, the circles once, and the turning stars a few times a second (they tick round like a mechanism).
const ROOT_BG = { lat: null, ring: null, star: null, tick: -1, per: 104 };
function bakeCanvas(wu, hu) { const c = document.createElement('canvas'); c.width = Math.ceil(wu * PXS); c.height = Math.ceil(hu * PXS); const g = c.getContext('2d'); return g && g.fillRect ? [c, g] : [null, null]; }
// a one-pixel line in device pixels on g, runs merged into single rects
function bakeLine(g, x0, y0, x1, y1) {
  x0 *= PXS; y0 *= PXS; x1 *= PXS; y1 *= PXS;
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), steep = Math.abs(y1 - y0) >= Math.abs(x1 - x0);
  let rx = null, ry = null, run = 0;
  for (let i = 0; i <= n; i++) {
    const px = Math.round(x0 + (x1 - x0) * i / n), py = Math.round(y0 + (y1 - y0) * i / n);
    if (run && (steep ? px === rx && py === ry + run : py === ry && px === rx + run)) { run++; continue; }
    if (run) g.fillRect(rx, ry, steep ? 1 : run, steep ? run : 1);
    rx = px; ry = py; run = 1;
  }
  if (run) g.fillRect(rx, ry, steep ? 1 : run, steep ? run : 1);
}
function bakeArc(g, cx, cy, r) {
  const R = r * PXS, n = Math.ceil(TAU * R); let lx = null, ly = null;
  for (let i = 0; i <= n; i++) { const a = i / n * TAU, px = Math.round(cx * PXS + Math.cos(a) * R), py = Math.round(cy * PXS + Math.sin(a) * R); if (px !== lx || py !== ly) g.fillRect(px, py, 1, 1); lx = px; ly = py; }
}
const ROOT_FIG = 160;   // half the figure canvas, in game units
function rootBgBake() {
  if (ROOT_BG.lat !== null) return ROOT_BG.lat;
  ROOT_BG.lat = false;
  try {
    // the lattice: an equilateral grid that repeats every 104 units down the screen
    const sp = 52, per = ROOT_BG.per, tn = Math.tan(Math.PI / 3), dx = 2 * sp / tn, hu = H + per + 20, wu = W + 40;
    const [lc, lg] = bakeCanvas(wu, hu); if (!lc) return false;
    lg.fillStyle = '#5a32b0';
    for (let y = 0; y < hu; y += sp) bakeLine(lg, 0, y, wu, y);
    for (let k = -14; k < 16; k++) { const x0 = k * dx; bakeLine(lg, x0, 0, x0 + hu / tn, hu); bakeLine(lg, x0 + hu / tn, 0, x0, hu); }
    const [rc, rg] = bakeCanvas(ROOT_FIG * 2, ROOT_FIG * 2); if (!rc) return false;
    rg.fillStyle = '#7f5ae0';
    for (const [r, al] of [[150, 0.08], [112, 0.1], [64, 0.12]]) { rg.globalAlpha = al / 0.12; bakeArc(rg, ROOT_FIG, ROOT_FIG, r); }
    const [sc] = bakeCanvas(ROOT_FIG * 2, ROOT_FIG * 2); if (!sc) return false;
    ROOT_BG.ring = rc; ROOT_BG.star = sc; ROOT_BG.lat = lc;
  } catch (e) { ROOT_BG.lat = false; }
  return ROOT_BG.lat;
}
// the two counter-turning hexagrams and the ring of spokes at time tt
function rootStarBake(tt) {
  const c = ROOT_BG.star, g = c.getContext('2d'), C = ROOT_FIG, a0 = tt * 0.05, a1 = -tt * 0.08;
  g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#7f5ae0';
  const star = (r, a, al) => { g.globalAlpha = al; for (let i = 0; i < 6; i++) { const p = a + i * TAU / 6, q = a + (i + 2) * TAU / 6; bakeLine(g, C + Math.cos(p) * r, C + Math.sin(p) * r, C + Math.cos(q) * r, C + Math.sin(q) * r); } };
  star(150, a0, 0.11 / 0.12); star(112, a1, 1);
  g.fillStyle = '#a98bff'; g.globalAlpha = 0.06 / 0.12;
  for (let i = 0; i < 12; i++) { const a = a1 * 0.5 + i * TAU / 12; bakeLine(g, C + Math.cos(a) * 64, C + Math.sin(a) * 64, C + Math.cos(a) * 150, C + Math.sin(a) * 150); }
  g.globalAlpha = 1;
}
function drawRootBg() {
  ctx.fillStyle = '#05030e'; ctx.fillRect(-20, -20, W + 40, H + 40);
  deepTile('space_far', 0.04);
  ctx.fillStyle = 'rgba(40,16,90,0.35)'; ctx.fillRect(-20, -20, W + 40, H + 40);
  if (!PIX || !rootBgBake()) return;
  const snap = (v) => Math.round(v * PXS) / PXS, per = ROOT_BG.per;
  ctx.globalCompositeOperation = 'lighter';
  // the lattice scrolling with you
  const off = (scroll * 0.18) % per;
  ctx.globalAlpha = 0.07; ctx.drawImage(ROOT_BG.lat, -20, snap(-per + off), W + 40, ROOT_BG.lat.height / PXS);
  // the figure: nested circles, two counter-turning hexagrams and a ring of spokes
  const cx = W / 2, cy = 250, tick = Math.floor(t * 6);
  if (tick !== ROOT_BG.tick) { ROOT_BG.tick = tick; rootStarBake(tick / 6); }
  ctx.globalAlpha = 0.12;
  ctx.drawImage(ROOT_BG.ring, snap(cx - ROOT_FIG), snap(cy - ROOT_FIG), ROOT_FIG * 2, ROOT_FIG * 2);
  ctx.drawImage(ROOT_BG.star, snap(cx - ROOT_FIG), snap(cy - ROOT_FIG), ROOT_FIG * 2, ROOT_FIG * 2);
  // thoughts: sparks running round the outer circle
  ctx.fillStyle = '#d6c8ff';
  for (let i = 0; i < 5; i++) { const a = t * (0.3 + i * 0.07) + i * 1.3; ctx.globalAlpha = 0.35; pxDisc(cx + Math.cos(a) * 150, cy + Math.sin(a) * 150, 1); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (skyMood > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(40,10,80,' + (0.3 * skyMood).toFixed(3) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalCompositeOperation = 'source-over'; }
  speedLines(a => 'rgba(200,180,255,' + a.toFixed(3) + ')');
}

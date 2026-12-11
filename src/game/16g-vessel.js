// ---------- Stage 4: the vessel (Dec 5, Pat picked "Valves" and asked for an angled, 3D feel) ----------
// Right after the Choir you leave the bile sea and dive into a blood vessel, and it carries you to the heart, seen down into it like a trench:
// the wall tops are close to you, their inner faces slope down to a floor far below that drifts slower, and the walls
// squeeze in on every heartbeat, the bulge rolling down the screen. Every few seconds a valve spans the top of the
// trench: two leaflets that snap nearly shut on the lub, the gap left of centre at one valve and right at the next.
// You fly at the height of the wall tops, so the walls and the leaflets are what you keep off: a wall scrapes a graft off
// your shell and shoves you back, and a leaflet kills (Dec 5, Pat: the gates are a real hazard).
// Map units as in 16f: m is distance along the flight, and the rim plane is the map's own plane.
// Dec 5 rethink (Pat: the sea up to the Choir, then the vessel to the heart)
// Dec 6 (Pat: "Valve has too much going on"): a valve every 9 s, not every 7, so each gate gets its own moment
const VES_IN = 51.5, VES_OUT = 145;       // stage seconds when the vessel's mouth, then its far end, reach the top of the screen
const VES_TEETH = 5, VLV = 6, VES_CORE = 2, VES_ROLL = 300, VES_TAPER = 260, VES_P = 560, VES_SQ = 12, VES_R = 8, VES_SPD = 280 * MAP_K;
// Dec 9: the vessel draws into a 180x320 buffer and scales it up, a quarter of the pixel work.
// Half resolution is the default (Dec 9, Pat approved the look on his phone); ?vhalf=0 restores full resolution.
const VES_HALF = (() => { try { return !/[?&]vhalf=0\b/.test(location.search || ''); } catch (e) { return true; } })();
// the camera: 'trench' looks straight down (rows anchor at the middle of the screen), 'tilt' leans forward
const VES_CAMS = {
  trench: { yA: 320, sR: () => 1, sF: () => 0.72, face: 0 },
  tilt: { yA: 140, sR: (y) => 0.84 + 0.32 * y / H, sF: (y) => (0.84 + 0.32 * y / H) * 0.68, face: 5 },
};
const VSL = { dirty0: H, dirty1: 0, m0: null, m1: 0, on: false, cam: null, buf: null, img: null, cv: null, cx2: null, cd: 0, shove: 0, cells: null, stamp: null, fid: 0,
  SR: null, SF: null, UR: null, UF: null, XLR: null, XRR: null, XLF: null, XRF: null, tex: null };
function vReset() { VSL.m0 = null; VSL.on = false; VSL.cd = 0; VSL.shove = 0; }
function vCamera(key) {
  const C = VES_CAMS[key] || VES_CAMS.trench;
  VSL.cam = C; VSL.SR = new Float32Array(H + 1); VSL.SF = new Float32Array(H + 1); VSL.UR = new Float32Array(H + 1); VSL.UF = new Float32Array(H + 1);
  for (let y = 0; y <= H; y++) { VSL.SR[y] = C.sR(y); VSL.SF[y] = C.sF(y); }
  for (let y = C.yA - 1; y >= 0; y--) { VSL.UR[y] = VSL.UR[y + 1] + 1 / C.sR(y + 0.5); VSL.UF[y] = VSL.UF[y + 1] + 1 / C.sF(y + 0.5); }
  for (let y = C.yA + 1; y <= H; y++) { VSL.UR[y] = VSL.UR[y - 1] - 1 / C.sR(y - 0.5); VSL.UF[y] = VSL.UF[y - 1] - 1 / C.sF(y - 0.5); }
  for (const k of ['XLR', 'XRR', 'XLF', 'XRF']) VSL[k] = new Float32Array(H);
}
vCamera((() => { try { return (/[?&]vcam=(\w+)/.exec(location.search || '') || [])[1] || 'trench'; } catch (e) { return 'trench'; } })());
// the heartbeat the walls keep: a lub, then a softer dub, every other beat; each swells in over a moment so the squeeze
// front rolls down the walls as a bulge instead of a seam
function vPulse(tt) {
  // Dec 5 (Pat: the walls undulate too fast and look jerky): one squeeze every four beats instead of two, eased in and
  // out with no snap, and the bulge rolls down slower (VES_ROLL)
  const P = BEAT * 4, ph = ((tt % P) + P) % P / P, a = 0.16, d = ph - 0.3;
  const bump = (u) => u < a ? 0.5 - 0.5 * Math.cos(u / a * Math.PI) : Math.exp(-(u - a) * 4.5) * (1 - Math.exp(-(1 - u) * 40));
  return Math.max(bump(ph), d > 0 ? 0.55 * bump(d / 0.7) : 0);
}
const vSS = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
// how far into the vessel a map row is: 0 outside, 1 well inside; the walls slide in from the sides over the taper
const vIn = (m) => VSL.m0 === null ? 0 : vSS((m - VSL.m0) / VES_TAPER) * vSS((VSL.m1 - m) / VES_TAPER);
const vCx = (m) => 180 + 22 * Math.sin((m - (VSL.m0 || 0)) / 600) * vIn(m);
// the chambers swell between valves and pinch at them
function vHwIn(m) { const f = (((m - VSL.m0 - VES_P) % VES_P) + VES_P) % VES_P / VES_P; return 98 + 40 * Math.sin(Math.PI * f); }
const vHw = (m) => { const e = vIn(m); return e <= 0 ? 260 : vHwIn(m) * e + 260 * (1 - e); };
// the anchor: the vessel is laid out on the stage clock, so it arrives when its waves do even if the Choir held the screen
function vTick(dt) {
  if (!s4On()) { VSL.on = false; return; }
  if (VSL.m0 === null && stageT >= VES_IN) { VSL.m0 = s4M(0) - (stageT - VES_IN) * VES_SPD; VSL.m1 = VSL.m0 + (VES_OUT - VES_IN) * VES_SPD; }
  VSL.on = VSL.m0 !== null && s4M(H + 60) < VSL.m1 + 40 && s4M(-60) > VSL.m0 - 40;
  VSL.cd = Math.max(0, VSL.cd - dt);
}
// the rim-plane world row a screen row sees, and the floor's
const vWR = (y) => s4M(VSL.cam.yA) + VSL.UR[clamp(Math.round(y), 0, H)];
// the lumen at a screen row, at the height you fly (the rims), with the heartbeat's squeeze
function vEdges(y) {
  const yy = clamp(Math.round(y), 0, H), w = vWR(yy), e = vIn(w), sq = VES_SQ * vPulse(t - yy / VES_ROLL) * e, s = VSL.SR[yy];
  const hw = Math.max(30, vHw(w) - sq), c = vCx(w);
  return [180 + (c - hw - 180) * s, 180 + (c + hw - 180) * s, e];
}
// the valves on screen: each with its row, how shut it is, and its two leaflets as [root x, tip x] at the rims
function vValves() {
  const out = []; if (!VSL.on) return out;
  const C = VSL.cam, aw = s4M(C.yA), lo = aw + VSL.UR[H] - 60, hi = aw + VSL.UR[0] + 60;
  for (let k = Math.max(0, Math.ceil((lo - VSL.m0 - VES_P) / VES_P)); ; k++) {
    const wv = VSL.m0 + VES_P + k * VES_P; if (wv > hi || wv > VSL.m1 - 360) break;
    const y = vRow(VSL.UR, aw, wv); if (y < -40 || y > H + 40) continue;
    const yr = clamp(y, 0, H - 1), s = VSL.SR[yr], c = clamp(vPulse(t - yr / VES_ROLL) * 1.2, 0, 1);
    const gx = vCx(wv) + (k % 2 ? -1 : 1) * 30, gh = 62 - 44 * c, droop = 14 * (1 - c), hw = vHw(wv), cx = vCx(wv);
    const X = (xw) => 180 + (xw - 180) * s;
    out.push({ k, wv, y, s, c, droop, L: [cx - hw - 6, gx - gh], R: [cx + hw + 6, gx + gh], X });
  }
  return out;
}
// the screen row where a plane sees map row w (a plane sees less far ahead going down the screen)
function vRow(U, aw, w) { if (aw + U[0] < w) return -1; if (aw + U[H] > w) return H + 1; let lo = 0, hi = H; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (aw + U[m] >= w) lo = m; else hi = m; } return lo; }
// a leaflet's shape in its own row: thick at the wall, thin and arched at its free edge
const vTh = (u) => 7 + 17 * Math.pow(1 - u, 0.6);
const vYc = (v, u) => v.y + v.droop * u * u - 5 * Math.sin(Math.PI * u);
// is a screen row inside the vessel (for the ground enemies, which have no land to stand on in there)
const vCovers = (y) => VSL.on && vIn(vWR(y)) > 0.45;
// where a wall enemy sits: on the rim's lip, just over the edge so your shots can reach it
const vRim = (y, side) => { const [a, b] = vEdges(clamp(y, 0, H)); return side < 0 ? a - 4 : b + 4; };
// the side with fewer wall enemies on it, or either
const vSide = () => { let n = 0; for (const e of enemies) if (e.wall && !e.dead) n += e.wall; return n > 0 ? -1 : n < 0 ? 1 : (Math.random() < 0.5 ? -1 : 1); };

// ---------- contact: the walls push you out and scrape a graft off on the way; the leaflets kill ----------
function vesselTouch(p, dt) {
  if (!VSL.on || !p.alive || stageN !== 4) return;
  if (VSL.shove) { p.x += VSL.shove * dt; VSL.shove *= Math.pow(0.004, dt); if (Math.abs(VSL.shove) < 5) VSL.shove = 0; }
  // the tightest of the lumen just above, at and below the ship
  let xl = -1e9, xr = 1e9, e = 0;
  for (const dy of [-6, 0, 6]) { const [a, b, ee] = vEdges(p.y + dy); xl = Math.max(xl, a); xr = Math.min(xr, b); e = Math.max(e, ee); }
  if (e < 0.05) return;
  let side = 0;
  if (xr - xl > VES_R * 2 + 2) { if (p.x - VES_R < xl) { p.x = xl + VES_R; side = -1; } else if (p.x + VES_R > xr) { p.x = xr - VES_R; side = 1; } }
  // Dec 5 (Pat): the valve leaflets are a real hazard now: your core touching one kills you, like a bullet would.
  // Only the walls still shove you about.
  if (p.inv <= 0 && p.enter <= 0) for (const v of vValves()) {
    for (const sd of [-1, 1]) {
      const [root, tip] = sd < 0 ? v.L : v.R, u0 = ((180 + (p.x - 180) / v.s) - root) / (tip - root);
      if (u0 < 0 || u0 > 1 + (VES_TEETH - 1) / Math.max(1, Math.abs(tip - root))) continue;
      const u = clamp(u0, 0, 1), top = vYc(v, u) - vTh(u) * 0.55 - VES_CORE, bot = vYc(v, u) + vTh(u) * 0.45 + VSL.cam.face + VES_CORE;
      if (p.y > top && p.y < bot) { playerHit(); if (!p.alive) { spark(p.x, p.y, 10, '#ffd0d8', 160); return; } }
    }
  }
  if (side) vScrape(p, side);
}
function vScrape(p, side) {
  VSL.shove = -side * 150;
  if (VSL.cd > 0 || p.inv > 0 || state !== 'play' || victory) return;
  VSL.cd = 0.7;
  // the plate that met the wall: the outermost graft on that side
  let best = null, bs = -1e9;
  for (let ri = 2; ri >= 0 && !best; ri--) for (let si = 0; si < RING_N[ri]; si++) {
    const g = rings[ri][si]; if (!g || g.fly > 0 || spGone(ri, si)) continue;
    const [gx] = slotPos(ri, si), sc = side * (gx - p.x); if (sc > bs) { bs = sc; best = [ri, si]; }
  }
  const hx = p.x + side * 12;
  spark(hx, p.y, 6, '#ff9aae', 110); spark(hx, p.y, 4, '#ffe0e6', 70);
  if (best) { const ck = MODE.cracks; MODE.cracks = false; breakGraft(best[0], best[1]); MODE.cracks = ck;   // one plate, no cracks spreading
    popup(p.x, p.y - 30, 'SCRAPED', '#ff9aae'); if (gate('wallTear', 150)) sfx.wallTear(p.x); }
  else if (gate('vBump', 160)) { tone(70, 0.12, 'sine', 0.1); tone(140, 0.05, 'triangle', 0.04); }
  shake = Math.max(shake, 0.12);
}

// ---------- drawing ----------
// colour ramps, each in four brightnesses for grain
function vRamp(stops, n) {
  const out = new Uint32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1); let j = 0; while (j < stops.length - 2 && u > stops[j + 1][0]) j++;
    const [p0, c0] = stops[j], [p1, c1] = stops[j + 1], k = clamp((u - p0) / Math.max(1e-6, p1 - p0), 0, 1), A = vRgb(c0), B = vRgb(c1);
    [0.9, 0.96, 1.04, 1.1].forEach((m, q) => { out[q * n + i] = vPack((A[0] + (B[0] - A[0]) * k) * m, (A[1] + (B[1] - A[1]) * k) * m, (A[2] + (B[2] - A[2]) * k) * m); });
  }
  return out;
}
const vRgb = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const vPack = (r, g, b, a) => (((a === undefined ? 255 : a) << 24) | (clamp(b | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(r | 0, 0, 255)) >>> 0;
function vBake() {
  if (VSL.tex) return VSL.tex;
  const rnd = mulberry(4242);
  const grain = new Uint8Array(128 * 128), col = Array.from({ length: 128 }, () => rnd());
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const v = col[x] * 0.6 + rnd() * 0.4 + 0.25 * Math.sin(TAU * (y / 128 * 14 + col[x])); grain[y * 128 + x] = clamp(Math.floor(v * 3.2), 0, 3); }
  const f = new Float32Array(128 * 128);
  for (let n = 0; n < 22; n++) {
    const bx = rnd() * 128, by = rnd() * 128, r = 6 + rnd() * 18, s = rnd() < 0.5 ? -1 : 1;
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { let dx = Math.abs(x - bx), dy = Math.abs(y - by); dx = Math.min(dx, 128 - dx); dy = Math.min(dy, 128 - dy); const d = Math.hypot(dx, dy * 1.6) / r; if (d < 1) f[y * 128 + x] += s * (1 - d * d); }
  }
  const FB = [[24, 5, 12], [34, 8, 18], [46, 12, 24], [58, 16, 30]], floor = [0, 1, 2, 3].map(() => new Uint32Array(128 * 128));
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const k = clamp(Math.floor((f[y * 128 + x] + 1.2) / 2.4 * 4 + BAYER[(y & 1) * 2 + (x & 1)] - 0.5), 0, 3), c = FB[k];
    [1, 0.72, 0.5, 1.22].forEach((m, q) => { floor[q][y * 128 + x] = vPack(c[0] * m, c[1] * m, c[2] * m); });
  }
  return (VSL.tex = {
    grain, floor,
    // Dec 5: the wall tops sit in the dark, so the pink bullets over them stand out (they were bright pink and fought them)
    top: vRamp([[0, '#a84a5e'], [0.03, '#6a1e30'], [0.08, '#521626'], [0.2, '#3e101e'], [0.45, '#2c0a16'], [1, '#1c050e']], 96),
    faceR: vRamp([[0, '#f07890'], [0.25, '#c03c58'], [0.6, '#7a1a36'], [1, '#2a0612']], 64),
    faceL: vRamp([[0, '#b8405c'], [0.3, '#7e1e3a'], [0.7, '#43102a'], [1, '#18040c']], 64),
  });
}
// Pat's Gemini concept (Dec 5, "glow veins"), cut into strips by tools/art/s4/vessel_cut.py: wall tops and inner faces
// for each side, each saved with its veins dim and lit side by side, so the veins can brighten as the squeeze rolls
// down; a floor tile; and the valve flap. Read once into pixels when loaded.
function vArt() {
  if (VSL.art !== undefined) return VSL.art;
  if (!artOk('s4vfaceL') || typeof document === 'undefined') return null;
  try {
    const read = (k) => { const im = SPR[k].im, w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return { w, h, d: g.getImageData(0, 0, w, h).data }; };
    // VLV steps from dim veins to lit ones
    const strip = (k) => {
      const v = read(k), w = v.w >> 1, h = v.h, d = v.d, lv = Array.from({ length: VLV }, () => new Uint32Array(w * h));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const o = (y * v.w + x) * 4, o2 = o + w * 4;
        for (let q = 0; q < VLV; q++) { const f = q / (VLV - 1); lv[q][y * w + x] = vPack(d[o] + (d[o2] - d[o]) * f, d[o + 1] + (d[o2 + 1] - d[o + 1]) * f, d[o + 2] + (d[o2 + 2] - d[o + 2]) * f); }
      }
      return { w, h, lv };
    };
    const tops = [strip('s4vtopL'), strip('s4vtopR')], faces = [strip('s4vfaceL'), strip('s4vfaceR')];
    let floor = null;
    // Dec 5 Pat's Gemini Valve floor (tools/art/s4/valve_floor_cut.py): one wide tile that repeats down the vessel
    if (artOk('s4vfloor2')) { const f = read('s4vfloor2'); floor = [1, 0.72, 0.5, 1.22].map(m => { const a = new Uint32Array(f.w * f.h); for (let i = 0; i < a.length; i++) a[i] = vPack(f.d[i * 4] * m, f.d[i * 4 + 1] * m, f.d[i * 4 + 2] * m); return a; }); floor.w = f.w; floor.h = f.h; }
    else if (artOk('s4vfloor')) { const f = read('s4vfloor'); floor = [1, 0.72, 0.5, 1.22].map(m => { const a = new Uint32Array(128 * 128); for (let i = 0; i < a.length; i++) { const x = i & 127, y = i >> 7, o = ((y % f.h) * f.w + (x % f.w)) * 4; a[i] = vPack(f.d[o] * m, f.d[o + 1] * m, f.d[o + 2] * m); } return a; }); }
    let flap = null;
    if (artOk('s4vflap')) { const f = read('s4vflap'), px = new Uint8Array(f.w * f.h * 3); for (let i = 0; i < f.w * f.h; i++) { px[i * 3] = f.d[i * 4]; px[i * 3 + 1] = f.d[i * 4 + 1]; px[i * 3 + 2] = f.d[i * 4 + 2]; } flap = { w: f.w, h: f.h, px }; }
    return (VSL.art = { tops, faces, floor, flap });
  } catch (e) { return (VSL.art = null); }
}
function drawVessel(b) {
  if (!VSL.on || typeof document === 'undefined') return;
  // the buffer is full resolution, or half of it when ?vhalf=1: every buffer pixel is one sample, S full-res
  // pixels apart, so the same code draws both — S = 1 is exactly the old behaviour
  const S = VES_HALF ? 2 : 1, VW = W / S, VH = H / S;
  if (!VSL.cv) {
    try { VSL.cv = document.createElement('canvas'); VSL.cv.width = VW; VSL.cv.height = VH; VSL.cx2 = VSL.cv.getContext('2d'); VSL.img = VSL.cx2.createImageData(VW, VH); VSL.buf = new Uint32Array(VSL.img.data.buffer); VSL.stamp = new Uint32Array(VW * VH); }
    catch (e) { VSL.cv = false; }
  }
  if (!VSL.cv || !VSL.buf) return;
  const T = vBake(), A2 = vArt(), buf = VSL.buf, C = VSL.cam, aw = s4M(C.yA), { SR, SF, UR, UF, XLR, XRR, XLF, XRF } = VSL;
  const HOT = [214, 120, 140], LIP = [150, 62, 82];
  let y0 = VH, y1 = -1;
  VSL.fid++;
  // 1. every row: wall top, inner face, floor, inner face, wall top
  for (let y = 0; y < VH; y++) {
    const yy = y * S, o = y * VW, wr = aw + UR[yy], wf = aw + UF[yy], er = vIn(wr);
    if (er <= 0 && vIn(wf) <= 0) { XLR[y] = -999; XRR[y] = 999; XLF[y] = 999; XRF[y] = -999; buf.fill(0, o, o + VW); continue; }
    y0 = Math.min(y0, y); y1 = y;
    const sR = SR[yy], sF = SF[yy], sq = VES_SQ * vPulse(t - yy / VES_ROLL) * er;
    const hr = Math.max(30, vHw(wr) - sq), cr = vCx(wr), hf = Math.max(24, vHw(wf) - sq * 0.5), cf = vCx(wf);
    const xlR = 180 + (cr - hr - 180) * sR, xrR = 180 + (cr + hr - 180) * sR;
    const xlF = Math.max(xlR, 180 + (cf - hf - 180) * sF), xrF = Math.min(xrR, 180 + (cf + hf - 180) * sF);
    XLR[y] = xlR; XRR[y] = xrR; XLF[y] = xlF; XRF[y] = xrF;
    // the inside fades in as the walls arrive, so the vessel's mouth swallows the sea instead of cutting it off
    const fa = clamp(er * 2.2, 0, 1), A = Math.round(fa * 255), keep = A >= 255 ? 0xffffffff : ((A << 24) | 0xffffff) >>> 0;
    const opaque = A >= 255;   // Dec 10 (frame-rate pass): most rows are fully opaque, so the & keep fade below is a no-op for them
    const glow = clamp(sq / VES_SQ, 0, 1) * 0.7, lip = vPack(LIP[0] + (HOT[0] - LIP[0]) * glow, LIP[1] + (HOT[1] - LIP[1]) * glow, LIP[2] + (HOT[2] - LIP[2]) * glow);
    const gr = ((wr | 0) & 127) * 128, fr = ((wf | 0) & 127) * 128, fw = 1 / sF, G = T.grain;
    const aL = clamp(Math.ceil(xlR), 0, W), bL = clamp(Math.ceil(xlF), 0, W), bR = clamp(Math.floor(xrF) + 1, 0, W), aR = clamp(Math.floor(xrR) + 1, 0, W);
    // the veins brighten as the squeeze passes, so light runs down the walls with each beat
    const li = A2 ? Math.min(VLV - 1, (vPulse(t - yy / VES_ROLL) * (VLV - 0.01)) | 0) : 0;
    if (A2) {
      const tL = A2.tops[0], tR = A2.tops[1], rl = ((wr % tL.h) + tL.h) % tL.h | 0, rr = ((wr % tR.h) + tR.h) % tR.h | 0, PL = tL.lv[li], PR = tR.lv[li];
      for (let x = 0; x < aL / S; x++) { const xx = x * S, d = xlR - xx; buf[o + x] = d < 1.6 ? lip : PL[rl * tL.w + Math.min(tL.w - 1, d | 0)]; }
      for (let x = Math.ceil(aR / S); x < VW; x++) { const xx = x * S, d = xx - xrR; buf[o + x] = d < 1.6 ? lip : PR[rr * tR.w + Math.min(tR.w - 1, d | 0)]; }
    } else {
      for (let x = 0; x < aL / S; x++) { const xx = x * S, d = xlR - xx; buf[o + x] = d < 1.6 ? lip : T.top[G[gr + (xx & 127)] * 96 + Math.min(95, d | 0)]; }
      for (let x = Math.ceil(aR / S); x < VW; x++) { const xx = x * S, d = xx - xrR; buf[o + x] = d < 1.6 ? lip : T.top[G[gr + (xx & 127)] * 96 + Math.min(95, d | 0)]; }
    }
    // the inner faces, with muscle ridges that run round the vessel, followed down the face
    for (let q = 0; q < 2; q++) {
      const x0 = q ? bR : aL, x1 = q ? aR : bL, F = q ? T.faceR : T.faceL, ia = q ? xrR : xlR, span = (q ? xrF : xlF) - ia;
      for (let x = Math.ceil(x0 / S); x < x1 / S; x++) {
        const xx = x * S, v = Math.abs(span) < 0.5 ? 0 : clamp((xx - ia) / span, 0, 1), wv = wr + (wf - wr) * v; let m = wv % 26; if (m < 0) m += 26; let vi = v * 63 | 0;
        if (A2) { const Fa = A2.faces[q], row = ((wv % Fa.h) + Fa.h) % Fa.h | 0, px = Fa.lv[li][row * Fa.w + Math.min(Fa.w - 1, (v * Fa.w) | 0)]; buf[o + x] = opaque ? px : px & keep; continue; }
        if (m < 1.8) vi = Math.min(63, vi + 12); else if (m < 3.2) vi = Math.max(0, vi - 7);
        const px = F[G[gr + (xx & 127)] * 64 + vi]; buf[o + x] = opaque ? px : px & keep;
      }
    }
    // the floor, darker where it meets the walls
    const FLR = A2 && A2.floor ? A2.floor : T.floor;
    // Dec 5 (Pat: keep it unobtrusive, "still it can be done better"): muscle rings cross the floor, each a dark groove
    // with a lit lip, so its depth reads as it scrolls; and faint dashes of the blood current race down it, faster
    // than the floor itself.
    let rg = wf % 44; if (rg < 0) rg += 44;
    const ring = rg < 3 ? 1 : rg < 4.6 ? -1 : 0, cur = Math.floor((wf + t * 75) / 11);
    if (FLR.w) {   // Pat's floor: its own folds and veins, so no drawn rings or current dashes on it
      const fh = FLR.h, fw2 = FLR.w, r0 = ((((wf | 0) % fh) + fh) % fh) * fw2, half = fw2 >> 1;
      for (let x = Math.ceil(bL / S); x < bR / S; x++) {
        const xx = x * S, dd = Math.min(xx - xlF, xrF - xx), fx = clamp(((xx - 180) * fw + half) | 0, 0, fw2 - 1), px = FLR[dd < 4 ? 2 : dd < 11 ? 1 : 0][r0 + fx];
        buf[o + x] = opaque ? px : px & keep;
      }
    } else for (let x = Math.ceil(bL / S); x < bR / S; x++) {
      const xx = x * S, dd = Math.min(xx - xlF, xrF - xx), fx = (180 + (xx - 180) * fw) | 0;
      let lv = dd < 4 ? 2 : dd < 11 ? 1 : 0;
      if (ring > 0) lv = Math.min(2, lv + 1); else if (ring < 0 && lv === 0) lv = 3;
      else if (lv === 0 && ((fx >> 1) * 7 + cur * 13) % 19 === 0) lv = 3;
      const px = FLR[lv][fr + (fx & 127)]; buf[o + x] = opaque ? px : px & keep;
    }
  }
  if (y1 < 0) return;
  // 2. blood cells streaming along the floor, far below
  if (!VSL.cells) { const r = mulberry(77); VSL.cells = Array.from({ length: 46 }, () => ({ u: r(), w: 0, v: 40 + r() * 60, set: false })); }
  const fTop = aw + UF[0], fBot = aw + UF[H];
  for (const c of VSL.cells) {
    if (!c.set || c.w < fBot - 10 || c.w > fTop + 60) { c.w = fBot + Math.random() * (fTop - fBot); c.set = true; c.u = Math.random(); }
    c.w -= c.v * (1 / 60);
    const y = vRow(UF, aw, c.w); if (y < 0 || y >= H) continue;
    const y2 = (y / S) | 0, hf = vHw(c.w) - 8, x = Math.round(180 + (vCx(c.w) - hf + 2 * hf * c.u - 180) * SF[y]);
    for (let k = -1; k <= 1; k++) { const xx = x + k, x2 = (xx / S) | 0; if (xx > XLF[y2] && xx < XRF[y2] && buf[y2 * VW + x2] >>> 24 === 255) { buf[y2 * VW + x2] = k ? vPack(110, 22, 36) : vPack(170, 50, 64); if (y2 + 1 < VH && xx > XLF[y2 + 1] && xx < XRF[y2 + 1]) buf[(y2 + 1) * VW + x2] = vPack(90, 16, 30); } }
  }
  // 3. the valves: shadows on the floor, the tendon cords down to the wall faces, then the leaflets across the rims
  const dark = (i, k) => { if (VSL.stamp[i] === VSL.fid) return; VSL.stamp[i] = VSL.fid; const c = buf[i]; buf[i] = vPack((c & 255) * k, ((c >> 8) & 255) * k, ((c >> 16) & 255) * k, c >>> 24); };
  for (const v of vValves()) for (const sd of [-1, 1]) {
    const [root, tip] = sd < 0 ? v.L : v.R, yS = vRow(UF, aw, v.wv - 22);
    if (yS >= 0 && yS < H) for (let xw = Math.min(root, tip); xw <= Math.max(root, tip); xw += 0.7 * S) {
      const u = (xw - root) / (tip - root), th = vTh(u) * SF[yS], x = Math.round(180 + (xw + 12 - 180) * SF[yS]), yc = yS + (v.droop * u * u - 5 * Math.sin(Math.PI * u)) * 0.7;
      for (let y = Math.round(yc - th * 0.55); y <= Math.round(yc + th * 0.45); y += S) { const y2 = (y / S) | 0; if (y >= 0 && y < H && x > XLF[y2] && x < XRF[y2]) dark(y2 * VW + ((x / S) | 0), 0.42); }
    }
    // Dec 5 Pat ("the sinew attached to the valve walls, the tips are kinda odd looking"): each cord is a tapered
    // strand of sinew, thick at the leaflet and thinning toward the wall, where it splays into a few roots
    for (const uu of [0.3, 0.55, 0.8]) {
      const x0 = v.X(root + (tip - root) * uu), ya = vYc(v, uu) + 3, yb = clamp(Math.round(v.y + 30 + uu * 10), 0, H - 1), yb2 = (yb / S) | 0;
      if (XLR[yb2] < -900) continue;
      const x1 = sd < 0 ? XLR[yb2] + (XLF[yb2] - XLR[yb2]) * 0.75 : XRR[yb2] + (XRF[yb2] - XRR[yb2]) * 0.75, n = Math.ceil(Math.hypot(x1 - x0, yb - ya));
      for (let j = 0; j <= n; j += S) {
        const f = j / n, x = Math.round(x0 + (x1 - x0) * f + Math.sin(f * Math.PI) * 2 * sd), y = Math.round(ya + (yb - ya) * f), w = f < 0.45 ? 1 : 0;
        for (let k = -w; k <= w; k++) { const xx = x + k, y2 = (y / S) | 0; if (xx >= 0 && xx < W && y >= 0 && y < H) buf[y2 * VW + ((xx / S) | 0)] = k < 0 ? vPack(176, 96, 108) : k > 0 ? vPack(84, 22, 36) : vPack(140 - 40 * f, 60 - 20 * f, 74 - 20 * f); }
      }
      for (const [dx, dy] of [[-3, 2], [3, 2], [0, 3]]) for (let j = 1; j <= 3; j++) { const x = Math.round(x1 + dx * j / 3), y = Math.round(yb + dy * j / 3); if (x >= 0 && x < W && y >= 0 && y < H) buf[((y / S) | 0) * VW + ((x / S) | 0)] = vPack(96, 30, 44); }
    }
    const xa = Math.round(Math.min(v.X(root), v.X(tip))), xb = Math.round(Math.max(v.X(root), v.X(tip))), c = v.c;
    for (let x = Math.max(0, xa); x <= Math.min(W - 1, xb); x += S) {
      const u = clamp(((180 + (x - 180) / v.s) - root) / (tip - root), 0, 1), rnd = u > 0.86 ? 0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - ((u - 0.86) / 0.14) ** 2)) : 1, th = vTh(u) * rnd, yc = vYc(v, u);   // the free edge rounds off
      const top = Math.round(yc - th * 0.55), bot = Math.round(yc + th * 0.45), fb = bot + Math.round(C.face * (1 - u * 0.5)), lit = u * c;
      for (let y = Math.max(0, top); y <= Math.min(H - 1, fb); y += S) {
        let col;
        if (y > bot) col = vPack(74, 14, 32);
        else if (y === top || (u > 0.9 && y === top + 1)) col = vPack(196 + 40 * lit, 92 + 90 * lit, 112 + 80 * lit);
        else if (A2 && A2.flap) { const k2 = (y - top) / Math.max(1, bot - top), F2 = A2.flap, i3 = (Math.min(F2.h - 1, (k2 * (F2.h - 1)) | 0) * F2.w + Math.min(F2.w - 1, (u * (F2.w - 1)) | 0)) * 3, sh = 1.25 - 0.45 * k2 + 0.5 * lit * (1 - k2);
          col = vPack(F2.px[i3] * sh, F2.px[i3 + 1] * sh, F2.px[i3 + 2] * sh); }
        else { const k2 = (y - top) / Math.max(1, bot - top); col = vPack(184 - 64 * k2 + 60 * lit * (1 - k2), 64 - 34 * k2 + 40 * lit * (1 - k2), 92 - 38 * k2 + 40 * lit * (1 - k2)); }
        buf[((y / S) | 0) * VW + ((x / S) | 0)] = col;
      }
    }
    // Dec 5 (Pat: the gates kill now, so they should look it): a row of barbs along the free edge
    const ts = Math.round(v.X(tip)), dir = sd < 0 ? 1 : -1, ycT = vYc(v, 1), t0 = Math.round(ycT - vTh(1) * 0.55) - 3, t1 = Math.round(ycT + vTh(1) * 0.45) + C.face + 2;
    for (let y = Math.max(0, t0); y <= Math.min(H - 1, t1); y += S) {
      const ph = ((y + v.k * 5) % 5 + 5) % 5, len = Math.round(VES_TEETH * (ph < 3 ? ph / 3 : (5 - ph) / 2) * (0.6 + 0.4 * c));
      for (let j = 0; j <= len; j++) { const x = ts + dir * j; if (x < 0 || x >= W) continue; buf[((y / S) | 0) * VW + ((x / S) | 0)] = j === len ? vPack(200, 170, 150) : j === 0 ? vPack(60, 14, 26) : ph < 0.5 ? vPack(176, 140, 128) : vPack(120 - j * 8, 70 - j * 6, 70 - j * 6); }   // Dec 5: barbs of bone, not grey plate
    }
  }
  // Dec 5 fix (Pat saw layered backgrounds at the vessel's mouth): the offscreen canvas keeps whatever rows it was last
  // given, so also rewrite the rows it still holds from an earlier frame (or an earlier run) that are clear this time
  const p0 = Math.max(0, Math.min(y0 - 2, VSL.dirty0)), p1 = Math.min(VH, Math.max(y1 + 3, VSL.dirty1));
  VSL.cx2.putImageData(VSL.img, 0, 0, 0, p0, VW, p1 - p0);
  VSL.dirty0 = Math.max(0, y0 - 2); VSL.dirty1 = Math.min(VH, y1 + 3);
  ctx.drawImage(VSL.cv, 0, 0, W, H);
  // a faint warm light far down the vessel, swelling on the beat: depth without anything that competes with bullets
  { const ym = H * 0.42 | 0, ym2 = (ym / S) | 0; if (XRF[ym2] - XLF[ym2] > 40) { ctx.globalAlpha = 0.45 + 0.35 * b; glowDot((XLF[ym2] + XRF[ym2]) / 2, ym, 110, 'rgba(110,26,38,0.3)'); ctx.globalAlpha = 1; } }
  // your ship's shadow on the floor far below: the surest sign of how deep it is
  if (player.alive && state === 'play') {
    const yy = clamp(Math.round(player.y), 0, H), ww = (player.x - 180) / SR[yy] + 180, yS = vRow(UF, aw, aw + UR[yy] - 26), yS2 = (yS / S) | 0;
    if (yS >= 0 && yS < H && XLF[yS2] < XRF[yS2]) { ctx.globalAlpha = 0.45 * clamp(vIn(aw + UF[yS]) * 2, 0, 1); ctx.fillStyle = '#080004'; if (PIX) pxDisc(180 + (ww + 12 - 180) * SF[yS], yS, 11 * SF[yS]); ctx.globalAlpha = 1; }
  }
}

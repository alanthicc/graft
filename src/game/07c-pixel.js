// ---------- pixel mode: baked bullet sprites ----------
// In pixel mode the bullets are drawn once, at 2 pixels per unit, into small canvases: the vector shape is
// painted, then every pixel's alpha is stepped (with a 2x2 dither between steps) and its colour moved to the
// nearest colour of a small palette. Rotated bullets get 16 baked directions. Every draw lands on a whole
// pixel. If a browser can't read pixels back, pixBake returns null and the vector bullets are drawn instead.
const BAYER = [0.125, 0.625, 0.875, 0.375];
const hexRGB = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// cd > 0 dithers colour too, so a soft gradient settles into a checker of two palette steps instead of hard bands
function pixBake(wu, hu, paint, pal, levels, cd) {
  try {
    const c = document.createElement('canvas'), w = Math.ceil(wu * PXS), h = Math.ceil(hu * PXS);
    c.width = w; c.height = h;
    const g = c.getContext('2d'); if (!g || !g.getImageData) return null;
    g.setTransform(PXS, 0, 0, PXS, w / 2, h / 2); paint(g);
    const im = g.getImageData(0, 0, w, h), px = im.data, P = pal.map(hexRGB), L = levels || [0, 1];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, a = px[i + 3] / 255;
      let lo = 0; while (lo < L.length - 2 && a >= L[lo + 1]) lo++;
      const f = (a - L[lo]) / ((L[lo + 1] - L[lo]) || 1), q = f > BAYER[(y & 1) * 2 + (x & 1)] ? L[lo + 1] : L[lo];
      if (q <= 0) { px[i + 3] = 0; continue; }
      const dd = cd ? (BAYER[(y & 1) * 2 + (x & 1)] - 0.5) * cd : 0, r = px[i] / a + dd, gg = px[i + 1] / a + dd, b = px[i + 2] / a + dd; let best = 0, bd = 1e9;
      for (let k = 0; k < P.length; k++) { const d = (r - P[k][0]) ** 2 + (gg - P[k][1]) ** 2 + (b - P[k][2]) ** 2; if (d < bd) { bd = d; best = k; } }
      px[i] = P[best][0]; px[i + 1] = P[best][1]; px[i + 2] = P[best][2]; px[i + 3] = Math.round(q * 255);
    }
    g.putImageData(im, 0, 0);
    return c;
  } catch (e) { return null; }
}
// draw a baked sprite centred on (x, y) with its top-left on a whole pixel
function pixDraw(c, x, y) {
  ctx.drawImage(c, Math.round(x * PXS - c.width / 2) / PXS, Math.round(y * PXS - c.height / 2) / PXS, c.width / PXS, c.height / PXS);
}
// v54: a sprite drawn at k times its size (Pat: the sower's orange pod a smidgen smaller)
function pixDrawK(c, x, y, k) { const w = c.width * k, h = c.height * k; ctx.drawImage(c, Math.round(x * PXS - w / 2) / PXS, Math.round(y * PXS - h / 2) / PXS, w / PXS, h / PXS); }
const dir16 = (vx, vy) => ((Math.round(Math.atan2(vy, vx) / (TAU / 16)) % 16) + 16) % 16;
const PB = { ok: null };
// v35: the hand-pixelled bullet sheet (tools/art/fx/bullets.py). Falls back to the baked vector shapes if it's missing.
let PBA = null;
const pbArt = () => PBA ?? (artOk('pb_seed_3') && artOk('pb_thorn15_1') && artOk('pb_shot_1') ? (PBA = true) : false);
function pixBullets() {
  if (PB.ok !== null) return PB.ok;
  PB.ok = false;
  if (!PIX) return false;
  const seedPal = ['#ffc6dd', '#fff0f6', '#e98ab4', '#3a0a22'], thornPal = ['#d4202f', '#1e0004', '#ffd0d4', '#8e0f1c'];
  // seed cells: an additive halo, then the body with a bright rim and a lit upper-left
  PB.seedHalo = pixBake(16, 16, g => { const rg = g.createRadialGradient(0, 0, 3, 0, 0, 7); rg.addColorStop(0, 'rgba(255,110,170,0.55)'); rg.addColorStop(1, 'rgba(255,110,170,0)'); g.fillStyle = rg; g.fillRect(-8, -8, 16, 16); }, ['#ff6eaa', '#c8407e'], [0, 0.18, 0.4]);
  // every seed carries a dark rim so it reads against light and dark ground alike
  PB.seedBody = pixBake(9, 9, g => {
    g.fillStyle = '#3a0a22'; g.beginPath(); g.arc(0, 0, 4.2, 0, TAU); g.fill();
    g.fillStyle = '#e98ab4'; g.beginPath(); g.arc(0, 0, 3.4, 0, TAU); g.fill();
    g.fillStyle = '#ffc6dd'; g.beginPath(); g.arc(-0.35, -0.35, 2.75, 0, TAU); g.fill();
    g.fillStyle = '#fff0f6'; g.beginPath(); g.arc(-1.2, -1.2, 0.9, 0, TAU); g.fill();
  }, seedPal);
  // fast seeds are grains drawn out along their flight; slow and waiting seeds are big soft pods
  PB.rice = [];
  for (let d = 0; d < 8; d++) {
    const a = d * Math.PI / 8;
    PB.rice.push(pixBake(15, 15, g => {
      g.rotate(a);
      g.fillStyle = '#3a0a22'; g.beginPath(); g.ellipse(0, 0, 6.6, 3.2, 0, 0, TAU); g.fill();
      g.fillStyle = '#e98ab4'; g.beginPath(); g.ellipse(0, 0, 5.6, 2.3, 0, 0, TAU); g.fill();
      g.fillStyle = '#fff0f6'; g.beginPath(); g.ellipse(0.6, 0, 3.6, 0.9, 0, 0, TAU); g.fill();
    }, seedPal));
  }
  PB.orb = pixBake(13, 13, g => {
    g.fillStyle = '#3a0a22'; g.beginPath(); g.arc(0, 0, 5.8, 0, TAU); g.fill();
    g.fillStyle = '#c45a8e'; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill();
    g.fillStyle = '#e98ab4'; g.beginPath(); g.arc(-0.4, -0.4, 4.1, 0, TAU); g.fill();
    g.fillStyle = '#ffc6dd'; g.beginPath(); g.arc(-0.9, -0.9, 2.6, 0, TAU); g.fill();
    g.fillStyle = '#fff0f6'; g.beginPath(); g.arc(-1.8, -1.8, 1, 0, TAU); g.fill();
  }, ['#3a0a22', '#c45a8e', '#e98ab4', '#ffc6dd', '#fff0f6']);
  PB.nucleus = pixBake(3, 3, g => { g.fillStyle = '#b8336e'; g.fillRect(-1.1, -1.1, 2.2, 2.2); }, ['#b8336e']);
  // thorns: barbed red spines in 16 directions, each with its additive red glow baked in a separate sheet
  PB.thorn = []; PB.thornGlow = [];
  for (let d = 0; d < 16; d++) {
    const a = d * TAU / 16, r = 3.2, L = r * 2.8, w = r * 0.75;
    PB.thorn.push(pixBake(22, 22, g => {
      g.rotate(a); g.fillStyle = '#d4202f'; g.strokeStyle = '#1e0004'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(L, 0); g.lineTo(0, -w); g.lineTo(-L * 0.25, -w * 2); g.lineTo(-L * 0.15, -w * 0.6); g.lineTo(-L * 0.7, 0);
      g.lineTo(-L * 0.15, w * 0.6); g.lineTo(-L * 0.25, w * 2); g.lineTo(0, w); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#ffd0d4'; g.fillRect(0, -0.5, L * 0.6, 1);
    }, thornPal));
  }
  PB.thornHalo = pixBake(14, 14, g => { const rg = g.createRadialGradient(0, 0, 2, 0, 0, 6.2); rg.addColorStop(0, 'rgba(255,40,60,0.5)'); rg.addColorStop(1, 'rgba(255,40,60,0)'); g.fillStyle = rg; g.fillRect(-7, -7, 14, 14); }, ['#ff283c', '#a01022'], [0, 0.16, 0.36]);
  // the player's needles, and released shards (green, or amber when ripe) in 16 directions; all additive
  PB.shot = pixBake(7, 17, g => {
    g.fillStyle = 'rgba(90,255,190,0.45)'; g.beginPath(); g.ellipse(0, 0, 2.2, 7, 0, 0, TAU); g.fill();
    g.fillStyle = '#eafff4'; g.beginPath(); g.moveTo(0, -7); g.lineTo(0.9, 3); g.lineTo(-0.9, 3); g.fill();
  }, ['#5affbe', '#eafff4', '#2fa77c'], [0, 0.3, 1]);
  PB.shard = [[], []];
  for (let ripe = 0; ripe < 2; ripe++) for (let d = 0; d < 16; d++) {
    const a = d * TAU / 16;
    PB.shard[ripe].push(pixBake(22, 22, g => {
      g.rotate(a); g.fillStyle = ripe ? 'rgba(255,179,71,0.55)' : 'rgba(184,255,207,0.5)'; g.beginPath(); g.ellipse(-2, 0, 8, 3.2, 0, 0, TAU); g.fill();
      g.fillStyle = '#fffbea'; g.beginPath(); g.ellipse(1, 0, 4, 1.4, 0, 0, TAU); g.fill();
    }, ripe ? ['#ffb347', '#fffbea', '#b8742a'] : ['#b8ffcf', '#fffbea', '#5fae84'], [0, 0.3, 1]));
  }
  const all = [PB.seedHalo, PB.seedBody, PB.orb, ...PB.rice, PB.nucleus, PB.thornHalo, PB.shot, ...PB.thorn, ...PB.shard[0], ...PB.shard[1]];
  PB.ok = all.every(Boolean);
  return PB.ok;
}

// ---------- pixel mode: discs, rings and glows ----------
// Soft round shapes are drawn on the device pixel grid: discs and rings row by row with fillRect, glows as baked
// sprites with stepped, dithered falloff. Each maps its centre through the current transform first, so they
// stay on whole pixels inside translated, scaled or rotated drawing too. Alphas are stepped to eighths.
const qa = (a) => Math.round(clamp(a, 0, 1) * 8) / 8;
function devPt(x, y) { const m = ctx.getTransform && ctx.getTransform(); if (!m || m.a === undefined) return [x * PXS, y * PXS, PXS]; return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, Math.hypot(m.a, m.b)]; }
function rowSpans(R, inner, fn) {
  const n = Math.ceil(R);
  for (let dy = -n; dy < n; dy++) {
    const yy = dy + 0.5, o = R * R - yy * yy; if (o <= 0) continue;
    const ho = Math.round(Math.sqrt(o)); if (ho <= 0) continue;
    const ii = inner > 0 && inner * inner - yy * yy > 0 ? Math.round(Math.sqrt(inner * inner - yy * yy)) : 0;
    if (ii > 0) { fn(dy, -ho, ho - ii); fn(dy, ii, ho - ii); } else fn(dy, -ho, ho * 2);
  }
}
// a filled disc (or a ring of width w when w > 0) in the current fillStyle
// Dec 3 (Pat: "sluggish and stutters on my phone"): a disc used to be one fillRect per pixel row, so a busy frame
// sent tens of thousands of them. Small and mid discs are now baked once per size and colour (opaque, the colour's
// own alpha moved onto globalAlpha) and stamped with one drawImage on the same whole pixels; the size steps are
// finer than a pixel of the shape. Big discs (rare, and often growing every frame) still go row by row.
const DISCS = new Map();
// a solid colour as [key, alpha], or null for a gradient, pattern or anything unparsed
function solidCol(fs) {
  if (typeof fs !== 'string') return null;
  if (fs[0] === '#') return fs.length === 7 || fs.length === 4 ? [fs, 1] : null;
  const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(fs);
  return m ? ['rgb(' + m[1] + ',' + m[2] + ',' + m[3] + ')', m[4] === undefined ? 1 : +m[4]] : null;
}
function spriteCache(map, key, w, h, paint) {
  let c = map.get(key);
  if (c === undefined) {
    c = null;
    try { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); if (g && g.fillRect) { paint(g); c = cv; } } catch (e) { c = null; }
    if (map.size > 1500) map.clear();
    map.set(key, c);
  }
  return c;
}
function pxDisc(x, y, r, w) {
  if (PX_ART) return pxDiscArt(x, y, r, w);
  const [dx, dy, s] = devPt(x, y), R = Math.max(0.6, r * s), cx = Math.round(dx), cy = Math.round(dy);
  const a0 = ctx.globalAlpha;
  const sc = R <= 44 && solidCol(ctx.fillStyle);
  if (sc) {
    const Rq = R < 8 ? Math.round(R * 8) / 8 : R < 20 ? Math.round(R * 4) / 4 : Math.round(R * 2) / 2;
    const inner = w > 0 ? Math.max(0, Rq - Math.max(1, Math.round(w * s * 4) / 4)) : 0, n = Math.ceil(Rq);
    const c = spriteCache(DISCS, Rq + '|' + inner + '|' + sc[0], n * 2, n * 2, g => { g.fillStyle = sc[0]; rowSpans(Rq, inner, (yy, x0, len) => g.fillRect(n + x0, n + yy, len, 1)); });
    if (c) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = qa(a0) * sc[1];
      ctx.drawImage(c, cx - n, cy - n);
      ctx.restore(); ctx.globalAlpha = a0;
      return;
    }
  }
  ctx.globalAlpha = qa(a0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  rowSpans(R, w > 0 ? Math.max(0, R - Math.max(1, w * s)) : 0, (yy, x0, len) => ctx.fillRect(cx + x0, cy + yy, len, 1));
  ctx.restore(); ctx.globalAlpha = a0;
}
// pxDisc on the art grid: the same disc, worked out in art pixels and drawn PXS device px to the pixel
function pxDiscArt(x, y, r, w) {
  const [dx, dy, s0] = devPt(x, y), q = Math.max(1, Math.round(s0)), s = s0 / q, R = Math.max(0.5, r * s), cx = Math.round(dx / q), cy = Math.round(dy / q);
  const a0 = ctx.globalAlpha; ctx.globalAlpha = qa(a0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (R < 0.8) ctx.fillRect(cx * q, cy * q, q, q);
  else rowSpans(R, w > 0 ? Math.max(0, R - Math.max(1, w * s)) : 0, (yy, x0, len) => ctx.fillRect((cx + x0) * q, (cy + yy) * q, len * q, q));
  ctx.restore(); ctx.globalAlpha = a0;
}
const GLOWS = new Map();
function parseRGBA(s) { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return [255, 255, 255, 1]; const p = m[1].split(',').map(Number); return [p[0] | 0, p[1] | 0, p[2] | 0, p[3] === undefined ? 1 : p[3]]; }
const toHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('');
// a glow of radius r in colour rgba, drawn additively; returns false if it couldn't be baked
function pxGlow(x, y, r, rgba) {
  const [cr, cg, cb, ca] = parseRGBA(rgba), [dx, dy, s] = devPt(x, y), R = Math.max(2, Math.round(r * s));
  const key = cr + ',' + cg + ',' + cb + ',' + R;
  let c = GLOWS.get(key);
  if (c === undefined) {
    const hex = toHex(cr, cg, cb);
    c = pixBake(R * 2 / PXS, R * 2 / PXS, g => { const rg = g.createRadialGradient(0, 0, 0, 0, 0, R / PXS); rg.addColorStop(0, 'rgba(' + cr + ',' + cg + ',' + cb + ',1)'); rg.addColorStop(0.45, 'rgba(' + cr + ',' + cg + ',' + cb + ',0.42)'); rg.addColorStop(1, 'rgba(' + cr + ',' + cg + ',' + cb + ',0)'); g.fillStyle = rg; g.fillRect(-R, -R, R * 2, R * 2); }, [hex], [0, 0.14, 0.32, 0.58, 1]);
    if (GLOWS.size > 400) GLOWS.clear();
    GLOWS.set(key, c);
  }
  if (!c) return false;
  const a0 = ctx.globalAlpha, op = ctx.globalCompositeOperation;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = qa(a0 * ca);
  ctx.drawImage(c, Math.round(dx - c.width / 2), Math.round(dy - c.height / 2));
  ctx.restore(); ctx.globalAlpha = a0; ctx.globalCompositeOperation = op;
  return true;
}
// a line of square pixels from (x0,y0) to (x1,y1), w pixels wide, in the current fillStyle
// PX_ART (Dec 6, art step 2): while true, pxLine / pxDisc step in whole art pixels (PXS device px) instead of device
// pixels, so a line drawn in a piece of art sits on the same grid as the sprites (style guide rule 1)
let PX_ART = false;
function pxLine(x0, y0, x1, y1, w) {
  let [ax, ay, s] = devPt(x0, y0), [bx, by] = devPt(x1, y1);
  const q = PX_ART ? Math.max(1, Math.round(s)) : 1; ax /= q; ay /= q; bx /= q; by /= q;
  const n = Math.max(1, Math.round(Math.max(Math.abs(bx - ax), Math.abs(by - ay)))), ww = Math.max(1, Math.round((w || 1) * s / q));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (PX_ART) ctx.globalAlpha = qa(ctx.globalAlpha);
  // runs of pixels that share a column (steep lines) or a row (shallow lines) become one rect
  const steep = Math.abs(by - ay) >= Math.abs(bx - ax);
  let rx = null, ry = null, run = 0;
  const flush = () => { if (run) ctx.fillRect(rx * q, ry * q, (steep ? ww : run) * q, (steep ? run : ww) * q); run = 0; };
  for (let i = 0; i <= n; i++) {
    const px = Math.round(ax + (bx - ax) * i / n - ww / 2), py = Math.round(ay + (by - ay) * i / n - ww / 2);
    if (run && (steep ? px === rx && py === ry + run : py === ry && px === rx + run)) { run++; continue; }
    if (run && (steep ? px === rx && py === ry - 1 : py === ry && px === rx - 1)) { if (steep) ry = py; else rx = px; run++; continue; }
    flush(); rx = px; ry = py; run = 1;
  }
  flush();
  ctx.restore();
}
// an arc of square pixels, w wide, from angle a0 to a1
function pxArc(x, y, r, a0, a1, w) {
  const [cx, cy, s] = devPt(x, y), R = r * s, ww = Math.max(1, Math.round((w || 1) * s)), n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * R));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  let lx = null, ly = null;
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, px = Math.round(cx + Math.cos(a) * R - ww / 2), py = Math.round(cy + Math.sin(a) * R - ww / 2); if (px === lx && py === ly) continue; ctx.fillRect(px, py, ww, ww); lx = px; ly = py; }
  ctx.restore();
}

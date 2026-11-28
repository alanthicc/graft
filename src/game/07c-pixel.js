// ---------- pixel mode: baked bullet sprites ----------
// In pixel mode the bullets are drawn once, at 2 pixels per unit, into small canvases: the vector shape is
// painted, then every pixel's alpha is stepped (with a 2x2 dither between steps) and its colour moved to the
// nearest colour of a small palette. Rotated bullets get 16 baked directions. Every draw lands on a whole
// pixel. If a browser can't read pixels back, pixBake returns null and the vector bullets are drawn instead.
const BAYER = [0.125, 0.625, 0.875, 0.375];
const hexRGB = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function pixBake(wu, hu, paint, pal, levels) {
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
      const r = px[i] / a, gg = px[i + 1] / a, b = px[i + 2] / a; let best = 0, bd = 1e9;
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
const dir16 = (vx, vy) => ((Math.round(Math.atan2(vy, vx) / (TAU / 16)) % 16) + 16) % 16;
const PB = { ok: null };
function pixBullets() {
  if (PB.ok !== null) return PB.ok;
  PB.ok = false;
  if (!PIX) return false;
  const seedPal = ['#ffc6dd', '#fff0f6', '#e98ab4'], thornPal = ['#d4202f', '#1e0004', '#ffd0d4', '#8e0f1c'];
  // seed cells: an additive halo, then the body with a bright rim and a lit upper-left
  PB.seedHalo = pixBake(16, 16, g => { const rg = g.createRadialGradient(0, 0, 3, 0, 0, 7); rg.addColorStop(0, 'rgba(255,110,170,0.55)'); rg.addColorStop(1, 'rgba(255,110,170,0)'); g.fillStyle = rg; g.fillRect(-8, -8, 16, 16); }, ['#ff6eaa', '#c8407e'], [0, 0.18, 0.4]);
  PB.seedBody = pixBake(9, 9, g => {
    g.fillStyle = '#e98ab4'; g.beginPath(); g.arc(0, 0, 3.4, 0, TAU); g.fill();
    g.fillStyle = '#ffc6dd'; g.beginPath(); g.arc(-0.35, -0.35, 2.75, 0, TAU); g.fill();
    g.fillStyle = '#fff0f6'; g.beginPath(); g.arc(-1.2, -1.2, 0.9, 0, TAU); g.fill();
  }, seedPal);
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
  const all = [PB.seedHalo, PB.seedBody, PB.nucleus, PB.thornHalo, PB.shot, ...PB.thorn, ...PB.shard[0], ...PB.shard[1]];
  PB.ok = all.every(Boolean);
  return PB.ok;
}

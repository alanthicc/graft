// ---------- art slots ----------
// Sprites (art/pixel or art/sprites, see tools/build.mjs) are baked into the build as ART_SRC / ART_DIM.
// spr() draws one centred on (x, y) in game units and returns false while it is missing or still loading,
// so every draw function keeps its code-drawn version as the fallback. ?art=0 forces the fallback.
const SPR = {};
const ART_OFF = (() => { try { return /[?&]art=0\b/.test(location.search || ''); } catch (e) { return false; } })();
function whiteOf(im) {
  try {
    const c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
    return c;
  } catch (e) { return null; }
}
function loadArt() {
  if (ART_OFF || typeof Image === 'undefined' || typeof ART_SRC === 'undefined') return;
  for (const k in ART_SRC) {
    const im = new Image(), s = { im, w: ART_DIM[k].w, h: ART_DIM[k].h, ok: false, white: null };
    im.onload = () => { s.ok = true; s.white = whiteOf(im); };
    im.src = ART_SRC[k]; SPR[k] = s;
  }
}
const artOk = (k) => !ART_OFF && !!SPR[k] && SPR[k].ok;
// ART_DIM px/py (game units) is the offset from the image centre to the sprite's pivot, which lands on (x, y);
// oy then pushes the sprite out along its own y axis (petals on a ring)
function spr(k, x, y, sc, rot, oy) {
  if (!artOk(k)) return false;
  const s = SPR[k], d = ART_DIM[k]; let w = s.w * sc, h = s.h * sc;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
  // pixel mode, unrotated: size the sprite to whole screen pixels so a pulse grows it a pixel at a time
  const m = PIX && !rot && ctx.getTransform ? ctx.getTransform() : null;
  if (m && m.a > 0 && m.d > 0 && !m.b && !m.c) { w = Math.max(1, Math.round(w * m.a)) / m.a; h = Math.max(1, Math.round(h * m.d)) / m.d; }
  const x0 = -w / 2 - (d.px || 0) * sc, y0 = (oy || 0) - h / 2 - (d.py || 0) * sc;
  if (PIX && !rot) snapPx(x0, y0);
  ctx.drawImage(s.im, x0, y0, w, h);
  if (FL && s.white) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.85; ctx.drawImage(s.white, x0, y0, w, h); }
  ctx.restore();
  return true;
}
// pixel mode: move the current origin onto a whole screen pixel (only when nothing is rotated or flipped
// oddly), so an unrotated sprite's pixels line up 1:1 with the canvas instead of smearing across two
function snapPx(x0, y0) {
  const m = ctx.getTransform && ctx.getTransform(); if (!m || m.b || m.c || !(m.a > 0) || !(m.d > 0)) return;
  const ex = m.e + x0 * m.a, ey = m.f + y0 * m.d;
  ctx.translate((Math.round(ex) - ex) / m.a, (Math.round(ey) - ey) / m.d);
}
// an additive glow layer (NAME_glow.png) at the given strength, so veins, eyes and engines can pulse
function sprGlow(k, x, y, sc, rot, a, oy) {
  if (!artOk(k) || !(a > 0)) return false;
  const s = SPR[k], d = ART_DIM[k], w = s.w * sc, h = s.h * sc;
  if (oy) { x -= Math.sin(rot || 0) * oy; y += Math.cos(rot || 0) * oy; }
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
  if (PIX && !rot) snapPx(-w / 2 - (d.px || 0) * sc, -h / 2 - (d.py || 0) * sc);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= Math.min(1, a);
  ctx.drawImage(s.im, -w / 2 - (d.px || 0) * sc, -h / 2 - (d.py || 0) * sc, w, h);
  if (a > 1) { ctx.globalAlpha = Math.min(1, a - 1); ctx.drawImage(s.im, -w / 2 - (d.px || 0) * sc, -h / 2 - (d.py || 0) * sc, w, h); }
  ctx.restore();
  return true;
}
loadArt();

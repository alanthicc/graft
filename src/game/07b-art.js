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
// v40: a flat-colour copy of a sprite for the full-graft outline; the copy remembers its source and colour so the
// scene renderer (tools/render) can paint it too
function tintOf(im, col) {
  try {
    const c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    c._tintOf = im; c._tint = col; return c;
  } catch (e) { return null; }
}
// v40 outline mode: while SIL is set, spr() draws its sprite as a flat-colour silhouette stamped round in a ring
// (SIL.rings: [radius in game units, alpha, composite]) instead of the sprite itself. Drawn under the real sprites,
// only the rim shows, so it reads as a glowing outline. SIL.base is the canvas scale of one game unit.
let SIL = null;
// v34 heartbeat: every steel sprite's flesh (cores, veins, graft strips) steps one or two shades up its ramp on a
// shared lub-dub, from recoloured copies made the first time each sprite pulses. Backdrops and plates don't beat.
const FLESH_RAMP = ['1e070c', '3a0d16', '5a1420', '7d1b2b', 'b3243a', 'ff5a6e', 'ffb0b8'].map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)));
function pulseOf(im, k) {
  if (!/^st_/.test(k) || /^st_(bg_|plate|fg_)/.test(k)) return false;
  try {
    const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, out = [];
    const c0 = document.createElement('canvas'); c0.width = w; c0.height = h; const x0 = c0.getContext('2d'); x0.drawImage(im, 0, 0);
    const src = x0.getImageData(0, 0, w, h), d = src.data, lv = new Int8Array(w * h).fill(-1); let any = false;
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      if (!d[i + 3]) continue;
      for (let j = 0; j < FLESH_RAMP.length; j++) { const f = FLESH_RAMP[j]; if (d[i] === f[0] && d[i + 1] === f[1] && d[i + 2] === f[2]) { lv[p] = j; any = true; break; } }
    }
    if (!any) return false;
    for (const sh of [1, 2]) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), o = x.createImageData(w, h), e = o.data;
      e.set(d);
      for (let p = 0; p < lv.length; p++) if (lv[p] >= 0) { const f = FLESH_RAMP[Math.min(FLESH_RAMP.length - 1, lv[p] + sh)]; e[p * 4] = f[0]; e[p * 4 + 1] = f[1]; e[p * 4 + 2] = f[2]; }
      x.putImageData(o, 0, 0); out.push(c);
    }
    return out;
  } catch (e) { return false; }
}
function beatLvl() {
  if (RM) return 0;
  const p = ((typeof t === 'number' ? t : 0) * 1.05) % 1;
  return p < 0.06 ? 1 : p < 0.14 ? 2 : p < 0.2 ? 1 : p < 0.26 ? 0 : p < 0.31 ? 1 : p < 0.38 ? 2 : p < 0.46 ? 1 : 0;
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
// Dec 2 (Pat): the ship's skin (Options, SHIP SKIN). GROWN swaps every st_ sprite that has a grown twin (sb_ ...:
// the jet, its roll frames and glow, and the graft plates) for that twin when it is drawn. The stage infection
// variants of the jet all draw the one grown jet. tools/art/fx/lancer/bio_skin.py makes the twins.
const SKINS = ['MACHINED', 'GROWN'];
// Dec 3 (Pat): the skin option is off for now while he thinks on it, so every ship is machined; the grown art stays.
let SKIN = 0;
const SKIN_K = {};
// Dec 2 (Pat): the ship (Options, SHIP). Each ship grows its own armour shape from the ship sketches: its plates are
// twins of the old Lancer's st_lp... plates (and their mutated and rival twins) under its own prefix, placed by its
// own plate data. LANCER is the new VL Lancer (sv_, LP_V, tools/art/fx/lancer/vl.py), GULL the gull arrowhead (sg_,
// LP_G, gull.py), OLD LANCER the fan-blade switchblade (st_, LP_L), kept for comparison.
// Dec 3 (Pat): the old Lancer is out of Options; its art and code stay (OLD_LANCER) in case it comes back.
// Dec 3 (Pat): the Halo (sh_, LP_H, halo.py), my own design: arcs round the jet that fold into a T, with the lock-on gun.
// Dec 6 (Pat): the Lancer rebuilt the Spire way (sv_, LP_V, tools/art/lancer/lancer.py): Pat's two Gemini Lancers
// grafted (picture 2's body, picture 1's blades as wings) over his Gemini jet (sv_ship), cores in scale with the
// other ships. In Focus the blades slide into their holsters and the prongs close over the nose, as the old Lancer did.
// Dec 6 (Pat): the Halo rebuilt the Spire way (sh_, LP_H, tools/art/halo/halo.py): Pat's Gemini shell and violet jet
// (sh_ship). In Focus the pods slide in, the wings ride forward and the blade tips join in a ring with a violet sight.
// Dec 5 (Pat): the Mantis (sm_, LP_M, tools/art/mantis/mantis.py) rebuilt the Spire way: Pat's Horns B shell and his
// pronged jet (sm_ship) with its wings flipped forward. In Focus the blades slide forward to the nose vents and lock in
// beside the jet's wings. Its gun is Shears, short range, and its close kills score more (pointBlank). (The Dec 3-4
// Mantis came from tools/art/fx/lancer/mantis.py, whose art this replaces.)
// Dec 4 (Pat): the Spire (sp_, LP_S, tools/art/spire/gemini/spire.py), the first ship from the new process: Pat's
// Gemini shell, jet and drones. A closed shell; in Focus each finished plate flies off as a gun drone (06c7-spire.js).
// Dec 4 (Pat): the Pike (pk_, LP_P, tools/art/pike/pike.py) takes the Gull's place as ship 1, from Pat's Gemini shell
// and his dart jet in bronze. The Gull's art (sg_) and plate data (LP_G, 06c2) stay in case it comes back (Pat: "Maybe
// we will revisit the Gull again some day"); to fly it again, put 'sg' and LP_G back in slot 1.
const SHIPS = ['LANCER', 'PIKE', 'HALO', 'MANTIS', 'SPIRE'], SHIP_PRE = ['sv', 'pk', 'sh', 'sm', 'sp', ''], SHIP_LP = () => [LP_V, LP_P, LP_H, LP_M, LP_S, LP_L];
const OLD_LANCER = 5, PIKE = 1, MANTIS = 3, SPIRE = 4;
// Dec 3 (Pat): each ship focuses at its own speed (a share of full speed). The Gull's spear has to be lined up under
// its target, so it keeps more speed; the Halo's darts aim themselves, so it slows the most, for threading tight gaps.
// The Mantis has to weave in close, so it keeps the Gull's speed.
// The Spire's drones fire straight ahead of it, so it keeps the Lancer's middle speed.
const SHIP_FOCUS = [0.45, 0.55, 0.37, 0.55, 0.45], SHIP_FOCUS_WORD = ['MEDIUM', 'FAST', 'SLOW', 'FAST', 'MEDIUM'];
let SHIP = (() => { const v = parseInt(store('graft.ship'), 10); return v >= 1 && v <= 4 ? v : 0; })();
let SHIP_K = {};
function setShip(v) { SHIP = v; LP = SHIP_LP()[SHIP]; SHIP_K = {}; hiShip = v === OLD_LANCER ? 0 : v; loadHi(); }
setShip(SHIP);
function shipPlateKey(k) {
  if (k.charCodeAt(0) !== 115 || k.charCodeAt(1) !== 116 || k.charCodeAt(3) !== 108 || k.charCodeAt(4) !== 112) return k;
  let r = SHIP_K[k];
  if (r === undefined) { const b = SHIP_PRE[SHIP] + k.slice(2); r = SHIP_K[k] = SHIP_PRE[SHIP] && typeof ART_SRC !== 'undefined' && ART_SRC[b] ? b : k; }
  return r;
}
function skinKey(k) {
  if (!SKIN || k.charCodeAt(0) !== 115 || k.charCodeAt(1) !== 116) return k;
  let r = SKIN_K[k];
  if (r === undefined) { const b = 'sb' + k.slice(2); r = SKIN_K[k] = typeof ART_SRC !== 'undefined' && ART_SRC[b] ? b : k; }
  return r;
}
// ART_DIM px/py (game units) is the offset from the image centre to the sprite's pivot, which lands on (x, y);
// oy then pushes the sprite out along its own y axis (petals on a ring)
function spr(k, x, y, sc, rot, oy) {
  if (SHIP !== OLD_LANCER) { const g = shipPlateKey(k); if (g !== k) k = g; else if (SKIN) k = skinKey(k); } else if (SKIN) k = skinKey(k);
  if (!artOk(k)) return false;
  const s = SPR[k], d = ART_DIM[k]; let w = s.w * sc, h = s.h * sc;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
  // pixel mode, unrotated: size the sprite to whole screen pixels so a pulse grows it a pixel at a time
  const m = PIX && !rot && ctx.getTransform ? ctx.getTransform() : null;
  if (m && m.a > 0 && m.d > 0 && !m.b && !m.c) { w = Math.max(1, Math.round(w * m.a)) / m.a; h = Math.max(1, Math.round(h * m.d)) / m.d; }
  const x0 = -w / 2 - (d.px || 0) * sc, y0 = (oy || 0) - h / 2 - (d.py || 0) * sc;
  if (PIX && !rot) snapPx(x0, y0);
  if (SIL) {
    const T = s.tint || (s.tint = {}); if (!(SIL.col in T)) T[SIL.col] = tintOf(s.im, SIL.col);
    const tc = T[SIL.col];
    if (tc) {
      const mm = ctx.getTransform(), kx = Math.hypot(mm.a, mm.b) / SIL.base || 1, ky = Math.hypot(mm.c, mm.d) / SIL.base || 1, ga = ctx.globalAlpha;
      for (const [rad, al, comp] of SIL.rings) {
        ctx.globalCompositeOperation = comp; ctx.globalAlpha = ga * al;
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ctx.drawImage(tc, x0 + Math.cos(a) * rad / kx, y0 + Math.sin(a) * rad / ky, w, h); }
      }
    }
    ctx.restore(); return true;
  }
  let img = s.im; const L = s.pulse === false ? 0 : beatLvl();
  if (L) { if (s.pulse === undefined) s.pulse = pulseOf(s.im, k); if (s.pulse) img = s.pulse[L - 1]; }
  ctx.drawImage(img, x0, y0, w, h);
  if (typeof FL === 'string') {   // Dec 2: a flash in a colour (a plate struck red)
    const T = s.tint || (s.tint = {}); if (!(FL in T)) T[FL] = tintOf(s.im, FL);
    if (T[FL]) { ctx.globalAlpha *= 0.8; ctx.drawImage(T[FL], x0, y0, w, h); }
  } else if (FL && s.white) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.85; ctx.drawImage(s.white, x0, y0, w, h); }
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
  if (SHIP !== OLD_LANCER) { const g = shipPlateKey(k); if (g !== k) k = g; else if (SKIN) k = skinKey(k); } else if (SKIN) k = skinKey(k);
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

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
    c._tintOf = im; c._tint = '#ffffff'; return c;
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
// Dec 7, hit feedback art step: a struck enemy lights up on its own shared ramps instead of turning into a white
// silhouette. Every pixel moves up the shared ramp it is nearest to (gunmetal and steel count as one grey ramp), a fifth of
// the way to white for each level, at least one step (liftStep);
// the ink outline and the deepest shades stay put, so the enemy keeps its shape, its shading and its edge. The old
// white fill was brighter than the enemy bullets (Pat's rule: bullets are always the brightest thing), and a boss under
// steady fire stayed white for up to 8 seconds. Ramps: tools/art/onramps.py FAM, the 12-step families (Dec 7), without the
// sky-only dusk and slate dusk, and without flesh's wet highlight (so the bullet pink above it lifts to the pale pink).
const LIFT_RAMPS = '0b0d10 121519 14171c 1e2229 1f242b 2a2f38 2c323b 3a414d 3e4652 4a5361 5a6370 626d7b 7f8a98 9ea8b5 b9c2cc e8edf2|1e070c 2e070e 3a0d16 4a101a 5a1420 691b28 7d1b2b 981f31 b3243a c7414f ff5a6e ffb0b8|07050f 0c0818 100b20 1a1132 221640 2c1c54 44297e 6440ac 7955c1 8f6ad6 a98de5 c4b0f4|060816 0c0e24 121735 18204a 1f2c60 263a7a 314b94 3c5cae 4867b8 5473c3 607ecd 6c8ad8|0f2f3a 153c4a 1b4a5a 256479 2f7f99 3792b0 3fa6c7 60c4e3 6fd3f1 7fe3ff bef0ff f4fbff|2a1404 3f1e06 552808 6f350a 8a420c a75610 b56012 c46a14 db821f f29a2a ffc865 fff0c8|2c0f12 4e1514 7a1e18 a8291a e04a16 fa6a1e ff8c26 ffaa38 ffcc6e ffe2a8 fff6dc fffef8|140e12 1b1419 221a20 2b2229 342a32 3f343c 443941 4a3e46 50444c 564a53 5c5059 625660|161406 221f09 2e2a0c 403a11 524a16 665c1c 7a6e22 91842b a99a34 bfaf46 d6c458 f4ea9c|0a1624 0e2032 132a40 193753 1f4566 27577d 2f6a94 3f80ab 4f96c2 5fa2cb 6eaed4 8cc6e6|281806 372608 46340a 57430f 685214 7f6920 96802c ad9956 c4b27c d4c493 e4d6aa f6eece|0e140a 18200c 222c0e 2c3c14 3a4e1a 526a24 6a822e 7c923a 96aa4e a8b959 bac864 d8e08c|403e2c 504e37 59563b 625f40 74704a 868259 98946e aaa682 bcb997 c6c39f d0cda7 e2dfb0|141b2c 1c263e 243150 2f3f62 3a4d74 4a608a 5a74a0 728db6 8aa6cc 9bb4d6 acc3e0 cfe0f4|090406 140809 200c0b 2e110d 3e1710 521e13 5e2215 6a2716 762d18 83321b 8f381d 9c3e1f'.split('|').map(r => r.split(' ').map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))));
// up its ramp to the step nearest a brighter target: a fifth of the way to white for a boss or a part (level 1), half
// the way for anything smaller (level 2), and at least one step.
// Brightness is the strongest channel, so a deep red climbs as gently as a grey (by luminance a red ramp's darks sit so
// low that a fifth of the way to white jumped them to scarlet). A colour that is on no ramp (dd: its distance to the
// nearest step) is lightened toward white by the same amount instead, so it keeps its hue (a lime eye stays lime).
function liftStep(ch, j, r, g, b, sh, dd) {
  const V = (c) => Math.max(c[0], c[1], c[2]), v = Math.max(r, g, b), u = sh > 1 ? 0.5 : 0.2, aim = v + (255 - v) * u;
  if (dd > 1600) { return [r, g, b].map(n => Math.round(n + (255 - n) * u)); }
  let k = Math.min(ch.length - 1, j + 1);
  for (let i = k; i < ch.length; i++) if (Math.abs(V(ch[i]) - aim) < Math.abs(V(ch[k]) - aim)) k = i;
  return ch[k];
}
// the same lift for one colour (drawn shapes on an enemy: veins, slime, cores), so the whole enemy lights alike
const LIFT_HEX = new Map();
function liftHex(c, sh) {
  const key = c + '|' + sh; let v = LIFT_HEX.get(key); if (v !== undefined) return v;
  const m = /^#([0-9a-f]{6})$/i.exec(c), q = /rgba?\(([^)]+)\)/.exec(c);
  let r, g, b, a = '';
  if (m) { r = parseInt(m[1].slice(0, 2), 16); g = parseInt(m[1].slice(2, 4), 16); b = parseInt(m[1].slice(4, 6), 16); }
  else if (q) { const p = q[1].split(',').map(Number); [r, g, b] = p; if (p[3] !== undefined) a = p[3]; }
  else { LIFT_HEX.set(key, c); return c; }
  if (0.3 * r + 0.59 * g + 0.11 * b < 24) v = c;
  else {
    let best = 1e9, ch = null, j = 0;
    for (const ramp of LIFT_RAMPS) for (let k = 0; k < ramp.length; k++) { const f = ramp[k], dd = (r - f[0]) ** 2 + (g - f[1]) ** 2 + (b - f[2]) ** 2; if (dd < best) { best = dd; ch = ramp; j = k; } }
    const f = liftStep(ch, j, r, g, b, sh, best);
    v = a === '' ? '#' + f.map(n => n.toString(16).padStart(2, '0')).join('') : 'rgba(' + f.join(',') + ',' + a + ')';
  }
  LIFT_HEX.set(key, v); return v;
}
function liftOf(im, sh) {
  try {
    const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const o = x.getImageData(0, 0, w, h), d = o.data, memo = new Map();
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (0.3 * r + 0.59 * g + 0.11 * b < 24) continue;   // ink and the deepest shade keep the edge
      const key = (r << 16) | (g << 8) | b; let to = memo.get(key);
      if (to === undefined) {
        let best = 1e9, ch = null, j = 0;
        for (const ramp of LIFT_RAMPS) for (let k = 0; k < ramp.length; k++) { const f = ramp[k], dd = (r - f[0]) ** 2 + (g - f[1]) ** 2 + (b - f[2]) ** 2; if (dd < best) { best = dd; ch = ramp; j = k; } }
        to = liftStep(ch, j, r, g, b, sh, best); memo.set(key, to);
      }
      d[i] = to[0]; d[i + 1] = to[1]; d[i + 2] = to[2];
    }
    x.putImageData(o, 0, 0); return c;
  } catch (e) { return null; }
}
const FLESH_RAMP = ['1e070c', '3a0d16', '5a1420', '7d1b2b', 'b3243a', 'ff5a6e', 'ffb0b8'].map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)));
function pulseOf(im, k) {
  // Dec 7 (Pat, twice: the Stage 2 sac pieces "are still flashing"): dead flesh has no heartbeat. The torn sac scraps
  // and the Broodline's wreck lit their flesh up on every beat like the living enemies, which read as flashing.
  if (!/^st_/.test(k) || /^st_(bg_|plate|fg_|m3_drift|bl_wreck)/.test(k)) return false;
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
// Dec 7 (one enemy look per stage): a Stage 1 jet another stage borrows wears that stage's colour skin, KEY_stN
// (and KEY_stN_glow), made by tools/art/stage_skin.py. Stage 2: the Matriarch's chitin, bone trim, red eyes.
// Stage 3: the sun catchers: the fleet's blue lights turn to the sun's fire.
// Stage 4: inside the body: the First Graft's grey steel, olive trim and bile lights (colours only for now).
// Stage 5: the mind crystals: blue-violet crystal plate and the Root's violet glow, the lens with a red graft eye.
const STAGE_SKIN = { 2: {}, 3: {}, 4: {}, 5: {} };
function stageSkin(k) {
  if (k.charCodeAt(0) !== 115 || k.charCodeAt(1) !== 116) return k;
  const C = STAGE_SKIN[stageN]; let r = C[k];
  if (r === undefined) { const b = k.endsWith('_glow') ? k.slice(0, -5) + '_st' + stageN + '_glow' : k + '_st' + stageN; r = C[k] = typeof ART_SRC !== 'undefined' && ART_SRC[b] ? b : k; }
  return r;
}
// ART_DIM px/py (game units) is the offset from the image centre to the sprite's pivot, which lands on (x, y);
// oy then pushes the sprite out along its own y axis (petals on a ring)
function spr(k, x, y, sc, rot, oy) {
  if (SHIP !== OLD_LANCER) { const g = shipPlateKey(k); if (g !== k) k = g; else if (SKIN) k = skinKey(k); } else if (SKIN) k = skinKey(k);
  if (STAGE_SKIN[stageN]) k = stageSkin(k);
  if (!artOk(k)) return false;
  const s = SPR[k], d = ART_DIM[k]; let w = s.w * sc, h = s.h * sc;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
  // pixel mode, unrotated: size the sprite to whole screen pixels so a pulse grows it a pixel at a time
  // (Dec 6: in pixel mode gridDraw sizes and places it on the art grid instead; backdrops keep the old way)
  const grid = PIX && gridOk(k), m = PIX && !grid && !rot && ctx.getTransform ? ctx.getTransform() : null;
  if (m && m.a > 0 && m.d > 0 && !m.b && !m.c) { w = Math.max(1, Math.round(w * m.a)) / m.a; h = Math.max(1, Math.round(h * m.d)) / m.d; }
  const x0 = -w / 2 - (d.px || 0) * sc, y0 = (oy || 0) - h / 2 - (d.py || 0) * sc;
  if (PIX && !grid && !rot) snapPx(x0, y0);
  const draw = grid ? gridDraw : (im, a, b, c, e) => ctx.drawImage(im, a, b, c, e);
  if (SIL) {
    const T = s.tint || (s.tint = {}); if (!(SIL.col in T)) T[SIL.col] = tintOf(s.im, SIL.col);
    const tc = T[SIL.col];
    if (tc) {
      const mm = (ctx.getTransform && ctx.getTransform()) || { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, kx = Math.hypot(mm.a, mm.b) / SIL.base || 1, ky = Math.hypot(mm.c, mm.d) / SIL.base || 1, ga = ctx.globalAlpha;
      for (const [rad, al, comp] of SIL.rings) {
        ctx.globalCompositeOperation = comp; ctx.globalAlpha = ga * al;
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8; draw(tc, x0 + Math.cos(a) * rad / kx, y0 + Math.sin(a) * rad / ky, w, h); }
      }
    }
    ctx.restore(); return true;
  }
  let img = s.im; const L = s.pulse === false ? 0 : beatLvl();
  if (L) { if (s.pulse === undefined) s.pulse = pulseOf(s.im, k); if (s.pulse) img = s.pulse[L - 1]; }
  draw(img, x0, y0, w, h);
  if (typeof FL === 'string') {   // Dec 2: a flash in a colour (a plate struck red)
    const T = s.tint || (s.tint = {}); if (!(FL in T)) T[FL] = tintOf(s.im, FL);
    if (T[FL]) { ctx.globalAlpha *= 0.8; draw(T[FL], x0, y0, w, h); }
  } else if (typeof FL === 'number') {   // a struck enemy: its own colours, lit FL steps up their ramps (liftOf)
    const T = s.lift || (s.lift = {}); if (!(FL in T)) T[FL] = liftOf(s.im, FL);
    if (T[FL]) draw(T[FL], x0, y0, w, h);
  } else if (FL && s.white) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.85; draw(s.white, x0, y0, w, h); }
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
  if (STAGE_SKIN[stageN]) k = stageSkin(k);
  if (!artOk(k) || !(a > 0)) return false;
  const s = SPR[k], d = ART_DIM[k], w = s.w * sc, h = s.h * sc;
  if (oy) { x -= Math.sin(rot || 0) * oy; y += Math.cos(rot || 0) * oy; }
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
  const grid = PIX && gridOk(k), draw = grid ? gridDraw : (im, a, b, c, e) => ctx.drawImage(im, a, b, c, e);
  if (PIX && !grid && !rot) snapPx(-w / 2 - (d.px || 0) * sc, -h / 2 - (d.py || 0) * sc);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= Math.min(1, a);
  draw(s.im, -w / 2 - (d.px || 0) * sc, -h / 2 - (d.py || 0) * sc, w, h);
  if (a > 1) { ctx.globalAlpha = Math.min(1, a - 1); draw(s.im, -w / 2 - (d.px || 0) * sc, -h / 2 - (d.py || 0) * sc, w, h); }
  ctx.restore();
  return true;
}
// Dec 6 (Pat, art rule 1, one pixel size): in pixel mode every sprite lands on one pixel grid, one art pixel to
// PXS (2) screen pixels, whatever it is scaled or turned by. gridDraw() replaces ctx.drawImage for sprites: it reads
// the sprite's true art pixels (most sprites are stored with each art pixel as a 2x2 block), resamples them to the
// size the transform asks for, rounded to whole art pixels, and turns them in 64 steps on the art grid (the art is
// first doubled twice with Scale2x so thin lines stay whole when turned, the RotSprite way). Each size and turn is
// made once and kept (up to GRID_MAX bytes, least recently used dropped first), then drawn unrotated at exactly
// PXS screen pixels per art pixel on even screen pixels.
const GRID_STEPS = 64, GRID_MAX = 64e6, GRID_SRC = new WeakMap(), GRID_LRU = new Map(); let gridBytes = 0;
function gridArt(src) {
  let a = GRID_SRC.get(src); if (a !== undefined) return a;
  a = null;
  try {
    const base = src._tintOf || src, sw = base.naturalWidth || base.width, sh = base.naturalHeight || base.height;
    const c = document.createElement('canvas'); c.width = sw; c.height = sh; const g = c.getContext('2d'); g.drawImage(base, 0, 0);
    const d = new Uint32Array(g.getImageData(0, 0, sw, sh).data.buffer.slice(0));
    // the art pixel size: 2 when nearly every opaque 2x2 block (at the best of the four offsets) is one colour
    let k = 1, ox = 0, oy = 0;
    if (sw >= 4 && sh >= 4) {
      let best = 0;
      for (let py = 0; py < 2; py++) for (let px = 0; px < 2; px++) {
        let op = 0, same = 0;
        for (let y = py; y + 1 < sh; y += 2) for (let x = px; x + 1 < sw; x += 2) {
          const i = y * sw + x, p = d[i], q = d[i + 1], r = d[i + sw], s = d[i + sw + 1];
          if (!(p >>> 24 || q >>> 24 || r >>> 24 || s >>> 24)) continue;
          op++; if (p === q && p === r && p === s) same++;
        }
        const f = op ? same / op : 0; if (f > best) { best = f; ox = px; oy = py; }
      }
      if (best >= 0.97) k = 2; else { ox = 0; oy = 0; }
    }
    const w = Math.ceil((sw - ox) / k), h = Math.ceil((sh - oy) / k), px = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const sx = Math.min(sw - 1, ox + x * k), sy = Math.min(sh - 1, oy + y * k); px[y * w + x] = d[sy * sw + sx]; }
    // a tint copy (flat colour flash, white flash, outline silhouette) keeps the alpha and takes the colour
    if (src._tintOf && src._tint) {
      const t = String(src._tint).replace('#', ''), hx = t.length === 3 ? t.split('').map(ch => ch + ch).join('') : t;
      const r = parseInt(hx.slice(0, 2), 16), gg = parseInt(hx.slice(2, 4), 16), b = parseInt(hx.slice(4, 6), 16);
      for (let i = 0; i < px.length; i++) { const al = px[i] >>> 24; px[i] = al ? ((al << 24) | (b << 16) | (gg << 8) | r) >>> 0 : 0; }
    }
    a = { w, h, k, ox, oy, sw, sh, px, x4: null };
  } catch (e) { a = null; }
  GRID_SRC.set(src, a); return a;
}
// an area average from w x h down to ow x oh (premultiplied, so clear pixels do not darken the edges)
function boxDown(s, w, h, ow, oh) {
  const o = new Uint32Array(ow * oh);
  for (let y = 0; y < oh; y++) {
    const y0 = Math.floor(y * h / oh), y1 = Math.max(y0 + 1, Math.floor((y + 1) * h / oh));
    for (let x = 0; x < ow; x++) {
      const x0 = Math.floor(x * w / ow), x1 = Math.max(x0 + 1, Math.floor((x + 1) * w / ow)); let r = 0, g = 0, b = 0, al = 0, n = 0;
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { const p = s[yy * w + xx], q = p >>> 24; r += (p & 255) * q; g += ((p >>> 8) & 255) * q; b += ((p >>> 16) & 255) * q; al += q; n++; }
      if (al) o[y * ow + x] = ((Math.round(al / n) << 24) | (Math.round(b / al) << 16) | (Math.round(g / al) << 8) | Math.round(r / al)) >>> 0;
    }
  }
  return o;
}
// Scale2x (EPX): doubles a w x h buffer, rounding stair steps instead of blurring them
function scale2x(s, w, h) {
  const o = new Uint32Array(w * h * 4), W = w * 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const P = s[y * w + x], A = y ? s[(y - 1) * w + x] : 0, B = x < w - 1 ? s[y * w + x + 1] : 0, C = x ? s[y * w + x - 1] : 0, D = y < h - 1 ? s[(y + 1) * w + x] : 0;
    const i = y * 2 * W + x * 2;
    o[i] = C === A && C !== D && A !== B ? A : P; o[i + 1] = A === B && A !== C && B !== D ? B : P;
    o[i + W] = D === C && D !== B && C !== A ? C : P; o[i + W + 1] = B === D && B !== A && D !== C ? D : P;
  }
  return o;
}
function gridFrame(src, a, ow, oh, ai, fx) {
  let per = GRID_LRU.get(src); const key = ow + ',' + oh + ',' + ai + (fx ? 'f' : '');
  if (per) { const c = per.get(key); if (c) { per.delete(key); per.set(key, c); GRID_LRU.delete(src); GRID_LRU.set(src, per); return c; } }
  else { per = new Map(); GRID_LRU.set(src, per); }
  const th = ai * Math.PI * 2 / GRID_STEPS, co = Math.cos(th), si = Math.sin(th);
  let W = ow, H = oh;
  if (ai) { W = Math.ceil(Math.abs(ow * co) + Math.abs(oh * si)) + 1; H = Math.ceil(Math.abs(ow * si) + Math.abs(oh * co)) + 1; }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), im = g.createImageData(W, H), out = new Uint32Array(im.data.buffer);
  // fine art (one source pixel per art pixel) shrunk to under three quarters: average it down first, so it does not
  // lose whole rows and columns
  if (a.k === 1 && (ow < a.w * 0.75 || oh < a.h * 0.75)) {
    if (!a.bx || a.bx.w !== ow || a.bx.h !== oh) a.bx = { w: ow, h: oh, k: 1, px: boxDown(a.px, a.w, a.h, ow, oh), x4: null };
    a = a.bx;
  }
  const sx = a.w / ow, sy = a.h / oh;
  if (!ai) {
    for (let y = 0; y < H; y++) { const v = Math.min(a.h - 1, ((y + 0.5) * sy) | 0); for (let x = 0; x < W; x++) { let u = Math.min(a.w - 1, ((x + 0.5) * sx) | 0); if (fx) u = a.w - 1 - u; out[y * W + x] = a.px[v * a.w + u]; } }
  } else {
    if (!a.x4) { const x2 = scale2x(a.px, a.w, a.h); a.x4 = scale2x(x2, a.w * 2, a.h * 2); gridBytes += a.x4.length * 4; }
    const W4 = a.w * 4;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = x + 0.5 - W / 2, dy = y + 0.5 - H / 2, lx = dx * co + dy * si + ow / 2, ly = -dx * si + dy * co + oh / 2;
      if (lx < 0 || ly < 0 || lx >= ow || ly >= oh) continue;
      let u = (lx * sx * 4) | 0; const v = (ly * sy * 4) | 0; if (fx) u = W4 - 1 - u;
      out[y * W + x] = a.x4[v * W4 + u];
    }
  }
  g.putImageData(im, 0, 0);
  per.set(key, c); gridBytes += W * H * 4;
  // over budget: drop the least recently used sprite's frames
  while (gridBytes > GRID_MAX && GRID_LRU.size > 1) {
    const [s0, p0] = GRID_LRU.entries().next().value; GRID_LRU.delete(s0);
    for (const cc of p0.values()) gridBytes -= cc.width * cc.height * 4;
    const a0 = GRID_SRC.get(s0); if (a0 && a0.x4) { gridBytes -= a0.x4.length * 4; a0.x4 = null; }
    if (a0 && a0.bx) { if (a0.bx.x4) gridBytes -= a0.bx.x4.length * 4; a0.bx = null; }
  }
  return c;
}
// draws src into the local rect (x, y, w, h) like ctx.drawImage, but on the art grid
function gridDraw(src, x, y, w, h) {
  const m = ctx.getTransform && ctx.getTransform(), a = m && m.a !== undefined ? gridArt(src) : null;
  if (!a || !(w > 0) || !(h > 0)) { ctx.drawImage(src, x, y, w, h); return; }
  let ax = m.a, bx = m.b; const det = m.a * m.d - m.b * m.c, fx = det < 0;
  if (fx) { ax = -ax; bx = -bx; }
  // art pixels across and down at this size: the screen size of the rect over PXS, scaled from source to art pixels
  const G = PXS, ow = Math.max(1, Math.round(Math.hypot(m.a, m.b) * w * a.w * a.k / a.sw / G)),
    oh = Math.max(1, Math.round(Math.hypot(m.c, m.d) * h * a.h * a.k / a.sh / G));
  let ai = Math.round(Math.atan2(bx, ax) / (Math.PI * 2) * GRID_STEPS) % GRID_STEPS; if (ai < 0) ai += GRID_STEPS;
  const c = gridFrame(src, a, ow, oh, ai, fx);
  const lx = x + w / 2, ly = y + h / 2, cx = m.a * lx + m.c * ly + m.e, cy = m.b * lx + m.d * ly + m.f;
  const L = Math.round(cx / G - c.width / 2) * G, T = Math.round(cy / G - c.height / 2) * G;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c, L, T, c.width * G, c.height * G); ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
}
// backdrops (whole-screen layers and the vessel's walls) keep the old drawing; everything else goes on the grid
const gridOk = (k) => !/^(st_bg_|bg_|st_fg_|space_|planet_)/.test(k);
loadArt();

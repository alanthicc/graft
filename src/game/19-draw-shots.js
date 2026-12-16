// ---------- drawing: shots, bullets, particles ----------
// Dec 1, the readability pass: every enemy shot sits on a dark rim so it cuts out of busy art, your own shots are
// drawn a little fainter so enemy fire owns the screen, and the backdrop is dimmed a touch on the busiest stages.
const READ = { rim: true, shots: true, dim: true };
const READ_DIM = [0, 0.1, 0.06, 0.24, 0.16, 0.08];
// Dec 7 (Pat 4:56 PM, "build it and push to test"): bolder enemy bullets, the pro-shmup look: drawn twice the size as
// glowing pills, hit areas unchanged (b.r is untouched), so they read bolder without being harder to dodge. Per stage;
// Stage 1 first. The art is not stretched: each art pixel goes through Scale2x (EPX), so the doubled shot is redrawn on
// the same 2 px grid as everything else, with smooth round edges instead of big blocks (art rule 1).
const BOLD = [1, 2, 2, 2, 2, 2];   // Dec 9 (Pat): Stage 1's doubled bullets read best, so every stage gets them now (was Stage 1 only)
const boldOn = () => (BOLD[stageN] || 1) > 1;
const BOLDC = new WeakMap(); let boldOk = false;   // the rim only widens once a bold shot has really been baked
const pixDraw0 = (c, x, y) => pixDraw(c, x, y), pixDrawK0 = (c, x, y, k) => pixDrawK(c, x, y, k);
function bold(c) {
  if (!c) return c;
  let o = BOLDC.get(c); if (o !== undefined) return o || c;
  try {
    const W0 = c.naturalWidth || c.width, H0 = c.naturalHeight || c.height, b = PXS, w = W0 / b | 0, h = H0 / b | 0;
    if (!w || !h) return c;   // an image still loading: try again next frame
    const k0 = document.createElement('canvas'); k0.width = W0; k0.height = H0; const g0 = k0.getContext('2d'); g0.drawImage(c, 0, 0);
    const src = new Uint32Array(g0.getImageData(0, 0, W0, H0).data.buffer), A = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) A[y * w + x] = src[y * b * W0 + x * b];
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : A[y * w + x];
    o = document.createElement('canvas'); o.width = W0 * 2; o.height = H0 * 2;
    const g = o.getContext('2d'), im = g.createImageData(o.width, o.height), d = new Uint32Array(im.data.buffer), OW = o.width;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const P = A[y * w + x], U = at(x, y - 1), R = at(x + 1, y), L = at(x - 1, y), D = at(x, y + 1);
      const e = [(L === U && L !== D && U !== R) ? U : P, (U === R && U !== L && R !== D) ? R : P,
                 (D === L && D !== R && L !== U) ? L : P, (R === D && R !== U && D !== L) ? D : P];
      for (let q = 0; q < 4; q++) { const ox = (x * 2 + (q & 1)) * b, oy = (y * 2 + (q >> 1)) * b; for (let j = 0; j < b; j++) for (let i = 0; i < b; i++) d[(oy + j) * OW + ox + i] = e[q]; }
    }
    g.putImageData(im, 0, 0); BOLDC.set(c, o); boldOk = true; return o;
  } catch (e) { BOLDC.set(c, null); return c; }
}
// Dec 11: a shot's dark rim traced on its own outline: the sprite's shape grown by r art pixels (a rounded step, on the
// same 2 px grid), filled in the rim's near-black. Cached per sprite and size.
const RIM_TRACE = true, RIM_ART = 1, RIM_BOLD = 2, INKC = new WeakMap();
function ink(c, r) {
  if (!c) return null;
  let m = INKC.get(c); if (!m) INKC.set(c, m = {}); if (r in m) return m[r];
  try {
    const W0 = c.naturalWidth || c.width, H0 = c.naturalHeight || c.height, b = PXS, w = W0 / b | 0, h = H0 / b | 0;
    if (!w || !h) return null;
    const k0 = document.createElement('canvas'); k0.width = W0; k0.height = H0; const g0 = k0.getContext('2d'); g0.drawImage(c, 0, 0);
    const src = g0.getImageData(0, 0, W0, H0).data, ow = w + 2 * r, oh = h + 2 * r, M = new Uint8Array(ow * oh);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (src[((y * b) * W0 + x * b) * 4 + 3] > 40)
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + r) M[(y + r + dy) * ow + x + r + dx] = 1;
    const o = document.createElement('canvas'); o.width = ow * b; o.height = oh * b;
    const g = o.getContext('2d'), im = g.createImageData(o.width, o.height), d = im.data;
    for (let y = 0; y < oh * b; y++) for (let x = 0; x < ow * b; x++) if (M[((y / b) | 0) * ow + ((x / b) | 0)]) { const i = (y * o.width + x) * 4; d[i] = 6; d[i + 1] = 2; d[i + 2] = 10; d[i + 3] = 216; }
    g.putImageData(im, 0, 0); return (m[r] = o);
  } catch (e) { return (m[r] = null); }
}
// Dec 15 dynamic readability dim (bio stage only): the backdrop eases from the base 0.06 down to 0.14 when
// the screen loads up (many bullets or two heavies) and 0.18 at boss / very high bullet counts, so pink
// keeps reading against the busy bio background. Hysteresis (on at 90 bullets, off under 55) plus smoothing
// keeps it from pumping; other stages keep their fixed READ_DIM.
let bioDimK = 0.06, bioDimHi = false;
function drawReadDim() {
  if (!READ.dim) return;
  let k = READ_DIM[stageN] || 0;
  if (bioLook && stageN === 2) {
    let heavy = 0; for (const e of enemies) if (e.big && !e.dead && !e.gone && e.y > -60) heavy++;
    const nb = eBullets.length, boss = !!(bossRef && !bossRef.dead);
    if (!bioDimHi && (nb > 90 || heavy >= 2 || boss)) bioDimHi = true;
    else if (bioDimHi && nb < 55 && heavy < 2 && !boss) bioDimHi = false;
    const target = bioDimHi ? (boss || nb > 140 ? 0.18 : 0.14) : 0.06;
    bioDimK += (target - bioDimK) * 0.03;
    k = bioDimK;
  }
  if (k > 0.005) { ctx.fillStyle = 'rgba(4,2,8,' + k.toFixed(3) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); }
}
// a glow that leaves the composite mode as it found it
let WPN_RECIPE = false;   // five-gun rollout: recipe glow replaces per-shape glow, one alpha budget
function glow(x, y, r, c) { if (WPN_RECIPE) return; const op = ctx.globalCompositeOperation; glowDot(x, y, r, c); ctx.globalCompositeOperation = op; }
// Dec 3 (Pat liked the before-and-after picture): every ship's shots get their own look. Glows and after-images are
// left out on a device that can't keep up (PERF.lite), so slow phones keep the plain shapes.
const shotFx = () => !PERF.lite;
const unitOf = (s) => { const v = Math.hypot(s.vx || 0, s.vy || 0) || 1; return [(s.vx || 0) / v, (s.vy || 0) / v]; };
// Dec 10 (Pat): player shots read weak next to the doubled enemy bullets, so they are drawn thicker,
// and Focus reads as concentrated power: thicker still, with a hotter core and a wider glow.
// The multiplier only touches player shots; enemy bullets and UI lines are unaffected.
const SHOT_W = 1.6, FOCUS_W = 1.5;
const shotK = () => (newLook ? 2 : SHOT_W) * (focusing ? FOCUS_W : 1);   // Dec 11: NEW LOOK stage tries 2 (24 -> 30 units long)
// the shared main gun: the mint crystal with a short tapered tail and a soft glow
function drawMainShot(s, shot) {
  const k = shotK();
  ctx.fillStyle = '#137a55'; pxLine(s.x, s.y + 4, s.x, s.y + 15, 1.3 * k); ctx.fillStyle = '#5cf0b0'; pxLine(s.x, s.y + 4, s.x, s.y + 10, 0.6 * k);
  if (focusing) { ctx.fillStyle = '#ffffff'; pxLine(s.x, s.y + 4, s.x, s.y + 10, 0.5 * k); }   // Focus: a white-hot core down the middle, the concentrated stream
  if (shotFx()) glow(s.x, s.y, 6 * k, focusing ? 'rgba(92,240,176,0.5)' : 'rgba(92,240,176,0.32)');
  pixDrawK(shot, s.x, s.y, k);
}
// Dec 12 (weapon refresh, Pat: "refresh the weapon effects when we change the hangar"): on the hunter ship the shared
// main shot is a plasma bolt in the picked weapon's own colour (wpnRamp: hot, light, mid, deep, dark): a dark tail,
// a sheath, a bright body and a white-hot head, with a soft glow; Focus brightens the core.
const hexA = (h, a) => 'rgba(' + parseInt(h.slice(1, 3), 16) + ',' + parseInt(h.slice(3, 5), 16) + ',' + parseInt(h.slice(5, 7), 16) + ',' + a + ')';
function drawWpnMain(s) {
  const k = shotK(), r = wpnRamp(), L = focusing ? 1.6 : 1.25;   // a long streak: volleys read as a stream, Focus as near a beam
  ctx.fillStyle = r[4]; pxLine(s.x, s.y + 3, s.x, s.y + 24 * L, 1.4 * k);
  ctx.fillStyle = r[3]; pxLine(s.x, s.y - 5, s.x, s.y + 15 * L, 1.15 * k);
  ctx.fillStyle = r[2]; pxLine(s.x, s.y - 6, s.x, s.y + 8 * L, 0.8 * k);
  ctx.fillStyle = r[1]; pxLine(s.x, s.y - 7, s.x, s.y + 3 * L, 0.5 * k);
  ctx.fillStyle = r[0]; pxLine(s.x, s.y - 7, s.x, s.y - 2, (focusing ? 0.45 : 0.3) * k);
  if (shotFx()) { glow(s.x, s.y - 2, 6 * k, hexA(r[2], focusing ? 0.5 : 0.32)); glow(s.x, s.y + 8 * L, 4 * k, hexA(r[3], 0.22)); }
}
// Dec 12 (Pat on v196: "they might need more oomph... making some bullets wider even. Just more"): on the hunter ship
// every straight shot is drawn wider than it is long-scaled (WPN_WIDE), with a soft sheath of the weapon's colour round
// it, and two fading after-images behind it along its flight, so a volley reads as a heavy stream. Curving darts
// (SEEKER) and tumbling blades (SHEAR) keep their own trails and an even scale.
const WPN_STRAIGHT = { main: 1, lance: 1, talon: 1, spear: 1, pearl: 1, wing: 1 };   // leechmaw left Dec 15 (#11): the shared recipe draws its own glow/trail
const WPN_WIDE = () => focusing ? 1.45 : 1.35;
function wpnSheath(s) {
  if (!shotFx()) return;
  const r = wpnRamp(), k = shotK(), a0 = ctx.globalAlpha, L = (s.kind === 'spear' || s.kind === 'lance') ? 30 : focusing ? 34 : 28;
  const [ux, uy] = s.vx ? unitOf(s) : [0, -1];   // along the flight, so the wing shots' sheaths lean with them
  ctx.globalAlpha = a0 * 0.22; ctx.fillStyle = r[3]; pxLine(s.x + ux * 8, s.y + uy * 8, s.x - ux * L, s.y - uy * L, 2.3 * k);
  ctx.globalAlpha = a0 * 0.3; ctx.fillStyle = r[2]; pxLine(s.x + ux * 7, s.y + uy * 7, s.x - ux * L * 0.55, s.y - uy * L * 0.55, 1.75 * k);
  ctx.globalAlpha = a0;
}
// Dec 15 (#11, Pat via Claude): one weapon-drawing recipe for all six guns — mix of pixels and glow for
// depth and energy, always behind the enemy bullets. Three layers, back to front: (1) glow, one cached
// soft radial-gradient sprite at the head, same alpha budget every gun (0.30 signature / 0.40 apex);
// (2) trail, one smooth tapered streak fading to nothing; (3) pixel core, a crisp shape on the 2 px grid
// in the ramp's hot/light colours — the gun's identity. Only shape and colour (SPLASH_RAMP) change per
// gun. LEECH moves onto it first; the other five follow in one pass once Pat judges the recipe.
// No shadowBlur; glow capped so no player effect outshines an enemy bullet.
const WPN_GLOW = {};
function wpnGlowSprite(ramp) {
  const key = ramp[2];
  if (WPN_GLOW[key]) return WPN_GLOW[key];
  if (!document.createElement) return null;   // unit harness has no canvas factory
  const c = document.createElement('canvas'); c.width = c.height = 36;
  const g = c.getContext('2d'), rg = g.createRadialGradient(18, 18, 0, 18, 18, 18);
  rg.addColorStop(0, hexA(ramp[0], 0.85)); rg.addColorStop(0.35, hexA(ramp[2], 0.45)); rg.addColorStop(1, hexA(ramp[2], 0));
  g.fillStyle = rg; g.fillRect(0, 0, 36, 36);
  return (WPN_GLOW[key] = c);
}
// pts: head-to-tail centreline points; one tapered polygon, wide at the head, gone at the tail
function wpnTrail(pts, w, col) {
  ctx.fillStyle = col; ctx.beginPath();
  pts.forEach(([x, y], j) => { const ww = w * (1 - j / (pts.length - 1)); j ? ctx.lineTo(x - ww, y) : ctx.moveTo(x - ww, y); });
  for (let j = pts.length - 1; j >= 0; j--) { const ww = w * (1 - j / (pts.length - 1)); ctx.lineTo(pts[j][0] + ww, pts[j][1]); }
  ctx.closePath(); ctx.fill();
}
function drawWpnShot(s, shape, ramp, sizeClass) {
  const SZ = { sig: [17, 0.30, 40], mid: [20, 0.35, 46], apex: [24, 0.40, 52] };
  const cls = sizeClass === 'apex' || (s.kind === 'leech' && s.depth >= 3) ? 'apex'
            : s.kind === 'leech' && s.depth === 2 ? 'mid' : sizeClass;
  const [gd, ga, helixL] = SZ[cls] || SZ.sig, apex = cls === 'apex', a0 = ctx.globalAlpha, sk = shotK();
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';   // glow/trail stay soft in pixel mode, as with the pearls
  if (shotFx()) {
    const d = gd * sk;
    ctx.globalAlpha = a0 * ga;   // the shared alpha budget: no gun reads louder than another
    const glowIm = wpnGlowSprite(ramp); if (glowIm) ctx.drawImage(glowIm, s.x - d / 2, s.y - 4 - d / 2, d, d);
  }
  if (s.braid) {
    // LEECH centre frenzy shot (Pat Dec 15 via Claude #11): an entwining double helix, not a braid ribbon.
    // Two strands pi apart round the axis; crossings every ~10 px, full turn every 20 px, amplitude grows
    // with frenzy depth and tapers to the tail. Depth cue segment by segment: the back strand is violet
    // #a43cff at half alpha, the front strand pale lilac #e0b0ff at full alpha, swapping at each crossing.
    // Violet/lilac only, never pink (pink means graftable). Hitbox/damage untouched; maw rides the axis.
    const L = helixL, A = (s.depth >= 3 ? 6 : s.depth === 2 ? 4.5 : 3) * sk, step = 2, heat = s.depth >= 3 ? 2 : s.depth === 2 ? 1 : 0;
    const pt = (sd, dist) => {
      const th = (s.age || 0) * 14 + (s.ph || 0) - dist * (Math.PI * 2 / 20);
      return [s.x + sd * A * Math.sin(th) * (1 - dist / L * 0.55), s.y - 4 + dist, th];
    };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const frontPass of [false, true]) for (const sd of [-1, 1]) {
      for (let dist = 0; dist < L; dist += step) {
        const [x1, y1, th] = pt(sd, dist), [x2, y2] = pt(sd, dist + step);
        if ((sd * Math.cos(th) > 0) !== frontPass) continue;   // this segment's strand is behind/in front here
        const taper = 1 - dist / L * 0.65;
        ctx.globalAlpha = a0 * (frontPass ? (heat ? 1 : 0.85) : 0.5) * (0.35 + 0.65 * taper);
        ctx.strokeStyle = frontPass && heat ? '#e0b0ff' : '#a43cff';
        ctx.lineWidth = ((frontPass ? 1.7 : 1.4) + heat * 0.3) * sk * taper + 0.4;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
    }
    if (shotFx()) {   // small cached glow dot at each crossing, inside the same alpha budget
      ctx.globalAlpha = a0 * ga * 0.6;
      for (let dist = 0; dist <= L; dist += step) {
        const th = (s.age || 0) * 14 + (s.ph || 0) - dist * (Math.PI * 2 / 20);
        if (Math.abs(Math.sin(th)) >= 0.15) continue;
        const d = 11 * sk;
        const glowIm = wpnGlowSprite(ramp); if (glowIm) ctx.drawImage(glowIm, s.x - d / 2, s.y - 4 + dist - d / 2, d, d);
        if (heat >= 2) { ctx.globalAlpha = a0 * 0.8; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(s.x / PXS) * PXS - 1, Math.round((s.y - 4 + dist) / PXS) * PXS - 1, 2, 2); ctx.globalAlpha = a0 * ga * 0.6; }
        dist += 6;   // one dot per crossing, not per sample
      }
    }
  } else {
    // the shot's centreline, head to tail, following its wave
    const L = apex ? 34 : 24, pts = [], [ux, uy] = unitOf(s), nx = -uy, ny = ux;
    for (let j = 0; j <= 5; j++) {
      const u = j / 5, wave = Math.sin((s.age || 0) * 11 + (s.ph || 0) - u * 2.6) * 3 * (1 - u * 0.6);
      pts.push([s.x + ux * (4 - u * L) + nx * wave, s.y + uy * (4 - u * L) + ny * wave]);
    }
    ctx.globalAlpha = a0;
    wpnTrail(pts, (apex ? 3.4 : 2.4) * sk, hexA(ramp[3], 0.32));
    wpnTrail(pts, (apex ? 2 : 1.4) * sk, hexA(ramp[2], 0.35));
  }
  ctx.restore(); ctx.globalAlpha = a0;
  shape(s, ramp, sk);   // pixel core last, over its own glow, smoothing off (pxLine snaps to the grid)
}
function drawShipShotCore(s) {
  const sk = shotK();   // Dec 10 (Pat): every player bolt is drawn thicker; Focus thicker still
  // the Lancer's wing shots: cyan arrow bolts with a streak
  if (s.kind === 'wing') {
    const [ux, uy] = unitOf(s), nx = -uy, ny = ux;
    ctx.fillStyle = '#0f6f94'; pxLine(s.x - ux * 17, s.y - uy * 17, s.x - ux * 3, s.y - uy * 3, 0.9 * sk);
    ctx.fillStyle = '#3fd2ff'; pxLine(s.x - ux * 8, s.y - uy * 8, s.x + ux * 5, s.y + uy * 5, 1.6 * sk);
    for (const sd of [-1, 1]) pxLine(s.x + ux * 4, s.y + uy * 4, s.x - ux + nx * sd * 2.6, s.y - uy + ny * sd * 2.6, 0.6 * sk);
    ctx.fillStyle = '#eafcff'; pxLine(s.x - ux * 3, s.y - uy * 3, s.x + ux * 5, s.y + uy * 5, 0.55 * sk);
    if (shotFx()) glow(s.x, s.y, 5 * sk, 'rgba(63,210,255,0.33)');
    return true;
  }
  // the heavy centre bolt (Lancer and Gull): a white-hot core in a sheath of the ship's colour, a flared head; the
  // Gull's has a gold tip
  if (s.kind === 'lance') {
    const gull = SHIP === 1, dk = gull ? '#1d3f9a' : '#0f6f94', md = gull ? '#4a8cff' : '#3fd2ff', hi = gull ? '#f2fbff' : '#eafcff';
    ctx.fillStyle = dk; pxLine(s.x, s.y - 7, s.x, s.y + 28, 2.6 * sk);
    ctx.fillStyle = md; pxLine(s.x, s.y - 9, s.x, s.y + 22, 1.5 * sk);
    ctx.fillStyle = hi; pxLine(s.x, s.y - 11, s.x, s.y + 16, 0.6 * sk); pxLine(s.x - 3.2, s.y - 5, s.x + 3.2, s.y - 5, 0.55 * sk);
    if (gull) { ctx.fillStyle = wpnOn() ? '#f2fbff' : '#ffd36a'; pxLine(s.x, s.y - 12, s.x, s.y - 8, 0.8 * sk); }
    if (shotFx()) glow(s.x, s.y - 6, 7 * sk, gull ? 'rgba(74,140,255,0.4)' : 'rgba(63,210,255,0.4)');
    return true;
  }
  // Dec 4: the Spire's pearl darts: a slim white-hot needle in a soft pearl sheath with a bead at the head; the
  // heavy centre dart is longer, with a wider sheath
  if (s.kind === 'pearl') {
    const L = s.big ? 1.6 : 1;
    ctx.fillStyle = '#5d6b8c'; pxLine(s.x, s.y - 4 * L, s.x, s.y + 15 * L, (s.big ? 2.2 : 1.3) * sk);
    ctx.fillStyle = '#c9d6f2'; pxLine(s.x, s.y - 6 * L, s.x, s.y + 9 * L, (s.big ? 1.3 : 0.9) * sk);
    ctx.fillStyle = '#ffffff'; pxLine(s.x, s.y - 7 * L, s.x, s.y + 4 * L, 0.5 * sk);
    ctx.fillStyle = '#f4f8ff'; pxLine(s.x - 0.9 * L, s.y - 6 * L, s.x + 0.9 * L, s.y - 6 * L, 0.7 * sk);
    if (shotFx()) glow(s.x, s.y - 4 * L, 4 * L * sk, 'rgba(232,240,255,0.38)');
    return true;
  }
  // the Gull's talons: heavy blue bolts with a gold tip and a short streak
  if (s.kind === 'talon') {
    const lean = (s.vx || 0);
    ctx.fillStyle = '#1d3f9a'; pxLine(s.x, s.y + 3, s.x - lean * 0.012, s.y + 16, 1.0 * sk);
    ctx.fillStyle = '#4a8cff'; pxLine(s.x, s.y - 5, s.x - lean * 0.008, s.y + 6, 1.6 * sk);
    ctx.fillStyle = '#dcecff'; pxLine(s.x, s.y - 4, s.x, s.y + 2, 0.6 * sk);
    ctx.fillStyle = wpnOn() ? '#f2fbff' : '#ffd36a'; pxLine(s.x, s.y - 7, s.x, s.y - 4, 0.8 * sk);
    if (shotFx()) glow(s.x, s.y - 2, 5 * sk, 'rgba(74,140,255,0.33)');
    return true;
  }
  // the Pike's focus spear: a white-hot line in a blue sheath and a flare at the head, wound with a slow gold helix
  // of two strands (the near strand bright, the far one dim), so the coil reads as a coil; a charged spear (06c9) has
  // a wider coil, a brighter core and a gold glow
  if (s.kind === 'spear') {
    const c = s.charged;
    ctx.fillStyle = '#2a5cd8'; pxLine(s.x, s.y - 9, s.x, s.y + 30, (c ? 3 : 2.4) * sk);
    ctx.fillStyle = c ? '#b9d8ff' : '#7ab8ff'; pxLine(s.x, s.y - 10, s.x, s.y + 24, 1.3 * sk);
    ctx.fillStyle = '#f2fbff'; pxLine(s.x, s.y - 11, s.x, s.y + 18, 0.6 * sk);
    const a0 = ctx.globalAlpha, amp = c ? 3.6 : 2.6;
    for (let k = 0; k < 2; k++) for (let j = 0; j < 14; j++) {
      const yy = s.y - 8 + j * 2.6, ph = t * 4 + j * 0.55 + k * Math.PI, off = Math.sin(ph) * amp, front = Math.cos(ph) > 0;
      ctx.globalAlpha = a0 * (1 - j / 15) * (front ? 1 : 0.7); ctx.fillStyle = wpnOn() ? (front ? '#dcecff' : '#2a5cd8') : front ? '#ffe08a' : '#a8741e';   // the hunter ship's TALON: an ice-white coil, no gold
      pxLine(s.x + off, yy, s.x + off, yy + 1.4, 0.9 * sk);
    }
    ctx.globalAlpha = a0;
    if (shotFx()) { glow(s.x, s.y - 8, (c ? 8 : 6) * sk, c && !wpnOn() ? 'rgba(255,210,120,0.5)' : c ? 'rgba(190,220,255,0.55)' : 'rgba(122,184,255,0.42)'); glow(s.x, s.y - 9, 2.5 * sk, 'rgba(255,242,200,0.6)'); }
    return true;
  }
  // the Mantis's shears (Dec 3, Pat: the shots looked plain): each shard is a thin mint blade that tumbles end over
  // end in a soft glow, with two fading after-images behind it, and shrinks as it reaches the end of its range. Its
  // scythes: a pair of wide crescents, white-hot at the edge and thick in the middle, with after-images, a glow and
  // a spark at each tip, that sweep in and cross ahead of the nose.
  if (s.kind === 'shear') {
    const v = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / v, uy = s.vy / v, a0 = ctx.globalAlpha;
    const fade = clamp(s.life * 7, 0.2, 1), sz = 0.55 + 0.45 * fade, sp = t * 26 + (s.x0 || 0) * 0.9;
    const blade = (x, y, k) => {
      const c = Math.cos(sp), sn = Math.sin(sp), L = 5.2 * sz * k;
      ctx.fillStyle = '#1c9d6c'; pxLine(x - c * L, y - sn * L, x + c * L, y + sn * L, 1.5 * sz * k * sk);
      ctx.fillStyle = '#7dffc8'; pxLine(x - c * L * 0.75, y - sn * L * 0.75, x + c * L * 0.75, y + sn * L * 0.75, 0.8 * sz * k * sk);
      ctx.fillStyle = '#f4fffa'; pxLine(x - c * 1.6, y - sn * 1.6, x + c * 1.6, y + sn * 1.6, 0.45 * sk);
    };
    if (shotFx()) for (let g = 2; g >= 1; g--) { ctx.globalAlpha = a0 * fade * 0.24 / g; blade(s.x - ux * g * 5, s.y - uy * g * 5, 0.85); }
    ctx.globalAlpha = a0 * fade;
    if (shotFx()) glow(s.x, s.y, 5.5 * sz * sk, 'rgba(92,240,176,' + (0.4 * fade).toFixed(2) + ')');
    blade(s.x, s.y, 1);
    ctx.globalAlpha = a0; return true;
  }
  if (s.kind === 'scythe') {
    const R = 15, tilt = s.sd * 0.5, a0 = ctx.globalAlpha, u = clamp(s.life / s.max * 2.2, 0.3, 1);
    const arc = (x, y) => {
      const pts = []; for (let j = -4; j <= 4; j++) { const a = -Math.PI / 2 + tilt + j * 0.26; pts.push([x + Math.cos(a) * R, y + R + Math.sin(a) * R]); }
      return pts;
    };
    const cut = (pts, k) => {
      for (const [col, w] of [['#14805a', 3.4], ['#2fb67c', 2.4], ['#7dffc8', 1.4], ['#f4fffa', 0.6]]) {
        ctx.fillStyle = col; for (let j = 0; j < 8; j++) pxLine(pts[j][0], pts[j][1], pts[j + 1][0], pts[j + 1][1], w * k * sk * (1 - Math.abs(j - 3.5) * 0.11));
      }
    };
    if (shotFx()) for (let g = 2; g >= 1; g--) { ctx.globalAlpha = a0 * u * 0.22 / g; cut(arc(s.x - s.vx * 0.014 * g, s.y - s.vy * 0.014 * g), 0.8); }
    ctx.globalAlpha = a0 * u;
    const pts = arc(s.x, s.y);
    if (shotFx()) glow(s.x, s.y + 2, 11 * sk, 'rgba(92,240,176,' + (0.3 * u).toFixed(2) + ')');
    cut(pts, 1);
    if (shotFx()) for (const q of [pts[0], pts[8]]) glow(q[0], q[1], 3.2 * sk, 'rgba(216,255,238,' + (0.7 * u).toFixed(2) + ')');
    ctx.globalAlpha = a0; return true;
  }
  // the Halo's lock darts: a slim cyan dart whose curving trail fades from cyan to the Halo's violet
  if (s.kind === 'lock') {
    const [ux, uy] = unitOf(s), tr = s.tr, a0 = ctx.globalAlpha;
    if (tr && tr.length >= 2 && shotFx()) {
      let px = s.x, py = s.y; const n = tr.length / 2;
      for (let j = 0; j < n; j++) {
        const u = j / n, qx = tr[j * 2], qy = tr[j * 2 + 1];
        ctx.globalAlpha = a0 * (1 - u) * 0.8; ctx.fillStyle = wpnOn() ? (u < 0.4 ? '#9a88ff' : '#3d2f8f') : u < 0.4 ? '#2bd6e8' : '#8a7bff'; pxLine(px, py, qx, qy, (1 - u * 0.5) * sk);
        px = qx; py = qy;
      }
      ctx.globalAlpha = a0;
    }
    const lw = wpnOn();
    ctx.fillStyle = lw ? '#9a88ff' : '#2bd6e8'; pxLine(s.x - ux * 5, s.y - uy * 5, s.x + ux * 2, s.y + uy * 2, 1.1 * sk);
    ctx.fillStyle = lw ? '#f4f1ff' : '#e8fdff'; pxLine(s.x - ux * 2, s.y - uy * 2, s.x + ux * 3, s.y + uy * 3, 0.6 * sk);
    if (shotFx()) glow(s.x, s.y, 5 * sk, lw ? 'rgba(154,136,255,0.42)' : 'rgba(43,214,232,0.38)');
    return true;
  }
  if (s.kind === 'leech' || s.kind === 'leechmaw') {
    // LEECH on the shared recipe (#11): ultraviolet glow + tapered trail, crisp fang (maw: long lance)
    // pixel core. One shape per shot — no stepped fragments.
    const maw = s.kind === 'leechmaw';
    const hd = s.depth || 1, tip = hd >= 3 ? '#ffffff' : hd === 2 ? SPLASH_RAMP.ultraviolet[1] : SPLASH_RAMP.ultraviolet[2];
    const fangLen = hd >= 3 ? 14 : hd === 2 ? 12 : 9, prong = hd >= 2 ? 3.2 : 2.4;
    drawWpnShot(s, (q, r, k) => {
      ctx.fillStyle = r[2]; pxLine(q.x, q.y - 3, q.x, q.y + (maw ? 16 : fangLen), (maw ? 1.5 : 1.1) * k);
      ctx.fillStyle = r[1]; pxLine(q.x, q.y - 5, q.x, q.y + (maw ? 10 : fangLen - 4), 0.75 * k);
      ctx.fillStyle = maw ? '#ffffff' : tip; pxLine(q.x, q.y - 7, q.x, q.y - 1, 0.5 * k);
      if (maw) { ctx.fillStyle = r[1]; pxLine(q.x - 3, q.y - 4, q.x + 3, q.y - 4, 0.55 * k); }
      else for (const sd of [-1, 1]) { ctx.fillStyle = r[1]; pxLine(q.x, q.y - 4, q.x + sd * prong, q.y - 1, 0.45 * k); }   // split prongs widen at Hunger
    }, SPLASH_RAMP.ultraviolet, maw || hd >= 3 ? 'apex' : hd === 2 ? 'mid' : 'sig');
    return true;
  }
  return false;
}
function drawShipShot(s) {
  // Five-gun rollout (#11): Spread cyan, Talon blue, Seeker lilac/cyan, Shear mint, Pearl white all use
  // LEECH recipe (cached glow + tapered trail + crisp pixel core), identities/shapes preserved in core.
  const R = {
    wing: [SPLASH_RAMP.cyan, 'sig'],
    lance: [SHIP === 1 ? SPLASH_RAMP.blue : SPLASH_RAMP.cyan, 'apex'],
    talon: [SPLASH_RAMP.blue, 'sig'],
    spear: [SPLASH_RAMP.blue, 'apex'],
    pearl: [SPLASH_RAMP.pearl, s.big ? 'apex' : 'sig'],
    shear: [SPLASH_RAMP.mint, 'sig'],
    scythe: [SPLASH_RAMP.mint, 'apex'],
    lock: [wpnOn() ? SPLASH_RAMP.lilac : SPLASH_RAMP.cyan, 'sig'],
  }[s.kind];
  if (!R) return drawShipShotCore(s);
  drawWpnShot(s, () => { WPN_RECIPE = true; const r = drawShipShotCore(s); WPN_RECIPE = false; return r; }, R[0], R[1]);
  return true;
}
// the focused lock: four corner brackets close in on the target, then spin slowly once locked
function drawLockOn() {
  const e = lockOn; if (!e || e.dead) return;
  const r = (e.boxes && e.boxes[0] ? e.boxes[0][2] : 10) + 6 + Math.max(0, 1 - lockT * 5) * 22, a = Math.max(0, lockT - 0.2) * 1.4;
  ctx.save(); ctx.translate(e.x + (e.boxes && e.boxes[0] ? e.boxes[0][0] : 0), e.y + (e.boxes && e.boxes[0] ? e.boxes[0][1] : 0)); ctx.rotate(a);
  ctx.strokeStyle = wpnOn() ? 'rgba(154,136,255,0.9)' : 'rgba(43,214,232,0.85)'; ctx.lineWidth = 1.2;
  for (let q = 0; q < 4; q++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(r, r - 5); ctx.lineTo(r, r); ctx.lineTo(r - 5, r); ctx.stroke(); }
  ctx.restore();
}
// LEECH siphon vortex beauty pass (#11, Pat Dec 15: v254 was "very plain and hard to see"): additive
// violet/lilac energy accelerates down three broken arms, pixel motes ride those arms with comet tails,
// reach ticks mark SIPHON_R without closing into a shield ring, and catch/gulp/load/exhale make the pull
// react. Still in drawShots under enemy bullets; per-element alpha capped at 0.45, inner lilac at 0.35.
let LEECH_CORE = null;
function leechCoreSprite() {
  if (LEECH_CORE) return LEECH_CORE;
  if (!document.createElement) return null;
  const c = document.createElement('canvas'); c.width = c.height = 28;
  const g = c.getContext('2d'), rg = g.createRadialGradient(14, 14, 0, 14, 14, 14);
  rg.addColorStop(0, 'rgba(224,176,255,0.85)'); rg.addColorStop(0.35, 'rgba(164,60,255,0.45)'); rg.addColorStop(1, 'rgba(106,31,208,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 28, 28);
  return (LEECH_CORE = c);
}
function drawLeechVortex() {
  if (typeof leechVortexOn === 'undefined' || (!leechVortexOn && !(leechVortexOutT > 0)) || !player.alive || state !== 'play') return;
  const cx = player.x, cy = player.y, spin = leechVortexT * 2.2;
  const outU = leechVortexOn ? 0 : 1 - leechVortexOutT / 0.2, fade = leechVortexOn ? 1 : Math.max(0, 1 - outU);
  const load = leechVortexOn ? (leechLoad || 0) : 0;
  const pt = (arm, ph, off) => {
    const e = ph * ph, r = TUNE.siphonR + (10 - TUNE.siphonR) * e;
    const a = spin + arm * TAU / 3 + e * 2.6 + (off || 0);
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Core heart: cached 28 px radial sprite, breathing with the hum's 0.7 Hz LFO.
  const pulse = 0.5 + 0.5 * Math.sin(leechVortexT * TAU * 0.7);
  ctx.globalAlpha = (0.18 + 0.12 * pulse) * fade;
  const coreIm = leechCoreSprite(); if (coreIm) ctx.drawImage(coreIm, cx - 14, cy - 14, 28, 28);
  // Six open reach ticks at the true pull edge, counter-rotating.
  ctx.strokeStyle = '#a43cff'; ctx.lineWidth = 2; ctx.globalAlpha = 0.22 * fade;
  for (let i = 0; i < 6; i++) {
    const a = -spin * 0.55 + i * TAU / 6;
    ctx.beginPath(); ctx.arc(cx, cy, TUNE.siphonR, a, a + 8 * Math.PI / 180); ctx.stroke();
  }
  // Arms share the motes' eased curve; dashes scroll inward, width/heat grow toward the core.
  const scroll = (leechVortexT * 6) % 1;
  for (let arm = 0; arm < 3; arm++) {
    for (let j = 0; j < 18; j++) {
      const u0 = ((j + scroll) % 18) / 18, u1 = Math.min(1, u0 + 0.72 / 18);
      if (u1 <= u0) continue;
      const [x0, y0] = pt(arm, u0), [x1, y1] = pt(arm, u1);
      ctx.strokeStyle = u0 >= 0.75 ? '#e0b0ff' : u0 >= 0.5 ? '#a43cff' : '#6a1fd0';
      ctx.globalAlpha = Math.min(0.45, (u0 >= 0.75 ? 0.35 : 0.27 + 0.13 * u0) + load) * fade;
      ctx.lineWidth = 1 + 2 * u0;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
  }
  // 24 deterministic motes ride the arms: ultraviolet glow, 2x2 lilac pixel head, 3-sample comet tail.
  const glow = wpnGlowSprite(SPLASH_RAMP.ultraviolet);
  for (let i = 0; i < 24; i++) {
    const arm = i % 3, off = ((i * 37) % 7 - 3) * 0.015;
    let ph = (leechVortexT / 0.5 + i / 24) % 1;
    if (!leechVortexOn) ph = Math.max(0, ph - outU * 0.35);   // exhale: motes drift back outward
    const tailA = [0.35, 0.2, 0.1];
    for (let k = 0; k < 3; k++) {
      const tp = ph - 0.04 * (k + 1); if (tp < 0) continue;
      const [tx, ty] = pt(arm, tp, off);
      ctx.globalAlpha = tailA[k] * fade; ctx.fillStyle = '#a43cff';
      ctx.fillRect(Math.round(tx / PXS) * PXS - 1, Math.round(ty / PXS) * PXS - 1, 2, 2);
    }
    const [x, y] = pt(arm, ph, off), d = 10 + ph * 7;
    const aIn = 0.3 * (0.35 + 0.65 * ph) * (ph > 0.88 ? (1 - ph) / 0.12 : 1);
    ctx.globalAlpha = Math.min(0.45, aIn + load * 0.5) * fade;
    if (glow) ctx.drawImage(glow, x - d / 2, y - d / 2, d, d);
    ctx.globalAlpha = Math.min(0.45, 0.42 * (0.35 + 0.65 * ph)) * fade; ctx.fillStyle = '#e0b0ff';
    ctx.fillRect(Math.round(x / PXS) * PXS - 1, Math.round(y / PXS) * PXS - 1, 2, 2);
  }
  // Gulp: three broken arcs contract 20 -> 6 px when a graft lands while siphoning.
  if (leechGulpT > 0 && leechVortexOn) {
    const u = 1 - leechGulpT / 0.2, r = 20 + (6 - 20) * u;
    ctx.strokeStyle = '#e0b0ff'; ctx.lineWidth = 2; ctx.globalAlpha = 0.35 * (1 - u * 0.55);
    for (let i = 0; i < 3; i++) { const a = spin + i * TAU / 3; ctx.beginPath(); ctx.arc(cx, cy, r, a, a + 0.9); ctx.stroke(); }
  }
  // Inhale: 12 radial streaks rush 60 px -> core over 0.25 s (Pat approved Claude's spec).
  if (leechInhaleT > 0 && leechVortexOn) {
    const u = 1 - leechInhaleT / 0.25, e = u * u, r = 60 + (10 - 60) * e;
    ctx.strokeStyle = '#e0b0ff'; ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 + u * 0.7;
      ctx.globalAlpha = 0.4 * Math.sin(Math.PI * Math.min(1, u));
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r + 10), cy + Math.sin(a) * (r + 10));
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
function drawShots() {
  drawLeechVortex();
  // LEECH siphon threads (#11): one smooth curve per pulled seed, muzzle to bullet, low alpha, under the
  // bullets. No ring or cone round the ship; pulled seeds stay pink (colour means graftable).
  if (typeof leechOn === 'function' && leechOn() && focusing && player.alive && state === 'play') {
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.lineCap = 'round';
    for (const b of eBullets) {
      if (!b.sipT || t - b.sipT > 0.08 || b.life <= 0) continue;
      const mx = player.x + (b.sipSd || 1) * 9, my = player.y - 46;
      const cx = (mx + b.x) / 2 + (b.sipSd || 1) * 6, cy = (my + b.y) / 2;
      ctx.strokeStyle = 'rgba(164,60,255,0.16)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(cx, cy, b.x, b.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(224,176,255,0.3)';
      ctx.beginPath(); ctx.moveTo((mx + cx) / 2, (my + cy) / 2); ctx.quadraticCurveTo(cx, cy, b.x, b.y); ctx.stroke();
    }
    ctx.restore();
  }
  drawLockOn(); drawBioMarks();
  ctx.globalCompositeOperation = 'lighter';
  pkDraw();
  if (pixBullets()) {
    if (READ.shots) ctx.globalAlpha = 0.6;
    // Dec 12 (Pat: "we need to tune the size of the weapon effects... The games we are using for influence have big
    // effects no?"): on the hunter ship every player shot is drawn half again as big (Focus 1.75x), length and width,
    // still on the art grid (pxLine snaps) and still under the enemy bullets; hit areas are unchanged
    const big = wpnOn() ? (focusing ? 1.75 : 1.5) : 1;
    const wo = wpnOn();
    const one = (s) => {
      if (s.kind === 'needle') { ctx.fillStyle = '#ffb347'; pxLine(s.x, s.y - 2, s.x - s.vx * 0.004, s.y + 2, 0.5 * shotK()); return; }
      if (wo && WPN_STRAIGHT[s.kind || 'main']) wpnSheath(s);
      if (drawShipShot(s)) return;
      if (wo) { drawWpnMain(s); return; }
      drawMainShot(s, pbArt() ? SPR['pb_shot_' + (Math.floor(t * 14 + s.x * 0.3) & 1)].im : PB.shot);
    };
    const at = (s, ox, oy, fn) => {   // the shot's own frame: a straight shot leans with its flight and is drawn wide
      if (big === 1) return fn();
      const st = wo && WPN_STRAIGHT[s.kind || 'main'], kx = big * (st ? WPN_WIDE() : 1);
      ctx.save(); ctx.translate(s.x + ox, s.y + oy); ctx.scale(kx, big); ctx.translate(-s.x, -s.y); fn(); ctx.restore();
    };
    for (const s of shots) {
      if (wo && shotFx() && WPN_STRAIGHT[s.kind || 'main']) {   // two after-images, back along the flight
        const a0 = ctx.globalAlpha, vx = s.vx || 0, vy = s.vy || -1000;
        for (const [g, al] of [[2, 0.16], [1, 0.34]]) { ctx.globalAlpha = a0 * al; at(s, -vx * 0.014 * g, -vy * 0.014 * g, () => one(s)); }
        ctx.globalAlpha = a0;
      }
      at(s, 0, 0, () => one(s));
    }
    ctx.globalAlpha = 1;
    for (const s of shards) pixDraw(PB.shard[1][dir16(s.vx, s.vy)], s.x, s.y);
    ctx.globalCompositeOperation = 'source-over';
    return;
  }
  for (const s of shots) drawShipShot(s);
  const sk = shotK();   // Dec 10 (Pat): the non-pixel main shot is thicker too, and thicker still on Focus
  ctx.fillStyle = 'rgba(90,255,190,0.45)';
  for (const s of shots) { if (s.kind === 'talon' || s.kind === 'spear' || s.kind === 'lock' || s.kind === 'shear' || s.kind === 'scythe' || s.kind === 'wing' || s.kind === 'lance' || s.kind === 'pearl') continue; ctx.beginPath(); ctx.ellipse(s.x, s.y, 2.2 * sk, 7 * sk, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#eafff4';
  for (const s of shots) { if (s.kind === 'talon' || s.kind === 'spear' || s.kind === 'lock' || s.kind === 'shear' || s.kind === 'scythe' || s.kind === 'wing' || s.kind === 'lance' || s.kind === 'pearl') continue; ctx.beginPath(); ctx.moveTo(s.x, s.y - 7 * sk); ctx.lineTo(s.x + 0.9 * sk, s.y + 3 * sk); ctx.lineTo(s.x - 0.9 * sk, s.y + 3 * sk); ctx.fill(); }
  for (const s of shards) {
    const a = Math.atan2(s.vy, s.vx);
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a);
    ctx.fillStyle = 'rgba(255,179,71,0.55)';   // Q5: release missiles always gold, never green
    ctx.beginPath(); ctx.ellipse(-2, 0, 8, 3.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fffbea'; ctx.beginPath(); ctx.ellipse(1, 0, 4, 1.4, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
}
// v35: a tinted seed's halo, baked once per colour
const TH = {};
function tintHalo(k) {
  if (k in TH) return TH[k];
  const c = TINT_HALO[k]; if (!c) return (TH[k] = null);
  return (TH[k] = pixBake(16, 16, g => { const rg = g.createRadialGradient(0, 0, 3, 0, 0, 7); rg.addColorStop(0, 'rgba(' + c + ',0.55)'); rg.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = rg; g.fillRect(-8, -8, 16, 16); }, ['#' + c.split(',').map(v => (+v).toString(16).padStart(2, '0')).join('')], [0, 0.18, 0.4]) || null);
}
// Dec 14 eggs (issue #5): cracks in last 0.4s along fixed hatch angles, bright lines on the orb
function drawEggCracks() {
  ctx.save(); ctx.strokeStyle = '#fff0f6'; ctx.lineWidth = 1.2;
  for (const b of eBullets) if (b.cracks && b.pop && b.age >= b.pop - 0.4) {
    const k = (b.age - (b.pop - 0.4)) / 0.4;
    for (const a of b.cracks) { ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + Math.cos(a) * (4 + 5 * k), b.y + Math.sin(a) * (4 + 5 * k)); ctx.stroke(); }
  }
  ctx.restore();
}
// Dec 14 echo ghosts (#5): hollow pink outline only while ghost (no fill, no rim, no halo = not yet real);
// ring shrinks toward solidify, then pop spark in bulletMove. Never grazeable-looking before solid.
function drawEchoGhosts() {
  ctx.save();
  for (const b of eBullets) if (b.echo && b.ghost) {
    const k = Math.max(0, Math.min(1, 1 - b.echoT / 1.1)), R = 7 - 2 * k;
    ctx.globalAlpha = 0.35 + 0.45 * k; ctx.strokeStyle = '#ff9cc8'; ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(b.x, b.y, R, 0, TAU); ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 0.5 + 0.5 * k; ctx.strokeStyle = '#fff0f6'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(b.x, b.y, 2.2, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}
function drawBoneLances() {
  // Q6 (Pat): Stinger heavier with strong black outline + real arrowhead, not a needle.
  for (const b of eBullets) if (b.lance && b.life > 0) {
    const sp = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp, nx = -uy, ny = ux;
    const P = (u, n) => [b.x + ux * u + nx * n, b.y + uy * u + ny * n];
    const head = (grow) => { ctx.beginPath();
      const pts = [[20 + grow, 0], [10, 7 + grow], [12, 2], [12, -2], [10, -7 - grow]];
      pts.forEach(([u, n], i) => { const [x, y] = P(u, n); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.closePath(); ctx.fill(); };
    ctx.save();
    for (let g = 2; g >= 1; g--) { ctx.globalAlpha = 0.10 + 0.06 * (2 - g); ctx.fillStyle = '#ff2a3c';
      pxLine(b.x - ux * (20 + g * 7), b.y - uy * (20 + g * 7), b.x + ux * (20 - g * 3), b.y + uy * (20 - g * 3), 2); }
    ctx.globalAlpha = 1;
    // outline silhouette first, 2px wider every side than body, under all colour
    ctx.fillStyle = 'rgba(6,2,10,0.85)';
    pxLine(b.x - ux * 22, b.y - uy * 22, b.x + ux * 14, b.y + uy * 14, 6);
    head(2);
    for (const sd of [-1, 1]) for (const u of [-12, -4, 4]) { const [x0,y0]=P(u,0),[x1,y1]=P(u-7,sd*9); pxLine(x0,y0,x1,y1,2); }
    // shaft 8px: dark edge, red body 4px, pale core 2px to tip
    ctx.fillStyle = '#5d0a14'; pxLine(b.x - ux * 20, b.y - uy * 20, b.x + ux * 12, b.y + uy * 12, 4);
    ctx.fillStyle = '#d4202f'; pxLine(b.x - ux * 18, b.y - uy * 18, b.x + ux * 12, b.y + uy * 12, 2);
    head(0);
    ctx.fillStyle = '#ffd0d4'; pxLine(b.x - ux * 8, b.y - uy * 8, b.x + ux * 19, b.y + uy * 19, 1);
    for (const sd of [-1, 1]) for (const u of [-12, -4, 4]) { ctx.fillStyle = '#a51222'; const [x0,y0]=P(u,0),[x1,y1]=P(u-6,sd*7); pxLine(x0,y0,x1,y1,1); }
    ctx.restore();
  }
}
function drawEBullets() {
  // v35: a leech's clot throbs red, faster as it nears bursting, so it reads as "about to pop"
  for (const b of eBullets) if (b.clot) { const k = Math.min(1, b.age / 0.95), th = 0.5 + 0.5 * Math.sin(b.age * (10 + 22 * k)); glowDot(b.x, b.y, 9 + 5 * k + 3 * th, 'rgba(255,45,70,' + (0.35 + 0.35 * th).toFixed(2) + ')'); }
  if (pixBullets()) {
    const BG = boldOn(), pixDraw = BG ? (c, x, y) => pixDraw0(bold(c), x, y) : pixDraw0, pixDrawK = BG ? (c, x, y, k) => pixDrawK0(bold(c), x, y, k) : pixDrawK0;
    // Dec 4: the halo goes under the dark rim, so the glow can't wash the rim out over pale steel or pink flesh
    ctx.globalCompositeOperation = 'lighter';
    for (const b of eBullets) if (!b.lance && !b.scorch && !b.vine && !(b.echo && b.ghost)) pixDraw(b.thorn ? PB.thornHalo : (b.tint && tintHalo(b.tint)) || PB.seedHalo, b.x, b.y);
    ctx.globalCompositeOperation = 'source-over';
    // Dec 11 (Pat: "trim the black circles so the border traces the shape of the bullet"): with the hand-pixelled sheet
    // each shot's dark rim is its own silhouette grown a pixel or two (ink, below), drawn for every shot before any
    // shot body, so a rim never covers a neighbour. The old round rim stays for the baked vector fallback.
    const ebSprite = (b, ph) => {
      if (b.thorn) return [SPR['pb_thorn' + dir16(b.vx, b.vy) + '_' + (ph & 1)].im];
      const tp = b.tint && SPR['pb_' + b.tint + '_seed_0'] ? 'pb_' + b.tint + '_' : 'pb_';
      // v36: the new boss shapes (diamond, halo, needle, barbed vine bud), in the boss's colour where it has them
      // v37: the Choir's sung note swells and shrinks on its own clock
      if (b.look === 8) { const sk = SPR['pb_fr_shell' + dir16(b.vx, b.vy) + '_' + (ph & 1)]; if (sk) return [sk.im]; }
      // v46: the heavy orange pod, a molten core in a cracked crust
      if (b.look === 9 && SPR['pb_fr_pod_0']) return [SPR['pb_fr_pod_' + (ph & 3)].im, b.sk];
      // Dec 14 bio Stage 2: the spore, a pink pod under a wine crust that bursts into rice
      if (b.look === 10 && SPR['pb_spore_0']) return [SPR['pb_spore_' + (ph & 3)].im];
      if (b.look === 7) return [SPR['pb_note_' + ((Math.floor(b.life * 9 + b.x * 0.05) % 6 + 6) % 6)].im];
      if (b.look >= 3) {
        const tq = SPR[tp + 'ring_0'] ? tp : 'pb_', d = dir16(b.vx, b.vy);
        const k = b.look === 3 ? 'dia' + d + '_' + (ph & 1) : b.look === 4 ? 'ring_' + (ph & 3) : b.look === 5 ? 'ndl' + (d & 7) + '_' + (ph & 1) : 'vine' + d + '_' + (ph & 1);
        if (SPR[tq + k]) return [SPR[tq + k].im];
      }
      if (b.look === 1) return [SPR[tp + 'rice' + (dir16(b.vx, b.vy) & 7) + '_' + (ph & 1)].im];
      return [SPR[tp + (b.look === 2 ? 'orb_' : 'seed_') + (ph & 3)].im];
    };
    const traced = READ.rim && pbArt() && RIM_TRACE;
    if (READ.rim && !traced) {
      ctx.fillStyle = 'rgba(6,2,10,0.82)'; ctx.beginPath();   // Dec 4: darker and a little wider, so seeds read over pink flesh and pale steel
      for (const b of eBullets) { const R = ((b.r || 3) * (b.look === 2 || b.look >= 9 && b.look !== 7 && b.look <= 10 ? 1.5 : 1.1) + 2.9) * (BG && boldOk ? 1.8 : 1); ctx.moveTo(b.x + R, b.y); ctx.arc(b.x, b.y, R, 0, TAU); }
      ctx.fill();
    }
    if (pbArt()) {
      // v35/v47: each shot keeps its own frame offset, so a wall of them glitters instead of blinking in step
      for (const b of eBullets) if (!b.scorch && !b.vine && !(b.echo && b.ghost)) b.ph = Math.floor(t * 10 + (b.p0 ?? (b.p0 = Math.random() * 8)));
      if (traced) for (const b of eBullets) {
        if (b.lance || b.scorch || b.vine || (b.echo && b.ghost)) continue;
        const [im, k] = ebSprite(b, b.ph), c = ink(BG ? bold(im) : im, BG && boldOk ? RIM_BOLD : RIM_ART);
        if (c) { if (k) pixDrawK0(c, b.x, b.y, k); else pixDraw0(c, b.x, b.y); }
      }
      // v42: a furnace shell's tracer, a short hot streak behind it
      ctx.globalCompositeOperation = 'lighter';
      for (const b of eBullets) if (b.look === 8) {
        const sp = Math.hypot(b.vx, b.vy) || 1, L = Math.min(16, sp * 0.06), ux = b.vx / sp, uy = b.vy / sp;
        ctx.globalAlpha = 0.55; ctx.fillStyle = '#ff8a2a'; pxLine(b.x - ux * L, b.y - uy * L, b.x, b.y, 1.6);
        ctx.globalAlpha = 0.8; ctx.fillStyle = '#ffe2a0'; pxLine(b.x - ux * L * 0.45, b.y - uy * L * 0.45, b.x, b.y, 0.8);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      for (const b of eBullets) {
        if (b.lance) continue;
        if (b.scorch) { drawScorchShot(b); continue; }
        if (b.vine) { drawVineShot(b); continue; }
        if (b.echo && b.ghost) continue;
        const [im, k] = ebSprite(b, b.ph);
        if (k) pixDrawK(im, b.x, b.y, k); else pixDraw(im, b.x, b.y);
      }
      drawBoneLances(); drawEggCracks(); drawEchoGhosts(); return;
    }
    for (const b of eBullets) {
      if (b.lance) continue;
      if (b.scorch) { drawScorchShot(b); continue; }
      if (b.vine) { drawVineShot(b); continue; }
      if (b.thorn) { pixDraw(PB.thorn[dir16(b.vx, b.vy)], b.x, b.y); continue; }
      if (b.look === 1 || b.look === 3 || (b.look >= 5 && b.look !== 7 && b.look < 9)) { pixDraw(PB.rice[dir16(b.vx, b.vy) & 7], b.x, b.y); continue; }
      if (b.look === 2 || b.look === 4 || b.look === 7 || b.look >= 9) { pixDraw(PB.orb, b.x, b.y); continue; }
      pixDraw(PB.seedBody, b.x, b.y);
      pixDraw(PB.nucleus, b.x + Math.sin(b.life * 7) * 0.8, b.y + Math.cos(b.life * 7) * 0.8);
    }
    drawBoneLances(); drawEggCracks(); drawEchoGhosts(); return;
  }
  // seeds: soft spore cells with a nucleus. Thorns: dark barbed spines.
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,110,170,0.4)'; ctx.beginPath();
  for (const b of eBullets) if (!b.thorn) { ctx.moveTo(b.x + b.r + 2.5, b.y); ctx.arc(b.x, b.y, b.r + 2.5, 0, TAU); }
  ctx.fill();
  ctx.fillStyle = 'rgba(255,40,60,0.4)'; ctx.beginPath();
  for (const b of eBullets) if (b.thorn) { ctx.moveTo(b.x + b.r + 3, b.y); ctx.arc(b.x, b.y, b.r + 3, 0, TAU); }
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#3a0a22'; ctx.beginPath();
  for (const b of eBullets) if (!b.thorn && b.look !== 1) { const R = b.look === 2 || b.look === 9 ? b.r * 1.45 : b.r * 1.05; ctx.moveTo(b.x + R, b.y); ctx.arc(b.x, b.y, R, 0, TAU); }
  ctx.fill();
  for (const b of eBullets) if (!b.thorn && b.look === 1) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.fillStyle = '#3a0a22'; ctx.beginPath(); ctx.ellipse(0, 0, 6.6, 3.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e98ab4'; ctx.beginPath(); ctx.ellipse(0, 0, 5.6, 2.3, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff0f6'; ctx.beginPath(); ctx.ellipse(0.6, 0, 3.6, 0.9, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#ffc6dd'; ctx.beginPath();
  for (const b of eBullets) if (!b.thorn && b.look !== 1) { const R = b.look === 2 || b.look === 9 ? b.r * 1.25 : b.r * 0.8; ctx.moveTo(b.x + R, b.y); ctx.arc(b.x, b.y, R, 0, TAU); }
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,248,0.85)'; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.fillStyle = '#b8336e'; ctx.beginPath();
  for (const b of eBullets) if (!b.thorn && !b.look) { const ox = b.x + Math.sin(b.life * 7) * 0.8, oy = b.y + Math.cos(b.life * 7) * 0.8; ctx.moveTo(ox + b.r * 0.32, oy); ctx.arc(ox, oy, b.r * 0.32, 0, TAU); }
  ctx.fill();
  for (const b of eBullets) {
    if (!b.thorn || b.lance) continue;
    const a = Math.atan2(b.vy, b.vx), L = b.r * 2.8, w = b.r * 0.75;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
    ctx.fillStyle = '#d4202f'; ctx.strokeStyle = '#1e0004'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(0, -w); ctx.lineTo(-L * 0.25, -w * 2); ctx.lineTo(-L * 0.15, -w * 0.6); ctx.lineTo(-L * 0.7, 0);
    ctx.lineTo(-L * 0.15, w * 0.6); ctx.lineTo(-L * 0.25, w * 2); ctx.lineTo(0, w); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd0d4'; ctx.fillRect(0, -0.5, L * 0.6, 1);
    ctx.restore();
  }
  drawBoneLances(); drawEggCracks(); drawEchoGhosts();
}
// explosion colours: a fireball puff's age 0..1 picks how hot it still is
const FIRE = ['#fffef8', '#ffe2a8', '#ffaa38', '#fa6a1e', '#a8291a', '#4e1514'];   // the shared fire ramp (tools/art/onramps.py R['fire'])
const FIRE_AT = [0.1, 0.24, 0.42, 0.6, 0.78, 1.01];
function fireCol(a, hot) { let i = 0; while (a > FIRE_AT[i]) i++; return FIRE[Math.max(0, i - (hot || 0))]; }
// smoke, debris and fireballs, shared by both drawing modes; disc(x, y, r) draws a filled circle
function drawBlasts(disc, dot) {
  for (const q of parts) if (q.kind === 'smoke' && !(q.wait > 0)) {
    const a = 1 - q.life / q.max, r = q.size * (0.9 + 1.3 * Math.sqrt(a)), al = Math.min(1, a * 6) * (1 - a);
    ctx.globalAlpha = 0.55 * al; ctx.fillStyle = '#342a32'; disc(q.x, q.y, r);
    ctx.globalAlpha = 0.4 * al; ctx.fillStyle = '#4a3e46'; disc(q.x - r * 0.25, q.y - r * 0.3, r * 0.6);
  }
  ctx.globalAlpha = 1;
  for (const q of parts) if (q.kind === 'xp' && !(q.wait > 0)) spr(q.key + Math.min(q.n - 1, Math.floor((1 - q.life / q.max) * q.n)), q.x, q.y, 1, 0);
  ctx.globalAlpha = 1;
  for (const q of parts) if (q.kind === 'debris') {
    const k = q.life / q.max; ctx.globalAlpha = Math.min(1, k * 3); ctx.fillStyle = q.color; dot(q.x, q.y, q.size);
    if (q.burn && k > 0.35) { ctx.fillStyle = k > 0.7 ? '#ffe2a8' : '#ff8c26'; dot(q.x, q.y, Math.max(0.5, q.size * 0.5)); }
  }
  for (const q of parts) if (q.kind === 'plate') {
    const k = q.life / q.max; ctx.globalAlpha = Math.min(1, k * 2.5); spr(q.key, q.x, q.y, q.size, q.rot);
  }
  // v47: a bloom opening into its ring: the petals swell outward and fade, with a hot flash at the heart
  for (const q of parts) if (q.kind === 'bpop') {
    const a = 1 - q.life / q.max;
    ctx.globalAlpha = (1 - a) * (1 - a); spr(artOk(q.key) ? q.key : 'st_bloom', q.x, q.y, ENEMY_S * (1.3 + a * 1.4), a * 0.9);
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const q of parts) if (q.kind === 'bpop') {
    const a = 1 - q.life / q.max;
    ctx.globalAlpha = 0.9 * (1 - a); ctx.fillStyle = '#ffc6e0'; disc(q.x, q.y, 14 * (1 - a * 0.6));
    ctx.globalAlpha = 0.8 * (1 - a); ctx.fillStyle = '#fff6ea'; disc(q.x, q.y, 6 * (1 - a));
  }
  for (const q of parts) if (q.kind === 'plate') { const k = q.life / q.max; if (k > 0.55) { ctx.globalAlpha = (k - 0.55) / 0.45 * 0.7; ctx.fillStyle = '#ff8c26'; disc(q.x, q.y, 2.2 * q.size); } }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  for (const q of parts) if (q.kind === 'fire' && !(q.wait > 0)) {
    const a = 1 - q.life / q.max, r = q.size * (0.55 + 0.9 * Math.sqrt(a));
    ctx.globalAlpha = a > 0.78 ? (1 - a) / 0.22 : 1;
    ctx.fillStyle = fireCol(a); disc(q.x, q.y, r);
    if (a < 0.62) { ctx.fillStyle = fireCol(a, 1); disc(q.x - r * 0.22, q.y - r * 0.25, r * 0.55); }
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const q of parts) if (q.kind === 'fire' && !(q.wait > 0)) { const a = 1 - q.life / q.max; if (a < 0.35) { ctx.globalAlpha = 0.35 * (1 - a / 0.35); ctx.fillStyle = '#ff8c26'; disc(q.x, q.y, q.size * 1.7); } }
  for (const q of parts) if (q.kind === 'flash') { const a = 1 - q.life / q.max; ctx.globalAlpha = 1 - a; ctx.fillStyle = '#fff6dc'; disc(q.x, q.y, q.size * (0.5 + 0.9 * a)); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}
// Dec 7, hit feedback art step: a hit spark cools down the shared fire ramp as it flies, drawn solid (no see-through
// blending), and steel chips stay solid until they wink out
const HS_RAMP = ['#fffef8', '#ffe2a8', '#ffcc6e', '#ff8c26', '#e04a16'];
function drawHits(dot) {
  for (const q of parts) {
    if (q.kind === 'hs') { const a = 1 - q.life / q.max; ctx.fillStyle = q.color || HS_RAMP[Math.min(4, Math.floor(a * 5))]; dot(q.x, q.y, 1); }   // Dec 16: part hits tint existing sparks amber
    else if (q.kind === 'spl') {   // a splash droplet with a one-step tail, cooling down its shot's ramp
      const a = 1 - q.life / q.max, r = q.ramp, i = Math.min(r.length - 2, Math.floor(a * (r.length - 1)));
      ctx.fillStyle = r[Math.min(r.length - 1, i + 2)]; dot(q.x - q.vx * 0.03, q.y - q.vy * 0.03, 1);
      ctx.fillStyle = r[i + 1]; dot(q.x - q.vx * 0.015, q.y - q.vy * 0.015, 1);
      ctx.fillStyle = r[i]; dot(q.x, q.y, q.big && a < 0.7 ? 2 : 1);
    }
    else if (q.kind === 'splat') {   // the flat splat where the shot lands, opening out along the surface
      const a = 1 - q.life / q.max, r = q.ramp, L = Math.round(1 + q.size * Math.sqrt(a)), c = Math.cos(q.ang), d = Math.sin(q.ang);
      ctx.fillStyle = r[a < 0.5 ? 2 : 3]; for (let j = -L; j <= L; j++) dot(q.x + c * j, q.y + d * j, Math.abs(j) < L * 0.6 ? 2 : 1);
      ctx.fillStyle = r[a < 0.5 ? 1 : 2]; for (let j = -L + 1; j < L; j++) dot(q.x + c * j, q.y + d * j, 1);
      ctx.fillStyle = r[0]; dot(q.x, q.y, a < 0.5 ? 3 : 2);
    }
    else if (q.kind === 'chip') { if (q.life / q.max > 0.15) { ctx.fillStyle = q.color; dot(q.x, q.y, q.size); } }
    else if (q.kind === 'wst') {   // the hunter ship's impact star: a cross in the weapon's ramp, white heart, diagonal glints
      const k = q.life / q.max, r = q.ramp, L = Math.max(1, Math.round(q.size * (0.45 + 0.55 * k))), D = Math.round(L * 0.45);
      ctx.fillStyle = r[k > 0.5 ? 2 : 3]; for (let i = 1; i <= L; i++) { dot(q.x + i, q.y, 1); dot(q.x - i, q.y, 1); dot(q.x, q.y + i, 1); dot(q.x, q.y - i, 1); }
      ctx.fillStyle = r[k > 0.5 ? 1 : 2]; for (let i = 1; i <= Math.ceil(L * 0.55); i++) { dot(q.x + i, q.y, 1); dot(q.x - i, q.y, 1); dot(q.x, q.y + i, 1); dot(q.x, q.y - i, 1); }
      for (let i = 1; i <= D; i++) { dot(q.x + i, q.y + i, 1); dot(q.x - i, q.y + i, 1); dot(q.x + i, q.y - i, 1); dot(q.x - i, q.y - i, 1); }
      ctx.fillStyle = r[0]; dot(q.x, q.y, k > 0.5 ? 3 : 2);
    }
    else if (q.kind === 'hit') {   // a four-point star: a white heart and arms that shrink, the arms cooling a step
      const k = q.life / q.max, L = Math.max(1, Math.round(q.size * k));
      ctx.fillStyle = k > 0.5 ? '#ffe2a8' : '#ffcc6e';
      for (let i = 1; i <= L; i++) { dot(q.x + i, q.y, 1); dot(q.x - i, q.y, 1); dot(q.x, q.y + i, 1); dot(q.x, q.y - i, 1); }
      ctx.fillStyle = '#fffef8'; dot(q.x, q.y, k > 0.5 ? 2 : 1);
    }
  }
}
function drawParts() {
  if (PIX) return drawPartsPix();
  for (const q of parts) if (q.kind === 'goo') { const k = q.life / q.max; q.vy += 3; ctx.fillStyle = 'rgba(152,31,49,' + (0.7 * k).toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.size * 0.7, q.size, Math.atan2(q.vy, q.vx) + Math.PI / 2, 0, TAU); ctx.fill(); }
  drawBlasts((x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }, (x, y, z) => ctx.fillRect(x - z / 2, y - z / 2, z, z));
  ctx.globalAlpha = 1; drawHits((x, y, z) => ctx.fillRect(x - z / 2, y - z / 2, z, z));
  ctx.globalCompositeOperation = 'lighter';
  for (const q of parts) {
    const k = q.life / q.max;
    if (q.kind === 'spark' || q.kind === 'sip') { ctx.globalAlpha = k; ctx.fillStyle = q.color; ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size); }
    else if (q.kind === 'leechmote') { const u = 1 - q.life / q.max; ctx.save(); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = Math.min(1, q.life / q.max * 2) * 0.55; { const gi = wpnGlowSprite(['#fff0f6', '#ffc4e2', '#ff69b4', '#c2187a', '#5c0a38']); if (gi) ctx.drawImage(gi, q.x - q.size / 2, q.y - q.size / 2, q.size, q.size); } ctx.globalAlpha = Math.min(1, q.life / q.max * 2) * 0.55 * u; { const gi = wpnGlowSprite(SPLASH_RAMP.ultraviolet); if (gi) ctx.drawImage(gi, q.x - q.size / 2, q.y - q.size / 2, q.size, q.size); } ctx.restore(); }
    else if (q.kind === 'goldbit') bioShardDraw(q, (x, y, r) => ctx.fillRect(x - r, y - r, 2 * r, 2 * r));
    else if (q.kind === 'twk') drawTwinkle(q, k, (x1, y1, x2, y2, w) => { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); });
    else if (q.kind === 'ring') { ctx.globalAlpha = k * (q.fa || 1); ctx.strokeStyle = q.color || '#fff6dc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (1.2 - k), 0, TAU); ctx.stroke(); }
    else if (q.kind === 'muzzle') { ctx.globalAlpha = k * (q.fa || 1); ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (1.4 - k * 0.6), 0, TAU); ctx.fill(); }
    else if (q.kind === 'crack') { ctx.globalAlpha = k; ctx.strokeStyle = q.color; ctx.lineWidth = q.size * (0.4 + k); ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x2, q.y2); ctx.stroke(); }
    else if (q.kind === 'wave') { const wr = q.size * (1.05 - k * (q.clear ? 0.4 : 0.6)); if (q.clear) { ctx.globalAlpha = k * 0.2; ctx.fillStyle = '#ffd79a'; ctx.beginPath(); ctx.arc(player.x, player.y, wr, 0, TAU); ctx.fill(); } ctx.globalAlpha = k * 0.7; ctx.strokeStyle = '#ffd79a'; ctx.lineWidth = 2 + 4 * k; ctx.beginPath(); ctx.arc(player.x, player.y, wr, 0, TAU); ctx.stroke(); }   // Dec 10 (Pat): a clearing wave starts at 0.65 of its size, so the ring is the edge of what's being cleared; decorative waves keep 0.45. The filled disc under a clearing wave makes the release read as a blast, not a circle.
    else if (q.kind === 'halo') { ctx.globalAlpha = k * 0.12; ctx.fillStyle = '#ffd79a'; ctx.beginPath(); ctx.arc(player.x, player.y, q.size, 0, TAU); ctx.fill(); }   // Dec 10 (Pat): the glow that lingers at a release wave's full reach after the ring passes
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for (const q of parts) if (q.kind === 'text') { const sz = q.size || 10, pop = sz >= 12 ? 1 + 0.5 * Math.exp(-(1 - q.life / q.max) * 9) : 1; ctx.globalAlpha = clamp(q.life / q.max * 2, 0, 1); txt(q.txt, q.x, q.y, sz * pop, q.color, 'center', FM, 600); }   // Dec 15: big popups scale-pop in and settle
  ctx.globalAlpha = 1;
}

// pixel mode: the same particles on the pixel grid, with stepped fades
// a four-point star that opens and closes, with a white heart and short diagonal glints
function drawTwinkle(q, k, line) {
  const a = 1 - k, s = Math.sin(Math.min(1, a * 1.15) * Math.PI), L = 1.5 + 6.5 * s, r = q.rot + a * 0.8;
  ctx.globalAlpha = Math.min(1, k * 2.5) * 0.9; ctx.fillStyle = q.color;
  for (const o of [0, Math.PI / 2]) { const c = Math.cos(r + o) * L, d = Math.sin(r + o) * L; line(q.x - c, q.y - d, q.x + c, q.y + d, 1); }
  for (const o of [Math.PI / 4, -Math.PI / 4]) { const c = Math.cos(r + o) * L * 0.4, d = Math.sin(r + o) * L * 0.4; line(q.x - c, q.y - d, q.x + c, q.y + d, 1); }
  ctx.fillStyle = '#ffffff'; ctx.globalAlpha = Math.min(1, k * 2.5);
  for (const o of [0, Math.PI / 2]) { const c = Math.cos(r + o) * L * 0.45, d = Math.sin(r + o) * L * 0.45; line(q.x - c, q.y - d, q.x + c, q.y + d, 1); }
}
// Dec 7, hit feedback art step: every particle (sparks, chips, hit stars, rings, cracks, smoke, fire) steps in whole art
// pixels, the sprites' own grid (style guide rule 1); they used to step in screen pixels, half an art pixel
function artDot(x, y, z) {
  const m = (ctx.getTransform && ctx.getTransform()) || { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, dx = m.a * x + m.c * y + m.e, dy = m.b * x + m.d * y + m.f, s = Math.hypot(m.a, m.b), q = Math.max(1, Math.round(s)), n = Math.max(1, Math.round(z * s / q));
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillRect(Math.round(dx / q - n / 2) * q, Math.round(dy / q - n / 2) * q, n * q, n * q); ctx.setTransform(m);
}
function drawPartsPix() {
  const pa = PX_ART; PX_ART = true;
  for (const q of parts) if (q.kind === 'goo') { const k = q.life / q.max; q.vy += 3; ctx.fillStyle = '#981f31'; ctx.globalAlpha = 0.7 * k; pxDisc(q.x, q.y, q.size * 0.85); }
  drawBlasts((x, y, r) => pxDisc(x, y, r), artDot);
  ctx.globalAlpha = 1; drawHits(artDot);
  ctx.globalCompositeOperation = 'lighter';
  for (const q of parts) {
    const k = q.life / q.max;
    if (q.kind === 'spark' || q.kind === 'sip') { ctx.globalAlpha = qa(k); ctx.fillStyle = q.color; artDot(q.x, q.y, q.size * 0.75); }
    else if (q.kind === 'leechmote') { const u = 1 - q.life / q.max; ctx.save(); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = Math.min(1, q.life / q.max * 2) * 0.55; { const gi = wpnGlowSprite(['#fff0f6', '#ffc4e2', '#ff69b4', '#c2187a', '#5c0a38']); if (gi) ctx.drawImage(gi, q.x - q.size / 2, q.y - q.size / 2, q.size, q.size); } ctx.globalAlpha = Math.min(1, q.life / q.max * 2) * 0.55 * u; { const gi = wpnGlowSprite(SPLASH_RAMP.ultraviolet); if (gi) ctx.drawImage(gi, q.x - q.size / 2, q.y - q.size / 2, q.size, q.size); } ctx.restore(); }
    else if (q.kind === 'goldbit') bioShardDraw(q, artDot);
    else if (q.kind === 'ring') { ctx.globalAlpha = k * (q.fa || 1); ctx.fillStyle = q.color || '#fff6dc'; pxDisc(q.x, q.y, q.size * (1.2 - k), 1.5); }
    else if (q.kind === 'muzzle') { ctx.globalAlpha = k * (q.fa || 1); ctx.fillStyle = q.color; pxDisc(q.x, q.y, q.size * (1.4 - k * 0.6)); }
    else if (q.kind === 'crack') { ctx.globalAlpha = qa(k); ctx.fillStyle = q.color; pxLine(q.x, q.y, q.x2, q.y2, q.size * (0.4 + k)); ctx.fillStyle = '#ffffff'; pxLine(q.x, q.y, q.x2, q.y2, q.size * 0.35 * k); }
    else if (q.kind === 'wave') { const wr = q.size * (1.05 - k * (q.clear ? 0.4 : 0.6)); if (q.clear) { ctx.globalAlpha = k * 0.2; ctx.fillStyle = '#ffd79a'; pxDisc(player.x, player.y, wr); } ctx.globalAlpha = k * 0.7; ctx.fillStyle = '#ffd79a'; pxDisc(player.x, player.y, wr, 1.5 + 3 * k); }   // Dec 10 (Pat): clearing wave starts at 0.65, decorative waves keep 0.45 — see the non-pixel branch above
    else if (q.kind === 'halo') { ctx.globalAlpha = k * 0.12; ctx.fillStyle = '#ffd79a'; pxDisc(player.x, player.y, q.size); }   // Dec 10 (Pat): the glow that lingers at a release wave's full reach after the ring passes
    else if (q.kind === 'twk') drawTwinkle(q, k, (x1, y1, x2, y2, w) => pxLine(x1, y1, x2, y2, w));
  }
  PX_ART = pa;
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for (const q of parts) if (q.kind === 'text') { const sz = q.size || 10, pop = sz >= 12 ? 1 + 0.5 * Math.exp(-(1 - q.life / q.max) * 9) : 1; ctx.globalAlpha = clamp(q.life / q.max * 2, 0, 1); txt(q.txt, q.x, q.y, sz * pop, q.color, 'center', FM, 600); }   // Dec 15: big popups scale-pop in and settle
  ctx.globalAlpha = 1;
}

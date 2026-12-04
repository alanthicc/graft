// ---------- drawing: the steel-and-veins set (v19) ----------
// Every ship is hard steel plating lit from the upper left, with red graft veins and a heart showing through.
// Each function returns false when its art is missing, so the older drawing takes over.
const VEIN_DK = '#3a0d16', VEIN = '#b3243a', VEIN_HI = '#ff5a6e';
function vein(x0, y0, x1, y1, w, ph) {
  ctx.fillStyle = fc(VEIN_DK); tLine(x0, y0, x1, y1, (w || 1) * 2);
  ctx.fillStyle = fc(VEIN); tLine(x0, y0, x1, y1, w || 1);
  if (ph !== undefined) { const u = ((t * 0.8 + ph) % 1); ctx.fillStyle = fc(VEIN_HI); tDisc(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 0.8); }
}
function heartGlow(x, y, r, a) { glowDot(x, y, r, 'rgba(255,90,110,' + clamp(a, 0, 1).toFixed(2) + ')'); }

// Dec 1: the Gemini bloom's spin frames cover a whole turn (its tendril breaks the five-way symmetry); must match export.py
const BLOOM_FR = 75, BLOOM_ARC = TAU, HUSK_FR = 8;
function steelDrone(e) {
  if (!artOk('st_drone')) return false;
  // v34: drawn upright and pixel-snapped, so its edges stay steady; it bobs a pixel instead of tilting
  const ph = e.x0 || 0, by = Math.round(Math.sin(e.t * 3 + ph) * 0.9) * 0.5;
  spr('st_drone', e.x, e.y + by, 1, 0);
  sprGlow('st_drone_glow', e.x, e.y + by, 1, 0, 0.5 + 0.4 * Math.sin(e.t * 7 + ph));
  heartGlow(e.x, e.y, 6, 0.35 + 0.25 * Math.sin(e.t * 7 + ph));
  return true;
}
function steelSower(e) {
  if (!artOk('st_sower3_f0')) return false;
  // Dec 3 (Pat's Gemini seed drill): shut, the outer blades cross over the eye and the inner ones close in a beak
  // with the drill tip; the blades swing open round the seed cluster for each volley (drawn frames, 0 shut to 6 open)
  const op = sowerOpen(e), fr = Math.round(op * 6);
  spr('st_sower3_f' + fr, e.x, e.y, 1);
  const pu = sowerPulse(e);
  sprGlow('st_sower3_f' + fr + '_glow', e.x, e.y, 1, 0, 0.35 + 0.55 * op + 0.35 * pu);
  heartGlow(e.x, e.y, 10, 0.1 + 0.3 * op + 0.35 * pu);
  return true;
}
// how far the sower's blades are open. Dec 3 (Pat: "it looks like it's dancing"): the blades used to swing open and
// shut for every volley; now they open once, slowly, before the first volley, stay open while it sows, and close as
// it leaves. Each volley shows as a pulse of the eye's glow instead.
function sowerOpen(e) {
  const ss = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
  return ss((e.t - 0.2) / 0.6) * ss((8.4 - e.t) / 0.6);
}
function sowerPulse(e) {
  if (e.mode === 'helix') return 0.5 + 0.5 * Math.sin(e.t * 9);
  const per = e.mode === 'rose' ? 1.5 : 1.15, since = per - e.shotT;
  return e.t > 0.8 && e.t < 8.2 ? Math.max(0, 1 - since / 0.35) : 0;
}
function steelNeedler(e) {
  if (!artOk('st_needler') || !artOk('st_needler_wL')) return false;
  const warn = e.phase === 1 && e.t < 0.35, by = e.y + Math.sin(e.t * 4) * 0.4;
  // blades fold back as it dives, spread while it hovers
  const fold = e.phase === 1 ? 0.35 : 0.08 * Math.sin(e.t * 5);
  // each wing turns about its hinge, which the art pipeline stores as the sprite's px/py
  const hL = ART_DIM.st_needler_wL, hR = ART_DIM.st_needler_wR;
  spr('st_needler_wL', e.x + hL.px, by + hL.py, 1, fold + 0.0001); spr('st_needler_wR', e.x + hR.px, by + hR.py, 1, -fold - 0.0001);
  sprGlow('st_needler_wL_glow', e.x + hL.px, by + hL.py, 1, fold + 0.0001, 0.6); sprGlow('st_needler_wR_glow', e.x + hR.px, by + hR.py, 1, -fold - 0.0001, 0.6);
  spr('st_needler', e.x, by, 1);
  sprGlow('st_needler_glow', e.x, by, 1, 0, 0.55 + 0.35 * Math.sin(e.t * 6) + (warn ? 0.8 : 0));
  if (warn && Math.floor(t * 20) % 2) glowDot(e.x, by + 25, 9, 'rgba(255,80,90,0.9)');
  return true;
}
function steelBloom(e) {
  if (!artOk('st_bloom')) return false;
  // v34: the spin plays drawn frames (BLOOM_FR steps of BLOOM_ARC) instead of rotating a bitmap
  const sp = e.sp ?? e.t * 2.2, w = e.wind || 0, sc = 1 + w * w * 0.28;
  const fr = Math.floor(sp / BLOOM_ARC * BLOOM_FR) % BLOOM_FR, rot = fr * BLOOM_ARC / BLOOM_FR, key = 'st_bloom_r' + fr;
  if (artOk(key)) spr(key, e.x, e.y, sc, 0); else spr('st_bloom', e.x, e.y, sc, sp);
  sprGlow('st_bloom_glow', e.x, e.y, sc, rot || 0.0001, 0.6 + 0.3 * Math.sin(t * 8 + e.x) + w * 0.6);
  glowDot(e.x, e.y, 6 + w * w * 10, 'rgba(255,' + Math.round(170 - w * 60) + ',' + Math.round(60 + w * 120) + ',' + (0.3 + 0.2 * Math.sin(t * (8 + w * 22) + e.x) + w * 0.35).toFixed(2) + ')');   // v43: an amber gem; v47 it flushes pink and pulses fast as it winds up
  return true;
}
function steelHusk(e) {
  if (!artOk('st_husk')) return false;
  ctx.save(); ctx.translate(e.x, e.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; bioDisc(3, 4, 23);
  const hk = 'st_husk_f' + (Math.floor((e.t || 0) * 0.6 / (TAU / 6) * HUSK_FR) % HUSK_FR);   // v34: the inner gun ring turns
  spr(artOk(hk) ? hk : 'st_husk', 0, 0, 1);
  sprGlow('st_husk_glow', 0, 0, 1, 0, 0.45 + 0.3 * Math.sin(t * 3 + e.x));
  const a = aim(e.x, e.y), hot = thornsOn(), ix = Math.cos(a) * 2.2, iy = Math.sin(a) * 2.2;
  glowDot(ix, iy, 11, hot ? 'rgba(255,60,80,0.8)' : 'rgba(255,90,110,0.6)');
  ctx.fillStyle = fc(hot ? '#ff3b4e' : '#ff5a6e'); bioDisc(ix, iy, 3.6);
  ctx.fillStyle = fc('#1e070c');
  const sx = -Math.sin(a) * 2.6, sy = Math.cos(a) * 2.6; bioLine(ix - sx, iy - sy, ix + sx, iy + sy, 1.2);
  ctx.fillStyle = fc('#ffb0b8'); ctx.fillRect(Math.round((ix - 1.6) * PXS) / PXS, Math.round((iy - 1.6) * PXS) / PXS, 1 / PXS, 1 / PXS);
  spr('st_husk_gun', 0, 0, 1, a - Math.PI / 2);
  sprGlow('st_husk_gun_glow', 0, 0, 1, a - Math.PI / 2, hot ? 1 : 0.5);
  ctx.restore();
  return true;
}
function steelGate(e) {
  if (!artOk('st_gate_blade') || !artOk('st_gate_petal') || !artOk('st_gate_core')) return false;
  ctx.save(); ctx.translate(e.x, e.y);
  for (let i = 0; i < 8; i++) { const a = e.spin + i * TAU / 8; spr('st_gate_blade', 0, 0, 1, a, 34); sprGlow('st_gate_blade_glow', 0, 0, 1, a, 0.55 + 0.3 * Math.sin(t * 3 + i), 34); }
  for (let i = 0; i < 8; i++) {
    const a = -1.3 * e.spin + i * TAU / 8 + 0.3, oy = 20 + Math.sin(t * 3 + i) * 1.2;
    spr('st_gate_petal', 0, 0, 1, a, oy);
    sprGlow('st_gate_petal_glow', 0, 0, 1, a, 0.5 + 0.4 * Math.sin(t * 4 + i), oy);
  }
  const beat = 1 + 0.05 * Math.max(0, Math.sin(t * 5));
  ctx.save(); ctx.scale(beat, beat);
  spr('st_gate_core', 0, 0, 1, e.spin * 2 + 0.0001);
  sprGlow('st_gate_core_glow', 0, 0, 1, e.spin * 2 + 0.0001, 0.6 + 0.4 * Math.sin(t * 5));
  ctx.restore();
  heartGlow(0, 0, 20, 0.3 + 0.2 * Math.sin(t * 5));
  ctx.restore();
  return true;
}
function steelNode(n) {
  const k = n.needRelease ? 'st_node_cyan' : 'st_node_amber';
  if (!artOk(k)) return false;
  glowDot(n.x, n.y, 15, n.needRelease ? 'rgba(120,220,255,0.35)' : 'rgba(255,200,120,0.35)');
  spr(k, n.x, n.y, 1, Math.sin(n.t * 2) * 0.5 + 0.0001);
  sprGlow(k + '_glow', n.x, n.y, 1, Math.sin(n.t * 2) * 0.5 + 0.0001, 0.6 + 0.4 * Math.sin(t * 6 + n.a0));
  drawNodeTag(n);
  return true;
}

// ---------- the Lattice Warden ----------
// Its armour is a set of loose parts held by veins. Each phase arranges them differently: a closed shell around
// the heart, then a fanned crown tethered by veins while the heart is plated shut, then a serpent with the open
// heart for a head. Between phases the parts burst apart and fly to their new places.
const W_INNER = []; for (let i = 0; i < 8; i++) W_INNER.push(-Math.PI / 2 + Math.PI / 8 + i * Math.PI / 4);
const W_OUTER = []; for (let i = 0; i < 8; i++) { const a = W_INNER[i] + Math.PI / 8; if (Math.sin(a) > -0.9) W_OUTER.push(a); }
// link k of the serpent's tail: spaced by its own shrinking length, swaying more toward the tip
function wardenTail(k) { return [Math.sin(t * 2.2 - k * 0.65) * (2 + k * 2.4), -(12 + k * 14 - k * (k - 1) * 0.35)]; }
// parts as [x, y, rot, scale] relative to the boss, for a stage
function wardenPose(e, st) {
  const inner = [], outer = [], tur = [];
  const aimRot = (x, y) => aim(e.x + x, e.y + y) - Math.PI / 2;
  if (st === 1) {
    const sp = e.spin * 0.25;
    for (let i = 0; i < 8; i++) { const a = W_INNER[i] + sp, r = 20 + 0.8 * Math.sin(t * 2 + i); inner.push([Math.cos(a) * r, Math.sin(a) * r, a + Math.PI / 2, 1]); }
    for (const a of W_OUTER) outer.push([Math.cos(a) * 38, Math.sin(a) * 38, a + Math.PI / 2, 1]);
    for (const sd of [-1, 1]) tur.push([sd * 56, 4, aimRot(sd * 56, 4), 1]);
  } else if (st === 2) {
    for (let i = 0; i < 8; i++) { const a = W_INNER[i], r = 40 + 3 * Math.sin(t * 1.6 + i); inner.push([Math.cos(a) * r, Math.sin(a) * r * 0.8, a + Math.PI / 2 + 0.25 * Math.sin(t * 1.3 + i), 1]); }
    W_OUTER.forEach((_, j) => { const a = -Math.PI / 2 + (j - 3) * 0.42; outer.push([Math.cos(a) * 64, Math.sin(a) * 56 + 2, a + Math.PI / 2, 0.9]); });
    for (const sd of [-1, 1]) tur.push([sd * 74, 18, aimRot(sd * 74, 18), 1]);
  } else {
    for (let k = 0; k < 8; k++) {
      const [x, y] = wardenTail(k), [nx, ny] = wardenTail(k + 1);
      inner.push([x, y, Math.atan2(ny - y, nx - x) + Math.PI / 2, 0.72 - k * 0.04]);
    }
    const fins = [[2, -1], [2, 1], [4, -1], [4, 1], [6, -1], [6, 1]];
    for (const [k, sd] of fins) { const p = inner[k]; outer.push([p[0] + sd * 15 * p[3], p[1] + 3, p[2] + sd * (Math.PI / 2 - 0.45), 0.85 * p[3]]); }
    const [tx, ty] = wardenTail(8); outer.push([tx, ty, inner[7][2], 0.7]);
    const a = aimRot(0, 0);
    for (const sd of [-1, 1]) tur.push([sd * 20, 6, a + sd * 0.3, 0.9]);
  }
  return { inner, outer, tur };
}
function lerpAng(a, b, u) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * u; }
function steelWarden(e) {
  if (!artOk('st_w_seg') || !artOk('st_w_heart_closed')) return false;
  const st = e.stage === 3 ? 3 : e.stage === 2 ? 2 : 1;
  const target = wardenPose(e, st);
  if (e._vst !== st) { e._from = e._cur || target; e._vst = st; e._vt = t; }
  const u = clamp((t - e._vt) / 1.3, 0, 1), ease = 1 - Math.pow(1 - u, 3), burst = Math.sin(Math.PI * Math.min(1, u * 1.15)) * 24;
  const cur = {};
  for (const key of ['inner', 'outer', 'tur']) cur[key] = target[key].map((p, i) => {
    const f = (e._from[key] && e._from[key][i]) || p;
    let x = f[0] + (p[0] - f[0]) * ease, y = f[1] + (p[1] - f[1]) * ease;
    if (u < 1) { const d = Math.hypot(x, y) || 1; x += x / d * burst; y += y / d * burst; }
    return [x, y, lerpAng(f[2], p[2], ease) + (u < 1 ? Math.sin(Math.PI * u) * (i % 2 ? 1.4 : -1.4) : 0), f[3] + (p[3] - f[3]) * ease];
  });
  e._cur = cur;
  ctx.save(); ctx.translate(e.x, e.y);
  // veins that hold the parts to the heart
  if (st === 3) {
    let px = 0, py = 0;
    for (const p of cur.inner) { vein(px, py, p[0], p[1], 1.4, p[1] * 0.01); px = p[0]; py = p[1]; }
  } else {
    cur.inner.forEach((p, i) => vein(0, 0, p[0] * 0.92, p[1] * 0.92, st === 2 ? 1 : 0.8, st === 2 ? i * 0.125 : undefined));
  }
  const glowA = 0.5 + 0.3 * Math.sin(t * 4);
  cur.outer.forEach((p, i) => { spr('st_w_outer', p[0], p[1], p[3], p[2] + 0.0001); sprGlow('st_w_outer_glow', p[0], p[1], p[3], p[2] + 0.0001, glowA); });
  cur.inner.forEach((p, i) => { const k = i % 2 ? 'st_w_seg2' : 'st_w_seg'; spr(k, p[0], p[1], p[3], p[2] + 0.0001); sprGlow(k + '_glow', p[0], p[1], p[3], p[2] + 0.0001, glowA + (st === 3 ? 0.3 : 0)); });
  cur.tur.forEach(p => { spr('st_w_turret', p[0], p[1], p[3], p[2] + 0.0001); sprGlow('st_w_turret_glow', p[0], p[1], p[3], p[2] + 0.0001, 0.7); });
  // the heart
  const hot = st === 3, beat = 1 + 0.08 * Math.max(0, Math.sin(t * (hot ? 9 : 5)));
  const hk = st === 2 ? 'st_w_heart_seal' : hot ? 'st_w_heart_open' : 'st_w_heart_closed';
  heartGlow(0, 0, hot ? 30 : 20, hot ? 0.55 + 0.3 * Math.sin(t * 9) : st === 2 ? 0.15 : 0.35 + 0.2 * Math.sin(t * 5));
  ctx.save(); ctx.scale(beat, beat); spr(hk, 0, 0, 1); sprGlow(hk + '_glow', 0, 0, 1, 0, hot ? 1.2 : 0.7); ctx.restore();
  ctx.restore();
  return true;
}

// ---------- grafted seeds as slim shards pointing outward ----------
// The core must stay readable, so seeds are thin and dim near the hull and brighten as they ripen.
function drawSeedShards(cx, cy, list) {
  for (const g of list) {
    const [x, y] = g.pos, ripe = g.age >= RIPE_TIME, a = Math.atan2(y - cy, x - cx), c = Math.cos(a), s = Math.sin(a);
    const alpha = (g.ring === 0 ? 0.62 : g.ring === 1 ? 0.82 : 1) * (g.fly > 0 ? 0.8 : 1);
    ctx.globalAlpha = alpha;
    const sq = 1 - 0.4 * (g.bite || 0), L0 = 2.6 * sq, L1 = (ripe ? 4.2 : 3.4) * sq;
    if (g.bite > 0) glowDot(x, y, 4 + 4 * g.bite, `rgba(255,170,200,${0.6 * g.bite})`);
    ctx.fillStyle = fc('rgba(12,14,18,0.9)'); tLine(x - c * (L0 + 0.5), y - s * (L0 + 0.5), x + c * (L1 + 0.5), y + s * (L1 + 0.5), 2.2);
    ctx.fillStyle = graftColor(g, 1); tLine(x - c * L0, y - s * L0, x + c * 0.4, y + s * 0.4, 1.8); tLine(x, y, x + c * L1, y + s * L1, 1);
    ctx.fillStyle = fc(ripe ? '#fff1d6' : '#eafff1'); tDisc(x + c * (L1 - 0.4), y + s * (L1 - 0.4), 0.5);
    ctx.globalAlpha = 1;
  }
  // every shard carries one point of light at its tip: green while fresh, a pulsing amber once ripe
  for (const g of list) {
    const [x, y] = g.pos, a = Math.atan2(y - cy, x - cx), ripe = g.age >= RIPE_TIME, L = ripe ? 4.2 : 3.4;
    const tx = x + Math.cos(a) * L, ty = y + Math.sin(a) * L, pu = ripe ? 0.75 + 0.25 * Math.sin(t * 8 + g.slot) : 0.8;
    glowDot(tx, ty, ripe ? 5.5 : 4.2, ripe ? `rgba(255,190,90,${0.55 * pu})` : `rgba(120,255,170,${0.45 * pu})`);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = ripe ? '#ffe2a8' : '#c8ffdc'; tDisc(tx, ty, ripe ? 1.1 : 0.9);
  }
  ctx.globalCompositeOperation = 'source-over';
}

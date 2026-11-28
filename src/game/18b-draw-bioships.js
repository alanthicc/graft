// ---------- drawing: the wet bio-ship enemies (art/pixel/b_*.png, made by tools/art/bioships.py) ----------
// Each enemy is a few sprites the game moves: jaws snap, gills beat, sacs pulse, wings buzz, glow layers throb.
// Slime strands and tendrils are drawn here so they sway. Every function returns false when its art is
// missing, and the caller falls back to its older drawing.
const SLIME_DK = '#2a0a22', SLIME = '#5a1644', SLIME_HI = '#c24a82', SLIME_SPEC = '#ffd0e6';
function bioLine(x0, y0, x1, y1, w) {
  if (PIX) pxLine(x0, y0, x1, y1, w);
  else { ctx.lineWidth = w; ctx.strokeStyle = ctx.fillStyle; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
}
function bioDisc(x, y, r) { if (PIX) pxDisc(x, y, r); else { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); } }
// a strand of slime trailing behind (up the screen), swaying, with a drop swelling at its end
function slime(x, y, len, ph) {
  const st = 0.75 + 0.25 * Math.sin(t * 2.2 + ph), n = 6, pts = [];
  for (let i = 0; i <= n; i++) { const k = i / n; pts.push([x + Math.sin(t * 2.6 + ph + k * 2.4) * 2.2 * k, y - len * st * k]); }
  const [ex, ey] = pts[n], dr = 0.9 + 0.35 * Math.sin(t * 2.2 + ph);
  ctx.fillStyle = fc(SLIME_DK);
  for (let i = 0; i < n; i++) bioLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 1.6 - i * 0.12);
  bioDisc(ex, ey - 0.5, dr + 0.5);
  ctx.fillStyle = fc(SLIME);
  for (let i = 0; i < n; i++) bioLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 0.9 - i * 0.08);
  bioDisc(ex, ey - 0.5, dr);
  ctx.fillStyle = fc(SLIME_SPEC); ctx.fillRect(Math.round((ex - 0.6) * PXS) / PXS, Math.round((ey - 1.2) * PXS) / PXS, 1 / PXS, 1 / PXS);
}
// a tapering tendril, swaying from its root
function tendril(x, y, ang, len, w, ph, c0, c1) {
  const n = 9; let px = x, py = y;
  const pts = [[x, y]];
  for (let i = 1; i <= n; i++) { const k = i / n, a = ang + Math.sin(t * 3 + ph + k * 3.5) * 0.8 * k; px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; pts.push([px, py]); }
  for (const [c, f] of [[c0, 1], [c1, 0.45]]) {
    ctx.fillStyle = fc(c);
    for (let i = 0; i < n; i++) bioLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], Math.max(0.6, w * (1 - i / n * 0.75) * f));
  }
}
// draw a sprite pivoted at (x, y), mirrored when side < 0, turned by rot
function sprAt(k, x, y, side, rot, a) {
  ctx.save(); ctx.translate(x, y); if (side < 0) ctx.scale(-1, 1);
  if (a !== undefined) ctx.globalAlpha *= a;
  const ok = spr(k, 0, 0, 1, rot || 0.0001);
  ctx.restore(); return ok;
}
const DRONE_SLIME = [[-5, -19.5, 10], [5.5, -19, 8], [-17, -24.5, 5], [17, -24.5, 6], [-16, -10, 5], [16, -10, 4]];
function bioDrone(e) {
  if (!artOk('b_drone_body') || !artOk('b_drone_jaw')) return false;
  const ph = e.x0 || 0;
  for (const [sx, sy, L] of DRONE_SLIME) slime(e.x + sx, e.y + sy, L, ph + sx);
  spr('b_drone_body', e.x, e.y, 1);
  sprGlow('b_drone_body_glow', e.x, e.y, 1, 0, 0.55 + 0.45 * Math.sin(e.t * 7 + ph));
  const op = 0.1 + 0.5 * Math.pow(Math.max(0, Math.sin(e.t * 6 + ph)), 3);
  for (const s of [1, -1]) sprAt('b_drone_jaw', e.x + s * 6.4, e.y + 6, s, -op);
  return true;
}
const SOWER_SLIME = [[-12, -23, 8], [12.5, -22, 9], [-21, -18, 6], [21, -18, 5], [-28, -11, 5], [28, -11, 6], [-16, 14, 4], [16, 14, 5]];
function bioSower(e) {
  if (!artOk('b_sower_body') || !artOk('b_sower_sac') || !artOk('b_sower_gill')) return false;
  for (let i = 0; i < 4; i++) { const x = -7.5 + i * 5; tendril(e.x + x, e.y - 30, -Math.PI / 2 + x / 30, 20, 3.2, e.t + i * 1.4, '#420f34', '#8c2862'); }
  const flex = 0.22 * Math.sin(e.t * 4);
  for (const s of [1, -1]) sprAt('b_sower_gill', e.x + s * 13, e.y - 9, s, flex);
  const pulse = 1 + 0.05 * Math.sin(e.t * 3);
  ctx.save(); ctx.translate(e.x, e.y); ctx.scale(pulse, 1 / pulse);
  spr('b_sower_sac', 0, 0, 1); sprGlow('b_sower_sac_glow', 0, 0, 1, 0, 0.5 + 0.5 * Math.sin(e.t * 3));
  ctx.restore();
  spr('b_sower_body', e.x, e.y, 1);
  sprGlow('b_sower_body_glow', e.x, e.y, 1, 0, 0.4 + (e.shotT > 1.0 ? 0.9 : 0.2 * Math.sin(e.t * 5)));
  for (const [sx, sy, L] of SOWER_SLIME) slime(e.x + sx, e.y + sy, L, sx * 0.7);
  return true;
}
// [root x, root y, rest angle, beat] for the right wings; the left ones are a mirror
const NEEDLER_SC = 1.3;
const NEEDLER_WINGS = [[3.0, -6, -0.5, 0.35], [3.3, -2.5, 0.05, 0.3]];
function bioNeedler(e) {
  if (!artOk('b_needler_body') || !artOk('b_needler_wing')) return false;
  const ph = t * 31 + e.x * 0.1, warn = e.phase === 1 && e.t < 0.35, by = e.y + Math.sin(e.t * 4) * 0.4;
  slime(e.x - 1, by - 18, 7, e.x); slime(e.x + 1.5, by - 16, 5, e.x + 2);
  ctx.save(); ctx.translate(e.x, by); ctx.scale(NEEDLER_SC, NEEDLER_SC);
  for (const s of [1, -1]) for (let i = 0; i < 2; i++) {
    const [rx, ry, a0, fa] = NEEDLER_WINGS[i];
    for (const [off, al] of [[Math.PI, 0.3], [0, 0.9]]) sprAt('b_needler_wing', s * rx, ry, s, a0 + Math.sin(ph + off + i * 1.7) * fa, al);
  }
  spr('b_needler_body', 0, 0, 1, 0.0001);
  sprGlow('b_needler_body_glow', 0, 0, 1, 0.0001, 0.55 + 0.35 * Math.sin(e.t * 6) + (warn ? 0.8 : 0));
  ctx.restore();
  if (warn && Math.floor(t * 20) % 2) glowDot(e.x, by + 22 * NEEDLER_SC, 9, 'rgba(255,80,90,0.9)');
  return true;
}
function bioBloom(e) {
  if (!artOk('b_bloom')) return false;
  slime(e.x - 2, e.y - 9, 6, e.x0 || 0);
  spr('b_bloom', e.x, e.y, 1, e.t * 0.8);
  sprGlow('b_bloom_glow', e.x, e.y, 1, e.t * 0.8, 0.5 + 0.4 * Math.sin(t * 8 + e.x));
  return true;
}
function bioHusk(e) {
  if (!artOk('b_husk')) return false;
  for (const [sx, sy, L, p] of [[-14, -14, 7, 0], [13, -15, 9, 1], [0, -20, 6, 2]]) slime(e.x + sx, e.y + sy, L, p + e.x);
  ctx.save(); ctx.translate(e.x, e.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; bioDisc(3, 4, 22);
  spr('b_husk', 0, 0, 1);
  const a = aim(e.x, e.y), hot = thornsOn(), ix = Math.cos(a) * 2.8, iy = Math.sin(a) * 2.8;
  glowDot(ix, iy, 11, hot ? 'rgba(255,60,80,0.8)' : 'rgba(255,90,160,0.65)');
  ctx.fillStyle = fc(hot ? '#ff3b4e' : '#ff5d9a'); bioDisc(ix, iy, 3.4);
  ctx.fillStyle = fc('#14040e');
  const sx = -Math.sin(a) * 2.6, sy = Math.cos(a) * 2.6; bioLine(ix - sx, iy - sy, ix + sx, iy + sy, 1.2);
  ctx.fillStyle = fc('#fff0f6'); ctx.fillRect(Math.round((ix - 1.6) * PXS) / PXS, Math.round((iy - 1.6) * PXS) / PXS, 1 / PXS, 1 / PXS);
  ctx.restore();
  return true;
}
function bioGate(e) {
  if (!artOk('b_gate_blade') || !artOk('b_gate_petal') || !artOk('b_gate_core')) return false;
  ctx.save(); ctx.translate(e.x, e.y);
  for (let i = 0; i < 9; i++) { const a = e.spin + i * TAU / 9; slime(Math.sin(-a) * 58, Math.cos(a) * 58, 7, i); }
  for (let i = 0; i < 9; i++) spr('b_gate_blade', 0, 0, 1, e.spin + i * TAU / 9, 34);
  for (let i = 0; i < 9; i++) {
    const a = -1.3 * e.spin + i * TAU / 9 + 0.3;
    const oy = 20 + Math.sin(t * 3 + i) * 1.2;
    spr('b_gate_petal', 0, 0, 1, a, oy);
    sprGlow('b_gate_petal_glow', 0, 0, 1, a, 0.5 + 0.4 * Math.sin(t * 4 + i), oy);
  }
  spr('b_gate_core', 0, 0, 1, e.spin * 2);
  sprGlow('b_gate_core_glow', 0, 0, 1, e.spin * 2, 0.6 + 0.4 * Math.sin(t * 5));
  ctx.restore();
  return true;
}
function bioWarden(e) {
  if (!artOk('b_warden_heart') || !artOk('b_warden_knot')) return false;
  ctx.save(); ctx.translate(e.x, e.y);
  const hot = e.stage === 3, calc = e.invuln;
  for (let k = 0; k < 2; k++) {
    ctx.save(); ctx.rotate(e.spin * (k ? -0.6 : 0.4));
    const rx = 50 + k * 12, ry = 40 + k * 9, pts = [];
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; pts.push([Math.cos(a) * rx, Math.sin(a) * ry]); }
    // wet sinew cables between the knots, sagging and swaying
    for (const [c, w] of [[SLIME_DK, 5], [k ? '#4a1238' : '#641a4c', 3.4], [hot ? 'rgba(255,170,110,0.6)' : 'rgba(224,120,166,0.55)', 1]]) {
      ctx.fillStyle = fc(c);
      for (let i = 0; i < 6; i++) {
        const p = pts[i], q = pts[(i + 1) % 6], sag = 4 + 2 * Math.sin(t * 2 + i + k);
        const mx = (p[0] + q[0]) / 2 * (1 - sag / 60), my = (p[1] + q[1]) / 2 * (1 - sag / 60);
        bioLine(p[0], p[1], mx, my, w); bioLine(mx, my, q[0], q[1], w);
      }
    }
    for (const p of pts) spr('b_warden_knot', p[0], p[1], 1 - k * 0.15, -e.spin * (k ? -0.6 : 0.4) + t * 0.5);
    for (const p of pts) sprGlow('b_warden_knot_glow', p[0], p[1], 1 - k * 0.15, 0, 0.5 + 0.4 * Math.sin(t * 4 + p[0]));
    ctx.restore();
  }
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + e.spin * 0.4; tendril(Math.cos(a) * 18, Math.sin(a) * 15, a + 0.25, 32, 3.4, t + i, '#420f34', '#8c2862'); }
  const beat = 1.2 + 0.07 * Math.max(0, Math.sin(t * (hot ? 9 : 5)));
  const k = calc ? 'b_warden_calc' : hot ? 'b_warden_hot' : 'b_warden_heart';
  ctx.save(); ctx.scale(beat, beat); spr(artOk(k) ? k : 'b_warden_heart', 0, 0, 1);
  if (!calc) sprGlow(k + '_glow', 0, 0, 1, 0, hot ? 0.7 + 0.5 * Math.sin(t * 9) : 0.5 + 0.4 * Math.sin(t * 5));
  ctx.restore();
  for (const [sx, sy, L] of [[-20, -20, 9], [21, -19, 8], [-8, -26, 7], [9, -27, 10]]) slime(sx, sy, L, sx);
  ctx.restore();
  return true;
}

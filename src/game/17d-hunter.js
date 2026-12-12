// ---------- the hunter ship's banks, sash tails, trinket chain and corkscrew roll (bio Stage 2) ----------
// Dec 12 (Pat: "Banking animations. Sash fluttering in flight", "a chain of little pixel trinkets hanging lopsided around
// the waist above the sash", "bank a little deeper", "What about the corkscrew at the level end?"; "Yes"): Blender bank
// frames for every Focus pose (-45..45 in 15s, tools/art/blender/hunter), a full roll every 15 degrees for the victory
// corkscrew, the two singed sash tails as their own sprites whose rows slide sideways (trail the motion, ripple, one
// swing on a stop), and a little chain of bronze links with charms hung between the hips on a verlet rope.
const HV = { t0: 0, x0: 0, vx0: 0, lag: 0, lv: 0, ch: null, cq: null, cc: null };
const HV_BR = ['#84623a', '#5c4428'], HV_DK = '#2e2216';
const HV_CHARM = {   // tiny charms: [dx, dy, colour] from the hook (bone, dull bronze, wine; no gold: gold is pickups)
  tooth: [[0, 0, '#ece4d0'], [1, 0, '#ece4d0'], [0, 1, '#ece4d0'], [1, 1, '#bcae90'], [0, 2, '#c8bca0'], [1, 2, '#968a70'], [0, 3, '#968a70']],
  ring: [[-1, 0, '#967040'], [0, 0, '#b08854'], [1, 0, '#967040'], [-1, 1, '#765630'], [1, 1, '#765630'], [-1, 2, '#563e22'], [0, 2, '#563e22'], [1, 2, '#563e22']],
  bead: [[0, 0, '#c85664'], [1, 0, '#96283a'], [0, 1, '#96283a'], [1, 1, '#601624']],
  pod: [[0, 0, '#e2dac4'], [-1, 1, '#e2dac4'], [0, 1, '#96283a'], [1, 1, '#c8bca0'], [-1, 2, '#c8bca0'], [0, 2, '#781e2e'], [1, 2, '#aa9e82'], [0, 3, '#968a70']],
};
const HV_CH = [[4, 'bead', 2], [6, 'tooth', 4], [8, 'ring', 3], [10, 'pod', 6], [12, 'bead', 3]], HV_N = 15;
function hvChainInit(A, B) {
  HV.ch = []; for (let i = 0; i < HV_N; i++) { const u = i / (HV_N - 1); HV.ch.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u + 4 * Math.sin(Math.PI * u)]); }
  HV.cq = HV.ch.map(q => q.slice()); HV.len = 1.45 * Math.hypot(B[0] - A[0], B[1] - A[1]) / (HV_N - 1);
  HV.cc = HV_CH.map(([i, , l]) => [[HV.ch[i][0], HV.ch[i][1] + l], [HV.ch[i][0], HV.ch[i][1] + l]]);
}
// the chain lives in the ship's own frame (offsets from the pivot); its sideways acceleration swings it
function hvChainStep(A, B, ax, dt) {
  if (!HV.ch || Math.hypot(HV.ch[0][0] - A[0], HV.ch[0][1] - A[1]) > 12) hvChainInit(A, B);
  const gx = -0.35 * ax, gy = 60, d2 = dt * dt;
  for (let i = 0; i < HV_N; i++) { const p = HV.ch[i], q = HV.cq[i], vx = (p[0] - q[0]) * 0.96, vy = (p[1] - q[1]) * 0.96; q[0] = p[0]; q[1] = p[1]; p[0] += vx + gx * d2; p[1] += vy + gy * d2; }
  for (let it = 0; it < 12; it++) {
    HV.ch[0][0] = A[0]; HV.ch[0][1] = A[1]; HV.ch[HV_N - 1][0] = B[0]; HV.ch[HV_N - 1][1] = B[1];
    for (let i = 0; i < HV_N - 1; i++) {
      const a = HV.ch[i], b = HV.ch[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) + 1e-6, k = (L - HV.len) / L * 0.5;
      if (i > 0) { a[0] += dx * k; a[1] += dy * k; }
      if (i + 1 < HV_N - 1) { b[0] -= dx * k; b[1] -= dy * k; }
    }
  }
  HV.ch[0][0] = A[0]; HV.ch[0][1] = A[1]; HV.ch[HV_N - 1][0] = B[0]; HV.ch[HV_N - 1][1] = B[1];
  HV_CH.forEach(([i, , l], j) => {
    const c = HV.cc[j], p = c[0], q = c[1], vx = (p[0] - q[0]) * 0.93, vy = (p[1] - q[1]) * 0.93; q[0] = p[0]; q[1] = p[1];
    p[0] += vx + gx * d2; p[1] += vy + gy * d2;
    const h = HV.ch[i], dx = p[0] - h[0], dy = p[1] - h[1], L = Math.hypot(dx, dy) + 1e-6; p[0] = h[0] + dx / L * l; p[1] = h[1] + dy / L * l;
  });
}
function hvLine(X, Y, x0, y0, x1, y1, col, alt, dy) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let j = 0; j <= n; j++) { ctx.fillStyle = alt ? HV_BR[(HV.k++) % 2] : col; ctx.fillRect(X + Math.round(x0 + (x1 - x0) * j / n), Y + Math.round(y0 + (y1 - y0) * j / n) + (dy || 0), 1, 1); }
}
function hvChainDraw(X, Y) {
  const P = HV.ch.map(q => [Math.round(q[0]), Math.round(q[1])]);
  for (let i = 0; i < HV_N - 1; i++) hvLine(X, Y, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], HV_DK, false, 1);
  HV.k = 0; for (let i = 0; i < HV_N - 1; i++) hvLine(X, Y, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], null, true);
  HV_CH.forEach(([i, nm], j) => {
    const [x0, y0] = P[i], x1 = Math.round(HV.cc[j][0][0]), y1 = Math.round(HV.cc[j][0][1]), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    ctx.fillStyle = HV_BR[1]; for (let k = 1; k < n; k++) ctx.fillRect(X + Math.round(x0 + (x1 - x0) * k / n), Y + Math.round(y0 + (y1 - y0) * k / n), 1, 1);
    for (const [dx, dy, c] of HV_CHARM[nm]) { ctx.fillStyle = c; ctx.fillRect(X + x1 + dx, Y + y1 + dy, 1, 1); }
  });
}
// one sash tail: its rows slide sideways, more toward the frayed end (trail + ripple)
function hvTail(k, X, Y, root, off, ph) {
  const s = SPR[k]; if (!s || !artOk(k)) return;
  const im = s.im, w = s.w, h = s.h, left = X + root[0] + off[0], top = Math.round(Y + root[1] + off[1]);
  for (let r = 0; r < h; r++) {
    const u = r / (h - 1), dx = HV.lag * Math.pow(u, 1.5) + (0.6 + 1.6 * u) * u * Math.sin(t * TAU * 2.6 - 5.5 * u + ph);
    ctx.drawImage(im, 0, r, w, 1, Math.round(left + dx), top + r, w, 1);
  }
}
// draws the hunter ship; returns the hull's sprite key (for the stage-step flash), or null if its art isn't there
function drawHunter(p, X, Y) {
  if (!artOk('hb0_p0')) return null;
  const dt = clamp(t - HV.t0, 0, 0.05); HV.t0 = t;
  const vx = dt > 0 ? clamp((p.x - HV.x0) / dt, -600, 600) : 0, ax = dt > 0 ? clamp((vx - HV.vx0) / dt, -3000, 3000) : 0; HV.x0 = p.x; HV.vx0 = vx;
  const roll = victory ? (p.roll || 0) : 0;
  let key, rg, k = 0;
  if (roll) {
    const d = (((roll * 180 / Math.PI) % 360) + 540) % 360 - 180; k = Math.round(d / 15) * 15; if (k === -180) k = 180;
    if (k) { key = 'hr_' + (k < 0 ? 'm' : 'p') + Math.abs(k); rg = HV_ROLL[k]; } else { key = 'hb0_p0'; rg = HV_BANK[0]; }
  } else {
    const a = Math.round(clamp(p.bank || 0, -1, 1) * 3) * 15;
    key = 'hb' + Math.round(hvK * 3) + '_' + (a < 0 ? 'm' : 'p') + Math.abs(a); rg = HV_BANK[a];
  }
  if (!artOk(key)) return null;
  // the tails trail away from the motion (or the spin), on a spring: one swing when you stop, then they settle
  const spin = roll ? (roll - (HV.r0 || roll)) / Math.max(dt, 1e-3) : 0; HV.r0 = roll;
  const lt = roll ? clamp(spin * 0.6, -6, 6) : clamp(-vx * 0.06, -7, 7);
  HV.lv += ((lt - HV.lag) * 60 - HV.lv * 9) * dt; HV.lag += HV.lv * dt;
  const r0 = HV_BANK[roll ? 0 : Math.round(clamp(p.bank || 0, -1, 1) * 3) * 15];
  const c = roll ? Math.cos(k * Math.PI / 180) : 1;
  ctx.save();
  if (roll && Math.abs(c) < 0.999) { ctx.translate(X, 0); ctx.scale((c < 0 ? -1 : 1) * Math.max(0.08, Math.abs(c)), 1); ctx.translate(-X, 0); }
  if (ogReady) hvOutline(key, X, Y);   // Overgrowth ready: the breathing outline, round the hull and under it
  hvTail('hv_tl', X, Y, r0.tl, HV_TAIL.l, 0); hvTail('hv_tr', X, Y, r0.tr, HV_TAIL.r, 1.9);
  ctx.restore();
  const fk = 'hv_nf' + (Math.floor(t * 20) % 2);
  spr(fk, X + Math.round(rg.nl[0]), Y + Math.round(rg.nl[1]), 1, 0); spr(fk, X + Math.round(rg.nr[0]), Y + Math.round(rg.nr[1]), 1, 0);
  spr(key, X, Y, 1, 0);
  if (Math.abs(k) <= 45) {
    hvChainStep(rg.cl, rg.cr, ax / 2, dt / 2); hvChainStep(rg.cl, rg.cr, ax / 2, dt / 2);
    hvChainDraw(X, Y);
  }
  return key;
}

// Dec 12 (Pat: "The outline when Overgrowth Ready is gone, can we add that back?"): the same breathing outline the other
// ships get (drawOutline), in the player's cyan, round this ship's own frame, drawn under the hull
function hvOutline(key, X, Y) {
  const m = (ctx.getTransform && ctx.getTransform()) || { a: 1, b: 0 }, br = 0.5 + 0.5 * Math.sin(t * 6), f = Math.min(1, ogReadyT + buzzFlare * 0.7), al = ctx.globalAlpha;
  SIL = { col: '#5fdcff', base: Math.hypot(m.a, m.b) || 1, rings: [[1.7 + f, 0.16 + 0.12 * br + 0.4 * f, 'lighter'], [1.05, 0.32 + 0.2 * br + 0.4 * f, 'lighter'], [0.5, 0.7 + 0.3 * br, 'source-over']] };
  try { spr(key, X, Y, 1, 0); } finally { SIL = null; ctx.globalAlpha = al; ctx.globalCompositeOperation = 'source-over'; }
}
// Dec 12 (Pat: "sometimes the ship blinks... maybe there should be an effect there and its missing"): the blink was the
// infection stage step (1, 10 and 22 grafts held), a white flash made for the old ship's stage art. This ship has no
// stage art, so the step is its own moment instead: the heart beats out a cyan ring and wine and cyan sparks
const HV_SPREAD = { t: -9, lv: 0 };
function hvSpread(p, lv) {
  HV_SPREAD.t = t; HV_SPREAD.lv = lv;
  for (let i = 0; i < 10 + lv * 4; i++) {
    const a = rand(0, TAU), s = rand(60, 150 + lv * 30);
    parts.push({ x: p.x + Math.cos(a) * 4, y: p.y + Math.sin(a) * 4, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.25, 0.45), max: 0.45, size: rand(1.2, 2.2), kind: 'spark', color: i % 3 ? '#8af4ff' : '#c85664' });
  }
}
function hvSpreadDraw(X, Y) {
  const u = (t - HV_SPREAD.t) / 0.45; if (u < 0 || u > 1 || !PIX) return;
  const e = 1 - Math.pow(1 - u, 2), r = 8 + (34 + 8 * HV_SPREAD.lv) * e;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.85 * (1 - u); ctx.fillStyle = '#5fdcff'; pxArc(X, Y, r, 0, TAU, 1.5);
  ctx.globalAlpha = 0.4 * (1 - u); pxArc(X, Y, r * 0.7, 0, TAU, 1);
  ctx.globalAlpha = 0.9 * (1 - u); glowDot(X, Y, 10 + 6 * (1 - u), 'rgba(120,240,255,0.8)');
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

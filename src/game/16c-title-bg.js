// ---------- v37: the title screen's own backdrop (Pat: "a more visually interesting start screen") ----------
// Instead of Stage 1's sky: the dark inside of the graft. A heart of crimson light beats slowly behind your ship;
// red roots run in from every edge of the screen to feed it, with bright sap pulsing inward along them and flesh
// knots swelling where they fork. Pink seeds drift in on slow spirals and are taken into the shell with a spark;
// loose steel plates tumble far behind. Everything stays dark so the title, the ship and the menu read on top.
const TBG_CX = 180, TBG_CY = 262;
let tbgRoots = null, tbgSeeds = null, tbgPlates = null, tbgT = 0;
function tbgInit() {
  let s = 7331; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  tbgRoots = [];
  const grow = (x, y, a, len, w, depth) => {
    const pts = [[x, y]]; let px = x, py = y;
    for (let i = 0; i < len; i++) {
      const toC = Math.atan2(TBG_CY - py, TBG_CX - px);
      let d = toC - a; d = Math.atan2(Math.sin(d), Math.cos(d));
      const dc = Math.hypot(px - TBG_CX, py - TBG_CY), near = Math.max(0, 1 - dc / 130);   // steer harder and wander less near the ship
      a += d * (0.12 + 0.55 * near) + (rnd() - 0.5) * 0.7 * (1 - near * 0.8);
      px += Math.cos(a) * 9; py += Math.sin(a) * 9; pts.push([px, py]);
      if (Math.hypot(px - TBG_CX, py - TBG_CY) < (depth ? 30 : 8)) break;   // the main roots meet right behind the ship
      if (depth < 2 && i > 3 && rnd() < 0.13) grow(px, py, a + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.5), (len - i) * 0.55 | 0, w * 0.6, depth + 1);
    }
    tbgRoots.push({ pts, w, depth, ph: rnd() * 10, sp: 0.16 + rnd() * 0.1, knots: pts.filter((_, i) => i > 2 && i < pts.length - 2 && rnd() < (depth ? 0.02 : 0.045)) });
  };
  for (let i = 0; i < 10; i++) {
    const u = i / 10 + rnd() * 0.05, per = 2 * (W + H), q = u * per;
    let x, y;
    if (q < W) { x = q; y = -8; } else if (q < W + H) { x = W + 8; y = q - W; } else if (q < 2 * W + H) { x = 2 * W + H - q; y = H + 8; } else { x = -8; y = per - q; }
    grow(x, y, Math.atan2(TBG_CY - y, TBG_CX - x), 80, 7 + rnd() * 3, 0);
  }
  tbgSeeds = []; for (let i = 0; i < 18; i++) tbgSeeds.push({ a: rnd() * TAU, r: 80 + rnd() * 330, sp: 0.1 + rnd() * 0.12, ph: rnd() * 6 });
  tbgPlates = []; for (let i = 0; i < 9; i++) tbgPlates.push({ x: rnd() * W, y: rnd() * H, vx: (rnd() - 0.5) * 6, vy: 3 + rnd() * 5, rot: rnd() * TAU, vr: (rnd() - 0.5) * 0.5, p: (rnd() * 36) | 0, k: 0.8 + rnd() * 0.8 });
}
// a heartbeat: two quick swells and a rest, every 1.25 s
function tbgBeat() { const u = (t % 1.25) / 1.25; return Math.max(Math.exp(-((u - 0.06) ** 2) / 0.002), 0.7 * Math.exp(-((u - 0.24) ** 2) / 0.003)); }
function drawTitleBg() {
  if (!tbgRoots) tbgInit();
  const b = tbgBeat();
  // the dark: near-black, warming to deep wine in stepped rings toward the heart
  ctx.fillStyle = '#060308'; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.fillStyle = '#2a0812';
  for (let r = 420; r > 40; r -= 38) { ctx.globalAlpha = 0.11; pxDisc(TBG_CX, TBG_CY + 30, r); }
  ctx.globalAlpha = 1;
  // far plates, tumbling slowly past, barely lit
  ctx.globalAlpha = 0.28;
  for (const p of tbgPlates) {
    const y = ((p.y + p.vy * t) % (H + 80) + H + 80) % (H + 80) - 40, x = ((p.x + p.vx * t) % (W + 60) + W + 60) % (W + 60) - 30;
    lpDrawAt(p.p, 0, x, y, p.rot + p.vr * t, p.k);
  }
  ctx.globalAlpha = 1;
  // the heart's light, swelling on each beat
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#a0142e';
  for (let r = 170 + 12 * b; r > 30; r -= 20) { ctx.globalAlpha = 0.055 + 0.04 * b; pxDisc(TBG_CX, TBG_CY, r); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  // the roots: a dark sheath and a red core, both thinning toward the heart, flesh knots along them
  const wAt = (r, i) => { const P = r.pts[Math.min(i, r.pts.length - 1)], dc = Math.hypot(P[0] - TBG_CX, P[1] - TBG_CY); return r.w * (0.4 + 0.6 * (1 - i / r.pts.length)) * (0.55 + 0.45 * Math.min(1, dc / 70)); };
  for (const r of tbgRoots) {
    const P = r.pts;
    ctx.fillStyle = '#1c040a'; for (let i = 1; i < P.length; i++) pxLine(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], wAt(r, i) + 1.5);
    ctx.fillStyle = '#4e0d1c'; for (let i = 1; i < P.length; i++) pxLine(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], wAt(r, i) * 0.65);
    ctx.fillStyle = '#801a2a'; for (let i = 1; i < P.length; i++) pxLine(P[i - 1][0] - 0.5, P[i - 1][1] - 0.5, P[i][0] - 0.5, P[i][1] - 0.5, Math.max(0.5, wAt(r, i) * 0.2));
    for (const [x, y] of r.knots) { const w = r.w * 0.7; ctx.fillStyle = '#24060f'; pxDisc(x, y, w + 2 + b * 0.5); ctx.fillStyle = '#801a2a'; pxDisc(x, y, w + 0.8 + b * 0.5); ctx.fillStyle = '#b62f40'; pxDisc(x - w * 0.3, y - w * 0.3, w * 0.55); ctx.fillStyle = '#ffb0b8'; pxDisc(x - w * 0.45, y - w * 0.45, 0.6); }
  }
  // where they meet: a knot of flesh behind the ship that swells on each beat, its edge showing between the plates
  { const R = 26 + 3 * b;
    ctx.fillStyle = '#1c040a'; pxDisc(TBG_CX, TBG_CY, R + 2);
    ctx.fillStyle = '#4e0d1c'; pxDisc(TBG_CX, TBG_CY, R);
    ctx.fillStyle = '#801a2a'; pxDisc(TBG_CX - 4, TBG_CY - 5, R * 0.62);
    ctx.fillStyle = '#b62f40'; pxDisc(TBG_CX - 7, TBG_CY - 9, R * 0.3);
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,60,90,' + (0.12 + 0.2 * b).toFixed(2) + ')'; pxDisc(TBG_CX, TBG_CY, R + 6); ctx.globalCompositeOperation = 'source-over'; }
  // sap: one bright pulse at a time running inward along each main root toward the heart
  ctx.globalCompositeOperation = 'lighter';
  for (const r of tbgRoots) {
    if (r.depth) continue;
    const P = r.pts, n = P.length - 1, f = ((t * r.sp + r.ph) % 1) * n;
    for (let j = 0; j < 4; j++) {
      const ff = Math.max(0, f - j * 0.35), i = Math.min(n - 1, ff | 0), u = ff - i;
      const x = P[i][0] + (P[i + 1][0] - P[i][0]) * u, y = P[i][1] + (P[i + 1][1] - P[i][1]) * u, w = wAt(r, i);
      ctx.fillStyle = 'rgba(255,60,90,' + (0.4 - j * 0.08).toFixed(2) + ')'; pxDisc(x, y, w * 0.55 + 0.6);
      if (!j) { ctx.fillStyle = 'rgba(255,200,205,0.85)'; pxDisc(x, y, w * 0.2 + 0.3); }
    }
  }
  // seeds spiralling in, taken into the shell with a spark when they reach it
  const dt = clamp(t - tbgT, 0, 0.05); tbgT = t;
  for (const s of tbgSeeds) {
    s.r -= s.sp * 30 * dt * (s.r > 60 ? 1 : 2); s.a += s.sp * dt * (90 / Math.max(40, s.r));
    if (s.r < 52) { spark(TBG_CX + Math.cos(s.a) * s.r, TBG_CY + Math.sin(s.a) * s.r, 2, '#ff9cc8', 40); s.r = 300 + Math.random() * 120; s.a = Math.random() * TAU; }
    const x = TBG_CX + Math.cos(s.a) * s.r, y = TBG_CY + Math.sin(s.a) * s.r * 1.1;
    if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
    const tw = 0.6 + 0.4 * Math.sin(t * 3 + s.ph);
    ctx.fillStyle = 'rgba(255,90,170,' + (0.25 * tw).toFixed(2) + ')'; pxDisc(x, y, 4);
    ctx.fillStyle = 'rgba(255,170,215,' + (0.8 * tw).toFixed(2) + ')'; pxDisc(x, y, 1.6);
  }
  ctx.globalCompositeOperation = 'source-over';
  // a vignette: darker frames stepping in from the edges
  ctx.fillStyle = '#000';
  for (let i = 0; i < 6; i++) { const m = i * 9; ctx.globalAlpha = 0.09; ctx.fillRect(0, 0, W, 40 - m * 0.4 + 6); ctx.fillRect(0, H - 46 + m * 0.4, W, 46 - m * 0.4); ctx.fillRect(0, 0, 30 - i * 4, H); ctx.fillRect(W - 30 + i * 4, 0, 30 - i * 4, H); }
  ctx.globalAlpha = 1;
}
// the title over it: a crimson bloom behind the letters, and veins that hang from them and drip
function drawTitleLogoGlow(x, y) {
  const b = tbgBeat();
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#c01838';
  for (let r = 96; r > 20; r -= 16) { ctx.globalAlpha = 0.05 + 0.04 * b; pxDisc(x, y - 14, r); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function drawTitleLogoFx(x, y) {
  const V = [[-70, 2, 14], [-38, 2, 22], [-8, 2, 10], [26, 2, 18], [62, 2, 26]];
  for (const [dx, dy, L] of V) {
    const x0 = x + dx, y0 = y + dy, sway = Math.sin(t * 1.3 + dx) * 1.2;
    ctx.fillStyle = '#3a0814'; pxLine(x0, y0, x0 + sway, y0 + L, 2);
    ctx.fillStyle = '#b62f40'; pxLine(x0, y0, x0 + sway, y0 + L, 1);
    // a drop gathers at the tip and falls
    const u = (t * 0.45 + dx * 0.013) % 1, dyd = u < 0.7 ? 0 : (u - 0.7) * 120;
    ctx.globalAlpha = u < 0.7 ? u / 0.7 : Math.max(0, 1 - (u - 0.7) / 0.3);
    ctx.fillStyle = '#e86672'; pxDisc(x0 + sway, y0 + L + 1 + dyd, 0.8 + 0.6 * Math.min(1, u / 0.7));
    ctx.globalAlpha = 1;
  }
}

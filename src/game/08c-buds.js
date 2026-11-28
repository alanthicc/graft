// ---------- medals (buds in the code): score drops ----------
// Shot-down enemies shed buds that float down the screen. Each one you catch is worth more than the last, up to a cap;
// let one fall off the bottom and the value drops back to the start. Flying in close to collect them is the risk.
const BUD_V = [50, 100, 150, 200, 300, 400, 600, 800, 1000, 1500, 2000];
const BUD_MAG = 54, BUD_GET = 16, BUD_FALL = 58;
let buds = [], budLv = 0, budBest = 0;
function budValue() { return BUD_V[budLv]; }
function budColor(lv, l) { const k = lv / (BUD_V.length - 1); return 'hsl(' + Math.round(130 - 88 * k) + ',' + Math.round(85 + 10 * k) + '%,' + Math.round((l || 62) + 18 * k) + '%)'; }
function dropBuds(e) {
  if (!e.score || e.noBuds) return;
  const n = e.boss ? 22 : e.part ? 6 : e.big ? 4 : e.small ? (Math.random() < 0.5 ? 1 : 0) : 1;
  for (let i = 0; i < n; i++) {
    const a = rand(-Math.PI * 0.95, -Math.PI * 0.05), s = n > 1 ? rand(40, e.boss ? 170 : 110) : rand(10, 40);
    buds.push({ x: e.x + rand(-6, 6), y: e.y + rand(-6, 6), vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: rand(0, 6), r: rand(0, TAU), pull: 0, tier: medalTier(budLv) });
  }
}
function catchBud(b) {
  const v = budValue(); addScore(v);
  popup(b.x, b.y - 8, budLv === BUD_V.length - 1 ? 'MAX ' + v : String(v), MEDAL[b.tier][2]);
  sfx.bud(budLv);
  for (let i = 0; i < 5; i++) { const a = rand(0, TAU); parts.push({ x: b.x, y: b.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, life: 0.25, max: 0.25, size: 1.6, kind: 'spark', color: MEDAL[b.tier][1] }); }
  budLv = Math.min(BUD_V.length - 1, budLv + 1); budBest = Math.max(budBest, budLv);
  if (stageStats) stageStats.buds = (stageStats.buds || 0) + 1;
}
function updateBuds(dt) {
  const p = player, home = !!victory || state === 'clear';
  for (const b of buds) {
    b.t += dt; b.r += dt * 1.6;
    const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
    if (home || (p.alive && d < BUD_MAG + (b.pull ? 30 : 0))) {
      // drawn in toward the ship, faster the longer it is pulled
      b.pull = Math.min(1, b.pull + dt * 3);
      const acc = (home ? 900 : 700) * (0.4 + b.pull);
      b.vx += dx / d * acc * dt; b.vy += dy / d * acc * dt;
      b.vx *= 1 - dt * 3; b.vy *= 1 - dt * 3;
      if (d < BUD_GET && (p.alive || home)) { b.got = true; catchBud(b); }
    } else {
      // drift down with a gentle sway
      b.pull = 0;
      b.vx += (Math.sin(b.t * 2.1) * 14 - b.vx) * Math.min(1, dt * 2);
      b.vy += (BUD_FALL - b.vy) * Math.min(1, dt * 1.6);
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < 6) { b.x = 6; b.vx = Math.abs(b.vx); } else if (b.x > W - 6) { b.x = W - 6; b.vx = -Math.abs(b.vx); }
    if (b.y > H + 10 && !b.got) {
      b.lost = true;
      if (budLv > 0) { popup(b.x, H - 70, 'MEDAL LOST', '#8a96a6'); sfx.budLost(); }
      budLv = 0;
    }
  }
  buds = buds.filter(b => !b.got && !b.lost);
}
// medals: each one takes its metal when it drops and keeps it. Bronze drops first; once the medal value reaches 300
// (four catches in a row) new drops are silver, and from 1000 (eight in a row) they are gold. Miss one and it starts over at bronze.
const MEDAL = [['#4a2610', '#b0662e', '#ffc08a'], ['#3a4450', '#aab6c2', '#ffffff'], ['#5a3a08', '#e8a823', '#fff3b0']];
function medalTier(lv) { return lv >= 8 ? 2 : lv >= 4 ? 1 : 0; }
// the medal's look, painted onto any 2D context g: black outline, dark rim, metal face, a lit upper bevel, a raised inner hex
function paintMedal(g, tier, a0) {
  const [dk, mid, hi] = MEDAL[tier], R = 5 + tier * 0.6, bevel = mixHex(mid, hi, 0.45);
  const hex = (r) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = a0 + i * Math.PI / 3; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); };
  g.fillStyle = '#0c0e12'; hex(R + 1.2);
  g.fillStyle = dk; hex(R);
  g.fillStyle = mid; hex(R - 1.2);
  g.fillStyle = bevel; g.beginPath();
  for (let i = 3; i <= 6; i++) { const a = a0 + i * Math.PI / 3; g.lineTo(Math.cos(a) * (R - 1.2), Math.sin(a) * (R - 1.2)); }
  g.lineTo(0, 0); g.closePath(); g.fill();
  g.fillStyle = dk; hex(R * 0.5);
  g.fillStyle = tier ? hi : mid; hex(R * 0.5 - 0.9);
}
function mixHex(a, b, k) { const A = hexRGB(a), B = hexRGB(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
// in pixel mode each tier is baked once at 9 tilts, quantised to its own palette so every edge is a hard pixel
const MEDAL_TILTS = 9, MB = { ok: null, im: [] };
function medalBakes() {
  if (MB.ok !== null) return MB.ok;
  MB.ok = false;
  if (!PIX) return false;
  for (let tier = 0; tier < 3; tier++) {
    const [dk, mid, hi] = MEDAL[tier], pal = ['#0c0e12', dk, mid, mixHex(mid, hi, 0.45), hi], row = [];
    for (let k = 0; k < MEDAL_TILTS; k++) {
      const c = pixBake(16, 16, g => paintMedal(g, tier, -0.35 + 0.7 * k / (MEDAL_TILTS - 1)), pal, [0, 0.5]);
      if (!c) return false;
      row.push(c);
    }
    MB.im.push(row);
  }
  return (MB.ok = true);
}
function drawBuds() {
  if (!buds.length) return;
  const baked = medalBakes();
  for (const b of buds) {
    const tier = b.tier || 0, R = 5 + tier * 0.6, a0 = Math.sin(b.r * 0.7) * 0.35;
    if (baked) pixDraw(MB.im[tier][Math.round((a0 + 0.35) / 0.7 * (MEDAL_TILTS - 1))], b.x, b.y);
    else { ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y)); paintMedal(ctx, tier, a0); ctx.restore(); }
    // a glint that runs across now and then
    if ((b.t * 1.5) % 2 < 0.12) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round((b.x - R * 0.4) * PXS) / PXS, Math.round((b.y - R * 0.55) * PXS) / PXS, 1, 1); }
  }
}

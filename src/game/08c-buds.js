// ---------- buds: score drops ----------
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
    buds.push({ x: e.x + rand(-6, 6), y: e.y + rand(-6, 6), vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: rand(0, 6), r: rand(0, TAU), pull: 0 });
  }
}
function catchBud(b) {
  const v = budValue(); addScore(v);
  popup(b.x, b.y - 8, budLv === BUD_V.length - 1 ? 'MAX ' + v : String(v), budColor(budLv, 70));
  sfx.bud(budLv);
  for (let i = 0; i < 5; i++) { const a = rand(0, TAU); parts.push({ x: b.x, y: b.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, life: 0.25, max: 0.25, size: 1.6, kind: 'spark', color: budColor(budLv, 74) }); }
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
      if (budLv > 0) { popup(b.x, H - 70, 'BUD LOST', '#8a96a6'); sfx.budLost(); }
      budLv = 0;
    }
  }
  buds = buds.filter(b => !b.got && !b.lost);
}
function drawBuds() {
  if (!buds.length) return;
  const col = budColor(budLv), hot = budColor(budLv, 80), open = 0.35 + 0.65 * budLv / (BUD_V.length - 1);
  for (const b of buds) {
    const pulse = 0.75 + 0.25 * Math.sin(b.t * 7);
    ctx.save(); ctx.translate(b.x, b.y);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.28 * pulse; ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(0, 0, 8 + 2 * open, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.rotate(Math.sin(b.r) * 0.35);
    // petals that open wider as the value climbs
    ctx.fillStyle = col;
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(i * TAU / 4 + Math.PI / 4); ctx.translate(0, -2.2 - 1.6 * open);
      ctx.beginPath(); ctx.ellipse(0, 0, 1.6 + open * 0.8, 2.6 + open * 1.2, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
    // the pod and its bright heart
    ctx.fillStyle = '#16202a'; ctx.beginPath(); ctx.ellipse(0, 0.4, 2.8, 3.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = hot; ctx.beginPath(); ctx.ellipse(0, 0, 2, 2.8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-0.6, -1.4, 1.2, 1.2);
    ctx.restore();
  }
}

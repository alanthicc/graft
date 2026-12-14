// ---------- medals (buds in the code): score drops ----------
// Shot-down enemies shed buds that float down the screen. Each one you catch is worth more than the last, up to a cap;
// let one fall off the bottom and the value drops back to the start. Flying in close to collect them is the risk.
const BUD_V = [50, 100, 150, 200, 300, 400, 600, 800, 1000, 1500, 2000];
const BUD_MAG = 54, BUD_GET = 16, BUD_FALL = 58;
let buds = [], budLv = 0, budBest = 0;
function budValue() { return BUD_V[budLv]; }
function dropBuds(e) {
  if (!e.score || e.noBuds) return;
  // Dec 14 (bio Stage 2 only): popcorn in a formation drops none of its own; the formation pays its medals when you
  // wipe it out (bioFormBonus). Single drops from every pod and flier piled 40-60 medals on screen by mid-stage, over
  // the bullets; now a medal means you cleared a whole squadron, which is what makes it a reward.
  const n = e.buds ?? (bioLook && e.fm && !e.big && !e.boss && !e.part ? 0 : e.boss ? 22 : e.part ? 6 : e.big ? 4 : e.small ? (Math.random() < 0.5 ? 1 : 0) : 1);
  for (let i = 0; i < n; i++) {
    const a = rand(-Math.PI * 0.95, -Math.PI * 0.05), s = n > 1 ? rand(40, e.budSpd || (e.boss ? 170 : 110)) : rand(10, 40);
    buds.push({ x: e.x + rand(-6, 6), y: e.y + rand(-6, 6), vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: rand(0, 6), r: rand(0, TAU), pull: 0, tier: medalTier(budLv) });
  }
}
function catchBud(b) {
  const v = budValue(); addScore(v);
  popup(b.x, b.y - 8, budLv === BUD_V.length - 1 ? 'MAX ' + v : String(v), MEDAL[b.tier][2]);
  if (bioLook) bioSfx.medal(b.tier, budLv); else sfx.bud(budLv);
  for (let i = 0; i < 5; i++) { const a = rand(0, TAU); parts.push({ x: b.x, y: b.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, life: 0.25, max: 0.25, size: 1.6, kind: 'spark', color: MEDAL[b.tier][1] }); }
  budLv = Math.min(BUD_V.length - 1, budLv + 1); budBest = Math.max(budBest, budLv);
  if (stageStats) { stageStats.buds = (stageStats.buds || 0) + 1; stageStats.budScore = (stageStats.budScore || 0) + v; }   // Dec 10 (Pat): the medal tally on the results screen needs the stage's medal total, not just the count
}
function updateBuds(dt) {
  updateCores(dt);   // graft cores ride with the medals (09c-caches.js)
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
// [rim, face, highlight, ribbon]: bright, saturated metals so they read against every background
const MEDAL = [['#8a3c10', '#f08a3c', '#ffe0b8', '#2f9a52'], ['#566474', '#e4edf6', '#ffffff', '#2f74d8'], ['#a8620a', '#ffcc22', '#fffbd8', '#e0283e']];
function medalTier(lv) { return lv >= 8 ? 2 : lv >= 4 ? 1 : 0; }
const medalR = (tier) => 5.4 + tier * 0.7;
// one frame of a hexagonal medal turning on its ribbon: w is how wide it looks (1 = face on), front says which side shows
function paintMedal(g, tier, w, front) {
  const [dk, mid, hi, rib] = MEDAL[tier], R = medalR(tier), face = front ? mid : mixHex(dk, mid, 0.45);
  const hex = (r, oy) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; g.lineTo(Math.cos(a) * r * w, (oy || 0) + Math.sin(a) * r); } g.closePath(); g.fill(); };
  // the ribbon: two tails above the medal, always face on
  g.fillStyle = '#0c0e12'; g.fillRect(-3.4, -R - 4.6, 6.8, 4.4);
  g.fillStyle = rib; g.fillRect(-2.6, -R - 4, 2.2, 3.6); g.fillRect(0.4, -R - 4, 2.2, 3.6);
  g.fillStyle = mixHex(rib, '#ffffff', 0.5); g.fillRect(-2.6, -R - 4, 0.8, 3.6); g.fillRect(0.4, -R - 4, 0.8, 3.6);
  g.fillStyle = '#0c0e12'; hex(R + 1.1);
  g.fillStyle = dk; hex(R);
  g.fillStyle = face; hex(R - 1.1);
  if (!front) return;
  // a bright bevel on the lit upper-left faces, a raised star, and a hot specular streak
  g.fillStyle = mixHex(mid, hi, 0.55); g.beginPath();
  for (let i = 3; i <= 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; g.lineTo(Math.cos(a) * (R - 1.1) * w, Math.sin(a) * (R - 1.1)); }
  g.lineTo(0, 0); g.closePath(); g.fill();
  g.fillStyle = dk; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 1.3 : 3 + tier * 0.3; g.lineTo(Math.cos(a) * r * w, Math.sin(a) * r + 0.5); }
  g.closePath(); g.fill();
  g.fillStyle = hi; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 1.2 : 2.8 + tier * 0.3; g.lineTo(Math.cos(a) * r * w, Math.sin(a) * r); }
  g.closePath(); g.fill();
  if (w > 0.45) { g.fillStyle = '#ffffff'; g.fillRect((-R * 0.55) * w, -R * 0.62, 1.2 * w, 1.2); g.fillRect((-R * 0.55 + 1.2) * w, -R * 0.62 + 1.2, 0.9 * w, 0.9); }
}
function mixHex(a, b, k) { const A = hexRGB(a), B = hexRGB(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
// the turn: 16 frames around a full spin, each tier baked once to its own palette so every edge is a hard pixel
const MEDAL_SPIN = 16, MB = { ok: null, im: [] };
const medalFrame = (k) => { const c = Math.cos(k / MEDAL_SPIN * TAU); return { w: Math.max(0.16, Math.abs(c)), front: c >= 0 }; };
function medalBakes() {
  if (MB.ok !== null) return MB.ok;
  MB.ok = false;
  if (!PIX) return false;
  for (let tier = 0; tier < 3; tier++) {
    const [dk, mid, hi, rib] = MEDAL[tier], pal = ['#0c0e12', dk, mixHex(dk, mid, 0.45), mid, mixHex(mid, hi, 0.55), hi, '#ffffff', rib, mixHex(rib, '#ffffff', 0.5)], row = [];
    for (let k = 0; k < MEDAL_SPIN; k++) {
      const f = medalFrame(k), c = pixBake(18, 24, g => paintMedal(g, tier, f.w, f.front), pal, [0, 0.5]);
      if (!c) return false;
      row.push(c);
    }
    MB.im.push(row);
  }
  return (MB.ok = true);
}
function drawBuds() {
  if (!buds.length) return;
  const baked = !artOk('md_0_0') && medalBakes();
  for (const b of buds) {
    const bm = bioLook && artOk('bm_0_0');   // bio Stage 2: Pat's Gemini star medals on ribbons (tools/art/fx/bio_medals.py)
    const tier = b.tier || 0, R = bm ? 9 : medalR(tier), k = ((Math.floor(b.r * 1.8 / TAU * MEDAL_SPIN) % MEDAL_SPIN) + MEDAL_SPIN) % MEDAL_SPIN, f = medalFrame(k);
    const pulse = 0.75 + 0.25 * Math.sin(b.t * 7);
    // white corner brackets that breathe in and out: pickup language, not bullet language. A round glow in the
    // medal's metal read as one more orange shot on the busy stages, so the medal frames itself instead
    const q = R + 3 + 1.2 * pulse, L = 2.2;
    ctx.globalAlpha = 0.55 + 0.35 * pulse; ctx.fillStyle = '#0c0e12';
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { ctx.fillRect(b.x + sx * q - (sx > 0 ? L + 0.5 : 0.5), b.y + sy * q - 1.5, L + 2, 3); ctx.fillRect(b.x + sx * q - 1.5, b.y + sy * q - (sy > 0 ? L + 0.5 : 0.5), 3, L + 2); }
    ctx.fillStyle = '#ffffff';
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { ctx.fillRect(b.x + sx * q - (sx > 0 ? L : 0), b.y + sy * q - 0.5, L + 1, 1); ctx.fillRect(b.x + sx * q - 0.5, b.y + sy * q - (sy > 0 ? L : 0), 1, L + 1); }
    ctx.globalAlpha = 1;
    const mk = (bm ? 'bm_' : 'md_') + tier + '_' + k;   // v35: hand-shaded sprites (tools/art/fx/medals.py) when they loaded
    if (artOk(mk)) { SPR[mk].pulse = false; spr(mk, b.x, b.y, 1); }
    else if (baked) pixDraw(MB.im[tier][k], b.x, b.y);
    else { ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y)); paintMedal(ctx, tier, f.w, f.front); ctx.restore(); }
    // a four-point sparkle that flashes across the face as it turns toward you
    if (!bm && f.front && f.w > 0.9 && (b.t * 2) % 2 < 0.3) {
      const sx = Math.round((b.x + R * 0.35) * PXS) / PXS, sy = Math.round((b.y - R * 0.45) * PXS) / PXS, L = 1 + tier * 0.5;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - 0.5, sy - 0.5 - L, 1, 1 + 2 * L); ctx.fillRect(sx - 0.5 - L, sy - 0.5, 1 + 2 * L, 1);
    }
  }
}

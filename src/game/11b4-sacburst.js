// ---------- v52: the egg sac bursts when the Matriarch dies (Pat) ----------
// While her death blasts go off the sac convulses, swelling and shuddering. With the last blast it rips open down its
// middle: the two halves peel apart and sag away into the dark, a gout of blood mist sprays from the tear, and the eggs
// pour out toward you. Each egg tumbles and bursts in a splash of yolk and shell, some letting out a half-formed mite
// that twitches and dies as it falls. Torn skin and egg clusters tumble past, and chunks of flesh rain across the
// whole screen for a few seconds. It is spectacle only: nothing in it can hurt you.
const SAC_HEAVE = 3.3, SAC_SPLIT = 3.4;            // v52: it rips once the death flashes have faded, while your ship swoops back            // convulsing, then splitting (seconds)
// the tear, top to bottom, as a fraction of the sac's width either side of its middle
const SAC_SEAM = [[0.0, -0.5], [0.012, -0.36], [-0.016, -0.22], [0.02, -0.08], [-0.01, 0.06], [0.018, 0.2], [-0.014, 0.34], [0.006, 0.5]];
let sacGore = [], sacRain = 0, sacRipAt = -1;
function sacBurstStart() {
  sacGore = []; sacRain = 0; sacRipAt = t + SAC_HEAVE;
  later(SAC_HEAVE, sacRip);
}
// the rip: blood mist, the eggs, the skin, and the rain of flesh after them
function sacRip() {
  if (!artOk('st_m3_sac')) return;
  const s = SPR.st_m3_sac, k = ENEMY_S * BOSS_S, h = s.h * k;
  const x = MAT_SAC.x, y = Math.max(-40, MAT_SAC.y + h * 0.3);
  shake = Math.max(shake, 0.7); flash = Math.max(flash, 0.2);
  sfx.lampreyDie(x); later(0.12, () => sfx.nautDie(x));
  // Dec 2 (Pat): a rolling cloud of sickly, diseased smoke out of the tear, bile green and bruised yellow
  // Dec 6 (Pat: "more smokey"): more and slower puffs that hang longer, and each one billows (see sacPuff)
  const nPuff = PERF.lite ? 20 : 32;
  for (let i = 0; i < nPuff; i++) { const L = rand(3.2, 5.2); sacGore.push({ k: 'smoke', x: x + rand(-80, 80), y: y + rand(-40, 40), vx: rand(-45, 45), vy: rand(-5, 40), r: rand(16, 32), life: L, max: L, wait: rand(0, 0.9), c: i % 3 }); }
  // and a low, wide haze that rolls out over the screen and thins away
  for (let i = 0; i < 6; i++) { const L = rand(4.5, 6.5); sacGore.push({ k: 'smoke', haze: true, x: x + rand(-120, 120), y: y + rand(10, 70), vx: rand(-25, 25), vy: rand(8, 26), r: rand(38, 56), life: L, max: L, wait: rand(0.2, 1.2), c: i % 3 }); }
  for (let i = 0; i < 14; i++) sacGore.push({ k: 'mist', x: x + rand(-40, 40), y: y + rand(-20, 30), vx: rand(-70, 70), vy: rand(10, 90), r: rand(14, 30), life: 0, max: 0 }); { const g = sacGore[sacGore.length - 1]; g.life = g.max = rand(1.2, 2.2); }
  for (let i = 0; i < 34; i++) {
    const a = Math.PI / 2 + rand(-1.15, 1.15), v = rand(70, 230);
    sacGore.push({ k: 'egg', x: x + rand(-30, 30), y: y + rand(-10, 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 30, r: rand(2.6, 4.2), rot: rand(0, TAU), wait: rand(0, 0.5), life: rand(0.7, 2.4) });
  }
  for (let i = 0; i < 7; i++) {
    const key = i % 3 === 2 ? 'st_m3_drift_c' + (i % 3) : 'st_m3_drift_e' + (i % 4);
    sacGore.push({ k: 'skin', key, x: x + rand(-90, 90), y: y + rand(-30, 10), vx: rand(-90, 90), vy: rand(20, 90), rot: rand(0, TAU), vr: 0, sc: k * rand(0.8, 1.2), life: 9 });   // Dec 7: no tumble (a spinning sprite re-samples every turn step and flashes, as the drift pieces did)
  }
  sacRain = 3.2;
}
// one egg bursting: yolk, shell and sometimes a half-formed mite
function sacPop(e) {
  for (let i = 0; i < 4; i++) { const a = rand(0, TAU), v = rand(25, 80); sacGore.push({ k: 'yolk', x: e.x, y: e.y, vx: e.vx * 0.3 + Math.cos(a) * v, vy: e.vy * 0.3 + Math.sin(a) * v, r: rand(0.8, 1.6), life: rand(0.3, 0.6), max: 0.8, c: Math.random() < 0.65 ? '#d9b46e' : '#6e2230' }); }
  for (let i = 0; i < 3; i++) { const a = rand(0, TAU), v = rand(30, 80); sacGore.push({ k: 'shell', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rand(0.9, 1.5), life: rand(0.6, 1.1), max: 1.1 }); }
  if (Math.random() < 0.4) sacGore.push({ k: 'hatch', x: e.x, y: e.y, vx: e.vx * 0.4, vy: e.vy * 0.4, rot: rand(0, TAU), life: rand(1.1, 1.8), max: 1.8, ph: rand(0, TAU) });
  sfx.miteDie(e.x);
}
function updateSacBurst(dt) {
  if (!sacGore.length && sacRain <= 0) return;
  const add = [];
  for (const g of sacGore) {
    if (g.wait > 0) { g.wait -= dt; continue; }
    g.life -= dt; g.x += g.vx * dt; g.y += g.vy * dt;
    if (g.k === 'egg') { g.vy += 170 * dt; g.vx *= 1 - 0.4 * dt; g.rot += dt * 3; if (g.life <= 0 || g.y > H - 30) { g.life = 0; sacPop(g); } }
    else if (g.k === 'mist') { g.vx *= 1 - 1.5 * dt; g.vy *= 1 - 1.5 * dt; g.r += 18 * dt; }
    else if (g.k === 'smoke') { g.vx *= 1 - 0.7 * dt; g.vy = g.vy * (1 - 0.7 * dt) - 4 * dt; g.r += (g.haze ? 9 : 10) * dt * (1.2 - g.life / g.max * 0.6); g.x += Math.sin(t * 0.9 + g.r) * 5 * dt; }
    else if (g.k === 'skin') { g.vy += 60 * dt; g.rot += g.vr * dt; if (Math.random() < 1.6 * dt && g.life > 6) add.push({ k: 'smoke', x: g.x + rand(-10, 10), y: g.y, vx: g.vx * 0.2, vy: g.vy * 0.2, r: rand(6, 11), life: 1.6, max: 1.6, c: Math.floor(rand(0, 3)) }); if (Math.random() < 6 * dt) add.push({ k: 'yolk', x: g.x + rand(-8, 8), y: g.y, vx: rand(-10, 10), vy: g.vy * 0.5, r: rand(0.8, 1.6), life: 0.6, max: 0.6, c: '#4e121c' }); }
    else if (g.k === 'chunk') { g.vy += 45 * dt; g.x += Math.sin(g.ph + g.life * 3) * 8 * dt; g.rot += g.vr * dt; if (Math.random() < 3 * dt) add.push({ k: 'yolk', x: g.x, y: g.y, vx: 0, vy: g.vy * 0.3, r: 0.8, life: 0.5, max: 0.5, c: '#3e0e16' }); }
    else if (g.k === 'hatch') { g.vy += 120 * dt; g.vx *= 1 - dt; }
    else { g.vy += 140 * dt; g.vx *= 1 - dt; }
  }
  sacGore = sacGore.filter(g => g.life > 0 && g.y < H + 120);
  if (sacRain > 0) {
    sacRain -= dt;
    // v52: fewer, slower and dark: ragged scraps of meat, never a round red dot that reads as a bullet
    if (Math.random() < 5 * dt) sacGore.push({ k: 'chunk', x: rand(10, W - 10), y: rand(-30, -10), vx: rand(-15, 15), vy: rand(35, 80), r: rand(3.5, 6.5), rot: rand(0, TAU), vr: rand(-2.5, 2.5), ph: rand(0, TAU), life: 9,
      sh: Array.from({ length: 7 }, (_, i) => rand(0.45, 1.1) * (i % 2 ? 0.7 : 1)) });
  }
  if (sacGore.length < 600) for (const g of add) sacGore.push(g);
}
// the sac itself while it heaves and splits (drawn far behind, in the backdrop)
function drawSacBurst(d) {
  const s = SPR.st_m3_sac, k = ENEMY_S * BOSS_S, w = s.w * k, h = s.h * k, x = MAT_SAC.x, y = MAT_SAC.y;
  if (d < SAC_HEAVE) {
    const u = d / SAC_HEAVE, q = 1 + (0.02 + 0.05 * u) * Math.sin(d * (14 + 20 * u));
    ctx.save(); ctx.translate(x + Math.sin(d * 37) * 3 * u, y + d * 6); ctx.scale(q, 1 / q);
    spr('st_m3_sac', 0, 0, k);
    ctx.restore();
    heartGlow(x, y + h * 0.3, 30 + 40 * u, 0.25 + 0.4 * u * (0.5 + 0.5 * Math.sin(d * 30)));
    return;
  }
  const e = d - SAC_HEAVE, u = Math.min(1, e / SAC_SPLIT), ease = 1 - (1 - u) * (1 - u) * (1 - u);
  const seam = SAC_SEAM.map(([fx, fy]) => [fx * w, fy * h]);
  for (const side of [-1, 1]) {
    const P = [[side * w * 0.5, -h * 0.5], ...seam, [side * w * 0.5, h * 0.5]];
    const hx = side * w * 0.12, hy = -h * 0.45;                            // each half swings about its top
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, u - 0.45) / 0.55);
    ctx.translate(x + side * (8 + 70 * ease), y + e * e * 22);
    ctx.translate(hx, hy); ctx.rotate(side * 0.38 * ease); ctx.translate(-hx, -hy);
    ctx.beginPath(); P.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.closePath(); ctx.clip();
    ctx.drawImage(s.im, -w / 2, -h / 2, w, h);
    // Dec 2 (Pat): the halves darken as they fall, but only the sac itself; a flat fill over the clip showed as a
    // red box round each half
    const dk = s.dark === undefined ? (s.dark = tintOf(s.im, '#28060c')) : s.dark;
    if (dk) { ctx.globalAlpha *= 0.55 * ease; ctx.drawImage(dk, -w / 2, -h / 2, w, h); }
    ctx.restore();
    // Dec 2 (Pat): no red line along the torn edges
  }
  if (e < 0.8) heartGlow(x, y + h * 0.2, 70 * (1 - e / 0.8) + 20, 0.7 * (1 - e / 0.8));
}
// the gore in front: drawn over the backdrop, under the ships
const SS_NF = 14;   // frames per puff in sacsmoke.py
function drawSacGore() {
  if (!sacGore.length) return;
  const D = PIX ? pxDisc : (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
  // Dec 7 (Pat: "smoke effects look like bubbles"): the smoke and the blood mist are drawn pixel frames now
  // (tools/art/fx/sacsmoke.py), puffs of billows on the shared bile, olive and smoke ramps that swell, churn and tear
  // apart; the wide haze and the mist are thin veils of every other pixel. Each puff picks its frame size once, from
  // how big it starts, and plays its frames over its life. Haze goes first, under the rest.
  const ssFrame = (g) => Math.min(SS_NF - 1, Math.floor((1 - Math.max(0, g.life) / g.max) * SS_NF));
  for (const haze of [true, false]) for (const g of sacGore) if (g.k === 'smoke' && !(g.wait > 0) && !!g.haze === haze) {
    if (!g.ss) { g.ss = 'ss_' + 'gyb'[g.c] + (haze ? 'h0' : (g.r < 12 ? 's' : g.r < 22 ? 'm' : 'l') + (Math.random() * 2 | 0)) + '_'; g.sc = g.r < 12 ? 0.75 : 1; }
    spr(g.ss + ssFrame(g), g.x, g.y, g.sc);
  }
  for (const g of sacGore) if (g.k === 'mist' && !(g.wait > 0)) { if (!g.ss) g.ss = 'ss_rs' + (Math.random() * 2 | 0) + '_'; spr(g.ss + ssFrame(g), g.x, g.y, 1); }
  ctx.globalAlpha = 1;
  for (const g of sacGore) if (g.k === 'skin') { ctx.globalAlpha = Math.min(1, g.life); spr(g.key, g.x, g.y, g.sc, g.rot + 0.0001); }
  ctx.globalAlpha = 1;
  for (const g of sacGore) {
    if (g.wait > 0) continue;
    if (g.k === 'egg') {
      // an oval egg tumbling end over end, dull and veined so it never reads as a bright shot
      const ex = Math.cos(g.rot) * g.r * 0.45, ey = Math.sin(g.rot) * g.r * 0.45;
      ctx.fillStyle = '#2a1016'; D(g.x - ex, g.y - ey, g.r * 0.8 + 0.9); D(g.x + ex, g.y + ey, g.r * 0.8 + 0.9);
      ctx.fillStyle = '#a8906e'; D(g.x - ex, g.y - ey, g.r * 0.8); D(g.x + ex, g.y + ey, g.r * 0.8);
      ctx.fillStyle = '#cdb894'; D(g.x - ex * 0.6 - g.r * 0.2, g.y - ey * 0.6 - g.r * 0.25, g.r * 0.38);
      ctx.fillStyle = '#7a2838'; D(g.x + ex, g.y + ey, g.r * 0.3);
    } else if (g.k === 'chunk') {
      // a ragged scrap: a jagged outline turning as it falls, dark meat with a dull sinew streak
      const P = g.sh.map((q, i) => { const a = g.rot + i * TAU / g.sh.length; return [g.x + Math.cos(a) * g.r * q, g.y + Math.sin(a) * g.r * q * 0.75]; });
      const poly = (sc, ox, oy) => { ctx.beginPath(); P.forEach(([px, py], i) => { const X = g.x + (px - g.x) * sc + ox, Y = g.y + (py - g.y) * sc + oy; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); ctx.fill(); };
      ctx.fillStyle = '#12060a'; poly(1.18, 0, 0.5);
      ctx.fillStyle = '#3a0e16'; poly(1, 0, 0);
      ctx.fillStyle = '#5c1c26'; poly(0.5, -g.r * 0.18, -g.r * 0.2);
      ctx.strokeStyle = '#8a5a52'; ctx.lineWidth = 1; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); ctx.lineTo((P[3][0] + g.x) / 2, (P[3][1] + g.y) / 2); ctx.stroke(); ctx.globalAlpha = 1;
    } else if (g.k === 'yolk') { ctx.globalAlpha = Math.min(1, g.life / g.max * 1.6); ctx.fillStyle = g.c; D(g.x, g.y, g.r); ctx.globalAlpha = 1; }
    else if (g.k === 'shell') { ctx.globalAlpha = Math.min(1, g.life / g.max * 2); ctx.fillStyle = '#e6d4b2'; D(g.x, g.y, g.r); ctx.globalAlpha = 1; }
    else if (g.k === 'hatch') {
      const a = Math.min(1, g.life / g.max * 2), tw = Math.sin(t * 34 + g.ph) * 0.5 * (g.life / g.max);
      ctx.globalAlpha = a * 0.9; spr('st_mite', g.x, g.y, ENEMY_S * 0.7, g.rot + tw + 0.0001); ctx.globalAlpha = 1;
    }
  }
  ctx.globalAlpha = 1;
}

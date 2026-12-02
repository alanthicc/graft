// ---------- v55 (preview): Sunfall, the Heliostat's death ----------
// Through its staged death the hull halves are pried apart and shafts of light pour out of the widening gap. When
// it dies the halves blow off to either side, tumbling away on fire, and the caged sun hangs bare: it swells and
// throws out rays, then caves in on itself to a point while your ship dives into the fire, and as you punch out of
// the top it goes nova: two rings of light race out across the screen, streaks of sunlight fling outward, and a
// slow fall of solar embers drifts down for a few seconds. It is spectacle only: nothing in it can hurt you.
const SUN_SWELL = 1.35, SUN_NOVA = 2.0, SUN_RAIN = 3.6;   // seconds from the death: swelling, then the nova
let sunfall = null;
function sunfallReset() { sunfall = null; }
function sunfallStart(e) {
  const k = HS_K, cx = e.x + HS.core[0], cy = e.y + HS.core[1];
  const halves = [-1, 1].map(sd => ({ sd, x: e.x + sd * (e.split + 46), y: e.y, vx: sd * rand(150, 180), vy: rand(-30, 10), rot: 0, vr: sd * rand(1.4, 2.1) }));
  // the cage bars fly off as burning scrap
  for (let i = 0; i < 10; i++) { const a = rand(0, TAU), v = rand(90, 220); parts.push({ kind: 'plate', key: 'st_plate' + ((Math.random() * 5) | 0), x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: rand(0, TAU), vr: rand(-8, 8), size: rand(0.8, 1.3), life: 1.4, max: 1.4, burn: true }); }
  sunfall = { t0: t, cx, cy, halves, rays: Array.from({ length: 18 }, (_, i) => ({ a: i * TAU / 18 + rand(-0.08, 0.08), l: rand(0.7, 1.3), w: rand(0.6, 1.2) })), nova: false, streaks: [], embers: [], rain: 0 };
  shake = Math.max(shake, 0.8); sfx.boom(true, cx);
  for (const sd of [-1, 1]) later(0.08, () => explode(cx + sd * 34, cy, 2.0, '#ffc04a'));
}
// timed off the victory run, so the sun caves in while your ship dives into the fire and goes nova as it punches out
function sunClock(s) { return victory ? victory.t : t - s.t0; }
function updateSunfall(dt) {
  const s = sunfall; if (!s) return;
  const d = sunClock(s);
  for (const h of s.halves) {
    h.vy += 70 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt;
    if (h.x > -140 && h.x < W + 140 && Math.random() < 14 * dt) {
      const ox = h.x - h.sd * rand(10, 40), oy = h.y + rand(-30, 30);
      parts.push({ x: ox, y: oy, vx: rand(-30, 30), vy: rand(-50, -10), life: 0.5, max: 0.5, size: rand(6, 10), kind: 'fire' });
      parts.push({ x: ox, y: oy, vx: rand(-15, 15), vy: rand(-30, -5), life: 1.2, max: 1.2, size: rand(9, 15), kind: 'smoke' });
      if (Math.random() < 0.25) explode(ox, oy, rand(0.7, 1.1), '#ffc04a');
    }
  }
  // the collapse: sparks pulled into the sun from all round
  if (d > SUN_SWELL && d < SUN_NOVA) for (let i = 0; i < 4; i++) { const a = rand(0, TAU), r = rand(80, 170); parts.push({ x: s.cx + Math.cos(a) * r, y: s.cy + Math.sin(a) * r, vx: -Math.cos(a) * r * 3, vy: -Math.sin(a) * r * 3, life: 0.32, max: 0.32, size: 2, kind: 'spark', color: i % 2 ? '#fff2c0' : '#ffb347' }); }
  if (d >= SUN_NOVA && !s.nova) {
    s.nova = true; s.rain = SUN_RAIN;
    wave(s.cx, s.cy, 1.8, 0.8); shake = Math.max(shake, 1); flash = Math.max(flash, 0.9); rumble && rumble(0.9, 1, 500);   // Dec 2 (Pat): the nova ends on the white flash every boss has
    sfx.boom(true, s.cx); later(0.1, () => sfx.boom(true, s.cx));
    for (let i = 0; i < 36; i++) { const a = i * TAU / 36 + rand(-0.04, 0.04), v = rand(260, 420); s.streaks.push({ x: s.cx, y: s.cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.6, 0.95), max: 0.95, gold: i % 3 !== 0 }); }
    spark(s.cx, s.cy, 50, '#fff2c0', 360); spark(s.cx, s.cy, 30, '#ffb347', 260);
  }
  for (const q of s.streaks) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - 1.6 * dt; q.vy *= 1 - 1.6 * dt; }
  s.streaks = s.streaks.filter(q => q.life > 0);
  if (s.rain > 0) {
    s.rain -= dt;
    // embers: thin flickering motes of sunlight with a short tail, never a round dot that reads as a bullet
    if (Math.random() < 22 * dt) s.embers.push({ x: rand(0, W), y: rand(-20, -4), vy: rand(40, 90), ph: rand(0, TAU), sw: rand(6, 16), life: 9, hot: Math.random() < 0.3 });
  }
  for (const q of s.embers) { q.y += q.vy * dt; q.ph += dt * 2.2; q.life -= dt; }
  s.embers = s.embers.filter(q => q.y < H + 20 && q.life > 0);
  if (d > SUN_NOVA + 1 && !s.embers.length && !s.streaks.length && s.halves.every(h => h.x < -160 || h.x > W + 160 || h.y > H + 160)) sunfall = null;
}
// pixel-true lines and rings (square pixels in the pixel build, smooth strokes otherwise)
function sfLine(x0, y0, x1, y1, w, col) { if (PIX) { ctx.fillStyle = col; pxLine(x0, y0, x1, y1, w); return; } ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
function sfRing(x, y, r, w, col) { if (PIX) { ctx.fillStyle = col; pxArc(x, y, r, 0, TAU, w); return; } ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
// the halves tumble away under the bullets and the ship; the sun and its light go over them
function drawSunfall() {
  const s = sunfall; if (!s) return;
  const d = sunClock(s);
  for (const h of s.halves) {
    if (h.x < -160 || h.x > W + 160) continue;
    ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.rot); ctx.translate(-h.sd * 46, 0);
    hsSpr(h.sd < 0 ? 'st_hs_hullL' : 'st_hs_hullR', 0, 0, 0);
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'lighter';
  const G = PIX ? pxGlow : (x, y, r, c) => glowDot(x, y, r, c);
  if (d < SUN_NOVA) {
    // swelling, rays flickering out, then caving in to a point
    const sw = d < SUN_SWELL ? 1 + 0.9 * (d / SUN_SWELL) : Math.max(0.05, 1.9 * (1 - (d - SUN_SWELL) / (SUN_NOVA - SUN_SWELL)) ** 2);
    const fl = 0.85 + 0.15 * Math.sin(d * 40);
    ctx.lineCap = 'round';
    for (const r of s.rays) {
      const L = 60 + 140 * sw * r.l * fl, a = r.a + d * 0.25;
      ctx.globalAlpha = 0.35 * Math.min(1, sw); sfLine(s.cx, s.cy, s.cx + Math.cos(a) * L, s.cy + Math.sin(a) * L, 7 * r.w * Math.min(1, sw), '#ffb347');
      ctx.globalAlpha = 0.6 * Math.min(1, sw); sfLine(s.cx, s.cy, s.cx + Math.cos(a) * L * 0.7, s.cy + Math.sin(a) * L * 0.7, 2 * r.w, '#fff2c0');
    }
    ctx.globalAlpha = 1; ctx.lineCap = 'butt';
    G(s.cx, s.cy, 150 * sw, 'rgba(255,140,40,0.5)');
    G(s.cx, s.cy, 80 * sw, 'rgba(255,210,120,0.9)');
    G(s.cx, s.cy, 40 * sw, 'rgba(255,255,240,1)');
    // the bare sun itself: a hard white-gold disc with a ragged gold rim (Dec 2: sized to the bigger reactor)
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ffc85a'; if (PIX) pxDisc(s.cx, s.cy, 28 * sw + 1); else { ctx.beginPath(); ctx.arc(s.cx, s.cy, 28 * sw + 1, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#fffbe8'; if (PIX) pxDisc(s.cx, s.cy, 20 * sw + 0.6); else { ctx.beginPath(); ctx.arc(s.cx, s.cy, 20 * sw + 0.6, 0, TAU); ctx.fill(); }
    ctx.globalCompositeOperation = 'lighter';
  } else {
    // the nova: a white ring and a gold ring behind it, racing out past the edges of the screen
    const age = d - SUN_NOVA;
    if (age < 1.1) {
      const k = age / 1.1, r = 10 + 470 * (1 - (1 - k) ** 2.2);
      // a wide soft band of orange heat, a gold ring inside the front, then a thin white-hot leading edge
      ctx.globalAlpha = 0.22 * (1 - k); sfRing(s.cx, s.cy, r * 0.74, 26 * (1 - k) + 4, '#ff7a20');
      ctx.globalAlpha = 0.5 * (1 - k); sfRing(s.cx, s.cy, r * 0.88, 7 * (1 - k) + 2, '#ffb347');
      ctx.globalAlpha = 0.9 * (1 - k); sfRing(s.cx, s.cy, r, 2.5 * (1 - k) + 1, '#fff6dc');
      ctx.globalAlpha = 1;
      G(s.cx, s.cy, 120 * (1 - k) + 20, 'rgba(255,220,140,' + (0.8 * (1 - k)).toFixed(2) + ')');
    }
    ctx.lineCap = 'round';
    for (const q of s.streaks) { const a = q.life / q.max; ctx.globalAlpha = a; sfLine(q.x, q.y, q.x - q.vx * 0.07, q.y - q.vy * 0.07, 2 * a + 0.6, q.gold ? '#ffc85a' : '#fff6dc'); }
    ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
  }
  for (const q of s.embers) {
    const x = q.x + Math.sin(q.ph) * q.sw, f = 0.55 + 0.45 * Math.sin(q.ph * 5);
    ctx.globalAlpha = 0.5 * f; sfLine(x, q.y, x - Math.cos(q.ph) * q.sw * 0.2, q.y - 6, 1, q.hot ? '#fff2c0' : '#ffa040');
    ctx.globalAlpha = f; ctx.fillStyle = q.hot ? '#fffbe8' : '#ffc070'; ctx.fillRect(x - 0.5, q.y - 0.5, 1.2, 1.2);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// through the staged death: the halves pried apart, and shafts of light out of the gap (drawn by drawHeliostat)
function hsDyingSplit(e) { if (!e.dying) return 0; const u = clamp(e.dying.t / DEATH_LEN, 0, 1); return 34 * u * u; }
function hsDyingLight(e) {
  if (!e.dying) return;
  const u = clamp(e.dying.t / DEATH_LEN, 0, 1), cx = e.x + HS.core[0], cy = e.y + HS.core[1];
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const sd = i % 2 ? 1 : -1, a = Math.PI / 2 + sd * (0.15 + (i >> 1) * 0.28) + Math.sin(e.dying.t * 1.7 + i) * 0.05, L = 90 + 260 * u;
    ctx.globalAlpha = (0.12 + 0.3 * u) * (0.8 + 0.2 * Math.sin(e.dying.t * 23 + i * 2));
    sfLine(cx, cy, cx + Math.cos(a) * L, cy + Math.sin(a) * L, 6 + 10 * u, '#ffc85a');
    sfLine(cx, cy, cx + Math.cos(-a) * L * 0.6, cy + Math.sin(-a) * L * 0.6, 4 + 6 * u, '#ffc85a');
    ctx.globalAlpha *= 1.6; sfLine(cx, cy, cx + Math.cos(a) * L * 0.8, cy + Math.sin(a) * L * 0.8, 1.5 + 2 * u, '#fff2c0');
  }
  ctx.globalAlpha = 1; ctx.lineCap = 'butt'; ctx.globalCompositeOperation = 'source-over';
}

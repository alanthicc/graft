// ---------- v36: Stage 3's surface tanks (art/pixel/st_tank_*.png, made by tools/art/fx/tank.py) ----------
// Heavy crawlers on the scorched ground (Pat: "tank like enemies trawling on the surface. Heavy treads, kicking up
// brownish dust like the planet surface"). A tank rides the planet's scroll and grinds a little faster than it
// towards you, its four tread blocks rolling, rust-brown dust boiling off the rear treads and hanging on the ground
// behind it. The turret turns slowly to follow you and fires heavy shells: a burst of three big slow pods, then a
// fan of five. It is tough (armoured, 36 hp) and worth a lot. The dust lives on the tank and is drawn under it.
const TANK_DUST = ['#7a5a40', '#9a7656', '#b8946c', '#d2b08a'];   // lighter than the ground, so it reads
const TANK_MZ = 28;   // pivot to muzzle, screen px
function tank(x, o) {
  o = o || {};
  return spawn({ type: 'tank', ground: true, armor: true, big: true, x, y: -52, hp: o.hp || 36, score: 2500, gunA: Math.PI / 2, trk: 0, dust: [], dustT: 0,
    fireT: o.delay ?? 1.4, alt: 0, burst: 0, burstT: 0, tx: o.tx ?? x, boxes: [[0, -10, 19], [0, 11, 19]],
    update(e, dt) {
      e.t += dt;
      const gv = scrollV * PLANET_K, own = o.vy || 18;
      e.y += (gv + own) * dt; e.x += clamp(e.tx - e.x, -8, 8) * dt;
      e.trk += own * dt;
      e.gunA = lerpAng(e.gunA, aim(e.x, e.y), Math.min(1, dt * 1.3));
      // fire only once well on screen, and not when it has rolled down past you
      const live = e.y > 40 && e.y < H * 0.72;
      e.fireT -= dt;
      if (live && e.fireT <= 0 && !e.burst) { e.alt++; if (e.alt % 2) { e.burst = 3; e.burstT = 0; } else tankFan(e); e.fireT = 2.5; }
      if (e.burst) { e.burstT -= dt; if (e.burstT <= 0) { e.burstT = 0.2; e.burst--; tankShell(e, aim(e.x, e.y) + (e.burst - 1) * 0.05, 92, 6); } }
      e.recoil = Math.max(0, (e.recoil || 0) - dt * 4);
      // the dust off the treads: thrown back and out, then left lying on the ground as it scrolls
      e.dustT -= dt;
      if (e.y > -40 && e.y < H + 30) while (e.dustT <= 0) {
        e.dustT += 0.03;
        const sx = Math.random() < 0.5 ? -1 : 1, front = Math.random() < 0.22;
        e.dust.push({ x: e.x + sx * rand(19, 27), y: e.y + (front ? rand(14, 30) : rand(-34, -28)), vx: sx * rand(4, 18), vy: rand(-26, -6), life: 0, max: rand(1.1, 2.0), r: rand(3, 5), c: (Math.random() * 3) | 0 });
      }
      for (const d of e.dust) { d.life += dt; d.x += d.vx * dt; d.y += (d.vy + gv) * dt; d.vx *= 1 - dt * 1.6; d.vy *= 1 - dt * 1.4; }
      e.dust = e.dust.filter(d => d.life < d.max);
      if (e.y > H + 60) e.gone = true;
    },
    onDeath(e) {
      // the wreck throws a last cloud of grit
      for (let i = 0; i < 6; i++) later(i * 0.06, () => explode(e.x + rand(-18, 18), e.y + rand(-22, 22), 0.7));
      spark(e.x, e.y, 14, '#c8905a', 160);
    },
    draw: drawTank });
}
function tankMuzzle(e) { const k = TANK_MZ - (e.recoil || 0) * 4; return [e.x + Math.cos(e.gunA) * k, e.y + Math.sin(e.gunA) * k]; }
function tankShell(e, a, spd, r) {
  const [mx, my] = tankMuzzle(e);
  eshot(mx, my, a, spd, false, r);
  e.recoil = 1; sfx.tankGun(e.x);
  parts.push({ x: mx, y: my, vx: 0, vy: 0, life: 0.14, max: 0.14, size: 10, kind: 'muzzle', color: '#ffd28a' });
  for (let i = 0; i < 3; i++) e.dust.push({ x: mx, y: my, vx: Math.cos(a) * rand(10, 30) + rand(-8, 8), vy: Math.sin(a) * rand(10, 30) + rand(-8, 8), life: 0, max: rand(0.4, 0.7), r: rand(2, 3), c: 3 });
}
function tankFan(e) {
  const a = aim(e.x, e.y);
  for (let i = -2; i <= 2; i++) tankShell(e, a + i * 0.22, 118 - Math.abs(i) * 6, 4);
  if (thornsOn()) { const [mx, my] = tankMuzzle(e); eshot(mx, my, a, 170, true); }
}
function drawTank(e) {
  // dust first, so it lies on the ground under the hull
  for (const d of e.dust) {
    const u = d.life / d.max, r = d.r * (1 + u * 1.8);
    ctx.globalAlpha = 0.7 * (1 - u * u) * Math.min(1, d.life * 8); ctx.fillStyle = TANK_DUST[d.c];
    if (PIX) pxDisc(d.x, d.y, r); else { ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, TAU); ctx.fill(); }
    ctx.globalAlpha *= 0.7; ctx.fillStyle = TANK_DUST[Math.min(3, d.c + 1)];
    if (PIX) pxDisc(d.x - r * 0.25, d.y - r * 0.3, r * 0.55);
  }
  ctx.globalAlpha = 1;
  if (!artOk('st_tank_0')) { fallbackBlob(e.x, e.y, 26, '#2c464d'); return; }
  // a soft shadow on the ground, cast down and right
  ctx.fillStyle = '#050203'; ctx.globalAlpha = 0.35; if (PIX) { pxDisc(e.x + 4, e.y + 5, 30); } ctx.globalAlpha = 1;
  const f = Math.floor(e.trk / 0.75) % 4;
  scaledAt(e.x, e.y, ENEMY_S, () => {
    spr('st_tank_' + f, e.x, e.y, 1);
    sprGlow('st_tank_' + f + '_glow', e.x, e.y, 1, 0.0001, 0.5 + 0.3 * Math.sin(t * 3 + e.x));
  });
  const [gx, gy] = [e.x - Math.cos(e.gunA) * (e.recoil || 0) * 3, e.y - Math.sin(e.gunA) * (e.recoil || 0) * 3];
  scaledAt(gx, gy, ENEMY_S, () => {
    spr('st_tank_gun', gx, gy, 1, e.gunA - Math.PI / 2);
    sprGlow('st_tank_gun_glow', gx, gy, 1, e.gunA - Math.PI / 2, 0.5 + (e.recoil > 0.5 ? 0.6 : 0.2 * Math.sin(t * 4)));
  });
}

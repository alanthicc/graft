// ---------- v36: Stage 3's surface tanks (art/pixel/st_tank_*.png, made by tools/art/fx/tank.py) ----------
// Heavy crawlers on the scorched ground (Pat: "tank like enemies trawling on the surface. Heavy treads, kicking up
// brownish dust like the planet surface"). A tank rides the planet's scroll and grinds a little faster than it
// towards you, its four tread blocks rolling, rust-brown dust boiling off the rear treads and hanging on the ground
// behind it. The turret turns slowly to follow you and fires heavy shells: a burst of three big slow pods, then a
// fan of five. It is tough (armoured, 36 hp) and worth a lot. The dust lives on the tank and is drawn under it.
const TANK_DUST = ['#7a5a40', '#9a7656', '#b8946c', '#d2b08a'];   // lighter than the ground, so it reads
// v37 (Pat): drawn at 85% (and baked a little darker) so they read as down on the ground, below you
const TANK_K = 0.85;
const TANK_MZ = 28 * TANK_K;   // pivot to muzzle, screen px
// v37 (Pat): tanks drive only straight down or straight sideways across the ground, turning on the spot between
// legs; their shells start on the ground and climb (see tankShell)
const TANK_TURN = 3;    // rad/s, a pivot turn on the spot
function tank(x, o) {
  o = o || {};
  return spawn({ type: 'tank', ground: true, armor: true, big: true, x, y: -52, hp: o.hp || 36, score: 2500, gunA: Math.PI / 2, trk: 0, dust: [], dustT: 0,
    fireT: o.delay ?? 1.4, alt: 0, burst: 0, burstT: 0, ha: 0, haT: 0, mode: 'drive', left: o.first ?? rand(28, 46), nextLeft: 0, legs: 0, boxes: [[0, -10, 19], [0, 11, 19]],
    update(e, dt) {
      e.t += dt;
      const gv = scrollV * PLANET_K, own = o.vy || 30;
      e.y += gv * dt;
      let moving = false;
      if (e.mode === 'drive') {
        e.x += -Math.sin(e.ha) * own * dt; e.y += Math.cos(e.ha) * own * dt; e.trk += own * dt; e.left -= own * dt; moving = true;
        if (e.left <= 0) tankNext(e);
      } else {
        const d = e.haT - e.ha, st = Math.sign(d) * Math.min(Math.abs(d), dt * TANK_TURN);
        e.ha += st; e.trk += Math.abs(st) * 16;
        if (Math.abs(e.haT - e.ha) < 1e-4) { e.ha = e.haT; e.mode = 'drive'; e.left = e.nextLeft; }
      }
      // the hit boxes turn with the hull
      const k = ENEMY_S * TANK_K, c = Math.cos(e.ha), sn = Math.sin(e.ha);
      e.boxes = [[10 * k * sn, -10 * k * c, 19 * k], [-11 * k * sn, 11 * k * c, 19 * k]];
      e.gunA = lerpAng(e.gunA, aim(e.x, e.y), Math.min(1, dt * 1.3));
      // fire only once well on screen, and not when it has rolled down past you
      const live = e.y > 40 && e.y < H * 0.72;
      e.fireT -= dt;
      if (live && e.fireT <= 0 && !e.burst) { e.alt++; if (e.alt % 2) { e.burst = 3; e.burstT = 0; } else tankFan(e); e.fireT = 2.5; }
      if (e.burst) { e.burstT -= dt; if (e.burstT <= 0) { e.burstT = 0.2; e.burst--; tankShell(e, aim(e.x, e.y) + (e.burst - 1) * 0.05, 92, 6); } }
      e.recoil = Math.max(0, (e.recoil || 0) - dt * 4);
      // the dust off the treads, thrown out behind whichever way it faces, then left lying on the ground
      e.dustT -= dt;
      if (e.y > -40 && e.y < H + 30) while (e.dustT <= 0) {
        e.dustT += moving ? 0.03 : 0.07;
        const sx = Math.random() < 0.5 ? -1 : 1, front = !moving || Math.random() < 0.22;
        const lx = sx * rand(19, 27) * TANK_K, ly = (front && (moving || Math.random() < 0.5) ? rand(14, 30) : rand(-34, -28)) * TANK_K, lvx = sx * rand(4, 18), lvy = moving ? rand(-26, -6) : rand(-8, 8);
        e.dust.push({ x: e.x + lx * c - ly * sn, y: e.y + lx * sn + ly * c, vx: lvx * c - lvy * sn, vy: lvx * sn + lvy * c, life: 0, max: rand(1.1, 2.0), r: rand(3, 5), c: (Math.random() * 3) | 0 });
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
// the next leg: from a downward leg, turn and run sideways toward you (or toward open ground); from a sideways
// leg, turn back and carry on down. Low on the screen it just keeps rolling down.
function tankNext(e) {
  if (e.ha === 0) {
    if (e.y > H * 0.55 || e.legs >= 3) { e.left = 1e9; return; }
    let dir = Math.abs(player.x - e.x) > 40 ? Math.sign(player.x - e.x) : (e.x < W / 2 ? 1 : -1);
    let dist = Math.min(rand(55, 95), dir > 0 ? W - 46 - e.x : e.x - 46);
    if (dist < 30) { dir = -dir; dist = Math.min(rand(55, 95), dir > 0 ? W - 46 - e.x : e.x - 46); }
    if (dist < 30) { e.left = rand(40, 70); return; }
    e.mode = 'turn'; e.haT = dir > 0 ? -Math.PI / 2 : Math.PI / 2; e.nextLeft = dist; e.legs++;
  } else { e.mode = 'turn'; e.haT = 0; e.nextLeft = rand(45, 80); }
}
function tankMuzzle(e) { const k = TANK_MZ - (e.recoil || 0) * 4; return [e.x + Math.cos(e.gunA) * k, e.y + Math.sin(e.gunA) * k]; }
// v37 (Pat): surface to air. A shell leaves the muzzle small and dark on the ground, throws a shadow that slides
// away from it as it climbs, swells and brightens over TANK_RISE seconds with a smoke trail, and only then becomes a
// live shot (it can't hit or be grazed while it is still climbing)
const TANK_RISE = 0.7;
function tankShell(e, a, spd, r, thorn) {
  const [mx, my] = tankMuzzle(e);
  e.recoil = 1; sfx.tankGun(e.x);
  for (let i = 0; i < 4; i++) e.dust.push({ x: mx, y: my, vx: Math.cos(a) * rand(10, 30) + rand(-10, 10), vy: Math.sin(a) * rand(10, 30) + rand(-10, 10), life: 0, max: rand(0.5, 0.8), r: rand(2.5, 3.5), c: 3 });
  groundShell(mx, my, a, spd, r, thorn, scrollV * PLANET_K);
}
// v43: any ground enemy's shot. It starts on the ground and climbs for TANK_RISE seconds before it is live;
// gv is how fast that ground scrolls, so the smoke it leaves stays on the ground
function groundShell(mx, my, a, spd, r, thorn, gv, fluke) {
  const s = spd * MODE.bspd * heatSpd();
  parts.push({ x: mx, y: my, vx: 0, vy: 0, life: 0.14, max: 0.14, size: 10, kind: 'muzzle', color: '#ffd28a' });
  hazards.push({ t: 0, x: mx, y: my, vx: Math.cos(a) * s, vy: Math.sin(a) * s, a, spd, r, thorn: !!thorn, fluke: !!fluke, trail: [],
    update(h, dt) {
      h.x += h.vx * dt; h.y += h.vy * dt;
      if (Math.random() < dt * 45) h.trail.push({ x: h.x, y: h.y, life: 0, max: rand(0.25, 0.4) });
      for (const q of h.trail) { q.life += dt; q.y += (gv || 0) * dt; }
      h.trail = h.trail.filter(q => q.life < q.max);
      if (h.t >= TANK_RISE) {
        h.dead = true;
        if (state === 'play' && player.alive) { if (h.fluke) vineShot(h.x, h.y, h.a, h.spd, { skin: 'fluke' }); else eshot(h.x, h.y, h.a, h.spd, h.thorn, h.thorn ? undefined : h.r); parts.push({ x: h.x, y: h.y, vx: 0, vy: 0, life: 0.1, max: 0.1, size: 6, kind: 'muzzle', color: '#ffe0b0' }); }
      }
    },
    draw(h) {
      const u = Math.min(1, h.t / TANK_RISE), e2 = u * (2 - u), g = Math.pow(u, 1.4), hgt = e2 * 22;
      ctx.fillStyle = '#b8a89c';
      for (const q of h.trail) { ctx.globalAlpha = 0.5 * (1 - q.life / q.max) * (1 - u * 0.4); if (PIX) pxDisc(q.x, q.y, 1.2 + q.life * 5); }
      // the shadow stays on the ground, so it slides away down and right as the shell climbs, and fades
      ctx.globalAlpha = 0.6 * (1 - u * u); ctx.fillStyle = '#050203';
      if (PIX) pxDisc(h.x + hgt * 0.55, h.y + hgt * 0.8, 2 + h.r * 0.5);
      // the shell: small and dark near the ground, swelling and heating up as it rises
      const R = (0.2 + 0.8 * g) * (h.r * 0.75 + 0.5);
      ctx.globalAlpha = 1; ctx.fillStyle = u < 0.5 ? '#2a1418' : '#5a2236';
      if (PIX) pxDisc(h.x, h.y, R + 0.8);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.15 + 0.85 * g;
      if (PIX) { ctx.fillStyle = h.fluke ? '#b8c84a' : h.thorn ? '#ff5d6c' : '#ff8fc0'; pxDisc(h.x, h.y, R * 0.75); ctx.fillStyle = '#ffe6f2'; ctx.globalAlpha = u * u; pxDisc(h.x - R * 0.2, h.y - R * 0.2, R * 0.35); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    } });
}
function tankFan(e) {
  const a = aim(e.x, e.y);
  for (let i = -2; i <= 2; i++) tankShell(e, a + i * 0.22, 118 - Math.abs(i) * 6, 4);
  if (thornsOn()) tankShell(e, a, 170, 3.2, true);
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
  ctx.fillStyle = '#050203'; ctx.globalAlpha = 0.35; if (PIX) { pxDisc(e.x + 3.5, e.y + 4.5, 30 * TANK_K); } ctx.globalAlpha = 1;
  const f = Math.floor(e.trk / 0.75) % 4;
  scaledAt(e.x, e.y, ENEMY_S * TANK_K, () => {
    spr('st_tank_' + f, e.x, e.y, 1, e.ha);
    sprGlow('st_tank_' + f + '_glow', e.x, e.y, 1, e.ha || 0.0001, 0.5 + 0.3 * Math.sin(t * 3 + e.x));
  });
  const [gx, gy] = [e.x - Math.cos(e.gunA) * (e.recoil || 0) * 3, e.y - Math.sin(e.gunA) * (e.recoil || 0) * 3];
  scaledAt(gx, gy, ENEMY_S * TANK_K, () => {
    spr('st_tank_gun', gx, gy, 1, e.gunA - Math.PI / 2);
    sprGlow('st_tank_gun_glow', gx, gy, 1, e.gunA - Math.PI / 2, 0.5 + (e.recoil > 0.5 ? 0.6 : 0.2 * Math.sin(t * 4)));
  });
}

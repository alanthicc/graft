// ---------- backgrounds above the sky: orbit, the corona, the heart ----------
// Stage 2 opens as the ship breaks out of the air: the blue of the sky thins to black, the world's curve
// drops away below, and the hive's debris drifts past. Stage 3 crosses the face of a dying red star with the
// hive's comb nest between you and its light. Stage 4 is inside the hive's heart, and it beats.
let bgT = 0;                 // seconds since the stage began, paused only when the game is
const DEEP_K = 0.45;         // the near layers' scroll speed; things fixed to them (turrets on rock) move with it
function deepTile(k, speed) { if (artOk(k)) skyTile(k, speed); }
function speedLines(rgba) {
  const sl = clamp((scrollV - 60) / 140, 0, 2.5);
  if (sl < 0.05 || !PIX) return;
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(Math.min(0.2, 0.1 * sl));
  for (const r of RUSH) { const y = (r.y + scroll * r.k) % (H + 60) - 30; pxLine(r.x, y, r.x, y - 10 - 26 * sl * r.k, 0.5); }
  ctx.globalCompositeOperation = 'source-over';
}
// Stage 2's opening air war: tiny dogfights all over the world below, and formations of both sides flying
// across to join them. Everything is in whole game-unit pixels to match the pixel world, kept in the world's
// own coordinates (y measured down from its horizon) so it falls away with it. Smaller toward the horizon.
const AW = { fights: [], forms: [], booms: [], last: -1, seed: 1 };
const AW_DEEP = 330;                                     // how far below the horizon the fights spread
const AW_F = [[0, -2], [-1, -1], [0, -1], [1, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [0, 1]];   // our delta
const AW_H = [[-2, -2], [2, -2], [-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [0, 1]];          // hive fork
function awR() { AW.seed = (AW.seed * 16807) % 2147483647; return AW.seed / 2147483647; }
function awFight(t0) {
  const ly = 8 + awR() * AW_DEEP, dep = ly / AW_DEEP;
  return { x: 8 + awR() * (W - 16), y: ly, dep, rad: (9 + 14 * awR()) * (0.4 + 0.8 * dep), sq: 0.35 + 0.25 * dep,
    w: (awR() < 0.5 ? -1 : 1) * (1.6 + awR()), ph: awR() * 6.28, t0, kill: t0 + 2 + awR() * 3, n: awR() < 0.3 ? 3 : 2, lag: 0.55 + awR() * 0.35, dead: -1 };
}
function awForm(t0, hive) {
  const fromL = awR() < 0.5, ly = 30 + awR() * (AW_DEEP - 40), dep = ly / AW_DEEP, sp = (18 + 10 * awR()) * (0.5 + 0.6 * dep);
  const ty = Math.max(10, Math.min(AW_DEEP, ly + (awR() - 0.5) * 120));
  const dx = W + 40, dy = ty - ly, L = Math.hypot(dx, dy);
  return { hive, x: fromL ? -20 : W + 20, y: ly, vx: (fromL ? 1 : -1) * sp * dx / L, vy: sp * dy / L, n: 3 + Math.floor(awR() * 3), t0 };
}
function awPx(x, y, c, a) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
function awShip(x, y, ang, sc, hive) {
  const body = hive ? '#ff5a6a' : '#d8ecff';
  if (sc < 0.75) { awPx(x, y, body, 1); return; }
  const k = sc - 0.35, c = Math.cos(ang), s = Math.sin(ang);
  ctx.globalAlpha = 1; ctx.fillStyle = body;
  for (const p of hive ? AW_H : AW_F) ctx.fillRect(Math.round(x + (p[0] * c - p[1] * s) * k), Math.round(y + (p[0] * s + p[1] * c) * k), 1, 1);
  awPx(x, y, hive ? '#6e1424' : '#4aa8ff', 1);
}
function awAt(f, tt, k) { const a = f.ph + f.w * (tt - f.t0) - k * f.lag; return [f.x + Math.cos(a) * f.rad, f.y + Math.sin(a) * f.rad * f.sq, a]; }
function drawAirWar(top) {
  const tt = bgT;
  if (AW.last < 0 || tt < AW.last) {                     // a new stage: fill the sky at once, mid-fight
    AW.seed = 7; AW.booms.length = 0;
    AW.fights = []; for (let i = 0; i < 18; i++) AW.fights.push(awFight(tt - awR() * 3));
    AW.forms = []; for (let i = 0; i < 4; i++) { const f = awForm(tt, i % 2 === 1); f.x += f.vx * (2 + awR() * 6); AW.forms.push(f); }
  }
  AW.last = tt;
  for (let fi = 0; fi < AW.fights.length; fi++) {
    let f = AW.fights[fi];
    if (f.dead < 0 && tt >= f.kill) { const p = awAt(f, tt, 0); f.dead = tt; AW.booms.push({ x: p[0], y: p[1], t: tt, s: 0.6 + 0.9 * f.dep }); }
    if (f.dead >= 0 && tt - f.dead > 1.2) f = AW.fights[fi] = awFight(tt);
    const sc = 0.6 + f.dep, fy = top;
    for (let k = 0; k < f.n; k++) {
      if (f.dead >= 0 && k === 0) continue;
      const p = awAt(f, tt, k), x = p[0], y = p[1] + fy;
      if (y >= H + 2) continue;
      for (let j = 1; j < 12; j++) { const q = awAt(f, tt - j * 0.035, k); awPx(q[0], q[1] + fy, '#c8d4ea', 0.6 * (1 - j / 12) * (0.6 + 0.4 * f.dep)); }
      const vx = -Math.sin(p[2]) * f.w, vy = Math.cos(p[2]) * f.w * f.sq;
      awShip(x, y, Math.atan2(vy, vx) + Math.PI / 2, sc, k === 0);
      if (k > 0 && f.dead < 0 && (tt * 3 + k * 0.4 + f.ph) % 1 < 0.35) {
        const q = awAt(f, tt, k - 1);
        for (const u0 of [0.3, 0.55, 0.8]) { const u = (u0 + tt * 4) % 1; awPx(x + (q[0] - x) * u, y + (q[1] + fy - y) * u, '#ffe27a', 0.9); }
      }
      if (k === 0 && f.dead < 0 && (tt * 1.7 + f.ph) % 1 < 0.12) awPx(x + vx / Math.abs(f.w) * 2, y + vy / Math.abs(f.w) * 2, '#ff7080', 1);
    }
  }
  // formations: Vs of four or five crossing to another part of the fight, ours and the hive's
  for (let fi = 0; fi < AW.forms.length; fi++) {
    let F = AW.forms[fi];
    const dt = tt - F.t0, cx = F.x + F.vx * dt, cy = F.y + F.vy * dt;
    if (cx < -40 || cx > W + 40) { F = AW.forms[fi] = awForm(tt, !F.hive); continue; }
    const dep = Math.max(0, Math.min(1, cy / AW_DEEP)), sc = 0.6 + dep, sp = Math.hypot(F.vx, F.vy);
    const ux = F.vx / sp, uy = F.vy / sp, ang = Math.atan2(uy, ux) + Math.PI / 2, gap = 3 + 3 * dep;
    for (let i = 0; i < F.n; i++) {
      const row = Math.ceil(i / 2), side = i === 0 ? 0 : (i % 2 ? -1 : 1);
      const x = cx - ux * row * gap + uy * side * row * gap, y = cy - uy * row * gap - ux * side * row * gap + top;
      if (y >= H + 2) continue;
      for (let j = 1; j < 9; j++) awPx(x - ux * j * 1.2 * sc, y - uy * j * 1.2 * sc, '#c8d4ea', 0.45 * (1 - j / 9));
      awShip(x, y, ang, sc, F.hive);
    }
  }
  // the losers: a white flash, a fireball and a ring, then smoke and burning bits falling
  for (let i = AW.booms.length - 1; i >= 0; i--) {
    const b = AW.booms[i], bt = tt - b.t, x = b.x, y = b.y + top, s = b.s;
    if (bt > 1.6) { AW.booms.splice(i, 1); continue; }
    if (bt < 0.1) { ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); }
    else if (bt < 0.5) {
      const core = Math.max(0, 2.2 * s * (1 - bt * 2)), rr = (1.5 + bt * 10) * s;
      for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) { const d2 = dx * dx + dy * dy; if (d2 <= core * core) awPx(x + dx, y + dy, d2 < core * core * 0.3 ? '#ffd070' : '#ff7a30', 1); }
      for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; awPx(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8, bt < 0.3 ? '#ffb040' : '#c0502a', 1 - (bt - 0.1) / 0.4 * 0.6); }
    }
    if (bt > 0.15) {
      for (let k = 0; k < 5; k++) awPx(x + (hash(b.t * 31 + k) - 0.5) * 6 * s, y + (hash(b.t * 17 + k) - 0.5) * 4 * s + bt * 2.5, '#5a5866', Math.max(0, 0.7 - (bt - 0.15) * 0.5));
      for (let k = 0; k < 3; k++) awPx(x + (hash(b.t * 7 + k * 13) - 0.5) * 2 * bt * 6, y + bt * bt * 10 * s, '#ff8040', Math.max(0, 1 - bt * 0.8));
    }
  }
  ctx.globalAlpha = 1;
}
// Stage 2: high orbit
// v51: wreckage of the Matriarch's sac drifting past (scraps of skin with eggs in them, torn lengths of tether), one
// more every few seconds from about 26 s in, so it thickens the closer she is. Each enters from the top; the small,
// faint ones are far off and drift slower.
function drawSacDrift() {
  if (!artOk('st_m3_drift_e0')) return;
  const k0 = ENEMY_S * BOSS_S;
  for (let i = 0; i < 18; i++) {
    const st = 26 + i * 5.5 + hash(i * 13 + 1) * 3;
    if (bgT < st) break;
    const far = hash(i * 17 + 2), sp = 20 + 30 * (1 - far), sc = k0 * (0.75 + 0.6 * (1 - far)), span = H + 140;
    const y = -70 + ((bgT - st) * sp) % span, x = 20 + hash(i * 19 + 3) * (W - 40) + Math.sin(bgT * 0.3 + i) * 6;
    const key = hash(i * 23 + 4) < 0.35 ? 'st_m3_drift_c' + (i % 3) : 'st_m3_drift_e' + (i % 4);
    // Dec 7 (Pat: "are the egg sac pieces supposed to be flashing?"): each keeps one angle. A slow tumble stepped through
    // the 64 turn frames every half second or so, and each step re-sampled the whole interior, which read as flashing.
    const rot = hash(i * 29 + 5) * TAU;
    ctx.globalAlpha = 0.5 + 0.45 * (1 - far); spr(key, x, y, sc, rot);
  }
  ctx.globalAlpha = 1;
}
// Dec 12 fast pass (Pat: "Need it more frenetic. Fast... Spectacle"): two layers of dust streaks between the far
// space and the ships, so the speed reads even though the far layer barely moves. Kept dim (well under the bullets):
// a near layer of longer, brighter streaks and a farther layer of short specks. Their length follows the cruise speed.
const BIO_DUST = Array.from({ length: 34 }, (_, i) => ({ x: rand(4, W - 4), y: rand(0, H), k: i < 12 ? rand(1.1, 1.6) : rand(0.45, 0.7), near: i < 12 }));
function bioStreaks() {
  const sl = clamp((scrollV - 60) / 360, 0, 1);
  if (sl < 0.03 || !PIX) return;
  ctx.globalCompositeOperation = 'lighter';
  for (const d of BIO_DUST) {
    const y = (d.y + scroll * d.k) % (H + 80) - 40, len = (d.near ? 6 + 34 * sl : 2 + 8 * sl) * d.k;
    ctx.fillStyle = d.near ? 'rgba(214,196,184,' + (0.07 + 0.08 * sl).toFixed(3) + ')' : 'rgba(170,150,190,' + (0.06 + 0.06 * sl).toFixed(3) + ')';
    pxLine(d.x, y, d.x, y - len, d.near ? 1 : 0.5);
  }
  ctx.globalCompositeOperation = 'source-over';
}
// twinkle: a few stars flare and fade, scrolling with the far layer. Dec 16 (Pat: "I like them, I just
// need them to appear behind the planet, not in front"): drawn right after the deep-space tile, before
// the planet and every nearer layer, so the planet occludes them like real stars.
function starTwinkle() {
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 10; i++) {
    const ph = (t * 0.3 + hash(i * 5.3)) % 1, a = Math.max(0, Math.sin(ph * Math.PI)) ** 4;
    if (a < 0.05) continue;
    const x = hash(i * 9.1) * W, y = ((hash(i * 2.7) * H + scroll * 0.05) % H);
    ctx.globalAlpha = a; ctx.fillStyle = '#dfe8ff'; ctx.fillRect(Math.round(x * PXS) / PXS - 1.5, Math.round(y * PXS) / PXS, 3.5, 0.5); ctx.fillRect(Math.round(x * PXS) / PXS, Math.round(y * PXS) / PXS - 1.5, 0.5, 3.5);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function drawOrbit() {
  ctx.fillStyle = '#04050c'; ctx.fillRect(-20, -20, W + 40, H + 40);
  deepTile(bioLook && artOk('bio_far') ? 'bio_far' : 'space_far', bioLook ? 0.08 : 0.05);   // Dec 12 (Pat): his Gemini deep-space layer in the bio Stage 2; fast pass: it drifts a little quicker
  starTwinkle();   // behind the planet (Dec 16, Pat)
  if (bioLook) { bioPlanet(); bioEclipse(); bioWreck(); bioMidLayers(); }   // eclipse limb + settlement lights on the planet, wreck sinks behind tether/satellites
  if (bioLook) { bioStreaks(); bioNearLayer(); }
  // the hive's nest, far ahead and slowly growing, lit by the planet
  const nestK = clamp(bgT / 95, 0, 1);
  if (!bioLook) drawHive(250, 120 + 10 * Math.sin(t * 0.2), 0.5 + 0.5 * nestK, 0.15 + 0.35 * nestK);   // Dec 13: the bio stage's infected planet takes the nest's place
  if (stageN === 2 && !bioLook) drawSacDrift();   // Dec 12 (Pat): no falling Matriarch debris in the bio-armour Stage 2
  // the world falling away below: the pixel world (tools/art/fx/orbit_world.py) drifts down slowly for about
  // 14 seconds, with the air war still going on over its surface
  if (artOk('planet_px') && bgT < 16 && !bioLook) {   // Dec 13: no second world under the infected planet in the bio stage
    const y = Math.round(230 + 6 * bgT + 1.6 * bgT * bgT);
    if (y + 50 < H) {
      ctx.drawImage(SPR.planet_px.im, -20, y, 400, 560);
      // flashes of the war on the ground
      for (let i = 0; i < 5; i++) {
        const ph = (t * 0.7 + i * 0.37) % 1; if (ph > 0.15) continue;
        const k = Math.floor(t * 0.7 + i * 0.37), fx = Math.round(hash(k * 7 + i) * W), fy = Math.round(y + 80 + hash(i * 3 + k) * 360);
        if (fy >= H) continue;
        ctx.globalAlpha = 1 - ph / 0.15; ctx.fillStyle = '#ffb060'; ctx.fillRect(fx, fy, 1, 1);
        ctx.globalAlpha *= 0.5; ctx.fillRect(fx - 1, fy, 3, 1); ctx.fillRect(fx, fy - 1, 1, 3);
      }
      ctx.globalAlpha = 1;
      drawAirWar(y + 56);
    }
  }
  // Dec 7 (Pat on v161: space "much too violet"): no magenta wash over orbit as the hive nears. It added red and blue to
  // every pixel late in the stage and through both bosses, lifting the near-black void to purple and taking the backdrop
  // off the shared colours; the growing nest already says the hive is close.
  // the last of the air: the sky's blue thins to black over the first seconds
  const air = clamp(1 - bgT / 4, 0, 1);
  if (air > 0) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(20,40,90,' + (0.5 * air * air).toFixed(3) + ')'); g.addColorStop(1, 'rgba(90,150,230,' + (0.85 * air).toFixed(3) + ')');
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
  }
  speedLines(a => 'rgba(220,230,255,' + a.toFixed(3) + ')');
}
// Stage 3: the scorched planet. You fly low over a world the dying red star has burned, seen from straight above:
// dark basalt ridges and mesas cut by terraced canyons, lit low and red from the top of the screen where the star
// hangs. The hive has grown into the rock: conduits run the canyon floors, facades with lit windows are set into
// the canyon walls, pylons stand on the ridges with cables slung across the gorges, and old machines lie half
// buried on the plateaus (tools/art/fx/planet.py bakes it all into one seamless pixel tile, bg_planet). Smoke
// shadows drift over it, the star's light swells and fades, and the machines' lamps blink. Everything is kept dark
// so the bullets are the brightest thing on screen.
const PLANET_K = 0.24;
function drawPlanet() {
  const im = SPR.bg_planet.im, per = H;
  let off = ((scroll * PLANET_K) % per + per) % per; off = Math.round(off * PXS) / PXS;
  ctx.drawImage(im, 0, off - per, W, per); ctx.drawImage(im, 0, off, W, per);
  // smoke from the burning ground: soft shadows that drift across slower than the land
  ctx.fillStyle = '#050203';
  for (let i = 0; i < 5; i++) {
    const k = 0.5 + hash(i * 2.9) * 0.4, y = ((hash(i * 5.3) * (H + 260) + scroll * PLANET_K * k + t * 4) % (H + 260)) - 130, x = hash(i * 1.7) * W + Math.sin(t * 0.07 + i) * 30;
    ctx.globalAlpha = 0.18; if (PIX) { pxDisc(x, y, 46 + 20 * hash(i)); ctx.globalAlpha = 0.12; pxDisc(x + 30, y + 24, 34); } else { ctx.beginPath(); ctx.arc(x, y, 50, 0, TAU); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  // the machines' lamps: junction boxes glow, windows flicker, pylon beacons blink down the line, the hatch breathes
  const L = (ART_DIM.bg_planet && ART_DIM.bg_planet.lights) || [];
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < L.length; i++) {
    const [x, y0, kind] = L[i];
    for (const o of [off - per, off]) {
      const y = y0 + o; if (y < -12 || y > H + 12) continue;
      let a, r = 4, c = 'rgba(232,150,58,0.6)';
      if (kind === 2) { a = (Math.floor(t * 1.5 + i * 0.37) % 3 === 0) ? 0.55 : 0.12; c = 'rgba(255,90,58,0.7)'; r = 5; }
      else if (kind === 1) a = 0.16 + 0.12 * (hash(i * 9.1 + Math.floor(t * 3 + i)) > 0.2 ? 1 : 0);
      else if (kind === 3) { a = 0.2 + 0.15 * Math.sin(t * 1.3); r = 14; c = 'rgba(232,130,50,0.5)'; }
      else if (kind === 4) { a = Math.floor(t * 2 + i) % 2 ? 0.5 : 0.1; }
      else a = 0.22 + 0.1 * Math.sin(t * 2 + i);
      ctx.globalAlpha = a; glowDot(x, y, r, c);
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  return off;
}
function drawCoronaBg() {
  ctx.fillStyle = '#140809'; ctx.fillRect(-20, -20, W + 40, H + 40);
  const planet = artOk('bg_planet'), off = planet ? drawPlanet() : drawCrust();
  // the star is unstable: a slow, uneven swell and fade of its light, and a little more heat from below
  const swell = 0.5 + 0.5 * Math.sin(t * 0.37) * Math.sin(t * 0.23 + 1);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.03 + 0.05 * swell; ctx.fillStyle = '#c0501c'; ctx.fillRect(-20, -20, W + 40, H + 40);
  const g = planet ? ctx.createLinearGradient(0, 0, 0, H * 0.45) : ctx.createLinearGradient(0, H, 0, H * 0.5);
  g.addColorStop(0, planet ? 'rgba(210,70,30,' + (0.1 + 0.06 * swell).toFixed(3) + ')' : 'rgba(200,90,30,0.12)'); g.addColorStop(1, 'rgba(200,90,30,0)');
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.globalCompositeOperation = 'source-over';
  if (off !== null && !planet) drawStarLoops(off);
  // now and then the star shudders as it collapses: a dark ring rolls out across the surface and fades
  const sh = (t % 23) / 23, shN = Math.floor(t / 23);
  if (PIX && sh < 0.6) {
    const sx = 60 + hash(shN * 5.1) * 240, sy = 120 + hash(shN * 3.7) * 300, rr = 30 + sh * 700;
    ctx.fillStyle = '#1a0806';
    for (let j = 0; j < 2; j++) { ctx.globalAlpha = (0.16 - j * 0.07) * (1 - sh / 0.6); pxRing(sx, sy, rr - j * 6, 4); }
    ctx.globalAlpha = 1;
  }
  // embers shed by the dying surface, drifting up past you
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#d07a3a';
  for (let i = 0; i < 14; i++) {
    const k = 0.5 + hash(i * 4.1) * 0.8, y = H + 20 - ((hash(i * 2.3) * (H + 40) + t * 26 * k + scroll * 0.05) % (H + 40)), x = hash(i * 17 + 2) * W + Math.sin(t * 0.8 + i) * 8;
    ctx.globalAlpha = 0.18 + 0.2 * k; if (PIX) pxDisc(x, y, 0.6 + 0.5 * k); else ctx.fillRect(x, y, 1.5, 1.5);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (skyMood > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(70,14,0,' + (0.25 * skyMood).toFixed(3) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalCompositeOperation = 'source-over'; }
  speedLines(a => 'rgba(255,190,140,' + a.toFixed(3) + ')');
}
// The surface is baked once into a tile that repeats every CRUST.per units and scrolls slower than the field.
// Only the plasma loops, the machine lights and a few boiling granules are drawn live.
const CRUST = { im: null, per: 640, spots: [], lights: [], hot: [] };
const CRUST_PAL = [
  '#2e1009', '#3e170c', '#4c1d0e', '#5c2411', '#6e2c15', '#82381b', '#9a4a24',   // the surface, lanes to hot granules
  '#0e0605', '#1a0a07', '#2a0f08', '#46190c',                                    // sunspot umbra and penumbra
  '#1c1918', '#2a2523', '#3a3330', '#4a403a',                                    // dead crust, cold and grey
  '#121216', '#2a2c33', '#454953',                                               // the hive's steel
  '#240806', '#3c100a', '#5a1c10',                                               // veins
  '#b0702a'];                                                                    // a dim machine light
function crustBake() {
  if (CRUST.im !== null) return CRUST.im;
  CRUST.im = false;
  if (!PIX) return false;
  const per = CRUST.per, wu = W + 40, rnd = mulberry(4417), R = (a, b) => a + (b - a) * rnd();
  const spots = [], lights = [], hot = [];
  // the big sunspot with the hive's engine in it, a smaller one with a little satellite, and two dead scabs
  const big = { x: R(130, 270), y: R(150, 210), r: R(30, 34), eng: true };
  const small = { x: big.x < 200 ? R(260, 320) : R(80, 140), y: R(430, 480), r: R(17, 21) };
  const sat = { x: small.x + (small.x < 200 ? 34 : -34), y: small.y + R(18, 28), r: R(6, 8) };
  spots.push(big, small, sat);
  const scabs = [{ x: big.x < 200 ? R(300, 360) : R(40, 100), y: R(60, 100), r: R(58, 70) }, { x: small.x < 200 ? R(260, 330) : R(60, 130), y: R(570, 610), r: R(44, 54) }];
  const blob = (cx, cy, r, n, ph) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, rr = r * (1 + 0.22 * Math.sin(3 * a + ph) + 0.12 * Math.sin(7 * a + ph * 2) + R(-0.05, 0.05)); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.86]; });
  const scabPts = scabs.map(s => blob(s.x, s.y, s.r, 28, R(0, TAU)));
  const paint = (g) => {
    g.translate(-wu / 2, -per / 2);
    const wrap = (fn) => { for (const o of [-per, 0, per]) { g.save(); g.translate(0, o); fn(); g.restore(); } };
    const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
    const soft = (x, y, r, c, a) => { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(' + c + ',' + a + ')'); rg.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); };
    const line = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    g.fillStyle = '#3e170c'; g.fillRect(0, 0, wu, per);
    // granulation: soft, overlapping cells of rising heat, faint dark lanes where they part, and broad swirls of
    // brighter and darker surface over it all so it never reads as a grid
    const gran = [];
    for (let row = 0; row < per / 15; row++) for (let col = -1; col < wu / 17 + 1; col++) gran.push([col * 17 + (row % 2) * 8.5 + R(-5, 5), row * 15 + R(-4, 4), R(9, 14), R(0, 1)]);
    const broad = (x, y) => 0.5 + 0.3 * Math.sin(x / 71 + 1.3) * Math.sin(y / 97) + 0.2 * Math.sin((x * 0.6 + y) / 43);
    wrap(() => {
      for (const [x, y, r, v] of gran) {
        const b = broad(x, y) * 0.7 + v * 0.3;
        soft(x, y, r, b > 0.64 ? '118,48,23' : b > 0.42 ? '100,40,19' : '84,33,16', 0.75);
      }
      for (let i = 0; i < 7; i++) soft(R(0, wu), R(0, per), R(60, 110), '128,54,26', 0.32);
      for (let i = 0; i < 10; i++) soft(R(0, wu), R(0, per), R(50, 100), '34,12,7', 0.5);
    });
    // a few hot granules, kept for the live boil
    for (let i = 0; i < 10; i++) { const [x, y] = gran[Math.floor(R(0, gran.length))]; hot.push([x, y]); }
    // dead scabs: where the star has already cooled, grey crust with dull ember cracks and a dark rim
    wrap(() => {
      scabs.forEach((s, j) => {
        const P = scabPts[j];
        poly(P.map(([x, y]) => [s.x + (x - s.x) * 1.12, s.y + (y - s.y) * 1.12]), '#3c100a');
        poly(P, '#1c1918');
        poly(P.map(([x, y]) => [s.x + (x - s.x) * 0.86, s.y + (y - s.y) * 0.86]), '#2a2523');
        for (let i = 0; i < 7; i++) soft(s.x + R(-0.5, 0.5) * s.r, s.y + R(-0.4, 0.4) * s.r, R(8, 18), '50,44,41', 0.8);
        // cracks wander out from near the middle and die before the rim
        for (let i = 0; i < 8; i++) {
          let x = s.x + R(-8, 8), y = s.y + R(-6, 6), a = R(0, TAU); const pts = [[x, y]];
          for (let k = 0; k < 6; k++) { a += R(-0.7, 0.7); x += Math.cos(a) * s.r * 0.13; y += Math.sin(a) * s.r * 0.11; pts.push([x, y]); }
          line(pts, 1.2, '#5c2411'); line(pts.slice(0, 3), 0.8, '#6e2c15');
        }
      });
    });
    // filaments and the hive's veins: dark ribbons from spot to spot, carrying what it draws out of the star
    const path = (a, b, bend, n) => { const pts = []; for (let i = 0; i <= n; i++) { const u = i / n, s = Math.sin(u * Math.PI); pts.push([a.x + (b.x - a.x) * u + bend * s + 6 * Math.sin(u * 9 + bend), a.y + (b.y - a.y) * u + 0.3 * bend * s]); } return pts; };
    const next = { x: big.x, y: big.y + per };
    const fils = [path(big, small, R(-60, 60), 40), path(small, next, R(-60, 60), 40), path(sat, { x: sat.x < 200 ? -30 : wu + 30, y: sat.y + R(60, 120) }, R(-30, 30), 24)];
    const strays = [path({ x: big.x, y: big.y }, { x: big.x < 200 ? wu + 20 : -20, y: big.y - R(40, 90) }, R(-40, 40), 30)];
    wrap(() => {
      for (const F of fils) {
        line(F, 7, 'rgba(36,8,6,0.55)'); line(F, 4.2, '#240806'); line(F, 2.4, '#3c100a');
        line(F.map(([x, y]) => [x - 1, y - 1]), 0.8, '#5a1c10');
        // capillaries branching off into the surface
        for (let i = 4; i < F.length - 4; i += 5) { const [x, y] = F[i], d = i % 10 ? 1 : -1; line([[x, y], [x + d * 8, y + 3], [x + d * 15, y + 10]], 0.9, '#3c100a'); }
      }
      for (const F of strays) { line(F, 5, 'rgba(36,8,6,0.5)'); line(F, 2.6, '#240806'); }
      // the hive's pipes run alongside the first veins, dark steel with faint banding
      for (const F of fils.slice(0, 2)) {
        const P = F.map(([x, y]) => [x + 9, y + 2]);
        line(P, 5, '#121216'); line(P, 3, '#2a2c33'); line(P.map(([x, y]) => [x - 0.8, y - 0.8]), 0.8, '#454953');
        for (let i = 3; i < P.length; i += 6) { const [x, y] = P[i]; g.fillStyle = '#121216'; g.fillRect(x - 3.5, y - 1.2, 7, 2.4); }
      }
    });
    // faculae: wisps of brighter surface around the spots
    wrap(() => { for (const s of spots) for (let i = 0; i < 6; i++) { const a = R(0, TAU), d = s.r * R(2.1, 2.8); soft(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * 0.86, R(4, 7), '154,74,36', 0.7); } });
    // sunspots: a fringe of dark and light filaments raying out round a black core
    wrap(() => {
      for (const s of spots) {
        const pr = s.r * 1.85;
        g.fillStyle = '#2a0f08'; g.beginPath(); g.ellipse(s.x, s.y, pr, pr * 0.86, 0, 0, TAU); g.fill();
        const nf = Math.round(s.r * 2.6);
        for (let i = 0; i < nf; i++) {
          const a = i / nf * TAU + R(-0.03, 0.03), r1 = pr * R(0.86, 1.02), c = Math.cos(a), sn = Math.sin(a) * 0.86;
          line([[s.x + c * s.r * 0.95, s.y + sn * s.r * 0.95], [s.x + c * r1, s.y + sn * r1]], i % 2 ? 1.1 : 0.9, i % 2 ? '#46190c' : '#1a0a07');
        }
        g.fillStyle = '#1a0a07'; g.beginPath(); g.ellipse(s.x, s.y, s.r, s.r * 0.86, 0, 0, TAU); g.fill();
        g.fillStyle = '#0e0605'; g.beginPath(); g.ellipse(s.x + 1, s.y + 1, s.r * 0.74, s.r * 0.64, 0, 0, TAU); g.fill();
        if (s.eng) {
          // a light bridge across the core, and the hive's engine sunk into the dark: steel rings, struts and a hub
          g.save(); g.translate(s.x, s.y); g.rotate(0.5);
          g.fillStyle = '#2a0f08'; g.fillRect(-s.r, -1.6, s.r * 2, 3.2); g.fillStyle = '#46190c'; g.fillRect(-s.r * 0.9, -0.6, s.r * 1.8, 1.2);
          g.restore();
          const er = s.r * 0.55;
          g.strokeStyle = '#121216'; g.lineWidth = 4; g.beginPath(); g.ellipse(s.x, s.y, er, er * 0.86, 0, 0, TAU); g.stroke();
          g.strokeStyle = '#2a2c33'; g.lineWidth = 2; g.beginPath(); g.ellipse(s.x, s.y, er, er * 0.86, 0, 0, TAU); g.stroke();
          for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.2; line([[s.x + Math.cos(a) * er * 0.35, s.y + Math.sin(a) * er * 0.3], [s.x + Math.cos(a) * er, s.y + Math.sin(a) * er * 0.86]], 1.4, '#2a2c33'); }
          g.fillStyle = '#121216'; g.beginPath(); g.arc(s.x, s.y, er * 0.4, 0, TAU); g.fill();
          g.fillStyle = '#454953'; g.beginPath(); g.arc(s.x - 0.6, s.y - 0.6, er * 0.28, 0, TAU); g.fill();
          for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.6, lx = s.x + Math.cos(a) * er, ly = s.y + Math.sin(a) * er * 0.86; g.fillStyle = '#b0702a'; g.fillRect(lx - 0.8, ly - 0.8, 1.6, 1.6); lights.push([lx, ly, k]); }
        }
      }
    });
  };
  CRUST.im = pixBake(wu, per, paint, CRUST_PAL, [0, 0.5], 18) || false;
  CRUST.spots = spots; CRUST.lights = lights; CRUST.hot = hot;
  return CRUST.im;
}
// draws the surface and its live lights; gives back the tile's scroll offset, or null when there is no tile
function drawCrust() {
  const im = crustBake(); if (!im) return null;
  const per = CRUST.per, off = (scroll * 0.16) % per;
  for (let k = -1; k <= 1; k++) { const y = off + k * per; if (y > H || y + per < 0) continue; ctx.drawImage(im, -20, Math.round(y * PXS) / PXS, im.width / PXS, im.height / PXS); }
  ctx.globalCompositeOperation = 'lighter';
  // the surface boils: a few granules well up and sink again
  CRUST.hot.forEach(([x, y], i) => {
    const p = Math.max(0, Math.sin(t * 0.7 + i * 2.3));
    for (let k = -1; k <= 1; k++) { const yy = y + off + k * per; if (yy < -20 || yy > H + 20) continue; ctx.globalAlpha = 0.14 * p; glowDot(x - 20, yy, 10, 'rgba(200,100,40,0.6)'); }
  });
  // the engine's lights blink round in turn
  CRUST.lights.forEach(([x, y, n]) => {
    const on = Math.floor(t * 2) % 4 === n ? 1 : 0.35;
    for (let k = -1; k <= 1; k++) { const yy = y + off + k * per; if (yy < -20 || yy > H + 20) continue; ctx.globalAlpha = 0.3 * on; glowDot(x - 20, yy, 5, 'rgba(230,150,60,0.6)'); }
  });
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  return off;
}
// a wide ring of square pixels laid edge to edge, only where it crosses the screen (cheap even when huge)
function pxRing(x, y, r, w) {
  const [cx, cy, s] = devPt(x, y), R = r * s, ww = Math.max(1, Math.round(w * s)), n = Math.max(8, Math.ceil(TAU * R / ww)), cw = cvs.width, ch = cvs.height;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) { const a = i * TAU / n, px = Math.round(cx + Math.cos(a) * R - ww / 2), py = Math.round(cy + Math.sin(a) * R - ww / 2); if (px < -ww || py < -ww || px > cw || py > ch) continue; ctx.fillRect(px, py, ww, ww); }
  ctx.restore();
}
// loops of plasma rise from each sunspot, arc over it and drain back, a few strands thick, with beads sliding down
function drawStarLoops(off) {
  if (!PIX) return;
  const per = CRUST.per;
  ctx.globalCompositeOperation = 'lighter';
  CRUST.spots.forEach((s, i) => {
    if (s.r < 10) return;
    const life = 9 + i * 2.5, ph = ((t + i * 3.7) / life) % 1, rise = Math.sin(ph * Math.PI), cyc = Math.floor((t + i * 3.7) / life);
    if (rise < 0.04) return;
    for (let k = -1; k <= 1; k++) {
      const cy = s.y + off + k * per; if (cy < -120 || cy > H + 120) continue;
      const cx = s.x - 20, R0 = s.r * (1.7 + 0.5 * rise), tilt = (hash(cyc * 3 + i) - 0.5) * 0.8;
      for (let j = 0; j < 3; j++) {
        ctx.globalAlpha = (0.16 - j * 0.04) * rise; ctx.fillStyle = j ? '#a8481c' : '#d0702c';
        pxArc(cx, cy + j * 3, R0 + j * 4, Math.PI + tilt, TAU + tilt, 1.2);
      }
      // beads of plasma sliding down the loop's legs
      ctx.fillStyle = '#e08a40';
      for (let b = 0; b < 4; b++) {
        const u = (t * 0.18 + b / 4 + i * 0.3) % 1, side = b % 2 ? 1 : -1, a = Math.PI * 1.5 + side * u * Math.PI / 2 + tilt;
        ctx.globalAlpha = 0.35 * rise * (1 - u * 0.6); pxDisc(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0, 0.9);
      }
    }
  });
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// Stage 4: the heart. Everything swells on the beat.
let beatPulse = 0;
function heartBeat() { const per = 60 / 132, ph = (t % per) / per; return Math.exp(-ph * 9) + 0.5 * Math.exp(-Math.max(0, ph - 0.22) * 12) * (ph > 0.22 ? 1 : 0); }
function drawDeepBackground() {
  if (stageN === 2) drawOrbit(); else if (stageN === 3) drawCoronaBg(); else if (stageN === 5) drawRootBg(); else drawBileSea();
  const c = CALM[stageN]; if (c) calmBg(c[0], c[1], c[2]);
  if (stageN === 2) drawMatSac();
}
// Backgrounds stay quiet so bullets own the screen: after a stage's backdrop is drawn, take some colour out of it
// and pull its darks and brights a little toward a dim midtone. [saturation taken, midtone, how far toward it]
// Dec 2: lighter on Stage 5 so the nerve forest keeps its violet. Dec 6 backgrounds pass: Stage 5's calming is baked into
// its tiles instead (tools/art/bgpass.py), so its strands stay on the shared ramps on screen; none at run time.
const CALM = { 1: [0.25, '#34303c', 0.08], 2: [0.42, '#2a2a34', 0.1], 3: [0.28, '#2c2420', 0.06], 4: [0.12, '#2e2224', 0.05] };
function calmBg(sat, mid, k) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (sat > 0) { ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = sat; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, cvs.width, cvs.height); }
  if (k > 0) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k; ctx.fillStyle = mid; ctx.fillRect(0, 0, cvs.width, cvs.height); }
  ctx.restore();
}
// Stage 5: the root. A void where the hive grows thought as crystal: a faint triangular lattice streams past
// below you, and far behind it a great figure of light turns slowly, circles and stars nested in each other.
// Nothing crowds the edges.
// The Root's backdrop is mostly fixed geometry, so it is baked into canvases instead of drawn pixel by pixel each frame:
// the lattice once, the circles once, and the turning stars a few times a second (they tick round like a mechanism).
const ROOT_BG = { lat: null, ring: null, star: null, tick: -1, per: 104 };
function bakeCanvas(wu, hu) { const c = document.createElement('canvas'); c.width = Math.ceil(wu * PXS); c.height = Math.ceil(hu * PXS); const g = c.getContext('2d'); return g && g.fillRect ? [c, g] : [null, null]; }
// a one-pixel line in device pixels on g, runs merged into single rects
function bakeLine(g, x0, y0, x1, y1) {
  x0 *= PXS; y0 *= PXS; x1 *= PXS; y1 *= PXS;
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), steep = Math.abs(y1 - y0) >= Math.abs(x1 - x0);
  let rx = null, ry = null, run = 0;
  for (let i = 0; i <= n; i++) {
    const px = Math.round(x0 + (x1 - x0) * i / n), py = Math.round(y0 + (y1 - y0) * i / n);
    if (run && (steep ? px === rx && py === ry + run : py === ry && px === rx + run)) { run++; continue; }
    if (run) g.fillRect(rx, ry, steep ? 1 : run, steep ? run : 1);
    rx = px; ry = py; run = 1;
  }
  if (run) g.fillRect(rx, ry, steep ? 1 : run, steep ? run : 1);
}
function bakeArc(g, cx, cy, r) {
  const R = r * PXS, n = Math.ceil(TAU * R); let lx = null, ly = null;
  for (let i = 0; i <= n; i++) { const a = i / n * TAU, px = Math.round(cx * PXS + Math.cos(a) * R), py = Math.round(cy * PXS + Math.sin(a) * R); if (px !== lx || py !== ly) g.fillRect(px, py, 1, 1); lx = px; ly = py; }
}
const ROOT_FIG = 160;   // half the figure canvas, in game units
function rootBgBake() {
  if (ROOT_BG.lat !== null) return ROOT_BG.lat;
  ROOT_BG.lat = false;
  try {
    // the lattice: an equilateral grid that repeats every 104 units down the screen
    const sp = 52, per = ROOT_BG.per, tn = Math.tan(Math.PI / 3), dx = 2 * sp / tn, hu = H + per + 20, wu = W + 40;
    const [lc, lg] = bakeCanvas(wu, hu); if (!lc) return false;
    lg.fillStyle = '#5a32b0';
    for (let y = 0; y < hu; y += sp) bakeLine(lg, 0, y, wu, y);
    for (let k = -14; k < 16; k++) { const x0 = k * dx; bakeLine(lg, x0, 0, x0 + hu / tn, hu); bakeLine(lg, x0 + hu / tn, 0, x0, hu); }
    const [rc, rg] = bakeCanvas(ROOT_FIG * 2, ROOT_FIG * 2); if (!rc) return false;
    rg.fillStyle = '#7f5ae0';
    for (const [r, al] of [[150, 0.08], [112, 0.1], [64, 0.12]]) { rg.globalAlpha = al / 0.12; bakeArc(rg, ROOT_FIG, ROOT_FIG, r); }
    const [sc] = bakeCanvas(ROOT_FIG * 2, ROOT_FIG * 2); if (!sc) return false;
    ROOT_BG.ring = rc; ROOT_BG.star = sc; ROOT_BG.lat = lc;
  } catch (e) { ROOT_BG.lat = false; }
  return ROOT_BG.lat;
}
// the two counter-turning hexagrams and the ring of spokes at time tt
function rootStarBake(tt) {
  const c = ROOT_BG.star, g = c.getContext('2d'), C = ROOT_FIG, a0 = tt * 0.05, a1 = -tt * 0.08;
  g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#7f5ae0';
  const star = (r, a, al) => { g.globalAlpha = al; for (let i = 0; i < 6; i++) { const p = a + i * TAU / 6, q = a + (i + 2) * TAU / 6; bakeLine(g, C + Math.cos(p) * r, C + Math.sin(p) * r, C + Math.cos(q) * r, C + Math.sin(q) * r); } };
  star(150, a0, 0.11 / 0.12); star(112, a1, 1);
  g.fillStyle = '#a98bff'; g.globalAlpha = 0.06 / 0.12;
  for (let i = 0; i < 12; i++) { const a = a1 * 0.5 + i * TAU / 12; bakeLine(g, C + Math.cos(a) * 64, C + Math.sin(a) * 64, C + Math.cos(a) * 150, C + Math.sin(a) * 150); }
  g.globalAlpha = 1;
}
// Dec 2 (Pat picked the blend of the mind's eye and the nerve forest): the nerve forest grows in from the walls in
// three layers and every nerve of the retina runs to a great eye at the bottom of a shaft. Thoughts run in along
// the nerves and the iris flares when they land; the shaft's hex rings are nerve rings rushing up at you, each
// synapse firing as it passes; two hexagrams of nerve fibre turn round the eye; faint stars sit behind it all.
// Tiles from tools/art/steel/nerve_eye.py; spark paths in 16e-nerve-paths.js.
// Dec 6 backgrounds pass: the nerve forest's own violets snapped to the shared violet ramp (steel's white for the brightest spark)
const NE_PAL = ['#0c0818', '#0c0818', '#1a1132', '#1a1132', '#2c1c54', '#2c1c54', '#44297e', '#6440ac', '#8f6ad6', '#c4b0f4', '#c4b0f4', '#e8edf2'];
const NE_CX = W / 2, NE_CY = 250, NE_LOOP = 6;
function nePt(p, q) { const n = p.length / 2 - 1, k = q * n, i = Math.floor(k), f = k - i; if (i >= n) return null; return [p[2 * i] + (p[2 * i + 2] - p[2 * i]) * f, p[2 * i + 1] + (p[2 * i + 3] - p[2 * i + 1]) * f]; }
function neSpark(x, y, tail) { ctx.fillStyle = NE_PAL[11 - tail * 2]; pxDisc(x, y, Math.max(0.6, 2 - tail * 0.4)); }
// Dec 2 (Pat): the mind's eye repainted from his Gemini pictures, its iris following the ship. NE_ALONE shows it
// alone over the stars, as Pat asked, so he could judge it. Dec 3: the nerve trees are back (NE_ALONE false), thinner.
// Sprites from tools/art/fx/gemini_eye.py; EYE_EW / EYE_EH are the opening's lid curve in game units.
let NE_ALONE = false; const EYE_EW = 85, EYE_EH = 25.4;
let eyeIx = 0, eyeIy = 0, eyeT = -1;
// Dec 2 (Pat): the turning star figures back round the new eye in a soft white. Hex rings of stars rise out of the
// eye's depth, each turned a little more than the last, and fade as they come close; two six-pointed stars turn
// slowly opposite ways round the eye, a star at every point.
// Dec 6 (art step 2): the eye and its star figures snap to whole art pixels while PX_ART is on
const artSnap = (v) => PX_ART ? Math.round(v) : Math.round(v * PXS) / PXS;
// Dec 10 frame-rate pass: the constellation is fixed geometry that only turns slowly, so it is baked to a canvas
// every 3rd frame and stamped the other two — same pixels, a third of the work. The bake is shake-free; the stamp
// rides the current shake (shX/shY), so it stays glued to the eye. If the bake canvas cannot be made, this falls
// back to drawing live, so nothing is ever missing.
const NE_CON = { c: null, g: null, n: 0 };
function drawConstellation(cx, cy, u) {
  const c = NE_CON.c;
  if (c && NE_CON.g && c.width === cvs.width && c.height === cvs.height && cvs.width > 0) {
    if ((NE_CON.n++ % 3) === 0) {
      const g = NE_CON.g, main = ctx;
      try {
        ctx = g;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
        g.setTransform(sx, 0, 0, sy, 0, 0);
        neConstellation(cx, cy, u);
      } catch (e) {}
      ctx = main;
    }
    ctx.save(); ctx.setTransform(sx, 0, 0, sy, shX * sx, shY * sy); ctx.drawImage(c, 0, 0, W, H); ctx.restore();
    return;
  }
  try {
    const nc = document.createElement('canvas'); nc.width = cvs.width; nc.height = cvs.height;
    const ng = nc.getContext('2d');
    if (ng && ng.fillRect && cvs.width > 0) { NE_CON.c = nc; NE_CON.g = ng; NE_CON.n = 0; }
  } catch (e) {}
  neConstellation(cx, cy, u);
}
function neConstellation(cx, cy, u) {
  ctx.fillStyle = '#eef0ff';
  for (let k = 0; k < 12; k++) {
    const z = (k + 1 - u) / 12, r = 26 / Math.max(0.06, Math.pow(z, 1.6)); if (r > 700) continue;
    const a0 = Math.min(1, (1 - z) * 6) * Math.pow(z, 0.8) * 0.55; if (a0 < 0.01) continue;
    const rot = (k - u) * 0.18 + t * 0.05, pts = [];
    for (let j = 0; j < 13; j++) { const a = rot + j * Math.PI / 6, rr = r * (j % 2 === 0 ? 1 : 0.9 + 0.05 * Math.sin(j * 1.7 + k)); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 1.05]); }
    ctx.globalAlpha = a0 * 0.45; for (let j = 0; j < 12; j++) pxLine(pts[j][0], pts[j][1], pts[j + 1][0], pts[j + 1][1], 1);
    ctx.globalAlpha = a0; for (let j = 0; j < 12; j += 2) pxDisc(pts[j][0], pts[j][1], 1 + (1 - z) * 1.5);
  }
  for (const [r, a] of [[118, u * Math.PI / 3], [84, -u * Math.PI / 3]]) for (let s2 = 0; s2 < 2; s2++) {
    const tri = [0, 1, 2, 3].map(i => [cx + Math.cos(a + s2 * Math.PI / 3 + i * TAU / 3) * r, cy + Math.sin(a + s2 * Math.PI / 3 + i * TAU / 3) * r]);
    ctx.globalAlpha = 0.22; for (let i = 0; i < 3; i++) pxLine(tri[i][0], tri[i][1], tri[i + 1][0], tri[i + 1][1], 1);
    ctx.globalAlpha = 0.6; for (let i = 0; i < 3; i++) pxDisc(tri[i][0], tri[i][1], 2);
  }
  ctx.globalAlpha = 0.18; for (let i = 0; i < 96; i++) { const a = i * TAU / 96; ctx.fillRect(artSnap(cx + Math.cos(a) * 132), artSnap(cy + Math.sin(a) * 132), 1, 1); }
  ctx.globalAlpha = 1;
}
function drawMindEye(cx, cy, glow) {
  // it blinks on the old rhythm, the whole eye squeezing shut for a moment
  const bu = (t % 7.3) / 7.3, open = 1 - Math.exp(-Math.pow((bu - 0.78) / 0.025, 2)) * 0.95;
  // the iris eases toward the ship, a beat behind it
  const p = player, dt = eyeT < 0 ? 0 : clamp(t - eyeT, 0, 0.1); eyeT = t;
  const live = p && p.alive, tx = live ? clamp((p.x - cx) / (W / 2), -1, 1) * EYE_EW * 0.55 : 0, ty = live ? clamp((p.y - cy) / 320, -1, 1) * EYE_EH * 0.35 : 0;
  const k = 1 - Math.exp(-dt * 3); eyeIx += (tx - eyeIx) * k; eyeIy += (ty - eyeIy) * k;
  if (EYE_STYLE) { drawEyeLook(EYE_STYLE, cx, cy, open, eyeIx, eyeIy, glow || 0); return; }
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, open); ctx.translate(-cx, -cy);
  spr('ne_eyeball', cx, cy, 1);
  ctx.save(); ctx.beginPath();
  for (let x = -EYE_EW; x <= EYE_EW; x += 2) ctx.lineTo(cx + x, cy - EYE_EH * (1 - (x / EYE_EW) ** 2));
  for (let x = EYE_EW; x >= -EYE_EW; x -= 2) ctx.lineTo(cx + x, cy + EYE_EH * (1 - (x / EYE_EW) ** 2));
  ctx.clip();
  spr('ne_iris', cx + eyeIx, cy + eyeIy, 1, t * 0.12 + 0.001);
  ctx.restore();
  spr('ne_eyelid', cx, cy, 1);
  ctx.restore();
}
// Dec 3 (Pat): not sold on the painted eye's look, though he loves how it follows. EYE_STYLE picks a pixel-drawn
// look instead ('' keeps the painted one); every look shares the blink and the iris that eases after the ship.
//   stars:  an almond drawn in star-lines like the figures round it; an iris ring of stars round a black pupil
//   galaxy: a dark almond with lit lids; the iris a spiral galaxy turning round a black hole
//   nerve:  a flat violet almond with a faceted iris, and nerve-root lashes curling out into the forest
let EYE_STYLE = 'stars';
function drawEyeLook(sty, cx, cy, open, ix, iy, glow) {
  const ew = EYE_EW - 4, eh = (EYE_EH + 2) * open, lid = (x) => eh * (1 - (x / ew) * (x / ew));
  const almond = () => { ctx.beginPath(); for (let x = -ew; x <= ew; x += 2) ctx.lineTo(cx + x, cy - lid(x)); for (let x = ew; x >= -ew; x -= 2) ctx.lineTo(cx + x, cy + lid(x)); };
  const edge = (sgn, col, a, w) => { ctx.fillStyle = col; ctx.globalAlpha = a; for (let x = -ew; x < ew; x += 3) pxLine(cx + x, cy + sgn * lid(x), cx + x + 3, cy + sgn * lid(Math.min(ew, x + 3)), w); ctx.globalAlpha = 1; };
  // drawn in pixel columns so the almond stays crisp; the iris keeps far enough in that it never crosses the lids
  const fillAlmond = (col, a) => { ctx.fillStyle = col; ctx.globalAlpha = a; const st = PX_ART ? 1 : 1 / PXS; for (let x = -ew; x < ew; x += st) { const h = artSnap(lid(x)); if (h > 0) ctx.fillRect(artSnap(cx + x), artSnap(cy) - h, st, 2 * h); } ctx.globalAlpha = 1; };
  const px = cx + clamp(ix, -30, 30), py = cy + clamp(iy, -2, 2);
  if (sty === 'stars') {
    fillAlmond('#04030a', 0.92);
    if (eh > 3) {
      ctx.save(); almond(); ctx.clip();
      const ir = 18, rot = t * 0.15;
      ctx.fillStyle = '#8f9cff'; ctx.globalAlpha = 0.12 + glow * 0.1; pxDisc(px, py, ir); ctx.globalAlpha = 1;
      ctx.fillStyle = '#cfd8ff';
      for (let i = 0; i < 12; i++) { const a = rot + i * TAU / 12; ctx.globalAlpha = 0.3; pxLine(px + Math.cos(a) * 9, py + Math.sin(a) * 9, px + Math.cos(a) * (ir - 2), py + Math.sin(a) * (ir - 2), 1); }
      for (let i = 0; i < 36; i++) { const a = -rot * 0.6 + i * TAU / 36; ctx.globalAlpha = 0.55; ctx.fillRect(artSnap(px + Math.cos(a) * ir), artSnap(py + Math.sin(a) * ir), 1, 1); }
      ctx.fillStyle = '#eef0ff';
      for (let i = 0; i < 6; i++) { const a = rot + i * TAU / 6, tw = 0.6 + 0.4 * Math.sin(t * 3 + i * 1.7); ctx.globalAlpha = tw; pxDisc(px + Math.cos(a) * ir, py + Math.sin(a) * ir, 1.6); }
      ctx.globalAlpha = 1; ctx.fillStyle = '#000000'; pxDisc(px, py, 7.5);
      ctx.fillStyle = '#eef0ff'; ctx.globalAlpha = 0.55 + glow * 0.4; for (let i = 0; i < 28; i++) { const a = i * TAU / 28; ctx.fillRect(artSnap(px + Math.cos(a) * 8), artSnap(py + Math.sin(a) * 8), 1, 1); }
      ctx.globalAlpha = 0.9; pxDisc(px - 3, py - 3.5, 1.2); ctx.globalAlpha = 1;
      ctx.restore();
    }
    edge(-1, '#eef0ff', 0.75, 1); edge(1, '#eef0ff', 0.45, 1);
    ctx.fillStyle = '#eef0ff';
    for (let i = -3; i <= 3; i++) { const x = i * ew / 3.6, tw = 0.5 + 0.5 * Math.sin(t * 2 + i); ctx.globalAlpha = 0.5 + 0.5 * tw; pxDisc(cx + x, cy - lid(x), i % 2 ? 1 : 1.5); if (i % 2 === 0) { ctx.globalAlpha = 0.5; pxDisc(cx + x, cy + lid(x), 1); } }
    ctx.globalAlpha = 1; pxDisc(cx - ew, cy, 2); pxDisc(cx + ew, cy, 2);
  } else if (sty === 'galaxy') {
    fillAlmond(NE_PAL[1], 1);
    if (eh > 3) {
      ctx.save(); almond(); ctx.clip();
      ctx.fillStyle = NE_PAL[4]; ctx.globalAlpha = 0.5; pxDisc(px, py, 18); ctx.globalAlpha = 1;
      const rot = t * 0.5;
      for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 34; i++) {
        const f = i / 34, r = 4 + f * 14, a = rot + arm * Math.PI + f * 3.6;
        ctx.fillStyle = NE_PAL[Math.min(11, Math.max(6, Math.round(11 - f * 4 + glow)))]; ctx.globalAlpha = 1 - f * 0.4;
        pxDisc(px + Math.cos(a) * r, py + Math.sin(a) * r * 0.92, f < 0.4 ? 1.4 : 1);
        if (i % 3 === 1) { const a2 = a - 0.35; ctx.globalAlpha *= 0.5; pxDisc(px + Math.cos(a2) * r * 1.08, py + Math.sin(a2) * r, 0.8); }
      }
      ctx.globalAlpha = 1; ctx.fillStyle = '#fff4ff'; pxDisc(px, py, 5.5 + glow);
      ctx.fillStyle = '#000000'; pxDisc(px, py, 3.6);
      ctx.restore();
    }
    edge(-1, NE_PAL[10], 1, 1); edge(1, NE_PAL[7], 1, 1);
    ctx.fillStyle = NE_PAL[11]; pxDisc(cx - ew, cy, 1.5); pxDisc(cx + ew, cy, 1.5);
  } else {
    fillAlmond(NE_PAL[2], 1);
    if (eh > 3) {
      ctx.save(); almond(); ctx.clip();
      const ir = 18;
      ctx.fillStyle = NE_PAL[Math.round(5 + glow * 2)]; pxDisc(px, py, ir);
      ctx.fillStyle = NE_PAL[4]; for (let i = 0; i < 40; i++) { const a = i * TAU / 40; ctx.fillRect(artSnap(px + Math.cos(a) * ir), artSnap(py + Math.sin(a) * ir), 1, 1); }
      ctx.fillStyle = NE_PAL[Math.min(11, Math.round(7 + glow * 3))];
      for (let i = 0; i < 16; i++) { const a = t * 0.3 + i * TAU / 16; pxLine(px + Math.cos(a) * 8, py + Math.sin(a) * 8, px + Math.cos(a) * (ir - 2), py + Math.sin(a) * (ir - 2), 1); }
      ctx.fillStyle = NE_PAL[0]; pxDisc(px, py, 6.5); ctx.fillStyle = NE_PAL[11]; pxDisc(px - 2.5, py - 3, 1.5);
      ctx.restore();
    }
    edge(-1, NE_PAL[9], 1, 1); edge(1, NE_PAL[7], 1, 1);
    for (let i = -4; i <= 4; i++) {
      const x = i * ew / 4.6, y0 = cy - lid(x), y1 = cy + lid(x), m = 4 - Math.abs(i), cv = i ? Math.sign(i) : 0;
      ctx.fillStyle = NE_PAL[6]; pxLine(cx + x, y0, cx + x + cv * 3 + i, y0 - 7 - m * 1.5, 1); pxLine(cx + x + cv * 3 + i, y0 - 7 - m * 1.5, cx + x + cv * 8 + i * 1.6, y0 - 12 - m * 2, 1);
      ctx.fillStyle = NE_PAL[5]; pxLine(cx + x, y1, cx + x + i * 1.2, y1 + 5 + m * 0.8, 1);
    }
  }
}
function drawNerveEye() {
  const snap = (v) => Math.round(v * PXS) / PXS, u = (t % NE_LOOP) / NE_LOOP, cx = NE_CX, cy = NE_CY;
  if (NE_ALONE && artOk('ne_eyelid')) { skyTile('ne_back', 0.02); PX_ART = true; drawConstellation(cx, cy, u); drawMindEye(cx, cy); PX_ART = false; return; }
  skyTile('ne_back', 0.02);
  skyTile('ne_far', 0.05);
  ctx.drawImage(SPR.ne_ret.im, 0, 0, W, H);
  const om = ((scroll * 0.12) % 320 + 320) % 320, on = ((scroll * 0.26) % H + H) % H;
  skyTile('ne_mid', 0.12);
  // the forest's own sparks running out along its middle layer, and the retina's running in to the eye
  let arrive = 0;
  NE_PATHS.mid.forEach((p, j) => {
    const s = (u * 2 + j * 0.173) % 1;
    for (let tail = 0; tail < 4; tail++) { const q = s - tail * 0.025; if (q < 0) continue; const pt = nePt(p, q); if (!pt) continue;
      for (const yo of [-320, 0, 320, 640]) { const y = pt[1] + om + yo; if (y > -4 && y < H + 4) neSpark(pt[0], y, tail); } }
  });
  NE_PATHS.ret.forEach((p, j) => {
    const s = (u * 2 + hash(j * 2.71)) % 1; if (s > 0.9) arrive += 1 - (s - 0.9) / 0.1;
    for (let tail = 0; tail < 4; tail++) { const q = s - tail * 0.03; if (q < 0) continue; const pt = nePt(p, q); if (pt) neSpark(pt[0], pt[1], tail); }
  });
  // Dec 3 (Pat): the nerve trees are back round the eye, thinner; the eye and its turning star figures sit in the middle
  PX_ART = true; drawConstellation(cx, cy, u); drawMindEye(cx, cy, Math.min(1, arrive / 2.5)); PX_ART = false;
  // near: the forest's own nerves rushing past at the edges, sparks running out along them
  skyTile('ne_near', 0.26);
  NE_PATHS.near.forEach((p, j) => {
    const pt = nePt(p, (u + j * 0.137) % 1); if (!pt) return;
    for (const yo of [-H, 0, H]) { const y = pt[1] + on + yo; if (y > -4 && y < H + 4) { ctx.fillStyle = NE_PAL[10]; pxDisc(pt[0], y, 2.5); } }
  });
}
function drawRootBg() {
  if (PIX && artOk('ne_back') && artOk('ne_ret')) {
    drawNerveEye();
    if (skyMood > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(40,10,80,' + (0.3 * skyMood).toFixed(3) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalCompositeOperation = 'source-over'; }
    if (!NE_ALONE) speedLines(a => 'rgba(200,180,255,' + a.toFixed(3) + ')');
    return;
  }
  ctx.fillStyle = '#05030e'; ctx.fillRect(-20, -20, W + 40, H + 40);
  deepTile('space_far', 0.04);
  ctx.fillStyle = 'rgba(40,16,90,0.35)'; ctx.fillRect(-20, -20, W + 40, H + 40);
  if (!PIX || !rootBgBake()) return;
  const snap = (v) => Math.round(v * PXS) / PXS, per = ROOT_BG.per;
  ctx.globalCompositeOperation = 'lighter';
  // the lattice scrolling with you
  const off = (scroll * 0.18) % per;
  ctx.globalAlpha = 0.07; ctx.drawImage(ROOT_BG.lat, -20, snap(-per + off), W + 40, ROOT_BG.lat.height / PXS);
  // the figure: nested circles, two counter-turning hexagrams and a ring of spokes
  const cx = W / 2, cy = 250, tick = Math.floor(t * 6);
  if (tick !== ROOT_BG.tick) { ROOT_BG.tick = tick; rootStarBake(tick / 6); }
  ctx.globalAlpha = 0.12;
  ctx.drawImage(ROOT_BG.ring, snap(cx - ROOT_FIG), snap(cy - ROOT_FIG), ROOT_FIG * 2, ROOT_FIG * 2);
  ctx.drawImage(ROOT_BG.star, snap(cx - ROOT_FIG), snap(cy - ROOT_FIG), ROOT_FIG * 2, ROOT_FIG * 2);
  // thoughts: sparks running round the outer circle
  ctx.fillStyle = '#d6c8ff';
  for (let i = 0; i < 5; i++) { const a = t * (0.3 + i * 0.07) + i * 1.3; ctx.globalAlpha = 0.35; pxDisc(cx + Math.cos(a) * 150, cy + Math.sin(a) * 150, 1); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (skyMood > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(40,10,80,' + (0.3 * skyMood).toFixed(3) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalCompositeOperation = 'source-over'; }
  speedLines(a => 'rgba(200,180,255,' + a.toFixed(3) + ')');
}

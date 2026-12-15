// ---------- hazards: beams and flares that are not bullets ----------
// A hazard is a burning line or band with a warm-up you can see. While it burns, touching it costs a ship.
let hazards = [];
function segDist(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1, u = clamp(((px - x0) * dx + (py - y0) * dy) / L, 0, 1);
  return Math.hypot(px - (x0 + dx * u), py - (y0 + dy * u));
}
function beamHits(x0, y0, x1, y1, w) {
  const p = player;
  return p.alive && p.inv <= 0 && p.enter <= 0 && state === 'play' && !victory && segDist(p.x, p.y, x0, y0, x1, y1) < w + 1.5;
}
function updateHazards(dt) {
  for (const h of hazards) { h.t += dt; h.update(h, dt); }
  hazards = hazards.filter(h => !h.dead);
}
function drawHazards() { for (const h of hazards) h.draw(h); }
// draw a burning thread: a flicker while it warms, then a hot core in a wide glow
function drawBeam(x0, y0, x1, y1, hot, col, core, wd) {
  const k = (wd || 3) / 3;
  if (!PIX) return;
  ctx.globalCompositeOperation = 'lighter';
  if (hot < 1) { ctx.globalAlpha = 0.25 + 0.35 * hot * (Math.floor(t * 30) % 2); ctx.fillStyle = col; pxLine(x0, y0, x1, y1, 0.5); }
  else {
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 40); ctx.fillStyle = col; pxLine(x0, y0, x1, y1, 2.5 * k);
    if (k > 1.2) { ctx.globalAlpha = 0.75; pxLine(x0, y0, x1, y1, 1.3 * k); ctx.globalAlpha = 0.16; pxLine(x0, y0, x1, y1, 4.5 * k); }
    ctx.globalAlpha = 1; ctx.fillStyle = core || '#fff3c8'; pxLine(x0, y0, x1, y1, 0.8 * Math.sqrt(k));
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// a laser: not a bullet but a line of light from its source. A thin flickering sight line shows where it will
// fire (it follows you while it aims, if it tracks), it locks, then burns for a moment and can sweep while it
// burns. You can't weave through it like darts: you have to be out of its line, or out of its sweep.
// src is the thing that fires it (it moves with its source, and dies with it) or a fixed {x, y}.
// Dec 12 (Pat, 11:27 AM): "Lasers should stay pink if graftable or red if not graftable": a red laser's edge
// grafts nothing. 11:43 AM: every Stage 3 laser is a heat laser instead, in its own orange/gold: like a heat
// (scorch) shot, brushing its edge sets your nearest plate burning (release in time for double), and it grafts
// nothing. Stage 3's plain pink lancers burn orange there so they never read as graftable.
const LZ_RED_COLS = new Set(['#ff3d5a', '#ff6070', '#ff5a6e']), HEAT_LZ_COL = '#ffb347';
function laser(src, o) {
  o = o || {};
  const heat = o.heat ?? stageN === 3, red = !heat && (o.red ?? LZ_RED_COLS.has(o.col));
  const warn = o.warn ?? 0.9, burn = o.burn ?? 0.7, w = o.w || (o.sap ? 2 : 3), len = o.len || 760, col = o.col || (o.sap || heat ? SAP_COL : '#ff5ad2');
  if (!o.quiet) sfx.laserCharge(warn);
  const h = { t: 0, src, ox: o.ox || 0, oy: o.oy || 0, a: o.a ?? aim(src.x + (o.ox || 0), src.y + (o.oy || 0)), av: o.av || 0, track: o.track ?? (o.a === undefined), warn, burn, w, len, col, laser: true, sap: !!o.sap && !heat, heat, red,
    pos() { return [this.src.x + this.ox, this.src.y + this.oy]; },
    end() { const [x, y] = this.pos(); return [x + Math.cos(this.a) * this.len, y + Math.sin(this.a) * this.len]; },
    update(h, dt) {
      if (h.src.dead || h.src.gone) { h.dead = true; return; }
      const [x, y] = h.pos();
      if (h.t < h.warn) { if (h.track && h.t < (o.lock ?? h.warn * 0.85)) h.a = lerpAng(h.a, aim(x, y), Math.min(1, dt * 8)); return; }
      if (!h.lit) { h.lit = true; if (!o.quiet) sfx.laserFire(h.burn, h.w); if (bossRef) shake = Math.max(shake, 0.12); }   // Dec 12 (Pat): enemy lasers shake only in boss fights
      // a beam given stopA fades out once it turns within gap of that angle, so two closing beams never meet
      if (h.fade) { h.fade += dt; if (h.fade > 0.3) h.dead = true; return; }
      if (o.stopA !== undefined) { const d = h.a - o.stopA; if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) <= (o.gap ?? 0.18)) { h.fade = 1e-4; return; } }
      if (o.shed || o.sow) laserSeed(h, o, x, y, dt);
      // o.mercy: the beam stops biting that many seconds before it stops showing; o.bite scales its deadly width
      if (h.t < h.warn + h.burn) { h.a += h.av * dt; const [x1, y1] = h.end(); if (h.t < h.warn + h.burn - (o.mercy || 0) && beamHits(x, y, x1, y1, h.w * (o.bite || 1))) playerHit(); else if (h.heat) heatSkim(h, x, y, x1, y1, dt); else if (!h.red) sapSkim(h, x, y, x1, y1, dt, h.sap ? SAP_EVERY : LASER_EVERY); }
      else h.dead = true;
    },
    draw(h) {
      if (!PIX) return;
      const [x, y] = h.pos(), [x1, y1] = h.end();
      ctx.globalCompositeOperation = 'lighter';
      if (h.t < h.warn) {
        const k = h.t / h.warn;
        // v2: the preview is as wide as the beam, faint, in a pale cool colour distinct from the beam, so the
        // warning reads as wide as the thing it warns about
        if (stageV2 || o.widePreview) { ctx.globalAlpha = 0.10 + 0.08 * k; ctx.fillStyle = '#bfe8ff'; pxLine(x, y, x1, y1, h.w * 2.6); }
        ctx.globalAlpha = 0.2 + 0.5 * k * (Math.floor(t * (16 + 30 * k)) % 2); ctx.fillStyle = h.col; pxLine(x, y, x1, y1, 0.5);
        ctx.globalAlpha = 0.5 * k; pxGlow(x, y, 4 + 6 * k, h.sap || h.heat ? SAP_GLOW : 'rgba(255,140,230,0.9)');
        if (h.av) sweepTell(h, o, x, y, k);
      } else {
        const u = (h.t - h.warn) / h.burn, swell = (u < 0.15 ? u / 0.15 : u > 0.8 ? (1 - u) / 0.2 : 1) * (h.fade ? Math.max(0, 1 - h.fade / 0.3) : 1);
        ctx.globalAlpha = 0.35 * swell; ctx.fillStyle = h.col; pxLine(x, y, x1, y1, h.w * 2.6);
        ctx.globalAlpha = 0.8 * swell; pxLine(x, y, x1, y1, h.w * 1.3);
        ctx.globalAlpha = swell; ctx.fillStyle = h.sap || h.heat ? '#fff6dc' : '#fff0fb'; pxLine(x, y, x1, y1, h.w * 0.5);
        pxGlow(x, y, 10, h.sap || h.heat ? SAP_GLOW : 'rgba(255,170,240,0.9)');
        sapDraw(h, swell);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    } };
  hazards.push(h);
  return h;
}
// Dec 3 (Pat, sharper laser warnings): a beam that will sweep shows, while it warms, where its sweep will end: a
// dashed ghost line at the angle it stops (for a closing pincer, just beside where it aimed), and a dotted arc
// round its source from start to end with a head, so you can read which way it turns and how far. A wheel of
// spokes shows only the arc, so its warning doesn't fill the screen with ghost lines.
function sweepAngle(h, o) {
  let span = h.av * h.burn;
  if (o.stopA !== undefined) { const d = o.stopA - h.a, dd = Math.atan2(Math.sin(d), Math.cos(d)); span = Math.sign(dd) * Math.max(0, Math.abs(dd) - (o.gap ?? 0.18)); }
  return h.a + span;
}
function sweepTell(h, o, x, y, k) {
  const aE = sweepAngle(h, o), dir = Math.sign(aE - h.a) || 1, on = Math.floor(t * 12) % 2 ? 1 : 0.7;
  ctx.fillStyle = h.col;
  if (!o.spoke) {
    ctx.globalAlpha = (0.25 + 0.4 * k) * on;
    const ca = Math.cos(aE), sa = Math.sin(aE);
    for (let d = 18; d < h.len; d += 16) pxLine(x + ca * d, y + sa * d, x + ca * (d + 8), y + sa * (d + 8), 1);
  }
  const r = o.spoke ? 26 : 34, n = Math.max(3, Math.round(Math.abs(aE - h.a) * r / 6));
  ctx.globalAlpha = (0.4 + 0.5 * k) * on;
  for (let i = 0; i <= n; i++) { const a = h.a + (aE - h.a) * i / n; pxDisc(x + Math.cos(a) * r, y + Math.sin(a) * r, i === n ? 1.6 : 0.9); }
  // the head: two short strokes back from the arc's end, pointing the way it turns
  const hx = x + Math.cos(aE) * r, hy = y + Math.sin(aE) * r, tx = -Math.sin(aE) * dir, ty = Math.cos(aE) * dir;
  ctx.globalAlpha = (0.5 + 0.5 * k) * on;
  for (const s of [-1, 1]) pxLine(hx, hy, hx - tx * 6 + Math.cos(aE) * s * 4, hy - ty * 6 + Math.sin(aE) * s * 4, 1);
}
// combos (v32). shed: every o.shed seconds a burning beam sheds seeds from points along it, off its trailing side,
// so a turning beam leaves a comb of seeds drifting out behind it. sow: every o.sow seconds it lays pods along
// itself that hang still, then turn on you in the order they were laid, so a sweep comes back at you as a wave.
function laserSeed(h, o, x, y, dt) {
  const every = o.shed || o.sow;
  if ((h.sdT = (h.sdT ?? every * 0.5) - dt) > 0) return;
  h.sdT = every;
  const ca = Math.cos(h.a), sa = Math.sin(h.a), side = h.av >= 0 ? -1 : 1, step = o.step || 64;
  for (let d = o.from || 56, n = 0; d < h.len && n < 9; d += step, n++) {
    const px = x + ca * d, py = y + sa * d;
    if (px < -8 || px > W + 8 || py < -8 || py > H + 8) break;
    if (o.shed) eshotX(px, py, h.a + side * Math.PI / 2, o.shedS || 34, { acc: 26, maxS: 80 });
    else eshotX(px, py, h.a + side * Math.PI / 2, 6, { acc: -10, minS: 0, stop: o.wait || 1.1, goS: o.goS || 125 });
  }
}
// a lancer: a small craft that hangs in place and throws lasers. 'aim': one tracking laser at a time.
// 'fan': three that open out from one point. 'sweep': two that sweep in from the sides like closing scissors.
// 'spokes': n beams turning around it like a wheel, with seeds sown into the gaps (shed: the beams also shed seeds).
// 'trace': one beam that sweeps away from you laying pods that come back at you.
function lancer(x, o) {
  o = o || {};
  return spawn({ type: 'lancer', x, y: -20, ty: o.ty || 100 + Math.abs(x - 180) * 0.4, hp: o.hp || 18, score: 600, mode: o.mode || 'aim', n: o.n, shed: o.shed, side: o.side, sap: /^sap/.test(o.mode || ''), shotT: 0.8, life: o.life || 9, boxes: [[0, 0, 11]],
    update(e, dt) {
      e.t += dt;
      // a sap lancer is sealed in sap until its beam is spent, so the beam lasts long enough to ride; then it
      // hangs a moment longer, open to your guns, before it leaves
      if (e.sap) e.dmgK = (e.sealed = !e.fired || hazards.some(h => h.src === e)) ? 0.12 : 1;
      if (e.t < e.life) { e.y += (e.ty - e.y) * Math.min(1, dt * 2); if (!hazards.some(h => h.src === e)) e.x += Math.sin(e.t * 0.7) * 10 * dt; }
      else { e.y -= 80 * dt; if (e.y < -40) e.gone = true; return; }
      e.shotT -= dt;
      if (e.shotT <= 0 && e.t > 1) {
        e.charge = 1;
        if (e.mode === 'aim') { e.shotT = 2.4; laser(e, { oy: 10 }); }
        else if (e.mode === 'fan') { e.shotT = 3.2; const c = aim(e.x, e.y); for (const k of [-0.5, 0, 0.5]) laser(e, { oy: 10, a: c + k, warn: 1.1, burn: 0.6 }); }
        else if (e.mode === 'spokes') {
          // three or four turning spokes, and seeds sown into the gaps between them as they turn
          e.shotT = 4.6; e.dir = -(e.dir || 1);
          e.spk = laserSpokes(e, e.n || 3, { av: e.dir * 0.55, burn: 2.4, warn: 1.1, shed: e.shed, step: 70 }); e.spkS = e.t; e.sowT = 0;
        }
        else if (e.mode === 'trace') {
          // a beam that opens just beside you and sweeps away, laying pods that turn on you in the order it laid them
          e.shotT = 3.8; const side = player.x < e.x ? 1 : -1;
          laser(e, { oy: 10, a: aim(e.x, e.y + 10) + side * 0.35, av: side * 0.5, warn: 1, burn: 1.6, sow: 0.28, step: 58 });
        }
        else if (e.mode === 'sap' || e.mode === 'sapdown' || e.mode === 'sapwheel') sapFire(e);
        else { e.shotT = 3.6; const c = aim(e.x, e.y); laser(e, { oy: 10, a: c - 0.9, av: 0.9, warn: 1, burn: 1.1, stopA: c, gap: 0.1 }); laser(e, { oy: 10, a: c + 0.9, av: -0.9, warn: 1, burn: 1.1, stopA: c, gap: 0.1 }); }
      }
      if (e.spk) {
        const u = e.t - e.spkS - 1.1;
        if (u > (e.spkB || 2.4)) e.spk = null;
        // Dec 2 (Pat, seeds and thorns): every fourth sowing down the gaps is red, a dashed line you ride beside
        else if (u > 0 && (e.sowT -= dt) <= 0) { e.sowT = 0.32; const n = e.n || 3, red = thornsOn() && (e.sowN = (e.sowN || 0) + 1) % 4 === 0, a0 = e.spk.a0 + e.spk.av * u + Math.PI / n; for (let i = 0; i < n; i++) eshotX(e.x, e.y, a0 + i * TAU / n, 95, red ? null : { look: 0 }, red); }
      }
      e.charge = Math.max(0, (e.charge || 0) - dt);
    }, draw: drawLancer });
}
// a solar flare: a band across the screen glows for a moment of warning, then fire sweeps through it. It burns
// away every bullet in the band and scorches enemies, and it will take your ship too.
function flare(y, o) {
  o = o || {};
  const warn = o.warn || 1.5, burn = o.burn || 0.7, hw = (o.h || 44) / 2, dir = o.dir || (player.x < W / 2 ? 1 : -1);
  sfx.alarm && tone(220, 0.4, 'sawtooth', 0.03);
  if (!o.quiet) showToast('FLARE', '#ffb347');
  hazards.push({ t: 0, y, hw, dir, warn, burn, scar: !!o.scar,
    update(h, dt) {
      if (h.t > warn && !h.lit) { h.lit = true; sfx.boom(true, 180); shake = Math.max(shake, 0.25); rumble(0.5, 0.4, 300); }
      if (h.lit && h.t < warn + burn) {
        const front = (h.t - warn) / (burn * 0.45), fx = h.dir > 0 ? -20 + front * (W + 40) : W + 20 - front * (W + 40);
        const lo = Math.min(fx, h.dir > 0 ? -20 : W + 20), hi = Math.max(fx, h.dir > 0 ? -20 : W + 20);
        for (const b of eBullets) if (Math.abs(b.y - h.y) < h.hw && b.x > lo && b.x < hi) { b.life = 0; if (Math.random() < 0.3) spark(b.x, b.y, 1, '#ffd79a', 50); }
        for (const e of enemies) if (!e.dead && !e.boss && !e.part && Math.abs(e.y - h.y) < h.hw && e.x > lo && e.x < hi && !e.flared) {
          e.flared = true;
          // Dec 3 (Pat): the flare kills the rival outright (its plates soaked the hit before); its plates fall to you
          if (e.type === 'rival') { if (!e.leave) { spark(e.x, e.y, 14, '#ffd79a', 140); kill(e, 1); goalSunstroke(); } } else damage(e, 999);
        }
        const p = player;
        if (p.alive && p.inv <= 0 && p.enter <= 0 && state === 'play' && !victory && Math.abs(p.y - h.y) < h.hw - 3 && p.x > lo && p.x < hi) playerHit();
      }
      if (h.t > warn + burn + (stageV2 && h.scar ? 2.5 : 0.3)) h.dead = true;
    },
    draw(h) {
      if (!PIX) return;
      ctx.globalCompositeOperation = 'lighter';
      if (!h.lit) {
        const k = h.t / warn, bl = Math.floor(t * (8 + 14 * k)) % 2;
        // v2: the fill is dimmer and the edge lines brighter, so the band reads as a boundary with a safe side
        ctx.globalAlpha = stageV2 ? 0.03 + 0.06 * k : 0.06 + 0.12 * k; ctx.fillStyle = '#ff7a20'; ctx.fillRect(-20, h.y - h.hw, W + 40, h.hw * 2);
        ctx.globalAlpha = stageV2 ? 0.5 + 0.5 * bl * k : 0.3 + 0.5 * bl * k; ctx.fillStyle = '#ffb347'; pxLine(0, h.y - h.hw, W, h.y - h.hw, 0.5); pxLine(0, h.y + h.hw, W, h.y + h.hw, 0.5);
        // v2: in the last third of the warning, a bright line flashes along the edge the fire will enter from
        if (stageV2 && k > 2 / 3) { const ex = h.dir > 0 ? 0 : W; ctx.globalAlpha = 0.5 + 0.5 * (Math.floor(t * 16) % 2); ctx.fillStyle = '#fff2d0'; pxLine(ex, h.y - h.hw, ex, h.y + h.hw, 1.5); }
        // arrows showing which way it will sweep
        ctx.globalAlpha = 0.5 * k; for (let i = 0; i < 4; i++) { const x = ((i * 90 + t * 120 * h.dir) % W + W) % W; pxLine(x, h.y - 4, x + 6 * h.dir, h.y, 1); pxLine(x, h.y + 4, x + 6 * h.dir, h.y, 1); }
      } else {
        const u = (h.t - warn), front = u / (burn * 0.45), fade = clamp(1 - (u - burn) / 0.3, 0, 1);
        const fx = h.dir > 0 ? -20 + front * (W + 40) : W + 20 - front * (W + 40), x0 = h.dir > 0 ? -20 : Math.min(W + 20, fx), x1 = h.dir > 0 ? Math.max(-20, fx) : W + 20;
        ctx.globalAlpha = 0.55 * fade; ctx.fillStyle = '#ff6a1a'; ctx.fillRect(Math.min(x0, x1), h.y - h.hw, Math.abs(x1 - x0), h.hw * 2);
        ctx.globalAlpha = 0.8 * fade; ctx.fillStyle = '#ffd27a'; ctx.fillRect(Math.min(x0, x1), h.y - h.hw * 0.45, Math.abs(x1 - x0), h.hw * 0.9);
        ctx.globalAlpha = fade; ctx.fillStyle = '#fff6dc'; ctx.fillRect(Math.min(x0, x1), h.y - 2, Math.abs(x1 - x0), 4);
        if (front < 1.05) pxGlow(fx, h.y, h.hw * 1.4, 'rgba(255,230,170,0.9)');
        // v2: after the fire, the scar it cut in the seed columns glows amber on its edges as it travels down
        // with the falling columns, so the gap can be read instead of remembered
        if (stageV2 && h.scar && u > burn) {
          const st = u - burn, sy = h.y + 118 * st, fa = clamp(1 - st / 2.2, 0, 1);
          if (fa > 0 && sy < H + h.hw) {
            ctx.globalAlpha = 0.3 * fa; ctx.fillStyle = '#ffb347';
            ctx.fillRect(-20, sy - h.hw - 2, W + 40, 2); ctx.fillRect(-20, sy + h.hw, W + 40, 2);
          }
        }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    } });
}

// ---------- Stage 3: THE CORONA ----------
// The hive's nest feeds on a dying red star. Solar-sail moths glide in on its light, spore mines drift on the
// wind off it, and weavers string burning threads between them. Flares sweep the screen: they clear every
// bullet they touch and kill anything they catch, you included.

// a moth: glides in on its sails, hangs in the light and throws sun petals, then lifts away
function moth(x, o) {
  o = o || {};
  return spawn({ type: 'moth', x, y: -24, x0: x, ty: o.ty || 90 + Math.abs(x - 180) * 0.45, hp: 10, score: 400, shotT: 0.8 + (x / W) * 0.6, alt: 0, life: o.life || 7, boxes: [[0, 0, 12], [-17, -5, 9], [17, -5, 9]],
    update(e, dt) {
      e.t += dt;
      if (e.t < e.life) { e.y += (e.ty - e.y) * Math.min(1, dt * 1.4); e.x = e.x0 + Math.sin(e.t * 0.9) * 34; }
      else { e.y -= 90 * dt; e.x += Math.sin(e.t * 2) * 30 * dt; }
      e.shotT -= dt;
      if (e.shotT <= 0 && e.t > 0.9 && e.t < e.life) {
        e.shotT = 1.5; e.alt++;
        if (e.alt % 3 === 1) petals(e.x, e.y + 6, 6, 85, e.t);
        else if (e.alt % 3 === 0) starRing(e.x, e.y + 6, 5, 3, 80, e.t, 0.45);
        else { const c = aim(e.x, e.y); for (const k of [-0.22, 0, 0.22]) eshot(e.x, e.y + 8, c + k, 125, thornsOn() && (stageV2 || !k)); }   // v2: the aimed fan is all red, so it reads as one thing — a fan is all food or all danger
      }
      if (e.y < -50 && e.t > e.life) e.gone = true;
    }, draw: drawMoth });
}
function mothLine(n, y) { for (let i = 0; i < n; i++) later(i * 0.25, () => moth(50 + i * (260 / Math.max(1, n - 1)), { ty: y || 110 + (i % 2) * 40 })); }
// a spore mine: drifts down slowly turning. Shot or left alone too long, it bursts into a ring
function mine(x, o) {
  o = o || {};
  return spawn({ type: 'mine', x, y: -16, vx: o.vx || 0, vy: o.vy || 42, hp: 6, score: 200, fuse: o.fuse || 6.5, spin: 0, boxes: [[0, 0, 11]],
    update(e, dt) {
      e.t += dt; e.y += e.vy * dt; e.x += e.vx * dt; e.spin += dt * 1.4;
      if (e.t > e.fuse && e.y > 30) { damage(e, 99); return; }
      if (e.y > H + 20) e.gone = true;
    },
    onDeath(e) { polyRing(e.x, e.y, 6, 2, 72, e.spin, null, i => i % 4 === 0); sfx.bloom && sfx.bloom(); },   // Dec 2: every other corner red, a red triangle in a pink hexagon
    draw: drawMine });
}
// mines come down in a zigzag across the screen, all at one speed, so the field drifts down as a lattice
function mineField(n) { for (let i = 0; i < n; i++) { const x = 60 + ((i * 3) % 5) * 60; later(i * 0.35, () => mine(x, { vy: 44, fuse: 6.2 })); } }
// weavers: two small craft that spin a burning thread between them. Kill either one and the thread is cut.
// 'bar': a pair enter wide apart and sink down the screen, the thread a wall with open ends.
// 'spin': a pair turn about a point as they fall, the thread a turning blade.
function weaverPair(mode, x, o) {
  o = o || {};
  const make = (side) => spawn({ type: 'weaver', small: false, x, y: -20, side, hp: 5, score: 350, shotT: side < 0 ? 1.2 : 1.7, boxes: [[0, 0, 9]],
    update(e, dt) {
      e.t += dt; const P = e.pair;
      if (mode === 'bar') {
        e.y = -20 + Math.min(e.t, 2) * 60 + Math.max(0, e.t - 2) * (o.vy || 36);
        e.x = x + side * (o.w || 110) + Math.sin(e.t * 1.1) * 12 * side;
      } else {
        const cy = -40 + e.t * (o.vy || 40), a = e.t * (o.av || 1.1) + (side > 0 ? 0 : Math.PI), r = o.r || 70;
        e.x = x + Math.cos(a) * r; e.y = cy + Math.sin(a) * r * 0.9;
      }
      e.shotT -= dt;
      // v2: the weavers' aimed shots are fired past you, offset to one side, so they cross your path like a
      // comet trail you can graze on the crossing — the weavers stay feeders, not guards
      if (e.shotT <= 0 && e.y > 30 && e.y < 420) { e.shotT = 2.2; const c = aim(e.x, e.y); eshot(e.x, e.y, stageV2 ? c + e.side * 0.35 : c, 120); }
      // the leader burns the thread
      if (side < 0 && P && !P.dead && !P.gone && e.t > 1.2) {
        if (beamHits(e.x, e.y, P.x, P.y, 2.5)) playerHit();
      }
      if (e.y > H + 60) e.gone = true;
    }, draw: drawWeaver });
  const a = make(-1), b = make(1); a.pair = b; b.pair = a;
  return a;
}

// ---------- the Loom: Stage 3's mid-boss ----------
// A turning frame with four spinnerets. It casts two long burning threads that sweep round like a lighthouse,
// warming up before each turn, and fills the gaps with petals and weaving streams.
// the lighthouse threads burn like any laser, and like any laser their edge grafts (Dec 2): one skim per tip
function loomRays(e, dt) {
  const sk = e.raySk || (e.raySk = [0, 1, 2, 3].map(() => ({ w: LOOM_BEAM_W })));
  for (const s of sk) s.skim = 0;
  for (const i of e.rayTips) {
    const [x, y, a] = loomTip(e, i), x1 = x + Math.cos(a) * e.rayLen, y1 = y + Math.sin(a) * e.rayLen;
    if (beamHits(x, y, x1, y1, LOOM_BEAM_W)) playerHit(); else heatSkim(sk[i], x, y, x1, y1, dt);   // Dec 12: a heat laser, like all of Stage 3's
  }
}
const LOOM_BEAM_W = 2.5;   // the lighthouse threads: drawn and hit like the grid's beams (laser w 2.5)
function loomTip(e, i) { const a = e.spin + i * Math.PI / 2 + 0.18, k = ENEMY_S * BOSS_S; return [e.x + Math.cos(a) * 15.5 * k, e.y + Math.sin(a) * 15.5 * k, a]; }
function startLoom() {
  holdTimeline = true;
  showNamePlate('THE LOOM', 'SENTINEL', 'THE LOOM IS SPINNING', '#ffb347', 2.4); sfx.alarm();
  later(2.2, () => {
    bossRef = spawn({ type: 'loom', name: 'THE LOOM', x: 180, y: -80, hp: 170, armor: true, boss: true, big: true, score: 10000, phase: 'enter', pat: 0, patT: 0, shotT: 0, t2: 0, spin: 0, spinV: 0.6, life: 0, childMax: 0, rays: 0,
      boxes: [[0, 0, 18]],
      update(e, dt) {
        e.t += dt; e.spin += dt * e.spinV;
        if (e.phase === 'enter') { e.y += (140 - e.y) * Math.min(1, dt * 1.5); if (e.y > 132) { e.phase = 'fight'; e.patT = 0; } return; }
        if (e.phase === 'leave') { e.rays = 0; e.y -= 70 * dt; if (e.y < -110) { e.gone = true; bossRef = null; holdTimeline = false; showToast('THE LOOM WITHDREW', '#7f9c94'); } return; }
        e.life += dt; e.patT += dt; e.shotT -= dt; e.t2 -= dt;
        e.x = 180 + Math.sin(e.life * 0.35) * 50; e.y = 140 + Math.sin(e.life * 0.8) * 8;
        // v55 (preview): a tighter Loom. Below half health it stops weaving and unravels.
        if (!e.unr && e.hp < e.maxhp * 0.5) { e.unr = true; e.pat = 3; e.patT = 0; e.shotT = 0.8; e.t2 = 1.2; showBanner('THE LOOM UNRAVELS', '', '#ffb347', 1.6); }
        e.rayTips = [0, 2]; e.rayLen = 520;
        if (e.pat === 0) {
          // LIGHTHOUSE WAKE: two threads sweep round, and each lays a line of seeds just behind itself as it turns.
          // The seeds hang where they were laid, a gold and pink spiral wake, then fall away a beat later.
          e.spinV = 0.42; e.rays = Math.min(1, e.patT / 1.2);
          if (e.rays >= 1) {
            loomRays(e, dt);
            if (e.shotT <= 0) { e.shotT = 0.26; e.wk = (e.wk || 0) + 1; for (const i of e.rayTips) loomWake(e, i, e.wk); }
          }
        } else if (e.pat === 1) {
          // WARP STEP: a grid of beams with you in the middle of a cell, then the same grid shifted half a cell both
          // ways, crossing right where you stand. Wait out the first burn, then step one diagonal into the next cell.
          e.rays = 0; e.spinV = 1.1;
          if (e.t2 <= 0) {
            e.t2 = 3.1;
            // v2: the first warp step is taught once — the escape is a specific move, and the first warp is
            // where the death happens
            if (stageV2 && !e.warpTold) { e.warpTold = true; showToast('STEP ONE CELL DIAGONAL', '#ffb347'); }
            const an = loomWarp(84, null); later(1.45, () => { if (bossRef === e && !e.dead && e.pat === 1) loomWarp(84, an); });
          }
          if (e.shotT <= 0) { e.shotT = 1.3; ringX(e.x, e.y, 8, 45, gapOn(e.x, e.y, 8), { look: 0, tint: S3_GOLD }); }
        } else if (e.pat === 2) {
          // SPINDLE: the frame spins back the other way and pays out four arms of seeds, gold and pink in turn,
          // while diamond lattices fall across them
          e.rays = 0; e.spinV = -0.9;
          if (e.t2 <= 0) { e.t2 = 2.9; e.dh = !e.dh; loomDiamonds(96, (e.dh ? 48 : 0) + (player.x % 96) - 48); }
          if (e.shotT <= 0) { e.shotT = 0.16; for (let i = 0; i < 4; i++) { const [x, y, a] = loomTip(e, i); eshotX(x, y, a, 85, { look: 0, tint: i % 2 ? S3_GOLD : '' }); } }
        } else {
          // UNRAVELLING: four short threads spin from every tip, stretching and shrinking like a breathing star, a
          // pinwheel of seeds pours out between them, and rings with a gap on you pulse out on a beat
          e.spinV = 0.95; e.rayTips = [0, 1, 2, 3]; e.rays = Math.min(1, e.patT / 1.0); e.rayLen = 150 + 60 * Math.sin(e.life * 1.3);
          if (e.rays >= 1) loomRays(e, dt);
          if (e.shotT <= 0) { e.shotT = 0.15; for (let i = 0; i < 4; i++) { const a = e.spin + i * Math.PI / 2 + 0.18 + Math.PI / 4; eshotX(e.x + Math.cos(a) * 20, e.y + Math.sin(a) * 20, a, 80, { look: 0, tint: i % 2 ? S3_GOLD : '', av: 0.25, avT: 2.5 }); } }
          if (e.t2 <= 0) { e.t2 = 2.6; const th = thornsOn(), g0 = gapOn(e.x, e.y, 18); for (let i = 0; i < 18; i++) eshotX(e.x, e.y, g0 + i * TAU / 18, 95, th && i % 3 === 1 ? null : { look: 0 }, th && i % 3 === 1); }
        }
        if (e.pat < 3 && e.patT > (e.pat === 0 ? 6.5 : e.pat === 1 ? 6.2 : 5.5)) { e.pat = (e.pat + 1) % 3; e.patT = 0; e.shotT = 0.5; e.t2 = 0.6; }
        if (e.life > 45) e.phase = 'leave';
      },
      onDeath(e) {
        for (let i = 0; i < 4; i++) { const [x, y] = loomTip(e, i); later(i * 0.1, () => explode(x, y, 1.4)); }
        bigBlast(e.x, e.y, 30, 8); cancelBullets(); bossRef = null; later(1.5, () => { holdTimeline = false; showBanner('LOOM DOWN', '', '#ffb347', 2); });
      },
      draw: drawLoom });
  });
}

// ---------- the Corona: Stage 3's boss ----------
// A shard of the star held in a cage, ringed by six armour segments that turn around it. Phase 1: break the
// ring, piece by piece, while it fires through the gaps. Phase 2: the shard is bare; it calls flares and spins
// lattices of sunlight. Phase 3: supernova, everything at once, faster.
const COR_N = 6, COR_R = 46;
function corSegPos(c) {
  const m = c.parent, k = ENEMY_S * BOSS_S, a = m.spin + c.i * TAU / COR_N;
  return { x: m.x + Math.cos(a) * COR_R * k, y: m.y + Math.sin(a) * COR_R * k, a };
}
function startCorona() {
  holdTimeline = true;
  const m = spawn({ type: 'corona', name: 'THE CORONA', song: 'bcorona', x: 180, y: -120, hp: 260, boss: true, big: true, score: 50000, phase: 'enter', stage: 1, shotT: 1, t2: 0, t3: 0, spin: 0, childMax: 0,
    boxes: [[0, 0, 20]],
    update(e, dt) {
      e.t += dt; e.spin += dt * (e.stage === 1 ? 0.5 : e.stage === 2 ? 0.9 : 1.6);
      if (e.phase === 'enter') {
        e.y += (150 - e.y) * Math.min(1, dt * 0.9); e.invuln = true;
        if (e.y > 142 && !(cine && cine.t < CINE_LEN)) {
          e.phase = 'fight'; e.t = 0; e.hp = 0; e.maxhp = 0; e.childMax = COR_N * 55;
          for (let i = 0; i < COR_N; i++) spawn({ type: 'corseg', part: true, bigPart: true, parent: e, i, x: e.x, y: e.y, hp: 55, armor: false, score: 3000, fireT: 1 + i * 0.25, boxes: [[0, 0, 13]],
            update(c, dt) {
              c.t += dt; const P = corSegPos(c); c.x = P.x; c.y = P.y; c.fireT -= dt;
              if (c.fireT <= 0 && c.y < 360) { c.fireT = 2.2; for (const k of [-0.12, 0.12]) eshotX(c.x, c.y, P.a + k, 90, { acc: 30, maxS: 150 }); }
            },
            onDeath(c) {
              explode(c.x, c.y, 1.6); const mm = c.parent;
              if (!enemies.some(o => o.parent === mm && !o.dead && o !== c)) {
                mm.invuln = false; mm.stage = 2; mm.childMax = 0; mm.hp = mm.maxhp = 260; mm.shotT = 1; mm.t2 = 2; mm.t3 = 3;
                cancelBullets(); showBanner('THE SHARD IS BARE', 'STRIKE THE STAR', '#ffb347', 2.2);
              } else showToast('RING BREAKING', '#ffb347');
            },
            draw: drawCorSeg });
        }
        return;
      }
      e.x = 180 + Math.sin(e.t * 0.35) * (e.stage === 1 ? 30 : 55);
      e.y = 150 + Math.sin(e.t * 0.6) * 12;
      e.shotT -= dt; e.t2 -= dt; e.t3 -= dt;
      if (e.stage === 1) {
        // sunbursts through the gaps in the turning ring, each turned half a spoke from the last
        if (e.shotT <= 0) { e.shotT = 1.6; e.sk = (e.sk || 0) + 1; corSpokes(e.x, e.y, 10, e.sk * Math.PI / 10); }
        if (e.t2 <= 0) { e.t2 = 7; flare(clamp(player.y, 300, 590), { quiet: true }); }
      } else if (e.stage === 2) {
        // star shells, flares, and a wheel of sunbeams shedding seeds as it turns
        if (e.shotT <= 0) { e.shotT = 1.7; corStarShell(e.x, e.y, e.spin); }
        if (e.t2 <= 0) { e.t2 = 4.2; flare(clamp(player.y, 280, 600), { quiet: true }); }
        e.lzT = (e.lzT ?? 3) - dt;
        if (e.lzT <= 0) { e.lzT = 6.5; e.lzN = (e.lzN || 0) + 1; laserSpokes(e, e.lzN % 2 ? 4 : 6, { a: aim(e.x, e.y) + Math.PI / 4, av: (e.lzN % 4 < 2 ? 1 : -1) * 0.42, burn: 2.6, w: 4, col: '#ffb347', shed: 0.65, step: 72 }); }
      } else {
        // supernova: prominences looping out of the star, sunbursts, and sweeping beams that sow light behind them
        if (e.shotT <= 0) { e.shotT = 1.25; e.alt = (e.alt || 0) + 1; if (e.alt % 2) for (let i = 0; i < 3; i++) corProminence(e.x, e.y, e.spin + i * TAU / 3); else corSpokes(e.x, e.y, 12, e.spin); }
        if (e.t2 <= 0) {
          e.t2 = 3; e.fl3 = (e.fl3 || 0) + 1;
          if (e.fl3 % 2) flare(clamp(player.y, 260, 600), { quiet: true, warn: 1.2 });
          else { const side = player.x < e.x ? 1 : -1; laser(e, { a: Math.PI / 2 + side * 0.3, av: side * 0.45, warn: 1, burn: 2, w: 4, col: '#ffb347', sow: 0.26, step: 60 }); }
        }
        if (e.t3 <= 0) { e.t3 = 3.6; corStarShell(e.x, e.y, -e.spin); }
      }
    },
    onZero(e) {
      if (e.stage !== 2) return false;
      e.stage = 3; e.hp = e.maxhp = 220; e.shotT = 0.8; e.t2 = 1.5; e.t3 = 1;
      cancelBullets(); hazards = []; flash = Math.max(flash, 0.4); shake = Math.max(shake, 0.5);
      showBanner('SUPERNOVA', 'IT IS BURNING OUT', '#fff0b0', 2.2);
      return true;
    },
    onDeath(e) {
      for (const o of enemies) if (o !== e && !o.dead) { o.dead = true; explode(o.x, o.y, o.big ? 1.4 : 0.8); }
      hazards = []; flash = Math.max(flash, 0.8);
      bigBlast(e.x, e.y, 46, 16); cancelBullets(); bossRef = null;
      startVictory(e);
    },
    draw: drawCorona });
  bossRef = m;
  bossIntro(m, 'STAGE 3 GUARDIAN', 'A star the hive is eating', '#ffb347');
}

// ---------- Stage 3 timeline ----------
const TL3 = [
  [1.0, () => showBanner('STAGE 3', 'THE CORONA', '#ffb347', 2.6)],
  [2.8, () => mothLine(3, 100)],
  [5.0, () => mineField(5)],
  [7.5, () => { droneWave('left', 5); moth(270, { ty: 150 }); }],
  [10, () => { showBanner('FLARE', 'BANDS OF FIRE SWEEP THE SCREEN. MOVE OUT OF THEM', '#ffb347', 2.6); }],
  [11.5, () => flare(470)],
  [14, () => { mothLine(4, 120); mineField(3); later(1.5, () => tank(100, { tx: 120 })); }],
  [17.5, () => { showBanner('WEAVERS', 'KILL EITHER ONE TO CUT THE THREAD', '#ffd27a', 2.4); weaverPair('bar', 180); }],
  // Dec 1 (Pat, one graft twist per stage): scorch shots. The ember rose, the cinder curtain and the sunspots
  [21.5, () => { showBanner('SCORCH', 'WHITE-HOT SHOTS SET A PLATE BURNING. RELEASE IT FOR DOUBLE', '#ffe2a0', 2.6); emberRose(180, 110); }],
  [24.5, () => { flare(380); weaverPair('spin', 180, { r: 60 }); }],
  [28, () => { sower(180, { ty: 120 }); mothLine(2, 170); lancer(70, { mode: 'aim' }); tank(285, { tx: 260 }); }],
  [31.5, () => { mineField(6); flare(520, { dir: 1 }); weaverPair('spin', 180, { r: 50, av: -1.2 }); }],
  [35, () => { weaverPair('bar', 150, { w: 100 }); weaverPair('bar', 210, { w: 60, vy: 44 }); }],
  [39, () => { husk(90); husk(270); moth(180, { ty: 90 }); later(2, () => tank(180)); }],
  [43, () => { flare(300); later(1.8, () => flare(500)); mineField(4); later(2.5, () => weaverPair('bar', 180, { w: 90, vy: 40 })); }],
  // Dec 2 (Pat: gold beams in other stages too): the first spoke lancer is a gold wheel here
  [47, () => { lancer(180, { mode: 'sapwheel', ty: 140, life: 7.8, hp: 36 }); mothLine(2, 110); }],
  [51, () => startLoom()],
  // v54 (Pat picked them from GRAFT Previews): the second sweep re-paced round the six crafted Corona patterns
  // (11c4-corona-patterns.js). No more dead air after the Loom, and weaver pairs down from thirteen to six.
  [53, () => fuseChain(false)],
  [56, () => { weaverPair('spin', 110, { r: 55, av: 1.4 }); weaverPair('spin', 250, { r: 55, av: -1.4 }); }],
  // v46 (Pat): Stage 3 runs a minute longer, a second sweep through the corona before the old run-up to the boss
  [60.5, () => { mothLine(3, 120); mineField(4); }],
  [64, () => burnWake()],
  // Dec 3 (Pat): enemies through the flares of the burn wake, not just the flares on their own; the flares burn them too
  [66, () => droneWave('right', 6)],
  [69, () => { tank(90, { tx: 110 }); tank(270, { tx: 250 }); mothLine(2, 150); }],
  [71.5, () => { droneWave('left', 5); mothLine(3, 120); }],
  [74.5, () => cinderCurtain(5)],
  [77, () => sower(180, { ty: 110 })],
  [80.5, () => mortarBloom()],
  [85.5, () => { husk(180); mothLine(2, 100); }],
  [89.5, () => fuseChain(true)],
  [92.5, () => { sunLancer(180, { life: 7.5 }); later(3, () => flare(330, { dir: -1 })); }],
  [99.5, () => shuttleBraid()],
  [103, () => { sunspot(110, 120); later(1.6, () => sunspot(250, 150)); }],
  [108, () => sunflowerPair()],
  [111.5, () => burnScar()],   // Dec 4 (Pat: fill the thin stretches): the lone flare here became a flare puzzle
  [115, () => { lancer(90, { mode: 'sweep', ty: 110 }); later(1.8, () => lancer(270, { mode: 'fan' })); later(3.2, () => mineField(5)); }],   // Dec 3: the fan comes in after the pincer, so they fire by turns, and the mines after its first close
  [120, () => { husk(90); husk(270); droneWave('left', 6); }],
  [123.5, () => { weaverPair('bar', 180, { w: 110, vy: 30 }); mothLine(3, 150); }],
  [127, () => { mothLine(4, 110); flare(480); later(1.5, () => weaverPair('bar', 180, { w: 100 })); }],
  [130.5, () => mortarBloom()],
  [134, () => needlerSquad(5)],
  [137, () => { flare(350, { dir: 1 }); later(1.2, () => flare(520, { dir: -1, quiet: true })); mothLine(3, 140); }],
  [140.5, () => { lancer(90, { mode: 'spokes', n: 4, ty: 120, life: 8 }); mineField(4); later(2.5, () => lancer(270, { mode: 'spokes', n: 3, ty: 170, life: 5 })); }],
  [146, () => { weaverPair('spin', 180, { r: 80, av: 0.9 }); moth(70, { ty: 100 }); moth(290, { ty: 100 }); }],   // Dec 3: a beat later, so the spinning weavers don't land on the spokes
  [147.5, () => { sunflowerPair({ atA: [1.5], atB: [3.4], life: 6 }); mineField(4); }],
  [154, () => { showNamePlate('THE HELIOSTAT', 'GUARDIAN', 'A SUN SHIP IS DESCENDING', '#ffb347', 2.8); sfx.alarm(); }],
  [157, () => startHeliostat()],
];
// Stage 3 v2 (Pat, Dec 11): a playable copy of the Corona for the v2 remix. TL3 is untouched; this differs
// only in the banner and one moth-line fill at 95s (the sweep's quiet stretch, 92.5-99.5s). It runs only
// when stageV2 is on, set from the 'v2' practice pick.
const TL3V2 = TL3.map(([t, fn]) => t === 1.0 ? [1.0, () => showBanner('STAGE 3 v2', 'THE CORONA', '#ffb347', 2.6)] : [t, fn]);
TL3V2.splice(TL3V2.findIndex(([t]) => t === 99.5), 0, [95, () => mothLine(3, 130)]);

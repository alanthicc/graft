// ---------- v54: Stage 3's crafted patterns (Pat picked all six from GRAFT Previews) ----------
// Each one is built round a Stage 3 enemy and reads as a shape you can learn: a sunflower that forms and blooms,
// a fuse running through a mine lattice, a burning loom thread that braids then spins, a lancer's spokes wrapped in
// corkscrews, tank shells that burst into flowers, and a flare that burns a clean wake through a curtain of seeds.
// Gold sun seeds (tint 'py') sit beside the pink ones; both graft. Red thorns only where thorns are on.
const S3_GOLD = 'py';
const GOLDEN_A = Math.PI * (3 - Math.sqrt(5));
function s3k() { return MODE.bspd * heatSpd(); }

// 1. SUNFLOWER: a moth throws seeds out at the golden angle and they brake to a halt in the shape of a sunflower
// head (a pink disc ringed with gold, red thorns strung along two of its spiral arms), hold for a breath, then the
// whole flower blooms outward, turning a little as it opens. o.at: the moments (s after it arrives) it blooms.
function sunMoth(x, o) {
  o = o || {};
  return spawn({ type: 'moth', x, x0: x, y: -24, ty: o.ty || 140, hp: 14, score: 500, shotT: 9, life: o.life || 10, at: o.at || [1.5, 5.9], did: 0, dir: o.dir || 1, boxes: [[0, 0, 12], [-14, -4, 8], [14, -4, 8]],
    update(e, dt) {
      e.t += dt;
      if (e.t < e.life) e.y += (e.ty - e.y) * Math.min(1, dt * 1.6);
      else { e.y -= 90 * dt; if (e.y < -50) e.gone = true; return; }
      if (e.did < e.at.length && e.t >= e.at[e.did]) { e.did++; e.dir = -e.dir; e.shotT = 0.2; sunBloom(e); }
      e.shotT -= dt;
    }, draw: drawMoth });
}
function sunBloom(e) {
  const N = 104, rot = e.t * 1.7, cx = e.x, cy = e.y + 4, dir = e.dir, ts = 0.55, hold = 1.6;
  sfx.sowerOpen && sfx.sowerOpen(cx);
  for (let n = 1; n <= N; n++) later(n * 0.009, () => {
    if (e.dead || e.gone) return;
    const k = s3k(), th = rot + n * GOLDEN_A * dir, r = 6.8 * Math.sqrt(n), red = (n % 13 === 0 || n % 13 === 7) && n > 24 && thornsOn();
    const v0 = 2 * r / ts, dec = 2 * r / (ts * ts);
    eshotX(cx, cy, th, v0, Object.assign({ acc: -dec * k * k, minS: 0, maxS: 999, goT: hold - n * 0.009, goA: th + 0.35 * dir, goAcc: 120 * k, goMax: (16 + r * 1.15) * k }, red ? {} : { look: 0, tint: n < 36 ? '' : S3_GOLD }), red);
  });
}
// two moths, blooming in turn and turning opposite ways, so the second flower opens through the first
function sunflowerPair(o) {
  o = o || {};
  sunMoth(105, { ty: 130, at: o.atA || [1.5, 5.9], dir: 1, life: o.life });
  sunMoth(255, { ty: 200, at: o.atB || [3.7, 8.1], dir: 1, life: o.life });
}

// 2. FUSE CHAIN: a lattice of spore mines drifts in, then one corner mine goes off and the fuse runs through the
// rest, neighbour to neighbour. Each bursts into a star of beads turned half a step from the last, gold then pink,
// so the stars knit into a diamond mesh that rolls across behind the fuse; the last ones in the chain throw thorns.
function fuseChain(fromRight, lightAt) {
  const ms = [], t0 = lightAt ?? 2.4;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const x = 50 + c * 84 + (r % 2) * 42; if (x > W - 20) continue;
    ms.push({ r, x, ty: 60 + r * 60 });
  }
  const start = fromRight ? ms.filter(m => m.r === 0).reduce((a, b) => (b.x > a.x ? b : a)) : ms[0];
  start.depth = 0; const q = [start];
  while (q.length) { const m = q.shift(); for (const o of ms) if (o.depth === undefined && Math.hypot(o.x - m.x, o.ty - m.ty) < 90) { o.depth = m.depth + 1; q.push(o); } }
  const max = Math.max(...ms.map(m => m.depth));
  const ents = [];
  for (const m of ms) ents.push(spawn({ type: 'mine', x: m.x, y: -30 - (2 - m.r) * 60, ty: m.ty, hp: 6, score: 200, fuse: t0 + m.depth * 0.32, spin: m.depth * 0.5, depth: m.depth, last: m.depth === max, boxes: [[0, 0, 11]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 1.4; e.y += (e.ty - e.y) * Math.min(1, dt * 1.6); e.ty += 7 * dt;
      // v2: in the half-second before it blows, the next mine in the chain flares bright
      if (stageV2 && e.fuse - e.t < 0.5 && e.fuse - e.t > 0 && Math.random() < dt * 24) spark(e.x, e.y, 1, '#fff2d0', 30);
      if (e.t >= e.fuse) { damage(e, 99); return; }
      if (e.y > H + 20) e.gone = true;
    },
    onDeath(e) {
      const r0 = (e.depth % 2) * Math.PI / 8, tint = e.depth % 2 ? '' : S3_GOLD, red = e.last && thornsOn();
      for (let i = 0; i < 8; i++) eshotX(e.x, e.y, r0 + i * TAU / 8, 56, red ? null : { look: 0, tint }, red);
      sfx.bloom && sfx.bloom();
    },
    draw: drawMine }));
  // v2: a spark visibly travels the chain, arriving at each mine just before it blows, so the fuse's path
  // can be read instead of remembered
  if (stageV2) for (const ent of ents) later(Math.max(0.05, ent.fuse - 0.12), () => { if (!ent.dead && !ent.gone) spark(ent.x, ent.y, 6, '#fff2d0', 140); });
}

// 3. SHUTTLE BRAID: two weavers stretch a burning thread across the sky. Sparks run along it like shuttles on a
// loom, one each way, dropping seeds as they go, so the weft falls as two crossing waves that braid into a chain of
// eye-shaped pockets. Then the weavers draw in and spin, and the thread sheds two spiral arms. The thread burns.
function shuttleBraid(o) {
  o = o || {};
  const c = { cx: o.x || 180, y: -20, ty: o.ty || 150, half: 150, ang: 0, w: 0, t: 0, ft: 0, n: 0, stamp: -1, life: o.life || 10.5 };
  const step = (dt) => {
    c.t += dt;
    if (c.t < c.life) c.y += (c.ty - c.y) * Math.min(1, dt * 1.6); else c.y -= 80 * dt;
    const st = clamp((c.t - 5.4) / 0.8, 0, 1); c.half = 150 - 80 * st; c.spin = st > 0;
    if (c.spin) { c.w += (1.7 - c.w) * Math.min(1, dt * 1.5); c.ang += c.w * dt; }
  };
  const ends = () => { const ca = Math.cos(c.ang), sa = Math.sin(c.ang); return [[c.cx - ca * c.half, c.y - sa * c.half], [c.cx + ca * c.half, c.y + sa * c.half]]; };
  const make = (side) => spawn({ type: 'weaver', x: c.cx + side * 150, y: -20, side, hp: 14, score: 500, shotT: side < 0 ? 1.6 : 2.5, boxes: [[0, 0, 9]],
    update(e, dt) {
      e.t += dt; const P = e.pair, alone = !P || P.dead || P.gone;
      if (side < 0 || alone) step(dt);
      const [A, B] = ends(), me = side < 0 ? A : B; e.x = me[0]; e.y = me[1];
      if (e.y < -60 && c.t > c.life) { e.gone = true; return; }
      const live = c.t > 1.4 && c.t < c.life - 0.4;
      // the weaving happens only while the thread is whole; the leader does it
      if (side < 0 && !alone && live) {
        c.ft -= dt;
        if (!c.spin && c.t < 5.2) {
          while (c.ft <= 0) { c.ft += 0.085; const s = Math.sin(c.t * 1.7) * 0.92; for (const [k, tint] of [[s, S3_GOLD], [-s, '']]) eshotX(c.cx + k * c.half, c.y + 2, Math.PI / 2, 74, { look: 0, tint }); }
        } else if (c.t > 6.2) {
          while (c.ft <= 0) { c.ft += 0.075; c.n++; const red = c.n % 9 === 0 && thornsOn();
            for (const [p, back, tint] of [[A, true, S3_GOLD], [B, false, '']]) eshotX(p[0], p[1], c.ang + (back ? Math.PI : 0) + 0.9, 82, red ? null : { look: 0, tint }, red); }
        }
      }
      if (side < 0 && !alone && c.t > 1.2) { if (beamHits(A[0], A[1], B[0], B[1], 2.5)) playerHit(); else heatSkim(c.sk || (c.sk = { w: 2.5 }), A[0], A[1], B[0], B[1], dt); }   // Dec 12: heats plates like a heat shot
      e.shotT -= dt;
      if (live && e.shotT <= 0 && thornsOn()) { e.shotT = 1.9; const a = aim(e.x, e.y); eshot(e.x, e.y, a, 150, true); later(0.08, () => { if (!e.dead) eshot(e.x, e.y, a, 150, true); }); }
    }, draw: drawShuttleWeaver });
  const a = make(-1), b = make(1); a.pair = b; b.pair = a; a.braid = c;
  return a;
}
function drawShuttleWeaver(e) {
  drawWeaver(e);
  const c = e.braid, P = e.pair;
  if (!c || !P || P.dead || P.gone || c.spin || c.t < 1.2 || c.t > 5.3 || !PIX) return;
  const s = Math.sin(c.t * 1.7) * 0.92;
  ctx.globalCompositeOperation = 'lighter';
  // v2: the shuttle sparks are brighter, with a hot core, so the player reads "seeds are about to fall here"
  for (const k of [s, -s]) { pxGlow(c.cx + k * c.half, c.y, stageV2 ? 14 : 9, 'rgba(255,230,170,0.9)'); if (stageV2) pxGlow(c.cx + k * c.half, c.y, 5, 'rgba(255,255,240,0.95)'); }
  ctx.globalCompositeOperation = 'source-over';
}

// 4. SUN SPOKES: a lancer hangs and turns, firing three laser spokes that warn, burn and go dark in a steady beat.
// Down every spoke runs a corkscrew, a gold strand and a pink strand twisting round each other and round the beam.
function sunLancer(x, o) {
  o = o || {};
  return spawn({ type: 'lancer', x, y: -20, ty: o.ty || 120, hp: o.hp || 30, score: 1200, ang: Math.PI / 2 - Math.PI / 3, life: o.life || 8, beamT: 1.4, ft: 0, rt: 2.4, spk: [], boxes: [[0, 0, 11]],
    update(e, dt) {
      e.t += dt;
      if (e.t < e.life) e.y += (e.ty - e.y) * Math.min(1, dt * 1.8);
      else { e.y -= 80 * dt; if (e.y < -40) e.gone = true; e.spk = []; return; }
      e.ang += 0.3 * dt;
      e.spk = e.spk.filter(h => !h.dead);
      e.spk.forEach((h, i) => { h.a = e.ang + i * TAU / 3; });
      if (e.t < 1.4 || e.t > e.life - 0.6) return;
      e.beamT -= dt;
      if (e.beamT <= 0 && e.t < e.life - 2.2) { e.beamT = 3.1; e.charge = 1; e.spk = []; for (let i = 0; i < 3; i++) e.spk.push(laser(e, { a: e.ang + i * TAU / 3, av: 0, warn: 1, burn: 1, w: 3, col: '#ffb347', quiet: i > 0 })); }
      e.ft -= dt;
      while (e.ft <= 0) {
        e.ft += 0.15; const sp = 84 * s3k();
        for (let i = 0; i < 3; i++) { const a = e.ang + i * TAU / 3; for (const [ph, tint] of [[0, S3_GOLD], [Math.PI, '']]) eshotX(e.x, e.y, a, 84, { look: 0, tint, hx: { ox: e.x, oy: e.y, a, ph, d: 0, sp } }); }
      }
      e.rt -= dt;
      if (e.rt <= 0 && thornsOn()) { e.rt = 3.1; const c = aim(e.x, e.y); for (let j = -2; j <= 2; j++) eshot(e.x, e.y + 8, c + j * 0.16, 120, true); }
      e.charge = Math.max(0, (e.charge || 0) - dt);
    }, draw: drawLancer });
}

// 5. MORTAR BLOOM: three tanks roll up the scorched ground and lob shells that climb out of the haze and burst in
// the air like flowers, six gold petals round a slower pink centre. Each volley lands in a shape (a chevron, then a
// row) and the middle tank's last shell bursts where you are, with a red thorn at the tip of every petal.
function mortarBloom() {
  const T3 = [70, 180, 290].map(x => tank(x, { delay: 999, first: 1e9 }));
  const V = [[[0, 70, 250], [1, 180, 320], [2, 290, 250]], [[0, 90, 330], [2, 270, 330], [1, 180, 280]], [[0, 70, 290], [2, 290, 290], [1, 'aim']], [[2, 240, 240], [0, 120, 240], [1, 'aim']]];
  V.forEach((vol, v) => vol.forEach(([ti, tx, ty], i) => later(1.6 + v * 2.3 + i * 0.3, () => {
    const tk = T3[ti]; if (!tk || tk.dead || tk.gone || tk.y < -10 || tk.y > H - 20) return;
    const aimIt = tx === 'aim';
    mortarShell(tk, aimIt ? player.x : tx, aimIt ? player.y - 10 : ty, aimIt);
  })));
}
const MORTAR_RISE = 1.05;
function mortarShell(e, tx, ty, red) {
  e.gunA = Math.atan2(ty - e.y, tx - e.x);
  const [mx, my] = tankMuzzle(e);
  e.recoil = 1; sfx.tankGun(e.x);
  parts.push({ x: mx, y: my, vx: 0, vy: 0, life: 0.14, max: 0.14, size: 10, kind: 'muzzle', color: '#ffd28a' });
  hazards.push({ t: 0, sx: mx, sy: my, tx, ty, red, trail: [],
    update(h, dt) {
      const u = Math.min(1, h.t / MORTAR_RISE);
      h.x = h.sx + (h.tx - h.sx) * u; h.y = h.sy + (h.ty - h.sy) * u - Math.sin(u * Math.PI) * 40;
      if (Math.random() < dt * 40) h.trail.push({ x: h.x, y: h.y, life: 0, max: rand(0.25, 0.4) });
      for (const q of h.trail) q.life += dt;
      h.trail = h.trail.filter(q => q.life < q.max);
      if (h.t >= MORTAR_RISE) { h.dead = true; if (state === 'play' && player.alive) mortarFlower(h.tx, h.ty, h.red); }
    },
    draw(h) {
      if (!PIX || h.x === undefined) return;
      const u = Math.min(1, h.t / MORTAR_RISE), g = Math.pow(u, 1.4);
      // v2: the aimed flower's target ring closes a beat earlier, so it reads as "coming for you" sooner
      const uu = (stageV2 && h.red) ? Math.min(1, u * 1.4) : u;
      ctx.fillStyle = '#b8a89c';
      for (const q of h.trail) { ctx.globalAlpha = 0.5 * (1 - q.life / q.max); pxDisc(q.x, q.y, 1.2 + q.life * 5); }
      // where it will burst: a shadow that swells, ringed by sparks closing in
      ctx.globalAlpha = 0.35 + 0.3 * uu; ctx.fillStyle = '#050203'; pxDisc(h.tx, h.ty, 2 + 7 * uu);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 + 0.5 * uu; ctx.fillStyle = h.red ? '#ff5d6c' : '#ffc060';
      const rr = 18 - 10 * uu; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + uu * 2; pxDisc(h.tx + Math.cos(a) * rr, h.ty + Math.sin(a) * rr, 1); }
      ctx.globalCompositeOperation = 'source-over';
      // the shell: small and dark near the ground, swelling and heating as it climbs
      const R = 1.2 + 3.2 * g;
      ctx.globalAlpha = 1; ctx.fillStyle = u < 0.5 ? '#2a1418' : '#5a3020'; pxDisc(h.x, h.y, R + 0.8);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.2 + 0.8 * g; ctx.fillStyle = '#ffb860'; pxDisc(h.x, h.y, R * 0.75);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    } });
}
function mortarFlower(x, y, red) {
  const r0 = red ? aim(x, y) + Math.PI / 6 : -Math.PI / 2, th = red && thornsOn();
  for (let p = 0; p < 6; p++) {
    const a = r0 + p * TAU / 6;
    for (const [da, sp] of [[0, 72], [-0.11, 64], [0.11, 64], [-0.2, 52], [0.2, 52]]) { const tip = th && da === 0; eshotX(x, y, a + da, sp, tip ? null : { look: 0, tint: S3_GOLD }, tip); }
    eshotX(x, y, a + Math.PI / 6, 36, { look: 0 });
  }
  explode(x, y, 0.6); sfx.boom && sfx.boom(false, x);
}

// 6. BURN WAKE: two moths lay down a thick falling curtain of seeds, and three flares burn across it. The burnt
// strip is clean and the curtain keeps falling into it, so the clean pocket drifts down: slip in and ride it.
function rainMoth(x, o) {
  o = o || {};
  return spawn({ type: 'moth', x, x0: x, y: -24, ty: o.ty || 90, hp: 16, score: 500, shotT: o.shot || 0.4, life: o.life || 9, n: 0, tint: o.tint ?? '', boxes: [[0, 0, 12], [-14, -4, 8], [14, -4, 8]],
    update(e, dt) {
      e.t += dt;
      if (e.t < e.life) { e.y += (e.ty - e.y) * Math.min(1, dt * 1.8); e.x = e.x0 + Math.sin(e.t * 0.7) * 22; }
      else { e.y -= 90 * dt; if (e.y < -50) e.gone = true; return; }
      e.shotT -= dt;
      if (e.t > 1.2 && e.shotT <= 0) {
        e.shotT = 0.3; e.n++;
        for (let j = -3; j <= 3; j++) { const red = (stageV2 ? Math.abs(j) <= 1 : j === 0) && e.n % 3 === 0 && thornsOn(); eshotX(e.x + j * 5, e.y + 6, Math.PI / 2 + j * 0.2, 70 + Math.abs(j) * 2, red ? null : { look: 0, tint: e.tint }, red); }   // v2: the red is a visible column of three, not one bullet hiding in the rain
      }
    }, draw: drawMoth });
}
function burnWake() {
  rainMoth(100, { ty: 80, tint: S3_GOLD, shot: 0.4 }); rainMoth(260, { ty: 100, shot: 0.56 });
  later(2.6, () => flare(330, { dir: 1 })); later(5.6, () => flare(250, { dir: -1, quiet: true })); later(8.4, () => flare(400, { dir: 1, quiet: true }));
}

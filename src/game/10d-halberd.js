// ---------- HALBERD (v36), the Stage 1 mid-boss, in place of the Pollen Gate ----------
// A heavy gunship that comes down nose first: a lance cannon down its nose, crescent axe-blade wings, and two gun pods
// hung on the blade roots, each a part of its own.
//  phase 1, the pods: the left pod is a flak mortar whose shells brake, then burst into a ring of diamonds with a gap
//    turned toward you. The right pod's gatling turns on its pivot and hoses a sweeping stream of needles. Every few
//    seconds the lance locks on and fires one narrow beam down at you. The hull itself is shut and takes no damage.
//  phase 2, the bay: with both pods gone, the bay shutters slide apart over the core, which is now the target. It
//    throws fans of needles and slow hollow rings that drift down with a gap, and the lance sweeps a wide beam
//    across your half of the screen while the ship lurches from side to side.
// Positions are game units from the ship's centre (design units * 0.85, sprite drawn at HB_K).
const HB_K = ENEMY_S * BOSS_S;
const HB = { podL: [-45.9, -20.4], podR: [45.9, -20.4], gun: [45.9, -10.2], bay: [0, -19.6], nose: [0, 107], shut: 7.65, shutY: -19.6, flame: [[-14.5, -92], [0, -92], [14.5, -92]] };
function hbAt(e, p) { return [e.x + p[0], e.y + p[1]]; }
// a flak shell from the mortar: brakes to a stop, then bursts into a ring of diamonds with one gap facing you
function hbFlak(x, y, a, n, spd) {
  const b = eshotX(x, y, a, spd || 160, { acc: -180, minS: 12, pop: 0.85, onPop: (s) => {
    const off = gapOn(s.x, s.y, n);
    for (let i = 1; i < n; i++) eshotX(s.x, s.y, off + i * TAU / n, 80, { look: 3 });
    spark(s.x, s.y, 5, '#ffd27a', 70);
  } });
  if (b) { b.look = 2; b.r = 5; }
  return b;
}
// the slow hollow ring from the core: a wide circle drifting down with a gap toward you
function hbRing(x, y, n, spd) { const off = gapOn(x, y, n); for (let i = 1; i < n; i++) eshotX(x, y, off + i * TAU / n, spd, { look: 4 }); }
// the lance: one narrow beam that locks on during its warm-up (phase 1), or a wide sweep across your half (phase 2)
function hbLance(e, sweep) {
  if (!sweep) { laser(e, { ox: HB.nose[0], oy: HB.nose[1], warn: 1.05, burn: 0.55, w: 4, col: '#ffb347' }); return; }
  const side = player.x < e.x ? -1 : 1;
  laser(e, { ox: HB.nose[0], oy: HB.nose[1], a: Math.PI / 2 - side * 0.72, av: side * 0.55, warn: 1.1, burn: 1.6, w: 5, col: '#ffb347' });
}
function startMidboss() {
  holdTimeline = true;
  showBanner('WARNING', 'A HEAVY GUNSHIP IS CLOSING', '#ff6b7e', 2.4); sfx.alarm();
  later(2.2, startHalberd);
}
function startHalberd() {
  const h = spawn({ type: 'halberd', name: 'HALBERD', x: 180, y: -130, hp: 0, maxhp: 0, invuln: true, armor: true, boss: true, big: true, score: 9000, phase: 'enter', stage: 1, life: 0, childMax: 2 * 75,
    lanceT: 3.2, fanT: 1.4, ringT: 2.2, open: 0, sway: 0,
    // the hull takes hits only on the opened bay (phase 2); the nose and blades just block your shots in phase 1
    boxes: [[0, -19.6 / HB_K, 16 / HB_K], [0, 30 / HB_K, 18 / HB_K]],
    update(e, dt) {
      e.t += dt;
      if (e.phase === 'enter') { e.y += (150 - e.y) * Math.min(1, dt * 1.3); if (e.y > 142) { e.phase = 'fight'; e.t = 0; } return; }
      if (e.phase === 'leave') { e.y -= 75 * dt; if (e.y < -140) { e.gone = true; for (const o of enemies) if (o.parent === e) o.gone = true; bossRef = null; holdTimeline = false; showToast('THE GUNSHIP PULLED BACK', '#7f9c94'); } return; }
      e.life += dt;
      e.sway += dt * (e.stage === 2 ? 0.75 : 0.42);
      e.x = 180 + Math.sin(e.sway) * (e.stage === 2 ? 62 : 38);
      e.y = 150 + Math.sin(e.t * 0.8) * 6;
      e.lanceT -= dt;
      if (e.stage === 1) {
        if (e.lanceT <= 0) { e.lanceT = 5.4; hbLance(e, false); }
        // a pod that has been shot off leaves its socket, which coughs short aimed bursts of diamonds
        for (const [ref, p] of [[e.flakRef, HB.podL], [e.gatRef, HB.podR]]) {
          if (ref && !ref.dead) continue;
          const key = p === HB.podL ? 'stubL' : 'stubR';
          e[key] = (e[key] ?? 1.2) - dt;
          if (e[key] <= 0) { e[key] = 1.7; const [x, y] = hbAt(e, p), c = aim(x, y); for (const k of [-1, 0, 1]) eshotX(x, y, c + k * 0.12, 150, { look: 3 }); }
        }
      } else {
        e.open = Math.min(1, e.open + dt / 0.8);
        if (e.lanceT <= 0) { e.lanceT = 6; hbLance(e, true); }
        e.fanT -= dt;
        if (e.fanT <= 0) { e.fanT = 1.35; const [x, y] = hbAt(e, HB.bay), c = aim(x, y + 14); for (let k = -3; k <= 3; k++) eshotX(x, y + 14, c + k * 0.15, 175 - Math.abs(k) * 8, { look: 5 }); }
        e.ringT -= dt;
        if (e.ringT <= 0) { e.ringT = 2.6; const [x, y] = hbAt(e, HB.bay); hbRing(x, y, 15, 58); }
      }
      if (e.life > 60) { e.phase = 'leave'; for (const z of hazards) if (z.src === e) z.dead = true; }
    },
    // the last push: a ring of flak shells thrown out of the open bay
    rageFire(e) { const [x, y] = hbAt(e, HB.bay); for (let i = 0; i < 6; i++) hbFlak(x, y, (e.rageRot || 0) + i * TAU / 6, 7, 130); },
    onDeath(e) {
      for (const o of enemies) if (o.parent === e && !o.dead) { o.dead = true; explode(o.x, o.y, 1.2); }
      for (const z of hazards) if (z.src === e) z.dead = true;
      bigBlast(e.x, e.y, 36, 9); cancelBullets(); bossRef = null;
      later(1.5, () => { holdTimeline = false; showBanner('HALBERD DOWN', '', '#ffb347', 2); });
    },
    draw: drawHalberd });
  const podGone = () => {
    if (h.dead) return;
    if (enemies.some(o => o.parent === h && !o.dead)) return;
    // both pods are gone: the bay opens and the core is the target
    h.stage = 2; h.invuln = false; h.childMax = 0; h.hp = h.maxhp = 240; h.armor = false; h.lanceT = 2.4; h.fanT = 1; h.ringT = 1.8;
    for (const z of hazards) if (z.src === h) z.dead = true;
    cancelBullets(); shake = Math.max(shake, 0.4); sfx.alarm();
    showBanner('PHASE 2', 'THE BAY IS OPEN', '#ff6b7e', 2);
  };
  // the flak pod, left: lobs a shell every so often, alternating either side of you
  h.flakRef = spawn({ type: 'hb_flak', part: true, bigPart: true, parent: h, x: h.x, y: h.y, hp: 75, score: 4000, flakT: 1.6, flakN: 0, kick: 0, boxes: [[0, 0, 18 / HB_K]],
    update(n, dt) {
      const c = n.parent; n.t += dt; n.kick = Math.max(0, n.kick - dt * 4);
      n.x = c.x + HB.podL[0]; n.y = c.y + HB.podL[1];
      if (c.phase !== 'fight') return;
      n.flakT -= dt;
      if (n.flakT <= 0) { n.flakT = enemies.some(o => o.parent === c && o !== n && !o.dead) ? 1.7 : 1.15; n.flakN++; const a = aim(n.x, n.y) + (n.flakN % 2 ? 0.3 : -0.3); hbFlak(n.x, n.y + 14, a, 10); n.kick = 1; sfx.thump && sfx.thump(); }
    },
    onDeath(n) { bigBlast(n.x, n.y, 12, 4); showToast('THE FLAK POD IS DOWN', '#ffd79a'); podGone(); },
    draw: drawHbFlak });
  // the gatling pod, right: the gun turns on its pivot, then hoses a needle stream that sweeps across you
  h.gatRef = spawn({ type: 'hb_gpod', part: true, bigPart: true, parent: h, x: h.x, y: h.y, hp: 75, score: 4000, hoseT: 1.4, hoseOn: 0, hoseS: 0, hoseK: 0, gunA: Math.PI / 2, spinA: 0, boxes: [[0, 0, 18 / HB_K]],
    update(n, dt) {
      const c = n.parent; n.t += dt;
      n.x = c.x + HB.podR[0]; n.y = c.y + HB.podR[1];
      if (c.phase !== 'fight') return;
      const gx = c.x + HB.gun[0], gy = c.y + HB.gun[1], alone = !enemies.some(o => o.parent === c && o !== n && !o.dead);
      n.hoseT -= dt;
      if (n.hoseT <= 0) { n.hoseOn = n.hoseOn > 0 ? 0 : (alone ? 2.8 : 2.2); n.hoseT = n.hoseOn > 0 ? n.hoseOn : 1.2; n.hoseA = aim(gx, gy); n.hoseS = 0; }
      if (n.hoseOn > 0) {
        n.hoseS += dt; n.hoseK -= dt; n.spinA += dt * 30;
        n.gunA = n.hoseA + Math.sin(n.hoseS * 2.4) * 0.6;
        if (n.hoseK <= 0) { n.hoseK = alone ? 0.05 : 0.065; const a = n.gunA; eshotX(gx + Math.cos(a) * 26, gy + Math.sin(a) * 26, a, 185, { look: 5 }); }
      } else { n.spinA += dt * 4; n.gunA = lerpAng(n.gunA, aim(gx, gy), Math.min(1, dt * 4)); }
    },
    onDeath(n) { bigBlast(n.x, n.y, 12, 4); showToast('THE GATLING IS DOWN', '#ffd79a'); podGone(); },
    draw: drawHbGat });
  bossRef = h;
}
// ---------- drawing ----------
function sprFlipX(k, x, y) { ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1); ctx.translate(-x, -y); spr(k, x, y, 1, 0); ctx.restore(); }
function drawHalberd(e) {
  if (!artOk('st_hb_hull')) { ctx.fillStyle = '#7d8ba8'; ctx.beginPath(); ctx.arc(e.x, e.y, 40, 0, TAU); ctx.fill(); return true; }
  // engine flames behind the stern
  for (const f of HB.flame) glowDot(e.x + f[0], e.y + f[1] - 4, 8 + Math.sin(t * 22 + f[0]) * 1.5, 'rgba(255,170,80,0.5)');
  scaledAt(e.x, e.y, HB_K, () => {
    spr('st_hb_hull', e.x, e.y, 1, 0);
    sprGlow('st_hb_hull_glow', e.x, e.y, 1, 0, 0.45 + 0.3 * Math.sin(t * 4) + (e.rage ? 0.4 : 0));
    // the bay shutters, sliding apart in phase 2
    const o = e.open * 11, sy = e.y + HB.shutY / HB_K, sx = HB.shut / HB_K;
    spr('st_hb_shut', e.x - sx - o / HB_K, sy, 1, 0);
    sprFlipX('st_hb_shut', e.x + sx + o / HB_K, sy);
  });
  const [bx, by] = hbAt(e, HB.bay);
  heartGlow(bx, by, e.stage === 2 ? 22 * e.open + 4 : 6, e.stage === 2 ? 0.45 + 0.3 * Math.sin(t * 9) : 0.12);
  // the lance emitter charges while a beam warms up
  const z = hazards.find(q => q.src === e && q.laser);
  if (z && z.t < z.warn) { const [nx, ny] = hbAt(e, HB.nose); glowDot(nx, ny, 5 + 10 * (z.t / z.warn), 'rgba(255,190,90,0.85)'); }
  return true;
}
function drawHbFlak(n) {
  if (!artOk('st_hb_flak')) return;
  scaledAt(n.x, n.y, HB_K, () => {
    spr('st_hb_flak', n.x, n.y - n.kick * 1.2 / HB_K, 1, 0);
    sprGlow('st_hb_flak_glow', n.x, n.y, 1, 0, 0.5 + 0.5 * n.kick);
  });
}
function drawHbGat(n) {
  if (!artOk('st_hb_gpod')) return;
  const c = n.parent, gx = c.x + HB.gun[0], gy = c.y + HB.gun[1], r = n.gunA - Math.PI / 2;
  scaledAt(n.x, n.y, HB_K, () => { spr('st_hb_gpod', n.x, n.y, 1, 0); sprGlow('st_hb_gpod_glow', n.x, n.y, 1, 0, 0.5); });
  // the barrels shimmer as they spin: draw the gun with a hair of side offset that flickers
  const jit = n.hoseOn > 0 ? (Math.floor(n.spinA) % 2 ? 0.35 : -0.35) : 0;
  scaledAt(gx, gy, HB_K, () => { spr('st_hb_gun', gx + jit / HB_K, gy, 1, r + 0.0001); });
  if (n.hoseOn > 0) glowDot(gx + Math.cos(n.gunA) * 26, gy + Math.sin(n.gunA) * 26, 6 + Math.random() * 3, 'rgba(255,200,110,0.7)');
}

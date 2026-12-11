// ---------- BROODLINE (v36), the Stage 2 mid-boss, in place of the Spindle ----------
// An armoured centipede of eight carriages that winds a figure of eight down over the upper screen, its body
// following the head's path. Each carriage is shut in armour that shots glance off.
//  phase 1, the unlock wave: every few seconds a ripple runs from the head to the tail and each carriage's
//    armour leaves part in turn, showing an acid pod. An open pod can be shot out; while it is open it lobs a glob
//    of acid that arcs down toward where you are and bursts into a splash of rings. The head snaps its mandibles
//    and fires crossing needle pairs.
//  phase 2, the head: with every pod gone, the head's armour cracks and it is the target. It speeds up, sprays
//    needle fans, and the wrecked carriages drip slow acid as they pass over.
// Positions are game units; the sprites are drawn at BL_K and turned to each carriage's heading.
const BL_K = ENEMY_S * BOSS_S, BL_N = 8, BL_GAP0 = 40, BL_GAP = 29;
// the head's path: a figure of eight over the upper screen
function blPath(a) { return [180 + 122 * Math.sin(a), 230 + 92 * Math.sin(2 * a)]; }
// a point dist behind the head along its trail, and the heading there
function blTrailAt(e, dist) {
  const tr = e.trail; let d = 0;
  for (let i = tr.length - 1; i > 0; i--) {
    const [x1, y1] = tr[i], [x0, y0] = tr[i - 1], s = Math.hypot(x1 - x0, y1 - y0);
    if (d + s >= dist) { const f = (dist - d) / (s || 1); return [x1 + (x0 - x1) * f, y1 + (y0 - y1) * f, Math.atan2(y1 - y0, x1 - x0)]; }
    d += s;
  }
  const [x, y] = tr[0]; return [x, y - (dist - d), Math.PI / 2];
}
// an acid glob: thrown to land near where you are after T seconds under gravity, bursting into a splash of rings
function blGlob(x, y) {
  const T = 1.5, g = 150, tx = player.x + (Math.random() - 0.5) * 30, ty = Math.min(player.y, 600);
  const vx = (tx - x) / T, vy = (ty - y - 0.5 * g * T * T) / T;
  const b = eshotX(x, y, Math.atan2(vy, vx), Math.hypot(vx, vy), { gy: g, maxS: 320, pop: T * 0.82, onPop: (s) => {
    const off = gapOn(s.x, s.y, 8);
    for (let i = 1; i < 8; i++) eshotX(s.x, s.y, off + i * TAU / 8, 62, { look: 4, gy: 22, maxS: 120 });
    spark(s.x, s.y, 6, '#7ae8cc', 80);
  } });
  if (b) { b.look = 2; b.r = 5; }
  return b;
}
function startBroodline() {
  holdTimeline = true;
  showNamePlate('BROODLINE', 'SENTINEL', 'SOMETHING LONG IS COMING DOWN', '#ff6b7e', 2.4); sfx.alarm();
  later(2.2, () => {
    const e0 = spawn({ type: 'brood', name: 'BROODLINE', x: 180, y: -60, hp: 0, maxhp: 0, invuln: true, armor: true, boss: true, big: true, score: 9000, phase: 'enter', stage: 1, life: 0, childMax: BL_N * 24,
      pa: 0, rate: 0.62, waveT: 2.5, snapT: 1.6, fanT: 1.2, dripT: 0.8, snap: 0, rot: 0,
      trail: [], segPos: [],
      boxes: [[0, 4 / BL_K, 22 / BL_K]],
      update(e, dt) {
        e.t += dt; e.snap = Math.max(0, e.snap - dt * 3);
        if (e.phase === 'enter') {
          e.y += 120 * dt;
          if (e.y >= 230) { e.y = 230; e.phase = 'fight'; e.t = 0; }
        } else if (e.phase === 'leave') {
          e.y -= 130 * dt; e.x += (180 - e.x) * Math.min(1, dt);
        } else {
          e.life += dt; e.pa += dt * e.rate;
          [e.x, e.y] = blPath(e.pa);
        }
        // the trail the body follows
        const tr = e.trail, last = tr[tr.length - 1];
        if (!last || Math.hypot(e.x - last[0], e.y - last[1]) > 1.5) { tr.push([e.x, e.y]); if (tr.length > 600) tr.shift(); }
        if (tr.length > 1) { const a = tr[tr.length - 2]; e.rot = Math.atan2(e.y - a[1], e.x - a[0]) - Math.PI / 2; }
        for (let i = 0; i <= BL_N; i++) { const p = blTrailAt(e, BL_GAP0 + i * BL_GAP); e.segPos[i] = { x: p[0], y: p[1], r: p[2] - Math.PI / 2 }; }
        if (e.phase === 'leave') {
          const tail = e.segPos[BL_N];
          if (tail && tail.y < -60) { e.gone = true; for (const o of enemies) if (o.parent === e) o.gone = true; bossRef = null; holdTimeline = false; showToast('THE BROODLINE WITHDREW', '#7f9c94'); }
          return;
        }
        if (e.phase !== 'fight') return;
        const segs = enemies.filter(o => o.parent === e && o.type === 'bl_seg' && !o.dead);
        // v52: safety net, if every carriage is gone the head opens even if no carriage's death got here
        if (e.stage === 1 && !segs.length && e.openHead) { e.openHead(); return; }
        if (e.stage === 1) {
          // the unlock wave: each carriage opens a beat after the one in front of it
          e.waveT -= dt;
          if (e.waveT <= 0) { e.waveT = 5.0; for (const s of segs) s.openIn = 0.2 + s.i * 0.24; sfx.ping(); }
          e.snapT -= dt;
          if (e.snapT <= 0) {
            e.snapT = 2.3; e.snap = 1;
            const c = Math.cos(e.rot + Math.PI / 2), sn = Math.sin(e.rot + Math.PI / 2);
            // v50, scissors: each mandible throws a line of needles out wide that bends back in, so the two lines cross
            // in an X ahead of her and leave a diamond of space between them
            for (const sd of [-1, 1]) {
              const mx = e.x + c * 36 - sn * sd * 12, my = e.y + sn * 36 + c * sd * 12, a = aim(mx, my) - sd * 0.55;
              for (let k = 0; k < 6; k++) eshotX(mx, my, a, 120 + k * 15, { look: 5, tint: sd > 0 ? 'cy' : '', av: sd * 0.95, avT: 0.8 });
            }
          }
        } else {
          // v50, pinwheel: the open head turns out three arms of needles, one cyan, whose turn reverses each time
          // the figure of eight swings back
          e.wheelT = (e.wheelT ?? 0) - dt; e.wheel = (e.wheel || 0) + dt * 1.7 * (Math.cos(e.pa) >= 0 ? 1 : -1);
          if (e.wheelT <= 0) { e.wheelT = 0.14; for (let k = 0; k < 3; k++) eshotX(e.x, e.y, e.wheel + k * TAU / 3, 118, { look: 5, tint: k === 0 ? 'cy' : '' }); }
          e.fanT -= dt;
          if (e.fanT <= 0) { e.fanT = 2.4; const c = aim(e.x, e.y); for (let k = -3; k <= 3; k++) eshotX(e.x, e.y + 10, c + k * 0.17, 165 - Math.abs(k) * 8, { look: 5 }); }
          // v50, the trail snaps shut: tail to head, each wreck sheds an orb to either side that slows to a stop, so a
          // line of orbs hangs along the curve of her body; then every orb turns on you at the same moment
          e.dripT -= dt;
          if (e.dripT <= 0) {
            e.dripT = 4.2;
            for (let i = BL_N - 1; i >= 0; i--) later((BL_N - 1 - i) * 0.07, () => {
              const p = e.segPos[i]; if (e.dead || !p || p.y < 10 || p.y > 430) return;
              for (const sd of [0, Math.PI]) eshotX(p.x, p.y, p.r + sd, 78, { look: 2, tint: 'cy', acc: -120, minS: 0, stop: 1.1 + i * 0.07, goS: 125 });
            });
          }
        }
        if (e.life > 60) { e.phase = 'leave'; for (const s of segs) s.open = 0; }
      },
      rageFire(e) { for (let i = 0; i < 10; i++) eshotX(e.x, e.y, (e.rageRot || 0) + i * TAU / 10, 90, { look: 4 }); },
      onDeath(e) {
        for (const o of enemies) if (o.parent === e && !o.dead) o.dead = true;
        e.segPos.forEach((p, i) => later(i * 0.09, () => explode(p.x, p.y, 1.4, '#7ae8cc')));
        bigBlast(e.x, e.y, 30, 8); cancelBullets(); bossRef = null;
        later(1.5, () => { holdTimeline = false; showBanner('BROODLINE DOWN', '', '#ffb347', 2); });
      },
      draw: drawBroodline });
    const podGone = () => {
      if (e0.dead || e0.stage !== 1) return;
      // v52: only carriages count. A plate the Broodline stole from you also hangs on her as a child, and it used to
      // hold phase 2 shut after every carriage was shot out (Pat: she went unkillable until she flew away)
      if (enemies.some(o => o.parent === e0 && o.type === 'bl_seg' && !o.dead)) return;
      // every pod is gone: the head cracks open and comes for you faster
      e0.stage = 2; e0.invuln = false; e0.armor = false; e0.childMax = 0; e0.hp = e0.maxhp = 170; e0.rate = 0.95; e0.fanT = 1;
      cancelBullets(); shake = Math.max(shake, 0.4); sfx.alarm();
      showBanner('PHASE 2', 'THE HEAD IS OPEN', '#ff6b7e', 2);
    };
    e0.openHead = podGone;
    for (let i = 0; i < BL_N; i++) spawn({ type: 'bl_seg', part: true, bigPart: true, parent: e0, i, x: e0.x, y: -200, hp: 24, invuln: true, score: 1500, open: 0, openIn: 0, shut: 0, globT: 0,
      boxes: [[0, 0, 15 / BL_K]],
      update(n, dt) {
        const c = n.parent, p = c.segPos[n.i];
        if (p) { n.x = p.x; n.y = p.y; n.r = p.r; }
        if (n.openIn > 0) { n.openIn -= dt; if (n.openIn <= 0) { n.open = 3.8; n.globT = 0.45; } }
        if (n.open > 0) {
          n.open -= dt; n.invuln = false;
          n.globT -= dt;
          if (n.globT <= 0 && n.y > 20 && n.y < 420) {
            n.globT = 99;
            // v50, the wake: odd carriages throw a glob; even ones fire a short ladder out of both flanks, so as the
            // unlock wave runs down her body the ladders trace its curve, cyan and red by turns
            if (n.i % 2) blGlob(n.x, n.y);
            else for (const sd of [0, Math.PI]) rod(n.x, n.y, n.r + sd, 4, 52, 100, false, { look: 0, tint: n.i % 4 ? 'cy' : '' });
          }
          n.shut = Math.min(1, n.shut + dt * 6);
        } else { n.invuln = true; n.shut = Math.max(0, n.shut - dt * 6); }
      },
      // a shot-out pod leaves a wreck that stays in the body (drawn by the head)
      onDeath(n) { spark(n.x, n.y, 10, '#7ae8cc', 120); podGone(); },
      draw() {} });
    bossRef = e0;
  });
}
// ---------- drawing ----------
function blSpr(k, x, y, r, flip) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(flip ? -BL_K : BL_K, BL_K); spr(k, 0, 0, 1, 0.0001); ctx.restore();
}
function drawBroodline(e) {
  if (!artOk('st_bl_head')) { ctx.fillStyle = '#7d9ab0'; for (const p of e.segPos) { ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, TAU); ctx.fill(); } ctx.beginPath(); ctx.arc(e.x, e.y, 20, 0, TAU); ctx.fill(); return true; }
  const segs = []; for (const o of enemies) if (o.parent === e && o.type === 'bl_seg' && !o.dead) segs[o.i] = o;
  // tail first, then the carriages back to front, so the head sits on top
  // Dec 7 (Gemini v2): the tail turns about its neck, set just behind the last carriage
  const tp = e.segPos[BL_N], tq = e.segPos[BL_N - 1];
  if (tp && tq) blSpr('st_bl_tail', tq.x + (tp.x - tq.x) * 0.6, tq.y + (tp.y - tq.y) * 0.6, tp.r);
  for (let i = BL_N - 1; i >= 0; i--) {
    const p = e.segPos[i]; if (!p) continue;
    const s = segs[i];
    // the legs paddle in a wave down the body
    for (const sd of [-1, 1]) {
      const sw = Math.sin(e.t * 9 - i * 0.9 + (sd > 0 ? 0 : Math.PI)) * 0.35;
      const c = Math.cos(p.r), sn = Math.sin(p.r), hx = p.x + c * sd * 19, hy = p.y + sn * sd * 19;   // Dec 7: the hip ball sits under the carriage's rim
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(p.r + sd * sw); ctx.scale(sd * BL_K, BL_K); spr('st_bl_leg', 0, 0, 1, 0.0001); ctx.restore();
    }
    const k = !s ? 'st_bl_wreck' : s.shut > 0.5 ? 'st_bl_open' : 'st_bl_seg';
    blSpr(k, p.x, p.y, p.r);
    if (s && s.shut > 0.5) glowDot(p.x, p.y, 10 + Math.sin(t * 10 + i) * 2, 'rgba(199,65,79,0.4)');   // Dec 7: the brood's red, cyan is the player's
    if (s && s.openIn > 0 && s.openIn < 0.3) glowDot(p.x, p.y, 7, 'rgba(160,220,255,0.5)');
  }
  // the head, the mandibles kicking out on a snap
  blSpr('st_bl_head', e.x, e.y, e.rot);
  if (artOk('st_bl_head_glow')) { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot); ctx.scale(BL_K, BL_K); sprGlow('st_bl_head_glow', 0, 0, 1, 0.0001, 0.5 + 0.4 * Math.sin(t * 5) + e.snap * 0.6 + (e.stage === 2 ? 0.4 : 0)); ctx.restore(); }
  if (e.stage === 2) heartGlow(e.x, e.y, 16 + Math.sin(t * 8) * 3, 0.4);
  return true;
}

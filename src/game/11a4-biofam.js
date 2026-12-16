// ---------- Stage 2 bio-armour: three more of the family (test build only) ----------
// Dec 12 (Pat: "fill out the enemy family some more... I want lots of variety"). From Pat's Gemini pictures, each with
// Blender bank frames (tools/art/blender/bank_frames.py; cut in tools/art/fx/bio_export.py):
//   the fast fighter (bio_ff, 82 x 86): small crescents that snake down the screen in lines, one shot each
//   the laser carrier (bio_lc, 94 x 209): a bone fork that holds and burns two pink beams down from its orbs while
//     it sways, so the beams sweep; the lane between them is safe; every other burst the beams start leaning out
//     and close to straight
//   the hive carrier (bio_hc, 152 x 142): a slow wide mothership that lets go of the seed pods on its flanks one by
//     one; killed, it spills the rest
// Calling them (for the stage timeline):
//   fighterSnake('left' | 'right' | 'both', n)   bioLancer(x, { ty, hold, hp })   bioHive(x, { ty, hold, hp })

// ---------- the fast fighter ----------
function bioFighter(x0, dir, o) {
  o = o || {};
  const e = spawn({ type: 'biofighter', bio: true, x: x0, x0, dir, y: -40, hp: o.hp || 3, score: 200, vx: 0, shot: false, red: !!o.red,
    update(e, dt) {
      e.t += dt;
      e.y = -40 + 240 * e.t; e.x = e.x0 + e.dir * 110 * Math.sin(2.1 * e.t); e.vx = e.dir * 231 * Math.cos(2.1 * e.t);   // fast pass: 170 -> 240 px/s down, snakes quicker
      e.bk = bioBankIdx(e, e.vx, 0.018, 3, dt);   // banks into each snake turn: full sideways speed is 30 degrees
      if (!e.shot && e.t > 0.8 && e.y < H * 0.62) {   // one seed from the orb under its nose, aimed at you (comma reverted Dec 16)
        e.shot = true; const [bx, by] = bioAt(e, 'bio_ff_k3', 41, 77);
        eshotX(bx, by, aim(bx, by), 110, { look: 0 });
        if (e.red && thornsOn()) eshotX(bx, by, aim(bx, by), 235, null, true);
      }
      if (e.y > H + 60) e.gone = true;
    },
    draw(e) {   // banks into its turns: full speed sideways is 30 degrees (bio_ff_k0..k6 = -30..+30, k3 level)
      const k = 'bio_ff_k' + (3 + (e.bk || 0));
      spr(k, e.x, e.y, 1, 0); } });
  e.boxes = [[0, 12, 15], [-22, -8, 8], [22, -8, 8]];
  return e;
}
function fighterSnake(side, n) {
  n = (n || 6) + heatExtra(n || 6);
  const go = (x0, dir) => { const fm = bioForm(n, 'FLIGHT', 120); for (let i = 0; i < n; i++) later(i * 0.22, () => bioJoin(bioFighter(x0, dir, { red: i % 3 === 2 }), fm)); };   // Dec 13: each line is a formation (wipe bonus)
  if (side !== 'right') go(spreadX(95), 1);   // Dec 13: from further out in the panned field
  if (side !== 'left') go(spreadX(W - 95), -1);
}

// ---------- the laser carrier ----------
const LC_ORBS = [[28, 189], [65, 189]];   // the two orb tips in bio_lc_k3, where the beams start
function bioLancer(x, o) {
  o = o || {}; x = spreadX(x, 125);   // its sway reaches ~100 either side
  const e = spawn({ type: 'biolancer', bio: true, big: true, x, x0: x, y: -120, ty: o.ty || 118, hp: o.hp || 42, score: 2500, hold: o.hold || 13,
    em: {}, tt: 0, ph: rand(0, TAU), vx: 0, burst: 0, chargeT: -9,
    update(e, dt) {
      e.t += dt;
      e.bk = bioBankIdx(e, e.t > e.hold ? 0 : 26 * Math.cos(0.5 * e.t + e.ph), 0.10, 3, dt);   // banks with the sway that carries its beams across the screen (analytic, not a per-frame delta — the delta jittered the frame)
      if (e.t > e.hold) { e.y -= Math.min(460, (e.t - e.hold) * 520) * dt; if (e.y < -160) e.gone = true; return; }
      e.y += Math.min(480 * dt, (e.ty - e.y) * Math.min(1, dt * 4.5));   // fast pass: drops in and pulls out hard
      e.x = e.x0 + 52 * Math.sin(0.5 * e.t + e.ph) - 52 * Math.sin(e.ph);
      if (e.y < e.ty - 20) return;
      e.tt += dt;
      bioEvery(e, 'beam', 4.4, 0.6, () => {   // both orbs charge, then burn straight down while it sways
        const pinch = e.burst++ % 2 === 1; e.chargeT = e.tt;
        // Dec 15 Lancer rails: while the beams warn, a column of 4 seeds drops down the safe lane between
        // them, inheriting the sway (vx from the sway derivative) at vy 140 — riding the lane feeds you,
        // and the column stays in the lane as the beams sweep. Replaces the old post-beam fan.
        for (let k = 0; k < 4; k++) later(k * 0.22, () => {
          if (e.dead || e.gone) return;
          const [, by] = bioAt(e, 'bio_lc_k3', 47, 189), vx = 26 * Math.cos(0.5 * e.t + e.ph);
          eshotX(e.x, by, Math.atan2(140, vx), Math.hypot(vx, 140), { look: 0 });
        });
        LC_ORBS.forEach(([u, v], i) => {
          const s = i ? 1 : -1, a = Math.PI / 2 - (pinch ? s * 0.24 : 0);
          laser(e, { ox: u - 47, oy: v - 104.5, a, av: pinch ? s * 0.24 / 1.9 : 0, track: false, warn: 1.0, burn: 1.9, w: 3, quiet: i > 0 });   // Dec 12 (Pat): Stage 2 lasers are pink and graftable — the heat laser is Stage 3 only, so no heat flag here and the beam edge grafts plates
        });
      });
      // Dec 12 (Pat 6:33 PM: bullets "feel random at times"; 7:00 PM "Keep going"): everything shares the 4.4 s
      // beam cycle. Dec 15: the post-beam fan is gone — the rails seed column (above) fires during the warn,
      // the beams warm and burn (0.6 to 3.5 s), then the aimed dart stream, then quiet till the next charge.
      if (thornsOn()) bioEvery(e, 'dart', 4.4, 4.3, () => { const [bx, by] = bioAt(e, 'bio_lc_k3', 47, 66); for (let k = 0; k < 3; k++) later(k * 0.12, () => { if (!e.dead) eshotX(bx, by, aim(bx, by), 225, null, true); }); });
    },
    draw(e) {
      const k = 'bio_lc_k' + (3 + (e.bk || 0));
      spr(k, e.x, e.y, 1, 0); sprGlow(k + '_glow', e.x, e.y, 1, 0, 0.7 + 0.4 * Math.sin(e.t * 5 + e.ph));
      const c = e.tt - e.chargeT;   // while the beams warm up, light crackles across the gap between the orbs
      if (c >= 0 && c < 1.0 && PIX) {
        const [x0, y0] = bioAt(e, 'bio_lc_k3', ...LC_ORBS[0]), [x1, y1] = bioAt(e, 'bio_lc_k3', ...LC_ORBS[1]);
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ff9be6'; ctx.globalAlpha = 0.35 + 0.5 * c;
        let px = x0, py = y0; const n = 6;
        for (let i = 1; i <= n; i++) { const nx = x0 + (x1 - x0) * i / n, ny = y0 + (y1 - y0) * i / n + (i < n ? rand(-4, 4) * c : 0); pxLine(px, py, nx, ny, 1); px = nx; py = ny; }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      } } });
  e.boxes = [[0, -38, 28], [-19, 18, 11], [19, 18, 11], [-19, 55, 11], [19, 55, 11], [-19, 80, 11], [19, 80, 11]];
  return e;
}

// ---------- the hive carrier ----------
const HC_SOCKETS = [[27, 54], [126, 54], [25, 66], [127, 66], [26, 79], [126, 79], [32, 96], [120, 96]];   // flank pods in bio_hc_k1
function bioHive(x, o) {
  o = o || {}; x = spreadX(x, 110);
  const e = spawn({ type: 'biohive', bio: true, big: true, x, x0: x, y: -90, ty: o.ty || 112, hp: o.hp || 110, score: 5000, hold: o.hold || 15,
    em: {}, tt: 0, ph: rand(0, TAU), vx: 0, next: 0, puff: [],
    update(e, dt) {
      e.t += dt;
      e.bk = bioBankIdx(e, e.t > e.hold ? 0 : 10.88 * Math.cos(0.32 * e.t + e.ph), 0.09, 1, dt);   // slow mothership: a gentle bank with its sway, analytic not a per-frame delta
      if (e.t > e.hold) { e.y -= Math.min(300, (e.t - e.hold) * 260) * dt; if (e.y < -120) e.gone = true; return; }
      e.y += Math.min(320 * dt, (e.ty - e.y) * Math.min(1, dt * 3));   // fast pass: a heavier mothership, but it still arrives quickly
      e.x = e.x0 + 34 * Math.sin(0.32 * e.t + e.ph) - 34 * Math.sin(e.ph);
      e.puff = e.puff.filter(p => (p.t += dt) < 0.5);
      if (e.y < e.ty - 20) return;
      e.tt += dt;
      bioEvery(e, 'pod', 1.5, 0.8, () => {   // lets go of one flank pod, left and right in turn
        const [u, v] = HC_SOCKETS[e.next++ % HC_SOCKETS.length], s = u < 76 ? -1 : 1, [bx, by] = bioAt(e, 'bio_hc_k1', u, v);
        bioPod(bx + s * 16, { y: by, vy: 70, vx: s * 34, amp: 10, burstY: 400 }); e.puff.push({ u, v, t: 0 });
      });
      bioEvery(e, 'ring', 3.4, 2.0, () => { for (const u of [30, 122]) { const [bx, by] = bioAt(e, 'bio_hc_k1', u, 88), a0 = Math.PI / 2;   /* Dec 12: fixed ring (was a random turn), one seed straight down */ for (let i = 0; i < 8; i++) eshotX(bx, by, a0 + i * TAU / 8, 55, { look: 0 }); } });
      if (thornsOn()) bioEvery(e, 'dart', 2.8, 1.4, () => { const [bx, by] = bioAt(e, 'bio_hc_k1', 76, 128); eshotX(bx, by, aim(bx, by), 225, null, true); });
    },
    draw(e) {
      const k = 'bio_hc_k' + (1 + (e.bk || 0));
      spr(k, e.x, e.y, 1, 0); sprGlow(k + '_glow', e.x, e.y, 1, 0, 0.7 + 0.3 * Math.sin(e.t * 4));
      for (const p of e.puff) { const [gx, gy] = bioAt(e, 'bio_hc_k1', p.u, p.v); glowDot(gx, gy, 12 * (1 - p.t / 0.5), 'rgba(255,154,42,0.7)'); } },
    onDeath(e) {   // spills the pods it still held
      bigBlast(e.x, e.y, 70, 10, true);   // Dec 13 (Pat): a heavy, not a boss — no boss shake
      for (let i = 0; i < 4; i++) { const [u, v] = HC_SOCKETS[(e.next + i * 2) % HC_SOCKETS.length], [bx, by] = bioAt(e, 'bio_hc_k1', u, v); bioPod(bx, { y: by, vy: 75, vx: (u < 76 ? -1 : 1) * (30 + i * 10), amp: 8, burstY: 420 }); }
    } });
  e.boxes = [[0, 0, 54], [-50, 2, 18], [50, 2, 18]];
  return e;
}

// ---------- Stage 2 bio-armour (test build only) ----------
// Dec 12 (Pat, "2"): "put them in the game on the test link to see them move". A test-only pick on the title (BIO
// ARMOUR · STAGE 2) plays Stage 2 over today's Stage 2 background with the five grown war machines from Pat's Gemini
// pictures in place of its enemies: the seed pod (swarm and bursting mine), the spearhead (regular), the split shell
// (heavy), round 1 (sentinel) and the bone warship (guardian, three phases). BIO ARMOUR · GUARDIAN goes straight to it.
// Rendered look: rule 7 relaxed for these as a trial (thousands of colours); rule 1 holds (one art pixel = 2 screen
// pixels, spr(k, x, y, 1), no free rotation). Art: tools/art/fx/bio_export.py (bio_*).
// Dec 12 8:33 AM (Pat): "remove the extra extra large seed pod bullets... look like beach balls": every big orb (look 2)
// is now a small seed (look 0); the falling Matriarch debris is off in this build (16b-deep-bg).
let bioLook = false;
const bioAt = (e, k, u, v) => [e.x - ART_DIM[k].w / 2 + u, e.y - ART_DIM[k].h / 2 + v];   // art pixel (u, v) of sprite k drawn at e
function bioEvery(e, id, period, offset, fn) { const at = e.em[id] ?? (e.em[id] = offset); if (e.tt >= at) { fn(); e.em[id] = at + period; } }
// Dec 13 skimming fix (Pat 9:36 AM "Yes"; bio stage only): a lane of pink rice, two lines aimed to pass about 12 px
// either side of where you are when it starts, so holding still between them grazes (and grafts) every shot. The big
// enemies use it between their red dart volleys, which are thinner now, so the plates you build there survive.
function bioLane(e, src, n, spd) {
  const [x, y] = src(), d = Math.max(60, Math.hypot(player.x - x, player.y - y)), off = Math.atan2(12, d), a = aim(x, y);
  for (let k = 0; k < n; k++) later(k * 0.09, () => { if (e.dead || e.pend) return; const [sx, sy] = src(); for (const s of [-1, 1]) eshotX(sx, sy, a + s * off, spd, { look: 1 }); });
}
// after the Warden: its wreck spills two slow rings of pink seeds (a kill only), then pink seed pods drop into the
// quiet gap before the next wave. A pod you shoot pops with nothing, so the spill is what you can count on.
function bioAfterWarden(x, y) {
  if (x !== undefined) for (const [d, n, sp] of [[0.6, 20, 62], [1.4, 24, 74]]) later(d, () => { for (let q = 0; q < n; q++) eshotX(x, y, q * TAU / n + d, sp, { look: 0 }); });
  later(2.2, () => podSwarm('rain', 6));
}
// Bank index from sideways speed, computed in update() and stored on the enemy (draw() only reads it).
// CORRECTED SIGN (Dec 12, measured from the sprites): +vx (moving screen-right) -> +index, i.e. the k6 /
// nose-right frame — the raised centreline/eye shifts right as the frame angle goes positive, and the hunter
// ship already maps moving-right to its +45 frame. The old code used -vx everywhere, so every bio enemy
// leaned AWAY from its motion. e.svx is the smoothed velocity (~0.17 s); |svx| < 5 px/s reads as level, so
// tiny drift does not flicker frames, and the bank eases back to level when the enemy stops moving sideways.
function bioBankIdx(e, vx, f, maxK, dt) {
  e.svx = (e.svx || 0) + (vx - (e.svx || 0)) * Math.min(1, (dt || 1 / 60) * 6);
  const v = Math.abs(e.svx) < 5 ? 0 : e.svx;
  return Math.max(-maxK, Math.min(maxK, Math.round(v * f)));
}

// the seed pod: 58 x 78. Drifts down in swarms. Shot, it just pops. Left alone it bursts low on the screen in a ring
// of pink seeds (graft them) with a red thorn at its heart aimed at you.
// Dec 12 (Pat 6:33 PM: "Some of the bullets on screen feel random at times"): a shot pod used to burst into a ring of
// 8 seeds turned to a random angle wherever it died, about a third of the stage's pink bullets. Now only a pod you let
// fall bursts, at one height, in a ring that always has one seed pointing straight down.
function bioPod(x0, o) {
  o = o || {};
  const e = spawn({ type: 'biopod', bio: true, x: x0, x0, y: o.y ?? -45, hp: 3, score: 150, vy: o.vy || 95, vx: o.vx || 0, amp: o.amp ?? 14, ph: rand(0, TAU), burstY: o.burstY ?? 410,
    update(e, dt) {
      e.t += dt; e.y += e.vy * dt; e.x0 += e.vx * dt; e.x = e.x0 + Math.sin(e.t * 1.7 + e.ph) * e.amp;
      e.bk = bioBankIdx(e, e.vx + Math.cos(e.t * 1.7 + e.ph) * 1.7 * e.amp, 0.08, 3, dt);   // drift + sway: a 'left' swarm banks right for its whole crossing, rain banks with the sway
      if (e.y > e.burstY) { e.dead = true; explode(e.x, e.y, 0.8); bioPodBurst(e, true); }
      if (e.y > H + 60 || e.x < fieldL() - 60 || e.x > fieldR() + 60) e.gone = true;
    },
    draw(e) {   // banks into its sway with Blender frames (bio_pod_k0..k6 = -30..+30 degrees, k3 level)
      const k = 'bio_pod_k' + (3 + (e.bk || 0));
      spr(k, e.x, e.y, 1, 0); sprGlow(k + '_glow', e.x, e.y, 1, 0, 0.6 + 0.5 * Math.sin(e.t * 6 + e.ph)); },
    onDeath(e) { spark(e.x, e.y, 6, '#ff9cc8', 90); } });   // shot: pops with no bullets
  e.boxes = [[0, -4, 22]];
  return e;
}
function bioPodBurst(e, self) {
  const n = 10, a0 = Math.PI / 2;   // fixed: one seed straight down, the rest evenly round
  for (let i = 0; i < n; i++) eshotX(e.x, e.y, a0 + i * TAU / n, 62, { look: 0 });
  if (self && thornsOn()) eshotX(e.x, e.y, aim(e.x, e.y), 215, null, true);   // fast pass: red darts quicker (pink seeds keep their speed)
}
// swarms: 'rain' drops pods across the top at random, 'left' / 'right' a diagonal line drifting across
function podSwarm(kind, n) {
  n = (n || 8) + heatExtra(n || 8);
  // Dec 12 fast pass (Pat: "Need it more frenetic. Fast"): pods fall ~1.5x faster and come closer together
  for (let i = 0; i < n; i++) later(i * (kind === 'rain' ? 0.2 : 0.17), () => {
    if (kind === 'rain') bioPod(rand(fieldL() + 30, fieldR() - 30), { vy: rand(125, 170) });   // Dec 13: across the whole panned field
    else bioPod(kind === 'left' ? fieldL() + 40 + i * 18 : fieldR() - 40 - i * 18, { vy: 150, vx: kind === 'left' ? 32 : -32, amp: 6 });
  });
}

// the spearhead: 98 x 168. Dives to a hold, its nose barrel throws a tight pink rice wedge at you, the flank barrels
// one red dart pair; then it drops away down the screen
function bioSpear(x, o) {
  o = o || {}; x = spreadX(x, 50);   // Dec 13: waves spread across the panned field
  const e = spawn({ type: 'biospear', bio: true, big: true, x, x0: x, y: -100, ty: o.ty || rand(95, 140), hp: o.hp || 16, score: 600, hold: o.hold || 3.4,
    em: {}, tt: 0, ph: rand(0, TAU),
    update(e, dt) {
      e.t += dt;
      const ex = e.t < e.hold ? 0 : (e.x < W / 2 ? -1 : 1) * Math.min(300, (e.t - e.hold) * 340);   // fast pass: it peels off toward its own side as it dives
      e.bk = bioBankIdx(e, e.t < e.hold ? Math.cos(e.t * 1.1 + e.ph) * 11 : ex * 0.06, 0.18, 3, dt);   // banks with its sway while holding, then into its peel
      // fast pass: it rushes in (up to 560 px/s, braking hard at its hold), then dives away fast and out to the side,
      // so it clears the screen quickly without spearing a ship that sits under it
      if (e.t < e.hold) e.y += Math.min(560 * dt, (e.ty - e.y) * Math.min(1, dt * 6));
      else { e.y += Math.min(460, (e.t - e.hold) * 520) * dt; e.x += ex * dt; if (e.y > H + 100 || e.x < fieldL() - 90 || e.x > fieldR() + 90) e.gone = true; return; }
      e.x = e.x0 + Math.sin(e.t * 1.1 + e.ph) * 10;
      if (e.y < e.ty - 30) return;
      e.tt += dt;
      // Dec 12 (Pat 6:33 PM: bullets "feel random at times"; 6:50 PM "Keep going"): one clear shape per spearhead. It used
      // to throw three overlapping straight-down fans (9 rice a volley) plus two aimed dart pairs every 2.1 s, so a row of
      // four put out a haze. Now the nose barrel throws one tight 5-rice wedge aimed at you, and a row of spears makes
      // spokes that close on your ship. The flank barrels fire one red dart pair, once, a beat after it settles.
      bioEvery(e, 'fan', 1.35, 0.3, () => { const [bx, by] = bioAt(e, 'bio_r4', 48, 166), a = aim(bx, by); for (let j = -2; j <= 2; j++) eshotX(bx, by, a + j * 0.1, 100, { look: 1 }); });
      if (thornsOn() && !e.darted && e.tt >= 1.0) { e.darted = true; for (const u of [10, 89]) { const [bx, by] = bioAt(e, 'bio_r4', u, 122); eshotX(bx, by, aim(bx, by), 230, null, true); } }
    },
    draw(e) {   // banks into its sway with frames rendered in Blender (bio_r4_k0..k6 = -30..+30 degrees, k3 level)
      const k = 'bio_r4_k' + (3 + (e.bk || 0));
      spr(k, e.x, e.y, 1, 0); sprGlow(k + '_glow', e.x, e.y, 1, 0, 0.7 + 0.4 * Math.sin(e.t * 5 + e.ph)); } });
  e.boxes = [[0, -12, 30], [0, -56, 16], [0, 30, 18]];
  return e;
}
function spearRow(n) { n = n || 4; for (let i = 0; i < n; i++) later(i * 0.25, () => bioSpear(50 + i * (260 / Math.max(1, n - 1)), { ty: 90 + (i % 2) * 40 })); }

// the split shell: 130 x 98. A heavy: drops to a hold and slides slowly; the keel barrel throws a two-arm rice
// spiral in bursts, the eye drops slow orb rings, and its flank spikes spit red darts once the thorns are on.
// Then it climbs away.
// Dec 12 (Pat: "As long as it opens then shuts", no flicker after): before each spiral burst the two shell halves slide
// apart (up to 18 art px each side) over the flesh layer (bio_r5_F: wine muscle, four amber orbs), stay open while it
// fires, then shut and stay shut until the next burst. Closed, it draws the whole sprite as before.
function shellOpen(tt) {
  if (tt < 0.3) return 0;
  const q = (tt - 0.3) % 2.6;
  if (q < 0.3) return q / 0.3;
  if (q < 1.6) return 1;
  if (q < 2.0) return 1 - (q - 1.6) / 0.4;
  return 0;
}
function bioShell(x, o) {
  o = o || {}; x = spreadX(x, 70);
  const e = spawn({ type: 'bioshell', bio: true, big: true, x, x0: x, y: -70, ty: o.ty || 125, hp: o.hp || 50, score: 2000, hold: o.hold || 7,
    em: {}, tt: 0, spin: 0, ph: rand(0, TAU),
    update(e, dt) {
      e.t += dt;
      for (const q of e.falls) { const f = Math.pow(0.965, dt * 60); q.vx *= f; q.vy = q.vy * f + 90 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; }
      e.falls = e.falls.filter(q => q.life > 0);
      if (e.t < e.hold) e.y += Math.min(420 * dt, (e.ty - e.y) * Math.min(1, dt * 4));   // fast pass: drops in hard
      else { e.y -= Math.min(320, (e.t - e.hold) * 420) * dt; if (e.y < -90) e.gone = true; e.op = Math.max(0, e.op - dt * 2.5); bioShellBoxes(e); return; }
      e.x = e.x0 + Math.sin(e.t * 0.6 + e.ph) * 26 * Math.min(1, e.t / 2);
      if (e.y < e.ty - 30) return;
      e.tt += dt;
      const w = shellOpen(e.tt); e.op = w * w * (3 - 2 * w); bioShellBoxes(e);
      // a burst of the spiral every 2.6 s, 1.3 s long. Dec 12 (Pat 7:07 PM "Ok"): thinner so one shell isn't ~140 bullets on
      // screen: a pair every 0.15 s (was 0.11; the same sweep, wider steps) and a 10-seed ring (was 14). Same speeds.
      const cyc = (e.tt - 0.6) % 2.6;
      if (e.tt > 0.6 && cyc < 1.3) bioEvery(e, 'sp', 0.15, 0.6, () => { e.spin += 0.4; const [bx, by] = bioAt(e, 'bio_r5', 62, 94); for (const s of [1, -1]) eshotX(bx, by, Math.PI / 2 + s * Math.sin(e.spin) * 1.1, 92, { look: 1 }); });
      // Dec 12 (Pat 6:33 PM: bullets "feel random at times"; 6:46 PM "Yes"): one pattern at a time. The eye ring used to
      // fire every 3 s whatever the shell was doing and landed in the spiral. Now it fires once each cycle, 0.1 s after
      // the halves have shut (the spiral is done), and its seeds sit a half step apart from the last ring's.
      const rq = (e.tt - 0.3) % 2.6, rn = Math.floor((e.tt - 0.3) / 2.6);
      if (e.tt > 0.3 && rq >= 2.1 && e.ringN !== rn) { e.ringN = rn; const [bx, by] = bioAt(e, 'bio_r5', 62, 36); for (let q = 0; q < 10; q++) eshotX(bx, by, Math.PI / 2 + (q + (rn % 2) * 0.5) * TAU / 10, 58, { look: 0 }); }
      // a side whose half was shot off: its two bared orbs fire aimed rice pairs (the weapons were under the shell)
      for (const sd of ['L', 'R']) if (e.brk[sd]) bioEvery(e, 'orb' + sd, 1.5, sd === 'L' ? 0.3 : 1.05, () => {
        for (const [u, v] of SHELL_ORBS[sd]) { const [bx, by] = bioAt(e, 'bio_r5', u, v), a0 = aim(bx, by); for (const w of [-0.09, 0.09]) eshotX(bx, by, a0 + w, 110, { look: 1 }); } });
      if (thornsOn()) bioEvery(e, 'dart', 2.8, 2.2, () => { const d = shellGap(e); for (const [sd, u] of [['L', 30 - d], ['R', 101 + d]]) { if (e.brk[sd]) continue; const [bx, by] = bioAt(e, 'bio_r5', u, 12); eshotX(bx, by, aim(bx, by), 225, null, true); } });
    },
    draw(e) {
      const d = shellGap(e), gl = 0.7 + 0.4 * Math.sin(e.t * 4 + e.ph), bare = e.brk.L || e.brk.R;
      const hit = (sd) => { const h = e.halves[sd]; return h && !h.dead && h.flashT > 0 && (Math.floor(t * 60) & 3) < 2; };
      if (d < 1 && !bare && !e.pl.L && !e.pl.R && !hit('L') && !hit('R')) { spr('bio_r5', e.x, e.y, 1, 0); sprGlow('bio_r5_glow', e.x, e.y, 1, 0, gl); return; }
      spr('bio_r5_F', e.x, e.y, 1, 0); sprGlow('bio_r5_F_glow', e.x, e.y, 1, 0, 0.2 + 0.2 * Math.max(e.op, bare ? 0.6 : 0));   // Dec 13: the pixel amber kept faint; the drawn glow (shellVeins) carries the light
      spr('bio_r5_S', e.x, e.y, 1, 0); sprGlow('bio_r5_S_glow', e.x, e.y, 1, 0, gl);
      shellVeins(e);
      const pf = FL;
      for (const [sd, dx] of [['L', -d], ['R', d]]) if (!e.brk[sd]) {
        FL = hit(sd) ? 1 : pf;
        if (!e.pl[sd]) spr('bio_r5_' + sd, e.x + dx, e.y, 1, 0);
        else { const P = SHELL_PLATES[sd]; for (let i = e.pl[sd]; i < P.length; i++) spr(P[i][0], e.x + dx, e.y, 1, 0); }
        FL = pf; if (!e.pl[sd]) sprGlow('bio_r5_' + sd + '_glow', e.x + dx, e.y, 1, 0, gl);
      }
      FL = false;
      for (const q of e.falls) { ctx.globalAlpha = Math.min(1, q.life / q.max * 2.5); spr(q.key, Math.round(q.x), Math.round(q.y), 1, 0); }
      ctx.globalAlpha = 1; FL = pf;
    } });
  // Dec 12 (Pat, "next" on the push-further list: breaking apart): each shell half is a part of its own. Pat: "Instead
  // of large chunks ... platelets that ablate off, broken along the seams of the shell. Like little puzzle pieces": as
  // a half takes damage its plates (SHELL_PLATES, cut along the seams) come off one by one, lowest first, baring the
  // muscle underneath; when it's shot off the rest go at once. The ship fights on with that side's orbs bare, and the
  // bared orbs fire (shellHalfGone). The halves follow the slide, so their hit boxes move with them.
  e.op = 0; e.brk = { L: false, R: false }; e.halves = {}; e.falls = []; e.pl = { L: 0, R: 0 };
  e.onDeath = (e) => { for (const q of e.falls) parts.push(q); e.falls = []; };
  for (const sd of ['L', 'R']) {
    const h = spawn({ type: 'bioshell_half', part: true, small: true, parent: e, bio: true, side: sd, hp: o.halfHp || 20, score: 500, noTouch: true, x: e.x, y: e.y,
      update(h, dt) {
        h.t += dt; const p = h.parent; if (p.dead || p.gone) { h.gone = true; return; }
        h.x = p.x + (h.side === 'L' ? -1 : 1) * (44 + shellGap(p)); h.y = p.y - 2;
        // one plate off for each share of damage, never the last one (that goes when the half is shot off)
        const n = SHELL_PLATES[h.side].length, want = Math.min(n - 1, Math.floor(n * (1 - Math.max(0, h.hp) / h.hp0)));
        while (p.pl[h.side] < want) shellPlateOff(p, h.side, p.pl[h.side]++, 1);
      },
      draw() {}, onDeath: shellHalfGone });
    h.boxes = [[0, 0, 22]]; h.hp0 = h.hp; e.halves[sd] = h;
  }
  bioShellBoxes(e);
  return e;
}
const SHELL_ORBS = { L: [[46, 28], [47, 46]], R: [[84, 28], [83, 46]] };
function shellHalfGone(h) {
  const e = h.parent, sd = h.side, d = shellGap(e), x = Math.round(e.x) + (sd === 'L' ? -d : d), y = Math.round(e.y), s = sd === 'L' ? -1 : 1;
  e.brk[sd] = true; e.em['orb' + sd] = e.tt + 0.6;
  // a small burst where the half was, and every plate still on it comes off at once
  for (const v of [-18, 6, 26]) later(rand(0, 0.12), () => explode(x + s * 26, y + v, 0.6));
  if (bossRef) shake = Math.max(shake, 0.2);   // Dec 12 (Pat): no enemy shake outside the midboss and boss
  while (e.pl[sd] < SHELL_PLATES[sd].length) shellPlateOff(e, sd, e.pl[sd]++, 1.8);
}
// one shell plate comes off: it starts exactly where it was drawn (on the shell's own canvas) and flies out from the
// spine and down, no spin (one pixel size). The shell draws its loose plates itself over its flesh while it lives
// (loose 'plate' parts draw under the enemies); onDeath hands them to the particles.
function shellPlateOff(e, sd, i, kick) {
  const [key, cx, cy] = SHELL_PLATES[sd][i], s = sd === 'L' ? -1 : 1, d = shellGap(e);
  const ox = cx - 65, oy = cy - 49, r = Math.hypot(ox, oy) || 1;
  e.falls.push({ kind: 'plate', key, x: Math.round(e.x) + s * d, y: Math.round(e.y), vx: (ox / r * 45 + s * 25) * kick * rand(0.7, 1.3),
    vy: (oy / r * 30 + rand(-30, 15)) * kick, rot: 0, vr: 0, size: 1, life: 1.1, max: 1.1, burn: true });
}
// Dec 12 (Pat): "amber lines of energy go from the flesh orbs and wind their way to the cracks of the cannon as it
// fires". Four winding channels, one from each orb, run down the flesh into two cracks in the cannon and on to the
// muzzle; pulses of light travel down them while the halves are open. Drawn one art pixel at a time (rule 1), on top
// of the flesh and spine, under the sliding halves. Points are in bio_r5 pixels (130 x 98, centre 65, 49).
const SHELL_CRACK = { L: [[58, 61], [60, 64], [62, 68], [61, 72], [63, 77], [62, 82], [64, 87], [64, 92]],
  R: [[72, 61], [70, 64], [68, 68], [69, 73], [67, 78], [68, 83], [66, 88], [66, 92]] };
const SHELL_VEIN_PTS = [
  [[46, 28], [49, 31], [51, 35], [49, 40], [50, 45], [53, 50], [54, 55], [56, 59]].concat(SHELL_CRACK.L),
  [[47, 46], [50, 48], [51, 52], [54, 55], [56, 59]].concat(SHELL_CRACK.L.slice(0, 5)),
  [[84, 28], [81, 31], [79, 35], [81, 40], [80, 45], [77, 50], [76, 55], [74, 59]].concat(SHELL_CRACK.R),
  [[83, 46], [80, 48], [79, 52], [76, 55], [74, 59]].concat(SHELL_CRACK.R.slice(0, 5))];
const SHELL_VEINS = SHELL_VEIN_PTS.map(pts => {   // Catmull-Rom through the points, rounded to whole pixels
  const out = [], P = [pts[0]].concat(pts, [pts[pts.length - 1]]);
  for (let i = 1; i < P.length - 2; i++) for (let t = 0; t < 1; t += 0.1) {
    const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]], t2 = t * t, t3 = t2 * t;
    const f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
    const x = Math.round(f(0)), y = Math.round(f(1)), l = out[out.length - 1];
    if (!l || l[0] !== x || l[1] !== y) out.push([x, y]);
  }
  return out;
});
// Dec 12 (Pat: "make the energy more of a glow that fills the line to the cannon"): each channel is a dark groove
// in the flesh that fills with light from the orb down to the muzzle as the shell opens, reaching the muzzle as the
// spiral starts, then holds full and fades as the halves shut.
function shellFill(e) {   // 0..1: how far down the channels the light has come in this burst
  if (e.tt < 0.3) return 0;
  const q = (e.tt - 0.3) % 2.6; return q < 1.6 ? Math.max(0, Math.min(1, (q - 0.04) / 0.32)) : 1;
}
function shellVeins(e) {
  const on = Math.max(0, Math.min(1, (e.op - 0.2) * 1.25)); if (!(on > 0) && !(e.brk && (e.brk.L || e.brk.R))) return;
  const x0 = Math.round(e.x) - 65, y0 = Math.round(e.y) - 49, fl = shellFill(e);
  const litOf = (v) => e.brk && e.brk[v < 2 ? 'L' : 'R'] ? Math.max(on, 0.7) : on;   // a bare side stays lit
  const fillOf = (v) => e.brk && e.brk[v < 2 ? 'L' : 'R'] ? 1 : fl;
  ctx.save();
  // the empty channel: a dark groove the whole way, so the light reads as filling it
  ctx.fillStyle = '#1a0406';
  for (let v = 0; v < SHELL_VEINS.length; v++) { const pth = SHELL_VEINS[v]; ctx.globalAlpha = 0.75 * Math.min(1, litOf(v));
    for (const [x, y] of pth) ctx.fillRect(x0 + x - 1, y0 + y, 3, 1); }
  ctx.restore();
  // Dec 13 (Pat: game-drawn energy "instead of pixel ones... it looks a little funny on the clam shell"): the light is
  // soft glow drawn by the game, not orange pixels. A faint pale thread runs in the groove; soft amber glows sit along
  // it every few pixels up to the fill front; the front itself is a brighter bloom; the orbs feeding it glow too.
  for (let v = 0; v < SHELL_VEINS.length; v++) {
    const lit = litOf(v); if (!(lit > 0)) continue;
    const pth = SHELL_VEINS[v], len = pth.length, n = Math.min(len - 1, Math.floor(fillOf(v) * len));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffd98a'; ctx.globalAlpha = 0.55 * lit;   // Dec 13 (Pat): stronger, so it reads in a fight
    for (let i = 0; i <= n; i++) ctx.fillRect(x0 + pth[i][0], y0 + pth[i][1], 1, 1);
    ctx.restore();
    for (let i = v & 1; i <= n; i += 3) { const sh = 0.8 + 0.2 * Math.sin(i * 0.45 - e.tt * 7 + v);
      glowDot(x0 + pth[i][0] + 0.5, y0 + pth[i][1] + 0.5, 4.2, 'rgba(255,165,60,' + (0.5 * lit * sh).toFixed(3) + ')'); }
    if (n < len - 1) glowDot(x0 + pth[n][0] + 0.5, y0 + pth[n][1] + 0.5, 8, 'rgba(255,205,120,' + (0.8 * lit).toFixed(3) + ')');
  }
  for (const sd of ['L', 'R']) for (const [u, v] of SHELL_ORBS[sd]) { const l = litOf(sd === 'L' ? 0 : 2); if (l > 0) { glowDot(x0 + u + 0.5, y0 + v + 0.5, 10, 'rgba(255,165,60,' + (0.5 * l).toFixed(3) + ')'); glowDot(x0 + u + 0.5, y0 + v + 0.5, 3, 'rgba(255,230,170,' + (0.7 * l).toFixed(3) + ')'); } }
}
// how far each half has slid, in whole art pixels (one pixel size: the halves move on the grid)
function shellGap(e) { return Math.round((e.op || 0) * 18); }
function bioShellBoxes(e) {
  // drawn at scale 1, so the boxes are in art units, set after spawn (no ENEMY_S)
  e.boxes = [[0, 0, 34]];   // the halves are parts with their own boxes (they follow the slide)
}

// ---------- the sentinel: round 1 (178 x 232) ----------
// Holds the stage like the Broodline does. Two cannon arms and an eye in the hollow. First it alternates aimed red
// dart streams from the arms with pink orb rings from the eye; below half it turns: the eye throws a three-arm rice
// spiral, then the arms wide rice fans, taking turns. It leaves after 34 s if it isn't down.
function startBioMid() {
  holdTimeline = true;
  showNamePlate('BONE WARDEN', 'SENTINEL', 'A SHIP THAT GREW ITS ARMOUR', '#ffb347', 2.6); sfx.alarm();
  const e = spawn({ type: 'biomid', name: 'BONE WARDEN', bio: true, big: true, boss: true, x: 180, y: -140, ty: 150, hp: 380, score: 12000, em: {}, tt: 0, spin: 0, life: 34,
    update(e, dt) {
      e.t += dt;
      e.bk = bioBankIdx(e, e.t > e.life ? 0 : Math.cos(e.t * 0.45) * 19.8 * Math.min(1, e.t / 3), 0.10, 3, dt);   // banks with its slow sway, up to 10 degrees; level as it withdraws
      if (e.t > e.life) { e.y -= Math.min(110, (e.t - e.life) * 120) * dt; if (e.y < -180) { e.gone = true; bossRef = null; holdTimeline = false; showToast('THE WARDEN WITHDREW', '#7f9c94'); bioAfterWarden(); } return; }
      e.y += (e.ty - e.y) * Math.min(1, dt * 1.1);
      e.x = 180 + Math.sin(e.t * 0.45) * 44 * Math.min(1, e.t / 3);
      if (e.y < e.ty - 20) return;
      e.tt += dt;
      const late = e.hp < e.maxhp * 0.5, eye = bioAt(e, 'bio_r1', 86, 137);
      if (!late) {
        // Dec 13 skimming fix: one column of 5 darts per arm volley (was three columns of 6), and a pink lane from the eye
        // halfway between volleys
        bioEvery(e, 'arm', 1.6, 0.4, () => { e.side = -(e.side || 1); const [bx, by] = bioAt(e, 'bio_r1', e.side < 0 ? 22 : 152, 226); for (let k = 0; k < 5; k++) later(k * 0.07, () => { if (!e.dead) eshotX(bx, by, aim(bx, by), 150, null, true); }); });
        bioEvery(e, 'lane', 1.6, 1.2, () => bioLane(e, () => bioAt(e, 'bio_r1', 86, 137), 7, 120));
        bioEvery(e, 'ring', 2.4, 1.2, () => { for (let q = 0; q < 16; q++) eshotX(eye[0], eye[1], q * TAU / 16 + e.tt * 0.3, 60, { look: 0 }); });
      } else {
        // Dec 12 (Pat 6:33 PM: bullets "feel random at times"; 6:57 PM "Go on"): the two moves take turns. The spiral used
        // to run nonstop while both arm fans fired into it. Now each 3.4 s cycle: the eye spins a three-arm spiral for
        // 2 s (turning the other way each cycle), a short gap, then both arms throw their aimed 9-rice fans at 2.4 s.
        if (e.lateT === undefined) e.lateT = e.tt;
        const lt = e.tt - e.lateT, cq = lt % 3.4, cn = Math.floor(lt / 3.4), dir = cn % 2 ? -1 : 1;
        if (cq < 2.0) bioEvery(e, 'sp', 0.12, 0, () => { e.spin += 0.21 * dir; for (let a = 0; a < 3; a++) eshotX(eye[0], eye[1], a * TAU / 3 + e.spin, 80, { look: 1 }); });
        else e.em.sp = e.tt;
        if (cq >= 2.4 && e.fanN !== cn) { e.fanN = cn; for (const u of [22, 152]) { const [bx, by] = bioAt(e, 'bio_r1', u, 226); const a0 = aim(bx, by); for (let j = -4; j <= 4; j++) eshotX(bx, by, a0 + j * 0.14, 95, { look: 1 }); } }
      }
    },
    draw(e) {   // banks into its sway with Blender frames (bio_r1_k0..k6 = -15..+15 degrees, k3 level)
      const [gx, gy] = bioAt(e, 'bio_r1', 87, 30);   // the engine wash behind its crest
      glowDot(gx, gy, 22 + 3 * Math.sin(t * 9), 'rgba(255,170,80,0.35)');
      const k = 'bio_r1_k' + (3 + (e.bk || 0));
      spr(k, e.x, e.y, 1, 0); sprGlow(k + '_glow', e.x, e.y, 1, 0, 0.8 + 0.5 * Math.sin(e.t * 4));
      const [ex, ey] = bioAt(e, 'bio_r1', 86, 137); if (e.hp < e.maxhp * 0.5) glowDot(ex, ey, 14 + 3 * Math.sin(t * 14), 'rgba(255,154,42,0.55)');
    },
    onDeath(e) { holdTimeline = false; bossRef = null; flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets(); bigBlast(e.x, e.y, 70, 10); showBanner('WARDEN DOWN', '', '#ffb347', 2); bioAfterWarden(e.x, e.y + 20); } });
  e.boxes = [[-2, 18, 34], [0, -40, 38], [-62, 82, 16], [62, 82, 16]];
  bossRef = e;
}

// ---------- the guardian: the bone warship (242 x 331) ----------
// Phase 1: four gun clusters on its flanks (the upper pair banded rice fans that swing, the lower pair red dart
// triplets at you); the three faces drop slow orb rings. Phase 2: the cannon arms lob orb shells that burst into rice
// rings, and the faces throw a five-way rice wheel. Phase 3: the faces are the target: each face spins its own spiral,
// the amber mouth under them spits twin red dart streams. Every phase ends under a full white flash; death tilts left.
const OS_CL = { TL: [14, 143, 3, 140], BL: [10, 194, 2, 197], TR: [228, 143, 239, 140], BR: [232, 194, 240, 197] };   // part centre, muzzle
const OS_ARM = { AL: [42, 292, 38, 324], AR: [200, 292, 204, 324] }, OS_FACES = [[106, 168], [119, 166], [132, 168]], OS_MOUTH = [120, 182];
const OS_HP = { cl: 80, arm: 170, face: 520 };
const osAt = (e, u, v) => [e.x - 121 + u, e.y - 165.5 + v];
function startOssuary() {
  holdTimeline = true; thornsFlag = true;
  showNamePlate('OSSUARY', 'GUARDIAN', 'A WARSHIP GROWN FROM BONE', '#ff6b7e', 3); sfx.alarm();
  const e = spawn({ type: 'ossuary', name: 'OSSUARY', guardian: true, x: 180, y: -230, ty: 150, hp: 0, maxhp: 0, boss: true, big: true, invuln: true, noTouch: true, noSteal: true,
    score: 30000, deathTilt: -1, ph: 0, tt: 0, clock: 0, em: {}, shells: [], stage: 0, stages: 3, childMax: 0, boxes: [], sw: 0, spin: 0,
    deathBoxes: [[0, -20, 80], [-60, 40, 50], [60, 40, 50], [0, 110, 50]],
    update: osUpdate, draw: osDraw,
    onDeath(e) { bigBlast(e.x, e.y + 20, 110, 18); cancelBullets(); bossRef = null; startVictory(e); } });
  underAll(e); bossRef = e; e.song = 'bmatriarch';
  osPhase(e, 1);
}
function osPhase(e, p) {
  e.ph = p; e.tt = 0; e.em = {}; e.pend = false; e.stage = p;
  const part = (k, u, v, hp, r, dy) => { const o = spawn({ type: 'os_part', part: true, parent: e, big: true, noTouch: true, k, u, v, hp, score: p === 1 ? 3000 : 5000, boxes: [],
    update(o, dt) { o.t += dt; [o.x, o.y] = osAt(o.parent, o.u, o.v); }, draw() {}, onDeath: osPartGone }); o.boxes = [[0, dy || 0, r]]; [o.x, o.y] = osAt(e, u, v); };
  if (p === 1) { for (const k in OS_CL) part(k, OS_CL[k][0], OS_CL[k][1], OS_HP.cl, 17); e.childMax = 4 * OS_HP.cl; }
  else if (p === 2) { for (const k in OS_ARM) part(k, OS_ARM[k][0], OS_ARM[k][1], OS_HP.arm, 24); e.childMax = 2 * OS_HP.arm; showBanner('PHASE 2', 'THE CANNONS', '#ffb347', 2.2); }
  else { e.childMax = 0; e.invuln = false; e.hp = e.maxhp = OS_HP.face; e.boxes = [[-2, 2, 26]]; showBanner('PHASE 3', 'THREE FACES', '#ffb347', 2.2); }
}
const osLive = (e, k) => enemies.some(p => p.parent === e && !p.dead && p.k === k);
function osPartGone(o) {
  const e = o.parent;
  partBlast(o.x, o.y, o.k[0] === 'A' ? 24 : 14, o.k[0] === 'A' ? 4 : 2, 0.3);
  (e.lost || (e.lost = [])).push(o.k);
  if (enemies.some(p => p.parent === e && !p.dead && p !== o)) return;
  e.pend = true; flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets(); e.shells = []; shake = Math.max(shake, 0.6); sfx.boom(true, o.x);
  later(1.5, () => { if (e.dead || e.dying) return; osPhase(e, e.ph + 1); });
}
function osUpdate(e, dt) {
  e.t += dt; e.clock += dt;
  e.y += (e.ty - e.y) * Math.min(1, dt * 0.9);
  const sw = [0, 22, 40, 58][e.ph], per = [1, 10, 9, 8][e.ph];
  e.sw += (sw - e.sw) * Math.min(1, dt * 0.8);
  e.x = 180 - e.sw * Math.sin(e.clock * TAU / per);
  // shells: big orbs from the cannons that burst into rice rings
  for (const s of e.shells) { s.t += dt; if (s.t > s.at) { s.done = true; if (eBullets.includes(s.b)) { eBullets.splice(eBullets.indexOf(s.b), 1); explode(s.b.x, s.b.y, 0.6); for (let q = 0; q < 12; q++) eshotX(s.b.x, s.b.y, q * TAU / 12 + s.t, 85, { look: 1 }); } } }
  e.shells = e.shells.filter(s => !s.done);
  if (e.pend || cine || Math.abs(e.y - e.ty) > 14) return;
  e.tt += dt; if (e.tt < 1.0) return;
  const F = OS_FACES.map(([u, v]) => osAt(e, u, v));
  if (e.ph === 1) {
    for (const k of ['TL', 'TR']) if (osLive(e, k)) bioEvery(e, k, 2.4, k === 'TL' ? 0.2 : 1.4, () => {
      const n = (e.em['n' + k] = (e.em['n' + k] || 0) + 1), s = k === 'TL' ? 1 : -1, a0 = Math.PI / 2 + s * (n % 2 ? 0.55 : 0.2);
      for (let band = 0; band < 3; band++) later(band * 0.18, () => { if (e.dead || e.pend || !osLive(e, k)) return; const [x, y] = osAt(e, OS_CL[k][2], OS_CL[k][3]);
        for (let j = 0; j < 7; j++) eshotX(x, y, a0 - 0.45 + j * 0.15 + band * 0.05, 90, { look: 1 }); }); });
    for (const k of ['BL', 'BR']) if (osLive(e, k)) bioEvery(e, k, 1.9, k === 'BL' ? 0.8 : 1.75, () => {
      for (let i = 0; i < 3; i++) later(i * 0.09, () => { if (e.dead || e.pend || !osLive(e, k)) return; const [x, y] = osAt(e, OS_CL[k][2], OS_CL[k][3]); eshotX(x, y, aim(x, y), 165, null, true); }); });   // Dec 13: one dart a burst (was three)
    bioEvery(e, 'lane', 2.6, 1.0, () => bioLane(e, () => osAt(e, ...OS_FACES[1]), 7, 115));   // Dec 13 skimming fix
    bioEvery(e, 'ring', 3.4, 1.6, () => { const [x, y] = F[1]; for (let q = 0; q < 18; q++) eshotX(x, y, q * TAU / 18 + e.tt * 0.2, 55, { look: 0 }); });
  } else if (e.ph === 2) {
    for (const k of ['AL', 'AR']) if (osLive(e, k)) bioEvery(e, k, 2.2, k === 'AL' ? 0.2 : 1.3, () => {
      const [x, y] = osAt(e, OS_ARM[k][2], OS_ARM[k][3]);
      for (const w of [-0.35, 0, 0.35]) { const b = eshotX(x, y, Math.PI / 2 + w + (k === 'AL' ? 0.1 : -0.1), 75, { look: 0 }); if (b) e.shells.push({ b, t: 0, at: rand(1.0, 1.3) }); }
      explode(x, y + 6, 0.5); });
    bioEvery(e, 'wheel', 0.16, 0.5, () => { e.spin += 0.17; const [x, y] = F[1]; for (let a = 0; a < 5; a++) eshotX(x, y, a * TAU / 5 + e.spin, 72, { look: 1 }); });
    bioEvery(e, 'lane', 2.9, 0.6, () => bioLane(e, () => osAt(e, ...OS_MOUTH), 6, 120));   // Dec 13 skimming fix
    bioEvery(e, 'dart', 2.9, 2.0, () => { const [x, y] = osAt(e, ...OS_MOUTH); for (let k = 0; k < 3; k++) later(k * 0.08, () => { if (!e.dead && !e.pend) eshotX(x, y, aim(x, y), 165, null, true); }); });
  } else if (e.ph === 3) {
    bioEvery(e, 'sp', 0.14, 0, () => { e.spin += 0.19; F.forEach(([x, y], i) => { const dir = i === 1 ? -1 : 1; for (let a = 0; a < 2; a++) eshotX(x, y, a * Math.PI + dir * e.spin + i * 0.7, 74, { look: 1 }); }); });
    bioEvery(e, 'orb', 3.0, 1.2, () => { const [x, y] = F[1]; for (let q = 0; q < 12; q++) eshotX(x, y, q * TAU / 12 - e.tt * 0.4, 48, { look: 0 }); });
    bioEvery(e, 'dart', 2.4, 1.0, () => { const [x, y] = osAt(e, ...OS_MOUTH); for (let k = 0; k < 5; k++) later(k * 0.07, () => { if (!e.dead && !e.pend) eshotX(x, y, aim(x, y), 165, null, true); }); });   // Dec 13: one stream of 5 (was two of 7)
    bioEvery(e, 'lane', 2.4, 2.2, () => bioLane(e, () => osAt(e, ...OS_MOUTH), 7, 120));   // Dec 13 skimming fix
  }
  // a destroyed part keeps smouldering
  if (e.lost && Math.random() < dt * 8) { const k = e.lost[Math.floor(Math.random() * e.lost.length)], P = OS_CL[k] || OS_ARM[k], [x, y] = osAt(e, k[0] === 'A' ? P[0] : (k[1] === 'L' ? 34 : 208), k[0] === 'A' ? 262 : P[1]); spark(x, y, 2, '#ffb347', 60); }
}
function osDraw(e) {
  if (!artOk('bio_b4')) return;
  for (const [u, v] of [[55, 74], [187, 74]]) { const [x, y] = osAt(e, u, v); glowDot(x, y, 20 + 4 * Math.sin(e.clock * 11 + u), 'rgba(190,170,255,0.45)'); }   // the engines behind its shoulders
  spr('bio_b4', e.x, e.y, 1, 0);
  for (const k of ['TL', 'BL', 'TR', 'BR', 'AL', 'AR']) if (!(e.lost && e.lost.includes(k))) spr('bio_b4_' + k, e.x, e.y, 1, 0);
  sprGlow('bio_b4_glow', e.x, e.y, 1, 0, 0.8 + 0.5 * Math.sin(e.clock * 4));
  const [mx, my] = osAt(e, ...OS_MOUTH); glowDot(mx, my, (e.ph === 3 ? 18 : 10) + 3 * Math.sin(e.clock * 12), 'rgba(255,154,42,' + (e.ph === 3 ? 0.8 : 0.45) + ')');
}

// about as long as today's Stage 2 (guardian at ~130 s there, with the Broodline hold in the middle)
// Dec 12 (Muse, arranged from Claude's docs/stage2-bio-for-muse.md): seven sections, one idea each — seed rain,
// the shell opens, laser school (Stage 2's one new thing), walls and snakes, the Warden, the family together
// (hive intro, then the twin-Lancer duet), and a hive encore + boss run-in with no gap wider than 4 s.
// Length kept at ~108 s of clock (~215-235 s total). Entries in chronological order: the old array listed the
// 29.5 s Lancer before the 26 s shells, and the sequential runner fired them together as a 3-heavy pile-up.
const TL2B = [
  [1.0, () => showBanner('STAGE 2', 'HIGH ORBIT  ·  BIO ARMOUR TEST', '#9fd8ff', 2.6)],
  // 1 · OPENER — seed rain (teach the pod)
  [2.6, () => podSwarm('rain', 8)],
  [5.5, () => { bioSpear(100); bioSpear(260); }, 'H'],
  [7.5, () => fighterSnake('left', 6)],
  [9.5, () => podSwarm('left', 6)],
  [11.5, () => podSwarm('right', 6)],
  // 2 · FIRST HEAVY — the shell opens (teach the open/shut + platelets)
  [14, () => bioShell(180), 'H'],
  [18, () => { bioSpear(70); bioSpear(180, { ty: 150 }); bioSpear(290); }, 'H'],
  [20.5, () => fighterSnake('right', 6)],
  // 3 · LASER SCHOOL — Stage 2's one new thing (answers the old 20-30 s sap-beam quiet)
  [23, () => podSwarm('rain', 10)],
  [26, () => { bioShell(100, { ty: 115 }); later(1.2, () => bioShell(260, { ty: 140 })); }, 'H'],
  [29.5, () => { showBanner('LASERS', 'RIDE THE BEAM EDGE — IT GRAFTS PLATES', '#ff5ad2', 2.6); bioLancer(180, { hold: 8 }); }, 'H'],
  [33, () => spearRow(4), 'H'],
  [37, () => { podSwarm('left', 6); podSwarm('right', 6); }],
  // 4 · MID-RAMP — walls and snakes
  // Dec 13: the bio gunship (turrets that aim, iris ports, peeling plates) takes the two big lone-heavy slots
  [40, () => { bioGunship(180); bioSpear(60); bioSpear(300); }, 'H'],
  [43.5, () => fighterSnake('both', 5)],
  [46, () => podSwarm('rain', 12)],
  // 5 · MIDBOSS — Bone Warden (holds the clock; leaves after 34 s)
  [50, () => startBioMid()],
  // 6 · POST-MIDBOSS — the family, together (hive intro, then the laser duet)
  [53, () => { bioSpear(90); bioSpear(270); podSwarm('left', 5); }, 'H'],
  [57, () => { bioShell(90); bioShell(270, { ty: 150 }); }, 'H'],
  [62, () => spearRow(5), 'H'],
  [66, () => bioHive(180, { hold: 10 }), 'H'],
  [69, () => { bioGunship(180, { ty: 110 }); bioSpear(70); bioSpear(290); }, 'H'],
  [73, () => { podSwarm('left', 7); podSwarm('right', 7); }],
  [76, () => { bioLancer(85, { hold: 7 }); bioLancer(275, { hold: 7 }); }, 'H'],
  [80, () => spearRow(4), 'H'],
  [82, () => bioShell(180, { ty: 150 }), 'H'],
  // 7 · HIVE ENCORE + BOSS RUN-IN (answers the old 115 s Matriarch gap)
  [83, () => fighterSnake('right', 7)],
  [85, () => { podSwarm('rain', 10); bioSpear(120); bioSpear(240); }, 'H'],
  [89, () => { bioShell(80, { ty: 120 }); bioShell(280, { ty: 145 }); }, 'H'],
  [92, () => bioHive(180, { hold: 10 }), 'H'],
  [95, () => spearRow(5), 'H'],
  [99, () => podSwarm('rain', 12)],
  [102, () => { bioSpear(60, { hp: 22 }); bioSpear(300, { hp: 22 }); podSwarm('left', 5); podSwarm('right', 5); }, 'H'],
  [105, () => fighterSnake('both', 6)],
  [108, () => startOssuary()],
];
// Dec 12 fast pass (Pat 5:48 PM: "Gotta overhaul how the game feels. Need it more frenetic. Fast. Lots of fast feeling
// activity instead of slow plodding along while you dodge slow bullets. Spectacle"): the waves come 20% closer
// together (so they overlap), and between them a stream of popcorn divers (bioPopcornTick) keeps something dying
// every second. The pink graftable bullets keep their speed: grazing needs bullets you can read and catch.
for (const ev of TL2B) if (ev[0] > 1) ev[0] = Math.round((1 + (ev[0] - 1) * 0.8) * 100) / 100;
// Dec 12 (Pat 6:33 PM: bullets "feel random at times"; 7:01 PM "Yup go on"): waves marked 'H' bring heavies (shells,
// carriers, spearheads). The 20% squeeze piled them up (two shells + the laser carrier + a spear row at once, ~140
// bullets). Now the clock waits before an 'H' wave while more than one heavy is still holding on screen (spearheads
// count a third), up to 2 s, so no more than two heavies fire at once. Kill them fast and nothing waits; the popcorn
// keeps coming. (A 3 s wait at one heavy made the stage ~14 s longer in bot runs; this keeps the length.)
let tlWaitT = 0;
function bioHeavyLoad() {
  let n = 0;
  for (const e of enemies) if (!e.dead && !e.gone && e.y > -40 && e.t < e.hold) n += e.type === 'biospear' ? 1 / 3 : (e.type === 'bioshell' || e.type === 'biolancer' || e.type === 'biohive' || e.type === 'biogunship') ? 1 : 0;
  return n;
}
function tlWait(dt) {
  const ev = TIMELINE === TL2B && TIMELINE[evIdx];
  if (!ev || ev[2] !== 'H' || ev[0] > stageT + dt) { tlWaitT = 0; return false; }
  if (tlWaitT < 2 && bioHeavyLoad() > 1.05) { tlWaitT += dt; return true; }
  return false;
}

// ---------- popcorn divers (fast pass) ----------
// Small fast-fighter crescents (bio_ff frames) that rush in on a curve, brake, fire one aimed pink seed, then peel
// off sideways at full speed. Two hits each. They come in threes between the timeline's waves while the screen is
// thin, and stop for the midboss and the boss.
function bioDiver(x0, tx, ty, dir, delay) {
  const e = spawn({ type: 'biodiver', bio: true, small: true, x: x0, y: -40, x0, tx, ty, dir, hp: 2, score: 120, shot: false, ph: 0, vx: 0, vy: 0, wait: delay || 0,
    update(e, dt) {
      e.t += dt; if (e.t < e.wait) { e.y = -60; return; }
      const u = e.t - e.wait;
      if (u < 0.55) {   // rush in: an eased curve from the top edge to the brake point
        const k = u / 0.55, s = 1 - (1 - k) * (1 - k) * (1 - k), px = e.x, py = e.y;
        e.x = e.x0 + (e.tx - e.x0) * s; e.y = -40 + (e.ty + 40) * s;
        e.vx = (e.x - px) / Math.max(dt, 1e-3); e.vy = (e.y - py) / Math.max(dt, 1e-3);
      } else if (u < 0.95) {   // brake and fire once
        e.vx *= Math.pow(0.02, dt); e.vy *= Math.pow(0.02, dt); e.x += e.vx * dt; e.y += e.vy * dt;
        if (!e.shot && u > 0.7) { e.shot = true; const [bx, by] = bioAt(e, 'bio_ff_k3', 41, 77); eshotX(bx, by, aim(bx, by), 125, { look: 0 }); }
      } else {   // peel off sideways and down, accelerating
        const a = Math.min(1, (u - 0.95) * 2);
        e.vx += e.dir * 900 * dt * a; e.vy += 380 * dt * a; e.x += e.vx * dt; e.y += e.vy * dt;
      }
      e.bk = bioBankIdx(e, e.vx, 0.012, 3, dt);
      if (e.y > H + 60 || e.x < fieldL() - 80 || e.x > fieldR() + 80) e.gone = true;
    },
    draw(e) { if (e.t < e.wait) return; spr('bio_ff_k' + (3 + (e.bk || 0)), e.x, e.y, 1, 0); } });
  e.boxes = [[0, 12, 15], [-22, -8, 8], [22, -8, 8]];
  return e;
}
let popT = 0;
function bioPopcornTick(dt) {
  if (!bioLook || stageN !== 2 || state !== 'play' || holdTimeline || bossRef || talk || victory) { popT = 0; return; }
  if ((popT -= dt) > 0) return;
  let small = 0; for (const e of enemies) if (e.bio && !e.big && !e.dead) small++;
  if (small > 9) { popT = 0.4; return; }
  popT = rand(1.3, 1.9);
  const side = Math.random() < 0.5 ? -1 : 1, cx = rand(fieldL() + 90, fieldR() - 90), ty = rand(130, 230);
  for (let i = 0; i < 3; i++) {   // a V of three: the leader deepest
    const off = (i - 1) * 46, x0 = cx + off * 1.6 + side * 60;
    bioDiver(x0, cx + off, ty - Math.abs(i - 1) * 26, off === 0 ? side : Math.sign(off), i === 1 ? 0 : 0.08);
  }
}

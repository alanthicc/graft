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
// Dec 16 (Pat flight verdict): calligraphy comma REVERTED — pink aimed past the core let him stand still
// to Ossuary half-health. Popcorn pink aims at you again; stillness must be punished. Red stays aimed.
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
  // Dec 13: the rings are set (one seed straight down, the second a half step round), the popcorn holds off while they
  // spread, and the pods come down as a V
  if (x !== undefined) for (const [d, n, sp, o] of [[0.6, 20, 62, 0], [1.4, 24, 74, 0.5]]) later(d, () => { for (let q = 0; q < n; q++) eshotX(x, y, Math.PI / 2 + (q + o) * TAU / n, sp, { look: 0 }); });
  bioQuiet(3.2);
  later(2.2, () => podForm('v', 7));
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
      // Dec 15: the red pair punctuates AFTER the wedge has passed (tt 2.3, was 1.0 mid-wedge)
      if (thornsOn() && !e.darted && e.tt >= 2.3) { e.darted = true; for (const u of [10, 89]) { const [bx, by] = bioAt(e, 'bio_r4', u, 122); eshotX(bx, by, aim(bx, by), 230, null, true); } }
    },
    draw(e) {   // banks into its sway with frames rendered in Blender (bio_r4_k0..k6 = -30..+30 degrees, k3 level)
      const k = 'bio_r4_k' + (3 + (e.bk || 0));
      spr(k, e.x, e.y, 1, 0); sprGlow(k + '_glow', e.x, e.y, 1, 0, 0.7 + 0.4 * Math.sin(e.t * 5 + e.ph)); } });
  e.boxes = [[0, -12, 30], [0, -56, 16], [0, 30, 18]];
  return e;
}
// Dec 13: a row is a formation (kill it all for the wipe bonus); it drops in from the middle out, the middle highest,
// so its wedges make spokes that close on you
function spearRow(n) {
  n = n || 4; const fm = bioForm(n, 'WING', 300), h = (n - 1) / 2;
  for (let i = 0; i < n; i++) later(Math.abs(i - h) * 0.22, () => bioJoin(bioSpear(50 + i * (260 / Math.max(1, n - 1)), { ty: 85 + Math.abs(i - h) * 28 }), fm));
}
function spearPair(x, o) { const fm = bioForm(2, 'WING', 300); for (const s of [-1, 1]) bioJoin(bioSpear(180 + s * x, o), fm); }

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
      if (e.rig && rigDraw(e)) { rigShellCues(e); return; }   // Dec 17: rigged hull (09e-rig.js), test build only; false = draw the sprite below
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
  e.rig = o.rig && RIG_SRC[o.rig] ? o.rig : null;   // a rig only where the build carries its data (test page)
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
// Holds the stage like the Broodline does. Two cannon arms and an eye in the hollow. Dec 13: its fight is in
// 11a7-bio-waves.js (wardenUpdate / wardenDraw / wardenKill): an entrance that locks in with a bloom, three acts that
// follow its health with an arm torn off at each third, glowing seams as it is hurt, and a rewarding kill.
// It leaves after 36 s if it isn't down.
function startBioMid() {
  holdTimeline = true;
  sfx.alarm();   // Dec 14 (Pat): no banner for the Warden, or when it is down
  const e = spawn({ type: 'biomid', name: 'BONE WARDEN', bio: true, big: true, boss: true, x: 180, y: -140, ty: 150, hp: 460, score: 12000, em: {}, tt: 0, spin: 0, life: 36,
    deathTilt: -1, update: wardenUpdate, draw: wardenDraw,
    onDeath(e) { if (stageStats) stageStats.wardenDown = true; holdTimeline = false; bossRef = null; flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets(); wardenKill(e); bigBlast(e.x, e.y, 70, 10); bioAfterWarden(e.x, e.y + 20); } });
  e.boxes = [[-2, 18, 34], [0, -40, 38], [-62, 82, 16], [62, 82, 16]];
  wardenInit(e);
  bossRef = e;
}
// Dec 14 (Pat via Muse: the Warden is far too easy for a mid-boss, but he likes the variety, so it shows up once in
// the waves): the elite Warden. Same ship and the same arm breaks, but it doesn't stop the clock, has no boss bar, and
// climbs away after 18 s if it is still up. The waves keep coming around it (it counts as one heavy).
// Dec 16 (Pat): a regular enemy now, so no boss treatment at all. No warning alarm (the heavy entrance chevron
// marks it like the shell, Lancer and gunship), no boss flag (no staged death, rage, boss buds or boss impact),
// and its death is a readable heavy kill: bone burst, ring and seed rings, with no white wash, no bullet cancel
// and no slowdown beyond the standard big-enemy impact every heavy gets.
function wardenWave(x) {
  const e = spawn({ type: 'biomid', name: 'BONE WARDEN', elite: true, bio: true, big: true, x: x || 180, y: -140, ty: 130, hp: 300, score: 8000, em: {}, tt: 0, spin: 0, life: 18, hold: 18,
    deathTilt: -1, update: wardenUpdate, draw: wardenDraw,
    onDeath(e) { if (stageStats) stageStats.wardenDown = true; wardenKill(e);
      for (const [d, n, sp, o] of [[0.6, 20, 62, 0], [1.4, 24, 74, 0.5]]) later(d, () => { for (let q = 0; q < n; q++) eshotX(e.x, e.y + 20, Math.PI / 2 + (q + o) * TAU / n, sp, { look: 0 }); }); } });
  e.boxes = [[-2, 18, 34], [0, -40, 38], [-62, 82, 16], [62, 82, 16]];
  wardenInit(e);
  return e;
}

// about as long as today's Stage 2 (guardian at ~130 s there, with the Broodline hold in the middle)
// Dec 12 (Muse, arranged from Claude's docs/stage2-bio-for-muse.md): seven sections, one idea each — seed rain,
// the shell opens, laser school (Stage 2's one new thing), the gunship, the Ossuary mid-boss, the family
// together (braid, Warden wave elite, twin-Lancer duet), and the Admiral run-in with no gap wider than 4 s.
// Clock ends 92.8 s (Dec 14 evening boss gates, below). Entries in chronological order: the old array listed the
// 29.5 s Lancer before the 26 s shells, and the sequential runner fired them together as a 3-heavy pile-up.
// Dec 13 (Pat: waves "felt random at times"; "frenetic, fast, spectacle"): re-cut with a rhythm. Every section has
// one idea; formations enter in shapes (11a7-bio-waves.js); a short breather (bioQuiet: the popcorn holds 1.8-3 s
// and nothing new comes) stands before each heavy hit; the run-in to each boss climbs with no gap. The times below
// are the final clock (the 20% squeeze of the Dec 12 fast pass is folded in). Clock: Ossuary mid-boss at 44.0, Admiral at 92.8 (boss gates + rec 4 shift, Dec 14 evening).
const TL2B = [
  [1.0, () => showBanner('STAGE 2', 'HIGH ORBIT  ·  BIO ARMOUR TEST', '#9fd8ff', 2.6)],
  // 1 · HOOK — squadrons from the first second, a loop pair, a pod V, a sweep from each side, the first spears
  [1.4, () => diverV(W / 2, 5, 1)],
  [2.8, () => { loopChain(W / 2 - 100, 5, 1); later(0.5, () => loopChain(W / 2 + 100, 5, -1)); }],
  [5.0, () => podForm('v', 7)],
  [6.4, () => sweepLine(-1, 7, 140)],
  [8.0, () => spearPair(90), 'H'],
  [9.4, () => sweepLine(1, 7, 190)],
  [10.6, () => supplyPod(64)],   // Dec 13 overnight: destructibles come to the bio stage (Batsugun secret-hunting) — a plain pod drifting through the shell section, medals for whoever breaks off to shoot it
  [11.2, () => bioQuiet(3.0)],   // rec 5: staged arrival — heavy enters inside the hush, popcorn held ~1.4 s past entry so its first pattern reads solo,
  // 2 · THE SHELL OPENS — one shell, pods down both its sides, a mirrored snake, a spear V, then an X of fliers
  [12.8, () => bioShell(180, { rig: 'kagura' }), 'H'],   // Dec 17 (Pat: Kagura "Absolutely great"): the first heavy flies Codex's rigged hull
  [14.2, () => sutureZipper(6)],   // Dec 16: Suture Zipper taught beside the shell (was pod columns)
  [16.6, () => fighterSnake('both', 5)],
  [18.2, () => spearRow(3), 'H'],
  [20.0, () => crossPair(5)],
  [21.4, () => bioQuiet(2.8)],   // rec 5: as 11.2 — Lancer gets ~1.4 s of beam teaching before popcorn resumes,
  // 3 · LASER SCHOOL — Stage 2's one new thing; pods drift across the beams, then two sweeps, then a spear row
  // Dec 13 overnight (Claude's lever): the spear row used to land at 28.4, 5.6 s after the first beam — too soon
  // to have learned riding the edge. The gentle sweeps come first now; the spear row is the graduation at 30.6,
  // as the carrier leaves, giving ~7.8 s of beam teaching before real bullets.
  [22.8, () => { showBanner('LASERS', 'RIDE THE BEAM EDGE — IT GRAFTS PLATES', '#ff5ad2', 2.6, { dip: true }); bioLancer(180, { hold: 8 }); }, 'H'],
  [25.0, () => podForm('left', 6)],
  [26.8, () => podForm('right', 6)],
  [28.6, () => { sweepLine(-1, 6, 150); later(0.9, () => sweepLine(1, 6, 210)); }],
  [30.6, () => spearRow(4), 'H'],
  [32.0, () => bioQuiet(1.8)],
  // PARKED Dec 14 (Pat: reset — look not settled, needs work). Sower solo was here at 32.4; function/art kept in 11a4b, not deleted.
  // 4 · THE GUNSHIP — walls and snakes, then the crescendo into the mid-boss: loops, a pod zip, V after V, a hush
  [33.4, () => bioGunship(180), 'H'],   // rec 3: solo intro — spear pair dropped (spears well taught by now); snake at 35.8 is light support after its first port cycle starts
  [35.8, () => fighterSnake('both', 5)],
  [37.2, () => podForm('zip', 10)],
  [38.6, () => { loopChain(W / 2 - 110, 5, 1); loopChain(W / 2 + 110, 5, -1); }],
  [39.8, () => { diverV(W / 2 - 120, 5, -1); later(0.6, () => diverV(W / 2 + 120, 5, 1)); }],
  [41.0, () => bioQuiet(3), 'B'],   // 'B': boss gate (below) — hush waits for prior heavies to clear/exit, capped; then a true 3 s hush
  // 5 · MIDBOSS — the Ossuary (Dec 14 reshuffle, Pat via Muse: the Warden was far too easy as the mid-boss). Holds the clock.
  [44.0, () => startOssuaryMid()],
  // 6 · THE FAMILY TOGETHER — spears and a pod line, mirrored shells, a spear row, a braid, the Warden, the duet
  [46.6, () => { spearPair(90); podForm('left', 5); }, 'H'],
  [49.4, () => { bioShell(90); bioShell(270, { ty: 150 }); }, 'H'],
  [53.0, () => crossPair(5)],
  [54.2, () => spearRow(5), 'H'],
  [55.8, () => vault(262, { ty: 200, hold: 3.5 })],   // Dec 13 overnight vault before braid/Warden; rec 6: hold 6->3.5 so it stops lingering over the braid and is falling away before the Warden enters — spend plates here or keep them
  // PARKED Dec 14 (Pat: reset — look not settled, needs work). Cantor solo was here at 54.4; function/art kept in 11a4b, not deleted.
  [56.6, () => bioQuiet(2)],
  // PARKED Dec 14 (Pat: reset — not in love with the design). Hive carrier was here at 55.8; bioHive/art kept in 11a4, not deleted. Later waves moved earlier to close the gap.
  [57.8, () => bioBraid(4)],   // Dec 14 waves pass: a braid of fliers drops a corkscrew of seeds down the middle (was a sweep line)
  // Dec 14 evening (Pat flew it: "Warden gets a little overcrowded, waves mush over each other; add strategic
  // slices of seconds by all means"): the braid tail, Warden + spear pair at once, pods and the duet all landed
  // inside 8 s. Now each idea gets its own beat, per the research (one readable shape at a time, staged
  // arrivals): hush while the braid exits, Warden solo with popcorn held, spear pair as a second beat once he
  // is read, pods as recovery, hush, then the duet. Everything from the duet on shifted +3.6 s then.
  // Claude's review same evening: he can live 18 s, so the 68.8 hush is gated on his death/exit (cap 4 s, 'W'
  // in tlWait below) — a slow kill no longer gets the duet on top of him, and popcorn keeps coming while it holds.
  [60.6, () => bioQuiet(1.8)],
  [62.2, () => { wardenWave(180); bioQuiet(3); }, 'H'],   // Dec 14: the Bone Warden once in the waves (was the gunship here); climbs away after 18 s
  [65.6, () => spearPair(110), 'H'],   // rec 4: Warden solo 2.4->3.4 s, popcorn hush ends first; everything from pods on +1.0 s
  [67.2, () => { podForm('left', 6); podForm('right', 6); }],
  [68.0, () => supplyPod(296, { bounty: 'b2_pod' })],   // Dec 13 overnight: an edge pod to tempt you out of the duet's safe lanes
  [68.8, () => bioQuiet(2.6), 'W'],   // rec 5: duet staged arrival, popcorn held ~1.4 s past entry,   // 'W': duet gate (below) — the hush waits for the Warden, capped
  [70.0, () => { bioLancer(85, { hold: 7 }); bioLancer(275, { hold: 7 }); }, 'H'],
  // Dec 14 evening (pacing audit rec 2, Pat picked it): the duet follow-up could triple-stack for a slow
  // player — duet (load 2, hold to 77.0) + spear row 73.2 + shell 74.8, and the plain 'H' gate (cap 2 s)
  // could only buy 2 s against a 7 s hold. The two follow-up waves get stronger gates ('D'/'d' in tlWait):
  // the spear row waits up to 4 s while load > 1.05 (both Lancers still up), and the shell waits up to 4 s
  // while load > 1.4 — spears alone (4 x 1/3) may stack with it, a Lancer plus spears may not. Fast duet
  // kill: nothing waits and the timing is unchanged. Popcorn keeps coming during any hold, as with 'W'/'B'.
  [73.2, () => spearRow(4), 'D'],
  [74.8, () => bioShell(180, { ty: 150 }), 'd'],
  // 7 · RUN-IN — everything at once and climbing: snakes, a pod zip under spears, shells, a spear row,
  // then a last barrage of formations, a hush, and the Admiral
  [75.8, () => fighterSnake('right', 7)],
  [77.2, () => { podForm('zip', 10); spearPair(60); }, 'H'],
  [80.4, () => { bioShell(80, { ty: 120 }); bioShell(280, { ty: 145 }); }, 'H'],
  // PARKED Dec 14 (Pat: reset — not in love with the design). Hive carrier was here at 78.4; bioHive/art kept in 11a4, not deleted. Later waves moved earlier to close the gap.
  [82.8, () => spearRow(5), 'H'],
  [84.6, () => latticeVeil()],   // Dec 16: Lattice Veil replaces the loop chains — counter-turning sheets, thread the diamonds
  [85.8, () => { spearPair(120, { hp: 22 }); sutureZipper(5, true); }, 'H'],   // Dec 16: zipper callback, mirrored, in the run-in
  [87.4, () => fighterSnake('both', 6)],
  // Dec 14 evening (pacing audit rec 7, Pat picked it): the feed pod shared its beat with the 87.6 sweeps,
  // leaving ~1 s to decide before the hush — and the sweeps themselves fired their seed curtain at ~90,
  // inside the pre-boss hush. Sweeps dropped, feed pod 1 s earlier: the snake is the last traffic, then
  // 2 s of clock to read the gold glint and choose (shoot it open, or enter naked) before the hush.
  [87.8, () => supplyPod(180, { core: true })],   // Dec 13 overnight: the run-in strips every plate (bot: 0 left in 10/10 runs at the boss), so the feed belongs HERE — a graft-core pod before the hush, shoot it open and enter the Admiral with a ring of plates, or ignore it and enter naked. It glints gold for those who look.
  [89.8, () => bioQuiet(3), 'B'],   // 'B': boss gate — as at 41.0; true 3 s hush before the Admiral
  [92.8, () => startCrown()],   // Dec 14: THE PALE ADMIRAL, end boss (couched for wow factor/credits, Pat; rig + scene in)
];
// Dec 12 (Pat 6:33 PM: bullets "feel random at times"; 7:01 PM "Yup go on"): waves marked 'H' bring heavies (shells,
// carriers, spearheads). The 20% squeeze piled them up (two shells + the laser carrier + a spear row at once, ~140
// bullets). Now the clock waits before an 'H' wave while more than one heavy is still holding on screen (spearheads
// count a third), up to 2 s, so no more than two heavies fire at once. Kill them fast and nothing waits; the popcorn
// keeps coming. (A 3 s wait at one heavy made the stage ~14 s longer in bot runs; this keeps the length.)
let tlWaitT = 0;
function bioHeavyLoad() {
  let n = 0;
  for (const e of enemies) if (!e.dead && !e.gone && e.y > -40 && e.t < e.hold) n += e.type === 'biospear' ? 1 / 3 : (e.type === 'bioshell' || e.type === 'biolancer' || e.type === 'biohive' || e.type === 'biogunship' || e.type === 'biomid' || e.type === 'biosower' || e.type === 'biocantor') ? 1 : 0;
  return n;
}
function tlWait(dt) {
  const ev = TIMELINE === TL2B && TIMELINE[evIdx];
  if (!ev || ev[0] > stageT + dt) { tlWaitT = 0; return false; }
  // Dec 14 evening (Claude's review of the spacing pass, Pat approved "if it doesn't make a lull"): the duet gate.
  // The Warden lives up to 18 s from 62.2, so a slow kill got the duet overlap back at 70.0. The clock now holds
  // before the 67.8 hush until the wave Warden is dead or climbing away, capped at 4 s so it never stalls; then
  // the hush starts when he's gone. No lull: this is tlWait, not holdTimeline, so the popcorn squads keep coming
  // at their normal rate during the hold (no bioQuiet until the hush itself), and the pods/supply at 67.2/68.0
  // already arrived on time — only the duet and everything after it wait. Fast kill: nothing waits.
  // Dec 14 evening (pacing audit rec 1, Pat: "Yup do it"): boss gates. Both boss entries were ungated — an
  // unkilled gunship (33.4 + 9 s hold) was still firing into the Ossuary's entrance, run-in shells/spears
  // could be up at the Admiral, and the pre-boss hush was 1.0-1.2 s of clock against the 3-4 s research
  // rule (bioQuiet only holds popcorn). Now the pre-boss hush itself is gated 'B': the clock holds before
  // it while any heavy is still holding/firing (bioHeavyLoad > 0; past hold they exit and stop firing),
  // capped at 4 s so it never stalls, popcorn keeping coming during the hold (no lull, as the duet gate).
  // Once clear (or capped) the hush runs a true 3 s of clock before the boss entry: 41.0 -> Ossuary 44.0
  // (everything after shifted +2 s to keep the post-boss gap), 89.8 -> Admiral 92.8. Fast kills: the gate
  // may still wait out a live heavy's hold — that is the point — but never past the cap.
  if (ev[2] === 'B') {
    if (bioHeavyLoad() > 0 && tlWaitT < 4) { tlWaitT += dt; return true; }
    tlWaitT = 0; return false;
  }
  if (ev[2] === 'W') {
    const wardenUp = enemies.some(e => e.type === 'biomid' && e.elite && !e.dead && !e.gone && !e.leaving);
    if (wardenUp && tlWaitT < 4) { tlWaitT += dt; return true; }
    tlWaitT = 0; return false;
  }
  // Dec 14 evening (pacing audit rec 2): duet follow-up gates, see the timeline note at 73.2. 'D' (spear
  // row) is the 'H' rule with the cap raised to 4 s, enough to outlast the duet's hold; 'd' (shell) also
  // caps at 4 s but only waits above load 1.4, so the spear row alone does not delay it — only a surviving
  // Lancer on top of the spears does. Either way the three shapes cannot all fire at once.
  if (ev[2] === 'D' || ev[2] === 'd') {
    const thr = ev[2] === 'D' ? 1.05 : 1.4;
    if (bioHeavyLoad() > thr && tlWaitT < 4) { tlWaitT += dt; return true; }
    tlWaitT = 0; return false;
  }
  if (ev[2] !== 'H') { tlWaitT = 0; return false; }
  if (tlWaitT < 2 && bioHeavyLoad() > 1.05) { tlWaitT += dt; return true; }
  // Dec 14 prototype (Sower/Cantor PARKED later Dec 14, Pat reset — neither spawns now, so this never fires;
  // kept for their return): a solo intro holds the clock (up to 14 s) before the next heavy wave, so the new
  // pattern is read alone without shifting any later timeline time.
  const solo = enemies.some(e => !e.dead && !e.gone && e.y > -40 && e.t < e.hold && (e.type === 'biosower' || e.type === 'biocantor'));
  if (solo && tlWaitT < 14) { tlWaitT += dt; return true; }
  return false;
}

// ---------- popcorn divers (fast pass) ----------
// Small fast-fighter crescents (bio_ff frames) that rush in on a curve, brake, fire one pink seed past you (comma), then peel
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
        if (!e.shot && u > 0.7) { e.shot = true; const [bx, by] = bioAt(e, 'bio_ff_k3', 41, 77); eshotX(bx, by, aim(bx, by), 110, { look: 0 }); }   // aimed at you (comma reverted Dec 16)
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
  if (!bioLook || stageN !== 2 || state !== 'play' || holdTimeline || bossRef || talk || victory) { popT = 0; popQuietT = 0; return; }
  if (popQuietT > 0) { popQuietT -= dt; popT = Math.max(popT, 0.5); return; }   // Dec 13: a breather
  if ((popT -= dt) > 0) return;
  let small = 0; for (const e of enemies) if (e.bio && !e.big && !e.dead) small++;
  if (small > 9) { popT = 0.4; return; }
  popT = 1.6;
  bioPopSquad();   // Dec 13: a fixed rotation of designed squadrons (11a7), not a V at a random spot
}

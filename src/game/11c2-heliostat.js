// ---------- HELIOSTAT (v36), Stage 3's guardian, in place of the Corona ----------
// A mirror-crane battleship that has learned to hold sunlight. A great lens tower stands amidships; two jointed crane
// arms reach out from bastions on its shoulders, each holding a faceted mirror. The hull is built in two halves on a
// centre seam over a caged sun.
//  phase 1, the mirrors: the arms swing on their joints. Every few seconds the lens throws a beam into one mirror,
//    and the mirror throws it on down the screen, sweeping as the arm moves. The lens spits fans of sun diamonds and
//    the broadside batteries cross needles. The hull is shut; only the mirrors take damage. A shot-out mirror leaves
//    its arm hanging and its bastion firing diamond bursts.
//  phase 2, the reactor: with both mirrors gone, the hull halves slide apart and the caged sun is the target. It
//    throws sunspots that burst into rings of diamonds, star shells, and a slow wheel of beams.
//  phase 3, supernova: the halves split wider and everything comes faster: prominences, spokes, sweeping beams, flares.
// Positions are game units from the ship's centre (design units * 0.85); sprites are drawn at HS_K.
const HS_K = ENEMY_S * BOSS_S;
const HS = { sh: [71.4, -22.1], lens: [0, -34], core: [0, 3.4], A1: 39.1, A2: 34, MW: 19, bat: [[51, -2], [46, 12], [41, 26]], col: '#ffc04a' };
// the arm on side sd (1 right, -1 left): shoulder, elbow, wrist and mirror, and the two segment angles
function hsArm(e, sd) {
  const ph = e.armT + (sd > 0 ? 0 : 1.9), limp = e.limp[sd > 0 ? 1 : 0];
  let a1 = 0.32 + Math.sin(ph * 0.62) * 0.36, b = 0.8 + Math.sin(ph * 1.05 + 0.6) * 0.42;
  if (limp > 0) { a1 = a1 + (1.25 - a1) * limp; b = b + (0.35 - b) * limp; }
  const A1 = sd > 0 ? a1 : Math.PI - a1, A2 = sd > 0 ? a1 + b : Math.PI - a1 - b;
  const sx = e.x + sd * (HS.sh[0] + e.split), sy = e.y + HS.sh[1];
  const ex = sx + Math.cos(A1) * HS.A1, ey = sy + Math.sin(A1) * HS.A1;
  const wx = ex + Math.cos(A2) * HS.A2, wy = ey + Math.sin(A2) * HS.A2;
  return { sx, sy, ex, ey, wx, wy, mx: wx + Math.cos(A2) * HS.MW, my: wy + Math.sin(A2) * HS.MW, a1, b, A1, A2 };
}
// a sunspot: a slow glowing orb that brakes, then bursts into a ring of sun diamonds with a gap toward you
function hsSunspot(x, y, a, n, spd) {
  const b = eshotX(x, y, a, spd || 120, { acc: -110, minS: 14, pop: 1.05, onPop: (s) => {
    const off = gapOn(s.x, s.y, n);
    for (let i = 1; i < n; i++) eshotX(s.x, s.y, off + i * TAU / n, 74, { look: 3 });
    spark(s.x, s.y, 6, '#ffd27a', 90);
  } });
  if (b) { b.look = 2; b.r = 5.5; }
  return b;
}
// the Heliostat's own versions of the star's patterns, all in sun diamonds
function hsStar(x, y, rot) { for (let i = 0; i < 10; i++) { const a = rot + i * TAU / 10; eshotX(x, y, a, 78, { look: 3 }); eshotX(x, y, a + TAU / 20, 108, { look: 3 }); } }
function hsSpokes(x, y, n, rot) { for (let i = 0; i < n; i++) { const a = rot + i * TAU / n; for (let j = 0; j < 3; j++) eshotX(x, y, a, 84 + j * 22, { look: j ? 3 : 5 }); } }
function hsProminence(x, y, a) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) eshotX(x, y, a, 120 - i * 9, { av: s * 1.7, avT: 1.25, look: 3 }); }
// the lens throws a beam into a mirror, and the mirror throws it on down the screen
function hsReflect(e, n, sd) {
  if (!n || n.dead) return;
  const L = hsArm(e, sd), lx = e.x + HS.lens[0], ly = e.y + HS.lens[1];
  const feed = laser(e, { ox: HS.lens[0], oy: HS.lens[1], a: Math.atan2(L.my - ly, L.mx - lx), len: Math.hypot(L.mx - lx, L.my - ly), warn: 0.75, burn: 2.6, w: 3, col: HS.col, track: false });
  feed.mirror = n; feed.feed = true;
  const swing = (player.x < n.x ? -1 : 1) * (e.stage3 ? 0.5 : 0.32);
  laser(n, { warn: 0.75, burn: 2.6, w: 3.5, col: HS.col, av: swing, lock: 0.55, quiet: true });
  e.lensHot = 1;
}
function startHeliostat() {
  holdTimeline = true;
  const m = spawn({ type: 'helio', name: 'THE HELIOSTAT', song: 'bcorona', x: 180, y: -120, hp: 260, boss: true, big: true, score: 50000, phase: 'enter', stage: 1,
    armT: 0, split: 0, splitTo: 0, limp: [0, 0], lensHot: 0, beamT: 2.4, side: 1, fanT: 1.5, batT: 2, burstT: 2.4, shotT: 1, t2: 2, t3: 3, lzT: 3, spin: 0, childMax: 0,
    boxes: [[0, 0, 40 / HS_K], [-46 / HS_K, -14 / HS_K, 22 / HS_K], [46 / HS_K, -14 / HS_K, 22 / HS_K]],
    update(e, dt) {
      e.t += dt; e.armT += dt * (e.stage === 1 ? 1 : 1.6); e.spin += dt * (e.stage === 3 ? 1.6 : 0.8);
      e.lensHot = Math.max(0, e.lensHot - dt * 0.6);
      e.split += (e.splitTo - e.split) * Math.min(1, dt * 2.2);
      for (const i of [0, 1]) if (e.limp[i] > 0 && e.limp[i] < 1) e.limp[i] = Math.min(1, e.limp[i] + dt * 1.5);
      // a feed beam stays on its mirror as the arm swings, and dies with it
      for (const h of hazards) if (h.feed && h.src === e) {
        if (h.mirror.dead) { h.dead = true; continue; }
        const lx = e.x + HS.lens[0], ly = e.y + HS.lens[1]; h.a = Math.atan2(h.mirror.y - ly, h.mirror.x - lx); h.len = Math.hypot(h.mirror.x - lx, h.mirror.y - ly);
      }
      if (e.phase === 'enter') {
        e.y += (168 - e.y) * Math.min(1, dt * 0.9); e.invuln = true;
        if (e.y > 160 && !(cine && cine.t < CINE_LEN)) {
          e.phase = 'fight'; e.t = 0; e.hp = 0; e.maxhp = 0; e.childMax = 2 * 85;
          for (const sd of [-1, 1]) spawn({ type: 'hs_mirror', part: true, bigPart: true, parent: e, sd, x: e.x, y: e.y, hp: 85, score: 4000, boxes: [[0, 0, 12 / HS_K]],
            update(n) { const L = hsArm(n.parent, n.sd); n.x = L.mx; n.y = L.my; n.ang = L.A2; },
            onDeath(n) {
              const mm = n.parent; explode(n.x, n.y, 1.6, '#cfe8ff'); spark(n.x, n.y, 14, '#e8f6ff', 160);
              mm.limp[n.sd > 0 ? 1 : 0] = 0.01;
              if (!enemies.some(o => o.parent === mm && !o.dead && o !== n)) hsOpen(mm);
              else showToast('A MIRROR SHATTERS', '#ffc04a');
            },
            draw() {} });
        }
        return;
      }
      e.x = 180 + Math.sin(e.t * 0.3) * (e.stage === 1 ? 24 : 44);
      e.y = 168 + Math.sin(e.t * 0.55) * 10;
      const lx = e.x + HS.lens[0], ly = e.y + HS.lens[1];
      if (e.stage === 1) {
        const mirrors = enemies.filter(o => o.parent === e && !o.dead);
        // the lens and its mirrors: one reflection at a time, swapping sides
        e.beamT -= dt;
        if (e.beamT <= 0 && mirrors.length) {
          e.beamT = mirrors.length > 1 ? 5.2 : 4.2;
          let n = mirrors.find(o => o.sd === e.side) || mirrors[0]; e.side = -n.sd;
          hsReflect(e, n, n.sd);
        }
        // fans of sun diamonds from the lens
        e.fanT -= dt;
        if (e.fanT <= 0) { e.fanT = 1.9; const c = aim(lx, ly); for (let k = -2; k <= 2; k++) eshotX(lx, ly, c + k * 0.2, 118 - Math.abs(k) * 6, { look: 3 }); }
        // the broadside batteries cross needles in from both flanks
        e.batT -= dt;
        if (e.batT <= 0) {
          e.batT = 2.7; e.batN = (e.batN || 0) + 1; const b = HS.bat[e.batN % 3];
          for (const sd of [-1, 1]) { const x = e.x + sd * (b[0] + e.split), y = e.y + b[1]; for (let k = 0; k < 3; k++) eshotX(x, y, Math.PI / 2 - sd * (0.5 - k * 0.12), 140 + k * 12, { look: 5 }); }
        }
        // a bastion whose mirror is gone fires bursts of diamonds
        e.burstT -= dt;
        if (e.burstT <= 0) {
          e.burstT = 2.4;
          for (const sd of [-1, 1]) if (!mirrors.some(o => o.sd === sd)) { const x = e.x + sd * HS.sh[0], y = e.y + HS.sh[1], c = aim(x, y); for (let k = -1; k <= 1; k++) eshotX(x, y, c + k * 0.24, 130, { look: 3 }); }
        }
      } else if (e.stage === 2) {
        const cx = e.x + HS.core[0], cy = e.y + HS.core[1];
        e.shotT -= dt; e.t2 -= dt; e.lzT -= dt;
        if (e.shotT <= 0) { e.shotT = 1.8; const c = aim(cx, cy); for (const k of [-0.45, 0.45]) hsSunspot(cx, cy, c + k, 9); }
        if (e.t2 <= 0) { e.t2 = 3.4; hsStar(cx, cy, e.spin); }
        if (e.lzT <= 0) { e.lzT = 7; e.lzN = (e.lzN || 0) + 1; laserSpokes(e, 4, { oy: HS.core[1], a: aim(cx, cy) + Math.PI / 4, av: (e.lzN % 2 ? 1 : -1) * 0.38, burn: 2.6, w: 4, col: '#ffb347' }); }
      } else {
        const cx = e.x + HS.core[0], cy = e.y + HS.core[1];
        e.shotT -= dt; e.t2 -= dt; e.t3 -= dt;
        if (e.shotT <= 0) { e.shotT = 1.25; e.alt = (e.alt || 0) + 1; if (e.alt % 2) for (let i = 0; i < 3; i++) hsProminence(cx, cy, e.spin + i * TAU / 3); else hsSpokes(cx, cy, 12, e.spin); }
        if (e.t2 <= 0) {
          e.t2 = 3; e.fl3 = (e.fl3 || 0) + 1;
          if (e.fl3 % 2) flare(clamp(player.y, 260, 600), { quiet: true, warn: 1.2 });
          else { const side = player.x < e.x ? 1 : -1; laser(e, { oy: HS.core[1], a: Math.PI / 2 + side * 0.3, av: side * 0.45, warn: 1, burn: 2, w: 4, col: '#ffb347', sow: 0.26, step: 60 }); }
        }
        if (e.t3 <= 0) { e.t3 = 2.6; hsSunspot(cx, cy, aim(cx, cy), 11, 140); }
      }
    },
    rageFire(e) { for (let i = 0; i < 12; i++) eshotX(e.x, e.y + HS.core[1], (e.rageRot || 0) + i * TAU / 12, 92, { look: 3 }); },
    onZero(e) {
      if (e.stage !== 2) return false;
      e.stage = 3; e.stage3 = true; e.hp = e.maxhp = 220; e.shotT = 0.8; e.t2 = 1.5; e.t3 = 1; e.splitTo = 24;
      cancelBullets(); hazards = []; flash = Math.max(flash, 0.4); shake = Math.max(shake, 0.5);
      showBanner('SUPERNOVA', 'THE SUN IS BREAKING ITS CAGE', '#fff0b0', 2.2);
      return true;
    },
    onDeath(e) {
      for (const o of enemies) if (o !== e && !o.dead) { o.dead = true; explode(o.x, o.y, o.big ? 1.4 : 0.8); }
      hazards = []; flash = Math.max(flash, 0.8);
      for (const sd of [-1, 1]) later(0.15, () => explode(e.x + sd * 60, e.y - 10, 1.8, '#ffc04a'));
      bigBlast(e.x, e.y, 46, 16); cancelBullets(); bossRef = null;
      startVictory(e);
    },
    draw: drawHeliostat });
  bossRef = m;
  bossIntro(m, 'STAGE 3 GUARDIAN', 'It catches the sun and throws it', '#ffb347');
}
// both mirrors gone: the hull splits and the reactor is bare
function hsOpen(e) {
  e.stage = 2; e.invuln = false; e.childMax = 0; e.hp = e.maxhp = 260; e.splitTo = 15; e.shotT = 1.4; e.t2 = 2.5; e.lzT = 3.5;
  e.boxes = [[0, HS.core[1], 17]];
  cancelBullets(); hazards = hazards.filter(h => h.src !== e); shake = Math.max(shake, 0.5); sfx.alarm();
  showBanner('THE HULL SPLITS', 'STRIKE THE CAGED SUN', '#ffb347', 2.2);
}
// ---------- drawing ----------
function hsSpr(k, x, y, rot, flip) { ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -HS_K : HS_K, HS_K); spr(k, 0, 0, 1, rot || 0.0001); ctx.restore(); }
function hsGlow(k, x, y, rot, flip, a) { if (!artOk(k)) return; ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -HS_K : HS_K, HS_K); sprGlow(k, 0, 0, 1, rot || 0.0001, a); ctx.restore(); }
function drawHeliostat(e) {
  if (!artOk('st_hs_hullL')) { fallbackBlob(e.x, e.y, 40, '#7d8ba8'); return true; }
  const hot = e.stage === 3 ? 1 : e.stage === 2 ? 0.6 : 0.2;
  // engine flames behind the stern
  for (const fx of [-34, -17, 17, 34]) glowDot(e.x + fx + (fx > 0 ? e.split : -e.split), e.y - 70, 7 + Math.sin(t * 22 + fx) * 1.5, 'rgba(255,170,80,0.5)');
  // the reactor between the halves, once they part
  if (e.split > 1) {
    const cx = e.x + HS.core[0], cy = e.y + HS.core[1];
    ctx.globalCompositeOperation = 'lighter';
    if (PIX) pxGlow(cx, cy, 34 + 14 * hot + 5 * Math.sin(t * 4), 'rgba(255,170,60,' + (0.3 + 0.3 * hot).toFixed(2) + ')');
    ctx.globalCompositeOperation = 'source-over';
    hsSpr('st_hs_core', e.x, e.y, 0);
    heartGlow(cx, cy, 14 + 6 * hot + Math.sin(t * 9) * 3, 0.35 + 0.25 * hot);
  }
  hsSpr('st_hs_hullL', e.x - e.split, e.y, 0); hsSpr('st_hs_hullR', e.x + e.split, e.y, 0);
  const ga = 0.4 + 0.3 * Math.sin(t * 4) + (e.rage ? 0.4 : 0) + e.lensHot * 0.6;
  hsGlow('st_hs_hullL_glow', e.x - e.split, e.y, 0, false, ga); hsGlow('st_hs_hullR_glow', e.x + e.split, e.y, 0, false, ga);
  // the lens charges before it throws a beam
  const lx = e.x + HS.lens[0], ly = e.y + HS.lens[1], z = hazards.find(q => q.src === e && q.feed);
  if (z && z.t < z.warn) glowDot(lx, ly, 6 + 14 * (z.t / z.warn), 'rgba(255,200,100,0.85)');
  else if (e.stage === 1) glowDot(lx, ly, 6 + 2 * Math.sin(t * 5), 'rgba(255,190,90,0.4)');
  // the crane arms: upper arm, forearm, then the mirror on its wrist
  const ms = {}; for (const o of enemies) if (o.parent === e && !o.dead) ms[o.sd] = o;
  for (const sd of [-1, 1]) {
    const L = hsArm(e, sd), fl = sd < 0;
    hsSpr('st_hs_arm1', L.sx, L.sy, fl ? -L.A1 + Math.PI : L.A1, fl);
    hsSpr('st_hs_arm2', L.ex, L.ey, fl ? -L.A2 + Math.PI : L.A2, fl);
    hsGlow('st_hs_arm2_glow', L.ex, L.ey, fl ? -L.A2 + Math.PI : L.A2, fl, 0.5);
    const n = ms[sd];
    if (n) {
      hsSpr('st_hs_mirror', L.mx, L.my, L.A2);
      hsGlow('st_hs_mirror_glow', L.mx, L.my, L.A2, false, 0.5 + 0.4 * Math.sin(t * 6 + sd));
      const r = hazards.find(q => q.src === n && q.laser);
      if (r) glowDot(L.mx, L.my, r.t < r.warn ? 6 + 10 * r.t / r.warn : 14 + Math.sin(t * 20) * 2, 'rgba(255,220,140,0.8)');
    } else {
      // a broken wrist: a few shards still caught in the clamp, sparking
      if (Math.random() < 0.08) spark(L.wx, L.wy, 1, '#ffd27a', 40);
    }
  }
  return true;
}

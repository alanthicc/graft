// ---------- the Hollow Dreadnought (was the Lattice Warden), v35: a possessed warship ----------
// A steel gunship the organism has half eaten. Its fight is built only from things a warship would fire:
//  phase 1, the guns: the right wing turret hoses a sweeping spray, and the tumour that swallowed the left turret
//    lobs flak shells that burst into rings with a gap facing you. Both are separate parts you can shoot off.
//  phase 2, the broadside: the guns are torn away, the eye is plated shut and four locks hold the plating, which
//    only released seeds break (v36: shots now fly over the plated hull to reach them). Ports along both wings fire combs root to tip, and the nose lens sweeps a wide
//    beam across your half of the screen, so you cross to the other side through the comb.
//  phase 3, the eye: the plating opens. Tendrils lash from the wounds in curling whips, the beam comes faster, the
//    eye spits flak, and when it is nearly dead it throws a burst of flak in every direction.
// Positions are in game units from the ship's centre (the sprite is drawn 1 texel = 1 unit; design units * 0.78).
// v36: drawn a quarter bigger than the other bosses (WS_G); every position and hit box grows with it
const WS_G = 1.25, WS_B = ENEMY_S * BOSS_S, WS_K = WS_B * WS_G;
const WS = { tur: [31, -8], tum: [-31, -6], eye: [0, 12.5], nose: [0, 50], gunL: [-50, -23], gunR: [50, -23] };
for (const k in WS) WS[k] = [WS[k][0] * WS_G, WS[k][1] * WS_G];
// ports along the forward edge of each wing, root to tip
const WS_PORTS = []; for (let i = 0; i < 8; i++) { const u = i / 7; WS_PORTS.push([(22 + u * 72) * WS_G, (34 - u * 70) * WS_G]); }
function wsAt(e, p, sx) { return [e.x + p[0] * (sx || 1), e.y + p[1]]; }
// a flak shell: a slow pod that brakes to a stop, then bursts into a ring with one gap turned toward you
function wsFlak(x, y, a, n, spd) {
  const b = eshotX(x, y, a, spd || 150, { acc: -170, minS: 14, pop: 0.8, onPop: (s) => { const off = gapOn(s.x, s.y, n); for (let i = 1; i < n; i++) eshotX(s.x, s.y, off + i * TAU / n, 84); spark(s.x, s.y, 4, '#ffb347', 60); } });
  if (b) { b.look = 2; b.r = 5; }
  return b;
}
// a tendril whip: a quick stream whose heading swings across you while every shot curls back, so the stream
// lands as a hooked lash. dir picks which way it swings.
function wsWhip(x, y, dir) {
  const a0 = aim(x, y) - dir * 0.85;
  for (let i = 0; i < 13; i++) later(i * 0.035, () => { if (bossRef && !bossRef.dead) eshotX(x, y, a0 + dir * i * 0.13, 175 - i * 4, { av: -dir * 1.15, avT: 0.9 }); });
}
// the nose beam: opens on the far edge of your half and sweeps toward the middle, ending just past it
function wsBeam(e, fast) {
  const side = player.x < e.x ? -1 : 1, a0 = Math.PI / 2 - side * (fast ? 0.7 : 0.75);
  const burn = fast ? 1.35 : 1.8, av = side * (fast ? 0.66 : 0.5);
  laser(e, { ox: WS.nose[0], oy: WS.nose[1], a: a0, av, warn: fast ? 1.0 : 1.25, burn, w: 5, col: '#ff7a3a' });
}
function startBoss() {
  holdTimeline = true;
  const w = spawn({ type: 'warship', name: 'HOLLOW DREADNOUGHT', x: 180, y: -120, hp: 260, boss: true, big: true, score: 30000, phase: 'enter', stage: 1, childMax: 0,
    hoseT: 0, hoseOn: 0, flakT: 1.6, stumpT: 2, gunT: 1.2, combT: 1.5, beamT: 3.5, whipT: 1.4, eyeT: 2, flakN: 0,
    // the hull is wide: the core and the wing roots take hits; the wing tips stay clear of shots and of you
    boxes: [[0, 4 / WS_B, 34 / WS_B], [-52 / WS_B, -16 / WS_B, 20 / WS_B], [52 / WS_B, -16 / WS_B, 20 / WS_B], [0, 44 / WS_B, 10 / WS_B]].map(b => b.map(v => v * WS_G)),
    update(e, dt) {
      e.t += dt;
      if (e.phase === 'enter') { e.y += (160 - e.y) * Math.min(1, dt * 1.1); if (e.y > 152) { e.phase = 'fight'; e.t = 0; } return; }
      e.x = 180 + Math.sin(e.t * 0.38) * (e.stage === 2 ? 14 : 24);
      e.y = 160 + Math.sin(e.t * 0.6) * 9;
      const tur = e.turRef && !e.turRef.dead ? e.turRef : null, tum = e.tumRef && !e.tumRef.dead ? e.tumRef : null;
      if (e.stage === 1) {
        // the wing turret's hose: 2.4 s of spray sweeping either side of you, then a breath
        if (tur) {
          e.hoseT -= dt;
          if (e.hoseT <= 0) { e.hoseOn = e.hoseOn > 0 ? 0 : 2.4; e.hoseT = e.hoseOn > 0 ? 2.4 : 1.15; e.hoseA = aim(tur.x, tur.y); e.hoseS = 0; }
          if (e.hoseOn > 0) {
            e.hoseS += dt; e.hoseK = (e.hoseK || 0) - dt;
            if (e.hoseK <= 0) { e.hoseK = 0.055; const a = e.hoseA + Math.sin(e.hoseS * 2.6) * 0.62; tur.gunA = a; eshotX(tur.x + Math.cos(a) * 14, tur.y + Math.sin(a) * 14, a, 165); }
          } else tur.gunA = lerpAng(tur.gunA ?? Math.PI / 2, aim(tur.x, tur.y), Math.min(1, dt * 4));
        } else {
          // the torn socket coughs short aimed bursts
          e.stumpT -= dt;
          if (e.stumpT <= 0) { e.stumpT = 1.5; const [x, y] = wsAt(e, WS.tur), c = aim(x, y); for (const k of [-1, 0, 1]) eshotX(x, y, c + k * 0.09, 150 - Math.abs(k) * 20); }
        }
        if (tum) {
          e.flakT -= dt;
          if (e.flakT <= 0) { e.flakT = 1.55; e.flakN++; const c = aim(tum.x, tum.y) + (e.flakN % 2 ? 0.28 : -0.28); wsFlak(tum.x, tum.y + 6, c, 9); tum.spit = 0.25; }
        } else {
          e.flakT -= dt;
          if (e.flakT <= 0) { e.flakT = 2.2; const [x, y] = wsAt(e, WS.tum); for (const k of [-0.5, 0.5]) eshotX(x, y, Math.PI / 2 + k, 70, { acc: 40, maxS: 140 }); }
        }
        // the outer wing guns trade single aimed shots
        e.gunT -= dt;
        if (e.gunT <= 0) { e.gunT = 1.1; e.gunS = -(e.gunS || 1); const [x, y] = wsAt(e, WS.gunR, e.gunS); eshot(x, y, aim(x, y), 175); }
      } else if (e.stage === 2) {
        e.p2t = (e.p2t || 0) + dt;
        if (e.p2t > 40 && !e.wilted) { e.wilted = true; for (const o of enemies) if (o.parent === e) o.needRelease = false; showToast('THE LOCKS ARE CRACKING. ANY SHOT BREAKS THEM NOW', '#ffd79a'); }
        // broadside: every port fires a pair, root to tip, both wings at once; odd and even ports take turns so the
        // comb's teeth move over by half a gap each volley
        e.combT -= dt;
        if (e.combT <= 0) {
          e.combT = 1.9; e.combP = (e.combP || 0) ^ 1;
          WS_PORTS.forEach((p, i) => { if (i % 2 !== e.combP) return; later(i * 0.05, () => { if (e.dead || e.stage !== 2) return; for (const sx of [-1, 1]) { const x = e.x + sx * p[0], y = e.y + p[1], a = Math.PI / 2 + sx * 0.12; eshotX(x, y, a, 96); eshotX(x, y, a, 128); } }); });
        }
        e.beamT -= dt;
        if (e.beamT <= 0) { e.beamT = 6.2; wsBeam(e, false); }
      } else {
        e.openT = (e.openT || 0) + dt;
        e.whipT -= dt;
        if (e.whipT <= 0) { e.whipT = 1.7; e.whipS = -(e.whipS || 1); const p = e.whipS < 0 ? WS.tum : WS.tur, [x, y] = wsAt(e, p); wsWhip(x, y, e.whipS); }
        e.beamT -= dt;
        if (e.beamT <= 0) { e.beamT = 5; wsBeam(e, true); }
        e.eyeT -= dt;
        if (e.eyeT <= 0) { e.eyeT = 2.6; const [x, y] = wsAt(e, WS.eye), c = aim(x, y); for (const k of [-0.55, 0, 0.55]) wsFlak(x, y + 8, c + k, 7, 160); }
      }
    },
    // the last push: flak shells thrown in a full circle, each bursting with its gap toward you
    rageFire(e) { const [x, y] = wsAt(e, WS.eye); for (let i = 0; i < 6; i++) wsFlak(x, y, e.rageRot + i * TAU / 6, 6, 130); },
    onZero(e) {
      if (e.stage !== 1) return false;
      e.stage = 2; e.invuln = true; e.hp = 0; e.maxhp = 0; e.childMax = 4 * 36; e.combT = 2.4; e.beamT = 4.5;
      for (const p of [e.turRef, e.tumRef]) if (p && !p.dead) { p.dead = true; bigBlast(p.x, p.y, 12, 4); }
      cancelBullets(); explode(e.x, e.y, 1.5); shake = Math.max(shake, 0.5);
      showBanner('PHASE 2', 'ONLY RELEASED SEEDS BREAK THE LOCKS', '#ffb347', 2.6);
      [WS.gunL, WS.tum, WS.tur, WS.gunR].forEach((p, i) => spawn({ type: 'node', part: true, parent: e, a0: i * 1.3, x: e.x + p[0], y: e.y + p[1], hp: 36, needRelease: true, score: 2500, big: false, boxes: [[0, 0, 11 * WS_G]],
        update(n, dt) { n.t += dt; n.x = n.parent.x + p[0]; n.y = n.parent.y + p[1]; },
        onDeath(n) {
          explode(n.x, n.y, 1.4, '#c9f6ff');
          const c = n.parent;
          if (!enemies.some(o => o.parent === c && !o.dead && o !== n)) {
            c.invuln = false; c.stage = 3; c.childMax = 0; c.hp = c.maxhp = 340; c.whipT = 1.2; c.beamT = 3; c.eyeT = 2; c.openT = 0;
            for (const h of hazards) if (h.src === c) h.dead = true;
            showBanner('PHASE 3', 'THE EYE IS OPEN', '#ff6b7e', 2);
          }
        },
        draw: drawNode }));
      return true;
    },
    onDeath(e) {
      for (const o of enemies) if (o.parent === e && !o.dead) { o.dead = true; explode(o.x, o.y, 1.2); }
      bigBlast(e.x, e.y, 60, 14); cancelBullets(); bossRef = null;
      startVictory(e);
    },
    draw: drawWarship });
  // the two guns on the wings are parts of their own, drawn over the hull
  w.turRef = spawn({ type: 'ws_tur', part: true, bigPart: true, parent: w, x: w.x, y: w.y, hp: 70, score: 4000, gunA: Math.PI / 2, boxes: [[0, 0, 11 / WS_B * WS_G]],
    update(n, dt) { n.t += dt; n.x = n.parent.x + WS.tur[0]; n.y = n.parent.y + WS.tur[1]; },
    onDeath(n) { bigBlast(n.x, n.y, 10, 4); showToast('THE TURRET IS DOWN', '#ffd79a'); },
    draw: drawWsTurret });
  w.tumRef = spawn({ type: 'ws_tum', part: true, bigPart: true, parent: w, x: w.x, y: w.y, hp: 80, score: 4000, spit: 0, boxes: [[0, 0, 15 / WS_B * WS_G]],
    update(n, dt) { n.t += dt; n.spit = Math.max(0, n.spit - dt); n.x = n.parent.x + WS.tum[0]; n.y = n.parent.y + WS.tum[1]; },
    onDeath(n) { bigBlast(n.x, n.y, 12, 5); showToast('THE GROWTH IS TORN OFF', '#ffd79a'); },
    draw: drawWsTumor });
  bossRef = w; w.song = 'bwarden';
  bossIntro(w, 'STAGE 1 GUARDIAN', 'A warship that the lattice ate', '#ff6b7e');
}
// ---------- drawing ----------
function drawWarship(e) {
  if (!artOk('st_ws_hull')) return drawWarden(e);
  const k = e.stage === 1 ? 'st_ws_hull' : 'st_ws_hull2';
  scaledAt(e.x, e.y, WS_K, () => {
    spr(k, e.x, e.y, 1, 0);
    sprGlow(k + '_glow', e.x, e.y, 1, 0, 0.45 + 0.3 * Math.sin(t * 4) + (e.rage ? 0.4 : 0));
    // the shutter over the eye: shut in phases 1 and 2, opening in phase 3
    const [sx, sy] = [e.x + WS.eye[0] / WS_K, e.y + WS.eye[1] / WS_K];
    if (e.stage !== 3) spr('st_ws_shut', sx, sy, 1, 0);
    else { const u = clamp(1 - e.openT / 0.6, 0, 1); if (u > 0) spr('st_ws_shut', sx, sy, u, e.openT * 3 + 0.0001); }
  });
  // engines and the eye
  for (const sd of [-1, 1]) glowDot(e.x + sd * 15.6, e.y - 68, 9 + Math.sin(t * 20 + sd) * 1.5, 'rgba(255,170,80,0.55)');
  const [ex, ey] = wsAt(e, WS.eye);
  heartGlow(ex, ey, e.stage === 3 ? 26 : 14, e.stage === 3 ? 0.55 + 0.3 * Math.sin(t * 9) : 0.25);
  // the nose lens charges while a beam warms up
  const h = hazards.find(z => z.src === e && z.laser);
  if (h && h.t < h.warn) { const [nx, ny] = wsAt(e, WS.nose); glowDot(nx, ny, 6 + 10 * (h.t / h.warn), 'rgba(255,140,80,0.8)'); }
  return true;
}
function drawWsTurret(n) {
  if (!artOk('st_ws_tur')) return;
  const r = (n.gunA ?? Math.PI / 2) - Math.PI / 2;
  scaledAt(n.x, n.y, WS_K, () => { spr('st_ws_tur', n.x, n.y, 1, r + 0.0001); sprGlow('st_ws_tur_glow', n.x, n.y, 1, r + 0.0001, 0.6); });
}
function drawWsTumor(n) {
  if (!artOk('st_ws_tumor')) return;
  const beat = 1 + 0.05 * Math.max(0, Math.sin(t * 6)) + n.spit * 0.4;
  scaledAt(n.x, n.y, WS_K * beat, () => { spr('st_ws_tumor', n.x, n.y, 1, 0); sprGlow('st_ws_tumor_glow', n.x, n.y, 1, 0, 0.6 + 0.4 * Math.sin(t * 6)); });
}

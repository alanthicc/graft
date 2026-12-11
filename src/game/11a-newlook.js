// ---------- Stage 1 new look (test build only) ----------
// Dec 11 (Pat): "Do the test build but leave out the background... Im interested in the new enemies and battleship
// fight. How long the stage feels, (as long as the old Stage 1 i think)." A test-only pick on the title (NEW LOOK)
// plays Stage 1 over today's Stage 1 background with the gunship family instead of the regulars: the Gemini drone, the
// gunship, and the battleship fight from the fight test page as the guardian. Blasts are drawn bigger in this stage
// (07-helpers.js BLAST_BIG) and the main shot a touch heavier (19-draw-shots.js), so they can be judged in play.
// Art: tools/art/fx/s1new_export.py (nl_*, bs_*), tools/art/fx/explosions.py x h.

// the drone: 80 x 91 art px, one engine at the top; dives in, throws one small pink fan (or, once the thorns are on,
// one red dart at you) and leaves
function nlDrone(x0, o) {
  o = o || {};
  return spawn({ type: 'drone', nl: true, x: x0, y: o.y ?? -50, x0, hp: 4, score: 120, vx: o.vx || 0, vy: o.vy || 125, amp: o.amp ?? 0, freq: o.freq ?? 2, ph: o.ph || 0,
    shotT: o.shotT ?? (0.6 + (x0 / W) * 0.6), shots: o.shots ?? 1, dart: !!o.dart, curve: o.curve || 0, boxes: [[0, 2, 24 / ENEMY_S]],
    update(e, dt) {
      e.t += dt;
      e.y += e.vy * dt; e.x = e.x0 + e.vx * e.t + Math.sin(e.t * e.freq + e.ph) * e.amp + e.curve * e.t * e.t;
      e.shotT -= dt;
      if (e.shots > 0 && e.shotT <= 0 && e.y > 40 && e.y < 360) {
        e.shots--; e.shotT = 0.9;
        if (e.dart && thornsOn()) eshotX(e.x, e.y + 40, aim(e.x, e.y + 40), 150, null, true);
        else for (const da of [-0.3, 0, 0.3]) eshotX(e.x, e.y + 40, Math.PI / 2 + da, 92, { look: 0 });
      }
      if (e.y > H + 60 || e.x < -70 || e.x > W + 70) e.gone = true;
    }, draw: nlDrawDrone });
}
function nlDrawDrone(e) {
  const by = Math.round(Math.sin(e.t * 3 + e.x0) * 0.9) * 0.5, fl = 'nl_drone_fl' + (Math.floor(t * 20 + e.x0) & 1), d = ART_DIM.nl_drone;
  if (!artOk('nl_drone')) return;
  const top = e.y + by - d.h / 2;
  if (artOk(fl)) spr(fl, e.x, top - ART_DIM[fl].h / 2 + 1, 1, 0);
  glowDot(e.x, top - 4, 6 + Math.sin(t * 24 + e.x0), 'rgba(110,170,255,0.45)');
  spr('nl_drone', e.x, e.y + by, 1, 0);
  sprGlow('nl_drone_glow', e.x, e.y + by, 1, 0, 0.5 + 0.4 * Math.sin(e.t * 7 + e.x0));
}
// waves: 'left' / 'right' swoop in from a top corner and cross, 'center' snakes down the middle,
// 'row' is a line across the top that drops together, each dropping a straight fan (the gaps are the way through)
function nlWave(kind, n, o) {
  o = o || {};
  n = (n || 5) + heatExtra(n || 5);
  if (kind === 'row') {
    for (let i = 0; i < n; i++) { const x = 40 + i * (280 / Math.max(1, n - 1)); later(Math.abs(i - (n - 1) / 2) * 0.12, () => nlDrone(x, { vy: 95, shotT: 0.9, dart: o.dart })); }
    return;
  }
  for (let i = 0; i < n; i++) later(i * 0.42, () => {
    if (kind === 'left') nlDrone(40, { vx: 85, vy: 130, curve: -6, dart: o.dart && i % 2 });
    else if (kind === 'right') nlDrone(320, { vx: -85, vy: 130, curve: 6, dart: o.dart && i % 2 });
    else nlDrone(180, { amp: 100, freq: 2.0, vy: 115, dart: o.dart && i % 2 });
  });
}
// the gunship: 104 x 99 art px. Drops in to a hold, slides side to side, throws banded pink rice fans that swing
// left and right; once the thorns are on its two guns add short red dart streams aimed at you. Then it climbs away.
function gunship(x, o) {
  o = o || {};
  return spawn({ type: 'gunship', nl: true, big: true, x, x0: x, y: -70, ty: o.ty || 130, hp: o.hp || 40, score: 1500, hold: o.hold || 7.5,
    fanT: o.fanT ?? 1.2, dartT: o.dartT ?? 2.2, n: 0, slide: o.slide ?? 34, ph: o.ph || 0,
    boxes: [[0, 4, 36 / ENEMY_S], [-36 / ENEMY_S, -26 / ENEMY_S, 18 / ENEMY_S], [36 / ENEMY_S, -26 / ENEMY_S, 18 / ENEMY_S]],
    update(e, dt) {
      e.t += dt;
      if (e.t < e.hold) e.y += (e.ty - e.y) * Math.min(1, dt * 1.6);
      else e.y -= Math.min(90, (e.t - e.hold) * 120) * dt;
      e.x = e.x0 + Math.sin(e.t * 0.7 + e.ph) * e.slide * Math.min(1, e.t / 2);
      if (e.t > e.hold + 0.3 || e.y < e.ty - 40) { if (e.y < -90 && e.t > e.hold) e.gone = true; return; }
      e.fanT -= dt; e.dartT -= dt;
      if (e.fanT <= 0) {
        e.fanT = 1.7; e.n++;
        const a0 = Math.PI / 2 + (e.n % 2 ? 0.2 : -0.2) + (e.x < 180 ? 0.05 : -0.05);
        for (let band = 0; band < 2; band++) later(band * 0.2, () => { if (e.dead) return;
          for (let j = 0; j < 9; j++) eshotX(e.x, e.y + 40, a0 - 0.6 + j * 0.15 + band * 0.05, 88, { look: 1 }); });
      }
      if (e.dartT <= 0 && thornsOn()) {
        e.dartT = 2.6;
        for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) later(k * 0.08, () => { if (e.dead) return; const gx = e.x + sx * 21, gy = e.y + 46; eshotX(gx, gy, aim(gx, gy), 165, null, true); });
      }
    },
    draw: nlDrawGunship });
}
function nlDrawGunship(e) {
  if (!artOk('nl_gship')) return;
  const d = ART_DIM.nl_gship, top = e.y - d.h / 2, fl = 'nl_gship_fl' + (Math.floor(t * 20 + e.x0) & 1);
  if (artOk(fl)) spr(fl, e.x, top - ART_DIM[fl].h / 2 + 1, 1, 0);
  for (const sx of [-1, 1]) glowDot(e.x + sx * 37, top - 4, 7 + Math.sin(t * 24 + sx), 'rgba(110,170,255,0.45)');
  spr('nl_gship', e.x, e.y, 1, 0);
  sprGlow('nl_gship_glow', e.x, e.y, 1, 0, 0.5 + 0.4 * Math.sin(e.t * 6 + e.x0));
}
// the set piece in the middle of the stage: three gunships in a V, staggered so their fans braid
// It holds the stage like today's Halberd fleet does, so the front half runs about as long as today's (Pat: "as long
// as the old Stage 1"): the waves wait until all three are down or have climbed away (about 18 s at most).
function gunshipSquad() {
  holdTimeline = true;
  showNamePlate('GUNSHIP SQUADRON', 'SENTINEL', '', '#ffb347', 2.4);
  const sq = [gunship(180, { ty: 150, hold: 17, fanT: 1.6, slide: 20, hp: 60 })];
  later(0.6, () => sq.push(gunship(78, { ty: 95, hold: 16, fanT: 2.2, dartT: 3, slide: 16, ph: 1.6, hp: 50 }), gunship(282, { ty: 95, hold: 16, fanT: 2.8, dartT: 3.8, slide: 16, ph: 4.7, hp: 50 })));
  const check = () => {
    if (sq.length === 3 && sq.every(e => e.dead || e.gone)) { holdTimeline = false; if (sq.some(e => e.dead)) showBanner('SQUADRON DOWN', '', '#ffb347', 2); return; }
    later(0.4, check);
  };
  later(1.5, check);
}

// about as long as today's Stage 1 (today: guardian at 97 s after a ~20 s Halberd hold, then a long Dreadnought chase;
// here the battleship fight is shorter, so the run-in is longer), with breathers before the thorns, the squadron and
// the guardian
const TL1N = [
  [1.0, () => showBanner('STAGE 1', 'FIRST LIGHT', '#e6f2ea', 2.6)],
  [2.6, () => showToast('BRUSH PAST PINK SEEDS TO GRAFT THEM', '#ff8fbf')],
  [2.8, () => nlWave('left', 5)],
  [4.8, () => nlWave('right', 5)],
  [7, () => nlWave('center', 6)],
  [10, () => { gunship(180); nlWave('left', 4); }],
  [14, () => nlWave('right', 5)],
  [16, () => { gunship(90, { ty: 110 }); gunship(270, { ty: 110, fanT: 2 }); }],
  [20.5, () => nlWave('center', 6)],
  [23, () => nlWave('row', 7)],
  [26, () => { nlWave('left', 4); nlWave('right', 4); }],
  [28.5, () => { gunship(180, { ty: 120 }); nlWave('center', 5); }],
  [32, () => { thornsFlag = true; showBanner('THORNS', 'RED SHOTS CRACK YOUR SHELL', '#ff5d6c', 2.6); }],
  [34.5, () => { gunship(100, { ty: 115 }); gunship(260, { ty: 115, fanT: 2 }); nlWave('center', 4, { dart: 1 }); }],
  [39, () => { nlWave('left', 6, { dart: 1 }); later(1.2, () => nlWave('right', 6, { dart: 1 })); }],
  [43, () => { nlWave('row', 7, { dart: 1 }); gunship(180, { ty: 140 }); }],
  [47.5, () => { nlWave('left', 5, { dart: 1 }); nlWave('right', 5, { dart: 1 }); }],
  [50.5, () => { gunship(80, { ty: 105 }); gunship(280, { ty: 105, fanT: 2 }); }],
  [54, () => nlWave('center', 6, { dart: 1 })],
  [58, () => gunshipSquad()],
  [71, () => { nlWave('left', 5, { dart: 1 }); nlWave('right', 5, { dart: 1 }); }],
  [74, () => nlWave('row', 7, { dart: 1 })],
  [76.5, () => { gunship(120, { ty: 120 }); gunship(240, { ty: 150, fanT: 2 }); }],
  [81, () => { nlWave('center', 6, { dart: 1 }); later(1.5, () => nlWave('row', 6, { dart: 1 })); }],
  [85, () => { gunship(180, { ty: 110, hp: 50 }); nlWave('left', 4, { dart: 1 }); nlWave('right', 4, { dart: 1 }); }],
  [90, () => { nlWave('left', 5, { dart: 1 }); later(1, () => nlWave('right', 5, { dart: 1 })); }],
  // the run-in to the guardian: heavier mixes, so the stage runs about as long as today's
  [94.5, () => { gunship(90, { ty: 125, hp: 50 }); gunship(270, { ty: 125, fanT: 2, hp: 50 }); }],
  [99, () => { nlWave('row', 7, { dart: 1 }); later(1.4, () => nlWave('center', 6, { dart: 1 })); }],
  [103.5, () => { gunship(180, { ty: 150, hp: 55 }); nlWave('left', 5, { dart: 1 }); }],
  [107, () => nlWave('right', 6, { dart: 1 })],
  [110, () => { gunship(70, { ty: 100, hp: 45 }); gunship(180, { ty: 140, fanT: 1.8, hp: 55 }); gunship(290, { ty: 100, fanT: 2.4, hp: 45 }); }],
  [116, () => { nlWave('left', 6, { dart: 1 }); nlWave('right', 6, { dart: 1 }); }],
  [119.5, () => nlWave('row', 8, { dart: 1 })],
  [126, () => startBattleship()],
];

// ---------- the battleship (the fight test page, in the game) ----------
// The hull is 252 x 210 art px drawn two game units per pixel (504 wide, wider than the screen) as on the page.
// Phase 1: four turrets (inner ones aimed red needle streams, outer ones banded rice fans), the eye drops orb rings.
// Phase 2: the hull sways; the horns throw orb lanes, the inner sockets 8-way rice. Phase 3: the hull cracks open:
// rice and orb spirals from the eye, twin red dart streams from the wound; the eye is the target.
// Every phase ends under a full white flash (the bullets go with it); the death tilts left only.
const BS_SOCK = [[35, 94], [61, 123], [218, 94], [191, 123]], BS_LF = 12, BS_EYE = [126, 52], BS_WOUND = [126, 200];
const BS_HP = { tur: 90, horn: 160, eye: 450 };   // the page's (180 / 320 / 700) for the game's gun
const bsAt = (e, u, v) => [e.x - 252 + 2 * u, e.y - 2 * BS_EYE[1] + 2 * v];
function startBattleship() {
  holdTimeline = true; thornsFlag = true;
  showNamePlate('BATTLESHIP', 'GUARDIAN', 'A FLAGSHIP THE GRAFT HAS TAKEN', '#ff6b7e', 3); sfx.alarm();
  const e = spawn({ type: 'battleship', name: 'BATTLESHIP', guardian: true, x: 180, y: 128 - 470, hp: 0, maxhp: 0, boss: true, big: true, invuln: true, noTouch: true, noSteal: true,
    score: 30000, deathTilt: -1, ph: 0, phT: 0, clock: 0, Y0: 470, ty: 110, em: {}, bursts: [], body: 'b0', stage: 0, stages: 3, childMax: 0, boxes: [],
    deathBoxes: [[0, 40, 110], [-130, 70, 70], [130, 70, 70], [0, 180, 70]],
    update: bsUpdate, draw: bsDraw,
    onDeath(e) { bigBlast(e.x, e.y + 80, 110, 18); cancelBullets(); bossRef = null; startVictory(e); } });
  underAll(e); bossRef = e; e.song = 'bwarden';
  bsPhase(e, 1);
}
function bsPhase(e, p) {
  e.ph = p; e.phT = 0; e.em = {}; e.pend = false; e.ty = [0, 110, 20, 60][p]; e.stage = p;
  if (p === 1) {
    BS_SOCK.forEach(([u, v], i) => { const o = spawn({ type: 'bs_tur', part: true, parent: e, big: true, noTouch: true, i, u, v, hp: BS_HP.tur, score: 3000, boxes: [],
      update(o, dt) { o.t += dt; [o.x, o.y] = bsAt(o.parent, o.u, o.v); }, draw: bsDrawTur, onDeath: bsPartGone }); o.boxes = [[0, 4, 26]]; [o.x, o.y] = bsAt(e, u, v); });
    e.childMax = 4 * BS_HP.tur;
  } else if (p === 2) {
    e.body = 'b1';
    [[40, 30], [212, 30]].forEach(([u, v], i) => { const o = spawn({ type: 'bs_horn', part: true, parent: e, big: true, noTouch: true, i, u, v, hp: BS_HP.horn, score: 5000, boxes: [],
      update(o, dt) { o.t += dt; [o.x, o.y] = bsAt(o.parent, o.u, o.v); }, draw() {}, onDeath: bsPartGone }); o.boxes = [[0, 0, 40]]; [o.x, o.y] = bsAt(e, u, v); });
    e.childMax = 2 * BS_HP.horn;
    showBanner('PHASE 2', 'THE HORNS', '#ffb347', 2.2);
  } else {
    e.body = 'b3'; e.childMax = 0; e.invuln = false; e.hp = e.maxhp = BS_HP.eye; e.boxes = [[0, 0, 26]];
    showBanner('PHASE 3', 'THE EYE', '#ffb347', 2.2);
  }
}
function bsPartGone(o) {
  const e = o.parent;
  partBlast(o.x, o.y, o.type === 'bs_horn' ? 26 : 14, o.type === 'bs_horn' ? 4 : 2, 0.3);
  if (o.type === 'bs_horn') {
    const al = [0, 1].map(i => enemies.some(p => p.parent === e && !p.dead && p.type === 'bs_horn' && p.i === i));
    e.body = al[0] && !al[1] ? 'b1R' : !al[0] && al[1] ? 'b1L' : 'b1LR';
    const nm = o.i ? 'R' : 'L', c0 = o.i ? [180, 0] : [6, 0], cw = 66, ch = 62, [x, y] = bsAt(e, c0[0] + cw / 2, c0[1] + ch / 2);
    parts.push({ kind: 'plate', key: 'bs_chunk' + nm, x, y, vx: o.i ? 70 : -70, vy: -20, rot: 0, vr: o.i ? 1.3 : -1.3, size: 2, life: 2.4, max: 2.4, burn: true });
  }
  if (enemies.some(p => p.parent === e && !p.dead && p !== o)) return;
  // the phase is over: the bullets go under a full white, then the next phase starts
  e.pend = true; flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets(); shake = Math.max(shake, 0.6); sfx.boom(true, o.x);
  later(1.5, () => {
    if (e.dead || e.dying) return;
    if (e.ph === 1) bsPhase(e, 2);
    else { for (let v = 95; v < 205; v += 14) { const [x, y] = bsAt(e, 126, v); later((v - 95) * 0.006, () => explode(x, y, 1.4)); } bsPhase(e, 3); }
  });
}
function bsEvery(e, id, period, offset, fn) { const at = e.em[id] ?? (e.em[id] = offset); if (e.phT >= at) { fn(); e.em[id] = at + period; } }
// a stream: n shots, gap seconds apart, from a point that rides the hull
function bsStream(e, u, v, a, sp, n, gap, o) { e.bursts.push({ u, v, a, sp, n, gap, t: 0, i: 0, o }); }
function bsUpdate(e, dt) {
  e.t += dt; e.phT += dt; e.clock += dt;
  e.Y0 += (e.ty - e.Y0) * Math.min(1, dt * 1.2);
  const sw = [0, 30, 62, 24][e.ph], per = [1, 9, 8, 10][e.ph];
  e.sw = (e.sw ?? 0) + (sw - (e.sw ?? 0)) * Math.min(1, dt * 0.8);
  e.x = 180 - e.sw * Math.sin(e.clock * TAU / per); e.y = 128 - e.Y0;
  for (const b of e.bursts) {
    b.t += dt;
    while (b.i < b.n && b.t >= b.i * b.gap) { const [x, y] = bsAt(e, b.u, b.v), a = typeof b.a === 'function' ? b.a(x, y) : b.a; b.o ? eshotX(x, y, a, b.sp, b.o) : eshotX(x, y, a, b.sp, null, true); b.i++; }
  }
  e.bursts = e.bursts.filter(b => b.i < b.n);
  if (e.pend || cine || Math.abs(e.Y0 - e.ty) > 12 || e.phT < 1.2) return;
  const tur = BS_SOCK.map((_, i) => enemies.some(p => p.parent === e && !p.dead && p.type === 'bs_tur' && p.i === i));
  if (e.ph === 1) {
    const k = tur.filter(Boolean).length <= 2 ? 0.85 : 1;
    for (const i of [1, 3]) if (tur[i]) bsEvery(e, 'in' + i, 1.8 * k, i === 1 ? 0.2 : 1.1, () => {
      for (const w of [-0.13, 0, 0.13]) bsStream(e, BS_SOCK[i][0], BS_SOCK[i][1] + 8, (x, y) => aim(x, y) + w, 150, 8, 0.07); });
    for (const i of [0, 2]) if (tur[i]) bsEvery(e, 'out' + i, 2.6 * k, i === 0 ? 0.6 : 1.9, () => {
      const n = (e.em['c' + i] = (e.em['c' + i] || 0) + 1), a0 = Math.PI / 2 + (i === 0 ? -0.15 : 0.15) + (n % 2 ? 0.22 : -0.22);
      for (let band = 0; band < 3; band++) later(band * 0.22, () => { if (e.dead || e.pend) return; const [x, y] = bsAt(e, BS_SOCK[i][0], BS_SOCK[i][1] + 8);
        for (let j = 0; j < 11; j++) eshotX(x, y, a0 - 0.75 + j * 0.15 + band * 0.05, 85, { look: 1 }); }); });
    bsEvery(e, 'ring', 3.4, 1.5, () => { const [x, y] = bsAt(e, ...BS_EYE); for (let q = 0; q < 16; q++) eshotX(x, y, q * TAU / 16 + 0.1, 55, { look: 2 }); });
  } else if (e.ph === 2) {
    const horn = [0, 1].map(i => enemies.some(p => p.parent === e && !p.dead && p.type === 'bs_horn' && p.i === i));
    [[40, 1], [212, -1]].forEach(([u, s], h) => { if (horn[h]) bsEvery(e, 'horn' + h, 2.6, h ? 1.4 : 0.1, () => {
      for (let lane = 0; lane < 4; lane++) bsStream(e, u, 30, Math.PI / 2 - s * (0.3 + lane * 0.17), 70, 5, 0.11, { look: 2 }); }); });
    for (const i of [1, 3]) bsEvery(e, 'sk' + i, 2.1, i === 1 ? 0.7 : 1.7, () => { const [x, y] = bsAt(e, ...BS_SOCK[i]); for (let q = 0; q < 8; q++) eshotX(x, y, q * TAU / 8 + e.phT * 0.4, 75, { look: 1 }); });
  } else if (e.ph === 3) {
    bsEvery(e, 'sp', 0.13, 0, () => { const n = (e.em.spn = (e.em.spn || 0) + 1), [x, y] = bsAt(e, ...BS_EYE); for (let a = 0; a < 5; a++) eshotX(x, y, a * TAU / 5 + n * 0.17, 75, { look: 1 }); });
    bsEvery(e, 'os', 0.42, 0.2, () => { const n = (e.em.osn = (e.em.osn || 0) + 1), [x, y] = bsAt(e, ...BS_EYE); for (let a = 0; a < 3; a++) eshotX(x, y, a * TAU / 3 - n * 0.3, 48, { look: 2 }); });
    bsEvery(e, 'wd', 2.3, 1, () => { for (const w of [-0.06, 0.06]) bsStream(e, ...BS_WOUND, (x, y) => aim(x, y) + w, 160, 7, 0.07); });
  }
}
function bsDraw(e) {
  if (!artOk('bs_b0')) return;
  const [L, T] = bsAt(e, 0, 0), cx = L + 252, cy = T + 210, dying = e.dying ? e.dying.t : 0;
  // the shadow far below, then the engine plumes, the hull, and the turret sockets
  ctx.globalAlpha = 0.45; spr('bs_sh_' + e.body, cx + 10, cy + 14, 2, 0); ctx.globalAlpha = 1;
  const fl = 'bs_fl' + (Math.floor(e.clock * 12) & 1), fy = T - 2 * BS_LF + ART_DIM[fl].h;
  if (e.body === 'b3') { ctx.save(); ctx.beginPath(); ctx.rect(L + 2 * Math.floor(252 * 0.42), T - 40, 600, 600); ctx.clip(); spr(fl, cx, fy, 2, 0); ctx.restore(); }
  else if (dying < 2) spr(fl, cx, fy, 2, 0);
  spr('bs_' + e.body, cx, cy, 2, 0);
  if (e.ph <= 1) BS_SOCK.forEach(([u, v], i) => { if (!enemies.some(p => p.parent === e && !p.dead && p.type === 'bs_tur' && p.i === i)) { const [x, y] = bsAt(e, u, v); spr('bs_c' + i, x, y, 2, 0); } });
  const [ex, ey] = bsAt(e, ...BS_EYE);
  glowDot(ex, ey, 30 + 4 * Math.sin(e.clock * 5), 'rgba(255,154,42,' + (e.ph === 3 ? 0.9 : 0.5) + ')');
}
function bsDrawTur(o) { const k = 'bs_tur' + o.i; if (artOk(k)) spr(k, o.x, o.y + 12, 2, 0); }

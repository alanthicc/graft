// ---------- Stage 5: THE ROOT ----------
// Beyond the heart is the hive's mind: a void where it grows thought as crystal. Everything here fires in figures,
// polygons, stars and wheels of light, because this is where the hive learned geometry. The patterns are dense
// but every one has its gap: ride the spokes round, slip between the points of the stars, sit in the open bar.

// a prism: a crystal drone that sinks in, hangs turning, and throws polygons that grow as they fly. Every third
// volley it fires a short aimed beam instead.
function prism(x, o) {
  o = o || {};
  return spawn({ type: 'prism', x, y: -24, x0: x, ty: o.ty || 90 + Math.abs(x - 180) * 0.55, hp: o.hp || 14, score: 500, shotT: 0.6 + (x / W) * 0.6, alt: 0, spin: 0, sides: o.sides || (x < 180 ? 3 : 4), life: o.life || 7.5, boxes: [[0, 0, 12]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 0.8;
      if (e.t < e.life) { e.y += (e.ty - e.y) * Math.min(1, dt * 1.6); if (!hazards.some(h => h.src === e)) e.x = e.x0 + Math.sin(e.t * 0.8) * 22; }
      else { e.y -= 90 * dt; if (e.y < -40) e.gone = true; return; }
      e.shotT -= dt;
      if (e.shotT <= 0 && e.t > 0.8) {
        e.shotT = 1.6; e.alt++;
        if (e.alt % 3 === 0) laser(e, { oy: 8, warn: 0.9, burn: 0.45, w: 2.5, col: '#a98bff' });
        else polyRing(e.x, e.y, e.sides, e.sides === 3 ? 4 : 3, 78, e.spin);
      }
    }, draw: drawPrism });
}
function prismLine(n, y, o) { for (let i = 0; i < n; i++) later(i * 0.3, () => prism(50 + i * (260 / Math.max(1, n - 1)), Object.assign({ ty: y || 110 + (i % 2) * 50 }, o || {}))); }
// a shard: a crystal dart that drops in fast on a slant, then splits into a little star of seeds when it dies or
// when it reaches the middle of the screen
function shard(x, o) {
  o = o || {};
  const a = o.a ?? Math.PI / 2;
  return spawn({ type: 'shard', small: true, x, y: -14, a, sp: o.sp || 190, hp: 2, score: 120, boxes: [[0, 0, 7]], burst: o.burst ?? 260 + Math.abs(x - 180) * 0.7,
    update(e, dt) {
      e.t += dt; e.x += Math.cos(e.a) * e.sp * dt; e.y += Math.sin(e.a) * e.sp * dt;
      if (!e.popped && e.y > e.burst) { e.popped = true; damage(e, 99); return; }
      if (e.y > H + 20 || e.x < -30 || e.x > W + 30) e.gone = true;
    },
    onDeath(e) { starRing(e.x, e.y, 4, 2, 70, e.a, 0.4); },
    draw: drawShard });
}
function shardRain(n, side) {
  n = (n || 6) + heatExtra(n || 6);
  for (let i = 0; i < n; i++) later(i * 0.22, () => {
    // in lanes, left to right, each angled in toward the middle by the same amount
    const lo = side === 'left' ? 24 : side === 'right' ? 214 : 36, hi = side === 'left' ? 146 : side === 'right' ? 336 : W - 36;
    const x = lo + (hi - lo) * (n > 1 ? (i % n) / (n - 1) : 0.5);
    shard(x, { a: Math.PI / 2 + (x < 180 ? 1 : -1) * 0.18 });
  });
}
// a seer: an eye of the mind. It hangs, opens, and sings in shapes: a star, a rose, then a pair of beams that
// cross on you. Tough, worth a lot.
function seer(x, o) {
  o = o || {};
  return spawn({ type: 'seer', big: true, x, y: -30, ty: o.ty || 140, hp: o.hp || 30, score: 1500, shotT: 1.2, alt: 0, spin: 0, life: o.life || 10, open: 0, boxes: [[0, 0, 15]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 0.5;
      if (e.t < e.life) e.y += (e.ty - e.y) * Math.min(1, dt * 1.3);
      else { e.y -= 70 * dt; e.open = Math.max(0, e.open - dt * 2); if (e.y < -50) e.gone = true; return; }
      e.open = Math.min(1, e.open + dt * 0.8);
      e.shotT -= dt;
      if (e.shotT <= 0 && e.open >= 1) {
        e.shotT = 1.9; e.alt++;
        const k = e.alt % 3;
        if (k === 1) starRing(e.x, e.y, 6, 4, 82, e.spin, 0.5);
        else if (k === 2) roseRing(e.x, e.y, 5, 30, 88, e.spin);
        else { const c = aim(e.x, e.y); laser(e, { a: c - 0.35, av: 0.25, warn: 1, burn: 0.9, col: '#9ad8ff' }); laser(e, { a: c + 0.35, av: -0.25, warn: 1, burn: 0.9, col: '#9ad8ff', quiet: true }); }
      }
    }, draw: drawSeer });
}

// ---------- the Tesseract: Stage 5's mid-boss ----------
// A cube of light that turns through itself, a crystal at each corner and a fist of meat at its heart. Its corners
// throw shots out along the way they point, so as it turns the volleys lace into moving geometry. Then its lower
// corners burn beams straight down that slide with the turning, and last it sings figures from its heart.
const TESS_R = 34;
function tessVerts(e) {
  const k = ENEMY_S * BOSS_S, out = [];
  const ca = Math.cos(e.ra), sa = Math.sin(e.ra), cb = Math.cos(e.rb), sb = Math.sin(e.rb);
  for (let i = 0; i < 8; i++) {
    let x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1, z = i & 4 ? 1 : -1;
    // turn about y, then about x
    let x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
    let y1 = y * cb - z1 * sb, z2 = y * sb + z1 * cb;
    const p = 1 / (1 - z2 * 0.18);  // a little perspective, so near corners swell
    out.push({ x: e.x + x1 * TESS_R * k * p, y: e.y + y1 * TESS_R * k * p * 0.9, z: z2, p, dx: x1, dy: y1 });
  }
  return out;
}
const TESS_EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
function startTesseract() {
  holdTimeline = true;
  showBanner('WARNING', 'THE MIND IS FOLDING', '#a98bff', 2.4); sfx.alarm();
  later(2.2, () => {
    const m = bossRef = spawn({ type: 'tesseract', name: 'THE TESSERACT', x: 180, y: -100, hp: 380, boss: true, big: true, score: 14000, phase: 'enter', pat: 0, patT: 0, shotT: 0, t2: 0, ra: 0, rb: 0.5, rv: 0.6, life: 0, childMax: 0,
      boxes: [[0, 0, 18]],
      update(e, dt) {
        e.t += dt; e.ra += dt * e.rv; e.rb += dt * e.rv * 0.43;
        if (e.phase === 'enter') { e.y += (140 - e.y) * Math.min(1, dt * 1.4); if (e.y > 132) { e.phase = 'fight'; e.patT = 0; } return; }
        if (e.phase === 'leave') { e.y -= 70 * dt; e.rv += dt; if (e.y < -140) { e.gone = true; bossRef = null; holdTimeline = false; showToast('THE TESSERACT FOLDED AWAY', '#7f9c94'); } return; }
        e.life += dt; e.patT += dt; e.shotT -= dt; e.t2 -= dt;
        e.x = 180 + Math.sin(e.life * 0.35) * 40; e.y = 140 + Math.sin(e.life * 0.8) * 8;
        const V = tessVerts(e);
        if (e.pat === 0) {
          // every corner fires outward along the way it points; the turning cube laces them into a moving net
          e.rv = 0.7;
          if (e.shotT <= 0) { e.shotT = 0.55; for (const v of V) if (v.z > -0.2) eshotX(v.x, v.y, Math.atan2(v.dy, v.dx), 85); }
          if (e.t2 <= 0) { e.t2 = 2.2; tessNest(e.x, e.y, e.ra); }
        } else if (e.pat === 1) {
          // the four lowest corners burn straight down; the beams slide sideways as the cube turns, seeds between
          e.rv = 0.35;
          if (e.t2 <= 0) {
            e.t2 = 3.4;
            const low = V.map((v, i) => [v.y, i]).sort((a, b) => b[0] - a[0]).slice(0, 4);   // v45 (Pat): four beams, not two; a side lane over 70 wide always stays open
            low.forEach(([, i], j) => laser({ get x() { return tessVerts(e)[i].x; }, get y() { return tessVerts(e)[i].y; }, get dead() { return e.dead; }, get gone() { return e.gone; } }, { a: Math.PI / 2, warn: 1.25, burn: 1.6, w: 4, col: '#a98bff', quiet: j > 0 }));
          }
          if (e.shotT <= 0) { e.shotT = 1.3; tessOct(e.x, e.y, e.ra, 0); }
        } else {
          e.rv = 1.1;
          // a box of light drawn round you, and spinning octagons thrown through it while it burns
          if (e.t2 <= 0) { e.t2 = 3.4; tessFrame(clamp(player.x, 70, W - 70), clamp(player.y, 300, H - 70), 58); }
          if (e.shotT <= 0) { e.shotT = 0.9; e.alt = (e.alt || 0) + 1; tessOct(e.x, e.y, e.ra, e.alt % 2 ? 0.8 : -0.8); }
        }
        if (e.patT > 6) { e.pat = (e.pat + 1) % 3; e.patT = 0; e.shotT = 0.6; e.t2 = 0.8; }
        if (e.life > 56) e.phase = 'leave';
      },
      onDeath(e) {
        tessVerts(e).forEach((v, i) => later(i * 0.07, () => explode(v.x, v.y, 1.2)));
        bigBlast(e.x, e.y, 30, 8); cancelBullets(); hazards = []; bossRef = null;
        later(1.5, () => { holdTimeline = false; showBanner('TESSERACT DOWN', '', '#a98bff', 2); });
      },
      draw: drawTesseract });
    bossIntro(m, 'STAGE 5 SENTINEL', 'A cube that turns through itself', '#a98bff');
  });
}

// ---------- the Root: the last guardian ----------
// The seed the hive grew its mind from. Phase 1, the crown: six crystal petals hang round it, each a lance
// that burns outward along its blade, so the crown is a slow wheel of beams; break the petals. Phase 2, the
// mind: the bare seed cycles through every figure the hive knows. Phase 3, the root: a great cross of light turns
// over the whole screen, and you circle with it while it sings.
const ROOT_PETALS = 6, ROOT_R = 53, ROOT_PK = 0.55;   // petal centres sit 53 design units out; petals draw at 0.55 of boss scale
function rootPetalPos(c) {
  const m = c.parent, k = ENEMY_S * BOSS_S, a = m.spin + c.i * TAU / ROOT_PETALS;
  return { x: m.x + Math.cos(a) * ROOT_R * k, y: m.y + Math.sin(a) * ROOT_R * k * 0.9, a };
}
function startRootV35() {
  holdTimeline = true;
  const m = spawn({ type: 'root', name: 'THE ROOT', song: 'broot', x: 180, y: -140, hp: 0, maxhp: 0, boss: true, big: true, score: 120000, phase: 'enter', stage: 1, shotT: 1, t2: 2, t3: 1, spin: 0, crossA: Math.PI / 4, pat: 0, patT: 0, childMax: 0,
    boxes: [[0, 0, 26]],
    update(e, dt) {
      e.t += dt; e.spin += dt * (e.stage === 1 ? 0.22 : e.stage === 2 ? 0.5 : 0.3);
      if (e.phase === 'enter') {
        e.y += (150 - e.y) * Math.min(1, dt * 0.8); e.invuln = true;
        if (e.y > 142 && !(cine && cine.t < CINE_LEN)) {
          e.phase = 'fight'; e.t = 0; e.childMax = ROOT_PETALS * 70;
          showBanner('THE CROWN', 'BREAK THE PETALS', '#a98bff', 2.2);
          for (let i = 0; i < ROOT_PETALS; i++) spawn({ type: 'rootpetal', part: true, bigPart: true, parent: e, i, x: e.x, y: e.y, hp: 70, score: 4000, fireT: 2 + i * 0.5, boxes: [[0, 0, 12]],
            update(c, dt) {
              c.t += dt; const P = rootPetalPos(c); c.x = P.x; c.y = P.y; c.a = P.a; c.fireT -= dt;
              if (c.fireT <= 0) {
                c.fireT = 4.2; c.alt = (c.alt || 0) + 1;
                // the lance burns out along the blade; the crown's turn makes it sweep
                if (c.alt % 2) laser(c, { a: P.a, av: 0.22, warn: 1.2, burn: 1.8, w: 3, col: '#a98bff' });
                else rootBranch(c.x, c.y, aim(c.x, c.y), 95, 2);
              }
            },
            onDeath(c) {
              explode(c.x, c.y, 1.6); const mm = c.parent;
              for (const h of hazards) if (h.src === c) h.dead = true;
              if (!enemies.some(o => o.parent === mm && !o.dead && o !== c)) {
                mm.invuln = false; mm.stage = 2; mm.childMax = 0; mm.hp = mm.maxhp = 320; mm.shotT = 1; mm.t2 = 2; mm.t3 = 2; mm.pat = 0; mm.patT = 0;
                cancelBullets(); hazards = []; showBanner('THE MIND', 'STRIKE THE SEED', '#d6c8ff', 2.2);
              } else showToast('A PETAL BREAKS', '#a98bff');
            },
            draw: drawRootPetal });
        }
        return;
      }
      e.x = 180 + Math.sin(e.t * 0.3) * (e.stage === 1 ? 24 : e.stage === 2 ? 50 : 30);
      e.y = 150 + Math.sin(e.t * 0.55) * 10;
      e.shotT -= dt; e.t2 -= dt; e.t3 -= dt;
      if (e.stage === 1) {
        // the seed throws branches that split twice on the way down
        if (e.shotT <= 0) { e.shotT = 1.5; e.alt = (e.alt || 0) + 1; const c = aim(e.x, e.y); for (const k of [-0.6, 0, 0.6]) rootBranch(e.x, e.y + 16, c + k + (e.alt % 2 ? 0.15 : -0.15), 100, 2); }
      } else if (e.stage === 2) {
        // every figure it knows, a few seconds each
        e.patT += dt;
        if (e.patT > 7) { e.pat = (e.pat + 1) % 4; e.patT = 0; e.shotT = 0.6; e.t2 = 1; e.t3 = 1.2; }
        if (e.pat === 0) {
          // runners: streams that bend toward the ground and fork, from both sides of the seed
          if (e.shotT <= 0) { e.shotT = 0.9; e.rs = -(e.rs || 1); rootRunner(e.x + e.rs * 24, e.y + 10, Math.PI / 2 - e.rs * 0.9, e.rs); }
          if (e.t2 <= 0) { e.t2 = 2.4; rootBranch(e.x, e.y + 16, aim(e.x, e.y), 110, 3); }
        } else if (e.pat === 1) {
          // corridors of light with a bolt down the open lane, then bars, with hatched seeds between
          if (e.t2 <= 0) { e.t2 = 3.4; e.cor = !e.cor; if (e.cor) { corridor(7, { col: '#a98bff', burn: 1.2 }); e.shotT = Math.max(e.shotT, 2.6); } else laserBars(9, { col: '#a98bff', burn: 0.9 }); }
          if (e.shotT <= 0) { e.shotT = 1.3; hatch(72, 48, (e.hk = ((e.hk ?? -12) + 12) % 36)); }
        } else if (e.pat === 2) {
          // a canopy: a fan of branches that split three times into a falling tree
          if (e.shotT <= 0) { e.shotT = 1.7; e.alt = (e.alt || 0) + 1; for (let k = -2; k <= 2; k++) rootBranch(e.x, e.y + 14, Math.PI / 2 + k * 0.42 + (e.alt % 2 ? 0.21 : 0), 92, 3); }
          if (e.t3 <= 0) { e.t3 = 2.2; const c = aim(e.x, e.y); for (let i = -2; i <= 2; i++) eshot(e.x, e.y + 20, c + i * 0.18, 200, true); }
        } else {
          // a small cross of two beams turning over the seed, and runners from the beam ends
          if (e.t2 <= 0) { e.t2 = 4.4; const dir = (e.patN = -(e.patN || 1)); for (let i = 0; i < 2; i++) laser(e, { a: aim(e.x, e.y) + Math.PI / 4 + i * Math.PI / 2, av: dir * 0.4, warn: 1.2, burn: 2.4, w: 3, col: '#d6c8ff', quiet: i > 0 }); }
          if (e.shotT <= 0) { e.shotT = 1.1; e.rs = -(e.rs || 1); rootRunner(e.x, e.y + 10, Math.PI / 2 + e.rs * 0.5, -e.rs); }
        }
      } else {
        // the cross: four great beams turning over the whole screen, with breaths between, and the seed singing
        if (e.t2 <= 0) {
          e.t2 = 5.2; const dir = (e.crossN = (e.crossN || 0) + 1) % 2 ? 1 : -1;
          for (let i = 0; i < 4; i++) laser(e, { a: e.crossA + i * Math.PI / 2, av: dir * 0.22, warn: 1.3, burn: 3, w: 5, col: '#f6f0ff', quiet: i > 0 });
          e.crossA += dir * 0.22 * 3 + Math.PI / 4;
        }
        if (e.shotT <= 0) { e.shotT = 1.25; e.alt = (e.alt || 0) + 1; rootBranch(e.x, e.y + 14, aim(e.x, e.y) + (e.alt % 2 ? 0.4 : -0.4), 100, 3); }
        if (e.t3 <= 0) { e.t3 = 0.14; eshotX(e.x, e.y, e.t * 2.7, 95, { av: -0.3, avT: 2 }); }
      }
    },
    onZero(e) {
      if (e.stage !== 2) return false;
      e.stage = 3; e.hp = e.maxhp = 300; e.shotT = 1; e.t2 = 1.5; e.t3 = 1;
      cancelBullets(); hazards = []; flash = Math.max(flash, 0.5); shake = Math.max(shake, 0.6); bigBlast(e.x, e.y, 34, 6);
      showBanner('THE ROOT', 'THE MIND IS LAID BARE', '#f6f0ff', 2.4);
      return true;
    },
    onDeath(e) {
      for (const o of enemies) if (o !== e && !o.dead) { o.dead = true; explode(o.x, o.y, o.big ? 1.4 : 0.8); }
      hazards = []; flash = Math.max(flash, 1);
      bigBlast(e.x, e.y, 56, 24); cancelBullets(); bossRef = null;
      startVictory(e);
    },
    draw: drawRoot });
  bossRef = m;
  bossIntro(m, 'FINAL GUARDIAN', 'The seed the hive grew its mind from', '#d6c8ff');
}

// ---------- Stage 5 timeline ----------
const TL5 = [
  [1.0, () => showBanner('FINAL STAGE', 'THE ROOT', '#a98bff', 2.6)],
  [3.0, () => prismLine(3, 110)],
  [6.5, () => shardRain(8)],
  [9.5, () => { seer(180, { ty: 120 }); droneWave('left', 5); }],
  [13.5, () => { prismLine(4, 130, { sides: 3 }); }],
  [17, () => { laserBars(8, { col: '#a98bff' }); shardRain(5, 'left'); later(2.4, () => laserBars(8, { col: '#a98bff' })); }],
  [21.5, () => { lancer(180, { mode: 'spokes', n: 4, ty: 120, life: 8 }); prism(70, { ty: 200 }); prism(290, { ty: 200 }); }],
  // Dec 1 (Pat, one graft twist per stage): root buds that graft on as vines. The mesh, the thicket, the crown
  [26, () => { showBanner('VINES', 'GREEN ROOT BUDS LATCH ON AND SLOW YOU. RELEASE TO CUT THEM', '#7ee08a', 2.6); vineMesh(180, 120); }],
  [30, () => { seer(90, { ty: 110 }); seer(270, { ty: 160 }); }],
  [34.5, () => { hatch(70, 46); prismLine(3, 150, { sides: 4 }); }],
  [38.5, () => { lancer(100, { mode: 'fan' }); lancer(260, { mode: 'trace' }); shardRain(6); }],
  [43, () => { prismLine(5, 120); }],
  [47, () => { droneWave('center', 6); shardRain(6); }],
  [50, () => startTesseract()],
  [52, () => { prism(90); prism(270); }],
  // v46 (Pat): the final stage runs a minute longer, a deeper climb down the root before the old run-up to the boss
  [55, () => { prismLine(4, 120, { sides: 4 }); shardRain(5, 'right'); }],
  [59, () => { seer(120, { ty: 120 }); seer(240, { ty: 150 }); }],
  [63.5, () => { laserBars(8, { col: '#a98bff' }); prism(180, { ty: 200 }); later(2.4, () => laserBars(8, { col: '#a98bff' })); }],
  [67.5, () => vineThicket()],
  [71.5, () => { lancer(180, { mode: 'spokes', n: 5, ty: 120, life: 8 }); droneWave('right', 5); }],
  [76, () => { prismLine(5, 140, { sides: 3 }); hatch(72, 44, 20); }],
  [80.5, () => { seer(70, { ty: 110 }); seer(290, { ty: 110 }); shardRain(8); }],
  [85, () => { husk(180); lancer(90, { mode: 'trace' }); lancer(270, { mode: 'trace' }); }],
  [89.5, () => { laserBars(9, { col: '#a98bff' }); prismLine(3, 160); later(2.4, () => laserBars(9, { col: '#a98bff' })); }],
  [94, () => { droneWave('center', 6); shardRain(6, 'right'); prism(70, { ty: 220 }); prism(290, { ty: 220 }); }],
  [98.5, () => { vineCrown(180, 130); later(3, () => needlerSquad(4)); }],
  [103, () => { lancer(100, { mode: 'fan' }); lancer(260, { mode: 'sweep', ty: 120 }); shardRain(6); }],
  [107.5, () => { prismLine(5, 110, { sides: 4 }); hatch(70, 46); }],
  [111, () => { seer(90, { ty: 140 }); seer(270, { ty: 140 }); husk(180); }],
  [115, () => { seer(180, { ty: 130 }); shardRain(6, 'left'); }],
  [119, () => { lancer(90, { mode: 'spokes', n: 3, ty: 120, life: 7, shed: 0.7 }); later(2.2, () => lancer(270, { mode: 'spokes', n: 3, ty: 170, life: 7 })); }],
  [124, () => { laserBars(9, { col: '#a98bff' }); prismLine(4, 140); later(2.4, () => laserBars(9, { col: '#a98bff' })); }],
  [128.5, () => { needlerSquad(5); shardRain(8); }],
  [132.5, () => { seer(100, { ty: 120 }); seer(260, { ty: 120 }); hatch(72, 44, 20); }],
  [137, () => { prismLine(5, 110, { sides: 3 }); shardRain(6, 'right'); }],
  [141, () => { prism(60, { ty: 220 }); prism(300, { ty: 220 }); }],   // Pat: the Root's thorn-bulb previews are cut for now
  [146, () => { husk(180); shardRain(10); }],
  [150, () => { seer(70); seer(180, { ty: 100 }); seer(290); }],
  [155, () => { showBanner('WARNING', 'THE ROOT IS AWAKE', '#d6c8ff', 2.8); sfx.alarm(); }],
  [158, () => startRoot()],
];

// ---------- Stage 4: THE FIRST GRAFT ----------
// Inside the hive's heart. The vessel walls beat, and so does nearly everything in here: clots throb and fire
// on the beat, valves clamp shut on it, and antibodies hunt the grafts on your shell and eat them. At the
// centre waits the first ship the hive ever grafted, grown into something that copies you.
const BEAT = 60 / 132;
// true once per heartbeat for each thing that asks, so fire lands on the drum
function onBeat(e, every) {
  const b = Math.floor(t / BEAT);
  if (b === e.lastBeat) return false;
  e.lastBeat = b; e.beatN = (e.beatN || 0) + 1;
  return !every || e.beatN % every === 0;
}

// an antibody: small and quick. It picks a graft on your shell and dives for it; when it reaches it, it eats
// it and runs. Shoot it on the way in. With nothing on your shell to eat, it just harries you.
function antibody(x, o) {
  o = o || {};
  return spawn({ type: 'antibody', small: true, x, y: -12, hp: 2, score: 150, state: 'hunt', life: o.life || 7, spin: 0, shotT: 0.8 + (x / W) * 0.8, vx: 0, vy: 0, boxes: [[0, 0, 7]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 6;
      if (e.state === 'flee') {
        e.vy -= 400 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
        if (e.y < -30 || e.x < -30 || e.x > W + 30) e.gone = true;
        return;
      }
      // pick a graft to eat, nearest the outside of the shell
      if (!e.tgt || !rings[e.tgt[0]][e.tgt[1]]) {
        e.tgt = null;
        for (let ri = 2; ri >= 0 && !e.tgt; ri--) { const opts = []; rings[ri].forEach((g, si) => { if (g) opts.push(si); }); if (opts.length) { let best = opts[0], bd = 1e9; for (const si of opts) { const [gx, gy] = graftPos(rings[ri][si]), d = Math.hypot(gx - e.x, gy - e.y); if (d < bd) { bd = d; best = si; } } e.tgt = [ri, best]; } }
      }
      let tx, ty;
      if (e.tgt && player.alive) { const g = rings[e.tgt[0]][e.tgt[1]]; [tx, ty] = graftPos(g); }
      else { tx = player.x + Math.sin(e.t * 1.7) * 70; ty = Math.min(player.y - 90, 360); }
      const a = Math.atan2(ty - e.y, tx - e.x), sp = e.t < 0.6 ? 90 : 150 + 30 * beatPulse;
      e.vx += (Math.cos(a) * sp - e.vx) * Math.min(1, dt * 3); e.vy += (Math.sin(a) * sp - e.vy) * Math.min(1, dt * 3);
      e.x += e.vx * dt; e.y += e.vy * dt;
      if (e.tgt && Math.hypot(tx - e.x, ty - e.y) < 6) {
        breakGraft(e.tgt[0], e.tgt[1]); popup(e.x, e.y - 12, 'EATEN', '#ff8f8f');
        e.state = 'flee'; e.vy = -60; e.vx = (e.x < 180 ? -1 : 1) * 120; return;
      }
      if (!e.tgt) { e.shotT -= dt; if (e.shotT <= 0 && e.y > 20) { e.shotT = 1.8; eshot(e.x, e.y, aim(e.x, e.y), 120); } }
      if (e.t > e.life) { e.state = 'flee'; e.vy = -40; e.vx = (e.x < 180 ? -1 : 1) * 80; }
    }, draw: drawAntibody });
}
function antibodySwarm(n, side) {
  n = (n || 4) + heatExtra(n || 4);
  // they come in evenly spaced across their side, in order
  const lo = side === 'left' ? 24 : side === 'right' ? 236 : 36, hi = side === 'left' ? 124 : side === 'right' ? 336 : W - 36;
  for (let i = 0; i < n; i++) { const x = lo + (hi - lo) * (n > 1 ? ((i * 2) % n + (i * 2 >= n ? 0.5 : 0)) / n : 0.5); later(i * 0.3, () => antibody(x)); }
}
// a clot: a throbbing lump that drifts down and fires on the beat. Break it and it splits in two, and the
// halves split again.
const CLOT_HP = [3, 7, 16], CLOT_K = [0.5, 0.72, 1];
function clot(x, o) {
  o = o || {};
  const sz = o.sz ?? 2;
  return spawn({ type: 'clot', big: sz === 2, small: sz === 0, sz, x, y: o.y ?? -24, vx: o.vx || 0, vy: o.vy || (34 + (2 - sz) * 14), hp: CLOT_HP[sz], score: [80, 200, 500][sz], spin: 0, boxes: [[0, 0, 15 * CLOT_K[sz]]],
    update(e, dt) {
      e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.spin += dt * (0.6 + (2 - e.sz) * 0.5);
      e.vx *= Math.pow(0.4, dt); if (e.x < 16 || e.x > W - 16) e.vx = -e.vx;
      if (e.y > 20 && e.y < 460 && onBeat(e, e.sz === 2 ? 4 : e.sz === 1 ? 6 : 0)) {
        if (e.sz === 2) { e.alt = (e.alt || 0) + 1; if (e.alt % 2) polyRing(e.x, e.y, 5, 2, 70, e.spin); else ringX(e.x, e.y, 10, 70, e.spin); }
        else if (e.sz === 1) eshot(e.x, e.y, aim(e.x, e.y), 110);
      }
      if (e.y > H + 30) e.gone = true;
    },
    onDeath(e) {
      sfx.bloom && sfx.bloom();
      if (e.sz > 0) for (const s of [-1, 1]) clot(e.x + s * 6, { sz: e.sz - 1, y: e.y, vx: s * 70, vy: e.vy * 0.6 });
    },
    draw: drawClot });
}
// a valve: a muscle grown out of the vessel wall. It clamps inward on the beat, narrowing the way, and spits
// from its lip. Armoured; it scrolls with the wall. They come in mirrored pairs.
function valve(side, o) {
  o = o || {};
  return spawn({ type: 'valve', ground: true, armor: true, side, x: side < 0 ? 0 : W, y: o.y ?? -40, hp: o.hp || 30, score: 1500, clamp: 0, shotT: side < 0 ? 0.8 : 1.2, boxes: [[side * 34, 0, 16]],
    update(e, dt) {
      e.t += dt; e.y += scrollV * DEEP_K * dt;
      if (onBeat(e)) e.squeeze = 1;
      e.squeeze = Math.max(0, (e.squeeze || 0) - dt * 3);
      e.clamp = 0.75 + 0.25 * e.squeeze + 0.12 * Math.sin(e.t * 0.9);
      e.boxes[0][0] = e.side * 36 * e.clamp;
      e.shotT -= dt;
      if (e.shotT <= 0 && e.y > 30 && e.y < 470) { e.shotT = 2; const lx = e.x + e.side * 52 * e.clamp; rod(lx, e.y, aim(lx, e.y), 3, 110, 160, thornsOn()); }
      if (e.y > H + 50) e.gone = true;
    }, draw: drawValve });
}
function valvePair(o) { valve(-1, o); valve(1, o); }

// ---------- the Choir: Stage 4's mid-boss ----------
// A yoke of scaled crests carrying three heads. Each head sings its own part, in time with the heart: the left
// throws petals, the middle aims, the right spins. Silence all three and the body screams until it dies or
// leaves.
const CHOIR_HEADS = [[-30, 2, 0], [0, 26, 1], [30, 2, 2]];
function choirHeadPos(h) { const m = h.parent, k = ENEMY_S * BOSS_S, d = CHOIR_HEADS[h.i]; return { x: m.x + d[0] * k + Math.sin(m.t * 2 + h.i) * 2, y: m.y + d[1] * k * 0.8 }; }
function startChoirV36() {
  holdTimeline = true;
  showBanner('WARNING', 'SOMETHING IS SINGING', '#ff9cc8', 2.4); sfx.alarm();
  later(2.2, () => {
    const m = bossRef = spawn({ type: 'choir', name: 'THE CHOIR', x: 180, y: -80, hp: 0, maxhp: 0, armor: true, boss: true, big: true, invuln: true, score: 12000, phase: 'enter', life: 0, shotT: 1, t2: 2, childMax: 3 * 60, scream: false,
      boxes: [[0, -2, 18]],
      update(e, dt) {
        e.t += dt;
        if (e.phase === 'enter') {
          e.y += (130 - e.y) * Math.min(1, dt * 1.4);
          if (e.y > 122) {
            e.phase = 'fight';
            for (let i = 0; i < 3; i++) spawn({ type: 'choirhead', part: true, bigPart: true, parent: e, i, x: e.x, y: e.y, hp: 60, score: 3000, boxes: [[0, 0, 12]], sing: 0,
              update(h, dt) {
                h.t += dt; const P = choirHeadPos(h); h.x = P.x; h.y = P.y; h.sing = Math.max(0, h.sing - dt * 3);
                if (!onBeat(h)) return;
                const n = h.beatN, m = h.parent;
                // three voices: a rippling wall, a ring with its echoes, and chords of three arcs between
                if (h.i === 0 && n % 4 === 0) { choirWall(h.x, h.y + 8, 70, 9); h.sing = 1; }
                else if (h.i === 1 && n % 4 === 2) { choirEcho(h.x, h.y + 8, 10); h.sing = 1; }
                else if (h.i === 2 && n % 4 === 1) { choirChord(h.x, h.y + 6); h.sing = 1; }
                else if (h.i === 2 && n % 4 === 3) { choirWave(h.x, h.y + 6, 12, m.t); h.sing = 0.6; }
              },
              onDeath(h) {
                explode(h.x, h.y, 1.6); const mm = h.parent;
                if (!enemies.some(o => o.parent === mm && !o.dead && o !== h)) {
                  mm.invuln = false; mm.armor = false; mm.scream = true; mm.childMax = 0; mm.hp = mm.maxhp = 150; mm.shotT = 0.5; mm.t2 = 1;
                  cancelBullets(); showBanner('THE CHOIR IS SILENCED', 'BUT THE BODY SCREAMS', '#ff9cc8', 2.2);
                } else showToast('A VOICE FALLS SILENT', '#ff9cc8');
              },
              draw: drawChoirHead });
          }
          return;
        }
        if (e.phase === 'leave') { e.y -= 70 * dt; if (e.y < -110) { e.gone = true; for (const o of enemies) if (o.parent === e) o.gone = true; bossRef = null; holdTimeline = false; showToast('THE CHOIR WITHDREW', '#7f9c94'); } return; }
        e.life += dt;
        e.x = 180 + Math.sin(e.life * 0.4) * 46; e.y = 130 + Math.sin(e.life * 0.9) * 8;
        if (e.scream) {
          e.shotT -= dt; e.t2 -= dt;
          // the scream: wave rings on every beat, walls rippling down between, and an echo now and then
          if (onBeat(e)) { const n = e.beatN; if (n % 2 === 0) choirWave(e.x, e.y + 10, 16, n * 0.37); else choirWall(e.x, e.y + 18, 120, 11); if (n % 8 === 5) choirEcho(e.x, e.y + 10, 12); }
        }
        if (e.life > 60 && !e.scream) e.phase = 'leave';   // once it screams it fights to the end
      },
      onDeath(e) {
        bigBlast(e.x, e.y, 30, 8); cancelBullets(); bossRef = null;
        later(1.5, () => { holdTimeline = false; showBanner('CHOIR DOWN', '', '#ff9cc8', 2); });
      },
      draw: drawChoir });
    bossIntro(m, 'STAGE 4 SENTINEL', 'Three voices, one throat', '#ff9cc8');
  });
}

// ---------- the First Graft: the last guardian ----------
// The hive's first graft was a ship like yours. It has been inside the heart ever since, and it has learned you.
// Phase 1, the mirror: it holds the place across the screen from you and fires your own twin streams back,
// so standing in the middle is death. Phase 2, the shell: it wraps itself in grafts of its own, and only your
// released grafts get through. Phase 3, the heart: the shell is gone and the heart inside fires on every beat.
const FG_PLATES = 6, FG_K = 1.7;   // the First Graft is your hull grown 1.7 times over
function fgPlatePos(c) { const m = c.parent, a = m.t * 0.9 + c.i * TAU / FG_PLATES, r = (62 + 4 * beatPulse) * BOSS_GROW; return { x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r * 0.8, a }; }
function startFirstGraftV35() {
  holdTimeline = true;
  const m = spawn({ type: 'firstgraft', name: 'THE FIRST GRAFT', song: 'bfirst', x: 180, y: -140, hp: 360, maxhp: 360, boss: true, big: true, score: 80000, phase: 'enter', stage: 1, shotT: 1, t2: 2, t3: 1, burst: 0, mirX: 180,
    boxes: [[0, -8, 24], [0, 26, 14]],
    update(e, dt) {
      e.t += dt;
      if (e.phase === 'enter') {
        e.y += (140 - e.y) * Math.min(1, dt * 0.8); e.invuln = true;
        if (e.y > 132 && !(cine && cine.t < CINE_LEN)) { e.phase = 'fight'; e.invuln = false; e.t = 0; showBanner('THE MIRROR', 'IT FOLLOWS YOU ACROSS THE SCREEN', '#ff6b7e', 2.2); }
        return;
      }
      e.shotT -= dt; e.t2 -= dt; e.t3 -= dt;
      if (e.stage === 1) {
        // across from you, lagging a little, and firing your twin streams straight down
        e.mirX += ((W - player.x) - e.mirX) * Math.min(1, dt * 2.2);
        e.x = clamp(e.mirX, 64, W - 64); e.y = 140 + Math.sin(e.t * 1.2) * 10;
        e.burst = (e.t % 2.2) < 1.3;
        if (e.burst && e.shotT <= 0) { e.shotT = 0.13; for (const s of [-9, 9]) eshotX(e.x + s, e.y + 40, Math.PI / 2, 250, null); }
        if (e.t2 <= 0) { e.t2 = 2.6; e.alt = (e.alt || 0) + 1; if (e.alt % 3 === 0) fgScissors(e, 40); else fgCross(e.x, e.y + 24, 36); }
      } else if (e.stage === 2) {
        e.x = 180 + Math.sin(e.t * 0.5) * 60; e.y = 150 + Math.sin(e.t * 0.9) * 14;
        // long, slow seed lines that sweep down the lanes in order: food for your shell, the only thing that hurts it now
        if (e.shotT <= 0) {
          e.shotT = 0.55; e.lane = (e.lane || 0) + 1;
          const k = e.lane % 8, li = k < 5 ? k : 8 - k, lx = 48 + li * 66;     // lanes 0..4..1, back and forth
          rod(e.x, e.y + 20, Math.atan2(H + 40 - (e.y + 20), lx - e.x), 10, 58, 118);
        }
        if (e.t2 <= 0) { e.t2 = 8; e.abS = -(e.abS || 1); antibody(e.x + e.abS * 30); }
        // after half a minute the shell wilts and any shot hurts it, like the Warden's nodes
        if (e.t > 30 && e.needRelease) { e.needRelease = false; e.wilted = true; showToast('THE SHELL IS WILTING. ANY SHOT HURTS IT NOW', '#ffd79a'); }
      } else {
        e.x = 180 + Math.sin(e.t * 0.7) * 50; e.y = 160 + Math.sin(e.t * 1.4) * 12;
        if (onBeat(e)) {
          // the heart: mirrored spirals pulse on the beat, crossed fans, walls closing from both edges, scissors
          const n = e.beatN;
          if (n % 2 === 0) fgCross(e.x, e.y + 10, 30);
          if (n % 8 === 4) fgWalls(Math.max(240, player.y - 60), 2);
          if (n % 16 === 8) fgScissors(e, 0);
        }
        if (e.t3 <= 0) { e.t3 = 0.09; fgMirrorSpiral(e.x, e.y, e.t, 112); }
      }
    },
    onZero(e) {
      if (e.stage === 1) {
        e.stage = 2; e.hp = e.maxhp = 90; e.needRelease = true; e.t = 0; e.shotT = 1; e.t2 = 4; e.t3 = 2; e.lane = 0;
        cancelBullets(); flash = Math.max(flash, 0.3); shake = Math.max(shake, 0.4);
        for (let i = 0; i < FG_PLATES; i++) spawn({ type: 'fgplate', part: true, parent: e, i, x: e.x, y: e.y, hp: 9999, invuln: true, score: 0, fireT: 1 + i * 0.4, boxes: [[0, 0, 9]],
          update(c, dt) {
            c.t += dt; const P = fgPlatePos(c); c.x = P.x; c.y = P.y; c.fireT -= dt;
            if (c.parent.dead || c.parent.stage !== 2) { c.dead = true; explode(c.x, c.y, 0.9); return; }
            if (c.fireT <= 0) { c.fireT = 2.6; for (const k of [-0.25, 0, 0.25]) eshotX(c.x, c.y, P.a + k, 70, { acc: 25, maxS: 130 }); }
          }, draw: drawFgPlate });
        showBanner('THE SHELL', 'ONLY YOUR RELEASED GRAFTS CAN HURT IT', '#9fd8ff', 3);
        return true;
      }
      if (e.stage === 2) {
        e.stage = 3; e.hp = e.maxhp = 260; e.needRelease = false; e.t = 0; e.t3 = 1;
        cancelBullets(); flash = Math.max(flash, 0.5); shake = Math.max(shake, 0.6); bigBlast(e.x, e.y, 30, 6);
        showBanner('THE HEART', 'IT BEATS IN TIME. SO DOES ITS FIRE', '#ff5a6e', 2.4);
        return true;
      }
      return false;
    },
    onDeath(e) {
      for (const o of enemies) if (o !== e && !o.dead) { o.dead = true; explode(o.x, o.y, o.big ? 1.4 : 0.8); }
      hazards = []; flash = Math.max(flash, 1);
      bigBlast(e.x, e.y, 50, 20); cancelBullets(); bossRef = null;
      startVictory(e);
    },
    draw: drawFirstGraft });
  bossRef = m;
  bossIntro(m, 'STAGE 4 GUARDIAN', 'The first ship the hive ever grafted', '#ff6b7e');
}

// ---------- Stage 4 timeline ----------
const TL4 = [
  [1.0, () => showBanner('STAGE 4', 'THE FIRST GRAFT', '#ff5a6e', 2.6)],
  [3.0, () => { clot(120); clot(240); }],
  // Dec 1 (Pat, one graft twist per stage): graft on the beat and the plate lands ripe
  [4.2, () => showBanner('HEARTBEAT', 'GRAFT ON THE BEAT AND THE PLATE LANDS RIPE', '#ff9a9a', 2.4)],
  [6.0, () => { later(0.6, () => showBanner('ANTIBODIES', 'THEY EAT YOUR GRAFTS. SHOOT THEM FIRST', '#ff8f8f', 2.6)); antibodySwarm(4); }],
  [10, () => { clot(100, { vy: 30 }); clot(260, { vy: 30 }); droneWave('left', 5); }],
  [13.5, () => { clot(180, { vy: 40 }); antibodySwarm(3, 'right'); }],
  [17, () => { needlerSquad(4); clot(70); clot(290); }],
  [20.5, () => { lancer(180, { mode: 'spokes', n: 3, ty: 120, life: 7 }); antibodySwarm(4, 'left'); }],
  [24, () => { husk(180); clot(100); lancer(260, { mode: 'trace' }); }],
  [27.5, () => { droneWave('center', 6); antibodySwarm(4); }],
  [31, () => { laserBars(8, { col: '#ff5a6e' }); clot(180); later(2.4, () => laserBars(8, { col: '#ff5a6e' })); }],
  [35, () => { antibodySwarm(3); }],   // Pat: the Choir's singing-head preview is cut for now
  [39, () => { clot(80); clot(180); clot(280); }],
  [43, () => { needlerSquad(5); hatch(70, 46); }],
  [47, () => { antibodySwarm(6); }],
  [50, () => startChoir()],
  [52, () => { clot(90); clot(270); }],
  // v46 (Pat): Stage 4 runs a minute longer, a deeper push into the heart before the old run-up to the boss
  [55.5, () => { antibodySwarm(5, 'left'); clot(240); }],
  [59, () => { lancer(180, { mode: 'trace' }); clot(90, { vy: 30 }); clot(270, { vy: 30 }); }],
  [63, () => { droneWave('center', 6); antibodySwarm(3, 'right'); }],
  [67, () => { laserBars(8, { col: '#ff5a6e' }); later(2.4, () => { clot(120); clot(240); }); }],
  [71, () => { sower(120, { ty: 120 }); sower(240, { ty: 150 }); }],
  [75.5, () => { needlerSquad(5); antibodySwarm(4); }],
  [79.5, () => { hatch(75, 44, 22); husk(180); }],
  [84, () => { clot(60); clot(300); lancer(180, { mode: 'spokes', n: 4, ty: 130, life: 7 }); }],
  [88, () => { antibodySwarm(4, 'left'); antibodySwarm(4, 'right'); }],
  [92, () => { laserBars(9, { col: '#ff5a6e' }); clot(180, { vy: 28 }); later(2.2, () => laserBars(9, { col: '#ff5a6e' })); }],
  [96.5, () => { husk(90); husk(270); droneWave('left', 5); }],
  [100.5, () => { lancer(90, { mode: 'fan' }); lancer(270, { mode: 'sweep', ty: 120 }); antibodySwarm(3); }],
  [105, () => { clot(100); clot(180); clot(260); needlerSquad(4); }],
  [109.5, () => { sower(180, { ty: 110 }); antibodySwarm(5); }],
  [115.5, () => { lancer(90, { mode: 'spokes', n: 4, ty: 140, life: 7 }); antibodySwarm(4); }],
  [119, () => { husk(90); husk(270); lancer(180, { mode: 'sweep', ty: 110 }); }],
  [123, () => { clot(120); clot(240); droneWave('right', 6); }],
  [127, () => { antibodySwarm(6); needlerSquad(4); }],
  [131, () => { laserBars(8, { col: '#ff5a6e' }); clot(180, { vy: 30 }); later(2.2, () => hatch(75, 44, 22)); }],
  [135, () => { sower(180, { ty: 120 }); antibodySwarm(4, 'left'); antibodySwarm(4, 'right'); }],
  [139.5, () => { clot(60); clot(150); clot(240); clot(300); }],
  [144, () => { clot(180, { vy: 26 }); lancer(110, { mode: 'fan' }); lancer(250, { mode: 'fan' }); }],
  [148, () => { antibodySwarm(8); husk(180); }],
  [153, () => { showBanner('WARNING', 'THE HEART IS AWAKE', '#ff5a6e', 2.8); sfx.alarm(); }],
  [156, () => startFirstGraft()],
];

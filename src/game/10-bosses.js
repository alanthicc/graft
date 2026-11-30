// ---------- bosses ----------
function startGateOld() {   // v36: replaced by Halberd (10d-halberd.js), kept for reference
  holdTimeline = true;
  showBanner('WARNING', 'THE POLLEN GATE IS OPENING', '#ff6b7e', 2.4); sfx.alarm();
  later(2.2, () => {
    bossRef = spawn({ type: 'gate', name: 'POLLEN GATE', x: 180, y: -70, hp: 300, armor: true, boss: true, big: true, score: 8000, phase: 'enter', pat: 0, patT: 0, shotT: 0, thornT: 0, spin: 0, life: 0, childMax: 0,
      boxes: [[0, 0, 34]],
      update(e, dt) {
        e.t += dt; e.spin += dt * 0.9;
        if (e.phase === 'enter') { e.y += (122 - e.y) * Math.min(1, dt * 1.5); if (e.y > 114) { e.phase = 'fight'; e.patT = 0; } return; }
        if (e.phase === 'leave') { e.y -= 70 * dt; if (e.y < -90) { e.gone = true; bossRef = null; holdTimeline = false; showToast('THE GATE WITHDREW', '#7f9c94'); } return; }
        e.life += dt; e.patT += dt; e.shotT -= dt; e.thornT -= dt;
        e.x = 180 + Math.sin(e.life * 0.5) * 55;
        if (e.pat === 0) {
          // three coiling arms, and a pair of seed drops either side of you
          if (e.shotT <= 0) { e.shotT = 0.09; for (let k = 0; k < 3; k++) eshotX(e.x, e.y, e.spin * 2.2 + k * TAU / 3, 90, { av: 0.5, avT: 2.5 }); }
          if (e.thornT <= 0) { e.thornT = 1.2; const c = aim(e.x, e.y); gateDrop(e.x, e.y + 20, c - 0.32); gateDrop(e.x, e.y + 20, c + 0.32); }
        } else if (e.pat === 1) {
          // roses: a four-petalled bloom, then a three-petalled one turned between it
          if (e.shotT <= 0) { e.shotT = 0.95; e.rk = (e.rk || 0) + 1; gateRose(e.x, e.y, e.rk % 2 ? 4 : 3, 40, 100, e.spin + e.rk * 0.4); }
          if (e.thornT <= 0) { e.thornT = 1.9; if (thornsOn()) eshot(e.x, e.y + 20, aim(e.x, e.y), 210, true); }
        } else if (e.pat === 2) {
          // the pinwheel: every blade throws along the turn of the iris, then the iris turns back and so does the wheel
          if (e.shotT <= 0) { e.shotT = 0.16; gatePinwheel(e, e.patT < 2.2 ? 1 : -1); }
          e.spin += dt * (e.patT < 2.2 ? 0.6 : -2.4);
        } else {
          // seed rain: teardrops falling from the petals in turn, and one slow coil
          if (e.shotT <= 0) { e.shotT = 0.38; e.dk = (e.dk || 0) + 1; const a = e.spin + e.dk * 2.1, k = ENEMY_S * BOSS_S, x = e.x + Math.cos(a) * 26 * k; gateDrop(x, e.y + 16, Math.PI / 2 + Math.sin(e.dk * 0.9) * 0.35); }
          if (e.thornT <= 0) { e.thornT = 0.14; eshotX(e.x, e.y, -e.spin * 1.6, 80, { av: -0.4, avT: 2.5 }); }
        }
        if (e.patT > 4.4) { e.pat = (e.pat + 1) % 4; e.patT = 0; e.shotT = 0.4; e.thornT = 0.5; }
        if (e.life > 55) e.phase = 'leave';
      },
      onDeath(e) { bigBlast(e.x, e.y, 28, 7); cancelBullets(); bossRef = null; later(1.5, () => { holdTimeline = false; showBanner('GATE DOWN', '', '#ffb347', 2); }); },
      draw: drawGate });
  });
}
function startBossV34() {
  holdTimeline = true;
  const w = spawn({ type: 'warden', name: 'HOLLOW DREADNOUGHT', x: 180, y: -90, hp: 260, boss: true, big: true, score: 30000, phase: 'enter', stage: 1, shotT: 1, t2: 0, t3: 0, spin: 0, childMax: 0,
    boxes: [[0, 0, 30]],
    update(e, dt) {
      e.t += dt; e.spin += dt * (e.stage === 3 ? 1.6 : 0.7);
      if (e.phase === 'enter') { e.y += (140 - e.y) * Math.min(1, dt * 1.2); if (e.y > 132) { e.phase = 'fight'; e.t = 0; } return; }
      e.x = 180 + Math.sin(e.t * 0.45) * (e.stage === 2 ? 30 : 70);
      e.y = 140 + Math.sin(e.t * 0.7) * 18;
      e.shotT -= dt; e.t2 -= dt; e.t3 -= dt;
      if (e.stage === 1) {
        if (e.shotT <= 0) { e.shotT = 0.95; lattice(e.x, e.y, 18, 72, e.spin, 0.45); }
        if (e.t2 <= 0) { e.t2 = 1.6; rodFan(e.x, e.y + 20, aim(e.x, e.y), 3, 0.3, 4, 100, 150); }
      } else if (e.stage === 2) {
        e.p2t = (e.p2t || 0) + dt;
        if (e.p2t > 40 && !e.wilted) { e.wilted = true; for (const o of enemies) if (o.parent === e) o.needRelease = false; showToast('THE NODES ARE WILTING. ANY SHOT HURTS THEM NOW', '#ffd79a'); }
        if (e.shotT <= 0) { e.shotT = 0.11; for (let k = 0; k < 3; k++) eshotX(e.x, e.y, e.spin * 2.5 + k * TAU / 3, 78, { av: 0.35, avT: 3 }); }
        if (e.t2 <= 0) { e.t2 = 2.8; gapWall(e.y + 40, 62, 52); }
      } else {
        if (e.shotT <= 0) { e.shotT = 0.1; for (let k = 0; k < 3; k++) eshotX(e.x, e.y, e.spin * 2 + k * TAU / 3, 100, { av: -0.4, avT: 2.5 }); }
        if (e.t2 <= 0) { e.t2 = 0.95; lattice(e.x, e.y, 10, 125, turnBy(e, 0.35), 0.8, true); }
        if (e.t3 <= 0) { e.t3 = 2.2; e.zc = !e.zc; if (e.zc) { const c = aim(e.x, e.y); for (let k = -2; k <= 2; k++) eshot(e.x, e.y + 20, c + k * 0.16, 210, true); } else zigCurtain(e.y + 30, 64, 24, 0.5, 0.5, 54); }
      }
    },
    onZero(e) {
      if (e.stage !== 1) return false;
      e.stage = 2; e.t2 = 2.2; e.invuln = true; e.hp = 0; e.maxhp = 0; e.childMax = 4 * 36;
      cancelBullets(); explode(e.x, e.y, 1.5);
      showBanner('PHASE 2', 'ONLY RELEASED SEEDS BREAK THE NODES', '#ffb347', 2.6);
      for (let i = 0; i < 4; i++) spawn({ type: 'node', part: true, parent: e, a0: i * TAU / 4, x: e.x, y: e.y, hp: 36, needRelease: true, score: 2500, big: false, fireT: 1.5 + i * 0.65, boxes: [[0, 0, 11]],
        update(n, dt) {
          const c = n.parent; n.t += dt;
          const a = n.a0 + c.spin * 0.8;
          n.x = c.x + Math.cos(a) * 58 * ENEMY_S * BOSS_S; n.y = c.y + Math.sin(a) * 46 * ENEMY_S * BOSS_S;
          n.fireT -= dt;
          if (n.fireT <= 0) { n.fireT = 2.6; eshot(n.x, n.y, aim(n.x, n.y), 190, true); }
        },
        onDeath(n) {
          explode(n.x, n.y, 1.4, '#c9f6ff');
          const c = n.parent;
          if (!enemies.some(o => o.parent === c && !o.dead && o !== n)) {
            c.invuln = false; c.stage = 3; c.childMax = 0; c.hp = c.maxhp = 340; c.armor = false; c.shotT = 0.8; c.t2 = 1.2; c.t3 = 2;
            showBanner('PHASE 3', 'THE CORE IS OPEN', '#ff6b7e', 2);
          }
        },
        draw: drawNode });
      return true;
    },
    onDeath(e) {
      for (const o of enemies) if (o.parent === e && !o.dead) { o.dead = true; explode(o.x, o.y, 1.2); }
      bigBlast(e.x, e.y, 36, 12); cancelBullets(); bossRef = null;
      startVictory(e);
    },
    draw: drawWarden });
  bossRef = w; w.song = 'bwarden';
  bossIntro(w, 'STAGE 1 GUARDIAN', 'The lattice that holds the sky', '#ff6b7e');
}


// ---------- mid-boss escorts (v36) ----------
// The mid-bosses no longer fight alone: while one is in the fight, a light stream of the stage's small fodder keeps
// coming in from the top, one small group every few seconds and never more than a handful alive at once. The
// end-of-stage bosses get no escort stream (their own brood, like the Matriarch's leeches and mites, stays).
const MIDBOSS_TYPES = new Set(['gate', 'halberd', 'spindle', 'brood', 'loom', 'choir', 'tesseract']);
const ESCORTS = [
  null,
  [() => droneWave('left', 3), () => { needler(70, 0); needler(290, 0.3); }, () => droneWave('right', 3), () => droneWave('center', 4)],
  [() => miteSwarm('left', 5), () => droneWave('right', 3), () => miteSwarm('right', 5), () => leech(Math.random() < 0.5 ? 50 : 310)],
  [() => droneWave('left', 3), () => { mine(80); mine(280); }, () => droneWave('right', 3), () => moth(Math.random() < 0.5 ? 60 : 300, { ty: 240, life: 5 })],
  [() => antibodySwarm(2, 'left'), () => droneWave('right', 3), () => antibodySwarm(2, 'right'), () => clot(Math.random() < 0.5 ? 70 : 290, { sz: 1 })],
  [() => shardRain(4, 'left'), () => droneWave('right', 3), () => shardRain(4, 'right'), () => prism(Math.random() < 0.5 ? 60 : 300, { ty: 240, life: 5 })],
];
let escortT = 3, escortI = 0;
function escortTick(dt) {
  const b = bossRef;
  if (!b || b.dead || b.dying || b.gone || !MIDBOSS_TYPES.has(b.type) || b.phase === 'enter' || b.phase === 'leave') { escortT = 3; return; }
  escortT -= dt;
  if (escortT > 0) return;
  escortT = 4.8;
  let live = 0; for (const o of enemies) if (!o.dead && !o.boss && !o.part) live++;
  if (live >= 6) { escortT = 1.5; return; }
  const list = ESCORTS[stageN] || ESCORTS[1];
  list[escortI++ % list.length]();
}

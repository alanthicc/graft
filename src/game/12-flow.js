// ---------- flow ----------
function clearField(keepShell) {
  bossRef = null; ogFx = null; holdTimeline = false; banner = null; toast = null; stageIntro = null; flash = 0; shake = 0; hitStop = 0; victory = null; hitRun = 0;
  shots = []; shards = []; eBullets = []; enemies = []; delayed = []; buds = []; cachesReset(); hazards = []; cine = null; fleshReset(); stealClear(); mutClear(); atkClear(); slowClear(); rivalReset(); bloomReset(); buzzReset(); if (typeof leechDepth !== 'undefined') { leechDepth = 0; leechFrenzyT = 0; } if (typeof leechVortexStop === 'function') leechVortexStop(); deathRings.length = 0; wrecks = []; wreckRain = 0; sacGore = []; sacRain = 0; sunfallReset(); if (typeof HV_RAGS !== 'undefined') HV_RAGS.length = 0;   // Dec 13 overnight: hunter rags never cleared — a restart inside their 1.5 s life finished burning them in the next stage
  stageT = 0; stateT = 0; evIdx = 0; chain = 0; chainT = 0; thornsFlag = false; stageV2 = false;
  if (!keepShell) clearShell(false);
}
function beginStage(n) {
  stageN = n; TIMELINE = n === 2 ? (bioLook ? TL2B : TL2) : n === 3 ? (stageV2 ? TL3V2 : TL3) : n === 4 ? TL4 : n === 5 ? TL5 : newLook ? TL1N : TL1; stageV2 = (n === 3) && stageV2; thornsFlag = n >= 2; bgT = 0; s4Reset(); dncShade = null;
  stageStats = { score: score, grafts: stats.grafts, lost: 0, chain: 0, rel: 0, t: 0, grade: null }; goalStageReset();
}
function startGame() {
  ensureAudio(); clearField(); parts = []; budLv = 0; budBest = 0;
  score = 0; lives = MODE.lives; nextExtra = EXTRA_AT[0]; bestChain = 0; bestRelease = 0; bonus = 0;
  streak = 0; streakT = 0; stats = { grafts: 0, releases: 0, overgrowths: 0, bestStreak: 0 }; continues = 0; contLeft = 0; attract = null; goalRunReset();
  Object.assign(player, { x: 180, y: H + 30, alive: true, inv: 2, respawn: 0, fireCd: 0, enter: 0.9, roll: 0, spin: 0 });
  heatReset();
  bioLook = TEST_BUILD && (startKind === 'bio' || startKind === 'bioboss');   // Dec 12: the bio-armour Stage 2 flies the infected ship too
  infShip = TEST_BUILD && (startKind === 'newship' || bioLook); infLvl = 0; infFlash = 0;
  newLook = TEST_BUILD && (startKind === 'new' || startKind === 'newboss' || infShip);
  const pk = startKind === 'new' || startKind === 'newship' || startKind === 'bio' ? 'stage' : startKind === 'newboss' || startKind === 'bioboss' ? 'boss' : startKind;
  practice = pk === 'run' ? null : { kind: pk, total: 0 };
  stageV2 = startKind === 'v2';   // Stage 3 v2: the copy runs only from the v2 practice pick
  beginStage(practice ? startStage : 1);
  state = 'play'; skyMood = 0; btnPause.textContent = 'PAUSE'; talk = null; lesson = null; ending = null;
  if (practice && (practice.kind === 'boss' || practice.kind === 'rush')) { skipToGuardian(); stageEntry(); }
  else if (practice && practice.kind === 'mid') { skipToMid(); stageEntry(); }
  else if (practice && practice.kind === 'late') { skipToLate(); stageEntry(); }
  else if (practice && practice.kind === 'wave') { waveSetup(); stageEntry(); }
  else if (stageN === 1) startLaunch(); else stageEntry();
  if (practice && practice.kind !== 'demo') practiceShell();
  markReached(stageN);
  // Dec 16 (Pat): intro card plays with the story scene (strip underneath),
  // or alone when story is off / practice. Boss/mid/late/wave picks get none.
  if (!practice || practice.kind === 'stage' || practice.kind === 'v2') stageIntroStart(null, null, 2.6, true);
  if (bioLook && stageN === 2 && practice && practice.kind === 'stage') { if (storyOn) storyTalk('bio_s2', null, true); } else storyTalk('s' + stageN); startLesson();
}
// Dec 3 (Pat): practice starts with the armour a run would have grown by then, not a bare ship.
// Plates by stage start, plus a few more for a pick that starts further in; inner rings fill first.
const PRACTICE_PLATES = [0, 12, 18, 24, 30], PRACTICE_MORE = { stage: 0, mid: 3, late: 5, boss: 6, rush: 6, wave: 6 };
function practiceShell() {
  if (graftCount() >= Math.min(33, PRACTICE_PLATES[stageN - 1] + (PRACTICE_MORE[practice.kind] || 0))) return;   // a rush keeps what it grew
  clearShell(false);
  let n = Math.min(33, PRACTICE_PLATES[stageN - 1] + (PRACTICE_MORE[practice.kind] || 0));
  for (let ri = 0; ri < 3 && n > 0; ri++) {
    const k = Math.min(n, RING_N[ri]); n -= k;   // a part-grown ring is spread evenly round the ship, not bunched on one side
    for (let i = 0; i < k; i++) { const si = Math.floor(i * RING_N[ri] / k); rings[ri][si] = { ring: ri, slot: si, age: RIPE_TIME, fly: 0, fx: 0, fy: 0 }; }
  }
}
// Dec 3 (Pat): the boss rush, opened by a full clear: the five guardians back to back, armour carried between them
function rushNext() {
  clearField(true); beginStage(stageN + 1);
  heat *= 0.5; heatStep = Math.floor(heat * 4 + 1e-6);
  Object.assign(player, { alive: true, inv: 2, respawn: 0, fireCd: 0, roll: 0, spin: 0 });
  state = 'play'; skyMood = 0; lesson = null; skipToGuardian(); stageEntry(); practiceShell();
}
// the next stage follows straight on: score, ships and the grafted shell carry over, and the ship flies back in
function nextStage() {
  clearField(true); beginStage(stageN + 1);
  heat *= 0.5; heatStep = Math.floor(heat * 4 + 1e-6);   // a breather: the new stage starts cooler
  Object.assign(player, { alive: true, inv: 2, respawn: 0, fireCd: 0, roll: 0, spin: 0 });
  state = 'play'; skyMood = 0; stageEntry(); lesson = null;
  markReached(stageN); stageIntroStart(null, null, 2.6, true); storyTalk('s' + stageN);
}
function stageEntry() { launch = null; Object.assign(player, { x: 180, y: H + 40, enter: 1.4, inv: 2.4 }); scrollV = 420; }
function gameOver() { if (offerContinue()) return; state = 'over'; stateT = 0; saveHi(); }
// the grade: grafts taken, the best chain built and ships lost, out of 100
function gradeStage() {
  const s = stageStats, g = stats.grafts - s.grafts;
  s.g = g; s.pts = [Math.min(35, Math.round(g / 8)), Math.min(30, s.chain * 3), Math.max(0, 35 - s.lost * 12)];
  const tot = s.pts[0] + s.pts[1] + s.pts[2]; s.total = tot;
  s.grade = tot >= 90 ? 'S' : tot >= 75 ? 'A' : tot >= 60 ? 'B' : tot >= 40 ? 'C' : 'D';
  if (!attract && !newLook && !(practice && (practice.kind === 'mid' || practice.kind === 'late' || practice.kind === 'rush' || practice.kind === 'wave' || practice.kind === 'v2'))) try { const k = 'graft.grade.' + MODE.key + '.' + stageN, old = store(k), order = 'DCBAS'; if (!old || order.indexOf(s.grade) > order.indexOf(old)) store(k, s.grade); } catch (e) {}
}
const BOSS_PAR = { 5: 170 };
// Dec 3 (Pat): each guardian remembers your fastest kill and the most of its attacks you got through without a hit,
// from a run, a guardian practice or the boss rush; the title's stage box shows them on the guardian picks
function guardianBest(n) { try { return JSON.parse(store('graft.gbest.' + MODE.key + '.' + n)) || null; } catch (e) { return null; } }
function saveGuardianBest(n, bt) {
  const [c, tot] = atkTally(), old = guardianBest(n) || {}, b = { t: old.t || 0, c: old.c || 0, n: old.n || tot };
  if (!b.t || bt < b.t) { if (b.t) stageStats.newBestT = true; b.t = +bt.toFixed(1); }
  if (c > b.c || !old.n) { b.c = Math.max(b.c, c); b.n = tot; }
  try { store('graft.gbest.' + MODE.key + '.' + n, JSON.stringify(b)); } catch (e) {}
}
function stageClear() {
  victory = null;
  gradeStage();
  if (!bioRes()) { bonus = lives * 10000; addScore(bonus, true); }
  // boss time bonus: 1000 for every second the guardian died under its par. Dec 2 playtest: the Root's five phases
  // take about two minutes, so its par is longer and a good kill pays about what the other guardians do
  const bt = stageStats.bossT || 0, par = BOSS_PAR[stageN] || 100;
  if (bioRes()) bioClearBonus(); else { stageStats.bossBonus = bt > 0 ? Math.max(0, Math.round(par - bt)) * 1000 : 0; addScore(stageStats.bossBonus, true); }   // bio Stage 2 pays its own bonuses (11a9-bio-results.js)
  if (bt > 0 && !attract && !newLook) saveGuardianBest(stageN, bt);
  if (practice && practice.kind === 'rush') {
    practice.total += bt;
    if (stageN >= LAST_STAGE) try { const k = 'graft.rush.' + MODE.key, old = +store(k) || 0; if (!old || practice.total < old) { store(k, String(practice.total.toFixed(1))); practice.best = true; } } catch (e) {}
  }
  goalClear();
  state = 'clear'; stateT = 0; saveHi(); sfx.oneup(); say(stageN >= LAST_STAGE ? 'The hive is broken.' : 'Stage clear.', 5);
}
function saveHi() { if (!practice && !TUNE.invincible && !TUNE.invincibleUsed && score > hiscore) { hiscore = score; store(hiKey(), String(hiscore)); } }
function toggleMode(d) {
  MODE = MODES[MODE_ORDER[(MODE_ORDER.indexOf(MODE.key) + (d || 1) + MODE_ORDER.length) % MODE_ORDER.length]];
  store('graft.mode', MODE.key);
  loadHi();
  ensureAudio(); tone(MODE.key === 'hard' ? 880 : MODE.key === 'arcade' ? 660 : 440, 0.08, 'triangle', 0.06);
}
function toggleStage(d) {
  const l = stagePicks(); let i = l.findIndex(p => p.st === startStage && p.kind === startKind); if (i < 0) i = 0;
  const p = l[(i + (d || 1) + l.length) % l.length]; startStage = p.st; startKind = p.kind;
  ensureAudio(); tone(startKind === 'run' ? 520 : 780, 0.08, 'triangle', 0.06);
}
// the pause menu: resume, this stage's bounties/goals (Dec 16, Pat: look at
// them mid-run to see how each is achieved), options, or quit to the title
// (quitting asks once more); in practice also retry (Dec 3, Pat)
const PAUSE_RUN = ['resume', 'bounties', 'options', 'quit'], PAUSE_PRACTICE = ['resume', 'retry', 'bounties', 'options', 'quit'];
function pauseRows() {
  const rows = practice && practice.kind !== 'demo' ? PAUSE_PRACTICE : PAUSE_RUN;
  return goalList(stageN) && !attract ? rows : rows.filter(r => r !== 'bounties');
}
let pauseRow = 0, quitArm = false, pausePage = 'main';
function pauseMove(d) { if (pausePage !== 'main') return; const n = pauseRows().length; pauseRow = (pauseRow + d + n) % n; quitArm = false; tone(720, 0.05, 'triangle', 0.05); }
function pauseBack() { if (pausePage === 'main') return false; pausePage = 'main'; tone(520, 0.05, 'triangle', 0.05); return true; }
function pauseSelect(row) {
  if (pausePage !== 'main') { pauseBack(); return; }
  if (row !== undefined) { if (row !== pauseRow) quitArm = false; pauseRow = row; }
  const r = pauseRows()[pauseRow];
  if (r === 'resume') togglePause();
  else if (r === 'retry') { quitArm = false; pauseRow = 0; pausePage = 'main'; startGame(); }
  else if (r === 'bounties') { quitArm = false; pausePage = 'bounties'; tone(720, 0.05, 'triangle', 0.05); }
  else if (r === 'options') openOptions('paused');
  else if (!quitArm) { quitArm = true; tone(440, 0.08, 'triangle', 0.06); }
  else quitToTitle();
}
function quitToTitle() {
  saveHi(); clearField(); parts = []; state = 'title'; stateT = 0; contLeft = 0; quitArm = false; pauseRow = 0; pausePage = 'main'; talk = null; lesson = null; ending = null; practice = null;
  btnPause.textContent = 'PAUSE'; tone(520, 0.08, 'triangle', 0.06);
}
function togglePause() {
  if (state === 'play') { state = 'paused'; pauseRow = 0; quitArm = false; pausePage = 'main'; btnPause.textContent = 'RESUME'; }
  else if (state === 'paused') { state = 'play'; pausePage = 'main'; btnPause.textContent = 'PAUSE'; }
}
function primaryAction() {
  ensureAudio();
  if (state === 'title') titleActivate();
  else if (state === 'paused') pauseSelect();
  else if (state === 'over' && contLeft > 0) { if (stateT > 0.5) takeContinue(); }
  else if (state === 'over' && stateT > 1.2) { if (!practice && scoreQualifies(score)) startNames(String(stageN)); else startGame(); }
  else if (state === 'ending' || state === 'credits') endingPress();
  else if (state === 'names') nameConfirm();
  else if (state === 'scores' && stateT > 0.4) closeScores();
  else if (state === 'clear' && stateT > RES_T0 && stateT < RESULT_READY) stateT = RESULT_READY;   // skip the count-up
  else if (state === 'clear' && stateT > RESULT_READY) { if (practice) { if (practice.kind === 'rush' && stageN < LAST_STAGE) rushNext(); else quitToTitle(); } else if (stageN < LAST_STAGE) nextStage(); else startEnding(); }
}

// ---------- the victory roll ----------
// When a stage boss dies the ship takes over: it lines up under the wreck, dives into the fireball, and a beat
// later corkscrews out of the top of it trailing smoke and sparks, then the results come up.
function startVictory(e) {
  for (const o of enemies) if (o !== e && !o.dead && !o.boss) { o.dead = true; explode(o.x, o.y, o.big ? 1.4 : 0.8); }
  const p = player;
  if (!p.alive) Object.assign(p, { alive: true, x: e.x, y: H + 30, respawn: 0 });
  victory = { t: 0, bx: e.x, by: e.y, x0: p.x, y0: p.y, burst: false, out: false };
  p.inv = 0; p.enter = 0; p.roll = 0; p.spin = 0; relHeld = false;
}
// v36: after the burst the ship clears the smoke, swings wide and comes back low in the middle of the screen,
// holds there a beat, then corkscrews away; the swing shows off the hard banks of the new roll frames
const V_LINE = 0.9, V_DIVE = 1.35, V_BURST = 2.0, V_OUT = 0.45, V_SWOOP = 1.2, V_SETTLE = 0.6, V_CORK = 2.4;
const V_END = V_BURST + V_OUT + V_SWOOP + V_SETTLE + V_CORK, V_LOW = H - 104;
const V_KICK = 0.62, V_CLIMB = 150;   // v45: the corkscrew climbs V_CLIMB in the first V_KICK of its time, then blasts off
function updateVictory(p, dt) {
  const v = victory; v.t += dt;
  const ease = (u) => u < 0 ? 0 : u > 1 ? 1 : 1 - Math.pow(1 - u, 3);
  if (v.t < V_LINE) {
    // line up below the wreck
    const u = ease(v.t / V_LINE); p.x = v.x0 + (v.bx - v.x0) * u; p.y = v.y0 + (v.by + 170 - v.y0) * u;
    p.roll = 0; p.spin = 0;
  } else if (v.t < V_DIVE) {
    // throttle up and dive into the fire
    const u = (v.t - V_LINE) / (V_DIVE - V_LINE); p.x = v.bx; p.y = v.by + 170 - 170 * u * u;
    if (Math.random() < 0.7) parts.push({ x: p.x + rand(-3, 3), y: p.y + 16, vx: rand(-20, 20), vy: rand(80, 160), life: 0.3, max: 0.3, size: rand(1.5, 2.6), kind: 'spark', color: '#9fe6ff' });
  } else if (v.t < V_BURST) {
    // inside the fireball: hidden in the flames
    p.x = v.bx; p.y = v.by;
    if (Math.random() < 0.5) explode(v.bx + rand(-14, 14), v.by + rand(-14, 14), rand(0.6, 1.1));
  } else {
    if (!v.burst) {
      v.burst = true;
      explode(v.bx, v.by, 2.4); wave(v.bx, v.by, 1.4, 0.6); flash = Math.max(flash, sunfall ? 0.1 : 0.35); shake = Math.max(shake, 0.5);
      sfx.boom(true, v.bx); rumble(0.8, 0.9, 400);
      for (let i = 0; i < 26; i++) { const a = rand(0, TAU), s = rand(80, 260); parts.push({ x: v.bx, y: v.by, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.4, 0.8), max: 0.8, size: rand(1.5, 3), kind: 'spark', color: i % 3 ? '#ffd79a' : '#eafcff' }); }
    }
    const u = v.t - V_BURST, CX = W / 2, side = v.bx < CX - 20 ? -1 : 1;
    const ox = v.bx + side * 14, oy = v.by - 84;
    if (u < V_OUT) {
      // punched out of the top of the fireball, slowing as it clears the smoke, already tipping into the turn
      const s = ease(u / V_OUT);
      p.x = v.bx + (ox - v.bx) * s; p.y = v.by + (oy - v.by) * s; p.roll = side * 0.4 * s; p.spin = 0;
      if (Math.random() < 0.6) parts.push({ x: p.x + rand(-4, 4), y: p.y + 14, vx: rand(-30, 30), vy: rand(40, 120), life: 0.4, max: 0.4, size: rand(1.5, 2.6), kind: 'spark', color: '#ffd79a' });
    } else if (u < V_OUT + V_SWOOP) {
      // a wide arc out to the side and back down to the middle, low: banked hard into the turn, rolling level as it lands
      const s = (u - V_OUT) / V_SWOOP, e = s * s * (3 - 2 * s), q = 1 - e;
      const mx = clamp(v.bx + side * 130, 40, W - 40), my = (oy + V_LOW) / 2 - 30;
      const nx = q * q * ox + 2 * q * e * mx + e * e * CX, ny = q * q * oy + 2 * q * e * my + e * e * V_LOW;
      const vx = (nx - p.x) / Math.max(dt, 1e-3);
      p.x = nx; p.y = ny; p.spin = 0;
      p.roll += (clamp(vx / 160, -1, 1) * 1.15 - p.roll) * Math.min(1, dt * 10);
    } else if (u < V_OUT + V_SWOOP + V_SETTLE) {
      // settled low and centred: level out and hold a beat before the climb
      const s = (u - V_OUT - V_SWOOP) / V_SETTLE;
      p.x = CX; p.y = V_LOW + Math.sin(s * Math.PI) * 4; p.roll *= Math.max(0, 1 - dt * 12); p.spin = 0;
      if (s > 0.9) p.roll = 0;
    } else {
      // the corkscrew: nose straight up, rolling about its own length, three and a half turns, slow then fast
      const s = (u - V_OUT - V_SWOOP - V_SETTLE) / V_CORK, spinUp = Math.min(1, s / 0.15);
      // v40: the afterburner lights as the climb starts, a kick of fire and smoke off the pad, then a roaring plume
      // the whole way up and out of the screen
      if (!v.cork) {
        v.cork = true; v.ign = 0;
        flash = Math.max(flash, sunfall ? 0.05 : 0.18); shake = Math.max(shake, 0.55); rumble(0.7, 0.8, 300); sfx.afterburn();
        for (let i = 0; i < 22; i++) { const a = Math.PI / 2 + rand(-0.9, 0.9), sp = rand(60, 220); parts.push({ x: p.x + rand(-5, 5), y: p.y + 20, vx: Math.cos(a) * sp * 1.4, vy: Math.sin(a) * sp, life: rand(0.35, 0.6), max: 0.6, size: rand(5, 10), kind: 'fire' }); }
        for (let i = 0; i < 8; i++) { const sd = i % 2 ? 1 : -1, sp = rand(90, 170); parts.push({ x: p.x + sd * rand(6, 12), y: p.y + 26, vx: sd * sp, vy: rand(10, 50), life: rand(0.9, 1.4), max: 1.4, size: rand(9, 15), kind: 'smoke' }); }
        for (let i = 0; i < 16; i++) { const a = Math.PI / 2 + rand(-1.1, 1.1), sp = rand(120, 320); parts.push({ x: p.x, y: p.y + 20, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.3, 0.6), max: 0.6, size: rand(1.5, 2.8), kind: 'spark', color: i % 2 ? '#fff2b0' : '#ffa040' }); }
      }
      v.ign += dt; v.thrust = v.blast ? Math.min(2, 1 + (t - v.blast) * 12) : Math.min(1, v.ign / 0.08);
      if (Math.random() < 0.9) parts.push({ x: p.x + rand(-3, 3), y: p.y + 34, vx: rand(-25, 25), vy: rand(140, 260), life: rand(0.2, 0.35), max: 0.35, size: rand(2, 3.4), kind: 'spark', color: Math.random() < 0.5 ? '#9fe6ff' : '#3aa8ff' });
      if (Math.random() < 0.3) parts.push({ x: p.x + rand(-4, 4), y: p.y + 84, vx: rand(-20, 20), vy: rand(30, 90), life: rand(0.8, 1.2), max: 1.2, size: rand(7, 12), kind: 'smoke' });
      if (Math.random() < 0.6) parts.push({ x: p.x + rand(-3, 3), y: p.y + 26, vx: rand(-60, 60), vy: rand(200, 360), life: 0.3, max: 0.3, size: rand(1.4, 2.4), kind: 'spark', color: Math.random() < 0.5 ? '#eafcff' : '#5ac8ff' });
      // v45 (Pat: "speed up as it exits, like a blast of speed"): a slow rolling climb up a third of the screen,
      // then the afterburner kicks: a shock ring, a white-hot plume twice as long, the sky rushing past, and the
      // ship is gone off the top in a blink
      v.rollA = (v.rollA || 0) + TAU * (v.blast ? 6 : 3) * spinUp * dt / V_CORK;
      p.roll = v.rollA; p.spin = 0; p.x = CX;
      if (s < V_KICK) p.y = V_LOW - V_CLIMB * Math.pow(s / V_KICK, 1.6);
      else {
        if (!v.blast) {
          v.blast = t; v.ign = 0; v.by0 = p.y; v.vy = 260;
          wave(p.x, p.y + 30, 1.1, 0.45); flash = Math.max(flash, sunfall ? 0.05 : 0.16); shake = Math.max(shake, 0.7); rumble(0.9, 1, 260);
          sfx.afterburn(); sfx.boom(false, p.x); scrollV = Math.max(scrollV, 900);
          for (let i = 0; i < 26; i++) { const a = Math.PI / 2 + rand(-0.5, 0.5), sp = rand(200, 480); parts.push({ x: p.x + rand(-4, 4), y: p.y + 30, vx: Math.cos(a) * sp * 0.8, vy: Math.sin(a) * sp, life: rand(0.25, 0.5), max: 0.5, size: rand(1.5, 3), kind: 'spark', color: Math.random() < 0.5 ? '#ffffff' : '#7fd8ff' }); }
          for (let i = 0; i < 10; i++) { const sd = i % 2 ? 1 : -1, sp = rand(140, 260); parts.push({ x: p.x + sd * rand(4, 10), y: p.y + 34, vx: sd * sp, vy: rand(20, 80), life: rand(0.6, 1), max: 1, size: rand(8, 13), kind: 'smoke' }); }
        }
        v.vy += 5200 * dt; p.y -= v.vy * dt;   // from 260 to over 1500 units a second in a quarter of a second
        // speed streaks peeling off the hull as it goes
        for (let i = 0; i < 3; i++) parts.push({ x: p.x + rand(-10, 10), y: p.y + rand(-10, 30), vx: 0, vy: rand(500, 900), life: rand(0.08, 0.16), max: 0.16, size: rand(1.2, 2.2), kind: 'spark', color: i ? '#cfefff' : '#ffffff' });
      }
    }
    if (v.t >= V_END || p.y < -40) stageClear();
  }
}

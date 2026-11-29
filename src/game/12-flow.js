// ---------- flow ----------
function clearField(keepShell) {
  bossRef = null; ogFx = null; holdTimeline = false; banner = null; toast = null; flash = 0; shake = 0; hitStop = 0; victory = null;
  shots = []; shards = []; eBullets = []; enemies = []; delayed = []; buds = []; hazards = []; cine = null;
  stageT = 0; stateT = 0; evIdx = 0; chain = 0; thornsFlag = false;
  if (!keepShell) clearShell(false);
}
function beginStage(n) {
  stageN = n; TIMELINE = n === 2 ? TL2 : n === 3 ? TL3 : n === 4 ? TL4 : n === 5 ? TL5 : TL1; thornsFlag = n >= 2; bgT = 0;
  stageStats = { score: score, grafts: stats.grafts, lost: 0, chain: 0, rel: 0, t: 0, grade: null };
}
function startGame() {
  ensureAudio(); clearField(); parts = []; budLv = 0; budBest = 0;
  score = 0; lives = MODE.lives; nextExtra = 150000; bestChain = 0; bestRelease = 0; bonus = 0;
  streak = 0; streakT = 0; stats = { grafts: 0, releases: 0, overgrowths: 0, bestStreak: 0 }; continues = 0; contLeft = 0; attract = null;
  Object.assign(player, { x: 180, y: H + 30, alive: true, inv: 2, respawn: 0, fireCd: 0, enter: 0.9, roll: 0, spin: 0 });
  heatReset();
  practice = startKind === 'run' ? null : { kind: startKind };
  beginStage(practice ? startStage : 1);
  state = 'play'; skyMood = 0; btnPause.textContent = 'PAUSE'; talk = null; lesson = null; ending = null;
  if (practice && practice.kind === 'boss') { skipToGuardian(); stageEntry(); }
  else if (stageN === 1) startLaunch(); else stageEntry();
  markReached(stageN); storyTalk('s' + stageN); startLesson();
}
// the next stage follows straight on: score, ships and the grafted shell carry over, and the ship flies back in
function nextStage() {
  clearField(true); beginStage(stageN + 1);
  heat *= 0.5; heatStep = Math.floor(heat * 4 + 1e-6);   // a breather: the new stage starts cooler
  Object.assign(player, { alive: true, inv: 2, respawn: 0, fireCd: 0, roll: 0, spin: 0 });
  state = 'play'; skyMood = 0; stageEntry(); lesson = null;
  markReached(stageN); storyTalk('s' + stageN);
}
function stageEntry() { launch = null; Object.assign(player, { x: 180, y: H + 40, enter: 1.4, inv: 2.4 }); scrollV = 420; }
function gameOver() { if (offerContinue()) return; state = 'over'; stateT = 0; saveHi(); }
// the grade: grafts taken, the best chain built and ships lost, out of 100
function gradeStage() {
  const s = stageStats, g = stats.grafts - s.grafts;
  s.g = g; s.pts = [Math.min(35, Math.round(g / 8)), Math.min(30, s.chain * 3), Math.max(0, 35 - s.lost * 12)];
  const tot = s.pts[0] + s.pts[1] + s.pts[2]; s.total = tot;
  s.grade = tot >= 90 ? 'S' : tot >= 75 ? 'A' : tot >= 60 ? 'B' : tot >= 40 ? 'C' : 'D';
  if (!attract) try { const k = 'graft.grade.' + MODE.key + '.' + stageN, old = store(k), order = 'DCBAS'; if (!old || order.indexOf(s.grade) > order.indexOf(old)) store(k, s.grade); } catch (e) {}
}
function stageClear() {
  victory = null;
  bonus = lives * 10000; addScore(bonus, true); gradeStage();
  // boss time bonus: 1000 for every second the guardian died under 100 seconds
  const bt = stageStats.bossT || 0; stageStats.bossBonus = bt > 0 ? Math.max(0, Math.round(100 - bt)) * 1000 : 0; addScore(stageStats.bossBonus, true);
  state = 'clear'; stateT = 0; saveHi(); sfx.oneup(); say(stageN >= LAST_STAGE ? 'The hive is broken.' : 'Stage clear.', 5);
}
function saveHi() { if (!practice && score > hiscore) { hiscore = score; store(hiKey(), String(hiscore)); } }
function toggleMode(d) {
  MODE = MODES[MODE_ORDER[(MODE_ORDER.indexOf(MODE.key) + (d || 1) + MODE_ORDER.length) % MODE_ORDER.length]];
  store('graft.mode', MODE.key);
  hiscore = parseInt(store(hiKey()) || '0', 10) || 0;
  ensureAudio(); tone(MODE.key === 'hard' ? 880 : MODE.key === 'arcade' ? 660 : 440, 0.08, 'triangle', 0.06);
}
function toggleStage(d) {
  const l = stagePicks(); let i = l.findIndex(p => p.st === startStage && p.kind === startKind); if (i < 0) i = 0;
  const p = l[(i + (d || 1) + l.length) % l.length]; startStage = p.st; startKind = p.kind;
  ensureAudio(); tone(startKind === 'run' ? 520 : 780, 0.08, 'triangle', 0.06);
}
// the pause menu: resume, options, or quit to the title (quitting asks once more)
const PAUSE_ROWS = ['resume', 'options', 'quit'];
let pauseRow = 0, quitArm = false;
function pauseMove(d) { pauseRow = (pauseRow + d + PAUSE_ROWS.length) % PAUSE_ROWS.length; quitArm = false; tone(720, 0.05, 'triangle', 0.05); }
function pauseSelect(row) {
  if (row !== undefined) { if (row !== pauseRow) quitArm = false; pauseRow = row; }
  const r = PAUSE_ROWS[pauseRow];
  if (r === 'resume') togglePause();
  else if (r === 'options') openOptions('paused');
  else if (!quitArm) { quitArm = true; tone(440, 0.08, 'triangle', 0.06); }
  else quitToTitle();
}
function quitToTitle() {
  saveHi(); clearField(); parts = []; state = 'title'; stateT = 0; contLeft = 0; quitArm = false; pauseRow = 0; talk = null; lesson = null; ending = null; practice = null;
  btnPause.textContent = 'PAUSE'; tone(520, 0.08, 'triangle', 0.06);
}
function togglePause() {
  if (state === 'play') { state = 'paused'; pauseRow = 0; quitArm = false; btnPause.textContent = 'RESUME'; }
  else if (state === 'paused') { state = 'play'; btnPause.textContent = 'PAUSE'; }
}
function primaryAction() {
  ensureAudio();
  if (state === 'title') startGame();
  else if (state === 'paused') pauseSelect();
  else if (state === 'over' && contLeft > 0) { if (stateT > 0.5) takeContinue(); }
  else if (state === 'over' && stateT > 1.2) { if (!practice && scoreQualifies(score)) startNames(String(stageN)); else startGame(); }
  else if (state === 'ending' || state === 'credits') endingPress();
  else if (state === 'names') nameConfirm();
  else if (state === 'scores' && stateT > 0.4) closeScores();
  else if (state === 'clear' && stateT > RES_T0 && stateT < RESULT_READY) stateT = RESULT_READY;   // skip the count-up
  else if (state === 'clear' && stateT > RESULT_READY) { if (practice) quitToTitle(); else if (stageN < LAST_STAGE) nextStage(); else startEnding(); }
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
const V_LINE = 0.9, V_DIVE = 1.35, V_BURST = 2.0, V_END = 5.0, V_BACK = 0.28, V_LOW = 440;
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
      explode(v.bx, v.by, 2.4); wave(v.bx, v.by, 1.4, 0.6); flash = Math.max(flash, 0.35); shake = Math.max(shake, 0.5);
      sfx.boom(true, v.bx); rumble(0.8, 0.9, 400);
      for (let i = 0; i < 26; i++) { const a = rand(0, TAU), s = rand(80, 260); parts.push({ x: v.bx, y: v.by, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.4, 0.8), max: 0.8, size: rand(1.5, 3), kind: 'spark', color: i % 3 ? '#ffd79a' : '#eafcff' }); }
    }
    // blown back out of the fire to the lower middle of the screen, then a long corkscrew climb up through the whole
    // screen where it is easy to watch: three barrel rolls and one full turn, slow at first and accelerating away
    const u = (v.t - V_BURST) / (V_END - V_BURST), cx = Math.max(70, Math.min(W - 70, v.bx));
    if (u < V_BACK) {
      const s = ease(u / V_BACK);
      p.x = v.bx + (cx - v.bx) * s; p.y = v.by + (V_LOW - v.by) * s;
      p.roll = 0; p.spin = 0;
    } else {
      // a twist in place: nose straight up, rolling about its own length at a steady rate, three full turns
      const s = (u - V_BACK) / (1 - V_BACK), spinUp = Math.min(1, s / 0.15);
      v.rollA = (v.rollA || 0) + TAU * 3.6 * spinUp * dt / ((V_END - V_BURST) * (1 - V_BACK));
      p.roll = v.rollA; p.spin = 0; p.x = cx;
      p.y = V_LOW - (V_LOW + 60) * Math.pow(s, 2.2);
    }
    if (v.t >= V_END || p.y < -40) stageClear();
  }
}

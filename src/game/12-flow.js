// ---------- flow ----------
function clearField() {
  bossRef = null; holdTimeline = false; banner = null; toast = null; flash = 0; shake = 0; hitStop = 0;
  shots = []; shards = []; eBullets = []; enemies = []; delayed = [];
  stageT = 0; stateT = 0; evIdx = 0; chain = 0; thornsFlag = false;
  clearShell(false);
}
function startGame() {
  ensureAudio(); clearField(); parts = [];
  score = 0; lives = MODE.lives; nextExtra = 150000; bestChain = 0; bestRelease = 0; bonus = 0;
  streak = 0; streakT = 0; stats = { grafts: 0, releases: 0, overgrowths: 0, bestStreak: 0 };
  Object.assign(player, { x: 180, y: H + 30, alive: true, inv: 2, respawn: 0, fireCd: 0, enter: 0.9 });
  heatReset();
  state = 'play'; skyMood = 0; startLaunch(); btnPause.textContent = 'PAUSE';
}
function gameOver() { state = 'over'; stateT = 0; saveHi(); }
function stageClear() { bonus = lives * 10000; addScore(bonus); state = 'clear'; stateT = 0; saveHi(); sfx.oneup(); say('Stage clear.', 5); }
function saveHi() { if (score > hiscore) { hiscore = score; store(hiKey(), String(hiscore)); } }
function toggleMode() {
  MODE = MODE.key === 'arcade' ? MODES.casual : MODES.arcade;
  store('graft.mode', MODE.key);
  hiscore = parseInt(store(hiKey()) || '0', 10) || 0;
  ensureAudio(); tone(MODE.key === 'arcade' ? 660 : 440, 0.08, 'triangle', 0.06);
}
function togglePause() {
  if (state === 'play') { state = 'paused'; btnPause.textContent = 'RESUME'; }
  else if (state === 'paused') { state = 'play'; btnPause.textContent = 'PAUSE'; }
}
function primaryAction() {
  ensureAudio();
  if (state === 'title') startGame();
  else if (state === 'paused') togglePause();
  else if (state === 'over' && stateT > 1.2) startGame();
  else if (state === 'clear' && stateT > 3) { state = 'title'; stateT = 0; }
}


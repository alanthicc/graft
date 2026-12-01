// ---------- loop ----------
let lastTime = performance.now(), acc = 0;
const STEP = 1 / 60;
function loop(now) {
  requestAnimationFrame(loop);
  let d = (now - lastTime) / 1000; lastTime = now;
  if (!(d > 0)) d = 0; if (d > 0.25) d = 0.25;
  acc += d;
  pollPad();
  let n = 0;
  while (acc >= STEP && n < 8) { update(slowStep(STEP)); acc -= STEP; n++; }
  if (n >= 8) acc = 0;
  render();
  if (GL) GL.frame(cvs, d);
}
if (document.fonts && document.fonts.load) { document.fonts.load('800 20px "Unbounded"').catch(() => {}); document.fonts.load('600 12px "IBM Plex Mono"').catch(() => {}); }
window.__graft = { render, update, startGame, release, keys, player, graftCount,
  get state() { return state; }, get stageT() { return stageT; }, get enemies() { return enemies; }, get eBullets() { return eBullets; },
  get score() { return score; }, get lives() { return lives; }, get chain() { return chain; }, get bestRelease() { return bestRelease; }, get streak() { return streak; }, get stats() { return stats; }, get mode() { return MODE.key; }, get stageN() { return stageN; }, get stageStats() { return stageStats; }, get startStage() { return startStage; }, get heat() { return heat; }, get opt() { return opt; }, get padBind() { return PADBIND; }, get keyBind() { return BIND; }, get musVol() { return musVol; }, get buds() { return buds; }, get budLv() { return budLv; }, toggleMode, openOptions };
requestAnimationFrame(loop);

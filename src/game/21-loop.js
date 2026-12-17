// ---------- loop ----------
let lastTime = performance.now(), acc = 0;
const STEP = 1 / 60;
// Watch the frame rate while a stage plays. If frames average slower than about 45 a second for 4 seconds running,
// step to lighter effects: lite 1 draws the GPU pass at the art's own size, lite 2 also drops the wide bloom halo.
// Hitches (a hidden tab, a long load) are ignored; a device that keeps up is never touched.
function perfWatch(d) {
  if (PERF.lite >= 2 || !GL || state !== 'play' || (typeof document !== 'undefined' && document.hidden) || d > 0.2) { PERF.slow = 0; return; }
  PERF.ema += (d - PERF.ema) * 0.05;
  PERF.slow = PERF.ema > 1 / 45 ? PERF.slow + d : 0;
  if (PERF.slow > 4) { PERF.lite++; PERF.slow = 0; PERF.ema = 1 / 60; layout(); try { console.info('GRAFT: lighter effects', PERF.lite); } catch (e) {} }
}
// Dec 11 (Pat asked whether the Dreadnought fight slows on purpose; it doesn't, beyond tiny hit freezes): on the
// test link only, the backquote key shows the frame rate, the lighter-effects level and what is on screen, so a slow
// stretch can be told apart from the machine falling behind.
const FPSM = { on: false, n: 0, t: 0, fps: 0, lo: 99, low: 99 };
if (TEST_BUILD && typeof window !== 'undefined') window.addEventListener('keydown', (e) => { if (e.code === 'Backquote') FPSM.on = !FPSM.on; });
function fpsMeter(d) {
  FPSM.n++; FPSM.t += d; if (d > 0) FPSM.lo = Math.min(FPSM.lo, 1 / d);
  if (FPSM.t >= 0.5) { FPSM.fps = FPSM.n / FPSM.t; FPSM.low = FPSM.lo; FPSM.n = 0; FPSM.t = 0; FPSM.lo = 99; }
  if (!FPSM.on) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  const s = `FPS ${FPSM.fps.toFixed(0)} (low ${FPSM.low.toFixed(0)})  LITE ${PERF.lite}  BULLETS ${eBullets.length}  BITS ${parts.length}  FOES ${enemies.length}`;
  ctx.font = '600 13px monospace'; ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(4, 4, ctx.measureText(s).width + 12, 20);
  ctx.fillStyle = FPSM.fps < 55 ? '#ffb070' : '#bfffd0'; ctx.fillText(s, 10, 19); ctx.restore();
}
function loop(now) {
  requestAnimationFrame(loop);
  let d = (now - lastTime) / 1000; lastTime = now;
  if (!(d > 0)) d = 0; if (d > 0.25) d = 0.25;
  acc += d;
  pollPad();
  perfWatch(d);
  let n = 0;
  const cap = PERF.lite ? 3 : 8;   // a slow device runs a little slow rather than piling up catch-up steps
  while (acc >= STEP && n < cap) { update(tuneStep(slowStep(STEP))); acc -= STEP; n++; }
  if (n >= cap) acc = 0;
  render();
  if (TEST_BUILD) fpsMeter(d);
  if (GL) GL.frame(cvs, d);
}
// Dec 17: embedded UI faces gate rendering (not the loop) so title widths never
// flash in a fallback face; a timeout keeps a slow font from holding the screen.
const fontGate = (document.fonts && document.fonts.load)
  ? Promise.all(['600 20px "Barlow Condensed"', '700 20px "Barlow Condensed"', '500 12px "IBM Plex Mono"', '600 12px "IBM Plex Mono"'].map(f => document.fonts.load(f).catch(() => {})))
  : Promise.resolve();
window.__graft = { render, update, startGame, release, keys, player, graftCount,
  get state() { return state; }, get stageT() { return stageT; }, get enemies() { return enemies; }, get eBullets() { return eBullets; },
  get score() { return score; }, get lives() { return lives; }, get chain() { return chain; }, get bestRelease() { return bestRelease; }, get streak() { return streak; }, get stats() { return stats; }, get mode() { return MODE.key; }, get stageN() { return stageN; }, get stageStats() { return stageStats; }, get startStage() { return startStage; }, get heat() { return heat; }, get opt() { return opt; }, get padBind() { return PADBIND; }, get keyBind() { return BIND; }, get musVol() { return musVol; }, get buds() { return buds; }, get budLv() { return budLv; }, toggleMode, openOptions };
fontGate.then(() => { fontReady = true; }, () => { fontReady = true; });
if (typeof setTimeout !== 'undefined') setTimeout(() => { fontReady = true; }, 1200);
requestAnimationFrame(loop);

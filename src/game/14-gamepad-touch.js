// ---------- gamepad (PS / Xbox / any standard pad) ----------
// Left stick or d-pad moves, Cross/Square release (tap) or overgrow (hold), L1/R1/L2/R2 focus, Options pauses, Share toggles music
let padMode = false, padPS = true, padPrev = [], padPrevAx = 0, padPrevAy = 0, padAx = 0, padAy = 0, padFocus = false, padIdx = -1;
// ---------- rumble ----------
// The pad's two motors: strong is the heavy low motor, weak the fast buzzy one (0..1 each), for ms milliseconds.
// A new effect replaces the running one, so a small buzz never cuts off a bigger rumble still playing.
// Works where the browser supports it (Chrome and Edge with a DualShock 4, DualSense or Xbox pad). R3 turns it off.
let rumbleOn = store('graft.rumble') !== '0', rumbleEnd = 0, rumbleLvl = 0;
function rumble(strong, weak, ms) {
  if (!rumbleOn || !padMode || padIdx < 0 || typeof navigator === 'undefined' || !navigator.getGamepads) return;
  const now = performance.now(), lvl = Math.max(strong, weak);
  if (now < rumbleEnd && lvl < rumbleLvl * 0.8) return;
  try {
    const gp = navigator.getGamepads()[padIdx], a = gp && gp.vibrationActuator;
    if (a && a.playEffect) { const p = a.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: clamp(strong, 0, 1), weakMagnitude: clamp(weak, 0, 1) }); if (p && p.catch) p.catch(() => {}); }
    else if (gp && gp.hapticActuators && gp.hapticActuators[0] && gp.hapticActuators[0].pulse) gp.hapticActuators[0].pulse(lvl, ms);
    else return;
    rumbleEnd = now + ms; rumbleLvl = lvl;
  } catch (e) {}
}
// ---------- impacts ----------
// One place for how hard each kind of moment hits: a freeze of the action (hit-stop), screen shake, a flash,
// the controller's rumble. The sounds are played by the code that calls it.
const IMPACT = {
  kill:   { stop: 0.016, shake: 0,    flash: 0,    rs: 0.26, rw: 0.45, ms: 100 },   // Dec 7 (Pat: "yes lets test it"): small kills no longer shake; shake is kept for moments that carry news (research: rare shake)
  big:    { stop: 0.07, shake: 0.55, flash: 0.08, rs: 0.7,  rw: 0.8,  ms: 320 },
  blast:  { stop: 0.04, shake: 0.65,  flash: 0.1,  rs: 0.85, rw: 0.7,  ms: 360 },
  part:   { stop: 0.09, shake: 0.5,  flash: 0,    rs: 0.6,  rw: 0.7,  ms: 260 },   // v37: a boss part breaks
  phase:  { stop: 0.16, shake: 0.8,  flash: 0.18, rs: 0.8,  rw: 0.8,  ms: 500 },   // v37: a boss changes phase
  wreck:  { stop: 0.12, shake: 0.95, flash: 0,    rs: 0.9,  rw: 0.9,  ms: 600 },   // v52: a big part dies, no white
  boss:   { stop: 0.32, shake: 1.35, flash: 0.5,  rs: 1,    rw: 1,    ms: 1600 },
  player: { stop: 0.2,  shake: 1.05,  flash: 0.35, rs: 1,    rw: 0.9,  ms: 800 },
  crack:  { stop: 0.035, shake: 0.32, flash: 0,    rs: 0.55, rw: 0.4,  ms: 150 },   // Dec 2: a dart tearing a plate lands as a hit
  graft:  { stop: 0,    shake: 0,    flash: 0,    rs: 0,    rw: 0.18, ms: 35 },
};
const ENEMY_SHAKE = { big: 1, blast: 1, part: 1, phase: 1, wreck: 1 };   // Dec 14 (Pat): shake only on mid/end boss DEATH, never destroyable parts
function impact(kind, k) {
  const m = IMPACT[kind]; if (!m) return; k = k === undefined ? 1 : k;
  if (m.stop) hitStop = Math.max(hitStop, m.stop * k);
  // Dec 12 (Pat): "remove the screen shake from enemies... Save for mid and end bosses"; Dec 14: only on
  // mid/end boss DEATH, not destroyable parts — enemy kinds never shake; boss death, hits on you and plate
  // cracks (player-side) keep theirs
  if (m.shake && !ENEMY_SHAKE[kind]) shake = Math.max(shake, m.shake * k);
  if (m.flash) flash = Math.max(flash, m.flash * k * (typeof sunfall !== 'undefined' && sunfall ? 0.2 : 1));   // the falling sun is its own light: no white wash over it
  if (m.ms) rumble(m.rs * k, m.rw * k, m.ms * Math.max(0.5, k));
}
function padName(id) { return /054c|dualsense|dualshock|wireless controller|playstation/i.test(id || ''); }
window.addEventListener('gamepadconnected', (e) => { padPS = padName(e.gamepad && e.gamepad.id); showToast('CONTROLLER READY', '#7fe0b0'); });
function pollPad() {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
  let gp = null;
  try { const all = navigator.getGamepads(); for (let i = 0; i < all.length; i++) { const g = all[i]; if (g && g.connected !== false && g.buttons && g.buttons.length) { gp = g; padIdx = g.index !== undefined ? g.index : i; break; } } } catch (err) { return; }
  if (!gp) { if (padPrev.length) { padPrev = []; padAx = padAy = 0; padFocus = false; if (relHeld) relUp(); } return; }
  const now = gp.buttons.map((bt) => !!bt && (bt.pressed || bt.value > 0.5));
  const down = (i) => now[i] && !padPrev[i], up = (i) => !now[i] && padPrev[i];
  let ax = +gp.axes[0] || 0, ay = +gp.axes[1] || 0; const m = Math.hypot(ax, ay);
  if (m < 0.2) ax = ay = 0; else { const k = Math.min(1, (m - 0.2) / 0.7) / m; ax *= k; ay *= k; }
  if (now[14]) ax = -1; if (now[15]) ax = 1; if (now[12]) ay = -1; if (now[13]) ay = 1;
  padAx = ax; padAy = ay; padFocus = padHas('focus', now);
  const any = now.some(Boolean) || m > 0.5;
  if (any && !padMode) { padMode = true; padPS = padName(gp.id); }
  if (any) ensureAudio();
  if (any && attractWake()) { padPrev = now; padPrevAx = ax; padPrevAy = ay; return; }
  if (state === 'over' && contLeft > 0 && padDown('release', now, padPrev)) { hurryContinue(); padPrev = now; return; }
  if (state === 'options') { optPad(now, padPrev, ax, ay); padPrev = now; padPrevAx = ax; padPrevAy = ay; return; }
  if (state === 'hangar') {
    if (ax < -0.6 && padPrevAx >= -0.6) hangarShip(-1); else if (ax > 0.6 && padPrevAx <= 0.6) hangarShip(1);
    else if (down(1) || padDown('pause', now, padPrev)) hangarBack(); else if (down(0) || down(9)) hangarGo();
    padPrev = now; padPrevAx = ax; padPrevAy = ay; return;
  }
  if (state === 'gallery') {
    if (ax < -0.6 && padPrevAx >= -0.6) galMove(-1); else if (ax > 0.6 && padPrevAx <= 0.6) galMove(1);
    if (down(1) || down(0) || padDown('pause', now, padPrev)) closeGallery();
    padPrev = now; padPrevAx = ax; padPrevAy = ay; return;
  }
  if (state === 'goals') {
    if (ax < -0.6 && padPrevAx >= -0.6) goalsPage(-1); else if (ax > 0.6 && padPrevAx <= 0.6) goalsPage(1);
    else if ((down(0) || down(1) || down(4) || down(5) || padDown('pause', now, padPrev)) && stateT > 0.3) closeGoals();
    padPrev = now; padPrevAx = ax; padPrevAy = ay; return;
  }
  if (state === 'names' || state === 'scores' || talk || state === 'ending' || state === 'credits') {
    const eU = ay < -0.6 && padPrevAy >= -0.6, eD = ay > 0.6 && padPrevAy <= 0.6, eL = ax < -0.6 && padPrevAx >= -0.6, eR = ax > 0.6 && padPrevAx <= 0.6;
    if (state === 'names') { if (eU) nameSpin(-1); if (eD) nameSpin(1); if (eL) nameMove(-1); if (eR) nameMove(1); if (down(0)) { if (names.i < 2) nameMove(1); else nameConfirm(); } else if (down(1)) nameMove(-1); else if (down(9)) nameConfirm(); }
    else if (state === 'scores') { if (eL) scoresShip(-1); else if (eR) scoresShip(1); else if ((down(0) || down(1)) && stateT > 0.3) closeScores(); }
    else if (talk && padDown('pause', now, padPrev)) talkSkip();
    else if (down(0) || padDown('release', now, padPrev)) { if (talk) talkNext(); else primaryAction(); }
    keys.down = state === 'credits' && ay > 0.5;
    padPrev = now; padPrevAx = ax; padPrevAy = ay; return;
  }
  if (state === 'title' && down(2)) { openScores(); padPrev = now; return; }
  if (state === 'title' && down(1)) { openGallery(); padPrev = now; return; }
  if (state === 'title' && (down(4) || down(5))) { openGoals(); padPrev = now; return; }
  if (state === 'play' && padDown('release', now, padPrev)) relPress();
  if (state === 'play' && practice && practice.kind === 'wave') { if (down(3)) waveStep(1); else if (down(1)) waveStep(-1); }   // Dec 9: wave room on a pad, Triangle/Circle (Y/B) step waves, like Q/E
  if (relHeld && !padHas('release', now) && PADBIND.release.some(i => padPrev[i])) relUp();
  if ((state === 'title' || state === 'paused') && down(3)) { openOptions(state); padPrev = now; return; }
  if (padDown('pause', now, padPrev)) { if (state === 'play' || state === 'paused') togglePause(); else primaryAction(); }
  else if (down(0) && state !== 'play') primaryAction();
  if (down(8)) setMusic(!musicOn);
  if (down(11)) { rumbleOn = !rumbleOn; store('graft.rumble', rumbleOn ? '1' : '0'); showToast(rumbleOn ? 'RUMBLE ON' : 'RUMBLE OFF', '#7fe0b0'); if (rumbleOn) rumble(0.5, 0.5, 160); }
  if (state === 'title' && ((ax < -0.6 && padPrevAx >= -0.6) || (ax > 0.6 && padPrevAx <= 0.6))) toggleMode(ax < 0 ? -1 : 1);
  if (state === 'title' && ((ay < -0.6 && padPrevAy >= -0.6) || (ay > 0.6 && padPrevAy <= 0.6))) toggleStage(ay < 0 ? -1 : 1);
  if (state === 'paused' && ((ay < -0.6 && padPrevAy >= -0.6) || (ay > 0.6 && padPrevAy <= 0.6))) pauseMove(ay < 0 ? -1 : 1);
  if (state === 'paused' && down(1)) togglePause();
  padPrev = now; padPrevAx = ax; padPrevAy = ay;
}
function prompt2(rest) { return (touchMode && !padMode ? 'TAP ' : padMode ? (padPS ? 'PRESS CROSS ' : 'PRESS A ') : 'PRESS ENTER ') + rest; }

let movePtr = null, lastPX = 0, lastPY = 0, touchDX = 0, touchDY = 0;
function enableTouch() { if (!touchMode) { touchMode = true; touchUI.hidden = false; layout(); } }
window.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch' || e.pointerType === 'pen') enableTouch();
  if (e.target.closest && e.target.closest('button')) return;
  if (attractWake()) return;
  ensureAudio();
  const vr = viewEl().getBoundingClientRect(), gy = (e.clientY - vr.top) / Math.max(1, vr.height) * H, gx = (e.clientX - vr.left) / Math.max(1, vr.width) * W;
  if (state === 'options') { optTap(gx, gy); return; }
  if (state === 'names') { namesTap(gx, gy); return; }
  if (state === 'scores') { if (gy > 150 && gy < 200 && (gx < 110 || gx > W - 110)) scoresShip(gx < W / 2 ? -1 : 1); else if (stateT > 0.3) closeScores(); return; }
  if (state === 'gallery') { galleryTap(gx); return; }
  if (state === 'goals') { goalsTap(gx, gy); return; }
  if (state === 'hangar') { hangarTap(gx, gy); return; }
  if (talk && state === 'play') { talkNext(); return; }
  if (state === 'title') {
    if (gy > 470 && gy < 512) { toggleMode(1); return; }
    if (gy >= 512 && gy < 546) { toggleStage(1); return; }
    if (gy >= 600 && gy < 626) { if (gx >= W * 0.62) openGallery(); else if (gx >= W * 0.37) openGoals(); else openOptions('title'); return; }
    if (gy >= 566 && gy < 590) { openScores(); return; }
  }
  if (state === 'paused') { const i = Math.floor((gy - PAUSE_Y0 + PAUSE_DY / 2) / PAUSE_DY); if (i >= 0 && i < pauseRows().length) pauseSelect(i); else togglePause(); return; }
  if (state !== 'play') { primaryAction(); return; }
  if (movePtr === null) { movePtr = e.pointerId; lastPX = e.clientX; lastPY = e.clientY; }
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerId !== movePtr) return;
  touchDX += (e.clientX - lastPX) / scale * 1.25; touchDY += (e.clientY - lastPY) / scale * 1.25;
  lastPX = e.clientX; lastPY = e.clientY;
});
function endMove(e) { if (e.pointerId === movePtr) movePtr = null; }
window.addEventListener('pointerup', endMove);
window.addEventListener('pointercancel', endMove);
window.addEventListener('contextmenu', (e) => e.preventDefault());
btnRelease.addEventListener('pointerdown', (e) => { e.preventDefault(); enableTouch(); ensureAudio(); if (talk) talkNext(); else if (state === 'play') relPress(); btnRelease.classList.add('down'); try { btnRelease.setPointerCapture(e.pointerId); } catch (err) {} });
const relBtnUp = () => { relUp(); btnRelease.classList.remove('down'); };
btnRelease.addEventListener('pointerup', relBtnUp);
btnRelease.addEventListener('pointercancel', () => { relHeld = false; btnRelease.classList.remove('down'); });
btnFocus.addEventListener('pointerdown', (e) => { e.preventDefault(); enableTouch(); touchFocus = !touchFocus; btnFocus.setAttribute('aria-pressed', touchFocus ? 'true' : 'false'); });
btnMute.addEventListener('click', () => { ensureAudio(); setMuted(!muted); btnMute.blur(); });
btnMusic.addEventListener('click', () => { ensureAudio(); setMusic(!musicOn); btnMusic.blur(); });
btnPause.addEventListener('click', () => { if (talk) { talkSkip(); btnPause.blur(); return; } if (state === 'play' || state === 'paused') togglePause(); else primaryAction(); btnPause.blur(); });


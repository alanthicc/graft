// ---------- gamepad (PS / Xbox / any standard pad) ----------
// Left stick or d-pad moves, Cross/Square release (tap) or overgrow (hold), L1/R1/L2/R2 focus, Options pauses, Share toggles music
let padMode = false, padPS = true, padPrev = [], padPrevAx = 0, padAx = 0, padAy = 0, padFocus = false;
function padName(id) { return /054c|dualsense|dualshock|wireless controller|playstation/i.test(id || ''); }
window.addEventListener('gamepadconnected', (e) => { padPS = padName(e.gamepad && e.gamepad.id); showToast('CONTROLLER READY', '#7fe0b0'); });
function pollPad() {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
  let gp = null;
  try { for (const g of navigator.getGamepads()) if (g && g.connected !== false && g.buttons && g.buttons.length) { gp = g; break; } } catch (err) { return; }
  if (!gp) { if (padPrev.length) { padPrev = []; padAx = padAy = 0; padFocus = false; if (relHeld) relUp(); } return; }
  const now = gp.buttons.map((bt) => !!bt && (bt.pressed || bt.value > 0.5));
  const down = (i) => now[i] && !padPrev[i], up = (i) => !now[i] && padPrev[i];
  let ax = +gp.axes[0] || 0, ay = +gp.axes[1] || 0; const m = Math.hypot(ax, ay);
  if (m < 0.2) ax = ay = 0; else { const k = Math.min(1, (m - 0.2) / 0.7) / m; ax *= k; ay *= k; }
  if (now[14]) ax = -1; if (now[15]) ax = 1; if (now[12]) ay = -1; if (now[13]) ay = 1;
  padAx = ax; padAy = ay; padFocus = !!(now[4] || now[5] || now[6] || now[7]);
  const any = now.some(Boolean) || m > 0.5;
  if (any && !padMode) { padMode = true; padPS = padName(gp.id); }
  if (any) ensureAudio();
  if (state === 'play' && (down(0) || down(2))) relPress();
  if ((up(0) || up(2)) && !now[0] && !now[2]) relUp();
  if (down(9)) { if (state === 'play' || state === 'paused') togglePause(); else primaryAction(); }
  else if (down(0) && state !== 'play') primaryAction();
  if (down(8)) setMusic(!musicOn);
  if (state === 'title' && ((ax < -0.6 && padPrevAx >= -0.6) || (ax > 0.6 && padPrevAx <= 0.6))) toggleMode();
  padPrev = now; padPrevAx = ax;
}
function prompt2(rest) { return (touchMode && !padMode ? 'TAP ' : padMode ? (padPS ? 'PRESS CROSS ' : 'PRESS A ') : 'PRESS ENTER ') + rest; }

let movePtr = null, lastPX = 0, lastPY = 0, touchDX = 0, touchDY = 0;
function enableTouch() { if (!touchMode) { touchMode = true; touchUI.hidden = false; layout(); } }
window.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch' || e.pointerType === 'pen') enableTouch();
  if (e.target.closest && e.target.closest('button')) return;
  ensureAudio();
  if (state === 'title') {
    const r = viewEl().getBoundingClientRect(), gy = (e.clientY - r.top) / Math.max(1, r.height) * H;
    if (gy > 470 && gy < 520) { toggleMode(); return; }
  }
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
btnRelease.addEventListener('pointerdown', (e) => { e.preventDefault(); enableTouch(); ensureAudio(); if (state === 'play') relPress(); btnRelease.classList.add('down'); try { btnRelease.setPointerCapture(e.pointerId); } catch (err) {} });
const relBtnUp = () => { relUp(); btnRelease.classList.remove('down'); };
btnRelease.addEventListener('pointerup', relBtnUp);
btnRelease.addEventListener('pointercancel', () => { relHeld = false; btnRelease.classList.remove('down'); });
btnFocus.addEventListener('pointerdown', (e) => { e.preventDefault(); enableTouch(); touchFocus = !touchFocus; btnFocus.setAttribute('aria-pressed', touchFocus ? 'true' : 'false'); });
btnMute.addEventListener('click', () => { ensureAudio(); setMuted(!muted); btnMute.blur(); });
btnMusic.addEventListener('click', () => { ensureAudio(); setMusic(!musicOn); btnMusic.blur(); });
btnPause.addEventListener('click', () => { if (state === 'play' || state === 'paused') togglePause(); else primaryAction(); btnPause.blur(); });


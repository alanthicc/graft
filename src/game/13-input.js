// ---------- input ----------
const keys = {};
let relHeld = false, relHeldT = 0, relDone = false;
function relPress() { if (relHeld) return; relHeld = true; relHeldT = 0; relDone = false; }
function relUp() { if (relHeld && !relDone) release(false); relHeld = false; }
window.addEventListener('keydown', (e) => {
  if (attractWake()) { e.preventDefault(); return; }
  if (state === 'over' && contLeft > 0 && KEYMAP[e.code] === 'release' && !e.repeat) { e.preventDefault(); hurryContinue(); return; }
  if (state === 'options') { ensureAudio(); optKey(e); return; }
  if (state === 'names') { ensureAudio(); namesKey(e); return; }
  if (state === 'gallery') { galleryKey(e); return; }
  if (state === 'goals') { goalsKey(e); return; }
  if (state === 'hangar') { hangarKey(e); return; }
  if (state === 'scores') {
    e.preventDefault(); if (e.repeat) return;
    const a = KEYMAP[e.code];
    if (e.code === 'ArrowLeft' || a === 'left') scoresShip(-1); else if (e.code === 'ArrowRight' || a === 'right') scoresShip(1);
    else if (stateT > 0.3) closeScores();
    return;
  }
  if (talk || state === 'ending' || state === 'credits') {
    const a2 = KEYMAP[e.code]; if (a2) { e.preventDefault(); keys[a2] = true; }
    if (talk && isPauseKey(e.code)) { e.preventDefault(); if (!e.repeat) talkSkip(); return; }
    if (!e.repeat && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space' || e.code === 'KeyZ' || a2 === 'release')) { e.preventDefault(); ensureAudio(); if (talk) talkNext(); else primaryAction(); }
    return;
  }
  if (state === 'title' && e.code === 'KeyH' && !e.repeat) { openScores(); return; }
  if (state === 'title' && e.code === 'KeyG' && !e.repeat) { openGallery(); return; }
  if (state === 'title' && e.code === 'KeyT' && !e.repeat) { openGoals(); return; }
  const act = KEYMAP[e.code];
  if (act) { e.preventDefault(); keys[act] = true; if (act === 'release' && !e.repeat && state === 'play') relPress(); if (state === 'title' && !e.repeat && (act === 'left' || act === 'right')) titleAdjust(act === 'left' ? -1 : 1); if (state === 'title' && !e.repeat && (act === 'up' || act === 'down')) titleMove(act === 'up' ? -1 : 1); if (state === 'paused' && !e.repeat && (act === 'up' || act === 'down')) pauseMove(act === 'up' ? -1 : 1); if (state === 'paused' && pausePage !== 'main' && !e.repeat && act === 'left') pauseBack(); }
  if (state === 'play' && practice && practice.kind === 'wave' && !e.repeat && (e.code === 'KeyQ' || e.code === 'KeyE')) { e.preventDefault(); waveStep(e.code === 'KeyE' ? 1 : -1); return; }
  if (e.code === 'KeyO' && (state === 'title' || (state === 'paused' && pausePage === 'main')) && !e.repeat) { e.preventDefault(); openOptions(state); return; }
  if (e.code === 'Enter' || e.code === 'NumpadEnter' || ((e.code === 'Space' || e.code === 'KeyZ') && state !== 'play')) { e.preventDefault(); if (!e.repeat) primaryAction(); }
  else if (e.code === 'Space') e.preventDefault();
  else if (isPauseKey(e.code)) { if (!(state === 'paused' && pauseBack())) togglePause(); }
  else if (e.code === 'KeyM') setMuted(!muted);
  else if (e.code === 'KeyN') setMusic(!musicOn);
  else if (e.code === 'KeyV') { setVoice(!voiceOn); showToast(voiceOn ? 'VOICE ON' : 'VOICE OFF', '#7fe0b0'); if (voiceOn) say('Voice on.', 5); }
  if (act) ensureAudio();
});
window.addEventListener('keyup', (e) => { const act = KEYMAP[e.code]; if (act) { keys[act] = false; if (act === 'release') relUp(); } });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; relHeld = false; if (state === 'play') togglePause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') togglePause(); });


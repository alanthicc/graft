// ---------- input ----------
const keys = {};
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'focus', ShiftRight: 'focus', KeyX: 'release', KeyK: 'release' };
let relHeld = false, relHeldT = 0, relDone = false;
function relPress() { if (relHeld) return; relHeld = true; relHeldT = 0; relDone = false; }
function relUp() { if (relHeld && !relDone) release(false); relHeld = false; }
window.addEventListener('keydown', (e) => {
  const act = KEYMAP[e.code];
  if (act) { e.preventDefault(); keys[act] = true; if (act === 'release' && !e.repeat && state === 'play') relPress(); if (state === 'title' && !e.repeat && (act === 'left' || act === 'right')) toggleMode(); if (state === 'title' && !e.repeat && (act === 'up' || act === 'down')) toggleStage(act === 'up' ? -1 : 1); }
  if (e.code === 'Enter' || e.code === 'NumpadEnter' || ((e.code === 'Space' || e.code === 'KeyZ') && state !== 'play')) { e.preventDefault(); if (!e.repeat) primaryAction(); }
  else if (e.code === 'Space') e.preventDefault();
  else if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  else if (e.code === 'KeyM') setMuted(!muted);
  else if (e.code === 'KeyN') setMusic(!musicOn);
  else if (e.code === 'KeyV') { setVoice(!voiceOn); showToast(voiceOn ? 'VOICE ON' : 'VOICE OFF', '#7fe0b0'); if (voiceOn) say('Voice on.', 5); }
  if (act) ensureAudio();
});
window.addEventListener('keyup', (e) => { const act = KEYMAP[e.code]; if (act) { keys[act] = false; if (act === 'release') relUp(); } });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; relHeld = false; if (state === 'play') togglePause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') togglePause(); });


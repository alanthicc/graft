// ---------- options ----------
// Difficulty, music and effects volume, the announcer, screen shake, rumble, and remappable keys and pad buttons.
// Opened from the title (O, Triangle / Y, or the OPTIONS box) and from the pause screen. Settings are saved in the browser.
const KEY_DEFAULT = { up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  focus: ['ShiftLeft', 'ShiftRight'], release: ['KeyX', 'KeyK'], pause: ['KeyP'] };
const PAD_DEFAULT = { focus: [4, 5, 6, 7], release: [0, 2], pause: [9] };
const loadJSON = (k, d) => { try { const v = JSON.parse(store(k)); if (v && typeof v === 'object') return Object.assign(JSON.parse(JSON.stringify(d)), v); } catch (e) {} return JSON.parse(JSON.stringify(d)); };
let BIND = loadJSON('graft.keys', KEY_DEFAULT), PADBIND = loadJSON('graft.pad', PAD_DEFAULT);
let KEYMAP = {};
function rebuildKeymap() { KEYMAP = {}; for (const act of Object.keys(BIND)) if (act !== 'pause') for (const c of BIND[act]) KEYMAP[c] = act; }
rebuildKeymap();
const isPauseKey = (code) => code === 'Escape' || BIND.pause.includes(code);
const padHas = (act, now) => PADBIND[act].some(i => now[i]);
const padDown = (act, now, prev) => PADBIND[act].some(i => now[i] && !prev[i]);
const PAD_NAMES_PS = ['CROSS', 'CIRCLE', 'SQUARE', 'TRIANGLE', 'L1', 'R1', 'L2', 'R2', 'SHARE', 'OPTIONS', 'L3', 'R3', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'PS', 'PAD'];
const PAD_NAMES_X = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'VIEW', 'MENU', 'LS', 'RS', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'HOME', 'PAD'];
const padBtnName = (i) => (padPS ? PAD_NAMES_PS : PAD_NAMES_X)[i] || 'B' + i;
function keyName(code) {
  if (!code) return '-';
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Arrow(.*)/, (m, d) => d.toUpperCase()).replace('ShiftLeft', 'L-SHIFT').replace('ShiftRight', 'R-SHIFT')
    .replace('ControlLeft', 'L-CTRL').replace('ControlRight', 'R-CTRL').replace('AltLeft', 'L-ALT').replace('AltRight', 'R-ALT').replace('Space', 'SPACE').toUpperCase();
}
const SHAKE_NAMES = ['OFF', 'HALF', 'FULL'];
const OPT_ROWS = ['mode', 'music', 'sfx', 'graftsnd', 'ship', 'voice', 'shake', 'flash', 'hitbox', 'rumble', 'story', 'lesson', 'controls', 'back'];
const CTL_ROWS = ['up', 'down', 'left', 'right', 'focus', 'release', 'pause', 'reset', 'back'];
const opt = { page: 'main', row: 0, col: 0, listen: null, t: 0 };
function openOptions(from) { optFrom = from; state = 'options'; opt.page = 'main'; opt.row = 0; opt.listen = null; opt.t = 0; ensureAudio(); uiTick(1); }
function closeOptions() { state = optFrom; opt.listen = null; uiTick(0); }
function uiTick(k) { tone(k ? 720 : 520, 0.05, 'triangle', 0.05); }
function setMusicVol(v) { musVol = clamp(v, 0, 10); store('graft.musvol', String(musVol)); MUSIC_VOL = 0.22 * musVol / 10; if (musicGain && musicOn) { try { musicGain.gain.cancelScheduledValues(0); } catch (e) {} musicGain.gain.value = MUSIC_VOL; } }
function setSfxVol(v) { sfxVol = clamp(v, 0, 10); store('graft.sfxvol', String(sfxVol)); if (sfxBus) sfxBus.gain.value = sfxVol / 10; }
function optRows() { return opt.page === 'main' ? OPT_ROWS : CTL_ROWS; }
function optMove(d) { const n = optRows().length; opt.row = (opt.row + d + n) % n; uiTick(1); }
// change the selected setting left (-1) or right (+1)
function optChange(d) {
  if (opt.page === 'controls') { opt.col = opt.col ? 0 : 1; uiTick(1); return; }
  const r = OPT_ROWS[opt.row];
  if (r === 'mode') { if (optFrom === 'paused') { tone(200, 0.08, 'square', 0.04); return; } toggleMode(d); return; }
  if (r === 'music') setMusicVol(musVol + d);
  else if (r === 'sfx') { setSfxVol(sfxVol + d); sfx.bud(sfxVol); return; }
  else if (r === 'graftsnd') { graftSnd = (graftSnd + d + GRAFT_SNDS.length) % GRAFT_SNDS.length; store('graft.graftsnd2', String(graftSnd)); if (gvOn()) gvDemo(); else for (let i = 0; i < 6; i++) sfx.graft(i, W / 2); return; }
  else if (r === 'ship') { setShip((SHIP + d + SHIPS.length) % SHIPS.length); store('graft.ship', String(SHIP)); return; }
  else if (r === 'voice') { setVoice(!voiceOn); if (voiceOn) say('Voice on.', 5); }
  else if (r === 'shake') { shakeLvl = (shakeLvl + d + 3) % 3; store('graft.shake', String(shakeLvl)); shake = 0.5; }
  else if (r === 'flash') { softFlash = !softFlash; store('graft.flash', softFlash ? '1' : '0'); flash = 0.4; }
  else if (r === 'hitbox') { hitboxOn = !hitboxOn; store('graft.hitbox', hitboxOn ? '1' : '0'); }
  else if (r === 'story') { storyOn = !storyOn; store('graft.story', storyOn ? '1' : '0'); }
  else if (r === 'lesson') { lessonOn = !lessonOn; store('graft.lesson', lessonOn ? '0' : '1'); }
  else if (r === 'rumble') { rumbleOn = !rumbleOn; store('graft.rumble', rumbleOn ? '1' : '0'); if (rumbleOn) rumble(0.5, 0.5, 160); }
  else return;
  uiTick(1);
}
function optSelect() {
  const r = optRows()[opt.row];
  if (opt.page === 'main') {
    if (r === 'controls') { opt.page = 'controls'; opt.row = 0; opt.col = padMode ? 1 : 0; uiTick(1); }
    else if (r === 'back') closeOptions();
    else optChange(1);
    return;
  }
  if (r === 'back') { opt.page = 'main'; opt.row = OPT_ROWS.indexOf('controls'); uiTick(0); return; }
  if (r === 'reset') { BIND = loadJSON('', KEY_DEFAULT); PADBIND = loadJSON('', PAD_DEFAULT); saveBinds(); showToast('CONTROLS RESET', '#7fe0b0'); uiTick(1); return; }
  if (opt.col === 1 && !PADBIND[r]) { tone(200, 0.08, 'square', 0.04); return; }   // movement is always the stick and d-pad
  opt.listen = { act: r, pad: opt.col === 1, t: 0 }; uiTick(1);
}
function optBack() { if (opt.listen) { opt.listen = null; return; } if (opt.page === 'controls') { opt.page = 'main'; opt.row = OPT_ROWS.indexOf('controls'); uiTick(0); } else closeOptions(); }
function saveBinds() { store('graft.keys', JSON.stringify(BIND)); store('graft.pad', JSON.stringify(PADBIND)); rebuildKeymap(); }
// a key pressed while waiting for a new binding: it becomes the action's main key, and leaves any action that had it
function bindKey(code) {
  const act = opt.listen.act;
  if (code === 'Escape' || code === 'Enter') { opt.listen = null; return; }
  for (const a of Object.keys(BIND)) BIND[a] = BIND[a].filter(c => c !== code);
  BIND[act] = [code].concat(BIND[act].slice(0, 1).filter(c => c !== code));
  opt.listen = null; saveBinds(); uiTick(1);
}
function bindPad(btn) {
  const act = opt.listen.act;
  if (btn >= 12 && btn <= 15) return;                 // the d-pad steers
  for (const a of Object.keys(PADBIND)) PADBIND[a] = PADBIND[a].filter(i => i !== btn);
  PADBIND[act] = [btn];
  opt.listen = null; saveBinds(); uiTick(1);
}
function optKey(e) {
  e.preventDefault(); if (e.repeat) return;
  if (opt.listen) { if (!opt.listen.pad) bindKey(e.code); else if (e.code === 'Escape') opt.listen = null; return; }
  const act = KEYMAP[e.code];
  if (act === 'up') optMove(-1); else if (act === 'down') optMove(1);
  else if (act === 'left') optChange(-1); else if (act === 'right') optChange(1);
  else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space' || e.code === 'KeyZ') optSelect();
  else if (e.code === 'Escape' || e.code === 'Backspace' || e.code === 'KeyO') optBack();
}
// the pad on the options screen: stick or d-pad moves and changes, Cross picks, Circle goes back
function optPad(now, prev, ax, ay) {
  if (opt.listen) { if (opt.listen.pad) for (let i = 0; i < now.length; i++) if (now[i] && !prev[i]) { bindPad(i); return; } return; }
  if (ay < -0.6 && padPrevAy >= -0.6) optMove(-1); else if (ay > 0.6 && padPrevAy <= 0.6) optMove(1);
  if (ax < -0.6 && padPrevAx >= -0.6) optChange(-1); else if (ax > 0.6 && padPrevAx <= 0.6) optChange(1);
  if (now[0] && !prev[0]) optSelect();
  if ((now[1] && !prev[1]) || (now[3] && !prev[3])) optBack();
}
const OPT_Y0 = 196, OPT_DY = 26;
function optTap(gx, gy) {
  if (opt.listen) { opt.listen = null; return; }
  const i = Math.floor((gy - OPT_Y0 + OPT_DY / 2) / OPT_DY);
  if (i < 0 || i >= optRows().length) { optBack(); return; }
  opt.row = i;
  const r = optRows()[i];
  if (opt.page === 'main' && ['mode', 'music', 'sfx', 'graftsnd', 'ship', 'shake', 'flash'].includes(r)) optChange(gx < W / 2 + 40 ? -1 : 1);
  else if (opt.page === 'controls' && CTL_ROWS.slice(0, 7).includes(r)) { opt.col = gx > 250 ? 1 : 0; optSelect(); }
  else optSelect();
}
function optValue(r) {
  if (r === 'mode') return MODE.name;
  if (r === 'music') return musVol;
  if (r === 'sfx') return sfxVol;
  if (r === 'graftsnd') return GRAFT_SNDS[graftSnd];
  if (r === 'ship') return SHIPS[SHIP];
  if (r === 'voice') return voiceOn ? 'ON' : 'OFF';
  if (r === 'shake') return SHAKE_NAMES[shakeLvl];
  if (r === 'flash') return softFlash ? 'SOFT' : 'FULL';
  if (r === 'hitbox') return hitboxOn ? 'ON' : 'OFF';
  if (r === 'rumble') return rumbleOn ? 'ON' : 'OFF';
  if (r === 'story') return storyOn ? 'ON' : 'OFF';
  if (r === 'lesson') return lessonOn ? 'ON' : 'OFF';
  return '';
}
const OPT_LABEL = { mode: 'DIFFICULTY', music: 'MUSIC', sfx: 'EFFECTS', graftsnd: 'GRAFT SOUND', ship: 'SHIP', voice: 'ANNOUNCER', shake: 'SCREEN SHAKE', flash: 'FLASHES', hitbox: 'SHOW HITBOX', rumble: 'RUMBLE', story: 'STORY SCENES', lesson: 'HOW TO PLAY', controls: 'CONTROLS', back: 'BACK',
  up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', focus: 'FOCUS', release: 'RELEASE', pause: 'PAUSE', reset: 'RESET TO DEFAULTS' };
function drawOptions() {
  opt.t += 1 / 60;
  // Dec 16 (Pat): options from the title sit on the hero painting; from
  // pause they keep the darkened game, like pause itself
  if (optFrom === 'paused') dim(0.6); else uiHeroBg();
  const rows = optRows(), h = 96 + rows.length * OPT_DY;
  ctx.fillStyle = 'rgba(8,12,20,0.62)'; ctx.fillRect(18, OPT_Y0 - 72, W - 36, h + 12);
  ctx.strokeStyle = 'rgba(232,237,242,0.3)'; ctx.lineWidth = 1; ctx.strokeRect(18.5, OPT_Y0 - 71.5, W - 37, h + 11);
  steelText(opt.page === 'main' ? 'OPTIONS' : 'CONTROLS', W / 2, OPT_Y0 - 34, 26, '#f2f4f6', '#8a97a5', null);
  uiSash(W / 2, OPT_Y0 - 24, 170);
  if (opt.page === 'controls') { txt('KEY', 214, OPT_Y0 - 12, 8, opt.col ? UI.mute : UI.amber, 'center', FD, 600); txt('PAD', 290, OPT_Y0 - 12, 8, opt.col ? UI.amber : UI.mute, 'center', FD, 600); }
  rows.forEach((r, i) => {
    const y = OPT_Y0 + i * OPT_DY, sel = i === opt.row, lock = r === 'mode' && optFrom === 'paused';
    if (sel) { ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fillRect(30, y - 11, W - 60, 20); ctx.fillStyle = '#c8a35e'; ctx.fillRect(44, y + 7, 150, 1); }
    const lc = lock ? UI.mute : sel ? UI.txt : UI.soft;
    txt(OPT_LABEL[r], 56, y + 3, 10, lc, 'left', FD, 600);
    if (opt.page === 'main') {
      const v = optValue(r);
      if (r === 'music' || r === 'sfx') {
        for (let k = 0; k < 10; k++) { ctx.fillStyle = k < v ? (sel ? UI.amber : UI.seed) : UI.lo; ctx.fillRect(196 + k * 10, y - 4, 8, 7); }
        txt(String(v), 316, y + 3, 9, lc, 'right', FD, 600);
      } else if (v !== '') {
        txt(String(v), 316, y + 3, 10, lock ? UI.mute : sel ? UI.amber : UI.soft, 'right', FD, 600);
        if (sel && !lock && r !== 'controls' && r !== 'back') { chevron(236, y - 1, -1, UI.vein); chevron(322, y - 1, 1, UI.vein); }
      }
      if (r === 'controls' || r === 'back') txt('>', 316, y + 3, 10, sel ? UI.amber : UI.mute, 'right', FD, 600);
    } else if (CTL_ROWS.indexOf(r) < 7) {
      const wait = opt.listen && opt.listen.act === r, blink = Math.sin(opt.t * 10) > 0;
      const kv = wait && !opt.listen.pad ? (blink ? 'PRESS A KEY' : '') : keyName(BIND[r][0]);
      const pv = wait && opt.listen.pad ? (blink ? 'PRESS' : '') : PADBIND[r] ? padBtnName(PADBIND[r][0]) : 'STICK';
      txt(kv, 214, y + 3, 9, sel && opt.col === 0 ? UI.amber : UI.soft, 'center', FD, 600);
      txt(pv, 290, y + 3, 9, sel && opt.col === 1 ? UI.amber : PADBIND[r] ? UI.soft : UI.mute, 'center', FD, 600);
    }
  });
  uiToken('options', 334, OPT_Y0 + opt.row * OPT_DY - 2);
  const hy = OPT_Y0 + rows.length * OPT_DY + 12;
  const hint = opt.listen ? (opt.listen.pad ? 'Press a pad button.  ESC cancels.' : 'Press a key.  ESC cancels.')
    : touchMode && !padMode ? 'Tap a row to change it.  Tap outside to go back.'
    : padMode ? (padPS ? 'STICK: MOVE / CHANGE   CROSS: PICK   CIRCLE: BACK' : 'STICK: MOVE / CHANGE   A: PICK   B: BACK')
    : opt.page === 'main' ? 'UP/DOWN: MOVE   LEFT/RIGHT: CHANGE   ENTER: PICK   ESC: BACK' : 'LEFT/RIGHT: KEY OR PAD   ENTER: REBIND   ESC: BACK';
  txt(hint, W / 2, hy, 7, UI.mute, 'center', FM, 500);
  if (opt.page === 'main' && OPT_ROWS[opt.row] === 'graftsnd') txt(gvOn() ? 'Hits as the tendril bites the seed, then seals it in.' : 'The sound when a seed grafts onto a bullet.', W / 2, hy + 12, 7, UI.soft, 'center', FM, 500);
  if (opt.page === 'main' && OPT_ROWS[opt.row] === 'ship') txt(['Lancer: wide fan of wing bolts. Focus pinches it tight.', 'Pike: heavy talon bolts. Focus fuses them into a piercing spear.', 'Halo: lock-on darts seek weak points. Focus locks one target.', 'Mantis: short-range shears. Fly in close. Focus: crossing arcs.', 'Spire: pearl darts. Focus: each full plate becomes a gun drone.'][SHIP], W / 2, hy + 12, 7, UI.soft, 'center', FM, 500);
  if (opt.page === 'main' && OPT_ROWS[opt.row] === 'lesson') txt('Maro walks you through the ship at the start of Stage 1.', W / 2, hy + 12, 7, UI.soft, 'center', FM, 500);
  if (opt.page === 'main' && OPT_ROWS[opt.row] === 'hitbox') txt('A thin ring at the exact hitbox edge, round the white core.', W / 2, hy + 12, 7, UI.soft, 'center', FM, 500);
  if (opt.page === 'main' && OPT_ROWS[opt.row] === 'mode') txt(optFrom === 'paused' ? 'Difficulty changes between runs.' : MODE.desc, W / 2, hy + 12, 7, UI.soft, 'center', FM, 500);
}

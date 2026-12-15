// ---------- Q3: test-only tuning panel ----------
// This whole file is excluded from the normal build by tools/build.mjs. Pat can tune the numbers below
// while flying the test link, screenshot the changed-values line at the top, and send it back to bake in.
const TUNE_DEFAULTS = { siphonR: 45, siphonPull: 160, frenzyWindow: 1.0, faceHp: 340, heartHp: 500, artHp: 150,
  sweepPeriod: 5.0, spiralPeriod: 0.24, wallCamp: 1.5, gameSpeed: 1.0, invincible: false };
const TUNE_KNOBS = [
  { key: 'siphonR', code: 'SR', name: 'SIPHON R', step: 5, min: 10, max: 120, dec: 0 },
  { key: 'siphonPull', code: 'SP', name: 'SIPHON PULL', step: 20, min: 0, max: 500, dec: 0 },
  { key: 'frenzyWindow', code: 'FW', name: 'FRENZY WINDOW', step: 0.1, min: 0.1, max: 3, dec: 1 },
  { key: 'faceHp', code: 'FHP', name: 'FACE HP', step: 20, min: 20, max: 1200, dec: 0 },
  { key: 'heartHp', code: 'HHP', name: 'HEART HP', step: 50, min: 50, max: 2000, dec: 0 },
  { key: 'artHp', code: 'AHP', name: 'ARTERY HP', step: 10, min: 10, max: 600, dec: 0 },
  { key: 'sweepPeriod', code: 'SW', name: 'FACE SWEEP', step: 0.5, min: 0.5, max: 15, dec: 1 },
  { key: 'spiralPeriod', code: 'FS', name: 'FACE SPIRAL', step: 0.02, min: 0.04, max: 1, dec: 2 },
  { key: 'wallCamp', code: 'WC', name: 'WALL CAMP', step: 0.25, min: 0.25, max: 6, dec: 2 },
  { key: 'gameSpeed', code: 'GS', name: 'GAME SPEED', step: 0.25, min: 0.25, max: 1, dec: 2 },
];
const TUNE_JUMPS = ['port', 'stbd', 'chest', 'face', 'heart', 'death'];
const tunePanel = { open: false, prevState: null, row: 0, scroll: 0, drag: null, hold: null, padPrev: [], padAy: 0 };
const tuneFmt = (v, dec) => dec ? (+v).toFixed(dec).replace(/0+$/, '').replace(/\.$/, '') : String(Math.round(v));
function tuneClampKnob(k, v) {
  v = Number(v);
  if (!isFinite(v)) v = TUNE_DEFAULTS[k.key];
  v = clamp(v, k.min, k.max);
  return Math.round(v / k.step) * k.step;
}
function tuneSave() {
  const out = {};
  for (const k of TUNE_KNOBS) out[k.key] = TUNE[k.key];
  out.invincible = !!TUNE.invincible;
  try { localStorage.setItem('graftTune', JSON.stringify(out)); } catch (e) {}
}
function tuneLoad() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem('graftTune') || 'null'); } catch (e) {}
  if (!saved) return;
  for (const k of TUNE_KNOBS) if (saved[k.key] !== undefined) TUNE[k.key] = tuneClampKnob(k, saved[k.key]);
  TUNE.invincible = !!saved.invincible;
  if (TUNE.invincible) TUNE.invincibleUsed = true;
}
function tuneReport() {
  const bits = [];
  for (const k of TUNE_KNOBS) if (Math.abs(TUNE[k.key] - TUNE_DEFAULTS[k.key]) > 1e-9) bits.push(k.code + tuneFmt(TUNE[k.key], k.dec));
  if (TUNE.invincible) bits.push('INV1');
  return bits.length ? bits.join(' ') : 'DEFAULTS';
}
function tuneApplyLiveHp() {
  const e = bossRef;
  if (!e || e.type !== 'crown') return;
  const scale = (o, max) => { if (!o || o.dead) return; const f = o.maxhp > 0 ? clamp(o.hp / o.maxhp, 0, 1) : 1; o.maxhp = max; o.hp = Math.max(1, Math.round(max * f)); };
  scale(e.face, TUNE.faceHp);
  if (e.stage === 3) { scale(e, TUNE.heartHp); for (const o of e.arteries || []) scale(o, TUNE.artHp); e.childMax = TUNE.artHp * 2; }
}
function tuneAdjust(i, dir) {
  const k = TUNE_KNOBS[i]; if (!k) return;
  TUNE[k.key] = tuneClampKnob(k, TUNE[k.key] + dir * k.step);
  tuneApplyLiveHp(); tuneSave();
  if (typeof tone === 'function') tone(dir > 0 ? 760 : 560, 0.04, 'triangle', 0.035);
}
function tuneReset() {
  for (const k of TUNE_KNOBS) TUNE[k.key] = TUNE_DEFAULTS[k.key];
  TUNE.invincible = false;
  tuneApplyLiveHp(); tuneSave();
  if (typeof tone === 'function') tone(520, 0.07, 'triangle', 0.04);
}
function tuneRows() {
  return [
    ...TUNE_KNOBS.map((k, i) => ({ kind: 'knob', i, label: k.name, value: tuneFmt(TUNE[k.key], k.dec) })),
    { kind: 'invincible', label: 'INVINCIBLE', value: TUNE.invincible ? 'ON' : 'OFF' },
    ...TUNE_JUMPS.map(j => ({ kind: 'jump', jump: j, label: 'JUMP ' + (j === 'stbd' ? 'STARBOARD' : j.toUpperCase()), value: 'GO' })),
    { kind: 'reset', label: 'RESET DEFAULTS', value: 'GO' },
    { kind: 'close', label: 'CLOSE', value: 'GO' },
  ];
}
function tuneOpen() {
  if (tunePanel.open) return;
  tunePanel.open = true; tunePanel.prevState = state; tunePanel.scroll = clamp(tunePanel.scroll, 0, tuneMaxScroll());
  for (const k in keys) keys[k] = false;
  relHeld = false; touchDX = touchDY = 0; padAx = padAy = 0; padFocus = false;
  if (state === 'play') { state = 'paused'; btnPause.textContent = 'RESUME'; }
}
function tuneClose() {
  if (!tunePanel.open) return;
  tunePanel.open = false; tunePanel.drag = null;
  for (const k in keys) keys[k] = false;
  relHeld = false; touchDX = touchDY = 0; padAx = padAy = 0; padFocus = false;
  if (tunePanel.prevState === 'play' && state === 'paused') { state = 'play'; btnPause.textContent = 'PAUSE'; }
  tunePanel.prevState = null;
}
function tuneToggle() { tunePanel.open ? tuneClose() : tuneOpen(); }
function tuneActivate(row) {
  if (!row) return;
  if (row.kind === 'knob') tuneAdjust(row.i, 1);
  else if (row.kind === 'invincible') {
    TUNE.invincible = !TUNE.invincible;
    if (TUNE.invincible) TUNE.invincibleUsed = true;
    tuneSave();
  }
  else if (row.kind === 'jump') tuneJump(row.jump);
  else if (row.kind === 'reset') tuneReset();
  else if (row.kind === 'close') tuneClose();
}
function tuneJump(phase) {
  if (!TUNE_JUMPS.includes(phase)) return false;
  const wasBio = bioLook && stageN === 2 && state !== 'title';
  if (!wasBio) { startKind = 'bioboss'; startStage = 2; startGame(); }
  talk = null; lesson = null; banner = null; toast = null; victory = null;
  enemies = []; eBullets = []; shots = []; hazards = []; delayed = []; bossRef = null;
  holdTimeline = true; state = 'play'; btnPause.textContent = 'PAUSE';
  Object.assign(player, { x: 180, y: 560, alive: true, inv: 2, enter: 0, respawn: 0, roll: 0, spin: 0 });
  const e = startCrown();
  admAct2Start(e, true);
  e.phase = 'fight'; e.tt = 2.3; e.talked = true; e.y = 30; e.ty = 30; e.secT = 0; e.wallT = 0; e.flankCd = 0;
  const killPart = (o) => { if (o && !o.dead) { o.hp = 0; kill(o); } };
  if (phase === 'port') {
    e.sec = 'port'; e.x = ADM_SEC_X.port;
  } else if (phase === 'stbd') {
    killPart(e.bays[0]); killPart(e.batts[0]);
    e.sec = 'stbd'; e.x = ADM_SEC_X.stbd;
  } else {
    killPart(e.bays[0]); killPart(e.batts[0]); killPart(e.bays[1]); killPart(e.batts[1]);
    admChestStart(e); e.x = ADM_SEC_X.chest; e.y = 30; e.ty = 30; e.petal = 1;
    if (phase !== 'chest') {
      killPart(e.roots[0]); killPart(e.roots[1]);
      e.shield = false; e.doorOpen = 1; e.revealT = 1;
      if (phase === 'face') { e.y = -20; e.ty = -20; }
      else {
        admAct3Start(e); e.tt = 1.7; e.hullY = -120;
        if (phase === 'death') {
          for (const o of e.arteries || []) killPart(o);
          e.invuln = false; e.hp = 1; damage(e, 9999, 1);
        }
      }
    }
  }
  eBullets = []; hazards = []; delayed = []; talk = null; lesson = null; banner = null;
  tunePanel.open = false; tunePanel.prevState = null; tunePanel.drag = null;
  return true;
}
const TUNE_X = 18, TUNE_Y = 30, TUNE_W = 324, TUNE_H = 580, TUNE_ROW_Y = 132, TUNE_ROW_H = 44;
const tuneMaxScroll = () => Math.max(0, tuneRows().length * TUNE_ROW_H - (TUNE_Y + TUNE_H - TUNE_ROW_Y - 12));
function tuneEnsureVisible() {
  const top = tunePanel.row * TUNE_ROW_H, view = TUNE_Y + TUNE_H - TUNE_ROW_Y - 12;
  if (top < tunePanel.scroll) tunePanel.scroll = top;
  if (top + TUNE_ROW_H > tunePanel.scroll + view) tunePanel.scroll = top + TUNE_ROW_H - view;
  tunePanel.scroll = clamp(tunePanel.scroll, 0, tuneMaxScroll());
}
function drawTunePanel() {
  if (!tunePanel.open) return;
  ctx.save();
  ctx.fillStyle = 'rgba(3,5,9,0.88)'; ctx.fillRect(0, 0, W, H);
  plate(TUNE_X, TUNE_Y, TUNE_W, TUNE_H, { c: 6, vein: true, node: TUNE_X + 18 });
  txt('TUNING', W / 2, TUNE_Y + 30, 20, UI.txt, 'center', FD, 800);
  const report = tuneReport();
  const lines = [];
  let line = '';
  for (const bit of report.split(' ')) { if ((line + ' ' + bit).trim().length > 24 && line) { lines.push(line); line = bit; } else line = (line + ' ' + bit).trim(); }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((s, i) => txt(s, W / 2, TUNE_Y + 58 + i * 22, 15, UI.amber, 'center', FM, 700));
  txt('SCREENSHOT THIS LINE', W / 2, TUNE_Y + 104, 8, UI.sub, 'center', FM, 500);
  ctx.save(); ctx.beginPath(); ctx.rect(TUNE_X + 8, TUNE_ROW_Y - 6, TUNE_W - 16, TUNE_Y + TUNE_H - TUNE_ROW_Y - 4); ctx.clip();
  const rows = tuneRows();
  rows.forEach((r, i) => {
    const y = TUNE_ROW_Y + i * TUNE_ROW_H - tunePanel.scroll;
    if (y + TUNE_ROW_H < TUNE_ROW_Y - 8 || y > TUNE_Y + TUNE_H) return;
    const sel = i === tunePanel.row;
    plate(TUNE_X + 12, y, TUNE_W - 24, 38, { c: 4, bg: sel ? 'rgba(38,44,58,0.96)' : 'rgba(18,22,30,0.92)', rivets: false });
    txt(r.label, TUNE_X + 22, y + 25, r.label.length > 15 ? 10 : 12, sel ? UI.txt : UI.soft, 'left', FM, 700);
    if (r.kind === 'knob') {
      txt('[-]', TUNE_X + 196, y + 26, 15, UI.amber, 'center', FM, 700);
      txt(r.value, TUNE_X + 242, y + 26, 14, UI.txt, 'center', FM, 700);
      txt('[+]', TUNE_X + 288, y + 26, 15, UI.seed, 'center', FM, 700);
    } else {
      txt(r.value, TUNE_X + 268, y + 26, 13, r.kind === 'invincible' && TUNE.invincible ? UI.seed : UI.amber, 'center', FM, 700);
    }
  });
  ctx.restore();
  const max = tuneMaxScroll();
  if (max > 0) {
    const trackH = TUNE_Y + TUNE_H - TUNE_ROW_Y - 16, thumbH = Math.max(36, trackH * trackH / (trackH + max));
    ctx.fillStyle = UI.lo; ctx.fillRect(TUNE_X + TUNE_W - 7, TUNE_ROW_Y, 3, trackH);
    ctx.fillStyle = UI.amber; ctx.fillRect(TUNE_X + TUNE_W - 7, TUNE_ROW_Y + (trackH - thumbH) * tunePanel.scroll / max, 3, thumbH);
  }
  ctx.restore();
}
function tunePointer(e) {
  const vr = viewEl().getBoundingClientRect();
  return [(e.clientX - vr.left) / Math.max(1, vr.width) * W, (e.clientY - vr.top) / Math.max(1, vr.height) * H];
}
function tuneTap(gx, gy) {
  const rows = tuneRows();
  const i = Math.floor((gy - TUNE_ROW_Y + tunePanel.scroll) / TUNE_ROW_H);
  if (i < 0 || i >= rows.length || gy < TUNE_ROW_Y - 6 || gy > TUNE_Y + TUNE_H - 8) return;
  tunePanel.row = i;
  const r = rows[i];
  if (r.kind === 'knob') tuneAdjust(r.i, gx < TUNE_X + 220 ? -1 : 1);
  else tuneActivate(r);
}
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Backquote' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); tuneToggle(); return; }
    if (!tunePanel.open) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const rows = tuneRows();
    if (e.code === 'Escape') tuneClose();
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { tunePanel.row = (tunePanel.row + 1) % rows.length; tuneEnsureVisible(); }
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') { tunePanel.row = (tunePanel.row - 1 + rows.length) % rows.length; tuneEnsureVisible(); }
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { const r = rows[tunePanel.row]; if (r.kind === 'knob') tuneAdjust(r.i, -1); }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { const r = rows[tunePanel.row]; if (r.kind === 'knob') tuneAdjust(r.i, 1); }
    else if (e.code === 'PageDown') tunePanel.scroll = clamp(tunePanel.scroll + 220, 0, tuneMaxScroll());
    else if (e.code === 'PageUp') tunePanel.scroll = clamp(tunePanel.scroll - 220, 0, tuneMaxScroll());
    else if (!e.repeat && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space' || e.code === 'KeyZ')) tuneActivate(rows[tunePanel.row]);
  }, true);
  window.addEventListener('keyup', (e) => { if (tunePanel.open) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  window.addEventListener('pointerdown', (e) => {
    const [gx, gy] = tunePointer(e);
    if (tunePanel.open) {
      e.preventDefault(); e.stopImmediatePropagation();
      tunePanel.drag = { id: e.pointerId, y: e.clientY, scroll: tunePanel.scroll, moved: false, gx, gy };
      return;
    }
    if (gx < 64 && gy < 64 && state === 'play') {
      e.preventDefault(); e.stopImmediatePropagation();
      tunePanel.hold = { id: e.pointerId, timer: setTimeout(() => { tunePanel.hold = null; tuneOpen(); }, 1000) };
    }
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (tunePanel.open && tunePanel.drag && e.pointerId === tunePanel.drag.id) {
      e.preventDefault(); e.stopImmediatePropagation();
      const vr = viewEl().getBoundingClientRect(), dy = (e.clientY - tunePanel.drag.y) / Math.max(1, vr.height) * H;
      if (Math.abs(dy) > 6) tunePanel.drag.moved = true;
      tunePanel.scroll = clamp(tunePanel.drag.scroll - dy, 0, tuneMaxScroll());
    }
  }, true);
  const tunePointerEnd = (e) => {
    if (tunePanel.hold && e.pointerId === tunePanel.hold.id) { clearTimeout(tunePanel.hold.timer); tunePanel.hold = null; }
    if (tunePanel.open && tunePanel.drag && e.pointerId === tunePanel.drag.id) {
      e.preventDefault(); e.stopImmediatePropagation();
      const d = tunePanel.drag; tunePanel.drag = null;
      if (!d.moved) tuneTap(d.gx, d.gy);
    }
  };
  window.addEventListener('pointerup', tunePointerEnd, true);
  window.addEventListener('pointercancel', tunePointerEnd, true);
  window.addEventListener('wheel', (e) => {
    if (!tunePanel.open) return;
    e.preventDefault(); e.stopImmediatePropagation();
    tunePanel.scroll = clamp(tunePanel.scroll + e.deltaY * 0.5, 0, tuneMaxScroll());
  }, { capture: true, passive: false });
}
const tunePollPad = pollPad;
pollPad = function () {
  let gp = null;
  try {
    const all = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < all.length; i++) if (all[i] && all[i].connected !== false && all[i].buttons && all[i].buttons.length) { gp = all[i]; break; }
  } catch (err) {}
  if (!gp) { tunePanel.padPrev = []; tunePollPad(); return; }
  const now = gp.buttons.map(bt => !!bt && (bt.pressed || bt.value > 0.5));
  const down = (i) => now[i] && !tunePanel.padPrev[i];
  const ay = +gp.axes[1] || 0;
  if (now[8] && down(12)) {
    tuneToggle();
    tunePanel.padPrev = now; tunePanel.padAy = ay; padPrev = now; padAx = padAy = 0; padFocus = false;
    return;
  }
  if (!tunePanel.open) { tunePanel.padPrev = now; tunePanel.padAy = ay; tunePollPad(); return; }
  const rows = tuneRows();
  if (down(13) || (ay > 0.6 && tunePanel.padAy <= 0.6)) { tunePanel.row = (tunePanel.row + 1) % rows.length; tuneEnsureVisible(); }
  else if (down(12) || (ay < -0.6 && tunePanel.padAy >= -0.6)) { tunePanel.row = (tunePanel.row - 1 + rows.length) % rows.length; tuneEnsureVisible(); }
  else if (down(14) || down(4)) { const r = rows[tunePanel.row]; if (r.kind === 'knob') tuneAdjust(r.i, -1); }
  else if (down(15) || down(5)) { const r = rows[tunePanel.row]; if (r.kind === 'knob') tuneAdjust(r.i, 1); }
  else if (down(0) || down(9)) tuneActivate(rows[tunePanel.row]);
  else if (down(1)) tuneClose();
  tunePanel.padPrev = now; tunePanel.padAy = ay;
  padPrev = now; padAx = padAy = 0; padFocus = false;
};
const tuneRender = render;
render = function () { tuneRender(); drawTunePanel(); };
tuneLoad();
window.__graftTune = { TUNE, defaults: TUNE_DEFAULTS, knobs: TUNE_KNOBS, panel: tunePanel, open: tuneOpen, close: tuneClose,
  adjust: tuneAdjust, reset: tuneReset, report: tuneReport, rows: tuneRows, jump: tuneJump, draw: drawTunePanel, pollPad: () => pollPad() };

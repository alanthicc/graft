// ---------- the hangar (Dec 3, Pat) ----------
// Start opens the hangar: pick your ship before the run. The chosen ship sits in the middle at twice its size and
// shows itself off on a loop: the bare jet, its armour growing on plate by plate (its guns growing with it), open
// fire at two practice targets, then focus folding the armour in, and open again. Left and right change ship (the
// choice is kept, as in Options), Start flies, Back goes to the title. Its own best score shows under its name.
const HANGAR_Z = 2, HANGAR_Y = 440;   // zoom, and where the ship sits
const HANGAR_INFO = [
  ['LANCER', 'Its blades slide in and its prongs close over the nose.', 'Wide fan of wing guns. Focus pinches it tight.'],
  ['PIKE', 'Its prongs close into one point and its wings sweep back.', 'Heavy talon bolts. Focus fuses them into a piercing spear.'],
  ['HALO', 'Its wings ride forward and the blades close into a ring.', 'Lock-on darts seek weak points. Focus locks one target.'],
  ['MANTIS', 'Its blades slide forward and lock in beside the nose.', 'Short-range shears. Focus: crossing arcs. Close kills pay more.'],
  ['SPIRE', 'A sealed shell whose plates fly off as gun drones.', 'Pearl darts. Focus: each full plate becomes a drone that fires.'],
];
const HANGAR_LEN = 9.5;   // the show loops: bare 0-0.8, grows to 3.2, open to 5.2, focus to 7.6, open to the end
const hg = { t: 0, n: 0, targets: [] };
function openHangar() {
  ensureAudio(); clearField(); parts = []; beginStage(1); bgT = 0; skyMood = 0;   // the title's sky: the stage's own debris waits for the run
  state = 'hangar'; stateT = 0; hangarReset(); tone(720, 0.05, 'triangle', 0.05);
}
function hangarReset() {
  clearShell(false); shots = []; shards = []; enemies = []; parts = [];
  foldF = 0; foldV = 0; focusing = false;
  Object.assign(player, { x: 180, y: HANGAR_Y, alive: true, inv: 0, respawn: 0, fireCd: 0.3, enter: 0, roll: 0, spin: 0, bank: 0, vol: 0 });
  hg.t = 0; hg.n = 0;
  // two practice targets drifting above, off to each side, so the lock-on darts have somewhere to go
  hg.targets = [[-1, 0], [1, 1.7]].map(([sd, ph]) => hgTarget({ x: 180 + sd * 50, y: HANGAR_Y - 120, hp: 1e9, maxhp: 1e9, score: 0, noTouch: true, sd, ph, boxes: [[0, 0, 7]],
    update(e, dt) { e.t += dt; e.x = 180 + e.sd * (34 + 16 * Math.sin(e.t * 0.9 + e.ph)); e.y = HANGAR_Y - 112 + 10 * Math.sin(e.t * 1.3 + e.ph); },
    draw(e) {
      const a = 0.55 + 0.25 * Math.sin(t * 6 + e.ph);
      ctx.strokeStyle = 'rgba(159,216,255,' + a.toFixed(2) + ')'; ctx.lineWidth = 0.6;
      ctx.beginPath(); for (let k = 0; k <= 6; k++) { const q = k / 6 * TAU + e.t * 0.6; ctx[k ? 'lineTo' : 'moveTo'](e.x + Math.cos(q) * 7, e.y + Math.sin(q) * 7); } ctx.stroke();
      ctx.beginPath(); ctx.moveTo(e.x - 3, e.y); ctx.lineTo(e.x + 3, e.y); ctx.moveTo(e.x, e.y - 3); ctx.lineTo(e.x, e.y + 3); ctx.stroke();
    } }));
}
function hgTarget(e) { Object.assign(e, { t: 0, flashT: 0, dead: false, gone: false }); enemies.push(e); return e; }
function hangarShip(d) {
  setShip((SHIP + d + SHIPS.length) % SHIPS.length); store('graft.ship', String(SHIP));
  hangarReset(); tone(640 + SHIP * 80, 0.04, 'triangle', 0.04);
}
function hangarGo() { if (stateT < 0.12) return; startGame(); }
function hangarBack() { clearField(); parts = []; state = 'title'; stateT = 0; beginStage(1); bgT = 0; focusing = false; tone(520, 0.05, 'triangle', 0.05); }
function hangarTick(dt) {
  for (let i = waves.length - 1; i >= 0; i--) if ((waves[i].t += dt) >= waves[i].life) waves.splice(i, 1);
  scrollV += (160 - scrollV) * Math.min(1, dt * 1.6); scroll += scrollV * dt;
  shake = Math.max(0, shake - dt * 1.5); flash = Math.max(0, flash - dt); banner = null; toast = null;
  for (let i = 0; i < 3; i++) ringRot[i] += RING_SPIN[i] * dt;
  hg.t += dt;
  if (hg.t >= HANGAR_LEN) { hangarReset(); return; }
  // the armour grows on in the order a run grows it: ring by ring, slot by slot, the two sides together
  const want = clamp(Math.floor((hg.t - 0.8) / 2.4 * 36), 0, 36);
  while (hg.n < want) {
    let k = hg.n++, ri = 0; while (k >= RING_N[ri]) { k -= RING_N[ri]; ri++; }
    rings[ri][k] = { ring: ri, slot: k, age: 0, fly: 0, fx: 0, fy: 0 };
    const [x, y] = slotPos(ri, k); spark(x, y, 3, '#b8ffcf', 60);
    if (k % 2 === 0) tone(760 + ri * 180 + k * 12, 0.03, 'triangle', 0.018);
  }
  focusing = hg.t > 5.2 && hg.t < 7.6;
  shellK += ((focusing ? 0.74 : 1) - shellK) * Math.min(1, dt * 10);
  updateFold(dt); updateGraftFeel(dt);
  const p = player; p.fireCd -= dt;
  if (hg.t > 0.3 && p.fireCd <= 0) {
    p.fireCd = 0.07;
    const sp2 = focusing ? 3 : 6;
    shots.push({ x: p.x - sp2, y: p.y - 14, vy: -760, dmg: 1 }, { x: p.x + sp2, y: p.y - 14, vy: -760, dmg: 1 });
    fireArray(p);
  }
  for (const e of enemies) e.update(e, dt);
  updateShots(dt);
  // nothing is hurt here: a shot that reaches a target just sparks on it
  for (const s of shots) for (const e of enemies) if (Math.hypot(s.x - e.x, s.y - e.y) < 8) { s.hit = true; if (Math.random() < 0.35) spark(s.x, s.y, 2, s.kind === 'lock' ? '#9ff4ff' : '#d8f4ff', 60); }
  shots = shots.filter(s => !s.hit && s.y > HANGAR_Y - 250);   // in the zoomed view, anything higher is off screen
  updateParts(dt);
}
// the world part (ship, shots, targets) is drawn zoomed about the ship
function hangarZoom(on) {
  if (on) { ctx.save(); ctx.translate(180, HANGAR_Y); ctx.scale(HANGAR_Z, HANGAR_Z); ctx.translate(-180, -HANGAR_Y); } else ctx.restore();
}
function drawHangar() {
  const info = HANGAR_INFO[SHIP] || HANGAR_INFO[0];
  plate(24, 14, W - 48, 34, { c: 6, vein: true, node: W / 2 });
  steelText('CHOOSE YOUR SHIP', W / 2, 38, 16);
  txt(MODE.name, W - 36, 36, 7, MODE.key === 'arcade' ? UI.amber : UI.seed, 'right', FM, 500);
  const ph = hg.t < 0.8 ? 'BARE JET' : hg.t < 3.2 ? 'GRAFTING  ' + hg.n + ' / 36' : focusing ? 'FOCUS' : 'OPEN';
  txt(ph, W / 2, 66, 8, focusing ? '#9fd8ff' : UI.sub, 'center', FM, 500);
  plate(24, 510, W - 48, 102, { c: 8, vein: true, node: W / 2 });
  chevron(40, 546, -1, UI.red); chevron(W - 40, 546, 1, UI.red);
  txt((SHIP + 1) + ' / ' + SHIPS.length, W / 2, 528, 7, UI.mute, 'center', FM, 500);
  txt(info[0], W / 2, 550, 16, UI.txt, 'center', FD, 600);
  txt(info[1], W / 2, 566, 7, UI.soft, 'center', FM, 500);
  txt(info[2], W / 2, 578, 7, '#9fd8ff', 'center', FM, 500);
  txt('FOCUS ' + (SHIP_FOCUS_WORD[SHIP] || 'MEDIUM'), W / 2 - 8, 591, 7, '#9fd8ff', 'right', FM, 500);
  txt('HI ' + pad(hiscore, 8), W / 2 + 8, 591, 7, UI.amber, 'left', FM, 500);
  txt(padMode ? (padPS ? 'LEFT/RIGHT: SHIP   CROSS: FLY   CIRCLE: BACK' : 'LEFT/RIGHT: SHIP   A: FLY   B: BACK') : touchMode ? 'Tap the sides to change ship, the middle to fly' : 'LEFT/RIGHT: SHIP   ENTER: FLY   ESC: BACK', W / 2, 604, 7, UI.mute, 'center', FM, 500);
}
function hangarKey(e) {
  e.preventDefault(); if (e.repeat) return;
  const act = KEYMAP[e.code];
  if (e.code === 'ArrowLeft' || act === 'left') hangarShip(-1);
  else if (e.code === 'ArrowRight' || act === 'right') hangarShip(1);
  else if (e.code === 'Escape' || e.code === 'Backspace' || isPauseKey(e.code)) hangarBack();
  else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space' || e.code === 'KeyZ' || act === 'release') hangarGo();
}
function hangarTap(gx, gy) { if (gy > 120 && gx < W / 4) hangarShip(-1); else if (gy > 120 && gx > W * 3 / 4) hangarShip(1); else if (gy > 60) hangarGo(); else hangarBack(); }

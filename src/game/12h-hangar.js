// ---------- the hangar (Dec 3, Pat) ----------
// Start opens the hangar: pick your ship before the run. The chosen ship sits in the middle at twice its size and
// shows itself off on a loop: the bare jet, its armour growing on plate by plate (its guns growing with it), open
// fire at two practice targets, then focus folding the armour in, and open again. Left and right change ship (the
// choice is kept, as in Options), Start flies, Back goes to the title. Its own best score shows under its name.
let HANGAR_Z = 2, HANGAR_Y = 440;   // zoom, and where the ship sits (the weapon select puts the bigger hunter ship higher)
const HANGAR_INFO = [
  ['LANCER', 'Wide fan of wing bolts.', 'Focus pinches it tight. A heavy lance joins at full graft.'],
  ['PIKE', 'Heavy talon bolts, packed close.', 'Focus fuses them into one piercing spear.'],
  ['HALO', 'Lock-on darts seek weak points.', 'Focus piles them all onto one target.'],
  ['MANTIS', 'Short-range shears. Fly in close.', 'Focus: crossing arcs. Close kills pay more.'],
  ['SPIRE', 'Pearl darts.', 'Focus: each full plate becomes a drone that fires.'],
];
const HANGAR_LEN = 9.5;   // the show loops: bare 0-0.8, grows to 3.2, open to 5.2, focus to 7.6, open to the end
const hg = { t: 0, n: 0, targets: [] };
// Dec 12 (Pat, 9:25 AM: "The selection screen will be different weapons instead of ships now"; 7:38 PM "Lets do the
// hangar and the weapon refresh"): in the bio Stage 2 there is one ship, the hunter ship, so the hangar picks a WEAPON.
// The five gun sets are the five ships' guns as before (SHIP still picks them); each now has a name and its own
// player-side colour, which its main shot, its muzzle flash at the two prongs and its hit splash all take. Names are
// placeholders, Pat's to change. mz: the muzzle flash's shape (longer spike, wider splay).
const WPN = [
  { name: 'SPREAD', a: 'A wide fan of bolts.', b: 'Focus pinches it tight. A heavy lance at full graft.', ramp: 'cyan', mz: [0, 1] },
  { name: 'TALON', a: 'Heavy bolts, packed close.', b: 'Focus fuses them into one piercing spear.', ramp: 'blue', mz: [2, -1] },
  { name: 'SEEKER', a: 'Darts that seek out weak points.', b: 'Focus piles them all onto one target.', ramp: 'lilac', mz: [1, 0] },
  { name: 'SHEAR', a: 'Short-range blades. Fly in close.', b: 'Focus: crossing arcs. Close kills pay more.', ramp: 'mint', mz: [-1, 2] },
  { name: 'PEARL', a: 'Fine pearl darts.', b: 'Focus: each full plate becomes a drone that fires.', ramp: 'pearl', mz: [1, 0] },
  { name: 'LEECH', a: 'Base shot. Grafting wakes the frenzy.', b: 'Focus siphon pulls pink seeds in.', ramp: 'ultraviolet', mz: [2, 2] },
];
const wpnOn = () => bioLook && artOk('hb0_p0');
// Dec 15 (#11, Claude): the bio gun gets its own index. SHIP 5 is OLD_LANCER (plate layout, hiscore, armour
// paths all key off it), so LEECH must not ride on SHIP. bioWpn 0-5 picks the gun in bio; SHIP stays 0-4
// (ship, plates, hiscore, focus speed). Guns 0-4 keep SHIP in step so their ship systems (drones, lock) work.
let bioWpn = (() => { const v = parseInt(store('graft.wpn'), 10); return v >= 0 && v < WPN.length ? v : SHIP; })();
const gunIdx = () => wpnOn() ? bioWpn : SHIP;
const wpnRamp = () => SPLASH_RAMP[(WPN[gunIdx()] || WPN[0]).ramp];   // light to dark: hot, light, mid, deep, dark
// the run's look flags, as startGame sets them, so the hangar shows the ship the pick will fly
function hangarLook() {
  bioLook = TEST_BUILD && (startKind === 'bio' || startKind === 'bioboss');
  infShip = TEST_BUILD && (startKind === 'newship' || bioLook);
  newLook = TEST_BUILD && (startKind === 'new' || startKind === 'newboss' || infShip);
  const bio = wpnOn(); if (bio && bioWpn === 5 && SHIP !== 0) setShip(0);   // Dec 15 (#11, Claude): LEECH pins to the plain Lancer base, whichever gun you scrolled from (ship-keyed systems + score file stay put)
  if (bio && bioWpn < SHIPS.length && SHIP !== bioWpn) setShip(bioWpn);
  HANGAR_Z = 2; HANGAR_Y = bio ? 330 : 440;
  return bio;
}
function openHangar() {
  ensureAudio(); clearField(); parts = []; const bio = hangarLook(); beginStage(bio ? 2 : 1); bgT = 0; skyMood = 0;   // the title's sky: the stage's own debris waits for the run (the weapon select: the bio stage's deep space)
  state = 'hangar'; stateT = 0; hangarReset(); tone(720, 0.05, 'triangle', 0.05);
}
function hangarReset() {
  clearShell(false); shots = []; shards = []; enemies = []; parts = [];
  foldF = 0; foldV = 0; focusing = false; hvK = 0; if (typeof leechDepth !== 'undefined') { leechDepth = 0; leechFrenzyT = 0; } if (typeof leechVortexStop === 'function') leechVortexStop();
  Object.assign(player, { x: 180, y: HANGAR_Y, alive: true, inv: 0, respawn: 0, fireCd: 0.3, enter: 0, roll: 0, spin: 0, bank: 0, vol: 0 });
  hg.t = 0; hg.n = 0;
  // two practice targets drifting above, off to each side, so the lock-on darts have somewhere to go
  const ty = wpnOn() ? 84 : 112;
  hg.targets = [[-1, 0], [1, 1.7]].map(([sd, ph]) => hgTarget({ x: 180 + sd * 50, y: HANGAR_Y - ty - 8, hp: 1e9, maxhp: 1e9, score: 0, noTouch: true, sd, ph, boxes: [[0, 0, 7]],
    update(e, dt) { e.t += dt; e.x = 180 + e.sd * (34 + 16 * Math.sin(e.t * 0.9 + e.ph)); e.y = HANGAR_Y - ty + 10 * Math.sin(e.t * 1.3 + e.ph); },
    draw(e) {
      const a = 0.55 + 0.25 * Math.sin(t * 6 + e.ph);
      ctx.strokeStyle = 'rgba(159,216,255,' + a.toFixed(2) + ')'; ctx.lineWidth = 0.6;
      ctx.beginPath(); for (let k = 0; k <= 6; k++) { const q = k / 6 * TAU + e.t * 0.6; ctx[k ? 'lineTo' : 'moveTo'](e.x + Math.cos(q) * 7, e.y + Math.sin(q) * 7); } ctx.stroke();
      ctx.beginPath(); ctx.moveTo(e.x - 3, e.y); ctx.lineTo(e.x + 3, e.y); ctx.moveTo(e.x, e.y - 3); ctx.lineTo(e.x, e.y + 3); ctx.stroke();
    } }));
}
function hgTarget(e) { Object.assign(e, { t: 0, flashT: 0, dead: false, gone: false }); enemies.push(e); return e; }
function hangarShip(d) {
  if (wpnOn()) {   // bio weapon select: six guns on bioWpn; SHIP follows for 0-4, pins to 0 for LEECH
    bioWpn = (bioWpn + d + WPN.length) % WPN.length; store('graft.wpn', String(bioWpn));
    if (bioWpn < SHIPS.length) { setShip(bioWpn); store('graft.ship', String(SHIP)); } else setShip(0);   // LEECH: plain Lancer base (Claude #11)
    hangarReset(); tone(640 + bioWpn * 80, 0.04, 'triangle', 0.04); return;
  }
  setShip((SHIP + d + SHIPS.length) % SHIPS.length); store('graft.ship', String(SHIP));
  hangarReset(); tone(640 + SHIP * 80, 0.04, 'triangle', 0.04);
}
function hangarGo() { if (stateT < 0.12) return; startGame(); }
function hangarBack() { clearField(); parts = []; bioLook = infShip = newLook = false; state = 'title'; stateT = 0; beginStage(1); bgT = 0; focusing = false; tone(520, 0.05, 'triangle', 0.05); }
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
  hvK = focusing ? Math.min(1, hvK + dt * 5) : Math.max(0, hvK - dt * 5);
  if (wpnOn()) {   // the hunter ship sways gently so its bank, sash and chain show; it holds still in Focus
    const bx0 = p.x; p.x = 180 + 22 * Math.sin(hg.t * 1.4) * (focusing ? 0.3 : 1);
    p.bank = (p.bank || 0) + (clamp((p.x - bx0) / Math.max(dt, 1e-3) / 60, -1, 1) - (p.bank || 0)) * Math.min(1, dt * 6);
  }
  if (hg.t > 0.3 && p.fireCd <= 0) {
    p.fireCd = 0.07;
    const sp2 = newLook ? (focusing ? 4 : 9) : focusing ? 3 : 6, sy = infShip ? 50 : 14, svy = bioLook ? -1000 : -760;
    shots.push({ x: p.x - sp2, y: p.y - sy, vy: svy, dmg: 1 }, { x: p.x + sp2, y: p.y - sy, vy: svy, dmg: 1 });
    fireArray(p); p.fireT = t;
  }
  for (const e of enemies) e.update(e, dt);
  updateShots(dt);
  // nothing is hurt here: a shot that reaches a target just sparks on it
  for (const s of shots) for (const e of enemies) if (Math.hypot(s.x - e.x, s.y - e.y) < 8) { s.hit = true; if (wpnOn()) { if (Math.random() < 0.3) shotSplash(s, s.x, s.y); } else if (Math.random() < 0.35) spark(s.x, s.y, 2, s.kind === 'lock' ? '#9ff4ff' : '#d8f4ff', 60); }
  shots = shots.filter(s => !s.hit && s.y > HANGAR_Y - 250);   // in the zoomed view, anything higher is off screen
  updateParts(dt);
}
// the world part (ship, shots, targets) is drawn zoomed about the ship
function hangarZoom(on) {
  if (on) { ctx.save(); ctx.translate(180, HANGAR_Y); ctx.scale(HANGAR_Z, HANGAR_Z); ctx.translate(-180, -HANGAR_Y); } else ctx.restore();
}
function drawHangar() {
  if (wpnOn()) { drawWeaponPick(); return; }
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
// the weapon select (bio Stage 2, test build): same layout as the ship select, worded for weapons, in the weapon's colour
function drawWeaponPick() {
  const w = WPN[bioWpn] || WPN[0], r = wpnRamp();
  plate(24, 14, W - 48, 34, { c: 6, vein: true, node: W / 2 });
  steelText('CHOOSE YOUR WEAPON', W / 2, 38, 16);
  txt(MODE.name, W - 36, 36, 7, MODE.key === 'arcade' ? UI.amber : UI.seed, 'right', FM, 500);
  const ph = hg.t < 0.8 ? 'NO GRAFT' : hg.t < 3.2 ? 'GRAFTING  ' + hg.n + ' / 36' : focusing ? 'FOCUS' : 'FULL GRAFT';
  txt(ph, W / 2, 66, 8, focusing ? r[1] : UI.sub, 'center', FM, 500);
  plate(24, 510, W - 48, 102, { c: 8, vein: true, node: W / 2 });
  chevron(40, 546, -1, UI.red); chevron(W - 40, 546, 1, UI.red);
  txt((bioWpn + 1) + ' / ' + WPN.length, W / 2, 528, 7, UI.mute, 'center', FM, 500);
  txt(w.name, W / 2, 550, 16, r[1], 'center', FD, 600);
  txt(w.a, W / 2, 566, 7, UI.soft, 'center', FM, 500);
  txt(w.b, W / 2, 578, 7, r[2], 'center', FM, 500);
  txt('FOCUS ' + (SHIP_FOCUS_WORD[bioWpn] || 'MEDIUM'), W / 2 - 8, 591, 7, r[2], 'right', FM, 500);
  txt('HI ' + pad(hiscore, 8), W / 2 + 8, 591, 7, UI.amber, 'left', FM, 500);
  txt(padMode ? (padPS ? 'LEFT/RIGHT: WEAPON   CROSS: FLY   CIRCLE: BACK' : 'LEFT/RIGHT: WEAPON   A: FLY   B: BACK') : touchMode ? 'Tap the sides to change weapon, the middle to fly' : 'LEFT/RIGHT: WEAPON   ENTER: FLY   ESC: BACK', W / 2, 604, 7, UI.mute, 'center', FM, 500);
}

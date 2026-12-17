// ---------- v35: the attract demo and the continue countdown ----------
// Attract: leave the title alone for a while and the game plays itself, the way a cabinet does: a silent run
// through one stage after another, flown by a simple autopilot, with DEMO PLAY over it. Any key, button or tap
// ends it and goes straight back to the title. A demo never saves a score or a grade and tells no story. It plays
// the sound effects, over the title song carrying on from the title screen (Dec 5, Pat).
let attract = null, titleIdle = 0, attractN = 0;
const ATTRACT_WAIT = 18, ATTRACT_LEN = 34;
function attractTick(dt) {
  if (state === 'title') { titleIdle += dt; if (titleIdle > ATTRACT_WAIT) startAttract(); return; }
  titleIdle = 0;
  if (!attract) return;
  attract.t += dt;
  lives = Math.max(lives, 2); talk = null; lesson = null;
  // the autopilot sheds its shell now and then, for the show
  attract.relCd -= dt;
  if (attract.relCd <= 0 && graftCount() >= 18 && state === 'play') { attract.relCd = 7; release(true); }
  if (attract.t > ATTRACT_LEN || state === 'over' || state === 'clear') endAttract();
}
function startAttract() {
  titleIdle = 0;
  // Dec 15 overnight (idea A): in the test build the bio-armour Stage 2 leads the rotation, so the cabinet shows it off
  const rot = TEST_BUILD ? ['bio', 2, 3, 4, 5, 1] : [2, 3, 4, 5, 1], pick = rot[attractN % rot.length];
  const st = pick === 'bio' ? 2 : pick, looks = [bioLook, infShip, newLook];
  bioLook = infShip = newLook = pick === 'bio';
  // Dec 3 (Pat): the demo takes turns with the ships, Lancer, Pike, Halo, Mantis, and puts the player's own pick back after
  const ownShip = SHIP; setShip(attractN++ % SHIPS.length);
  clearField(); parts = []; budLv = 0; budBest = 0;
  score = 0; lives = 3; nextExtra = 1e12; bestChain = 0; bestRelease = 0; bonus = 0;
  streak = 0; streakT = 0; stats = { grafts: 0, releases: 0, overgrowths: 0, bestStreak: 0 };
  Object.assign(player, { x: 180, y: H + 30, alive: true, inv: 2, respawn: 0, fireCd: 0, enter: 0.9, roll: 0, spin: 0 });
  heatReset();
  practice = { kind: 'demo' };
  beginStage(st);
  state = 'play'; skyMood = 0; talk = null; lesson = null; ending = null;
  attract = { t: 0, relCd: 9, saved: practice, music: musicOn, ship: ownShip, looks };
  if (st === 1) startLaunch(); else stageEntry();
}
function endAttract() {
  if (!attract) return;
  const music = attract.music, ship = attract.ship, looks = attract.looks; attract = null;
  if (looks) [bioLook, infShip, newLook] = looks;
  if (ship !== undefined && ship !== SHIP) setShip(ship);
  musicOn = music; if (musicGain) { try { musicGain.gain.cancelScheduledValues(0); } catch (e) {} musicGain.gain.value = musicOn ? MUSIC_VOL : 0; }
  clearField(); parts = []; state = 'title'; stateT = 0; talk = null; lesson = null; ending = null; practice = null; titleIdle = 0;
  score = 0; lives = MODE.lives;
}
// any input during the demo ends it and is swallowed; on the title it just resets the wait
function attractWake() {
  titleIdle = 0;
  if (!attract) return false;
  endAttract(); for (const k in keys) keys[k] = false; relHeld = false;
  return true;
}
// The autopilot: each frame it tries nine moves (stay, or a short step in one of eight directions) and takes the
// one with the least danger a fifth of a second ahead, with a pull toward the nearest enemy above it and toward
// its home row. It is meant to look like a fair player, not a perfect one.
function autoPilot(p) {
  const tau = 0.2, step = 215 * tau;
  let target = null, td = 1e9;
  for (const e of enemies) { if (e.dead || e.y < 20 || e.y > p.y - 40) continue; const d = Math.abs(e.x - p.x) + (e.boss ? -60 : 0); if (d < td) { td = d; target = e; } }
  const tx = target ? clamp(target.x, 30, W - 30) : 180, ty = 520;
  let best = [0, 0], bc = 1e18;
  for (let k = -1; k < 8; k++) {
    const mx = k < 0 ? 0 : Math.cos(k * TAU / 8), my = k < 0 ? 0 : Math.sin(k * TAU / 8);
    const x = clamp(p.x + mx * step, 12, W - 12), y = clamp(p.y + my * step, 120, H - 16);
    let c = 0.0004 * (x - tx) ** 2 + 0.0006 * (y - ty) ** 2;
    for (const b of eBullets) {
      for (const u of [0.5, 1]) {
        const bx = b.x + b.vx * tau * u, by = b.y + b.vy * tau * u, mx2 = p.x + (x - p.x) * u, my2 = p.y + (y - p.y) * u;
        const d2 = (bx - mx2) ** 2 + (by - my2) ** 2;
        if (d2 < 2500) c += (b.thorn ? 3 : 1) * 400 / (d2 + 9);
      }
    }
    for (const e of enemies) if (!e.dead && !e.part) { const d2 = (e.x - x) ** 2 + (e.y - y) ** 2; if (d2 < 3600) c += 600 / (d2 + 25); }
    for (const h of hazards) if (h.y !== undefined && Math.abs(h.y - y) < 24) c += 40;
    if (c < bc) { bc = c; best = [mx, my]; }
  }
  return best;
}
function drawAttract() {
  if (!attract) return;
  plate(W / 2 - 70, 96, 140, 26, { c: 5 });
  steelText('DEMO PLAY', W / 2, 114, 16, '#eef1f5', '#7f8a98', UI.red);
  ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 4);
  txt(touchMode && !padMode ? 'TAP TO PLAY' : padMode ? 'PRESS ANY BUTTON' : 'PRESS ANY KEY', W / 2, H - 70, 12, UI.amber, 'center', FD, 600);
  ctx.globalAlpha = 1;
}

// Continue: when the last ship goes in a full run, a countdown from 9 gives the chance to carry on from the same
// spot with a fresh set of ships. The score carries on too, and its last digit counts the continues, the way the
// old cabinets marked a score that was continued. Letting it run out (or pressing release to hurry it) goes to
// the usual game over.
let contLeft = 0, continues = 0;
const CONT_LEN = 10;
// v45 (Pat: "reduce the number of continues, or else there is no challenge"): 3 in arcade, 2 in hard, 5 in casual
const contsLeft = () => Math.max(0, (MODE.conts || 3) - continues);
function offerContinue() { if (practice || attract || contsLeft() <= 0) return false; contLeft = CONT_LEN; state = 'over'; stateT = 0; saveHi(); return true; }
function continueTick(dt) {
  if (state !== 'over' || contLeft <= 0) return;
  const before = Math.ceil(contLeft - 1);
  contLeft -= dt;
  const after = Math.ceil(contLeft - 1);
  if (after !== before && after >= 0) tone(after === 0 ? 220 : 440, 0.07, 'square', 0.05);
  if (contLeft <= 0) { contLeft = 0; stateT = 0; }
}
function takeContinue() {
  contLeft = 0; continues++;
  score = Math.floor(score / 10) * 10 + Math.min(9, continues);
  lives = MODE.lives; eBullets.length = 0; flash = Math.max(flash, 0.2);
  Object.assign(player, { alive: true, x: 180, y: H + 30, inv: 3, respawn: 0, enter: 0.9, roll: 0, spin: 0 });
  state = 'play'; stateT = 0; sfx.oneup();
}
function hurryContinue() { contLeft = Math.floor(contLeft - 1e-6); if (contLeft <= 0) { contLeft = 0; stateT = 0; } }
function drawContinue() {
  endShade(clamp(stateT * 2, 0, 1) * 0.55);
  ctx.globalAlpha = clamp(stateT / 0.45, 0, 1);
  endHeader('CONTINUE?', 150);
  const n = Math.max(0, Math.ceil(contLeft - 1)), f = 1 - (contLeft - Math.floor(contLeft));
  const sz = 88 * (1 + 0.16 * Math.max(0, 1 - f * 4));
  steelText(String(n), W / 2, 292, sz, n <= 3 ? '#ff8f9a' : '#f3e6d6', n <= 3 ? '#b3243a' : '#9a8a72', null);
  txt(contsLeft() === 1 ? 'LAST CONTINUE' : contsLeft() + ' CONTINUES LEFT', W / 2, 320, 10, UI.soft, 'center', FM, 600);
  txt('SCORE ' + pad(score, 8), W / 2, 345, 10, UI.sub, 'center', FM, 500);
  ctx.globalAlpha = 1;
  endRow('continue', 'CONTINUE', prompt2('TO CONTINUE') + (touchMode && !padMode ? '' : '  ·  RELEASE HURRIES THE COUNT'));
}

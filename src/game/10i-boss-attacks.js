// ---------- Dec 1: named boss attacks, with a bonus for taking no hit ----------
// Every boss phase is an attack with a name. Its name and a bonus show under the boss's health bar; the bonus starts
// full and wears down over ATK_PAR seconds, so a quick clean break pays most. Lose a ship during the attack and the
// bonus is gone; get through it without one and the bonus pays out when the phase ends. A boss without phases is
// one attack. The results screen tallies how many you broke clean.
const ATK_NAMES = {
  halberd: ['FIGURE EIGHT', 'BROKEN FORMATION', 'LAST HALBERD'],
  warship: ['SEALED HULL', 'DOME BATTERY', 'THE EYE OPENS'],
  battleship: ['FOUR GUNS', 'THE HORNS', 'OPEN WOUND'],
  crown: ['THE APPROACH', 'THE BAYS', 'THE HEART TEARS FREE'],   // Dec 14: the bio test stage's end boss, the Pale Admiral (11a7b-crown.js); act 1 cut on Pat's word
  ossuary: ['BONE CURTAIN', 'MARROW SHELLS', 'REQUIEM SPIRAL'],   // Dec 12: the bio-armour test stage's guardian (11a2-bioarmour.js)   // Dec 11: the NEW LOOK test stage's guardian (11a-newlook.js)
  brood: ['ACID RIPPLE', 'MANDIBLE STORM'],
  matriarch: ['PINCER DANCE', 'SILK AND SPIRAL', 'BROOD FURY'],
  loom: ['WARP AND WEFT'],
  helio: ['MIRROR RELAY', 'CAGED SUN', 'SUPERNOVA'],
  choir: ['HYMN OF WAVES'],
  firstgraft: ['WILD GRAFTS', 'MIRROR TWIN', 'HEART SHELL', 'HEARTBEAT'],
  tesseract: ['FOLDED LIGHT'],
  root: ['LASHING ROOTS', 'PARTED HUSK', 'TWIN MINDS', 'WAKING CROWN', 'ROOT CUT'],
};
const ATK_PAR = 45, ATK_FLOOR = 0.4;
let atk = null;   // { boss, key, name, t, full, hit, shown, out }
let atkLog = [];  // attacks closed this stage: { name, clean, bonus }
let atkDone = null;   // the payout, shown on the plate for a moment before the next attack's name
function atkClear() { atk = null; atkLog = []; atkDone = null; }
function atkName(e) {
  const list = ATK_NAMES[e.type];
  if (!list) return e.name;
  return list[Math.min(list.length, Math.max(1, e.stage || 1)) - 1];
}
function atkBonus(a) { return Math.round(a.full * (1 - (1 - ATK_FLOOR) * clamp(a.t / ATK_PAR, 0, 1)) / 100) * 100; }
function atkOpen(e) {
  const name = atkName(e);
  atk = { boss: e, key: e.type + ':' + name, name, t: 0, full: (e.guardian ? 30000 : 15000) + 10000 * stageN, hit: false, shown: 0, out: 0 };
}
function atkClose() {
  const a = atk; atk = null;
  if (!a || state !== 'play') return;
  const clean = !a.hit && a.t > 2, bonus = clean ? atkBonus(a) : 0;
  atkLog.push({ name: a.name, clean, bonus, type: a.boss.type });
  if (clean) {
    addScore(bonus, true);
    sfx.oneup(); atkDone = { name: a.name, bonus, t: 0 };
  }
}
// a lost ship breaks the attack under way
function atkBroke() { if (atk && !atk.hit) { atk.hit = true; atk.out = 0; } }
function updateAtk(dt) {
  if (state !== 'play') return;
  const b = bossRef, live = b && !b.dead && !b.dying && b.phase !== 'enter';
  if (atk && (!live || atk.boss !== b || atk.key !== b.type + ':' + atkName(b))) atkClose();
  if (!atk && live) atkOpen(b);
  if (atkDone && (atkDone.t += dt) > 1.8) atkDone = null;
  if (atk) { atk.t += dt; atk.shown = Math.min(1, atk.shown + dt * 3); if (atk.hit) atk.out += dt; }
}
// Dec 1 (Pat): no plate. A thin gold line under the health bar drains as the bonus wears down, and the attack's
// name sits under it on the left with the bonus on the right. A clean break flashes the line and puts NO HIT and
// the payout on that row; a lost ship strikes the name through and the line goes out.
const ATK_X = 28, ATK_W = W - 56, ATK_LY = 84, ATK_TY = 94.5;
function atkText(s, x, y, size, col, al, f, w) { txt(s, x + 0.6, y + 0.6, size, '#05080c', al, f, w); txt(s, x, y, size, col, al, f, w); }
function drawAtk() {
  if (state !== 'play') return;
  if (atkDone) {
    const d = atkDone, a = clamp(Math.min(d.t * 8, (1.8 - d.t) * 4), 0, 1), hot = d.t < 0.3;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = hot ? '#fff6d8' : '#ffd76a'; ctx.fillRect(ATK_X, ATK_LY - (hot ? 0.5 : 0), ATK_W, hot ? 2 : 1);
    atkText('NO HIT  ' + d.name, ATK_X, ATK_TY, 8, hot && Math.floor(d.t * 20) % 2 ? '#fff6d8' : '#ffd76a', 'left');
    atkText('+' + Math.round(d.bonus * MODE.scoreK), ATK_X + ATK_W, ATK_TY, 9, '#ffd76a', 'right');
    ctx.restore(); return;
  }
  const a = atk;
  if (!a || !bossRef || bossRef.dead) return;
  ctx.save(); ctx.globalAlpha = a.shown;
  const flick = a.t < 0.6 && Math.floor(a.t * 20) % 2;
  ctx.fillStyle = UI.well; ctx.globalAlpha = a.shown * 0.7; ctx.fillRect(ATK_X, ATK_LY, ATK_W, 1); ctx.globalAlpha = a.shown;
  if (!a.hit) { ctx.fillStyle = '#ffd76a'; ctx.fillRect(ATK_X, ATK_LY, ATK_W * atkBonus(a) / a.full, 1); }
  atkText(a.name, ATK_X, ATK_TY, 8, a.hit ? UI.mute : flick ? '#fff6d8' : '#ffd76a', 'left');
  if (a.hit) {
    ctx.fillStyle = '#ff8f9a'; ctx.globalAlpha = a.shown * 0.8; ctx.fillRect(ATK_X - 1, ATK_TY - 3, txtWidth(a.name, 8, FM, 600) + 2, 0.75); ctx.globalAlpha = a.shown;
    if (!(a.out < 1.2 && Math.floor(a.out * 8) % 2)) atkText('BONUS LOST', ATK_X + ATK_W, ATK_TY, 8, '#ff8f9a', 'right', FM, 500);
  } else atkText(String(Math.round(atkBonus(a) * MODE.scoreK)), ATK_X + ATK_W, ATK_TY, 8, '#ffe9a8', 'right', FM, 500);
  ctx.restore();
}
// for the results screen: [clean, of, points]
function atkTally() { let c = 0, pts = 0; for (const l of atkLog) if (l.clean) { c++; pts += l.bonus; } return [c, atkLog.length, Math.round(pts * MODE.scoreK)]; }

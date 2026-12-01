// ---------- Dec 1: named boss attacks, with a bonus for taking no hit ----------
// Every boss phase is an attack with a name. Its name and a bonus show under the boss's health bar; the bonus starts
// full and wears down over ATK_PAR seconds, so a quick clean break pays most. Lose a ship during the attack and the
// bonus is gone; get through it without one and the bonus pays out when the phase ends. A boss without phases is
// one attack. The results screen tallies how many you broke clean.
const ATK_NAMES = {
  halberd: ['FIGURE EIGHT', 'BROKEN FORMATION', 'LAST HALBERD'],
  warship: ['SEALED HULL', 'DOME BATTERY', 'THE EYE OPENS'],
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
  atkLog.push({ name: a.name, clean, bonus });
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
// the plate under the health bar: the attack's name on the left, the bonus on the right
function drawAtk() {
  if (atkDone && state === 'play') {
    const d = atkDone, y = 104, x0 = 24, w = W - 48, a = clamp(Math.min(d.t * 8, (1.8 - d.t) * 4), 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    plate(x0, y - 8, w, 13, { c: 3, rivets: false });
    if (d.t < 0.25) { ctx.globalAlpha = a * (1 - d.t / 0.25) * 0.6; ctx.fillStyle = '#ffd76a'; ctx.fillRect(x0, y - 8, w, 13); ctx.globalAlpha = a; }
    txt('NO HIT  ' + d.name, x0 + 6, y + 1, 9, '#fff6d8', 'left');
    txt('+' + Math.round(d.bonus * MODE.scoreK), x0 + w - 6, y + 1, 9, '#ffd76a', 'right');
    ctx.restore(); return;
  }
  const a = atk;
  if (!a || state !== 'play' || !bossRef || bossRef.dead) return;
  const k = a.shown, y = 104, x0 = 24, w = W - 48;
  ctx.save(); ctx.globalAlpha = k;
  plate(x0, y - 8, w, 13, { c: 3, rivets: false });
  const flick = a.t < 0.6 && Math.floor(a.t * 20) % 2;
  txt(a.name, x0 + 6, y + 1, 9, a.hit ? UI.mute : flick ? '#fff6d8' : '#ffd76a', 'left');
  if (a.hit) txt(a.out < 1.2 && Math.floor(a.out * 8) % 2 ? '' : 'BONUS LOST', x0 + w - 6, y + 1, 8, '#ff8f9a', 'right', FM, 500);
  else txt('BONUS ' + Math.round(atkBonus(a) * MODE.scoreK), x0 + w - 6, y + 1, 8, UI.txt, 'right', FM, 500);
  if (a.hit) { ctx.fillStyle = '#ff8f9a'; ctx.globalAlpha = k * 0.7; ctx.fillRect(x0 + 5, y - 2, Math.min(w * 0.55, pixTextWidth(a.name, 9) + 2), 1); }
  ctx.restore();
}
// for the results screen: [clean, of, points]
function atkTally() { let c = 0, pts = 0; for (const l of atkLog) if (l.clean) { c++; pts += l.bonus; } return [c, atkLog.length, Math.round(pts * MODE.scoreK)]; }

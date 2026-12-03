// ---------- the top ten ----------
// Ten best runs for each difficulty, kept in the browser: three initials, the score, and how far the run got.
// Dec 3 (Pat): one top ten per ship. The Lancer keeps the old list; Gull rows saved in it before the split move to the Gull's.
const topKey = (sh = SHIP) => 'graft.top.' + MODE.key + shipTag(sh);
const readTop = k => { try { const l = JSON.parse(store(k) || '[]'); return Array.isArray(l) ? l.filter(r => r && typeof r.s === 'number') : []; } catch (e) { return []; } };
function topList(sh = SHIP) {
  const base = readTop(topKey(0));
  if (sh !== 1) return base.filter(r => r.sh !== 1).slice(0, 10);
  const own = readTop(topKey(1)), have = new Set(own.map(r => r.n + ':' + r.s));
  return own.concat(base.filter(r => r.sh === 1 && !have.has(r.n + ':' + r.s))).sort((a, b) => b.s - a.s).slice(0, 10);
}
function scoreQualifies(s) { const l = topList(); return s > 0 && (l.length < 10 || s > l[l.length - 1].s); }
const NAME_CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.-*0123456789 ';
let names = null, scoresView = null;
function startNames(reached) {
  const last = (store('graft.initials') || 'AAA').toUpperCase().padEnd(3, 'A').slice(0, 3);
  names = { ch: last.split('').map(c => Math.max(0, NAME_CH.indexOf(c))), i: 0, reached, t: 0 };
  state = 'names'; stateT = 0; sfx.oneup();
}
function nameStr() { return names.ch.map(i => NAME_CH[i]).join(''); }
function nameSpin(d) { names.ch[names.i] = (names.ch[names.i] + d + NAME_CH.length) % NAME_CH.length; tone(600 + names.ch[names.i] * 6, 0.04, 'triangle', 0.04); }
function nameMove(d) { names.i = clamp(names.i + d, 0, 2); tone(720, 0.04, 'triangle', 0.04); }
function nameType(c) { const k = NAME_CH.indexOf(c); if (k < 0) return; names.ch[names.i] = k; if (names.i < 2) names.i++; tone(760, 0.04, 'triangle', 0.04); }
function nameConfirm() {
  const n = nameStr(), l = topList(), row = { n, s: Math.floor(score), st: names.reached, sh: SHIP };   // Dec 3: which ship set it
  l.push(row); l.sort((a, b) => b.s - a.s);
  const keep = l.slice(0, 10); store(topKey(), JSON.stringify(keep)); store('graft.initials', n);
  scoresView = { mark: keep.indexOf(row), from: 'names', sh: SHIP, markSh: SHIP }; names = null;
  clearField(); parts = []; state = 'scores'; stateT = 0; sfx.armor && sfx.armor();
}
function openScores() { scoresView = { mark: -1, from: 'title', sh: SHIP }; state = 'scores'; stateT = 0; tone(720, 0.05, 'triangle', 0.05); }
function scoresShip(d) { scoresView.sh = (scoresView.sh + d + SHIPS.length) % SHIPS.length; tone(640 + scoresView.sh * 80, 0.04, 'triangle', 0.04); }
function closeScores() { scoresView = null; state = 'title'; stateT = 0; tone(520, 0.05, 'triangle', 0.05); }
// keys on the name screen: type letters, arrows to change and move, Backspace back, Enter to keep it
function namesKey(e) {
  e.preventDefault(); if (e.repeat && !/Arrow/.test(e.code)) return;
  const act = KEYMAP[e.code];
  if (e.code === 'Enter' || e.code === 'NumpadEnter') nameConfirm();
  else if (e.code === 'Backspace') nameMove(-1);
  else if (act === 'up') nameSpin(-1); else if (act === 'down') nameSpin(1);
  else if (act === 'left' || e.code === 'ArrowLeft') nameMove(-1); else if (act === 'right' || e.code === 'ArrowRight') nameMove(1);
  else if (/^Key[A-Z]$/.test(e.code)) nameType(e.code.slice(3));
  else if (/^Digit[0-9]$/.test(e.code)) nameType(e.code.slice(5));
  else if (e.code === 'Period') nameType('.'); else if (e.code === 'Minus') nameType('-'); else if (e.code === 'Space') nameType(' ');
}
const NAME_X = [W / 2 - 40, W / 2, W / 2 + 40], NAME_Y = 300;
function namesTap(gx, gy) {
  if (gy > NAME_Y + 56 && gy < NAME_Y + 92) { nameConfirm(); return; }
  for (let k = 0; k < 3; k++) if (Math.abs(gx - NAME_X[k]) < 20) {
    names.i = k;
    if (gy < NAME_Y - 14 && gy > NAME_Y - 52) nameSpin(-1); else if (gy > NAME_Y + 10 && gy < NAME_Y + 48) nameSpin(1);
    return;
  }
}

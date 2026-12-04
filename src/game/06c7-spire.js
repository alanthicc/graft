// ---------- the Spire's drones (Dec 4, Pat) ----------
// The Spire's shell is ten plates (five a side), each grown on in pieces (06c6-spire-plates.js). Hold Focus and every
// plate whose pieces are all on lifts off the jet, flashes white and flies out as its gun drone into a V ahead of the
// nose, where it fires straight up (spireGuns, 15-update.js). Let go and the drones fly home; the shell glints white
// as the last one locks. A red thorn that hits a drone knocks it off: its outer piece breaks away and the drone
// tumbles off, so that plate stays on the jet until it is whole again. More armour, more drones.
const SP_LAUNCH = 0.4, SP_BACK = 0.34, SP_STAG = 0.05, SP_LIFT = 3, SP_SPLIT = 0.28, SP_R = 4.5;
const spD = Array.from({ length: 10 }, () => ({ u: 0, wait: 0, back: false }));
const spFx = [];
let spWasOut = false;
// each shell plate's slots, from the core outward
const SP_SLOTS = Array.from({ length: 10 }, () => []);
for (let p = 0; p < 36; p++) { const ri = p < 6 ? 0 : p < 18 ? 1 : 2; SP_SLOTS[SP_PLATE[p]].push([ri, p - [0, 6, 18][ri]]); }
function spFull(q) { for (const [ri, si] of SP_SLOTS[q]) { const g = rings[ri][si]; if (!g || g.fly > 0) return false; } return true; }
// a slot plate whose shell plate is off the jet (lifting or flying as a drone)
function spGone(ri, si) { return SHIP === SPIRE && spD[SP_PLATE[lpIndex(ri, si)]].u > 0; }
function spOut() { if (SHIP !== SPIRE) return 0; let n = 0; for (const d of spD) if (d.u > 0) n++; return n; }
const spEase = (u) => u * u * (3 - 2 * u);
// where shell plate q is drawn now, as an offset from its home (units), and whether it shows as its drone
function spPose(q) {
  const d = spD[q], [px, py] = SP_PC[q], L = Math.hypot(px, py) || 1, ux = px / L, uy = py / L;
  if (d.u < SP_SPLIT) { const l = SP_LIFT * spEase(d.u / SP_SPLIT); return { drone: false, dx: ux * l, dy: uy * l }; }
  const v = spEase((d.u - SP_SPLIT) / (1 - SP_SPLIT)), x0 = px + ux * SP_LIFT, y0 = py + uy * SP_LIFT, [sx, sy] = SP_SLOT[q];
  return { drone: true, x: x0 + (sx - x0) * v, y: y0 + (sy - y0) * v };
}
// a drone's place in the world
function spDroneAt(q) { const s = spPose(q); return [player.x + s.x * SHIP_S, player.y + s.y * SHIP_S]; }
function spReady(q) { return SHIP === SPIRE && spD[q].u >= 1 && !spD[q].back; }
function spireUpdate(dt) {
  if (SHIP !== SPIRE) { if (spWasOut) for (const d of spD) { d.u = 0; d.wait = 0; } spWasOut = false; spFx.length = 0; return; }
  const want = focusing && player.alive;
  let out = false;
  for (let q = 0; q < 10; q++) {
    const d = spD[q];
    if (!spFull(q)) { d.u = 0; d.wait = 0; d.back = false; continue; }   // torn or thrown off: back on the jet as pieces
    if (want) {
      d.back = false;
      if (d.u === 0 && d.wait < (q >> 1) * SP_STAG) { d.wait += dt; continue; }
      d.u = Math.min(1, d.u + dt / SP_LAUNCH);
    } else if (d.u > 0) {
      d.back = true; d.wait = 0; d.u = Math.max(0, d.u - dt / SP_BACK);
    } else d.wait = 0;
    if (d.u > 0) out = true;
  }
  // the last drone home: the whole shell glints as it locks
  if (spWasOut && !out && sealedAll()) { gFormT = 0.22; if (state === 'play' && gate('spLock', 120)) bank('foldIn', 0.42, { pan: panX(player.x), vary: 0.02, verb: 0.05 }); }
  spWasOut = out;
  for (let i = spFx.length - 1; i >= 0; i--) { const e = spFx[i]; e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 220 * dt; e.rot += e.vr * dt; if (e.t >= e.life) spFx.splice(i, 1); }
}
// a red thorn hit a flying drone: its outermost piece breaks away, the drone tumbles off, and a raw socket shows on
// the jet where the piece grew
function spHit(b) {
  if (SHIP !== SPIRE) return false;
  for (let q = 0; q < 10; q++) {
    if (spD[q].u < SP_SPLIT) continue;
    const [x, y] = spDroneAt(q), r = SP_R * SHIP_S + b.r;
    if ((x - b.x) ** 2 + (y - b.y) ** 2 < r * r) { spKnock(q, x, y); return true; }
  }
  return false;
}
function spKnock(q, x, y) {
  const sl = SP_SLOTS[q]; let pick = null;
  for (let k = sl.length - 1; k >= 0; k--) { const [ri, si] = sl[k]; if (rings[ri][si]) { pick = sl[k]; break; } }
  if (!pick) return;
  const [ri, si] = pick, before = ringCount(ri);
  heatAdd(-0.01);
  rings[ri][si] = null; lpSocks[ri * 100 + si] = 0;
  spFx.push({ q, x, y, vx: (q % 2 ? -1 : 1) * (60 + Math.random() * 40), vy: -60, rot: 0, vr: (q % 2 ? -1 : 1) * 9, t: 0, life: 0.6 });
  spD[q].u = 0; spD[q].wait = 0;
  spark(x, y, 4, '#ffd0d0', 140); spark(x, y, 3, '#ff5a6e', 90);
  const cols = ['#fff2ea', '#f0605a', '#b82830', '#828c9a', '#535c6a', '#c4ccd6'];
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * TAU, s = 60 + Math.random() * 140, big = i < 4;
    lpFlakes.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, t: 0, life: (big ? 0.55 : 0.35) + Math.random() * 0.3, c: cols[i % cols.length], w: big ? 3 : 1 + (i % 2), h: big ? 2 : 1, spin: big ? (Math.random() - 0.5) * 18 : 0 });
  }
  parts.push({ x, y, vx: 0, vy: 0, life: 0.14, max: 0.14, size: 9, kind: 'muzzle', color: '#ffffff' });
  sfx.armor(x); impact('crack', gate('crackHit', 160) ? 1 : 0.45);
  if (before > 0 && ringCount(ri) === 0 && chain > 0) { chain--; sfx.chainDown(); popup(player.x, player.y - 40, 'CHAIN -1', '#ff8f8f'); }
}
// the Spire's shell plates that are off the jet: lifting pieces, then the drones (drawn over the ship)
function spDraw(X, Y, list, bx) {
  if (SHIP !== SPIRE || !lpArt()) return;
  const lv = lpLevel();
  for (let q = 0; q < 10; q++) {
    const d = spD[q]; if (d.u <= 0 || !spFull(q)) continue;
    const s = spPose(q);
    if (!s.drone) {
      ctx.save(); ctx.translate(X + s.dx * SHIP_S * bx, Y + s.dy * SHIP_S); ctx.scale(SHIP_S * bx, SHIP_S);
      FL = d.back && d.u < 0.07;   // the plate flashes as it seats again
      for (const g of list) if (g.fly <= 0 && SP_PLATE[lpIndex(g.ring, g.slot)] === q) spr('st_lp' + lv + '_' + lpIndex(g.ring, g.slot), 0, 0, 1);
      FL = false; ctx.restore();
      continue;
    }
    ctx.save(); ctx.translate(X + s.x * SHIP_S, Y + s.y * SHIP_S); ctx.scale(SHIP_S * (q % 2 ? -1 : 1), SHIP_S);
    spFlames(q, Math.min(1, (d.u - SP_SPLIT) / 0.2));
    FL = d.u < SP_SPLIT + 0.06 && !d.back;   // the white flash as the plate becomes a drone
    spr('sp_dr_' + SP_NAMES[q >> 1], 0, 0, 1);
    FL = false; ctx.restore();
  }
}
// Dec 4, Pat: each flying drone has a little lick of blue jet flame from its tail (nozzles per drone, units from its
// centre: x, y, half width), cooling white to deep blue like the ship's own, growing in as the drone forms
const SP_NOZ = { nose: [[-0.25, 8.6, 0.8]], shoulder: [[-1.25, 7.1, 0.7], [1.25, 7.1, 0.7]], flank: [[0.5, 6.1, 0.8]], wing: [[0, 11.1, 0.7]], tail: [[-0.25, 6.1, 0.9]] };
function spFlames(q, k) {
  if (k <= 0) return;
  const p = 1 / (PXS * SHIP_S);
  ctx.globalCompositeOperation = 'lighter';
  for (const [nx, ny, w] of SP_NOZ[SP_NAMES[q >> 1]]) {
    const fl = (4.5 + Math.sin(t * 38 + q * 1.7 + nx) * 0.8 + Math.random() * 1.2) * k, rows = Math.max(1, Math.round(fl / p));
    for (let i = 0; i < rows; i++) {
      const u = i / rows, hw = Math.max(p / 2, Math.round(w * (1 - u) / p) * p);
      if (u > 0.75 && (i + Math.floor(t * 30)) % 2) continue;
      ctx.fillStyle = u < 0.22 ? '#eafcff' : u < 0.5 ? '#5ac8ff' : u < 0.78 ? '#2f6bff' : '#1b2fa8';
      ctx.fillRect(Math.round((nx - hw) / p) * p, Math.round(ny / p) * p + i * p, Math.max(p, hw * 2), p);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}
// drones knocked off, tumbling away red
function spDrawFx() {
  for (const e of spFx) {
    const u = e.t / e.life;
    ctx.save(); ctx.globalAlpha = 1 - u * u; ctx.translate(e.x, e.y); ctx.rotate(e.rot); ctx.scale(SHIP_S * (e.q % 2 ? -1 : 1), SHIP_S);
    FL = u < 0.12 ? true : u < 0.6 ? '#ff2a3c' : false;
    spr('sp_dr_' + SP_NAMES[e.q >> 1], 0, 0, 1);
    FL = false; ctx.restore();
  }
  ctx.globalAlpha = 1;
}
// a sealed Spire with every drone home shows only its core and its engines of the jet
function spSealed() { return SHIP === SPIRE && lpArt() && sealedAll() && !spOut(); }
// the Spire's guns: pearl darts. Open: a straight pair, a wider pair every other volley and a heavy centre dart, at
// the same damage per volley as the other ships. Focus: each drone home in its slot fires from its muzzle, half of
// them each volley; more drones, more damage (x0.8 of a volley with none, up to x1.4 with all ten).
function pearlShot(x, y, a, dmg, big) { shots.push({ x, y, vx: Math.sin(a) * 800, vy: -Math.cos(a) * 800, dmg, kind: 'pearl', big }); }
function spireGuns(p, tier) {
  const dm = (tier >= 1 ? 1 : 0) + (tier >= 2 && p.vol % 2 === 0 ? 1 : 0) + (tier >= 3 && p.vol % 2 === 1 ? 1.6 : 0);
  if (!dm) return;
  if (focusing) {
    const ready = []; for (let q = 0; q < 10; q++) if (spReady(q)) ready.push(q);
    if (ready.length) {
      const fire = ready.filter(q => ((q >> 1) + q + p.vol) % 2 === 0), list = fire.length ? fire : ready, each = dm * (0.8 + 0.06 * ready.length) / list.length;
      for (const q of list) { const [x, y] = spDroneAt(q); pearlShot(x, y - 8, 0, each, false); }
      return;
    }
  }
  if (tier >= 1) for (const sd of [-1, 1]) pearlShot(p.x + sd * 8, p.y - 12, 0, 0.5, false);
  if (tier >= 2 && p.vol % 2 === 0) for (const sd of [-1, 1]) pearlShot(p.x + sd * 15, p.y - 2, sd * 0.06, 0.5, false);
  if (tier >= 3 && p.vol % 2 === 1) pearlShot(p.x, p.y - 26, 0, 1.6, true);
}

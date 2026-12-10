// ---------- the Lancer armour (v38) ----------
// Grafting no longer hangs seeds on spinning rings: each graft grows a steel plate onto the jet itself, so the ship
// gets beefier as the shell fills. Ring 0 thickens the hull (6 plates), ring 1 stretches the wings and tail (12),
// ring 2 makes it a forward-swept gunship with a thruster bell at the tail (18). Plates grow on the side you graze
// first. A red thorn that hits a plate heats it, cracks it and shatters it, leaving a raw socket of flesh.
// Hold focus and the armour folds in tight round the jet like a swing-wing; let go and it snaps back out.
// Release and overgrowth still throw the whole shell off. Art and plate data: tools/art/fx/lancer/export.py.
const LP_BASE = [0, 6, 18];
let foldF = 0, foldV = 0, foldLock = 0, foldTgt = 0;
const lpSocks = {}, lpFx = [], lpFlakes = [];
const lpIndex = (ri, si) => LP_BASE[ri] + si;
const lpArt = () => artOk('st_lp0_0');
// where plate p sits right now (fold blended between the two nearest exported levels), in units from the player
function lpRow(p, f) {
  const u = clamp(f === undefined ? foldF : f, 0, 1) * (LP_LV - 1), i0 = Math.min(LP_LV - 2, Math.floor(u)), k = u - i0;
  const a = LP[i0][p], b = LP[i0 + 1][p], o = [];
  for (let j = 0; j < 7; j++) o.push(a[j] + (b[j] - a[j]) * k);
  return o;
}
function lpLevel() { return clamp(Math.round(clamp(foldF, 0, 1) * (LP_LV - 1)), 0, LP_LV - 1); }
function lpWorld(p, ox, oy, k) { const r = lpRow(p); return [ox + r[0] * SHIP_S * k, oy + r[1] * SHIP_S * k]; }
// the side you graze first grows first: plates fill inward-out on that side, then the other side catches up
function lpPick(bx, by) {
  const side = bx < player.x ? 1 : 0;
  for (const sd of [side, 1 - side]) for (let ri = 0; ri < 3; ri++) {
    let best = -1, bd = 1e9;
    for (let si = 0; si < RING_N[ri]; si++) {
      if (rings[ri][si] || si % 2 !== sd) continue;
      if (SHIP !== OLD_LANCER) { best = si; break; }   // the new Lancer's and the Gull's panels grow from the hull outward, in slot order
      const [x, y] = lpWorld(lpIndex(ri, si), player.x, player.y, 1), d = (x - bx) ** 2 + (y - by) ** 2;
      if (d < bd) { bd = d; best = si; }
    }
    if (best >= 0) return [ri, best];
  }
  return null;
}
// the thruster bell is two plates at the tail; with both on, it fires
function lpBellOn() {
  if (SHIP !== OLD_LANCER || state === 'title' || state === 'attract' || !player.alive) return false;   // only the old Lancer has a bell
  const a = rings[2][LP_BELL[0] - 18], b = rings[2][LP_BELL[1] - 18];
  return !!(a && b && a.fly <= 0 && b.fly <= 0);
}
// the new Lancer's thruster pods (Pat's second Gemini picture): each fires once its lower half is grown on; the
// jet's own two flames give way to them then
// Dec 6: the rebuilt Lancer's two thrusters, under its body's lowest plates
const VL_POD = [6.3, 29.1, 2.3];   // mouth x (from the ship's centre line), y and half width, units (Dec 7: engines shortened, was 34.6)
// Dec 5: the new Mantis's engine pods cover the jet's flames, so their two nozzles fire once the body's lowest plates
// (which hold the pods, tools/art/mantis/mantis.py) are on
const MANTIS_POD = [4.18, 27.0, 1.3];
// Dec 4: the Pike's body covers the dart's flames, so its two body nozzles fire once the body's lowest plates are on
const PIKE_POD = [6.9, 29.6, 1.5];
// Dec 6: the new Halo's two engines (its shell's, under the body's lowest plates) fire once those plates are on
const HALO_POD = [6.15, 31.8, 1.2];
const haloNew = () => SHIP === 2 && artOk('sh_ship');
const lancerNew = () => SHIP === 0 && artOk('sv_ship');
function lpPodOn(side) {
  if ((SHIP !== 0 && SHIP !== MANTIS && SHIP !== PIKE && !haloNew()) || state === 'title' || state === 'attract' || !player.alive) return false;
  const g = SHIP === MANTIS || SHIP === PIKE || SHIP === 2 || lancerNew() ? rings[0][4 + side] : rings[1][6 + side]; return !!(g && g.fly <= 0);
}
function drawPodFlames(cx, cy, k, sx) {
  const P = SHIP === MANTIS ? MANTIS_POD : SHIP === PIKE ? PIKE_POD : SHIP === 2 ? HALO_POD : VL_POD;
  for (const side of [0, 1]) if (lpPodOn(side)) drawBellFlame(cx + (0.087 + (side ? -1 : 1) * P[0]) * SHIP_S * k * (sx || 1), cy, k, sx, P[1], P[2], 0.85);
}
function updateFold(dt) {
  const was = foldF, tgt = focusing && player.alive ? 1 : 0;
  // v35: a pump racks as you press focus (its slam lands as the armour locks) and a rifle bolt works as you let go
  if (tgt !== foldTgt && state === 'play') { if (gate('foldRack', 90)) bank(tgt ? 'foldIn' : 'foldOut', tgt ? 0.5 : 0.42, { pan: panX(player.x), vary: 0.02, verb: 0.05 }); }
  foldTgt = tgt;
  // a spring, so the armour overshoots a touch as it locks in and bounces as it opens
  const h = Math.min(dt, 1 / 30);
  foldV += ((tgt - foldF) * 340 - foldV * 23) * h; foldF += foldV * h;
  if (tgt && was < 0.92 && foldF >= 0.92 && graftCount()) {
    foldLock = 1;
  }
  foldLock = Math.max(0, foldLock - dt * 7);
  // Dec 4: the Gull's designed Focus form comes in near the end of the fold and stays until it opens well back (the
  // spring's bounce can't flicker it); each swap starts the white glint
  const gf = SHIP === 1 && lpArt() && (artOk('sg_focus') || !GULL_FORM) && sealedAll() && foldF > (gFormWas ? 0.75 : 0.9);
  // the glint covers the swap as the fold closes or opens; a plate torn off gets no glint, so its break shows clearly
  if (gf !== gFormWas) { gFormWas = gf; gFormT = gf || !sealedAll() ? (gf ? 0.22 : 0) : 0.22; }
  // Dec 4 (Pat: a thorn at full graft "changes shape without a transition. Jarring", but keep the plates getting hit
  // off): the form dissolves back into the folded plates over a quarter second (and in the same way), so the struck
  // plate tears off the plates as usual
  // Dec 4 2 PM (Pat: "im just not feeling it ... the white glint is a nice affect though"): the designed form is off
  // (GULL_FORM); the glint stays, flashing the folded plates as a fully armoured Gull locks into Focus and opens again
  gFormK = !GULL_FORM ? 0 : gf ? Math.min(1, gFormK + dt / 0.18) : Math.max(0, gFormK - dt / 0.28);
  gFormT = Math.max(0, gFormT - dt);
  // a socket stays raw until a plate seats in it again; its age makes the torn veins grow out
  for (const k in lpSocks) { const g = rings[k / 100 | 0][k % 100]; if (g && g.fly <= 0) delete lpSocks[k]; else lpSocks[k] += dt; }
  for (let i = lpFx.length - 1; i >= 0; i--) { const e = lpFx[i]; e.t += dt;
    if (e.kind === 'shard' && !e.snap && e.t >= e.hang) { [e.x, e.y] = lpShardAt(e); e.snap = 1; { const r0 = [player.x + e.rx * SHIP_S, player.y + e.ry * SHIP_S]; spark(r0[0], r0[1], 3, '#ffd59a', 80); } e.vx = e.dx * 230; e.vy = e.dy * 230 - 30; e.g = 220; e.vr = (e.p % 2 ? -1 : 1) * 16; if (actx && !muted && gate('snap', 60)) tone(2600, 0.02, 'square', 0.02); }
    e.x += e.vx * dt; e.y += e.vy * dt; e.vy += e.g * dt; e.rot += e.vr * dt; if (e.t >= e.life) lpFx.splice(i, 1); }
  spireUpdate(dt); pkUpdate(dt);
  for (let i = lpFlakes.length - 1; i >= 0; i--) { const f = lpFlakes[i]; f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 160 * dt; f.vx *= 0.97; if (f.t >= f.life) lpFlakes.splice(i, 1); }
}
// a red thorn hit this plate: it flares hot, splits, and the shards fly off; a raw socket stays where it grew
function lpBreak(ri, si) {
  const p = lpIndex(ri, si), r = lpRow(p), lv = lpLevel(), [x, y] = lpWorld(p, player.x, player.y, 1);
  const ax = r[0] - r[4], ay = r[1] - r[5], L = Math.hypot(ax, ay) || 1;
  lpFx.push({ kind: 'crack', p, lv, x, y, cx: r[0], cy: r[1], vx: ax / L * 75, vy: ay / L * 75 - 25, g: 140, rot: 0, vr: (p % 2 ? -1 : 1) * 7, t: 0, life: 0.38 });
  const cols = ['#fff2ea', '#f0605a', '#b82830', '#828c9a', '#535c6a', '#c4ccd6'];
  // Dec 2 (Pat: "it feels like you are getting hit, maybe pixels flake off"): a burst of chips in the plate's own
  // steel and the flesh under it, a few big ones that tumble, the rest small and quick
  for (let i = 0; i < 16; i++) {
    const a = Math.atan2(ay, ax) + (Math.random() - 0.5) * 2.6, s = 70 + Math.random() * 150, big = i < 5;
    lpFlakes.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, t: 0, life: (big ? 0.55 : 0.35) + Math.random() * 0.35,
      c: cols[i % cols.length], w: big ? 3 : 1 + (i % 2), h: big ? 2 : 1, spin: big ? (Math.random() - 0.5) * 18 : 0 });
  }
  lpSocks[ri * 100 + si] = 0;
  // one shard stays hooked on a vein for a beat, stretches it, then it snaps and the shard spins away
  lpFx.push({ kind: 'shard', p, ox: r[0], oy: r[1], dx: ax / L, dy: ay / L, rx: r[4], ry: r[5], x: 0, y: 0, vx: 0, vy: 0, g: 0, rot: 0, vr: 0, t: 0, hang: 0.33, life: 0.75 });
}
function lpSocksClear() { for (const k in lpSocks) delete lpSocks[k]; }
// where a hooked shard is while it hangs, in world space
function lpShardAt(e) {
  const u = Math.min(1, e.t / e.hang), ease = 1 - (1 - u) ** 3, d = 1.5 + 9 * ease;
  return [player.x + (e.ox + e.dx * d) * SHIP_S, player.y + (e.oy + e.dy * d + 1.2 * ease) * SHIP_S];
}
// release: each plate is thrown off the hull, spinning away as it goes
function lpThrow(g) {
  const p = lpIndex(g.ring, g.slot), r = lpRow(p); let [x, y] = lpWorld(p, player.x, player.y, 1);
  if (spGone(g.ring, g.slot)) { const q = SP_PLATE[p], s0 = spPose(q); if (s0.drone) { const [dx, dy] = spDroneAt(q); x += dx - (player.x + SP_PC[q][0] * SHIP_S); y += dy - (player.y + SP_PC[q][1] * SHIP_S); } }
  const ax = r[0], ay = r[1] + 2, L = Math.hypot(ax, ay) || 1, s = 150 + Math.random() * 80;
  lpFx.push({ kind: 'throw', p, lv: lpLevel(), x, y, cx: r[0], cy: r[1], vx: ax / L * s, vy: ay / L * s - 40, g: 60, rot: 0, vr: (Math.random() - 0.5) * 14, t: 0, life: 0.5, ripe: g.age >= RIPE_TIME });
}
// one plate sprite with its centre at world (wx, wy)
function lpDrawAt(p, lv, wx, wy, rot, k) {
  const r = LP[lv][p];
  ctx.save(); ctx.translate(wx, wy); if (rot) ctx.rotate(rot); ctx.scale(SHIP_S * k, SHIP_S * k);
  spr('st_lp' + lv + '_' + p, -r[0], -r[1], 1);
  ctx.restore();
}
// the armour on a ship at (cx, cy): layer 'under' is rings 1 and 2 (beneath the hull), 'over' is ring 0. The new
// Lancer draws every ring over the hull, so its V arms and thrusters read whole as in Pat's picture.
// The Mantis too draws every ring over the hull (Dec 5: its plates no longer overlap, so the order is only which
// grows on over which).
// Dec 4 (Pat): the Gull is encased too, like the Lancer: all its armour over the hull, only the core left open
// Dec 6: the new Halo's shell encases its jet, so all of it draws over the hull too
const lpUnder = (ri) => SHIP === 2 && ri > 0 && !artOk('sh_ship');
function drawArmour(cx, cy, list, layer, k, sx) {
  if (!lpArt()) return false;
  k = k || 1; sx = sx || 1;
  const lv = lpLevel(), open = foldF < 0 ? 1 - foldF * 0.35 : 1, lock = foldLock > 0.4;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(SHIP_S * k * sx * open, SHIP_S * k);
  const order = SHIP === 0 ? (layer === 'under' ? [] : [1, 2, 0]) : SHIP === MANTIS ? (layer === 'under' ? [] : [2, 0, 1]) : SHIP === 1 ? (layer === 'under' ? [] : [2, 1, 0]) : SHIP === SPIRE ? (layer === 'under' ? [] : [0, 1, 2]) : layer === 'under' ? [2, 1] : [0];
  for (const ri of order) for (const g of list) {
    if (g.ring !== ri || g.fly > 0 || spGone(g.ring, g.slot)) continue;   // the Spire's drones are drawn on their own (06c7)
    const p = lpIndex(g.ring, g.slot);
    FL = (g.pop || 0) > 0.35 || lock || gfLock > 0.75;
    spr('st_lp' + lv + '_' + p, 0, 0, 1);
    FL = false;
  }
  // raw sockets where plates tore away
  for (const key in lpSocks) {
    const ri = key / 100 | 0, si = key % 100; if ((layer === 'under') !== lpUnder(ri)) continue;
    const r = LP[lv][lpIndex(ri, si)], age = lpSocks[key];
    // torn vein stubs writhe out of the socket: short and dark, so they never read as bullets
    const grow = Math.min(1, age * 4), base = Math.atan2(r[1] - r[5], r[0] - r[4]);
    for (let k = 0; k < 3; k++) {
      const ang = base + (k - 1) * 0.78, L = (2.4 + (k % 2) * 1.4) * grow, c = Math.cos(ang), s = Math.sin(ang), pts = [];
      for (let j = 0; j <= 4; j++) { const u = j / 4, w = Math.sin(t * 9 + k * 2.1 + si - u * 4) * 0.9 * u; pts.push([r[4] + c * L * u - s * w, r[5] + s * L * u + c * w]); }
      for (const [col, w0] of [['#2a0810', 0.75], ['#7d1b2b', 0.38]]) { ctx.fillStyle = col; for (let j = 0; j < 4; j++) tLine(pts[j][0], pts[j][1], pts[j + 1][0], pts[j + 1][1], w0 * (1 - j * 0.15)); }
      ctx.fillStyle = '#9a2234'; tDisc(pts[4][0], pts[4][1], 0.3);
    }
    ctx.fillStyle = '#3a0d16'; tDisc(r[4], r[5], 1.6); ctx.fillStyle = '#b3243a'; tDisc(r[4], r[5], 1);
    ctx.fillStyle = '#ff5a6e'; tDisc(r[4] + 0.4, r[5] - 0.3, 0.45);
  }
  drawMut(list, layer, lv);
  // each plate's bead of light: green while fresh, a pulsing amber once ripe
  ctx.globalCompositeOperation = 'lighter';
  for (const g of list) {
    if (g.fly > 0 || (layer === 'under') !== lpUnder(g.ring)) continue;
    const r = LP[lv][lpIndex(g.ring, g.slot)]; if (r[2] === null) continue;   // a plate with no light of its own
    const ripe = g.age >= RIPE_TIME, pu = ripe ? 0.7 + 0.3 * Math.sin(t * 8 + g.slot) : 0.8;
    glowDot(r[2], r[3], ripe ? 3.6 : 2.8, ripe ? `rgba(255,180,80,${0.5 * pu})` : `rgba(110,255,170,${0.4 * pu})`);
    ctx.fillStyle = ripe ? '#ffd98a' : '#a8ffcc'; tDisc(r[2], r[3], 0.55);
    // Dec 10 (Pat): ripen flash — a brief amber pop the moment a plate turns ripe, so ripening reads on the ship.
    // The bead alone is ~2px on a phone; this fires once per plate (age crosses RIPE_TIME) and fades in 0.35s.
    const rAge = g.age - RIPE_TIME;
    if (rAge >= 0 && rAge < 0.35) glowDot(r[2], r[3], 5.5, `rgba(255,190,90,${0.55 * (1 - rAge / 0.35)})`);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
  return true;
}
// the thruster's flame: a blue pixel plume from the bell's mouth, longer while you hold focus. my, hw and len
// (units, scale) place a smaller mouth, as on the new Lancer's two thruster pods.
function drawBellFlame(cx, cy, k, sx, my, hw, len) {
  const f = clamp(foldF, 0, 1.1), mouthY = cy + (my === undefined ? LP_MOUTH[0] : my) * SHIP_S * k, hw0 = (hw || LP_MOUTH[1]) * SHIP_S * k * 0.82 * (sx || 1);
  const L = (13 + 7 * f + Math.sin(t * 37) * 1.5 + Math.random() * 1.5) * k * (len || 1), p = 1 / PXS, rows = Math.max(2, Math.round(L * PXS));
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < rows; i++) {
    const u = i / rows, hw = Math.max(p / 2, Math.round(hw0 * Math.pow(1 - u, 0.75) * (1 - 0.1 * f) * PXS) / PXS);
    if (u > 0.75 && (i + Math.floor(t * 30)) % 2) continue;
    ctx.fillStyle = u < 0.18 ? '#f0fbff' : u < 0.42 ? '#a8e4ff' : u < 0.7 ? '#3aa8ff' : '#2f5bff';
    ctx.fillRect(Math.round((cx - hw) * PXS) / PXS, Math.round(mouthY * PXS) / PXS + i * p, Math.max(p, hw * 2), p);
    if (u < 0.5) { ctx.fillStyle = '#eafcff'; const cw = Math.max(p, Math.round(hw * 0.35 * PXS) / PXS); ctx.fillRect(Math.round((cx - cw) * PXS) / PXS, Math.round(mouthY * PXS) / PXS + i * p, cw * 2, p); }
  }
  if (PIX) pxGlow(cx, mouthY + 4 * k, 9 * k + 3 * f, 'rgba(90,170,255,0.28)');
  ctx.globalCompositeOperation = 'source-over';
}
// the hooked shard: on its stretched vein while it hangs, then spinning off once the vein snaps
function lpDrawShard(e) {
  let x, y, rot, a = 1;
  if (!e.snap) {
    [x, y] = lpShardAt(e); rot = (e.t / e.hang) * (e.p % 2 ? -0.7 : 0.7);
    const sx = player.x + e.rx * SHIP_S, sy = player.y + e.ry * SHIP_S, n = 6, taut = e.t / e.hang;
    const mx = (sx + x) / 2 - e.dy * 2 * (1 - taut), my = (sy + y) / 2 + e.dx * 2 * (1 - taut) + 1.5 * (1 - taut);
    const pts = []; for (let i = 0; i <= n; i++) { const u = i / n; pts.push([(1 - u) ** 2 * sx + 2 * (1 - u) * u * mx + u * u * x, (1 - u) ** 2 * sy + 2 * (1 - u) * u * my + u * u * y]); }
    for (const [col, w] of [['#2a0810', 1.1 - taut * 0.4], ['#b3243a', 0.5 - taut * 0.2]]) { ctx.fillStyle = col; for (let i = 0; i < n; i++) tLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w); }
  } else { x = e.x; y = e.y; rot = e.rot; a = Math.max(0, 1 - (e.t - e.hang) / (e.life - e.hang)); }
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot); const k = SHIP_S;
  const poly = (pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([px, py], i) => i ? ctx.lineTo(px * k, py * k) : ctx.moveTo(px * k, py * k)); ctx.closePath(); ctx.fill(); };
  poly([[-2.6, -1.2], [2.0, -1.9], [2.8, 0.8], [-0.7, 1.8]], '#2a2f38');
  poly([[-2.0, -0.8], [1.7, -1.3], [2.2, 0.5], [-0.5, 1.2]], '#828c9a');
  poly([[-1.6, -0.6], [1.3, -1.0], [0.2, 0.1]], '#c4ccd6');
  ctx.fillStyle = '#b3243a'; ctx.fillRect(-2.6 * k, -0.3 * k, 1.1 * k, 0.9 * k);
  ctx.restore(); ctx.globalAlpha = 1;
}
// plates breaking and being thrown, in world space
function drawArmourFx() {
  if (!lpArt()) return;
  for (const e of lpFx) {
    const u = e.t / e.life;
    if (e.kind === 'shard') { lpDrawShard(e, u); continue; }
    if (e.kind === 'crack') {
      // struck: a white frame, then red while it tears away
      FL = u < 0.1 ? true : u < 0.55 ? '#ff2a3c' : false; ctx.globalAlpha = 1 - u * 0.6;
      lpDrawAt(e.p, e.lv, e.x, e.y, e.rot, 1); FL = false;
      glowDot(e.x, e.y, 14 * (1 - u) + 3, `rgba(255,60,70,${0.9 * (1 - u)})`);
    } else {
      ctx.globalAlpha = u < 0.5 ? 1 : 1 - (u - 0.5) * 2; FL = u < 0.1;
      lpDrawAt(e.p, e.lv, e.x, e.y, e.rot, 1); FL = false;
      if (e.ripe) glowDot(e.x, e.y, 6, `rgba(255,190,90,${0.4 * (1 - u)})`);
    }
    ctx.globalAlpha = 1;
  }
  for (const f of lpFlakes) {
    ctx.globalAlpha = 1 - f.t / f.life; ctx.fillStyle = f.c;
    // a tumbling chip shows its long side, then its edge
    const tw = f.spin ? Math.max(1, Math.round(f.w * Math.abs(Math.cos(f.t * f.spin)))) : f.w;
    ctx.fillRect(Math.round(f.x * PXS) / PXS, Math.round(f.y * PXS) / PXS, tw / PXS * 1.5, (f.h || 1) / PXS * 1.5);
  }
  ctx.globalAlpha = 1;
}

// ---------- bosses fight over your shell ----------
// Every boss has one move that rips a plate off your armour and grafts it onto itself. A warning line first,
// then a grabber shoots out along it: the Dreadnought's harpoon claw on a chain, a Broodline leech, a Heliostat
// tractor beam, the First Graft's own red tendril (it grafts the way you do) and a thorned root of the Root.
// It shrugs off shots on the way out, so dodge it. If it hooks a plate, shoot it on the way back and the plate
// falls free. A plate that gets home sits on the boss as armour: each one (up to three) blunts your shots by 12% and
// spits a thorn now and then. Shoot a stolen plate off and it flies back to you and regrafts: RECLAIMED.
const STEAL = {
  warship:    { kind: 'claw',    col: '#ff6b7e', speed: 330, back: 210 },
  brood:      { kind: 'leech',   col: '#ff5a6e', speed: 250, back: 170 },
  helio:      { kind: 'beam',    col: '#ffc04a', speed: 420, back: 150 },
  firstgraft: { kind: 'tendril', col: '#ff3a52', speed: 380, back: 230 },
  root:       { kind: 'vine',    col: '#9fd36a', speed: 260, back: 180 },
};
const STEAL_MAX = 3, STEAL_MIN_GRAFTS = 6, STEAL_HOOK_R = 30, STEAL_LEN = 560;
let stealT = 7, stealOn = true;
function stealBox(e) { const b = e.boxes && e.boxes[0]; return b ? b[2] : 30; }
// where the grabber leaves the boss, and where stolen plates sit on it
function stealAnchor(e) { const R = stealBox(e); return [e.x, e.y + (e.boxes && e.boxes[0] ? e.boxes[0][1] : 0) + R * 0.75]; }
function stealSlot(e, k) {
  const R = stealBox(e), oy = e.boxes && e.boxes[0] ? e.boxes[0][1] : 0;
  return [[-R * 0.62, oy + R * 0.18], [R * 0.62, oy + R * 0.18], [0, oy + R * 0.5]][k % 3];
}
function stealLive(B) { let n = 0; for (const o of enemies) if (!o.dead && !o.gone && o.stealOf === B) n++; return n; }
function stealPlates(B) { let n = 0; for (const o of enemies) if (!o.dead && !o.gone && o.type === 'stolen' && o.parent === B) n++; return n; }
// shots on a boss (or its parts) holding stolen plates do less
function stealArmour(e) {
  if (e.steal) return 1;
  const B = e.boss ? e : e.parent && e.parent.boss ? e.parent : null;
  return B && B.stolenN ? 1 - 0.12 * Math.min(STEAL_MAX, B.stolenN) : 1;
}
// the plate the grabber takes: the nearest live one in the outermost layer that has any
function stealPick(x, y) {
  for (let ri = 2; ri >= 1; ri--) {
    let best = null, bd = 1e9;
    for (let si = 0; si < RING_N[ri]; si++) { const g = rings[ri][si]; if (!g || g.fly > 0) continue; const [gx, gy] = slotPos(ri, si), d = (gx - x) ** 2 + (gy - y) ** 2; if (d < bd) { bd = d; best = g; } }
    if (best) return best;
  }
  return null;
}
// v53: a plate still held when its holder goes (the boss dies or flees and takes its parts with it, without the
// part's own death running) is not lost: it falls free and flies back to you
function stealSweep() {
  for (const o of enemies) if (o.steal && (o.dead || o.gone) && o.plate) { const pl = o.plate; o.plate = null; stealFree(o.x, o.y, pl); }
}
function updateSteal(dt) {
  stealSweep();
  const B = bossRef;
  if (!stealOn || !B || B.dead || B.phase === 'enter' || B.noSteal || cine || !STEAL[B.type] || state !== 'play' || victory) return;
  B.stolenN = stealPlates(B);
  if (!player.alive || player.enter > 0) return;
  stealT -= dt;
  if (stealT > 0 || graftCount() < STEAL_MIN_GRAFTS || B.stolenN >= STEAL_MAX || stealLive(B) > 0) return;   // v53: one grabber at a time, so it never holds more than three
  stealT = 9 + Math.random() * 4;
  stealLaunch(B);
}
function stealLaunch(B) {
  const C = STEAL[B.type], [ax, ay] = stealAnchor(B);
  tone(180, 0.5, 'sawtooth', 0.05, 90);
  return spawn({ type: 'grabber', part: true, steal: true, noTouch: true, small: true, parent: B, stealOf: B, kind: C.kind, col: C.col, x: ax, y: ay, hp: 6, score: 300,
    st: 'warn', st_t: 0, tx: player.x, ty: player.y, dx: 0, dy: 1, len: 0, plate: null, wig: Math.random() * 6, invuln: true, onTop: true, boxes: [[0, 0, 10]],
    update(n, dt) { stealGrab(n, dt); }, onDeath: stealGrabDie, draw: drawGrabber });
}
function stealGrab(n, dt) {
  const B = n.parent, C = STEAL[B.type] || STEAL.warship, [ax, ay] = stealAnchor(B);
  n.st_t += dt; n.t = (n.t || 0) + dt;
  if (B.dead || B.gone) { n.gone = true; if (n.plate) stealFree(n.x, n.y, n.plate); n.plate = null; return; }
  if (n.st === 'warn') {
    // the warning line follows you, then locks
    if (n.st_t < 0.55) { n.tx = player.x; n.ty = player.y; }
    const L = Math.hypot(n.tx - ax, n.ty - ay) || 1; n.dx = (n.tx - ax) / L; n.dy = (n.ty - ay) / L;
    n.x = ax; n.y = ay;
    if (n.st_t > 0.8) { n.st = 'out'; n.st_t = 0; n.lx = ax; n.ly = ay; tone(520, 0.12, 'square', 0.05, 260); }
    return;
  }
  if (n.st === 'out') {
    n.len += C.speed * dt;
    n.x = n.lx + n.dx * n.len; n.y = n.ly + n.dy * n.len;  // flies straight from where it launched, even if the boss moves
    if (player.alive && (n.x - player.x) ** 2 + (n.y - player.y) ** 2 < STEAL_HOOK_R * STEAL_HOOK_R) {
      const g = stealPick(n.x, n.y);
      if (g) {
        const [gx, gy] = slotPos(g.ring, g.slot), p = lpIndex(g.ring, g.slot);
        n.plate = { p, lv: lpLevel(), ripe: g.age >= RIPE_TIME, rot: 0 };
        rings[g.ring][g.slot] = null; lpSocks[g.ring * 100 + g.slot] = 0;
        n.x = gx; n.y = gy; n.len = Math.hypot(gx - ax, gy - ay);
        spark(gx, gy, 6, '#ff5a6e', 120); spark(gx, gy, 3, '#ffd59a', 90);
        if (typeof fleshGlob === 'function') { fleshGlob(gx, gy, -1); fleshGlob(gx, gy, 1); }
        sfx.armor(gx); impact('crack'); shake = Math.max(shake, 0.12); rumble(0.5, 0.4, 120);
        popup(player.x, player.y - 36, 'STOLEN', '#ff8f8f');
      }
      n.st = 'back'; n.st_t = 0; n.invuln = !n.plate;
    }
    if (n.len > STEAL_LEN || n.y > H + 30 || n.x < -30 || n.x > W + 30) { n.st = 'back'; n.st_t = 0; }
    return;
  }
  // back: reel in to the boss, faster when empty
  const sp = n.plate ? C.back : C.speed * 1.4;
  let vx = ax - n.x, vy = ay - n.y; const L = Math.hypot(vx, vy);
  if (n.plate) n.plate.rot += dt * 4;
  if (L < sp * dt + 2) {
    n.gone = true;
    if (n.plate) stealHome(B, n.plate);
    n.plate = null;
    return;
  }
  n.x += vx / L * sp * dt; n.y += vy / L * sp * dt;
  if (n.kind === 'leech') n.x += Math.sin(n.t * 9) * 30 * dt;
}
function stealGrabDie(n) {
  spark(n.x, n.y, 6, n.col, 120);
  if (n.plate) { stealFree(n.x, n.y, n.plate); n.plate = null; popup(n.x, n.y - 10, 'CUT LOOSE', '#b8ffcf'); }
}
// a plate the boss got home: it grafts onto the boss, blunting your shots and spitting thorns
function stealHome(B, pl, quiet) {
  const used = new Set(); for (const o of enemies) if (!o.dead && !o.gone && o.type === 'stolen' && o.parent === B) used.add(o.k);
  let k = 0; while (used.has(k)) k++;
  const [ox, oy] = stealSlot(B, k);
  spawn({ type: 'stolen', part: true, steal: true, noTouch: true, small: true, parent: B, k, ox, oy, x: B.x + ox, y: B.y + oy, hp: 14, score: 800, plate: pl, fireT: 1.5 + k * 0.7, grow: 0, onTop: true, boxes: [[0, 0, 11]],
    update(n, dt) {
      n.t = (n.t || 0) + dt; n.grow = Math.min(1, n.grow + dt * 3);
      n.x = n.parent.x + n.ox; n.y = n.parent.y + n.oy;
      if (n.parent.dead || n.parent.gone) { n.gone = true; return; }
      n.fireT -= dt;
      if (n.fireT <= 0 && player.alive) { n.fireT = 2.4 + Math.random(); const a = Math.atan2(player.y - n.y, player.x - n.x); eshot(n.x, n.y + 4, a, 130, true); }
    },
    onDeath(n) { if (n.plate) stealFree(n.x, n.y, n.plate); n.plate = null; popup(n.x, n.y - 12, 'RECLAIMED', '#b8ffcf'); },
    draw: drawStolen });
  spark(B.x + ox, B.y + oy, 8, pl.rival ? '#ff5ab4' : '#ff5a6e', 110); tone(140, 0.3, 'sawtooth', 0.06, 70);
  if (!quiet) showToast('IT GRAFTED YOUR PLATE', '#ff8f8f');
}
// a freed plate flies back to you and regrafts where it can
const stealSeeds = [];
function stealFree(x, y, pl) { stealSeeds.push({ x, y, vx: 0, vy: 60, t: 0, pl, rot: pl.rot || 0 }); }
function updateStealSeeds(dt) {
  for (let i = stealSeeds.length - 1; i >= 0; i--) {
    const s = stealSeeds[i]; s.t += dt; s.rot += dt * 7;
    const p = player, dx = p.x - s.x, dy = p.y - s.y, L = Math.hypot(dx, dy) || 1;
    const acc = p.alive ? 900 : 0;
    s.vx += dx / L * acc * dt; s.vy += dy / L * acc * dt;
    const sp = Math.hypot(s.vx, s.vy), mx = 360; if (sp > mx) { s.vx *= mx / sp; s.vy *= mx / sp; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (Math.random() < 0.6) parts.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.2, max: 0.2, size: 2, kind: 'spark', color: '#b8ffcf' });
    if (p.alive && L < 16) { const g = addGraft(s.x, s.y); if (g) g.age = s.pl.ripe ? RIPE_TIME : 0; stats.grafts++; spark(s.x, s.y, 6, '#b8ffcf', 120); tone(880, 0.1, 'triangle', 0.06, 1320); stealSeeds.splice(i, 1); continue; }
    if (s.t > 6) stealSeeds.splice(i, 1);
  }
}
function stealClear() { stealSeeds.length = 0; stealT = 7; }

// ---------- drawing ----------
function stealLine(x0, y0, x1, y1, w) { tLine(x0, y0, x1, y1, w); }
function drawGrabber(n) {
  const B = n.parent, [ax, ay] = stealAnchor(B);
  if (n.st === 'warn') {
    // a bold dashed line toward you, blinking faster as it locks, with a target ring at its end
    const k = Math.min(1, n.st_t / 0.8), on = Math.sin(n.st_t * (14 + 30 * k)) > -0.3;
    if (!on) return;
    ctx.globalAlpha = 0.45 + 0.5 * k; ctx.fillStyle = n.col;
    let ex = ax, ey = ay;
    for (let d = 10; d < STEAL_LEN; d += 12) { const x = ax + n.dx * d, y = ay + n.dy * d; if (y > H) break; stealLine(x, y, x + n.dx * 6, y + n.dy * 6, 2.2); ex = x; ey = y; }
    const tx = player.x, ty = player.y, r = 30 - 10 * k;
    pxArc(tx, ty, r, 0, TAU, 2);
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + Math.PI / 4; stealLine(tx + Math.cos(a) * (r + 2), ty + Math.sin(a) * (r + 2), tx + Math.cos(a) * (r + 7), ty + Math.sin(a) * (r + 7), 2); }
    ctx.globalAlpha = 1; return;
  }
  const x = n.x, y = n.y, L = Math.hypot(x - ax, y - ay) || 1, ux = (x - ax) / L, uy = (y - ay) / L, a = Math.atan2(uy, ux);
  if (n.kind === 'claw') {
    // heavy chain: alternating flat and edge-on links
    for (let d = 0, i = 0; d < L - 8; d += 5, i++) {
      const px = ax + ux * d, py = ay + uy * d;
      ctx.save(); ctx.translate(px, py); ctx.rotate(a);
      if (i % 2) { ctx.fillStyle = '#1a1d24'; ctx.fillRect(-3, -1.5, 6, 3); ctx.fillStyle = '#6a7482'; ctx.fillRect(-2, -0.5, 4, 1); }
      else { ctx.fillStyle = '#1a1d24'; ctx.fillRect(-3.5, -3, 7, 6); ctx.fillStyle = '#9aa4b2'; ctx.fillRect(-2.5, -2, 5, 4); ctx.fillStyle = '#1a1d24'; ctx.fillRect(-1.5, -1, 3, 2); }
      ctx.restore();
    }
    const open = n.plate ? 0.2 : 0.85 + Math.sin(n.t * 20) * 0.12;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a - Math.PI / 2);
    for (const s of [-1, 0, 1]) {
      ctx.save(); ctx.rotate(s * open * 0.6);
      ctx.fillStyle = '#14171d'; ctx.fillRect(-3, 0, 6, 16); ctx.fillStyle = '#7d8898'; ctx.fillRect(-2, 0, 4, 14); ctx.fillStyle = '#c4ccd8'; ctx.fillRect(-1, 1, 1, 12);
      ctx.fillStyle = '#14171d'; ctx.fillRect(-3, 14, 6, 5); ctx.fillStyle = '#ff5a6e'; ctx.fillRect(-2, 15, 4, 3); ctx.fillStyle = '#ffd0d6'; ctx.fillRect(-1, 15, 1, 1);
      ctx.restore();
    }
    ctx.fillStyle = '#14171d'; ctx.fillRect(-7, -6, 14, 9); ctx.fillStyle = '#5a6270'; ctx.fillRect(-6, -5, 12, 7); ctx.fillStyle = '#8a94a2'; ctx.fillRect(-6, -5, 12, 2);
    ctx.fillStyle = '#ff6b7e'; ctx.fillRect(-2, -3, 4, 3);
    ctx.restore();
  } else if (n.kind === 'leech') {
    for (let i = 7; i >= 0; i--) {
      const w = Math.sin(n.t * 12 - i * 0.9) * 4, px = x - ux * i * 6 - uy * w, py = y - uy * i * 6 + ux * w, r = i === 0 ? 6 : 6.4 - i * 0.55;
      ctx.fillStyle = '#2a0810'; tDisc(px, py, r + 1.4); ctx.fillStyle = i % 2 ? '#7d1b2b' : '#9a2234'; tDisc(px, py, r);
      ctx.fillStyle = '#c23a4c'; tDisc(px - ux * r * 0.3 - uy * r * 0.3, py - uy * r * 0.3 + ux * r * 0.3, r * 0.35);
    }
    // round mouth ringed with teeth
    ctx.fillStyle = '#1c0408'; tDisc(x + ux * 4, y + uy * 4, 3.2);
    ctx.fillStyle = '#f0c8cc'; for (let i = 0; i < 6; i++) { const t = i / 6 * TAU + n.t * 3; ctx.fillRect(Math.round(x + ux * 4 + Math.cos(t) * 3.4), Math.round(y + uy * 4 + Math.sin(t) * 3.4), 1, 1); }
  } else if (n.kind === 'beam') {
    ctx.globalCompositeOperation = 'lighter';
    const flick = 0.75 + 0.25 * Math.sin(n.t * 40);
    for (const [w, al] of [[16, 0.08], [9, 0.18], [4, 0.45], [2, 0.9]]) { ctx.globalAlpha = al * flick; ctx.fillStyle = w > 4 ? '#ffc04a' : '#fff2c0'; stealLine(ax, ay, x, y, w); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    pxGlow(x, y, 14, 'rgba(255,200,90,0.85)'); ctx.fillStyle = '#fff6d8'; tDisc(x, y, 3.2);
    // a ring of light that grips
    ctx.fillStyle = 'rgba(255,224,150,0.9)'; pxArc(x, y, 8 + Math.sin(n.t * 18) * 1.5, 0, TAU, 1.5);
  } else if (n.kind === 'tendril') {
    const pts = [], nx = -uy, ny = ux;
    for (let j = 0; j <= 14; j++) { const u = j / 14, w = Math.sin(n.t * 10 + n.wig - u * 7) * 6 * Math.sin(u * Math.PI); pts.push([ax + (x - ax) * u + nx * w, ay + (y - ay) * u + ny * w]); }
    ctx.fillStyle = '#1c0408'; for (let i = 0; i < 14; i++) stealLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 6 - i * 0.15);
    ctx.fillStyle = '#b81f34'; for (let i = 0; i < 14; i++) stealLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 3.6 - i * 0.1);
    ctx.fillStyle = '#ff6b7e'; for (let i = 2; i < 12; i++) stealLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 1);
    // barbed hook
    ctx.save(); ctx.translate(x, y); ctx.rotate(a - Math.PI / 2);
    ctx.fillStyle = '#1c0408'; ctx.fillRect(-4, -2, 8, 9); ctx.fillRect(-8, 3, 4, 6); ctx.fillRect(4, 3, 4, 6);
    ctx.fillStyle = '#ff3a52'; ctx.fillRect(-2, -1, 4, 7); ctx.fillRect(-7, 4, 2, 4); ctx.fillRect(5, 4, 2, 4);
    ctx.fillStyle = '#ffb0ba'; ctx.fillRect(-1, 0, 1, 4);
    ctx.restore();
  } else {
    // a root: knotted, thorned, curling at the tip
    const pts = [], nx = -uy, ny = ux;
    for (let j = 0; j <= 14; j++) { const u = j / 14, w = Math.sin(u * 9 + n.wig + n.t * 3) * 7 * u; pts.push([ax + (x - ax) * u + nx * w, ay + (y - ay) * u + ny * w]); }
    ctx.fillStyle = '#10180a'; for (let i = 0; i < 14; i++) stealLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 7 - i * 0.25);
    ctx.fillStyle = '#3e5a22'; for (let i = 0; i < 14; i++) stealLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 4.4 - i * 0.15);
    ctx.fillStyle = '#6a8a3a'; for (let i = 0; i < 14; i++) stealLine(pts[i][0] - nx, pts[i][1] - ny, pts[i + 1][0] - nx, pts[i + 1][1] - ny, 1.2);
    for (let i = 1; i < 14; i += 2) { const [px, py] = pts[i], s = i % 4 === 1 ? 1 : -1; ctx.fillStyle = '#10180a'; stealLine(px, py, px + nx * s * 6, py + ny * s * 6, 2.4); ctx.fillStyle = '#9fd36a'; stealLine(px + nx * s * 2, py + ny * s * 2, px + nx * s * 5, py + ny * s * 5, 1); }
    // the tip curls round the plate
    ctx.fillStyle = '#10180a'; tDisc(x, y, 4.4); ctx.fillStyle = '#c8f08a'; tDisc(x, y, 2.6);
  }
  if (n.plate) { ctx.fillStyle = 'rgba(10,6,12,0.7)'; tDisc(x + ux * 6, y + uy * 6, 8); lpDrawAt(n.plate.p, n.plate.lv, x + ux * 6, y + uy * 6, n.plate.rot, 2.4); if (n.flashT > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,0.5)'; tDisc(x, y, 9); ctx.globalCompositeOperation = 'source-over'; } }
}
function drawStolen(n) {
  const B = n.parent, k = (0.6 + 0.4 * n.grow) * 2.2;
  // veins of the boss's colour holding the plate on
  const c = STEAL[B.type] ? STEAL[B.type].col : '#ff5a6e';
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + Math.sin(n.t * 2 + i) * 0.3, L = 12 + Math.sin(n.t * 5 + i * 2) * 2;
    ctx.fillStyle = '#2a0810'; stealLine(n.x, n.y, n.x + Math.cos(a) * L, n.y + Math.sin(a) * L, 3);
    ctx.fillStyle = c; stealLine(n.x, n.y, n.x + Math.cos(a) * (L - 1.5), n.y + Math.sin(a) * (L - 1.5), 1.2);
  }
  const rot = Math.PI + Math.sin(n.t * 1.5) * 0.15;
  const rk = n.plate.rival ? (rivalPlateKey(n.plate.p) || (artOk('st_lpr_' + n.plate.p) ? 'st_lpr_' + n.plate.p : null)) : null;
  if (rk) {   // the rival's black-mirror plate (Dec 6: your own ship's plate, recoloured)
    const r = LP[rk.startsWith('rv_') ? lpLevel() : 0][n.plate.p]; ctx.save(); ctx.translate(n.x, n.y); ctx.rotate(rot); ctx.scale(SHIP_S * k, SHIP_S * k); spr(rk, -r[0], -r[1], 1); ctx.restore();
  } else lpDrawAt(n.plate.p, n.plate.lv, n.x, n.y, rot, k);
  // a pulsing ring says it is yours to take back
  const pu = 0.5 + 0.5 * Math.sin(n.t * 4);
  ctx.fillStyle = n.flashT > 0 ? '#ffffff' : '#b8ffcf'; ctx.globalAlpha = 0.45 + 0.45 * pu; pxArc(n.x, n.y, 11 + 2 * pu, 0, TAU, 1.5);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.2 + 0.25 * pu; ctx.fillStyle = n.flashT > 0 ? '#ffffff' : '#ff5a6e'; tDisc(n.x, n.y, 6 + pu * 2);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function drawStealSeeds() {
  for (const s of stealSeeds) {
    const k = s.pl.k || 2;   // a plate off a boss is drawn large; the rival's many small ones at their real size
    ctx.globalCompositeOperation = 'lighter'; pxGlow(s.x, s.y, 7 * k, 'rgba(184,255,207,0.6)'); ctx.globalCompositeOperation = 'source-over';
    lpDrawAt(s.pl.p, s.pl.lv, s.x, s.y, s.rot, k);
  }
}

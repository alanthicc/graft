// ---------- v38: Stage 4 walls that react to you ----------
// Pat: "the more you graft, the more flesh creeps over the background. Enemies also grow plates from bullets you
// miss", then "Maybe this would be interesting for stage 4?" and "Go with plates". So in Stage 4 only:
//  - The walls: every graft feeds the vessel. Flesh walls swell in from both side edges, scrolling past with the
//    stage and lurching inward on the heartbeat, so the more you graft the narrower the way gets. Touching a wall
//    tears plates off your shell and throws you back; only a bare ship dies to it. Releasing armour scorches the
//    walls back, the more plates the further. With no grafting they slowly shrink to a thin lining.
//  - Stolen plates: seeds you let fly past (not grazed, not thorns) are not wasted. Every REACT_MISS of them a
//    streak runs from where the last one left the screen to an enemy, and it grows a plate in your colours
//    (+REACT_HP hp, up to REACT_MAX). Kill it and the plates fly back to you to regraft.
const REACT_FEED = 0.012, REACT_FADE = 0.006, REACT_FLOOR = 0.12, REACT_MISS = 14, REACT_HP = 3, REACT_MAX = 3, REACT_SCROLL = 70;
const WALL_TEAR = 3, WALL_CD = 0.8, WALL_KNOCK = 300, WALL_BURN = 0.025;
const CR_OL = '#100208', CR_MID = '#2e0812', CR_CORE = '#521222', CR_HI = '#86283a', CR_SHINE = '#d27884';
const CR_ROW = 14;
let creep = 0, creepShow = 0, creepPulse = 0, creepBurn = 0, wallCd = 0, wallKick = 0, reactMissN = 0, reactLast = [180, 640], reactFx = [];
const reactOn = () => stageN === 4;
function reactReset() { creep = 0; creepShow = 0; creepPulse = 0; creepBurn = 0; wallCd = 0; wallKick = 0; reactMissN = 0; reactFx = []; }
function reactGraft() { if (!reactOn()) return; creep = Math.min(1, creep + REACT_FEED); creepPulse = 1; }
// releasing armour scorches the walls back
function reactBurn(n) {
  if (!reactOn() || !n) return;
  creep = Math.max(0, creep - n * WALL_BURN); creepBurn = Math.min(1, 0.4 + n / 24);
}
// the wall shape, shared by drawing and touching: rows CR_ROW apart scroll down with the stage
function creepSwell(j, seed) { const k = j / 9, i = Math.floor(k), f = k - i, u = f * f * (3 - 2 * f); return hash(i * 17 + seed) * (1 - u) + hash((i + 1) * 17 + seed) * u; }
function creepReach(side, j) { const c = creepShow, seed = side * 977 + 31; return c * (8 + 64 * Math.pow(creepSwell(j, seed), 1.3) + 8 * hash(j * 7 + seed)) * (0.75 + 0.25 * c); }
const creepOff = () => bgT * REACT_SCROLL;
const creepY = j => H - (j * CR_ROW - creepOff()) - 20;
// a heartbeat on Stage 4's own tempo (two of its beats): the walls lurch in on it
function creepLurch() { const u = (t % (BEAT * 2)) / (BEAT * 2); return Math.max(Math.exp(-((u - 0.05) ** 2) / 0.002), 0.6 * Math.exp(-((u - 0.27) ** 2) / 0.003)); }
const creepGrow = () => creepPulse * 1.5 + creepLurch() * 5 * creepShow;
// how far a wall's inner face stands from its screen edge at height y
function creepEdge(side, y) {
  const j = (H - 20 - y + creepOff()) / CR_ROW, g = creepGrow();
  let best = 0;
  for (let k = Math.floor(j) - 3; k <= Math.ceil(j) + 3; k++) {
    const rr = creepReach(side, k); if (rr < 1.2) continue;
    const R = rr + 2.5 + g, dy = y - creepY(k);
    if (Math.abs(dy) < R) best = Math.max(best, -4 + rr * 0.1 + Math.sqrt(R * R - dy * dy));
  }
  return best;
}
function reactMiss(n, x, y) {
  if (!reactOn()) return;
  reactMissN += n; reactLast = [clamp(x, 0, W), clamp(y, 0, H)];
  while (reactMissN >= REACT_MISS) {
    reactMissN -= REACT_MISS;
    const pick = enemies.filter(e => !e.dead && !e.boss && !e.part && !e.ground && e.boxes && e.y > 30 && e.y < H * 0.62 && e.x > 10 && e.x < W - 10 && (e.grownP ? e.grownP.length : 0) + reactFx.filter(f => f.e === e).length < REACT_MAX);
    if (!pick.length) { reactMissN = Math.min(reactMissN, REACT_MISS - 1); break; }
    const e = pick[(Math.random() * pick.length) | 0];
    reactFx.push({ e, x0: reactLast[0], y0: reactLast[1], t: 0 });
  }
}
function reactGrow(e) {
  e.grownP = e.grownP || [];
  const n = e.grownP.length, a = -Math.PI / 2 + (n - 1) * 1.15 + (Math.random() - 0.5) * 0.3;
  e.grownP.push({ p: (Math.random() * 36) | 0, a, rot: a + Math.PI / 2, t: 0 });
  e.hp += REACT_HP; e.maxhp += REACT_HP;
  spark(e.x + Math.cos(a) * 14, e.y + Math.sin(a) * 14, 6, '#ff8fc0', 90);
  if (gate('reactGrow', 120)) sfx.armor(e.x);
}
function reactShed(e) {
  for (const g of e.grownP) {
    const r = reactRad(e);
    stealFree(e.x + Math.cos(g.a) * r, e.y + Math.sin(g.a) * r, { p: g.p, lv: lpLevel(), ripe: false, rot: g.rot, k: 1.15 });
  }
  e.grownP = null;
}
const reactRad = e => (e.boxes[0] ? e.boxes[0][2] : 13) * 0.95 + 6;
function updateReact(dt) {
  if (state === 'play') creep = Math.max(reactOn() ? REACT_FLOOR : 0, creep - REACT_FADE * dt);
  creepShow += (creep - creepShow) * Math.min(1, dt * 1.5);
  creepPulse = Math.max(0, creepPulse - dt * 1.6); creepBurn = Math.max(0, creepBurn - dt * 1.4);
  wallCd = Math.max(0, wallCd - dt);
  if (reactOn()) updateWalls(dt);
  for (let i = reactFx.length - 1; i >= 0; i--) {
    const f = reactFx[i]; f.t += dt;
    if (f.e.dead || f.e.gone) { reactFx.splice(i, 1); continue; }
    if (f.t >= 0.45) { reactGrow(f.e); reactFx.splice(i, 1); }
  }
  for (const e of enemies) if (e.grownP) for (const g of e.grownP) g.t += dt;
}
// touching a wall: it tears plates off (outer layer first) and throws you back; a bare ship dies
function updateWalls(dt) {
  const p = player;
  if (wallKick) { p.x = clamp(p.x + wallKick * dt, 10, W - 10); wallKick *= Math.exp(-dt * 9); if (Math.abs(wallKick) < 5) wallKick = 0; }
  if (!p.alive || state !== 'play' || p.enter > 0 || victory) return;
  const M = 4, eL = creepEdge(0, p.y), eR = creepEdge(1, p.y);
  const inL = p.x - M < eL, inR = p.x + M > W - eR;
  if (!inL && !inR) return;
  const side = inL && (!inR || eL >= eR) ? 0 : 1, dir = side ? -1 : 1;
  p.x = side ? Math.min(p.x, W - eR - M - 1) : Math.max(p.x, eL + M + 1);   // never inside the flesh
  if (wallCd > 0 || p.inv > 0) return;
  wallCd = WALL_CD; wallKick = dir * WALL_KNOCK;
  const n = graftCount();
  if (!n) { playerHit(); return; }
  let torn = 0;
  const filled = [];
  for (const ri of [2, 1, 0]) { const ks = []; for (let si = 0; si < RING_N[ri]; si++) if (rings[ri][si]) ks.push(si); ks.sort(() => Math.random() - 0.5); for (const si of ks) filled.push([ri, si]); }
  for (const [ri, si] of filled) {   // exactly WALL_TEAR plates: no crack spreading, unlike a thorn
    if (torn >= WALL_TEAR) break;
    const g = rings[ri][si]; if (!g) continue;
    const [x, y] = graftPos(g);
    spark(x, y, 4, '#ffd0d0', 140); spark(x, y, 3, '#ff5a6e', 90);
    if (g.fly <= 0) lpBreak(ri, si);
    rings[ri][si] = null; torn++;
  }
  impact('crack');
  const wx = side ? W - eR : eL;
  spark(wx, p.y, 12, '#ff5a6e', 160); spark(wx, p.y, 6, '#ffd0d0', 110);
  shake = Math.max(shake, 0.25);
  popup(p.x, p.y - 34, 'TORN -' + (n - graftCount()), '#ff8f8f');
  if (gate('wallTear', 150)) sfx.wallTear(p.x);
}
// the creep: one strip of flesh down each side edge, made of rows that scroll with the stage. Each row is a lump
// with a dark rim, a lit face toward the upper middle and a wet glint; deep creases sit between the lumps.
function drawCreep() {
  if (!reactOn()) return;
  const c = creepShow; if (c < 0.02) return;
  const off = creepOff(), ROW = CR_ROW, j0 = Math.floor((off - 60) / ROW), j1 = Math.ceil((off + H + 80) / ROW);
  const beat = creepLurch(), puff = creepGrow(), Y = creepY;
  for (const side of [0, 1]) {
    const sx = side ? W + 4 : -4, dir = side ? -1 : 1, seed = side * 977 + 31;
    const reach = j => creepReach(side, j);
    // the body: overlapping discs down the edge, so the outline is one mass with soft bulges
    for (const [col, k, add] of [[CR_OL, 1, 2.5], [CR_MID, 1, 0]]) {
      ctx.fillStyle = col;
      for (let j = j0; j <= j1; j++) { const rr = reach(j); if (rr < 1.2) continue; pxDisc(sx + dir * rr * 0.1, Y(j), rr * k + add + puff); }
    }
    // the scorch of a release: the inner face glows and smokes as it shrinks back
    if (creepBurn > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,150,60,' + (0.5 * creepBurn).toFixed(2) + ')';
      for (let j = j0; j <= j1; j++) { const rr = reach(j); if (rr < 2) continue; pxDisc(sx + dir * (rr * 1.1 - 2 + puff), Y(j), 3 + 3 * creepBurn); }
      ctx.globalCompositeOperation = 'source-over';
    }
    // lumps: some rows swell out of the mass with a lit face toward the screen's middle and up
    for (let j = j0; j <= j1; j++) {
      const h = hash(j * 11 + seed + 2), rr = reach(j); if (h < 0.55 || rr < 9) continue;
      const lr = rr * (0.32 + 0.3 * h) + beat * 0.5, lx = sx + dir * (rr - lr * 0.9 + puff), ly = Y(j) + (h - 0.75) * 10;
      ctx.fillStyle = CR_OL; pxDisc(lx, ly, lr + 1.4);
      ctx.fillStyle = CR_MID; pxDisc(lx, ly, lr);
      ctx.fillStyle = CR_CORE; pxDisc(lx + dir * lr * 0.2, ly - lr * 0.22, lr * 0.62);
      ctx.fillStyle = CR_HI; pxDisc(lx + dir * lr * 0.36, ly - lr * 0.4, lr * 0.24);
      if (h > 0.8) { ctx.fillStyle = CR_SHINE; pxDisc(lx + dir * lr * 0.45, ly - lr * 0.5, 0.7); }
    }
    // a vein winding down through the mass
    ctx.fillStyle = CR_CORE;
    for (let j = j0; j < j1; j++) { const r0 = reach(j), r1 = reach(j + 1); if (r0 < 14 || r1 < 14) continue; pxLine(sx + dir * r0 * (0.45 + 0.15 * Math.sin(j * 0.9)), Y(j), sx + dir * r1 * (0.45 + 0.15 * Math.sin(j * 0.9 + 0.9)), Y(j + 1), 1.2); }
    // creases: a dark notch where two lumps meet
    ctx.fillStyle = CR_OL;
    for (let j = j0; j <= j1; j++) {
      const r0 = reach(j), r1 = reach(j + 1); if (r0 < 10 || r1 < 10) continue;
      const m = Math.min(r0, r1), y = (Y(j) + Y(j + 1)) / 2;
      if (hash(j * 5 + seed) < 0.55) pxLine(sx + dir * m * 0.15, y, sx + dir * m * (0.55 + 0.25 * hash(j + seed)), y + 2, 1.2);
    }
    // tendrils reaching in from the swells, tapering to a curled tip, swaying
    for (let j = j0; j <= j1; j++) {
      const h = hash(j * 13 + seed + 5), R = reach(j);
      if (h < 0.78 || c < 0.2 || R < 14) continue;
      const y = Y(j), L = c * (22 + 40 * hash(j * 3 + seed)), ph = j * 1.7, curl = (hash(j + seed + 3) < 0.5 ? -1 : 1) * 1.6;
      const pts = [];
      let x0 = sx + dir * (R * 0.95 + puff), y0 = y, ang = (side ? Math.PI : 0) + (h - 0.89) * 2.2;
      for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([x0, y0]); ang += dir * curl * u * u * 0.32 + Math.sin(t * 1.4 + ph + u * 2) * 0.06; x0 += Math.cos(ang) * L / 8; y0 += Math.sin(ang) * L / 8; }
      for (let i = 1; i < pts.length; i++) { const w = 3.4 * (1 - i / 9) + 0.4; ctx.fillStyle = CR_OL; pxLine(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], w + 1.2); }
      for (let i = 1; i < pts.length - 1; i++) { const w = 3.4 * (1 - i / 9) + 0.4; ctx.fillStyle = CR_MID; pxLine(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], w * 0.55); }
      // sap running out along it on the beat
      const q = pts[Math.min(7, Math.floor(((t * 0.9 + h * 5) % 1) * 8))]; ctx.fillStyle = CR_HI; pxDisc(q[0], q[1], 0.9);
    }
    // a few cysts in the bigger swells, swelling on the beat
    for (let j = j0; j <= j1; j++) {
      const h = hash(j * 29 + seed + 11), R = reach(j);
      if (h < 0.84 || R < 22) continue;
      const x = sx + dir * (R * (0.3 + 0.25 * h) + puff * 0.6), y = Y(j), r = 2.2 + 3 * (h - 0.84) / 0.16 + beat * 0.9;
      ctx.fillStyle = CR_OL; pxDisc(x, y, r + 1.4); ctx.fillStyle = CR_CORE; pxDisc(x, y, r); ctx.fillStyle = CR_HI; pxDisc(x + dir * r * 0.25, y - r * 0.3, r * 0.5); ctx.fillStyle = CR_SHINE; pxDisc(x + dir * r * 0.4, y - r * 0.45, 0.6);
    }
  }
}
// plates an enemy grew from your misses: in your colours, on a pad of raw flesh tied to the hull, so they read
// as yours and stolen; a new one swells into place out of a pink flash
function reactDrawGrown(e) {
  if (!e.grownP || !lpArt()) return;
  const r = reactRad(e), lv = lpLevel();
  for (const g of e.grownP) {
    const s = Math.min(1, g.t / 0.3), ca = Math.cos(g.a), sa = Math.sin(g.a), x = e.x + ca * r, y = e.y + sa * r, sz = 0.5 + 0.5 * s;
    ctx.fillStyle = CR_OL; pxLine(e.x + ca * r * 0.55, e.y + sa * r * 0.55, x, y, 4);
    ctx.fillStyle = CR_CORE; pxLine(e.x + ca * r * 0.55, e.y + sa * r * 0.55, x, y, 2);
    ctx.fillStyle = CR_OL; pxDisc(x, y, 9 * sz); ctx.fillStyle = '#8e2236'; pxDisc(x, y, 7.6 * sz); ctx.fillStyle = '#c44a5e'; pxDisc(x - 2, y - 2, 3 * sz);
    lpDrawAt(g.p, lv, x, y, g.rot + Math.sin(t * 2 + g.a) * 0.08, 1.75 * sz);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,110,170,' + (0.08 + 0.06 * Math.sin(t * 5 + g.a) + 0.6 * (1 - s)).toFixed(2) + ')'; pxDisc(x, y, 12 * (1 - s) + 9);
    ctx.globalCompositeOperation = 'source-over';
  }
}
// the streaks: a missed seed's ghost running back up to the enemy it feeds
function drawReactFx() {
  ctx.globalCompositeOperation = 'lighter';
  for (const f of reactFx) {
    const u = f.t / 0.45, e = f.e;
    for (let k = 0; k < 6; k++) {
      const v = Math.max(0, u - k * 0.05), q = v * v * (3 - 2 * v);
      const x = f.x0 + (e.x - f.x0) * q + Math.sin(v * 9 + k) * 6 * (1 - v), y = f.y0 + (e.y - f.y0) * q;
      ctx.fillStyle = 'rgba(255,120,190,' + (0.55 - k * 0.08).toFixed(2) + ')'; pxDisc(x, y, 3.2 - k * 0.4);
      if (!k) { ctx.fillStyle = 'rgba(255,230,242,0.9)'; pxDisc(x, y, 1.2); }
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

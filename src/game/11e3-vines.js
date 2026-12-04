// ---------- creeping vines (Dec 1, Pat: one graft twist per stage; Stage 5's is the vine) ----------
// Root buds are barbed shots that graft themselves onto you whether you want them or not: pass within VINE_R of
// one and it latches into a slot as a vine plate. A vine plate never ripens, scores nothing, and drags at your
// ship (each one slows you). Left alone, every VINE_CREEP seconds a vine chokes a grown plate beside it. Release
// the layer it's on to cut it, or let a thorn crack it off. Stage 5 mixes buds into the mesh, the thicket and
// the crown of roots.
const VINE_R = 11, VINE_CREEP = 5, VINE_MAX = 8, VINE_SLOW = 0.06;
// Dec 3 (Pat): the latching shot is Stage 4's new threat now, as flukes out of the bile sea; Stage 5's Root keeps
// its own green buds. Same rules, two skins, so learning the fluke in Stage 4 is learning the vine in Stage 5.
const VINE_SKIN = {
  vine: { husk: '#163a1e', body: '#4cb85c', glow: 'rgba(90,200,110,0.45)', plate: '#5fd06e', line: '#2f6a3a', toast: 'VINE: IT SLOWS YOU. RELEASE TO CUT IT', tc: '#7ee08a' },
  fluke: { husk: '#26240c', body: '#a9b83c', glow: 'rgba(190,205,80,0.45)', plate: '#c6d24e', line: '#5e6226', toast: 'FLUKE: IT SLOWS YOU. RELEASE TO SHAKE IT OFF', tc: '#d8e070' },
};
const vineSkin = (o) => VINE_SKIN[(o && o.skin) || 'vine'] || VINE_SKIN.vine;
const vineTold = new Set();
function vineShot(x, y, a, spd, o) { const b = eshotX(x, y, a, spd, Object.assign({ vine: true }, o || null)); if (b) { b.look = 6; b.tint = 'cr'; b.r = 3.6; } return b; }
function vineCount() { let n = 0; for (const r of rings) for (const g of r) if (g && g.vine) n++; return n; }
function vineSlow() { return Math.max(0.6, 1 - VINE_SLOW * vineCount()); }
function vineLatch(b) {
  let g = vineCount() < VINE_MAX ? addGraft(b.x, b.y) : null;
  if (!g) {
    // no room: it chokes the nearest grown plate instead
    let bd = 1e9;
    for (const r of rings) for (const h of r) if (h && !h.vine && h.fly <= 0) { const [x, y] = graftPos(h), d = (x - b.x) ** 2 + (y - b.y) ** 2; if (d < bd) { bd = d; g = h; } }
    if (!g || vineCount() >= VINE_MAX) return true;
  }
  goalSlowed();
  g.vine = true; g.skin = b.skin || 'vine'; g.age = 0; g.vt = VINE_CREEP; g.beat = false; g.scorch = 0;
  const K = vineSkin(g);
  spark(b.x, b.y, 4, K.plate, 70);
  if (gate('vine', 90)) { tone(70, 0.2, 'sawtooth', 0.05); tone(46, 0.26, 'square', 0.035); }
  if (!vineTold.has(g.skin)) { vineTold.add(g.skin); showToast(K.toast, K.tc); }
  return true;
}
function updateVines(dt) {
  for (let ri = 0; ri < 3; ri++) for (let si = 0; si < RING_N[ri]; si++) {
    const g = rings[ri][si]; if (!g || !g.vine) continue;
    g.age = 0;
    if (g.fly > 0 || (g.vt -= dt) > 0) continue;
    g.vt = VINE_CREEP;
    if (vineCount() >= VINE_MAX) continue;
    // the vine creeps: it chokes a grown plate beside it in its own layer
    const n = RING_N[ri];
    for (const sj of [(si + 1) % n, (si + n - 1) % n]) {
      const h = rings[ri][sj];
      if (h && !h.vine && h.fly <= 0) { h.vine = true; h.skin = g.skin; h.age = 0; h.vt = VINE_CREEP; h.scorch = 0; const [x, y] = graftPos(h); spark(x, y, 3, vineSkin(g).plate, 60); if (gate('vineCreep', 150)) tone(58, 0.18, 'sawtooth', 0.035); break; }
    }
  }
}
function drawVines() {
  if (!player.alive) return;
  for (const r of rings) for (const g of r) if (g && g.vine) {
    const [x, y] = graftPos(g), K = vineSkin(g);
    if (g.skin === 'fluke') {
      // a latched fluke: its sucker clamped on the plate, its body and tail trailing out away from the hull
      let dx = player.x - x, dy = player.y - y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      glowDot(x, y, 7, K.glow);
      drawFlukeShot({ x: x - dx * 3.2, y: y - dy * 3.2, vx: dx, vy: dy, p0: g.p0 ?? (g.p0 = Math.random() * 8) }, K);
      continue;
    }
    if (PIX) { ctx.globalAlpha = 0.7; ctx.fillStyle = K.line; pxLine(player.x, player.y, x, y, 1.2); ctx.globalAlpha = 1; }
    glowDot(x, y, 8, K.glow);
    ctx.fillStyle = K.husk; ctx.beginPath(); ctx.arc(x, y, 4.2, 0, TAU); ctx.fill();
    ctx.fillStyle = K.plate; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff5a7a'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
  }
}
// a root pod: a five-sided prism, rooted dark, that hangs and throws one crafted vine pattern
function rootPod(x, ty, fire, o) {
  o = o || {};
  return spawn({ type: 'prism', x, y: -24, x0: x, ty, hp: o.hp || 26, score: 900, life: o.life || 6.5, sides: 5, spin: 0, boxes: [[0, 0, 12]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 0.6;
      if (e.t < e.life) e.y += (e.ty - e.y) * Math.min(1, dt * 1.6);
      else { e.y -= 90 * dt; if (e.y < -50) e.gone = true; return; }
      e.dmgK = e.t < (o.hot || 5.2) ? 0.15 : 1;
      if (e.t > 1) { e.ft = (e.ft || 0) + dt; fire(e, dt); }
    },
    draw(e) { glowDot(e.x, e.y, 15, 'rgba(90,200,110,0.35)'); drawPrism(e); } });
}
// the mesh: seeds turning one way, root buds turning the other, crossing into a lattice you weave through
function vineMesh(x, ty) {
  return rootPod(x, ty, (e, dt) => {
    if (e.ft > 4 || (e.rt = (e.rt ?? 0) - dt) > 0) return;
    e.rt = 0.5;
    const off = e.ft * 0.4;
    for (let i = 0; i < 8; i++) {
      eshotX(e.x, e.y + 6, off + i * TAU / 8, 78, { av: 0.5, avT: 3 });
      if (i % 2 === 0) vineShot(e.x, e.y + 6, off + (i + 0.5) * TAU / 8, 70, { av: -0.5, avT: 3 });
    }
  });
}
// the thicket: buds curl in from both top corners in slow arcs, closing a V while seeds rain down its middle
function vineThicket() {
  for (let k = 0; k < 7; k++) later(k * 0.42, () => {
    vineShot(-6, 40 + k * 18, 0.35, 86, { av: 0.32, avT: 2.6 });
    vineShot(W + 6, 40 + k * 18, Math.PI - 0.35, 86, { av: -0.32, avT: 2.6 });
    for (let j = 0; j < 3; j++) eshotX(130 + j * 50 + (k % 2) * 25, -8, Math.PI / 2, 96, null);
  });
}
// the crown of roots: a pod throws rings of seeds with a crown of buds riding on every other one
function vineCrown(x, ty) {
  return rootPod(x, ty, (e) => {
    const k = Math.floor(e.ft / 0.9); if (k > 4 || k === e.ck) return;
    e.ck = k; const off = aim(e.x, e.y) + k * 0.21;
    ringX(e.x, e.y + 6, 18, 74, off, null);
    if (k % 2 === 0) for (let i = 0; i < 6; i++) vineShot(e.x, e.y + 6, off + (i + 0.5) * TAU / 6, 62);
  }, { life: 6.2 });
}
// a root bud drawn: the barbed bud in a green husk, so it never reads as a red thorn
function drawVineShot(b) {
  const K = vineSkin(b);
  if (b.skin === 'fluke') { drawFlukeShot(b, K); return; }
  ctx.fillStyle = K.husk; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 3.2, 0, TAU); ctx.fill();
  ctx.fillStyle = K.body; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 1.6, 0, TAU); ctx.fill();
  const ph = Math.floor(t * 10 + (b.p0 ?? (b.p0 = Math.random() * 8))) & 1, sp = SPR['pb_cr_vine' + dir16(b.vx, b.vy) + '_' + ph];
  if (sp) pixDraw(sp.im, b.x, b.y); else { ctx.fillStyle = '#ff5a7a'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 0.6, 0, TAU); ctx.fill(); }
}

// a fluke: a flat bile-green leaf of a worm, a round sucker mouth at the front ringed in red, a second sucker on its
// belly, and a tail that whips side to side as it swims
function drawFlukeShot(b, K) {
  const sp = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp, nx = -uy, ny = ux;
  const w = Math.sin(t * 14 + (b.p0 ?? (b.p0 = Math.random() * 8))) * 1.6;
  const seg = [[2.6, 0, 3.4], [0, 0.3, 3.8], [-2.8, 0.8, 3.2], [-5.2, 1.5, 2.3], [-7.0, 2.2, 1.4]];
  ctx.fillStyle = K.husk;
  for (const [f, s, r] of seg) { ctx.beginPath(); ctx.arc(b.x + ux * f + nx * w * s, b.y + uy * f + ny * w * s, r + 1.3, 0, TAU); ctx.fill(); }
  ctx.fillStyle = K.body;
  for (const [f, s, r] of seg) { ctx.beginPath(); ctx.arc(b.x + ux * f + nx * w * s, b.y + uy * f + ny * w * s, r, 0, TAU); ctx.fill(); }
  // the belly sucker
  { const cx = b.x - ux * 1.0 + nx * w * 0.5, cy = b.y - uy * 1.0 + ny * w * 0.5; ctx.fillStyle = K.husk; ctx.beginPath(); ctx.arc(cx, cy, 1.4, 0, TAU); ctx.fill(); ctx.fillStyle = '#c0404e'; ctx.beginPath(); ctx.arc(cx, cy, 0.7, 0, TAU); ctx.fill(); }
  // the sucker: a dark mouth with a red rim, opening and closing
  const mx = b.x + ux * 3.6, my = b.y + uy * 3.6, mo = 1.3 + 0.5 * Math.sin(t * 9 + b.p0);
  ctx.fillStyle = '#e0405a'; ctx.beginPath(); ctx.arc(mx, my, mo + 0.9, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1a0408'; ctx.beginPath(); ctx.arc(mx, my, mo, 0, TAU); ctx.fill();
}
// flukes swim up out of the bile at both edges and curl in toward the middle on the current, a pair at a time,
// with a slow rain of seeds down the lane they leave open
function flukeDrift(n, o) {
  o = o || {};
  for (let k = 0; k < n; k++) later(k * 0.5, () => {
    const y = 60 + k * 22;
    vineShot(-8, y, 0.3, 74, { av: 0.34, avT: 2.8, skin: 'fluke' });
    vineShot(W + 8, y, Math.PI - 0.3, 74, { av: -0.34, avT: 2.8, skin: 'fluke' });
    if (o.seeds !== false && k % 2 === 0) for (let j = 0; j < 2; j++) eshotX(150 + j * 60 + ((k >> 1) % 2) * 30 - 15, -8, Math.PI / 2, 92, null);
  });
}

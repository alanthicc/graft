// ---------- scorch shots (Dec 1, Pat: one graft twist per stage; Stage 3's is scorch) ----------
// A scorch shot is white-hot. It can't be grafted, a plate it touches catches fire (Dec 4, Pat), and brushing one
// past the bare core sets the nearest grown plate burning: the
// plate glows hotter for SCORCH_T seconds, then burns off. Release your shell before then and every burning
// plate scores double, so a brush is a dare to cash out. Stage 3 mixes them into crafted patterns with seeds:
// the ember rose, the cinder curtain and the sunspot.
const SCORCH_T = 3, SCORCH_R = 4.4;
let scorchTold = false;
function scorchShot(x, y, a, spd, o) { const b = eshotX(x, y, a, spd, Object.assign({ scorch: true }, o || null)); if (b) { b.r = SCORCH_R; b.tint = ''; } return b; }
// a scorch shot struck this plate: it catches fire (one already burning just takes the shot)
function scorchPlate(ri, si, b) {
  const g = rings[ri][si];
  spark(b.x, b.y, 3, '#fff2d0', 70);
  if (!(g.scorch > 0)) scorchLight(g);
}
function scorchLight(best) {
  best.scorch = SCORCH_T;
  const [x, y] = graftPos(best); spark(x, y, 4, '#ffb347', 90);
  if (gate('scorch', 120)) { tone(150, 0.16, 'sawtooth', 0.045); tone(95, 0.22, 'square', 0.03); }
  if (!scorchTold) { scorchTold = true; showToast('PLATE BURNING: RELEASE FOR DOUBLE OR LOSE IT', '#ffb347'); }
}
function scorchBrush(b) {
  let best = null, bd = 1e9;
  for (const r of rings) for (const g of r) if (g && g.fly <= 0 && !g.scorch) { const [x, y] = graftPos(g), d = (x - b.x) ** 2 + (y - b.y) ** 2; if (d < bd) { bd = d; best = g; } }
  spark(b.x, b.y, 3, '#fff2d0', 70);
  if (best) scorchLight(best);
}
// Dec 12 (Pat, 11:43 AM): Stage 3's lasers heat plates like heat shots. Ride a beam's edge (inside SAP_BAND of
// its core) and every HEAT_EVERY seconds your nearest plate not yet burning catches fire, as a brushed heat shot
// does. Nothing is grafted from it.
const HEAT_EVERY = 0.6;
function heatSkim(h, x0, y0, x1, y1, dt) {
  const p = player;
  h.skim = 0;
  if (!p.alive || state !== 'play' || victory || p.enter > 0) return;
  const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1, u = clamp(((p.x - x0) * dx + (p.y - y0) * dy) / L, 0, 1);
  if (u <= 0 || u >= 1) return;
  const nx = x0 + dx * u, ny = y0 + dy * u;
  if (Math.hypot(p.x - nx, p.y - ny) > h.w + SAP_BAND) return;
  h.skim = 1; h.skX = nx; h.skY = ny;
  if ((h.heatT = (h.heatT ?? 0.15) - dt) > 0) return;
  h.heatT = HEAT_EVERY;
  scorchBrush({ x: nx, y: ny }); grazeFlash = 1;
}
function updateScorch(dt) {
  for (let ri = 0; ri < 3; ri++) for (let si = 0; si < RING_N[ri]; si++) {
    const g = rings[ri][si]; if (!g || !g.scorch) continue;
    if ((g.scorch -= dt) > 0) continue;
    // burnt off: a puff of embers where the plate was
    const [x, y] = graftPos(g);
    spark(x, y, 5, '#ffb347', 110); spark(x, y, 3, '#fff2d0', 60);
    parts.push({ x, y, vx: 0, vy: 0, life: 0.16, max: 0.16, size: 10, kind: 'muzzle', color: '#ffcf7a' });
    lpBreak(ri, si); rings[ri][si] = null;
    if (gate('scorchOff', 80)) { sfx.armor(x); }
  }
}
function scorchCount(list) { let n = 0; for (const g of list) if (g.scorch > 0) n++; return n; }
function drawScorch() {
  if (!player.alive) return;
  for (const r of rings) for (const g of r) if (g && g.scorch > 0) {
    const [x, y] = graftPos(g), k = 1 - g.scorch / SCORCH_T, fl = 0.5 + 0.5 * Math.sin(t * (10 + 30 * k));
    glowDot(x, y, 6 + 5 * k, 'rgba(255,' + Math.round(210 - 120 * k) + ',70,' + (0.45 + 0.4 * fl).toFixed(2) + ')');
    ctx.fillStyle = k > 0.7 && fl > 0.5 ? '#ffffff' : '#ffe2a0'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
  }
}
// a scorch shot drawn: a white-hot core in an orange corona, flickering on its own phase.
// (Dec 12, Pat: the v2 four-pointed star is reverted; it's round again everywhere)
// even in peripheral vision, even by a colour-blind player. The mechanic is untouched.
function drawScorchShot(b) {
  const fl = Math.floor(t * 14 + (b.p0 ?? (b.p0 = Math.random() * 8))) & 1;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,120,30,0.5)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 2.6 + fl, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ffd890'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 1.6, 0, TAU); ctx.fill();
}
// a kiln moth: a moth glowing white-hot that hangs and throws one crafted scorch pattern
function kiln(x, ty, fire, o) {
  o = o || {};
  return spawn({ type: 'moth', x, y: -24, x0: x, ty, hp: o.hp || 26, score: 800, life: o.life || 6.5, kiln: true, boxes: [[0, 0, 12], [-17, -5, 9], [17, -5, 9]],
    update(e, dt) {
      e.t += dt;
      if (e.t < e.life) e.y += (e.ty - e.y) * Math.min(1, dt * 1.6);
      else { e.y -= 90 * dt; if (e.y < -50) e.gone = true; return; }
      if (e.t > 1 && !e.lit) { e.lit = true; e.ft = 0; }
      if (e.lit) { e.ft += dt; fire(e, dt); }
      // white-hot while it throws its pattern: your guns barely mark it until it cools
      e.dmgK = e.t < (o.hot || 5.2) ? 0.15 : 1;
    },
    draw(e) { drawMoth(e); glowDot(e.x, e.y + 4, 10 + (e.lit ? 3 * Math.sin(e.t * 9) : 0), 'rgba(255,226,170,0.5)'); } });
}
// the ember rose: six spinning arms, seeds and white-hot shots in turn. Graze the pink arms, keep off the white
function emberRose(x, ty, dir) {
  dir = dir || 1;
  return kiln(x, ty, (e, dt) => {
    if (e.ft > 4.2 || (e.rt = (e.rt ?? 0) - dt) > 0) return;
    e.rt = 0.13;
    const a0 = e.ft * 1.05 * dir;
    for (let i = 0; i < 6; i++) { const a = a0 + i * TAU / 6; if (i % 2) scorchShot(e.x, e.y + 6, a, 88); else eshotX(e.x, e.y + 6, a, 96, null); }
  });
}
// the cinder curtain: rows of seeds fall with a gap near you, a white-hot shot standing at each side of it, so you
// thread the middle of the gap and graze the seeds out past the embers
function cinderCurtain(rows) {
  rows = rows || 5;
  for (let r = 0; r < rows; r++) later(r * 0.8, () => {
    const gx = clamp(player.x + (r % 2 ? 26 : -26), 50, W - 50), half = 28, off = (r % 2) * 13;
    for (let x = 10 + off; x <= W - 10; x += 26) if (Math.abs(x - gx) > half + 6) eshotX(x, -8, Math.PI / 2, 92, null);
    scorchShot(gx - half, -8, Math.PI / 2, 92); scorchShot(gx + half, -8, Math.PI / 2, 92);
  });
}
// the sunspot: a slow ring of white-hot shots, with a faster ring of seeds thrown out through its gaps, three
// times, each turned half a step
function sunspot(x, ty) {
  return kiln(x, ty, (e) => {
    const k = Math.floor(e.ft / 1.25); if (k > 2 || k === e.sk) return;
    e.sk = k; const off = aim(e.x, e.y) + k * Math.PI / 10;
    for (let i = 0; i < 10; i++) scorchShot(e.x, e.y + 6, off + i * TAU / 10, 52);
    for (let i = 0; i < 20; i++) eshotX(e.x, e.y + 6, off + (i + 0.5) * TAU / 20, 84, null);
  }, { life: 5.6 });
}

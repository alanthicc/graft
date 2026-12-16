// ---------- bio Stage 2: new shot kinds (Dec 14) ----------
// Pat on the end boss: "The bullet patterns overall are easily dodged and mild. Lets mix in new shapes and size attacks
// to the rice and seeds and thorns". Colour rules hold: pink grafts, red never does. Sizes run rice < seed < orb < spore.
//  spore:   a big slow pink pod under a wine crust (look 10, art pb_spore, about 1.4x an orb) that bursts into a rice ring
//           with a seed ring half a step inside it, at a set time. Dec 12 Pat cut the huge pods ("like beach balls"),
//           so it stays one size up from the orb, no bigger.
//  spear:   a line of red thorns flying as one, so it reads as a spear you step round, not a dot you thread.
//  ribbon:  pink rice poured from one point on a weaving heading, so the stream draws a moving S-curve.
//  cluster: a fist of seeds round an orb that travels as one lump, then opens into a flower.
const bioLive = (h) => !h || (!h.dead && !h.dying && !h.gone);
function bioSpore(x, y, a, spd, popT, n, rs, host) {
  const b = eshotX(x, y, a, spd, { look: 10, pop: popT, onPop(b) {
    // the burst is the spore's own: it pops even if its host bay died first (no silent vanish)
    const off = rand(0, TAU), m = n || 14, s = rs || 96;
    for (let i = 0; i < m; i++) eshotX(b.x, b.y, off + i * TAU / m, s, { look: 1 });
    for (let i = 0; i < m / 2; i++) eshotX(b.x, b.y, off + (i + 0.5) * TAU / (m / 2), s * 0.62, { look: 0 });
    spark(b.x, b.y, 8, '#ff9cc8', 120); tone(180, 0.18, 'square', 0.035, 0.5);
  } });
  if (b) b.r = 7;
  return b;
}
function bioSpear(x, y, a, spd, n, gap) {
  if (!thornsOn()) return;
  const k = n || 5, g = gap || 6, ca = Math.cos(a), sa = Math.sin(a);
  for (let i = 0; i < k; i++) eshotX(x - ca * g * i, y - sa * g * i, a, spd, null, true);
}
// BONE LANCE (#3): one long red quill instead of five reticle darts. Segment hitbox in updateEnemyBullets.
function bioLance(x, y, a) {
  if (!thornsOn()) return null;
  const b = eshotX(x, y, a, 440, { lance: true, ang: a }, true);
  if (b) { b.r = 4; b.lance = true; }   // Q6: heavier Stinger hitbox
  tone(82, 0.22, 'square', 0.07, 0.45);   // thunk
  return b;
}
function lanceDist2(b, x, y) {
  const sp = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp;
  const u = clamp((x - b.x) * ux + (y - b.y) * uy, -20, 20);
  const dx = x - (b.x + ux * u), dy = y - (b.y + uy * u);
  return dx * dx + dy * dy;
}
// a ribbon: n rice from (x, y) one every dt seconds, each weaving the same way, so the stream is one moving curve
function bioRibbon(host, ox, oy, a, spd, n, dt, amp, f) {
  for (let i = 0; i < n; i++) later(i * dt, () => {
    if (!bioLive(host)) return;
    const x = host ? host.x + ox : ox, y = host ? host.y + oy : oy;
    eshotX(x, y, a, spd, { look: 1, wv: amp, wf: f });
  });
}
// a cluster: n seeds packed round an orb, all on one heading; at openT the seeds fan out from the centre (a flower)
// while the orb carries on
function bioCluster(x, y, a, spd, n, openT, outS) {
  const m = n || 8;
  for (let i = 0; i < m; i++) {
    const q = i * TAU / m;
    eshotX(x + Math.cos(q) * 6, y + Math.sin(q) * 6, a, spd, { look: 0, goT: openT, goA: q + 0.18, goAcc: 140, goMax: outS || 120 });
  }
  eshotX(x, y, a, spd, { look: 2 });
}
// Dec 14 Pat "All": reticle / eggs / curtain per spec (issue #5). Pink grafts, red never, core contact kills.
// EGG: pink orb, pop 1.4s, fixed 5-rice fan at launch angle +-0.5 steps (learnable, unlike spore's random ring).
// Cracks drawn last 0.4s along hatch angles (19-draw-shots, b.cracks). No multiplier.
function bioEgg(x, y, a, spd) {
  const cracks = [-1, -0.5, 0, 0.5, 1].map(k => a + k * 0.5);
  const b = eshotX(x, y, a, spd || 64, { look: 2, pop: 1.4, cracks, onPop(b) {
    for (const ca of b.cracks) eshotX(b.x, b.y, ca, 112, { look: 1 });
    spark(b.x, b.y, 6, '#ff9cc8', 90); tone(320, 0.12, 'square', 0.03, 160);
  } });
  if (b) b.r = 6;
  return b;
}
// ECHO (Dec 14 Pat pick, issue #5 Claude #6): pink fan fires real; hollow ghost copies travel the same lanes
// 0.8s behind (spawned behind the muzzle, outline only: b.ghost = no hitbox, no graze), pop solid at 1.1s with
// spark+tick, then normal pink seeds with their own graze flag. Dodge/graze each lane twice.
function bioEchoFan(host, x, y, a, spd, n, spread) {
  const m = n || 5, sp = spread || 0.16, v = spd || 96;
  for (let i = 0; i < m; i++) {
    const aa = a + (i - (m - 1) / 2) * sp;
    eshotX(x, y, aa, v, { look: 0 });
    const g = eshotX(x - Math.cos(aa) * v * 0.8, y - Math.sin(aa) * v * 0.8, aa, v, { look: 0, ghost: true, echo: true, echoT: 1.1, popTone: i === 0 });
    if (g) g.r = 4;
  }
  tone(520, 0.14, 'sine', 0.03, 1.5);
}
// RETICLE: boss paints Wren. TRACK 1.0s dashed, turn cap 1.6 rad/s; FREEZE 0.35s solid+tick; FIRE bioSpear 420/5/6.
// Line never a hitbox. Start angle from boss pose (down), not player. State on host e.ret; origin fn returns [x,y].
function bioReticleTick(e, dt, origin, period) {
  if (!thornsOn() || e.dead || e.dying) { e.ret = null; return; }
  const r = e.ret || (e.ret = { st: 'wait', t: period || 5.5, a: Math.PI / 2 });
  r.t -= dt;
  const [ox, oy] = origin(); r.ox = ox; r.oy = oy;
  if (r.st === 'wait') { if (r.t <= 0) { r.st = 'track'; r.t = 1.0; r.a = Math.PI / 2; } return; }
  if (r.st === 'track') {
    let d = aim(ox, oy) - r.a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    r.a += clamp(d, -1.6 * dt, 1.6 * dt);
    if (r.t <= 0) { r.st = 'freeze'; r.t = 0.35; tone(880, 0.07, 'square', 0.045); }
    return;
  }
  if (r.t <= 0) { bioLance(ox, oy, r.a); r.st = 'wait'; r.t = period || 5.5; }
}
function bioReticleDraw(e) {
  const r = e.ret; if (!r || r.st === 'wait') return;
  const L = 520, ex = r.ox + Math.cos(r.a) * L, ey = r.oy + Math.sin(r.a) * L;
  ctx.save();
  if (r.st === 'track') { ctx.globalAlpha = 0.55; ctx.strokeStyle = '#ff2a3c'; ctx.lineWidth = 1; ctx.setLineDash([7, 6]); }
  else { ctx.globalAlpha = Math.floor(t * 24) % 2 ? 0.95 : 0.45; ctx.strokeStyle = '#ff2a3c'; ctx.lineWidth = 2; }
  ctx.beginPath(); ctx.moveTo(r.ox, r.oy); ctx.lineTo(ex, ey); ctx.stroke();
  if (r.st === 'freeze') { ctx.strokeStyle = '#ffd0d4'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(r.ox, r.oy); ctx.lineTo(ex, ey); ctx.stroke(); }
  ctx.restore();
  glowDot(r.ox, r.oy, r.st === 'freeze' ? 9 : 6, 'rgba(255,42,60,0.75)');
}
// CURTAIN: pink seed rows, fixed centre gap breathing gMin>=34..gMax, beat speeds per stripped part cap 1.6x.
// Returns gap width so caller can sync petals to same sine. Row every 0.55s, step 26 (graze-farm guard).
function bioCurtainTick(e, dt, y, stripped) {
  const c = e.curt || (e.curt = { beat: 0, row: 0 });
  const rate = Math.min(1.6, 1 + 0.3 * (stripped || 0));
  c.beat += dt * rate * 1.5; c.row -= dt;
  const gap = 34 + (112 - 34) * (0.5 + 0.5 * Math.sin(c.beat));
  if (c.row <= 0) {
    c.row = 0.55;
    for (let x = 18; x <= W - 18; x += 26) { if (Math.abs(x - 180) < gap / 2) continue; eshotX(x, y, Math.PI / 2, 74, { look: 0 }); }
    tone(96, 0.3, 'sine', 0.035, 0.67);
  }
  return gap;
}

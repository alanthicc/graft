// ---------- bullet patterns ----------
// Nothing here aims at random. A volley either lines up on you (gapOn puts you in the middle of a gap, so the
// shape opens around you), or turns a set step from the same enemy's last volley (turnBy), so a turret's rings
// visibly rotate. The same enemy does the same thing at the same moment every run, so patterns can be learned.
function gapOn(x, y, n) { return aim(x, y) + Math.PI / n; }
function turnBy(e, step) { e.vr = (e.vr ?? Math.PI / 2) + step; return e.vr; }
// Shots can bend (av, rad/s), speed up or slow down (acc, held between minS and maxS), weave (wv, wf), and stop
// to re-aim at you (stop: seconds until they turn, goS: the speed they leave at). Patterns are built from these so
// they read as shapes: rods, lattices, petals, walls with a gap, coiling arms. The gaps are where you graft.
function eshotX(x, y, a, spd, o, thorn) {
  eshot(x, y, a, spd, thorn);
  const b = eBullets[eBullets.length - 1];
  if (b && o) { Object.assign(b, o); b.mv = true; b.ang = a; b.age = o.age || 0; if (o.stop && !thorn) b.look = 2; }
  return b;
}
function bulletMove(b, dt) {
  b.age += dt;
  // v64, Stage 4's heart patterns (11d5): a caged seed rides its ring; a leaflet seed is flung out from the wall and
  // brakes while the blood carries it down
  if (b.cage) { cageMove(b); return; }
  // Dec 2, Stage 5's geometry (11e4): a held seed keeps its place in a figure that moves, turns and grows as one
  if (b.hold) { holdMove(b, dt); return; }
  if (b.lv) {
    const f = Math.exp(-b.dec * dt); b.lv[0] *= f; b.lv[1] *= f;
    b.vx = b.lv[0]; b.vy = b.lv[1] + b.drift; b.ang = Math.atan2(b.vy, b.vx); return;
  }
  // v49, the feeding ring: a seed circling its host, drawn slowly inward, until its release time (or the host's death)
  // throws it off along the turn
  if (b.orb) {
    const o = b.orb, h = o.h;
    if (h && !h.dead && !h.gone) { o.cx = h.x; o.cy = h.y; }
    o.ang += o.w * dt; o.r = Math.max(14, o.r - 26 * dt);
    b.x = o.cx + Math.cos(o.ang) * o.r; b.y = o.cy + Math.sin(o.ang) * o.r; b.vx = b.vy = 0; b.ang = o.ang + Math.PI / 2;
    if (b.age >= o.rel || !h || h.dead || h.gone) {
      const a = o.ang + o.out * Math.sign(o.w), sp = o.os * MODE.bspd * heatSpd();
      b.orb = null; b.ang = a; b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
    }
    return;
  }
  // v54, the corkscrew: a seed running out along a heading (hx.a) while it twists round that line, its offset
  // growing over the first few dozen pixels; two strands half a turn apart wrap round each other like a vine
  if (b.hx) {
    const h = b.hx; h.d += h.sp * dt;
    const amp = Math.min(13, h.d * 0.3), o = Math.sin(h.d / 15 + h.ph) * amp, ca = Math.cos(h.a), sa = Math.sin(h.a);
    b.x = h.ox + ca * h.d - sa * o; b.y = h.oy + sa * h.d + ca * o; b.vx = b.vy = 0; b.ang = h.a;
    return;
  }
  // v49, the gravity well: a seed bends toward the Nautilus that is pulling, and is swallowed if it falls in
  if (b.wellE) {
    const w = b.wellE;
    if (w.dead || w.gone || !w.welling) b.wellE = null;
    else {
      const dx = w.x - b.x, dy = w.y + (w.bob || 0) - b.y, d = Math.hypot(dx, dy) || 1, g = 95 * dt;
      if (d < 13 && b.age > 0.7) { b.life = 0; w.gulp = 0.15; sfx.nautGulp(w.x); return; }
      b.vx += dx / d * g; b.vy += dy / d * g;
      const sp = Math.hypot(b.vx, b.vy), cap = 220 * MODE.bspd;
      if (sp > cap) { b.vx *= cap / sp; b.vy *= cap / sp; }
    }
  }
  let sp = Math.hypot(b.vx, b.vy), a = sp > 0.01 ? Math.atan2(b.vy, b.vx) : b.ang;
  // v64: a seed on the heartbeat lurches on the lub and the dub and hangs between; a vessel seed forks as it ages
  if (b.pulse) { sp = b.pulse * pulseK(heartPh()); a = b.ang; }
  if (b.fork && b.age >= b.fork * 0.8) a = forkSeed(b, a, sp);
  if (b.zz) { b.zt -= dt; if (b.zt <= 0) { b.zt += b.zz; b.zs = -b.zs; } a = b.zb + b.zs * b.za; }
  if (b.av && b.age < (b.avT || 99)) a += b.av * dt;
  if (b.wv) a += Math.cos(b.age * b.wf) * b.wv * dt;
  // v54, the bloom: a seed that braked to a halt sets off again at goT, on heading goA, speeding up to goMax
  if (b.goT && b.age >= b.goT) { b.goT = 0; a = b.goA; b.acc = b.goAcc; b.minS = 0; b.maxS = b.goMax; }
  if (b.acc) sp = clamp(sp + b.acc * dt, b.minS || 0, b.maxS || 420);
  if (b.stop && b.age >= b.stop) {
    a = aim(b.x, b.y); sp = b.goS * MODE.bspd * heatSpd(); b.stop = 0; b.av = 0; b.acc = 0;
    if (Math.random() < 0.3) parts.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 0.12, max: 0.12, size: 5, kind: 'muzzle', color: '#ffe0f0' });
  }
  b.ang = a; b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
  // v35: gy pulls a shot down the screen (units/s^2), so a clot thrown upward arcs over and falls
  if (b.gy) { b.vy = Math.min(b.vy + b.gy * dt, b.maxS || 260); b.ang = Math.atan2(b.vy, b.vx); }
  // v35: a shell given pop (seconds) and onPop bursts where it is when the time runs out
  if (b.pop && b.age >= b.pop) { b.pop = 0; b.life = 0; if (b.onPop) { const was = tintNow; tintNow = b.tint || ''; b.onPop(b); tintNow = was; } }
}
// a rod: n shots on one heading at spread-out speeds, so they fly as a line
function rod(x, y, a, n, s0, s1, thorn, o) { for (let i = 0; i < n; i++) eshotX(x, y, a, s0 + (s1 - s0) * i / Math.max(1, n - 1), o || null, thorn); }
// a fan of rods
function rodFan(x, y, c, k, spread, n, s0, s1) { for (let j = 0; j < k; j++) rod(x, y, c + (j - (k - 1) / 2) * spread, n, s0, s1); }
// a ring, optionally bending
function ringX(x, y, n, spd, off, o) { for (let i = 0; i < n; i++) eshotX(x, y, off + i * TAU / n, spd, o || null); }
// a lattice: half the ring turns one way, half the other, so two counter-turning spirals cross into a mesh
function lattice(x, y, n, spd, off, av, thorn) {
  const h = Math.max(1, Math.round(n / 2));
  for (let i = 0; i < h; i++) { eshotX(x, y, off + i * TAU / h, spd, { av, avT: 3 }, thorn); eshotX(x, y, off + (i + 0.5) * TAU / h, spd, { av: -av, avT: 3 }, thorn); }
}
// petals: pairs that peel apart and curl back in
function petals(x, y, n, spd, off) {
  for (let i = 0; i < n; i++) { const a = off + i * TAU / n; eshotX(x, y, a - 0.12, spd, { av: 0.9, avT: 1.2 }); eshotX(x, y, a + 0.12, spd, { av: -0.9, avT: 1.2 }); }
}
// a burst that slows to a halt, hangs, then every shot turns on you at once
function stopAim(x, y, n, spd, off, wait, goS) { for (let i = 0; i < n; i++) eshotX(x, y, off + i * TAU / n, spd, { acc: -spd / (wait * 0.7), minS: 0, stop: wait, goS }); }
// a wall across the screen, falling, with a gap just to the middle side of where you are now
function gapWall(y, spd, gapW) {
  const gx = clamp(player.x + (player.x < W / 2 ? 28 : -28), 40, W - 40);
  for (let x = 14; x <= W - 14; x += 17) if (Math.abs(x - gx) > gapW / 2) eshotX(x, y, Math.PI / 2, spd, { acc: 18, maxS: spd * 1.6 });
}
// a weaving stream
function weave(x, y, a, spd, amp, f, ph) { eshotX(x, y, a, spd, { wv: amp, wf: f, age: ph || 0 }); }

// ---------- geometric shapes (v28) ----------
// Each of these launches every shot from one point, but at the speed that keeps the whole volley on the
// outline of a shape as it grows: a polygon, a star, a rose. So it flies out as a widening figure with clear
// gaps between its points, which is what you thread.
// thorn may be a test on each shot's index (Dec 2, seeds and thorns: red corners and points), so one figure can
// be pink along its edges and red at its tips
function shapeShot(x, y, pts, spd, o, thorn) { pts.forEach(([a, r], i) => { const th = typeof thorn === 'function' ? thorn(i) && thornsOn() : thorn; eshotX(x, y, a, spd * r, th ? null : o || null, th); }); }
// the shot indices of a polyPts figure that sit on its corners (every corner, or with inner set only the outer points)
const atCorner = (per, inner) => i => i % (inner ? 2 * Math.max(1, Math.round(per / 2)) : per) === 0;
// the outline of a regular polygon with n sides and `per` shots to a side, turned by rot
function polyPts(n, per, rot, inner) {
  const vs = [], out = [];
  const m = inner ? n * 2 : n;
  for (let k = 0; k < m; k++) { const a = rot + k * TAU / m, r = inner && k % 2 ? inner : 1; vs.push([Math.cos(a) * r, Math.sin(a) * r]); }
  for (let k = 0; k < m; k++) {
    const A = vs[k], B = vs[(k + 1) % m], q = inner ? Math.max(1, Math.round(per / 2)) : per;
    for (let i = 0; i < q; i++) { const u = i / q, px = A[0] + (B[0] - A[0]) * u, py = A[1] + (B[1] - A[1]) * u; out.push([Math.atan2(py, px), Math.hypot(px, py)]); }
  }
  return out;
}
function polyRing(x, y, n, per, spd, rot, o, thorn) { shapeShot(x, y, polyPts(n, per, rot), spd, o, thorn); }
function starRing(x, y, n, per, spd, rot, inner, o, thorn) { shapeShot(x, y, polyPts(n, per, rot, inner || 0.45), spd, o, thorn); }
// a rose: k petals of shots, r = |cos(k a / 2)|, never quite to the centre so each petal reads
function roseRing(x, y, k, count, spd, rot, o) {
  const pts = [];
  for (let i = 0; i < count; i++) { const a = rot + i * TAU / count, r = 0.35 + 0.65 * Math.abs(Math.cos(k * (a - rot) / 2)); pts.push([a, r]); }
  shapeShot(x, y, pts, spd, o);
}
// a mandala: three rings at once, the outer two turning against each other and settling, a straight one between
function mandala(x, y, n, spd, off, av) {
  ringX(x, y, n, spd, off, { av, avT: 1.4 });
  ringX(x, y, n, spd * 0.8, off + Math.PI / n, { av: -av, avT: 1.4 });
  ringX(x, y, Math.max(4, n >> 1), spd * 0.6, off);
}
// a polygon that spins as it grows: every shot bends the same way for a moment, so the figure turns
function spinPoly(x, y, n, per, spd, rot, av, thorn) { polyRing(x, y, n, per, spd, rot, { av, avT: 1.6 }, thorn); }
// a cross-hatch: two sheets of shots falling on the diagonals from the top corners. The gaps form diamonds
function hatch(spd, step, off) {
  off = off || 0;
  for (let x = -W * 0.4 + off; x < W * 1.4; x += step) {
    eshotX(x, -10, Math.PI / 2 - 0.55, spd);
    eshotX(x + step / 2, -10, Math.PI / 2 + 0.55, spd);
  }
}

// ---------- laser figures (v28) ----------
// spokes: n lasers from one source, evenly spaced and turning together. With seeds fired in the gaps
// between them, you dodge the spokes by riding the gap around.
function laserSpokes(src, n, o) {
  o = o || {};
  const a0 = o.a ?? gapOn(src.x + (o.ox || 0), src.y + (o.oy || 0), n), av = o.av ?? 0.5;
  for (let i = 0; i < n; i++) laser(src, { ox: o.ox, oy: o.oy, a: a0 + i * TAU / n, av, warn: o.warn ?? 1.1, burn: o.burn ?? 2.2, w: o.w || 3, col: o.col, quiet: i > 0, shed: o.shed, sow: o.sow, step: o.step, sap: o.sap, spoke: true });
  return { a0, av };
}
// bars: straight beams falling from the top edge with one gap you have to be in. A second set of bars can
// follow with the gap moved, so you slide from one to the next.
function laserBars(n, o) {
  o = o || {};
  const step = W / n, k = clamp(Math.floor(player.x / step), 0, n - 1), gap = o.gap ?? clamp(k + (k < (n - 1) / 2 ? 1 : -1), 0, n - 1);
  for (let i = 0; i < n; i++) {
    if (i === gap) continue;
    laser({ x: (i + 0.5) * step, y: -12 }, { a: Math.PI / 2, warn: o.warn ?? 1.2, burn: o.burn ?? 0.8, w: o.w || 3, col: o.col, quiet: i !== (gap === 0 ? 1 : 0) });
  }
  return gap;
}

// ---------- zigzags and combos (v32) ----------
// a zigzag shot: it flies at amp either side of heading a and snaps across every per seconds, so it never
// drifts off its line. A stream of them from one point traces the same bolt, like lightning.
function zigzag(x, y, a, spd, amp, per, o) { return eshotX(x, y, a + amp, spd, Object.assign({ zb: a, za: amp, zz: per, zs: 1, zt: per / 2 }, o || null)); }
// a zigzag curtain: a row across the screen falling as one rigid zigzag line, with a gap near you
function zigCurtain(y, spd, step, amp, per, gapW) {
  const gx = clamp(player.x + (player.x < W / 2 ? 30 : -30), 44, W - 44);
  for (let x = 12; x <= W - 12; x += step) if (Math.abs(x - gx) > gapW / 2) zigzag(x, y, Math.PI / 2, spd, amp, per);
}
// a lightning corridor: bars of laser with one open lane, and a zigzag bolt pouring down that lane, so you have
// to weave through the bolt without touching the beams on either side
function corridor(n, o) {
  o = o || {};
  const step = W / n, gap = laserBars(n, o), cx = (gap + 0.5) * step, warn = o.warn ?? 1.2, burn = o.burn ?? 0.8;
  const amp = 0.55, per = 0.42, end = warn + burn;
  for (let tt = 0.35; tt < end; tt += 0.16) later(tt, () => zigzag(cx, -8, Math.PI / 2, 120, amp, per));
  return gap;
}

// ---------- crafted patterns (v46, Pat picked these from the Previews page) ----------
// tint: '' keeps a seed pink even in a boss fight that colours its shots; 'fr' makes it fire orange
// a hoop: a ring of seeds that drifts down the screen and slowly widens. With thorns on, the bottom of the
// ring is a red clasp, so you slip in through the open top
// Dec 1 (Pat, seeds and thorns): the keyhole. An outer ring of thorns that opens one gap toward you, round a slower
// ring of seeds: you slip through the keyhole to graft the heart before the rings drift apart
function keyhole(x, y, drift) {
  const g = aim(x, y), m = 16;
  for (let i = 0; i < m; i++) {
    const a = g + (i + 0.5) * TAU / m; if (Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.42) continue;
    const vx = Math.cos(a) * 44, vy = Math.sin(a) * 44 + drift; eshotX(x + Math.cos(a) * 8, y + Math.sin(a) * 8, Math.atan2(vy, vx), Math.hypot(vx, vy), null, true);
  }
  for (let i = 0; i < 10; i++) { const a = g + i * TAU / 10, vx = Math.cos(a) * 20, vy = Math.sin(a) * 20 + drift; eshotX(x + Math.cos(a) * 5, y + Math.sin(a) * 5, Math.atan2(vy, vx), Math.hypot(vx, vy), { look: 0 }); }
}
// Dec 1 (Pat, seeds and thorns): a six-petal rose of seeds whose petal tips are thorns; graft a petal's body and
// peel off before its tip. Before the thorns the tips are seeds too
function roseThorn(x, y, k, count, spd, rot) {
  const th = thornsOn();
  for (let i = 0; i < count; i++) {
    const a = rot + i * TAU / count, r = 0.35 + 0.65 * Math.abs(Math.cos(k * (a - rot) / 2)), tip = th && r > 0.86;
    eshotX(x, y, a, spd * r, tip ? null : { look: 0 }, tip);
  }
}
function hoop(x, y, n, drift, ex, clasp) {
  for (let i = 0; i < n; i++) {
    const a = i * TAU / n, red = clasp && Math.abs(a - Math.PI / 2) < 0.4, vx = Math.cos(a) * ex, vy = Math.sin(a) * ex + drift;
    eshotX(x + Math.cos(a) * 8, y + Math.sin(a) * 8, Math.atan2(vy, vx), Math.hypot(vx, vy), red ? null : { look: 0 }, red);
  }
}
// a galaxy: arms of seeds at spread-out speeds, each tipped with a big orange pod, all curling the same
// way. Each volley turns a step, and every other volley curls the other way, so the arms cross
// Dec 3 (Pat): the seed drill throws four arms, one off each blade tip; each arm leaves from the blade that faces
// its way (open blade tips, in units from the eye, and the way each one points out)
const SOWER_TIPS = [[-26.5, 11.6, Math.PI], [-21, 37.7, 1.95], [21, 37.7, 1.19], [26.5, 11.6, 0]];
function galaxy(x, y, e) {
  e.gn = (e.gn || 0) + 1;
  const off = e.gn * 0.41, dir = e.gn % 2 ? 1 : -1, o = { av: 1.05 * dir, avT: 2.4 };
  const ang = (p, q) => Math.abs(((p - q) % TAU + TAU * 1.5) % TAU - Math.PI);
  for (let k = 0; k < 4; k++) {
    const a = off + k * TAU / 4, tp = SOWER_TIPS.reduce((b, t) => ang(a, t[2]) < ang(a, b[2]) ? t : b);
    x = e.x + tp[0]; y = e.y + tp[1];
    for (let j = 0; j < 9; j++) eshotX(x, y, a, 46 + j * 12, Object.assign({ look: 0 }, o));
    // Dec 1 (Pat, seeds and thorns): once the thorns are on, each arm has a red spine on its leading edge, so you
    // graft by swinging round behind a spine, never across one
    if (thornsOn()) for (let j = 0; j < 4; j++) eshotX(x, y, a + 0.2 * dir, 78 + j * 18, Object.assign({}, o), true);
    eshotX(x, y, a, 160, Object.assign({ look: 9, r: 6, sk: 0.84, tint: 'fr' }, o));   // v54 (Pat): a smidgen smaller
  }
}

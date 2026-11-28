// ---------- bullet patterns ----------
// Shots can bend (av, rad/s), speed up or slow down (acc, held between minS and maxS), weave (wv, wf), and stop
// to re-aim at you (stop: seconds until they turn, goS: the speed they leave at). Patterns are built from these so
// they read as shapes: rods, lattices, petals, walls with a gap, coiling arms. The gaps are where you graft.
function eshotX(x, y, a, spd, o, thorn) {
  eshot(x, y, a, spd, thorn);
  const b = eBullets[eBullets.length - 1];
  if (b && o) { Object.assign(b, o); b.mv = true; b.ang = a; b.age = o.age || 0; }
  return b;
}
function bulletMove(b, dt) {
  b.age += dt;
  let sp = Math.hypot(b.vx, b.vy), a = sp > 0.01 ? Math.atan2(b.vy, b.vx) : b.ang;
  if (b.av && b.age < (b.avT || 99)) a += b.av * dt;
  if (b.wv) a += Math.cos(b.age * b.wf) * b.wv * dt;
  if (b.acc) sp = clamp(sp + b.acc * dt, b.minS || 0, b.maxS || 420);
  if (b.stop && b.age >= b.stop) {
    a = aim(b.x, b.y); sp = b.goS * MODE.bspd * heatSpd(); b.stop = 0; b.av = 0; b.acc = 0;
    if (Math.random() < 0.3) parts.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 0.12, max: 0.12, size: 5, kind: 'muzzle', color: '#ffe0f0' });
  }
  b.ang = a; b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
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
// a wall across the screen, falling, with a gap around where you are now
function gapWall(y, spd, gapW) {
  const gx = clamp(player.x + rand(-40, 40), 40, W - 40);
  for (let x = 14; x <= W - 14; x += 17) if (Math.abs(x - gx) > gapW / 2) eshotX(x, y, Math.PI / 2, spd, { acc: 18, maxS: spd * 1.6 });
}
// a weaving stream
function weave(x, y, a, spd, amp, f, ph) { eshotX(x, y, a, spd, { wv: amp, wf: f, age: ph || 0 }); }

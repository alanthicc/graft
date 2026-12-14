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
    spark(b.x, b.y, 8, '#ff9cc8', 120); tone(180, 0.18, 'square', 0.035, 90);
  } });
  if (b) b.r = 7;
  return b;
}
function bioSpear(x, y, a, spd, n, gap) {
  if (!thornsOn()) return;
  const k = n || 5, g = gap || 6, ca = Math.cos(a), sa = Math.sin(a);
  for (let i = 0; i < k; i++) eshotX(x - ca * g * i, y - sa * g * i, a, spd, null, true);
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

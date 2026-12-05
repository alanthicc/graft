// ---------- v64: Stage 4's crafted patterns (Pat picked five from GRAFT Previews 2) ----------
// Everything in the heart keeps time, so these patterns do too. Most of their seeds move on the heartbeat itself:
// a hard surge on the lub, a smaller one on the dub, nearly still between, so a wall of seeds lurches toward you
// and then hangs there for you to thread. Pink seeds and bone seeds (the First Graft's colour) both graft; red
// thorns mark the edges you must not touch.
const S4_BONE = 'bn';
function s4k() { return MODE.bspd * heatSpd(); }
// where we are in the current heartbeat, 0..1, and how hard the blood is pushing right now (its mean is about 0.5)
function heartPh() { return (t % BEAT) / BEAT; }
const pulseG = (u, c, w) => { let d = u - c; d -= Math.round(d); return Math.exp(-(d / w) * (d / w)); };
function pulseK(ph) { return 0.12 + 2.6 * pulseG(ph, 0.03, 0.055) + 1.4 * pulseG(ph, 0.25, 0.05); }
function s4seed(x, y, a, spd, tint, o, thorn) { return eshotX(x, y, a, spd, Object.assign(thorn ? {} : { tint, look: 0 }, o || {}), thorn); }
// hover in to ty, hold, then leave the way it came at the end of its life
function s4hover(e, dt, rate) { if (e.t < e.life) e.y += (e.ty - e.y) * Math.min(1, (rate || 2) * dt); else { e.y -= 110 * dt; if (e.y < -60) e.gone = true; } }
const s4live = e => e.t > 1.4 && e.t < e.life - 0.6;

// 1. LUB-DUB: a clot hangs at the top and on every third beat throws two arcs of seeds, pink on the lub and bone a
// quarter beat behind. Each arc has a door two seeds wide, marked by red thorn posts either side, and the bone
// door sits a step off the pink one, so you weave from one to the next. The doors sweep across and back.
function lubDubClot(x, o) {
  o = o || {};
  return spawn({ type: 'clot', big: true, sz: 2, x, y: -30, ty: o.ty || 130, life: o.life || 11, hp: 40, score: 1200, spin: 0, m: 0, boxes: [[0, 0, 15]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 0.6; s4hover(e, dt, 1.8);
      if (s4live(e) && onBeat(e) && e.beatN % 3 === 0) {
        const m = e.m++, door = [7, 11, 15, 19, 23, 19, 15, 11][m % 8];
        lubArc(e, door, '', 0);
        later(BEAT * 0.25, () => { if (!e.dead && !e.gone) lubArc(e, door + 2 + (m % 2 ? -4 : 0), S4_BONE, 0.5); });
      }
    },
    onDeath(e) { sfx.bloom && sfx.bloom(); for (const s of [-1, 1]) clot(e.x + s * 6, { sz: 1, y: e.y, vx: s * 70, vy: 20 }); },
    draw: drawClot });
}
function lubArc(e, door, tint, off) {
  const N = 31, span = 2.2, c = clamp(aim(e.x, e.y), Math.PI / 2 - 0.45, Math.PI / 2 + 0.45), k = s4k();
  sfx.bloom && sfx.bloom();
  for (let i = 0; i < N; i++) {
    if (i === door || i === door + 1) continue;
    const a = c - span / 2 + (i + off) * span / (N - 1), post = (i === door - 1 || i === door + 2) && thornsOn();
    s4seed(e.x, e.y + 8, a, 70, tint, { pulse: 128 * k }, post);
  }
}

// 2. LEAFLETS: two valves grow out of the walls and snap a curved leaflet of seeds out on the beat, left on the
// beat and right half a beat later, so a herringbone falls between them with a channel down the middle that
// sways as the leaflets grow and shrink. One leaflet in three is thorns, never both sides at once, so you hug the
// seed side and brush it. Every eighth beat both slam long leaflets with thorn tips and pinch the channel.
function leafValve(side, o) {
  o = o || {};
  return spawn({ type: 'valve', armor: true, side, x: side < 0 ? -40 : W + 40, y: o.y || 170, life: o.life || 12, hp: 34, score: 1500, clamp: 0.75, squeeze: 0, j: 0, boxes: [[side * 34, 0, 16]],
    update(e, dt) {
      e.t += dt;
      const tx = e.t < e.life ? (side < 0 ? 0 : W) : (side < 0 ? -60 : W + 60);
      e.x += (tx - e.x) * Math.min(1, dt * 2); if (e.t > e.life + 1.5) e.gone = true;
      e.squeeze = Math.max(0, e.squeeze - dt * 3);
      e.clamp = 0.75 + 0.25 * e.squeeze; e.boxes[0][0] = side * 36 * e.clamp;
      if (s4live(e) && onBeat(e)) {
        const n = Math.floor(t / BEAT);
        const fire = () => {
          if (e.dead || e.gone) return;
          const j = e.j++, slam = n % 8 === 7, kk = slam ? 1.55 : 1.18 + 0.26 * Math.sin(j * 0.55 + (side > 0 ? Math.PI : 0));
          leaflet(e, kk, !slam && (side < 0 ? j % 3 === 2 : j % 3 === 0) && thornsOn(), slam && thornsOn());
        };
        if (side < 0) fire(); else later(BEAT / 2, fire);
      }
    }, draw: drawValve });
}
function leaflet(e, kk, red, slam) {
  const sx = e.side < 0 ? 12 : W - 12, k = s4k();
  e.squeeze = 1; sfx.bloom && sfx.bloom();
  for (let i = 0; i < 9; i++) {
    const a = e.side < 0 ? 0.34 + 0.04 * i : Math.PI - 0.34 - 0.04 * i, v = (60 + 38 * i) * kk * k, tip = slam && i >= 7;
    s4seed(sx, e.y, a, 70, e.side < 0 ? '' : S4_BONE, { lv: [Math.cos(a) * v, Math.sin(a) * v], dec: 2.5, drift: 70 * k }, red || tip);
  }
}
function leafletPair(o) { leafValve(-1, o); leafValve(1, o); }

// 3. DOUBLE HELIX: two antibodies swing across each other at the top trailing seeds, one pink strand and one bone,
// so a double helix falls down the screen. On each beat they lay a rung between them, half pink and half bone
// like a base pair; every third rung is thorns. Slip through the wide parts, brushing the strands.
function helixPair(o) {
  o = o || {};
  const pair = [];
  for (const s of [1, -1]) pair.push(spawn({ type: 'antibody', small: true, s, x: 180, y: -14, ty: 108, life: o.life || 12, hp: 14, score: 600, state: 'helix', spin: 0, ft: 0, rn: 0, boxes: [[0, 0, 7]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 6;
      const w = TAU / (8 * BEAT);
      e.x = 180 + e.s * (o.amp || 140) * Math.sin(w * Math.max(0, e.t - 1.2));
      e.y += ((e.t < e.life ? e.ty : -60) - e.y) * Math.min(1, dt * 2); if (e.t > e.life + 2) e.gone = true;
      if (!s4live(e)) return;
      e.ft -= dt;
      while (e.ft <= 0) { e.ft += 0.085; s4seed(e.x, e.y + 4, Math.PI / 2, 78, e.s > 0 ? '' : S4_BONE); }
      if (e.s > 0 && onBeat(e)) {
        const B2 = pair[1];
        if (B2 && !B2.dead && !B2.gone && Math.abs(e.x - B2.x) > 90) { e.rn++; helixRung(e, B2, e.rn % 3 === 0 && thornsOn()); }
      }
    }, draw: drawAntibody }));
}
function helixRung(A, B2, red) {
  const d = Math.abs(A.x - B2.x), n = Math.max(1, Math.round(d / (red ? 30 : 36)) - 1);
  for (let i = 1; i <= n; i++) {
    const u = i / (n + 1), x = A.x + (B2.x - A.x) * u, y = A.y + (B2.y - A.y) * u + 4;
    s4seed(x, y, Math.PI / 2, 78, u < 0.5 ? '' : S4_BONE, null, red);
  }
}

// 4. CAPILLARIES: a clot slowly turns, and on every beat pumps three quick pulses down three arms. Each pulse
// forks, then forks again, the last fork splitting into a bone seed and a thorn, so the arms branch into a tree
// of vessels that spreads as it falls. Brush the bone branches; keep clear of the red tips.
function capillaryClot(x, o) {
  o = o || {};
  return spawn({ type: 'clot', big: true, sz: 2, x, y: -30, ty: o.ty || 120, life: o.life || 11, hp: 40, score: 1200, spin: 0, rot: o.rot || 0, boxes: [[0, 0, 15]],
    update(e, dt) {
      e.t += dt; e.rot += 0.22 * dt; e.spin = e.rot; s4hover(e, dt, 1.8);
      if (s4live(e) && onBeat(e)) for (const dl of [0, 0.08, 0.16]) later(dl, () => {
        if (e.dead || e.gone) return;
        for (let j = 0; j < 3; j++) s4seed(e.x, e.y, e.rot + j * TAU / 3, 76, '', { fork: 1 });
      });
    },
    onDeath(e) { sfx.bloom && sfx.bloom(); for (const s of [-1, 1]) clot(e.x + s * 6, { sz: 1, y: e.y, vx: s * 70, vy: 20 }); },
    draw: drawClot });
}
// called from bulletMove when a forking seed comes of age: it splits in two along its heading
function forkSeed(b, a, sp) {
  const lvl = b.fork, d = lvl === 1 ? 0.42 : 0.3, k = s4k();
  const tw = Object.assign({}, b, { fork: lvl === 1 ? 2 : 0, grazed: false, scored: false });
  b.fork = tw.fork;
  if (lvl === 2) {
    b.tint = S4_BONE; b.acc = tw.acc = 60 * k; b.minS = tw.minS = 0; b.maxS = tw.maxS = 170 * k;
    if (thornsOn()) { tw.thorn = true; tw.look = 0; tw.r = 3.2; tw.tint = ''; }
  }
  tw.ang = a + d; tw.vx = Math.cos(a + d) * sp; tw.vy = Math.sin(a + d) * sp;
  eBullets.push(tw);
  return a - d;
}

// 5. SYSTOLE: two husks down in the heart wall lob a cage round you: a ring of seeds with three gaps, inside a
// ring of thorns with one wide door. Then the heart squeezes and both rings close in on the beat, twisting
// opposite ways. Get out through a gap, brushing the seeds, and round to the door before the thorns close. When
// it relaxes the rings fly back out. Three cages, each where you are.
function systole(o) {
  o = o || {};
  const hs = [62, 298].map(x => spawn({ type: 'husk', ground: true, armor: true, x, y: H + 40, ty: 610, life: o.life || 12.5, hp: 30, score: 1500, boxes: [[0, 0, 20 * GROUND_K]],
    update(e, dt) {
      e.t += dt;
      if (e.t < e.life) e.y += (e.ty - e.y) * Math.min(1, dt * 1.5); else { e.y += 50 * dt; if (e.y > H + 50) e.gone = true; }
    }, draw: drawHusk }));
  for (const t0 of o.at || [1.0, 4.7, 8.4]) later(t0, () => systoleCage(hs));
}
function systoleCage(hs0) {
  const hs = hs0.filter(h => !h.dead && !h.gone); if (!hs.length || !player.alive) return;
  const c = { x: clamp(player.x, 110, 250), y: clamp(player.y - 6, 240, 500), ri: 96, ro: 142, ti: 96, to: 142, rti: 0, rto: 0, qi: 0, qo: 0, born: t, last: t, beat: Math.floor(t / BEAT), steps: 0, settled: false, out: false };
  const g0 = Math.random() * TAU, door = g0 + Math.PI / 3, red = thornsOn();
  sfx.tankGun && sfx.tankGun(hs[0].x);
  for (let i = 0; i < 24; i++) {
    if (i % 8 === 0) continue;
    const a = g0 + i * TAU / 24, h = hs[i % hs.length];
    later(i * 0.012, () => s4seed(h.x, h.y, -Math.PI / 2, 70, i % 2 ? S4_BONE : '', { cage: c, ca: a, inner: true, sx: h.x, sy: h.y, ft: 0.8, ghost: true }));
  }
  for (let i = 0; i < 46; i++) {
    const a = door + i * TAU / 46, d = Math.atan2(Math.sin(a - door), Math.cos(a - door));
    if (Math.abs(d) < 0.32) continue;
    const h = hs[(i + 1) % hs.length];
    later(0.1 + i * 0.008, () => s4seed(h.x, h.y, -Math.PI / 2, 70, '', { cage: c, ca: a, sx: h.x, sy: h.y, ft: 0.8, ghost: true }, red));
  }
}
// the cage moves once a frame, whichever of its seeds asks first: the rings ease toward their targets, and each
// heartbeat after it settles is a squeeze (a lub, then a dub a third of a beat later). After three it lets go.
function cageTick(c) {
  if (c.last === t) return;
  const dt = Math.min(0.05, t - c.last); c.last = t;
  if (!c.settled && t - c.born > 0.95) { c.settled = true; c.beat = Math.floor(t / BEAT); }
  const bn = Math.floor(t / BEAT);
  if (c.settled && !c.out && bn !== c.beat) {
    c.beat = bn; c.steps++;
    const step = big => { c.ti -= 20 * big; c.to -= 18 * big; c.qi += 0.2; c.qo -= 0.2; };
    step(1); later(BEAT * 0.28, () => step(0.5)); sfx.bloom && sfx.bloom();
    if (c.steps >= 3) later(BEAT * 0.9, () => { c.out = true; });
  }
  const q = 1 - Math.exp(-22 * dt);
  c.ri += (c.ti - c.ri) * q; c.ro += (c.to - c.ro) * q; c.rti += (c.qi - c.rti) * q; c.rto += (c.qo - c.rto) * q;
}
// one caged seed: flying in from its husk on an arc (harmless until it lands), riding its ring, or let go
function cageMove(b) {
  const c = b.cage; cageTick(c);
  const r = b.inner ? c.ri : c.ro, a = b.ca + (b.inner ? c.rti : c.rto);
  if (c.out) {
    const sp = (b.inner ? 110 : 64) * s4k();
    b.cage = null; b.ghost = false; b.ang = a; b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; return;
  }
  const tx = c.x + Math.cos(a) * r, ty = c.y + Math.sin(a) * r;
  if (b.age < b.ft) { const u = b.age / b.ft, e = 1 - Math.pow(1 - u, 3); b.x = b.sx + (tx - b.sx) * e; b.y = b.sy + (ty - b.sy) * e - Math.sin(u * Math.PI) * 50; }
  else { b.x = tx; b.y = ty; b.ghost = false; }
  b.ang = a + Math.PI / 2; b.vx = b.vy = 0; b.life = Math.max(b.life, 4);
}

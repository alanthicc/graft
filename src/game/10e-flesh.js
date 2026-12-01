// ---------- flesh at the reveals (v39) ----------
// When a boss opens up on something organic, tissue tears like it would: strands of it stretch across the opening,
// pull taut and snap, their torn ends writhe, and blood beads on the wound and floats off in globules that drift
// down the screen behind the boss (no gravity out here, so nothing drips). Kept dark and glowless so a globule
// never reads as a bullet. Each boss is wired in FLESH below, keyed by its type; a hook runs when its stage changes.
let fleshStrands = [], fleshBleeds = [], fleshGlobs = [];
function fleshReset() { fleshStrands = []; fleshBleeds = []; fleshGlobs = []; }
// a strand of tissue between two moving points (functions that return [x, y]). It snaps once it is stretched to
// snapLen, or after snapT seconds; its two torn ends then writhe for a while and shrink away.
function fleshStrand(o, a, b, opt) {
  opt = opt || {};
  fleshStrands.push({ o, a, b, t: 0, sag: opt.sag ?? 5, snapLen: opt.snapLen ?? 1e9, snapT: opt.snapT ?? 1e9, cut: -1, k: Math.random() * 9, w: opt.w || 1, hold: opt.hold ?? 3.5, sparks: opt.sparks });
}
// blood that beads on a wound at point at() and floats off, rate globules a second, for life seconds (or while o lives)
function fleshBleed(o, at, rate, life) { fleshBleeds.push({ o, at, rate, life: life ?? 1e9, t: 0, acc: Math.random() }); }
function fleshGlob(x, y, side) {
  if (fleshGlobs.length > 60) return;
  fleshGlobs.push({ x, y, vx: side * (6 + Math.random() * 10), vy: 26 + Math.random() * 16, t: 0, life: 1.6 + Math.random() * 0.8, r: 1.5 + Math.random() * 0.9, k: Math.random() * 9, sat: Math.random() < 0.5 });
}
const fleshLive = (o) => o && !o.dead && !o.gone && enemies.includes(o);
function updateFlesh(dt) {
  for (const e of enemies) if (e.boss && FLESH[e.type] && e._fst !== e.stage) {
    const was = e._fst, n0 = fleshStrands.length; e._fst = e.stage;
    if (was !== undefined || e.stage > 1) FLESH[e.type](e, e.stage);
    if (FL_MACHINE[e.type]) for (let i = n0; i < fleshStrands.length; i++) fleshStrands[i].sparks = true;
  }
  for (const e of enemies) if (e.boss && FLESH_TICK[e.type]) FLESH_TICK[e.type](e, dt);
  for (let i = fleshStrands.length - 1; i >= 0; i--) {
    const s = fleshStrands[i]; s.t += dt;
    if (!fleshLive(s.o)) { fleshStrands.splice(i, 1); continue; }
    if (s.cut < 0) {
      const [ax, ay] = s.a(), [bx, by] = s.b();
      if (Math.hypot(bx - ax, by - ay) > s.snapLen || s.t > s.snapT) {
        s.cut = s.t; s.da = Math.atan2(by - ay, bx - ax); fleshGlob((ax + bx) / 2, (ay + by) / 2, Math.random() < 0.5 ? -1 : 1);
        // on a machine, the strand rips wiring out of the steel with it: a quick spit of sparks at each end
        if (s.sparks && s.snapT > 0) { spark(ax, ay, 3, '#ffd59a', 90); spark(bx, by, 2, '#fff2c8', 70); }
        if (actx && !muted && gate('fsnap', 70)) tone(320 + Math.random() * 80, 0.05, 'triangle', 0.035, 0.5);
      }
    } else if (s.t - s.cut > s.hold) fleshStrands.splice(i, 1);
  }
  for (let i = fleshBleeds.length - 1; i >= 0; i--) {
    const b = fleshBleeds[i]; b.t += dt;
    if (!fleshLive(b.o) || b.t > b.life) { fleshBleeds.splice(i, 1); continue; }
    b.acc += dt * b.rate;
    // a bead swells for a moment before it lets go, so draw it growing between globules
    if (b.acc >= 1) { b.acc -= 1; const [x, y] = b.at(); fleshGlob(x, y + 1.5, Math.random() < 0.5 ? -1 : 1); }
  }
  for (let i = fleshGlobs.length - 1; i >= 0; i--) { const g = fleshGlobs[i]; g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vx *= 0.985; if (g.t > g.life || g.y > H + 10) fleshGlobs.splice(i, 1); }
}
const FL_OL = '#1c0408', FL_MID = '#7d1b2b', FL_CORE = '#b83246', FL_HI = '#e8a0aa';
function fleshLine(pts, w) {
  ctx.fillStyle = fc(FL_OL); for (let i = 0; i < pts.length - 1; i++) tLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w);
  ctx.fillStyle = fc(FL_MID); for (let i = 0; i < pts.length - 1; i++) tLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w * 0.55);
  ctx.fillStyle = fc(FL_CORE); for (let i = 1; i < pts.length - 2; i++) tLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w * 0.25);
}
function fleshWeb(x, y) { ctx.fillStyle = fc(FL_OL); tDisc(x, y, 1.7); ctx.fillStyle = fc(FL_MID); tDisc(x, y, 1.1); ctx.fillStyle = fc(FL_CORE); tDisc(x - 0.3, y - 0.3, 0.45); }
function fleshDangle(x, y, ang, L, k) {
  const pts = [];
  for (let j = 0; j <= 6; j++) { const u = j / 6, w = Math.sin(t * 9 + k - u * 4) * 2.2 * u, a = ang + 0.9 * u * u; pts.push([x + Math.cos(a) * L * u - Math.sin(a) * w, y + Math.sin(a) * L * u + Math.cos(a) * w + 4 * u * u]); }
  fleshLine(pts, 1.1); const [ex, ey] = pts[6]; ctx.fillStyle = fc(FL_CORE); tDisc(ex, ey, 0.6);
}
function drawFlesh() {
  for (const s of fleshStrands) {
    const [ax, ay] = s.a(), [bx, by] = s.b();
    if (s.cut < 0) {
      const L = Math.hypot(bx - ax, by - ay) || 1, taut = Math.min(1, L / Math.min(s.snapLen, 200)), nx = -(by - ay) / L, ny = (bx - ax) / L;
      const sag = s.sag * (1 - taut * 0.8), wob = Math.sin(t * 6 + s.k) * 0.8;
      const mx = (ax + bx) / 2 + nx * wob, my = (ay + by) / 2 + sag + ny * wob, pts = [];
      for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([(1 - u) ** 2 * ax + 2 * (1 - u) * u * mx + u * u * bx, (1 - u) ** 2 * ay + 2 * (1 - u) * u * my + u * u * by]); }
      fleshLine(pts, s.w * (1.25 - taut * 0.45));
      // the pull: a bright bead of tension slides along it
      const p = pts[Math.floor((t * 14 + s.k) % 9)]; ctx.fillStyle = fc(FL_HI); tDisc(p[0], p[1], 0.4);
      fleshWeb(ax, ay); fleshWeb(bx, by);
    } else {
      const g = s.t - s.cut, L = Math.max(0, (6 + Math.min(1, g * 5) * 8) * (1 - Math.max(0, g - s.hold + 1)));
      if (L > 0.5) { fleshDangle(ax, ay, s.da, L, s.k); fleshDangle(bx, by, s.da + Math.PI, L * 0.8, s.k + 2); }
      fleshWeb(ax, ay); fleshWeb(bx, by);
    }
  }
  // beads swelling on the wounds
  for (const b of fleshBleeds) { const [x, y] = b.at(), r = 0.5 + Math.min(1, b.acc) * 1.6; ctx.fillStyle = fc(FL_OL); tDisc(x, y + r * 0.6, r + 0.5); ctx.fillStyle = fc(FL_MID); tDisc(x, y + r * 0.6, r); }
  // the globules, wobbling as they float off
  for (const g of fleshGlobs) {
    const a = Math.min(1, (g.life - g.t) * 2.5), wb = Math.sin(t * 11 + g.k) * 0.35;
    ctx.globalAlpha = a;
    ctx.fillStyle = fc(FL_OL); tDisc(g.x, g.y, g.r + 0.6);
    ctx.fillStyle = fc(FL_MID); tDisc(g.x + wb * 0.5, g.y - wb * 0.5, g.r);
    ctx.fillStyle = fc(FL_HI); tDisc(g.x - g.r * 0.4, g.y - g.r * 0.4, Math.max(0.3, g.r * 0.25));
    if (g.sat && g.t > 0.3) { ctx.fillStyle = fc(FL_MID); tDisc(g.x + (g.vx > 0 ? 4 : -4), g.y + 3.5, 0.7); }
  }
  ctx.globalAlpha = 1;
}
// ---------- each boss's reveals ----------
// machine bosses tear wiring out with the sinew
const FL_MACHINE = { warship: 1, helio: 1, firstgraft: 1, brood: 1 };
const fAt = (e, dx, dy) => () => [e.x + (typeof dx === 'function' ? dx() : dx), e.y + (typeof dy === 'function' ? dy() : dy)];
const FLESH = {
  // the Dreadnought: the plating blowing off tears the gristle under it; then the canopy bursts off wet tissue
  warship(e, st) {
    const [ex, ey] = [WS.eye[0], WS.eye[1]];
    if (st === 2) {
      for (const sx of [-1, 1]) {
        const x = sx * 90 * WS_G, y = -5 * WS_G;   // the wing vents' gore
        fleshBleed(e, fAt(e, x, y + 6), 1.0, 5);
        for (const [dx, dy] of [[-8, -6], [6, 2], [0, 10]]) fleshStrand(e, fAt(e, x + dx, y + dy), fAt(e, x + dx * 1.3, y + dy + 2), { snapT: 0 });
      }
    }
    if (st === 3) {
      // strings across the canopy socket: two tear as it bursts, one clings
      const lift = () => -Math.min(1, (e.openT || 0) / 0.6) * 14;
      fleshStrand(e, fAt(e, ex - 12, () => ey - 10 + lift()), fAt(e, ex - 13, ey + 12), { snapT: 0.5, sag: 4 });
      fleshStrand(e, fAt(e, ex + 12, () => ey - 10 + lift()), fAt(e, ex + 13, ey + 12), { snapT: 0.75, sag: 4 });
      fleshStrand(e, fAt(e, ex - 4, () => ey - 14 + lift()), fAt(e, ex + 3, ey + 15), { snapT: 7 + Math.random() * 4, sag: 3 });
      fleshBleed(e, fAt(e, ex - 2, ey + 16), 0.9);
      fleshBleed(e, fAt(e, ex + 9, ey + 13), 0.5);
    }
  },
  // the First Graft: the hull splits down its seam on the heart, tearing the tissue that grew across it
  firstgraft(e, st) {
    if (st !== 3 && st !== 4) return;
    const L = () => -e.split + 3, R = () => e.split - 3;
    const rows = st === 3 ? [[-48, 40], [-38, 70], [56, 52], [66, 999]] : [[-44, 80], [60, 92]];
    for (const [dy, snap] of rows) fleshStrand(e, fAt(e, L, dy), fAt(e, R, dy + 3), { snapLen: snap, sag: 7, w: 1.2, hold: 5 });
    fleshBleed(e, fAt(e, L, 30), 0.8); fleshBleed(e, fAt(e, R, 46), 0.7); fleshBleed(e, fAt(e, 0, 44), 0.6);
  },
  // the Heliostat: the hive's veins run through the hull; parting the halves tears them across the reactor
  helio(e, st) {
    if (st !== 2 && st !== 3) return;
    const c = HS.core, L = () => -e.split + 2, R = () => e.split - 2;
    const rows = st === 2 ? [[c[1] - 30, 22], [c[1] - 22, 40], [c[1] + 26, 26], [c[1] + 34, 999]] : [[c[1] - 26, 54], [c[1] + 30, 60]];
    for (const [dy, snap] of rows) fleshStrand(e, fAt(e, L, dy), fAt(e, R, dy + 2), { snapLen: snap, sag: 5, hold: 5 });
    fleshBleed(e, fAt(e, L, c[1] + 18), 0.5); fleshBleed(e, fAt(e, R, c[1] - 12), 0.5);
  },
  // Broodline: the head's armour cracks open on raw flesh
  brood(e, st) {
    if (st !== 2) return;
    for (const a of [-0.8, 0, 0.8]) { const dx = Math.cos(a + Math.PI / 2) * 10, dy = Math.sin(a + Math.PI / 2) * 6; fleshStrand(e, fAt(e, dx, dy), fAt(e, dx * 1.1, dy + 1), { snapT: 0, hold: 9 }); }
    fleshBleed(e, fAt(e, 0, 8), 1.1);
  },
  // the Root: cut from its crown, the stalk tears through and both stumps bleed
  root(e, st) {
    if (st !== 5) return;
    const S = () => rtStalk(e), top = () => [S().ax, S().ay + RT_STUB * 0.85];
    for (const dx of [-7, 0, 6]) fleshStrand(e, () => { const [x, y] = top(); return [x + dx, y]; }, () => [e.x + dx * 1.3, e.y - 48 * RT_S * 0.6], { snapLen: 60 + Math.random() * 40, sag: 6, w: 1.3, hold: 6 });
    fleshBleed(e, top, 1.2); fleshBleed(e, () => [e.x, e.y - 48 * RT_S * 0.6], 0.8);
  },
};
// per frame: things that open and shut during a phase (Broodline's pods, the Root's husk leaves)
const FLESH_TICK = {
  brood(e) {
    for (const n of enemies) {
      if (n.parent !== e || n.type !== 'bl_seg') continue;
      if (n.open > 3.1 && !n._fo) {
        n._fo = 1; const at = (s, k) => () => { const c = Math.cos(n.r || 0), sn = Math.sin(n.r || 0); return [n.x + c * s * 9 - sn * k, n.y + sn * s * 9 + c * k]; };
        fleshStrand(n, at(-1, -3), at(1, -2), { snapT: 0.2 + Math.random() * 0.15, sag: 2, hold: 2, sparks: true });
        fleshStrand(n, at(-1, 3), at(1, 4), { snapT: 0.35 + Math.random() * 0.15, sag: 2, hold: 2 });
      }
      if (n.open <= 0) n._fo = 0;
    }
  },
  root(e) {
    if (e.stage > 2 || !e.open) return;
    e._lo = e._lo || [0, 0, 0, 0];
    for (let k = 0; k < 4; k++) {
      const o = e.open[k], was = e._lo[k]; e._lo[k] = o;
      if (was < 0.05 && o >= 0.05) {
        // the leaf peels away from the seed, dragging strands out of the gap
        const a = RT_LEAF_A + k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a) * 1.1, px = -Math.sin(a), py = Math.cos(a);
        for (const side of [-1, 1]) fleshStrand(e, () => [e.x + c * 16 + px * side * 7, e.y + 3 + s * 16 + py * side * 7], () => { const r = e.open[k] * 21 + 16; return [e.x + c * r + px * side * 8, e.y + 3 + s * r + py * side * 8]; }, { snapLen: 20 + Math.random() * 6, sag: 3, hold: 2.5 });
      }
      if (o > 0.5 && Math.random() < 0.012) { const a = RT_LEAF_A + k * Math.PI / 2; fleshGlob(e.x + Math.cos(a) * 26, e.y + 3 + Math.sin(a) * 30, Math.cos(a) > 0 ? 1 : -1); }
    }
  },
};

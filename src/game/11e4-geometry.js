// ---------- Dec 2: Stage 5's crafted geometry patterns (Pat picked all six from GRAFT Previews 2) ----------
// The Root is the hive's mind, so here everything fires in figures that keep their shape all the way down: a
// mandala, an orrery, a sunflower head, a Sierpinski triangle, a spectrum, a spirograph. Pink, gold and cyan
// seeds all graft; red thorns sit at the points and edges of each figure (seeds and thorns, Pat Dec 1). The
// enemies that draw them are armoured, so a figure gets to finish before you can burn its maker down.
const S5C = { pk: '', gd: 'py', cy: 'cy' };
const S5_GOLDEN = Math.PI * (3 - Math.sqrt(5));
function s5k() { return MODE.bspd * heatSpd(); }
const s5live = e => e.t > 1.4 && e.t < e.life - 0.6;
function s5hover(e, dt, rate) { if (e.t < e.life) e.y += (e.ty - e.y) * Math.min(1, (rate || 2) * dt); else { e.y -= 110 * dt; if (e.y < -60) e.gone = true; } }
// one seed of a colour, or a thorn ('rd'), which falls back to a pink seed with thorns off
function s5seed(x, y, a, spd, col, o) {
  const th = col === 'rd' && thornsOn();
  return eshotX(x, y, a, spd, Object.assign(th ? {} : { tint: S5C[col] || '', look: 0 }, o || {}), th);
}

// ---- held figures: a seed's place is (lx, ly) in its figure's own frame, and the figure moves, turns and grows as
// one, so the shape never smears. bulletMove hands held seeds to holdMove; the first seed moved each frame ticks it.
function geoFig(x, y, s, o) { return Object.assign({ x, y, s, rot: 0, vx: 0, vy: 0, w: 0, ds: 0, t: 0, at: -1, hang: false, seeds: [] }, o || {}); }
function s5held(g, lx, ly, col) {
  const b = s5seed(g.x, g.y, 0, 0, col, { hold: g, lx, ly });
  if (b) { placeHeld(b); g.seeds.push(b); }
  return b;
}
function placeHeld(b) {
  const g = b.hold, c = Math.cos(g.rot), s = Math.sin(g.rot), x = b.lx * g.s, y = b.ly * g.s;
  const nx = g.x + x * c - y * s, ny = g.y + x * s + y * c;
  if (nx !== b.x || ny !== b.y) b.ang = Math.atan2(ny - b.y, nx - b.x) || b.ang;
  b.x = nx; b.y = ny;
}
function geoTick(g, dt) {
  if (g.at === t) return; g.at = t;
  g.t += dt;
  // a figure can ride an enemy while it is drawn (follow, offset fox/foy), then be let go
  if (g.follow) { const f = g.follow; if (f.dead) g.follow = null; else { g.x = f.x + (g.fox || 0); g.y = f.y + (g.foy || 0); } }
  if (!g.hang) { const k = s5k(); g.x += g.vx * k * dt; g.y += g.vy * k * dt; g.rot += g.w * dt; g.s *= 1 + g.ds * 60 * k * dt; }
  if (g.tri && g.t >= g.split) triSplit(g);
}
function holdMove(b, dt) {
  const g = b.hold; geoTick(g, dt);
  if (g.dead) { b.life = 0; return; }
  placeHeld(b); b.vx = b.vy = 0; b.life = Math.max(b.life, 4);
  if (b.from && b.mt < TRI_SLIDE) {   // a seed of a fresh split, still sliding out of its parent seed
    b.mt += dt; const u = 1 - Math.pow(1 - Math.min(1, b.mt / TRI_SLIDE), 3);
    b.x = b.from[0] + (b.x - b.from[0]) * u; b.y = b.from[1] + (b.y - b.from[1]) * u;
  }
}

// 1. KALEIDOSCOPE: a seer throws six pairs of seed streams, each pair mirrored, pink bending one way and cyan the
// other, so every stream crosses its neighbour's mirror and the field fills with a turning mandala of diamonds. The
// pairs open and close like petals; at the widest point the seer fires thorns.
function kaleidoSeer(x, o) {
  o = o || {};
  return spawn({ type: 'seer', big: true, armor: true, x, y: -30, ty: o.ty || 130, hp: o.hp || 60, score: 1800, life: o.life || 10.5, open: 0, spin: 0, fT: 0, boxes: [[0, 0, 15]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 0.5; s5hover(e, dt, 1.6);
      e.open = e.t < e.life ? Math.min(1, e.open + dt * 0.8) : Math.max(0, e.open - dt * 2);
      if (!s5live(e)) return;
      e.fT -= dt;
      while (e.fT <= 0) {
        e.fT += 0.21; const tt = e.t - 1.4;
        const sw = Math.sin(tt * 1.3), phi = 0.08 + 0.42 * (0.5 + 0.5 * sw), tip = sw > 0.95, base0 = Math.PI / 2 + 0.12 * tt;
        for (let k = 0; k < 6; k++) { const base = base0 + k * TAU / 6; for (const s of [1, -1]) s5seed(e.x, e.y, base + s * phi, 74, tip ? 'rd' : s > 0 ? 'pk' : 'cy', { av: s * 0.1 }); }
      }
    }, draw: drawSeer });
}

// 2. ORRERY: two moons orbit the seer opposite ways, each spraying seeds out through itself, so a pink arm and a gold
// arm wind down and weave across each other; a slow third moon trails a cyan arm. Each time the fast moons pass,
// the seer fires a red spoke of thorns through the crossing, and the crossing creeps round each time.
function orrerySeer(x, o) {
  o = o || {};
  return spawn({ type: 'seer', big: true, armor: true, x, y: -30, ty: o.ty || 150, hp: o.hp || 64, score: 2000, life: o.life || 11.5, open: 0, spin: 0, fT: 0, m: [0, 0, Math.PI / 2], lastX: 0, boxes: [[0, 0, 15]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 0.5; s5hover(e, dt, 1.6);
      e.open = e.t < e.life ? Math.min(1, e.open + dt * 0.8) : Math.max(0, e.open - dt * 2);
      const tt = Math.max(0, e.t - 1.2), phi = Math.PI / 2 + 0.33 * tt, w = 0.62;
      // Dec 2 (Pat: looks cool but not enough of a challenge): a second set of moons opposite the first, so two arms
      // of each colour wind out
      const m3 = [phi + w * tt, phi - w * tt, Math.PI / 2 + 0.35 * tt]; e.m = m3.concat(m3.map(v => v + Math.PI));
      if (!s5live(e)) return;
      e.fT -= dt;
      while (e.fT <= 0) { e.fT += 0.07; e.m.forEach((a, j) => { const i = j % 3, r = [34, 34, 52][i]; s5seed(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, a, i === 2 ? 70 : 82, ['pk', 'gd', 'cy'][i]); }); }
      const n = Math.floor(w * tt / Math.PI);
      if (n > e.lastX) {
        e.lastX = n; const ax = phi + n * Math.PI - (0.33 * tt - 0.33 * n * Math.PI / w);
        for (let j = 0; j < 11; j++) later(j * 0.055, () => { if (!e.dead && !e.gone) for (const s of [0, Math.PI]) s5seed(e.x, e.y, ax + s, 105, 'rd'); });
      }
    },
    draw(e) {
      drawSeer(e);
      if (e.open < 0.3) return;
      e.m.forEach((a, j) => { const i = j % 3, r = [34, 34, 52][i] * ENEMY_S / 1.4; glowDot(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, i === 2 ? 5 : 6, ['rgba(255,156,200,0.8)', 'rgba(255,211,106,0.8)', 'rgba(126,230,255,0.8)'][i]); });
    } });
}

// 3. SUNFLOWER: a prism bursts a sunflower head, 150 seeds at the golden angle, each a little faster than the last
// (speed grows with the square root of its number), so the disc keeps the sunflower's spirals as it grows, 13 one
// way and 21 the other. Gold and pink bands pick out the 13; two of the 21 are thorns.
function sunflowerPrism(x, o) {
  o = o || {};
  return spawn({ type: 'prism', x, y: -24, ty: o.ty || 140, hp: 30, score: 600, sides: 6, spin: 0, life: o.life || 3.2, fired: false, flip: o.flip || 1, boxes: [[0, 0, 12]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 0.9; s5hover(e, dt, 1.8);
      if (!e.fired && e.t > 1.1) {
        e.fired = true;
        for (let n = 1; n <= 150; n++) later(n * 0.002, () => {
          if (e.dead || e.gone) return;
          const a = e.flip * n * S5_GOLDEN + e.t * 0.3, m21 = n % 21;
          s5seed(e.x, e.y, a, 10.5 * Math.sqrt(n), m21 === 0 || m21 === 10 ? 'rd' : n % 13 < 6 ? 'gd' : 'pk');
        });
      }
    }, draw: drawPrism });
}
function sunflowerBloom(xs) { (xs || [180, 100, 260]).forEach((x, i) => later(0.2 + i * 3.2, () => sunflowerPrism(x, { ty: 140 + (i % 2) * 20, flip: i % 2 ? -1 : 1 }))); }

// 4. SIERPINSKI: a shard dives in and breaks into a cyan triangle of seeds, which splits into three pink triangles at
// its corners, each of which splits into three small gold ones with thorn corners. The middle of every split stays
// open, an upside-down triangle of clear space that grows as the pieces drift apart.
function triFig(x, y, s, rot, vx, vy, w, lvl) {
  const g = geoFig(x, y, s, { rot, vx, vy, w, lvl, tri: true, split: lvl < 2 ? 1.7 : 1e9 });
  const per = [10, 6, 3][lvl], col = ['cy', 'pk', 'gd'][lvl], V = [0, 1, 2].map(k => [Math.cos(Math.PI / 2 + k * TAU / 3), Math.sin(Math.PI / 2 + k * TAU / 3)]);
  for (let k = 0; k < 3; k++) { const [ax, ay] = V[k], [bx, by] = V[(k + 1) % 3]; for (let j = 0; j < per; j++) { const u = j / per; s5held(g, ax + (bx - ax) * u, ay + (by - ay) * u, lvl === 2 && j === 0 ? 'rd' : col); } }
  return g;
}
// Dec 2 (Pat: the smaller triangles appeared out of nowhere): the split now shows. A crack of light runs along the
// three lines it breaks on (the edge midpoints), and every new seed slides out of the nearest old one into place.
const TRI_SLIDE = 0.25;
function triSplit(g) {
  g.dead = true;
  const live = g.seeds.filter(b => b.life > 0);
  if (!live.length) return;   // cleared or grazed away entirely: nothing left to split
  const from = live.map(b => [b.x, b.y]);
  for (const b of g.seeds) b.life = 0;
  const col = ['#9ff4ff', '#ffb0d8', '#ffe08a'][g.lvl], M = [];
  for (let k = 0; k < 3; k++) {
    const a0 = g.rot + Math.PI / 2 + k * TAU / 3, a1 = a0 + TAU / 3;
    M.push([g.x + (Math.cos(a0) + Math.cos(a1)) * g.s * 0.5, g.y + (Math.sin(a0) + Math.sin(a1)) * g.s * 0.5]);
  }
  for (let k = 0; k < 3; k++) {
    const [x, y] = M[k], [x2, y2] = M[(k + 1) % 3];
    parts.push({ x, y, x2, y2, vx: 0, vy: 0, life: 0.32, max: 0.32, size: 3.4, kind: 'crack', color: col });
    spark(x, y, 4, col, 70);
  }
  for (let k = 0; k < 3; k++) {
    const a = g.rot + Math.PI / 2 + k * TAU / 3, cx = g.x + Math.cos(a) * g.s * 0.5, cy = g.y + Math.sin(a) * g.s * 0.5;
    const c = triFig(cx, cy, g.s * 0.5, g.rot, g.vx + Math.cos(a) * 38, g.vy + 14 + Math.sin(a) * 38, g.w * (k % 2 ? -1 : 1) * 1.3, g.lvl + 1);
    for (const b of c.seeds) {
      let best = from[0], bd = 1e9;
      for (const f of from) { const d = (f[0] - b.x) ** 2 + (f[1] - b.y) ** 2; if (d < bd) { bd = d; best = f; } }
      b.from = best; b.mt = 0;
    }
  }
}
function sierpShard(x, w, o) {
  o = o || {};
  return spawn({ type: 'shard', small: true, x, y: -14, ty: o.ty || 110, a: Math.PI / 2, sp: 0, hp: 3, score: 300, w, boxes: [[0, 0, 7]],
    update(e, dt) {
      e.t += dt; e.y += (e.ty - e.y) * Math.min(1, dt * 3.2);
      if (!e.popped && e.y > e.ty - 3) damage(e, 99);
    },
    onDeath(e) { if (e.popped) return; e.popped = true; triFig(e.x, e.y, 78, 0, 0, 34, e.w, 0); },
    draw: drawShard });
}
function sierpinski(list) { (list || [[110, 0.3], [250, -0.3], [180, 0.2], [120, -0.25]]).forEach(([x, w], i) => later(0.2 + i * 2.5, () => sierpShard(x, w))); }

// 5. REFRACTION: a beam falls into a prism and comes out a spectrum: five rays of seeds, thorns on the outside,
// gold, pink and cyan between. The prism turns, so the fan sweeps; every few seconds the beam jumps to the other
// prism and its fan sweeps from the other side while the first is still falling, so the two cross.
function refractPrism(x, side, o) {
  o = o || {};
  return spawn({ type: 'prism', armor: true, x, y: -24, ty: o.ty || 160, hp: 40, score: 900, sides: 3, spin: 0, side, life: o.life || 10, fT: 0, lit: false, boxes: [[0, 0, 12]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 0.9; s5hover(e, dt, 1.8);
      const tt = e.t - 1.4; e.lit = s5live(e) && Math.floor(tt / 2.8) % 2 === (e.side > 0 ? 0 : 1);
      if (!e.lit) { e.fT = 0; return; }
      e.fT -= dt;
      while (e.fT <= 0) {
        e.fT += 0.1; const c = Math.PI / 2 + e.side * 0.3 + 0.5 * Math.sin(tt * 0.9 + (e.side > 0 ? 0 : 2.2));
        ['rd', 'gd', 'pk', 'cy', 'rd'].forEach((col, i) => s5seed(e.x, e.y + 6, c + (i - 2) * 0.24, 128, col));
      }
    },
    draw(e) {
      if (e.lit) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18 + 0.06 * Math.sin(t * 20); ctx.fillStyle = '#fff2c8'; ctx.fillRect(Math.round(e.x) - 1, 0, 3, Math.max(0, e.y - 6)); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
      drawPrism(e);
    } });
}
function refraction() { refractPrism(100, 1); refractPrism(260, -1); }

// 6. SPIROGRAPH: the seer's pen runs a hypotrochoid and leaves a seed every step. The figure hangs where it was
// drawn, then grows, turns and sinks as one, so its loops open into rooms. The outermost cusps are thorns. Three
// figures, each a different curve and colour.
const SPIRO = [{ R: 5, r: 3, d: 5, per: 6 * Math.PI, col: 'gd' }, { R: 7, r: 2, d: 4, per: 4 * Math.PI, col: 'cy' }, { R: 8, r: 5, d: 6, per: 10 * Math.PI, col: 'pk' }];
function spiroPt(f, th) { const k = (f.R - f.r) / f.r; return [(f.R - f.r) * Math.cos(th) + f.d * Math.cos(k * th), (f.R - f.r) * Math.sin(th) - f.d * Math.sin(k * th)]; }
function spiroSeer(x, o) {
  o = o || {};
  return spawn({ type: 'seer', big: true, armor: true, x, y: -30, ty: o.ty || 140, hp: o.hp || 64, score: 2000, life: o.life || 11.5, open: 0, spin: 0, fi: 0, pen: null, next: 1.4, boxes: [[0, 0, 15]],
    update(e, dt) {
      e.t += dt; e.spin += dt * 0.5; s5hover(e, dt, 1.6);
      e.open = e.t < e.life ? Math.min(1, e.open + dt * 0.8) : Math.max(0, e.open - dt * 2);
      if (!e.pen && e.t > e.next && e.t < e.life - 1.4 && e.fi < 3) {
        const f = SPIRO[e.fi++], mx = (f.R - f.r) + f.d;
        e.pen = { f, g: geoFig(e.x, e.y + 6, 72 / mx, { hang: true }), th: 0, mx, dur: 2.0 };
      }
      if (e.pen) {
        const p = e.pen, f = p.f, step = f.per / 120, end = Math.min(f.per, p.th + dt / p.dur * f.per);
        while (p.th < end) { p.th += step; const [x, y] = spiroPt(f, p.th); s5held(p.g, x, y, Math.hypot(x, y) / p.mx > 0.965 ? 'rd' : f.col); }
        const [px, py] = spiroPt(f, p.th); e.penX = p.g.x + px * p.g.s; e.penY = p.g.y + py * p.g.s;
        if (p.th >= f.per) spiroLet(e);
      }
    },
    onDeath(e) { if (e.pen) spiroLet(e); },
    draw(e) { drawSeer(e); if (e.pen) glowDot(e.penX, e.penY, 6, 'rgba(255,246,220,0.85)'); } });
}
function spiroLet(e) { const g = e.pen.g; g.hang = false; g.vy = 30; g.ds = 0.0065; g.w = e.fi % 2 ? 0.28 : -0.28; e.pen = null; e.next = e.t + 1.9; }

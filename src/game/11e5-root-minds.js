// ---------- Dec 2: the Root's last two phases, rebuilt as crafted figures ----------
// TWIN MINDS (stage 3): bare, the seed's mind splits into two lobes of light, one each side, and every figure it
// thinks comes out twice, mirrored, so the field is always symmetric about the seed and you can read one half off
// the other. Four figures in turn, each with a breath before it: mirror roses, a double helix, interference rings
// with a gap on you, and synapse arcs that hang and then turn on you. The stumps of its roots throw branches.
// ROOT CUT (stage 5): cut free, the seed sows a sunflower head that turns as it grows (the spirals open into lanes),
// then the cross of light turns over the screen with four arms of seeds trailing between its beams, so the whole
// field turns as one and you ride the wedge behind a beam. Below 40% it sings: two braided arms between the heads.
// Pink, gold and cyan seeds all graft; red thorns sit at the points and edges, as in the rest of Stage 5.

// the two lobes of the mind, left and right of the seed
function rtLobes(e) { const b = Math.sin(e.t * 1.7) * 3; return [[e.x - 52, e.y + 6 + b], [e.x + 52, e.y + 6 - b]]; }

// ---- stage 3: TWIN MINDS ----
const RT_MIND_LEN = [7.6, 6.6, 6.6, 6.6], RT_REST_S = 0.9;
function rtMindStart(e) { e.mf = 0; e.mfT = 0; e.mfA = 0; e.mfN = 0; e.pens = []; e.stumpT = 1.8; e.brT = 1.5; }
// a rose r = cos(k th) drawn by a pen at a lobe; the right lobe's is the mirror of the left's. Held while drawn,
// then let go: the two drift apart, turn opposite ways and grow, so the petals open into rooms.
function rtRose(e, side, k, col) {
  const g = geoFig(e.x + side * 66, e.y + 70, 40, { hang: true, follow: e, fox: side * 66, foy: 70 });
  e.pens.push({ g, side, k, col, th: 0, end: k % 2 ? Math.PI : TAU, n: 0 });
}
function rtPenTick(e, dt) {
  for (const p of e.pens) {
    const N = p.k % 2 ? 52 : 72, step = p.end / N, upto = Math.min(p.end, p.th + dt / 1.1 * p.end);
    while (p.th < upto) {
      p.th += step; const r = Math.cos(p.k * p.th), x = r * Math.cos(p.th - Math.PI / 2), y = r * Math.sin(p.th - Math.PI / 2);
      s5held(p.g, p.side * x, y, Math.abs(r) > 0.965 ? 'rd' : p.col);
    }
    const r = Math.cos(p.k * p.th); p.px = p.g.x + p.side * r * Math.cos(p.th - Math.PI / 2) * p.g.s; p.py = p.g.y + r * Math.sin(p.th - Math.PI / 2) * p.g.s;
    if (p.th >= p.end) { const g = p.g; g.follow = null; g.hang = false; g.vy = 40; g.vx = p.side * 10; g.w = p.side * 0.34; g.ds = 0.004; p.done = true; }
  }
  e.pens = e.pens.filter(p => !p.done);
}
function rtMind(e, dt) {
  e.mfT += dt;
  if (e.mfT > RT_MIND_LEN[e.mf]) { e.mf = (e.mf + 1) % 4; e.mfT = 0; e.mfA = 0; e.mfN = 0; }
  rtPenTick(e, dt);
  const [L, R] = rtLobes(e), tt = e.mfT - RT_REST_S, live = tt > 0 && e.mfT < RT_MIND_LEN[e.mf] - 0.5;
  if (live) {
    e.mfA -= dt;
    if (e.mf === 0) {
      // MIRROR ROSES: a five-petal rose each side, pink and cyan; then an eight-petal pair in gold
      if (e.mfN < 2 && tt > e.mfN * 3.3) { const k = e.mfN ? 4 : 5; rtRose(e, -1, k, e.mfN ? 'gd' : 'pk'); rtRose(e, 1, k, e.mfN ? 'gd' : 'cy'); e.mfN++; sfx.ping(); }
    } else if (e.mf === 1) {
      // DOUBLE HELIX: each lobe runs a braided pair of strands down a heading that sways in and out; the two sides
      // mirror, so the helices cross under the seed and part again
      while (e.mfA <= 0) {
        e.mfA += 0.14; e.mfN++;
        const h = Math.PI / 2 - 0.7 * Math.cos(tt * 0.95), sp = 92 * s5k();
        [[L, h, 'pk'], [R, Math.PI - h, 'cy']].forEach(([[x, y], a, c]) => {
          for (const [ph, col] of [[0, c], [Math.PI, e.mfN % 9 === 0 ? 'rd' : 'gd']]) s5seed(x, y, a, 92, col, { hx: { ox: x, oy: y, a, ph, d: 0, sp } });
        });
      }
    } else if (e.mf === 2) {
      // INTERFERENCE: the lobes take turns with rings with a seed missing, the gap on you; the seeds either
      // side of the gap are thorns. Two sources a lobe apart lay rings over rings, and the gaps are where they agree.
      if (e.mfA <= 0) {
        e.mfA = 0.85; const side = e.mfN++ % 2, [x, y] = side ? R : L, n = 30, a0 = aim(x, y);
        for (let i = 1; i < n; i++) s5seed(x, y, a0 + i * TAU / n, 72, i === 1 || i === n - 1 ? 'rd' : side ? 'pk' : 'gd');
      }
    } else {
      // SYNAPSE: each lobe throws an arc of seeds that brakes and hangs, then every seed of it turns on you at once,
      // so each arc comes back as a closing fan; the lobes alternate and the arcs turn a step each time
      if (e.mfA <= 0) {
        e.mfA = 0.9; const side = e.mfN++ % 2, [x, y] = side ? R : L, s = side ? 1 : -1;
        const c = Math.PI / 2 + s * (0.55 + 0.25 * Math.sin(e.mfN * 0.9));
        for (let i = -4; i <= 4; i++) s5seed(x, y, c + i * 0.17, 200, i === 0 ? 'rd' : side ? 'gd' : 'cy', { acc: -200 / 1.05, minS: 0, stop: 1.5, goS: 140 });
      }
    }
  }
  // the breath: a slow gold ring from the seed while the lighter figures run
  if (e.mf === 0 || e.mf === 3) {
    e.brT -= dt;
    if (e.brT <= 0) { e.brT = 3.1; e.br = (e.br || 0) + 1; for (let i = 0; i < 12; i++) s5seed(e.x, e.y + 8, (e.br % 2 ? TAU / 24 : 0) + i * TAU / 12, 58, i % 3 ? 'gd' : 'rd'); }
  }
  // the stumps of its roots throw branches, a crossed pair at a time
  e.stumpT -= dt;
  if (e.stumpT <= 0) {
    e.stumpT = 2.7; e.st3 = ((e.st3 || 0) + 1) % 2;
    for (const i of e.st3 ? [0, 3] : [1, 2]) { const P = rtLimb(e, i), [x, y] = P.pts[2]; rtBranch(x, y, aim(x, y) + (x < e.x ? 0.25 : -0.25), 92, 2); }
  }
}

// ---- stage 5: ROOT CUT ----
const RT_CUT_LEN = 12.2, RT_CROSS_AT = 5.8;
function rtCutStart(e) { e.c5 = 0; e.headN = 0; e.beams = []; e.songT = 0.5; e.songA = 0; }
// a sunflower head sown round the seed: 130 seeds at the golden angle, held while it fills, then let go to grow and
// turn as one, so its 13 and 21 spirals open out into lanes. Gold and pink pick out the 13; two of the 21 are thorns.
function rtHead(e, flip) {
  const g = geoFig(e.x, e.y + 8, 5.2, { hang: true, follow: e, fox: 0, foy: 8 });
  for (let n = 10; n <= 140; n++) later(n * 0.006, () => {
    if (bossRef !== e || g.dead) return;
    const a = flip * n * S5_GOLDEN, r = Math.sqrt(n), m21 = n % 21;
    s5held(g, Math.cos(a) * r, Math.sin(a) * r, m21 === 0 || m21 === 10 ? 'rd' : n % 13 < 6 ? 'gd' : 'pk');
  });
  later(1.25, () => { if (bossRef !== e) return; g.follow = null; g.hang = false; g.vy = 24; g.w = flip * 0.28; g.ds = 0.0062; });
}
function rtCut(e, dt) {
  e.c5 += dt; if (e.c5 > RT_CUT_LEN) { e.c5 -= RT_CUT_LEN; e.headN = 0; }
  const c = e.c5, low = e.hp < e.maxhp * 0.4;
  // GERMINATION: one head each time round, turning the other way from the last
  if (c < RT_CROSS_AT && e.headN < 1 && c > 0.5) { e.headF = -(e.headF || -1); rtHead(e, e.headF); e.headN++; sfx.ping(); }
  // the cross of light: four beams turning, and four arms of seeds streaming out between them, so the whole field
  // turns as one; the cross turns the other way each time round
  if (c >= RT_CROSS_AT && e.beams.length === 0 && !e.crossed) {
    e.crossed = true; const dir = (e.crossN = (e.crossN || 0) + 1) % 2 ? 1 : -1, av = dir * (low ? 0.26 : 0.22);
    for (let i = 0; i < 4; i++) e.beams.push(laser(e, { a: e.crossA + i * Math.PI / 2, av, warn: 1.3, burn: 4.2, w: 6, col: '#ffe0e4', quiet: i > 0 }));
    e.crossA += av * 4.2 + Math.PI / 4; e.armT = 0; e.armN = 0;
  }
  if (c < RT_CROSS_AT) e.crossed = false;
  e.beams = e.beams.filter(h => !h.dead);
  if (e.beams.length && e.beams[0].lit) {
    e.armT -= dt;
    while (e.armT <= 0) {
      e.armT += 0.13; e.armN++; const lead = Math.sign(e.beams[0].av) * 0.25;
      e.beams.forEach((h, i) => s5seed(e.x, e.y, h.a + Math.PI / 4 + lead, 140, e.armN % 5 === 0 ? 'rd' : i % 2 ? 'gd' : 'cy'));
    }
  }
  // the song, below 40%: two braided arms turning between the heads (quiet while the cross burns)
  if (low && c < RT_CROSS_AT - 0.4) {
    e.songT -= dt;
    while (e.songT <= 0) {
      e.songT += 0.17; e.songA += 0.17 * 0.62; const sp = 84 * s5k();
      for (const o of [0, Math.PI]) { const a = e.songA + o; for (const [ph, col] of [[0, 'pk'], [Math.PI, 'cy']]) s5seed(e.x, e.y + 8, a, 84, col, { hx: { ox: e.x, oy: e.y + 8, a, ph, d: 0, sp } }); }
    }
  }
  // the crown, blind now, still drips thorns
  e.patT += dt;
  if (e.patT > 2.4) { e.patT = 0; const [cx, cy] = rtCrown(e); for (let i = 0; i < 2; i++) s5seed(cx + (Math.random() - 0.5) * 320, cy + 70, Math.PI / 2, 62, 'rd'); }
}
// the rage ring holds off while the cross burns, so the turning field stays readable
function rtRage(e) { if (e.stage === 5 && e.c5 >= RT_CROSS_AT - 0.5) return; for (let i = 0; i < 12; i++) s5seed(e.x, e.y, (e.rageRot || 0) + i * TAU / 12, 72, i % 2 ? 'rd' : 'gd', { av: 0.5, avT: 1.2 }); }

// the lobes and the pens, drawn over the seed while the mind is bare
function rtMindDraw(e) {
  if (e.stage !== 3 || e.phase !== 'fight') return;
  for (const [x, y] of rtLobes(e)) { glowDot(x, y, 16 + 3 * Math.sin(t * 5 + x), 'rgba(214,190,255,0.55)'); glowDot(x, y, 6, 'rgba(255,246,255,0.9)'); }
  for (const p of e.pens || []) if (p.px !== undefined) glowDot(p.px, p.py, 6, 'rgba(255,246,220,0.85)');
}

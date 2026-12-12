// ---------- HELIOSTAT (v36), Stage 3's guardian, in place of the Corona ----------
// A deep, heavily plated sun battleship that has learned to hold sunlight, run through with conduits and the hive's
// veins. A great lens tower stands amidships over a caged sun, and a flock of mirror satellites flies round the screen.
//  phase 1, the mirrors: every few seconds the lens throws a beam to a satellite, which bounces it to another, which
//    throws it at you, so the beam comes in from anywhere on the screen. The lens spits fans of sun diamonds, the
//    shoulder turrets cross needles and the flank pods fire. The hull is shut; only the satellites take damage.
//  phase 2, the reactor: with every satellite gone, the hull halves slide apart and the caged sun is the target. It
//    throws sunspots that burst into rings of diamonds, star shells, and a slow wheel of beams.
//  phase 3, supernova: the halves split wider and everything comes faster: prominences, spokes, sweeping beams,
//    flares, and a great wide beam straight out of the core.
// Positions are game units from the ship's centre; sprites are drawn at HS_K (one texel of the Gemini art is one
// unit). Dec 2 (Pat): the ship, reactor and satellites are Pat's no-reference Gemini redraw.
const HS_K = ENEMY_S * BOSS_S, HS_SATS = 5, HS_Y = 186;
const HS = { lens: [0, -35], core: [0, 24], tur: [73, -24], pod: [80, 62], col: '#ffc04a',
  cans: [[-54, -103], [-19, -105], [19, -105], [54, -103]] };
// a satellite's flight: a slow figure over the middle of the screen, each on its own phase
function hsSatPath(n, T) {
  const k = n.i / HS_SATS;
  return [180 + Math.sin(T * (0.31 + k * 0.12) + k * 7.3) * 148, 270 + Math.sin(T * (0.43 + k * 0.09) + k * 4.1 + 1) * 104];
}
// one link of a bounced beam: from src (plus an offset) to a satellite, kept on it as both move
function hsLink(src, ox, oy, to, o) {
  const x = src.x + ox, y = src.y + oy;
  const h = laser(src, Object.assign({ ox, oy, a: Math.atan2(to.y - y, to.x - x), len: Math.hypot(to.x - x, to.y - y), warn: 0.8, burn: 2.4, w: 3, col: HS.col, track: false, quiet: true }, o || {}));
  h.feed = true; h.to = to; to.inBeam = Math.max(to.inBeam || 0, h.warn + h.burn); return h;
}
// the lens throws a beam down a chain of satellites, and the last one throws it at you
function hsBounce(e, chain) {
  if (!chain.length) return;
  hsLink(e, HS.lens[0], HS.lens[1], chain[0], { quiet: false });
  for (let i = 1; i < chain.length; i++) hsLink(chain[i - 1], 0, 0, chain[i]);
  const last = chain[chain.length - 1], swing = (player.x < last.x ? -1 : 1) * (e.stage3 ? 0.4 : 0.22);
  laser(last, { warn: 0.8, burn: 2.4, w: 3.5, col: HS.col, av: swing, lock: 0.6, quiet: true });
  e.lensHot = 1;
}
// a sunspot: a slow glowing orb that brakes, then bursts into a ring of sun diamonds with a gap toward you
function hsSunspot(x, y, a, n, spd) {
  const b = eshotX(x, y, a, spd || 120, { acc: -110, minS: 14, pop: 1.05, onPop: (s) => {
    const off = gapOn(s.x, s.y, n);
    for (let i = 1; i < n; i++) eshotX(s.x, s.y, off + i * TAU / n, 74, { look: 3 });
    spark(s.x, s.y, 6, '#ffd27a', 90);
  } });
  if (b) { b.look = 2; b.r = 5.5; }
  return b;
}
// the Heliostat's own versions of the star's patterns, all in sun diamonds
function hsStar(x, y, rot) { for (let i = 0; i < 10; i++) { const a = rot + i * TAU / 10; eshotX(x, y, a, 78, { look: 3 }); eshotX(x, y, a + TAU / 20, 108, { look: 3 }); } }
function hsSpokes(x, y, n, rot) { for (let i = 0; i < n; i++) { const a = rot + i * TAU / n; for (let j = 0; j < 3; j++) eshotX(x, y, a, 84 + j * 22, { look: j ? 3 : 5 }); } }
function hsProminence(x, y, a) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) eshotX(x, y, a, 120 - i * 9, { av: s * 1.7, avT: 1.25, look: 3 }); }
function startHeliostat() {
  holdTimeline = true;
  const m = spawn({ type: 'helio', name: 'THE HELIOSTAT', song: 'bcorona', x: 180, y: -130, hp: 260, boss: true, big: true, score: 50000, phase: 'enter', stage: 1,
    split: 0, splitTo: 0, lensHot: 0, beamT: 2.2, volley: 0, fanT: 1.5, batT: 2, podT: 3, shotT: 1, t2: 2, t3: 3, lzT: 3, wideT: 3, spin: 0, childMax: 0,
    boxes: [[0, -8 / HS_K, 62 / HS_K], [0, 52 / HS_K, 40 / HS_K], [-72 / HS_K, -12 / HS_K, 24 / HS_K], [72 / HS_K, -12 / HS_K, 24 / HS_K]],
    update(e, dt) {
      e.t += dt; e.spin += dt * (e.stage === 3 ? 1.6 : 0.8);
      e.lensHot = Math.max(0, e.lensHot - dt * 0.6);
      e.split += (e.splitTo - e.split) * Math.min(1, dt * 2.2);
      // every link of a bounced beam stays on its satellite as both move, and dies with it
      for (const h of hazards) if (h.feed) {
        if (h.to.dead || h.src.dead) { h.dead = true; continue; }
        const [x, y] = h.pos(); h.a = Math.atan2(h.to.y - y, h.to.x - x); h.len = Math.hypot(h.to.x - x, h.to.y - y);
      }
      if (e.phase === 'enter') {
        e.y += (HS_Y - e.y) * Math.min(1, dt * 0.9); e.invuln = true;
        if (e.y > HS_Y - 8 && !(cine && cine.t < CINE_LEN)) {
          e.phase = 'fight'; e.t = 0; e.hp = 0; e.maxhp = 0; e.childMax = HS_SATS * 36;
          showBanner('THE MIRRORS', 'SHOOT DOWN THE SATELLITES', '#ffc04a', 2.2);
          for (let i = 0; i < HS_SATS; i++) {
            const fromX = i % 2 ? 400 : -40, fromY = 120 + i * 50;
            spawn({ type: 'hs_sat', part: true, bigPart: true, parent: e, i, x: fromX, y: fromY, x0: fromX, y0: fromY, inT: 0, T: 0, rot: 0, hp: 36, score: 3000, boxes: [[0, 0, 15 / HS_K]],
              update(n, dt) {
                // a satellite caught in a beam slows to a crawl, so the bounce reads
                n.inBeam = Math.max(0, (n.inBeam || 0) - dt);
                n.T += dt * (n.inBeam > 0 ? 0.25 : 1); n.inT = Math.min(1, n.inT + dt * 0.6);
                const [px, py] = hsSatPath(n, n.T), u = n.inT * n.inT * (3 - 2 * n.inT);
                n.x = n.x0 + (px - n.x0) * u; n.y = n.y0 + (py - n.y0) * u;
                const out = hazards.find(q => q.src === n && q.laser);
                n.rot = out ? lerpAng(n.rot, out.a, Math.min(1, dt * 10)) : n.rot + dt * 0.7;
              },
              onDeath(n) {
                const mm = n.parent; explode(n.x, n.y, 1.4, '#cfe8ff'); spark(n.x, n.y, 14, '#e8f6ff', 160);
                if (!enemies.some(o => o.parent === mm && o.type === 'hs_sat' && !o.dead && o !== n)) hsOpen(mm); // v52: a stolen plate is a child too, so count only mirrors
                else showToast('A MIRROR FALLS', '#ffc04a');
              },
              draw() {} });
          }
        }
        return;
      }
      e.x = 180 + Math.sin(e.t * 0.3) * (e.stage === 1 ? 20 : 40);
      e.y = HS_Y + Math.sin(e.t * 0.55) * 8;
      const lx = e.x + HS.lens[0], ly = e.y + HS.lens[1];
      // the shoulder turrets cross needles in from both sides, and the flank pods fire triple shots, in every phase
      e.batT -= dt;
      if (e.batT <= 0) {
        e.batT = e.stage === 3 ? 2.2 : 2.8;
        for (const sd of [-1, 1]) { const x = e.x + sd * (HS.tur[0] + e.split), y = e.y + HS.tur[1]; for (let k = 0; k < 3; k++) eshotX(x, y, Math.PI / 2 - sd * (0.45 - k * 0.12), 140 + k * 12, { look: 5 }); }
      }
      e.podT -= dt;
      if (e.podT <= 0) {
        e.podT = e.stage === 1 ? 3.4 : 4.2; const sd = (e.podN = -(e.podN || 1));
        const x = e.x + sd * (HS.pod[0] + e.split), y = e.y + HS.pod[1], c = aim(x, y);
        for (let j = 0; j < 3; j++) later(j * 0.12, () => { if (bossRef === e) for (const k of [-0.16, 0, 0.16]) eshotX(x, y, c + k, 150, { look: 1 }); });
      }
      if (e.stage === 1) {
        const sats = enemies.filter(o => o.parent === e && o.type === 'hs_sat' && !o.dead && o.inT >= 1);
        // the lens and the satellites: a beam bounced through two of them, from wherever they are
        e.beamT -= dt;
        if (e.beamT <= 0 && sats.length) {
          const n = sats.length; e.beamT = n > 3 ? 4.6 : n > 1 ? 4 : 3.4; e.volley++;
          const free = sats.filter(o => !(o.inBeam > 0));
          if (free.length) {
            const a = free[(Math.random() * free.length) | 0];
            const rest = free.filter(o => o !== a).sort((p, q) => Math.abs(q.x - a.x) - Math.abs(p.x - a.x));
            hsBounce(e, rest.length ? [a, rest[0]] : [a]);
            // with plenty of mirrors left, every third volley feeds a second, short bounce at the same time
            if (e.volley % 3 === 0 && rest.length > 1) hsBounce(e, [rest[rest.length - 1]]);
          }
        }
        // Dec 4 (Pat: fill the thin stretches): the lens breathes slow turning rings of sun diamonds while the beams
        // bounce, and every seven seconds a flare sweeps your band of the screen, burning a clean lane through them
        e.rgT = (e.rgT ?? 1) - dt;
        if (e.rgT <= 0) { e.rgT = 1.8; e.rgN = (e.rgN || 0) + 1; ringX(lx, ly, 16, 70, e.rgN * 0.23, { av: e.rgN % 2 ? 0.35 : -0.35, avT: 2.2, look: 3 }); }
        e.flT = (e.flT ?? 5) - dt;
        if (e.flT <= 0) { e.flT = 7; flare(clamp(player.y, 280, 580), { quiet: true, warn: 1.5 }); }
        // fans of sun diamonds from the lens
        e.fanT -= dt;
        if (e.fanT <= 0) { e.fanT = 2.1; const c = aim(lx, ly); for (let k = -2; k <= 2; k++) eshotX(lx, ly, c + k * 0.2, 118 - Math.abs(k) * 6, { look: 3 }); }
      } else if (e.stage === 2) {
        const cx = e.x + HS.core[0], cy = e.y + HS.core[1];
        e.shotT -= dt; e.t2 -= dt; e.lzT -= dt;
        if (e.shotT <= 0) { e.shotT = 1.8; const c = aim(cx, cy); for (const k of [-0.45, 0.45]) hsSunspot(cx, cy, c + k, 9); }
        if (e.t2 <= 0) { e.t2 = 3.4; hsStar(cx, cy, e.spin); }
        if (e.lzT <= 0) { e.lzT = 7; e.lzN = (e.lzN || 0) + 1; laserSpokes(e, 4, { oy: HS.core[1], a: aim(cx, cy) + Math.PI / 4, av: (e.lzN % 2 ? 1 : -1) * 0.38, burn: 2.6, w: 4, col: '#ffb347' }); }
      } else {
        const cx = e.x + HS.core[0], cy = e.y + HS.core[1];
        e.shotT -= dt; e.t2 -= dt; e.t3 -= dt; e.wideT -= dt;
        const wide = hazards.some(h => h.src === e && h.wide);
        if (e.shotT <= 0) { e.shotT = 1.3; e.alt = (e.alt || 0) + 1; if (e.alt % 2) for (let i = 0; i < 3; i++) hsProminence(cx, cy, e.spin + i * TAU / 3); else hsSpokes(cx, cy, 12, e.spin); }
        if (e.t2 <= 0) {
          e.t2 = 3; e.fl3 = (e.fl3 || 0) + 1;
          if (e.fl3 % 2) flare(clamp(player.y, 260, 600), { quiet: true, warn: 1.2 });
          else if (!wide) { const side = player.x < e.x ? 1 : -1; laser(e, { oy: HS.core[1], a: Math.PI / 2 + side * 0.3, av: side * 0.45, warn: 1, burn: 2, w: 4, col: '#ffb347', sow: 0.26, step: 60 }); }
        }
        if (e.t3 <= 0) { e.t3 = 2.6; hsSunspot(cx, cy, aim(cx, cy), 11, 140); }
        // the core's own beam: a great wide shaft of sunlight that follows you while it charges, then drifts
        if (e.wideT <= 0) {
          e.wideT = 6.8; const side = player.x < e.x ? -1 : 1;
          const h = laser(e, { oy: HS.core[1] + 14, warn: 1.5, lock: 1.15, burn: 2.6, w: 13, col: '#ffe08a', av: side * 0.1 });
          h.wide = true; shake = Math.max(shake, 0.3);
        }
      }
    },
    rageFire(e) { for (let i = 0; i < 12; i++) eshotX(e.x, e.y + HS.core[1], (e.rageRot || 0) + i * TAU / 12, 92, { look: 3 }); },
    onZero(e) {
      if (e.stage !== 2) return false;
      e.stage = 3; e.stage3 = true; e.hp = e.maxhp = 220; e.shotT = 0.8; e.t2 = 1.5; e.t3 = 1; e.wideT = 2.4; e.splitTo = 40;
      cancelBullets(); hazards = []; flash = Math.max(flash, 0.4); shake = Math.max(shake, 0.5);
      showBanner('SUPERNOVA', 'THE SUN IS BREAKING ITS CAGE', '#fff0b0', 2.2);
      return true;
    },
    onDeath(e) {
      for (const o of enemies) if (o !== e && !o.dead) { o.dead = true; explode(o.x, o.y, o.big ? 1.4 : 0.8); }
      hazards = []; flash = Math.max(flash, 0.1);
      // v55: Sunfall: the halves blow off and the caged sun goes nova as your ship punches out of it
      e.split += hsDyingSplit(e); sunfallStart(e);
      bigBlast(e.x, e.y, 30, 8); cancelBullets(); bossRef = null;
      startVictory(e);
    },
    draw: drawHeliostat });
  bossRef = m;
  bossIntro(m, 'STAGE 3 GUARDIAN', 'It catches the sun and throws it', '#ffb347');
}
// every satellite gone: the hull splits and the reactor is bare
function hsOpen(e) {
  e.stage = 2; e.invuln = false; e.childMax = 0; e.hp = e.maxhp = 260; e.splitTo = 26; e.shotT = 1.4; e.t2 = 2.5; e.lzT = 3.5;
  e.boxes = [[0, HS.core[1], 28]];
  cancelBullets(); hazards = hazards.filter(h => h.src !== e); shake = Math.max(shake, 0.5); sfx.alarm();
  showBanner('THE HULL SPLITS', 'STRIKE THE CAGED SUN', '#ffb347', 2.2);
}
// ---------- drawing ----------
function hsSpr(k, x, y, rot, flip) { ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -HS_K : HS_K, HS_K); spr(k, 0, 0, 1, rot || 0.0001); ctx.restore(); }
function hsGlow(k, x, y, rot, flip, a) { if (!artOk(k)) return; ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -HS_K : HS_K, HS_K); sprGlow(k, 0, 0, 1, rot || 0.0001, a); ctx.restore(); }
function hsSatFrame(a) { return ((Math.round(a / (TAU / 32)) % 32) + 32) % 32; }
function drawHeliostat(e) {
  if (!artOk('st_hs_hullL')) { fallbackBlob(e.x, e.y, 40, '#7d8ba8'); return true; }
  const hot = e.stage === 3 ? 1 : e.stage === 2 ? 0.6 : 0.2;
  // engine flames behind the four cans at the stern
  for (const [fx, fy] of HS.cans) glowDot(e.x + fx + (fx > 0 ? e.split : -e.split), e.y + fy, 7 + Math.sin(t * 22 + fx) * 1.5, 'rgba(255,170,80,0.5)');
  // the reactor between the halves, once they part
  if (e.split + hsDyingSplit(e) > 1) {
    const cx = e.x + HS.core[0], cy = e.y + HS.core[1];
    ctx.globalCompositeOperation = 'lighter';
    if (PIX) pxGlow(cx, cy, 70 + 24 * hot + 6 * Math.sin(t * 4), 'rgba(255,170,60,' + (0.3 + 0.3 * hot).toFixed(2) + ')');
    ctx.globalCompositeOperation = 'source-over';
    hsSpr('st_hs_core', cx, cy, 0); hsGlow('st_hs_core_glow', cx, cy, 0, false, 0.5 + 0.5 * hot + 0.2 * Math.sin(t * 6));
    heartGlow(cx, cy, 22 + 8 * hot + Math.sin(t * 9) * 3, 0.3 + 0.2 * hot);
  }
  const sp = e.split + hsDyingSplit(e);   // v55: pried apart as it dies
  const ga = 0.4 + 0.3 * Math.sin(t * 4) + (e.rage ? 0.4 : 0) + e.lensHot * 0.6;
  // Dec 2 (Pat): shut, the hull is drawn whole, with no seam; the halves take over once they start to part
  if (sp < 0.5 && artOk('st_hs_hull')) { hsSpr('st_hs_hull', e.x, e.y, 0); hsGlow('st_hs_hull_glow', e.x, e.y, 0, false, ga); }
  else {
    hsSpr('st_hs_hullL', e.x - sp, e.y, 0); hsSpr('st_hs_hullR', e.x + sp, e.y, 0);
    hsGlow('st_hs_hullL_glow', e.x - sp, e.y, 0, false, ga); hsGlow('st_hs_hullR_glow', e.x + sp, e.y, 0, false, ga);
  }
  hsDyingLight(e);
  // the lens charges before it throws a beam
  const lx = e.x + HS.lens[0], ly = e.y + HS.lens[1], z = hazards.find(q => q.src === e && q.feed);
  if (z && z.t < z.warn) glowDot(lx, ly, 7 + 15 * (z.t / z.warn), 'rgba(255,200,100,0.85)');
  else if (e.stage === 1) glowDot(lx, ly, 7 + 2 * Math.sin(t * 5), 'rgba(255,190,90,0.4)');
  // the core gathers itself before the wide beam
  const wz = hazards.find(q => q.src === e && q.wide);
  if (wz && wz.t < wz.warn) glowDot(e.x + HS.core[0], e.y + HS.core[1] + 14, 10 + 26 * (wz.t / wz.warn), 'rgba(255,230,150,0.8)');
  // the mirror satellites
  for (const n of enemies) if (n.parent === e && n.type === 'hs_sat' && !n.dead) {
    const lit = n.inBeam > 0;
    // v2: a satellite about to receive a bounce beam lights up as it charges, like the lens does, so the
    // player reads the chain before the first link fires
    if (stageV2) { const inc = hazards.find(q => q.to === n && q.laser); if (inc && inc.t < inc.warn) glowDot(n.x, n.y, 7 + 15 * (inc.t / inc.warn), 'rgba(255,210,120,0.85)'); }
    if (lit) glowDot(n.x, n.y, 16 + Math.sin(t * 18 + n.i) * 2, 'rgba(255,210,120,0.45)');
    // Dec 7 (art rule 1): the dish turns through 32 turn frames made on the art grid (tools/art/fx/sat_turns.py),
    // each drawn upright, never rotated on the canvas
    const sf = hsSatFrame(n.rot + Math.PI / 2), sk = artOk('st_hs_sat_r' + sf) ? 'st_hs_sat_r' + sf : null;
    if (sk) { hsSpr(sk, n.x, n.y, 0); hsGlow(sk + '_glow', n.x, n.y, 0, false, lit ? 1.2 : 0.4 + 0.3 * Math.sin(t * 5 + n.i)); }
    else {
      hsSpr('st_hs_sat', n.x, n.y, n.rot + Math.PI / 2);
      hsGlow('st_hs_sat_glow', n.x, n.y, n.rot + Math.PI / 2, false, lit ? 1.2 : 0.4 + 0.3 * Math.sin(t * 5 + n.i));
    }
    const r = hazards.find(q => q.src === n && q.laser && !q.feed);
    if (r) glowDot(n.x, n.y, r.t < r.warn ? 6 + 10 * r.t / r.warn : 13 + Math.sin(t * 20) * 2, 'rgba(255,225,150,0.8)');
  }
  return true;
}

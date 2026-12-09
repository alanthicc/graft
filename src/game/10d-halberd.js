// ---------- the HALBERD FLEET (v42), the Stage 1 mid-boss ----------
// Three halberd-nosed gunships, each one taken further by the graft: the first is clean steel with flesh only in
// its seams, the second has one engine swallowed, the third has burst blades and an eye where its gem was.
// They weave a figure eight together, noses on you, and each one now and then twirls a full turn and sprays a
// spiral as it spins. Plain pink shots only: the fleet has no colour of its own.
//  the clean ship fires aimed fans of rice; the swallowed one lobs slow spreads of orbs; the eyed one throws rings
//  with a gap toward you. As ships fall the rest weave faster and fire sooner, and the last one also spins more.
// The fleet is one boss (the controller, invisible) with the three ships as its parts; when the last ship's health
// runs out, the controller dies on that ship's spot, so the staged death plays on the ship you shot down.
const HB_K = ENEMY_S * BOSS_S;
const HF_HP = 110, HF_N = 3;
// Dec 7 (Halberd scene): the ships are 1.5x the old size (tools/art/fx/halberd_scene.py) and turn through 32 turn
// frames (hf_turns.py); HF_G scales every offset that was measured on the old ship
const HF_G = 1.5;
// a flak shell (kept for the escort that comes before the fleet): brakes to a stop, then bursts into a ring of
// diamonds with one gap facing you
function hbFlak(x, y, a, n, spd) {
  const b = eshotX(x, y, a, spd || 160, { acc: -180, minS: 12, pop: 0.85, onPop: (s) => {
    const off = gapOn(s.x, s.y, n);
    for (let i = 1; i < n; i++) eshotX(s.x, s.y, off + i * TAU / n, 80, { look: 3 });
    spark(s.x, s.y, 5, '#ffd27a', 70);
  } });
  if (b) { b.look = 2; b.r = 5; }
  return b;
}
function startMidboss() {
  holdTimeline = true;
  showNamePlate('HALBERD FLEET', 'SENTINEL', 'A GUNSHIP FLEET IS CLOSING', '#ff6b7e', 2.4); sfx.alarm();
  later(2.2, startHalberd);
}
function hfAlive(h) { return enemies.filter(o => o.parent === h && o.fleet && !o.dead); }
// where ship i sits on the figure eight at weave phase u
function hfSpot(i, u) { const a = u + i * TAU / HF_N; return [180 + Math.sin(a) * 108, 204 + Math.sin(2 * a) * 62]; }   // Dec 7: lower and taller for the bigger ships, so hulls clear the boss bar and seldom overlap
function startHalberd() {
  const h = spawn({ type: 'halberd', name: 'HALBERD FLEET', x: 180, y: 150, hp: 0, maxhp: 0, invuln: true, armor: true, boss: true, big: true, noTouch: true, score: 9000,
    phase: 'enter', stage: 1, stages: HF_N, life: 0, childMax: HF_N * HF_HP, weave: 0, boxes: [], enterT: 0,
    update(e, dt) {
      e.t += dt;
      const live = hfAlive(e);
      if (e.phase === 'enter') { e.enterT += dt; if (e.enterT > 1.8) { e.phase = 'fight'; e.t = 0; } }
      else if (e.phase === 'fight') {
        e.life += dt;
        // v46, the curtain call: every so often the fleet breaks off the eight into a line. The outer ships rain red
        // columns that slowly close in and open out, while the middle one sweeps a pink fan across the gap
        if (e.curtain > 0) {
          e.curtain -= dt;
          if (e.curtain <= 0) { e.cT = 11; for (const s of live) s.role = undefined; }
        } else {
          e.cT = (e.cT ?? 7) - dt;
          if (e.cT <= 0 && live.length) {
            e.curtain = 6;
            const byX = live.slice().sort((a, b) => a.x - b.x), roles = [[0], [-1, 1], [-1, 0, 1]][byX.length - 1];
            byX.forEach((s, i) => { s.role = roles[i]; s.cAge = 0; s.cFire = 0.8; s.spin = 0; });
            showToast('CURTAIN CALL', '#ffd79a');
          }
          e.weave += dt * [0, 0.95, 0.72, 0.56][live.length];
        }
        if (e.life > 60) { e.phase = 'leave'; showToast('THE FLEET PULLED BACK', '#7f9c94'); }
      } else if (e.phase === 'leave' && live.every(s => s.y < -90)) {
        e.gone = true; for (const o of enemies) if (o.parent === e) o.gone = true;
        bossRef = null; holdTimeline = false;
      }
      e.stage = 1 + HF_N - live.length;
    },
    onDeath(e) {
      for (const o of enemies) if (o.parent === e && !o.dead) { o.dead = true; explode(o.x, o.y, 1.2); }
      bigBlast(e.x, e.y, 30, 8); cancelBullets(); bossRef = null;
      later(1.5, () => { holdTimeline = false; showBanner('FLEET DOWN', '', '#ffb347', 2); });
    },
    draw: drawHfDying });
  for (let i = 0; i < HF_N; i++) {
    const [x0] = hfSpot(i, 0);
    spawn({ type: 'hb_ship', fleet: true, part: true, bigPart: true, parent: h, v: i, x: x0, y: -80 - i * 40, hp: HF_HP, score: 4000,
      rot: 0, spin: 0, spinT: 3.2 + i * 1.6, fireT: 1.6 + i * 0.5, kick: 0, sprayK: 0,
      boxes: [[0, -6 * HF_G / HB_K, 25 * HF_G / HB_K]],
      update: hfShip, onZero: hfLast, onDeath: hfDown, draw: drawHfShip });
  }
  bossRef = h;
}
function hfShip(s, dt) {
  const c = s.parent; s.t += dt; s.kick = Math.max(0, s.kick - dt * 4); if (s.hardT > 0) s.hardT -= dt;
  const live = hfAlive(c), n = live.length, pace = [0, 0.55, 0.78, 1][n];
  // fly: down onto the eight, round it, or back up and away
  if (c.phase === 'leave') { s.y -= 120 * dt; s.rot = lerpAng(s.rot, 0, dt * 3); return; }
  if (c.curtain > 0 && s.role !== undefined && c.phase === 'fight') return hfCurtain(s, dt);
  const [tx, ty] = hfSpot(s.v, c.weave), k = c.phase === 'enter' ? 2.2 : 6;
  s.x += (tx - s.x) * Math.min(1, dt * k); s.y += (ty - s.y) * Math.min(1, dt * k);
  // nose on you, plus a full twirl now and then
  const face = aim(s.x, s.y) - Math.PI / 2;
  if (s.spin > 0) {
    s.spin -= dt; const u = clamp(1 - s.spin / 0.9, 0, 1);
    s.rot = face + (s.v % 2 ? -1 : 1) * TAU * (u * u * (3 - 2 * u));
    s.sprayK -= dt;
    if (s.sprayK <= 0 && c.phase === 'fight') {
      s.sprayK = n === 1 ? 0.045 : 0.06; const av = s.v % 2 ? 0.5 : -0.5;
      eshotX(s.x, s.y, s.rot + Math.PI / 2, 120, { av, avT: 1 });
      // Dec 4 (Pat: fill the thin stretches): the last ship sprays a second arm out of its tail, red, curling the
      // other way, so every twirl leaves a double helix
      if (n === 1) eshotX(s.x, s.y, s.rot - Math.PI / 2, 104, { av: -av, avT: 1 }, thornsOn());
    }
  } else s.rot = lerpAng(s.rot, face, Math.min(1, dt * 5));
  if (c.phase !== 'fight') return;
  s.spinT -= dt;
  if (s.spinT <= 0) { s.spinT = (n === 1 ? 2.6 : 5.4) + s.v * 0.4; s.spin = 0.9; s.sprayK = 0;
    // Dec 4: alone, it opens each twirl with a red-tipped star that spins as it grows
    if (n === 1) starRing(s.x, s.y, 5, 6, 84, aim(s.x, s.y) + Math.PI / 5, 0.5, { av: s.v % 2 ? -0.4 : 0.4, avT: 1.6 }, atCorner(6, true)); }
  if (s.spin > 0) return;
  s.fireT -= dt;
  if (s.fireT > 0) return;
  const nx = s.x + Math.cos(s.rot + Math.PI / 2) * 30 * HF_G, ny = s.y + Math.sin(s.rot + Math.PI / 2) * 30 * HF_G, a = aim(nx, ny);
  s.kick = 1;
  if (s.v === 0) {
    // the clean ship: a fan of rice rods, five wide when it is alone
    s.fireT = 1.5 * pace;
    const m = n === 1 ? 2 : 1;
    for (let j = -m; j <= m; j++) rod(nx, ny, a + j * 0.2, 3, 150, 200, false, { look: 1 });
  } else if (s.v === 1) {
    // the swallowed ship: a slow spread of orbs that speed up as they fall
    s.fireT = 2.1 * pace;
    for (let j = -2; j <= 2; j++) eshotX(nx, ny, a + j * 0.22, 70, { look: 2, acc: 60, maxS: 170 });
  } else {
    // the eyed ship: a ring of seeds with its gap on you, and a second, offset ring when it is alone
    s.fireT = 2.3 * pace;
    const m = 14, off = gapOn(nx, ny, m);
    for (let i = 1; i < m; i++) eshotX(nx, ny, off + i * TAU / m, 95);
    if (n === 1) later(0.3, () => { if (s.dead || !bossRef) return; const o2 = gapOn(s.x, s.y, m) + Math.PI / m; for (let i = 1; i < m; i++) eshotX(s.x, s.y, o2 + i * TAU / m, 80); });
  }
}
// one ship's part in the curtain call
function hfCurtain(s, dt) {
  s.cAge += dt;
  const side = s.role, drift = (1 - Math.cos(s.cAge * 0.95)) * 22;
  const tx = side ? 180 + side * (110 - drift) : 180, ty = side ? 152 : 232;   // Dec 7: lower for the bigger ships; the middle one drops below the side ones
  s.x += (tx - s.x) * Math.min(1, dt * 4); s.y += (ty - s.y) * Math.min(1, dt * 4);
  const sweep = Math.PI / 2 + Math.sin(s.cAge * 1.3) * 0.62;
  s.rot = lerpAng(s.rot, side ? 0 : sweep - Math.PI / 2, Math.min(1, dt * 6));
  if (s.cAge < 0.8) return;
  s.cFire -= dt;
  if (s.cFire > 0) return;
  s.kick = 0.6;
  if (side) { s.cFire += 0.2; for (const d of [-24, 0, 24]) eshot(s.x + d, s.y + 16 * HF_G, Math.PI / 2, 150, true); }
  else { s.cFire += 0.42; for (let j = -2; j <= 2; j++) eshotX(s.x, s.y + 18 * HF_G, sweep + j * 0.13, 128, { look: 1 }); }
}
// the last ship's health ran out: the fleet dies on its spot, and the ship is drawn there while it comes apart
function hfLast(s) {
  const c = s.parent;
  if (hfAlive(c).length > 1) return false;
  s.dead = true; c.x = s.x; c.y = s.y; c.lastV = s.v; c.lastRot = s.rot;
  kill(c);
  return true;
}
// v47: each ship that falls hardens the rest (Pat: they died before you could see their patterns). Survivors take
// 65% damage with two left and 45% with one, flare red as they harden, and the fleet calls its curtain soon after,
// so the patterns get shown before the fight ends
function hfDown(s) {
  partBlast(s.x, s.y, 18 * HF_G, 5);   // v52: no white, the bullets stay
  const c = s.parent, live = hfAlive(c).filter(o => o !== s), left = live.length;
  showToast(left === 2 ? 'ONE GUNSHIP DOWN' : 'ONE LEFT', '#ffd79a');
  for (const o of live) {
    o.dmgK = left === 2 ? 0.65 : 0.45; o.hardT = 0.9;
    spark(o.x, o.y, 10, '#ff8a6a', 120); wave(o.x, o.y, 0.6, 0.5);
  }
  if (!(c.curtain > 0)) c.cT = Math.min(c.cT ?? 7, 2.2);
  c.life = Math.min(c.life, 60 - 24);
}
// ---------- drawing ----------
function hfDraw(v, x, y, rot, glow, kick) {
  const k = 'st_hf_' + v;
  // engine flames flicker behind the pods
  const c = Math.cos(rot), sn = Math.sin(rot);
  for (const sx of [-1, 1]) {
    const fx = sx * 22 * HF_G, fy = (-40 - kick * 2) * HF_G;
    glowDot(x + fx * c - fy * sn, y + fx * sn + fy * c, (7 + Math.sin(t * 24 + sx + v) * 1.5) * HF_G, 'rgba(110,170,255,0.55)');
  }
  if (!artOk(k)) { ctx.fillStyle = '#7d8ba8'; ctx.beginPath(); ctx.arc(x, y, 26 * HF_G, 0, TAU); ctx.fill(); return; }
  // Dec 7 (art rule 1): the nearest of 32 turn frames, drawn upright, never rotated on the canvas
  const f = ((Math.round(rot / (TAU / 32)) % 32) + 32) % 32, kf = k + '_r' + f;
  if (artOk(kf)) scaledAt(x, y, HB_K, () => { spr(kf, x, y, 1, 0); sprGlow(kf + '_glow', x, y, 1, 0, glow); });
  else scaledAt(x, y, HB_K, () => { spr(k, x, y, 1, rot + 0.0001); sprGlow(k + '_glow', x, y, 1, rot + 0.0001, glow); });
}
function drawHfShip(s) {
  if (s.dmgK) {
    // hardened: a red heat behind the hull, flaring as it hardens
    const k = (s.dmgK < 0.5 ? 0.38 : 0.24) + Math.max(0, s.hardT || 0) * 0.7 + Math.sin(t * 6 + s.v) * 0.05;
    glowDot(s.x, s.y, (44 + Math.max(0, s.hardT || 0) * 30) * HF_G, 'rgba(255,90,60,' + k.toFixed(3) + ')');
  }
  hfDraw(s.v, s.x, s.y, s.rot, 0.45 + 0.3 * Math.sin(t * 4 + s.v) + s.kick * 0.4, s.kick);
  return true;
}
// the controller has no body of its own; while it comes apart it draws the last ship
function drawHfDying(e) {
  if (e.dying && e.lastV !== undefined) hfDraw(e.lastV, e.x, e.y, e.lastRot, 0.8, 0);
  return true;
}

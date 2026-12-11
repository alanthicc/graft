// ---------- the Hollow Dreadnought, v42: a giant bomber the graft has taken ----------
// It comes from behind you. A WARNING, a shadow far bigger than the screen slides up underneath, then the ship
// itself roars up from the bottom over your head, shrinking as it climbs ahead of you, and settles nose up with
// its afterburners pointed back at you. It is wider than the screen: a central pod with a canopy, a tall pylon
// either side, swept wings with engine pods and missile racks, and dome turrets on the wings.
//  phase 1, the armour: the hull is shut. Six glowing locks hold the plating (one on the canopy shield), and only
//    released seeds break them (any shot, once they crack after 40 s). The pylon cannons fire bursts of furnace
//    shells with tracers, the racks launch missiles that climb, stop and turn on you, and the wings' trailing
//    edges drop combs of seeds.
//  phase 2, the turrets: the plating blows off the chest and the wing vents on raw gore, and six dome turrets grown into
//    the sockets where the locks were wake up, each
//    firing fans of furnace diamonds. They are parts of their own; the hull still takes nothing.
//  phase 3, the eye: the canopy bursts and the eye opens. It plays two movements in turn (v46): the chrysanthemum
//    and the corkscrew, with a beam sweep and a whip between them. Its last push is a ring of shells.
// Positions are design units (one texel of the sprite) times WS_G, from the ship's centre.
// Dec 1 (Pat): the hull is Pat's Gemini art (tools/art/fx/gemini_dn.py), 392 x 222 texels; WS_G keeps it as wide on
// screen as the old drawing, and every anchor below is measured on it.
const WS_G = 1.04, WS_B = ENEMY_S * BOSS_S, WS_K = WS_B * WS_G, WS_Y = 165;
const wsP = (x, y) => [x * WS_G, y * WS_G];
const wsBoth = (L) => L.flatMap(([x, y]) => [wsP(-x, y), wsP(x, y)]);
const WS = {
  eye: wsP(0, -61),
  cannons: wsBoth([[56, -88]]),                                   // the pylon guns' muzzles
  racks: [[90, -29], [110, -21], [130, -11], [152, 2]],           // missiles along the wings' leading edges
  ports: [84, 102, 120, 138, 156, 174].map(x => [x * WS_G, (45 + (x - 84) * 0.16) * WS_G]),   // the trailing edges
  // the five chest orbs and the canopy orb (last: it carries the tag); the turrets grow in the same sockets
  locks: [...wsBoth([[30, -20], [28, -2]]), wsP(0, -13), wsP(0, -54)],
  turrets: [...wsBoth([[32, -20], [29, -2]]), wsP(0, -12), wsP(0, -55)],
  engines: wsBoth([[26, 56], [55, 54], [88, 48]]),               // the big afterburners
  slabs: wsBoth([[28, -8], [90, -5], [143, 21]]),                 // where the plating tears off: chest, wing vents
};
const WS_LOCK_HP = 26, WS_TUR_HP = 45;
function wsAt(e, p) { return [e.x + p[0], e.y + p[1]]; }
// a furnace shell: a fast cannon slug with a tracer behind it
function wsShellRing(e) { const [x, y] = wsAt(e, WS.eye); for (let i = 0; i < 10; i++) wsShell(x, y, (e.rageRot || 0) + i * TAU / 10, 150); }
function wsShell(x, y, a, spd) { const b = eshotX(x, y, a, spd || 235, { look: 8 }); if (b) b.r = 4.5; return b; }
// a missile: climbs off the rack, brakes to a stop, then turns on you as a needle
function wsMissile(x, y, sx) {
  const b = eshotX(x, y, -Math.PI / 2 + sx * 0.28, 150, { acc: -250, minS: 8, stop: 0.62, goS: 185 });
  if (b) { b.look = 5; b.r = 3.6; }
  parts.push({ x, y, vx: 0, vy: 30, life: 0.5, max: 0.5, size: 4, kind: 'smoke' });
}
// a tendril whip: a quick stream whose heading swings across you while every shot curls back
function wsWhip(x, y, dir) {
  const a0 = aim(x, y) - dir * 0.85;
  for (let i = 0; i < 13; i++) later(i * 0.035, () => { if (bossRef && !bossRef.dead) eshotX(x, y, a0 + dir * i * 0.13, 175 - i * 4, { av: -dir * 1.15, avT: 0.9 }); });
}
// the eye beam: opens on the far edge of your half and sweeps toward the middle, ending just past it
function wsBeam(e) {
  const side = player.x < e.x ? -1 : 1;
  laser(e, { ox: WS.eye[0], oy: WS.eye[1] + 14, a: Math.PI / 2 - side * 0.7, av: side * 0.55, warn: 1.05, burn: 1.45, w: 5, col: '#ff7a3a' });
}
// the chrysanthemum: an orange pinwheel of rice turning out of the eye, slow pods drifting out as big
// obstacles, and every so often a red ring with one gap opened toward you
function wsChrysanthemum(e, x, y, dt) {
  e.cA = (e.cA ?? 0.4) - dt; e.cB = (e.cB ?? 0) - dt; e.cC = (e.cC ?? 1.2) - dt;
  if (e.cA <= 0) { e.cA = 2.4; e.cP = (e.cP || 0) + 1; for (let i = 0; i < 8; i++) eshotX(x, y, i * TAU / 8 + e.cP * 0.2, 44, { look: 9, r: 7, av: 0.12 }); }
  while (e.cB <= 0) { e.cB += 0.11; e.cN = (e.cN || 0) + 1; const off = e.cN * 0.085; for (let i = 0; i < 6; i++) eshotX(x, y, off + i * TAU / 6, 122, { look: 1, av: 0.55, avT: 1.4 }); }
  if (e.cC <= 0) { e.cC = 1.8; const n = 26, g = aim(x, y); for (let i = 0; i < n; i++) { const a = g + i * TAU / n; if (Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.32) continue; eshot(x, y, a, 96, true); } }
}
// the corkscrew: three pink arms and three orange arms spiral out of the eye in opposite directions and cross
// into turning loops; every two seconds a ring of thorns bursts, brakes to a halt, hangs, then darts at you
function wsCorkscrew(e, x, y, dt) {
  e.kA = (e.kA ?? 0) - dt; e.kS = (e.kS ?? 1.2) - dt;
  while (e.kA <= 0) {
    e.kA += 0.09; e.th1 = (e.th1 || 0) + 0.15; e.th2 = (e.th2 || 0) - 0.15;
    for (let k = 0; k < 3; k++) { eshotX(x, y + 10, e.th1 + k * TAU / 3, 104, { look: 0, tint: '' }); eshotX(x, y + 10, e.th2 + k * TAU / 3 + 0.5, 104, { look: 0 }); }
  }
  if (e.kS <= 0) { e.kS = 2; const n = 12, off = aim(x, y) + Math.PI / n; for (let i = 0; i < n; i++) eshotX(x, y, off + i * TAU / n, 150, { acc: -250, minS: 0, stop: 1.4, goS: 210 }, true); later(0.6, () => { if (e.hp > 0) sfx.thornLock(x); }); }
}
// Dec 8: the old one-screen fight, kept as a fallback; the chase (10b2-chase.js) is startBoss now
function startBossClassic() {
  holdTimeline = true;
  showNamePlate('HOLLOW DREADNOUGHT', 'GUARDIAN', 'SOMETHING HUGE IS COMING UP BEHIND YOU', '#ff6b7e', 3); sfx.alarm();
  const w = spawn({ type: 'warship', name: 'HOLLOW DREADNOUGHT', x: 180, y: H + 400, hp: 0, maxhp: 0, boss: true, big: true, invuln: true, noTouch: true, score: 30000,
    phase: 'enter', sub: 'shadow', et: 0, ft: 0, sc: 1, shy: H + 300, stage: 1, childMax: WS.locks.length * WS_LOCK_HP, scars: [],
    canT: 2.4, canS: 1, misT: 3.5, misS: 1, combT: 1.8, combP: 0, ringT: 2, ndlT: 1.2, ndlS: 1, whipT: 1.6, whipS: 1, beamT: 3.2, smokeT: 0,
    // the pod, the pylons and the wing roots take hits and touch you; the outer wings are out of the way
    boxes: [[0, 15, 28], [0, -30, 30], [0, -80, 18], [0, 48, 18], [-56, -40, 12], [56, -40, 12], [-56, 25, 16], [56, 25, 16], [-95, 5, 20], [95, 5, 20]].map(b => b.map(v => v * WS_G / WS_B)),
    update(e, dt) {
      e.t += dt;
      if (e.phase === 'enter') return wsEnter(e, dt);
      e.x = 180 + Math.sin(e.t * 0.33) * 8;
      e.y = WS_Y + Math.sin(e.t * 0.55) * 7;
      wsSmoke(e, dt, 1);
      // the pylon cannons: a burst of three shells from one side, then the other
      e.canT -= dt;
      if (e.canT <= 0) {
        e.canT = [0, 1.7, 2.6, 3][e.stage]; e.canS = -e.canS;
        const p = WS.cannons[e.canS < 0 ? 0 : 1];
        for (let i = 0, nS = e.stage === 1 ? 5 : 3; i < nS; i++) later(i * 0.08, () => { if (e.dead || e.dying) return; const [x, y] = wsAt(e, p); wsShell(x, y, aim(x, y), 235); sfx.tankGun && sfx.tankGun(x); });
      }
      if (e.stage === 1) {
        e.p1t = (e.p1t || 0) + dt;
        if (e.p1t > 40 && !e.wilted) { e.wilted = true; for (const o of enemies) if (o.parent === e && o.lock) o.needRelease = false; showToast('THE LOCKS ARE CRACKING. ANY SHOT BREAKS THEM NOW', '#ffd79a'); }
        // a missile salvo off one wing's racks
        e.misT -= dt;
        if (e.misT <= 0) {
          e.misT = 3.4; e.misS = -e.misS; const sx = e.misS;
          WS.racks.forEach(([x, y], i) => later(i * 0.1, () => { if (e.dead || e.dying || e.stage !== 1) return; const [px, py] = wsAt(e, wsP(sx * x, y)); wsMissile(px, py, sx); }));
        }
        // combs off both wings' trailing edges, odd and even ports in turn
        e.combT -= dt;
        if (e.combT <= 0) {
          // v47 (Pat: double or triple phase one): twice as often, three speeds, and the volleys alternate leaning out
          // and leaning in, so the combs cross into a lattice you thread rather than a curtain you sit under
          e.combT = 1.75; e.combP ^= 1; const lean = e.combP ? 0.1 : -0.07;
          WS.ports.forEach((p, i) => { if (i % 2 !== e.combP) return; later(i * 0.05, () => { if (e.dead || e.dying || e.stage !== 1) return; for (const sx of [-1, 1]) { const x = e.x + sx * p[0], y = e.y + p[1], a = Math.PI / 2 + sx * lean; eshotX(x, y, a, 88); eshotX(x, y, a, 114); eshotX(x, y, a, 140); } }); });
        }
        // Dec 4 (Pat: fill the thin stretches): the sealed eye turns a star out through its seams every 2.6 s, its
        // points red, spinning the other way each time, so the combs' lattice has a turning figure laid through it
        e.stT = (e.stT ?? 2) - dt;
        if (e.stT <= 0) { e.stT = 2.6; e.stN = (e.stN || 0) + 1; const [x, y] = wsAt(e, WS.eye); starRing(x, y + 6, 5, 6, 90, aim(x, y) + Math.PI / 5 + e.stN * 0.3, 0.5, { av: e.stN % 2 ? 0.45 : -0.45, avT: 1.6 }, atCorner(6, true)); }
      } else if (e.stage === 2) {
        // Dec 4 (Pat: fill the thin stretches): the dome between the turrets wakes too. It breathes a lattice of seeds,
        // then a ring of thorns that brakes, hangs and darts at you, by turns, and each turret you kill makes the
        // dome fire faster and fuller, so the battery gets harder as it gets smaller
        const dead = WS.turrets.length - enemies.filter(o => o.parent === e && o.turret && !o.dead).length;
        e.dmT = (e.dmT ?? 1.8) - dt;
        if (e.dmT <= 0) {
          e.dmT = 2.1 - dead * 0.12; e.dmN = (e.dmN || 0) + 1; const [x, y] = wsAt(e, WS.eye);
          if (e.dmN % 2) lattice(x, y + 6, 14 + dead * 2, 86, e.dmN * 0.37, 0.5);
          else { const n = 10 + dead, off = aim(x, y) + Math.PI / n; for (let i = 0; i < n; i++) eshotX(x, y, off + i * TAU / n, 150, { acc: -250, minS: 0, stop: 1.3, goS: 185 }, true); later(0.6, () => { if (e.hp > 0 && !e.dead) sfx.thornLock(x); }); }
        }
      } else if (e.stage === 3) {
        e.openT = (e.openT || 0) + dt;
        const [ex, ey] = wsAt(e, WS.eye);
        // v46: the eye plays two crafted movements in turn, with a beam sweep and whips between them
        e.mvL = (e.mvL ?? 8.5) - dt;
        if (e.mvL <= 0) {
          e.mvI = ((e.mvI || 0) + 1) % 4; e.mvL = e.mvI % 2 ? 2.4 : 8.5;
          // Dec 1 (Pat: its last-push ring of shells came too late to see): the eye throws that turning ring of big
          // shells twice during every beam sweep, so you learn it long before the end
          if (e.mvI % 2) { wsBeam(e); for (const d of [0.35, 1.45]) later(d, () => { if (!e.dead && !e.dying && e.stage === 3) { e.rageRot = (e.rageRot || 0) + 0.31; wsShellRing(e); } });
            e.whipS = -e.whipS; const [x, y] = wsAt(e, wsP(e.whipS * 90, -5)); later(0.6, () => { if (!e.dead && !e.dying) wsWhip(x, y, e.whipS); }); }
          e.kS = 1.2;
        }
        if (!e.mvI) wsChrysanthemum(e, ex, ey, dt);
        else if (e.mvI === 2) wsCorkscrew(e, ex, ey, dt);
      }
    },
    // the last push: a ring of shells out of the eye, turning a little each time
    rageFire(e) { wsShellRing(e); },
    rageFirst: 0.4,   // Dec 1: it dies fast once it rages, so the first ring comes at once, not after 1.6 s
    onDeath(e) {
      for (const o of enemies) if (o.parent === e && !o.dead) { o.dead = true; explode(o.x, o.y, 1.2); }
      bigBlast(e.x, e.y, 90, 18); cancelBullets(); bossRef = null;
      wsWreck(e);   // v46: the hull breaks up and rains down
      startVictory(e);
    },
    draw: drawWarship, drawAbove: drawWarshipOver });
  w.fullBoxes = w.boxes; w.boxes = [];
  bossRef = w; w.song = 'bwarden';
}
// the entrance: the shadow slides up the screen, then the ship roars up over you and settles ahead
function wsEnter(e, dt) {
  e.et += dt;
  e.shy = H + 300 - e.et * 470;
  if (e.sub === 'shadow' && e.et >= 2.1) { e.sub = 'fly'; e.ft = 0; e.y = H + 200; e.sc = 1.5; sfx.flyover && sfx.flyover(); rumble(0.6, 0.8, 1800); }
  if (e.sub !== 'fly') return;
  e.ft += dt;
  const u = clamp(e.ft / 2.7, 0, 1), k = 1 - Math.pow(1 - u, 3);
  e.y = H + 200 + (WS_Y - H - 200) * k; e.sc = 1.5 - 0.5 * k;
  shake = Math.max(shake, 0.25 * (1 - u));
  wsSmoke(e, dt, 2);
  if (u < 1) return;
  // it has arrived: a boss now, with its locks
  e.phase = 'fight'; e.sub = null; e.sc = 1; e.t = 0; e.boxes = e.fullBoxes; e.noTouch = false;
  WS.locks.forEach((p, i) => spawn({ type: 'node', lock: true, part: true, parent: e, x: e.x + p[0], y: e.y + p[1], hp: WS_LOCK_HP, needRelease: true, score: 2500, big: false, tag: i === WS.locks.length - 1, boxes: [[0, 0, 9 * WS_G]],
    update(n, dt) { n.t += dt; n.x = n.parent.x + p[0]; n.y = n.parent.y + p[1]; },
    onDeath(n) { explode(n.x, n.y, 1.4, '#c9f6ff'); n.parent.scars.push(p); wsLockGone(n.parent); },
    draw: drawWsLock }));
  bossIntro(e, 'STAGE 1 GUARDIAN', 'A warship that the lattice ate', '#ff6b7e');
}
// all six locks broken: the plating blows off and the turrets wake
function wsLockGone(e) {
  if (enemies.some(o => o.parent === e && o.lock && !o.dead)) return;
  goalLocksBroken(e);
  e.stage = 2; e.childMax = WS.turrets.length * WS_TUR_HP; e.scars = [];
  for (const h of hazards) if (h.src === e) h.dead = true;
  flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets(); shake = Math.max(shake, 0.6); sfx.boom(true, e.x);   // v45: the bullets go under the white
  for (const p of WS.slabs) { const [x, y] = wsAt(e, p); explode(x, y, 1.8); wreckFall(x, y, 1.4); }
  shatter(e);
  showBanner('PHASE 2', 'THE ARMOUR IS OFF', '#ffb347', 2.4);
  WS.turrets.forEach((p, i) => spawn({ type: 'dn_tur', turret: true, part: true, bigPart: true, parent: e, x: e.x + p[0], y: e.y + p[1], hp: WS_TUR_HP, score: 3000,
    gunA: Math.PI / 2, fireT: 1.4 + i * 0.38, kick: 0, boxes: [[0, 0, 10 / WS_B]],
    update(n, dt) {
      const c = n.parent; n.t += dt; n.kick = Math.max(0, n.kick - dt * 5);
      n.x = c.x + p[0]; n.y = c.y + p[1];
      n.gunA = lerpAng(n.gunA, aim(n.x, n.y), Math.min(1, dt * 3));
      if (c.dying || cine) return;
      n.fireT -= dt;
      if (n.fireT > 0) return;
      const left = enemies.filter(o => o.parent === c && o.turret && !o.dead).length;
      n.fireT = 2.5 * (0.5 + 0.5 * left / WS.turrets.length); n.kick = 1;
      const x = n.x + Math.cos(n.gunA) * 10, y = n.y + Math.sin(n.gunA) * 10;
      for (const k of [-1, 0, 1]) eshotX(x, y, n.gunA + k * 0.17, 150 - Math.abs(k) * 12, { look: 3 });
    },
    onDeath(n) {
      n.parent.scars.push(p);
      // v52: a cannon dies in fire with no white, so your bullets-to-dodge stay; the last one still clears the screen,
      // under a full white, because the canopy bursts and the fight changes
      if (enemies.some(o => o.parent === n.parent && o.turret && !o.dead)) partBlast(n.x, n.y, 12, 4);
      else { bigBlast(n.x, n.y, 10, 4); flash = Math.max(flash, 0.6); }
      wsTurretGone(n.parent);
    },
    draw: drawWsTurret }));
}
// all six turrets gone: the canopy bursts and the eye opens
function wsTurretGone(e) {
  if (enemies.some(o => o.parent === e && o.turret && !o.dead)) return;
  e.stage = 3; e.invuln = false; e.childMax = 0; e.hp = e.maxhp = 520;   // Dec 1: was 340 (Pat: phase 3 ended too quickly)
  e.openT = 0; e.ringT = 1.6; e.ndlT = 2.2; e.whipT = 2.6; e.beamT = 3.4; e.scars = [];
  for (const h of hazards) if (h.src === e) h.dead = true;
  cancelBullets(); shake = Math.max(shake, 0.5); sfx.boom(true, e.x);
  const [x, y] = wsAt(e, WS.eye);
  for (let i = 0; i < 14; i++) { const a = rand(0, TAU), v = rand(60, 170); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6, max: 0.6, size: 2, kind: 'spark', color: i % 2 ? '#a8e4ff' : '#ffffff' }); }
  explode(x, y, 1.6);
  showBanner('PHASE 3', 'THE EYE IS OPEN', '#ff6b7e', 2);
}
// smoke trailing from the afterburners
function wsSmoke(e, dt, rate) {
  e.smokeT -= dt * rate;
  if (e.smokeT > 0 || parts.length > 900) return;
  e.smokeT = 0.07;
  const p = WS.engines[(Math.random() * WS.engines.length) | 0], s = e.sc || 1;
  parts.push({ x: e.x + p[0] * s + rand(-3, 3), y: e.y + (p[1] + 30) * s, vx: rand(-8, 8), vy: rand(50, 90), life: 0.9, max: 0.9, size: rand(3, 5) * s, kind: 'smoke' });
}
// ---------- drawing ----------
function wsKey(e) { return e.stage === 3 ? 'st_dn_eye' : e.stage === 2 ? 'st_dn_gristle' : 'st_dn_armour'; }
// Dec 1 (Pat): the afterburner flames were frozen in the art. They are cut into their own sheet (st_dn_flame, by
// tools/art/fx/dn_flames.py) and each one is drawn hanging from its nozzle, stretching and shimmering on its own
const WS_FLAMES = [[106, 332, 22, 48], [132, 328, 24, 48], [164, 320, 24, 60], [200, 328, 40, 78], [256, 338, 48, 88], [318, 354, 42, 72],
  [424, 354, 42, 74], [480, 338, 48, 88], [544, 328, 40, 78], [596, 320, 24, 60], [628, 328, 24, 48], [656, 332, 22, 48]];
function wsFlames(e) {
  if (!artOk('st_dn_flame')) return;
  const S = SPR.st_dn_flame, im = S.im, kx = S.w / im.width, ky = S.h / im.height, x0 = e.x - S.w / 2, y0 = e.y - S.h / 2;
  const roar = e.rage ? 0.12 : 0;
  ctx.save();
  WS_FLAMES.forEach(([bx, by, bw, bh], i) => {
    const ph = i * 1.93 + (i % 2) * 0.7;
    const len = 1 + roar + 0.11 * Math.sin(t * 21 + ph) + 0.07 * Math.sin(t * 37 + ph * 2.3) + 0.05 * Math.sin(t * 59 + ph * 3.1);
    const wid = 1 + 0.05 * Math.sin(t * 29 + ph * 1.4);
    const w = bw * kx * wid, h = bh * ky * len, x = x0 + (bx + bw / 2) * kx - w / 2, y = y0 + by * ky;
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(im, bx, by, bw, bh, x, y, w, h);
    // a brighter copy laid over it, a little shorter, pulsing out of step: the core shimmers
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22 + 0.18 * Math.sin(t * 33 + ph * 1.7);
    ctx.drawImage(im, bx, by, bw, bh, x + w * 0.08, y, w * 0.84, h * (0.82 + 0.1 * Math.sin(t * 47 + ph)));
  });
  ctx.restore();
}
function drawWsBody(e, s) {
  if (!artOk('st_dn_armour')) { ctx.fillStyle = '#56637c'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 200 * s, 120 * s, 0, 0, TAU); ctx.fill(); return; }
  const k = wsKey(e);
  scaledAt(e.x, e.y, WS_K * s, () => {
    wsFlames(e);
    spr(k, e.x, e.y, 1, 0);
    sprGlow(k + '_glow', e.x, e.y, 1, 0, 0.45 + 0.3 * Math.sin(t * 4) + (e.rage ? 0.4 : 0));
  });
  // the afterburners breathe and flicker
  for (const p of WS.engines) {
    const x = e.x + p[0] * s, y = e.y + p[1] * s, f = Math.sin(t * 26 + p[0]) * 1.5;
    glowDot(x, y + 10 * s, (9 + f) * s, 'rgba(90,150,255,0.55)');
    glowDot(x, y + 24 * s, (6 + f) * s, 'rgba(170,215,255,0.35)');
  }
  // burnt-out sockets where locks or turrets were
  for (const p of e.scars) {
    const x = e.x + p[0] * s, y = e.y + p[1] * s;
    ctx.fillStyle = '#1a1014'; ctx.beginPath(); ctx.arc(x, y, 7 * s, 0, TAU); ctx.fill();
    glowDot(x, y, (5 + Math.sin(t * 9 + p[0]) * 1.5) * s, 'rgba(255,120,50,0.55)');
  }
  const [ex, ey] = [e.x + WS.eye[0] * s, e.y + WS.eye[1] * s];
  if (e.stage === 3) heartGlow(ex, ey, 26, 0.55 + 0.3 * Math.sin(t * 9));
  else if (e.stage === 2) heartGlow(ex, ey, 10, 0.25 + 0.15 * Math.sin(t * 5));
  const h = hazards.find(z => z.src === e && z.laser);
  if (h && h.t < h.warn) glowDot(ex, ey + 14, 6 + 12 * (h.t / h.warn), 'rgba(255,140,80,0.8)');
}
function drawWarship(e) {
  if (e.phase !== 'enter') { drawWsBody(e, 1); return true; }
  // the shadow on the ground, far below: bigger than the ship and soft
  if (e.shy > -320 && artOk('st_dn_shadow')) {
    ctx.save(); ctx.globalAlpha = 0.42;
    scaledAt(180, e.shy, WS_K * 1.35, () => spr('st_dn_shadow', 180, e.shy, 1, 0));
    ctx.restore();
  }
  return true;
}
// flying in over your head, drawn above you
function drawWarshipOver(e) {
  if (e.phase === 'enter' && e.sub === 'fly') drawWsBody(e, e.sc);
}
function drawWsLock(n) {
  const a = 0.35 + 0.25 * Math.sin(t * 6 + n.x * 0.1);
  glowDot(n.x, n.y, 11, n.needRelease ? 'rgba(120,220,255,' + a.toFixed(2) + ')' : 'rgba(255,200,120,' + a.toFixed(2) + ')');
  if (n.tag) drawNodeTag(n);
  return true;
}
function drawWsTurret(n) {
  if (!artOk('st_dn_tur')) return true;
  const r = n.gunA + 0.0001, kx = -Math.cos(n.gunA) * n.kick * 1.5, ky = -Math.sin(n.gunA) * n.kick * 1.5;
  scaledAt(n.x, n.y, WS_K, () => { spr('st_dn_tur', n.x + kx / WS_K, n.y + ky / WS_K, 1, r); sprGlow('st_dn_tur_glow', n.x, n.y, 1, r, 0.5 + n.kick * 0.5); });
  if (n.kick > 0.6) glowDot(n.x + Math.cos(n.gunA) * 11, n.y + Math.sin(n.gunA) * 11, 5, 'rgba(255,170,80,0.7)');
  return true;
}
// ---------- the debris rain (v46) ----------
// When the eye dies, the hull breaks along its seams into eight pieces: both outer wings, both inner wings,
// both pylons, and the central pod split behind the eye. The engines go out. Each piece burns and trails smoke,
// tumbles off and sinks, shrinking and dimming into the sky below you; armour plates and embers rain down across
// the screen and a few pieces blow apart on the way. It is spectacle only: nothing in it can hurt you.
// Seams are in the sprite's own texels (392 x 222, Gemini's hull); m() mirrors a left piece to the right.
const WS_TW = 392, WS_TH = 222;
const WS_SEAMS = (() => {
  const m = (P) => P.map(([x, y]) => [WS_TW - x, y]);
  const LO = [[2, 118], [96, 68], [100, 100], [92, 130], [100, 160], [100, 200], [2, 200]];
  const LI = [[96, 68], [132, 50], [132, 205], [100, 205], [100, 200], [100, 160], [92, 130], [100, 100]];
  const LP = [[132, 2], [154, 2], [154, 100], [150, 120], [154, 150], [154, 210], [132, 210]];
  const CF = [[154, 0], [238, 0], [238, 85], [222, 95], [196, 82], [170, 95], [154, 85]];
  const CR = [[154, 85], [170, 95], [196, 82], [222, 95], [238, 85], [238, 222], [154, 222]];
  // polygon, launch velocity (x, y), spin
  return [[LO, -54, -34, -0.95], [m(LO), 54, -30, 0.9], [LI, -44, -22, -0.5], [m(LI), 46, -26, 0.55],
    [LP, -20, -8, -0.28], [m(LP), 22, -10, 0.3], [CF, 4, -18, 0.16], [CR, -3, 10, -0.1]];
})();
let wrecks = [], wreckRain = 0, wreckAt = [180, 165];
function wsWreck(e) {
  if (!artOk('st_dn_eye')) return;
  const s = SPR.st_dn_eye, w = s.w * WS_K, h = s.h * WS_K;
  const toL = ([px, py]) => [(px / WS_TW - 0.5) * w, (py / WS_TH - 0.5) * h];
  wrecks = WS_SEAMS.map(([P, vx, vy, vr]) => {
    const L = P.map(toL), cx = L.reduce((a, p) => a + p[0], 0) / L.length, cy = L.reduce((a, p) => a + p[1], 0) / L.length;
    return { L, cx, cy, x: e.x + cx, y: e.y + cy, vx, vy, vr, rot: 0, sc: 1, age: 0, fireT: 0, blastAt: rand(0.7, 2.4), blasted: false };
  });
  wreckRain = 2.2; wreckAt = [e.x, e.y];
}
// a point on a piece, on screen
function wreckPoint(p) {
  const q = p.L[(Math.random() * p.L.length) | 0], u = Math.random() * 0.8;
  const lx = (q[0] - p.cx) * u * p.sc, ly = (q[1] - p.cy) * u * p.sc, c = Math.cos(p.rot), s = Math.sin(p.rot);
  return [p.x + lx * c - ly * s, p.y + lx * s + ly * c];
}
function updateWrecks(dt) {
  dncFallUpdate(dt);
  if (!wrecks.length && wreckRain <= 0) return;
  for (const p of wrecks) {
    p.age += dt; p.vy += 105 * dt; p.vx *= 1 - 0.25 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    p.sc = Math.max(0.5, 1 - p.age * 0.15);
    p.fireT -= dt;
    if (p.fireT <= 0 && parts.length < 1100) {
      p.fireT = 0.035;
      const [x, y] = wreckPoint(p);
      parts.push({ x, y, vx: rand(-15, 15), vy: rand(-55, -20), life: 0.45, max: 0.45, size: rand(4, 8) * p.sc, kind: 'fire' });
      parts.push({ x, y, vx: rand(-10, 10), vy: rand(-40, -15), life: 1.3, max: 1.3, size: rand(7, 13) * p.sc, kind: 'smoke' });
    }
    if (!p.blasted && p.age > p.blastAt) { p.blasted = true; const [x, y] = wreckPoint(p); explode(x, y, 1.3); p.vr *= 1.6; }
  }
  wrecks = wrecks.filter(p => p.y < H + 220 && p.age < 7);
  if (wreckRain > 0) {
    wreckRain -= dt;
    // armour plates flung out across the screen, tumbling and burning, and embers falling
    if (Math.random() < dt * 26 && parts.length < 1150) { const life = rand(2, 3); parts.push({ kind: 'plate', key: 'st_plate' + ((Math.random() * 5) | 0), x: wreckAt[0] + rand(-170, 170), y: wreckAt[1] + rand(-80, 80), vx: rand(-90, 90), vy: rand(-110, 20), rot: rand(0, TAU), vr: rand(-7, 7), size: rand(0.9, 1.6), life, max: life, burn: Math.random() < 0.7, fall: true }); }
    if (Math.random() < dt * 40 && parts.length < 1150) parts.push({ x: rand(0, W), y: rand(-10, H * 0.6), vx: rand(-20, 20), vy: rand(60, 160), life: rand(0.8, 1.6), max: 1.6, size: rand(1, 2), kind: 'spark', color: '#ffd27a' });
  }
}
// drawn under everything else in the air: the pieces are falling away beneath you
function drawWrecks() {
  dncFallDraw();
  if (!wrecks.length || !artOk('st_dn_eye')) return;
  const s = SPR.st_dn_eye, w = s.w * WS_K, h = s.h * WS_K;
  for (const p of wrecks) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(p.sc, p.sc); ctx.translate(-p.cx, -p.cy);
    ctx.beginPath(); p.L.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
    ctx.save(); ctx.clip();
    ctx.drawImage(s.im, -w / 2, -h / 2, w, h);
    // it hazes into the sky as it sinks
    // Dec 1: the haze tints only the hull's own pixels (a flat fill over the cut showed as reddish boxes round each piece)
    const fade = Math.min(0.75, (1 - p.sc) * 1.5);
    if (fade > 0.01) { const hz = s.haze || (s.haze = tintOf(s.im, '#782828')); if (hz) { ctx.globalAlpha = fade; ctx.drawImage(hz, -w / 2, -h / 2, w, h); ctx.globalAlpha = 1; } }
    ctx.restore();
    // v47: no glowing outline on the cut edges (Pat: it made the pieces look like puzzle pieces); the fire does that job
    ctx.restore();
  }
}

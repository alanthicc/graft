// ---------- Stage 2 bio-armour: the modular gunship (test build only) ----------
// Dec 13 (Pat: "how we could translate the sophistication and design of the dodonpachi technology of the enemies into
// the bio enemies", then "if we're going to experiment with an enemy we may as well get it all right and dial in the
// process"). A grown heavy built from parts that each have a job, from Pat's two Gemini pictures (the ship and the
// flesh under its plates), cut by tools/art/fx/bio_gunship.py into layers (MG_DATA, 11a5b):
//   two turret pods  own targets: they track you, crack open, charge at the muzzle, fire, shut. Shot off, a pod
//                    tumbles away and its socket smokes; the ship keeps fighting with what it has left
//   three iris ports down the spine: light runs from the core down to them, they open top to bottom, then together
//                    throw one wide sparse pink fan (the Gunship Fan: drift across it and rake the grazes), then shut
//   the hull         shell plates peel off with damage (lowest first), baring the muscle and its amber veins
//   the face         one red dart pair at the end of each cycle once the thorns are on
// One pattern at a time (Pat, Dec 12): turrets, then ports, then darts, then a beat of quiet, every 4.2 s.
// The light is drawn by the game, not painted in (Pat: game-drawn energy "instead of pixel ones"): the amber in the
// pixels is a dim groove; a soft glow pulses over it, brightens as it charges, and runs down to the ports. The cloth
// tails wave (bio_mg_c0..3) and the engines push a soft pale plume that grows when it brakes in.
// Calling it (stage timeline): bioGunship(x, { ty, hold, hp })
const MG_C = [57, 80];   // centre of bio_mg (114 x 160)
const mgPt = (e, u, v) => [Math.round(e.x) - MG_C[0] + u, Math.round(e.y) - MG_C[1] + v];
const MG_CYC = 4.2;
function mgPhase(e) { return e.tt < 0.4 ? -1 : (e.tt - 0.4) % MG_CYC; }
// how open a port is (0..1) at cycle phase q: ports open one after another from the top, hold, then shut together
function mgPort(q, i) { const a = 1.65 + i * 0.15; return q < a ? 0 : q < a + 0.15 ? (q - a) / 0.15 : q < 2.75 ? 1 : q < 2.95 ? 1 - (q - 2.75) / 0.2 : 0; }
// how much light the core is pushing (the charge before the ports open): rises from 1.1, peaks as they open
function mgCharge(q) { return q < 1.1 ? 0 : q < 1.7 ? (q - 1.1) / 0.6 : q < 2.75 ? 1 : q < 3.1 ? 1 - (q - 2.75) / 0.35 : 0; }
function bioGunship(x, o) {
  o = o || {}; x = spreadX(x, 110);
  const e = spawn({ type: 'biogunship', bio: true, big: true, x, x0: x, y: -110, ty: o.ty || 122, hp: o.hp || 46, score: 3000, hold: o.hold || 9,
    em: {}, tt: 0, ph: rand(0, TAU), thr: 1, pl: 0, falls: [], smoke: 0,
    update(e, dt) {
      e.t += dt;
      for (const q of e.falls) { const f = Math.pow(0.97, dt * 60); q.vx *= f; q.vy = q.vy * f + 110 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; }
      e.falls = e.falls.filter(q => q.life > 0);
      // one plate off for each share of the hull's damage, never the last (that goes with the ship)
      const n = MG_DATA.plates.length, want = Math.min(n - 1, Math.floor(n * (1 - Math.max(0, e.hp) / e.hp0)));
      while (e.pl < want) mgPlateOff(e, e.pl++, 1);
      for (const tu of e.tur) if (tu.dead && Math.random() < dt * 5) { const [sx, sy] = mgPt(e, ...MG_DATA.sockets[tu.i]); parts.push({ x: sx + rand(-3, 3), y: sy + rand(-2, 4), vx: rand(-10, 10), vy: rand(-40, -20), life: 0.6, max: 0.6, size: rand(3, 5), kind: 'smoke', color: '#3a3036' }); }
      if (e.t > e.hold) {   // backs out the way it came, engines throttled down
        e.thr += (0.25 - e.thr) * Math.min(1, dt * 4);
        e.y -= Math.min(340, (e.t - e.hold) * 360) * dt; if (e.y < -140) e.gone = true; return;
      }
      const dy = Math.min(400 * dt, (e.ty - e.y) * Math.min(1, dt * 3.5));
      e.y += dy; e.thr += ((dy / dt > 60 ? 1.6 : 0.55) - e.thr) * Math.min(1, dt * 5);   // a long plume while it brakes in
      e.x = e.x0 + Math.sin(e.t * 0.55 + e.ph) * 20 * Math.min(1, e.t / 2);
      if (e.y < e.ty - 25) return;
      e.tt += dt;
      const q = mgPhase(e), cyc = Math.floor((e.tt - 0.4) / MG_CYC); if (q < 0) return;
      // Gunship Fan (bullet calligraphy, Pat Dec 15): once the last port opens, the three ports throw ONE wide,
      // sparse pink fan between them — nine slow seeds, each port owning a third of the arc, the whole fan
      // leaning a little left one cycle and right the next. Drift across it and rake 3-5 grazes; the red
      // pair below closes the phrase. Pink slow and never aimed; red fast and aimed.
      if (mgPort(q, 2) >= 1 && e.em.fan !== cyc) { e.em.fan = cyc; const lean = cyc % 2 ? 0.08 : -0.08;
        for (let j = -4; j <= 4; j++) { const [u, v] = MG_DATA.ports[j <= -2 ? 0 : j <= 1 ? 1 : 2], [bx, by] = mgPt(e, u, v);
          eshotX(bx, by + 3, Math.PI / 2 + lean + j * 0.16, 84, { look: 0 }); } }
      // the face: one red dart pair, aimed, after the ports have shut
      if (thornsOn() && q >= 3.25 && e.em.d !== cyc) { e.em.d = cyc; const [bx, by] = mgPt(e, 57, 150); for (const s of [-1, 1]) eshotX(bx + s * 6, by, aim(bx, by) + s * 0.05, 225, null, true); }
    },
    draw(e) {
      const q = mgPhase(e), ch = q < 0 ? 0 : mgCharge(q), pul = 0.5 + 0.5 * Math.sin(e.t * 3.2 + e.ph);
      // engine wash: a soft pale plume up out of each engine cone, flickering, longer under thrust
      for (const [u, v] of MG_DATA.engines) {
        const [gx, gy] = mgPt(e, u, v), L = 8 + e.thr * 14;
        for (let k = 0; k < 5; k++) { const f = k / 4, fl = 0.85 + 0.3 * Math.sin(e.t * 31 + k * 1.7 + u);
          glowDot(gx, gy - 1 - f * L * fl, (6.5 - f * 3.5) * (0.8 + e.thr * 0.25), 'rgba(255,214,160,' + (0.6 * (1 - f * 0.6) * Math.min(1, e.thr)).toFixed(3) + ')'); }
        glowDot(gx, gy + 1, 5.5, 'rgba(255,236,200,0.65)');
      }
      // the body: whole while no plate is off; then the flesh, what stays, and the plates still on
      const pf = FL;
      if (!e.pl) spr('bio_mg', e.x, e.y, 1, 0);
      else {
        FL = false; spr('bio_mg_F', e.x, e.y, 1, 0); FL = pf; spr('bio_mg_B', e.x, e.y, 1, 0);
        const P = MG_DATA.plates; for (let i = e.pl; i < P.length; i++) spr(P[i][0], e.x, e.y, 1, 0);
      }
      FL = false;
      // Dec 13 6:56 PM (Pat: "a glowing amber core where its heart would be... crank it up, i want to see it spilling light
      // onto the ship"): the heart's light on the hull (bio_mg_H, by tools/art/fx/bio_gunship_tone.py), breathing, flaring
      // as it charges; still under every bullet
      sprGlow('bio_mg_H', e.x, e.y, 1, 0, 0.75 + 0.25 * pul + 0.9 * ch);
      // the light: the veins glow over their dim grooves, breathing, brighter as the core charges
      sprGlow('bio_mg_L', e.x, e.y, 1, 0, 0.4 + 0.15 * pul + 0.45 * ch);   // Dec 13 (Pat): stronger, so it reads in a fight
      const [ox, oy] = mgPt(e, 0, 0), ga = (0.3 + 0.1 * pul + 0.3 * ch).toFixed(3);
      for (const [u, v] of MG_DATA.glow) glowDot(ox + u, oy + v, 5, 'rgba(255,160,60,' + ga + ')');
      const [cx, cy] = mgPt(e, ...MG_DATA.core);
      glowDot(cx, cy, 26 + 8 * ch, 'rgba(255,150,50,' + (0.24 + 0.08 * pul + 0.18 * ch).toFixed(3) + ')');
      glowDot(cx, cy, 12 + 6 * ch, 'rgba(255,170,70,' + (0.6 + 0.15 * pul + 0.25 * ch).toFixed(3) + ')');
      glowDot(cx, cy, 5, 'rgba(255,236,190,' + (0.85 + 0.15 * ch).toFixed(3) + ')');
      if (q >= 1.1 && q < 2.1) {   // the charge runs down the spine from the core to the ports
        const s = (q - 1.1) / 1.0, last = MG_DATA.ports[2][1];
        for (let k = 0; k < 3; k++) { const y = cy + (last - MG_DATA.core[1]) * ((s * 1.25 - k * 0.12) % 1); if (y > cy) glowDot(cx - 0.5, y, 4.5 - k, 'rgba(255,190,90,' + (0.5 - k * 0.12).toFixed(3) + ')'); }
      }
      // the iris ports: a dark hole opens in each, lit from inside
      MG_DATA.ports.forEach(([u, v], i) => {
        const op = q < 0 ? 0 : mgPort(q, i); if (!(op > 0)) return;
        const [px, py] = mgPt(e, u, v), r = Math.round(1 + op * 2.4);
        ctx.fillStyle = '#16060a'; ctx.fillRect(Math.round(px) - r, Math.round(py) - r + 1, r * 2, r * 2 - 2); ctx.fillRect(Math.round(px) - r + 1, Math.round(py) - r, r * 2 - 2, r * 2);
        glowDot(px, py, 3 + op * 5, 'rgba(255,175,70,' + (0.55 * op).toFixed(3) + ')');
        glowDot(px, py, 1.8, 'rgba(255,240,200,' + (0.7 * op).toFixed(3) + ')');
      });
      // the cloth tails wave behind it, quicker under thrust
      spr('bio_mg_c' + (Math.floor(e.t * (6 + e.thr * 3) + e.ph) & 3), e.x, e.y, 1, 0);
      // the turret pods
      for (const tu of e.tur) {
        if (tu.dead) continue;
        const [sx, sy] = mgPt(e, ...MG_DATA.sockets[tu.i]), k = 'bio_mg_t' + tu.st + 'k' + tu.k;
        FL = tu.flashT > 0 && (Math.floor(t * 60) & 3) < 2 ? 1 : false; spr(k, sx, sy, 1, 0); FL = false;
        sprGlow(k + '_L', sx, sy, 1, 0, 0.5 + 0.3 * pul + 0.6 * tu.ch);
        if (tu.ch > 0) { const [mx, my] = MG_DATA.muz[tu.st][tu.k]; glowDot(sx + mx, sy + my, 2 + tu.ch * 5, 'rgba(255,150,200,' + (0.25 + 0.4 * tu.ch).toFixed(3) + ')'); }
      }
      for (const f of e.falls) { ctx.globalAlpha = Math.min(1, f.life / f.max * 2.5); spr(f.key, Math.round(f.x), Math.round(f.y), 1, 0); }
      ctx.globalAlpha = 1; FL = pf;
    },
    onDeath(e) { for (const f of e.falls) parts.push(f); e.falls = []; bigBlast(e.x, e.y, 50, 7, true); for (const tu of e.tur) if (!tu.dead) { tu.dead = true; } } });   // Dec 13 (Pat): a heavy, not a boss — no boss shake
  e.hp0 = e.hp; e.tur = [];
  // the two turret pods: parts with their own hit points, drawn by the ship
  MG_DATA.sockets.forEach(([u, v], i) => {
    const tu = spawn({ type: 'biogun_tur', part: true, small: true, parent: e, bio: true, i, hp: o.turHp || 12, score: 600, noTouch: true, x: e.x, y: e.y, st: 's', k: 3, a: Math.PI / 2, ch: 0, cyc: -1,
      update(tu, dt) {
        tu.t += dt; const p = tu.parent; if (p.dead || p.gone) { tu.gone = true; return; }
        const [sx, sy] = mgPt(p, u, v); tu.x = sx; tu.y = sy + 10;
        // tracks you, eased, within 30 degrees either side of straight down
        const want = clamp(aim(sx, sy + 20), Math.PI / 2 - 0.52, Math.PI / 2 + 0.52); tu.a += (want - tu.a) * Math.min(1, dt * 3);
        tu.k = clamp(3 - Math.round((tu.a - Math.PI / 2) / (Math.PI / 18)), 0, 6);
        const q = mgPhase(p), cyc = Math.floor((p.tt - 0.4) / MG_CYC), a0 = 0.15 + i * 0.35;   // left pod first, right a beat later
        tu.st = q >= a0 && q < a0 + 0.95 ? 'o' : 's';
        tu.ch = q >= a0 + 0.1 && q < a0 + 0.4 ? (q - a0 - 0.1) / 0.3 : 0;   // the muzzle charges before it fires
        if (q >= a0 + 0.4 && tu.cyc !== cyc && p.t < p.hold) { tu.cyc = cyc;   // three aimed pink rice, a clear gap between them
          for (let r = 0; r < 3; r++) later(r * 0.17, () => { if (tu.dead || p.dead) return; const [mx, my] = MG_DATA.muz.o[tu.k], [px, py] = mgPt(p, u, v), bx = px + mx, by = py + my;
            eshotX(bx, by, aim(bx, by), 120, { look: 1 }); });
        }
      },
      draw() {},
      onDeath(tu) {   // the pod tears off and tumbles away (no spin: one pixel size); the socket smokes after
        const p = tu.parent, [sx, sy] = mgPt(p, u, v), s = u < MG_C[0] ? -1 : 1;
        p.falls.push({ kind: 'plate', key: 'bio_mg_t' + tu.st + 'k' + tu.k, x: sx, y: sy, vx: s * rand(50, 80), vy: rand(-60, -30), rot: 0, vr: 0, size: 1, life: 1.2, max: 1.2, burn: true });
        for (const d of [0, 0.08, 0.16]) later(d, () => explode(sx + rand(-6, 6), sy + rand(0, 12), 0.6));
      } });
    tu.boxes = [[0, 0, 11]]; tu.hp0 = tu.hp; e.tur.push(tu);
  });
  e.boxes = [[0, -18, 40], [0, 22, 30], [0, 54, 15]];   // art units, after spawn (drawn at scale 1, no ENEMY_S)
  return e;
}
// one hull plate comes off: from where it was drawn, out from the spine and down, no spin
function mgPlateOff(e, i, kick) {
  const [key, cx, cy] = MG_DATA.plates[i], ox = cx - MG_C[0], oy = cy - MG_C[1], r = Math.hypot(ox, oy) || 1;
  e.falls.push({ kind: 'plate', key, x: Math.round(e.x), y: Math.round(e.y), vx: (ox / r * 45 + Math.sign(ox) * 20) * kick * rand(0.7, 1.3),
    vy: (oy / r * 30 + rand(-30, 15)) * kick, rot: 0, vr: 0, size: 1, life: 1.1, max: 1.1, burn: true });
}

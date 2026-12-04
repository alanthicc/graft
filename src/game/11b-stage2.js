// ---------- Stage 2: THE HIVE ----------
// Deeper in: the sky gives way to the inside of the hive, a cavern of ribs and plates. New things live here:
// lampreys that lose segments as you shoot them, turrets grown into the hull, mite swarms, and leeches that
// graft themselves onto other ships, plating them and lending them a gun until you shoot the leech off.
const HULL_K = 0.45;   // the near hull layer's scroll speed; ground things move with it

// a lamprey: a head trailing ribbed segments along a snaking path. One pool of health; each time it drops
// past a share, the tail segment bursts off.
function lamprey(x0, o) {
  o = o || {};
  const N = o.n || 6, segHp = 5;
  return spawn({ type: 'lamprey', x: x0, y: -30, x0, hp: 8 + N * segHp, segHp, nSeg: N, segs: N, score: 900, big: true, trail: [], amp: o.amp ?? 95, freq: o.freq ?? 1.3, vy: o.vy || 78,
    fireT: 1.2, rodT: 1.6, side: 1, segPos: [], boxes: [[0, 0, 11]],
    update(e, dt) {
      e.t += dt; e.y += e.vy * dt; e.x = clamp(e.x0 + Math.sin(e.t * e.freq) * e.amp, 26, W - 26);
      e.trail.unshift([e.x, e.y]); if (e.trail.length > 240) e.trail.pop();
      // place segments every SP units back along the trail
      const SP = 13 * ENEMY_S, pos = []; let acc = 0, need = SP, i = 1;
      for (; i < e.trail.length && pos.length < e.segs; i++) {
        const [ax, ay] = e.trail[i - 1], [bx, by] = e.trail[i], d = Math.hypot(bx - ax, by - ay); acc += d;
        if (acc >= need) { pos.push([bx, by, Math.atan2(ay - by, ax - bx)]); need += SP; }
      }
      while (pos.length < e.segs) { const l = pos[pos.length - 1] || [e.x, e.y - 1, Math.PI / 2]; pos.push([l[0], l[1] - SP, Math.PI / 2]); }
      e.segPos = pos;
      e.boxes = [[0, 0, 11 * ENEMY_S]].concat(pos.map(p => [p[0] - e.x, p[1] - e.y, 9 * ENEMY_S]));
      // lose the tail as health drops
      const want = clamp(Math.ceil((e.hp - 8) / e.segHp), 0, e.nSeg);
      while (e.segs > want) { const p = pos[e.segs - 1]; if (p) { explode(p[0], p[1], 0.9); shatter({ x: p[0], y: p[1], small: true }); } e.segs--; }
      e.fireT -= dt; e.rodT -= dt;
      if (e.y > 20 && e.y < 460) {
        if (o.rib) {
          // v49, Vertebrae (Pat's pick): a ripple runs head to tail and each vertebra fires one seed out of each
          // flank, pink to its left and cyan to its right, so the shots comb off the body like the bones of a fish
          e.ripT = (e.ripT ?? 0.8) - dt;
          // Dec 2 (Pat, seeds and thorns): one rib in each ripple is red, and it walks one vertebra further down the
          // body each time, so a red stripe runs diagonally through the comb and you cross it only between ripples
          if (e.ripT <= 0 && e.segs) { e.ripT = 0.4; sfx.lampreyRib(e.x); const rr = (e.rip = (e.rip ?? -1) + 1) % (e.segs + 2); for (let i = 0; i < e.segs; i++) later(i * 0.045, () => { const p = e.segPos[i]; if (e.dead || e.gone || !p || i >= e.segs) return; const red = i === rr && thornsOn(); for (const sd of [-1, 1]) eshotX(p[0], p[1], p[2] + sd * Math.PI / 2, 58, red ? null : { look: 0, tint: sd < 0 ? '' : 'cy' }, red); }); }
        } else if (e.fireT <= 0 && e.segs) { e.fireT = 1.15; e.side = -e.side; e.segI = ((e.segI ?? -1) + 1) % e.segs; const p = pos[e.segI]; eshot(p[0], p[1], p[2] + e.side * Math.PI / 2, 95); eshot(p[0], p[1], p[2] + e.side * Math.PI / 2 + 0.25, 85); }
        if (e.rodT <= 0) { e.rodT = 2.1; rod(e.x, e.y + 10, aim(e.x, e.y), 3, 130, 190, thornsOn()); }
      }
      const tail = pos[e.segs - 1] || [e.x, e.y];
      if (tail[1] > H + 40 || e.y > H + 260) e.gone = true;
    }, onDeath(e) { sfx.lampreyDie(e.x); }, draw: drawLamprey });
}
// a turret grown into the hull: it scrolls with the floor, tracks you, and alternates aimed rods with rings
function hullTurret(x, o) {
  o = o || {};
  // v43 (Pat): smaller and dimmer, down on the hull, and its shells climb up to you like the tanks'
  return spawn({ type: 'turret', ground: true, armor: true, x, y: -24, hp: 14, score: 1200, gunA: Math.PI / 2, fireT: 0.6 + (x / W) * 0.8, alt: 0, boxes: [[0, 0, 15 * GROUND_K]],
    update(e, dt) {
      e.t += dt; e.y += scrollV * HULL_K * dt;
      e.gunA = lerpAng(e.gunA, aim(e.x, e.y), Math.min(1, dt * 2.5));
      e.fireT -= dt;
      if (e.y > 24 && e.y < 500 && e.fireT <= 0) {
        e.fireT = 1.7; e.alt++;
        const mz = 24 * GROUND_K, mx = e.x + Math.cos(e.gunA) * mz, my = e.y + Math.sin(e.gunA) * mz, gv = scrollV * HULL_K;
        if (e.alt % 4 === 0) { for (let j = -2; j <= 2; j++) groundShell(mx, my, e.gunA + j * 0.22, 118 - Math.abs(j) * 6, 4, false, gv); }
        else if (e.alt % 3) {
          for (let j = 0; j < 3; j++) later(j * 0.14, () => { if (!e.dead && !e.gone) groundShell(e.x + Math.cos(e.gunA) * mz, e.y + Math.sin(e.gunA) * mz, e.gunA, 150 - j * 12, 3.5, false, gv); });
          if (thornsOn() && e.alt % 3 === 2) groundShell(mx, my, e.gunA, 215, 3.2, true, gv);
        }
        else { const off = gapOn(e.x, e.y, 10); for (let i = 1; i < 10; i++) groundShell(e.x, e.y, off + i * TAU / 10, 82, 4, false, gv); }
        sfx.tankGun(e.x);
        e.recoil = 1;
      }
      e.recoil = Math.max(0, (e.recoil || 0) - dt * 5);
      if (e.y > H + 40) e.gone = true;
    }, draw: drawTurret });
}
// v45 (Pat: "on stage 2 we shouldnt have grounded turrets, that doesnt make sense in the space setting"; his pick
// of three ideas): the Nautilus, a coiled armoured shell with the graft spilling out of its mouth, one eye and five
// tentacles. It glides down to a hover line and keeps the turret's three volleys: the tentacles flare and spit the fan,
// the eye fires the aimed burst, and the whole creature spins once to shed the ring. Then it jets away up the screen,
// shell first, in pulses. NAUT_ON = false brings the old hull turret back.
const NAUT_ON = true, NAUT_K = 1.0, NAUT_STAY = 8.5, NAUT_TX = 0.769 * ENEMY_S * NAUT_K;   // NAUT_TX: game units per art texel
// v51 (Pat: the Nautilus "looks odd when it spins"; his pick of three spin-built designs): the Sawmaw, a mouth turned
// inside out, eight hooked steel claws on a ring of gum round one eye. The ring is drawn again for every frame of one
// claw period, for each way it can turn, so the light stays put and the claws always hook the way it turns; the eye
// never turns. It idles round slowly, whirls a full turn to shed the ring, and churns fast while it pulls in the well.
const SAW_F = 10, SAW_RIM = 25;   // SAW_RIM: claw tips, in art texels
function turret(x, o) { return NAUT_ON ? nautilus(x, o) : hullTurret(x, o); }
function sawRim(e, a, r) { const R = (r ?? SAW_RIM) * NAUT_TX * (e.k || 1); return [e.x + Math.cos(a) * R, e.y + e.bob + Math.sin(a) * R]; }
const sawEase = u => u * u * (3 - 2 * u);
function nautilus(x, o) {
  o = o || {};
  const hy = o.hy ?? 92 + ((x * 37) % 50);
  return spawn({ type: 'nautilus', x, x0: x, y: -46, hy, hp: o.hp || 20, armor: !!o.armor, mode: o.mode || '', stay: o.stay || NAUT_STAY, dir: 1, sn: 0, sc: 0.6, sfire: 0, score: 1200, aimA: Math.PI / 2, fireT: 1.2 + (x / W) * 0.6, alt: 0, life: 0, ph: x * 0.05, spin: x * 0.13, bob: 0, hand: x < W / 2 ? 1 : -1, k: o.k || 1, big: (o.k || 1) > 1,
    boxes: [[0, 0, 16 * NAUT_TX * (o.k || 1)]],   // spawn() scales boxes by ENEMY_S again: about 21 units, the gum and claw roots
    update(e, dt) {
      e.t += dt; e.life += dt; e.bob = Math.sin(e.t * 1.9 + e.ph) * 1.4;
      if (e.life < e.stay) {
        e.y += (e.hy - e.y) * Math.min(1, dt * 1.5);
        e.x = clamp(e.x0 + Math.sin(e.life * 0.6 + e.ph) * (e.mode === 'well' ? 6 : 16), 26, W - 26);
        e.pulse = Math.max(0, (e.pulse || 0) - dt * 2.5);
      } else {
        // jets away shell first: a kick every 0.7 s, the arms drawn in on each kick, drifting between
        e.jetT = (e.jetT ?? 0) - dt;
        if (e.jetT <= 0) { e.jetT = 0.7; e.vy = (e.vy || 0) + 150; e.pulse = 1; }
        e.vy *= Math.max(0, 1 - dt * 1.6); e.y -= e.vy * dt; e.pulse = Math.max(0, e.pulse - dt * 2.2);
      }
      e.aimA = lerpAng(e.aimA, aim(e.x, e.y), Math.min(1, dt * 3));
      e.flare = Math.max(0, (e.flare || 0) - dt * 3); e.blink = Math.max(0, (e.blink || 0) - dt * 3);
      if (e.spinT > 0) {
        // the ring: one extra whole turn on top of the idle spin, shed from the claw tips as it passes halfway
        e.spinT -= dt; const u = 1 - Math.max(0, e.spinT) / 0.75;
        e.spin += e.hand * TAU * (sawEase(u) - sawEase(e.su || 0)); e.su = u;
        if (!e.rang && u >= 0.5) { e.rang = true; const off = gapOn(e.x, e.y, 10); for (let i = 1; i < 10; i++) { const a = off + i * TAU / 10, [rx, ry] = sawRim(e, a, 14); eshot(rx, ry, a, 80); } sfx.nautSpin(e.x); }
      } else e.su = 0;
      if (e.mode !== 'spiral') e.spin += e.hand * (e.mode === 'crown' && e.life < e.stay ? 0.55 : e.mode === 'well' && e.life < e.stay && e.y > 100 ? 2.6 : e.life > e.stay ? 1.6 + 3 * (e.pulse || 0) : 0.9) * dt;
      e.welling = e.mode === 'well' && e.life < e.stay && e.y > 100;
      e.gulp = Math.max(0, (e.gulp || 0) - dt);
      if (e.mode === 'spiral') {
        // v49, Golden spiral (Pat's pick): it spins in place and unrolls three arms. Each arm opens with a red thorn
        // and every shot after it is a little slower, so the arm curls open like a shell. Then a breath, and the next
        // spiral turns the other way in the other colour
        e.spin += e.dir * 2.1 * dt; e.hand = e.dir;
        if (e.life > 1.4 && e.life < e.stay - 0.4) {
          if (e.sfire > 0) {
            e.sfire -= dt; e.ft -= dt;
            while (e.ft <= 0 && e.sfire > 0) {
              e.ft += 0.055; const sp = 60 + 120 * clamp(e.sfire / 1.5, 0, 1), col = e.sn % 2 ? 'cy' : '', red = !e.first && thornsOn();
              for (let k = 0; k < 3; k++) eshotX(e.x, e.y + e.bob, e.spin + k * TAU / 3, sp, red ? null : { look: 0, tint: col }, red);
              e.first = true;
            }
            if (e.sfire <= 0) e.sc = 0.55;
          } else if ((e.sc -= dt) <= 0) { e.sfire = 1.5; e.ft = 0; e.first = false; e.sn++; e.dir = -e.dir; sfx.nautSpin(e.x); }
        }
        if (e.y < -70 && e.life > e.stay) e.gone = true;
        return;
      }
      if (e.mode === 'crown') {
        // v51, the Feast: six leeches graft round its rim and turn with it, a crown that sprays six arms of seeds. Each
        // leech shot off cuts an arm, so you carve your own way through. Once it is bare it sheds rings until it leaves
        e.fireT -= dt; if (e.leechN > 0) e.crownT = (e.crownT || 0) + dt;
        if (e.crownT > 0 && !(e.leechN > 0) && e.life > 6) e.bare = true;
        if (e.bare && e.life < e.stay - 0.4 && e.fireT <= 0) { e.fireT = 1.5; e.spinT = 0.75; e.rang = false; }
        if (e.y < -90 && e.life > e.stay) e.gone = true;
        return;
      }
      if (e.mode === 'well') {
        // v49, Gravity well (Pat's pick): it hangs mid-screen and pulls in every seed marked for it; every few seconds
        // it breathes a cyan ring that swells, stalls, falls back through itself and blooms out the other side
        e.fireT -= dt;
        // Dec 2 (Pat, seeds and thorns): a quarter of each ring is a red crescent, a third of a turn on from the last, so
        // as the ring falls back through the well and blooms out you know which side to meet it on
        if (e.welling && e.fireT <= 0) { e.fireT = 3.4; e.sn++; const c0 = (e.sn * 7) % 20; for (let i = 0; i < 20; i++) { const red = (i - c0 + 20) % 20 < 5 && thornsOn(); eshotX(e.x, e.y + e.bob, e.sn * 0.16 + i * TAU / 20, 95, red ? { wellE: e } : { look: 0, tint: 'cy', wellE: e }, red); } sfx.nautWell(e.x); }
        if (e.y < -70 && e.life > e.stay) e.gone = true;
        return;
      }
      e.fireT -= dt;
      if (e.life < e.stay - 0.4 && e.y > 30 && e.fireT <= 0) {
        e.fireT = 1.7; e.alt++;
        const ex = e.x, ey = e.y + e.bob;
        if (e.alt % 4 === 0) {
          // the fan: the ring flares and the five claws facing you each spit one shot
          e.flare = 1;
          for (let j = 0; j < 5; j++) { const a = e.aimA + (j - 2) * 0.22, [tx, ty] = sawRim(e, a); eshot(tx, ty, a, 112 - Math.abs(j - 2) * 6); }
          sfx.needlerFire(e.x);
        } else if (e.alt % 3) {
          // the burst, straight out of the eye
          for (let j = 0; j < 3; j++) later(j * 0.14, () => { if (!e.dead && !e.gone) eshot(e.x, e.y + e.bob, e.aimA, 145 - j * 12); });
          if (thornsOn() && e.alt % 3 === 2) eshot(ex, ey, e.aimA, 205, true);
          e.blink = 1; sfx.needlerFire(e.x);
        } else { e.spinT = 0.75; e.rang = false; }
      }
      if (e.y < -70 && e.life > e.stay) e.gone = true;
    },
    onDeath(e) { sfx.nautDie(e.x); },
    draw: drawNautilus });
}
// two mites in three spit, the first soon and the second a little later
let miteN = 0;
// mites: tiny, quick, swooping in curves; each spits one seed, so they feed the shell
function mite(x0, side, o) {
  o = o || {};
  return spawn({ type: 'mite', small: true, x: x0, y: o.cross ? 50 + (miteN * 7) % 30 : -12, x0, side, hp: 1, score: 60, spit: (miteN = (miteN + 1) % 3) === 2 ? -1 : 0.7 + miteN * 0.35, boxes: [[0, 0, 7]],
    update(e, dt) {
      e.t += dt; const px = e.x, py = e.y;
      if (o.cross) {
        // v49: a mite crossing the top of the screen, spraying seeds for a gravity well to bend
        e.x += o.cross * dt; e.y += 10 * dt; e.ang = Math.atan2(10, o.cross);
        e.ft = (e.ft ?? 0.1) - dt;
        if (e.ft <= 0 && e.x > 0 && e.x < W) { e.ft += 0.16; eshotX(e.x, e.y, Math.PI / 2 + (o.cross > 0 ? -0.35 : 0.35), 70, { look: 0, tint: o.col || '', wellE: o.well && o.well.welling ? o.well : null }); }
        if (e.x < -20 || e.x > W + 20) e.gone = true;
        return;
      }
      e.y = -12 + (o.vy || 165) * e.t; e.x = e.x0 + e.side * Math.sin(e.t * 2.3) * (o.amp || 110);
      e.ang = Math.atan2(e.y - py, e.x - px);
      if (o.beads) {
        // v49, Murmuration (Pat's pick): a flocking mite drops a seed straight down every tenth of a second, so the flock's
        // trails fall as nested waves; the middle mite of a flock slips in a red thorn every fourth drop
        e.ft = (e.ft ?? 0.15) - dt;
        if (e.ft <= 0 && e.y > 0) { e.ft += 0.1; const red = o.red && thornsOn() && (e.n = (e.n || 0) + 1) % 4 === 0; eshotX(e.x, e.y, Math.PI / 2, 52, red ? null : { look: 0, tint: o.col || '' }, red); }
      } else if (e.spit > 0 && e.t > e.spit) { e.spit = -1; eshot(e.x, e.y, aim(e.x, e.y), 115); }
      if (e.y > H + 20) e.gone = true;
    }, onDeath(e) { sfx.miteDie(e.x); }, draw: drawMite });
}
// v49, Murmuration: two flocks of three mites weaving down in mirror image, one dropping pink seeds and one cyan, so
// their trails cross into a chain of eye-shaped pockets. flip swaps which way each flock swings first
function miteFlock(flip) {
  const A = [125, 98, 71];
  for (let s = 0; s < 2; s++) A.forEach((amp, i) => later(i * 0.06, () => mite(180, (s ? -1 : 1) * flip, { amp, vy: 150, beads: true, col: s ? 'cy' : '', red: i === 1 })));
}
function murmuration(both) { miteFlock(1); if (both) later(4.8, () => miteFlock(-1)); }
// v49, Gravity well: a Nautilus hangs mid-screen pulling seeds in while three waves of mites cross the top spraying
function gravityWell() {
  const n = nautilus(180, { mode: 'well', hy: 250, stay: 10.5, hp: 100, armor: true });
  for (let w = 0; w < 3; w++) for (let i = 0; i < 6; i++) { const L = w % 2 === 0; later(1.6 + w * 3.4 + i * 0.22, () => mite(L ? -10 : W + 10, 1, { cross: L ? 120 : -120, col: L ? '' : 'cy', well: n })); }
}
function miteSwarm(side, n) {
  n = (n || 8) + heatExtra(n || 8);
  const x0 = side === 'left' ? 70 : side === 'right' ? 290 : 180, s = side === 'right' ? -1 : 1;
  for (let i = 0; i < n; i++) later(i * 0.12, () => mite(x0, side === 'center' ? (i % 2 ? 1 : -1) : s));
}
// v49: a drone that hovers in place for a while, as a host for a feeding leech, then climbs away
function hoverDrone(x, ty, stay) {
  return spawn({ type: 'drone', x, x0: x, y: -20, ty, stay, hp: 12, score: 150, boxes: [[0, 0, 13]],
    update(e, dt) {
      e.t += dt;
      if (e.t < e.stay) e.y += (e.ty - e.y) * Math.min(1, dt * 2); else e.y -= 110 * dt;
      e.x = e.x0 + Math.sin(e.t * 0.9 + e.ty) * 8;
      if (e.t > e.stay && e.y < -40) e.gone = true;
    }, draw: drawDrone });
}
// v49, Feeding ring: two hovering drones, a Maw leech clamping onto each, the two turning opposite ways out of step
function feedPair() {
  const a = hoverDrone(110, 150, 11), b = hoverDrone(250, 190, 11);
  later(0.15, () => { leech(110, { hostRef: a, ring: true, col: '', spinDir: 1, off: 0.3, hp: 22 }); leech(250, { hostRef: b, ring: true, col: 'cy', spinDir: -1, off: 1.5, hp: 22 }); });
}
// v51, the Feast (the leech's one big moment): a big Sawmaw drifts down and six leeches graft round its rim
function crownFeast() {
  showBanner('THE FEAST', 'SHOOT THE LEECHES OFF TO BREAK THE CROWN', '#ff5a6e', 2.4);
  const h = nautilus(180, { mode: 'crown', hy: 190, stay: 14, hp: 70, k: 1.45 });
  h.hand = 1;
  for (let i = 0; i < 6; i++) later(1.1 + i * 0.3, () => leech(i % 2 ? 330 - i * 14 : 30 + i * 14, { hostRef: h, crown: true, slot: i, hp: 11 }));
}
// v52, the Swarm (Pat: "maybe dozens"): after the crown, three schools of eight leeches snake across the sky in
// file. Two drones hover ahead of each school; as the school swims past, the leech nearest a free drone peels off
// and grafts on, plating it. Kill the drones before the school reaches them and nothing gets armoured. Twice on its
// way across, each school ripples a shot down its length, head to tail, cyan and red by turns.
const SCHOOLS = [
  { path: (s) => [-30 + 92 * s, 112 + 46 * Math.sin(2.1 * s)], end: 5.6, zips: [1.9, 3.7], hosts: [[120, 150], [262, 96]] },
  { path: (s) => [390 - 92 * s, 180 + 50 * Math.sin(2.1 * s + 1)], end: 5.6, zips: [1.9, 3.7], hosts: [[240, 228], [96, 138]] },
  { path: (s) => [-30 + 74 * s, -24 + 46 * s + 38 * Math.sin(2.6 * s)], end: 6.6, zips: [2.2, 4.4], hosts: [[150, 112], [280, 238]] },
];
const SCHOOL_N = 8, SCHOOL_LAG = 0.24;
function leechSchool(i) {
  const S = { ...SCHOOLS[i], t: 0, claimed: 0 };
  for (const [hx, hy] of S.hosts) hoverDrone(hx, hy, 9);
  sfx.leechLatch(S.path(0)[0]);
  for (let k = 0; k < SCHOOL_N; k++) leech(-60, { y: -60, mode: 'school', school: S, k, lag: k * SCHOOL_LAG, hp: 4, score: 300 });
}
function leechSchoolStep(e, dt) {
  const S = e.school; if (S.f !== t) { S.f = t; S.t += dt; }   // one clock per school, whoever is left alive
  const s = S.t - e.lag;
  if (s < 0) { e.x = -60; e.y = -60; return; }
  if (s > S.end) { e.gone = true; return; }
  const [x, y] = S.path(s), [x2, y2] = S.path(s + 0.02);
  e.x = x; e.y = y; e.ang = Math.atan2(y2 - y, x2 - x);
  // the ripple: each leech fires a beat after the one in front, from wherever it is along the body
  for (let z = 0; z < S.zips.length; z++) if (!(e.zip > z) && S.t >= S.zips[z] + e.k * 0.07) {
    e.zip = z + 1;
    if (e.y > 10 && e.y < 430 && e.x > 0 && e.x < W) eshotX(e.x, e.y, aim(e.x, e.y), 104, { look: 1, tint: (e.k + z) % 2 ? 'cy' : '' });
  }
  // peel off onto a free drone close by (at most one leech per drone)
  if (S.claimed < S.hosts.length) for (const o of enemies) {
    if (o.type !== 'drone' || o.dead || o.gone || o.claimed || o.leechN > 0) continue;
    if ((o.x - e.x) ** 2 + (o.y - e.y) ** 2 > 62 * 62) continue;
    o.claimed = true; S.claimed++; e.mode = 'seek'; e.hostRef = o; e.school = null; break;
  }
}
function leechHost(e) {
  if (e.hostRef) return !e.hostRef.dead && !e.hostRef.gone && (e.crown ? e.hostRef.life < e.hostRef.stay - 1 : !(e.hostRef.leechN > 0)) ? e.hostRef : null;
  // a leech born of the Matriarch only grafts onto her: a free foreleg first, then her own flanks once her maw is open
  if (e.mother) {
    const m = e.mother; if (m.dead || m.gone || m.phase !== 'fight') return null;
    for (const o of enemies) if (o.parent === m && o.type === 'claw' && !o.dead && !(o.leechN > 0)) return o;
    return m.stage >= 2 && !m['leechSlot' + e.slot] ? m : null;
  }
  let best = null, bd = 1e9;
  for (const o of enemies) {
    if (o === e || o.dead || o.gone || o.boss || o.part || o.type === 'leech' || o.type === 'mite' || o.leechN > 0 || o.type === 'bloom') continue;
    if (o.y < 20 || o.y > 430) continue;
    const d = (o.x - e.x) ** 2 + (o.y - e.y) ** 2; if (d < bd) { bd = d; best = o; }
  }
  return best;
}
// where a leech holds on: under a ship, on a foreleg's claw, or on one of the Matriarch's two flanks
function leechSpot(e, h) {
  if (e.crown) return sawRim(h, h.spin + e.slot * TAU / 6, 30);   // outside the claws, head in
  if (h.type === 'matriarch') return [h.x + (e.slot ? 1 : -1) * 40, h.y + 12];
  if (h.type === 'claw' && h.boxes && h.boxes[0]) { const b = h.boxes[0]; return [h.x + b[0], h.y + b[1] + b[2] * 0.7 + 4]; }
  const r = (h.boxes && h.boxes[0] ? h.boxes[0][2] : 14); return [h.x, h.y + r + 6];
}
// a clot: a slow fat pod that drifts at you and bursts into a ring of seeds (the gap of the ring opens on you)
const LEECH_GORGE = 4.5;
function leechClot(e) {
  const c = aim(e.x, e.y), b = eshotX(e.x, e.y + 8, c, 66, { acc: -40, minS: 22 });
  if (!b) return;
  b.clot = true; b.r = 5;
  later(0.95, () => {
    const i = eBullets.indexOf(b); if (i < 0) return;
    eBullets.splice(i, 1);
    spark(b.x, b.y, 6, '#ff5a6e', 70);
    const n = e.gorged ? 10 : 8; ringX(b.x, b.y, n, 96, gapOn(b.x, b.y, n));
  });
}
// a leech: it hunts the nearest ship it can latch onto and grafts itself to it. While it holds on, the host is
// plated (armoured) and the leech feeds: it spits clots, and once gorged it adds a red feeding beam that locks on
// well before it fires. Kill the leech and the host is bare again.
function leech(x, o) {
  o = o || {};
  return spawn({ type: 'leech', small: true, x, y: o.y ?? -16, hp: o.hp || 7, score: o.score || 700, mode: o.mode || 'seek', school: o.school || null, k: o.k || 0, lag: o.lag || 0, hostRef: o.hostRef || null, ring: !!o.ring, col: o.col || '', spinDir: o.spinDir || 1, ringT: o.off || 0, cyc: 0, host: null, fireT: 0.6, fed: 0, beamT: 0, gorged: false, mother: o.mother || null, slot: o.slot || 0, crown: !!o.crown, boxes: [[0, 0, 9]],
    update(e, dt) {
      e.t += dt;
      if (e.mode === 'school') { leechSchoolStep(e, dt); return; }
      if (e.mode === 'seek') {
        const h = leechHost(e);
        if (h) {
          const [tx, ty] = leechSpot(e, h), dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;
          const sp = Math.min(d / dt, e.mother ? 150 : 175); e.x += dx / d * sp * dt; e.y += dy / d * sp * dt; e.ang = Math.atan2(dy, dx);
          if (d < 6) {
            // latch: the host gets plating, and the leech moves to the front of the queue so shots meet it first
            e.mode = 'latched'; e.host = h;
            if (!(h.leechN > 0)) h.armorWas = !!h.armor;
            h.leechN = (h.leechN || 0) + 1; h.armor = true; if (!h.boss && !h.part) h.hp += 6;
            if (h.type === 'matriarch') h['leechSlot' + e.slot] = e;
            const i = enemies.indexOf(e); if (i > 0) { enemies.splice(i, 1); enemies.unshift(e); }
            e.onTop = true; sfx.graft(); sfx.leechLatch(e.x); spark(e.x, e.y - 6, 8, '#ff5a6e', 90); popup(h.x, h.y - 20, h.boss ? 'SHE PLATES HERSELF' : 'GRAFTED', '#ff8f9a');
          }
        } else if (e.mother && !e.mother.dead) { e.y += 40 * dt; e.x += Math.sin(e.t * 3) * 40 * dt; e.ang = Math.PI / 2; }
        else { e.y += 70 * dt; e.x += Math.sin(e.t * 3) * 30 * dt; e.ang = Math.PI / 2; }
      } else {
        const h = e.host;
        if (!h || h.dead || h.gone) { e.mode = 'seek'; e.host = null; e.onTop = false; }
        else {
          const [sx, sy] = leechSpot(e, h);
          e.x = sx + (e.crown ? 0 : Math.sin(e.t * 3) * 2); e.y = sy; e.ang = -Math.PI / 2;
          if (e.crown) {
            // the crown: head in to the host, and while the crown is set each leech sprays a line straight out
            const a = h.spin + e.slot * TAU / 6; e.ang = a + Math.PI;
            const cyc = ((h.crownT || 0) + 0.6) % 2.6, firing = h.crownT > 0.9 && cyc < 1.5 && h.life < h.stay - 1;
            e.fireT -= dt;
            // Dec 2 (Pat, seeds and thorns): the cyan arms are barbed, a red thorn every fourth shot; graze the pink ones
            if (firing && e.fireT <= 0) { e.fireT += 0.12; const red = e.slot % 2 && thornsOn() && (e.barb = (e.barb || 0) + 1) % 4 === 0; eshotX(e.x, e.y, a + 0.06 * h.hand, 112, red ? null : { look: 1, tint: e.slot % 2 ? 'cy' : '' }, red); if (cyc < 0.13) sfx.leechRing(h.x); }
            if (!firing) e.fireT = 0;
            if (e.y > H + 30) e.gone = true;
            return;
          }
          e.fed += dt; e.fireT -= dt; e.beamT -= dt;
          if (e.ring) {
            // v49, Feeding ring (Pat's pick): while it feeds, a ring of seeds circles its host and is sucked slowly inward,
            // with a smaller ring of the other colour spinning the other way inside it. Then the ring unspools, one seed
            // at a time, into a pinwheel arm, and four red thorns burst out with it
            e.ringT -= dt;
            const leaving = h.stay && h.t > h.stay - 2.2;
            if (e.ringT <= 0 && !leaving && h.y > 30 && h.y < 430) {
              e.ringT = 2.4; sfx.leechRing(h.x); const rot = h.t * 1.7, col = e.cyc++ % 2 ? (e.col ? '' : 'cy') : e.col, oc = col ? '' : 'cy', w = 1.5 * e.spinDir;
              for (let i = 0; i < 16; i++) { const a = rot + i * TAU / 16; eshotX(h.x + Math.cos(a) * 78, h.y + Math.sin(a) * 78, 0, 0, { look: 0, tint: col, orb: { h, cx: h.x, cy: h.y, r: 78, ang: a, w, rel: 1.8 + i * 0.045, out: 0.85, os: 118 } }); }
              for (let i = 0; i < 8; i++) { const a = rot + i * TAU / 8; eshotX(h.x + Math.cos(a) * 48, h.y + Math.sin(a) * 48, 0, 0, { look: 0, r: 3.4, tint: oc, orb: { h, cx: h.x, cy: h.y, r: 48, ang: a, w: -w * 1.3, rel: 1.8 + i * 0.09, out: 0.5, os: 96 } }); }
              later(2.0, () => { if (h.dead || h.gone || !thornsOn()) return; const g = aim(h.x, h.y); for (let i = 0; i < 4; i++) eshot(h.x, h.y, g + Math.PI / 16 + i * TAU / 4, 120, true); });
            }
            if (e.y > H + 30) e.gone = true;
            return;
          }
          if (!e.gorged && e.fed > LEECH_GORGE) { e.gorged = true; e.beamT = 0.4; popup(e.x, e.y + 16, 'GORGED', '#ff3d5a'); spark(e.x, e.y, 12, '#ff3d5a', 110); }
          const onScreen = e.y > 20 && e.y < 470;
          // the beam's sight line follows you for 0.65 s, then holds still for 0.6 s before it fires: step out of it
          if (e.gorged && e.beamT <= 0 && onScreen && !hazards.some(z => z.src === e)) { e.beamT = 3.8; e.fireT = Math.max(e.fireT, 2.2); laser(e, { oy: 8, warn: e.mother && e.mother.stage === 3 ? 1.65 : 1.25, lock: 0.65, burn: 0.75, w: 2.4, col: '#ff3d5a' }); }   // Dec 3 (Pat): on the Matriarch's rage the sight line holds still longer before it fires
          if (e.fireT <= 0 && onScreen && !hazards.some(z => z.src === e)) { e.fireT = e.gorged ? 2.2 : 1.6; leechClot(e); }
        }
      }
      if (e.y > H + 30) e.gone = true;
    },
    onDeath(e) {
      sfx.leechDie(e.x);
      const h = e.host;
      if (h && !h.dead) {
        h.leechN = Math.max(0, (h.leechN || 1) - 1);
        if (h.type === 'matriarch' && h['leechSlot' + e.slot] === e) h['leechSlot' + e.slot] = null;
        if (!h.leechN) { h.armor = h.armorWas; popup(h.x, h.y - 20, 'UNGRAFTED', '#b8ffcf'); }
        spark(h.x, h.y, 10, '#b8ffcf', 120);
      }
    },
    draw: drawLeech });
}

// ---------- the Spindle: Stage 2's mid-boss ----------
// A plated core turning three gun arms. Arm tips throw sprinkler spirals; the core answers with bursts that
// stop and turn on you, and curtains with one gap.
const SPINDLE_ARM = 42;
function spindleTip(e, i) { const r = e.spin + i * TAU / 3, k = ENEMY_S * BOSS_S; return [e.x - Math.sin(r) * SPINDLE_ARM * k, e.y + Math.cos(r) * SPINDLE_ARM * k, r + Math.PI / 2]; }
function startSpindle() {
  holdTimeline = true;
  showBanner('WARNING', 'THE SPINDLE IS TURNING', '#ff6b7e', 2.4); sfx.alarm();
  later(2.2, () => {
    bossRef = spawn({ type: 'spindle', name: 'SPINDLE', x: 180, y: -70, hp: 280, armor: true, boss: true, big: true, score: 9000, phase: 'enter', pat: 0, patT: 0, shotT: 0, t2: 0, spin: 0, spinV: 0.8, life: 0, childMax: 0,
      boxes: [[0, 0, 20]],
      update(e, dt) {
        e.t += dt; e.spin += dt * e.spinV;
        if (e.phase === 'enter') { e.y += (130 - e.y) * Math.min(1, dt * 1.5); if (e.y > 122) { e.phase = 'fight'; e.patT = 0; } return; }
        if (e.phase === 'leave') { e.y -= 70 * dt; e.spinV += dt; if (e.y < -100) { e.gone = true; bossRef = null; holdTimeline = false; showToast('THE SPINDLE WITHDREW', '#7f9c94'); } return; }
        e.life += dt; e.patT += dt; e.shotT -= dt; e.t2 -= dt;
        e.x = 180 + Math.sin(e.life * 0.4) * 60; e.y = 130 + Math.sin(e.life * 0.9) * 10;
        if (e.pat === 0) {
          // spinning triangles from the hub, each turning against the last, while the tips trail slow thread
          e.spinV = 0.9;
          if (e.shotT <= 0) { e.shotT = 0.85; e.tk = (e.tk || 0) + 1; spindleTri(e.x, e.y, e.spin, 96, e.tk % 2 ? 0.9 : -0.9); }
          if (e.t2 <= 0) { e.t2 = 0.3; for (let i = 0; i < 3; i++) { const [x, y, a] = spindleTip(e, i); if (y > e.y) eshotX(x, y, a, 26, { acc: 34, maxS: 110 }); } }
        } else if (e.pat === 1) {
          // lightning: each arm throws a jagged bolt along itself as it comes round underneath
          e.spinV = -0.5;
          if (e.shotT <= 0) { e.shotT = 0.11; for (let i = 0; i < 3; i++) { const [x, y, a] = spindleTip(e, i); if (Math.sin(a - Math.PI / 2) > -0.2 && y > e.y - 10) spindleBolt(x, y, a - Math.PI / 2); } }
          if (e.t2 <= 0) { e.t2 = 1.7; spindleTri(e.x, e.y, aim(e.x, e.y) + Math.PI / 6, 120, 0); }
        } else {
          // the sprinkler: spun up hard, the tips fling shots sideways off the turn in two speeds
          e.spinV = 2.1;
          if (e.shotT <= 0) { e.shotT = 0.075; e.sk = (e.sk || 0) + 1; for (let i = 0; i < 3; i++) { const [x, y, a] = spindleTip(e, i); eshotX(x, y, a, e.sk % 2 ? 78 : 118); } }
          if (e.t2 <= 0) { e.t2 = 1.9; for (const k of [-0.7, 0.7]) spindleTri(e.x, e.y, e.spin, 105, k); }
        }
        if (e.patT > 5) { e.pat = (e.pat + 1) % 3; e.patT = 0; e.shotT = 0.5; e.t2 = 0.6; }
        if (e.life > 50) e.phase = 'leave';
      },
      onDeath(e) {
        for (let i = 0; i < 3; i++) { const [x, y] = spindleTip(e, i); later(i * 0.12, () => explode(x, y, 1.5)); }
        bigBlast(e.x, e.y, 26, 7); cancelBullets(); bossRef = null; later(1.5, () => { holdTimeline = false; showBanner('SPINDLE DOWN', '', '#ffb347', 2); });
      },
      draw: drawSpindle });
  });
}

// ---------- the Hive Matriarch: Stage 2's boss ----------
// v50 (Pat): the Strider. Six long thin legs, half insect half machine, a gnarled many-eyed head, and an egg sac so
// huge it fills the sky behind her: she hangs off its front on a ribbed umbilical and steel tethers, her back legs
// hooked into its skin. Phase 1: her two front legs stab and pinch and must be shot off; her body is plated shut.
// Phase 2: the maw opens and she sprays spirals, weaving streams and mites. Phase 3: rage.
// Legs, right side in game units (the left is the mirror): [hip x, hip y, foot x, foot y]. Each leg's sprite is
// centred on its hip, so it turns about the hip.
// Dec 1 (Pat): Gemini's Matriarch. The hips sit in her new body's sockets; the feet reach the same way as before
const M3_LEGS = [[63.0, 16.25, 86.35, 115.39], [71.75, -22.5, 155.34, 67.66], [64.25, -61.25, 116.29, -172.64]], M3_LEG_KEYS = ['f', 'm', 'r'];
const M3_MAW = 62;                    // her mouth, below her centre (game units)
const M3_ANK = [36.47, 80.47];          // the front leg's ankle, from its hip
// the egg sac is drawn behind everything (16b-deep-bg) where she hangs, and sinks away once she dies
const MAT_SAC = { m: null, x: 180, y: -300, dieT: -1, fall: [] };
function m3LegRot(m, i, side) {
  const r = m.stage === 3 ? 1.8 : 1, w = m.stage === 3 ? 1.6 : 1, ph = side > 0 ? 0 : 1.6;
  if (i === 0) { const c = m['leg' + side]; return side * (0.09 * r * Math.sin(m.t * 1.3 * w + ph) + (c && !c.dead ? (c.snap || 0) : 0)); }
  if (i === 1) { const sl = m['slam' + side] || 0; return side * (0.05 * r * Math.sin(m.t * 0.9 * w + ph) + 0.06 * r * Math.pow(Math.max(0, Math.sin(m.t * 2.3 * w + ph * 2)), 6) + 0.32 * Math.sin(Math.min(1, sl) * Math.PI)); }
  return side * 0.025 * r * Math.sin(m.t * 0.7 * w + ph);
}
// a point on a leg (dx, dy from the hip, right-side units), turned with the leg and placed on the screen
function m3LegPt(m, i, side, dx, dy) {
  const L = M3_LEGS[i], a = m3LegRot(m, i, side), c = Math.cos(a), s = Math.sin(a), x = side * dx, y = dy;
  return [m.x + side * L[0] + x * c - y * s, m.y + L[1] + x * s + y * c];
}
function clawPose(c) {
  const m = c.parent, L = M3_LEGS[0], fx = L[2] - L[0], fy = L[3] - L[1];
  const [tx, ty] = m3LegPt(m, 0, c.side, fx, fy), [ax, ay] = m3LegPt(m, 0, c.side, M3_ANK[0], M3_ANK[1]);
  const [kx, ky] = m3LegPt(m, 0, c.side, (fx + M3_ANK[0]) / 2, (fy + M3_ANK[1]) / 2);
  return { sx: m.x + c.side * L[0], sy: m.y + L[1], tx, ty, ax, ay, kx, ky };
}
function startMatriarch() {
  holdTimeline = true;
  MAT_SAC.dieT = -1; MAT_SAC.fall.length = 0;
  const m = spawn({ type: 'matriarch', name: 'HIVE MATRIARCH', x: 180, y: -110, hp: 240, boss: true, big: true, score: 40000, phase: 'enter', stage: 1, shotT: 1, t2: 0, t3: 0, spin: 0, maw: 0, childMax: 0,
    boxes: [[0, 12, 35], [0, 48, 24]],
    update(e, dt) {
      for (const f of MAT_SAC.fall) { f.t += dt; f.vy += 260 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt; }
      MAT_SAC.fall = MAT_SAC.fall.filter(f => f.y < H + 260);
      e.t += dt; e.spin += dt * (e.stage === 3 ? 1.5 : 0.8);
      e.maw += ((e.stage >= 2 ? 1 : 0) - e.maw) * Math.min(1, dt * 3);
      if (e.phase === 'enter') {
        e.y += (135 - e.y) * Math.min(1, dt * 1.1);
        if (e.y > 127) {
          e.phase = 'fight'; e.t = 0; e.invuln = true; e.hp = 0; e.maxhp = 0; e.childMax = 2 * 95;
          // her two front legs are the guard: shoot them off. (Their type stays 'claw' so her leeches find them.)
          for (const side of [-1, 1]) e['leg' + side] = spawn({ type: 'claw', name: 'FORELEG', part: true, bigPart: true, parent: e, side, x: e.x, y: e.y, hp: 95, score: 4000, fireT: 1 + (side > 0 ? 0.6 : 0), alt: 0, boxes: [[0, 0, 13]],
            update(c, dt) {
              c.t += dt; c.snap = Math.max(0, (c.snap || 0) - dt * 2.2); const P = clawPose(c);
              c.x = P.ax; c.y = P.ay; c.boxes = [[P.tx - c.x, P.ty - c.y, 13], [0, 0, 12], [P.kx - c.x, P.ky - c.y, 11]];
              c.fireT -= dt;
              if (c.fireT <= 0) {
                // the foreleg stabs in and pinches: two arms of shots closing on you from either side of its claw
                c.fireT = 1.7; c.alt++; c.snap = -0.22;
                matPincer(P.tx, P.ty);
                if (c.alt % 3 === 0 && thornsOn()) eshot(P.tx, P.ty, aim(P.tx, P.ty), 205, true);
              }
            },
            onDeath(c) {
              const P = clawPose(c), mm = c.parent; explode(P.ax, P.ay, 1.8); explode(P.sx, P.sy, 1.2);
              spark(P.sx, P.sy, 14, '#ff5a6e', 120); mm['legGone' + c.side] = true;
              // the leg drops away, turning as it falls
              MAT_SAC.fall.push({ key: 'st_m3_leg_f' + (c.side > 0 ? 'R' : 'L'), x: P.sx, y: P.sy, rot: m3LegRot(mm, 0, c.side), vx: c.side * 40, vy: -30, vr: c.side * 1.6, t: 0 });
              if (!enemies.some(o => o.parent === mm && o.type === 'claw' && !o.dead && o !== c)) {
                mm.invuln = false; mm.stage = 2; mm.childMax = 0; mm.hp = mm.maxhp = 230; mm.shotT = 1; mm.t2 = 1.8; mm.t3 = 3;
                cancelBullets(); showBanner('MAW OPEN', 'STRIKE THE OPEN MAW', '#ff6b7e', 2.2);
              } else showToast('FORELEG DOWN: ONE LEFT', '#ffb347');
            },
            draw() {} });   // drawn with her body, behind it
        }
        return;
      }
      e.x = 180 + Math.sin(e.t * 0.4) * (e.stage === 1 ? 40 : 60);
      e.y = 135 + Math.sin(e.t * 0.65) * 14;
      e.shotT -= dt; e.t2 -= dt; e.t3 -= dt;
      const mx = e.x, my = e.y + M3_MAW;
      // v35: she is where the leeches come from. Every few seconds she births one from her maw; it grafts onto a
      // claw (plating it) or, once her maw is open, onto her own flank (plating her). Shoot them off to get through.
      e.broodT = (e.broodT ?? 3) - dt;
      if (e.broodT <= 0) {
        e.broodT = e.stage === 1 ? 7 : e.stage === 2 ? 6 : 5;
        const mine = enemies.filter(o => o.type === 'leech' && o.mother === e && !o.dead).length;
        if (mine < 2) { e.birth = (e.birth || 0) + 1; leech(mx, { y: my, mother: e, slot: e.birth % 2 }); spark(mx, my, 10, '#ff5a6e', 100); sfx.graft(); e.maw = Math.max(e.maw, 0.6); }
      }
      if (e.stage === 1) {
        // behind her forelegs she lays eggs that drift down and hatch into aimed shots
        if (e.shotT <= 0) { e.shotT = 2.1; e.alt = (e.alt || 0) + 1; const c = aim(mx, my); for (const k of [-0.5, 0, 0.5]) matEgg(mx, my, c + k + (e.alt % 2 ? 0.12 : -0.12)); }
      } else if (e.stage === 2) {
        // v50: her web, with acid mortars between webs, and mites
        if (e.shotT <= 0) { e.shotT = 3.6; matWeb(mx, my); }
        if (e.t2 <= 0) { e.t2 = 3.6; if (e.webbed) matMortar(mx, my, 5); e.webbed = true; }
        if (e.t3 <= 0) { e.t3 = 5; for (let i = 0; i < 4; i++) later(i * 0.15, () => mite(e.x + (i % 2 ? 40 : -40), i % 2 ? 1 : -1, { vy: 140, amp: 90 })); }
      } else {
        // v50, rage: her middle legs stampede in turn, eggs burst in the sac behind her, and her maw throws a lattice
        e.slamT = (e.slamT ?? 0.6) - dt;
        if (e.slamT <= 0) {
          e.slamT = 0.9; e.slamSide = -(e.slamSide || 1); e['slam' + e.slamSide] = 1;
          const L = M3_LEGS[1]; later(0.12, () => { if (!e.dead) { const [fx, fy] = m3LegPt(e, 1, e.slamSide, L[2] - L[0], L[3] - L[1]); matSlam(fx, Math.min(fy, 330)); } });
        }
        e.hatchT = (e.hatchT ?? 1) - dt;
        if (e.hatchT <= 0) {
          e.hatchT = 1.25;
          // on the sac's lower rim, where the seeds fly out over open space and read clearly
          for (let n = 0; n < 2; n++) { let hx = 20 + Math.random() * 320; if (Math.abs(hx - e.x) < 75) hx = e.x + Math.sign(hx - e.x || 1) * 75; if (hx > 12 && hx < 348) matHatch(hx, e.y + 28 + Math.random() * 22); }
        }
        if (e.t2 <= 0) { e.t2 = 2.6; lattice(mx, my, 14, 92, e.spin, 0.7); }
      }
      for (const sd of [-1, 1]) e['slam' + sd] = Math.max(0, (e['slam' + sd] || 0) - dt * 3);
    },
    onZero(e) {
      if (e.stage !== 2) return false;
      e.stage = 3; e.hp = e.maxhp = 210; e.shotT = 0.8; e.t2 = 1.6; e.t3 = 1; e.slamT = 0.8; e.hatchT = 1.4;
      cancelBullets(); explode(e.x, e.y + 20, 1.6); shake = Math.max(shake, 0.4);
      showBanner('RAGE', 'SHE WILL NOT DIE QUIETLY', '#ff6b7e', 2.2);
      return true;
    },
    onDeath(e) {
      for (const o of enemies) if (o !== e && !o.dead) { o.dead = true; explode(o.x, o.y, o.big ? 1.4 : 0.8); }
      bigBlast(e.x, e.y, 40, 14); cancelBullets(); bossRef = null;
      MAT_SAC.dieT = t; MAT_SAC.x = 180 + (e.x - 180) * 0.7; MAT_SAC.y = e.y - 75; sacBurstStart();
      startVictory(e);
    },
    draw: drawMatriarch });
  bossRef = m; m.song = 'bmatriarch'; MAT_SAC.m = m;
  bossIntro(m, 'STAGE 2 GUARDIAN', 'Mother of the swarm, waiting in orbit', '#ff9cc8');
}

// ---------- Stage 2 timeline ----------
const TL2 = [
  [1.0, () => showBanner('STAGE 2', 'HIGH ORBIT', '#9fd8ff', 2.6)],
  [2.6, () => miteSwarm('left', 8)],
  [4.0, () => miteSwarm('right', 8)],
  [5.6, () => { turret(80); turret(280); }],
  [7.5, () => { lamprey(120); droneWave('right', 4); }],
  [10.5, () => { miteSwarm('center', 10); bloom(90); bloom(270); }],
  [13, () => { showBanner('LEECHES', 'THEY GRAFT ON AND FEED. SHOOT THEM OFF FAST', '#ff5a6e', 2.6); sower(180, { ty: 120 }); }],
  [14.5, () => { leech(60); leech(300); }],
  [17.5, () => { turret(130); turret(230); miteSwarm('left', 6); }],
  [20, () => { showBanner('LASERS', 'WATCH THE SIGHT LINE. HUG THE EDGE TO GRAFT', '#ff5ad2', 2.6); lancer(90, { mode: 'aim' }); lamprey(240, { amp: 80 }); }],
  [23.5, () => { needler(90, 0.6); needler(270, 0.9); }],   // v48: no ground in orbit (Pat); flyers replace the husks
  // v49: Pat's crafted Stage 2 patterns (Murmuration, Feeding ring, Golden spiral, Vertebrae, Gravity well)
  // v51: fewer stray leeches and lampreys; the leech gets its one big moment instead, the Feast
  // Dec 1 (Pat, one graft twist per stage): sap beams. The lone sweep first, the funnel and the wheel later
  [23.9, () => lancer(180, { mode: 'sap', ty: 86, life: 7.8 })],   // Dec 3 (Pat): no SAP BEAMS banner, LASERS is enough
  [29.2, () => murmuration(false)],   // the sap sweep fills the lull the two blooms used to
  [31, () => { lamprey(100, { n: 7 }); lamprey(260, { n: 7, amp: -95 }); }],
  [34.5, () => { feedPair(); }],   // Pat: the Broodline's crawler preview is cut for now
  [39.5, () => turret(180, { mode: 'spiral', hy: 118, stay: 7, hp: 60, armor: true })],
  // v51: the two quiet stretches filled: mites cross under the golden spiral, and lasers sweep the well's last waves
  [42.5, () => miteSwarm('left', 6)],
  [44.5, () => miteSwarm('right', 6)],
  [46.5, () => { needlerSquad(5); leech(180); }],
  [48.8, () => { sower(180, { ty: 110 }); droneWave('right', 5); }],
  [52, () => startBroodline()],
  [54, () => { turret(90); turret(270); }],
  [57, () => { lamprey(180, { n: 8, amp: 110, rib: true }); later(5, () => lamprey(180, { n: 8, amp: -110, rib: true })); }],
  [61.5, () => { lancer(64, { mode: 'sapdown', side: 1, ty: 64, life: 8, hp: 22 }); lancer(296, { mode: 'sapdown', side: -1, ty: 64, life: 8, hp: 22 }); later(1.4, () => miteSwarm('center', 8)); }],
  [64, () => { bloom(120); bloom(240); }],
  [66, () => sowerHelix()],
  [69.5, () => murmuration(true)],
  [78, () => crownFeast()],
  [84, () => leechSchool(0)],
  [87.5, () => shedScissors()],   // Dec 4 (Pat: fill the thin stretches): two leech schools gave way to a laser set piece
  [95.5, () => gravityWell()],
  [100.5, () => lancer(180, { mode: 'sapwheel', ty: 150, life: 7.8, hp: 36 })],
  [105.5, () => { lamprey(200, { n: 8, rib: true }); needler(80, 0.6); needler(280, 0.9); }],
  [110.2, () => { feedPair(); miteSwarm('left', 6); }],
  [116.5, () => turret(180, { mode: 'spiral', hy: 112, stay: 6.5, hp: 60, armor: true })],
  [122, () => crosshair(180)],   // Dec 4: the run-up to the Matriarch was nearly empty
  [124.5, () => miteSwarm('center', 8)],
  [128.5, () => { showBanner('WARNING', 'THE MATRIARCH STIRS', '#ff6b7e', 2.8); sfx.alarm(); }],
  [131.5, () => startMatriarch()],
];

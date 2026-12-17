// Bio Stage 2 end boss, the OSSUARY (moved out of 11a2-bioarmour.js on Dec 13 so it can grow on its own)
// ---------- the guardian: the bone warship (242 x 331) ----------
// Dec 13 set-piece pass. Entrance: WARNING plate and alarm, the background dims, the warship's shadow sweeps down the
// screen ahead of it and the hull slides in slowly on long engine plumes, landing with a shudder.
// Three phases, each ONE signature pattern on a fixed cycle that gets faster and fuller as the ship loses parts:
//  1 BONE CURTAIN: the upper gun clusters each sweep a curtain of pink rice bands across the field (one side, then the
//    other); the lower clusters answer with one red dart triplet, then a pink lane from the faces and a slow orb ring.
//  2 MARROW SHELLS: the cannon arms lob braking seed shells that all burst on the same beat into rice rings set half a
//    step apart, then the centre face turns a rice wheel; a dart triplet and a lane close the cycle.
//  3 REQUIEM SPIRAL: the faces are the target. The side faces spin mirrored spirals, then the centre face throws a
//    double-helix corkscrew at you; darts and a lane close the cycle. Under half health the spirals gain an arm and
//    the corkscrew splits in three; near death the cycle runs faster and a slow orb ring joins.
// A gun cluster or arm that dies breaks OFF: its own layer tumbles away down the screen (turn frames made at art size,
// tools/art/fx/ossuary/falls.py), shedding bone chips and smoke, and its socket stays an amber wound that smoulders.
// Parts light up when hit and glow, smoke and spark as they weaken. A phase ends under a full white flash with a
// shudder. Death (the engine's staged death, 10h, plus osDying): blasts walk across the hull, the shoulders and the
// keel shear off, it tilts left and sinks, then a full white flash, the bullets cleared and a huge blast.
const OS_CL = { TL: [14, 143, 3, 140], BL: [10, 194, 2, 197], TR: [228, 143, 239, 140], BR: [232, 194, 240, 197] };   // part centre, muzzle
const OS_ARM = { AL: [42, 292, 38, 324], AR: [200, 292, 204, 324] }, OS_FACES = [[106, 168], [119, 166], [132, 168]], OS_MOUTH = [120, 182];
const OS_HP = { cl: 95, arm: 200, face: 600 };   // Dec 13: up about 18% (the bot's fight was 55-59 s; aim 60-100)
// where each part's tumble frame is centred (its layer's box centre), its socket (the wound left), the way it falls
const OS_FALL = { TL: [23, 148, -1], BL: [11, 195.5, -1], TR: [219, 148, 1], BR: [231, 195.5, 1], AL: [46, 288.5, -1], AR: [196.5, 288.5, 1] };
const OS_SOCK = { TL: [34, 145], BL: [30, 194], TR: [208, 145], BR: [212, 194], AL: [50, 262], AR: [192, 262] };
// death: hull pieces that shear off (art polygons; drawn by clipping the hull sprite, no extra art), with when and where
const OS_SHEAR = [
  { k: 'SR', at: 0.75, vx: 46, P: [[206, 70], [178, 62], [144, 78], [142, 112], [164, 128], [198, 124], [208, 100]] },
  { k: 'SL', at: 1.35, vx: -46, P: [[36, 70], [64, 62], [98, 78], [100, 112], [78, 128], [44, 124], [34, 100]] },
  { k: 'KL', at: 1.95, vx: -14, P: [[86, 238], [156, 238], [152, 268], [121, 298], [90, 268]] }];
// death: the blasts walk this line across the hull (right shoulder, over the faces, left shoulder, down the keel)
const OS_WALK = [[196, 96], [176, 120], [156, 140], [140, 160], [121, 174], [100, 160], [84, 140], [64, 118], [46, 96], [70, 180], [96, 210], [146, 210], [121, 240], [121, 270]];
const OS_P1 = 5.0, OS_P2 = 4.8, OS_P3 = 5.4, OS_ENTER = 5.4;
const osAt = (e, u, v) => [e.x - 121 + u, e.y - 165.5 + v];
// the same art point on the tilted hull (the staged death tips it about its centre)
function osAtT(e, u, v) { const a = e.dieTilt || 0, dx = u - 121, dy = v - 165.5, c = Math.cos(a), s = Math.sin(a); return [e.x + dx * c - dy * s, e.y + dx * s + dy * c]; }
// the cycle clock: cn counts cycles, cq is the time inside the current one. When the period changes (a part lost, low
// health) the count carries on from where it was, so no step repeats or is skipped
function osCycle(e, T, P) {
  const c = e.cyc || (e.cyc = { b: 0, t: T, p: P });
  if (c.p !== P) { c.b += (T - c.t) / c.p; c.t = T; c.p = P; }
  const x = c.b + (T - c.t) / P, n = Math.floor(x); return [n, (x - n) * P];
}
const osSmooth = (u) => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
let osShadow = null, osWound = null;
// Dec 14 (Pat via Muse: the Warden is too easy for a mid-boss; the Ossuary becomes the mid-boss, a new end boss
// comes after): startOssuaryMid() is the same fight as a sentinel. Its parts and faces have 60% of the health, it
// holds the clock while it fights, and its death clears the field under a full white flash and the stage goes on.
function startOssuaryMid() { return startOssuary({ mid: true }); }
function startOssuary(o) {
  o = o || {}; const mid = !!o.mid;
  holdTimeline = true; thornsFlag = true;
  showNamePlate('OSSUARY', mid ? 'SENTINEL' : 'GUARDIAN', 'A WARSHIP GROWN FROM BONE', '#ff6b7e', 3.6); sfx.alarm();
  const e = spawn({ type: 'ossuary', name: 'OSSUARY', guardian: !mid, mid, hpK: mid ? 0.6 : 1, x: 180, y: -240, ty: 150, hp: 0, maxhp: 0, boss: true, big: true, invuln: true, noTouch: true, noSteal: true,
    score: mid ? 20000 : 30000, deathTilt: -1, ph: 0, tt: 0, clock: 0, em: {}, shells: [], stage: 0, stages: 3, childMax: 0, boxes: [], sw: 0, spin: 0,
    phase: 'enter', ent: 0, dim: 0, shud: 0, falls: [], plateFalls: [], plN: 0, lost: [], by: {}, cyc: null,
    deathBoxes: [[0, -20, 80], [-60, 40, 50], [60, 40, 50], [0, 110, 50]],
    update: osUpdate, draw: osDraw, dyingFx: osDying,
    onDeath(e) {
      for (const q of e.plateFalls) parts.push(q); e.plateFalls = [];   // split-shell precedent: loose plates hand to particles
      flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets(); e.shells = []; bossRef = null;
      for (const [u, v] of [[60, 110], [182, 110], [121, 230]]) { const [x, y] = osAt(e, u, v); explode(x, y, 2.4); }
      bigBlast(e.x, e.y + 10, 120, 20); shake = Math.max(shake, 1.2);
      if (e.mid) { if (stageStats) stageStats.ossDown = true; holdTimeline = false; bioAfterWarden(e.x, e.y + 20); bioWreckStart(e); }
      else startVictory(e); } });
  underAll(e); bossRef = e; if (!mid) e.song = 'bmatriarch';
  osPhase(e, 1);
}
function osPhase(e, p) {
  e.ph = p; e.tt = 0; e.em = {}; e.pend = false; e.stage = p; e.cyc = null;
  const part = (k, u, v, hp, r, dy) => { const o = spawn({ type: 'os_part', part: true, bigPart: true, parent: e, big: true, noTouch: true, k, u, v, hp, maxhp: hp, score: p === 1 ? 3000 : 5000, boxes: [],
    update(o, dt) { o.t += dt; [o.x, o.y] = osAt(o.parent, o.u, o.v); o.invuln = o.parent.phase === 'enter'; }, draw() {}, onDeath: osPartGone }); o.boxes = [[0, dy || 0, r]]; [o.x, o.y] = osAt(e, u, v); e.by[k] = o; };
  if (p === 1) { for (const k in OS_CL) part(k, OS_CL[k][0], OS_CL[k][1], Math.round(OS_HP.cl * e.hpK), 17); e.childMax = 4 * Math.round(OS_HP.cl * e.hpK); }
  else if (p === 2) { for (const k in OS_ARM) part(k, OS_ARM[k][0], OS_ARM[k][1], Math.round(OS_HP.arm * e.hpK), 24); e.childMax = 2 * Math.round(OS_HP.arm * e.hpK); }
  if (p < 3) for (const k in e.by) { const o = e.by[k]; if (!o.dead) bioMark(() => ({ x: o.x + o.boxes[0][0], y: o.y + o.boxes[0][1], r: o.boxes[0][2], live: !o.dead && !e.dead && !e.dying, broke: o.dead, hit: o.flashT > 0, lk: lockOn === o, ready: !o.invuln }), p === 1 ? 0.2 : 0.6); }   // Dec 13: target marks fly in onto the breakable parts
  else { e.childMax = 0; e.invuln = false; e.hp = e.maxhp = Math.round(OS_HP.face * e.hpK); e.boxes = [[-2, 2, 26]]; }
}
const osLive = (e, k) => { const o = e.by[k]; return !!o && !o.dead; };
// bone chips flung from a break
function osChips(x, y, n, sp) {
  if (parts.length > 1000) return;
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(0.4, 1) * sp, life = rand(0.45, 0.9);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 30, life, max: life, size: Math.random() < 0.35 ? 2 : 1, kind: 'chip', color: BONE_CHIP[(Math.random() * BONE_CHIP.length) | 0] }); }
}
function osPartGone(o) {
  const e = o.parent, [fu, fv, side] = OS_FALL[o.k], arm = o.k[0] === 'A';
  partBlast(o.x, o.y, arm ? 24 : 14, arm ? 4 : 2, 0); bioSfx.snap(arm);   // Dec 14 (Pat): parts never shake (Dec 15: the snap was stuck inside this comment)
  e.lost.push(o.k);
  // the part itself breaks off and tumbles away down the screen
  const [fx, fy] = osAt(e, fu, fv);
  e.falls.push({ key: 'bio_os_' + o.k + '_r', x: fx, y: fy, vx: side * rand(arm ? 30 : 55, arm ? 45 : 80), vy: arm ? rand(-20, 0) : rand(-70, -45), fr: 0, vr: side * (arm ? 5 : 9), life: 2.6, max: 2.6, sm: 0 });
  osChips(o.x, o.y, arm ? 26 : 16, arm ? 260 : 210);
  const [sx, sy] = osAt(e, ...OS_SOCK[o.k]); spark(sx, sy, 14, '#ffb347', 200);
  e.shud = Math.max(e.shud, 0.35);
  if (enemies.some(p => p.parent === e && !p.dead && p !== o)) return;
  // the last part of the phase: a full white flash clears the field, the ship shudders and roars, then the next phase
  e.pend = true; flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets(); e.shells = []; sfx.boom(true, o.x);
  e.shud = 1.3; tone(38, 1.1, 'sawtooth', 0.12, 0.6); tone(55, 0.9, 'sine', 0.2, 0.5);
  later(1.6, () => { if (e.dead || e.dying) return; osPhase(e, e.ph + 1); });
}
// Dec 15 (Pat: flesh layer so armour panels blow off like other enemies; revised same evening:
// two big plates maximum, only over the generated central/lower bared flesh, rest of hull never
// ablates). Split-shell process: flesh underlayer (bio_os_F), seam components grouped/clipped
// into OS_PLATES (11a6z, tools/art/fx/ossuary/flesh_plates.py). Both plates stay on through
// phases 1-2; lower blows at phase-3 half health, upper at 20% (or death shear). Quiet snap.
function osPlateOff(e, i, kick) {
  const [key, cx, cy] = OS_PLATES[i];
  e.plateFalls.push({ kind: 'plate', key: (e.ph === 3 ? 'bio_osd_p' : 'bio_os_p') + i, x: Math.round(e.x), y: Math.round(e.y),
    vx: (i ? -18 : 14) * kick * rand(0.7, 1.3), vy: rand(25, 55) * kick,
    rot: 0, vr: 0, size: 1, life: 1.1, max: 1.1, burn: true });
  const [x, y] = osAt(e, cx, cy); osChips(x, y, 8, 150);
}
function osAblate(e) {
  if (!artOk('bio_os_F') || e.ph !== 3 || !(e.maxhp > 0)) return;
  const f = Math.max(0, e.hp) / e.maxhp, want = f <= 0.2 ? 2 : f <= 0.5 ? 1 : 0;
  let snapped = false;
  while (e.plN < want) { osPlateOff(e, e.plN++, 1); snapped = true; }
  if (snapped) bioSfx.snap(false);
}
// the tumbling parts and the smouldering sockets (run while it fights and while it dies)
function osFx(e, dt) {
  for (const q of e.plateFalls) { const f = Math.pow(0.97, dt * 60); q.vx *= f; q.vy = q.vy * f + 110 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; }
  e.plateFalls = e.plateFalls.filter(q => q.life > 0);
  for (const q of e.falls) {
    q.vy += 150 * dt; q.vx *= Math.pow(0.6, dt); q.x += q.vx * dt; q.y += q.vy * dt; q.fr += q.vr * dt; q.life -= dt;
    q.sm -= dt; if (q.sm <= 0) { q.sm = 0.05; parts.push({ x: q.x + rand(-4, 4), y: q.y + rand(-4, 4), vx: rand(-10, 10), vy: rand(-30, -10), life: 0.9, max: 0.9, size: rand(4, 7), kind: 'smoke' });
      if (Math.random() < 0.5) parts.push({ x: q.x + rand(-3, 3), y: q.y + rand(-3, 3), vx: rand(-20, 20), vy: rand(-40, -10), life: 0.35, max: 0.35, size: rand(3, 5), kind: 'fire' }); }
  }
  e.falls = e.falls.filter(q => q.life > 0 && q.y < H + 80);
  if (e.dying) return;
  for (const k of e.lost) {
    if (Math.random() < dt * 5) { const [x, y] = osAt(e, ...OS_SOCK[k]); parts.push({ x: x + rand(-3, 3), y: y + rand(-2, 3), vx: rand(-8, 8), vy: rand(-35, -15), life: 0.8, max: 0.8, size: rand(3, 6), kind: 'smoke', color: '#3a3036' }); }
    if (Math.random() < dt * 3) { const [x, y] = osAt(e, ...OS_SOCK[k]); spark(x, y, 2, '#ffb347', 70); }
  }
  // a weakened part smokes and spits sparks
  for (const k in e.by) { const o = e.by[k]; if (o.dead || !(o.maxhp > 0)) continue; const f = o.hp / o.maxhp;
    if (f < 0.5 && Math.random() < dt * (f < 0.25 ? 7 : 3)) parts.push({ x: o.x + rand(-6, 6), y: o.y + rand(-6, 6), vx: rand(-8, 8), vy: rand(-30, -10), life: 0.7, max: 0.7, size: rand(3, 5), kind: 'smoke', color: '#3a3036' });
    if (f < 0.25 && Math.random() < dt * 4) spark(o.x + rand(-6, 6), o.y + rand(-6, 6), 3, '#ffcc6e', 90); }
}
function osUpdate(e, dt) {
  e.t += dt; e.clock += dt;
  osFx(e, dt); osAblate(e);
  if (e.phase === 'enter') {
    // the entrance: dim, shadow first, then the hull slides in on its engines and lands with a shudder
    e.ent += dt; const u = osSmooth((e.ent - 1.0) / (OS_ENTER - 1.2));
    e.dim = Math.min(0.42, e.ent * 0.5);
    e.y = -240 + (e.ty + 240) * u; e.x = 180;
    if (e.ent > 1.0 && gate('osRumble', 700)) tone(42, 0.7, 'sine', 0.1, 0.8);
    if (e.ent > 3.9 && !e.talked) { e.talked = true; if (bioLook && storyOn) storyTalk('ossuary', null, true); }   // Dec 14: the bio story, once the hull is in view
    if (e.ent >= OS_ENTER) { e.phase = 'fight'; e.y = e.ty; e.shud = 0.6; sfx.boom(true, e.x); tone(36, 1.0, 'sawtooth', 0.12, 0.6);
      }   // no phase banners (Pat Dec 14)
    return;
  }
  e.dim += ((e.ph === 3 ? 0.2 : 0.14) - e.dim) * Math.min(1, dt * 0.8);
  const sw = [0, 22, 40, 58][e.ph], per = [1, 10, 9, 8][e.ph];
  e.sw += (sw - e.sw) * Math.min(1, dt * 0.8);
  e.x = 180 - e.sw * Math.sin(e.clock * TAU / per);
  e.y = e.ty;
  if (e.shud > 0) { e.shud -= dt; const k = Math.min(1, e.shud) * 2.2; e.x += rand(-k, k); e.y += rand(-k, k) * 0.5 - 4 * Math.min(1, e.shud); }
  // shells: seed orbs from the cannons that brake and all burst on their beat into rice rings
  for (const s of e.shells) { s.t += dt; if (s.t > s.at) { s.done = true; if (eBullets.includes(s.b)) { eBullets.splice(eBullets.indexOf(s.b), 1); explode(s.b.x, s.b.y, 0.6);
    for (let q = 0; q < s.n; q++) eshotX(s.b.x, s.b.y, (q + s.off) * TAU / s.n + Math.PI / 2, 80, { look: 1 }); } } }
  e.shells = e.shells.filter(s => !s.done);
  if (e.pend || cine) return;
  e.tt += dt; if (e.tt < 1.0) return;
  const F = OS_FACES.map(([u, v]) => osAt(e, u, v)), lostN = e.lost.length;
  // one cycle at a time: cq is the time in the cycle, cn the cycle's number; at(id, s) fires once per cycle at time s
  const T = e.tt - 1.0;
  const at = (id, s, fn) => { if (cq >= s && e.em[id] !== cn) { e.em[id] = cn; fn(); } };
  let P, cq, cn;
  if (e.ph === 1) {
    P = OS_P1 - 0.45 * lostN; [cn, cq] = osCycle(e, T, P);
    // BONE CURTAIN: each upper gun sweeps bands of rice from its own side across the field (a lower gun takes over a
    // dead upper gun's curtain); more bands as the ship loses guns
    const curtain = (k, s) => {
      const g = osLive(e, k) ? k : osLive(e, k === 'TL' ? 'BL' : 'BR') ? (k === 'TL' ? 'BL' : 'BR') : null; if (!g) return;
      const nb = 5 + lostN;
      for (let band = 0; band < nb; band++) later(band * 0.14, () => { if (e.dead || e.pend || !osLive(e, g)) return; const [x, y] = osAt(e, OS_CL[g][2], OS_CL[g][3]);
        const c = Math.PI / 2 + s * (0.62 - band * 1.0 / (nb - 1)) + s * 0.1;
        for (let j = -3; j <= 3; j++) eshotX(x, y, c + j * 0.13, 88, { look: 1 }); });
    };
    at('cTL', 0.0, () => curtain('TL', 1));
    at('cTR', 1.3, () => curtain('TR', -1));
    at('dart', 2.6, () => { for (const k of ['BL', 'BR']) if (osLive(e, k)) for (let i = 0; i < 3; i++) later(i * 0.09, () => { if (e.dead || e.pend || !osLive(e, k)) return; const [x, y] = osAt(e, OS_CL[k][2], OS_CL[k][3]); eshotX(x, y, aim(x, y), 165, null, true); }); });
    at('lane', 3.1, () => bioLane(e, () => osAt(e, ...OS_FACES[1]), 7, 115));
    at('ring', 3.9, () => { const [x, y] = F[1]; if (cn % 2) bioEchoFan(e, x, y + 14, aim(x, y), 96, 5, 0.17);   // Dec 14 echo (#5): alternate cycles with ring
      else for (let q = 0; q < 18; q++) eshotX(x, y, (q + (cn % 2) * 0.5) * TAU / 18, 55, { look: 0 }); });
    at('egg', 4.6, () => { for (const s of [-1, 1]) { const [x, y] = F[s < 0 ? 0 : 2]; bioEgg(x, y + 14, aim(x, y) + s * 0.3, 62); } });   // Dec 14 eggs (#5)
  } else if (e.ph === 2) {
    P = lostN > 4 ? OS_P2 - 0.9 : OS_P2; [cn, cq] = osCycle(e, T, P);
    // MARROW SHELLS: three braking shells an arm, every one bursting on the same beat; the two arms' rings sit half a
    // step apart. One arm left: it fires both volleys and its rings grow
    const volley = (k, idx) => {
      const g = osLive(e, k) ? k : osLive(e, k === 'AL' ? 'AR' : 'AL') ? (k === 'AL' ? 'AR' : 'AL') : null; if (!g) return;
      const [x, y] = osAt(e, OS_ARM[g][2], OS_ARM[g][3]), lean = g === 'AL' ? 0.12 : -0.12;
      [-0.6, 0, 0.6].forEach((w, j) => { const b = eshotX(x, y, Math.PI / 2 + w + lean, 130, { look: 0, acc: -90, minS: 22 }); if (b) e.shells.push({ b, t: 0, at: 1.0 + 0.14 * (g === 'AL' ? j : 2 - j), n: lostN > 4 ? 12 : 10, off: idx * 0.5 }); });
      explode(x, y + 6, 0.5); spark(x, y + 4, 8, '#ffcc6e', 140);
    };
    at('vL', 0.0, () => volley('AL', 0));
    at('vR', 1.3, () => volley('AR', 1));
    at('dart', 2.4, () => { const [x, y] = osAt(e, ...OS_MOUTH); for (let k = 0; k < 3; k++) later(k * 0.08, () => { if (!e.dead && !e.pend) eshotX(x, y, aim(x, y), 165, null, true); }); });
    if (cq >= 2.8 && cq < 4.0) { const dir = cn % 2 ? -1 : 1, nA = lostN > 4 ? 6 : 5;
      bioEvery(e, 'wheel', 0.16, 0, () => { e.spin += 0.17 * dir; const [x, y] = F[1]; for (let a = 0; a < nA; a++) eshotX(x, y, a * TAU / nA + e.spin, 72, { look: 1 }); }); }
    else e.em.wheel = e.tt;
    at('lane', 4.1, () => bioLane(e, () => osAt(e, ...OS_MOUTH), 6, 120));
  } else if (e.ph === 3) {
    const f = e.hp / e.maxhp, late = f < 0.5, last = f < 0.25;
    P = OS_P3 * (last ? 0.85 : 1); [cn, cq] = osCycle(e, T, P);
    // REQUIEM SPIRAL: the side faces spin mirrored spirals (turning the other way each cycle)
    if (cq < 2.2) { const dir = cn % 2 ? -1 : 1, nA = late ? 3 : 2;
      bioEvery(e, 'sp', 0.13, 0, () => { e.spin += 0.2 * dir; for (const i of [0, 2]) { const [x, y] = F[i], m = i ? -1 : 1; for (let a = 0; a < nA; a++) eshotX(x, y, a * TAU / nA + m * e.spin + (i ? Math.PI : 0), 74, { look: 1 }); } }); }
    else e.em.sp = e.tt;
    if (last) at('orb', 2.3, () => { const [x, y] = F[1]; for (let q = 0; q < 12; q++) eshotX(x, y, (q + (cn % 2) * 0.5) * TAU / 12, 48, { look: 0 }); });
    // ...then the centre face throws a double-helix corkscrew at you (three of them under half health)
    if (cq >= 2.5 && cq < 3.7) {
      if (e.em.ckN !== cn) { e.em.ckN = cn; const [x, y] = F[1]; e.ckA = aim(x, y); }
      bioEvery(e, 'ck', 0.1, 0, () => { const [x, y] = F[1]; for (const da of late ? [-0.55, 0, 0.55] : [0]) for (const ph of [0, Math.PI]) {
        const b = eshotX(x, y, e.ckA + da, 0, { look: 1 }); if (b) b.hx = { ox: x, oy: y, a: e.ckA + da, d: 0, sp: 100, ph }; } });
    } else e.em.ck = e.tt;
    at('dart', 3.95, () => { const [x, y] = osAt(e, ...OS_MOUTH); for (let k = 0; k < 5; k++) later(k * 0.07, () => { if (!e.dead && !e.pend) eshotX(x, y, aim(x, y), 165, null, true); }); });
    at('lane', 4.5, () => bioLane(e, () => osAt(e, ...OS_MOUTH), 7, 120));
    if (Math.random() < dt * (2 + 8 * (1 - f))) { const [x, y] = F[(Math.random() * 3) | 0]; spark(x + rand(-4, 4), y + rand(-4, 4), 2, '#ffaa38', 80); }
  }
}
// the staged death (10h bossDying calls this each frame after its own shudder, sink and tilt)
function osDying(e, dt) {
  const d = e.dying, T = d.t, u = clamp(T / DEATH_LEN, 0, 1);
  e.y += 34 * u * u; e.dim = Math.max(0, e.dim - dt * 0.12);
  osFx(e, dt);
  if (!d.platesOff) { d.platesOff = 1; while (e.plN < OS_PLATES.length) osPlateOff(e, e.plN++, 1.8); }   // death shear: the held plates go at once (shell-half precedent)
  if (!d.groaned && T >= 0.08) { d.groaned = 1; bioSfx.groan(); }
  // the blasts walk across the hull
  const i = Math.floor((T - 0.25) / 0.15);
  if (i >= 0 && i < OS_WALK.length && d.walk !== i) { d.walk = i; const [x, y] = osAtT(e, ...OS_WALK[i]); explode(x, y, i % 3 === 2 ? 1.8 : 1.3); osChips(x, y, 6, 180); }
  // the shoulders and the keel shear off
  e.shear = e.shear || {};
  for (const s of OS_SHEAR) if (T >= s.at && !e.shear[s.k]) {
    e.shear[s.k] = { t0: T, vx: s.vx };
    const cu = s.P.reduce((a, p) => a + p[0], 0) / s.P.length, cv = s.P.reduce((a, p) => a + p[1], 0) / s.P.length, [x, y] = osAtT(e, cu, cv);
    explode(x, y, 2.0); bioSfx.shear(); osChips(x, y, 20, 260); spark(x, y, 16, '#ffcc6e', 240); shake = Math.max(shake, 0.6);
  }
  for (const k in e.shear) { const q = e.shear[k], a = T - q.t0; q.dx = q.vx * a; q.dy = -14 * a + 120 * a * a;
    if (Math.random() < dt * 14) { const s = OS_SHEAR.find(z => z.k === k), [x, y] = osAtT(e, s.P[0][0] + q.dx, s.P[0][1] + q.dy); parts.push({ x: x + rand(-8, 8), y: y + rand(-8, 8), vx: rand(-10, 10), vy: rand(-30, -10), life: 0.8, max: 0.8, size: rand(4, 7), kind: 'smoke' }); } }
}
function osPoly(e, P, dx, dy) { ctx.moveTo(...osAt(e, P[0][0] + dx, P[0][1] + dy)); for (let i = 1; i < P.length; i++) ctx.lineTo(...osAt(e, P[i][0] + dx, P[i][1] + dy)); ctx.closePath(); }
function osDraw(e) {
  if (!artOk('bio_b4')) return;
  const FL0 = FL;
  // the dim over the background (the Ossuary is drawn first of the enemies, so this sits under everything else)
  if (e.dim > 0.005) { ctx.fillStyle = 'rgba(6,4,10,' + e.dim.toFixed(3) + ')'; ctx.fillRect(-400, -400, W + 800, H + 800); }
  // its shadow: during the entrance it sweeps down the screen ahead of the hull, then it hangs behind it
  if (e.phase === 'enter' || e.shadowA > 0.01) {
    e.shadowA = e.phase === 'enter' ? 0.42 : Math.max(0, (e.shadowA || 0) - 0.01);
    if (!osShadow) osShadow = tintOf(SPR.bio_b4.im, '#050308') || 0;
    if (osShadow) {
      const s = SPR.bio_b4, eu = e.phase === 'enter' ? osSmooth(e.ent / (OS_ENTER - 0.6)) : 1, sy = e.phase === 'enter' ? -260 + (e.ty + 56 + 260) * eu : e.y + 56;
      ctx.save(); ctx.globalAlpha = e.shadowA; ctx.drawImage(osShadow, Math.round(e.x + 14 - s.w / 2), Math.round(sy - s.h / 2), s.w, s.h); ctx.restore();
    }
  }
  // the engines behind its shoulders: long plumes coming in, a steady wash while it fights
  const thr = e.phase === 'enter' ? 1 - 0.6 * osSmooth((e.ent - 3.2) / 2.2) : e.dying ? 0.2 : 0.35;
  for (const [u, v] of [[55, 74], [187, 74]]) { const [x, y] = osAt(e, u, v);
    for (let i = 0; i < 6; i++) { const r = (20 - i * 2.6) * (0.7 + 0.3 * thr) + 3 * Math.sin(e.clock * 11 + u + i); if (r > 1) glowDot(x, y - i * 16 * thr, r, 'rgba(190,170,255,' + (0.45 * (1 - i / 6) * (0.5 + thr)).toFixed(3) + ')'); } }
  const strobe = RM ? true : (Math.floor(t * 60) & 3) < 2;
  const lit = (k) => { const o = e.by[k]; return o && !o.dead && o.flashT > 0 && strobe ? 1 : FL0; };
  // the hull, with any piece sheared off at death clipped out of it and drawn falling away on its own
  // phase 3: Pat's painted damaged hull (bio_os_dmg, tools/art/fx/ossuary/painted_damage.py; seam glow retained from damage.py);
  // it swaps in under the white flash that ends phase 2, so the change is never seen happening
  const HULL = e.ph === 3 && artOk('bio_os_dmg') ? 'bio_os_dmg' : 'bio_b4';
  // gunship draw precedent: whole while no plate is off; then flesh, what stays, plates still on
  const layered = artOk('bio_os_F') && artOk('bio_os_B') && (e.plN || e.dying);
  const hullDraw = (dx, dy) => {
    if (!layered) { spr(HULL, e.x + dx, e.y + dy, 1, 0); return; }
    FL = false; spr('bio_os_F', e.x + dx, e.y + dy, 1, 0); FL = FL0;
    spr(e.ph === 3 ? 'bio_osd_B' : 'bio_os_B', e.x + dx, e.y + dy, 1, 0);
    for (let i = e.plN; i < OS_PLATES.length; i++) spr((e.ph === 3 ? 'bio_osd_p' : 'bio_os_p') + i, e.x + dx, e.y + dy, 1, 0);
  };
  const sh = e.shear ? OS_SHEAR.filter(s => e.shear[s.k]) : [];
  if (sh.length) {
    hullDraw(0, 0);
    if (!osWound) osWound = tintOf(SPR.bio_b4.im, '#3a0d16') || 0;
    for (const s of sh) { const q = e.shear[s.k];
      // the raw wine wound left behind: the hull's own outline inside the piece, filled flat
      if (osWound) { const S = SPR.bio_b4; ctx.save(); ctx.beginPath(); osPoly(e, s.P, 0, 0); ctx.clip(); ctx.globalAlpha = 0.8; ctx.drawImage(osWound, Math.round(e.x - S.w / 2), Math.round(e.y - S.h / 2), S.w, S.h); ctx.restore(); }
      const c = s.P.reduce((a, p) => [a[0] + p[0] / s.P.length, a[1] + p[1] / s.P.length], [0, 0]), [wx, wy] = osAt(e, c[0], c[1]); glowDot(wx, wy, 16 + 3 * Math.sin(t * 17), 'rgba(255,140,50,0.6)');
      ctx.save(); ctx.globalAlpha = clamp(1.6 - (T0(e) - q.t0), 0, 1); ctx.beginPath(); osPoly(e, s.P, q.dx || 0, q.dy || 0); ctx.clip();
      hullDraw(q.dx || 0, q.dy || 0); ctx.restore(); }
  } else hullDraw(0, 0);
  FL = false;
  for (const q of e.plateFalls) { ctx.globalAlpha = Math.min(1, q.life / q.max * 2.5); spr(q.key, Math.round(q.x), Math.round(q.y), 1, 0); }
  ctx.globalAlpha = 1; FL = FL0;
  for (const k of ['TL', 'BL', 'TR', 'BR', 'AL', 'AR']) if (!e.lost.includes(k)) { FL = lit(k); spr('bio_b4_' + k, e.x, e.y, 1, 0); FL = FL0; }
  sprGlow('bio_b4_glow', e.x, e.y, 1, 0, 1.3 + 0.5 * Math.sin(e.clock * 4));
  if (HULL === 'bio_os_dmg') sprGlow('bio_os_dmg_glow', e.x, e.y, 1, 0, 1.0 + 0.35 * Math.sin(e.clock * 3.1) + 0.5 * (1 - Math.max(0, e.hp) / (e.maxhp || 1)));   // Dec 13 6:57 PM (Pat: "crank it up on the Ossuary"): over 1 it lays a second pass   // the seams breathe and burn hotter as it dies
  // a weakened part glows hot from inside; a lost part's socket is an open amber wound
  for (const k in e.by) { const o = e.by[k]; if (o.dead || !(o.maxhp > 0)) continue; const f = o.hp / o.maxhp; if (f < 0.6) glowDot(o.x, o.y, 10 + 16 * (0.6 - f) + 2 * Math.sin(t * 13 + o.u), 'rgba(255,140,50,' + (0.3 + 0.9 * (0.6 - f)).toFixed(3) + ')'); }
  for (const k of e.lost) { const [x, y] = osAt(e, ...OS_SOCK[k]), A = k[0] === 'A' ? 1.4 : 1;
    // Dec 16 torn sockets fitted by break: crescent (hollow outward) for side clusters, vertical slit for downward-ripped arms
    const sock = k[0] === 'A' ? 'bio_sock_slit' : 'bio_sock_crescent';
    if (artOk(sock)) { ctx.save(); if (k[1] === 'L' && k[0] !== 'A') { ctx.translate(2 * x, 0); ctx.scale(-1, 1); } spr(sock, x, y, 1, 0); ctx.restore(); }
    glowDot(x, y, 22 * A, 'rgba(255,120,40,0.22)'); glowDot(x, y, 12 * A, 'rgba(120,20,36,0.55)'); glowDot(x, y, (6 + 1.5 * Math.sin(t * 9 + x)) * A, 'rgba(255,160,70,0.9)'); }
  const [mx, my] = osAt(e, ...OS_MOUTH); glowDot(mx, my, (e.ph === 3 ? 40 : 26) + 4 * Math.sin(e.clock * 12), 'rgba(255,140,40,' + (e.ph === 3 ? 0.32 : 0.2) + ')'); glowDot(mx, my, (e.ph === 3 ? 20 : 13) + 3 * Math.sin(e.clock * 12), 'rgba(255,164,60,' + (e.ph === 3 ? 0.9 : 0.6) + ')');
  // phase 3: the faces burn hotter as they are hurt
  if (e.ph === 3 && e.maxhp > 0) { const f = 1 - Math.max(0, e.hp) / e.maxhp; for (const [u, v] of OS_FACES) { const [x, y] = osAt(e, u, v); glowDot(x, y + 2, 14 + 12 * f + 2 * Math.sin(t * 15 + u), 'rgba(255,120,40,' + (0.12 + 0.25 * f).toFixed(3) + ')'); glowDot(x, y + 2, 6 + 7 * f + 1.5 * Math.sin(t * 15 + u), 'rgba(255,150,60,' + (0.3 + 0.55 * f).toFixed(3) + ')'); } }
  // the broken-off parts tumbling away
  for (const q of e.falls) { ctx.save(); ctx.globalAlpha = Math.min(1, q.life / q.max * 3); const n = ((Math.round(q.fr) % 8) + 8) % 8; spr(q.key + n, Math.round(q.x), Math.round(q.y), 1, 0); ctx.restore(); }
}
const T0 = (e) => e.dying ? e.dying.t : 0;

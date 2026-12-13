// Bio Stage 2 end boss, the OSSUARY (moved out of 11a2-bioarmour.js on Dec 13 so it can grow on its own)
// ---------- the guardian: the bone warship (242 x 331) ----------
// Phase 1: four gun clusters on its flanks (the upper pair banded rice fans that swing, the lower pair red dart
// triplets at you); the three faces drop slow orb rings. Phase 2: the cannon arms lob orb shells that burst into rice
// rings, and the faces throw a five-way rice wheel. Phase 3: the faces are the target: each face spins its own spiral,
// the amber mouth under them spits twin red dart streams. Every phase ends under a full white flash; death tilts left.
const OS_CL = { TL: [14, 143, 3, 140], BL: [10, 194, 2, 197], TR: [228, 143, 239, 140], BR: [232, 194, 240, 197] };   // part centre, muzzle
const OS_ARM = { AL: [42, 292, 38, 324], AR: [200, 292, 204, 324] }, OS_FACES = [[106, 168], [119, 166], [132, 168]], OS_MOUTH = [120, 182];
const OS_HP = { cl: 80, arm: 170, face: 520 };
const osAt = (e, u, v) => [e.x - 121 + u, e.y - 165.5 + v];
function startOssuary() {
  holdTimeline = true; thornsFlag = true;
  showNamePlate('OSSUARY', 'GUARDIAN', 'A WARSHIP GROWN FROM BONE', '#ff6b7e', 3); sfx.alarm();
  const e = spawn({ type: 'ossuary', name: 'OSSUARY', guardian: true, x: 180, y: -230, ty: 150, hp: 0, maxhp: 0, boss: true, big: true, invuln: true, noTouch: true, noSteal: true,
    score: 30000, deathTilt: -1, ph: 0, tt: 0, clock: 0, em: {}, shells: [], stage: 0, stages: 3, childMax: 0, boxes: [], sw: 0, spin: 0,
    deathBoxes: [[0, -20, 80], [-60, 40, 50], [60, 40, 50], [0, 110, 50]],
    update: osUpdate, draw: osDraw,
    onDeath(e) { bigBlast(e.x, e.y + 20, 110, 18); cancelBullets(); bossRef = null; startVictory(e); } });
  underAll(e); bossRef = e; e.song = 'bmatriarch';
  osPhase(e, 1);
}
function osPhase(e, p) {
  e.ph = p; e.tt = 0; e.em = {}; e.pend = false; e.stage = p;
  const part = (k, u, v, hp, r, dy) => { const o = spawn({ type: 'os_part', part: true, parent: e, big: true, noTouch: true, k, u, v, hp, score: p === 1 ? 3000 : 5000, boxes: [],
    update(o, dt) { o.t += dt; [o.x, o.y] = osAt(o.parent, o.u, o.v); }, draw() {}, onDeath: osPartGone }); o.boxes = [[0, dy || 0, r]]; [o.x, o.y] = osAt(e, u, v); };
  if (p === 1) { for (const k in OS_CL) part(k, OS_CL[k][0], OS_CL[k][1], OS_HP.cl, 17); e.childMax = 4 * OS_HP.cl; }
  else if (p === 2) { for (const k in OS_ARM) part(k, OS_ARM[k][0], OS_ARM[k][1], OS_HP.arm, 24); e.childMax = 2 * OS_HP.arm; showBanner('PHASE 2', 'THE CANNONS', '#ffb347', 2.2); }
  else { e.childMax = 0; e.invuln = false; e.hp = e.maxhp = OS_HP.face; e.boxes = [[-2, 2, 26]]; showBanner('PHASE 3', 'THREE FACES', '#ffb347', 2.2); }
}
const osLive = (e, k) => enemies.some(p => p.parent === e && !p.dead && p.k === k);
function osPartGone(o) {
  const e = o.parent;
  partBlast(o.x, o.y, o.k[0] === 'A' ? 24 : 14, o.k[0] === 'A' ? 4 : 2, 0.3);
  (e.lost || (e.lost = [])).push(o.k);
  if (enemies.some(p => p.parent === e && !p.dead && p !== o)) return;
  e.pend = true; flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets(); e.shells = []; shake = Math.max(shake, 0.6); sfx.boom(true, o.x);
  later(1.5, () => { if (e.dead || e.dying) return; osPhase(e, e.ph + 1); });
}
function osUpdate(e, dt) {
  e.t += dt; e.clock += dt;
  e.y += (e.ty - e.y) * Math.min(1, dt * 0.9);
  const sw = [0, 22, 40, 58][e.ph], per = [1, 10, 9, 8][e.ph];
  e.sw += (sw - e.sw) * Math.min(1, dt * 0.8);
  e.x = 180 - e.sw * Math.sin(e.clock * TAU / per);
  // shells: big orbs from the cannons that burst into rice rings
  for (const s of e.shells) { s.t += dt; if (s.t > s.at) { s.done = true; if (eBullets.includes(s.b)) { eBullets.splice(eBullets.indexOf(s.b), 1); explode(s.b.x, s.b.y, 0.6); for (let q = 0; q < 12; q++) eshotX(s.b.x, s.b.y, q * TAU / 12 + s.t, 85, { look: 1 }); } } }
  e.shells = e.shells.filter(s => !s.done);
  if (e.pend || cine || Math.abs(e.y - e.ty) > 14) return;
  e.tt += dt; if (e.tt < 1.0) return;
  const F = OS_FACES.map(([u, v]) => osAt(e, u, v));
  if (e.ph === 1) {
    for (const k of ['TL', 'TR']) if (osLive(e, k)) bioEvery(e, k, 2.4, k === 'TL' ? 0.2 : 1.4, () => {
      const n = (e.em['n' + k] = (e.em['n' + k] || 0) + 1), s = k === 'TL' ? 1 : -1, a0 = Math.PI / 2 + s * (n % 2 ? 0.55 : 0.2);
      for (let band = 0; band < 3; band++) later(band * 0.18, () => { if (e.dead || e.pend || !osLive(e, k)) return; const [x, y] = osAt(e, OS_CL[k][2], OS_CL[k][3]);
        for (let j = 0; j < 7; j++) eshotX(x, y, a0 - 0.45 + j * 0.15 + band * 0.05, 90, { look: 1 }); }); });
    for (const k of ['BL', 'BR']) if (osLive(e, k)) bioEvery(e, k, 1.9, k === 'BL' ? 0.8 : 1.75, () => {
      for (let i = 0; i < 3; i++) later(i * 0.09, () => { if (e.dead || e.pend || !osLive(e, k)) return; const [x, y] = osAt(e, OS_CL[k][2], OS_CL[k][3]); eshotX(x, y, aim(x, y), 165, null, true); }); });   // Dec 13: one dart a burst (was three)
    bioEvery(e, 'lane', 2.6, 1.0, () => bioLane(e, () => osAt(e, ...OS_FACES[1]), 7, 115));   // Dec 13 skimming fix
    bioEvery(e, 'ring', 3.4, 1.6, () => { const [x, y] = F[1]; for (let q = 0; q < 18; q++) eshotX(x, y, q * TAU / 18 + e.tt * 0.2, 55, { look: 0 }); });
  } else if (e.ph === 2) {
    for (const k of ['AL', 'AR']) if (osLive(e, k)) bioEvery(e, k, 2.2, k === 'AL' ? 0.2 : 1.3, () => {
      const [x, y] = osAt(e, OS_ARM[k][2], OS_ARM[k][3]);
      for (const w of [-0.35, 0, 0.35]) { const b = eshotX(x, y, Math.PI / 2 + w + (k === 'AL' ? 0.1 : -0.1), 75, { look: 0 }); if (b) e.shells.push({ b, t: 0, at: rand(1.0, 1.3) }); }
      explode(x, y + 6, 0.5); });
    bioEvery(e, 'wheel', 0.16, 0.5, () => { e.spin += 0.17; const [x, y] = F[1]; for (let a = 0; a < 5; a++) eshotX(x, y, a * TAU / 5 + e.spin, 72, { look: 1 }); });
    bioEvery(e, 'lane', 2.9, 0.6, () => bioLane(e, () => osAt(e, ...OS_MOUTH), 6, 120));   // Dec 13 skimming fix
    bioEvery(e, 'dart', 2.9, 2.0, () => { const [x, y] = osAt(e, ...OS_MOUTH); for (let k = 0; k < 3; k++) later(k * 0.08, () => { if (!e.dead && !e.pend) eshotX(x, y, aim(x, y), 165, null, true); }); });
  } else if (e.ph === 3) {
    bioEvery(e, 'sp', 0.14, 0, () => { e.spin += 0.19; F.forEach(([x, y], i) => { const dir = i === 1 ? -1 : 1; for (let a = 0; a < 2; a++) eshotX(x, y, a * Math.PI + dir * e.spin + i * 0.7, 74, { look: 1 }); }); });
    bioEvery(e, 'orb', 3.0, 1.2, () => { const [x, y] = F[1]; for (let q = 0; q < 12; q++) eshotX(x, y, q * TAU / 12 - e.tt * 0.4, 48, { look: 0 }); });
    bioEvery(e, 'dart', 2.4, 1.0, () => { const [x, y] = osAt(e, ...OS_MOUTH); for (let k = 0; k < 5; k++) later(k * 0.07, () => { if (!e.dead && !e.pend) eshotX(x, y, aim(x, y), 165, null, true); }); });   // Dec 13: one stream of 5 (was two of 7)
    bioEvery(e, 'lane', 2.4, 2.2, () => bioLane(e, () => osAt(e, ...OS_MOUTH), 7, 120));   // Dec 13 skimming fix
  }
  // a destroyed part keeps smouldering
  if (e.lost && Math.random() < dt * 8) { const k = e.lost[Math.floor(Math.random() * e.lost.length)], P = OS_CL[k] || OS_ARM[k], [x, y] = osAt(e, k[0] === 'A' ? P[0] : (k[1] === 'L' ? 34 : 208), k[0] === 'A' ? 262 : P[1]); spark(x, y, 2, '#ffb347', 60); }
}
function osDraw(e) {
  if (!artOk('bio_b4')) return;
  for (const [u, v] of [[55, 74], [187, 74]]) { const [x, y] = osAt(e, u, v); glowDot(x, y, 20 + 4 * Math.sin(e.clock * 11 + u), 'rgba(190,170,255,0.45)'); }   // the engines behind its shoulders
  spr('bio_b4', e.x, e.y, 1, 0);
  for (const k of ['TL', 'BL', 'TR', 'BR', 'AL', 'AR']) if (!(e.lost && e.lost.includes(k))) spr('bio_b4_' + k, e.x, e.y, 1, 0);
  sprGlow('bio_b4_glow', e.x, e.y, 1, 0, 0.8 + 0.5 * Math.sin(e.clock * 4));
  const [mx, my] = osAt(e, ...OS_MOUTH); glowDot(mx, my, (e.ph === 3 ? 18 : 10) + 3 * Math.sin(e.clock * 12), 'rgba(255,154,42,' + (e.ph === 3 ? 0.8 : 0.45) + ')');
}

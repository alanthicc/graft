// ---------- bio Stage 2: the end boss, THE PALE ADMIRAL (Dec 14) ----------
// Pat: Ossuary to mid-boss, Warden to the waves, "go all out on a new end boss"; Zeiram language made our own,
// face-cores on heavies and up, no ribs, bronze not gold. Art is Pat's Gemini work (tools/art/fx/admiral/cut.py).
// Rig as flown Dec 14 (Pat couched her for wow factor/credits; she stays end boss of the test meanwhile):
// the flagship lowers overhead, wingtips off-screen, and the fight pans section to section — port bay,
// starboard bay, then chest (fin roots gate the heart). Bite held out. The old act 1 keel climb was cut
// on Pat's verdict; admAct1/organs remain below, unspawned.
const CR_ORG_N = 9, CR_ORG_HP = 60, CR_SPD = 0.13, CR_FAST = 2.4, CR_ENTER = 3.2;
const ADM_BAY_HP = 255, ADM_SC = 1.35, ADM_ROOT_HP = 220, ADM_BATT_HP = 160;   // face/heart/artery HP read TUNE (Q3)   // Q0 Dec 15 (Pat): heart 650→500, phase was ~45% of fight; face fight bay/battery trimmed ~15%   // rig slice: 330 art px -> ~445 wide, wingtips off-screen (Pat: bigger even if off-screen)
// Dec 14 spectacle rig (Pat: hull double 880x1250 layout, three keeper parts): layout px -> game units
const ADM2 = 0.82, ADM2_HULL_SC = 1, ADM2_SH_SC = 1, ADM2_HEART_SC = 1, ADM2_FREE_SC = 1;   // sprites baked at drawn size (Claude pixel rule)
const CR_ORG_A = (i) => -1.3 - 0.45 * i, CR_KNOT_A = -5.55, CR_KNOT_Y = 150;
function crPt(e, a, off) {
  const [, vx, vy] = TETH_Z[TETH_Z.length - 1], L = Math.hypot(vx, vy), p = a + e.s;
  const x = e.ax + p * vx + (off || 0) * vy / L, y = H / 2 + p * vy - (off || 0) * vx / L - e.slide;
  return [x, y];
}
// flagship geometry at act 2 rest (art fractions measured on Pat's hero picture)
const admFace = (e) => [e.x, e.y + 397 * ADM2];            // mask face-core orb, layout (440,1022)
const admBay = (e, side) => [e.x + side * 285 * ADM2, e.y + 260 * ADM2];   // lens-bay centres, layout x 155/725 y 885
const admChest = (e) => [e.x, e.y + 115 * ADM2 + 24];   // Dec 15 B+C: heart/doors seat 24px lower, filling cavity above mask
const admRoot = (e, side) => [e.x + side * 112, e.y + 95 * ADM2 + 26];   // petal organs flanking the seated heart
const admShoulder = (e, side) => admBay(e, side);   // Pat Dec 14: shell centred on socket, hiding damaged flesh
const admBattery = (e, side) => [e.x + side * 150, e.y + 150];   // flank battery on command-fin plate, visible in its section
// Dec 14 iris doors (Pat art, one door mirrored): closed pair meets at centre seam over chest cavity
// (offset 40), open pair slides out to 96 revealing seated heart. Act 3: detach, orbit as pod shields.
const admDoor = (e, side) => { const [cx, cy] = admChest(e); return [cx + side * (40 + 56 * (e.doorOpen || 0)), cy]; };
// hit blink strobes 2 of 4 frames under steady fire (Claude Dec 14), only the part hit flashes
const admLit = (o, FL0) => o.flashT > 0 && (Math.floor(t * 60) & 3) < 2 ? 1 : FL0;
// section holds (rebuild spec: pan to sections to destroy). Port bay centred, then starboard, then chest.
const ADM_SEC_X = { port: 414, stbd: -54, chest: 180 };   // pan holds centre each lens bay / the chest
const ADM_SWEEP_SETTLE = 20;   // Dec 15 fairness A: no mask sweep starts until the section pan has settled
const admRootsDead = (e) => e.sec === 'chest' && !!(e.roots && e.roots.length) && e.roots.every(o => o.dead);
// Pat Dec 15 chest flesh: exactly two chevron plates over the bared region (Ossuary lesson),
// plate cut from reference, flesh from Pat gen, identity registration. Root death blows its plate.
const ADM_CHEST_PLATE = { '-1': [-59, 143], '1': [70, 139] };   // hull-centre offsets, tools/art/fx/admiral/chest_flesh.py
function admChestPlateOff(e, side) {
  if (!e.chestPlates || !e.chestPlates[side]) return;
  e.chestPlates[side] = false;
  const [ox, oy] = ADM_CHEST_PLATE[side];
  (e.falls = e.falls || []).push({ kind: 'chestplate', side, key: 'bio_adm2_chest_p' + (side < 0 ? 'L' : 'R'),
    x: e.x + ox, y: e.y + oy, vy: 26, vx: side * 34, rot: 0, vr: side * 0.55, t: 0 });
  spark(e.x + ox, e.y + oy, 18, '#e8dcc8', 190);
}
function admChestPlatesDraw(e, cx, cy) {
  for (const side of [-1, 1]) {
    const on = !e.chestPlates || e.chestPlates[side];
    const key = 'bio_adm2_chest_' + (on ? 'p' : 'F') + (side < 0 ? 'L' : 'R');
    if (artOk(key)) spr(key, cx + ADM_CHEST_PLATE[side][0], cy + ADM_CHEST_PLATE[side][1], 1, 0);
  }
}
const admSweepSettled = (e) => Math.abs(ADM_SEC_X[e.sec] - e.x) <= ADM_SWEEP_SETTLE;
function admEndSweeps(e) { for (const h of hazards) if (h.admOwner === e && h.admSec !== e.sec) h.dead = true; }
// Dec 14 Pat on the rig slice: "Could hit a target. No reticle. Couldn't pan to the target if it was available."
// Root cause: bays were invuln while parent.y < 40, but the hull rests at ty=26, so they could never die, the
// death-gated pan never fired, and reticles never became ready. Availability now follows the section: a part is
// shootable (and reticle-marked) only when its section is current AND the pan has brought it inside the field.
const admAvail = (o) => o.x > fieldL() + 16 && o.x < fieldR() - 16 && o.y > 36 && o.y < H - 60;
function startCrown() {
  holdTimeline = true; thornsFlag = true;
  showNamePlate('THE PALE ADMIRAL', 'GUARDIAN', 'THE FLAGSHIP GREW INTO THE SPIRE', '#ff6b7e', 5.2); sfx.alarm();
  const e = spawn({ type: 'crown', name: 'THE PALE ADMIRAL', guardian: true, x: 180, y: -200, hp: 0, maxhp: 0, boss: true, big: true, invuln: true, noTouch: true, noSteal: true,
    score: 60000, deathTilt: -1, deathLen: 3.8, stage: 1, stages: 3, childMax: CR_ORG_N * CR_ORG_HP, boxes: [], phase: 'flyover', flyT: 0, flyY: H + 300, ent: 0, s: 0, slide: H + 200, em: {}, tt: 0, spin: 0,
    ax: 180, bays: [], bite: null, hullY: -320, deathBoxes: [[0, 0, 60], [-50, -40, 44], [50, -40, 44], [0, 70, 40]],
    update: crUpdate, draw: crDraw, dyingFx: admDying,
    onDeath(e) {
      flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets(); bossRef = null;
      bigBlast(e.x, e.y, 90, 18); shake = Math.max(shake, 1.2);
      startVictory(e); } });
  e.orgs = [];
  for (let i = 0; i < CR_ORG_N; i++) {
    const side = i % 2 ? 1 : -1, o = spawn({ type: 'cr_org', part: true, parent: e, big: true, noTouch: true, a: CR_ORG_A(i), off: side * 34, hp: CR_ORG_HP, maxhp: CR_ORG_HP, score: 2500,
      em: {}, tt: 0, ph: rand(0, TAU), boxes: [],
      update: crOrgUpdate, draw: crOrgDraw,
      onDeath(o) { partBlast(o.x, o.y, 16, 3, 0.4); bioSfx.snap(false); spark(o.x, o.y, 12, '#ffb347', 180); } });
    o.boxes = [[0, -4, 22]];
    [o.x, o.y] = crPt(e, o.a, o.off); o.invuln = true; e.orgs.push(o);
    bioMark(() => ({ x: o.x, y: o.y - 4, r: 22, live: !o.dead && !o.gone && o.y > 10 && o.y < H, broke: o.dead, hit: o.flashT > 0, lk: lockOn === o, ready: !o.invuln }), 0.3 + i * 0.12);
  }
  underAll(e); bossRef = e; e.song = 'bmatriarch';
  // Dec 14 Pat on v222: "First stage climbing the tower should just be cut. Its a non challenge and just a slow grind to
  // actually seeing the boss." The fight opens on the flagship lowering over you; the spine organs are never spawned.
  for (const o of e.orgs) o.gone = true;
  return e;   // flyover first (background flagship), then admAct2Start lowers full hull
}
function crOrgUpdate(o, dt) {
  const e = o.parent; o.t += dt;
  if (!e || e.dead) { o.gone = true; return; }
  [o.x, o.y] = crPt(e, o.a, o.off + Math.sin(o.t * 1.3 + o.ph) * 3);
  o.invuln = e.phase === 'enter' || o.y < 20 || e.stage !== 1;
  if (o.y > H + 70 || e.stage !== 1) { o.gone = true; return; }
  if (e.dying || o.y < 30 || o.y > 390 || e.phase !== 'fight') return;
  o.tt += dt;
  bioEvery(o, 'fan', 2.2, 0.4, () => { const a = aim(o.x, o.y); for (let j = -3; j <= 3; j++) eshotX(o.x, o.y + 10, a + j * 0.13, 104, { look: 1 }); });
  bioEvery(o, 'ring', 2.2, 1.5, () => { for (let q = 0; q < 12; q++) eshotX(o.x, o.y + 10, Math.PI / 2 + q * TAU / 12, 70, { look: 0 }); });
  if (thornsOn() && !o.darted && o.tt > 0.9) { o.darted = true; for (const s of [-1, 1]) eshotX(o.x + s * 12, o.y, aim(o.x, o.y) + s * 0.05, 230, null, true); }
}
function crOrgDraw(o) {
  spr('bio_pod_k3', o.x, o.y, 1, 0); sprGlow('bio_pod_k3_glow', o.x, o.y, 1, 0, 0.7 + 0.4 * Math.sin(o.t * 6 + o.ph));
  // the face bud: a pale mask bud grown into the organ (face-cores on heavies and up)
  ctx.fillStyle = '#e8e2d4'; ctx.beginPath(); ctx.ellipse(o.x, o.y - 6, 4.5, 6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#14101a'; ctx.fillRect(o.x - 3, o.y - 8, 2, 1.4); ctx.fillRect(o.x + 1, o.y - 8, 2, 1.4);
}
function crUpdate(e, dt) {
  e.t += dt;
  if (e.phase === 'flyover') {
    e.flyT += dt;
    const u = Math.min(1, e.flyT / 4.0), k = u * u * (3 - 2 * u);
    e.flyY = (H + 300) + (-420 - (H + 300)) * k;   // rises below, past Wren, out the top in ~4s
    e.x = 180; e.y = -260; e.invuln = true; e.boxes = [];
    if (e.flyT >= 4.8) { e.phase = 'fight'; admAct2Start(e, true); }   // 0.8s later full hull lowers as today
    return;
  }
  if (e.phase === 'enter') {
    e.ent += dt; const u = Math.min(1, e.ent / CR_ENTER);
    e.slide = (H + 200) * (1 - u * u * (3 - 2 * u));
    if (e.ent >= CR_ENTER) { e.phase = 'fight'; e.slide = 0; }   // no act title cards (Pat Dec 14)
    [e.x, e.y] = crPt(e, CR_KNOT_A, 0); return;
  }
  if (e.dying || cine) return;
  if (e.stage === 1) admAct1(e, dt);
  else if (e.stage === 2) admAct2(e, dt);
  else admAct3(e, dt);
}
function admAct1(e, dt) {
  e.tt += dt;
  const live = e.orgs.some(o => !o.dead && !o.gone && o.y > 20 && o.y < H);
  const sEnd = CR_KNOT_A * -1 + (CR_KNOT_Y - H / 2) / TETH_Z[TETH_Z.length - 1][2];
  e.s = Math.min(sEnd, e.s + dt * CR_SPD * (live ? 1 : CR_FAST));
  e.keelU = Math.max(0, Math.min(1, e.s / sEnd));
  if (!e.keelSnd && e.keelU > 0.1) { e.keelSnd = true; tone(32, 2.2, 'sawtooth', 0.1, 0.9); }
  [e.x, e.y] = crPt(e, CR_KNOT_A, 0);
  // seed walls with a drifting gap: ride the gap, graze the wall's edge, arrive fed
  bioEvery(e, 'wall', 3.4, 2.0, () => {
    const gapX = 180 + Math.sin(e.tt * 0.55) * 95;
    for (let x = 16; x <= W - 16; x += 23) {
      if (Math.abs(x - gapX) < 46) continue;
      eshotX(x, -12, Math.PI / 2, 58, { look: 0 });
    }
    tone(90, 0.5, 'sine', 0.05, 0.67);
  });
  if (e.s >= sEnd && !e.orgs.some(o => !o.dead && !o.gone && o.y < 390)) admAct2Start(e);
}
function admAct2Start(e, first) {
  e.stage = 2; e.tt = 0; e.em = {}; e.invuln = true; e.hp = e.maxhp = 0; e.boxes = [];
  e.x = ADM_SEC_X.port; e.y = -260; e.ty = 30; e.falls = []; e.shield = false; e.sec = 'port'; e.petal = 0; e.roots = [];
  e.chestPlates = { '-1': true, '1': true };
  if (!first) { flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets(); }
  sfx.boom(true, e.x); tone(36, 1.4, 'sawtooth', 0.12, 0.7);
  e.bays = [-1, 1].map(side => {
    const o = spawn({ type: 'adm_bay', part: true, bigPart: true, parent: e, big: true, noTouch: true, side,
      x: e.x + side * 285 * ADM2, y: 240, hp: ADM_BAY_HP, maxhp: ADM_BAY_HP, score: 8000, em: {}, tt: 0, boxes: [],
      update(o, dt) { o.t += dt; [o.x, o.y] = admBay(o.parent, o.side);
        o.avail = o.parent.stage === 2 && ((o.parent.sec === 'port' && o.side < 0) || (o.parent.sec === 'stbd' && o.side > 0)) && admAvail(o);
        o.invuln = !o.avail; },
      draw() {},
      onDeath(o) { partBlast(o.x, o.y, 30, 6, 0); bioSfx.snap(true); spark(o.x, o.y, 22, '#ffb347', 220);   // Dec 14 (Pat): parts never shake
        const [sx, sy] = admShoulder(o.parent, o.side);   // spectacle: the whole shoulder tears off and falls past the player
        (o.parent.falls = o.parent.falls || []).push({ side: o.side, x: sx, y: sy, vy: 26, vx: o.side * 34, rot: 0, vr: o.side * 0.55, t: 0 });
        } });
    o.boxes = [[0, 0, 38]];
    bioMark(() => ({ x: o.x, y: o.y, r: 38, live: !o.dead && e.stage === 2, broke: o.dead, hit: o.flashT > 0, lk: lockOn === o, ready: !!o.avail }), side < 0 ? 0.4 : 0.8);
    return o;
  });
  e.batts = [-1, 1].map(side => {
    const o = spawn({ type: 'adm_batt', part: true, bigPart: true, parent: e, big: true, noTouch: true, side,
      x: e.x + side * 150, y: 180, hp: ADM_BATT_HP, maxhp: ADM_BATT_HP, score: 6000, em: {}, tt: 0, boxes: [],
      update(o, dt) { o.t += dt; [o.x, o.y] = admBattery(o.parent, o.side);
        o.avail = o.parent.stage === 2 && ((o.parent.sec === 'port' && o.side < 0) || (o.parent.sec === 'stbd' && o.side > 0)) && admAvail(o);
        o.invuln = !o.avail;
        if (o.avail && !o.parent.dying) { o.tt += dt;
          const solo = o.parent.bays[o.side < 0 ? 0 : 1].dead;   // Dec 15 challenge: survivor inherits the assault
          bioEvery(o, 'fan', solo ? 1.7 : 2.1, 0.8, () => { const a = aim(o.x, o.y); for (let j = -2; j <= 2; j++) eshotX(o.x, o.y + 36, a + j * 0.14, 132, { look: 1 }); });
          bioEvery(o, 'dart', solo ? 2.8 : 3.4, 1.7, () => eshotX(o.x, o.y + 36, aim(o.x, o.y), 252, null, true)); } },
      draw() {},
      onDeath(o) { partBlast(o.x, o.y, 26, 5, 0); bioSfx.snap(true); spark(o.x, o.y, 20, '#ffb347', 210);
} });
    o.boxes = [[0, 0, 30]];
    bioMark(() => ({ x: o.x, y: o.y, r: 30, live: !o.dead && e.stage === 2, broke: o.dead, hit: o.flashT > 0, lk: lockOn === o, ready: !!o.avail }), side < 0 ? 0.6 : 1.0);
    return o;
  });
  e.childMax = (ADM_BAY_HP + ADM_BATT_HP) * 2;
  e.doorOpen = 0; e.revealT = 0;
  e.doors = [-1, 1].map(side => {
    const o = spawn({ type: 'adm_iris', part: true, bigPart: true, parent: e, big: true, noTouch: true, side,
      x: e.x + side * 40, y: 124, hp: 9999, maxhp: 9999, score: 0, em: {}, tt: 0, boxes: [], invuln: true, steal: true,
      update(o, dt) { o.t += dt; [o.x, o.y] = admDoor(o.parent, o.side); o.avail = false; o.invuln = true; },
      draw() {}, onDeath(o) {} });
    o.boxes = [];   // visual armour only: never blocks shots to the fin roots behind it
    return o;
  });
}
function admChestStart(e) {
  e.sec = 'chest'; e.shield = true; e.chestT = 0; e.faceA = 0;
  e.roots = [-1, 1].map(side => {
    const o = spawn({ type: 'adm_root', part: true, bigPart: true, parent: e, big: true, noTouch: true, side,
      x: 180 + side * 112, y: 134, hp: ADM_ROOT_HP, maxhp: ADM_ROOT_HP, score: 8000, em: {}, tt: 0, boxes: [],
      update(o, dt) { o.t += dt; [o.x, o.y] = admRoot(o.parent, o.side);
        o.avail = o.parent.stage === 2 && o.parent.sec === 'chest' && admAvail(o); o.invuln = !o.avail;
        if (o.avail && !o.parent.dying) { o.tt += dt;   // Dec 15 challenge: roots shoot slow offset fans
          bioEvery(o, 'fan', 2.6, o.side < 0 ? 0.5 : 1.8, () => { const a = aim(o.x, o.y); for (let j = -1; j <= 1; j++) eshotX(o.x, o.y + 28, a + j * 0.14, 118, { look: 1 }); }); } },
      draw() {},
      onDeath(o) { partBlast(o.x, o.y, 34, 7, 0); bioSfx.snap(true); spark(o.x, o.y, 26, '#ffb347', 240);
        admChestPlateOff(o.parent, o.side); } });
    o.boxes = [[0, 0, 30]];
    bioMark(() => ({ x: o.x, y: o.y, r: 30, live: !o.dead && e.stage === 2 && e.sec === 'chest', broke: o.dead, hit: o.flashT > 0, lk: lockOn === o, ready: !!o.avail }), side < 0 ? 0.4 : 0.8);
    return o;
  });
  // Dec 15 (Pat via Claude #3): mask face-core is last guard; heart stays seated until face breaks
  const fo = spawn({ type: 'adm_face', part: true, bigPart: true, parent: e, big: true, noTouch: true,
    x: 180, y: 355, hp: TUNE.faceHp, maxhp: TUNE.faceHp, score: 12000, em: {}, tt: 0, boxes: [], invuln: true,
    update(o, dt) { o.t += dt; [o.x, o.y] = admFace(o.parent);
      o.avail = o.parent.stage === 2 && o.parent.sec === 'chest' && o.parent.roots.every(q => q.dead) && (o.parent.doorOpen || 0) > 0.8 && admAvail(o);
      o.invuln = !o.avail; },
    draw() {},
    onDeath(o) { const p = o.parent; if (p.stage !== 2) return;
      flash = Math.max(flash, FLASH_WASH + 0.08); cancelBullets(); partBlast(o.x, o.y, 46, 10, 0);
      bioSfx.snap(true); spark(o.x, o.y, 36, '#e8e2d4', 280); admAct3Start(p); } });
  fo.boxes = [[0, 0, 26]]; e.face = fo;
  bioMark(() => ({ x: fo.x, y: fo.y, r: 26, live: !fo.dead && e.stage === 2 && e.sec === 'chest' && e.roots.every(q => q.dead), broke: fo.dead, hit: fo.flashT > 0, lk: lockOn === fo, ready: !!fo.avail }), 0.2);
  e.childMax = ADM_ROOT_HP * 2 + TUNE.faceHp;
}
function admAct2(e, dt) {
  e.tt += dt; if (e.sec === 'chest') e.chestT = (e.chestT || 0) + dt;
  e.ty = admRootsDead(e) ? -20 : 30;   // face phase: hull eases up 50px, roomier mask fight
  if (e.tt > 1.0 && !e.talked) { e.talked = true; if (bioLook && storyOn) storyTalk('admiral', null, true); }   // Dec 14: boss scene while she lowers, before the first attack; pause skips
  e.y += (e.ty - e.y) * Math.min(1, dt * 0.55);
  for (const f of e.falls || []) { f.t += dt; f.vy += dt * 130; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt; }
  e.falls = (e.falls || []).filter(f => f.y < H + 220);
  // section pan: hull eases between holds, slow drift sway while holding (Dreadnought grammar)
  const tx = ADM_SEC_X[e.sec] + Math.sin(e.tt * 0.32) * 8;
  e.x += (tx - e.x) * Math.min(1, dt * 0.7);
  const secWas = e.sec;
  if (e.sec === 'port' && e.bays[0].dead && e.batts[0].dead) e.sec = 'stbd';
  else if (e.sec === 'stbd' && e.bays[1].dead && e.batts[1].dead) admChestStart(e);
  e.secT = e.sec === secWas ? (e.secT || 0) + dt : 0;
  admEndSweeps(e);   // a section change ends any mask sweep instead of dragging it across the pan
  if (e.sec === 'chest') e.petal = Math.min(1, e.petal + dt * 0.35);   // chest petals slide open, hold, no stutter
  // fin roots dead: iris doors slide open, heart revealed for a beat before it tears free
  if (e.shield && e.roots.length && e.roots.every(o => o.dead)) { e.shield = false; e.revealT = 0; cancelBullets(); flash = Math.max(flash, FLASH_WASH); sfx.boom(true, e.x); }
  if (!e.shield && e.sec === 'chest') { e.doorOpen = Math.min(1, (e.doorOpen || 0) + dt * 0.8); e.revealT = (e.revealT || 0) + dt; }
  if (e.tt < 2.2) return;
  admFlankTick(e, dt);
  const T = e.tt - 2.2;
  // birth streams: bays take turns pouring pods in a shaped lane
  bioEvery(e, 'birth', ((e.sec === 'port' && e.batts[0].dead) || (e.sec === 'stbd' && e.batts[1].dead)) ? 1.8 : e.sec === 'stbd' ? 2.0 : 2.2, 0.6, () => {   // starboard hotter; bay survivor inherits assault if battery breaks first
    const live = e.bays.filter(o => !o.dead && o.avail);
    if (!live.length) return;
    const o = live[(e.birthN = (e.birthN || 0) + 1) % live.length];
    for (let i = 0; i < 3; i++) later(i * 0.34, () => { if (!o.dead && e.stage === 2 && !e.dying) bioPod(o.x + (i - 1) * 16, { y: o.y + 18, vy: 118, amp: 5, burstY: 470 }); });
    tone(140, 0.4, 'sine', 0.05, 0.64);
  });
  // pink graftable laser sweeps from the mask face, crossing the lane the births pushed you into
  bioEvery(e, 'sweep', e.face && e.face.avail ? TUNE.sweepPeriod : e.sec === 'port' ? 7.5 : 7.0, 3.4, () => {   // second shoulder adapts
    if (!admSweepSettled(e)) return;   // fairness A: never start while the 468px section pan is still travelling
    const [fx, fy] = admFace(e), dir = (e.sweepN = (e.sweepN || 0) + 1) % 2 ? 1 : -1;
    // Fixed world origin: warning and burn stay where they were telegraphed even as the hull finishes settling.
    // The getter still kills the beam with the Admiral/act; admEndSweeps kills it on a section change.
    const src = { x: fx, y: fy, get dead() { return e.dead || e.dying || e.stage !== 2; } };
    const h = laser(src, { a: Math.PI / 2 - dir * 0.62, av: dir * 0.42, warn: 1.25, burn: 2.6, w: 3.2, track: false, widePreview: true });
    h.admOwner = e; h.admSec = e.sec;
  });
  // hull guns: aimed rice fans from the chest between sweeps
  // Dec 14 pattern pass (Pat: "easily dodged and mild... mix in new shapes and size attacks"): the chest pours two
  // weaving rice ribbons that cross; each open bay lobs a spore that bursts into rice and seeds mid-screen; the face
  // throws red thorn spears in pairs aimed either side of you, so the safe lane between them is narrow
  bioEvery(e, 'ribbon', 2.6, 1.8, () => { if (admRootsDead(e)) return;   // face phase owns its patterns (B later); chest ribbons stop with the roots
    const [cx, cy] = admChest(e), a = aim(cx, cy);
    for (const s of [-1, 1]) bioRibbon(e, s * 16, cy - e.y + 14, a + s * 0.34, 142, 18, 0.055, s * 2.6, 3.4); });
  bioEvery(e, 'spore', 3.6, 3.0, () => { for (const o of e.bays) if (!o.dead && o.avail)
    if ((e.eggN = (e.eggN || 0) + 1) % 2) bioEgg(o.x, o.y + 16, aim(o.x, o.y) + o.side * 0.2, 66);
    else bioSpore(o.x, o.y + 16, aim(o.x, o.y) + o.side * 0.25, 62, 1.9, 14, 98, e); });
  // Dec 14 Pat All (#5): reticle from mask orb; breathing curtain in chest section, petals sync to gap
  if (!admRootsDead(e)) bioReticleTick(e, dt, () => admFace(e), 5.8); else e.ret = null;
  if (e.sec === 'chest' && !admRootsDead(e)) e.breathGap = bioCurtainTick(e, dt, 150, (e.roots || []).filter(o => o.dead).length);
  else if (admRootsDead(e)) e.curt = null;   // stop spawning/ticking at once; rows already falling finish naturally
  if (!admRootsDead(e)) bioEvery(e, 'spear', 3.0, 2.4, () => { const [fx, fy] = admFace(e), a = aim(fx, fy);
    for (const s of [-1, 1]) bioSpear(fx + s * 10, fy + 8, a + s * 0.16, 278, 5, 6); });
  if (e.face && e.face.avail && !e.face.dead) {
    if (!e.faceOn) { e.faceOn = true; e.em.faceSpiral = e.tt + 0.3; e.em.eyeSpears = e.tt + 1.2; }   // no catch-up burst from absolute tt
    const lowFace = e.face.hp < e.face.maxhp * 0.4;
    bioEvery(e, 'faceSpiral', TUNE.spiralPeriod, 0.3, () => { const [fx, fy] = admFace(e); e.faceA = (e.faceA || 0) + 0.42;
      const arms = lowFace ? 3 : 2;
      for (let i = 0; i < arms; i++) eshotX(fx, fy + 20, Math.PI / 2 + Math.sin(e.faceA + i * TAU / arms) * 0.72, 80, { look: 0 }); });
    bioEvery(e, 'eyeSpears', 2.6, 1.2, () => { const [fx, fy] = admFace(e), a = aim(fx, fy);
      for (const sd of [-1, 1]) bioSpear(fx + sd * 13, fy - 6, a + sd * 0.09, 258, 5, 6);
      if (lowFace) bioSpear(fx, fy - 2, a, 258, 5, 6); });
  }
  if ((e.chestT || 0) > 85) admAct3Start(e);   // fallback anchored at chest start: slow shoulder run cannot skip face
}
function admFlankTick(e, dt) {
  e.flankCd = Math.max(0, (e.flankCd || 0) - dt);
  const side = player.x < fieldL() + 60 ? -1 : player.x > fieldR() - 60 ? 1 : 0;
  const shoulder = e.sec === 'port' || e.sec === 'stbd';
  if (!shoulder || !side || !player.alive || player.y < 220 || (e.secT || 0) < 1.5) { e.wallT = 0; e.wallSide = 0; return; }
  if (e.wallSide !== side) { e.wallSide = side; e.wallT = 0; }
  e.wallT = (e.wallT || 0) + dt;
  if (e.wallT < TUNE.wallCamp || e.flankCd > 0) return;
  e.wallT = 0; e.flankCd = 4;
  const edge = side < 0 ? fieldL() : fieldR(), x0 = edge + side * 48, x1 = edge - side * 34, x2 = edge - side * 92;
  for (let i = 0; i < 5; i++) {
    const path = (q) => { const u = Math.min(1, q / 3.2), k = u * u * (3 - 2 * u);
      const x = u < 0.45 ? x0 + (x1 - x0) * (u / 0.45) : x1 + (x2 - x1) * ((u - 0.45) / 0.55);
      return [x, 76 + 354 * k]; };   // curves out above the player band, never dives onto a wall camper
    bioFlier(path, 3.25, { wait: i * 0.22, hp: 2, fireAt: 1.35, fire: fireAim(104) });
  }
  tone(180, 0.35, 'sawtooth', 0.04, 0.7);
}
function admAct3Start(e) {
  e.stage = 3; e.tt = 0; e.em = {}; e.bite = null; e.ret = null; e.curt = null;
  for (const o of [...e.bays, ...(e.batts || []), ...(e.roots || []), ...(e.face ? [e.face] : [])]) if (!o.dead) { o.dead = true; o.gone = true; }
  for (const o of e.doors || []) { o.dead = true; o.gone = true; }
  e.invuln = true; e.hp = e.maxhp = TUNE.heartHp; e.childMax = TUNE.artHp * 2; e.boxes = [[0, 0, 34]];
  e.hullY = e.y; e.x = 180; e.y = 210; e.heartState = 'stalk'; e.flinchT = 0; e.braceT = 0; e.ringT = 2.0; e.lastHp = e.hp; e.lastGrafts = graftCount();
  e.arteries = [-1, 1].map((side, i) => {   // two side knots beside heart: never shielded by invuln heart body
    const o = spawn({ type: 'adm_artery', part: true, bigPart: true, parent: e, big: true, noTouch: true, side,
      x: e.x + side * 108, y: e.y - 8, hp: TUNE.artHp, maxhp: TUNE.artHp, score: 8000, em: {}, tt: 0, boxes: [],
      update(o, dt) { o.t += dt; const p = o.parent;
        o.ax = 180 + o.side * 118; o.ay = p.hullY + 100;
        o.x = p.x + o.side * 108 + Math.sin(o.t * 2.1 + o.side) * 5;
        o.y = p.y - 8 + Math.cos(o.t * 1.7 + o.side) * 5;
        o.avail = p.stage === 3 && admAvail(o); o.invuln = !o.avail;
        if (o.avail && !p.dying) { o.tt += dt;
          bioEvery(o, 'fan', 2.8, 1.2 + i * 0.5, () => { const aa = aim(o.x, o.y); for (let j = -1; j <= 1; j++) eshotX(o.x, o.y + 18, aa + j * 0.16, 112, { look: 1 }); }); } },
      draw() {},
      onDeath(o) { partBlast(o.x, o.y, 30, 6, 0); bioSfx.snap(true); spark(o.x, o.y, 28, '#ff8fa8', 260);
        for (let j = 0; j < 8; j++) eshotX(o.x, o.y, Math.PI / 2 + (j - 3.5) * 0.22, 92, { look: 0 });   // snap whip: pink seed spray
        o.parent.flinchT = Math.max(o.parent.flinchT || 0, 0.45); } });
    o.boxes = [[0, 0, 15]];
    bioMark(() => ({ x: o.x, y: o.y, r: 24, live: !o.dead && e.stage === 3, broke: o.dead, hit: o.flashT > 0, lk: lockOn === o, ready: !!o.avail }), 0.2 + i * 0.3);
    return o;
  });
  e.pods = e.arteries;   // legacy readers: gate is arteries now, no orbiting crescents
  flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets();
  sfx.boom(true, e.x); bioSfx.groan && bioSfx.groan(); tone(30, 1.8, 'sawtooth', 0.13, 0.8);
  bioMark(() => ({ x: e.x, y: e.y, r: 34, live: e.stage === 3 && !e.dead, broke: e.dead, hit: e.flashT > 0, lk: lockOn === e, ready: !(e.arteries || []).some(o => !o.dead) }), 0.4);
}
function admAct3(e, dt) {
  e.tt += dt;
  e.hullY -= dt * 26;   // the blind flagship drifts up and away, arteries stretching after it
  e.invuln = (e.arteries || []).some(o => !o.dead);   // sever all artery knots to free the heart
  for (const f of e.falls || []) { f.t += dt; f.vy += dt * 130; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt; }
  e.falls = (e.falls || []).filter(f => f.y < H + 220);
  const low = e.hp < e.maxhp * 0.45, circle = e.hp < e.maxhp * 0.4;
  const grafts = graftCount();
  if ((e.lastHp - e.hp > 34) || grafts - (e.lastGrafts || 0) >= 6) e.flinchT = Math.max(e.flinchT || 0, 0.45);
  e.lastHp = e.hp; e.lastGrafts = grafts;
  e.flinchT = Math.max(0, (e.flinchT || 0) - dt);
  e.ringT = (e.ringT ?? 2.0) - dt; e.braceT = e.ringT <= 0.6 && e.tt >= 1.6 ? 0.6 - Math.max(0, e.ringT) : 0;
  e.heartState = e.flinchT > 0 ? 'flinch' : e.braceT > 0 ? 'brace' : circle ? 'circle' : 'stalk';
  if (!e.bite) {
    if (circle) { e.x = 180 + Math.sin(e.tt * 0.82) * 124; e.y = 214 + Math.cos(e.tt * 0.82) * 54; }
    else {
      const tx = clamp(player.x, 70, W - 70), ty = e.flinchT > 0 ? 158 : 196 + Math.sin(e.tt * 1.13) * 24;
      e.x += clamp(tx - e.x, -58 * dt, 58 * dt);   // stalk: lags toward Wren, stays high, no bite/touch
      e.y += (ty - e.y) * Math.min(1, dt * 2.2);
    }
  }
  e.dmgK = e.punish > 0 ? 2 : 1;
  if (e.punish > 0) e.punish -= dt;
  if (e.tt < 1.6) return;
  // Dec 14 pattern pass: nested rings in three sizes at three speeds (orbs slow, seeds, rice fast), set half a step
  // apart so the gaps never line up; seed clusters that open into flowers on your side of the screen; spores; and
  // red spear fans, more of them as it weakens
  if (e.ringT <= 0) { e.ringT = low ? 3.0 : (e.arteries || []).some(o => o.dead) ? 3.3 : 3.6;
    const n = low ? 20 : 16, off = rand(0, TAU);
    for (let i = 0; i < n; i++) {
      eshotX(e.x, e.y + 10, off + i * TAU / n, 58, { look: 2 });
      eshotX(e.x, e.y + 10, off + (i + 0.5) * TAU / n, 86, { look: 0 });
      eshotX(e.x, e.y + 10, off + (i + 0.25) * TAU / n, 128, { look: 1 });
    } tone(110, 0.3, 'sawtooth', 0.05, 0.64); }
  bioEvery(e, 'cluster', 2.6, 0.9, () => { const a = aim(e.x, e.y);
    if ((e.eggN = (e.eggN || 0) + 1) % 2) for (const s of [-1, 1]) bioEgg(e.x + s * 34, e.y + 20, a + s * 0.38, 70);
    else for (const s of [-1, 0, 1]) bioCluster(e.x + s * 30, e.y + 20, a + s * 0.42, 132, 8, 1.1, 118); });
  bioReticleTick(e, dt, () => [e.x, e.y + 10], 5.5);
  bioEvery(e, 'echo', 4.6, 2.6, () => bioEchoFan(e, e.x, e.y + 18, aim(e.x, e.y), 102, 5, 0.15));   // Dec 14 echo (#5)
  bioEvery(e, 'spore', 5.0, 3.4, () => { for (const s of [-1, 1]) bioSpore(e.x + s * 40, e.y + 24, Math.PI / 2 + s * 0.5, 66, 2.1, 16, 100, e); });
  bioEvery(e, 'spear', low ? 2.0 : 2.6, 1.6, () => { const a = aim(e.x, e.y), k = low ? 2 : 1;
    for (let j = -k; j <= k; j++) bioSpear(e.x, e.y + 16, a + j * 0.22, 236, 5, 6); });
}
// the bite: telegraph on your position, strike, steal or be punished
function admBiteStart(e, tease) {
  e.bite = { st: 'tele', t: 0, tease: !!tease, tx: player.x, ty: player.y, hx: e.x, hy: e.y };
  tone(220, 0.7, 'sawtooth', 0.05, 110);
}
function admBiteTick(e, dt) {
  const b = e.bite; if (!b) return;
  b.t += dt;
  const [ox, oy] = e.stage === 2 ? admChest(e) : [e.x, e.y];
  if (b.st === 'tele') {
    if (b.t < 0.75) { b.tx = player.x; b.ty = player.y; }   // tracks, then locks
    b.hx = ox; b.hy = oy;
    if (b.t >= 1.15) { b.st = 'strike'; b.t = 0; tone(90, 0.3, 'square', 0.07, 0.5); }
  } else if (b.st === 'strike') {
    const u = Math.min(1, b.t / 0.32), s = u * u;
    b.hx = ox + (b.tx - ox) * s; b.hy = oy + (b.ty - oy) * s;
    if (u >= 1) {
      b.st = 'hold'; b.t = 0;
      const caught = player.alive && player.inv <= 0 && Math.hypot(player.x - b.tx, player.y - b.ty) < 48;
      if (caught && !b.tease) admSteal(e, b);
      else if (!b.tease) {
        e.punish = 2.6; spark(b.hx, b.hy, 14, '#b8ffcf', 160);
      }
    }
  } else if (b.st === 'hold') {
    if (b.t >= (b.tease ? 0.5 : 0.85)) { b.st = 'back'; b.t = 0; }
  } else {
    const u = Math.min(1, b.t / 0.55), s = 1 - (1 - u) * (1 - u);
    b.hx = b.tx + (ox - b.tx) * s; b.hy = b.ty + (oy - b.ty) * s;
    if (u >= 1) e.bite = null;
  }
}
function admSteal(e, b) {
  // up to a ring of plates (the inner ring is 6), grafted onto the heart itself
  let n = 0;
  while (n < 6) {
    const g = stealPick(b.hx, b.hy); if (!g) break;
    const pl = { p: lpIndex(g.ring, g.slot), lv: lpLevel(), ripe: g.age >= RIPE_TIME, rot: 0 };
    rings[g.ring][g.slot] = null; lpSocks[g.ring * 100 + g.slot] = 0;
    stealHome(e, pl, true); n++;
  }
  if (n) {
    e.stolenN = (e.stolenN || 0) + n;
    popup(player.x, player.y - 40, 'IT ATE ' + n + ' PLATES', '#ff8f8f', 15);
    spark(b.hx, b.hy, 20, '#ff5a6e', 200); impact('crack'); shake = Math.max(shake, 0.5);
    sfx.armor(player.x);
  }
}
function admDying(e, dt) {
  const d = e.dying, T = d.t;
  // death cinema: retreating hull drops back into view shuddering, splits at chest seam, halves tumble
  // outward/down past Wren, shattered mask falls last through centre. No bullets; shake/slomo stay death-only.
  e.hullY += (-24 - (e.hullY ?? e.y)) * Math.min(1, dt * 0.85);
  if (Math.random() < dt * 16) explode(e.x + rand(-70, 70), e.y + rand(-60, 60), 1.4);
  if (!d.groaned && T >= 0.1) { d.groaned = 1; if (bioSfx.groan) bioSfx.groan(); }
  if (T > 0.9 && !d.snapped) { d.snapped = 1; shake = Math.max(shake, 0.8); if (bioSfx.snap) bioSfx.snap(true); }
  d.admFalls = d.admFalls || [];
  if (T >= 1.15 && !d.split) { d.split = 1; shake = Math.max(shake, 0.7); if (bioSfx.snap) bioSfx.snap(true);
    for (const side of [-1, 1]) d.admFalls.push({ kind: 'half', side, x: 180, y: e.hullY, vx: side * 58, vy: 34, rot: 0, vr: side * 0.48, t: 0 }); }
  if (T >= 2.05 && !d.maskFall) { d.maskFall = 1;
    d.admFalls.push({ kind: 'mask', side: 0, x: 180, y: e.hullY + 325, vx: 0, vy: 26, rot: 0, vr: 0.18, t: 0 }); }
  for (const f of d.admFalls) { f.t += dt; f.vy += dt * 118; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt; }
  d.admFalls = d.admFalls.filter(f => f.y < H + 620);
}
function admDeathDraw(e, maskOnly) {
  const falls = e.dying && e.dying.admFalls && e.dying.admFalls.filter(f => maskOnly ? f.kind === 'mask' : f.kind !== 'mask');
  if (!falls || !falls.length) return false;
  for (const f of falls) {
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(f.x, f.y); ctx.rotate(f.rot);
    if (f.kind === 'half') {
      ctx.beginPath(); ctx.rect(f.side < 0 ? -430 : 0, -560, 430, 1120); ctx.clip();
      spr('bio_adm2_hull', 0, 0, ADM2_HULL_SC, 0);
      admChestPlatesDraw(e, 0, 0);   // flesh state carries into death halves, plates never reappear
      ctx.fillStyle = 'rgba(255,120,90,0.5)'; ctx.fillRect(f.side < 0 ? -3 : 0, -420, 3, 760);   // burning seam
    } else {
      ctx.beginPath(); ctx.ellipse(0, 0, 72, 92, 0, 0, TAU); ctx.clip();
      spr('bio_adm2_hull', 0, -325, ADM2_HULL_SC, 0);   // mask region of hull, falling last
      if (artOk('bio_adm2_mask_cracked')) spr('bio_adm2_mask_cracked', 0, 6, 1, 0);   // shattered face falls cracked
      else { ctx.strokeStyle = 'rgba(20,14,20,0.9)'; ctx.lineWidth = 2;
        for (let i = 0; i < 7; i++) { const a = i * 2.399 + 0.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 66, Math.sin(a) * 84); ctx.stroke(); } }
    }
    ctx.restore();
  }
  return true;
}
let ADM_FLY = null;
function admFlySprite() {
  if (ADM_FLY !== undefined && ADM_FLY) return ADM_FLY;
  const s = SPR['bio_adm2_hull']; if (!s || !artOk('bio_adm2_hull')) return null;
  const w = Math.round(s.w * 0.42), h = Math.round(s.h * 0.42), c = document.createElement('canvas');
  c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(s.im, 0, 0, w, h);   // baked 0.42 scale, nearest pixel
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(4,6,14,0.55)'; g.fillRect(0, 0, w, h);
  return (ADM_FLY = c);
}
function crDraw(e) {
  const FL0 = FL;
  if (e.phase === 'flyover') {
    const c = admFlySprite(); if (!c) return;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(c, Math.round(180 - c.width / 2), Math.round(e.flyY - c.height / 2));
    ctx.restore(); return;
  }
  if (e.stage === 1 || e.phase === 'enter') {
    // the spine tiled down its line, the keel lowering over it as you climb
    const j = TETH_Z.length - 1, [, vx, vy, ccx, ccy] = TETH_Z[j], T = SPR['bio_tz' + String(j).padStart(2, '0')];
    if (T) {
      const q = v => Math.round(v * PXS) / PXS, fr = ((e.s % 1) + 1) % 1;
      for (let k = -3; k <= 3; k++) {
        const cx = e.ax + (k + fr) * vx, cy = H / 2 + (k + fr) * vy - e.slide;
        if (cy - ccy > H || cy + T.h - ccy < 0) continue;
        ctx.drawImage(T.im, q(cx - ccx), q(cy - ccy), T.w, T.h);
      }
    }
    return;   // keel climb cut for good (Pat): no entry draw, no off-grid scales
  }
  if (e.stage === 2) {
    // spectacle rig: hull base (sockets exposed) -> seated heart -> mirrored shoulder shells -> glow.
    // Bronze only (Pat: gold = pickups). Off-section shoulder dark/armoured, current section lit.
    FL = admLit(e.face && e.face.avail ? e.face : e, FL0);   // face hit tint strobes 2 of 4 frames
    spr('bio_adm2_hull', e.x, e.y, ADM2_HULL_SC, 0);
    admChestPlatesDraw(e, e.x, e.y);   // plates on = composite matches hull; off = flesh shows
    FL = FL0;
    const [cx, cy] = admChest(e);
    spr('bio_adm2_heart', cx, cy, ADM2_HEART_SC, 0);   // seated upright, no overlay (Pat: crooked/floating pieces)
    glowDot(cx, cy, 30 + 9 * Math.sin(e.t * 6), 'rgba(255,160,70,0.32)');
    for (const o of e.doors || []) {   // iris doors over chest cavity, mirrored pair, centre seam closed
      const [dx, dy] = admDoor(e, o.side);
      ctx.save(); FL = admLit(o, FL0);
      if (o.side > 0) { ctx.translate(2 * dx, 0); ctx.scale(-1, 1); }
      spr('bio_adm2_iris', dx, dy, 1, 0);
      FL = FL0; ctx.restore();
      glowDot(dx + o.side * 18, dy - 62, 12 + 3 * Math.sin(e.t * 6 + o.side), 'rgba(255,160,70,0.45)');
    }
    for (const o of e.bays) {
      if (o.dead) { glowDot(o.x, o.y, 26, 'rgba(120,20,36,0.5)');   // exposed socket flesh
        if (Math.random() < 0.12) spark(o.x + rand(-12, 12), o.y + rand(-12, 12), 1, '#ff9a5a', 50); continue; }
      const [sx, sy] = admShoulder(e, o.side);
      ctx.save();
      FL = admLit(o, FL0);
      if (o.side < 0) { ctx.translate(2 * sx, 0); ctx.scale(-1, 1); spr('bio_adm2_shoulder', sx, sy, ADM2_SH_SC, 0); }
      else spr('bio_adm2_shoulder', sx, sy, ADM2_SH_SC, 0);
      FL = FL0; ctx.restore();
      if (o.avail) glowDot(o.x, o.y, 20 + 5 * Math.sin(e.t * 6 + o.side), 'rgba(255,160,70,0.5)');
      else glowDot(o.x, o.y, 24, 'rgba(40,16,24,0.45)');
      if (o.hp < o.maxhp * 0.45 && Math.random() < 0.3) spark(o.x + rand(-16, 16), o.y + rand(-16, 16), 1, '#ffcc6e', 70);
    }
    for (const f of e.falls || []) admFallDraw(f);   // torn shells falling past the player, no touch
    for (const o of e.batts || []) if (!o.dead) admPartDraw(o, 'bio_adm2_battery', FL0);
    if (e.sec === 'chest') for (const o of e.roots) if (!o.dead) admPartDraw(o, 'bio_adm2_finroot', FL0);
    const [fx, fy] = admFace(e);
    const look = clamp((player.x - fx) * 0.02, -3, 3);   // mask eyes track you
    glowDot(fx - 13 + look, fy - 6, 6, 'rgba(255,160,70,0.8)'); glowDot(fx + 13 + look, fy - 6, 6, 'rgba(255,160,70,0.8)');
    if (e.face && !e.face.dead && e.face.hp < e.face.maxhp) {   // Pat Dec 15 cracked mask overlay, alpha ramps with face damage
      const dmg = 1 - e.face.hp / e.face.maxhp;
      if (artOk('bio_adm2_mask_cracked')) {
        ctx.save(); ctx.globalAlpha = clamp(dmg * 1.6, 0, 1); FL = admLit(e.face, FL0);
        spr('bio_adm2_mask_cracked', e.x, e.y + 331, 1, 0);   // registered to hull mask (scale .415, eyes/chin within ~2px)
        FL = FL0; ctx.restore();
      } else {
        const n = 2 + Math.floor(dmg * 6);
        ctx.save(); ctx.strokeStyle = 'rgba(20,14,20,0.85)'; ctx.lineWidth = 1.6;
        for (let i = 0; i < n; i++) { const a = i * 2.399 + 0.4, L = 18 + dmg * 42;
          ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(a) * L * 0.55, fy + Math.sin(a) * L * 0.55);
          ctx.lineTo(fx + Math.cos(a + 0.35) * L, fy + Math.sin(a + 0.35) * L); ctx.stroke(); }
        ctx.restore();
      }
    }
    admBiteDraw(e); bioReticleDraw(e);
    return;
  }
  // act 3: the damaged flagship drifts up and away, the heart comes at you
  if (!admDeathDraw(e, false) && e.hullY > -560) {
    ctx.save(); ctx.globalAlpha = clamp(1 - Math.max(0, -e.hullY - 60) / 240, 0.25, 1);
    spr('bio_adm2_hull', 180, e.hullY, ADM2_HULL_SC, 0);   // no free-rotation tilt (Claude Dec 14)
    admChestPlatesDraw(e, 180, e.hullY);   // blown plates stay blown in retreat
    ctx.restore();
  }
  for (const o of e.arteries || []) if (!o.dead) {   // fleshy artery tethers to retreating hull, knot is target
    ctx.save(); ctx.lineCap = 'round';
    for (const [col, w] of [['#5d1220', 11], ['#a52740', 6], ['#e8dcc8', 2]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(e.x + o.side * 24, e.y - 34);
      ctx.quadraticCurveTo(o.x, o.y, o.ax ?? o.x, o.ay ?? o.y - 80); ctx.stroke(); }
    ctx.restore();
    // Pat Dec 15 artery knot art (38x50, hitbox r15 unchanged), mirrored for right knot, tethers tuck under sockets
    if (artOk('bio_adm2_knot')) {
      ctx.save(); FL = admLit(o, FL0);
      if (o.side > 0) { ctx.translate(2 * o.x, 0); ctx.scale(-1, 1); }
      spr('bio_adm2_knot', o.x, o.y, 1, 0);
      sprGlow('bio_adm2_knot_glow', o.x, o.y, 1, 0, 0.7 + 0.4 * Math.sin(e.t * 6 + o.side));
      FL = FL0; ctx.restore();
    } else {
      ctx.fillStyle = o.flashT > 0 && (Math.floor(t * 60) & 3) < 2 ? '#fff2d8' : '#c94a62';
      ctx.beginPath(); ctx.ellipse(o.x, o.y, 15, 19, o.side * 0.25, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e8dcc8'; ctx.beginPath(); ctx.ellipse(o.x, o.y - 3, 7, 10, o.side * 0.25, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffb347'; ctx.fillRect(o.x - 2, o.y - 5, 4, 4);
    }
    glowDot(o.x, o.y - 3, 13 + 3 * Math.sin(e.t * 6 + o.side), 'rgba(255,160,70,0.45)');
  }
  ctx.save(); ctx.translate(e.x, e.y);
  const sq = e.heartState === 'brace' ? [1.12, 0.88] : e.heartState === 'flinch' ? [0.94, 1.08] : [1, 1];
  ctx.scale(sq[0], sq[1]); ctx.translate(-e.x, -e.y);
  FL = admLit(e, FL0);
  spr('bio_adm2_heart_free', e.x, e.y, ADM2_FREE_SC, 0);   // upright, no fringe floaters (Pat)
  if (e.hp < e.maxhp && artOk('bio_adm2_heart_damaged')) {   // Pat Dec 15 damaged heart overlay, alpha ramps with damage
    ctx.globalAlpha = clamp((1 - e.hp / e.maxhp) * 1.6, 0, 1);
    spr('bio_adm2_heart_damaged', e.x, e.y, ADM2_FREE_SC, 0);   // registered 122x169, orb/chin within ~1px
    ctx.globalAlpha = 1;
  }
  FL = FL0; ctx.restore();
  const beatHz = 5 + 7 * (1 - Math.max(0, e.hp) / e.maxhp);
  const pulse = 0.6 + 0.4 * Math.sin(e.t * beatHz);
  glowDot(e.x, e.y + 6, 30 * pulse + 12, e.punish > 0 ? 'rgba(150,255,200,0.4)' : 'rgba(255,90,110,0.35)');
  admDeathDraw(e, true); admBiteDraw(e); bioReticleDraw(e);
}

// Falling shells: rotsprite turn frames baked at art size (15-degree steps, nearest pixel), small
// version separately cut at bake time — no free rotation, no draw-time scale (Claude Dec 14).
let ADM_FALL = {};
function admFallBake(key) {
  key = key || 'bio_adm2_shoulder';
  if (ADM_FALL[key] !== undefined) return ADM_FALL[key];
  const s = SPR[key]; if (!s || !artOk(key)) return (ADM_FALL[key] = null);
  const mk = (sc) => {
    const w = Math.max(1, Math.round(s.w * sc)), h = Math.max(1, Math.round(s.h * sc));
    const base = document.createElement('canvas'); base.width = w; base.height = h;
    const bg = base.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(s.im, 0, 0, w, h);
    let src; try { src = bg.getImageData(0, 0, w, h); } catch (e) { return null; }
    const D = Math.ceil(Math.hypot(w, h)), frames = [];
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12, ca = Math.cos(a), sa = Math.sin(a);
      const cv = document.createElement('canvas'); cv.width = D; cv.height = D;
      const g = cv.getContext('2d'), out = g.createImageData(D, D);
      for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
        const dx = x - D / 2, dy = y - D / 2;
        const sx = Math.round(dx * ca + dy * sa + w / 2), sy = Math.round(-dx * sa + dy * ca + h / 2);
        if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
        const si = (sy * w + sx) * 4, di = (y * D + x) * 4;
        out.data[di] = src.data[si]; out.data[di + 1] = src.data[si + 1]; out.data[di + 2] = src.data[si + 2]; out.data[di + 3] = src.data[si + 3];
      }
      g.putImageData(out, 0, 0); frames.push(cv);
    }
    return { frames, D };
  };
  const full = mk(1), small = mk(0.62);
  return (ADM_FALL[key] = full && small ? { full, small } : null);
}
function admFallDraw(f) {
  const B = admFallBake(f.key || (f.pod ? 'bio_adm2_iris_pod' : 'bio_adm2_shoulder')); if (!B) return;
  const set = f.pod || f.key ? B.full : (f.small ? B.small : B.full);
  const mirror = f.side < 0 && !f.small && !f.key;   // chest plates are side-specific cuts, never mirrored
  const rot = mirror ? -f.rot : f.rot;
  const i = ((Math.round(rot / (Math.PI / 12)) % 24) + 24) % 24;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  if (mirror) { ctx.translate(2 * f.x, 0); ctx.scale(-1, 1); }
  ctx.drawImage(set.frames[i], Math.round(f.x - set.D / 2), Math.round(f.y - set.D / 2));
  ctx.restore();
}
function admPartDraw(o, key, FL0) {   // Pat Dec 14 art: thorn battery / fin root, left part mirrored for right
  if (artOk(key)) {
    ctx.save(); FL = admLit(o, FL0);
    if (o.side > 0) { ctx.translate(2 * o.x, 0); ctx.scale(-1, 1); }
    spr(key, o.x, o.y, 1, 0);   // baked at drawn size, scale 1 (Claude pixel rule)
    FL = FL0; ctx.restore();
    const orbY = key === 'bio_adm2_battery' ? -22 : 8;   // face-bud amber orb
    glowDot(o.x, o.y + orbY, 10 + 3 * Math.sin(o.t * 6 + o.side), o.avail ? 'rgba(255,160,70,0.5)' : 'rgba(40,16,24,0.4)');
  } else {   // fallback stand-in only until art loads
    ctx.save(); ctx.translate(o.x, o.y);
    ctx.fillStyle = o.flashT > 0 && (Math.floor(t * 60) & 3) < 2 ? '#fff2d8' : '#d8cfba';
    ctx.beginPath(); ctx.moveTo(0,-30); ctx.lineTo(26,-12); ctx.lineTo(20,21); ctx.lineTo(0,32); ctx.lineTo(-20,21); ctx.lineTo(-26,-12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(0,0,7,0,TAU); ctx.fill();
    ctx.restore();
  }
  if (o.hp < o.maxhp * 0.45 && Math.random() < 0.3) spark(o.x + rand(-14,14), o.y + rand(-14,14), 1, '#ffcc6e', 70);
}
function admBiteDraw(e) {
  const b = e.bite; if (!b) return;
  const [ox, oy] = e.stage === 2 ? admChest(e) : [e.x, e.y + 18];
  if (b.st === 'tele') {
    ctx.save(); ctx.globalAlpha = 0.35 + 0.3 * Math.sin(e.t * 26); ctx.strokeStyle = '#ff5a6e'; ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(b.tx, b.ty); ctx.stroke();
    ctx.setLineDash([]); ctx.beginPath(); ctx.arc(b.tx, b.ty, 48 - 30 * Math.min(1, b.t / 1.15), 0, TAU); ctx.stroke(); ctx.restore();
    return;
  }
  // the tendril: a wine curve from the heart to the fanged mask
  ctx.save(); ctx.strokeStyle = '#7d1b2b'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ox, oy);
  ctx.quadraticCurveTo((ox + b.hx) / 2 + Math.sin(e.t * 9) * 26, (oy + b.hy) / 2, b.hx, b.hy); ctx.stroke();
  ctx.strokeStyle = '#a52740'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(ox, oy);
  ctx.quadraticCurveTo((ox + b.hx) / 2 + Math.sin(e.t * 9) * 26, (oy + b.hy) / 2, b.hx, b.hy); ctx.stroke();
  ctx.restore();
  const rot = Math.atan2(b.hy - oy, b.hx - ox) + Math.PI / 2;
  spr('bio_adm_bite', b.hx - 62, b.hy - 8, 0.62, rot * 0.35);
}

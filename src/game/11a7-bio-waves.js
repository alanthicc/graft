// ---------- Stage 2 bio-armour: formations, side warnings, squadron bonuses (test build only) ----------
// Dec 13 (Pat: waves "felt random at times"; wants it "frenetic, fast, spectacle" with the pink still readable and
// grazeable; yardsticks: the arcade danmaku greats). The popcorn and the swarms now enter in designed shapes: V's that
// fan in, lines that sweep across from the side, chains that loop, mirrored lines that cross, staggered pod columns.
// One bullet idea per formation, and every member of it fires the same thing at the same point of its path, so a
// formation draws a shape in bullets too: a sweeping line drops a curtain of seeds with lanes between them, a loop
// chain throws a stream from the bottom of its loop, a V's seeds close on you like spokes. Side entries flash an
// amber arrow at the edge of the view first (research rule: warn before a side entry), and nothing fires until it
// is on the visible screen. Kill a whole formation and it pays: a bonus, a ring of light and a few medals.
const bioView = (x, y, m) => (m = m || 10, x > camX + m && x < camX + W - m && (y === undefined || (y > 8 && y < H - 60)));

// ---------- formation bookkeeping and the wipe bonus ----------
function bioForm(n, kind, per) { bioStat('formN'); return { n, k: 0, kind: kind || 'SQUADRON', per: per || 120 }; }
function bioJoin(e, fm) {
  if (!fm || !e) return e;
  const od = e.onDeath; e.fm = fm;
  e.onDeath = (q) => { if (od) od(q); fm.k++; if (fm.k === fm.n) bioFormBonus(fm, q.x, q.y); };
  return e;
}
function bioFormBonus(fm, x, y) {
  const pts = fm.n * fm.per;
  addScore(pts); bioStat('formK'); bioStat('formPts', pts);   goalAdd('b2_sweep');   // Dec 15: CLEAN SWEEP bounty
  popup(x, y - 24, fm.kind + ' +' + paidPts(pts), '#ffcf8a', 12);   // Dec 15: paid, not pre-multiplier
  parts.push({ x, y, vx: 0, vy: 0, life: 0.38, max: 0.38, size: 46 + fm.n * 3, kind: 'ring', color: '#ffb347' });
  parts.push({ x, y, vx: 0, vy: 0, life: 0.26, max: 0.26, size: 24, kind: 'ring', color: '#fff2d8' });
  spark(x, y, 14, '#ffb347', 220);
  dropBuds({ x, y, score: 1, buds: Math.min(6, 2 + (fm.n >> 1)) });
  [0, 1, 2].forEach(i => later(i * 0.06, () => sfx.bud(3 + i * 2)));
}

// ---------- the side-entry warning ----------
// An amber arrow (three chevrons marching inward) blinks at the edge of the visible screen at the height the wave
// will come in. It is a stand-in enemy that can't be hit or targeted (invuln, no boxes, parked above the screen).
function bioWarn(side, wy, dur) {
  dur = dur || 0.9;
  spawn({ x: 0, y: -400, hp: 1, wy, side, dur, invuln: true, noTouch: true, noBuds: true, noSteal: true, boxes: [],
    update(e, dt) { e.t += dt; if (e.t > e.dur) e.gone = true; },
    draw(e) {
      if ((e.t * 8 | 0) % 2 && e.t < e.dur - 0.25) return;
      const s = e.side, ex = s < 0 ? Math.round(camX) + 4 : Math.round(camX) + W - 4, y = Math.round(e.wy);
      glowDot(ex - s * 12, y, 20, 'rgba(255,150,50,0.28)');
      ctx.fillStyle = '#ffb347';
      for (let c = 0; c < 3; c++) {   // chevrons pointing into the screen, the nearest the brightest
        const cx = ex - s * (4 + c * 7); ctx.globalAlpha = 1 - c * 0.28;
        for (let i = 0; i < 6; i++) { ctx.fillRect(cx - s * i - (s > 0 ? 2 : 0), y - 6 + i, 2, 1); ctx.fillRect(cx - s * i - (s > 0 ? 2 : 0), y + 6 - i, 2, 1); }
      }
      ctx.globalAlpha = 1;
    } });
}

// Dec 15 heavy top-entry markers: shell, Lancer and gunship drop in from above with no warning; an amber
// chevron at the top edge (x clamped into the panned view) marks where each will land, fading out as the
// hull itself becomes visible. Dec 16 (Pat): the Warden is a regular heavy now, so it gets the same chevron
// instead of a warning alarm. No timing changes, draw only.
const BIO_TOP_WARN = { bioshell: 1, biolancer: 1, biogunship: 1, biomid: 1 };
function drawBioTopWarn() {
  if (!bioLook) return;
  for (const e of enemies) {
    if (!BIO_TOP_WARN[e.type] || e.dead || e.gone || e.dying || e.y >= 10) continue;
    if (e.hold && e.t > e.hold) continue;   // climbing away after its hold is not an entry
    const a = clamp((10 - e.y) / 70, 0, 1);
    if (a <= 0.02) continue;
    const x = Math.round(clamp(e.x, camX + 18, camX + W - 18)), blink = (t * 6 | 0) % 2 ? 0.55 : 1;
    glowDot(x, 12, 18, 'rgba(255,150,50,' + (0.25 * a * blink).toFixed(3) + ')');
    ctx.fillStyle = '#ffb347';
    for (let c = 0; c < 3; c++) {   // chevrons pointing down, the lowest the brightest
      const cy = 4 + c * 6;
      ctx.globalAlpha = a * blink * (0.45 + c * 0.28);
      for (let i = 0; i < 6; i++) { ctx.fillRect(x - 6 + i, cy + i, 2, 1); ctx.fillRect(x + 4 - i, cy + i, 2, 1); }
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- a flier on a path (the fast fighter's art) ----------
// path(s) gives the position s seconds after it starts; it banks with its own sideways speed. fire(e) runs once when
// it reaches fireAt (or the first moment after that it is on view). Two hits, small, like the popcorn divers.
function bioFlier(path, dur, o) {
  o = o || {};
  const [x0, y0] = path(0);
  const e = spawn({ type: 'biofighter', bio: true, small: true, x: x0, y: -400, hp: o.hp || 2, score: 150, wait: o.wait || 0, path, dur, fireAt: o.fireAt ?? -1, fire: o.fire, shot: false,
    update(e, dt) {
      e.t += dt; const s = e.t - e.wait; if (s < 0) { e.y = -400; return; }
      const px = e.x, [x, y] = e.path(s); e.x = x; e.y = y;
      const vx = s > dt ? (x - px) / Math.max(dt, 1e-3) : 0;
      e.bk = bioBankIdx(e, vx, 0.012, 2, dt);   // Dec 13 overnight: formation fliers cap at 20 degrees — at 30 the loop chains and Vs sat on the side-stretched frame and read as wobble, not turning
      if (!e.shot && e.fire && e.fireAt >= 0 && s >= e.fireAt && bioView(e.x, e.y)) { e.shot = true; e.fire(e); }
      if (s > e.dur) e.gone = true;
    },
    draw(e) { if (e.t < e.wait) return; spr('bio_ff_k' + (3 + (e.bk || 0)), e.x, e.y, 1, 0); } });
  e.boxes = [[0, 12, 15], [-22, -8, 8], [22, -8, 8]];
  return e;
}
const ffMuzzle = (e) => bioAt(e, 'bio_ff_k3', 41, 77);
const fireDown = (spd) => (e) => { const [bx, by] = ffMuzzle(e); eshotX(bx, by, Math.PI / 2, spd || 92, { look: 0 }); };
const fireAim = (spd, look) => (e) => { const [bx, by] = ffMuzzle(e); eshotX(bx, by, aim(bx, by), spd || 110, { look: look || 0 }); };   // aimed at you (comma reverted Dec 16)
const bez = (a, b, c, u) => (1 - u) * (1 - u) * a + 2 * (1 - u) * u * b + u * u * c;

// a line of n sweeping in from one side at height y0, dipping through a shallow U across the screen and out the far
// side (it never dives into the bottom, where you fly).
// They all drop one seed straight down at the same moment, wherever each is on the arc: a falling curtain with a
// lane between every two seeds.
function sweepLine(side, n, y0) {
  n = n + heatExtra(n); const fm = bioForm(n, 'SQUADRON');
  const L = fieldL() - 40, R = fieldR() + 40, xa = side < 0 ? L : R, xc = side < 0 ? R : L, D = 3.1;
  bioWarn(side, y0, 0.95);
  for (let i = 0; i < n; i++) bioJoin(bioFlier((s) => { const u = Math.min(1, s / D); return [xa + (xc - xa) * (u * (1.15 - 0.15 * u)), y0 + 120 * Math.sin(Math.PI * u) - 30 * u]; },
    D, { wait: 0.9 + i * 0.17, fireAt: Math.max(0.05, 1.45 - 0.17 * i), fire: fireDown(90) }), fm);   // all at the same moment: a line of seeds
}
// a chain of n that dives down at x, loops a full circle (dir 1 clockwise as seen) and leaves the way it came in,
// each throwing one aimed seed at the bottom of its loop: a stream from one point you step across
function loopChain(x, n, dir) {
  n = n + heatExtra(n); const fm = bioForm(n, 'SQUADRON');
  const cy = 215, r = 58, T1 = 0.55, T2 = 1.35;
  const path = (s) => {
    if (s < T1) { const u = s / T1, k = 1 - (1 - u) * (1 - u); return [x, -50 + (cy + 50) * k]; }
    if (s < T1 + T2) { const a = ((s - T1) / T2) * TAU; return [x - dir * r + dir * r * Math.cos(a), cy + r * Math.sin(a)]; }
    const u = s - T1 - T2; return [x + dir * u * 60, cy - u * 420];
  };
  for (let i = 0; i < n; i++) bioJoin(bioFlier(path, T1 + T2 + 1.2, { wait: i * 0.2, fireAt: T1 + T2 * 0.25, fire: fireAim(112) }), fm);
}
// two mirrored lines from the top corners that dive and cross in the middle (an X) and sweep out the far sides; each
// throws an aimed seed as it reaches the crossing
function crossPair(n) {
  n = n + heatExtra(n); const fm = bioForm(2 * n, 'SQUADRON');
  for (const s of [-1, 1]) {
    const xa = W / 2 + s * 230, xb = W / 2 - s * 330;   // out past the far side, above where you fly
    for (let i = 0; i < n; i++) bioJoin(bioFlier((q) => { const u = q / 2.2; return [bez(xa, W / 2 + s * 40, xb, u), bez(-40, 300, 400, u)]; },
      2.2, { wait: i * 0.18 + (s > 0 ? 0.09 : 0), fireAt: 0.95, fire: fireAim(110) }), fm);
  }
}
// Dec 14 (waves pass, Pat's love of corkscrews): two strands that braid down the middle as a double helix, swing
// wide at the bottom of the braid and climb out the sides. Each flier throws one seed straight down as it crosses
// the centre line, so the braid leaves a corkscrew of seeds falling down the middle; step off the line, or graze it
function bioBraid(n) {
  n = n + heatExtra(n); const fm = bioForm(2 * n, 'SQUADRON'), D = 2.9, A = 92;
  for (const sg of [-1, 1]) for (let i = 0; i < n; i++) {
    const path = (q) => {
      const u = q / D;
      if (u < 0.62) { const v = u / 0.62; return [W / 2 + sg * A * Math.sin(v * TAU * 1.5), -40 + 280 * v]; }
      const v = (u - 0.62) / 0.38; return [W / 2 + sg * (A * Math.sin(TAU * 1.5) + 260 * v * v), 240 - 300 * v];
    };
    const f = bioJoin(bioFlier(path, D, { wait: i * 0.22 + (sg > 0 ? 0.11 : 0) }), fm), up = f.update; let cross = 0, last = 0;
    f.update = (e, dt) => {
      up(e, dt); const sd = Math.sign(e.x - W / 2);
      if (e.t > e.wait && sd && last && sd !== last && e.y > 0 && e.y < 240 && bioView(e.x, e.y) && ++cross === 2) { const [bx, by] = ffMuzzle(e); eshotX(bx, by, Math.PI / 2, 96, { look: 0 }); }
      if (sd) last = sd;
    };
  }
}
// the popcorn diver squadron as a V: the leader deepest, the wings behind it in pairs, all braking at once; their
// aimed seeds close on you like spokes
function diverV(cx, n, side) {
  n = n || 5; const fm = bioForm(n, 'SQUADRON'), h = (n - 1) / 2;
  for (let i = 0; i < n; i++) {
    const k = i - h, off = k * 42, x0 = cx + off * 1.5 + side * 70;
    bioJoin(bioDiver(x0, cx + off, 205 - Math.abs(k) * 24, k === 0 ? side || 1 : Math.sign(k), Math.abs(k) * 0.07), fm);
  }
}

// ---------- seed pod formations ----------
// 'v': a V of 7 falling as one; 'cols': two staggered columns of 4 down both sides; 'zip': one line that zips across
// the field and back; 'left' / 'right': a diagonal line drifting across (the old swarm). Every pod in it counts toward
// the wipe bonus; a pod you let fall still bursts low (ring of 10, one seed straight down, a thorn at its heart).
function podForm(kind, n) {
  const go = (i, x, o) => later(o.d, () => bioJoin(bioPod(x, o), fm));
  let fm;
  if (kind === 'v') {
    n = (n || 7) + heatExtra(n || 7); fm = bioForm(n, 'POD SWARM', 100); const h = (n - 1) / 2;
    for (let i = 0; i < n; i++) { const k = i - h; go(i, W / 2 + k * 62, { d: Math.abs(k) * 0.16, vy: 135, amp: 5 }); }
  } else if (kind === 'cols') {
    n = (n || 4) + heatExtra(n || 4); fm = bioForm(2 * n, 'POD SWARM', 100);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) go(i, W / 2 + s * (150 + (i % 2) * 34), { d: i * 0.32 + (s > 0 ? 0.16 : 0), vy: 145, amp: 4 });
  } else if (kind === 'zip') {
    n = (n || 10) + heatExtra(n || 10); fm = bioForm(n, 'POD SWARM', 100); const span = fieldR() - fieldL() - 120;
    for (let i = 0; i < n; i++) { const u = i / (n - 1), z = u < 0.5 ? u * 2 : 2 - u * 2; go(i, fieldL() + 60 + span * z, { d: i * 0.19, vy: 150, amp: 0 }); }
  } else {
    n = (n || 6) + heatExtra(n || 6); fm = bioForm(n, 'POD SWARM', 100); const s = kind === 'left' ? 1 : -1;
    for (let i = 0; i < n; i++) go(i, (s > 0 ? fieldL() + 40 : fieldR() - 40) + s * i * 18, { d: i * 0.17, vy: 150, vx: s * 32, amp: 6 });
  }
}

// Dec 16 SUTURE ZIPPER (Pat ok): two fighter columns drop pink seed teeth either side of an empty lane.
// The lane centre walks -60 -> +60 and back row by row, so the safe line is an S you weave, grazing teeth on
// both edges; alternate rows bite 10px inward like zipper teeth closing. One red dart down the lane entrance
// opens the phrase (fast punctuation, never same-speed layering). Camp-safe by construction: park anywhere
// and within a few rows a tooth column walks onto you — the comma lesson, answered with a moving lane.
function sutureZipper(rows, flip) {
  rows = rows || 6; const fm = bioForm(2 * rows + 1, 'SUTURE', 120), sgn = flip ? -1 : 1;
  const lane = (i) => W / 2 + sgn * 60 * Math.sin(i / Math.max(1, rows - 1) * Math.PI * 1.5 - Math.PI / 2);
  // the red punctuation: one fighter dives to the lane mouth, throws the dart straight down it, peels away
  bioJoin(bioFlier((q) => { const u = Math.min(1, q / 0.7); return [lane(0), -40 + 150 * u - Math.max(0, q - 0.9) * 260]; },
    1.7, { fireAt: 0.68, fire: (e) => { if (thornsOn()) { const [bx, by] = ffMuzzle(e); eshotX(bx, by, Math.PI / 2, 230, null, true); } } }), fm);
  for (let i = 0; i < rows; i++) for (const s of [-1, 1]) {
    const bite = i % 2 ? 10 : 0, tx = lane(i) + s * (58 - bite);
    bioJoin(bioFlier((q) => {
      const u = Math.min(1, q / 0.8), peel = Math.max(0, q - 1.05);
      return [tx + s * peel * peel * 190, -40 + 185 * u - peel * 240];
    }, 1.8, { wait: 0.25 + i * 0.45, fireAt: 0.78, fire: fireDown(92) }), fm);
  }
}

// Dec 16 LATTICE VEIL (Pat: all of them): two counter-turning seed sheets cross into travelling
// diamonds in the run-in. Sparse and slow on purpose — three veils, 8 seeds a sheet — so the gaps
// stay threadable and grazable under crescendo load; no red, the spear row before it was punctuation.
function latticeVeil() {
  for (let i = 0; i < 3; i++) later(i * 0.6, () => {
    lattice(96, 64, 8, 74, i * 0.42, 0.34);
    lattice(264, 64, 8, 74, -i * 0.42 + 0.4, -0.34);
  });
}

// ---------- the popcorn, designed ----------
// Between the timeline's waves a squadron comes every 1.6 s while the screen is thin, in a fixed rotation of shapes
// and places (it used to be one V at a random spot every 1.3-1.9 s). bioQuiet(s) holds it for a breather.
let popQuietT = 0, popN = 0;
function bioQuiet(s) { popQuietT = Math.max(popQuietT, s); }   // Q10: holds popcorn only, music ignores hushes
const POP_SEQ = [['v', -1], ['loop', 1], ['v', 1], ['sweep', -1], ['v', 0], ['loop', -1], ['cross'], ['sweep', 1]];
function bioPopSquad() {
  const [k, s] = POP_SEQ[popN++ % POP_SEQ.length];
  if (k === 'v') diverV(W / 2 + s * 120, 5, s || (popN % 2 ? 1 : -1));
  else if (k === 'loop') loopChain(W / 2 + s * 110, 5, s);
  else if (k === 'sweep') sweepLine(s, 5, 150 + (popN % 3) * 30);
  else crossPair(3);
}

// ---------- the Bone Warden (midboss), its fight ----------
// Dec 13: a fight in three acts that change it, read off the health bar. Entrance: it sinks in under a rumble, then
// locks in with a flare of its eye and a two-ring bloom. Act 1 (the arms): left arm darts, eye lane, right arm darts,
// eye ring, in turn. At two thirds its left arm tears off (it falls away burning; the stump glows), and Act 2 (the
// eye): a three-arm rice spiral, then the right arm's fan, then the stump bleeds a slow seed ring. At one third the
// right arm goes, and Act 3 (bare): it sways faster and weaves two spirals the opposite ways (rice and seeds), then
// both stumps spit dart pairs. Its shell cracks open in glowing seams as it is hurt (drawn by the game).
// Killed: the staged boss death (tilting left), a full white flash, a fast-kill bonus, bone flying, a ring of light,
// then its wreck spills two slow seed rings to graft. Left alone it climbs away after 36 s.
const WD_ARM = { L: [0, 143, 45, 92], R: [133, 143, 45, 92] };   // the arm boxes in bio_r1 art pixels (x, y, w, h)
const WD_MUZ = { L: [22, 226], R: [152, 226] }, WD_STUMP = { L: [24, 146], R: [153, 146] }, WD_EYE = [86, 137];
// glowing seams, opened as it is hurt: [health share below which it shows, points in bio_r1 art pixels]
const WD_SEAMS = [[0.8, [[38, 92], [45, 97], [52, 98], [58, 105], [64, 111]]], [0.8, [[139, 92], [132, 97], [125, 98], [119, 105], [113, 111]]],
  [0.55, [[70, 44], [74, 52], [71, 60], [76, 68], [74, 76]]], [0.55, [[107, 44], [103, 52], [106, 60], [101, 68], [103, 76]]],
  [0.55, [[56, 150], [62, 157], [66, 166], [63, 176]]], [0.55, [[121, 150], [115, 157], [111, 166], [114, 176]]],
  [0.3, [[73, 120], [69, 128], [71, 138], [77, 147]]], [0.3, [[104, 120], [108, 128], [106, 138], [100, 147]]],
  [0.3, [[30, 108], [22, 116], [14, 121]]], [0.3, [[147, 108], [155, 116], [163, 121]]]];
function wardenInit(e) {
  e.arms = { L: true, R: true }; e.falls = []; e.act = 0; e.quiet = 0; e.lock = false;
  e.armDmg = { L: 0, R: 0 }; e.lastHp = e.hp; e.firstOff = null; e.hitAt = wardenHitAt;   // Dec 14 (Pat): what you shoot is what breaks off
  e.armBox = { L: e.boxes[2], R: e.boxes[3] };
  for (const sd of ['L', 'R']) { const b = e.armBox[sd]; bioMark(() => ({ x: e.x + b[0], y: e.y + b[1], r: Math.min(b[2], 26), live: e.arms[sd] && !e.dead && !e.dying, broke: !e.arms[sd], hit: e.flashT > 0 && e.hitX !== undefined && Math.hypot(e.hitX - (e.x + b[0]), e.hitY - (e.y + b[1])) < b[2] + 6, lk: false, ready: !e.invuln && (e.lock || e.t > 2.5) }), 0.3); }   // Dec 13: target marks fly in onto the arms; Dec 14: pinch only when that arm is struck
}
function wardenHitAt(e, x, y) {   // the health lost since the last strike lands where this strike did
  const dh = e.lastHp - e.hp; e.lastHp = e.hp; if (!(dh > 0) || !e.arms) return;
  let hit = null;
  for (const sd of ['L', 'R']) { const b = e.armBox[sd]; if (e.arms[sd] && Math.hypot(x - (e.x + b[0]), y - (e.y + b[1])) < b[2] + 10) hit = sd; }
  if (hit) e.armDmg[hit] += dh;
  else if (Math.abs(x - e.x) > 10) e.armDmg[x < e.x ? 'L' : 'R'] += dh / 3;
}
function wardenArmOff(e, sd) {
  e.arms[sd] = false; if (!e.firstOff) e.firstOff = sd; else { bioStat('wardBoth'); if (stageStats) stageStats.wardBothT = e.t; if (e.t < 9) goalMeet('b2_arms'); }   /* Dec 15: DISARMED bounty */ e.boxes = e.boxes.filter(b => b !== e.armBox[sd]); e.quiet = 1.2; e.em = {}; e.cyc0 = e.tt + 1.2;
  const [ax, ay, aw, ah] = WD_ARM[sd], [x, y] = bioAt(e, 'bio_r1', ax + aw / 2, ay + ah / 2), s = sd === 'L' ? -1 : 1;
  partBlast(x, y - 20, 16, 4, 0); sfx.boom(true, x); bioSfx.tear();   // Dec 14 (Pat): parts never shake
  // Dec 16 (Pat): the wave Warden is a regular enemy, so an arm coming off no longer whites out the screen
  // or clears the board. The old sentinel form (startBioMid, not in the timeline) keeps its act-end wash.
  if (!e.elite) { flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets(); }
  e.falls.push({ sd, dx: 0, dy: 0, vx: s * 40, vy: -30, t: 0, k: 'bio_r1_k' + (3 + (e.bk || 0)) });
  popup(x, y - 30, 'ARM OFF', '#ffcf8a', 12);
}
function wardenUpdate(e, dt) {
  e.t += dt;
  for (const f of e.falls) { f.t += dt; f.vy += 420 * dt; f.dx += f.vx * dt; f.dy += f.vy * dt;
    if (Math.random() < dt * 20) { const [x, y] = bioAt(e, 'bio_r1', WD_ARM[f.sd][0] + 22, WD_ARM[f.sd][1] + 8); parts.push({ x: x + f.dx, y: y + f.dy, vx: rand(-20, 20), vy: rand(-40, -10), life: 0.5, max: 0.5, size: rand(5, 8), kind: 'fire' }); } }
  e.falls = e.falls.filter(f => f.t < 1.6);
  const late = e.act === 3, sway = late ? 62 : 44, sf = late ? 0.75 : 0.45;
  e.bk = bioBankIdx(e, e.t > e.life ? 0 : Math.cos(e.t * sf) * sway * sf * Math.min(1, e.t / 3), 0.10, 3, dt);
  if (e.t > e.life) {   // withdraws: its engines flare and it climbs away
    if (!e.leaving) { e.leaving = true; }   // Dec 14 (Pat): no Warden banner/toast, down or withdrawing
    e.y -= Math.min(140, (e.t - e.life) * 150) * dt;
    if (e.y < -180) { e.gone = true; if (e.elite) return; bossRef = null; holdTimeline = false; bioAfterWarden(); }
    return;
  }
  e.y += (e.ty - e.y) * Math.min(1, dt * 1.1);
  e.sw = (e.sw || 0) + (sway - (e.sw || 0)) * Math.min(1, dt);
  e.ph = (e.ph || 0) + dt * sf; e.x = 180 + Math.sin(e.ph) * e.sw * Math.min(1, e.t / 3);
  // the stumps smoulder
  for (const sd of ['L', 'R']) if (!e.arms[sd] && Math.random() < dt * 10) { const [x, y] = bioAt(e, 'bio_r1', ...WD_STUMP[sd]); spark(x, y + 4, 1, '#ffb347', 70); if (Math.random() < 0.3) parts.push({ x, y, vx: rand(-10, 10), vy: rand(20, 50), life: 1, max: 1, size: rand(6, 10), kind: 'smoke' }); }
  if (e.y < e.ty - 20) { return; }   // sinks in (Dec 14 Pat: shake only on mid/end boss death)
  if (!e.lock) {   // locks in: eye flare, a ring of light, and a two-ring bloom of seeds
    e.lock = true; e.flare = 0.6; sfx.boom(true, e.x);
    const [x, y] = bioAt(e, 'bio_r1', ...WD_EYE);
    parts.push({ x, y, vx: 0, vy: 0, life: 0.5, max: 0.5, size: 150, kind: 'ring', color: '#ffb347' });
    for (const [d, n, sp, o] of [[0.25, 18, 72, 0], [0.5, 18, 88, 0.5]]) later(d, () => { if (e.dead) return; const [ex, ey] = bioAt(e, 'bio_r1', ...WD_EYE); for (let q = 0; q < n; q++) eshotX(ex, ey, Math.PI / 2 + (q + o) * TAU / n, sp, { look: 0 }); });
    e.cyc0 = e.tt + 1.4;
  }
  e.flare = Math.max(0, (e.flare || 0) - dt);
  e.tt += dt;
  // the acts follow its health; an arm tears off at each third
  // Dec 14 (Pat: "it should matter what you are shooting and what actually breaks off"): each arm counts the damage
  // that lands on it (a strike inside its box counts in full; a body strike counts a third to the side it landed on).
  // An arm tears off once it has taken a quarter of the Warden's health, and at each third of the health bar the
  // arm that has taken more goes, so the acts still come on time if you only shoot the eye
  // (counted per strike in wardenHitAt, called from hitKick)
  const hf = e.hp / e.maxhp, more = () => e.arms.L && e.arms.R ? (e.armDmg.R > e.armDmg.L ? 'R' : 'L') : e.arms.L ? 'L' : 'R';
  for (const sd of ['L', 'R']) if (e.arms[sd] && e.armDmg[sd] >= e.maxhp * 0.25) wardenArmOff(e, sd);
  if ((e.arms.L && e.arms.R) && hf < 0.66) wardenArmOff(e, more());
  if ((e.arms.L || e.arms.R) && hf < 0.33) { if (e.arms.L && e.arms.R) wardenArmOff(e, more()); wardenArmOff(e, more()); }
  const nOff = (e.arms.L ? 0 : 1) + (e.arms.R ? 0 : 1);
  e.act = 1 + nOff;
  if (!e.elite) { e.stage = e.act; e.stages = 3; }   // sentinel only: phase diamonds beside its name, like the Ossuary's
  if ((e.quiet -= dt) > 0 || e.tt < e.cyc0) return;
  if (e.em.sp === undefined) { e.em.sp = e.tt; e.em.sp2 = e.tt + 0.09; }   // the spirals' clocks start now (bioEvery would catch up from 0)
  const eye = bioAt(e, 'bio_r1', ...WD_EYE), c = e.tt - e.cyc0;
  if (e.act === 1) {   // 3.2 s: left darts, eye lane, right darts, eye ring
    const q = c % 3.2, n = Math.floor(c / 3.2);
    const once = (id, at, fn) => { if (q >= at && e.em[id] !== n) { e.em[id] = n; fn(); } };
    const darts = (sd) => () => { const [bx, by] = bioAt(e, 'bio_r1', ...WD_MUZ[sd]); for (let k = 0; k < 5; k++) later(k * 0.07, () => { if (!e.dead && thornsOn()) eshotX(bx, by, aim(bx, by), 150, null, true); }); };
    once('dl', 0, darts('L'));
    once('ln', 0.8, () => bioLane(e, () => bioAt(e, 'bio_r1', ...WD_EYE), 7, 118));
    once('dr', 1.6, darts('R'));
    // Dec 16 HELD BREATH (Pat: all of them): the eye bloom brakes to a hang — a telegraph rest you can
    // read — then every seed re-aims at Wren at once. Standing still through the rest is exactly what it
    // punishes; move during the hang and the volley crosses where you were.
    once('rg', 2.4, () => stopAim(eye[0], eye[1], 14, 104, Math.PI / 2 + (n % 2) * 0.22, 0.95, 132));
  } else if (e.act === 2) {   // 3.4 s: eye spiral (turning the other way each time), the arm left's fan, the stump's ring
    const keep = e.arms.L ? 'L' : 'R', gone = keep === 'L' ? 'R' : 'L';
    const q = c % 3.4, n = Math.floor(c / 3.4), dir = n % 2 ? -1 : 1;
    if (q < 2.0) bioEvery(e, 'sp', 0.14, 0, () => { e.spin = (e.spin || 0) + 0.24 * dir; for (let a = 0; a < 3; a++) eshotX(eye[0], eye[1], a * TAU / 3 + e.spin, 88, { look: 1 }); });
    else e.em.sp = e.tt;
    if (q >= 2.3 && e.fanN !== n) { e.fanN = n; const [bx, by] = bioAt(e, 'bio_r1', ...WD_MUZ[keep]), a0 = aim(bx, by); for (let j = -4; j <= 4; j++) eshotX(bx, by, a0 + j * 0.14, 96, { look: 1 }); }
    if (q >= 2.9 && e.bleedN !== n) { e.bleedN = n; const [bx, by] = bioAt(e, 'bio_r1', ...WD_STUMP[gone]); for (let k = 0; k < 10; k++) eshotX(bx, by, Math.PI / 2 + k * TAU / 10, 58, { look: 0 }); }
  } else {   // 3.2 s: two spirals woven the opposite ways (rice out fast, seeds slow), then dart pairs from both stumps
    const q = c % 3.2, n = Math.floor(c / 3.2);
    if (q < 2.0) {
      bioEvery(e, 'sp', 0.18, 0, () => { e.spin = (e.spin || 0) + 0.3; for (let a = 0; a < 3; a++) eshotX(eye[0], eye[1], a * TAU / 3 + e.spin, 92, { look: 1 }); });
      bioEvery(e, 'sp2', 0.36, 0.09, () => { e.spin2 = (e.spin2 || 0) - 0.38; for (let a = 0; a < 2; a++) eshotX(eye[0], eye[1], a * Math.PI + e.spin2, 66, { look: 0 }); });
    } else { e.em.sp = e.em.sp2 = e.tt; }
    if (q >= 2.4 && e.dartN !== n && thornsOn()) { e.dartN = n; for (const sd of ['L', 'R']) { const [bx, by] = bioAt(e, 'bio_r1', ...WD_STUMP[sd]); for (let k = 0; k < 2; k++) later(k * 0.1, () => { if (!e.dead) eshotX(bx, by, aim(bx, by), 160, null, true); }); } }
  }
}
function wardenSeams(e) {
  const hf = e.dying ? 0 : e.hp / e.maxhp, [x0, y0] = bioAt(e, 'bio_r1', 0, 0), X = Math.round(x0), Y = Math.round(y0);
  for (const [at, pts] of WD_SEAMS) {
    if (hf >= at) continue;
    const k = Math.min(1, (at - hf) / 0.12), pulse = 0.75 + 0.25 * Math.sin(t * 6 + pts[0][0]);
    ctx.save(); ctx.fillStyle = '#1a0406'; ctx.globalAlpha = 0.8 * k;   // the groove
    for (let i = 1; i < pts.length; i++) pxLine(X + pts[i - 1][0], Y + pts[i - 1][1], X + pts[i][0], Y + pts[i][1], 2);
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffd98a'; ctx.globalAlpha = 0.6 * k * pulse;   // the hot thread in it
    for (let i = 1; i < pts.length; i++) pxLine(X + pts[i - 1][0], Y + pts[i - 1][1], X + pts[i][0], Y + pts[i][1], 1);
    ctx.restore();
    for (const [u, v] of pts) glowDot(X + u + 0.5, Y + v + 0.5, 7, 'rgba(255,150,50,' + (0.45 * k * pulse).toFixed(3) + ')');
  }
}
function wardenDraw(e) {
  const [gx, gy] = bioAt(e, 'bio_r1', 87, 30);   // the engine wash behind its crest (flares as it withdraws)
  glowDot(gx, gy, (e.leaving ? 34 : 22) + 3 * Math.sin(t * 9), 'rgba(255,170,80,' + (e.leaving ? 0.55 : 0.35) + ')');
  const k = 'bio_r1_k' + (3 + (e.bk || 0)), [x0, y0] = bioAt(e, 'bio_r1', 0, 0), cut = ['L', 'R'].filter(sd => !e.arms[sd]);
  if (cut.length) {   // a torn-off arm is clipped out of the sprite (one pixel size: no cut art needed)
    ctx.save(); ctx.beginPath(); ctx.rect(x0 - 40, y0 - 40, 260, 320);
    for (const sd of cut) { const [ax, ay, aw, ah] = WD_ARM[sd]; ctx.rect(Math.round(x0) + ax, Math.round(y0) + ay, aw, ah); }
    ctx.clip('evenodd');
  }
  spr(k, e.x, e.y, 1, 0); sprGlow(k + '_glow', e.x, e.y, 1, 0, 0.8 + 0.5 * Math.sin(e.t * 4));
  if (cut.length) ctx.restore();
  if (!e.dying) for (const f of e.falls) {   // the falling arm: the same pixels, moved whole (no rotation), fading
    const [ax, ay, aw, ah] = WD_ARM[f.sd], dx = Math.round(f.dx), dy = Math.round(f.dy);
    ctx.save(); ctx.beginPath(); ctx.rect(Math.round(x0) + ax + dx, Math.round(y0) + ay + dy, aw, ah); ctx.clip();
    ctx.globalAlpha = Math.min(1, (1.6 - f.t) * 1.5); spr(f.k, e.x + dx, e.y + dy, 1, 0); ctx.restore();
  }
  if (e.arms) wardenSeams(e);   // dying, every seam burns
  for (const sd of cut) { const [sx, sy] = bioAt(e, 'bio_r1', ...WD_STUMP[sd]); glowDot(sx, sy + 2, 12 + 3 * Math.sin(t * 13 + sx), 'rgba(255,140,40,0.6)'); glowDot(sx, sy + 2, 4, 'rgba(255,225,170,0.8)'); }
  const [ex, ey] = bioAt(e, 'bio_r1', ...WD_EYE);
  if (e.act >= 2 || e.flare > 0) glowDot(ex, ey, 14 + 3 * Math.sin(t * 14) + 40 * (e.flare || 0), 'rgba(255,154,42,' + (0.55 + 0.4 * Math.min(1, (e.flare || 0) * 2)).toFixed(3) + ')');
}
// the kill: a fast-kill bonus, bone flung out in a burst, a ring of light. Dec 16 (Pat): no white flash and
// no bullet cancel for the wave Warden, it dies like the heavy it is.
function wardenKill(e) {
  const left = Math.max(0, e.life - e.t), bonus = Math.round(left) * 1000;
  if (bonus > 0) { const paid = paidPts(bonus); addScore(bonus); later(0.6, () => popup(e.x, e.y + 40, 'FAST KILL +' + paid, '#ffcf8a', 14)); }   // Dec 15: paid figure, captured when paid
  parts.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.6, max: 0.6, size: 220, kind: 'ring', color: '#ffb347' });
  for (let i = 0; i < 60; i++) { const a = rand(0, TAU), sp = rand(160, 460), life = rand(0.5, 1.1);
    parts.push({ x: e.x + Math.cos(a) * 20, y: e.y + Math.sin(a) * 30, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + 40, life, max: life, size: Math.random() < 0.35 ? 2 : 1, kind: 'chip', color: BONE_CHIP[(Math.random() * BONE_CHIP.length) | 0] }); }
  for (const sd of ['L', 'R']) if (e.arms[sd]) { const [x, y] = bioAt(e, 'bio_r1', ...WD_MUZ[sd]); later(0.15, () => explode(x, y - 30, 1.6)); }
  if (!e.elite) shake = Math.max(shake, 0.8);   // sentinel death only; wave elite never shakes (Pat Dec 14)
}

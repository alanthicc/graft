// ---------- Dec 4: the gauntlets (Pat: fill the thin stretches with dazzling, harder patterns) ----------
// A bot pass over every stage found stretches where almost nothing was on screen. Each now holds one crafted
// set piece built on that stage's own new threat, so each stage still teaches one thing and then tests it hard:
//  Stage 1 the red darts (BRIAR WHEEL), Stage 2 the lasers (SHEDDING SCISSORS, CROSSHAIR), Stage 3 the flares
//  (BURN SCAR), Stage 4 the flukes and the heartbeat (VALVE GATES, BRAID, PULSE TIDE), and Stage 5 all of them at once
//  (SKY ROSE, TWIN SPIRES, CONFLUENCE).
// Every set piece comes from one emitter that flies in, hangs armoured while its pattern plays (so the pattern is
// always seen through, like the root pods), opens to your guns for its last moment, then leaves. Nothing aims at
// random: each figure either opens a gap on you or turns a set step, so it can be learned.
const GPOD = {
  sower: { type: 'sower', hp: 40, boxes: [[0, 1, 10], [0, -14, 14], [0, -29, 12]], draw: e => drawSower(e) },
  lancer: { type: 'lancer', hp: 30, boxes: [[0, 0, 11]], draw: e => drawLancer(e) },
  clot: { type: 'clot', hp: 44, sz: 2, big: true, boxes: [[0, 0, 15]], draw: e => drawClot(e) },
  prism: { type: 'prism', hp: 36, boxes: [[0, 0, 12]], draw: e => drawPrism(e) },
  seer: { type: 'seer', hp: 46, boxes: [[0, 0, 14]], draw: e => drawSeer(e) },
};
function gPod(kind, x, ty, fire, o) {
  o = o || {};
  const L = GPOD[kind];
  return spawn({ type: L.type, x, x0: x, y: -40, ty, hp: o.hp || L.hp, score: o.score || 1500, life: o.life || 7, sz: L.sz, big: L.big, spin: 0, open: 0, sides: 5,
    sap: !!o.sap, gauntlet: true, boxes: L.boxes.map(b => b.slice()),
    update(e, dt) {
      e.t += dt; e.spin += dt * 0.6;
      if (e.t < e.life) { e.y += (e.ty - e.y) * Math.min(1, dt * 1.8); e.open = Math.min(1, e.open + dt * 0.8); if (o.sway) e.x = e.x0 + Math.sin(e.t * 0.5) * o.sway; }
      else { e.y -= 90 * dt; e.open = Math.max(0, e.open - dt * 2); if (e.y < -60) e.gone = true; return; }
      // armoured while it plays, open to your guns as it finishes
      e.dmgK = e.t < e.life - 1.4 ? 0.2 : 1;
      e.charge = Math.max(0, (e.charge || 0) - dt);
      if (e.t > (o.in ?? 1.1) && e.t < e.life - 0.3) { e.ft = (e.ft || 0) + dt; fire(e, dt); }
    },
    draw: L.draw });
}
// once every per seconds of a pattern's clock (the first after `first` seconds): how many times it has fired so far,
// or 0 between
function gTick(e, k, per, dt, first) {
  if ((e[k] = (e[k] ?? (first || 0)) - dt) > 0) return 0;
  e[k] += per; return (e[k + 'n'] = (e[k + 'n'] || 0) + 1);
}
// a fluke pair swimming in off both walls at height y and curling in toward the middle (Stage 4's slowing shot)
function gFlukes(y, spd) {
  vineShot(-8, y, 0.3, spd || 74, { av: 0.34, avT: 2.8, skin: 'fluke' });
  vineShot(W + 8, y, Math.PI - 0.3, spd || 74, { av: -0.34, avT: 2.8, skin: 'fluke' });
}

// ---------- Stage 1: BRIAR WHEEL ----------
// A seed drill hangs at the top and turns a pinwheel: three pink arms coiling one way, three red arms coiling the
// other, slower, so the two cross into a turning lattice of diamonds you weave through, grafting the pink. Every
// two seconds it snaps a pair of red darts that pass just either side of you, so you can't sit still in a diamond.
function briarWheel(x) {
  return gPod('sower', x, 105, (e, dt) => {
    if (gTick(e, 'pa', 0.12, dt)) { e.pr = (e.pr || 0) + 0.17; for (let k = 0; k < 3; k++) eshotX(e.x, e.y + 8, e.pr + k * TAU / 3, 96, { look: 0 }); }
    if (gTick(e, 'ra', 0.24, dt, 0.12)) { e.rr = (e.rr ?? 0.5) - 0.27; for (let k = 0; k < 3; k++) eshotX(e.x, e.y + 8, e.rr + k * TAU / 3, 82, null, thornsOn()); }
    if (gTick(e, 'sc', 2, dt, 1.4) && thornsOn()) {
      sfx.needlerFire && sfx.needlerFire(e.x);
      for (const s of [-1, 1]) { const sx = e.x + s * 26, sy = e.y + 12; rod(sx, sy, Math.atan2(player.y + 20 - sy, player.x + s * 30 - sx), 6, 160, 250, true); }
    }
  }, { life: 7.5 });
}

// ---------- Stage 2: SHEDDING SCISSORS ----------
// Three spinnerets in a row. The outer two close a pair of beams on you from both sides, stopping just either side
// of where you were, and each beam sheds a comb of seeds off its back as it sweeps. While the scissors hold you in
// the gap, the middle one pours a zigzag bolt down it at you, so you weave inside a lane you can't leave.
function shedScissors() {
  const pair = [];
  for (const s of [-1, 1]) pair.push(gPod('lancer', 180 + s * 122, 80, (e, dt) => {
    if (!gTick(e, 'bm', 3.4, dt, 0.2)) return;
    const c = aim(e.x, e.y + 10); e.charge = 1;
    laser(e, { oy: 10, a: c + s * 0.95, av: -s * 0.8, warn: 1, burn: 1.4, stopA: c + s * 0.12, gap: 0.05, shed: 0.14, step: 46, quiet: s > 0 });
  }, { life: 7.6 }));
  gPod('lancer', 180, 58, (e, dt) => {
    // the bolt pours while the scissors hold: from the moment they lock until they let go
    const u = (e.ft + 3.2) % 3.4;
    if (u > 1.0 && u < 2.5 && gTick(e, 'zz', 0.14, dt)) { e.charge = 1; zigzag(e.x, e.y + 8, aim(e.x, e.y + 8), 118, 0.5, 0.4); }
    // and between the closes, petals that peel apart and curl back in, so the lane is never empty
    if ((u < 0.8 || u > 2.7) && gTick(e, 'pt', 0.55, dt)) petals(e.x, e.y + 6, 7, 92, (e.ptn || 0) * 0.31);
  }, { life: 7.6, in: 1.3 });
  return pair;
}

// ---------- Stage 2: CROSSHAIR ----------
// A spinneret hangs low and turns a cross of four beams round itself, slowly, with its open quarter on you, while it
// breathes out lattice rings of seeds that cross through every quarter. You ride your quarter round as the cross
// turns and thread the lattice inside it; every third ring is red.
function crosshair(x) {
  return gPod('lancer', x, 150, (e, dt) => {
    const n = gTick(e, 'sp', 4.8, dt, 0.1);
    if (n) { e.charge = 1; laserSpokes(e, 4, { av: (n % 2 ? 1 : -1) * 0.26, burn: 3.0, warn: 1.2, w: 3 }); }
    const r = gTick(e, 'lt', 0.5, dt, 0.6);
    if (r) lattice(e.x, e.y, 18, 84, r * 0.29, (r % 2 ? 0.45 : -0.45), r % 3 === 0 && thornsOn());
  }, { life: 7.5, hp: 40 });
}

// ---------- Stage 3: BURN SCAR ----------
// The corona rains four unbroken columns of seeds down the screen, too close-set to cross. Flares sweep bands across
// it, and a flare burns away every seed in its band, so each one leaves a scar in every column that falls on down
// toward you: stay out of the band while it burns, then slip across a column through the scar as it passes. A
// gold spinneret at the top throws red darts at you to keep you moving.
function burnScar() {
  const cols = [72, 144, 216, 288];
  gPod('lancer', 180, 64, (e, dt) => {
    if (e.ft < 6.6 && gTick(e, 'rn', 0.15, dt)) for (const x of cols) eshotX(x, -6, Math.PI / 2, 118, { look: 0 });
    if (gTick(e, 'dt', 1.3, dt, 2.2)) { e.charge = 1; rod(e.x, e.y + 8, aim(e.x, e.y + 8), 3, 150, 190, true); }
    const f = gTick(e, 'fl', 1.9, dt, 1.6);
    if (f && f <= 3) flare([430, 300, 500][f - 1], { dir: f % 2 ? 1 : -1, quiet: f > 1 });
  }, { life: 8.4, sap: true, hp: 36 });
}

// ---------- Stage 4: VALVE GATES ----------
// The valve above slams on the beat: a wall of seeds across the whole vessel lurches down on every fourth beat,
// each with one door, marked by red posts, on a set path that zigzags across the vessel. Flukes swim in off the
// walls between the gates to slow you, so you shake them off (release your shell) or miss the next door.
function valveGates() {
  return gPod('clot', 180, 96, (e, dt) => {
    if (onBeat(e, 4)) {
      // the doors walk a set path, never more than a short dash from the last, pink and bone by turns
      const m = (e.gs = (e.gs || 0) + 1), gx = [90, 230, 140, 270, 180, 80, 200, 120][m % 8], k = s4k();
      sfx.bloom && sfx.bloom();
      for (let x = 12; x <= W - 12; x += 17) {
        const d = Math.abs(x - gx); if (d < 26) continue;
        s4seed(x, -8, Math.PI / 2, 60, m % 2 ? '' : S4_BONE, { pulse: 112 * k }, d < 43 && thornsOn());
      }
    }
    // half way between gates the clot itself throws a slow ring of bone seeds with its gap on you
    if (e.beatN % 4 === 2 && e.rb !== e.beatN) { e.rb = e.beatN; const n = 16, off = gapOn(e.x, e.y, n), k = s4k(); for (let i = 1; i < n; i++) s4seed(e.x, e.y + 8, off + i * TAU / n, 60, S4_BONE, { pulse: 100 * k }); }
    const f = gTick(e, 'fk', 1.8, dt, 1.2);
    if (f) gFlukes(150 + (f % 3) * 46, 70);
  }, { life: 9, hp: 44 });
}

// ---------- Stage 4: PULSE TIDE ----------
// A great clot hangs mid-vessel and beats out rings of seeds that lurch on the lub and the dub and hang between,
// each with a door toward you that swings a step each time, pink then bone; every other ring is chased by a ring of
// red thorns a half beat behind, offset to close the last door. Flukes curl in off both walls in pairs.
function pulseTide(x) {
  return gPod('clot', x, 120, (e, dt) => {
    if (onBeat(e, 2)) {
      const m = (e.m = (e.m || 0) + 1), n = 22, c = aim(e.x, e.y) + [0, 0.18, 0.36, 0.18, 0, -0.18, -0.36, -0.18][m % 8], k = s4k();
      for (let i = 0; i < n; i++) {
        const a = c + (i + 0.5) * TAU / n, dd = Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c)));
        if (dd < 0.3) continue;
        s4seed(e.x, e.y + 6, a, 70, m % 2 ? '' : S4_BONE, { pulse: 130 * k });
      }
      if (m % 2 === 0 && thornsOn()) later(BEAT * 0.5, () => {
        if (e.dead || e.gone) return;
        for (let i = 0; i < 12; i++) s4seed(e.x, e.y + 6, c + 0.2 + i * TAU / 12, 64, '', { pulse: 118 * k }, true);
      });
    }
    const f = gTick(e, 'fk', 2.2, dt, 1.6);
    if (f) gFlukes(110 + (f % 2) * 70, 72);
  }, { life: 9, hp: 48 });
}

// ---------- Stage 4: BRAID ----------
// Two clots hang over the vessel and each pays out a pair of seed strands that swing against each other as they
// fall, one pink and one bone, so each clot trails a braided rope down the screen with a clear lane between and
// either side, the ropes swaying together. On every other heartbeat one clot by turns beats out a bone ring with its door toward you, which you
// meet where it crosses a rope; flukes curl in off both walls to slow you on the way through.
function braid() {
  const rope = (x) => gPod('clot', x, 92, (e, dt) => {
    if (gTick(e, 'rp', 0.14, dt)) {
      eshotX(e.x, e.y + 10, Math.PI / 2, 100, { wv: 3, wf: 2.4, look: 0 });
      s4seed(e.x, e.y + 10, Math.PI / 2, 100, S4_BONE, { wv: -3, wf: 2.4 });
    }
    if (onBeat(e, 2) && (e.beatN / 2) % 2 === (x < W / 2 ? 0 : 1)) {
      const n = 14, off = gapOn(e.x, e.y, n), k = s4k();
      for (let i = 1; i < n; i++) s4seed(e.x, e.y + 8, off + i * TAU / n, 62, S4_BONE, { pulse: 104 * k });
    }
    if (x < W / 2) { const f = gTick(e, 'fk', 2.4, dt, 1.6); if (f) gFlukes(170 + (f % 3) * 44, 70); }
  }, { life: 8, hp: 40, sway: 30 });
  rope(96); rope(264);
}

// ---------- Stage 5: TWIN SPIRES ----------
// Two prisms throw corkscrews: two strands twisting round one line, pink round red, whose line swings slowly across
// the screen and back, so the pair draw two writhing vines that cross and part. Every two seconds each throws a
// ring of seeds with its gap on you.
function twinSpires() {
  for (const s of [-1, 1]) gPod('prism', 180 + s * 92, 108, (e, dt) => {
    if (gTick(e, 'cs', 0.16, dt)) {
      const a = Math.PI / 2 - s * 0.35 + Math.sin(e.ft * 0.9) * 0.62 * s, sp = 118 * MODE.bspd * heatSpd();
      for (const ph of [0, Math.PI]) {
        const red = ph > 0 && thornsOn(), b = eshotX(e.x, e.y + 6, a, 0, red ? { hx: { ox: e.x, oy: e.y + 6, a, d: 0, sp, ph } } : { look: 0, hx: { ox: e.x, oy: e.y + 6, a, d: 0, sp, ph } }, red);
        if (b) b.mv = true;
      }
    }
    if (gTick(e, 'rg', 2, dt, 1 + (s > 0 ? 1 : 0))) { const n = 14, off = gapOn(e.x, e.y, n); for (let i = 1; i < n; i++) eshotX(e.x, e.y, off + i * TAU / n, 82); }
  }, { life: 6, hp: 36 });
}

// ---------- Stage 5: CONFLUENCE ----------
// Every stage's trick from one seer: a wheel of three beams turning slowly (the lasers), thorn-tipped stars that
// spin as they grow (the red darts), flukes curling in off the walls (the slowing shots), and one flare across the
// middle of it all (the corona). The finale before the finale.
function confluence(x) {
  return gPod('seer', x, 128, (e, dt) => {
    const n = gTick(e, 'sp', 5, dt, 0.2);
    if (n) laserSpokes(e, 3, { av: (n % 2 ? 1 : -1) * 0.3, burn: 2.6, warn: 1.2, w: 3, col: '#a98bff' });
    const s = gTick(e, 'st', 1.2, dt, 0.8);
    if (s) starRing(e.x, e.y, 5, 6, 86, aim(e.x, e.y) + Math.PI / 5 + s * 0.37, 0.5, { av: s % 2 ? 0.45 : -0.45, avT: 1.6 }, atCorner(6, true));
    const f = gTick(e, 'fk', 1.6, dt, 1.4);
    if (f) gFlukes(150 + (f % 3) * 40, 74);
    if (gTick(e, 'fl', 99, dt, 4.6) === 1) flare(clamp(player.y - 40, 300, 560), { quiet: true, warn: 1.5 });
  }, { life: 8.4, hp: 50 });
}

// ---------- Stage 5: SKY ROSE ----------
// A seer opens a rose of seeds every second, each petal tipped with red thorns and each rose turned a step on from
// the last, so the petals stack into a slowly wheeling flower you graft between. Twice a solar flare burns a band
// straight across it, cutting the falling petals into clean stripes for a moment; flukes swim in from the walls.
function skyRose(x) {
  return gPod('seer', x, 112, (e, dt) => {
    const r = gTick(e, 'rs', 1.0, dt, 0.2);
    if (r) { e.charge = 0.5; roseThorn(e.x, e.y + 6, 5, 40, 90, r * 0.31 + Math.PI / 2); }
    const f = gTick(e, 'fk', 2.0, dt, 1.2);
    if (f) gFlukes(160 + (f % 3) * 42, 76);
    const b = gTick(e, 'fl', 2.6, dt, 2.2);
    if (b && b <= 2) flare(b === 1 ? 300 : 470, { quiet: b > 1, warn: 1.4 });
  }, { life: 7.5, hp: 50 });
}

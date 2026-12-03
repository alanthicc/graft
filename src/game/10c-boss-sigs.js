// ---------- v35: every boss has its own figures ----------
// No two fights share a pattern. Each boss below owns a small set of figures that only it fires, drawn from what
// it is: the Gate blooms, the Spindle spins and sparks, the Matriarch spits and broods, the Loom weaves light, the
// Corona radiates, the Choir sings in waves, the First Graft mirrors you, the Tesseract folds polygons and boxes of
// light, and the Root branches. (The Warden's guns are in 10b-warship.js.) Every figure still leaves a way through:
// a gap turned toward you, a lane, a cell, or a beat of rest.

// ===== the Pollen Gate: blooms, coils, pinwheels, seed drops =====
// a rose: n shots whose speeds trace |cos(k*theta)|, so the volley opens as a k- or 2k-petalled flower
function gateRose(x, y, k, n, spd, rot) { for (let i = 0; i < n; i++) { const a = rot + i * TAU / n; eshotX(x, y, a, spd * (0.42 + 0.58 * Math.abs(Math.cos(k * (a - rot) / 2)))); } }
// a pinwheel: each of the eight iris blades throws a shot along the way the iris turns (a blade at rotation r
// points along r + 90 degrees, so that is where its mid-point is)
function gatePinwheel(e, dir) { const k = ENEMY_S * BOSS_S; for (let i = 0; i < 8; i++) { const a = e.spin + i * TAU / 8 + Math.PI / 2, x = e.x + Math.cos(a) * 30 * k, y = e.y + Math.sin(a) * 30 * k; if (y > e.y - 10) eshotX(x, y, a + dir * 1.25, 115); } }
// a seed drop: a teardrop of five falling together, a fast tip and a slow wide tail
function gateDrop(x, y, a) { eshotX(x, y, a, 150); for (const s of [-1, 1]) { eshotX(x, y, a + s * 0.05, 128); eshotX(x, y, a + s * 0.09, 108); } }

// ===== the Spindle: spinning triangles, lightning from the tips, a sprinkler =====
function spindleTri(x, y, rot, spd, av) { shapeShot(x, y, polyPts(3, 5, rot), spd, { av, avT: 2.4 }); }
function spindleBolt(x, y, a) { zigzag(x, y, a, 120, 0.5, 0.28); }

// ===== the Hive Matriarch: pincers, eggs, a double helix, acid mortars =====
// pincers: two arms of six closing on you from either side of the claw's aim, so the space between them shrinks
function matPincer(x, y) { const c = aim(x, y); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) eshotX(x, y, c + s * 0.62, 100 + i * 14, { av: -s * 0.55, avT: 1.15 }); }
// an egg: a wobbling pod that sinks, then hatches into three fast shots aimed at you
function matEgg(x, y, a) {
  const b = eshotX(x, y, a, 70, { wv: 1.4, wf: 5, acc: -20, minS: 30, pop: 1.5, onPop: (s) => { const c = aim(s.x, s.y); for (const k of [-0.12, 0, 0.12]) eshot(s.x, s.y, c + k, 185); spark(s.x, s.y, 3, '#ff9cc8', 50); } });
  if (b) { b.look = 2; b.r = 5; }
}
// a double helix: two streams leaving the maw on one heading, weaving round each other in opposite phase
function matHelix(x, y, a) { eshotX(x, y, a, 104, { wv: 3, wf: 6.5 }); eshotX(x, y, a, 104, { wv: -3, wf: 6.5 }); }
// acid mortars: clots thrown up and out that arc over and rain down around you
function matMortar(x, y, n) { const s = player.x < x ? -1 : 1; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + s * (0.25 + i * 0.16), b = eshotX(x, y, a, 165 + i * 8, { gy: 175, maxS: 230 }); if (b) { b.look = 2; b.r = 5; } } }

// v50, the web: spokes of acid rice reach down and out of her maw, then three threads of bone-white silk follow at
// the pace of the spokes, so a spider's web opens over the screen. Each thread has a hole near you, and the holes
// step sideways from thread to thread: a path to weave through, not a wall.
function matWeb(x, y) {
  const N = 9, a0 = Math.PI * 0.12, a1 = Math.PI * 0.88, step = (a1 - a0) / (N - 1);
  for (let i = 0; i < N; i++) rod(x, y, a0 + i * step, 6, 46, 150, false, { look: 1 });
  const M = (N - 1) * 2 + 1, hc = Math.round((clamp(aim(x, y), a0, a1) - a0) / (step / 2)), dir = Math.random() < 0.5 ? -1 : 1;
  for (let r = 0; r < 3; r++) later(0.3 + r * 0.5, () => {
    const h = hc + dir * (r - 1) * 3;
    for (let j = 0; j < M; j++) if (Math.abs(j - h) > 1) eshotX(x, y, a0 + j * step / 2, 64, { tint: 'bn' });
  });
}
// v50, the stampede: in her rage a middle leg slams down and its claw throws a crescent of needles at you, bowed
// toward you, the other leg a beat later from the other side
function matSlam(x, y) {
  const c = aim(x, y);
  for (let k = -4; k <= 4; k++) eshotX(x, y, c + k * 0.12, 150 - Math.abs(k) * 10, { look: 5, tint: '' });
  spark(x, y, 8, '#e4d0e4', 90); shake = Math.max(shake, 0.12);
}
// v50, the hatching: an egg on the rim of the sac behind her bursts and lets go a ring of bone seeds with its gap toward you
function matHatch(x, y) {
  const off = gapOn(x, y, 8);
  for (let i = 1; i < 8; i++) eshotX(x, y, off + i * TAU / 8, 66, { tint: 'bn' });
  spark(x, y, 9, '#ecdcae', 70);
  parts.push({ x, y, vx: 0, vy: 0, life: 0.18, max: 0.18, size: 9, kind: 'muzzle', color: '#fff6e0' });
}

// ===== the Loom: threads, weft shuttles, grids of light =====
// a weft: a slanted thread of eight shots sliding sideways across the screen
function loomWeft(x, y, dir) { for (let i = 0; i < 8; i++) eshotX(x, y, (dir > 0 ? 0 : Math.PI) + dir * 0.32, 60 + i * 20); }
// a grid: vertical warp beams from the top and horizontal weft beams from the side, with you in the middle of a cell
function loomGrid(cell, half) {
  const ox = ((player.x % cell) + cell) % cell, oy = ((player.y % cell) + cell) % cell;
  const x0 = player.x - ox + cell / 2 + (half ? cell / 2 : 0), y0 = player.y - oy + cell / 2 + (half ? cell / 2 : 0);
  // beams sit on cell borders, half a cell from you, so standing still is safe and drifting is not
  let q = 0;
  for (let x = x0 - cell * 5; x < W + cell; x += cell) if (x > 6 && x < W - 6 && Math.abs(x - player.x) > cell * 0.35) laser({ x, y: -12 }, { a: Math.PI / 2, warn: 1.3, burn: 0.9, w: 2.5, col: '#ffb347', quiet: q++ > 0 });
  for (let y = y0 - cell * 6; y < H + cell; y += cell) if (y > 240 && y < H - 6 && Math.abs(y - player.y) > cell * 0.35) laser({ x: -12, y }, { a: 0, warn: 1.3, burn: 0.9, w: 2.5, col: '#ffb347', quiet: true });
}
// v55: the lighthouse wake: five seeds laid along a thread, a little behind it, that hang and then fall away
function loomWake(e, i, n) {
  const [x, y, a] = loomTip(e, i), lag = a - 0.12 * Math.sign(e.spinV || 1), k = MODE.bspd * heatSpd(), tint = n % 2 ? 'py' : '';
  for (let j = 0; j < 6; j++) {
    const d = 80 + j * 55, px = x + Math.cos(lag) * d, py = y + Math.sin(lag) * d;
    if (px < -6 || px > W + 6 || py < -6 || py > H + 6) continue;
    // each laid line is one colour, gold and pink in turn, so the wake reads as banded spiral arms
    eshotX(px, py, lag, 0, { look: 0, tint, goT: 1.5, goA: Math.PI / 2, goAcc: 60 * k, goMax: 70 * k });
  }
}
// v55: the warp step: a grid of beams round you, or (given the first grid's anchor) the same grid half a cell over
// both ways, so its crossings land where you stood; the way out is one diagonal step once the first grid goes dark
function loomWarp(cell, an) {
  const sh = !!an; an = an || { x: player.x, y: player.y };
  const off = sh ? 0 : cell / 2; let q = 0;
  for (let x = an.x + off - cell * 5; x < W + cell; x += cell) if (x > 6 && x < W - 6) laser({ x, y: -12 }, { a: Math.PI / 2, warn: 1.3, burn: 0.9, w: 2.5, col: '#ffb347', quiet: q++ > 0 });
  for (let y = an.y + off - cell * 6; y < H + cell; y += cell) if (y > 240 && y < H - 6) laser({ x: -12, y }, { a: 0, warn: 1.3, burn: 0.9, w: 2.5, col: '#ffb347', quiet: true });
  return an;
}
// a diamond lattice: beams falling at 45 degrees both ways from the top edge, crossing into diamonds
// Dec 2 (Pat): the lattice fills the whole screen, bottom corners too. A down-right beam reaches the bottom H + 30
// to the right of where it starts, so those start as far left as -(H + 30); the down-left ones as far right as W + H + 30.
function loomDiamonds(step, off) {
  let q = 0; const L = (H + 30) * Math.SQRT2, k0 = Math.floor((-(H + 30) - off) / step), k1 = Math.ceil((W + H + 30 - off) / step);
  for (let k = k0; k <= k1; k++) {
    const x = off + k * step;
    if (x <= W + 4) laser({ x, y: -12 }, { a: Math.PI / 4, warn: 1.3, burn: 0.8, w: 2.5, len: L, col: '#ffb347', quiet: q++ > 0 });
    if (x >= -4) laser({ x, y: -12 }, { a: Math.PI * 3 / 4, warn: 1.3, burn: 0.8, w: 2.5, len: L, col: '#ffb347', quiet: q++ > 0 });
  }
}

// ===== the Corona: sun spokes, star shells, prominence loops =====
// spokes: n rods of three flying straight out, a sunburst; each volley turned half a spoke from the last
function corSpokes(x, y, n, rot) { for (let i = 0; i < n; i++) { const a = rot + i * TAU / n; for (let j = 0; j < 3; j++) eshotX(x, y, a, 80 + j * 22); } }
// a star shell: two stars fired together, an outer one and a faster one turned between its points
function corStarShell(x, y, rot) { starRing(x, y, 5, 3, 80, rot, 0.5); starRing(x, y, 5, 2, 112, rot + Math.PI / 5, 0.55); }
// prominences: pairs that leave together and curl apart into loops that fall back past the sun
function corProminence(x, y, a) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) eshotX(x, y, a, 120 - i * 9, { av: s * 1.7, avT: 1.25 }); }

// ===== the Choir: sine walls, echo rings, chord arcs, the wave ring =====
// a sine wall: a row that falls as one rippling line, each shot weaving a step behind its neighbour
function choirWall(x, y, half, n) { for (let i = 0; i < n; i++) { const u = i / (n - 1), xx = x - half + u * half * 2; eshotX(xx, y, Math.PI / 2, 78, { wv: 1.6, wf: 3.2, age: u * 1.9 }); } }
// an echo: the same ring twice, the second faster, all with one gap facing you
function choirEcho(x, y, n) { const off = gapOn(x, y, n); for (let j = 0; j < 2; j++) later(j * 0.3, () => { for (let i = 1; i < n; i++) eshotX(x, y, off + i * TAU / n, 70 + j * 24); }); }
// a chord: three arcs toward you, one on top of the other at three speeds
function choirChord(x, y) { const c = aim(x, y); for (let j = 0; j < 3; j++) for (let i = -2; i <= 2; i++) eshotX(x, y, c + i * 0.13, 82 + j * 18); }
// the wave ring: a ring whose speed ripples round it, so it opens as a wobbling, breathing circle
function choirWave(x, y, n, ph) { for (let i = 0; i < n; i++) { const a = ph + i * TAU / n; eshotX(x, y, a, 82 + 22 * Math.sin(a * 5 + ph * 3)); } }

// ===== the First Graft: mirror images =====
// crossed fans: each wing throws a fan across to the other side, so they cross in an X under the ship
function fgCross(x, y, span) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) eshotX(x + s * span, y, Math.PI / 2 - s * (0.28 + i * 0.1), 135); }
// mirrored spirals: two arms turning opposite ways, mirror images across the ship's axis
function fgMirrorSpiral(x, y, t, spd) { eshotX(x, y, Math.PI / 2 + Math.sin(t * 1.3) * 1.3, spd); eshotX(x, y, Math.PI / 2 - Math.sin(t * 1.3) * 1.3, spd); }
// mirror walls: rows slide in from both sides of the screen and meet, with a gap where you are
function fgWalls(y, n) {
  const gx = player.x;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const x0 = s < 0 ? -6 : W + 6, reach = Math.abs(gx - x0) - 30;
    for (let k = 0; k < 9; k++) {
      const d = 18 + k * 22; if (d > reach) break;
      const v = d * 0.9, yy = y + i * 20;
      eshotX(x0, yy, s < 0 ? 0 : Math.PI, v, { acc: -v * 0.45, minS: 0, pop: 2.5 + i * 0.12, onPop: (b) => eshotX(b.x, b.y, Math.PI / 2, 70, { acc: 40, maxS: 150 }) });
    }
  }
}
// scissors: two beams closing on you from either side and stopping short, a blade's width apart
function fgScissors(e, oy) { const c = aim(e.x, e.y + oy); for (const s of [-1, 1]) laser(e, { oy, a: c - s * 1.05, av: s * 0.75, warn: 1.1, burn: 1.3, w: 4, stopA: c, gap: 0.16, quiet: s > 0 }); }

// ===== the Tesseract: nested polygons, octagons, boxes of light =====
// nested: an octagon, a square and a triangle fired together, each slower than the one inside it
function tessNest(x, y, rot) { polyRing(x, y, 3, 3, 118, rot); polyRing(x, y, 4, 3, 96, rot + Math.PI / 4); polyRing(x, y, 8, 2, 74, rot + Math.PI / 8); }
// an octagon wheel: a spinning octagon of shots, turning while it flies
function tessOct(x, y, rot, av) { polyRing(x, y, 8, 2, 90, rot, { av, avT: 2 }); }
// a frame: four beams drawn round you as a box. Inside is safe; the box's walls are not.
function tessFrame(cx, cy, half) {
  const L = half * 2;
  laser({ x: cx - half, y: cy - half }, { a: 0, len: L, warn: 1.25, burn: 1.6, w: 3, col: '#a98bff' });
  laser({ x: cx + half, y: cy - half }, { a: Math.PI / 2, len: L, warn: 1.25, burn: 1.6, w: 3, col: '#a98bff', quiet: true });
  laser({ x: cx + half, y: cy + half }, { a: Math.PI, len: L, warn: 1.25, burn: 1.6, w: 3, col: '#a98bff', quiet: true });
  laser({ x: cx - half, y: cy + half }, { a: -Math.PI / 2, len: L, warn: 1.25, burn: 1.6, w: 3, col: '#a98bff', quiet: true });
}

// ===== the Root: branching seeds =====
// a branch: a seed that splits in two after a moment, and each half splits again, so a volley grows into a tree
function rootBranch(x, y, a, spd, depth) {
  const b = eshotX(x, y, a, spd, { pop: 0.62, onPop: (s) => { for (const k of [-1, 1]) { if (depth > 1) rootBranch(s.x, s.y, s.ang + k * 0.36, spd * 0.92, depth - 1); else eshotX(s.x, s.y, s.ang + k * 0.36, spd * 0.9); } } });
  if (b && depth > 1) b.look = 2;
}
// a root: a stream that bends down the screen as if it were growing toward the ground, forking as it goes
function rootRunner(x, y, a, dir) { for (let i = 0; i < 7; i++) later(i * 0.06, () => { if (bossRef && !bossRef.dead) eshotX(x, y, a, 120, { av: dir * 0.9, avT: 0.8 }); }); later(0.5, () => { if (bossRef && !bossRef.dead) rootBranch(x, y, a + dir * 0.4, 120, 2); }); }

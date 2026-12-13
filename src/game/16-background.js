// ---------- background: the opening sky ----------
// Stage 1 is the first hour of the assault, high above a sea of clouds at dawn. With the GPU on, the cloud
// sea is a shader (FS_SKY in 00b-post.js) and this file paints only what sits above it: the carrier you
// launch from, distant hive ships, falling wrecks, flak, seed rain and speed streaks. Without the GPU the
// same sky is painted here from cached cloud sprites.
function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; }
let launch = null;           // { t, fired } while the carrier launch plays at the start of a run
let skyMood = 0;             // 0 = dawn, 1 = the hive has arrived (alien red light)
let shX = 0, shY = 0;        // this frame's screen shake, shared with the GPU sky
const skyGL = () => !!(GL && GL.live && GL.sky);
const RUSH = Array.from({ length: 24 }, () => ({ x: rand(10, W - 10), y: rand(0, H), k: rand(1.6, 2.8) }));
// Stage 1 pixel sky (Dec 12, Pat's pick on the sky speed test, "New"): the sky runs 1.5x faster than the world,
// 30% darker, with more and longer speed lines
const SKY_SPD = 1.5, SKY_DARK = 0.3;
const RUSH1 = Array.from({ length: 31 }, () => ({ x: rand(10, W - 10), y: rand(0, H), k: rand(1.6, 2.8) }));
const RAIN = Array.from({ length: 28 }, () => ({ x: rand(-60, W), y: rand(0, H), k: rand(1.3, 2.1), len: rand(18, 46) }));
const HIVES = [{ x: 70, y: 0, s: 1.0 }, { x: 290, y: 700, s: 1.35 }, { x: 160, y: 1300, s: 0.8 }];
const WRECKS = [{ x: 250, y: 200, k: 0.62, dx: -18, s: 1.9, v: 0 }, { x: 60, y: 900, k: 0.55, dx: 24, s: 1.5, v: 1 }, { x: 300, y: 1250, k: 0.7, dx: -30, s: 2.4, v: 2 }, { x: 140, y: 560, k: 0.48, dx: 14, s: 1.2, v: 1 }];
// capital ships of your own fleet going down far below you: k is the parallax (slow, so they read as huge and far),
// yb is where on screen the hull snaps in two, r0 and tip set how it tilts as it falls, dir which way the halves turn
const CAPS = [{ x: 96, y: 0, k: 0.3, s: 1.15, yb: 260, r0: 0.18, tip: 0.55, dir: 1 },
  { x: 262, y: 820, k: 0.26, s: 1.35, yb: 120, r0: -0.22, tip: -0.5, dir: -1 },
  { x: 150, y: 1640, k: 0.34, s: 0.95, yb: 420, r0: 0.3, tip: 0.7, dir: 1 }];
const LO = Array.from({ length: 16 }, (_, i) => ({ x: rand(-40, W + 40), y: i * 76 + rand(0, 40), s: rand(1.1, 1.8), v: i % 6 }));
const HI = Array.from({ length: 9 }, (_, i) => ({ x: rand(-30, W + 30), y: i * 150 + rand(0, 60), s: rand(0.9, 1.4), v: (i + 3) % 6 }));
let cloudSprites = null;
// soft cloud puffs, lit from the upper left, drawn once into small canvases for the 2D fallback
function makeClouds() {
  cloudSprites = [];
  try {
    for (let v = 0; v < 6; v++) {
      const c = document.createElement('canvas'); c.width = 160; c.height = 110;
      const g = c.getContext && c.getContext('2d'); if (!g) { cloudSprites = []; return; }
      for (let i = 0; i < 16; i++) {
        const a = hash(v * 97 + i * 13) * TAU, r = hash(v * 31 + i * 7) * 34, bx = 80 + Math.cos(a) * r * 1.4, by = 55 + Math.sin(a) * r * 0.7, br = 16 + hash(v * 11 + i) * 22;
        const rg = g.createRadialGradient(bx - br * 0.3, by - br * 0.35, 1, bx, by, br);
        rg.addColorStop(0, 'rgba(150,158,176,0.9)'); rg.addColorStop(0.55, 'rgba(84,98,126,0.75)'); rg.addColorStop(1, 'rgba(40,56,84,0)');
        g.fillStyle = rg; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill();
      }
      cloudSprites.push(c);
    }
  } catch (e) { cloudSprites = []; }
}
function drawCloudLayer(list, k, span, alpha, stretch) {
  if (!cloudSprites) makeClouds();
  ctx.globalAlpha = alpha;
  for (const c of list) {
    const y = ((c.y + scroll * k) % span + span) % span - 120; if (y < -140 || y > H + 80) continue;
    const w = 160 * c.s, h = 110 * c.s * stretch;
    if (cloudSprites.length) ctx.drawImage(cloudSprites[c.v], c.x - w / 2, y - h / 2, w, h);
    else { ctx.fillStyle = 'rgba(90,104,132,0.6)'; ctx.beginPath(); ctx.ellipse(c.x, y, w * 0.4, h * 0.3, 0, 0, TAU); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}
// pixel mode: the sky is three hand-made pixel layers (tools/art/pixelize.py), each a seamless tile (sea 640 tall,
// the two cloud layers stretched to 1280 by tools/art/clouds.py stretch_tile)
// that scrolls at its own speed: the sea far below, a pale far cloud deck, and bright near clouds that pass
// over the hive ships. Each layer moves by whole pixels.
const pixSky = () => PIX && artOk('sky_sea') && artOk('sky_far') && artOk('sky_near');
function skyTile(k, speed) {
  const th = SPR[k].h || H;
  let y = ((scroll * speed * SKY_SPD) % th + th) % th; y = Math.round(y * PXS) / PXS;
  ctx.drawImage(SPR[k].im, 0, y - th, W, th); ctx.drawImage(SPR[k].im, 0, y, W, th);
  if (bgPanX) for (const ox of [0, 2 * W]) { ctx.save(); ctx.translate(ox, 0); ctx.scale(-1, 1); ctx.drawImage(SPR[k].im, 0, y - th, W, th); ctx.drawImage(SPR[k].im, 0, y, W, th); ctx.restore(); }   // Dec 13 side pan: mirrored edges
}
function drawSky2D() {
  if (pixSky()) {
    ctx.fillStyle = '#081428'; ctx.fillRect(-20, -20, W + 40, H + 40);
    skyTile('sky_sea', 0.16); skyTile('sky_far', 0.42);
    return;
  }
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d2034'); g.addColorStop(1, '#06111e');
  ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
  drawCloudLayer(LO, 0.38, 1300, 0.85, 1);
  drawCloudLayer(HI, 0.95, 1450, 0.3, 2.2);
  if (skyMood > 0.02) { ctx.fillStyle = 'rgba(120,20,70,' + (0.2 * skyMood).toFixed(3) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); }
}
// a hive ship far below: a ridged organic hull with pink lights along its spine and trailing tendrils
const HIVE_SPR = new Map();
function drawHivePix(x, y, s, a) {
  const key = Math.round(s * 20);
  let c = HIVE_SPR.get(key);
  if (c === undefined) {
    // the ridged hull, baked once per size with a few flat tones
    c = pixBake(96 * s, 128 * s, g => {
      g.scale(s, s); g.translate(0, 9);
      g.fillStyle = '#24101e'; g.beginPath(); g.moveTo(0, -70); g.bezierCurveTo(46, -50, 40, 30, 0, 52); g.bezierCurveTo(-40, 30, -46, -50, 0, -70); g.fill();
      g.fillStyle = '#3a1a30'; g.beginPath(); g.moveTo(0, -66); g.bezierCurveTo(30, -50, 26, 0, 4, 40); g.bezierCurveTo(20, -10, 14, -48, 0, -66); g.fill();
      g.strokeStyle = '#120810'; g.lineWidth = 2.4;
      for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(-34 + Math.abs(i) * 3, i * 14); g.quadraticCurveTo(0, i * 14 + 8, 34 - Math.abs(i) * 3, i * 14); g.stroke(); }
    }, ['#24101e', '#3a1a30', '#120810']);
    HIVE_SPR.set(key, c);
  }
  if (!c) return false;
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(70,20,50,0.7)';
  for (let i = -2; i <= 2; i++) {
    let px = x + i * 9 * s, py = y + 40 * s;
    for (let k = 1; k <= 6; k++) {
      const u = k / 6, v = 1 - u, bx = [i * 9, i * 12 + Math.sin(t + i) * 8, i * 6 - Math.sin(t * 0.8 + i) * 10, i * 10], by = [40, 80, 110, 140];
      const nx = x + s * (v * v * v * bx[0] + 3 * v * v * u * bx[1] + 3 * v * u * u * bx[2] + u * u * u * bx[3]), ny = y + s * (v * v * v * by[0] + 3 * v * v * u * by[1] + 3 * v * u * u * by[2] + u * u * u * by[3]);
      pxLine(px, py, nx, ny, 3 * s); px = nx; py = ny;
    }
  }
  pixDraw(c, x, y - 9 * s);
  for (let i = 0; i < 6; i++) { const on = 0.5 + 0.5 * Math.sin(t * 2.4 - i * 0.7); pxGlow(x, y + (-50 + i * 18) * s, 9 * s, 'rgba(255,110,190,' + (0.35 + 0.45 * on).toFixed(2) + ')'); }
  ctx.globalAlpha = 1;
  return true;
}
// a steel warship far below: dimmed by the haze, its spine veins pulsing red from nose to tail
function drawCruiser(x, y, s, a) {
  if (!artOk('st_bg_cruiser')) return false;
  ctx.globalAlpha = a; spr('st_bg_cruiser', x, y, s); ctx.globalAlpha = 1;
  const spine = [-28, -10, 8, 26, 42];
  for (let i = 0; i < spine.length; i++) {
    const on = 0.5 + 0.5 * Math.sin(t * 2.4 - i * 0.8);
    glowDot(x, y + spine[i] * s, 6 * s, 'rgba(255,70,100,' + ((0.15 + 0.35 * on) * a * 1.6).toFixed(3) + ')');
  }
  const f = 0.7 + 0.3 * Math.sin(t * 9 + x);
  glowDot(x - 9 * s, y - 56 * s, 5 * s * f, 'rgba(120,220,255,' + (0.4 * a).toFixed(3) + ')');
  glowDot(x + 9 * s, y - 56 * s, 5 * s * f, 'rgba(120,220,255,' + (0.4 * a).toFixed(3) + ')');
  return true;
}
function drawHive(x, y, s, a) {
  if (drawCruiser(x, y, s * 1.3, a * 0.85)) return;
  if (PIX && drawHivePix(x, y, s, a)) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = a;
  ctx.strokeStyle = 'rgba(70,20,50,0.7)'; ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 9, 40); ctx.bezierCurveTo(i * 12 + Math.sin(t + i) * 8, 80, i * 6 - Math.sin(t * 0.8 + i) * 10, 110, i * 10, 140); ctx.stroke(); }
  ctx.fillStyle = '#24101e'; ctx.beginPath(); ctx.moveTo(0, -70); ctx.bezierCurveTo(46, -50, 40, 30, 0, 52); ctx.bezierCurveTo(-40, 30, -46, -50, 0, -70); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(-34 + Math.abs(i) * 3, i * 14); ctx.quadraticCurveTo(0, i * 14 + 8, 34 - Math.abs(i) * 3, i * 14); ctx.stroke(); }
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const on = 0.5 + 0.5 * Math.sin(t * 2.4 - i * 0.7), yy = -50 + i * 18;
    const rg = ctx.createRadialGradient(0, yy, 0, 0, yy, 9);
    rg.addColorStop(0, 'rgba(255,110,190,' + (0.35 + 0.45 * on).toFixed(2) + ')'); rg.addColorStop(1, 'rgba(255,60,150,0)');
    ctx.fillStyle = rg; ctx.fillRect(-9, yy - 9, 18, 18);
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.restore();
}
// pixel smoke and fire: lobed puffs and flame blobs from tools/art/steel/stage1bg.py, in sizes from a wisp to a
// billow. The size nearest the radius asked for is drawn, scaled the little that is left, so the pixels stay close
// to the grid everything else is drawn on. v picks one of three shapes, so a column of them doesn't repeat.
const PUFF_SZ = [['s', 2.5], ['m', 4.5], ['l', 7], ['x', 12], ['y', 20], ['z', 32]], FLAME_SZ = [['s', 2], ['m', 3.6], ['l', 5.6], ['x', 9.6]];
function bgBlob(base, tab, x, y, r, v) {
  let b = 0, bd = 1e9;
  for (let i = 0; i < tab.length; i++) { const d = Math.abs(Math.log(r / tab[i][1])); if (d < bd) { bd = d; b = i; } }
  return spr(base + tab[b][0] + (((v | 0) % 3) + 3) % 3, x, y, r / tab[b][1]);
}
const bgPuff = (x, y, r, v) => artOk('st_puff_m0') && bgBlob('st_puff_', PUFF_SZ, x, y, r, v);
const bgFlame = (x, y, r, v) => artOk('st_flame_m0') && bgBlob('st_flame_', FLAME_SZ, x, y, r, v);
// one of the explosion animations, at age `age` seconds, centred on x,y at scale sc; false once it has played out
function bgBlast(sz, v, age, x, y, sc) {
  const B = BLAST_SIZES.find(b => b[0] === sz); if (!B) return false;
  const f = Math.floor(age / B[2]); if (f < 0 || f >= B[1]) return false;
  return spr('xp_' + sz + (((v | 0) % BLAST_VARS) + BLAST_VARS) % BLAST_VARS + '_' + f, x, y, sc);
}
// a burning ship falling behind, its smoke streaming back up the screen
function drawWreck(w) {
  const span = 1600, ws = (w.s || 1) * 1.4, y = ((w.y + scroll * w.k) % span + span) % span - 260, x = w.x + (y / H) * w.dx;
  if (y < -80 || y > H + 300) return;
  const f = 0.7 + 0.3 * Math.sin(t * 23 + w.x), N = 18;
  // a thick smoke trail climbing behind it, oily black near the fire and greyer and wider as it rises
  for (let i = N; i >= 1; i--) {
    const k = i / N, px = x - (w.dx * i) / N * 1.4 + Math.sin(t * 1.1 + i * 0.7 + w.x) * 3 * k * ws, py = y - i * 11 * ws, r = (3 + i * 1.5) * ws;
    ctx.globalAlpha = 0.42 * (1 - k * 0.9); ctx.fillStyle = i < 4 ? '#1c1a20' : i < 10 ? '#2c2a32' : '#3e3c46';
    if (PIX && bgPuff(px, py, r * 0.95, i + w.x)) continue;
    if (PIX) pxDisc(px, py, r); else { ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  // flames licking back along the trail
  const fl = PIX && artOk('st_flame_m0');
  if (!fl) ctx.globalCompositeOperation = 'lighter';
  for (let i = 3; i >= 0; i--) {
    const px = x - w.dx * i / N * 1.4 + Math.sin(t * 17 + i * 2 + w.x) * 1.5, py = y - i * 6 * ws, r = (6 - i * 1.2) * ws * f;
    if (fl) { ctx.globalAlpha = 1 - i * 0.18; bgFlame(px, py, r * 0.9, Math.floor(t * 12) + i); continue; }
    ctx.globalAlpha = 0.7 - i * 0.15; ctx.fillStyle = i ? '#ff7a2a' : '#ffd27a';
    if (PIX) pxDisc(px, py, r); else { ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill(); }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (PIX && !fl) { pxGlow(x, y, 16 * f * ws, 'rgba(255,120,40,0.7)'); pxGlow(x, y, 6 * f * ws, 'rgba(255,230,170,0.9)'); }
  // embers shed off the hull
  ctx.fillStyle = '#ffb35a';
  for (let i = 0; i < 5; i++) { const ph = (t * 0.9 + i * 0.21 + w.x) % 1, ex = x + Math.sin(i * 9.1 + w.x) * 14 * ph * ws, ey = y - ph * 40 * ws; ctx.globalAlpha = 1 - ph; ctx.fillRect(Math.round(ex * PXS) / PXS, Math.round(ey * PXS) / PXS, 1, 1); }
  ctx.globalAlpha = 1;
  // Dec 6 (Pat: change the Stage 1 ship debris): pieces of the same fleet as the capital ships, torn off and glowing
  // at the break (tools/art/steel/wrecks.py): a frigate's bow, a sheared wing, a fighter missing its tail
  const wk = 'st_bg_wreck' + (w.v || 0), sc = 0.55 + 0.25 * (w.s || 1);
  // a little sunk into the haze, so they sit behind the fight and never read as enemies
  ctx.globalAlpha = 0.82; const ok = artOk(wk) && spr(wk, x, y, sc, t * 0.35 * (w.dx > 0 ? 1 : -1) + w.x); ctx.globalAlpha = 1;
  if (ok) { if (fl) bgFlame(x, y, 2.6 * f * ws, Math.floor(t * 10) + 1); else if (PIX) pxGlow(x, y, 5 * f * ws, 'rgba(255,150,60,0.6)'); return; }
  ctx.fillStyle = '#15171c'; ctx.fillRect(x - 4 * ws, y - 2 * ws, 8 * ws, 2 * ws); ctx.fillRect(x - 2.5 * ws, y, 5 * ws, 2 * ws);
}
// a capital ship going down: whole and burning as it comes in, struck along its length, then it snaps in two at yb
// and the bow and stern tumble apart, each trailing a column of smoke. Everything follows from where it is on
// screen, so it plays the same every time you fly past it. Dark steel and orange fire only: nothing here reads as
// a bullet.
function drawCapital(c) {
  const span = 2600, y = ((c.y + scroll * c.k) % span + span) % span - 340;
  if (y < -300 || y > H + 300 || !artOk('st_bg_cap')) return;
  const s = c.s, x = c.x + Math.sin(y * 0.004 + c.y) * 8, r = c.r0 + (y / H) * c.tip;
  const d = clamp((y - c.yb) / H, 0, 1.4), hit = clamp((y - c.yb + 170) / 170, 0, 1);
  const ax = Math.sin(r), ay = -Math.cos(r);           // the hull's axis, toward the bow
  const sep = Math.sqrt(d) * 40 * s, rb = r + d * 0.55 * c.dir, rs = r - d * 0.32 * c.dir;
  const bx = x + ax * sep, by = y + ay * sep, sx = x - ax * sep * 0.6, sy = y - ay * sep * 0.6;
  const seam = 4 * s;                                   // the break sits a little forward of the middle
  // smoke: from the fires before the break, then from both torn ends after it
  const srcs = d > 0 ? [[bx - Math.sin(rb) * seam, by + Math.cos(rb) * seam], [sx - Math.sin(rs) * seam, sy + Math.cos(rs) * seam]] : hit > 0 ? [[x, y]] : [];
  for (const [px0, py0] of srcs) {
    for (let i = 12; i >= 1; i--) {
      const k = i / 12, px = px0 + Math.sin(t * 0.9 + i * 0.6 + c.x) * 5 * k * s + i * 1.2 * c.dir, py = py0 - i * 16 * s, rr = (6 + i * 2.6) * s;
      ctx.globalAlpha = (0.34 + 0.12 * Math.min(1, d * 4)) * (1 - k * 0.85) * Math.max(hit, 0.4); ctx.fillStyle = i < 4 ? '#17161b' : i < 8 ? '#26252c' : '#36353e';
      if (PIX && bgPuff(px, py, rr * 0.9, i + c.x + px0)) continue;
      if (PIX) pxDisc(px, py, rr); else { ctx.beginPath(); ctx.arc(px, py, rr, 0, TAU); ctx.fill(); }
    }
  }
  ctx.globalAlpha = 0.9;
  if (d <= 0) spr('st_bg_cap', x, y, s, r);
  else { spr('st_bg_cap_stern', sx, sy, s, rs); spr('st_bg_cap_bow', bx, by, s, rb); }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'lighter';
  // hits walking along the hull as it is struck, and fires that keep burning after
  if (hit > 0) {
    const slot = Math.floor(t * 4);
    for (let i = 0; i < 5; i++) {
      const h = hash(slot * 13 + i * 7 + c.y), ph = (t * 4) % 1;
      if (h < 0.45 - hit * 0.25) continue;
      const along = (hash(slot * 5 + i * 11 + c.x) - 0.5) * 120 * s, half = along > seam, rr = half ? rb : rs;
      const ox = d > 0 ? (half ? bx : sx) : x, oy = d > 0 ? (half ? by : sy) : y;
      const px = ox + Math.sin(rr) * along, py = oy - Math.cos(rr) * along, f = 1 - ph;
      if (PIX && artOk('xp_s0_0')) { ctx.globalAlpha = 0.9; ctx.globalCompositeOperation = 'source-over'; bgBlast('s', slot + i, ph * 0.58, px, py, 0.55 * s); ctx.globalCompositeOperation = 'lighter'; continue; }
      ctx.globalAlpha = 0.8 * f; ctx.fillStyle = ph < 0.25 ? '#fff0c8' : '#ff9a3a';
      if (PIX) { pxDisc(px, py, (3 + 5 * ph) * s); pxGlow(px, py, 14 * s * f, 'rgba(255,140,50,0.8)'); }
      else { ctx.beginPath(); ctx.arc(px, py, (3 + 5 * ph) * s, 0, TAU); ctx.fill(); }
    }
  }
  // the snap: a white flash and a fireball where the hull tears, then the torn ends burn
  if (d > 0) {
    const fl = clamp(1 - d / 0.07, 0, 1);
    const f = 0.7 + 0.3 * Math.sin(t * 19 + c.x);
    if (PIX && artOk('xp_l0_0')) {
      // the snap: a big blast where the hull tears, two smaller ones thrown off it, then the torn ends burn
      ctx.globalCompositeOperation = 'source-over';
      const age = (y - c.yb) / Math.max(1, Math.abs(scrollV || 1) * c.k);
      ctx.globalAlpha = 1;
      bgBlast('m', c.x + 1, age - 0.12, x - 18 * s, y + 10 * s, 0.8 * s);
      bgBlast('m', c.x + 2, age - 0.2, x + 16 * s, y - 12 * s, 0.7 * s);
      bgBlast('l', c.x, age, x, y, 1.1 * s);
      for (let j = 0; j < srcs.length; j++) { const [px, py] = srcs[j]; bgFlame(px, py, 5.2 * s * f, Math.floor(t * 11) + j * 2); bgFlame(px + 3 * s, py - 4 * s, 3.2 * s * f, Math.floor(t * 13) + j); }
    } else {
      if (fl > 0 && PIX) { ctx.globalAlpha = fl; pxGlow(x, y, 70 * s, 'rgba(255,220,160,0.85)'); pxDisc(x, y, (10 + 30 * (1 - fl)) * s); }
      for (const [px, py] of srcs) { ctx.globalAlpha = 0.75; if (PIX) { pxGlow(px, py, 22 * s * f, 'rgba(255,120,40,0.75)'); pxGlow(px, py, 8 * s * f, 'rgba(255,230,170,0.9)'); } }
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// ground blasts on the sea far below. Each slot of time may hold a blast at a fixed spot; it flashes, throws a
// fireball and a ring, then a dark column of smoke rises and drifts as the sea scrolls by.
const GB_SLOT = 0.42, GB_LIFE = 2.6;
function drawGroundBlasts() {
  const now = Math.floor(t / GB_SLOT), sea = 0.16 * (scrollV || 0);
  for (let sI = now - Math.ceil(GB_LIFE / GB_SLOT); sI <= now; sI++) {
    if (hash(sI * 7 + 3) < 0.45) continue;
    const age = t - sI * GB_SLOT; if (age < 0 || age > GB_LIFE) continue;
    const big = hash(sI * 29 + 5) > 0.7, S = (big ? 1.7 : 1) * (0.8 + hash(sI * 31) * 0.5);
    const x = 16 + hash(sI * 13 + 1) * (W - 32), y = hash(sI * 17 + 2) * (H - 40) + age * sea;
    const u = age / GB_LIFE;
    if (PIX && artOk('xp_s0_0') && artOk('st_puff_m0')) {
      // pixel: a small blast animation, far below so a little dimmed, then a column of smoke puffs drifting up
      if (age > 0.25) {
        for (let i = 5; i >= 0; i--) {
          const k = i / 6, rise = (age - 0.25) * (16 + i * 6) * S, px = x + Math.sin(i * 1.7 + sI) * 4 * S + rise * 0.15, py = y - rise, r = (3 + i * 1.1 + age * 2.4) * S;
          ctx.globalAlpha = Math.max(0, 0.5 * (1 - u) * (1 - k * 0.5)); bgPuff(px, py, r, sI + i);
        }
      }
      ctx.globalAlpha = 0.82; bgBlast(big ? 'm' : 's', sI, age, x, y, (big ? 0.42 : 0.5) * S);
      if (big && age < 1.2) { ctx.fillStyle = '#ffcf7a'; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (hash(sI * 3 + i) - 0.5) * 2.2, v = 30 + hash(sI * 5 + i) * 40, px = x + Math.cos(a) * v * age, py = y + Math.sin(a) * v * age + 30 * age * age; ctx.globalAlpha = 1 - age / 1.2; ctx.fillRect(Math.round(px * PXS) / PXS, Math.round(py * PXS) / PXS, 1, 1); } }
      ctx.globalAlpha = 1;
      continue;
    }
    // smoke column, under the fire
    if (age > 0.15) {
      for (let i = 0; i < 6; i++) {
        const k = i / 6, rise = (age - 0.15) * (18 + i * 6) * S, px = x + Math.sin(i * 1.7 + sI) * 4 * S + rise * 0.15, py = y - rise, r = (4 + i * 1.2 + age * 3) * S;
        ctx.globalAlpha = Math.max(0, 0.38 * (1 - u) * (1 - k * 0.5)); ctx.fillStyle = i < 2 ? '#2a1e1e' : '#3c3640';
        if (PIX) pxDisc(px, py, r); else { ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill(); }
      }
    }
    ctx.globalCompositeOperation = 'lighter';
    // ring racing out across the water
    if (age < 0.7) { const k = age / 0.7; ctx.globalAlpha = 0.5 * (1 - k); ctx.fillStyle = '#ffd9a0'; if (PIX) pxDisc(x, y, (6 + 40 * k) * S, 1); else { ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, (6 + 40 * k) * S, 0, TAU); ctx.stroke(); } }
    // fireball: white-hot, then orange, then a dull red glow
    const fb = Math.max(0, 1 - age / 1.1), fr = (5 + 14 * Math.sqrt(Math.min(1, age / 0.5))) * S;
    if (fb > 0) {
      ctx.globalAlpha = 0.85 * fb; ctx.fillStyle = age < 0.15 ? '#fff6dc' : age < 0.45 ? '#ffb347' : '#ff5a2a';
      if (PIX) pxDisc(x, y, fr); else { ctx.beginPath(); ctx.arc(x, y, fr, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 0.9 * fb * fb; ctx.fillStyle = '#fff3c8';
      if (PIX) pxDisc(x, y, fr * 0.45); else { ctx.beginPath(); ctx.arc(x, y, fr * 0.45, 0, TAU); ctx.fill(); }
    }
    if (age < 0.12) { ctx.globalAlpha = 1 - age / 0.12; if (PIX) pxGlow(x, y, 34 * S, 'rgba(255,220,170,0.7)'); }
    // a few burning chunks thrown up
    if (big && age < 1.2) { ctx.fillStyle = '#ffcf7a'; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (hash(sI * 3 + i) - 0.5) * 2.2, v = 30 + hash(sI * 5 + i) * 40, px = x + Math.cos(a) * v * age, py = y + Math.sin(a) * v * age + 30 * age * age; ctx.globalAlpha = 1 - age / 1.2; ctx.fillRect(Math.round(px * PXS) / PXS, Math.round(py * PXS) / PXS, 1, 1); } }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}
// anti-air tracers: dotted streams of fire climbing at a slant from somewhere below, in short bursts
function drawTracers() {
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const per = 3.4 + i * 1.3, slot = Math.floor((t + i * 1.7) / per), ph = ((t + i * 1.7) / per) % 1;
    if (ph > 0.45 || hash(slot * 11 + i) < 0.3) continue;
    const x0 = hash(slot * 19 + i) * W, ang = -Math.PI / 2 + (hash(slot * 23 + i) - 0.5) * 0.9, dx = Math.cos(ang), dy = Math.sin(ang);
    for (let j = 0; j < 9; j++) {
      const d = ((ph * 2.2 + j * 0.11) % 1) * (H + 80), px = x0 + dx * d, py = H + 20 + dy * d;
      ctx.globalAlpha = 0.55 * (1 - ph / 0.45); ctx.fillStyle = j % 3 ? '#ffb347' : '#fff0c0';
      if (PIX) pxLine(px, py, px - dx * 6, py - dy * 6, 0.5); else ctx.fillRect(px, py, 1, 4);
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function drawWaveRoomBg() {
  // Dec 9 (Pat): the wave room is a bare black stage with a faint grid, so a wave can be read and tuned
  // without the stage scenery getting in the way. Grid every 36 (a graze diameter), stronger every 180 (half the playfield).
  ctx.fillStyle = '#050608'; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 36) { ctx.strokeStyle = x % 180 === 0 ? 'rgba(140,170,200,0.16)' : 'rgba(140,170,200,0.07)'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 36) { ctx.strokeStyle = y % 180 === 0 ? 'rgba(140,170,200,0.16)' : 'rgba(140,170,200,0.07)'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
}
function drawBackground() {
  if (state === 'title' || (state === 'options' && optFrom === 'title')) { drawTitleBg(); return; }
  if (practice && practice.kind === 'wave') { drawWaveRoomBg(); return; }
  if (stageN >= 2 && !onTitle()) { drawDeepBackground(); return; }
  if (skyGL()) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cvs.width, cvs.height); ctx.restore(); }
  else drawSky2D();
  const m = skyMood;
  // hive ships, far below and slowly overtaken
  for (const h of HIVES) {
    const y = ((h.y + scroll * 0.2) % 1800 + 1800) % 1800 - 220;
    if (y > -180 && y < H + 180) drawHive(h.x + Math.sin(t * 0.2 + h.y) * 10, y, h.s * 0.7, 0.35 + 0.35 * m);
  }
  // the war below: ground blasts on the sea far beneath, tracers climbing, burning wrecks falling past
  drawGroundBlasts();
  drawTracers();
  for (const c of CAPS) drawCapital(c);
  for (const w of WRECKS) drawWreck(w);
  if (pixSky()) {
    skyTile('sky_near', 0.95);
    ctx.fillStyle = 'rgba(2,6,14,' + SKY_DARK + ')'; ctx.fillRect(-20, -20, W + 40, H + 40);
    // the hive's arrival turns the whole sky toward its red light
    if (m > 0.02) {
      ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(255,96,72,' + (0.7 * m).toFixed(3) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40);
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120,16,10,' + (0.4 * m).toFixed(3) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  // seed rain: the hive seeding the world below, thicker as it closes in
  ctx.globalCompositeOperation = 'lighter';
  if (PIX) {
    ctx.fillStyle = 'rgba(255,120,190,' + qa(0.1 + 0.25 * m).toFixed(3) + ')';
    for (const r of RAIN) { const y = ((r.y + scroll * r.k + t * 60) % (H + 80)) - 40, x = r.x + y * 0.18; pxLine(x, y, x - r.len * 0.18, y - r.len, 0.5); }
    const sl = clamp((scrollV * SKY_SPD - 60) / 140, 0, 2.5);
    if (sl > 0.05) {
      ctx.fillStyle = 'rgba(200,230,255,' + qa(0.12 * Math.min(1.6, sl) * 1.4).toFixed(3) + ')';
      for (const r of RUSH1) { const y = (r.y + scroll * SKY_SPD * r.k) % (H + 60) - 30; pxLine(r.x, y, r.x, y - (10 + 26 * sl * r.k) * 1.5, 0.5); }
    }
    ctx.globalCompositeOperation = 'source-over';
    if (!skyGL() && !onTitle()) calmBg(...CALM[1]);
    if (launch) drawLaunch();
    return;
  }
  ctx.lineWidth = 1.2; ctx.beginPath();
  for (const r of RAIN) {
    const y = ((r.y + scroll * r.k + t * 60) % (H + 80)) - 40, x = r.x + y * 0.18;
    ctx.moveTo(x, y); ctx.lineTo(x - r.len * 0.18, y - r.len);
  }
  ctx.strokeStyle = 'rgba(255,120,190,' + (0.07 + 0.2 * m).toFixed(3) + ')'; ctx.stroke();
  // rush streaks that stretch with speed
  const sl = clamp((scrollV - 60) / 140, 0, 2.5);
  if (sl > 0.05) {
    ctx.lineWidth = 1; ctx.beginPath();
    for (const r of RUSH) { const y = (r.y + scroll * r.k) % (H + 60) - 30; ctx.moveTo(r.x, y); ctx.lineTo(r.x, y - 10 - 26 * sl * r.k); }
    ctx.strokeStyle = 'rgba(200,230,255,' + (0.09 * Math.min(1.6, sl)).toFixed(3) + ')'; ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  if (!skyGL() && !onTitle()) calmBg(...CALM[1]);
  if (launch) drawLaunch();
}

// ---------- the carrier launch ----------
// The run opens on the deck of a flying carrier. The ship sits on the catapult while it spools, the shuttle
// throws it off the bow, two wingmen follow, and the carrier drops away into the clouds.
const LAUNCH_FIRE = 1.15;
function startLaunch() {
  launch = { t: 0, fired: false };
  Object.assign(player, { x: 180, y: 560, inv: 0, enter: 2.5 });
  scrollV = 140;
  sfx.spool();
}
function updateLaunch(dt) {
  if (!launch) return;
  launch.t += dt;
  if (!launch.fired && launch.t >= LAUNCH_FIRE) {
    launch.fired = true; sfx.launch(); rumble(1, 0.7, 500);
    shake = Math.max(shake, 0.45); flash = Math.max(flash, 0.12); scrollV = 560;
    wave(player.x, player.y, 0.9, 0.6);
    for (let i = 0; i < 18; i++) parts.push({ x: 180 + rand(-10, 10), y: 575 + rand(0, 30), vx: rand(-60, 60), vy: rand(40, 160), life: rand(0.3, 0.8), max: 0.8, size: rand(2, 4), kind: 'spark', color: '#cfe6ff' });
  }
  if (launch.t > 7) launch = null;
}
// where the ship is during the launch (called from updatePlayer while it is entering)
function launchMove(p, dt) {
  const L = launch.t;
  p.x = 180;
  if (L < LAUNCH_FIRE) p.y = 560 + Math.sin(L * 40) * 0.4 * (L / LAUNCH_FIRE);
  else if (L < LAUNCH_FIRE + 0.42) { const u = (L - LAUNCH_FIRE) / 0.42; p.y = 560 - 270 * u * u; }
  else p.y += (540 - p.y) * Math.min(1, dt * 2.6);
}
function carrierPose() {
  const L = launch.t;
  if (L < LAUNCH_FIRE) return { y: 560, s: 1, a: 1 };
  const u = L - LAUNCH_FIRE;
  return { y: 560 + 40 * u + 120 * u * u, s: Math.max(0.55, 1 - 0.1 * u), a: Math.max(0, 1 - u * 0.12) };
}
function drawLaunch() {
  const L = launch.t, c = carrierPose();
  if (c.y - 270 * c.s < H + 40) drawCarrier(180, c.y, c.s, c.a, L);
  // wingmen off the side catapults. With the pixel carrier they sit on its rails behind you, fire off one after
  // the other, form up either side of you for a few seconds, then peel away to the flanks
  if (PIX && artOk('st_carrier') && artOk('st_wing')) {
    for (const [side, t0] of [[-1, 1.5], [1, 1.78]]) {
      const u = L - t0, s = c.s, rx = 180 + side * 30 * s, ry = c.y + 12 * s;
      if (u <= 0) { if (ry < H + 30) drawWingman(rx, ry, s * 0.9, false); continue; }
      const fx = player.x + side * 64, fy = player.y + 18 + Math.sin(L * 2.4 + side) * 3;
      let x, y, rot = 0;
      if (u < 0.55) { const k = u / 0.55, e = 1 - (1 - k) * (1 - k) * (1 - k); x = rx + (fx - rx) * e; y = ry - 120 * Math.sin(k * Math.PI) * 0.8 + (fy - ry) * e; rot = side * 0.25 * Math.sin(k * Math.PI); }
      else if (u < 2.6) { x = fx; y = fy; }
      else { const k = u - 2.6; x = fx + side * (70 * k + 60 * k * k); y = fy - 140 * k - 260 * k * k; rot = side * Math.min(0.7, k * 1.4); }
      if (y < -40 || y > H + 40) continue;
      drawWingman(x, y, 0.9, true, rot);
    }
    return;
  }
  const rx = artOk('carrier') ? 30 : 40;
  for (const [side, t0] of [[-1, 1.5], [1, 1.78]]) {
    const u = L - t0, s = c.s, x0 = 180 + side * rx * s;
    let y = c.y + 70 * s, x = x0;
    if (u > 0) { y = c.y + 70 * s - 520 * u * u - 80 * u; x = x0 + side * 30 * u; }
    if (y < -40 || y > H + 40) continue;
    drawWingman(x, y, u > 0 ? 1 : s, u > 0);
  }
}
let wingSpr = null;
function drawWingman(x, y, s, burn, rot) {
  if (PIX && artOk('st_wing')) {
    // the pixel interceptor, with a blue pixel flame out of each of its two nozzles
    if (burn) {
      ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.globalCompositeOperation = 'lighter';
      for (const nx of [-2, 2]) {
        const fl = (9 + Math.random() * 5) * s;
        for (let i = 0; i < fl * PXS; i++) { const k = i / (fl * PXS); ctx.fillStyle = k < 0.3 ? '#dff6ff' : k < 0.6 ? '#5ac8ff' : '#2f6bff'; const hw = Math.max(0.5, Math.round((1 - k) * 1.5 * PXS) / PXS); ctx.fillRect(nx * s - hw, 17 * s + i / PXS, hw * 2, 1 / PXS); }
      }
      ctx.restore();
    }
    spr('st_wing', x, y, s, rot || 0);
    return;
  }
  if (PIX) {
    // pixel wingman: baked once from the shape below, with a pixel flame
    if (wingSpr === null) wingSpr = pixBake(22, 28, g => { g.scale(0.62, 0.62); wingShape(g); }, ['#5a6672', '#9fd8ff', '#3a434e', '#c6ced8', '#0b0e16']) || false;
    if (wingSpr) {
      if (burn) { const fl = 14 + Math.random() * 6; ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < fl * PXS; i++) { const k = i / (fl * PXS); ctx.fillStyle = k < 0.3 ? '#dff6ff' : k < 0.6 ? '#5ac8ff' : '#2f6bff'; const hw = Math.max(0.5, Math.round((1 - k) * 2.5 * PXS) / PXS); ctx.fillRect(Math.round((x - hw) * PXS) / PXS, Math.round((y + 6 * s) * PXS) / PXS + i / PXS, hw * 2, 1 / PXS); } ctx.globalCompositeOperation = 'source-over'; }
      ctx.save(); ctx.translate(x, y); if (s !== 1) ctx.scale(s, s); pixDraw(wingSpr, 0, 0); ctx.restore();
      return;
    }
  }
  ctx.save(); ctx.translate(x, y); ctx.scale(s * 0.62, s * 0.62);
  if (burn) {
    ctx.globalCompositeOperation = 'lighter';
    const fl = ctx.createLinearGradient(0, 8, 0, 44); fl.addColorStop(0, 'rgba(140,210,255,0.9)'); fl.addColorStop(1, 'rgba(60,120,255,0)');
    ctx.fillStyle = fl; ctx.beginPath(); ctx.moveTo(-4, 8); ctx.lineTo(4, 8); ctx.lineTo(0, 44 + Math.random() * 8); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  wingShape(ctx);
  ctx.restore();
}
function wingShape(g) {
  g.fillStyle = '#5a6672'; g.beginPath(); g.moveTo(0, -20); g.lineTo(16, 10); g.lineTo(5, 8); g.lineTo(0, 12); g.lineTo(-5, 8); g.lineTo(-16, 10); g.closePath(); g.fill();
  g.strokeStyle = '#c6ced8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -20); g.lineTo(16, 10); g.stroke();
  g.fillStyle = '#9fd8ff'; g.beginPath(); g.ellipse(0, -6, 2.5, 5, 0, 0, TAU); g.fill();
}
// the carrier, top down: an armoured flight deck held up by four lift fans, an island tower to starboard,
// one catapult on the centreline and two for wingmen, and a fire burning aft where it has already been hit
const HULL = [[0, -264], [22, -252], [46, -204], [60, -124], [66, -24], [66, 200], [60, 310], [-60, 310], [-66, 200], [-66, -24], [-60, -124], [-46, -204], [-22, -252]];
function hullPath(k, ox, oy) { ctx.beginPath(); HULL.forEach((p, i) => i ? ctx.lineTo(p[0] * k + ox, p[1] * k + oy) : ctx.moveTo(p[0] * k + ox, p[1] * k + oy)); ctx.closePath(); }
// pixel mode: the futuristic carrier from tools/art/carrier.py, with its lights pulsing, the rail lights
// chasing toward the bow while the catapult charges, blinking deck lights and a pixel fire aft
// the lift fans' centres on st_carrier (Dec 3, Gemini's carrier), in game units from the anchor
const CARRIER_FANS = [[-89.7, -93.2], [89.7, -93.2], [-89.7, 195.4], [89.7, 195.4]];
function drawCarrierPix(cx, cy, s, a, L) {
  const pre = L < LAUNCH_FIRE, NEW = artOk('st_carrier'), K = NEW ? 'st_carrier' : 'carrier';
  ctx.save(); ctx.globalAlpha = a * 0.34; spr(K + '_shadow', cx + 26 * s, cy + 34 * s, s); ctx.globalAlpha = a;
  spr(K, cx, cy, s);
  sprGlow(K + '_glow', cx, cy, s, 0, a * (0.75 + 0.25 * Math.sin(t * 3) + (pre ? 0.7 * L / LAUNCH_FIRE : 0)));
  ctx.translate(cx, cy); ctx.scale(s, s);
  const q = (v) => Math.round(v * PXS) / PXS;
  // the lift fans spin, left pair one way and right pair the other (mirrored blades)
  if (NEW && artOk('st_rotor_0')) {
    const f = Math.floor(t * 46) % 12;
    for (const [fx, fy] of CARRIER_FANS) {
      ctx.save(); ctx.translate(fx, fy); if (fx < 0) ctx.scale(-1, 1); spr('st_rotor_' + f, 0, 0, 1); ctx.restore();
    }
  }
  ctx.globalCompositeOperation = 'lighter';
  // the rail's emitters light up in sequence toward the bow, faster as the catapult charges
  const chase = pre ? (L * (4 + 8 * L)) % 1 : 0, lk = pre ? 0.3 + 0.7 * (L / LAUNCH_FIRE) : 0.15;
  for (let i = 0; i < 13; i++) {
    const on = pre ? Math.max(0, 1 - Math.abs(((i / 13 - chase) % 1 + 1) % 1 - 0) * 6) : 0.2;
    ctx.fillStyle = 'rgba(140,240,255,' + (lk * (0.25 + 0.75 * on)).toFixed(2) + ')';
    const y = 24 - i * 22; if (NEW) { ctx.fillRect(-7, y, 2, 3); ctx.fillRect(5, y, 2, 3); } else { ctx.fillRect(-8, y, 2, 3); ctx.fillRect(6, y, 2, 3); }
  }
  // the shuttle: a hot spot under the ship until it fires, then parked at the bow
  const shy = pre ? 0 : NEW ? -244 : -250;
  ctx.fillStyle = '#5ac8ff'; ctx.fillRect(-4, shy - 3, 8, 6); ctx.fillStyle = '#dff6ff'; ctx.fillRect(-2, shy - 1.5, 4, 3);
  if (NEW) {
    // the wingman rails light up behind each wingman as its catapult charges
    for (const [sd, t0] of [[-1, 1.5], [1, 1.78]]) {
      const u = L - (t0 - 0.9); if (u < 0 || u > 1.2) continue;
      const ch = (u * (3 + 6 * u)) % 1;
      for (let i = 0; i < 11; i++) {
        const on = u < 0.9 ? Math.max(0, 1 - Math.abs((((i / 11) - ch) % 1 + 1) % 1) * 5) : 0;
        ctx.fillStyle = 'rgba(255,190,90,' + (0.2 + 0.8 * on).toFixed(2) + ')'; ctx.fillRect(sd * 30 - 1, 86 - i * 12, 2, 2);
      }
    }
    // deck edge lights, blinking in a run, and the island's red beacon
    for (let y = -104; y < 296; y += 24) {
      ctx.fillStyle = ((Math.floor(t * 5) + y / 24) & 1) ? '#ffb347' : 'rgba(255,179,71,0.25)';
      ctx.fillRect(-61, y, 2, 2); if (y < -56 || y > 92) ctx.fillRect(59, y, 2, 2);   // none under the island
    }
    ctx.fillStyle = Math.sin(t * 6) > 0 ? '#ff4a5a' : 'rgba(255,74,90,0.2)'; ctx.fillRect(59, -45, 2, 2);
    // the lift fans' rims pulse cyan as they hold it up
    for (const [fx, fy] of CARRIER_FANS) {
      const ph = t * 4 + fx * 0.03 + fy * 0.01;
      for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4 + t * 2.2 * Math.sign(fx); ctx.fillStyle = 'rgba(120,220,255,' + (0.35 + 0.3 * Math.sin(ph + k)).toFixed(2) + ')'; ctx.fillRect(q(fx + Math.cos(an) * 18) - 1, q(fy + Math.sin(an) * 18) - 1, 2, 2); }
    }
    ctx.globalCompositeOperation = 'source-over';
    // a fire burning in the scorch aft, its smoke torn back by the wind
    const fx = -40, fy = 222;
    for (let i = 0; i < 8; i++) {
      const k = (t * 1.3 + i / 8) % 1;
      ctx.globalAlpha = a * 0.7 * (1 - k); bgPuff(fx + Math.sin(i * 3 + t) * 3 + k * 12, fy + 4 + k * 100, 2.5 + k * 9, i);
    }
    ctx.globalAlpha = a;
    const fl = 0.75 + 0.25 * Math.sin(t * 21);
    bgFlame(fx - 3, fy - 1, 4.2 * fl, Math.floor(t * 12)); bgFlame(fx + 4, fy + 2, 3 * fl, Math.floor(t * 12) + 1); bgFlame(fx, fy - 5, 2.2 * fl, Math.floor(t * 9) + 2);
    ctx.restore();
    return;
  }
  // deck edge lights, blinking in a run
  for (let y = -160; y < 280; y += 26) {
    ctx.fillStyle = ((Math.floor(t * 5) + y / 26) & 1) ? '#ffb347' : 'rgba(255,179,71,0.25)';
    ctx.fillRect(-60 + (y < -60 ? 12 : 0), y, 1.5, 1.5); ctx.fillRect(58.5 - (y < -60 ? 12 : 0), y, 1.5, 1.5);
  }
  ctx.fillStyle = Math.sin(t * 6) > 0 ? '#ff4a5a' : 'rgba(255,74,90,0.2)'; ctx.fillRect(55, 12, 2, 2);
  // a fire burning in the scorch aft
  const fx = -40, fy = 222;
  for (let i = 0; i < 7; i++) {
    const h = 2 + Math.random() * 6, w = 2 + Math.random() * 2, x = fx - 5 + i * 1.5 + Math.random() - 0.5;
    ctx.fillStyle = '#ff6a2a'; ctx.fillRect(q(x), q(fy - h * 0.2), w, q(h));
    ctx.fillStyle = '#ffd27a'; ctx.fillRect(q(x + 0.5), q(fy), w * 0.5, q(h * 0.5));
  }
  ctx.globalCompositeOperation = 'source-over';
  // its smoke, torn back by the wind in square puffs
  for (let i = 0; i < 9; i++) {
    const k = (t * 1.6 + i / 9) % 1, r = q(2 + k * 9);
    ctx.fillStyle = 'rgba(38,40,48,' + (0.55 * (1 - k)).toFixed(3) + ')';
    ctx.fillRect(q(fx + Math.sin(i * 3 + t) * 3 + k * 10 - r), q(fy + k * 90 - r), r * 2, r * 2);
  }
  ctx.restore();
}
function drawCarrier(cx, cy, s, a, L) {
  if (PIX && (artOk('st_carrier') || artOk('carrier'))) return drawCarrierPix(cx, cy, s, a, L);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.globalAlpha = a;
  const fans = [[-1, -96], [1, -96], [-1, 150], [1, 150]];
  // shadow on the clouds
  ctx.fillStyle = 'rgba(0,4,12,0.32)'; hullPath(1.02, 26, 34); ctx.fill();
  for (const [fx, fy] of fans) { ctx.beginPath(); ctx.arc(fx * 100 + 26, fy + 34, 38, 0, TAU); ctx.fill(); }
  // lift fan pods on pylons
  for (const [fx, fy] of fans) {
    const px = fx * 100;
    ctx.fillStyle = '#2a3038'; ctx.fillRect(fx > 0 ? 60 : -100, fy - 9, 40, 18);
    const rg = ctx.createRadialGradient(px - 10, fy - 12, 4, px, fy, 38);
    rg.addColorStop(0, '#59626e'); rg.addColorStop(1, '#22272f');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(px, fy, 37, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0b0f15'; ctx.beginPath(); ctx.arc(px, fy, 29, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    const tg = ctx.createRadialGradient(px, fy, 0, px, fy, 28);
    tg.addColorStop(0, 'rgba(120,200,255,0.55)'); tg.addColorStop(0.5, 'rgba(40,110,220,0.22)'); tg.addColorStop(1, 'rgba(20,60,160,0)');
    ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(px, fy, 28, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(150,170,190,0.28)'; ctx.lineWidth = 3;
    const sp = t * 22 * fx;
    for (let b = 0; b < 5; b++) { const ang = sp + b * TAU / 5; ctx.beginPath(); ctx.moveTo(px + Math.cos(ang) * 6, fy + Math.sin(ang) * 6); ctx.lineTo(px + Math.cos(ang + 0.3) * 27, fy + Math.sin(ang + 0.3) * 27); ctx.stroke(); }
    ctx.fillStyle = '#3a424c'; ctx.beginPath(); ctx.arc(px, fy, 6, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(200,215,230,0.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, fy, 37, Math.PI * 1.05, Math.PI * 1.7); ctx.stroke();
  }
  // hull and deck
  const hg = ctx.createLinearGradient(-66, 0, 66, 0);
  hg.addColorStop(0, '#2c333c'); hg.addColorStop(0.5, '#4a535e'); hg.addColorStop(1, '#262c34');
  ctx.fillStyle = hg; hullPath(1, 0, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(210,225,240,0.3)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#1b2026'; hullPath(0.9, 0, 6); ctx.fill();
  // panel seams and elevators
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let y = -200; y < 300; y += 40) { ctx.moveTo(-54, y); ctx.lineTo(54, y); }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,120,0.35)'; ctx.strokeRect(-54, 96, 26, 30); ctx.strokeRect(28, 160, 26, 30);
  // catapult tracks: wingmen at the sides, ours on the centreline with lights chasing toward the bow
  for (const x of [-40, 40]) { ctx.fillStyle = '#0d1014'; ctx.fillRect(x - 2.5, -150, 5, 240); ctx.fillStyle = 'rgba(255,200,90,0.45)'; ctx.fillRect(x - 0.5, -150, 1, 240); }
  ctx.fillStyle = '#0a0d11'; ctx.fillRect(-4, -236, 8, 268);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(90,220,255,0.55)'; ctx.fillRect(-0.8, -236, 1.6, 268);
  const pre = L < LAUNCH_FIRE, chase = pre ? (L * 5) % 1 : 0, lk = pre ? 0.25 + 0.75 * (L / LAUNCH_FIRE) : 0.12;
  ctx.fillStyle = 'rgba(120,235,255,' + lk.toFixed(2) + ')';
  for (let i = 0; i < 12; i++) { const yy = 24 - i * 22 - chase * 22; ctx.fillRect(-6, yy, 2.5, 3); ctx.fillRect(3.5, yy, 2.5, 3); }
  // the shuttle: under the ship until it fires, then parked at the bow
  const shy = pre ? 0 : -232;
  const sg = ctx.createRadialGradient(0, shy, 0, 0, shy, 14);
  sg.addColorStop(0, 'rgba(160,240,255,0.9)'); sg.addColorStop(1, 'rgba(60,160,255,0)');
  ctx.fillStyle = sg; ctx.fillRect(-14, shy - 14, 28, 28);
  // deck edge lights
  for (let y = -190; y < 300; y += 26) {
    ctx.fillStyle = ((Math.floor(t * 4) + y / 26) & 1) ? 'rgba(255,190,90,0.85)' : 'rgba(255,190,90,0.3)';
    ctx.fillRect(-58, y, 2, 2); ctx.fillRect(56, y, 2, 2);
  }
  ctx.fillStyle = 'rgba(120,255,160,0.8)'; ctx.fillRect(-1.5, -258, 3, 3);
  ctx.globalCompositeOperation = 'source-over';
  // centreline and bow number
  ctx.strokeStyle = 'rgba(235,240,245,0.4)'; ctx.lineWidth = 1.5; ctx.setLineDash([10, 10]);
  ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(0, 290); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(235,240,245,0.38)'; ctx.font = '700 20px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
  ctx.fillText('07', 0, -170);
  // island tower to starboard, with a turning radar bar and its shadow on the deck
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(46, -36, 18, 74);
  const ig = ctx.createLinearGradient(38, 0, 62, 0); ig.addColorStop(0, '#5a6470'); ig.addColorStop(1, '#2c333c');
  ctx.fillStyle = ig; ctx.fillRect(38, -60, 22, 80);
  ctx.fillStyle = '#7fd4ff'; ctx.fillRect(40, -56, 18, 4);
  ctx.save(); ctx.translate(49, -22); ctx.rotate(t * 3); ctx.fillStyle = '#c8d2dc'; ctx.fillRect(-10, -1.5, 20, 3); ctx.restore();
  ctx.fillStyle = Math.sin(t * 5) > 0 ? 'rgba(255,80,80,0.9)' : 'rgba(255,80,80,0.25)'; ctx.fillRect(48, 14, 3, 3);
  // battle damage: scorch and a fire aft, its smoke torn back by the wind
  ctx.fillStyle = 'rgba(5,5,6,0.6)'; ctx.beginPath(); ctx.ellipse(-30, 216, 18, 12, 0.4, 0, TAU); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const k = (t * 1.6 + i / 9) % 1;
    ctx.fillStyle = 'rgba(40,40,46,' + (0.4 * (1 - k)).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(-30 + Math.sin(i * 3 + t) * 4 + k * 10, 214 + k * 90, 4 + k * 16, 0, TAU); ctx.fill();
  }
  ctx.globalCompositeOperation = 'lighter';
  const fr = 0.7 + 0.3 * Math.sin(t * 19);
  const fg = ctx.createRadialGradient(-30, 214, 0, -30, 214, 12 * fr);
  fg.addColorStop(0, 'rgba(255,230,160,0.9)'); fg.addColorStop(0.5, 'rgba(255,110,40,0.5)'); fg.addColorStop(1, 'rgba(255,60,20,0)');
  ctx.fillStyle = fg; ctx.fillRect(-44, 200, 28, 28);
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}


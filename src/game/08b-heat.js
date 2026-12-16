// ---------- heat, point-blank kills, hit feedback ----------
// Heat is a 0..1 difficulty level that follows how you play. It creeps up while you stay alive and rises with
// kills, big releases and full Grafts; losing a graft cools it a little, losing a ship never does (Dec 9: cooling
// on death let a player throw a life to drop the heat, so that cooling was removed). Hotter means faster bullets,
// faster enemies and a few more of them in each wave. Casual mode never runs hotter than about half.
let heat = 0, heatStep = 0;
const heatCap = () => MODE.key === 'casual' ? 0.45 : 1;
const heatSpd = () => 1 + 0.28 * heat;
const heatPace = () => 1 + 0.2 * heat;
const heatExtra = (n) => Math.round(n * 0.5 * heat);
// heat pays: every point scored is multiplied by up to x1.5 at full heat, so playing hot is worth the risk.
// Bosses and their parts feel it too: up to 15% faster fire and movement at full heat.
const heatScore = () => 1 + 0.5 * heat;
const heatBossPace = () => 1 + 0.15 * heat;
function heatAdd(d) {
  heat = clamp(heat + d, 0, heatCap());
  const step = Math.floor(heat * 4 + 1e-6);
  if (step > heatStep && state === 'play') { showToast((bioLook ? ['', 'INFECTION RISING', 'INFECTION HIGH', 'INFECTION CRITICAL', 'INFECTION CRITICAL'] : ['', 'HEAT RISING', 'HEAT HIGH', 'HEAT CRITICAL', 'HEAT CRITICAL'])[step], ['', '#ffcf7a', '#ff9a4a', '#ff5d6c', '#ff5d6c'][step]); if (step >= 3) sfx.danger(); }
  heatStep = step;
}
function heatTick(dt) { if (state === 'play' && player.alive && !launch && !bossRef) heatAdd(dt * 0.002); }
function heatReset() { heat = 0; heatStep = 0; }

// a kill close to the ship scores more and shakes loose a few seeds to graft
// Dec 3 (Pat): the Mantis lives up close, so its close range reaches as far as its focused arcs and pays 1.5x more
const PB_NEAR = 48, PB_FAR = 80, PB_MANTIS = 1.5;
function pointBlank(e) {
  const p = player;
  if (!p.alive || e.boss || e.part || state !== 'play') return 1;
  const d = Math.hypot(e.x - p.x, e.y - p.y), mt = SHIP === MANTIS, far = mt ? 100 : PB_FAR;
  if (d >= far) return 1;
  const near = d < PB_NEAR, k = (near ? 2 : 1.5) * (mt ? PB_MANTIS : 1);
  popup(e.x, e.y - 22, (near ? 'POINT BLANK x' : 'CLOSE x') + (Math.round(k * 100) / 100), near ? '#ffe48a' : '#ffd79a');
  spark(e.x, e.y, near ? 10 : 6, '#ffe48a', 160);
  const away = Math.atan2(e.y - p.y, e.x - p.x), n = near ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const a = away + (i - (n - 1) / 2) * 0.7, v = 38 + i * 6;
    eBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 18, r: 4, thorn: false, life: 6, grazed: false, scored: false });
  }
  if (near) { hitStop = Math.max(hitStop, 0.03); }   // Dec 14 (Pat): shake only on mid/end boss death
  return k;
}

// every hit kicks the enemy back a little and throws sparks; armour throws chips
// (v31: a harder shove, a few frames of shudder, and sparks that spray back toward the gun)
function hitKick(e, kx, ky, x, y) {
  e.hitX = x; e.hitY = y;   // Dec 14: last strike point, so multi-box bosses can tell which part was hit (Warden arm marks)
  if (e.hitAt) e.hitAt(e, x, y);   // Dec 14: a boss that cares where each strike lands (the Warden's arms)
  const m = e.boss ? 0.3 : e.part ? 0.45 : e.big ? 0.6 : e.armor ? 0.5 : 1.5;
  e.kbx = clamp((e.kbx || 0) + kx * m, -7, 7); e.kby = clamp((e.kby || 0) + ky * m, -7, 7);
  e.jit = 0.07;
  // Dec 7, hit feedback art step: the strike is a small four-point star on the art grid, white-hot at the heart, and
  // its sparks cool down the shared fire ramp as they fly (was a white disc and mint and gold sparks: mint sits beside
  // the player's cyan, gold is the pickups' colour). Steel throws chips in the steel ramp's greys.
  parts.push({ x, y, vx: 0, vy: 0, life: 0.07, max: 0.07, size: e.armor ? 2 : 3, kind: 'hit' });
  // Dec 16 material grammar: same particles, material read. Part sparks tint amber (enemy glow) with no
  // extra count; tagged flesh swaps its two sparks for slower dark-wine droplets, under enemy bullets.
  const mat = hitMaterial(e);
  if (parts.length < 900 && Math.random() < 0.6) { const a = Math.PI / 2 + rand(-0.9, 0.9), v = rand(90, 170); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.12, 0.24), max: 0.24, size: rand(1.2, 2), kind: 'hs', color: mat === 'part' ? '#ffb347' : undefined }); }
  if (e.armor) {
    if (Math.random() < 0.55) for (let i = 0; i < 2; i++) parts.push({ x, y, vx: rand(-90, 90), vy: rand(30, 140), life: rand(0.25, 0.5), max: 0.5, size: rand(1.8, 3) > 2.6 ? 2 : 1, kind: 'chip', color: HIT_CHIP[(i + (Math.random() < 0.5 ? 1 : 0)) % 3] });
  } else if (mat === 'flesh') for (let i = 0; i < 2; i++) parts.push({ x, y, vx: rand(-45, 45), vy: rand(25, 80), life: rand(0.25, 0.4), max: 0.4, size: Math.random() < 0.35 ? 2 : 1, kind: 'chip', color: WINE_DROP[i % 3] });
  else for (let i = 0; i < 2; i++) parts.push({ x, y, vx: rand(-70, 70), vy: rand(10, 110), life: rand(0.1, 0.2), max: 0.2, size: rand(1.5, 2.4), kind: 'hs', color: mat === 'part' ? '#ffb347' : undefined });
}
// Dec 12 (Pat: "a splash of your firing weapon type"): every hit throws a small splash of the shot's own energy back off
// the surface it struck, in the weapon's own colours: a flat splat where it lands, then droplets that spray back
// toward the shooter and out along the surface, cooling down the shot's ramp. The fire sparks above still come with it.
// Small and quick, so enemy bullets stay the brightest thing on screen.
const SPLASH_RAMP = {
  mint: ['#f4fffa', '#7dffc8', '#5cf0b0', '#2fb67c', '#137a55'],
  cyan: ['#eafcff', '#9be9ff', '#3fd2ff', '#2bd6e8', '#0f6f94'],
  blue: ['#f2fbff', '#dcecff', '#4a8cff', '#2a5cd8', '#1d3f9a'],
  pearl: ['#ffffff', '#f4f8ff', '#c9d6f2', '#8f9dbd', '#5d6b8c'],
  lilac: ['#f4f1ff', '#cfc6ff', '#9a88ff', '#6f5fe0', '#3d2f8f'],   // Dec 12: the SEEKER weapon's own colour (hunter ship)
  ultraviolet: ['#fff0ff', '#e0b0ff', '#a43cff', '#6d1fd1', '#34105f'],   // Dec 15 LEECH: ultraviolet, clear of pink seeds/red danger/gold/amber
};
function splashRamp(s) {
  const k = s && s.kind;
  if (wpnOn() && (!k || k === 'lock' || k === 'leech' || k === 'leechmaw')) return wpnRamp();   // Dec 12: the hunter ship's main shot and seeker darts splash in the weapon's own colour
  if (k === 'wing' || k === 'lock' || (k === 'lance' && SHIP !== 1)) return SPLASH_RAMP.cyan;
  if (k === 'talon' || k === 'spear' || k === 'lance') return SPLASH_RAMP.blue;
  if (k === 'pearl') return SPLASH_RAMP.pearl;
  return SPLASH_RAMP.mint;
}
// Dec 12 10:20 AM (Pat: "I want the splash effect more. Generous. Everything is over exaggerated on these games"):
// about twice the first size: a wide splat, a hot flare inside a soft halo, a crown of droplets thrown out along the
// surface and a spray back toward the shooter, some of them fat. Still drawn under the enemy bullets.
function shotSplash(s, x, y, big) {
  if (parts.length > 1000) return;
  const ramp = splashRamp(s), sp = Math.hypot(s.vx || 0, s.vy || -1) || 1, ux = (s.vx || 0) / sp, uy = (s.vy || -1) / sp, back = Math.atan2(-uy, -ux);
  const m = (big ? 1.35 : 1) * (wpnOn() ? 1.35 : 1);   // big effects on the hunter ship
  parts.push({ x, y, vx: 0, vy: 0, life: 0.13, max: 0.13, size: 8 * m, kind: 'splat', ang: back + Math.PI / 2, ramp });
  parts.push({ x: x - ux * 3, y: y - uy * 3, vx: 0, vy: 0, life: 0.14, max: 0.14, size: 6.5 * m, kind: 'muzzle', color: ramp[2], fa: 0.4 });   // soft halo
  parts.push({ x: x - ux * 2, y: y - uy * 2, vx: 0, vy: 0, life: 0.1, max: 0.1, size: 3.5 * m, kind: 'muzzle', color: ramp[1] });   // hot flare
  if (wpnOn()) {   // Dec 12 (Pat: "more oomph"): a bright star and a ring in the weapon's colour where each shot lands
    parts.push({ x: x - ux * 2, y: y - uy * 2, vx: 0, vy: 0, life: 0.1, max: 0.1, size: (big ? 9 : 7), kind: 'wst', ramp });
    parts.push({ x, y, vx: 0, vy: 0, life: 0.14, max: 0.14, size: big ? 15 : 11, kind: 'ring', color: ramp[1], fa: 0.75 });
  }
  const n = (big ? 13 : 10) + (Math.random() < 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const side = i < 4, a = side ? back + (i & 1 ? 1 : -1) * rand(1.05, 1.5) : back + rand(-0.95, 0.95), v = (side ? rand(150, 240) : rand(200, 380)) * m, L = rand(0.2, 0.36);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: L, max: L, size: 1, kind: 'spl', ramp, big: i % 3 === 0 });
  }
}
const HIT_CHIP = ['#4a5361', '#7f8a98', '#b9c2cc'];   // shared steel ramp (tools/art/onramps.py R['steel'])
const WINE_DROP = ['#6a2630', '#7d2f3a', '#571e28'];   // Dec 16: dark wine only, never danger-red, for tagged flesh hits
function kickDecay(e, dt) {
  if (e.jit > 0) e.jit -= dt;
  // badly hurt enemies smoke and spit the odd spark, so you can see which one is about to go
  if (!e.boss && !e.part && e.maxhp >= 6 && e.hp < e.maxhp * 0.4 && e.hp > 0 && parts.length < 900 && Math.random() < dt * 9) {
    parts.push({ x: e.x + rand(-6, 6), y: e.y + rand(-4, 4), vx: rand(-6, 6), vy: rand(-14, -4), life: rand(0.35, 0.6), max: 0.6, size: rand(2.5, 4.5), kind: 'smoke' });
    if (Math.random() < 0.3) parts.push({ x: e.x + rand(-5, 5), y: e.y, vx: rand(-60, 60), vy: rand(-40, 30), life: 0.2, max: 0.2, kind: 'hs' });
  }
  if (e.kbx || e.kby) { const k = Math.exp(-dt * 16); e.kbx *= k; e.kby *= k; if (Math.abs(e.kbx) + Math.abs(e.kby) < 0.05) e.kbx = e.kby = 0; } }

// armour cracks open as it loses health: up to four jagged cracks, glowing hot near the end
function drawCracks(e) {
  if (!e.armor || !(e.maxhp > 0) || e.invuln) return;
  const lv = Math.min(4, Math.floor((1 - e.hp / e.maxhp) * 5));
  if (lv <= 0) return;
  const R = e.boxes[0][2], seed = e.crk || (e.crk = 1 + Math.floor(Math.random() * 997));
  ctx.save(); ctx.translate(e.x, e.y); const pa = PX_ART; PX_ART = true;
  for (let pass = 0; pass < 2; pass++) {
    if (pass && lv < 3) break;
    // Dec 7, hit feedback art step: ink cracks one art pixel wide (rule 3's ink), and the hot ones glow fire-ramp orange
    // along their inner run only, so the ink still shows past them
    ctx.fillStyle = ctx.strokeStyle = pass ? '#ff8c26' : '#0c0e12';
    ctx.lineWidth = pass ? 0.6 : 1.4;
    for (let i = 0; i < lv; i++) {
      const a = hash(seed + i * 31) * TAU; let r0 = R * 0.2, px = Math.cos(a) * r0, py = Math.sin(a) * r0;
      if (!PIX) { ctx.beginPath(); ctx.moveTo(px, py); }
      for (let k = 1; k <= (pass && PIX ? 2 : 3); k++) {
        const rr = R * (0.2 + 0.27 * k), aa = a + (hash(seed + i * 31 + k) - 0.5) * 0.7, nx = Math.cos(aa) * rr, ny = Math.sin(aa) * rr;
        if (PIX) pxLine(px, py, nx, ny, pass ? 0.5 : 1); else ctx.lineTo(nx, ny);
        px = nx; py = ny;
      }
      if (!PIX) ctx.stroke();
    }
  }
  PX_ART = pa; ctx.restore();
}

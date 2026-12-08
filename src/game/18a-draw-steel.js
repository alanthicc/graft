// ---------- drawing: the steel-and-veins set (v19) ----------
// Every ship is hard steel plating lit from the upper left, with red graft veins and a heart showing through.
// Each function returns false when its art is missing, so the older drawing takes over.
const VEIN_DK = '#3a0d16', VEIN = '#b3243a', VEIN_HI = '#ff5a6e';
function vein(x0, y0, x1, y1, w, ph) {
  ctx.fillStyle = fc(VEIN_DK); tLine(x0, y0, x1, y1, (w || 1) * 2);
  ctx.fillStyle = fc(VEIN); tLine(x0, y0, x1, y1, w || 1);
  if (ph !== undefined) { const u = ((t * 0.8 + ph) % 1); ctx.fillStyle = fc(VEIN_HI); tDisc(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 0.8); }
}
function heartGlow(x, y, r, a) { glowDot(x, y, r, 'rgba(255,90,110,' + clamp(a, 0, 1).toFixed(2) + ')'); }

// Dec 1: the Gemini bloom's spin frames cover a whole turn (its tendril breaks the five-way symmetry); must match export.py
const BLOOM_FR = 75, BLOOM_ARC = TAU, HUSK_FR = 8;
function steelDrone(e) {
  if (!artOk('st_drone')) return false;
  // v34: drawn upright and pixel-snapped, so its edges stay steady; it bobs a pixel instead of tilting
  const ph = e.x0 || 0, by = Math.round(Math.sin(e.t * 3 + ph) * 0.9) * 0.5;
  // Dec 7 (one enemy look per stage): Stage 2 is the Matriarch's nest, so its drones are her hatchlings. Their eyes
  // glow red on their own, without the pink heart dot, so they never read as the pink enemy orbs
  const s2 = stageN === 2 && artOk('st_drone_s2'), k = s2 ? 'st_drone_s2' : 'st_drone';
  // Dec 7 (Pat: "Add flames"): the redrawn drone's twin engines burn the Halberd fleet's blue, flickering behind the nozzles
  if (!s2) {
    const fl = 'st_drone_fl' + (Math.floor(t * 20 + ph * 3) & 1);
    if (artOk(fl)) spr(fl, e.x, e.y + by - 37.5 / ENEMY_S, 1, 0);
    for (const sx of [-1, 1]) glowDot(e.x + sx * 3.5, e.y + by - 30, 4.5 + Math.sin(t * 24 + sx + ph), 'rgba(110,170,255,0.45)');
  }
  spr(k, e.x, e.y + by, 1, 0);
  sprGlow(k + '_glow', e.x, e.y + by, 1, 0, (s2 ? 0.25 : 0.5) + (s2 ? 0.2 : 0.4) * Math.sin(e.t * 7 + ph));
  if (!s2) heartGlow(e.x, e.y, 7.5, 0.35 + 0.25 * Math.sin(e.t * 7 + ph));
  return true;
}
function steelSower(e) {
  if (!artOk('st_sower4_f0')) return false;
  // Dec 7 (Pat's Gemini seed-layer, gemini_sower4.py): six armour petals on rams round the seed chamber, lifted shut
  // as it drops in and climbs away, swung open while it sows (drawn frames, 0 shut to 6 open); the core is (e.x, e.y)
  const op = sowerOpen(e), fr = Math.round(op * 6);
  const fl = 'st_sower4_fl' + (Math.floor(t * 20 + e.x * 0.1) & 1); if (artOk(fl)) spr(fl, e.x, e.y, 1, 0);
  spr('st_sower4_f' + fr, e.x, e.y, 1);
  const pu = sowerPulse(e);
  sprGlow('st_sower4_f' + fr + '_glow', e.x, e.y, 1, 0, 0.35 + 0.55 * op + 0.35 * pu);
  heartGlow(e.x, e.y, 10, 0.1 + 0.3 * op + 0.35 * pu);
  return true;
}
// how far the sower's blades are open. Dec 3 (Pat: "it looks like it's dancing"): the blades used to swing open and
// shut for every volley; now they open once, slowly, before the first volley, stay open while it sows, and close as
// it leaves. Each volley shows as a pulse of the eye's glow instead.
function sowerOpen(e) {
  const ss = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
  return ss((e.t - 0.2) / 0.6) * ss((8.4 - e.t) / 0.6);
}
function sowerPulse(e) {
  if (e.mode === 'helix') return 0.5 + 0.5 * Math.sin(e.t * 9);
  if (e.shotT === undefined) return 0;                        // the briar wheel (a gauntlet pod) keeps no volley clock
  const per = e.mode === 'rose' ? 1.5 : 1.15, since = per - e.shotT;
  return e.t > 0.8 && e.t < 8.2 ? Math.max(0, 1 - since / 0.35) : 0;
}
// Dec 7: the needler redrawn at 1.25x (gemini_needler3.py); its wings are drawn fold frames turned about each hinge
// at art size (art rule 1), so the game picks the nearest frame instead of turning the sprite
const NEEDLER_FOLD = [-0.4, -0.3, -0.2, -0.1, -0.04, 0, 0.04, 0.08, 0.14, 0.2];
function steelNeedler(e) {
  if (!artOk('st_needler') || !artOk('st_needler_wL_f0')) return false;
  const warn = e.phase === 1 && e.t < 0.35, by = e.y + Math.sin(e.t * 4) * 0.4;
  // blades breathe while it hovers in, spread level to brace as it locks on, and tuck in along the gun for the dive
  const fold = e.phase === 0 ? 0.06 * Math.sin(e.t * 5) : e.phase === 1 ? 0.2 * Math.min(1, e.t * 6) : 0.2 - 0.6 * Math.min(1, (e.t - 0.7) * 7);
  let fi = 0;
  for (let i = 1; i < NEEDLER_FOLD.length; i++) if (Math.abs(NEEDLER_FOLD[i] - fold) < Math.abs(NEEDLER_FOLD[fi] - fold)) fi = i;
  const fl = 'st_needler_fl' + (Math.floor(t * 20 + e.x * 0.1) & 1);     // engine flames, as the drone's
  if (artOk(fl)) spr(fl, e.x, by, 1, 0);
  for (const sx of [-1, 1]) glowDot(e.x + sx * 4.4, by - 32, 4.5 + Math.sin(t * 24 + sx + e.x), 'rgba(110,170,255,0.45)');
  for (const s of ['L', 'R']) { spr('st_needler_w' + s + '_f' + fi, e.x, by, 1); sprGlow('st_needler_w' + s + '_f' + fi + '_glow', e.x, by, 1, 0, 0.6); }
  spr('st_needler', e.x, by, 1);
  sprGlow('st_needler_glow', e.x, by, 1, 0, 0.55 + 0.35 * Math.sin(e.t * 6) + (warn ? 0.8 : 0));
  if (warn && Math.floor(t * 20) % 2) glowDot(e.x, by + 30, 9, 'rgba(255,80,90,0.9)');   // at the muzzle
  return true;
}
function steelBloom(e) {
  if (!artOk('st_bloom')) return false;
  // v34: the spin plays drawn frames (BLOOM_FR steps of BLOOM_ARC) instead of rotating a bitmap
  const sp = e.sp ?? e.t * 2.2, w = e.wind || 0, sc = 1 + w * w * 0.28;
  const fr = Math.floor(sp / BLOOM_ARC * BLOOM_FR) % BLOOM_FR, rot = fr * BLOOM_ARC / BLOOM_FR, key = 'st_bloom_r' + fr;
  if (artOk(key)) spr(key, e.x, e.y, sc, 0); else spr('st_bloom', e.x, e.y, sc, sp);
  sprGlow('st_bloom_glow', e.x, e.y, sc, rot || 0.0001, 0.6 + 0.3 * Math.sin(t * 8 + e.x) + w * 0.6);
  glowDot(e.x, e.y, 6 + w * w * 10, 'rgba(255,' + Math.round(170 - w * 60) + ',' + Math.round(60 + w * 120) + ',' + (0.3 + 0.2 * Math.sin(t * (8 + w * 22) + e.x) + w * 0.35).toFixed(2) + ')');   // v43: an amber gem; v47 it flushes pink and pulses fast as it winds up
  return true;
}
function steelHusk(e) {
  if (!artOk('st_husk')) return false;
  ctx.save(); ctx.translate(e.x, e.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; bioDisc(3, 4, 23);
  const hk = 'st_husk_f' + (Math.floor((e.t || 0) * 0.6 / (TAU / 6) * HUSK_FR) % HUSK_FR);   // v34: the inner gun ring turns
  spr(artOk(hk) ? hk : 'st_husk', 0, 0, 1);
  sprGlow('st_husk_glow', 0, 0, 1, 0, 0.45 + 0.3 * Math.sin(t * 3 + e.x));
  const a = aim(e.x, e.y), hot = thornsOn(), ix = Math.cos(a) * 2.2, iy = Math.sin(a) * 2.2;
  glowDot(ix, iy, 11, hot ? 'rgba(255,60,80,0.8)' : 'rgba(255,90,110,0.6)');
  ctx.fillStyle = fc(hot ? '#ff3b4e' : '#ff5a6e'); bioDisc(ix, iy, 3.6);
  ctx.fillStyle = fc('#1e070c');
  const sx = -Math.sin(a) * 2.6, sy = Math.cos(a) * 2.6; bioLine(ix - sx, iy - sy, ix + sx, iy + sy, 1.2);
  ctx.fillStyle = fc('#ffb0b8'); ctx.fillRect(Math.round((ix - 1.6) * PXS) / PXS, Math.round((iy - 1.6) * PXS) / PXS, 1 / PXS, 1 / PXS);
  spr('st_husk_gun', 0, 0, 1, a - Math.PI / 2);
  sprGlow('st_husk_gun_glow', 0, 0, 1, a - Math.PI / 2, hot ? 1 : 0.5);
  ctx.restore();
  return true;
}

function lerpAng(a, b, u) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * u; }

// ---------- grafted seeds as slim shards pointing outward ----------
// The core must stay readable, so seeds are thin and dim near the hull and brighten as they ripen.
function drawSeedShards(cx, cy, list) {
  for (const g of list) {
    const [x, y] = g.pos, ripe = g.age >= RIPE_TIME, a = Math.atan2(y - cy, x - cx), c = Math.cos(a), s = Math.sin(a);
    const alpha = (g.ring === 0 ? 0.62 : g.ring === 1 ? 0.82 : 1) * (g.fly > 0 ? 0.8 : 1);
    ctx.globalAlpha = alpha;
    const sq = 1 - 0.4 * (g.bite || 0), L0 = 2.6 * sq, L1 = (ripe ? 4.2 : 3.4) * sq;
    if (g.bite > 0) glowDot(x, y, 4 + 4 * g.bite, `rgba(255,170,200,${0.6 * g.bite})`);
    ctx.fillStyle = fc('rgba(12,14,18,0.9)'); tLine(x - c * (L0 + 0.5), y - s * (L0 + 0.5), x + c * (L1 + 0.5), y + s * (L1 + 0.5), 2.2);
    ctx.fillStyle = graftColor(g, 1); tLine(x - c * L0, y - s * L0, x + c * 0.4, y + s * 0.4, 1.8); tLine(x, y, x + c * L1, y + s * L1, 1);
    ctx.fillStyle = fc(ripe ? '#fff1d6' : '#eafff1'); tDisc(x + c * (L1 - 0.4), y + s * (L1 - 0.4), 0.5);
    ctx.globalAlpha = 1;
  }
  // every shard carries one point of light at its tip: green while fresh, a pulsing amber once ripe
  for (const g of list) {
    const [x, y] = g.pos, a = Math.atan2(y - cy, x - cx), ripe = g.age >= RIPE_TIME, L = ripe ? 4.2 : 3.4;
    const tx = x + Math.cos(a) * L, ty = y + Math.sin(a) * L, pu = ripe ? 0.75 + 0.25 * Math.sin(t * 8 + g.slot) : 0.8;
    glowDot(tx, ty, ripe ? 5.5 : 4.2, ripe ? `rgba(255,190,90,${0.55 * pu})` : `rgba(120,255,170,${0.45 * pu})`);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = ripe ? '#ffe2a8' : '#c8ffdc'; tDisc(tx, ty, ripe ? 1.1 : 0.9);
  }
  ctx.globalCompositeOperation = 'source-over';
}

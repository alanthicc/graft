// ---------- drawing: ship, core and shell ----------
let FL = false;
const fc = (c) => FL ? (typeof FL === 'number' ? liftHex(c, FL) : '#ffffff') : c;   // Dec 7: a struck enemy's drawn parts lift up their ramps like its sprites
// The GRAFT fighter: a sleek interceptor whose plating has been torn open by a grafted alien organ.
// The organ wraps the core (drawn on top by drawCore), beats like a heart and sends glowing veins into the hull.
// The more of the shell is grafted, the brighter the veins burn; a full graft makes the whole organ flare.
// Banking: when the ship slides sideways it rolls into the turn. Two frames each way are made from the hull art
// once it loads: the wing dipping into the turn narrows and darkens, the wing rising out of it widens a touch and
// catches the light. SHIP_BANK (-2..2) picks the frame and is set only while the player's own ship is drawn.
let SHIP_BANK = 0;
const BANK_DEG = 15;
// v36: roll frames (tools/art/steel/roll.py) turn the hull about its long axis in 15 degree steps, level to
// belly-up, mirrored for the other way. SHIP_ROLL (radians) picks one: banks go to 60 degrees at full slide, and the
// victory corkscrew runs through the whole set. Set only while the player's own ship is drawn.
let SHIP_ROLL = 0;
const BANK_MAX = Math.PI / 3, ROLL_STEP = Math.PI / 12;
function rollArt() { return artOk(shipKey() + '_r1'); }
function rollPick(a) {
  a = ((a % TAU) + TAU) % TAU; if (a > Math.PI) a -= TAU;
  const i = Math.min(12, Math.round(Math.abs(a) / ROLL_STEP)), th = i * ROLL_STEP;
  return { i, mir: a < 0, th, c: Math.cos(th), sn: Math.sin(th) };
}
// v35: the jet is clean in Stage 1 and the graft takes more of it each stage (tools/art/fx/possessed.py jet_stages)
// Dec 4: the Spire has its own jet (Pat's Gemini picture), sleeker than the shared one, and so has the Pike (Pat's
// dart, in bronze with dark gold panels). Dec 5: the Mantis too (Pat's pronged jet with its wings flipped forward).
// Dec 6: and the Halo (Pat's Gemini jet, tinted deep violet), and the rebuilt Lancer (Pat's Gemini jet)
function shipKey() { if (SHIP === SPIRE && artOk('sp_ship')) return 'sp_ship'; if (SHIP === PIKE && artOk('pk_ship')) return 'pk_ship'; if (SHIP === MANTIS && artOk('sm_ship')) return 'sm_ship'; if (SHIP === 2 && artOk('sh_ship')) return 'sh_ship'; if (SHIP === 0 && artOk('sv_ship')) return 'sv_ship'; if (SKIN && skinKey('st_ship') !== 'st_ship') return 'st_ship'; const n = (state === 'title' || state === 'attract') ? 1 : clamp(stageN | 0, 1, 5); return n > 1 && artOk('st_ship_s' + n) ? 'st_ship_s' + n : 'st_ship'; }
function bankKey(L) { return skinKey(shipKey()) + '_b' + (L < 0 ? 'm' : 'p') + Math.abs(L); }
function bankFrame(im, L) {
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, th = L * BANK_DEG * Math.PI / 180, c = Math.cos(th), sk = 0.12 * Math.sin(th);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); if (!g || !g.drawImage) return null;
  g.imageSmoothingEnabled = false;
  // where each source column lands: squeezed by the roll, the rising side (left when banking right) a little wider
  const cx = w / 2, fwd = []; for (let xs = 0; xs < w; xs++) { const u = (xs + 0.5 - cx) / cx; fwd.push(cx + u * c * (1 - sk * u) * cx); }
  for (let xd = 0; xd < w; xd++) {
    let best = -1, bd = 0.75; for (let xs = 0; xs < w; xs++) { const d = Math.abs(fwd[xs] - (xd + 0.5)); if (d < bd) { bd = d; best = xs; } }
    if (best >= 0) g.drawImage(im, best, 0, 1, h, xd, 0, 1, h);
  }
  // shade the dipping wing, light the rising one
  g.globalCompositeOperation = 'source-atop';
  const k = Math.abs(L) / 2, dn = L > 0 ? 1 : -1, gr = g.createLinearGradient(0, 0, w, 0);
  const dark = 'rgba(8,10,20,' + (0.42 * k).toFixed(3) + ')', clear = 'rgba(8,10,20,0)', lite = 'rgba(225,238,255,' + (0.16 * k).toFixed(3) + ')';
  if (dn > 0) { gr.addColorStop(0, lite); gr.addColorStop(0.42, 'rgba(225,238,255,0)'); gr.addColorStop(0.55, clear); gr.addColorStop(1, dark); }
  else { gr.addColorStop(0, dark); gr.addColorStop(0.45, clear); gr.addColorStop(0.58, 'rgba(225,238,255,0)'); gr.addColorStop(1, lite); }
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  return cv;
}
function shipBankArt() {
  const K = skinKey(shipKey()); PB.bankTried = PB.bankTried || {};
  if (!artOk(K) || SPR[bankKey(1)] || PB.bankTried[K]) return;
  PB.bankTried[K] = true;
  try {
    for (const L of [-2, -1, 1, 2]) {
      const im = bankFrame(SPR[K].im, L); if (!im) return;
      SPR[bankKey(L)] = { im, w: SPR[K].w, h: SPR[K].h, ok: true, white: whiteOf(im) }; ART_DIM[bankKey(L)] = ART_DIM[K];
    }
  } catch (e) { /* no banking frames: the level ship is drawn */ }
}
function drawShip(x, y, s) {
  ctx.save(); ctx.translate(x, y); if (s) ctx.scale(s, s);
  const SS = artOk('st_ship') ? SHIP_S : 1, PQ = PXS * SS; if (SS !== 1) ctx.scale(SS, SS);
  const fill = (typeof graftCount === 'function' && state !== 'title') ? graftCount() / 36 : 0.35;
  const pump = state === 'title' ? 0 : gfPump;
  const hot = Math.min(1, fill + fullGlow * 0.6 + pump * 0.3);
  const beatRate = 1.6 + hot * 1.6 + fullGlow + (state === 'title' ? 0 : gfRunHeat * 2.4);
  const ph = (t * beatRate) % 1, beat = Math.exp(-Math.pow((ph - 0.08) / 0.05, 2)) + 0.6 * Math.exp(-Math.pow((ph - 0.26) / 0.05, 2)) + pump * 0.5;
  // Pat's painted hull (art/source/ship_whole.jpg) in three layers: hull, a beating organ, and pulsing glow.
  // The code-drawn hull further down is the fallback.
  const steel = artOk('st_ship'), art = !steel && artOk('ship_hull');
  // plasma engines
  const RP = steel && SHIP_ROLL && rollArt() ? rollPick(SHIP_ROLL) : null;
  const SPI = steel && SHIP === SPIRE && artOk('sp_ship');   // the Spire's jet: its two bells sit wide and low
  const PKJ = steel && SHIP === PIKE && artOk('pk_ship');    // the Pike's dart: two slim nozzles under the tail
  const MTJ = steel && SHIP === MANTIS && artOk('sm_ship');  // the Mantis's jet: two bells under its flipped wings
  const HLJ = steel && SHIP === 2 && artOk('sh_ship');      // the Halo's jet: two engines set wide apart
  const LCJ = steel && SHIP === 0 && artOk('sv_ship');      // the Lancer's jet: two slim nozzles under the tail
  const SPJ = SPI || PKJ || MTJ || HLJ || LCJ;   // a ship with its own jet: no shared glow or wing lights
  const EX = (SPI ? 3.6 : PKJ ? 3.9 : MTJ ? 4.07 : HLJ ? 5.35 : LCJ ? 4.45 : steel ? 2.4 : art ? 5.4 : 4) * (RP ? Math.max(0.15, Math.abs(RP.c)) * (RP.mir ? -1 : 1) : 1), EY = SPI ? 19.6 : PKJ ? 18.6 : MTJ ? 18.3 : HLJ ? 21.7 : LCJ ? 24.0 : steel ? 18 : art ? 15 : 13, EW = SPI ? 1.3 : PKJ ? 1.2 : MTJ ? 1.5 : HLJ ? 1.2 : LCJ ? 1.0 : steel ? 1.5 : art ? 2.2 : 1.8;
  ctx.globalCompositeOperation = 'lighter';
  const noJets = steel && s === undefined && lpArt() && (lpBellOn() || lpPodOn(0) || lpPodOn(1));   // the bell's or the pods' flames take over
  for (const ex of [-EX, EX]) {
    if (noJets) continue;
    const fl = (art || steel ? 12 : 9) + Math.sin(t * 40 + ex) * 1.5 + Math.random() * 2;
    if (PIX) {
      // pixel flame: rows one pixel tall, narrowing and cooling from white through cyan to deep blue
      const rows = Math.round(fl * PQ), p = 1 / PQ;
      for (let i = 0; i < rows; i++) {
        const k = i / rows, hw = Math.max(p / 2, Math.round(EW * (1 - k) * PQ) / PQ);
        ctx.fillStyle = k < 0.22 ? '#eafcff' : k < 0.5 ? '#5ac8ff' : k < 0.78 ? '#2f6bff' : '#1b2fa8';
        if (k > 0.78 && (i + Math.floor(t * 30)) % 2) continue;
        ctx.fillRect(Math.round((ex - hw) * PQ) / PQ, Math.round(EY * PQ) / PQ + i * p, Math.max(p, hw * 2), p);
      }
      continue;
    }
    const eg = ctx.createLinearGradient(0, EY, 0, EY + fl);
    eg.addColorStop(0, 'rgba(220,250,255,0.95)'); eg.addColorStop(0.35, 'rgba(90,200,255,0.75)'); eg.addColorStop(1, 'rgba(40,90,255,0)');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.moveTo(ex - EW, EY); ctx.lineTo(ex + EW, EY); ctx.lineTo(ex, EY + fl); ctx.closePath(); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  if (steel) {
    // v19 steel hull with an open chamber; the heart beats inside it, around the hitbox core
    if (RP) {
      // a rolled frame; the glow and heart sit on the raised spine, so they slide toward the far side and narrow,
      // and they are hidden once the belly comes round
      const K = shipKey();
      if (RP.mir) ctx.scale(-1, 1);
      spr(RP.i ? K + '_r' + RP.i : K, 0, 0, 1);
      if (RP.c > 0.2) {
        ctx.translate(3.4 * RP.sn, 0); ctx.scale(RP.c, 1);
        sprGlow('st_ship_glow', 0, 0, 1, 0, (0.45 + hot * 0.6 + beat * 0.3 + fullGlow * 0.8) * (0.5 + 0.5 * RP.c));
        spr('st_heart', 0, 0, 1 + beat * 0.2 + fullGlow * 0.06);
        sprGlow('st_heart_glow', 0, 0, 1 + beat * 0.2, 0, 0.35 + hot * 0.4 + beat * 0.55 + fullGlow * 0.6);
        for (const sd of [-1, 1]) { const blink = Math.floor(t * 2.5 + (sd > 0 ? 0.5 : 0)) % 2 === 0; if (blink) glowDot(sd * 13.9, 7.8, 2.6, 'rgba(140,250,255,0.9)'); }
      }
      ctx.restore(); return;
    }
    shipBankArt();
    const L = SHIP_BANK && artOk(bankKey(SHIP_BANK)) ? SHIP_BANK : 0, bc = Math.cos(L * BANK_DEG * Math.PI / 180);
    spr(L ? bankKey(L) : shipKey(), 0, 0, 1);
    // the glow and the heart roll with the hull
    if (L) { ctx.save(); ctx.scale(bc, 1); }
    if (!SPJ) sprGlow('st_ship_glow', 0, 0, 1, 0, (0.45 + hot * 0.6 + beat * 0.3 + fullGlow * 0.8) * (L ? 0.85 : 1));
    spr('st_heart', 0, 0, 1 + beat * 0.2 + fullGlow * 0.06);
    sprGlow('st_heart_glow', 0, 0, 1 + beat * 0.2, 0, 0.35 + hot * 0.4 + beat * 0.55 + fullGlow * 0.6);
    if (!SPJ) for (const sd of [-1, 1]) { const blink = Math.floor(t * 2.5 + (sd > 0 ? 0.5 : 0)) % 2 === 0; if (blink) glowDot(sd * 13.9, 7.8, 2.6, 'rgba(140,250,255,0.9)'); }
    if (L) ctx.restore();
    ctx.restore(); return;
  }
  if (art) {
    spr('ship_hull', 0, 0, 1);
    const od = ART_DIM.ship_organ;
    if (od) spr('ship_organ', od.ax, od.ay, 1 + beat * 0.07 + fullGlow * 0.04);
    sprGlow('ship_hull_glow', 0, 0, 1, 0, 0.35 + hot * 0.6 + beat * 0.35 + fullGlow * 0.8);
    for (const sd of [-1, 1]) { const blink = Math.floor(t * 2.5 + (sd > 0 ? 0.5 : 0)) % 2 === 0; if (blink) glowDot(sd * 17.6, 13, 3, 'rgba(140,250,255,0.9)'); }
  }
  if (!art) {
  // swept wings with angled tips
  for (const sd of [-1, 1]) {
    ctx.save(); ctx.scale(sd, 1);
    const wg = ctx.createLinearGradient(4, 0, 17, 8);
    wg.addColorStop(0, '#7d8a9a'); wg.addColorStop(1, '#3b4552');
    ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(4.2, -2); ctx.lineTo(17, 6.5); ctx.lineTo(16.2, 10); ctx.lineTo(6, 8.5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(230,240,250,0.55)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(4.2, -2); ctx.lineTo(17, 6.5); ctx.stroke();
    ctx.strokeStyle = 'rgba(10,16,22,0.6)'; ctx.beginPath(); ctx.moveTo(8, 2.5); ctx.lineTo(9, 8.8); ctx.stroke();
    // canards
    ctx.fillStyle = '#9aa7b6'; ctx.beginPath(); ctx.moveTo(2.8, -10); ctx.lineTo(7, -6.5); ctx.lineTo(3.4, -5.5); ctx.closePath(); ctx.fill();
    // wingtip running light
    const blink = Math.floor(t * 2.5 + (sd > 0 ? 0.5 : 0)) % 2 === 0;
    ctx.fillStyle = blink ? '#8ff6ff' : '#2c6f7a'; ctx.fillRect(15.6, 6.6, 1.4, 1.4);
    ctx.restore();
  }
  // engine nacelles
  ctx.fillStyle = '#4a5562';
  for (const ex of [-4, 4]) { ctx.beginPath(); ctx.moveTo(ex - 2.4, 6); ctx.lineTo(ex + 2.4, 6); ctx.lineTo(ex + 2, 13.5); ctx.lineTo(ex - 2, 13.5); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#9fe8ff'; for (const ex of [-4, 4]) ctx.fillRect(ex - 1.6, 12.6, 3.2, 1);
  // fuselage
  const hg = ctx.createLinearGradient(-6, 0, 6, 0);
  hg.addColorStop(0, '#46525f'); hg.addColorStop(0.42, '#e8eef4'); hg.addColorStop(0.6, '#c6d0da'); hg.addColorStop(1, '#3e4955');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(2.8, -12); ctx.lineTo(4.6, -2); ctx.lineTo(6, 8); ctx.lineTo(3.4, 13); ctx.lineTo(-3.4, 13); ctx.lineTo(-6, 8); ctx.lineTo(-4.6, -2); ctx.lineTo(-2.8, -12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(12,18,24,0.55)'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.moveTo(-3.6, -6); ctx.lineTo(3.6, -6); ctx.moveTo(-5.6, 9); ctx.lineTo(5.6, 9); ctx.moveTo(0, -18); ctx.lineTo(0, -14); ctx.stroke();
  // canopy
  const cg = ctx.createLinearGradient(0, -15, 0, -8);
  cg.addColorStop(0, '#0d2633'); cg.addColorStop(1, '#16495c');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(0, -11.5, 1.9, 4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(160,240,255,0.8)'; ctx.fillRect(-0.9, -14, 0.8, 2.2);
  // torn plating around the organ
  ctx.fillStyle = '#151b21';
  ctx.beginPath();
  const tear = [[-5.6, 1], [-4.2, -3.6], [-2.2, -2.4], [-1, -5.2], [1.2, -3], [3.4, -4.4], [4.4, -0.6], [6, 2.4], [4.6, 5], [5.2, 7.6], [2, 6.4], [0.4, 8.8], [-1.8, 6.6], [-4, 8], [-4.4, 4.6], [-6.4, 4]];
  tear.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fill();
  // the organ, beating
  const sc = 1 + beat * 0.07;
  ctx.save(); ctx.translate(0, 1.6); ctx.scale(sc, sc);
  const og = ctx.createRadialGradient(-1.2, -1.6, 0.5, 0, 0, 6.2);
  og.addColorStop(0, '#ffd2dc'); og.addColorStop(0.45, '#e2708f'); og.addColorStop(1, '#5e1a33');
  ctx.fillStyle = og;
  ctx.beginPath(); ctx.moveTo(-4.6, -0.5);
  ctx.bezierCurveTo(-4.8, -4.6, -0.8, -5.4, 0.4, -3.6); ctx.bezierCurveTo(1.6, -5.6, 5.4, -4, 4.8, 0);
  ctx.bezierCurveTo(5, 3.6, 2, 5.6, 0, 5.4); ctx.bezierCurveTo(-2.4, 5.6, -4.8, 3.2, -4.6, -0.5); ctx.fill();
  ctx.strokeStyle = 'rgba(80,10,30,0.7)'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.moveTo(-2.6, -3); ctx.quadraticCurveTo(-1, 0, -2.2, 3.6); ctx.moveTo(2.8, -2.6); ctx.quadraticCurveTo(1.4, 0.6, 2.4, 3.8); ctx.stroke();
  ctx.restore();
  // tendril gripping the left wing root
  ctx.strokeStyle = '#b4566f'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, 3); ctx.bezierCurveTo(-7, 2, -9, 5.5, -11.5, 4.6); ctx.bezierCurveTo(-13, 4, -12, 7.4, -9.6, 7.2); ctx.stroke();
  ctx.lineCap = 'butt';
  }
  // veins into the hull and wing, glowing with how much is grafted (the painted hull has its own)
  ctx.globalCompositeOperation = 'lighter';
  if (!art) {
  const va = 0.25 + hot * 0.55 + beat * 0.2;
  ctx.strokeStyle = 'rgba(255,120,170,' + Math.min(1, va).toFixed(2) + ')'; ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(3.4, 0); ctx.quadraticCurveTo(7, 1, 10, 4.4); ctx.lineTo(13.5, 7.4);
  ctx.moveTo(8, 2.6); ctx.quadraticCurveTo(9, 6, 8, 8.4);
  ctx.moveTo(-1, 6); ctx.quadraticCurveTo(-3, 9, -4, 12.6);
  ctx.moveTo(0.6, -3.6); ctx.quadraticCurveTo(1.4, -7, 0.6, -9.6);
  ctx.stroke();
  }
  // nodules on the right wing light up ring by ring
  const rc = state !== 'title' && typeof ringCount === 'function' ? [ringCount(0) > 0, ringCount(1) > 0, ringCount(2) > 0] : [true, false, false];
  (art ? [[6.5, -1.3], [6.5, 0.8], [6.2, 4.1], [4.4, -3.9]] : [[9.6, 4.6], [12, 6.2], [14.2, 7.6]]).forEach(([nx, ny], i) => {
    const on = (i < 3 && rc[i]) || fullGlow > 0;
    if (PIX) { pxGlow(nx, ny, on ? 3.4 : 1.8, on ? 'rgba(255,215,140,0.95)' : 'rgba(150,80,90,0.5)'); return; }
    const ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, on ? 3.4 : 1.6);
    ng.addColorStop(0, on ? 'rgba(255,215,140,0.95)' : 'rgba(150,80,90,0.5)'); ng.addColorStop(1, 'rgba(255,140,80,0)');
    ctx.fillStyle = ng; ctx.beginPath(); ctx.arc(nx, ny, on ? 3.4 : 1.6, 0, TAU); ctx.fill();
  });
  // organ glow: steady with the graft level, flaring on a full graft
  const gr = 7 + hot * 6 + fullGlow * 10 + beat * 2;
  if (PIX) pxGlow(0, 1.6, gr, 'rgba(255,130,175,' + (0.22 + hot * 0.3 + fullGlow * 0.3).toFixed(2) + ')'); else {
  const gg = ctx.createRadialGradient(0, 1.6, 0, 0, 1.6, gr);
  gg.addColorStop(0, 'rgba(255,130,175,' + (0.22 + hot * 0.3 + fullGlow * 0.3).toFixed(2) + ')'); gg.addColorStop(1, 'rgba(255,80,140,0)');
  ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 1.6, gr, 0, TAU); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}
function drawShellAt(cx, cy, list, k) {
  // the Lancer armour draws its own plates (drawArmour); here only the seeds still being reeled in on their tendrils
  if (artOk('st_ship') && lpArt()) { const fly = list.filter(g => g.fly > 0); drawTendrils(cx, cy, fly, k || 1); return drawSeedShards(cx, cy, fly); }
  if (artOk('st_ship')) { drawTendrils(cx, cy, list, k || 1); drawGraftSkin(list); return drawSeedShards(cx, cy, list); }
  if (PIX) return drawShellPix(cx, cy, list, k || 1);
  drawTendrils(cx, cy, list, k || 1); drawGraftSkin(list);
  // Dec 10 (Pat): OLD ORB LOOK, fallback only — this branch runs only when the ship art is missing (?art=0).
  // The live plates are armour sprites (drawArmour) with a bead of light that goes green fresh to amber ripe.
  // The mint-to-amber discs below are the old look, not the live one: do not "fix" their colours.
  // glow
  ctx.globalCompositeOperation = 'lighter';
  for (const g of list) {
    const [x, y] = g.pos, ripe = g.age >= RIPE_TIME;
    ctx.fillStyle = graftColor(g, ripe ? 0.3 + 0.15 * Math.sin(t * 8 + g.slot) : 0.18);
    ctx.beginPath(); ctx.arc(x, y, ripe ? 6.5 : 5.2, 0, TAU); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  // seed cells: membrane, cytoplasm, nucleus
  for (const g of list) {
    const [x, y] = g.pos, ripe = g.age >= RIPE_TIME, r = ripe ? 3.9 : 3.4, a = Math.atan2(y - cy, x - cx);
    ctx.fillStyle = graftColor(g, 0.75);
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.15, r, a, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(240,255,240,0.6)'; ctx.lineWidth = 0.7; ctx.stroke();
    ctx.fillStyle = ripe ? '#a85a12' : '#2f7a52';
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * 0.8, y + Math.sin(a) * 0.8, r * 0.42, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x - r * 0.5, y - r * 0.6, 1.1, 1.1);
  }
}
function liveShell() {
  const list = [];
  for (const ring of rings) for (const g of ring) if (g) { const r = lpRow(lpIndex(g.ring, g.slot)); list.push({ ring: g.ring, slot: g.slot, age: g.age, fly: g.fly, fx: g.fx, fy: g.fy, bite: g.bite || 0, run: g.run || 1, pop: g.pop || 0, regrow: g.regrow, pos: graftPos(g), root: [player.x + r[4] * SHIP_S, player.y + r[5] * SHIP_S] }); }
  return list;
}
// the victory roll: a barrel roll squashes the ship across its width, a spin turns it about its centre
function shipHidden() { return victory && victory.t >= V_DIVE && victory.t < V_BURST; }
function withPose(fn, flat) {
  const p = player, r = flat ? 0 : p.roll || 0, s = p.spin || 0;
  if (!r && !s) return fn();
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(s);
  // the roll narrows the ship to its edge and opens it again mirrored, like a coin turning; the body thickens a
  // touch at the edge so it reads as a solid twisting, not a flat card flipping
  const c = Math.cos(r); ctx.scale(Math.sign(c || 1) * Math.max(0.12, Math.abs(c)), 1 + 0.06 * (1 - Math.abs(c)));
  ctx.translate(-p.x, -p.y); fn(); ctx.restore();
}
const GULL_FORM = false;   // the designed Gull Focus form (sg_focus); kept in the art, switched off Dec 4
const GF_DY = 18;   // how much further down the designed Gull's engines sit than the jet's
let gFormWas = false, gFormT = 0, gFormK = 0;
function gullFormOn() { return gFormK > 0 && SHIP === 1 && artOk('sg_focus'); }
function drawGullForm(x, y, bx) {
  ctx.save(); ctx.translate(x, y); ctx.scale(SHIP_S * (bx || 1), SHIP_S); spr('sg_focus', 0, 0, 1); ctx.restore();
}
function sealedAll() { for (let ri = 0; ri < RING_N.length; ri++) for (let si = 0; si < RING_N[ri]; si++) { const g = rings[ri][si]; if (!g || g.fly > 0) return false; } return true; }
function sealedRing0() { for (let si = 0; si < RING_N[0]; si++) { const g = rings[0][si]; if (!g || g.fly > 0) return false; } return true; }
// Dec 11 (Pat, "Wire it in"): the infected ship, test link only (NEW LOOK  ·  INFECTED SHIP on the title). Pat's Gemini
// v9 prong ship in four stages (clean, light, medium, heavy; tools/art/fx/infected_ship_export.py), its core on the
// player. The Graft spreads from the core as you graft bullets and pulls back as grafts are lost or released.
// No armour plates or folds: the seeds still reel in on their tendrils, then show as the flesh on the hull.
const INF_AT = [1, 10, 22];   // grafts held to reach the light, medium and heavy stage (36 is a full shell)
let infLvl = 0, infFlash = 0;
function infStage() { const n = graftCount(); return n >= INF_AT[2] ? 3 : n >= INF_AT[1] ? 2 : n >= INF_AT[0] ? 1 : 0; }
function drawInfected(p) {
  const X = Math.round(p.x + gfFlinchX), Y = Math.round(p.y + gfFlinchY), al = ctx.globalAlpha;
  // Dec 12 (Pat: "Lets move on with version 3", "push it all to the test build"): in the bio Stage 2 the ship is his
  // Gemini hunter ship v3. Focus is one move: the nose prongs slide shut and the wings fold back over two in-between
  // frames, then it holds; letting go runs the same frames back (tools/art/fx/hunter_v3).
  const lv = state === 'play' ? infStage() : 0;
  if (lv !== infLvl) { if (lv > infLvl) infFlash = 0.2; infLvl = lv; }
  if (infFlash > 0) infFlash = Math.max(0, infFlash - 1 / 60);
  if (victory && victory.thrust > 0) drawCorkBlast(X, Y, victory.thrust, victory.ign || 0);
  // Dec 12: with its Blender bank and roll frames it banks, its sash tails flutter, its trinket chain swings and it
  // rolls through the victory corkscrew (17d-hunter.js); the flat v3 frames stay as the fallback
  const hv = bioLook && artOk('hv_ship0'), hk = hv ? drawHunter(p, X, Y) : null, key = hk || (hv ? 'hv_ship' + Math.round(hvK * 3) : 'iv_ship' + lv);
  if (!hk) { if (ogReady) hvOutline(key, X, Y); spr((hv ? 'hv_fl' : 'iv_fl') + (Math.floor(t * 20) % 2), X, Y, 1, 0); spr(key, X, Y, 1, 0); }
  if (infFlash > 0 && !hv) {   // a stage step: the hull flashes white and fades, so the spread reads as an event
    const k = infFlash / 0.2, m = (ctx.getTransform && ctx.getTransform()) || { a: 1, b: 0 };
    SIL = { col: '#ffffff', base: Math.hypot(m.a, m.b) || 1, rings: [[0, 0.6 * k * k, 'lighter']] };
    try { spr(key, X, Y, 1, 0); } finally { SIL = null; ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = al; }
  }
  ctx.globalAlpha = 1;
  drawShellAt(p.x, p.y, liveShell(), shellK);
  if (hv) hvMemPearls(p, X, Y, 'near');   // Dec 15 v6: near half of the tilted pearl bands over the plates (far half behind hull in drawHunter), under the bullets
  drawGraftLock(p.x, p.y);
  drawBuzz();
  if (relHeld && !relDone && relHeldT > 0.08 && graftCount()) {
    const k = clamp(relHeldT / 0.4, 0, 1);
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2;
    if (PIX) { ctx.fillStyle = '#ffb347'; pxArc(p.x, p.y, 38 * shellK, -Math.PI / 2, -Math.PI / 2 + k * TAU, 1.5); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, 38 * shellK, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke(); }
    const pv = previewRelease(true);
    txtPix('+' + pv.pts + (pv.n >= 12 ? '  CHAIN+' : ''), p.x, p.y - 44 * shellK, 9, pv.n >= 12 ? '#b8ffcf' : '#ffd79a', 'center');
  }
}
function drawPlayer() {
  const p = player;
  if (!infShip) drawArmourFx(); spDrawFx();   // the infected ship has no plates to tear away
  if (!p.alive || shipHidden()) return;
  if (p.inv > (p.invRing || 0) + 1e-6 && Math.floor(t * 18) % 2 === 0) ctx.globalAlpha = 0.4;   // a ring lock's safety (invRing) doesn't blink
  SHIP_BANK = p.roll || p.spin ? 0 : Math.round(clamp(p.bank || 0, -1, 1) * 2);
  if (infShip && artOk('iv_ship0')) { SHIP_BANK = 0; drawInfected(p); return; }
  const RA = rollArt(); SHIP_ROLL = RA ? (p.roll || clamp(p.bank || 0, -1, 1) * BANK_MAX) : 0;
  // v38: the Lancer armour, rings 1 and 2 under the hull and ring 0 over it, squeezed with the hull as it banks
  const shell = liveShell(), X = p.x + gfFlinchX, Y = p.y + gfFlinchY, bx = p.roll || p.spin ? 1 : Math.max(0.6, Math.cos(clamp(p.bank || 0, -1, 1) * BANK_MAX * 0.8));
  const al = ctx.globalAlpha;
  // Dec 4 (Pat's Gemini picture): a fully armoured Gull ends its fold on its designed Focus form (sg_focus, from
  // tools/art/fx/lancer/gull_focus.py) instead of the folded plates; a white glint hides the swap each way
  const gform = gullFormOn();
  // v40 overgrowth ready: a gold outline breathing round the ship and its armour (it was a ring round the shell)
  if (ogReady && artOk('st_ship')) drawOutline(X, Y, shell, bx, RA, al);
  if (victory && victory.thrust > 0) drawCorkBlast(X, Y, victory.thrust, victory.ign || 0);
  if (lpArt() && lpBellOn()) withPose(() => drawBellFlame(X, Y, 1, bx));
  if (lpArt() && (SHIP === 0 || SHIP === MANTIS || SHIP === PIKE || haloNew())) withPose(() => drawPodFlames(X, Y, 1, bx));
  if (!gform) { ctx.globalAlpha = al; withPose(() => drawArmour(X, Y, shell, 'under', 1, bx)); }
  // Dec 4: once the old Mantis's wings, nose and body were all on, only its core showed of the jet. Dec 5: the new
  // Mantis's jet is meant to show: its dark wings, flipped forward, fill the space under the blades in Focus
  const seal = SHIP === MANTIS && lpArt() && sealedRing0() && !artOk('sm_ship');
  // Dec 4 (Pat: "I dont want to see the underlying jet when its fully armored, even in focus"): a fully armoured Gull
  // shows only its core and its engine flames of the jet; the Pike only its core (its shell's own nozzles fire then)
  const gseal = SHIP === 1 && lpArt() && sealedAll();
  // the designed form's tail sits lower than the jet's engines, so its flames come out GF_DY further down
  const gk = gform ? gFormK * gFormK * (3 - 2 * gFormK) : 0, fy = GF_DY * gk;
  // Dec 4: a sealed Spire with its drones home shows only its core and its two engine bells of the jet
  const spseal = spSealed();
  if (spseal) {
    ctx.save(); ctx.beginPath(); ctx.moveTo(X + 4.4 * SHIP_S, Y); ctx.arc(X, Y, 4.4 * SHIP_S, 0, TAU);
    ctx.rect(X - 6 * SHIP_S * bx, Y + 17 * SHIP_S, 12 * SHIP_S * bx, 20 * SHIP_S); ctx.clip();
  }
  if (seal || gseal) {
    ctx.save(); ctx.beginPath();
    if (!gform) { ctx.moveTo(X + 4.4 * SHIP_S, Y); ctx.arc(X, Y, 4.4 * SHIP_S, 0, TAU); }
    if (gseal && !artOk('pk_ship')) for (const ex of [-2.4, 2.4]) for (const ey of [20.4, 24, 28, 32]) { ctx.moveTo(X + (ex + 2.4) * SHIP_S, Y + (ey + fy) * SHIP_S); ctx.arc(X + ex * SHIP_S, Y + (ey + fy) * SHIP_S, 2.4 * SHIP_S, 0, TAU); }   // the engine flames
    ctx.clip();
  }
  ctx.globalAlpha = al; withPose(() => drawShip(X, Y + fy * SHIP_S), RA);
  if (seal || gseal || spseal) ctx.restore();
  SHIP_BANK = 0; SHIP_ROLL = 0;
  // the folded plates stay under the form while it fades in or out, so the swap reads as a dissolve
  if (gFormK < 1) {
    // mid-dissolve the jet's engines are moving to the form's, so its core is drawn on its own under the plates
    if (gform && gseal) { ctx.save(); ctx.beginPath(); ctx.moveTo(X + 4.4 * SHIP_S, Y); ctx.arc(X, Y, 4.4 * SHIP_S, 0, TAU); ctx.clip(); ctx.globalAlpha = al; withPose(() => drawShip(X, Y), RA); ctx.restore(); }
    ctx.globalAlpha = al; withPose(() => drawArmour(X, Y, shell, 'over', 1, bx));
  }
  if (SHIP === SPIRE) { ctx.globalAlpha = al; withPose(() => spDraw(X, Y, shell, bx)); }
  if (haloNew() && lpArt()) { ctx.globalAlpha = al; withPose(() => drawHaloSight(X, Y, bx)); ctx.globalAlpha = 1; }
  if (gform) {
    ctx.globalAlpha = al * gk; withPose(() => drawGullForm(X, Y, bx)); ctx.globalAlpha = al;
    // the jet's beating heart shows through the form's core opening
    ctx.save(); ctx.beginPath(); ctx.moveTo(X + 2.8 * SHIP_S, Y); ctx.arc(X, Y, 2.8 * SHIP_S, 0, TAU); ctx.clip();
    withPose(() => drawShip(X, Y), RA); ctx.restore();
  }
  if (gFormT > 0) {   // the glint: the ship (whichever form shows) flashes white and fades
    const k = gFormT / 0.22, m = (ctx.getTransform && ctx.getTransform()) || { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
    SIL = { col: '#ffffff', base: Math.hypot(m.a, m.b) || 1, rings: [[0, 0.75 * k * k, 'lighter'], [1.2, 0.3 * k, 'lighter']] };
    try { ctx.globalAlpha = al; if (gform && gFormK > 0.5) withPose(() => drawGullForm(X, Y, bx)); else { withPose(() => drawArmourSil(X, Y, shell, bx)); withPose(() => drawShipSil(X, Y), RA); } }
    finally { SIL = null; ctx.globalCompositeOperation = 'source-over'; }
  }
  ctx.globalAlpha = 1;
  // a glint runs down the hull each time it rolls edge-on
  if (p.roll) { const e = 1 - Math.abs(Math.cos(p.roll)); if (e > 0.6 && PIX) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (e - 0.6) * 2; ctx.fillStyle = '#e8f6ff'; pxLine(p.x, p.y - 19, p.x, p.y + 15, 1); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } }
  withPose(() => drawShellAt(p.x, p.y, shell, shellK));
  drawGraftLock(p.x, p.y);
  drawBuzz();
  if (relHeld && !relDone && relHeldT > 0.08 && graftCount()) {
    const k = clamp(relHeldT / 0.4, 0, 1);
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2;
    if (PIX) { ctx.fillStyle = '#ffb347'; pxArc(p.x, p.y, 38 * shellK, -Math.PI / 2, -Math.PI / 2 + k * TAU, 1.5); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, 38 * shellK, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke(); }
    const pv = previewRelease(true);
    txtPix('+' + pv.pts + (pv.n >= 12 ? '  CHAIN+' : ''), p.x, p.y - 44 * shellK, 9, pv.n >= 12 ? '#b8ffcf' : '#ffd79a', 'center');
  }
}
// Dec 6 (Pat: "I like that spark where the blades meet... a little bigger or brighter or have a glow"): once both
// blade tips are grown on, Focus joins them into a ring ahead of the nose, and a violet sight burns at the join: a soft
// glow, thin star rays and a bright diamond, pulsing while the fold holds
function drawHaloSight(cx, cy, sx) {
  const a = rings[2][HALO_TIPS[0] - 18], b = rings[2][HALO_TIPS[1] - 18];
  if (!(a && b && a.fly <= 0 && b.fly <= 0)) return;
  const f = clamp((foldF - 0.86) / 0.14, 0, 1); if (f <= 0) return;
  const pu = 0.5 + 0.5 * Math.sin(t * 5.5), x = cx + HALO_SIGHT[0] * SHIP_S * (sx || 1), y = cy + HALO_SIGHT[1] * SHIP_S, p = 1 / PXS;
  const a0 = ctx.globalAlpha, sn = (v) => Math.round(v * PXS) / PXS;
  if (PIX) pxGlow(x, y, (4.4 + 1.2 * pu) * SHIP_S, 'rgba(150,90,255,' + (0.55 + 0.25 * pu) * f + ')');
  ctx.globalCompositeOperation = 'lighter';
  const L1 = (5.5 + 1.6 * pu) * SHIP_S, L2 = (2.8 + 0.9 * pu) * SHIP_S;
  for (let i = 1; i <= L1 * PXS; i++) { ctx.globalAlpha = a0 * f * 0.8 * (1 - i / (L1 * PXS + 1)); ctx.fillStyle = '#e6d6ff'; ctx.fillRect(sn(x) - p / 2, sn(y) - i * p, p, p); ctx.fillRect(sn(x) - p / 2, sn(y) + (i - 1) * p, p, p); }
  for (let i = 1; i <= L2 * PXS; i++) { ctx.globalAlpha = a0 * f * 0.7 * (1 - i / (L2 * PXS + 1)); ctx.fillStyle = '#e6d6ff'; ctx.fillRect(sn(x) - i * p, sn(y) - p / 2, p, p); ctx.fillRect(sn(x) + (i - 1) * p, sn(y) - p / 2, p, p); }
  ctx.globalCompositeOperation = 'source-over';
  // the diamond: ink rim, violet, lilac, white heart
  for (const [r, col] of [[4, '#140c24'], [3, '#8246eb'], [2, '#c396ff'], [1, '#fff5ff']]) {
    ctx.globalAlpha = a0 * f; ctx.fillStyle = col;
    for (let j = -r; j <= r; j++) { const w = r - Math.abs(j); ctx.fillRect(sn(x) - (w + 0.5) * p, sn(y) + (j - 0.5) * p, (2 * w + 1) * p, p); }
  }
  ctx.globalAlpha = a0;
}
// v40 the corkscrew's afterburner: a long blue pixel plume under the climbing ship, white at the bell, through cyan
// to deep blue (Pat: the thruster stays blue; only the ignition kick is orange), flaring wide for a moment as it lights
function drawCorkBlast(X, Y, k, ign) {
  const flare = 1 + 0.9 * Math.max(0, 1 - ign / 0.3), p = 1 / PXS, mouth = Y + 17 * SHIP_S;
  const L = (66 + Math.sin(t * 41) * 5 + Math.random() * 6) * k * (0.85 + 0.15 * flare), rows = Math.round(L * PXS), hw0 = 6.2 * flare;
  ctx.globalCompositeOperation = 'lighter';
  if (PIX) { pxGlow(X, mouth + 10, 22 * flare, 'rgba(60,140,255,0.32)'); pxGlow(X, mouth + 2, 10 * flare, 'rgba(200,240,255,0.4)'); }
  for (let i = 0; i < rows; i++) {
    const u = i / rows, wob = Math.sin(t * 50 + i * 0.45) * 0.6 * u;
    const hw = Math.max(p / 2, Math.round(hw0 * Math.pow(1 - u, 0.65) * (1 + 0.35 * Math.sin(u * Math.PI)) * PXS) / PXS);
    if (u > 0.8 && (i + Math.floor(t * 30)) % 2) continue;
    const y = Math.round(mouth * PXS) / PXS + i * p, x0 = Math.round((X + wob - hw) * PXS) / PXS;
    ctx.fillStyle = u < 0.16 ? '#f4fdff' : u < 0.38 ? '#bfeeff' : u < 0.62 ? '#5ac8ff' : u < 0.84 ? '#3a8cff' : '#2f5bff';
    ctx.fillRect(x0, y, Math.max(p, hw * 2), p);
    if (u < 0.55) { const cw = Math.max(p, Math.round(hw * 0.4 * PXS) / PXS); ctx.fillStyle = u < 0.3 ? '#ffffff' : '#eafcff'; ctx.fillRect(Math.round((X + wob - cw) * PXS) / PXS, y, cw * 2, p); }
  }
  ctx.globalCompositeOperation = 'source-over';
}
// the full-graft outline: every hull and plate sprite stamped as a gold silhouette a pixel or two out, under the real ship
function drawOutline(X, Y, shell, bx, RA, al) {
  const m = (ctx.getTransform && ctx.getTransform()) || { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, br = 0.5 + 0.5 * Math.sin(t * 6), f = Math.min(1, ogReadyT + buzzFlare * 0.7);
  // Dec 4 (Pat): each ship glows in its own trim (cyan Lancer, gold Pike, violet Halo, mint Mantis)
  SIL = { col: ['#5fdcff', '#ffc04a', '#b88cff', '#6dffc0', '#e8f0ff'][SHIP] || '#ffc04a', base: Math.hypot(m.a, m.b) || 1, rings: [[1.7 + f, (0.16 + 0.12 * br + 0.4 * f), 'lighter'], [1.05, 0.32 + 0.2 * br + 0.4 * f, 'lighter'], [0.5, 0.7 + 0.3 * br, 'source-over']] };
  try {
    ctx.globalAlpha = al;
    if (gullFormOn() && gFormK > 0.5) withPose(() => drawGullForm(X, Y, bx));
    else { withPose(() => drawArmourSil(X, Y, shell, bx)); if (!((SHIP === 1 || SHIP === SPIRE) && sealedAll())) withPose(() => drawShipSil(X, Y), RA); }   // a sealed Pike shows no jet, so no jet outline
  } finally { SIL = null; ctx.globalAlpha = al; ctx.globalCompositeOperation = 'source-over'; }
}
function drawShipSil(x, y) {
  ctx.save(); ctx.translate(x, y); ctx.scale(SHIP_S, SHIP_S);
  const K = shipKey(), RP = SHIP_ROLL && rollArt() ? rollPick(SHIP_ROLL) : null;
  if (RP) { if (RP.mir) ctx.scale(-1, 1); spr(RP.i ? K + '_r' + RP.i : K, 0, 0, 1); }
  else { shipBankArt(); const L = SHIP_BANK && artOk(bankKey(SHIP_BANK)) ? SHIP_BANK : 0; spr(L ? bankKey(L) : K, 0, 0, 1); }
  ctx.restore();
}
function drawArmourSil(cx, cy, list, sx) {
  if (!lpArt()) return;
  const lv = lpLevel(), open = foldF < 0 ? 1 - foldF * 0.35 : 1;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(SHIP_S * (sx || 1) * open, SHIP_S);
  for (const g of list) if (!(g.fly > 0) && !spGone(g.ring, g.slot)) spr('st_lp' + lv + '_' + lpIndex(g.ring, g.slot), 0, 0, 1);
  ctx.restore();
}
function drawCore() { if (shipHidden()) return; withPose(drawCoreRaw); }
// Dec 9 (Pat): the core is the Graft virus, a beating organ — it throbs on a
// heartbeat that quickens as heat rises, so the virus feels alive and heat
// reads on the ship itself. Returns 0..1, a double-beat (lub-dub) each cycle:
// ~60bpm cold, ~130bpm hot.
function heartBeat() {
  const rate = 1 + clamp(heat, 0, 1) * 1.2, ph = (t * rate) % 1;
  const beat = (x, w) => Math.exp(-Math.pow(x / w, 2));
  return clamp(beat(ph, 0.09) + 0.55 * beat((ph - 0.16 + 1) % 1, 0.07), 0, 1);
}
function drawCoreRaw() {
  const p = player;
  if (!p.alive || onTitle()) return;
  const glow = clamp(1 - (p.nearD - 6) / 34, 0, 1);
  const hb = heartBeat();   // the organ throbs; the white hit dot stays on top of it
  // with the steel ship the core is a small hard dot so the heart around it still shows
  const st = artOk('st_ship'), dr = st ? 1.5 : 2.4, ga = st ? 0.22 : 0.5;
  if (PIX) {
    // Dec 9: the core glow warms with heat — mint at cold, amber at hot — so heat reads on the ship, not just in the HUD
    const h = clamp(heat, 0, 1), hr = Math.round(230 + 25 * h), hg = Math.round(255 - 75 * h), hb2 = Math.round(245 - 155 * h);
    pxGlow(p.x, p.y, (st ? 7 : 9) + glow * 7 + hb * 2.5, 'rgba(' + hr + ',' + hg + ',' + hb2 + ',' + (ga + glow * 0.4 + hb * 0.25).toFixed(2) + ')');
    ctx.fillStyle = 'rgba(255,45,60,' + (0.18 + hb * 0.4).toFixed(2) + ')'; pxDisc(p.x, p.y, 4.6 + hb * 1.2);
    ctx.fillStyle = st ? '#0c0e12' : '#ffffff'; if (st) pxDisc(p.x, p.y, dr + 0.5);
    ctx.fillStyle = '#ffffff'; pxDisc(p.x, p.y, dr);
    ctx.fillStyle = st ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.85)'; pxDisc(p.x, p.y, st ? 5.2 : 5, 1);
    // Dec 9: the graze ring — a faint circle at the graze radius, flaring each time a bullet enters it, so the
    // player can see where a seed gets caught (the Focus ring at 10 is a precision guide; this one at 18 is the catch)
    ctx.globalAlpha = 0.12 + grazeFlash * 0.45; ctx.fillStyle = '#b8ffcf'; pxArc(p.x, p.y, GRAZE_R, 0, TAU, 1); ctx.globalAlpha = 1;
    // Dec 10 (Pat): the hitbox ring — a thin white circle at the exact hit distance for a standard bullet, so the
    // player can see the edge of the core, not just its centre. Options toggle, on by default, always visible.
    if (hitboxOn) { ctx.globalAlpha = 0.7; ctx.fillStyle = '#ffffff'; pxArc(p.x, p.y, CORE_HIT_R, 0, TAU, 1); ctx.globalAlpha = 1; }
    if (focusing) {
      ctx.fillStyle = 'rgba(184,255,207,0.8)';
      for (let i = 0; i < 8; i++) pxArc(p.x, p.y, 10, i * TAU / 8, i * TAU / 8 + TAU / 16, 1);
      ctx.fillRect(p.x - 15, p.y - 0.5, 4, 1); ctx.fillRect(p.x + 11, p.y - 0.5, 4, 1); ctx.fillRect(p.x - 0.5, p.y - 15, 1, 4); ctx.fillRect(p.x - 0.5, p.y + 11, 1, 4);
    }
    return;
  }
  ctx.globalCompositeOperation = 'lighter';
  const h = clamp(heat, 0, 1);
  const cg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 9 + glow * 7 + hb * 2.5);
  cg.addColorStop(0, 'rgba(255,' + Math.round(255 - 55 * h) + ',' + Math.round(255 - 165 * h) + ',' + (ga + glow * 0.4 + hb * 0.25).toFixed(2) + ')'); cg.addColorStop(1, 'rgba(160,255,220,0)');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(p.x, p.y, 9 + glow * 7 + hb * 2.5, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(255,45,60,' + (0.15 + hb * 0.35).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, 4.6 + hb * 1.2, 0, TAU); ctx.fill();
  if (st) { ctx.fillStyle = '#0c0e12'; ctx.beginPath(); ctx.arc(p.x, p.y, dr + 0.6, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x, p.y, dr, 0, TAU); ctx.fill();
  ctx.strokeStyle = st ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, st ? 5.2 : 4.6, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(184,255,207,' + (0.12 + grazeFlash * 0.45).toFixed(2) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, GRAZE_R, 0, TAU); ctx.stroke();
  // Dec 10 (Pat): the hitbox ring — a thin white circle at the exact hit distance for a standard bullet, so the
  // player can see the edge of the core, not just its centre. Options toggle, on by default, always visible.
  if (hitboxOn) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, CORE_HIT_R, 0, TAU); ctx.stroke(); }
  if (focusing) {
    ctx.strokeStyle = 'rgba(184,255,207,0.8)'; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(184,255,207,0.8)';
    ctx.fillRect(p.x - 15, p.y - 0.5, 4, 1); ctx.fillRect(p.x + 11, p.y - 0.5, 4, 1); ctx.fillRect(p.x - 0.5, p.y - 15, 1, 4); ctx.fillRect(p.x - 0.5, p.y + 11, 1, 4);
  }
}

// Dec 10 (Pat): OLD ORB LOOK, fallback only — pixel mode when the ship art is missing (?art=0). The live plates
// are armour sprites (drawArmour) with a bead of light that goes green fresh to amber ripe; the mint-to-amber
// cells below are the old look, not the live one: do not "fix" their colours.
// pixel mode: grafts as pixel cells tied back to the ship by pixel tendrils
function drawShellPix(cx, cy, list, k) {
  drawTendrils(cx, cy, list, k); drawGraftSkin(list);
  ctx.globalCompositeOperation = 'lighter';
  for (const g of list) { const [x, y] = g.pos, ripe = g.age >= RIPE_TIME; ctx.fillStyle = graftColor(g, ripe ? 0.3 + 0.15 * Math.sin(t * 8 + g.slot) : 0.18); pxDisc(x, y, ripe ? 6.5 : 5.2); }
  ctx.globalCompositeOperation = 'source-over';
  for (const g of list) {
    const [x, y] = g.pos, ripe = g.age >= RIPE_TIME, r = ripe ? 3.9 : 3.4, a = Math.atan2(y - cy, x - cx);
    ctx.fillStyle = 'rgba(240,255,240,0.75)'; pxDisc(x, y, r + 0.5);
    ctx.fillStyle = graftColor(g, 1); pxDisc(x, y, r);
    ctx.fillStyle = ripe ? '#a85a12' : '#2f7a52'; pxDisc(x + Math.cos(a) * 0.8, y + Math.sin(a) * 0.8, r * 0.45);
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; pxDisc(x - r * 0.45, y - r * 0.5, 0.6);
  }
}

// ---------- graft tendrils ----------
// Each seed is held by a thin, wet tendril rooted on the hull. A new graft makes its tendril lash out to the
// grazed bullet, clasp it and reel it in; a ripe seed sends pulses of light down its tendril into the ship.
const T_ROOTS = [[0, -15], [-5, -8], [5, -8], [-9, 1], [9, 1], [-16.5, 10], [16.5, 10], [-5.5, 14], [5.5, 14]];
function tendrilRoot(cx, cy, x, y, k) {
  let best = T_ROOTS[0], bd = 1e9;
  for (const r of T_ROOTS) { const d = (cx + r[0] * k - x) ** 2 + (cy + r[1] * k - y) ** 2; if (d < bd) { bd = d; best = r; } }
  return [cx + best[0] * k, cy + best[1] * k];
}
function tLine(x0, y0, x1, y1, w) {
  if (PIX) pxLine(x0, y0, x1, y1, w);
  else { ctx.lineWidth = w; ctx.strokeStyle = ctx.fillStyle; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
}
function tDisc(x, y, r) { if (PIX) pxDisc(x, y, r); else { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); } }
function drawTendrils(cx, cy, list, k) {
  for (const g of list) {
    const [sx, sy] = g.pos, [rx, ry] = g.root || tendrilRoot(cx, cy, sx, sy, k);
    // while lashing out, the tip runs from the root to the bullet; after that it holds the seed
    let tx = sx, ty = sy, reach = 1;
    if (g.fly > 0) {
      const u = 1 - g.fly / GRAFT_FLY;
      if (u < GRAFT_REACH) { reach = u / GRAFT_REACH; reach = 1 - (1 - reach) ** 3; tx = rx + (g.fx - rx) * reach; ty = ry + (g.fy - ry) * reach; }
    }
    const dx = tx - rx, dy = ty - ry, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const n = Math.max(4, Math.min(12, Math.round(L / 3))), pts = [];
    const reeling = g.fly > 0 && 1 - g.fly / GRAFT_FLY >= GRAFT_REACH, stretch = reeling ? 0.6 : 1;
    const whip = reeling ? 0.25 : g.fly > 0 ? 3.5 : 1.6;
    for (let i = 0; i <= n; i++) {
      const u = i / n, bow = Math.sin(u * Math.PI);
      // a gentle S-curve plus a wave that travels out along the tendril
      const off = bow * (Math.sin(g.slot * 1.7 + g.ring) * 2.2 + Math.sin(t * 5 - u * 7 + g.slot) * whip * (0.4 + u * 0.6));
      pts.push([rx + dx * u + nx * off, ry + dy * u + ny * off]);
    }
    const ripe = g.age >= RIPE_TIME;
    // a vein lashing out of a raw socket to regrow its plate reads full strength
    const stl = artOk('st_ship'), va = g.regrow && g.fly > 0 ? 1 : g.ring === 0 ? 0.5 : 0.7; if (stl) ctx.globalAlpha = va;
    for (const [c, w0, w1] of stl ? [['#1e070c', 1.1, 0.6], [ripe ? '#ff5a6e' : '#7d1b2b', 0.55, 0.3]] : [['#24081c', 1.5, 0.8], [ripe ? '#c95a7a' : '#8c2862', 0.75, 0.4]]) {
      ctx.fillStyle = fc(c);
      for (let i = 0; i < n; i++) tLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], (w0 + (w1 - w0) * i / n) * stretch * (g.regrow && g.fly > 0 ? 1.35 : 1));
    }
    // the pull: a shimmer of tension runs along the taut tendril as it reels the seed in
    if (reeling) { ctx.globalAlpha = 0.8; ctx.fillStyle = fc('#ffc0d4'); const s0 = Math.floor((t * 40) % n); for (let i = s0; i < Math.min(n, s0 + 3); i++) tLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 0.35); ctx.globalAlpha = stl ? va : 1; }
    // the root bulb where it grows out of the hull
    ctx.fillStyle = fc('#3a0f2c'); tDisc(rx, ry, 1.1); ctx.fillStyle = fc('#b8447e'); tDisc(rx - 0.3, ry - 0.3, 0.45);
    // a clasp of three little hooks at the tip
    const ang = Math.atan2(dy, dx), cr = g.fly > 0 && reach < 1 ? 2 : 3.9;
    ctx.fillStyle = fc('#24081c');
    for (const da of [-0.9, 0, 0.9]) {
      const a = ang + Math.PI + da, hx = tx + Math.cos(a) * cr, hy = ty + Math.sin(a) * cr;
      tLine(pts[n - 1][0], pts[n - 1][1], hx, hy, 0.6);
    }
    // the pulse: a seated seed sends a bead of light down its tendril into the hull
    const vb = graftVeinAt(g.ring, g.slot);
    if (vb >= 0 && g.fly <= 0) { const i = Math.max(0, Math.min(n, Math.round((1 - vb) * n))), [bx, by] = pts[i]; glowDot(bx, by, 4, 'rgba(255,150,190,0.7)'); ctx.globalAlpha = 1; ctx.fillStyle = fc('#ffe0ea'); tDisc(bx, by, 0.9); }
    // ripe seeds feed the ship: a pulse of light runs down the tendril
    if (ripe && g.fly <= 0) {
      const ph = ((t * 0.9 + g.slot * 0.137 + g.ring * 0.31) % 1);
      const i = Math.min(n, Math.floor((1 - ph) * n)), [px, py] = pts[i];
      ctx.fillStyle = graftColor(g, 0.9); tDisc(px, py, 0.9);
    }
    ctx.globalAlpha = 1;
  }
}

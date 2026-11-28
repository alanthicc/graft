// ---------- drawing: ship, core and shell ----------
let FL = false;
const fc = (c) => FL ? '#ffffff' : c;
// The GRAFT fighter: a sleek interceptor whose plating has been torn open by a grafted alien organ.
// The organ wraps the core (drawn on top by drawCore), beats like a heart and sends glowing veins into the hull.
// The more of the shell is grafted, the brighter the veins burn; a full graft makes the whole organ flare.
function drawShip(x, y, s) {
  ctx.save(); ctx.translate(x, y); if (s) ctx.scale(s, s);
  const fill = (typeof graftCount === 'function' && state !== 'title') ? graftCount() / 36 : 0.35;
  const hot = Math.min(1, fill + fullGlow * 0.6);
  const beatRate = 1.6 + hot * 1.6 + fullGlow;
  const ph = (t * beatRate) % 1, beat = Math.exp(-Math.pow((ph - 0.08) / 0.05, 2)) + 0.6 * Math.exp(-Math.pow((ph - 0.26) / 0.05, 2));
  // Pat's painted hull (art/source/ship_whole.jpg) in three layers: hull, a beating organ, and pulsing glow.
  // The code-drawn hull further down is the fallback.
  const art = artOk('ship_hull');
  // plasma engines
  const EX = art ? 5.4 : 4, EY = art ? 15 : 13, EW = art ? 2.2 : 1.8;
  ctx.globalCompositeOperation = 'lighter';
  for (const ex of [-EX, EX]) {
    const fl = (art ? 12 : 9) + Math.sin(t * 40 + ex) * 1.5 + Math.random() * 2;
    if (PIX) {
      // pixel flame: rows one pixel tall, narrowing and cooling from white through cyan to deep blue
      const rows = Math.round(fl * PXS), p = 1 / PXS;
      for (let i = 0; i < rows; i++) {
        const k = i / rows, hw = Math.max(p / 2, Math.round(EW * (1 - k) * PXS) / PXS);
        ctx.fillStyle = k < 0.22 ? '#eafcff' : k < 0.5 ? '#5ac8ff' : k < 0.78 ? '#2f6bff' : '#1b2fa8';
        if (k > 0.78 && (i + Math.floor(t * 30)) % 2) continue;
        ctx.fillRect(Math.round((ex - hw) * PXS) / PXS, Math.round(EY * PXS) / PXS + i * p, Math.max(p, hw * 2), p);
      }
      continue;
    }
    const eg = ctx.createLinearGradient(0, EY, 0, EY + fl);
    eg.addColorStop(0, 'rgba(220,250,255,0.95)'); eg.addColorStop(0.35, 'rgba(90,200,255,0.75)'); eg.addColorStop(1, 'rgba(40,90,255,0)');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.moveTo(ex - EW, EY); ctx.lineTo(ex + EW, EY); ctx.lineTo(ex, EY + fl); ctx.closePath(); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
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
  if (PIX) return drawShellPix(cx, cy, list);
  // root tendrils: each graft is tied back to the ship
  ctx.lineWidth = 0.8;
  for (const g of list) {
    const [x, y] = g.pos, mx = (cx + x) / 2 + Math.sin(t * 3 + g.slot) * 2.5, my = (cy + y) / 2 + Math.cos(t * 3 + g.slot) * 2.5;
    ctx.strokeStyle = graftColor(g, 0.16 + g.ring * 0.03);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(mx, my, x, y); ctx.stroke();
  }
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
  for (const ring of rings) for (const g of ring) if (g) list.push({ ring: g.ring, slot: g.slot, age: g.age, pos: graftPos(g) });
  return list;
}
function drawPlayer() {
  const p = player;
  if (!p.alive) return;
  if (p.inv > 0 && Math.floor(t * 18) % 2 === 0) ctx.globalAlpha = 0.4;
  drawShip(p.x, p.y);
  ctx.globalAlpha = 1;
  drawShellAt(p.x, p.y, liveShell(), shellK);
  if (relHeld && !relDone && relHeldT > 0.08 && graftCount()) {
    const k = clamp(relHeldT / 0.4, 0, 1);
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2;
    if (PIX) { ctx.fillStyle = '#ffb347'; pxArc(p.x, p.y, 38 * shellK, -Math.PI / 2, -Math.PI / 2 + k * TAU, 1.5); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, 38 * shellK, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke(); }
    const pv = previewRelease(true);
    txt('+' + pv.pts + (pv.n >= 12 ? '  CHAIN+' : ''), p.x, p.y - 44 * shellK, 9, pv.n >= 12 ? '#b8ffcf' : '#ffd79a', 'center');
  }
}
function drawCore() {
  const p = player;
  if (!p.alive || state === 'title') return;
  const glow = clamp(1 - (p.nearD - 6) / 34, 0, 1);
  if (PIX) {
    pxGlow(p.x, p.y, 9 + glow * 7, 'rgba(230,255,245,' + (0.5 + glow * 0.4).toFixed(2) + ')');
    ctx.fillStyle = '#ffffff'; pxDisc(p.x, p.y, 2.4);
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; pxDisc(p.x, p.y, 5, 1);
    if (focusing) {
      ctx.fillStyle = 'rgba(184,255,207,0.8)';
      for (let i = 0; i < 8; i++) pxArc(p.x, p.y, 10, i * TAU / 8, i * TAU / 8 + TAU / 16, 1);
      ctx.fillRect(p.x - 15, p.y - 0.5, 4, 1); ctx.fillRect(p.x + 11, p.y - 0.5, 4, 1); ctx.fillRect(p.x - 0.5, p.y - 15, 1, 4); ctx.fillRect(p.x - 0.5, p.y + 11, 1, 4);
    }
    return;
  }
  ctx.globalCompositeOperation = 'lighter';
  const cg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 9 + glow * 7);
  cg.addColorStop(0, 'rgba(255,255,255,' + (0.5 + glow * 0.4).toFixed(2) + ')'); cg.addColorStop(1, 'rgba(160,255,220,0)');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(p.x, p.y, 9 + glow * 7, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, 4.6, 0, TAU); ctx.stroke();
  if (focusing) {
    ctx.strokeStyle = 'rgba(184,255,207,0.8)'; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(184,255,207,0.8)';
    ctx.fillRect(p.x - 15, p.y - 0.5, 4, 1); ctx.fillRect(p.x + 11, p.y - 0.5, 4, 1); ctx.fillRect(p.x - 0.5, p.y - 15, 1, 4); ctx.fillRect(p.x - 0.5, p.y + 11, 1, 4);
  }
}

// pixel mode: grafts as pixel cells tied back to the ship by pixel tendrils
function drawShellPix(cx, cy, list) {
  for (const g of list) {
    const [x, y] = g.pos, mx = (cx + x) / 2 + Math.sin(t * 3 + g.slot) * 2.5, my = (cy + y) / 2 + Math.cos(t * 3 + g.slot) * 2.5;
    ctx.fillStyle = graftColor(g, 0.2 + g.ring * 0.04); pxQuad(cx, cy, mx, my, x, y, 0.5);
  }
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

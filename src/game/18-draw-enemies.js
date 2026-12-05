// ---------- drawing: enemies ----------
function membrane(x, y, rx, ry, c0, c1, rot) {
  const g = ctx.createRadialGradient(x - rx * 0.3, y - ry * 0.35, 1, x, y, Math.max(rx, ry));
  g.addColorStop(0, fc(c0)); g.addColorStop(1, fc(c1));
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); ctx.fill();
}
function glowDot(x, y, r, rgba) {
  if (PIX && pxGlow(x, y, r, rgba)) return;
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}
// spore pod with three flagella
function drawDrone(e) {
  if (scaledAt(e.x, e.y, ENEMY_S, () => steelDrone(e)) || bioDrone(e)) return;
  if (spr('drone', e.x, e.y, 0.62, Math.sin(e.t * 3) * 0.08)) { glowDot(e.x, e.y + 1.5, 7, 'rgba(255,120,180,' + (0.35 + 0.2 * Math.sin(e.t * 7)).toFixed(2) + ')'); return; }
  ctx.save(); ctx.translate(e.x, e.y);
  ctx.strokeStyle = fc('rgba(150,190,160,0.7)'); ctx.lineWidth = 1.2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(i * 3, -5);
    ctx.bezierCurveTo(i * 4 + Math.sin(e.t * 9 + i) * 4, -11, i * 5 - Math.sin(e.t * 9 + i) * 4, -16, i * 6 + Math.sin(e.t * 9 + i + 1) * 3, -21);
    ctx.stroke();
  }
  membrane(0, 0, 7, 7.5, '#e4dcc4', '#4c6a58');
  ctx.strokeStyle = fc('rgba(230,240,220,0.4)'); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 0, 7, 7.5, 0, 0, TAU); ctx.stroke();
  glowDot(0, 2.5, 6, 'rgba(255,120,180,0.6)');
  ctx.fillStyle = fc('#ff6fa8'); ctx.beginPath(); ctx.arc(0, 2.5, 2, 0, TAU); ctx.fill();
  ctx.restore();
}
// bell-shaped sower with frills and hanging tendrils
function drawSower(e) {
  if (scaledAt(e.x, e.y, ENEMY_S, () => steelSower(e)) || bioSower(e)) return;
  ctx.save(); ctx.translate(e.x, e.y);
  const pulse = 1 + Math.sin(e.t * 3) * 0.06, art = artOk('sower');
  ctx.strokeStyle = fc('rgba(255,170,210,0.45)'); ctx.lineWidth = 1.3;
  for (let i = 0; i < 6; i++) {
    const x0 = -10 + i * 4;
    if (PIX) {
      ctx.fillStyle = fc('rgba(255,170,210,0.5)');
      const bx = [x0, x0 + Math.sin(e.t * 2 + i) * 4, x0 - Math.sin(e.t * 2 + i) * 4, x0 + Math.sin(e.t * 2.3 + i) * 3], by = [6, 14, 22, 30];
      let px = bx[0], py = by[0];
      for (let k = 1; k <= 5; k++) { const u = k / 5, v = 1 - u, w0 = v * v * v, w1 = 3 * v * v * u, w2 = 3 * v * u * u, w3 = u * u * u, nx = w0 * bx[0] + w1 * bx[1] + w2 * bx[2] + w3 * bx[3], ny = w0 * by[0] + w1 * by[1] + w2 * by[2] + w3 * by[3]; pxLine(px, py, nx, ny, 1); px = nx; py = ny; }
      continue;
    }
    ctx.beginPath(); ctx.moveTo(x0, 6);
    ctx.bezierCurveTo(x0 + Math.sin(e.t * 2 + i) * 4, 14, x0 - Math.sin(e.t * 2 + i) * 4, 22, x0 + Math.sin(e.t * 2.3 + i) * 3, 30);
    ctx.stroke();
  }
  if (art) {
    ctx.save(); ctx.scale(pulse, 1 / pulse); spr('sower', 0, -1, 0.85); ctx.restore();
    glowDot(0, 0, 12, 'rgba(255,110,180,' + (0.3 + 0.2 * Math.sin(t * 6)).toFixed(2) + ')');
    ctx.restore(); return;
  }
  ctx.save(); ctx.scale(pulse, 1 / pulse);
  const bg = ctx.createRadialGradient(-4, -6, 2, 0, 0, 18);
  bg.addColorStop(0, fc('rgba(240,250,235,0.95)')); bg.addColorStop(0.6, fc('rgba(110,170,150,0.85)')); bg.addColorStop(1, fc('rgba(60,90,90,0.8)'));
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.moveTo(-16, 6); ctx.bezierCurveTo(-17, -14, 17, -14, 16, 6);
  for (let i = 0; i < 8; i++) { const x1 = 16 - (i + 1) * 4; ctx.quadraticCurveTo(x1 + 2, 10, x1, 6); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = fc('rgba(230,255,240,0.45)'); ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
  glowDot(0, -1, 12, 'rgba(255,110,180,' + (0.35 + 0.25 * Math.sin(t * 6)).toFixed(2) + ')');
  ctx.fillStyle = fc('#ff8fbf');
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + e.t; ctx.beginPath(); ctx.arc(Math.cos(a) * 3.5, -1 + Math.sin(a) * 2.5, 1.8, 0, TAU); ctx.fill(); }
  ctx.restore();
}
// chitin wasp dart, stinger down
function drawNeedler(e) {
  if (scaledAt(e.x, e.y, ENEMY_S, () => steelNeedler(e)) || bioNeedler(e)) return;
  ctx.save(); ctx.translate(e.x, e.y);
  const fl = Math.sin(t * 50) * 0.3;
  // Pat's painted wasp (art/source/needler_parts.jpg): one wing image used four times, buzzing, over the body
  if (artOk('needler_body') && artOk('needler_wing')) {
    const sc = 0.9, ph = t * 31 + e.x * 0.1, warn = e.phase === 1 && e.t < 0.35;
    // [root x, root y, rest angle, flap, length] for the left side; the right side is a mirror
    const WINGS = [[-4.0, -9.4, 0.47, 0.32, 1], [-4.2, -7.8, -0.32, 0.28, 0.82]];
    for (const side of [-1, 1]) {
      ctx.save(); ctx.scale(-side, 1);
      for (let i = 0; i < 2; i++) {
        const [rx, ry, a0, fa, len] = WINGS[i];
        for (const [off, al] of [[Math.PI, 0.3], [0, 0.85]]) {          // a faint ghost at the other end of the beat
          const f = Math.sin(ph + off + i * 1.7);
          ctx.save(); ctx.globalAlpha *= al; ctx.translate(rx * sc, ry * sc); ctx.rotate(a0 + f * fa); ctx.scale(1 - 0.18 * Math.abs(f), 1);
          spr('needler_wing', 0, 0, sc * len); ctx.restore();
        }
      }
      ctx.restore();
    }
    spr('needler_body', 0, Math.sin(e.t * 4) * 0.4, sc);
    sprGlow('needler_body_glow', 0, Math.sin(e.t * 4) * 0.4, sc, 0, 0.55 + 0.35 * Math.sin(e.t * 6) + (warn ? 0.8 : 0));
    if (warn && Math.floor(t * 20) % 2) glowDot(0, 17, 9, 'rgba(255,80,90,0.9)');
    ctx.restore(); return;
  }
  if (spr('needler', 0, 0, 0.78)) {
    ctx.fillStyle = fc('rgba(200,230,255,0.22)');
    ctx.beginPath(); ctx.ellipse(-7, -3, 7, 2.4, -0.5 + fl, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, -3, 7, 2.4, 0.5 - fl, 0, TAU); ctx.fill();
    if (e.phase === 1 && e.t < 0.35 && Math.floor(t * 20) % 2) glowDot(0, 14, 9, 'rgba(255,80,90,0.9)');
    ctx.restore(); return;
  }
  ctx.fillStyle = fc('rgba(200,230,255,0.28)');
  ctx.beginPath(); ctx.ellipse(-7, -4, 7, 2.6, -0.5 + fl, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(7, -4, 7, 2.6, 0.5 - fl, 0, TAU); ctx.fill();
  membrane(0, -7, 3.2, 3.2, '#8a6a5c', '#2a1a1c');
  membrane(0, -1.5, 3.8, 4, '#9a7a68', '#2e1e1e');
  for (let i = 0; i < 3; i++) membrane(0, 4 + i * 3, 3.6 - i * 0.6, 2, i % 2 ? '#6a3a30' : '#c8a070', '#2a1414');
  const warn = e.phase === 1 && e.t < 0.35 && Math.floor(t * 20) % 2;
  ctx.fillStyle = fc(warn ? '#ffffff' : '#ff3b4e');
  ctx.beginPath(); ctx.moveTo(-1.2, 11); ctx.lineTo(0, 16); ctx.lineTo(1.2, 11); ctx.fill();
  if (warn) glowDot(0, 13, 8, 'rgba(255,80,90,0.8)');
  ctx.fillStyle = fc('#ff5d6c'); ctx.fillRect(-2, -8.5, 1.3, 1.3); ctx.fillRect(0.7, -8.5, 1.3, 1.3);
  ctx.restore();
}
// a bud of five petals around a glowing core
function drawBloom(e) {
  if (scaledAt(e.x, e.y, ENEMY_S, () => steelBloom(e)) || bioBloom(e)) return;
  if (spr('bloom', e.x, e.y, 0.75, e.t * 0.8)) { glowDot(e.x, e.y, 9, 'rgba(255,180,220,' + (0.3 + 0.25 * Math.sin(t * 8 + e.x)).toFixed(2) + ')'); return; }
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.t * 0.8);
  for (let i = 0; i < 5; i++) {
    ctx.save(); ctx.rotate(i * TAU / 5);
    const pg = ctx.createLinearGradient(0, -2, 0, -10);
    pg.addColorStop(0, fc('#5a3a4c')); pg.addColorStop(1, fc('#ff9cc8'));
    ctx.fillStyle = pg; ctx.beginPath(); ctx.moveTo(0, -1); ctx.quadraticCurveTo(5, -6, 0, -11); ctx.quadraticCurveTo(-5, -6, 0, -1); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  glowDot(e.x, e.y, 9, 'rgba(255,180,220,' + (0.4 + 0.3 * Math.sin(t * 8 + e.x)).toFixed(2) + ')');
  ctx.fillStyle = fc('#ffe0ee'); if (PIX) pxDisc(e.x, e.y, 2.6); else { ctx.beginPath(); ctx.arc(e.x, e.y, 2.6, 0, TAU); ctx.fill(); }
}
// a hard, cracked seed husk with an iris that tracks you
function drawHusk(e) {
  if (scaledAt(e.x, e.y, ENEMY_S * GROUND_K, () => steelHusk(e)) || bioHusk(e)) return;
  ctx.save(); ctx.translate(e.x, e.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; if (PIX) pxDisc(3, 4, 18); else { ctx.beginPath(); ctx.ellipse(3, 4, 19, 17, 0, 0, TAU); ctx.fill(); }
  if (spr('husk', 0, 0, 1.05)) {
    const a = aim(e.x, e.y), hot = thornsOn(), ix = Math.cos(a) * 2.6, iy = Math.sin(a) * 2.6;
    glowDot(ix, iy, 9, hot ? 'rgba(255,60,80,0.75)' : 'rgba(255,140,190,0.6)');
    ctx.fillStyle = fc(hot ? '#ff3b4e' : '#ff8fbf');
    if (PIX) { const sx = -Math.sin(a) * 2.2, sy = Math.cos(a) * 2.2; pxLine(ix - sx, iy - sy, ix + sx, iy + sy, 1.2); pxDisc(ix, iy, 1.2); }
    else { ctx.beginPath(); ctx.ellipse(ix, iy, 3, 1.4, a + Math.PI / 2, 0, TAU); ctx.fill(); }
    ctx.restore(); return;
  }
  const hg = ctx.createRadialGradient(-6, -6, 2, 0, 0, 20);
  hg.addColorStop(0, fc('#8a7a5a')); hg.addColorStop(1, fc('#2a2418'));
  ctx.fillStyle = hg; ctx.beginPath();
  for (let i = 0; i < 9; i++) { const a = i * TAU / 9, r = 17 + (i % 2) * 1.5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = fc('rgba(20,14,8,0.8)'); ctx.lineWidth = 1.2; ctx.beginPath();
  for (let i = 0; i < 9; i++) { const a = i * TAU / 9; ctx.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); ctx.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); }
  ctx.moveTo(-12, -4); ctx.lineTo(-6, 1); ctx.lineTo(-9, 6); ctx.stroke();
  const a = aim(e.x, e.y), hot = thornsOn();
  ctx.fillStyle = fc('#1a1410'); ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fill();
  glowDot(Math.cos(a) * 3, Math.sin(a) * 3, 9, hot ? 'rgba(255,60,80,0.7)' : 'rgba(255,140,190,0.6)');
  ctx.fillStyle = fc(hot ? '#ff3b4e' : '#ff8fbf'); ctx.beginPath(); ctx.ellipse(Math.cos(a) * 3, Math.sin(a) * 3, 3.4, 1.6, a + Math.PI / 2, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawNodeTag(n) {
  ctx.font = '600 8px ' + FM; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,215,154,0.85)';
  if (n.needRelease) { if (PIX) pixText('RELEASE', n.x, n.y + 27, 8, 'rgba(255,215,154,0.85)', 'center'); else ctx.fillText('RELEASE', n.x, n.y + 24); }
}


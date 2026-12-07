// ---------- drawing: inside the heart ----------
function drawAntibody(e) {
  if (!artOk('st_antibody')) { fallbackBlob(e.x, e.y, 6, '#d0d8e0'); return; }
  const hunt = e.state === 'hunt' && e.tgt;
  scaledAt(e.x, e.y, ENEMY_S, () => sg('st_antibody', e.x, e.y, 1, e.spin, hunt ? 0.8 + 0.4 * Math.sin(e.t * 14) : 0.4));
  if (hunt) glowDot(e.x, e.y, 8, 'rgba(214,196,88,0.35)');   // Dec 6 (step 5): the family's olive-gold light
}
function drawClot(e) {
  const k = CLOT_K[e.sz] * (1 + 0.08 * beatPulse);
  if (!artOk('st_clot')) { fallbackBlob(e.x, e.y, 16 * k, '#8a1a24'); return; }
  scaledAt(e.x, e.y, ENEMY_S * k, () => sg('st_clot', e.x, e.y, 1, e.spin, 0.3 + 0.7 * beatPulse));
}
function drawValve(e) {
  if (!artOk('st_valve')) { fallbackBlob(e.x + e.side * 30, e.y, 20, '#6a1420'); return; }
  ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.side * ENEMY_S * e.clamp, ENEMY_S); ctx.translate(-e.x, -e.y);
  sg('st_valve', e.x, e.y, 1, 0, 0.3 + 0.6 * (e.squeeze || 0));
  ctx.restore();
}
function drawFgPlate(c) {
  const P = fgPlatePos(c);
  ctx.fillStyle = '#9fd8ff'; ctx.globalAlpha = 0.85;
  if (PIX) { pxDisc(c.x, c.y, 5); ctx.globalAlpha = 1; ctx.fillStyle = '#e4f8ff'; pxDisc(c.x - 1, c.y - 1, 2); }
  else ctx.fillRect(c.x - 4, c.y - 4, 8, 8);
  ctx.globalAlpha = 1;
  glowDot(c.x, c.y, 10, 'rgba(120,220,255,0.35)');
  if (PIX && P) { ctx.globalAlpha = 0.25; ctx.fillStyle = '#9fd8ff'; pxLine(c.parent.x, c.parent.y, c.x, c.y, 0.5); ctx.globalAlpha = 1; }
}

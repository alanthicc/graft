// ---------- drawing: inside the heart ----------
function drawAntibody(e) {
  if (!artOk('st_antibody')) { fallbackBlob(e.x, e.y, 6, '#d0d8e0'); return; }
  const hunt = e.state === 'hunt' && e.tgt;
  scaledAt(e.x, e.y, ENEMY_S, () => sg('st_antibody', e.x, e.y, 1, e.spin, hunt ? 0.8 + 0.4 * Math.sin(e.t * 14) : 0.4));
  if (hunt) glowDot(e.x, e.y, 8, 'rgba(255,90,110,0.35)');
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
function drawChoir(e) {
  const k = ENEMY_S * BOSS_S;
  if (!artOk('st_choir_body')) { fallbackBlob(e.x, e.y, 30, '#6a2a3a'); return; }
  scaledAt(e.x, e.y, k * (1 + 0.02 * beatPulse), () => sg('st_choir_body', e.x, e.y, 1, 0, 0.4 + (e.scream ? 0.6 + 0.4 * Math.sin(t * 20) : 0.4 * beatPulse)));
  if (e.scream) heartGlow(e.x, e.y + 6, 18, 0.4 + 0.2 * Math.sin(t * 20));
}
function drawChoirHead(h) {
  const k = ENEMY_S * BOSS_S;
  if (!artOk('st_choir_head')) { fallbackBlob(h.x, h.y, 12, '#9a3a5a'); return; }
  // it rears back as it sings
  scaledAt(h.x, h.y, k * (1 + 0.08 * h.sing), () => sg('st_choir_head', h.x, h.y - 2 * h.sing, 1, Math.sin(h.t * 1.3 + h.i) * 0.08 + 0.0001, 0.4 + 0.8 * h.sing));
  if (h.sing > 0.1) glowDot(h.x, h.y + 8, 8 * h.sing + 4, 'rgba(255,156,200,' + (0.5 * h.sing).toFixed(2) + ')');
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
function drawFirstGraft(e) {
  const k = ENEMY_S * BOSS_S, st = e.stage;
  // the heart inside: a dim glow at first, laid bare and huge in the last phase
  const hb = (st === 3 ? 1 : 0.35) * (0.6 + 0.6 * beatPulse);
  ctx.globalCompositeOperation = 'lighter';
  if (PIX) pxGlow(e.x, e.y + 4, (st === 3 ? 44 : 22) * (1 + 0.15 * beatPulse), 'rgba(255,60,90,' + (0.25 + 0.35 * hb).toFixed(2) + ')');
  ctx.globalCompositeOperation = 'source-over';
  if (!artOk('st_fg_ship')) { fallbackBlob(e.x, e.y, 26, '#c8d0d8'); return; }
  // the ship faces you: your own hull, turned around and grown three times over
  const wob = st === 3 ? 0.02 * Math.sin(t * 9) : 0;
  scaledAt(e.x, e.y, k * FG_K * (st === 3 ? 0.92 : 1), () => sg('st_fg_ship', e.x, e.y, 1, Math.PI + wob, st === 1 && e.burst ? 0.9 : 0.5));
  if (st >= 2 && artOk('st_fg_heart')) scaledAt(e.x, e.y + 2, k * (st === 3 ? 3 : 1.6) * (1 + 0.18 * beatPulse), () => spr('st_fg_heart', e.x, e.y + 2, 1));
  if (st === 2) {
    // its own grafted shell: a ring of cyan cells the colour of the ones you release
    ctx.fillStyle = '#9fd8ff';
    for (let i = 0; i < 18; i++) { const a = e.t * 0.6 + i * TAU / 18; ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 5 + i); if (PIX) pxDisc(e.x + Math.cos(a) * 46 * BOSS_GROW, e.y + Math.sin(a) * 42 * BOSS_GROW, 1.5); }
    ctx.globalAlpha = 1;
    if (PIX) { ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 4); pixText('RELEASE', e.x, e.y + 66 * BOSS_GROW, 8, 'rgba(255,215,154,0.9)', 'center'); ctx.globalAlpha = 1; }
  }
  if (st === 1 && PIX) {
    // where it is aiming: a faint line down from its guns
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = e.burst ? 0.18 : 0.06; ctx.fillStyle = '#ff6b7e';
    pxLine(e.x - 9, e.y + 40, e.x - 9, H, 0.5); pxLine(e.x + 9, e.y + 40, e.x + 9, H, 0.5);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}

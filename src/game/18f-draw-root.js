// ---------- drawing: the root, the hive's mind ----------
function drawPrism(e) {
  if (!artOk('st_prism')) { fallbackBlob(e.x, e.y, 10, '#7f5ae0'); return; }
  const firing = hazards.some(h => h.src === e && h.t < h.warn);
  scaledAt(e.x, e.y, ENEMY_S, () => sg('st_prism', e.x, e.y, 1, Math.sin(e.spin) * 0.25 + 0.0001, 0.4 + (firing ? 0.8 : 0.2 * Math.sin(e.t * 4))));
  glowDot(e.x, e.y, 8 + (firing ? 6 : 0), 'rgba(169,139,255,' + (firing ? 0.55 : 0.25) + ')');
}
function drawShard(e) {
  if (!artOk('st_shard')) { fallbackBlob(e.x, e.y, 5, '#a98bff'); return; }
  // a short trail of light behind it
  if (PIX) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; ctx.fillStyle = '#a98bff'; pxLine(e.x, e.y, e.x - Math.cos(e.a) * 16, e.y - Math.sin(e.a) * 16, 1); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  scaledAt(e.x, e.y, ENEMY_S, () => sg('st_shard', e.x, e.y, 1, e.a - Math.PI / 2 + 0.0001, 0.6));
}
function drawSeer(e) {
  if (!artOk('st_seer')) { fallbackBlob(e.x, e.y, 14, '#3478b0'); return; }
  const k = ENEMY_S * (0.85 + 0.15 * e.open);
  scaledAt(e.x, e.y, k, () => sg('st_seer', e.x, e.y, 1, e.spin * 0.3 + 0.0001, 0.3 + 0.6 * e.open));
  if (e.open > 0.2) glowDot(e.x, e.y, 10 * e.open + 4, 'rgba(154,216,255,' + (0.3 * e.open + 0.1 * Math.sin(t * 6)).toFixed(2) + ')');
}
function drawTesseract(e) {
  const V = tessVerts(e), k = ENEMY_S * BOSS_S;
  // the cube's edges: far ones faint and thin, near ones bright, all of it pulsing as light runs round the frame
  if (PIX) {
    ctx.globalCompositeOperation = 'lighter';
    for (const [a, b] of TESS_EDGES) {
      const A = V[a], B = V[b], z = (A.z + B.z) / 2, near = (z + 1) / 2;
      ctx.globalAlpha = 0.18 + 0.5 * near; ctx.fillStyle = near > 0.5 ? '#d6c8ff' : '#7f5ae0';
      pxLine(A.x, A.y, B.x, B.y, near > 0.6 ? 1 : 0.5);
      const u = (t * 0.8 + a * 0.13) % 1; ctx.globalAlpha = 0.6 * near; ctx.fillStyle = '#f6f0ff';
      pxDisc(A.x + (B.x - A.x) * u, A.y + (B.y - A.y) * u, 1);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // corners behind the heart first, then the heart, then the near corners
  const order = V.map((v, i) => i).sort((a, b) => V[a].z - V[b].z);
  const node = (v) => { if (artOk('st_tess_node')) scaledAt(v.x, v.y, k * (0.75 + 0.35 * v.p - 0.2), () => sg('st_tess_node', v.x, v.y, 1, e.ra + 0.0001, 0.3 + 0.5 * (v.z + 1) / 2)); };
  for (const i of order) if (V[i].z < 0) node(V[i]);
  ctx.globalCompositeOperation = 'lighter'; if (PIX) pxGlow(e.x, e.y, 30 * k * 0.6, 'rgba(169,139,255,0.35)'); ctx.globalCompositeOperation = 'source-over';
  if (artOk('st_tess_core')) scaledAt(e.x, e.y, k * (1 + 0.04 * Math.sin(t * 5)), () => sg('st_tess_core', e.x, e.y, 1, -e.ra * 0.5 + 0.0001, 0.6));
  else fallbackBlob(e.x, e.y, 18, '#b3243a');
  for (const i of order) if (V[i].z >= 0) node(V[i]);
}
function drawRootPetal(c) {
  if (!artOk('st_root_petal')) { fallbackBlob(c.x, c.y, 10, '#7f5ae0'); return; }
  const k = ENEMY_S * BOSS_S, a = c.a ?? 0, aiming = hazards.some(h => h.src === c && h.t < h.warn);
  // the petal's socket sits toward the seed, its blade points outward
  const rx = c.x - Math.cos(a) * 17 * k, ry = c.y - Math.sin(a) * 17 * k;
  scaledAt(rx, ry, k * ROOT_PK, () => sg('st_root_petal', rx, ry, 1, a - Math.PI / 2, 0.4 + (aiming ? 0.9 : 0.2 * Math.sin(t * 3 + c.i))));
}
function drawRoot(e) {
  const k = ENEMY_S * BOSS_S, st = e.stage, hot = st === 3 ? 1 : st === 2 ? 0.6 : 0.3;
  // the mind's light: slow rays in a twelve-fold wheel behind the seed
  ctx.globalCompositeOperation = 'lighter';
  if (PIX) {
    pxGlow(e.x, e.y, (52 + 16 * hot + 5 * Math.sin(t * 2)) * k * 0.6, 'rgba(150,110,255,' + (0.3 + 0.3 * hot).toFixed(2) + ')');
    ctx.fillStyle = '#d6c8ff';
    for (let i = 0; i < 12; i++) { const a = -e.spin * 0.5 + i * TAU / 12; ctx.globalAlpha = 0.08 + 0.12 * hot; pxLine(e.x + Math.cos(a) * 30 * k, e.y + Math.sin(a) * 30 * k, e.x + Math.cos(a) * (58 + 26 * hot) * k, e.y + Math.sin(a) * (58 + 26 * hot) * k, 0.5); }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (!artOk('st_root_core')) { fallbackBlob(e.x, e.y, 30, '#5a32b0'); return; }
  const pulse = 1 + 0.03 * Math.sin(t * (st === 3 ? 10 : 3));
  scaledAt(e.x, e.y, k * pulse, () => sg('st_root_core', e.x, e.y, 1, e.spin * 0.3 + 0.0001, 0.5 + 0.5 * hot));
  if (st === 1) { ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 6); ctx.fillStyle = '#9fd8ff'; if (PIX) pxArc(e.x, e.y, 36 * k * 0.6, 0, TAU, 1); ctx.globalAlpha = 1; }   // sealed while the crown holds
}

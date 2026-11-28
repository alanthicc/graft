// ---------- drawing: shots, bullets, particles ----------
function drawShots() {
  ctx.globalCompositeOperation = 'lighter';
  if (pixBullets()) {
    for (const s of shots) pixDraw(PB.shot, s.x, s.y);
    for (const s of shards) pixDraw(PB.shard[s.ripe > 0.99 ? 1 : 0][dir16(s.vx, s.vy)], s.x, s.y);
    ctx.globalCompositeOperation = 'source-over';
    return;
  }
  ctx.fillStyle = 'rgba(90,255,190,0.45)';
  for (const s of shots) { ctx.beginPath(); ctx.ellipse(s.x, s.y, 2.2, 7, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#eafff4';
  for (const s of shots) { ctx.beginPath(); ctx.moveTo(s.x, s.y - 7); ctx.lineTo(s.x + 0.9, s.y + 3); ctx.lineTo(s.x - 0.9, s.y + 3); ctx.fill(); }
  for (const s of shards) {
    const a = Math.atan2(s.vy, s.vx);
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a);
    ctx.fillStyle = s.ripe > 0.99 ? 'rgba(255,179,71,0.55)' : 'rgba(184,255,207,0.5)';
    ctx.beginPath(); ctx.ellipse(-2, 0, 8, 3.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fffbea'; ctx.beginPath(); ctx.ellipse(1, 0, 4, 1.4, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
}
function drawEBullets() {
  if (pixBullets()) {
    ctx.globalCompositeOperation = 'lighter';
    for (const b of eBullets) pixDraw(b.thorn ? PB.thornHalo : PB.seedHalo, b.x, b.y);
    ctx.globalCompositeOperation = 'source-over';
    for (const b of eBullets) {
      if (b.thorn) { pixDraw(PB.thorn[dir16(b.vx, b.vy)], b.x, b.y); continue; }
      pixDraw(PB.seedBody, b.x, b.y);
      pixDraw(PB.nucleus, b.x + Math.sin(b.life * 7) * 0.8, b.y + Math.cos(b.life * 7) * 0.8);
    }
    return;
  }
  // seeds: soft spore cells with a nucleus. Thorns: dark barbed spines.
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,110,170,0.4)'; ctx.beginPath();
  for (const b of eBullets) if (!b.thorn) { ctx.moveTo(b.x + b.r + 2.5, b.y); ctx.arc(b.x, b.y, b.r + 2.5, 0, TAU); }
  ctx.fill();
  ctx.fillStyle = 'rgba(255,40,60,0.4)'; ctx.beginPath();
  for (const b of eBullets) if (b.thorn) { ctx.moveTo(b.x + b.r + 3, b.y); ctx.arc(b.x, b.y, b.r + 3, 0, TAU); }
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ffc6dd'; ctx.beginPath();
  for (const b of eBullets) if (!b.thorn) { ctx.moveTo(b.x + b.r * 0.8, b.y); ctx.arc(b.x, b.y, b.r * 0.8, 0, TAU); }
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,248,0.85)'; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.fillStyle = '#b8336e'; ctx.beginPath();
  for (const b of eBullets) if (!b.thorn) { const ox = b.x + Math.sin(b.life * 7) * 0.8, oy = b.y + Math.cos(b.life * 7) * 0.8; ctx.moveTo(ox + b.r * 0.32, oy); ctx.arc(ox, oy, b.r * 0.32, 0, TAU); }
  ctx.fill();
  for (const b of eBullets) {
    if (!b.thorn) continue;
    const a = Math.atan2(b.vy, b.vx), L = b.r * 2.8, w = b.r * 0.75;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
    ctx.fillStyle = '#d4202f'; ctx.strokeStyle = '#1e0004'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(0, -w); ctx.lineTo(-L * 0.25, -w * 2); ctx.lineTo(-L * 0.15, -w * 0.6); ctx.lineTo(-L * 0.7, 0);
    ctx.lineTo(-L * 0.15, w * 0.6); ctx.lineTo(-L * 0.25, w * 2); ctx.lineTo(0, w); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd0d4'; ctx.fillRect(0, -0.5, L * 0.6, 1);
    ctx.restore();
  }
}
function drawParts() {
  if (PIX) return drawPartsPix();
  for (const q of parts) if (q.kind === 'goo') { const k = q.life / q.max; q.vy += 3; ctx.fillStyle = 'rgba(120,220,160,' + (0.7 * k).toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.size * 0.7, q.size, Math.atan2(q.vy, q.vx) + Math.PI / 2, 0, TAU); ctx.fill(); }
  for (const q of parts) if (q.kind === 'smoke') { const k = q.life / q.max; ctx.fillStyle = 'rgba(24,44,34,' + (0.45 * k).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (1.6 - k * 0.6), 0, TAU); ctx.fill(); }
  ctx.globalCompositeOperation = 'lighter';
  for (const q of parts) {
    const k = q.life / q.max;
    if (q.kind === 'spark') { ctx.globalAlpha = k; ctx.fillStyle = q.color; ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size); }
    else if (q.kind === 'ring') { ctx.globalAlpha = k; ctx.strokeStyle = '#c8ffd8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (1.2 - k), 0, TAU); ctx.stroke(); }
    else if (q.kind === 'muzzle') { ctx.globalAlpha = k; ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (1.4 - k * 0.6), 0, TAU); ctx.fill(); }
    else if (q.kind === 'wave') { ctx.globalAlpha = k * 0.7; ctx.strokeStyle = '#ffd79a'; ctx.lineWidth = 2 + 4 * k; ctx.beginPath(); ctx.arc(player.x, player.y, q.size * (1.05 - k * 0.6), 0, TAU); ctx.stroke(); }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for (const q of parts) if (q.kind === 'text') { ctx.globalAlpha = clamp(q.life / q.max * 2, 0, 1); txt(q.txt, q.x, q.y, 10, q.color, 'center', FM, 600); }
  ctx.globalAlpha = 1;
}

// pixel mode: the same particles on the pixel grid, with stepped fades
function drawPartsPix() {
  for (const q of parts) if (q.kind === 'goo') { const k = q.life / q.max; q.vy += 3; ctx.fillStyle = '#78dca0'; ctx.globalAlpha = 0.7 * k; pxDisc(q.x, q.y, q.size * 0.85); }
  for (const q of parts) if (q.kind === 'smoke') { const k = q.life / q.max; ctx.fillStyle = '#182c22'; ctx.globalAlpha = 0.45 * k; pxDisc(q.x, q.y, q.size * (1.6 - k * 0.6)); }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'lighter';
  for (const q of parts) {
    const k = q.life / q.max;
    if (q.kind === 'spark') { ctx.globalAlpha = qa(k); ctx.fillStyle = q.color; const z = Math.max(1, Math.round(q.size * PXS * 0.75)) / PXS; ctx.fillRect(Math.round((q.x - z / 2) * PXS) / PXS, Math.round((q.y - z / 2) * PXS) / PXS, z, z); }
    else if (q.kind === 'ring') { ctx.globalAlpha = k; ctx.fillStyle = '#c8ffd8'; pxDisc(q.x, q.y, q.size * (1.2 - k), 1.5); }
    else if (q.kind === 'muzzle') { ctx.globalAlpha = k; ctx.fillStyle = q.color; pxDisc(q.x, q.y, q.size * (1.4 - k * 0.6)); }
    else if (q.kind === 'wave') { ctx.globalAlpha = k * 0.7; ctx.fillStyle = '#ffd79a'; pxDisc(player.x, player.y, q.size * (1.05 - k * 0.6), 1.5 + 3 * k); }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for (const q of parts) if (q.kind === 'text') { ctx.globalAlpha = clamp(q.life / q.max * 2, 0, 1); txt(q.txt, q.x, q.y, 10, q.color, 'center', FM, 600); }
  ctx.globalAlpha = 1;
}

// ---------- drawing: Stage 2's creatures (art/pixel/st_*.png, made by tools/art/steel/stage2.py) ----------
// All sprites point down the screen (+y). Each is drawn scaled about its own centre by ENEMY_S (bosses also by
// BOSS_S), so the positions below are in the sprites' design units.
const sprE = (k, x, y, rot, a) => scaledAt(x, y, ENEMY_S, () => { spr(k, x, y, 1, rot || 0.0001); if (a) sprGlow(k + '_glow', x, y, 1, rot || 0.0001, a); });
function fallbackBlob(x, y, r, c) { ctx.fillStyle = fc(c); bioDisc(x, y, r); }
function drawLamprey(e) {
  const ok = artOk('st_lam_head');
  for (let i = e.segs - 1; i >= 0; i--) {
    const p = e.segPos[i]; if (!p) continue;
    const rot = p[2] - Math.PI / 2, pulse = 0.4 + 0.4 * Math.sin(t * 6 - i * 0.8);
    if (ok) sprE(i % 2 ? 'st_lam_seg2' : 'st_lam_seg', p[0], p[1], rot, pulse); else fallbackBlob(p[0], p[1], 8, '#5a4560');
  }
  const p0 = e.segPos[0], hr = p0 ? Math.atan2(e.y - p0[1], e.x - p0[0]) - Math.PI / 2 : 0;
  if (ok) sprE('st_lam_head', e.x, e.y, hr, 0.6 + 0.4 * Math.sin(t * 8) + (e.rodT < 0.3 ? 0.8 : 0)); else fallbackBlob(e.x, e.y, 10, '#8c2862');
}
function drawTurret(e) {
  if (!artOk('st_tur_base')) { fallbackBlob(e.x, e.y, 14, '#3a2b3f'); return; }
  scaledAt(e.x, e.y, ENEMY_S * GROUND_K, () => {
    if (artOk('st_rock')) spr('st_rock', e.x, e.y + 3, 1.15); else { ctx.fillStyle = 'rgba(0,0,0,0.35)'; bioDisc(e.x + 3, e.y + 4, 16); }
    spr('st_tur_base', e.x, e.y, 1);
    const r = e.gunA - Math.PI / 2, rc = (e.recoil || 0) * 3;
    const gx = e.x - Math.cos(e.gunA) * rc, gy = e.y - Math.sin(e.gunA) * rc;
    spr('st_tur_gun', gx, gy, 1, r);
    sprGlow('st_tur_gun_glow', gx, gy, 1, r, 0.45 + (e.fireT < 0.3 ? 0.9 : 0.25 * Math.sin(t * 5 + e.x)));
  });
  heartGlow(e.x, e.y, 6, 0.18 + 0.14 * Math.sin(t * 4 + e.x));
}
function drawNautilus(e) {
  // v51: the Sawmaw. The ring's frame comes from its spin, one claw period (an eighth of a turn) per SAW_F frames;
  // the eye stays upright, swelling as it fires the burst and as it swallows in the well
  if (!artOk('st_saw_core')) { fallbackBlob(e.x, e.y, 20, '#3a4660'); return; }
  const y = e.y + e.bob, per = TAU / 8, a = ((e.spin || 0) % per + per) % per;
  const key = 'st_saw_' + ((e.hand || 1) < 0 ? 'l' : 'r') + (Math.floor(a / per * SAW_F) % SAW_F);
  const fl = e.flare || 0, eyeK = 1 + 0.12 * (e.blink || 0) + 0.18 * Math.min(1, (e.gulp || 0) * 3);
  const K = ENEMY_S * NAUT_K * (e.k || 1);
  scaledAt(e.x, y, K * (1 + 0.07 * fl), () => {
    spr(key, e.x, y, 1); sprGlow(key + '_glow', e.x, y, 1, 0, 0.45 + 0.5 * fl + (e.welling ? 0.25 : 0));
  });
  scaledAt(e.x, y, K * eyeK, () => {
    spr('st_saw_core', e.x, y, 1);
    sprGlow('st_saw_core_glow', e.x, y, 1, 0, 0.5 + 0.3 * Math.sin(t * 5 + e.ph) + ((e.alt % 4 && e.fireT < 0.3) ? 0.6 : 0) + (e.blink || 0));
  });
}
function drawMite(e) {
  if (!artOk('st_mite')) { fallbackBlob(e.x, e.y, 5, '#ff8fbf'); return; }
  sprE('st_mite', e.x, e.y, (e.ang || Math.PI / 2) - Math.PI / 2, 0.6 + 0.4 * Math.sin(t * 14 + e.x0));
}
function drawLeech(e) {
  const h = e.host;
  if (e.mode === 'latched' && h && !h.dead && e.crown) {
    // a crown leech: a short vein from its sucker into the claws it holds
    const a = Math.atan2(h.y - e.y, h.x - e.x), sx = e.x + Math.cos(a) * 11, sy = e.y + Math.sin(a) * 11;
    ctx.fillStyle = fc(VEIN_DK); bioLine(sx, sy, sx + Math.cos(a) * 9, sy + Math.sin(a) * 9, 3);
    ctx.fillStyle = fc(VEIN); bioLine(sx, sy, sx + Math.cos(a) * 9, sy + Math.sin(a) * 9, 1.6);
  } else if (e.mode === 'latched' && h && !h.dead) {
    // the graft: a pulsing vein from the leech's sucker into its host
    const pulse = 0.5 + 0.5 * Math.sin(t * 9);
    ctx.fillStyle = fc(VEIN_DK); bioLine(e.x, e.y - 8, h.x, h.y, 3);
    ctx.fillStyle = fc(VEIN); bioLine(e.x, e.y - 8, h.x, h.y, 1.6);
    glowDot((e.x + h.x) / 2, (e.y + h.y) / 2 - 2, 10, 'rgba(255,70,90,' + (0.35 + 0.35 * pulse).toFixed(2) + ')');
    // the host's borrowed plating shows as a red rim
    ctx.globalAlpha = 0.25 + 0.2 * pulse; ctx.fillStyle = fc('#ff5a6e');
    if (PIX) pxDisc(h.x, h.y, (h.boxes && h.boxes[0] ? h.boxes[0][2] : 14) + 3, 1); else { ctx.strokeStyle = '#ff5a6e'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(h.x, h.y, (h.boxes && h.boxes[0] ? h.boxes[0][2] : 14) + 3, 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  if (!artOk('st_leech')) { fallbackBlob(e.x, e.y, 6, '#b3243a'); return; }
  const wr = Math.sin(t * 7 + e.x) * 0.12;
  if (e.gorged) {
    // gorged: swollen, throbbing fast, with a red glow so you know it's the one to shoot first
    const th = 0.5 + 0.5 * Math.sin(t * 16);
    glowDot(e.x, e.y, 14 + 4 * th, 'rgba(255,50,80,' + (0.3 + 0.3 * th).toFixed(2) + ')');
    scaledAt(e.x, e.y, 1.3 + 0.06 * th, () => sprE('st_leech', e.x, e.y, e.ang - Math.PI / 2 + wr, 0.8 + 0.2 * th));
    return;
  }
  // feeding: it swells a little as it gets close to gorged
  const k = e.mode === 'latched' ? Math.min(1, (e.fed || 0) / LEECH_GORGE) : 0;
  if (k > 0) scaledAt(e.x, e.y, 1 + 0.2 * k, () => sprE('st_leech', e.x, e.y, e.ang - Math.PI / 2 + wr, 0.55 + 0.45 * Math.sin(t * (9 + 6 * k))));
  else sprE('st_leech', e.x, e.y, e.ang - Math.PI / 2 + wr, 0.55 + 0.45 * Math.sin(t * 9));
}
function drawSpindle(e) {
  if (!artOk('st_sp_core') || !artOk('st_sp_arm')) { fallbackBlob(e.x, e.y, 24, '#5a4560'); return; }
  scaledAt(e.x, e.y, ENEMY_S * BOSS_S, () => {
    for (let i = 0; i < 3; i++) {
      const r = e.spin + i * TAU / 3;
      spr('st_sp_arm', e.x, e.y, 1, r); sprGlow('st_sp_arm_glow', e.x, e.y, 1, r, 0.5 + 0.4 * Math.sin(t * 6 + i * 2));
    }
    const beat = 1 + 0.05 * Math.max(0, Math.sin(t * 5));
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(beat, beat); ctx.translate(-e.x, -e.y);
    spr('st_sp_core', e.x, e.y, 1, -e.spin * 0.5 + 0.0001); sprGlow('st_sp_core_glow', e.x, e.y, 1, -e.spin * 0.5 + 0.0001, 0.6 + 0.4 * Math.sin(t * 5));
    ctx.restore();
  });
  heartGlow(e.x, e.y, 18, 0.3 + 0.2 * Math.sin(t * 5));
}
// v50: the Strider. Legs first (her front pair flash on their own hits), then the body, then the maw in her head
function drawMatriarch(e) {
  if (!artOk('st_m3_body')) { fallbackBlob(e.x, e.y, 34, '#5a1644'); return; }
  const k = ENEMY_S * BOSS_S, fl = FL;
  for (const f of MAT_SAC.fall) { FL = false; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - f.t / 2.2); spr(f.key, f.x, f.y, k, f.rot + 0.0001); ctx.restore(); }
  scaledAt(e.x, e.y, k, () => {
    const breathe = 1 + 0.018 * Math.sin(t * 2.2);
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(breathe, 1 / breathe); ctx.translate(-e.x, -e.y);
    spr('st_m3_body', e.x, e.y, 1);
    sprGlow('st_m3_body_glow', e.x, e.y, 1, 0, (e.stage === 3 ? 0.9 : 0.5) + 0.4 * Math.sin(t * (e.stage === 3 ? 9 : 4)));
    ctx.restore();
  });
  // Dec 3 (Pat): the legs sit over the body's knee sockets, not under them (they read as four holes)
  for (const side of [-1, 1]) {
    const S = side > 0 ? 'R' : 'L';
    for (let i = 0; i < 3; i++) {
      const L = M3_LEGS[i], hx = e.x + side * L[0], hy = e.y + L[1];
      if (i === 0 && e['legGone' + side]) { FL = fl; spr('st_m3_stump_' + S, hx, hy, k); continue; }
      const c = i === 0 ? e['leg' + side] : null, a = m3LegRot(e, i, side) + 0.0001;
      FL = c && !c.dead ? c.flashT > 0 : fl;
      spr('st_m3_leg_' + M3_LEG_KEYS[i] + S, hx, hy, k, a);
      sprGlow('st_m3_leg_' + M3_LEG_KEYS[i] + S + '_glow', hx, hy, k, a, 0.45 + 0.35 * Math.sin(t * 4 + i + side) + (c && c.snap < -0.1 ? 0.6 : 0));
    }
  }
  FL = fl;
  // her mouth is in the Gemini body itself: it glows when it opens
  heartGlow(e.x, e.y + M3_MAW, e.maw > 0.5 ? 22 : 10, e.maw > 0.5 ? 0.35 + 0.25 * Math.sin(t * 10) : 0.12);
}
// the egg sac behind her, filling the top of the sky: it sways less than she does, heaves slowly, and once she dies
// it sags away and fades
function drawMatSac() {
  const m = MAT_SAC.m; let x, y, a = 1;
  if (m && !m.dead && enemies.includes(m)) { x = 180 + (m.x - 180) * 0.7; y = m.y - 75; }
  else if (MAT_SAC.dieT >= 0 && t - MAT_SAC.dieT < SAC_HEAVE + SAC_SPLIT) { if (artOk('st_m3_sac')) drawSacBurst(t - MAT_SAC.dieT); return; }   // v52: it bursts
  else return;
  if (!artOk('st_m3_sac')) return;
  const k = ENEMY_S * BOSS_S, heave = 1 + 0.012 * Math.sin(t * 1.4);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y + 2 * Math.sin(t * 1.4)); ctx.scale(heave, 1 / heave);
  spr('st_m3_sac', 0, 0, k); ctx.restore();
}

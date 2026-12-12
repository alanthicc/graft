// ---------- drawing: the stages above the sky ----------
function sg(k, x, y, sc, rot, ga) { spr(k, x, y, sc, rot); if (ga) sprGlow(k + '_glow', x, y, sc, rot, ga); }
function drawMoth(e) {
  if (!artOk('st_moth')) { fallbackBlob(e.x, e.y, 12, '#b05424'); return; }
  // Dec 6 (art step 4): the wing beat is three drawn frames (wings 100, 90, 80% wide), not a canvas squash
  // Dec 7 (Pat: Stage 3 moths vanished and came back): the beat swung to 60% wide, asking for frames 3 and 4 that
  // don't exist, so the moth drew nothing for that part of every beat. It now swings 100% to 80%, frames 0 to 2
  const flap = 0.9 + 0.1 * Math.sin(e.t * 6 + e.x0), f = clamp(Math.round((1 - flap) * 10), 0, 2), fr = artOk('st_moth_f' + f) ? 'st_moth_f' + f : 'st_moth';
  scaledAt(e.x, e.y, ENEMY_S, () => {
    spr(fr, e.x, e.y, 1, 0);
    sprGlow('st_moth_glow', e.x, e.y, 1, 0, 0.5 + 0.4 * Math.sin(e.t * 5) + (e.shotT < 0.3 ? 0.6 : 0));
  });
  glowDot(e.x, e.y - 16, 5, 'rgba(255,190,90,' + (0.3 + 0.2 * Math.sin(e.t * 5)).toFixed(2) + ')');   // on the amber eye
}
function drawMine(e) {
  if (!artOk('st_mine')) { fallbackBlob(e.x, e.y, 10, '#b05a10'); return; }
  const late = e.t > e.fuse - 1.2, bl = late && Math.floor(t * 12) % 2;
  scaledAt(e.x, e.y, ENEMY_S, () => sg('st_mine', e.x, e.y, 1, e.spin, 0.5 + (bl ? 1 : 0.3 * Math.sin(e.t * 4))));
  if (bl) glowDot(e.x, e.y, 10, 'rgba(255,200,120,0.8)');
}
function drawWeaver(e) {
  // Dec 7: a weaver is one of the Heliostat's mirror dishes (tools/art/sun3.py), drawn square to the grid (no wobble)
  const P = e.pair;
  if (e.side < 0 && P && !P.dead && !P.gone) {
    drawBeam(e.x, e.y, P.x, P.y, Math.min(1, e.t / 1.2), LZ_RED, '#ffd0d4');   // Dec 12: red, it can't be grafted
    // v2: while the thread warms, a faint wide preview shows where it will burn, in the laser's language
    if (stageV2 && e.t < 1.2 && PIX) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.12 + 0.10 * (e.t / 1.2); ctx.fillStyle = '#bfe8ff'; pxLine(e.x, e.y, P.x, P.y, 6.5); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  }
  if (!artOk('st_weaver')) { fallbackBlob(e.x, e.y, 8, '#e08a20'); return; }
  scaledAt(e.x, e.y, ENEMY_S, () => sg('st_weaver', e.x, e.y, 1, 0, 0.6 + 0.4 * Math.sin(e.t * 9)));
}
function drawLancer(e) {
  // a small spinneret core, its lens flaring as it fires
  const c = e.charge || 0;
  // Dec 6 (art rule 1): its own core, drawn at its size (st_lens), not the Loom's core shrunk to half-size pixels
  if (!artOk('st_lens')) { fallbackBlob(e.x, e.y, 9, '#c04aa0'); return; }
  // it turns through its eight turn frames (the ring repeats every eighth of a turn), each drawn upright
  const f = Math.floor(((e.t * 0.8) % (TAU / 8)) / (TAU / 64)) & 7, k = artOk('st_lens_r' + f) ? 'st_lens_r' + f : 'st_lens';
  scaledAt(e.x, e.y, ENEMY_S * 0.85, () => sg(k, e.x, e.y, 1, k === 'st_lens' ? e.t * 0.8 + 0.0001 : 0, 0.5 + c));
  if (e.sealed) glowDot(e.x, e.y, 15 + Math.sin(e.t * 6) * 2, 'rgba(255,170,60,0.32)');
  glowDot(e.x, e.y + 8, 6 + 6 * c, (e.sap ? 'rgba(255,70,90,' : 'rgba(255,90,210,') + (0.35 + 0.5 * c).toFixed(2) + ')');
}
// v36 (Pat): the spinning threads look exactly as wide as the grid's beams (a laser of width LOOM_BEAM_W)
function drawLoomRay(x0, y0, x1, y1, hot) {
  if (!PIX) return;
  const w = LOOM_BEAM_W;
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = LZ_RED;   // Dec 12: red, its edge no longer grafts
  if (hot < 1) { ctx.globalAlpha = 0.25 + 0.4 * hot * (Math.floor(t * 30) % 2); pxLine(x0, y0, x1, y1, 0.5); }
  else {
    ctx.globalAlpha = 0.35; pxLine(x0, y0, x1, y1, w * 2.6);
    ctx.globalAlpha = 0.8; pxLine(x0, y0, x1, y1, w * 1.3);
    ctx.globalAlpha = 1; ctx.fillStyle = '#ffd0d4'; pxLine(x0, y0, x1, y1, w * 0.5);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function drawLoom(e) {
  const k = BOSS_S;
  if (e.rays > 0) { const L = e.rayLen || 520; for (const i of e.rayTips || [0, 2]) { const [x, y, a] = loomTip(e, i); drawLoomRay(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, e.rays); } }
  if (e.raySk && e.rays >= 1) { ctx.globalCompositeOperation = 'lighter'; for (const s of e.raySk) sapDraw(s, 1); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  if (!artOk('st_loom_ring')) { fallbackBlob(e.x, e.y, 30, '#7a3a0a'); return; }
  scaledAt(e.x, e.y, ENEMY_S * k, () => {
    sg('st_loom_ring', e.x, e.y, 1, e.spin + 0.0001, 0.6);
    sg('st_loom_core', e.x, e.y, 1, Math.sin(e.t) * 0.2 + 0.0001, 0.6 + 0.4 * Math.sin(e.t * 4));
  });
  heartGlow(e.x, e.y, 12, 0.3);
}
function drawCorSeg(c) {
  if (!artOk('st_cor_seg')) { fallbackBlob(c.x, c.y, 12, '#e08a20'); return; }
  const P = corSegPos(c);
  scaledAt(c.x, c.y, ENEMY_S * BOSS_S, () => sg('st_cor_seg', c.x, c.y, 1, P.a + Math.PI / 2, 0.5 + 0.4 * Math.sin(t * 4 + c.i)));
}
function drawCorona(e) {
  const k = ENEMY_S * BOSS_S, hot = e.stage === 3 ? 1 : e.stage === 2 ? 0.6 : 0.3;
  // the star's light: a wide breathing glow and slow rays turning behind the cage
  ctx.globalCompositeOperation = 'lighter';
  if (PIX) {
    pxGlow(e.x, e.y, (60 + 20 * hot + 6 * Math.sin(t * 3)) * k * 0.6, 'rgba(255,170,60,' + (0.35 + 0.3 * hot).toFixed(2) + ')');
    ctx.fillStyle = '#ffc04a';
    for (let i = 0; i < 10; i++) { const a = e.spin * 0.6 + i * TAU / 10; ctx.globalAlpha = 0.12 + 0.12 * hot; pxLine(e.x + Math.cos(a) * 26 * k, e.y + Math.sin(a) * 26 * k, e.x + Math.cos(a) * (60 + 30 * hot) * k, e.y + Math.sin(a) * (60 + 30 * hot) * k, 1.5); }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (!artOk('st_cor_core')) { fallbackBlob(e.x, e.y, 26, '#ffc04a'); return; }
  const pulse = 1 + 0.04 * Math.sin(t * (e.stage === 3 ? 14 : 5));
  scaledAt(e.x, e.y, k * pulse, () => sg('st_cor_core', e.x, e.y, 1, -e.spin * 0.4 + 0.0001, 0.7 + 0.5 * hot));
  if (e.stage === 1) { ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 6); ctx.fillStyle = '#9fd8ff'; if (PIX) pxArc(e.x, e.y, 20 * k, 0, TAU, 1); ctx.globalAlpha = 1; }   // sealed while the ring holds
}

// ---------- boss entrances ----------
// When a stage's guardian arrives, the field clears, black bars close in like a film, its name is stamped in
// steel with a line about it, and its own song starts. It cannot be hurt until the bars open.
let cine = null;
const CINE_LEN = 3.4;
const cineLocked = (e) => !!cine && (e === cine.boss || e.parent === cine.boss);
function bossIntro(boss, kicker, epithet, color) {
  cancelBullets(); hazards = [];
  cine = { t: 0, name: boss.name, kicker, epithet, color: color || '#ff6b7e', boss };
  if (/GUARDIAN/.test(kicker)) boss.guardian = true;
  sfx.boomBig && sfx.boomBig(180); shake = Math.max(shake, 0.35); rumble(0.7, 0.5, 600);
  storyTalk(boss.type);
  later(0.05, () => say(boss.name.replace(/^THE /, 'The ').toLowerCase().replace(/(^|\s)\w/g, m => m.toUpperCase()) + '.', 5));
}
function updateCine(dt) {
  if (!cine) return;
  cine.t += dt;
  if (cine.t >= CINE_LEN) cine = null;
}
function drawCine() {
  if (!cine) return;
  const c = cine, inA = clamp(c.t / 0.5, 0, 1), outA = clamp((CINE_LEN - c.t) / 0.5, 0, 1), a = Math.min(inA, outA);
  const e3 = 1 - Math.pow(1 - a, 3), bar = 54 * e3, low = 114 * e3;   // Dec 2 (Pat): the bottom bar rises far enough to hold the name
  ctx.fillStyle = '#020305'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - low, W, low);
  ctx.fillStyle = c.color; ctx.globalAlpha = a; ctx.fillRect(0, bar - 0.5, W, 0.5); ctx.fillRect(0, H - low, W, 0.5);
  // the name, stamped in: it drops from a little too big and settles
  const nt = clamp((c.t - 0.45) / 0.35, 0, 1);
  if (nt > 0) {
    ctx.globalAlpha = a * nt;
    txt(c.kicker, W / 2, H - 94, 9, c.color, 'center', FM, 600);
    const sz = 26 + 10 * (1 - nt);
    steelText(c.name, W / 2, H - 70, sz, '#ffffff', '#9aa6b4', c.color);
    if (c.t > 1.1) { ctx.globalAlpha = a * clamp((c.t - 1.1) / 0.4, 0, 1); txt(c.epithet.toUpperCase(), W / 2, H - 54, 8, UI.soft, 'center', FM, 500); }
    const sw = clamp((c.t - 0.45) / 0.5, 0, 1); ctx.globalAlpha = a; ctx.fillStyle = c.color;
    ctx.fillRect(W / 2 - 150 * sw, H - 64, 300 * sw, 0.5);
  }
  ctx.globalAlpha = 1;
}

// ---------- HUD and screens ----------
function txt(s, x, y, size, color, align, font, weight) {
  if (PIX) return pixText(s, x, y, size, color || '#e6f2ea', align || 'left', (weight || 600) >= 700 || font === FD);
  ctx.font = (weight || 600) + ' ' + size + 'px ' + (font || FM); ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color || '#e6f2ea'; ctx.fillText(s, x, y);
}
const pad = (n, l) => String(Math.floor(n)).padStart(l, '0');
function drawHUD() {
  txt(pad(score, 8), 10, 20, 15, '#e6f2ea');
  txt('HI ' + pad(Math.max(hiscore, score), 8), 10, 33, 9, '#7f9c94', 'left', FM, 500);
  const cm = chainMult();
  txt('CHAIN ' + chain, 10, 49, 10, chain ? '#b8ffcf' : '#56706a');
  txt('x' + cm.toFixed(1), 70, 49, 10, chain ? '#ffd79a' : '#56706a');
  if (streak >= 3) { ctx.globalAlpha = 0.5 + 0.5 * clamp(streakT / STREAK_TIME, 0, 1); txt('STREAK ' + streak + '  x' + streakMult().toFixed(1), 108, 49, 10, '#ff9cc8'); ctx.globalAlpha = 1; }
  if (MODE.key !== 'arcade') txt(MODE.name, W - 10, 40, 8, '#7f9c94', 'right', FM, 500);
  for (let i = 0; i < Math.min(lives - 1, 6); i++) drawShip(16 + i * 16, 64, 0.5);
  if (bossRef && !bossRef.dead && bossRef.phase !== 'enter') {
    let hp = Math.max(0, bossRef.hp), max = bossRef.maxhp + (bossRef.childMax || 0);
    for (const e of enemies) if (e.parent === bossRef && !e.dead) hp += Math.max(0, e.hp);
    const phase = bossRef.stage ? '  PHASE ' + bossRef.stage + '/3' : '';
    txt(bossRef.name + phase, W / 2, 86, 9, '#ff9aa8', 'center');
    ctx.fillStyle = 'rgba(6,16,16,0.75)'; ctx.fillRect(30, 90, W - 60, 5);
    ctx.fillStyle = '#ff5d7a'; ctx.fillRect(31, 91, (W - 62) * clamp(hp / max, 0, 1), 3);
  }
  // shell panel
  const n = graftCount(), rs = ringsStarted();
  let ripe = 0; for (const r of rings) for (const g of r) if (g) ripe += Math.min(1, g.age / RIPE_TIME);
  const y = H - 14;
  ctx.fillStyle = 'rgba(6,16,16,0.6)'; ctx.fillRect(6, y - 22, 172, 28);
  txt('SHELL', 12, y - 9, 9, '#7f9c94');
  txt(n + '/36', 48, y - 9, 11, n === 36 ? '#ffb347' : '#e6f2ea');
  for (let i = 0; i < 3; i++) { ctx.fillStyle = ringCount(i) === RING_N[i] ? '#ffb347' : ringCount(i) ? '#b8ffcf' : 'rgba(184,255,207,0.15)'; ctx.fillRect(98 + i * 9, y - 16, 6, 6); }
  txt(rs ? '-' + rs * 8 + '% SPD' : 'FULL SPD', 128, y - 9, 8, rs ? '#ffd79a' : '#56706a', 'left', FM, 500);
  ctx.fillStyle = 'rgba(184,255,207,0.12)'; ctx.fillRect(12, y - 3, 160, 3);
  ctx.fillStyle = '#b8ffcf'; ctx.fillRect(12, y - 3, 160 * n / 36, 3);
  if (n) { ctx.fillStyle = '#ffb347'; ctx.fillRect(12, y - 3, 160 * ripe / 36, 3); }
  ctx.fillStyle = 'rgba(6,16,16,0.6)'; ctx.fillRect(184, y - 22, 170, 28);
  if (n) {
    const ph = previewRelease(true), pt = previewRelease(false);
    txt((touchMode ? 'HOLD ' : 'HOLD X ') + '+' + ph.pts, 190, y - 9, 9, ph.n >= 12 ? '#b8ffcf' : '#ffd79a');
    txt(ph.n >= 12 ? 'CHAIN+' : (12 - ph.n) + ' TO CHAIN', 348, y - 9, 8, ph.n >= 12 ? '#b8ffcf' : '#56706a', 'right', FM, 500);
    txt((padMode ? (padPS ? 'TAP CROSS ' : 'TAP A ') : touchMode ? 'TAP ' : 'TAP X ') + '+' + pt.pts + ' (' + pt.n + ')', 190, y + 2, 8, pt.n >= 12 ? '#b8ffcf' : '#a9c4bb', 'left', FM, 500);
  } else txt('GRAZE SEEDS TO GROW', 190, y - 4, 9, '#56706a');
  if (toast) { const a = clamp(Math.min(toast.t * 6, (2.8 - toast.t) * 3), 0, 1); ctx.globalAlpha = a; txt(toast.text, W / 2, H - 48, 9, toast.color, 'center'); ctx.globalAlpha = 1; }
}
function drawBanner() {
  if (!banner) return;
  const b = banner, a = clamp(Math.min(b.t * 4, (b.dur - b.t) * 3), 0, 1), y = 270;
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(3,13,13,0.6)'; ctx.fillRect(0, y - 34, W, 54);
  ctx.fillStyle = b.color; ctx.fillRect(0, y - 34, W, 1); ctx.fillRect(0, y + 19, W, 1);
  txt(b.text, W / 2, y - 2, 22, b.color, 'center', FD, 800);
  if (b.sub) txt(b.sub, W / 2, y + 12, 9, '#c8dcd4', 'center', FM, 500);
  ctx.globalAlpha = 1;
}
function dim(a) { ctx.fillStyle = 'rgba(3,13,13,' + a + ')'; ctx.fillRect(0, 0, W, H); }
const DEMO = (() => { const l = []; for (let ri = 0; ri < 3; ri++) for (let si = 0; si < RING_N[ri]; si++) if ((ri < 2) || si % 3 !== 1) l.push({ ring: ri, slot: si, age: ri === 0 ? 9 : ri === 1 ? 2.5 : 0.8 }); return l; })();
function drawTitle() {
  dim(0.3);
  txt('GRAFT', W / 2, 150, 54, '#f2ecdc', 'center', FD, 800);
  ctx.fillStyle = '#ffb347'; ctx.fillRect(W / 2 - 70, 164, 140, 2);
  txt('A VERTICAL SHOOTER  ·  STAGE 1', W / 2, 184, 9, '#a9c4bb', 'center', FM, 500);
  const cx = W / 2, cy = 268 + Math.sin(t * 1.6) * 4;
  drawShip(cx, cy, 1.3);
  drawShellAt(cx, cy, DEMO.map(g => { const a = g.slot * TAU / RING_N[g.ring] + ringRot[g.ring], r = RING_R[g.ring] * 1.4; return Object.assign({ pos: [cx + Math.cos(a) * r, cy + Math.sin(a) * r] }, g); }), 1.4);
  ctx.fillStyle = '#fff'; if (PIX) pxDisc(cx, cy, 2.6); else { ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, TAU); ctx.fill(); }
  const lines = [
    ['Only the white core kills you.', '#e6f2ea'],
    ['Brush past pink seeds to graft them on.', '#ff8fbf'],
    ['Grafts ripen to amber and score more.', '#ffd79a'],
    ['Each ring you grow slows you down.', '#a9c4bb'],
    [padMode ? (padPS ? 'CROSS: tap sheds the outer ring,' : 'A: tap sheds the outer ring,') : touchMode ? 'RELEASE: tap sheds the outer ring,' : 'X: tap sheds the outer ring,', '#a9c4bb'],
    ['hold fires the whole shell. 12+ builds chain.', '#a9c4bb'],
    ['Red thorns crack grafts. Dodge them.', '#ff6b7e'],
    [padMode ? (padPS ? 'Stick or d-pad flies. Hold R1 to focus.' : 'Stick or d-pad flies. Hold RB to focus.') : touchMode ? 'Drag to fly. FOCUS slows you down.' : 'Arrows or WASD fly. Hold Shift to focus.', '#a9c4bb'],
  ];
  lines.forEach((l, i) => txt(l[0], W / 2, 352 + i * 16, 10, l[1], 'center', FM, 500));
  ctx.fillStyle = 'rgba(11,26,26,0.8)'; ctx.fillRect(56, 478, 248, 34);
  ctx.strokeStyle = '#1f3a36'; ctx.lineWidth = 1; ctx.strokeRect(56.5, 478.5, 247, 33);
  txt('<', 70, 499, 13, '#7f9c94', 'center', FD, 600); txt('>', 290, 499, 13, '#7f9c94', 'center', FD, 600);
  txt(MODE.name, W / 2, 495, 12, MODE.key === 'arcade' ? '#ffb347' : '#b8ffcf', 'center', FD, 600);
  txt(MODE.desc, W / 2, 507, 7, '#a9c4bb', 'center', FM, 500);
  if (Math.floor(t * 2) % 2 === 0) txt(prompt2('TO LAUNCH'), W / 2, 538, 13, '#ffb347', 'center', FD, 600);
  txt('HI ' + pad(hiscore, 8) + '  ' + MODE.name, W / 2, 560, 10, '#7f9c94', 'center');
  txt(padMode ? (padPS ? 'D-PAD: MODE   SHARE: MUSIC   OPTIONS: PAUSE' : 'D-PAD: MODE   VIEW: MUSIC   MENU: PAUSE') : touchMode ? 'Tap the box to change mode' : 'LEFT/RIGHT: MODE   M: SOUND   N: MUSIC   V: VOICE   P: PAUSE', W / 2, 578, 8, '#56706a', 'center', FM, 500);
}
function drawOver() {
  dim(clamp(stateT, 0, 1) * 0.6);
  if (stateT < 0.6) return;
  txt('WITHERED', W / 2, 250, 30, '#ff6b7e', 'center', FD, 800);
  txt('SCORE ' + pad(score, 8) + (score >= hiscore && score > 0 ? '  NEW BEST' : ''), W / 2, 280, 11, '#e6f2ea', 'center');
  drawStats(300, '#a9c4bb');
  if (stateT > 1.2 && Math.floor(t * 2) % 2 === 0) txt(prompt2('TO TRY AGAIN'), W / 2, 360, 12, '#ffb347', 'center', FD, 600);
}
function drawClear() {
  if (stateT < 1.2) return;
  dim(clamp(stateT - 1.2, 0, 1) * 0.55);
  txt('SKY HELD', W / 2, 236, 28, '#ffb347', 'center', FD, 800);
  txt('SHIP BONUS ' + lives + ' x 10000 = ' + bonus, W / 2, 266, 10, '#c8dcd4', 'center', FM, 500);
  drawStats(284, '#c8dcd4');
  txt('SCORE ' + pad(score, 8) + (score >= hiscore ? '  NEW BEST' : ''), W / 2, 344, 13, '#e6f2ea', 'center');
  txt('Stage 2 is still growing.', W / 2, 368, 10, '#7f9c94', 'center', FM, 500);
  if (stateT > 3 && Math.floor(t * 2) % 2 === 0) txt(prompt2('FOR TITLE'), W / 2, 398, 12, '#ffb347', 'center', FD, 600);
}
function drawStats(y, c) {
  txt('GRAFTED ' + stats.grafts + '   RELEASES ' + stats.releases + '   OVERGROWTHS ' + stats.overgrowths, W / 2, y, 9, c, 'center', FM, 500);
  txt('BEST CHAIN ' + bestChain + '   BEST STREAK ' + stats.bestStreak + '   BIGGEST RELEASE ' + bestRelease, W / 2, y + 16, 9, c, 'center', FM, 500);
  if (MODE.key !== 'arcade') txt(MODE.name + ' MODE', W / 2, y + 32, 8, '#7f9c94', 'center', FM, 500);
}
function drawPaused() {
  dim(0.6);
  txt('PAUSED', W / 2, 300, 26, '#e6f2ea', 'center', FD, 800);
  txt(padMode ? (padPS ? 'Press Options or Cross to resume' : 'Press Menu or A to resume') : touchMode ? 'Tap to resume' : 'Press P or Enter to resume', W / 2, 324, 10, '#a9c4bb', 'center', FM, 500);
}

// an enemy, pushed back by its knockback (by whole pixels in pixel mode), with its armour cracks on top
function drawEnemy(e) {
  let kx = e.kbx || 0, ky = e.kby || 0;
  if (PIX) { kx = Math.round(kx * PXS) / PXS; ky = Math.round(ky * PXS) / PXS; }
  FL = e.flashT > 0;
  if (kx || ky) { ctx.save(); ctx.translate(kx, ky); e.draw(e); FL = false; drawCracks(e); ctx.restore(); }
  else { e.draw(e); FL = false; drawCracks(e); }
}
// danger: the screen's edges pulse red while a boss warning sounds, and throb on heat critical or your last ship
function drawDanger() {
  let a = 0;
  if (banner && banner.text === 'WARNING' && banner.t < banner.dur) a = 0.55 * (0.5 + 0.5 * Math.sin(banner.t * TAU * 1.05 - 1.2));
  else if (state === 'play' && player.alive && (heatStep >= 3 || lives === 1)) a = 0.16 * Math.max(0, Math.sin(t * TAU * 0.9));
  if (a <= 0.01 || RM) return;
  const bands = PIX ? 6 : 10;
  for (let i = 0; i < bands; i++) {
    const w = 4 + i * 4; ctx.fillStyle = 'rgba(255,40,56,' + (a * (1 - i / bands) * 0.5).toFixed(3) + ')';
    ctx.fillRect(-20, -20, W + 40, w + 20); ctx.fillRect(-20, H - w, W + 40, w + 20);
    ctx.fillRect(-20, -20, w + 20, H + 40); ctx.fillRect(W - w, -20, w + 20, H + 40);
  }
}
function render() {
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  if (PIX) ctx.imageSmoothingEnabled = false;
  shX = shY = 0;
  if (shake > 0 && !RM) {
    shX = rand(-1, 1) * shake * 9; shY = rand(-1, 1) * shake * 9;
    if (PIX) { shX = Math.round(shX * PXS) / PXS; shY = Math.round(shY * PXS) / PXS; }  // shake by whole pixels
    ctx.translate(shX, shY);
  }
  drawBackground();
  if (state !== 'title') {
    for (const e of enemies) if (e.ground) drawEnemy(e);
    for (const e of enemies) if (!e.ground) drawEnemy(e);
    FL = false;
    drawShots();
    drawPlayer();
    drawParts();
    drawEBullets();
    drawCore();
  } else drawParts();
  drawDanger();
  const fa = flash * (RM ? 0.5 : 1);
  if (fa > 0) { ctx.fillStyle = 'rgba(255,245,225,' + Math.min(0.6, fa * 2).toFixed(2) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); }
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  if (state === 'title') drawTitle();
  else {
    drawHUD(); drawBanner();
    if (state === 'over') drawOver();
    else if (state === 'clear') drawClear();
    else if (state === 'paused') drawPaused();
  }
}


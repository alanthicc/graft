// ---------- HUD and screens ----------
// Dec 17 (Pat): UI/HUD/story/banner text is smooth Barlow Condensed (display) +
// IBM Plex Mono (labels/numbers), matching the approved mocks; the 5x7 pixel
// font stays in-world only (txtPix: popups, BUZZ, release preview, RELEASE).
// Condensed display runs narrower than the pixel face at the same nominal size,
// so display sizes bump up centrally to keep header presence; tracked caps get
// a little letter-spacing. Only the embedded weights are requested (display
// 600/700, mono 500/600) so no faux-bold synthesis smears the letterforms.
const txtEff = (size, font) => font === FD ? size * (size >= 24 ? 1.2 : size >= 17 ? 1.15 : size >= 11 ? 1.08 : 1.04) : size;
const txtWt = (font, weight) => font === FD ? ((weight || 600) >= 700 ? 700 : 600) : ((weight || 500) >= 600 ? 600 : 500);
const txtTrack = (size, font, tracking) => tracking !== undefined ? tracking : (font === FD && size >= 11 ? txtEff(size, font) * 0.03 : 0);
function txtSet(size, font, weight) { ctx.font = txtWt(font, weight) + ' ' + txtEff(size, font) + 'px ' + (font || FM); }
function txtWidth(s, size, font, weight, tracking) {
  font = font || FM; txtSet(size, font, weight);
  const tr = txtTrack(size, font, tracking);
  const m = ctx.measureText(String(s));
  return (m && m.width !== undefined ? m.width : String(s).length * txtEff(size, font) * 0.5) + tr * Math.max(0, String(s).length - 1);
}
function txt(s, x, y, size, color, align, font, weight, tracking) {
  s = String(s); font = font || FM; align = align || 'left';
  txtSet(size, font, weight); ctx.textBaseline = 'alphabetic';
  const tr = txtTrack(size, font, tracking), w = txtWidth(s, size, font, weight, tr);
  let x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const draw = (dx, dy, col) => {
    ctx.fillStyle = col; ctx.textAlign = 'left';
    if (!tr) { ctx.fillText(s, x0 + dx, y + dy); return; }
    let cx = x0 + dx;
    for (const ch of s) { ctx.fillText(ch, cx, y + dy); const m = ctx.measureText(ch); cx += (m && m.width !== undefined ? m.width : txtEff(size, font) * 0.5) + tr; }
  };
  // small text over stage/painting keeps the pixel font's readable drop shadow
  if (size <= 13) draw(0.6, 0.6, 'rgba(5,8,12,0.55)');
  draw(0, 0, color || '#e6f2ea');
}
// in-world pixel text (popups and prompts inside the playfield)
function txtPix(s, x, y, size, color, align, weight) {
  if (PIX) return pixText(s, x, y, size, color || '#e6f2ea', align || 'left', (weight || 600) >= 700);
  return txt(s, x, y, size, color, align, FM, 600);
}
const pad = (n, l) => String(Math.floor(n)).padStart(l, '0');
// the HUD and menus share the ships' look: dark steel plates with chamfered corners, bevelled edges, rivets and a
// red vein with a beating node. Everything is drawn in half-unit rows so it lands on the pixel grid.
const UI = { bg: 'rgba(10,12,16,0.84)', edge: '#05070a', hi: '#7f8a98', lo: '#262b33', txt: '#e8edf2', sub: '#9ea8b5', soft: '#c3cad3', mute: '#5d6672',
  red: '#ff5a6e', vein: '#8f1d2f', amber: '#ffb347', seed: '#8affb8', well: '#171b22' };
// Dec 3 (phone speed): a plate's chamfered body is many half-unit rows; on the game's plain pixel grid it is baked
// once per size and colour and stamped with one drawImage on the same pixels.
const UIROW_C = new Map();
function uiRows(x, y, w, h, c, col) {
  if (PIX) {
    const m = ctx.getTransform && ctx.getTransform(), sc = solidCol(col);
    if (sc && m && m.a === PXS && m.d === PXS && m.b === 0 && m.c === 0 && Number.isInteger(x * PXS) && Number.isInteger(y * PXS) && w > 0 && h > 0 && w < 400 && h < 700) {
      const cv = spriteCache(UIROW_C, w + '|' + h + '|' + c + '|' + sc[0], Math.ceil(w * PXS), Math.ceil(h * PXS), g => {
        g.scale(PXS, PXS); g.fillStyle = sc[0];
        for (let yy = 0; yy < h - 0.01; yy += 0.5) { const li = Math.max(0, c - yy), ri = Math.max(0, c - (h - 0.5 - yy)); g.fillRect(li, yy, Math.max(0, w - li - ri), 0.5); }
      });
      if (cv) {
        const a0 = ctx.globalAlpha;
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a0 * sc[1];
        ctx.drawImage(cv, Math.round(m.a * x + m.e), Math.round(m.d * y + m.f));
        ctx.restore(); ctx.globalAlpha = a0;
        return;
      }
    }
  }
  const p = 0.5; ctx.fillStyle = col;
  for (let yy = 0; yy < h - 0.01; yy += p) { const li = Math.max(0, c - yy), ri = Math.max(0, c - (h - p - yy)); ctx.fillRect(x + li, y + yy, Math.max(0, w - li - ri), p); }
}
function uiNode(x, y, r) {
  const b = 0.5 + 0.5 * Math.sin(t * 5.2);
  glowDot(x, y, r * 3.2, 'rgba(255,70,100,' + (0.25 + 0.35 * b).toFixed(2) + ')');
  ctx.fillStyle = UI.vein; tDisc(x, y, r + 0.5); ctx.fillStyle = b > 0.6 ? '#ffb0b8' : UI.red; tDisc(x, y, r);
}
function plate(x, y, w, h, o) {
  o = o || {}; const c = o.c ?? 4;
  uiRows(x - 0.5, y - 0.5, w + 1, h + 1, c + 0.5, UI.edge);
  uiRows(x, y, w, h, c, o.bg || UI.bg);
  ctx.globalAlpha *= 0.7; ctx.fillStyle = UI.hi;
  ctx.fillRect(x + c, y, w - c, 0.5); ctx.fillRect(x, y + c, 0.5, h - c);
  for (let yy = 0; yy < c; yy += 0.5) ctx.fillRect(x + c - yy - 0.5, y + yy, 0.5, 0.5);
  ctx.fillStyle = UI.lo; ctx.fillRect(x, y + h - 0.5, w - c, 0.5); ctx.fillRect(x + w - 0.5, y, 0.5, h - c);
  ctx.globalAlpha /= 0.7;
  if (o.rivets !== false && w > 30) { ctx.fillStyle = UI.hi; for (const [rx, ry] of [[x + w - 3, y + 2], [x + 2.5, y + h - 3]]) ctx.fillRect(rx, ry, 1, 1); }
  if (o.vein) {
    const vy = y + h - 2.5, x0 = x + c + 3, x1 = x + w - c - 3;
    ctx.fillStyle = UI.vein; ctx.fillRect(x0, vy, x1 - x0, 0.5);
    const k = (t * 0.35 + (o.ph || 0)) % 1; ctx.fillStyle = UI.red; ctx.fillRect(x0 + (x1 - x0) * k - 3, vy, 6, 0.5);
    uiNode(o.node ?? x0, vy + 0.25, 1);
  }
}
// big lettering cast in steel: a dark drop shadow, a mid-steel body, a bright upper half and a red seam
function steelText(str, x, y, size, top, body, seam) {
  const cap = txtEff(size, FD) * 0.72, gt = y - cap;   // Barlow cap height; baseline is y
  txt(str, x, y, size, body || '#7f8a98', 'center', FD, 700);
  ctx.save(); ctx.beginPath(); ctx.rect(0, gt - cap * 0.06, W, cap * 0.56); ctx.clip();
  txt(str, x, y, size, top || '#e8edf2', 'center', FD, 700); ctx.restore();
  if (seam) { ctx.save(); ctx.beginPath(); ctx.rect(0, gt + cap * 0.48, W, cap * 0.15); ctx.clip(); txt(str, x, y, size, seam, 'center', FD, 700); ctx.restore(); }
}
function chevron(x, y, dir, col) { ctx.fillStyle = col; for (let i = 0; i < 4; i++) { ctx.fillRect(x + dir * i * 0.5, y - 2 + i * 0.5, 1, 0.5); ctx.fillRect(x + dir * i * 0.5, y + 1.5 - i * 0.5, 1, 0.5); } }
function diamond(x, y, r, col) { ctx.fillStyle = col; for (let i = -r; i < r; i += 0.5) { const hw = r - Math.abs(i + 0.25); ctx.fillRect(x - hw, y + i, hw * 2, 0.5); } }
// Dec 10 (Pat): the HUD reacts — the CHAIN line pops when the chain grows, the HEAT line flashes when heat steps up
let hudPrevChain = 0, hudChainFlashT = -99, hudPrevHeatStep = 0, hudHeatFlashT = -99, hudScoreFlashT = -99;
let hudChainMile = 0, hudChainPopT = -99, hudStreakMile = 0, hudStreakPopT = -99;
function drawHUD() {
  // Dec 16 (Pat): corner-numeral HUD. PLAYER xN text, no stage name or ship
  // icons; one huge percentage top-right; shell/score bottom strips;
  // chain/streak only pop up when pertinent. Pearl ring stays at the ship.
  const cm = chainMult();
  if (chain > hudPrevChain) hudChainFlashT = t;
  hudPrevChain = chain;
  const chainMile = Math.floor(chain / 25);
  if (chainMile > hudChainMile && chain > 0) hudChainPopT = t;
  hudChainMile = chainMile;
  const streakMile = Math.floor(streak / 25);
  if (streakMile > hudStreakMile && streak > 0) hudStreakPopT = t;
  hudStreakMile = streakMile;
  if (heatStep > hudPrevHeatStep) hudHeatFlashT = t;
  hudPrevHeatStep = heatStep;
  const hf = clamp(1 - (t - hudHeatFlashT) / 0.4, 0, 1);
  // boss health first: it owns the huge corner numeral while a boss lives
  let bossF = null;
  if (bossRef && !bossRef.dead && bossRef.phase !== 'enter') {
    let hp = Math.max(0, bossRef.hp); const max = bossRef.maxhp + (bossRef.childMax || 0);
    for (const e of enemies) if (e.parent === bossRef && !e.dead && !e.steal) hp += Math.max(0, e.hp);
    bossF = max > 0 ? clamp(hp / max, 0, 1) : 0;
  }
  txt('PLAYER x' + lives, 10, 20, 11, UI.txt, 'left', FD, 700);
  if (MODE.key !== 'arcade') txt(MODE.name, 10, 33, 8, UI.sub, 'left', FM, 500);
  if (bossF !== null) {
    txt('BOSS LIFE', W - 10, 16, 8, UI.sub, 'right', FM, 500);
    txt((bossF * 100).toFixed(3) + '%', W - 10, 44, 27, '#7de8ff', 'right', FD, 800);
    txt(bossRef.name, W - 10, 58, 8, UI.soft, 'right', FM, 500);
    if (bossRef.stage) { const nd = bossRef.stages || 3; for (let i = 0; i < nd; i++) diamond(W - 14 - i * 9, 67, 2.5, i < bossRef.stage ? '#c8a35e' : UI.lo); }
    ctx.fillStyle = UI.well; ctx.fillRect(W - 150, 74, 140, 3);
    ctx.fillStyle = '#b3243a'; ctx.fillRect(W - 150, 74, 140 * bossF, 3);
    ctx.fillStyle = UI.red; ctx.fillRect(W - 150, 74, 140 * bossF, 1);
    if (bossF > 0) uiNode(W - 150 + 140 * bossF, 75.5, 1.1);
  } else {
    txt(bioLook ? 'INFECTION' : 'HEAT', W - 10, 16, 8, UI.sub, 'right', FM, 500);
    txt((heat * 100).toFixed(3) + '%', W - 10, 44, 27 + hf * 3, heatStep >= 3 ? '#ff5d6c' : '#ff9cc8', 'right', FD, 800);
    txt('MAXIMUM x' + heatScore().toFixed(2), W - 10, 58, 8, UI.soft, 'right', FM, 500);
  }
  // pertinent popups: milestones briefly, chain expiry while it matters
  const chainEnding = chain > 0 && chainT <= 2;
  const chainPopA = chainEnding ? 0.65 + 0.35 * Math.sin(t * 12) : clamp(1 - (t - hudChainPopT) / 2, 0, 1);
  if (chain > 0 && chainPopA > 0) {
    ctx.globalAlpha = chainPopA;
    txt(chainEnding ? 'CHAIN ENDING' : 'CHAIN', 10, 286, 9, chainEnding ? '#ff8f8f' : UI.sub, 'left', FM, 600);
    txt(String(chain), 10, 314, 28, chainEnding ? '#ff8f8f' : UI.txt, 'left', FD, 800);
    txt('x' + cm.toFixed(1), 10, 330, 10, UI.amber, 'left', FM, 600);
    if (chainEnding) { ctx.fillStyle = UI.well; ctx.fillRect(10, 338, 72, 3); ctx.fillStyle = UI.red; ctx.fillRect(10, 338, 72 * clamp(chainT / 2, 0, 1), 3); }
    ctx.globalAlpha = 1;
  }
  const streakPopA = clamp(1 - (t - hudStreakPopT) / 2, 0, 1);
  if (streak >= 25 && streakPopA > 0) {
    ctx.globalAlpha = streakPopA;
    txt('STREAK', W - 10, 286, 9, UI.sub, 'right', FM, 600);
    txt(String(streak), W - 10, 314, 28, '#ff9cc8', 'right', FD, 800);
    txt('x' + streakMult().toFixed(1), W - 10, 330, 10, UI.amber, 'right', FM, 600);
    ctx.globalAlpha = 1;
  }
  if (bioLook && hitRun >= 25 && t - hitRunT < 1.6) {
    const live = t - hitRunT <= 1.2, pop = clamp(1 - (t - hitRunShowT) / 0.15, 0, 1);
    ctx.globalAlpha = live ? 1 : clamp(1 - (t - hitRunT - 1.2) / 0.4, 0, 1);
    txt(String(hitRun) + ' HIT', 10, 96, 16 + pop * 4, hitRun >= 50 ? '#ffb070' : '#ffe8cc');
    ctx.globalAlpha = 1;
  }
  if (practice && practice.kind === 'wave' && practice.waves) txt('WAVE ' + (practice.wave + 1) + '/' + practice.waves.length, W / 2, 62, 8, '#9fd8ff', 'center', FM, 500);
  // chain arc at the ship (pearl shell ring already draws there)
  if (player && player.alive && chain > 0 && state === 'play') {
    const f = clamp(chainT / chainTime(), 0, 1), warn = chainT <= 2;
    ctx.save(); ctx.globalAlpha = warn ? 0.9 : 0.45;
    ctx.strokeStyle = warn ? '#ff5d6c' : '#7de8ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(player.x, player.y, 46, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke();
    ctx.restore();
  }
  drawAtk();
  const n = graftCount(), rs = ringsStarted();
  let ripe = 0; for (const r of rings) for (const g of r) if (g && g.age >= RIPE_TIME) ripe++;
  if (bioLook) ripe = n === 36 ? 36 : 0;
  const y = H - 12;
  txt('SHELL ' + n + '/36', 10, y - 24, 10, n === 36 ? UI.amber : UI.txt, 'left', FM, 600);
  for (let i = 0; i < 3; i++) diamond(92 + i * 9, y - 27, 2.5, ringCount(i) === RING_N[i] ? UI.amber : ringCount(i) ? UI.seed : UI.lo);
  txt(rs ? '-' + rs * 8 + '% SPD' : 'FULL SPD', 124, y - 24, 8, rs ? '#ffd79a' : UI.mute, 'left', FM, 500);
  ctx.fillStyle = UI.well; ctx.fillRect(10, y - 18, 160, 6);
  ctx.fillStyle = n === 36 ? UI.amber : '#b3243a'; ctx.fillRect(10, y - 18, 160 * n / 36, 6);
  ctx.fillStyle = '#ff9cc8'; ctx.fillRect(10, y - 18, 160 * Math.min(n, ripe) / 36, 2);
  ctx.fillStyle = UI.edge; for (let i = 1; i < 36; i++) ctx.fillRect(10 + 160 * i / 36, y - 18, 0.5, 6);
  if (n) {
    const ph = previewRelease(true), pt = previewRelease(false);
    const hf2 = bioLook ? bioFullIn(pickRelease(true)) : 0, tf = bioLook ? bioFullIn(pickRelease(false)) : 0;
    txt((touchMode ? 'HOLD ' : 'HOLD X ') + '+' + ph.pts, 10, y - 2, 8, (bioLook ? hf2 : ph.n >= 12) ? UI.seed : '#ffd79a', 'left', FM, 500);
    txt((padMode ? (padPS ? 'TAP CROSS ' : 'TAP A ') : touchMode ? 'TAP ' : 'TAP X ') + '+' + pt.pts + ' (' + pt.n + ')', 92, y - 2, 8, (bioLook ? tf : pt.n >= 12) ? UI.seed : UI.soft, 'left', FM, 500);
    txt(bioLook ? (hf2 ? 'CHAIN+' + hf2 : bioPlatesToRing() + ' TO CHAIN') : (ph.n >= 12 ? 'CHAIN+' : (12 - ph.n) + ' TO CHAIN'), 170, y - 2, 7, (bioLook ? hf2 : ph.n >= 12) ? UI.seed : UI.mute, 'left', FM, 500);
  } else txt('GRAZE SEEDS TO GROW', 10, y - 2, 8, UI.mute, 'left', FM, 500);
  const sf = clamp(1 - (t - hudScoreFlashT) / 0.4, 0, 1);
  txt('SCORE', W - 10, y - 42, 8, UI.sub, 'right', FM, 500);
  txt(pad(score, 8), W - 10, y - 20, 17 + sf * 3, UI.txt, 'right', FD, 700);
  txt('HI ' + pad(attract ? hiscore : Math.max(hiscore, score), 8), W - 10, y - 8, 8, UI.sub, 'right', FM, 500);
  txt('MEDAL ' + budValue(), W - 10, y + 4, 8, budLv ? MEDAL[medalTier(budLv)][1] : UI.mute, 'right', FM, 500);
  if (toast) { const a = clamp(Math.min(toast.t * 6, (2.8 - toast.t) * 3), 0, 1); ctx.globalAlpha = a; txt(toast.text, W / 2, H - 50, 9, toast.color, 'center'); ctx.globalAlpha = 1; }
}
// Dec 16 (Pat): bio boss WARNING as a hazard sign, not a cozy hello. The centre
// yellow bar slides in from the right, the inverted black WARNING bars from the
// left, and they land connected. The boss name scrolls inside knockout letters
// stretched strip-to-strip, so the stage shows through the letterforms. No sash,
// token, fringe, infection or warning triangle; Claude to give his spin on return.
let warnBandCv = null, warnBandCtx = null;
function warnStripes(g, x, y, w, h, fg, bg, scale) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = bg; g.fillRect(x, y, w, h); g.fillStyle = fg;
  const step = 20 * scale, sw = 10 * scale;
  for (let sx = x - h - step; sx < x + w + step; sx += step) {
    g.beginPath(); g.moveTo(sx, y + h); g.lineTo(sx + h, y); g.lineTo(sx + h + sw, y); g.lineTo(sx + sw, y + h); g.closePath(); g.fill();
  }
  g.restore();
}
// smooth hazard lettering stretched to the old pixel period, so scroll speed
// and spacing are unchanged while the letterforms match the v5 mock
function warnText(g, s, x, y, h, color, period) {
  g.save(); g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = '700 ' + (h / 0.72) + 'px ' + FD;
  const mw = g.measureText(s), w = (mw && mw.width) || period;
  g.translate(x, y + h); g.scale(period / w, 1); g.fillText(s, 0, 0); g.restore();
}
function drawBioWarning(b) {
  const smallH = 37, mainH = 200, stripH = 14, y0 = 183;
  const ease = u => { u = clamp(u, 0, 1); return 1 - Math.pow(1 - u, 3); };
  const inE = RM ? 1 : ease(b.t / 0.5), outE = RM ? 0 : ease((b.t - (b.dur - 0.45)) / 0.45);
  const centreX = (1 - inE + outE) * W, smallX = -(1 - inE + outE) * W;
  // centre band is repainted on its own canvas so destination-out can knock the
  // name clean through the yellow; the frozen stage remains visible in the letters
  if (!warnBandCv) {
    try {
      warnBandCv = document.createElement('canvas');
      warnBandCv.width = W * PXS; warnBandCv.height = mainH * PXS;
      warnBandCtx = warnBandCv.getContext('2d');
    } catch (e) { warnBandCv = null; warnBandCtx = null; }
  }
  if (!warnBandCtx) return false;
  const g = warnBandCtx, s = PXS;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, W * s, mainH * s);
  g.fillStyle = '#f7c948'; g.fillRect(0, 0, W * s, mainH * s);
  warnStripes(g, 0, 0, W * s, stripH * s, '#111111', '#f7c948', s);
  warnStripes(g, 0, (mainH - stripH) * s, W * s, stripH * s, '#111111', '#f7c948', s);
  const name = b.text + '   ', period = name.length * 66;
  const scroll = RM ? Math.max(0, (period - W) / 2) : (b.t * 95) % period;
  g.globalCompositeOperation = 'destination-out';
  g.save(); g.scale(s, s);
  for (let x = -scroll - period; x < W; x += period) warnText(g, name, x, stripH, mainH - stripH * 2, '#000', period);
  g.restore();
  g.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  // inverted small bars: black field, yellow WARNING, hazard edge on the outside;
  // top scrolls fast one way, bottom slower the other
  for (const [yy, dir, speed, edgeY] of [[y0, -1, 150, y0], [y0 + smallH + mainH, 1, 85, y0 + smallH + mainH + smallH - 6]]) {
    ctx.save(); ctx.beginPath(); ctx.rect(smallX, yy, W, smallH); ctx.clip();
    ctx.fillStyle = '#111111'; ctx.fillRect(smallX, yy, W, smallH);
    warnStripes(ctx, smallX, edgeY, W, 6, '#f7c948', '#111111', 1);
    const word = 'WARNING   ', wu = 2.2, wp = word.length * 6 * wu;
    const off = RM ? 0 : ((dir * b.t * speed) % wp + wp) % wp;
    for (let x = smallX - wp + off; x < smallX + W; x += wp) warnText(ctx, word, x, yy + 9, 19, '#f7c948', wp);
    ctx.restore();
  }
  ctx.drawImage(warnBandCv, centreX, y0 + smallH, W, mainH);
  if (b.sub && inE > 0.7 && outE < 0.3) txt(b.sub, W / 2, y0 + smallH * 2 + mainH + 20, 9, UI.soft, 'center', FM, 500);
  ctx.globalAlpha = 1;
  return true;
}

// Dec 16 (Pat): stage intro card — ghost numeral, huge stage name, sash and
// token in the locked UI language; story strip draws under it (drawTalk after
// drawBanner). Card holds 2.6s alone, or over the story scene until it ends
// (talkEnd caps the tail at 0.8s so skip never leaves it hanging).
let stageIntro = null;
const INTRO_CONTRACT = { 1: 'CONTRACT — THE DREADNOUGHT', 2: 'CONTRACT — THE FLAGSHIP', 3: 'CONTRACT — THE SUN', 4: 'CONTRACT — THE FIRST GRAFT', 5: 'CONTRACT — THE ROOT' };
function stageIntroStart(label, sub, dur, withStory) {
  const n = stageN, name = STAGE_NAMES[n] || '';
  voiceFor(label || (n === LAST_STAGE ? 'FINAL STAGE' : 'STAGE ' + n));
  stageIntro = { n, label: label || (n === LAST_STAGE ? 'FINAL STAGE' : 'STAGE ' + n) + (stageV2 ? ' v2' : ''),
    name, sub: sub && sub !== name ? sub.replace(name + '  ·  ', '') : (bioLook && n === 2 ? 'BIO ARMOUR TEST' : stageV2 ? 'PRACTICE COPY' : ''),
    contract: INTRO_CONTRACT[n] || '', t: 0, dur: withStory ? 99 : (dur || 2.6), story: !!withStory, done: false };
  delete uiTok.intro;
}
function stageIntroTick(dt) {
  if (!stageIntro || stageIntro.done) return;
  stageIntro.t += dt;
  // story never started (off/practice): fall back to the plain 2.6s card
  if (stageIntro.story && !talk && stageIntro.dur > 10 && stageIntro.t < 2) stageIntro.dur = 2.6;
  // over story: hold until talk ends (talkEnd sets the 0.8s tail); alone: dur
  if (stageIntro.story && talk) stageIntro.dur = Math.max(stageIntro.dur, stageIntro.t + 0.8);
  if (stageIntro.t >= stageIntro.dur) { stageIntro.done = true; }
}
function drawStageIntro() {
  const c = stageIntro; if (!c || c.done) return;
  const inE = clamp(c.t / 0.45, 0, 1), outE = clamp((c.dur - c.t) / 0.5, 0, 1);
  const a = Math.min(inE, c.story && talk ? 1 : outE); if (a <= 0) return;
  const lift = (1 - outE) * -26 * (c.story && talk ? 0 : 1);
  ctx.globalAlpha = a * 0.42; dim(0.55); ctx.globalAlpha = a;
  // ghost numeral, corner-numeral language
  txt(String(c.n), 348, 238 + lift, 150, 'rgba(238,232,216,0.13)', 'right', FD, 800);
  txt(c.label, 46, 168 + lift, 10, '#c8a35e', 'left', FM, 600);
  // name clip-reveals left to right
  const size = c.name.length > 12 ? 30 : 38, rev = clamp((c.t - 0.12) / 0.55, 0, 1);
  ctx.save(); ctx.beginPath(); ctx.rect(40, 176 + lift, 320 * rev, 52); ctx.clip();
  txt(c.name, 44, 214 + lift, size, '#f3e6d6', 'left', FD, 800);
  ctx.restore();
  const hw = 252 * clamp((c.t - 0.35) / 0.6, 0, 1);
  ctx.fillStyle = '#c8a35e'; ctx.fillRect(46, 226 + lift, hw, 1);
  if (c.t > 0.5) { ctx.globalAlpha = a * clamp((c.t - 0.5) / 0.4, 0, 1); uiSash(172, 236 + lift, 252); ctx.globalAlpha = a; }
  if (c.contract) txt(c.contract, 46, 262 + lift, 9, UI.soft, 'left', FM, 500);
  if (c.sub) txt(c.sub, 46, 278 + lift, 8, UI.sub, 'left', FM, 500);
  uiToken('intro', 322, 222 + lift, 150);
  ctx.globalAlpha = 1;
}
function drawBanner() {
  drawStageIntro();
  if (!banner) return;
  const b = banner, a = clamp(Math.min(b.t * 4, (b.dur - b.t) * 3), 0, 1), y = 270;
  if (b.plate && bioLook && (b.text === 'OSSUARY' || b.text === 'THE PALE ADMIRAL') && drawBioWarning(b)) return;
  ctx.globalAlpha = a;
  if (b.plate) {
    // the name slides in from the left and a bar sweeps under it
    const u = clamp(b.t / 0.4, 0, 1), e = u * u * (3 - 2 * u), slide = (1 - e) * -56;
    const size = b.text.length > 14 ? 26 : 30;
    uiRows(0, y - 54, W, 84, 8, 'rgba(8,10,14,0.82)');
    ctx.fillStyle = UI.hi; ctx.globalAlpha = a * 0.6; ctx.fillRect(8, y - 54, W - 8, 0.5); ctx.globalAlpha = a;
    ctx.fillStyle = UI.vein; ctx.fillRect(14, y + 30, W - 28, 0.5);
    if (b.kind) txt('WARNING  ·  ' + b.kind, W / 2, y - 40, 9, b.color, 'center', FM, 600);
    txt(b.text, W / 2 + 1 + slide, y - 1, size, '#05070a', 'center', FD, 800); txt(b.text, W / 2 + slide, y - 2, size, b.color, 'center', FD, 800);
    const bw = (W - 28) * clamp(b.t / 0.6, 0, 1);
    ctx.fillStyle = b.color; ctx.fillRect(W / 2 - bw / 2, y + 8, bw, 1);
    if (b.sub) txt(b.sub, W / 2, y + 20, 9, UI.soft, 'center', FM, 500);
    ctx.globalAlpha = 1;
    return;
  }
  uiRows(0, y - 36, W, 58, 8, 'rgba(8,10,14,0.78)');
  ctx.fillStyle = UI.hi; ctx.globalAlpha = a * 0.6; ctx.fillRect(8, y - 36, W - 8, 0.5); ctx.globalAlpha = a;
  ctx.fillStyle = UI.vein; ctx.fillRect(14, y - 31, W - 28, 0.5); ctx.fillRect(14, y + 17, W - 28, 0.5);
  ctx.fillStyle = b.color; const sw = (t * 120) % (W - 60); ctx.fillRect(14 + sw, y - 31, 30, 0.5); ctx.fillRect(W - 44 - sw, y + 17, 30, 0.5);
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) chevron(W / 2 + sd * (128 + i * 6), y - 9, -sd, b.color);
  txt(b.text, W / 2 + 1, y - 1, 22, '#05070a', 'center', FD, 800); txt(b.text, W / 2, y - 2, 22, b.color, 'center', FD, 800);
  if (b.sub) txt(b.sub, W / 2, y + 11, 9, UI.soft, 'center', FM, 500);
  ctx.globalAlpha = 1;
}
function dim(a) { ctx.fillStyle = 'rgba(5,6,9,' + a + ')'; ctx.fillRect(0, 0, W, H); }
// Dec 2 (Pat): the title's Lancer shows every plate ripened to bone, the full graft
const DEMO = (() => { const l = []; for (let ri = 0; ri < 3; ri++) for (let si = 0; si < RING_N[ri]; si++) l.push({ ring: ri, slot: si, age: RIPE_TIME + 9 }); return l; })();
function drawTitle() {
  // Dec 16 (Pat): the hero painting is the title; quiet rows lower-left,
  // token cursor on the right, sash flowing under GRAFT. No box, no slogan.
  const hero = uiHeroBg();
  if (!hero) dim(0.1);
  steelText('GRAFT', W / 2, 92, 52, '#f2f4f6', '#8a97a5', '#a83246');
  uiSash(W / 2, 104, 210);
  txt('PINK GRAFTS  ·  RED CRACKS  ·  GOLD PAYS', W / 2, 128, 8, 'rgba(238,232,216,0.85)', 'center', FM, 500);
  const gr = startKind !== 'run' && startKind !== 'rush' && store('graft.grade.' + MODE.key + '.' + startStage);
  const rows = [
    ['LAUNCH', prompt2('').trim()],
    ['MODE', MODE.name],
    ['STAGE', stagePickLabel() + (gr ? '  ' + gr : '')],
    ['OPTIONS', padMode ? (padPS ? 'TRIANGLE' : 'Y') : touchMode ? '' : 'O'],
    ['GOALS', starCount() + ' / ' + GOAL_COUNT + ' STARS'],
    ['GALLERY', padMode ? (padPS ? 'CIRCLE' : 'B') : touchMode ? '' : 'G'],
  ];
  rows.forEach((r, i) => {
    const y = TITLE_Y0 + i * TITLE_DY, sel = i === titleRow;
    if (sel) { ctx.fillStyle = 'rgba(10,14,22,0.45)'; ctx.fillRect(34, y - 14, 292, 21); ctx.fillStyle = '#c8a35e'; ctx.fillRect(44, y + 5, 190, 1); }
    txt(r[0], 46, y, sel ? 13 : 11, sel ? '#ffffff' : 'rgba(232,237,242,0.78)', 'left', FD, 600);
    if (r[1]) txt(r[1], 300, y, 9, sel ? '#ffe2a8' : 'rgba(220,228,238,0.72)', 'right', FM, 500);
  });
  uiToken('title', 330, TITLE_Y0 + titleRow * TITLE_DY - 4);
  const top = topList()[0];
  txt('HI ' + pad(top ? Math.max(top.s, hiscore) : hiscore, 8) + '  ' + (top ? top.n + '  ' : '') + SHIPS[SHIP], 46, 622, 9, 'rgba(238,232,216,0.8)', 'left');
  txt(padMode ? 'STICK: MOVE / CHANGE   CROSS: PICK' : touchMode ? 'Tap a row. Tap again to pick.' : 'UP/DOWN: MOVE   LEFT/RIGHT: CHANGE   ENTER: PICK', W / 2, 636, 7, 'rgba(220,228,238,0.65)', 'center', FM, 500);
}
// a centred steel card for the end and pause screens
function card(y, h) { plate(30, y, W - 60, h, { c: 8, vein: true, node: W / 2 }); }
function blinkPrompt(s, y) { ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 4); txt(s, W / 2, y, 12, UI.amber, 'center', FD, 600); ctx.globalAlpha = 1; }
// Dec 16 (Pat): continue / withered sit on the darkened stage like pause and
// results — no steel card, no vein. Bone header, bronze hairline, one quiet
// row lower-left with the spinning token beside it.
function endShade(a) {
  dim(a);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(10,14,20,0.42)'); g.addColorStop(0.3, 'rgba(10,14,20,0.10)');
  g.addColorStop(0.65, 'rgba(10,14,20,0.30)'); g.addColorStop(1, 'rgba(8,11,16,0.72)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function endHeader(label, y) {
  steelText(label, W / 2, y, 26, '#f3e6d6', '#9a8a72', null);
  ctx.fillStyle = '#c8a35e'; ctx.fillRect(W / 2 - 62, y + 10, 124, 1);
}
function endRow(key, label, hint) {
  const y = 505;
  ctx.fillStyle = 'rgba(10,14,22,0.45)'; ctx.fillRect(34, y - 14, 292, 21);
  ctx.fillStyle = '#c8a35e'; ctx.fillRect(44, y + 5, 190, 1);
  ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 4);
  txt(label, 46, y, 13, '#ffffff', 'left', FD, 600);
  ctx.globalAlpha = 1;
  txt(hint, 46, y + 21, 7, UI.sub, 'left', FM, 500);
  uiToken(key, 330, y - 4, 180);
}
function drawOver() {
  endShade(clamp(stateT, 0, 1) * 0.6);
  if (stateT < 0.6) { delete uiTok.over; return; }
  ctx.globalAlpha = clamp((stateT - 0.6) / 0.45, 0, 1);
  endHeader('WITHERED', 150);
  txt('SCORE', W / 2, 204, 9, UI.sub, 'center', FM, 600);
  txt(pad(score, 8), W / 2, 241, 38, '#ffffff', 'center', FD, 700);
  if (score >= hiscore && score > 0) txt('NEW BEST', W / 2, 262, 10, '#c8a35e', 'center', FD, 600);
  drawStats(310);
  ctx.globalAlpha = 1;
  if (stateT > 1.2) {
    const name = !practice && scoreQualifies(score);
    endRow('over', name ? 'ENTER NAME' : 'TRY AGAIN', prompt2(name ? 'TO ENTER YOUR NAME' : 'TO TRY AGAIN'));
  } else delete uiTok.over;
}
// the stage results: each line ticks in, then the grade stamps down
const RES_ROWS = 13, RES_T0 = 1.4, RES_DT = 0.24, RES_STAMP = RES_T0 + RES_ROWS * RES_DT + 0.35, RESULT_READY = RES_STAMP + 0.5;   // 10 tally rows + 3 section heads
const GRADE_COL = { S: '#ffd76a', A: '#b8ffcf', B: '#9fe6ff', C: '#cdd3da', D: '#ff8f9a' };
const fmtClock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function resultRows() {
  if (bioRes()) return bioResultRows();   // bio Stage 2 has its own tally (11a9-bio-results.js)
  const s = stageStats || { g: 0, chain: 0, lost: 0, rel: 0, pts: [0, 0, 0], score: 0 };
  return [
    // Dec 4 (Pat): the first three are grade points out of 100, not score, so they read as a share of their most
    // (35/35) in a quieter colour, above a line; the score bonuses below keep their plus signs
    ['GRAFTED', s.g, s.pts[0] + '/35', 1], ['BEST CHAIN', s.chain, s.pts[1] + '/30', 1], ['SHIPS LOST', s.lost, s.pts[2] + '/35', 1],
    ['BIGGEST RELEASE', s.rel, ''],
    ['MEDALS', s.buds || 0, String(s.budScore || 0), 1, 'already paid'],   // Dec 10 (Pat): medals already paid on catch, so this is a tally, not a bonus, and it does not touch the grade
    ['SHIPS LEFT', lives + ' x 10000', '+' + bonus, 0, '', 1], ['BOSS TIME', fmtClock(s.bossT || 0) + (s.newBestT ? '  BEST' : ''), '+' + (s.bossBonus || 0), 0, '', 1],
    (() => { const [c, n, p] = atkTally(); return ['NO-HIT ATTACKS', c + ' / ' + n, c ? '+' + p : '', 0, '', 1]; })(),
    ['STAGE SCORE', pad(Math.max(0, score - s.score), 8), ''], ['TOTAL', pad(score, 8), score >= hiscore && score > 0 ? 'BEST' : ''],
  ];
}
function updateResults() {
  if (state !== 'clear' || !stageStats) return;
  const n = Math.floor((stateT - RES_T0) / RES_DT) + 1, shown = clamp(n, 0, RES_ROWS);
  if (shown > (stageStats.shown || 0)) { stageStats.shown = shown; tone(380 + shown * 70, 0.05, 'square', 0.04); }
  if (bioRes() && shown > 0 && stateT - RES_T0 - (shown - 1) * RES_DT < 0.5 && gate('resroll', 45)) tone(1500 + shown * 60, 0.018, 'square', 0.012);   // bio: a fast counter tick while a row rolls up
  if (stateT >= RES_STAMP && !stageStats.stamped) {
    stageStats.stamped = true; shake = Math.max(shake, 0.35); flash = Math.max(flash, 0.2); sfx.armor(); sfx.boom(true, W / 2);
    // the grade lands with an explosion (Pat, Dec 1: "its better than the thud")
    if (stageStats.grade === 'S' || stageStats.grade === 'A') later(0.25, () => sfx.oneup());
    say('Grade ' + stageStats.grade + '.', 4);
  }
}
function drawClear() {
  if (stateT < 1.0) return;
  // Dec 16 (Pat): results sit on the darkened stage itself, like pause — no
  // steel card, no hero painting. The whole text block sits lower than the
  // mock; CONTINUE rests where the old FOR STAGE prompt did, token beside it.
  dim(clamp(stateT - 1.0, 0, 1) * 0.55);
  const lg = ctx.createLinearGradient(0, 0, 0, H);
  lg.addColorStop(0, 'rgba(10,14,20,0.42)'); lg.addColorStop(0.3, 'rgba(10,14,20,0.10)');
  lg.addColorStop(0.65, 'rgba(10,14,20,0.30)'); lg.addColorStop(1, 'rgba(8,11,16,0.72)');
  ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
  const last = stageN >= LAST_STAGE;
  if (bioRes()) steelText('SPIRE FALLEN', W / 2, 134, 24, '#f3e6d6', '#8a2434');
  else steelText(last ? 'HIVE BROKEN' : 'SKY HELD', W / 2, 134, last ? 24 : 28, '#ffe2a8', '#c8781e');
  const rush = practice && practice.kind === 'rush';
  txt(rush ? 'BOSS RUSH  ·  ' + stageN + ' OF ' + LAST_STAGE + '  ·  TOTAL ' + fmtClock(practice.total) + (practice.best ? '  ·  NEW BEST' : '') : 'STAGE ' + stageN + '  ·  ' + (bioRes() ? 'BIO ARMOUR' : STAGE_NAMES[stageN]) + '  ·  CLEAR', W / 2, 154, 9, UI.sub, 'center', FM, 500);
  uiSash(W / 2, 166, 220);
  const rows = resultRows();
  // three honest groups: grade points, what the stage already paid, and the
  // bonuses paid on this screen (the only gold figures, BEST aside)
  const entries = [];
  rows.forEach((r, i) => {
    if (i === 0) entries.push({ sec: 'GRADE POINTS' });
    if (i === 3) entries.push({ sec: 'THE TALLY' });
    if (i === (bioRes() ? 6 : 5)) entries.push({ sec: 'PAID HERE' });
    entries.push({ r, big: i >= rows.length - 2 });
  });
  const shown = clamp(Math.floor((stateT - RES_T0) / RES_DT) + 1, 0, RES_ROWS);
  let y = 188;
  entries.forEach((e, i) => {
    const a = clamp((stateT - RES_T0 - i * RES_DT) / 0.15, 0, 1), slide = (1 - a) * 13;
    if (i < shown && a > 0) {
      ctx.globalAlpha = a;
      if (e.sec) {
        txt(e.sec, 42 + slide, y, 9, UI.sub, 'left', FM, 600);
        ctx.fillStyle = 'rgba(233,225,205,0.28)'; ctx.fillRect(42 + slide, y + 5, W - 84, 0.5);
      } else {
        const r = e.r.slice(), rk = clamp((stateT - RES_T0 - i * RES_DT) / 0.5, 0, 1);
        if (rk < 1) { r[1] = bioRoll(r[1], rk); r[2] = bioRoll(r[2], rk); }
        txt(r[0], 42 + slide, y, e.big ? 11 : 10, e.big ? '#ffffff' : UI.soft, 'left', FM, e.big ? 600 : 500);
        txt(String(r[1]), 235, y, e.big ? 12 : 10, UI.txt, 'right', FM, 600);
        if (r[2]) txt(r[2], 318, y, 9, r[5] || r[2] === 'BEST' ? '#f0c75e' : UI.sub, 'right', FM, r[5] ? 600 : 500);
        if (r[4]) txt(r[4], 318, y + 9, 7, UI.mute, 'right', FM, 500);
      }
      ctx.globalAlpha = 1;
    }
    y += e.sec ? 20 : 17 + (e.r && e.r[4] ? 9 : 0);
  });
  const gy = y + 34;
  if (stateT >= RES_STAMP && stageStats) {
    // the grade lands like a stamp: big, then settles, with a ring flaring out behind it
    const g = stageStats.grade, u = clamp((stateT - RES_STAMP) / 0.22, 0, 1), sc = 1 + (1 - u) * 1.6, col = GRADE_COL[g];
    const rk = clamp((stateT - RES_STAMP) / 0.6, 0, 1);
    if (rk < 1) { ctx.globalAlpha = 1 - rk; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2, gy - 12, 26 + rk * 60, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    txt('GRADE', W / 2 - 54, gy - 10, 9, UI.sub, 'center', FM, 500);
    ctx.save(); ctx.translate(W / 2, gy - 12); ctx.scale(sc, sc); ctx.globalAlpha = u;
    steelText(g, 0, 14, 40, '#ffffff', col, UI.red);
    ctx.restore(); ctx.globalAlpha = 1;
    txt(stageStats.total + ' / 100', W / 2 + 54, gy - 10, 9, UI.sub, 'center', FM, 500);
    if (g === 'S') { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 6); txt('FLAWLESS GROWTH', W / 2, gy + 18, 9, col, 'center', FD, 600); ctx.globalAlpha = 1; }
  }
  let cy = gy + 58;
  if (stateT >= RES_STAMP + 0.4 && stageStats && goalList(stageN)) {
    ctx.globalAlpha = clamp((stateT - RES_STAMP - 0.4) / 0.3, 0, 1);
    const sy = gy + (stageStats.grade === 'S' ? 34 : 28);
    drawStageStars(stageN, W / 2, sy, 5);
    const nu = (gs.fresh || []).map(id => ([...goalList(stageN), ...SHIP_GOALS].find(g => g.id === id) || {}).name).filter(Boolean);
    if (nu.length) txt('NEW  ·  ' + nu.join('  ·  '), W / 2, sy + 15, 7, UI.amber, 'center', FM, 500);
    ctx.globalAlpha = 1;
    cy = sy + (nu.length ? 38 : 30);
  }
  if (stateT > RESULT_READY) {
    const label = practice ? 'TITLE' : 'CONTINUE';
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 4);
    txt(label, 150, cy, 13, '#ffffff', 'left', FD, 600);
    ctx.globalAlpha = 1;
    txt(prompt2('').trim(), 150, cy + 15, 7, UI.sub, 'left', FM, 500);
    uiToken('results', 316, cy - 4, gy - 12);
    if (last) txt('ALL CLEAR  ·  THANK YOU FOR PLAYING', W / 2, cy + 32, 8, UI.amber, 'center', FM, 500);
  } else delete uiTok.results;
}
function drawStats(y) {
  const rows = [
    ['GRAFTED', stats.grafts], ['RELEASES', stats.releases], ['OVERGROWTHS', stats.overgrowths],
    ['BEST CHAIN', bestChain], ['BEST STREAK', stats.bestStreak], ['BIGGEST RELEASE', bestRelease],
  ];
  rows.forEach((r, i) => {
    const yy = y + i * 23;
    txt(r[0], 75, yy, 10, UI.soft, 'left', FM, 500);
    txt(String(r[1]), 285, yy, 11, '#f3e6d6', 'right', FM, 600);
    ctx.fillStyle = 'rgba(233,225,205,0.16)'; ctx.fillRect(75, yy + 6, 210, 0.5);
  });
  if (MODE.key !== 'arcade') txt(MODE.name + ' MODE', W / 2, y + rows.length * 23 + 16, 8, UI.sub, 'center', FM, 500);
}
const PAUSE_Y0 = 244, PAUSE_DY = 34;
function pauseShade() {
  dim(0.6);
  const g = ctx.createRadialGradient(W / 2, 360, 50, W / 2, 360, 330);
  g.addColorStop(0, 'rgba(6,9,14,0.52)'); g.addColorStop(1, 'rgba(6,9,14,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 70, W, 560);
}
function pauseHeader(label, y) {
  steelText(label, W / 2, y, 26, '#f3e6d6', '#9a8a72', null);
  ctx.fillStyle = '#c8a35e'; ctx.fillRect(W / 2 - 62, y + 10, 124, 1);
}
function pauseGoalStatus(g) {
  if ((gs.fresh || []).includes(g.id)) return 'NEW';
  if (goalHas(g.id)) return 'DONE';
  if (MODE.key === 'casual') return 'NOT COUNTED';
  if (g.where && !goalWhere(g)) return g.where === 'run' ? 'FULL RUN' : g.where === 'boss' ? 'BOSS FIGHT' : 'FULL STAGE';
  if (g.key && g.need) { const bag = g.id === 'sh_gull' ? grun : gs; return Math.min(bag[g.key] || 0, g.need) + ' / ' + g.need; }
  return 'OPEN';
}
function pauseWrap(s, maxW, size) {
  const width = (v) => txtWidth(v, size, FM, 500);
  const lines = []; let line = '';
  for (const word of String(s).split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (line && width(next) > maxW) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}
function drawPauseBounties() {
  const bio = bioGoals(stageN), label = bio ? 'BOUNTIES' : 'GOALS';
  pauseHeader(label, 88);
  txt((bio ? 'BIO STAGE 2' : 'STAGE ' + stageN) + '  ·  ' + stageStars(stageN) + ' / 5', W / 2, 122, 8, UI.sub, 'center', FM, 500);
  const L = [...(goalList(stageN) || []), SHIP_GOALS[SHIP]].filter(Boolean);
  L.forEach((g, i) => {
    const y = 154 + i * 62, on = goalHas(g.id), fresh = (gs.fresh || []).includes(g.id), status = pauseGoalStatus(g);
    if (i === L.length - 1 && SHIP_GOALS[SHIP]) { ctx.fillStyle = 'rgba(200,163,94,0.45)'; ctx.fillRect(42, y - 22, W - 84, 1); }
    if (fresh) ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 6);
    drawStar(48, y - 4, 5, on, fresh ? '#ffffff' : '#c8a35e');
    ctx.globalAlpha = 1;
    txt(g.name, 62, y, 10, on ? '#f3e6d6' : UI.txt, 'left', FD, 600);
    txt(status, 330, y, 8, fresh ? '#ffffff' : on ? '#c8a35e' : UI.sub, 'right', FM, 500);
    pauseWrap(g.desc, 268, 8.5).forEach((line, k) => txt(line, 62, y + 16 + k * 13, 8.5, UI.soft, 'left', FM, 500));
  });
  const by = 154 + L.length * 62 + 8;
  ctx.fillStyle = 'rgba(10,14,22,0.45)'; ctx.fillRect(34, by - 14, 292, 21);
  ctx.fillStyle = '#c8a35e'; ctx.fillRect(44, by + 5, 120, 1);
  txt('BACK', 46, by, 13, '#ffffff', 'left', FD, 600);
  uiToken('pause', 330, by - 4, 118);
  txt(padMode ? (padPS ? 'CROSS / CIRCLE: BACK' : 'A / B: BACK') : touchMode ? 'Tap to go back' : 'ENTER / ESC: BACK', W / 2, 620, 7, UI.mute, 'center', FM, 500);
}
function drawPaused() {
  pauseShade();
  if (pausePage === 'bounties') { drawPauseBounties(); return; }
  pauseHeader('PAUSED', 196);
  const rows = pauseRows(), bio = bioGoals(stageN);
  const names = { resume: 'RESUME', retry: 'RETRY', bounties: bio ? 'BOUNTIES' : 'GOALS', options: 'OPTIONS', quit: quitArm ? 'QUIT? PICK AGAIN' : 'QUIT TO TITLE' };
  const values = { bounties: stageStars(stageN) + ' / 5', options: padMode ? (padPS ? 'TRIANGLE' : 'Y') : touchMode ? '' : 'O' };
  rows.forEach((r, i) => {
    const y = PAUSE_Y0 + i * PAUSE_DY, sel = i === pauseRow;
    if (sel) { ctx.fillStyle = 'rgba(10,14,22,0.45)'; ctx.fillRect(34, y - 14, 292, 21); ctx.fillStyle = r === 'quit' && quitArm ? UI.red : '#c8a35e'; ctx.fillRect(44, y + 5, 190, 1); }
    txt(names[r], 46, y, sel ? 13 : 11, r === 'quit' && quitArm ? UI.red : sel ? '#ffffff' : 'rgba(232,237,242,0.78)', 'left', FD, 600);
    if (values[r]) txt(values[r], 300, y, 9, sel ? '#ffe2a8' : 'rgba(220,228,238,0.72)', 'right', FM, 500);
  });
  uiToken('pause', 330, PAUSE_Y0 + pauseRow * PAUSE_DY - 4, 220);
  if (goalList(stageN) && !attract) {
    const y0 = PAUSE_Y0 + rows.length * PAUSE_DY + 34;
    txt((bio ? 'BOUNTIES' : 'GOALS') + '  ·  ' + (bio ? 'BIO STAGE 2' : 'STAGE ' + stageN), 46, y0, 8, UI.sub, 'left', FM, 500);
    goalList(stageN).forEach((g, i) => {
      const x = i < 3 ? 46 : 196, y = y0 + 22 + (i % 3) * 20, on = goalHas(g.id);
      drawStar(x + 5, y - 3, 4, on, '#c8a35e');
      txt(g.name, x + 15, y, 8, on ? '#f3e6d6' : UI.soft, 'left', FM, 500);
    });
    txt(MODE.key === 'casual' ? 'CASUAL MODE DOES NOT COUNT' : 'PICK ' + (bio ? 'BOUNTIES' : 'GOALS') + ' TO SEE HOW EACH IS DONE', 46, y0 + 92, 7, UI.mute, 'left', FM, 500);
  }
  txt(padMode ? (padPS ? 'STICK: MOVE   CROSS: PICK   CIRCLE: RESUME' : 'STICK: MOVE   A: PICK   B: RESUME') : touchMode ? 'Tap a choice' : 'UP/DOWN: MOVE   ENTER: PICK   P / ESC: RESUME', W / 2, 620, 7, UI.mute, 'center', FM, 500);
}

// an enemy, pushed back by its knockback (by whole pixels in pixel mode), with its armour cracks on top
function drawEnemy(e) {
  let kx = e.kbx || 0, ky = e.kby || 0;
  // a struck enemy shudders for a few frames, a pixel side to side
  if (e.jit > 0 && !RM) kx += (Math.floor(t * 60) % 2 ? 1 : -1) * (e.boss ? 0.5 : 1) / PXS * 2;
  if (PIX) { kx = Math.round(kx * PXS) / PXS; ky = Math.round(ky * PXS) / PXS; }
  // a hit lights the enemy up its own ramps: two steps, one for a boss or a big part, which steady fire keeps lit
  // Dec 11 (Pat: a steady flash under steady fire washes every enemy out): the flash strobes, lit two frames in four,
  // so a target under fire blinks instead of glowing; with reduced motion on it stays a steady one-step lift instead
  const strobe = RM ? true : (Math.floor(t * 60) & 3) < 2;
  FL = e.flashT > 0 && strobe ? (RM ? 1 : e.boss || e.bigPart || e.part ? 1 : 2) : false;
  // an enraged boss throbs with a red glow behind it
  if (e.rage && !e.dead) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 11); pxGlow(e.x, e.y, 46, 'rgba(255,50,40,0.9)'); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  if (e.dieTilt) { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.dieTilt); ctx.translate(-e.x, -e.y); e.draw(e); FL = false; drawCracks(e); ctx.restore(); }
  else if (kx || ky) { ctx.save(); ctx.translate(kx, ky); e.draw(e); FL = false; drawCracks(e); ctx.restore(); }
  else { e.draw(e); FL = false; drawCracks(e); }
}
// danger: the screen's edges pulse red while a boss warning sounds, and throb on heat critical or your last ship
function drawDanger() {
  let a = 0;
  if (banner && (banner.text === 'WARNING' || banner.plate) && banner.t < banner.dur) a = 0.55 * (0.5 + 0.5 * Math.sin(banner.t * TAU * 1.05 - 1.2));
  else if (state === 'play' && player.alive && (heatStep >= 3 || lives === 1)) a = 0.16 * Math.max(0, Math.sin(t * TAU * 0.9));
  else if (state === 'play' && bossRef && bossRef.rage && !bossRef.dead) a = 0.2 * Math.max(0, Math.sin(t * TAU * 1.6));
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
  if (!fontReady) { dim(1); return; }   // no fallback-face flash on the first title frame
  if (PIX) ctx.imageSmoothingEnabled = false;
  shX = shY = 0;
  if (shake > 0 && !RM && shakeLvl > 0) {
    const sk = shake * 9 * shakeLvl / 2; shX = rand(-1, 1) * sk; shY = rand(-1, 1) * sk;
    if (PIX) { shX = Math.round(shX * PXS) / PXS; shY = Math.round(shY * PXS) / PXS; }  // shake by whole pixels
    ctx.translate(shX, shY);
  }
  if (state === 'ending' || state === 'credits') {
    drawEnding();
    const ef = flash * flashK(); if (ef > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.8, ef * 2).toFixed(2) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); }
    ctx.setTransform(sx, 0, 0, sy, 0, 0); drawTalk(); return;
  }
  // Dec 13 side pan (bio stage only, camX 0 elsewhere): the far background slides half as far as the play field
  const cx = camPx(); bgPanX = PIX ? Math.round(cx * 0.5 * PXS) / PXS : cx * 0.5;
  if (bgPanX) { ctx.save(); ctx.translate(-bgPanX, 0); }
  drawBackground(); if (bgPanX) ctx.restore();
  if (state === 'play' || state === 'paused') drawReadDim();
  ctx.save(); if (cx) ctx.translate(-cx, 0);
  if (!menuBg() && stageN === 1) dncShadeDraw();
  if (!menuBg()) {
    if (state === 'hangar') hangarZoom(true);
    drawWrecks(); drawSacGore();
    for (const e of enemies) if (e.ground) drawEnemy(e);
    for (const e of enemies) if (!e.ground && !e.onTop) drawEnemy(e);
    for (const e of enemies) if (e.onTop) drawEnemy(e);
    FL = false;
    drawFlesh(); drawStealSeeds(); drawMutFx();
    drawShots();
    drawBuds(); drawCores();   // a graft core over the medals it came with
    drawHazards();
    drawPlayer(); drawScorch(); drawVines();
    for (const e of enemies) if (e.drawAbove && !e.dead) e.drawAbove(e);   // v42: a ship flying in over your head
    drawParts(); drawHvRags(); drawBossDeath(); drawSunfall();
    drawOvergrowthFx();
    drawEBullets();
    drawBioTopWarn();   // Dec 15: heavy top-entry chevrons (11a7), under the HUD
    drawCore(); drawSlowMo();
    if (state === 'hangar') hangarZoom(false);
  } else drawParts();
  ctx.restore();
  drawDanger();
  const fa = flash * flashK();
  if (fa > 0) { ctx.fillStyle = 'rgba(255,245,225,' + Math.min(0.6, fa * 2).toFixed(2) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); }
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  if (state === 'title') drawTitle();
  else if (onTitle()) drawOptions();
  else if (state === 'names') drawNames();
  else if (state === 'scores') drawScores();
  else if (state === 'goals') drawGoals();
  else if (state === 'gallery') drawGallery();
  else if (state === 'hangar') drawHangar();
  else {
    drawCine(); drawHUD(); drawLesson(); drawBanner(); drawTalk(); drawAttract();
    if (state === 'options') drawOptions();
    else if (state === 'over') { if (contLeft > 0) drawContinue(); else drawOver(); }
    else if (state === 'clear') drawClear();
    else if (state === 'paused') drawPaused();
  }
  if (rec.note && rec.noteT > 0) { ctx.globalAlpha = Math.min(1, rec.noteT); txt(rec.note, W / 2, H - 18, 8, UI.soft, 'center'); ctx.globalAlpha = 1; }
}


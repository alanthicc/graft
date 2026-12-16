// ---------- Dec 16 (Pat): hero-painting UI ----------
// Pat's Hunter painting (nosecone toward viewer), baked soft-duotone as ui_hero
// (tools/art/fx/ui_hero.py): 55% ink-blue/bone duotone, red core centred and
// capped, palette PNG at screen size. Title, hangar and options sit on it;
// pause keeps the darkened game (Pat). Quiet lower-left rows, a spinning
// bronze token cursor that drops to each row, sash ribbons under the title.
function uiHeroBg() {
  if (!artOk('ui_hero')) return false;
  const im = SPR.ui_hero.im, drift = RM ? 0 : Math.sin(t * 0.11) * 5, zoom = 1.045 + (RM ? 0 : Math.sin(t * 0.07) * 0.008);
  const w = W * zoom, h = H * zoom;
  ctx.save(); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(im, (W - w) / 2 + drift, (H - h) / 2, w, h);
  ctx.restore();
  return true;
}
// two sash ribbons flowing under a header (Pat kept these from the mock)
function uiSash(cx, y, w) {
  for (const [col, dy, amp, ph] of [['#7d2434', 0, 3.2, 0], ['#a07a44', 5, 2.4, 1.7]]) {
    ctx.fillStyle = col;
    for (let x = -w / 2; x < w / 2; x += 2) {
      const u = (x + w / 2) / w, yy = y + dy + Math.sin(u * 5.2 + t * 1.6 + ph) * amp * Math.sin(u * Math.PI);
      ctx.globalAlpha = 0.25 + 0.75 * Math.sin(u * Math.PI);
      ctx.fillRect(cx + x, yy, 2, 1.6);
    }
  }
  ctx.globalAlpha = 1;
}
// the token cursor: a spinning bronze disc, mask face one side, wine knot the
// back; it spring-drops to the selected row with a little overshoot
const uiTok = {};
function uiToken(key, x, targetY, startY) {
  let s = uiTok[key];
  if (!s) s = uiTok[key] = { y: startY === undefined ? targetY : startY, v: 0, spin: 0 };
  const dt = 1 / 60;
  s.v += ((targetY - s.y) * 90 - s.v * 11) * dt;
  s.y += s.v * dt;
  s.spin += dt * (2.2 + Math.min(9, Math.abs(s.v) * 0.05));
  const sq = Math.abs(Math.cos(s.spin)), r = 9;
  ctx.save(); ctx.translate(x, s.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(1, r + 3, r * 0.8, 2.4, 0, 0, TAU); ctx.fill();
  ctx.scale(Math.max(0.16, sq), 1);
  ctx.fillStyle = '#6e5228'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.fillStyle = '#a07a44'; ctx.beginPath(); ctx.arc(0, 0, r - 1.6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#c8a35e'; ctx.beginPath(); ctx.arc(0, 0, r - 3.2, 0, TAU); ctx.fill();
  if (Math.cos(s.spin) >= 0) {   // pale mask face
    ctx.fillStyle = '#ece2cc'; ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 5.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a1218'; ctx.fillRect(-2.8, -1.6, 1.8, 1.1); ctx.fillRect(1, -1.6, 1.8, 1.1);
    ctx.fillStyle = '#7d2434'; ctx.fillRect(-1.4, 2.4, 2.8, 0.9);
  } else {   // wine vein knot
    ctx.strokeStyle = '#7d2434'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 3.6, 0.4, 5.2); ctx.stroke();
    ctx.fillStyle = '#a83246'; ctx.beginPath(); ctx.arc(0, 0, 1.7, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
// ----- title rows: launch / mode / stage / options / goals / gallery -----
let titleRow = 0;
const TITLE_ROWS = ['launch', 'mode', 'stage', 'options', 'goals', 'gallery'];
function titleMove(d) { titleRow = (titleRow + d + TITLE_ROWS.length) % TITLE_ROWS.length; tone(720, 0.05, 'triangle', 0.05); }
function titleAdjust(d) {
  const r = TITLE_ROWS[titleRow];
  if (r === 'mode') toggleMode(d);
  else if (r === 'stage') toggleStage(d);
  else titleMove(d > 0 ? 1 : -1);
}
function titleActivate() {
  const r = TITLE_ROWS[titleRow];
  if (r === 'launch') openHangar();
  else if (r === 'mode') toggleMode(1);
  else if (r === 'stage') toggleStage(1);
  else if (r === 'options') openOptions('title');
  else if (r === 'goals') openGoals();
  else openGallery();
}
const TITLE_Y0 = 452, TITLE_DY = 27;
function titleTap(gx, gy) {
  const i = Math.floor((gy - TITLE_Y0 + TITLE_DY / 2) / TITLE_DY);
  if (i < 0 || i >= TITLE_ROWS.length) { openHangar(); return; }
  if (i !== titleRow) { titleRow = i; tone(720, 0.05, 'triangle', 0.05); return; }
  titleActivate();
}
// ----- hangar tall previews: BASIC left, FOCUS right -----
// fake shots through the real shot renderer, so each gun shows its own
// geometry and colour travelling the full window height
function uiPreviewShots(cx, top, bot, gun, focus) {
  const span = bot - top, shots = [];
  const put = (kind, dx, speed, off, extra) => {
    const u = ((t * speed + off) % 1 + 1) % 1;
    shots.push(Object.assign({ kind, x: cx + dx, y: bot - u * span, vx: 0, vy: -600, life: 0.5, x0: cx + dx }, extra || {}));
  };
  if (gun === 0) {   // SPREAD
    const n = focus ? 5 : 7, spread = focus ? 9 : 34;
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
      const u = ((t * 0.55 + k / 3) % 1), dx = (i - (n - 1) / 2) / Math.max(1, (n - 1) / 2) * spread * u;
      shots.push({ kind: 'wing', x: cx + dx, y: bot - u * span, vx: dx * 2, vy: -600 });
    }
    if (focus) put('lance', 0, 0.4, 0.2);
  } else if (gun === 1) {   // TALON
    if (focus) { put('spear', 0, 0.5, 0); put('spear', 0, 0.5, 0.5); }
    else for (const dx of [-16, -6, 6, 16]) for (let k = 0; k < 3; k++) put('talon', dx, 0.7, k / 3 + Math.abs(dx) * 0.01);
  } else if (gun === 2) {   // SEEKER
    for (let i = 0; i < 5; i++) {
      const u = ((t * 0.42 + i / 5) % 1), sway = Math.sin(u * 9 + i * 2.1) * (focus ? 7 : 26) * u;
      shots.push({ kind: 'lock', x: cx + sway, y: bot - u * span, vx: Math.cos(u * 9 + i * 2.1) * 90, vy: -520, tr: [cx + sway * 0.8, bot - u * span + 16, cx + sway * 0.55, bot - u * span + 34] });
    }
  } else if (gun === 3) {   // SHEAR (short range: shots fade partway up)
    if (focus) for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) {
      const u = ((t * 0.6 + k / 2) % 1);
      shots.push({ kind: 'scythe', x: cx + sd * (22 - u * 30), y: bot - u * span * 0.62, vx: -sd * 150, vy: -560, sd, life: 0.4 * (1 - u), max: 0.4 });
    }
    else for (const dx of [-18, -7, 7, 18]) for (let k = 0; k < 3; k++) {
      const u = ((t * 0.75 + k / 3) % 1);
      shots.push({ kind: 'shear', x: cx + dx * (1 + u * 0.5), y: bot - u * span * 0.55, vx: dx * 3, vy: -600, life: 0.45 * (1 - u), x0: cx + dx });
    }
  } else if (gun === 4) {   // PEARL
    for (const dx of [-11, 0, 11]) for (let k = 0; k < 3; k++) put('pearl', dx, 0.8, k / 3, { big: dx === 0 });
    if (focus) for (let i = 0; i < 6; i++) {   // plate drones ring the ship, firing
      const a = t * 1.4 + i * TAU / 6, dx = Math.cos(a) * 30, dy = Math.sin(a) * 10;
      ctx.fillStyle = '#c9d6f2'; ctx.beginPath(); ctx.arc(cx + dx, bot + 14 + dy, 3, 0, TAU); ctx.fill();
      ctx.fillStyle = '#5d6b8c'; ctx.beginPath(); ctx.arc(cx + dx, bot + 14 + dy, 1.6, 0, TAU); ctx.fill();
      put('pearl', dx, 0.9, i / 6);
    }
  } else {   // LEECH
    if (focus) {   // siphon vortex column + helix
      for (let i = 0; i < 16; i++) {
        const u = ((t * 0.5 + i / 16) % 1), a = u * 12 + t * 2;
        ctx.fillStyle = 'rgba(196,140,255,' + (0.25 + 0.55 * u).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (26 - u * 16), bot - u * span, 1.8, 0, TAU); ctx.fill();
      }
      put('leech', 0, 0.65, 0, { sd: 0, depth: 2, braid: 1, x0: cx });
      put('leech', 0, 0.65, 0.5, { sd: 0, depth: 2, braid: 1, x0: cx });
    } else for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) put('leech', sd * 10, 0.75, k / 3, { sd, depth: 1, x0: cx + sd * 10 });
  }
  for (const s of shots) drawShipShot(s);
}
function uiPreviewWindow(x, y, w, h, label, gun, focus, col) {
  ctx.fillStyle = 'rgba(8,12,20,0.55)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(232,237,242,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  uiPreviewShots(x + w / 2, y + 16, y + h - 44, gun, focus);
  // the ship at the foot of the window
  if (wpnOn() && artOk('hb0_p0')) spr('hb0_p0', x + w / 2, y + h - 24, 0.62);
  else drawShip(x + w / 2, y + h - 24, 0.62);
  ctx.restore();
  txt(label, x + w / 2, y + 13, 9, col, 'center', FD, 600);
}

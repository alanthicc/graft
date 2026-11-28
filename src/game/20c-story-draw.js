// ---------- portraits ----------
// Wren and Maro as pixel anime faces, painted with paths and baked to their own palettes like every other sprite.
// Each has 8 frames: mouth shut or open, eyes open or shut, calm or set (Wren) / afraid (Maro).
const FACE_PAL = {
  wren: ['#140c10', '#f7f4f2', '#f3cfae', '#d9a07e', '#a8674e', '#1d2338', '#2f3a5c', '#5a6c9c', '#226a78', '#3fa3b0', '#123e48', '#2a3f6e', '#6f9ad8', '#2b2f38', '#4fd0c8', '#5a1f24', '#c9606a'],
  maro: ['#140c10', '#f7f4f2', '#f6d9c3', '#dcab90', '#ae7a64', '#c7cde0', '#8e95b3', '#f0f3fb', '#e3e8ee', '#aab3c0', '#3a3550', '#7553b5', '#b399ee', '#4a4258', '#c97b84', '#c84f7a', '#5a1f24', '#f6f8fb'],
};
function facePoly(g, pts, c) { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
function faceOval(g, x, y, rx, ry, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
function faceEyes(g, f, o) {
  for (const s of [-1, 1]) {
    const cx = s * 5.6, cy = 3;
    if (f.blink) { g.fillStyle = o.line; g.fillRect(cx - 3.6, cy + 0.6, 7.2, 1.1); g.fillRect(cx + s * 3.2, cy + 0.2, s * 1.2, 0.8); continue; }
    facePoly(g, [[cx - 3.6, cy - 1.7], [cx + 3.6, cy - 1.7], [cx + 3.1, cy + o.eh], [cx - 3.1, cy + o.eh]], '#f7f4f2');
    const look = f.mood && o.down ? 0.9 : 0;
    faceOval(g, cx, cy + 0.6 + look, 2.2, 2.9, o.iris);
    faceOval(g, cx, cy + 1.8 + look, 1.6, 1.1, o.irisH);
    faceOval(g, cx, cy + 0.4 + look, 1, 1.6, o.line);
    faceOval(g, cx - 0.9, cy - 0.5 + look, 0.8, 0.8, '#f7f4f2');
    // the upper lash: a thick dark line with a flick at the outer corner
    facePoly(g, [[cx - 4.2, cy - 1.2], [cx - 3, cy - 2.7], [cx + 3.2, cy - 2.6], [cx + 4.3, cy - 1.1], [cx + 3.3, cy - 1.5], [cx - 3, cy - 1.6]], o.line);
    facePoly(g, [[cx + s * 3.6, cy - 2.2], [cx + s * (5 + o.flick), cy - 3.4 - o.flick * 0.4], [cx + s * 3.9, cy - 0.9]], o.line);
    // the brow: calm, set (inner end down), or afraid (inner end up)
    const inner = cx - s * 3.6, outer = cx + s * 3.6;
    const iy = o.brow === 'set' && f.mood ? cy - 3.9 : o.brow === 'fear' && f.mood ? cy - 6.6 : cy - 5.2, oy = o.brow === 'fear' && f.mood ? cy - 4.6 : o.brow === 'set' && f.mood ? cy - 5.8 : cy - 5.3;
    facePoly(g, [[inner, iy], [outer, oy], [outer, oy - 1.2], [inner, iy - 1.2]], o.browC);
  }
}
function faceMouth(g, f, o, y) {
  if (f.mouth) { faceOval(g, 0, y + 0.5, 2, 1.4, '#5a1f24'); faceOval(g, 0, y + 1.1, 1.3, 0.6, o.tongue); }
  else { g.fillStyle = o.lip; g.fillRect(-2.2, y, 4.4, 0.7); }
}
function paintWren(g, f) {
  // spiky hair behind the head, the flight suit, neck, face
  facePoly(g, [[-15, 6], [-16, -6], [-14, -15], [-8, -21], [0, -23], [8, -21], [14, -15], [16, -6], [15, 6], [13, -2], [-13, -2]], '#1d2338');
  facePoly(g, [[-31, 31], [-27, 22], [-14, 17], [-6, 20], [0, 26], [6, 20], [14, 17], [27, 22], [31, 31]], '#226a78');
  facePoly(g, [[14, 17], [27, 22], [31, 31], [17, 31]], '#123e48');
  facePoly(g, [[-22, 31], [-19, 21], [-16.5, 20], [-19.5, 31]], '#123e48');
  facePoly(g, [[-27, 22], [-14, 17], [-13, 18.5], [-25, 23.5]], '#3fa3b0');
  facePoly(g, [[-5, 10], [5, 10], [5.5, 20], [0, 24], [-5.5, 20]], '#d9a07e');
  facePoly(g, [[-9, 17.5], [0, 26], [9, 17.5], [6.5, 16.5], [0, 22.5], [-6.5, 16.5]], '#3fa3b0');
  faceOval(g, -13, 1, 2.2, 3.4, '#f3cfae'); faceOval(g, 13, 1, 2.2, 3.4, '#d9a07e');
  facePoly(g, [[-12.5, -8], [-12.5, 5], [-10, 11], [-4, 17], [0, 18.5], [4, 17], [10, 11], [12.5, 5], [12.5, -8]], '#f3cfae');
  facePoly(g, [[8, -8], [12.5, -8], [12.5, 5], [10, 11], [4, 17], [7.5, 9]], '#d9a07e');
  faceEyes(g, f, { line: '#140c10', iris: '#2a3f6e', irisH: '#6f9ad8', eh: 2.6, flick: 0, brow: 'set', browC: '#1d2338' });
  facePoly(g, [[0.6, 7], [1.6, 9.6], [0, 10]], '#a8674e');
  faceMouth(g, f, { lip: '#5a1f24', tongue: '#c9606a' }, 13.2);
  // bangs in sharp locks over the forehead, spikes standing up, a little shine
  facePoly(g, [[-14, -2], [-14.5, -10], [-11, -17], [-4, -21], [4, -21], [11, -17], [14.5, -10], [14, -2], [12, -6], [10, 0], [7.5, -7], [4.5, -1.5], [1.5, -8], [-1.5, -1], [-4.5, -8], [-7.5, -2], [-10, -7], [-12, 1]], '#1d2338');
  for (const p of [[[-12, -15], [-18, -25], [-6, -20]], [[-4, -20], [-2, -30], [4, -21]], [[5, -20], [14, -27], [12, -15]], [[13, -12], [21, -14], [15, -5]], [[-14, -9], [-22, -10], [-15, -3]]]) facePoly(g, p, '#1d2338');
  facePoly(g, [[-9, -15], [-3, -18.5], [-2, -17], [-8, -13.5]], '#5a6c9c');
  facePoly(g, [[2, -18.5], [8, -16], [7, -14.5], [1.5, -17]], '#2f3a5c');
  facePoly(g, [[-2, -28], [0, -22], [-1, -21.5]], '#2f3a5c');
  // the headset: an earpiece with a teal light and a mic boom
  faceOval(g, -13.8, 1, 3.3, 3.6, '#2b2f38'); faceOval(g, -13.8, 1, 1.3, 1.3, '#4fd0c8');
  facePoly(g, [[-13.2, 3.6], [-12, 3.6], [-5, 12.6], [-6.2, 13.3]], '#2b2f38'); faceOval(g, -5.6, 13, 1.2, 1.1, '#2b2f38');
}
function paintMaro(g, f) {
  // long silver hair behind, the lab coat, neck, locks over the shoulders, face
  facePoly(g, [[-19, -12], [-15, -20], [-6, -24], [6, -24], [15, -20], [19, -12], [21, 4], [23, 31], [-23, 31], [-21, 4]], '#8e95b3');
  facePoly(g, [[-31, 31], [-26, 21], [-13, 17], [13, 17], [26, 21], [31, 31]], '#e3e8ee');
  facePoly(g, [[13, 17], [26, 21], [31, 31], [16, 31]], '#aab3c0');
  facePoly(g, [[-7, 18], [0, 31], [7, 18], [0, 22]], '#3a3550');
  facePoly(g, [[-13, 17], [-7, 18], [0, 31], [-5, 31], [-11.5, 22]], '#f6f8fb');
  facePoly(g, [[13, 17], [7, 18], [0, 31], [5, 31], [11.5, 22]], '#aab3c0');
  facePoly(g, [[-4.5, 10], [4.5, 10], [5, 19], [0, 22], [-5, 19]], '#dcab90');
  facePoly(g, [[-17, 0], [-13.5, 14], [-16, 29], [-21, 25], [-20, 8]], '#c7cde0');
  facePoly(g, [[17, 0], [13.5, 14], [16, 29], [21, 25], [20, 8]], '#8e95b3');
  facePoly(g, [[-12, -8], [-12, 5], [-9, 11], [-3.5, 16], [0, 17], [3.5, 16], [9, 11], [12, 5], [12, -8]], '#f6d9c3');
  facePoly(g, [[8, -8], [12, -8], [12, 5], [9, 11], [3.5, 16], [7, 9]], '#dcab90');
  faceEyes(g, f, { line: '#140c10', iris: '#7553b5', irisH: '#b399ee', eh: 2.2, flick: 1, brow: 'fear', browC: '#8e95b3', down: true });
  // thin glasses with a glint on the left lens
  g.fillStyle = '#4a4258';
  for (const s of [-1, 1]) { const cx = s * 5.6; g.fillRect(cx - 4.9, -0.6, 9.8, 0.55); g.fillRect(cx - 4.9, 6.9, 9.8, 0.5); g.fillRect(cx - 4.9, -0.6, 0.5, 8); g.fillRect(cx + 4.4, -0.6, 0.5, 8); }
  g.fillRect(-0.9, 1.4, 1.8, 0.5);
  facePoly(g, [[-8.6, 1], [-7.4, 1], [-9.6, 4.4], [-10.4, 4.4]], '#f7f4f2');
  facePoly(g, [[0.5, 7.4], [1.3, 9.4], [0, 9.6]], '#ae7a64');
  faceMouth(g, f, { lip: '#c97b84', tongue: '#c97b84' }, 12.6);
  // side-swept bangs, framing locks, a shine and a hair clip
  facePoly(g, [[-13, -2], [-13.5, -10], [-10, -17], [-3, -20.5], [5, -20.5], [11, -17], [13.5, -10], [13, -1], [10.5, -7], [6, -9.5], [0, -6.5], [-5, -3], [-9, -0.5]], '#c7cde0');
  facePoly(g, [[-13, -6], [-11, 6], [-12.5, 19], [-15.5, 10], [-15.5, -4]], '#c7cde0');
  facePoly(g, [[13, -6], [11, 6], [12.5, 19], [15.5, 10], [15.5, -4]], '#8e95b3');
  facePoly(g, [[-8, -16], [0, -19.5], [1, -18], [-7, -14.5]], '#f0f3fb');
  facePoly(g, [[6, -9.5], [10.5, -7], [9.5, -5], [5, -8]], '#8e95b3');
  faceOval(g, 9.5, -12.5, 1.8, 1.2, '#c84f7a');
}
const FACES = { ok: null, im: {} };
const faceIdx = (f) => (f.mouth ? 1 : 0) + (f.blink ? 2 : 0) + (f.mood ? 4 : 0);
function faceBakes() {
  if (FACES.ok !== null) return FACES.ok;
  FACES.ok = false;
  if (!PIX) return false;
  for (const who of ['wren', 'maro']) {
    FACES.im[who] = [];
    for (let k = 0; k < 8; k++) {
      const f = { mouth: k & 1, blink: k & 2, mood: k & 4 };
      const c = pixBake(64, 64, g => (who === 'wren' ? paintWren : paintMaro)(g, f), FACE_PAL[who], [0, 0.5]);
      if (!c) return false;
      FACES.im[who].push(c);
    }
  }
  return (FACES.ok = true);
}
// a portrait in a steel frame; x, y is the frame's top left, 64 units square
function drawFace(who, f, x, y, fx) {
  plate(x - 2, y - 2, 68, 68, { c: 4, bg: who === 'wren' ? '#0d1a22' : '#16121f', rivets: false });
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, 64, 64); ctx.clip();
  // a soft backdrop glow in the speaker's colour
  ctx.globalAlpha = 0.18; ctx.fillStyle = VOICE_COL[who]; ctx.fillRect(x, y + 34, 64, 30); ctx.globalAlpha = 1;
  const glitch = fx === 'static';
  if (glitch && Math.random() < 0.18) { ctx.restore(); drawStatic(x, y, 64, 64, 1); return; }
  if (faceBakes()) pixDraw(FACES.im[who][faceIdx(f)], x + 32 + (glitch && Math.random() < 0.3 ? rand(-3, 3) : 0), y + 32);
  else { ctx.translate(x + 32, y + 32); (who === 'wren' ? paintWren : paintMaro)(ctx, f); ctx.setTransform(sx, 0, 0, sy, 0, 0); }
  ctx.restore();
  if (glitch) drawStatic(x, y, 64, 64, 0.35);
}
function drawStatic(x, y, w, h, a) {
  ctx.globalAlpha = a;
  for (let yy = 0; yy < h; yy += 1) { if (Math.random() < 0.5) continue; ctx.fillStyle = Math.random() < 0.5 ? '#c8d4e0' : '#3a4250'; ctx.fillRect(x + rand(0, w * 0.6), y + yy, rand(4, w * 0.5), 0.5); }
  ctx.globalAlpha = 1;
}

// ---------- the talk bar ----------
function drawTalk() {
  if (!talk) return;
  const L = talkLine(), who = L[0], col = VOICE_COL[who], a = clamp(talk.t / 0.25, 0, 1);
  const y0 = H - 150, h = 124;
  // film bars: a thin one up top, the speech bar along the bottom
  ctx.globalAlpha = 0.55 * a; ctx.fillStyle = '#020305'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = a;
  ctx.fillStyle = '#020305'; ctx.fillRect(0, 0, W, 34); ctx.fillRect(0, y0, W, h + 26);
  ctx.fillStyle = col; ctx.fillRect(0, y0, W, 0.5); ctx.fillRect(0, 34, W, 0.5);
  const talking = !talkFull() && talk.t > 0.35, f = { mouth: talking && Math.floor(talk.t * 9) % 2, blink: (talk.t + (who === 'maro' ? 1.3 : 0)) % 3.4 < 0.12, mood: L[1] };
  const left = who === 'wren', fx0 = left ? 12 : W - 76;
  drawFace(who, f, fx0, y0 + 14, L[3]);
  const tx = left ? 92 : 16, tw = W - 108;
  txt(NAMES[who], tx, y0 + 24, 11, col, 'left', FD, 700);
  ctx.fillStyle = col; ctx.globalAlpha = a * 0.5; ctx.fillRect(tx, y0 + 28, 34, 0.5); ctx.globalAlpha = a;
  let left2 = Math.floor(talk.n);
  talk.wrap.forEach((ln, i) => {
    if (left2 <= 0) return;
    const s = ln.slice(0, left2); left2 -= ln.length + 1;
    txt(s, tx, y0 + 46 + i * 13, 10, UI.txt, 'left', FM, 500);
  });
  if (talkFull() && Math.sin(t * 6) > 0) { ctx.fillStyle = col; const ax = left ? W - 18 : W - 92, ay = y0 + h - 14; ctx.fillRect(ax, ay, 5, 1); ctx.fillRect(ax + 1, ay + 1, 3, 1); ctx.fillRect(ax + 2, ay + 2, 1, 1); }
  txt(touchMode && !padMode ? 'TAP: NEXT   PAUSE: SKIP' : padMode ? (padPS ? 'CROSS: NEXT   OPTIONS: SKIP' : 'A: NEXT   MENU: SKIP') : 'ENTER: NEXT   ESC: SKIP', W / 2, H - 10, 7, UI.mute, 'center', FM, 500);
  ctx.globalAlpha = 1;
}

// ---------- the lesson panel ----------
function drawLesson() {
  const l = lesson; if (!l || state !== 'play' || talk || launch || player.enter > 0) return;
  const s = LESSON[l.i], a = clamp(l.t / 0.3, 0, 1) * clamp((s.max - l.t) / 0.3 + (s.done(l) ? 0 : 1), 0, 1);
  if (a <= 0) return;
  ctx.globalAlpha = a;
  const y = 62, lines = talkWrap(s.say(), 38);
  plate(12, y, W - 24, 26 + lines.length * 12, { c: 5, bg: 'rgba(14,10,22,0.88)', rivets: false });
  txt('MARO  ·  ' + (l.i + 1) + '/' + LESSON.length, 22, y + 13, 8, VOICE_COL.maro, 'left', FD, 700);
  lines.forEach((ln, i) => txt(ln, 22, y + 28 + i * 12, 9, UI.txt, 'left', FM, 500));
  ctx.globalAlpha = 1;
}

// ---------- the ending ----------
const CREDITS = () => [
  ['GRAFT', 'big'], ['', ''], ['A STORY OF WREN AND MARO', 'sub'], ['', ''], ['', ''],
  ['DESIGN AND DIRECTION', 'head'], ['PAT', 'name'], ['', ''],
  ['CODE, ART AND MUSIC', 'head'], ['MADE WITH CLAUDE', 'name'], ['', ''], ['', ''],
  ['THE STAGES', 'head'], ['FIRST LIGHT', 'name'], ['HIGH ORBIT', 'name'], ['THE CORONA', 'name'], ['THE FIRST GRAFT', 'name'], ['THE ROOT', 'name'], ['', ''],
  ['THE GUARDIANS', 'head'], ['LATTICE WARDEN', 'name'], ['HIVE MATRIARCH', 'name'], ['THE CORONA', 'name'], ['THE FIRST GRAFT', 'name'], ['THE ROOT', 'name'], ['', ''], ['', ''],
  ['FINAL SCORE', 'head'], [pad(score, 8), 'name'], [MODE.name, 'sub'], ['', ''], ['', ''], ['', ''],
  ['THANK YOU FOR PLAYING', 'big2'],
];
const CRED_DY = 18;
function creditsLen() { return CREDITS().length * CRED_DY + H * 0.5; }
function drawSkyScene(k) {
  // a clear blue sky over green hills: the first one in a long time
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2f7fe0'); g.addColorStop(0.62, '#9fd2ff'); g.addColorStop(0.78, '#e6f4ff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff6d8'; if (PIX) pxDisc(268, 120, 16); else { ctx.beginPath(); ctx.arc(268, 120, 16, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 0.25; if (PIX) pxDisc(268, 120, 26); ctx.globalAlpha = 1;
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 97 + k * (6 + i * 2)) % (W + 120)) - 60, cy = 70 + i * 52 % 300, w = 30 + (i * 37) % 40;
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.85;
    ctx.fillRect(cx - w / 2, cy, w, 6); ctx.fillRect(cx - w / 3, cy - 4, w * 0.55, 5); ctx.fillRect(cx - w / 2 + 4, cy + 6, w - 8, 2);
  }
  ctx.globalAlpha = 1;
  const hill = (y0, amp, ph, col) => { ctx.fillStyle = col; for (let x = 0; x < W; x += 2) { const y = y0 + Math.sin(x * 0.018 + ph) * amp + Math.sin(x * 0.047 + ph * 2) * amp * 0.4; ctx.fillRect(x, Math.round(y), 2, H - y); } };
  hill(500, 10, 0.4, '#6fb56a'); hill(530, 12, 2.2, '#4f9a52'); hill(572, 8, 4.1, '#3b7e44');
  // seeds of fluff drifting up, the last of the hive going quiet
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 18; i++) { const x = (i * 53 + Math.sin(k * 0.6 + i) * 20) % W, y = H - ((k * (14 + i % 5 * 4) + i * 71) % (H + 40)); ctx.globalAlpha = 0.6; ctx.fillRect(x, y, 1.5, 1.5); }
  ctx.globalAlpha = 1;
}
function drawEnding() {
  const e = ending; if (!e) return;
  if (e.phase === 'inside') {
    // inside the Root: a violet dark with a white light swelling at its heart, the ship rising into it
    const glow = clamp(e.t / 14, 0, 1), g = ctx.createRadialGradient(180, 300, 10, 180, 300, 420);
    g.addColorStop(0, mixHex('#3a2a6a', '#fff8f0', glow)); g.addColorStop(0.35, mixHex('#1a1030', '#b9a2ff', glow * 0.7)); g.addColorStop(1, '#05030a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.12 + 0.1 * glow; ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + e.t * 0.08; for (let r = 30; r < 360; r += 6) ctx.fillRect(180 + Math.cos(a) * r, 300 + Math.sin(a) * r, 1, 1); }
    ctx.globalAlpha = 1;
    drawParts();
    drawShip(180, 380 - Math.min(80, e.t * 4) + Math.sin(e.t * 2) * 2, 1.2);
  } else drawSkyScene(e.t);
  if (e.phase === 'credits') {
    const y0 = H - e.roll + 40;
    CREDITS().forEach((c, i) => {
      const y = y0 + i * CRED_DY; if (y < -30 || y > H + 30) return;
      const fade = clamp(Math.min(y - 20, H - 40 - y) / 60, 0, 1); ctx.globalAlpha = fade;
      if (c[1] === 'big') steelText(c[0], W / 2, y + 10, 36, '#eef1f5', '#7f8a98', UI.red);
      else if (c[1] === 'big2') steelText(c[0], W / 2, y + 6, 15, '#ffffff', '#9aa6b4', UI.red);
      else if (c[1] === 'head') txt(c[0], W / 2, y, 8, '#1d3a66', 'center', FD, 700);
      else if (c[1] === 'name') txt(c[0], W / 2, y, 11, '#0c1a30', 'center', FD, 700);
      else if (c[1] === 'sub') txt(c[0], W / 2, y, 9, '#24467a', 'center', FM, 600);
    });
    ctx.globalAlpha = 1;
  }
  if (e.phase === 'post') {
    // close on the grass: one glowing seed comes down and puts out a shoot
    const k = clamp(e.post / 1.5, 0, 1);
    ctx.globalAlpha = k; ctx.fillStyle = '#3b7e44'; ctx.fillRect(0, 528, W, H - 528);
    ctx.fillStyle = '#4f9a52'; for (let x = 0; x < W; x += 3) ctx.fillRect(x, 522 + ((x * 7) % 5), 1, 8);
    ctx.globalAlpha = 1;
    const sx = 180 + Math.sin(e.post * 1.4) * (528 - e.seedY) * 0.08;
    glowDot(sx, e.seedY, 9, 'rgba(255,190,220,0.5)'); ctx.fillStyle = '#ffd0e4'; if (PIX) pxDisc(sx, e.seedY, 2); else ctx.fillRect(sx - 2, e.seedY - 2, 4, 4);
    if (e.sprout > 0) {
      const h = 22 * e.sprout; ctx.fillStyle = '#6fd07a'; ctx.fillRect(179.5, 528 - h, 1.5, h);
      if (e.sprout > 0.4) { const s = clamp((e.sprout - 0.4) / 0.6, 0, 1); facePoly(ctx, [[180, 528 - h + 4], [180 - 9 * s, 528 - h - 1], [180 - 4 * s, 528 - h + 5]], '#8fe39a'); facePoly(ctx, [[181, 528 - h + 2], [181 + 8 * s, 528 - h - 4], [181 + 4 * s, 528 - h + 4]], '#6fd07a'); }
    }
    if (e.done) { ctx.globalAlpha = clamp((e.post - e.doneT) / 1, 0, 1); steelText('THE END', W / 2, 200, 26, '#ffffff', '#9aa6b4', UI.red); if (e.post - e.doneT > 1.2) blinkPrompt(prompt2('TO CONTINUE'), 250); ctx.globalAlpha = 1; }
  }
  if (e.phase === 'sky' && e.sky < 2.5) { ctx.fillStyle = '#ffffff'; ctx.globalAlpha = clamp(1 - e.sky / 2.5, 0, 1); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (e.phase === 'inside' && e.flashAt >= 0) { ctx.fillStyle = '#ffffff'; ctx.globalAlpha = clamp((e.t - e.flashAt) / 0.5, 0, 1); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}

// ---------- the name and the top ten ----------
function drawNames() {
  dim(0.7);
  card(196, 236);
  steelText('NEW HIGH SCORE', W / 2, 232, 20, '#ffe6a8', '#c8902a', UI.red);
  txt(pad(score, 8) + '  ·  ' + MODE.name, W / 2, 252, 10, UI.txt, 'center', FD, 600);
  for (let k = 0; k < 3; k++) {
    const x = NAME_X[k], sel = k === names.i;
    plate(x - 15, NAME_Y - 16, 30, 30, { c: 4, rivets: false, bg: sel ? 'rgba(60,24,34,0.95)' : UI.bg });
    txt(NAME_CH[names.ch[k]] === ' ' ? '_' : NAME_CH[names.ch[k]], x, NAME_Y + 6, 18, sel ? UI.amber : UI.txt, 'center', FD, 800);
    ctx.fillStyle = sel ? UI.red : UI.mute;
    ctx.fillRect(x - 4, NAME_Y - 30, 8, 1); ctx.fillRect(x - 2, NAME_Y - 32, 4, 1); ctx.fillRect(x - 0.5, NAME_Y - 33, 1, 1);
    ctx.fillRect(x - 4, NAME_Y + 26, 8, 1); ctx.fillRect(x - 2, NAME_Y + 28, 4, 1); ctx.fillRect(x - 0.5, NAME_Y + 29, 1, 1);
  }
  plate(W / 2 - 50, NAME_Y + 58, 100, 30, { c: 4 });
  txt('KEEP IT', W / 2, NAME_Y + 77, 11, UI.amber, 'center', FD, 700);
  txt(touchMode && !padMode ? 'Tap the arrows to change a letter.' : padMode ? 'D-PAD: CHANGE   ' + (padPS ? 'CROSS' : 'A') + ': NEXT / KEEP' : 'TYPE YOUR INITIALS   ENTER: KEEP', W / 2, NAME_Y + 108, 7, UI.mute, 'center', FM, 500);
}
function drawScores() {
  dim(0.75);
  card(118, 400);
  steelText('TOP TEN', W / 2, 156, 26, '#eef1f5', '#7f8a98', UI.red);
  txt(MODE.name, W / 2, 174, 9, MODE.key === 'arcade' ? UI.amber : UI.seed, 'center', FD, 600);
  const l = topList();
  if (!l.length) txt('No runs yet. Go and set one.', W / 2, 300, 10, UI.soft, 'center', FM, 500);
  l.forEach((r, i) => {
    const y = 204 + i * 26, me = scoresView && i === scoresView.mark, c = me ? UI.amber : i === 0 ? '#ffd76a' : UI.txt;
    if (me) plate(44, y - 13, W - 88, 20, { c: 3, rivets: false, bg: 'rgba(60,24,34,0.9)' });
    txt(String(i + 1).padStart(2, ' '), 62, y + 2, 10, me ? UI.amber : UI.sub, 'right', FD, 600);
    txt(r.n || '---', 76, y + 2, 11, c, 'left', FD, 700);
    txt(pad(r.s, 8), 240, y + 2, 11, c, 'right', FD, 600);
    txt(r.st === 'ALL' ? 'CLEAR' : 'ST ' + r.st, 300, y + 2, 8, r.st === 'ALL' ? '#ffd76a' : UI.soft, 'right', FM, 600);
  });
  if (stateT > 0.6) blinkPrompt(prompt2('TO GO BACK'), 488);
}

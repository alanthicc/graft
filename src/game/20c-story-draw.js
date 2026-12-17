// ---------- portraits ----------
// Wren and Maro as 1980s cel anime busts, in a 3/4 view since v33: real proportions, inked outlines, one hard shadow tone on skin and cloth,
// big glossy eyes under heavy lids, hair in sharp inked clumps with a sheen. Painted with paths in a 72 x 132 box
// centred on (0, 0) and baked to each character's palette. 8 frames each: mouth shut or open, eyes open or shut,
// calm or set (Wren) / afraid, with a sweat drop (Maro).
const FACE_W = 72, FACE_H = 72;   // v36: square portraits
const FACE_PAL = {
  wren: ['#160d14', '#f7f4f2', '#f2cfb0', '#d49c7e', '#a86650', '#20283e', '#121626', '#4a5c88', '#2a6f7c', '#174450', '#4fa5b0', '#d08a2a', '#6a8f80', '#3c5a50', '#2b2f38', '#4fd0c8', '#5a1f24', '#c9606a', '#8a4a40'],
  maro: ['#160d14', '#f7f4f2', '#f5d8c2', '#d8a68e', '#ac785f', '#cfd3e6', '#9a9fbf', '#6e7296', '#f2f4fa', '#e2e6ee', '#a6aec0', '#2e2a40', '#7553b5', '#b399ee', '#4a4258', '#c84f7a', '#5a1f24', '#c97b84', '#9fd8ff']
};
// a closed Catmull-Rom outline through the points, so shapes come out smooth instead of faceted
function faceCurve(pts, sharp) {
  if (sharp) return pts;
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let k = 0; k < 4; k++) { const u = k / 4, u2 = u * u, u3 = u2 * u; out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)]); }
  }
  return out;
}
function facePath(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }
// fill a shape, and ink its outline when line is given
function faceShape(g, pts, c, line, sharp, lw) { const P = faceCurve(pts, sharp); facePath(g, P); g.fillStyle = c; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = lw || 0.9; g.lineJoin = 'round'; g.stroke(); } }
function facePoly(g, pts, c) { faceShape(g, pts, c, null, true); }
function faceOval(g, x, y, rx, ry, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
function faceStroke(g, pts, c, w) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
const FACE_INK = '#160d14';
// the eyes: almond whites, a tall iris darker at the top, two shines, a heavy upper lid with a flick, a thin lower lid
function faceEye80(g, f, o, s, cx) {
  {
    const cy = o.ey, w = o.ew, inner = cx - s * w / 2, outer = cx + s * w / 2;
    if (f.blink) {
      faceStroke(g, [[inner, cy + 0.6], [cx, cy + 1.6], [outer, cy + 0.4], [outer + s * 1.4, cy - 0.6]], FACE_INK, 1.3);
    } else {
      const eye = [[inner, cy + 0.4], [cx - s * w * 0.15, cy - 2.6], [outer - s * 0.6, cy - 2.4], [outer, cy + 0.2], [cx + s * w * 0.15, cy + 2.6], [cx - s * w * 0.2, cy + 2.4]];
      faceShape(g, eye, '#f7f4f2');
      g.save(); facePath(g, faceCurve(eye)); g.clip();
      const ix = cx + s * o.look, iy = cy + 0.2 + (f.mood && o.down ? 0.9 : 0);
      faceOval(g, ix, iy, o.ir, o.ir * 1.3, o.irisD); faceOval(g, ix, iy + o.ir * 0.35, o.ir * 0.82, o.ir * 0.85, o.iris);
      faceOval(g, ix, iy + 0.1, o.ir * 0.42, o.ir * 0.62, FACE_INK);
      faceOval(g, ix - o.ir * 0.45, iy - o.ir * 0.55, o.ir * 0.38, o.ir * 0.42, '#f7f4f2');
      faceOval(g, ix + o.ir * 0.45, iy + o.ir * 0.6, o.ir * 0.18, o.ir * 0.18, '#f7f4f2');
      g.fillStyle = 'rgba(22,13,20,0.35)'; g.fillRect(cx - w, cy - 3, w * 2, 1.2);         // the lid's shadow on the eyeball
      g.restore();
      faceShape(g, [[inner - s * 0.6, cy + 0.6], [cx - s * w * 0.18, cy - 3.2], [outer - s * 0.4, cy - 3], [outer + s * 1.8, cy - 1.2 + o.flick], [outer - s * 0.2, cy - 1.6], [cx - s * w * 0.15, cy - 2.2], [inner, cy - 0.2]], FACE_INK, null, true);
      faceStroke(g, [[cx + s * w * 0.05, cy + 2.7], [outer - s * 0.4, cy + 1.6]], FACE_INK, 0.6);
    }
    // the brow: calm, set (inner end down) or afraid (inner end up)
    const bi = cx - s * w * 0.55, bo = cx + s * w * 0.62;
    const iy = o.brow === 'set' && f.mood ? cy - 4.6 : o.brow === 'fear' && f.mood ? cy - 8.4 : cy - 6.4;
    const oy = o.brow === 'fear' && f.mood ? cy - 5.6 : o.brow === 'set' && f.mood ? cy - 7.6 : cy - 6.8;
    faceShape(g, [[bi, iy], [bo, oy - 0.4], [bo + s * 0.6, oy + 0.4], [bi, iy + o.bw]], o.browC, FACE_INK, true, 0.5);
  }
}
// v33: eyes for a 3/4 face turned to the viewer's right: the near eye full width, the far eye squeezed by the turn and set
// in close to the nose, and both looking the way the head turns
function faceEyes34(g, f, o) {
  for (const [s, cx, k] of [[-1, o.nx, 1], [1, o.fx, o.fk]]) {
    g.save(); g.translate(cx, 0); g.scale(k, 1);
    faceEye80(g, f, Object.assign({}, o, { look: s * o.lookX / k }), s, 0);
    g.restore();
  }
}
function faceMouth80(g, f, y, o) {
  if (f.mouth) {
    faceShape(g, [[-3, y], [0, y - 0.6], [3, y], [1.8, y + 2.6], [-1.6, y + 2.6]], '#5a1f24', FACE_INK, false, 0.7);
    faceOval(g, 0.2, y + 1.9, 1.4, 0.6, o.tongue);
  } else faceStroke(g, [[-3, y + 0.3], [-0.6, y], [1.2, y + 0.1], [3, y - 0.3]], FACE_INK, 0.8);
  faceStroke(g, [[-1.2, y + 2.8], [1.4, y + 2.8]], o.lip, 0.6);
}
function paintWren(g, f) {
  const skin = '#f2cfb0', skinS = '#d49c7e', skinD = '#a86650', hair = '#20283e', hairS = '#121626', hairH = '#4a5c88';
  const head = (fn) => { g.save(); g.translate(0, -5); g.scale(1.15, 1.15); fn(); g.restore(); };
  // spiky hair behind the head, heavy at the sides
  head(() => { g.save(); g.translate(-3, 0); faceShape(g, [[-21, 10], [-26, -6], [-31, -18], [-25, -28], [-26, -40], [-14, -37], [-11, -48], [-2, -41], [6, -50], [11, -40], [21, -44], [20, -33], [27, -30], [24, -18], [25, -4], [20, 10]], hairS, FACE_INK, true); g.restore(); });
  // the flight suit: shoulders, a high collar, amber piping and the harness straps
  faceShape(g, [[-36, 66], [-36, 45], [-30, 37], [-16, 31], [-8, 29], [8, 29], [16, 31], [30, 37], [36, 45], [36, 66]], '#2a6f7c', FACE_INK, true);
  facePoly(g, [[12, 30], [30, 37], [36, 45], [36, 66], [20, 66], [16, 44]], '#174450');
  facePoly(g, [[-30, 37], [-16, 31], [-14, 32.5], [-27, 39]], '#4fa5b0');
  for (const s of [-1, 1]) facePoly(g, [[s * 34, 42], [s * 22, 34], [s * 21, 36.5], [s * 33, 45]], '#d08a2a');
  for (const s of [-1, 1]) faceShape(g, [[s * 9, 36], [s * 14, 35], [s * 17, 66], [s * 11, 66]], '#3c5a50', FACE_INK, true, 0.6);
  // neck, with the jaw's shadow on it, and the suit's high collar
  faceShape(g, [[-9, 6], [4.5, 6], [5.5, 27], [-9.5, 27]], skin, FACE_INK, true);
  facePoly(g, [[-9, 6], [4.5, 6], [5.2, 20], [-0.5, 16], [-9.2, 17]], skinS);
  faceShape(g, [[-12, 21], [12, 21], [14, 32], [6, 35], [0, 31], [-6, 35], [-14, 32]], '#2a6f7c', FACE_INK, true);
  facePoly(g, [[3, 22], [12, 21], [14, 32], [6, 35], [2, 32]], '#174450');
  head(() => {
  // v33: a 3/4 view, turned toward the viewer's right. Only the near ear shows, set back toward the nape; the far side of
  // the face runs brow, eye socket, cheekbone, cheek, chin, and falls into shadow along the line of the nose
  faceShape(g, [[-15.5, -7], [-19.5, -8.5], [-20, -0.5], [-16.5, 5]], skin, FACE_INK);
  faceStroke(g, [[-17.4, -5], [-18.3, -1.2], [-17, 2]], skinD, 0.6);
  const face = [[-15.5, -26], [-16.5, -12], [-16, -2], [-14.5, 8], [-9.5, 15], [-2, 19.2], [4, 20], [9, 17], [12.4, 11.5], [14.6, 6], [16.4, -1.5], [15.2, -7.5], [16.4, -13], [15.6, -26]];
  faceShape(g, face, skin, FACE_INK);
  g.save(); facePath(g, faceCurve(face)); g.clip();
  facePoly(g, [[5.5, -26], [22, -26], [22, 22], [4, 22], [8.5, 15], [11, 9.5], [10.6, 6.8], [6.2, -0.8], [6.4, -9]], skinS);
  facePoly(g, [[-15, 5], [-10, 12], [-4, 16.5], [-8, 10.5]], skinS);
  facePoly(g, [[-20, -16], [20, -16], [20, -9], [13, -10.5], [9, -8.5], [5, -11.5], [0, -9], [-5, -12], [-10, -9], [-20, -11]], skinS);
  g.restore();
  faceEyes34(g, f, { nx: -4.6, fx: 10.2, fk: 0.64, ey: -3.2, ew: 10.4, ir: 2.9, lookX: 0.9, irisD: '#3c5a50', iris: '#6a8f80', brow: 'set', browC: hair, bw: 1.6, flick: 0.6 });
  // the nose in profile against the far cheek: the bridge edge, the tip and a nostril tick; a scar on the near cheekbone
  faceStroke(g, [[5.8, -4], [7.8, 2.6], [10.4, 6.6]], skinD, 0.7);
  faceShape(g, [[10.6, 6.6], [9.4, 8.3], [6.8, 8.5]], skinD, null, true);
  faceStroke(g, [[7.4, 8.3], [8.7, 8.1]], FACE_INK, 0.6);
  faceStroke(g, [[-13, 3], [-9, 4.8]], '#8a4a40', 0.6);
  g.save(); g.translate(5.2, 0); g.scale(0.82, 1); faceMouth80(g, f, 12, { tongue: '#c9606a', lip: skinD }); g.restore();
  // front hair: the heavy fringe, swept the way the head turns, with a sheen along the crown
  g.save(); g.translate(2, 0);
  const fringe = [[-19, 2], [-20, -14], [-17, -26], [-8, -33], [4, -34], [14, -30], [20, -22], [21, -10], [19.5, 0], [17, -6], [14.5, 1], [13, -9], [9, -4], [8, -12.5], [3.5, -7], [2, -14], [-3, -8.5], [-5, -15], [-9, -9], [-11.5, -15], [-15, -6], [-16.5, -12]];
  faceShape(g, fringe, hair, FACE_INK, true);
  for (const p of [[[-16, -24], [-25, -33], [-11, -31]], [[-6, -32], [-4, -44], [3, -33]], [[6, -33], [16, -42], [14, -29]], [[15, -26], [26, -28], [20, -18]], [[-18, -14], [-27, -16], [-19, -6]]]) faceShape(g, p, hair, FACE_INK, true);
  facePoly(g, [[-12, -27], [-7, -30], [-6.4, -28.6], [-11.2, -25.6]], hairH);
  facePoly(g, [[-2, -31], [3, -31.5], [2.8, -30], [-1.8, -29.6]], hairH);
  facePoly(g, [[8, -29.5], [12.5, -26.5], [11.8, -25.2], [7.4, -28]], hairH);
  facePoly(g, [[-15, -18], [-11, -21.5], [-10.6, -20], [-14.2, -16.4]], hairH);
  facePoly(g, [[10, -12], [13, -9], [13.6, -16]], hairS); facePoly(g, [[-5, -15], [-3, -8.5], [-1.6, -13]], hairS);
  g.restore();
  // the headset on the near ear: an earpiece with a teal light and a mic boom round to the mouth
  faceShape(g, [[-22, -5], [-17.5, -6], [-17, 3], [-21.5, 4]], '#2b2f38', FACE_INK, true);
  faceOval(g, -19.5, -1, 1.1, 1.3, '#4fd0c8');
  faceStroke(g, [[-18.5, 3], [-12, 10], [1.5, 13.6]], FACE_INK, 1.5); faceStroke(g, [[-18.5, 3], [-12, 10], [1.5, 13.6]], '#2b2f38', 0.8);
  faceOval(g, 2.2, 13.8, 1.2, 1, '#2b2f38');
  });
}
function paintMaro(g, f) {
  // v33: a 3/4 view like Wren's, mirrored so Maro, on the right of the talk bar, turns toward the text on the left
  g.save(); g.scale(-1, 1);
  const skin = '#f5d8c2', skinS = '#d8a68e', skinD = '#ac785f', hair = '#cfd3e6', hairS = '#9a9fbf', hairD = '#6e7296';
  const head = (fn) => { g.save(); g.translate(0, -5); g.scale(1.15, 1.15); fn(); g.restore(); };
  // long silver hair falling behind the shoulders, its mass set back behind the turned head
  head(() => { g.save(); g.translate(-2.5, 0); faceShape(g, [[-22, -24], [-16, -36], [-4, -41], [8, -41], [18, -36], [23, -24], [24, 0], [27, 40], [28, 62], [-31, 62], [-30, 40], [-27, 0]], hairS, FACE_INK);
  facePoly(g, [[14, -30], [23, -24], [24, 0], [27, 40], [28, 62], [17, 62], [19, 20]], hairD); g.restore(); });
  // the lab coat over a dark turtleneck, lapels open
  faceShape(g, [[-36, 66], [-36, 48], [-30, 40], [-16, 34], [16, 34], [30, 40], [36, 48], [36, 66]], '#e2e6ee', FACE_INK, true);
  facePoly(g, [[14, 34], [30, 40], [36, 48], [36, 66], [22, 66]], '#a6aec0');
  faceShape(g, [[-8.5, 6], [4.5, 6], [5.5, 26], [-9, 26]], skin, FACE_INK, true);
  facePoly(g, [[-8.5, 6], [4.5, 6], [5.2, 19], [-1, 15.5], [-8.6, 16.5]], skinS);
  faceShape(g, [[-10, 22], [8, 22], [9, 36], [4, 66], [-6, 66], [-11, 36]], '#2e2a40', FACE_INK, true);
  faceShape(g, [[-17, 34], [-10, 32], [-5, 66], [-13, 66], [-20, 46]], '#f2f4fa', FACE_INK, true);
  faceShape(g, [[15, 34], [8, 32], [3, 66], [11, 66], [18, 46]], '#a6aec0', FACE_INK, true);
  head(() => {
  // the face, softer than Wren's: brow, eye socket, cheekbone and chin on the far side, which falls into shadow at the nose
  const face = [[-15, -26], [-16, -12], [-15.5, -2], [-13.5, 8], [-8.5, 14.5], [-1.5, 18], [4, 18.8], [8.5, 16], [11.8, 10.8], [14, 5.5], [15.8, -1.5], [14.6, -7.5], [15.8, -13], [15, -26]];
  faceShape(g, face, skin, FACE_INK);
  g.save(); facePath(g, faceCurve(face)); g.clip();
  facePoly(g, [[5.4, -26], [22, -26], [22, 21], [4, 21], [8.2, 14], [10.6, 9], [10.2, 6.4], [6, -0.8], [6.2, -9]], skinS);
  facePoly(g, [[-20, -17], [20, -17], [20, -11], [10, -9], [2, -12.5], [-6, -9.5], [-14, -12], [-20, -10]], skinS);
  g.restore();
  faceEyes34(g, f, { nx: -4.4, fx: 9.8, fk: 0.64, ey: -3, ew: 10, ir: 2.8, lookX: 0.6, irisD: '#4a4258', iris: '#7553b5', brow: 'fear', browC: hairS, bw: 1.1, flick: 1, down: true });
  // thin glasses: the near lens full, the far lens foreshortened, the arm running back toward the hidden ear, a glint
  faceStroke(g, [[-9.8, -6.4], [1, -6.4], [0.6, 1.8], [-9.4, 1.8], [-9.8, -6.4]], '#2e2a40', 0.8);
  faceStroke(g, [[6.2, -6.4], [13.2, -6.4], [12.9, 1.8], [6.4, 1.8], [6.2, -6.4]], '#2e2a40', 0.8);
  faceStroke(g, [[1, -4.6], [6.2, -4.6]], '#2e2a40', 0.8);
  faceStroke(g, [[-9.8, -5.8], [-16.5, -6.6]], '#2e2a40', 0.8);
  facePoly(g, [[-7.6, -5.4], [-6.2, -5.4], [-8.6, -1.2], [-9.6, -1.2]], '#f7f4f2');
  // the nose in profile against the far cheek
  faceStroke(g, [[5.6, -3.6], [7.6, 2.6], [10, 6.2]], skinD, 0.7);
  faceShape(g, [[10.2, 6.2], [9, 7.8], [6.6, 8]], skinD, null, true);
  g.save(); g.translate(5, 0); g.scale(0.82, 1); faceMouth80(g, f, 11.4, { tongue: '#c97b84', lip: skinD }); g.restore();
  // side-swept bangs parted on the near side, long locks framing the face, a sheen, and a red hair clip
  g.save(); g.translate(1.5, 0);
  faceShape(g, [[-18, -4], [-19, -16], [-15, -28], [-6, -34], [6, -34], [15, -29], [19.5, -18], [19, -6], [16.5, -13], [12, -9], [7, -15], [2, -10], [-3, -16], [-8, -9.5], [-12, -14], [-15, -6]], hair, FACE_INK, true);
  g.restore();
  faceShape(g, [[-16, -10], [-13.5, 4], [-15, 24], [-12.5, 40], [-19, 34], [-21, 14], [-20, -6]], hair, FACE_INK);
  faceShape(g, [[17.5, -10], [15.5, 4], [16.5, 24], [14.5, 38], [19.5, 33], [21, 14], [20.5, -6]], hairS, FACE_INK);
  facePoly(g, [[-9.5, -28], [-0.5, -31.5], [7.5, -31], [6.5, -29.4], [-0.5, -29.6], [-8.5, -26]], '#f2f4fa');
  facePoly(g, [[-18, -2], [-17, 12], [-16.2, 12], [-16.8, -1]], '#f2f4fa');
  facePoly(g, [[8.5, -15], [13.5, -9], [14.3, -14]], hairS);
  faceShape(g, [[10.5, -24], [15.5, -22], [14.9, -19.6], [9.9, -21.6]], '#c84f7a', FACE_INK, true, 0.5);
  // a sweat drop at the far temple when afraid
  if (f.mood) { faceShape(g, [[12, -9], [14, -5.5], [13.5, -3.4], [10.9, -3.4], [10.5, -5.5]], '#9fd8ff', FACE_INK, false, 0.5); faceOval(g, 11.7, -5, 0.5, 0.8, '#f7f4f2'); }
  });
  g.restore();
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
      const c = pixBake(FACE_W, FACE_H, g => (who === 'wren' ? paintWren : paintMaro)(g, f), FACE_PAL[who], [0, 0.5]);
      if (!c) return false;
      FACES.im[who].push(c);
    }
  }
  return (FACES.ok = true);
}
// the portrait backdrop: an airbrushed wash in bands, dark at the top, the speaker's colour rising from below
const FACE_BG = { wren: ['#0b1220', '#11203a', '#1a3352', '#24496a'], maro: ['#120e1e', '#1d1734', '#2c234c', '#3d3266'] };
// a bust in a steel frame; x, y is the frame's top left, FACE_W x FACE_H units
function drawFace(who, f, x, y, fx) {
  plate(x - 2, y - 2, FACE_W + 4, FACE_H + 4, { c: 4, bg: FACE_BG[who][0], rivets: false });
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, FACE_W, FACE_H); ctx.clip();
  const B = FACE_BG[who];
  for (let i = 0; i < 22; i++) { const k = i / 21; ctx.fillStyle = B[Math.min(3, Math.floor(k * k * 4))]; ctx.fillRect(x, y + i * FACE_H / 22, FACE_W, FACE_H / 22 + 0.5); }
  ctx.globalAlpha = 0.12; ctx.fillStyle = VOICE_COL[who];
  ctx.beginPath(); ctx.moveTo(x + FACE_W * 0.55, y); ctx.lineTo(x + FACE_W, y); ctx.lineTo(x + FACE_W * 0.3, y + FACE_H); ctx.lineTo(x - FACE_W * 0.15, y + FACE_H); ctx.fill();
  ctx.globalAlpha = 1;
  const glitch = fx === 'static';
  if (glitch && Math.random() < 0.18) { ctx.restore(); drawStatic(x, y, FACE_W, FACE_H, 1); return; }
  let cx = x + FACE_W / 2 + (glitch && Math.random() < 0.3 ? rand(-3, 3) : 0), cy = y + FACE_H / 2;
  if (f.jolt) { const k = 2.5 * f.jolt * f.jolt + (f.jolt < 1 && who !== 'wren' ? 0.5 : 0); cx += Math.round(rand(-k, k) * PXS) / PXS; cy += Math.round(rand(-k, k) * 0.6 * PXS) / PXS; }
  // v35: the hand-built pixel portraits (tools/art/fx/portraits.py) when they loaded; the painted busts otherwise
  const pk = 'pf_' + who + '_' + faceIdx(f);
  if (artOk(pk)) { SPR[pk].pulse = false; spr(pk, cx, cy, 1); }
  else if (faceBakes()) pixDraw(FACES.im[who][faceIdx(f)], cx, cy);
  else { ctx.translate(cx, cy); (who === 'wren' ? paintWren : paintMaro)(ctx, f); ctx.setTransform(sx, 0, 0, sy, 0, 0); }
  if (f.white) { ctx.globalAlpha = 0.85 * f.white; ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, FACE_W, FACE_H); ctx.globalAlpha = 1; }
  if (f.tint) {
    ctx.globalAlpha = f.tint * (0.16 + 0.05 * Math.sin(t * 6)); ctx.fillStyle = who === 'wren' ? '#ff2a2a' : '#3a7aff';
    ctx.fillRect(x, y, FACE_W, FACE_H); ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (glitch) drawStatic(x, y, FACE_W, FACE_H, 0.35);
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
  const y0 = H - 96, h = 96;   // v36: a slimmer bar with a square portrait
  // film bars: a thin one up top, the speech bar along the bottom
  ctx.globalAlpha = 0.55 * a; ctx.fillStyle = '#020305'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = a;
  ctx.fillStyle = '#020305'; ctx.fillRect(0, 0, W, 34); ctx.fillRect(0, y0, W, h);
  ctx.fillStyle = col; ctx.fillRect(0, y0, W, 0.5); ctx.fillRect(0, 34, W, 0.5);
  // v36b (Pat): no mouth flaps; a mood line carries its feeling with effects instead. Wren's fury hits with a white
  // flash and a hard jolt, then a slow red pulse. Maro's fear sets the portrait trembling under a cold blue.
  const md = L[1], fury = md && who === 'wren', mt = Math.max(0, talk.t - 0.22);   // effects start once the bar has faded in
  const f = { mouth: 0, blink: (talk.t + (who === 'maro' ? 1.3 : 0)) % 3.4 < 0.12, mood: md, tint: md ? clamp(mt / 0.3, 0, 1) : 0,
    jolt: RM || !md ? 0 : talk.t < 0.22 ? 0 : fury ? clamp(1 - mt / 0.45, 0, 1) : 0.35 + 0.25 * clamp(1 - mt / 0.6, 0, 1),
    white: fury && talk.t >= 0.22 ? clamp(1 - mt / 0.14, 0, 1) : 0 };
  const left = who === 'wren', fx0 = left ? 10 : W - 10 - FACE_W;
  drawFace(who, f, fx0, y0 + 9, L[3]);
  const tx = left ? 92 : 16, tw = W - 108;
  txt(NAMES[who], tx, y0 + 17, 11, col, 'left', FD, 700);
  ctx.fillStyle = col; ctx.globalAlpha = a * 0.5; ctx.fillRect(tx, y0 + 21, 34, 0.5); ctx.globalAlpha = a;
  let left2 = Math.floor(talk.n);
  talk.wrap.forEach((ln, i) => {
    if (left2 <= 0) return;
    const s = ln.slice(0, left2); left2 -= ln.length + 1;
    txt(s, tx, y0 + 36 + i * 12, 10, UI.txt, 'left', FM, 500);
  });
  if (talkFull() && Math.sin(t * 6) > 0) { ctx.fillStyle = col; const ax = left ? W - 18 : W - 92, ay = y0 + h - 18; ctx.fillRect(ax, ay, 5, 1); ctx.fillRect(ax + 1, ay + 1, 3, 1); ctx.fillRect(ax + 2, ay + 2, 1, 1); }
  txt(touchMode && !padMode ? 'TAP: NEXT   PAUSE: SKIP' : padMode ? (padPS ? 'CROSS: NEXT   OPTIONS: SKIP' : 'A: NEXT   MENU: SKIP') : 'ENTER: NEXT   ESC: SKIP', W / 2, H - 6, 7, UI.mute, 'center', FM, 500);
  ctx.globalAlpha = 1;
}

// ---------- the lesson panel ----------
function drawLesson() {
  const l = lesson; if (!l || state !== 'play' || talk || launch || player.enter > 0 || bossRef) return;   // Dec 10 (Pat): the lesson hides once the boss arrives, so the boss name and bar never draw over it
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
  ['THE GUARDIANS', 'head'], ['HOLLOW DREADNOUGHT', 'name'], ['HIVE MATRIARCH', 'name'], ['THE CORONA', 'name'], ['THE FIRST GRAFT', 'name'], ['THE ROOT', 'name'], ['', ''], ['', ''],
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
// Dec 16 (Pat): name entry on the darkened stage, top ten on the hero
// painting — bone/bronze, token cursor, no steel card or vein. Rendering
// only: input, storage, qualifying and ship scroll are untouched.
function drawNames() {
  endShade(clamp(stateT * 2, 0, 1) * 0.6);
  endHeader('NEW HIGH SCORE', 150);
  uiSash(W / 2, 170, 210);
  txt(pad(score, 8), W / 2, 232, 38, '#ffffff', 'center', FD, 700);
  const rank = Math.min(10, topList().filter(r => r.s > score).length + 1);
  txt('RANK ' + String(rank).padStart(2, '0') + '  ·  ' + MODE.name + '  ·  ' + SHIPS[SHIP], W / 2, 256, 9, UI.sub, 'center', FM, 600);
  for (let k = 0; k < 3; k++) {
    const x = NAME_X[k], sel = k === names.i, ch = i => NAME_CH[(names.ch[k] + i + NAME_CH.length) % NAME_CH.length] === ' ' ? '_' : NAME_CH[(names.ch[k] + i + NAME_CH.length) % NAME_CH.length];
    ctx.globalAlpha = sel ? 0.4 : 0.22;
    txt(ch(-1), x, NAME_Y - 52, 20, '#ece2cc', 'center', FD, 600);
    txt(ch(1), x, NAME_Y + 66, 20, '#ece2cc', 'center', FD, 600);
    ctx.globalAlpha = 1;
    txt(ch(0), x, NAME_Y + 16, 46, sel ? '#ffffff' : 'rgba(232,237,242,0.72)', 'center', FD, 700);
    ctx.fillStyle = sel ? '#c8a35e' : 'rgba(200,163,94,0.3)';
    ctx.fillRect(x - 24, NAME_Y + 28, 48, sel ? 2 : 1);
  }
  uiToken('names', NAME_X[names.i] + 42, NAME_Y - 6, 180);
  endRow('keep', 'KEEP IT', touchMode && !padMode ? 'TAP A LETTER, THEN KEEP IT' : padMode ? 'D-PAD: CHANGE   ' + (padPS ? 'CROSS' : 'A') + ': NEXT / KEEP' : 'TYPE YOUR INITIALS   ENTER: KEEP');
}
function drawScores() {
  if (!uiHeroBg()) dim(0.75); else dim(0.28);
  const sv = scoresView || { sh: SHIP, mark: -1 };
  endHeader('TOP TEN', 92);
  uiSash(W / 2, 112, 190);
  const prev = SHIPS[(sv.sh + SHIPS.length - 1) % SHIPS.length], next = SHIPS[(sv.sh + 1) % SHIPS.length];
  ctx.globalAlpha = 0.4;
  txt(prev, 62, 202, 13, '#ece2cc', 'center', FD, 600);
  txt(next, W - 62, 202, 13, '#ece2cc', 'center', FD, 600);
  ctx.globalAlpha = 1;
  steelText(SHIPS[sv.sh], W / 2, 206, 30, '#f3e6d6', '#9a8a72', null);
  txt(MODE.name, W / 2, 226, 9, UI.sub, 'center', FM, 600);
  const l = topList(sv.sh);
  if (!l.length) txt('No runs yet. Go and set one.', W / 2, 330, 11, UI.soft, 'center', FM, 500);
  l.forEach((r, i) => {
    const y = 262 + i * 27, me = i === sv.mark && sv.sh === sv.markSh;
    if (me) { ctx.fillStyle = 'rgba(10,14,22,0.5)'; ctx.fillRect(34, y - 15, 292, 22); }
    ctx.fillStyle = me ? '#c8a35e' : 'rgba(200,163,94,0.22)'; ctx.fillRect(44, y + 6, 272, 1);
    txt(String(i + 1).padStart(2, '0'), 66, y, 10, '#c8a35e', 'right', FD, 600);
    txt(r.n || '---', 80, y, 12, me || i === 0 ? '#ffffff' : 'rgba(232,237,242,0.85)', 'left', FD, 700);
    txt(pad(r.s, 8), 252, y, 12, me || i === 0 ? '#ffffff' : 'rgba(232,237,242,0.85)', 'right', FD, 600);
    txt(r.st === 'ALL' ? 'CLEAR' : 'ST ' + r.st, 314, y, 8, r.st === 'ALL' ? '#c8a35e' : UI.soft, 'right', FM, 600);
    if (me) uiToken('scores', 330, y - 4, 150);
  });
  if (!(sv.mark >= 0 && sv.sh === sv.markSh)) delete uiTok.scores;
  txt(padMode ? 'D-PAD LEFT / RIGHT: OTHER SHIP' : touchMode ? 'Tap a ship name for the other ship.' : 'LEFT / RIGHT: OTHER SHIP', W / 2, 562, 8, UI.sub, 'center', FM, 500);
  if (stateT > 0.6) {
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 4);
    txt('BACK', 46, 592, 13, '#ffffff', 'left', FD, 600);
    ctx.globalAlpha = 1;
    txt(prompt2('TO GO BACK'), 46, 610, 7, UI.sub, 'left', FM, 500);
  }
}

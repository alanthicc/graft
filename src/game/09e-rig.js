// ---------- rigged sprites (Dec 17, Kagura; issue #15) ----------
// A rig is a banking atlas of pre-rendered hull poses (-30..+30 deg) plus sockets where cloth strips and chains hang.
// Data: RIG_SRC (test build only), made by tools/art/rig_runtime.py from a verified package. Ported from Codex's lab
// slice (laboratory/foundry/slice.js at 57cc6a97) with the same pose pick and chain physics, so the look Pat flew
// carries over. What changed for the game: small runtime textures instead of the 1-2 MB sources, the pixel modes are
// cached per pose instead of reading pixels back every frame, and they land on whole-number screen scales (rule 1).
// No random draws and no gameplay writes: hit boxes, HP, patterns and firing stay the enemy's own.
// An enemy opts in with e.rig = '<name>'. Test keys: K cycles the look (Reference = the old sprite, Classic, Neo
// Arcade, Modern), J switches the hull width 150 / 220, H shows the hit boxes over the art.
const RIG = { mode: 3, size: 150, boxes: false, img: {}, st: new WeakMap(), cv: {} };
const RIG_MODES = ['Reference', 'Classic', 'Neo Arcade', 'Modern'];
const RIG_Q = [0, 32, 12, 0];   // per-channel steps of the pixel modes (as the lab)

function rigImg(name, key) {
  const id = name + '/' + key;
  if (!RIG.img[id]) { const im = new Image(); im.src = RIG_SRC[name].img[key]; RIG.img[id] = im; }
  return RIG.img[id];
}
function rigReady(name) {
  const R = RIG_SRC[name];
  return !!R && Object.keys(R.img).every(k => { const im = rigImg(name, k); return im.complete && im.naturalWidth > 0; });
}
function rigCanvas(id, w, h) {
  let c = RIG.cv[id];
  if (!c || c.width !== w || c.height !== h) { c = document.createElement('canvas'); c.width = w; c.height = h; RIG.cv[id] = c; }
  return c;
}
function rigPosterize(c, q) {
  const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height);
  for (let j = 0; j < d.data.length; j++) if (j % 4 !== 3) d.data[j] = Math.round(d.data[j] / q) * q;
  g.putImageData(d, 0, 0);
  return c;
}
// a texture snapped to a pixel mode's steps, made once
function rigTex(name, key, mode) {
  const im = rigImg(name, key);
  if (!RIG_Q[mode]) return im;
  const id = `t|${name}|${key}|${mode}`;
  if (RIG.cv[id]) return RIG.cv[id];
  const c = rigCanvas(id, im.width, im.height);
  c.getContext('2d').drawImage(im, 0, 0);
  return rigPosterize(c, RIG_Q[mode]);
}
// one hull pose shrunk to the buffer's resolution and snapped, made once per pose, mode and size
function rigHull(name, i, mode, f) {
  const R = RIG_SRC[name].rig, w = R.frame_width, h = R.frame_height, cw = Math.round(w * f), ch = Math.round(h * f);
  const id = `h|${name}|${i}|${mode}|${cw}`;
  if (RIG.cv[id]) return RIG.cv[id];
  const c = rigCanvas(id, cw, ch), g = c.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(rigImg(name, 'atlas'), (i % R.columns) * w, Math.floor(i / R.columns) * h, w, h, 0, 0, cw, ch);
  return RIG_Q[mode] ? rigPosterize(c, RIG_Q[mode]) : c;
}

function rigPose(R, angle) {
  const i = R.angles.reduce((b, a, j) => (Math.abs(a - angle) < Math.abs(R.angles[b] - angle) ? j : b), 0);
  return { i, sockets: R.anchors_normalized[i] };
}
// fixed-step: bank toward the sideways speed, then the cloth (sockets 0, 1) and chains (2, 3) as verlet ropes
function rigStep(e) {
  const R = RIG_SRC[e.rig].rig;
  let s = RIG.st.get(e);
  if (!s) { s = { x: e.x, y: e.y, v: 0, chains: [], bank: 0, hp: e.hp }; RIG.st.set(e, s); }
  const dx = e.x - s.x, dy = e.y - s.y, kick = e.hp < s.hp ? 2 : 0, push = s.v - dx;
  s.bank += 0.16 * (Math.max(-30, Math.min(30, dx * 100)) - s.bank);
  Object.assign(s, { x: e.x, y: e.y, v: dx, hp: e.hp, pose: rigPose(R, s.bank) });
  s.pose.sockets.forEach(([u, v], i) => {
    const x = u * R.frame_width, y = v * R.frame_height, side = i % 2 ? 1 : -1, len = i < 2 ? 17 : 14;
    const p = s.chains[i] ??= Array.from({ length: 9 }, (_, j) => [x, y - j * len, x, y - j * len]);
    p[0] = [x, y, x, y];
    for (let j = 1; j < p.length; j++) {
      const [a, b, px, py] = p[j];
      p[j] = [a + 0.94 * (a - px) + push + side * (i < 2 ? 0.17 : 0.08), b + 0.94 * (b - py) - 0.17 - Math.max(0, dy) * 0.05 + kick, a, b];
    }
    for (let pass = 0; pass < 6; pass++) for (let j = 1; j < p.length; j++) {
      const a = p[j - 1], b = p[j], X = b[0] - a[0], Y = b[1] - a[1], k = (1 - len / (Math.hypot(X, Y) || 1)) * (j === 1 ? 1 : 0.5);
      if (j > 1) { a[0] += X * k; a[1] += Y * k; }
      b[0] -= X * k; b[1] -= Y * k;
    }
  });
}
function rigTick() {
  for (const e of enemies) if (e.rig && RIG_SRC[e.rig] && !e.dead && !e.gone) rigStep(e);
}

// draws the rigged hull in place of the enemy's own sprite; false = not ready or Reference, so the caller draws its own
function rigDraw(e) {
  const R = RIG_SRC[e.rig], s = RIG.st.get(e);
  if (!RIG.mode || !R || !s || !rigReady(e.rig)) return false;
  const rig = R.rig, w = rig.frame_width, mode = RIG.mode, px = !!RIG_Q[mode];
  const d = mode === 1 ? 2 : 1;           // Classic: one buffer pixel = one art pixel = 2 screen pixels; the rest 1:1
  const f = RIG.size / (w * d);           // hull pixels per rig pixel in the buffer
  const bw = Math.ceil(300 * f), bh = Math.ceil(360 * f);
  const buf = rigCanvas('buf', bw, bh), g = buf.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, bw, bh);
  g.imageSmoothingEnabled = !px;
  g.setTransform(f, 0, 0, f, 40 * f, 100 * f);
  s.chains.forEach((p, i) => {
    const cloth = i < 2, im = rigTex(e.rig, cloth ? (i ? 'sash_right' : 'sash_left') : 'link', mode);
    for (let j = 1; j < p.length; j++) {
      const [x, y] = p[j - 1], [a, b] = p[j], len = Math.hypot(a - x, b - y);
      g.save(); g.translate(x, y); g.rotate(Math.atan2(b - y, a - x));
      if (cloth) g.drawImage(im, (j - 1) * im.width / 8, 0, im.width / 8, im.height, 0, -9, len + 1, 18);
      else g.drawImage(im, 0, -4, len + 1, 8);
      g.restore();
    }
    if (!cloth) { const [x, y] = p.at(-1); g.drawImage(rigTex(e.rig, 'bell', mode), x - 7, y - 21, 14, 24); }
  });
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (px) g.drawImage(rigHull(e.rig, s.pose.i, mode, f), Math.round(40 * f), Math.round(100 * f));
  else {
    const k = s.pose.i, h = rig.frame_height;
    g.imageSmoothingQuality = 'high';
    g.drawImage(rigImg(e.rig, 'atlas'), (k % rig.columns) * w, Math.floor(k / rig.columns) * h, w, h, 40 * f, 100 * f, w * f, h * f);
  }
  ctx.save(); ctx.imageSmoothingEnabled = !px;
  ctx.drawImage(buf, Math.round(e.x - 150 * f * d), Math.round(e.y - 216.5 * f * d), bw * d, bh * d);
  ctx.restore();
  return true;
}
// the split shell's cues over the rig: its firing veins, and an arc per half that shrinks with that half's HP
function rigShellCues(e) {
  shellVeins(e);
  for (const q of e.falls || []) { ctx.globalAlpha = Math.min(1, q.life / q.max * 2.5); spr(q.key, Math.round(q.x), Math.round(q.y), 1, 0); }   // plates that come off
  ctx.globalAlpha = 1;
  ctx.save();
  for (const sd of ['L', 'R']) {
    const h = e.halves[sd];
    if (e.brk[sd] || !h || h.dead) continue;
    const hit = h.flashT > 0 || e.flashT > 0, c = sd === 'R' ? 0 : Math.PI, arc = 1.18 * Math.max(0.1, h.hp / h.hp0);
    ctx.strokeStyle = hit ? '#fff' : '#cfab89'; ctx.globalAlpha = hit ? 1 : 0.65; ctx.lineWidth = hit ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(h.x, h.y, 22, c - arc, c + arc); ctx.stroke();
  }
  ctx.restore();
  if (TEST_BUILD && RIG.boxes) rigBoxes(e);
  if (TEST_BUILD && RIG.note && RIG.note.t > 0) {   // a small test-only label under the shell for the K and J keys (no banner, no voice)
    RIG.note.t -= 1 / 60; ctx.save(); ctx.globalAlpha = Math.min(1, RIG.note.t * 2); ctx.fillStyle = '#9fd8ff'; ctx.font = '10px monospace'; ctx.textAlign = 'center';
    ctx.fillText('rig: ' + RIG.note.txt, Math.round(e.x), Math.round(e.y + 70)); ctx.restore();
  }
}
function rigBoxes(e) {
  ctx.save(); ctx.lineWidth = 1; ctx.globalAlpha = 0.9;
  const ring = (o, col) => { ctx.strokeStyle = col; for (const [bx, by, r] of o.boxes || []) { ctx.beginPath(); ctx.arc(o.x + bx, o.y + by, r, 0, TAU); ctx.stroke(); } };
  ring(e, '#6cf');
  for (const sd of ['L', 'R']) { const h = e.halves && e.halves[sd]; if (h && !h.dead) ring(h, '#fd6'); }
  ctx.restore();
}
if (TEST_BUILD && typeof window !== 'undefined') window.addEventListener('keydown', (ev) => {
  if (ev.repeat || !Object.keys(RIG_SRC).length) return;
  if (ev.code === 'KeyK') { RIG.mode = (RIG.mode + 1) % 4; RIG.note = { txt: RIG_MODES[RIG.mode], t: 1.5 }; }
  else if (ev.code === 'KeyJ') { RIG.size = RIG.size === 150 ? 220 : 150; RIG.note = { txt: RIG.size + ' px', t: 1.5 }; }
  else if (ev.code === 'KeyH') RIG.boxes = !RIG.boxes;
});

// ---------- rigged sprites (Dec 17-18, Kagura; issue #15) ----------
// A rig is a banking atlas of pre-rendered hull poses (-30..+30 deg) plus sockets where cloth strips and chains hang.
// Data: RIG_SRC (test build only; empty in the live build), made by tools/art/rig_runtime.py from a verified package:
// per look, an atlas shrunk to the runtime frame (132 x 100 game units for Kagura) and small material textures, all
// snapped offline to shared FAM steps (Classic, Neo) or moved out of the reserved bands (Modern). Ported from Codex's
// lab slice (laboratory/foundry/slice.js at 0634d199): same pose pick, chain forces, constraint passes, hull split and
// cues, so what Codex tuned in the lab is what flies here. Fixed step, no random draws, no gameplay writes: hit boxes,
// HP, patterns and firing stay the enemy's own.
// An enemy opts in with e.rig = '<name>' (the split shell uses the spec's shell block). Test keys: [ cycles the look
// (Reference = the old sprite, Classic at 2x, Neo Arcade, Modern), ] shows hit boxes and firing ports (K and H are
// game keys: release, and scores on the title).
const RIG = { mode: 3, boxes: false, img: {}, st: new WeakMap(), buf: {} };
const RIG_MODES = ['Reference', 'Classic', 'Neo Arcade', 'Modern'];

function rigImg(name, key) {
  const id = name + '/' + key;
  if (!RIG.img[id]) { const im = new Image(); im.src = RIG_SRC[name].img[key]; RIG.img[id] = im; }
  return RIG.img[id];
}
function rigReady(name, mode) {
  return Object.keys(RIG_SRC[name].img).every(k => !k.startsWith('m' + mode + '_') || (rigImg(name, k).complete && rigImg(name, k).naturalWidth > 0));
}
function rigPose(R, angle) {
  const i = R.angles.reduce((b, a, j) => (Math.abs(a - angle) < Math.abs(R.angles[b] - angle) ? j : b), 0);
  return { i, sockets: R.anchors_normalized[i] };
}
// the live hit circles of the shell and its halves, relative to the shell's centre
function rigBoxList(e) {
  const out = [];
  for (const o of [e, e.halves && e.halves.L, e.halves && e.halves.R]) {
    if (!o || o.dead || o.gone) continue;
    for (const [x, y, r] of o.boxes || []) out.push([o.x - e.x + x, o.y - e.y + y, r]);
  }
  return out;
}
// fixed step: bank toward the sideways speed; each material is a 9-node rope with signed acceleration, drag, a hit
// kick, bend correction, links 5+ pushed out of the hit circles, and a final pass that restores exact link lengths
function rigStep(e) {
  const R = RIG_SRC[e.rig].rig, spec = R.spec;
  let s = RIG.st.get(e);
  if (!s) { s = { x: e.x, y: e.y, vx: 0, vy: 0, chains: [], bank: 0, hp: e.hp }; RIG.st.set(e, s); }
  const dx = e.x - s.x, dy = e.y - s.y, ax = s.vx - dx, ay = s.vy - dy, hit = e.hp < s.hp;
  s.bank += 0.16 * (Math.max(-30, Math.min(30, dx * 100)) - s.bank);
  Object.assign(s, { x: e.x, y: e.y, vx: dx, vy: dy, hp: e.hp, pose: rigPose(R, s.bank) });
  const boxes = rigBoxList(e), [w, h] = spec.runtime;
  spec.materials.forEach(({ index, side, length, width, pendant }, i) => {
    const [u, v] = s.pose.sockets[index], x = (u - R.pivot[0]) * w, y = (v - R.pivot[1]) * h;
    const pts = s.chains[i] ??= Array.from({ length: 9 }, (_, j) => [x + side * j * 3, y - j * length, x + side * j * 3, y - j * length]);
    pts[0] = [x, y, x, y];
    for (let j = 1; j < pts.length; j++) {
      const [a, b, px, py] = pts[j], weight = j / 8, drag = pendant ? 0.92 : 0.87;
      const fx = ax * 0.36 - dx * 0.1 + side * (pendant ? 0.04 : 0.16) + (hit ? side * weight * 1.7 : 0);
      const fy = ay * 0.38 - dy * 0.12 - 0.32 + (hit ? weight * 1.5 : 0);
      pts[j] = [a + drag * (a - px) + fx, b + drag * (b - py) + fy, a, b];
    }
    for (let pass = 0; pass < 18; pass++) for (let j = 1; j < pts.length; j++) {
      const a = pts[j - 1], b = pts[j], X = b[0] - a[0], Y = b[1] - a[1];
      const f = (1 - length / (Math.hypot(X, Y) || 1)) * (j === 1 ? 1 : 0.5);
      if (j > 1) { a[0] += X * f; a[1] += Y * f; }
      b[0] -= X * f; b[1] -= Y * f;
      if (j > 1 && pass < 5) { const p = pts[j - 2]; b[0] += 0.06 * (2 * a[0] - p[0] - b[0]); b[1] += 0.06 * (2 * a[1] - p[1] - b[1]); }
      if (j >= 5) for (const [cx, cy, r] of boxes) {
        const U = b[0] - cx, V = b[1] - cy, d = Math.hypot(U, V), lim = r + width / 2;
        if (d < lim) { b[0] = cx + U * lim / (d || 1); b[1] = cy + V * lim / (d || 1); }
      }
    }
    for (let j = 1; j < pts.length; j++) {   // finish from the socket outward with exact link lengths
      const a = pts[j - 1], b = pts[j], an = Math.atan2(b[1] - a[1], b[0] - a[0]);
      b[0] = a[0] + length * Math.cos(an); b[1] = a[1] + length * Math.sin(an);
    }
  });
}
function rigTick() {
  for (const e of enemies) if (e.rig && RIG_SRC[e.rig] && !e.dead && !e.gone) rigStep(e);
}
function rigMaterial(g, pts, m, tex) {
  const im = tex(m.texture), w = m.width;
  for (let j = 1; j < pts.length; j++) {
    const [x, y] = pts[j - 1], [a, b] = pts[j], an = Math.atan2(b - y, a - x), len = Math.hypot(a - x, b - y);
    g.save(); g.translate(x, y); g.rotate(an);
    if (m.pendant) {
      g.drawImage(im, -0.5, -w / 2, len + 1, w);
      if (j === pts.length - 1) { g.translate(len, 0); g.rotate(-Math.PI / 2); g.drawImage(tex(m.pendant), -4.5, -1, 9, 14); }
    } else {   // overlap each seam by the projected turn of its outer edge, so the cloth reads as one strip
      const nb = pts[j + 1] || [2 * a - x, 2 * b - y], turn = Math.atan2(nb[1] - b, nb[0] - a) - an, seam = 0.8 + Math.abs(Math.sin(turn / 2)) * w * 0.5;
      g.drawImage(im, (j - 1) * im.width / 8, 0, im.width / 8, im.height, -0.6, -w / 2, len + 0.6 + seam, w);
    }
    g.restore();
  }
}
// firing origins in shell art units: spiral, ring, the two darts (riding the slide), then the four bared orbs
function rigPorts(e) {
  const { spiral, ring, dart } = RIG_SRC[e.rig].rig.spec.shell.ports, gap = shellGap(e);
  const ports = [spiral, ring, [dart[0][0] - gap, dart[0][1]], [dart[1][0] + gap, dart[1][1]], ...SHELL_ORBS.L, ...SHELL_ORBS.R];
  return ports.map(([u, v]) => bioAt(e, 'bio_r5', u, v));
}

// draws the rigged hull in place of the shell's own sprite; false = Reference or not loaded, so the caller draws its own
function rigDraw(e) {
  const R = RIG_SRC[e.rig], s = RIG.st.get(e), mode = RIG.mode;
  if (!mode || !R || !s || !rigReady(e.rig, mode)) return false;
  const rig = R.rig, spec = rig.spec, scale = mode === 1 ? 2 : 1, k = s.pose.i;   // Classic: one buffer pixel = 2 game units
  const tex = (key) => rigImg(e.rig, 'm' + mode + '_' + key);
  const cv = RIG.buf[scale] ??= Object.assign(document.createElement('canvas'), { width: 240 / scale, height: 240 / scale });
  const g = cv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  g.save(); g.scale(1 / scale, 1 / scale); g.translate(120, 120);
  g.imageSmoothingEnabled = mode === 3;
  spec.materials.forEach((m, i) => rigMaterial(g, s.chains[i], m, tex));
  g.restore();
  const [w, h] = spec.runtime.map(n => n / scale), cut = spec.shell.split / scale;
  const ox = cv.width / 2 - w / 2, oy = cv.height / 2 - h / 2, gap = Math.round(shellGap(e) / scale);
  const sx = k % rig.columns * w, sy = Math.floor(k / rig.columns) * h, atlas = tex('atlas');
  g.imageSmoothingEnabled = false;
  for (const side of [-1, 1]) {   // the shoulders slide on recessed rails; a shot-off side is gone; never stretch hull pixels
    if (e.brk[side < 0 ? 'L' : 'R']) continue;
    const edge = side < 0 ? cut : w - cut;
    if (gap) {
      const left = ox + edge + (side < 0 ? -gap : 0);
      for (const off of [-16, 0]) {
        const top = oy + h / 2 + off / scale;
        g.fillStyle = '#1e2229'; g.fillRect(left - 2, top, gap + 4, 8 / scale);
        g.fillStyle = '#886f65'; g.fillRect(left - 2, top + 2 / scale, gap + 4, 2 / scale);
      }
    }
    const start = side < 0 ? 0 : w - cut;
    g.drawImage(atlas, sx + start, sy, cut, h, ox + start + side * gap, oy, cut, h);
  }
  g.drawImage(atlas, sx + cut, sy, w - 2 * cut, h, ox + cut, oy, w - 2 * cut, h);
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(cv, Math.round(e.x) - 120, Math.round(e.y) - 120, 240, 240);
  ctx.restore();
  return true;
}
// the split shell's cues over the rig: firing veins, loose plates, port lights, and an arc per half that shrinks with
// that half's HP
function rigShellCues(e) {
  shellVeins(e);
  for (const q of e.falls || []) { ctx.globalAlpha = Math.min(1, q.life / q.max * 2.5); spr(q.key, Math.round(q.x), Math.round(q.y), 1, 0); }
  ctx.globalAlpha = 1;
  ctx.save();
  const ports = rigPorts(e);
  for (const [i, [x, y]] of ports.entries()) {
    if (i === 1 && (e.tt < 0.3 || (e.tt - 0.3) % 2.6 < 1.9)) continue;   // the ring port shows only around its volley
    if (i >= 4 && !e.brk[i < 6 ? 'L' : 'R'] && !e.op) continue;          // orbs show when bared or opening
    if ((i === 2 && e.brk.L) || (i === 3 && e.brk.R)) continue;
    ctx.fillStyle = '#251c20'; ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6);
    ctx.fillStyle = i === 0 && e.op > 0.5 ? '#f29a2a' : '#c4b27c'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
  }
  for (const sd of ['L', 'R']) {
    const hf = e.halves[sd];
    if (!hf || hf.dead || hf.gone || e.brk[sd]) continue;
    const hit = hf.flashT > 0 || e.flashT > 0, arc = 1.18 * Math.max(0.1, hf.hp / hf.hp0), c = sd === 'R' ? 0 : Math.PI;
    ctx.globalAlpha = hit ? 0.62 : 0.46; ctx.strokeStyle = hit ? '#fff' : '#cfab89'; ctx.lineWidth = hit ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(hf.x, hf.y, hf.boxes[0][2], c - arc, c + arc); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (TEST_BUILD && RIG.boxes) {
    ctx.lineWidth = 1; ctx.strokeStyle = '#81ff96';
    for (const [x, y, r] of rigBoxList(e)) { ctx.beginPath(); ctx.arc(e.x + x, e.y + y, r, 0, TAU); ctx.stroke(); }
    ctx.strokeStyle = '#fff'; for (const [x, y] of ports) ctx.strokeRect(x - 4, y - 4, 8, 8);
  }
  if (TEST_BUILD && RIG.note && RIG.note.t > 0) {   // a small test-only label under the shell for the [ and ] keys (no banner, no voice)
    RIG.note.t -= 1 / 60; ctx.globalAlpha = Math.min(1, RIG.note.t * 2); ctx.fillStyle = '#9fd8ff'; ctx.font = '10px monospace'; ctx.textAlign = 'center';
    ctx.fillText('rig: ' + RIG.note.txt, Math.round(e.x), Math.round(e.y + 70));
  }
  ctx.restore();
}
if (TEST_BUILD && typeof window !== 'undefined') window.addEventListener('keydown', (ev) => {
  if (ev.repeat || !Object.keys(RIG_SRC).length) return;
  if (ev.code === 'BracketLeft') { RIG.mode = (RIG.mode + 1) % 4; RIG.note = { txt: RIG_MODES[RIG.mode], t: 1.5 }; }
  else if (ev.code === 'BracketRight') { RIG.boxes = !RIG.boxes; RIG.note = { txt: RIG.boxes ? 'boxes + ports' : 'overlay off', t: 1.5 }; }
});

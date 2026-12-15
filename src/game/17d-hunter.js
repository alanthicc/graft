// ---------- the hunter ship's banks, sash tails, trinket chain and corkscrew roll (bio Stage 2) ----------
// Dec 12 (Pat: "Banking animations. Sash fluttering in flight", "a chain of little pixel trinkets hanging lopsided around
// the waist above the sash", "bank a little deeper", "What about the corkscrew at the level end?"; "Yes"): Blender bank
// frames for every Focus pose (-45..45 in 15s, tools/art/blender/hunter), a full roll every 15 degrees for the victory
// corkscrew, the two singed sash tails as their own sprites whose rows slide sideways (trail the motion, ripple, one
// swing on a stop), and a little chain of bronze links with charms hung between the hips on a verlet rope.
const HV = { t0: 0, x0: 0, vx0: 0, lag: 0, lv: 0, ch: null, cq: null, cc: null };
const HV_BR = ['#84623a', '#5c4428'], HV_DK = '#2e2216';
const HV_CHARM = {   // tiny charms: [dx, dy, colour] from the hook (bone, dull bronze, wine; no gold: gold is pickups)
  tooth: [[0, 0, '#ece4d0'], [1, 0, '#ece4d0'], [0, 1, '#ece4d0'], [1, 1, '#bcae90'], [0, 2, '#c8bca0'], [1, 2, '#968a70'], [0, 3, '#968a70']],
  ring: [[-1, 0, '#967040'], [0, 0, '#b08854'], [1, 0, '#967040'], [-1, 1, '#765630'], [1, 1, '#765630'], [-1, 2, '#563e22'], [0, 2, '#563e22'], [1, 2, '#563e22']],
  bead: [[0, 0, '#c85664'], [1, 0, '#96283a'], [0, 1, '#96283a'], [1, 1, '#601624']],
  pod: [[0, 0, '#e2dac4'], [-1, 1, '#e2dac4'], [0, 1, '#96283a'], [1, 1, '#c8bca0'], [-1, 2, '#c8bca0'], [0, 2, '#781e2e'], [1, 2, '#aa9e82'], [0, 3, '#968a70']],
};
const HV_CH = [[4, 'bead', 2], [6, 'tooth', 4], [8, 'ring', 3], [10, 'pod', 6], [12, 'bead', 3]], HV_N = 15;
function hvChainInit(A, B) {
  HV.ch = []; for (let i = 0; i < HV_N; i++) { const u = i / (HV_N - 1); HV.ch.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u + 4 * Math.sin(Math.PI * u)]); }
  HV.cq = HV.ch.map(q => q.slice()); HV.len = 1.45 * Math.hypot(B[0] - A[0], B[1] - A[1]) / (HV_N - 1);
  HV.cc = HV_CH.map(([i, , l]) => [[HV.ch[i][0], HV.ch[i][1] + l], [HV.ch[i][0], HV.ch[i][1] + l]]);
}
// the chain lives in the ship's own frame (offsets from the pivot); its sideways acceleration swings it
function hvChainStep(A, B, ax, dt) {
  if (!HV.ch || Math.hypot(HV.ch[0][0] - A[0], HV.ch[0][1] - A[1]) > 12) hvChainInit(A, B);
  const gx = -0.35 * ax, gy = 60, d2 = dt * dt;
  for (let i = 0; i < HV_N; i++) { const p = HV.ch[i], q = HV.cq[i], vx = (p[0] - q[0]) * 0.96, vy = (p[1] - q[1]) * 0.96; q[0] = p[0]; q[1] = p[1]; p[0] += vx + gx * d2; p[1] += vy + gy * d2; }
  for (let it = 0; it < 12; it++) {
    HV.ch[0][0] = A[0]; HV.ch[0][1] = A[1]; HV.ch[HV_N - 1][0] = B[0]; HV.ch[HV_N - 1][1] = B[1];
    for (let i = 0; i < HV_N - 1; i++) {
      const a = HV.ch[i], b = HV.ch[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) + 1e-6, k = (L - HV.len) / L * 0.5;
      if (i > 0) { a[0] += dx * k; a[1] += dy * k; }
      if (i + 1 < HV_N - 1) { b[0] -= dx * k; b[1] -= dy * k; }
    }
  }
  HV.ch[0][0] = A[0]; HV.ch[0][1] = A[1]; HV.ch[HV_N - 1][0] = B[0]; HV.ch[HV_N - 1][1] = B[1];
  HV_CH.forEach(([i, , l], j) => {
    const c = HV.cc[j], p = c[0], q = c[1], vx = (p[0] - q[0]) * 0.93, vy = (p[1] - q[1]) * 0.93; q[0] = p[0]; q[1] = p[1];
    p[0] += vx + gx * d2; p[1] += vy + gy * d2;
    const h = HV.ch[i], dx = p[0] - h[0], dy = p[1] - h[1], L = Math.hypot(dx, dy) + 1e-6; p[0] = h[0] + dx / L * l; p[1] = h[1] + dy / L * l;
  });
}
function hvLine(X, Y, x0, y0, x1, y1, col, alt, dy) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let j = 0; j <= n; j++) { ctx.fillStyle = alt ? HV_BR[(HV.k++) % 2] : col; ctx.fillRect(X + Math.round(x0 + (x1 - x0) * j / n), Y + Math.round(y0 + (y1 - y0) * j / n) + (dy || 0), 1, 1); }
}
function hvChainDraw(X, Y) {
  const P = HV.ch.map(q => [Math.round(q[0]), Math.round(q[1])]);
  for (let i = 0; i < HV_N - 1; i++) hvLine(X, Y, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], HV_DK, false, 1);
  HV.k = 0; for (let i = 0; i < HV_N - 1; i++) hvLine(X, Y, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], null, true);
  HV_CH.forEach(([i, nm], j) => {
    const [x0, y0] = P[i], x1 = Math.round(HV.cc[j][0][0]), y1 = Math.round(HV.cc[j][0][1]), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    ctx.fillStyle = HV_BR[1]; for (let k = 1; k < n; k++) ctx.fillRect(X + Math.round(x0 + (x1 - x0) * k / n), Y + Math.round(y0 + (y1 - y0) * k / n), 1, 1);
    for (const [dx, dy, c] of HV_CHARM[nm]) { ctx.fillStyle = c; ctx.fillRect(X + x1 + dx, Y + y1 + dy, 1, 1); }
  });
}
// one sash tail: its rows slide sideways, more toward the frayed end (trail + ripple).
// Dec 13 (Pat: "wondering if we should exaggerate their length... having them trail might be a cool effect"): the
// cloth is spliced longer. Rows 0..HV_CUT-1 are the sprite's own; then HV_EXT rows of the same cloth (each a body row
// of the sprite, cycled, its opaque span resampled to a width that narrows toward the end, nearest pixels only);
// then the sprite's own frayed end. The slide grows with the length, so the long tail trails and ripples further.
let HV_EXT = 40;   // Dec 13 6:53 PM Pat picked the 2x sash
const HV_CUT = 33, HV_BODY = [24, 33], HV_SPAN = {};
function hvSpans(k, s) {
  if (HV_SPAN[k] !== undefined) return HV_SPAN[k];
  try {
    const c = document.createElement('canvas'); c.width = s.w; c.height = s.h; const g = c.getContext('2d'); g.drawImage(s.im, 0, 0);
    const d = g.getImageData(0, 0, s.w, s.h).data, sp = [];
    for (let r = 0; r < s.h; r++) { let a = -1, b = -1; for (let x = 0; x < s.w; x++) if (d[(r * s.w + x) * 4 + 3] > 128) { if (a < 0) a = x; b = x; } sp.push([a, b]); }
    return (HV_SPAN[k] = sp);
  } catch (e) { return (HV_SPAN[k] = null); }
}
function hvTail(k, X, Y, root, off, ph, flat) {
  const s = SPR[k]; if (!s || !artOk(k)) return;
  const im = s.im, w = s.w, h = s.h, left = X + root[0] + off[0], top = Math.round(Y + root[1] + off[1]);
  const sp = HV_EXT > 0 ? hvSpans(k, s) : null, E = sp ? HV_EXT : 0, H = h + E, gain = 1 + 0.9 * E / h;
  const slide = flat ? () => 0 : (R) => { const u = R / (H - 1); return HV.lag * gain * Math.pow(u, 1.5) + (0.6 + 1.6 * gain * u) * u * Math.sin(t * TAU * 2.6 - 5.5 * u * gain + ph); };
  const cut = E ? HV_CUT : h;
  for (let r = 0; r < cut; r++) ctx.drawImage(im, 0, r, w, 1, Math.round(left + slide(r)), top + r, w, 1);
  if (!E) return;
  // the spliced cloth: centre carries on from the cut row with the sprite's own drift, damped toward straight down
  const [a0, b0] = sp[HV_CUT - 1], [a1, b1] = sp[HV_BODY[0]], c0 = (a0 + b0) / 2, drift = ((a0 + b0) - (a1 + b1)) / 2 / (HV_CUT - 1 - HV_BODY[0]), w0 = b0 - a0 + 1;
  const [ea, eb] = sp[HV_CUT], we = Math.max(2, eb - ea + 1), n = HV_BODY[1] - HV_BODY[0];
  for (let j = 0; j < E; j++) {
    const u = j / E, q = (j >> 1) % (2 * n - 2), sr = HV_BODY[0] + (q < n ? q : 2 * n - 2 - q), [sa, sb] = sp[sr]; if (sa < 0) continue;
    const ww = Math.max(we, Math.round(w0 + (we - w0) * u)), sw = sb - sa + 1;
    const cx = c0 + drift * j * (1 - 0.5 * u), x0 = Math.round(left + cx - ww / 2 + 0.5 + slide(HV_CUT + j)), y = top + HV_CUT + j;
    for (let i = 0; i < ww; i++) {
      // ragged: now and then an edge pixel is missing, more toward the singed end
      if ((i === 0 || i === ww - 1) && ((j * 13 + i * 7 + (k === 'hv_tl' ? 0 : 5)) % 11) < 3 * u) continue;
      ctx.drawImage(im, sa + Math.min(sw - 1, Math.floor(i * sw / ww)), sr, 1, 1, x0 + i, y, 1, 1);
    }
  }
  // the sprite's own frayed end, after the splice; it keeps the narrowed centre line
  const ce = c0 + drift * E * 0.5, sh = Math.round(ce - (ea + eb) / 2);
  for (let r = HV_CUT; r < h; r++) ctx.drawImage(im, 0, r, w, 1, Math.round(left + sh + slide(E + r)), top + E + r, w, 1);
}
// Dec 14 (Pat: "Go. Lets see it"; plan agreed with Claude on issue #6): sash physics. Each tail is a verlet rope
// (7 points, 6 segments) pinned at its waist root, length constraint solved 3 times per substep, drag plus a
// down-screen pull (gravity and the airflow of flight), sideways force from the ship's acceleration and steady
// speed so the tails stream away from the motion, a bank impulse at the pin, and a tangential push from the
// victory corkscrew's spin so the same sim swirls them round. The painted tail (2x splice and all) is baked
// flat once, cut into 6 slices along its length, and each slice pre-made at 15-degree steps (nearest pixels,
// rotsprite style) with a 3-row overlap; drawing picks the nearest step for each rope segment. The rope only
// moves the pieces: the pixels Pat likes stay the same, nothing rotates freely, no seams.
const HV_SASH = {}, HV_SEG = 6;
function hvSashBake(k) {
  const st = HV_SASH[k] || (HV_SASH[k] = {});
  if (st.bake !== undefined) return st.bake;
  const s = SPR[k]; if (!s || !artOk(k)) return (st.bake = null);
  const off = HV_TAIL[k === 'hv_tl' ? 'l' : 'r'], H = s.h + (hvSpans(k, s) ? HV_EXT : 0), w = s.w;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = H;
  const keep = ctx; ctx = cv.getContext('2d');
  try { hvTail(k, -off[0], -off[1], [0, 0], off, 0, true); } finally { ctx = keep; }
  let img; try { img = cv.getContext('2d').getImageData(0, 0, w, H); } catch (e) { return (st.bake = null); }
  // Dec 14 (Pat): sash reads very brown from the waist, greyer in source — gradient tune in the bake:
  // desaturate toward grey at the root, fading out by 65% of the length, so browning only starts toward the tips
  for (let y = 0; y < H; y++) {
    const u = y / Math.max(1, H - 1), gm = 0.65 * Math.max(0, 1 - u / 0.65);
    if (gm <= 0) break;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (img.data[i + 3] < 8) continue;
      const lum = 0.299 * img.data[i] + 0.587 * img.data[i + 1] + 0.114 * img.data[i + 2];
      img.data[i] += (lum - img.data[i]) * gm; img.data[i + 1] += (lum - img.data[i + 1]) * gm; img.data[i + 2] += (lum - img.data[i + 2]) * gm;
    }
  }
  const seg = H / HV_SEG, slices = [];
  for (let i = 0; i < HV_SEG; i++) {
    const y0 = Math.floor(i * seg), y1 = Math.min(H, Math.ceil((i + 1) * seg) + (i < HV_SEG - 1 ? 3 : 0)), cx = w / 2;
    const variants = {};
    for (let a = -75; a <= 75; a += 15) {
      const th = a * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
      let mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9;
      for (const [px, py] of [[0, y0], [w, y0], [0, y1], [w, y1]]) {
        const dx = px - cx, dy = py - y0, rx = dx * c + dy * sn, ry = -dx * sn + dy * c;
        mnx = Math.min(mnx, rx); mxx = Math.max(mxx, rx); mny = Math.min(mny, ry); mxy = Math.max(mxy, ry);
      }
      const vw = Math.ceil(mxx - mnx) + 1, vh = Math.ceil(mxy - mny) + 1;
      const vc = document.createElement('canvas'); vc.width = vw; vc.height = vh;
      const vg = vc.getContext('2d'), out = vg.createImageData(vw, vh);
      for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) {
        const rx = x + mnx, ry = y + mny;
        const sx = Math.round(cx + rx * c - ry * sn), sy = Math.round(y0 + rx * sn + ry * c);
        if (sx < 0 || sx >= w || sy < y0 || sy >= y1) continue;
        const si = (sy * w + sx) * 4, di = (y * vw + x) * 4;
        if (img.data[si + 3] < 8) continue;
        out.data[di] = img.data[si]; out.data[di + 1] = img.data[si + 1]; out.data[di + 2] = img.data[si + 2]; out.data[di + 3] = img.data[si + 3];
      }
      vg.putImageData(out, 0, 0);
      variants[a] = { cv: vc, ax: -mnx, ay: -mny };
    }
    slices.push(variants);
  }
  return (st.bake = { w, H, seg, slices });
}
function hvSash(k, X, Y, root, off, ph, vx, ax, bankImp, spin, dt) {
  const bake = hvSashBake(k); if (!bake) { hvTail(k, X, Y, root, off, ph); return; }
  const st = HV_SASH[k], pin = [root[0] + off[0] + bake.w / 2, root[1] + off[1]];
  if (!st.p || Math.hypot(st.p[0][0] - pin[0], st.p[0][1] - pin[1]) > 14) {
    st.p = []; for (let i = 0; i <= HV_SEG; i++) st.p.push([pin[0], pin[1] + i * bake.seg]);
    st.q = st.p.map(q => q.slice());
  }
  if (dt > 0) for (let sub = 0; sub < 2; sub++) {
    const h = dt / 2, damp = Math.exp(-2.4 * h), sp = clamp(spin, -7, 7);
    for (let i = 1; i <= HV_SEG; i++) {
      const u = i / HV_SEG, p = st.p[i], q = st.q[i];
      const gx = clamp(-ax * 0.18, -320, 320) - vx * 0.45 - clamp(bankImp, -3, 3) * 60 * u
        + sp * 40 * u + Math.sin(t * TAU * 2.6 - 5.5 * u + ph) * 55 * u;
      const gy = 300 * (1 - 0.4 * Math.min(1, Math.abs(sp) / 5));
      const nx = p[0] + (p[0] - q[0]) * damp + gx * h * h, ny = p[1] + (p[1] - q[1]) * damp + gy * h * h;
      q[0] = p[0]; q[1] = p[1]; p[0] = nx; p[1] = ny;
    }
    for (let it = 0; it < 3; it++) {
      st.p[0][0] = pin[0]; st.p[0][1] = pin[1];
      for (let i = 0; i < HV_SEG; i++) {
        const a = st.p[i], b = st.p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1];
        const L = Math.hypot(dx, dy) + 1e-6, kk = (L - bake.seg) / L;
        if (i === 0) { b[0] -= dx * kk; b[1] -= dy * kk; }
        else { a[0] += dx * kk * 0.5; a[1] += dy * kk * 0.5; b[0] -= dx * kk * 0.5; b[1] -= dy * kk * 0.5; }
      }
    }
    st.p[0][0] = pin[0]; st.p[0][1] = pin[1];
  }
  for (let i = HV_SEG - 1; i >= 0; i--) {
    const a = st.p[i], b = st.p[i + 1];
    const step = clamp(Math.round(Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI / 15) * 15, -75, 75);
    const v = bake.slices[i][step];
    ctx.drawImage(v.cv, Math.round(X + a[0] - v.ax), Math.round(Y + a[1] - v.ay));
  }
}
// Dec 15 (Pat: membrane A green sac; Muse + Claude agreed on issue #6): the graft display, first test-stage
// version. A physical sac, not an energy shield: the hull frame's own silhouette grown outward by the plate
// count (5 fill bands, hard wingtip cap), translucent green film with a darker rim, ship-space mottling so
// the texture never swims, 5 vein trunks from the heart, a broken wet streak top-left. Energy language is
// reserved for Overgrowth Ready (cyan rim inside the cap + the existing aura/motes + heartbeat vein flare)
// and a dim quarter-second ripple when a plate lands. Tearing is procedural: a crack cuts a stepped wedge
// from the rim toward the crack point with a puncture and a paler regrowth ring, closing over a few seconds.
// Everything is cached per bank frame + band + ready + tear state, built lazily from the current art: no new
// PNGs, nothing per frame but one drawImage. Membrane behind the hull, sash tails after it, bullets on top.
const HV_MEM = { cache: {}, torn: {}, tornN: 0, capX: {}, prevN: 0, prevSlots: null, tears: [], pulseT: -9, fill: 0, born: {} };
const HV_MEM_COL = ['#174d31', '#2e9e5b', '#63e08a'];   // Dec 15 v5: brighter green film (Pat: cyan or bright green; cyan stays Ready-only)
function hvMemDilate(src, r, w, h) {
  let cur = document.createElement('canvas'); cur.width = w; cur.height = h;
  cur.getContext('2d').drawImage(src, 0, 0);
  for (let i = 0; i < r; i++) {
    const nxt = document.createElement('canvas'); nxt.width = w; nxt.height = h;
    const g = nxt.getContext('2d');
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) g.drawImage(cur, dx, dy);
    cur = nxt;
  }
  return cur;
}
function hvMemBuild(key, band, ready) {
  const s = SPR[key], d = ART_DIM[key]; if (!s || !d) return null;
  const w = s.w, h = s.h, grow = [0, 2, 4, 6, 8][band];
  if (!grow) return null;
  const sacR = ready ? Math.max(1, grow - 2) : grow;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  if (ready) {   // cyan rim inside the hard cap: faint outer line, bright line, sac shrunk to fit
    const faint = tintOf(s.im, '#2fb0e0'), rim = tintOf(s.im, '#5fdcff');
    if (faint) { g.globalAlpha = 0.22; g.drawImage(hvMemDilate(faint, grow, w, h), 0, 0); }
    if (rim) { g.globalAlpha = 0.85; g.drawImage(hvMemDilate(rim, grow - 1, w, h), 0, 0); }
    g.globalAlpha = 1;
  }
  const layers = [[HV_MEM_COL[0], sacR, 0.52], [HV_MEM_COL[1], Math.max(0, sacR - 1), 0.36], [HV_MEM_COL[2], Math.max(0, sacR - 3), 0.14]];
  for (const [col, r, a] of layers) {
    const tint = tintOf(s.im, col); if (!tint) continue;
    g.globalAlpha = a; g.drawImage(hvMemDilate(tint, r, w, h), 0, 0);
  }
  g.globalAlpha = 1;
  // detail clipped to the sac: ship-space mottling (fixed seed, anchored to the ship, never stretches),
  // vein trunks from the heart, broken wet streak top-left
  const det = document.createElement('canvas'); det.width = w; det.height = h;
  const dg = det.getContext('2d'), hx = w / 2 + (d.px || 0), hy = h / 2 + (d.py || 0);
  for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) {
    const n = ((x * 73856093) ^ (y * 19349663)) >>> 0;
    if (n % 5 === 0) { dg.globalAlpha = 0.16; dg.fillStyle = n % 10 === 0 ? HV_MEM_COL[2] : HV_MEM_COL[0]; dg.fillRect(x, y, 2, 2); }
  }
  dg.globalAlpha = 0.55; dg.fillStyle = HV_MEM_COL[0];
  for (const [ex, ey, fx, fy] of [[-44, 16, -26, 4], [-32, 40, -16, 22], [0, 50, 0, 26], [32, 40, 16, 22], [44, 16, 26, 4]]) {
    const steps = Math.max(Math.abs(ex), Math.abs(ey));
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, bend = Math.sin(u * Math.PI) * 3;
      dg.fillRect(Math.round(hx + ex * u + bend * Math.sign(ex || 1) * 0.3), Math.round(hy + ey * u), i % 3 ? 1 : 2, 1);
    }
    const fs = Math.max(Math.abs(fx), Math.abs(fy));
    for (let i = 0; i <= fs; i++) { const u = i / fs; dg.fillRect(Math.round(hx + ex * 0.55 + fx * u * 0.5), Math.round(hy + ey * 0.55 + fy * u * 0.5), 1, 1); }
  }
  dg.globalAlpha = 0.5; dg.fillStyle = '#bfe8c8';
  for (const [sx, sy, len] of [[-40, -16, 9], [-34, -22, 6], [-28, -12, 5]]) for (let i = 0; i < len; i++) if (i % 3 !== 2) dg.fillRect(Math.round(hx + sx + i), Math.round(hy + sy + i * 0.4), 1, 1);
  dg.globalAlpha = 1; dg.globalCompositeOperation = 'destination-in';
  const maskTint = tintOf(s.im, '#ffffff');
  if (maskTint) dg.drawImage(hvMemDilate(maskTint, Math.max(0, sacR - 1), w, h), 0, 0);
  g.drawImage(det, 0, 0);
  // hard wingtip cap (Claude, issue #6): the sac may fill the concave space under the wings but never
  // widens the ship — clip everything outside the hull frame's own opaque x-range
  try {
    let cap = HV_MEM.capX[key];
    if (!cap) {
      const src = document.createElement('canvas'); src.width = w; src.height = h;
      const sg = src.getContext('2d'); sg.drawImage(s.im, 0, 0);
      const px = sg.getImageData(0, 0, w, h).data;
      let mn = w, mx = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 128) { if (x < mn) mn = x; if (x > mx) mx = x; }
      cap = HV_MEM.capX[key] = [mn, mx];
    }
    const minX = cap[0], maxX = cap[1];
    if (maxX >= 0) {
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
      g.fillRect(0, 0, minX, h); g.fillRect(maxX + 1, 0, w - maxX - 1, h);
      g.globalCompositeOperation = 'source-over';
    }
  } catch (e) { /* cap is cosmetic; the sac still draws */ }
  return cv;
}
// Dec 15 (Claude review): tears are cut into a copy of the cached base sac, so a crack costs one drawImage
// and a few fills instead of a full rebuild, and the base cache never has to be thrown away mid-fight
function hvMemTear(base, key, band) {
  const d = ART_DIM[key], w = base.width, h = base.height, grow = [0, 2, 4, 6, 8][band];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.drawImage(base, 0, 0);
  const hx = w / 2 + (d.px || 0), hy = h / 2 + (d.py || 0);
  // tearing: stepped wedge from the rim toward the crack point + puncture with paler regrowth ring
  for (const tr of HV_MEM.tears) {
    const age = t - tr.t0, close = clamp(age / 4, 0, 1);
    if (close >= 1) continue;
    const depth = (16 + grow) * (1 - close * 0.75), half = 0.16 * (1 - close * 0.5);
    const rx = hx + Math.cos(tr.a) * 52, ry = hy + Math.sin(tr.a) * 52;
    const ix = hx + Math.cos(tr.a) * Math.max(6, 52 - depth), iy = hy + Math.sin(tr.a) * Math.max(6, 52 - depth);
    // only tear where the sac actually is — a crack toward a gap must not leave a floating ring
    let sacHere = 0;
    try { sacHere = g.getImageData(clamp(Math.round(ix), 0, w - 1), clamp(Math.round(iy), 0, h - 1), 1, 1).data[3]; } catch (e) { sacHere = 255; }
    if (sacHere < 24) continue;
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    for (let i = 0; i <= 10; i++) {
      const u = i / 10, cx = rx + (ix - rx) * u, cy = ry + (iy - ry) * u, hw = Math.max(0.5, Math.tan(half) * depth * (1 - u) + (i % 2 ? 1 : 0));
      const pxn = -Math.sin(tr.a), pyn = Math.cos(tr.a);
      g.beginPath();
      g.moveTo(cx - pxn * hw, cy - pyn * hw); g.lineTo(cx + pxn * hw, cy + pyn * hw);
      g.lineTo(cx + pxn * hw + Math.cos(tr.a) * 3, cy + pyn * hw + Math.sin(tr.a) * 3);
      g.lineTo(cx - pxn * hw + Math.cos(tr.a) * 3, cy - pyn * hw + Math.sin(tr.a) * 3);
      g.closePath(); g.fill();
    }
    const pr = 3.5 * (1 - close * 0.7);
    g.beginPath(); g.arc(ix, iy, pr, 0, TAU); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 0.75; g.strokeStyle = '#bfe8c8'; g.lineWidth = 1;
    g.beginPath(); g.arc(ix, iy, pr + 1, 0, TAU); g.stroke(); g.globalAlpha = 1;
  }
  return cv;
}
function hvMembrane(p, X, Y, key) {
  if (!bioLook || state === 'title') return;
  const n = graftCount();
  // plate events by diffing slots: a small drop is a crack (tear there), a big drop is a release (no tear),
  // a rise is a graft landing (dim ripple)
  const slots = [];
  for (let ri = 0; ri < 3; ri++) for (let si = 0; si < RING_N[ri]; si++) if (rings[ri][si]) slots.push(ri * 100 + si);
  if (HV_MEM.prevSlots && state === 'play') {
    const drop = HV_MEM.prevN - n;
    if (n > HV_MEM.prevN) { HV_MEM.pulseT = t; for (const id of slots) if (!HV_MEM.prevSlots.includes(id)) HV_MEM.born[id] = t; }
    if (drop >= 1 && drop <= 5) {
      for (const id of HV_MEM.prevSlots) {
        if (slots.includes(id) || HV_MEM.tears.length >= 3) continue;
        const [sx, sy] = slotPos(Math.floor(id / 100), id % 100);
        HV_MEM.tears.push({ a: Math.atan2(sy - p.y, sx - p.x), t0: t, id });   // id: v5 pearl tear rings at the lost pearl's orbit spot
      }
    } else if (drop > 5) HV_MEM.tears.length = 0;
  }
  HV_MEM.prevN = n; HV_MEM.prevSlots = slots;
  HV_MEM.tears = HV_MEM.tears.filter(tr => t - tr.t0 < 4);
  HV_MEM.fill += (n / 36 - HV_MEM.fill) * 0.12;
  if (n === 0 && HV_MEM.fill < 0.02) return;
  const band = clamp(Math.ceil(HV_MEM.fill * 4), 0, 4);
  if (!band) return;
  const ck = key + '|' + band + '|' + (ogReady ? 1 : 0);
  let cv = HV_MEM.cache[ck];
  if (cv === undefined) cv = HV_MEM.cache[ck] = hvMemBuild(key, band, ogReady);   // bounded: hull keys x 4 bands x 2, never cleared
  if (!cv) return;
  if (HV_MEM.tears.length) {
    const tk = ck + '|' + HV_MEM.tears.map(tr => Math.round(tr.a * 8) + ':' + Math.floor((t - tr.t0) * 2)).join(',');
    let tv = HV_MEM.torn[tk];
    if (tv === undefined) {
      if (++HV_MEM.tornN > 48) { HV_MEM.torn = {}; HV_MEM.tornN = 1; }   // tear states are short-lived; only these get dropped
      tv = HV_MEM.torn[tk] = hvMemTear(cv, key, band);
    }
    cv = tv;
  }
  const s = SPR[key], d = ART_DIM[key], al = ctx.globalAlpha;
  const breathe = 0.5 + 0.5 * Math.sin(t * 2.2);
  ctx.globalAlpha = al * (0.05 + 0.012 * band + 0.01 * breathe + (ogReady ? 0.04 * heartBeat() : 0));   // v5: sac is a faint wash; the membrane is the pearl film
  ctx.drawImage(cv, Math.round(X - s.w / 2 - (d.px || 0)), Math.round(Y - s.h / 2 - (d.py || 0)));
  ctx.globalAlpha = al;
  // graft ripple: dim, gone in a quarter second, never a standing glow
  const pu = (t - HV_MEM.pulseT) / 0.25;
  if (pu >= 0 && pu < 1 && state === 'play') {
    ctx.globalAlpha = al * 0.3 * (1 - pu); ctx.fillStyle = '#7fd89a';
    const rr = 20 + pu * 22;
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; ctx.fillRect(Math.round(X + Math.cos(a) * rr), Math.round(Y + 4 + Math.sin(a) * rr * 0.82), 2, 2); }
    ctx.globalAlpha = al;
  }
  // ready heartbeat: veins flare with the core beat (R3 under the cyan rim)
  if (ogReady) {
    const hb = heartBeat();
    if (hb > 0.1) {
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * 0.35 * hb; ctx.fillStyle = '#3da35d';
      for (const [ex, ey] of [[-44, 16], [-32, 40], [0, 50], [32, 40], [44, 16]]) {
        const steps = Math.max(Math.abs(ex), Math.abs(ey));
        for (let i = 0; i <= steps; i += 2) { const u = i / steps; ctx.fillRect(Math.round(X + ex * u), Math.round(Y + ey * u), 2, 1); }
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = al;
    }
  }
}
// Dec 15 v5 (Pat: "pink pearls of energy floating and wrapping around the Hunter, maybe in a thin
// see-through membrane of cyan or bright green"): one glossy pink pearl per occupied plate, floating on
// three slow elliptical orbit bands by ring, alternating direction, far-side pearls smaller and dimmer so
// the wrap has depth. The membrane is bright-green film arcs between neighbouring pearls on a band (a
// short stub round a lone pearl), never a full ellipse, so gaps where you are bare stay gaps and nothing
// reads as a bubble or shield; the core stays exposed inside the wrap. Cyan stays Ready-only: film edges
// go cyan and pearls pulse. Drawn after drawShellAt (17-draw-ship.js) so plate art never covers a pearl,
// the v4 rim-halo catch Claude flagged on issue #6; bullets still draw on top. A crack takes a pearl away
// and leaves a pale broken-film ring at its orbit spot, closing over 4 s; a release is not a tear.
// Dec 15 v6 (Claude's evolution notes on #6, Pat: pearls are the best version yet): each band flattens
// (ry ~0.43 x rx) and tilts +14/-10/+6 degrees so the three bands cross like gyroscope rings; rotated
// half-widths 29.3/37.5/45.8 stay inside the wingtips, and the inner band's closest pearl centre is ~11 px
// from the core, so the heart window stays clear. Spin halved, pearls bob +-1 px, tilt breathes +-2 degrees
// over ~4 s, positions whole-pixel. Depth split: the far half of each band draws before the hull (in
// drawHunter), the near half after the plates (17-draw-ship.js), so pearls truly wrap the ship.
// Dec 15 v7 (Pat via Claude #6 7740821061: pearls actually orbiting like little satellites, full length of
// the Hunter, rings spread out, little glows, crank the effects and the Ready aura/motes; cohesive and
// pleasant at full graft + Ready): steep 3D loops, stepped additive halos/trails (no shadowBlur), whiter
// body with a pink core so it separates from bullet pink. Bullets draw on top and stay brightest.
// Dec 15 v8 (Pat correction: "No. Extending just a bit from top to bottom and left to right. Three rings
// at different arcs with satellites of pearls swimming around the Hunter"): v7's steep full-length loops
// overshot. The rings are now near-hull ellipses — rx 42/48/54, ry 46/52/58 against a hull spanning
// about +-52 px wide and -49/+56 tall, so the outer ring reaches just a bit past wingtips and nose/tail
// and the inner two hug the ship — each on its own arc (-16/+11/-5 degrees) so the three cross instead
// of stacking as one outline. Pearls swim round them at alternating speeds, far half behind the hull,
// near half over the plates; v7 glows/trails/Ready aura stay.
// Dec 15 v9 (Pat clarification: "snow globe — pearls like snow floating around the Hunter volume"):
// pearls suspended through an ellipsoid volume, globe skin membrane. Superseded same morning:
// Dec 15 v10 (Pat picked variant A off the sheet: "Gyroscope is closest", then "Tilt gyroscopic
// rings different arcs just a bit"): three tilted great-circle bands on one invisible ellipsoid
// hugging the Hunter — outer band reaching just a bit past wingtips and nose/tail, inner two
// inside her span — each band on its own arc so they cross like a gyroscope instead of stacking
// as one outline. True 3D: each band is a great circle (orthonormal u/v basis), the whole sphere
// precesses slowly and each band's pearls drift along it at alternating speeds, so pearls swim
// round her, passing behind the hull on the far side and crossing in front on the near side,
// size/alpha by depth. Banking leans the sphere. The membrane is bright-green film strung
// between neighbouring pearls along a band (gaps where bare stay gaps), cyan only at Ready.
// No globe skin, no bubble outline; the core stays exposed inside the wrap.
// Dec 15 v11 (Pat via Claude: soft and elegant, two rings nearly overlap, turn them so the
// three rings obstruct neither each other nor the core, and the pearls need to orbit): the
// gyroscope is now FIXED — three bands 60 degrees apart on screen, each tilted the same 65
// degrees out of it (the classic atom rosette), one shared slow sway so their angles to each
// other never change and no band ever turns edge-on through the heart. Only the pearls move,
// orbiting along their band in alternating directions, far half behind the hull, near half in
// front. Soft pass: one wide dim halo, fainter film, gentler Ready lift.
// Dec 15 v12 (Pat flew v11: "Bring them in closer to the ship. They need to orbit faster.
// If its pixels that are making them rough looking then I propose drawing them in game or a
// mix of effects and pixels so they are little soft globes of light"; Claude spec #6
// 7742684282): sphere shrinks x52/y58 -> x40/y46 so rings hug the hull, drift ~4x faster
// (0.45/-0.36/0.28 rad/s), positions sub-pixel so the orbit glides, sway moves to the
// screen plane (about z) so closer rings keep heart clearance, bank lean stays a small
// vertical-axis turn. Pearls are pre-rendered radial-gradient globes (drawn 10/14/18 px from 2x sprites, cached,
// drawn 'lighter', near alpha capped 0.75 so bullets stay brightest) with one crisp white
// centre pixel — Pat's mix of effect and pixel; the 2 px grid relaxes for pearls only,
// no shadowBlur. Film becomes faint soft dots; Ready globes swell/warm on the heartbeat.
const HV_PEARL = { d: [7, 8, 9],
  // great-circle bases 60 degrees apart, same 65-degree tilt: u/v orthonormal per band
  u: [[0.5, -0.866, 0], [1, 0, 0], [0.5, 0.866, 0]],
  v: [[0.364, 0.21, 0.908], [0, 0.42, 0.908], [-0.364, 0.21, 0.908]],
  rad: [1, 1, 1],                      // one sphere, x40 / y46 base: rings hug the hull (v12)
  drift: [0.45, -0.36, 0.28],          // pearls orbit along their band, alternating, ~4x v11
  globes: null };                      // cached soft-globe sprites, built once (v12)
function hvPearlPos(ri, si, X, Y, p) {
  const bank = clamp(p.bank || 0, -1, 1);
  const k = (0.92 + 0.08 * shellK) * (1 - 0.06 * hvK);
  const a = si / RING_N[ri] * TAU + ri * 0.7 + t * HV_PEARL.drift[ri];
  const u = HV_PEARL.u[ri], v = HV_PEARL.v[ri], ca = Math.cos(a), sa = Math.sin(a);
  let x = ca * u[0] + sa * v[0], y = ca * u[1] + sa * v[1], z = ca * u[2] + sa * v[2];
  // fixed gyroscope: bank lean is a small vertical-axis turn; the shared sway rotates in
  // the screen plane (about z, Claude #6) so each ellipse keeps its shape and the closer
  // v12 rings keep their heart clearance instead of squashing toward the core
  const pr = bank * 0.06, cp = Math.cos(pr), sp = Math.sin(pr);
  const x2 = x * cp + z * sp; z = -x * sp + z * cp; x = x2;
  const sw = Math.sin(t * 0.16) * 0.105, cs = Math.cos(sw), ss = Math.sin(sw);
  const x3 = x * cs - y * ss; y = x * ss + y * cs; x = x3;
  const r = HV_PEARL.rad[ri];
  return { x: X + (x * 40 * r + bank * 2) * k,          // sub-pixel: faster orbit glides
           y: Y + 2 + y * 46 * r * k, z, far: z < 0 };
}
function hvPearlGlobes() {   // v12 soft globes: radial gradients pre-rendered once, never per frame
  if (HV_PEARL.globes) return HV_PEARL.globes;
  const mk = (d, stops) => {
    const c = document.createElement('canvas'); c.width = c.height = d;
    const g = c.getContext('2d'), rg = g.createRadialGradient(d / 2, d / 2, 0, d / 2, d / 2, d / 2);
    for (const [o, col] of stops) rg.addColorStop(o, col);
    g.fillStyle = rg; g.fillRect(0, 0, d, d); return c;
  };
  const pearl = [[0, 'rgba(255,244,248,1)'], [0.35, 'rgba(255,127,176,0.55)'], [1, 'rgba(255,127,176,0)']];
  HV_PEARL.globes = { pearl: [20, 28, 36].map(d => mk(d, pearl)),   // 2x (PXS) sprites, drawn at 10/14/18 game px
    film: mk(16, [[0, 'rgba(74,222,128,0.8)'], [1, 'rgba(74,222,128,0)']]),
    filmReady: mk(16, [[0, 'rgba(95,220,255,0.9)'], [1, 'rgba(95,220,255,0)']]) };
  return HV_PEARL.globes;
}
function hvMemPearls(p, X, Y, layer) {   // layer 'far' = behind hull, 'near' = over plates; undefined = both
  if (!bioLook || state === 'title') return;
  const al = ctx.globalAlpha, pearls = [];
  for (let ri = 0; ri < 3; ri++) for (let si = 0; si < RING_N[ri]; si++) {
    const g = rings[ri][si]; if (!g || g.fly > 0) continue;
    pearls.push({ ri, si, pos: hvPearlPos(ri, si, X, Y, p), pop: clamp(1 - (t - (HV_MEM.born[ri * 100 + si] ?? -9)) / 0.35, 0, 1) });
  }
  // membrane film: bright-green stepped strands strung between neighbouring pearls along each
  // band, sampled along the great circle so the strand curves with the sphere; a segment draws
  // in the layer its depth puts it in, so film passes behind the hull and crosses in front.
  // Gaps where you are bare stay gaps — no strand, no bubble outline. Cyan only at Ready.
  {
    const bySlot = {}, filmSpr = ogReady ? hvPearlGlobes().filmReady : hvPearlGlobes().film;
    for (const pl of pearls) bySlot[pl.ri * 100 + pl.si] = pl;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';   // soft dots must not step in pixel mode (Claude #6)
    ctx.globalCompositeOperation = 'lighter';
    for (const pl of pearls) {
      const nxt = bySlot[pl.ri * 100 + (pl.si + 1) % RING_N[pl.ri]];
      const steps = nxt ? 14 : 3;   // lone pearl gets a short stub of film, not a strand
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const q = hvPearlPos(pl.ri, pl.si + u * (nxt ? 1 : 0.22), X, Y, p);
        if (layer && q.far !== (layer === 'far')) continue;
        const fade = nxt ? Math.sin(u * Math.PI) * 0.7 + 0.3 : 1 - u;
        ctx.globalAlpha = al * fade * (q.far ? 0.1 : 0.2) * (ogReady ? 1 + heartBeat() * 0.4 : 1);
        ctx.drawImage(filmSpr, q.x - 3, q.y - 3, 6, 6);   // faint soft dot, no stepped strand
      }
    }
    ctx.restore(); ctx.globalAlpha = al; ctx.globalCompositeOperation = 'source-over';
  }
  // crack tears: pale broken-film ring where the pearl was, closing over 4 s
  for (const tr of HV_MEM.tears) {
    if (tr.id === undefined) continue;
    const ri = Math.floor(tr.id / 100), si = tr.id % 100, close = clamp((t - tr.t0) / 4, 0, 1);
    if (close >= 1 || (rings[ri] && rings[ri][si])) continue;
    const q = hvPearlPos(ri, si, X, Y, p), r = 6.5 * (1 - close * 0.4);
    if (layer && q.far !== (layer === 'far')) continue;
    ctx.globalAlpha = al * 0.7 * (1 - close); ctx.fillStyle = '#d9f99d';
    for (let i = 0; i < 12; i += 2) { const a = i / 12 * TAU + t * 0.6; ctx.fillRect(Math.round(q.x + Math.cos(a) * r), Math.round(q.y + Math.sin(a) * r), 2, 2); }
  }
  // pearls last, far side first: soft globes of light (v12) — pre-rendered gradient sprite
  // by depth, additive, sub-pixel, one crisp white centre pixel so it still reads as a pearl
  pearls.sort((u, v) => u.pos.z - v.pos.z);
  const globes = hvPearlGlobes().pearl;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';   // globes stay soft in pixel mode (Claude #6)
  ctx.globalCompositeOperation = 'lighter';
  for (const pl of pearls) {
    const q = pl.pos;
    if (layer && q.far !== (layer === 'far')) continue;
    const hb = ogReady ? heartBeat() : 0;
    const gi = q.z < -0.33 ? 0 : q.z > 0.33 ? 2 : 1, spr = globes[gi];   // size by depth: far smaller
    const d = [10, 14, 18][gi] * (1 + pl.pop * 0.35 + hb * 0.18);   // sprite is 2x, drawn at game size      // landing pop; Ready swell
    ctx.globalAlpha = al * Math.min(0.75, (q.far ? 0.38 : 0.68) * (1 + hb * 0.25 + pl.pop * 0.3));
    ctx.drawImage(spr, q.x - d / 2, q.y - d / 2, d, d);
    ctx.globalAlpha = al * (q.far ? 0.5 : 0.9);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(q.x - 1, q.y - 1, 2, 2);   // crisp centre pixel
  }
  ctx.restore(); ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = al;
}
// draws the hunter ship; returns the hull's sprite key (for the stage-step flash), or null if its art isn't there
function drawHunter(p, X, Y) {
  if (!artOk('hb0_p0')) return null;
  const dt = clamp(t - HV.t0, 0, 0.05); HV.t0 = t;
  const vx = dt > 0 ? clamp((p.x - HV.x0) / dt, -600, 600) : 0, ax = dt > 0 ? clamp((vx - HV.vx0) / dt, -3000, 3000) : 0; HV.x0 = p.x; HV.vx0 = vx;
  const roll = victory ? (p.roll || 0) : 0;
  let key, rg, k = 0;
  if (roll) {
    const d = (((roll * 180 / Math.PI) % 360) + 540) % 360 - 180; k = Math.round(d / 15) * 15; if (k === -180) k = 180;
    if (k) { key = 'hr_' + (k < 0 ? 'm' : 'p') + Math.abs(k); rg = HV_ROLL[k]; } else { key = 'hb0_p0'; rg = HV_BANK[0]; }
  } else {
    const a = Math.round(clamp(p.bank || 0, -1, 1) * 3) * 15;
    key = 'hb' + Math.round(hvK * 3) + '_' + (a < 0 ? 'm' : 'p') + Math.abs(a); rg = HV_BANK[a];
  }
  if (!artOk(key)) return null;
  // the sash tails: verlet ropes (hvSash), fed the ship's speed, acceleration, bank rate and corkscrew spin
  const spin = roll ? (roll - (HV.r0 || roll)) / Math.max(dt, 1e-3) : 0; HV.r0 = roll;
  const bankImp = dt > 0 ? ((p.bank || 0) - (HV.bank0 || 0)) / dt : 0; HV.bank0 = p.bank || 0;
  const r0 = HV_BANK[roll ? 0 : Math.round(clamp(p.bank || 0, -1, 1) * 3) * 15];
  const c = roll ? Math.cos(k * Math.PI / 180) : 1;
  ctx.save();
  if (roll && Math.abs(c) < 0.999) { ctx.translate(X, 0); ctx.scale((c < 0 ? -1 : 1) * Math.max(0.08, Math.abs(c)), 1); ctx.translate(-X, 0); }
  if (ogReady) { hvAura(X, Y, k); if (!bioLook) hvOutline(key, X, Y); } else if (HV_MOTES.length) HV_MOTES.length = 0;   // bio Ready rim is on the sac; no second hull outline re-teaching bubble
  hvMembrane(p, X, Y, key);   // Dec 15 v4: faint carrier sac under the hull, sash tails after it
  hvSash('hv_tl', X, Y, r0.tl, HV_TAIL.l, 0, vx, ax, bankImp, spin, dt); hvSash('hv_tr', X, Y, r0.tr, HV_TAIL.r, 1.9, vx, ax, bankImp, spin, dt);
  ctx.restore();
  hvEngines(p, X, Y, rg, vx, dt);
  hvMemPearls(p, X, Y, 'far');   // Dec 15 v6: far half of the pearl bands wraps behind the hull
  spr(key, X, Y, 1, 0);
  if (!roll && (state === 'play' || state === 'hangar')) { hvPulse(p, X, Y, key); hvSpear(X, Y, key); hvMuzzle(p, X, Y, key); }
  if (HV_LOCK.length) hvLockDraw(X, Y);
  if (Math.abs(k) <= 45) {
    hvChainStep(rg.cl, rg.cr, ax / 2, dt / 2); hvChainStep(rg.cl, rg.cr, ax / 2, dt / 2);
    hvChainDraw(X, Y);
  }
  return key;
}

// Dec 13 (Pat: "the Overgrowth outline is good but i wonder if it should cast some kinda glowing aura as well, just
// more visual confirmation to the player they have a strong screen clearing bomb ready"): while Overgrowth is ready, a
// soft cyan light breathes round the ship, a thin ring swells off it every 2 s, and pixel motes lift off the wings.
// All of it sits under the hull and under the enemy bullets (the ship is drawn before them), so they stay brightest.
const HV_MOTES = [];
function hvAura(X, Y, k) {
  if (k) return;   // not in the victory roll
  const br = 0.5 + 0.5 * Math.sin(t * 3), f = Math.min(1, ogReadyT + buzzFlare * 0.7), big = bioLook ? 1 : 0, hb = heartBeat();
  // Dec 15 v7 (Pat: crank up the Ready aura and motes, these games go big): bio aura roughly doubles,
  // pulsing on the heartbeat with the pearls; still under the hull and under enemy bullets
  glowDot(X, Y + 4, 40 + 6 * br + 14 * f + big * (22 + 10 * hb), 'rgba(95,220,255,' + (0.13 + 0.07 * br + 0.25 * f + big * (0.08 + 0.1 * hb)).toFixed(3) + ')');
  glowDot(X, Y + 2, 20 + 3 * br + big * (14 + 6 * hb), 'rgba(160,240,255,' + (0.12 + 0.06 * br + big * (0.08 + 0.08 * hb)).toFixed(3) + ')');
  if (big) glowDot(X, Y + 4, 84 + 14 * br + 18 * hb, 'rgba(74,222,128,' + (0.033 + 0.027 * br + 0.033 * hb).toFixed(3) + ')');   // green wash ties aura to the pearl film
  const ph = (t % 2) / 2, rr = 24 + ph * (34 + big * 30), ra = (1 - ph) * (1 - ph) * (0.4 + big * 0.25), al = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * ra; ctx.strokeStyle = '#5fdcff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(X, Y + 4, rr, rr * 0.82, 0, 0, TAU); ctx.stroke();
  if (big) { const ph2 = ((t + 1) % 2) / 2, rr2 = 24 + ph2 * 64; ctx.globalAlpha = al * (1 - ph2) * (1 - ph2) * 0.3; ctx.strokeStyle = '#86efac'; ctx.beginPath(); ctx.ellipse(X, Y + 4, rr2, rr2 * 0.82, 0, 0, TAU); ctx.stroke(); }
  ctx.globalAlpha = al; ctx.globalCompositeOperation = 'source-over';
  // motes: a few at a time from along the wing blades, drifting up and back as the ship flies, fading out
  if (state === 'play' && Math.random() < (bioLook ? 0.95 : 0.35)) {
    const sd = Math.random() < 0.5 ? -1 : 1, u = Math.random();
    HV_MOTES.push({ x: sd * (8 + u * 40), y: 2 + u * 24, vx: sd * (4 + Math.random() * 8), vy: -(14 + Math.random() * 16), a: 0 });
  }
  ctx.globalCompositeOperation = 'lighter';
  for (let i = HV_MOTES.length - 1; i >= 0; i--) {
    const m = HV_MOTES[i]; m.a += 1 / 60; m.x += m.vx / 60; m.y += m.vy / 60;
    if (m.a > (bioLook ? 1.3 : 0.9)) { HV_MOTES.splice(i, 1); continue; }
    ctx.globalAlpha = al * Math.max(0, 1 - m.a / (bioLook ? 1.3 : 0.9)) * 0.9; ctx.fillStyle = m.a < 0.25 ? '#e8fffe' : (i % 3 ? '#5fdcff' : '#86efac');
    const ms = bioLook && i % 4 === 0 ? 3 : 2; ctx.fillRect(Math.round(X + m.x) - 1, Math.round(Y + m.y) - 1, ms, ms);
  }
  ctx.globalAlpha = al; ctx.globalCompositeOperation = 'source-over';
  if (HV_MOTES.length > (bioLook ? 110 : 40)) HV_MOTES.splice(0, HV_MOTES.length - (bioLook ? 110 : 40));
}

// Dec 12 (Pat: "The outline when Overgrowth Ready is gone, can we add that back?"): the same breathing outline the other
// ships get (drawOutline), in the player's cyan, round this ship's own frame, drawn under the hull
function hvOutline(key, X, Y) {
  const m = (ctx.getTransform && ctx.getTransform()) || { a: 1, b: 0 }, br = 0.5 + 0.5 * Math.sin(t * 6), f = Math.min(1, ogReadyT + buzzFlare * 0.7), al = ctx.globalAlpha;
  SIL = { col: '#5fdcff', base: Math.hypot(m.a, m.b) || 1, rings: [[1.7 + f, 0.16 + 0.12 * br + 0.4 * f, 'lighter'], [1.05, 0.32 + 0.2 * br + 0.4 * f, 'lighter'], [0.5, 0.7 + 0.3 * br, 'source-over']] };
  try { spr(key, X, Y, 1, 0); } finally { SIL = null; ctx.globalAlpha = al; ctx.globalCompositeOperation = 'source-over'; }
}
// Dec 12 (Pat: "sometimes the ship blinks"; then "We dont need an effect at 1, 10, and 22"): the blink was the old
// infected ship's infection stage step (1, 10, 22 grafts held); this ship has no stage art, so it shows nothing there

// Dec 12 (Pat: "Yes" to the muzzle flash and the engines first): engines that react. Each nozzle's flame is drawn a
// pixel at a time in the old flame's two cyans: it stretches long and hot (a white-cyan core at the nozzle) when you
// push forward, shrinks to a stub when you pull back, leans away from a sideways slide, and the engine on the outside
// of a turn burns longer than the inside one. Focus throttles both to a short tight burn. Lengths ease, so no pops.
const HV_FL = ['#e8fffe', '#9ff0f2', '#3fc8cc', '#237a76'];
function hvEngines(p, X, Y, rg, vx, dt) {
  const vy = dt > 0 ? clamp((p.y - (HV.y0 === undefined ? p.y : HV.y0)) / dt, -600, 600) : 0; HV.y0 = p.y;
  const fwd = clamp(-vy / 260, -1, 1), side = clamp(vx / 260, -1, 1), foc = hvK, e = Math.min(1, dt * 12);
  HV.fwd = (HV.fwd || 0) + (fwd - (HV.fwd || 0)) * e; HV.side = (HV.side || 0) + (side - (HV.side || 0)) * e;
  const base = 12 - 3.5 * foc + (HV.fwd > 0 ? 8.5 : 6) * HV.fwd, flick = (Math.floor(t * 24) % 3) - 1;
  // sliding right, the left engine pushes: it burns longer (and the right one shorter), and both tails lean left
  for (const [n, sd] of [[rg.nl, -1], [rg.nr, 1]]) {
    const L = Math.max(3, Math.round(base - 2.5 * sd * HV.side + flick * (sd < 0 ? 1 : -1))), hot = HV.fwd > 0.25 ? 2 : HV.fwd > -0.3 ? 1 : 0;
    const x0 = X + Math.round(n[0]), y0 = Y + Math.round(n[1]);
    for (let r = 0; r < L; r++) {
      // Dec 12 (Pat picked the 1.25x engine pods): the nozzle is 5 px wide now (was 4), centred on its point
      const u = r / L, dx = Math.round(-HV.side * 3 * u * u), w = u < 0.55 ? 5 : u < 0.85 ? 3 : 1, x = x0 - 2 + dx + (5 - w) / 2;
      if (w === 5) { ctx.fillStyle = HV_FL[3]; ctx.fillRect(x, y0 + r, 1, 1); ctx.fillRect(x + 4, y0 + r, 1, 1); ctx.fillStyle = r < hot ? HV_FL[0] : r < hot + 2 && foc < 0.5 ? HV_FL[1] : HV_FL[2]; ctx.fillRect(x + 1, y0 + r, 3, 1); }
      else { ctx.fillStyle = w === 3 && r < hot ? HV_FL[1] : HV_FL[w === 3 ? 2 : 3]; ctx.fillRect(x, y0 + r, w, 1); }
    }
  }
}
// Dec 12: the muzzle flash at the barrels inside the two nose prongs, each volley (was a soft disc at the nose). A short
// bright spike out of each prong point and a splay of sparks out to the side the shot leaves on, in the main shot's
// own mint; three steps over one volley (bright, smaller, a last ember). Once Focus closes the prongs into one spear,
// one bigger flash with the splay to both sides. A faint mint halo sits under it.
const HV_MZ = ['#ffffff', '#f4fffa', '#7dffc8', '#5cf0b0', '#2fb67c'];
function hvMuzzle(p, X, Y, key) {
  // Dec 12 (weapon refresh): the flash takes the picked weapon's colour, and its shape (WPN mz: spike, splay)
  const r = wpnRamp(), MZ = ['#ffffff', r[0], r[1], r[2], r[3]], wm0 = (WPN[gunIdx()] || WPN[0]).mz, wm = wpnOn() ? [wm0[0] + 3 + (typeof leechDepth !== 'undefined' ? leechDepth : 0), wm0[1] + 2 + (typeof leechDepth !== 'undefined' ? leechDepth : 0)] : wm0;   // LEECH frenzy: muzzle flare grows with depth (#11)   // big effects: +3 spike, +2 splay
  const age = t - (p.fireT === undefined ? -9 : p.fireT); if (age < 0 || age >= 0.066) return;
  const st = age < 0.022 ? 0 : age < 0.044 ? 1 : 2, T = HV_TIPS[key]; if (!T) return;
  const one = T.length < 2, big = one && hvK > 0.5 ? 1 : 0, v = (p.vol || 0) % 2, al = ctx.globalAlpha;
  const px = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); };
  if (wpnOn() && p.mzSp !== p.fireT && shotFx() && parts.length < 900) {   // once a volley: a few sparks thrown up and out of the prongs
    p.mzSp = p.fireT;
    T.forEach((tp, i) => { const x = X + tp[0], y = Y + tp[1], sd = T.length < 2 ? 0 : i ? 1 : -1;
      for (let j = 0; j < 2; j++) { const a = -Math.PI / 2 + sd * rand(0.15, 0.7) + rand(-0.25, 0.25), v = rand(160, 320), L = rand(0.08, 0.15);
        parts.push({ x, y: y - 3, vx: Math.cos(a) * v + (p.vx || 0) * 0.3, vy: Math.sin(a) * v, life: L, max: L, size: 1.6, kind: 'spark', color: r[j ? 1 : 0] }); } });
  }
  T.forEach((tp, i) => {
    const x = X + Math.round(tp[0] - 0.5), y = Y + Math.round(tp[1]), sides = one ? [-1, 1] : [i ? 1 : -1];
    if (st === 0) {
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * 0.24; ctx.fillStyle = MZ[3];
      const R = 3 + big + (wpnOn() ? 3 : 0); for (let j = -R; j <= R; j++) { const hw = R - Math.abs(j); ctx.fillRect(x - hw, y - 2 + j, 2 * hw + 1, 1); }   // a diamond of glow
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = al;
    }
    if (wpnOn() && st < 2 && shotFx()) {   // Dec 12 (Pat: "more oomph"): a soft bloom and a wide flame tongue up each barrel
      ctx.globalCompositeOperation = 'lighter';
      glow(x + 0.5, y - 4, (st ? 9 : 13) + 3 * big, hexA(MZ[3], st ? 0.3 : 0.5));
      ctx.globalAlpha = al * (st ? 0.45 : 0.7); ctx.fillStyle = MZ[2];
      const F = (st ? 7 : 11) + 3 * big; for (let j = 0; j < F; j++) { const hw = Math.round((1 - j / F) * (st ? 1.5 : 2.5)); ctx.fillRect(x - hw, y - 2 - j, 2 * hw + 1, 1); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = al;
    }
    const sp = Math.max(1, [5 + 2 * big + v + wm[0], 3 + big + (wm[0] > 0 ? 1 : 0), 1][st]);   // the spike straight up the barrel
    for (let j = 0; j < sp; j++) px(x, y - 1 - j, j < [2, 1, 0][st] ? MZ[st] : MZ[2 + Math.min(2, st + (j > sp - 2 ? 1 : 0))]);
    px(x, y, MZ[st + 1]);
    for (const sd of sides) {   // the splay: up and out toward that side's shot
      const n = Math.max(0, [3 + big - v + wm[1], 2 + (wm[1] > 0 ? 1 : 0), 1][st] + (wm[1] < 0 && st ? -1 : 0));
      for (let j = 1; j <= n; j++) px(x + sd * j, y - 1 - Math.floor(j * 1.5), MZ[Math.min(4, 2 + st + (j > 1 ? 1 : 0))]);
      if (st === 0) px(x + sd, y, MZ[2]);
    }
  });
}

// Dec 12 (Pat: "Add the pulse you think it will be noticeable", "Maybe it could be faster with the Heat score? Beat
// faster"): the heart pulse. The hitbox marker covers the heart itself, so each beat sends cyan light out from it
// along the wine seams (HV_SEAM, 17c2-hunter-tips.js) and a soft cyan swell round the heart window. Lub-dub on the
// same clock as the core (heartBeat: ~60 a minute cold, ~130 at full heat); the more plates you carry, the further
// the light runs (22 px bare, 36 at 30 plates) and the brighter it is.
const HV_PL = ['#1e6f96', '#2fb0e0', '#5fdcff'];   // saturated cyans: they read on the white plates and the wine seams alike
function hvPulse(p, X, Y, key) {
  const S = HV_SEAM[key]; if (!S) return;
  const rate = 1 + clamp(heat, 0, 1) * 1.2, ph = (t * rate) % 1, n = graftCount ? graftCount() : 0;
  const reach = 22 + 14 * Math.min(1, n / 30), gain = 1 + 0.25 * clamp(heat, 0, 1) + 0.15 * Math.min(1, n / 30), sp = 110 + 50 * clamp(heat, 0, 1);
  const waves = [[ph / rate, 1], [((ph - 0.16 + 1) % 1) / rate, 0.6]].map(([a, w]) => [a * sp, w]).filter(([f]) => f < reach + 4);
  const lk = t - (HV.lockT === undefined ? -9 : HV.lockT);   // Dec 13: a ring lock sends one bright wave out through every seam
  let rch = reach; if (lk >= 0 && lk < 0.4) { rch = 44; waves.push([lk * 150, 1.8]); }
  const hb = heartBeat(), al = ctx.globalAlpha;
  if (hb > 0.05) {   // the swell round the heart window, wider than the hitbox marker
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * 0.42 * hb; ctx.fillStyle = HV_PL[1];
    const R = 7 + Math.round(3 * hb); for (let j = -R; j <= R; j++) { const hw = R - Math.abs(j); ctx.fillRect(X - hw, Y + j, 2 * hw + 1, 1); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = al;
  }
  if (!waves.length) return;
  for (let i = 0; i < S.length; i += 3) {
    const d = S[i + 2]; let b = 0;
    for (const [f, w] of waves) { const z = (d - f) / 4.5; if (z > -2.5 && z < 2.5 && d <= (w > 1.5 ? rch : reach)) b = Math.max(b, w * Math.exp(-z * z) * (1 - 0.4 * d / (w > 1.5 ? rch : reach))); }
    b *= gain; if (b < 0.18) continue;
    const x = X + S[i], y = Y + S[i + 1];
    ctx.fillStyle = HV_PL[b > 0.66 ? 2 : b > 0.38 ? 1 : 0]; ctx.fillRect(x, y, 1, 1);
    if (b > 0.45) {   // the bright front bleeds a soft glow either side of the seam
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * 0.3 * b; ctx.fillStyle = HV_PL[1];
      ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = al;
    }
  }
}

// Dec 13 (Pat: "We should probably add or add back an effect that designates when a ring is complete... Something
// that visually tells the player it happens"): a ring lock on the hunter ship. The ring's beads (6, 12 or 18, at the
// ring's own size, so ring 1, 2 and 3 read apart) light one after another round the ship in the player's cyan, the
// circle snaps shut and flashes white, then it rings outward and fades; a bright pulse runs out through the hull's
// seams from the heart at the same moment. Replaces the gunmetal plates that slammed in for the old ships.
const HV_LOCK = [];   // { ri, t }
const HV_LK = ['#ffffff', '#c8f6ff', '#5fdcff', '#2fb0e0', '#1e6f96'];
function hvRingLock(ri) { HV_LOCK.push({ ri, t0: t }); if (HV_LOCK.length > 3) HV_LOCK.shift(); HV.lockT = t; }
function hvLockDraw(X, Y) {
  const al = ctx.globalAlpha, op = ctx.globalCompositeOperation;
  for (let i = HV_LOCK.length - 1; i >= 0; i--) {
    const L = HV_LOCK[i], u = t - L.t0; if (u >= 0.62 || u < 0) { HV_LOCK.splice(i, 1); continue; }
    const n = RING_N[L.ri], R0 = (RING_R[L.ri] + 6) * shellK, TR = 0.13;   // TR: the beads take this long to go round
    ctx.globalCompositeOperation = 'lighter';
    // the beads: each lights as the sweep passes it, flares, then holds dimmer until the ring closes
    for (let j = 0; j < n; j++) {
      const a = -Math.PI / 2 + j * TAU / n, on = TR * j / n; if (u < on) continue;
      const b = u - on, k = u < TR + 0.08 ? (b < 0.05 ? 1 : 0.65) : Math.max(0, 1 - (u - TR - 0.08) / 0.3);
      if (k <= 0) continue;
      const R = R0 + (u > TR ? Math.min(14, (u - TR) * 60) : 0), x = Math.round(X + Math.cos(a) * R), y = Math.round(Y + Math.sin(a) * R);
      ctx.globalAlpha = al * k; ctx.fillStyle = b < 0.05 ? HV_LK[0] : HV_LK[1]; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
      ctx.globalAlpha = al * k * 0.45; ctx.fillStyle = HV_LK[2]; ctx.fillRect(x - 2, y - 2, 5, 5);
    }
    // the circle: snaps shut once the last bead lights, white for a beat, then grows and thins as it fades
    if (u >= TR) {
      const v = u - TR, R = R0 + Math.min(14, v * 60), k = v < 0.06 ? 1 : Math.max(0, 1 - (v - 0.06) / 0.36);
      ctx.globalAlpha = al * k * 0.5; ctx.fillStyle = HV_LK[3]; pxArc(X, Y, R, 0, TAU, v < 0.1 ? 4 : 3);
      ctx.globalAlpha = al * k; ctx.fillStyle = v < 0.06 ? HV_LK[0] : v < 0.16 ? HV_LK[1] : HV_LK[2]; pxArc(X, Y, R, 0, TAU, v < 0.1 ? 2 : 1);
    }
  }
  ctx.globalAlpha = al; ctx.globalCompositeOperation = op;
}

// Dec 13 (bio Stage 2, free hand): the Focus seam. When the prongs finish closing into the spear, a bright line runs
// up the spear's seam from its base to the tip in about a sixth of a second and pops a small white star at the tip;
// while you hold Focus the seam keeps a low cyan glow that breathes, a little faster with heat. Drawn over the hull.
function hvSpear(X, Y, key) {
  if (hvK >= 1 && (HV.k0 === undefined || HV.k0 < 1)) HV.focT = t;
  HV.k0 = hvK;
  const S = HV_SPEAR[key]; if (!S || hvK < 1) return;
  const u = t - (HV.focT === undefined ? -9 : HV.focT), al = ctx.globalAlpha, op = ctx.globalCompositeOperation;
  let top = 0; for (let i = 2; i < S.length; i += 3) top = Math.max(top, S[i]);
  const f = u * 90, hot = clamp(heat, 0, 1), br = 0.22 + 0.1 * Math.sin(t * (5 + 3 * hot)) + 0.12 * hot;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < S.length; i += 3) {
    const x = X + S[i], y = Y + S[i + 1], d = S[i + 2], z = (d - f) / 2.5;
    const b = u < 0.35 ? Math.max(br, 1.4 * Math.exp(-z * z) * (1 - u / 0.35)) : br;
    ctx.globalAlpha = al * Math.min(1, b); ctx.fillStyle = b > 0.8 ? '#ffffff' : HV_PL[2]; ctx.fillRect(x, y, 1, 1);
    if (b > 0.5) { ctx.globalAlpha = al * 0.35 * b; ctx.fillStyle = HV_PL[1]; ctx.fillRect(x - 1, y, 3, 1); }
  }
  const tu = u - top / 90;   // the tip star, once the line gets there
  if (tu > 0 && tu < 0.14) {
    let tx = 0, ty = 99; for (let i = 0; i < S.length; i += 3) if (S[i + 1] < ty) { ty = S[i + 1]; tx = S[i]; }
    const k = 1 - tu / 0.14, R = 1 + Math.round(3 * k);
    ctx.globalAlpha = al * k; ctx.fillStyle = '#ffffff'; ctx.fillRect(X + tx - R, Y + ty - 1, 2 * R + 1, 1); ctx.fillRect(X + tx, Y + ty - 1 - R, 1, 2 * R + 1);
    ctx.globalAlpha = al * 0.4 * k; ctx.fillStyle = HV_PL[2]; ctx.fillRect(X + tx - 1, Y + ty - 2, 3, 3);
  }
  ctx.globalCompositeOperation = op; ctx.globalAlpha = al;
}

// Dec 13 (bio Stage 2, free hand): the hurt reaction. When the ship is lost its two sash tails tear free and fall away,
// flipping edge-on and back (squashed frames, never rotated) as they burn up from the frayed end with an ember line,
// and a handful of scraps of the same cloth flutter down with a glowing edge that goes dark. Drawn under the bullets.
const HV_RAGS = [], HV_EMB = ['#fff0c8', '#ffb347', '#e0582a', '#7a2a1e'], HV_CLOTH = ['#0c0e12', '#25232a', '#3f2b39', '#3c333b'];
function hvRip(p) {
  if (!artOk('hv_tl')) return;
  const r0 = HV_BANK[0];
  [['hv_tl', r0.tl, HV_TAIL.l, -1], ['hv_tr', r0.tr, HV_TAIL.r, 1]].forEach(([k, rt, off, s]) => HV_RAGS.push({
    k, x: p.x + rt[0] + off[0], y: p.y + rt[1] + off[1], vx: s * rand(30, 55), vy: rand(-40, -15), t: 0, life: 1.5, ph: rand(0, 6) }));
  for (let i = 0; i < 12; i++) {
    const a = rand(0, TAU), v = rand(40, 120);
    HV_RAGS.push({ x: p.x + rand(-8, 8), y: p.y + rand(4, 26), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, life: rand(0.7, 1.3), ph: rand(0, 6), w: 2 + (i % 3), c: HV_CLOTH[1 + (i % 3)] });
  }
}
function hvRagsUpdate(dt) {   // called from updateParts, so the rags move with the game clock
  for (let i = HV_RAGS.length - 1; i >= 0; i--) {
    const q = HV_RAGS[i]; q.t += dt;
    if (q.t >= q.life) { HV_RAGS.splice(i, 1); continue; }
    q.vx *= 1 - dt * 2.2; q.vy = q.vy * (1 - dt * 2.2) + 70 * dt;   // cloth: heavy drag, a slow fall
    if (!q.k && !q.w) q.vy -= 110 * dt;   // embers rise
    q.x += (q.vx + (q.w || q.k ? 22 * Math.sin(q.t * 7 + q.ph) : 0)) * dt; q.y += q.vy * dt;
    if (q.k && Math.random() < 0.5) { const s = SPR[q.k], u = q.t / q.life; if (s && u > 0.15) { const keep = Math.round(s.h * (1 - (u - 0.15) / 0.85)); HV_RAGS.push({ x: q.x + rand(0, s.w), y: q.y + keep, vx: rand(-15, 15), vy: rand(-50, -20), t: 0, life: rand(0.3, 0.6), ph: 0, w: 0 }); } }
  }
}
function drawHvRags() {
  if (!HV_RAGS.length) return;
  const al = ctx.globalAlpha;
  for (const q of HV_RAGS) {
    const u = q.t / q.life;
    if (q.k) {   // a whole tail: burns up from its frayed end
      const s = SPR[q.k]; if (!s) continue;
      const keep = Math.max(0, Math.round(s.h * (1 - Math.max(0, u - 0.15) / 0.85))), c = Math.cos(q.t * 9 + q.ph), sw = Math.max(1, Math.round(s.w * Math.abs(c)));
      const left = Math.round(q.x + (s.w - sw) / 2), top = Math.round(q.y);
      ctx.globalAlpha = al;
      for (let r = 0; r < keep; r++) { const dx = Math.round(1.5 * Math.sin(q.t * 11 - r * 0.3)); ctx.drawImage(s.im, 0, r, s.w, 1, left + dx, top + r, sw, 1); }
      if (keep > 0 && keep < s.h) {   // the burning edge
        for (let x = 0; x < sw; x++) { const e = (x * 7 + Math.floor(q.t * 20)) % 4; ctx.fillStyle = HV_EMB[e < 2 ? e + 1 : 2]; ctx.fillRect(left + x, top + keep - 1, 1, 1); }
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * 0.45; ctx.fillStyle = HV_EMB[1]; ctx.fillRect(left - 1, top + keep - 2, sw + 2, 2);
        ctx.globalCompositeOperation = 'source-over';
      }
    } else if (q.w) {   // a scrap: flips edge-on, its glowing edge fades to dark
      const n = Math.max(1, Math.round(q.w * Math.abs(Math.cos(q.t * 10 + q.ph)))), x0 = Math.round(q.x - n / 2), y0 = Math.round(q.y);
      ctx.globalAlpha = al * (u > 0.75 ? (1 - u) / 0.25 : 1);
      ctx.fillStyle = q.c; ctx.fillRect(x0, y0, n, 2);
      ctx.fillStyle = HV_EMB[Math.min(3, Math.floor(u * 4))]; ctx.fillRect(x0, y0 + 1, n, 1);
    } else {   // an ember rising off a burning edge
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * (1 - u); ctx.fillStyle = HV_EMB[u < 0.3 ? 0 : 1]; ctx.fillRect(Math.round(q.x), Math.round(q.y), 1, 1);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  ctx.globalAlpha = al;
}

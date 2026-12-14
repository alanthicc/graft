// ---------- Stage 2 bio-armour: boss target marks (test build only) ----------
// Dec 13 (Pat: "a reticle that forms on the destructable parts of the bosses... fly in real dynamic when the boss
// appears and target like the 4 gun pods on the side when the phase starts... rotate in a way that it doesnt overlap
// the Spreads Focus reticle... come into the panel with a flourish, some nice movement before they lock on"):
// when a boss part becomes shootable, a mark swoops in from the nearest screen edge on a curve, spinning down and
// shrinking as it comes, then snaps shut onto the part with a tick and a white flash. It is a diamond (corners up,
// down, left, right) sized to sit outside the Focus lock's square brackets however that one turns, so both show at
// once: while the Focus lock sits on the same part, the mark turns with it, its points between the lock's corners. It pinches in and goes white while the part takes hits, and bursts into cyan shards when the part breaks.
// Drawn with the player's shots, so it stays under the enemy bullets.
const BRT = { list: [], t0: -1 };
// get(): { x, y, r, live, hit, ready } for the part right now
function bioMark(get, delay) {
  if (typeof W === 'undefined') return;
  const n = BRT.list.filter(m => !m.gone).length;
  BRT.list.push({ get, d: (delay || 0) + 0.14 * (n % 6), a: -1, sx: 0, sy: 0, gone: false, lock: 0, burst: false });
}
function bioMarksClear() { BRT.list.length = 0; }
function bioMarkTick() { if (typeof sv === 'function') { sv('square', 2600, 1900, 0.035, 0.035); sv('triangle', 1300, 1300, 0.05, 0.04, { delay: 0.02 }); } }
function drawBioMarks() {
  if (!BRT.list.length) return;
  if (state !== 'play') { if (state !== 'paused') BRT.list.length = 0; return; }
  const dt = BRT.t0 < 0 ? 0 : clamp(t - BRT.t0, 0, 0.05); BRT.t0 = t;
  const al0 = ctx.globalAlpha;
  for (let i = BRT.list.length - 1; i >= 0; i--) {
    const m = BRT.list[i], g = m.get();
    if (!g || !g.live) {
      if (m.a >= 1 && !m.burst && g && g.broke) {   // the part broke: the mark bursts
        m.burst = true; const R = g.r + 13;
        for (let q = 0; q < 10; q++) { const a = q / 10 * TAU + Math.random() * 0.4, v = 60 + Math.random() * 90; parts.push({ x: m.x + Math.cos(a) * R * 0.6, y: m.y + Math.sin(a) * R * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35, max: 0.35, size: 2, kind: 'spark', color: q & 1 ? '#e8fffe' : '#5fdcff' }); }
      }
      BRT.list.splice(i, 1); continue;
    }
    if (m.a < 0) {   // waiting: for its stagger, and until the part can be hurt
      if (!g.ready) continue;
      m.d -= dt; if (m.d > 0) continue;
      m.a = 0; m.sx = g.x < W / 2 ? -24 : W + 24; m.sy = Math.max(-20, g.y - 90 - Math.random() * 40);
      m.cx = (m.sx + g.x) / 2 + (g.x < W / 2 ? -30 : 30); m.cy = Math.min(m.sy, g.y) - 110;
    }
    const FLY = 0.62;
    let x, y, sc, rot, open, alpha;
    if (m.a < 1) {
      m.a = Math.min(1, m.a + dt / FLY);
      const u = 1 - Math.pow(1 - m.a, 3), v = 1 - u;   // ease out on a curve through the control point
      x = v * v * m.sx + 2 * v * u * m.cx + u * u * g.x; y = v * v * m.sy + 2 * v * u * m.cy + u * u * g.y;
      sc = 1 + 1.6 * v; rot = v * 2.6 * Math.PI; open = 8; alpha = Math.min(1, m.a * 3);
      if (m.a >= 1) { m.lock = 1; bioMarkTick(); }
      // a short trail of after-images behind it while it flies
      for (const [k, ta] of [[0.06, 0.25], [0.12, 0.12]]) {
        const a2 = Math.max(0, m.a - k / FLY), u2 = 1 - Math.pow(1 - a2, 3), v2 = 1 - u2;
        const x2 = v2 * v2 * m.sx + 2 * v2 * u2 * m.cx + u2 * u2 * g.x, y2 = v2 * v2 * m.sy + 2 * v2 * u2 * m.cy + u2 * u2 * g.y;
        markShape(x2, y2, g.r, 1 + 1.6 * v2, v2 * 2.6 * Math.PI, 8, al0 * alpha * ta, false);
      }
    } else {
      m.lock = Math.max(0, m.lock - dt * 6);
      // turn with the Focus lock on this part, so its points sit between the lock's corners (no overlap);
      // with no lock on it, idle-spin slowly so the mark never sits static (Dec 14 Pat)
      if (g.lk) {
        const want = Math.max(0, lockT - 0.2) * 1.4;
        let dr = ((want - (m.rot || 0)) % (Math.PI / 2) + Math.PI * 0.75) % (Math.PI / 2) - Math.PI / 4;
        m.rot = (m.rot || 0) + dr * Math.min(1, dt * 30);
      } else m.rot = (m.rot || 0) + dt * 0.35;
      x = g.x; y = g.y; sc = 1; rot = m.rot; alpha = 1;
      open = 8 * m.lock - (g.hit ? 2 : 0) + 0.8 * Math.sin(t * 4 + i);   // snaps shut, then breathes; pinches on hits
    }
    m.x = x; m.y = y;
    markShape(x, y, g.r, sc, rot, open, al0 * alpha * 0.9, g.hit || m.lock > 0.5);
    if (m.a >= 1 && m.lock > 0) glowDot(x, y, g.r + 18, 'rgba(160,240,255,' + (0.35 * m.lock).toFixed(3) + ')');
  }
  ctx.globalAlpha = al0;
}
// four chevrons on a diamond just outside the Focus lock's edges (r + 6): turned 45 degrees off the lock's corners, they clear it
function markShape(x, y, r, sc, rot, open, a, hot) {
  if (a <= 0.01) return;
  const D = (r + 13 + open) * sc, L = 7 * sc;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a;
  ctx.strokeStyle = hot ? '#f4ffff' : '#5fdcff'; ctx.lineWidth = 1.5;
  for (let q = 0; q < 4; q++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(-L * 0.7071, D - L * 0.7071); ctx.lineTo(0, D); ctx.lineTo(L * 0.7071, D - L * 0.7071); ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle; ctx.fillRect(-0.75, D - L - 2, 1.5, 3);   // a tick pointing in at the part
  }
  ctx.restore();
}

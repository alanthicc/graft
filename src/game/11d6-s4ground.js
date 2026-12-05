// ---------- Stage 4's ground enemies (Dec 2: the flesh cliffs give Stage 4 a surface, like Stage 3's planet) ----------
// Both are down on the land, so they get the tank treatment: drawn small and dim, under everything that flies, the
// ship passes over them, and their shots start on the ground and climb (groundShell) before they are live.
//   pucker: a sphincter grown into a mesa top. It sits shut, and on every fourth beat it opens and lobs a burst.
//   crawler: a leech that crawls along a canyon floor beside the river, against the current, and spits as it goes
//   (from the flukes' entrance on, every other spit carries a fluke of its own).
const S4_USED = new Set();
// a free spot of the given kind ('mesa' or 'floor') just above the top of the screen, as [x, y] on screen
function s4Spot(kind, ahead) {
  if (!s4On()) return null;
  const list = (S4MAP.spots || {})[kind] || [], lo = s4M(-20), hi = lo + (ahead || 140), opts = [];
  // and not crowded against a ground enemy already there, so a pair reads as two turrets, not one blob
  const near = (x, y) => enemies.some(e => e.ground && !e.dead && Math.hypot(e.x - x, e.y - y) < 46);
  for (let i = 0; i < list.length; i++) { const [x, m] = list[i]; if (m >= lo && m <= hi && !S4_USED.has(kind + i) && !near(x, s4Y(m))) opts.push(i); }
  if (!opts.length) return null;
  // spread out: prefer the one farthest from the ship's side
  opts.sort((a, b) => Math.abs(list[b][0] - player.x) - Math.abs(list[a][0] - player.x));
  const i = opts[Math.floor(Math.random() * Math.min(2, opts.length))]; S4_USED.add(kind + i);
  return [list[i][0], s4Y(list[i][1])];
}
const PUCKER_K = 0.85;
function pucker(o) {
  o = o || {};
  // Dec 5: inside the vessel there is no mesa to grow from, so it grows from the rim of a wall instead and rides it
  const wall = o.x === undefined && typeof vCovers === 'function' && vCovers(-20) ? (o.side || vSide()) : 0;
  const at = o.x !== undefined ? [o.x, o.y ?? -20] : wall ? [vRim(-20, wall), -20] : s4Spot('mesa', o.ahead);
  if (!at) return null;
  return spawn({ type: 'pucker', ground: true, armor: true, wall, x: at[0], y: at[1], hp: o.hp || 16, score: 1200, open: 0, alt: 0, boxes: [[0, 0, 10 * PUCKER_K]],
    update(e, dt) {
      e.t += dt; e.y += S4.v * dt; if (e.wall) e.x = vRim(e.y, e.wall);
      const live = e.y > 30 && e.y < H * 0.7;
      if (live && onBeat(e, 4)) { e.open = 1; e.alt++; puckerFire(e); }
      e.open = Math.max(0, e.open - dt * 1.6);
      if (e.y > H + 30) e.gone = true;
    },
    onDeath(e) { for (let i = 0; i < 4; i++) later(i * 0.05, () => explode(e.x + rand(-8, 8), e.y + rand(-8, 8), 0.5)); spark(e.x, e.y, 10, '#ff8a8a', 120); },
    draw: drawPucker });
}
// the bursts alternate: a fan of five aimed at you, then a ring of eight that turns a little each time
function puckerFire(e) {
  const gv = S4.v, a = aim(e.x, e.y);
  sfx.bloom && sfx.bloom();
  if (e.alt % 2) for (let i = -2; i <= 2; i++) groundShell(e.x, e.y, a + i * 0.2, 104 - Math.abs(i) * 5, 4, false, gv);
  else { const n = 8 + heatExtra(2), r0 = e.alt * 0.21; for (let i = 0; i < n; i++) groundShell(e.x, e.y, r0 + i * TAU / n, 84, 3.6, false, gv); }
  if (thornsOn()) groundShell(e.x, e.y, a, 160, 3, true, gv);
}
function drawPucker(e) {
  const k = PUCKER_K, x = e.x, y = e.y, o = e.open, R = 10 * k, fl = e.flashT > 0;
  if (!PIX) { ctx.fillStyle = '#5a1a24'; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); return; }
  // a raised ring of flesh lit from the upper left, a puckered dark mouth, and inside it a core that glows when it opens
  ctx.fillStyle = '#12030a'; pxDisc(x + 1, y + 1.5, R + 1.2);
  ctx.fillStyle = fl ? '#ffffff' : '#5c1a26'; pxDisc(x, y, R);
  ctx.fillStyle = fl ? '#ffe0e0' : '#86303a'; pxDisc(x - 1.2, y - 1.4, R - 2.4);
  ctx.fillStyle = '#3a0c16'; pxDisc(x, y, R - 3.6 + 1.6 * beatPulse);
  // the folds of the sphincter: six creases drawn in toward the mouth
  ctx.fillStyle = '#240610';
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3, r1 = R - 1, r0 = 1.5 + o * 2.5; pxLine(x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * r1, y + Math.sin(a) * r1, 0.7); }
  const mr = 1 + o * 3.2;
  ctx.fillStyle = '#0a0206'; pxDisc(x, y, mr + 0.8);
  ctx.fillStyle = o > 0.05 ? '#ffb070' : '#6a2030'; pxDisc(x, y, mr * 0.7);
  if (o > 0.05) { ctx.globalAlpha = o; glowDot(x, y, 6 + 6 * o, 'rgba(255,140,90,0.8)'); ctx.globalAlpha = 1; }
}

// a crawler crawls up a river's bank, against the current, so it holds its place a while before the ground carries it off
function crawler(o) {
  o = o || {};
  if (typeof vCovers === 'function' && vCovers(-16)) return wallCrawler(o);   // Dec 5: in the vessel it crawls up a wall's rim
  const R = s4Rivers(); if (!R) return null;
  const mT = s4M(-16), opts = [];
  for (const r of R) for (let i = 0; i < r.end; i++) { const a = r.p[i], b = r.p[i + 1]; if ((a[1] - mT) * (b[1] - mT) <= 0 && Math.min(a[0], b[0]) > 26 && Math.max(a[0], b[0]) < W - 26) opts.push([r, r.s[i] + (r.s[i + 1] - r.s[i]) * (mT - a[1]) / ((b[1] - a[1]) || 1)]); }
  // no river coming on screen here: a turret on the nearest mesa takes the crawler's place, so the wave isn't lost
  if (!opts.length) return o.noSub ? null : pucker();
  // a second crawler on the same stretch takes the other bank, or trails the first one downstream
  let [r, u0] = opts[Math.floor(Math.random() * opts.length)], side = o.side || (Math.random() < 0.5 ? -1 : 1);
  const mates = enemies.filter(e => e.type === 'crawler' && !e.dead && e.r === r && Math.abs(e.u - u0) < 40);
  if (mates.length === 1 && !o.side) side = -mates[0].side;
  else if (mates.length) u0 += 34 * mates.length;
  return spawn({ type: 'crawler', ground: true, small: true, r, u: u0, side, x: 0, y: -16, hp: o.hp || 6, score: 400, walk: 0, shotT: 0.9 + Math.random() * 0.6, boxes: [[0, 0, 8]],
    update(e, dt) {
      e.t += dt;
      // crawling upstream: back along the river toward its source
      e.u = Math.max(0, e.u - 22 * dt); e.walk += dt * 9;
      const [x, m, hw, a] = s4Along(e.r, e.u), lane = e.side * (hw * 1.9 + 3);
      e.x = x + Math.cos(a + Math.PI / 2) * lane; e.y = s4Y(m + Math.sin(a + Math.PI / 2) * lane); e.a = a;
      e.shotT -= dt;
      if (e.shotT <= 0 && e.y > 30 && e.y < H * 0.7) {
        e.shotT = 1.5; e.vol = (e.vol || 0) + 1; const aa = aim(e.x, e.y);
        // Dec 3: once the flukes have shown themselves, every other spit carries one between its two seeds
        for (const d of [-0.12, 0.12]) groundShell(e.x, e.y, aa + d, 98, 3.2, false, S4.v);
        if (stageN === 4 && stageT > 21.5 && e.vol % 2 === 0) groundShell(e.x, e.y, aa, 84, 3.2, false, S4.v, true);
      }
      if (e.y > H + 30) e.gone = true;
    },
    onDeath(e) { explode(e.x, e.y, 0.45); spark(e.x, e.y, 8, '#c04050', 100); },
    draw: drawCrawler });
}
// a crawler on a vessel wall: it climbs the rim against the scroll, so it hangs at one height a while, and spits
function wallCrawler(o) {
  const mates = enemies.filter(e => e.type === 'crawler' && e.wall && !e.dead && e.y < 40);
  const side = o.side || (mates.length ? -mates[0].wall : vSide());
  return spawn({ type: 'crawler', ground: true, small: true, wall: side, x: vRim(-16, side), y: -16 - 30 * mates.filter(m => m.wall === side).length, a: -Math.PI / 2, hp: o.hp || 6, score: 400, walk: 0, shotT: 0.9 + Math.random() * 0.6, boxes: [[0, 0, 8]],
    update(e, dt) {
      e.t += dt; e.walk += dt * 9;
      e.y += (S4.v - 20) * dt; e.x = vRim(e.y, e.wall);
      e.shotT -= dt;
      if (e.shotT <= 0 && e.y > 30 && e.y < H * 0.7) {
        e.shotT = 1.5; e.vol = (e.vol || 0) + 1; const aa = aim(e.x, e.y);
        for (const d of [-0.12, 0.12]) groundShell(e.x, e.y, aa + d, 98, 3.2, false, S4.v);
        if (e.vol % 2 === 0) groundShell(e.x, e.y, aa, 84, 3.2, false, S4.v, true);
      }
      if (e.y > H + 30) e.gone = true;
    },
    onDeath(e) { explode(e.x, e.y, 0.45); spark(e.x, e.y, 8, '#c04050', 100); },
    draw: drawCrawler });
}
function drawCrawler(e) {
  const x = e.x, y = e.y, fl = e.flashT > 0, dx = -Math.cos(e.a), dy = Math.sin(e.a), K = 1.35;   // facing upstream, on screen
  if (!PIX) { ctx.fillStyle = '#7a2434'; ctx.fillRect(x - 4, y - 4, 8, 8); return; }
  ctx.fillStyle = '#0c0206'; pxDisc(x + 0.8, y + 1.4, 4.8 * K);
  // six legs scuttling, then a segmented body with a lit back, glowing nodes down its spine and a hooked head
  ctx.fillStyle = '#4a1420';
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const ph = Math.sin(e.walk + i * 2 + (s > 0 ? Math.PI : 0)) * 0.35, a = Math.atan2(dy, dx) + s * (Math.PI / 2 + (i - 1) * 0.5 + ph);
    const bx = x + dx * (i - 1) * 2, by = y + dy * (i - 1) * 2, kx = bx + Math.cos(a) * 5 * K, ky = by + Math.sin(a) * 5 * K;
    pxLine(bx, by, kx, ky, 0.8); pxLine(kx, ky, kx + Math.cos(a - s * 0.9) * 2.6, ky + Math.sin(a - s * 0.9) * 2.6, 0.7);
  }
  for (let j = 2; j >= 0; j--) {
    const cx = x - dx * (j - 0.5) * 2.6, cy = y - dy * (j - 0.5) * 2.6, rr = (3.4 - j * 0.45) * K;
    ctx.fillStyle = '#240610'; pxDisc(cx, cy, rr + 0.7);
    ctx.fillStyle = fl ? '#ffffff' : '#7a2636'; pxDisc(cx, cy, rr);
    ctx.fillStyle = fl ? '#ffe0e0' : '#b04656'; pxDisc(cx - 0.9, cy - 0.9, rr * 0.5);
    ctx.fillStyle = '#ffb07a'; pxDisc(cx, cy, 0.55 + 0.35 * beatPulse);
  }
  ctx.fillStyle = '#1a0408'; pxDisc(x + dx * 4 * K, y + dy * 4 * K, 2 * K);
  ctx.fillStyle = '#ff8a6a'; pxDisc(x + dx * 4.6 * K, y + dy * 4.6 * K, 0.8 + 0.4 * beatPulse);
}

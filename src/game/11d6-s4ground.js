// ---------- Stage 4's ground enemies (Dec 2; Dec 5 rethink: the sea and the vessel) ----------
// All three are down on the surface, so they get the tank treatment: drawn under everything that flies, the ship
// passes over them, and their shots start low and climb (groundShell) before they are live.
//   diver: a great fluke that swims under the bile sea as a shadow, where you can't hit it and it can't hit you. It
//     breaches with a splash, fires twice (the second volley carries a latching fluke), and dives again. Pat: "i like
//     the sea at the start, we have no water level in the game", and the flukes are what surfaces.
//   pucker: a pustule grown into the flesh or a vessel wall's rim (Dec 5, Pat's Gemini design). It swells on the beat
//     before every fourth, bursts open and lobs a burst, then drains and heals.
//   crawler: a leech that crawls up a vessel wall's rim against the scroll and spits as it goes (every other spit
//     carries a fluke of its own).
// Over the sea a pucker or a crawler asked for by the timeline comes up as a diver instead.
const DIVE_R = 11, DIVE_UP = 2.1, DIVE_RISE = 0.45;
// a diver, coming in under the sea from the top of the screen at x (or near the far side from you)
function diver(x, o) {
  o = o || {};
  if (vCovers(-20)) return pucker();   // inside the vessel there is no sea to swim in
  if (s4Land(-20, x)) return pucker({ x: x ?? rand(60, W - 60) });   // past the shore, a mouth opens in the ground instead
  if (x === undefined) { const side = player.x < 180 ? 1 : -1; x = clamp(180 + side * rand(40, 120), 40, W - 40); }
  return spawn({ type: 'diver', ground: true, under: true, x, y: -30, hp: o.hp || 12, score: 900, ph: 'swim', pt: 0, surf: 0, rise: 0,
    sw: o.sw || rand(34, 52), tx: x, ty: o.ty || rand(140, 260), a: Math.PI / 2, vol: 0, boxes: [],
    update(e, dt) {
      e.t += dt; e.pt += dt; e.y += S4.v * dt;
      if (e.ph === 'swim') {
        // a shadow under the bile: it swims on down and drifts across toward you, then picks its moment
        const dx = o.still ? 0 : clamp(player.x - e.x, -1, 1) * 22, vy = e.sw;
        e.x = clamp(e.x + dx * dt, 26, W - 26); e.y += vy * dt; e.a = Math.atan2(vy + S4.v, dx);
        if (e.surf < 2 && e.y > e.ty && e.y < H * 0.6) { e.ph = 'rise'; e.pt = 0; sfx.bloom && sfx.bloom(); }
        if (e.y > H + 40) e.gone = true;
      } else if (e.ph === 'rise') {
        e.rise = Math.min(1, e.pt / DIVE_RISE);
        if (e.rise >= 1) { e.ph = 'up'; e.pt = 0; e.under = false; e.boxes = [[0, 0, DIVE_R]]; e.surf++; diverSplash(e, 9); diverFire(e); }
      } else if (e.ph === 'up') {
        if (e.pt > 1.0 && e.vol < 2) diverFire(e);
        if (e.pt > DIVE_UP) { e.ph = 'sink'; e.pt = 0; e.under = true; e.boxes = []; diverSplash(e, 6); }
      } else {
        e.rise = Math.max(0, 1 - e.pt / DIVE_RISE);
        // after the second dive it swims off down and away for good
        if (e.rise <= 0) { e.ph = 'swim'; e.pt = 0; e.vol = 0; e.ty = e.y + rand(120, 180); e.sw = e.surf >= 2 ? 90 : 46; }
      }
    },
    onDeath(e) { diverSplash(e, 12); for (let i = 0; i < 3; i++) later(i * 0.06, () => explode(e.x + rand(-8, 8), e.y + rand(-6, 6), 0.5)); spark(e.x, e.y, 10, '#d6c458', 120); },
    draw: drawDiver });
}
// Dec 5 (Pat: yes to a harder sea stretch; the bot found Stage 4's opening no harder than Stage 1's): the tide, a row
// of divers that swim in straight and breach one after another across the sea, half a beat apart, so their fans
// sweep across the screen like a wave and their rings follow it back. dir 1 runs left to right, -1 right to left.
function diverTide(n, dir, o) {
  o = o || {}; n += heatExtra(1);
  for (let i = 0; i < n; i++) {
    const k = dir > 0 ? i : n - 1 - i, x = 50 + k * (W - 100) / Math.max(1, n - 1);
    later(i * BEAT * 0.5, () => diver(x, { still: true, sw: 60, ty: o.ty || 170 }));
  }
}
// the pincer: divers in pairs from both edges, closing in toward the middle half a beat apart, so the fans cross
function diverPincer(n, o) {
  o = o || {}; n += heatExtra(1);
  for (let i = 0; i < n; i++) {
    const dx = 40 + i * (W / 2 - 70) / Math.max(1, n - 1);
    later(i * BEAT * 0.5, () => { for (const x of [dx, W - dx]) diver(x, { still: true, sw: 60, ty: o.ty || 200 }); });
  }
}
// the first volley: a fan of seeds at you; the second: a ring that turns each time, with a fluke at its heart
function diverFire(e) {
  e.vol++; const gv = S4.v, a = aim(e.x, e.y); e.a = a;
  if (e.vol === 1) for (let i = -2; i <= 2; i++) groundShell(e.x, e.y, a + i * 0.2, 100 - Math.abs(i) * 5, 3.6, false, gv);
  else {
    const n = 8 + heatExtra(2), r0 = e.surf * 0.39 + a;
    for (let i = 0; i < n; i++) groundShell(e.x, e.y, r0 + (i + 0.5) * TAU / n, 82, 3.4, false, gv);
    groundShell(e.x, e.y, a, 84, 3.2, false, gv, true);
    if (thornsOn()) groundShell(e.x, e.y, a, 150, 3, true, gv);
  }
}
// bile thrown up where it breaks the surface
function diverSplash(e, n) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(30, 80); parts.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 20, life: 0.4, max: 0.4, size: 2, kind: 'spark', color: i % 3 ? '#bedc82' : '#f0f8c0' }); }
}
function drawDiver(e) {
  const x = e.x, y = e.y, r = e.ph === 'swim' ? 0 : e.ph === 'up' ? 1 : e.rise, ux = Math.cos(e.a), uy = Math.sin(e.a), nx = -uy, ny = ux;
  const w = Math.sin(e.t * 7) * 2.4, K = 3.1, fl = e.flashT > 0;
  const seg = [[2.6, 0, 3.4], [0, 0.3, 3.8], [-2.8, 0.8, 3.2], [-5.2, 1.5, 2.3], [-7.0, 2.2, 1.4]];
  if (!PIX) { ctx.globalAlpha = 0.35 + 0.65 * r; ctx.fillStyle = '#a99a34'; ctx.beginPath(); ctx.arc(x, y, DIVE_R, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; return; }
  // the shadow under the bile, and the wake it pushes up on the surface: the warning of where it will come up
  if (r < 1) {
    ctx.globalAlpha = 0.8 * (1 - r * 0.6); ctx.fillStyle = '#020804';
    for (const [f, s, rr] of seg) pxDisc(x + ux * f * K + nx * w * s, y + uy * f * K + ny * w * s, rr * K * 0.85);
    ctx.globalAlpha = 0.65 * (1 - r); ctx.fillStyle = '#bedc82';
    for (const sd of [-1, 1]) for (let k = 1; k <= 3; k++) { const bx = x - ux * (6 + k * 7), by = y - uy * (6 + k * 7); pxDisc(bx + nx * sd * (5 + k * 3.5), by + ny * sd * (5 + k * 3.5), 1); }
  }
  // breaking the surface: rings of bile spreading out
  if (e.ph !== 'swim') {
    ctx.fillStyle = '#bedc82';
    for (let q = 0; q < 2; q++) { const a = (e.t * 1.1 + q / 2) % 1; ctx.globalAlpha = 0.5 * (1 - a) * Math.max(r, 0.4); pxRing(x, y + 2, DIVE_R + 4 + a * 18, 1); }
  }
  if (r <= 0) { ctx.globalAlpha = 1; return; }
  const op = Math.max(0, Math.sin(e.pt * 9));
  // Dec 6 (art step 5): Pat's Gemini Diver (tools/art/s4/gemini_diver.py): bile green, a blue steel clamp, and an
  // olive-gold light in the sucker as it opens to fire. Drawn head first along its heading, with a little sway
  if (artOk('st_diver0')) {
    const k = op > 0.2 ? 'st_diver1' : 'st_diver0', rot = e.a + Math.PI / 2 + Math.sin(e.t * 7) * 0.08, sc = ENEMY_S * (0.7 + 0.3 * r);
    ctx.globalAlpha = r;
    scaledAt(x, y, sc, () => {
      spr(k, x, y, 1, rot);
      if (fl) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6 * r; spr(k, x, y, 1, rot); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = r; }
      if (op > 0.2) sprGlow('st_diver1_glow', x, y, 1, rot, op);
    });
    ctx.globalAlpha = 1; return;
  }
  // the body: the fluke's leaf of a worm, three times over, its sucker opening as it fires
  // Dec 6 (art step 5): in the Stage 4 family's colours (tools/art/s4/family.py): the shared deep flesh, ink outline,
  // a steel clamp across its back, and an olive-gold light in the sucker as it opens to fire
  const S = (0.7 + 0.3 * r) * K, at = (f, s) => [x + ux * f * S + nx * w * s, y + uy * f * S + ny * w * s];
  ctx.globalAlpha = r;
  ctx.fillStyle = '#0c0e12'; for (const [f, s, rr] of seg) { const [px, py] = at(f, s); pxDisc(px, py, rr * S * 0.8 + 1.4); }
  ctx.fillStyle = fl ? '#ffffff' : '#4a101a'; for (const [f, s, rr] of seg) { const [px, py] = at(f, s); pxDisc(px, py, rr * S * 0.8); }
  ctx.fillStyle = fl ? '#ffffff' : '#7d1b2b'; for (const [f, s, rr] of seg) { const [px, py] = at(f, s); pxDisc(px - 0.8, py - 0.8, rr * S * 0.6); }
  ctx.fillStyle = fl ? '#ffffff' : '#b3243a'; for (const [f, s, rr] of seg.slice(0, 3)) { const [px, py] = at(f, s); pxDisc(px - 1.6, py - 1.6, rr * S * 0.3); }
  // the clamp: a steel band across the second segment, lit edge toward the head
  const [cx, cy] = at(0, 0.3), cw = 3.8 * S * 0.8;
  ctx.fillStyle = '#0c0e12'; pxLine(cx - nx * cw, cy - ny * cw, cx + nx * cw, cy + ny * cw, 3.4);
  ctx.fillStyle = '#626d7b'; pxLine(cx - nx * cw * 0.9, cy - ny * cw * 0.9, cx + nx * cw * 0.9, cy + ny * cw * 0.9, 1.6);
  ctx.fillStyle = '#b9c2cc'; pxLine(cx + ux - nx * cw * 0.85, cy + uy - ny * cw * 0.85, cx + ux + nx * cw * 0.85, cy + uy + ny * cw * 0.85, 0.8);
  const mo = 2.6 + 1.6 * op, mx = x + ux * 3.6 * S, my = y + uy * 3.6 * S;
  ctx.fillStyle = '#2e070e'; pxDisc(mx, my, mo + 1.6);
  ctx.fillStyle = op > 0.2 ? '#a99a34' : '#1e070c'; pxDisc(mx, my, mo);
  if (op > 0.2) { ctx.fillStyle = '#f4ea9c'; pxDisc(mx - 0.6, my - 0.6, mo * 0.45); }
  ctx.globalAlpha = 1;
}
const PUCKER_K = 0.85;
function pucker(o) {
  o = o || {};
  // Dec 5: it grows from the rim of a vessel wall and rides it; out over the sea a diver comes up in its place
  const wall = o.x === undefined && vCovers(-20) ? (o.side || vSide()) : 0;
  if (o.x === undefined && !wall) return s4Land(-20) ? pucker({ ...o, x: rand(60, W - 60) }) : diver();
  const at = wall ? [vRim(-20, wall), -20] : [o.x, o.y ?? -20];
  return spawn({ type: 'pucker', ground: true, armor: true, wall, x: at[0], y: at[1], hp: o.hp || 16, score: 1200, open: 0, alt: 0, burstT: 9, boxes: [[0, 0, artOk('s4_pus0') ? 13 : 10 * PUCKER_K]],
    update(e, dt) {
      e.t += dt; e.y += S4.v * dt; if (e.wall) e.x = vRim(e.y, e.wall);
      const live = e.y > 30 && e.y < H * 0.7;
      if (live && onBeat(e, 4)) { e.open = 1; e.alt++; e.burstT = 0; puckerFire(e); }
      e.burstT += dt;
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
// Pat's pustule: at rest, swollen on the beat before it fires, burst open, drained. Dec 6: the family redraw on the art
// grid (tools/art/s4/family.py) stands in until a new Gemini concept is cut
const PUS_F = ['s4_pus0', 's4_pus1', 's4_pus2', 's4_pus3'];
function drawPustule(e) {
  const f = e.burstT < 0.3 ? 2 : e.burstT < 1.3 ? 3 : (e.beatN || 0) % 4 === 3 ? 1 : 0, s = SPR[PUS_F[f]];
  const k = 1 + (f === 1 ? 0.05 * beatPulse : 0), w = s.w * k, h = s.h * k;
  ctx.globalAlpha = 0.5; ctx.fillStyle = '#12030a'; pxDisc(e.x + 1.5, e.y + 2.5, w * 0.46); ctx.globalAlpha = 1;
  const x0 = Math.round((e.x - w / 2) * PXS) / PXS, y0 = Math.round((e.y - h / 2) * PXS) / PXS;
  ctx.drawImage(s.im, x0, y0, w, h);
  if (e.flashT > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6; ctx.drawImage(s.im, x0, y0, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  if (f === 2) { ctx.globalAlpha = 1 - e.burstT / 0.3; glowDot(e.x, e.y, 14, 'rgba(214,196,88,0.7)'); ctx.globalAlpha = 1; }
}
function drawPucker(e) {
  if (PIX && PUS_F.every(k => artOk(k))) return drawPustule(e);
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

// a crawler climbs a vessel wall's rim against the scroll, so it hangs at one height a while, and spits; out over
// the sea a diver comes up in its place
function crawler(o) {
  o = o || {};
  if (o.x === undefined && !vCovers(-16)) return diver();
  return wallCrawler(o);
}
function wallCrawler(o) {
  const mates = enemies.filter(e => e.type === 'crawler' && e.wall && !e.dead && e.y < 40);
  const side = o.x !== undefined ? 0 : o.side || (mates.length ? -mates[0].wall : vSide());
  return spawn({ type: 'crawler', ground: true, small: true, wall: side, x: side ? vRim(-16, side) : o.x, y: -16 - 30 * mates.filter(m => m.wall === side).length, a: -Math.PI / 2, hp: o.hp || 6, score: 400, walk: 0, shotT: 0.9 + Math.random() * 0.6, boxes: [[0, 0, 8]],
    update(e, dt) {
      e.t += dt; e.walk += dt * 9;
      e.y += (S4.v - 20) * dt; if (e.wall) e.x = vRim(e.y, e.wall);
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

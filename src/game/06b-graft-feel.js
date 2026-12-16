// ---------- graft feel (v36) ----------
// Grafting is the heart of the game, so each one has to land in the hands, not just the ears.
//  bite:  the instant a tendril clamps the seed there is a hair of a freeze (only on the first graft of a run, so a
//         stream never stutters), the seed squashes and the ship flinches toward it.
//  pull:  while it reels in, the tendril goes taut and thin with a shimmer of tension along it, and a pad rumbles.
//  pulse: once the seed seats, a bead of light runs down its tendril into the hull and the heart pumps; a quick run
//         of grafts quickens the heartbeat, with a soft lub-dub every third graft.
//  lock:  the 12th graft of a run clamps armour plates round the shell with a hard thump.
//  skin:  as the rings fill, strands of flesh grow between neighbouring seeds, so a full shell reads as alive.
// GF.biteStop is the one knob for the freeze: set it to 0 to cut it.
const GF = { biteStop: 0.02, flinch: 2.3, runGap: 0.2, veinT: 0.22 };
let gfRun = 0, gfLastAt = -9, gfPump = 0, gfRunHeat = 0, gfFlinchX = 0, gfFlinchY = 0, gfLock = 0, grazeFlash = 0;
// Dec 15 graze ladder: pink entries inside the ring climb a semitone each while they keep coming
// (a gap over 0.6 s resets the run), capped at +7. Red never climbs — see 15-update.
let grzRun = 0, grzLastAt = -9;
function grazeLadder() { grzRun = t - grzLastAt > 0.6 ? 0 : Math.min(7, grzRun + 1); grzLastAt = t; return grzRun; }
const gfVeins = [];
// a seed has just been grafted (the tendril is lashing out for it)
function graftFeelAdd(g) {
  gfRun = t - gfLastAt < GF.runGap ? gfRun + 1 : 1; gfLastAt = t;
  g.run = gfRun; g.bite = 0;
  gfRunHeat = Math.min(1, gfRunHeat + 0.09);
  if (gfRun === 12) later(GRAFT_FLY, graftLock);
}
// the tendril's clasp closes on the seed: the bite
function graftClamp(g) {
  g.bite = 1;
  const dx = g.fx - player.x, dy = g.fy - player.y, L = Math.hypot(dx, dy) || 1, k = GF.flinch / Math.max(1, g.run * 0.35);
  gfFlinchX += dx / L * k; gfFlinchY += dy / L * k;
  if (g.run <= 1 && GF.biteStop > 0) hitStop = Math.max(hitStop, GF.biteStop);
  spark(g.fx, g.fy, 3, '#ff8fb0', 70);
  rumble(0.24, 0.5, 150);
  gvClamp(g);
}
// the seed seats in its slot: a bead of light starts down the tendril
function graftSeat(g) {
  g.pop = 1; gvSeat(g); gfVeins.push({ ring: g.ring, slot: g.slot, t: 0, run: g.run || 1 });
  // Dec 15 seat thunk: a mint burst at the slot, bigger the longer the graft run, with a low thunk under
  // it from the second link up. Gated on the particle budget so a dense cancel never floods; no motes, no gold.
  const run = g.run || 1;
  if (parts.length < 1100) { const [x, y] = slotPos(g.ring, g.slot); spark(x, y, Math.min(2 + run, 9), '#b8ffcf', 60 + run * 9); }
  if (run >= 2 && gate('seatThunk', 60)) tone(74, 0.1, 'sine', Math.min(0.16, 0.05 + run * 0.012), 0.55);
}
function ringCompleteBeat(ri) {
  // Dec 9 (Pat): a completed ring pays off at once — half a second of invulnerability, a chime, a wave
  // and a popup, so the moment reads as a reward (Akai Katana's routing-invincibility beat, in GRAFT's
  // language). The heavy ring-lock sound still lands on the next graft catch, as before.
  if (!player.alive || state !== 'play') return;
  // Dec 13 (Pat: "There are still moments where the player ships seems to blink after some condition is met"): the
  // half second of safety stays, but it no longer uses the respawn blink; invRing marks it as the quiet kind
  if (player.inv < 0.5) player.invRing = 0.5;
  player.inv = Math.max(player.inv, 0.5);
  wave(player.x, player.y, 0.9, 0.6);
  popup(player.x, player.y - 46, 'RING LOCKED', '#ffd79a');
  tone(990, 0.12, 'triangle', 0.07); later(0.1, () => tone(1320, 0.16, 'triangle', 0.07));
  rumble(0.5, 0.3, 160);
  if (bioLook && artOk('hb0_p0')) hvRingLock(ri);   // Dec 13: the hunter ship's own ring lock (17d-hunter.js)
  else gfLock = Math.max(gfLock, 0.8);   // reuse the armour-plate flash so the lock reads on the ship too
}
function graftLock() {
  gfLock = 1; shake = Math.max(shake, 0.24); wave(player.x, player.y, 0.7, 0.45); rumble(0.85, 0.5, 170);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6, r = (RING_R[2] + 7) * shellK; spark(player.x + Math.cos(a) * r, player.y + Math.sin(a) * r, 2, '#ffe2a8', 80); }
}
function graftHeartbeat(run) {
  if (!actx || muted) return;
  const v = Math.min(0.16, 0.08 + run * 0.006);
  tone(84, 0.12, 'sine', v, 0.5); tone(76, 0.12, 'sine', v * 0.7, 0.5, 0.16);
}
function updateGraftFeel(dt) {
  const d = Math.exp(-dt * 18); gfFlinchX *= d; gfFlinchY *= d;
  gfPump = Math.max(0, gfPump - dt * 2.4); gfLock = Math.max(0, gfLock - dt * 1.6); grazeFlash = Math.max(0, grazeFlash - dt * 3);
  if (t - gfLastAt > 0.6) gfRunHeat = Math.max(0, gfRunHeat - dt * 0.8);
  for (const r of rings) for (const g of r) if (g) { if (g.bite > 0) g.bite = Math.max(0, g.bite - dt * 7); if (g.pop > 0) g.pop = Math.max(0, g.pop - dt * 7); }
  for (let i = gfVeins.length - 1; i >= 0; i--) {
    const v = gfVeins[i]; v.t += dt;
    if (v.t >= GF.veinT) {
      gfVeins.splice(i, 1);
      gfPump = Math.min(1.3, gfPump + 0.3 + v.run * 0.03);
      if (v.run % 3 === 0) graftHeartbeat(v.run);
    }
  }
}
// the bead of light on a tendril, 0..1 from seed to root, or -1
function graftVeinAt(ring, slot) { for (const v of gfVeins) if (v.ring === ring && v.slot === slot) return v.t / GF.veinT; return -1; }
// skin: strands of flesh between seated neighbours, thicker and brighter as the shell fills
function drawGraftSkin(list) {
  const n = list.length; if (n < 4) return;
  const fill = n / 36, at = {};
  for (const g of list) if (g.fly <= 0) at[g.ring * 100 + g.slot] = g.pos;
  const a0 = Math.min(0.6, 0.1 + fill * 0.55), w = 0.45 + fill * 0.55, glow = gfPump * 0.25;
  const strand = (p, q, i) => {
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, sag = Math.sin(t * 3 + i) * 0.6;
    const ox = (my - p[1]) * 0.12 + sag, oy = -(mx - p[0]) * 0.12;
    ctx.globalAlpha = a0; ctx.fillStyle = fc('#3a0d1e');
    tLine(p[0], p[1], mx + ox, my + oy, w + 0.5); tLine(mx + ox, my + oy, q[0], q[1], w + 0.5);
    ctx.globalAlpha = a0 * (0.8 + glow); ctx.fillStyle = fc(fill > 0.6 ? '#c2405e' : '#8a2440');
    tLine(p[0], p[1], mx + ox, my + oy, w); tLine(mx + ox, my + oy, q[0], q[1], w);
    if (fill > 0.45 && i % 3 === 0) { ctx.fillStyle = fc('#e0708a'); tDisc(mx + ox, my + oy, 0.7 + fill * 0.4); }
  };
  let i = 0;
  for (let ri = 0; ri < 3; ri++) {
    const N = RING_N[ri];
    for (let si = 0; si < N; si++) {
      const p = at[ri * 100 + si]; if (!p) continue;
      const q = at[ri * 100 + (si + 1) % N]; if (q) strand(p, q, i++);
      if (ri < 2 && fill > 0.5) {
        const N2 = RING_N[ri + 1], sj = Math.round(si * N2 / N) % N2, r2 = at[(ri + 1) * 100 + sj];
        if (r2) strand(p, r2, i++);
      }
    }
  }
  ctx.globalAlpha = 1;
}
// lock: six armour plates slam in round the outer ring, flash gold, then fade
function drawGraftLock(x, y) {
  if (gfLock <= 0 || !PIX || lpArt()) return;   // the Lancer plates flash instead
  const u = 1 - gfLock, slide = u < 0.08 ? 1 - u / 0.08 : 0, R = (RING_R[2] + 7) * shellK + slide * 12;
  const a = gfLock > 0.5 ? 1 : gfLock * 2;
  for (let i = 0; i < 6; i++) {
    const c = i * TAU / 6 + ringRot[2], h = TAU / 18;
    ctx.globalAlpha = a; ctx.fillStyle = '#14161c'; pxArc(x, y, R, c - h, c + h, 4.6);
    ctx.fillStyle = '#6f7d96'; pxArc(x, y, R, c - h + 0.02, c + h - 0.02, 3);
    ctx.fillStyle = '#b8c4d8'; pxArc(x, y, R - 1.2, c - h + 0.04, c + h - 0.04, 0.8);
    ctx.fillStyle = u < 0.2 ? '#fff0c0' : '#e0a040'; pxArc(x, y, R + 1.6, c - h * 0.5, c + h * 0.5, 0.8);
  }
  if (u < 0.25) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (0.25 - u) * 3; ctx.fillStyle = '#ffd27a'; pxArc(x, y, R, 0, TAU, 2); ctx.globalCompositeOperation = 'source-over'; }
  ctx.globalAlpha = 1;
}

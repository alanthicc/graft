// ---------- sap beams (Dec 1, Pat: one graft twist per stage; Stage 2's is sap) ----------
// A sap beam is a thin gold laser. Its core still burns like any other beam, but its edge is sticky: skim along
// it, inside SAP_BAND of the core, and it grafts a plate onto you every SAP_EVERY seconds, so hugging a sweeping
// beam builds armour fast. Stage 2 brings them in three crafted moments: the lone sweep, the funnel, the wheel.
// Dec 2 (Pat): every laser grafts along its edge now, so you can hug a beam as well as run from it. Ordinary beams
// graft at half the gold rate (LASER_EVERY); Pat: "start small and buff up if we need to, not nerf down".
const LASER_EVERY = 0.48;
const SAP_COL = '#ffb347', SAP_GLOW = 'rgba(255,196,96,0.9)', SAP_BAND = 13, SAP_EVERY = 0.24;
function sapSkim(h, x0, y0, x1, y1, dt, every) {
  const p = player;
  h.skim = 0;
  if (!p.alive || state !== 'play' || victory || p.enter > 0) return;
  const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1, u = clamp(((p.x - x0) * dx + (p.y - y0) * dy) / L, 0, 1);
  if (u <= 0 || u >= 1) return;
  const nx = x0 + dx * u, ny = y0 + dy * u, d = Math.hypot(p.x - nx, p.y - ny);
  if (d > h.w + SAP_BAND) return;
  h.skim = 1; h.skX = nx; h.skY = ny;
  if ((h.sapT = (h.sapT ?? 0.1) - dt) > 0) return;
  h.sapT = every || SAP_EVERY;
  sapGraft(nx, ny);
}
// one plate pulled off the beam's edge: the same reward as a grazed seed, and when the shell is full it still
// keeps the streak and scores like a graze
function sapGraft(x, y) {
  spark(x, y, 2, '#ffd27a', 70);
  const sc = 10 * chainMult() * streakMult();
  goalSap();
  if (graftCount() < 36 && addGraft(x, y)) {
    bumpStreak(); stats.grafts++; addScore(sc); sfx.graft(graftCount(), x); impact('graft'); if (typeof leechFrenzy === 'function') leechFrenzy(x, y);   // Dec 15 (#11): a sap graft is a graft — it frenzies LEECH too
    if (graftCount() === 36) fullGraftEvent();
    bloomNote();
  } else { bumpStreak(); addScore(sc); sfx.graze(x); if (graftCount() >= 36 && typeof leechFrenzy === 'function') leechFrenzy(x, y); }
}
// while you ride the edge, a bead of sap gathers where you touch the beam
function sapDraw(h, swell) {
  if (!h.skim) return;
  ctx.globalAlpha = swell * (0.6 + 0.4 * Math.sin(t * 40)); pxGlow(h.skX, h.skY, 7, h.sap || h.heat ? SAP_GLOW : 'rgba(255,150,235,0.9)');
  ctx.fillStyle = '#fff6dc'; ctx.globalAlpha = swell; ctx.fillRect(Math.round(h.skX) - 1, Math.round(h.skY) - 1, 2, 2);
}
// the lancer's three sap shots. sap: one slow beam that opens beside you and sweeps across, there to be ridden.
// sapdown: a pair hung high on either side, beams leaning in to make a funnel that slowly opens.
// sapwheel: three gold spokes turning slowly round it, with seed rings sown into the gaps.
function sapFire(e) {
  e.charge = 1; e.fired = true;
  if (e.mode === 'sap') {
    // it opens at the screen's edge on your side and sweeps in toward the middle, so you ride its leading edge
    e.shotT = e.every || 99; const side = player.x < e.x ? -1 : 1, dy = Math.max(200, player.y - e.y - 10);
    const a0 = Math.atan2(dy, side * (side < 0 ? e.x - 26 : W - 26 - e.x));
    laser(e, { oy: 10, sap: true, a: a0, av: side * 0.125, warn: 1.2, burn: 4 });
  } else if (e.mode === 'sapdown') {
    e.shotT = 99; const s = e.side || 1;
    laser(e, { oy: 10, sap: true, a: Math.PI / 2 - s * 0.16, av: s * 0.06, warn: 1.2, burn: 4.2, quiet: s < 0 });
  } else {
    e.shotT = 99; e.dir = 1;
    e.spk = laserSpokes(e, 3, { av: 0.34, burn: 4, warn: 1.2, w: 2, sap: true, step: 70 }); e.spkS = e.t; e.sowT = 0; e.spkB = 4;
  }
}

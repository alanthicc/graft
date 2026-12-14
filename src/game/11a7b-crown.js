// ---------- bio Stage 2: the end boss slot, the SPIRE CROWN (Dec 14, placeholder) ----------
// Pat via Muse (issue #1): the Ossuary moves to the mid-boss slot and "go all out on a new end boss". The plan agreed
// with Muse is the fleet's flagship fused to the top of the Spire, in three acts: the climb up the spine, the crown's
// ribcage opening on a heart, and the heart tearing free. Until its art and Muse's act 2-3 patterns exist, this is a
// playable placeholder built from art we already have, so the stage ends on a real fight and the tally:
//  act 1 THE CLIMB: the Spire's spine (the background tether art, near size) slides in down the middle and scrolls
//    past as you climb it. Seed-pod gun organs grown into its joints come down with it, firing while they are high on
//    the screen; shoot them off as they pass. With no live organ on screen the climb runs faster, so a quick kill is
//    a short act.
//  act 2 THE KNOT (stands in for the heart): the climb stops at a cluster of pods grown into the spine. Double seed spiral,
//    red dart triplets aimed at you, rice rings set half a step apart; under half health the spiral gains an arm.
// Its death is the engine's staged death, then the full white flash and the stage clear.
const CR_ORG_N = 9, CR_ORG_HP = 60, CR_KNOT_HP = 520, CR_SPD = 0.13, CR_FAST = 2.4, CR_ENTER = 3.2;
const CR_ORG_A = (i) => -1.3 - 0.45 * i, CR_KNOT_A = -5.55, CR_KNOT_Y = 150;
// the spine's line: a point a copies along it (a grows down the screen) with the climb at s
function crPt(e, a, off) {
  const [, vx, vy] = TETH_Z[TETH_Z.length - 1], L = Math.hypot(vx, vy), p = a + e.s;
  const x = e.ax + p * vx + (off || 0) * vy / L, y = H / 2 + p * vy - (off || 0) * vx / L - e.slide;
  return [x, y];
}
function startCrown() {
  holdTimeline = true; thornsFlag = true;
  showNamePlate('SPIRE CROWN', 'GUARDIAN', 'THE FLAGSHIP GREW INTO THE SPIRE', '#ff6b7e', 3.6); sfx.alarm();
  const [, vx, vy] = TETH_Z[TETH_Z.length - 1];
  const e = spawn({ type: 'crown', name: 'SPIRE CROWN', guardian: true, x: 180, y: -200, hp: 0, maxhp: 0, boss: true, big: true, invuln: true, noTouch: true, noSteal: true,
    score: 40000, deathTilt: -1, stage: 1, stages: 2, childMax: CR_ORG_N * CR_ORG_HP, boxes: [], phase: 'enter', ent: 0, s: 0, slide: H + 200, em: {}, tt: 0, spin: 0,
    ax: 180, deathBoxes: [[0, 0, 60], [-20, -60, 40], [20, 60, 40]],
    update: crUpdate, draw: crDraw,
    onDeath(e) {
      flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets(); bossRef = null;
      bigBlast(e.x, e.y, 90, 18); shake = Math.max(shake, 1.2);
      startVictory(e); } });
  e.orgs = [];
  for (let i = 0; i < CR_ORG_N; i++) {
    const side = i % 2 ? 1 : -1, o = spawn({ type: 'cr_org', part: true, parent: e, big: true, noTouch: true, a: CR_ORG_A(i), off: side * 34, hp: CR_ORG_HP, maxhp: CR_ORG_HP, score: 2500,
      em: {}, tt: 0, ph: rand(0, TAU), boxes: [[0, -4, 22]],
      update: crOrgUpdate, draw: crOrgDraw,
      onDeath(o) { partBlast(o.x, o.y, 16, 3, 0.4); bioSfx.snap(false); spark(o.x, o.y, 12, '#ffb347', 180); } });
    [o.x, o.y] = crPt(e, o.a, o.off); o.invuln = true; e.orgs.push(o);
  }
  underAll(e); bossRef = e; e.song = 'bmatriarch';
  return e;
}
function crOrgUpdate(o, dt) {
  const e = o.parent; o.t += dt;
  if (!e || e.dead) { o.gone = true; return; }
  [o.x, o.y] = crPt(e, o.a, o.off + Math.sin(o.t * 1.3 + o.ph) * 3);
  o.invuln = e.phase === 'enter' || o.y < 20;
  if (o.y > H + 70) { o.gone = true; return; }
  if (e.dying || o.y < 30 || o.y > 390 || e.phase !== 'fight') return;
  o.tt += dt;
  // a gun organ high on the screen: an aimed rice fan, then a ring of seeds with one straight down, on its own beat;
  // once the thorns are on, a single red dart pair a beat after it comes into range
  bioEvery(o, 'fan', 2.2, 0.4, () => { const a = aim(o.x, o.y); for (let j = -3; j <= 3; j++) eshotX(o.x, o.y + 10, a + j * 0.13, 104, { look: 1 }); });
  bioEvery(o, 'ring', 2.2, 1.5, () => { for (let q = 0; q < 12; q++) eshotX(o.x, o.y + 10, Math.PI / 2 + q * TAU / 12, 70, { look: 0 }); });
  if (thornsOn() && !o.darted && o.tt > 0.9) { o.darted = true; for (const s of [-1, 1]) eshotX(o.x + s * 12, o.y, aim(o.x, o.y) + s * 0.05, 230, null, true); }
}
function crOrgDraw(o) {
  spr('bio_pod_k3', o.x, o.y, 1, 0); sprGlow('bio_pod_k3_glow', o.x, o.y, 1, 0, 0.7 + 0.4 * Math.sin(o.t * 6 + o.ph));
}
function crUpdate(e, dt) {
  e.t += dt;
  if (e.phase === 'enter') {
    e.ent += dt; const u = Math.min(1, e.ent / CR_ENTER);
    e.slide = (H + 200) * (1 - u * u * (3 - 2 * u));
    if (e.ent >= CR_ENTER) { e.phase = 'fight'; e.slide = 0; showBanner('ACT 1', 'THE CLIMB', '#ffb347', 2.2); }
  } else if (e.stage === 1 && !e.dying) {
    // the climb: slower while an organ is live on the screen
    const live = e.orgs.some(o => !o.dead && !o.gone && o.y > 20 && o.y < H);
    const sEnd = CR_KNOT_A * -1 + (CR_KNOT_Y - H / 2) / TETH_Z[TETH_Z.length - 1][2];
    e.s = Math.min(sEnd, e.s + dt * CR_SPD * (live ? 1 : CR_FAST));
    if (e.s >= sEnd && !e.orgs.some(o => !o.dead && !o.gone && o.y < 390)) crKnot(e);
    e.keelU = Math.max(0, Math.min(1, e.s / sEnd));
    if (!e.keelSnd && crKeelY(e) > 0) { e.keelSnd = true; tone(32, 2.2, 'sawtooth', 0.1, 0.9); }
  }
  [e.x, e.y] = crPt(e, CR_KNOT_A, 0);
  if (e.stage !== 2 || e.dying || cine) return;
  e.tt += dt; if (e.tt < 1.2) return;
  const T = e.tt - 1.2, low = e.hp < e.maxhp * 0.5, cyc = low ? 5.4 : 6.2, q = T % cyc, n = Math.floor(T / cyc);
  const at = (id, s, fn) => { if (q >= s && e.em[id] !== n) { e.em[id] = n; fn(); } };
  // a double (low: triple) seed spiral for three seconds
  if (q < 3.0) { e.spT = (e.spT || 0) - dt; if (e.spT <= 0) { e.spT = 0.085; e.spin += 0.21 * (n % 2 ? -1 : 1); const k = low ? 3 : 2;
    for (let j = 0; j < k; j++) eshotX(e.x, e.y + 16, e.spin + j * TAU / k, 92, { look: 0 }); } }
  at('dart', 3.2, () => { if (thornsOn()) { const a = aim(e.x, e.y); for (let j = -1; j <= 1; j++) eshotX(e.x, e.y + 20, a + j * 0.09, 235, null, true); } });
  for (let r = 0; r < 3; r++) at('ring' + r, 3.6 + r * 0.6, () => { const m = 16; for (let i = 0; i < m; i++) eshotX(e.x, e.y + 16, Math.PI / 2 + (i + (r % 2) * 0.5) * TAU / m, 84, { look: 1 }); });
}
function crKnot(e) {
  e.stage = 2; e.childMax = 0; e.invuln = false; e.hp = e.maxhp = CR_KNOT_HP; e.boxes = [[0, -6, 30], [0, -36, 20], [-30, 16, 18], [30, 16, 18]]; e.tt = 0; e.em = {};
  flash = Math.max(flash, FLASH_WASH + 0.04); cancelBullets(); shake = Math.max(shake, 0.6); sfx.boom(true, e.x); tone(40, 1.0, 'sawtooth', 0.12, 0.6);
  showBanner('ACT 2', 'THE KNOT', '#ffb347', 2.2);
}
// the keel: the flagship hangs over the top of the Spire, so the climb ends in its shadow. Its belly comes down from the top
// of the screen as you climb and stops just above the knot. A placeholder silhouette until Muse's hull art exists: dark
// plate columns on the 1 px grid with a dim bone rim lit from the top-left, a keel ridge over the knot, amber bay lights
// along the rim, and three stepped bands of shadow under it (no smooth gradient, art rule 7). Darker than every bullet.
const CR_KEEL_END = 100;
function crKeelY(e) { const u = Math.max(0, ((e.keelU || 0) - 0.12) / 0.88), v = u * u * (3 - 2 * u); return -70 + (CR_KEEL_END + 70) * v; }
function crKeel(e) {
  const ky = Math.round(crKeelY(e)); if (ky < -60) return;
  const cw = 6, cols = [];
  for (let c = -1; c <= 61; c++) {
    const x = c * cw, dx = (x + cw / 2 - 180) / 196, ridge = Math.abs(x + cw / 2 - 180) < 26 ? 12 : 0;
    cols.push([x, ky + Math.round(24 * (1 - dx * dx) - ((c * 7) % 3) * 3 + ridge - 24)]);
  }
  for (const [x, y] of cols) {
    for (let b = 0; b < 3; b++) { ctx.fillStyle = 'rgba(0,0,0,' + [0.34, 0.2, 0.09][b] + ')'; ctx.fillRect(x, y + 1 + b * 8, cw, 8); }
  }
  for (let i = 0; i < cols.length; i++) {
    const [x, y] = cols[i];
    // a dark grown belly with fine striations running down to the rim (no rows, no ribs), split into broad plates by a
    // seam every five columns, each plate lit a step brighter on its left (light from the top-left)
    const top = -14, h = y - 5 - top, pl = i % 5;
    ctx.fillStyle = pl === 0 ? '#1d1722' : '#15111a'; ctx.fillRect(x, top, cw, h);
    for (let q = 0; q < 3; q++) {
      const hs = ((i * 13 + q * 7) % 11) / 10, len = Math.round(h * (0.35 + 0.6 * hs));
      ctx.fillStyle = ['#221b27', '#1c1621', '#271f2b'][(i + q) % 3]; ctx.fillRect(x + q * 2, y - 5 - len, 1, len);
    }
    if (pl === 4) { ctx.fillStyle = '#09070c'; ctx.fillRect(x + cw - 1, top, 1, h); }
    if (pl === 0) { ctx.fillStyle = '#2b2330'; ctx.fillRect(x, top, 1, h); }
    ctx.fillStyle = '#0b0910'; ctx.fillRect(x, y - 5, cw, 5);
    ctx.fillStyle = (i % 2) ? '#5a4842' : '#4c3d3a'; ctx.fillRect(x, y - 3, cw, 1);
    ctx.fillStyle = '#2a2026'; ctx.fillRect(x, y - 2, cw, 1);
    ctx.fillStyle = '#07060a'; ctx.fillRect(x, y - 1, cw, 1);
    const nx = cols[i + 1]; if (nx && nx[1] !== y) { ctx.fillStyle = '#07060a'; ctx.fillRect(x + cw - 1, Math.min(y, nx[1]) - 5, 1, Math.abs(y - nx[1]) + 5); }
    if (i % 5 === 2) { const on = 0.55 + 0.4 * Math.sin(e.t * 2.4 + i); ctx.globalAlpha = on * 0.35; ctx.fillStyle = '#e88a2a'; ctx.fillRect(x, y - 11, 6, 6); ctx.globalAlpha = on; ctx.fillRect(x + 1, y - 10, 4, 4); ctx.fillStyle = '#ffb866'; ctx.fillRect(x + 2, y - 9, 2, 2); ctx.globalAlpha = 1; }
  }
}
function crDraw(e) {
  // the spine: the background tether art at its nearest size, tiled down its own line through the screen centre
  const j = TETH_Z.length - 1, [, vx, vy, ccx, ccy] = TETH_Z[j], T = SPR['bio_tz' + String(j).padStart(2, '0')];
  if (T) {
    const q = v => Math.round(v * PXS) / PXS, fr = ((e.s % 1) + 1) % 1;
    for (let k = -3; k <= 3; k++) {
      const cx = e.ax + (k + fr) * vx, cy = H / 2 + (k + fr) * vy - e.slide;
      if (cy - ccy > H || cy + T.h - ccy < 0) continue;
      ctx.drawImage(T.im, q(cx - ccx), q(cy - ccy), T.w, T.h);
    }
  }
  crKeel(e);
  // the knot: a cluster of seed pods grown into the spine, dormant through the climb. Drawn at art size (one pixel
  // size, art rule 1): three pods leaning out from a fourth at the heart, the heart's glow pulsing faster when it's hurt
  if (e.y > -120 && e.y < H + 120) {
    const live = e.stage === 2, pulse = live ? 0.75 + 0.35 * Math.sin(e.t * (e.hp < e.maxhp * 0.5 ? 9 : 5)) : 0.25;
    for (const [dx, dy, k, ph] of [[0, -36, 3, 1], [-30, 16, 1, 2], [30, 16, 5, 3]]) { spr('bio_pod_k' + k, e.x + dx, e.y + dy, 1, 0); sprGlow('bio_pod_k' + k + '_glow', e.x + dx, e.y + dy, 1, 0, pulse * (0.5 + 0.3 * Math.sin(e.t * 4 + ph))); }
    spr('bio_pod_k3', e.x, e.y, 1, 0); sprGlow('bio_pod_k3_glow', e.x, e.y, 1, 0, pulse);
  }
}

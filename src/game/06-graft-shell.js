// ---------- the graft shell ----------
const RING_N = [6, 12, 18], RING_R = [18, 27, 36], RING_SPIN = [0.5, 0.36, 0.24], GRAZE_R = 18, RIPE_TIME = 4, CORE_HIT_R = 3.8;   // CORE_HIT_R: hit distance for a standard bullet (b.r 4: 4*0.55 + 1.6) — the ring the hitbox toggle draws
// a grafted seed is caught by a tendril: it lashes out for GRAFT_REACH of GRAFT_FLY seconds, then reels the seed in
const GRAFT_FLY = 0.26, GRAFT_REACH = 0.4;   // the bite lands 104 ms after the catch (Pat preferred this to a snappier 84 ms)
const rings = [new Array(6).fill(null), new Array(12).fill(null), new Array(18).fill(null)];
const ringRot = [0, 0, 0];
let shellK = 1, focusing = false, touchFocus = false;
const ripeOf = (g) => 1 + 2 * Math.min(1, g.age / RIPE_TIME);
// Dec 14 (Pat, "Sounds good, do it" to dropping ripeness in the bio stage): no ripening clock there. A plate is whole
// the moment it lands, and each plate's worth rides on how many you let go at once: 1x for one, up to 3x for the
// whole shell of 36. Holding for the bigger release is the risk, with no timer on it.
const bioPlateK = (n) => 1 + 2 * Math.min(1, n / 36);
const plateK = (g, n) => bioLook ? bioPlateK(n) : ripeOf(g);
function graftCount() { let n = 0; for (const r of rings) for (const g of r) if (g) n++; return n; }
function ringCount(i) { let n = 0; for (const g of rings[i]) if (g) n++; return n; }
function ringsStarted() { let n = 0; for (let i = 0; i < 3; i++) if (ringCount(i)) n++; return n; }
// v38: each slot is a plate on the Lancer armour (06d-lancer-armour.js), so a graft sits where its plate grows
function slotPos(ri, si) { return lpWorld(lpIndex(ri, si), player.x, player.y, 1); }
function graftPos(g) {
  const [x, y] = slotPos(g.ring, g.slot);
  if (g.fly > 0) {
    const u = 1 - g.fly / GRAFT_FLY; if (u < GRAFT_REACH) return [g.fx, g.fy];
    const v = (u - GRAFT_REACH) / (1 - GRAFT_REACH), k = 1 - (1 - v) * (1 - v);
    return [g.fx + (x - g.fx) * k, g.fy + (y - g.fy) * k];
  }
  return [x, y];
}
function addGraft(bx, by) {
  const pick = lpPick(bx, by); if (!pick) return false;
  const [ri, si] = pick;
  const g = rings[ri][si] = { ring: ri, slot: si, age: bioLook ? RIPE_TIME : 0, fly: GRAFT_FLY, fx: bx, fy: by, regrow: lpSocks[ri * 100 + si] !== undefined };
  graftFeelAdd(g);
  chainT = chainTime();   // Dec 10 (Pat): a graft resets the chain-decay timer
  if (ringCount(ri) === RING_N[ri] && graftCount() < 36) { ringLockPending = true; g.ringLock = true; ringCompleteBeat(ri); }   // a whole ring just locked
  return g;
}
// Dec 13 (Pat, bio Stage 2 only): the chain lasts 10 s between grafts instead of 6, and darts emptying a ring no
// longer cost a chain. Other stages keep the old rules.
const chainTime = () => bioLook ? 10 : CHAIN_TIME;
// Dec 13 10:06 AM (Pat: "there is a mismatch that im not understanding while I play"): the chain now counts when you
// shoot plates off, not when a ring closes: +1 for every FULL ring in the release. A tap throws only your outer ring,
// so it counts only when that ring is full; holding throws them all. The HUD says what the next release would give.
function bioFullIn(list) { const c = [0, 0, 0]; for (const g of list) c[g.ring]++; let f = 0; for (let ri = 0; ri < 3; ri++) if (c[ri] === RING_N[ri]) f++; return f; }
function bioPlatesToRing() { for (let ri = 0; ri < 3; ri++) { const k = RING_N[ri] - ringCount(ri); if (k > 0) return k; } return 0; }   // plates until the next ring is full
function clearShell(burst) {
  for (let ri = 0; ri < 3; ri++) for (let si = 0; si < RING_N[ri]; si++) {
    const g = rings[ri][si]; if (!g) continue;
    if (burst) { const [x, y] = graftPos(g); spark(x, y, 4, '#b8ffcf', 120); if (g.fly <= 0) lpThrow(g); }
    rings[ri][si] = null;
  }
  lpSocksClear();
}
function breakGraft(ri, si) {
  if (typeof leechFeed !== 'undefined' && SHIP === 5) leechFeed = Math.max(0, leechFeed - 0.25);   // red crack drains LEECH
  const before = ringCount(ri);
  heatAdd(-0.01);
  const kill = [si];
  if (ri === 2 && MODE.cracks) {
    // cracks spread to the two nearest plates of the outer layer
    const [x0, y0] = slotPos(ri, si), near = [];
    for (let k = 0; k < 18; k++) if (k !== si && rings[2][k]) { const [x, y] = slotPos(2, k); near.push([(x - x0) ** 2 + (y - y0) ** 2, k]); }
    near.sort((a, b) => a[0] - b[0]); for (const n of near.slice(0, 2)) kill.push(n[1]);
  }
  for (const k of kill) {
    const g = rings[ri][k]; if (!g) continue;
    const [x, y] = graftPos(g);
    spark(x, y, 4, '#ffd0d0', 140); spark(x, y, 3, '#ff5a6e', 90);
    if (g.fly <= 0) lpBreak(ri, k);
    parts.push({ x, y, vx: 0, vy: 0, life: 0.14, max: 0.14, size: 9, kind: 'muzzle', color: '#ffffff' });
    rings[ri][k] = null;
  }
  const [bx, by] = slotPos(ri, si);
  sfx.armor(bx); impact('crack', gate('crackHit', 160) ? 1 : 0.45);   // a burst of darts: one freeze, then lighter jolts
  if (!bioLook && before > 0 && ringCount(ri) === 0 && chain > 0) { chain--; sfx.chainDown(); popup(player.x, player.y - 40, 'CHAIN -1', '#ff8f8f'); }
}
// Dec 10 (Pat): graft colour, mint fresh to amber ripe. Two uses, do not confuse them: (1) the OLD ORB LOOK —
// the fallback discs/cells in drawShellPix and drawShellAt's no-art branch, which never run with the ship art;
// (2) LIVE — the flying seed shards (drawSeedShards) and the ripe tendril pulse, which do use this colour.
function graftColor(g, a) {
  const k = Math.min(1, g.age / RIPE_TIME);
  const r = Math.round(184 + (255 - 184) * k), gg = Math.round(255 + (179 - 255) * k), b = Math.round(207 + (71 - 207) * k);
  return 'rgba(' + r + ',' + gg + ',' + b + ',' + (a === undefined ? 1 : a) + ')';
}

function pickRelease(all) {
  const list = [];
  if (all) { for (const r of rings) for (const g of r) if (g) list.push(g); }
  else { for (let ri = 2; ri >= 0 && !list.length; ri--) for (const g of rings[ri]) if (g) list.push(g); }
  return list;
}
function previewRelease(all) {
  const list = pickRelease(all);
  let v = buzzBank; for (const g of list) v += g.vine ? 0 : 50 * plateK(g, list.length) * (g.scorch > 0 ? 2 : 1);
  // Dec 13 overnight: the preview must be the payout. addScore applies MODE.scoreK and heatScore on top of
  // chainMult, so the old preview understated a hot release by up to a third — a preview that lies teaches
  // the player to ignore previews. (LAST SECOND close bonus is not previewed: it depends on the moment.)
  return { n: list.length, pts: Math.round(v * chainMult() * MODE.scoreK * heatScore()) };
}
// clears enemy bullets within r of (x, y), with a spark where each one breaks
function haloSweep(x, y, r) {
  for (const b of eBullets) if (b.life > 0 && (b.x - x) ** 2 + (b.y - y) ** 2 < r * r) { b.life = 0; spark(b.x, b.y, 2, b.thorn ? '#ff8080' : '#ffc4dc', 60); }
}
function release(all) {
  const p = player;
  if (!p.alive || state !== 'play' || p.enter > 0) return;
  const list = pickRelease(all);
  if (!list.length) return;
  stats.releases++;
  const N = list.length, relMult = 1 + N / 6;
  wave(p.x, p.y, 0.5 + N / 30, 0.5 + N / 60);
  const overgrowth = all && N === 36 && (bioLook ? ogFullT >= RIPE_TIME : list.every(g => g.age >= RIPE_TIME && g.fly <= 0));   // Dec 14 (Pat): bio keeps the Overgrowth timer after a full plate count, no ripeness
  let value = 0;
  const hot = scorchCount(list);
  const cut = list.filter(g => g.vine).length;   // Dec 1: vine plates (Stage 5) are cut away for nothing   // Dec 1: burning plates (scorch shots) score double when you release them in time
  for (const g of list) {
    value += g.vine ? 0 : 50 * plateK(g, N) * (g.scorch > 0 ? 2 : 1);
    const [x, y] = graftPos(g), a = Math.atan2(y - p.y, x - p.x);
    if (g.fly <= 0) lpThrow(g);
    shards.push({ x, y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200 - 80, t: 0, life: 2.6, relMult, relN: N, ripe: bioLook ? (N >= 36 ? 1 : 0) : Math.min(1, g.age / RIPE_TIME) });
    rings[g.ring][g.slot] = null;
  }
  if (all) lpSocksClear();
  const bank = buzzBank; value += bank; buzzBank = 0; buzzN = 0;   // v40: buzzes banked at full graft
  // Dec 10 (Pat): close-call release — enemy bullets inside the graze ring when you let go pay a bonus, 100 each
  let close = 0;
  for (const b of eBullets) if (b.life > 0 && (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < GRAZE_R * GRAZE_R) close++;
  const closeBonus = close * 100;
  if (close) value += closeBonus;
  const pts = Math.round(value * chainMult() * MODE.scoreK * heatScore());   // Dec 13 overnight: popup shows what addScore actually pays (was value x chain only)
  addScore(Math.round(value * chainMult()));   // addScore applies scoreK and heatScore itself; pts above is display-only
  popup(p.x, p.y - 46, '+' + pts + (N > 1 ? '  x' + relMult.toFixed(1) : ''), '#ffd79a');
  if (close) popup(p.x, p.y - 94, 'LAST SECOND +' + Math.round(closeBonus * chainMult() * MODE.scoreK * heatScore()), '#ff9a4a');
  if (cut) popup(p.x, p.y - 82, 'VINES CUT  ' + cut, '#e0708a');
  if (hot) popup(p.x, p.y - 70, 'HOT PLATES x2  (' + hot + ')', '#ffb347');
  if (bank) popup(p.x, p.y - 58, 'BUZZ BANK +' + Math.round(bank * chainMult() * MODE.scoreK * heatScore()), '#ffd27a');
  bestRelease = Math.max(bestRelease, N); if (stageStats) stageStats.rel = Math.max(stageStats.rel, N);
  // Dec 10 (Pat): release as a bet — heat per release ~3x what it was, so a full 36-plate release moves about half a heat step.
  // The cost is shown at the moment of the decision: a +HEAT popup at the ship and the HEAT line pops, like the CHAIN line does
  if (N >= 6) { const h0 = heat; heatAdd(0.006 + N * 0.003); if (heat > h0) { hudHeatFlashT = t; popup(p.x, p.y - 106, '+HEAT', '#ff9a4a'); } }
  if (N >= 12 && !bioLook) { chain = Math.min(10, chain + 1); bestChain = Math.max(bestChain, chain); popup(p.x, p.y - 60, 'CHAIN ' + chain, '#b8ffcf'); if (!(all && N === 36)) say(chain >= 10 ? 'Max chain!' : 'Chain ' + CHAIN_WORDS[chain] + '.', 2); }
  if (bioLook) { const f = bioFullIn(list); const q = player;
    if (f) { chain = Math.min(10, chain + f); bestChain = Math.max(bestChain, chain); popup(q.x, q.y - 60, 'CHAIN ' + chain + (f > 1 ? '  +' + f : ''), '#b8ffcf'); if (!(all && N === 36)) say(chain >= 10 ? 'Max chain!' : 'Chain ' + CHAIN_WORDS[chain] + '.', 2); }
    else if (N >= 6) popup(q.x, q.y - 60, 'NO FULL RING', '#8fa3a0'); }
  chainT = chainTime();   // Dec 10 (Pat): a release resets the chain-decay timer
  // Dec 10 (Pat): widen the sweep instead of a safe window — the release's defence stays spatial. The wave
  // starts 10 wider (R = 50 + 4N) and the instant halo reaches 0.65 of it instead of 0.45, so a 12-plate
  // release clears ~68 at once instead of ~44; the full reach barely moves at 36 plates, so Overgrowth
  // keeps its whole-screen wipe. The wave's sweep (15-update.js) and its drawn ring (19-draw-shots.js)
  // use the same 0.65 start, so the ring you see is the edge of what's being cleared.
  const R = 50 + 4 * N;
  // the halo bursts out from the ship and wipes out every enemy bullet it passes over (15-update.js sweeps it each frame)
  haloSweep(p.x, p.y, R * 0.65 + 4);
  parts.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 0.4, max: 0.4, size: R, kind: 'wave', clear: true });
  // Dec 10 (Pat): the bigger release visual — a soft flash that grows with the plate count (capped at 0.28,
  // well below Overgrowth's 0.45, so the game's biggest moment stays the biggest), and a glow that lingers
  // at the wave's full reach after the ring passes. Small releases under 6 plates get neither.
  if (N >= 6) { flash = Math.max(flash, Math.min(0.28, 0.06 + N * 0.006)); parts.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 0.35, max: 0.35, size: R * 1.05, kind: 'halo' }); }
  shake = Math.max(shake, 0.05 + N * 0.006);
  hitStop = Math.max(hitStop, 0.03 + N * 0.003);   // Dec 10 (Pat): the release freezes — more plates, longer freeze (0.03s for 1 plate, ~0.14s for 36)
  rumble(0.15 + N / 50, 0.3 + N / 60, 120 + N * 8);
  if (overgrowth) {
    ogReady = false;
    stats.overgrowths++;
    for (const b of eBullets) { b.life = 0; spark(b.x, b.y, 2, '#ffe48a', 60); }
    const ob = 10000 * Math.max(1, chain);
    addScore(ob); overgrowthFx(p.x, p.y); rumble(1, 1, 900);
    showBanner('OVERGROWTH', '+' + ob, '#ffb347', 2.2); sfx.overgrowth();
  }
  sfx.release(N);
  goalRelease(N, hot, cut, overgrowth);
}


// all 36 ripe: overgrowth is ready. Say so once, and keep a gold ring round the shell while it holds.
// Dec 14 (Pat): in the bio stage ripeness is gone, so the timer runs from a full plate count instead —
// hold all 36 for RIPE_TIME and Overgrowth is ready; drop below full and the timer resets.
let ogReady = false, ogReadyT = 0, ogFullT = 0;
function shellRipe() {
  if (graftCount() !== 36) return false;
  if (bioLook) return ogFullT >= RIPE_TIME;
  for (const r of rings) for (const g of r) if (!g || g.age < RIPE_TIME || g.fly > 0) return false;
  return true;
}
function updateOgReady(dt) {
  ogFullT = graftCount() === 36 ? ogFullT + dt : 0;
  const now = player.alive && state === 'play' && shellRipe();
  if (now && !ogReady) { ogReadyT = 1; showToast('OVERGROWTH READY', '#ffb347'); tone(990, 0.12, 'triangle', 0.07); later(0.12, () => tone(1320, 0.18, 'triangle', 0.07)); wave(player.x, player.y, 0.8, 0.5); }
  ogReady = now; ogReadyT = Math.max(0, ogReadyT - dt);
}
// all 36 slots filled: a moment of payoff. Sound, shockwave, flash, banner, and the ship's organ flares.
let fullGlow = 0, fullShown = false;
function fullGraftEvent() {
  if (fullShown) return;
  fullShown = true; fullGlow = 1.6; goalFullGraft();
  sfx.fullGraft(); wave(player.x, player.y, 1.4, 0.9); flash = Math.max(flash, 0.18);
  later(0.6, () => { wave(player.x, player.y, 0.9, 0.6); shake = Math.max(shake, 0.25); rumble(0.9, 0.6, 140); });
  later(0.78, () => rumble(0.8, 0.3, 120)); later(0.98, () => rumble(0.6, 0.2, 140));   // the heartbeat, in your hands
  showToast('FULL GRAFT', '#ffcf7a');
}
